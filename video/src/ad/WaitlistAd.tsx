/**
 * TikTok waitlist ad (1080×1920, 60 fps, ~55 s). Every scene is cut to the
 * voiceover's sentence timings (words.ts); captions pop word by word.
 * Visuals are illustrations (blocks, figures, example charts), never fake
 * gameplay or real game data.
 */
import { Audio } from "@remotion/media";
import type React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { C } from "../theme";
import { Caption } from "./Caption";
import {
  AD_FPS,
  ArrowUp,
  Backdrop,
  BODY,
  Brick,
  Check,
  Chip,
  DISPLAY,
  ez,
  ezInOut,
  facesFrom,
  Figure,
  GameButton,
  Heart,
  IsoBox,
  IsoStuds,
  lerp,
  MONO_FONT,
  Panel,
  shake,
  sp,
  TONES,
  type Faces,
} from "./kit";

/** Length of the hook line (s); the main voiceover and all scenes after it start here. */
export const HOOK_LEN = 5.45;
export const AD_DURATION = Math.ceil((49.8 + HOOK_LEN) * AD_FPS);

export type WaitlistAdProps = {
  /** Waitlist URL shown under the CTA. Empty = only "Link in bio". */
  url: string;
};

/** Deterministic pseudo-random in [0,1). */
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const abs = (x: number, y: number, extra?: React.CSSProperties): React.CSSProperties => ({ position: "absolute", left: x, top: y, ...extra });

/** Scene with a punchy cut-in (scale down + fade) and a quick cut-out. */
function Scene({ t, a, b, children, shakeAt = [] }: { t: number; a: number; b: number; children: React.ReactNode; shakeAt?: Array<[number, number]> }) {
  if (t < a || t >= b) return null;
  const pin = sp(t, a, { damping: 22, stiffness: 240 });
  const out = ez(t, b - 0.1, b);
  const scale = lerp(1.12, 1, pin) * lerp(1, 0.94, out);
  let dx = 0;
  let dy = 0;
  for (const [at, amp] of shakeAt) {
    const [x, y] = shake(t, at, amp);
    dx += x;
    dy += y;
  }
  return (
    <AbsoluteFill style={{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: Math.min(1, pin * 1.6) * (1 - out) }}>
      {children}
    </AbsoluteFill>
  );
}

/** Step header: small numbered brick + title. */
function StepHeader({ t, at, n, title }: { t: number; at: number; n: number; title: string }) {
  const p = sp(t, at, { damping: 14 });
  return (
    <div style={abs(100, 250, { display: "flex", alignItems: "center", gap: 34, opacity: Math.min(1, p * 2), transform: `translate3d(${lerp(-60, 0, p)}px, 0, 0)` })}>
      <Brick w={112} h={96} studs={2} radius={14} style={{ fontSize: 0 }}>
        <span style={{ fontSize: 66 }}>{n}</span>
      </Brick>
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 66, letterSpacing: "-0.03em", color: C.fg }}>{title}</div>
    </div>
  );
}

/* ================================================================ hook */

/** One word that pops in at its spoken time. */
function PopWord({ t, at, children, style }: { t: number; at: number; children: React.ReactNode; style?: React.CSSProperties }) {
  if (t < at) return <span style={{ ...style, opacity: 0 }}>{children}</span>;
  const p = sp(t, at, { damping: 13, stiffness: 320 });
  return <span style={{ display: "inline-block", ...style, transform: `scale(${lerp(1.7, 1, p)})`, opacity: Math.min(1, p * 2.5) }}>{children}</span>;
}

