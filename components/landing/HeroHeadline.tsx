"use client";

import { useEffect, useRef } from "react";
import { Builder, BUILDER } from "@/components/blocks/Builder";
import { cn } from "@/lib/utils";

/**
 * Headline that gets "built": the words start as outlines, a blocky builder
 * drops in and hammers them into place chunk by chunk, bottom line first like
 * a building (~2 s), then stays on top of the headline. The outlined text is real text from the first paint (LCP,
 * screen readers); the filled copy on top is decorative and fades in per hit.
 *
 * Transform + opacity only. Reduced motion or late hydration: everything is
 * built at once and the builder just stands there.
 */
const LINES: Array<Array<{ w: string; g: number; accent?: boolean }>> = [
  [
    { w: "Die", g: 0 },
    { w: "KI", g: 0 },
    { w: "baut", g: 1 },
    { w: "den", g: 1 },
    { w: "Roblox-Hit", g: 2 },
  ],
  [
    { w: "auf", g: 3 },
    { w: "Platz 1", g: 3, accent: true },
    { w: "nach –", g: 4 },
    { w: "in Minuten", g: 4 },
  ],
];

/** Character size relative to the headline font size. */
const U_PER_EM = 0.21;
/** Feet sit this far below the word box top (≈ cap height line). */
const FEET_EM = 0.13;

type Pt = { x: number; y: number };
const rot = (deg: number) => `rotate(${-deg}deg)`;

/** Runs a WAAPI animation, then bakes its end state into the inline style. */
function play(el: Element, kf: Keyframe[], opts: KeyframeAnimationOptions) {
  const a = el.animate(kf, { fill: "forwards", ...opts });
  return a.finished.then(() => {
    try {
      a.commitStyles();
    } catch {
      /* element detached */
    }
    a.cancel();
  });
}

