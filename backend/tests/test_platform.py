import io


def test_utc_timestamp_serialization(client):
    res = client.post("/api/forms", json={"title": "Timestamp Check"})
    assert res.status_code == 201
    data = res.json()
    assert data["created_at"].endswith("Z")
    assert data["updated_at"].endswith("Z")


def test_extended_question_types_file_upload_and_security(client):
    form = client.post("/api/forms", json={"title": "Extended Types Form"}).json()
    fid = form["id"]

    q_specs = [
        {"title": "Phone", "type": "phone", "required": True},
        {"title": "Website", "type": "website", "required": True},
        {"title": "Start Date", "type": "date", "required": True},
        {"title": "NPS", "type": "nps", "required": True},
        {
            "title": "Features",
            "type": "checkbox",
            "required": True,
            "options": [
                {"label": "Builder", "value": "builder"},
                {"label": "Logic", "value": "logic"},
            ],
        },
        {"title": "Consent", "type": "legal", "required": True},
        {"title": "Address", "type": "address", "required": True},
        {"title": "Resume", "type": "file_upload", "required": True},
        {"title": "Info", "type": "statement", "required": False},
    ]

    qs = {}
    for spec in q_specs:
        r = client.post(f"/api/forms/{fid}/questions", json=spec)
        assert r.status_code == 201, r.text
        qs[spec["type"]] = r.json()

    pub = client.post(f"/api/forms/{fid}/publish").json()
    sid = pub["share_id"]

    # Reject disallowed .exe upload
    bad_up = client.post(
        f"/api/public/forms/{sid}/upload",
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_up.status_code == 400

    # Accept valid .txt upload
    good_up = client.post(
        f"/api/public/forms/{sid}/upload",
        files={"file": ("notes.txt", b"hello formflow", "text/plain")},
    )
    assert good_up.status_code == 201
    asset = good_up.json()

    # Download uploaded asset safely with nosniff header
    dl = client.get(asset["download_url"])
    assert dl.status_code == 200
    assert dl.headers.get("x-content-type-options") == "nosniff"

    # Submit invalid phone + website + declined legal
    bad_sub = client.post(
        f"/api/public/forms/{sid}/responses",
        json={
            "answers": [
                {"question_id": qs["phone"]["id"], "value": "123"},
                {"question_id": qs["website"]["id"], "value": "ftp://bad"},
                {"question_id": qs["legal"]["id"], "value": "declined"},
            ]
        },
    )
    assert bad_sub.status_code == 422
    errs = bad_sub.json()["errors"]
    assert qs["phone"]["id"] in errs
    assert qs["website"]["id"] in errs
    assert qs["legal"]["id"] in errs

    # Submit valid response
    ok_sub = client.post(
        f"/api/public/forms/{sid}/responses",
        json={
            "answers": [
                {"question_id": qs["phone"]["id"], "value": "+1 415 555 0199"},
                {"question_id": qs["website"]["id"], "value": "https://formflow.dev"},
                {"question_id": qs["date"]["id"], "value": "2026-12-12"},
                {"question_id": qs["nps"]["id"], "value": 10},
                {"question_id": qs["checkbox"]["id"], "value": ["builder", "logic"]},
                {"question_id": qs["legal"]["id"], "value": "accepted"},
                {
                    "question_id": qs["address"]["id"],
                    "value": {"street": "100 Main St", "city": "Austin", "country": "US"},
                },
                {
                    "question_id": qs["file_upload"]["id"],
                    "value": {
                        "asset_id": asset["id"],
                        "filename": asset["original_filename"],
                        "size_bytes": asset["size_bytes"],
                        "download_url": asset["download_url"],
                    },
                },
            ]
        },
    )
    assert ok_sub.status_code == 201, ok_sub.text

    analytics = client.get(f"/api/forms/{fid}/analytics").json()
    nps_stat = next(q for q in analytics["questions"] if q["type"] == "nps")
    assert nps_stat["nps_score"] == 100.0
    assert nps_stat["promoters"] == 1


def test_pages_and_conditional_logic_engine(client):
    form = client.post("/api/forms", json={"title": "Branching Survey"}).json()
    fid = form["id"]
    p2 = client.post(f"/api/forms/{fid}/pages", json={"title": "Page 2"}).json()

    q1 = client.post(
        f"/api/forms/{fid}/questions",
        json={"title": "Like product?", "type": "yes_no", "required": True},
    ).json()
    q2 = client.post(
        f"/api/forms/{fid}/questions",
        json={
            "title": "Why yes?",
            "type": "short_text",
            "page_id": p2["id"],
            "required": True,
        },
    ).json()
    q3 = client.post(
        f"/api/forms/{fid}/questions",
        json={"title": "Your email", "type": "email", "required": True},
    ).json()

    # Prevent backward/self loop
    loop_res = client.post(
        f"/api/forms/{fid}/logic-rules",
        json={
            "source_question_id": q2["id"],
            "condition_operator": "is_answered",
            "action_type": "jump_to_question",
            "target_question_id": q1["id"],
        },
    )
    assert loop_res.status_code == 400

    # Valid forward jump: if Q1 == 'no' -> jump directly to Q3 (skipping required Q2)
    rule = client.post(
        f"/api/forms/{fid}/logic-rules",
        json={
            "source_question_id": q1["id"],
            "condition_operator": "equals",
            "condition_value": "no",
            "action_type": "jump_to_question",
            "target_question_id": q3["id"],
        },
    )
    assert rule.status_code == 201

    sid = client.post(f"/api/forms/{fid}/publish").json()["share_id"]

    # Submitting Q1='no' + Q3 email skips Q2 even though Q2 is required!
    sub = client.post(
        f"/api/public/forms/{sid}/responses",
        json={
            "answers": [
                {"question_id": q1["id"], "value": "no"},
                {"question_id": q3["id"], "value": "skip@example.com"},
            ]
        },
    )
    assert sub.status_code == 201, sub.text


def test_contacts_automations_integrations_pages_insights_and_ai(client):
    # Contacts + duplicate check + CSV import/export
    lst = client.post("/api/contacts/lists", json={"name": "VIPs"}).json()
    c1 = client.post(
        "/api/contacts",
        json={"email": "vip@example.com", "first_name": "Ada", "list_ids": [lst["id"]]},
    )
    assert c1.status_code == 201
    dup = client.post("/api/contacts", json={"email": "vip@example.com"})
    assert dup.status_code == 409

    csv_imp = client.post(
        "/api/contacts/import",
        files={
            "file": (
                "contacts.csv",
                io.BytesIO(b"email,first_name\nvip@example.com,Ada\nnew@example.com,Grace\n"),
                "text/csv",
            )
        },
    )
    assert csv_imp.status_code == 200
    assert csv_imp.json()["imported"] == 1
    assert csv_imp.json()["skipped_duplicates"] == 1

    # Automations: execution & failed action + retry
    bad_auto = client.post(
        "/api/automations",
        json={
            "name": "Bad Webhook",
            "trigger_type": "scheduled_time",
            "actions": [{"type": "send_webhook", "config": {"url": "invalid-url"}}],
        },
    ).json()
    ex = client.post(f"/api/automations/{bad_auto['id']}/run").json()
    assert ex["status"] == "failed"
    retried = client.post(f"/api/automation-executions/{ex['id']}/retry").json()
    assert retried["attempts"] == 2

    # Integrations: HubSpot reports unconfigured honestly and masks credentials
    integs = client.get("/api/integrations").json()
    hubspot = next(i for i in integs if i["provider"] == "hubspot")
    assert hubspot["status"] == "unconfigured"
    assert "encrypted_credentials" not in hubspot
    test_log = client.post(f"/api/integrations/{hubspot['id']}/test").json()
    assert test_log["status"] == "failed"

    # Landing Pages: draft returns 404 publicly, published returns 200
    lp = client.post("/api/pages", json={"title": "Promo Page"}).json()
    assert client.get(f"/api/public/pages/{lp['slug']}").status_code == 404
    client.patch(f"/api/pages/{lp['id']}", json={"status": "published"})
    assert client.get(f"/api/public/pages/{lp['slug']}").status_code == 200

    # Workspace & Insights & AI Assist
    ws = client.get("/api/workspace").json()
    assert ws["name"] == "My Workspace"
    insights = client.get("/api/insights").json()
    assert "total_forms" in insights

    ai = client.post(
        "/api/ai/assist",
        json={"prompt": "Customer NPS survey", "mode": "generate_form"},
    ).json()
    assert ai["provider_mode"] == "local_deterministic"
    assert ai["external_llm_configured"] is False
    assert len(ai["questions"]) >= 3


def test_empty_integration_url_refuses_test_and_keeps_unconfigured(client):
    integs = client.get("/api/integrations").json()
    webhook = next(i for i in integs if i["provider"] == "webhook")
    assert webhook["status"] == "unconfigured"
    res = client.post(f"/api/integrations/{webhook['id']}/test")
    assert res.status_code == 400
    after = next(
        i for i in client.get("/api/integrations").json() if i["provider"] == "webhook"
    )
    assert after["status"] == "unconfigured"


def test_double_submit_idempotency_and_question_delete_unpublish(client):
    form = client.post("/api/forms", json={"title": "Idempotency Form"}).json()
    q = client.post(
        f"/api/forms/{form['id']}/questions",
        json={"title": "Feedback", "type": "short_text", "required": True},
    ).json()
    pub = client.post(f"/api/forms/{form['id']}/publish").json()
    share_id = pub["share_id"]

    payload = {
        "answers": [{"question_id": q["id"], "value": "Great experience"}],
        "client_submission_id": "sub-client-unique-1",
    }
    first = client.post(f"/api/public/forms/{share_id}/responses", json=payload)
    assert first.status_code == 201
    second = client.post(f"/api/public/forms/{share_id}/responses", json=payload)
    assert second.status_code == 201
    assert first.json()["id"] == second.json()["id"]
    results = client.get(f"/api/forms/{form['id']}/responses").json()
    assert len(results) == 1

    # Deleting the last question automatically reverts published -> draft
    del_res = client.delete(f"/api/questions/{q['id']}")
    assert del_res.status_code == 204
    refreshed_form = client.get(f"/api/forms/{form['id']}").json()
    assert refreshed_form["status"] == "draft"
    assert client.get(f"/api/public/forms/{share_id}").status_code == 404


def test_automation_trigger_event_idempotency(client):
    lst = client.post("/api/contacts/lists", json={"name": "Auto List"}).json()
    c = client.post("/api/contacts", json={"email": "auto@example.com"}).json()
    auto = client.post(
        "/api/automations",
        json={
            "name": "Tag And List",
            "trigger_type": "form_submission",
            "actions": [
                {"type": "internal_notification", "config": {"message": "Hi"}},
                {"type": "add_to_list", "config": {"list_id": lst["id"]}},
            ],
        },
    ).json()
    # Direct manual run without contact context records clear failure on add_to_list -> partial
    ex_partial = client.post(f"/api/automations/{auto['id']}/run").json()
    assert ex_partial["status"] == "partial"

    # With contact context it succeeds completely
    ex_ok = client.post(
        f"/api/automations/{auto['id']}/run",
        json={"contact_id": c["id"]},
    ).json()
    assert ex_ok["status"] == "success"


def test_auth_rbac_and_cross_workspace_isolation(multi_client):
    raw_client, SessionLocal = multi_client

    # Unauthenticated request rejected with 401
    assert raw_client.get("/api/forms").status_code == 401
    assert raw_client.get("/api/auth/me").status_code == 401

    # Register Workspace A owner
    reg_a = raw_client.post(
        "/api/auth/register",
        json={
            "email": "alice@alpha.io",
            "name": "Alice",
            "password": "alicepassword",
            "workspace_name": "Alpha Workspace",
        },
    )
    assert reg_a.status_code == 201
    token_a = reg_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # Register Workspace B owner
    reg_b = raw_client.post(
        "/api/auth/register",
        json={
            "email": "bob@beta.io",
            "name": "Bob",
            "password": "bobpassword",
            "workspace_name": "Beta Workspace",
        },
    )
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Alice creates a form and contact in Alpha Workspace
    form_a = raw_client.post(
        "/api/forms", json={"title": "Alpha Secret Form"}, headers=headers_a
    ).json()
    contact_a = raw_client.post(
        "/api/contacts", json={"email": "lead@alpha.io"}, headers=headers_a
    ).json()

    # Bob cannot see or access Alpha's form or contact (404 / empty list)
    assert raw_client.get("/api/forms", headers=headers_b).json() == []
    assert raw_client.get(f"/api/forms/{form_a['id']}", headers=headers_b).status_code == 404
    assert raw_client.patch(f"/api/contacts/{contact_a['id']}", json={"tags": ["hacked"]}, headers=headers_b).status_code == 404

    # Sole owner cannot be demoted
    members_a = raw_client.get("/api/workspace/members", headers=headers_a).json()
    alice_member = next(m for m in members_a if m["email"] == "alice@alpha.io")
    assert (
        raw_client.patch(
            f"/api/workspace/members/{alice_member['id']}",
            json={"role": "editor"},
            headers=headers_a,
        ).status_code
        == 400
    )

    # Create a viewer in Alpha Workspace via direct User + WorkspaceMember creation and login
    from app.models.auth import User
    from app.models.workspace import WorkspaceMember
    from app.services.auth_service import hash_password

    db = SessionLocal()
    viewer_user = User(
        email="viewer@alpha.io",
        name="Viewer User",
        password_hash=hash_password("viewerpass123"),
    )
    db.add(viewer_user)
    db.flush()
    db.add(
        WorkspaceMember(
            workspace_id=reg_a.json()["workspace_id"],
            user_id=viewer_user.id,
            name="Viewer User",
            email="viewer@alpha.io",
            role="viewer",
        )
    )
    db.commit()
    db.close()

    login_v = raw_client.post(
        "/api/auth/login",
        json={"email": "viewer@alpha.io", "password": "viewerpass123"},
    )
    assert login_v.status_code == 200
    headers_v = {"Authorization": f"Bearer {login_v.json()['access_token']}"}

    # Viewer can read forms but cannot mutate forms or team
    assert raw_client.get(f"/api/forms/{form_a['id']}", headers=headers_v).status_code == 200
    assert raw_client.post("/api/forms", json={"title": "Forbidden"}, headers=headers_v).status_code == 403
    assert raw_client.patch("/api/workspace", json={"name": "Hijacked"}, headers=headers_v).status_code == 403

    # Logout invalidates token
    assert raw_client.post("/api/auth/logout", headers=headers_v).status_code == 204
    assert raw_client.get("/api/auth/me", headers=headers_v).status_code == 401


def test_forgot_password_otp_reset_profile_and_invite_linking(multi_client):
    raw_client, _ = multi_client

    # Register user
    reg = raw_client.post(
        "/api/auth/register",
        json={
            "email": "claire@studio.io",
            "name": "Claire",
            "password": "oldpassword1",
            "workspace_name": "Studio FormFlow",
        },
    )
    assert reg.status_code == 201
    old_token = reg.json()["access_token"]
    old_headers = {"Authorization": f"Bearer {old_token}"}

    # Update profile name & change password while logged in
    prof = raw_client.patch(
        "/api/auth/profile", json={"name": "Claire V."}, headers=old_headers
    )
    assert prof.status_code == 200
    assert prof.json()["name"] == "Claire V."

    # Request forgot-password OTP
    fp = raw_client.post(
        "/api/auth/forgot-password", json={"email": "claire@studio.io"}
    )
    assert fp.status_code == 200
    fp_data = fp.json()
    assert fp_data["sent"] is True
    assert fp_data["delivery_mode"] == "dev_preview"
    otp = fp_data["dev_otp"]
    assert isinstance(otp, str) and len(otp) == 6 and otp.isdigit()

    # Unknown email should never leak dev_otp
    fp_unknown = raw_client.post(
        "/api/auth/forgot-password", json={"email": "nobody@studio.io"}
    )
    assert fp_unknown.status_code == 200
    assert fp_unknown.json()["dev_otp"] is None

    # Wrong OTP fails and decrements attempts
    bad_verify = raw_client.post(
        "/api/auth/verify-otp",
        json={"email": "claire@studio.io", "otp": "000000" if otp != "000000" else "111111"},
    )
    assert bad_verify.status_code == 400
    assert "4 attempt(s) remaining" in bad_verify.json()["detail"]

    # Correct OTP verifies cleanly
    good_verify = raw_client.post(
        "/api/auth/verify-otp", json={"email": "claire@studio.io", "otp": otp}
    )
    assert good_verify.status_code == 200
    assert good_verify.json()["valid"] is True

    # Reset password completes and revokes prior session
    reset_res = raw_client.post(
        "/api/auth/reset-password",
        json={
            "email": "claire@studio.io",
            "otp": otp,
            "new_password": "newstrongpassword9",
        },
    )
    assert reset_res.status_code == 200
    new_token = reset_res.json()["access_token"]
    assert raw_client.get("/api/auth/me", headers=old_headers).status_code == 401
    assert (
        raw_client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}
        ).status_code
        == 200
    )

    # Reusing consumed OTP fails
    reuse_res = raw_client.post(
        "/api/auth/reset-password",
        json={
            "email": "claire@studio.io",
            "otp": otp,
            "new_password": "anotherpassword",
        },
    )
    assert reuse_res.status_code == 400

    # Login with old password fails; new password succeeds
    assert (
        raw_client.post(
            "/api/auth/login",
            json={"email": "claire@studio.io", "password": "oldpassword1"},
        ).status_code
        == 401
    )
    assert (
        raw_client.post(
            "/api/auth/login",
            json={"email": "claire@studio.io", "password": "newstrongpassword9"},
        ).status_code
        == 200
    )

    # Invited workspace member registers and auto-joins Studio FormFlow
    new_headers = {"Authorization": f"Bearer {new_token}"}
    inv = raw_client.post(
        "/api/workspace/members",
        json={"name": "Dan Invited", "email": "dan@studio.io", "role": "editor"},
        headers=new_headers,
    )
    assert inv.status_code == 201
    dan_reg = raw_client.post(
        "/api/auth/register",
        json={"email": "dan@studio.io", "name": "Dan Invited", "password": "danpassword"},
    )
    assert dan_reg.status_code == 201
    assert dan_reg.json()["workspace_id"] == reg.json()["workspace_id"]
    assert dan_reg.json()["role"] == "editor"


