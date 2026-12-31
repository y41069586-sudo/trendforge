import type React from "react";
import { Island } from "./Island";
import { CRYSTALS, type World } from "./island";
import { GREEN, MINER, ORANGE, RED_, VIOLET, along, deck, film, screen, walker } from "./actors";
import { PICK } from "./sceneHook";
import { Chapter, STARTS } from "./sceneOne";
import { AssistantIcon, BLUE, Brick, Burst, CH, CW, Check, ClaudeIcon, Cursor, EDGE, GLIDE, GREY, IN, INK, INOUT, In, LIME, LIME_INK, Line, OUT, PlayTri, RED, SANS, Skeptic, StudioIcon, Up, Win, at, card, caret, clamp01, ez, lerp, pop, track, type } from "./kit";

const q3 = (w: string, n = 1) => at("s3", w, n), q4 = (w: string, n = 1) => at("s4", w, n), q5 = (w: string, n = 1) => at("s5", w, n), q6 = (w: string, n = 1) => at("s6", w, n);
export const A3 = { ten: q3("Because"), build: q3("So"), save: q3("And", 4), great: q3("Its") };
export const A4 = { run: q4("volcano") - 0.05, sceptic: q4("See") - 0.3, report: q4("Dont"), trick: q4("And", 3), auto: q4("Because"), loop: q4("So"), last: q4("But") };
export const A5 = { dull: q5("Okay"), alive: q5("Light"), same: q5("Same"), save: q5("And", 4) };
export const A6 = { pub: q6("Click"), watch: q6("Then", 3), rel: q6("And", 2) };
const chip = (bg = LIME, ed = EDGE): React.CSSProperties => ({ padding: "14px 40px 26px", borderRadius: 26, background: bg, boxShadow: `inset 0 -10px 0 ${ed}, 0 20px 40px rgba(15,20,40,0.18)`, whiteSpace: "nowrap" });
/** picture frame that leaves the white stage visible around it */
const Frame = ({ children, inset = 58 }: { children: React.ReactNode; inset?: number }) => <div style={{ position: "absolute", left: inset, top: inset + 40, right: inset, bottom: inset - 10, borderRadius: 48, overflow: "hidden", boxShadow: "0 50px 110px rgba(15,20,40,0.24)" }}><div style={{ position: "absolute", left: -inset, top: -inset - 40, width: CW, height: CH }}>{children}</div></div>;

/* ------------------------------------------------------------ step 3: small pieces */

export const Ch3 = ({ t }: { t: number }) => <Chapter t={t} n={3} size={142} lines={[[["Build", q3("Build")], ["it", q3("it")], ["in", q3("in")]], [["small", q3("small")], ["pieces", q3("pieces"), "slab"]]]} />;

export function TenThings({ t }: { t: number }) {
  const a = A3.ten, br = q3("breaks"), luck = q3("good"), find = q3("finding");
  const shake = t > br ? Math.exp(-(t - br) * 1.4) : 0;
  const look = Math.floor(Math.max(0, t - luck) / 0.3) * 7 % 10;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 140 }}><Line t={t} size={124} words={[["10", q3("ten")], ["new", q3("new")], ["things.", q3("new") + 0.12], ["1", q3("one"), RED], ["breaks.", br, RED]]} /></div>
      {Array.from({ length: 10 }, (_, i) => {
        const k = pop(t, a + 0.1 + i * 0.06, 150, 16), on = t > luck && look === i && t < find + 0.9;
        return <div key={i} style={{ position: "absolute", left: 300 + (i % 5) * 270, top: 410 + Math.floor(i / 5) * 280, opacity: Math.min(1, k * 2), transform: `translate(${(shake * 9 * Math.sin(t * 52 + i)).toFixed(1)}px, ${((1 - k) * -260 + shake * 7 * Math.cos(t * 47 + i * 2)).toFixed(1)}px) scale(${on ? 1.06 : 1})` }}><Brick n={t > br ? "?" : i + 1} size={210} tone={on ? "ink" : t > br ? "grey" : "lime"} /></div>;
      })}
      {(() => { const k = pop(t, luck, 150, 17); return k > 0.01 && <svg width={330} height={330} viewBox="0 0 100 100" style={{ position: "absolute", left: 640 + 520 * Math.sin((t - luck) * 1.9), top: 410 + 130 * Math.sin((t - luck) * 3.1 + 1), opacity: Math.min(1, k * 2), filter: "drop-shadow(0 26px 26px rgba(15,20,40,0.28))", transform: `scale(${lerp(0.6, 1, k).toFixed(4)})` }}><path d="M62 62 90 90" stroke={INK} strokeWidth={11} strokeLinecap="round" /><circle cx={40} cy={40} r={31} fill="rgba(166,255,77,0.18)" stroke={INK} strokeWidth={7} /></svg>; })()}
    </>
  );
}

export function PieceByPiece({ t }: { t: number }) {
  const S: [string, number, number][] = [["Only the island", q3("island"), q3("Press")], ["Now the crystals", q3("crystals"), q3("Play", 2)], ["Now the shop", q3("shop"), q3("Play", 3)], ["Now the volcano", q3("volcano"), q3("volcano") + 0.95]];
  const g = (a: number, d = 1.1) => clamp01((t - a + 0.1) / d), end = q3("One", 2);
  const cam = film(t, [[A3.build - 1, { yaw: 24, zoom: 0.72, cx: 1290, cy: 620 }], [A3.build - 0.9, { yaw: 40 }, 3], [S[0][2], { yaw: 54, zoom: 1.02, at: [2.5, 1.5, 1] }, 1.6], [S[1][1] - 0.4, { yaw: 66, zoom: 0.9, at: [1.5, -0.5, 1] }, 1.6], [S[2][1] - 0.4, { yaw: 40, zoom: 0.98, at: [2.2, 2.4, 1] }, 1.6], [S[3][1] - 0.7, { yaw: 54, zoom: 0.72, at: [0, 0, 1.6] }, 1.6], [end - 0.2, { yaw: 68, zoom: 0.7 }, 4]]);
  const route: [number, number][] = [[-3, 4.4], [2.5, 4.4], [2.5, 1.5], [7.6, 1.5], [7.6, -2.2], [5.4, -2.9], [7.4, 1.5], [2.7, 1.5], [2.7, 7.6], [5, 8.2]];
  const run = S.reduce((s, [, , p], i) => s + Math.max(0, Math.min(t, (S[i + 1]?.[1] ?? 1e9) - 0.2) - p - 0.15), 0);
  const w = along(route, run * 3.6), playing = S.some(([, , p], i) => t > p && t < (S[i + 1]?.[1] ?? end) - 0.15), gk = pop(t, S[0][2] - 0.1, 160, 16);
  const press = Math.max(...S.map(([, , p]) => Math.exp(-(((t - p - 0.05) / 0.08) ** 2))));
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={cam} world={{ disc: 1, land: g(S[0][1], 1.5), volcano: g(S[3][1], 1.2), crystals: g(S[1][1], 1.2), palms: g(S[1][1] + 0.3, 1.3), shop: g(S[2][1], 1), dock: g(S[2][1] + 0.4, 1), smoke: g(S[3][1] + 0.9), guys: gk > 0.01 ? [{ ...MINER, x: w.x, y: w.y, z: 1 + (1 - gk) * 7, face: w.face, walk: playing && !w.done ? t * 10 : 0, k: Math.min(1, gk * 2) }] : [] }} />
      {S.map(([s, a, p], i) => { const k = pop(t, a - 0.15, 150, 18), ok = pop(t, p + 0.45, 190, 15); return k > 0.01 && (
        <div key={s} style={{ position: "absolute", left: 90, top: 168 + i * 158, display: "flex", alignItems: "center", gap: 22, ...card, borderRadius: 34, height: 126, width: 706, padding: "0 28px", boxSizing: "border-box", opacity: Math.min(1, k * 2), transform: `translate(${((1 - k) * -90).toFixed(1)}px, ${((1 - k) * 60).toFixed(1)}px)`, boxShadow: `0 30px 60px rgba(15,20,40,0.13), inset 0 0 0 ${lerp(2, 6, ok).toFixed(1)}px ${ok > 0.3 ? LIME : "#e9ebf0"}` }}>
          <ClaudeIcon size={70} spin={t * 40} /><div style={{ flex: 1, ...type(56), whiteSpace: "nowrap" }}>{s}</div><div style={{ transform: `scale(${ok.toFixed(4)})` }}><Check size={62} /></div>
        </div>); })}
      {(() => { const k = pop(t, S[0][2] - 0.5, 160, 17) * (1 - ez(t, end - 0.2, end + 0.1, IN)); return k > 0.01 && <div style={{ position: "absolute", left: 1640, top: 150, width: 150, height: 150, borderRadius: 42, background: playing ? LIME : INK, boxShadow: `inset 0 -12px 0 ${playing ? EDGE : "#000"}, 0 26px 50px rgba(15,20,40,0.25)`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(lerp(0.5, 1, k) * (1 - 0.13 * press)).toFixed(4)})`, opacity: Math.min(1, k * 2) }}><PlayTri size={86} color={playing ? LIME_INK : "#fff"} /></div>; })()}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 66, display: "flex", justifyContent: "center", gap: 30 }}>{([["1 piece", end], ["1 message", q3("one", 3)], ["1 test", q3("one", 4)]] as [string, number][]).map(([s, a]) => { const k = pop(t, a, 180, 16); return k > 0.01 && <div key={s} style={{ ...chip(), ...type(92, LIME_INK), opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 90).toFixed(1)}px) scale(${lerp(0.7, 1, k).toFixed(4)})` }}>{s}</div>; })}</div>
    </>
  );
}

