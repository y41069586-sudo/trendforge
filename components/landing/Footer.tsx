import { Logo } from "@/components/ui/Logo";

const COLS = [
  {
    t: "Produkt",
    links: [
      ["So funktioniert's", "#so-gehts"],
      ["Mechanik-Labor", "#labor"],
      ["Preise", "#preise"],
      ["Dashboard", "/dashboard"],
    ],
  },
  {
    t: "Hilfe",
    links: [
      ["FAQ", "#faq"],
      ["Warteliste", "#warteliste"],
      ["Anmelden", "/login"],
    ],
  },
  {
    t: "Rechtliches",
    // TODO(owner): Impressum, Datenschutz und AGB vor dem Livegang verlinken
    links: [
      ["Impressum", "#"],
      ["Datenschutz", "#"],
      ["AGB", "#"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-16 pb-10 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted">Vom Trend zum Spiel in Minuten. Für Roblox-Entwickler ab 18.</p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3 sm:gap-16">
          {COLS.map((c) => (
            <div key={c.t} className="flex flex-col gap-3">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-subtle">{c.t}</p>
              {c.links.map(([l, h]) => (
                <a key={l} href={h} className="text-muted transition-colors hover:text-fg">
                  {l}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Oversized wordmark */}
      <div aria-hidden className="pointer-events-none relative mx-auto max-w-6xl px-5 select-none sm:px-8">
        <p className="footer-wordmark translate-y-[18%] text-center text-[22vw] leading-[0.8] font-semibold tracking-[-0.075em] lg:text-[15.5rem]">
          trendforge
        </p>
      </div>

      <div className="relative border-t border-line bg-bg">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs leading-relaxed text-subtle sm:px-8">
          © 2026 Trendforge. Trendforge ist ein unabhängiges Werkzeug und steht in keiner Verbindung zur Roblox Corporation. Roblox ist
          eine Marke der Roblox Corporation.
        </p>
      </div>
    </footer>
  );
}
