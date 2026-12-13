"use client";

import { useEffect, useRef } from "react";

/** One statement; `*word*` marks the lime phrase. */
const TEXT =
  "Jeden Tag steigt auf Roblox eine neue Spielidee. Die meisten sehen sie erst, wenn es zu spät ist. Trendforge *sieht sie zuerst,* baut daraus *dein Spiel* und sagt dir jeden Montag, ob es sich lohnt.";

const WORDS: { w: string; accent: boolean }[] = [];
{
  let inAccent = false;
  for (const raw of TEXT.split(" ")) {
    const starts = raw.startsWith("*");
    if (starts) inAccent = true;
    WORDS.push({ w: raw.replace(/\*/g, ""), accent: inAccent });
    if (raw.replace(/[,.]$/, "").endsWith("*")) inAccent = false;
  }
}

/**
 * Pinned statement: while you scroll through it, the words light up one after
 * the other. Only a CSS variable (--p) changes per frame; each word's opacity
 * is computed in CSS. Reduced motion / no JS: fully lit.
 */
export function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const text = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = root.current;
    const p = text.current;
    if (!el || !p || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let raf = 0;
    let visible = false;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - innerHeight;
      const prog = Math.min(1, Math.max(0, -r.top / (total * 0.85)));
      p.style.setProperty("--p", prog.toFixed(4));
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) update();
    });
    io.observe(el);
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section
      ref={root}
      aria-label="Worum es geht"
      className="relative h-[200svh]"
    >
      <div className="sticky top-0 flex h-[100svh] items-center">
        <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
          <p
            ref={text}
            className="manifesto text-display text-[2.1rem] leading-[1.12] font-bold tracking-[-0.03em] text-balance sm:text-[3.4rem] lg:text-[4.1rem]"
            style={{ "--n": WORDS.length } as React.CSSProperties}
          >
            {WORDS.map((x, i) => (
              <span
                key={i}
                className={x.accent ? "text-accent" : "text-fg"}
                style={{ "--i": i } as React.CSSProperties}
              >
                {x.w}{" "}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
