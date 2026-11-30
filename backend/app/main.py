import logging
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from .config import settings
from .db import Base, SessionLocal, engine
from .routers import admin, media, public
from .seed import seed_demo, seed_reference

log = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)  # dev convenience; production uses `alembic upgrade head`
    with SessionLocal() as db:
        seed_reference(db)
        if settings.demo_mode:
            seed_demo(db)
    yield
    engine.dispose()


app = FastAPI(title="SmartPC_Advisor API", version="1.0.0", description="Explainable, rule-based PC build recommendations (BDT).",
              lifespan=lifespan)

_hits: dict[str, deque] = defaultdict(deque)


def _unlimited(request: Request) -> bool:
    # a catalog page loads many photos at once; preflights and health checks are not real usage
    return request.method == "OPTIONS" or request.url.path == "/api/health" or request.url.path.startswith("/uploads/")


@app.middleware("http")
async def guard(request: Request, call_next):
    """Rate limit, a JSON answer for unexpected errors, and security headers."""
    if not _unlimited(request):
        ip = request.client.host if request.client else "?"
        now, q = time.monotonic(), _hits[ip]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= settings.rate_limit_per_minute:
            wait = int(60 - (now - q[0])) + 1 if q else 60
            return JSONResponse({"detail": f"Too many requests. Try again in {wait} seconds."}, status_code=429,
                                headers={"Retry-After": str(wait)})
        q.append(now)
    try:
        resp = await call_next(request)
    except Exception:
        log.exception("unhandled error on %s %s", request.method, request.url.path)
        resp = JSONResponse({"detail": "The server hit an unexpected error."}, status_code=500)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    return resp


# Middleware added later wraps what came before. CORS is last so that errors and
# rate-limit answers also reach the browser, instead of looking like a dead server.
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"],
                   max_age=600)

app.include_router(public.router)
app.include_router(admin.auth)
app.include_router(admin.router)
app.include_router(media.router)


@app.get("/api/health")
def health():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok"}
