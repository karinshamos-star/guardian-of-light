from datetime import date
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from guardian_core.ai import AIReadingProvider
from guardian_core.intent import IntentRequest, classify_intent
from guardian_core.experience import WorldAction, WorldSession, new_session
from guardian_core.numerology import calculate_chart, calculate_couple
from guardian_core.reading import run_reading
from guardian_core.spread import SpreadSelectionRequest, select_spread

app = FastAPI(
    title="Guardian of Light MVP",
    version="0.6.0",
    description="Runnable local MVP for Guardian of Light.",
)

STATIC_DIR = Path(__file__).resolve().parent / "static"
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class HealthResponse(BaseModel):
    status: str
    version: str


class ReadingRequest(IntentRequest):
    seed: str | None = None


class WorldActionRequest(BaseModel):
    action: WorldAction
    payload: dict = {}


class NumerologyRequest(BaseModel):
    first_name: str = Field(min_length=1, max_length=40)
    last_name: str = Field(default="", max_length=40)
    birth_date: date


class CoupleRequest(BaseModel):
    first: NumerologyRequest
    second: NumerologyRequest


WORLD_SESSIONS: dict[str, WorldSession] = {}


def _session_view(session: WorldSession) -> dict:
    return {
        "session_id": session.session_id,
        "state": session.state,
        "sequence": session.sequence,
        "avatar_id": session.avatar_id,
        "question": session.question,
        "history": session.history,
        "object_states": session.object_states,
        "guide_activity": session.guide_activity,
    }




@app.post("/v1/world/sessions")
def create_world_session():
    session = new_session()
    WORLD_SESSIONS[session.session_id] = session
    command = session.command()
    return {"session": _session_view(session), "command": command}


@app.get("/v1/world/sessions/{session_id}")
def get_world_session(session_id: str):
    session = WORLD_SESSIONS.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="world session not found")
    return _session_view(session)


@app.post("/v1/world/sessions/{session_id}/actions")
def apply_world_action(session_id: str, request: WorldActionRequest):
    session = WORLD_SESSIONS.get(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="world session not found")
    try:
        command = session.apply(request.action, request.payload)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return {"session": _session_view(session), "command": command}


@app.post("/v1/numerology")
def numerology_chart(request: NumerologyRequest):
    """Computed on request; nothing about the visitor is kept."""
    if request.birth_date.year < 1900 or request.birth_date > date.today():
        raise HTTPException(status_code=422, detail="כדאי לבדוק את תאריך הלידה.")
    try:
        return calculate_chart(first_name=request.first_name.strip(), last_name=request.last_name.strip(),
                               birth_date=request.birth_date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="השם צריך להיכתב באותיות עבריות.") from exc


@app.post("/v1/numerology/couple")
def numerology_couple(request: CoupleRequest):
    """Computed on request; nothing about either person is kept."""
    people = [request.first, request.second]
    if any(p.birth_date.year < 1900 or p.birth_date > date.today() for p in people):
        raise HTTPException(status_code=422, detail="כדאי לבדוק את תאריכי הלידה.")
    try:
        return {"rows": calculate_couple(first=request.first.model_dump(), second=request.second.model_dump())}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="השמות צריכים להיכתב באותיות עבריות.") from exc


@app.get("/world-demo", include_in_schema=False)
def world_demo():
    return FileResponse(STATIC_DIR / "world-demo.html")


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(STATIC_DIR / "world-demo.html")


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", version="0.6.0")


@app.get("/v1/system/status")
def system_status():
    provider = AIReadingProvider()
    return {
        "version": "0.6.0",
        "ai_enabled": provider.enabled,
        "reading_mode": "ai_with_template_fallback" if provider.enabled else "template",
    }


@app.post("/v1/intent/classify")
def classify(request: IntentRequest):
    return classify_intent(request)


@app.post("/v1/spreads/select")
def spread_select(request: SpreadSelectionRequest):
    try:
        return select_spread(request)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/v1/readings")
def create_full_reading(request: ReadingRequest):
    try:
        outcome = run_reading(
            question=request.question,
            conversation_context=request.conversation_context,
            language=request.language,
            seed=request.seed,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    if outcome.status == "clarification_required":
        return {
            "status": "clarification_required",
            "question_dna": outcome.question_dna,
            "clarification_question": outcome.clarification_question,
        }

    return {
        "status": "completed",
        "reading_source": outcome.reading_source,
        "question_dna": outcome.question_dna,
        "spread": outcome.spread,
        "draw": outcome.draw,
        "reading": outcome.reading,
    }
