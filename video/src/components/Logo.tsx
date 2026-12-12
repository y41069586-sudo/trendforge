import { C, FONT } from "../theme";

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none">
      <defs>
        <linearGradient id="tf-mark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor={C.accent} />
          <stop offset="1" stopColor={C.accent2} />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="rgba(166,255,77,0.06)" stroke="url(#tf-mark)" strokeOpacity="0.55" />
      <path d="M7.5 21.5 12.5 16.5 16.5 19.5 22 13.5" stroke="url(#tf-mark)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 7.2c.5 2.9 1.2 3.6 4.1 4.1-2.9.5-3.6 1.2-4.1 4.1-.5-2.9-1.2-3.6-4.1-4.1 2.9-.5 3.6-1.2 4.1-4.1Z" fill={C.accent} />
    </svg>
  );
}

export function Wordmark({ size = 18 }: { size?: number }) {
  return <span style={{ fontFamily: FONT, fontSize: size, fontWeight: 600, letterSpacing: "-0.03em", color: C.fg }}>trendforge</span>;
}
