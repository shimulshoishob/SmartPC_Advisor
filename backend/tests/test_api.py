import itertools
import time

import pytest

WORKLOADS = ["gaming", "programming", "editing", "office", "general"]
BUDGETS = [45000, 60000, 80000, 120000, 200000, 400000]


def rec(client, **kw):
    r = client.post("/api/recommendations", json=kw)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.mark.parametrize("w,b", list(itertools.product(WORKLOADS, BUDGETS)))
def test_recommendations_invariants(client, w, b):
    out = rec(client, budget=b, primary=w)
    labels = [x["label"] for x in out["builds"]]
    assert len(labels) == len(set(labels))
    sigs = [tuple(sorted((k, v["id"]) for k, v in x["components"].items())) for x in out["builds"]]
    assert len(sigs) == len(set(sigs)), "builds must be distinct"
    for x in out["builds"]:
        assert x["total_price"] <= b, "never exceed budget"
        assert abs(sum(c["price"] for c in x["components"].values()) - x["total_price"]) < 0.01
        assert x["compatibility"]["status"] != "incompatible"
        assert x["remaining_budget"] >= 0
        for k, v in x["scores"].items():
            assert 0 <= v <= 100, (k, v)
        s = x["scores"]; wts = out["weights"]
        exp = wts["workload"] * s["workload"] + wts["value"] * s["value"] + wts["budget"] * s["budget"] + wts["upgrade"] * s["upgrade"]
        assert abs(exp - s["overall"]) < 0.02
        assert x["formula_version"] == "S-v1"
    if not out["builds"]:
        assert out["diagnosis"] and out["diagnosis"]["message"]


def test_insufficient_budget_diagnosis_never_silently_exceeds(client):
    out = rec(client, budget=20000, primary="gaming")
    d = out["diagnosis"]
    assert out["builds"] == [] and d["reason"] == "budget_too_low"
    assert d["minimum_budget"] > 20000 and d["shortfall"] > 0 and d["most_expensive"]
    again = rec(client, budget=d["minimum_budget"], primary="gaming")
    assert again["builds"], "the stated minimum must actually produce a build"


def test_deterministic(client):
    a = rec(client, budget=90000, primary="gaming", resolution="1440p")
    b = rec(client, budget=90000, primary="gaming", resolution="1440p")
    key = lambda o: [(x["label"], {k: v["id"] for k, v in x["components"].items()}, x["scores"]) for x in o["builds"]]
    assert key(a) == key(b)


def test_preferences_respected(client):
    out = rec(client, budget=120000, primary="programming", preferences={"cpu_brand": "amd", "wifi": True})
    for x in out["builds"]:
        assert x["components"]["cpu"]["brand"] == "AMD"
        assert x["components"]["motherboard"]["specs"]["wifi"] is True


def test_secondary_workload_and_validation(client):
    assert rec(client, budget=100000, primary="programming", secondary="gaming")["builds"]
    assert client.post("/api/recommendations", json={"budget": -5, "primary": "gaming"}).status_code == 422
    assert client.post("/api/recommendations", json={"budget": 80000, "primary": "mining"}).status_code == 422


def test_performance_under_target(client):
    t = time.perf_counter()
    rec(client, budget=150000, primary="gaming")
    assert time.perf_counter() - t < 3.0  # catalog is ~50 parts here; see README for the 300-part claim status


def test_build_snapshot_is_immutable_and_shareable(client):
    out = rec(client, budget=100000, primary="gaming")
    b = out["builds"][0]
    got = client.get(f"/api/builds/{b['id']}").json()
    assert got["components"] == b["components"] and got["total_price"] == b["total_price"]
    pdf = client.get(f"/api/builds/{b['id']}/pdf")
    assert pdf.status_code == 200 and pdf.content[:4] == b"%PDF"
    assert client.get("/api/builds/doesnotexist").status_code == 404