const STAGES: Partial<World>[] = [{ volcano: 0, crystals: 0, shop: 0, palms: 0, dock: 0 }, { volcano: 0, shop: 0, dock: 0 }, { volcano: 0 }, {}];
export function SavePoints({ t }: { t: number }) {
  const a = q3("save"), b = q3("back"), u = ez(t, q3("always") - 0.15, b + 0.15, INOUT);
  const X = (i: number) => 88 + i * 445;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 140 }}><Line t={t} size={130} words={[["Save", a], ["every", q3("every")], ["piece", q3("piece", 2), "slab"]]} /></div>
      {STAGES.map((w, i) => { const k = pop(t, a - 0.1 + i * 0.16, 140, 17), dim = i === 3 ? u : 0, hot = i === 2 ? u : 0; return (
        <div key={i} style={{ position: "absolute", left: X(i), top: 400, width: 410, height: 470, ...card, borderRadius: 40, overflow: "hidden", opacity: Math.min(1, k * 2) * (1 - 0.6 * dim), transform: `translateY(${((1 - k) * 170 - hot * 18).toFixed(1)}px) scale(${lerp(0.86, 1, k).toFixed(4)})`, boxShadow: `0 34px 80px rgba(15,20,40,0.15), inset 0 0 0 2px #e9ebf0, 0 0 0 ${(9 * hot).toFixed(1)}px ${LIME}` }}>
          <Island t={t} w={410} h={330} cam={{ cx: 205, cy: 196, zoom: 0.86, yaw: 45 + (t - a) * 5 }} world={{ ...w, sea: "disc" }} />
          <div style={{ position: "absolute", left: 30, right: 30, bottom: 34, display: "flex", alignItems: "center", justifyContent: "space-between" }}><div style={type(56)}>Save {i + 1}</div><div style={{ transform: `scale(${pop(t, a + 0.25 + i * 0.16, 200, 14).toFixed(4)})` }}><Check size={62} /></div></div>
        </div>); })}
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0, overflow: "visible" }}><path d={`M${X(3) + 205} 890C${X(3) + 190} 1030 ${X(2) + 230} 1030 ${X(2) + 212} 912`} fill="none" stroke={BLUE} strokeWidth={15} strokeLinecap="round" strokeDasharray={620} strokeDashoffset={620 * (1 - u)} opacity={u > 0.01 ? 1 : 0} />{u > 0.9 && <path d={`M${X(2) + 172} 946l38 -40 46 32`} fill="none" stroke={BLUE} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />}</svg>
    </>
  );
}

