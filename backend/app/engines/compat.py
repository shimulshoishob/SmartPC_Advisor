"""CompatibilityChecker: deterministic hard rules.

Each check returns a Finding with status in {ok, warning, incompatible, unknown}.
Overall status:
  incompatible  any critical rule incompatible  (build is rejected)
  unknown       no conflict found, but some critical rule could not be evaluated
  warning       only warnings
  compatible    EVERY active rule was evaluated and passed (verified-compatible)
"No error found" is never reported as compatible.
"""
from dataclasses import dataclass, asdict

from .power import estimate_power


@dataclass
class Finding:
    code: str
    status: str        # ok | warning | incompatible | unknown
    severity: str      # critical | warning
    message: str
    components: list[str]

    def to_dict(self):
        return asdict(self)


def _g(build, cat):
    return (build.get(cat) or {}).get("specs", {})


def _unk(code, msg, comps):
    return Finding(code, "unknown", "critical", msg, comps)


def _need(code, comps, **vals):
    """Return an unknown Finding if any required value is None."""
    missing = [k for k, v in vals.items() if v is None]
    if missing:
        return _unk(code, "Cannot verify: missing data (" + ", ".join(missing) + ").", comps)
    return None


def chk_cpu_socket(b):
    c, m = _g(b, "cpu"), _g(b, "motherboard")
    if not (b.get("cpu") and b.get("motherboard")):
        return None
    u = _need("cpu_socket", ["cpu", "motherboard"], cpu_socket=c.get("socket"), board_socket=m.get("socket"))
    if u: return u
    if c["socket"] != m["socket"]:
        return Finding("cpu_socket", "incompatible", "critical",
                       f"CPU socket {c['socket']} does not fit motherboard socket {m['socket']}.", ["cpu", "motherboard"])
    return Finding("cpu_socket", "ok", "critical", f"Both use socket {c['socket']}.", ["cpu", "motherboard"])


def chk_cpu_chipset(b):
    c, m = _g(b, "cpu"), _g(b, "motherboard")
    if not (b.get("cpu") and b.get("motherboard")):
        return None
    comps = ["cpu", "motherboard"]
    series = c.get("series")
    if series and series in (m.get("bios_update_cpu_series") or []):
        how = {True: " It supports BIOS flashback, so it can be updated without a supported CPU.",
               False: " It has no BIOS flashback, so updating needs an already supported CPU or a shop.",
               None: ""}[m.get("bios_flashback")]
        return Finding("cpu_chipset_bios", "warning", "warning",
                       f"This board may need a BIOS update before it boots {series} CPUs.{how}", comps)
    sup = m.get("supported_cpu_series")
    if sup is None or series is None:
        return Finding("cpu_chipset_bios", "unknown", "critical",
                       "Cannot verify chipset/CPU support list or BIOS requirement from recorded data.", comps)
    if series not in sup:
        return Finding("cpu_chipset_bios", "incompatible", "critical",
                       f"The {m.get('chipset', 'board')} chipset does not support the {series} CPU series.", comps)
    return Finding("cpu_chipset_bios", "ok", "critical", f"{series} is on the board's supported list.", comps)


def chk_ram_type(b):
    r, m, c = _g(b, "ram"), _g(b, "motherboard"), _g(b, "cpu")
    if not (b.get("ram") and b.get("motherboard")):
        return None
    comps = ["ram", "motherboard"]
    u = _need("ram_type", comps, ram_ddr=r.get("ddr"), board_ram=m.get("ram_type"))
    if u: return u
    if r["ddr"] != m["ram_type"]:
        return Finding("ram_type", "incompatible", "critical", f"{r['ddr']} memory does not fit a {m['ram_type']} board.", comps)
    if r.get("dimm_type") and r["dimm_type"] != "DIMM":
        return Finding("ram_type", "incompatible", "critical", f"{r['dimm_type']} modules do not fit desktop DIMM slots.", comps)
    if r.get("dimm_type") is None:
        return _unk("ram_type", "Cannot verify: missing data (dimm_type).", comps)
    mt = c.get("memory_types")
    if mt and r["ddr"] not in mt:
        return Finding("ram_type", "incompatible", "critical", f"CPU does not support {r['ddr']}.", ["ram", "cpu"])
    return Finding("ram_type", "ok", "critical", f"{r['ddr']} DIMM matches the board.", comps)


