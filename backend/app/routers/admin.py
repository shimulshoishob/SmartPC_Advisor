from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from .. import images, models as m, services as svc
from ..config import settings
from ..db import get_db
from ..schemas import (BenchmarkIn, ComponentIn, ComponentPatch, LoginIn, PriceIn, RuleIn, RulePatch, SourceIn, WeightsIn)
from ..security import current_admin, make_token, verify_password
from ..specs import CATEGORIES, validate_specs

auth = APIRouter(prefix="/api/auth")
router = APIRouter(prefix="/api/admin", dependencies=[Depends(current_admin)])


@auth.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(m.User).where(m.User.email == body.email))
    if not u or not verify_password(body.password, u.password_hash):
        raise HTTPException(401, "Invalid credentials")  # same message for unknown user / bad password
    return {"access_token": make_token(u), "token_type": "bearer", "role": u.role}


def _specs(cat, specs):
    try:
        return validate_specs(cat, specs)
    except (ValidationError, ValueError) as e:
        raise HTTPException(422, f"Invalid specs: {e}")


@router.post("/components", status_code=201)
def add_component(body: ComponentIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    if body.category not in CATEGORIES:
        raise HTTPException(422, "unknown category")
    c = m.Component(category=body.category, brand=body.brand, model=body.model, specs=_specs(body.category, body.specs),
                    spec_source_id=body.spec_source_id, spec_url=body.spec_url, image_url=body.image_url,
                    spec_collected_at=datetime.now(timezone.utc), verified=False)  # new records start unverified
    db.add(c)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Component already exists")
    svc.audit(db, admin.email, "create", "component", c.id, {"name": f"{c.brand} {c.model}"})
    db.commit()
    return {"id": c.id}


@router.patch("/components/{cid}")
def patch_component(cid: int, body: ComponentPatch, db: Session = Depends(get_db), admin=Depends(current_admin)):
    c = db.get(m.Component, cid)
    if not c:
        raise HTTPException(404, "Component not found")
    data = body.model_dump(exclude_unset=True)
    if "specs" in data:
        data["specs"] = _specs(c.category, data["specs"])
        c.verified = False  # spec edits must be re-verified
    if data.get("verified"):
        if not (c.spec_source_id or data.get("spec_source_id")):
            raise HTTPException(422, "A component needs a data source before it can be verified")
        if not c.specs:
            raise HTTPException(422, "Cannot verify a component with no specifications")
    for k, v in data.items():
        setattr(c, k, v)
    svc.audit(db, admin.email, "update", "component", c.id, {"fields": sorted(data)})
    db.commit()
    return {"ok": True}


async def image_body(request: Request) -> bytes:
    """The raw request body is the image file. Stop reading as soon as it is too large."""
    data = bytearray()
    async for chunk in request.stream():
        data += chunk
        if len(data) > images.MAX_BYTES:
            raise HTTPException(413, f"Image is larger than {images.MAX_BYTES // (1024 * 1024)} MB")
    return bytes(data)


@router.post("/components/{cid}/images", status_code=201)
def add_image(cid: int, data: bytes = Depends(image_body), db: Session = Depends(get_db), admin=Depends(current_admin)):
    c = db.get(m.Component, cid)
    if not c:
        raise HTTPException(404, "Component not found")
    ext = images.detect_extension(data)
    if not ext:
        raise HTTPException(415, "Only JPEG, PNG or WebP images are accepted")
    if len(c.images) >= images.MAX_PER_COMPONENT:
        raise HTTPException(409, f"A component can have at most {images.MAX_PER_COMPONENT} images")
    position = max((i.position for i in c.images), default=-1) + 1
    img = m.ComponentImage(component_id=cid, url=images.save(data, ext), position=position, created_by=admin.email)
    try:
        db.add(img)
        db.flush()
        svc.audit(db, admin.email, "create", "component_image", img.id, {"component_id": cid})
        db.commit()
    except Exception:
        images.delete(img.url)  # do not leave an orphaned file behind
        raise
    return {"id": img.id, "url": img.url}


@router.post("/images/{iid}/primary")
def make_primary_image(iid: int, db: Session = Depends(get_db), admin=Depends(current_admin)):
    img = db.get(m.ComponentImage, iid)
    if not img:
        raise HTTPException(404, "Image not found")
    first = db.scalar(select(func.min(m.ComponentImage.position)).where(m.ComponentImage.component_id == img.component_id))
    img.position = first - 1
    svc.audit(db, admin.email, "set_primary", "component_image", iid, {"component_id": img.component_id})
    db.commit()
    return {"ok": True}


@router.delete("/images/{iid}")
def delete_image(iid: int, db: Session = Depends(get_db), admin=Depends(current_admin)):
    img = db.get(m.ComponentImage, iid)
    if not img:
        raise HTTPException(404, "Image not found")
    url, cid = img.url, img.component_id
    db.delete(img)
    svc.audit(db, admin.email, "delete", "component_image", iid, {"component_id": cid})
    db.commit()
    images.delete(url)
    return {"ok": True}


@router.post("/sources", status_code=201)
def add_source(body: SourceIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    s = m.DataSource(name=body.name, url=body.url, kind=body.kind, recorded_by=admin.email)
    db.add(s)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Source exists")
    svc.audit(db, admin.email, "create", "data_source", s.id)
    db.commit()
    return {"id": s.id}


@router.post("/price-records", status_code=201)
def add_price(body: PriceIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    if not db.get(m.Component, body.component_id) or not db.get(m.DataSource, body.source_id):
        raise HTTPException(404, "Component or source not found")
    when = datetime.now(timezone.utc)
    if body.recorded_at:
        try:
            when = datetime.fromisoformat(body.recorded_at).replace(tzinfo=timezone.utc)
        except ValueError:
            raise HTTPException(422, "recorded_at must be ISO format")
        if when > datetime.now(timezone.utc) + timedelta(minutes=5):
            raise HTTPException(422, "recorded_at cannot be in the future")
    p = m.PriceRecord(component_id=body.component_id, amount=body.amount, source_id=body.source_id, product_url=body.product_url,
                      recorded_at=when, availability=body.availability, created_by=admin.email)
    db.add(p)
    db.flush()
    svc.audit(db, admin.email, "create", "price_record", p.id, {"component_id": body.component_id, "amount": str(body.amount)})
    db.commit()
    return {"id": p.id}


@router.post("/price-records/{pid}/outdated")
def mark_outdated(pid: int, db: Session = Depends(get_db), admin=Depends(current_admin)):
    p = db.get(m.PriceRecord, pid)
    if not p:
        raise HTTPException(404, "Price record not found")
    p.outdated = True
    svc.audit(db, admin.email, "mark_outdated", "price_record", pid)
    db.commit()
    return {"ok": True}


@router.post("/benchmarks", status_code=201)
def add_benchmark(body: BenchmarkIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    b = m.BenchmarkRecord(**body.model_dump())
    db.add(b)
    db.flush()
    svc.audit(db, admin.email, "create", "benchmark", b.id)
    db.commit()
    return {"id": b.id}


@router.get("/compatibility-rules")
def list_rules(db: Session = Depends(get_db)):
    return [{"id": r.id, "code": r.code, "name": r.name, "explanation": r.explanation, "severity": r.severity, "active": r.active,
             "source_ref": r.source_ref} for r in db.scalars(select(m.CompatibilityRule).order_by(m.CompatibilityRule.id))]


@router.post("/compatibility-rules", status_code=201)
def add_rule(body: RuleIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    from ..engines.compat import CHECKS
    known = set(CHECKS) | {"cooler_socket", "cooler_height", "cooler_radiator", "cooler_thermal", "psu_form"}
    if body.code not in known:
        raise HTTPException(422, "Rule code must map to an implemented check: " + ", ".join(sorted(known)))
    r = m.CompatibilityRule(**body.model_dump())
    db.add(r)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Rule code exists")
    svc.audit(db, admin.email, "create", "compatibility_rule", r.id)
    db.commit()
    return {"id": r.id}


@router.patch("/compatibility-rules/{rid}")
def patch_rule(rid: int, body: RulePatch, db: Session = Depends(get_db), admin=Depends(current_admin)):
    r = db.get(m.CompatibilityRule, rid)
    if not r:
        raise HTTPException(404, "Rule not found")
    data = body.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(r, k, v)
    svc.audit(db, admin.email, "update", "compatibility_rule", rid, data)
    db.commit()
    return {"ok": True}


@router.patch("/scoring-weights")
def set_weights(body: WeightsIn, db: Session = Depends(get_db), admin=Depends(current_admin)):
    last = db.scalar(select(func.max(m.ScoringWeight.version))) or 0
    for w in db.scalars(select(m.ScoringWeight).where(m.ScoringWeight.active.is_(True))):
        w.active = False
    nw = m.ScoringWeight(version=last + 1, created_by=admin.email, **body.model_dump())
    db.add(nw)
    svc.audit(db, admin.email, "update", "scoring_weights", last + 1, body.model_dump())
    db.commit()
    return {"version": nw.version, **body.model_dump()}


@router.get("/audit-events")
def audit_events(limit: int = 100, db: Session = Depends(get_db)):
    rows = db.scalars(select(m.AuditEvent).order_by(m.AuditEvent.id.desc()).limit(min(limit, 500)))
    return [{"id": a.id, "actor": a.actor, "action": a.action, "entity": a.entity, "entity_id": a.entity_id, "detail": a.detail,
             "created_at": svc.aware(a.created_at).isoformat()} for a in rows]


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    comps = db.scalars(select(m.Component).options(selectinload(m.Component.prices))).all()
    by_cat = {}
    stale, missing, unsourced, unverified = [], [], [], []
    for c in comps:
        by_cat[c.category] = by_cat.get(c.category, 0) + 1
        p = svc.latest_price(c)
        name = f"{c.brand} {c.model}"
        if not p:
            stale.append({"id": c.id, "name": name, "issue": "no price recorded"})
        elif svc.is_stale(p.recorded_at):
            stale.append({"id": c.id, "name": name, "issue": f"price older than {settings.price_stale_days} days"})
        if not c.specs or any(v is None for v in c.specs.values()):
            missing.append({"id": c.id, "name": name, "issue": "no specifications"})
        else:
            from ..specs import SPEC_MODELS
            absent = [f for f in SPEC_MODELS[c.category].model_fields if f not in c.specs]
            if absent:
                missing.append({"id": c.id, "name": name, "issue": "missing: " + ", ".join(absent)})
        if not c.spec_source_id:
            unsourced.append({"id": c.id, "name": name, "issue": "no data source"})
        if not c.verified:
            unverified.append({"id": c.id, "name": name, "issue": "not verified: excluded from recommendations in production"})
    return {"total_components": len(comps), "by_category": by_cat, "inactive": sum(1 for c in comps if not c.active),
            "price_records": db.scalar(select(func.count()).select_from(m.PriceRecord)),
            "recommendations_generated": db.scalar(select(func.count()).select_from(m.Build)),
            "data_quality": {"stale_or_missing_prices": stale, "incomplete_specs": missing, "missing_sources": unsourced, "unverified": unverified},
            "recent_audit": [{"actor": a.actor, "action": a.action, "entity": a.entity, "at": svc.aware(a.created_at).isoformat()}
                             for a in db.scalars(select(m.AuditEvent).order_by(m.AuditEvent.id.desc()).limit(8))]}
