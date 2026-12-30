import {
  H,
  MAX_DT,
  POINTS,
  POWERUP_DROP_CHANCE,
  POWERUP_DURATION,
  POWERUP_GUARANTEED_KILLS,
  RESPAWN_DELAY,
  SAFE_DIST,
  SHIP_COLLISION_FUDGE,
  START_ASTEROIDS,
  START_LIVES,
  W,
} from "./constants";
import { Asteroid, Bullet, Particle, PowerUp, Ship } from "./entities";
import type {
  AsteroidsCallbacks,
  AsteroidsHandle,
  AsteroidsSnapshot,
  AsteroidsStatus,
  KeyState,
} from "./types";
import { dist, rand } from "./utils";

// Teclas del juego: se les evita el comportamiento por defecto (scroll de la página).
const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
]);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * Motor de Asteroides. Todo el estado vive dentro de cada instancia, así que dos
 * montajes seguidos (Strict Mode, Activity) no comparten nada. No dibuja HUD ni
 * pantalla de fin de partida: eso lo hace la plataforma a partir de los callbacks.
 */
export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsHandle {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.error("Asteroides: el navegador no ofrece un contexto 2D.");
    const noop = () => {};
    return {
      pause: noop,
      resume: noop,
      restart: noop,
      finish: noop,
      destroy: noop,
    };
  }

  // ── Entrada ──────────────────────────────────────────────────────────────────
  let keys: KeyState = {};
  let justPressed: KeyState = {};

  const pressed = (code: string): boolean => {
    const val = !!justPressed[code];
    justPressed[code] = false;
    return val;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (isEditable(e.target)) return;
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (paused) return;
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  };
  const onKeyUp = (e: KeyboardEvent) => {
    // Evita que Espacio active un botón enfocado al soltar la tecla.
    if (GAME_KEYS.has(e.code) && !isEditable(e.target)) e.preventDefault();
    keys[e.code] = false;
  };
  const clearKeys = () => {
    keys = {};
    justPressed = {};
  };

  // ── Estado de la partida ─────────────────────────────────────────────────────
  let ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let state: AsteroidsStatus = "playing";
  let deadTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;

  let paused = false;
  let destroyed = false;
  let rafId: number | null = null;
  let lastTime: number | null = null;
  let lastEmitted: AsteroidsSnapshot | null = null;

  const snapshot = (): AsteroidsSnapshot => ({
    score,
    lives,
    level,
    status: state,
  });

  // Solo avisa a React cuando algo cambió, no en cada frame.
  const emit = () => {
    const s = snapshot();
    const p = lastEmitted;
    if (
      p &&
      p.score === s.score &&
      p.lives === s.lives &&
      p.level === s.level &&
      p.status === s.status
    ) {
      return;
    }
    lastEmitted = s;
    callbacks.onChange(s);
  };

  const spawnAsteroids = (count: number) => {
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  };

  const initGame = () => {
    ship = new Ship();
    bullets = [];
    asteroids = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    score = 0;
    lives = START_LIVES;
    level = 1;
    state = "playing";
    deadTimer = 0;
    spawnAsteroids(START_ASTEROIDS);
  };

  const nextLevel = () => {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    ship.reset();
    spawnAsteroids(3 + level);
  };

  const explode = (x: number, y: number, count = 8) => {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  };

  const gameOver = () => {
    state = "gameover";
    emit();
    callbacks.onGameOver(snapshot());
  };

  const killShip = () => {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      gameOver();
    } else {
      state = "dead";
      deadTimer = RESPAWN_DELAY;
    }
  };

  // ── Update ───────────────────────────────────────────────────────────────────
  const updateParticles = (dt: number) => {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  };

  const update = (dt: number) => {
    if (state === "gameover") {
      // La plataforma decide el reinicio; Espacio ya no reinicia.
      updateParticles(dt);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    // Disparar
    if (pressed("Space")) bullets.push(...ship.tryShoot());

    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    particles.forEach((p) => p.update(dt));
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    particles = particles.filter((p) => !p.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala vs asteroide
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= POWERUP_GUARANTEED_KILLS;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);

    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * SHIP_COLLISION_FUDGE) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado (no si la nave acaba de morir)
    if (state === "playing" && asteroids.length === 0) nextLevel();
  };

  // ── Draw ─────────────────────────────────────────────────────────────────────
  const draw = () => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    particles.forEach((p) => p.draw(ctx));
    asteroids.forEach((a) => a.draw(ctx));
    powerUps.forEach((p) => p.draw(ctx));
    bullets.forEach((b) => b.draw(ctx));
    ship.draw(ctx);

    // Único elemento de HUD que se queda en el canvas: el triple disparo.
    if (ship.tripleShot > 0) {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = "15px monospace";
      ctx.fillStyle = "#0ff";
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 14, 26);
    }
  };

  // ── Bucle principal ──────────────────────────────────────────────────────────
  const loop = (ts: number) => {
    rafId = null;
    if (destroyed || paused) return;
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    update(dt);
    draw();
    emit();
    rafId = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    if (destroyed || paused || rafId !== null) return;
    lastTime = null; // evita un salto de dt tras una pausa
    rafId = requestAnimationFrame(loop);
  };

  const stopLoop = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  };

  // ── Manejador público ────────────────────────────────────────────────────────
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearKeys);

  initGame();
  draw();
  emit();
  startLoop();

  return {
    pause() {
      if (destroyed || paused) return;
      paused = true;
      clearKeys();
      stopLoop();
    },
    resume() {
      if (destroyed || !paused) return;
      paused = false;
      clearKeys();
      startLoop();
    },
    restart() {
      if (destroyed) return;
      paused = false;
      clearKeys();
      initGame();
      draw();
      emit();
      stopLoop();
      startLoop();
    },
    finish() {
      if (destroyed || state === "gameover") return;
      explode(ship.x, ship.y, 14);
      ship.dead = true;
      gameOver();
      draw();
    },
    destroy() {
      destroyed = true;
      stopLoop();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
    },
  };
}
