import hashlib
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .. import models as m, services as svc
from ..config import FORMULA_VERSION, settings
from ..db import get_db
from ..engines import advisor, compat, recommender, scoring
from ..engines.power import estimate_power
from ..pdf import build_pdf
from ..schemas import AdviceIn, CompareIn, CompatIn, OptionsIn, Requirement, SwapIn
from ..specs import CATEGORIES, SPEC_MODELS

router = APIRouter(prefix="/api")

FILTERS = {  # category -> spec filters surfaced in the UI
    "cpu": ["socket", "cores"], "gpu": ["vram_gb", "memory_type"], "motherboard": ["socket", "form_factor", "ram_type"],
    "ram": ["ddr", "capacity_gb"], "storage": ["interface", "capacity_gb"], "psu": ["watts", "efficiency"],
    "case": [], "cooler": ["type"],
}


def _public(c: dict) -> dict:
    d = {k: v for k, v in c.items() if k not in ("bench",)}
    if d.get("price") is not None:
        d["price"] = float(d["price"])
    return d


@router.get("/meta")
def meta(db: Session = Depends(get_db)):
    return {"currency": "BDT", "demo_mode": settings.demo_mode, "allow_unverified": settings.allow_unverified,
            "formula_version": FORMULA_VERSION, "price_stale_days": settings.price_stale_days,
            "banner": ("DEMO CATALOG: specifications are unreviewed drafts and prices are placeholders, not retailer prices."
                       if settings.demo_mode else None)}


@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    counts = dict(db.execute(select(m.Component.category, func.count()).where(m.Component.active.is_(True)).group_by(m.Component.category)).all())
    return [{"id": c, "count": counts.get(c, 0), "spec_fields": list(SPEC_MODELS[c].model_fields), "filters": FILTERS[c]} for c in CATEGORIES]


@router.get("/components")
def list_components(category: str | None = None, q: str | None = None, brand: str | None = None,
                    min_price: float | None = None, max_price: float | None = None,
                    sort: str = Query("name", pattern="^(name|price_asc|price_desc)$"),
                    page: int = Query(1, ge=1), page_size: int = Query(24, ge=1, le=100),
                    limit: int | None = Query(None, ge=1, le=100), offset: int | None = Query(None, ge=0),
                    db: Session = Depends(get_db)):
    if category and category not in CATEGORIES:
        raise HTTPException(422, "unknown category")
    stmt = select(m.Component).where(m.Component.active.is_(True)).options(selectinload(m.Component.prices).selectinload(m.PriceRecord.source),
                                                                          selectinload(m.Component.images))
    if category:
        stmt = stmt.where(m.Component.category == category)
    if brand:
        stmt = stmt.where(m.Component.brand == brand)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(func.lower(m.Component.brand + " " + m.Component.model).like(like))
    items = []
    for c in db.scalars(stmt):
        d = svc.component_dict(c)
        p = d["price"]
        if (min_price is not None and (p is None or p < Decimal(str(min_price)))) or (max_price is not None and (p is None or p > Decimal(str(max_price)))):
            continue
        d["images"] = svc.image_list(c)
        items.append(d)
    key = {"name": lambda d: d["name"].lower(), "price_asc": lambda d: (d["price"] is None, d["price"] or 0),
           "price_desc": lambda d: (d["price"] is None, -(d["price"] or 0))}[sort]
    items.sort(key=key)
    total = len(items)
    size = limit or page_size
    start = offset if offset is not None else (page - 1) * size
    page_items = [_public(d) for d in items[start: start + size]]
    return {"total": total, "total_count": total, "page": start // size + 1, "page_size": size, "limit": size, "offset": start,
            "items": page_items,
            "brands": sorted({d["brand"] for d in items})}


