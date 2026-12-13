from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
import os
import uuid
from ..database import get_db
from ..models.models import User, Organization, Campus, Building
from ..schemas.schemas import RegisterRequest, LoginRequest, TokenResponse, UserResponse, ProfileUpdateRequest, PasswordChangeRequest
from ..auth.security import hash_password, verify_password, create_access_token
from ..uploads import AVATAR_DIR, avatar_public_path, avatar_fs_path
from ..auth.dependencies import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

VALID_ROLES = {"PERSONAL_USER", "INSTITUTIONAL_USER"}


def get_or_create_structure(db: Session, org_name: str, campus_name: str, building_name: str):
    """Find-or-create Organization -> Campus -> Building chain. Shared by register/profile."""
    org = db.query(Organization).filter(Organization.name == org_name.strip()).first()
    if not org:
        org = Organization(name=org_name.strip())
        db.add(org)
        db.flush()
    camp = db.query(Campus).filter(Campus.name == campus_name.strip(), Campus.organization_id == org.id).first()
    if not camp:
        camp = Campus(name=campus_name.strip(), organization_id=org.id)
        db.add(camp)
        db.flush()
    bld = db.query(Building).filter(Building.name == building_name.strip(), Building.campus_id == camp.id).first()
    if not bld:
        bld = Building(name=building_name.strip(), campus_id=camp.id)
        db.add(bld)
        db.flush()
    return org, camp, bld


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    if payload.role not in VALID_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    existing = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    org_id = campus_id = building_id = None
    if payload.role == "INSTITUTIONAL_USER":
        if not payload.organization_name or not payload.campus_name or not payload.building_name:
            raise HTTPException(status_code=422, detail="Organization, campus and building names are required for institutional users")
        org, camp, bld = get_or_create_structure(db, payload.organization_name, payload.campus_name, payload.building_name)
        org_id, campus_id, building_id = org.id, camp.id, bld.id

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        organization_id=org_id,
        campus_id=campus_id,
        building_id=building_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(str(user.id), user.role)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = create_access_token(str(user.id), user.role)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserResponse)
def me(user: User = Depends(get_current_user)):
    return user


@router.put("/profile", response_model=UserResponse)
def update_profile(payload: ProfileUpdateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.full_name = payload.full_name.strip()
    if user.role == "INSTITUTIONAL_USER" and payload.organization_name and payload.campus_name and payload.building_name:
        org, camp, bld = get_or_create_structure(db, payload.organization_name, payload.campus_name, payload.building_name)
        user.organization_id, user.campus_id, user.building_id = org.id, camp.id, bld.id
    db.commit()
    db.refresh(user)
    return user


@router.put("/password")
def change_password(payload: PasswordChangeRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if payload.new_password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="New passwords do not match")
    if verify_password(payload.new_password, user.password_hash):
        raise HTTPException(status_code=400, detail="New password must be different from the current password")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully"}


ALLOWED_AVATAR_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_AVATAR_EXTS = {"jpg", "jpeg", "png", "webp"}
MAX_AVATAR_BYTES = 5 * 1024 * 1024


@router.post("/avatar", response_model=UserResponse)
async def upload_avatar(file: UploadFile = File(...), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ext = (file.filename or "").rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else ""
    if file.content_type not in ALLOWED_AVATAR_TYPES or ext not in ALLOWED_AVATAR_EXTS:
        raise HTTPException(status_code=400, detail="Avatar must be a JPG, PNG or WebP image")
    data = await file.read()
    if not data or len(data) > MAX_AVATAR_BYTES:
        raise HTTPException(status_code=400, detail="Avatar must be non-empty and under 5 MB")
    try:
        from PIL import Image
        import io
        img = Image.open(io.BytesIO(data))
        img.verify()
        img = Image.open(io.BytesIO(data))
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGB")
        img.thumbnail((512, 512))
        os.makedirs(AVATAR_DIR, exist_ok=True)
        filename = f"user_{user.id}_{uuid.uuid4().hex[:12]}.jpg"
        img.save(os.path.join(AVATAR_DIR, filename), "JPEG", quality=85)
    except ImportError:
        raise HTTPException(status_code=501, detail="Image processing is not available on the server")
    except Exception:
        raise HTTPException(status_code=400, detail="File is not a valid image")
    old = avatar_fs_path(user.avatar_path)
    user.avatar_path = avatar_public_path(filename)
    db.commit()
    db.refresh(user)
    if old and os.path.exists(old):
        try:
            os.remove(old)
        except OSError:
            pass
    return user
