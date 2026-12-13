from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Text, Date, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base


class Organization(Base):
    __tablename__ = "organizations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    campuses = relationship("Campus", back_populates="organization", cascade="all, delete-orphan")


class Campus(Base):
    __tablename__ = "campuses"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    organization = relationship("Organization", back_populates="campuses")
    buildings = relationship("Building", back_populates="campus", cascade="all, delete-orphan")


class Building(Base):
    __tablename__ = "buildings"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    campus_id = Column(Integer, ForeignKey("campuses.id"), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    campus = relationship("Campus", back_populates="buildings")


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="PERSONAL_USER")
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    campus_id = Column(Integer, ForeignKey("campuses.id"), nullable=True)
    building_id = Column(Integer, ForeignKey("buildings.id"), nullable=True)
    avatar_path = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    activities = relationship("Activity", back_populates="user")


class EmissionFactor(Base):
    __tablename__ = "emission_factors"
    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(100), nullable=False, index=True)
    factor_value = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    scope = Column(String(20), nullable=False)
    source = Column(String(255), nullable=True)
    methodology_version = Column(String(50), nullable=True, default="v1.0")
    valid_from = Column(Date, nullable=True)
    valid_to = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Activity(Base):
    __tablename__ = "activities"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category = Column(String(100), nullable=False, index=True)
    quantity = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    date = Column(Date, nullable=False)
    scope = Column(String(20), nullable=False)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    campus_id = Column(Integer, ForeignKey("campuses.id"), nullable=True)
    building_id = Column(Integer, ForeignKey("buildings.id"), nullable=True)
    emission_factor_id = Column(Integer, ForeignKey("emission_factors.id"), nullable=True)
    co2e = Column(Float, nullable=False, default=0.0)
    notes = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="activities")


class CarbonTarget(Base):
    __tablename__ = "carbon_targets"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    campus_id = Column(Integer, ForeignKey("campuses.id"), nullable=True)
    building_id = Column(Integer, ForeignKey("buildings.id"), nullable=True)
    title = Column(String(255), nullable=False)
    baseline_emission = Column(Float, nullable=False)
    target_emission = Column(Float, nullable=False)
    start_date = Column(Date, nullable=False)
    deadline = Column(Date, nullable=False)
    scope = Column(String(20), nullable=True)
    category = Column(String(100), nullable=True)
    status = Column(String(20), nullable=False, default="active")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User")


class AIAnomalyRun(Base):
    __tablename__ = "ai_anomaly_runs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    model_version = Column(String(100), nullable=False, default="IsolationForest")
    n_rows = Column(Integer, nullable=False, default=0)
    inputs_json = Column(Text, nullable=True)
    results_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class AIForecastRun(Base):
    __tablename__ = "ai_forecast_runs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    model_version = Column(String(100), nullable=False, default="HistGradientBoostingRegressor")
    factor_value = Column(Float, nullable=True)
    n_rows = Column(Integer, nullable=False, default=0)
    inputs_json = Column(Text, nullable=True)
    results_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")


class Alert(Base):
    __tablename__ = "alerts"
    __table_args__ = (UniqueConstraint("user_id", "key", name="uq_alert_user_key"),)
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    key = Column(String(100), nullable=False)
    severity = Column(String(20), nullable=False, default="medium")
    title = Column(String(255), nullable=False)
    detail = Column(Text, nullable=True)
    link = Column(String(100), nullable=True)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")
