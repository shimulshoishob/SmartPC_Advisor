import pytest

from app.engines.compat import check_build
from app.seed import seed_demo
from app.seed_data import CATALOG, SOURCES
from app.specs import validate_specs
from app import models as m
from app.db import SessionLocal
from sqlalchemy import select


def parts():
    return [{"category": c, "name": f"{b} {n}", "brand": b, "specs": validate_specs(c, s)} for c, b, n, s, _ in CATALOG]


def named(name):
    return next(p for p in parts() if p["name"] == name)


def status(*names):
    return check_build({p["category"]: p for p in map(named, names)})


def codes(result, state="incompatible"):
    return {f["code"] for f in result["findings"] if f["status"] == state}


def test_catalog_is_complete_and_numbered_in_order():
    names = [p["name"] for p in parts()]
    assert len(names) == len(set(names)) == 100
    assert all(brand in SOURCES for _, brand, *_ in CATALOG)
    assert (names[50], names[60], names[68], names[99]) == (
        "AMD Ryzen 5 5500", "NVIDIA GeForce RTX 3060 12GB (reference spec)", "ASUS TUF GAMING B550-PLUS WIFI II", "NZXT Kraken 240")


def test_every_processor_has_a_motherboard_and_memory():
    all_parts = parts()
    for cpu in (p for p in all_parts if p["category"] == "cpu"):
        fits = [b for b in all_parts if b["category"] == "motherboard"
                and not codes(check_build({"cpu": cpu, "motherboard": b})) - {"display_output"}]  # no graphics card yet
        assert fits, cpu["name"]
        assert any(not codes(check_build({"cpu": cpu, "motherboard": fits[0], "ram": r})) - {"display_output"}
                   for r in all_parts if r["category"] == "ram"), cpu["name"]


def test_new_processors_work_on_older_am5_boards_after_a_bios_update():
    r = status("AMD Ryzen 7 9800X3D", "Gigabyte B650M DS3H")
    assert not codes(r) and "cpu_chipset_bios" in codes(r, "warning")


def test_radiator_must_fit_the_case():
    ok = status("Arctic Liquid Freezer III 360", "Lian Li Lancool 216", "Intel Core i9-14900K")
    assert "cooler_radiator" in codes(ok, "ok") and not any(f["code"] == "cooler_height" for f in ok["findings"])
    small = {"cooler": named("Arctic Liquid Freezer III 360"), "case": {"specs": {"max_radiator_mm": 240}}}
    assert "cooler_radiator" in codes(check_build(small))
    unknown = status("Arctic Liquid Freezer III 360", "NZXT H510")
    assert "cooler_radiator" in codes(unknown, "unknown")


def test_flagship_card_rules():
    assert "psu_connectors" in codes(status("NVIDIA GeForce RTX 4090 Founders Edition", "Corsair CV650"))
    assert "psu_wattage" in codes(status("NVIDIA GeForce RTX 4090 Founders Edition", "Intel Core i9-14900K", "MSI MAG A650BN 650W"))
    fine = status("NVIDIA GeForce RTX 4090 Founders Edition", "AMD Ryzen 7 9800X3D", "Corsair RM1000e", "Lian Li O11 Dynamic EVO")
    assert not codes(fine)


def test_old_demo_boards_are_updated_once_but_edited_ones_are_left_alone(client):
    with SessionLocal() as db:
        def board(model):
            return db.scalar(select(m.Component).where(m.Component.model == model))
        old, edited = board("B650M DS3H"), board("PRO B650M-A WIFI")
        previous = {k: v for k, v in old.specs.items() if k != "bios_update_cpu_series"} | {"supported_cpu_series": ["Ryzen 7000"]}
        old.specs, old.verified = previous, True
        edited.specs = {**previous, "wifi": True, "max_ram_gb": 128}
        db.commit()
        assert seed_demo(db) == 0
        db.refresh(old); db.refresh(edited)
        assert old.specs["supported_cpu_series"] == ["Ryzen 7000", "Ryzen 9000"] and old.verified is False
        assert edited.specs["max_ram_gb"] == 128 and edited.specs["supported_cpu_series"] == ["Ryzen 7000"]


@pytest.mark.parametrize("workload", ["gaming", "office"])
def test_stated_minimum_budget_is_the_lowest_that_works(client, workload):
    minimum = client.get(f"/api/recommendations/minimum-budget?workload={workload}").json()["minimum_budget"]
    ask = lambda budget: client.post("/api/recommendations", json={"budget": budget, "primary": workload}).json()["builds"]
    assert ask(minimum)
    for budget in range(30000, int(minimum), 2500):
        assert not ask(budget), f"a build exists at {budget}, below the stated minimum {minimum}"
