// Puntuaciones locales por juego, guardadas en localStorage. Solo para código cliente.
// Nunca lanza: si localStorage no está disponible o el valor está dañado, trabaja en memoria.

export interface ScoreEntry {
  name: string; // 1..10 caracteres en mayúsculas, como el input del modal
  score: number;
  level: number;
  date: string; // ISO 8601
}

export const MAX_LOCAL_SCORES = 5;

export function scoresKey(gameId: string): string {
  return `arcade-vault:scores:v1:${gameId}`;
}

function isScoreEntry(v: unknown): v is ScoreEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.name === "string" &&
    typeof e.score === "number" &&
    Number.isFinite(e.score) &&
    typeof e.level === "number" &&
    Number.isFinite(e.level) &&
    typeof e.date === "string"
  );
}

export function loadScores(gameId: string): ScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(scoresKey(gameId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isScoreEntry)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_LOCAL_SCORES);
  } catch {
    return [];
  }
}

/** Lista vacía compartida: snapshot del servidor y valor sin datos. */
export const EMPTY_SCORES: readonly ScoreEntry[] = [];

const snapshotCache = new Map<
  string,
  { raw: string | null; entries: readonly ScoreEntry[] }
>();

/**
 * Top local de un juego para useSyncExternalStore. Devuelve la misma referencia
 * mientras el valor crudo de localStorage no cambie (loadScores crea un arreglo
 * nuevo en cada llamada, y eso provocaría un bucle de renders).
 */
export function getScoresSnapshot(gameId: string): readonly ScoreEntry[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(scoresKey(gameId));
  } catch {
    raw = null;
  }
  const cached = snapshotCache.get(gameId);
  if (cached && cached.raw === raw) return cached.entries;
  const loaded = loadScores(gameId);
  const entries = loaded.length > 0 ? loaded : EMPTY_SCORES;
  snapshotCache.set(gameId, { raw, entries });
  return entries;
}

// Avisa a los componentes suscritos (misma pestaña) de que cambió algún top.
const listeners = new Set<() => void>();

export function subscribeScores(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange); // cambios desde otras pestañas
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveScore(gameId: string, entry: ScoreEntry): ScoreEntry[] {
  const next = [...loadScores(gameId), entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_LOCAL_SCORES);
  try {
    window.localStorage.setItem(scoresKey(gameId), JSON.stringify(next));
  } catch {
    // Modo privado, cuota llena o almacenamiento bloqueado: se devuelve la lista en memoria.
  }
  listeners.forEach((fn) => fn());
  return next;
}

/** Mejor puntuación local de un juego, o 0 si no hay ninguna. */
export function getBestScore(gameId: string): number {
  return loadScores(gameId)[0]?.score ?? 0;
}