@router.get("/components/{cid}")
def get_component(cid: int, db: Session = Depends(get_db)):
    c = db.scalar(select(m.Component).where(m.Component.id == cid).options(
        selectinload(m.Component.prices).selectinload(m.PriceRecord.source),
        selectinload(m.Component.benchmarks).selectinload(m.BenchmarkRecord.source), selectinload(m.Component.spec_source)))
    if not c or not c.active:
        raise HTTPException(404, "Component not found")
    d = _public(svc.component_dict(c))
    d["price_info"] = svc.price_info(svc.latest_price(c))
    d["images"] = svc.image_list(c)
    refs = []
    if c.spec_source:
        refs.append({"type": "specifications", "name": c.spec_source.name, "url": c.spec_url or c.spec_source.url,
                     "collected_at": c.spec_collected_at.isoformat() if c.spec_collected_at else None,
                     "verification": c.spec_source.verification_status,
                     "note": None if c.spec_url else "Manufacturer home page only; no product-specific page recorded."})
    for p in c.prices:
        refs.append({"type": "price", "name": p.source.name, "url": p.product_url or p.source.url,
                     "collected_at": svc.aware(p.recorded_at).isoformat(), "amount": float(p.amount), "is_demo": p.is_demo})
    d["references"] = refs
    d["benchmarks"] = [{"benchmark": b.benchmark, "version": b.version, "value": b.value, "unit": b.unit, "methodology": b.methodology,
                        "source": b.source.name, "source_url": b.source.url, "recorded_at": svc.aware(b.recorded_at).isoformat()} for b in c.benchmarks]
    return d


@router.get("/components/{cid}/prices")
def price_history(cid: int, db: Session = Depends(get_db)):
    c = db.get(m.Component, cid)
    if not c:
        raise HTTPException(404, "Component not found")
    rows = db.scalars(select(m.PriceRecord).where(m.PriceRecord.component_id == cid).order_by(m.PriceRecord.recorded_at)
                      .options(selectinload(m.PriceRecord.source))).all()
    return {"component_id": cid, "sufficient_history": len(rows) >= 2,
            "records": [{"amount": float(r.amount), "recorded_at": svc.aware(r.recorded_at).isoformat(), "source": r.source.name,
                         "product_url": r.product_url, "outdated": r.outdated, "is_demo": r.is_demo} for r in rows]}


@router.get("/benchmarks")
def benchmarks(component_id: int | None = None, db: Session = Depends(get_db)):
    stmt = select(m.BenchmarkRecord).options(selectinload(m.BenchmarkRecord.source))
    if component_id:
        stmt = stmt.where(m.BenchmarkRecord.component_id == component_id)
    return [{"component_id": b.component_id, "benchmark": b.benchmark, "version": b.version, "value": b.value, "unit": b.unit,
             "methodology": b.methodology, "source": b.source.name, "source_url": b.source.url} for b in db.scalars(stmt)]


@router.get("/data-sources")
def data_sources(db: Session = Depends(get_db)):
    return [{"id": s.id, "name": s.name, "url": s.url, "kind": s.kind, "verification_status": s.verification_status,
             "last_verified_at": s.last_verified_at} for s in db.scalars(select(m.DataSource).order_by(m.DataSource.name))]


def _build_out(b: m.Build) -> dict:
    s = dict(b.snapshot)
    return {"id": b.id, "name": b.name, "created_at": svc.aware(b.created_at).isoformat(), "formula_version": b.formula_version,
            "weights_version": b.weights_version, "requirement": b.requirement, **s}


def _persist(db, snap, req, name, wv) -> m.Build:
    b = m.Build(name=name, label=snap.get("label"), requirement=req, total_price=Decimal(str(snap["total_price"])),
                formula_version=FORMULA_VERSION, weights_version=wv, snapshot=snap)
    for cat, c in snap["components"].items():
        b.items.append(m.BuildComponent(component_id=c["id"], category=cat, price_at_build=Decimal(str(c["price"]))))
    db.add(b)
    return b


_minimums: dict[str, float | None] = {}


