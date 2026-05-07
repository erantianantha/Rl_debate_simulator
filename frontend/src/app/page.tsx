"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, ChevronRight, Settings, Zap, Loader2 } from "lucide-react";
import AgentCard from "@/components/AgentCard";
import DebateTimeline from "@/components/DebateTimeline";
import FallacyPanel from "@/components/FallacyPanel";
import ScorePanel from "@/components/ScorePanel";
import StatsBar from "@/components/StatsBar";
import { PersuasionChart, EmotionLogicChart, BeliefMeter, RewardSignalChart } from "@/components/Charts";
import { MOCK_AUDIENCE_DATA, MOCK_EMOTION_DATA, TOPICS } from "@/lib/mockData";
import { startDebate, advanceTurn as apiAdvanceTurn, type DebateState, type DebateTurn } from "@/lib/api";

type TabId = "timeline" | "analytics" | "rl";

const DEFAULT_ALPHA = [
  { label: "Logic Score",  value: 88, color: "#6366f1", icon: "🧠", description: "Coherence & consistency" },
  { label: "Evidence",     value: 79, color: "#10b981", icon: "📚", description: "Citations & factual grounding" },
  { label: "Persuasion",   value: 82, color: "#f59e0b", icon: "🎯", description: "Audience belief shift" },
  { label: "Emotion",      value: 20, color: "#06b6d4", icon: "💗", description: "Emotional appeal" },
];
const DEFAULT_NEXUS = [
  { label: "Logic Score",  value: 60, color: "#6366f1", icon: "🧠", description: "Coherence & consistency" },
  { label: "Evidence",     value: 56, color: "#10b981", icon: "📚", description: "Citations & factual grounding" },
  { label: "Persuasion",   value: 65, color: "#f59e0b", icon: "🎯", description: "Audience belief shift" },
  { label: "Emotion",      value: 70, color: "#06b6d4", icon: "💗", description: "Emotional appeal" },
];

