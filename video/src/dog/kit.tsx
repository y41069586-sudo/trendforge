/**
 * Times, type and small parts of "How to Make Roblox Games With Claude (FREE SKILL)" (16:9, 60 fps).
 * Look: a sunny walk. Sky, butter, apricot and mint; Instrument Sans; big 3D toys (mascot/dog.py); real looking windows.
 * The dog's blue leash is the one line of the film: it underlines, connects and points. Lime belongs to Risebrick, red to the bug.
 * Every word takes its time from words.json; the 3D film (mascot/dog.py) reads the same file.
 */
import type React from "react";
import { Img, staticFile } from "remotion";
import BOX from "./objects.json";
import RAW from "./words.json";

export const WORDS = RAW as { w: string; s: number; e: number }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const N = WORDS.map((w) => norm(w.w));
const index = (phrase: string, nth: number) => {
  const p = phrase.split(/\s+/).map(norm).filter(Boolean);
  for (let i = 0; i <= N.length - p.length; i++) if (p.every((x, j) => N[i + j] === x) && --nth === 0) return i;
  throw new Error(`not spoken: ${phrase}`);
};
/** film time of the k-th word of a spoken phrase, same rule as say() in mascot/dog.py */
export const say = (phrase: string, k = 0, nth = 1) => WORDS[index(phrase, nth) + k].s;
export const end = (phrase: string, nth = 1) => WORDS[index(phrase, nth) + phrase.split(/\s+/).length - 1].e;
export const LAST = WORDS[WORDS.length - 1].e;

