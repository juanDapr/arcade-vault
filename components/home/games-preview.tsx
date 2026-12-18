import Link from "next/link";
import { GAMES } from "@/lib/data";
import Reveal from "./reveal";
import SectionHead from "./section-head";

export default function GamesPreview() {
  return (
    <Reveal className="home-section">
      <SectionHead kicker="// 02" neon="cyan" title="JUEGOS DISPONIBLES AHORA" />
      <div className="mini-rail">
        {GAMES.slice(0, 6).map((g) => (
          <Link
            key={g.id}
            href={"/juegos/" + g.id}
            className="mini-card"
            style={{ display: "block" }}
          >
            <div className="mini-cover">
              <div className={"cover-bg " + g.cover}></div>
            </div>
            <div className="mini-meta">
              <div className="mini-title">{g.title}</div>
              <div className="mini-cat">{g.cat}</div>
            </div>
          </Link>
        ))}
      </div>
      <div style={{ textAlign: "center", marginTop: 24 }}>
        <Link href="/biblioteca" className="btn lg">
          VER TODOS LOS JUEGOS →
        </Link>
      </div>
    </Reveal>
  );
}
