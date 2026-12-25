import type React from "react";
import { Island } from "./Island";
import { CRYSTALS, type World } from "./island";
import { MINER, film } from "./actors";
import { PICK, STEP_NAMES } from "./sceneHook";
import { AssistantIcon, BG, BLUE, Brick, Burst, CH, CW, Check, ClaudeIcon, Cursor, EDGE, GLIDE, GREY, IN, INK, INOUT, In, LIME, LIME_INK, Line, OUT, RED, SANS, Skeptic, Slab, StudioIcon, TAKE, Toggle, Up, Win, at, card, caret, clamp01, ez, lerp, pop, track, type } from "./kit";

/* ------------------------------------------------------------ chapter card */

export const STARTS = ["s1", "s2", "s3", "s4", "s5", "s6"].map((c) => at(c, "Step"));
export function Chapter({ t, n, lines, size = 150, center }: { t: number; n: number; lines: [string, number, ("slab" | string)?][][]; size?: number; center?: boolean }) {
  const a = STARTS[n - 1] - 0.15, k = pop(t, a, 95, 16);
  const x = center ? CW / 2 - 150 : 960;
  return (
    <>
      <div style={{ position: "absolute", left: x + (1 - k) * 760, top: 190, opacity: Math.min(1, k * 2.5), transform: `rotate(${((1 - k) * 170 - 5).toFixed(2)}deg)` }}><Brick n={n} size={300} /></div>
      <div style={{ position: "absolute", left: center ? 0 : 940, right: 0, top: 580 }}>{lines.map((w, i) => <Line key={i} t={t} align={center ? "center" : "left"} size={size} words={w} style={{ marginTop: i ? size * 0.12 : 0 }} />)}</div>
    </>
  );
}
/** where we are: done = lime, now = black and wide, coming = grey */
export function Progress({ t }: { t: number }) {
  const a = STARTS[0], b = at("end", "remember") - 0.2;
  if (t < a - 0.2 || t > b + 0.7) return null;
  const inn = pop(t, a + 0.3, 120, 19), out = ez(t, b, b + 0.6, IN);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 26, display: "flex", justifyContent: "center", gap: 10, transform: `translateY(${((1 - inn) * -120 - out * 120).toFixed(1)}px)`, zIndex: 50 }}>
      {STARTS.map((s, i) => {
        const on = GLIDE(clamp01((t - s + 0.1) / 0.7)), off = i < 5 ? GLIDE(clamp01((t - STARTS[i + 1] + 0.1) / 0.7)) : ez(t, at("end", "whole"), at("end", "whole") + 0.5, INOUT), act = on - off;
        const past = off > 0.5, now = act > 0.5;
        return <div key={i} style={{ width: lerp(62, 230, act), height: 52, borderRadius: 13, background: past ? LIME : now ? INK : "#e8eaee", boxShadow: `inset 0 -5px 0 ${past ? EDGE : now ? "#000" : "#d2d6dd"}, 0 0 0 5px ${BG}`, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, overflow: "hidden", paddingBottom: 4, boxSizing: "border-box", ...type(27, past ? LIME_INK : now ? "#fff" : "#9aa1ac"), letterSpacing: "-0.03em", whiteSpace: "nowrap" }}><span>{i + 1}</span>{act > 0.35 && <span style={{ opacity: clamp01((act - 0.35) * 2) }}>{STEP_NAMES[i]}</span>}</div>;
      })}
    </div>
  );
}

/* ------------------------------------------------------------ step 1: two apps, one cable */

const q = (w: string, n = 1) => at("s1", w, n);
export const A1 = { apps: q("You"), studio: q("So"), restart: q("Now", 2) };
export const Ch1 = ({ t }: { t: number }) => <Chapter t={t} n={1} lines={[[["Connect", q("Connect")]], [["everything", q("everything"), "slab"]]]} />;

const Tag = ({ k, children, tone = "lime" }: { k: number; children: React.ReactNode; tone?: "lime" | "grey" | "red" }) => k > 0.01 ? <div style={{ display: "inline-block", padding: "10px 28px 18px", borderRadius: 18, background: tone === "lime" ? LIME : tone === "red" ? RED : "#eceef2", boxShadow: `inset 0 -7px 0 ${tone === "lime" ? EDGE : tone === "red" ? "#b81c2d" : "#d5d9e0"}`, ...type(44, tone === "lime" ? LIME_INK : tone === "red" ? "#fff" : "#4c535e"), letterSpacing: "-0.04em", whiteSpace: "nowrap", opacity: Math.min(1, k * 2), transform: `scale(${lerp(0.5, 1, k).toFixed(4)})` }}>{children}</div> : null;

