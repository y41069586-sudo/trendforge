import { DashboardPreview } from "@/components/landing/DashboardPreview";
import { FaqSection } from "@/components/landing/FaqSection";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Nav } from "@/components/landing/Nav";
import { Pricing } from "@/components/landing/Pricing";
import { Showcase } from "@/components/landing/Showcase";
import { TrendTicker } from "@/components/landing/TrendTicker";
import { Waitlist } from "@/components/landing/Waitlist";
import { trendRisers } from "@/lib/mock/trends";

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <TrendTicker risers={trendRisers} />
        <HowItWorks />
        <Showcase />
        <DashboardPreview />
        <Pricing />
        <FaqSection />
        <Waitlist />
      </main>
      <Footer />
    </>
  );
}
