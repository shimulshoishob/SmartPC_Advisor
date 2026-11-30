import json
from pathlib import Path

from app import images
from app.db import SessionLocal
from app.import_images import import_folder

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64
JPG = b"\xff\xd8\xff\xe0" + b"0" * 64
ORIGIN = {"Origin": "http://localhost:3000"}


def auth(client, email="admin@test.local"):
    r = client.post("/api/auth/login", json={"email": email, "password": "correct-horse-battery"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def listed(client, cid):
    return client.get(f"/api/components/{cid}").json()["images"]


def stored(url):
    return Path(images.folder(), Path(url).name)


def test_upload_requires_admin(client):
    assert client.post("/api/admin/components/1/images", content=PNG).status_code == 401
    assert client.post("/api/admin/components/1/images", content=PNG, headers=auth(client, "user@test.local")).status_code == 403
    assert client.delete("/api/admin/images/1").status_code == 401
    assert listed(client, 1) == []


def test_multiple_images_primary_and_delete(client):
    h = auth(client)
    first = client.post("/api/admin/components/2/images", content=PNG, headers=h)
    second = client.post("/api/admin/components/2/images", content=JPG, headers=h)
    assert first.status_code == second.status_code == 201, (first.text, second.text)
    a, b = first.json(), second.json()
    assert a["url"].endswith(".png") and b["url"].endswith(".jpg")
    assert [i["id"] for i in listed(client, 2)] == [a["id"], b["id"]]
    served = client.get(a["url"])
    assert served.content == PNG and served.headers["x-content-type-options"] == "nosniff"
    item = next(i for i in client.get("/api/components?page_size=100").json()["items"] if i["id"] == 2)
    assert [i["url"] for i in item["images"]] == [a["url"], b["url"]]

    assert client.post(f"/api/admin/images/{b['id']}/primary", headers=h).status_code == 200
    assert [i["id"] for i in listed(client, 2)] == [b["id"], a["id"]]

    assert client.delete(f"/api/admin/images/{b['id']}", headers=h).status_code == 200
    assert [i["id"] for i in listed(client, 2)] == [a["id"]]
    assert not stored(b["url"]).exists() and stored(a["url"]).exists()
    assert client.delete(f"/api/admin/images/{b['id']}", headers=h).status_code == 404


def test_rejects_bad_uploads(client):
    h = auth(client)
    url = "/api/admin/components/3/images"
    assert client.post(url, content=b"<svg onload=alert(1)>", headers={**h, "Content-Type": "image/png"}).status_code == 415
    assert client.post(url, content=b"", headers=h).status_code == 415
    assert client.post(url, content=PNG + b"0" * images.MAX_BYTES, headers=h).status_code == 413
    assert client.post("/api/admin/components/999999/images", content=PNG, headers=h).status_code == 404
    assert listed(client, 3) == []


def test_image_limit(client):
    h = auth(client)
    url = "/api/admin/components/4/images"
    for _ in range(images.MAX_PER_COMPONENT):
        assert client.post(url, content=PNG, headers=h).status_code == 201
    assert client.post(url, content=PNG, headers=h).status_code == 409


def test_browser_may_send_delete(client):
    r = client.options("/api/admin/images/1", headers={**ORIGIN, "Access-Control-Request-Method": "DELETE",
                                                        "Access-Control-Request-Headers": "authorization"})
    assert r.status_code == 200 and "DELETE" in r.headers["access-control-allow-methods"]


def test_folder_import_skips_listed_files_and_is_repeatable(client, tmp_path):
    name = client.get("/api/components/5").json()["name"]
    (tmp_path / "five").mkdir()
    for file, data in [("01.png", PNG), ("02.jpg", JPG), ("03.jpg", JPG + b"unwanted"), ("04.jpg", b"not an image")]:
        (tmp_path / "five" / file).write_bytes(data)
    files = [f"any/prefix/five/0{n}" for n in ("1.png", "2.jpg", "3.jpg", "4.jpg")]
    (tmp_path / "manifest.json").write_text(json.dumps([{"name": name, "files": files}, {"name": "No Such Part", "files": []}]))
    (tmp_path / "skip.txt").write_text("# comment\nfive/03.jpg  # wrong product\n")
    with SessionLocal() as db:
        first = import_folder(db, tmp_path)
    assert (first["added"], first["skipped"], len(first["problems"])) == (2, 1, 2), first
    assert [client.get(i["url"]).content for i in listed(client, 5)] == [PNG, JPG]
    with SessionLocal() as db:
        again = import_folder(db, tmp_path)
    assert (again["added"], again["already_present"]) == (0, 2)
    assert len(listed(client, 5)) == 2


def test_folder_import_can_be_limited_to_new_ids_and_accepts_names_without_suffix(client, tmp_path):
    full = client.get("/api/components/12").json()["name"]
    assert full.endswith(" (reference spec)")
    for folder in ("old", "new"):
        (tmp_path / folder).mkdir()
        (tmp_path / folder / "01.png").write_bytes(PNG + folder.encode())
    entries = [{"id": 13, "name": client.get("/api/components/13").json()["name"], "files": ["old/01.png"]},
               {"id": 12, "name": full.removesuffix(" (reference spec)"), "files": ["new/01.png"]}]
    (tmp_path / "manifest.json").write_text(json.dumps(entries))
    before = len(listed(client, 13))
    with SessionLocal() as db:
        report = import_folder(db, tmp_path, range(12, 13))
    assert (report["added"], report["problems"]) == (1, [])
    assert len(listed(client, 12)) == 1 and len(listed(client, 13)) == before
