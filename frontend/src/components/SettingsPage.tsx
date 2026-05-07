"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Save, RotateCcw } from "lucide-react";

type Section = "models" | "debate" | "agents" | "safety";

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "rgba(13,18,32,0.85)", border: "1px solid rgba(99,102,241,0.12)", borderRadius: "16px", padding: "24px", marginBottom: "20px" }}>
      <h2 style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-primary)", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
        <span>{icon}</span>{title}
      </h2>
      {children}
    </div>
  );
}

function Toggle({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: "1px solid rgba(99,102,241,0.07)" }}>
      <div>
        <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>{label}</p>
        <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>{desc}</p>
      </div>
      <div
        onClick={() => onChange(!value)}
        style={{
          width: 44, height: 24, borderRadius: "999px", cursor: "pointer",
          background: value ? "#6366f1" : "rgba(255,255,255,0.08)",
          border: `1px solid ${value ? "#6366f1" : "rgba(255,255,255,0.12)"}`,
          position: "relative", transition: "all 0.25s ease",
          boxShadow: value ? "0 0 12px rgba(99,102,241,0.4)" : "none",
        }}
      >
        <motion.div animate={{ x: value ? 22 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}
          style={{ width: 18, height: 18, borderRadius: "50%", background: "white", position: "absolute", top: 2 }} />
      </div>
    </div>
  );
}

function SelectRow({ label, desc, value, options, onChange }: any) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: "1px solid rgba(99,102,241,0.07)" }}>
      <div>
        <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>{label}</p>
        <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>{desc}</p>
      </div>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ background: "rgba(13,18,32,0.9)", border: "1px solid rgba(99,102,241,0.3)", borderRadius: "8px", padding: "8px 12px", color: "#a5b4fc", fontSize: "13px", cursor: "pointer" }}>
        {options.map((o: string) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function SliderRow({ label, desc, value, min, max, step, onChange, color = "#6366f1" }: any) {
  return (
    <div style={{ padding: "14px 0", borderBottom: "1px solid rgba(99,102,241,0.07)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
        <div>
          <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>{label}</p>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>{desc}</p>
        </div>
        <span style={{ fontSize: "14px", fontWeight: 700, color, fontFamily: "'JetBrains Mono', monospace" }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: color, cursor: "pointer" }} />
    </div>
  );
}

function ApiKeyRow({ label, placeholder, value, onChange }: any) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ padding: "14px 0", borderBottom: "1px solid rgba(99,102,241,0.07)" }}>
      <p style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)", marginBottom: "8px" }}>{label}</p>
      <div style={{ display: "flex", gap: "8px" }}>
        <input
          type={show ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            flex: 1, background: "rgba(0,0,0,0.3)", border: "1px solid rgba(99,102,241,0.2)",
            borderRadius: "8px", padding: "10px 14px", color: "var(--text-primary)", fontSize: "13px",
            fontFamily: "'JetBrains Mono', monospace", outline: "none",
          }}
        />
        <button onClick={() => setShow(s => !s)}
          style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#a5b4fc", cursor: "pointer", fontSize: "12px" }}>
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

const DEFAULTS = {
  proposerModel: "gpt-4-turbo-preview",
  opponentModel: "claude-3-5-sonnet-20241022",
  evaluatorModel: "gpt-4o-mini",
  temperature: 0.85,
  maxTokens: 512,
  maxTurns: 12,
  memoryWindow: 6,
  debateFormat: "structured",
  selfPlay: true,
  factCheck: true,
  toxicityFilter: true,
  fallacyDetection: true,
  humanVoting: true,
  alphaLogic: 0.85, alphaEmotion: 0.15, alphaAggression: 0.4, alphaHumor: 0.2, alphaConfidence: 0.9,
  nexusLogic: 0.6, nexusEmotion: 0.4, nexusAggression: 0.7, nexusHumor: 0.5, nexusConfidence: 0.75,
  openaiKey: "", anthropicKey: "", groqKey: "", googleKey: "",
};

