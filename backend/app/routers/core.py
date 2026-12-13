from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func
from sqlalchemy.orm import Session
import json
import numpy as np
from ..database import get_db
from ..models.models import Organization, Campus, Building, EmissionFactor, Activity, CarbonTarget, User, AIAnomalyRun, AIForecastRun, Alert
from ..schemas.schemas import EmissionFactorResponse, ActivityCreate, ActivityResponse, TargetCreate, TargetUpdate, TargetResponse, FactorCreate, FactorUpdate, BuildingUpdate
from ..auth.dependencies import get_current_user
from ..services import carbon_service
from datetime import date, timedelta

router = APIRouter(prefix="/api", tags=["core"])

# Category -> expected unit must match the factor table; generous sanity caps.
SUSPICIOUS_MAX = {
    "Electricity": 100000, "Fuel": 10000, "Transportation": 5000,
    "College Bus": 2000, "Water": 1000000, "Waste": 10000,
    "Food": 500, "Flights": 20000,
}


def _validate_activity_payload(db: Session, user_id: int, payload: ActivityCreate, exclude_id: int | None = None) -> EmissionFactor:
    factor = carbon_service.get_factor(db, payload.category, payload.date)
    if not factor:
        raise HTTPException(status_code=422, detail=f"No emission factor for '{payload.category}' valid on {payload.date}. Valid: {sorted(SUSPICIOUS_MAX)}")
    if payload.unit != factor.unit:
        raise HTTPException(status_code=422, detail=f"Unit '{payload.unit}' does not match expected '{factor.unit}' for {payload.category}")
    cap = SUSPICIOUS_MAX.get(payload.category)
    if cap is not None and payload.quantity > cap:
        raise HTTPException(status_code=422, detail=f"Quantity {payload.quantity} looks suspicious for {payload.category} (max {cap} {payload.unit})")
    dup = db.query(Activity).filter(
        Activity.user_id == user_id,
        Activity.category == payload.category,
        Activity.quantity == payload.quantity,
        Activity.unit == payload.unit,
        Activity.date == payload.date,
        Activity.scope == payload.scope,
    )
    if exclude_id is not None:
        dup = dup.filter(Activity.id != exclude_id)
    if dup.first():
        raise HTTPException(status_code=422, detail="Possible duplicate: an identical activity record already exists")
    return factor


@router.get("/emission-factors", response_model=list[EmissionFactorResponse])
def list_factors(db: Session = Depends(get_db), _user=Depends(get_current_user)):
    return db.query(EmissionFactor).all()


