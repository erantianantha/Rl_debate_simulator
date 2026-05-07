"""
endpoints.py — REST API for debate creation, turn advancement, and state retrieval.
"""
from fastapi import APIRouter, HTTPException, Request
from app.schemas.debate import DebateState, AdvanceTurnRequest, StartDebateRequest
from app.core.debate_manager import DebateManager
import app.core.config as config

router = APIRouter()
manager = DebateManager()


@router.post("/debates", response_model=DebateState)
async def create_debate(req: StartDebateRequest, request: Request):
    """Create a new debate session."""
    if request.headers.get("x-openrouter-key"):
        config.OPENROUTER_API_KEY = request.headers.get("x-openrouter-key")
    if request.headers.get("x-google-key"):
        config.GOOGLE_API_KEY = request.headers.get("x-google-key")
    return manager.create_debate(req)


@router.post("/debates/{debate_id}/turn", response_model=DebateState)
async def advance_turn(debate_id: str, req: AdvanceTurnRequest, request: Request):
    """
    Generate the next debate turn via LLM.
    The backend auto-selects which agent speaks (alternates proposer/opponent).
    Optionally override the action type.
    """
    if request.headers.get("x-openrouter-key"):
        config.OPENROUTER_API_KEY = request.headers.get("x-openrouter-key")
    if request.headers.get("x-google-key"):
        config.GOOGLE_API_KEY = request.headers.get("x-google-key")
    try:
        return await manager.advance_turn(debate_id, action=req.action or None)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM generation failed: {str(e)}")


@router.get("/debates/{debate_id}", response_model=DebateState)
async def get_debate(debate_id: str):
    """Retrieve current debate state."""
    try:
        return manager.get_debate(debate_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.get("/debates", response_model=list[DebateState])
async def list_debates():
    """List all active debates."""
    return manager.list_debates()


@router.delete("/debates/{debate_id}")
async def delete_debate(debate_id: str):
    """Remove a debate session."""
    if debate_id not in manager.debates:
        raise HTTPException(status_code=404, detail="Debate not found")
    del manager.debates[debate_id]
    return {"status": "deleted"}
