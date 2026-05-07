from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import time

class AgentTraits(BaseModel):
    logic_weight: float = 0.8
    emotion_weight: float = 0.2
    aggression: float = 0.5
    humor: float = 0.3
    confidence: float = 0.8

class AgentState(BaseModel):
    name: str
    traits: AgentTraits = Field(default_factory=AgentTraits)
    role: str  # "proposer" or "opponent"
    model: str = ""

class TurnScores(BaseModel):
    logic: float = 0.0
    evidence: float = 0.0
    persuasion: float = 0.0
    emotion: float = 0.0
    fallacies: List[str] = []
    reward: float = 0.0

class Turn(BaseModel):
    id: str = ""
    speaker: str               # "proposer" or "opponent"
    content: str
    action_type: str           # "attack" | "defend" | "cite_evidence" | etc.
    scores: Optional[TurnScores] = None
    timestamp: float = Field(default_factory=time.time)

class DebateState(BaseModel):
    id: str
    topic: str
    history: List[Turn] = []
    agents: List[AgentState] = []
    audience_scores: Dict[str, float] = Field(
        default_factory=lambda: {"proposer_belief": 0.5, "opponent_belief": 0.5}
    )
    status: str = "active"         # "active" | "completed"
    current_turn: int = 0
    max_turns: int = 12
    winner: Optional[str] = None

class StartDebateRequest(BaseModel):
    topic: str
    proposer_model: str = "openai/gpt-4-turbo"
    opponent_model: str = "gemini-2.5-pro"
    max_turns: int = 12

class AdvanceTurnRequest(BaseModel):
    action: str = "attack"         # which action the current agent takes
