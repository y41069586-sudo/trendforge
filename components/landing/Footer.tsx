import { Logo } from "@/components/ui/Logo";

const COLS = [
  {
    t: "Produkt",
    links: [
      ["So funktioniert's", "#so-gehts"],
      ["Themes", "#themes"],
      ["Preise", "#preise"],
      ["Dashboard", "/dashboard"],
    ],
  },
  {
    t: "Hilfe",
    links: [
      ["FAQ", "#faq"],
      ["Warteliste", "#warteliste"],
    ],
  },
  {
    t: "Rechtliches",
    // AGB follow with Stripe (Phase 8), when there is something to buy.
    links: [
      ["Impressum", "/impressum"],
      ["Datenschutz", "/datenschutz"],
    ],
  },
];

/** `home` = "/" on pages other than the landing, so the section anchors still work. */
export function Footer({ home = "" }: { home?: string }) {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-16 pb-10 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted">
            Vom Trend zum Spiel in Minuten. Für Roblox-Entwickler ab 18.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3 sm:gap-16">
          {COLS.map((c) => (
            <div key={c.t} className="flex flex-col gap-3">
              <p className="text-[13px] font-medium text-fg-2">{c.t}</p>
              {c.links.map(([l, h]) => (
                <a
                  key={l}
                  href={h.startsWith("#") ? home + h : h}
                  className="text-muted transition-colors hover:text-fg"
                >
                  {l}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Big closing wordmark, cut off by the bottom bar */}
      <div
        aria-hidden
        className="pointer-events-none relative mx-auto -mb-[0.24em] max-w-7xl overflow-hidden px-3 select-none"
      >
        <p className="footer-mark text-display text-center text-[clamp(3.6rem,16vw,15rem)] leading-[0.9] font-extrabold tracking-[-0.06em]" data-text="risebrick" />
      </div>

      <div className="relative border-t border-line bg-bg">
        <p className="mx-auto max-w-6xl px-5 py-6 text-[13px] leading-relaxed text-subtle sm:px-8">
          © 2026 Risebrick. Risebrick ist ein unabhängiges Werkzeug und steht
          in keiner Verbindung zur Roblox Corporation. Roblox ist eine Marke der
          Roblox Corporation.
        </p>
      </div>
    </footer>
  );
}
