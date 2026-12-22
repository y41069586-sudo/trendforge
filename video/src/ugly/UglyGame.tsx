/**
 * "Why your Roblox game looks ugly" (9:16, 60 fps, 50.5 s): one gray level gets better with
 * every tip, plus a doubter inside the game. Same format as the other how-to shorts (white wavy
 * grid, step bar, number bricks, captions, mascot). The level is a Blender illustration
 * (mascot/props.py, scene "glow") and tagged as such; the tips use tools of the official Roblox
 * Studio MCP server (screen_capture, search_asset, execute_luau) and Lighting.LightingStyle.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BG, Scene, WavyGrid, caret, typed } from "../short/kit";
import { CLAY, ClaudeTile, EXPO, INK, LIME, LIME_D, Label, NumberBrick, Pieces, RBrick, StepBar, Stretch, UI, episode, ez, lerp, pulse, sp, wide } from "../two/kit";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const UGLY_DURATION = 3030;
const END = UGLY_DURATION / 60;
const { VO, at, stand, Mascot, Captions } = episode({
  raw: RAW, layout: LAYOUT, tips: {}, dir: "ugly", frames: UGLY_DURATION,
  keywords: "gray baseplate light realistic sunset colors three map trees rocks lamps move coins doors sound crazy screenshot ten worst sky clouds risebrick five waitlist risebrickcom",
});
const pad = (n: number) => String(n).padStart(4, "0");
const px = (n: number) => `${n.toFixed(1)}px`;
const RED = "#ff4438";
const RED_D = "#a81f15";
const PALETTE = ["#55b45f", "#ffeccb", "#ff7358"];

/* chapters */
const BRO = at("Bro") - 0.1;
const T = [1, 2, 3, 4, 5].map((n) => at("Step", n) - 0.1);
const T6 = at("By") - 0.06;
const T7 = at("Now") - 0.1;
const LOOP = END - 0.62;
/* the level changes on these words */
const LIGHT = at("sunset") - 0.12;
const COLOR = at("only") - 0.1;
const FILL = at("trees") - 0.12;
const MOVE = at("Coins") - 0.05;
const SHOT = at("screenshot") + 0.1;
const FOUR = at("four", 2) - 0.05;
const CLOUDS = at("adds") + 0.02;
const NINE = at("checks") + 0.3;

/* ------------------------------------------------------------ the level */

const GW = 1000;
const GH = 820;
/** which rendered frame (30 fps) belongs to video time t */
function levelFrame(t: number) {
  const run = (a: number, first: number, last: number) => Math.min(last, first + Math.floor((t - a) * 30));
  if (t < LIGHT) return 1;
  if (t < COLOR) return run(LIGHT, 1, 26);
  if (t < FILL) return run(COLOR, 27, 62);
  if (t < MOVE) return run(FILL, 63, 122);
  if (t < MOVE + 104 / 30) return run(MOVE, 123, 226);
  if (t < CLOUDS) return 227 + (Math.floor((t - MOVE - 104 / 30) * 30) % 60);
  if (t < CLOUDS + 2) return run(CLOUDS, 287, 346);
  return 347 + (Math.floor((t - CLOUDS - 2) * 30) % 60);
}

function Sky({ warm }: { warm: number }) {
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#a8b9c9, #c6d0d9 55%)" }} />
      <div style={{ position: "absolute", inset: 0, opacity: warm, background: "linear-gradient(#5a62bd 0%, #a873c4 24%, #f58d86 42%, #ffc98a 57%)" }} />
      <div style={{ position: "absolute", left: -150, top: 130, width: 620, height: 620, opacity: warm, background: "radial-gradient(circle, rgba(255,244,205,0.95) 0 12%, rgba(255,214,140,0.55) 20%, rgba(255,190,120,0) 62%)" }} />
    </>
  );
}

