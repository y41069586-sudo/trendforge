import type React from "react";
import { Island } from "./Island";
import { GREEN, MINER, RED_, VIOLET, film } from "./actors";
import { STEP_NAMES } from "./sceneHook";
import { Ask } from "./sceneOne";
import { RLogo } from "../guide/Guide";
import { Stamp } from "../ai/CreateWithAi";
import { BLUE, Brick, Burst, CH, CW, Check, Cursor, EDGE, GLIDE, GREY, IN, INK, INOUT, In, LIME, LIME_INK, Line, RED, SANS, Up, at, card, caret, clamp01, ez, lerp, pop, type } from "./kit";

const q = (w: string, n = 1) => at("end", w, n);
export const E = { way: q("So"), grind: q("Prompting") - 0.05, reveal: q("So", 2), one: q("You", 2), wait: q("Its"), six: q("Until"), ask: q("So", 3), sub: q("And", 5) };

/* ------------------------------------------------------------ that's the whole way */

export function WholeWay({ t }: { t: number }) {
  const P: [number, number][] = [[70, 700], [180, 400], [360, 106], [1320, 106], [1500, 400], [1610, 700]];
  return (
    <>
      {P.map(([x, y], i) => { const a = E.way + 0.1 + i * 0.16, k = pop(t, a, 150, 15); return <div key={i} style={{ position: "absolute", left: x, top: y + 8 * Math.sin(t * 1.8 + i), width: 240, textAlign: "center", opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * (i < 3 ? -300 : 300)).toFixed(1)}px) rotate(${((1 - k) * (i < 3 ? -60 : 60) + [-6, -4, -3, 3, 4, 6][i]).toFixed(2)}deg)` }}><Brick n={i + 1} size={176} style={{ margin: "0 auto" }} /><div style={{ marginTop: 20, ...type(50) }}>{STEP_NAMES[i]}</div></div>; })}
      <Burst t={t} at={q("works")} x={960} y={420} n={34} />
    </>
  );
}

/* ------------------------------------------------------------ but it takes days or weeks */

export function Grind({ t }: { t: number }) {
  const W: [string, number][] = [["Prompting", q("Prompting")], ["testing", q("testing")], ["fixing", q("fixing")], ["testing", q("testing", 2)]];
  const c = q("a"), days = q("days"), weeks = q("weeks");
  const cur = W.reduce((s, w, i) => (t > w[1] - 0.12 ? i : s), 0), turn = W.reduce((s, w, i) => s + (i ? GLIDE(clamp01((t - w[1] + 0.25) / 0.45)) : 0), 0) + ez(t, q("again") - 0.1, q("again") + 0.8, INOUT);
  const go = ez(t, c - 0.35, c + 0.55, INOUT);
  const n = 1 + 4 * ez(t, c + 0.3, days, INOUT) + 23 * ez(t, days + 0.15, weeks + 0.55, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: lerp(660, 90, go), top: lerp(360, 410, go), width: 600, height: 460, opacity: 1, transform: `scale(${lerp(1.25, 0.86, go).toFixed(4)})` }}>
        <svg width={600} height={460} viewBox="0 0 600 460" style={{ overflow: "visible" }}><g transform={`rotate(${(turn * 180).toFixed(2)} 300 230)`} fill="none" stroke={LIME} strokeWidth={34} strokeLinecap="round"><path d="M90 200A215 215 0 0 1 490 130" /><path d="M510 260A215 215 0 0 1 110 330" /><path d="M500 62v74h-76M100 398v-74h76" strokeLinejoin="round" /></g></svg>
        <div style={{ position: "absolute", left: -100, right: -100, top: 168 }}>{W.map(([w, a], i) => i === cur && <div key={i} style={{ textAlign: "center" }}><Line t={t} size={112} words={[[w.charAt(0).toUpperCase() + w.slice(1), a]]} /></div>)}</div>
      </div>
      {(() => { const k = pop(t, c - 0.15, 120, 18); return k > 0.01 && <div style={{ position: "absolute", left: 830, top: 130, width: 980, height: 820, ...card, borderRadius: 54, overflow: "hidden", opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * 260).toFixed(1)}px) rotate(${((1 - k) * 5).toFixed(2)}deg)` }}>
        <div style={{ height: 168, background: INK, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 54px", ...type(92, "#fff") }}><span>One game</span><span style={{ color: LIME, fontVariantNumeric: "tabular-nums" }}>Day {Math.floor(n)}</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 16, padding: "44px 48px" }}>{Array.from({ length: 28 }, (_, i) => { const u = clamp01(n - i); return <div key={i} style={{ height: 128, borderRadius: 24, background: "#f1f3f6", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", ...type(48, "#a4abb6") }}>{i + 1}{u > 0.01 && <svg width={96} height={96} viewBox="0 0 24 24" style={{ position: "absolute" }}><path d="M4 4 20 20M20 4 4 20" stroke={RED} strokeWidth={4} strokeLinecap="round" strokeDasharray={46} strokeDashoffset={46 * (1 - u)} pathLength={46} /></svg>}</div>; })}</div>
      </div>; })()}
      <div style={{ position: "absolute", left: 50, width: 720, top: 880 }}><Line t={t} size={100} words={[["Days,", days], ["or", q("or")], ["weeks", weeks, "slab"]]} /></div>
    </>
  );
}

