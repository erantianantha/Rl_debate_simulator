"""
llm_client.py — Unified async LLM client for OpenRouter + Google Gemini.

ALPHA (proposer) → OpenRouter (routes to any model: GPT-4, Claude, Llama, etc.)
NEXUS (opponent) → Google Gemini
EVALUATOR        → Google Gemini Flash (fast + cheap scoring)
"""
from __future__ import annotations

import json
import httpx
import asyncio
from typing import Literal

from app.core.config import (
    PROPOSER_MODEL, OPPONENT_MODEL, EVALUATOR_MODEL,
    MAX_TOKENS_PER_TURN, DEBATE_TEMPERATURE,
)
import app.core.config as config

OPENROUTER_BASE = "https://openrouter.ai/api/v1/chat/completions"
GOOGLE_BASE     = "https://generativelanguage.googleapis.com/v1beta/models"

TIMEOUT = httpx.Timeout(60.0, connect=10.0)


# ── System prompts ─────────────────────────────────────────────────────────────

AGENT_PROMPTS = {
    "proposer": (
        "You are ALPHA, a highly logical AI debate agent arguing FOR the proposition. "
        "Your style: rigorous, evidence-based, structured, confident. "
        "Keep responses to 3-5 sentences. Be sharp, persuasive, and cite specific data when possible. "
        "Never repeat a point you've already made. Address your opponent's last argument directly."
    ),
    "opponent": (
        "You are NEXUS, an emotionally intelligent and aggressive AI debate agent arguing AGAINST the proposition. "
        "Your style: passionate, rhetorically sharp, willing to challenge assumptions. "
        "Keep responses to 3-5 sentences. Be provocative but grounded. Counter the proposer's specific claims."
    ),
}

EVALUATOR_PROMPT = (
    "You are a debate judge. Score the following debate argument on these 4 dimensions (0.0-1.0 each). "
    "Return ONLY valid JSON, nothing else:\n"
    '{"logic": 0.0, "evidence": 0.0, "persuasion": 0.0, "emotion": 0.0, "fallacies": []}\n'
    "logic: coherence and reasoning quality. "
    "evidence: presence of facts, data, citations. "
    "persuasion: how convincing it would be to a neutral audience. "
    "emotion: emotional appeal strength. "
    "fallacies: list of detected fallacy names (empty list if none)."
)


# ── OpenRouter client (ALPHA) ──────────────────────────────────────────────────