def _cheapest_total(workload: str, cat: list, weights: dict, rules: dict) -> float | None:
    """Searching every combination is slow, so the answer is remembered. The key covers every input,
    so any change to parts, prices, rules or weights is picked up on the next request."""
    key = hashlib.sha256(repr((workload, cat, weights, rules, settings.allow_unverified)).encode()).hexdigest()
    if key not in _minimums:
        req = {"budget": 10_000_000, "primary": workload, "resolution": "1080p", "preferences": {}}
        cheap = recommender.cheapest_valid(cat, req, weights, rules, settings.allow_unverified)
        if len(_minimums) >= 64:
            _minimums.clear()
        _minimums[key] = float(cheap["total"]) if cheap else None
    return _minimums[key]


@router.get("/recommendations/minimum-budget")
def minimum_budget(workload: str = "general", db: Session = Depends(get_db)):
    from ..schemas import Workload  # noqa
    cat = svc.load_catalog(db)
    weights, _ = svc.active_weights(db)
    minimum = _cheapest_total(workload, cat, weights, svc.rules_map(db))
    return {"workload": workload, "minimum_budget": minimum}


@router.post("/recommendations")
def recommend(req: Requirement, db: Session = Depends(get_db)):
    r = req.model_dump(mode="json")
    r["budget"] = float(req.budget)
    cat = svc.load_catalog(db)
    weights, wv = svc.active_weights(db)
    res = recommender.recommend(cat, r, weights, svc.rules_map(db), settings.allow_unverified)
    builds = []
    for i, snap in enumerate(res["builds"]):
        b = _persist(db, snap, r, f"{snap['label']} – {r['primary'].title()} build", wv)
        db.flush()
        builds.append(_build_out(b))
    db.commit()
    return {"requirement": r, "builds": builds, "diagnosis": res["diagnosis"], "weights": weights, "weights_version": wv,
            "formula_version": FORMULA_VERSION, "demo_mode": settings.demo_mode,
            "note": None if len(builds) == 3 or not builds else f"Only {len(builds)} distinct valid build(s) exist for these inputs."}


@router.post("/compatibility/check")
def compat_check(body: CompatIn, db: Session = Depends(get_db)):
    build = {}
    for cid in body.component_ids:
        c = db.get(m.Component, cid)
        if not c:
            raise HTTPException(404, f"Component {cid} not found")
        if c.category in build:
            raise HTTPException(422, f"Two {c.category} components supplied")
        build[c.category] = {"id": c.id, "specs": c.specs}
    return {"compatibility": compat.check_build(build, svc.rules_map(db)), "power": estimate_power(build)}


def _usable_catalog(db: Session) -> list[dict]:
    return [c for c in svc.load_catalog(db) if c["verified"] or settings.allow_unverified]


def _selection(catalog: list[dict], ids: list[int]) -> dict:
    by_id = {c["id"]: c for c in catalog}
    chosen: dict[str, dict] = {}
    for cid in ids:
        c = by_id.get(cid)
        if not c:
            raise HTTPException(404, f"Component {cid} not found")
        if c["category"] in chosen:
            raise HTTPException(422, f"Two {c['category']} components supplied")
        chosen[c["category"]] = c
    return chosen


@router.post("/builder/options")
def builder_options(body: OptionsIn, db: Session = Depends(get_db)):
    """For one slot: which parts fit the rest of the selection, and why the others do not."""
    if body.category not in CATEGORIES:
        raise HTTPException(422, "unknown category")
    catalog = _usable_catalog(db)
    return advisor.options(catalog, _selection(catalog, body.component_ids), body.category, svc.rules_map(db))


@router.post("/builder/advice")
def builder_advice(body: AdviceIn, db: Session = Depends(get_db)):
    catalog = _usable_catalog(db)
    return advisor.advise(catalog, _selection(catalog, body.component_ids), body.purpose, body.budget, svc.rules_map(db))


@router.post("/builds")
def create_build(body: dict, db: Session = Depends(get_db)):
    raise HTTPException(405, "Builds are created by /api/recommendations or /api/builds/{id}/swap; snapshots are immutable.")


@router.get("/builds/{bid}")
def get_build(bid: str, db: Session = Depends(get_db)):
    b = db.get(m.Build, bid)
    if not b:
        raise HTTPException(404, "Build not found")
    return _build_out(b)


