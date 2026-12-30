"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import AsteroidsGame from "@/components/games/asteroids-game";
import type {
  AsteroidsHandle,
  AsteroidsSnapshot,
} from "@/lib/games/asteroids/types";
import { getBestScore, saveScore, subscribeScores } from "@/lib/scores";

const LIVES = 3;
const POINTS_PER_LEVEL = 2500;

// Juegos con motor real. Los demás siguen con la simulación de puntaje.
const REAL_GAMES: ReadonlySet<string> = new Set(["rocas"]);

export default function GamePlayer({
  gameId,
  gameTitle,
}: {
  gameId: string;
  gameTitle: string;
}) {
  const isReal = REAL_GAMES.has(gameId);
  const gameRef = useRef<AsteroidsHandle>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [realLevel, setRealLevel] = useState(1);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [name, setName] = useState("INVITADO");
  const [saved, setSaved] = useState(false);
  // Récord local del juego. En el servidor y en la hidratación vale 0, y el cliente
  // lo lee de localStorage después, sin errores de hidratación.
  const best = useSyncExternalStore(
    subscribeScores,
    () => (isReal ? getBestScore(gameId) : 0),
    () => 0,
  );
  // Récord que había al terminar la partida, para decidir «NUEVO RÉCORD».
  const [prevBest, setPrevBest] = useState(0);
  const newRecord = isReal && score > 0 && score > prevBest;

  const level = isReal ? realLevel : 1 + Math.floor(score / POINTS_PER_LEVEL);

  // Simulación: el puntaje sube solo. Math.random solo se usa dentro del intervalo,
  // nunca en el render inicial, para evitar errores de hidratación.
  useEffect(() => {
    if (isReal || over || paused) return;
    const t = setInterval(
      () => setScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [isReal, over, paused]);

  // Con cacheComponents, Next oculta la ruta en lugar de desmontarla: el motor se destruye
  // y se crea uno nuevo al volver. Al ocultarse se reinicia el estado de la interfaz.
  useLayoutEffect(() => {
    if (!isReal) return;
    return () => {
      setPaused(false);
      setOver(false);
      setSaved(false);
    };
  }, [isReal]);

  const handleChange = (s: AsteroidsSnapshot) => {
    setScore(s.score);
    setLives(s.lives);
    setRealLevel(s.level);
  };

  const handleGameOver = (s: AsteroidsSnapshot) => {
    handleChange(s);
    setPrevBest(best);
    setPaused(false);
    setOver(true);
  };

  const save = () => {
    if (isReal) {
      saveScore(gameId, {
        name: name.trim() || "INVITADO",
        score,
        level,
        date: new Date().toISOString(),
      });
    }
    // En los juegos simulados el guardado sigue siendo solo visual (spec 01).
    setSaved(true);
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    if (isReal) {
      if (next) gameRef.current?.pause();
      else gameRef.current?.resume();
    }
  };

  const finish = () => {
    if (isReal) gameRef.current?.finish();
    else setOver(true);
  };

  const restart = () => {
    if (isReal) gameRef.current?.restart();
    setLives(LIVES);
    setRealLevel(1);
    setScore(0);
    setPaused(false);
    setOver(false);
    setSaved(false);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">
              {"♥ ".repeat(isReal ? lives : LIVES).trim() || "—"}
            </div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
          {isReal && (
            <div className="hud-stat">
              <div className="l">Récord</div>
              <div className="v" style={{ color: "var(--yellow)" }}>
                {best.toLocaleString("es-ES")}
              </div>
            </div>
          )}
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={(e) => {
              togglePause();
              // Evita que Espacio vuelva a activar el botón mientras se juega.
              if (isReal) e.currentTarget.blur();
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button type="button" className="btn magenta" onClick={finish}>
            FIN
          </button>
          <Link href={`/juegos/${gameId}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isReal ? (
            <AsteroidsGame
              ref={gameRef}
              onChange={handleChange}
              onGameOver={handleGameOver}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{gameTitle} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {isReal && (
        <div className="controls-legend">
          <span>
            <kbd>←</kbd>
            <kbd>→</kbd>Girar
          </span>
          <span>
            <kbd>↑</kbd>Propulsar
          </span>
          <span>
            <kbd>ESPACIO</kbd>Disparar
          </span>
        </div>
      )}

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {newRecord && (
              <div
                className="pixel neon-yellow"
                style={{ fontSize: 12, marginBottom: 14 }}
              >
                ★ NUEVO RÉCORD ★
              </div>
            )}
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value.toUpperCase().slice(0, 10))
                  }
                  placeholder="TUS INICIALES"
                />
                <button type="button" className="btn yellow" onClick={save}>
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/biblioteca" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