export function GoingGreat({ t }: { t: number }) {
  const a = A3.great, u = q3("Until"), k = clamp01((t - u) / 1.2);
  const cam = film(t, [[a - 1, { yaw: 36, zoom: 0.9, cx: 1170, cy: 640 }], [a - 0.9, { yaw: 50 }, 3], [u - 0.2, { yaw: 58, zoom: 2.1, at: [-2.6, -2.6, 5], cx: 1130, cy: 560 }, 1.9]]);
  const people = [[7, 1.4, MINER], [8.4, 2.6, RED_], [6, 3, GREEN], [9.4, 0.4, VIOLET]] as const;
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={{ ...cam, shake: 11 * k * k }} world={{ guys: people.map(([x, y, l], i) => ({ ...l, x, y, face: 0.7 + i * 0.3, arms: "up" as const })), smoke: 1 }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 58% 40%, rgba(255,90,20,0) 20%, rgba(180,30,20,${(0.32 * k).toFixed(3)}) 100%)` }} />
    </>
  );
}

/* ------------------------------------------------------------ step 4: the bug */

export const Ch4 = ({ t }: { t: number }) => <Chapter t={t} n={4} center size={210} lines={[[["The", q4("The")], ["bug", q4("bug"), "slab"]]]} />;

export function BoatLeaves({ t }: { t: number }) {
  const a = A4.run, er = q4("erupts"), lv = q4("leaves"), wo = q4("without");
  const E = t - er + 0.15, go0 = q4("boat") - 0.05, b = t > go0 ? Math.min(0.75, 0.04 * (t - go0) + 0.13 * (t - go0) ** 2) : 0;
  const cam = film(t, [[a - 1, { yaw: 40, zoom: 1.25, at: [-1, -1, 3], cy: 600 }], [er + 0.3, { yaw: 34, zoom: 1.85, at: [7.6, 1.6, 1.4], cy: 590 }, 1.7], [lv - 0.4, { yaw: 28, zoom: 1.95, at: [15.6, 3.2, 1.2], cy: 470 }, 1.8]]);
  const me = walker(t, er + 0.35, [[-5.6, 6.4], [0, 3.4], [3, 1.5], [15.3, 1.5]], 6.3, MINER, "down", deck);
  const left = Math.max(0, 11 - Math.max(0, t - er)), [hx, hy] = screen(cam, [me.x, me.y, 3.4]), k = pop(t, wo - 0.1, 190, 15);
  const go = er + 0.3, early = pop(t, lv + 0.1, 180, 15);
  return (
    <>
      <Frame><Island t={t} w={CW} h={CH} cam={{ ...cam, shake: E > 0 ? 3 + 16 * Math.exp(-E) : 2 }} world={{ sea: "full", erupt: E, boat: b, crew: t > go + 2.1 ? [RED_, GREEN, VIOLET] : [], guys: [me, ...(t > go + 2.1 ? [] : [walker(t, go, [[6, -1], [7, 1.4], [14.6, 1.4], [14.8, 3.4]], 6, RED_, "up", deck), walker(t, go, [[3, 4], [3, 1.6], [14, 1.6], [14, 3.4]], 7, GREEN, "up", deck), walker(t, go + 0.1, [[8, 3], [9, 1.5], [13.4, 1.5], [13.3, 3.5]], 4.5, VIOLET, "up", deck)])] }} /></Frame>
      <div style={{ position: "absolute", left: 0, right: 0, top: 136, display: "flex", justifyContent: "center" }}><In t={t} a={a + 0.1} y={-80}><div style={{ position: "relative", ...chip(early > 0.05 ? RED : INK, early > 0.05 ? "#b81c2d" : "#000"), ...type(76, "#fff"), fontVariantNumeric: "tabular-nums" }}>Boat leaves in 0:{String(Math.ceil(left)).padStart(2, "0")}</div></In></div>
      {k > 0.01 && <div style={{ position: "absolute", left: hx, top: hy, transform: `translate(-50%, -100%) scale(${lerp(0.4, 1, k).toFixed(4)})`, transformOrigin: "50% 100%", opacity: Math.min(1, k * 2), ...card, borderRadius: 30, padding: "14px 40px 24px", ...type(92) }}>Wait!</div>}
    </>
  );
}

export function RelaxScene({ t }: { t: number }) {
  const r = q4("Relax");
  return (
    <>
      <Skeptic t={t} sec="s4" nth={[0, 5]} b={r - 0.36} x={890} y={410} size={64} />
      <div style={{ position: "absolute", left: 950, top: 210 }}>
        <Line t={t} align="left" size={176} words={[["Relax.", r, "slab"]]} />
        <Line t={t} align="left" size={150} words={[["Every", q4("Every")], ["game", q4("game")]]} style={{ marginTop: 56 }} />
        <Line t={t} align="left" size={150} words={[["has", q4("has")], ["bugs", q4("bugs")]]} style={{ marginTop: 10 }} />
      </div>
    </>
  );
}

export function BugReport({ t }: { t: number }) {
  const a = A4.report, bad = q4("broken"), W2 = q4("Write", 2);
  const cross = ez(t, bad + 0.12, bad + 0.42, INOUT), off = ez(t, W2 - 0.25, W2 + 0.35, IN), k = pop(t, a + 0.05, 150, 18);
  const R: [string, string, number, number][] = [["What you did", "I ran to the boat.", q4("did"), q4("I")], ["What happened", "It left too early.", q4("happened"), q4("left") - 0.15], ["What should happen", "It should wait until 0:00.", q4("should"), q4("wait") - 0.35]];
  const end = q4("zero") + 0.35;
  return (
    <>
      {off < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: 400, display: "flex", justifyContent: "center" }}><div style={{ position: "relative", ...card, borderRadius: 50, padding: "40px 90px 56px", ...type(170, lerp(1, 0, cross) > 0.5 ? INK : "#a7adb7"), opacity: Math.min(1, k * 2) * (1 - off), transform: `translate(${(-off * 500).toFixed(1)}px, ${((1 - k) * 90 + off * 60).toFixed(1)}px) rotate(${(-3 * cross - 14 * off).toFixed(2)}deg)`, whiteSpace: "nowrap" }}>it{"\u2019"}s broken<div style={{ position: "absolute", left: 60, right: 60, top: "49%", height: 20, borderRadius: 10, background: RED, transform: `scaleX(${cross.toFixed(4)}) rotate(-2deg)`, transformOrigin: "0 50%" }} /></div></div>}
      {R.map(([l, v, x, y], i) => { const j = pop(t, x - 0.1, 140, 18), u = ez(t, y - 0.02, y + 0.4, OUT); return j > 0.01 && (
        <div key={l} style={{ position: "absolute", left: 170, top: 176 + i * 262, width: 1580, height: 226, ...card, borderRadius: 44, opacity: Math.min(1, j * 2), transform: `translateY(${((1 - j) * 130).toFixed(1)}px) scale(${lerp(0.93, 1, j).toFixed(4)})`, overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: LIME, boxShadow: `inset 0 -13px 0 ${EDGE}`, clipPath: `inset(0 ${((1 - u) * 100).toFixed(2)}% 0 0)` }} />
          <div style={{ position: "absolute", left: 50, top: lerp(66, 24, u), ...type(lerp(100, 44, u), u > 0.4 ? "#3b5f14" : INK), whiteSpace: "nowrap", letterSpacing: "-0.045em" }}>{l}</div>
          <div style={{ position: "absolute", left: 44, top: 74 }}>{t > y - 0.05 && <Line t={t} align="left" size={108} color={LIME_INK} words={v.split(" ").map((w, n) => [w, y + n * 0.1] as [string, number])} />}</div>
          <div style={{ position: "absolute", right: 44, top: 62, transform: `scale(${pop(t, y + 0.5, 200, 14).toFixed(4)})` }}><svg width={96} height={96} viewBox="0 0 24 24"><rect x={1} y={1} width={22} height={22} rx={6} fill={LIME_INK} /><path d="M6.500 12.500 10.400 16.200 17.600 8.400" fill="none" stroke={LIME} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        </div>); })}
      <Burst t={t} at={end} x={1660} y={810} n={18} />
    </>
  );
}

export function TrickScene({ t }: { t: number }) {
  const g = q4("trick");
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 110 }}><Line t={t} size={290} words={[["The", g - 0.18], ["trick", g, "slab"]]} /></div>
      {Array.from({ length: 14 }, (_, i) => { const k = pop(t, g + 0.05 + (i % 7) * 0.05, 150, 15), s = i % 2 ? 1 : -1, u = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.7); return <svg key={i} width={70} height={70} viewBox="-10 -10 20 20" style={{ position: "absolute", left: 960 + s * (430 + ((i * 97) % 420)), top: 470 + ((i * 139) % 470), transform: `scale(${(k * lerp(0.5, 1.1, u)).toFixed(3)}) rotate(${(t * 30 * s).toFixed(1)}deg)` }}><path d="M0-10 2.500-2.500 10 0 2.500 2.500 0 10-2.500 2.500-10 0-2.500-2.500z" fill={i % 3 ? LIME : BLUE} /></svg>; })}
    </>
  );
}

export function AutoPlay({ t }: { t: number }) {
  const a = A4.auto, cable = q4("cable"), pl = q4("play") + 0.12, wk = q4("walk"), er = q4("errors"), sh = q4("screenshots") + 0.1;
  const k = pop(t, a - 0.1, 130, 19), line = ez(t, cable - 0.35, cable + 0.25, INOUT), con = GLIDE(clamp01((t - er + 0.25) / 0.6)), snap = ez(t, sh + 0.05, sh + 0.75, INOUT), flash = t > sh ? Math.exp(-(t - sh) * 7) : 0;
  const cam = film(t, [[a - 1, { yaw: 48, zoom: 2.3, at: [5.4, 2.6, 1.3], cx: 610, cy: 400 }], [wk - 0.3, { yaw: 72, zoom: 2.6, at: [7.6, 1.4, 1.3] }, 3], [sh - 0.9, { yaw: 80, zoom: 2.1, at: [6.6, 1.2, 1.3] }, 2.4]]);
  const me = walker(t, pl + 0.35, [[2.6, 1.5], [7.4, 1.5], [7.4, -1.6], [10.4, -0.6], [10.4, 1.5], [6.4, 1.5], [6.4, 3.6]], 2.7, MINER);
  const L: [string, number, React.ReactNode][] = [["Press play", pl - 0.12, <PlayTri key="a" size={50} color={LIME} />], ["Walk around", wk, <svg key="b" width={54} height={54} viewBox="0 0 24 24" fill={LIME}><ellipse cx={8} cy={8} rx={3.4} ry={5} /><rect x={5.4} y={14.500} width={5.200} height={3.600} rx={1.8} /><ellipse cx={16.500} cy={11} rx={3.4} ry={5} /><rect x={14} y={17.500} width={5.200} height={3.600} rx={1.8} /></svg>], ["Read errors", q4("read"), <svg key="c" width={54} height={54} viewBox="0 0 24 24" fill="none" stroke={LIME} strokeWidth={3} strokeLinecap="round"><path d="M12 3.500 22 20.500H2zM12 10v4.500M12 17.600v.1" strokeLinejoin="round" /></svg>], ["Take screenshots", q4("take"), <svg key="d" width={54} height={54} viewBox="0 0 24 24" fill="none" stroke={LIME} strokeWidth={3}><rect x={2.500} y={6.500} width={19} height={14} rx={3} /><circle cx={12} cy={13.500} r={3.800} /><path d="M8 6.500 9.500 3.500h5L16 6.500" /></svg>]];
  const press = Math.exp(-(((t - pl) / 0.08) ** 2)), playing = t > pl;
  const shot = (o = 1) => <Island t={o ? t : sh + 0.05} w={1220} h={800} cam={cam} world={{ sea: "full", guys: [me] }} />;
  return (
    <>
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}><path d="M330 268C470 268 440 300 700 300" fill="none" stroke={EDGE} strokeWidth={30} strokeLinecap="round" strokeDasharray={430} strokeDashoffset={430 * (1 - line)} opacity={line > 0.01 ? 1 : 0} /><path d="M330 268C470 268 440 300 700 300" fill="none" stroke={LIME} strokeWidth={16} strokeLinecap="round" strokeDasharray={430} strokeDashoffset={430 * (1 - line)} opacity={line > 0.01 ? 1 : 0} /></svg>
      <div style={{ position: "absolute", left: 110, top: 150, opacity: Math.min(1, k * 2), transform: `scale(${lerp(0.7, 1, k).toFixed(4)})` }}><ClaudeIcon size={236} spin={t * 40} /></div>
      {L.map(([s, x, ic], i) => { const j = pop(t, x - 0.05, 160, 17); return j > 0.01 && <div key={s} style={{ position: "absolute", left: 70, top: 440 + i * 140, height: 116, display: "flex", alignItems: "center", gap: 22, padding: "0 34px 8px 28px", borderRadius: 30, background: INK, boxShadow: "inset 0 -9px 0 #000, 0 20px 40px rgba(15,20,40,0.2)", ...type(56, "#fff"), whiteSpace: "nowrap", opacity: Math.min(1, j * 2), transform: `translateX(${((1 - j) * -130).toFixed(1)}px)`, zIndex: 3 }}>{ic}{s}</div>; })}
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * 200).toFixed(1)}px)` }}>
        <Win title="Your game" x={630} y={130} w={1220} h={854}>
          {shot()}
          <div style={{ position: "absolute", left: 540, top: 26, width: 140, height: 116, borderRadius: 32, background: playing ? LIME : "#3a3e46", boxShadow: `inset 0 -10px 0 ${playing ? EDGE : "#2a2d33"}, 0 20px 40px rgba(0,0,0,0.25)`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(1 - 0.14 * press).toFixed(4)})` }}><PlayTri size={70} color={playing ? LIME_INK : "#fff"} /></div>
          <div style={{ position: "absolute", left: 30, right: 30, bottom: 30, height: 214, borderRadius: 26, background: "rgba(22,24,28,0.94)", transform: `translateY(${((1 - con) * 280).toFixed(1)}px)`, padding: "26px 34px", boxSizing: "border-box", fontFamily: "'Geist Mono', monospace", fontSize: 33, lineHeight: 1.62, color: "#aeb4be", fontWeight: 550 }}><div>Volcano: eruption started</div><div style={{ color: "#ff7280" }}>Boat: left 6 seconds too early</div><div>Players: 1 not on the boat</div></div>
          <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />
        </Win>
        {snap > 0 && <div style={{ position: "absolute", left: lerp(630, 1330, snap), top: lerp(184, 660, snap), width: 1220, height: 800, transformOrigin: "0 0", transform: `scale(${lerp(1, 0.42, snap).toFixed(4)}) rotate(${(snap * 5).toFixed(2)}deg)`, border: "22px solid #fff", borderRadius: 40, overflow: "hidden", boxShadow: "0 60px 120px rgba(15,20,40,0.4)", boxSizing: "border-box" }}><div style={{ margin: -22 }}>{shot(0)}</div></div>}
        <Cursor t={t} size={74} path={[[a + 0.3, 1420, 720], [pl, 1236, 262, true], [pl + 0.9, 1500, 420]]} />
      </div>
    </>
  );
}

export function LoopScene({ t }: { t: number }) {
  const N: [string, number, number, number][] = [["Play", 960, 250, q4("Play", 2)], ["Find", 1480, 580, q4("find")], ["Fix", 960, 910, q4("fix")], ["Test", 440, 580, q4("test")]];
  const cur = N.reduce((s, n, i) => s + (i && t > n[3] - 0.3 ? GLIDE(clamp01((t - n[3] + 0.3) / 0.5)) : 0), 0) + (t > q4("again") ? (t - q4("again")) * 1.4 : 0);
  const an = -Math.PI / 2 + (cur * Math.PI) / 2, k0 = pop(t, A4.loop - 0.1, 140, 18);
  return (
    <>
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}><ellipse cx={960} cy={580} rx={520} ry={330} fill="none" stroke="#dfe3ea" strokeWidth={30} strokeDasharray={2700} strokeDashoffset={2700 * (1 - ez(t, A4.loop - 0.2, A4.loop + 0.6, INOUT))} /><ellipse cx={960} cy={580} rx={520} ry={330} fill="none" stroke={LIME} strokeWidth={30} strokeLinecap="round" pathLength={4} strokeDasharray={`${Math.min(4, Math.max(0.001, cur))} 4`} transform="rotate(-90 960 580) translate(960 580) scale(0.6346 1.5757) translate(-960 -580)" opacity={0} /><circle cx={960 + 520 * Math.cos(an)} cy={580 + 330 * Math.sin(an)} r={t > N[0][3] ? 34 : 0} fill={EDGE} /></svg>
      <div style={{ position: "absolute", left: 960 - 130, top: 580 - 130, opacity: Math.min(1, k0 * 2), transform: `scale(${lerp(0.6, 1, k0).toFixed(4)})` }}><ClaudeIcon size={260} spin={(cur * 90)} /></div>
      {N.map(([s, x, y, a], i) => { const k = pop(t, A4.loop + 0.05 + i * 0.07, 150, 17), on = pop(t, a, 170, 15), hit = Math.exp(-(((t - a - 0.12) / 0.14) ** 2)); return <div key={s} style={{ position: "absolute", left: x - 205, top: y - 82, width: 410, height: 164, borderRadius: 40, background: on > 0.2 ? LIME : "#fff", boxShadow: `inset 0 -14px 0 ${on > 0.2 ? EDGE : "#e2e6ec"}, inset 0 0 0 3px ${on > 0.2 ? LIME : "#e2e6ec"}, 0 30px 60px rgba(15,20,40,0.16)`, display: "flex", alignItems: "center", justifyContent: "center", paddingBottom: 14, boxSizing: "border-box", ...type(112, on > 0.2 ? LIME_INK : "#a6adb8"), opacity: Math.min(1, k * 2), transform: `scale(${(lerp(0.6, 1, k) + 0.08 * hit).toFixed(4)})` }}>{s}</div>; })}
    </>
  );
}

export function YourTest({ t }: { t: number }) {
  const f = q4("cant", 2), u = q4("Only"), beat = 1 + 0.07 * Math.max(0, Math.sin((t - u) * 7));
  const k1 = pop(t, q4("AI", 2), 150, 17), k2 = pop(t, u, 150, 14);
  return (
    <>
      <div style={{ position: "absolute", left: 100, top: 150 }}>
        <Line t={t} align="left" size={150} words={[["The", q4("last") - 0.12], ["last", q4("last")], ["test", q4("test", 2)]]} />
        <Line t={t} align="left" size={150} words={[["is", q4("is")], ["yours", q4("yours"), "slab"]]} style={{ marginTop: 18 }} />
      </div>
      {k1 > 0.01 && <div style={{ position: "absolute", left: 110, top: 590, width: 420, ...card, borderRadius: 44, padding: "36px 0 34px", textAlign: "center", opacity: Math.min(1, k1 * 2) * (1 - 0.5 * ez(t, u - 0.1, u + 0.3)), transform: `translateY(${((1 - k1) * 120).toFixed(1)}px)` }}><div style={{ display: "flex", justifyContent: "center", gap: 26, alignItems: "center" }}><ClaudeIcon size={150} spin={t * 15} /><div style={type(170, t > f ? RED : INK)}>?</div></div><div style={{ marginTop: 22, ...type(60) }}>Is it fun?</div></div>}
      {k2 > 0.01 && <div style={{ position: "absolute", left: 570, top: 590, width: 420, borderRadius: 44, padding: "36px 0 34px", textAlign: "center", background: LIME, boxShadow: `inset 0 -14px 0 ${EDGE}, 0 34px 70px rgba(60,120,20,0.25)`, opacity: Math.min(1, k2 * 2), transform: `translateY(${((1 - k2) * 120).toFixed(1)}px)` }}><svg width={170} height={170} viewBox="0 0 24 24" style={{ transform: `scale(${beat.toFixed(4)})` }}><path d="M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.600A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z" fill={RED} /><path d="M5 8.200A2.700 2.700 0 0 1 7.600 5.600" stroke="#fff" strokeWidth={1.500} strokeLinecap="round" fill="none" /></svg><div style={{ marginTop: 6, ...type(60, LIME_INK) }}>Only you know</div></div>}
    </>
  );
}

/* ------------------------------------------------------------ step 5: alive */

export function Dull({ t }: { t: number }) {
  const a = A5.dull, cam = film(t, [[a - 1, { yaw: 34, zoom: 0.76, cx: 1330, cy: 700 }], [a - 0.9, { yaw: 48 }, 5]]), k = pop(t, q5("works"), 180, 15), b = ez(t, q5("still"), q5("boring"), INOUT);
  return (
    <>
      <div style={{ filter: `saturate(${lerp(1, 0.22, b).toFixed(3)}) brightness(${lerp(1, 1.05, b).toFixed(3)})` }}><Island t={t} w={CW} h={CH} cam={cam} world={{ smoke: 1 - b }} /></div>
      {k > 0.01 && <div style={{ position: "absolute", left: 1060, top: 130, ...chip(), ...type(84, LIME_INK), opacity: Math.min(1, k * 2) * (1 - b), transform: `scale(${lerp(0.5, 1, k).toFixed(4)})` }}>It works</div>}
      <div style={{ position: "absolute", left: 1060, top: 124 }}><Line t={t} align="left" size={110} words={[["Kind", q5("kind")], ["of", q5("of")], ["boring", q5("boring"), "#7b828d"]]} /></div>
    </>
  );
}
export const Ch5 = ({ t }: { t: number }) => <Chapter t={t} n={5} size={156} lines={[[["Make", q5("Make")], ["it", q5("it", 3)]], [["feel", q5("feel")], ["alive", q5("alive"), "slab"]]]} />;

const POP = CRYSTALS.map((_, i) => q5("little") + 0.05 + i * 0.17);
export const RUMBLE = q5("deep");
export function Alive({ t }: { t: number }) {
  const a = A5.alive, warm = q5("warm"), snd = q5("Sound"), mv = q5("movement"), fly = q5("fly"), cm = q5("camera"), up = q5("shakes");
  const sun = ez(t, warm - 0.15, q5("shadows") + 0.5, INOUT);
  const cam = film(t, [[a - 1, { yaw: 28, pitch: 31, zoom: 1.02, at: [0, 0, 1.6], cy: 600 }], [a - 0.6, { yaw: 50 }, 4.8], [snd - 0.3, { yaw: 62, zoom: 1.3, at: [2.4, -1, 1.6] }, 2.2], [RUMBLE - 0.35, { yaw: 48, zoom: 1.75, at: [-1.6, -1.6, 4.2] }, 1.7], [mv - 0.3, { yaw: 66, zoom: 3, at: [6, -3.9, 1.7] }, 1.6], [cm - 0.25, { yaw: 44, zoom: 1.15, at: [0, 0, 3] }, 1.7]]);
  const rum = t > RUMBLE && t < mv - 0.1 ? 5 * Math.sin(Math.PI * clamp01((t - RUMBLE) / (mv - RUMBLE))) : 0, E = t - up;
  const L: [string, number][] = [["Light", a], ["Sound", snd], ["Movement", mv]];
  const sw = 0.5 - 0.5 * Math.cos((t - mv) * 7.4);
  return (
    <>
      <Frame>
        <div style={{ filter: `saturate(${lerp(0.3, 1.08, sun).toFixed(3)})` }}><Island t={t} w={CW} h={CH} cam={{ ...cam, shake: rum + (E > 0 ? 5 + 20 * Math.exp(-E * 1.2) : 0) }} world={{ sea: "full", sun, erupt: E, pulse: POP.map((p) => 1 + 0.5 * Math.exp(-(((t - p - 0.09) / 0.1) ** 2))), guys: [{ ...MINER, x: 5.45, y: -3.65, face: -0.69, arms: "mine", swing: sw, bag: t > fly ? 3 : 1 }, { ...RED_, x: 8, y: 2, face: 1, arms: E > 0 ? "up" : "down" }, { ...GREEN, x: 2.6, y: 4, face: 0.6 }] }} /></div>
        {POP.map((p, i) => { const u = (t - p) / 0.8; if (u < 0 || u > 1) return null; const [x, y] = screen(cam, [CRYSTALS[i][0], CRYSTALS[i][1], 2]), s = 60 + 260 * ez(u, 0, 1, OUT); return <div key={i} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: s, border: `${(12 * (1 - u)).toFixed(1)}px solid #fff`, opacity: 1 - u }} />; })}
        {t > fly - 0.35 && t < cm + 0.2 && Array.from({ length: 7 }, (_, n) => { const u = (t - fly + 0.25 - n * 0.2) / 0.65; if (u < 0 || u > 1) return null; const p0 = screen(cam, [6.5, -4.5, 2]), p1 = screen(cam, [5.2, -3.4, 1.7]); return <svg key={n} width={84} height={108} viewBox="0 0 40 52" style={{ position: "absolute", left: lerp(p0[0], p1[0], u) - 42 + 50 * Math.sin(n * 2.4) * Math.sin(Math.PI * u), top: lerp(p0[1], p1[1], u) - 240 * Math.sin(Math.PI * u) - 50, transform: `rotate(${u * 340}deg) scale(${1 - 0.45 * u})`, filter: "drop-shadow(0 0 16px rgba(255,255,255,0.7))" }}><path d="M20 0 38 16 28 52H12L2 16z" fill={["#8a5cff", "#29c8ff", "#ff5fb0"][n % 3]} /><path d="M20 0 38 16 20 20z" fill="rgba(255,255,255,0.5)" /></svg>; })}
        {/* sound waves for the rumble */}
        {rum > 0.1 && <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}>{Array.from({ length: 64 }, (_, i) => { const h = 20 + 150 * (rum / 5) * Math.abs(Math.sin(i * 0.7 + t * 9) * Math.sin(i * 0.23 - t * 5)); return <rect key={i} x={250 + i * 22.500} y={900 - h / 2} width={12} height={h} rx={6} fill="#fff" opacity={0.92} />; })}</svg>}
      </Frame>
      <div style={{ position: "absolute", left: 116, top: 156, display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-start" }}>{L.map(([s, x], i) => { const k = pop(t, x - 0.02, 170, 16), now = i === 2 || t < L[i + 1][1]; return k > 0.01 && <div key={s} style={{ ...chip(now ? LIME : "#fff", now ? EDGE : "#dfe3ea"), ...type(now ? 92 : 62, now ? LIME_INK : INK), opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * -160).toFixed(1)}px)` }}>{s}</div>; })}</div>
    </>
  );
}

