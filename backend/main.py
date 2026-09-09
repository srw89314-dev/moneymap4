import os
from dotenv import load_dotenv

load_dotenv()  # reads a local .env file if present; no-op in production hosts
# that inject env vars directly

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database import Base, engine
import models
from auth import verify_token
from routers import (
    debts,
    emergency_fund,
    budget,
    savings_goals,
    income,
    net_worth,
    expenses,
    calendar,
    investments,
    retirement,
    export,
    auth as auth_router,
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="MoneyMap API", version="0.1.0")

# In production, set FRONTEND_URL to your deployed frontend's real URL.
# Locally this defaults to the Next.js dev server.
_frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[_frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Endpoints that don't require a valid auth token
_PUBLIC_PATHS = {"/api/health", "/api/auth/login"}


@app.middleware("http")
async def require_auth(request: Request, call_next):
    if not request.url.path.startswith("/api/") or request.url.path in _PUBLIC_PATHS:
        return await call_next(request)

    auth_header = request.headers.get("authorization", "")
    token = auth_header.removeprefix("Bearer ").strip()

    if not token or not verify_token(token):
        return JSONResponse(status_code=401, content={"detail": "Not authenticated"})

    return await call_next(request)


app.include_router(auth_router.router)
app.include_router(debts.router)
app.include_router(emergency_fund.router)
app.include_router(budget.router)
app.include_router(savings_goals.router)
app.include_router(income.router)
app.include_router(net_worth.router)
app.include_router(expenses.router)
app.include_router(calendar.router)
app.include_router(investments.router)
app.include_router(retirement.router)
app.include_router(export.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
