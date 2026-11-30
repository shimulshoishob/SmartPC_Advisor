"""RecommendationEngine: deterministic, rule-based. See README for the pipeline.

Pure function of (catalog snapshot, requirement, rules, weights) — no DB access, no randomness.
"""
from decimal import Decimal
from itertools import product

from . import compat, scoring
from .explain import explain_component, build_summary
from .power import estimate_power

ALLOC = {  # fraction of budget a category typically gets; used only to prune candidates
    "gaming":      dict(cpu=.17, gpu=.38, motherboard=.10, ram=.08, storage=.07, psu=.07, case=.06, cooler=.03),
    "programming": dict(cpu=.27, gpu=.10, motherboard=.13, ram=.14, storage=.11, psu=.07, case=.07, cooler=.04),
    "editing":     dict(cpu=.24, gpu=.22, motherboard=.11, ram=.13, storage=.11, psu=.07, case=.06, cooler=.04),
    "office":      dict(cpu=.24, gpu=.05, motherboard=.14, ram=.14, storage=.15, psu=.08, case=.10, cooler=.03),
    "general":     dict(cpu=.22, gpu=.15, motherboard=.13, ram=.12, storage=.12, psu=.08, case=.08, cooler=.04),
}
TOPK = {"cpu": 6, "gpu": 5, "motherboard": 5, "ram": 4, "storage": 3, "case": 3}
# parts only combine within a platform; the search for the cheapest build considers the cheapest of each group
PLATFORM = {"cpu": ("socket", "igpu"), "motherboard": ("socket", "ram_type"), "ram": ("ddr",)}
STATUS_RANK = {"compatible": 0, "warning": 1, "unknown": 2}
MIN_BUDGET_NOTE = "Minimum supported budget is the price of the cheapest valid build in the catalog."


def _pref_ok(c, req):
    p, cat, s = req.get("preferences") or {}, c["category"], c["specs"]
    if cat == "cpu" and p.get("cpu_brand") in ("intel", "amd") and c["brand"].lower() != p["cpu_brand"]:
        return False
    if cat == "gpu" and p.get("gpu_brand") in ("nvidia", "amd") and c["brand"].lower() != p["gpu_brand"]:
        return False
    if cat == "motherboard":
        if p.get("wifi") and s.get("wifi") is not True:
            return False
        if p.get("case_size") == "compact" and s.get("form_factor") not in ("Micro-ATX", "Mini-ITX"):
            return False
    if cat == "case" and p.get("case_size") == "compact" and "Micro-ATX" not in (s.get("supported_forms") or []) \
            and "Mini-ITX" not in (s.get("supported_forms") or []):
        return False
    if p.get("rgb") is False and s.get("rgb") is True:
        return False
    return True


def _cheapest(items):
    return min(items, key=lambda c: (c["price"], c["id"]))


def _pick_psu(psus, partial):
    """Cheapest PSU that covers recommended wattage, connectors and case form."""
    est = estimate_power(partial)
    if est["incomplete"]:
        return None, est
    for p in sorted(psus, key=lambda c: (c["price"], c["id"])):
        w = p["specs"].get("watts")
        if w is None or w < est["recommended_psu_w"]:
            continue
        t = dict(partial, psu=p)
        c = compat.chk_psu_connectors(t)
        if c and c.status == "incompatible":
            continue
        f = compat.chk_psu_form(t)
        if f and f.status == "incompatible":
            continue
        return p, est
    return None, est


def _pick_cooler(coolers, partial):
    cpu = partial["cpu"]["specs"]
    if cpu.get("stock_cooler") and (cpu.get("tdp_w") or 0) < 105:
        return "stock", None
    for k in sorted(coolers, key=lambda c: (c["price"], c["id"])):
        t = dict(partial, cooler=k)
        res = compat.chk_cooler(t) or []
        if any(f.status == "incompatible" for f in res):
            continue
        return k, None
    return None, "no suitable cooler"


def _evaluate(build, req, budget, n, weights, rules, thresholds=None):
    comps = {c: v for c, v in build.items() if v}
    power = estimate_power(comps)
    check = compat.check_build(comps, rules)
    total = sum((v["price"] for v in comps.values()), Decimal(0))
    W, parts = scoring.workload_score(comps, req, n)
    U, unotes = scoring.upgrade_score(comps, power)
    B = scoring.budget_score(total, budget)
    return {"components": comps, "total": total, "power": power, "compat": check,
            "W": W, "parts": parts, "U": U, "unotes": unotes, "B": B}


