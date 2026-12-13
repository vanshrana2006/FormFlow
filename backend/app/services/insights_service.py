from collections import Counter
from datetime import timedelta
from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.types import utcnow
from app.models.form import Form
from app.schemas.platform import FormComparisonRow, InsightsOut


class InsightsService:
    def __init__(self, db: Session):
        self.db = db

    def get_insights(
        self,
        workspace_id: str,
        days: Optional[int] = 30,
        form_id: Optional[str] = None,
    ) -> InsightsOut:
        stmt = (
            select(Form)
            .where(Form.workspace_id == workspace_id)
            .options(selectinload(Form.responses))
            .order_by(Form.updated_at.desc())
        )
        if form_id:
            stmt = stmt.where(Form.id == form_id)
        forms = list(self.db.execute(stmt).scalars().all())

        cutoff = None
        if days and days > 0:
            cutoff = utcnow() - timedelta(days=days)

        total_forms = len(forms)
        published_forms = sum(1 for f in forms if f.status == "published")

        daily_counts: Counter[str] = Counter()
        total_responses = 0
        completed_total = 0
        comparison: list[FormComparisonRow] = []

        for form in forms:
            filtered_resps = [
                r
                for r in form.responses
                if cutoff is None or (r.submitted_at and r.submitted_at >= cutoff)
            ]
            f_total = len(filtered_resps)
            f_completed = sum(
                1 for r in filtered_resps if r.completion_status == "completed"
            )
            f_rate = round((f_completed / f_total) * 100.0, 1) if f_total > 0 else 0.0
            last_sub = max(
                (r.submitted_at for r in filtered_resps if r.submitted_at), default=None
            )

            total_responses += f_total
            completed_total += f_completed

            for r in filtered_resps:
                if r.submitted_at:
                    daily_counts[r.submitted_at.date().isoformat()] += 1

            comparison.append(
                FormComparisonRow(
                    form_id=form.id,
                    title=form.title,
                    status=form.status,
                    total_responses=f_total,
                    completion_rate=f_rate,
                    last_submitted_at=last_sub,
                )
            )

        avg_rate = (
            round((completed_total / total_responses) * 100.0, 1)
            if total_responses > 0
            else 0.0
        )

        daily_trend = [
            {"date": day, "count": count}
            for day, count in sorted(daily_counts.items())
        ]

        return InsightsOut(
            total_forms=total_forms,
            published_forms=published_forms,
            total_responses=total_responses,
            average_completion_rate=avg_rate,
            daily_trend=daily_trend,
            form_comparison=comparison,
        )