export default function SettingsPage() {
  const [s, setS] = useState(DEFAULTS);
  const [saved, setSaved] = useState(false);

  const set = (k: string) => (v: any) => setS(prev => ({ ...prev, [k]: v }));

  const handleSave = () => {
    localStorage.setItem("debate_settings", JSON.stringify(s));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => setS(DEFAULTS);

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "28px" }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: "24px", fontWeight: 900, marginBottom: "4px" }} className="gradient-text">Settings</h1>
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Configure models, debate format, agent personalities, and API keys</p>
        </div>
        <button onClick={handleReset}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "10px 18px", borderRadius: "10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "var(--text-secondary)", cursor: "pointer", fontSize: "13px" }}>
          <RotateCcw size={14} /> Reset
        </button>
        <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleSave}
          style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 24px", borderRadius: "10px", background: saved ? "linear-gradient(135deg,#10b981,#059669)" : "linear-gradient(135deg,#6366f1,#a855f7)", border: "none", cursor: "pointer", fontSize: "14px", fontWeight: 700, color: "white", boxShadow: "0 0 20px rgba(99,102,241,0.3)" }}>
          <Save size={15} /> {saved ? "Saved ✓" : "Save Settings"}
        </motion.button>
      </div>

      {/* API Keys */}
      <Section title="API Keys" icon="🔑">
        <ApiKeyRow label="OpenAI API Key" placeholder="sk-..." value={s.openaiKey} onChange={set("openaiKey")} />
        <ApiKeyRow label="Anthropic API Key" placeholder="sk-ant-..." value={s.anthropicKey} onChange={set("anthropicKey")} />
        <ApiKeyRow label="Groq API Key" placeholder="gsk_..." value={s.groqKey} onChange={set("groqKey")} />
        <ApiKeyRow label="Google AI API Key" placeholder="AIza..." value={s.googleKey} onChange={set("googleKey")} />
        <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "12px" }}>
          Keys are stored in browser localStorage and sent to the backend at runtime. Never committed to git.
        </p>
      </Section>

      {/* Models */}
      <Section title="Model Selection" icon="🤖">
        <SelectRow label="ALPHA (Proposer) Model" desc="LLM powering the proposer agent" value={s.proposerModel} onChange={set("proposerModel")}
          options={["gpt-4-turbo-preview","gpt-4o","gpt-4o-mini","claude-3-5-sonnet-20241022","claude-3-haiku-20240307","gemini-1.5-pro","llama-3.1-70b-versatile"]} />
        <SelectRow label="NEXUS (Opponent) Model" desc="LLM powering the opponent agent" value={s.opponentModel} onChange={set("opponentModel")}
          options={["claude-3-5-sonnet-20241022","gpt-4-turbo-preview","gpt-4o","gpt-4o-mini","gemini-1.5-pro","llama-3.1-70b-versatile"]} />
        <SelectRow label="Evaluator Model" desc="Scores logic, evidence, persuasion per turn" value={s.evaluatorModel} onChange={set("evaluatorModel")}
          options={["gpt-4o-mini","gpt-4o","claude-3-haiku-20240307","gemini-1.5-flash"]} />
        <SliderRow label="Temperature" desc="Controls response creativity (0=deterministic, 1=creative)" value={s.temperature} min={0} max={1} step={0.05} onChange={set("temperature")} />
        <SliderRow label="Max Tokens per Turn" desc="Token budget per debate argument" value={s.maxTokens} min={128} max={1024} step={64} onChange={set("maxTokens")} color="#10b981" />
      </Section>

      {/* Debate Format */}
      <Section title="Debate Format" icon="📋">
        <SelectRow label="Debate Format" desc="Structural format for the debate" value={s.debateFormat} onChange={set("debateFormat")}
          options={["structured","freeform","socratic","policy","ethical","technical"]} />
        <SliderRow label="Max Turns" desc="Total speaking turns per debate episode" value={s.maxTurns} min={4} max={24} step={2} onChange={set("maxTurns")} color="#f59e0b" />
        <SliderRow label="Memory Window" desc="How many past turns are injected into context" value={s.memoryWindow} min={2} max={12} step={1} onChange={set("memoryWindow")} color="#a855f7" />
        <Toggle label="Self-Play Training" desc="Agents play against themselves to discover emergent strategies" value={s.selfPlay} onChange={set("selfPlay")} />
        <Toggle label="Human Audience Voting" desc="Enable live audience vote panel during debates" value={s.humanVoting} onChange={set("humanVoting")} />
      </Section>

      {/* Safety */}
      <Section title="Safety & Evaluation" icon="🛡">
        <Toggle label="Fallacy Detection" desc="Auto-detect and penalise logical fallacies using NLP classifier" value={s.fallacyDetection} onChange={set("fallacyDetection")} />
        <Toggle label="Fact Checking" desc="Ground claims via Wikipedia / search API (requires Serper key)" value={s.factCheck} onChange={set("factCheck")} />
        <Toggle label="Toxicity Filter" desc="Apply constitutional AI guard-rails to prevent harmful output" value={s.toxicityFilter} onChange={set("toxicityFilter")} />
      </Section>

      {/* Agent Personalities */}
      <Section title="Agent Personalities" icon="🎭">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px" }}>
          <div>
            <p style={{ fontSize: "13px", fontWeight: 700, color: "#818cf8", marginBottom: "12px" }}>ALPHA (Proposer)</p>
            <SliderRow label="Logic Weight" desc="" value={s.alphaLogic} min={0} max={1} step={0.05} onChange={set("alphaLogic")} color="#6366f1" />
            <SliderRow label="Emotion Weight" desc="" value={s.alphaEmotion} min={0} max={1} step={0.05} onChange={set("alphaEmotion")} color="#f43f5e" />
            <SliderRow label="Aggression" desc="" value={s.alphaAggression} min={0} max={1} step={0.05} onChange={set("alphaAggression")} color="#f59e0b" />
            <SliderRow label="Humor" desc="" value={s.alphaHumor} min={0} max={1} step={0.05} onChange={set("alphaHumor")} color="#10b981" />
            <SliderRow label="Confidence" desc="" value={s.alphaConfidence} min={0} max={1} step={0.05} onChange={set("alphaConfidence")} color="#06b6d4" />
          </div>
          <div>
            <p style={{ fontSize: "13px", fontWeight: 700, color: "#fb7185", marginBottom: "12px" }}>NEXUS (Opponent)</p>
            <SliderRow label="Logic Weight" desc="" value={s.nexusLogic} min={0} max={1} step={0.05} onChange={set("nexusLogic")} color="#6366f1" />
            <SliderRow label="Emotion Weight" desc="" value={s.nexusEmotion} min={0} max={1} step={0.05} onChange={set("nexusEmotion")} color="#f43f5e" />
            <SliderRow label="Aggression" desc="" value={s.nexusAggression} min={0} max={1} step={0.05} onChange={set("nexusAggression")} color="#f59e0b" />
            <SliderRow label="Humor" desc="" value={s.nexusHumor} min={0} max={1} step={0.05} onChange={set("nexusHumor")} color="#10b981" />
            <SliderRow label="Confidence" desc="" value={s.nexusConfidence} min={0} max={1} step={0.05} onChange={set("nexusConfidence")} color="#06b6d4" />
          </div>
        </div>
      </Section>
    </div>
  );
}
