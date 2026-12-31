"use client";

import { useLanguage } from "@/lib/use-language";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ARROW, MARK, SIDE, STEM } from "./mark";

/**
 * The Risebrick mark (Owner): the R from bricks with the rising arrow. The side
 * bricks are white on dark and dark on light, `--mark-*` in globals.css.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox={`${MARK.x} ${MARK.y} ${MARK.w} ${MARK.h}`} fill="none" aria-hidden className={cn("h-9 w-auto shrink-0", className)}>
      <defs>
        <linearGradient id="rb-lime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C6FF80" />
          <stop offset="1" stopColor="#8FE438" />
        </linearGradient>
        <linearGradient id="rb-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--mark-1)" />
          <stop offset="1" stopColor="var(--mark-2)" />
        </linearGradient>
      </defs>
      {[...STEM, ...SIDE].map((b, i) => {
        const side = i >= STEM.length;
        const edge = side ? "var(--mark-edge)" : "#3F8A12";
        return (
          <g key={i}>
            {b.studs.map((x) => (
              <g key={x}>
                <rect x={x + 4.4} y={b.y - 3.4} width="11.2" height="5.4" rx="1.7" fill={edge} />
                <rect x={x + 4.4} y={b.y - 4.8} width="11.2" height="4.6" rx="1.7" fill="var(--mark-1)" />
              </g>
            ))}
            <rect x={b.x + 1.3} y={b.y + 3.9} width={b.w - 2.6} height="19.8" rx="3.4" fill={edge} />
            <rect x={b.x + 1.3} y={b.y + 1.3} width={b.w - 2.6} height="19.2" rx="3.4" fill={side ? "url(#rb-side)" : "url(#rb-lime)"} />
          </g>
        );
      })}
      <path d={ARROW} transform="translate(0 3)" fill="#3F8A12" stroke="#3F8A12" strokeWidth="6" strokeLinejoin="round" />
      <path d={ARROW} fill="url(#rb-lime)" stroke="url(#rb-lime)" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href: target, className }: { href?: string; className?: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <Link href={target ?? (de ? "/de" : "/en")} className={cn("group inline-flex items-center gap-2", className)} aria-label={de ? "Risebrick Startseite" : "Risebrick home"}>
      <LogoMark className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-0.5" />
      <span className="text-display text-[20px] font-black tracking-[-0.045em] text-fg">risebrick</span>
    </Link>
  );
}
