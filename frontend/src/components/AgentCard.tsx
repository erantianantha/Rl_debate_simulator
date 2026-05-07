"use client";
import { motion } from "framer-motion";
import { AGENTS } from "@/lib/mockData";

type AgentCardProps = {
  agentIndex: 0 | 1;
  score: number;
  isActive: boolean;
};

const TRAIT_LABELS: Record<string, string> = {
  logic_weight: "Logic",
  emotion_weight: "Emotion",
  aggression: "Aggression",
  humor: "Humor",
  confidence: "Confidence",
};

const TRAIT_COLORS: Record<string, string> = {
  logic_weight: "#6366f1",
  emotion_weight: "#f43f5e",
  aggression: "#f59e0b",
  humor: "#10b981",
  confidence: "#06b6d4",
};

export default function AgentCard({ agentIndex, score, isActive }: AgentCardProps) {
  const agent = AGENTS[agentIndex];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: agentIndex * 0.1 }}
      style={{
        background: `rgba(13, 18, 32, 0.9)`,
        border: `1px solid ${isActive ? agent.color + "80" : "rgba(99,102,241,0.12)"}`,
        borderRadius: "16px",
        padding: "20px",
        position: "relative",
        overflow: "hidden",
        boxShadow: isActive ? `0 0 24px ${agent.glow}` : "none",
        transition: "all 0.4s ease",
      }}
    >
      {/* Active glow overlay */}
      {isActive && (
        <div style={{
          position: "absolute", inset: 0, borderRadius: "16px",
          background: `radial-gradient(ellipse at ${agentIndex === 0 ? "top left" : "top right"}, ${agent.glow} 0%, transparent 65%)`,
          pointerEvents: "none",
        }} />
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "18px" }}>
        {/* Avatar */}
        <div style={{
          width: 52, height: 52, borderRadius: "50%",
          background: `linear-gradient(135deg, ${agent.color}33, ${agent.color}11)`,
          border: `2px solid ${agent.color}60`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "22px", fontWeight: 700, color: agent.color,
          boxShadow: `0 0 16px ${agent.glow}`,
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          {agent.avatar}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontWeight: 700, fontSize: "15px", color: agent.color, letterSpacing: "0.1em" }}>
              {agent.name}
            </span>
            {isActive && (
              <motion.div
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px #10b981" }}
              />
            )}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 2 }}>
            {agent.role === "proposer" ? "🟦 PROPOSER" : "🟥 OPPONENT"}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: 2 }}>
            {agent.model}
          </div>
        </div>

        {/* Score circle */}
        <div style={{
          width: 52, height: 52, borderRadius: "50%",
          border: `2px solid ${agent.color}40`,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexDirection: "column",
          background: `${agent.color}0f`,
        }}>
          <span style={{ fontSize: "16px", fontWeight: 800, color: agent.color, lineHeight: 1 }}>
            {Math.round(score)}
          </span>
          <span style={{ fontSize: "9px", color: "var(--text-muted)", letterSpacing: "0.05em" }}>PTS</span>
        </div>
      </div>

      {/* Trait bars */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {Object.entries(agent.traits).map(([key, val]) => (
          <div key={key}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
              <span style={{ fontSize: "11px", color: "var(--text-secondary)", fontWeight: 500 }}>
                {TRAIT_LABELS[key]}
              </span>
              <span style={{ fontSize: "11px", color: TRAIT_COLORS[key], fontWeight: 600 }}>
                {Math.round((val as number) * 100)}%
              </span>
            </div>
            <div className="progress-track">
              <motion.div
                className="progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${(val as number) * 100}%` }}
                transition={{ duration: 1, delay: 0.3 + agentIndex * 0.1 }}
                style={{ background: `linear-gradient(90deg, ${TRAIT_COLORS[key]}80, ${TRAIT_COLORS[key]})` }}
              />
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