export const INK = "#171f45", SOFT = "#66709c", BLUE = "#2f5bff", LIME = "#a6ff4d", RED = "#ff3b3b", NIGHT = "#0f1530", FONT = '"Instrument Sans", sans-serif', SHADE = "0 46px 80px -34px rgba(23,31,69,0.42), 0 8px 22px rgba(23,31,69,0.08)";
/** calm background of every step */
export const BG = { one: "#ffe7a6", two: "#c3e4ff", three: "#ffd5b8", four: "#cdeed0", five: "#fff3dc", sky: "linear-gradient(#8fcbff 0%, #cfe9ff 46%, #eff8ff 72%)", dusk: "linear-gradient(#6fb4ff 0%, #bfe0ff 40%, #ffe6cf 78%)" };
export const B = 150, S = 56;

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const glide = (t: number, a: number, b: number) => { const u = clamp((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
/** fast start, long soft landing */
export const settle = (t: number, a: number, d = 0.7) => { const u = clamp((t - a) / d); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u) * (1 - u); };
/** soft spring 0 -> 1 with a small overshoot */
export const spring = (t: number, a: number, f = 13, z = 9) => (t <= a ? 0 : 1 - Math.exp(-z * (t - a)) * (Math.cos(f * (t - a)) + (z / f) * Math.sin(f * (t - a))));
export const bump = (t: number, a: number, d = 0.35) => Math.sin(Math.PI * clamp((t - a) / d));
/** 0 -> 1 -> 0 */
export const inout = (t: number, a: number, b: number, d = 0.35) => Math.min(spring(t, a), 1 - glide(t, b, b + d));
export const mixc = (a: string, b: string, k: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], clamp(k)))).join(",")})`; };

/** values that move from state to state: keys = [[time, [values]], ...], every move takes d seconds and ends soft */
export function track(t: number, keys: [number, number[]][], d = 0.62) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const k = settle(t, keys[i][0], d); if (k <= 0) break; v = v.map((x, j) => lerp(x, keys[i][1][j], k)); }
  return v;
}


/* ------------------------------------------------------------ type */
/** Words rise out of a line when they are spoken. "/" = new line, *word* = the leash underlines it. p = spoken words if they differ. */
export function Say({ t, show, p, nth = 1, size = B, color = INK, line = BLUE, x = 960, y, align = "center", out = 1e9, a, gap = 0.07, lead = 0.1, lh = 1.04, z, weight = 680 }: { t: number; show: string; p?: string; nth?: number; size?: number; color?: string; line?: string; x?: number; y: number; align?: "center" | "left"; out?: number; a?: number; gap?: number; lead?: number; lh?: number; z?: number; weight?: number }) {
  const rows = show.split(" / ").map((r) => r.split(" ")), i0 = a === undefined ? index(p ?? show.replace(/[*/]/g, " "), nth) : 0, first = a ?? WORDS[i0].s;
  if (t < first - 0.3 || t > out + 0.5) return null;
  let n = 0;
  return (
    <div style={{ position: "absolute", left: align === "center" ? x - 1200 : x, width: align === "center" ? 2400 : undefined, top: y, zIndex: z, fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: `${size * lh}px`, letterSpacing: "-0.05em", whiteSpace: "nowrap", color }}>
      {rows.map((r, j) => (
        <div key={j} style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", gap: size * 0.235 }}>
          {r.map((raw) => {
            const i = n++, hot = raw.includes("*"), w = raw.replace(/\*/g, ""), at = (a === undefined ? WORDS[i0 + i].s : a + i * gap) - lead, k = settle(t, at, 0.75), o = clamp((t - out + 0.06 - i * 0.012) / 0.26), u = settle(t, at + 0.22, 0.7);
            return (
              <span key={i} style={{ position: "relative", display: "block" }}>
                <span style={{ overflow: "hidden", display: "block", padding: `${size * 0.05}px ${size * 0.1}px ${size * 0.2}px`, margin: `${-size * 0.05}px ${-size * 0.1}px ${-size * 0.2}px` }}><span style={{ display: "block", transform: `translateY(${((1 - k) * 130 - o * o * 130).toFixed(2)}%)` }}>{w}</span></span>
                {hot && u > 0.01 && <svg viewBox="0 0 200 26" preserveAspectRatio="none" style={{ position: "absolute", left: "-2%", width: "104%", top: size * 0.93, height: size * 0.17, overflow: "visible", opacity: 1 - o, clipPath: `inset(-60% ${lerp(104, -6, u)}% -60% -6%)` }}><path d="M3 15C40 4 66 5 98 13S160 21 197 8" fill="none" stroke={line} strokeWidth={size * 0.085} vectorEffect="non-scaling-stroke" strokeLinecap="round" /></svg>}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
export const Txt = ({ children, x, y, size = S, color = INK, w, align = "left", o = 1, weight = 650, style }: { children: React.ReactNode; x: number; y: number; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; o?: number; weight?: number; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: weight, letterSpacing: "-0.04em", lineHeight: 1.08, color, opacity: o, whiteSpace: "nowrap", ...style }}>{children}</div>
);
/** text that is being typed between two times */
export const typed = (s: string, t: number, a: number, b: number) => s.slice(0, Math.round(clamp((t - a) / (b - a)) * s.length));
export const Caret = ({ t, size, c = BLUE, on = true }: { t: number; size: number; c?: string; on?: boolean }) => <span style={{ display: "inline-block", width: Math.max(4, size * 0.055), height: size * 0.92, borderRadius: 9, background: c, verticalAlign: `-${size * 0.14}px`, marginLeft: size * 0.05, opacity: on && Math.cos(t * 7) > -0.3 ? 1 : 0 }} />;

/* ------------------------------------------------------------ surfaces */
/** paper card with a soft shadow; x, y = centre */
export const Card = ({ x, y, w, h, r = 44, c = "#fff", k = 1, rot = 0, children, style, z, o = 1 }: { x: number; y: number; w: number; h: number; r?: number; c?: string; k?: number; rot?: number; children?: React.ReactNode; style?: React.CSSProperties; z?: number; o?: number }) => k <= 0.001 || o <= 0.001 ? null : (
  <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: r, background: c, boxShadow: SHADE, overflow: "hidden", transform: `rotate(${rot}deg) scale(${k})`, opacity: o, zIndex: z, fontFamily: FONT, color: INK, ...style }}>{children}</div>
);
export const Mid = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 680, letterSpacing: "-0.045em", whiteSpace: "nowrap", color: INK, ...style }}>{children}</div>;
/** light circle behind an object, so nothing floats in emptiness */
export const Halo = ({ x, y, r, c = "rgba(255,255,255,0.6)", k = 1 }: { x: number; y: number; r: number; c?: string; k?: number }) => k <= 0.001 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: c, transform: `scale(${k})` }} />;
/** the leash: a blue rope along a path, drawn from 0 to k (and from j) */
export const Leash = ({ d, k = 1, j = 0, w = 20, c = BLUE, z, style }: { d: string; k?: number; j?: number; w?: number; c?: string; z?: number; style?: React.CSSProperties }) => k - j <= 0.002 ? null : (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", zIndex: z, ...style }}>
    <path d={d} transform="translate(0 16)" pathLength={1} fill="none" stroke={INK} opacity={0.13} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${k - j} 3`} strokeDashoffset={-j} />
    <path d={d} pathLength={1} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${k - j} 3`} strokeDashoffset={-j} />
    <path d={d} transform={`translate(0 ${-w * 0.2})`} pathLength={1} fill="none" stroke="#fff" opacity={0.28} strokeWidth={w * 0.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${k - j} 3`} strokeDashoffset={-j} />
  </svg>
);
/** the text field of a chat: what gets typed, with a send button */
export function Composer({ t, x, y, w, h = 170, s, size, k = 1, press = 0, o = 1, z, hint, c = BLUE }: { t: number; x: number; y: number; w: number; h?: number; s: string; size: number; k?: number; press?: number; o?: number; z?: number; hint?: string; c?: string }) {
  const b = h * 0.62;
  return (
    <Card x={x} y={y} w={w} h={h} r={h * 0.34} k={k} o={o} z={z}>
      <div style={{ position: "absolute", left: h * 0.36, top: 0, bottom: 0, display: "flex", alignItems: "center", fontSize: size, fontWeight: 620, letterSpacing: "-0.04em", whiteSpace: "nowrap" }}><span>{s}{!s && hint ? <><Caret t={t} size={size} /><span style={{ color: "#b3b9d3" }}>{hint}</span></> : <Caret t={t} size={size} />}</span></div>
      <div style={{ position: "absolute", right: h * 0.19, top: h * 0.19, width: b, height: b, borderRadius: b * 0.32, background: c, opacity: s ? 1 : 0.35, display: "grid", placeItems: "center", transform: `scale(${1 - 0.16 * press})` }}><svg width={b * 0.56} height={b * 0.56} viewBox="0 0 24 24" fill="none" stroke={c === LIME ? INK : "#fff"} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V5M5 11.500 12 4.500l7 7" /></svg></div>
    </Card>
  );
}
/** window with a title bar */
export const Win = ({ x, y, w, h, title, k = 1, children, dark, bar = 84, icon, z, style }: { x: number; y: number; w: number; h: number; title?: React.ReactNode; k?: number; children?: React.ReactNode; dark?: boolean; bar?: number; icon?: React.ReactNode; z?: number; style?: React.CSSProperties }) => (
  <Card x={x} y={y} w={w} h={h} r={38} k={k} z={z} c={dark ? "#262a38" : "#fbfaf6"} style={style}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: bar, display: "flex", alignItems: "center", gap: bar * 0.2, padding: `0 ${bar * 0.4}px`, background: dark ? "#1c1f2b" : "#f3f0e7", color: dark ? "#eef0fa" : INK, fontSize: bar * 0.47, fontWeight: 650, letterSpacing: "-0.035em", whiteSpace: "nowrap", zIndex: 3 }}>
      {!icon && ["#ff8f7d", "#ffd05c", "#7ed68a"].map((c) => <div key={c} style={{ width: bar * 0.24, height: bar * 0.24, borderRadius: 99, background: c }} />)}{icon}<span style={{ marginLeft: icon ? 0 : bar * 0.12 }}>{title}</span>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: bar, bottom: 0, overflow: "hidden" }}>{children}</div>
  </Card>
);
export const Bubble = ({ x, y, w, h = 170, c = "#fff", k = 1, tail, children, rot = 0, z, o = 1, size = 80, color = INK }: { x: number; y: number; w: number; h?: number; c?: string; k?: number; tail: "l" | "r"; children: React.ReactNode; rot?: number; z?: number; o?: number; size?: number; color?: string }) => k <= 0.001 || o <= 0.001 ? null : (
  <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg) scale(${k})`, transformOrigin: tail === "l" ? "8% 110%" : "92% 110%", zIndex: z, opacity: o, borderRadius: h * 0.4, background: c, boxShadow: SHADE }}>
    <svg width={64} height={56} viewBox="0 0 64 56" style={{ position: "absolute", bottom: -34, [tail === "l" ? "left" : "right"]: h * 0.36, transform: tail === "r" ? "scaleX(-1)" : undefined }}><path d="M6 0H64C50 10 34 40 8 52 2 54-1 50 2 45 10 32 10 14 6 0Z" fill={c} /></svg>
    <Mid style={{ color, fontSize: size }}>{children}</Mid>
  </div>
);

/* ------------------------------------------------------------ objects */
type Boxes = Record<string, number[]>;
/** 3D object; x = its middle, y = the ground it stands on, h = its real height on screen. Lands with a small squash. */
export function Toy({ t = 0, n, x, y, h, a, b = 1e9, k = 1, rot = 0, sq = 0, z, shadow = 0.22, flip, still, style }: { t?: number; n: string; x: number; y: number; h: number; a?: number; b?: number; k?: number; rot?: number; sq?: number; z?: number; shadow?: number; flip?: boolean; still?: boolean; style?: React.CSSProperties }) {
  const p = a === undefined ? 1 : spring(t, a, 11, 8), q = 1 - glide(t, b, b + 0.3), kk = k * p * q;
  if (kk <= 0.002) return null;
  const [l, tp, r, bo] = (BOX as Boxes)[n], s = h / (bo - tp), wd = (r - l) * s, cx = (l + r) / 2, life = still ? 0 : Math.sin(t * 1.7 + x * 0.01), sy = 1 - sq - (a !== undefined ? 0.16 * bump(t, a + 0.16, 0.34) : 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: z }}>
      {shadow > 0 && <div style={{ position: "absolute", left: -wd * 0.5, width: wd, top: -wd * 0.085, height: wd * 0.17, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(23,31,69,0.6), rgba(23,31,69,0))", opacity: shadow * 1.8, transform: `scale(${kk})` }} />}
      <Img src={staticFile(`props/dog/${n}.webp`)} style={{ position: "absolute", left: -cx * s, top: -bo * s, width: s, height: s, maxWidth: "none", transformOrigin: `${cx * 100}% ${bo * 100}%`, transform: `rotate(${rot + life * 0.6}deg) scale(${kk * (1 + (1 - sy) * 0.5) * (flip ? -1 : 1)}, ${kk * sy})`, ...style }} />
    </div>
  );
}
/** the walking dog, a loop of 48 pictures; y = ground under his feet, h = his height */
export const Pup = ({ t, x, y, h, k = 1, go = 1, flip, z, sq = 0, shadow = 0.22, style }: { t: number; x: number; y: number; h: number; k?: number; go?: number; flip?: boolean; z?: number; sq?: number; shadow?: number; style?: React.CSSProperties }) => {
  if (k <= 0.001) return null;
  const s = h / 0.64, i = ((Math.floor(t * 60 * go) % 48) + 48) % 48;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, zIndex: z }}>
      {shadow > 0 && <div style={{ position: "absolute", left: x - s * 0.37 * k, width: s * 0.74 * k, top: y - s * 0.05 * k, height: s * 0.1 * k, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(23,31,69,0.6), rgba(23,31,69,0))", opacity: shadow * 1.8 }} />}
      <Img src={staticFile(`props/dog/dog_${String(i).padStart(2, "0")}.webp`)} style={{ position: "absolute", left: x - s * 0.53, top: y - s * 0.812, width: s, height: s, maxWidth: "none", transformOrigin: "53% 81.2%", transform: `scale(${k * (flip ? -1 : 1) * (1 + sq * 0.5)}, ${k * (1 - sq)})`, ...style }} />
    </div>
  );
};
/** picture of the 3D film for film time t (transparent). EVERY = 2 while only every second picture is rendered */
export const EVERY: number = 2;
export const shot = (t: number) => { const f = Math.floor(t * 60 + 0.01); return staticFile(`props/dog3d/d_${String(f - (f % EVERY)).padStart(5, "0")}.webp`); };
export const Plate = ({ t, a, b, style }: { t: number; a: number; b: number; style?: React.CSSProperties }) => <Img src={shot(Math.min(b, Math.max(a, t)))} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, maxWidth: "none", ...style }} />;
/** sky with slow clouds */
export const Sky = ({ t, c = BG.sky, v = 14, o = 0.9, dy = 0, n = 5 }: { t: number; c?: string; v?: number; o?: number; dy?: number; n?: number }) => (
  <div style={{ position: "absolute", inset: 0, background: c, overflow: "hidden" }}>{Array.from({ length: n }, (_, i) => <Img key={i} src={staticFile("props/dog/cloud.webp")} style={{ position: "absolute", width: 420 + ((i * 137) % 260), left: ((((i * 523 - t * v * (1 + (i % 3) * 0.35)) % 2600) + 2600) % 2600) - 560, top: ((((-110 + ((i * 211) % 420) + dy * (0.8 + (i % 3) * 0.3)) + 500) % 1700) + 1700) % 1700 - 500, opacity: o }} />)}</div>
);
export const Example = ({ t, a, b, x = 48, y = 978, text = "Animated example" }: { t: number; a: number; b: number; x?: number; y?: number; text?: string }) => {
  const k = Math.min(settle(t, a, 0.4), 1 - glide(t, b - 0.2, b));
  return k <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, zIndex: 40, opacity: k, padding: "11px 24px 14px", borderRadius: 18, background: "rgba(255,255,255,0.92)", color: INK, fontFamily: FONT, fontWeight: 650, fontSize: 38, letterSpacing: "-0.03em", lineHeight: 1.1, whiteSpace: "nowrap" }}>{text}</div>;
};
export const Ring = ({ x, y, r, k, c = BLUE, bg = "rgba(23,31,69,0.12)", w = 18, children, s = 1 }: { x: number; y: number; r: number; k: number; c?: string; bg?: string; w?: number; children?: React.ReactNode; s?: number }) => {
  const q = 2 * Math.PI * (r - w / 2);
  return s <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, transform: `scale(${s})` }}>
      <svg width={r * 2} height={r * 2} style={{ transform: "rotate(-90deg)", position: "absolute" }}><circle cx={r} cy={r} r={r - w / 2} fill="none" stroke={bg} strokeWidth={w} /><circle cx={r} cy={r} r={r - w / 2} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={q} strokeDashoffset={q * (1 - clamp(k))} opacity={k > 0.004 ? 1 : 0} /></svg>
      <Mid>{children}</Mid>
    </div>
  );
};
export const Tick = ({ size, k = 1, c = "#25a85a", m = "#fff" }: { size: number; k?: number; c?: string; m?: string }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0, display: "block", transform: `scale(${Math.max(0, k)})` }}><circle cx={24} cy={24} r={24} fill={c} /><path d="M13.500 25 21 32.500 35 17" fill="none" stroke={m} strokeWidth={5.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={34} strokeDashoffset={34 * (1 - clamp(k * 1.3 - 0.3))} /></svg>
);
export const Pointer = ({ x, y, s = 96, k = 1, press = 0, z = 60 }: { x: number; y: number; s?: number; k?: number; press?: number; z?: number }) => k <= 0 ? null : (
  <svg width={s} height={s} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, zIndex: z, opacity: clamp(k * 2), transform: `scale(${1 - 0.16 * press})`, transformOrigin: "20% 10%", overflow: "visible", filter: "drop-shadow(0 3px 3px rgba(23,31,69,0.35))" }}><path d="M4 2.500v16.600l4.400-3.900 2.900 6.300 3.200-1.500-2.900-6.200h6z" fill={INK} stroke="#fff" strokeWidth={1.5} strokeLinejoin="round" /></svg>
);
export const Toggle = ({ on, s = 1 }: { on: number; s?: number }) => <div style={{ width: 92 * s, height: 54 * s, borderRadius: 27 * s, background: mixc("#8b91ab", BLUE, on), position: "relative", flexShrink: 0 }}><div style={{ position: "absolute", top: 6 * s, left: (6 + 38 * on) * s, width: 42 * s, height: 42 * s, borderRadius: 21 * s, background: "#fff" }} /></div>;
/** Risebrick mark, same drawing as components/ui/Logo.tsx */
export const Mark = ({ w, id = "m" }: { w: number; id?: string }) => (
  <svg viewBox="4 14 92 76" width={w} height={(w * 76) / 92} style={{ flexShrink: 0, display: "block" }}>
    <defs><linearGradient id={`rb${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B8FF6A" /><stop offset="1" stopColor="#8FE438" /></linearGradient></defs>
    {[[16, 50, 10], [42, 36, 24], [68, 18, 42]].map(([x, y, h]) => <rect key={x} x={x} y={y} width="16" height={h + 4} rx="3.500" fill={`url(#rb${id})`} />)}
    <rect x="8" y="64" width="84" height="26" rx="7" fill="#3F8A12" /><rect x="8" y="58" width="84" height="26" rx="7" fill={`url(#rb${id})`} />
  </svg>
);
export const Word = ({ size, color = "#fff" }: { size: number; color?: string }) => <span style={{ fontFamily: "Montserrat", fontWeight: 900, fontSize: size, letterSpacing: "-0.055em", color, lineHeight: 1 }}>risebrick</span>;
/** own icon for Roblox Studio: a block with studs, no official logo */
export const StudioIcon = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 48 48" style={{ display: "block", flexShrink: 0 }}><rect width={48} height={48} rx={12} fill={BLUE} /><rect x={12} y={12} width={8} height={7} rx={2} fill="#fff" /><rect x={28} y={12} width={8} height={7} rx={2} fill="#fff" /><rect x={9} y={16} width={30} height={20} rx={5} fill="#fff" /></svg>;
/** the skill as a thing: a page with a folded corner. tie = the leash is wrapped around it */
export function SkillFile({ x, y, h, k = 1, rot = 0, tie = 0, z }: { x: number; y: number; h: number; k?: number; rot?: number; tie?: number; z?: number }) {
  const w = h * 0.79, f = h * 0.23, r = h * 0.1;
  return k <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z, transform: `rotate(${rot}deg) scale(${k})`, fontFamily: FONT, color: INK, filter: "drop-shadow(0 30px 34px rgba(23,31,69,0.24))" }}>
      <svg width={w} height={h} style={{ position: "absolute", overflow: "visible" }}><path d={`M${r} 0H${w - f}L${w} ${f}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`} fill="#fff" /><path d={`M${w - f} 0V${f * 0.7}Q${w - f} ${f} ${w - f * 0.7} ${f}H${w}Z`} fill="#d9dff3" /></svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.2, display: "flex", justifyContent: "center" }}><Mark w={h * 0.44} id={`f${Math.round(h)}`} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.665, textAlign: "center", fontWeight: 700, fontSize: h * 0.098, letterSpacing: "-0.045em" }}>roblox-game.zip</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.79, textAlign: "center", fontWeight: 560, fontSize: h * 0.066, letterSpacing: "-0.03em", color: SOFT }}>Free skill for Claude</div>
      {tie > 0 && <svg width={w} height={h} viewBox="0 0 79 100" style={{ position: "absolute", overflow: "visible" }}><path d="M-3 60C18 66 60 66 82 57" pathLength={1} fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeDasharray="1 2" strokeDashoffset={1 - clamp(tie * 1.6)} /><path d="M40 63C26 44 14 58 39 63 66 52 58 42 40 63" pathLength={1} fill="none" stroke={BLUE} strokeWidth={4.6} strokeLinecap="round" strokeDasharray="1 2" strokeDashoffset={1 - clamp(tie * 1.8 - 0.8)} /></svg>}
    </div>
  );
}

