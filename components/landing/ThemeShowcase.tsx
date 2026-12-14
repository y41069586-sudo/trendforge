"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BlockScene,
  type BlockSceneTheme,
} from "@/components/pipeline/BlockScene";
import { art } from "@/lib/config";
import { usePrefersReducedMotion } from "@/lib/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

const THEMES: {
  id: BlockSceneTheme;
  label: string;
  prompt: string;
  src: string | null;
}[] = [
  {
    id: "space",
    label: "Weltraum",
    prompt: "Tycoon wie Platz 3, aber im Weltraum",
    src: art.themeSpace,
  },
  {
    id: "ocean",
    label: "Unterwasser",
    prompt: "Tycoon wie Platz 3, aber unter Wasser",
    src: art.themeOcean,
  },
  {
    id: "jungle",
    label: "Dschungel",
    prompt: "Tycoon wie Platz 3, aber im Dschungel",
    src: art.themeJungle,
  },
];

/** Seconds per theme (build included) before the next one is built. */
const DWELL = 8;
/** The blocks start falling once the prompt is typed and "Bauen" is pressed. */
const BUILD_START = 0.95;

interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  bgSize: string;
  bgPos: string;
}

/**
 * One sentence, one world. The themes switch on their own (a loading bar in
 * the active tab, paused on hover/focus or off screen): the prompt types,
 * "Bauen" is pressed and the next world is built from blocks that drop into
 * place, bottom row first. The renders are illustrations, labelled so.
 */
export function ThemeShowcase() {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  /** The theme fully shown underneath; differs from `active` while building. */
  const [shown, setShown] = useState(0);
  const [build, setBuild] = useState<{ tiles: Tile[]; url: string } | null>(
    null,
  );
  /** False until the first switch: the first world is simply there. */
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hold, setHold] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (i: number) => {
    if (i === active) return;
    setActive(i);
    setStarted(true);
    const img = imgs.current[i];
    const el = box.current;
    // No render, no motion, or the image is not there yet: plain switch.
    if (reduced || !img || !el || !img.naturalWidth) {
      setBuild(null);
      setShown(i);
      return;
    }
    setBuild({ tiles: buildTiles(el, img), url: img.currentSrc || img.src });
  };

  const lastTile = useMemo(() => {
    if (!build) return -1;
    let k = 0;
    build.tiles.forEach((t, i) => {
      if (t.d > build.tiles[k].d) k = i;
    });
    return k;
  }, [build]);

  const theme = THEMES[active];
  const building = build !== null && shown !== active;

  return (
    <div
      ref={root}
      data-paused={!visible || hold ? "" : undefined}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className="card-game card-game-accent mx-auto max-w-5xl overflow-hidden !rounded-[24px] p-2.5 sm:p-3"
    >
      <div
        ref={box}
        className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-[#070a0d] sm:aspect-video"
      >
        {THEMES.map((t, i) => (
          <div
            key={t.id}
            aria-hidden={i !== shown}
            className={cn(
              "absolute inset-0",
              i === shown ? "opacity-100" : "opacity-0",
            )}
          >
            {t.src ? (
              <Image
                ref={(el) => {
                  imgs.current[i] = el;
                }}
                src={t.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 1000px, 100vw"
                className="object-cover"
              />
            ) : (
              <BlockScene theme={t.id} className="size-full" />
            )}
          </div>
        ))}

        {/* The new world, block by block (same image file, already cached) */}
        {building && (
          <div
            key={active}
            aria-hidden
            className="absolute inset-0"
            onAnimationEnd={(e) => {
              if ((e.target as HTMLElement).dataset.last) {
                setShown(active);
                setBuild(null);
              }
            }}
          >
            {build.tiles.map((t, k) => (
              <span
                key={k}
                data-last={k === lastTile ? "1" : undefined}
                className="block-tile"
                style={
                  {
                    left: t.x,
                    top: t.y,
                    width: t.w,
                    height: t.h,
                    backgroundImage: `url("${build.url}")`,
                    backgroundSize: t.bgSize,
                    backgroundPosition: t.bgPos,
                    "--d": `${t.d}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent"
        />
        <span className="pill-glass absolute top-3 right-3 px-2.5 py-1 text-[12px] text-fg-2">
          Illustration
        </span>

        {/* The sentence that builds it */}
        <div className="tile-dark absolute inset-x-3 bottom-3 mx-auto flex max-w-xl items-center gap-2 !bg-[rgb(14_16_20/0.9)] py-1.5 pr-1.5 pl-5 sm:bottom-6">
          <span className="min-w-0 flex-1 truncate text-[14px] text-fg sm:text-[15px]">
            <span
              key={theme.id}
              className={cn("inline-block", started && "type-in")}
            >
              {theme.prompt}
            </span>
          </span>
          <span
            key={`b-${theme.id}`}
            className={cn(
              "btn-mini shrink-0 px-4 py-1.5 text-[13.5px]",
              started && "press-in",
            )}
          >
            Bauen
          </span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Theme"
        className="mt-2.5 grid grid-cols-3 gap-2 sm:mt-3"
      >
        {THEMES.map((t, i) => {
          const on = i === active;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => go(i)}
              className={cn(
                "text-display relative h-12 overflow-hidden rounded-[12px] text-[15px] font-extrabold",
                on
                  ? "btn-game bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404]"
                  : "btn-game-dark border-[1.5px] border-white/10 bg-[linear-gradient(180deg,#20252c,#171a20)] text-muted hover:text-fg",
              )}
            >
              {t.label}
              {/* Loading bar: when it is full, the next world gets built */}
              {on && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 bottom-[7px] h-[3px] overflow-hidden rounded-[2px] bg-[#0a1404]/15"
                >
                  <span
                    key={active}
                    className="theme-timer block size-full bg-[#0a1404]/55"
                    style={{ "--t": `${DWELL}s` } as React.CSSProperties}
                    onAnimationEnd={() => go((active + 1) % THEMES.length)}
                  />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Cuts the box into blocks, each showing its piece of the cover-fitted image. */
function buildTiles(el: HTMLElement, img: HTMLImageElement): Tile[] {
  const { width: cw, height: ch } = el.getBoundingClientRect();
  const cols = cw >= 640 ? 12 : 8;
  const rows = Math.max(4, Math.round((ch / cw) * cols));
  const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  const ox = (cw - dw) / 2;
  const oy = (ch - dh) / 2;
  const tw = cw / cols;
  const th = ch / rows;
  const out: Tile[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * tw;
      const y = r * th;
      out.push({
        x,
        y,
        // Half a pixel of overlap hides seams between neighbours.
        w: tw + 0.5,
        h: th + 0.5,
        d:
          BUILD_START +
          (rows - 1 - r) * 0.075 +
          c * 0.022 +
          ((r * 7 + c * 13) % 5) * 0.012,
        bgSize: `${dw}px ${dh}px`,
        bgPos: `${ox - x}px ${oy - y}px`,
      });
    }
  return out;
}
