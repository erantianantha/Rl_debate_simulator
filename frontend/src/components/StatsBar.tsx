"use client";
import { motion } from "framer-motion";
import { Cpu, Zap, Users, Brain } from "lucide-react";

type StatsBarProps = {
  turns: any[];
  currentTurn: number;
  maxTurns: number;
};

export default function StatsBar({ turns = [], currentTurn = 0, maxTurns = 12 }: StatsBarProps) {
  const proposerFallacies = turns.filter(t => t.speaker === "proposer").reduce((acc, t) => acc + (t.scores?.fallacies?.length || 0), 0);
  const opponentFallacies = turns.filter(t => t.speaker === "opponent").reduce((acc, t) => acc + (t.scores?.fallacies?.length || 0), 0);
  const totalFallacies = proposerFallacies + opponentFallacies;

  const STATS = [
    { label: "Total Turns", value: currentTurn.toString(), icon: <Zap size={16} />, color: "#6366f1", sub: `${maxTurns - currentTurn} queued` },
    { label: "Audience Panel", value: (1247 + currentTurn * 13).toLocaleString(), icon: <Users size={16} />, color: "#10b981", sub: "voting live" },
    { label: "Fallacies Detected", value: totalFallacies.toString(), icon: <Brain size={16} />, color: "#f59e0b", sub: `NEXUS: ${opponentFallacies} | ALPHA: ${proposerFallacies}` },
    { label: "RL Episode", value: `#${42 + Math.floor(currentTurn / 2)}`, icon: <Cpu size={16} />, color: "#a855f7", sub: "Policy v3 active" },
  ];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "24px" }}>
      {STATS.map((s, i) => (
        <motion.div
          key={s.label}
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07 }}
          style={{
            background: "rgba(13,18,32,0.85)",
            border: `1px solid ${s.color}20`,
            borderRadius: "14px",
            padding: "16px",
            display: "flex",
            gap: "14px",
            alignItems: "center",
            backdropFilter: "blur(10px)",
            transition: "all 0.2s ease",
          }}
          whileHover={{ borderColor: `${s.color}50`, boxShadow: `0 0 16px ${s.color}20` } as any}
        >
          <div style={{
            width: 40, height: 40, borderRadius: "10px",
            background: `${s.color}18`,
            border: `1px solid ${s.color}30`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: s.color, flexShrink: 0,
          }}>
            {s.icon}
          </div>
          <div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "var(--text-primary)", lineHeight: 1 }}>
              {s.value}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "3px" }}>{s.label}</div>
            <div style={{ fontSize: "10px", color: s.color, marginTop: "2px" }}>{s.sub}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
