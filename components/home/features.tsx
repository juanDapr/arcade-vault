import { HOME_FEATURES } from "@/lib/data";
import FeatureIcon from "./feature-icon";
import Reveal from "./reveal";
import SectionHead from "./section-head";

export default function Features() {
  return (
    <Reveal className="home-section">
      <SectionHead kicker="// 01" neon="magenta" title="¿POR QUÉ ARCADE VAULT?" />
      <div className="feature-grid">
        {HOME_FEATURES.map((f, i) => (
          <div
            key={f.title}
            className={"feature-card " + f.color}
            style={{ transitionDelay: i * 80 + "ms" }}
          >
            <FeatureIcon kind={f.icon} />
            <div className="ft-title pixel">{f.title}</div>
            <div className="ft-desc">{f.desc}</div>
          </div>
        ))}
      </div>
    </Reveal>
  );
}
