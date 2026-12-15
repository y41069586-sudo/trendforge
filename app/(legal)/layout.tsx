import Link from "next/link";
import { Suspense } from "react";
import { Footer } from "@/components/landing/Footer";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

/** Impressum and Datenschutz: plain reading pages with the landing's header mark and footer. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh bg-bg">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
          <Link href="/" aria-label="Zur Startseite">
            <Logo />
          </Link>
          <ButtonLink href="/" variant="secondary" size="sm">
            Zur Startseite
          </ButtonLink>
        </div>
      </header>
      <main>{children}</main>
      <Suspense>
        <Footer home="/" />
      </Suspense>
    </div>
  );
}
