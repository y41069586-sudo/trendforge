"use client";

import { m } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/dashboard/trends",
    label: "Trends",
    icon: <path d="M3 14.5 7.5 10l3 3L17 6.5M12.5 6.5H17V11" />,
  },
  {
    href: "/dashboard/generate",
    label: "Generieren",
    icon: <path d="M10 2.5c.7 3.7 1.8 4.8 5.5 5.5-3.7.7-4.8 1.8-5.5 5.5-.7-3.7-1.8-4.8-5.5-5.5 3.7-.7 4.8-1.8 5.5-5.5ZM15.5 13.5l.6 2 2 .6-2 .6-.6 2-.6-2-2-.6 2-.6.6-2Z" />,
  },
  {
    href: "/dashboard/games",
    label: "Meine Spiele",
    icon: <path d="M6.5 7.5v3M5 9h3M12.5 8.5h.01M14.5 10.5h.01M4.5 5h11a2.5 2.5 0 0 1 2.5 2.5v4a3 3 0 0 1-5.4 1.8l-.4-.6H7.8l-.4.6A3 3 0 0 1 2 11.5v-4A2.5 2.5 0 0 1 4.5 5Z" />,
  },
  {
    href: "/dashboard/billing",
    label: "Abo",
    icon: <path d="M2.5 7.5h15M4.5 4.5h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM5.5 12.5h3" />,
  },
];

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export function Sidebar({
  planName,
  activeGames,
  gameLimit,
  mobileActions,
}: {
  planName: string;
  activeGames: number;
  gameLimit: number | null;
  /** Rendered on the right of the mobile top bar (user menu etc.). */
  mobileActions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const usage = gameLimit ? Math.min(1, activeGames / gameLimit) : 0;
  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-[#0d0f12]/80 px-3 py-5 backdrop-blur-xl lg:flex">
        <Logo href="/" className="px-3" />
        <p className="mt-9 mb-2 px-3 text-[11px] font-medium tracking-[0.14em] text-subtle uppercase">Workspace</p>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors", active ? "text-fg" : "text-muted hover:text-fg")}
              >
                {active && (
                  <m.span
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg border border-line bg-white/[0.06]"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className={cn("relative", active && "text-accent")}>
                  <Icon>{item.icon}</Icon>
                </span>
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          <div className="rounded-lg border border-line bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-muted">Plan {planName}</span>
              <span className="text-fg tabular-nums">
                {activeGames} / {gameLimit ?? "–"}
              </span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-[1.5px] bg-accent/10">
              <div className="h-full w-full origin-left rounded-[1.5px] bg-accent" style={{ transform: `scaleX(${usage})` }} />
            </div>
            <p className="mt-2 text-[11.5px] text-subtle">Aktive Spiele</p>
          </div>
          <div className="rounded-lg border border-line bg-white/[0.02] p-3.5">
            <p className="flex items-center gap-2 text-[13px] text-fg">
              <span className="size-1.5 rounded-[1.5px] bg-subtle" />
              Roblox nicht verbunden
            </p>
            <p className="mt-1 text-[11.5px] text-subtle">OAuth-Verbindung folgt in Phase 6</p>
          </div>
        </div>
      </aside>

      {/* Mobile */}
      <nav className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Logo href="/" />
          <span className="ml-auto flex items-center gap-2">{mobileActions}</span>
        </div>
        <ul className="flex justify-between gap-1 overflow-x-auto px-2 pb-2 sm:justify-start">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-[5px] px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors max-[420px]:px-2.5",
                    active ? "bg-white/[0.08] text-fg" : "text-muted",
                  )}
                >
                  <span className="max-[420px]:hidden">
                    <Icon>{item.icon}</Icon>
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
