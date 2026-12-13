from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.response import Response


class ResponseRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_by_form_id(
        self,
        form_id: str,
        limit: Optional[int] = None,
        offset: int = 0,
    ) -> List[Response]:
        stmt = (
            select(Response)
            .where(Response.form_id == form_id)
            .options(selectinload(Response.answers))
            .order_by(Response.submitted_at.desc())
        )
        if offset > 0:
            stmt = stmt.offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)
        return list(self.db.execute(stmt).scalars().all())

    def get_by_id(self, form_id: str, response_id: str) -> Optional[Response]:
        stmt = (
            select(Response)
            .where(Response.form_id == form_id, Response.id == response_id)
            .options(selectinload(Response.answers))
        )
        return self.db.execute(stmt).scalar_one_or_none()

    def create(self, response: Response) -> Response:
        self.db.add(response)
        self.db.flush()
        return response