def test_deep_audit_security_and_data_integrity_regressions(client):
    from fastapi.testclient import TestClient
    from main import app
    from app.core.security import sanitize_csv_cell, seal_secret, unseal_secret

    # 1. Secret sealing v3 non-determinism, tamper detection, v1/v2 compatibility & CSV sanitization
    import base64
    import hashlib
    import pytest

    c1 = seal_secret("api-secret-xyz")
    c2 = seal_secret("api-secret-xyz")
    assert c1.startswith("v3:") and c2.startswith("v3:") and c1 != c2
    assert unseal_secret(c1) == "api-secret-xyz"
    assert unseal_secret(c2) == "api-secret-xyz"

    # Tampering with v3 tag/ciphertext or truncating payload must fail before returning plaintext
    raw_blob = bytearray(base64.urlsafe_b64decode(c1[3:].encode("ascii")))
    raw_blob[-1] ^= 0x01
    tampered_v3 = "v3:" + base64.urlsafe_b64encode(bytes(raw_blob)).decode("ascii")
    with pytest.raises(ValueError):
        unseal_secret(tampered_v3)
    with pytest.raises(ValueError):
        unseal_secret("v3:" + base64.urlsafe_b64encode(b"short").decode("ascii"))

    # Legacy v1 unsealing compatibility
    from app.core.config import settings
    master_key = hashlib.sha256(settings.CREDENTIAL_SECRET.encode("utf-8")).digest()
    legacy_plain = b"legacy-token-123"
    v1_token = base64.urlsafe_b64encode(
        bytes(b ^ master_key[i % len(master_key)] for i, b in enumerate(legacy_plain))
    ).decode("ascii")
    assert unseal_secret(v1_token) == "legacy-token-123"

    assert sanitize_csv_cell("=CMD()") == "'=CMD()"
    assert sanitize_csv_cell("+1+1") == "'+1+1"
    assert sanitize_csv_cell("-42.5") == "-42.5"
    assert sanitize_csv_cell("-SUM(1,2)") == "'-SUM(1,2)"

    # 2. Duplicate form clones logic rules & deleting target question cleans dangling rules
    f = client.post("/api/forms", json={"title": "Branching Audit"}).json()
    q1 = client.post(
        f"/api/forms/{f['id']}/questions", json={"title": "Branch?", "type": "yes_no"}
    ).json()
    client.post(
        f"/api/forms/{f['id']}/questions", json={"title": "Middle", "type": "short_text"}
    ).json()
    q3 = client.post(
        f"/api/forms/{f['id']}/questions", json={"title": "Dest", "type": "short_text"}
    ).json()
    rule = client.post(
        f"/api/forms/{f['id']}/logic-rules",
        json={
            "source_question_id": q1["id"],
            "condition_operator": "equals",
            "condition_value": "yes",
            "action_type": "jump_to_question",
            "target_question_id": q3["id"],
        },
    )
    assert rule.status_code == 201

    dup = client.post(f"/api/forms/{f['id']}/duplicate").json()
    assert len(dup["logic_rules"]) == 1
    assert dup["logic_rules"][0]["source_question_id"] != q1["id"]
    assert dup["logic_rules"][0]["target_question_id"] != q3["id"]
    dup_q_ids = {q["id"] for q in dup["questions"]}
    assert dup["logic_rules"][0]["source_question_id"] in dup_q_ids
    assert dup["logic_rules"][0]["target_question_id"] in dup_q_ids

    # Delete Q3 from original form -> dangling logic rule is removed
    del_q3 = client.delete(f"/api/questions/{q3['id']}")
    assert del_q3.status_code == 204
    refreshed = client.get(f"/api/forms/{f['id']}").json()
    assert refreshed["logic_rules"] == []

    # 3. XSS/Open Redirect and Metadata SSRF guards
    bad_redirect = client.patch(
        f"/api/forms/{f['id']}",
        json={"settings": {"redirect_url": "javascript:alert(1)"}},
    )
    assert bad_redirect.status_code == 422

    bad_logo = client.patch(
        f"/api/forms/{f['id']}",
        json={"theme": {"logo_url": "javascript:alert(1)"}},
    )
    assert bad_logo.status_code == 422

    bad_page = client.post(
        "/api/pages",
        json={
            "title": "Bad CTA Page",
            "blocks": [{"id": "b1", "type": "cta", "data": {"url": "javascript:alert(1)"}}],
        },
    )
    assert bad_page.status_code == 400

    integs = client.get("/api/integrations").json()
    wh = next(i for i in integs if i["provider"] == "webhook")
    ssrf = client.patch(
        f"/api/integrations/{wh['id']}",
        json={"config": {"url": "http://169.254.169.254/latest/meta-data"}},
    )
    assert ssrf.status_code == 400

    # 4. CSV injection neutralization & automation retry context recovery
    f2 = client.post("/api/forms", json={"title": "CSV & Retry Audit"}).json()
    qe = client.post(
        f"/api/forms/{f2['id']}/questions", json={"title": "Email", "type": "email", "required": True}
    ).json()
    qn = client.post(
        f"/api/forms/{f2['id']}/questions", json={"title": "Note", "type": "short_text"}
    ).json()
    pub = client.post(f"/api/forms/{f2['id']}/publish").json()

    auto = client.post(
        "/api/automations",
        json={
            "name": "Retry Tag + Failing Hook",
            "trigger_type": "form_submission",
            "trigger_config": {"form_id": f2["id"]},
            "actions": [
                {"type": "update_contact", "config": {"add_tag": "retried-vip"}},
                {"type": "send_webhook", "config": {"url": "bad-url"}},
            ],
        },
    ).json()

    sub = client.post(
        f"/api/public/forms/{pub['share_id']}/responses",
        json={
            "answers": [
                {"question_id": qe["id"], "value": "retry@example.com"},
                {"question_id": qn["id"], "value": "=1+1"},
            ]
        },
    )
    assert sub.status_code == 201

    csv_resp = client.get(f"/api/forms/{f2['id']}/responses/export")
    assert csv_resp.status_code == 200
    assert "'=1+1" in csv_resp.text

    execs = client.get(f"/api/automations/{auto['id']}/executions").json()
    assert len(execs) == 1
    assert execs[0]["status"] == "partial"

    retried = client.post(f"/api/automation-executions/{execs[0]['id']}/retry").json()
    assert retried["status"] == "partial"
    assert retried["step_results"][0]["status"] == "success"
    assert "retry@example.com" in retried["step_results"][0]["detail"]

    # 5. Draft uploaded asset cannot be downloaded unauthenticated
    up = client.post(
        "/api/uploads",
        data={"form_id": f["id"]},  # f is still draft
        files={"file": ("secret.txt", b"confidential", "text/plain")},
    )
    assert up.status_code == 201
    asset_url = up.json()["download_url"]
    with TestClient(app) as unauth_client:
        assert unauth_client.get(asset_url).status_code == 404
    assert client.get(asset_url).status_code == 200


