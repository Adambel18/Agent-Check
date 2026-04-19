import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";
import {
  TransitionSeries,
  linearTiming,
  springTiming,
} from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { loadFont } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily } = loadFont();
const { fontFamily: mono } = loadMono();

// ── AgentCheck brand palette ────────────────────────────────────────────────
const C = {
  bg:        "#0f1729",
  bgAlt:     "#131d33",
  bgCard:    "#182240",
  bgTerm:    "#080f1c",
  primary:   "#3b82f6",
  accent:    "#10b981",
  danger:    "#ef4444",
  warning:   "#f59e0b",
  text:      "#f1f5f9",
  muted:     "rgba(241,245,249,0.55)",
  dim:       "rgba(241,245,249,0.25)",
  border:    "rgba(255,255,255,0.08)",
};

const S = { smooth: { damping: 200 }, snappy: { damping: 20, stiffness: 200 } };

// ── Shared helpers ───────────────────────────────────────────────────────────

function FadeIn({
  children,
  delay = 0,
  yFrom = 24,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  yFrom?: number;
  style?: React.CSSProperties;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: S.smooth });
  return (
    <div
      style={{
        opacity: interpolate(p, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(p, [0, 1], [yFrom, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── SCENE 1: Metric Hook ─────────────────────────────────────────────────────

export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const numScale = spring({ frame, fps, config: { damping: 15, stiffness: 80, mass: 2 } });
  const subtitleP = spring({ frame: frame - 18, fps, config: S.smooth });

  const glowPulse = Math.sin(frame * 0.018) * 0.5 + 0.5;
  const glowOpacity = interpolate(glowPulse, [0, 1], [0.04, 0.1]);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, justifyContent: "center", alignItems: "center" }}>
      {/* Ambient glow */}
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse at 50% 60%, rgba(59,130,246,${glowOpacity}) 0%, transparent 65%)`,
      }} />

      <div style={{
        fontSize: 160, fontWeight: 900, color: C.primary,
        fontFamily, letterSpacing: -6, lineHeight: 1,
        transform: `scale(${numScale})`,
      }}>
        23,514
      </div>

      <div style={{
        fontSize: 38, color: C.muted, fontFamily, marginTop: 20,
        opacity: interpolate(subtitleP, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(subtitleP, [0, 1], [20, 0])}px)`,
      }}>
        AI agent wallets on Solana. Zero trust data.
      </div>
    </AbsoluteFill>
  );
};

// ── SCENE 2: Problem ─────────────────────────────────────────────────────────

const PROBLEM_LINES = [
  { text: "AI agents handle real money.", color: C.text },
  { text: "Nobody knows if they can be trusted.", color: C.text },
  { text: "Until now.", color: C.primary },
];

