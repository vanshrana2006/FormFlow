from typing import Dict, Optional


class AppError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class NotFoundError(AppError):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message, status_code=404)


class BadRequestError(AppError):
    def __init__(self, message: str = "Invalid request"):
        super().__init__(message, status_code=400)


class SubmissionValidationError(AppError):
    def __init__(self, errors: Dict[str, str], message: str = "Validation failed"):
        self.errors = errors
        super().__init__(message, status_code=422)
