import { DashboardPreview } from "@/components/landing/DashboardPreview";
import { FaqSection } from "@/components/landing/FaqSection";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Manifesto } from "@/components/landing/Manifesto";
import { Nav } from "@/components/landing/Nav";
import { Pricing } from "@/components/landing/Pricing";
import { TrendTicker } from "@/components/landing/TrendTicker";
import { Waitlist } from "@/components/landing/Waitlist";
import { trendRisers } from "@/lib/data/trends";
import { Suspense } from "react";

/*
 * Each section sits in its own Suspense boundary so React hydrates them as
 * separate, interruptible units: the first paint no longer waits for the
 * whole page to hydrate (better LCP/TBT on slow phones).
 */
export default function LandingPage() {
  return (
    <>
      <Nav />
      <main className="relative isolate overflow-x-clip">
        <div aria-hidden className="page-world" />
        <Hero />
        <Suspense><TrendTicker risers={trendRisers} /></Suspense>
        <Suspense><Manifesto /></Suspense>
        <Suspense><HowItWorks /></Suspense>
        <Suspense><DashboardPreview /></Suspense>
        <Suspense><Pricing /></Suspense>
        <Suspense><FaqSection /></Suspense>
        <Suspense><Waitlist /></Suspense>
      </main>
      <Suspense><Footer /></Suspense>
    </>
  );
}
