"""Relational model. Product identity (Component) is separate from changing
observations (PriceRecord, BenchmarkRecord). Category-specific specs live in
Component.specs (JSON) and are validated by app/specs.py per category — a
deliberate simplification of 8 *Details tables (see README)."""
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer,
                        Numeric, String, Text, UniqueConstraint)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="user")  # user | admin
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DataSource(Base):
    __tablename__ = "data_sources"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    url: Mapped[str | None] = mapped_column(String(1000))
    kind: Mapped[str] = mapped_column(String(30))  # manufacturer|retailer|benchmark|import|admin|demo
    verification_status: Mapped[str] = mapped_column(String(20), default="unverified")
    last_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    recorded_by: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    __table_args__ = (UniqueConstraint("name", "kind"),)


class Component(Base):
    __tablename__ = "components"
    id: Mapped[int] = mapped_column(primary_key=True)
    category: Mapped[str] = mapped_column(String(20), index=True)
    brand: Mapped[str] = mapped_column(String(80), index=True)
    model: Mapped[str] = mapped_column(String(200))
    specs: Mapped[dict] = mapped_column(JSON, default=dict)
    spec_source_id: Mapped[int | None] = mapped_column(ForeignKey("data_sources.id"))
    spec_url: Mapped[str | None] = mapped_column(String(1000))  # manufacturer spec page, only if known
    spec_collected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    image_url: Mapped[str | None] = mapped_column(String(1000))
    verified: Mapped[bool] = mapped_column(Boolean, default=False)  # admin-reviewed → eligible
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    spec_source: Mapped[DataSource | None] = relationship()
    prices: Mapped[list["PriceRecord"]] = relationship(back_populates="component", order_by="PriceRecord.recorded_at")
    benchmarks: Mapped[list["BenchmarkRecord"]] = relationship(back_populates="component")
    images: Mapped[list["ComponentImage"]] = relationship(cascade="all, delete-orphan",
                                                          order_by="(ComponentImage.position, ComponentImage.id)")
    __table_args__ = (UniqueConstraint("category", "brand", "model"), Index("ix_comp_cat_active", "category", "active"))


class ComponentImage(Base):
    """An uploaded photo. The lowest position is the main image."""
    __tablename__ = "component_images"
    id: Mapped[int] = mapped_column(primary_key=True)
    component_id: Mapped[int] = mapped_column(ForeignKey("components.id", ondelete="CASCADE"), index=True)
    url: Mapped[str] = mapped_column(String(1000))
    position: Mapped[int] = mapped_column(Integer, default=0)
    created_by: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class PriceRecord(Base):
    __tablename__ = "price_records"
    id: Mapped[int] = mapped_column(primary_key=True)
    component_id: Mapped[int] = mapped_column(ForeignKey("components.id", ondelete="CASCADE"), index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    currency: Mapped[str] = mapped_column(String(3), default="BDT")
    source_id: Mapped[int] = mapped_column(ForeignKey("data_sources.id"))
    product_url: Mapped[str | None] = mapped_column(String(1000))
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    availability: Mapped[str | None] = mapped_column(String(30))  # only set when verified
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    outdated: Mapped[bool] = mapped_column(Boolean, default=False)
    created_by: Mapped[str | None] = mapped_column(String(200))
    component: Mapped[Component] = relationship(back_populates="prices")
    source: Mapped[DataSource] = relationship()


class BenchmarkRecord(Base):
    __tablename__ = "benchmark_records"
    id: Mapped[int] = mapped_column(primary_key=True)
    component_id: Mapped[int] = mapped_column(ForeignKey("components.id", ondelete="CASCADE"), index=True)
    benchmark: Mapped[str] = mapped_column(String(100))
    version: Mapped[str | None] = mapped_column(String(50))
    value: Mapped[float] = mapped_column(Float)
    unit: Mapped[str | None] = mapped_column(String(30))
    methodology: Mapped[str] = mapped_column(Text)  # required: no methodology, no benchmark
    source_id: Mapped[int] = mapped_column(ForeignKey("data_sources.id"))
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    component: Mapped[Component] = relationship(back_populates="benchmarks")
    source: Mapped[DataSource] = relationship()


class CompatibilityRule(Base):
    __tablename__ = "compatibility_rules"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(60), unique=True)  # maps to a check in engines/compat.py
    name: Mapped[str] = mapped_column(String(200))
    explanation: Mapped[str] = mapped_column(Text)
    severity: Mapped[str] = mapped_column(String(10), default="critical")  # critical|warning
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    source_ref: Mapped[str | None] = mapped_column(String(1000))


class ScoringWeight(Base):
    __tablename__ = "scoring_weights"
    id: Mapped[int] = mapped_column(primary_key=True)
    version: Mapped[int] = mapped_column(Integer, unique=True)
    workload: Mapped[float] = mapped_column(Float, default=0.45)
    value: Mapped[float] = mapped_column(Float, default=0.30)
    budget: Mapped[float] = mapped_column(Float, default=0.15)
    upgrade: Mapped[float] = mapped_column(Float, default=0.10)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Build(Base):
    __tablename__ = "builds"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: uuid.uuid4().hex)
    name: Mapped[str] = mapped_column(String(200))
    label: Mapped[str | None] = mapped_column(String(80))
    requirement: Mapped[dict] = mapped_column(JSON)
    total_price: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    formula_version: Mapped[str] = mapped_column(String(40))
    weights_version: Mapped[int | None] = mapped_column(Integer)
    # Immutable snapshot: components+specs+prices+sources, findings, power, scores.
    snapshot: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    items: Mapped[list["BuildComponent"]] = relationship(cascade="all, delete-orphan")


class BuildComponent(Base):
    __tablename__ = "build_components"
    id: Mapped[int] = mapped_column(primary_key=True)
    build_id: Mapped[str] = mapped_column(ForeignKey("builds.id", ondelete="CASCADE"), index=True)
    component_id: Mapped[int] = mapped_column(ForeignKey("components.id"))
    category: Mapped[str] = mapped_column(String(20))
    price_at_build: Mapped[Decimal] = mapped_column(Numeric(12, 2))


class AuditEvent(Base):
    __tablename__ = "audit_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    actor: Mapped[str] = mapped_column(String(255))
    action: Mapped[str] = mapped_column(String(60))
    entity: Mapped[str] = mapped_column(String(60))
    entity_id: Mapped[str | None] = mapped_column(String(60))
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
