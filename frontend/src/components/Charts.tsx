"use client";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend, ReferenceLine,
} from "recharts";
import { AudienceDataPoint, EmotionDataPoint } from "@/lib/mockData";

/* ─── Custom Tooltip ─── */
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "rgba(10,14,26,0.95)",
      border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "10px",
      padding: "10px 14px",
      fontSize: "12px",
      backdropFilter: "blur(10px)",
    }}>
      <p style={{ color: "var(--text-secondary)", marginBottom: "6px" }}>Turn {label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {p.value}%
        </p>
      ))}
    </div>
  );
};

/* ─── Persuasion Chart ─── */
export function PersuasionChart({ data }: { data: AudienceDataPoint[] }) {
  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
    }}>
      <div style={{ marginBottom: "16px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px" }}>
          📊 Audience Persuasion Over Time
        </h3>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          Real-time belief shift tracking across the audience panel
        </p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
          <defs>
            <linearGradient id="proposerGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="opponentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.06)" />
          <XAxis dataKey="turn" tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} label={{ value: "Turn", position: "insideBottom", offset: -2, fill: "#4a5568", fontSize: 11 }} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={50} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
          <Area type="monotone" dataKey="proposerScore" name="ALPHA" stroke="#6366f1" strokeWidth={2.5} fill="url(#proposerGrad)" dot={{ fill: "#6366f1", r: 4, strokeWidth: 0 }} />
          <Area type="monotone" dataKey="opponentScore" name="NEXUS" stroke="#f43f5e" strokeWidth={2.5} fill="url(#opponentGrad)" dot={{ fill: "#f43f5e", r: 4, strokeWidth: 0 }} />
          <Legend wrapperStyle={{ fontSize: "12px", color: "#8892b0", paddingTop: "8px" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ─── Emotion Logic Chart ─── */
export function EmotionLogicChart({ data }: { data: EmotionDataPoint[] }) {
  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
    }}>
      <div style={{ marginBottom: "16px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px" }}>
          🧠 Logic vs. Emotion Balance
        </h3>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          Rhetoric style evolution per debater across turns
        </p>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.06)" />
          <XAxis dataKey="turn" tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: "12px", color: "#8892b0", paddingTop: "8px" }} />
          <Line type="monotone" dataKey="proposerLogic" name="ALPHA Logic" stroke="#6366f1" strokeWidth={2} dot={{ r: 4, fill: "#6366f1" }} />
          <Line type="monotone" dataKey="proposerEmotion" name="ALPHA Emotion" stroke="#818cf8" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3, fill: "#818cf8" }} />
          <Line type="monotone" dataKey="opponentLogic" name="NEXUS Logic" stroke="#f43f5e" strokeWidth={2} dot={{ r: 4, fill: "#f43f5e" }} />
          <Line type="monotone" dataKey="opponentEmotion" name="NEXUS Emotion" stroke="#fb7185" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3, fill: "#fb7185" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ─── Live Belief Meter ─── */
export function BeliefMeter({ proposerScore }: { proposerScore: number }) {
  const opponentScore = 100 - proposerScore;
  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
    }}>
      <div style={{ marginBottom: "14px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px" }}>
          🗳️ Audience Belief Split
        </h3>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Live audience stance distribution</p>
      </div>

      {/* Split bar */}
      <div style={{ borderRadius: "999px", height: "28px", overflow: "hidden", display: "flex", marginBottom: "12px" }}>
        <motion.div
          animate={{ width: `${proposerScore}%` }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          style={{ background: "linear-gradient(90deg, #4f46e5, #6366f1)", display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: "10px" }}
        >
          <span style={{ fontSize: "12px", fontWeight: 700, color: "white", whiteSpace: "nowrap" }}>{proposerScore}%</span>
        </motion.div>
        <motion.div
          animate={{ width: `${opponentScore}%` }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          style={{ background: "linear-gradient(90deg, #f43f5e, #fb7185)", display: "flex", alignItems: "center", paddingLeft: "10px" }}
        >
          <span style={{ fontSize: "12px", fontWeight: 700, color: "white", whiteSpace: "nowrap" }}>{opponentScore}%</span>
        </motion.div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#6366f1" }} />
          <span style={{ fontSize: "12px", color: "#8892b0" }}>ALPHA (Pro-Regulation)</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#f43f5e" }} />
          <span style={{ fontSize: "12px", color: "#8892b0" }}>NEXUS (Anti-Regulation)</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Reward Signal Chart ─── */
export function RewardSignalChart({ data }: { data: AudienceDataPoint[] }) {
  const rewardData = data.map((d, i) => ({
    turn: d.turn,
    alphaReward: i === 0 ? 0 : d.proposerScore - data[i - 1].proposerScore,
    nexusReward: i === 0 ? 0 : d.opponentScore - data[i - 1].opponentScore,
  }));

  return (
    <div style={{
      background: "rgba(13,18,32,0.8)",
      border: "1px solid rgba(99,102,241,0.12)",
      borderRadius: "16px",
      padding: "20px",
    }}>
      <div style={{ marginBottom: "16px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "4px" }}>
          ⚡ RL Reward Signal
        </h3>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>Per-turn reward delta driving agent policy updates</p>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={rewardData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
          <defs>
            <linearGradient id="alphaReward" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="nexusReward" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.06)" />
          <XAxis dataKey="turn" tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.1)" />
          <Area type="monotone" dataKey="alphaReward" name="ALPHA Δ" stroke="#10b981" strokeWidth={2} fill="url(#alphaReward)" dot={{ r: 3 }} />
          <Area type="monotone" dataKey="nexusReward" name="NEXUS Δ" stroke="#f59e0b" strokeWidth={2} fill="url(#nexusReward)" dot={{ r: 3 }} />
          <Legend wrapperStyle={{ fontSize: "12px", color: "#8892b0", paddingTop: "8px" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
