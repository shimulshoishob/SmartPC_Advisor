"""PowerEstimator. All outputs are ESTIMATES based on published component power figures."""
from math import ceil

BASE_SYSTEM_W = 50       # motherboard, RAM, storage, fans (allowance, not measured)
HEADROOM = 1.30          # recommended PSU rating = peak estimate * 1.30


def estimate_power(build: dict) -> dict:
    """build: category -> {"specs": {...}} ; returns dict with unknown inputs listed."""
    unknown, parts = [], {}
    cpu = (build.get("cpu") or {}).get("specs", {})
    gpu = (build.get("gpu") or {}).get("specs", {})
    cpu_w = cpu.get("max_power_w") or cpu.get("tdp_w")
    if build.get("cpu") and cpu_w is None:
        unknown.append("cpu power")
    if build.get("gpu") and gpu.get("tbp_w") is None:
        unknown.append("gpu board power")
    parts["cpu"] = cpu_w or 0
    parts["gpu"] = gpu.get("tbp_w") or 0
    parts["other"] = BASE_SYSTEM_W
    peak = sum(parts.values())
    recommended = int(ceil(peak * HEADROOM / 50.0) * 50)
    return {
        "parts_w": parts, "estimated_peak_w": peak, "recommended_psu_w": recommended,
        "headroom_factor": HEADROOM, "incomplete": bool(unknown), "unknown_inputs": unknown,
        "methodology": (f"Estimate = CPU max power (or TDP) + GPU board power + {BASE_SYSTEM_W} W allowance for "
                        f"other parts; recommended PSU = estimate × {HEADROOM} rounded up to 50 W. "
                        "This is an estimate, not a measurement; wattage alone does not prove PSU quality."),
    }
