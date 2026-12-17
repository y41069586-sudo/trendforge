import { getLanguage } from "@/lib/server-language";
import { DashboardPreview } from "@/components/landing/DashboardPreview";
import { GameModesSection } from "@/components/landing/GameModesSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Nav } from "@/components/landing/Nav";
import { Pricing } from "@/components/landing/Pricing";
import { TrendTicker } from "@/components/landing/TrendTicker";
import { Waitlist } from "@/components/landing/Waitlist";
import { WaitlistDock } from "@/components/landing/WaitlistDock";
import { trendRisers as trendRisersByLanguage } from "@/lib/data/trends";
import { Suspense } from "react";

/*
 * Each section sits in its own Suspense boundary so React hydrates them as
 * separate, interruptible units: the first paint no longer waits for the
 * whole page to hydrate (better LCP/TBT on slow phones).
 */
export default async function LandingPage() {
  const locale = await getLanguage();
  const trendRisers = trendRisersByLanguage[locale];
  return (
    <>
      <Nav />
      <main className="relative isolate">
        <div aria-hidden className="page-world" />
        {/* No overflow clip around the report: a clipping ancestor makes the
            sticky phone shake on iOS Safari. */}
        <div className="overflow-x-clip">
          <Hero />
          <Suspense><TrendTicker risers={trendRisers} /></Suspense>
          <Suspense><HowItWorks /></Suspense>
          <Suspense><GameModesSection /></Suspense>
        </div>
        <Suspense><DashboardPreview /></Suspense>
        <div className="overflow-x-clip">
          <Suspense><Pricing /></Suspense>
          <Suspense><FaqSection /></Suspense>
          <Suspense><Waitlist /></Suspense>
        </div>
      </main>
      <Suspense><Footer /></Suspense>
      <WaitlistDock />
    </>
  );
}
