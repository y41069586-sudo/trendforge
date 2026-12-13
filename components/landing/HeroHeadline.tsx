import { cn } from "@/lib/utils";
import { HeadlineBuildScript } from "./HeadlineBuildScript";

/**
 * Headline that is assembled from small blocks, layer by layer (see
 * headlineBuild.ts). The outlined text is real text from the
 * first paint (LCP, screen readers); the crisp copy fades in per word once
 * its bricks have landed. Without JS it fills in via CSS after 3 s; with
 * reduced motion it is finished at once.
 */
const LINES: Array<Array<{ w: string; accent?: boolean }>> = [
  [{ w: "Die" }, { w: "KI" }, { w: "baut" }, { w: "den" }, { w: "Roblox-Hit" }],
  [{ w: "auf" }, { w: "Platz 1", accent: true }, { w: "nach –" }, { w: "in Minuten" }],
];
const ID = "hero-title";

export function HeroHeadline() {
  return (
    <h1
      id={ID}
      suppressHydrationWarning
      className="hero-h1 relative max-w-5xl text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.055em] text-balance sm:text-6xl lg:text-[4.75rem]"
    >
      {LINES.map((line, li) => (
        <span key={li} className="flex flex-wrap justify-center gap-x-[0.24em]">
          {line.map(({ w, accent }) => (
            <span key={w} data-accent={accent || undefined} suppressHydrationWarning className="hw relative inline-block pb-[0.08em]">
              <span className="hw-base">{w}</span>
              <span aria-hidden className={cn("hw-fill absolute top-0 left-0", accent ? "text-accent-gradient" : "text-gradient")}>
                {w}
              </span>
            </span>
          ))}
        </span>
      ))}
      <span aria-hidden className="pointer-events-none absolute inset-0 block">
        {/* Filled by headlineBuild.ts; React never touches its children. */}
        <span suppressHydrationWarning className="hero-bricks absolute inset-0 block" dangerouslySetInnerHTML={{ __html: "" }} />
      </span>
      <HeadlineBuildScript targetId={ID} />
    </h1>
  );
}