export function HeroHeadline() {
  const h1 = useRef<HTMLHeadingElement>(null);
  const actor = useRef<HTMLSpanElement>(null);
  const squash = useRef<HTMLSpanElement>(null);
  const arm = useRef<SVGGElement>(null);
  const fx = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const h = h1.current;
    const who = actor.current;
    const body = squash.current;
    const hand = arm.current;
    const sparks = fx.current;
    if (!h || !who || !body || !hand || !sparks) return;

    let cancelled = false;
    let done = false;
    const words = Array.from(h.querySelectorAll<HTMLElement>("[data-g]"));

    const metrics = () => {
      const fs = parseFloat(getComputedStyle(h).fontSize);
      const u = fs * U_PER_EM;
      h.style.setProperty("--u", `${u}px`);
      const hr = h.getBoundingClientRect();
      const box = (els: HTMLElement[]) => {
        const rs = els.map((e) => e.getBoundingClientRect());
        return {
          left: Math.min(...rs.map((r) => r.left)) - hr.left,
          right: Math.max(...rs.map((r) => r.right)) - hr.left,
          top: Math.min(...rs.map((r) => r.top)) - hr.top,
        };
      };
      // Chunks = word group × visual line (wrapping differs per viewport).
      // Built bottom line first, left to right, like stacking a building.
      const group = (keyOf: (w: HTMLElement) => string) => {
        const map = new Map<string, HTMLElement[]>();
        for (const w of words) map.set(keyOf(w), [...(map.get(keyOf(w)) ?? []), w]);
        return map;
      };
      const lineOf = (w: HTMLElement) => String(Math.round(w.getBoundingClientRect().top));
      let byKey = group((w) => `${w.dataset.g}|${lineOf(w)}`);
      // Narrow screens wrap into many pieces: one hit per line keeps it ~2 s.
      if (byKey.size > 5) byKey = group(lineOf);
      const chunks = [...byKey.values()]
        .map((ws) => {
          const b = box(ws);
          const cx = (b.left + b.right) / 2;
          return { words: ws, top: b.top, left: b.left, x: cx - BUILDER.reach * u, y: b.top + FEET_EM * fs, hitX: cx, accent: ws.some((w) => w.dataset.accent !== undefined) };
        })
        .sort((a, b) => b.top - a.top || a.left - b.left);
      // Rest: on top of the last word of the first visual line.
      const firstTop = Math.min(...words.map((w) => w.getBoundingClientRect().top));
      const line1 = words.filter((w) => Math.abs(w.getBoundingClientRect().top - firstTop) < 4);
      const last = box([line1[line1.length - 1]]);
      const rest = { x: last.right - 1.6 * u, y: last.top + FEET_EM * fs };
      return { fs, u, chunks, rest };
    };

    let m = metrics();
    const at = (p: Pt) => `translate3d(${(p.x + BUILDER.minX * m.u).toFixed(1)}px, ${(p.y + BUILDER.minY * m.u).toFixed(1)}px, 0)`;

    const buildAll = () => {
      words.forEach((w) => (w.dataset.hit = ""));
      who.style.transform = at(m.rest);
      who.style.opacity = "1";
      hand.style.transform = rot(BUILDER.IDLE);
      who.dataset.idle = "";
      done = true;
    };

    h.dataset.ready = "";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Hydrated late (slow device): the CSS fallback has already filled the words.
    if (reduce || performance.now() > 2400) {
      buildAll();
    } else {
      const burst = (x: number, y: number, accent: boolean) => {
        const colors = accent ? ["#a6ff4d", "#d6ff9e", "#3df2c9"] : ["#ffffff", "#d6ff9e", "#a6ff4d", "#ffc83d"];
        for (let i = 0; i < 11; i++) {
          const s = document.createElement("span");
          const size = 3 + Math.random() * 5;
          const ang = -Math.PI * (0.08 + Math.random() * 0.84);
          const dist = m.fs * (0.35 + Math.random() * 0.75);
          const dx = Math.cos(ang) * dist;
          const dy = Math.sin(ang) * dist;
          s.className = "hero-spark";
          s.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;background:${colors[i % colors.length]}`;
          sparks.appendChild(s);
          s.animate(
            [
              { transform: "translate3d(0,0,0) rotate(0deg)", opacity: 1 },
              { transform: `translate3d(${dx * 0.7}px,${dy}px,0) rotate(${120 + i * 20}deg)`, opacity: 1, offset: 0.55 },
              { transform: `translate3d(${dx}px,${dy * 0.35 + m.fs * 0.5}px,0) rotate(${260 + i * 25}deg)`, opacity: 0 },
            ],
            { duration: 520 + Math.random() * 220, easing: "cubic-bezier(.2,.7,.4,1)" },
          ).finished.then(() => s.remove());
        }
        // Shock ring (square, scales out)
        const ring = document.createElement("span");
        ring.className = "hero-shock";
        ring.style.cssText = `left:${x - m.fs * 0.3}px;top:${y - m.fs * 0.3}px;width:${m.fs * 0.6}px;height:${m.fs * 0.6}px`;
        sparks.appendChild(ring);
        ring
          .animate(
            [
              { transform: "scale(0.2) rotate(45deg)", opacity: 0.9 },
              { transform: "scale(1.6) rotate(45deg)", opacity: 0 },
            ],
            { duration: 380, easing: "cubic-bezier(.2,.7,.4,1)" },
          )
          .finished.then(() => ring.remove());
      };

      const impact = (c: (typeof m.chunks)[number]) => {
        c.words.forEach((w) => {
          w.dataset.hit = "";
          w.animate(
            [
              { transform: "translate3d(0,0,0) scale(1,1)" },
              { transform: "translate3d(0,0.06em,0) scale(1.04,0.88)", offset: 0.25 },
              { transform: "translate3d(0,-0.02em,0) scale(0.99,1.03)", offset: 0.6 },
              { transform: "translate3d(0,0,0) scale(1,1)" },
            ],
            { duration: 320, easing: "ease-out" },
          );
        });
        body.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.08,0.9)", offset: 0.3 }, { transform: "scale(1,1)" }], { duration: 220, easing: "ease-out" });
        h.animate(
          [
            { transform: "translate3d(0,0,0)" },
            { transform: "translate3d(0,3px,0)", offset: 0.3 },
            { transform: "translate3d(0,-1px,0)", offset: 0.65 },
            { transform: "translate3d(0,0,0)" },
          ],
          { duration: 180 },
        );
        burst(c.hitX, c.y, c.accent);
      };

      const hop = (from: Pt, to: Pt, dur: number, lift: number) => {
        // Lean into the jump, straighten up before landing.
        const lean = to.x >= from.x ? -9 : 9;
        body.animate(
          [{ transform: "rotate(0deg) scale(1,1)" }, { transform: `rotate(${lean}deg) scale(0.96,1.05)`, offset: 0.35 }, { transform: "rotate(0deg) scale(1,1)" }],
          { duration: dur, easing: "ease-in-out" },
        );
        return play(
          who,
          Array.from({ length: 9 }, (_, i) => {
            const t = i / 8;
            return { transform: at({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift * 4 * t * (1 - t) }) };
          }),
          { duration: dur, easing: "linear" },
        );
      };
      const raise = (dur: number) => play(hand, [{ transform: getComputedStyle(hand).transform }, { transform: rot(BUILDER.RAISED) }], { duration: dur, easing: "cubic-bezier(.2,.8,.2,1)" });
      const slam = () => play(hand, [{ transform: rot(BUILDER.RAISED) }, { transform: rot(BUILDER.STRIKE) }], { duration: 105, easing: "cubic-bezier(.7,0,1,.5)" });
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

      (async () => {
        await wait(350);
        if (cancelled) return;
        const cs = m.chunks;
        // Keep the whole build near 2 s however many chunks the layout makes.
        const hopDur = Math.max(200, Math.min(290, 1500 / Math.max(1, cs.length - 1) - 145));
        const g0 = cs[0];
        hand.style.transform = rot(BUILDER.RAISED);
        who.style.transform = at({ x: g0.x, y: g0.y - m.fs * 3 });
        who.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "forwards" });
        await play(who, [{ transform: at({ x: g0.x, y: g0.y - m.fs * 3 }) }, { transform: at(g0) }], { duration: 300, easing: "cubic-bezier(.55,0,1,.45)" });
        await slam();
        impact(g0);
        for (let i = 1; i < cs.length && !cancelled; i++) {
          await wait(40);
          await Promise.all([hop(cs[i - 1], cs[i], hopDur, m.fs * 0.55), raise(hopDur * 0.6)]);
          await slam();
          impact(cs[i]);
        }
        if (cancelled) return;
        await wait(90);
        await Promise.all([
          hop(cs[cs.length - 1], m.rest, 380, m.fs * 0.7),
          play(hand, [{ transform: getComputedStyle(hand).transform }, { transform: rot(BUILDER.IDLE) }], { duration: 380, easing: "ease-out" }),
        ]);
        who.dataset.idle = "";
        done = true;
      })();
    }

    // Keep the builder in place when the layout changes.
    const ro = new ResizeObserver(() => {
      m = metrics();
      if (done) who.style.transform = at(m.rest);
    });
    ro.observe(h);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, []);

  return (
    <h1
      ref={h1}
      className="hero-h1 relative mt-14 max-w-5xl sm:mt-9 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.055em] text-balance sm:text-6xl lg:text-[4.75rem]"
    >
      {LINES.map((line, li) => (
        <span key={li} className="flex flex-wrap justify-center gap-x-[0.24em]">
          {line.map(({ w, g, accent }) => (
            <span key={w} data-g={g} data-accent={accent || undefined} className="hw relative inline-block pb-[0.08em]">
              <span className="hw-base">{w}</span>
              <span aria-hidden className={cn("hw-fill absolute top-0 left-0", accent ? "text-accent-gradient" : "text-gradient")}>
                {w}
              </span>
            </span>
          ))}
        </span>
      ))}
      <span aria-hidden className="pointer-events-none absolute inset-0 block">
        <span ref={fx} className="absolute inset-0 block" />
        <span ref={actor} className="hero-builder absolute top-0 left-0 block opacity-0">
          <span ref={squash} className="hero-builder__body block">
            <Builder armRef={arm} className="block drop-shadow-[0_10px_18px_rgb(0_0_0/0.6)]" />
          </span>
        </span>
      </span>
    </h1>
  );
}
