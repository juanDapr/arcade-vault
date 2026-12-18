import Reveal from "@/components/home/reveal";

const PIXELS = Array.from({ length: 24 }, (_, i) => i);

export default function AboutDivider() {
  return (
    <Reveal className="about-divider" ariaHidden>
      <div className="div-bar"></div>
      <div className="div-pixels">
        {PIXELS.map((i) => (
          <span key={i} style={{ animationDelay: i * 80 + "ms" }}></span>
        ))}
      </div>
      <div className="div-bar"></div>
    </Reveal>
  );
}
