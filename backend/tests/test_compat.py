import copy
from app.engines.compat import check_build
from app.engines.power import estimate_power


def good():
    """A fully specified, verifiably compatible synthetic build (test fixture, not catalog data)."""
    return {
        "cpu": {"specs": dict(socket="AM5", series="S1", cores=6, threads=12, boost_ghz=5.0, tdp_w=65, igpu=False, memory_types=["DDR5"], stock_cooler=True)},
        "motherboard": {"specs": dict(socket="AM5", chipset="X", form_factor="ATX", ram_type="DDR5", ram_slots=4, max_ram_gb=128, max_ram_mhz=6000, m2_slots=2, sata_ports=4, supported_cpu_series=["S1"])},
        "ram": {"specs": dict(ddr="DDR5", capacity_gb=32, modules=2, speed_mhz=5600, dimm_type="DIMM", height_mm=34)},
        "gpu": {"specs": dict(length_mm=300, tbp_w=200, power_connectors=["8pin"], vram_gb=8)},
        "case": {"specs": dict(supported_forms=["ATX"], max_gpu_mm=350, max_cooler_mm=160, psu_form="ATX")},
        "storage": {"specs": dict(interface="nvme", kind="ssd", capacity_gb=1000)},
        "psu": {"specs": dict(watts=750, form_factor="ATX", connectors={"pcie_8pin": 2})},
        "cooler": {"specs": dict(sockets=["AM5"], tdp_rating_w=150, height_mm=150, type="air", max_ram_height_mm=42)},
    }


def codes(r, status):
    return {f["code"] for f in r["findings"] if f["status"] == status}


def test_fully_specified_build_is_verified_compatible():
    r = check_build(good())
    assert r["status"] == "compatible", r


def mutate(path, value):
    b = copy.deepcopy(good())
    b[path[0]]["specs"][path[1]] = value
    return check_build(b)


def test_wrong_socket():
    r = mutate(("cpu", "socket"), "LGA1700")
    assert r["status"] == "incompatible" and "cpu_socket" in codes(r, "incompatible")


def test_unsupported_chipset_cpu_series():
    r = mutate(("cpu", "series"), "S9")
    assert "cpu_chipset_bios" in codes(r, "incompatible")


def test_bios_update_is_warning():
    b = good(); b["motherboard"]["specs"]["bios_update_cpu_series"] = ["S1"]
    r = check_build(b)
    assert r["status"] == "warning" and "cpu_chipset_bios" in codes(r, "warning")


def test_wrong_ram_generation():
    assert "ram_type" in codes(mutate(("ram", "ddr"), "DDR4"), "incompatible")


def test_sodimm_rejected():
    assert "ram_type" in codes(mutate(("ram", "dimm_type"), "SODIMM"), "incompatible")


def test_excess_ram_capacity():
    assert "ram_capacity" in codes(mutate(("ram", "capacity_gb"), 256), "incompatible")


def test_gpu_too_long():
    assert "gpu_case_clearance" in codes(mutate(("gpu", "length_mm"), 400), "incompatible")


def test_cooler_too_tall():
    assert "cooler_height" in codes(mutate(("cooler", "height_mm"), 180), "incompatible")


def test_cooler_wrong_socket():
    assert "cooler_socket" in codes(mutate(("cooler", "sockets"), ["LGA1700"]), "incompatible")


def test_unsupported_form_factor():
    assert "board_case_form" in codes(mutate(("case", "supported_forms"), ["Mini-ITX"]), "incompatible")


def test_insufficient_psu():
    r = mutate(("psu", "watts"), 250)
    assert r["status"] == "incompatible" and "psu_wattage" in codes(r, "incompatible")


def test_psu_under_headroom_is_warning_not_error():
    r = mutate(("psu", "watts"), 300)  # est peak 315? 65+200+50=315 → below peak
    assert r["status"] == "incompatible"
    r = mutate(("psu", "watts"), 350)  # above peak 315, below recommended 450
    assert r["status"] == "warning"


def test_missing_psu_connector():
    r = mutate(("psu", "connectors"), {"pcie_8pin": 0})
    assert "psu_connectors" in codes(r, "incompatible")


def test_unsupported_storage_interface():
    r = mutate(("motherboard", "m2_slots"), 0)
    assert "storage_interface" in codes(r, "incompatible")


def test_missing_critical_data_is_unknown_never_compatible():
    b = good(); del b["gpu"]["specs"]["length_mm"]
    r = check_build(b)
    assert r["status"] == "unknown" and "gpu_case_clearance" in codes(r, "unknown")


def test_conflict_beats_unknown():
    b = good(); del b["gpu"]["specs"]["length_mm"]; b["cpu"]["specs"]["socket"] = "LGA1700"
    assert check_build(b)["status"] == "incompatible"


def test_no_gpu_without_igpu_is_rejected():
    b = good(); del b["gpu"]
    assert "display_output" in codes(check_build(b), "incompatible")


def test_inactive_rule_skipped_and_severity_override():
    b = good(); b["cpu"]["specs"]["socket"] = "LGA1700"; del b["cooler"]  # isolate the socket rule
    r = check_build(b, {"cpu_socket": {"active": False, "severity": "critical"}})
    assert "cpu_socket" not in {f["code"] for f in r["findings"]}
    r = check_build(b, {"cpu_socket": {"active": True, "severity": "warning"}})
    assert r["status"] == "warning"


def test_power_estimate_is_labelled_and_flags_unknown():
    p = estimate_power(good())
    assert p["estimated_peak_w"] == 315 and p["recommended_psu_w"] == 450 and "estimate" in p["methodology"].lower()
    b = good(); del b["gpu"]["specs"]["tbp_w"]
    assert estimate_power(b)["incomplete"] is True
