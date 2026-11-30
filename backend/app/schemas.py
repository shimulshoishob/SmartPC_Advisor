from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, field_validator

Workload = Literal["gaming", "programming", "editing", "office", "general"]


class Preferences(BaseModel):
    cpu_brand: Literal["any", "intel", "amd"] = "any"
    gpu_brand: Literal["any", "nvidia", "amd"] = "any"
    wifi: bool = False
    rgb: bool | None = None  # None = no preference, False = avoid RGB parts
    case_size: Literal["any", "compact", "standard"] = "any"
    upgrade_priority: bool = False
    storage_gb: int | None = Field(None, ge=128, le=8000)


class Requirement(BaseModel):
    budget: Decimal = Field(ge=15000, le=5_000_000, description="BDT")
    primary: Workload
    secondary: Workload | None = None
    resolution: Literal["1080p", "1440p", "4k"] = "1080p"
    detail: str | None = Field(None, max_length=60)  # e.g. android dev, 4k video
    preferences: Preferences = Preferences()


class SwapIn(BaseModel):
    category: str
    component_id: int


class CompareIn(BaseModel):
    build_ids: list[str] = Field(min_length=2, max_length=3)


class CompatIn(BaseModel):
    component_ids: list[int] = Field(min_length=1, max_length=8)


class SelectionIn(BaseModel):
    component_ids: list[int] = Field(default=[], max_length=8)


class OptionsIn(SelectionIn):
    category: str


class AdviceIn(SelectionIn):
    purpose: Workload = "gaming"
    budget: Decimal | None = Field(None, gt=0)


class LoginIn(BaseModel):
    email: str
    password: str


class ComponentIn(BaseModel):
    category: str
    brand: str = Field(min_length=1, max_length=80)
    model: str = Field(min_length=1, max_length=200)
    specs: dict = {}
    spec_source_id: int | None = None
    spec_url: str | None = Field(None, max_length=1000)
    image_url: str | None = None


class ComponentPatch(BaseModel):
    brand: str | None = None
    model: str | None = None
    specs: dict | None = None
    spec_source_id: int | None = None
    spec_url: str | None = None
    image_url: str | None = None
    active: bool | None = None
    verified: bool | None = None


class PriceIn(BaseModel):
    component_id: int
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    source_id: int
    product_url: str | None = Field(None, max_length=1000)
    recorded_at: str | None = None  # ISO date; defaults to now (UTC)
    availability: Literal["in_stock", "out_of_stock", "preorder"] | None = None


class SourceIn(BaseModel):
    name: str
    url: str | None = None
    kind: Literal["manufacturer", "retailer", "benchmark", "import", "admin"]


class BenchmarkIn(BaseModel):
    component_id: int
    benchmark: str
    version: str | None = None
    value: float
    unit: str | None = None
    methodology: str = Field(min_length=10)
    source_id: int


class RuleIn(BaseModel):
    code: str
    name: str
    explanation: str
    severity: Literal["critical", "warning"] = "critical"
    active: bool = True
    source_ref: str | None = None


class RulePatch(BaseModel):
    name: str | None = None
    explanation: str | None = None
    severity: Literal["critical", "warning"] | None = None
    active: bool | None = None
    source_ref: str | None = None


class WeightsIn(BaseModel):
    workload: float = Field(ge=0, le=1)
    value: float = Field(ge=0, le=1)
    budget: float = Field(ge=0, le=1)
    upgrade: float = Field(ge=0, le=1)

    @field_validator("upgrade")
    @classmethod
    def total(cls, v, info):
        d = info.data
        if abs(sum([d.get("workload", 0), d.get("value", 0), d.get("budget", 0), v]) - 1.0) > 1e-6:
            raise ValueError("weights must sum to exactly 1.0 (100%)")
        return v
