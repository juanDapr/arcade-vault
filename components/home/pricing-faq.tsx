import { PRICING_FAQ } from "@/lib/data";

export default function PricingFaq() {
  return (
    <div className="pricing-faq">
      {PRICING_FAQ.map((item) => (
        <div key={item.q} className="faq-item">
          <div className="faq-q pixel">{item.q}</div>
          <div className="faq-a">{item.a}</div>
        </div>
      ))}
    </div>
  );
}
