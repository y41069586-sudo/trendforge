"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#so-gehts", label: "So funktioniert's" },
  { href: "#labor", label: "Live-Demo" },
  { href: "#dashboard", label: "Wochenreport" },
  { href: "#preise", label: "Preise" },
  { href: "#faq", label: "FAQ" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {/* Background fades in with opacity only */}
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 border-b border-line bg-bg/70 backdrop-blur-xl transition-opacity duration-300",
          scrolled || open ? "opacity-100" : "opacity-0",
        )}
      />
      <nav className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-[5px] px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-2 md:flex">
          <ButtonLink href="/login" variant="ghost" size="sm">
            Anmelden
          </ButtonLink>
          <ButtonLink href="#preise" size="sm">
            Founding Dev werden
          </ButtonLink>
        </div>
        <button
          className="grid size-10 place-items-center rounded-[5px] text-fg md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Menü"
        >
          <span className="relative block h-3 w-5">
            <span className={cn("absolute inset-x-0 top-0 h-px bg-current transition-transform duration-300", open && "translate-y-1.5 rotate-45")} />
            <span className={cn("absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-300", open && "-translate-y-1.5 -rotate-45")} />
          </span>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="relative border-b border-line bg-bg/95 px-5 pb-6 backdrop-blur-xl md:hidden"
          >
            <ul className="flex flex-col py-2">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={() => setOpen(false)} className="block py-2.5 text-[15px] text-muted hover:text-fg">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <ButtonLink href="/login" variant="secondary" size="md" className="flex-1">
                Anmelden
              </ButtonLink>
              <ButtonLink href="#preise" size="md" className="flex-1" onClick={() => setOpen(false)}>
                Founding Dev werden
              </ButtonLink>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
