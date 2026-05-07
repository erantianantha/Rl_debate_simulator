/**
 * api.ts — Typed client for the AI Debate Simulator backend.
 * Handles debate creation, turn advancement, and training controls.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ── Types matching backend schemas ──────────────────────────────────────────

export interface TurnScores {
  logic: number;
  evidence: number;
  persuasion: number;
  emotion: number;
  fallacies: string[];
  reward: number;
}

export interface DebateTurn {
  id: string;
  speaker: "proposer" | "opponent";
  content: string;
  action_type: string;
  scores: TurnScores | null;
  timestamp: number;
}

export interface AgentState {
  name: string;
  role: "proposer" | "opponent";
  model: string;
  traits: {
    logic_weight: number;
    emotion_weight: number;
    aggression: number;
    humor: number;
    confidence: number;
  };
}

export interface DebateState {
  id: string;
  topic: string;
  history: DebateTurn[];
  agents: AgentState[];
  audience_scores: { proposer_belief: number; opponent_belief: number };
  status: "active" | "completed";
  current_turn: number;
  max_turns: number;
  winner: string | null;
}

export interface StartDebateParams {
  topic: string;
  proposer_model?: string;
  opponent_model?: string;
  max_turns?: number;
}

// ── Helper to attach API keys from local storage ────────────────────────────
function getHeaders() {
  let settings: any = {};
  if (typeof window !== "undefined") {
    try {
      settings = JSON.parse(localStorage.getItem("debate_settings") || "{}");
    } catch (e) {}
  }
  return {
    "Content-Type": "application/json",
    "X-OpenRouter-Key": settings.openRouterKey || "",
    "X-Google-Key": settings.googleKey || "",
  };
}

// ── Debate API ──────────────────────────────────────────────────────────────

export async function startDebate(params: StartDebateParams): Promise<DebateState> {
  const res = await fetch(`${API_BASE}/api/debates`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({
      topic: params.topic,
      proposer_model: params.proposer_model ?? "openai/gpt-4-turbo",
      opponent_model: params.opponent_model ?? "gemini-1.5-pro",
      max_turns: params.max_turns ?? 12,
    }),
  });
  if (!res.ok) throw new Error(`Failed to start debate: ${res.statusText}`);
  return res.json();
}

export async function advanceTurn(
  debateId: string,
  action?: string
): Promise<DebateState> {
  const res = await fetch(`${API_BASE}/api/debates/${debateId}/turn`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ action: action ?? "" }),
  });
  if (!res.ok) throw new Error(`Failed to advance turn: ${res.statusText}`);
  return res.json();
}

export async function getDebate(debateId: string): Promise<DebateState> {
  const res = await fetch(`${API_BASE}/api/debates/${debateId}`);
  if (!res.ok) throw new Error(`Debate not found: ${res.statusText}`);
  return res.json();
}

// ── Training API ────────────────────────────────────────────────────────────

export async function startTraining(config?: object): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/training/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config ?? {}),
  });
  if (!res.ok) throw new Error("Failed to start training");
  return res.json();
}

export async function stopTraining(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/training/stop`, { method: "POST" });
  return res.json();
}

export async function getTrainingMetrics() {
  const res = await fetch(`${API_BASE}/training/metrics`);
  return res.json();
}

// ── Health check ────────────────────────────────────────────────────────────

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}
