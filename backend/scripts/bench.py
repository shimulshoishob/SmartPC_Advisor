"""Measures recommendation latency on a ~300-component SYNTHETIC in-memory catalog (benchmark input only,
never stored or shown to users):  PYTHONPATH=. python scripts/bench.py"""
import random, statistics, time
from decimal import Decimal
from app.engines import recommender
from app.seed_data import CATALOG

random.seed(7)
cat, i = [], 0
base = [(c, b, m, s, p) for c, b, m, s, p in CATALOG]
while len(cat) < 300:
    c, b, m, s, p = random.choice(base)
    i += 1
    s = dict(s)
    if "cores" in s: s["boost_ghz"] = round(s["boost_ghz"] * random.uniform(.9, 1.1), 2)
    cat.append({"id": i, "category": c, "brand": b, "model": f"{m} #{i}", "name": f"{b} {m} #{i}", "specs": s, "verified": True,
                "price": Decimal(int(p * random.uniform(.8, 1.3))), "bench": {}})
w = {"workload": .45, "value": .30, "budget": .15, "upgrade": .10}
for wl in ("gaming", "programming", "office"):
    ts = []
    for _ in range(5):
        t = time.perf_counter(); r = recommender.recommend(cat, {"budget": 150000, "primary": wl, "preferences": {}}, w); ts.append(time.perf_counter() - t)
    print(f"{wl:12s} 300 components: median {statistics.median(ts):.2f}s max {max(ts):.2f}s  builds={len(r['builds'])} evaluated={r['diagnostics']['evaluated']}")
