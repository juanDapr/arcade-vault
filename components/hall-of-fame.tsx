"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { GAMES, REAL_GAME_IDS } from "@/lib/data";
import {
  EMPTY_SCORES,
  getScoresSnapshot,
  subscribeScores,
  type ScoreEntry,
} from "@/lib/scores";

const INITIAL_TAB = "rocas";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("es-ES");
}

// Datos de un puesto del podio; «—» si el puesto está libre.
function slot(entry: ScoreEntry | undefined) {
  return {
    name: entry?.name ?? "—",
    score: entry ? entry.score.toLocaleString("es-ES") : "—",
    date: entry ? formatDate(entry.date) : "—",
  };
}

export default function HallOfFame() {
  const [tab, setTab] = useState(INITIAL_TAB);
  // En el servidor y en la hidratación la lista está vacía; el cliente lee
  // localStorage después, sin errores de hidratación.
  const rows = useSyncExternalStore(
    subscribeScores,
    () => getScoresSnapshot(tab),
    () => EMPTY_SCORES,
  );
  const first = slot(rows[0]);
  const second = slot(rows[1]);
  const third = slot(rows[2]);
  const game = GAMES.find((g) => g.id === tab) ?? GAMES[0];
  const isReal = REAL_GAME_IDS.has(tab);

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="hall-empty">
          <p className="msg">
            {isReal
              ? "SIN PUNTUACIONES"
              : "ESTE JUEGO AÚN NO GUARDA PUNTUACIONES"}
          </p>
          <Link
            href={isReal ? `/juegos/${tab}/jugar` : `/juegos/${tab}`}
            className="btn lg"
          >
            {isReal ? `JUGAR ${game.title}` : `VER ${game.title}`}
          </Link>
        </div>
      ) : (
        <>
          <div className="podium">
            <div className="podium-slot silver">
              <div className="rank-num">02</div>
              <div className="name">{second.name}</div>
              <div className="score">{second.score}</div>
              <div className="date">{second.date}</div>
            </div>
            <div className="podium-slot gold">
              <div
                className="pixel"
                style={{
                  fontSize: 9,
                  color: "var(--gold)",
                  letterSpacing: "0.18em",
                }}
              >
                CAMPEÓN
              </div>
              <div className="rank-num" style={{ fontSize: 36, marginTop: 4 }}>
                01
              </div>
              <div className="name">{first.name}</div>
              <div className="score" style={{ fontSize: 20 }}>
                {first.score}
              </div>
              <div className="date">{first.date}</div>
            </div>
            <div className="podium-slot bronze">
              <div className="rank-num">03</div>
              <div className="name">{third.name}</div>
              <div className="score">{third.score}</div>
              <div className="date">{third.date}</div>
            </div>
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>NIV.</div>
              <div>FECHA</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={r.date + r.name + i}
                className={
                  "tr" +
                  (i === 0
                    ? " top1"
                    : i === 1
                      ? " top2"
                      : i === 2
                        ? " top3"
                        : "")
                }
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(i + 1).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{r.score.toLocaleString("es-ES")}</div>
                <div className="lv">{String(r.level).padStart(2, "0")}</div>
                <div className="dt">{formatDate(r.date)}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/biblioteca" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
