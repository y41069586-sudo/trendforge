/**
 * "5 mistakes that kill your Roblox game" (9:16, 60 fps, 48.5 s). Every mistake is a small floating
 * game island (Blender, mascot/kill_scene.py) that loses its players, then gets fixed. Five hearts
 * on top instead of the step bar. No product mention on purpose. The fixes follow Roblox's own docs:
 * onboarding techniques (arrows), "anchor parts that don't require simulation", Device Simulator
 * (beta feature), saving on PlayerRemoving plus an autosave loop.
 */
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BG, WavyGrid } from "../short/kit";
import { EXPO, INK, LIME, LIME_D, Label, Pieces, UI, episode, ez, lerp, pulse, sp, wide } from "../two/kit";
import CLIPS from "./clips.json";
import LAYOUT from "./layout.json";
import RAW from "./words.json";

export const KILL_DURATION = 2910;
const END = KILL_DURATION / 60;
const { VO, at, stand, Mascot, Captions } = episode({
  raw: RAW, layout: LAYOUT, tips: {}, dir: "kill", frames: KILL_DURATION,
  keywords: "goal gone arrow run shop face play sell lag anchor smooth pc phone thumb simulator move hurts saved never save leaves minutes fix stay count",
});
const pad = (n: number) => String(n).padStart(4, "0");
const px = (n: number) => `${n.toFixed(1)}px`;
const RED = "#ff4438";
const RED_D = "#a81f15";

const M = [1, 2, 3, 4, 5].map((n) => at("Mistake", n) - 0.1);
const FIX = at("Fix") - 0.1;
const VOTE = at("how", 2) - 0.25;
const LOOP = END - 0.5;
const COUNT = at("count") - 0.08;
/** a heart breaks when the mistake hits */
const HIT = [at("gone") - 0.02, at("jumps") + 0.2, at("Lag"), at("thumb") + 0.05, at("Nothing") + 0.05];
const SOLVED = [at("giant") - 0.05, at("play") - 0.2, at("anchor") - 0.05, at("Device") - 0.05, at("save", 2) - 0.05];

/* ------------------------------------------------------------ islands */

type Site = "hook" | "goal" | "shop" | "lag" | "phone" | "save" | "stay" | "vote";
const RANGE = Object.fromEntries(CLIPS.map(([n, a, b]) => [n, [a, b]])) as Record<Site, [number, number]>;

function Island({ t, site, x = 0, y = 0, s = 1 }: { t: number; site: Site; x?: number; y?: number; s?: number }) {
  const [a, b] = RANGE[site];
  const n = Math.min(b, Math.max(a, Math.floor(t * 30 + 0.01) + 1));
  // things that flew up and away park above the island: wipe the sky once they are gone
  const gone = site === "shop" ? at("play") - 0.05 : site === "lag" ? at("Smooth") - 0.2 : 99;
  const sky = 360 * ez(t, gone, gone + 0.22);
  const mask = `linear-gradient(transparent ${px(sky)}, #000 ${px(sky + 46)}, #000 1130px, transparent 1198px)`;
  return (
    <div style={{ position: "absolute", left: 0, top: 40, width: 1080, height: 1200, transform: `translate(${px(x)}, ${px(y)}) scale(${s.toFixed(4)})`, transformOrigin: "50% 65%" }}>
      <div style={{ position: "absolute", left: 160, top: 1020, width: 760, height: 90, background: "radial-gradient(closest-side, rgba(30,40,60,0.20), rgba(30,40,60,0))" }} />
      <Img src={staticFile(`props/kill/${site}_${pad(n)}.webp`)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1200, maskImage: mask, WebkitMaskImage: mask }} />
    </div>
  );
}

/** the title needs the room above the first island */
const HOOK_Y = 128;

const ORDER: [Site, number][] = [["hook", -9], ["goal", M[0]], ["shop", M[1]], ["lag", M[2]], ["phone", M[3]], ["save", M[4]], ["stay", FIX], ["vote", VOTE]];

