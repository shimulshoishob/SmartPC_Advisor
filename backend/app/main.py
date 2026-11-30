import time
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import images
from .config import settings
from .db import Base, SessionLocal, engine
from .routers import admin, public
from .seed import seed_demo, seed_reference

app = FastAPI(title="SmartPC_Advisor API", version="1.0.0", description="Explainable, rule-based PC build recommendations (BDT).")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"])

_hits: dict[str, deque] = defaultdict(deque)


@app.middleware("http")
async def rate_limit(request: Request, call_next):
    ip = request.client.host if request.client else "?"
    now, q = time.monotonic(), _hits[ip]
    while q and now - q[0] > 60:
        q.popleft()
    if not request.url.path.startswith("/uploads/"):  # a catalog page loads many photos at once
        if len(q) >= settings.rate_limit_per_minute:
            return JSONResponse({"detail": "Rate limit exceeded"}, status_code=429)
        q.append(now)
    resp = await call_next(request)
    resp.headers["X-Content-Type-Options"] = "nosniff"
    return resp


@app.on_event("startup")
def startup():
    Base.metadata.create_all(engine)  # dev convenience; production uses `alembic upgrade head`
    with SessionLocal() as db:
        seed_reference(db)
        if settings.demo_mode:
            seed_demo(db)


app.include_router(public.router)
app.include_router(admin.auth)
app.include_router(admin.router)
images.folder()  # must exist before it can be mounted
app.mount("/uploads/components", StaticFiles(directory=images.folder()), name="uploads")


@app.get("/api/health")
def health():
    return {"status": "ok"}
