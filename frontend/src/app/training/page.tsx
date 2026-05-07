import type { Metadata } from "next";
import Link from "next/link";
import TrainingDashboard from "@/components/TrainingDashboard";

export const metadata: Metadata = {
  title: "RL Training Center — AI Debate Simulator",
  description: "Real-time multi-agent RL training dashboard with self-play, reward streaming, and hyperparameter control.",
};

export default function TrainingPage() {
  return (
    <main className="grid-bg" style={{ minHeight: "100vh" }}>
      {/* Navbar */}
      <header style={{
        borderBottom: "1px solid rgba(99,102,241,0.1)", backdropFilter: "blur(20px)",
        background: "rgba(5,8,16,0.8)", position: "sticky", top: 0, zIndex: 50, padding: "0 32px",
      }}>
        <div style={{ maxWidth: 1440, margin: "0 auto", display: "flex", alignItems: "center", height: "64px", gap: "16px" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none", marginRight: "auto" }}>
            <div style={{ width: 36, height: 36, borderRadius: "10px", background: "linear-gradient(135deg, #6366f1, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", boxShadow: "0 0 20px rgba(99,102,241,0.4)" }}>⚔</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: "15px", letterSpacing: "0.05em" }} className="gradient-text">AI DEBATE ARENA</div>
              <div style={{ fontSize: "10px", color: "var(--text-muted)", letterSpacing: "0.1em" }}>MULTI-AGENT RL ENVIRONMENT v1.0</div>
            </div>
          </Link>
          <Link href="/"        style={{ padding: "8px 16px", borderRadius: "8px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: "13px", textDecoration: "none" }}>💬 Debate</Link>
          <Link href="/training" style={{ padding: "8px 16px", borderRadius: "8px", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.4)", color: "#a5b4fc", fontSize: "13px", textDecoration: "none" }}>⚡ Training</Link>
          <Link href="/settings" style={{ padding: "8px 16px", borderRadius: "8px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", fontSize: "13px", textDecoration: "none" }}>⚙ Settings</Link>
        </div>
      </header>
      <TrainingDashboard />
    </main>
  );
}
