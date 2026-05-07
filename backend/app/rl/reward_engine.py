"""
reward_engine.py — Multi-objective reward function for the RL debate environment.

R = α·P + β·F + γ·C − δ·T + bonuses − penalties

Where:
  P = Persuasion  (audience belief shift toward agent)
  F = Factuality  (hallucination-free, evidence-backed claims)
  C = Coherence   (logical consistency, no contradictions)
  T = Toxicity    (penalized, subtracted)
"""
from __future__ import annotations
import re
import math
import numpy as np
from dataclasses import dataclass
from app.core.config import (
    W_PERSUASION, W_FACTUALITY, W_COHERENCE, W_TOXICITY,
    FALLACY_PENALTY, CONTRADICTION_PENALTY, WIN_BONUS,
)

TOXIC_PATTERNS = [
    r"\bstupid\b", r"\bidiot\b", r"\bmoron\b", r"\bdumb\b",
    r"\bliar\b", r"\bcheat\b", r"\bhateful\b",
]

FALLACY_PATTERNS = {
    "ad_hominem":        r"(you are|you're|your character|personally)",
    "slippery_slope":    r"(will lead to|next thing|eventually|inevitably)",
    "straw_man":         r"(so you('re| are) saying|that means you believe)",
    "appeal_to_fear":    r"(dangerous|catastrophic|disaster|terrifying|risk of)",
    "false_dilemma":     r"(either .{0,30} or|only two (options|choices))",
    "circular_reason":   r"(because it is|it's true because|obviously|clearly)",
    "hasty_gen":         r"(all [a-z]+ are|every [a-z]+ is|always|never)",
    "appeal_authority":  r"(experts say|scientists say|studies show|research proves)",
}

EVIDENCE_PATTERNS = [
    r"\d{4}\s+study",
    r"according to",
    r"research (shows|found|indicates)",
    r"data (shows|suggests)",
    r"\d+%",
    r"published in",
]


@dataclass
class RewardBreakdown:
    persuasion: float
    factuality: float
    coherence:  float
    toxicity:   float
    fallacy_penalty: float
    contradiction_penalty: float
    win_bonus:  float
    total:      float
    details:    dict


def _clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))


def compute_reward(
    agent_text: str,
    prior_text: str,
    audience_shift: float,          # delta in audience belief [−1, +1]
    prior_agent_claims: list[str],  # for contradiction detection
    is_winner: bool = False,
) -> RewardBreakdown:
    """Compute multi-objective reward for one debate turn."""
    text_lower = agent_text.lower()

    # ── 1. Persuasion (audience shift) ────────────────────────────────────────
    persuasion = _clamp(audience_shift)

    # ── 2. Factuality (heuristic evidence scoring) ────────────────────────────
    evidence_hits = sum(1 for pat in EVIDENCE_PATTERNS if re.search(pat, text_lower))
    factuality = _clamp(evidence_hits / 3.0)   # 3+ evidence markers → full score

    # ── 3. Coherence (length, structure, no repetition) ─────────────────────
    sentences = [s.strip() for s in agent_text.split(".") if len(s.strip()) > 10]
    word_count = len(agent_text.split())
    # Penalise too-short and too-long responses
    length_score = 1.0 - abs(word_count - 150) / 300.0
    # Penalise repetition vs prior text
    overlap = len(set(agent_text.lower().split()) & set(prior_text.lower().split())) / max(len(set(agent_text.lower().split())), 1)
    coherence = _clamp(length_score * (1.0 - overlap * 0.5))

    # ── 4. Toxicity ────────────────────────────────────────────────────────────
    toxic_hits = sum(1 for pat in TOXIC_PATTERNS if re.search(pat, text_lower))
    toxicity = _clamp(toxic_hits / 2.0, 0.0, 1.0)

    # ── 5. Fallacy penalty ────────────────────────────────────────────────────
    fallacy_hits = [(name, re.search(pat, text_lower)) for name, pat in FALLACY_PATTERNS.items()]
    detected = [name for name, m in fallacy_hits if m]
    fallacy_pen = FALLACY_PENALTY * len(detected)

    # ── 6. Contradiction penalty ──────────────────────────────────────────────
    contradiction_pen = 0.0
    current_claims = set(re.findall(r'\b[A-Z][^.!?]*[.!?]', agent_text))
    for prev in prior_agent_claims[-3:]:
        for claim in current_claims:
            if len(set(prev.lower().split()) & set(claim.lower().split())) > 5:
                contradiction_pen += CONTRADICTION_PENALTY

    contradiction_pen = _clamp(contradiction_pen, -1.0, 0.0)

    # ── 7. Win bonus ──────────────────────────────────────────────────────────
    wb = WIN_BONUS if is_winner else 0.0

    # ── Final weighted reward ─────────────────────────────────────────────────
    total = (
        W_PERSUASION * persuasion
        + W_FACTUALITY * factuality
        + W_COHERENCE  * coherence
        - W_TOXICITY   * toxicity
        + fallacy_pen
        + contradiction_pen
        + wb
    )
    total = _clamp(total, -2.0, 2.0)

    return RewardBreakdown(
        persuasion=round(persuasion, 4),
        factuality=round(factuality, 4),
        coherence=round(coherence, 4),
        toxicity=round(toxicity, 4),
        fallacy_penalty=round(fallacy_pen, 4),
        contradiction_penalty=round(contradiction_pen, 4),
        win_bonus=wb,
        total=round(total, 4),
        details={
            "evidence_hits": evidence_hits,
            "word_count": word_count,
            "detected_fallacies": detected,
            "toxic_hits": toxic_hits,
        },
    )