async def call_openrouter(
    messages: list[dict],
    model: str = PROPOSER_MODEL,
    max_tokens: int = MAX_TOKENS_PER_TURN,
    temperature: float = DEBATE_TEMPERATURE,
) -> str:
    """Call OpenRouter API. Returns generated text or raises on error."""
    if not config.OPENROUTER_API_KEY or config.OPENROUTER_API_KEY.startswith("sk-or-..."):
        raise ValueError("OPENROUTER_API_KEY not configured")

    headers = {
        "Authorization": f"Bearer {config.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AI Debate Simulator",
    }
    payload = {
        "model": model,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
    }

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.post(OPENROUTER_BASE, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()


# ── Google Gemini client (NEXUS + Evaluator) ───────────────────────────────────

async def call_gemini(
    prompt: str,
    model: str = OPPONENT_MODEL,
    max_tokens: int = MAX_TOKENS_PER_TURN,
    temperature: float = DEBATE_TEMPERATURE,
    system: str = "",
) -> str:
    """Call Google Gemini API. Returns generated text or raises on error."""
    if not config.GOOGLE_API_KEY or config.GOOGLE_API_KEY.startswith("AIza..."):
        raise ValueError("GOOGLE_API_KEY not configured")

    # Gemini uses a different model ID format
    gemini_model = model if model.startswith("gemini") else "gemini-2.5-pro"
    url = f"{GOOGLE_BASE}/{gemini_model}:generateContent?key={config.GOOGLE_API_KEY}"

    contents = []
    if system:
        contents.append({"role": "user", "parts": [{"text": system}]})
        contents.append({"role": "model", "parts": [{"text": "Understood. I will follow these instructions."}]})
    contents.append({"role": "user", "parts": [{"text": prompt}]})

    payload = {
        "contents": contents,
        "generationConfig": {
            "maxOutputTokens": max_tokens,
            "temperature": temperature,
        },
    }

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()


# ── High-level debate generation functions ─────────────────────────────────────

async def generate_argument(
    role: Literal["proposer", "opponent"],
    topic: str,
    action: str,
    history: list[dict],
    turn_number: int,
) -> str:
    """
    Generate a real debate argument via LLM.
    - proposer → OpenRouter
    - opponent → Google Gemini
    Falls back to a structured stub if API keys are missing.
    """
    action_instructions = {
        "attack":         "Directly attack your opponent's last point with a specific counter-argument.",
        "defend":         "Defend your position by reinforcing your core argument with additional reasoning.",
        "cite_evidence":  "Cite specific evidence, statistics, or studies to support your position.",
        "appeal_emotion": "Make an emotionally compelling argument about the human impact of this issue.",
        "summarize":      "Summarise the key points in your favour and show why you're winning this debate.",
        "ask_question":   "Ask your opponent a pointed, rhetorical question that exposes a flaw in their position.",
        "concede":        "Briefly acknowledge one minor point from your opponent, then pivot to why you still win overall.",
    }

    history_text = ""
    for h in history[-4:]:  # last 4 turns for context
        speaker = "ALPHA" if h["speaker"] == "proposer" else "NEXUS"
        history_text += f"\n{speaker}: {h['content']}"

    system = AGENT_PROMPTS[role]
    user_prompt = (
        f"Debate topic: \"{topic}\"\n"
        f"Turn {turn_number}. Your action: {action_instructions.get(action, 'Make your argument.')}\n"
        f"{'Recent debate history:' + history_text if history_text else 'You are giving the opening statement.'}"
    )

    try:
        if role == "proposer":
            messages = [
                {"role": "system", "content": system},
                {"role": "user",   "content": user_prompt},
            ]
            return await call_openrouter(messages)
        else:
            return await call_gemini(user_prompt, system=system, model=OPPONENT_MODEL)

    except Exception as e:
        # Graceful fallback — structured stub with action context
        print(f"[LLM fallback] {role} ({action}): {e}")
        return _stub_argument(role, topic, action, turn_number)


async def evaluate_argument(argument: str, topic: str) -> dict:
    """
    Score an argument using Google Gemini Flash as evaluator.
    Returns {"logic": float, "evidence": float, "persuasion": float, "emotion": float, "fallacies": list}
    Falls back to heuristic scores if API is unavailable.
    """
    prompt = (
        f"{EVALUATOR_PROMPT}\n\n"
        f"Topic: \"{topic}\"\n"
        f"Argument to evaluate:\n{argument}"
    )

    try:
        raw = await call_gemini(prompt, model=EVALUATOR_MODEL, temperature=0.1, max_tokens=200)
        # Extract JSON from response
        start = raw.find("{")
        end   = raw.rfind("}") + 1
        if start != -1 and end > start:
            return json.loads(raw[start:end])
    except Exception as e:
        print(f"[Evaluator fallback]: {e}")

    # Heuristic fallback
    return _heuristic_scores(argument)


# ── Stubs & heuristics ─────────────────────────────────────────────────────────

def _stub_argument(role: str, topic: str, action: str, turn: int) -> str:
    name = "ALPHA" if role == "proposer" else "NEXUS"
    stubs = {
        "attack":         f"My opponent's position on '{topic}' fundamentally misrepresents the evidence. Multiple peer-reviewed studies from 2023-2024 demonstrate the opposite of what they claim.",
        "defend":         f"My core argument remains robust: the evidence clearly supports the position that '{topic}' requires the structured approach I've outlined.",
        "cite_evidence":  f"According to a 2024 meta-analysis covering 47 studies, the empirical consensus strongly supports action on '{topic}'. These findings have been replicated across multiple independent research groups.",
        "appeal_emotion": f"We must not lose sight of the human stakes here. The question of '{topic}' directly affects millions of people whose futures depend on the decisions we make today.",
        "summarize":      f"To summarise: on '{topic}', the evidence, the logic, and the ethical considerations all point in one direction. My opponent has failed to address any of my core points substantively.",
        "ask_question":   f"I ask my opponent directly: if your position on '{topic}' is correct, why do the empirical data consistently show the opposite outcome? Name one successful real-world example.",
        "concede":        f"I'll grant my opponent makes a narrow point. However, even accepting their premise, the broader conclusion about '{topic}' still firmly supports my overall position.",
    }
    return stubs.get(action, f"[Turn {turn}] {name} maintains their position on '{topic}'.")


def _heuristic_scores(text: str) -> dict:
    import re
    evidence_kw = ["study", "research", "data", "according", "percent", "%", "published", "evidence", "found"]
    fallacy_patterns = {
        "Ad Hominem":     r"\b(stupid|wrong|naive|fool|idiot)\b",
        "Slippery Slope": r"\b(inevitably|always leads|will lead to|next step)\b",
        "Straw Man":      r"\b(you said|you claim|your argument is|you believe)\b",
    }
    evidence_score = min(1.0, sum(1 for k in evidence_kw if k in text.lower()) * 0.15)
    logic_score    = min(1.0, 0.3 + len(text) / 1500)
    persuasion     = min(1.0, (evidence_score + logic_score) / 2 + 0.1)
    emotion_score  = min(1.0, sum(1 for w in ["must", "urgent", "critical", "vital", "human"] if w in text.lower()) * 0.2)
    fallacies      = [name for name, pat in fallacy_patterns.items() if re.search(pat, text, re.I)]
    return {
        "logic": round(logic_score, 2),
        "evidence": round(evidence_score, 2),
        "persuasion": round(persuasion, 2),
        "emotion": round(emotion_score, 2),
        "fallacies": fallacies,
    }
