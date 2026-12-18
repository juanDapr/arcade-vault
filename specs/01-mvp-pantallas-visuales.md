# SPEC 01 — MVP visual de Arcade Vault (todas las pantallas)

> **Estado:** Implementado
> **Depende de:** Ninguna (los estilos y fuentes ya viven en `app/globals.css` y `app/layout.tsx`)
> **Fecha:** 2026-12-11
> **Objetivo:** Portar a Next.js (App Router, rutas reales) las 5 pantallas de `references/templates/` con datos mock y sin ningún juego real.

---

## Por qué existe este spec

El diseño ya existe como prototipo React UMD + Babel en `references/templates/` (SPA con `location.hash`). Este spec lo convierte en la base real del proyecto: rutas de Next.js, componentes TypeScript y datos mock tipados. Los specs futuros (juegos, auth real, puntuaciones persistentes) se montan sobre esta base sin tocar el aspecto visual.

---

## Alcance

**Dentro:**

- Pantalla **Biblioteca** en `/`: hero, buscador, chips de categoría, grilla de tarjetas con efecto tilt, estado vacío «NO HAY RESULTADOS».
- Pantalla **Detalle** en `/juegos/[id]`: portada, etiquetas, descripción, estadísticas, botones y tabla «MEJORES PUNTUACIONES» (10 filas).
- Pantalla **Reproductor** en `/juegos/[id]/jugar`: HUD, pantalla CRT con arena placeholder, pausa, FIN, modal de game over con simulación de puntaje.
- Pantalla **Auth** en `/auth`: pestañas «INICIAR SESIÓN» / «CREAR CUENTA», formulario, botón invitado, botones sociales.
- Pantalla **Salón de la Fama** en `/salon`: pestañas por juego, podio top 3, tabla de 12 filas.
- **Nav** (escritorio + panel móvil con hamburguesa) y **footer** compartidos desde `app/layout.tsx`.
- Datos mock tipados en `lib/data.ts`: `GAMES`, `CATS`, `PLAYERS` y `seededScores()` portados de `data.jsx`.
- Ruta inexistente `/juegos/[id]` con id desconocido → página 404 de Next (`notFound()`).
- Metadata de la app en español (título y descripción ya están en `layout.tsx`; se mantienen).

**Fuera de alcance (para specs futuros):**

- Cualquier juego jugable. La arena del reproductor es un placeholder visual.
- Sesión real: el usuario siempre aparece como no autenticado. Sin `localStorage`, cookies ni backend.
- Persistencia de puntuaciones (`av_scores` del template no se porta).
- Base de datos, API, route handlers.
- Los botones sociales (GOOGLE / GITHUB) no hacen nada.
- Contador de créditos dinámico: `CRÉDITOS · 03` es texto fijo.
- Internacionalización: todo el texto queda en español, fijo.
- Tests automatizados (el repo no tiene runner configurado).
- Cambios a `app/globals.css`, salvo que un componente portado necesite una clase que falte.

---

## Modelo de datos

No hay datos persistentes. Los mocks viven en `lib/data.ts`:

```ts
export type GameColor = "cyan" | "magenta" | "yellow" | "green";
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export interface Game {
  id: string;            // slug de la URL: "bloque-buster", "caida", ...
  title: string;
  short: string;         // descripción de tarjeta
  long: string;          // descripción de detalle
  cat: GameCategory;
  cover: string;         // clase CSS existente: "cover-bricks", "cover-tetro", ...
  color: GameColor;      // color del botón JUGAR de la tarjeta
  best: number;          // mejor puntuación global
  plays: string;         // texto ya formateado: "12.4K"
}

export interface ScoreRow {
  rank: number;          // 1-based, tras ordenar por score descendente
  name: string;          // de PLAYERS
  score: number;
  date: string;          // "DD/MM/2026"
}

export const CATS = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"] as const;
export const GAMES: Game[];                                   // los 8 juegos de data.jsx
export function seededScores(seed: number, count?: number): ScoreRow[];
export function getGame(id: string): Game | undefined;
```

Convenciones:

- `seededScores` es determinista (mismo algoritmo LCG de `data.jsx`: `(s * 9301 + 49297) % 233280`), para que servidor y cliente generen lo mismo y no haya errores de hidratación.
- Semillas: detalle `id.length * 17 + 3` con 10 filas; salón `id.length * 23 + 7` con 12 filas.
- Números con `toLocaleString("es-ES")`, como en el template.
- Los textos de los mocks se copian tal cual de `data.jsx`.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable.