/** 0–5.45 (hook voiceover) "You want to make money with Roblox… but nobody plays your games? Here's why." */
function SceneHook({ t }: { t: number }) {
  const BUT = 2.4;
  // Part 1 (0–2.4): the line itself, word by word. Part 2: the dream ends, the empty game appears.
  const textOut = ez(t, 2.16, 2.36, (x) => x * x);
  const money = sp(t, 0.8, { damping: 11, stiffness: 260 });
  const brick = sp(t, 1.36, { damping: 12, stiffness: 300 });
  const [mx, my] = shake(t, 0.8, 14);
  const [bx, by] = shake(t, 1.36, 10);
  const enter = sp(t, 2.34, { damping: 16, stiffness: 240 });
  const sad = ez(t, BUT, BUT + 0.35);
  const zero = sp(t, 2.72, { damping: 15, stiffness: 320 });
  const out = ez(t, 4.72, 5.45, (x) => x * x * x);
  const [sx, sy] = shake(t, 2.72, 16);
  const S = 58;
  const plate: Array<{ x: number; y: number; z: number; h: number; c: string }> = [];
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) plate.push({ x, y, z: 0, h: 0.3, c: (x + y) % 2 ? "#2a3038" : "#232830" });
  plate.push({ x: 1, y: 1, z: 0.3, h: 1, c: "#eceef1" }, { x: 1, y: 1, z: 1.3, h: 1, c: "#eceef1" }, { x: 1, y: 1, z: 2.3, h: 1, c: "#ffc24d" });
  plate.push({ x: 2, y: 3, z: 0.3, h: 1, c: "#a6ff4d" }, { x: 3, y: 3, z: 0.3, h: 1, c: "#a6ff4d" }, { x: 3, y: 1, z: 0.3, h: 1, c: "#5a4632" }, { x: 3, y: 1, z: 1.3, h: 1, c: "#a6ff4d" });
  plate.sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  const dots = Math.floor(t * 4) % 3;
  const lead: React.CSSProperties = { fontFamily: DISPLAY, fontWeight: 900, fontSize: 104, letterSpacing: "-0.03em", color: C.fg, margin: "0 0.13em" };
  return (
    <AbsoluteFill>
      {/* Part 1: "You want to make MONEY with [Roblox]" */}
      {t < 2.36 && (
        <AbsoluteFill style={{ transform: `translate3d(0, ${-260 * textOut}px, 0) scale(${lerp(1, 0.7, textOut)})`, transformOrigin: "540px 910px", opacity: 1 - textOut }}>
          <div style={abs(0, 520, { width: 1080, display: "flex", justifyContent: "center" })}>
            <PopWord t={t} at={0.16} style={lead}>You</PopWord>
            <PopWord t={t} at={0.32} style={lead}>want</PopWord>
            <PopWord t={t} at={0.44} style={lead}>to</PopWord>
            <PopWord t={t} at={0.56} style={lead}>make</PopWord>
          </div>
          {/* Lime bricks burst out behind "money" */}
          {t >= 0.8 &&
            Array.from({ length: 16 }, (_, i) => {
              const p = ez(t, 0.8 + i * 0.02, 1.9 + i * 0.03, (x) => 1 - Math.pow(1 - x, 2));
              const ang = (i / 16) * Math.PI * 2 + rand(i + 5) * 0.4;
              const v = 520 + rand(i + 3) * 380;
              const x = 504 + Math.cos(ang) * v * p;
              const y = 790 + Math.sin(ang) * v * p * 0.8 + 500 * p * p;
              return (
                <div key={i} style={abs(x, y, { opacity: 1 - p, transform: `rotate(${p * 420 * (rand(i) - 0.5)}deg) scale(${lerp(0.6, 1.1, rand(i + 9))})` })}>
                  <Brick w={72} h={40} studs={2} radius={6} edge={6} tone={i % 4 === 0 ? "white" : "lime"} />
                </div>
              );
            })}
          {t >= 0.8 && (
            <div
              style={abs(0, 650, {
                width: 1080,
                textAlign: "center",
                fontFamily: DISPLAY,
                fontWeight: 900,
                fontSize: 250,
                lineHeight: 1,
                letterSpacing: "-0.04em",
                color: C.accent,
                textShadow: `0 0.04em 0 ${TONES.lime.edge}, 0 0.08em 0 #1d4a06`,
                transform: `translate3d(${mx}px, ${my}px, 0) scale(${lerp(2.2, 1, money)}) rotate(${lerp(-10, -3, money)}deg)`,
                opacity: Math.min(1, money * 3),
              })}
            >
              money
            </div>
          )}
          <div style={abs(0, 970, { width: 1080, display: "flex", justifyContent: "center" })}>
            <PopWord t={t} at={1.12} style={{ ...lead, fontSize: 76, color: C.muted }}>with</PopWord>
          </div>
          {/* "Roblox" as a heavy toy brick that drops in (plain word, not the logo) */}
          {t >= 1.26 && (
            <div style={abs(200, 1130, { transform: `translate3d(${bx}px, ${lerp(-520, 0, brick) + by}px, 0) rotate(${lerp(6, 0, brick)}deg)`, opacity: Math.min(1, brick * 4) })}>
              <Brick w={680} h={220} tone="white" studs={5} radius={22} edge={22}>
                <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 168, letterSpacing: "-0.04em", lineHeight: 1, color: "#0b0d10" }}>Roblox</span>
              </Brick>
            </div>
          )}
        </AbsoluteFill>
      )}
      {/* Part 2: "…but nobody plays your games?" */}
      {t >= 2.34 && (
        <AbsoluteFill style={{ transform: `scale(${lerp(1, 2.6, out)})`, transformOrigin: "540px 760px", opacity: 1 - ez(t, 5.1, 5.45) }}>
          <div style={abs(140, 280, { width: 800, transform: `translate3d(${sx}px, ${sy}px, 0) scale(${lerp(1.25, 1, enter)})`, opacity: Math.min(1, enter * 2.5) })}>
            <Panel style={{ padding: 30 }}>
              <div style={{ height: 380, borderRadius: 18, background: "#0b0d10", border: "2px solid rgba(255,255,255,0.06)", overflow: "hidden", filter: `grayscale(${sad}) brightness(${lerp(1, 0.6, sad)})` }}>
                <svg width={736} height={380} viewBox="-368 -262 736 380">
                  {plate.map((b, i) => {
                    const f = facesFrom(b.c);
                    return (
                      <g key={i}>
                        <IsoBox x={b.x - 2} y={b.y - 2} z={b.z} w={1} d={1} h={b.h} s={S} faces={f} />
                        <IsoStuds x={b.x - 2} y={b.y - 2} z={b.z + b.h} s={S} faces={f} />
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "26px 6px 24px" }}>
                <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, letterSpacing: "-0.03em", color: C.fg }}>My game</div>
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 38, color: C.muted }}>Playing</span>
                  {t < 2.72 ? (
                    <div style={{ display: "flex", gap: 10, width: 90 }}>
                      {[0, 1, 2].map((k) => (
                        <div key={k} style={{ width: 18, height: 18, borderRadius: 4, background: k === dots ? C.fg : "#3a414c" }} />
                      ))}
                    </div>
                  ) : (
                    <div style={{ width: 90, fontFamily: DISPLAY, fontWeight: 900, fontSize: 128, lineHeight: 1, color: C.danger, textShadow: "0 0.05em 0 #c22a3b, 0 0.1em 0 #6d1220", transform: `scale(${lerp(2.4, 1, zero)})` }}>0</div>
                  )}
                </div>
              </div>
              <GameButton label="Published" tone="slate" w={740} h={130} fontSize={60} />
            </Panel>
          </div>
          {/* Nobody: a lone grey block rolls past */}
          {t >= 2.9 && (
            <div style={abs(lerp(1120, -140, ez(t, 2.9, 4.4, (x) => x)), 1150 - Math.abs(Math.sin((t - 2.9) * 7)) * 30, { transform: `rotate(${-(t - 2.9) * 420}deg)` })}>
              <div style={{ width: 70, height: 70, borderRadius: 10, background: "linear-gradient(180deg, #6b7380, #4a5059)", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.25)" }} />
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}

/* ================================================================ scenes */

/** 0–3.0 "Roblox games are making millions right now." */
function SceneMillions({ t }: { t: number }) {
  const heights = [2, 3, 5, 7, 10];
  const base = 1090;
  const row = 54;
  const push = lerp(1, 1.06, ez(t, 0, 3));
  const lineP = ez(t, 1.15, 1.75);
  const tops = heights.map((h, c) => [540 + (c - 2) * 170, base - h * row - 20] as const);
  const path = tops.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const arrowP = sp(t, 1.52, { damping: 11, stiffness: 220 });
  return (
    <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "540px 900px" }}>
      {heights.flatMap((h, c) =>
        Array.from({ length: h }, (_, k) => {
          const land = -0.12 + c * 0.1 + k * 0.085;
          const p = sp(t, land - 0.16, { damping: 14, stiffness: 340 });
          if (t < land - 0.16 && land > 0.04) return null;
          const top = k === h - 1 && c === heights.length - 1;
          return (
            <Brick
              key={`${c}-${k}`}
              w={128}
              h={44}
              studs={2}
              radius={8}
              edge={6}
              tone={top ? "white" : "lime"}
              style={abs(540 + (c - 2) * 170 - 64, base - (k + 1) * row + lerp(-620, 0, p))}
            />
          );
        }),
      )}
      <svg width={1080} height={1920} style={abs(0, 0)}>
        <path d={path} fill="none" stroke={C.fg} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lineP} opacity={0.9} />
      </svg>
      <div style={abs(tops[4][0] - 60, tops[4][1] - 200, { transform: `translate3d(0, ${lerp(80, 0, arrowP)}px, 0) scale(${arrowP})`, opacity: Math.min(1, arrowP * 2) })}>
        <ArrowUp size={120} />
      </div>
    </AbsoluteFill>
  );
}

