from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import models as m
from .config import settings
from .engines.compat import DEFAULT_RULES
from .seed_data import CATALOG, SOURCES
from .specs import validate_specs


def seed_reference(db: Session):
    """Always safe: compatibility rules, default weights, manufacturer source records."""
    for code, name, expl, sev in DEFAULT_RULES:
        if not db.scalar(select(m.CompatibilityRule).where(m.CompatibilityRule.code == code)):
            db.add(m.CompatibilityRule(code=code, name=name, explanation=expl, severity=sev))
    if not db.scalar(select(m.ScoringWeight)):
        db.add(m.ScoringWeight(version=1, created_by="system"))
    db.commit()


def update_demo_boards(db: Session) -> int:
    """Demo AM5 boards seeded before Ryzen 9000 parts existed would wrongly reject them.
    Only a board whose specs are still exactly the old demo specs is changed (and, like any
    spec edit, it needs verifying again)."""
    changed = 0
    for cat, brand, model, specs, _ in CATALOG:
        if cat != "motherboard" or specs.get("bios_update_cpu_series") != ["Ryzen 9000"]:
            continue
        old = {k: v for k, v in validate_specs(cat, specs).items() if k != "bios_update_cpu_series"}
        old["supported_cpu_series"] = ["Ryzen 7000"]
        c = db.scalar(select(m.Component).where(m.Component.category == cat, m.Component.brand == brand, m.Component.model == model))
        if c and c.specs == old:
            c.specs = validate_specs(cat, specs)
            c.verified = False
            db.add(m.AuditEvent(actor="seed-demo", action="update", entity="component", entity_id=str(c.id),
                                detail={"fields": ["specs"], "reason": "Ryzen 9000 support"}))
            changed += 1
    return changed


def seed_demo(db: Session) -> int:
    """DEV ONLY demo catalog: unreviewed specs + placeholder prices. Refuses outside DEMO_MODE."""
    if not settings.demo_mode:
        raise RuntimeError("seed_demo requires DEMO_MODE=true")
    now = datetime.now(timezone.utc)
    srcs = {}
    for name, url in SOURCES.items():
        s = db.scalar(select(m.DataSource).where(m.DataSource.name == name, m.DataSource.kind == "manufacturer"))
        if not s:
            s = m.DataSource(name=name, url=url, kind="manufacturer", verification_status="unverified", recorded_by="seed-demo")
            db.add(s)
        srcs[name] = s
    demo = db.scalar(select(m.DataSource).where(m.DataSource.kind == "demo"))
    if not demo:
        demo = m.DataSource(name="SmartPC demo placeholder (NOT a retailer price)", kind="demo", url=None, recorded_by="seed-demo")
        db.add(demo)
    db.flush()
    added = 0
    for cat, brand, model, specs, price in CATALOG:
        if db.scalar(select(m.Component).where(m.Component.category == cat, m.Component.brand == brand, m.Component.model == model)):
            continue
        c = m.Component(category=cat, brand=brand, model=model, specs=validate_specs(cat, specs), verified=False,
                        spec_source_id=srcs[brand].id, spec_collected_at=now)
        db.add(c)
        db.flush()
        db.add(m.PriceRecord(component_id=c.id, amount=Decimal(price), source_id=demo.id, recorded_at=now, is_demo=True,
                             created_by="seed-demo"))
        added += 1
    update_demo_boards(db)
    db.commit()
    return added
