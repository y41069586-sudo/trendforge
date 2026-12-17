/**
 * "Roblox paid these developers millions" — 9:16 short, rendered from an
 * EpisodeSpec (see episode.ts, ep1.ts). Built for the For You feed: motion and
 * the headline on frame 0, a numbered countdown of real games with sourced
 * numbers, one-word kinetic captions in the safe zone (clear of the right-hand
 * buttons and the caption area at the bottom), the pattern, a short product
 * moment marked Demo, and a closing question for the comments that loops back
 * into the first frame.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LogoMark } from "../components/Logo";
import { BG, BLUE, Burst, FPS, GREY, IN, INK, INOUT, LIME, Pointer, Pop, Ring, SANS, SERIF, Scene, Tag, WavyGrid, caret, ez, f, lerp, sp, type, typed } from "../short/kit";
import { type CaseSpec, type Chunk, type Cue, type EpisodeSpec, type MascotPointer, type MascotPreset, cueIndex, norm } from "./episode";
import PRESETS from "./mascot-presets.json";
import { EPISODES } from "./ep1";

export const MONEY_FPS = FPS;
export const moneyDuration = (id: string) => Math.round(EPISODES[id].end * FPS);

const MONEY = "#0d9f52";
const hd = (k: string) => staticFile(`roblox/hd/${k}.jpg`);
const icon = (id: number) => staticFile(`roblox/img/${id}_icon.png`);

/* ------------------------------------------------------------ timing */

type T = {
  ep: EpisodeSpec;
  i: (c: Cue) => number;
  at: (c: Cue) => number;
  endOf: (c: Cue) => number;
  W: number[];
  WE: number[];
  cuts: number[];
};

function timeline(ep: EpisodeSpec): T {
  const W = ep.words.map((w) => w.s + ep.vo);
  const WE = ep.words.map((w) => w.e + ep.vo);
  const i = (c: Cue) => cueIndex(ep.words, c);
  const at = (c: Cue) => W[i(c)];
  const endOf = (c: Cue) => WE[i(c)];
  const cuts = [...ep.cases.map((c) => at(c.at)), at(ep.pattern.at), at(ep.product.at), ...(ep.cta ? [at(ep.cta.at)] : []), at(ep.outro.at)].map((x) => x - 0.1);
  return { ep, i, at, endOf, W, WE, cuts };
}

const shown = (ep: EpisodeSpec, w: string) => {
  const d = ep.display[norm(w)];
  return d ?? w.replace(/\.\.\.$/, "…");
};

/* ----------------------------------------------------------- pieces */

function Line({ t, tl, chunk, size, style, early = 0 }: { t: number; tl: T; chunk: Chunk; size: number; style?: React.CSSProperties; early?: number }) {
  const a = tl.i(chunk.from);
  const b = tl.i(chunk.to);
  const acc = new Set((chunk.accent ?? []).map(tl.i));
  const money = new Set((chunk.money ?? []).map(tl.i));
  const strike = chunk.strike ? tl.i(chunk.strike) : -1;
  const out = [];
  for (let k = a; k <= b; k++) {
    const text = shown(tl.ep, tl.ep.words[k].w);
    if (!text) continue;
    const s = tl.W[k] - early;
    const strikeP = k === strike ? ez(t, tl.WE[k] + 0.05, tl.WE[k] + 0.3, INOUT) : 0;
    out.push(
      <span key={k}>
        <Pop t={t} at={s} accent={acc.has(k) || money.has(k)} color={money.has(k) ? MONEY : undefined}>
          <span style={{ position: "relative", display: "inline-block", color: k === strike && strikeP > 0.5 ? GREY : undefined }}>
            {text}
            {k === strike && strikeP > 0 && (
              <span style={{ position: "absolute", left: "-4%", top: "52%", height: size * 0.11, width: `${108 * strikeP}%`, background: "#ff3b4e", borderRadius: size * 0.06, transform: "rotate(-4deg)" }} />
            )}
          </span>
        </Pop>{" "}
      </span>,
    );
  }
  return <div style={{ ...type(size), textAlign: "center", ...style }}>{out}</div>;
}

/** Captions of a scene: one chunk at a time, swapped on the next chunk's first word. */
function Captions({ t, tl, chunks, y, size = 96, until }: { t: number; tl: T; chunks: Chunk[]; y: number; size?: number; until: number }) {
  const starts = chunks.map((c) => tl.at(c.from) - 0.06);
  const k = starts.reduce((last, s, j) => (t >= s ? j : last), -1);
  if (k < 0) return null;
  const endAt = Math.min(k + 1 < chunks.length ? starts[k + 1] : Infinity, until);
  if (t >= endAt + 0.12) return null;
  const out = ez(t, endAt, endAt + 0.12, IN);
  return (
    <div style={{ position: "absolute", left: 70, right: 120, top: y, opacity: 1 - out, transform: `translate3d(0, ${-out * 30}px, 0)`, zIndex: 70 }}>
      <Line t={t} tl={tl} chunk={chunks[k]} size={size} />
    </div>
  );
}

