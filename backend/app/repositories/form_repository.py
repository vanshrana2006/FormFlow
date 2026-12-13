from typing import List, Optional, Tuple
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.form import Form
from app.models.question import Question
from app.models.response import Response


class FormRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_with_counts(
        self,
        workspace_id: str,
        search: Optional[str] = None,
        status: Optional[str] = None,
        sort_by: str = "updated_at",
    ) -> List[Tuple[Form, int, int]]:
        q_count_subq = (
            select(Question.form_id, func.count(Question.id).label("q_count"))
            .group_by(Question.form_id)
            .subquery()
        )
        r_count_subq = (
            select(Response.form_id, func.count(Response.id).label("r_count"))
            .group_by(Response.form_id)
            .subquery()
        )

        order_col = Form.updated_at.desc()
        if sort_by == "created_at":
            order_col = Form.created_at.desc()
        elif sort_by == "title":
            order_col = Form.title.asc()

        stmt = (
            select(
                Form,
                func.coalesce(q_count_subq.c.q_count, 0).label("question_count"),
                func.coalesce(r_count_subq.c.r_count, 0).label("response_count"),
            )
            .outerjoin(q_count_subq, Form.id == q_count_subq.c.form_id)
            .outerjoin(r_count_subq, Form.id == r_count_subq.c.form_id)
            .where(Form.workspace_id == workspace_id)
            .order_by(order_col)
        )

        if search and search.strip():
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(Form.title.ilike(term), Form.description.ilike(term))
            )

        if status and status in ("draft", "published"):
            stmt = stmt.where(Form.status == status)

        rows = self.db.execute(stmt).all()
        return [(row[0], int(row[1]), int(row[2])) for row in rows]

    def get_by_id(
        self, form_id: str, workspace_id: Optional[str] = None
    ) -> Optional[Form]:
        stmt = (
            select(Form)
            .where(Form.id == form_id)
            .options(
                selectinload(Form.pages),
                selectinload(Form.questions).selectinload(Question.options),
                selectinload(Form.logic_rules),
                selectinload(Form.comments),
            )
        )
        if workspace_id is not None:
            stmt = stmt.where(Form.workspace_id == workspace_id)
        return self.db.execute(stmt).scalar_one_or_none()

    def get_by_share_id(self, share_id: str) -> Optional[Form]:
        stmt = (
            select(Form)
            .where(Form.share_id == share_id)
            .options(
                selectinload(Form.pages),
                selectinload(Form.questions).selectinload(Question.options),
                selectinload(Form.logic_rules),
            )
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def count_responses(self, form_id: str) -> int:
        stmt = select(func.count(Response.id)).where(Response.form_id == form_id)
        return int(self.db.execute(stmt).scalar_one() or 0)

    def create(self, form: Form) -> Form:
        self.db.add(form)
        self.db.flush()
        return form

    def delete(self, form: Form) -> None:
        self.db.delete(form)
        self.db.flush()