export function Apps({ t }: { t: number }) {
  const SZ = 330, Y = 300, L = 270, R = CW - 270 - SZ, MID = Y + SZ / 2;
  const cant = q("cant"), mcp = q("MCP"), cable = q("cable"), built = q("built");
  const kS = pop(t, q("Roblox"), 130, 17), kC = pop(t, q("Claude"), 130, 17);
  const free = q("free"), lim = q("limits");
  const dots = ez(t, q("Right"), q("two", 2) + 0.3, INOUT), no = pop(t, cant, 200, 15) * (1 - ez(t, mcp - 0.75, mcp - 0.4, IN));
  // two halves of a cable meet in the middle
  const out = ez(t, mcp - 0.35, mcp + 0.5, INOUT), join = ez(t, cable - 0.15, cable + 0.12, IN), on = t > cable + 0.1, d = Math.max(0, t - cable - 0.1);
  const hit = on ? Math.exp(-d * 5) * Math.sin(d * 26) * 12 : 0, gapX = lerp(96, 0, join);
  const sag = 26 * Math.sin(t * 1.6) * (1 - join);
  const e1 = lerp(L + SZ, CW / 2 - gapX, out), e2 = lerp(R, CW / 2 + gapX, out);
  const wire = (x0: number, x1: number, s: number) => `M${x0} ${MID}C${lerp(x0, x1, 0.4)} ${MID + s * 150 + sag} ${lerp(x0, x1, 0.6)} ${MID - s * 90 + sag * 0.6} ${x1} ${MID}`;
  const app = (x: number, k: number, name: string, icon: React.ReactNode, push: number) => k > 0.01 && (
    <div style={{ position: "absolute", left: x + push, top: Y, width: SZ, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 130).toFixed(1)}px) scale(${lerp(0.7, 1, k).toFixed(4)})` }}>{icon}<div style={{ marginTop: 44, marginLeft: -140, width: SZ + 280, textAlign: "center", ...type(82), whiteSpace: "nowrap" }}>{name}</div></div>
  );
  const chip = pop(t, mcp, 170, 14), bk = pop(t, built, 170, 15);
  return (
    <>
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}>
        {no > 0 || t < mcp - 0.3 ? <path d={`M${L + SZ + 40} ${MID}H${lerp(L + SZ + 40, R - 40, dots)}`} stroke={no > 0.4 ? RED : "#c3c9d3"} strokeWidth={16} strokeLinecap="round" strokeDasharray="2 36" opacity={(dots > 0.01 ? 1 : 0) * (1 - ez(t, mcp - 0.75, mcp - 0.4))} /> : null}
        {out > 0 && [[L + SZ - 12, e1, 1, "#d9774e"], [R + 12, e2, -1, BLUE]].map(([x0, x1, s, c], i) => (
          <g key={i}><path d={wire(x0 as number, x1 as number, s as number)} fill="none" stroke={on ? EDGE : (c as string)} strokeWidth={34} strokeLinecap="round" /><path d={wire(x0 as number, x1 as number, s as number)} fill="none" stroke={on ? LIME : i ? "#5a93ff" : "#eb9a77"} strokeWidth={18} strokeLinecap="round" />
            <g transform={`translate(${x1} ${MID})`}>{i === 0 ? <><rect x={-74} y={-44} width={80} height={88} rx={16} fill={INK} />{!on && [-20, 20].map((y) => <rect key={y} x={4} y={y - 7} width={44} height={14} rx={5} fill="#c9ced7" />)}</> : <><rect x={-6} y={-44} width={80} height={88} rx={16} fill={INK} />{!on && [-20, 20].map((y) => <rect key={y} x={-8} y={y - 9} width={16} height={18} rx={4} fill="#3c4048" />)}</>}</g></g>
        ))}
        {on && [0, 1, 2, 3].map((i) => { const u = (d * 0.7 + i / 4) % 1, x = lerp(L + SZ + 20, R - 20, u); return Math.abs(x - CW / 2) > 190 && <circle key={i} cx={x} cy={MID + (x < CW / 2 ? 1 : -1) * 14 * Math.sin(Math.PI * ((u * 2) % 1))} r={9} fill={LIME_INK} opacity={Math.sin(Math.PI * u)} />; })}
      </svg>
      {[L, R].map((x, i) => { const k = pop(t, q(i ? "apps" : "two") - 0.05, 150, 17), gone = i ? kS : kC; return k > 0.01 && gone < 0.9 && <div key={x} style={{ position: "absolute", left: x, top: Y, width: SZ, height: SZ, borderRadius: SZ * 0.235, border: "7px dashed #b9c0cb", boxSizing: "border-box", background: "rgba(255,255,255,0.7)", display: "flex", alignItems: "center", justifyContent: "center", ...type(170, "#b9c0cb"), opacity: Math.min(1, k * 2) * (1 - gone), transform: `scale(${lerp(0.6, 1, k).toFixed(4)})` }}>{i + 1}</div>; })}
      {t < q("Roblox") + 0.5 && <div style={{ position: "absolute", left: 0, right: 0, top: 380, opacity: 1 - ez(t, q("Roblox") - 0.05, q("Roblox") + 0.25, IN) }}><Line t={t} size={150} words={[["2", q("two")], ["apps", q("apps"), "slab"]]} /></div>}
      {app(L, kC, "Claude", <ClaudeIcon size={SZ} spin={t * 24} />, hit)}
      {app(R, kS, "Roblox Studio", <StudioIcon size={SZ} />, -hit)}
      <div style={{ position: "absolute", left: L - 140, width: SZ + 280, top: 806, textAlign: "center" }}><Tag k={pop(t, free, 200, 16)}>{t > lim - 0.25 ? "Free, with limits" : "Free download"}</Tag></div>
      <div style={{ position: "absolute", left: R - 140, width: SZ + 280, top: 806, textAlign: "center" }}><Tag k={pop(t, free + 0.12, 200, 16)}>{bk > 0.02 ? "MCP built in" : "Free download"}</Tag></div>
      {no > 0.01 && <div style={{ position: "absolute", left: CW / 2 - 74, top: MID - 74, width: 148, height: 148, borderRadius: 40, background: RED, boxShadow: "inset 0 -11px 0 #b81c2d, 0 24px 50px rgba(200,30,50,0.3)", transform: `scale(${no.toFixed(4)}) rotate(${((1 - no) * 90).toFixed(1)}deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={76} height={76} viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19" stroke="#fff" strokeWidth={5} strokeLinecap="round" /></svg></div>}
      {chip > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: lerp(MID - 260, MID - 88, join), textAlign: "center" }}><div style={{ display: "inline-block", padding: "14px 54px 32px", borderRadius: 40, background: LIME, boxShadow: `inset 0 -14px 0 ${EDGE}, 0 0 0 12px ${BG}, 0 30px 60px rgba(60,120,20,0.3)`, ...type(130, LIME_INK), transform: `scale(${(lerp(0.4, 1, chip) + 0.06 * Math.exp(-(((t - cable - 0.16) / 0.1) ** 2))).toFixed(4)})` }}>MCP</div></div>}
      <Burst t={t} at={cable + 0.1} x={CW / 2} y={MID} n={26} />
    </>
  );
}

