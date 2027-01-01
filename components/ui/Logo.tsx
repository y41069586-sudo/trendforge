"use client";

import { useLanguage } from "@/lib/use-language";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ARROW, MARK, SIDE, STEM } from "./mark";

/**
 * The Risebrick mark (Owner): the R from bricks with the rising arrow, for
 * dark ground.
 */
export function LogoMark({ className, small }: { className?: string; /** In a line of text: no studs, thinner edges, so it stays clear */ small?: boolean }) {
  return (
    <svg viewBox={`${MARK.x} ${MARK.y} ${MARK.w} ${MARK.h}`} fill="none" aria-hidden className={cn("h-9 w-auto shrink-0", className)}>
      <defs>
        <linearGradient id="rb-lime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C6FF80" />
          <stop offset="1" stopColor="#8FE438" />
        </linearGradient>
        <linearGradient id="rb-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D3D8DF" />
        </linearGradient>
      </defs>
      {[...STEM, ...SIDE].map((b, i) => {
        const side = i >= STEM.length;
        const edge = side ? "#7C8490" : "#3F8A12";
        return (
          <g key={i}>
            {!small && b.studs.map((x) => (
              <g key={x}>
                <rect x={x + 4.4} y={b.y - 3.4} width="11.2" height="5.4" rx="1.7" fill={edge} />
                <rect x={x + 4.4} y={b.y - 4.8} width="11.2" height="4.6" rx="1.7" fill="#FFFFFF" />
              </g>
            ))}
            {!small && <rect x={b.x + 1.3} y={b.y + 3.9} width={b.w - 2.6} height="19.8" rx="3.4" fill={edge} />}
            <rect x={b.x + 1.3} y={b.y + (small ? 1.6 : 1.3)} width={b.w - 2.6} height={small ? 19.8 : 19.2} rx={small ? 2 : 3.4} fill={side ? (small ? "#FFFFFF" : "url(#rb-side)") : "url(#rb-lime)"} />
          </g>
        );
      })}
      {!small && <path d={ARROW} transform="translate(0 3)" fill="#3F8A12" stroke="#3F8A12" strokeWidth="6" strokeLinejoin="round" />}
      <path d={ARROW} fill="url(#rb-lime)" stroke="url(#rb-lime)" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

/** The name, with the mark as its R (Owner). Grows with the font size. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("brand-wordmark text-display inline-flex items-baseline text-[23px] leading-none font-black tracking-[-0.045em] text-fg", className)}>
      <LogoMark small className="mr-[0.07em] h-[1.52em] translate-y-[0.09em]" />
      isebrick
    </span>
  );
}

export function Logo({ href: target, className }: { href?: string; className?: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  return (
    <Link href={target ?? (de ? "/de" : "/en")} className={cn("inline-flex", className)} aria-label={de ? "Risebrick Startseite" : "Risebrick home"}>
      <Wordmark />
    </Link>
  );
}
