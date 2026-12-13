"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Glass card with a pointer-following glow. The glow is positioned with a
 * CSS transform (vars set here) and faded in with opacity.
 */
export function GlowCard({
  className,
  children,
  as: Tag = "div",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "article" | "li" | "section" }) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
    });
  }

  return (
    <Tag
      ref={ref as React.Ref<never>}
      onPointerMove={onPointerMove}
      className={cn("glow-card glass rounded-[10px]", className)}
      {...props}
    >
      <span aria-hidden className="glow-card__glow" />
      {children}
    </Tag>
  );
}
