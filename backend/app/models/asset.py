import uuid
from sqlalchemy import Column, ForeignKey, Integer, String
from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


class UploadedAsset(Base):
    __tablename__ = "uploaded_assets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    form_id = Column(
        String(36),
        ForeignKey("forms.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    question_id = Column(String(36), nullable=True)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    content_type = Column(String(120), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    storage_path = Column(String(500), nullable=False)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