/** Dollar bills tumbling down. */
function Bills({ t, from, n = 22, seed = 1, until = Infinity }: { t: number; from: number; n?: number; seed?: number; until?: number }) {
  if (t < from || t > until + 2.5) return null;
  const k = t - from;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const r = (m: number) => ((Math.sin((i + 1) * 12.9898 * m + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
        const delay = r(1) * 0.9;
        const life = k - delay;
        if (life < 0) return null;
        const x = r(2) * 1180 - 50 + Math.sin(life * (1.5 + r(3) * 2) + i) * 60;
        const y = -160 + life * (650 + r(4) * 500) + life * life * 120;
        if (y > 2000) return null;
        const flip = Math.cos(life * (3 + r(5) * 5) + i);
        const rot = r(6) * 360 + life * (r(7) - 0.5) * 240;
        const s = 0.75 + r(8) * 0.6;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 230 * s, height: 104 * s, transform: `rotate(${rot}deg) scaleY(${flip.toFixed(3)})`, opacity: 1 - ez(t, until, until + 0.4), zIndex: 50 }}>
            <svg width="100%" height="100%" viewBox="0 0 230 104">
              <rect x="1" y="1" width="228" height="102" rx="10" fill="#7fd19b" stroke="#2f8f58" strokeWidth="3" />
              <rect x="12" y="12" width="206" height="80" rx="6" fill="none" stroke="#3fa76a" strokeWidth="2.5" />
              <circle cx="115" cy="52" r="30" fill="#b6ebc6" stroke="#2f8f58" strokeWidth="2.5" />
              <text x="115" y="66" textAnchor="middle" fontFamily="Geist, sans-serif" fontWeight="800" fontSize="40" fill="#1d6b40">$</text>
              <circle cx="40" cy="52" r="9" fill="#3fa76a" />
              <circle cx="190" cy="52" r="9" fill="#3fa76a" />
            </svg>
          </div>
        );
      })}
    </>
  );
}

function Counter({ t, from, value, prefix = "", suffix = "", size, color = INK, dur = 1.1 }: { t: number; from: number; value: number; prefix?: string; suffix?: string; size: number; color?: string; dur?: number }) {
  const p = ez(t, from, from + dur, Easing.bezier(0.12, 0.8, 0.2, 1));
  const pop = sp(t, from - 0.05, { damping: 11, stiffness: 240 });
  return (
    <div style={{ ...type(size, color), fontVariantNumeric: "tabular-nums", textAlign: "center", opacity: Math.min(1, pop * 2), transform: `scale(${lerp(0.6, 1, pop)})` }}>
      {prefix}
      {Math.round(value * p).toLocaleString("en-US")}
      {p > 0.98 ? suffix : ""}
    </div>
  );
}

