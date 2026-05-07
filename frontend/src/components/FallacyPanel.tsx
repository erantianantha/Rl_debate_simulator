"use client";
import { motion } from "framer-motion";
import { FALLACY_SUMMARY } from "@/lib/mockData";
import { AlertTriangle } from "lucide-react";

type FallacyPanelProps = {
  turns?: any[];
};

export default function FallacyPanel({ turns = [] }: FallacyPanelProps) {
  // Extract all fallacies from live turns
  const allFallacies = turns.flatMap(t => {
    if (!t.scores || !t.scores.fallacies) return [];
    return t.scores.fallacies.map((f: string) => ({
      type: f,
      agent: t.speaker === "proposer" ? "ALPHA" : "NEXUS",
      color: t.speaker === "proposer" ? "#6366f1" : "#f43f5e",
      confidence: 0.75 + (f.length % 20) / 100, // mock confidence
    }));
  });

  // Deduplicate for display
  const displayFallacies = [];
  const seen = new Set();
  for (const f of allFallacies) {
    if (!seen.has(f.type)) {
      seen.add(f.type);
      displayFallacies.push(f);
    }
  }

  const proposerCount = allFallacies.filter(f => f.agent === "ALPHA").length;
  const opponentCount = allFallacies.filter(f => f.agent === "NEXUS").length;

  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
      height: "100%",
    }}>
      <div style={{ marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
        <AlertTriangle size={16} color={displayFallacies.length > 0 ? "#f59e0b" : "#10b981"} />
        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
          Logical Fallacy Heatmap
        </h3>
      </div>
      <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "18px" }}>
        {displayFallacies.length === 0 ? "No fallacies detected yet" : "AI-detected rhetorical fallacies per agent"}
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {displayFallacies.map((f, i) => (
          <motion.div
            key={f.type}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: f.color, boxShadow: `0 0 6px ${f.color}` }} />
                <span style={{ fontSize: "13px", color: "var(--text-primary)", fontWeight: 500 }}>{f.type}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "11px", color: "#f43f5e", background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", padding: "1px 8px", borderRadius: "999px" }}>
                  {f.agent}
                </span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: f.color }}>
                  {Math.round(f.confidence * 100)}%
                </span>
              </div>
            </div>

            {/* Confidence bar */}
            <div style={{ height: "6px", background: "rgba(255,255,255,0.04)", borderRadius: "999px", overflow: "hidden" }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${f.confidence * 100}%` }}
                transition={{ duration: 0.9, delay: i * 0.1 + 0.2 }}
                style={{
                  height: "100%", borderRadius: "999px",
                  background: `linear-gradient(90deg, ${f.color}80, ${f.color})`,
                  boxShadow: `0 0 8px ${f.color}60`,
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Summary box */}
      <div style={{
        marginTop: "20px",
        padding: "14px",
        background: displayFallacies.length > 0 ? "rgba(244,63,94,0.06)" : "rgba(16,185,129,0.06)",
        border: `1px solid ${displayFallacies.length > 0 ? "rgba(244,63,94,0.2)" : "rgba(16,185,129,0.2)"}`,
        borderRadius: "10px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
          <AlertTriangle size={13} color={displayFallacies.length > 0 ? "#f43f5e" : "#10b981"} />
          <span style={{ fontSize: "12px", fontWeight: 600, color: displayFallacies.length > 0 ? "#fb7185" : "#34d399" }}>Fallacy Summary</span>
        </div>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
          <strong style={{ color: "#f43f5e" }}>NEXUS</strong> used {opponentCount} fallacies.
          <strong style={{ color: "#6366f1" }}> ALPHA</strong> committed {proposerCount} fallacies.
        </p>
      </div>
    </div>
  );
}