/* ------------------------------------------------------------ the shortcut from the beginning opens */

export function Reveal({ t }: { t: number }) {
  const r = q("Risebrick"), s = q("shortcut"), why = q("why");
  const k = pop(t, E.reveal + 0.05, 130, 16), wob = 5 * Math.sin(t * 11) * ez(t, why - 0.1, r - 0.1) * (1 - ez(t, r - 0.05, r)), gone = ez(t, r - 0.22, r - 0.02, IN);
  return (
    <>
      <div style={{ position: "absolute", left: 1130, top: 190, width: 420, height: 420 }}>
        {gone < 1 && <div style={{ opacity: Math.min(1, k * 2) * (1 - gone), transform: `rotate(${((1 - k) * 160 + wob).toFixed(2)}deg) scale(${(1 + 0.1 * ez(t, why, r - 0.1) - 0.3 * gone).toFixed(4)})` }}><Brick n="?" size={420} /></div>}
        <div style={{ position: "absolute", inset: 0 }}><RLogo t={t} from={r - 0.12} size={420} /></div>
      </div>
      <Burst t={t} at={r} x={1340} y={400} n={44} />
      <div style={{ position: "absolute", left: 880, width: 920, top: 700 }}>
        {t < why - 0.02 + 0.35 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: 1 - ez(t, why - 0.05, why + 0.25, IN) }}><Line t={t} size={130} words={[["That", q("that")], ["shortcut", s, "slab"]]} /></div>}
        <Line t={t} size={190} words={[["Risebrick", r]]} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------ one prompt, the whole game */