/* ------------------------------------------------------------ step 1: the way through Roblox Studio */

const U = { base: q("Baseplate"), look: q("Look"), icon: q("tiny"), name: q("Thats"), miss: q("miss"), open: q("Click") + 0.18, dots: q("dots"), manage: q("Manage"), page: q("Servers") + 0.12, on1: q("Studio", 4) + 0.1, quick: q("Quick"), on2: q("Desktop") + 0.12, restart: q("restart"), dot: q("green"), yes: q("youre"), no: q("No"), both: q("both", 2) };
const WW = 1620, WH = 900, WX = 150, WY = 122, PW = 560;
export function StudioWay({ t }: { t: number }) {
  const opened = GLIDE(clamp01((t - U.base - 0.3) / 0.8));
  const z = track(t, [[0, 1], [U.look - 0.15, 2.75, 1.25], [U.open + 0.15, 1.42, 1.3], [U.no - 0.2, 1, 1.2]]);
  const fx = track(t, [[0, 0.5], [U.look - 0.15, 0.862, 1.25], [U.open + 0.15, 0.8, 1.3], [U.no - 0.2, 0.5, 1.2]]);
  const fy = track(t, [[0, 0.5], [U.look - 0.15, 0.13, 1.25], [U.open + 0.15, 0.42, 1.3], [U.no - 0.2, 0.5, 1.2]]);
  const panel = GLIDE(clamp01((t - U.open - 0.05) / 0.75)), menu = pop(t, U.dots + 0.16, 230, 19) * (1 - ez(t, U.page + 0.1, U.page + 0.3)), page = pop(t, U.page + 0.16, 150, 19);
  const on1 = ez(t, U.on1, U.on1 + 0.25), on2 = ez(t, U.on2, U.on2 + 0.25), green = pop(t, U.dot + 0.35, 190, 14);
  const press = (a: number) => 1 - 0.09 * Math.exp(-(((t - a) / 0.07) ** 2));
  const spot = ez(t, U.icon - 0.25, U.icon + 0.35, INOUT) * (1 - ez(t, U.open - 0.05, U.open + 0.3));
  const tag = pop(t, U.name, 180, 15) * (1 - ez(t, U.open - 0.05, U.open + 0.2));
  const spin = 360 * GLIDE(clamp01((t - U.restart) / 1.3)), re = pop(t, U.restart - 0.1, 150, 17) * (1 - ez(t, U.dot + 0.1, U.dot + 0.45, IN));
  const IX = WW - 300, IY = 54 + 46; // assistant icon inside the window
  const row = (name: string, on: number, hot: boolean, dot?: boolean) => (
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "0 22px", height: 78, borderRadius: 16, background: hot ? "#2f3f26" : "#30333a", boxShadow: `0 0 0 ${hot ? 4 : 0}px ${LIME}`, fontFamily: SANS, fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em", color: "#fff" }}>
      {dot && <div style={{ width: 20, height: 20, borderRadius: 10, background: green > 0.05 ? "#2fd16b" : "#6b717b", boxShadow: green > 0.05 ? `0 0 0 ${(8 + 5 * Math.sin(t * 5)).toFixed(1)}px rgba(47,209,107,0.28)` : undefined, transform: `scale(${(1 + 0.5 * Math.sin(Math.PI * clamp01(green))).toFixed(3)})` }} />}<span style={{ flex: 1 }}>{name}</span><Toggle on={on} s={0.9} />
    </div>
  );
  const crumbs: [React.ReactNode, number][] = [[<><AssistantIcon size={40} color={LIME_INK} /> Assistant</>, U.open], [<span key="d" style={{ letterSpacing: "0.06em" }}>{"\u2022\u2022\u2022"}</span>, U.dots], ["Manage MCP Servers", U.manage], ["Quick connect", U.quick], ["Claude Desktop", U.on2 - 0.2]];
  const tiles: [string, string][] = [["Baseplate", "#8ec9ff"], ["Obby", "#a58bff"], ["Racing", "#ffb06a"], ["Village", "#7fd48f"], ["Castle", "#f08aa8"], ["Pirate Island", "#66c7d9"], ["City", "#9aa7bd"], ["Suburban", "#d6c07a"]];
  return (
    <>
      <div style={{ position: "absolute", inset: 0 }}>
        <div style={{ position: "absolute", left: WX, top: WY, width: WW, height: WH, transformOrigin: "0 0", transform: `translate(${(CW / 2 - WX - fx * WW * z).toFixed(2)}px, ${(CH / 2 + 30 - WY - fy * WH * z).toFixed(2)}px) scale(${z.toFixed(4)})` }}>
          <Win title="Roblox Studio" w={WW} h={WH}>
            {/* place with a baseplate */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#7cc4ff, #dcefff 70%)" }}>
              <svg width={WW} height={WH - 54} viewBox={`0 0 ${WW} ${WH - 54}`}>
                <g transform={`translate(${lerp(WW / 2, 520, panel).toFixed(1)} 480) scale(${lerp(1, 0.82, panel).toFixed(4)})`}><path d="M0-200 560 40 0 280-560 40z" fill="#7d8694" /><path d="M-560 40 0 280v46L-560 86z" fill="#565e6b" /><path d="M560 40 0 280v46L560 86z" fill="#666f7d" />{Array.from({ length: 13 }, (_, i) => i - 6).map((i) => <g key={i} stroke="#8f98a6" strokeWidth={2.4}><path d={`M${(i / 7 + 1) * 280} ${40 + (i / 7 - 1) * 120}L${(i / 7 - 1) * 280} ${40 + (i / 7 + 1) * 120}`} /><path d={`M${(-1 - i / 7) * 280} ${40 + (i / 7 - 1) * 120}L${(1 - i / 7) * 280} ${40 + (i / 7 + 1) * 120}`} /></g>)}<path d="M0 0 84 36 0 72-84 36z" fill="#aab3c0" /></g>
              </svg>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 92, background: "#2b2e34", display: "flex", alignItems: "center", gap: 12, padding: "0 26px", boxSizing: "border-box" }}>
              {["Home", "Model", "Avatar", "UI", "Script"].map((n, i) => <div key={n} style={{ fontFamily: SANS, fontSize: 25, fontWeight: 650, color: i ? "#9ea3ab" : "#fff", padding: "0 12px" }}>{n}</div>)}
            </div>
            {/* right end of the toolbar */}
            <div style={{ position: "absolute", left: WW - 520, top: 21, height: 50, width: 172, borderRadius: 11, background: "#2b4a94", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontSize: 23, fontWeight: 700, color: "#fff" }}>Collaborate</div>
            <div style={{ position: "absolute", left: IX - 26, top: 20, width: 52, height: 52, borderRadius: 13, background: t > U.name ? LIME : "#444952", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${press(U.open).toFixed(4)})` }}><AssistantIcon size={36} color={t > U.name ? LIME_INK : "#fff"} /></div>
            <svg width={30} height={32} viewBox="0 0 24 26" fill="#c9ccd2" style={{ position: "absolute", left: WW - 220, top: 30 }}><path d="M12 1a7 7 0 0 0-7 7v6l-3 5h20l-3-5V8a7 7 0 0 0-7-7zM9 21a3 3 0 0 0 6 0z" /></svg>
            <div style={{ position: "absolute", left: WW - 160, top: 25, width: 42, height: 42, borderRadius: 21, background: "#59b7ff" }}>{[12, 25].map((x) => <div key={x} style={{ position: "absolute", left: x, top: 14, width: 5, height: 9, borderRadius: 2, background: INK }} />)}</div>
            {/* assistant panel */}
            <div style={{ position: "absolute", top: 92, right: 0, width: PW, bottom: 0, background: "#202226", boxShadow: "-20px 0 50px rgba(0,0,0,0.3)", transform: `translateX(${((1 - panel) * (PW + 60)).toFixed(1)}px)` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 76, padding: "0 22px", background: "#2a2d33", fontFamily: SANS, fontSize: 31, fontWeight: 800, letterSpacing: "-0.03em", color: "#fff" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}><AssistantIcon size={34} />Assistant</div>
                <div style={{ display: "flex", gap: 7, padding: "17px 14px", borderRadius: 12, background: t > U.dots ? LIME : "#444952", transform: `scale(${press(U.dots + 0.12).toFixed(4)})` }}>{[0, 1, 2].map((i) => <div key={i} style={{ width: 10, height: 10, borderRadius: 5, background: t > U.dots ? LIME_INK : "#fff" }} />)}</div>
              </div>
              {menu > 0.01 && <div style={{ position: "absolute", right: 18, top: 84, width: 380, borderRadius: 18, background: "#3a3e46", boxShadow: "0 30px 60px rgba(0,0,0,0.5)", transform: `scale(${lerp(0.8, 1, menu).toFixed(4)})`, transformOrigin: "100% 0", opacity: Math.min(1, menu * 1.6), padding: 10, zIndex: 5 }}>{["Manage API Keys", "Manage MCP Servers"].map((m, i) => <div key={m} style={{ padding: "19px 18px", borderRadius: 12, fontFamily: SANS, fontSize: 30, fontWeight: 750, letterSpacing: "-0.025em", color: i && t > U.manage ? LIME_INK : "#fff", background: i && t > U.manage ? LIME : undefined, transform: i ? `scale(${press(U.page).toFixed(4)})` : undefined }}>{m}</div>)}</div>}
              {page > 0.01 && <div style={{ position: "absolute", left: 20, right: 20, top: 100, display: "flex", flexDirection: "column", gap: 13, opacity: Math.min(1, page * 1.6), transform: `translateY(${((1 - page) * 50).toFixed(1)}px)` }}>
                {row("Enable Studio as MCP server", on1, on1 > 0.5)}
                <div style={{ fontFamily: SANS, fontSize: 27, fontWeight: 750, color: t > U.quick ? LIME : "#9aa0a8", margin: "14px 0 0 4px" }}>Quick connect</div>
                {row("Claude Desktop", on2, on2 > 0.5, true)}
                {row("Claude Code", 0, false, false)}
                {row("Cursor", 0, false, false)}
              </div>}
            </div>
            {/* start page */}
            {opened < 1 && <div style={{ position: "absolute", inset: 0, background: "#202226", opacity: 1 - opened, transform: `scale(${lerp(1, 1.14, opened).toFixed(4)})`, transformOrigin: "20% 30%" }}>
              <div style={{ padding: "40px 54px 26px", fontFamily: SANS, fontSize: 46, fontWeight: 780, letterSpacing: "-0.04em", color: "#fff" }}>New experience</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 28, padding: "0 54px" }}>{tiles.map(([n, c], i) => { const k = pop(t, A1.studio + 0.15 + i * 0.05, 150, 19), sel = i === 0 ? ez(t, U.base - 0.1, U.base + 0.15) : 0; return <div key={n} style={{ height: 300, borderRadius: 20, background: "#2e3138", overflow: "hidden", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 60).toFixed(1)}px) scale(${(1 + 0.03 * sel).toFixed(4)})`, boxShadow: `0 0 0 ${(7 * sel).toFixed(1)}px ${LIME}` }}><div style={{ height: 222, background: `linear-gradient(${c}, #e9f4ff)`, position: "relative", overflow: "hidden" }}><svg width="100%" height="100%" viewBox="0 0 340 222"><path d="M170 96 330 164 170 232 10 164z" fill={i ? c : "#7d8694"} />{i > 0 && <g fill="#fff" opacity={0.85}><path d={["", "M90 130h44v40H90zM150 104h44v66h-44zM210 78h44v92h-44z", "M96 150q0-34 40-34h70q38 0 38 34v16H96z", "M110 110 170 66l60 44v66H110z", "M100 78h30v18h24V78h34v18h24V78h30v96H100z", "M170 60v90l70-20zM110 160h130l-20 26h-90z", "M96 90h40v86H96zM146 56h48v120h-48zM204 104h40v72h-40z", "M100 120 170 74l70 46v56H100z"][i]} /></g>}</svg></div><div style={{ padding: "18px 22px", fontFamily: SANS, fontSize: 29, fontWeight: 700, color: i ? "#a5abb4" : "#fff" }}>{n}</div></div>; })}</div>
            </div>}
            {/* spotlight on the tiny icon */}
            {spot > 0.01 && <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at ${IX}px 46px, rgba(5,8,14,0) 0, rgba(5,8,14,0) 46px, rgba(5,8,14,0.72) 74px)`, opacity: spot }} />}
          </Win>
          {tag > 0.01 && <div style={{ position: "absolute", left: IX - 200, top: IY + 38, width: 400, textAlign: "center", opacity: Math.min(1, tag * 2), transform: `translateY(${(Math.sin(t * 4) * 3).toFixed(2)}px) scale(${lerp(0.6, 1, tag).toFixed(4)})`, transformOrigin: "50% 0" }}><div style={{ width: 0, height: 0, margin: "0 auto -2px", borderLeft: "17px solid transparent", borderRight: "17px solid transparent", borderBottom: `20px solid ${LIME}` }} /><div style={{ display: "inline-block", padding: "7px 24px 15px", borderRadius: 16, background: LIME, boxShadow: `inset 0 -6px 0 ${EDGE}, 0 16px 34px rgba(10,20,40,0.3)`, ...type(50, LIME_INK) }}>Assistant</div></div>}
          <Cursor t={t} size={46} path={[[A1.studio + 0.3, 900, 820], [U.base + 0.05, 240, 300, true], [U.look + 0.2, 980, 420], [U.open, IX + 4, IY + 4, true], [U.dots + 0.12, WW - 50, 188, true], [U.page, WW - 190, 326, true], [U.on1, WW - 60, 290, true], [U.on2, WW - 60, 438, true], [U.restart + 0.3, WW - 300, 640]]} />
        </div>
      </div>
      {re > 0.01 && <div style={{ position: "absolute", left: 330, top: 330, opacity: Math.min(1, re * 2), transform: `scale(${lerp(0.6, 1, re).toFixed(4)})`, textAlign: "center" }}><div style={{ transform: `rotate(${spin.toFixed(1)}deg)` }}><ClaudeIcon size={300} /></div><div style={{ marginTop: 34, display: "inline-block", ...card, borderRadius: 24, padding: "12px 34px 20px", ...type(60) }}>Restart</div></div>}
      <Burst t={t} at={U.yes + 0.05} x={1240} y={600} n={30} />
      {t > U.no - 0.2 && (() => { const k = pop(t, U.no - 0.05, 140, 18), r = 360 * GLIDE(clamp01((t - U.both + 0.35) / 1.1)); return <div style={{ position: "absolute", left: 850, top: 330, width: 940, ...card, borderRadius: 48, padding: "44px 0 52px", textAlign: "center", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 120).toFixed(1)}px) scale(${lerp(0.85, 1, k).toFixed(4)})`, zIndex: 8 }}><div style={type(92)}>No green dot?</div><div style={{ display: "flex", justifyContent: "center", gap: 70, margin: "40px 0 30px" }}><div style={{ transform: `rotate(${r.toFixed(1)}deg)` }}><StudioIcon size={170} /></div><div style={{ transform: `rotate(${r.toFixed(1)}deg)` }}><ClaudeIcon size={170} /></div></div><Line t={t} size={84} words={[["Restart", q("Restart", 2)], ["both", U.both, "slab"], ["apps", q("apps", 2)]]} /></div>; })()}
      {/* the way, to pause and copy */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 30, display: "flex", justifyContent: "center", gap: 14, zIndex: 9, transformOrigin: "50% 100%", transform: `translateX(${(280 * ez(t, 90.7, 91.5, INOUT)).toFixed(1)}px) scale(${lerp(1, 0.78, ez(t, 90.7, 91.5, INOUT)).toFixed(4)})` }}>{crumbs.map(([n, a], i) => { const k = pop(t, a, 170, 17) * (1 - ez(t, U.no - 0.3, U.no, IN)); return k > 0.01 && <div key={i} style={{ height: 72, padding: "0 28px 8px", borderRadius: 20, background: LIME, boxShadow: `inset 0 -7px 0 ${EDGE}, 0 0 0 7px ${BG}, 0 18px 36px rgba(15,20,40,0.2)`, display: "flex", alignItems: "center", gap: 14, ...type(40, LIME_INK), letterSpacing: "-0.04em", whiteSpace: "nowrap", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 70).toFixed(1)}px)` }}>{n}</div>; })}</div>
    </>
  );
}

/* ------------------------------------------------------------ step 2: the prompt */

const p = (w: string, n = 1) => at("s2", w, n);
export const A2 = { type: p("Because"), four: p("So"), doc: p("Then"), plan: p("Now") };
export function Ch2({ t }: { t: number }) {
  return (
    <>
      <Chapter t={t} n={2} size={156} lines={[[["The", p("The")], ["prompt", p("prompt"), "slab"]]]} />
      <div style={{ position: "absolute", left: 960, top: 850, display: "flex", gap: 22 }}>{[0, 1, 2, 3, 4].map((i) => { const k = pop(t, p("this") + i * 0.07, 170, 17), fall = GLIDE(clamp01((t - p("die") + 0.15 - i * 0.09) / 0.5)); return k > 0.01 && <div key={i} style={{ opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 100 + 34 * fall).toFixed(1)}px) rotate(${(fall * 82).toFixed(1)}deg)`, transformOrigin: "80% 90%", filter: `grayscale(${fall.toFixed(2)}) opacity(${(1 - 0.35 * fall).toFixed(2)})` }}><Brick n="" size={128} tone="lime" /><div style={{ position: "absolute", left: 0, right: 0, top: 30, textAlign: "center" }}><svg width={70} height={60} viewBox="0 0 70 60"><g fill={LIME_INK}><rect x={12} y={6} width={11} height={16} rx={4} /><rect x={47} y={6} width={11} height={16} rx={4} /></g><path d={`M16 ${lerp(38, 48, fall)}Q35 ${lerp(56, 32, fall)} 54 ${lerp(38, 48, fall)}`} fill="none" stroke={LIME_INK} strokeWidth={7} strokeLinecap="round" /></svg></div></div>; })}</div>
    </>
  );
}

