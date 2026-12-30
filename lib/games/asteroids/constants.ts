// Constantes del juego, copiadas tal cual de references/started_games/02-asteroids/game.js.

// Tamaño lógico del canvas (la física usa estas coordenadas; el CSS lo escala).
export const W = 800;
export const H = 600;

// Asteroides: arreglos indexados por tamaño (1, 2, 3). El índice 0 no se usa.
export const RADII = [0, 16, 30, 50] as const;
export const SPEEDS = [0, 85, 55, 32] as const;
export const POINTS = [0, 100, 50, 20] as const;

// Power-up de triple disparo.
export const POWERUP_DROP_CHANCE = 0.15;
export const POWERUP_DURATION = 5;
export const POWERUP_TTL = 12;
export const POWERUP_RADIUS = 12;
export const POWERUP_GUARANTEED_KILLS = 5;
export const TRIPLE_SPREAD = 0.18;

// Bala.
export const BULLET_SPEED = 520;
export const BULLET_TTL = 1.1;
export const BULLET_RADIUS = 2;

// Nave.
export const SHIP_RADIUS = 12;
export const SHIP_ROT = 3.5; // rad/s
export const SHIP_THRUST = 260; // px/s²
export const SHIP_DRAG = 0.987;
export const SHIP_NOSE = 21;
export const SHIP_SHOOT_COOLDOWN = 0.2;
export const SHIP_INVINCIBLE = 3;
export const SHIP_COLLISION_FUDGE = 0.82;

// Partida.
export const START_LIVES = 3;
export const START_ASTEROIDS = 4;
export const RESPAWN_DELAY = 2;
export const SAFE_DIST = 130;

// Bucle: tope de dt para evitar saltos tras perder el foco de la pestaña.
export const MAX_DT = 0.05;