export function OnePrompt({ t }: { t: number }) {
  const a = E.one, send = q("and", 2) - 0.02, one = q("One", 1), out = ez(t, one - 0.35, one + 0.25, INOUT), few = q("few");
  const txt = "A volcano island. Mine crystals. Run!";
  const P: [string, number][] = [["Map", q("map")], ["Scripts", q("scripts")], ["Shop", q("shop")], ["Menus", q("menus")]];
  const u = P.map(([, x]) => GLIDE(clamp01((t - x + 0.15) / 0.9)));
  const k = pop(t, a - 0.1, 130, 19);
  const cam = film(t, [[a - 1, { yaw: 30, zoom: 0.62, cx: 1400, cy: 640 }], [a - 0.9, { yaw: 60 }, 11]]);
  return (
    <>
      <div style={{ opacity: ez(t, send, send + 0.5) }}><Island t={t} w={CW} h={CH} cam={{ ...cam, zoom: 0.62, cx: 1400 + 110 * out }} world={{ disc: 1, land: u[0], volcano: u[0], palms: u[0], dock: u[0], crystals: u[1], shop: u[2], smoke: u[1], guys: [MINER, RED_, GREEN, VIOLET].map((l, i) => { const j = pop(t, P[1][1] + i * 0.12, 150, 16); return { ...l, x: [7, 5.4, 2.4, 8.6][i], y: [1.5, -1, 4.2, 2.8][i], z: 1 + (1 - j) * 8, k: Math.min(1, j * 2), face: 0.7 + i * 0.4, arms: out > 0.5 ? "up" as const : "down" as const }; }) }} /></div>
      {/* typed once */}
      <div style={{ position: "absolute", left: 100, top: 150, width: 860, ...card, borderRadius: 44, padding: "36px 44px 44px", boxSizing: "border-box", height: 330, opacity: Math.min(1, k * 2) * (1 - out), transform: `translate(${(-out * 300).toFixed(1)}px, ${((1 - k) * 110).toFixed(1)}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, ...type(44) }}><div style={{ width: 62, height: 62 }}><RLogo t={t} from={a - 0.2} size={62} /></div>Risebrick</div>
        <div style={{ ...type(70), letterSpacing: "-0.045em", lineHeight: 1.12, marginTop: 30, width: 640 }}>{txt.slice(0, Math.floor(clamp01((t - a - 0.1) / (send - a - 0.2)) * txt.length))}{t < send && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
        <div style={{ position: "absolute", right: 34, bottom: 34, width: 100, height: 100, borderRadius: 28, background: t > send ? LIME : INK, boxShadow: `inset 0 -9px 0 ${t > send ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(1 - 0.16 * Math.exp(-(((t - send) / 0.08) ** 2))).toFixed(4)})` }}><Up size={54} color={t > send ? LIME_INK : "#fff"} /></div>
      </div>
      {P.map(([s, x], i) => { const j = pop(t, x - 0.05, 170, 17); return j > 0.01 && <div key={s} style={{ position: "absolute", left: 100, top: 520 + i * 122, width: 460, height: 102, borderRadius: 28, background: INK, boxShadow: "inset 0 -8px 0 #000, 0 20px 40px rgba(15,20,40,0.2)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px 8px 34px", boxSizing: "border-box", ...type(60, "#fff"), opacity: Math.min(1, j * 2) * (1 - out), transform: `translateX(${((1 - j) * -140 - out * 300).toFixed(1)}px)` }}>{s}<Check size={58} /></div>; })}
      <div style={{ position: "absolute", left: 90, top: 190 }}>
        <Line t={t} align="left" size={132} words={[["One", one], ["prompt.", q("prompt")]]} />
        <Line t={t} align="left" size={132} words={[["Whole", q("whole", 3)], ["game.", q("game", 2)]]} style={{ marginTop: 18 }} />
        <Line t={t} align="left" size={132} words={[["A", few - 0.12], ["few", few], ["hours.", q("hours"), "slab"]]} style={{ marginTop: 26 }} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------ waitlist */

export function WaitlistScene({ t }: { t: number }) {
  const a = E.wait, not = q("not"), w = q("waitlist"), f = q("free"), url = q("risebrickcom");
  const k = pop(t, a, 130, 18), st = pop(t, q("out"), 260, 17), press = Math.exp(-(((t - w - 0.35) / 0.08) ** 2)), joined = ez(t, w + 0.35, w + 0.7, INOUT), u = "risebrick.com", n = Math.floor(clamp01((t - url + 0.05) / 0.85) * u.length);
  const big = pop(t, url - 0.1, 140, 17);
  return (
    <>
      <div style={{ position: "absolute", left: 890, top: 110, width: 930, height: 560, ...card, borderRadius: 54, textAlign: "center", opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * 220).toFixed(1)}px)` }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 34, marginTop: 58 }}><RLogo t={t} from={a} size={170} /><div style={type(128)}>Risebrick</div></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 262, display: "flex", justifyContent: "center" }}>{st > 0.01 && t > not && <Stamp k={st} size={82}>NOT OUT YET</Stamp>}</div>
        {(() => { const j = pop(t, q("join") - 0.1, 160, 17); return j > 0.01 && <div style={{ position: "absolute", left: 60, right: 60, bottom: 46, height: 120, borderRadius: 32, background: joined > 0.5 ? INK : LIME, boxShadow: `inset 0 -11px 0 ${joined > 0.5 ? "#000" : EDGE}, 0 24px 50px rgba(60,120,20,0.25)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 24, paddingBottom: 10, boxSizing: "border-box", ...type(68, joined > 0.5 ? "#fff" : LIME_INK), opacity: Math.min(1, j * 2), transform: `translateY(${((1 - j) * 60).toFixed(1)}px) scale(${(1 - 0.06 * press).toFixed(4)})` }}>{joined > 0.5 ? <><Check size={58} />You{"\u2019"}re on the list</> : t > f - 5 ? "Join the waitlist for free" : null}</div>; })()}
        <Cursor t={t} size={78} path={[[a + 0.5, 820, 640], [w + 0.35, 640, 470, true], [w + 1.1, 800, 620]]} />
      </div>
      {big > 0.01 && <div style={{ position: "absolute", left: 890, top: 726, width: 930, height: 190, borderRadius: 48, background: LIME, boxShadow: `inset 0 -16px 0 ${EDGE}, 0 34px 70px rgba(60,120,20,0.28)`, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 14, boxSizing: "border-box", ...type(132, LIME_INK), opacity: Math.min(1, big * 2), transform: `translateY(${((1 - big) * 110).toFixed(1)}px) scale(${lerp(0.8, 1, big).toFixed(4)})` }}>{u.slice(0, n)}{n < u.length && <span style={{ fontWeight: 400 }}>|</span>}</div>}
      <div style={{ position: "absolute", left: 890, width: 930, top: 950, textAlign: "center", fontFamily: SANS, fontSize: 28, fontWeight: 600, letterSpacing: "-0.01em", color: "#6d747f", opacity: ez(t, a + 0.3, a + 0.8) }}>Risebrick is 18+. Not affiliated with Roblox or Anthropic.</div>
    </>
  );
}

/* ------------------------------------------------------------ six steps and one sentence */

export function OneSentence({ t }: { t: number }) {
  const s = q("sentence"), txt = "Your idea", k = pop(t, q("one", 2) - 0.1, 150, 16);
  return (
    <>
      <div style={{ position: "absolute", left: 880, top: 130, width: 960, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "44px 0", justifyItems: "center" }}>{STEP_NAMES.map((n, i) => { const j = pop(t, q("got") + i * 0.12, 160, 15); return <div key={n} style={{ textAlign: "center", opacity: Math.min(1, j * 2), transform: `translateY(${((1 - j) * -170).toFixed(1)}px)` }}><Brick n={i + 1} size={160} style={{ margin: "0 auto" }} /><div style={{ ...type(46), marginTop: 16 }}>{n}</div></div>; })}</div>
      {k > 0.01 && <div style={{ position: "absolute", left: 890, top: 720, width: 930, height: 230, ...card, borderRadius: 48, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 120).toFixed(1)}px)`, boxShadow: `0 34px 80px rgba(15,20,40,0.16), 0 0 0 8px ${LIME}`, display: "flex", alignItems: "center", padding: "0 54px", boxSizing: "border-box", ...type(118) }}>{txt.slice(0, Math.floor(Math.max(0, t - s + 0.35) / 0.05))}{(t < s + 0.15 || caret(t)) && <span style={{ color: BLUE, fontWeight: 400 }}>|</span>}<div style={{ position: "absolute", right: 40, top: 54, width: 118, height: 118, borderRadius: 34, background: LIME, boxShadow: `inset 0 -11px 0 ${EDGE}`, display: "flex", alignItems: "center", justifyContent: "center" }}><Up size={64} color={LIME_INK} /></div></div>}
    </>
  );
}