export function Ask({ t, x, y, w, h, text, sent, size = 66, done }: { t: number; x: number; y: number; w: number; h: number; text: string; sent: number; size?: number; done?: boolean }) {
  const s = t > sent;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, ...card, borderRadius: 42, padding: "34px 42px", boxSizing: "border-box" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: SANS, fontSize: 32, fontWeight: 700, color: GREY }}><ClaudeIcon size={52} spin={t * 20} />Claude</div>
      <div style={{ ...type(size), fontWeight: 750, letterSpacing: "-0.045em", lineHeight: 1.14, marginTop: 22, whiteSpace: "pre-line" }}>{text || <span style={{ color: "#b8bdc6" }}>Your prompt</span>}{!s && !done && caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div>
      <div style={{ position: "absolute", right: 30, bottom: 30, width: 86, height: 86, borderRadius: 24, background: s ? LIME : INK, boxShadow: `inset 0 -8px 0 ${s ? EDGE : "#000"}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${(1 - 0.16 * Math.exp(-(((t - sent) / 0.08) ** 2))).toFixed(4)})` }}><Up size={46} color={s ? LIME_INK : "#fff"} /></div>
    </div>
  );
}

export function BadPrompt({ t }: { t: number }) {
  const me = TAKE.filter((w) => w.sp && w.c === "s2"), text = me.map((w) => w.w.slice(0, Math.round(clamp01((t - w.s + 0.05) / 0.2) * w.w.length))).filter(Boolean).join(" ");
  const send = me[me.length - 1].e + 0.05, g = ez(t, send + 0.05, send + 0.9, INOUT), k = pop(t, A2.type - 0.1, 130, 19);
  const cam = film(t, [[send - 1, { yaw: 20, zoom: 0.72, cx: 1390, cy: 610 }], [send - 0.5, { yaw: 60 }, 5]]);
  const qs: [string, number, number, number][] = [["Who am I?", 1010, 250, p("AI")], ["What do I do?", 1420, 200, p("has")], ["Can I lose?", 960, 830, p("guess")], ["Why a volcano?", 1390, 880, p("guess") + 0.2], ["What for?", 1590, 560, p("everything")]];
  return (
    <>
      <div style={{ opacity: g }}><Island t={t} w={CW} h={CH} cam={cam} world={{ land: g, mess: 0.75 + 0.05 * Math.sin(t * 2), crystals: 0, shop: 0, palms: 0, dock: 0, smoke: 0.4 }} /></div>
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 90).toFixed(1)}px)` }}><Ask t={t} x={100} y={350} w={790} h={390} text={text} sent={send} size={82} /></div>
      {qs.map(([s, x, y, a], i) => { const j = pop(t, a, 180, 15); return j > 0.01 && <div key={s} style={{ position: "absolute", left: x, top: y + 9 * Math.sin(t * 1.5 + i * 2), padding: "12px 34px 20px", borderRadius: 26, background: INK, boxShadow: "inset 0 -8px 0 #000, 0 24px 50px rgba(15,20,40,0.28)", ...type(58, "#fff"), whiteSpace: "nowrap", opacity: Math.min(1, j * 2), transform: `scale(${lerp(0.5, 1, j).toFixed(4)}) rotate(${[-4, 3, 3, -3, 5][i]}deg)` }}>{s}</div>; })}
    </>
  );
}

export function FourQuestions({ t }: { t: number }) {
  const Q: [string, string, number, number, Partial<World>, Parameters<typeof film>[1][0][1]][] = [
    ["Who are\nyou?", "A miner", p("Who"), p("miner"), {}, { yaw: 40, zoom: 5.4, at: [6, 1.4, 1.95] }],
    ["What do\nyou do?", "Mine and sell", p("What"), p("mine"), {}, { yaw: 60, zoom: 4.4, at: [6, -4, 1.9] }],
    ["What gets\nbetter?", "Your pickaxe", p("What", 2), p("better", 2), {}, {}],
    ["What can\ngo wrong?", "It erupts", p("And", 4), p("erupts"), { erupt: Math.max(0.01, t - p("volcano", 2) + 0.4) }, { yaw: 40, zoom: 1.7, at: [-2.6, -2.6, 4.2] }],
  ];
  const four = p("four"), up = ez(t, four - 0.3, four + 0.3, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 118 }}><Line t={t} size={104} words={[["4", p("four")], ["questions", p("questions"), "slab"]]} /></div>
      {t < four + 0.6 && <div style={{ position: "absolute", left: 0, right: 0, top: lerp(400, 250, up), opacity: 1 - ez(t, four - 0.12, four + 0.16, IN), transform: `scale(${lerp(1, 0.72, up).toFixed(4)})` }}><Line t={t} size={230} words={[["A", p("So") + 0.24], ["good", p("good")], ["prompt", p("prompt", 2), "slab"]]} /></div>}
      {Q.map((_, i) => { const k = pop(t, four - 0.05 + i * 0.09, 120, 18), gone = ez(t, Q[i][2] + 0.1, Q[i][2] + 0.4); return k > 0.01 && gone < 1 && <div key={i} style={{ position: "absolute", left: 88 + i * 445, top: 286, width: 410, height: 700, borderRadius: 40, boxSizing: "border-box", border: "6px dashed #ccd2dc", background: "rgba(255,255,255,0.6)", opacity: Math.min(1, k * 2) * (1 - gone), transform: `translateY(${((1 - k) * 220).toFixed(1)}px)`, display: "flex", alignItems: "center", justifyContent: "center", ...type(230, "#d3d8e1") }}>?</div>; })}
      {Q.map(([s, ans, a, b, world, cam], i) => {
        const k = pop(t, a, 130, 17), j = ez(t, b - 0.05, b + 0.45, INOUT), y = pop(t, b, 170, 16), W = 410, HH = 330;
        return k > 0.01 && (
          <div key={i} style={{ position: "absolute", left: 88 + i * 445, top: 286 - 16 * Math.sin(Math.PI * clamp01((t - b) / 0.5)), width: W, height: 700, borderRadius: 40, ...card, overflow: "hidden", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 160).toFixed(1)}px) scale(${lerp(0.86, 1, k).toFixed(4)}) rotate(${((1 - k) * (i - 1.5) * 3).toFixed(2)}deg)`, boxShadow: `0 34px 80px rgba(15,20,40,0.15), inset 0 0 0 2px #e9ebf0, 0 0 0 ${(7 * j).toFixed(1)}px ${LIME}` }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: W, height: HH, overflow: "hidden", background: "#eef1f5", filter: `grayscale(${(1 - j).toFixed(2)})`, opacity: lerp(0.5, 1, j) }}>
              {i === 2 ? <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#e8f3ff, #fff3c9)", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ transform: `rotate(${(j * 360).toFixed(1)}deg) scale(${lerp(0.9, 1.1, j)})` }}><PICK size={250} gold={j} t={t} /></div></div> : <Island t={t} w={W} h={HH} cam={{ cx: W / 2, cy: HH / 2, ...cam }} world={{ sea: "full", ...(i === 3 && t < p("volcano", 2) - 0.4 ? {} : world), guys: [{ ...MINER, x: 6, y: 1.5, face: 0.85, arms: t > p("miner") ? ("up" as const) : ("down" as const) }, { ...MINER, x: 5.45, y: -3.65, face: -0.69, arms: "mine" as const, swing: t > b - 0.2 ? 0.5 - 0.5 * Math.cos((t - b) * 7.4) : 0 }].slice(i === 0 ? 0 : 1, i === 0 ? 1 : 2) }} />}
            </div>
            <div style={{ position: "absolute", left: 36, top: HH + 34, ...type(72), whiteSpace: "pre-line" }}>{s}</div>
            {y > 0.01 && <div style={{ position: "absolute", left: 28, right: 28, bottom: 32, padding: "14px 0 24px", textAlign: "center", borderRadius: 22, background: LIME, boxShadow: `inset 0 -8px 0 ${EDGE}`, ...type(54, LIME_INK), whiteSpace: "nowrap", opacity: Math.min(1, y * 2), transform: `scale(${lerp(0.7, 1, y).toFixed(4)})` }}>{ans}</div>}
          </div>
        );
      })}
    </>
  );
}

