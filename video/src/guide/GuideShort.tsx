import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Burst, FPS, INK, LIME, Ring, lerp, sp, type } from "../short/kit";
import { Guide } from "./Guide";

/** 30 s cut of the guide: conflict first, then like + save, then the fastest path to a working game */
const SEG: [number, number][] = [
  [0, 2.06], // How to build a Roblox game with AI. (over the finished build, see Hook)
  [2.1, 2.88], // Save this.
  [14.75, 16.42], // In Studio, open Assistant,
  [18.8, 20.75], // turn on Enable Studio as MCP server.
  [25.2, 26.7], // Green dot. You're connected.
  [27.5, 36.45], // say exactly what you want ... right in your game.
  [48.78, 53.6], // Wait, the lava ... fixes the script.
  [58.25, 59.4], // That's your first game.
  [37.35, 43.95], // Risebrick ... Comment tool for the waitlist.
];
const STARTS = SEG.reduce<number[]>((a, [s, e], i) => [...a, a[i] + (e - s)], [0]);
export const SHORT_DURATION = Math.round(STARTS[SEG.length] * FPS);
const T_SAVE = STARTS[1];
const HOOK_SRC = 56.2; // finished, colored tower (step six)

/** first 2 s: payoff first. The finished build lands while the title slams in word by word */
function Hook() {
  const t = useCurrentFrame() / FPS;
  const words: [string, number, boolean][] = [["How", 0, false], ["to", 0.24, false], ["build", 0.41, false], ["Roblox", 0.88, true], ["games", 1.3, true], ["with", 1.59, false], ["AI", 1.89, true]];
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1.32 + t * 0.06}) translateY(60px)`, transformOrigin: "50% 40%" }}><Sequence from={-Math.round(HOOK_SRC * FPS)}><Guide bare hideProgress /></Sequence></AbsoluteFill>
      <Audio src={staticFile("voiceover/guide.mp3")} endAt={Math.round(2.06 * FPS)} />
      <AbsoluteFill style={{ background: "linear-gradient(rgba(255,255,255,0) 52%, rgba(255,255,255,0.96) 70%)" }} />
      <div style={{ position: "absolute", left: 40, right: 40, top: 1330, display: "grid", justifyItems: "center", rowGap: 6 }}>
        {[[0, 3], [3, 5], [5, 7]].map(([i0, i1]) => <div key={i0} style={{ display: "flex", gap: 28 }}>{words.slice(i0, i1).map(([w, a, key]) => {
          const p = t < a - 0.04 ? 0 : sp(t, a - 0.04, { damping: 10, stiffness: 380 });
          return <span key={w} style={{ ...type(key ? 124 : 108, INK), letterSpacing: "-0.05em", display: "inline-block", background: key ? LIME : undefined, padding: key ? "0 22px 8px" : undefined, borderRadius: 20, boxShadow: key ? "inset 0 -12px 0 #5fae1f" : undefined, transform: `scale(${lerp(1.4, 1, Math.min(1, p))}) rotate(${key ? -3 : 0}deg)`, opacity: Math.min(1, p * 4) }}>{w}</span>;
        })}</div>)}
      </div>
    </AbsoluteFill>
  );
}

function Cut({ first, children }: { first: boolean; children: React.ReactNode }) {
  const lf = useCurrentFrame();
  const s = first ? lerp(1.35, 1, sp(lf / FPS, 0, { damping: 14, stiffness: 160 })) : 1 + 0.07 * Math.exp(-lf / 5);
  const flash = first ? 0 : 0.55 * Math.exp(-lf / 3);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
}

function LikeSave({ t }: { t: number }) {
  const a = T_SAVE - 0.1;
  if (t < a || t > a + 1.5) return null;
  const inK = sp(t, a, { damping: 11, stiffness: 260 });
  const out = Math.min(1, Math.max(0, (t - a - 1.25) / 0.25));
  const btn = (x: number, tap: number, on: boolean, icon: React.ReactNode) => {
    const k = t > tap ? sp(t, tap, { damping: 7, stiffness: 340 }) : 0;
    const sc = t > tap - 0.05 && t < tap + 0.04 ? 0.8 : lerp(1.3, 1, Math.min(1, k));
    return (
      <div style={{ position: "absolute", left: x - 110, top: 1010, width: 220, height: 220, borderRadius: 110, background: on ? "#fff" : "#f2f3f5", boxShadow: "0 30px 60px rgba(15,20,40,0.3), inset 0 -10px 0 #e0e3e8", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${sc * inK})` }}>{icon}</div>
    );
  };
  const tl = a + 0.25, ts = a + 0.6;
  const heart = <svg width={120} height={110} viewBox="0 0 24 22"><path d="M12 21 C5 15.5 1.5 12 1.5 7.5 A5 5 0 0 1 12 5 A5 5 0 0 1 22.5 7.5 C22.5 12 19 15.5 12 21 Z" fill={t > tl ? "#ff2d55" : "#fff"} stroke={t > tl ? "#ff2d55" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  const mark = <svg width={96} height={116} viewBox="0 0 20 24"><path d="M2 2 H18 V22 L10 16.5 L2 22 Z" fill={t > ts ? "#ffcf3f" : "#fff"} stroke={t > ts ? "#e0a800" : INK} strokeWidth="1.8" strokeLinejoin="round" /></svg>;
  return (
    <AbsoluteFill style={{ opacity: 1 - out, zIndex: 90 }}>
      <AbsoluteFill style={{ background: "rgba(10,12,18,0.45)", opacity: Math.min(1, inK) }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 820, textAlign: "center", transform: `scale(${inK})` }}>
        <span style={{ ...type(120, INK), background: LIME, padding: "4px 34px 10px", borderRadius: 22, boxShadow: "inset 0 -12px 0 #5fae1f", letterSpacing: "-0.04em" }}>LIKE + SAVE</span>
      </div>
      {btn(390, tl, t > tl, heart)}
      {btn(690, ts, t > ts, mark)}
      <Ring t={t} at={tl} x={390} y={1120} color="#ff2d55" size={360} />
      <Ring t={t} at={ts} x={690} y={1120} color="#ffcf3f" size={360} />
      <Burst t={t} at={tl} x={390} y={1120} n={18} />
      <Burst t={t} at={ts} x={690} y={1120} n={18} />
    </AbsoluteFill>
  );
}

export function GuideShort() {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      {SEG.map(([s, e], i) => (
        <Sequence key={i} from={Math.round(STARTS[i] * FPS)} durationInFrames={Math.round((e - s) * FPS)}>
          <Cut first={i === 0}>
            {i === 0 ? <Hook /> : (
              <Sequence from={-Math.round(s * FPS)}>
                <Guide hideProgress />
              </Sequence>
            )}
          </Cut>
        </Sequence>
      ))}
      <LikeSave t={t} />
      {[T_SAVE + 0.15, T_SAVE + 0.5].map((a, i) => (
        <Sequence key={i} from={Math.round(a * FPS)} durationInFrames={60}><Audio src={staticFile("sfx/click.wav")} volume={0.8} /></Sequence>
      ))}
      {STARTS.slice(1, -1).map((a, i) => (
        <Sequence key={"w" + i} from={Math.max(0, Math.round((a - 0.08) * FPS))} durationInFrames={60}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.3} /></Sequence>
      ))}
      <Audio src={staticFile("sfx/short-beat.wav")} volume={0.12} loop />
    </AbsoluteFill>
  );
}
