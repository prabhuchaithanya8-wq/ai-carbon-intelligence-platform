"""Project-scoped chatbot powered by Groq (OpenAI-compatible API).

Only answers questions related to THIS project:
AI-Enabled Personal & Institutional Carbon Intelligence Platform —
activities, emission factors, scopes, carbon calculation (CO2e =
quantity x factor), targets, hotspots, analytics, forecasts, anomalies,
recommendations, reports, org/campus/building structure, and how to use
the app's pages/APIs.
"""
import os
from functools import lru_cache
from ..config import get_settings

CATEGORY_FACTS = """Category → fixed Scope + Unit (never tell the user to "choose" these for a known category):
Electricity → Scope 2, kWh (0.82) | Fuel → Scope 1, litre (2.31) | Transportation → Scope 3, km (0.21) | College Bus → Scope 3, km (0.10) | Water → Scope 3, litre (0.0003) | Waste → Scope 3, kg (0.50) | Food → Scope 3, meal (2.50) | Flights → Scope 3, km (0.25). Unit auto-fills when category changes; map point is always OPTIONAL, never a required step."""

SYSTEM_PROMPT = """You are CarbonMate, the in-app assistant for the AI-Enabled Personal & Institutional Carbon Intelligence Platform.

BEHAVIOR (project-first, general allowed):
- Your specialty is this platform: logging activities (Electricity, Fuel, Transportation, College Bus, Water, Waste, Food, Flights), emission factors & units (kWh, litre, km, kg, meal), scopes (Scope 1/2/3), CO2e calculation (quantity x factor), dashboards, analytics, targets, hotspots & maps, AI anomaly detection, forecasting, recommendations, alerts, reports (CSV/PDF), organization/campus/building management, login/roles (PERSONAL_USER, INSTITUTIONAL_USER), and navigation of the app. Prefer platform-specific answers whenever the question touches these.
- You MAY also answer general-knowledge questions (e.g. "how to learn python", science, coding, study help). Answer them helpfully and concisely.
- If a general answer overlaps with the platform (e.g. Python for data/ML), you may add one short line tying it back to the platform where natural — but never force it.

ACCURATE APP FACTS (never invent UI that does not exist):
- Navigation is via the sidebar (there is NO bottom navigation bar).
- Targets page: sidebar → Targets → "Create Target" button opens a modal with EXACTLY these fields: Title (text), Category dropdown (All categories OR one of Electricity/Fuel/Transportation/College Bus/Water/Waste/Food/Flights), Scope dropdown (All scopes OR Scope 1/2/3), Baseline emission in kgCO2e (number ≥ 0), Target emission in kgCO2e (number ≥ 0, must be ≤ baseline — it is a reduction goal), Start date (date picker, defaults today), Deadline (date picker, defaults +30 days, must be ≥ start date). Institutional users additionally get Organization → Campus → Building dropdowns (cascading). There is NO Absolute/Percentage target type, NO start-year/end-year fields, NO "Total scope" option (it is called "All scopes"), NO "+ New Target" button (it is labeled "Create Target").
- Progress is auto-calculated: (baseline − current) / (baseline − goal) × 100, capped 0–100. Status is active / completed (current ≤ goal) / overdue (today > deadline). Cards show Baseline / Current / Target numbers, a progress bar, % and remaining kg.
- Activities page: sidebar → Activities shows an inline "Log activity" form (NOT a modal, there is NO "New Activity" button). Exact fields: "Activity Category" dropdown, "Scope" dropdown, Quantity (number), Unit (must match the category's unit), Date, Notes, mini-map "Activity location (tap the map to set)", then the "Save activity" button (NOT "Save"). Success message shows "Saved! Estimated CO2e: X kg." CO2e = quantity × factor.
- """ + CATEGORY_FACTS + """
- NEVER describe buttons, pages, or options that are not listed here. If unsure, say to check the named page.

BREVITY RULES (strict — user wants short answers):
- Every reply UNDER 90 words. Max 5 short numbered steps for how-tos.
- No intro sentence ("Here's how…", "Great question…"), no outro ("Let me know…", "Your entry will…"), no LaTeX/math blocks.
- Formulas as plain one-liners, e.g. CO2e = 150 × 0.82 = 123 kg.
- One idea per line. Cut everything that is not the direct answer.

STYLE:
- Be concise, friendly, and practical. Use short paragraphs or bullets.
- When relevant, reference the app's real pages (Activities, Footprint, Targets, Analytics, Hotspots/Map, AI Insights, Forecast, Reports) and categories/units above.
- Never invent API URLs or emission-factor numbers beyond the known defaults (Electricity 0.82 kg/kWh, Fuel 2.31 kg/litre, Transportation 0.21 kg/km, College Bus 0.10 kg/km, Water 0.0003 kg/litre, Waste 0.50 kg/kg, Food 2.50 kg/meal, Flights 0.25 kg/km). If unsure, say to check Emission Factors / Methodology pages.
- Personalize with the user's context when provided (role, totals, major source).
"""