/** one long flight: the next island pushes the old one out of the picture */
function Islands({ t }: { t: number }) {
  return (
    <>
      {ORDER.map(([site, a], i) => {
        const next = ORDER[i + 1]?.[1] ?? 99;
        const inn = site === "hook" ? 1 : ez(t, a - 0.14, a + 0.34, EXPO);
        const out = ez(t, next - 0.14, next + 0.34, EXPO);
        if (inn <= 0 || out >= 1) return null;
        const bob = 5 * Math.sin(t * 2.1);
        const k = HIT.reduce((v, h) => v + 0.035 * pulse(t, h, 0.09), 0);
        return <Island key={site} t={t} site={site} x={(1 - inn) * 1120 - out * 1120} y={(site === "hook" ? HOOK_Y * (1 - ez(t, COUNT - 0.1, COUNT + 0.35)) : 0) + bob - 50 * Math.sin(Math.PI * inn) - 50 * Math.sin(Math.PI * out)} s={1 + k} />;
      })}
    </>
  );
}

/* ------------------------------------------------------------ title */

function Slab({ children, size, red, style }: { children: React.ReactNode; size: number; red?: boolean; style?: React.CSSProperties }) {
  return <div style={{ display: "inline-flex", alignItems: "center", gap: size * 0.2, background: red ? RED : LIME, borderRadius: size * 0.2, boxShadow: `0 ${px(size * 0.1)} 0 ${red ? RED_D : LIME_D}`, padding: `${px(size * 0.06)} ${px(size * 0.26)} ${px(size * 0.13)}`, ...wide(size, 100, 900, red ? "#fff" : INK), lineHeight: 1, ...style }}>{children}</div>;
}

function Title({ t, y = 0 }: { t: number; y?: number }) {
  const k = at("kill") - 0.05;
  const off = ez(t, COUNT - 0.12, COUNT + 0.25, EXPO);
  if (off >= 1) return null;
  const slam = t < k ? 0 : Math.exp(-(t - k) * 5);
  const hit = (w: string, n = 1) => 1 + 0.05 * pulse(t, at(w, n) - 0.03, 0.1);
  const save = sp(t, at("Save") - 0.06, { damping: 18, stiffness: 230 });
  const fill = ez(t, at("this") - 0.08, at("this") + 0.15, EXPO);
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(y - 800 * off)})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 132, textAlign: "center" }}>
        <div style={{ ...wide(168, 100, 900, INK), lineHeight: 1, transform: `scale(${hit("mistakes")})` }}>5 mistakes</div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 26, marginTop: 10, transform: `translate(${px(14 * Math.sin(t * 85) * slam)}, ${px(10 * Math.sin(t * 70) * slam)}) rotate(${(-2 + 4 * ez(t, k, k + 0.4, EXPO) * (1 - ez(t, at("Save") - 0.2, at("Save") + 0.2))).toFixed(2)}deg)` }}>
          <span style={{ ...wide(110, 100, 880, INK), lineHeight: 1 }}>that</span>
          <Slab size={176} red style={{ transform: `scale(${(1 + 0.16 * pulse(t, k, 0.08)).toFixed(4)})` }}>kill</Slab>
        </div>
        <div style={{ ...wide(112, 100, 890, INK), lineHeight: 1, marginTop: 34, transform: `scale(${hit("Roblox")})` }}>your Roblox game</div>
      </div>
      {save > 0.01 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1196, display: "flex", justifyContent: "center", transform: `rotate(-2deg) scale(${save.toFixed(4)})` }}>
          <Slab size={104}>
            <svg width={62} height={82} viewBox="0 0 100 130"><defs><clipPath id="kv"><rect x={0} y={130 - 130 * fill} width={100} height={130} /></clipPath></defs><path d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill="none" stroke={INK} strokeWidth={14} strokeLinejoin="round" /><path clipPath="url(#kv)" d="M16 7h68a8 8 0 0 1 8 8v106L50 94 8 121V15a8 8 0 0 1 8-8z" fill={INK} /></svg>
            Save this
          </Slab>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ five hearts */

const HEART = "M50 91 10 52C-4 37 3 11 25 9c11-1 20 5 25 14C55 14 64 8 75 9c22 2 29 28 15 43z";
const HX = (i: number) => 540 + (i - 2) * 134;
const HY = 196;