def chk_ram_capacity(b):
    r, m = _g(b, "ram"), _g(b, "motherboard")
    if not (b.get("ram") and b.get("motherboard")):
        return None
    comps = ["ram", "motherboard"]
    u = _need("ram_capacity", comps, capacity=r.get("capacity_gb"), modules=r.get("modules"),
              max_gb=m.get("max_ram_gb"), slots=m.get("ram_slots"))
    if u: return u
    if r["capacity_gb"] > m["max_ram_gb"]:
        return Finding("ram_capacity", "incompatible", "critical", f"{r['capacity_gb']} GB exceeds the board maximum of {m['max_ram_gb']} GB.", comps)
    if r["modules"] > m["ram_slots"]:
        return Finding("ram_capacity", "incompatible", "critical", f"Kit has {r['modules']} modules but the board has {m['ram_slots']} slots.", comps)
    return Finding("ram_capacity", "ok", "critical", "Capacity and module count fit the board.", comps)


def chk_ram_speed(b):
    r, m = _g(b, "ram"), _g(b, "motherboard")
    if not (b.get("ram") and b.get("motherboard")):
        return None
    comps = ["ram", "motherboard"]
    if r.get("speed_mhz") is None or m.get("max_ram_mhz") is None:
        return Finding("ram_speed", "unknown", "warning", "Cannot verify memory speed support.", comps)
    if r["speed_mhz"] > m["max_ram_mhz"]:
        return Finding("ram_speed", "warning", "warning", f"RAM is rated {r['speed_mhz']} MT/s; the board supports {m['max_ram_mhz']}, so it will run slower.", comps)
    return Finding("ram_speed", "ok", "warning", "Memory speed is within the board's supported range.", comps)


def chk_gpu_case(b):
    g, c = _g(b, "gpu"), _g(b, "case")
    if not (b.get("gpu") and b.get("case")):
        return None
    comps = ["gpu", "case"]
    u = _need("gpu_case_clearance", comps, gpu_length=g.get("length_mm"), case_max=c.get("max_gpu_mm"))
    if u: return u
    if g["length_mm"] > c["max_gpu_mm"]:
        return Finding("gpu_case_clearance", "incompatible", "critical", f"GPU is {g['length_mm']} mm; the case allows {c['max_gpu_mm']} mm.", comps)
    return Finding("gpu_case_clearance", "ok", "critical", f"GPU ({g['length_mm']} mm) fits within {c['max_gpu_mm']} mm.", comps)


def chk_cooler(b):
    k, c, cs = _g(b, "cooler"), _g(b, "cpu"), _g(b, "case")
    if not b.get("cooler"):
        return None
    out = []
    if b.get("cpu"):
        u = _need("cooler_socket", ["cooler", "cpu"], cooler_sockets=k.get("sockets"), cpu_socket=c.get("socket"))
        if u: out.append(u)
        elif c["socket"] not in k["sockets"]:
            out.append(Finding("cooler_socket", "incompatible", "critical", f"Cooler does not list support for socket {c['socket']}.", ["cooler", "cpu"]))
        else:
            out.append(Finding("cooler_socket", "ok", "critical", f"Cooler supports socket {c['socket']}.", ["cooler", "cpu"]))
        if k.get("tdp_rating_w") is not None and c.get("tdp_w") is not None:
            if k["tdp_rating_w"] < c["tdp_w"]:
                out.append(Finding("cooler_thermal", "warning", "warning", f"Cooler is rated {k['tdp_rating_w']} W; CPU TDP is {c['tdp_w']} W.", ["cooler", "cpu"]))
            else:
                out.append(Finding("cooler_thermal", "ok", "warning", "Cooler rating covers CPU TDP.", ["cooler", "cpu"]))
        else:
            out.append(Finding("cooler_thermal", "unknown", "warning", "Cannot verify cooler thermal suitability.", ["cooler", "cpu"]))
    if b.get("case") and k.get("type") == "liquid":
        # a liquid cooler is limited by its radiator, not by the height under the side panel
        u = _need("cooler_radiator", ["cooler", "case"], radiator=k.get("radiator_mm"), case_max_radiator=cs.get("max_radiator_mm"))
        if u: out.append(u)
        elif k["radiator_mm"] > cs["max_radiator_mm"]:
            out.append(Finding("cooler_radiator", "incompatible", "critical", f"Radiator is {k['radiator_mm']} mm; the case takes up to {cs['max_radiator_mm']} mm.", ["cooler", "case"]))
        else:
            out.append(Finding("cooler_radiator", "ok", "critical", f"The case takes the {k['radiator_mm']} mm radiator.", ["cooler", "case"]))
    elif b.get("case"):
        u = _need("cooler_height", ["cooler", "case"], cooler_height=k.get("height_mm"), case_max=cs.get("max_cooler_mm"))
        if u: out.append(u)
        elif k["height_mm"] > cs["max_cooler_mm"]:
            out.append(Finding("cooler_height", "incompatible", "critical", f"Cooler is {k['height_mm']} mm tall; the case allows {cs['max_cooler_mm']} mm.", ["cooler", "case"]))
        else:
            out.append(Finding("cooler_height", "ok", "critical", "Cooler height fits the case.", ["cooler", "case"]))
    return out


