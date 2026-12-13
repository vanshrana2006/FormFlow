# FormFlow — Test Coverage Report

## 1. Backend Test Coverage (`D:\TypeForm\backend\tests`)

Executed via `.venv\Scripts\pytest.exe -v` against isolated temporary SQLite databases (`tmp_path` fixtures in `tests/conftest.py`):

- **`tests/test_api.py` (5 passed)**:
  1. `test_form_creation_update_duplicate_delete`
  2. `test_question_creation_update_reorder_and_delete`
  3. `test_publish_unpublish_and_public_access`
  4. `test_public_validation_rules`
  5. `test_response_persistence_analytics_and_csv_export`
- **`tests/test_platform.py` (10 passed)**:
  6. `test_utc_timestamp_serialization`
  7. `test_extended_question_types_file_upload_and_security`
  8. `test_pages_and_conditional_logic_engine`
  9. `test_contacts_automations_integrations_pages_insights_and_ai`
  10. `test_empty_integration_url_refuses_test_and_keeps_unconfigured`
  11. `test_double_submit_idempotency_and_question_delete_unpublish`
  12. `test_automation_trigger_event_idempotency`
  13. `test_auth_rbac_and_cross_workspace_isolation`
  14. `test_forgot_password_otp_reset_profile_and_invite_linking`
  15. `test_deep_audit_security_and_data_integrity_regressions` *(added in this audit: secret sealing v2, CSV formula escaping, logic cloning on duplicate, dangling logic cleanup on question delete, Open Redirect/XSS & SSRF validation, automation retry context preservation, draft asset isolation)*

## 2. Frontend Unit & Component Tests (`D:\TypeForm\frontend\__tests__\formflow.test.tsx`)

Executed via `vitest run` (`17 passed, 0 failed`):

- Core modules: UTC timestamp formatting, Dashboard CRUD, Add Content Modal filtering, Builder type-specific settings, keyboard DnD reordering, Live Preview & Conditional Logic history jumps, Public Respondent validation & submission, Results & Analytics summary/drawer/CSV export link, Welcome Screen + Start transition + double-submit lock, Empty-form guard, Login + Forgot Password OTP Reset.
- Added in this audit (`Deep Audit Regression Tests`):
  - `validates safe URL schemes and rejects javascript: URLs`
  - `seeds default ranking order on mount so required ranking submits cleanly`
  - `switches WorkflowEditor action to skip_to_end when last question is chosen`
  - `shows empty search row and closes response drawer on Escape in ResultsClient`

## 3. End-to-End & Responsive Browser Coverage (`D:\TypeForm\frontend\e2e\formflow.spec.ts`)

Executed via `npm run test:e2e` (`scripts/run-e2e.mjs` spinning up isolated temp SQLite copy on FastAPI `:8019` + Next.js `:3019` in headless Microsoft Edge):

- **Suite 1 (`TESTS 1-4 & 9`)**: Form create -> Q1/Q2 add -> reload persistence -> Welcome screen Preview `Start` -> Publish -> Public form `Start` & submit -> Results KPI/answers -> Response detail drawer -> CSV export download & content verification (`14.6s`, **PASS**, `0` console/page errors).
- **Suite 2 (`TESTS 5-6 & 11`)**: Empty required field blocked -> forward/back Q1 answer retention -> all 8 core question types (`short_text`, `long_text`, `multiple_choice`, `dropdown`, `yes_no`, `email` invalid-format alert + valid entry, `number`, `rating`) end-to-end submission to Thank You screen (`14.3s`, **PASS**, `0` console/page errors).
- **Suite 3 (`TESTS 7-8 & 12`)**: Form duplicate -> copy deletion confirmation + reload check -> full sidebar navigation across Overview, Forms, Insights, Contacts, Automations, Landing Pages, Integrations, Workspace & Team (`9.2s`, **PASS**, `0` console/page errors).
- **Suite 4 (`TESTS 13-15`)**: Unauthenticated `/` redirect + `/api/forms` `401` check -> nonexistent public URL clean unavailable state -> invalid webhook URL error toast -> second workspace registration isolation -> 7 responsive viewports (`1920x1080` through `360x800`) + `390x844` mobile drawer (`7.2s`, **PASS**, `0` console/page errors).
