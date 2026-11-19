"""Scoring service. S = wW*W + wV*V + wB*B + wU*U, every factor normalised to 0..100.

Performance indices are SPEC-BASED (cores × boost clock, FP32 TFLOPs, VRAM, RAM and
storage capacity), normalised against the best part in the current catalog snapshot.
They are NOT benchmark scores; if a catalog has BenchmarkRecords for GPUs/CPUs, a
`relative_perf` benchmark overrides the spec index (see _gpu_idx/_cpu_idx).
"""
from decimal import Decimal

DEFAULT_WEIGHTS = {"workload": 0.45, "value": 0.30, "budget": 0.15, "upgrade": 0.10}

# weights of each hardware aspect within workload suitability (each row sums to 1)
PROFILES = {
    "gaming":      {"gpu": .55, "cpu_st": .20, "cpu_mt": .10, "ram": .10, "storage": .05},
    "programming": {"gpu": .05, "cpu_st": .15, "cpu_mt": .35, "ram": .30, "storage": .15},
    "editing":     {"gpu": .25, "cpu_st": .05, "cpu_mt": .30, "ram": .25, "storage": .15},
    "office":      {"gpu": .05, "cpu_st": .30, "cpu_mt": .15, "ram": .25, "storage": .25},
    "general":     {"gpu": .15, "cpu_st": .25, "cpu_mt": .20, "ram": .20, "storage": .20},
}
RAM_TARGET_GB = {"gaming": 32, "programming": 32, "editing": 32, "office": 16, "general": 16}
STORAGE_TARGET_GB = {"gaming": 1000, "programming": 1000, "editing": 2000, "office": 512, "general": 512}
RES_GPU_FACTOR = {"1080p": 1.0, "1440p": 1.2, "4k": 1.4}
IGPU_INDEX = 15.0  # fixed, documented: integrated graphics treated as an entry-level baseline


def norms(catalog: list[dict]) -> dict:
    cpus = [c["specs"] for c in catalog if c["category"] == "cpu"]
    gpus = [c["specs"] for c in catalog if c["category"] == "gpu"]
    mt = [_mt(s) for s in cpus if _mt(s)]
    st = [s["boost_ghz"] for s in cpus if s.get("boost_ghz")]
    tf = [s["fp32_tflops"] for s in gpus if s.get("fp32_tflops")]
    vr = [s["vram_gb"] for s in gpus if s.get("vram_gb")]
    return {"mt": max(mt or [1]), "st": max(st or [1]), "tflops": max(tf or [1]), "vram": max(vr or [1])}


def _mt(s):
    if not (s.get("cores") and s.get("boost_ghz")):
        return 0
    return s["boost_ghz"] * (s["cores"] + 0.3 * max((s.get("threads") or s["cores"]) - s["cores"], 0))


def _cpu_idx(c, n):
    s = c["specs"]
    rp = (c.get("bench") or {}).get("relative_perf")
    if rp is not None:
        return rp, rp
    return 100 * _mt(s) / n["mt"], 100 * (s.get("boost_ghz") or 0) / n["st"]


def _gpu_idx(build, n):
    g = build.get("gpu")
    if not g:
        cpu = build["cpu"]["specs"]
        return IGPU_INDEX if cpu.get("igpu") else 0.0
    rp = (g.get("bench") or {}).get("relative_perf")
    if rp is not None:
        return rp
    s = g["specs"]
    return 100 * (0.8 * (s.get("fp32_tflops") or 0) / n["tflops"] + 0.2 * (s.get("vram_gb") or 0) / n["vram"])


def _ram_idx(build, w):
    return min((build["ram"]["specs"].get("capacity_gb") or 0) / RAM_TARGET_GB[w], 1) * 100


def _storage_idx(build, w):
    s = build["storage"]["specs"]
    cap = min((s.get("capacity_gb") or 0) / STORAGE_TARGET_GB[w], 1) * 70
    return cap + (30 if s.get("interface") == "nvme" else 10 if s.get("kind") == "ssd" else 0)


def workload_score(build: dict, req: dict, n: dict) -> tuple[float, dict]:
    def one(w):
        p = dict(PROFILES[w])
        if w == "gaming":
            p["gpu"] *= RES_GPU_FACTOR.get(req.get("resolution", "1080p"), 1.0)
            t = sum(p.values())
            p = {k: v / t for k, v in p.items()}
        mt, st = _cpu_idx(build["cpu"], n)
        parts = {"gpu": _gpu_idx(build, n), "cpu_st": st, "cpu_mt": mt,
                 "ram": _ram_idx(build, w), "storage": _storage_idx(build, w)}
        return sum(p[k] * parts[k] for k in p), parts
    s1, parts = one(req["primary"])
    if req.get("secondary") and req["secondary"] != req["primary"]:
        s2, _ = one(req["secondary"])
        return round(0.7 * s1 + 0.3 * s2, 2), parts
    return round(s1, 2), parts


def upgrade_score(build: dict, power: dict) -> tuple[float, list[str]]:
    """Only documented specs count; unknown contributes 0 and is stated."""
    m, r = build["motherboard"]["specs"], build["ram"]["specs"]
    notes, score = [], 0.0
    if m.get("ram_slots") and r.get("modules"):
        free = m["ram_slots"] - r["modules"]
        score += 30 * free / m["ram_slots"]
        notes.append(f"{free} free RAM slot(s) of {m['ram_slots']}.")
    else:
        notes.append("RAM slot data unavailable.")
    if m.get("max_ram_gb") and r.get("capacity_gb"):
        score += 20 * (m["max_ram_gb"] - r["capacity_gb"]) / m["max_ram_gb"]
        notes.append(f"Board supports up to {m['max_ram_gb']} GB RAM (currently {r['capacity_gb']} GB).")
    if m.get("m2_slots") is not None:
        used = 1 if build["storage"]["specs"].get("interface") == "nvme" else 0
        free = max(m["m2_slots"] - used, 0)
        score += 20 * min(free, 2) / 2
        notes.append(f"{free} free M.2 slot(s).")
    psu = build["psu"]["specs"].get("watts")
    if psu and power["estimated_peak_w"]:
        ratio = psu / power["estimated_peak_w"]
        score += 30 * max(0.0, min((ratio - 1) / 0.8, 1.0))
        notes.append(f"PSU is {psu} W against an estimated {power['estimated_peak_w']} W peak ({ratio:.2f}×).")
    return round(score, 2), notes


def budget_score(total: Decimal, budget: Decimal) -> float:
    """100 once ≥90% of budget is used; linear below. Spending more never raises it further."""
    util = float(total / budget)
    return round(min(100.0, util / 0.9 * 100), 2)


def combine(W, V, B, U, weights: dict) -> float:
    return round(weights["workload"] * W + weights["value"] * V + weights["budget"] * B + weights["upgrade"] * U, 2)
