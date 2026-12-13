import uuid
from sqlalchemy import Boolean, Column, ForeignKey, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.core.types import UTCDateTime, utcnow


class Contact(Base):
    __tablename__ = "contacts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    email = Column(String(255), nullable=False, index=True)
    first_name = Column(String(120), nullable=True)
    last_name = Column(String(120), nullable=True)
    phone = Column(String(60), nullable=True)
    company = Column(String(200), nullable=True)
    marketing_consent = Column(Boolean, nullable=False, default=False)
    tags = Column(JSON, nullable=False, default=list)
    metadata_json = Column(JSON, nullable=False, default=dict)
    source_form_id = Column(
        String(36),
        ForeignKey("forms.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    list_memberships = relationship(
        "ContactListMember",
        back_populates="contact",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (
        UniqueConstraint("workspace_id", "email", name="uq_contacts_workspace_email"),
    )


class ContactList(Base):
    __tablename__ = "contact_lists"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    workspace_id = Column(
        String(36),
        ForeignKey("workspaces.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(UTCDateTime(), nullable=False, default=utcnow)
    updated_at = Column(UTCDateTime(), nullable=False, default=utcnow, onupdate=utcnow)

    members = relationship(
        "ContactListMember",
        back_populates="contact_list",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class ContactListMember(Base):
    __tablename__ = "contact_list_members"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    list_id = Column(
        String(36),
        ForeignKey("contact_lists.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    contact_id = Column(
        String(36),
        ForeignKey("contacts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    added_at = Column(UTCDateTime(), nullable=False, default=utcnow)

    contact_list = relationship("ContactList", back_populates="members")
    contact = relationship("Contact", back_populates="list_memberships")

    __table_args__ = (
        UniqueConstraint("list_id", "contact_id", name="uq_contact_list_member"),
    )
