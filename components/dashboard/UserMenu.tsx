"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function UserMenu({ name, plan }: { name: string; plan: string }) {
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
        className="flex items-center gap-2.5 rounded-[5px] border border-line py-1 pr-3 pl-1 text-sm transition-colors hover:border-line-strong"
      >
        <span className="grid size-7 place-items-center rounded-[5px] bg-gradient-to-br from-accent to-accent-2 text-xs font-semibold text-[#0a0f04]">
          {name.slice(0, 1)}
        </span>
        <span className="hidden text-fg sm:inline">{name}</span>
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="glass absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-lg bg-bg-raised/95 p-1.5 text-sm"
          >
            <div className="px-3 py-2">
              <p className="text-fg">{name}</p>
              <p className="text-xs text-muted">Plan: {plan}</p>
            </div>
            <div className="my-1 h-px bg-line" />
            <Link href="/dashboard/billing" className="block rounded-lg px-3 py-2 text-muted hover:bg-white/[0.05] hover:text-fg" onClick={() => setOpen(false)}>
              Abo verwalten
            </Link>
            <Link href="/" className="block rounded-lg px-3 py-2 text-muted hover:bg-white/[0.05] hover:text-fg">
              Abmelden
            </Link>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
