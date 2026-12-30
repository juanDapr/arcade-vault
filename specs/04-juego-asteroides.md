# SPEC 04 — Juego Asteroides jugable en `/juegos/rocas/jugar`

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-30
> **Objetivo:** Portar el juego de `references/started_games/02-asteroids/` a TypeScript y montarlo como el juego real de la entrada `rocas`, con el HUD, la pausa y el modal de fin de partida de la plataforma y un top 5 local en `localStorage`.

---

## Por qué existe este spec

Hasta ahora `GamePlayer` simula todas las partidas: un `setInterval` sube el puntaje y la «arena» es un dibujo de CSS. Este es el primer juego de verdad. Fija además el patrón para los siguientes: un motor sin dependencias de React en `lib/games/`, un componente cliente que lo monta y una pieza de `GamePlayer` que decide si hay juego real o simulación.

El original (`game.js`, 510 líneas) no se puede pegar tal cual. Usa variables globales, lee `document.getElementById("canvas")` al cargar, registra listeners en `window` que nunca quita y dibuja su propio HUD y su pantalla de «GAME OVER». Nada de eso convive con React ni con el HUD de la plataforma.

---

## Alcance

**Dentro:**

- Portar `game.js` a TypeScript en `lib/games/asteroids/`, sin globales: `Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle`, la lógica de niveles, el triple disparo y la física tal cual (800×600 lógico, envoltura toroidal, `RADII`, `SPEEDS`, `POINTS`, tope de `dt` en 50 ms).
- Un motor `createAsteroidsGame(canvas, callbacks)` que devuelve un manejador con `pause`, `resume`, `restart`, `finish` y `destroy`.
- Componente cliente `components/games/asteroids-game.tsx` con el `<canvas>`, el ciclo de vida del motor y la limpieza de listeners y del `requestAnimationFrame`.
- Conectar el juego a `GamePlayer` solo para `gameId === "rocas"`: puntuación, vidas y nivel reales en el HUD, `PAUSA`/`REANUDAR`, `FIN` y el modal «FIN DEL JUEGO» al quedarse sin vidas.
- Escalado del canvas por CSS: 800×600 lógico, ancho 100 % del `.crt-screen` y relación 4:3.
- Aspecto vectorial original: trazos blancos sobre negro y power-up cian, sin cambios de arte.
- Se retira del canvas el HUD (SCORE, NIVEL, vidas) y el overlay «GAME OVER». Se conserva en el canvas solo el indicador del triple disparo (`3x 4.2s`), que la plataforma no tiene.
- Solo teclado: flechas izquierda/derecha para girar, flecha arriba para propulsar y Espacio para disparar. Se evita el scroll de la página con esas teclas mientras se juega y se muestra una leyenda de controles bajo el CRT.
- Persistencia local: top 5 por juego en `localStorage`, clave `arcade-vault:scores:v1:rocas`. «GUARDAR PUNTUACIÓN» escribe de verdad.
- Nueva estadística «Récord» en el HUD y aviso «NUEVO RÉCORD» en el modal si se supera la mejor puntuación local.
- Ajustar `rocas.long` en `lib/data.ts` para quitar la mención a los OVNIs, que el juego no tiene.
- Los otros 7 juegos conservan la simulación actual de `GamePlayer`.

**Fuera de alcance (para specs futuros):**

- Controles táctiles o gamepad.
- Sonido y música.
- OVNIs u otros enemigos. El juego es el original, sin añadidos.
- Mostrar las puntuaciones locales en `/salon` o en la ficha del juego. El Salón de la Fama sigue con datos mock.
- Backend, sesión real o puntuaciones globales.
- Convertir los otros 7 juegos.
- Soporte de pantallas de alta densidad (escalar el canvas por `devicePixelRatio`).
- Pausa automática al perder el foco de la pestaña.
- Cambiar el aspecto, la paleta o la física del juego original.
- Tests automatizados (el repo no tiene runner configurado).
- Metadata específica por página (se mantiene la de `layout.tsx`).

---

## Modelo de datos

Estructuras nuevas, todas en memoria salvo `ScoreEntry`.

En `lib/games/asteroids/types.ts`:

```ts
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
```

En `lib/scores.ts` (genérico, reutilizable por los siguientes juegos):

```ts
export interface ScoreEntry {
  name: string; // 1..10 caracteres en mayúsculas, como el input actual
  score: number;
  level: number;
  date: string; // ISO 8601
}

export const MAX_LOCAL_SCORES = 5;
export function scoresKey(gameId: string): string; // "arcade-vault:scores:v1:{gameId}"
export function loadScores(gameId: string): ScoreEntry[];
export function saveScore(gameId: string, entry: ScoreEntry): ScoreEntry[];
```