def chk_ram_cooler(b):
    r, k = _g(b, "ram"), _g(b, "cooler")
    if not (b.get("ram") and b.get("cooler")) or k.get("type") != "air":
        return None
    comps = ["ram", "cooler"]
    if r.get("height_mm") is None or k.get("max_ram_height_mm") is None:
        return Finding("ram_cooler_clearance", "unknown", "warning", "Cannot verify that the memory fits under the air cooler.", comps)
    if r["height_mm"] > k["max_ram_height_mm"]:
        return Finding("ram_cooler_clearance", "warning", "warning",
                       f"Memory is {r['height_mm']} mm tall; the cooler leaves {k['max_ram_height_mm']} mm. "
                       "A fan may need to be raised or lower memory chosen.", comps)
    return Finding("ram_cooler_clearance", "ok", "warning", "Memory fits under the cooler.", comps)


# The two M.2 checks are advisories: they only report what is recorded, and stay silent otherwise.
def chk_m2_generation(b):
    s, m = _g(b, "storage"), _g(b, "motherboard")
    if not (b.get("storage") and b.get("motherboard")) or s.get("interface") != "nvme":
        return None
    drive, board = s.get("pcie_gen"), m.get("m2_pcie_gen")
    if drive is None or board is None:
        return None
    comps = ["storage", "motherboard"]
    if drive > board:
        return Finding("m2_generation", "warning", "warning",
                       f"The drive is PCIe Gen{drive} but the board's M.2 slots reach Gen{board}, so it will run slower.", comps)
    return Finding("m2_generation", "ok", "warning", f"The M.2 slot supports the drive's PCIe Gen{drive} speed.", comps)


def chk_m2_sharing(b):
    note = _g(b, "motherboard").get("m2_sharing_note")
    if not (b.get("storage") and note):
        return None
    return Finding("m2_lane_sharing", "warning", "warning", f"This board shares lanes or ports: {note}", ["storage", "motherboard"])


def chk_form(b):
    m, c = _g(b, "motherboard"), _g(b, "case")
    if not (b.get("motherboard") and b.get("case")):
        return None
    comps = ["motherboard", "case"]
    u = _need("board_case_form", comps, board_form=m.get("form_factor"), case_forms=c.get("supported_forms"))
    if u: return u
    if m["form_factor"] not in c["supported_forms"]:
        return Finding("board_case_form", "incompatible", "critical", f"Case does not support {m['form_factor']} boards.", comps)
    return Finding("board_case_form", "ok", "critical", f"Case supports {m['form_factor']}.", comps)