/** camera inside the picture: zoom z on the point (fx, fy) of the 1000x820 frame */
function Shot({ n, warm, z = 1, fx = 500, fy = 410, hires }: { n: number; warm: number; z?: number; fx?: number; fy?: number; hires?: string }) {
  const x = Math.min(0, Math.max(GW - GW * z, GW / 2 - fx * z));
  const y = Math.min(0, Math.max(GH - GH * z, GH / 2 - fy * z));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: GW, height: GH, transformOrigin: "0 0", transform: `translate(${px(x)}, ${px(y)}) scale(${z.toFixed(4)})` }}>
      <Sky warm={warm} />
      <Img src={staticFile(hires ?? `props/glow/p_${pad(n)}.png`)} style={{ position: "absolute", left: 0, top: 0, width: GW, height: GH }} />
    </div>
  );
}

function Frame({ x = 40, y, s = 1, r = 0, children, over, style }: { x?: number; y: number; s?: number; r?: number; children: React.ReactNode; over?: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: GW, height: GH, transform: `scale(${s.toFixed(4)}) rotate(${r.toFixed(2)}deg)`, transformOrigin: "50% 0", ...style }}>
      <div style={{ position: "absolute", inset: -12, borderRadius: 46, background: "#fff", boxShadow: "0 30px 70px rgba(30,40,60,0.28), 0 4px 14px rgba(30,40,60,0.14)" }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 36, overflow: "hidden" }}>{children}</div>
      {over}
    </div>
  );
}

