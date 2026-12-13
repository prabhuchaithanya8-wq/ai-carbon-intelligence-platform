"""Upload storage locations (shared by routers + static mount)."""
import os

BACKEND_ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
UPLOAD_ROOT = os.path.join(BACKEND_ROOT, "uploads")
AVATAR_DIR = os.path.join(UPLOAD_ROOT, "avatars")


def avatar_public_path(filename: str) -> str:
    return f"/uploads/avatars/{filename}"


def avatar_fs_path(public_path: str | None) -> str | None:
    if not public_path or not public_path.startswith("/uploads/avatars/"):
        return None
    full = os.path.normpath(os.path.join(AVATAR_DIR, os.path.basename(public_path)))
    return full if full.startswith(os.path.normpath(AVATAR_DIR)) else None
