"use client";
import { motion } from "framer-motion";
import { Cpu, Zap, Users, Brain } from "lucide-react";

const STATS = [
  { label: "Total Turns", value: "6", icon: <Zap size={16} />, color: "#6366f1", sub: "+2 queued" },
  { label: "Audience Panel", value: "1,247", icon: <Users size={16} />, color: "#10b981", sub: "voting live" },
  { label: "Fallacies Detected", value: "5", icon: <Brain size={16} />, color: "#f59e0b", sub: "NEXUS: 5 | ALPHA: 0" },
  { label: "RL Episode", value: "#42", icon: <Cpu size={16} />, color: "#a855f7", sub: "Policy v3 active" },
];

export default function StatsBar() {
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