/** the player in the level talks (second voice) */
function Bubble({ t, words, a, b, x, y, right }: { right?: boolean; t: number; words: [string, number][]; a: number; b: number; x: number; y: number }) {
  if (t < a || t > b + 0.2) return null;
  const p = sp(t, a, { damping: 15, stiffness: 240 }) * (1 - ez(t, b, b + 0.18));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${p.toFixed(4)}) rotate(-1.5deg)`, transformOrigin: right ? "90% 100%" : "10% 100%", width: 560, background: "#fff", borderRadius: 44, padding: "30px 40px 36px", boxShadow: "0 18px 40px rgba(20,20,40,0.3)", boxSizing: "border-box", ...wide(78, 98, 860, INK), lineHeight: 1.06, whiteSpace: "normal" }}>
      <svg width={90} height={70} viewBox="0 0 90 70" style={{ position: "absolute", ...(right ? { right: 46, transform: "scaleX(-1)" } : { left: 50 }), bottom: -58 }}><path d="M0 0h80C62 14 34 40 6 66 14 42 12 20 0 0z" fill="#fff" /></svg>
      {words.map(([w, s], i) => <span key={i} style={{ color: t > s - 0.04 ? INK : "#c4c9d0" }}>{w} </span>)}
    </div>
  );
}

/* ------------------------------------------------------------ 1 hook: before / after */

function Hook({ t }: { t: number }) {
  const z = ez(t, BRO - 0.06, BRO + 0.32, EXPO) - ez(t, at("Its") - 0.06, at("Its") + 0.34, EXPO);
  // the divider: half and half on the cover, ugly wins, then AI wins, then back
  const cut = 0.5 + 0.42 * ez(t, at("ugly") - 0.12, at("ugly") + 0.3, EXPO) - 0.9 * ez(t, at("AI") + 0.05, at("fixes") + 0.35, EXPO) + 0.98 * ez(t, at("Save") - 0.05, at("this") + 0.35, EXPO) + (t < at("ugly") ? 0.018 * Math.sin(t * 5) * Math.min(1, Math.max(0, t) * 3) : 0);
  const loop = 347 + ((((Math.floor(t * 30) % 60) + 60) % 60));
  const hit = (w: string) => 1 + 0.05 * pulse(t, at(w) - 0.03, 0.1);
  const up = ez(t, BRO - 0.1, BRO + 0.28, EXPO);
  const s = lerp(0.9, 1, up);
  const y = lerp(596, 330, up);
  const save = sp(t, at("Save") - 0.06, { damping: 18, stiffness: 230 }) * (1 - up);
  const uglyShake = 9 * Math.sin(t * 80) * (t > at("ugly") ? Math.exp(-(t - at("ugly")) * 7) : 0);
  const fill = ez(t, at("this") - 0.06, at("this") + 0.2, EXPO);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, transform: `translateY(${px(-700 * up)})` }}>
        <div style={{ textAlign: "center", ...wide(96, 100, 880, INK), lineHeight: 1, transform: `scale(${hit("Why")})` }}>Why your</div>
        <div style={{ textAlign: "center", ...wide(160, 100, 900, INK), lineHeight: 1, marginTop: -4, transform: `scale(${hit("Roblox")})` }}>Roblox game</div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 12, transform: `translateX(${px(uglyShake)}) scale(${hit("ugly")}) rotate(-2deg)` }}>
          <div style={{ background: RED, borderRadius: 26, boxShadow: `0 13px 0 ${RED_D}`, padding: "6px 34px 16px", ...wide(138, 100, 900, "#fff"), lineHeight: 1 }}>looks ugly</div>
        </div>
      </div>
      <Frame y={y} s={s} over={
        <>
          {z < 0.02 && up < 0.02 && cut > 0.03 && cut < 0.97 && (
            <div style={{ position: "absolute", left: GW * cut - 7, top: -12, bottom: -12, width: 14, background: "#fff", boxShadow: "0 0 24px rgba(0,0,0,0.25)" }}>
              <div style={{ position: "absolute", left: -41, top: "52%", width: 96, height: 96, borderRadius: 26, background: "#fff", boxShadow: "0 8px 24px rgba(0,0,0,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width={58} height={40} viewBox="0 0 58 40"><path d="M18 5 4 20l14 15M40 5l14 15-14 15" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
            </div>
          )}
          <Bubble t={t} a={BRO} b={at("Its") - 0.1} x={400} y={56} words={[["Bro,", at("Bro")], ["my", at("my")], ["game", at("game", 2)], ["looks", at("looks", 2)], ["fine.", at("fine")]]} />
          <Label x={22} y={GH - 62}>Illustration</Label>
        </>
      }>
        <Shot n={loop} warm={1} />
        <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${((1 - Math.min(1, cut)) * 100).toFixed(3)}% 0 0)` }}>
          <Shot n={1} warm={0} z={1 + 1.05 * z} fx={330} fy={500} hires="props/glow-ugly.png" />
        </div>
      </Frame>
      {save > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1150, display: "flex", justifyContent: "center", transform: `rotate(-2deg) scale(${save.toFixed(4)})` }}>
          <div style={{ background: LIME, borderRadius: 30, boxShadow: `0 13px 0 ${LIME_D}`, padding: "14px 36px 18px 28px", display: "flex", alignItems: "center", gap: 22, ...wide(104, 100, 900, INK), lineHeight: 1 }}>
            <svg width={66} height={86} viewBox="0 0 100 130"><defs><clipPath id="sv"><rect x={0} y={130 - 130 * fill} width={100} height={130} /></clipPath></defs><path d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill="none" stroke={INK} strokeWidth={14} strokeLinejoin="round" /><path clipPath="url(#sv)" d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill={INK} /></svg>
            Save this
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ 2-6 the five steps */

type Ask = { text: string; a: number; b: number; send: number; out: number };
const ASKS: Ask[] = [
  { text: "Set the lighting style to Realistic and make it sunset", a: at("Set"), b: LIGHT - 0.2, send: LIGHT - 0.08, out: T[1] - 0.05 },
  { text: "Use only these three colors", a: at("tell", 2) - 0.05, b: COLOR + 0.3, send: COLOR + 0.02, out: T[2] - 0.05 },
  { text: "Search the Creator Store for trees, rocks and lamps", a: at("Search"), b: FILL - 0.1, send: FILL - 0.04, out: T[3] - 0.05 },
  { text: "Make coins spin, doors swing and pickups play a sound", a: at("make", 2), b: MOVE + 0.02, send: MOVE, out: T[4] - 0.05 },
  { text: "Take a screenshot, rate it out of 10 and fix the worst thing", a: at("Take") - 0.1, b: SHOT + 0.55, send: at("run") + 0.12, out: T6 - 0.02 },
];