export function SameGame({ t }: { t: number }) {
  const a = A5.same, X = track(t, [[a - 1, 0.94], [a + 0.1, 0.12, 1.5], [q5("totally") - 0.2, 0.5, 1.4]]) * CW;
  const cam = film(t, [[a - 1, { yaw: 38, pitch: 31, zoom: 0.98, at: [0, 0, 1.6], cy: 610 }], [a - 0.9, { yaw: 52 }, 5]]);
  const g = [{ ...MINER, x: 7, y: 1.5, face: 0.8, arms: "up" as const }, { ...RED_, x: 8.4, y: 2.4, face: 0.9, arms: "up" as const }];
  const k = pop(t, a - 0.1, 150, 18);
  return (
    <>
      <Frame>
        <Island t={t} w={CW} h={CH} cam={cam} world={{ sea: "full", sun: 1, guys: g }} style={{ position: "absolute", inset: 0 }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: X, height: CH, overflow: "hidden" }}><div style={{ filter: "saturate(0.25)" }}><Island t={t} w={CW} h={CH} cam={cam} world={{ sea: "full", smoke: 0.3, guys: g.map((q) => ({ ...q, arms: "down" as const })) }} /></div></div>
        <div style={{ position: "absolute", left: X - 7, top: 0, width: 14, height: CH, background: "#fff", boxShadow: "0 0 40px rgba(0,0,0,0.3)" }} />
        <div style={{ position: "absolute", left: X - 55, top: 520, width: 110, height: 110, borderRadius: 34, background: "#fff", boxShadow: "inset 0 -9px 0 #dfe3ea, 0 20px 50px rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={66} height={50} viewBox="0 0 66 50"><path d="M22 8 6 25l16 17M44 8l16 17-16 17" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></svg></div>
      </Frame>
      <div style={{ position: "absolute", left: 120, bottom: 110, ...chip("#fff", "#dfe3ea"), ...type(78), opacity: k * clamp01((X - 420) / 120) }}>Before</div>
      <div style={{ position: "absolute", right: 120, bottom: 110, ...chip(), ...type(78, LIME_INK), opacity: k * clamp01((CW - X - 380) / 120) }}>After</div>
    </>
  );
}

export function Progressing({ t }: { t: number }) {
  const a = A5.save, n0 = q5("nobody"), fg = q5("forgets");
  const box = (x: number, k: number, ok: boolean) => {
    const u = ez(t, ok ? q5("progress") : fg, (ok ? q5("progress") : fg) + 0.5, INOUT), v = ok ? 128 : Math.round(lerp(128, 0, u));
    return k > 0.01 && (
      <div style={{ position: "absolute", left: x, top: 330, width: 800, height: 590, ...card, borderRadius: 50, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 150).toFixed(1)}px) scale(${lerp(0.9, 1, k).toFixed(4)})`, boxShadow: `0 40px 90px rgba(15,20,40,0.15), inset 0 0 0 2px #e9ebf0, 0 0 0 ${(9 * u).toFixed(1)}px ${ok ? LIME : RED}`, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 36, textAlign: "center", ...type(66) }}>{ok ? "With saving" : "Without saving"}</div>
        <div style={{ position: "absolute", left: 60, right: 60, top: 150, height: 180, borderRadius: 34, background: "#f3f5f8", display: "flex", alignItems: "center", gap: 34, padding: "0 44px" }}><svg width={90} height={116} viewBox="0 0 40 52"><path d="M20 0 38 16 28 52H12L2 16z" fill="#8a5cff" /><path d="M20 0 38 16 20 20z" fill="#b79bff" /><path d="M20 20 28 52H12z" fill="#6f42e8" /></svg><div style={{ ...type(130, !ok && u > 0.5 ? RED : INK), fontVariantNumeric: "tabular-nums" }}>{v}</div></div>
        <div style={{ position: "absolute", left: 60, right: 60, top: 354, height: 180, borderRadius: 34, background: "#f3f5f8", display: "flex", alignItems: "center", gap: 24, padding: "0 30px" }}><PICK size={140} gold={ok || u < 0.5 ? 1 : 0} t={t} /><div style={type(72, !ok && u > 0.5 ? RED : INK)}>{ok || u < 0.5 ? "Gold pickaxe" : "Start again"}</div></div>
      </div>
    );
  };
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 130 }}><Line t={t} size={130} words={[["Save", q5("save", 1)], ["every", q5("every", 2)], ["player\u2019s", q5("players")], ["progress", q5("progress"), "slab"]]} /></div>
      {box(100, pop(t, A5.save + 0.15, 140, 18), true)}
      {box(1020, pop(t, n0 - 0.15, 140, 18), false)}
      <span style={{ display: "none" }}>{a}</span>
    </>
  );
}

