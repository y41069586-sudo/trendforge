/**
 * "How to build a full Roblox game with AI in 1 hour", first part (16:9, 60 fps, English, no music).
 * One real 3D keyboard (mascot/keyboard.py, plates in public/props/keys) types the sentence into the real website
 * (screenshots of /en/dashboard/idea in public/keysui) and then becomes the game. Calm studio look, one thing per shot.
 */
import type React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFonts } from "../fonts";
import { INK, PROMPT, SANS, SOFT, T, TYPED, VO, at, clamp, glide, lerp, settle } from "./kit";
import UI from "./ui.json";

loadFonts();
export const KEYS_DURATION = 2166;
const HOLE = [1262, 1566]; // no plates in between, the sentence fills the picture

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
/** the real website in a floating window: first the page, then close to the field */
function Site({ t }: { t: number }) {
  const inn = settle(t, T.slab, 1.5), off = glide(t, T.enter - 0.95, T.enter - 0.05);
  if (t < T.slab || off >= 1) return null;
  const n = TYPED.filter((x) => x <= t).length, z = glide(t, T.zoom, T.zoom + 1.5);
  const s = lerp(CARD_W / 1440, 2.2, z) * (1 + 0.012 * Math.max(0, t - T.zoom - 1));
  const fx = lerp(720, UI.box[0] + UI.box[2] / 2, z), fy = lerp(CARD_H / 2 / (CARD_W / 1440), UI.box[1] + UI.box[3] / 2 - 14, z);
  const typing = n > 0 && t < TYPED[TYPED.length - 1] + 0.1, blink = typing ? 1 : clamp(0.5 + 3 * Math.cos(t * 6));
  const [cx, cy, ch] = UI.carets[n];
  return (
    <AbsoluteFill style={{ perspective: 2200, perspectiveOrigin: "50% 30%" }}>
      <div style={{
        position: "absolute", left: (1920 - CARD_W) / 2, top: 34, width: CARD_W, height: CARD_H, borderRadius: 26, overflow: "hidden", background: "#0a0b0d",
        transformOrigin: "50% 100%",
        transform: `translateY(${(1 - inn) * -760 - off * 780 + Math.sin(t * 0.9) * 4}px) rotateX(${(1 - inn) * -28 - off * 14 + 3}deg) rotateY(${Math.sin(t * 0.55) * 2.2}deg)`,
        boxShadow: "0 60px 90px -30px rgba(60,50,35,0.45), 0 14px 30px rgba(60,50,35,0.18)",
      }}>
        <div style={{ position: "absolute", width: 1440, height: 900, transformOrigin: "0 0", transform: `translate(${CARD_W / 2 - fx * s}px, ${CARD_H / 2 - fy * s}px) scale(${s})` }}>
          <Img src={staticFile("keysui/page.jpg")} style={{ position: "absolute", width: 1440, height: 900 }} />
          <Img src={staticFile(`keysui/c${String(n).padStart(2, "0")}.jpg`)} style={{ position: "absolute", left: UI.clip.x, top: UI.clip.y, width: UI.clip.width, height: UI.clip.height }} />
          <div style={{ position: "absolute", left: cx + 0.6, top: cy + 1, width: 1.6, height: ch - 2, background: "#fff", opacity: blink }} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

const PARTS = [
  { text: "Build", label: "What you do", a: T.tell },
  { text: "a keyboard empire", label: "Where you are", a: T.where },
  { text: "where every key is a machine", label: "What makes it special", a: T.special },
  { text: "that makes coins", label: "", a: T.special },
];
/** the sentence in large type; its lines move apart while the voice explains them */
function Sentence({ t }: { t: number }) {
  if (t < T.starts - 0.1 || t > T.here + 0.3) return null;
  const split = glide(t, T.tell - 0.6, T.tell + 0.5), k = lerp(1, 0.78, split), out = T.here - 0.62;
  let first = 0;
  const y = [0, 1, 2, 3].map((i) => lerp(236 + i * 142, [190, 410, 630, 738][i], split));
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.006 * (t - T.starts)})` }}>
      {PARTS.map((p, i) => {
        const words = p.text.split(" ").map((w, j) => [w, T.starts + 0.6 + (first + j) * 0.07] as [string, number]);
        first += words.length;
        const on = lerp(1, lerp(0.22, 1, glide(t, p.a - 0.1, p.a + 0.45)), split);
        const la = settle(t, p.a + (i ? 0.05 : 0.3), 1.1) * (1 - glide(t, out - 0.1, out + 0.3));
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: y[i] }}>
            <div style={{ position: "absolute", left: 150, top: 118 * 0.78 * 0.36, fontSize: 40, fontWeight: 500, color: SOFT, whiteSpace: "nowrap", letterSpacing: "-0.01em", opacity: la, transform: `translateX(${(1 - la) * -30}px)` }}>{p.label}</div>
            <Line t={t} words={words} size={118} out={out} style={{ position: "absolute", left: 0, opacity: on, transformOrigin: "0 0", transform: `translateX(${lerp(210, 580, split)}px) scale(${k})` }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/** coin counter of the game */
function Coins({ t }: { t: number }) {
  const k = settle(t, T.here + 0.1, 1.1), o = glide(t, T.ready - 0.35, T.ready + 0.2);
  if (k <= 0 || o >= 1) return null;
  const n = Math.round(26 * clamp((t - at("key", 2) - 0.7) / 2.3)) * 10;
  return (
    <div style={{ position: "absolute", left: 84, top: 72, height: 92, padding: "0 38px 0 20px", borderRadius: 46, background: "#fffdf8", display: "flex", alignItems: "center", gap: 20, color: INK, fontSize: 52, fontWeight: 650, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", boxShadow: "0 18px 40px -12px rgba(60,50,35,0.4)", opacity: k * (1 - o), transform: `translateY(${(1 - k) * -80 - o * 60}px)` }}>
      <svg width={56} height={56} viewBox="0 0 56 56"><circle cx="28" cy="28" r="27" fill="#f3a51e" /><circle cx="28" cy="26" r="25" fill="#ffc53d" /><circle cx="28" cy="26" r="15.5" fill="#f3a51e" /></svg>
      <span style={{ minWidth: 92 }}>{n}</span>
    </div>
  );
}

function Clock({ t }: { t: number }) {
  if (t < T.hour - 0.3) return null;
  const run = Math.max(0, t - T.now), left = 3600 - Math.ceil(run - 0.001), txt = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  const k = settle(t, T.hour - 0.15, 1.3);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 92, textAlign: "center", fontSize: 300, lineHeight: 1.1, fontWeight: 600, letterSpacing: "-0.055em", fontVariantNumeric: "tabular-nums", color: INK, overflow: "hidden" }}>
      <div style={{ transform: `translateY(${(1 - k) * 112}%)` }}>{txt}</div>
    </div>
  );
}

function Sound() {
  const x = (a: number, file: string, volume: number) => ({ a, file, volume });
  const fx = [
    ...Array.from({ length: 11 }, (_, i) => x(0.3 + i * 0.34, `key-${(i % 4) + 1}`, 0.13)),
    x(T.slab - 0.05, "whoosh-long", 0.17), ...TYPED.map((a, i) => x(a, `key-${((i * 7) % 4) + 1}`, PROMPT[i] === " " ? 0.36 : 0.27)),
    x(T.enter - 0.95, "whoosh", 0.12), x(T.enter, "key-2", 0.8), x(T.enter + 0.02, "impact", 0.36), x(T.enter + 0.3, "whoosh-long", 0.2),
    ...[0, 1, 2, 3, 4, 5].map((i) => x(T.map + i * 0.09, "tick", 0.3)), ...[0, 1, 2, 3, 4, 5].map((i) => x(T.scripts + i * 0.09, "click", 0.2)), x(T.shop - 0.05, "impact", 0.2), x(T.shop + 0.12, "coin", 0.2),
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
  const plate = f <= HOLE[0] || f >= HOLE[1];
  const seen = f <= HOLE[0] ? 1 - glide(t, T.starts - 0.15, T.starts + 0.75) : glide(t, T.here - 0.4, T.here + 0.25);
  const w = (s: string, n = 1) => at(s, n);
  const note = settle(t, T.map, 1.2) * (1 - glide(t, T.starts - 0.2, T.starts + 0.3)) + settle(t, T.here + 0.3, 1.2);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 90% at 32% 38%, #ebe4d8 0%, #d8d2c7 55%, #bdb8ae 100%)", fontFamily: SANS, color: INK }}>
      {plate && <Img src={staticFile(`props/keys/k_${String(f).padStart(4, "0")}.jpg`)} style={{ position: "absolute", width: 1920, height: 1080, opacity: seen }} />}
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
        <Line t={t} size={92} out={T.starts - 0.05} style={{ color: SOFT }} words={[["This", w("this")], ["is", w("is", 2)], ["a", w("a", 4)], ["first", w("first")], ["look.", w("look")]]} />
      </AbsoluteFill>
      <Sentence t={t} />
      <Coins t={t} />
      <Clock t={t} />
      <div style={{ position: "absolute", right: 60, bottom: 44, fontSize: 25, fontWeight: 500, color: "#fffdf8", background: "rgba(29,28,26,0.62)", borderRadius: 20, padding: "8px 18px", opacity: clamp(note) }}>Preview, not a real game yet</div>
      {sound && <Sound />}
    </AbsoluteFill>
  );
};
