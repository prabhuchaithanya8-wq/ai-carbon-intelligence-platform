from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Optional
from datetime import datetime, date


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    confirm_password: str = Field(min_length=6, max_length=128)
    role: str = Field(pattern="^(PERSONAL_USER|INSTITUTIONAL_USER)$")
    organization_name: Optional[str] = None
    campus_name: Optional[str] = None
    building_name: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    organization_name: Optional[str] = None
    campus_name: Optional[str] = None
    building_name: Optional[str] = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=128)
    confirm_password: str = Field(min_length=6, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    avatar_path: Optional[str] = None

    class Config:
        from_attributes = True


TokenResponse.model_rebuild()


# --- Organization / Campus / Building ---
class OrganizationCreate(BaseModel):
    name: str = Field(min_length=2, max_length=255)


class OrganizationResponse(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class CampusCreate(BaseModel):
    name: str
    organization_id: int


class BuildingCreate(BaseModel):
    name: str
    campus_id: int
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class BuildingUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)

    @model_validator(mode="after")
    def check_coords(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be set together")
        return self


# --- Activities ---
class ActivityCreate(BaseModel):
    category: str
    quantity: float = Field(gt=0)
    unit: str
    date: date
    scope: str
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    notes: Optional[str] = None

    @model_validator(mode="after")
    def check_coords(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude and longitude must be set together")
        return self


class ActivityResponse(BaseModel):
    id: int
    category: str
    quantity: float
    unit: str
    date: date
    scope: str
    co2e: float
    notes: Optional[str] = None
    emission_factor_id: Optional[int] = None
    factor_value: Optional[float] = None
    factor_source: Optional[str] = None
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    class Config:
        from_attributes = True


class EmissionFactorResponse(BaseModel):
    id: int
    category: str
    factor_value: float
    unit: str
    scope: str
    source: Optional[str] = None
    methodology_version: Optional[str] = None
    valid_from: Optional[date] = None
    valid_to: Optional[date] = None

    class Config:
        from_attributes = True


# --- Targets ---
VALID_SCOPES = {"Scope 1", "Scope 2", "Scope 3"}
VALID_CATEGORIES = {"Electricity", "Fuel", "Transportation", "College Bus", "Water", "Waste", "Food", "Flights"}


class TargetCreate(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    baseline_emission: float = Field(ge=0)
    target_emission: float = Field(ge=0)
    start_date: date
    deadline: date
    scope: Optional[str] = None
    category: Optional[str] = None

    @model_validator(mode="after")
    def check_target(self):
        if self.deadline < self.start_date:
            raise ValueError("deadline must not be before start_date")
        if self.scope is not None and self.scope not in VALID_SCOPES:
            raise ValueError(f"scope must be one of {sorted(VALID_SCOPES)}")
        if self.category is not None and self.category not in VALID_CATEGORIES:
            raise ValueError(f"category must be one of {sorted(VALID_CATEGORIES)}")
        if self.target_emission > self.baseline_emission:
            raise ValueError("target_emission must not exceed baseline_emission for a reduction target")
        return self


class TargetUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=255)
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    baseline_emission: Optional[float] = Field(default=None, ge=0)
    target_emission: Optional[float] = Field(default=None, ge=0)
    start_date: Optional[date] = None
    deadline: Optional[date] = None
    scope: Optional[str] = None
    category: Optional[str] = None

    @model_validator(mode="after")
    def check_target(self):
        if self.start_date and self.deadline and self.deadline < self.start_date:
            raise ValueError("deadline must not be before start_date")
        if self.scope is not None and self.scope not in VALID_SCOPES:
            raise ValueError(f"scope must be one of {sorted(VALID_SCOPES)}")
        if self.category is not None and self.category not in VALID_CATEGORIES:
            raise ValueError(f"category must be one of {sorted(VALID_CATEGORIES)}")
        if (self.baseline_emission is not None and self.target_emission is not None
                and self.target_emission > self.baseline_emission):
            raise ValueError("target_emission must not exceed baseline_emission for a reduction target")
        return self


class TargetResponse(BaseModel):
    id: int
    title: str
    organization_id: Optional[int] = None
    campus_id: Optional[int] = None
    building_id: Optional[int] = None
    baseline_emission: float
    current_emission: float
    target_emission: float
    remaining_emission: float
    progress_percentage: float
    start_date: date
    deadline: date
    scope: Optional[str] = None
    category: Optional[str] = None
    status: str


# --- Emission factors ---
class FactorCreate(BaseModel):
    category: str = Field(min_length=2, max_length=100)
    factor_value: float = Field(gt=0)
    unit: str = Field(min_length=1, max_length=50)
    scope: str
    source: Optional[str] = None
    methodology_version: Optional[str] = "v1.0"
    valid_from: Optional[date] = None
    valid_to: Optional[date] = None

    @model_validator(mode="after")
    def check_factor(self):
        if self.scope not in VALID_SCOPES:
            raise ValueError(f"scope must be one of {sorted(VALID_SCOPES)}")
        if self.valid_from and self.valid_to and self.valid_to < self.valid_from:
            raise ValueError("valid_to must not be before valid_from")
        return self


class FactorUpdate(BaseModel):
    factor_value: Optional[float] = Field(default=None, gt=0)
    unit: Optional[str] = None
    scope: Optional[str] = None
    source: Optional[str] = None
    methodology_version: Optional[str] = None
    valid_from: Optional[date] = None
    valid_to: Optional[date] = None

    @model_validator(mode="after")
    def check_factor(self):
        if self.scope is not None and self.scope not in VALID_SCOPES:
            raise ValueError(f"scope must be one of {sorted(VALID_SCOPES)}")
        if self.valid_from and self.valid_to and self.valid_to < self.valid_from:
            raise ValueError("valid_to must not be before valid_from")
        return self
