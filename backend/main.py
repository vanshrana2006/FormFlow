from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from app.api import (
    auth,
    automations,
    contacts,
    forms,
    integrations,
    pages,
    public,
    questions,
    results,
    uploads,
    workspace,
)
from app.core.config import settings
from app.core.exceptions import AppError, SubmissionValidationError

app = FastAPI(
    title=f"{settings.APP_NAME} API",
    version="2.0.0",
    description="Backend API for FormFlow, a Typeform-inspired conversational form & workflow platform.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
_trusted_hosts = settings.get_trusted_hosts()
if _trusted_hosts:
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=_trusted_hosts)


@app.exception_handler(SubmissionValidationError)
async def submission_validation_exception_handler(
    request: Request, exc: SubmissionValidationError
):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "errors": exc.errors},
    )


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message},
    )


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


app.include_router(auth.router, prefix="/api")
app.include_router(forms.router, prefix="/api")
app.include_router(questions.router, prefix="/api")
app.include_router(public.router, prefix="/api")
app.include_router(results.router, prefix="/api")
app.include_router(contacts.router, prefix="/api")
app.include_router(automations.router, prefix="/api")
app.include_router(integrations.router, prefix="/api")
app.include_router(pages.router, prefix="/api")
app.include_router(workspace.router, prefix="/api")
app.include_router(uploads.router, prefix="/api")
