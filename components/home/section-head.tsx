interface SectionHeadProps {
  kicker: string;
  neon: "cyan" | "magenta" | "yellow" | "green";
  title: string;
}

export default function SectionHead({ kicker, neon, title }: SectionHeadProps) {
  return (
    <div className="section-head">
      <div className={"kicker pixel neon-" + neon}>{kicker}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}