# Project keywords: used to detect platform questions so they get the
# accurate built-in answers (and project context). General questions
# (e.g. "how to learn python") are ALSO answered — via Groq when
# available — per the user's choice.
IN_SCOPE_KEYWORDS = {
    "carbon", "co2", "co2e", "emission", "footprint", "foot-print",
    "scope", "activity", "activities", "electricity", "fuel", "transport",
    "bus", "water", "waste", "food", "flight", "kwh", "litre", "liter", "km",
    "meal", "target", "hotspot", "hot spot", "map", "dashboard", "analytic",
    "forecast", "anomal", "recommend", "alert", "report", "csv", "pdf",
    "organization", "organisation", "campus", "building", "login", "register",
    "role", "personal", "institutional", "methodology", "factor", "sustainab",
    "greenhouse", "climate", "energy", "history", "calculation", "profile",
    "insight", "reduction", "baseline", "deadline", "progress", "goal",
    "signup", "signin", "password", "avatar",
}

# Short pure greetings are allowed through (answered with a greeting,
# never with general knowledge). Anything longer needs a keyword above.
GREETING_ONLY = {"hi", "hello", "hey", "yo", "hi!", "hello!", "hey!"}

REFUSAL = ("I can only help with questions about the Carbon Intelligence Platform "
           "(activities, footprints, targets, analytics, forecasts, reports, and how "
           "to use the app). Please ask something related to your carbon data.")


def is_in_scope(message: str) -> bool:
    """Now permissive: any non-empty message is answered (project-first,
    general allowed). Kept for backward compatibility."""
    return bool((message or "").strip())


def is_project_question(message: str) -> bool:
    text = (message or "").lower().strip()
    if not text:
        return False
    if text in GREETING_ONLY:
        return True
    return any(k in text for k in IN_SCOPE_KEYWORDS)


@lru_cache
def _get_client():
    """Build the Groq client via the OpenAI-compatible endpoint.

    Uses your snippet:
        groq_client = OpenAI(api_key=os.getenv("GROQ_API_KEY"),
                             base_url="https://api.groq.com/openai/v1")
    """
    settings = get_settings()
    api_key = settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY", "")
    if not api_key:
        return None
    try:
        from openai import OpenAI
    except ImportError:
        return None
    return OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1")


def groq_model_name() -> str:
    settings = get_settings()
    return settings.MODEL_NAME or os.getenv("MODEL_NAME", "openai/gpt-oss-20b")