export const SceneProblem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(180deg, rgba(239,68,68,0.05) 0%, ${C.bg} 100%)`,
      justifyContent: "center",
      padding: "0 120px",
    }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {PROBLEM_LINES.map((line, i) => {
          const p = spring({ frame: frame - i * 14, fps, config: S.smooth });
          return (
            <div key={i} style={{ overflow: "hidden" }}>
              <div style={{
                fontSize: i === 2 ? 68 : 60,
                fontWeight: i === 2 ? 900 : 700,
                color: line.color,
                fontFamily,
                lineHeight: 1.25,
                transform: `translateY(${(1 - p) * 80}%)`,
                opacity: p,
              }}>
                {line.text}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── SCENE 3: Solution Intro ───────────────────────────────────────────────────

const STEPS = [
  { num: "01", title: "Analyze", desc: "Helius fetches full wallet tx history" },
  { num: "02", title: "Score", desc: "Groq AI evaluates 5+ behavioral signals" },
  { num: "03", title: "Verify", desc: "Trust score written on-chain via SPL Memo" },
];

export const SceneSolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgAlt, padding: "60px 100px", justifyContent: "center" }}>
      <FadeIn delay={0}>
        <div style={{
          fontSize: 14, fontWeight: 700, color: C.primary, fontFamily,
          letterSpacing: 4, textTransform: "uppercase", marginBottom: 20,
        }}>
          Introducing
        </div>
      </FadeIn>

      <FadeIn delay={6}>
        <div style={{
          fontSize: 80, fontWeight: 900, color: C.text, fontFamily,
          letterSpacing: -3, lineHeight: 1, marginBottom: 60,
        }}>
          AgentCheck
        </div>
      </FadeIn>

      <div style={{ display: "flex", gap: 40 }}>
        {STEPS.map((step, i) => {
          const p = spring({ frame: frame - 20 - i * 12, fps, config: S.smooth });
          return (
            <div key={i} style={{
              flex: 1,
              backgroundColor: C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 16,
              padding: "32px 28px",
              opacity: p,
              transform: `translateY(${(1 - p) * 30}px)`,
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.primary, fontFamily, letterSpacing: 3, marginBottom: 12 }}>
                {step.num}
              </div>
              <div style={{ fontSize: 32, fontWeight: 700, color: C.text, fontFamily, marginBottom: 10 }}>
                {step.title}
              </div>
              <div style={{ fontSize: 20, color: C.muted, fontFamily, lineHeight: 1.5 }}>
                {step.desc}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── SCENE 4: Terminal Demo ────────────────────────────────────────────────────

type TLine = { text: string; type: "cmd" | "out" | "ok" | "info"; delay: number };

const TERMINAL_LINES: TLine[] = [
  { text: "$ npx tsx src/agentcheck.ts Dn4noZ5jgGfkntzcQSUoEnZYBpkfMVuNem9dVP8SzD9", type: "cmd", delay: 0 },
  { text: "", type: "out", delay: 35 },
  { text: "  ╔══════════════════════════════════════════════════════╗", type: "out", delay: 38 },
  { text: "  ║         AgentCheck — Solana Agent Reputation         ║", type: "info", delay: 42 },
  { text: "  ╚══════════════════════════════════════════════════════╝", type: "out", delay: 46 },
  { text: "", type: "out", delay: 55 },
  { text: "  Fetching up to 100 transactions via Helius...", type: "out", delay: 60 },
  { text: "", type: "out", delay: 90 },
  { text: "  ✓ 100 transactions retrieved", type: "ok", delay: 95 },
  { text: "    Timespan : 47.0 days    Tx/day : 2.13    Failure rate: 1.2%", type: "out", delay: 120 },
  { text: "", type: "out", delay: 145 },
  { text: "  Scoring with Groq AI...", type: "out", delay: 150 },
  { text: "  ✓ Scoring complete", type: "ok", delay: 185 },
  { text: "", type: "out", delay: 210 },
  { text: "  ┌──────────────────────────────────────────────────────┐", type: "out", delay: 215 },
  { text: "  │  TRUST SCORE   82/100   ████████░░                   │", type: "ok", delay: 225 },
  { text: "  │  RISK LEVEL    LOW   ✅                              │", type: "ok", delay: 240 },
  { text: "  └──────────────────────────────────────────────────────┘", type: "out", delay: 255 },
  { text: "", type: "out", delay: 270 },
  { text: "  FINANCIAL PROFILE", type: "info", delay: 275 },
  { text: "  Current balance       :    12.4200 SOL", type: "out", delay: 295 },
  { text: "  Total SOL volume      :  934.2817 SOL", type: "out", delay: 315 },
  { text: "  Largest single tx     :  250.0000 SOL", type: "out", delay: 335 },
  { text: "  Unique counterparties :            47", type: "out", delay: 355 },
  { text: "", type: "out", delay: 375 },
  { text: "  SIGNALS", type: "info", delay: 380 },
  { text: "  ✅  Consistent interaction with trusted protocols (Jupiter, Orca)", type: "ok", delay: 395 },
  { text: "  ✅  Failure rate 1.2% — well below 5% threshold", type: "ok", delay: 420 },
  { text: "  •   Stable tx velocity (2.13/day) across 47 days", type: "out", delay: 445 },
  { text: "  🔴  No on-chain identity registration found", type: "out", delay: 465 },
  { text: "", type: "out", delay: 490 },
  { text: "  Writing score to Solana devnet...", type: "out", delay: 495 },
  { text: "  ✓ Score recorded on-chain", type: "ok", delay: 530 },
  { text: "    Signature : 4xK9mRpqUzJfbCvN2wHtYsR7mXeLkQdP...", type: "ok", delay: 555 },
  { text: "    Explorer  : explorer.solana.com/tx/4xK9mR…?cluster=devnet", type: "info", delay: 575 },
];

const TYPE_SPEED = 1.2; // frames per character

export const SceneTerminal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterP = spring({ frame, fps, config: S.smooth });

  const colorMap: Record<TLine["type"], string> = {
    cmd:  C.text,
    out:  "rgba(100,116,139,0.9)",
    ok:   C.accent,
    info: "rgba(148,163,184,0.85)",
  };

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, padding: "48px 80px", justifyContent: "center" }}>
      <div style={{
        backgroundColor: C.bgTerm,
        border: `1px solid rgba(59,130,246,0.15)`,
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
        opacity: enterP,
        transform: `scale(${0.97 + enterP * 0.03})`,
      }}>
        {/* Title bar */}
        <div style={{
          padding: "10px 18px",
          backgroundColor: "rgba(255,255,255,0.04)",
          display: "flex", alignItems: "center", gap: 8,
          borderBottom: `1px solid ${C.border}`,
        }}>
          {["#ff5f56", "#ffbd2e", "#27c93f"].map(col => (
            <div key={col} style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: col }} />
          ))}
          <span style={{ color: C.dim, fontSize: 12, fontFamily: mono, marginLeft: 10 }}>
            agentcheck — bash
          </span>
        </div>

        {/* Terminal lines */}
        <div style={{ padding: "24px 28px", fontFamily: mono, fontSize: 15, lineHeight: 1.7 }}>
          {TERMINAL_LINES.map((line, i) => {
            const adj = frame - line.delay;
            if (adj < 0) return null;

            if (line.text === "") {
              return <div key={i} style={{ height: "1em" }} />;
            }

            const chars = Math.min(Math.floor(adj / TYPE_SPEED), line.text.length);
            const done = chars >= line.text.length;
            const cursor = !done && adj % 30 < 20;

            return (
              <div key={i} style={{ color: colorMap[line.type], whiteSpace: "pre" }}>
                {line.text.slice(0, chars)}
                {cursor && <span style={{ opacity: 0.6 }}>█</span>}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── SCENE 5: Metric Cards ─────────────────────────────────────────────────────

const METRICS = [
  { value: "<5s",    label: "End-to-end scoring" },
  { value: "5+",     label: "Behavioral signals" },
  { value: "100",    label: "Transactions analyzed" },
  { value: "Live ✓", label: "Scores on devnet" },
];

export const SceneMetrics: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgAlt, justifyContent: "center", alignItems: "center", padding: "0 80px" }}>
      <FadeIn delay={0} style={{ marginBottom: 48, textAlign: "center" as const }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: C.primary, fontFamily, letterSpacing: 4, textTransform: "uppercase" as const }}>
          What's built
        </div>
        <div style={{ fontSize: 52, fontWeight: 800, color: C.text, fontFamily, marginTop: 12 }}>
          Full pipeline. Working. On-chain.
        </div>
      </FadeIn>

      <div style={{ display: "flex", gap: 32, width: "100%" }}>
        {METRICS.map((m, i) => {
          const p = spring({ frame: frame - 20 - i * 10, fps, config: S.smooth });
          return (
            <div key={i} style={{
              flex: 1,
              backgroundColor: C.bgCard,
              border: `1px solid ${C.border}`,
              borderRadius: 16,
              padding: "32px 24px",
              textAlign: "center" as const,
              opacity: p,
              transform: `translateY(${(1 - p) * 28}px)`,
            }}>
              <div style={{
                fontSize: m.value.length > 4 ? 44 : 64,
                fontWeight: 900,
                color: C.accent,
                fontFamily,
                letterSpacing: -2,
              }}>
                {m.value}
              </div>
              <div style={{ fontSize: 17, color: C.muted, fontFamily, marginTop: 10 }}>
                {m.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── SCENE 6: Hackathon CTA ────────────────────────────────────────────────────

export const SceneCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const nameScale = spring({ frame, fps, config: { damping: 15, stiffness: 80, mass: 2 } });
  const badgeP = spring({ frame: frame - 18, fps, config: S.smooth });
  const linksP = spring({ frame: frame - 35, fps, config: S.smooth });

  const glowPulse = Math.sin(frame * 0.02) * 0.5 + 0.5;
  const glow = interpolate(glowPulse, [0, 1], [0.05, 0.12]);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, justifyContent: "center", alignItems: "center" }}>
      {/* Glow */}
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse at 50% 50%, rgba(16,185,129,${glow}) 0%, transparent 60%)`,
      }} />

      {/* Project name */}
      <div style={{
        fontSize: 104, fontWeight: 900, fontFamily,
        background: `linear-gradient(135deg, ${C.primary}, ${C.accent})`,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
        letterSpacing: -4,
        transform: `scale(${nameScale})`,
      }}>
        AgentCheck
      </div>

      {/* Tagline */}
      <div style={{
        fontSize: 28, color: C.muted, fontFamily, marginTop: 16,
        opacity: interpolate(badgeP, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(badgeP, [0, 1], [15, 0])}px)`,
      }}>
        Trust, verified on-chain.
      </div>

      {/* Badge */}
      <div style={{
        marginTop: 36,
        padding: "8px 28px",
        borderRadius: 100,
        border: `1px solid rgba(255,255,255,0.12)`,
        fontSize: 18, color: C.dim, fontFamily,
        opacity: interpolate(badgeP, [0, 1], [0, 1]),
      }}>
        Built at Frontier Ideathon · April 2026
      </div>

      {/* Links */}
      <div style={{
        marginTop: 40, display: "flex", flexDirection: "column",
        alignItems: "center", gap: 10,
        opacity: interpolate(linksP, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(linksP, [0, 1], [20, 0])}px)`,
      }}>
        <div style={{ fontSize: 22, color: C.primary, fontFamily }}>
          github.com/Adam_bel18
        </div>
        <div style={{ fontSize: 20, color: C.muted, fontFamily }}>
          by Adam Belkhayatte
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Main Composition ──────────────────────────────────────────────────────────

