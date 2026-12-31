import { Img, staticFile } from "remotion";
import { Island } from "./Island";
import { CRYSTALS, SHOP, type V3, WORLD, boatPos } from "./island";
import { GREEN, MINER, ORANGE, RED_, VIOLET, deck, film, screen, textWidth, walker } from "./actors";
import { BLUE, Brick, Burst, CH, CW, Check, ClaudeIcon, Cursor, EDGE, GLIDE, GREY, IN, INK, INOUT, In, LIME, LIME_INK, Line, AssistantIcon, OUT, PlayTri, RED, RISE, SANS, Skeptic, Slab, Word, at, caret, card, clamp01, ez, lerp, pop, track, type } from "./kit";

const h = (w: string, n = 1) => at("hook", w, n);
export const T = { bro: h("Bro") - 0.3, steps: h("In"), button: h("Including"), prompt: h("The", 3), trick: h("And"), stay: h("And", 3), save: h("So", 2) - 0.02 };

/* ------------------------------------------------------------ spoken title in front of the main voice track (negative time) */

export const LEAD = 2.8;
/** start of the title take and of its words, seconds from the first frame */
export const TITLE = { file: 0.06, how: 0.08, to: 0.33, make: 0.41, roblox: 0.64, games: 1.25, with: 1.57, ai: 1.71 };
const ROW_A = ["games/3", "thumbs/09", "games/6", "games/1", "games/5", "games/0", "thumbs/05"];
const ROW_B = ["thumbs/08", "games/7", "games/2", "games/8", "games/4", "games/9", "thumbs/10"];
/** strip of real trending games (reference only) that glides in from one side and keeps running */
function Strip({ t, a, y, ids, dir }: { t: number; a: number; y: number; ids: string[]; dir: 1 | -1 }) {
  const w = 400, step = w + 30, k = ez(t, a, a + 1.25, RISE), x = (t + LEAD) * 120 + (1 - k) * -1500;
  return (
    <div style={{ position: "absolute", left: -140, top: y, width: 2200, height: 226, transform: "rotate(-3deg)", opacity: Math.min(1, k * 3) * (1 - ez(t, -0.55, -0.12, INOUT)) }}>
      {[...ids, ...ids].map((id, i) => {
        const left = dir > 0 ? i * step - 700 - x : 2200 - w + 700 - i * step + x;
        return left > 2300 || left < -w - 100 ? null : <div key={i} style={{ position: "absolute", left: 0, top: 0, width: w, height: 226, boxSizing: "border-box", borderRadius: 18, overflow: "hidden", border: "5px solid #fff", boxShadow: "0 18px 40px rgba(15,20,40,0.2)", transform: `translate3d(${left.toFixed(2)}px, 0, 0)` }}><Img src={staticFile(`props/${id}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>;
      })}
    </div>
  );
}
export function Title({ t }: { t: number }) {
  const a = -LEAD, z = 0.985 + 0.012 * (t + LEAD);
  return (
    <>
      <Strip t={t} a={a + 0.05} y={-34} ids={ROW_A} dir={-1} />
      <Strip t={t} a={a + 0.15} y={890} ids={ROW_B} dir={1} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 262, transform: `scale(${z.toFixed(5)})`, transformOrigin: "50% 280px" }}>
        <Line t={t} size={132} words={[["How", a + TITLE.how - 0.04], ["to", a + TITLE.to - 0.04], ["make", a + TITLE.make - 0.04]]} />
        <Line t={t} size={214} words={[["Roblox", a + TITLE.roblox - 0.04], ["games", a + TITLE.games - 0.04]]} style={{ marginTop: 2 }} />
        <div style={{ textAlign: "center", marginTop: 6 }}><Slab k={ez(t, a + TITLE.with - 0.16, a + TITLE.with + 0.22, OUT)} size={172}><Word t={t} a={a + TITLE.with - 0.04} w="with" size={172} color={LIME_INK} /><Word t={t} a={a + TITLE.ai - 0.04} w="AI" size={172} color={LIME_INK} /></Slab></div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ 0 the sentence turns into an island */

const S = 112;
const TEXT: [string, number, number?][][] = [
  [["An", 0], ["island", 0, 0.42], ["with", 0], ["a", 0], ["volcano,", 0, 1.0]],
  [["crystals,", 0, 1.55], ["a", 0], ["shop,", 0, 2.05], ["and", 0], ["a", 0], ["boat", 0, 2.55]],
];
export const LAYERS = { land: 0.42, volcano: 1.0, crystals: 1.55, shop: 2.05, boat: 2.55 };
const TARGET: V3[] = [[0, 0, 1], [-3.6, -3.6, 5], [CRYSTALS[0][0], CRYSTALS[0][1], 2], [SHOP[0], SHOP[1], 2], [...boatPos(0)] as V3];

export function Opening({ t }: { t: number }) {
  const cam = film(t, [[0, { yaw: 30, zoom: 0.64, cy: 688, at: [0, 0, 1] }], [0.05, { yaw: 52, zoom: 0.68, cy: 694 }, 4.6], [h("friends") - 0.45, { yaw: 62, zoom: 1.75, at: [7.4, 2, 1.4], cy: 560 }, 1.9]]);
  const g = (a: number, d = 1.15) => clamp01((t - a - 0.3) / d);
  const j = h("friends") - 0.1, meet = h("join");
  const friends = [[7.2, 1.2, MINER], [8.6, 2.6, RED_], [6.2, 2.8, GREEN], [9.6, 0.6, VIOLET]] as const;
  const guys = friends.map(([x, y, look], i) => { const k = pop(t, j + i * 0.12, 150, 15); return { ...look, x, y, z: 1 + (1 - k) * 9, k: Math.min(1, k * 2), face: 0.8 + i * 0.3 - (cam.yaw! - 45) * 0.017, arms: t > meet ? ("up" as const) : ("down" as const) }; }).filter((q) => q.k > 0.01);
  const space = S * 0.23;
  const away = ez(t, h("friends") - 0.4, h("friends") + 0.35, IN);
  let n = 0;
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={cam} world={{ ...WORLD, disc: ez(t, -0.75, 0.3, OUT), land: g(LAYERS.land, 1.25), volcano: g(LAYERS.volcano, 1), crystals: g(LAYERS.crystals, 0.9), palms: g(LAYERS.crystals + 0.1, 1.1), shop: g(LAYERS.shop, 0.95), dock: g(LAYERS.boat, 0.9), smoke: g(LAYERS.volcano + 0.8, 1), guys }} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(-420 * away).toFixed(1)}px)`, opacity: 1 - away }}>{TEXT.map((row, r) => {
        const w = row.map(([s]) => textWidth(s, S)), total = w.reduce((a, b) => a + b, 0) + space * (row.length - 1);
        let x = CW / 2 - total / 2;
        const y = 44 + r * 128;
        return row.map(([s, , a], i) => {
          const left = x; x += w[i] + space;
          const k = a === undefined ? 0 : ez(t, a - 0.16, a + 0.16, OUT), id = a === undefined ? -1 : n++;
          const fly = a === undefined ? 0 : GLIDE(clamp01((t - a) / 0.62)), show = a !== undefined && t > a && fly < 1;
          const [tx, ty] = id >= 0 ? screen(cam, TARGET[id]) : [0, 0];
          const cx = lerp(left + w[i] / 2, tx, fly), cy = lerp(y + S / 2, ty, fly) - Math.sin(Math.PI * fly) * 40;
          const lit = (k - 0) * 1, rise = ez(t, -0.5 + (r * 5 + i) * 0.035, -0.02 + (r * 5 + i) * 0.035, RISE);
          return (
            <div key={`${r}${i}`}>
              {a !== undefined && <div style={{ position: "absolute", left: left - 16, top: y + 4, width: w[i] + 30, height: S * 1.12, borderRadius: 18, background: LIME, boxShadow: `inset 0 -9px 0 ${EDGE}`, transform: `scaleX(${lit.toFixed(4)}) skewX(-7deg)`, transformOrigin: "0 50%" }} />}
              <div style={{ position: "absolute", left, top: y, ...type(S, INK), lineHeight: 1.06, whiteSpace: "pre", opacity: rise, transform: `translateY(${((1 - rise) * 70).toFixed(1)}px)` }}>{s}</div>
              {show && <div style={{ position: "absolute", left: cx, top: cy, transform: `translate(-50%, -50%) scale(${lerp(1, 0.32, fly).toFixed(4)}) rotate(${(fly * (id % 2 ? 10 : -10)).toFixed(2)}deg)`, padding: "6px 22px 18px", borderRadius: 20, background: LIME, boxShadow: `inset 0 -10px 0 ${EDGE}, 0 30px 50px rgba(15,20,40,0.25)`, ...type(S, LIME_INK), lineHeight: 1.06, whiteSpace: "pre", opacity: 1 - ez(t, a! + 0.52, a! + 0.62), zIndex: 5 }}>{s.replace(",", "")}</div>}
            </div>
          );
        });
      })}</div>
    </>
  );
}

/* ------------------------------------------------------------ 1 I can't even code */

export function Bro({ t }: { t: number }) {
  const y = h("You");
  return (
    <>
      <Skeptic t={t} sec="hook" nth={[0, 5]} b={y - 0.34} x={900} y={410} size={74} />
      <div style={{ position: "absolute", left: 960, top: 330 }}>
        <Line t={t} align="left" size={168} words={[["You", y], ["don\u2019t", h("dont"), "slab"]]} />
        <Line t={t} align="left" size={168} words={[["have", h("have")], ["to!", h("to")]]} style={{ marginTop: 26 }} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------ 2 six steps */

export const STEP_NAMES = ["Connect", "Prompt", "Build", "Fix", "Polish", "Launch"];
export function SixSteps({ t }: { t: number }) {
  const a = T.steps - 0.1;
  return (
    <>
      <div style={{ position: "absolute", left: 985, top: 116 }}><Line t={t} align="left" size={104} words={[["Every", h("every")], ["single", h("single")], ["step", h("step"), "slab"]]} /></div>
      {STEP_NAMES.map((n, i) => {
        const k = pop(t, a + 0.25 + i * 0.22, 150, 17), hop = Math.max(0, Math.sin((t - h("every") - i * 0.09) * 7)) * (t > h("every") + i * 0.09 && t < h("every") + i * 0.09 + 0.44 ? 1 : 0);
        return (
          <div key={n} style={{ position: "absolute", left: 985 + (i % 2) * 462, top: 320 + Math.floor(i / 2) * 216, display: "flex", alignItems: "center", gap: 22, opacity: Math.min(1, k * 2), transform: `translate3d(${((1 - k) * 160).toFixed(1)}px, ${(-hop * 18).toFixed(1)}px, 0) scale(${lerp(0.7, 1, k).toFixed(4)})` }}>
            <Brick n={i + 1} size={126} /><div style={type(66)}>{n}</div>
          </div>
        );
      })}
    </>
  );
}

/* ------------------------------------------------------------ 3 the button nobody finds */

export function LostButton({ t }: { t: number }) {
  const a = T.button, find = h("couldnt");
  const c: [string, number, number, number, number][] = [["I can\u2019t find Assistant", 150, 250, h("so"), -3], ["Where is the button??", 1120, 206, h("people"), 2.5], ["I don\u2019t have MCP", 236, 760, h("comments"), 2], ["Same, I can\u2019t find it", 1090, 780, h("comments") + 0.25, -2]];
  const lens = track(t, [[a, 0], [h("many") - 0.2, 0.36, 1.1], [h("my"), 0.62, 1.1], [find - 0.1, 0.2, 1.4]]);
  const bar = pop(t, a - 0.1, 130, 19);
  return (
    <>
      <div style={{ position: "absolute", left: 210, top: 440, width: 1500, height: 170, borderRadius: 34, background: "#24262b", boxShadow: "0 50px 100px rgba(15,20,40,0.25), inset 0 0 0 2px rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 28, padding: "0 46px", boxSizing: "border-box", opacity: Math.min(1, bar * 2), transform: `scale(${lerp(0.86, 1, bar).toFixed(4)})` }}>
        {["Home", "Model", "UI", "Script"].map((n) => <div key={n} style={{ fontFamily: SANS, fontWeight: 650, fontSize: 40, color: "#8f959f" }}>{n}</div>)}
        <div style={{ flex: 1 }} />
        {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ width: 84, height: 84, borderRadius: 20, background: "#3a3e46", display: "flex", alignItems: "center", justifyContent: "center", color: "#aab0ba", ...type(52, "#aab0ba") }}>?</div>)}
      </div>
      <svg width={250} height={250} viewBox="0 0 100 100" style={{ position: "absolute", left: 300 + lens * 1500, top: 396 + 22 * Math.sin(t * 2.6), filter: "drop-shadow(0 24px 24px rgba(15,20,40,0.28))", opacity: Math.min(1, bar * 2) }}><path d="M62 62 90 90" stroke={INK} strokeWidth={11} strokeLinecap="round" /><circle cx={40} cy={40} r={31} fill="rgba(166,255,77,0.2)" stroke={INK} strokeWidth={7} /><path d="M22 34a20 20 0 0 1 14-13" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.85} /></svg>
      {c.map(([s, x, y, b, r], i) => { const k = pop(t, b - 0.1, 170, 17); return k > 0.01 && (
        <div key={i} style={{ position: "absolute", left: x, top: y + 7 * Math.sin(t * 1.3 + i * 1.7), display: "flex", alignItems: "center", gap: 22, ...card, borderRadius: 34, padding: "20px 38px 24px 22px", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 70).toFixed(1)}px) scale(${lerp(0.75, 1, k).toFixed(4)}) rotate(${(r * k).toFixed(2)}deg)` }}>
          <div style={{ width: 70, height: 70, borderRadius: 20, background: ["#59b7ff", "#ff8a3d", "#8d5bff", "#1fb872"][i], position: "relative", flexShrink: 0 }}>{[18, 42].map((q) => <div key={q} style={{ position: "absolute", left: q, top: 24, width: 10, height: 15, borderRadius: 3, background: INK }} />)}</div>
          <div style={{ ...type(54), letterSpacing: "-0.045em", whiteSpace: "nowrap" }}>{s}</div>
        </div>); })}
    </>
  );
}

/* ------------------------------------------------------------ 4 from mess to game */

export function NoMess({ t }: { t: number }) {
  const a = T.prompt, stop = h("stops"), mess = h("mess");
  const m = 1 - ez(t, stop, mess + 0.45, INOUT);
  const k = pop(t, a - 0.05, 140, 19);
  const cam = film(t, [[a - 1, { yaw: 20, zoom: 0.8, cx: 1330, cy: 590 }], [a - 0.9, { yaw: 52 }, 6]]);
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={cam} world={{ disc: 1, mess: m, crystals: clamp01(1 - m * 1.4), shop: clamp01(1 - m * 1.6), palms: clamp01(1 - m * 1.3), dock: clamp01(1 - m * 1.5), smoke: 1 - m }} />
      <div style={{ position: "absolute", left: 90, top: 300, width: 640, ...card, borderRadius: 40, padding: "42px 48px 50px", opacity: Math.min(1, k * 2), transform: `translateX(${((1 - k) * -120).toFixed(1)}px) rotate(${lerp(-5, -2, k).toFixed(2)}deg)` }}>
        <div style={type(96)}>The prompt</div>
        {[1, 0.86, 0.94].map((w, i) => <div key={i} style={{ marginTop: 28, height: 26, width: `${(w * 100 * ez(t, a + 0.2 + i * 0.16, a + 0.7 + i * 0.16, OUT)).toFixed(1)}%`, borderRadius: 13, background: "#e3e6ec" }} />)}
        <div style={{ marginTop: 28, height: 68, borderRadius: 18, background: LIME, boxShadow: `inset 0 -7px 0 ${EDGE}`, width: `${(100 * ez(t, stop - 0.1, stop + 0.4, OUT)).toFixed(1)}%`, overflow: "hidden", display: "flex", alignItems: "center", paddingLeft: 26, boxSizing: "border-box", ...type(38, LIME_INK), letterSpacing: "-0.03em", whiteSpace: "nowrap" }}>+ one secret last line</div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ 5 the AI plays by itself */

export function PlaysItself({ t }: { t: number }) {
  const a = T.trick, fix = h("fixes"), self = h("itself");
  const route: [number, number][] = [[2.8, 1.5], [6, 1.5], [6, -0.6], [7, -0.8]];
  const g = walker(t, a + 0.1, route, 2.5, MINER);
  const cam = film(t, [[a - 1, { yaw: 40, zoom: 1.6, at: [4, 4, 1], cy: 600 }], [a - 0.5, { yaw: 66, zoom: 1.75, at: [6.4, 1, 1] }, 5.5]]);
  const [bx, by] = screen(cam, [10.3, -0.2, 1.3]);
  const [hx, hy] = screen(cam, [g.x, g.y, 3.3]);
  const bug = pop(t, h("plays") + 0.7, 200) * (1 - ez(t, fix, fix + 0.25, IN)), ok = pop(t, fix + 0.12, 190, 15);
  const p = pop(t, a, 170, 19);
  return (
    <>
      <div style={{ position: "absolute", inset: "70px 90px 70px", borderRadius: 48, overflow: "hidden", boxShadow: "0 50px 110px rgba(15,20,40,0.25)" }}><Island t={t} w={CW} h={CH} cam={cam} world={{ sea: "full", guys: [g] }} style={{ position: "absolute", left: -90, top: -70 }} /></div>
      <div style={{ position: "absolute", left: hx, top: hy, transform: "translate(-50%, -100%)" }}><ClaudeIcon size={92} spin={t * 60} /></div>
      {bug > 0.01 && <div style={{ position: "absolute", left: bx, top: by - 60, transform: `translate(-50%, -100%) scale(${bug.toFixed(4)})`, padding: "10px 26px 18px", borderRadius: 20, background: RED, boxShadow: "inset 0 -7px 0 #b81c2d", ...type(58, "#fff") }}>Bug</div>}
      {ok > 0.01 && <div style={{ position: "absolute", left: bx, top: by - 60, transform: `translate(-50%, -100%) scale(${ok.toFixed(4)})`, padding: "10px 28px 18px", borderRadius: 20, background: LIME, boxShadow: `inset 0 -7px 0 ${EDGE}`, ...type(66, LIME_INK) }}>Fixed</div>}
      <div style={{ position: "absolute", left: 150, top: 130, display: "flex", alignItems: "center", gap: 24, ...card, borderRadius: 30, padding: "18px 38px 22px 24px", opacity: Math.min(1, p * 2), transform: `translateY(${((1 - p) * -90).toFixed(1)}px)` }}>
        <ClaudeIcon size={80} spin={t * 60} /><div style={{ ...type(62), whiteSpace: "nowrap" }}>Claude is playing</div>
      </div>
      <Burst t={t} at={fix + 0.15} x={bx} y={by - 100} n={20} />
      {t > h("all") - 0.15 && <div style={{ position: "absolute", left: 0, right: 0, bottom: 118, display: "flex", justifyContent: "center" }}><div style={{ ...card, borderRadius: 44, padding: "18px 40px 30px", opacity: ez(t, h("all") - 0.15, h("all") + 0.15), transform: `translateY(${((1 - pop(t, h("all") - 0.15, 150, 18)) * 90).toFixed(1)}px)` }}><Line t={t} size={110} words={[["All", h("all")], ["by", h("by")], ["itself", self, "slab"]]} /></div></div>}
    </>
  );
}

/* ------------------------------------------------------------ 6 the shortcut */

export function Shortcut({ t, open = 0 }: { t: number; open?: number }) {
  const a = T.stay, end = h("end"), way = h("way"), skip = h("skip");
  const u = ez(t, way, skip + 0.7, INOUT);
  const X = (i: number) => 118 + i * 142, Y = 720;
  const L = 1100;
  return (
    <>
      <div style={{ position: "absolute", left: 96, top: 130 }}>
        <Line t={t} align="left" size={128} words={[["Stay", h("stay")], ["until", h("until")]]} />
        <Line t={t} align="left" size={128} words={[["the", h("the", 5)], ["end", end, "slab"]]} style={{ marginTop: 14 }} />
      </div>
      <svg width={CW} height={CH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={`M${X(0) + 55} ${Y - 40}C${X(1)} ${Y - 330} ${X(5)} ${Y - 330} ${X(6) + 42} ${Y - 62}`} fill="none" stroke={BLUE} strokeWidth={15} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - u)} opacity={u > 0.01 ? 1 : 0} />
        {u > 0.93 && <path d={`M${X(6) + 4} ${Y - 112}l40 54 24 -62`} fill="none" stroke={BLUE} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" opacity={ez(t, skip + 0.55, skip + 0.7)} />}
      </svg>
      {[0, 1, 2, 3, 4, 5].map((i) => { const k = pop(t, a + 0.1 + i * 0.07, 170, 17), dim = ez(t, skip - 0.2 + i * 0.08, skip + 0.2 + i * 0.08); return <div key={i} style={{ position: "absolute", left: X(i), top: Y, opacity: Math.min(1, k * 2) * lerp(1, 0.35, dim), transform: `translateY(${((1 - k) * 120 + dim * 16).toFixed(1)}px)` }}><Brick n={i + 1} size={112} tone="grey" /></div>; })}
      {(() => { const k = pop(t, end + 0.05, 150, 15), w = Math.sin(t * 5) * 3 * (t > end ? 1 : 0); return <div style={{ position: "absolute", left: X(6) - 6, top: Y - 34, opacity: Math.min(1, k * 2), transform: `scale(${lerp(0.4, 1, k).toFixed(4)}) rotate(${w.toFixed(2)}deg)` }}><Brick n={open ? "" : "?"} size={176} /></div>; })()}
    </>
  );
}

/* ------------------------------------------------------------ 7 save this video */

export function SaveIt({ t }: { t: number }) {
  const a = T.save, s = h("save"), k = pop(t, a, 150, 17), fill = ez(t, s + 0.2, s + 0.55, INOUT);
  return (
    <>
      <div style={{ position: "absolute", left: 110, top: 300 }}>
        <Line t={t} align="left" size={170} words={[["Save", s], ["this", h("this", 2)]]} />
        <Line t={t} align="left" size={170} words={[["video", h("video"), "slab"]]} style={{ marginTop: 20 }} />
      </div>
      <div style={{ position: "absolute", left: 130, top: 726, display: "flex", alignItems: "center", gap: 28, borderRadius: 60, padding: "24px 54px 26px 40px", ...card, background: fill > 0.5 ? INK : "#fff", opacity: Math.min(1, k * 2), transform: `translateY(${((1 - k) * 90).toFixed(1)}px) scale(${(1 - 0.08 * Math.exp(-(((t - s - 0.2) / 0.08) ** 2))).toFixed(4)})` }}>
        <svg width={56} height={70} viewBox="0 0 92 112"><path d="M14 4h64a10 10 0 0 1 10 10v92L46 78 4 106V14A10 10 0 0 1 14 4z" fill={fill > 0.5 ? LIME : "none"} stroke={fill > 0.5 ? LIME : INK} strokeWidth={9} strokeLinejoin="round" /></svg>
        <div style={type(62, fill > 0.5 ? "#fff" : INK)}>{fill > 0.5 ? "Saved" : "Save"}</div>
      </div>
      <Cursor t={t} size={84} path={[[a + 0.05, 820, 1000], [s + 0.22, 330, 790, true], [s + 0.9, 560, 900]]} />
      <Burst t={t} at={s + 0.28} x={320} y={780} n={24} />
    </>
  );
}

/* ------------------------------------------------------------ 8 our idea */

const q = (w: string, n = 1) => at("idea", w, n);
export const I = { a: q("This"), mine: q("You"), sell: q("sell"), buy: q("buy"), then: q("And", 2) - 0.02, up: q("blows"), run: q("run"), just: q("Right"), lets: q("Lets") };
const PICK = ({ size, gold, t = 0 }: { size: number; gold: number; t?: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100"><g transform="rotate(8 50 50)"><path d="M24 84 66 34" stroke="#8a5a34" strokeWidth={11} strokeLinecap="round" /><path d="M24 84 66 34" stroke="#a8744a" strokeWidth={4} strokeLinecap="round" /><path d="M34 14C62 10 88 34 88 64c-9-16-22-29-54-50z" fill={gold > 0.5 ? "#ffc91f" : "#aeb7c4"} stroke={gold > 0.5 ? "#c98d00" : "#7f8896"} strokeWidth={4} strokeLinejoin="round" />{gold > 0.5 && <path d="M44 19c16 2 28 12 35 25" stroke="#fff3b8" strokeWidth={5} strokeLinecap="round" fill="none" />}</g>{gold > 0.5 && [0, 1, 2].map((i) => { const u = (t * 0.9 + i / 3) % 1, s = Math.sin(Math.PI * u) * 9; return <path key={i} transform={`translate(${[82, 30, 92][i]} ${[20, 8, 78][i]}) scale(${s / 10})`} d="M0-10 2.500-2.500 10 0 2.500 2.500 0 10-2.500 2.500-10 0-2.500-2.500z" fill="#ffc91f" />; })}</svg>
);
export { PICK };

export function Idea({ t }: { t: number }) {
  const back = ez(t, I.just - 0.1, I.just + 1.35, INOUT);
  const cam = film(t, [
    [I.a - 1.2, { yaw: 100, pitch: 30, zoom: 0.6, cy: 600 }],
    [I.a - 1.1, { yaw: 48, pitch: 33, zoom: 0.92, cy: 640 }, 4.3],
    [I.mine - 0.5, { yaw: 64, zoom: 3.1, at: [6, -3.9, 1.7], cy: 600 }, 1.35],
    [I.sell - 0.35, { yaw: 32, zoom: 3, at: [4.9, 7, 1.8], cy: 600 }, 1.1],
    [I.then - 0.25, { yaw: 46, zoom: 1.28, at: [0.5, 0.4, 2.6], cy: 600 }, 2.2],
    [I.up + 0.4, { yaw: 24, zoom: 1.62, at: [6.4, 0.8, 1.6], cy: 600 }, 2.9],
    [I.just - 0.15, { yaw: 50, zoom: 0.62, at: [0, 0, 1], cy: 640 }, 1.4],
  ]);
  const E = t - I.up;
  const hit = E > 0 && t < I.just ? Math.exp(-E * 1.1) * 20 + 3.5 : 0;
  const sw = 0.5 - 0.5 * Math.cos((t - I.mine) * 7.4), mining = t < I.sell - 0.35;
  const speed = 4.4, go = I.up + 0.55;
  const miner = mining ? { ...MINER, x: 5.45, y: -3.65, face: -0.69, arms: "mine" as const, swing: sw } : t < I.then + 0.2 ? { ...MINER, x: 4.9, y: 8.25, face: -1.57, bag: 3, arms: t > I.buy + 0.7 ? ("up" as const) : ("down" as const) } : walker(t, go, [[4.9, 8.25], [2.5, 6.4], [2.5, 1.5], [12.6, 1.5], [14, 3.3]], speed + 1.2, { ...MINER, bag: 3 }, "up", deck);
  const others = [walker(t, go + 0.1, [[7, -1], [7, 1.5], [12.6, 1.2], [13.4, 3.4]], speed, RED_, "up", deck), walker(t, go + 0.05, [[-1, 4], [2, 1.7], [12.6, 1.6], [14.8, 3.6]], speed + 0.8, GREEN, "up", deck), walker(t, go, [[-6, 6.4], [0, 3], [3, 1.4], [12.6, 1.3], [12.9, 3.7]], speed + 1.6, VIOLET, "up", deck), walker(t, go + 0.2, [[3.5, -5.5], [4.5, 1], [12.6, 1.7], [15.3, 3.4]], speed + 0.6, ORANGE, "up", deck)];
  const chips: [string, number][] = [["Mine", q("mine")], ["Sell", I.sell], ["Upgrade", I.buy], ["Run!", I.run]];
  const co = 1 - ez(t, I.just - 0.2, I.just + 0.1, IN);
  const gold = pop(t, q("better"), 160, 15);
  const txt = "An island with a volcano,\ncrystals, a shop, and a boat";
  return (
    <>
      <Island t={t} w={CW} h={CH} cam={{ ...cam, shake: hit }} world={{ land: 1 - back, volcano: clamp01(1 - back * 1.5), crystals: clamp01(1 - back * 2), palms: clamp01(1 - back * 2), shop: clamp01(1 - back * 2.2), dock: clamp01(1 - back * 2.4), disc: 1 - ez(t, I.just + 0.7, I.just + 1.4, INOUT), erupt: t < I.just + 0.2 ? E : -1, smoke: 1 - back, guys: back > 0 ? [] : [miner, ...others] }} />
      {/* crystal shards jump into the bag, coins out of the shop */}
      {mining && [0, 1, 2].map((n) => { const a = I.mine + 0.42 + n * 0.85, u = (t - a) / 0.6; if (u < 0 || u > 1) return null; const p0 = screen(cam, [6.5, -4.5, 2]), p1 = screen(cam, [5.3, -3.5, 1.9]); return <svg key={n} width={70} height={90} viewBox="0 0 40 52" style={{ position: "absolute", left: lerp(p0[0], p1[0], u) - 35, top: lerp(p0[1], p1[1], u) - 190 * Math.sin(Math.PI * u) - 45, transform: `rotate(${u * 300}deg) scale(${1 - 0.4 * u})` }}><path d="M20 0 38 16 28 52H12L2 16z" fill="#8a5cff" /><path d="M20 0 38 16 20 20z" fill="#b79bff" /><path d="M20 20 28 52H12z" fill="#6f42e8" /></svg>; })}
      {!mining && t < I.then && Array.from({ length: 9 }, (_, n) => { const u = (t - I.sell - 0.15 - n * 0.07) / 0.9; if (u < 0 || u > 1) return null; const p = screen(cam, [4.6, 7.3, 2.4]); return <div key={n} style={{ position: "absolute", left: p[0] + (n - 4) * 46 * u - 28, top: p[1] - 330 * u + 330 * u * u - 28, width: 56, height: 56, borderRadius: 28, background: "#ffc91f", boxShadow: "inset 0 0 0 6px #e0a100, inset 0 12px 0 rgba(255,255,255,0.4)", opacity: 1 - ez(u, 0.75, 1), transform: `scaleX(${Math.cos(u * 14 + n).toFixed(3)})` }} />; })}
      {gold > 0.01 && t < I.then + 0.5 && <div style={{ position: "absolute", right: 210, top: 330, ...card, borderRadius: 44, padding: 38, opacity: Math.min(1, gold * 2) * (1 - ez(t, I.then - 0.1, I.then + 0.25, IN)), transform: `scale(${lerp(0.6, 1, gold).toFixed(4)}) rotate(${lerp(10, 3, gold).toFixed(2)}deg)` }}><PICK size={250} gold={ez(t, q("pickaxe"), q("pickaxe") + 0.1)} t={t} /></div>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 56, display: "flex", justifyContent: "center", gap: 0, opacity: co, transform: `translateY(${((1 - co) * -120).toFixed(1)}px)` }}>
        {chips.map(([s, a], i) => { const k = pop(t, a, 190, 17); return k > 0.01 && <div key={s} style={{ width: (textWidth(s, 80) + 110) * Math.min(1, k), display: "flex", justifyContent: "center" }}><div style={{ padding: "14px 40px 26px", borderRadius: 26, background: i === 3 ? RED : LIME, boxShadow: `inset 0 -10px 0 ${i === 3 ? "#b81c2d" : EDGE}, 0 20px 40px rgba(15,20,40,0.2)`, ...type(80, i === 3 ? "#fff" : LIME_INK), whiteSpace: "nowrap", opacity: Math.min(1, k * 2), transform: `scale(${lerp(0.5, 1, k).toFixed(4)})` }}>{s}</div></div>; })}
      </div>
      {t > I.just && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 270, textAlign: "center" }}>
          <In t={t} a={I.just + 0.75} style={{ left: 290, right: 290, top: 0 }}><div style={{ ...card, borderRadius: 44, padding: "40px 50px 50px", height: 292, boxSizing: "border-box", ...type(88), lineHeight: 1.12, whiteSpace: "pre-line" }}>{txt.slice(0, Math.floor(Math.max(0, t - I.just - 0.85) / 0.019))}{caret(t) && <span style={{ color: BLUE, fontWeight: 500 }}>|</span>}</div></In>
          <div style={{ position: "absolute", left: 0, right: 0, top: 360 }}><Line t={t} size={170} words={[["Let\u2019s", I.lets], ["make", q("make")], ["it", q("it")], ["a", q("a", 4)], ["game", q("game"), "slab"]]} /></div>
        </div>
      )}
    </>
  );
}
void [Slab, Word, GREY, PlayTri, Check, AssistantIcon];