/** the prompt you can copy: big, one or two lines, at the lower edge of the picture */
function Prompt({ t }: { t: number }) {
  const q = ASKS.find((c) => t > c.a - 0.12 && t < c.out + 0.3);
  if (!q) return null;
  const p = sp(t, q.a - 0.12, { damping: 18, stiffness: 190 });
  const o = ez(t, q.out, q.out + 0.25, EXPO);
  const text = typed(q.text, t, q.a - 0.04, q.b);
  const press = pulse(t, q.send, 0.07);
  return (
    <div style={{ position: "absolute", left: 66, top: 958, width: 948, minHeight: 168, borderRadius: 40, background: "#fff", boxShadow: "0 22px 50px rgba(30,40,60,0.3), 0 3px 10px rgba(30,40,60,0.15)", transform: `translateY(${px((1 - p) * 90 + o * 60)}) scale(${lerp(0.9, 1, p).toFixed(4)})`, opacity: Math.min(1, p * 1.6) * (1 - o), display: "flex", alignItems: "center", boxSizing: "border-box", padding: "22px 26px 24px 128px" }}>
      <ClaudeTile t={t} x={70} y={84} size={112} />
      <div style={{ width: 660, fontFamily: UI, fontWeight: 700, fontSize: 48, lineHeight: 1.14, letterSpacing: "-0.035em", color: INK }}>{text}<span style={{ display: "inline-block", width: 6, height: 46, marginLeft: 5, marginBottom: -8, background: CLAY, opacity: t < q.b || caret(t) ? 1 : 0.15 }} /></div>
      <div style={{ position: "absolute", right: 28, bottom: 36, width: 96, height: 90, borderRadius: 26, background: LIME, boxShadow: `0 ${px(9 - 8 * press)} 0 ${LIME_D}`, transform: `translateY(${px(8 * press)})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={50} height={50} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke={INK} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    </div>
  );
}

function Score({ t }: { t: number }) {
  const a = at("rate") - 0.1;
  if (t < a) return null;
  const p = sp(t, a, { damping: 15, stiffness: 220 });
  const again = at("run") + 0.12;
  const known = (t > FOUR && t < again) || t > NINE;
  const good = t > NINE;
  const land = good ? NINE : FOUR;
  const n = known ? (good ? 9 : 4) : 1 + (Math.floor(t * 14) % 9);
  const k = p * (1 + (known ? 0.35 * pulse(t, land, 0.09) : 0));
  const col = known ? (good ? LIME : RED) : "#fff";
  const edge = known ? (good ? LIME_D : RED_D) : "#c9d0d9";
  return (
    <div style={{ position: "absolute", right: 26, top: 26, transform: `rotate(${known ? 5 : 0}deg) scale(${k.toFixed(4)})`, transformOrigin: "80% 30%", background: col, borderRadius: 34, boxShadow: `0 13px 0 ${edge}, 0 34px 40px rgba(20,20,40,0.3)`, padding: "14px 32px 22px", display: "flex", alignItems: "baseline", ...wide(150, 100, 900, known && !good ? "#fff" : INK), lineHeight: 1 }}>
      <span style={{ display: "inline-block", width: 92, textAlign: "center" }}>{known || t < again || t > at("checks") ? n : 4}</span><span style={{ fontSize: 74 }}>/10</span>
    </div>
  );
}

function Steps({ t }: { t: number }) {
  const frozen = t > SHOT && t < CLOUDS;
  const zoom = ez(t, at("Wait") - 0.16, at("Wait") + 0.2, EXPO) - ez(t, at("it", 6) - 0.12, at("it", 6) + 0.3, EXPO);
  const z4 = 0.5 * (ez(t, MOVE + 0.1, MOVE + 1.2, Easing.inOut(Easing.quad)) - ez(t, T[4] - 0.2, T[4] + 0.4, EXPO));
  const flash = t > SHOT ? Math.exp(-(t - SHOT) * 7) : 0;
  const warm = ez(t, LIGHT, LIGHT + 0.75);
  const kick = [LIGHT, COLOR, FILL, FILL + 0.6, FILL + 1.25, CLOUDS + 0.2].reduce((v, a) => v + 0.014 * pulse(t, a, 0.1), 0);
  const snap = pulse(t, SHOT, 0.08);
  const out = ez(t, T6 - 0.04, T6 + 0.3, EXPO);
  const spot = ez(t, at("spots") - 0.05, at("spots") + 0.3, EXPO) * (1 - ez(t, CLOUDS, CLOUDS + 0.2));
  const fz = zoom > 0 ? zoom : z4;
  return (
    <Frame y={lerp(330, 300, ez(t, T[0], T[0] + 0.4, EXPO)) - 1300 * out} s={(1 + kick - 0.05 * snap)} over={
      <>
        {t > T[4] && <Score t={t} />}
        <Bubble right t={t} a={at("Wait") - 0.08} b={at("it", 6) - 0.12} x={36} y={196} words={[["Wait,", at("Wait")], ["it", at("it", 5)], ["gave", at("gave")], ["me", at("me")], ["a", at("a", 4)], ["four?", at("four", 2)]]} />
        <Label x={22} y={20}>Illustration</Label>
        {t > T[0] + 0.55 && t < LIGHT + 0.2 && (
          <div style={{ position: "absolute", right: 24, top: 22, background: "#fff", borderRadius: 24, padding: "14px 26px 16px", boxShadow: "0 10px 24px rgba(20,20,40,0.2)", fontFamily: UI, fontWeight: 700, fontSize: 34, lineHeight: 1.15, letterSpacing: "-0.03em", color: INK, transform: `scale(${(sp(t, T[0] + 0.6, { damping: 18, stiffness: 220 }) * (1 - ez(t, LIGHT, LIGHT + 0.18))).toFixed(4)})`, transformOrigin: "100% 0" }}>You need: Claude connected<br />to Roblox Studio (MCP)</div>
        )}
      </>
    }>
      <Shot n={frozen ? 246 : levelFrame(t)} hires={frozen ? "props/glow-shot.png" : undefined} warm={warm} z={1 + (zoom > 0 ? 0.9 : 1) * fz} fx={zoom > 0 ? 610 : 640} fy={zoom > 0 ? 330 : 420} />
      {spot > 0.01 && (
        <svg width={GW} height={GH} style={{ position: "absolute", inset: 0, opacity: spot }}>
          <path d={`M60 150V60H150M${GW - 420} 60h90v90M${GW - 330} 220v90h-90M150 310H60V220`} fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" style={{ transformOrigin: "365px 185px", transform: `scale(${lerp(1.25, 1 + 0.02 * Math.sin(t * 12), spot).toFixed(3)})` }} />
        </svg>
      )}
      {frozen && t < at("Wait") && <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 0 18px rgba(255,255,255,0.9)", borderRadius: 36 }} />}
      <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />
    </Frame>
  );
}

/** three paint bricks for the palette */
function Swatches({ t }: { t: number }) {
  const o = ez(t, COLOR, COLOR + 0.4, EXPO);
  if (t < at("Pick") - 0.1 || o >= 1) return null;
  return (
    <>
      {PALETTE.map((c, i) => {
        const p = sp(t, at("three") - 0.22 + i * 0.13, { damping: 13, stiffness: 210 });
        const x = 260 + i * 280;
        return (
          <div key={c} style={{ position: "absolute", left: x - 110, top: 520 - 40 * Math.sin(o * Math.PI) + o * 200, width: 220, height: 200, transform: `scale(${(p * (1 - o)).toFixed(4)}) rotate(${((1 - p) * -60 + (i - 1) * 5 + o * 200).toFixed(1)}deg)` }}>
            {[36, 126].map((l) => <div key={l} style={{ position: "absolute", left: l, top: -24, width: 60, height: 40, borderRadius: 14, background: c, filter: "brightness(0.93)" }} />)}
            <div style={{ position: "absolute", inset: 0, borderRadius: 40, background: c, boxShadow: "inset 0 8px 0 rgba(255,255,255,0.45), inset 0 -20px 0 rgba(0,0,0,0.14), 0 26px 40px rgba(20,20,40,0.32)" }} />
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------ 7 Risebrick */

function Brand({ t }: { t: number }) {
  const r = at("Risebrick");
  const no = at("not") - 0.05;
  const w = at("waitlist") - 0.08;
  const u = at("risebrickcom") - 0.05;
  const up = ez(t, w - 0.1, w + 0.3, EXPO);
  const pill = sp(t, u - 0.1, { damping: 20, stiffness: 210 });
  const url = typed("risebrick.com", t, u, u + 0.75);
  const stamp = sp(t, no, { damping: 20, stiffness: 300 });
  return (
    <>
      <RBrick t={t} start={r - 0.62} x={540} y={lerp(610, 500, up)} size={lerp(640, 480, up)} style={{ filter: "drop-shadow(0 34px 26px rgba(30,40,60,0.22))" }} />
      {[1, 2, 3, 4, 5].map((n, i) => {
        const a = at("five", 2) - 0.34 + i * 0.09;
        const p = sp(t, a, { damping: 13, stiffness: 230 });
        return t > a && up < 1 ? (
          <div key={n} style={{ position: "absolute", left: 150 + i * 160, top: 960, width: 140, height: 118, borderRadius: 32, background: LIME, boxShadow: `inset 0 5px 0 rgba(255,255,255,0.6), 0 14px 0 ${LIME_D}`, transform: `translateY(${px((1 - p) * 120 + 420 * up)}) scale(${(p * (1 - up)).toFixed(4)})`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(82, 104, 900, INK), lineHeight: 1 }}>{n}</div>
        ) : null;
      })}
      {t > no && up < 1 && <div style={{ position: "absolute", left: 0, right: 0, top: 540, display: "flex", justifyContent: "center", opacity: 1 - up, transform: `rotate(-6deg) scale(${lerp(1.5, 1, stamp).toFixed(3)})` }}><div style={{ background: RED, borderRadius: 26, boxShadow: `0 13px 0 ${RED_D}`, padding: "10px 34px 20px", ...wide(118, 100, 900, "#fff"), lineHeight: 1 }}>Not out yet</div></div>}
      {t > w && <div style={{ position: "absolute", left: 0, right: 0, top: 780 }}><Stretch t={t} at={w} text="Join the waitlist" size={116} from={72} to={100} color={INK} /></div>}
      {t > u - 0.1 && (
        <div style={{ position: "absolute", left: 90, top: 940, width: 900, height: 176, transform: `scale(${pill.toFixed(4)})` }}>
          <div style={{ position: "absolute", inset: 0, top: 18, borderRadius: 48, background: LIME_D }} />
          <div style={{ position: "absolute", inset: 0, bottom: 18, borderRadius: 48, background: `linear-gradient(#c9ff90, ${LIME})`, boxShadow: "inset 0 5px 0 rgba(255,255,255,0.65)", display: "flex", alignItems: "center", justifyContent: "center", ...wide(108, 104, 900, INK), lineHeight: 1 }}>{url}</div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ 8 rate your own game */

function Rate({ t }: { t: number }) {
  const a = at("rate", 2) - 0.1;
  const s0 = at("one", 3) - 0.1;
  const s1 = at("ten", 2) + 0.1;
  const sweep = 1 + 9 * ez(t, s0, s1, Easing.inOut(Easing.quad));
  const off = ez(t, LOOP - 0.05, LOOP + 0.25, EXPO);
  const c = sp(t, at("Comment") - 0.1, { damping: 16, stiffness: 220 });
  const small = Math.min(1, Math.max(0, sweep - 1) / 9);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-1500 * off)})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 186 }}><Stretch t={t} at={T7 + 0.06} text="Be honest" size={150} from={72} to={102} color={INK} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 352, textAlign: "center", ...wide(82, 100, 860, "#4c5460"), lineHeight: 1, opacity: ez(t, a, a + 0.2) }}>Rate your own game</div>
      {Array.from({ length: 10 }, (_, i) => {
        const n = i + 1;
        const p = sp(t, a + 0.1 + i * 0.035, { damping: 14, stiffness: 230 });
        const on = t > s0 && sweep >= n - 0.4;
        const hop = Math.max(0, 1 - Math.abs(sweep - n) * 1.3) * (t > s0 && t < s1 + 0.3 ? 1 : 0);
        const col = `hsl(${lerp(4, 96, i / 9)}, 92%, ${lerp(62, 60, i / 9)}%)`;
        const edge = `hsl(${lerp(4, 96, i / 9)}, 70%, 34%)`;
        return (
          <div key={n} style={{ position: "absolute", left: 74 + (i % 5) * 190, top: 500 + Math.floor(i / 5) * 200, width: 172, height: 158, borderRadius: 40, background: on ? col : "#e6eaef", boxShadow: `inset 0 6px 0 rgba(255,255,255,0.45), 0 16px 0 ${on ? edge : "#c8cfd8"}`, transform: `translateY(${px((1 - p) * 90 - 26 * hop)}) scale(${(p * (1 + 0.1 * hop)).toFixed(4)})`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(104, 100, 900, on ? INK : "#9aa3ae"), lineHeight: 1 }}>{n}</div>
        );
      })}
      {t > at("Comment") - 0.1 && (
        <div style={{ position: "absolute", left: 90, top: 930, width: 900, height: 150, borderRadius: 75, background: "#fff", boxShadow: "0 20px 46px rgba(30,40,60,0.25)", transform: `scale(${c.toFixed(4)})`, display: "flex", alignItems: "center", padding: "0 30px 0 52px", boxSizing: "border-box", fontFamily: UI, fontWeight: 700, fontSize: 60, letterSpacing: "-0.03em", color: INK }}>
          {typed("My game is a 7", t, at("Comment"), at("Comment") + 0.5)}<span style={{ width: 6, height: 62, marginLeft: 6, background: CLAY }} />
          <span style={{ marginLeft: "auto", width: 100, height: 100, borderRadius: 50, background: RED, display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={50} height={50} viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        </div>
      )}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1112, textAlign: "center", fontFamily: UI, fontWeight: 600, fontSize: 28, color: "#5c636d", opacity: ez(t, a, a + 0.3) * (small >= 0 ? 1 : 0) }}>risebrick.com is 18+. Not affiliated with Roblox or Anthropic.</div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const keys = (a: number, b: number) => Array.from({ length: Math.max(0, Math.floor((b - a) / 0.115)) }, (_, i) => ({ at: a + i * 0.115, file: `key-${(i % 4) + 1}`, volume: 0.22 }));
  const coin = Array.from({ length: 6 }, (_, i) => MOVE + (16 + i * 15) / 30);
  const fx = [
    ...[at("ugly"), at("Its"), ...T, FOUR, at("Risebrick"), at("not"), T7].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[at("AI") + 0.08, BRO - 0.06, at("Its") - 0.08, ...T, COLOR, at("Wait") - 0.16, at("it", 6) - 0.12, T6, at("waitlist"), T7, LOOP].map((a) => ({ at: a - 0.04, file: "whoosh", volume: 0.42 })),
    { at: LIGHT - 0.05, file: "whoosh-long", volume: 0.55 },
    ...Array.from({ length: 9 }, (_, i) => ({ at: FILL + 0.12 + i * 0.066, file: "tick", volume: 0.45 })),
    ...Array.from({ length: 7 }, (_, i) => ({ at: FILL + 0.72 + i * 0.066, file: "tick", volume: 0.45 })),
    ...Array.from({ length: 4 }, (_, i) => ({ at: FILL + 1.4 + i * 0.1, file: "click", volume: 0.4 })),
    ...Array.from({ length: 5 }, (_, i) => ({ at: CLOUDS + 0.3 + i * 0.2, file: "tick", volume: 0.4 })),
    ...Array.from({ length: 5 }, (_, i) => ({ at: at("five", 2) - 0.3 + i * 0.09, file: "tick", volume: 0.5 })),
    ...Array.from({ length: 10 }, (_, i) => ({ at: at("one", 3) - 0.08 + i * 0.05, file: "tick", volume: 0.3 })),
    ...coin.map((a) => ({ at: a, file: "coin", volume: 0.5 })),
    { at: MOVE + 0.93, file: "whoosh", volume: 0.35 },
    { at: SHOT - 0.03, file: "shutter", volume: 0.8 },
    { at: NINE - 0.02, file: "coin", volume: 0.7 },
    ...ASKS.map((q) => ({ at: q.send - 0.02, file: "click", volume: 0.6 })),
    ...ASKS.flatMap((q) => keys(q.a, q.b)),
    ...keys(at("risebrickcom"), at("risebrickcom") + 0.75),
    ...keys(at("Comment"), at("Comment") + 0.5),
  ];
  return (
    <>
      <Audio src={staticFile("sfx/ugly-beat.wav")} volume={0.26} />
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/ugly-game.mp3")} volume={1} /></Sequence>
      {fx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={90} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------ main */

const HITS = [at("ugly"), FOUR, NINE, at("not")];

export function UglyGame({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  let cam = 1;
  for (const c of HITS) cam += 0.025 * pulse(t, c, 0.09);
  const back = sp(t, LOOP + 0.06, { damping: 21, stiffness: 150 });
  const cap = (540 - stand(t).cx) * 0.2; // captions keep clear of him when he stands on the left
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})` }}>
        {t < T[0] + 0.02 && <Hook t={t} />}
        {t >= T[0] + 0.02 && t < T6 + 0.35 && <Steps t={t} />}
        <Prompt t={t} />
        <Swatches t={t} />
        <Pieces t={t} at={NINE} x={820} y={420} n={26} colors={[LIME, "#ffc21f", "#fff", "#ff7358"]} />
        <Scene t={t} a={T6 + 0.12} b={T7}><Brand t={t} /></Scene>
        <Scene t={t} a={T7} b={99} last><Rate t={t} /></Scene>
        {t > LOOP + 0.06 && <AbsoluteFill style={{ transform: `translateY(${px((1 - back) * 1300)})` }}><Hook t={Math.min(0, t - END)} /></AbsoluteFill>}
        <Mascot t={t} />
        {T.map((a, i) => <NumberBrick key={i} t={t} a={a} b={a + 0.6} n={i + 1} total={5} />)}
        <StepBar t={t} starts={T} end={T6} />
        <div style={{ position: "absolute", left: cap, top: 0, width: 1080 }}>
          <Captions t={t} y={1176} size={84} hide={[[0, at("Its") - 0.05], [T7 - 0.05, 99], [at("Wait") - 0.08, at("it", 6) - 0.06], [at("risebrickcom") - 0.06, T7]]} />
        </div>
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
