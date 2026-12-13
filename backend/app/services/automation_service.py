import time
from typing import Any, Dict, List, Optional, Tuple
import httpx
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundError
from app.core.security import validate_outbound_url
from app.core.types import utcnow
from app.models.automation import Automation, AutomationExecution
from app.models.contact import Contact, ContactList, ContactListMember
from app.models.response import Response
from app.schemas.platform import (
    AutomationCreate,
    AutomationExecutionOut,
    AutomationOut,
    AutomationUpdate,
)


class AutomationService:
    def __init__(self, db: Session):
        self.db = db

    def list_automations(self, workspace_id: str) -> List[AutomationOut]:
        rows = list(
            self.db.execute(
                select(Automation)
                .where(Automation.workspace_id == workspace_id)
                .options(selectinload(Automation.executions))
                .order_by(Automation.updated_at.desc())
            )
            .scalars()
            .all()
        )
        return [self._to_out(a) for a in rows]

    def create_automation(
        self, workspace_id: str, payload: AutomationCreate
    ) -> AutomationOut:
        auto = Automation(
            workspace_id=workspace_id,
            name=payload.name.strip(),
            description=payload.description,
            enabled=payload.enabled,
            trigger_type=payload.trigger_type,
            trigger_config=payload.trigger_config,
            actions=[s.model_dump() for s in payload.actions],
        )
        self.db.add(auto)
        self.db.commit()
        return self.get_automation(auto.id, workspace_id=workspace_id)

    def get_automation(
        self, automation_id: str, workspace_id: str
    ) -> AutomationOut:
        auto = self.db.execute(
            select(Automation)
            .where(
                Automation.id == automation_id,
                Automation.workspace_id == workspace_id,
            )
            .options(selectinload(Automation.executions))
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")
        return self._to_out(auto)

    def update_automation(
        self, automation_id: str, workspace_id: str, payload: AutomationUpdate
    ) -> AutomationOut:
        auto = self.db.execute(
            select(Automation).where(
                Automation.id == automation_id,
                Automation.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")
        if payload.name is not None:
            auto.name = payload.name.strip()
        if payload.description is not None:
            auto.description = payload.description
        if payload.enabled is not None:
            auto.enabled = payload.enabled
        if payload.trigger_type is not None:
            auto.trigger_type = payload.trigger_type
        if payload.trigger_config is not None:
            auto.trigger_config = payload.trigger_config
        if payload.actions is not None:
            auto.actions = [s.model_dump() for s in payload.actions]
        auto.updated_at = utcnow()
        self.db.commit()
        return self.get_automation(auto.id, workspace_id=workspace_id)

    def delete_automation(self, automation_id: str, workspace_id: str) -> None:
        auto = self.db.execute(
            select(Automation).where(
                Automation.id == automation_id,
                Automation.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")
        self.db.delete(auto)
        self.db.commit()

    def list_executions(
        self, automation_id: str, workspace_id: str
    ) -> List[AutomationExecutionOut]:
        auto = self.db.execute(
            select(Automation).where(
                Automation.id == automation_id,
                Automation.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")
        rows = list(
            self.db.execute(
                select(AutomationExecution)
                .where(AutomationExecution.automation_id == automation_id)
                .order_by(AutomationExecution.executed_at.desc())
                .limit(50)
            )
            .scalars()
            .all()
        )
        return [AutomationExecutionOut.model_validate(r) for r in rows]

    def run_automation(
        self,
        automation_id: str,
        workspace_id: str,
        context: Optional[Dict[str, Any]] = None,
        trigger_event_id: Optional[str] = None,
        attempts: int = 1,
    ) -> AutomationExecutionOut:
        auto = self.db.execute(
            select(Automation).where(
                Automation.id == automation_id,
                Automation.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")
        exec_rec = self._execute_single(
            auto,
            context or {"manual_test": True},
            trigger_event_id=trigger_event_id,
            attempts=attempts,
        )
        self.db.commit()
        if exec_rec in self.db:
            self.db.refresh(exec_rec)
        return AutomationExecutionOut.model_validate(exec_rec)

    def retry_execution(
        self, execution_id: str, workspace_id: str
    ) -> AutomationExecutionOut:
        prev = self.db.get(AutomationExecution, execution_id)
        if not prev:
            raise NotFoundError("Execution record not found")
        auto = self.db.execute(
            select(Automation).where(
                Automation.id == prev.automation_id,
                Automation.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not auto:
            raise NotFoundError("Automation not found")

        retry_context: Dict[str, Any] = {"retry_of": prev.id}
        if prev.trigger_event_id:
            resp = self.db.get(Response, prev.trigger_event_id)
            if resp:
                retry_context["form_id"] = resp.form_id
                retry_context["response_id"] = resp.id
                for ans in resp.answers:
                    if isinstance(ans.answer_value, str) and "@" in ans.answer_value:
                        retry_context["contact_email"] = ans.answer_value.strip().lower()
                        break
            else:
                direct_contact = self.db.get(Contact, prev.trigger_event_id)
                if direct_contact and direct_contact.workspace_id == workspace_id:
                    retry_context["contact_id"] = direct_contact.id
                    retry_context["contact_email"] = direct_contact.email

        new_exec = self._execute_single(
            auto,
            retry_context,
            trigger_event_id=prev.trigger_event_id,
            attempts=prev.attempts + 1,
        )
        self.db.commit()
        if new_exec in self.db:
            self.db.refresh(new_exec)
        return AutomationExecutionOut.model_validate(new_exec)

    def trigger_for_form_submission(
        self,
        form_id: str,
        form_title: str,
        response_id: str,
        contact: Optional[Contact],
        answers: Dict[str, Any],
        workspace_id: Optional[str] = None,
    ) -> List[AutomationExecution]:
        stmt = select(Automation).where(
            Automation.enabled == True,  # noqa: E712
            Automation.trigger_type == "form_submission",
        )
        if workspace_id:
            stmt = stmt.where(Automation.workspace_id == workspace_id)

        automations = list(self.db.execute(stmt).scalars().all())
        executions: List[AutomationExecution] = []
        for auto in automations:
            target_form_id = (auto.trigger_config or {}).get("form_id")
            if target_form_id and target_form_id != form_id:
                continue
            exec_rec = self._execute_single(
                auto,
                {
                    "form_id": form_id,
                    "form_title": form_title,
                    "response_id": response_id,
                    "contact_id": contact.id if contact else None,
                    "contact_email": contact.email if contact else None,
                    "answers": answers,
                },
                trigger_event_id=response_id,
                attempts=1,
            )
            executions.append(exec_rec)
        self.db.flush()
        return executions

    def trigger_for_contact_created(self, contact: Contact) -> List[AutomationExecution]:
        stmt = select(Automation).where(
            Automation.enabled == True,  # noqa: E712
            Automation.trigger_type == "contact_created",
        )
        if contact.workspace_id:
            stmt = stmt.where(Automation.workspace_id == contact.workspace_id)
        automations = list(self.db.execute(stmt).scalars().all())
        executions: List[AutomationExecution] = []
        for auto in automations:
            exec_rec = self._execute_single(
                auto,
                {
                    "contact_id": contact.id,
                    "contact_email": contact.email,
                },
                trigger_event_id=contact.id,
                attempts=1,
            )
            executions.append(exec_rec)
        self.db.flush()
        return executions

    def _lookup_existing_execution(
        self, automation_id: str, trigger_event_id: str, attempts: int
    ) -> Optional[AutomationExecution]:
        stmt = select(AutomationExecution).where(
            AutomationExecution.automation_id == automation_id,
            AutomationExecution.trigger_event_id == trigger_event_id,
            AutomationExecution.attempts == attempts,
        )
        row = self.db.execute(stmt).scalar_one_or_none()
        if row is not None:
            return row
        # Fallback to a fresh read snapshot in case SQLite WAL snapshot isolation hides
        # an execution just committed by another concurrent session.
        bind = self.db.get_bind()
        with Session(bind=bind, future=True) as fresh:
            ext = fresh.execute(stmt).scalar_one_or_none()
            if ext is not None:
                return AutomationExecution(
                    id=ext.id,
                    automation_id=ext.automation_id,
                    trigger_event_id=ext.trigger_event_id,
                    status=ext.status,
                    attempts=ext.attempts,
                    step_results=list(ext.step_results or []),
                    error_message=ext.error_message,
                    executed_at=ext.executed_at,
                )
        return None

    def _claim_or_get_execution(
        self, automation_id: str, trigger_event_id: Optional[str], attempts: int
    ) -> Tuple[AutomationExecution, bool]:
        if trigger_event_id is None:
            rec = AutomationExecution(
                automation_id=automation_id,
                trigger_event_id=None,
                status="running",
                attempts=attempts,
                step_results=[],
            )
            self.db.add(rec)
            return rec, True

        has_pending_outer_writes = bool(self.db.new or self.db.dirty or self.db.deleted)
        for retry_idx in range(8):
            existing = self.db.execute(
                select(AutomationExecution).where(
                    AutomationExecution.automation_id == automation_id,
                    AutomationExecution.trigger_event_id == trigger_event_id,
                    AutomationExecution.attempts == attempts,
                )
            ).scalar_one_or_none()
            if existing is not None:
                return existing, False

            if not has_pending_outer_writes:
                committed = self._lookup_existing_execution(
                    automation_id, trigger_event_id, attempts
                )
                if committed is not None:
                    return committed, False

            claim = AutomationExecution(
                automation_id=automation_id,
                trigger_event_id=trigger_event_id,
                status="running",
                attempts=attempts,
                step_results=[],
            )
            try:
                with self.db.begin_nested():
                    self.db.add(claim)
                    self.db.flush()
                return claim, True
            except IntegrityError:
                existing_winner = self._lookup_existing_execution(
                    automation_id, trigger_event_id, attempts
                )
                if existing_winner is not None:
                    return existing_winner, False
                raise
            except OperationalError as exc:
                msg = str(exc).lower()
                if "locked" not in msg and "busy" not in msg:
                    raise
                if not has_pending_outer_writes:
                    self.db.rollback()
                time.sleep(0.025 * (retry_idx + 1))

        existing_winner = self._lookup_existing_execution(
            automation_id, trigger_event_id, attempts
        )
        if existing_winner is not None:
            return existing_winner, False
        raise OperationalError("Database remained locked while claiming automation execution", None, None)

    def _execute_single(
        self,
        auto: Automation,
        context: Dict[str, Any],
        trigger_event_id: Optional[str] = None,
        attempts: int = 1,
    ) -> AutomationExecution:
        exec_rec, is_owner = self._claim_or_get_execution(
            auto.id, trigger_event_id, attempts
        )
        if not is_owner:
            return exec_rec

        step_results: List[Dict[str, Any]] = []
        any_failed = False
        first_error: Optional[str] = None

        for idx, step in enumerate(auto.actions or []):
            s_type = step.get("type")
            cfg = step.get("config") or {}
            try:
                if s_type == "internal_notification":
                    msg = str(
                        cfg.get("message")
                        or f"Automation '{auto.name}' triggered."
                    )
                    step_results.append(
                        {
                            "step": idx + 1,
                            "type": s_type,
                            "status": "success",
                            "detail": f"Internal notification logged (no external email provider configured): {msg}",
                        }
                    )

                elif s_type == "update_contact":
                    contact = self._resolve_contact(auto.workspace_id, context, cfg)
                    if not contact:
                        raise ValueError(
                            "No matching contact found in trigger context. Submit the form with an email or select a contact when running manually."
                        )
                    tag = str(cfg.get("add_tag") or "").strip()
                    if tag:
                        tags = list(contact.tags or [])
                        if tag not in tags:
                            tags.append(tag)
                            contact.tags = tags
                    if "marketing_consent" in cfg:
                        contact.marketing_consent = bool(cfg["marketing_consent"])
                    contact.updated_at = utcnow()
                    self.db.flush()
                    step_results.append(
                        {
                            "step": idx + 1,
                            "type": s_type,
                            "status": "success",
                            "detail": f"Updated contact {contact.email}",
                        }
                    )

                elif s_type == "add_to_list":
                    list_id = str(cfg.get("list_id") or "").strip()
                    lst = self.db.get(ContactList, list_id)
                    if not lst or (auto.workspace_id and lst.workspace_id != auto.workspace_id):
                        raise ValueError("Target contact list not found in this workspace.")
                    contact = self._resolve_contact(auto.workspace_id, context, cfg)
                    if not contact:
                        raise ValueError(
                            "No matching contact found in trigger context. Submit the form with an email or select a contact when running manually."
                        )
                    existing_member = self.db.execute(
                        select(ContactListMember).where(
                            ContactListMember.list_id == lst.id,
                            ContactListMember.contact_id == contact.id,
                        )
                    ).scalar_one_or_none()
                    if not existing_member:
                        self.db.add(
                            ContactListMember(list_id=lst.id, contact_id=contact.id)
                        )
                        self.db.flush()
                    step_results.append(
                        {
                            "step": idx + 1,
                            "type": s_type,
                            "status": "success",
                            "detail": f"Added {contact.email} to list '{lst.name}'",
                        }
                    )

                elif s_type == "send_webhook":
                    url = str(cfg.get("url") or "").strip()
                    validate_outbound_url(url)
                    with httpx.Client(timeout=4.0, follow_redirects=False) as client:
                        resp = client.post(
                            url,
                            json={
                                "automation_id": auto.id,
                                "automation_name": auto.name,
                                "context": context,
                            },
                        )
                    if resp.status_code < 200 or resp.status_code >= 300:
                        raise ValueError(f"Webhook returned HTTP {resp.status_code}")
                    step_results.append(
                        {
                            "step": idx + 1,
                            "type": s_type,
                            "status": "success",
                            "detail": f"Webhook delivered (HTTP {resp.status_code})",
                        }
                    )

                elif s_type == "delay":
                    seconds = min(float(cfg.get("seconds") or 0), 2.0)
                    if seconds > 0:
                        time.sleep(seconds)
                    step_results.append(
                        {
                            "step": idx + 1,
                            "type": s_type,
                            "status": "success",
                            "detail": f"Waited {seconds}s",
                        }
                    )

                else:
                    raise ValueError(f"Unsupported action type: {s_type}")

            except Exception as exc:
                any_failed = True
                err_msg = str(exc)
                if not first_error:
                    first_error = err_msg
                step_results.append(
                    {
                        "step": idx + 1,
                        "type": s_type,
                        "status": "failed",
                        "error": err_msg,
                    }
                )

        overall_status = (
            "success"
            if not any_failed
            else (
                "failed"
                if len(step_results) == 1
                or all(s["status"] == "failed" for s in step_results)
                else "partial"
            )
        )
        exec_rec.status = overall_status
        exec_rec.step_results = step_results
        exec_rec.error_message = first_error
        exec_rec.executed_at = utcnow()
        self.db.flush()
        return exec_rec

    def _resolve_contact(
        self, workspace_id: Optional[str], context: Dict[str, Any], cfg: Dict[str, Any]
    ) -> Optional[Contact]:
        cid = cfg.get("contact_id") or context.get("contact_id")
        if cid:
            c = self.db.get(Contact, str(cid))
            if c and (not workspace_id or c.workspace_id == workspace_id):
                return c
        email = cfg.get("contact_email") or context.get("contact_email")
        if email:
            stmt = select(Contact).where(Contact.email == str(email).lower())
            if workspace_id:
                stmt = stmt.where(Contact.workspace_id == workspace_id)
            return self.db.execute(stmt).scalar_one_or_none()
        return None

    @staticmethod
    def _to_out(a: Automation) -> AutomationOut:
        last_exec = a.executions[0] if a.executions else None
        return AutomationOut(
            id=a.id,
            name=a.name,
            description=a.description,
            enabled=a.enabled,
            trigger_type=a.trigger_type,
            trigger_config=dict(a.trigger_config or {}),
            actions=list(a.actions or []),
            execution_count=len(a.executions),
            last_status=last_exec.status if last_exec else None,
            created_at=a.created_at,
            updated_at=a.updated_at,
        )
