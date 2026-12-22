import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Burst, FPS, INK, LIME, Ring, lerp, sp, type } from "../short/kit";
import { Captions, Guide, Mascot } from "./Guide";
import WS from "./words-short.json";

/**
 * 30 s version with its own voice take. The guide's scenes are reused, time-warped onto the new
 * voice: each segment maps new-voice time to guide time through word anchors.
 */
type Seg = { a: number; b: number; k: [number, number][] };
const nrm = (x: string) => x.toLowerCase().replace(/[^a-z0-9']/g, "");
/** start (or end) time of the nth occurrence of a word in the short's own voice take */
const ws = (word: string, nth = 1, end = false) => {
  let c = 0;
  for (const x of WS) if (nrm(x.w) === nrm(word) && ++c === nth) return end ? x.e : x.s;
  throw new Error(`word not found: ${word} #${nth}`);
};
const S1 = ws("Step", 1) - 0.1, S2 = ws("Step", 3) - 0.1, S3 = ws("Step", 4) - 0.1, S4 = ws("Lava", 2) - 0.05;
const END = ws("bug", 1, true) + 0.5;
const SEGS: Seg[] = [
  { a: 0, b: S1, k: [[0, 0], [ws("build"), 0.41], [ws("Roblox"), 0.88], [ws("game"), 1.3], [ws("AI"), 1.89], [ws("Like"), 2.6], [S1, 2.9]] },
  { a: S1, b: S2, k: [[S1, 14.95], [ws("click"), 15.5], [ws("Assistant"), 15.8], [ws("turn"), 18.86], [ws("Enable"), 19.29], [ws("server"), 20.43], [ws("Step", 2), 21.5], [ws("switch"), 21.99], [ws("Claude"), 23.13], [ws("Green"), 25.26], [ws("You're"), 25.96], [S2, 26.7]] },
  // step three: the Risebrick MCP, with the waitlist right there
  { a: S2, b: S3, k: [[S2, 36.9], [ws("Risebrick"), 37.39], [ws("Claude", 2), 39.07], [ws("not"), 41.05], [ws("comment"), 41.95], [ws("tool"), 42.4], [ws("waitlist"), 43.18], [S3, 43.95]] },
  { a: S3, b: S4, k: [[S3, 26.95], [ws("say"), 27.55], [ws("want"), 28.8], [ws("A", 2), 29.19], [ws("spinning"), 31.31], [ws("checkpoints"), 32.11], [ws("writes"), 33.71], [ws("builds"), 34.73], [ws("game", 2), 36.12], [S4, 36.45]] },
  { a: S4, b: END, k: [[S4, 48.3], [ws("Tell"), 50.92], [ws("fixes"), 52.61], [END - 0.5, 53.5]] },
];
export const SHORT_DURATION = Math.round(END * FPS);
const X = 0.14; // cross-zoom overlap in seconds

const warp = (k: [number, number][], t: number) => {
  if (t <= k[0][0]) return k[0][1] + (t - k[0][0]);
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (t - k[i - 1][0]) / Math.max(1e-6, k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1] + (t - k[k.length - 1][0]);
};

/** one segment: zooms in from behind on entry and pushes through the lens on exit */
function Part({ seg, first, last }: { seg: Seg; first: boolean; last: boolean }) {
  const t = (first ? seg.a : seg.a - X) + useCurrentFrame() / FPS;
  const inK = first ? 1 : Math.min(1, (t - (seg.a - X)) / (2 * X));
  const outK = last ? 0 : Math.max(0, (t - (seg.b - X)) / (2 * X));
  const ease = (x: number) => x * x * (3 - 2 * x);
  const s = (first ? lerp(1.3, 1, sp(t, 0, { damping: 14, stiffness: 160 })) : lerp(0.86, 1, ease(inK))) * lerp(1, 1.35, ease(outK) ** 2);
  return (
    <AbsoluteFill style={{ opacity: Math.min(ease(inK) * 1.4, 1 - ease(outK) ** 3), transform: `scale(${s})` }}>
      <Guide bare hideProgress tAt={warp(seg.k, t)} />
    </AbsoluteFill>
  );
}

function Join({ t }: { t: number }) {
  if (t > 2.2) return null;
  const toast = sp(t, 0.05, { damping: 14, stiffness: 200 });
  const gone = Math.min(1, Math.max(0, (t - 1.8) / 0.3));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 80 }}>
      <Ring t={t} at={0.32} x={540} y={1840} color={LIME} size={700} />
      <Burst t={t} at={0.32} x={540} y={1800} n={22} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 90, display: "flex", justifyContent: "center", opacity: 1 - gone, transform: `translate3d(0, ${(1 - toast) * -160}px, 0)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, background: "rgba(16,18,24,0.88)", borderRadius: 16, padding: "16px 30px", boxShadow: "0 18px 40px rgba(0,0,0,0.25)" }}>
          <div style={{ width: 22, height: 22, borderRadius: 4, background: LIME }} />
          <span style={{ ...type(40, "#fff"), letterSpacing: "-0.02em" }}>Builder joined the game</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}

const TL = ws("Like") + 0.02, TS = ws("save") + 0.02; // taps on "Like" and "save"
function LikeSave({ t }: { t: number }) {
  const a = 2.45;
  if (t < a || t > 4.3) return null;
  const inK = sp(t, a, { damping: 11, stiffness: 260 });
  const out = Math.min(1, Math.max(0, (t - 4.0) / 0.25));
  const btn = (x: number, tap: number, icon: React.ReactNode) => {
    const k = t > tap ? sp(t, tap, { damping: 7, stiffness: 340 }) : 0;
    const sc = t > tap - 0.05 && t < tap + 0.04 ? 0.8 : lerp(1.3, 1, Math.min(1, k));
    return <div style={{ position: "absolute", left: x - 110, top: 1010, width: 220, height: 220, borderRadius: 110, background: "#fff", boxShadow: "0 30px 60px rgba(15,20,40,0.3), inset 0 -10px 0 #e0e3e8", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${sc * inK})` }}>{icon}</div>;
  };
  const heart = <svg width={120} height={110} viewBox="0 0 24 22"><path d="M12 21 C5 15.5 1.5 12 1.5 7.5 A5 5 0 0 1 12 5 A5 5 0 0 1 22.5 7.5 C22.5 12 19 15.5 12 21 Z" fill={t > TL ? "#ff2d55" : "#fff"} stroke={t > TL ? "#ff2d55" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  const mark = <svg width={96} height={116} viewBox="0 0 20 24"><path d="M2 2 H18 V22 L10 16.5 L2 22 Z" fill={t > TS ? "#ffcf3f" : "#fff"} stroke={t > TS ? "#e0a800" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, zIndex: 90 }}>
      <AbsoluteFill style={{ background: "rgba(10,12,18,0.45)", opacity: Math.min(1, inK) }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", transform: `scale(${inK})` }}>
        <span style={{ ...type(120, INK), background: LIME, padding: "4px 34px 10px", borderRadius: 22, boxShadow: "inset 0 -12px 0 #5fae1f", letterSpacing: "-0.04em" }}>LIKE + SAVE</span>
      </div>
      {btn(390, TL, heart)}
      {btn(690, TS, mark)}
      <Ring t={t} at={TL} x={390} y={1120} color="#ff2d55" size={360} />
      <Ring t={t} at={TS} x={690} y={1120} color="#ffcf3f" size={360} />
      <Burst t={t} at={TL} x={390} y={1120} n={18} />
      <Burst t={t} at={TS} x={690} y={1120} n={18} />
    </AbsoluteFill>
  );
}

