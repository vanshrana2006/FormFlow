import csv
import io
from typing import Any, Dict, List, Optional
from email_validator import EmailNotValidError, validate_email
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import AppError, BadRequestError, NotFoundError
from app.core.security import sanitize_csv_cell
from app.core.types import utcnow
from app.models.contact import Contact, ContactList, ContactListMember
from app.models.form import Form
from app.schemas.platform import (
    ContactCreate,
    ContactImportResult,
    ContactListCreate,
    ContactListOut,
    ContactListUpdate,
    ContactOut,
    ContactUpdate,
)


class ContactService:
    def __init__(self, db: Session):
        self.db = db

    def list_contacts(
        self,
        workspace_id: str,
        search: Optional[str] = None,
        list_id: Optional[str] = None,
        consent: Optional[bool] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> List[ContactOut]:
        stmt = (
            select(Contact)
            .where(Contact.workspace_id == workspace_id)
            .options(selectinload(Contact.list_memberships))
            .order_by(Contact.updated_at.desc())
        )
        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Contact.email.ilike(term),
                    Contact.first_name.ilike(term),
                    Contact.last_name.ilike(term),
                    Contact.company.ilike(term),
                )
            )
        if consent is not None:
            stmt = stmt.where(Contact.marketing_consent == consent)
        if list_id:
            stmt = stmt.join(
                ContactListMember, ContactListMember.contact_id == Contact.id
            ).where(ContactListMember.list_id == list_id)

        stmt = stmt.offset(offset).limit(limit)
        contacts = list(self.db.execute(stmt).scalars().all())
        return [self._to_out(c) for c in contacts]

    def get_contact(self, contact_id: str, workspace_id: str) -> ContactOut:
        contact = self.db.execute(
            select(Contact)
            .where(Contact.id == contact_id, Contact.workspace_id == workspace_id)
            .options(selectinload(Contact.list_memberships))
        ).scalar_one_or_none()
        if not contact:
            raise NotFoundError("Contact not found")
        return self._to_out(contact)

    def create_contact(
        self, workspace_id: str, payload: ContactCreate
    ) -> ContactOut:
        normalized_email = str(payload.email).strip().lower()
        existing = self.db.execute(
            select(Contact).where(
                Contact.workspace_id == workspace_id,
                func.lower(Contact.email) == normalized_email,
            )
        ).scalar_one_or_none()
        if existing:
            raise AppError(
                f"A contact with email '{normalized_email}' already exists.",
                status_code=409,
            )

        contact = Contact(
            workspace_id=workspace_id,
            email=normalized_email,
            first_name=payload.first_name,
            last_name=payload.last_name,
            phone=payload.phone,
            company=payload.company,
            marketing_consent=payload.marketing_consent,
            tags=payload.tags,
        )
        self.db.add(contact)
        self.db.flush()

        for lid in set(payload.list_ids):
            lst = self.db.get(ContactList, lid)
            if lst and lst.workspace_id == workspace_id:
                self.db.add(ContactListMember(list_id=lid, contact_id=contact.id))

        self.db.commit()
        return self.get_contact(contact.id, workspace_id=workspace_id)

    def update_contact(
        self, contact_id: str, workspace_id: str, payload: ContactUpdate
    ) -> ContactOut:
        contact = self.db.execute(
            select(Contact)
            .where(Contact.id == contact_id, Contact.workspace_id == workspace_id)
            .options(selectinload(Contact.list_memberships))
        ).scalar_one_or_none()
        if not contact:
            raise NotFoundError("Contact not found")

        if payload.email is not None:
            new_email = str(payload.email).strip().lower()
            if new_email != contact.email.lower():
                dup = self.db.execute(
                    select(Contact).where(
                        Contact.workspace_id == workspace_id,
                        func.lower(Contact.email) == new_email,
                        Contact.id != contact_id,
                    )
                ).scalar_one_or_none()
                if dup:
                    raise AppError(
                        f"A contact with email '{new_email}' already exists.",
                        status_code=409,
                    )
                contact.email = new_email

        if payload.first_name is not None:
            contact.first_name = payload.first_name
        if payload.last_name is not None:
            contact.last_name = payload.last_name
        if payload.phone is not None:
            contact.phone = payload.phone
        if payload.company is not None:
            contact.company = payload.company
        if payload.marketing_consent is not None:
            contact.marketing_consent = payload.marketing_consent
        if payload.tags is not None:
            contact.tags = payload.tags

        if payload.list_ids is not None:
            contact.list_memberships.clear()
            self.db.flush()
            for lid in set(payload.list_ids):
                lst = self.db.get(ContactList, lid)
                if lst and lst.workspace_id == workspace_id:
                    contact.list_memberships.append(
                        ContactListMember(list_id=lid, contact_id=contact.id)
                    )

        contact.updated_at = utcnow()
        self.db.commit()
        return self.get_contact(contact.id, workspace_id=workspace_id)

    def delete_contact(self, contact_id: str, workspace_id: str) -> None:
        contact = self.db.execute(
            select(Contact).where(
                Contact.id == contact_id, Contact.workspace_id == workspace_id
            )
        ).scalar_one_or_none()
        if not contact:
            raise NotFoundError("Contact not found")
        self.db.delete(contact)
        self.db.commit()

    # --- Lists ---
    def list_contact_lists(self, workspace_id: str) -> List[ContactListOut]:
        lists = list(
            self.db.execute(
                select(ContactList)
                .where(ContactList.workspace_id == workspace_id)
                .options(selectinload(ContactList.members))
                .order_by(ContactList.created_at.desc())
            )
            .scalars()
            .all()
        )
        return [
            ContactListOut(
                id=lst.id,
                name=lst.name,
                description=lst.description,
                member_count=len(lst.members),
                created_at=lst.created_at,
                updated_at=lst.updated_at,
            )
            for lst in lists
        ]

    def create_contact_list(
        self, workspace_id: str, payload: ContactListCreate
    ) -> ContactListOut:
        lst = ContactList(
            workspace_id=workspace_id,
            name=payload.name.strip(),
            description=payload.description,
        )
        self.db.add(lst)
        self.db.commit()
        self.db.refresh(lst)
        return ContactListOut(
            id=lst.id,
            name=lst.name,
            description=lst.description,
            member_count=0,
            created_at=lst.created_at,
            updated_at=lst.updated_at,
        )

    def update_contact_list(
        self, list_id: str, workspace_id: str, payload: ContactListUpdate
    ) -> ContactListOut:
        lst = self.db.execute(
            select(ContactList)
            .where(
                ContactList.id == list_id, ContactList.workspace_id == workspace_id
            )
            .options(selectinload(ContactList.members))
        ).scalar_one_or_none()
        if not lst:
            raise NotFoundError("Contact list not found")
        if payload.name is not None:
            lst.name = payload.name.strip()
        if payload.description is not None:
            lst.description = payload.description
        lst.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(lst)
        return ContactListOut(
            id=lst.id,
            name=lst.name,
            description=lst.description,
            member_count=len(lst.members),
            created_at=lst.created_at,
            updated_at=lst.updated_at,
        )

    def delete_contact_list(self, list_id: str, workspace_id: str) -> None:
        lst = self.db.execute(
            select(ContactList).where(
                ContactList.id == list_id, ContactList.workspace_id == workspace_id
            )
        ).scalar_one_or_none()
        if not lst:
            raise NotFoundError("Contact list not found")
        self.db.delete(lst)
        self.db.commit()

    def import_csv(self, workspace_id: str, csv_text: str) -> ContactImportResult:
        reader = csv.DictReader(io.StringIO(csv_text))
        if not reader.fieldnames:
            raise BadRequestError("CSV file is empty or missing headers.")

        imported = 0
        skipped_duplicates = 0
        invalid_rows = 0

        existing_emails = {
            row.lower()
            for row in self.db.execute(
                select(Contact.email).where(Contact.workspace_id == workspace_id)
            )
            .scalars()
            .all()
        }

        for row in reader:
            norm_row = {
                (k or "").strip().lower(): (v or "").strip()
                for k, v in row.items()
                if k
            }
            raw_email = norm_row.get("email") or norm_row.get("e-mail") or ""
            if not raw_email:
                invalid_rows += 1
                continue
            try:
                email_clean = validate_email(
                    raw_email, check_deliverability=False
                ).normalized.lower()
            except EmailNotValidError:
                invalid_rows += 1
                continue

            if email_clean in existing_emails:
                skipped_duplicates += 1
                continue

            existing_emails.add(email_clean)
            consent_raw = norm_row.get("marketing_consent", "").lower()
            consent = consent_raw in ("true", "1", "yes", "accepted")

            contact = Contact(
                workspace_id=workspace_id,
                email=email_clean,
                first_name=norm_row.get("first_name") or norm_row.get("name") or None,
                last_name=norm_row.get("last_name") or None,
                phone=norm_row.get("phone") or None,
                company=norm_row.get("company") or None,
                marketing_consent=consent,
                tags=["csv-import"],
            )
            self.db.add(contact)
            self.db.flush()
            imported += 1

        self.db.commit()
        return ContactImportResult(
            imported=imported,
            skipped_duplicates=skipped_duplicates,
            invalid_rows=invalid_rows,
        )

    def export_csv(self, workspace_id: str) -> str:
        contacts = list(
            self.db.execute(
                select(Contact)
                .where(Contact.workspace_id == workspace_id)
                .order_by(Contact.created_at.desc())
            )
            .scalars()
            .all()
        )
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            [
                "ID",
                "Email",
                "First Name",
                "Last Name",
                "Phone",
                "Company",
                "Marketing Consent",
                "Tags",
                "Created At",
            ]
        )
        for c in contacts:
            writer.writerow(
                [
                    c.id,
                    sanitize_csv_cell(c.email),
                    sanitize_csv_cell(c.first_name or ""),
                    sanitize_csv_cell(c.last_name or ""),
                    sanitize_csv_cell(c.phone or ""),
                    sanitize_csv_cell(c.company or ""),
                    "Yes" if c.marketing_consent else "No",
                    sanitize_csv_cell(", ".join(c.tags or [])),
                    c.created_at.isoformat() if c.created_at else "",
                ]
            )
        return buf.getvalue()

    def sync_contact_from_submission(
        self, form: Form, normalized_answers: Dict[str, Any]
    ) -> Optional[Contact]:
        form_settings = form.settings or {}
        if not form_settings.get("collect_contact", True):
            return None

        email_val: Optional[str] = None
        name_val: Optional[str] = None
        phone_val: Optional[str] = None
        legal_accepted: Optional[bool] = None

        for q in sorted(form.questions, key=lambda x: x.position):
            val = normalized_answers.get(q.id)
            if val is None:
                continue
            if q.type == "email" and not email_val:
                email_val = str(val).strip().lower()
            elif q.type == "phone" and not phone_val:
                phone_val = str(val).strip()
            elif q.type == "legal":
                legal_accepted = val == "accepted"
            elif q.type == "short_text" and not name_val and "name" in q.title.lower():
                name_val = str(val).strip()

        if not email_val:
            return None

        if form_settings.get("consent_required") and legal_accepted is False:
            return None

        existing = self.db.execute(
            select(Contact).where(
                Contact.workspace_id == form.workspace_id,
                func.lower(Contact.email) == email_val,
            )
        ).scalar_one_or_none()

        first_name = None
        last_name = None
        if name_val:
            parts = name_val.split(" ", 1)
            first_name = parts[0]
            last_name = parts[1] if len(parts) > 1 else None

        if existing:
            if first_name and not existing.first_name:
                existing.first_name = first_name
            if last_name and not existing.last_name:
                existing.last_name = last_name
            if phone_val and not existing.phone:
                existing.phone = phone_val
            if legal_accepted is True:
                existing.marketing_consent = True
            existing.updated_at = utcnow()
            self.db.flush()
            return existing

        contact = Contact(
            workspace_id=form.workspace_id,
            email=email_val,
            first_name=first_name,
            last_name=last_name,
            phone=phone_val,
            marketing_consent=bool(legal_accepted) if legal_accepted is not None else False,
            tags=["form-submission"],
            source_form_id=form.id,
        )
        self.db.add(contact)
        self.db.flush()
        return contact

    @staticmethod
    def _to_out(c: Contact) -> ContactOut:
        return ContactOut(
            id=c.id,
            email=c.email,
            first_name=c.first_name,
            last_name=c.last_name,
            phone=c.phone,
            company=c.company,
            marketing_consent=c.marketing_consent,
            tags=list(c.tags or []),
            list_ids=[m.list_id for m in c.list_memberships],
            source_form_id=c.source_form_id,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
