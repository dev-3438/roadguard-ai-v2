"""Environment configuration; .env is resolved independently of the working directory."""
import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")


@dataclass(frozen=True)
class Settings:
    mongodb_uri: str
    database_name: str
    environment: str
    cors_origins: tuple[str, ...]

    @classmethod
    def from_environment(cls) -> "Settings":
        return cls(
            mongodb_uri=os.getenv("MONGODB_URI", "").strip(),
            database_name=os.getenv("DATABASE_NAME", "roadguard_ai").strip() or "roadguard_ai",
            environment=os.getenv("ENVIRONMENT", "development").strip() or "development",
            cors_origins=tuple(
                origin.strip()
                for origin in os.getenv(
                    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
                ).split(",")
                if origin.strip()
            ),
        )