function Card({ src, w, h, r = 40, style, children }: { src: string; w: number; h: number; r?: number; style?: React.CSSProperties; children?: React.ReactNode }) {
  return (
    <div style={{ position: "absolute", width: w, height: h, borderRadius: r, overflow: "hidden", boxShadow: "0 44px 100px rgba(20,30,70,0.26), 0 10px 26px rgba(20,30,70,0.16)", background: "#dfe3ea", ...style }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {children}
    </div>
  );
}

/* --------------------------------------------------------- 1. hook */

function Hook({ t, tl }: { t: number; tl: T }) {
  const { ep } = tl;
  const b = tl.cuts[0];
  const tMil = tl.at(ep.hook.lines[2].from);
  const tWhy = tl.at(ep.hook.lines[3].from);
  const fan = sp(t + 0.22, 0, { damping: 13, stiffness: 120 });
  const punch = sp(t, tWhy - 0.05, { damping: 12, stiffness: 200 });
  const sizes = [104, 104, 230, 72];
  const tops = [190, 300, 400, 650];
  return (
    <Scene t={t} a={0} b={b}>
      {ep.hook.lines.map((c, k) => (
        <div key={k} style={{ position: "absolute", left: 60, right: 60, top: tops[k], zIndex: 60 }}>
          <Line t={t} tl={tl} chunk={c} size={sizes[k]} early={k < 2 ? 0.28 : 0.04} style={k === 3 ? { color: GREY } : undefined} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, top: ep.mascot ? 700 : 800, width: 1080, height: 700, perspective: 1600 }}>
        {ep.hook.cards.map((k, j) => {
          const o = j - 1;
          const lift = j === 1 ? 1 : 0;
          return (
            <Card
              key={k}
              src={hd(k)}
              w={560}
              h={315}
              r={34}
              style={{
                left: 540 - 280,
                top: 190,
                zIndex: 10 + lift,
                opacity: Math.min(1, fan * 2),
                transform: `translate3d(${o * lerp(0, 290, fan)}px, ${Math.abs(o) * lerp(0, 60, fan) - punch * 20 * lift}px, ${lift * 60}px) rotate(${o * lerp(0, 11, fan) + Math.sin(t * 1.3 + j) * 1.2}deg) scale(${lerp(0.3, 1, fan) * (1 + punch * 0.06 * (lift ? 1 : -0.4))})`,
              }}
            />
          );
        })}
      </div>
      <Bills t={t} from={0} n={8} seed={3} until={b} />
      <Bills t={t} from={tMil - 0.05} n={26} seed={7} until={b} />
      <Ring t={t} at={tMil} x={540} y={560} color={MONEY} size={700} />
    </Scene>
  );
}

/* ----------------------------------------------- 2. one case each */

function Case({ t, tl, c, n, a, b }: { t: number; tl: T; c: CaseSpec; n: number; a: number; b: number }) {
  const swapAt = c.swaps.map((s) => tl.at(s) - 0.12);
  const cur = swapAt.filter((s) => t >= s).length;
  const sw = cur > 0 ? ez(t, swapAt[cur - 1], swapAt[cur - 1] + 0.3, INOUT) : 1;
  const chip = sp(t, a + 0.15, { damping: 14, stiffness: 200 });
  const badge = sp(t, a + 0.05, { damping: 9, stiffness: 220 });
  const tStat = tl.at(c.stat.at);
  const statIn = ez(t, tStat - 0.05, tStat + 0.25);
  const tStamp = c.stamp ? tl.at(c.stamp.at) : Infinity;
  const stamp = sp(t, tStamp - 0.03, { damping: 10, stiffness: 320 });
  const W = 940;
  const H = 529;
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 70, top: 210, width: W, height: H, transform: `rotate(${lerp(-4, -1.5, Math.min(1, sp(t, a, { damping: 14, stiffness: 150 })))}deg)` }}>
        {c.thumbs.map((k, j) => {
          const vis = j === cur ? 1 : j === cur - 1 ? 1 : 0;
          if (!vis) return null;
          const p = j === cur ? (cur === 0 ? 1 : sw) : 1 - sw;
          const x = j === cur ? (1 - p) * 1000 : -(1 - p) * 1000;
          const blur = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * 14;
          return (
            <Card key={k} src={hd(k)} w={W} h={H} style={{ left: 0, top: 0, transform: `translate3d(${x}px,0,0) scale(${1.02 + (t - a) * 0.012})`, filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined }} />
          );
        })}
        {/* countdown badge */}
        <div style={{ position: "absolute", right: -18, top: -40, width: 150, height: 150, borderRadius: 34, background: INK, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 24px 50px rgba(0,0,0,0.3)", transform: `rotate(${lerp(30, 8, Math.min(1, badge))}deg) scale(${lerp(0.2, 1, badge)})`, zIndex: 5 }}>
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 104, color: LIME, letterSpacing: "-0.06em" }}>{n}</span>
        </div>
        {/* name chip */}
        <div style={{ position: "absolute", left: 30, bottom: -46, height: 100, padding: "0 34px 0 14px", borderRadius: 26, background: "#fff", display: "flex", alignItems: "center", gap: 18, boxShadow: "0 20px 44px rgba(20,30,70,0.2)", opacity: Math.min(1, chip * 1.6), transform: `translate3d(${(1 - Math.min(1, chip)) * -80}px,0,0)`, zIndex: 5 }}>
          <Img src={icon(c.universeId)} style={{ width: 72, height: 72, borderRadius: 18 }} />
          <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 46, letterSpacing: "-0.04em", color: INK }}>{c.name}</span>
        </div>
        {/* stamp */}
        {c.stamp && t >= tStamp - 0.03 && (
          <div style={{ position: "absolute", right: 30, bottom: 40, padding: "14px 30px", borderRadius: 18, border: `7px solid ${LIME}`, background: INK, fontFamily: SANS, fontWeight: 800, fontSize: 58, letterSpacing: "-0.035em", color: LIME, opacity: Math.min(1, stamp * 2), transform: `rotate(${lerp(-20, -7, Math.min(1, stamp))}deg) scale(${lerp(2.4, 1, stamp)})`, zIndex: 6 }}>
            {c.stamp.text}
          </div>
        )}
      </div>
      <Captions t={t} tl={tl} chunks={c.captions} y={ep_cap(tl)} until={b} />
      {t >= tStat - 0.05 && (
        <div style={{ position: "absolute", left: 40, right: 40, top: tl.ep.mascot ? 1030 : 1150, opacity: statIn, zIndex: 60 }}>
          <Counter t={t} from={tStat} value={c.stat.value} prefix={c.stat.prefix} suffix={c.stat.suffix} size={c.stat.value > 1e9 ? 128 : 150} color={c.stat.money ? MONEY : INK} />
          <div style={{ marginTop: 14, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 46, letterSpacing: "-0.03em", color: "#3a3e45" }}>{c.stat.label}</div>
          <div style={{ marginTop: 12, textAlign: "center", fontFamily: SANS, fontWeight: 550, fontSize: 28, color: "#9aa0a8" }}>Source: {c.stat.source}</div>
        </div>
      )}
      {c.stat.money && <Bills t={t} from={tStat - 0.05} n={16} seed={n * 5} until={b} />}
      <Ring t={t} at={tStat} x={540} y={tl.ep.mascot ? 1120 : 1240} color={c.stat.money ? MONEY : BLUE} size={600} />
    </Scene>
  );
}

/* ------------------------------------------------- 3. the pattern */

function rise(k: number) {
  return [lerp(70, 1010, k), 1440 - Math.pow(k, 1.9) * 560 - Math.sin(k * 13) * 26 * (1 - k)] as const;
}

