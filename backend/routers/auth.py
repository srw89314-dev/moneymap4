from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

from auth import check_password, create_token
from rate_limit import is_locked_out, record_failed_attempt, record_successful_attempt

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginRequest(BaseModel):
    password: str


class LoginResponse(BaseModel):
    token: str


def _client_ip(request: Request) -> str:
    # Render (and most hosts) sit behind a proxy, so the real client IP
    # shows up in X-Forwarded-For rather than the raw socket address.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, request: Request):
    ip = _client_ip(request)

    if is_locked_out(ip):
        raise HTTPException(
            status_code=429,
            detail="Too many failed login attempts. Try again in about 15 minutes.",
        )

    if not check_password(payload.password):
        record_failed_attempt(ip)
        raise HTTPException(status_code=401, detail="Incorrect password")

    record_successful_attempt(ip)
    return {"token": create_token()}
