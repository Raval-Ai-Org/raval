import type { Metadata } from "next";
import Clients from "@/marketing/components/Clients";
import GlobalMap from "@/marketing/components/global/GlobalMap";
import Testimonials from "@/marketing/components/Testimonials";
import Footer from "@/marketing/components/Footer";
import GlassFilter from "@/marketing/components/GlassFilter";
import Navbar from "@/marketing/components/Navbar";
import PricingMatrix from "@/marketing/components/pricing/PricingMatrix";
import PricingMenu from "@/marketing/components/pricing/PricingMenu";
import PricingPlans from "@/marketing/components/pricing/PricingPlans";
import PricingReveal from "@/marketing/components/pricing/PricingReveal";
import PricingTopups from "@/marketing/components/pricing/PricingTopups";
import "@/marketing/components/pricing/pricing.css";

export const metadata: Metadata = {
  title: "Pricing and plans for AI marketing",
  description:
    "Simple Mellox plans with credits you control. Every plan includes all four marketing brains: brand, audience, competitors and market. Compare plans and get started.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <div className="px relative flex min-h-screen flex-col overflow-x-clip">
      <PricingReveal />

      {/* the navigation floats over the sky */}
      <header className="relative z-50">
        <GlassFilter />
        <Navbar />
      </header>

      <main id="main-content" tabIndex={-1}>
        <PricingPlans />
        <Clients light />
        <PricingMatrix />
        <PricingTopups />
        <PricingMenu />
        {/* Dotted world map: Mellox work flowing between cities in real time */}
        <GlobalMap />
        <Testimonials meadow />
      </main>

      <Footer />
    </div>
  );
}
