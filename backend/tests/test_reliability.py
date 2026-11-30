import io
from pathlib import Path

from PIL import Image

from app import images, main
from app.config import settings
from app.routers import public

ORIGIN = {"Origin": "http://localhost:3000"}


def admin(client):
    r = client.post("/api/auth/login", json={"email": "admin@test.local", "password": "correct-horse-battery"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def photo(size=(2000, 1500)) -> bytes:
    out = io.BytesIO()
    Image.effect_noise(size, 40).convert("RGB").save(out, "JPEG", quality=95)
    return out.getvalue()


def test_resized_photos_are_smaller_cached_and_removed(client):
    h = admin(client)
    original = photo()
    up = client.post("/api/admin/components/6/images", content=original, headers=h).json()
    full = client.get(up["url"])
    small = client.get(up["url"] + "?w=640")
    assert full.content == original and "immutable" in full.headers["cache-control"]
    assert small.status_code == 200 and small.headers["content-type"] == "image/webp"
    assert Image.open(io.BytesIO(small.content)).width == 640 and len(small.content) < len(original)
    copy = Path(settings.upload_dir, "resized", "640", Path(up["url"]).stem + ".webp")
    assert copy.exists()
    assert client.get(up["url"] + "?w=999").status_code == 422
    client.delete(f"/api/admin/images/{up['id']}", headers=h)
    assert not copy.exists() and client.get(up["url"]).status_code == 404


def test_unresizable_file_falls_back_to_original(client):
    h = admin(client)
    broken = b"\x89PNG\r\n\x1a\n" + b"x" * 50
    up = client.post("/api/admin/components/7/images", content=broken, headers=h).json()
    assert client.get(up["url"] + "?w=160").content == broken


def test_image_route_only_serves_uploads(client):
    for name in ("..%2F..%2F.env", "nothing.jpg", "0" * 32 + ".jpg"):
        assert client.get(images.URL_PREFIX + name).status_code == 404


def test_rate_limit_answer_reaches_the_browser(client, monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_per_minute", 0)
    main._hits.clear()
    r = client.get("/api/meta", headers=ORIGIN)
    assert r.status_code == 429 and int(r.headers["retry-after"]) > 0
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert client.get("/api/health").status_code == 200
    main._hits.clear()


def test_unexpected_error_reaches_the_browser(client, monkeypatch):
    def boom(*_):
        raise RuntimeError("secret detail")
    monkeypatch.setattr(public.svc, "load_catalog", boom)
    r = client.get("/api/components/1/alternatives", headers=ORIGIN)
    assert r.status_code == 500 and "secret" not in r.text
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_large_answers_are_compressed(client):
    r = client.get("/api/components?page_size=100", headers={"Accept-Encoding": "gzip"})
    assert r.headers["content-encoding"] == "gzip" and r.json()["total"] >= 50


def test_minimum_budget_is_remembered_until_prices_change(client, monkeypatch):
    url = "/api/recommendations/minimum-budget?workload=office"
    public._minimums.clear()
    first = client.get(url).json()["minimum_budget"]
    calls = []
    real = public.recommender.cheapest_valid
    monkeypatch.setattr(public.recommender, "cheapest_valid", lambda *a: calls.append(1) or real(*a))
    assert client.get(url).json()["minimum_budget"] == first and not calls
    h = admin(client)
    source = client.post("/api/admin/sources", json={"name": "Cache test shop", "kind": "retailer"}, headers=h).json()["id"]
    cheapest = client.get("/api/components?category=case&sort=price_asc").json()["items"][0]
    client.post("/api/admin/price-records", json={"component_id": cheapest["id"], "amount": "1.00", "source_id": source}, headers=h)
    assert client.get(url).json()["minimum_budget"] < first and calls
