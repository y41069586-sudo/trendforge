import { IsoCube } from "@/components/blocks/iso";

/**
 * Stud cubes floating beside the headline (desktop only). Server
 * component; the float is a CSS transform loop, static with reduced motion.
 */
const CUBES = [
  { color: "#a6ff4d", size: 76, left: "5%", top: 210, dur: 7, delay: 0 },
  { color: "#3df2c9", size: 42, left: "11%", top: 470, dur: 9, delay: -3 },
  { color: "#ffd166", size: 58, right: "6%", top: 390, dur: 8, delay: -1.5 },
  { color: "#5d6b80", size: 36, right: "15%", top: 520, dur: 10, delay: -5 },
  { color: "#a6ff4d", size: 26, left: "3%", top: 560, dur: 6.5, delay: -2 },
] as const;

export function HeroCubes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 hidden h-[640px] lg:block">
      {CUBES.map((c, i) => (
        <div
          key={i}
          className="rise-in absolute"
          style={{ left: "left" in c ? c.left : undefined, right: "right" in c ? c.right : undefined, top: c.top, "--d": `${0.5 + i * 0.08}s`, "--rise": "30px" } as React.CSSProperties}
        >
          <div className="cube-float" style={{ "--dur": `${c.dur}s`, "--delay": `${c.delay}s` } as React.CSSProperties}>
            <IsoCube color={c.color} size={c.size} className="drop-shadow-[0_18px_24px_rgb(0_0_0/0.55)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
