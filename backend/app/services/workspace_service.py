from typing import List
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError, NotFoundError
from app.core.types import utcnow
from app.models.workspace import Workspace, WorkspaceMember
from app.schemas.platform import (
    WorkspaceMemberCreate,
    WorkspaceMemberOut,
    WorkspaceMemberUpdate,
    WorkspaceOut,
    WorkspaceUpdate,
)


class WorkspaceService:
    def __init__(self, db: Session):
        self.db = db

    def get_or_create_default_workspace(self) -> Workspace:
        ws = self.db.execute(
            select(Workspace).where(Workspace.slug == "default-workspace")
        ).scalar_one_or_none()
        if not ws:
            ws = Workspace(
                name="My Workspace",
                slug="default-workspace",
                plan="standard",
            )
            self.db.add(ws)
            self.db.flush()
            self.db.add(
                WorkspaceMember(
                    workspace_id=ws.id,
                    name="Creator Admin",
                    email="creator@formflow.local",
                    role="owner",
                    status="active",
                )
            )
            self.db.commit()
            self.db.refresh(ws)
        return ws

    def get_workspace(self, workspace_id: str) -> WorkspaceOut:
        ws = self.db.get(Workspace, workspace_id)
        if not ws:
            raise NotFoundError("Workspace not found")
        return WorkspaceOut.model_validate(ws)

    def update_workspace(
        self, workspace_id: str, payload: WorkspaceUpdate
    ) -> WorkspaceOut:
        ws = self.db.get(Workspace, workspace_id)
        if not ws:
            raise NotFoundError("Workspace not found")
        ws.name = payload.name.strip()
        ws.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(ws)
        return WorkspaceOut.model_validate(ws)

    def list_members(self, workspace_id: str) -> List[WorkspaceMemberOut]:
        rows = list(
            self.db.execute(
                select(WorkspaceMember)
                .where(WorkspaceMember.workspace_id == workspace_id)
                .order_by(WorkspaceMember.created_at.asc())
            )
            .scalars()
            .all()
        )
        return [WorkspaceMemberOut.model_validate(m) for m in rows]

    def add_member(
        self, workspace_id: str, actor_role: str, payload: WorkspaceMemberCreate
    ) -> WorkspaceMemberOut:
        if payload.role == "owner" and actor_role != "owner":
            raise AppError(
                "Only the workspace owner can assign the owner role.",
                status_code=403,
            )
        email_norm = str(payload.email).strip().lower()
        existing = self.db.execute(
            select(WorkspaceMember).where(
                WorkspaceMember.workspace_id == workspace_id,
                func.lower(WorkspaceMember.email) == email_norm,
            )
        ).scalar_one_or_none()
        if existing:
            raise AppError("A member with this email already exists.", status_code=409)
        member = WorkspaceMember(
            workspace_id=workspace_id,
            name=payload.name.strip(),
            email=email_norm,
            role=payload.role,
            status="active",
        )
        self.db.add(member)
        self.db.commit()
        self.db.refresh(member)
        return WorkspaceMemberOut.model_validate(member)

    def update_member(
        self,
        member_id: str,
        workspace_id: str,
        actor_role: str,
        payload: WorkspaceMemberUpdate,
    ) -> WorkspaceMemberOut:
        member = self.db.execute(
            select(WorkspaceMember).where(
                WorkspaceMember.id == member_id,
                WorkspaceMember.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not member:
            raise NotFoundError("Member not found")

        if member.role == "owner" and actor_role != "owner":
            raise AppError("Only an owner can modify the owner account.", status_code=403)

        if payload.role is not None and payload.role != member.role:
            if member.role == "owner":
                owner_count = int(
                    self.db.execute(
                        select(func.count(WorkspaceMember.id)).where(
                            WorkspaceMember.workspace_id == workspace_id,
                            WorkspaceMember.role == "owner",
                        )
                    ).scalar_one()
                    or 0
                )
                if owner_count <= 1:
                    raise AppError(
                        "Cannot demote the sole workspace owner.",
                        status_code=400,
                    )
            if payload.role == "owner" and actor_role != "owner":
                raise AppError(
                    "Only an owner can promote another member to owner.",
                    status_code=403,
                )
            member.role = payload.role

        if payload.name is not None:
            member.name = payload.name.strip()
        if payload.status is not None:
            if member.role == "owner" and payload.status == "inactive":
                raise AppError("Cannot deactivate the workspace owner.", status_code=400)
            member.status = payload.status

        self.db.commit()
        self.db.refresh(member)
        return WorkspaceMemberOut.model_validate(member)

    def delete_member(self, member_id: str, workspace_id: str) -> None:
        member = self.db.execute(
            select(WorkspaceMember).where(
                WorkspaceMember.id == member_id,
                WorkspaceMember.workspace_id == workspace_id,
            )
        ).scalar_one_or_none()
        if not member:
            raise NotFoundError("Member not found")
        if member.role == "owner":
            raise AppError("Cannot remove the workspace owner.", status_code=400)
        self.db.delete(member)
        self.db.commit()