1. **Leer la documentación de Next.js.** Revisar en `node_modules/next/dist/docs/` lo relativo a rutas dinámicas con `params` asíncrono, `generateStaticParams`, `notFound()` y `cacheComponents`. Sin cambios de código.
2. **Crear `lib/data.ts`** con los tipos, `GAMES`, `CATS`, `PLAYERS`, `seededScores` y `getGame`. Prueba manual: `npm run lint` pasa.
3. **Crear `components/nav.tsx`** (cliente: estado del panel móvil y `usePathname` para el enlace activo) y **`components/footer.tsx`**. Integrarlos en `app/layout.tsx` envolviendo `{children}` en `<main className="av-main">`. Prueba manual: `npm run dev`, el nav y el footer se ven sobre la página inicial por defecto.
4. **Biblioteca:** crear `components/game-card.tsx` (cliente, efecto tilt) y `components/library.tsx` (cliente, filtro por texto y categoría). Reemplazar `app/page.tsx` para renderizar `Library`. Los clics navegan con `<Link href="/juegos/{id}">`. Prueba manual: buscar «caí» deja solo CAÍDA; una búsqueda sin resultados muestra el estado vacío.
5. **Detalle:** crear `app/juegos/[id]/page.tsx` (componente de servidor) con `generateStaticParams`, `notFound()` para ids desconocidos y la tabla de puntuaciones. Prueba manual: abrir `/juegos/caida` y `/juegos/xxx`.
6. **Salón de la Fama:** crear `components/hall-of-fame.tsx` (cliente, pestañas por juego) y `app/salon/page.tsx`. Prueba manual: cambiar de pestaña cambia podio y tabla.
7. **Auth:** crear `components/auth-form.tsx` (cliente, pestañas y campos) y `app/auth/page.tsx`. «ENTRAR»/«CREAR» y «JUGAR COMO INVITADO» navegan a `/` sin guardar nada. Prueba manual: la pestaña «CREAR CUENTA» muestra el campo de correo.
8. **Reproductor:** crear `components/game-player.tsx` (cliente: temporizador de puntaje, pausa, FIN, modal de game over, «PUNTUACIÓN GUARDADA» solo visual) y `app/juegos/[id]/jugar/page.tsx`. Prueba manual: el puntaje sube solo, PAUSA lo congela, FIN abre el modal, JUGAR DE NUEVO reinicia.
9. **Revisión de enlaces y limpieza:** verificar que todos los botones de navegación del template (`VOLVER AL VAULT`, `SALIR`, `VOLVER A LA BIBLIOTECA`, logo) apuntan a la ruta correcta. Ejecutar `npm run lint` y `npm run build`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en ninguna de las 5 pantallas.
- [ ] `/` muestra las 8 tarjetas de juego y el hero «ARCADE VAULT».
- [ ] En `/`, escribir «caí» en el buscador deja 1 tarjeta (CAÍDA).
- [ ] En `/`, el chip «SHOOTER» deja exactamente 2 tarjetas (INVASORES, ROCAS).
- [ ] En `/`, una búsqueda sin coincidencias muestra «NO HAY RESULTADOS».
- [ ] Pulsar una tarjeta o su botón JUGAR navega a `/juegos/{id}`.
- [ ] `/juegos/caida` muestra título, descripción, 3 estadísticas y 10 filas de puntuaciones con las 3 primeras destacadas.
- [ ] `/juegos/no-existe` muestra la página 404 de Next.
- [ ] «▶ JUGAR AHORA» lleva a `/juegos/{id}/jugar`; «VOLVER AL VAULT» lleva a `/`.
- [ ] En el reproductor, el puntaje aumenta solo; PAUSA lo detiene y muestra «EN PAUSA»; REANUDAR lo retoma.
- [ ] En el reproductor, FIN abre el modal «FIN DEL JUEGO» con la puntuación final.
- [ ] En el modal, GUARDAR PUNTUACIÓN muestra «PUNTUACIÓN GUARDADA_» y no escribe en `localStorage`.
- [ ] En el modal, JUGAR DE NUEVO reinicia puntaje en 0, vidas en 3 y nivel en 01.
- [ ] SALIR lleva a `/juegos/{id}`; VOLVER AL VAULT del modal lleva a `/`.
- [ ] `/auth` alterna entre «INICIAR SESIÓN» y «CREAR CUENTA»; solo la segunda muestra el campo «Correo electrónico».
- [ ] Enviar el formulario de `/auth` o pulsar «JUGAR COMO INVITADO» navega a `/`.
- [ ] `/salon` muestra una pestaña por cada uno de los 8 juegos, el podio (01 al centro con «CAMPEÓN») y 12 filas.
- [ ] Recargar `/salon` con la misma pestaña muestra los mismos nombres y puntajes (determinista).
- [ ] El nav marca «Biblioteca» como activo en `/`, `/juegos/*` y `/juegos/*/jugar`, y «Salón de la Fama» en `/salon`.
- [ ] Con ancho ≤ 840 px el nav muestra la hamburguesa y esta abre y cierra el panel lateral.
- [ ] El footer con «© 2026 ARCADE VAULT · HECHO CON PIXELES Y NEÓN · v2.6.0» aparece en todas las pantallas.

