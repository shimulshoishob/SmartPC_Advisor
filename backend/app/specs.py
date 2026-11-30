"""Per-category spec schemas. Every field is optional: absent == UNKNOWN, never assumed."""
from pydantic import BaseModel, ConfigDict

CATEGORIES = ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "case", "cooler"]


class _S(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CPUSpecs(_S):
    socket: str | None = None
    series: str | None = None
    cores: int | None = None
    threads: int | None = None
    base_ghz: float | None = None
    boost_ghz: float | None = None
    tdp_w: int | None = None
    max_power_w: int | None = None
    igpu: bool | None = None
    memory_types: list[str] | None = None
    stock_cooler: bool | None = None


class GPUSpecs(_S):
    vram_gb: int | None = None
    memory_type: str | None = None
    length_mm: int | None = None
    slots: float | None = None
    tbp_w: int | None = None
    power_connectors: list[str] | None = None  # e.g. ["8pin"], ["12vhpwr"], [] for slot-powered
    fp32_tflops: float | None = None


class MotherboardSpecs(_S):
    socket: str | None = None
    chipset: str | None = None
    form_factor: str | None = None
    ram_type: str | None = None
    ram_slots: int | None = None
    max_ram_gb: int | None = None
    max_ram_mhz: int | None = None
    m2_slots: int | None = None
    sata_ports: int | None = None
    wifi: bool | None = None
    supported_cpu_series: list[str] | None = None
    bios_update_cpu_series: list[str] | None = None
    bios_flashback: bool | None = None     # can flash the BIOS without a supported CPU
    m2_pcie_gen: int | None = None         # fastest PCIe generation of any M.2 slot
    m2_sharing_note: str | None = None     # documented lane/port sharing, in the manufacturer's terms


class RAMSpecs(_S):
    ddr: str | None = None
    capacity_gb: int | None = None
    modules: int | None = None
    speed_mhz: int | None = None
    cl: int | None = None
    dimm_type: str | None = None
    rgb: bool | None = None
    height_mm: int | None = None


class StorageSpecs(_S):
    kind: str | None = None        # ssd | hdd
    interface: str | None = None   # nvme | sata
    capacity_gb: int | None = None
    form_factor: str | None = None  # M.2 2280 | 2.5 | 3.5
    read_mbps: int | None = None
    write_mbps: int | None = None
    pcie_gen: int | None = None


class PSUSpecs(_S):
    watts: int | None = None
    efficiency: str | None = None
    form_factor: str | None = None
    connectors: dict[str, int] | None = None  # pcie_8pin, pcie_6pin, 12vhpwr, eps_8pin
    quality_note: str | None = None


class CaseSpecs(_S):
    supported_forms: list[str] | None = None
    max_gpu_mm: int | None = None
    max_cooler_mm: int | None = None
    psu_form: str | None = None
    rgb: bool | None = None
    dimensions_mm: str | None = None
    max_radiator_mm: int | None = None     # largest radiator any mounting position takes


class CoolerSpecs(_S):
    sockets: list[str] | None = None
    tdp_rating_w: int | None = None
    height_mm: int | None = None
    type: str | None = None
    radiator_mm: int | None = None
    max_ram_height_mm: int | None = None   # tallest memory that fits under the cooler


SPEC_MODELS = {"cpu": CPUSpecs, "gpu": GPUSpecs, "motherboard": MotherboardSpecs, "ram": RAMSpecs,
               "storage": StorageSpecs, "psu": PSUSpecs, "case": CaseSpecs, "cooler": CoolerSpecs}


def validate_specs(category: str, specs: dict) -> dict:
    if category not in SPEC_MODELS:
        raise ValueError(f"unknown category {category}")
    return SPEC_MODELS[category](**specs).model_dump(exclude_none=True)
