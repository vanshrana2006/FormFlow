import re
import secrets
from typing import List
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError, BadRequestError, NotFoundError
from app.core.types import utcnow
from app.models.landing_page import LandingPage
from app.schemas.platform import LandingPageCreate, LandingPageOut, LandingPageUpdate


def _validate_blocks_urls(blocks: List[dict]) -> None:
    for blk in blocks:
        btype = blk.get("type")
        data = blk.get("data") or {}
        if btype in ("cta", "image"):
            raw_url = str(data.get("url") or "").strip()
            if raw_url and not (
                raw_url.startswith("http://")
                or raw_url.startswith("https://")
                or raw_url.startswith("/api/uploads/")
            ):
                raise BadRequestError(
                    f"Invalid {btype} URL: must start with http://, https://, or /api/uploads/."
                )


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or f"page-{secrets.token_hex(3)}"


class LandingPageService:
    def __init__(self, db: Session):
        self.db = db

    def list_pages(self, workspace_id: str) -> List[LandingPageOut]:
        rows = list(
            self.db.execute(
                select(LandingPage)
                .where(LandingPage.workspace_id == workspace_id)
                .order_by(LandingPage.updated_at.desc())
            )
            .scalars()
            .all()
        )
        return [LandingPageOut.model_validate(r) for r in rows]

    def get_page(self, page_id: str, workspace_id: str) -> LandingPageOut:
        page = self.db.execute(
            select(LandingPage).where(
                LandingPage.id == page_id, LandingPage.workspace_id == workspace_id
            )
        ).scalar_one_or_none()
        if not page:
            raise NotFoundError("Landing page not found")
        return LandingPageOut.model_validate(page)

    def get_public_page(self, slug: str) -> LandingPageOut:
        page = self.db.execute(
            select(LandingPage).where(LandingPage.slug == slug)
        ).scalar_one_or_none()
        if not page or page.status != "published":
            raise NotFoundError("Landing page is unavailable or not published.")
        return LandingPageOut.model_validate(page)

    def create_page(
        self, workspace_id: str, payload: LandingPageCreate
    ) -> LandingPageOut:
        base_slug = _slugify(payload.slug or payload.title)
        slug = base_slug
        counter = 1
        while (
            self.db.execute(
                select(LandingPage).where(LandingPage.slug == slug)
            ).scalar_one_or_none()
            is not None
        ):
            counter += 1
            slug = f"{base_slug}-{counter}"

        default_blocks = [
            {
                "id": "blk-hero",
                "type": "hero",
                "data": {
                    "headline": payload.title,
                    "subheadline": payload.description
                    or "Share your feedback with us in under two minutes.",
                    "cta_label": "Get Started",
                },
            }
        ]
        blocks = (
            [b.model_dump() for b in payload.blocks]
            if payload.blocks
            else default_blocks
        )
        _validate_blocks_urls(blocks)
        page = LandingPage(
            workspace_id=workspace_id,
            title=payload.title.strip(),
            slug=slug,
            description=payload.description,
            status="draft",
            blocks=blocks,
            theme=payload.theme
            or {
                "background_color": "#FFFFFF",
                "accent_color": "#191919",
                "text_color": "#191919",
            },
        )
        self.db.add(page)
        self.db.commit()
        self.db.refresh(page)
        return LandingPageOut.model_validate(page)

    def update_page(
        self, page_id: str, workspace_id: str, payload: LandingPageUpdate
    ) -> LandingPageOut:
        page = self.db.execute(
            select(LandingPage).where(
                LandingPage.id == page_id, LandingPage.workspace_id == workspace_id
            )
        ).scalar_one_or_none()
        if not page:
            raise NotFoundError("Landing page not found")

        if payload.title is not None:
            page.title = payload.title.strip()
        if payload.slug is not None:
            cleaned_slug = _slugify(payload.slug)
            dup = self.db.execute(
                select(LandingPage).where(
                    LandingPage.slug == cleaned_slug, LandingPage.id != page_id
                )
            ).scalar_one_or_none()
            if dup:
                raise AppError(
                    f"Slug '{cleaned_slug}' is already in use.", status_code=409
                )
            page.slug = cleaned_slug
        if payload.description is not None:
            page.description = payload.description
        if payload.status is not None:
            page.status = payload.status
        if payload.blocks is not None:
            next_blocks = [b.model_dump() for b in payload.blocks]
            _validate_blocks_urls(next_blocks)
            page.blocks = next_blocks
        if payload.theme is not None:
            page.theme = payload.theme

        page.updated_at = utcnow()
        self.db.commit()
        self.db.refresh(page)
        return LandingPageOut.model_validate(page)

    def delete_page(self, page_id: str, workspace_id: str) -> None:
        page = self.db.execute(
            select(LandingPage).where(
                LandingPage.id == page_id, LandingPage.workspace_id == workspace_id
            )
        ).scalar_one_or_none()
        if not page:
            raise NotFoundError("Landing page not found")
        self.db.delete(page)
        self.db.commit()
