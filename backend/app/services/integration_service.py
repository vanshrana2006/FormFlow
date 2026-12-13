import json
from typing import Any, Dict, List, Optional
import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, NotFoundError
from app.core.security import seal_secret, unseal_secret, validate_outbound_url
from app.core.types import utcnow
from app.models.integration import Integration, IntegrationLog
from app.schemas.platform import IntegrationLogOut, IntegrationOut, IntegrationUpdate

PROVIDER_CATALOG = [
    {
        "provider": "webhook",
        "name": "Webhooks",
        "requires_external_credentials": False,
        "default_config": {"url": "", "events": ["form.submitted"], "headers": {}},
    },
    {
        "provider": "rest_api",
        "name": "Generic REST API",
        "requires_external_credentials": False,
        "default_config": {"url": "", "method": "POST", "headers": {}},
    },
    {
        "provider": "hubspot",
        "name": "HubSpot CRM",
        "requires_external_credentials": True,
        "default_config": {"portal_id": "", "sync_contacts": True},
    },
    {
        "provider": "salesforce",
        "name": "Salesforce",
        "requires_external_credentials": True,
        "default_config": {"instance_url": "", "object_type": "Lead"},
    },
]


class IntegrationService:
    def __init__(self, db: Session):
        self.db = db

    def ensure_default_integrations(self, workspace_id: str) -> None:
        existing = {
            row.provider: row
            for row in self.db.execute(
                select(Integration).where(Integration.workspace_id == workspace_id)
            )
            .scalars()
            .all()
        }
        changed = False
        for item in PROVIDER_CATALOG:
            if item["provider"] not in existing:
                self.db.add(
                    Integration(
                        workspace_id=workspace_id,
                        provider=item["provider"],
                        name=item["name"],
                        status="unconfigured",
                        config=dict(item["default_config"]),
                        has_credentials=False,
                        enabled=False,
                    )
                )
                changed = True
            else:
                # Heal legacy unconfigured webhook/rest_api records stuck in 'error' when URL is blank
                row = existing[item["provider"]]
                if (
                    row.provider in ("webhook", "rest_api")
                    and row.status == "error"
                    and not str((row.config or {}).get("url") or "").strip()
                ):
                    row.status = "unconfigured"
                    changed = True
        if changed:
            self.db.commit()

    def list_integrations(self, workspace_id: str) -> List[IntegrationOut]:
        self.ensure_default_integrations(workspace_id)
        rows = list(
            self.db.execute(
                select(Integration)
                .where(Integration.workspace_id == workspace_id)
                .order_by(Integration.name.asc())
            )
            .scalars()
            .all()
        )
        return [self._to_out(r) for r in rows]

    def update_integration(
        self, integration_id: str, workspace_id: str, payload: IntegrationUpdate
    ) -> IntegrationOut:
        integ = self.db.execute(
            select(Integration).where(
                Integration.id == integration_id,
                Integration.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not integ:
            raise NotFoundError("Integration not found")

        if payload.name is not None:
            integ.name = payload.name

        if payload.config is not None:
            if integ.provider in ("webhook", "rest_api"):
                url = str(payload.config.get("url") or "").strip()
                if url:
                    validate_outbound_url(url)
                method = str(payload.config.get("method") or "POST").upper()
                if method not in ("POST", "PUT", "PATCH"):
                    raise BadRequestError("HTTP method must be POST, PUT, or PATCH.")
            if integ.provider == "salesforce":
                inst_url = str(payload.config.get("instance_url") or "").strip()
                if inst_url:
                    validate_outbound_url(inst_url)
            integ.config = {**(integ.config or {}), **payload.config}

        if payload.credentials is not None:
            cleaned_creds = {
                k: v.strip()
                for k, v in payload.credentials.items()
                if v and v.strip()
            }
            if cleaned_creds:
                integ.encrypted_credentials = seal_secret(json.dumps(cleaned_creds))
                integ.has_credentials = True
            else:
                integ.encrypted_credentials = None
                integ.has_credentials = False

        if payload.enabled is not None:
            if payload.enabled and self._compute_status(integ) == "unconfigured":
                raise BadRequestError(
                    f"Configure {integ.name} before enabling auto-dispatch."
                )
            integ.enabled = payload.enabled

        integ.status = self._compute_status(integ)
        integ.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(integ)
        return self._to_out(integ)

    def list_logs(
        self, integration_id: str, workspace_id: str
    ) -> List[IntegrationLogOut]:
        integ = self.db.execute(
            select(Integration).where(
                Integration.id == integration_id,
                Integration.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not integ:
            raise NotFoundError("Integration not found")
        logs = list(
            self.db.execute(
                select(IntegrationLog)
                .where(IntegrationLog.integration_id == integration_id)
                .order_by(IntegrationLog.created_at.desc())
                .limit(50)
            )
            .scalars()
            .all()
        )
        return [IntegrationLogOut.model_validate(l) for l in logs]

    def test_integration(
        self, integration_id: str, workspace_id: str
    ) -> IntegrationLogOut:
        integ = self.db.execute(
            select(Integration).where(
                Integration.id == integration_id,
                Integration.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not integ:
            raise NotFoundError("Integration not found")

        if integ.provider in ("hubspot", "salesforce") and not integ.has_credentials:
            log = IntegrationLog(
                integration_id=integ.id,
                event_type="connection_test",
                status="failed",
                request_summary={"provider": integ.provider},
                error_message=(
                    f"{integ.name} requires valid API credentials before testing connection."
                ),
                attempts=1,
            )
            integ.status = "unconfigured"
            self.db.add(log)
            self.db.commit()
            self.db.refresh(log)
            return IntegrationLogOut.model_validate(log)

        if integ.provider in ("webhook", "rest_api"):
            url = str((integ.config or {}).get("url") or "").strip()
            if not url:
                integ.status = "unconfigured"
                self.db.commit()
                raise BadRequestError(
                    f"Configure a destination URL for {integ.name} before testing."
                )

        sample_payload = {
            "event": "formflow.test",
            "provider": integ.provider,
            "timestamp": utcnow().isoformat(),
        }
        if integ.provider in ("hubspot", "salesforce"):
            log = self._test_crm_connection(integ)
        else:
            log = self._deliver_http(
                integ, "connection_test", sample_payload, max_attempts=1
            )
        integ.last_tested_at = utcnow()
        integ.status = "configured" if log.status == "success" else "error"
        self.db.commit()
        self.db.refresh(log)
        return IntegrationLogOut.model_validate(log)

    def _test_crm_connection(self, integ: Integration) -> IntegrationLog:
        try:
            creds_raw = unseal_secret(integ.encrypted_credentials or "")
            creds = json.loads(creds_raw) if creds_raw else {}
        except Exception:
            log = IntegrationLog(
                integration_id=integ.id,
                event_type="connection_test",
                status="failed",
                request_summary={"provider": integ.provider},
                error_message="Stored credentials failed integrity verification or decryption.",
                attempts=1,
            )
            self.db.add(log)
            return log
        token = creds.get("api_key") or creds.get("access_token") or ""
        if integ.provider == "hubspot":
            url = "https://api.hubapi.com/crm/v3/objects/contacts?limit=1"
        else:
            instance = str((integ.config or {}).get("instance_url") or "").rstrip("/")
            if not instance:
                log = IntegrationLog(
                    integration_id=integ.id,
                    event_type="connection_test",
                    status="failed",
                    request_summary={"provider": "salesforce"},
                    error_message="Salesforce instance_url is not configured.",
                    attempts=1,
                )
                self.db.add(log)
                return log
            url = f"{instance}/services/data/v58.0/sobjects/"

        headers = {"Authorization": f"Bearer {token}"}
        try:
            validate_outbound_url(url)
            with httpx.Client(timeout=4.0, follow_redirects=False) as client:
                res = client.get(url, headers=headers)
            if 200 <= res.status_code < 300:
                log = IntegrationLog(
                    integration_id=integ.id,
                    event_type="connection_test",
                    status="success",
                    http_status=res.status_code,
                    request_summary={"url": url, "method": "GET"},
                    response_summary=res.text[:300],
                    attempts=1,
                )
            else:
                log = IntegrationLog(
                    integration_id=integ.id,
                    event_type="connection_test",
                    status="failed",
                    http_status=res.status_code,
                    request_summary={"url": url, "method": "GET"},
                    error_message=f"Authentication/API error (HTTP {res.status_code})",
                    attempts=1,
                )
        except Exception as exc:
            log = IntegrationLog(
                integration_id=integ.id,
                event_type="connection_test",
                status="failed",
                request_summary={"url": url, "method": "GET"},
                error_message=str(exc),
                attempts=1,
            )
        self.db.add(log)
        return log

    def dispatch_submission(
        self,
        form_id: str,
        form_title: str,
        response_id: str,
        answers: Dict[str, Any],
        workspace_id: Optional[str] = None,
    ) -> None:
        stmt = select(Integration).where(Integration.enabled == True)  # noqa: E712
        if workspace_id:
            stmt = stmt.where(Integration.workspace_id == workspace_id)
        rows = list(self.db.execute(stmt).scalars().all())
        if not rows:
            return

        payload = {
            "event": "form.submitted",
            "form_id": form_id,
            "form_title": form_title,
            "response_id": response_id,
            "answers": answers,
            "submitted_at": utcnow().isoformat(),
        }

        for integ in rows:
            if integ.provider in ("webhook", "rest_api"):
                self._deliver_http(integ, "form.submitted", payload, max_attempts=2)
            elif integ.provider in ("hubspot", "salesforce"):
                if not integ.has_credentials:
                    self.db.add(
                        IntegrationLog(
                            integration_id=integ.id,
                            event_type="form.submitted",
                            status="skipped",
                            request_summary={"form_id": form_id, "response_id": response_id},
                            error_message="Skipped: external credentials are not configured.",
                            attempts=1,
                        )
                    )
                else:
                    self._deliver_crm(integ, payload)
        self.db.flush()

    def _deliver_crm(self, integ: Integration, payload: Dict[str, Any]) -> IntegrationLog:
        try:
            creds_raw = unseal_secret(integ.encrypted_credentials or "")
            creds = json.loads(creds_raw) if creds_raw else {}
        except Exception:
            log = IntegrationLog(
                integration_id=integ.id,
                event_type="form.submitted",
                status="failed",
                request_summary={"form_id": payload.get("form_id")},
                error_message="Stored credentials failed integrity verification or decryption.",
                attempts=1,
            )
            self.db.add(log)
            return log
        token = creds.get("api_key") or creds.get("access_token") or ""
        if integ.provider == "hubspot":
            url = "https://api.hubapi.com/crm/v3/objects/contacts"
        else:
            instance = str((integ.config or {}).get("instance_url") or "").rstrip("/")
            if not instance:
                log = IntegrationLog(
                    integration_id=integ.id,
                    event_type="form.submitted",
                    status="failed",
                    request_summary={"form_id": payload.get("form_id")},
                    error_message="Salesforce instance_url is not configured.",
                    attempts=1,
                )
                self.db.add(log)
                return log
            url = f"{instance}/services/data/v58.0/sobjects/Lead/"

        headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
        return self._post_with_retry(
            integ, "form.submitted", url, payload, headers, max_attempts=2
        )

    def _deliver_http(
        self,
        integ: Integration,
        event_type: str,
        payload: Dict[str, Any],
        max_attempts: int = 2,
    ) -> IntegrationLog:
        url = str((integ.config or {}).get("url") or "").strip()
        if not url:
            log = IntegrationLog(
                integration_id=integ.id,
                event_type=event_type,
                status="failed",
                request_summary={"event": event_type},
                error_message="Destination URL is not configured.",
                attempts=1,
            )
            self.db.add(log)
            return log

        headers = {"Content-Type": "application/json"}
        custom_headers = (integ.config or {}).get("headers") or {}
        if isinstance(custom_headers, dict):
            for k, v in custom_headers.items():
                key_s = str(k or "").strip()
                val_s = "" if v is None else str(v)
                if (
                    key_s
                    and key_s.lower() not in ("host", "content-length")
                    and "\n" not in key_s
                    and "\r" not in key_s
                    and "\n" not in val_s
                    and "\r" not in val_s
                ):
                    headers[key_s] = val_s

        if integ.has_credentials and integ.encrypted_credentials:
            try:
                creds = json.loads(unseal_secret(integ.encrypted_credentials))
            except Exception:
                creds = {}
            if creds.get("bearer_token"):
                headers["Authorization"] = f"Bearer {creds['bearer_token']}"
            if creds.get("api_key"):
                headers["X-API-Key"] = creds["api_key"]

        return self._post_with_retry(
            integ, event_type, url, payload, headers, max_attempts=max_attempts
        )

    def _post_with_retry(
        self,
        integ: Integration,
        event_type: str,
        url: str,
        payload: Dict[str, Any],
        headers: Dict[str, str],
        max_attempts: int = 2,
    ) -> IntegrationLog:
        last_error = None
        last_status = None
        resp_text = None
        attempts = 0
        method = str((integ.config or {}).get("method") or "POST").upper()

        for attempt in range(1, max_attempts + 1):
            attempts = attempt
            try:
                validate_outbound_url(url)
                with httpx.Client(timeout=4.0, follow_redirects=False) as client:
                    res = client.request(method, url, json=payload, headers=headers)
                    last_status = res.status_code
                    resp_text = res.text[:500]
                    if 200 <= res.status_code < 300:
                        log = IntegrationLog(
                            integration_id=integ.id,
                            event_type=event_type,
                            status="success",
                            http_status=last_status,
                            request_summary={"url": url, "method": method},
                            response_summary=resp_text,
                            attempts=attempts,
                        )
                        self.db.add(log)
                        return log
                    last_error = f"HTTP {res.status_code}: {resp_text[:200]}"
            except Exception as exc:
                last_error = str(exc)

        log = IntegrationLog(
            integration_id=integ.id,
            event_type=event_type,
            status="failed",
            http_status=last_status,
            request_summary={"url": url, "method": method},
            response_summary=resp_text,
            error_message=last_error,
            attempts=attempts,
        )
        self.db.add(log)
        return log

    @staticmethod
    def _compute_status(integ: Integration) -> str:
        if integ.provider in ("hubspot", "salesforce"):
            return "configured" if integ.has_credentials else "unconfigured"
        url = str((integ.config or {}).get("url") or "").strip()
        return "configured" if url else "unconfigured"

    @staticmethod
    def _to_out(integ: Integration) -> IntegrationOut:
        requires_ext = integ.provider in ("hubspot", "salesforce")
        return IntegrationOut(
            id=integ.id,
            provider=integ.provider,
            name=integ.name,
            status=integ.status,
            config=dict(integ.config or {}),
            has_credentials=bool(integ.has_credentials),
            enabled=bool(integ.enabled),
            requires_external_credentials=requires_ext,
            last_tested_at=integ.last_tested_at,
            created_at=integ.created_at,
            updated_at=integ.updated_at,
        )
