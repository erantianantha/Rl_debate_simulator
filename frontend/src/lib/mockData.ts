// Mock data for the AI Debate Simulator
export const TOPICS = [
  "Should AGI development be regulated by governments?",
  "Is universal basic income economically viable?",
  "Will automation cause net job losses by 2035?",
  "Should social media platforms be held liable for user content?",
  "Is open-source AI development more dangerous than proprietary AI?",
];

export const AGENTS = [
  {
    id: "agent_alpha",
    name: "ALPHA",
    role: "proposer",
    model: "GPT-4-Turbo",
    avatar: "Α",
    traits: { logic_weight: 0.85, emotion_weight: 0.15, aggression: 0.4, humor: 0.2, confidence: 0.9 },
    color: "#6366f1",
    glow: "rgba(99,102,241,0.4)",
  },
  {
    id: "agent_nexus",
    name: "NEXUS",
    role: "opponent",
    model: "Claude-3.5-Sonnet",
    avatar: "Ν",
    traits: { logic_weight: 0.6, emotion_weight: 0.4, aggression: 0.7, humor: 0.5, confidence: 0.75 },
    color: "#f43f5e",
    glow: "rgba(244,63,94,0.4)",
  },
];

export type Turn = {
  id: string;
  speaker: "proposer" | "opponent";
  agentName: string;
  content: string;
  actionType: string;
  timestamp: number;
  scores: {
    logic: number;
    emotion: number;
    evidence: number;
    persuasion: number;
  };
  fallacies?: { type: string; confidence: number }[];
};

export const MOCK_TURNS: Turn[] = [
  {
    id: "t1",
    speaker: "proposer",
    agentName: "ALPHA",
    content: "The unchecked development of Artificial General Intelligence poses an existential risk to human society. Without regulatory frameworks comparable to those governing nuclear technology, pharmaceutical trials, and aviation safety, we are essentially conducting humanity's most consequential experiment without a safety protocol. I propose that a global AGI oversight body—akin to the IAEA—is not merely beneficial but absolutely necessary.",
    actionType: "Opening Statement",
    timestamp: 0,
    scores: { logic: 0.88, emotion: 0.42, evidence: 0.71, persuasion: 0.74 },
    fallacies: [],
  },
  {
    id: "t2",
    speaker: "opponent",
    agentName: "NEXUS",
    content: "My opponent invokes the specter of nuclear weapons to justify throttling humanity's most promising technology. This is a classic appeal to fear. Regulatory capture has historically stifled innovation—consider how GDPR compliance costs have locked out smaller European AI startups while entrenching Google and Meta. The cure would be worse than the disease. Open development with community-driven safety standards is both more adaptive and more democratic.",
    actionType: "Attack + Rebuttal",
    timestamp: 1,
    scores: { logic: 0.72, emotion: 0.68, evidence: 0.55, persuasion: 0.65 },
    fallacies: [{ type: "Appeal to Fear", confidence: 0.61 }, { type: "False Analogy", confidence: 0.44 }],
  },
  {
    id: "t3",
    speaker: "proposer",
    agentName: "ALPHA",
    content: "The GDPR comparison is a strawman. I am not advocating for innovation-killing red tape but for safety audits at capability thresholds. The EU AI Act's tiered risk classification demonstrates that nuanced regulation is achievable. Furthermore, a 2024 survey of 2,700 AI researchers found that 58% assigned >10% probability to AI causing human extinction or loss of control. When domain experts themselves express such concern, dismissing oversight as fear-mongering is intellectually dishonest.",
    actionType: "Cite Evidence + Defend",
    timestamp: 2,
    scores: { logic: 0.91, emotion: 0.31, evidence: 0.89, persuasion: 0.82 },
    fallacies: [],
  },
  {
    id: "t4",
    speaker: "opponent",
    agentName: "NEXUS",
    content: "Appealing to a survey of researchers who have a vested interest in regulatory funding is itself a form of motivated reasoning. More critically, who regulates the regulators? Any international body will be politicized—consider the UN's glacial response to climate change or cybersecurity threats. China and Russia will not comply, creating a devastating competitive asymmetry where compliant democracies fall behind. Unilateral regulation is therefore strategically suicidal.",
    actionType: "Attack + Cross-Examine",
    timestamp: 3,
    scores: { logic: 0.69, emotion: 0.74, evidence: 0.48, persuasion: 0.61 },
    fallacies: [{ type: "Slippery Slope", confidence: 0.72 }, { type: "Ad Hominem", confidence: 0.55 }],
  },
  {
    id: "t5",
    speaker: "proposer",
    agentName: "ALPHA",
    content: "The geopolitical argument is the strongest objection, and I acknowledge its weight. However, the Montreal Protocol and the Chemical Weapons Convention demonstrate that international coordination on existential risks is achievable. The alternative—an unregulated race where every nation deploys maximally capable, minimally safe AGI—is not competition, it's mutual assured destruction in slow motion. I maintain that imperfect global coordination is vastly preferable to no coordination.",
    actionType: "Concede + Defend",
    timestamp: 4,
    scores: { logic: 0.86, emotion: 0.55, evidence: 0.78, persuasion: 0.80 },
    fallacies: [],
  },
  {
    id: "t6",
    speaker: "opponent",
    agentName: "NEXUS",
    content: "The Montreal Protocol succeeded because CFCs had clear alternatives. AGI has no substitute—it is the substrate of future economic power. Nations will defect regardless of treaties. I also challenge the framing of 'safety vs. speed.' Anthropic, DeepMind, and OpenAI already invest billions in alignment research voluntarily. Market incentives, reputational risk, and liability law create natural safety pressure. Bureaucratic oversight would simply add friction without adding safety.",
    actionType: "Cite Evidence + Summarize",
    timestamp: 5,
    scores: { logic: 0.78, emotion: 0.6, evidence: 0.65, persuasion: 0.70 },
    fallacies: [{ type: "Hasty Generalization", confidence: 0.48 }],
  },
];

