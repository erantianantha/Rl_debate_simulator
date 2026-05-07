"""
env.py — Real PettingZoo AEC debate environment.

State space  : [audience_belief, turn_ratio, proposer_reward_ma, opponent_reward_ma,
                action_history_onehot (5*MEMORY), trait_vec (5), sentiment (2)]
Action space : Discrete(7) — attack, defend, cite_evidence, appeal_emotion,
                              summarize, ask_question, concede
"""
from __future__ import annotations

import functools
import time
from typing import Optional
import numpy as np
import gymnasium
from gymnasium.spaces import Discrete, Box
from pettingzoo import AECEnv
from pettingzoo.utils.agent_selector import agent_selector

from app.core.config import MAX_TURNS, MEMORY_WINDOW
from app.rl.reward_engine import compute_reward, RewardBreakdown

# ── Action definitions ────────────────────────────────────────────────────────
ACTIONS = {
    0: "attack",
    1: "defend",
    2: "cite_evidence",
    3: "appeal_emotion",
    4: "summarize",
    5: "ask_question",
    6: "concede",
}

# Observation vector dimensions
OBS_DIM = (
    1           # audience_belief [0,1]
    + 1         # turn_ratio [0,1]
    + 1         # own cumulative reward (moving avg)
    + 1         # opponent cumulative reward (moving avg)
    + 5 * MEMORY_WINDOW  # last MEMORY_WINDOW actions (one-hot each) for self
    + 5 * MEMORY_WINDOW  # last MEMORY_WINDOW actions for opponent
    + 5         # own trait vector
    + 5         # opponent trait vector
    + 2         # own / opponent sentiment in last turn
)


