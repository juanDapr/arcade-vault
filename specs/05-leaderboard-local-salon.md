# SPEC 05 — Leaderboard local en el Salón de la Fama

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 04
> **Fecha:** 2026-12-30
> **Objetivo:** Sustituir los datos mock de `/salon` por el top 5 local de cada juego (`localStorage`), con un estado vacío para los juegos que aún no guardan puntuaciones.

---

## Por qué existe este spec

La spec 04 dejó fuera de alcance mostrar las puntuaciones locales en `/salon`, y por eso hoy el jugador guarda su puntuación en «rocas» y no la ve en ninguna parte salvo en el «Récord» del HUD. Esta spec cierra ese circuito: lo que se guarda en el modal de fin de partida aparece en el Salón de la Fama.

**La «tabla de juegos» que se mencionó al pedir esta spec queda descartada** por decisión del usuario. No se añade ninguna vista de tabla a `/biblioteca` ni tabla resumen por juego.

---

## Alcance

**Dentro:**

- `components/hall-of-fame.tsx` deja de usar `seededScores` y lee `loadScores(gameId)` del juego de la pestaña activa.
- Una pestaña por cada uno de los 8 juegos de `GAMES`, como hoy. La pestaña inicial es `rocas`, el único juego con partidas reales.
- Podio con los 3 primeros y tabla con todas las entradas (máximo 5), con columnas RANGO, JUGADOR, PUNTUACIÓN, NIVEL y FECHA.
- Podio parcial: si hay menos de 3 entradas, los puestos libres se muestran con `—` en nombre, puntuación y fecha.
- Estado vacío por pestaña:
  - Juego real sin entradas: mensaje «SIN PUNTUACIONES» y botón «JUGAR {título}» hacia `/juegos/{id}/jugar`.
  - Juego no real (simulación): mensaje «ESTE JUEGO AÚN NO GUARDA PUNTUACIONES» y botón hacia `/juegos/{id}`.
- El Salón se actualiza al guardar una puntuación en otra pestaña del navegador (reutiliza `subscribeScores`).
- Exportar desde un módulo compartido el conjunto de juegos reales (hoy `REAL_GAMES` vive dentro de `components/game-player.tsx`) para que el Salón y el reproductor usen la misma fuente.
- Fecha de cada entrada formateada con `toLocaleDateString("es-ES")`.
- Estilos del estado vacío y de la columna NIVEL en `app/globals.css`.

**Fuera de alcance (para specs futuros):**

- Cualquier «tabla de juegos» o vista de tabla en `/biblioteca`.
- Backend, base de datos, sesión real o puntuaciones globales entre jugadores.
- Ranking combinado entre juegos o una ruta `/leaderboard`.
- Mostrar las puntuaciones locales en la ficha `/juegos/[id]`, que sigue con `seededScores`.
- Convertir los otros 7 juegos en juegos reales.
- Subir el tope de 5 entradas o paginar.
- Borrar o editar puntuaciones desde la interfaz.
- Pestaña seleccionada por parámetro de URL (`?juego=`).
- Tests automatizados (el repo no tiene runner configurado).
- Metadata específica por página (se mantiene la de `layout.tsx`).

---

## Modelo de datos

Esta spec no introduce estructuras de datos de puntuaciones nuevas. Reutiliza `ScoreEntry`, `loadScores`, `subscribeScores` y `scoresKey` de `lib/scores.ts` (spec 04).

Cambios y adiciones:

```ts
// lib/data.ts — conjunto único de juegos con partida real y guardado local.
export const REAL_GAME_IDS: ReadonlySet<string>; // hoy: new Set(["rocas"])

// lib/scores.ts — snapshot estable para useSyncExternalStore.
export function getScoresSnapshot(gameId: string): readonly ScoreEntry[];
```

Convenciones:

- `getScoresSnapshot` devuelve la **misma referencia** mientras el valor crudo de `localStorage` no cambie. `loadScores` crea un arreglo nuevo en cada llamada, y devolverlo desde `useSyncExternalStore` provoca un bucle de renders.
- El snapshot del servidor y de la hidratación es una constante `EMPTY: readonly ScoreEntry[] = []` a nivel de módulo, así el primer render coincide con el HTML del servidor.
- `localStorage` solo se lee en el cliente tras la hidratación, vía `useSyncExternalStore`, nunca durante el render del servidor.
- Los números se formatean con `toLocaleString("es-ES")`, como en las specs 01, 02 y 04. El nivel se muestra con dos dígitos (`padStart(2, "0")`).
- `ScoreRow` y `seededScores` se conservan: los usa `app/juegos/[id]/page.tsx`.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable.

