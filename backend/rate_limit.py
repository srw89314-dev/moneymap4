"""
Simple in-memory login rate limiter.

Tracks failed login attempts per client IP and locks that IP out for a
cooldown period after too many failures in a row. This is deliberately
lightweight (no Redis, no external service) since MoneyMap is a single-user
app behind one shared password — it just needs to slow down a brute-force
password guesser, not survive a distributed attack.

NOTE: this state lives in the process's memory. It resets on a server
restart and isn't shared across multiple server workers/instances. Both are
fine for this app's scale (one Render instance, one password) — if that ever
changes, swap this for something backed by Redis or the database.
"""
import time
from collections import defaultdict

MAX_ATTEMPTS = 5
LOCKOUT_SECONDS = 15 * 60  # 15 minutes

# Maps client IP -> list of failed-attempt timestamps within the current
# lockout window.
_failed_attempts: dict[str, list[float]] = defaultdict(list)


def _prune(ip: str, now: float) -> None:
    window_start = now - LOCKOUT_SECONDS
    _failed_attempts[ip] = [t for t in _failed_attempts[ip] if t > window_start]
    if not _failed_attempts[ip]:
        _failed_attempts.pop(ip, None)


def is_locked_out(ip: str) -> bool:
    now = time.time()
    _prune(ip, now)
    return len(_failed_attempts.get(ip, [])) >= MAX_ATTEMPTS


def record_failed_attempt(ip: str) -> None:
    now = time.time()
    _prune(ip, now)
    _failed_attempts[ip].append(now)


def record_successful_attempt(ip: str) -> None:
    _failed_attempts.pop(ip, None)