def test_security_rate_limiting_uploads_ssrf_and_workspace_isolation(multi_client):
    import time
    from fastapi.testclient import TestClient
    from main import app
    from app.core.security import (
        SlidingWindowRateLimiter,
        auth_ip_limiter,
        auth_login_limiter,
        validate_outbound_url,
    )
    from app.core.exceptions import AppError
    from app.models.integration import Integration
    import pytest

    client, SessionLocal = multi_client

    # Register two isolated workspaces A & B
    reg_a = client.post(
        "/api/auth/register",
        json={
            "email": "alpha@example.com",
            "name": "Alpha",
            "password": "password123",
            "workspace_name": "Alpha WS",
        },
    )
    assert reg_a.status_code == 201
    token_a = reg_a.json()["access_token"]

    reg_b = client.post(
        "/api/auth/register",
        json={
            "email": "beta@example.com",
            "name": "Beta",
            "password": "password123",
            "workspace_name": "Beta WS",
        },
    )
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]

    hdr_a = {"Authorization": f"Bearer {token_a}"}
    hdr_b = {"Authorization": f"Bearer {token_b}"}

    # 1. Cross-workspace upload attach check + private asset download requires auth + >5MB 413 + question max_size_mb
    form_a = client.post("/api/forms", json={"title": "Alpha Uploads"}, headers=hdr_a).json()
    q_file = client.post(
        f"/api/forms/{form_a['id']}/questions",
        json={
            "title": "Small File",
            "type": "file_upload",
            "settings": {"max_size_mb": 1},
        },
        headers=hdr_a,
    ).json()
    pub_a = client.post(f"/api/forms/{form_a['id']}/publish", headers=hdr_a).json()

    # Workspace B cannot attach upload to Workspace A's form_id
    cross_up = client.post(
        "/api/uploads",
        data={"form_id": form_a["id"]},
        files={"file": ("hack.txt", b"nope", "text/plain")},
        headers=hdr_b,
    )
    assert cross_up.status_code == 404

    # Private workspace asset (no form_id) requires authenticated actor to download
    priv_up = client.post(
        "/api/uploads",
        files={"file": ("logo.png", b"\x89PNG\r\n\x1a\nfake", "image/png")},
        headers=hdr_a,
    )
    assert priv_up.status_code == 201
    priv_url = priv_up.json()["download_url"]
    with TestClient(app) as unauth_client:
        assert unauth_client.get(priv_url).status_code == 404
    assert client.get(priv_url, headers=hdr_a).status_code == 200

    # Global >5MB upload rejected with 413
    oversized = b"x" * (5 * 1024 * 1024 + 32)
    too_big = client.post(
        "/api/uploads",
        data={"form_id": form_a["id"]},
        files={"file": ("huge.txt", oversized, "text/plain")},
        headers=hdr_a,
    )
    assert too_big.status_code == 413

    # Question-specific max_size_mb=1 rejects 1.5MB public upload with 413
    mid_payload = b"y" * (1024 * 1024 + 512 * 1024)
    q_too_big = client.post(
        f"/api/public/forms/{pub_a['share_id']}/upload",
        data={"question_id": q_file["id"]},
        files={"file": ("medium.txt", mid_payload, "text/plain")},
    )
    assert q_too_big.status_code == 413

    # 2. Encoded/IPv4-mapped/localhost SSRF checks
    from app.core.config import settings
    for bad_url in [
        "http://0xa9fea9fe/latest/meta-data",
        "http://2852039166/latest/meta-data",
        "http://[::ffff:169.254.169.254]/latest/meta-data",
    ]:
        with pytest.raises(AppError) as exc_info:
            validate_outbound_url(bad_url)
        assert exc_info.value.status_code == 400

    prev_env = settings.ENVIRONMENT
    try:
        settings.ENVIRONMENT = "production"
        with pytest.raises(AppError) as prod_exc:
            validate_outbound_url("http://localhost./hook")
        assert prod_exc.value.status_code == 400
    finally:
        settings.ENVIRONMENT = prev_env

    # 3. Corrupted sealed secret & secret redaction on CRM integration
    integs_a = client.get("/api/integrations", headers=hdr_a).json()
    assert all("encrypted_credentials" not in row for row in integs_a)
    hubspot = next(i for i in integs_a if i["provider"] == "hubspot")
    patch_hs = client.patch(
        f"/api/integrations/{hubspot['id']}",
        json={"credentials": {"access_token": "super-secret-hs-token"}, "enabled": False},
        headers=hdr_a,
    )
    assert patch_hs.status_code == 200
    assert "super-secret-hs-token" not in patch_hs.text
    assert patch_hs.json()["has_credentials"] is True

    with SessionLocal() as db:
        rec = db.get(Integration, hubspot["id"])
        rec.has_credentials = True
        rec.encrypted_credentials = "v3:not-valid-base64-or-too-short!!!"
        db.commit()
    test_res = client.post(f"/api/integrations/{hubspot['id']}/test", headers=hdr_a)
    assert test_res.status_code == 200
    assert test_res.json()["status"] == "failed"
    assert "integrity verification" in (test_res.json().get("error_message") or "")

    # 3b. Legacy v2 unsealing compatibility & v2 tamper detection
    import base64
    import hashlib
    import hmac as _hmac
    import os as _os
    from app.core.security import _derive_keystream, unseal_secret

    master_key = hashlib.sha256(settings.CREDENTIAL_SECRET.encode("utf-8")).digest()
    v2_nonce = _os.urandom(16)
    v2_raw = b"v2-legacy-secret"
    v2_cipher = bytes(a ^ b for a, b in zip(v2_raw, _derive_keystream(master_key, v2_nonce, len(v2_raw))))
    v2_tag = _hmac.new(master_key, v2_nonce + v2_cipher, hashlib.sha256).digest()
    v2_tok = "v2:" + base64.urlsafe_b64encode(v2_nonce + v2_tag + v2_cipher).decode("ascii")
    assert unseal_secret(v2_tok) == "v2-legacy-secret"
    v2_bad = bytearray(base64.urlsafe_b64decode(v2_tok[3:].encode("ascii")))
    v2_bad[-1] ^= 0xFF
    with pytest.raises(ValueError):
        unseal_secret("v2:" + base64.urlsafe_b64encode(bytes(v2_bad)).decode("ascii"))

    # 4. Rate limiter _prune + 429 enforcement on auth_login_limiter and auth_ip_limiter
    local_lim = SlidingWindowRateLimiter(max_requests=2, window_seconds=1, max_buckets=1)
    local_lim.check("old-ip-1")
    local_lim._hits["old-ip-1"][0] = time.monotonic() - 10.0
    local_lim.check("old-ip-2")
    local_lim._hits["old-ip-2"][0] = time.monotonic() - 10.0
    local_lim.check("fresh-ip")
    assert "old-ip-1" not in local_lim._hits

    auth_login_limiter._hits.clear()
    auth_ip_limiter._hits.clear()
    try:
        # Exhaust per-(IP + email) limit (25)
        for _ in range(25):
            r = client.post(
                "/api/auth/login",
                json={"email": "alpha@example.com", "password": "wrong-password"},
            )
            assert r.status_code == 401
        r_blocked = client.post(
            "/api/auth/login",
            json={"email": "alpha@example.com", "password": "wrong-password"},
        )
        assert r_blocked.status_code == 429

        # Rotating emails from same IP triggers global auth_ip_limiter (60)
        for i in range(35):
            client.post(
                "/api/auth/login",
                json={"email": f"spray-{i}@example.com", "password": "wrong-password"},
            )
        r_spray_blocked = client.post(
            "/api/auth/login",
            json={"email": "spray-final@example.com", "password": "wrong-password"},
        )
        assert r_spray_blocked.status_code == 429
    finally:
        auth_login_limiter._hits.clear()
        auth_ip_limiter._hits.clear()


