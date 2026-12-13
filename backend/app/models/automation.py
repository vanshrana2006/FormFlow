import uuid
from sqlalchemy import Boolean, Column, ForeignKey, Index, Integer, JSON, String, Text, text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


class Automation(Base):
    __tablename__ = "automations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    enabled = Column(Boolean, nullable=False, default=True, index=True)
    trigger_type = Column(String(40), nullable=False, default="form_submission")
    trigger_config = Column(JSON, nullable=False, default=dict)
    actions = Column(JSON, nullable=False, default=list)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    executions = relationship(
        "AutomationExecution",
        back_populates="automation",
        cascade="all, delete-orphan",
        order_by="AutomationExecution.executed_at.desc()",
        passive_deletes=True,
    )


class AutomationExecution(Base):
    __tablename__ = "automation_executions"
    __table_args__ = (
        Index(
            "uq_auto_exec_event_attempt",
            "automation_id",
            "trigger_event_id",
            "attempts",
            unique=True,
            sqlite_where=text("trigger_event_id IS NOT NULL"),
            postgresql_where=text("trigger_event_id IS NOT NULL"),
        ),
    )

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    automation_id = Column(
        String(36),
        ForeignKey("automations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    trigger_event_id = Column(String(120), nullable=True)
    status = Column(String(30), nullable=False, default="success")
    attempts = Column(Integer, nullable=False, default=1)
    step_results = Column(JSON, nullable=False, default=list)
    error_message = Column(Text, nullable=True)
    executed_at = Column(UTCDateTime(), nullable=False, default=utcnow, index=True)

    automation = relationship("Automation", back_populates="executions")
