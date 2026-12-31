"use client";

import { localized } from "@/lib/language";
import { useLanguage } from "@/lib/use-language";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import {
  IconChart,
  IconHelp,
  IconHome,
  IconSparkle,
  IconTag,
} from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";
import { openWaitlist } from "@/lib/waitlist-ui";

function LanguagePicker() {
  const locale = useLanguage();
  const label = locale === "de" ? "Sprache ändern" : "Change language";
  return (
    <label title={label} className="relative grid size-11 shrink-0 place-items-center rounded-xl text-fg-2 transition-colors hover:bg-white/10 hover:text-accent focus-within:ring-2 focus-within:ring-accent">
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <circle cx="12" cy="12" r="9.5" />
        <ellipse cx="12" cy="12" rx="4" ry="9.5" />
        <path d="M2.5 12h19" />
      </svg>
      <select
        aria-label={label}
        value={locale}
        onChange={(event) => {
          const url = new URL(window.location.href);
          url.pathname = "/" + event.target.value;
          window.location.assign(url);
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      >
        <option value="en" lang="en">English</option>
        <option value="de" lang="de">Deutsch</option>
      </select>
    </label>
  );
}

const LINKSByLanguage = localized((de) => ([
  { href: "#top", label: (de ? "Start" : "Home"), Icon: IconHome },
  { href: "#so-gehts", label: (de ? "So geht's" : "How it works"), Icon: IconChart },
  { href: "#themes", label: "Themes", Icon: IconSparkle },
  { href: "#preise", label: (de ? "Preise" : "Pricing"), Icon: IconTag },
  { href: "#faq", label: "FAQ", Icon: IconHelp },
]));

/** Floating glass nav (Gaming-Look): logo left, pill of links centre, CTA right. */
export function Nav() {
  const locale = useLanguage();
  const de = locale === "de";
  const LINKS = LINKSByLanguage[locale];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#top");

  // "Scrolled" only flips at the top, so React bails out on all other frames.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Active link: watch a thin band at 40 % of the viewport instead of
  // measuring every section on every scroll frame.
  useEffect(() => {
    const sections = LINKS.map((l) =>
      document.querySelector<HTMLElement>(l.href),
    ).filter((el): el is HTMLElement => el !== null);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setActive(`#${e.target.id}`);
      },
      { rootMargin: "-40% 0px -59% 0px" },
    );
    sections.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [LINKS]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        className={cn(
          "relative mx-auto flex h-14 max-w-6xl items-center justify-between rounded-[18px] pr-2 pl-4 transition-[background-color,border-color,box-shadow] duration-300 sm:pl-5",
          scrolled || open
            ? "border-[1.5px] border-(--slab-line) bg-(--bar) shadow-[inset_0_1px_0_var(--slab-light),0_4px_0_var(--hard),0_20px_40px_-24px_rgb(38_70_18/0.35)]"
            : "border-[1.5px] border-transparent",
        )}
      >
        {/* Reading progress (CSS scroll timeline; hidden where unsupported) */}
        <span
          aria-hidden
          className="scroll-progress pointer-events-none absolute inset-x-8 -bottom-px h-px rounded-full bg-[linear-gradient(90deg,transparent,var(--color-accent)_20%,var(--color-accent)_80%,transparent)]"
        />
        <Logo />

        <ul className="hidden items-center gap-1 rounded-[13px] border-[1.5px] border-(--slab-line) bg-(--well) p-1 lg:flex">
          {LINKS.map(({ href, label, Icon }) => {
            const on = active === href;
            return (
              <li key={href}>
                <a
                  href={href}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-[9px] px-3.5 py-2 text-[13.5px] font-semibold transition-colors",
                    on
                      ? "bg-(image:--key) text-fg shadow-[inset_0_1px_0_var(--slab-light),0_2px_0_var(--hard)] [&>svg]:text-accent"
                      : "text-fg-2 hover:text-fg",
                  )}
                >
                  <Icon className="size-[15px]" />
                  {label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <LanguagePicker />
          {/* "Anmelden" is hidden until real accounts exist (Owner, 14.12.2026). */}
          <ButtonLink
            href="#warteliste"
            size="sm"
            className="max-lg:hidden"
            onClick={(e) => {
              e.preventDefault();
              openWaitlist();
            }}
          >
            {de ? "Warteliste beitreten" : "Join Waitlist"}
          </ButtonLink>
        </div>

        <button
          className="grid size-10 place-items-center rounded-[10px] text-fg lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={de ? "Menü" : "Menu"}
        >
          <span className="relative block h-3 w-5">
            <span
              className={cn(
                "absolute inset-x-0 top-0 h-px bg-current transition-transform duration-300",
                open && "translate-y-1.5 rotate-45",
              )}
            />
            <span
              className={cn(
                "absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-300",
                open && "-translate-y-1.5 -rotate-45",
              )}
            />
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
            className="relative mx-auto mt-2 max-w-6xl rounded-[22px] border-[1.5px] border-(--slab-line) bg-bg p-3 shadow-[0_5px_0_var(--hard),0_30px_50px_-24px_rgb(38_70_18/0.4)] lg:hidden"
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
              <ButtonLink
                href="#warteliste"
                size="md"
                className="flex-1"
                onClick={(e) => {
                  e.preventDefault();
                  setOpen(false);
                  openWaitlist();
                }}
              >
                {de ? "Warteliste beitreten" : "Join Waitlist"}
              </ButtonLink>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
