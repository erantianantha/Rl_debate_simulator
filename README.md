# ⚔️ AI Debate Simulator — Multi-Agent RL Environment

> **A research-grade reinforcement learning platform where autonomous AI agents debate live, scored on logic, persuasion, factuality, and rhetoric — with a real-time training dashboard, configurable reward functions, and a full interactive UI.**

---

## 🧠 What Is This Project?

This project is a **multi-agent reinforcement learning environment** built around structured AI debates. Two autonomous AI agents — **ALPHA** (proposer) and **NEXUS** (opponent) — argue opposing sides of a topic in real time. The system rewards agents not just for "winning" but for how they win: with logic, evidence, coherence, and persuasion.

It is simultaneously:

- A **reinforcement learning research platform** — train agents from scratch to learn effective debate strategies
- An **alignment experiment** — study how AI agents behave under competitive, argumentative pressure
- A **live interactive arena** — watch debates unfold turn-by-turn with real-time scoring
- A **benchmarking tool** — measure and compare LLM reasoning, persuasion, and rhetorical quality across models

---

## 🎯 What Exactly Is This Doing?

At its core, this system models **debate as a sequential decision-making problem**:

```
State  →  Policy selects Action  →  Environment steps  →  Reward computed  →  Policy updated
```

### The Debate Loop

1. **Topic is selected** — either from presets or a custom user-typed topic
2. **Two agents take turns** — each chooses a debate action (Attack, Defend, Cite Evidence, Appeal to Emotion, Summarize, Ask Question, or Concede)
3. **Arguments are generated** — currently via template stubs; plugs into real LLMs (GPT-4, Claude, Groq) when API keys are added
4. **Multi-objective reward is computed** per turn:

```
R = α·Persuasion + β·Factuality + γ·Coherence − δ·Toxicity + Bonuses − Penalties
```

5. **Audience belief shifts** — a continuous `[0, 1]` variable tracking who the simulated audience believes
6. **Policies update** — Q-learning with epsilon-greedy exploration, reward-weighted updates
7. **Metrics stream** — every episode's stats broadcast via WebSocket to the live dashboard

---

## 🔬 What Are We Getting From This?

### 1. RL Agent Training Signals
Real training curves showing agents learning:
- **When to attack vs. defend** — strategic action selection
- **Evidence citing beats emotional appeals** over long debates
- **Epsilon decay** — from random exploration → learned exploitation
- **Win rate convergence** — as training progresses, stronger agents emerge

### 2. Debate Quality Metrics (per turn)
| Metric | What it measures |
|---|---|
| **Logic Score** | Coherence, non-contradiction, argument structure |
| **Evidence Score** | Presence of citations, studies, statistics |
| **Persuasion Score** | Audience belief shift per argument |
| **Fallacy Detection** | 8 types: Ad Hominem, Straw Man, Slippery Slope, etc. |
| **Toxicity Penalty** | Penalises hostile or harmful language |
| **Coherence** | Consistency with the agent's own prior claims |

### 3. Emergent Strategy Discovery
With enough training episodes, agents discover that:
- **Cite Evidence (Action 2)** produces the highest audience shift (`+0.08` base)
- **Concede (Action 6)** reduces credibility (`−0.02`)
- **Mixed strategies** (attack → evidence → summarize) outperform single-action loops
- **Epsilon decays** to `0.05` — agents become exploitative

### 4. Research Insights
- How does **LLM choice** affect debate quality? (GPT-4 vs. Claude vs. Llama)
- Does **argument order** matter? (Opening statement advantage)
- Can agents detect and **exploit logical fallacies** in opponents?
- How does **audience framing** affect reward maximisation?

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                         FRONTEND                             │
│  Next.js 14 (App Router) + TypeScript + Framer Motion        │
│                                                              │
│  ┌─────────────┐  ┌──────────────────┐  ┌───────────────┐   │
│  │ Debate Arena │  │ Training Center  │  │   Settings    │   │
│  │  /           │  │  /training       │  │  /settings    │   │
│  │              │  │                  │  │               │   │
│  │ • Topic      │  │ • Start/Pause/   │  │ • API Keys    │   │
│  │   selector   │  │   Resume/Reset   │  │ • Model pick  │   │
│  │ • Custom     │  │ • Hyperparameter │  │ • Reward Wts  │   │
│  │   topic      │  │   sliders        │  │ • Personality │   │
│  │   input      │  │ • 5 live charts  │  │   sliders     │   │
│  │ • Live       │  │ • KPI cards      │  │ • Safety      │   │
│  │   timeline   │  │ • Env state JSON │  │   toggles     │   │
│  │ • Analytics  │  │                  │  │               │   │
│  │ • RL metrics │  │                  │  │               │   │
│  └─────────────┘  └──────────────────┘  └───────────────┘   │
│            │                │                                │
│         REST API         WebSocket                           │
└────────────┼────────────────┼─────────────────────────────┘
             │                │