export const AgentCheckVideo: React.FC = () => (
  <TransitionSeries>
    {/* Scene 1: Hook — 3s */}
    <TransitionSeries.Sequence durationInFrames={90}>
      <SceneHook />
    </TransitionSeries.Sequence>

    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({ durationInFrames: 18 })}
    />

    {/* Scene 2: Problem — 6s */}
    <TransitionSeries.Sequence durationInFrames={180}>
      <SceneProblem />
    </TransitionSeries.Sequence>

    <TransitionSeries.Transition
      presentation={slide({ direction: "from-right" })}
      timing={springTiming({ config: { damping: 200 }, durationInFrames: 24 })}
    />

    {/* Scene 3: Solution intro — 7s */}
    <TransitionSeries.Sequence durationInFrames={210}>
      <SceneSolution />
    </TransitionSeries.Sequence>

    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({ durationInFrames: 18 })}
    />

    {/* Scene 4: Terminal demo — 24s */}
    <TransitionSeries.Sequence durationInFrames={720}>
      <SceneTerminal />
    </TransitionSeries.Sequence>

    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({ durationInFrames: 18 })}
    />

    {/* Scene 5: Metrics — 7s */}
    <TransitionSeries.Sequence durationInFrames={210}>
      <SceneMetrics />
    </TransitionSeries.Sequence>

    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({ durationInFrames: 18 })}
    />

    {/* Scene 6: Hackathon CTA — 8s */}
    <TransitionSeries.Sequence durationInFrames={240}>
      <SceneCTA />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