function Pattern({ t, tl, a, b }: { t: number; tl: T; a: number; b: number }) {
  const { ep } = tl;
  const tRide = tl.at(ep.pattern.ride) - 0.05;
  const ride = ez(t, tRide, tRide + 0.6, INOUT);
  const draw = ez(t, tRide - 0.1, tl.endOf(ep.pattern.captions[1].to), Easing.bezier(0.35, 0, 0.25, 1));
  const n = Math.max(2, Math.round(draw * 80));
  const pts = Array.from({ length: n }, (_, k) => rise((k / 79) * 1));
  const path = pts.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const head = pts[pts.length - 1];
  const cases = ep.cases;
  const spots = [0.34, 0.55, 0.74];
  return (
    <Scene t={t} a={a} b={b}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="pat-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={BLUE} stopOpacity="0.16" />
            <stop offset="1" stopColor={BLUE} stopOpacity="0" />
          </linearGradient>
        </defs>
        {draw > 0 && (
          <>
            <path d={`${path} L${head[0]},1500 L70,1500 Z`} fill="url(#pat-fill)" />
            <path d={path} fill="none" stroke={BLUE} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={head[0]} cy={head[1]} r={18} fill={BLUE} />
          </>
        )}
      </svg>
      {cases.map((c, k) => {
        const pin = sp(t, a + 0.05 + k * 0.08, { damping: 12, stiffness: 220 });
        const tCatch = tRide + 0.15 + k * 0.12;
        const go = ez(t, tCatch, tCatch + 0.5, Easing.bezier(0.5, 0, 0.2, 1.2));
        const [sx, sy] = rise(spots[k]);
        const x0 = 270 + k * 270;
        const y0 = 340;
        const reached = draw >= spots[k];
        const x = lerp(x0, sx, go);
        const y = lerp(y0, sy - 120, go);
        const s = lerp(1, 0.78, ride);
        return (
          <div key={c.universeId}>
            <Img src={icon(c.universeId)} style={{ position: "absolute", left: x - 110 * s, top: y - 110 * s, width: 220 * s, height: 220 * s, borderRadius: 52 * s, boxShadow: "0 30px 60px rgba(20,30,70,0.28)", opacity: Math.min(1, pin * 2), transform: `scale(${lerp(0.4, 1, pin)}) rotate(${(k - 1) * 6 * (1 - go)}deg)`, zIndex: 30 }} />
            {reached && go > 0.9 && <div style={{ position: "absolute", left: sx - 16, top: sy - 16, width: 32, height: 32, borderRadius: 16, background: LIME, border: `6px solid ${INK}`, zIndex: 31 }} />}
            <Ring t={t} at={tCatch + 0.45} x={sx} y={sy} color={BLUE} size={240} />
          </div>
        );
      })}
      <Captions t={t} tl={tl} chunks={ep.pattern.captions} y={590} size={104} until={b} />
    </Scene>
  );
}

/* ---------------------------------------------- 4. product moment */