def candidates(catalog, req, budget, platforms=False):
    alloc = ALLOC[req["primary"]]
    by = {c: [] for c in compat_categories()}
    for c in catalog:
        if c.get("price") is not None and _pref_ok(c, req):
            by[c["category"]].append(c)
    out = {}
    n = scoring.norms(catalog)
    for cat, items in by.items():
        if not items:
            out[cat] = []
            continue
        cap = max(float(budget) * alloc[cat] * 1.9, float(min(i["price"] for i in items)))
        by_platform = {}
        if platforms and cat in PLATFORM:
            for i in sorted(items, key=lambda i: (i["price"], i["id"])):
                by_platform.setdefault(tuple(i["specs"].get(k) for k in PLATFORM[cat]), i)
        items = [i for i in items if float(i["price"]) <= cap]
        if cat in ("cpu", "gpu", "ram", "storage"):
            items.sort(key=lambda i: (-_rank_key(cat, i, n, req), i["price"], i["id"]))
        else:
            items.sort(key=lambda i: (i["price"], i["id"]))
        if cat in TOPK:
            cheapest = sorted(items, key=lambda i: (i["price"], i["id"]))[:2]  # always keep low-cost options (budget diagnosis)
            keep = items[:TOPK[cat]]
            keep += [c for c in cheapest if c not in keep]
            keep += [c for c in by_platform.values() if c not in keep]
            items = keep
        out[cat] = items
    return out


def compat_categories():
    return ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooler"]


def _rank_key(cat, c, n, req):
    s = c["specs"]
    if cat == "cpu":
        mt = scoring._mt(s)
        return mt / n["mt"] + (s.get("boost_ghz") or 0) / n["st"]
    if cat == "gpu":
        return (s.get("fp32_tflops") or 0) / n["tflops"]
    return (s.get("capacity_gb") or 0)


def generate(catalog, req, weights, rules=None, allow_unverified=False, platforms=False):
    """Return (all valid evaluated builds, diagnostics)."""
    budget = Decimal(str(req["budget"]))
    cat = [c for c in catalog if allow_unverified or c.get("verified")]
    n = scoring.norms(cat)
    cand = candidates(cat, req, budget, platforms)
    psus, coolers = [c for c in cat if c["category"] == "psu" and c.get("price") is not None], \
                    [c for c in cat if c["category"] == "cooler" and c.get("price") is not None]
    prefs = req.get("preferences") or {}
    gpu_opts = list(cand["gpu"]) + [None]
    results, seen = [], set()
    min_case = min((c["price"] for c in cand["case"]), default=Decimal(0))
    for cpu, mb, ram in product(cand["cpu"], cand["motherboard"], cand["ram"]):
        if cpu["specs"].get("socket") != mb["specs"].get("socket"):
            continue
        base = cpu["price"] + mb["price"] + ram["price"]
        if base + min_case > budget:
            continue
        for gpu in gpu_opts:
            if gpu is None and not cpu["specs"].get("igpu"):
                continue
            if gpu is None and req["primary"] in ("gaming", "editing"):
                continue
            for st, case in product(cand["storage"], cand["case"]):
                subtotal = base + st["price"] + case["price"] + (gpu["price"] if gpu else 0)
                if subtotal > budget:
                    continue
                partial = {"cpu": cpu, "motherboard": mb, "ram": ram, "storage": st, "case": case}
                if gpu: partial["gpu"] = gpu
                psu, _ = _pick_psu(psus, partial)
                if not psu:
                    continue
                cooler, err = _pick_cooler(coolers, dict(partial, psu=psu))
                if err:
                    continue
                total = subtotal + psu["price"] + (cooler["price"] if cooler not in (None, "stock") else 0)
                if total > budget:
                    continue
                parts = dict(partial, psu=psu)
                if cooler not in (None, "stock"):
                    parts["cooler"] = cooler
                key = tuple(sorted((k, v["id"]) for k, v in parts.items()))
                if key in seen:
                    continue
                seen.add(key)
                ev = _evaluate(parts, req, budget, n, weights, rules)
                if ev["compat"]["status"] == "incompatible":
                    continue
                ev["stock_cooler"] = cooler == "stock"
                results.append(ev)
    if results:  # value: W per 100k BDT, normalised to the best candidate
        raw = [e["W"] / (float(e["total"]) / 1e5) for e in results]
        top = max(raw) or 1
        for e, r in zip(results, raw):
            e["V"] = round(100 * r / top, 2)
            e["S"] = scoring.combine(e["W"], e["V"], e["B"], e["U"], weights)
    return results, {"candidates": {k: len(v) for k, v in cand.items()}, "evaluated": len(seen)}


def _sig(e):
    return tuple(sorted((k, v["id"]) for k, v in e["components"].items()))