const PROMPT = ["You\u2019re a miner on a volcano island.", "You mine crystals and sell them.", "You buy better pickaxes.", "Every 3 minutes, the volcano erupts."];
export function LastLine({ t }: { t: number }) {
  const a = A2.doc, d = p("Dont"), s = p("Show");
  const l1 = ez(t, d - 0.12, d + 0.35, OUT), k = pop(t, a - 0.15, 130, 19);
  return (
    <div style={{ position: "absolute", left: 110, top: 150, width: 1220, ...card, borderRadius: 50, padding: "50px 60px 60px", boxSizing: "border-box", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 110).toFixed(1)}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: SANS, fontSize: 36, fontWeight: 700, color: GREY }}><ClaudeIcon size={64} spin={t * 20} />Your prompt</div>
      {PROMPT.map((s2, i) => { const u = ez(t, a + i * 0.24, a + 0.5 + i * 0.24, OUT); return <div key={i} style={{ marginTop: i ? 20 : 34, ...type(60, "#5a616c"), fontWeight: 700, letterSpacing: "-0.045em", opacity: u * (1 - 0.45 * ez(t, d - 0.3, d)), transform: `translateX(${((1 - u) * 60).toFixed(1)}px)` }}>{s2}</div>; })}
      <div style={{ position: "relative", marginTop: 46, height: 292 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 34, background: LIME, boxShadow: `inset 0 -13px 0 ${EDGE}, 0 30px 60px rgba(60,120,20,0.22)`, transform: `scaleX(${l1.toFixed(4)})`, transformOrigin: "0 50%" }} />
        {t < d - 0.1 && <div style={{ position: "absolute", inset: 0, borderRadius: 34, border: `5px dashed ${GREY}`, opacity: 0.6 * ez(t, p("one") - 0.1, p("one") + 0.3), display: "flex", alignItems: "center", paddingLeft: 40, ...type(66, GREY) }}>+ one last line</div>}
        <div style={{ position: "absolute", left: 26, top: 32 }}><Line t={t} align="left" size={90} color={LIME_INK} words={[["Don\u2019t", d], ["build", p("build")], ["yet.", p("yet")]]} /><Line t={t} align="left" size={90} color={LIME_INK} words={[["Show", s], ["me", p("me", 2)], ["your", p("your")], ["plan", p("plan")], ["first.", p("first")]]} style={{ marginTop: 6 }} /></div>
      </div>
    </div>
  );
}

