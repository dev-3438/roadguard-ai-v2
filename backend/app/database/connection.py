"""Optional MongoDB lifecycle. Reports create indexes lazily, only after a real ping."""
import logging
from typing import Literal

from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import InvalidName, PyMongoError

from app.core.config import Settings

logger = logging.getLogger(__name__)
DatabaseStatus = Literal["not_configured", "connected", "unavailable"]


class DatabaseConnection:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client: MongoClient | None = None
        self.database: Database | None = None
        self.status: DatabaseStatus = "not_configured"

    def initialize(self) -> DatabaseStatus:
        """Reusable, bounded startup probe. Safe to call more than once."""
        self.close()
        if not self.settings.mongodb_uri:
            self.status = "not_configured"
            logger.info("MongoDB is not configured. API will run without a database.")
            return self.status
        try:
            self.client = MongoClient(
                self.settings.mongodb_uri,
                serverSelectionTimeoutMS=2000,
                connectTimeoutMS=2000,
                socketTimeoutMS=5000,
                maxPoolSize=30,
                maxIdleTimeMS=60000,
                tz_aware=True,
                w="majority",
                retryWrites=True,
            )
            self.client.admin.command("ping")
            self.database = self.client[self.settings.database_name]
            self.status = "connected"
            logger.info("MongoDB startup connection verified.")
        except (PyMongoError, InvalidName, ValueError):
            # Do not log exceptions or URIs: they may contain credentials.
            self.close()
            self.status = "unavailable"
            logger.warning("MongoDB unavailable. Check backend configuration and Atlas network access.")
        return self.status

    def probe(self) -> DatabaseStatus:
        """Current ping; status is never inferred from client construction alone."""
        if self.client is None:
            return self.initialize()
        try:
            self.client.admin.command("ping")
            self.status = "connected"
        except PyMongoError:
            self.status = "unavailable"
        return self.status

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
        self.client = None
        self.database = None
        self.status = "not_configured"