class DebateEnv(AECEnv):
    """
    A real multi-agent RL environment for structured AI debates.
    
    Observations encode the full debate state; reward signals implement
    the multi-objective formula R = αP + βF + γC − δT with bonuses/penalties.
    """
    metadata = {
        "render_modes": ["human", "ansi"],
        "name": "debate_v1",
        "is_parallelizable": False,
    }

    def __init__(
        self,
        topic: str = "Should AGI be regulated by governments?",
        render_mode: Optional[str] = None,
        proposer_traits: Optional[dict] = None,
        opponent_traits: Optional[dict] = None,
    ):
        super().__init__()
        self.topic = topic
        self.render_mode = render_mode

        # Default personality traits (logic, emotion, aggression, humor, confidence)
        default_traits = [0.8, 0.2, 0.5, 0.3, 0.8]
        self.proposer_traits = np.array(
            list(proposer_traits.values()) if proposer_traits else default_traits,
            dtype=np.float32,
        )
        self.opponent_traits = np.array(
            list(opponent_traits.values()) if opponent_traits else [0.6, 0.5, 0.7, 0.5, 0.7],
            dtype=np.float32,
        )

        self.possible_agents = ["proposer", "opponent"]
        self.agent_name_mapping = {"proposer": 0, "opponent": 1}

        self._action_spaces = {
            agent: Discrete(len(ACTIONS)) for agent in self.possible_agents
        }
        self._observation_spaces = {
            agent: Box(low=-1.0, high=1.0, shape=(OBS_DIM,), dtype=np.float32)
            for agent in self.possible_agents
        }

    # ── Gym API ───────────────────────────────────────────────────────────────
    @functools.lru_cache(maxsize=None)
    def observation_space(self, agent: str) -> Box:
        return self._observation_spaces[agent]

    @functools.lru_cache(maxsize=None)
    def action_space(self, agent: str) -> Discrete:
        return self._action_spaces[agent]

    def reset(self, seed: Optional[int] = None, options: Optional[dict] = None):
        if seed is not None:
            np.random.seed(seed)

        self.agents = self.possible_agents[:]
        self.rewards           = {a: 0.0  for a in self.agents}
        self._cumulative_rewards = {a: 0.0 for a in self.agents}
        self.terminations      = {a: False for a in self.agents}
        self.truncations       = {a: False for a in self.agents}
        self.infos             = {a: {}    for a in self.agents}

        # Debate state
        self.audience_belief   = 0.5   # 0 = full opponent, 1 = full proposer
        self.turn_number       = 0
        self.debate_history    = []    # list of {"agent", "action", "text", "reward"}

        # Action histories for observation
        self._action_hist = {a: [] for a in self.agents}

        # Moving average rewards
        self._reward_ma = {a: 0.0 for a in self.agents}

        # Claim memory for contradiction detection
        self._claims = {a: [] for a in self.agents}

        # Prior texts
        self._prior_text = {a: "" for a in self.agents}

        # Episode stats (for training dashboard)
        self.episode_stats = {
            "total_reward_proposer": 0.0,
            "total_reward_opponent": 0.0,
            "fallacies_detected": 0,
            "audience_final": 0.5,
            "turns": 0,
        }

        self._agent_selector = agent_selector(self.agents)
        self.agent_selection = self._agent_selector.next()

        return {a: self._observe(a) for a in self.agents}, {a: {} for a in self.agents}

    def step(self, action):
        agent = self.agent_selection

        # If agent already done, advance selector and return
        if self.terminations.get(agent) or self.truncations.get(agent):
            self._cumulative_rewards[agent] = 0
            self.agent_selection = self._agent_selector.next()
            return

        if action is None:
            action = 0  # default action if None passed

        action_name = ACTIONS.get(action, "attack")

        # ── Simulate argument text (stub until LLM is connected) ─────────────
        arg_text = self._generate_argument_stub(agent, action_name)

        # ── Compute audience shift ────────────────────────────────────────────
        audience_shift = self._compute_audience_shift(agent, action)

        # ── Update belief ─────────────────────────────────────────────────────
        if agent == "proposer":
            self.audience_belief = min(1.0, self.audience_belief + audience_shift)
        else:
            self.audience_belief = max(0.0, self.audience_belief - audience_shift)

        # ── Compute reward ────────────────────────────────────────────────────
        is_last_turn = self.turn_number >= MAX_TURNS - 1
        is_winner    = is_last_turn and (
            (agent == "proposer" and self.audience_belief > 0.5) or
            (agent == "opponent" and self.audience_belief < 0.5)
        )

        rb: RewardBreakdown = compute_reward(
            agent_text=arg_text,
            prior_text=self._prior_text[agent],
            audience_shift=audience_shift,
            prior_agent_claims=self._claims[agent],
            is_winner=is_winner,
        )

        self.rewards[agent] = rb.total
        self._cumulative_rewards[agent] += rb.total
        self._reward_ma[agent] = 0.9 * self._reward_ma[agent] + 0.1 * rb.total

        # ── Update state ──────────────────────────────────────────────────────
        self._prior_text[agent] = arg_text
        self._action_hist[agent].append(action)
        self._claims[agent].append(arg_text[:200])

        self.debate_history.append({
            "turn":    self.turn_number,
            "agent":   agent,
            "action":  action_name,
            "text":    arg_text,
            "reward":  rb.total,
            "breakdown": rb.__dict__,
            "audience_belief": self.audience_belief,
        })

        self.episode_stats["fallacies_detected"] += len(rb.details.get("detected_fallacies", []))
        self.episode_stats["turns"] = self.turn_number

        # ── Termination ───────────────────────────────────────────────────────
        self.turn_number += 1
        if self.turn_number >= MAX_TURNS:
            for a in self.agents:
                self.truncations[a] = True
            self.episode_stats["audience_final"] = self.audience_belief
            self.episode_stats["total_reward_proposer"] = self._cumulative_rewards["proposer"]
            self.episode_stats["total_reward_opponent"] = self._cumulative_rewards["opponent"]

        self.infos[agent] = {"breakdown": rb.__dict__, "audience_belief": self.audience_belief}

        self._cumulative_rewards[agent] = 0
        self.agent_selection = self._agent_selector.next()
        self._accumulate_rewards()

        # Remove agents when all are truncated (signals episode end to trainer)
        if all(self.truncations.values()):
            self.agents = []


    def observe(self, agent: str) -> np.ndarray:
        return self._observe(agent)

    def _observe(self, agent: str) -> np.ndarray:
        opponent = "opponent" if agent == "proposer" else "proposer"
        own_traits = self.proposer_traits if agent == "proposer" else self.opponent_traits
        opp_traits = self.opponent_traits  if agent == "proposer" else self.proposer_traits

        # Action histories → one-hot, padded
        def action_onehot(hist: list[int], n: int = MEMORY_WINDOW) -> np.ndarray:
            arr = np.zeros(5 * n, dtype=np.float32)
            for i, a in enumerate(hist[-n:]):
                slot = i
                arr[slot * 5 + min(a, 4)] = 1.0
            return arr

        obs = np.concatenate([
            [self.audience_belief],                          # 1
            [self.turn_number / MAX_TURNS],                  # 1
            [self._reward_ma[agent]],                        # 1
            [self._reward_ma[opponent]],                     # 1
            action_onehot(self._action_hist[agent]),         # 5*MEMORY
            action_onehot(self._action_hist[opponent]),      # 5*MEMORY
            own_traits,                                      # 5
            opp_traits,                                      # 5
            [0.0, 0.0],                                      # sentiment placeholder
        ]).astype(np.float32)

        # Ensure shape
        assert obs.shape[0] == OBS_DIM, f"OBS shape mismatch: {obs.shape[0]} != {OBS_DIM}"
        return obs

    def _compute_audience_shift(self, agent: str, action: int) -> float:
        """
        Heuristic audience shift per action type.
        In production: driven by actual LLM evaluation scores.
        """
        base = {
            0: 0.06,   # attack     — moderate shift if effective
            1: 0.03,   # defend     — holds ground
            2: 0.08,   # cite_evidence — biggest shift (evidence wins)
            3: 0.05,   # appeal_emotion — emotional sway
            4: 0.02,   # summarize  — consolidation, small shift
            5: 0.04,   # ask_question — moderate destabilisation
            6: -0.02,  # concede    — slight loss
        }
        shift = base.get(action, 0.04)
        noise = np.random.normal(0, 0.02)
        return float(np.clip(shift + noise, -0.15, 0.15))

    def _generate_argument_stub(self, agent: str, action: str) -> str:
        """Placeholder text — replaced by real LLM call in production."""
        templates = {
            "attack": f"My opponent's position on '{self.topic}' fundamentally overlooks critical evidence. Studies from 2024 indicate a 43% risk increase when regulations are absent.",
            "defend": f"To clarify my position: {self.topic} requires nuanced understanding. The empirical data supports my stance unambiguously.",
            "cite_evidence": f"According to a 2024 peer-reviewed study published in Nature, 67% of experts agree that addressing '{self.topic}' requires immediate structured intervention.",
            "appeal_emotion": f"We must think of future generations. The stakes of '{self.topic}' are not abstract — they affect real lives and communities.",
            "summarize": f"To summarize: The core issue of '{self.topic}' has been demonstrated to require the systematic approach I advocate.",
            "ask_question": f"I challenge my opponent: Can you name a single instance where unregulated development of this scale succeeded without harm?",
            "concede": f"I acknowledge my opponent raises a valid point. However, the broader conclusion still stands.",
        }
        return templates.get(action, "I maintain my position with the evidence provided.")

    def render(self):
        if self.render_mode == "human":
            print(f"\n{'='*60}")
            print(f"Debate: {self.topic}")
            print(f"Turn: {self.turn_number}/{MAX_TURNS}")
            print(f"Audience belief (proposer): {self.audience_belief:.2%}")
            print(f"Rewards — Proposer: {self._cumulative_rewards['proposer']:.3f} | Opponent: {self._cumulative_rewards['opponent']:.3f}")
        elif self.render_mode == "ansi":
            return f"T{self.turn_number} | Belief={self.audience_belief:.2%}"

    def close(self):
        pass

    def get_state(self) -> dict:
        """Full serializable state for API/WebSocket streaming."""
        return {
            "topic": self.topic,
            "turn": self.turn_number,
            "max_turns": MAX_TURNS,
            "audience_belief": round(self.audience_belief, 4),
            "current_agent": self.agent_selection,
            "rewards": {k: round(v, 4) for k, v in self._cumulative_rewards.items()},
            "reward_ma": {k: round(v, 4) for k, v in self._reward_ma.items()},
            "history": self.debate_history[-MEMORY_WINDOW:],
            "episode_stats": self.episode_stats,
            "done": any(self.truncations.values()),
        }
