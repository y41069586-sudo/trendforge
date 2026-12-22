"use client";

import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
        className="tile-dark flex items-center gap-2.5 py-1.5 pr-3.5 pl-1.5 text-sm transition-colors hover:border-white/20"
      >
        <span className="brick size-7 text-[13px]">{name.slice(0, 1)}</span>
        <span className="hidden font-medium text-fg sm:inline">{name}</span>
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="card-game absolute right-0 z-50 mt-3 w-60 p-1.5 text-sm"
          >
            <div className="px-3 py-2.5">
              <p className="text-display font-extrabold text-fg">{name}</p>
              <p className="text-[13px] text-muted">Plan {plan}</p>
            </div>
            <div className="my-1 h-px bg-white/[0.07]" />
            <Link role="menuitem" href={de ? "/de/dashboard/billing" : "/en/dashboard/billing"} className="block rounded-[10px] px-3 py-2 text-fg-2 hover:bg-white/[0.06] hover:text-fg" onClick={() => setOpen(false)}>
              {de ? "Abo verwalten" : "Manage subscription"}
            </Link>
            <form action={signOut}>
              <input type="hidden" name="locale" value={locale} />
              <button role="menuitem" type="submit" className="block w-full rounded-[10px] px-3 py-2 text-left text-fg-2 hover:bg-white/[0.06] hover:text-fg">
                {de ? "Abmelden" : "Log out"}
              </button>
            </form>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