/* ------------------------------------------------------------ question and end screen */

const IDEAS = ["A pizza shop that grows", "Race through a candy city", "A zoo on the moon", "Escape the giant cat"];
export function YourIdea({ t }: { t: number }) {
  const c = q("comments"), cols = ["#59b7ff", "#ff8a3d", "#8d5bff", "#1fb872"];
  return (
    <>
      <div style={{ position: "absolute", left: 890, top: 130 }}><Line t={t} align="left" size={130} words={[["What\u2019s", q("whats")], ["yours?", q("yours"), "slab"]]} /></div>
      {IDEAS.map((s, i) => { const a = q("Write") - 0.1 + i * 0.36, k = pop(t, a, 150, 17); return k > 0.01 && <div key={s} style={{ position: "absolute", left: 890, top: 372 + i * 146, height: 122, display: "flex", alignItems: "center", gap: 24, ...card, borderRadius: 34, padding: "0 40px 0 22px", opacity: Math.min(1, k * 2), transform: `translate(${((1 - k) * 160).toFixed(1)}px, ${(4 * Math.sin(t * 1.6 + i)).toFixed(1)}px)`, whiteSpace: "nowrap" }}><div style={{ width: 80, height: 80, borderRadius: 22, background: cols[i], position: "relative", flexShrink: 0 }}>{[21, 47].map((x) => <div key={x} style={{ position: "absolute", left: x, top: 26, width: 11, height: 17, borderRadius: 4, background: INK }} />)}<div style={{ position: "absolute", left: 27, top: 50, width: 26, height: 12, borderRadius: "0 0 14px 14px", background: INK }} /></div><div style={type(60)}>{s}</div></div>; })}
      <span style={{ display: "none" }}>{c}</span>
    </>
  );
}

