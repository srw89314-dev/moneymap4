"""
A deliberately simple auth system for a single private user — not a
multi-user account system. One shared password, one signed token.

- APP_PASSWORD and SECRET_KEY come from environment variables (.env locally,
  host-provided env vars in production). Never hardcode real values here.
- Tokens are signed with itsdangerous so they can't be forged, and expire
  after 30 days so a stolen/leaked token doesn't work forever.
"""
import os
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-insecure-secret-change-me")
APP_PASSWORD = os.environ.get("APP_PASSWORD", "")
TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30  # 30 days

_serializer = URLSafeTimedSerializer(SECRET_KEY, salt="moneymap-auth")


def check_password(candidate: str) -> bool:
    if not APP_PASSWORD:
        # No password configured — fail closed, not open, so a misconfigured
        # deployment doesn't accidentally become public.
        return False
    return candidate == APP_PASSWORD


def create_token() -> str:
    return _serializer.dumps({"authenticated": True})


def verify_token(token: str) -> bool:
    try:
        _serializer.loads(token, max_age=TOKEN_MAX_AGE_SECONDS)
        return True
    except (BadSignature, SignatureExpired):
        return False
