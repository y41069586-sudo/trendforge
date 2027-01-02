"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconCard, IconChevronDown, IconLogOut } from "@/components/ui/icons";
import { signOut } from "@/app/[lang]/(auth)/actions";

export function UserMenu({ name, plan }: { name: string; plan: string }) {
  const locale = useLanguage();
  const de = locale === "de";
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={de ? "Profilmenü öffnen" : "Open profile menu"}
        className="group flex max-w-[240px] items-center gap-2 rounded-lg border border-transparent py-1.5 pr-2.5 pl-1.5 text-sm transition-colors hover:border-white/10 hover:bg-white/[0.04] aria-expanded:border-white/10 aria-expanded:bg-white/[0.04]"
      >
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border border-accent/20 bg-accent/10 text-[12px] font-semibold text-accent">{name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase() || "D"}</span>
        <span className="hidden truncate font-medium text-fg sm:inline">{name}</span>
        <IconChevronDown className="size-3.5 text-muted transition-transform group-aria-expanded:rotate-180" />
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 z-50 mt-1.5 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-[#15171a] p-1.5 text-sm shadow-[0_12px_30px_-10px_#000a]"
          >
            <div className="px-2.5 py-2.5">
              <p className="truncate font-semibold text-fg">{name}</p>
              <p className="mt-0.5 truncate text-xs text-muted">Plan {plan}</p>
            </div>
            <div className="my-1 h-px bg-white/[0.08]" />
            <Link role="menuitem" href={de ? "/de/dashboard/billing" : "/en/dashboard/billing"} className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-fg-2 transition-colors hover:bg-white/[0.06] hover:text-fg" onClick={() => setOpen(false)}>
              <IconCard className="text-muted" />
              {de ? "Abo verwalten" : "Manage subscription"}
            </Link>
            <form action={signOut}>
              <input type="hidden" name="locale" value={locale} />
              <button role="menuitem" type="submit" className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-fg-2 transition-colors hover:bg-white/[0.06] hover:text-fg">
                <IconLogOut className="text-muted" />
                {de ? "Abmelden" : "Log out"}
              </button>
            </form>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