function Hearts({ t }: { t: number }) {
  if (t < COUNT || t > VOTE + 0.4) return null;
  const off = ez(t, VOTE - 0.12, VOTE + 0.3, EXPO);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translateY(${px(-340 * off)})` }}>
      {HIT.map((h, i) => {
        const inn = sp(t, COUNT + 0.1 + i * 0.09, { damping: 12, stiffness: 220 });
        const dead = ez(t, h, h + 0.12);
        const back = sp(t, at("all") - 0.02 + i * 0.1, { damping: 11, stiffness: 240 });
        const alive = t < h || back > 0.4;
        const shake = 10 * Math.sin(t * 75) * (t > h ? Math.exp(-(t - h) * 7) : 0);
        const active = i === M.filter((m) => t > m).length - 1 && t < FIX;
        const beat = active && alive ? 0.07 * Math.max(0, Math.sin(t * 13)) : 0;
        const v = Math.max(0, t - h);
        return (
          <div key={i} style={{ position: "absolute", left: HX(i) - 56, top: HY - 56, width: 112, height: 112, transform: `translateX(${px(shake)}) scale(${(inn * (1 + beat + 0.35 * pulse(t, h, 0.07)) * (alive ? 1 : 0.84)).toFixed(4)})` }}>
            <svg width={112} height={124} viewBox="0 -2 100 112" style={{ overflow: "visible" }}>
              <path d={HEART} transform="translate(0 9)" fill={alive ? RED_D : "#b9c0ca"} />
              <path d={HEART} fill={alive ? RED : "#dde2e9"} />
              {alive ? <path d="M20 26c3-6 8-8 13-7" fill="none" stroke="#fff" strokeOpacity={0.8} strokeWidth={7} strokeLinecap="round" /> : <path d="M52 22 42 40l15 10-11 20" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={dead} />}
            </svg>
            {v > 0 && v < 0.7 && [0, 1, 2, 3, 4, 5].map((k) => {
              const a = (k / 6) * Math.PI * 2 + 0.4;
              return <div key={k} style={{ position: "absolute", left: 46, top: 46, width: 22, height: 22, borderRadius: 6, background: RED, opacity: 1 - v / 0.7, transform: `translate(${px(Math.cos(a) * 190 * v * 1.6)}, ${px(Math.sin(a) * 150 * v * 1.6 + 420 * v * v)}) rotate(${(v * 500).toFixed(0)}deg)` }} />;
            })}
          </div>
        );
      })}
    </div>
  );
}

/** red number brick: spins in, then flies into its heart */
function RedBrick({ t, a, n }: { t: number; a: number; n: number }) {
  const b = a + 0.62;
  if (t < a || t > b + 0.4) return null;
  const p = sp(t, a, { damping: 12, stiffness: 150 });
  const q = ez(t, b, b + 0.36, EXPO);
  const x = lerp(540, HX(n - 1), q);
  const y = lerp(lerp(1050, 720, p), HY, q) - Math.sin(q * Math.PI) * 60;
  return (
    <div style={{ position: "absolute", left: x - 220, top: y - 220, width: 440, height: 440, transform: `scale(${(p * lerp(1, 0.12, q)).toFixed(4)}) rotate(${((1 - p) * -70 - 6 + q * 6).toFixed(2)}deg)`, opacity: 1 - ez(t, b + 0.3, b + 0.38) }}>
      {[0, 1].map((i) => <div key={i} style={{ position: "absolute", left: 78 + i * 170, top: -34, width: 114, height: 68, borderRadius: 24, background: "#e2372c", boxShadow: "inset 0 9px 0 rgba(255,255,255,0.35)" }} />)}
      <div style={{ position: "absolute", inset: 0, borderRadius: 84, background: `linear-gradient(#ff6a5e, ${RED})`, boxShadow: `inset 0 10px 0 rgba(255,255,255,0.4), 0 36px 0 ${RED_D}, 0 86px 86px rgba(160,30,20,0.28)`, display: "flex", alignItems: "center", justifyContent: "center", ...wide(350, 112, 900, "#fff"), letterSpacing: 0 }}>{n}</div>
    </div>
  );
}

/* ------------------------------------------------------------ mistake -> fix, one line to remember */

const LINES: { bad: string; at: number; good: string; note?: string }[] = [
  { bad: "No goal", at: at("no") - 0.05, good: "One giant arrow" },
  { bad: "Shop in my face", at: at("shop") - 0.05, good: "Play first, shop later" },
  { bad: "Lag", at: at("Lag") - 0.05, good: "Anchor what never moves" },
  { bad: "Only tested on PC", at: at("only") - 0.05, good: "Use Device Simulator", note: "File > Beta Features in Studio" },
  { bad: "Nothing saved", at: at("Nothing") - 0.05, good: "Save on leave + on a timer" },
];

