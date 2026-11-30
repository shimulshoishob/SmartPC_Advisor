from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from . import models as m
from .config import settings
from .engines.scoring import DEFAULT_WEIGHTS


def aware(dt):
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def is_stale(dt) -> bool:
    return dt is None or aware(dt) < datetime.now(timezone.utc) - timedelta(days=settings.price_stale_days)


def latest_price(c: m.Component):
    ps = [p for p in c.prices if not p.outdated]
    return max(ps, key=lambda p: (aware(p.recorded_at), p.id)) if ps else None


def price_info(p: m.PriceRecord | None):
    if not p:
        return None
    return {"amount": float(p.amount), "currency": p.currency, "recorded_at": aware(p.recorded_at).isoformat(),
            "source": p.source.name, "source_url": p.source.url, "product_url": p.product_url,
            "availability": p.availability, "is_demo": p.is_demo, "stale": is_stale(p.recorded_at),
            "label": f"Price recorded on {aware(p.recorded_at).date().isoformat()}"
                     + (" (demo placeholder, not a retailer price)" if p.is_demo else "")}


def image_list(c: m.Component) -> list[dict]:
    return [{"id": i.id, "url": i.url} for i in c.images]


def component_dict(c: m.Component, with_price=True) -> dict:
    d = {"id": c.id, "category": c.category, "brand": c.brand, "model": c.model, "name": f"{c.brand} {c.model}",
         "specs": c.specs, "verified": c.verified, "active": c.active, "spec_url": c.spec_url, "image_url": c.image_url}
    if with_price:
        p = latest_price(c)
        d["price"] = Decimal(p.amount) if p else None
        d["price_recorded_at"] = aware(p.recorded_at).isoformat() if p else None
        d["price_source"] = p.source.name if p else None
        d["price_url"] = p.product_url if p else None
        d["is_demo"] = p.is_demo if p else False
        d["price_stale"] = is_stale(p.recorded_at) if p else None
    return d


def load_catalog(db: Session) -> list[dict]:
    comps = db.scalars(select(m.Component).where(m.Component.active.is_(True))
                       .options(selectinload(m.Component.prices).selectinload(m.PriceRecord.source))).all()
    out = []
    for c in comps:
        d = component_dict(c)
        d["bench"] = {}
        out.append(d)
    return sorted(out, key=lambda d: d["id"])


def active_weights(db: Session) -> tuple[dict, int | None]:
    w = db.scalar(select(m.ScoringWeight).where(m.ScoringWeight.active.is_(True)).order_by(m.ScoringWeight.version.desc()))
    if not w:
        return dict(DEFAULT_WEIGHTS), None
    return {"workload": w.workload, "value": w.value, "budget": w.budget, "upgrade": w.upgrade}, w.version


def rules_map(db: Session) -> dict:
    return {r.code: {"active": r.active, "severity": r.severity} for r in db.scalars(select(m.CompatibilityRule))}


def audit(db: Session, actor: str, action: str, entity: str, entity_id, detail: dict | None = None):
    db.add(m.AuditEvent(actor=actor, action=action, entity=entity, entity_id=str(entity_id), detail=detail or {}))