Convenciones:

- Coordenadas con origen arriba a la izquierda, velocidades en píxeles por segundo, tal cual el original.
- El estado de la partida vive dentro del motor, no en variables de módulo, para que dos montajes seguidos (React Strict Mode) no compartan nada.
- `loadScores` devuelve `[]` si la clave no existe, el JSON está dañado, el valor no es un arreglo o `localStorage` lanza una excepción.
- `saveScore` ordena por `score` descendente, conserva los 5 primeros y devuelve la lista resultante. Si `localStorage` falla, devuelve la lista en memoria sin lanzar.
- El «Récord» es `loadScores("rocas")[0]?.score ?? 0`. `localStorage` solo se lee tras el montaje (en un efecto), nunca durante el render, para evitar errores de hidratación.
- Los números se formatean con `toLocaleString("es-ES")`, igual que en las specs 01 y 02.
- `onChange` solo se dispara cuando cambian `score`, `lives`, `level` o `status`.
- El motor no usa `Math.random` ni `performance.now` al importarse, solo tras `createAsteroidsGame`, que se llama desde un efecto.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable.

1. **Leer la documentación de Next.js.** Revisar en `node_modules/next/dist/docs/` cómo se escriben los componentes cliente que usan `useEffect`, `useRef` y APIs del navegador, y cómo interactúa `cacheComponents` con una ruta estática que monta un componente cliente. Sin cambios de código.
2. **Tipos, constantes y utilidades.** Crear `lib/games/asteroids/types.ts`, `constants.ts` (`W`, `H`, `RADII`, `SPEEDS`, `POINTS`, valores de power-up y de disparo) y `utils.ts` (`wrap`, `dist`, `rand`, `randInt`). Prueba manual: `npm run lint` pasa.
3. **Entidades.** Crear `lib/games/asteroids/entities.ts` con `Bullet`, `Asteroid`, `PowerUp`, `Ship` y `Particle`. Cada una recibe el estado de teclas o el contexto de dibujo como parámetro en lugar de leer globales. Prueba manual: `npm run lint` y `npx tsc --noEmit` pasan.
4. **Motor.** Crear `lib/games/asteroids/engine.ts` con `createAsteroidsGame(canvas, callbacks)`: estado interno, `update`, `draw`, bucle con `requestAnimationFrame`, teclado en `window` y el `AsteroidsHandle`. Se omiten el HUD y el overlay del original. El estado `gameover` no acepta Espacio para reiniciar. Los listeners llaman a `preventDefault` en las flechas y Espacio solo si el foco no está en un `input` ni `textarea`, y se vacía el estado de teclas al perder el foco de la ventana. Prueba manual: `npm run lint` pasa.
5. **Componente del canvas y CSS.** Crear `components/games/asteroids-game.tsx` (cliente): `<canvas width={800} height={600}>`, un efecto que llama a `createAsteroidsGame` y a `destroy` al desmontar, y un `ref` con el manejador que se expone al padre. Añadir a `app/globals.css` la clase del canvas (`width: 100%`, `aspect-ratio: 4 / 3`, `display: block`) y la leyenda de controles. Prueba manual: `npm run build` pasa y ninguna pantalla existente cambia.
6. **Conectar `GamePlayer` para `rocas`.** En `components/game-player.tsx`, para `gameId === "rocas"` reemplazar `.game-arena` por `AsteroidsGame`, alimentar `score`, `lives` y `level` del HUD con el `AsteroidsSnapshot`, desactivar el `setInterval` simulado, y conectar `PAUSA`/`REANUDAR`, `FIN` y `JUGAR DE NUEVO` al manejador. `onGameOver` abre el modal «FIN DEL JUEGO». El resto de juegos mantiene su comportamiento actual. Prueba manual: `/juegos/rocas/jugar` se juega y `/juegos/caida/jugar` sigue con la simulación.
7. **Persistencia local.** Crear `lib/scores.ts`. En `GamePlayer`, leer el récord tras el montaje y mostrarlo como estadística «Récord» en el HUD. «GUARDAR PUNTUACIÓN» llama a `saveScore` con el nombre, la puntuación y el nivel. El modal muestra «NUEVO RÉCORD» cuando la puntuación supera el récord previo. Prueba manual: guardar, recargar la página y comprobar que el récord se conserva.
8. **Textos del catálogo.** En `lib/data.ts`, reescribir `rocas.long` sin mencionar OVNIs. Prueba manual: `/juegos/rocas` muestra la nueva descripción.
9. **Revisión final.** Jugar una partida completa en `/juegos/rocas/jugar`, probar a 840 px, comprobar en la consola que no hay avisos de hidratación y ejecutar `npm run lint` y `npm run build`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/juegos/rocas/jugar`.
- [ ] `/juegos/rocas/jugar` muestra el canvas con la nave en el centro y 4 asteroides grandes al empezar.
- [ ] Las flechas izquierda y derecha giran la nave, la flecha arriba la propulsa y Espacio dispara, sin que la página haga scroll.
- [ ] Un disparo que destruye un asteroide grande suma 20 puntos, uno mediano 50 y uno pequeño 100, y el HUD de la plataforma lo refleja.
- [ ] Un asteroide grande o mediano destruido se divide en 2 asteroides del tamaño inferior; uno pequeño desaparece sin dividirse.
- [ ] Al destruir todos los asteroides el nivel sube en 1 y aparecen `3 + nivel` asteroides grandes.
- [ ] Chocar con un asteroide resta una vida, y la nave reaparece tras 2 segundos con 3 segundos de invencibilidad parpadeante.
- [ ] El HUD de la plataforma muestra los corazones de las vidas restantes, el nivel con dos dígitos y la puntuación con formato `es-ES`.
- [ ] El canvas no dibuja SCORE, NIVEL, vidas ni «GAME OVER». Con el power-up activo dibuja solo `3x {segundos}s`.
- [ ] Recoger el power-up activa el triple disparo durante 5 segundos.
- [ ] «PAUSA» detiene la nave, los asteroides y los temporizadores, y muestra «EN PAUSA». «REANUDAR» continúa sin saltos bruscos de posición.
- [ ] Al quedarse sin vidas aparece el modal «FIN DEL JUEGO» con la puntuación real, y Espacio no reinicia la partida detrás del modal.
- [ ] «FIN» termina la partida en curso y abre el modal con la puntuación actual.
- [ ] «JUGAR DE NUEVO» empieza una partida desde cero con puntuación 0, 3 vidas y nivel 1.
- [ ] En el campo de iniciales del modal se pueden escribir espacios y flechas sin que el juego los intercepte.
- [ ] «GUARDAR PUNTUACIÓN» escribe en `localStorage` la clave `arcade-vault:scores:v1:rocas`, con un máximo de 5 entradas ordenadas de mayor a menor.
- [ ] Tras guardar y recargar, la estadística «Récord» del HUD muestra la mejor puntuación guardada.
- [ ] Si la puntuación supera el récord, el modal muestra «NUEVO RÉCORD».
- [ ] Con `localStorage` bloqueado o con un valor dañado en la clave, la página no se rompe y el récord es 0.
- [ ] Salir de `/juegos/rocas/jugar` con «SALIR» y volver no deja dos bucles de juego activos (la nave no acelera ni dispara el doble).
- [ ] Con ancho ≤ 840 px el canvas se escala sin scroll horizontal y mantiene la relación 4:3.
- [ ] `/juegos/caida/jugar` y los demás juegos siguen con la simulación de puntuación y sus botones actuales.
- [ ] `/juegos/rocas` muestra una descripción larga sin la palabra «OVNI».
- [ ] `lib/games/asteroids/` no importa `react` ni `next`.

---

## Decisiones

- **Sí:** reutilizar la entrada `rocas`. Ya existe como «asteroides» en el catálogo, con portada (`cover-rocas`) y rutas; duplicarla dejaría dos entradas para el mismo juego.
- **No:** crear `asteroides` nuevo ni dejar `rocas` con una descripción falsa. Se corrige la descripción en lugar de añadir OVNIs fuera de alcance.
- **Sí:** portar a TypeScript en `lib/games/asteroids/` sin globales. Permite limpiar listeners al navegar, tipar el contrato con React y repetir el patrón en los siguientes juegos.
- **No:** copiar `game.js` a `public/` con `<script>`. Usa globales y `getElementById`, y no limpia sus listeners al cambiar de ruta.
- **No:** `<iframe>` del `index.html` original. Sin `postMessage` no se puede leer el puntaje ni pausar desde la plataforma.
- **Sí:** el motor sin React y el componente cliente delgado. Separa la lógica del juego (probable de reutilizar) del ciclo de vida de React.
- **Sí:** el HUD, la pausa y el modal los dibuja la plataforma. Un solo HUD en pantalla y el estilo de `GamePlayer` se mantiene.
- **Sí:** conservar en el canvas el indicador `3x Ns`. Es información de juego que el HUD de la plataforma no tiene; sin él el jugador no sabría cuánto le queda del power-up.
- **No:** añadir una estadística de «Potenciador» al HUD de React. Obligaría a emitir un valor que cambia en cada frame.
- **Sí:** canvas 800×600 lógico escalado por CSS. La física no cambia y se ve bien en móvil y escritorio.
- **No:** canvas del tamaño del contenedor. Cambiaría `W` y `H` y con ello el balance del juego.
- **No:** escalar por `devicePixelRatio`. Es una mejora de nitidez que se puede añadir después sin tocar la lógica.
- **Sí:** aspecto vectorial original. Ya encaja con el marco CRT y no es parte de este trabajo rediseñarlo.
- **Sí:** solo teclado, como el original, con leyenda de controles. El táctil es otra superficie de UI y de pruebas.
- **Sí:** `preventDefault` solo si el foco no está en un `input` o `textarea`. Sin esa excepción no se podrían escribir las iniciales en el modal.
- **Sí:** `localStorage` con un top 5 por juego y clave versionada `v1`. Es lo que se eligió frente a guardar solo la mejor puntuación, y el sufijo `:v1` deja migrar el formato.
- **Sí:** `lib/scores.ts` genérico, con `gameId` como parámetro. Los siguientes juegos lo reutilizan sin cambios.
- **No:** mostrar las puntuaciones locales en `/salon`. Obliga a mezclar datos locales con los mock y a leer `localStorage` en una página de la spec 01.
- **Sí:** el récord se lee solo tras el montaje. Evita diferencias entre el HTML del servidor y el del cliente.
- **Sí:** el estado `gameover` del motor ya no reinicia con Espacio. El reinicio lo decide la plataforma con «JUGAR DE NUEVO», y así Espacio no reinicia detrás del modal.
- **Sí:** `onChange` solo ante cambios. Emitirlo en cada frame provocaría 60 renders por segundo del reproductor.
- **Sí:** los otros 7 juegos siguen con la simulación. Cambiarlos es otro trabajo y alteraría las pantallas de la spec 01.

---

## Riesgos

| Riesgo                                                                                                      | Mitigación                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React Strict Mode monta el efecto dos veces en desarrollo y deja dos bucles o dos juegos de listeners       | El efecto devuelve `destroy`, que cancela el `requestAnimationFrame` y quita los listeners. El estado vive dentro de cada instancia del motor.            |
| Las flechas y Espacio desplazan la página, o bien se bloquean al escribir las iniciales                     | `preventDefault` solo cuando el foco no está en un `input` o `textarea`. Se prueba en el modal.                                                           |
| Teclas «pegadas» al cambiar de ventana o al abrir el modal                                                  | El motor vacía el estado de teclas en `blur` y en `pause`.                                                                                                |
| Un salto de `dt` al reanudar tras la pausa teletransporta objetos                                           | Al reanudar se reinicia la marca de tiempo del bucle; se mantiene el tope de 50 ms.                                                                       |
| `localStorage` bloqueado, lleno o con JSON dañado                                                           | `loadScores` y `saveScore` capturan las excepciones y trabajan en memoria. Nunca lanzan.                                                                  |
| Avisos de hidratación por leer `localStorage` en el render                                                  | Solo se lee dentro de un efecto, tras el montaje. El primer render muestra récord 0.                                                                      |
| 60 renders por segundo del reproductor por emitir el estado en cada frame                                   | `onChange` solo se dispara cuando cambian `score`, `lives`, `level` o `status`.                                                                           |
| Las reglas de lint de React 19 rechazan escribir `ref` durante el render o llamar a `setState` en un efecto | El manejador se guarda en un `ref` desde el efecto. Los valores del HUD llegan por el callback, no por un efecto. El paso 5 lo revisa con `npm run lint`. |
| Los asteroides y la nave se ven borrosos en pantallas de alta densidad                                      | Aceptado y fuera de alcance. Queda como mejora para una spec futura.                                                                                      |
| Cambios en componentes cliente y `cacheComponents` en Next 16 respecto a lo conocido                        | El paso 1 obliga a leer la documentación local antes de escribir código.                                                                                  |

---

## Qué **no** está en este spec

- Controles táctiles o gamepad.
- Sonido.
- OVNIs ni ningún cambio de reglas o de arte del juego original.
- Puntuaciones locales visibles en `/salon` o en la ficha del juego.
- Backend, sesión o puntuaciones globales.
- Los otros 7 juegos reales.
- Nitidez en pantallas de alta densidad.
- Pausa automática al perder el foco.
- Pruebas automatizadas.
- Rediseño de las pantallas de las specs 01, 02 y 03.

Cada uno de estos puntos, si se aborda, va en su propio spec.