---

## Decisiones

- **Sí:** rutas reales del App Router (`/`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/auth`, `/salon`). Dan URLs compartibles y usan la arquitectura del proyecto.
- **No:** SPA con `location.hash` como el template. Va contra el App Router y pierde SSR y prefetch.
- **Sí:** nombres de ruta en español (`/juegos`, `/jugar`, `/salon`) para coincidir con el idioma de la interfaz y los nombres de archivo del template.
- **Sí:** sesión solo visual. El usuario siempre es «no autenticado»; el nav siempre muestra «Iniciar Sesión». Es lo que se decidió para este MVP.
- **No:** `localStorage` (`av_user`, `av_scores`). Nada lo lee todavía, y la sesión real llegará en otro spec.
- **Consecuencia aceptada:** la fila «TU MEJOR MARCA» del Salón de la Fama no se porta, porque depende de un usuario autenticado.
- **Sí:** el nombre en el HUD del reproductor y en el modal parte de `"INVITADO"`, editable en el modal (máx. 10 caracteres, mayúsculas), como el template.
- **Sí:** mocks estáticos tipados en `lib/data.ts`. Son suficientes para un MVP visual.
- **No:** route handlers `/api` mock. Sobreingeniería sin consumidor real.
- **Sí:** mantener la simulación del reproductor (puntaje que sube solo, pausa, FIN, modal). Permite validar todo el flujo visual sin juego.
- **Sí:** `Nav` y `Footer` en `app/layout.tsx`, no repetidos por página.
- **Sí:** componentes de servidor por defecto; `"use client"` solo donde hay estado o eventos (nav, biblioteca, tarjeta, salón, auth, reproductor).
- **Sí:** reutilizar las clases CSS ya presentes en `app/globals.css`. No se rediseña nada.
- **No:** reescribir los estilos con utilidades de Tailwind. El CSS del template ya está portado y es la fuente de verdad visual.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents` cambia la renderización de rutas dinámicas (`params` asíncrono, acceso a datos dinámicos sin `Suspense`) | El paso 1 lee la documentación. El detalle y el reproductor usan `generateStaticParams` con los 8 ids para prerenderizar. |
| Errores de hidratación por `Math.random` en el reproductor | Solo se usa dentro de `useEffect`/`setInterval`, nunca en el render inicial. |
| Diferencias de `toLocaleString("es-ES")` entre servidor y navegador | Se usa siempre la misma configuración regional explícita. Si aparece un aviso de hidratación, se formatea con una función única en `lib/data.ts`. |
| Falta alguna clase CSS usada por el template en `globals.css` | El paso 9 compara visualmente cada pantalla con `references/templates/Arcade Vault.html`. Se añade solo la clase que falte. |
| Fuentes: el template usa `Press Start 2P` y `JetBrains Mono` desde Google Fonts; ahora vienen de `next/font` | `globals.css` ya referencia las variables `--font-press-start` y `--font-jetbrains-mono`. No hay que cambiar nada. |

---

## Qué **no** está en este spec

- Ningún juego jugable (ni Bloque Buster, ni Caída, ni los demás).
- Autenticación real, sesión persistente o usuarios.
- Guardado de puntuaciones, ranking real o base de datos.
- Login social funcional.
- Créditos dinámicos.
- Pruebas automatizadas.
- Rediseño visual o cambios de estilos.

Cada uno de estos puntos, si se aborda, va en su propio spec.
