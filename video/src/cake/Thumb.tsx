/** Thumbnails for the cake video, frame 0 to 2 = three pictures. Few words, one object each, bottom right stays free for the YouTube time. */
import { useCurrentFrame } from "remotion";
import { loadFonts } from "../fonts";
import { Bg, ClaudeIcon, HOT, INK, LIME, SANS, SERIF, StudioIcon, Toy } from "./kit";

loadFonts();
const W: React.CSSProperties = { position: "absolute", inset: 0 };
const Word = ({ x, y, s, c = INK, children, it, w, r = 0 }: { x: number; y: number; s: number; c?: string; children: React.ReactNode; it?: boolean; w?: number; r?: number }) => <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: w ? "center" : undefined, fontFamily: it ? SERIF : SANS, fontStyle: it ? "italic" : undefined, fontWeight: it ? 400 : 750, fontSize: s, lineHeight: 0.95, letterSpacing: it ? "-0.03em" : "-0.065em", color: c, whiteSpace: "nowrap", transform: `rotate(${r}deg)` }}>{children}</div>;
const Rays = ({ x, y, c }: { x: number; y: number; c: string }) => <svg width={1920} height={1080} style={W}>{Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, b = a + Math.PI / 18; return <path key={i} d={`M${x} ${y}L${x + Math.cos(a) * 2200} ${y + Math.sin(a) * 2200}L${x + Math.cos(b) * 2200} ${y + Math.sin(b) * 2200}Z`} fill={c} />; })}</svg>;
/** cake left, castle right: normal turns into a game */
const Normal = () => (
  <Bg c="#e9e4e8">
    <div style={{ ...W, clipPath: "polygon(43% 0, 100% 0, 100% 100%, 35% 100%)", background: "#ff8fb3" }}><Rays x={1330} y={640} c="#ffa7c4" /></div>
    <div style={{ ...W, filter: "saturate(0.25) brightness(1.02)" }}><Toy t={0} n="cake" x={360} y={690} s={600} still shadow={0.3} /></div>
    <Toy t={0} n="castle" x={1330} y={600} s={1010} still shadow={0.35} />
    <Toy t={0} n="chef" x={880} y={800} s={430} still shadow={0.3} />
    <Word x={70} y={90} s={190} c="#7d737a">Normal</Word>
    <div style={{ position: "absolute", left: 1010, top: 40, padding: "18px 50px 40px", borderRadius: 50, background: LIME, transform: "rotate(-3deg)", boxShadow: "0 24px 0 -4px rgba(30,60,10,0.25)" }}><div style={{ fontFamily: SANS, fontWeight: 750, fontSize: 200, lineHeight: 1, letterSpacing: "-0.065em" }}>A game</div></div>
    <div style={{ position: "absolute", left: 610, top: 330 }}><ClaudeIcon size={230} /></div>
  </Bg>
);
const Builds = () => (
  <Bg c="#2f8cf0">
    <Rays x={1300} y={620} c="#4299f5" />
    <Toy t={0} n="land" x={1330} y={740} s={1330} still shadow={0} /><Toy t={0} n="castle" x={1570} y={440} s={700} still shadow={0} /><Toy t={0} n="tower" x={1090} y={440} s={720} still shadow={0} /><Toy t={0} n="house" x={1330} y={690} s={560} still shadow={0} />
    <Word x={80} y={250} s={250} c="#fff">Claude</Word><Word x={80} y={480} s={250} c="#fff">builds</Word><Word x={84} y={690} s={330} c="#ffe54d" it>this?</Word>
    <div style={{ position: "absolute", left: 84, top: 44 }}><ClaudeIcon size={180} /></div>
  </Bg>
);
const Free = () => (
  <Bg c="#ffd84d">
    <Rays x={1340} y={600} c="#ffe27a" />
    <Toy t={0} n="house" x={1350} y={590} s={1060} still shadow={0.35} /><Toy t={0} n="chef" x={960} y={790} s={460} still shadow={0.3} />
    <Word x={80} y={70} s={240}>Build</Word><Word x={80} y={280} s={240}>your</Word><Word x={84} y={470} s={320} c={HOT} it>own</Word>
    <div style={{ position: "absolute", left: 90, top: 816, display: "flex", alignItems: "center", gap: 34 }}><ClaudeIcon size={190} /><span style={{ fontFamily: SANS, fontWeight: 750, fontSize: 150, lineHeight: 1 }}>+</span><StudioIcon size={190} /></div>
  </Bg>
);
export const CakeThumb = () => [<Normal key={0} />, <Builds key={1} />, <Free key={2} />][useCurrentFrame()] ?? null;
