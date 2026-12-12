import { Logo } from "@/components/ui/Logo";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-14 sm:px-8 md:flex-row md:justify-between">
        <div className="flex max-w-sm flex-col gap-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted">Vom Trend zum Spiel in Minuten. Für Roblox-Entwickler ab 18.</p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-3">
            <p className="text-fg">Produkt</p>
            <a href="#so-gehts" className="text-muted hover:text-fg">So funktioniert&apos;s</a>
            <a href="#preise" className="text-muted hover:text-fg">Preise</a>
            <a href="/dashboard" className="text-muted hover:text-fg">Dashboard</a>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-fg">Hilfe</p>
            <a href="#faq" className="text-muted hover:text-fg">FAQ</a>
            <a href="#warteliste" className="text-muted hover:text-fg">Warteliste</a>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-fg">Rechtliches</p>
            {/* TODO(owner): Impressum & Datenschutz before going live */}
            <a href="#" className="text-muted hover:text-fg">Impressum</a>
            <a href="#" className="text-muted hover:text-fg">Datenschutz</a>
            <a href="#" className="text-muted hover:text-fg">AGB</a>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs leading-relaxed text-subtle sm:px-8">
          © {2026} Trendforge. Trendforge ist ein unabhängiges Werkzeug und steht in keiner Verbindung zur Roblox Corporation.
          Roblox ist eine Marke der Roblox Corporation.
        </p>
      </div>
    </footer>
  );
}
