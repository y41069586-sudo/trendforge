import { localized } from "@/lib/language";
import { getLanguage } from "@/lib/server-language";
import { Logo } from "@/components/ui/Logo";

const COLSByLanguage = localized((de) => ([
  {
    t: (de ? "Produkt" : "Product"),
    links: [
      [(de ? "So funktioniert's" : "How it works"), "#so-gehts"],
      ["Themes", "#themes"],
      [(de ? "Preise" : "Pricing"), "#preise"],
      ["Dashboard", (de ? "/de/dashboard" : "/en/dashboard")],
    ],
  },
  {
    t: (de ? "Hilfe" : "Help"),
    links: [
      ["FAQ", "#faq"],
      [(de ? "Warteliste" : "Waitlist"), "#warteliste"],
    ],
  },
  {
    t: (de ? "Rechtliches" : "Legal"),
    // AGB follow with Stripe (Phase 8), when there is something to buy.
    links: [
      [(de ? "Impressum" : "Legal notice"), (de ? "/de/impressum" : "/en/impressum")],
      [(de ? "Datenschutz" : "Privacy policy"), (de ? "/de/datenschutz" : "/en/datenschutz")],
    ],
  },
]));

/** `home` = "/" on pages other than the landing, so the section anchors still work. */
export async function Footer({ home = "" }: { home?: string }) {
  const locale = await getLanguage();
  const de = locale === "de";
  const COLS = COLSByLanguage[locale];
  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-16 pb-10 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-xs flex-col gap-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted">
            {de ? "Vom Trend zum Spiel in Minuten. Für Roblox-Entwickler ab 18." : "From trend to game in minutes. For Roblox developers aged 18 and up."}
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
          {de ? "© 2026 Risebrick. Risebrick ist ein unabhängiges Werkzeug und steht in keiner Verbindung zur Roblox Corporation. Roblox ist eine Marke der Roblox Corporation." : "© 2026 Risebrick. Risebrick is an independent tool and is not affiliated with Roblox Corporation. Roblox is a trademark of Roblox Corporation."}
        </p>
      </div>
    </footer>
  );
}