/** 3.0–6.2 "But most developers? They'll still end up with nothing." */
function SceneNothing({ t }: { t: number }) {
  const rows = [
    { y: 700, s: 0.78 },
    { y: 860, s: 0.9 },
    { y: 1040, s: 1 },
  ];
  const zoom = ezInOut(t, 4.3, 5.0);
  const others = 1 - ez(t, 4.3, 4.75) * 0.9;
  const hud = sp(t, 4.75, { damping: 16 });
  const zero = sp(t, 5.72, { damping: 15, stiffness: 320 });
  const [sx, sy] = shake(t, 5.72, 26);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${lerp(1, 1.9, zoom)})`, transformOrigin: "540px 930px" }}>
        {rows.flatMap((r, ri) =>
          Array.from({ length: 5 }, (_, ci) => {
            const i = ri * 5 + ci;
            const at = 3.05 + rand(i) * 0.55;
            const p = sp(t, at, { damping: 12, stiffness: 260 });
            const hero = ri === 2 && ci === 2;
            const size = 150 * r.s;
            return (
              <div
                key={i}
                style={abs(540 + (ci - 2) * 190 * r.s - size / 2, r.y - size * 1.5, {
                  opacity: (t >= at ? 1 : 0) * (hero ? 1 : others),
                  transform: `translate3d(0, ${lerp(-120, 0, p)}px, 0)`,
                })}
              >
                <Figure size={size} body={hero ? "#a3aab5" : "#5d6572"} legs="#3c424c" skin={hero ? "#f1d3a2" : "#9aa1ab"} />
              </div>
            );
          }),
        )}
      </AbsoluteFill>
      <div style={abs(290, 300, { width: 500, transform: `translate3d(${sx}px, ${lerp(-40, 0, hud) + sy}px, 0)`, opacity: Math.min(1, hud * 2) })}>
        <Panel style={{ padding: "30px 40px 26px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: 300 }}>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 40, color: C.muted }}>Players online</div>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 190,
              lineHeight: 1,
              color: C.danger,
              textShadow: "0 0.05em 0 #c22a3b, 0 0.1em 0 #6d1220",
              transform: `scale(${lerp(2.2, 1, zero)})`,
              opacity: t >= 5.72 ? 1 : 0,
            }}
          >
            0
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
}

/** 6.2–7.95 "Because of one mistake." */
function SceneMistake({ t }: { t: number }) {
  const fall = ez(t, 6.5, 6.72, (x) => x * x * x);
  const settle = sp(t, 6.72, { damping: 9, stiffness: 320 });
  const squash = t >= 6.72 ? lerp(0.8, 1, settle) : 1;
  const y = lerp(-1300, 0, fall);
  const dust = ez(t, 6.72, 7.3);
  return (
    <AbsoluteFill>
      {t >= 6.72 &&
        Array.from({ length: 12 }, (_, i) => {
          const dir = i < 6 ? -1 : 1;
          const k = (i % 6) / 6;
          const dx = dir * (180 + rand(i) * 320) * dust;
          const dy = -(80 + rand(i + 9) * 260) * Math.sin(dust * Math.PI * 0.9) + dust * 120;
          return (
            <div
              key={i}
              style={abs(540 + dir * 180 + dx - 18, 1000 - k * 60 + dy, {
                width: 36,
                height: 36,
                borderRadius: 6,
                background: i % 3 ? "#5d6572" : C.danger,
                opacity: 1 - dust,
                transform: `rotate(${dust * 360 * dir}deg)`,
              })}
            />
          );
        })}
      <div style={abs(330, 560, { transform: `translate3d(0, ${y}px, 0) scale(${2 - squash}, ${squash})`, transformOrigin: "50% 100%" })}>
        <Brick w={420} h={440} tone="red" studs={2} radius={34} edge={30}>
          <span style={{ fontSize: 360, lineHeight: 1, transform: "translateY(8px)" }}>1</span>
        </Brick>
      </div>
    </AbsoluteFill>
  );
}

/** 7.95–13.04 "They build what they like. And by the time it's finished… the trend is already dead." */
function SceneTooLate({ t }: { t: number }) {
  const house: Array<{ x: number; y: number; w: number; tone: "slate" | "warn" | "white" }> = [
    { x: 0, y: 0, w: 1, tone: "white" },
    { x: 1, y: 0, w: 1, tone: "white" },
    { x: 2, y: 0, w: 1, tone: "white" },
    { x: 0.5, y: 1, w: 1, tone: "white" },
    { x: 1.5, y: 1, w: 1, tone: "white" },
    { x: 0, y: 1, w: 0.5, tone: "white" },
    { x: 2.5, y: 1, w: 0.5, tone: "white" },
    { x: 0.5, y: 2, w: 2, tone: "warn" },
    { x: 1, y: 3, w: 1, tone: "warn" },
  ];
  const BW = 150;
  const BH = 64;
  const chartIn = sp(t, 11.12, { damping: 18 });
  const groupY = lerp(-170, 40, ezInOut(t, 11.0, 11.6));
  const dead = t >= 12.4;
  const grey = ez(t, 12.4, 12.8);
  const heart = sp(t, 9.12, { damping: 10, stiffness: 260 });
  // Progress: slow while building, races to done on "finished"
  const prog = t < 9.6 ? lerp(0, 0.18, ez(t, 8.1, 9.6)) : lerp(0.18, 1, ezInOut(t, 9.6, 10.48));
  const day = Math.max(1, Math.round(lerp(1, 94, ez(t, 8.1, 10.48, (x) => x * x))));
  const done = t >= 10.48;
  const donePop = sp(t, 10.48, { damping: 10, stiffness: 300 });
  // Trend line: rises, peaks, crashes
  const lineP = ez(t, 11.25, 12.3, (x) => x);
  const stamp = sp(t, 12.4, { damping: 15, stiffness: 380 });
  const linePts = [
    [0, 230],
    [110, 200],
    [220, 130],
    [320, 50],
    [400, 30],
    [470, 70],
    [560, 190],
    [650, 250],
    [760, 262],
  ];
  const d = linePts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  return (
    <AbsoluteFill>
      {/* Trend chart panel */}
      <div style={abs(90, 270, { width: 900, opacity: Math.min(1, chartIn * 2), transform: `translate3d(0, ${lerp(-120, 0, chartIn)}px, 0)` })}>
        <Panel style={{ padding: "28px 34px 34px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 600, fontSize: 34, color: C.muted }}>
            <span>The trend you built for</span>
            <span style={{ color: C.subtle }}>Example</span>
          </div>
          <svg width={800} height={280} viewBox="-10 0 780 290" style={{ marginTop: 14, overflow: "visible" }}>
            <line x1={0} x2={760} y1={262} y2={262} stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
            <path d={d} fill="none" stroke={lineP > 0.5 ? C.danger : C.fg} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lineP} />
          </svg>
          {/* Stamp */}
          <div
            style={abs(420, 110, {
              opacity: dead ? 1 : 0,
              transform: `rotate(-9deg) scale(${lerp(2.4, 1, stamp)})`,
              padding: "10px 26px",
              border: `8px solid ${C.danger}`,
              borderRadius: 14,
              color: C.danger,
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 72,
              letterSpacing: "-0.02em",
              background: "rgba(20,6,8,0.85)",
            })}
          >
            DEAD
          </div>
        </Panel>
      </div>

      <AbsoluteFill style={{ transform: `translate3d(0, ${groupY}px, 0)`, filter: undefined }}>
        {/* Figure + heart */}
        <div style={abs(110, 690)}>
          <Figure size={240} body="#a3aab5" legs="#3c424c" />
        </div>
        <div style={abs(180, 560, { opacity: t >= 9.12 ? 1 - grey : 0, transform: `translate3d(0, ${lerp(30, 0, heart)}px, 0) scale(${heart})` })}>
          <Heart size={90} />
        </div>
        {/* House, brick by brick */}
        {house.map((b, i) => {
          const at = 8.1 + i * 0.26;
          const p = sp(t, at, { damping: 13, stiffness: 300 });
          if (t < at) return null;
          const tone = grey > 0 ? { ...TONES.grey, top: "#5a616c", bottom: "#4a5059", edge: "#24282e", stud: "#535a64" } : TONES[b.tone];
          return (
            <Brick
              key={i}
              w={b.w * BW - 6}
              h={BH - 6}
              studs={Math.max(1, Math.round(b.w * 2))}
              radius={8}
              edge={6}
              tone={tone}
              style={abs(420 + b.x * BW, 1010 - (b.y + 1) * BH + lerp(-360, 0, p), { opacity: Math.min(1, p * 3) })}
            />
          );
        })}
      </AbsoluteFill>

      {/* Progress bar */}
      <div style={abs(110, 1100 + groupY * 0.4, { width: 860 })}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: BODY, fontWeight: 600, fontSize: 38, color: C.muted, marginBottom: 14 }}>
          <span>{done ? "Finished" : "Building your idea"}</span>
          <span style={{ fontFamily: DISPLAY, fontWeight: 900, color: done ? C.accent : C.fg }}>Day {day}</span>
        </div>
        <div style={{ height: 44, borderRadius: 12, background: "#14171c", border: "3px solid rgba(255,255,255,0.08)", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${prog * 100}%`,
              borderRadius: 9,
              background: done ? "linear-gradient(180deg, #bfff78, #95ec3c)" : "linear-gradient(180deg, #e9edf2, #b9c0ca)",
              boxShadow: "inset 0 2px 0 rgba(255,255,255,0.5)",
            }}
          />
        </div>
        <div style={abs(830, -110, { transform: `scale(${donePop})`, opacity: done ? 1 : 0 })}>
          <div style={{ width: 70, height: 70, borderRadius: 14, background: C.accent, display: "grid", placeItems: "center", boxShadow: "0 6px 0 #3f8a12" }}>
            <Check size={46} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/** 13.04–15.92 "The ones getting paid see the trend first." */