/* ------------------------------------------------------------ step 6: people */

export const Ch6 = ({ t }: { t: number }) => <Chapter t={t} n={6} size={156} lines={[[["Get", q6("Get")], ["people", q6("people")]], [["in", q6("in"), "slab"]]]} />;

export function Publish({ t }: { t: number }) {
  const a = A6.pub, f1 = q6("File"), p1 = q6("Publish") + 0.15, care = q6("careful"), only = q6("only"), go = q6("So"), f2 = q6("File", 2), inv = q6("Invite") + 0.35, ten = q6("ten"), age = q6("age", 2);
  const m1 = pop(t, f1, 200, 19) * (1 - ez(t, p1 + 0.25, p1 + 0.5, IN)), m2 = pop(t, f2, 200, 19) * (1 - ez(t, inv + 0.3, inv + 0.6, IN)), menu = Math.max(m1, m2);
  const z = track(t, [[0, 1], [f1 - 0.5, 1.5, 1.2], [p1 + 0.35, 1, 1.2], [go, 1.5, 1.2], [inv + 0.35, 1, 1.2]]), fy = track(t, [[0, 0.5], [f1 - 0.5, 0.36, 1.2], [p1 + 0.35, 0.5, 1.2], [go, 0.36, 1.2], [inv + 0.35, 0.5, 1.2]]), fx = track(t, [[0, 0.5], [f1 - 0.5, 0.33, 1.2], [p1 + 0.35, 0.5, 1.2], [go, 0.33, 1.2], [inv + 0.35, 0.5, 1.2]]);
  const w = 1620, h = 890, items = ["New", "Open", "Save", "Publish", "Invite early testers", "Settings"], hot = m1 > m2 ? 3 : 4, hotOn = m1 > m2 ? t > p1 - 0.2 : t > inv - 0.35;
  const press = Math.max(Math.exp(-(((t - p1) / 0.08) ** 2)), Math.exp(-(((t - inv) / 0.08) ** 2)));
  const you = pop(t, care + 0.1, 140, 17) * (1 - ez(t, go - 0.2, go + 0.15, IN)), lock = pop(t, only, 190, 14), fr = pop(t, inv + 0.45, 130, 18), ag = pop(t, age, 180, 15);
  const cols = ["#59b7ff", "#ff8a3d", "#8d5bff", "#1fb872", "#ff5fb0", "#ffc91f", "#ff5a4d", "#29c8ff", "#7fd48f", "#a58bff"];
  const face = (c: string, s: number) => <div style={{ width: s, height: s, borderRadius: s * 0.27, background: c, boxShadow: `inset 0 ${-s * 0.07}px 0 rgba(0,0,0,0.16)`, position: "relative", flexShrink: 0 }}>{[0.27, 0.6].map((q) => <div key={q} style={{ position: "absolute", left: s * q, top: s * 0.32, width: s * 0.13, height: s * 0.2, borderRadius: s * 0.045, background: INK }} />)}<div style={{ position: "absolute", left: s * 0.33, top: s * 0.62, width: s * 0.34, height: s * 0.14, borderRadius: `0 0 ${s * 0.2}px ${s * 0.2}px`, background: INK }} /></div>;
  return (
    <>
      <div style={{ position: "absolute", left: 150, top: 126, width: w, height: h, transformOrigin: "0 0", transform: `translate(${(CW / 2 - 150 - fx * w * z).toFixed(2)}px, ${(CH / 2 + 30 - 126 - fy * h * z).toFixed(2)}px) scale(${z.toFixed(4)})` }}>
        <Win title="Roblox Studio" w={w} h={h}>
          <div style={{ position: "absolute", left: 0, top: 78 }}><Island t={t} w={w} h={h - 132} cam={{ yaw: 40 + (t - a) * 1.4, zoom: 0.94, at: [0, 0, 1.6], cx: w / 2 + 120, cy: 420 }} world={{ sea: "full", sun: 1 }} /></div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 78, background: "#2b2e34", display: "flex", alignItems: "center", gap: 10, padding: "0 24px" }}>{["File", "Edit", "View", "Plugins", "Test", "Window", "Help"].map((n, i) => <div key={n} style={{ fontFamily: SANS, fontSize: 28, fontWeight: 700, color: i || menu < 0.05 ? "#b9bec7" : LIME_INK, background: i || menu < 0.05 ? undefined : LIME, padding: "9px 18px", borderRadius: 11 }}>{n}</div>)}</div>
          {menu > 0.01 && <div style={{ position: "absolute", left: 24, top: 86, width: 470, padding: 12, borderRadius: 22, background: "#33373f", boxShadow: "0 40px 80px rgba(0,0,0,0.45)", opacity: Math.min(1, menu * 1.7), transform: `scale(${lerp(0.85, 1, menu).toFixed(4)})`, transformOrigin: "0 0" }}>{items.map((n, i) => <div key={n} style={{ padding: "17px 22px 18px", borderRadius: 14, fontFamily: SANS, fontSize: 36, fontWeight: 750, letterSpacing: "-0.025em", color: i === hot && hotOn ? LIME_INK : i === 3 || i === 4 ? "#fff" : "#9aa0aa", background: i === hot && hotOn ? LIME : undefined, transform: i === hot ? `scale(${(1 - 0.06 * press).toFixed(4)})` : undefined }}>{n}</div>)}</div>}
        </Win>
        <Cursor t={t} size={50} path={[[a, 760, 640], [f1 + 0.06, 74, 100, true], [p1, 240, 388, true], [care + 0.5, 700, 640], [go, 700, 640], [f2 + 0.06, 74, 100, true], [inv, 340, 468, true], [inv + 0.5, 640, 560]]} />
      </div>
      {you > 0.01 && <div style={{ position: "absolute", left: 560, top: 290, width: 800, ...card, borderRadius: 54, padding: "50px 0 52px", textAlign: "center", opacity: Math.min(1, you * 2), transform: `translateY(${((1 - you) * 120).toFixed(1)}px) scale(${lerp(0.86, 1, you).toFixed(4)})` }}>
        <div style={type(84)}>Who can play?</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 26, marginTop: 44, height: 190, alignItems: "center" }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ position: "relative", opacity: i === 1 ? 1 : 1 - 0.72 * lock, transform: `translateY(${(-26 * Math.sin(Math.PI * clamp01((t - q6("everyone") - i * 0.11) / 0.42))).toFixed(1)}px) scale(${i === 1 ? lerp(1, 1.24, lock) : lerp(1, 0.86, lock)})`, filter: i === 1 ? undefined : `grayscale(${lock})`, margin: i === 1 ? "0 14px" : 0 }}>{face(cols[i === 1 ? 5 : i], 140)}</div>)}</div>
        <div style={{ marginTop: 38, height: 120, position: "relative" }}>
          {t < only && <div style={{ position: "absolute", left: 0, right: 0, top: 18, opacity: 1 - ez(t, only - 0.4, only - 0.12, IN), transform: `translateY(${(-40 * ez(t, only - 0.4, only - 0.12, IN)).toFixed(1)}px)` }}><Line t={t} size={78} words={[["Published", q6("published")], ["\u2260", q6("doesnt"), RED], ["public", q6("everyone"), "slab"]]} /></div>}
          <Line t={t} size={110} words={[["Only", only], ["you", q6("you"), "slab"]]} />
        </div>
      </div>}
      {fr > 0.01 && <div style={{ position: "absolute", left: 380, top: 230, width: 1160, ...card, borderRadius: 54, padding: "46px 0 50px", textAlign: "center", opacity: Math.min(1, fr * 2), transform: `translateY(${((1 - fr) * 140).toFixed(1)}px) scale(${lerp(0.88, 1, fr).toFixed(4)})` }}>
        <Line t={t} size={104} words={[["Up", q6("up")], ["to", q6("to", 2)], ["10", ten, "slab"], ["friends", q6("friends")]]} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 150px)", gap: "30px 46px", justifyContent: "center", marginTop: 48 }}>{cols.map((c, i) => { const k = pop(t, ten - 0.05 + i * 0.09, 190, 14); return <div key={i} style={{ width: 150, height: 150, borderRadius: 42, border: "6px dashed #ccd2dc", boxSizing: "border-box", position: "relative" }}><div style={{ position: "absolute", left: -6, top: -6, transform: `scale(${k.toFixed(4)}) rotate(${((1 - k) * -40).toFixed(1)}deg)` }}>{face(c, 150)}</div></div>; })}</div>
        {ag > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, bottom: -92, display: "flex", justifyContent: "center" }}><div style={{ ...chip(INK, "#000"), ...type(72, "#fff"), display: "flex", alignItems: "center", gap: 24, opacity: Math.min(1, ag * 2), transform: `scale(${lerp(0.5, 1, ag).toFixed(4)})` }}><Check size={66} />Age check first</div></div>}
      </div>}
    </>
  );
}

