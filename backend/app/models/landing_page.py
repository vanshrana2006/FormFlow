import uuid
from sqlalchemy import Column, ForeignKey, JSON, String, Text
from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


class LandingPage(Base):
    __tablename__ = "landing_pages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title = Column(String(255), nullable=False, default="Untitled Page")
    slug = Column(String(120), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="draft", index=True)
    blocks = Column(JSON, nullable=False, default=list)
    theme = Column(
        JSON,
        nullable=False,
        default=lambda: {
            "background_color": "#FFFFFF",
            "accent_color": "#191919",
            "text_color": "#191919",
        },
    )
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)