function SceneEarly({ t }: { t: number }) {
  const X0 = 130;
  const X1 = 950;
  const Y0 = 1110;
  const H = 700;
  const curveY = (x: number) => Y0 - H * Math.pow((x - X0) / (X1 - X0), 2.6);
  const n = 60;
  const d = Array.from({ length: n + 1 }, (_, i) => {
    const x = X0 + ((X1 - X0) * i) / n;
    return `${i ? "L" : "M"}${x.toFixed(1)},${curveY(x).toFixed(1)}`;
  }).join(" ");
  const lineP = ez(t, 13.1, 15.0, (x) => 1 - Math.pow(1 - x, 2));
  const me = sp(t, 13.2, { damping: 11, stiffness: 260 });
  const fx = 300;
  const fy = curveY(fx);
  const chip = sp(t, 14.32, { damping: 12 });
  const first = sp(t, 14.96, { damping: 9, stiffness: 300 });
  const late = sp(t, 14.6, { damping: 14 });
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={abs(0, 0)}>
        <defs>
          <linearGradient id="early-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a6ff4d" stopOpacity="0.22" />
            <stop offset="1" stopColor="#a6ff4d" stopOpacity="0" />
          </linearGradient>
          <clipPath id="early-clip">
            <rect x={0} y={0} width={X0 + (X1 - X0) * lineP + 10} height={1920} />
          </clipPath>
        </defs>
        <line x1={X0} x2={X1} y1={Y0} y2={Y0} stroke="rgba(255,255,255,0.14)" strokeWidth={4} />
        <path d={`${d} L${X1},${Y0} L${X0},${Y0} Z`} fill="url(#early-fill)" clipPath="url(#early-clip)" />
        <path d={d} fill="none" stroke={C.accent} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - lineP} />
        <line x1={fx + 20} x2={fx + 20} y1={fy - 330} y2={Y0} stroke={C.accent} strokeWidth={4} strokeDasharray="14 12" opacity={chip} />
      </svg>
      {/* Me, early, getting paid */}
      <div style={abs(fx - 80, fy - 225, { opacity: t >= 13.2 ? 1 : 0, transform: `translate3d(0, ${lerp(-200, 0, me)}px, 0)` })}>
        <Figure size={160} />
      </div>
      {t >= 13.84 &&
        Array.from({ length: 5 }, (_, i) => {
          const p = ez(t, 13.84 + i * 0.07, 14.7 + i * 0.07);
          const dx = (i - 2) * 60 * p;
          const dy = -260 * Math.sin(p * Math.PI * 0.75) - 60 * p;
          return (
            <div key={i} style={abs(fx - 20 + dx, fy - 250 + dy, { opacity: p > 0 ? 1 - Math.max(0, (p - 0.75) / 0.25) : 0 })}>
              <Brick w={64} h={34} studs={2} radius={6} edge={5} />
            </div>
          );
        })}
      <div style={abs(fx - 70, fy - 420, { transform: `scale(${chip})`, opacity: Math.min(1, chip * 2), transformOrigin: "30% 100%" })}>
        <Chip fontSize={46}>Early</Chip>
      </div>
      {/* Everyone else, late */}
      {Array.from({ length: 4 }, (_, i) => {
        const x = 700 + i * 62;
        return (
          <div key={i} style={abs(x - 50, curveY(x + 40) - 140 - (i % 2) * 12, { opacity: (t >= 14.6 ? 1 : 0) * 0.9, transform: `translate3d(0, ${lerp(-140, 0, sp(t, 14.6 + i * 0.06, { damping: 13 }))}px, 0)` })}>
            <Figure size={100} body="#5d6572" legs="#3c424c" skin="#9aa1ab" />
          </div>
        );
      })}
      <div style={abs(470, 690, { opacity: late * 0.85, fontFamily: BODY, fontWeight: 600, fontSize: 36, color: C.muted })}>Everyone else</div>
      {/* Glow on "first" */}
      <div style={abs(fx - 170, fy - 280, { width: 380, height: 380, opacity: Math.max(0, first - ez(t, 15.3, 15.9)) * 0.9, background: "radial-gradient(circle, rgba(166,255,77,0.35), transparent 65%)" })} />
    </AbsoluteFill>
  );
}

/** 15.92–18.52 "That's why we're building Risebrick." */
function SceneLogo({ t }: { t: number }) {
  const DROP = 17.28;
  const cell = 88;
  const gap = 6;
  const size = 4 * cell + 3 * gap;
  const ox = 540 - size / 2;
  const oy = 760 - size / 2;
  const assembled = t >= DROP;
  const logo = sp(t, DROP, { damping: 11, stiffness: 240 });
  const word = sp(t, DROP + 0.08, { damping: 16 });
  const flash = 1 - ez(t, DROP, DROP + 0.3);
  return (
    <AbsoluteFill>
      {!assembled &&
        Array.from({ length: 16 }, (_, i) => {
          const gx = ox + (i % 4) * (cell + gap);
          const gy = oy + Math.floor(i / 4) * (cell + gap);
          const at = 16.0 + rand(i + 3) * 0.95;
          const p = ez(t, at, at + 0.38, (x) => 1 - Math.pow(1 - x, 3));
          const ang = rand(i + 40) * Math.PI * 2;
          const r = 900 + rand(i + 70) * 300;
          const x = lerp(540 + Math.cos(ang) * r, gx, p);
          const y = lerp(800 + Math.sin(ang) * r, gy, p);
          const tone = (i % 4) + Math.floor(i / 4) > 3 ? "lime" : "slate";
          return (
            <div key={i} style={abs(x, y, { opacity: t >= at ? 1 : 0, transform: `rotate(${(1 - p) * (rand(i) - 0.5) * 540}deg)` })}>
              <Brick w={cell} h={cell} studs={2} radius={12} edge={7} tone={tone} />
            </div>
          );
        })}
      {assembled && (
        <>
          <div style={abs(540 - 210, 760 - 210, { transform: `scale(${lerp(0.6, 1, logo)})` })}>
            <LogoMark size={420} />
          </div>
          <div
            style={abs(0, 1010, {
              width: 1080,
              textAlign: "center",
              fontFamily: DISPLAY,
              fontWeight: 900,
              fontSize: 112,
              letterSpacing: "-0.045em",
              color: C.fg,
              opacity: Math.min(1, word * 2),
              transform: `translate3d(0, ${lerp(50, 0, word)}px, 0)`,
            })}
          >
            risebrick.com
          </div>
        </>
      )}
      <AbsoluteFill style={{ background: "#f3ffe6", opacity: assembled ? flash * 0.85 : 0 }} />
    </AbsoluteFill>
  );
}