export function Watch({ t }: { t: number }) {
  const a = A6.watch, st = q6("stuck"), nx = q6("next"), sent = q6("prompt") + 0.35;
  const cam = film(t, [[a - 1, { yaw: 40, zoom: 1.5, at: [4, 3, 1.4], cy: 590, cx: 1080 }], [a - 0.9, { yaw: 58, zoom: 1.75 }, 4.6]]);
  const path: [number, number][] = [[9.4, 1.5], [6.4, 1.5], [6.4, -1], [8, 0.4], [7.2, 2.6]];
  const v = walker(t, a, path, 5.2, VIOLET, "down"), fix = pop(t, sent + 0.25, 170, 13), k = pop(t, st - 0.05, 180, 15), c = pop(t, nx - 0.35, 140, 18);
  const [hx, hy] = screen(cam, [v.x, v.y, 3.2]), [sx, sy] = screen(cam, [4.6, 6.2, 5]);
  const txt = "Put a big arrow over the shop";
  return (
    <>
      <Frame><Island t={t} w={CW} h={CH} cam={cam} world={{ sea: "full", sun: 1, guys: [v, { ...ORANGE, x: 5.4, y: -3.6, face: -0.7, arms: "mine", swing: 0.5 - 0.5 * Math.cos(t * 7) }] }} />
        {fix > 0.01 && <svg width={170} height={210} viewBox="0 0 170 210" style={{ position: "absolute", left: sx - 85, top: sy - 200 + 16 * Math.sin(t * 6), transform: `scale(${fix.toFixed(4)})`, transformOrigin: "50% 100%" }}><path d="M55 10h60a10 10 0 0 1 10 10v90h32L85 200 13 110h32V20a10 10 0 0 1 10-10z" fill={LIME} stroke={EDGE} strokeWidth={10} strokeLinejoin="round" /></svg>}
      </Frame>
      {k > 0.01 && <div style={{ position: "absolute", left: hx, top: hy, transform: `translate(-50%, -100%) scale(${lerp(0.4, 1, k).toFixed(4)})`, transformOrigin: "50% 100%", opacity: Math.min(1, k * 2), ...card, borderRadius: 30, padding: "16px 38px 26px", ...type(70), whiteSpace: "nowrap" }}>Where do I sell?</div>}
      {c > 0.01 && <div style={{ position: "absolute", left: 130, top: 700, width: 1140, height: 240, ...card, borderRadius: 44, padding: "30px 40px", boxSizing: "border-box", opacity: Math.min(1, c * 2), transform: `translateY(${((1 - c) * 160).toFixed(1)}px)` }}><div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY }}><ClaudeIcon size={54} spin={t * 30} />Your next prompt</div><div style={{ ...type(66), marginTop: 28, whiteSpace: "nowrap" }}>{txt.slice(0, Math.floor(Math.max(0, t - nx + 0.15) / 0.026))}{t < sent && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div><div style={{ position: "absolute", right: 30, bottom: 34, width: 92, height: 92, borderRadius: 26, background: t > sent ? LIME : INK, boxShadow: `inset 0 -8px 0 ${t > sent ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(1 - 0.15 * Math.exp(-(((t - sent) / 0.08) ** 2))).toFixed(4)})` }}><Up size={50} color={t > sent ? LIME_INK : "#fff"} /></div></div>}
    </>
  );
}

