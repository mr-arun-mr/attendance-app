from pydantic_settings import BaseSettings
from typing import List
import json
import os
import pathlib


def _default_db_url() -> str:
    user_data = os.environ.get("ELECTRON_USER_DATA")
    if user_data:
        db_dir = pathlib.Path(user_data)
    else:
        db_dir = pathlib.Path(__file__).parent.parent.parent / "data"
    db_dir.mkdir(parents=True, exist_ok=True)
    return f"sqlite+aiosqlite:///{db_dir / 'attendance.db'}"


def _default_face_data_dir() -> str:
    user_data = os.environ.get("ELECTRON_USER_DATA")
    if user_data:
        return str(pathlib.Path(user_data) / "face_data")
    return str(pathlib.Path(__file__).parent.parent.parent / "face_data")


class Settings(BaseSettings):
    DATABASE_URL: str = ""
    SECRET_KEY: str = "change-me-to-a-long-random-string"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    BACKEND_CORS_ORIGINS: List[str] = []
    RECOGNITION_THRESHOLD: float = 0.55
    MIN_FACE_SIZE: int = 60
    ADMIN_EMAIL: str = "admin@attendance.local"
    ADMIN_PASSWORD: str = "admin123"
    FACE_DATA_DIR: str = ""
    BACKEND_PORT: int = 8000
    BACKEND_HOST: str = "127.0.0.1"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    def __init__(self, **values):
        super().__init__(**values)
        if isinstance(self.BACKEND_CORS_ORIGINS, str):
            self.BACKEND_CORS_ORIGINS = json.loads(self.BACKEND_CORS_ORIGINS)
        if not self.DATABASE_URL:
            self.DATABASE_URL = _default_db_url()
        if not self.FACE_DATA_DIR:
            self.FACE_DATA_DIR = _default_face_data_dir()


settings = Settings()
