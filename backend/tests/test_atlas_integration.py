"""OPT-IN REAL Atlas + real AI. Never substitutes mongomock or touches production DB.
Set RUN_ATLAS_TESTS=1, MONGODB_TEST_URI and MONGODB_TEST_DATABASE=roadguard_ai_test_<suffix>.
Only this test's UUID report/image is cleaned up; no drop_database call.
"""
import os
from pathlib import Path
import unittest
from uuid import uuid4
from urllib.parse import urlsplit
from fastapi.testclient import TestClient
from app.core.config import Settings
from app.main import create_app
from pymongo import MongoClient
from gridfs import GridFS

@unittest.skipUnless(os.getenv('RUN_ATLAS_TESTS')=='1', 'Real Atlas integration requires explicit isolated test configuration')
class AtlasIntegrationTests(unittest.TestCase):
    def test_real_model_gridfs_report_and_app_restart_persistence(self):
        uri=os.getenv('MONGODB_TEST_URI','').strip()
        name=os.getenv('MONGODB_TEST_DATABASE','').strip()
        self.assertTrue(uri, 'MONGODB_TEST_URI is required; no production URI fallback.')
        self.assertTrue(name.startswith('roadguard_ai_test_') and name!='roadguard_ai_test_', 'Refusing unsafe test database name.')
        self.assertNotEqual(name,os.getenv('DATABASE_NAME','roadguard_ai'), 'Test database must differ from application DB.')
        parsed=urlsplit(uri)
        hosts=parsed.netloc.rsplit('@',1)[-1].split(',')
        self.assertTrue(parsed.scheme in ('mongodb','mongodb+srv') and hosts and all(host.split(':')[0].lower().endswith('.mongodb.net') for host in hosts), 'This verification requires Atlas hostnames, not a local/mock replacement.')
        settings=Settings(uri,name,'test',())
        photo=(Path(__file__).parent/'fixtures/China_Drone_000008.jpg').read_bytes()
        key=str(uuid4()); report_id=None
        mongo=MongoClient(uri,serverSelectionTimeoutMS=5000,tz_aware=True)
        try:
            self.assertEqual(mongo.admin.command('ping')['ok'],1)
            with TestClient(create_app(settings)) as client:
                before=client.get('/api/v1/stats');self.assertEqual(before.status_code,200,before.text)
                response=client.post('/api/v1/reports',headers={'Idempotency-Key':key},
                    data={'title':'Atlas integration TEST ONLY','description':'Isolated automated persistence verification; not a citizen incident.',
                          'category':'transverse_crack','severity':'low','latitude':'0','longitude':'0'},
                    files={'image':('test.jpg',photo,'image/jpeg')})
                self.assertEqual(response.status_code,201,response.text)
                report=response.json();report_id=report['report_id']
                self.assertEqual(report_id,key)
                self.assertGreater(report['detection']['total_detections'],0)
                self.assertEqual(client.get(report['image_url']).content,photo)
                doc=mongo[name].reports.find_one({'report_id':report_id})
                self.assertIsNotNone(doc);self.assertEqual(GridFS(mongo[name]).get(doc['image_file_id']).read(),photo)
                self.assertTrue(mongo[name].reports.index_information()['report_id_1']['unique'])
                response=client.patch('/api/v1/reports/'+report_id,json={'status':'under_review'})
                self.assertEqual(response.status_code,200,response.text)
                response=client.patch('/api/v1/reports/'+report_id,json={'status':'resolved'})
                self.assertEqual(response.status_code,200,response.text)
            # A NEW application lifespan and NEW MongoClient must read committed data.
            with TestClient(create_app(settings)) as restarted:
                response=restarted.get('/api/v1/reports/'+report_id)
                self.assertEqual(response.status_code,200,response.text)
                self.assertEqual(response.json()['status'],'resolved')
                self.assertEqual(restarted.get(report['image_url']).content,photo)
                listing=restarted.get('/api/v1/reports?category=transverse_crack&status=resolved&limit=1')
                self.assertEqual(listing.status_code,200,listing.text)
                stats=restarted.get('/api/v1/stats').json()
                self.assertEqual(stats['total_reports'],before.json()['total_reports']+1)
                self.assertEqual(stats['resolved_reports'],before.json()['resolved_reports']+1)
                self.assertEqual(stats['category_distribution']['transverse_crack'],mongo[name].reports.count_documents({'category':'transverse_crack'}))
        finally:
            doc=mongo[name].reports.find_one({'report_id':key})
            if doc:
                mongo[name].reports.delete_one({'report_id':key})
                GridFS(mongo[name]).delete(doc['image_file_id'])
            mongo.close()
