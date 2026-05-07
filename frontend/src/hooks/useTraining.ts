"use client";
/**
 * useTraining — React hook managing WebSocket connection to the RL training backend.
 * Falls back to simulated data when backend is unavailable.
 */
import { useEffect, useRef, useState, useCallback } from "react";

export type TrainingMetrics = {
  episode: number;
  timestep: number;
  total_timesteps: number;
  proposer_reward: number;
  opponent_reward: number;
  proposer_loss: number;
  opponent_loss: number;
  proposer_epsilon: number;
  opponent_epsilon: number;
  audience_final: number;
  win_rate_proposer: number;
  win_rate_opponent: number;
  fallacies_per_episode: number;
  avg_reward_100: number;
  policy_entropy: number;
  debate_length: number;
  elapsed_seconds: number;
  status: "idle" | "training" | "paused" | "done";
  reward_history: { ep: number; proposer: number; opponent: number; avg: number }[];
  loss_history:   { ep: number; proposer: number; opponent: number }[];
  entropy_history:{ ep: number; entropy: number; eps_p: number; eps_o: number }[];
  winrate_history:{ ep: number; proposer_wr: number; opponent_wr: number }[];
  audience_history:{ ep: number; belief: number }[];
};

const EMPTY: TrainingMetrics = {
  episode: 0, timestep: 0, total_timesteps: 1000000,
  proposer_reward: 0, opponent_reward: 0,
  proposer_loss: 0, opponent_loss: 0,
  proposer_epsilon: 1, opponent_epsilon: 1,
  audience_final: 0.5, win_rate_proposer: 0, win_rate_opponent: 0,
  fallacies_per_episode: 0, avg_reward_100: 0, policy_entropy: 0,
  debate_length: 0, elapsed_seconds: 0, status: "idle",
  reward_history: [], loss_history: [], entropy_history: [],
  winrate_history: [], audience_history: [],
};

// ── Simulated training data when backend is offline ─────────────────────────
function simulateStep(prev: TrainingMetrics, ep: number): TrainingMetrics {
  const t = ep / 1000;
  const propR = Math.tanh(t * 0.8) * 0.6 + (Math.random() - 0.5) * 0.2;
  const oppR  = Math.tanh(t * 0.5) * 0.4 + (Math.random() - 0.5) * 0.25;
  const loss  = Math.max(0.001, 0.5 * Math.exp(-t * 0.3) + Math.random() * 0.05);
  const eps   = Math.max(0.05, 1.0 - t * 0.4);
  const wr    = 0.5 + Math.tanh(t * 0.5) * 0.3;

  const addHist = <T,>(arr: T[], item: T) => [...arr.slice(-199), item];

  return {
    ...prev,
    episode: ep,
    timestep: ep * 12,
    proposer_reward: +propR.toFixed(4),
    opponent_reward: +oppR.toFixed(4),
    proposer_loss: +loss.toFixed(5),
    opponent_loss: +(loss * 1.1).toFixed(5),
    proposer_epsilon: +eps.toFixed(3),
    opponent_epsilon: +(eps * 0.95).toFixed(3),
    audience_final: +(0.5 + propR * 0.2).toFixed(4),
    win_rate_proposer: +wr.toFixed(3),
    win_rate_opponent: +(1 - wr).toFixed(3),
    avg_reward_100: +propR.toFixed(4),
    policy_entropy: +(Math.max(0, 1 - t * 0.3) + Math.random() * 0.05).toFixed(4),
    fallacies_per_episode: +(Math.max(0, 3 - t) + Math.random()).toFixed(2),
    debate_length: +(10 + Math.random() * 2).toFixed(1),
    elapsed_seconds: ep * 0.08,
    status: "training",
    reward_history: addHist(prev.reward_history, { ep, proposer: +propR.toFixed(3), opponent: +oppR.toFixed(3), avg: +((propR+oppR)/2).toFixed(3) }),
    loss_history: addHist(prev.loss_history, { ep, proposer: +loss.toFixed(5), opponent: +(loss*1.1).toFixed(5) }),
    entropy_history: addHist(prev.entropy_history, { ep, entropy: +(Math.max(0,1-t*0.3)).toFixed(3), eps_p: +eps.toFixed(3), eps_o: +(eps*0.95).toFixed(3) }),
    winrate_history: addHist(prev.winrate_history, { ep, proposer_wr: +wr.toFixed(3), opponent_wr: +(1-wr).toFixed(3) }),
    audience_history: addHist(prev.audience_history, { ep, belief: +(0.5+propR*0.2).toFixed(3) }),
  };
}

export function useTraining() {
  const [metrics, setMetrics] = useState<TrainingMetrics>(EMPTY);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const simRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simEp = useRef(0);
  const simRunning = useRef(false);

  const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

  // ── Connect WebSocket ─────────────────────────────────────────────────────
  const connectWS = useCallback(() => {
    try {
      const ws = new WebSocket(`${WS_URL}/ws/training`);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onmessage = (e) => {
        try { setMetrics(JSON.parse(e.data)); } catch {}
      };
      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
      };
      ws.onerror = () => ws.close();
    } catch {
      setConnected(false);
    }
  }, [WS_URL]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    connectWS();
    return () => wsRef.current?.close();
  }, [connectWS]);

  // ── Simulation fallback (when backend offline) ────────────────────────────
  const startSim = useCallback(() => {
    if (simRunning.current) return;
    simRunning.current = true;
    simEp.current = metrics.episode || 0;
    simRef.current = setInterval(() => {
      simEp.current += 1;
      setMetrics(prev => simulateStep(prev, simEp.current));
    }, 120);
  }, [metrics.episode]);

  const stopSim = useCallback(() => {
    simRunning.current = false;
    if (simRef.current) clearInterval(simRef.current);
  }, []);

  // ── API helpers ───────────────────────────────────────────────────────────
  const apiCall = async (path: string, method = "POST", body?: object) => {
    try {
      const r = await fetch(`${API_URL}${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      return r.ok;
    } catch { return false; }
  };

  const startTraining = async (cfg?: object) => {
    const ok = await apiCall("/training/start", "POST", cfg);
    if (!ok) startSim();
    else setMetrics(m => ({ ...m, status: "training" }));
  };

  const pauseTraining = async () => {
    const ok = await apiCall("/training/pause");
    if (!ok) stopSim();
    setMetrics(m => ({ ...m, status: "paused" }));
  };

  const resumeTraining = async () => {
    const ok = await apiCall("/training/resume");
    if (!ok) startSim();
    setMetrics(m => ({ ...m, status: "training" }));
  };

  const stopTraining = async () => {
    const ok = await apiCall("/training/stop");
    stopSim();
    setMetrics(m => ({ ...m, status: "idle" }));
  };

  const resetTraining = async () => {
    await apiCall("/training/reset");
    stopSim();
    simEp.current = 0;
    setMetrics(EMPTY);
  };

  const updateConfig = async (cfg: object) => {
    await apiCall("/training/config", "PATCH", cfg);
  };

  return {
    metrics, connected,
    startTraining, pauseTraining, resumeTraining, stopTraining, resetTraining,
    updateConfig,
  };
}