@router.post("/activities", response_model=ActivityResponse, status_code=201)
def create_activity(payload: ActivityCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    factor = _validate_activity_payload(db, user.id, payload)
    co2e = carbon_service.calculate_co2e(payload.quantity, factor.factor_value)
    activity = Activity(
        user_id=user.id,
        category=payload.category,
        quantity=payload.quantity,
        unit=payload.unit,
        date=payload.date,
        scope=payload.scope,
        organization_id=payload.organization_id or user.organization_id,
        campus_id=payload.campus_id or user.campus_id,
        building_id=payload.building_id or user.building_id,
        emission_factor_id=factor.id if factor else None,
        co2e=co2e,
        notes=payload.notes,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)
    activity.factor_value = factor.factor_value
    activity.factor_source = factor.source
    return activity


@router.get("/activities", response_model=list[ActivityResponse])
def list_activities(skip: int = 0, limit: int = 200, db: Session = Depends(get_db), user=Depends(get_current_user), response: Response = None):
    skip = max(0, skip)
    limit = max(1, min(limit, 500))
    base = db.query(Activity).filter(Activity.user_id == user.id)
    total = base.count()
    acts = base.order_by(Activity.date.desc()).offset(skip).limit(limit).all()
    fmap = {f.id: f for f in db.query(EmissionFactor).all()}
    for a in acts:
        f = fmap.get(a.emission_factor_id)
        a.factor_value = f.factor_value if f else None
        a.factor_source = f.source if f else None
    if response is not None:
        response.headers["X-Total-Count"] = str(total)
    return acts


def _owned_activity(db: Session, user_id: int, activity_id: int) -> Activity:
    a = db.query(Activity).filter(Activity.id == activity_id, Activity.user_id == user_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Activity not found")
    return a


@router.put("/activities/{activity_id}", response_model=ActivityResponse)
def update_activity(activity_id: int, payload: ActivityCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = _owned_activity(db, user.id, activity_id)
    factor = _validate_activity_payload(db, user.id, payload, exclude_id=activity_id)
    a.category = payload.category
    a.quantity = payload.quantity
    a.unit = payload.unit
    a.date = payload.date
    a.scope = payload.scope
    a.organization_id = payload.organization_id or user.organization_id
    a.campus_id = payload.campus_id or user.campus_id
    a.building_id = payload.building_id or user.building_id
    a.emission_factor_id = factor.id
    a.co2e = carbon_service.calculate_co2e(payload.quantity, factor.factor_value)
    a.notes = payload.notes
    if payload.latitude is not None and payload.longitude is not None:
        a.latitude = payload.latitude
        a.longitude = payload.longitude
    db.commit()
    db.refresh(a)
    a.factor_value = factor.factor_value
    a.factor_source = factor.source
    return a


@router.delete("/activities/{activity_id}")
def delete_activity(activity_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    a = _owned_activity(db, user.id, activity_id)
    db.delete(a)
    db.commit()
    return {"message": "Activity deleted"}


@router.get("/organizations")
def list_organizations(db: Session = Depends(get_db), _user=Depends(get_current_user)):
    orgs = db.query(Organization).all()
    out = []
    for o in orgs:
        out.append({
            "id": o.id, "name": o.name,
            "campuses": [{"id": c.id, "name": c.name,
                           "buildings": [{"id": b.id, "name": b.name, "latitude": b.latitude, "longitude": b.longitude} for b in c.buildings]} for c in o.campuses],
        })
    return out


@router.put("/buildings/{building_id}")
def update_building(building_id: int, payload: BuildingUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Set building name/coordinates. Institutional users may edit buildings in
    their own organization; personal users only their assigned building."""
    b = db.query(Building).filter(Building.id == building_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Building not found")
    camp = db.query(Campus).filter(Campus.id == b.campus_id).first()
    if user.role == "INSTITUTIONAL_USER":
        if not user.organization_id or not camp or camp.organization_id != user.organization_id:
            raise HTTPException(status_code=403, detail="Building is outside your organization")
    else:
        if user.building_id != b.id:
            raise HTTPException(status_code=403, detail="You can only edit your assigned building")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(b, k, v)
    db.commit()
    db.refresh(b)
    return {"id": b.id, "name": b.name, "campus_id": b.campus_id, "latitude": b.latitude, "longitude": b.longitude}


@router.get("/analytics/summary")
def analytics_summary(db: Session = Depends(get_db), user=Depends(get_current_user)):
    acts = db.query(Activity).filter(Activity.user_id == user.id).all()
    total = round(sum(a.co2e for a in acts), 2)
    by_category: dict[str, float] = {}
    by_scope: dict[str, float] = {}
    for a in acts:
        by_category[a.category] = round(by_category.get(a.category, 0) + a.co2e, 2)
        by_scope[a.scope] = round(by_scope.get(a.scope, 0) + a.co2e, 2)
    major = max(by_category, key=by_category.get) if by_category else None
    return {"total_co2e": total, "count": len(acts), "by_category": by_category, "by_scope": by_scope, "major_source": major}


@router.get("/analytics/institutional")
def institutional_analytics(days: int = 0, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Org-wide aggregation: buildings, campuses, categories, scopes + daily trend.
    days = lookback window (7/30/90/365); 0 = all time. Capped at 366."""
    if user.role != "INSTITUTIONAL_USER":
        raise HTTPException(status_code=403, detail="Institutional users only")
    if not user.organization_id:
        raise HTTPException(status_code=422, detail="No organization linked to this account")
    days = max(0, min(int(days or 0), 366))
    org = db.query(Organization).filter(Organization.id == user.organization_id).first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    member_ids = [u.id for u in db.query(User).filter(User.organization_id == org.id).all()]
    acts = db.query(Activity).filter(Activity.user_id.in_(member_ids)).all() if member_ids else []
    if days > 0:
        cutoff = date.today() - timedelta(days=days - 1)
        acts = [a for a in acts if a.date >= cutoff]

    bnames, cnames = {}, {}
    for camp in org.campuses:
        cnames[camp.id] = camp.name
        for b in camp.buildings:
            bnames[b.id] = (b.name, camp.name)

    btot: dict = {}
    ctot: dict = {}
    by_category: dict[str, float] = {}
    by_scope: dict[str, float] = {}
    for a in acts:
        by_category[a.category] = round(by_category.get(a.category, 0) + a.co2e, 2)
        by_scope[a.scope] = round(by_scope.get(a.scope, 0) + a.co2e, 2)
        if a.building_id in bnames:
            b = btot.setdefault(a.building_id, {"co2e": 0.0, "count": 0})
            b["co2e"] = round(b["co2e"] + a.co2e, 2)
            b["count"] += 1
        if a.campus_id in cnames:
            c_ = ctot.setdefault(a.campus_id, {"co2e": 0.0, "count": 0})
            c_["co2e"] = round(c_["co2e"] + a.co2e, 2)
            c_["count"] += 1

    buildings = [
        {"id": bid, "name": bnames[bid][0], "campus": bnames[bid][1], **btot.get(bid, {"co2e": 0.0, "count": 0})}
        for bid in bnames
    ]
    buildings.sort(key=lambda x: x["co2e"], reverse=True)
    campuses = [
        {"id": cid, "name": cnames[cid], **ctot.get(cid, {"co2e": 0.0, "count": 0})}
        for cid in cnames
    ]
    campuses.sort(key=lambda x: x["co2e"], reverse=True)

    span = days if days > 0 else 30
    window = [date.today() - timedelta(days=i) for i in range(span - 1, -1, -1)]
    per_day: dict[str, float] = {d.isoformat(): 0.0 for d in window}
    for a in acts:
        key = a.date.isoformat() if hasattr(a.date, "isoformat") else str(a.date)
        if key in per_day:
            per_day[key] = round(per_day[key] + a.co2e, 2)
    trend = [{"date": k, "co2e": v} for k, v in per_day.items()]

    total = round(sum(a.co2e for a in acts), 2)
    return {
        "organization": org.name,
        "total_co2e": total,
        "activity_count": len(acts),
        "building_count": len(bnames),
        "major_source": max(by_category, key=by_category.get) if by_category else None,
        "top_building": buildings[0]["name"] if buildings and buildings[0]["co2e"] > 0 else None,
        "buildings": buildings,
        "campuses": campuses,
        "by_category": by_category,
        "by_scope": by_scope,
        "trend": trend,
    }


@router.get("/ai/models")
def ai_models(_user=Depends(get_current_user)):
    from ..services import anomaly_service, forecasting_service
    return {"anomaly": anomaly_service.model_info(), "forecast": forecasting_service.model_info()}


@router.post("/ai/anomaly")
def ai_anomaly(payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from ..services import anomaly_service
    features = payload.get("features", [])
    try:
        result = anomaly_service.detect_anomaly(features)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if result.get("available"):
        db.add(AIAnomalyRun(
            user_id=user.id,
            model_version=anomaly_service.model_info().get("model_type", "IsolationForest"),
            n_rows=len(features),
            inputs_json=json.dumps(features),
            results_json=json.dumps(result.get("results", [])),
        ))
        db.commit()
    return result


@router.post("/ai/forecast")
def ai_forecast(payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from ..services import forecasting_service
    features = payload.get("features", [])
    factor_value = payload.get("factor_value", 0.82)
    try:
        result = forecasting_service.forecast(features, factor_value)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if result.get("available"):
        db.add(AIForecastRun(
            user_id=user.id,
            model_version=forecasting_service.model_info().get("model_type", "HistGradientBoostingRegressor"),
            factor_value=float(factor_value),
            n_rows=len(features),
            inputs_json=json.dumps(features),
            results_json=json.dumps(result.get("results", [])),
        ))
        db.commit()
    return result


@router.get("/ai/history")
def ai_history(kind: str = "anomaly", limit: int = 10, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    limit = max(1, min(int(limit or 10), 100))

    def ser(r, extra=None):
        import datetime as _dt
        d = {
            "id": r.id,
            "created_at": r.created_at.isoformat() if isinstance(r.created_at, _dt.datetime) else str(r.created_at),
            "model_version": r.model_version,
            "n_rows": r.n_rows,
            "results": json.loads(r.results_json or "[]"),
        }
        if extra:
            d.update(extra)
        return d

    if kind == "forecast":
        rows = db.query(AIForecastRun).filter(AIForecastRun.user_id == user.id).order_by(AIForecastRun.id.desc()).limit(limit).all()
        return [ser(r, {"factor_value": r.factor_value}) for r in rows]
    if kind == "anomaly":
        rows = db.query(AIAnomalyRun).filter(AIAnomalyRun.user_id == user.id).order_by(AIAnomalyRun.id.desc()).limit(limit).all()
        return [ser(r) for r in rows]
    raise HTTPException(status_code=422, detail="kind must be 'anomaly' or 'forecast'")


# ---------------- Targets ----------------

def _check_target_scope_ids(db: Session, org_id, campus_id, building_id) -> None:
    if org_id is not None and not db.query(Organization).filter(Organization.id == org_id).first():
        raise HTTPException(status_code=422, detail=f"Organization {org_id} not found")
    if campus_id is not None:
        camp = db.query(Campus).filter(Campus.id == campus_id).first()
        if not camp:
            raise HTTPException(status_code=422, detail=f"Campus {campus_id} not found")
        if org_id is not None and camp.organization_id != org_id:
            raise HTTPException(status_code=422, detail="Campus does not belong to the given organization")
    if building_id is not None:
        bld = db.query(Building).filter(Building.id == building_id).first()
        if not bld:
            raise HTTPException(status_code=422, detail=f"Building {building_id} not found")
        if campus_id is not None and bld.campus_id != campus_id:
            raise HTTPException(status_code=422, detail="Building does not belong to the given campus")


def _target_progress(db: Session, user_id: int, t: CarbonTarget) -> dict:
    q = db.query(Activity).filter(Activity.user_id == user_id)
    if t.category:
        q = q.filter(Activity.category == t.category)
    if t.scope:
        q = q.filter(Activity.scope == t.scope)
    if t.organization_id is not None:
        q = q.filter(Activity.organization_id == t.organization_id)
    if t.campus_id is not None:
        q = q.filter(Activity.campus_id == t.campus_id)
    if t.building_id is not None:
        q = q.filter(Activity.building_id == t.building_id)
    if t.start_date:
        # Normalize through SQLite datetime(): server defaults store
        # "YYYY-MM-DD HH:MM:SS" while bound params carry microseconds, which
        # breaks plain >= string comparison for same-second rows.
        q = q.filter(func.datetime(Activity.created_at) >= func.datetime(str(t.start_date)))
    current = round(sum(a.co2e for a in q.all()), 2)
    baseline, goal = float(t.baseline_emission), float(t.target_emission)
    if baseline == goal:
        progress = 100.0 if current <= goal else 0.0
    else:
        progress = max(0.0, min(100.0, (baseline - current) / (baseline - goal) * 100))
    remaining = round(max(0.0, current - goal), 2)
    status = "completed" if current <= goal else ("overdue" if date.today() > t.deadline else "active")
    return {
        "id": t.id, "title": t.title,
        "organization_id": t.organization_id, "campus_id": t.campus_id, "building_id": t.building_id,
        "baseline_emission": baseline, "current_emission": current, "target_emission": goal,
        "remaining_emission": remaining, "progress_percentage": round(progress, 1),
        "start_date": t.start_date, "deadline": t.deadline,
        "scope": t.scope, "category": t.category, "status": status,
    }


def _owned_target(db: Session, user_id: int, target_id: int) -> CarbonTarget:
    t = db.query(CarbonTarget).filter(CarbonTarget.id == target_id, CarbonTarget.user_id == user_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Target not found")
    return t


@router.get("/targets", response_model=list[TargetResponse])
def list_targets(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    targets = db.query(CarbonTarget).filter(CarbonTarget.user_id == user.id).order_by(CarbonTarget.deadline.asc()).all()
    return [_target_progress(db, user.id, t) for t in targets]


@router.post("/targets", response_model=TargetResponse, status_code=201)
def create_target(payload: TargetCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    data = payload.model_dump()
    if user.role == "PERSONAL_USER":
        data["organization_id"] = data["campus_id"] = data["building_id"] = None
    else:
        _check_target_scope_ids(db, data["organization_id"], data["campus_id"], data["building_id"])
    t = CarbonTarget(user_id=user.id, status="active", **data)
    db.add(t)
    db.commit()
    db.refresh(t)
    return _target_progress(db, user.id, t)


@router.get("/targets/{target_id}", response_model=TargetResponse)
def get_target(target_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _target_progress(db, user.id, _owned_target(db, user.id, target_id))


@router.put("/targets/{target_id}", response_model=TargetResponse)
def update_target(target_id: int, payload: TargetUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = _owned_target(db, user.id, target_id)
    data = payload.model_dump(exclude_unset=True)
    if user.role == "PERSONAL_USER":
        data.pop("organization_id", None)
        data.pop("campus_id", None)
        data.pop("building_id", None)
    else:
        _check_target_scope_ids(
            db,
            data.get("organization_id", t.organization_id),
            data.get("campus_id", t.campus_id),
            data.get("building_id", t.building_id),
        )
    merged_baseline = data.get("baseline_emission", t.baseline_emission)
    merged_goal = data.get("target_emission", t.target_emission)
    if merged_goal > merged_baseline:
        raise HTTPException(status_code=422, detail="target_emission must not exceed baseline_emission for a reduction target")
    merged_start = data.get("start_date", t.start_date)
    merged_deadline = data.get("deadline", t.deadline)
    if merged_deadline < merged_start:
        raise HTTPException(status_code=422, detail="deadline must not be before start_date")
    for k, v in data.items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return _target_progress(db, user.id, t)


@router.delete("/targets/{target_id}")
def delete_target(target_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = _owned_target(db, user.id, target_id)
    db.delete(t)
    db.commit()
    return {"message": "Target deleted"}


# ---------------- Hotspots (ranked from real data) ----------------

@router.get("/hotspots")
def hotspots(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role == "INSTITUTIONAL_USER" and user.organization_id:
        member_ids = [u.id for u in db.query(User).filter(User.organization_id == user.organization_id).all()]
        acts = db.query(Activity).filter(Activity.user_id.in_(member_ids)).all() if member_ids else []
        scope_label = "organization"
    else:
        acts = db.query(Activity).filter(Activity.user_id == user.id).all()
        scope_label = "personal"

    total = round(sum(a.co2e for a in acts), 2)
    by_category: dict[str, dict] = {}
    by_scope: dict[str, dict] = {}
    by_building: dict[int, dict] = {}
    bnames: dict[int, str] = {}
    for a in acts:
        c = by_category.setdefault(a.category, {"co2e": 0.0, "count": 0})
        c["co2e"] = round(c["co2e"] + a.co2e, 2)
        c["count"] += 1
        s = by_scope.setdefault(a.scope, {"co2e": 0.0, "count": 0})
        s["co2e"] = round(s["co2e"] + a.co2e, 2)
        s["count"] += 1
        if a.building_id is not None:
            b = by_building.setdefault(a.building_id, {"co2e": 0.0, "count": 0})
            b["co2e"] = round(b["co2e"] + a.co2e, 2)
            b["count"] += 1

    if by_building:
        for b in db.query(Building).filter(Building.id.in_(list(by_building))).all():
            bnames[b.id] = b.name

    def ranked(d, name_key="name"):
        out = [{name_key: k, **v, "share": round(v["co2e"] / total * 100, 1) if total else 0} for k, v in d.items()]
        out.sort(key=lambda x: x["co2e"], reverse=True)
        return out

    buildings = []
    for bid, v in by_building.items():
        b = db.query(Building).filter(Building.id == bid).first()
        buildings.append({
            "id": bid, "name": bnames.get(bid, f"Building {bid}"),
            "campus_id": b.campus_id if b else None,
            "latitude": b.latitude if b else None,
            "longitude": b.longitude if b else None,
            "co2e": v["co2e"], "count": v["count"],
            "share": round(v["co2e"] / total * 100, 1) if total else 0,
        })
    buildings.sort(key=lambda x: x["co2e"], reverse=True)

    # zero-fill org buildings with no activity so clean buildings rank as Low
    if scope_label == "organization" and user.organization_id:
        seen = {b["id"] for b in buildings}
        for camp in db.query(Campus).filter(Campus.organization_id == user.organization_id).all():
            for b in db.query(Building).filter(Building.campus_id == camp.id).all():
                if b.id not in seen:
                    buildings.append({
                        "id": b.id, "name": b.name, "campus_id": b.campus_id,
                        "latitude": b.latitude, "longitude": b.longitude,
                        "co2e": 0.0, "count": 0, "share": 0,
                    })
        buildings.sort(key=lambda x: x["co2e"], reverse=True)

    top_activities = sorted(
        ({"id": a.id, "category": a.category, "date": str(a.date), "quantity": a.quantity,
          "unit": a.unit, "scope": a.scope, "co2e": a.co2e} for a in acts),
        key=lambda x: x["co2e"], reverse=True,
    )[:10]

    return {
        "scope": scope_label,
        "total_co2e": total,
        "activity_count": len(acts),
        "categories": ranked(by_category),
        "scopes": ranked(by_scope),
        "buildings": buildings,
        "top_activities": top_activities,
    }


# ---------------- Recommendations (rule engine + rationale) ----------------

@router.get("/recommendations")
def recommendations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from ..services import recommendation_service
    if user.role == "INSTITUTIONAL_USER" and user.organization_id:
        member_ids = [u.id for u in db.query(User).filter(User.organization_id == user.organization_id).all()]
        acts = db.query(Activity).filter(Activity.user_id.in_(member_ids)).all() if member_ids else []
    else:
        acts = db.query(Activity).filter(Activity.user_id == user.id).all()

    total = round(sum(a.co2e for a in acts), 2)
    by_category: dict[str, float] = {}
    for a in acts:
        by_category[a.category] = round(by_category.get(a.category, 0) + a.co2e, 2)

    DAY = 86400000
    import time
    now = time.time() * 1000
    def to_ms(d):
        try:
            import datetime as _dt
            return _dt.datetime(d.year, d.month, d.day).timestamp() * 1000
        except Exception:
            return 0
    last7 = sum(a.co2e for a in acts if now - 7 * DAY <= to_ms(a.date) <= now + DAY)
    prev7 = sum(a.co2e for a in acts if now - 14 * DAY <= to_ms(a.date) < now - 7 * DAY)
    delta = ((last7 - prev7) / prev7 * 100) if prev7 > 0 else None

    targets = [_target_progress(db, user.id, t) for t in db.query(CarbonTarget).filter(CarbonTarget.user_id == user.id).all()]

    top_building = None
    if user.role == "INSTITUTIONAL_USER":
        btot: dict[int, float] = {}
        for a in acts:
            if a.building_id is not None:
                btot[a.building_id] = btot.get(a.building_id, 0) + a.co2e
        if btot:
            top_id = max(btot, key=btot.get)
            b = db.query(Building).filter(Building.id == top_id).first()
            top_building = b.name if b else f"Building {top_id}"

    recs = recommendation_service.generate(total, by_category, delta, targets, top_building, len(acts))
    return {"recommendations": recs}


# ---------------- Emission-factor management ----------------

@router.post("/emission-factors", response_model=EmissionFactorResponse, status_code=201)
def create_factor(payload: FactorCreate, db: Session = Depends(get_db), _user=Depends(get_current_user)):
    if db.query(EmissionFactor).filter(EmissionFactor.category == payload.category).first():
        raise HTTPException(status_code=400, detail=f"Factor for '{payload.category}' already exists")
    f = EmissionFactor(**payload.model_dump())
    db.add(f)
    db.commit()
    db.refresh(f)
    return f


@router.put("/emission-factors/{factor_id}", response_model=EmissionFactorResponse)
def update_factor(factor_id: int, payload: FactorUpdate, db: Session = Depends(get_db), _user=Depends(get_current_user)):
    f = db.query(EmissionFactor).filter(EmissionFactor.id == factor_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Emission factor not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(f, k, v)
    db.commit()
    db.refresh(f)
    return f


@router.delete("/emission-factors/{factor_id}")
def delete_factor(factor_id: int, db: Session = Depends(get_db), _user=Depends(get_current_user)):
    f = db.query(EmissionFactor).filter(EmissionFactor.id == factor_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Emission factor not found")
    if db.query(Activity).filter(Activity.emission_factor_id == f.id).first():
        raise HTTPException(status_code=400, detail="Factor is used by activity records and cannot be deleted")
    db.delete(f)
    db.commit()
    return {"message": "Emission factor deleted"}


# ---------------- Auto forecast from own history (trend projection) ----------------

@router.get("/ai/forecast-auto")
def forecast_auto(days: int = 7, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    days = max(1, min(30, days))
    acts = db.query(Activity).filter(Activity.user_id == user.id).order_by(Activity.date.asc()).all()
    per_day: dict[str, float] = {}
    for a in acts:
        key = a.date.isoformat() if hasattr(a.date, "isoformat") else str(a.date)
        per_day[key] = round(per_day.get(key, 0) + a.co2e, 2)
    hist = sorted(per_day.items())
    nz = [(d, v) for d, v in hist if v > 0]
    if len(nz) < 1:
        raise HTTPException(status_code=422, detail="No emission history yet. Log at least one activity day first.")
    if len(nz) == 1:
        # Single data point: no trend to fit — repeat last value flat.
        slope, intercept, r2 = 0.0, nz[0][1], 0.0
        confidence = "Only one active day found, so this repeats your last value — log more days for a real trend."
    else:
        xs = np.arange(len(nz), dtype=float)
        ys = np.array([v for _, v in nz], dtype=float)
        slope, intercept = np.polyfit(xs, ys, 1)
        pred = slope * xs + intercept
        ss_res = float(np.sum((ys - pred) ** 2))
        ss_tot = float(np.sum((ys - ys.mean()) ** 2))
        r2 = round(1 - ss_res / ss_tot, 3) if ss_tot > 0 else 0.0
        confidence = (
            "Solid history — projection follows your fitted trend." if len(nz) >= 5
            else f"Only {len(nz)} active days — treat this as a rough early projection and keep logging."
        )
    last_date = nz[-1][0]
    results = []
    for i in range(1, days + 1):
        val = max(0.0, round(float(slope * (len(nz) - 1 + i) + intercept), 2))
        results.append({"day": f"+{i}d", "predicted_co2e": val})
    direction = "rising" if slope > 0.01 else ("falling" if slope < -0.01 else "stable")
    return {
        "available": True,
        "method": "trend-projection-v1",
        "model_version": "trend-projection-v1",
        "horizon_days": days,
        "history_days": len(nz),
        "last_history_date": last_date,
        "r_squared": r2,
        "results": results,
        "explanation": (
            f"Linear projection from your last {len(nz)} active days (R²={r2}). "
            f"Your daily emissions trend is {direction} (slope {slope:+.2f} kg/day). "
            f"{confidence}"
        ),
    }


# ---------------- Alerts (rule-based, stored, per user) ----------------

def _evaluate_alerts(db: Session, user: User) -> list:
    """Current alert states derived from live data (targets, trends, AI runs)."""
    out = []
    today = date.today()
    for t in db.query(CarbonTarget).filter(CarbonTarget.user_id == user.id).all():
        p = _target_progress(db, user.id, t)
        if p["status"] == "overdue":
            out.append({"key": f"target-overdue-{t.id}", "severity": "high",
                        "title": f"Target overdue: {t.title}",
                        "detail": f"Deadline {t.deadline} passed at {p['progress_percentage']}% ({p['remaining_emission']} kg left to cut).",
                        "link": "targets"})
        elif p["status"] == "active" and (t.deadline - today).days <= 7:
            out.append({"key": f"target-due-{t.id}", "severity": "medium",
                        "title": f"Target due soon: {t.title}",
                        "detail": f"Deadline {t.deadline} with {p['remaining_emission']} kg remaining.",
                        "link": "targets"})
        elif p["status"] == "completed":
            out.append({"key": f"target-done-{t.id}", "severity": "low",
                        "title": f"Target completed: {t.title}",
                        "detail": "Goal reached — set a follow-up target to keep momentum.",
                        "link": "targets"})

    acts = db.query(Activity).filter(Activity.user_id == user.id).all()
    last7 = sum(a.co2e for a in acts if today - timedelta(days=7) <= a.date <= today)
    prev7 = sum(a.co2e for a in acts if today - timedelta(days=14) <= a.date < today - timedelta(days=7))
    if prev7 > 0 and last7 > 0 and (last7 - prev7) / prev7 > 0.2:
        out.append({"key": "trend-spike", "severity": "high",
                    "title": "Emission spike this week",
                    "detail": f"Last 7 days ({last7:.1f} kg) are {((last7 - prev7) / prev7 * 100):.0f}% above the prior week ({prev7:.1f} kg).",
                    "link": "insights"})

    run = db.query(AIAnomalyRun).filter(AIAnomalyRun.user_id == user.id).order_by(AIAnomalyRun.id.desc()).first()
    if run:
        try:
            highs = [r for r in json.loads(run.results_json or "[]") if r.get("severity") == "high"]
        except Exception:
            highs = []
        if highs:
            top = (highs[0].get("top_contributors") or [{}])[0].get("feature", "unknown reading")
            out.append({"key": f"anomaly-high-{run.id}", "severity": "high",
                        "title": "High-severity anomaly detected",
                        "detail": f"{len(highs)} high-risk pattern(s); top driver: {top}. Review AI Insights.",
                        "link": "insights"})
    return out


def _ser_alert(r) -> dict:
    return {"id": r.id, "key": r.key, "severity": r.severity, "title": r.title,
            "detail": r.detail, "link": r.link, "is_read": r.is_read,
            "created_at": r.created_at.isoformat() if hasattr(r.created_at, "isoformat") else str(r.created_at)}


@router.get("/alerts")
def list_alerts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    fresh = _evaluate_alerts(db, user)
    fresh_keys = {a["key"] for a in fresh}
    for a in fresh:
        ex = db.query(Alert).filter(Alert.user_id == user.id, Alert.key == a["key"]).first()
        if ex:
            ex.severity, ex.title, ex.detail, ex.link = a["severity"], a["title"], a["detail"], a["link"]
        else:
            db.add(Alert(user_id=user.id, **a))
    # drop resolved states so the list always reflects reality
    stale_q = db.query(Alert).filter(Alert.user_id == user.id)
    if fresh_keys:
        stale_q = stale_q.filter(~Alert.key.in_(fresh_keys))
    stale_q.delete(synchronize_session=False)
    db.commit()
    rows = db.query(Alert).filter(Alert.user_id == user.id).order_by(Alert.is_read.asc(), Alert.id.desc()).limit(50).all()
    return [_ser_alert(r) for r in rows]


@router.put("/alerts/read-all")
def read_all_alerts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.query(Alert).filter(Alert.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"message": "All alerts marked as read"}


@router.put("/alerts/{alert_id}/read")
def read_alert(alert_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Alert not found")
    r.is_read = True
    db.commit()
    return {"message": "Alert marked as read"}


@router.delete("/alerts/{alert_id}")
def delete_alert(alert_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Alert not found")
    db.delete(r)
    db.commit()
    return {"message": "Alert deleted"}


# ---------------- Reports ----------------

@router.get("/reports/summary")
def report_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    acts = db.query(Activity).filter(Activity.user_id == user.id).order_by(Activity.date.asc()).all()
    total = round(sum(a.co2e for a in acts), 2)
    by_category: dict[str, float] = {}
    by_scope: dict[str, float] = {}
    for a in acts:
        by_category[a.category] = round(by_category.get(a.category, 0) + a.co2e, 2)
        by_scope[a.scope] = round(by_scope.get(a.scope, 0) + a.co2e, 2)
    targets = [_target_progress(db, user.id, t) for t in db.query(CarbonTarget).filter(CarbonTarget.user_id == user.id).all()]
    top = sorted(({"category": a.category, "date": str(a.date), "quantity": a.quantity, "unit": a.unit, "scope": a.scope, "co2e": a.co2e} for a in acts), key=lambda x: x["co2e"], reverse=True)[:10]
    return {
        "user": {"full_name": user.full_name, "email": user.email, "role": user.role},
        "total_co2e": total,
        "activity_count": len(acts),
        "major_source": max(by_category, key=by_category.get) if by_category else None,
        "by_category": by_category,
        "by_scope": by_scope,
        "targets": targets,
        "top_activities": top,
    }


@router.get("/reports/activities.csv")
def export_activities_csv(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    import csv
    import io
    acts = db.query(Activity).filter(Activity.user_id == user.id).order_by(Activity.date.desc()).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["date", "category", "quantity", "unit", "scope", "co2e_kg", "notes"])
    for a in acts:
        w.writerow([a.date, a.category, a.quantity, a.unit, a.scope, a.co2e, a.notes or ""])
    return Response(
        content=buf.getvalue(), media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=carbon_activities.csv"},
    )


@router.get("/reports/summary.pdf")
def export_summary_pdf(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    try:
        from fpdf import FPDF
    except ImportError:
        raise HTTPException(status_code=501, detail="PDF export needs the 'fpdf2' package. Install it with: pip install fpdf2")
    data = report_summary(db, user)
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_text_color(22, 163, 74)
    pdf.cell(0, 10, "Carbon Footprint Report", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 11)
    pdf.set_text_color(60, 60, 60)
    pdf.cell(0, 8, f"{data['user']['full_name']} ({data['user']['email']}) - {data['user']['role']}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    pdf.set_font("Helvetica", "B", 12)
    pdf.set_text_color(0, 0, 0)
    pdf.cell(0, 8, f"Total CO2e: {data['total_co2e']} kg  |  Activities: {data['activity_count']}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 8, f"Major source: {data['major_source'] or '-'}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    pdf.cell(0, 8, "By category:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 11)
    for k, v in data["by_category"].items():
        pdf.cell(0, 7, f"  - {k}: {v} kg", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "By scope:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 11)
    for k, v in data["by_scope"].items():
        pdf.cell(0, 7, f"  - {k}: {v} kg", new_x="LMARGIN", new_y="NEXT")
    if data["targets"]:
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 8, "Targets:", new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", "", 11)
        for t in data["targets"]:
            pdf.cell(0, 7, f"  - {t['title']}: {t['current_emission']}/{t['target_emission']} kg ({t['progress_percentage']}%, {t['status']})", new_x="LMARGIN", new_y="NEXT")
    out = bytes(pdf.output())
    return Response(
        content=out, media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=carbon_report.pdf"},
    )