@router.get("/builds/{bid}/pdf")
def build_report(bid: str, db: Session = Depends(get_db)):
    b = db.get(m.Build, bid)
    if not b:
        raise HTTPException(404, "Build not found")
    return Response(build_pdf(b), media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="smartpc-build-{bid[:8]}.pdf"'})


@router.post("/builds/{bid}/swap")
def swap(bid: str, body: SwapIn, db: Session = Depends(get_db)):
    b = db.get(m.Build, bid)
    if not b:
        raise HTTPException(404, "Build not found")
    new = db.scalar(select(m.Component).where(m.Component.id == body.component_id, m.Component.active.is_(True))
                    .options(selectinload(m.Component.prices).selectinload(m.PriceRecord.source)))
    if not new or new.category != body.category:
        raise HTTPException(422, "Component not found or wrong category")
    if not (new.verified or settings.allow_unverified):
        raise HTTPException(422, "Component has not been verified by an administrator")
    nd = svc.component_dict(new)
    if nd["price"] is None:
        raise HTTPException(422, "Component has no recorded price")
    snap, req = b.snapshot, b.requirement
    comps = {}
    for cat, c in snap["components"].items():
        comps[cat] = {**c, "price": Decimal(str(c["price"]))}
    comps[body.category] = nd
    weights, _ = svc.active_weights(db)
    if b.weights_version:  # keep the formula the build was created with
        w = db.scalar(select(m.ScoringWeight).where(m.ScoringWeight.version == b.weights_version))
        if w:
            weights = {"workload": w.workload, "value": w.value, "budget": w.budget, "upgrade": w.upgrade}
    ev = recommender.evaluate_snapshot(comps, req, svc.load_catalog(db), weights, svc.rules_map(db))
    old = snap["scores"]
    ratio_old = old["workload"] / (snap["total_price"] / 1e5)
    ev["V"] = round(min(100.0, old["value"] * (ev["W"] / (float(ev["total"]) / 1e5)) / ratio_old), 2) if ratio_old else 0.0
    ev["S"] = scoring.combine(ev["W"], ev["V"], ev["B"], ev["U"], weights)
    ev["label"] = None
    new_snap = recommender.finalize(ev, req)
    over = float(ev["total"]) > req["budget"]
    new_snap["over_budget"] = over
    new_snap["swapped_from"] = bid
    nb = _persist(db, new_snap, req, f"{b.name} (customised)", b.weights_version)
    db.commit()
    diff = {"total_price": new_snap["total_price"] - snap["total_price"],
            "power_w": new_snap["power"]["estimated_peak_w"] - snap["power"]["estimated_peak_w"],
            "scores": {k: round(new_snap["scores"][k] - old[k], 2) for k in old},
            "compatibility": {"before": snap["compatibility"]["status"], "after": new_snap["compatibility"]["status"]}}
    return {"original_id": bid, "build": _build_out(nb), "diff": diff, "over_budget": over,
            "warning": "This replacement exceeds your budget." if over else None}


@router.get("/components/{cid}/alternatives")
def alternatives(cid: int, db: Session = Depends(get_db)):
    c = db.get(m.Component, cid)
    if not c:
        raise HTTPException(404, "Component not found")
    return [_public(d) for d in svc.load_catalog(db) if d["category"] == c.category and d["price"] is not None and d["id"] != cid]


@router.post("/builds/compare")
def compare(body: CompareIn, db: Session = Depends(get_db)):
    builds = []
    for i in body.build_ids:
        b = db.get(m.Build, i)
        if not b:
            raise HTTPException(404, f"Build {i} not found")
        builds.append(_build_out(b))
    best = {}
    for metric in ("workload", "value", "budget", "upgrade", "overall"):
        best[metric] = max(builds, key=lambda b: b["scores"][metric])["id"]
    best["lowest_price"] = min(builds, key=lambda b: b["total_price"])["id"]
    best["lowest_power"] = min(builds, key=lambda b: b["power"]["estimated_peak_w"])["id"]
    return {"builds": builds, "best": best}