def select(results, weights):
    """Up to 3 DISTINCT builds. A label always goes to the true winner of its metric; if one build wins
    several metrics it carries all of those labels, and the remaining slots are filled with clearly
    marked runners-up (never a mislabelled 'best')."""
    def rank(metric):
        return lambda e: (STATUS_RANK[e["compat"]["status"]], -e[metric], e["total"], _sig(e))
    metrics = (("Best Overall Value", "S"), ("Best Performance", "W"), ("Best Upgrade Potential", "U"))
    picks, by_sig, dup = [], {}, []
    for label, metric in metrics:
        ranked = sorted(results, key=rank(metric))
        if not ranked:
            continue
        win = ranked[0]
        if _sig(win) in by_sig:
            by_sig[_sig(win)]["labels"].append(label)
            dup.append((label, metric))
        else:
            win["labels"], win["label_metric"] = [label], metric
            by_sig[_sig(win)] = win
            picks.append(win)
    for label, metric in dup:
        if len(picks) >= 3:
            break
        for e in sorted(results, key=rank(metric)):
            if _sig(e) not in by_sig:
                e["labels"], e["label_metric"] = [f"Runner-up: {label.replace('Best ', '')}"], metric
                by_sig[_sig(e)] = e
                picks.append(e)
                break
    for e in picks:
        e["label"] = " + ".join(e["labels"])
    return picks


def cheapest_valid(catalog, req, weights, rules=None, allow_unverified=False):
    """For budget diagnosis: cheapest valid build ignoring the user's budget."""
    big = dict(req, budget=10_000_000)
    res, _ = generate(catalog, big, weights, rules, allow_unverified, platforms=True)
    return min(res, key=lambda e: (e["total"], _sig(e))) if res else None


def recommend(catalog, req, weights, rules=None, allow_unverified=False):
    results, diag = generate(catalog, req, weights, rules, allow_unverified)
    if not results:  # tight budget: look again, including the cheapest part of every platform
        results, diag = generate(catalog, req, weights, rules, allow_unverified, platforms=True)
    picks = select(results, weights)
    out = {"builds": [], "diagnosis": None, "diagnostics": diag}
    for e in picks:
        out["builds"].append(finalize(e, req))
    if not picks:
        cheap = cheapest_valid(catalog, req, weights, rules, allow_unverified)
        if cheap:
            comps = sorted(cheap["components"].items(), key=lambda kv: -kv[1]["price"])
            out["diagnosis"] = {
                "reason": "budget_too_low",
                "message": (f"Your budget of ৳{int(req['budget']):,} is not enough for a valid {req['primary']} build "
                            f"with the current catalog. The cheapest valid configuration costs ৳{int(cheap['total']):,}."),
                "minimum_budget": float(cheap["total"]),
                "shortfall": float(cheap["total"] - Decimal(str(req["budget"]))),
                "most_expensive": [{"category": k, "name": v["name"], "price": float(v["price"])} for k, v in comps[:3]],
                "suggestion": "Raise the budget to the minimum above, or choose a lighter workload / drop preferences such as Wi-Fi or a specific brand.",
            }
        else:
            out["diagnosis"] = {"reason": "no_valid_build",
                                "message": "No valid build could be assembled from the current catalog and preferences. "
                                           "Try removing preferences, or the catalog may lack verified data for some categories.",
                                "suggestion": "Relax preferences (brand, Wi-Fi, case size)."}
    return out


def finalize(e, req):
    """Convert an evaluation into a serialisable snapshot."""
    budget = Decimal(str(req["budget"]))
    comps = {}
    for cat, c in e["components"].items():
        comps[cat] = {
            "id": c["id"], "category": cat, "brand": c["brand"], "model": c["model"], "name": c["name"],
            "specs": c["specs"], "price": float(c["price"]), "price_recorded_at": c.get("price_recorded_at"),
            "price_source": c.get("price_source"), "price_url": c.get("price_url"), "price_is_demo": c.get("is_demo", False),
            "spec_url": c.get("spec_url"), "verified": c.get("verified", False),
            "why": explain_component(cat, c, req, c["price"], budget),
        }
    scores = {"workload": e["W"], "value": e["V"], "budget": e["B"], "upgrade": e["U"], "overall": e["S"]}
    return {
        "label": e.get("label"), "label_metric": e.get("label_metric"), "components": comps,
        "total_price": float(e["total"]), "remaining_budget": float(budget - e["total"]),
        "stock_cooler": e.get("stock_cooler", False),
        "compatibility": e["compat"], "power": e["power"], "scores": scores,
        "workload_parts": {k: round(v, 1) for k, v in e["parts"].items()},
        "upgrade_notes": e["unotes"], "summary": build_summary(e.get("label"), req, scores),
    }


def evaluate_snapshot(components: dict, req: dict, catalog_for_norms, weights, rules=None):
    """Re-evaluate an explicit set of components (used by swap). Value is computed against own price only."""
    budget = Decimal(str(req["budget"]))
    n = scoring.norms(catalog_for_norms)
    ev = _evaluate(components, req, budget, n, weights, rules)
    ev["V"] = None
    return ev
