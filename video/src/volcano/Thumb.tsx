import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { film } from "./actors";
import { Island } from "./Island";
import { BG, CH, CW, ClaudeIcon, EDGE, Grid, INK, LIME, LIME_INK, SANS, StudioIcon, type } from "./kit";

/* YouTube thumbnails (one per frame, 0 to 3), see README. The bottom right corner stays free for the video length. */
const Big = ({ children, size, slab }: { children: React.ReactNode; size: number; slab?: boolean }) => (
  <div style={{ display: "inline-block", position: "relative", ...type(size, slab ? LIME_INK : INK), fontWeight: 900, whiteSpace: "nowrap", padding: slab ? "0.02em 0.2em 0.13em" : 0 }}>
    {slab && <div style={{ position: "absolute", inset: 0, background: LIME, borderRadius: size * 0.13, transform: "skewX(-7deg)", boxShadow: `inset 0 ${-size * 0.075}px 0 ${EDGE}, 0 ${size * 0.12}px ${size * 0.3}px rgba(60,120,20,0.28)` }} />}
    <span style={{ position: "relative" }}>{children}</span>
  </div>
);
const Guy = ({ f, x, y, h, flip }: { f: number; x: number; y: number; h: number; flip?: boolean }) => (
  <Img src={staticFile(`mascot/volcano/m_${f}.webp`)} style={{ position: "absolute", height: h, left: x, top: y, transform: flip ? "scaleX(-1)" : undefined, filter: "drop-shadow(0 0 5px #fff) drop-shadow(0 0 5px #fff) drop-shadow(0 26px 34px rgba(15,20,40,0.3))" }} />
);
const Plus = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 3v18M3 12h18" stroke={INK} strokeWidth={5.4} strokeLinecap="round" /></svg>;

/** thick game-style lettering that survives phone size on a loud background */
const Loud = ({ children, size, color = "#fff", x, y }: { children: string; size: number; color?: string; x: number; y: number }) => {
  const font: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, fontSize: size, letterSpacing: "-0.045em" };
  return (
    <svg width={CW} height={CH} style={{ position: "absolute", inset: 0 }}>
      <text x={x} y={y + size * 0.05} style={font} fill="#0b0d14" stroke="#0b0d14" strokeWidth={size * 0.17} strokeLinejoin="round">{children}</text>
      <text x={x} y={y} style={font} fill={color}>{children}</text>
    </svg>
  );
};
/** 2: free prompts, 3: empty baseplate to finished island */
function LoudThumb({ v }: { v: number }) {
  const island = (cx: number, cy: number, zoom: number) => (
    <Island t={4} w={CW} h={CH} cam={film(9, [[0, { yaw: 50, zoom, cx, cy }]])} world={{ disc: 1, erupt: 1.6 }} style={{ position: "absolute", inset: 0 }} />
  );
  const sky = "radial-gradient(ellipse 70% 80% at 62% 30%, #ffd34d 0%, #ff8a1f 34%, #e2331c 68%, #8d1420 100%)";
  if (v === 2) return (
    <>
      <div style={{ position: "absolute", inset: 0, background: sky }} />
      {island(560, 960, 1.12)}
      <Guy f={4327} x={640} y={-20} h={1760} />
      <Loud size={236} x={60} y={250} color={LIME}>FREE</Loud>
      <Loud size={236} x={694} y={250}>PROMPTS</Loud>
    </>
  );
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "#8d98a8" }}>
        <svg width={CW} height={CH}><g stroke="#a7b1bf" strokeWidth={5}>{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${-1500 + i * 190} 1080L${240 + i * 62} 420M0 ${430 + i * i * 7}H1920`} />)}</g><rect width={CW} height={424} fill="#c9d4e2" /></svg>
      </div>
      <div style={{ position: "absolute", inset: 0, clipPath: "polygon(53% 0,100% 0,100% 100%,43% 100%)", background: sky }}>{island(1450, 800, 1.1)}</div>
      <svg width={CW} height={CH} style={{ position: "absolute" }}><path d="M1017.6 0L825.6 1080" stroke="#fff" strokeWidth={22} /></svg>
      <Guy f={6799} x={-130} y={-10} h={1500} />
      <Loud size={250} x={56} y={262}>NO CODE</Loud>
    </>
  );
}

export function VolcanoThumb() {
  const v = useCurrentFrame();
  if (v > 1) return <AbsoluteFill style={{ background: BG, overflow: "hidden" }}><LoudThumb v={v} /></AbsoluteFill>;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Grid t={3} cam={{ x: 0, y: 0, s: 1, r: 0 }} />
      {v === 0 ? (
        <>
          <Guy f={6613} x={-330} y={-40} h={1330} />
          <div style={{ position: "absolute", left: 890, top: 80, display: "flex", alignItems: "center", gap: 46 }}><ClaudeIcon size={380} /><Plus size={110} /><StudioIcon size={380} /></div>
          <div style={{ position: "absolute", left: 890, top: 530 }}><Big size={250}>NO</Big></div>
          <div style={{ position: "absolute", left: 870, top: 772 }}><Big size={220} slab>CODING</Big></div>
        </>
      ) : (
        <>
          <Island t={4} w={CW} h={CH} cam={film(9, [[0, { yaw: 50, zoom: 0.98, cx: 1330, cy: 800 }]])} world={{ disc: 1 }} style={{ position: "absolute", inset: 0 }} />
          <Guy f={2769} x={-250} y={150} h={1200} />
          <div style={{ position: "absolute", left: 1430, top: 60, display: "flex", alignItems: "center", gap: 22 }}><ClaudeIcon size={170} /><Plus size={54} /><StudioIcon size={170} /></div>
          <div style={{ position: "absolute", left: 60, top: 50 }}><Big size={270} slab>6 STEPS</Big></div>
        </>
      )}
    </AbsoluteFill>
  );
}
