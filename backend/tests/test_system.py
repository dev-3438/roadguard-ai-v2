import unittest
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

from app.core.config import Settings
from app.database.connection import DatabaseConnection
from app.main import create_app

SETTINGS = Settings("", "roadguard_ai", "test", ("http://localhost:5173",))


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client_context = TestClient(create_app(SETTINGS))
        self.client = self.client_context.__enter__()

    def tearDown(self):
        self.client_context.__exit__(None, None, None)

    def test_root(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Welcome to RoadGuard AI API", "status": "running"})

    def test_health_without_database(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "healthy", "service": "roadguard-ai"})

    def test_versioned_test(self):
        self.assertEqual(self.client.get("/api/v1/test").json()["status"], "available")

    def test_database_not_configured(self):
        self.assertEqual(self.client.get("/api/v1/database/status").json()["status"], "not_configured")

    def test_docs(self):
        self.assertEqual(self.client.get("/docs").status_code, 200)
        self.assertEqual(self.client.get("/openapi.json").json()["info"]["title"], "RoadGuard AI API")

    def test_allowed_cors(self):
        response = self.client.get("/health", headers={"Origin": "http://localhost:5173"})
        self.assertEqual(response.headers["access-control-allow-origin"], "http://localhost:5173")

    def test_untrusted_cors(self):
        response = self.client.get("/health", headers={"Origin": "https://untrusted.example"})
        self.assertNotIn("access-control-allow-origin", response.headers)

    def test_missing_route(self):
        self.assertEqual(self.client.get("/missing").status_code, 404)


class DatabaseTests(unittest.TestCase):
    def test_missing_configuration(self):
        connection = DatabaseConnection(SETTINGS)
        self.assertEqual(connection.initialize(), "not_configured")
        self.assertIsNone(connection.client)

    def test_invalid_uri(self):
        connection = DatabaseConnection(Settings("invalid://uri", "roadguard_ai", "test", ()))
        self.assertEqual(connection.initialize(), "unavailable")

    @patch("app.database.connection.MongoClient")
    def test_unavailable_database(self, client):
        client.return_value.admin.command.side_effect = ServerSelectionTimeoutError("unavailable")
        connection = DatabaseConnection(Settings("mongodb://127.0.0.1", "roadguard_ai", "test", ()))
        self.assertEqual(connection.initialize(), "unavailable")
        client.return_value.close.assert_called_once()

    @patch("app.database.connection.MongoClient")
    def test_success_and_cleanup(self, client):
        client.return_value = MagicMock()
        connection = DatabaseConnection(Settings("mongodb://127.0.0.1", "roadguard_ai", "test", ()))
        self.assertEqual(connection.initialize(), "connected")
        client.return_value.admin.command.assert_called_once_with("ping")
        connection.close()
        self.assertIsNone(connection.client)
        client.return_value.close.assert_called_once()


if __name__ == "__main__":
    unittest.main()
