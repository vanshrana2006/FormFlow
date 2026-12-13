# FormFlow — Database Integrity Report

## 1. Schema, Migrations & Runtime Configuration

- **Engine**: SQLite (`D:\TypeForm\backend\formflow.db`) configured in `backend/app/core/database.py` with `PRAGMA foreign_keys=ON` enabled on every SQLAlchemy connection.
- **Alembic Status**: Verified `.venv\Scripts\alembic.exe current` reports `574d94751292 (head)` across 4 ordered migrations (`737ae3c30711` -> `5af7b49f7ec7` -> `c27a0af1578d` -> `574d94751292`).
- **UTC Datetimes**: `UTCDateTime` decorator (`app/core/types.py`) enforces UTC storage and explicit `Z` serialization (`serialize_utc_datetime`), verified by `test_utc_timestamp_serialization`.

## 2. Live Database Preservation & Integrity Checks

Verified against `D:\TypeForm\backend\formflow.db` after all backend, unit, and Playwright E2E runs (`scripts/run-e2e.mjs` operates strictly on an isolated temporary copy in `os.tmpdir()`):

- **`PRAGMA integrity_check`**: `[('ok',)]` (zero structural corruption).
- **Preserved Record Counts** (identical before and after testing):
  - `users`: `2` (`creator@formflow.local`, `vanshrana2846@gmail.com`)
  - `workspaces`: `2` (`My Workspace`, `Rana`)
  - `workspace_members`: `3`
  - `forms`: `3` (`Job AIML`, `Customer Feedback Survey`, `Software Engineer Job Application`)
  - `form_pages`: `4`
  - `questions`: `13`
  - `question_options`: `8`
  - `logic_rules`: `0`
  - `responses`: `7`
  - `answers`: `45`
  - `contacts`: `3`
  - `contact_lists`: `1`
  - `automations`: `1`
  - `automation_executions`: `6`
  - `integrations`: `8`
  - `landing_pages`: `1`
  - `uploaded_assets`: `0`

## 3. Foreign Key Audit & Referential Integrity Fixes

1. **`PRAGMA foreign_key_check` Finding on Live `formflow.db` (Historical Orphan Logs)**:
   - Inspection revealed `10` pre-existing rows in `integration_logs` (`created_at`: `2026-12-11 20:31:17` – `20:31:31`, `event_type`: `connection_test`, `status`: `failed`) referencing old deleted `integration_id` UUIDs (`9cba59c8-4dd3-46d1-b3b3-ff2062eda1f7`, `45f704df-ea11-4207-9358-b571fe1a5bd1`, `97efe2bc-d179-4db8-94d9-a6e00193d111`, `8420957d-5151-48d1-b2de-2765a7b308c5`).
   - **Data Preservation Policy**: Per audit rules prohibiting deletion or mutation of existing user database rows during auditing, those 10 legacy log records were preserved untouched and documented in `REMAINING_ISSUES.md`.
2. **Code-Level Integrity Fixes Applied**:
   - `FormService.duplicate_form` (`form_service.py`): Now preserves and remaps `LogicRule` foreign keys (`source_question_id`, `target_question_id`) to cloned questions instead of silently dropping rules.
   - `QuestionService.delete_question` (`question_service.py`): Now deletes `LogicRule` rows whose `target_question_id` matches the deleted question, preventing orphaned `jump_to_question` rules with `target_question_id = NULL`.
