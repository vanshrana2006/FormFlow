import uuid
from sqlalchemy import Boolean, Column, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


class Integration(Base):
    __tablename__ = "integrations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    provider = Column(String(50), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    status = Column(String(30), nullable=False, default="unconfigured")
    config = Column(JSON, nullable=False, default=dict)
    has_credentials = Column(Boolean, nullable=False, default=False)
    encrypted_credentials = Column(Text, nullable=True)
    enabled = Column(Boolean, nullable=False, default=False)
    last_tested_at = Column(UTCDateTime(), nullable=True)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    logs = relationship(
        "IntegrationLog",
        back_populates="integration",
        cascade="all, delete-orphan",
        order_by="IntegrationLog.created_at.desc()",
        passive_deletes=True,
    )


class IntegrationLog(Base):
    __tablename__ = "integration_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    integration_id = Column(
        String(36),
        ForeignKey("integrations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_type = Column(String(60), nullable=False)
    status = Column(String(30), nullable=False)
    http_status = Column(Integer, nullable=True)
    request_summary = Column(JSON, nullable=False, default=dict)
    response_summary = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    attempts = Column(Integer, nullable=False, default=1)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow, index=True)

    integration = relationship("Integration", back_populates="logs")
