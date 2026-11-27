"""MongoDB report repository. No in-memory/live fallback and no transaction claims."""
from datetime import datetime, timezone, timedelta
from threading import Lock
import logging
from fastapi import HTTPException
from pymongo import ASCENDING, DESCENDING, ReturnDocument
from pymongo.errors import PyMongoError, DuplicateKeyError
from app.database.images import ImageStorage

logger = logging.getLogger(__name__)
PROJECTION = {'_id': 0, 'image_file_id': 0}


def serialize(document):
    result = {k: v for k, v in document.items() if k not in ('_id', 'image_file_id', '_request_digest')}
    result['image_url'] = f"/api/v1/reports/{document['report_id']}/image"
    return result


class ReportStore:
    def __init__(self, connection):
        self.connection = connection
        self._initialized = False
        self._lock = Lock()
        self._connect_lock = Lock()

    def database(self):
        with self._connect_lock:
            if self.connection.client is None:
                self.connection.initialize()
        if self.connection.database is None or self.connection.client is None:
            message = ('MongoDB is not configured. Set MONGODB_URI in the backend environment.'
                       if self.connection.status == 'not_configured' else 'MongoDB is unavailable. Report persistence is unavailable.')
            raise HTTPException(503, message)
        try:
            self.connection.client.admin.command('ping')
            self.connection.status = 'connected'
            with self._lock:
                if not self._initialized:
                    collection = self.connection.database.reports
                    collection.create_index([('report_id', ASCENDING)], unique=True)
                    for field in ('created_at', 'status', 'category', 'severity'):
                        collection.create_index([(field, DESCENDING if field == 'created_at' else ASCENDING)])
                    self._initialized = True
            return self.connection.database
        except PyMongoError as exc:
            self.connection.status = 'unavailable'
            raise HTTPException(503, 'MongoDB is unavailable. No persistence operation was confirmed.') from exc

    def existing(self, report_id, fingerprint=None):
        db = self.database()
        result = db.reports.find_one({'report_id': report_id}, {'_id': 0})
        if result and fingerprint and result.get("_request_digest") != fingerprint:
            raise HTTPException(409, "Submission key already used with different contents.")
        return serialize(result) if result else None

    def create(self, fields, data, mime, detection, report_id, fingerprint):
        db = self.database()
        images = ImageStorage(db)
        now = datetime.now(timezone.utc)
        document = {**fields.model_dump(exclude={'latitude', 'longitude'}, mode='json'),
                    'report_id': report_id, '_request_digest': fingerprint, 'status': 'pending',
                    'location': {'latitude': fields.latitude, 'longitude': fields.longitude},
                    'observation_source': 'manual_observation',
                    'detection': {'status': 'completed', 'model': detection['model'],
                                  'model_sha256': detection['model_sha256'],
                                  'detections': detection['detections'],
                                  **detection['summary'], 'severity_method': detection['severity_method'],
                                  'image': detection['image']},
                    'created_at': now, 'updated_at': now}
        file_id = images.save(data, mime)
        document['image_file_id'] = file_id
        try:
            db.reports.insert_one(document)  # Acknowledged majority write concern from connection.
        except DuplicateKeyError:
            images.delete(file_id)
            prior = db.reports.find_one({'report_id': report_id})
            if prior:
                if prior.get("_request_digest") != fingerprint:
                    raise HTTPException(409, "Submission key already used with different contents.")
                return serialize(prior)
            raise
        except Exception:
            # A network error may occur AFTER commit. Reconcile before deleting a
            # possibly referenced image. If reconciliation itself fails, retain it
            # for operator reconciliation rather than breaking a persisted report.
            try:
                prior = db.reports.find_one({'report_id': report_id})
            except PyMongoError:
                logger.error('Report write outcome uncertain; image reconciliation required (no identifiers logged).')
                raise
            if prior:
                if prior.get("_request_digest") != fingerprint:
                    raise HTTPException(409, "Submission key already used with different contents.")
                return serialize(prior)
            try:
                images.delete(file_id)
            except PyMongoError:
                logger.error('GridFS compensation failed; orphan reconciliation required (no identifiers logged).')
            raise
        # Read back BSON-normalized UTC timestamps after the acknowledged write.
        return serialize(db.reports.find_one({'report_id': report_id}))

    def list(self, page, limit, query):
        db = self.database()
        # Facet gives page and total from the same aggregation input, no client totals.
        pipeline = [{'$match': query}, {'$sort': {'created_at': -1, 'report_id': 1}},
                    {'$facet': {'results': [{'$skip': (page-1)*limit}, {'$limit': limit}, {'$project': PROJECTION}],
                                'counts': [{'$count': 'total'}]}}]
        result = next(iter(db.reports.aggregate(pipeline, maxTimeMS=5000)))
        total = result['counts'][0]['total'] if result['counts'] else 0
        return {'results': [serialize(d) for d in result['results']], 'total': total,
                'page': page, 'limit': limit, 'total_pages': (total+limit-1)//limit}

    def detail(self, report_id):
        result = self.database().reports.find_one({'report_id': report_id}, {'_id': 0})
        if not result:
            raise HTTPException(404, 'Report was not found.')
        return result

    def update(self, report_id, status):
        db = self.database()
        # Atomic per-document status/timestamp mutation. No fabricated history.
        result = db.reports.find_one_and_update({'report_id': report_id},
                     {'$set': {'status': status, 'updated_at': datetime.now(timezone.utc)}},
                     return_document=ReturnDocument.AFTER, projection={'_id': 0})
        if not result:
            raise HTTPException(404, 'Report was not found.')
        return serialize(result)

    def statistics(self, days=None):
        db = self.database()
        match = {} if days is None else {'created_at': {'$gte': datetime.now(timezone.utc)-timedelta(days=days)}}
        def groups(field):
            return [{'$group': {'_id': '$'+field, 'count': {'$sum': 1}}}]
        result = next(iter(db.reports.aggregate([{'$match': match}, {'$facet': {
            'statuses': groups('status'), 'categories': groups('category'), 'severities': groups('severity'),
            'created': [{'$group': {'_id': {'$dateToString': {'format': '%Y-%m-%d', 'date': '$created_at', 'timezone': 'UTC'}}, 'reports': {'$sum': 1}}}],
            'resolved': [{'$match': {'status': 'resolved'}}, {'$group': {'_id': {'$dateToString': {'format': '%Y-%m-%d', 'date': '$updated_at', 'timezone': 'UTC'}}, 'resolved': {'$sum': 1}}}],
            'duration': [{'$match': {'status': 'resolved'}}, {'$group': {'_id': None, 'average_hours': {'$avg': {'$divide': [{'$subtract': ['$updated_at', '$created_at']}, 3600000]}}}}]
        }}], maxTimeMS=5000)))
        distributions = {key: {item['_id']: item['count'] for item in result[key]} for key in ('statuses','categories','severities')}
        statuses = distributions['statuses']; total = sum(statuses.values())
        timeline = {}
        for row in result['created']:
            timeline.setdefault(row['_id'], {'date': row['_id'], 'reports': 0, 'resolved': 0})['reports'] = row['reports']
        for row in result['resolved']:
            timeline.setdefault(row['_id'], {'date': row['_id'], 'reports': 0, 'resolved': 0})['resolved'] = row['resolved']
        return {'total_reports': total, **{s+'_reports': statuses.get(s, 0) for s in ('pending','under_review','in_progress','resolved')},
                'critical_reports': distributions['severities'].get('critical', 0),
                'category_distribution': distributions['categories'], 'severity_distribution': distributions['severities'],
                'status_distribution': statuses,
                'resolution_statistics': {'resolved': statuses.get('resolved', 0), 'resolution_rate': statuses.get('resolved', 0)/total if total else 0,
                    'average_hours': result['duration'][0]['average_hours'] if result['duration'] else None,
                    'method': 'Current resolved status and last updated_at; not a status-history audit.'},
                'recent_report_counts': sorted(timeline.values(), key=lambda d: d['date']), 'scope_days': days}
