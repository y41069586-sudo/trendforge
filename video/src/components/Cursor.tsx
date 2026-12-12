/** macOS-like pointer as SVG with a soft shadow. Position = hotspot. */
export function Cursor({ x, y, scale = 1, opacity = 1 }: { x: number; y: number; scale?: number; opacity?: number }) {
  return (
    <svg
      width={28}
      height={34}
      viewBox="0 0 28 34"
      style={{
        position: "absolute",
        left: x - 3,
        top: y - 2,
        transform: `scale(${scale})`,
        transformOrigin: "3px 2px",
        opacity,
        filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.55)) drop-shadow(0 1px 1px rgba(0,0,0,0.6))",
        zIndex: 50,
      }}
    >
      <path d="M3 2 L3 26 L9.2 20.2 L13.4 30 L17.6 28.2 L13.5 18.6 L22 18.6 Z" fill="#fff" stroke="#111" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  );
}

export function Ripple({ x, y, progress }: { x: number; y: number; progress: number }) {
  if (progress <= 0 || progress >= 1) return null;
  const r = 14 + progress * 110;
  return (
    <div
      style={{
        position: "absolute",
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: "50%",
        border: "2px solid rgba(166,255,77,0.9)",
        background: "rgba(166,255,77,0.12)",
        opacity: 1 - progress,
        zIndex: 40,
      }}
    />
  );
}
