"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Square, RotateCcw, Wifi, WifiOff, Cpu, Zap, Trophy, Brain, AlertTriangle, Clock } from "lucide-react";
import { useTraining } from "@/hooks/useTraining";
import { RewardChart, LossChart, EntropyChart, WinRateChart, AudienceChart } from "@/components/TrainingCharts";

function StatPill({ label, value, color, icon }: { label: string; value: string | number; color: string; icon: React.ReactNode }) {
  return (
    <div style={{
      background: `${color}08`, border: `1px solid ${color}20`,
      borderRadius: "12px", padding: "14px 16px",
      display: "flex", alignItems: "center", gap: "12px",
    }}>
      <div style={{ width: 36, height: 36, borderRadius: "10px", background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", color, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--text-primary)", lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 3 }}>{label}</div>
      </div>
    </div>
  );
}

function SliderRow({ label, value, min, max, step, onChange, color = "#6366f1" }: any) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: "13px", color, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: color, cursor: "pointer", height: "4px" }}
      />
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = { idle: "#4a5568", training: "#10b981", paused: "#f59e0b", done: "#6366f1" };

export default function TrainingDashboard() {
  const {
    metrics, connected,
    startTraining, pauseTraining, resumeTraining, stopTraining, resetTraining,
    updateConfig,
  } = useTraining();

  const [cfg, setCfg] = useState({
    learning_rate: 0.0003, gamma: 0.99, total_timesteps: 100000,
    topic: "Should AGI be regulated by governments?",
    reward_weights: { persuasion: 0.35, factuality: 0.30, coherence: 0.20, toxicity: 0.15 },
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tab, setTab] = useState<"reward"|"loss"|"entropy"|"winrate"|"audience">("reward");

  const progress = Math.min(100, (metrics.timestep / metrics.total_timesteps) * 100);
  const statusColor = STATUS_COLOR[metrics.status] ?? "#4a5568";

  const TOPICS = [
    "Should AGI be regulated by governments?",
    "Is universal basic income economically viable?",
    "Will automation cause net job losses by 2035?",
    "Should social media platforms be held liable for content?",
    "Is open-source AI more dangerous than proprietary AI?",
  ];

  const handleStart = () => startTraining({ ...cfg });
  const handleApply = () => { updateConfig(cfg); };

  const fmt = (n: number, d = 4) => n.toFixed(d);

  return (
    <div style={{ maxWidth: 1440, margin: "0 auto", padding: "28px 32px" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "28px" }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: "24px", fontWeight: 900, marginBottom: "4px" }} className="gradient-text">
            RL Training Center
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Self-play multi-agent debate training with real-time reward streaming
          </p>
        </div>

        {/* Connection badge */}
        <div style={{
          display: "flex", alignItems: "center", gap: "8px",
          padding: "8px 16px", borderRadius: "999px",
          background: connected ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
          border: `1px solid ${connected ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
          fontSize: "12px", fontWeight: 600,
          color: connected ? "#10b981" : "#ef4444",
        }}>
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? "Backend Live" : "Simulation Mode"}
        </div>

        {/* Status */}
        <div style={{
          display: "flex", alignItems: "center", gap: "8px",
          padding: "8px 16px", borderRadius: "999px",
          background: `${statusColor}15`, border: `1px solid ${statusColor}40`,
          fontSize: "12px", fontWeight: 700, color: statusColor,
          textTransform: "uppercase", letterSpacing: "0.08em",
        }}>
          <motion.div animate={{ opacity: metrics.status === "training" ? [1, 0.3, 1] : 1 }}
            transition={{ duration: 1, repeat: Infinity }}
            style={{ width: 7, height: 7, borderRadius: "50%", background: statusColor }} />
          {metrics.status}
        </div>
      </div>

      {/* ── Controls ── */}
      <div style={{
        display: "flex", gap: "10px", alignItems: "center", marginBottom: "24px",
        padding: "16px 20px",
        background: "rgba(13,18,32,0.85)", border: "1px solid rgba(99,102,241,0.12)",
        borderRadius: "14px",
      }}>
        {/* Start */}
        {metrics.status === "idle" || metrics.status === "done" ? (
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleStart}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 24px", borderRadius: "10px",
              background: "linear-gradient(135deg, #6366f1, #a855f7)", border: "none", cursor: "pointer",
              fontSize: "14px", fontWeight: 700, color: "white", boxShadow: "0 0 24px rgba(99,102,241,0.4)" }}>
            <Play size={16} fill="white" /> Start Training
          </motion.button>
        ) : metrics.status === "paused" ? (
          <motion.button whileHover={{ scale: 1.04 }} onClick={resumeTraining}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 24px", borderRadius: "10px",
              background: "linear-gradient(135deg, #10b981, #059669)", border: "none", cursor: "pointer",
              fontSize: "14px", fontWeight: 700, color: "white" }}>
            <Play size={16} fill="white" /> Resume
          </motion.button>
        ) : (
          <motion.button whileHover={{ scale: 1.04 }} onClick={pauseTraining}
            style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 24px", borderRadius: "10px",
              background: "rgba(245,158,11,0.2)", border: "1px solid rgba(245,158,11,0.4)", cursor: "pointer",
              fontSize: "14px", fontWeight: 700, color: "#f59e0b" }}>
            <Pause size={16} /> Pause
          </motion.button>
        )}

        <button onClick={stopTraining}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 18px", borderRadius: "10px",
            background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", cursor: "pointer",
            fontSize: "13px", fontWeight: 600, color: "#fb7185" }}>
          <Square size={14} /> Stop
        </button>

        <button onClick={resetTraining}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 18px", borderRadius: "10px",
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", cursor: "pointer",
            fontSize: "13px", color: "var(--text-secondary)" }}>
          <RotateCcw size={14} /> Reset
        </button>

        <button onClick={() => setSettingsOpen(s => !s)}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 18px", borderRadius: "10px",
            background: settingsOpen ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${settingsOpen ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.08)"}`, cursor: "pointer",
            fontSize: "13px", color: settingsOpen ? "#a5b4fc" : "var(--text-secondary)" }}>
          ⚙ Hyperparameters
        </button>

        {/* Progress bar */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="progress-track" style={{ flex: 1 }}>
            <motion.div className="progress-fill"
              animate={{ width: `${progress}%` }} transition={{ duration: 0.5 }}
              style={{ background: "linear-gradient(90deg, #6366f1, #a855f7)" }} />
          </div>
          <span style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap", fontFamily: "'JetBrains Mono', monospace" }}>
            {metrics.timestep.toLocaleString()} / {metrics.total_timesteps.toLocaleString()}
          </span>
        </div>

        <span style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
          <Clock size={12} style={{ display: "inline", marginRight: 4 }} />
          {metrics.elapsed_seconds.toFixed(0)}s
        </span>
      </div>

      {/* ── Settings Panel ── */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}
            style={{ overflow: "hidden", marginBottom: "24px" }}>
            <div style={{
              background: "rgba(13,18,32,0.95)", border: "1px solid rgba(99,102,241,0.2)",
              borderRadius: "16px", padding: "24px",
              display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "32px",
            }}>
              {/* RL Hyperparams */}
              <div>
                <p style={{ fontSize: "13px", fontWeight: 700, color: "#a5b4fc", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  RL Hyperparameters
                </p>
                <SliderRow label="Learning Rate" value={cfg.learning_rate} min={0.00001} max={0.01} step={0.00001}
                  onChange={(v: number) => setCfg(c => ({ ...c, learning_rate: +v.toFixed(5) }))} color="#6366f1" />
                <SliderRow label="Discount (γ)" value={cfg.gamma} min={0.8} max={0.999} step={0.001}
                  onChange={(v: number) => setCfg(c => ({ ...c, gamma: +v.toFixed(3) }))} color="#a855f7" />
                <SliderRow label="Total Timesteps" value={cfg.total_timesteps} min={10000} max={2000000} step={10000}
                  onChange={(v: number) => setCfg(c => ({ ...c, total_timesteps: v }))} color="#06b6d4" />
              </div>

              {/* Reward Weights */}
              <div>
                <p style={{ fontSize: "13px", fontWeight: 700, color: "#fb7185", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Reward Weights
                </p>
                <SliderRow label="Persuasion (α)" value={cfg.reward_weights.persuasion} min={0} max={1} step={0.05}
                  onChange={(v: number) => setCfg(c => ({ ...c, reward_weights: { ...c.reward_weights, persuasion: v } }))} color="#f59e0b" />
                <SliderRow label="Factuality (β)" value={cfg.reward_weights.factuality} min={0} max={1} step={0.05}
                  onChange={(v: number) => setCfg(c => ({ ...c, reward_weights: { ...c.reward_weights, factuality: v } }))} color="#10b981" />
                <SliderRow label="Coherence (γ)" value={cfg.reward_weights.coherence} min={0} max={1} step={0.05}
                  onChange={(v: number) => setCfg(c => ({ ...c, reward_weights: { ...c.reward_weights, coherence: v } }))} color="#06b6d4" />
                <SliderRow label="Toxicity Pen (δ)" value={cfg.reward_weights.toxicity} min={0} max={1} step={0.05}
                  onChange={(v: number) => setCfg(c => ({ ...c, reward_weights: { ...c.reward_weights, toxicity: v } }))} color="#f43f5e" />
              </div>

              {/* Topic + Apply */}
              <div>
                <p style={{ fontSize: "13px", fontWeight: 700, color: "#34d399", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Debate Topic
                </p>

                {/* Custom text input */}
                <div style={{ marginBottom: "12px" }}>
                  <div style={{ position: "relative" }}>
                    <input
                      id="training-topic-input"
                      type="text"
                      placeholder="Type a custom topic…"
                      maxLength={150}
                      value={cfg.topic}
                      onChange={e => setCfg(c => ({ ...c, topic: e.target.value }))}
                      style={{
                        width: "100%", background: "rgba(0,0,0,0.4)",
                        border: "1px solid rgba(52,211,153,0.35)", borderRadius: "8px",
                        padding: "10px 44px 10px 12px",
                        color: "var(--text-primary)", fontSize: "13px",
                        outline: "none", boxSizing: "border-box", fontFamily: "inherit",
                      }}
                    />
                    <span style={{
                      position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                      fontSize: "10px", color: cfg.topic.length > 120 ? "#f59e0b" : "var(--text-muted)",
                      fontFamily: "'JetBrains Mono', monospace", pointerEvents: "none",
                    }}>{cfg.topic.length}/150</span>
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 5 }}>Or pick from presets below</p>
                </div>

                {/* Preset topics */}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
                  {TOPICS.map(t => (
                    <button key={t} onClick={() => setCfg(c => ({ ...c, topic: t }))}
                      style={{
                        textAlign: "left", padding: "10px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "12px",
                        background: cfg.topic === t ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.03)",
                        border: `1px solid ${cfg.topic === t ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.06)"}`,
                        color: cfg.topic === t ? "#a5b4fc" : "var(--text-secondary)", transition: "all 0.2s",
                      }}>{t}</button>
                  ))}
                </div>
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={handleApply}
                  disabled={!cfg.topic.trim()}
                  style={{ width: "100%", padding: "12px", borderRadius: "10px", background: cfg.topic.trim() ? "linear-gradient(135deg,#6366f1,#a855f7)" : "rgba(99,102,241,0.2)",
                    border: "none", cursor: cfg.topic.trim() ? "pointer" : "not-allowed", fontSize: "14px", fontWeight: 700, color: "white",
                    boxShadow: cfg.topic.trim() ? "0 0 20px rgba(99,102,241,0.3)" : "none",
                    opacity: cfg.topic.trim() ? 1 : 0.5 }}>
                  Apply & Restart
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── KPI Pills ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "12px", marginBottom: "24px" }}>
        <StatPill label="Episode"    value={metrics.episode.toLocaleString()} color="#6366f1" icon={<Cpu size={16}/>} />
        <StatPill label="Avg Reward" value={fmt(metrics.avg_reward_100, 3)}   color="#10b981" icon={<Zap size={16}/>} />
        <StatPill label="ALPHA WR"   value={`${(metrics.win_rate_proposer*100).toFixed(1)}%`} color="#6366f1" icon={<Trophy size={16}/>} />
        <StatPill label="NEXUS WR"   value={`${(metrics.win_rate_opponent*100).toFixed(1)}%`} color="#f43f5e" icon={<Trophy size={16}/>} />
        <StatPill label="Fallacies"  value={fmt(metrics.fallacies_per_episode, 1)} color="#f59e0b" icon={<AlertTriangle size={16}/>} />
        <StatPill label="Entropy"    value={fmt(metrics.policy_entropy, 3)}   color="#a855f7" icon={<Brain size={16}/>} />
      </div>

      {/* ── Live metric rows ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "20px" }}>
        {[
          { l: "ALPHA ε (Exploration)", v: fmt(metrics.proposer_epsilon, 3), c: "#818cf8" },
          { l: "NEXUS ε (Exploration)", v: fmt(metrics.opponent_epsilon, 3), c: "#fb7185" },
          { l: "ALPHA Loss",            v: fmt(metrics.proposer_loss, 5),    c: "#6366f1" },
          { l: "NEXUS Loss",            v: fmt(metrics.opponent_loss, 5),    c: "#f43f5e" },
          { l: "Audience Belief",       v: `${(metrics.audience_final*100).toFixed(1)}%`, c: "#06b6d4" },
          { l: "Debate Length",         v: `${metrics.debate_length.toFixed(1)} turns`,   c: "#10b981" },
        ].map(item => (
          <div key={item.l} style={{ background: "rgba(13,18,32,0.7)", border: "1px solid rgba(99,102,241,0.1)", borderRadius: "10px", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{item.l}</span>
            <span style={{ fontSize: "14px", fontWeight: 700, color: item.c, fontFamily: "'JetBrains Mono', monospace" }}>{item.v}</span>
          </div>
        ))}
      </div>

      {/* ── Chart tabs ── */}
      <div style={{ display: "flex", gap: "4px", padding: "4px", background: "rgba(0,0,0,0.3)", borderRadius: "10px", width: "fit-content", marginBottom: "16px" }}>
        {(["reward","loss","entropy","winrate","audience"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`tab-btn ${tab === t ? "active" : ""}`}>
            {{ reward:"📈 Reward", loss:"📉 Loss", entropy:"🎲 Entropy", winrate:"🏆 Win Rate", audience:"👥 Audience" }[t]}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
          {tab === "reward"   && <RewardChart   data={metrics.reward_history} />}
          {tab === "loss"     && <LossChart     data={metrics.loss_history} />}
          {tab === "entropy"  && <EntropyChart  data={metrics.entropy_history} />}
          {tab === "winrate"  && <WinRateChart  data={metrics.winrate_history} />}
          {tab === "audience" && <AudienceChart data={metrics.audience_history} />}
        </motion.div>
      </AnimatePresence>

      {/* ── Environment state JSON ── */}
      <div style={{ marginTop: "20px", background: "rgba(13,18,32,0.85)", border: "1px solid rgba(99,102,241,0.12)", borderRadius: "16px", padding: "20px" }}>
        <p style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "12px" }}>🔬 Live RL Environment State</p>
        <pre style={{ fontSize: "11px", color: "#a5b4fc", lineHeight: 1.8, background: "rgba(0,0,0,0.4)", padding: "16px", borderRadius: "10px", border: "1px solid rgba(99,102,241,0.15)", overflow: "auto", fontFamily: "'JetBrains Mono', monospace" }}>
{`DebateEnv (PettingZoo AEC v1)
  topic       : "${cfg.topic.substring(0,50)}..."
  episode     : ${metrics.episode}
  timestep    : ${metrics.timestep.toLocaleString()} / ${metrics.total_timesteps.toLocaleString()}
  status      : "${metrics.status}"
  obs_dim     : 74  (belief + turn + rewards + action_hist + traits + sentiment)
  action_space: Discrete(7)  [attack, defend, cite, emotion, summarize, question, concede]

Rewards (last episode)
  ALPHA  : ${fmt(metrics.proposer_reward)}   NEXUS  : ${fmt(metrics.opponent_reward)}
  avg100 : ${fmt(metrics.avg_reward_100)}   entropy: ${fmt(metrics.policy_entropy)}

Policy
  ALPHA ε : ${fmt(metrics.proposer_epsilon, 3)}   NEXUS ε : ${fmt(metrics.opponent_epsilon, 3)}
  ALPHA L : ${fmt(metrics.proposer_loss, 5)}   NEXUS L : ${fmt(metrics.opponent_loss, 5)}

Reward fn  : R = ${cfg.reward_weights.persuasion}·P + ${cfg.reward_weights.factuality}·F + ${cfg.reward_weights.coherence}·C − ${cfg.reward_weights.toxicity}·T`}
        </pre>
      </div>
    </div>
  );
}