def test_swap_recalculates_and_original_unchanged(client):
    out = rec(client, budget=100000, primary="gaming")
    b = out["builds"][0]
    cur = b["components"]["ram"]
    alts = client.get(f"/api/components/{cur['id']}/alternatives").json()
    alt = next(a for a in alts if a["specs"].get("ddr") == cur["specs"]["ddr"])
    r = client.post(f"/api/builds/{b['id']}/swap", json={"category": "ram", "component_id": alt["id"]}).json()
    assert r["build"]["components"]["ram"]["id"] == alt["id"]
    assert r["diff"]["total_price"] == pytest.approx(alt["price"] - cur["price"])
    assert client.get(f"/api/builds/{b['id']}").json()["components"]["ram"]["id"] == cur["id"]  # undo = original still intact


def test_swap_incompatible_part_is_flagged(client):
    out = rec(client, budget=100000, primary="gaming")
    b = out["builds"][0]
    ram = b["components"]["ram"]["specs"]["ddr"]
    other = "DDR4" if ram == "DDR5" else "DDR5"
    wrong = next(c for c in client.get("/api/components", params={"category": "ram"}).json()["items"] if c["specs"]["ddr"] == other)
    r = client.post(f"/api/builds/{b['id']}/swap", json={"category": "ram", "component_id": wrong["id"]}).json()
    assert r["build"]["compatibility"]["status"] == "incompatible"


def test_compare(client):
    out = rec(client, budget=120000, primary="gaming")
    ids = [b["id"] for b in out["builds"][:2]]
    r = client.post("/api/builds/compare", json={"build_ids": ids}).json()
    assert len(r["builds"]) == 2 and "lowest_price" in r["best"]
    assert client.post("/api/builds/compare", json={"build_ids": ids[:1]}).status_code == 422


def test_catalog_search_filter_and_sources(client):
    r = client.get("/api/components", params={"category": "cpu", "q": "ryzen"}).json()
    assert r["total"] >= 3 and all(c["category"] == "cpu" and "Ryzen" in c["model"] for c in r["items"])
    c = client.get(f"/api/components/{r['items'][0]['id']}").json()
    assert c["references"] and c["price_info"]["is_demo"] is True and "demo" in c["price_info"]["label"].lower()
    assert "live" not in c["price_info"]["label"].lower()
    assert client.get("/api/components", params={"category": "toaster"}).status_code == 422
    assert client.get("/api/components/99999").status_code == 404
    assert len(client.get("/api/categories").json()) == 8
    assert client.get("/api/data-sources").json()


def test_compat_check_endpoint(client):
    cpu = client.get("/api/components", params={"category": "cpu", "q": "5600G"}).json()["items"][0]
    mb = client.get("/api/components", params={"category": "motherboard", "q": "B650M DS3H"}).json()["items"][0]
    r = client.post("/api/compatibility/check", json={"component_ids": [cpu["id"], mb["id"]]}).json()
    assert r["compatibility"]["status"] == "incompatible"


# ---- auth / admin ----
def token(client, email="admin@test.local"):
    r = client.post("/api/auth/login", json={"email": email, "password": "correct-horse-battery"})
    return r


def H(client, email="admin@test.local"):
    return {"Authorization": "Bearer " + token(client, email).json()["access_token"]}


def test_admin_endpoints_require_admin(client):
    assert client.post("/api/admin/components", json={}).status_code == 401
    assert client.get("/api/admin/audit-events").status_code == 401
    assert client.get("/api/admin/audit-events", headers={"Authorization": "Bearer garbage"}).status_code == 401
    assert client.get("/api/admin/dashboard", headers=H(client, "user@test.local")).status_code == 403
    assert client.post("/api/auth/login", json={"email": "admin@test.local", "password": "wrong"}).status_code == 401