def chk_storage(b):
    s, m = _g(b, "storage"), _g(b, "motherboard")
    if not (b.get("storage") and b.get("motherboard")):
        return None
    comps = ["storage", "motherboard"]
    u = _need("storage_interface", comps, interface=s.get("interface"))
    if u: return u
    if s["interface"] == "nvme":
        u = _need("storage_interface", comps, m2_slots=m.get("m2_slots"))
        if u: return u
        if m["m2_slots"] < 1:
            return Finding("storage_interface", "incompatible", "critical", "NVMe drive needs an M.2 slot; the board has none.", comps)
        return Finding("storage_interface", "ok", "critical", "Board has an M.2 slot for the NVMe drive.", comps)
    u = _need("storage_interface", comps, sata_ports=m.get("sata_ports"))
    if u: return u
    if m["sata_ports"] < 1:
        return Finding("storage_interface", "incompatible", "critical", "SATA drive needs a SATA port; the board has none.", comps)
    return Finding("storage_interface", "ok", "critical", "Board has a SATA port.", comps)


def chk_psu_power(b):
    p = _g(b, "psu")
    if not b.get("psu"):
        return None
    comps = ["psu"]
    est = estimate_power(b)
    if est["incomplete"] or p.get("watts") is None:
        return _unk("psu_wattage", "Cannot verify PSU wattage: missing power data.", comps)
    if p["watts"] < est["estimated_peak_w"]:
        return Finding("psu_wattage", "incompatible", "critical", f"PSU {p['watts']} W is below the estimated peak {est['estimated_peak_w']} W.", comps)
    if p["watts"] < est["recommended_psu_w"]:
        return Finding("psu_wattage", "warning", "warning", f"PSU {p['watts']} W is under the recommended {est['recommended_psu_w']} W (30% headroom).", comps)
    return Finding("psu_wattage", "ok", "critical", f"PSU {p['watts']} W covers estimated peak with headroom.", comps)


def chk_psu_connectors(b):
    g, p = _g(b, "gpu"), _g(b, "psu")
    if not (b.get("gpu") and b.get("psu")):
        return None
    comps = ["gpu", "psu"]
    conns, have = g.get("power_connectors"), p.get("connectors")
    if conns is None or have is None:
        return _unk("psu_connectors", "Cannot verify GPU power connectors against PSU outputs.", comps)
    need = {}
    for c in conns:
        need[c] = need.get(c, 0) + 1
    keymap = {"8pin": "pcie_8pin", "6pin": "pcie_6pin", "12vhpwr": "12vhpwr"}
    for c, n in need.items():
        key = keymap.get(c)
        if key is None:
            return _unk("psu_connectors", f"Unrecognised GPU connector '{c}'.", comps)
        avail = have.get(key, 0)
        if key == "pcie_6pin":
            avail += have.get("pcie_8pin", 0)  # 6+2 pin cables cover 6-pin
        if avail < n:
            return Finding("psu_connectors", "incompatible", "critical", f"GPU needs {n}× {c} but the PSU provides {have.get(key, 0)}.", comps)
    return Finding("psu_connectors", "ok", "critical", "PSU provides the GPU's required power connectors.", comps)


def chk_psu_form(b):
    p, c = _g(b, "psu"), _g(b, "case")
    if not (b.get("psu") and b.get("case")):
        return None
    comps = ["psu", "case"]
    if p.get("form_factor") is None or c.get("psu_form") is None:
        return Finding("psu_form", "unknown", "warning", "Cannot verify PSU form factor against case.", comps)
    if p["form_factor"] != c["psu_form"]:
        return Finding("psu_form", "incompatible", "warning", f"Case expects {c['psu_form']} PSU, got {p['form_factor']}.", comps)
    return Finding("psu_form", "ok", "warning", "PSU form factor matches the case.", comps)


def chk_display(b):
    c = _g(b, "cpu")
    if b.get("cpu") and not b.get("gpu"):
        if c.get("igpu") is None:
            return _unk("display_output", "Cannot verify CPU has integrated graphics (no GPU selected).", ["cpu"])
        if not c["igpu"]:
            return Finding("display_output", "incompatible", "critical", "No GPU selected and CPU has no integrated graphics: no display output.", ["cpu"])
        return Finding("display_output", "ok", "critical", "CPU integrated graphics provides display output.", ["cpu"])
    return None


