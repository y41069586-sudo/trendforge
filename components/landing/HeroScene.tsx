import { mulberry32 } from "@/lib/utils";
import { HeroParallax } from "./HeroParallax";
import { Grain } from "@/components/ui/Grain";

/**
 * Hero backdrop: a perspective grid floor with a skyline of rising trend bars,
 * their reflection, a trend line that ends in a glowing "Platz 1" marker,
 * a light wave running across the bars and rising embers.
 *
 * Server component, pure CSS animations (transform + opacity only),
 * deterministic data so server and client markup match.
 * Reduced motion: everything is static (see globals.css).
 */

const N = 46;

function buildBars() {
  const rnd = mulberry32(42);
  return Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    // Rising trend with a dip in the middle and some noise.
    const trend = 0.34 + 0.62 * Math.pow(t, 1.45) - 0.08 * Math.exp(-Math.pow((t - 0.58) / 0.07, 2));
    const noise = (rnd() - 0.5) * 0.13;
    return Math.max(0.08, Math.min(1, trend + noise));
  });
}

function buildEmbers() {
  const rnd = mulberry32(7);
  return Array.from({ length: 22 }, () => ({
    x: 4 + rnd() * 92,
    size: 3 + rnd() * 3.5,
    dur: 7 + rnd() * 9,
    delay: -rnd() * 16,
    drift: (rnd() - 0.5) * 60,
    rise: 260 + rnd() * 260,
  }));
}

const BARS = buildBars();
/** The trend line ends here; bars after it are a dimmed projection. */
const END = N - 5;
const EMBERS = buildEmbers();

/** Smooth path through the bar tops in a 0..1000 × 0..1000 box. */
function trendPath() {
  const pts = BARS.slice(0, END + 1).map((h, i) => [((i + 0.5) / N) * 1000, (1 - h) * 1000] as const);
  // Light smoothing (moving average) so the line reads as a trend, not noise.
  const sm = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)][1];
    const b = pts[Math.min(pts.length - 1, i + 1)][1];
    return [p[0], (a + p[1] * 2 + b) / 4] as const;
  });
  let d = `M${sm[0][0]},${sm[0][1]}`;
  for (let i = 0; i < sm.length - 1; i++) {
    const p0 = sm[i - 1] ?? sm[i];
    const p1 = sm[i];
    const p2 = sm[i + 1];
    const p3 = sm[i + 2] ?? p2;
    const k = 0.2;
    d += ` C${p1[0] + (p2[0] - p0[0]) * k},${p1[1] + (p2[1] - p0[1]) * k} ${p2[0] - (p3[0] - p1[0]) * k},${p2[1] - (p3[1] - p1[1]) * k} ${p2[0]},${p2[1]}`;
  }
  return { d, end: sm[sm.length - 1] };
}

const TREND = trendPath();

function Bars({ reflection = false }: { reflection?: boolean }) {
  return (
    <div className="hero-bars" data-reflection={reflection || undefined}>
      {BARS.map((h, i) => (
        <span key={i} className="hero-bar" data-ghost={i > END || undefined} style={{ "--h": h, "--i": i } as React.CSSProperties}>
          {!reflection && <span className="hero-bar__wave" />}
        </span>
      ))}
    </div>
  );
}

export function HeroScene() {
  return (
    <div aria-hidden className="hero-scene pointer-events-none absolute inset-x-0 top-0">
      {/* Aurora above the headline */}
      <div className="hero-aurora">
        <span className="hero-aurora__a" />
        <span className="hero-aurora__b" />
      </div>

      {/* Floor: perspective grid moving towards the viewer */}
      <div className="hero-floor">
        <div className="hero-floor__plane">
          <div className="hero-floor__grid" />
        </div>
      </div>

      <HeroParallax className="hero-skyline">
        {/* Bars + reflection */}
        <div className="hero-skyline__bars">
          <Bars />
        </div>
        <div className="hero-skyline__reflection">
          <Bars reflection />
        </div>

        {/* Trend line over the bar tops, revealed left → right (transform-only wipe) */}
        <div className="hero-trend">
          <div className="hero-trend__wipe">
            <div className="hero-trend__inner">
              <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="h-full w-full overflow-visible">
                <defs>
                  <linearGradient id="hero-trend-stroke" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0" stopColor="#a6ff4d" stopOpacity="0" />
                    <stop offset="0.25" stopColor="#a6ff4d" stopOpacity="0.28" />
                    <stop offset="0.7" stopColor="#a6ff4d" stopOpacity="0.22" />
                    <stop offset="1" stopColor="#d6ff9e" stopOpacity="1" />
                  </linearGradient>
                </defs>
                <path d={TREND.d} fill="none" stroke="url(#hero-trend-stroke)" strokeOpacity="0.5" strokeWidth="8" vectorEffect="non-scaling-stroke" className="hero-trend__glow" />
                <path d={TREND.d} fill="none" stroke="url(#hero-trend-stroke)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>

          {/* End marker */}
          <div className="hero-trend__end" style={{ left: `${TREND.end[0] / 10}%`, top: `${TREND.end[1] / 10}%` }}>
            <span className="hero-trend__ping" />
            <span className="hero-trend__dot" />
            <span className="hero-trend__label">
              <span className="hero-trend__label-k">Platz</span>
              <span className="hero-trend__label-v">1</span>
            </span>
          </div>
        </div>

        {/* Embers rising from the horizon */}
        <div className="hero-embers">
          {EMBERS.map((e, i) => (
            <span
              key={i}
              className="hero-ember"
              style={
                {
                  left: `${e.x}%`,
                  width: e.size,
                  height: e.size,
                  "--dur": `${e.dur}s`,
                  "--delay": `${e.delay}s`,
                  "--drift": `${e.drift}px`,
                  "--rise": `${-e.rise}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </HeroParallax>

      {/* Horizon line + glow */}
      <div className="hero-horizon" />

      {/* Calm zone behind the copy and vignette at the edges */}
      <div className="hero-calm" />
      <div className="hero-vignette" />
      <Grain id="grain-hero" />
    </div>
  );
}
