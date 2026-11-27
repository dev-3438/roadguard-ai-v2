"""MOCK DATABASE unit/API tests; never evidence of real Atlas persistence."""
import os
from pathlib import Path
import unittest
from unittest.mock import patch
from uuid import uuid4
import mongomock
from mongomock.gridfs import enable_gridfs_integration
from fastapi.testclient import TestClient
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from app.main import create_app
from app.core.config import Settings
from app.ai.model_loader import ModelUnavailable
from app.ai.detection_service import InferenceError

enable_gridfs_integration()
PHOTO = (Path(__file__).parent/'fixtures/China_Drone_000008.jpg').read_bytes()
FIELDS = {'title':'Unit fixture road report', 'description':'Synthetic unit test description of road damage.',
          'category':'pothole', 'severity':'high', 'latitude':'0', 'longitude':'0'}

class ReportApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(Settings('', 'roadguard_ai_test_mock', 'test', ('http://localhost:5173',)))
        self.context = TestClient(self.app); self.client = self.context.__enter__()
        self.mongo = mongomock.MongoClient(tz_aware=True)
        connection = self.app.state.database
        connection.client = self.mongo; connection.database = self.mongo['roadguard_ai_test_mock']
        self.db = connection.database
        self.prediction = patch.object(self.app.state.detector, '_predict', return_value=[])
        self.predict = self.prediction.start()
    def tearDown(self):
        self.prediction.stop(); self.context.__exit__(None,None,None)
    def create(self, fields=None, image=PHOTO, key=None):
        return self.client.post('/api/v1/reports', data=fields or FIELDS,
                files={'image':('untrusted/../../x.jpg',image,'image/jpeg')},
                headers={'Idempotency-Key':key} if key else {})
    def test_create_gridfs_bson_and_read(self):
        r = self.create(); self.assertEqual(r.status_code,201,r.text)
        report = r.json(); document = self.db.reports.find_one({'report_id':report['report_id']})
        self.assertNotIsInstance(document['image_file_id'],str)
        self.assertIsNotNone(document['created_at'].tzinfo)
        self.assertEqual(document['observation_source'],'manual_observation')
        self.assertEqual(report['detection']['total_detections'],0)
        self.predict.assert_called_once()
        self.assertEqual(self.db['fs.files'].count_documents({}),1)
        stored = self.db['fs.files'].find_one()
        self.assertNotIn('untrusted',stored['filename'])
        self.assertEqual(stored['metadata']['content_type'],'image/jpeg')
        fetched=self.client.get(report['image_url']);self.assertEqual(fetched.status_code,200)
        self.assertEqual(fetched.content,PHOTO)
        self.assertTrue(fetched.headers['content-type'].startswith('image/jpeg'))
        self.assertEqual(self.client.get('/api/v1/reports/'+report['report_id']).json(),report)
        self.assertNotIn('image_file_id',report);self.assertNotIn('_request_digest',report)
    def test_pagination_filters_and_indexes(self):
        for category in ('pothole','other','longitudinal_crack'):
            self.assertEqual(self.create({**FIELDS,'category':category}).status_code,201)
        r=self.client.get('/api/v1/reports?page=2&limit=2').json()
        self.assertEqual((r['total'],len(r['results']),r['total_pages']),(3,1,2))
        r=self.client.get('/api/v1/reports?category=other&severity=high&status=pending').json()
        self.assertEqual(r['total'],1)
        indexes=self.db.reports.index_information()
        self.assertTrue(indexes['report_id_1']['unique'])
        self.assertTrue(all(any(i['key'][0][0]==f for i in indexes.values()) for f in ('created_at','status','category','severity')))
    def test_atomic_status_update(self):
        report=self.create().json(); url='/api/v1/reports/'+report['report_id']
        for status in ('under_review','in_progress','resolved','rejected','pending'):
            r=self.client.patch(url,json={'status':status})
            self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['status'],status)
            self.assertEqual(self.client.get(url).json()['status'],status)
        self.assertEqual(self.client.patch(url,json={'status':'invented'}).status_code,422)
        self.assertEqual(self.client.patch(url,json={'status':'resolved','confidence':1}).status_code,422)
    def test_cleanup_on_failed_insert(self):
        with patch.object(self.db.reports,'insert_one',side_effect=OperationFailure('secret')):
            r=self.create()
        self.assertEqual(r.status_code,503,r.text);self.assertNotIn('secret',r.text)
        self.assertEqual(self.db['fs.files'].count_documents({}),0)
        self.assertEqual(self.db['fs.chunks'].count_documents({}),0)
    def test_idempotency_retry_and_conflict(self):
        key=str(uuid4());a=self.create(key=key);b=self.create(key=key)
        self.assertEqual(a.json(),b.json());self.predict.assert_called_once()
        self.assertEqual(self.db.reports.count_documents({}),1)
        self.assertEqual(self.db['fs.files'].count_documents({}),1)
        self.assertEqual(self.create({**FIELDS,'title':'Changed title'},key=key).status_code,409)
    def test_invalid_fields(self):
        for key,value in [('latitude','91'),('longitude','181'),('latitude','nan'),('description','short'),
                          ('title','   '),('category','road_crack'),('severity','severe')]:
            with self.subTest(key=key,value=value):
                self.assertEqual(self.create({**FIELDS,key:value}).status_code,422)
        missing={k:v for k,v in FIELDS.items() if k!='latitude'}
        self.assertEqual(self.create(missing).status_code,422);self.predict.assert_not_called()
    def test_forged_detections_rejected(self):
        self.assertEqual(self.create({**FIELDS,'detection':'{"confidence":1}'}).status_code,422)
        self.predict.assert_not_called()
    def test_invalid_and_oversized_images(self):
        for image,status in [(b'',400),(b'garbage',415),(b'\xff\xd8\xffbad',400),(b'x'*(10*1024*1024+1),413)]:
            self.assertEqual(self.create(image=image).status_code,status)
        self.assertEqual(self.db.reports.count_documents({}),0);self.predict.assert_not_called()
    def test_ai_unavailable_and_failure_do_not_store(self):
        for error,status in [(ModelUnavailable('Verified model unavailable.'),503),(InferenceError('Inference failed.'),500)]:
            self.predict.side_effect=error;self.assertEqual(self.create().status_code,status)
        self.assertEqual(self.db['fs.files'].count_documents({}),0)
        self.assertEqual(self.db.reports.count_documents({}),0)
    def test_unknown_and_invalid_ids(self):
        for suffix in ('','/image'):
            self.assertEqual(self.client.get('/api/v1/reports/'+str(uuid4())+suffix).status_code,404)
            self.assertEqual(self.client.get('/api/v1/reports/bad'+suffix).status_code,422)
        self.assertEqual(self.client.patch('/api/v1/reports/'+str(uuid4()),json={'status':'resolved'}).status_code,404)
    def test_missing_gridfs_image(self):
        r=self.create().json();self.db['fs.files'].delete_many({})
        self.assertEqual(self.client.get(r['image_url']).status_code,404)
    def test_query_validation(self):
        for query in ('page=0','limit=101','status=bad','category=bad','severity=bad'):
            self.assertEqual(self.client.get('/api/v1/reports?'+query).status_code,422)
        self.assertEqual(self.client.get('/api/v1/stats?days=0').status_code,422)
    def test_stats_aggregation_contract_mocked_output(self):
        output={'statuses':[{'_id':'pending','count':2},{'_id':'resolved','count':1}],
                'categories':[{'_id':'pothole','count':3}], 'severities':[{'_id':'critical','count':3}],
                'created':[{'_id':'2026-11-27','reports':3}], 'resolved':[{'_id':'2026-11-28','resolved':1}],
                'duration':[{'_id':None,'average_hours':24}]}
        with patch.object(self.db.reports,'aggregate',return_value=iter([output])) as aggregate:
            r=self.client.get('/api/v1/stats')
        self.assertEqual(r.status_code,200,r.text)
        stats=r.json();self.assertEqual(stats['total_reports'],3)
        self.assertEqual(stats['pending_reports'],2);self.assertEqual(stats['resolved_reports'],1)
        self.assertEqual(stats['critical_reports'],3);self.assertEqual(stats['resolution_statistics']['average_hours'],24)
        self.assertIn('$facet',aggregate.call_args.args[0][1])
    def test_database_unavailable(self):
        with patch.object(self.mongo.admin,'command',side_effect=ServerSelectionTimeoutError('secret')):
            r=self.client.get('/api/v1/reports')
        self.assertEqual(r.status_code,503);self.assertNotIn('secret',r.text)
    def test_missing_database_credentials(self):
        with TestClient(create_app(Settings('','roadguard_ai','test',()))) as client:
            for url in ('/api/v1/reports','/api/v1/stats'):
                self.assertEqual(client.get(url).status_code,503)
            self.assertEqual(client.get('/health').status_code,200)

    @unittest.skipUnless(os.getenv("RUN_REAL_AI_TESTS")=="1", "Real model + mock database opt-in")
    def test_real_ai_creation_once_with_mock_gridfs(self):
        # Genuine model, MOCK database: verifies orchestration, NOT Atlas persistence.
        self.prediction.stop()
        detector=self.app.state.detector
        key=str(uuid4())
        with patch.object(detector, '_predict', wraps=detector._predict) as real_predict:
            response=self.create(key=key)
            self.assertEqual(response.status_code,201,response.text)
            self.assertGreater(response.json()['detection']['total_detections'],0)
            self.assertEqual(self.create(key=key).json(),response.json())
            self.assertEqual(real_predict.call_count,1)
            self.assertEqual(self.db.reports.count_documents({}),1)