def test_concurrency_and_transaction_integrity(multi_client):
    from concurrent.futures import ThreadPoolExecutor
    from fastapi.testclient import TestClient
    from sqlalchemy import func, select
    from main import app
    from app.models.automation import AutomationExecution
    from app.models.response import Response
    from app.services.automation_service import AutomationService

    setup_client, SessionLocal = multi_client
    reg = setup_client.post(
        "/api/auth/register",
        json={
            "email": "conc@example.com",
            "name": "Concurrent Owner",
            "password": "password123",
            "workspace_name": "Concurrency WS",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    hdr = {"Authorization": f"Bearer {token}"}

    form = setup_client.post("/api/forms", json={"title": "Concurrent Form"}, headers=hdr).json()
    q1 = setup_client.post(
        f"/api/forms/{form['id']}/questions",
        json={"title": "Email", "type": "email", "required": True},
        headers=hdr,
    ).json()

    # 1. Repeated concurrent publish calls stay idempotent on share_id
    def _do_publish(idx: int):
        with TestClient(app) as c:
            return c.post(f"/api/forms/{form['id']}/publish", headers=hdr)

    with ThreadPoolExecutor(max_workers=5) as pool:
        pub_results = list(pool.map(_do_publish, range(5)))
    assert all(r.status_code == 200 for r in pub_results)
    share_ids = {r.json()["share_id"] for r in pub_results}
    assert len(share_ids) == 1
    share_id = next(iter(share_ids))

    # 2. Simultaneous PATCH form edits preserve a valid final state without 500s
    def _do_edit(idx: int):
        with TestClient(app) as c:
            return c.patch(
                f"/api/forms/{form['id']}",
                json={"description": f"Rev {idx}"},
                headers=hdr,
            )

    with ThreadPoolExecutor(max_workers=6) as pool:
        edit_results = list(pool.map(_do_edit, range(6)))
    assert all(r.status_code == 200 for r in edit_results)

    # 2b. Simultaneous PATCH question edits preserve valid final state without 500s
    def _do_q_edit(idx: int):
        with TestClient(app) as c:
            return c.patch(
                f"/api/questions/{q1['id']}",
                json={"description": f"Help text v{idx}"},
                headers=hdr,
            )

    with ThreadPoolExecutor(max_workers=6) as pool:
        q_edit_results = list(pool.map(_do_q_edit, range(6)))
    assert all(r.status_code == 200 for r in q_edit_results)

    # 3. Duplicate client_submission_id submitted concurrently yields strictly 1 DB response row
    def _do_dup_submit(idx: int):
        with TestClient(app) as c:
            return c.post(
                f"/api/public/forms/{share_id}/responses",
                json={
                    "client_submission_id": "race-key-001",
                    "answers": [{"question_id": q1["id"], "value": "dup@example.com"}],
                },
            )

    with ThreadPoolExecutor(max_workers=6) as pool:
        dup_sub_results = list(pool.map(_do_dup_submit, range(6)))
    assert all(r.status_code == 201 for r in dup_sub_results)
    assert len({r.json()["id"] for r in dup_sub_results}) == 1

    # 4. Distinct simultaneous public submissions all persist cleanly
    def _do_unique_submit(idx: int):
        with TestClient(app) as c:
            return c.post(
                f"/api/public/forms/{share_id}/responses",
                json={
                    "client_submission_id": f"unique-race-{idx}",
                    "answers": [{"question_id": q1["id"], "value": f"u{idx}@example.com"}],
                },
            )

    with ThreadPoolExecutor(max_workers=6) as pool:
        uniq_results = list(pool.map(_do_unique_submit, range(6)))
    assert all(r.status_code == 201 for r in uniq_results)

    with SessionLocal() as db:
        total_resp = db.execute(
            select(func.count(Response.id)).where(Response.form_id == form["id"])
        ).scalar_one()
    assert total_resp == 7

    # 5. Strict DB-level automation idempotency under independent-session concurrency, manual runs & retries
    import http.server
    import threading
    import time

    webhook_hits = []
    webhook_lock = threading.Lock()
    stop_slow = threading.Event()

    class _HookHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return

        def do_POST(self):
            if self.path == "/slow":
                stop_slow.wait(4.6)
                return
            if self.path == "/redirect-ssrf":
                self.send_response(302)
                self.send_header("Location", "http://169.254.169.254/latest/meta-data")
                self.end_headers()
                return
            if self.path == "/unauth":
                self.send_response(401)
                self.end_headers()
                self.wfile.write(b'{"error":"invalid credentials"}')
                return
            with webhook_lock:
                webhook_hits.append(self.path)
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'{"ok":true}')

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _HookHandler)
    srv_port = server.server_address[1]
    srv_thread = threading.Thread(target=server.serve_forever, daemon=True)
    srv_thread.start()

    try:
        # 5a. Concurrent identical trigger_event_id -> strictly 1 initial execution & strictly 1 action fire
        counting_auto = setup_client.post(
            "/api/automations",
            json={
                "name": "Concurrent Counting Hook",
                "trigger_type": "form_submission",
                "trigger_config": {"form_id": form["id"]},
                "actions": [
                    {
                        "type": "send_webhook",
                        "config": {"url": f"http://127.0.0.1:{srv_port}/ok"},
                    }
                ],
            },
            headers=hdr,
        ).json()

        resp_id = uniq_results[0].json()["id"]
        resp_id_2 = uniq_results[1].json()["id"]

        def _do_trigger_count(idx: int):
            with SessionLocal() as db:
                res = AutomationService(db).trigger_for_form_submission(
                    form_id=form["id"],
                    form_title=form["title"],
                    response_id=resp_id,
                    contact=None,
                    answers={q1["id"]: "u0@example.com"},
                    workspace_id=reg.json()["workspace_id"],
                )
                db.commit()
                return [x.id for x in res]

        with ThreadPoolExecutor(max_workers=6) as pool:
            returned_id_lists = list(pool.map(_do_trigger_count, range(6)))

        execs_count = setup_client.get(
            f"/api/automations/{counting_auto['id']}/executions", headers=hdr
        ).json()
        assert len(execs_count) == 1
        assert len(webhook_hits) == 1
        flat_returned = {eid for sub in returned_id_lists for eid in sub}
        assert flat_returned == {execs_count[0]["id"]}

        # Different event triggers an independent execution cleanly
        with SessionLocal() as db:
            AutomationService(db).trigger_for_form_submission(
                form_id=form["id"],
                form_title=form["title"],
                response_id=resp_id_2,
                contact=None,
                answers={q1["id"]: "u1@example.com"},
                workspace_id=reg.json()["workspace_id"],
            )
            db.commit()
        execs_after_two = setup_client.get(
            f"/api/automations/{counting_auto['id']}/executions", headers=hdr
        ).json()
        assert len(execs_after_two) == 2
        assert len(webhook_hits) == 2

        # 5b. Manual executions without trigger_event_id remain unlimited & preserve trigger_event_id=None
        m1 = setup_client.post(f"/api/automations/{counting_auto['id']}/run", headers=hdr)
        m2 = setup_client.post(f"/api/automations/{counting_auto['id']}/run", headers=hdr)
        assert m1.status_code == 200 and m2.status_code == 200
        assert m1.json()["id"] != m2.json()["id"]
        assert m1.json()["trigger_event_id"] is None

        # 5c. Partial execution retry reuses trigger_event_id with attempts=2 & concurrent retries stay idempotent
        setup_client.patch(
            f"/api/automations/{counting_auto['id']}", json={"enabled": False}, headers=hdr
        )
        partial_auto = setup_client.post(
            "/api/automations",
            json={
                "name": "Concurrent Partial Hook",
                "trigger_type": "form_submission",
                "trigger_config": {"form_id": form["id"]},
                "actions": [
                    {"type": "internal_notification", "config": {"message": "Ping"}},
                    {"type": "send_webhook", "config": {"url": "bad-url"}},
                ],
            },
            headers=hdr,
        ).json()

        with SessionLocal() as db:
            AutomationService(db).trigger_for_form_submission(
                form_id=form["id"],
                form_title=form["title"],
                response_id=resp_id,
                contact=None,
                answers={q1["id"]: "u0@example.com"},
                workspace_id=reg.json()["workspace_id"],
            )
            db.commit()

        partial_execs = setup_client.get(
            f"/api/automations/{partial_auto['id']}/executions", headers=hdr
        ).json()
        assert len(partial_execs) == 1
        assert partial_execs[0]["status"] == "partial"

        def _do_retry(idx: int):
            with TestClient(app) as c:
                return c.post(
                    f"/api/automation-executions/{partial_execs[0]['id']}/retry", headers=hdr
                )

        with ThreadPoolExecutor(max_workers=4) as pool:
            retry_res = list(pool.map(_do_retry, range(4)))
        assert all(r.status_code == 200 for r in retry_res)
        assert len({r.json()["id"] for r in retry_res}) == 1
        assert retry_res[0].json()["attempts"] == 2

        all_partial_execs = setup_client.get(
            f"/api/automations/{partial_auto['id']}/executions", headers=hdr
        ).json()
        assert sum(1 for e in all_partial_execs if e["attempts"] == 1) == 1
        assert sum(1 for e in all_partial_execs if e["attempts"] == 2) == 1

        # 5d. Integration redirect SSRF refusal (follow_redirects=False -> 302 treated as failed),
        #     HTTP 401 invalid credentials log, and outbound timeout handling
        integs = setup_client.get("/api/integrations", headers=hdr).json()
        wh = next(i for i in integs if i["provider"] == "webhook")

        setup_client.patch(
            f"/api/integrations/{wh['id']}",
            json={"config": {"url": f"http://127.0.0.1:{srv_port}/redirect-ssrf"}},
            headers=hdr,
        )
        redir_test = setup_client.post(f"/api/integrations/{wh['id']}/test", headers=hdr)
        assert redir_test.status_code == 200
        assert redir_test.json()["status"] == "failed"
        assert redir_test.json()["http_status"] == 302

        setup_client.patch(
            f"/api/integrations/{wh['id']}",
            json={"config": {"url": f"http://127.0.0.1:{srv_port}/unauth"}},
            headers=hdr,
        )
        unauth_test = setup_client.post(f"/api/integrations/{wh['id']}/test", headers=hdr)
        assert unauth_test.status_code == 200
        assert unauth_test.json()["status"] == "failed"
        assert unauth_test.json()["http_status"] == 401

        setup_client.patch(
            f"/api/integrations/{wh['id']}",
            json={"config": {"url": f"http://127.0.0.1:{srv_port}/slow"}},
            headers=hdr,
        )
        slow_test = setup_client.post(f"/api/integrations/{wh['id']}/test", headers=hdr)
        assert slow_test.status_code == 200
        assert slow_test.json()["status"] == "failed"
        assert slow_test.json()["error_message"]
    finally:
        stop_slow.set()
        server.shutdown()
        server.server_close()

    # 6. Transaction rollback test: invalid payload leaves response count unchanged
    bad_sub = setup_client.post(
        f"/api/public/forms/{share_id}/responses",
        json={
            "client_submission_id": "bad-tx-001",
            "answers": [{"question_id": q1["id"], "value": "not-an-email"}],
        },
    )
    assert bad_sub.status_code in (400, 422)
    with SessionLocal() as db:
        total_after_bad = db.execute(
            select(func.count(Response.id)).where(Response.form_id == form["id"])
        ).scalar_one()
    assert total_after_bad == 7


