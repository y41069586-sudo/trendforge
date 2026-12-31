import { ARROW, MARK, SIDE, STEM } from "@/components/ui/mark";

/**
 * The mark as the big thing of the hero: built brick by brick from the ground,
 * the arrow comes last and keeps rising. CSS only (transform, opacity).
 */
export function HeroMark({ className }: { className?: string }) {
  const at = (x: number, y: number, w: number, h: number) => ({
    left: `${((x - MARK.x) / MARK.w) * 100}%`,
    top: `${((y - MARK.y) / MARK.h) * 100}%`,
    width: `${(w / MARK.w) * 100}%`,
    height: `${(h / MARK.h) * 100}%`,
  });
  const rows = [...STEM.map((b) => ({ ...b, side: false })), ...SIDE.map((b) => ({ ...b, side: true }))].sort((a, b) => b.y - a.y || a.x - b.x);
  return (
    <div aria-hidden className={`hero-mark ${className ?? ""}`}>
      {rows.map((b, i) => (
        <div key={i} className="hero-mark__brick" data-side={b.side || undefined} style={{ ...at(b.x + 0.6, b.y, b.w - 1.2, 22.4), "--d": `${0.25 + i * 0.085}s`, "--up": `${(92 - b.y) / 23}` } as React.CSSProperties}>
          {b.studs.map((x) => (
            <i key={x} style={{ left: `${((x + 4 - b.x) / b.w) * 100}%`, width: `${(12 / b.w) * 100}%` }} />
          ))}
          <b />
        </div>
      ))}
      <div className="hero-mark__arrow" style={{ ...at(-20, -72, 80, 55), "--d": "1.35s" } as React.CSSProperties}>
        <svg viewBox="-20 -72 80 55" className="size-full overflow-visible">
          <defs>
            <linearGradient id="hm-lime" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#C6FF80" />
              <stop offset="1" stopColor="#8FE438" />
            </linearGradient>
          </defs>
          <path d={ARROW} transform="translate(0 3.2)" fill="#3F8A12" stroke="#3F8A12" strokeWidth="6" strokeLinejoin="round" />
          <path d={ARROW} fill="url(#hm-lime)" stroke="url(#hm-lime)" strokeWidth="6" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