/** 18.52–19.72 "Three steps." */
function SceneSteps({ t }: { t: number }) {
  return (
    <AbsoluteFill>
      {[1, 2, 3].map((n, i) => {
        const at = 18.56 + i * 0.13;
        const p = sp(t, at, { damping: 12, stiffness: 320 });
        return (
          <div key={n} style={abs(110 + i * 300, 640 + lerp(-900, 0, p), { opacity: t >= at ? 1 : 0 })}>
            <Brick w={260} h={250} studs={2} radius={26} edge={22} tone={i === 2 ? "white" : "lime"}>
              <span style={{ fontSize: 190, lineHeight: 1, transform: "translateY(6px)" }}>{n}</span>
            </Brick>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/** 19.72–24.5 "One. It spots the game mechanics rising on Roblox. Right now." */
function SceneSpot({ t }: { t: number }) {
  const rows = [
    { name: "Pet hatching", pts: [30, 34, 28, 32, 30, 31, 29] },
    { name: "Tower defense", pts: [20, 24, 30, 34, 38, 42, 45] },
    { name: "Round survival", pts: [48, 46, 44, 40, 30, 18, 4] },
    { name: "Tycoon upgrades", pts: [30, 28, 31, 27, 29, 30, 28] },
    { name: "Obby checkpoints", pts: [18, 22, 26, 30, 33, 37, 40] },
  ];
  const HOT = 2;
  const ROW = 108;
  const top = 430;
  const scan = ezInOut(t, 20.4, 21.84);
  const scanY = top + 110 + scan * (HOT + 0.5) * ROW;
  const hot = t >= 21.84;
  const hotP = sp(t, 21.84, { damping: 11, stiffness: 260 });
  const live = sp(t, 23.36, { damping: 12 });
  const blink = 0.5 + 0.5 * Math.cos((t - 23.36) * Math.PI * 2.2);
  return (
    <AbsoluteFill>
      <StepHeader t={t} at={19.76} n={1} title="Spot the trend" />
      <div style={abs(80, top, { width: 920 })}>
        <Panel style={{ padding: "26px 30px 22px", overflow: "hidden" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 64, marginBottom: 20 }}>
            <span style={{ fontFamily: BODY, fontWeight: 600, fontSize: 38, color: C.muted }}>Roblox charts</span>
            <div style={{ opacity: Math.min(1, live * 2), transform: `scale(${live})` }}>
              <Chip tone="lime" fontSize={32}>
                <span style={{ width: 16, height: 16, borderRadius: 3, background: "#0b1404", opacity: 0.4 + 0.6 * blink }} />
                Live
              </Chip>
            </div>
          </div>
          {rows.map((r, i) => {
            const p = sp(t, 19.85 + i * 0.07, { damping: 16 });
            const isHot = i === HOT && hot;
            const dim = hot && i !== HOT ? 0.4 : 1;
            const pts = r.pts.map((v, k) => `${k * 36},${isHot ? lerp(r.pts[k] * 1.0, [44, 42, 38, 30, 18, 6, -14][k], hotP) : v}`).join(" ");
            return (
              <div
                key={r.name}
                style={{
                  position: "relative",
                  height: ROW - 12,
                  marginBottom: 12,
                  borderRadius: 18,
                  display: "flex",
                  alignItems: "center",
                  gap: 26,
                  padding: "0 26px",
                  border: `3px solid ${isHot ? C.accent : "rgba(255,255,255,0.06)"}`,
                  background: isHot ? "rgba(166,255,77,0.1)" : "rgba(255,255,255,0.02)",
                  opacity: Math.min(1, p * 2) * dim,
                  transform: `translate3d(${lerp(80, 0, p)}px, 0, 0) scale(${isHot ? lerp(1, 1.03, hotP) : 1})`,
                }}
              >
                <div style={{ width: 58, height: 58, borderRadius: 10, background: isHot ? C.accent : "#2a3038", boxShadow: `0 5px 0 ${isHot ? "#3f8a12" : "#0a0c0f"}` }} />
                <div style={{ flex: 1, fontFamily: BODY, fontWeight: 600, fontSize: 44, color: C.fg, letterSpacing: "-0.02em" }}>{r.name}</div>
                <svg width={230} height={70} viewBox="-6 -20 228 76" style={{ overflow: "visible" }}>
                  <polyline points={pts} fill="none" stroke={isHot ? C.accent : "#6b7380"} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
                </svg>
                {isHot && (
                  <div style={abs(560, -34, { transform: `scale(${hotP}) rotate(-4deg)` })}>
                    <Chip fontSize={30}>Rising</Chip>
                  </div>
                )}
              </div>
            );
          })}
          <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 28, color: C.subtle, marginTop: 4 }}>Example data</div>
          {/* Scanner */}
          {t > 20.3 && !hot && (
            <div
              style={abs(0, scanY - top, {
                width: "100%",
                height: 10,
                background: "linear-gradient(90deg, transparent, #a6ff4d 20%, #a6ff4d 80%, transparent)",
                boxShadow: "0 0 0 1px rgba(166,255,77,0.3)",
                opacity: 0.9,
              })}
            />
          )}
        </Panel>
      </div>
    </AbsoluteFill>
  );
}

/** 24.5–30.22 "Two. AI turns that into your own playable game. Your theme. Your code." */
function SceneBuild({ t }: { t: number }) {
  const S = 62;
  const OX = 540;
  const OY = 590;
  const themed = t >= 28.24;
  const pal = themed
    ? { plate: "#2b2350", plate2: "#231c44", block: "#9b7bff", tower: "#55e6ff", accent: "#ffd166", trunk: "#3a3170" }
    : { plate: "#2a3038", plate2: "#232830", block: "#a6ff4d", tower: "#eceef1", accent: "#ffc24d", trunk: "#5a4632" };
  type Cube = { x: number; y: number; z: number; h?: number; c: string; at: number; studs?: boolean };
  const cubes: Cube[] = [];
  for (let x = 0; x < 6; x++)
    for (let y = 0; y < 6; y++) cubes.push({ x, y, z: 0, h: 0.35, c: (x + y) % 2 ? pal.plate : pal.plate2, at: 24.7 + (x + y) * 0.045, studs: true });
  const add = (x: number, y: number, z: number, c: string, at: number) => cubes.push({ x, y, z: 0.35 + z, c, at });
  // Tower
  [0, 1, 2].forEach((z) => {
    add(1, 1, z, pal.tower, 25.5 + z * 0.16);
    add(2, 1, z, pal.tower, 25.55 + z * 0.16);
    add(1, 2, z, pal.tower, 25.6 + z * 0.16);
    add(2, 2, z, pal.tower, 25.65 + z * 0.16);
  });
  add(1, 1, 3, pal.accent, 26.2);
  add(2, 2, 3, pal.accent, 26.25);
  // Wall + trees
  [0, 1, 2, 3].forEach((i) => add(i + 1, 5, 0, pal.block, 26.0 + i * 0.08));
  add(4, 1, 0, pal.trunk, 26.3);
  add(4, 1, 1, pal.block, 26.38);
  add(4, 3, 0, pal.trunk, 26.45);
  add(4, 3, 1, pal.block, 26.52);
  add(5, 3, 0, pal.block, 26.6);
  cubes.sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  const flash = themed ? 1 - ez(t, 28.24, 28.5) : 0;
  const theme = sp(t, 28.24, { damping: 11, stiffness: 260 });
  const code = sp(t, 29.12, { damping: 14 });
  const fig = sp(t, 27.1, { damping: 11, stiffness: 260 });
  const spin = lerp(-0.6, 0.6, ez(t, 24.5, 30.2, (x) => x));
  return (
    <AbsoluteFill>
      <StepHeader t={t} at={24.56} n={2} title="Build the game" />
      <svg width={1080} height={1300} viewBox="0 0 1080 1300" style={abs(0, 300, { transform: `translate3d(${spin * 20}px, 0, 0)` })}>
        <g transform={`translate(${OX} ${OY - 300})`}>
          {cubes.map((c, i) => {
            if (t < c.at) return null;
            const p = sp(t, c.at, { damping: 14, stiffness: 320 });
            const z = c.z + lerp(7, 0, p);
            const f: Faces = facesFrom(c.c);
            return (
              <g key={i} opacity={Math.min(1, p * 3)}>
                <IsoBox x={c.x} y={c.y} z={z} w={1} d={1} h={c.h ?? 1} s={S} faces={f} />
                {c.studs !== false && <IsoStuds x={c.x} y={c.y} z={z + (c.h ?? 1)} s={S} faces={f} />}
              </g>
            );
          })}
        </g>
      </svg>
      {/* Player figure lands on the plate */}
      <div style={abs(OX + 175, OY + 230 + lerp(-500, 0, fig), { opacity: t >= 27.1 ? 1 : 0 })}>
        <Figure size={110} body={themed ? "#55e6ff" : C.accent} />
      </div>
      <AbsoluteFill style={{ background: "#ffffff", opacity: flash * 0.5 }} />
      <div style={abs(90, 470, { transform: `scale(${theme}) rotate(-3deg)`, opacity: Math.min(1, theme * 2), transformOrigin: "0 100%" })}>
        <Chip fontSize={48}>Your theme</Chip>
      </div>
      <div style={abs(420, 980, { width: 580, opacity: Math.min(1, code * 2), transform: `translate3d(0, ${lerp(120, 0, code)}px, 0)` })}>
        <Panel accent style={{ padding: "26px 30px", fontFamily: MONO_FONT, fontSize: 31, lineHeight: 1.55, color: C.fg }}>
          <div style={abs(30, -40)}>
            <Chip fontSize={34}>Your code</Chip>
          </div>
          <div style={{ marginTop: 12 }}>
            <span style={{ color: "#9b7bff" }}>local</span> shop = Shop.new()
          </div>
          <div>
            shop:Add(<span style={{ color: C.warn }}>"Jetpack"</span>, <span style={{ color: C.accent2 }}>250</span>)
          </div>
          <div>
            Rounds.Start(<span style={{ color: C.warn }}>"Orbit"</span>)
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
}

/** 30.22–37.12 "Three. The one everyone skips. Every Monday, a clear call: update, keep, or kill." */
function SceneMonday({ t }: { t: number }) {
  const MON = 32.8;
  const toHeader = t >= MON;
  const big = sp(t, 30.3, { damping: 12, stiffness: 300 });
  const wobble = t >= 31.84 && t < 32.6 ? Math.sin((t - 31.84) * 30) * 7 * (1 - (t - 31.84) / 0.76) : 0;
  const note = sp(t, MON, { damping: 15 });
  const call = sp(t, 33.92, { damping: 14 });
  const buttons = [
    { label: "Update", tone: "lime" as const, at: 35.12 },
    { label: "Keep", tone: "slate" as const, at: 35.76 },
    { label: "Kill", tone: "red" as const, at: 36.4 },
  ];
  return (
    <AbsoluteFill>
      {!toHeader && (
        <div style={abs(330, 560 + lerp(-900, 0, big), { transform: `rotate(${wobble}deg)` })}>
          <Brick w={420} h={400} studs={2} radius={34} edge={28} tone={t >= 31.84 ? "warn" : "white"}>
            <span style={{ fontSize: 320, lineHeight: 1, transform: "translateY(8px)" }}>3</span>
          </Brick>
        </div>
      )}
      {toHeader && (
        <>
          <StepHeader t={t} at={MON - 0.05} n={3} title="The weekly call" />
          <div style={abs(90, 440, { width: 900, opacity: Math.min(1, note * 2), transform: `translate3d(0, ${lerp(-140, 0, note)}px, 0)` })}>
            <Panel style={{ padding: "30px 34px", display: "flex", gap: 28, alignItems: "center" }}>
              <div style={{ width: 110, height: 110, borderRadius: 26, background: "#0b0d10", display: "grid", placeItems: "center", border: "2px solid rgba(255,255,255,0.08)" }}>
                <LogoMark size={80} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 600, fontSize: 36, color: C.muted }}>
                  <span>Risebrick</span>
                  <span>Monday, 9:00</span>
                </div>
                <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 46, color: C.fg, letterSpacing: "-0.02em", marginTop: 6, opacity: Math.min(1, call * 2) }}>
                  Your call for this week is in
                </div>
              </div>
            </Panel>
          </div>
          {buttons.map((b, i) => {
            const appear = sp(t, b.at - 0.12, { damping: 13, stiffness: 300 });
            const press = t < b.at ? 0 : t < b.at + 0.07 ? ez(t, b.at, b.at + 0.07) : 1 - ez(t, b.at + 0.07, b.at + 0.3) * 0.75;
            const next = buttons[i + 1];
            const dim = next && t >= next.at ? 0.45 : 1;
            return (
              <div key={b.label} style={abs(140, 720 + i * 180, { opacity: (t >= b.at - 0.12 ? 1 : 0) * dim, transform: `translate3d(${lerp(-200, 0, appear)}px, 0, 0)` })}>
                <GameButton label={b.label} tone={b.tone} w={800} h={140} fontSize={70} press={press} glow={t >= b.at && dim === 1 ? 1 - ez(t, b.at + 0.3, b.at + 1.2) * 0.5 : 0} />
              </div>
            );
          })}
        </>
      )}
    </AbsoluteFill>
  );
}

/** 37.12–42.96 "The next Roblox hit is going to be built by someone. The only question is… will it be you?" */
function SceneYou({ t }: { t: number }) {
  const YOU = 42.24;
  const zoom = ezInOut(t, 40.3, 42.1);
  const pulse = t >= 38.08 ? 0.5 + 0.5 * Math.sin((t - 38.08) * Math.PI * 2.4) : 0;
  const you = sp(t, YOU, { damping: 10, stiffness: 280 });
  const filled = t >= YOU;
  return (
    <AbsoluteFill style={{ transform: `scale(${lerp(1, 1.12, zoom)})`, transformOrigin: "540px 440px" }}>
      <div style={abs(80, 300, { width: 920 })}>
        <Panel style={{ padding: "26px 30px 30px" }}>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 38, color: C.muted, marginBottom: 20 }}>Top games on Roblox</div>
          {[1, 2, 3, 4, 5].map((rank, i) => {
            const p = sp(t, 37.2 + i * 0.09, { damping: 15 });
            const first = rank === 1;
            return (
              <div
                key={rank}
                style={{
                  position: "relative",
                  height: 120,
                  marginBottom: 12,
                  borderRadius: 18,
                  display: "flex",
                  alignItems: "center",
                  gap: 26,
                  padding: "0 26px",
                  border: first ? `4px ${filled ? "solid" : "dashed"} ${C.accent}` : "3px solid rgba(255,255,255,0.06)",
                  background: first ? (filled ? "rgba(166,255,77,0.16)" : `rgba(166,255,77,${0.04 + pulse * 0.08})`) : "rgba(255,255,255,0.02)",
                  opacity: Math.min(1, p * 2) * (first ? 1 : lerp(1, 0.5, zoom)),
                  transform: `translate3d(${lerp(90, 0, p)}px, 0, 0)`,
                }}
              >
                <div style={{ width: 70, fontFamily: DISPLAY, fontWeight: 900, fontSize: 60, color: first ? C.accent : C.subtle, textShadow: first ? "0 0.05em 0 #4f9e1c, 0 0.1em 0 #2c5c0f" : undefined }}>#{rank}</div>
                {first ? (
                  filled ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 26, transform: `scale(${lerp(0.4, 1, you)})`, transformOrigin: "0 50%" }}>
                      <div style={{ marginTop: -40 }}>
                        <Figure size={96} />
                      </div>
                      <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 84, color: C.accent, letterSpacing: "-0.03em", textShadow: "0 0.045em 0 #4f9e1c, 0 0.09em 0 #2c5c0f" }}>You</div>
                    </div>
                  ) : (
                    <div style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 84, color: C.accent, opacity: 0.6 + pulse * 0.4 }}>?</div>
                  )
                ) : (
                  <>
                    <div style={{ marginTop: -30 }}>
                      <Figure size={80} body="#5d6572" legs="#3c424c" skin="#9aa1ab" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ width: `${70 - i * 8}%`, height: 24, borderRadius: 6, background: "#2a3038" }} />
                      <div style={{ width: `${40 - i * 4}%`, height: 18, borderRadius: 5, background: "#1f242b", marginTop: 14 }} />
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </Panel>
      </div>
      {filled &&
        Array.from({ length: 18 }, (_, i) => {
          const p = ez(t, YOU, YOU + 1.1, (x) => x);
          const ang = (i / 18) * Math.PI * 2 + rand(i) * 0.4;
          const v = 700 + rand(i + 5) * 500;
          const x = 300 + Math.cos(ang) * v * p;
          const y = 470 + Math.sin(ang) * v * p * 0.8 + 900 * p * p;
          return (
            <div key={i} style={abs(x, y, { opacity: 1 - p, transform: `rotate(${p * 720 * (rand(i) - 0.5)}deg)` })}>
              <Brick w={54} h={30} studs={2} radius={5} edge={5} tone={i % 3 === 0 ? "white" : "lime"} />
            </div>
          );
        })}
    </AbsoluteFill>
  );
}