function Product({ t, tl, a, b }: { t: number; tl: T; a: number; b: number }) {
  const { ep } = tl;
  const P = { x: 90, y: 230, w: 900, h: 760 };
  const tBuild = tl.at(ep.product.build) - 0.1;
  const ptr = ez(t, tBuild - 0.55, tBuild - 0.1, INOUT);
  const press = t >= tBuild - 0.04 && t < tBuild + 0.14 ? 1 : 0;
  const ver = sp(t, tBuild + 0.15, { damping: 14, stiffness: 170 });
  const rowY = (k: number) => 190 + k * 180;
  const btnX = P.w - 40 - 160;
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, borderRadius: 44, background: "#0b0c0f", boxShadow: "0 50px 110px rgba(20,30,70,0.28)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 44, top: 40, display: "flex", alignItems: "center", gap: 16 }}>
          <LogoMark size={56} />
          <span style={{ fontFamily: SANS, fontSize: 42, fontWeight: 700, letterSpacing: "-0.04em", color: "#f3f4f6" }}>risebrick</span>
        </div>
        <Tag dark={false} style={{ right: 40, top: 46, background: "rgba(255,255,255,0.1)", color: "#aeb3ba" }}>
          Demo
        </Tag>
        <div style={{ position: "absolute", left: 44, top: 128, fontFamily: SANS, fontSize: 32, fontWeight: 650, color: "#8b9098" }}>Climbing right now</div>
        {ep.product.rows.map((r, k) => {
          const rin = sp(t, a + 0.15 + k * 0.08, { damping: 15, stiffness: 210 });
          const hot = k === 0 ? ez(t, tBuild - 0.5, tBuild - 0.2) : 0;
          return (
            <div key={r.universeId} style={{ position: "absolute", left: 30, right: 30, top: rowY(k), height: 160, borderRadius: 26, background: "#121418", border: `2px solid ${hot ? `rgba(166,255,77,${0.55 * hot})` : "#1f2227"}`, opacity: Math.min(1, rin * 1.5), transform: `translate3d(0, ${(1 - Math.min(1, rin)) * 70}px, 0)` }}>
              <Img src={icon(r.universeId)} style={{ position: "absolute", left: 20, top: 20, width: 120, height: 120, borderRadius: 28 }} />
              <div style={{ position: "absolute", left: 164, top: 34, right: 220, fontFamily: SANS, fontSize: 36, fontWeight: 700, color: "#f3f4f6", letterSpacing: "-0.03em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
              <div style={{ position: "absolute", left: 164, top: 86, display: "flex", alignItems: "center", gap: 10, fontFamily: SANS, fontSize: 30, fontWeight: 600, color: "#8b9098" }}>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <path d="M4 17 L10 11 L14 14 L20 7" fill="none" stroke={LIME} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M15 7 H20 V12" fill="none" stroke={LIME} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {r.visits}
              </div>
              <div style={{ position: "absolute", left: btnX - 30, top: 42, width: 160, height: 76, borderRadius: 18, background: LIME, color: "#0b1404", fontFamily: SANS, fontWeight: 800, fontSize: 32, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "inset 0 -6px 0 #3f8a12", opacity: k === 0 ? 1 : 0.35, transform: `translateY(${k === 0 ? press * 4 : 0}px)` }}>
                Build
              </div>
            </div>
          );
        })}
      </div>
      {t > tBuild - 0.6 && t < tBuild + 0.4 && <Pointer x={lerp(960, P.x + btnX + 20, ptr)} y={lerp(1300, P.y + rowY(0) + 60, ptr)} press={press} opacity={ez(t, tBuild - 0.6, tBuild - 0.45) * (1 - ez(t, tBuild + 0.2, tBuild + 0.4))} />}
      <Ring t={t} at={tBuild} x={P.x + btnX + 50} y={P.y + rowY(0) + 80} color={LIME} size={220} />
      {t >= tBuild + 0.15 && (
        <div style={{ position: "absolute", left: 120, top: 560, width: 840, height: 473, opacity: Math.min(1, ver * 1.6), transform: `translate3d(0, ${(1 - Math.min(1, ver)) * 300}px, 0) rotate(${lerp(8, -2, Math.min(1, ver))}deg)`, zIndex: 40 }}>
          <Card src={staticFile("explainer/space.jpg")} w={840} h={473} r={36} style={{ left: 0, top: 0 }}>
            <Tag style={{ left: 22, bottom: 22 }}>Illustration</Tag>
          </Card>
          <div style={{ position: "absolute", left: 24, top: -40, padding: "14px 28px", borderRadius: 20, background: LIME, fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: "-0.035em", color: "#0b1404", boxShadow: "inset 0 -6px 0 #3f8a12, 0 16px 30px rgba(0,0,0,0.2)" }}>Your version</div>
        </div>
      )}
      <Burst t={t} at={tBuild + 0.2} x={540} y={800} n={20} z={45} />
      <Captions t={t} tl={tl} chunks={ep.product.captions} y={1130} until={b} />
    </Scene>
  );
}

/* ----------------------------------------------- 4b. comment for the link */

function Avatar({ size, children, bg = "#dfe2e7" }: { size: number; children?: React.ReactNode; bg?: string }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size, borderRadius: size / 2, background: bg, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {children ?? (
        <svg width={size} height={size} viewBox="0 0 40 40">
          <circle cx="20" cy="15" r="7" fill="#b3b8c0" />
          <path d="M6 38 C8 27 32 27 34 38 Z" fill="#b3b8c0" />
        </svg>
      )}
    </div>
  );
}

