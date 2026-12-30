"use client";

import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  type Ref,
} from "react";
import { createAsteroidsGame } from "@/lib/games/asteroids/engine";
import { H, W } from "@/lib/games/asteroids/constants";
import type {
  AsteroidsHandle,
  AsteroidsSnapshot,
} from "@/lib/games/asteroids/types";

interface AsteroidsGameProps {
  /** Manejador para pausar, reanudar, reiniciar o terminar la partida. */
  ref?: Ref<AsteroidsHandle>;
  onChange: (snapshot: AsteroidsSnapshot) => void;
  onGameOver: (finalSnapshot: AsteroidsSnapshot) => void;
}

/**
 * Monta el motor de Asteroides en un <canvas> de 800×600 lógicos, escalado por CSS.
 * El motor se crea y se destruye con el efecto: con `cacheComponents`, Next oculta la
 * ruta en lugar de desmontarla, así que el efecto puede ejecutarse más de una vez.
 * Cada vez que arranca un motor nuevo emite su estado inicial por `onChange`, y así el
 * HUD del padre vuelve a sincronizarse.
 */
export default function AsteroidsGame({
  ref,
  onChange,
  onGameOver,
}: AsteroidsGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AsteroidsHandle | null>(null);

  // Siempre llaman a la versión más reciente de los callbacks, sin reiniciar el motor.
  const handleChange = useEffectEvent(onChange);
  const handleGameOver = useEffectEvent(onGameOver);

  useImperativeHandle(
    ref,
    () => ({
      pause: () => engineRef.current?.pause(),
      resume: () => engineRef.current?.resume(),
      restart: () => engineRef.current?.restart(),
      finish: () => engineRef.current?.finish(),
      destroy: () => engineRef.current?.destroy(),
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createAsteroidsGame(canvas, {
      onChange: (s) => handleChange(s),
      onGameOver: (s) => handleGameOver(s),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="asteroids-canvas"
      width={W}
      height={H}
      role="img"
      aria-label="Asteroides: pantalla de juego"
    />
  );
}
