from pathlib import Path
from functools import lru_cache
from pydantic import Field, HttpUrl, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT / "Secrets" / ".env", extra="ignore", case_sensitive=False)
    supabase_url: HttpUrl
    supabase_publishable_key: SecretStr
    supabase_secret_key: SecretStr
    database_url: SecretStr
    cors_allowed_origins: list[str] = ["http://localhost:3000"]
    storage_external_bucket: str = "external-confirmations"
    storage_generated_bucket: str = "generated-confirmations"
    storage_signed_url_ttl_seconds: int = Field(300, ge=1, le=3600)
    max_upload_mb: int = Field(5, ge=1, le=30)
    max_document_pages: int = Field(20, ge=1, le=100)
    ocr_timeout_seconds: int = 30
    ocr_render_dpi: int = 150
    azure_document_intelligence_enabled: bool = False
    azure_document_intelligence_endpoint: str = ""
    azure_document_intelligence_key: SecretStr = SecretStr("")
    azure_document_intelligence_model: str = "prebuilt-layout"
    azure_document_intelligence_max_mb: int = 4
    azure_document_intelligence_max_pages_per_request: int = 2
    azure_document_intelligence_monthly_page_budget: int = 0
    genai_enabled: bool = False
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = ""
    genai_timeout_seconds: int = 12
    genai_max_requests_per_day: int = 0
    matching_min_score: float = Field(.95, ge=0, le=1)
    matching_min_margin: float = Field(.1, ge=0, le=1)
    queue_max_attempts: int = Field(3, ge=1, le=10)
    queue_visibility_timeout_seconds: int = 300
    bootstrap_admin_email: str = ""
    bootstrap_admin_password: SecretStr = SecretStr("")

@lru_cache
def settings():
    return Settings()

