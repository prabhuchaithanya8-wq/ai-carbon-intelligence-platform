"""Carbon calculation: CO2e = Activity Quantity x Emission Factor."""
from datetime import date
from sqlalchemy.orm import Session
from ..models.models import EmissionFactor

# Default seed factors (kgCO2e per unit). Replace/manage via DB + API later.
DEFAULT_FACTORS = [
    {"category": "Electricity", "factor_value": 0.82, "unit": "kWh", "scope": "Scope 2", "source": "CEA India grid avg", "methodology_version": "v1.0"},
    {"category": "Fuel", "factor_value": 2.31, "unit": "litre", "scope": "Scope 1", "source": "DEFRA petrol", "methodology_version": "v1.0"},
    {"category": "Transportation", "factor_value": 0.21, "unit": "km", "scope": "Scope 3", "source": "DEFRA car avg", "methodology_version": "v1.0"},
    {"category": "College Bus", "factor_value": 0.10, "unit": "km", "scope": "Scope 3", "source": "DEFRA bus", "methodology_version": "v1.0"},
    {"category": "Water", "factor_value": 0.0003, "unit": "litre", "scope": "Scope 3", "source": "DEFRA water", "methodology_version": "v1.0"},
    {"category": "Waste", "factor_value": 0.50, "unit": "kg", "scope": "Scope 3", "source": "EPA waste avg", "methodology_version": "v1.0"},
    {"category": "Food", "factor_value": 2.50, "unit": "meal", "scope": "Scope 3", "source": "Poore & Nemecek avg", "methodology_version": "v1.0"},
    {"category": "Flights", "factor_value": 0.25, "unit": "km", "scope": "Scope 3", "source": "DEFRA short-haul", "methodology_version": "v1.0"},
]


def seed_emission_factors(db: Session) -> None:
    if db.query(EmissionFactor).count() > 0:
        return
    for f in DEFAULT_FACTORS:
        db.add(EmissionFactor(**f))
    db.commit()


def get_factor(db: Session, category: str, on_date=None) -> EmissionFactor | None:
    """Return the factor version valid on a given date (null bounds = open).
    Latest valid_from wins. None if no version covers the date."""
    rows = db.query(EmissionFactor).filter(EmissionFactor.category == category).all()
    if not rows:
        return None
    if on_date is None:
        return rows[0]
    valid = [f for f in rows
             if (not f.valid_from or f.valid_from <= on_date)
             and (not f.valid_to or f.valid_to >= on_date)]
    if not valid:
        return None
    valid.sort(key=lambda f: (f.valid_from or date.min), reverse=True)
    return valid[0]


def calculate_co2e(quantity: float, factor_value: float) -> float:
    return round(float(quantity) * float(factor_value), 4)