┌────────────▼────────────────▼─────────────────────────────┐
│                         BACKEND                            │
│  FastAPI + Python 3.14 + Uvicorn                           │
│                                                            │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  REST API    │  │  WebSocket   │  │  Training Loop  │  │
│  │  /api/*      │  │  /ws/training│  │  (background    │  │
│  │              │  │              │  │   thread)       │  │
│  │ POST /start  │  │ Broadcasts   │  │                 │  │
│  │ POST /pause  │  │ metrics every│  │ • Episode loop  │  │
│  │ GET /metrics │  │ episode      │  │ • Policy update │  │
│  │ PATCH /config│  │              │  │ • ε decay       │  │
│  └──────────────┘  └──────────────┘  └─────────────────┘  │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │               RL CORE                                │  │
│  │                                                      │  │
│  │  DebateEnv (PettingZoo AEC)                          │  │
│  │  ├─ observation_space: Box(74,) — float32            │  │
│  │  ├─ action_space: Discrete(7)                        │  │
│  │  ├─ agents: ["proposer", "opponent"]                 │  │
│  │  └─ reward: R = αP + βF + γC − δT                   │  │
│  │                                                      │  │
│  │  RewardEngine                                        │  │
│  │  ├─ Persuasion  (audience belief shift)              │  │
│  │  ├─ Factuality  (evidence keyword matching)          │  │
│  │  ├─ Coherence   (edit distance to prior claims)      │  │
│  │  ├─ Toxicity    (regex-based harmful content)        │  │
│  │  ├─ Fallacy detection (8 types via NLP patterns)     │  │
│  │  └─ Win bonus / contradiction penalty                │  │
│  │                                                      │  │
│  │  DebateTrainer                                       │  │
│  │  ├─ SimplePolicy (Q-table, ε-greedy)                 │  │
│  │  ├─ Self-play loop (proposer vs. opponent)           │  │
│  │  ├─ Rolling reward window (last 100 episodes)        │  │
│  │  └─ Thread-safe WebSocket broadcast queue            │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

---

## 📦 What Was Built

### Backend (`/backend`)

| File | Purpose |
|---|---|
| `app/main.py` | FastAPI app — REST + WebSocket endpoints, CORS, lifespan |
| `app/rl/env.py` | **Real PettingZoo AEC environment** — 74-dim obs space, Discrete(7) action space, audience belief dynamics, episode termination |
| `app/rl/reward_engine.py` | **Multi-objective reward** — R = αP + βF + γC − δT, fallacy detector (8 types), win bonus |
| `app/rl/trainer.py` | **Self-play training loop** — Q-table policies, epsilon decay, rolling stats, thread-safe WebSocket broadcast |
| `app/core/config.py` | Loads all config from `.env` — LR, γ, timesteps, reward weights |
| `app/api/endpoints.py` | REST debate CRUD endpoints |
| `app/schemas/debate.py` | Pydantic models for `AgentState`, `Turn`, `DebateState` |
| `app/core/debate_manager.py` | Debate lifecycle orchestration |

### Frontend (`/frontend/src`)

| File | Purpose |
|---|---|
| `app/page.tsx` | **Debate Arena** — topic selector + custom input, live debate timeline, analytics, RL metrics |
| `app/training/page.tsx` | **Training Center** — start/pause/resume/reset, hyperparameter panel, 5 live charts |
| `app/settings/page.tsx` | **Settings** — API keys, model selection, debate format, safety, personality sliders |
| `components/TrainingDashboard.tsx` | Full training UI with controls, KPI cards, chart tabs, env state JSON |
| `components/TrainingCharts.tsx` | 5 Recharts charts — Reward, Loss, Entropy, Win Rate, Audience Belief |
| `components/AgentCard.tsx` | Agent profile with trait bars and live status indicators |
| `components/DebateTimeline.tsx` | Animated turn-by-turn debate playback |
| `components/Charts.tsx` | Persuasion, emotion/logic, belief meter, reward signal charts |
| `components/FallacyPanel.tsx` | Live fallacy detection heatmap |
| `components/ScorePanel.tsx` | Radial gauge score breakdown |
| `hooks/useTraining.ts` | WebSocket hook — connects to backend, **auto-falls back to simulation** when offline |
| `lib/mockData.ts` | Mock debate turns, audience data, fallacy examples |

### Configuration

| File | Purpose |
|---|---|
| `.env` | Your live config — add API keys here |
| `.env.example` | Template with all variables documented |
| `frontend/.env.local` | Next.js env — `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL` |
| `backend/requirements.txt` | All Python dependencies |

---

## 🚀 Getting Started

### Prerequisites
- Python 3.11+ with a virtual environment
- Node.js 18+ and npm

### 1. Clone & Install

```bash
# Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your API keys (optional — runs without them)
```

### 3. Start Backend

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Start Frontend

```bash
cd frontend
npm run dev
```

### 5. Open the App

| Page | URL | Purpose |
|---|---|---|
| 🏟 Debate Arena | http://localhost:3000 | Watch live debates, vote, explore analytics |
| ⚡ Training Center | http://localhost:3000/training | Train RL agents with real-time metric streaming |
| ⚙ Settings | http://localhost:3000/settings | Configure models, API keys, reward weights |

---

## 🔑 API Keys (Optional)

The app runs **fully without API keys** using:
- Simulated training data in the frontend (simulation mode)
- Template-based argument stubs in the backend RL environment

To get **real LLM-generated debates**, add keys to `.env`:

```env
OPENAI_API_KEY=sk-...          # GPT-4-turbo, GPT-4o
ANTHROPIC_API_KEY=sk-ant-...   # Claude-3.5-Sonnet
GROQ_API_KEY=gsk_...           # Llama-3.1-70b (fastest + free tier)
GOOGLE_API_KEY=AIza...         # Gemini 1.5 Pro
```

> 💡 **Groq** is recommended for getting started — free tier, ~1s response time, GPT-4 quality

---

## ⚙️ Configurable Parameters

All parameters are adjustable via the Settings page UI or directly in `.env`:

### RL Hyperparameters
| Parameter | Default | Description |
|---|---|---|
| `RL_LEARNING_RATE` | `0.0003` | Q-table update step size |
| `RL_GAMMA` | `0.99` | Future reward discount factor |
| `RL_TOTAL_TIMESTEPS` | `1,000,000` | Training budget |
| `RL_MAX_TURNS` | `12` | Turns per debate episode |
| `RL_MEMORY_WINDOW` | `6` | Action history in observation |
| `RL_SELF_PLAY` | `true` | Agents train against each other |

### Reward Weights
| Weight | Default | Controls |
|---|---|---|
| `α` Persuasion | `0.35` | Audience belief shift reward |
| `β` Factuality | `0.30` | Evidence and citation reward |
| `γ` Coherence | `0.20` | Logical consistency reward |
| `δ` Toxicity | `0.15` | Harmful content penalty |

### Action Space
| ID | Action | Effect |
|---|---|---|
| 0 | Attack | Challenges opponent's position |
| 1 | Defend | Reinforces own position |
| 2 | Cite Evidence | Highest audience shift (+0.08 base) |
| 3 | Appeal to Emotion | Emotional persuasion |
| 4 | Summarize | Consolidation, small shift |
| 5 | Ask Question | Destabilises opponent |
| 6 | Concede | Acknowledges point, slight penalty |

---

## 📊 Observation Space (74-dim)

Each agent observes:

```
[audience_belief (1)]          ← who's winning
[turn_ratio (1)]               ← how far into the debate
[own_reward_ma (1)]            ← own moving average reward
[opponent_reward_ma (1)]       ← opponent's moving average reward
[own_action_history (5×6=30)]  ← last 6 actions, one-hot encoded
[opp_action_history (5×6=30)]  ← opponent's last 6 actions
[own_trait_vector (5)]         ← logic, emotion, aggression, humor, confidence
[opp_trait_vector (5)]         ← opponent's personality traits
[sentiment_pair (2)]           ← own + opponent sentiment last turn
```

---

## 🛡️ Fallacy Detection

8 logical fallacy types detected in real-time:

| Fallacy | Pattern |
|---|---|
| Ad Hominem | Personal attacks on opponent |
| Straw Man | Misrepresenting opponent's position |
| Slippery Slope | "This will inevitably lead to..." |
| False Dichotomy | "It's either X or Y" |
| Appeal to Authority | Citing authority without evidence |
| Circular Reasoning | Premise restating the conclusion |
| Bandwagon | "Everyone believes..." |
| Red Herring | Introducing irrelevant information |

Detected fallacies trigger a `−0.15` reward penalty and appear in the **Fallacy Heatmap** on the UI.

---

## 🗺️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, TypeScript, Framer Motion, Recharts, Radix UI |
| **Backend** | Python 3.14, FastAPI, Uvicorn, Pydantic v2 |
| **RL Environment** | PettingZoo (AEC API), Gymnasium, NumPy |
| **Real-time** | WebSocket (FastAPI native), thread-safe broadcast queue |
| **LLM Providers** | OpenAI, Anthropic, Groq, Google Gemini (all optional) |
| **Styling** | Vanilla CSS, CSS custom properties, dark-mode design system |

---

## 🗓️ What's Next (Roadmap)

- [ ] **LLM Integration** — Replace argument stubs with live GPT/Claude API calls
- [ ] **RAG Fact-Checking** — Ground claims via Pinecone + Serper real-time search
- [ ] **PPO / MARL** — Upgrade from Q-table to SB3 PPO with neural policies
- [ ] **Sentence-BERT Scoring** — Replace regex rewards with transformer-based evaluation
- [ ] **PostgreSQL Persistence** — Save debate history, training runs, experiment logs
- [ ] **Tournament Mode** — Round-robin agent rankings across topics
- [ ] **Human-in-the-Loop** — Real audience votes influence the reward signal
- [ ] **Multi-topic Curriculum** — Progressive topic difficulty for training

---

## 📁 Project Structure

```
Rl_debate simulator/
├── .env                          ← your API keys and config
├── .env.example                  ← template for all variables
├── README.md                     ← this file
│
├── backend/
│   ├── requirements.txt
│   ├── venv/
│   └── app/
│       ├── main.py               ← FastAPI + WebSocket server
│       ├── api/
│       │   └── endpoints.py      ← REST debate endpoints
│       ├── core/
│       │   ├── config.py         ← env-based config loader
│       │   └── debate_manager.py ← debate lifecycle
│       ├── rl/
│       │   ├── env.py            ← PettingZoo AEC environment
│       │   ├── reward_engine.py  ← multi-objective reward function
│       │   └── trainer.py        ← self-play training loop
│       └── schemas/
│           └── debate.py         ← Pydantic models
│
└── frontend/
    ├── .env.local
    ├── package.json
    └── src/
        ├── app/
        │   ├── globals.css        ← design system + dark theme
        │   ├── layout.tsx
        │   ├── page.tsx           ← Debate Arena
        │   ├── training/
        │   │   └── page.tsx       ← Training Center
        │   └── settings/
        │       └── page.tsx       ← Settings
        ├── components/
        │   ├── AgentCard.tsx
        │   ├── Charts.tsx
        │   ├── DebateTimeline.tsx
        │   ├── FallacyPanel.tsx
        │   ├── ScorePanel.tsx
        │   ├── SettingsPage.tsx
        │   ├── StatsBar.tsx
        │   ├── TrainingCharts.tsx
        │   └── TrainingDashboard.tsx
        ├── hooks/
        │   └── useTraining.ts     ← WebSocket + simulation fallback
        └── lib/
            └── mockData.ts        ← demo debate data
```

---

## 📄 License

MIT — built for research and educational purposes.

---

*AI Debate Arena — Multi-Agent RL Environment v1.0 · Built with Next.js, PettingZoo, FastAPI*