/** 42.96–49.8 "Join the waitlist at risebrick.com. Or just comment \"tool\" and I'll send you the link." */
function SceneCta({ t, url }: { t: number; url: string }) {
  const PRESS = 43.32;
  const logo = sp(t, 43.0, { damping: 16 });
  const btn = sp(t, 43.02, { damping: 12, stiffness: 260 });
  const press = t < PRESS ? 0 : t < PRESS + 0.08 ? ez(t, PRESS, PRESS + 0.08) : 1 - ez(t, PRESS + 0.08, PRESS + 0.35);
  const LINK = 44.2;
  const link = sp(t, LINK, { damping: 11, stiffness: 260 });
  const glow = t >= PRESS ? 0.6 + 0.4 * Math.sin((t - PRESS) * Math.PI * 1.6) : 0;
  const ripple = ez(t, PRESS + 0.05, PRESS + 0.55);
  return (
    <AbsoluteFill>
      <div style={abs(0, 400, { width: 1080, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, opacity: Math.min(1, logo * 2), transform: `translate3d(0, ${lerp(-40, 0, logo)}px, 0)` })}>
        <LogoMark size={110} />
        <span style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 96, letterSpacing: "-0.045em", color: C.fg }}>risebrick</span>
      </div>
      {t >= PRESS && (
        <div
          style={abs(90, 660, {
            width: 900,
            height: 200,
            borderRadius: 30,
            border: `6px solid ${C.accent}`,
            opacity: (1 - ripple) * 0.8,
            transform: `scale(${lerp(1, 1.1, ripple)})`,
          })}
        />
      )}
      <div style={abs(90, 660, { transform: `scale(${lerp(0.6, 1, btn)})`, opacity: Math.min(1, btn * 2) })}>
        <GameButton label="Join the waitlist" w={900} h={200} fontSize={86} press={press} glow={glow} />
      </div>
      <div
        style={abs(0, 1000, {
          width: 1080,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 900,
          fontSize: 104,
          letterSpacing: "-0.035em",
          color: C.accent,
          textShadow: "0 0.045em 0 #4f9e1c, 0 0.09em 0 #2c5c0f, 0 0.16em 0.12em rgba(0,0,0,0.5)",
          opacity: t >= LINK ? 1 : 0,
          transform: `translate3d(0, ${lerp(60, 0, link)}px, 0) scale(${lerp(0.7, 1, link)})`,
        })}
      >
        risebrick.com
      </div>
      <CommentBox t={t} />
      <div style={abs(0, url ? 1600 : 1640, { width: 1080, textAlign: "center", fontFamily: BODY, fontWeight: 600, fontSize: 40, color: C.muted, opacity: ez(t, 44.8, 45.3) })}>
        {url ? <div style={{ fontFamily: BODY, fontWeight: 700, color: C.fg, fontSize: 52, marginBottom: 16 }}>{url}</div> : null}
        Link in bio. For Roblox developers, 18+
      </div>
    </AbsoluteFill>
  );
}

