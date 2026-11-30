import io
from decimal import Decimal

from PIL import Image

from app.engines import advisor
from app.engines.compat import check_build

from test_compat import good


def codes(result, status):
    return {f["code"] for f in result["findings"] if f["status"] == status}


def test_tall_ram_under_air_cooler_warns_and_missing_height_is_unknown():
    b = good(); b["ram"]["specs"]["height_mm"] = 50
    assert "ram_cooler_clearance" in codes(check_build(b), "warning")
    del b["ram"]["specs"]["height_mm"]
    assert "ram_cooler_clearance" in codes(check_build(b), "unknown")
    b["cooler"]["specs"]["type"] = "liquid"
    assert not any(f["code"] == "ram_cooler_clearance" for f in check_build(b)["findings"])


def test_m2_advisories_only_use_recorded_data():
    b = good()
    assert not any(f["code"].startswith("m2_") for f in check_build(b)["findings"])
    b["storage"]["specs"]["pcie_gen"] = 5
    b["motherboard"]["specs"].update(m2_pcie_gen=4, m2_sharing_note="M2_2 disables SATA 5 and 6.")
    warned = codes(check_build(b), "warning")
    assert {"m2_generation", "m2_lane_sharing"} <= warned


def test_bios_warning_mentions_flashback_when_known():
    b = good(); b["motherboard"]["specs"].update(bios_update_cpu_series=["S1"], bios_flashback=True)
    assert any("flashback" in f["message"] for f in check_build(b)["findings"])


def part(cid, category, price, **specs):
    return {"id": cid, "category": category, "name": f"{category} {cid}", "price": Decimal(price), "specs": specs, "verified": True}


def parts():
    return {
        "cpu": part(1, "cpu", 10000, socket="AM5", series="S1", cores=6, threads=12, boost_ghz=5.0, tdp_w=65, igpu=False),
        "gpu": part(2, "gpu", 30000, length_mm=300, tbp_w=200, fp32_tflops=10, vram_gb=8, power_connectors=["8pin"]),
        "case": part(3, "case", 5000, supported_forms=["ATX"], max_gpu_mm=320, max_cooler_mm=160, psu_form="ATX"),
        "psu": part(4, "psu", 6000, watts=450, form_factor="ATX", connectors={"pcie_8pin": 2}),
        "ram": part(5, "ram", 8000, ddr="DDR5", capacity_gb=32),
        "storage": part(6, "storage", 5000, interface="nvme", kind="ssd", capacity_gb=1000),
    }


def test_options_explain_what_does_not_fit():
    chosen = parts()
    long_card = part(7, "gpu", 60000, length_mm=360, tbp_w=200, fp32_tflops=30, vram_gb=16, power_connectors=["8pin"])
    hungry_card = part(8, "gpu", 60000, length_mm=300, tbp_w=450, fp32_tflops=40, vram_gb=16, power_connectors=["8pin"])
    result = {o["id"]: o for o in advisor.options([chosen["gpu"], long_card, hungry_card], chosen, "gpu")}
    assert result[7]["status"] == "incompatible" and "360 mm" in result[7]["reasons"][0]
    # the power supply conflict counts against the card that causes it
    assert result[8]["status"] == "incompatible" and any("PSU 450 W" in r for r in result[8]["reasons"])
    assert result[2]["status"] != "incompatible"


def test_processor_without_graphics_is_allowed_before_a_card_is_chosen():
    cpu = parts()["cpu"]
    assert advisor.options([cpu], {}, "cpu")[0]["status"] == "ok"


def test_advice_respects_budget_and_compatibility():
    chosen = parts()
    better = part(9, "gpu", 40000, length_mm=300, tbp_w=200, fp32_tflops=30, vram_gb=16, power_connectors=["8pin"])
    too_long = part(10, "gpu", 35000, length_mm=400, tbp_w=200, fp32_tflops=40, vram_gb=24, power_connectors=["8pin"])
    cheaper_ram = part(11, "ram", 6000, ddr="DDR5", capacity_gb=32)
    catalog = [*chosen.values(), better, too_long, cheaper_ram]
    total = sum(c["price"] for c in chosen.values())
    out = advisor.advise(catalog, chosen, "gaming", total + 10000)
    ideas = {(s["kind"], s["to_id"]) for s in out["suggestions"]}
    assert ("upgrade", 9) in ideas and ("save", 11) in ideas and not any(s["to_id"] == 10 for s in out["suggestions"])
    assert not any(s["kind"] == "upgrade" for s in advisor.advise(catalog, chosen, "gaming", total)["suggestions"])
    assert advisor.advise(catalog, {"cpu": chosen["cpu"]}, "gaming", None)["needs"]


def test_builder_endpoints(client):
    listed = client.get("/api/components?category=cpu&limit=3&offset=2").json()
    assert (listed["limit"], listed["offset"], len(listed["items"])) == (3, 2, 3) and listed["total_count"] == listed["total"] >= 11
    am5 = next(c for c in client.get("/api/components?category=cpu&limit=100").json()["items"] if c["specs"]["socket"] == "AM5")
    boards = client.post("/api/builder/options", json={"component_ids": [am5["id"]], "category": "motherboard"}).json()
    specs = {c["id"]: c["specs"] for c in client.get("/api/components?category=motherboard&limit=100").json()["items"]}
    assert boards and all((o["status"] == "incompatible") == (specs[o["id"]]["socket"] != "AM5") for o in boards if specs[o["id"]]["socket"] != "AM5")
    assert client.post("/api/builder/advice", json={"component_ids": [am5["id"]]}).json()["needs"]
    assert client.post("/api/builder/options", json={"component_ids": [999999], "category": "gpu"}).status_code == 404
    assert client.post("/api/builder/options", json={"component_ids": [], "category": "nope"}).status_code == 422


def test_square_thumbnails(client):
    out = io.BytesIO()
    Image.new("RGB", (900, 300), (200, 0, 0)).save(out, "PNG")
    login = client.post("/api/auth/login", json={"email": "admin@test.local", "password": "correct-horse-battery"}).json()
    h = {"Authorization": f"Bearer {login['access_token']}"}
    url = client.post("/api/admin/components/8/images", content=out.getvalue(), headers=h).json()["url"]
    for fmt, kind in (("webp", "image/webp"), ("jpg", "image/jpeg")):
        r = client.get(f"{url}?w=640&fit=square&format={fmt}")
        im = Image.open(io.BytesIO(r.content)).convert("RGB")
        assert r.headers["content-type"] == kind and im.size == (640, 640)
        assert min(im.getpixel((5, 5))) > 245 and im.getpixel((320, 320))[0] > 150  # white border, product centred