export default function Home() {
  const [currentTurn, setCurrentTurn] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("timeline");
  const [selectedTopic, setSelectedTopic] = useState(0);
  const [customTopic, setCustomTopic] = useState("");
  const [usingCustom, setUsingCustom] = useState(false);
  const [debateStarted, setDebateStarted] = useState(false);
  const [userVote, setUserVote] = useState<"proposer" | "opponent" | null>(null);

  // Real API state
  const [debate, setDebate] = useState<DebateState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [backendLive, setBackendLive] = useState(false);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const activeTopic = usingCustom && customTopic.trim()
    ? customTopic.trim()
    : TOPICS[selectedTopic];

  // Derive live data from real debate state (or fall back to mock)
  const liveHistory  = debate?.history ?? [];
  const currentBelief = debate
    ? { proposerScore: Math.round((debate.audience_scores.proposer_belief ?? 0.5) * 100) }
    : MOCK_AUDIENCE_DATA[Math.min(currentTurn, MOCK_AUDIENCE_DATA.length - 1)];
  const audienceData = debate
    ? liveHistory.map((t, i) => ({
        turn: i + 1,
        proposerScore: Math.round((debate.audience_scores.proposer_belief ?? 0.5) * 100),
        opponentScore:  Math.round((1 - (debate.audience_scores.proposer_belief ?? 0.5)) * 100),
        audienceShift:  0,
      }))
    : MOCK_AUDIENCE_DATA.slice(0, Math.max(1, currentTurn + 1));
  const activeSpeaker = liveHistory.length > 0
    ? liveHistory[liveHistory.length - 1].speaker
    : null;

  const getOverallScore = (role: "proposer" | "opponent") => {
    const turns = liveHistory.filter(t => t.speaker === role && t.scores);
    if (turns.length === 0) return role === "proposer" ? 74 : 61;
    const last = turns[turns.length - 1].scores!;
    return Math.round(((last.logic + last.evidence + last.persuasion + last.emotion) / 4) * 100);
  };

  const liveEmotionData = debate 
    ? liveHistory.map((t, i) => ({
        turn: i + 1,
        logicScore: t.scores ? Math.round(t.scores.logic * 100) : 0,
        emotionScore: t.scores ? Math.round(t.scores.emotion * 100) : 0,
      }))
    : MOCK_EMOTION_DATA;

  // Live score panels from API evaluation
  const buildMetrics = (role: "proposer" | "opponent") => {
    const turns = liveHistory.filter(t => t.speaker === role && t.scores);
    if (turns.length === 0) return role === "proposer" ? DEFAULT_ALPHA : DEFAULT_NEXUS;
    const last = turns[turns.length - 1].scores!;
    return [
      { label: "Logic Score",  value: Math.round(last.logic * 100),      color: "#6366f1", icon: "🧠", description: "Coherence & consistency" },
      { label: "Evidence",     value: Math.round(last.evidence * 100),   color: "#10b981", icon: "📚", description: "Citations & factual grounding" },
      { label: "Persuasion",   value: Math.round(last.persuasion * 100), color: "#f59e0b", icon: "🎯", description: "Audience belief shift" },
      { label: "Emotion",      value: Math.round(last.emotion * 100),    color: "#06b6d4", icon: "💗", description: "Emotional appeal" },
    ];
  };

  // Check backend health on mount
  useEffect(() => {
    fetch("http://localhost:8000/").then(r => { if (r.ok) setBackendLive(true); }).catch(() => {});
  }, []);

  // Auto-play: generate next turn every N seconds
  const stopPlay = useCallback(() => {
    setIsPlaying(false);
    if (playIntervalRef.current) clearInterval(playIntervalRef.current);
  }, []);

  const generateNextTurn = useCallback(async () => {
    if (!debate || isGenerating || debate.status === "completed") {
      stopPlay();
      return;
    }
    setIsGenerating(true);
    setApiError(null);
    try {
      const updated = await apiAdvanceTurn(debate.id);
      setDebate(updated);
      setCurrentTurn(updated.current_turn);
      if (updated.status === "completed") stopPlay();
    } catch (e: any) {
      setApiError(e.message);
      stopPlay();
    } finally {
      setIsGenerating(false);
    }
  }, [debate, isGenerating, stopPlay]);

  useEffect(() => {
    if (!isPlaying || !debate) return;
    playIntervalRef.current = setInterval(generateNextTurn, 100); // triggers once, generateNextTurn guards itself
    return () => { if (playIntervalRef.current) clearInterval(playIntervalRef.current); };
  }, [isPlaying, debate, generateNextTurn]);

  const handleReset = () => {
    setCurrentTurn(0);
    setIsPlaying(false);
    setDebateStarted(false);
    setUserVote(null);
    setDebate(null);
    setApiError(null);
    stopPlay();
  };

  const handleStart = async () => {
    if (usingCustom && !customTopic.trim()) return;
    setDebateStarted(true);
    setIsGenerating(true);
    setApiError(null);
    try {
      if (backendLive) {
        const newDebate = await startDebate({ topic: activeTopic });
        setDebate(newDebate);
        // Generate the first turn immediately
        const afterFirst = await apiAdvanceTurn(newDebate.id);
        setDebate(afterFirst);
        setCurrentTurn(1);
        setIsPlaying(true);
      } else {
        // No backend — show mock debate
        setIsPlaying(true);
      }
    } catch (e: any) {
      setApiError(`Backend error: ${e.message}. Showing demo mode.`);
      setIsPlaying(false);
    } finally {
      setIsGenerating(false);
    }
  };


  return (
    <main className="grid-bg" style={{ minHeight: "100vh" }}>
      {/* ── Hero / Navbar ── */}
      <header style={{
        borderBottom: "1px solid rgba(99,102,241,0.1)",
        backdropFilter: "blur(20px)",
        background: "rgba(5,8,16,0.8)",
        position: "sticky", top: 0, zIndex: 50,
        padding: "0 32px",
      }}>
        <div style={{ maxWidth: 1440, margin: "0 auto", display: "flex", alignItems: "center", height: "64px", gap: "16px" }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginRight: "auto" }}>
            <div style={{
              width: 36, height: 36, borderRadius: "10px",
              background: "linear-gradient(135deg, #6366f1, #a855f7)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "18px", boxShadow: "0 0 20px rgba(99,102,241,0.4)",
            }}>⚔</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "15px", letterSpacing: "0.05em" }} className="gradient-text">
                AI DEBATE ARENA
              </div>
              <div style={{ fontSize: "10px", color: "var(--text-muted)", letterSpacing: "0.1em" }}>
                MULTI-AGENT RL ENVIRONMENT v1.0
              </div>
            </div>
          </div>

          {/* Backend status badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "5px 12px", borderRadius: 999, fontSize: 11, fontWeight: 600,
            background: backendLive ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${backendLive ? "rgba(16,185,129,0.35)" : "rgba(255,255,255,0.08)"}`,
            color: backendLive ? "#10b981" : "var(--text-muted)",
          }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: backendLive ? "#10b981" : "#6b7280" }} />
            {backendLive ? "Backend Live" : "Demo Mode"}
          </div>

          {/* Live indicator */}
          {isPlaying && (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ display: "flex", alignItems: "center", gap: "8px",
                background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)",
                padding: "6px 14px", borderRadius: "999px",
              }}
            >
              <motion.div
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                style={{ width: 7, height: 7, borderRadius: "50%", background: "#ef4444", boxShadow: "0 0 8px #ef4444" }}
              />
              <span style={{ fontSize: "12px", fontWeight: 600, color: "#ef4444" }}>LIVE DEBATE</span>
            </motion.div>
          )}

          <div style={{ display: "flex", gap: "8px" }}>
            <a href="/training" style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "8px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: "13px", fontWeight: 500, textDecoration: "none", transition: "all 0.2s ease" }}>
              <Zap size={14} />Training
            </a>
            <a href="/settings" style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "8px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: "13px", fontWeight: 500, textDecoration: "none", transition: "all 0.2s ease" }}>
              <Settings size={14} />Settings
            </a>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 1440, margin: "0 auto", padding: "28px 32px" }}>

        {/* ── Landing / Topic selector ── */}
        <AnimatePresence>
          {!debateStarted && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              style={{
                marginBottom: "32px",
                background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(168,85,247,0.04))",
                border: "1px solid rgba(99,102,241,0.2)",
                borderRadius: "20px",
                padding: "32px",
              }}
            >
              <h1 style={{ fontSize: "28px", fontWeight: 900, marginBottom: "8px", lineHeight: 1.2 }} className="gradient-text">
                AI Debate Simulator
              </h1>
              <p style={{ fontSize: "15px", color: "var(--text-secondary)", marginBottom: "24px", maxWidth: "600px" }}>
                Watch two autonomous AI agents debate live, scored on logic, persuasion, evidence, and rhetoric.
                A multi-agent RL environment for alignment research.
              </p>

              {/* Topic picker */}
              <div style={{ marginBottom: "24px" }}>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "12px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  Select Debate Topic
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {TOPICS.map((t, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ x: 4 }}
                      onClick={() => { setSelectedTopic(i); setUsingCustom(false); }}
                      style={{
                        display: "flex", alignItems: "center", gap: "12px",
                        background: !usingCustom && selectedTopic === i ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${!usingCustom && selectedTopic === i ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.06)"}`,
                        borderRadius: "10px", padding: "12px 16px",
                        cursor: "pointer", textAlign: "left", transition: "all 0.2s ease",
                        color: !usingCustom && selectedTopic === i ? "#a5b4fc" : "var(--text-secondary)",
                        fontSize: "14px",
                        boxShadow: !usingCustom && selectedTopic === i ? "0 0 12px rgba(99,102,241,0.15)" : "none",
                      }}
                    >
                      <ChevronRight size={14} color={!usingCustom && selectedTopic === i ? "#6366f1" : "transparent"} />
                      {t}
                    </motion.button>
                  ))}

                  {/* ── Custom topic input ── */}
                  <div
                    onClick={() => setUsingCustom(true)}
                    style={{
                      borderRadius: "10px", overflow: "hidden",
                      border: `1px solid ${usingCustom ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.06)"}`,
                      background: usingCustom ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
                      transition: "all 0.2s ease",
                      boxShadow: usingCustom ? "0 0 16px rgba(99,102,241,0.12)" : "none",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px" }}>
                      <ChevronRight size={14} color={usingCustom ? "#6366f1" : "transparent"} style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: "13px", color: usingCustom ? "#a5b4fc" : "var(--text-muted)", fontWeight: 600, flexShrink: 0 }}>✏️ Custom topic</span>
                    </div>
                    <div style={{ padding: "0 16px 14px 42px" }}>
                      <div style={{ position: "relative" }}>
                        <input
                          id="custom-topic-input"
                          type="text"
                          placeholder="Type your own debate topic…"
                          maxLength={150}
                          value={customTopic}
                          onFocus={() => setUsingCustom(true)}
                          onChange={e => { setCustomTopic(e.target.value); setUsingCustom(true); }}
                          style={{
                            width: "100%", background: "rgba(0,0,0,0.35)",
                            border: "1px solid rgba(99,102,241,0.25)", borderRadius: "8px",
                            padding: "10px 48px 10px 14px",
                            color: "var(--text-primary)", fontSize: "14px",
                            outline: "none", boxSizing: "border-box",
                            fontFamily: "inherit",
                            transition: "border-color 0.2s ease",
                          }}
                          onKeyDown={e => { if (e.key === "Enter" && customTopic.trim()) handleStart(); }}
                        />
                        <span style={{
                          position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                          fontSize: "11px", color: customTopic.length > 120 ? "#f59e0b" : "var(--text-muted)",
                          fontFamily: "'JetBrains Mono', monospace", pointerEvents: "none",
                        }}>{customTopic.length}/150</span>
                      </div>
                      {usingCustom && customTopic.trim().length < 10 && customTopic.length > 0 && (
                        <p style={{ fontSize: "11px", color: "#f59e0b", marginTop: 6 }}>⚠ Topic too short — add more detail for a better debate</p>
                      )}
                      {usingCustom && customTopic.trim().length === 0 && (
                        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 6 }}>Press Enter or click Launch Debate</p>
                      )}
                    </div>
                  </div>

                </div>

                {/* Active topic preview */}
                <motion.div
                  animate={{ opacity: 1 }}
                  style={{
                    marginTop: 14, padding: "10px 14px", borderRadius: "8px",
                    background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)",
                    fontSize: "13px", color: "#c4b5fd",
                    display: "flex", alignItems: "flex-start", gap: 8,
                  }}
                >
                  <span style={{ flexShrink: 0, marginTop: 1 }}>📌</span>
                  <span><strong style={{ color: "var(--text-primary)" }}>Active topic:</strong> {activeTopic}</span>
                </motion.div>
              </div>

              <motion.button
                whileHover={{ scale: usingCustom && !customTopic.trim() ? 1 : 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleStart}
                disabled={usingCustom && !customTopic.trim()}
                style={{
                  display: "flex", alignItems: "center", gap: "10px",
                  padding: "14px 32px", borderRadius: "12px",
                  background: usingCustom && !customTopic.trim()
                    ? "rgba(99,102,241,0.2)"
                    : "linear-gradient(135deg, #6366f1, #a855f7)",
                  border: "none",
                  cursor: usingCustom && !customTopic.trim() ? "not-allowed" : "pointer",
                  fontSize: "15px", fontWeight: 700,
                  color: "white",
                  boxShadow: usingCustom && !customTopic.trim() ? "none" : "0 0 32px rgba(99,102,241,0.4)",
                  opacity: usingCustom && !customTopic.trim() ? 0.5 : 1,
                  transition: "all 0.2s ease",
                }}
              >
                <Play size={18} fill="white" />
                Launch Debate
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Topic banner ── */}
        {debateStarted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              textAlign: "center", marginBottom: "24px",
              padding: "18px 24px",
              background: "linear-gradient(90deg, rgba(99,102,241,0.06), rgba(168,85,247,0.04), rgba(6,182,212,0.06))",
              border: "1px solid rgba(99,102,241,0.15)",
              borderRadius: "14px",
            }}
          >
            <div style={{ fontSize: "11px", color: "var(--text-muted)", letterSpacing: "0.15em", marginBottom: "6px", textTransform: "uppercase" }}>
              Debate Resolution
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--text-primary)" }}>
              &quot;{activeTopic}&quot;
            </h2>
          </motion.div>
        )}

        {/* ── Stats Bar ── */}
        {debateStarted && <StatsBar turns={liveHistory} currentTurn={currentTurn} maxTurns={debate?.max_turns ?? 12} />}

        {/* ── Main Grid ── */}
        {debateStarted && (
          <div style={{ display: "grid", gridTemplateColumns: "300px 1fr 300px", gap: "20px", alignItems: "start" }}>

            {/* ─── LEFT: Agent Cards ─── */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <AgentCard agentIndex={0} score={getOverallScore("proposer")} isActive={activeSpeaker === "proposer"} />
              <AgentCard agentIndex={1} score={getOverallScore("opponent")} isActive={activeSpeaker === "opponent"} />

              {/* Audience voting */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                style={{
                  background: "rgba(13,18,32,0.8)",
                  border: "1px solid rgba(99,102,241,0.12)",
                  borderRadius: "16px",
                  padding: "18px",
                }}
              >
                <p style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "12px" }}>
                  🗳️ Cast Your Vote
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {[
                    { id: "proposer" as const, label: "ALPHA wins", color: "#6366f1" },
                    { id: "opponent" as const, label: "NEXUS wins", color: "#f43f5e" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setUserVote(opt.id)}
                      style={{
                        padding: "10px 14px", borderRadius: "8px", cursor: "pointer",
                        background: userVote === opt.id ? `${opt.color}20` : "rgba(255,255,255,0.03)",
                        border: `1px solid ${userVote === opt.id ? opt.color + "60" : "rgba(255,255,255,0.08)"}`,
                        color: userVote === opt.id ? opt.color : "var(--text-secondary)",
                        fontSize: "13px", fontWeight: 600, transition: "all 0.2s ease",
                        boxShadow: userVote === opt.id ? `0 0 12px ${opt.color}30` : "none",
                      }}
                    >
                      {opt.label}
                      {userVote === opt.id && " ✓"}
                    </button>
                  ))}
                </div>
                {userVote && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "10px", textAlign: "center" }}
                  >
                    Your vote contributes to the audience simulation model.
                  </motion.p>
                )}
              </motion.div>
            </div>

            {/* ─── CENTER: Main Panel ─── */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Tabs */}
              <div style={{
                display: "flex", gap: "4px", padding: "4px",
                background: "rgba(0,0,0,0.3)", borderRadius: "10px", width: "fit-content",
              }}>
                {([
                  { id: "timeline", label: "💬 Debate" },
                  { id: "analytics", label: "📊 Analytics" },
                  { id: "rl", label: "⚡ RL Metrics" },
                ] as { id: TabId; label: string }[]).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <AnimatePresence mode="wait">
                {activeTab === "timeline" && (
                  <motion.div key="timeline" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    <div style={{
                      background: "rgba(13,18,32,0.8)",
                      border: "1px solid rgba(99,102,241,0.12)",
                      borderRadius: "16px",
                      padding: "24px",
                      maxHeight: "680px",
                      overflowY: "auto",
                    }}>
                      <DebateTimeline turns={liveHistory as any} currentTurn={currentTurn} />
                    </div>
                  </motion.div>
                )}

                {activeTab === "analytics" && (
                  <motion.div key="analytics" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <BeliefMeter proposerScore={currentBelief?.proposerScore ?? 50} />
                    <PersuasionChart data={audienceData as any} />
                    <EmotionLogicChart data={liveEmotionData} />
                  </motion.div>
                )}

                {activeTab === "rl" && (
                  <motion.div key="rl" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <RewardSignalChart data={audienceData} />
                    {/* RL environment state */}
                    <div style={{
                      background: "rgba(13,18,32,0.8)",
                      border: "1px solid rgba(99,102,241,0.12)",
                      borderRadius: "16px", padding: "20px",
                    }}>
                      <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "14px" }}>
                        🔬 PettingZoo Environment State
                      </h3>
                      <pre style={{
                        fontSize: "12px", color: "#a5b4fc", lineHeight: "1.8",
                        background: "rgba(0,0,0,0.4)", padding: "16px", borderRadius: "10px",
                        border: "1px solid rgba(99,102,241,0.15)", overflow: "auto",
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
{`env = DebateEnv(render_mode="human")
env.reset()

# State:
{
  "topic": "${activeTopic.substring(0, 40)}${activeTopic.length > 40 ? "..." : ""}",
  "turn": ${currentTurn},
  "agents": ["proposer", "opponent"],
  "current_agent": "${currentTurn % 2 === 0 ? "proposer" : "opponent"}",
  "audience_belief": ${currentBelief?.proposerScore ?? 50} / 100,
  "num_moves": ${currentTurn},
  "status": "${debate?.status ?? (currentTurn >= 12 ? "truncated" : "active")}"
}`}
                      </pre>
                    </div>

                    {/* Action space */}
                    <div style={{
                      background: "rgba(13,18,32,0.8)",
                      border: "1px solid rgba(99,102,241,0.12)",
                      borderRadius: "16px", padding: "20px",
                    }}>
                      <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "14px" }}>
                        🎮 Discrete Action Space
                      </h3>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        {[
                          { id: 0, label: "Attack", icon: "⚔", color: "#f43f5e" },
                          { id: 1, label: "Defend", icon: "🛡", color: "#6366f1" },
                          { id: 2, label: "Cite Evidence", icon: "📚", color: "#10b981" },
                          { id: 3, label: "Appeal to Emotion", icon: "💗", color: "#f59e0b" },
                          { id: 4, label: "Summarize", icon: "📋", color: "#a855f7" },
                          { id: 5, label: "Ask Question", icon: "❓", color: "#06b6d4" },
                        ].map((a) => (
                          <div key={a.id} style={{
                            display: "flex", alignItems: "center", gap: "10px",
                            background: `${a.color}08`, border: `1px solid ${a.color}20`,
                            borderRadius: "8px", padding: "10px 12px",
                          }}>
                            <span style={{ fontSize: "16px" }}>{a.icon}</span>
                            <div>
                              <div style={{ fontSize: "12px", color: a.color, fontWeight: 600 }}>Action {a.id}</div>
                              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{a.label}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── Playback Controls ── */}
              <div style={{
                display: "flex", alignItems: "center", gap: "12px",
                background: "rgba(13,18,32,0.8)",
                border: "1px solid rgba(99,102,241,0.12)",
                borderRadius: "14px", padding: "14px 20px",
              }}>
                {/* Reset */}
                <button
                  onClick={handleReset}
                  title="Reset"
                  style={{
                    width: 36, height: 36, borderRadius: "8px",
                    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", color: "var(--text-secondary)", transition: "all 0.2s ease",
                  }}
                >
                  <RotateCcw size={15} />
                </button>

                {/* Play/Pause */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsPlaying((p) => !p)}
                  style={{
                    display: "flex", alignItems: "center", gap: "8px",
                    padding: "10px 24px", borderRadius: "10px",
                    background: isPlaying
                      ? "rgba(244,63,94,0.2)"
                      : "linear-gradient(135deg, #6366f1, #a855f7)",
                    border: isPlaying ? "1px solid rgba(244,63,94,0.4)" : "none",
                    cursor: "pointer", fontSize: "14px", fontWeight: 700,
                    color: "white", boxShadow: isPlaying ? "none" : "0 0 20px rgba(99,102,241,0.4)",
                  }}
                >
                  {isPlaying ? <><Pause size={16} fill="white" />Pause</> : <><Play size={16} fill="white" />Resume</>}
                </motion.button>

                {/* Manual step */}
                <button
                  onClick={generateNextTurn}
                  disabled={isGenerating || debate?.status === "completed"}
                  style={{
                    display: "flex", alignItems: "center", gap: "6px",
                    padding: "10px 18px", borderRadius: "10px",
                    background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)",
                    cursor: isGenerating || debate?.status === "completed" ? "not-allowed" : "pointer",
                    fontSize: "13px", fontWeight: 600, color: "#a5b4fc",
                    opacity: isGenerating || debate?.status === "completed" ? 0.4 : 1,
                  }}
                >
                  {isGenerating ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} />Generating…</> : <>Step <ChevronRight size={14} /></>}
                </button>

                {/* Progress */}
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ flex: 1 }} className="progress-track">
                    <motion.div
                      className="progress-fill"
                      animate={{ width: `${(currentTurn / (debate?.max_turns ?? 12)) * 100}%` }}
                      transition={{ duration: 0.5 }}
                      style={{ background: "linear-gradient(90deg, #6366f1, #a855f7)" }}
                    />
                  </div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {currentTurn}/{debate?.max_turns ?? 12}
                  </span>
                </div>

                {debate?.status === "completed" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                      display: "flex", alignItems: "center", gap: "6px",
                      padding: "6px 14px", borderRadius: "999px",
                      background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.4)",
                      fontSize: "12px", fontWeight: 700, color: "#10b981",
                    }}
                  >
                    🏆 ALPHA WINS
                  </motion.div>
                )}
              </div>
            </div>

            {/* ─── RIGHT: Scores + Fallacies ─── */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <ScorePanel metrics={buildMetrics("proposer")} title="🟦 ALPHA Score Breakdown" />
              <ScorePanel metrics={buildMetrics("opponent")} title="🟥 NEXUS Score Breakdown" />
              <FallacyPanel turns={liveHistory} />
            </div>
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer style={{
        borderTop: "1px solid rgba(99,102,241,0.08)",
        padding: "20px 32px",
        textAlign: "center",
        marginTop: "40px",
      }}>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          AI Debate Arena — Multi-Agent RL Environment v1.0 · Built with Next.js, PettingZoo, FastAPI
        </p>
      </footer>
    </main>
  );
}
