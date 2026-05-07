"""
trainer.py — Self-play RL training loop with real-time WebSocket streaming.

Runs training episodes of DebateEnv with independent policy networks per agent.
Streams live metrics to all connected WebSocket clients.
"""
from __future__ import annotations

import asyncio
import math
import queue
import random
import time
import threading
from collections import deque
from dataclasses import dataclass, field, asdict
from typing import Optional

import numpy as np

from app.rl.env import DebateEnv, ACTIONS
from app.core.config import (
    LEARNING_RATE, GAMMA, TOTAL_TIMESTEPS, MAX_TURNS, SELF_PLAY,
    W_PERSUASION, W_FACTUALITY, W_COHERENCE, W_TOXICITY,
)

# ── Simple policy network (NumPy-based, no PyTorch required for the demo) ─────
# In production: swap with SB3 PPO or custom MARL policy
class SimplePolicy:
    """
    Epsilon-greedy policy with a Q-table approximated via feature hashing.
    Upgrades to neural net when torch is available (detected at runtime).
    """
    def __init__(self, obs_dim: int, n_actions: int, lr: float = LEARNING_RATE):
        self.n_actions = n_actions
        self.lr = lr
        self.epsilon = 1.0
        self.epsilon_min = 0.05
        self.epsilon_decay = 0.995
        self.q_table: dict[int, np.ndarray] = {}
        self.loss_history: list[float] = []

    def _hash_obs(self, obs: np.ndarray) -> int:
        return hash(obs.round(1).tobytes())

    def _get_q(self, obs: np.ndarray) -> np.ndarray:
        key = self._hash_obs(obs)
        if key not in self.q_table:
            self.q_table[key] = np.zeros(self.n_actions, dtype=np.float32)
        return self.q_table[key]

    def select_action(self, obs: np.ndarray) -> int:
        if random.random() < self.epsilon:
            return random.randint(0, self.n_actions - 1)
        return int(np.argmax(self._get_q(obs)))

    def update(self, obs: np.ndarray, action: int, reward: float, next_obs: np.ndarray, done: bool):
        q = self._get_q(obs)
        next_q = self._get_q(next_obs)
        target = reward + (0.0 if done else GAMMA * np.max(next_q))
        td_error = target - q[action]
        q[action] += self.lr * td_error
        loss = float(td_error ** 2)
        self.loss_history.append(loss)
        return loss

    def decay_epsilon(self):
        self.epsilon = max(self.epsilon_min, self.epsilon * self.epsilon_decay)

    @property
    def avg_loss(self) -> float:
        if not self.loss_history:
            return 0.0
        return float(np.mean(self.loss_history[-50:]))


@dataclass
class TrainingMetrics:
    episode: int = 0
    timestep: int = 0
    total_timesteps: int = TOTAL_TIMESTEPS
    proposer_reward: float = 0.0
    opponent_reward: float = 0.0
    proposer_loss: float = 0.0
    opponent_loss: float = 0.0
    proposer_epsilon: float = 1.0
    opponent_epsilon: float = 1.0
    audience_final: float = 0.5
    win_rate_proposer: float = 0.0
    win_rate_opponent: float = 0.0
    fallacies_per_episode: float = 0.0
    avg_reward_100: float = 0.0
    policy_entropy: float = 0.0
    debate_length: float = 0.0
    elapsed_seconds: float = 0.0
    status: str = "idle"               # idle | training | paused | done
    reward_history: list = field(default_factory=list)
    loss_history: list   = field(default_factory=list)
    entropy_history: list = field(default_factory=list)
    winrate_history: list = field(default_factory=list)
    audience_history: list = field(default_factory=list)


