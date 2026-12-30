// Tipos públicos del juego Asteroides. Sin dependencias de React ni de Next.

export type AsteroidsStatus = "playing" | "dead" | "gameover";

// Lo que el motor comunica a React. Solo se emite cuando algo cambia, no en cada frame.
export interface AsteroidsSnapshot {
  score: number;
  lives: number; // 0..3
  level: number; // empieza en 1
  status: AsteroidsStatus;
}

export interface AsteroidsCallbacks {
  onChange: (snapshot: AsteroidsSnapshot) => void;
  onGameOver: (finalSnapshot: AsteroidsSnapshot) => void;
}

export interface AsteroidsHandle {
  pause: () => void;
  resume: () => void;
  restart: () => void; // nueva partida desde cero
  finish: () => void; // termina la partida actual (botón FIN)
  destroy: () => void; // quita listeners y cancela el requestAnimationFrame
}

// Tamaño de asteroide: 1 pequeño, 2 mediano, 3 grande.
export type AsteroidSize = 1 | 2 | 3;

export interface Point {
  x: number;
  y: number;
}

// Teclas sostenidas, indexadas por `KeyboardEvent.code`.
export type KeyState = Record<string, boolean | undefined>;