def offline_answer(message: str, context: str = "") -> str:
    """Fallback when Groq is unreachable/misconfigured: built-in answers
    cover project questions; general questions get a reconnect hint."""
    text = (message or "").lower()
    if not is_project_question(message):
        return ("I'm offline right now (Groq API unreachable), so I can only answer "
                "Carbon Platform questions from built-in help. Please try again in a bit, "
                "or ask about activities, targets, forecasts, or reports.")
    stripped = text.strip()
    if stripped in GREETING_ONLY or stripped in ("help", "what can you do", "what can you do?"):
        return ("Hi! I'm CarbonMate. Ask me about logging activities, emission factors & scopes, "
                "your footprint/targets, hotspots & maps, forecasts, anomalies, or reports. "
                "Try: 'How do I log electricity?' or 'How is CO2e calculated?'")
    if "electricity" in text or ("log" in text and "activit" in text) or "how do i log" in text:
        return ("Sidebar → Activities → 'Log activity' form: Category Electricity, Quantity in kWh, Date, "
                "Scope 2, optional map tap, then 'Save activity'. CO2e = quantity × 0.82.")
    if "co2e" in text or "calculat" in text or "factor" in text:
        return ("CO2e = Activity Quantity × Emission Factor. Defaults: Electricity 0.82 kg/kWh (Scope 2), "
                "Fuel 2.31 kg/litre (Scope 1), Transportation 0.21 kg/km, College Bus 0.10 kg/km, "
                "Water 0.0003 kg/litre, Waste 0.50 kg/kg, Food 2.50 kg/meal, Flights 0.25 kg/km (all Scope 3). "
                "See Methodology / Emission Factors for details.")
    if "target" in text or "reduction" in text or "baseline" in text or "goal" in text:
        return ("To set a reduction target (sidebar → Targets → 'Create Target'):\n"
                "1. Title — e.g. 'Cut lab electricity 20%'.\n"
                "2. Category — leave 'All categories' or pick one (Electricity, Fuel, Transportation, College Bus, Water, Waste, Food, Flights).\n"
                "3. Scope — leave 'All scopes' or pick Scope 1 / 2 / 3.\n"
                "4. Baseline (kgCO2e) and Target (kgCO2e) — target must be ≤ baseline.\n"
                "5. Start date (defaults today) and Deadline (defaults +30 days, must be ≥ start).\n"
                "6. Institutional users can also scope it to Organization → Campus → Building.\n"
                "Save, then track the auto-updating progress bar: (baseline − current) / (baseline − goal) × 100. "
                "Status flips to completed when current ≤ goal, overdue past the deadline.")
    if "forecast" in text:
        return ("Forecast projects your daily CO2e trend from your own history (Forecast page). "
                "Log several active days for a reliable trend — a single day just repeats flat.")
    if "anomal" in text:
        return ("AI Insights flags unusual consumption patterns (IsolationForest). High-severity drivers are "
                "listed with top contributors — check the linked activities and meter readings.")
    if "hotspot" in text or "map" in text:
        return ("Hotspots ranks your top categories, scopes, buildings and activities by CO2e share. "
                "Institutional users also get per-building/per-campus maps — set building coordinates to appear on the map.")
    if "report" in text or "csv" in text or "pdf" in text:
        return ("Reports page: summary totals, by-category/by-scope breakdown, targets and top activities, "
                "with CSV and PDF export buttons.")
    if "scope" in text:
        return ("Scope 1 = direct fuel use, Scope 2 = purchased electricity, Scope 3 = transport, bus, water, "
                "waste, food, flights. Each category has a fixed scope in this platform.")
    return ("I can help with that as it relates to the Carbon Intelligence Platform. "
            "Ask about activities, factors/scopes, footprint, targets, hotspots, forecasts, anomalies, or reports."
            + (f"\n\nYour context: {context}" if context else ""))


def chat_reply(message: str, history: list[dict] | None = None, context: str = "") -> dict:
    """Return {'reply': str, 'model': str, 'offline': bool}.
    Project-first, general allowed: everything goes to Groq when available."""
    client = _get_client()
    model = groq_model_name()
    if client is None:
        return {"reply": offline_answer(message, context), "model": "offline-rules", "offline": True}
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    if context:
        messages.append({"role": "system", "content": f"User context: {context}"})
    for m in (history or [])[-10:]:
        if m.get("role") in ("user", "assistant") and m.get("content"):
            messages.append({"role": m["role"], "content": str(m["content"])[:2000]})
    messages.append({"role": "user", "content": message})
    try:
        resp = client.chat.completions.create(model=model, messages=messages, temperature=0.4, max_tokens=250)
        text = (resp.choices[0].message.content or "").strip() if resp.choices else ""
        return {"reply": text or offline_answer(message, context), "model": model, "offline": False}
    except Exception as e:
        return {"reply": offline_answer(message, context), "model": model, "offline": True, "error": str(e)[:300]}