export function Release({ t }: { t: number }) {
  const a = A6.rel, r = q6("release"), s = q6("sixteen"), b = pop(t, a, 150, 17), off = ez(t, r + 0.55, r + 0.95, IN), k = pop(t, s, 180, 14);
  const cam = film(t, [[a - 1, { yaw: 30, zoom: 0.72, cx: 960, cy: 640 }], [a - 0.9, { yaw: 46 }, 2.4], [r + 0.4, { yaw: 66, zoom: 1.06, at: [3.4, 1.6, 1.2], cy: 660 }, 3.6]]);
  const L = [MINER, RED_, GREEN, VIOLET, ORANGE];
  const spots: [number, number][] = [[7, 1.4], [8.4, 2.6], [6, 3], [9.4, 0.4], [3.6, 2.8], [1.6, 2], [5.4, -0.4], [2.2, 5], [-1, 4.4], [0.6, 6.2], [8.6, -0.8], [6.6, 4.6]];
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={cam} world={{ sun: 1, guys: spots.map(([x, y], i) => { const u = pop(t, r + 0.35 + i * 0.13, 150, 15); return { ...L[i % 5], x, y, z: 1 + (1 - u) * 9, k: Math.min(1, u * 2), face: 0.6 + (i % 4) * 0.3, arms: "up" as const }; }) }} />
      {off < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center" }}><div style={{ padding: "44px 130px 74px", borderRadius: 60, background: LIME, boxShadow: `inset 0 ${-24 * (1 - Math.exp(-(((t - r - 0.2) / 0.1) ** 2)))}px 0 ${EDGE}, 0 50px 100px rgba(60,120,20,0.35)`, ...type(190, LIME_INK), opacity: Math.min(1, b * 2) * (1 - off), transform: `translateY(${((1 - b) * 200 + 16 * Math.exp(-(((t - r - 0.2) / 0.1) ** 2))).toFixed(1)}px) scale(${(lerp(0.8, 1, b) + 0.3 * off).toFixed(4)})` }}>Release</div></div>}
      <Cursor t={t} size={92} path={[[a + 0.1, 1500, 960], [r + 0.2, 1130, 590, true], [r + 0.7, 1400, 820]]} />
      <Burst t={t} at={r + 0.25} x={960} y={540} n={36} />
      {k > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 128, display: "flex", justifyContent: "center" }}><div style={{ ...card, borderRadius: 40, padding: "20px 50px 34px 30px", display: "flex", alignItems: "center", gap: 34, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * -90).toFixed(1)}px)` }}><Brick n="16+" size={150} style={{ fontSize: 10 }} /><div style={type(92)}>At first, only 16+ can join</div></div></div>}
    </>
  );
}
void [AssistantIcon, StudioIcon, STARTS];
