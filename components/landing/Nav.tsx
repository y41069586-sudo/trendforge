"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { IconChart, IconHelp, IconHome, IconSparkle, IconTag } from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "#top", label: "Start", Icon: IconHome },
  { href: "#so-gehts", label: "So geht's", Icon: IconChart },
  { href: "#themes", label: "Themes", Icon: IconSparkle },
  { href: "#preise", label: "Preise", Icon: IconTag },
  { href: "#faq", label: "FAQ", Icon: IconHelp },
];

/** Floating glass nav (Gaming-Look): logo left, pill of links centre, CTA right. */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#top");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      let current = "#top";
      for (const l of LINKS.slice(1)) {
        const el = document.querySelector(l.href);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) current = l.href;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        className={cn(
          "relative mx-auto flex h-14 max-w-6xl items-center justify-between rounded-full pr-2 pl-4 transition-[background-color,border-color,box-shadow] duration-300 sm:pl-5",
          scrolled || open
            ? "border border-white/10 bg-[#0d1013]/80 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl"
            : "border border-transparent",
        )}
      >
        <Logo />

        <ul className="pill-glass hidden items-center gap-0.5 p-1 lg:flex">
          {LINKS.map(({ href, label, Icon }) => {
            const on = active === href;
            return (
              <li key={href}>
                <a
                  href={href}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors",
                    on ? "bg-accent/15 text-accent shadow-[inset_0_0_0_1px_rgb(166_255_77/0.3)]" : "text-fg-2 hover:text-fg",
                  )}
                >
                  <Icon className="size-[15px]" />
                  {label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-1.5 lg:flex">
          <ButtonLink href="/login" variant="ghost" size="sm">
            Anmelden
          </ButtonLink>
          <ButtonLink href="#preise" size="sm">
            Founding Dev werden
          </ButtonLink>
        </div>

        <button
          className="grid size-10 place-items-center rounded-full text-fg lg:hidden"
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
            className="relative mx-auto mt-2 max-w-6xl rounded-[22px] border border-white/10 bg-[#0d1013]/95 p-3 backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col">
              {LINKS.map(({ href, label, Icon }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-[14px] px-3 py-3 text-[15px] text-fg-2 hover:bg-white/5 hover:text-fg"
                  >
                    <Icon className="text-accent" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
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
