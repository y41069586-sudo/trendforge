"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { disconnectRoblox } from "@/app/[lang]/dashboard/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCard, IconFlame, IconGamepad, IconHome, IconPencil, IconPlug } from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; short: string; icon: React.ReactNode; match: (p: string) => boolean };

const STARTByLanguage = localized((de): Item => ({ href: (de ? "/de/dashboard" : "/en/dashboard"), label: (de ? "Start" : "Home"), short: (de ? "Start" : "Home"), icon: <IconHome className="size-[18px]" />, match: (p) => p === (de ? "/de/dashboard" : "/en/dashboard") }));
const BUILDByLanguage = localized((de): Item[] => ([
  {
    href: (de ? "/de/dashboard/trends" : "/en/dashboard/trends"),
    label: (de ? "Aus Trend bauen" : "Build from a trend"),
    short: "Trend",
    icon: <IconFlame className="size-[18px]" />,
    match: (p) => p.startsWith((de ? "/de/dashboard/trends" : "/en/dashboard/trends")) || p.startsWith((de ? "/de/dashboard/generate" : "/en/dashboard/generate")),
  },
  { href: (de ? "/de/dashboard/idea" : "/en/dashboard/idea"), label: (de ? "Eigene Idee" : "Your own idea"), short: (de ? "Idee" : "Idea"), icon: <IconPencil className="size-[18px]" />, match: (p) => p.startsWith((de ? "/de/dashboard/idea" : "/en/dashboard/idea")) },
]));
const MOREByLanguage = localized((de): Item[] => ([
  { href: (de ? "/de/dashboard/games" : "/en/dashboard/games"), label: (de ? "Meine Spiele" : "My games"), short: (de ? "Spiele" : "Games"), icon: <IconGamepad className="size-[18px]" />, match: (p) => p.startsWith((de ? "/de/dashboard/games" : "/en/dashboard/games")) },
  { href: (de ? "/de/dashboard/billing" : "/en/dashboard/billing"), label: (de ? "Abo" : "Subscription"), short: (de ? "Abo" : "Plan"), icon: <IconCard className="size-[18px]" />, match: (p) => p.startsWith((de ? "/de/dashboard/billing" : "/en/dashboard/billing")) },
]));

/** Sidebar row. Active = lime game key (the "selected" state of the design system). */
function NavLink({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 items-center gap-3 rounded-lg px-3.5 text-[14px] font-medium transition-colors duration-150",
        active ? "bg-white/[0.07] text-fg ring-1 ring-inset ring-white/[0.06] [&>svg]:text-accent" : "text-muted hover:bg-white/[0.05] hover:text-fg",
      )}
    >
      {item.icon}
      {item.label}
    </Link>
  );
}

export function Sidebar({
  planName,
  roblox = null,
  activeGames,
  gameLimit,
  mobileActions,
}: {
  planName: string;
  /** Null while publishing is not open. */
  roblox?: { name: string | null } | "none" | null;
  activeGames: number;
  gameLimit: number | null;
  /** Rendered on the right of the mobile top bar (user menu etc.). */
  mobileActions?: React.ReactNode;
}) {
  const locale = useLanguage();
  const de = locale === "de";
  const START = STARTByLanguage[locale];
  const BUILD = BUILDByLanguage[locale];
  const MORE = MOREByLanguage[locale];
  const pathname = usePathname();
  const slots = gameLimit ?? activeGames;
  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0c0e11] px-4 py-6 lg:flex">
        <Logo href={de ? "/de" : "/en"} className="px-2.5" />

        <nav aria-label="Dashboard" className="mt-9 flex flex-col gap-1.5">
          <NavLink item={START} active={START.match(pathname)} />
          <p className="mt-5 mb-1 px-3.5 text-[13px] text-subtle">{de ? "Bauen" : "Build"}</p>
          {BUILD.map((item) => (
            <NavLink key={item.href} item={item} active={item.match(pathname)} />
          ))}
          <p className="mt-5 mb-1 px-3.5 text-[13px] text-subtle">{de ? "Verwalten" : "Manage"}</p>
          {MORE.map((item) => (
            <NavLink key={item.href} item={item} active={item.match(pathname)} />
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-3">
          {/* Plan: one brick slot per active game */}
          <Link href={de ? "/de/dashboard/billing" : "/en/dashboard/billing"} className="tile-dark block p-4 transition-colors hover:border-white/20">
            <div className="flex items-baseline justify-between">
              <span className="text-display text-[14px] font-extrabold text-fg">{planName === "–" ? (de ? "Kein Plan" : "No plan") : `Plan ${planName}`}</span>
              <span className="text-[13px] text-muted tabular-nums">
                {activeGames} {de ? "von" : "of"} {gameLimit ?? "∞"}
              </span>
            </div>
            <div className="mt-3 flex gap-1.5" aria-hidden>
              {Array.from({ length: Math.min(slots, 10) }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-3.5 flex-1 rounded-[3px]",
                    i < activeGames ? "bg-[linear-gradient(180deg,#b8ff6a,#95ec3c)] shadow-[0_2px_0_#3f8a12]" : "bg-white/[0.07] shadow-[0_2px_0_#050608]",
                  )}
                />
              ))}
            </div>
            <p className="mt-2.5 text-[12.5px] text-subtle">{de ? "Spiele aktiv" : "games active"}</p>
          </Link>
          <div className="tile-dark flex items-center gap-3 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-white/[0.06] text-muted">
              <IconPlug />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-medium text-fg">{roblox && roblox !== "none" ? (roblox.name ?? "Roblox") : de ? "Roblox nicht verbunden" : "Roblox disconnected"}</span>
              {roblox === null ? (
                <span className="block text-[12.5px] text-subtle">{de ? "Kommt mit dem Start" : "Available at launch"}</span>
              ) : roblox === "none" ? (
                <a href={`/api/roblox/connect?next=${de ? "/de" : "/en"}/dashboard`} className="block text-[12.5px] font-semibold text-accent hover:underline">
                  {de ? "Verbinden" : "Connect"}
                </a>
              ) : (
                <form action={disconnectRoblox}>
                  <input type="hidden" name="locale" value={locale} />
                  <button type="submit" className="text-[12.5px] text-muted hover:text-fg">
                    {de ? "Verbindung trennen" : "Disconnect"}
                  </button>
                </form>
              )}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile: top bar + bottom tab bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-white/[0.07] bg-[#0c0e11] px-4 lg:hidden">
        <Logo href={de ? "/de" : "/en"} />
        <span className="ml-auto flex items-center gap-2">{mobileActions}</span>
      </div>
      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0c0e11] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <ul className="grid grid-cols-5 gap-1">
          {[START, ...BUILD, ...MORE].map((item) => {
            const active = item.match(pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-[10px] py-1.5 text-[11.5px] font-semibold transition-colors",
                    active ? "text-accent" : "text-muted",
                  )}
                >
                  <span className={cn("grid h-7 w-11 place-items-center rounded-[9px]", active && "bg-accent/10 text-accent")}>{item.icon}</span>
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
