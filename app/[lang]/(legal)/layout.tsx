import { getLanguage } from "@/lib/server-language";
import type { Viewport } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/landing/Footer";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

/** Impressum and Datenschutz: plain reading pages with the landing's header mark and footer. */
export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <div className="on-light relative min-h-dvh">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
          <Logo />
          <ButtonLink href={de ? "/de" : "/en"} variant="secondary" size="sm">
            {de ? "Zur Startseite" : "Back to home"}
          </ButtonLink>
        </div>
      </header>
      <main>{children}</main>
      <Suspense>
        <Footer home={de ? "/de" : "/en"} />
      </Suspense>
    </div>
  );
}