CHECKS = {
    "cpu_socket": chk_cpu_socket, "cpu_chipset_bios": chk_cpu_chipset, "ram_type": chk_ram_type,
    "ram_capacity": chk_ram_capacity, "ram_speed": chk_ram_speed, "gpu_case_clearance": chk_gpu_case,
    "cooler": chk_cooler, "board_case_form": chk_form, "storage_interface": chk_storage,
    "psu_wattage": chk_psu_power, "psu_connectors": chk_psu_connectors, "psu_form": chk_psu_form,
    "display_output": chk_display, "ram_cooler_clearance": chk_ram_cooler,
    "m2_generation": chk_m2_generation, "m2_lane_sharing": chk_m2_sharing,
}

DEFAULT_RULES = [  # seeded into CompatibilityRule; admin can toggle/re-severity
    ("cpu_socket", "CPU ↔ motherboard socket", "The CPU socket must match the motherboard socket.", "critical"),
    ("cpu_chipset_bios", "CPU ↔ chipset support / BIOS", "The chipset must support the CPU series; some boards need a BIOS update first.", "critical"),
    ("ram_type", "RAM ↔ motherboard memory type", "DDR generation and DIMM type must match the board and CPU.", "critical"),
    ("ram_capacity", "RAM capacity & slots", "Kit capacity and module count must not exceed the board's limits.", "critical"),
    ("ram_speed", "RAM speed", "Memory faster than the board supports will downclock.", "warning"),
    ("gpu_case_clearance", "GPU ↔ case length", "The GPU must be no longer than the case's GPU clearance.", "critical"),
    ("cooler_socket", "Cooler ↔ CPU socket", "The cooler must list support for the CPU socket.", "critical"),
    ("cooler_height", "Cooler ↔ case height", "The cooler must fit under the case side panel.", "critical"),
    ("cooler_radiator", "Radiator ↔ case", "A liquid cooler's radiator must fit one of the case's mounts.", "critical"),
    ("cooler_thermal", "Cooler thermal rating", "Cooler rating should cover the CPU TDP.", "warning"),
    ("board_case_form", "Motherboard ↔ case form factor", "The case must support the motherboard form factor.", "critical"),
    ("storage_interface", "Storage ↔ motherboard interface", "NVMe needs an M.2 slot; SATA needs a SATA port.", "critical"),
    ("psu_wattage", "PSU wattage", "PSU must cover estimated peak power, ideally with 30% headroom.", "critical"),
    ("psu_connectors", "PSU ↔ GPU connectors", "PSU must provide the GPU's power connectors.", "critical"),
    ("psu_form", "PSU ↔ case form factor", "PSU form factor must match the case.", "warning"),
    ("display_output", "Display output", "Without a GPU the CPU needs integrated graphics.", "critical"),
    ("ram_cooler_clearance", "RAM ↔ air cooler height", "Tall memory can collide with an air cooler's fan.", "warning"),
    ("m2_generation", "M.2 PCIe generation", "A drive newer than the M.2 slot runs at the slot's speed.", "warning"),
    ("m2_lane_sharing", "M.2 lane sharing", "Some boards disable ports when an M.2 slot is used.", "warning"),
]


def check_build(build: dict, rules: dict | None = None) -> dict:
    """rules: code -> {"active": bool, "severity": str}. None = defaults (all active)."""
    findings: list[Finding] = []
    for fn in CHECKS.values():
        r = fn(build)
        if r is None:
            continue
        findings.extend(r if isinstance(r, list) else [r])
    if rules is not None:
        kept = []
        for f in findings:
            rule = rules.get(f.code)
            if rule is not None and not rule["active"]:
                continue
            if rule is not None:
                f.severity = rule["severity"]
            kept.append(f)
        findings = kept
    # a non-critical incompatibility is surfaced as a warning
    for f in findings:
        if f.status == "incompatible" and f.severity != "critical":
            f.status = "warning"
    statuses = [(f.status, f.severity) for f in findings]
    if any(s == "incompatible" for s, _ in statuses):
        overall = "incompatible"
    elif any(s == "unknown" and sev == "critical" for s, sev in statuses):
        overall = "unknown"
    elif any(s in ("warning", "unknown") for s, _ in statuses):
        overall = "warning"
    elif findings:
        overall = "compatible"
    else:
        overall = "unknown"
    return {"status": overall, "findings": [f.to_dict() for f in findings]}