/* ------------------------------------------------------------ stage */
/** camera over a still picture or a window: [x, y, zoom] of the point in the middle */
export const Cam = ({ c, children }: { c: number[]; children: React.ReactNode }) => <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${960 - c[0] * c[2]}px, ${540 - c[1] * c[2]}px) scale(${c[2]})` }}>{children}</div>;
export const Real = ({ n, x, y, w, h, r = 0, o = 1, k = 1, style }: { n: string; x: number; y: number; w: number; h: number; r?: number; o?: number; k?: number; style?: React.CSSProperties }) => o <= 0.002 || k <= 0.002 ? null : <Img src={staticFile(`props/dog/real/${n}`)} style={{ position: "absolute", left: x, top: y, width: w, height: h, maxWidth: "none", borderRadius: r, opacity: o, transform: `scale(${k})`, ...style }} />;
/** a section of the film: its background opens out of a card at `from` (centre x, y, width, height) */
export function Scene({ t, a, b, c, from = [960, 540, 300, 300], d = 0.65, children, z }: { t: number; a: number; b: number; c: string; from?: number[]; d?: number; children: React.ReactNode; z?: number }) {
  if (t < a || t >= b) return null;
  const k = a <= 0 ? 1 : glide(t, a, a + d), [x, y, w, h] = from;
  const l = lerp(x - w / 2, 0, k), r = lerp(1920 - x - w / 2, 0, k), tp = lerp(y - h / 2, 0, k), bo = lerp(1080 - y - h / 2, 0, k);
  return <div style={{ position: "absolute", inset: 0, background: c, overflow: "hidden", zIndex: z, isolation: "isolate", clipPath: k < 1 ? `inset(${tp}px ${r}px ${bo}px ${l}px round ${lerp(70, 0, k * k)}px)` : undefined, fontFamily: FONT }}>{children}</div>;
}
/** page inside a section: slides in from the right, leaves to the left (or up) */
export function Page({ t, a, b, children, dir = "x", c, back }: { t: number; a: number; b: number; children: React.ReactNode; dir?: "x" | "y"; c?: string; back?: boolean }) {
  if (t < a - 0.35 || t > b + 0.35) return null;
  const k = glide(t, a - 0.33, a + 0.3), o = glide(t, b - 0.3, b + 0.33), q = (1 - k) * 100 + (back ? o : -o) * 100;
  return <div style={{ position: "absolute", inset: 0, transform: `translate${dir.toUpperCase()}(${q}%)`, background: c }}>{children}</div>;
}
/** step number as the tag of the dog: big in the beginning, then small in the corner */
export const Badge = ({ t, a, n, name, hold = 0.75 }: { t: number; a: number; n: number; name: string; hold?: number }) => {
  const k = spring(t, a, 9, 6), q = glide(t, a + hold - 0.1, a + hold + 0.5), s = lerp(470, 104, q), x = lerp(690, 104, q), y = lerp(560, 106, q), sw = 9 * Math.exp(-2.2 * Math.max(0, t - a)) * Math.sin((t - a) * 9);
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 30 }}>
      <Leash d="M690 -40C690 60 688 180 690 330" k={settle(t, a - 0.1, 0.5)} style={{ opacity: 1 - clamp(q * 4) }} w={24} />
      <div style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, transformOrigin: "50% 0", transform: `rotate(${sw}deg) scale(${lerp(0.4, 1, k)})`, opacity: clamp(k * 4) }}>
        <div style={{ position: "absolute", left: "50%", top: -s * 0.09, width: s * 0.2, height: s * 0.2, marginLeft: -s * 0.1, borderRadius: "50%", border: `${s * 0.04}px solid ${BLUE}`, boxSizing: "border-box" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#fff", boxShadow: `0 ${s * 0.08}px ${s * 0.16}px -${s * 0.05}px rgba(23,31,69,0.35)` }} />
        <Mid style={{ fontSize: s * 0.66, paddingBottom: s * 0.03, boxSizing: "border-box" }}>{n}</Mid>
      </div>
      {q < 0.6 && <Txt x={1000} y={450} size={210} weight={700} style={{ overflow: "hidden", padding: "0 20px 40px 0", letterSpacing: "-0.055em" }}><div style={{ transform: `translateY(${(1 - settle(t, a + 0.06, 0.6)) * 130 - 130 * clamp(q * 2)}%)` }}>{name}</div></Txt>}
    </div>
  );
};
const SIZES = ["", "chair", "car", "bus", "house"] as const;
/** the small dog in the corner: he grows after every step, the next size is a secret */
export const Corner = ({ t, step, o = 1 }: { t: number; step: number; o?: number }) => {
  const h = [100, 128, 156, 184, 212][step], x = 1920 - 44 - h * 0.72, y = 1034, lx = 1920 - 44 - h * 1.62;
  return o <= 0 ? null : (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - o) * 320}px)`, zIndex: 25 }}>
      <Leash d={`M${lx} ${y - 34}C${lx + h * 0.3} ${y + 6} ${x - h * 0.1} ${y - h * 0.2} ${x + h * 0.2} ${y - h * 0.55}`} w={9} />
      <Pup t={t} x={x} y={y} h={h} />
      <div style={{ position: "absolute", right: 1920 - lx - 16, top: y - 72, padding: "5px 22px 9px", borderRadius: 24, background: "#fff", boxShadow: "0 12px 22px -10px rgba(23,31,69,0.4)", color: INK, fontWeight: 700, fontSize: 44, lineHeight: 1.1, letterSpacing: "-0.02em" }}>???</div>
    </div>
  );
};
/** "And he's a chair now." - he walks up to the thing he is as big as; the leash shows that both are equally high */
export function Reveal({ t, a, step, b }: { t: number; a: number; step: 1 | 2 | 3 | 4; b?: number }) {
  if (t < a - 0.25 || (b !== undefined && t > b)) return null;
  const n = SIZES[step], k = glide(t, a - 0.25, a + 0.35), g = spring(t, a + 0.24, 9, 7), H = [0, 470, 450, 430, 560][step], h0 = [100, 128, 156, 184][step - 1], h = lerp(h0 * 1.7, H, g), gy = 900, dx = [0, 640, 500, 400, 540][step], ox = [0, 1230, 1330, 1330, 1290][step], [l, tp, r, bo] = (BOX as Boxes)[n], oh = [0, 480, 440, 425, 600][step], ow = ((r - l) / (bo - tp)) * oh, ty = gy - H * 0.985;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 45, clipPath: `circle(${k * 2250}px at 1760px 1000px)`, background: "#c3e4ff" }}>
      <Sky t={t} v={26} n={4} />
      <div style={{ position: "absolute", left: -100, right: -100, top: 770, height: 500, background: "#a6e07f", borderRadius: "50% 50% 0 0 / 8% 8% 0 0" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 838, height: 128, background: "#8b94ba" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 822, height: 18, background: "#ffeccb" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 964, height: 18, background: "#ffeccb" }} />
      {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: "absolute", left: ((i * 250 - t * 260) % 2250 + 2250) % 2250 - 200, top: 922, width: 120, height: 12, borderRadius: 6, background: "#fff6e3" }} />)}
      {[0, 1, 2, 3].map((i) => <Toy key={i} t={t} n="tree" x={(((i * 640 - t * 120) % 2560) + 2560) % 2560 - 300} y={806} h={[230, 290, 210, 260][i]} shadow={0} still />)}
      <Toy t={t} n={n} x={ox} y={gy + 8} h={oh} a={a + 0.08} />
      <Pup t={t} x={dx} y={gy} h={h} sq={-0.12 * bump(t, a + 0.3, 0.32)} />
      {step !== 4 && <Leash d={`M${dx + H * 0.2} ${ty}C${lerp(dx, ox, 0.5)} ${ty - 26} ${lerp(dx, ox, 0.6)} ${ty + 20} ${ox + ow * 0.4} ${ty}`} k={settle(t, a + 0.62, 0.6)} w={14} />}
      <Say t={t} show={`${n[0].toUpperCase()}${n.slice(1)} size.`} a={a + 0.2} gap={0.12} y={84} size={190} />
    </div>
  );
}