const sfx = (at: number, file: string, volume: number) => ({ at, file, volume });
const FX = [
  sfx(0.3, "impact", 0.5), sfx(TL, "click", 0.8), sfx(TS, "click", 0.8),
  ...SEGS.slice(1).map((s) => sfx(s.a - 0.12, "whoosh", 0.4)),
  ...Array.from({ length: 36 }, (_, i) => sfx(ws("A", 2) + i * 0.085, `key-${(i % 4) + 1}`, 0.2)),
  ...Array.from({ length: 12 }, (_, i) => sfx(ws("builds") + 0.1 + i * 0.1, "tick", 0.22)),
  sfx(ws("Green"), "impact", 0.35), sfx(ws("fixes"), "impact", 0.3),
];

export function GuideShort() {
  const t = useCurrentFrame() / FPS;
  const corner = t >= S1 - 0.1;
  return (
    <AbsoluteFill style={{ background: "#fff", overflow: "hidden" }}>
      {SEGS.map((seg, i) => {
        const from = i === 0 ? 0 : seg.a - X;
        const to = i === SEGS.length - 1 ? seg.b : seg.b + X;
        return (
          <Sequence key={i} from={Math.round(from * FPS)} durationInFrames={Math.round((to - from) * FPS)}>
            <Part seg={seg} first={i === 0} last={i === SEGS.length - 1} />
          </Sequence>
        );
      })}
      <Mascot t={t} join layout={[[0, "hero"], [S1 - 0.1, "corner"]]} dir="short60" max={SHORT_DURATION} />
      <Captions t={t} mascotCorner={corner} words={WS} start={S1 - 0.05} />
      <Join t={t} />
      <LikeSave t={t} />
      <Audio src={staticFile("voiceover/guide-short.mp3")} />
      <Audio src={staticFile("sfx/short-beat.wav")} volume={0.12} loop />
      {FX.map((s, k) => (
        <Sequence key={k} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={FPS * 2} layout="none">
          <Audio src={staticFile(`sfx/${s.file}.wav`)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