def test_distributed_redis_rate_limiting_and_failover(multi_client):
    import socket
    import threading
    import time
    import pytest
    from app.core.exceptions import AppError
    from app.core.rate_limit import SlidingWindowRateLimiter
    from app.core.security import auth_ip_limiter, auth_login_limiter

    # Lightweight in-process RESP2 server emulating Redis atomic ZSET sliding window EVAL
    store: dict[str, list[tuple[int, str]]] = {}
    store_lock = threading.Lock()
    stop_event = threading.Event()

    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.bind(("127.0.0.1", 0))
    srv.listen(8)
    srv.settimeout(0.2)
    port = srv.getsockname()[1]

    def _read_resp_cmd(buf: bytearray, conn: socket.socket):
        def _readline():
            while b"\r\n" not in buf:
                chunk = conn.recv(4096)
                if not chunk:
                    return None
                buf.extend(chunk)
            idx = buf.find(b"\r\n")
            line = bytes(buf[:idx])
            del buf[: idx + 2]
            return line

        head = _readline()
        if not head or not head.startswith(b"*"):
            return None
        argc = int(head[1:])
        args = []
        for _ in range(argc):
            ln = int(_readline()[1:])
            while len(buf) < ln + 2:
                chunk = conn.recv(4096)
                if not chunk:
                    return None
                buf.extend(chunk)
            args.append(bytes(buf[:ln]).decode("utf-8"))
            del buf[: ln + 2]
        return args

    def _handle_conn(conn: socket.socket):
        buf = bytearray()
        with conn:
            while not stop_event.is_set():
                try:
                    args = _read_resp_cmd(buf, conn)
                except OSError:
                    break
                if not args:
                    break
                cmd = args[0].upper()
                if cmd in ("AUTH", "SELECT"):
                    conn.sendall(b"+OK\r\n")
                elif cmd == "EVAL":
                    # EVAL script numkeys key now_ms window_ms max_req member
                    key = args[3]
                    now_ms = int(args[4])
                    window_ms = int(args[5])
                    max_req = int(args[6])
                    member = args[7]
                    cutoff = now_ms - window_ms
                    with store_lock:
                        entries = [(ts, m) for ts, m in store.get(key, []) if ts >= cutoff]
                        if len(entries) >= max_req:
                            store[key] = entries
                            conn.sendall(b":0\r\n")
                        else:
                            entries.append((now_ms, member))
                            store[key] = entries
                            conn.sendall(b":1\r\n")
                else:
                    conn.sendall(b"-ERR unsupported\r\n")

    def _accept_loop():
        while not stop_event.is_set():
            try:
                conn, _ = srv.accept()
                threading.Thread(target=_handle_conn, args=(conn,), daemon=True).start()
            except TimeoutError:
                continue
            except OSError:
                break

    t = threading.Thread(target=_accept_loop, daemon=True)
    t.start()
    try:
        # 1. Two independent worker limiter instances sharing Redis state enforce unified quota
        redis_url = f"redis://127.0.0.1:{port}/0"
        worker_a = SlidingWindowRateLimiter(
            max_requests=3, window_seconds=60, name="shared_login", redis_url=redis_url
        )
        worker_b = SlidingWindowRateLimiter(
            max_requests=3, window_seconds=60, name="shared_login", redis_url=redis_url
        )
        worker_a.check("ip:1.2.3.4")
        worker_b.check("ip:1.2.3.4")
        worker_a.check("ip:1.2.3.4")
        with pytest.raises(AppError) as blocked:
            worker_b.check("ip:1.2.3.4")
        assert blocked.value.status_code == 429

        # Different limiter namespace stays isolated
        worker_other = SlidingWindowRateLimiter(
            max_requests=3, window_seconds=60, name="other_endpoint", redis_url=redis_url
        )
        worker_other.check("ip:1.2.3.4")
    finally:
        stop_event.set()
        srv.close()
        time.sleep(0.05)

    # 2. Redis unavailable -> closed port
    dead_srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    dead_srv.bind(("127.0.0.1", 0))
    dead_port = dead_srv.getsockname()[1]
    dead_srv.close()

    # fail_open=True falls back cleanly to local sliding window & enforces local 429 without crashing
    fallback_lim = SlidingWindowRateLimiter(
        max_requests=2,
        window_seconds=60,
        name="fallback_test",
        redis_url=f"redis://127.0.0.1:{dead_port}/0",
        fail_open=True,
        redis_timeout=0.2,
    )
    fallback_lim.check("client-1")
    fallback_lim.check("client-1")
    with pytest.raises(AppError) as fb_exc:
        fallback_lim.check("client-1")
    assert fb_exc.value.status_code == 429

    # fail_open=False returns 503 service unavailable cleanly
    strict_lim = SlidingWindowRateLimiter(
        max_requests=2,
        window_seconds=60,
        name="strict_test",
        redis_url=f"redis://127.0.0.1:{dead_port}/0",
        fail_open=False,
        redis_timeout=0.2,
    )
    with pytest.raises(AppError) as st_exc:
        strict_lim.check("client-1")
    assert st_exc.value.status_code == 503

    # 3. Spoofable X-Forwarded-For header cannot bypass IP limiter
    client, _ = multi_client
    auth_login_limiter._hits.clear()
    auth_ip_limiter._hits.clear()
    try:
        for i in range(60):
            r = client.post(
                "/api/auth/login",
                json={"email": f"xff-{i}@example.com", "password": "wrong"},
                headers={"X-Forwarded-For": f"203.0.113.{i % 250}"},
            )
            assert r.status_code == 401
        r_blocked = client.post(
            "/api/auth/login",
            json={"email": "xff-final@example.com", "password": "wrong"},
            headers={"X-Forwarded-For": "198.51.100.77"},
        )
        assert r_blocked.status_code == 429
    finally:
        auth_login_limiter._hits.clear()
        auth_ip_limiter._hits.clear()


