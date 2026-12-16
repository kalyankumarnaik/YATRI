"""FastAPI server for YATRI AI Mobility Assistant with confirmation gating."""

from typing import Dict
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from .intents import AiAssistantResponse, evaluate_assistant_query

app = FastAPI(
    title="YATRI AI Mobility Assistant",
    version="1.0.0",
    description="Tool-validated urban mobility assistant with rule-based fallback and confirmation gating.",
)

PENDING_ACTIONS: Dict[str, Dict] = {}


class QueryRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    current_city: str = Field(default="BLR", max_length=50)


class ConfirmActionRequest(BaseModel):
    action_id: str = Field(min_length=4)
    confirmed: bool


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-assistant", "fallback_supported": True}


@app.post("/api/v1/assistant/query", response_model=AiAssistantResponse)
def query_assistant(req: QueryRequest):
    response = evaluate_assistant_query(req.message, req.current_city)
    if response.draft_action:
        PENDING_ACTIONS[response.draft_action.action_id] = response.draft_action.model_dump()
    return response


@app.post("/api/v1/assistant/confirm")
def confirm_action(req: ConfirmActionRequest):
    action = PENDING_ACTIONS.get(req.action_id)
    if not action:
        raise HTTPException(status_code=404, detail="Draft action not found or expired")
    if not req.confirmed:
        PENDING_ACTIONS.pop(req.action_id, None)
        return {"status": "CANCELLED_BY_USER", "action_id": req.action_id, "executed": False}
    PENDING_ACTIONS.pop(req.action_id, None)
    return {
        "status": "CONFIRMED_READY_FOR_EXECUTION",
        "action_id": req.action_id,
        "executed": True,
        "draft": action,
    }
