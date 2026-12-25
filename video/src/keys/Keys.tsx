/**
 * "How to build a full Roblox game with AI in 1 hour", first part (16:9, 60 fps, English, no music).
 * One real 3D keyboard (mascot/keyboard.py, plates in public/props/keys) types the sentence into the real website
 * (screenshots of /en/dashboard/idea in public/keysui) and then becomes the game. Calm studio look, one thing per shot.
 */
import type React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFonts } from "../fonts";
import { DEEP, INK, PROMPT, SANS, T, TYPED, VO, at, clamp, glide, lerp, settle } from "./kit";
import UI from "./ui.json";

loadFonts();
export const KEYS_DURATION = 2166;

/** words that slide up out of an invisible edge, each on its spoken time */
function Line({ t, words, size, out = 1e9, style }: { t: number; words: [string, number][]; size: number; out?: number; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "flex", gap: size * 0.25, fontSize: size, lineHeight: 1.16, fontWeight: 600, letterSpacing: "-0.035em", whiteSpace: "nowrap", ...style }}>
      {words.map(([w, a], i) => {
        const k = settle(t, a - 0.1), o = glide(t, out + i * 0.03, out + 0.5 + i * 0.03);
        return (
          <span key={i} style={{ overflow: "hidden", display: "block", padding: "0 0.05em 0.1em", margin: "0 -0.05em -0.1em" }}>
            <span style={{ display: "block", transform: `translateY(${(1 - k) * 118 - o * 118}%)` }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
}

const CARD_W = 1320, CARD_H = 600;
/** the three parts of the sentence: letters from, to, what it is, when it is explained */
const PARTS = [
  { a: 0, b: 5, label: "What you do", t: T.tell },
  { a: 6, b: 23, label: "Where you are", t: T.where },
  { a: 24, b: PROMPT.length, label: "What makes it special", t: T.special },
];
const LEAVE = T.here - 0.75;
/** marker boxes behind the words between letters a and b, one per text line (a word can wrap while it is typed, its end counts) */
function marks(a: number, b: number) {
  const rows: { y: number; x0: number; x1: number; h: number }[] = [];
  let i = a;
  for (const word of PROMPT.slice(a, b).split(" ")) {
    const from = UI.carets[i], to = UI.carets[i + word.length], x0 = from[1] === to[1] ? from[0] : UI.carets[0][0];
    const row = rows.find((q) => q.y === to[1]);
    if (row) row.x1 = to[0]; else rows.push({ y: to[1], x0, x1: to[0], h: to[2] });
    i += word.length + 1;
  }
  return rows;
}
/** the real website in a floating window: first the page, then close to the field */
function Site({ t }: { t: number }) {
  const again = t > T.out;
  const a = again ? T.starts - 0.05 : T.slab, inn = settle(t, a, 1.5), off = again ? glide(t, LEAVE, LEAVE + 0.8) : glide(t, T.enter - 0.95, T.enter - 0.05);
  if (t < a || off >= 1) return null;
  const n = TYPED.filter((x) => x <= t).length, z = again ? 1 : glide(t, T.zoom, T.zoom + 1.5), H = again ? 440 : CARD_H;
  const s = lerp(CARD_W / 1440, 2.2, z) * (1 + (again ? 0.008 * (t - a) : 0.012 * Math.max(0, t - T.zoom - 1)));
  const fx = lerp(720, UI.box[0] + UI.box[2] / 2, z), fy = lerp(CARD_H / 2 / (CARD_W / 1440), UI.box[1] + UI.box[3] / 2 - (again ? 0 : 14), z);
  const typing = n > 0 && t < TYPED[TYPED.length - 1] + 0.1, blink = typing ? 1 : clamp(0.5 + 3 * Math.cos(t * 6));
  const [cx, cy, ch] = UI.carets[n];
  return (
    <AbsoluteFill style={{ perspective: 2200, perspectiveOrigin: "50% 30%" }}>
      <div style={{
        position: "absolute", left: (1920 - CARD_W) / 2, top: again ? 178 : 34, width: CARD_W, height: H, borderRadius: 26, overflow: "hidden", background: "#0a0b0d",
        transformOrigin: "50% 100%",
        transform: `translateY(${(1 - inn) * -760 - off * 780 + Math.sin(t * 0.9) * 4}px) rotateX(${(1 - inn) * -28 - off * 14 + 3}deg) rotateY(${Math.sin(t * 0.55) * 2.2}deg)`,
        boxShadow: "0 60px 90px -30px rgba(10,50,90,0.5), 0 14px 30px rgba(10,50,90,0.2)",
      }}>
        <div style={{ position: "absolute", width: 1440, height: 900, transformOrigin: "0 0", transform: `translate(${CARD_W / 2 - fx * s}px, ${H / 2 - fy * s}px) scale(${s})` }}>
          <Img src={staticFile("keysui/page.jpg")} style={{ position: "absolute", width: 1440, height: 900 }} />
          <Img src={staticFile(`keysui/c${String(n).padStart(2, "0")}.jpg`)} style={{ position: "absolute", left: UI.clip.x, top: UI.clip.y, width: UI.clip.width, height: UI.clip.height }} />
          {!again && <div style={{ position: "absolute", left: cx + 0.6, top: cy + 1, width: 1.6, height: ch - 2, background: "#fff", opacity: blink }} />}
          {again && PARTS.map((p, i) => {
            const k = glide(t, p.t - 0.05, p.t + 0.5), rest = i < 2 ? 1 - glide(t, PARTS[i + 1].t - 0.1, PARTS[i + 1].t + 0.3) : 1;
            const rows = marks(p.a, p.b), full = rows.reduce((q, m) => q + m.x1 - m.x0, 0);
            let before = 0;
            return rows.map((m, j) => {
              const w = m.x1 - m.x0, u = clamp((k * full - before) / w); before += w;
              // "screen" keeps the white letters of the screenshot readable on top of the marker
              return <div key={`${i}${j}`} style={{ position: "absolute", left: m.x0 - 3, top: m.y - 1, width: w + 6, height: m.h + 2, borderRadius: 5, background: "#2f7fd0", mixBlendMode: "screen", transformOrigin: "0 50%", transform: `scaleX(${u})`, opacity: rest }} />;
            });
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}

/** big caption above the site while the voice explains the sentence */
function Captions({ t }: { t: number }) {
  if (t < T.starts || t > T.here + 0.5) return null;
  const line = (words: string[], a: number, out: number) => (
    <div key={words.join()} style={{ position: "absolute", left: 0, right: 0, top: 48, display: "flex", justifyContent: "center" }}>
      <Line t={t} size={88} out={out} words={words.map((w, i) => [w, a + i * 0.08])} />
    </div>
  );
  return (
    <>
      {line(["It", "all", "starts", "with", "one", "sentence"], T.starts + 0.7, T.tell - 0.35)}
      {PARTS.map((p, i) => line(p.label.split(" "), p.t + 0.08, i < 2 ? PARTS[i + 1].t - 0.35 : LEAVE - 0.2))}
    </>
  );
}

/** coin counter of the game */
function Coins({ t }: { t: number }) {
  const k = settle(t, T.here + 0.1, 1.1), o = glide(t, T.ready - 0.35, T.ready + 0.2);
  if (k <= 0 || o >= 1) return null;
  const n = Math.round(26 * clamp((t - at("key", 2) - 0.7) / 2.3)) * 10;
  return (
    <div style={{ position: "absolute", left: 84, top: 72, height: 92, padding: "0 38px 0 20px", borderRadius: 46, background: "#fffdf8", display: "flex", alignItems: "center", gap: 20, color: INK, fontSize: 52, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", boxShadow: "0 18px 40px -12px rgba(10,50,90,0.45)", opacity: k * (1 - o), transform: `translateY(${(1 - k) * -80 - o * 60}px)` }}>
      <svg width={56} height={56} viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="#f3a51e" /><circle cx="28" cy="26" r="25" fill="#ffc53d" /><circle cx="28" cy="26" r="15.5" fill="#f3a51e" /></svg>
      <span style={{ minWidth: 92 }}>{n}</span>
    </div>
  );
}

function Clock({ t }: { t: number }) {
  if (t < T.hour - 0.1) return null;
  const run = Math.max(0, t - T.now), left = 3600 - Math.ceil(run - 0.001), txt = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const k = settle(t, T.hour + 0.1, 1.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 44, textAlign: "center", fontSize: 230, lineHeight: 1.1, fontWeight: 600, letterSpacing: "-0.055em", fontVariantNumeric: "tabular-nums", color: INK, overflow: "hidden" }}>
      <div style={{ transform: `translateY(${(1 - k) * 112}%)` }}>{txt}</div>
    </div>
  );
}

function Sound() {
  const x = (a: number, file: string, volume: number) => ({ a, file, volume });
  const fx = [
    ...Array.from({ length: 11 }, (_, i) => x(0.3 + i * 0.34, `key-${(i % 4) + 1}`, 0.13)),
    x(T.slab - 0.05, "whoosh-long", 0.17), ...TYPED.map((a, i) => x(a, `key-${((i * 7) % 4) + 1}`, PROMPT[i] === " " ? 0.36 : 0.27)),
    x(T.enter - 0.95, "whoosh", 0.12), x(T.enter, "key-2", 0.8), x(T.enter + 0.02, "impact", 0.36), x(T.enter + 0.4, "whoosh-long", 0.24), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => x(T.enter + 2.02 + i * 0.035, `key-${(i % 4) + 1}`, 0.3)),
    ...[0, 1, 2, 3, 4, 5].map((i) => x(T.map + i * 0.09, "tick", 0.3)), ...[0, 1, 2, 3, 4, 5].map((i) => x(T.scripts + i * 0.09, "click", 0.2)), x(T.shop - 0.05, "impact", 0.2), x(T.shop + 0.12, "coin", 0.2), ...Array.from({ length: 14 }, (_, i) => x(T.shop + 0.24 + i * 0.05, `key-${(i % 4) + 1}`, 0.17)),
    x(T.starts - 0.1, "whoosh-long", 0.13), x(T.tell + 0.05, "tick", 0.32), x(T.where + 0.05, "tick", 0.32), x(T.special + 0.05, "tick", 0.32),
    x(T.here - 0.5, "whoosh-long", 0.13), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => x(T.here + 0.2 + i * 0.33, `key-${(i % 4) + 1}`, 0.2)), x(at("key", 2) + 0.04, "key-3", 0.7), ...[0, 1, 2, 3, 4, 5, 6].map((i) => x(at("key", 2) + 0.45 + i * 0.24, "coin", 0.13)),
    x(T.ready - 0.3, "whoosh-long", 0.13), ...[0, 1].map((i) => x(T.now + i, "tick", 0.5)),
  ];
  return (
    <>
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/keyboard.mp3")} /></Sequence>
      {fx.map((s, i) => <Sequence key={i} from={Math.max(0, Math.round(s.a * 60))} durationInFrames={120} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>)}
    </>
  );
}

export const Keys: React.FC<{ sound: boolean }> = ({ sound }) => {
  const f = useCurrentFrame(), t = f / 60;
  const w = (s: string, n = 1) => at(s, n);
  const note = settle(t, T.map, 1.2) ;
  return (
    <AbsoluteFill style={{ background: "#7cc4f4", fontFamily: SANS, color: INK }}>
      <Img src={staticFile(`props/keys/k_${String(f).padStart(4, "0")}.jpg`)} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <Site t={t} />
      <AbsoluteFill style={{ left: 110, top: 84 }}>
        <Line t={t} size={98} out={T.slab - 0.35} words={[["How", w("how") - 0.15], ["do", w("do")], ["you", w("you") - 0.03], ["build", w("build")], ["a", w("a")], ["full", w("full")], ["Roblox", w("roblox")], ["game", w("game")]]} />
        <Line t={t} size={98} out={T.slab - 0.25} words={[["with", w("with")], ["AI", w("ai")], ["in", w("in")], ["one", w("one")], ["hour?", w("hour")]]} />
      </AbsoluteFill>
      <AbsoluteFill style={{ left: 110, top: 84 }}>
        <Line t={t} size={92} out={T.out - 0.3} words={[["The", w("the", 2)], ["map.", T.map], ["The", w("the", 3)], ["scripts.", T.scripts], ["The", w("the", 4)], ["shop.", T.shop]]} />
      </AbsoluteFill>
      <AbsoluteFill style={{ left: 110, top: 84 }}>
        <Line t={t} size={92} out={T.starts - 0.1} words={[["Not", w("isnt")], ["out", w("out")], ["yet.", w("yet")]]} />
        <Line t={t} size={92} out={T.starts - 0.05} style={{ color: DEEP }} words={[["This", w("this")], ["is", w("is", 2)], ["a", w("a", 4)], ["first", w("first")], ["look.", w("look")]]} />
      </AbsoluteFill>
      <Captions t={t} />
      <Coins t={t} />
      <Clock t={t} />
      <div style={{ position: "absolute", right: 60, bottom: 44, fontSize: 25, fontWeight: 500, color: "#fff", background: "rgba(12,38,66,0.62)", borderRadius: 20, padding: "8px 18px", opacity: clamp(note) }}>Preview, not a real game yet</div>
      {sound && <Sound />}
    </AbsoluteFill>
  );
};