def test_admin_component_price_and_audit(client):
    h = H(client)
    src = client.post("/api/admin/sources", json={"name": "Test Retailer", "kind": "retailer", "url": "https://example.test"}, headers=h).json()["id"]
    bad = client.post("/api/admin/components", json={"category": "cpu", "brand": "X", "model": "Y", "specs": {"bogus": 1}}, headers=h)
    assert bad.status_code == 422
    cid = client.post("/api/admin/components", json={"category": "cpu", "brand": "TestBrand", "model": "T1", "specs": {"socket": "AM5"}}, headers=h).json()["id"]
    assert client.post("/api/admin/components", json={"category": "cpu", "brand": "TestBrand", "model": "T1"}, headers=h).status_code == 409
    assert client.patch(f"/api/admin/components/{cid}", json={"verified": True}, headers=h).status_code == 422  # no data source yet
    assert client.post("/api/admin/price-records", json={"component_id": cid, "amount": "12345.50", "source_id": src}, headers=h).status_code == 201
    assert client.post("/api/admin/price-records", json={"component_id": cid, "amount": 0, "source_id": src}, headers=h).status_code == 422
    assert client.post("/api/admin/price-records", json={"component_id": cid, "amount": 1, "source_id": src, "recorded_at": "2999-01-01"}, headers=h).status_code == 422
    hist = client.get(f"/api/components/{cid}/prices").json()
    assert len(hist["records"]) == 1 and hist["sufficient_history"] is False  # no fake history
    ev = client.get("/api/admin/audit-events", headers=h).json()
    assert {"create"} <= {e["action"] for e in ev} and any(e["entity"] == "price_record" for e in ev)


def test_scoring_weights_must_sum_to_100_and_are_audited(client):
    h = H(client)
    assert client.patch("/api/admin/scoring-weights", json={"workload": .5, "value": .5, "budget": .5, "upgrade": 0}, headers=h).status_code == 422
    r = client.patch("/api/admin/scoring-weights", json={"workload": .4, "value": .3, "budget": .2, "upgrade": .1}, headers=h)
    assert r.status_code == 200 and r.json()["version"] == 2
    out = rec(client, budget=100000, primary="office")
    assert out["weights_version"] == 2 and out["weights"]["budget"] == .2
    client.patch("/api/admin/scoring-weights", json={"workload": .45, "value": .30, "budget": .15, "upgrade": .10}, headers=h)
    assert any(e["entity"] == "scoring_weights" for e in client.get("/api/admin/audit-events", headers=h).json())


def test_rule_toggle_changes_engine_behaviour(client):
    h = H(client)
    rules = client.get("/api/admin/compatibility-rules", headers=h).json()
    r = next(x for x in rules if x["code"] == "psu_form")
    assert client.patch(f"/api/admin/compatibility-rules/{r['id']}", json={"active": False}, headers=h).status_code == 200
    out = rec(client, budget=100000, primary="gaming")
    assert all("psu_form" not in {f["code"] for f in b["compatibility"]["findings"]} for b in out["builds"])
    client.patch(f"/api/admin/compatibility-rules/{r['id']}", json={"active": True}, headers=h)
    assert client.post("/api/admin/compatibility-rules", json={"code": "nope", "name": "n", "explanation": "e"}, headers=h).status_code == 422


def test_dashboard_data_quality(client):
    d = client.get("/api/admin/dashboard", headers=H(client)).json()
    assert d["total_components"] > 40 and d["data_quality"]["unverified"]


@pytest.mark.parametrize("w", WORKLOADS)
def test_labels_reflect_true_winners(client, w):
    out = rec(client, budget=110000, primary=w)
    builds = out["builds"]
    metric_of = {"Best Overall Value": "overall", "Best Performance": "workload", "Best Upgrade Potential": "upgrade"}
    for b in builds:
        for part in b["label"].split(" + "):
            if part in metric_of:
                m = metric_of[part]
                assert b["scores"][m] >= max(x["scores"][m] for x in builds) - 1e-9, f"{part} must have the top {m} score"
