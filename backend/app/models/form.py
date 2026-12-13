import uuid
from sqlalchemy import Boolean, Column, ForeignKey, Index, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


def default_theme() -> dict:
    return {
        "background_color": "#FFFFFF",
        "text_color": "#191919",
        "accent_color": "#191919",
        "button_text_color": "#FFFFFF",
        "font_family": "Inter",
        "font_size": "md",
        "alignment": "left",
        "form_width": "medium",
        "button_style": "rounded",
        "button_text": "Continue",
        "logo_url": None,
        "background_image_url": None,
    }


def default_welcome_screen() -> dict:
    return {
        "enabled": False,
        "title": "Welcome!",
        "description": "Please take a moment to fill out this form.",
        "button_text": "Start",
    }


def default_form_settings() -> dict:
    return {
        "show_progress_bar": True,
        "show_question_numbers": True,
        "redirect_url": None,
        "collect_contact": True,
        "consent_required": False,
    }


class Form(Base):
    __tablename__ = "forms"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title = Column(String(255), nullable=False, default="Untitled form")
    description = Column(Text, nullable=True)
    status = Column(String(20), nullable=False, default="draft", index=True)
    share_id = Column(String(32), unique=True, nullable=True, index=True)
    theme = Column(JSON, nullable=False, default=default_theme)
    welcome_screen = Column(JSON, nullable=True, default=default_welcome_screen)
    settings = Column(JSON, nullable=True, default=default_form_settings)
    thank_you_message = Column(
        Text,
        nullable=False,
        default="Thank you for completing this form!",
    )
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    pages = relationship(
        "FormPage",
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="FormPage.position",
        passive_deletes=True,
    )
    questions = relationship(
        "Question",
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="Question.position",
        passive_deletes=True,
    )
    logic_rules = relationship(
        "LogicRule",
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="LogicRule.position",
        passive_deletes=True,
    )
    responses = relationship(
        "Response",
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="Response.submitted_at.desc()",
        passive_deletes=True,
    )
    comments = relationship(
        "FormComment",
        back_populates="form",
        cascade="all, delete-orphan",
        order_by="FormComment.created_at.desc()",
        passive_deletes=True,
    )


class FormPage(Base):
    __tablename__ = "form_pages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    form_id = Column(
        String(36),
        ForeignKey("forms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False, default="Page 1")
    description = Column(Text, nullable=True)
    position = Column(Integer, nullable=False, default=0)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    form = relationship("Form", back_populates="pages")
    questions = relationship("Question", back_populates="page")

    __table_args__ = (Index("ix_form_pages_form_position", "form_id", "position"),)


class LogicRule(Base):
    __tablename__ = "logic_rules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    form_id = Column(
        String(36),
        ForeignKey("forms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    source_question_id = Column(
        String(36),
        ForeignKey("questions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    condition_operator = Column(String(32), nullable=False, default="equals")
    condition_value = Column(JSON, nullable=True)
    action_type = Column(String(32), nullable=False, default="jump_to_question")
    target_question_id = Column(
        String(36),
        ForeignKey("questions.id", ondelete="SET NULL"),
        nullable=True,
    )
    target_url = Column(String(500), nullable=True)
    position = Column(Integer, nullable=False, default=0)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)

    form = relationship("Form", back_populates="logic_rules")


class FormComment(Base):
    __tablename__ = "form_comments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    form_id = Column(
        String(36),
        ForeignKey("forms.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id = Column(
        String(36),
        ForeignKey("questions.id", ondelete="SET NULL"),
        nullable=True,
    )
    author_name = Column(String(120), nullable=False, default="Creator")
    content = Column(Text, nullable=False)
    resolved = Column(Boolean, nullable=False, default=False)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)

    form = relationship("Form", back_populates="comments")
