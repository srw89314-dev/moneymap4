import os
from dotenv import load_dotenv

load_dotenv()  # reads a local .env file if present; no-op in production hosts
# that inject env vars directly

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from database import Base, engine
import models
from migrations import run_schema_migrations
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
    fidelity,
    chase,
    auth as auth_router,
)

Base.metadata.create_all(bind=engine)
run_schema_migrations(engine)

app = FastAPI(title="MoneyMap API", version="0.1.0")

# Endpoints that don't require a valid auth token
_PUBLIC_PATHS = {
    "/api/health", "/api/auth/login", fidelity.WEBHOOK_PATH,
    chase.WEBHOOK_PATH, chase.CLIMATE_WEBHOOK_PATH, chase.FIFTH_THIRD_WEBHOOK_PATH,
    chase.CAPITAL_ONE_WEBHOOK_PATH,
}


@app.middleware("http")
async def require_auth(request: Request, call_next):
    # Preflight (OPTIONS) requests never carry the Authorization header -
    # browsers deliberately strip custom headers off them - so they must
    # always be let through untouched. This used to be the real bug: every
    # authenticated request's preflight got rejected here with a 401
    # *before* the CORS middleware below ever got a chance to run, so the
    # browser never saw an Access-Control-Allow-Origin header on that 401
    # and reported the whole thing as a generic "CORS policy" / "failed to
    # fetch" error - for every endpoint except login, which is public.
    if request.method == "OPTIONS":
        return await call_next(request)

    if not request.url.path.startswith("/api/") or request.url.path in _PUBLIC_PATHS:
        return await call_next(request)

    auth_header = request.headers.get("authorization", "")
    token = auth_header.removeprefix("Bearer ").strip()

    if not token or not verify_token(token):
        return JSONResponse(status_code=401, content={"detail": "Not authenticated"})

    return await call_next(request)


# CORS middleware is registered AFTER require_auth above, on purpose:
# Starlette makes whichever middleware is added *last* the outermost layer,
# so it needs to wrap require_auth (not sit inside it) - that's what
# guarantees every response, including a 401 from require_auth, gets a
# proper Access-Control-Allow-Origin header attached before it reaches the
# browser. When this was registered first (as it originally was), it ended
# up *inside* require_auth instead and never got the chance - the same
# underlying bug the OPTIONS bypass above fixes, belt-and-suspenders.
#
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
app.include_router(fidelity.router)
app.include_router(chase.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
