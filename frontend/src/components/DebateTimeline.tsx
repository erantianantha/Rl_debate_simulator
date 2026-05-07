"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Turn } from "@/lib/mockData";
import { Shield, Swords, BookOpen, Heart, LayoutList, HelpCircle, CheckCircle } from "lucide-react";

type DebateTimelineProps = {
  turns: Turn[];
  currentTurn: number;
};

const ACTION_ICONS: Record<string, React.ReactNode> = {
  "Opening Statement": <BookOpen size={12} />,
  "Attack + Rebuttal": <Swords size={12} />,
  "Cite Evidence + Defend": <Shield size={12} />,
  "Attack + Cross-Examine": <Swords size={12} />,
  "Concede + Defend": <CheckCircle size={12} />,
  "Cite Evidence + Summarize": <LayoutList size={12} />,
  "Appeal to Emotion": <Heart size={12} />,
  "Ask Question": <HelpCircle size={12} />,
};

const SCORE_COLORS = {
  logic: "#6366f1",
  emotion: "#f43f5e",
  evidence: "#10b981",
  persuasion: "#f59e0b",
};

const FALLACY_COLORS: Record<string, string> = {
  "Appeal to Fear": "#ef4444",
  "False Analogy": "#8b5cf6",
  "Slippery Slope": "#f59e0b",
  "Ad Hominem": "#f97316",
  "Strawman": "#06b6d4",
  "Hasty Generalization": "#06b6d4",
};

export default function DebateTimeline({ turns, currentTurn }: DebateTimelineProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <AnimatePresence>
        {turns.slice(0, currentTurn).map((turn, i) => {
          const isProposer = turn.speaker === "proposer";
          const agentColor = isProposer ? "#6366f1" : "#f43f5e";
          const agentGlow = isProposer ? "rgba(99,102,241,0.3)" : "rgba(244,63,94,0.3)";

          return (
            <motion.div
              key={turn.id}
              initial={{ opacity: 0, x: isProposer ? -30 : 30, y: 10 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              style={{
                display: "flex",
                flexDirection: isProposer ? "row" : "row-reverse",
                gap: "16px",
                alignItems: "flex-start",
              }}
            >
              {/* Avatar */}
              <div style={{
                width: 42, height: 42, borderRadius: "50%", flexShrink: 0,
                background: `linear-gradient(135deg, ${agentColor}33, ${agentColor}11)`,
                border: `2px solid ${agentColor}60`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "16px", fontWeight: 700, color: agentColor,
                boxShadow: `0 0 12px ${agentGlow}`,
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {isProposer ? "Α" : "Ν"}
              </div>

              {/* Bubble */}
              <div style={{ flex: 1, maxWidth: "85%" }}>
                {/* Header */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "8px",
                  flexDirection: isProposer ? "row" : "row-reverse",
                }}>
                  <span style={{ fontWeight: 700, fontSize: "13px", color: agentColor, letterSpacing: "0.08em" }}>
                    {turn.agentName}
                  </span>
                  <span style={{
                    display: "flex", alignItems: "center", gap: "4px",
                    fontSize: "11px", color: agentColor,
                    background: `${agentColor}15`,
                    border: `1px solid ${agentColor}40`,
                    padding: "2px 8px", borderRadius: "999px", fontWeight: 500,
                  }}>
                    {ACTION_ICONS[turn.actionType] ?? <BookOpen size={12} />}
                    {turn.actionType}
                  </span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "auto" }}>
                    Turn {i + 1}
                  </span>
                </div>

                {/* Message */}
                <div style={{
                  background: `linear-gradient(135deg, ${agentColor}0a, rgba(13,18,32,0.9))`,
                  border: `1px solid ${agentColor}30`,
                  borderRadius: isProposer ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
                  padding: "16px 20px",
                  fontSize: "14px",
                  lineHeight: "1.7",
                  color: "var(--text-primary)",
                  boxShadow: `0 4px 20px ${agentGlow}20`,
                }}>
                  {turn.content}
                </div>

                {/* Fallacy chips */}
                {turn.fallacies && turn.fallacies.length > 0 && (
                  <div style={{
                    display: "flex", flexWrap: "wrap", gap: "6px",
                    marginTop: "8px",
                    justifyContent: isProposer ? "flex-start" : "flex-end",
                  }}>
                    {turn.fallacies.map((f) => (
                      <div key={f.type} style={{
                        display: "inline-flex", alignItems: "center", gap: "5px",
                        padding: "3px 10px", borderRadius: "999px", fontSize: "11px", fontWeight: 500,
                        color: FALLACY_COLORS[f.type] ?? "#f59e0b",
                        background: `${FALLACY_COLORS[f.type] ?? "#f59e0b"}15`,
                        border: `1px solid ${FALLACY_COLORS[f.type] ?? "#f59e0b"}40`,
                      }}>
                        ⚠ {f.type}
                        <span style={{ opacity: 0.7 }}>({Math.round(f.confidence * 100)}%)</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Score bar row */}
                <div style={{
                  display: "flex", gap: "12px", marginTop: "10px", flexWrap: "wrap",
                  justifyContent: isProposer ? "flex-start" : "flex-end",
                }}>
                  {Object.entries(turn.scores).map(([key, val]) => (
                    <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span style={{ fontSize: "10px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                        {key}
                      </span>
                      <div style={{ width: "48px", height: "4px", borderRadius: "999px", background: "rgba(255,255,255,0.07)" }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${val * 100}%` }}
                          transition={{ duration: 0.8, delay: i * 0.08 + 0.3 }}
                          style={{
                            height: "100%", borderRadius: "999px",
                            background: SCORE_COLORS[key as keyof typeof SCORE_COLORS],
                          }}
                        />
                      </div>
                      <span style={{ fontSize: "10px", color: SCORE_COLORS[key as keyof typeof SCORE_COLORS], fontWeight: 600 }}>
                        {Math.round(val * 100)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Typing indicator when debate is ongoing */}
      {currentTurn < 6 && currentTurn > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            display: "flex",
            flexDirection: currentTurn % 2 === 0 ? "row" : "row-reverse",
            gap: "16px",
            alignItems: "center",
          }}
        >
          <div style={{
            width: 42, height: 42, borderRadius: "50%",
            background: currentTurn % 2 === 0 ? "rgba(99,102,241,0.1)" : "rgba(244,63,94,0.1)",
            border: `2px solid ${currentTurn % 2 === 0 ? "rgba(99,102,241,0.3)" : "rgba(244,63,94,0.3)"}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "16px", fontWeight: 700,
            color: currentTurn % 2 === 0 ? "#6366f1" : "#f43f5e",
          }}>
            {currentTurn % 2 === 0 ? "Α" : "Ν"}
          </div>
          <div style={{
            background: "rgba(99,102,241,0.06)",
            border: "1px solid rgba(99,102,241,0.15)",
            borderRadius: "16px",
            padding: "12px 20px",
            display: "flex", gap: "5px", alignItems: "center",
          }}>
            {[0, 1, 2].map((j) => (
              <motion.div
                key={j}
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: j * 0.15 }}
                style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--text-muted)" }}
              />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
