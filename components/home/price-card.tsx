import Link from "next/link";
import { PRICING_PERKS } from "@/lib/data";

export default function PriceCard() {
  return (
    <div className="price-card">
      <div className="pc-label pixel">PLAN ÚNICO</div>
      <div className="pc-name pixel">JUGADOR VAULT</div>
      <div className="pc-amount">
        <span className="pc-amount-n">$0</span>
        <span className="pc-amount-u">/ SIEMPRE</span>
      </div>
      <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
      <ul className="pc-list">
        {PRICING_PERKS.map((perk) => (
          <li key={perk}>✔ {perk}</li>
        ))}
      </ul>
      <Link
        href="/auth"
        className="btn xl pulse"
        style={{ width: "100%" }}
      >
        EMPEZAR GRATIS →
      </Link>
      <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
      <div className="pc-stamp pixel">
        FREE
        <br />
        PLAY
      </div>
    </div>
  );
}