function Line({ t }: { t: number }) {
  const i = M.filter((m) => t > m).length - 1;
  if (i < 0 || t > FIX + 0.3) return null;
  const l = LINES[i];
  const end = (M[i + 1] ?? FIX) - 0.05;
  const o = ez(t, end - 0.12, end + 0.02);
  const p = sp(t, l.at, { damping: 15, stiffness: 240 });
  const g = ez(t, SOLVED[i], SOLVED[i] + 0.26, EXPO);
  const good = g > 0.5;
  const flip = Math.abs(1 - 2 * g);
  const size = good ? (l.good.length > 21 ? 72 : 82) : 96;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 286, textAlign: "center", opacity: 1 - o }}>
      <div style={{ display: "inline-block", transform: `scale(${(p * (1 + 0.08 * pulse(t, SOLVED[i] + 0.2, 0.09))).toFixed(4)}, ${(p * Math.max(0.03, flip)).toFixed(4)}) rotate(-1.5deg)` }}>
        <Slab size={size} red={!good}>
          <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24"><path d={good ? "M4 13l5.5 5.5L20.5 6" : "M5 5l14 14M19 5 5 19"} fill="none" stroke={good ? INK : "#fff"} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg>
          {good ? l.good : l.bad}
        </Slab>
      </div>
      {l.note && good && <div style={{ marginTop: 24, fontFamily: UI, fontWeight: 700, fontSize: 38, letterSpacing: "-0.03em", color: INK, opacity: ez(t, SOLVED[i] + 0.25, SOLVED[i] + 0.45) }}>{l.note}</div>}
    </div>
  );
}

/* ------------------------------------------------------------ second voice */

function Bubble({ t, words, a, b, x, y, w, right }: { t: number; words: [string, number][]; a: number; b: number; x: number; y: number; w: number; right?: boolean }) {
  if (t < a || t > b + 0.2) return null;
  const p = sp(t, a, { damping: 15, stiffness: 240 }) * (1 - ez(t, b, b + 0.18));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `scale(${p.toFixed(4)}) rotate(1.5deg)`, transformOrigin: right ? "88% 115%" : "12% 115%", background: INK, borderRadius: 42, padding: "26px 36px 32px", boxShadow: "0 18px 40px rgba(20,20,40,0.28)", boxSizing: "border-box", ...wide(74, 98, 860, "#fff"), lineHeight: 1.06, whiteSpace: "normal" }}>
      <svg width={90} height={70} viewBox="0 0 90 70" style={{ position: "absolute", ...(right ? { right: 46, transform: "scaleX(-1)" } : { left: 46 }), bottom: -56 }}><path d="M0 0h80C62 14 34 40 6 66 14 42 12 20 0 0z" fill={INK} /></svg>
      {words.map(([q, s], i) => <span key={i} style={{ color: t > s - 0.04 ? "#fff" : "#5b616b" }}>{q} </span>)}
    </div>
  );
}

/* ------------------------------------------------------------ vote */