1. **Leer la documentación de Next.js.** Revisar en `node_modules/next/dist/docs/` cómo un componente cliente con `useSyncExternalStore` convive con `cacheComponents` en una ruta estática. Sin cambios de código.
2. **Conjunto de juegos reales compartido.** Añadir `REAL_GAME_IDS` a `lib/data.ts` y hacer que `components/game-player.tsx` lo use en lugar de su `REAL_GAMES` local. Prueba manual: `/juegos/rocas/jugar` sigue siendo real y `/juegos/caida/jugar` sigue con la simulación.
3. **Snapshot estable en `lib/scores.ts`.** Añadir `getScoresSnapshot(gameId)` con caché por clave: guarda el último valor crudo y su resultado, y devuelve la misma referencia si el crudo no cambió. No cambia el comportamiento de `loadScores`, `saveScore` ni `getBestScore`. Prueba manual: `npm run lint` y `npx tsc --noEmit` pasan.
4. **Datos reales en el Salón.** En `components/hall-of-fame.tsx`, sustituir `seededScores` por `useSyncExternalStore(subscribeScores, () => getScoresSnapshot(tab), () => EMPTY)`. La pestaña inicial pasa a `"rocas"`. Podio y tabla se generan desde las entradas reales, con `—` en los puestos libres del podio. Prueba manual: guardar una puntuación en «rocas» y ver que aparece en `/salon`.
5. **Estado vacío.** Si la lista está vacía, ocultar podio y tabla y mostrar el mensaje según `REAL_GAME_IDS.has(tab)`, con su botón. Añadir a `app/globals.css` los estilos del estado vacío y de la columna NIVEL (la rejilla de `.hall-table` pasa a 5 columnas, incluido el ajuste de `@media (max-width: 840px)`). Prueba manual: la pestaña «CAÍDA» muestra el aviso de que no guarda puntuaciones y «ROCAS» sin datos muestra «SIN PUNTUACIONES».
6. **Revisión final.** Jugar y guardar 2 partidas en «rocas», comprobar `/salon` con 1, 2 y 5+ entradas, probar a 840 px y ejecutar `npm run lint` y `npm run build`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/salon`, con y sin entradas guardadas.
- [ ] `/salon` abre con la pestaña «ROCAS» seleccionada.
- [ ] `/salon` ya no muestra nombres ni puntuaciones de `seededScores` en ninguna pestaña.
- [ ] Sin entradas guardadas, la pestaña «ROCAS» muestra «SIN PUNTUACIONES» y un botón «JUGAR» que lleva a `/juegos/rocas/jugar`.
- [ ] Las pestañas de los otros 7 juegos muestran «ESTE JUEGO AÚN NO GUARDA PUNTUACIONES» y un botón que lleva a `/juegos/{id}`.
- [ ] Tras guardar una puntuación en «rocas», `/salon` la muestra en la pestaña «ROCAS» con el nombre, la puntuación con formato `es-ES`, el nivel con dos dígitos y la fecha en formato `es-ES`.
- [ ] Con 1 entrada, el podio muestra esa entrada en el puesto 01 y `—` en los puestos 02 y 03.
- [ ] Con 2 entradas, el puesto 03 del podio muestra `—`.
- [ ] Con 5 entradas, la tabla muestra exactamente 5 filas ordenadas de mayor a menor puntuación.
- [ ] La primera, segunda y tercera fila de la tabla conservan los estilos `top1`, `top2` y `top3`.
- [ ] Guardar una puntuación en `/juegos/rocas/jugar` en una pestaña con `/salon` abierta en otra actualiza el Salón sin recargar.
- [ ] Con `localStorage` bloqueado o con un valor dañado en `arcade-vault:scores:v1:rocas`, `/salon` no se rompe y muestra «SIN PUNTUACIONES».
- [ ] `/salon` no entra en un bucle de renders (el contador de renders no crece mientras no cambian los datos).
- [ ] `components/game-player.tsx` y `components/hall-of-fame.tsx` usan el mismo `REAL_GAME_IDS`, y `REAL_GAMES` ya no existe en `game-player.tsx`.
- [ ] `/juegos/[id]` sigue mostrando su tabla con `seededScores` sin cambios.
- [ ] Con ancho ≤ 840 px la tabla del Salón se ve sin scroll horizontal, con las 5 columnas legibles.
- [ ] El botón «VOLVER A LA BIBLIOTECA» sigue llevando a `/biblioteca`.

---

## Decisiones

- **Sí:** mejorar `/salon` en lugar de crear `/leaderboard`. Ya existe el diseño (podio, tabla, pestañas) y una ruta duplicada dejaría dos rankings para lo mismo.
- **No:** backend o base de datos. Mantiene el patrón de las specs 01–04 y un backend real exige sesión, validación anti-trampas y despliegue: spec aparte.
- **Sí:** leer los datos con `useSyncExternalStore` y `subscribeScores`. Es el patrón que ya usa `GamePlayer` para el récord y evita errores de hidratación.
- **Sí:** `getScoresSnapshot` con referencia estable. `useSyncExternalStore` compara por identidad, y `loadScores` crea un arreglo nuevo en cada llamada.
- **No:** `useEffect` + `setState` para leer `localStorage`. Las reglas de lint de React 19 lo rechazan y causa un render extra.
- **Sí:** top local con estado vacío, sin mezclar mock. El Salón de la Fama muestra solo lo que ocurrió de verdad; mezclar datos inventados con reales engaña al jugador.
- **No:** mezclar entradas locales con `seededScores` para que nunca se vea vacío. Se descartó por la misma razón.
- **Sí:** mantener las 8 pestañas aunque 7 no guarden. El Salón conserva su estructura y el aviso explica por qué están vacías.
- **No:** limitar el Salón a «rocas». Obligaría a reabrir la spec cada vez que se porte un juego.
- **Sí:** pestaña inicial `rocas`. La primera pestaña de `GAMES` (`bloque-buster`) siempre está vacía y sería la primera impresión del Salón.
- **Sí:** columna NIVEL. `ScoreEntry` ya guarda `level` y es información real del jugador.
- **Sí:** puestos libres del podio con `—`, en lugar de ocultar el podio. Mantiene la forma del diseño con 1 o 2 entradas.
- **Sí:** un único `REAL_GAME_IDS` en `lib/data.ts`. Evita que el reproductor y el Salón se desincronicen al portar el siguiente juego.
- **Sí:** conservar `seededScores` para `/juegos/[id]`. Esa ficha queda fuera de esta spec y cambiarla alteraría las pantallas de la spec 01.
- **No:** «tabla de juegos» (vista de tabla en la Biblioteca o resumen por juego). El usuario decidió omitirla en esta spec.
- **Sí:** tope de 5 entradas, el de `MAX_LOCAL_SCORES`. Cambiarlo toca la persistencia de la spec 04.

---

## Riesgos

| Riesgo                                                                                                | Mitigación                                                                                                                       |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `getSnapshot` devuelve un arreglo nuevo en cada llamada y React entra en un bucle infinito de renders | `getScoresSnapshot` cachea por valor crudo y devuelve la misma referencia. El criterio de aceptación comprueba que no hay bucle. |
| Avisos de hidratación por leer `localStorage` en el primer render                                     | El snapshot del servidor es la constante `EMPTY`. El cliente lee el valor real tras hidratar.                                    |
| `localStorage` bloqueado o con JSON dañado                                                            | `loadScores` ya captura las excepciones y devuelve `[]`; el snapshot hereda ese comportamiento.                                  |
| Parpadeo del estado vacío al cargar `/salon` antes de que el cliente lea los datos                    | Aceptado. Dura un frame tras la hidratación y evita errores; no se oculta la lista con un estado de carga.                       |
| La rejilla de 5 columnas desborda a 840 px                                                            | El paso 5 ajusta la plantilla de columnas del `@media` existente y el paso 6 lo comprueba a 840 px.                              |
| Cambios en componentes cliente y `cacheComponents` en Next 16 respecto a lo conocido                  | El paso 1 obliga a leer la documentación local antes de escribir código.                                                         |

---

## Qué **no** está en este spec

- Tabla de juegos (vista de tabla en la Biblioteca o resumen por juego).
- Backend, base de datos, sesión o puntuaciones globales.
- Ranking combinado entre juegos o ruta `/leaderboard`.
- Puntuaciones locales en la ficha `/juegos/[id]`.
- Los otros 7 juegos reales.
- Más de 5 entradas por juego, paginación o borrado de puntuaciones.
- Selección de pestaña por URL.
- Pruebas automatizadas.

Cada uno de estos puntos, si se aborda, va en su propio spec.
