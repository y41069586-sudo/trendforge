import { C, FONT } from "../theme";

/**
 * Risebrick mark (same as the website, components/ui/Logo.tsx): one 1×3 brick
 * whose studs rise like chart bars. Drawn in a square box of `size`.
 */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="4 6 92 92" width={size} height={size} fill="none">
      <defs>
        <linearGradient id="rb-mark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B8FF6A" />
          <stop offset="1" stopColor="#8FE438" />
        </linearGradient>
      </defs>
      {[
        [16, 50, 10],
        [42, 36, 24],
        [68, 18, 42],
      ].map(([x, y, h]) => (
        <g key={x}>
          <rect x={x} y={y} width="16" height={h + 4} rx="3.5" fill="url(#rb-mark)" />
          <rect x={x + 2} y={y + 1.6} width="12" height="1.8" rx=".9" fill="#fff" opacity=".45" />
        </g>
      ))}
      <rect x="8" y="64" width="84" height="26" rx="7" fill="#3F8A12" />
      <rect x="8" y="58" width="84" height="26" rx="7" fill="url(#rb-mark)" />
      <rect x="11" y="60" width="78" height="2.2" rx="1.1" fill="#fff" opacity=".45" />
    </svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return <span style={{ fontFamily: FONT, fontSize: size, fontWeight: 600, letterSpacing: "-0.03em", color: C.fg }}>risebrick</span>;
}
