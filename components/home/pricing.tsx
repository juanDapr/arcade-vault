import PriceCard from "./price-card";
import PricingFaq from "./pricing-faq";
import Reveal from "./reveal";
import SectionHead from "./section-head";

export default function Pricing() {
  return (
    <Reveal className="home-section">
      <SectionHead kicker="// 04" neon="green" title="PRECIOS" />
      <div className="pricing-grid">
        <PriceCard />
        <PricingFaq />
      </div>
    </Reveal>
  );
}