/** 45.8–48.8 "Or just comment "tool" and I'll send you the link." A comment field types "tool" and sends it. */
function CommentBox({ t }: { t: number }) {
  const IN = 45.8;
  const TYPE = 46.68;
  const SEND = 47.5;
  if (t < IN - 0.05) return null;
  const head = sp(t, IN, { damping: 14, stiffness: 260 });
  const bar = sp(t, IN + 0.12, { damping: 14, stiffness: 240 });
  const typed = "tool".slice(0, t < TYPE ? 0 : Math.min(4, 1 + Math.floor((t - TYPE) / 0.09)));
  const press = t < SEND ? 0 : t < SEND + 0.07 ? ez(t, SEND, SEND + 0.07) : 1 - ez(t, SEND + 0.07, SEND + 0.3);
  const sent = t >= SEND + 0.07;
  const done = sp(t, SEND + 0.07, { damping: 12, stiffness: 300 });
  const caret = !sent && Math.floor(t * 2.5) % 2 === 0;
  return (
    <>
      <div style={abs(0, 1196, { width: 1080, textAlign: "center", fontFamily: DISPLAY, fontWeight: 900, fontSize: 64, letterSpacing: "-0.03em", color: C.fg, opacity: Math.min(1, head * 2), transform: `translate3d(0, ${lerp(40, 0, head)}px, 0)` })}>
        Or just comment
      </div>
      <div style={abs(90, 1310, { width: 900, opacity: Math.min(1, bar * 2), transform: `translate3d(0, ${lerp(60, 0, bar)}px, 0) scale(${lerp(0.9, 1, bar)})` })}>
        <Panel accent={sent} style={{ height: 150, borderRadius: 26, display: "flex", alignItems: "center", gap: 28, padding: "0 26px" }}>
          <div style={{ width: 84, height: 84, borderRadius: 16, background: "linear-gradient(180deg, #3a414c, #2a3038)", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.12)", flexShrink: 0, display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden" }}>
            <div style={{ width: 34, height: 34, borderRadius: 7, background: "#8a919c", marginBottom: 8 }} />
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", fontFamily: typed ? DISPLAY : BODY, fontWeight: typed ? 900 : 600, fontSize: typed ? 72 : 46, letterSpacing: typed ? "-0.03em" : 0, color: typed ? C.accent : C.muted }}>
            {typed || "Add a comment"}
            {caret && <span style={{ display: "inline-block", width: 6, height: 70, marginLeft: 6, background: C.fg }} />}
          </div>
          <div style={{ width: 104, height: 104, borderRadius: 18, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: typed ? `linear-gradient(180deg, ${TONES.lime.top}, ${TONES.lime.bottom})` : "#2a3038", boxShadow: typed ? `inset 0 -${lerp(8, 3, press)}px 0 ${TONES.lime.edge}` : "none", transform: `translate3d(0, ${press * 5}px, 0)` }}>
            {sent ? (
              <div style={{ transform: `scale(${lerp(0.3, 1, done)})` }}>
                <Check size={58} />
              </div>
            ) : (
              <ArrowUp size={44} color={typed ? "#0b1404" : "#5a626e"} />
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ================================================================ sound */

/** Hook sounds, in hook time. */
const HOOK_SFX: Array<{ at: number; file: string; volume: number }> = [
  ...[0.16, 0.32, 0.44, 0.56].map((at) => ({ at, file: "tick", volume: 0.28 })),
  { at: 0.8, file: "impact", volume: 0.4 },
  { at: 1.12, file: "tick", volume: 0.28 },
  { at: 1.4, file: "click", volume: 0.8 },
  { at: 2.16, file: "whoosh", volume: 0.35 },
  { at: 2.72, file: "impact", volume: 0.45 },
  { at: 4.62, file: "whoosh-long", volume: 0.45 },
];

/** Main sounds, in main time (shifted by HOOK_LEN when played). */
const SFX: Array<{ at: number; file: string; volume: number }> = [
  // End: comment field types "tool" and sends it
  { at: 45.72, file: "whoosh", volume: 0.3 },
  ...[46.68, 46.77, 46.86, 46.95].map((at) => ({ at, file: "key-" + (1 + Math.round(at * 100) % 4), volume: 0.35 })),
  { at: 47.5, file: "click", volume: 0.7 },
  ...[3.0, 6.2, 7.95, 13.04, 18.52, 19.72, 24.5, 30.22, 37.12, 42.96].map((at) => ({ at: at - 0.08, file: "whoosh", volume: 0.32 })),
  { at: 0.35, file: "tick", volume: 0.2 },
  { at: 0.7, file: "tick", volume: 0.2 },
  { at: 1.05, file: "tick", volume: 0.2 },
  { at: 1.52, file: "click", volume: 0.5 },
  { at: 5.72, file: "impact", volume: 0.55 },
  { at: 6.72, file: "impact", volume: 0.8 },
  { at: 10.48, file: "click", volume: 0.5 },
  { at: 12.4, file: "impact", volume: 0.6 },
  { at: 14.96, file: "tick", volume: 0.4 },
  { at: 15.08, file: "riser", volume: 0.45 },
  { at: 17.28, file: "impact", volume: 0.75 },
  { at: 18.56, file: "tick", volume: 0.35 },
  { at: 18.69, file: "tick", volume: 0.35 },
  { at: 18.82, file: "tick", volume: 0.35 },
  { at: 21.84, file: "click", volume: 0.5 },
  { at: 23.36, file: "tick", volume: 0.4 },
  { at: 28.24, file: "whoosh", volume: 0.3 },
  { at: 29.12, file: "tick", volume: 0.4 },
  { at: 32.8, file: "tick", volume: 0.45 },
  { at: 35.12, file: "click", volume: 0.65 },
  { at: 35.76, file: "click", volume: 0.65 },
  { at: 36.4, file: "click", volume: 0.65 },
  { at: 42.24, file: "impact", volume: 0.7 },
  { at: 43.32, file: "click", volume: 0.75 },
  { at: 44.2, file: "tick", volume: 0.45 },
];

/* ================================================================ root */

export function WaitlistAd({ url }: WaitlistAdProps) {
  const frame = useCurrentFrame();
  const raw = frame / AD_FPS;
  /** Main time: 0 = start of the main voiceover, right after the hook. */
  const t = raw - HOOK_LEN;
  const glowY = t < 13.04 ? 800 : t < 15.92 ? 900 : t < 18.52 ? 760 : t < 37.12 ? 780 : t < 42.96 ? 520 : 760;
  const glow = t >= 37.12 && t < 42.96 ? lerp(0.8, 1.6, ez(t, 40.3, 42.3)) : 1;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Backdrop t={raw} glow={t < 0 ? 1 : glow} glowY={t < 0 ? 700 : glowY} />
      {t < 0 && <SceneHook t={raw} />}
      <Scene t={t} a={0} b={3.0}>
        <SceneMillions t={t} />
      </Scene>
      <Scene t={t} a={3.0} b={6.2}>
        <SceneNothing t={t} />
      </Scene>
      <Scene t={t} a={6.2} b={7.95} shakeAt={[[6.72, 34]]}>
        <SceneMistake t={t} />
      </Scene>
      <Scene t={t} a={7.95} b={13.04} shakeAt={[[12.4, 22]]}>
        <SceneTooLate t={t} />
      </Scene>
      <Scene t={t} a={13.04} b={15.92}>
        <SceneEarly t={t} />
      </Scene>
      <Scene t={t} a={15.92} b={18.52} shakeAt={[[17.28, 26]]}>
        <SceneLogo t={t} />
      </Scene>
      <Scene t={t} a={18.52} b={19.72}>
        <SceneSteps t={t} />
      </Scene>
      <Scene t={t} a={19.72} b={24.5}>
        <SceneSpot t={t} />
      </Scene>
      <Scene t={t} a={24.5} b={30.22}>
        <SceneBuild t={t} />
      </Scene>
      <Scene t={t} a={30.22} b={37.12}>
        <SceneMonday t={t} />
      </Scene>
      <Scene t={t} a={37.12} b={42.96} shakeAt={[[42.24, 24]]}>
        <SceneYou t={t} />
      </Scene>
      <Scene t={t} a={42.96} b={49.8}>
        <SceneCta t={t} url={url} />
      </Scene>

      {t < 0 ? <Caption t={raw} hook /> : <Caption t={t} />}

      <Audio src={staticFile("voiceover/hook-take2.mp3")} volume={1} />
      <Sequence from={Math.round(HOOK_LEN * AD_FPS)} layout="none">
        <Audio src={staticFile("voiceover/waitlist-risebrick-cta.mp3")} volume={1} />
      </Sequence>
      <Audio src={staticFile("sfx/ad-beat.wav")} volume={0.3} />
      {[...HOOK_SFX, ...SFX.map((s) => ({ ...s, at: s.at + HOOK_LEN }))].map((s, i) => (
        <Sequence key={i} from={Math.round(s.at * AD_FPS)} durationInFrames={Math.round(2.4 * AD_FPS)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
