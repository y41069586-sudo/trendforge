"use client";

import { useLanguage } from "@/lib/use-language";
import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Risebrick mark: one 1×3 brick whose studs rise like chart bars.
 * Solid shapes only (hard bottom edge, top highlight), same language as the UI.
 */
export function LogoMark({ className }: { className?: string }) {
  // A page can hold the mark twice, and a gradient inside a hidden copy paints nothing.
  const id = useId();
  return (
    <svg viewBox="4 14 92 76" fill="none" aria-hidden className={cn("h-7 w-[34px]", className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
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
          <rect x={x} y={y} width="16" height={h + 4} rx="3.5" fill={`url(#${id})`} />
          <rect x={x + 2} y={y + 1.6} width="12" height="1.8" rx=".9" fill="#fff" opacity=".45" />
        </g>
      ))}
      <rect x="8" y="64" width="84" height="26" rx="7" fill="#3F8A12" />
      <rect x="8" y="58" width="84" height="26" rx="7" fill={`url(#${id})`} />
      <rect x="11" y="60" width="78" height="2.2" rx="1.1" fill="#fff" opacity=".45" />
    </svg>
  );
}

export function Logo({ href: target, className }: { href?: string; className?: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <Link href={target ?? (de ? "/de" : "/en")} className={cn("group inline-flex items-center gap-2.5", className)} aria-label={de ? "Risebrick Startseite" : "Risebrick home"}>
      <LogoMark className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
      <span className="text-display text-[18px] font-black tracking-[-0.04em] text-fg">risebrick</span>
    </Link>
  );
}