export function Plan({ t }: { t: number }) {
  const a = A2.plan, c1 = p("change") + 0.15, c2 = p("seconds"), k = pop(t, a - 0.15, 130, 19);
  const rows: [string, string, string, number][] = [["Island", "small", "big", c1], ["Crystals", "10", "30", c2], ["Shop", "3 pickaxes", "3 pickaxes", 99], ["Volcano", "every 3 min", "every 3 min", 99]];
  const cam = film(t, [[a - 1, { yaw: 24, zoom: 0.62, cx: 1420, cy: 600 }], [a - 0.9, { yaw: 56 }, 6]]);
  const grow = ez(t, c1 + 0.1, c1 + 0.9, INOUT);
  return (
    <>
      <div style={{ filter: "grayscale(1) brightness(1.12)", opacity: 0.42 }}><Island t={t} w={CW} h={CH} cam={{ ...cam, zoom: 0.58 * lerp(0.86, 1.06, grow) }} world={{ smoke: 0 }} /></div>
      <div style={{ position: "absolute", left: 1140, top: 850, width: 560, textAlign: "center" }}><In t={t} a={p("before", 2)} style={{ left: 0, right: 0 }}><div style={{ display: "inline-block", padding: "12px 36px 22px", borderRadius: 26, background: INK, boxShadow: "inset 0 -8px 0 #000", ...type(58, "#fff"), whiteSpace: "nowrap" }}>Nothing built yet</div></In></div>
      <div style={{ position: "absolute", left: 110, top: 170, width: 900, ...card, borderRadius: 48, padding: "44px 50px 50px", boxSizing: "border-box", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 110).toFixed(1)}px)` }}>
        <div style={type(96)}>The plan</div>
        {rows.map(([n, v0, v1, c], i) => { const j = pop(t, a + 0.1 + i * 0.1, 150, 18), u = ez(t, c, c + 0.4, INOUT), hot = Math.exp(-(((t - c - 0.2) / 0.6) ** 2)); return <div key={n} style={{ marginTop: i ? 18 : 34, height: 122, borderRadius: 26, background: "#f3f5f8", display: "flex", alignItems: "center", gap: 26, padding: "0 30px", opacity: Math.min(1, j * 2), transform: `translateX(${((1 - j) * 90).toFixed(1)}px)`, boxShadow: `0 0 0 ${(6 * hot).toFixed(1)}px ${LIME}` }}><Brick n={i + 1} size={66} tone={u > 0.5 ? "lime" : "ink"} /><div style={{ flex: 1, ...type(62) }}>{n}</div><div style={{ position: "relative", height: 74, width: 330, overflow: "hidden", ...type(54, "#6b727d") }}><div style={{ position: "absolute", right: 0, top: 8, whiteSpace: "nowrap", transform: `translateY(${(-u * 120).toFixed(1)}%)` }}>{v0}</div><div style={{ position: "absolute", right: 0, top: 8, whiteSpace: "nowrap", color: v0 === v1 ? undefined : "#3f8a12", transform: `translateY(${((1 - u) * 120).toFixed(1)}%)` }}>{v1}</div></div></div>; })}
      </div>
      <Cursor t={t} size={74} path={[[a + 0.2, 1180, 900], [c1, 880, 400, true], [c2, 880, 540, true], [c2 + 0.9, 1080, 700]]} />
    </>
  );
}
void [Skeptic, Slab, Check, CRYSTALS];