/** calm end: right side stays free for the YouTube end screen (video on the picture, subscribe above it) */
export function EndCard({ t }: { t: number }) {
  const a = E.sub, k = pop(t, a, 120, 19), s = q("subscribe"), done = ez(t, s + 0.35, s + 0.65, INOUT), press = Math.exp(-(((t - s - 0.35) / 0.08) ** 2));
  const cam = film(t, [[a - 1, { yaw: 30, zoom: 0.86, at: [1, 1, 1.6], cx: 440, cy: 262 }], [a - 0.9, { yaw: 74 }, 16]]);
  const u = pop(t, q("next"), 150, 17);
  return (
    <>
      <div style={{ position: "absolute", left: 900, top: 120, display: "flex", alignItems: "center", gap: 36, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 80).toFixed(1)}px)` }}>
        <RLogo t={t} from={a} size={190} />
        <div><div style={{ ...type(92) }}>Risebrick</div><div style={{ marginTop: 14, display: "inline-block", padding: "14px 40px 24px", borderRadius: 26, background: done > 0.5 ? LIME : RED, boxShadow: `inset 0 -9px 0 ${done > 0.5 ? EDGE : "#b81c2d"}`, ...type(56, done > 0.5 ? LIME_INK : "#fff"), transform: `scale(${(1 - 0.09 * press).toFixed(4)})` }}>{done > 0.5 ? "Subscribed" : "Subscribe"}</div></div>
      </div>
      <Cursor t={t} size={80} path={[[a + 0.1, 1620, 520], [s + 0.35, 1330, 300, true], [s + 1.1, 1560, 420]]} />
      <Burst t={t} at={s + 0.4} x={1290} y={270} n={26} />
      <div style={{ position: "absolute", left: 900, top: 400, width: 880, height: 495, borderRadius: 44, overflow: "hidden", boxShadow: `0 40px 90px rgba(15,20,40,0.2), 0 0 0 9px ${LIME}`, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 140).toFixed(1)}px)` }}><Island t={t} w={880} h={495} cam={cam} world={{ sea: "full", sun: 1, guys: [{ ...MINER, x: 7, y: 1.5, face: 0.8, arms: "up" }, { ...RED_, x: 8.4, y: 2.5, face: 0.9, arms: "up" }] }} /></div>
      <div style={{ position: "absolute", left: 900, width: 880, top: 922, textAlign: "center", ...type(62), opacity: Math.min(1, u * 2), transform: `translateY(${((1 - u) * 40).toFixed(1)}px)` }}>risebrick.com</div>
    </>
  );
}
void [GREY, In, Ask, RED];
export type { React };
