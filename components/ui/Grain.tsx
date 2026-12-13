/**
 * Film grain as an inline SVG pattern. A CSS background image of this size
 * would count as the page's largest image for LCP; an inline SVG does not,
 * and the turbulence is rendered only once per 160 px tile.
 */
export function Grain({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg aria-hidden className={`grain pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <filter id={`${id}-n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0" />
        </filter>
        <pattern id={`${id}-p`} width="160" height="160" patternUnits="userSpaceOnUse">
          <rect width="160" height="160" filter={`url(#${id}-n)`} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}-p)`} />
    </svg>
  );
}
