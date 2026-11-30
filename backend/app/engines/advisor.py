"""Helpers for building by hand: which parts fit a partial selection, and what could be better.

Pure functions of the catalog snapshot, like the rest of engines/. Performance figures are the same
spec-based estimates used for scoring, not benchmarks."""
from decimal import Decimal

from . import compat, scoring

BALANCE_GAP = 35          # points between the processor and graphics indices before it is worth mentioning
SWAPPABLE = ("cpu", "gpu", "ram", "storage")


def _problems(build: dict, rules) -> dict:
    return {(f["code"], f["message"]): f for f in compat.check_build(build, rules)["findings"] if f["status"] in ("incompatible", "warning")}


def new_problems(selected: dict, category: str, candidate: dict, rules=None) -> list[dict]:
    """Conflicts and warnings that choosing `candidate` would add to the other selected parts."""
    others = {k: v for k, v in selected.items() if k != category}
    before = _problems(others, rules)
    found = [f for key, f in _problems({**others, category: candidate}, rules).items() if key not in before]
    if "gpu" not in others and category != "gpu":
        # parts are picked one at a time; a graphics card may still be added later
        found = [f for f in found if f["code"] != "display_output"]
    return found


def options(catalog: list[dict], selected: dict, category: str, rules=None) -> list[dict]:
    out = []
    for c in catalog:
        if c["category"] != category:
            continue
        problems = new_problems(selected, category, c, rules)
        status = ("incompatible" if any(p["status"] == "incompatible" for p in problems)
                  else "warning" if problems else "ok")
        out.append({"id": c["id"], "status": status, "reasons": [p["message"] for p in problems]})
    return out


def _total(build: dict) -> Decimal:
    return sum((c["price"] for c in build.values() if c.get("price") is not None), Decimal(0))


def balance(selected: dict, purpose: str, norms: dict) -> list[str]:
    """Plain-language notes when the processor and graphics card are far apart."""
    if purpose != "gaming" or "cpu" not in selected:
        return []
    if "gpu" not in selected:
        return ["No graphics card is selected. Games will be limited by integrated graphics."]
    _, single = scoring._cpu_idx(selected["cpu"], norms)
    graphics = scoring._gpu_idx(selected, norms)
    if graphics - single > BALANCE_GAP:
        return ["The processor is much weaker than the graphics card for gaming, so it may hold the card back."]
    if single - graphics > BALANCE_GAP:
        return ["The graphics card is much weaker than the processor for gaming. Spending more on graphics should help most."]
    return []


def advise(catalog: list[dict], selected: dict, purpose: str, budget: Decimal | None, rules=None, limit: int = 4) -> dict:
    norms = scoring.norms(catalog)
    notes = balance(selected, purpose, norms)
    if not all(k in selected for k in ("cpu", "ram", "storage")):
        return {"notes": notes, "suggestions": [], "needs": "Choose a processor, memory and storage to get swap suggestions."}
    req = {"primary": purpose, "resolution": "1080p"}
    base, _ = scoring.workload_score(selected, req, norms)
    total = _total(selected)
    upgrades, savings = [], []
    for category in SWAPPABLE:
        current = selected.get(category)
        if not current or current.get("price") is None:
            continue
        for candidate in catalog:
            if candidate["category"] != category or candidate["id"] == current["id"] or candidate.get("price") is None:
                continue
            if any(p["status"] == "incompatible" for p in new_problems(selected, category, candidate, rules)):
                continue
            score, _ = scoring.workload_score({**selected, category: candidate}, req, norms)
            extra = candidate["price"] - current["price"]
            gain = round(score - base, 1)
            item = {"category": category, "from_id": current["id"], "from_name": current["name"], "to_id": candidate["id"],
                    "to_name": candidate["name"], "price_change": float(extra), "score_change": gain}
            if extra < 0 and gain >= -1:
                savings.append({**item, "kind": "save"})
            elif budget is not None and gain >= 2 and total + extra <= budget:
                upgrades.append({**item, "kind": "upgrade"})
    # at most one idea of each kind per part: the best gain per Taka, and the largest saving
    upgrades.sort(key=lambda s: (-s["score_change"] / max(s["price_change"], 1), -s["score_change"], s["to_id"]))
    savings.sort(key=lambda s: (s["price_change"], -s["score_change"], s["to_id"]))
    picked, seen = [], set()
    for s in upgrades + savings:
        if (s["kind"], s["category"]) not in seen:
            seen.add((s["kind"], s["category"]))
            picked.append(s)
    kinds = [[s for s in picked if s["kind"] == k][:limit] for k in ("upgrade", "save")]
    return {"notes": notes, "suggestions": kinds[0] + kinds[1], "needs": None, "workload_score": base}
