const WORDS: Array<{ w: string; accent?: boolean; br?: boolean }> = [
  { w: "Die" },
  { w: "KI" },
  { w: "baut" },
  { w: "das" },
  { w: "Spiel" },
  { w: "auf", br: true },
  { w: "Platz 1", accent: true },
  { w: "nach –" },
  { w: "in Minuten" },
];

/**
 * Word-by-word staggered reveal (CSS, runs before hydration).
 * The text gradient sits on each word: background-clip:text on the <h1>
 * does not paint through transformed children.
 */
export function HeroHeadline() {
  const line = (from: number, to: number) => (
    <span className="flex flex-wrap justify-center gap-x-[0.24em]">
      {WORDS.slice(from, to).map(({ w, accent }, j) => (
        <span key={w} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span
            className={accent ? "word-in text-accent-gradient" : "word-in text-gradient"}
            style={{ "--d": `${0.05 + (from + j) * 0.045}s` } as React.CSSProperties}
          >
            {w}
          </span>
        </span>
      ))}
    </span>
  );
  const split = WORDS.findIndex((x) => x.br) + 1;
  return (
    <h1 className="mt-7 max-w-5xl text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.055em] text-balance sm:text-6xl lg:text-[5.25rem]">
      {line(0, split)}
      {line(split, WORDS.length)}
    </h1>
  );
}