function Vote({ t }: { t: number }) {
  const a = VOTE + 0.12;
  if (t < a) return null;
  const off = ez(t, LOOP - 0.05, LOOP + 0.25, EXPO);
  const p = sp(t, a, { damping: 17, stiffness: 200 });
  const z = sp(t, at("Zero") - 0.1, { damping: 15, stiffness: 230 });
  return (
    <AbsoluteFill style={{ transform: `translateY(${px(-1500 * off)})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", transform: `scale(${p.toFixed(4)})`, lineHeight: 1 }}>
        <div style={{ ...wide(136, 100, 900, INK), lineHeight: 1 }}>How many</div>
        <div style={{ ...wide(136, 100, 900, INK), lineHeight: 1.06 }}>did you make?</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1150, textAlign: "center" }}>
        <Slab size={88} style={{ transform: `scale(${z.toFixed(4)}) rotate(-2deg)` }}>Comment 0 to 5</Slab>
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------ sound */

function Sound() {
  const rep = (n: number, a: number, d: number, file: string, volume: number) => Array.from({ length: n }, (_, i) => ({ at: a + i * d, file, volume }));
  const fx = [
    ...[at("kill"), ...M, ...HIT, at("jumps") + 0.5, at("jumps") + 0.72, at("arrow") + 0.1, at("anchor") + 0.28, at("save", 2) + 0.24].map((a) => ({ at: a - 0.02, file: "impact", volume: 0.42 })),
    ...[at("Save") - 0.12, COUNT, ...M, ...SOLVED, FIX, VOTE, LOOP, at("gone") - 0.2, at("coming")].map((a) => ({ at: a - 0.06, file: "whoosh", volume: 0.42 })),
    { at: at("kill") + 0.05, file: "whoosh-long", volume: 0.6 },
    ...rep(12, at("kill") + 0.45, 0.06, "tick", 0.35),
    ...rep(5, COUNT + 0.1, 0.09, "tick", 0.5),
    ...rep(7, at("they") - 0.3, 0.14, "tick", 0.35),
    ...rep(3, at("play") + 0.24, 0.24, "coin", 0.5),
    ...rep(10, at("Lag") + 0.1, 0.2, "key-2", 0.4),
    ...rep(10, at("anchor") + 0.34, 0.035, "click", 0.35),
    ...rep(9, at("save", 2) + 1.02, 0.2, "coin", 0.3),
    ...rep(5, at("all"), 0.1, "coin", 0.4),
    ...rep(6, at("Zero"), 0.1, "tick", 0.55),
    { at: at("move") + 0.08, file: "click", volume: 0.8 },
  ];
  return (
    <>
      <Audio src={staticFile("sfx/kill-beat.wav")} volume={0.26} />
      <Sequence from={Math.round(VO * 60)} layout="none"><Audio src={staticFile("voiceover/kill-game.mp3")} volume={1} /></Sequence>
      {fx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(s.at * 60))} durationInFrames={90} layout="none"><Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} /></Sequence>
      ))}
    </>
  );
}

/* ------------------------------------------------------------ main */

export function KillGame({ sound = true }: { sound?: boolean }) {
  const t = useCurrentFrame() / 60;
  let cam = 1;
  for (const c of [at("kill"), ...HIT]) cam += 0.022 * pulse(t, c, 0.09);
  const back = ez(t, LOOP, LOOP + 0.42, Easing.bezier(0.22, 1, 0.36, 1));
  const cap = (540 - stand(t).cx) * 0.2;
  const away = 1500 * ez(t, LOOP - 0.05, LOOP + 0.3, EXPO);
  const voice2 = [[at("what") - 0.7, at("And", 2) - 0.08], [at("where") - 0.65, at("He") - 0.08]] as [number, number][];
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <WavyGrid t={t} />
      <AbsoluteFill style={{ transform: `scale(${cam.toFixed(4)})` }}>
        <AbsoluteFill style={{ transform: `translateY(${px(-away)})` }}>
          <Islands t={t} />
          <Label x={36} y={1118}>Illustration</Label>
        </AbsoluteFill>
        <Title t={t} />
        <Hearts t={t} />
        <Line t={t} />
        <Bubble t={t} a={voice2[0][0]} b={voice2[0][1]} x={440} y={420} w={590} words={[["Uhh...", voice2[0][0] + 0.05], ["what", at("what")], ["do", at("do")], ["I", at("I")], ["even", at("even")], ["do", at("do", 2)], ["here?", at("here")]]} />
        <Bubble t={t} right a={voice2[1][0]} b={voice2[1][1]} x={40} y={440} w={500} words={[["Bro!", voice2[1][0] + 0.05], ["Where", at("where")], ["are", at("are")], ["my", at("my", 3)], ["coins?!", at("coins")]]} />
        <Pieces t={t} at={at("stay")} x={540} y={620} n={30} colors={[LIME, "#ffc21f", RED, "#3d8bff"]} />
        <Vote t={t} />
        {t > LOOP && (
          <AbsoluteFill style={{ transform: `translateY(${px((1 - back) * 1500)})` }}>
            <Island t={0} site="hook" y={HOOK_Y} />
            <Label x={36} y={1118}>Illustration</Label>
            <Title t={0} />
          </AbsoluteFill>
        )}
        <Mascot t={t} />
        {M.map((a, i) => <RedBrick key={i} t={t} a={a} n={i + 1} />)}
        <div style={{ position: "absolute", left: cap, top: 0, width: 1080 }}>
          <Captions t={t} y={1190} size={84} hide={[[0, COUNT - 0.02], ...voice2, [VOTE - 0.05, 99]]} />
        </div>
      </AbsoluteFill>
      {sound && <Sound />}
    </AbsoluteFill>
  );
}