/** A comment field: the keyword is typed and sent, the creator replies with the link. */
function CommentCta({ t, tl, a, b }: { t: number; tl: T; a: number; b: number }) {
  const cta = tl.ep.cta!;
  const word = shown(tl.ep, tl.ep.words[tl.i(cta.keyword)].w).replace(/[^\p{L}\p{N}]/gu, "");
  const tType = tl.at(cta.keyword) + 0.02;
  const tSent = tl.endOf(cta.keyword) - 0.02;
  const tReply = tl.at(cta.send) - 0.05;
  const C = { x: 90, y: 640, w: 900, h: 700 };
  const card = sp(t, a, { damping: 16, stiffness: 190 });
  const sent = t >= tSent;
  const press = t >= tSent - 0.06 && t < tSent + 0.1 ? 1 : 0;
  const posted = sp(t, tSent, { damping: 14, stiffness: 230 });
  const reply = sp(t, tReply, { damping: 13, stiffness: 200 });
  const chip = sp(t, tReply + 0.22, { damping: 9, stiffness: 240 });
  const text = sent ? "" : typed(word, t, tType, tType + 0.4);
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: C.x, top: C.y, width: C.w, height: C.h, borderRadius: 44, background: "#ffffff", boxShadow: "0 50px 110px rgba(20,30,70,0.2)", border: "2px solid #eceef1", opacity: Math.min(1, card * 1.5), transform: `translate3d(0, ${(1 - Math.min(1, card)) * 160}px, 0)` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 34, textAlign: "center", fontFamily: SANS, fontSize: 32, fontWeight: 700, color: "#8b9098" }}>Comments</div>
        {/* your comment */}
        {sent && (
          <div style={{ position: "absolute", left: 44, top: 120, width: 800, height: 110, opacity: Math.min(1, posted * 2), transform: `translate3d(0, ${(1 - Math.min(1, posted)) * 110}px, 0)` }}>
            <Avatar size={88} />
            <div style={{ position: "absolute", left: 112, top: 2, fontFamily: SANS, fontSize: 28, fontWeight: 650, color: "#8b9098" }}>You</div>
            <div style={{ position: "absolute", left: 112, top: 38, ...type(54) }}>{word}</div>
          </div>
        )}
        {/* the reply with the link */}
        {t >= tReply && (
          <div style={{ position: "absolute", left: 130, top: 270, width: 730, height: 260, opacity: Math.min(1, reply * 2), transform: `translate3d(0, ${(1 - Math.min(1, reply)) * 90}px, 0) scale(${lerp(0.92, 1, Math.min(1, reply))})`, transformOrigin: "0 0" }}>
            <Avatar size={88} bg={INK}>
              <LogoMark size={60} />
            </Avatar>
            <div style={{ position: "absolute", left: 112, top: 2, display: "flex", alignItems: "center", gap: 12, fontFamily: SANS, fontSize: 28, fontWeight: 700, color: INK }}>
              risebrick
              <span style={{ padding: "4px 12px", borderRadius: 8, background: "#eef1f5", fontSize: 22, fontWeight: 650, color: "#5b6068" }}>Creator</span>
            </div>
            <div style={{ position: "absolute", left: 112, top: 44, fontFamily: SANS, fontSize: 40, fontWeight: 650, letterSpacing: "-0.03em", color: INK }}>Here's your link:</div>
            <div style={{ position: "absolute", left: 112, top: 112, padding: "20px 32px", borderRadius: 24, background: LIME, display: "flex", alignItems: "center", gap: 18, fontFamily: SANS, fontSize: 50, fontWeight: 800, letterSpacing: "-0.04em", color: "#0b1404", boxShadow: "inset 0 -7px 0 #3f8a12, 0 18px 34px rgba(60,120,20,0.25)", opacity: Math.min(1, chip * 2), transform: `scale(${lerp(0.5, 1, chip)})`, transformOrigin: "0 50%" }}>
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#0b1404" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
                <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
              </svg>
              {cta.link}
            </div>
          </div>
        )}
        {/* the field */}
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 30, height: 116, borderRadius: 58, background: "#f2f3f5", border: `3px solid ${t >= tType && !sent ? BLUE : "#e6e8eb"}` }}>
          <div style={{ position: "absolute", left: 40, top: 0, bottom: 0, display: "flex", alignItems: "center", fontFamily: SANS, fontSize: 48, fontWeight: 700, letterSpacing: "-0.03em", color: text ? INK : "#a3a8b0" }}>
            {text || (t < tType || sent ? "Add comment..." : "")}
            {t >= tType && !sent && <span style={{ display: "inline-block", width: 4, height: 54, marginLeft: 4, background: BLUE, opacity: caret(t) ? 1 : 0 }} />}
          </div>
          <div style={{ position: "absolute", right: 14, top: 14, width: 88, height: 88, borderRadius: 44, background: text || press ? BLUE : "#cfd3d9", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${press ? 0.86 : 1})` }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5" />
              <path d="M5 12l7-7 7 7" />
            </svg>
          </div>
        </div>
      </div>
      <Ring t={t} at={tSent} x={C.x + C.w - 74} y={C.y + C.h - 88} color={BLUE} size={200} />
      <Ring t={t} at={tReply + 0.22} x={C.x + 130 + 112 + 220} y={C.y + 270 + 160} color={LIME} size={300} />
      <Burst t={t} at={tReply + 0.25} x={C.x + 460} y={C.y + 430} n={22} z={45} />
      <Captions t={t} tl={tl} chunks={cta.captions} y={250} size={110} until={b} />
    </Scene>
  );
}

/* -------------------------------------------------- 5. the question */

function Outro({ t, tl, a }: { t: number; tl: T; a: number }) {
  const { ep } = tl;
  const end = ep.end;
  const loop = ez(t, end - 0.35, end, Easing.bezier(0.6, 0, 0.9, 0.4));
  const slots = [...ep.cases.map((c) => hd(c.thumbs[0])), null];
  const tQ = tl.at(ep.outro.lines[0].from);
  const nL = ep.outro.lines.length;
  const typing = Math.floor(t * 5) % 3;
  return (
    <Scene t={t} a={a} b={end} last>
      <div style={{ position: "absolute", left: 50, right: 50, top: 170, opacity: 1 - loop }}>
        {ep.outro.lines.map((c, k) => (
          <Line key={k} t={t} tl={tl} chunk={c} size={k === nL - 1 ? 190 : 104} style={{ marginTop: k ? 8 : 0, lineHeight: k === nL - 1 ? 0.9 : undefined }} />
        ))}
      </div>
      {slots.map((src, k) => {
        const p = sp(t, a + 0.1 + k * 0.07, { damping: 13, stiffness: 200 });
        const cx = k % 2 === 0 ? 300 : 780;
        const cy = (k < 2 ? 960 : 1230) - (ep.mascot ? 120 : 0);
        const x = lerp(cx, 540, loop);
        const y = lerp(cy, 1100, loop);
        const s = lerp(1, 0.55, loop);
        const style: React.CSSProperties = { left: x - 215, top: y - 121, opacity: Math.min(1, p * 2), transform: `scale(${lerp(0.5, 1, p) * s}) rotate(${(k % 2 ? 1 : -1) * lerp(6, 2, Math.min(1, p))}deg)` };
        if (src) return <Card key={k} src={src} w={430} h={242} r={28} style={style} />;
        const q = sp(t, tQ, { damping: 9, stiffness: 200 });
        return (
          <div key={k} style={{ position: "absolute", width: 430, height: 242, borderRadius: 28, border: `5px dashed ${BLUE}`, background: "rgba(29,99,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", ...style }}>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 200, color: BLUE, lineHeight: 1, transform: `scale(${lerp(0.4, 1, q) * (1 + Math.sin(t * 7) * 0.04)})` }}>?</span>
          </div>
        );
      })}
      {/* comment bubble (the mascot asks instead when there is one) */}
      {!ep.mascot && <div style={{ position: "absolute", left: 540 - 140, top: 1395, width: 280, height: 110, borderRadius: 55, background: INK, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, opacity: ez(t, tQ + 0.2, tQ + 0.45) * (1 - loop), transform: `scale(${lerp(0.6, 1, sp(t, tQ + 0.2, { damping: 11, stiffness: 220 }))})` }}>
        {[0, 1, 2].map((d) => (
          <div key={d} style={{ width: 22, height: 22, borderRadius: 11, background: d === typing ? LIME : "#5b6068", transform: `translateY(${d === typing ? -6 : 0}px)` }} />
        ))}
        <div style={{ position: "absolute", left: 60, bottom: -18, width: 0, height: 0, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `22px solid ${INK}` }} />
      </div>}
    </Scene>
  );
}

/* ------------------------------------------------------------ mascot */

const ep_cap = (tl: T) => (tl.ep.mascot ? 800 : 860);

/** where the character stands (shared with the Blender side: mascot/gen_anim.py) */
const PRESET = PRESETS.presets as Record<MascotPreset, { cx: number; foot: number; h: number }>;

function Mascot({ t, tl }: { t: number; tl: T }) {
  const m = tl.ep.mascot;
  if (!m) return null;
  const lay = m.layout.map(([c, p]) => ({ at: c === null ? 0 : tl.at(c) - 0.15, p: PRESET[p] }));
  const k = lay.reduce((last, l, j) => (t >= l.at ? j : last), 0);
  const cur = lay[k].p;
  const prev = lay[Math.max(0, k - 1)].p;
  const u = k === 0 ? 1 : sp(t, lay[k].at, { damping: 16, stiffness: 120 });
  const h = lerp(prev.h, cur.h, u);
  const cx = lerp(prev.cx, cur.cx, u);
  const foot = lerp(prev.foot, cur.foot, u);
  const w = h * PRESETS.aspect;
  const left = cx - PRESETS.bodyX * w;
  const top = foot - PRESETS.hemY * h;
  const fr = Math.min(m.frames, Math.max(1, Math.floor(t * m.fps) + 1));
  return (
    <>
      {m.pointer?.beams.map((b, i) => (
        <Beam key={i} t={t} b={b} tips={m.pointer!.tips[b.side]} fps={m.fps} place={(p) => [left + p[0] * w, top + p[1] * h]} />
      ))}
      <Img
        src={staticFile(`${m.dir}/m_${String(fr).padStart(4, "0")}.png`)}
        style={{ position: "absolute", left, top, width: w, height: h, zIndex: 55, pointerEvents: "none" }}
      />
    </>
  );
}

/** dashed line from the index fingertip to what he points at, plus a ring on the target */
function Beam({ t, b, tips, fps, place }: { t: number; b: MascotPointer["beams"][number]; tips: number[][]; fps: number; place: (p: number[]) => number[] }) {
  if (t < b.from - 0.05 || t > b.to + 0.4) return null;
  // the frame shown is floor(t * fps); blend towards the next one so the line moves at 60 fps
  const x = Math.min(tips.length - 1, Math.max(0, t * fps));
  const i = Math.floor(x);
  const j = Math.min(tips.length - 1, i + 1);
  const tip = place([lerp(tips[i][0], tips[j][0], x - i), lerp(tips[i][1], tips[j][1], x - i)]);
  const [tx, ty] = b.at;
  const dx = tx - tip[0];
  const dy = ty - tip[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const a = [tip[0] + ux * 26, tip[1] + uy * 26];
  const grow = ez(t, b.from, b.from + 0.28, INOUT);
  const gone = ez(t, b.to, b.to + 0.25);
  const reach = Math.max(0, len - 26 - 58) * grow;
  const e = [a[0] + ux * reach, a[1] + uy * reach];
  const ring = sp(t, b.from + 0.2, { damping: 12, stiffness: 200 });
  const op = 1 - gone;
  const flow = -(t - b.from) * 90;
  const line = `M ${a[0]} ${a[1]} L ${e[0]} ${e[1]}`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, zIndex: 54, pointerEvents: "none", opacity: op }}>
      <path d={line} stroke={INK} strokeWidth={13} strokeLinecap="round" strokeDasharray="2 26" strokeDashoffset={flow} fill="none" />
      <path d={line} stroke={LIME} strokeWidth={7} strokeLinecap="round" strokeDasharray="2 26" strokeDashoffset={flow} fill="none" />
      <circle cx={tx} cy={ty} r={lerp(20, 52, ring)} fill="none" stroke={INK} strokeWidth={9} opacity={Math.min(1, ring * 1.4)} />
      <circle cx={tx} cy={ty} r={lerp(20, 52, ring)} fill="none" stroke={LIME} strokeWidth={5} opacity={Math.min(1, ring * 1.4)} />
      <circle cx={tx} cy={ty} r={lerp(52, 92, ez(t, b.from + 0.2, b.from + 0.8))} fill="none" stroke={LIME} strokeWidth={4} opacity={(1 - ez(t, b.from + 0.2, b.from + 0.8)) * 0.9} />
    </svg>
  );
}

/* ------------------------------------------------------- camera + sound */

function camera(t: number, tl: T) {
  const { ep } = tl;
  const punches = [
    tl.at(ep.hook.lines[2].from),
    ...ep.cases.flatMap((c) => [tl.at(c.stat.at), ...(c.stamp ? [tl.at(c.stamp.at)] : [])]),
    tl.at(ep.pattern.ride),
    tl.at(ep.product.build),
    ...(ep.cta ? [tl.at(ep.cta.keyword), tl.at(ep.cta.send)] : []),
    tl.at(ep.outro.lines[ep.outro.lines.length - 2].to),
  ];
  let s = 1;
  let x = 0;
  let y = 0;
  for (const p of punches) {
    if (t < p) continue;
    s += 0.045 * Math.exp(-(t - p) * 7) * Math.min(1, (t - p) * 30);
    if (t < p + 0.35) {
      const k = 1 - (t - p) / 0.35;
      const fr = (t - p) * 60;
      x += Math.sin(fr * 2.3) * 12 * k * k;
      y += Math.cos(fr * 2.9) * 9 * k * k;
    }
  }
  return { s, x, y };
}

function Sound({ tl }: { tl: T }) {
  const { ep } = tl;
  const fx: { at: number; file: string; volume: number }[] = [
    { at: 0, file: "whoosh", volume: 0.4 },
    { at: tl.at(ep.hook.lines[2].from) - 0.03, file: "impact", volume: 0.5 },
    ...tl.cuts.map((c) => ({ at: c - 0.06, file: "whoosh", volume: 0.42 })),
    ...ep.cases.flatMap((c) => [
      ...Array.from({ length: 8 }, (_, k) => ({ at: tl.at(c.stat.at) + k * 0.12, file: "tick", volume: 0.16 })),
      ...c.swaps.map((s) => ({ at: tl.at(s) - 0.14, file: "whoosh", volume: 0.3 })),
      ...(c.stamp ? [{ at: tl.at(c.stamp.at) - 0.04, file: "impact", volume: 0.45 }] : []),
    ]),
    { at: tl.at(ep.pattern.captions[0].strike ?? ep.pattern.at) + 0.3, file: "click", volume: 0.5 },
    { at: tl.at(ep.pattern.ride), file: "whoosh-long", volume: 0.35 },
    { at: tl.at(ep.product.build) - 0.12, file: "click", volume: 0.7 },
    { at: tl.at(ep.product.build) + 0.15, file: "whoosh", volume: 0.35 },
    ...(ep.cta
      ? [
          ...Array.from({ length: 4 }, (_, k) => ({ at: tl.at(ep.cta!.keyword) + 0.05 + k * 0.1, file: `key-${k + 1}`, volume: 0.4 })),
          { at: tl.endOf(ep.cta.keyword) - 0.06, file: "click", volume: 0.6 },
          { at: tl.at(ep.cta.send) - 0.08, file: "whoosh", volume: 0.3 },
          { at: tl.at(ep.cta.send) + 0.17, file: "impact", volume: 0.35 },
        ]
      : []),
    { at: ep.end - 0.4, file: "whoosh-long", volume: 0.35 },
  ];
  return (
    <>
      <Sequence from={f(ep.vo)} layout="none">
        <Audio src={staticFile(ep.voice)} />
      </Sequence>
      <Audio src={staticFile(ep.beat)} volume={0.24} />
      {fx.map((s, k) => (
        <Sequence key={k} from={Math.max(0, f(s.at))} durationInFrames={f(2.4)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </>
  );
}

/* --------------------------------------------------------------- main */

export function MoneyShort({ episode = "ep1" }: { episode?: string }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const ep = EPISODES[episode];
  const tl = timeline(ep);
  const cam = camera(t, tl);
  const nCases = ep.cases.length;
  const tPattern = tl.cuts[nCases];
  const tProduct = tl.cuts[nCases + 1];
  const tCta = ep.cta ? tl.cuts[nCases + 2] : null;
  const tOutro = tl.cuts[nCases + (ep.cta ? 3 : 2)];
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.s})` }}>
        <Hook t={t} tl={tl} />
        {ep.cases.map((c, k) => (
          <Case key={c.universeId} t={t} tl={tl} c={c} n={k + 1} a={tl.cuts[k]} b={tl.cuts[k + 1]} />
        ))}
        <Pattern t={t} tl={tl} a={tPattern} b={tProduct} />
        <Product t={t} tl={tl} a={tProduct} b={tCta ?? tOutro} />
        {tCta !== null && <CommentCta t={t} tl={tl} a={tCta} b={tOutro} />}
        <Outro t={t} tl={tl} a={tOutro} />
        <Mascot t={t} tl={tl} />
      </AbsoluteFill>
      <Sound tl={tl} />
    </AbsoluteFill>
  );
}
