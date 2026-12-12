import { C, FONT, MONO } from "../theme";
import { LogoMark, Wordmark } from "./Logo";

/** World size of the UI replica (px). */
export const UI_W = 1600;
export const UI_H = 1000;

/** Layout anchors used by the camera and the cursor. */
export const UI = {
  input: { x: 300, y: 170, w: 940, h: 80 },
  button: { x: 1108, y: 186, w: 116, h: 48 },
  pipeline: { x: 300, y: 286, w: 940, h: 360 },
  stepY: [392, 458, 524, 590],
  timer: { x: 1200, y: 330 },
};
export const BUTTON_CENTER: [number, number] = [UI.button.x + UI.button.w / 2, UI.button.y + UI.button.h / 2];

const STEPS = ["Trend analysiert", "Mechanik erkannt", "Skripte generiert", "In Roblox veröffentlicht"];
const TRENDS = [
  { tag: "Dropper-Tycoon", v: [3, 4, 4, 5, 7, 8, 11, 14] },
  { tag: "Merge-Simulator", v: [6, 6, 7, 7, 8, 10, 11, 12] },
  { tag: "Zeitdruck-Obby", v: [2, 3, 3, 4, 6, 9, 12, 15] },
  { tag: "Wave-TD", v: [8, 9, 9, 10, 10, 11, 12, 12] },
  { tag: "Mining-Simulator", v: [4, 4, 5, 6, 6, 8, 9, 11] },
];