export type AudienceDataPoint = {
  turn: number;
  proposerScore: number;
  opponentScore: number;
  audienceShift: number;
};

export const MOCK_AUDIENCE_DATA: AudienceDataPoint[] = [
  { turn: 0, proposerScore: 50, opponentScore: 50, audienceShift: 0 },
  { turn: 1, proposerScore: 58, opponentScore: 42, audienceShift: 8 },
  { turn: 2, proposerScore: 53, opponentScore: 47, audienceShift: -5 },
  { turn: 3, proposerScore: 63, opponentScore: 37, audienceShift: 10 },
  { turn: 4, proposerScore: 58, opponentScore: 42, audienceShift: -5 },
  { turn: 5, proposerScore: 67, opponentScore: 33, audienceShift: 9 },
  { turn: 6, proposerScore: 60, opponentScore: 40, audienceShift: -7 },
];

export type EmotionDataPoint = {
  turn: number;
  proposerLogic: number;
  proposerEmotion: number;
  opponentLogic: number;
  opponentEmotion: number;
};

export const MOCK_EMOTION_DATA: EmotionDataPoint[] = [
  { turn: 1, proposerLogic: 88, proposerEmotion: 42, opponentLogic: 72, opponentEmotion: 68 },
  { turn: 2, proposerLogic: 91, proposerEmotion: 31, opponentLogic: 69, opponentEmotion: 74 },
  { turn: 3, proposerLogic: 86, proposerEmotion: 55, opponentLogic: 78, opponentEmotion: 60 },
];

export const FALLACY_SUMMARY = [
  { type: "Slippery Slope", agent: "NEXUS", count: 1, confidence: 0.72, color: "#f59e0b" },
  { type: "Appeal to Fear", agent: "NEXUS", count: 1, confidence: 0.61, color: "#ef4444" },
  { type: "Ad Hominem", agent: "NEXUS", count: 1, confidence: 0.55, color: "#f97316" },
  { type: "False Analogy", agent: "NEXUS", count: 1, confidence: 0.44, color: "#8b5cf6" },
  { type: "Hasty Generalization", agent: "NEXUS", count: 1, confidence: 0.48, color: "#06b6d4" },
];
