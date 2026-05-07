"""
debate_manager.py — Full debate lifecycle with real LLM argument generation.

Flow:
  1. create_debate()     → initialise debate state
  2. advance_turn()      → generate argument via LLM + evaluate it + update audience belief
  3. get_debate()        → retrieve state
"""
from __future__ import annotations

import uuid
import asyncio
from app.schemas.debate import (
    DebateState, Turn, TurnScores, AgentState, AgentTraits,
    StartDebateRequest,
)
from app.core.llm_client import generate_argument, evaluate_argument
from app.rl.reward_engine import compute_reward


# Action sequence — alternates to create a realistic debate flow
ACTION_SEQUENCE = [
    "cite_evidence",   # Turn 1  — ALPHA opens with evidence
    "attack",          # Turn 2  — NEXUS attacks
    "defend",          # Turn 3  — ALPHA defends
    "appeal_emotion",  # Turn 4  — NEXUS appeals
    "cite_evidence",   # Turn 5  — ALPHA more evidence
    "ask_question",    # Turn 6  — NEXUS challenges
    "defend",          # Turn 7  — ALPHA defends
    "attack",          # Turn 8  — NEXUS attacks
    "cite_evidence",   # Turn 9  — ALPHA evidence
    "appeal_emotion",  # Turn 10 — NEXUS emotion
    "summarize",       # Turn 11 — ALPHA summarises
    "summarize",       # Turn 12 — NEXUS summarises
]


class DebateManager:
    def __init__(self):
        self.debates: dict[str, DebateState] = {}

    def create_debate(self, req: StartDebateRequest) -> DebateState:
        debate_id = str(uuid.uuid4())
        debate = DebateState(
            id=debate_id,
            topic=req.topic,
            max_turns=req.max_turns,
            agents=[
                AgentState(
                    name="ALPHA", role="proposer", model=req.proposer_model,
                    traits=AgentTraits(logic_weight=0.85, emotion_weight=0.15, aggression=0.4, humor=0.2, confidence=0.9),
                ),
                AgentState(
                    name="NEXUS", role="opponent", model=req.opponent_model,
                    traits=AgentTraits(logic_weight=0.6, emotion_weight=0.4, aggression=0.7, humor=0.5, confidence=0.75),
                ),
            ],
        )
        self.debates[debate_id] = debate
        return debate

    async def advance_turn(self, debate_id: str, action: str | None = None) -> DebateState:
        """Generate the next turn using LLM + evaluator. Updates audience belief."""
        if debate_id not in self.debates:
            raise ValueError(f"Debate {debate_id} not found")

        debate = self.debates[debate_id]

        if debate.status == "completed":
            return debate

        # Determine which agent speaks
        turn_idx  = debate.current_turn
        role      = "proposer" if turn_idx % 2 == 0 else "opponent"
        agent_obj = next(a for a in debate.agents if a.role == role)

        # Pick action from sequence or use provided
        effective_action = action or ACTION_SEQUENCE[min(turn_idx, len(ACTION_SEQUENCE) - 1)]

        # Build history for LLM context
        history_for_llm = [
            {"speaker": t.speaker, "content": t.content}
            for t in debate.history
        ]

        # Generate argument + evaluate in parallel
        arg_text, scores_raw = await asyncio.gather(
            generate_argument(
                role=role,
                topic=debate.topic,
                action=effective_action,
                history=history_for_llm,
                turn_number=turn_idx + 1,
            ),
            _safe_evaluate(debate.history[-1].content if debate.history else "", debate.topic),
        )

        # Evaluate the NEW argument (previous evaluation was for context; now evaluate current)
        scores_raw = await evaluate_argument(arg_text, debate.topic)

        # Compute RL reward
        prior_claims = [t.content for t in debate.history if t.speaker == role]
        prior_text   = debate.history[-2].content if len(debate.history) >= 2 else ""

        # Audience shift (from reward engine — reuse persuasion component)
        audience_shift = scores_raw["persuasion"] * 0.1 - scores_raw.get("emotion", 0) * 0.02
        rb = compute_reward(
            agent_text=arg_text,
            prior_text=prior_text,
            audience_shift=audience_shift,
            prior_agent_claims=prior_claims,
            is_winner=False,
        )

        turn_scores = TurnScores(
            logic=round(scores_raw["logic"], 3),
            evidence=round(scores_raw["evidence"], 3),
            persuasion=round(scores_raw["persuasion"], 3),
            emotion=round(scores_raw.get("emotion", 0.0), 3),
            fallacies=scores_raw.get("fallacies", []),
            reward=round(rb.total, 4),
        )

        turn = Turn(
            id=str(uuid.uuid4()),
            speaker=role,
            content=arg_text,
            action_type=effective_action,
            scores=turn_scores,
        )
        debate.history.append(turn)

        # Update audience belief
        if role == "proposer":
            debate.audience_scores["proposer_belief"] = min(
                1.0, debate.audience_scores["proposer_belief"] + audience_shift
            )
        else:
            debate.audience_scores["opponent_belief"] = min(
                1.0, debate.audience_scores.get("opponent_belief", 0.5) + audience_shift
            )
            # Normalise
            prop = debate.audience_scores["proposer_belief"]
            debate.audience_scores["proposer_belief"] = max(0.0, prop - audience_shift)

        debate.current_turn += 1

        # Check completion
        if debate.current_turn >= debate.max_turns:
            debate.status = "completed"
            debate.winner = (
                "proposer" if debate.audience_scores["proposer_belief"] > 0.5 else "opponent"
            )

        return debate

    def get_debate(self, debate_id: str) -> DebateState:
        if debate_id not in self.debates:
            raise ValueError(f"Debate {debate_id} not found")
        return self.debates[debate_id]

    def list_debates(self) -> list[DebateState]:
        return list(self.debates.values())


async def _safe_evaluate(text: str, topic: str) -> dict:
    """Evaluate with silent fallback."""
    try:
        return await evaluate_argument(text, topic) if text else {}
    except Exception:
        return {}