function spark(values: number[], w: number, h: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (values.length - 1)) * w).toFixed(1)},${(h - ((v - min) / (max - min || 1)) * h).toFixed(1)}`)
    .join(" ");
}

const panel: React.CSSProperties = {
  position: "absolute",
  background: "linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.015))",
  border: `1px solid ${C.line}`,
  borderRadius: 18,
};

export interface UiReplicaProps {
  typed: string;
  caretVisible: boolean;
  /** 0..1 press amount for the button */
  buttonPress: number;
  /** 0..1 the enter pulse ring */
  pulse: number;
  submitted: boolean;
  stepsDone: number;
  /** pop 0..1 per step check (spring progress) */
  stepPop: number[];
  running: boolean;
  /** frame used for the spinner rotation */
  frame: number;
  timerText: string;
  pipelineOpacity: number;
}

/** Faithful recreation of the Trendforge "Generieren" screen. */
export function UiReplica(p: UiReplicaProps) {
  return (
    <div style={{ position: "absolute", inset: 0, width: UI_W, height: UI_H, background: C.bg, fontFamily: FONT, color: C.fg, overflow: "hidden", borderRadius: 22, border: `1px solid ${C.lineStrong}` }}>
      {/* background dots + glow */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)", backgroundSize: "22px 22px", opacity: 0.6 }} />
      <div style={{ position: "absolute", right: -200, top: -260, width: 900, height: 600, borderRadius: "50%", background: "rgba(166,255,77,0.07)", filter: "blur(120px)" }} />

      {/* Sidebar */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 230, borderRight: `1px solid ${C.line}`, background: "rgba(11,13,16,0.6)", padding: "24px 14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 10px" }}>
          <LogoMark size={28} />
          <Wordmark size={18} />
        </div>
        <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 4 }}>
          {["Trends", "Generieren", "Meine Spiele", "Abo"].map((l) => (
            <div
              key={l}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                fontSize: 15,
                color: l === "Generieren" ? C.fg : C.muted,
                background: l === "Generieren" ? "rgba(255,255,255,0.06)" : "transparent",
                border: l === "Generieren" ? `1px solid ${C.line}` : "1px solid transparent",
              }}
            >
              {l}
            </div>
          ))}
        </div>
      </div>

      {/* Header */}
      <div style={{ position: "absolute", left: 230, right: 0, top: 0, height: 64, borderBottom: `1px solid ${C.line}` }}>
        <div style={{ position: "absolute", right: 28, top: 14, width: 36, height: 36, borderRadius: 18, background: `linear-gradient(135deg, ${C.accent}, ${C.accent2})` }} />
      </div>

      <div style={{ position: "absolute", left: 300, top: 96, fontSize: 34, fontWeight: 600, letterSpacing: "-0.04em" }}>Generieren</div>

      {/* Prompt input */}
      <div
        style={{
          ...panel,
          left: UI.input.x,
          top: UI.input.y,
          width: UI.input.w,
          height: UI.input.h,
          background: "#0b0e11",
          border: `1px solid ${p.submitted ? "rgba(166,255,77,0.45)" : C.lineStrong}`,
          display: "flex",
          alignItems: "center",
          padding: "0 28px",
          gap: 16,
          boxShadow: p.submitted ? "0 0 60px -10px rgba(166,255,77,0.35)" : "none",
        }}
      >
        <svg viewBox="0 0 20 20" width={20} height={20} fill={C.accent}>
          <path d="M10 1.5c.7 4 1.9 5.2 6 6-4.1.8-5.3 2-6 6-.7-4-1.9-5.2-6-6 4.1-.8 5.3-2 6-6Z" />
        </svg>
        <div style={{ fontSize: 24, letterSpacing: "-0.01em", whiteSpace: "nowrap", flex: 1, overflow: "hidden" }}>
          {p.typed.length === 0 ? <span style={{ color: C.subtle }}>Beschreibe dein Spiel …</span> : p.typed}
          {p.caretVisible && (
            <span style={{ display: "inline-block", width: 2.5, height: 28, background: C.accent, marginLeft: 2, transform: "translateY(5px)" }} />
          )}
        </div>
        {p.pulse > 0 && p.pulse < 1 && (
          <div
            style={{
              position: "absolute",
              inset: -2,
              borderRadius: 19,
              border: `2px solid ${C.accent}`,
              opacity: 1 - p.pulse,
              transform: `scale(${1 + p.pulse * 0.05}, ${1 + p.pulse * 0.25})`,
            }}
          />
        )}
      </div>
      {/* Button (absolute so the cursor can target it) */}
      <div
        style={{
          position: "absolute",
          left: UI.button.x,
          top: UI.button.y,
          width: UI.button.w,
          height: UI.button.h,
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          fontSize: 18,
          fontWeight: 500,
          transform: `scale(${1 - 0.08 * p.buttonPress})`,
          background: p.submitted ? C.accent : "rgba(255,255,255,0.05)",
          color: p.submitted ? "#0a0f04" : C.muted,
          border: `1px solid ${p.submitted ? "rgba(166,255,77,0.4)" : C.lineStrong}`,
        }}
      >
        Bauen <span>↵</span>
      </div>

      {/* Pipeline */}
      <div style={{ ...panel, left: UI.pipeline.x, top: UI.pipeline.y, width: UI.pipeline.w, height: UI.pipeline.h, opacity: p.pipelineOpacity, padding: "30px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 14, letterSpacing: "0.16em", textTransform: "uppercase", color: C.muted }}>Pipeline</span>
          <span style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: MONO, fontSize: 26, fontVariantNumeric: "tabular-nums" }}>
            <span style={{ width: 9, height: 9, borderRadius: 5, background: C.accent }} />
            {p.timerText}
          </span>
        </div>
        {STEPS.map((label, i) => {
          const done = i < p.stepsDone;
          const active = p.running && i === p.stepsDone;
          const pop = p.stepPop[i] ?? 0;
          return (
            <div
              key={label}
              style={{
                position: "absolute",
                left: 36,
                right: 36,
                top: UI.stepY[i] - UI.pipeline.y - 24,
                height: 48,
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: done || active ? 1 : 0.35,
              }}
            >
              <div style={{ position: "relative", width: 34, height: 34 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 17, border: `1.5px solid ${done ? "rgba(166,255,77,0.55)" : C.lineStrong}`, background: done ? "rgba(166,255,77,0.15)" : "transparent" }} />
                {done && (
                  <svg viewBox="0 0 16 16" width={18} height={18} style={{ position: "absolute", left: 8, top: 8, transform: `scale(${0.3 + 0.7 * pop})`, opacity: pop }}>
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke={C.accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {active && (
                  <div
                    style={{
                      position: "absolute",
                      left: 8,
                      top: 8,
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      border: "2.5px solid rgba(166,255,77,0.25)",
                      borderTopColor: C.accent,
                      transform: `rotate(${p.frame * 14}deg)`,
                    }}
                  />
                )}
              </div>
              <span style={{ fontSize: 24, letterSpacing: "-0.01em", color: done ? C.fg : C.muted }}>{label}</span>
              <span style={{ marginLeft: "auto", fontSize: 16, color: done ? C.accent : C.subtle }}>{done ? "fertig" : active ? "läuft …" : ""}</span>
            </div>
          );
        })}
      </div>

      {/* Right column: risers */}
      <div style={{ ...panel, left: 1280, top: 170, width: 280, height: 476, padding: 22 }}>
        <div style={{ fontSize: 14, color: C.muted, letterSpacing: "0.12em", textTransform: "uppercase" }}>Aufsteiger</div>
        {TRENDS.map((t, i) => (
          <div key={t.tag} style={{ marginTop: i === 0 ? 20 : 14, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: `1px solid ${C.line}`, background: "rgba(0,0,0,0.25)" }}>
            <span style={{ fontSize: 15 }}>{t.tag}</span>
            <svg width={64} height={24} style={{ overflow: "visible" }}>
              <path d={spark(t.v, 64, 24)} fill="none" stroke={C.accent} strokeWidth={1.8} strokeLinecap="round" />
            </svg>
          </div>
        ))}
      </div>

      {/* Bottom: games */}
      {["Weltraum-Station", "Unterwasser-Labor", "Wüsten-Ruinen"].map((g, i) => (
        <div key={g} style={{ ...panel, left: 300 + i * 427, top: 690, width: 405, height: 250, padding: 22 }}>
          <div style={{ fontSize: 17, fontWeight: 600 }}>{g}</div>
          <svg width={360} height={140} style={{ marginTop: 30, overflow: "visible" }}>
            <path
              d={spark(i === 0 ? [2, 3, 3, 5, 6, 8, 9, 12] : i === 1 ? [6, 7, 6, 8, 7, 7, 8, 7] : [9, 8, 6, 5, 4, 3, 2, 1], 360, 120)}
              fill="none"
              stroke={i === 2 ? C.danger : C.accent}
              strokeWidth={2.2}
            />
          </svg>
        </div>
      ))}
    </div>
  );
}
