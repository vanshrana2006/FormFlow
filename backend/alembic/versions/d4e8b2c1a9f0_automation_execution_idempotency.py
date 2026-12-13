"""automation execution idempotency

Revision ID: d4e8b2c1a9f0
Revises: 574d94751292
Create Date: 2026-12-13 09:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4e8b2c1a9f0'
down_revision: Union[str, Sequence[str], None] = '574d94751292'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        sa.text(
            """
            DELETE FROM automation_executions
            WHERE trigger_event_id IS NOT NULL
              AND id NOT IN (
                SELECT MIN(id)
                FROM automation_executions
                WHERE trigger_event_id IS NOT NULL
                GROUP BY automation_id, trigger_event_id, attempts
              )
            """
        )
    )
    op.create_index(
        "uq_auto_exec_event_attempt",
        "automation_executions",
        ["automation_id", "trigger_event_id", "attempts"],
        unique=True,
        sqlite_where=sa.text("trigger_event_id IS NOT NULL"),
        postgresql_where=sa.text("trigger_event_id IS NOT NULL"),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(
        "uq_auto_exec_event_attempt",
        table_name="automation_executions",
        sqlite_where=sa.text("trigger_event_id IS NOT NULL"),
        postgresql_where=sa.text("trigger_event_id IS NOT NULL"),
    )
