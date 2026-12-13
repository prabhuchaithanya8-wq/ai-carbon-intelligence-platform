from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..database import get_db
from ..auth.dependencies import get_current_optional_user
from ..services import chatbot_service

router = APIRouter(prefix="/api/chatbot", tags=["chatbot"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[dict] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    model: str
    offline: bool = False


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest, db: Session = Depends(get_db), user=Depends(get_current_optional_user)):
    # Build light personal context so answers feel project-aware.
    ctx = ""
    try:
        if user is not None:
            from ..models.models import Activity
            acts = db.query(Activity).filter(Activity.user_id == user.id).all()
            total = round(sum(a.co2e for a in acts), 1)
            cats: dict[str, float] = {}
            for a in acts:
                cats[a.category] = cats.get(a.category, 0) + a.co2e
            major = max(cats, key=cats.get) if cats else "none yet"
            ctx = f"role={user.role}, activities={len(acts)}, total_co2e_kg={total}, major_source={major}"
    except Exception:
        ctx = ""
    # Keep history small & safe.
    clean_hist = []
    for m in (payload.history or [])[-10:]:
        if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
            clean_hist.append({"role": m["role"], "content": m["content"][:2000]})
    result = chatbot_service.chat_reply(payload.message.strip(), clean_hist, ctx)
    return {"reply": result["reply"], "model": result.get("model", ""), "offline": bool(result.get("offline", False))}


@router.get("/suggestions")
def suggestions():
    return {
        "suggestions": [
            "How do I log electricity usage?",
            "How is my CO2e calculated?",
            "What are Scope 1, 2, 3 here?",
            "How do I set a reduction target?",
            "Where are my emission hotspots?",
            "How does the forecast work?",
            "How do I export my report?",
        ]
    }


@router.get("/status")
def status():
    import os
    from ..config import get_settings
    s = get_settings()
    has_key = bool(s.GROQ_API_KEY or os.getenv("GROQ_API_KEY"))
    return {"configured": has_key, "model": chatbot_service.groq_model_name()}
