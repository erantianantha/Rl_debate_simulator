"use client";
import { motion } from "framer-motion";

type ScoreMetric = { label: string; value: number; color: string; icon: string; description: string };

function RadialGauge({ value, color, size = 80 }: { value: number; color: string; size?: number }) {
  const radius = (size / 2) - 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = (value / 100) * circumference;

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      {/* Track */}
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="7" />
      {/* Fill */}
      <motion.circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none"
        stroke={color}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: circumference - strokeDash }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
      />
    </svg>
  );
}

export default function ScorePanel({ metrics, title }: { metrics: ScoreMetric[]; title: string }) {
  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
    }}>
      <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "18px" }}>
        {title}
      </h3>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
        {metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            style={{
              background: `${m.color}08`,
              border: `1px solid ${m.color}20`,
              borderRadius: "12px",
              padding: "14px",
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: "8px",
              transition: "all 0.2s ease",
              cursor: "default",
            }}
            whileHover={{ scale: 1.03, borderColor: `${m.color}40` } as any}
          >
            {/* Radial gauge with value overlay */}
            <div style={{ position: "relative", width: 80, height: 80 }}>
              <RadialGauge value={m.value} color={m.color} size={80} />
              <div style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              }}>
                <span style={{ fontSize: "11px", marginBottom: "1px" }}>{m.icon}</span>
                <span style={{ fontSize: "16px", fontWeight: 800, color: m.color, lineHeight: 1 }}>
                  {m.value}
                </span>
              </div>
            </div>

            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", textAlign: "center" }}>
              {m.label}
            </span>
            <p style={{ fontSize: "10px", color: "var(--text-muted)", textAlign: "center", lineHeight: "1.5" }}>
              {m.description}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