def test_alembic_url_resolution_and_protected_target_guard(tmp_path, monkeypatch):
    import sqlite3
    from pathlib import Path
    import pytest
    from alembic import command
    from alembic.config import Config
    from app.core.alembic_safety import (
        PLACEHOLDER_URL,
        guard_protected_destructive_operation,
        is_protected_database_target,
        resolve_sqlalchemy_url,
    )

    backend_dir = Path(__file__).resolve().parents[1]
    ini_path = str(backend_dir / "alembic.ini")
    live_url = "sqlite:///./formflow.db"

    # 1. URL resolution preserves caller-supplied URL and -x overrides
    assert resolve_sqlalchemy_url("sqlite:///C:/tmp/test.db", live_url) == "sqlite:///C:/tmp/test.db"
    assert resolve_sqlalchemy_url(PLACEHOLDER_URL, live_url) == live_url
    assert (
        resolve_sqlalchemy_url("sqlite:///C:/tmp/test.db", live_url, {"sqlalchemy_url": "sqlite:///C:/tmp/x.db"})
        == "sqlite:///C:/tmp/x.db"
    )

    # 2. Protected target detection distinguishes formflow.db vs isolated tmp_path DB
    assert is_protected_database_target("sqlite:///./formflow.db", live_url) is True
    assert is_protected_database_target(f"sqlite:///{backend_dir / 'formflow.db'}", live_url) is True
    disp_db = tmp_path / "isolated_mig.db"
    disp_url = f"sqlite:///{disp_db}"
    assert is_protected_database_target(disp_url, live_url) is False

    # 3. Guard blocks destructive downgrade against protected target without explicit opt-in
    monkeypatch.delenv("ALLOW_DESTRUCTIVE_MIGRATIONS", raising=False)
    with pytest.raises(RuntimeError, match="Refusing destructive Alembic operation"):
        guard_protected_destructive_operation(
            target_url="sqlite:///./formflow.db",
            live_database_url=live_url,
            is_destructive=True,
        )

    # Verify alembic.command.downgrade refuses on protected non-existent/protected path before running DDL
    prot_copy = tmp_path / "formflow.db"
    cfg_prot = Config(ini_path)
    cfg_prot.set_main_option("sqlalchemy.url", f"sqlite:///{prot_copy}")
    command.upgrade(cfg_prot, "head")
    with pytest.raises(RuntimeError, match="Refusing destructive Alembic operation"):
        command.downgrade(cfg_prot, "-1")

    # 4. Disposable isolated DB supports full upgrade -> downgrade -> upgrade cycle cleanly
    cfg_iso = Config(ini_path)
    cfg_iso.set_main_option("sqlalchemy.url", disp_url)
    command.upgrade(cfg_iso, "head")
    command.downgrade(cfg_iso, "base")
    command.upgrade(cfg_iso, "head")

    with sqlite3.connect(disp_db) as conn:
        indexes = [r[1] for r in conn.execute("PRAGMA index_list('automation_executions')").fetchall()]
        rev = conn.execute("SELECT version_num FROM alembic_version").fetchone()[0]
    assert "uq_auto_exec_event_attempt" in indexes
    assert rev == "d4e8b2c1a9f0"


