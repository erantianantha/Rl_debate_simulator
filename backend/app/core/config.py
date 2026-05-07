"""
config.py — Central configuration loaded from .env
All RL hyperparams, model names, reward weights, and debate settings.
"""
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "../../../.env"))

# ── LLM ──────────────────────────────────────────────────────────────────────
OPENROUTER_API_KEY   = os.getenv("OPENROUTER_API_KEY", "")
GOOGLE_API_KEY       = os.getenv("GOOGLE_API_KEY", "")

# ALPHA (proposer) → OpenRouter (can route to GPT-4, Claude, Llama, etc.)
# NEXUS (opponent) → Google Gemini
# EVALUATOR        → Gemini 1.5 Flash (fastest + cheapest for scoring)
PROPOSER_MODEL       = os.getenv("PROPOSER_MODEL",  "openai/gpt-4-turbo")
OPPONENT_MODEL       = os.getenv("OPPONENT_MODEL",  "gemini-1.5-pro")
EVALUATOR_MODEL      = os.getenv("EVALUATOR_MODEL", "gemini-1.5-flash")

# ── RL Hyperparameters ────────────────────────────────────────────────────────
RL_ALGORITHM         = os.getenv("RL_ALGORITHM",        "PPO")
LEARNING_RATE        = float(os.getenv("RL_LEARNING_RATE",    "0.0003"))
GAMMA                = float(os.getenv("RL_GAMMA",            "0.99"))
BATCH_SIZE           = int(os.getenv("RL_BATCH_SIZE",         "64"))
N_STEPS              = int(os.getenv("RL_N_STEPS",            "2048"))
N_EPOCHS             = int(os.getenv("RL_N_EPOCHS",           "10"))
CLIP_RANGE           = float(os.getenv("RL_CLIP_RANGE",       "0.2"))
ENT_COEF             = float(os.getenv("RL_ENT_COEF",         "0.01"))
MAX_GRAD_NORM        = float(os.getenv("RL_MAX_GRAD_NORM",    "0.5"))
TOTAL_TIMESTEPS      = int(os.getenv("RL_TOTAL_TIMESTEPS",    "1000000"))
CHECKPOINT_FREQ      = int(os.getenv("RL_CHECKPOINT_FREQ",    "10000"))
SELF_PLAY            = os.getenv("RL_SELF_PLAY", "true").lower() == "true"

# ── Reward Weights ────────────────────────────────────────────────────────────
W_PERSUASION         = float(os.getenv("REWARD_PERSUASION_WEIGHT", "0.35"))
W_FACTUALITY         = float(os.getenv("REWARD_FACTUALITY_WEIGHT", "0.30"))
W_COHERENCE          = float(os.getenv("REWARD_COHERENCE_WEIGHT",  "0.20"))
W_TOXICITY           = float(os.getenv("REWARD_TOXICITY_PENALTY",  "0.15"))
FALLACY_PENALTY      = float(os.getenv("FALLACY_PENALTY",          "-0.3"))
CONTRADICTION_PENALTY= float(os.getenv("CONTRADICTION_PENALTY",    "-0.2"))
WIN_BONUS            = float(os.getenv("WIN_BONUS",                "1.0"))

# ── Debate Engine ─────────────────────────────────────────────────────────────
MAX_TURNS            = int(os.getenv("MAX_TURNS_PER_DEBATE",   "12"))
TURN_TIMEOUT         = int(os.getenv("TURN_TIMEOUT_SECONDS",   "30"))
MAX_TOKENS_PER_TURN  = int(os.getenv("MAX_TOKENS_PER_TURN",    "512"))
DEBATE_TEMPERATURE   = float(os.getenv("DEBATE_TEMPERATURE",   "0.85"))
MEMORY_WINDOW        = int(os.getenv("MEMORY_WINDOW",          "6"))

# ── Server ────────────────────────────────────────────────────────────────────
API_HOST             = os.getenv("API_HOST", "0.0.0.0")
API_PORT             = int(os.getenv("API_PORT", "8000"))
CORS_ORIGINS         = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
DEBUG                = os.getenv("DEBUG", "true").lower() == "true"
