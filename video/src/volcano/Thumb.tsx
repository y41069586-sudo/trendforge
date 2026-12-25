import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { film } from "./actors";
import { Island } from "./Island";
import { BG, CH, CW, ClaudeIcon, EDGE, Grid, INK, LIME, LIME_INK, StudioIcon, type } from "./kit";

/* Two YouTube thumbnails (frame 0 and 1), see README. The bottom right corner stays free for the video length. */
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

export function VolcanoThumb() {
  const v = useCurrentFrame();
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
