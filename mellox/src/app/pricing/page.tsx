import type { Metadata } from "next";
import Clients from "@/components/Clients";
import GlobalMap from "@/components/global/GlobalMap";
import Testimonials from "@/components/Testimonials";
import Footer from "@/components/Footer";
import GlassFilter from "@/components/GlassFilter";
import Navbar from "@/components/Navbar";
import PricingMatrix from "@/components/pricing/PricingMatrix";
import PricingMenu from "@/components/pricing/PricingMenu";
import PricingPlans from "@/components/pricing/PricingPlans";
import PricingReveal from "@/components/pricing/PricingReveal";
import PricingTopups from "@/components/pricing/PricingTopups";
import "@/components/pricing/pricing.css";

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

      <main>
        <PricingPlans />
        <Clients />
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
