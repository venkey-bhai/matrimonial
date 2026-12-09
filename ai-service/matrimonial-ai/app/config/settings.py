import os
from functools import lru_cache
from pathlib import Path
from pydantic import BaseModel


def _load_root_env() -> None:
    """Load key=value pairs from workspace .env if present without overriding OS env vars."""
    current = Path(__file__).resolve()
    for parent in current.parents:
        env_file = parent / ".env"
        if env_file.is_file():
            for raw_line in env_file.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"')
                if key and key not in os.environ:
                    os.environ[key] = value
            break


class Settings(BaseModel):
    service_name: str = "matrimonial-ai"
    environment: str = "development"
    host: str = "0.0.0.0"
    port: int = 8000
    log_level: str = "INFO"
    tesseract_cmd: str = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"


@lru_cache
def get_settings() -> Settings:
    _load_root_env()
    return Settings(
        environment=os.getenv("AI_SERVICE_ENV", "development"),
        host=os.getenv("AI_SERVICE_HOST", "0.0.0.0"),
        port=int(os.getenv("AI_SERVICE_PORT", "8000")),
        log_level=os.getenv("AI_LOG_LEVEL", "INFO"),
        tesseract_cmd=os.getenv(
            "TESSERACT_CMD",
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        ),
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite",
    )