def test_real_multi_process_uvicorn_shared_rate_limiting(tmp_path):
    """Verify two independent OS uvicorn processes share Redis-protocol rate limits over TCP."""
    import os
    import socket
    import subprocess
    import sys
    import threading
    import time
    from pathlib import Path
    import httpx
    from alembic import command
    from alembic.config import Config

    backend_dir = Path(__file__).resolve().parents[1]
    shared_db = tmp_path / "multi_proc_shared.db"
    cfg = Config(str(backend_dir / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{shared_db}")
    command.upgrade(cfg, "head")

    # Start shared RESP2 sliding-window server over loopback TCP
    store: dict[str, list[tuple[int, str]]] = {}
    store_lock = threading.Lock()
    stop_event = threading.Event()
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.bind(("127.0.0.1", 0))
    srv.listen(16)
    srv.settimeout(0.2)
    resp_port = srv.getsockname()[1]

    def _read_resp_cmd(buf: bytearray, conn: socket.socket):
        def _readline():
            while b"\r\n" not in buf:
                chunk = conn.recv(4096)
                if not chunk:
                    return None
                buf.extend(chunk)
            idx = buf.find(b"\r\n")
            line = bytes(buf[:idx])
            del buf[: idx + 2]
            return line

        head = _readline()
        if not head or not head.startswith(b"*"):
            return None
        argc = int(head[1:])
        args = []
        for _ in range(argc):
            ln = int(_readline()[1:])
            while len(buf) < ln + 2:
                chunk = conn.recv(4096)
                if not chunk:
                    return None
                buf.extend(chunk)
            args.append(bytes(buf[:ln]).decode("utf-8"))
            del buf[: ln + 2]
        return args

    def _handle_conn(conn: socket.socket):
        buf = bytearray()
        with conn:
            while not stop_event.is_set():
                try:
                    args = _read_resp_cmd(buf, conn)
                except OSError:
                    break
                if not args:
                    break
                cmd = args[0].upper()
                if cmd in ("AUTH", "SELECT"):
                    conn.sendall(b"+OK\r\n")
                elif cmd == "EVAL":
                    key, now_ms, window_ms, max_req, member = (
                        args[3],
                        int(args[4]),
                        int(args[5]),
                        int(args[6]),
                        args[7],
                    )
                    cutoff = now_ms - window_ms
                    with store_lock:
                        entries = [(ts, m) for ts, m in store.get(key, []) if ts >= cutoff]
                        if len(entries) >= max_req:
                            store[key] = entries
                            conn.sendall(b":0\r\n")
                        else:
                            entries.append((now_ms, member))
                            store[key] = entries
                            conn.sendall(b":1\r\n")
                else:
                    conn.sendall(b"-ERR unsupported\r\n")

    def _accept_loop():
        while not stop_event.is_set():
            try:
                conn, _ = srv.accept()
                threading.Thread(target=_handle_conn, args=(conn,), daemon=True).start()
            except TimeoutError:
                continue
            except OSError:
                break

    threading.Thread(target=_accept_loop, daemon=True).start()

    def _free_port() -> int:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.bind(("127.0.0.1", 0))
        p = s.getsockname()[1]
        s.close()
        return p

    p1 = _free_port()
    p2 = _free_port()
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{shared_db}"
    env["RATE_LIMIT_BACKEND"] = "redis"
    env["REDIS_URL"] = f"redis://127.0.0.1:{resp_port}/0"
    env["RATE_LIMIT_FAIL_OPEN"] = "false"

    proc1 = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", str(p1)],
        cwd=str(backend_dir),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    proc2 = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", str(p2)],
        cwd=str(backend_dir),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for port in (p1, p2):
            deadline = time.monotonic() + 12.0
            ready = False
            while time.monotonic() < deadline:
                try:
                    r = httpx.get(f"http://127.0.0.1:{port}/api/health", timeout=1.0)
                    if r.status_code == 200:
                        ready = True
                        break
                except Exception:
                    time.sleep(0.15)
            assert ready, f"Uvicorn worker on port {port} did not become healthy"

        # Register account on Process 1
        reg = httpx.post(
            f"http://127.0.0.1:{p1}/api/auth/register",
            json={
                "email": "multiproc@example.com",
                "name": "Multi Proc",
                "password": "password123",
                "workspace_name": "MultiProc WS",
            },
            timeout=3.0,
        )
        assert reg.status_code == 201

        # Split 25 failed logins across Process 1 (13) and Process 2 (12) -> all 401
        for i in range(13):
            r = httpx.post(
                f"http://127.0.0.1:{p1}/api/auth/login",
                json={"email": "multiproc@example.com", "password": "wrong"},
                timeout=3.0,
            )
            assert r.status_code == 401, f"Attempt {i + 1} on P1 got {r.status_code}"

        for i in range(12):
            r = httpx.post(
                f"http://127.0.0.1:{p2}/api/auth/login",
                json={"email": "multiproc@example.com", "password": "wrong"},
                timeout=3.0,
            )
            assert r.status_code == 401, f"Attempt {i + 14} on P2 got {r.status_code}"

        # 26th request hitting Process 2 sees Process 1's prior count and returns 429
        blocked = httpx.post(
            f"http://127.0.0.1:{p2}/api/auth/login",
            json={"email": "multiproc@example.com", "password": "wrong"},
            timeout=3.0,
        )
        assert blocked.status_code == 429
    finally:
        for p in (proc1, proc2):
            p.terminate()
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()
        stop_event.set()
        srv.close()


def test_production_settings_and_postgres_url_normalization():
    from app.core.config import Settings, normalize_database_url

    assert normalize_database_url("postgres://u:p@host:5432/db") == "postgresql+psycopg://u:p@host:5432/db"
    assert normalize_database_url("postgresql://u:p@host:5432/db") == "postgresql+psycopg://u:p@host:5432/db"
    assert normalize_database_url("sqlite:///./formflow.db") == "sqlite:///./formflow.db"

    prod = Settings(
        ENVIRONMENT="production",
        DATABASE_URL="postgres://u:p@db.internal:5432/formflow",
        SECRET_KEY="prod-key-value",
        FRONTEND_URL="https://formflow-web.vercel.app/",
        CORS_ALLOWED_ORIGINS="https://custom.formflow.dev/,https://formflow-web.vercel.app",
        TRUSTED_HOSTS="api.formflow.dev, localhost",
    )
    assert prod.effective_database_url == "postgresql+psycopg://u:p@db.internal:5432/formflow"
    assert prod.effective_secret == "prod-key-value"
    assert prod.get_cookie_secure() is True
    assert prod.get_cookie_samesite() == "none"
    assert prod.get_trusted_hosts() == ["api.formflow.dev", "localhost"]
    origins = prod.get_cors_origins()
    assert "https://formflow-web.vercel.app" in origins
    assert "https://custom.formflow.dev" in origins
    assert origins.count("https://formflow-web.vercel.app") == 1
