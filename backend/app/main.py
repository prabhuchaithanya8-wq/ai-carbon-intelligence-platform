from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os
from .config import get_settings
from .database import Base, engine, SessionLocal
from .models.models import Organization, Campus, Building, User, EmissionFactor, Activity, CarbonTarget, AIAnomalyRun, AIForecastRun  # noqa: F401
from .routers import auth, core, chatbot
from .services import carbon_service
from .uploads import UPLOAD_ROOT

settings = get_settings()


def _migrate_targets_table() -> None:
    """One-time dev migration: legacy carbon_targets
    (baseline/target_value, no org/start_date/status columns) -> new schema,
    preserving existing rows."""
    from sqlalchemy import inspect, text
    try:
        insp = inspect(engine)
        if "carbon_targets" not in insp.get_table_names():
            return
        cols = {c["name"] for c in insp.get_columns("carbon_targets")}
        if "baseline_emission" in cols:
            return  # already on the new schema
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE carbon_targets RENAME TO carbon_targets_legacy"))
            Base.metadata.tables["carbon_targets"].create(bind=conn)
            conn.execute(text(
                "INSERT INTO carbon_targets (id, user_id, title, category, scope, "
                "baseline_emission, target_emission, start_date, deadline, status, created_at) "
                "SELECT id, user_id, title, category, scope, baseline, target_value, "
                "date(created_at), deadline, 'active', created_at FROM carbon_targets_legacy"
            ))
            conn.execute(text("DROP TABLE carbon_targets_legacy"))
    except Exception as e:
        print(f"targets migration skipped: {e}")


def _migrate_users_avatar() -> None:
    from sqlalchemy import inspect, text
    try:
        cols = {c["name"] for c in inspect(engine).get_columns("users")}
        if "avatar_path" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN avatar_path VARCHAR(500)"))
    except Exception as e:
        print(f"avatar migration skipped: {e}")


def _migrate_activities_coords() -> None:
    from sqlalchemy import inspect, text
    try:
        cols = {c["name"] for c in inspect(engine).get_columns("activities")}
        with engine.begin() as conn:
            if "latitude" not in cols:
                conn.execute(text("ALTER TABLE activities ADD COLUMN latitude FLOAT"))
            if "longitude" not in cols:
                conn.execute(text("ALTER TABLE activities ADD COLUMN longitude FLOAT"))
    except Exception as e:
        print(f"activities coords migration skipped: {e}")


def init_db() -> None:
    _migrate_targets_table()
    _migrate_users_avatar()
    _migrate_activities_coords()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        carbon_service.seed_emission_factors(db)
    finally:
        db.close()


# Ensure tables exist even when startup events are skipped (e.g. TestClient without context)
init_db()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    # Preload AI models in the startup thread so request workers never
    # trigger concurrent sklearn imports (previously caused _DeadlockError).
    from .services import anomaly_service, forecasting_service
    anomaly_service.preload()
    forecasting_service.preload()
    yield


app = FastAPI(title="Carbon Intelligence Platform API", version="0.1.0", lifespan=lifespan)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

app.include_router(auth.router)
app.include_router(core.router)
app.include_router(chatbot.router)

os.makedirs(UPLOAD_ROOT, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_ROOT), name="uploads")


@app.get("/api/health")
def health():
    return {"status": "ok"}
