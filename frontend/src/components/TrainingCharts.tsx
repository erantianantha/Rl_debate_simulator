"use client";
import { motion } from "framer-motion";
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from "recharts";
import { TrainingMetrics } from "@/hooks/useTraining";

const TIP = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "rgba(5,8,16,0.95)", border: "1px solid rgba(99,102,241,0.3)",
      borderRadius: "10px", padding: "10px 14px", fontSize: "12px",
    }}>
      <p style={{ color: "#4a5568", marginBottom: 4 }}>Ep {label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

const CARD = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <div style={{
    background: "rgba(13,18,32,0.85)", border: "1px solid rgba(99,102,241,0.12)",
    borderRadius: "16px", padding: "20px",
  }}>
    <p style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "14px" }}>{title}</p>
    {children}
  </div>
);

export function RewardChart({ data }: { data: TrainingMetrics["reward_history"] }) {
  return (
    <CARD title="📈 Episode Reward">
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <defs>
            <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="og" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" />
          <XAxis dataKey="ep" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TIP />} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.07)" />
          <Area type="monotone" dataKey="proposer" name="ALPHA" stroke="#6366f1" strokeWidth={2} fill="url(#pg)" dot={false} />
          <Area type="monotone" dataKey="opponent"  name="NEXUS" stroke="#f43f5e" strokeWidth={2} fill="url(#og)" dot={false} />
          <Line  type="monotone" dataKey="avg" name="Avg" stroke="#10b981" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8892b0", paddingTop: 6 }} />
        </AreaChart>
      </ResponsiveContainer>
    </CARD>
  );
}

export function LossChart({ data }: { data: TrainingMetrics["loss_history"] }) {
  return (
    <CARD title="📉 Policy Loss (TD Error²)">
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" />
          <XAxis dataKey="ep" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <Tooltip content={<TIP />} />
          <Line type="monotone" dataKey="proposer" name="ALPHA Loss" stroke="#818cf8" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="opponent"  name="NEXUS Loss"  stroke="#fb7185" strokeWidth={2} dot={false} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8892b0", paddingTop: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </CARD>
  );
}

export function EntropyChart({ data }: { data: TrainingMetrics["entropy_history"] }) {
  return (
    <CARD title="🎲 Policy Entropy & Epsilon (Exploration)">
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" />
          <XAxis dataKey="ep" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 1]} />
          <Tooltip content={<TIP />} />
          <Line type="monotone" dataKey="entropy" name="Entropy"  stroke="#a855f7" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="eps_p"   name="ε ALPHA"  stroke="#6366f1" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
          <Line type="monotone" dataKey="eps_o"   name="ε NEXUS"  stroke="#f43f5e" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8892b0", paddingTop: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </CARD>
  );
}

export function WinRateChart({ data }: { data: TrainingMetrics["winrate_history"] }) {
  return (
    <CARD title="🏆 Win Rate (100-episode rolling)">
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <defs>
            <linearGradient id="wrg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" />
          <XAxis dataKey="ep" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 1]} />
          <Tooltip content={<TIP />} />
          <ReferenceLine y={0.5} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" label={{ value: "50%", fill: "#4a5568", fontSize: 10 }} />
          <Area type="monotone" dataKey="proposer_wr" name="ALPHA WR" stroke="#10b981" strokeWidth={2} fill="url(#wrg)" dot={false} />
          <Line type="monotone" dataKey="opponent_wr" name="NEXUS WR" stroke="#f59e0b" strokeWidth={2} dot={false} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#8892b0", paddingTop: 6 }} />
        </AreaChart>
      </ResponsiveContainer>
    </CARD>
  );
}

export function AudienceChart({ data }: { data: TrainingMetrics["audience_history"] }) {
  return (
    <CARD title="👥 Audience Belief Convergence">
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
          <defs>
            <linearGradient id="abg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.05)" />
          <XAxis dataKey="ep" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 1]} />
          <Tooltip content={<TIP />} />
          <ReferenceLine y={0.5} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
          <Area type="monotone" dataKey="belief" name="ALPHA Belief%" stroke="#06b6d4" strokeWidth={2} fill="url(#abg)" dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </CARD>
  );
}