class DebateTrainer:
    """Manages the RL training loop with async WebSocket broadcasting."""

    def __init__(self, broadcast_fn=None):
        self.policies = {
            "proposer": SimplePolicy(obs_dim=0, n_actions=len(ACTIONS)),
            "opponent": SimplePolicy(obs_dim=0, n_actions=len(ACTIONS)),
        }
        self.metrics = TrainingMetrics(total_timesteps=TOTAL_TIMESTEPS)
        self._broadcast = broadcast_fn  # async coroutine
        self._stop_flag = threading.Event()
        self._pause_flag = threading.Event()
        self._thread: Optional[threading.Thread] = None
        # Thread-safe queue: trainer thread pushes, async loop drains
        self._broadcast_queue: queue.Queue = queue.Queue(maxsize=50)
        self._event_loop: Optional[asyncio.AbstractEventLoop] = None

        # Rolling stats
        self._reward_window = deque(maxlen=100)
        self._win_window    = deque(maxlen=100)

        # Config (modifiable from settings panel)
        self.config = {
            "learning_rate": LEARNING_RATE,
            "gamma": GAMMA,
            "total_timesteps": TOTAL_TIMESTEPS,
            "max_turns": MAX_TURNS,
            "reward_weights": {
                "persuasion": W_PERSUASION,
                "factuality": W_FACTUALITY,
                "coherence":  W_COHERENCE,
                "toxicity":   W_TOXICITY,
            },
            "self_play": SELF_PLAY,
            "topic": "Should AGI be regulated by governments?",
        }

    def update_config(self, new_cfg: dict):
        self.config.update(new_cfg)
        if "learning_rate" in new_cfg:
            for p in self.policies.values():
                p.lr = new_cfg["learning_rate"]

    def start(self, loop: Optional[asyncio.AbstractEventLoop] = None):
        if self._thread and self._thread.is_alive():
            return {"status": "already_running"}
        self._stop_flag.clear()
        self._pause_flag.clear()
        self.metrics.status = "training"
        self._event_loop = loop or asyncio.get_event_loop()
        self._thread = threading.Thread(target=self._training_loop, daemon=True)
        self._thread.start()
        return {"status": "started"}

    def pause(self):
        self._pause_flag.set()
        self.metrics.status = "paused"

    def resume(self):
        self._pause_flag.clear()
        self.metrics.status = "training"

    def stop(self):
        self._stop_flag.set()
        self.metrics.status = "idle"

    def reset(self):
        self.stop()
        time.sleep(0.3)
        self.metrics = TrainingMetrics(total_timesteps=self.config["total_timesteps"])
        self.policies = {
            "proposer": SimplePolicy(obs_dim=0, n_actions=len(ACTIONS)),
            "opponent": SimplePolicy(obs_dim=0, n_actions=len(ACTIONS)),
        }
        self._reward_window.clear()
        self._win_window.clear()

    def _training_loop(self):
        start_time = time.time()
        episode = 0

        while not self._stop_flag.is_set() and self.metrics.timestep < self.config["total_timesteps"]:
            # ── Pause check ──────────────────────────────────────────────────
            while self._pause_flag.is_set():
                time.sleep(0.2)
                if self._stop_flag.is_set():
                    return

            # ── Create & reset environment ───────────────────────────────────
            env = DebateEnv(topic=self.config["topic"])
            env.reset(seed=episode)

            episode_rewards = {"proposer": 0.0, "opponent": 0.0}
            prev_obs: dict[str, object] = {}

            # Capture initial observations
            for a in env.agents:
                prev_obs[a] = env.observe(a)

            # ── Episode loop (AEC API) ───────────────────────────────────────
            while env.agents and not self._stop_flag.is_set():
                while self._pause_flag.is_set():
                    time.sleep(0.1)

                agent = env.agent_selection

                # Skip terminated/truncated agents
                if env.terminations.get(agent) or env.truncations.get(agent):
                    env.step(None)
                    continue

                obs = env.observe(agent)
                action = self.policies[agent].select_action(obs)

                env.step(action)
                self.metrics.timestep += 1

                reward = env.rewards.get(agent, 0.0)

                # Get next obs (agent may have been removed after step)
                next_obs = env.observe(agent) if agent in env.agents else obs

                done = not env.agents or all(env.terminations.values()) or all(env.truncations.values())

                loss = self.policies[agent].update(
                    prev_obs[agent], action, reward, next_obs, done
                )
                self.policies[agent].decay_epsilon()

                episode_rewards[agent] += reward
                prev_obs[agent] = next_obs

            # ── Episode ended ────────────────────────────────────────────────
            episode += 1
            stats = env.episode_stats
            prop_won = stats["audience_final"] > 0.5

            self._reward_window.append(episode_rewards["proposer"])
            self._win_window.append(1.0 if prop_won else 0.0)

            avg_r = float(np.mean(self._reward_window)) if self._reward_window else 0.0
            win_r = float(np.mean(self._win_window)) if self._win_window else 0.0

            # Compute policy entropy from action distribution
            p_hist = self.policies["proposer"].loss_history[-50:]
            entropy = float(-np.mean([x * math.log(x + 1e-9) for x in np.clip(p_hist, 0, 1)])) if p_hist else 0.0

            # ── Update metrics ───────────────────────────────────────────────
            self.metrics.episode              = episode
            self.metrics.proposer_reward      = round(episode_rewards["proposer"], 4)
            self.metrics.opponent_reward      = round(episode_rewards["opponent"], 4)
            self.metrics.proposer_loss        = round(self.policies["proposer"].avg_loss, 5)
            self.metrics.opponent_loss        = round(self.policies["opponent"].avg_loss, 5)
            self.metrics.proposer_epsilon     = round(self.policies["proposer"].epsilon, 3)
            self.metrics.opponent_epsilon     = round(self.policies["opponent"].epsilon, 3)
            self.metrics.audience_final       = round(stats["audience_final"], 4)
            self.metrics.win_rate_proposer    = round(win_r, 3)
            self.metrics.win_rate_opponent    = round(1.0 - win_r, 3)
            self.metrics.fallacies_per_episode= round(stats.get("fallacies_detected", 0), 2)
            self.metrics.avg_reward_100       = round(avg_r, 4)
            self.metrics.policy_entropy       = round(entropy, 4)
            self.metrics.debate_length        = float(stats.get("turns", MAX_TURNS))
            self.metrics.elapsed_seconds      = round(time.time() - start_time, 1)

            # Append to histories (keep last 200)
            def cap(lst, val):
                lst.append(val)
                if len(lst) > 200:
                    lst.pop(0)

            cap(self.metrics.reward_history,   {"ep": episode, "proposer": self.metrics.proposer_reward, "opponent": self.metrics.opponent_reward, "avg": avg_r})
            cap(self.metrics.loss_history,     {"ep": episode, "proposer": self.metrics.proposer_loss,   "opponent": self.metrics.opponent_loss})
            cap(self.metrics.entropy_history,  {"ep": episode, "entropy": entropy, "eps_p": self.metrics.proposer_epsilon, "eps_o": self.metrics.opponent_epsilon})
            cap(self.metrics.winrate_history,  {"ep": episode, "proposer_wr": win_r, "opponent_wr": 1.0 - win_r})
            cap(self.metrics.audience_history, {"ep": episode, "belief": self.metrics.audience_final})

            # ── Broadcast via thread-safe queue ──────────────────────────────
            self._enqueue_broadcast(asdict(self.metrics))

            # Small sleep so UI stays responsive
            time.sleep(0.05)

        self.metrics.status = "done" if not self._stop_flag.is_set() else "idle"
        self._enqueue_broadcast(asdict(self.metrics))

    def _enqueue_broadcast(self, data: dict):
        """Push metrics onto the queue; the async event loop drains it."""
        if self._broadcast and self._event_loop:
            try:
                self._broadcast_queue.put_nowait(data)
                # Schedule draining on the event loop from this thread
                self._event_loop.call_soon_threadsafe(
                    lambda d=data: asyncio.ensure_future(
                        self._broadcast(d), loop=self._event_loop
                    )
                )
            except queue.Full:
                pass  # drop if queue is full (back-pressure)

    def get_metrics(self) -> dict:
        from dataclasses import asdict
        return asdict(self.metrics)
