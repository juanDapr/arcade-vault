# SPEC 02 — Home page (landing) de Arcade Vault

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-18
> **Objetivo:** Portar la landing `home.jsx` de `references/templates/home-about/` a Next.js como la página `/`, y mover la Biblioteca a `/biblioteca`.

---

## Por qué existe este spec

La spec 01 puso la Biblioteca en `/` porque no existía landing. El template `home-about` sí tiene una: hero, razones para jugar, vista previa de juegos, estadísticas, actividad en vivo, precios y llamada final. Para que la landing sea la página principal, la Biblioteca tiene que cambiar de ruta. Eso toca el nav y varios enlaces que hoy apuntan a `/`, así que este spec los recoge todos.

---

## Alcance

**Dentro:**

- Home en `/` con las 6 secciones del template: hero con siluetas flotantes, «¿POR QUÉ ARCADE VAULT?», «JUEGOS DISPONIBLES AHORA», franja de estadísticas, «ACTIVIDAD EN VIVO», «PRECIOS» y «¿LISTO PARA JUGAR?».
- Mover la Biblioteca de `/` a `/biblioteca` (mismo componente `Library`, sin cambios visuales).
- Nav (escritorio y panel móvil): añadir el enlace «Inicio» a `/`. «Biblioteca» pasa a `/biblioteca`. El logo lleva a `/`.
- Actualizar todos los enlaces que hoy llevan a `/` con el sentido de «volver a la Biblioteca»: `VOLVER AL VAULT` del detalle, `VOLVER AL VAULT` del modal del reproductor, el enlace del Salón de la Fama y las redirecciones del formulario de `/auth`. Todos pasan a `/biblioteca`.
- Efecto «reveal» al hacer scroll sobre las secciones, con un componente cliente `Reveal` basado en `IntersectionObserver`.
- Portar al `app/globals.css` el CSS del home: bloque `HOME PAGE` (líneas 930–1070 de `references/templates/home-about/styles.css`) y bloques `ACTIVITY` y `PRICING` (líneas 1621–1743).
- Datos mock tipados del home en `lib/data.ts`.
- Los botones «EXPLORAR JUEGOS», «VER TODOS LOS JUEGOS», «INSERTAR MONEDA» y las tarjetas de juego enlazan a `/biblioteca` o a `/juegos/{id}`. «CREAR CUENTA» y «EMPEZAR GRATIS» enlazan a `/auth`. «VER SALÓN» enlaza a `/salon`.

**Fuera de alcance (para specs futuros):**

- La página «Acerca de» (`about.jsx`) y su enlace en el nav. Tendrá su propia spec.
- Datos reales: actividad en vivo, top de jugadores y estadísticas son texto fijo. No se actualizan ni se leen de ninguna fuente.
- Sesión real, backend, API o `localStorage`.
- El CSS de `ABOUT PAGE`, `GAMEPAD` y `Theme variants` del template.
- Cambios al aspecto de las pantallas de la spec 01, salvo los enlaces indicados.
- Tests automatizados (el repo no tiene runner configurado).
- Metadata específica por página (se mantiene la de `layout.tsx`).

---

## Modelo de datos

Estructuras nuevas en `lib/data.ts`, copiadas tal cual del JSX del template:

```ts
export interface HomeFeature {
  icon: "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";
  title: string;           // "JUEGOS CLÁSICOS"
  desc: string;
  color: GameColor;        // reutiliza el tipo de la spec 01
}

export interface HomeStat {
  n: string;               // "12+", "MILES", "GLOBAL"
  unit: string;            // "JUEGOS"
  sub: string;             // "Y CONTANDO"
}

export interface RecentScore {
  player: string;          // "NEONFOX"
  game: string;            // "Caída"
  score: number;
  ago: string;             // texto fijo: "hace 2 min"
  color: GameColor;
}

export interface TopPlayer {
  rank: number;            // 1..5
  player: string;
  score: number;
}

export interface FaqItem {
  q: string;
  a: string;
}

export const HOME_FEATURES: HomeFeature[];     // 4 elementos
export const HOME_STATS: HomeStat[];           // 3 elementos
export const RECENT_SCORES: RecentScore[];     // 7 elementos
export const TOP_TODAY: TopPlayer[];           // 5 elementos
export const PRICING_PERKS: string[];          // 6 elementos, sin el «✔ » inicial
export const PRICING_FAQ: FaqItem[];           // 3 elementos
```

Convenciones:

- Los 6 juegos del carrusel salen de `GAMES.slice(0, 6)`. No se duplican.
- Los números se formatean con `toLocaleString("es-ES")`, igual que en la spec 01.
- El ancho de la barra del top es `100 - index * 16` por ciento, como en el template.
- Los textos se copian tal cual de `home.jsx`.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable.

1. **Leer la documentación de Next.js.** Revisar en `node_modules/next/dist/docs/` cómo mezclar componentes de servidor con un componente cliente pequeño y cómo se comporta `cacheComponents` en una página estática. Sin cambios de código.
2. **Mover la Biblioteca.** Crear `app/biblioteca/page.tsx` que renderiza `Library`. `app/page.tsx` sigue igual por ahora. Prueba manual: `/biblioteca` muestra las 8 tarjetas.
3. **Actualizar nav y enlaces.** En `components/nav.tsx` añadir «Inicio» (activo solo en `/`), apuntar «Biblioteca» a `/biblioteca` (activa en `/biblioteca` y `/juegos/*`) y mantener el logo en `/`. Cambiar a `/biblioteca` los enlaces de `app/juegos/[id]/page.tsx`, `components/game-player.tsx`, `components/hall-of-fame.tsx` y las dos redirecciones de `components/auth-form.tsx`. Prueba manual: recorrer nav y botones de volver, todos llegan a `/biblioteca`.
4. **Portar el CSS del home** al final de `app/globals.css`, copiando solo los bloques `HOME PAGE`, `ACTIVITY` y `PRICING`. Si faltan las clases `.mini-card`, `.mini-rail` o `.fade-in`, añadirlas desde el template. Prueba manual: `npm run build` pasa y ninguna pantalla existente cambia.
5. **Añadir los datos mock** de `HOME_*`, `RECENT_SCORES`, `TOP_TODAY`, `PRICING_*` a `lib/data.ts`. Prueba manual: `npm run lint` pasa.
6. **Crear los componentes base del home:** `components/home/reveal.tsx` (cliente, `IntersectionObserver` que añade la clase `in`), `components/home/floating-silhouettes.tsx` (servidor, las 8 siluetas SVG) y `components/home/feature-icon.tsx` (servidor, los 4 iconos). Prueba manual: `npm run lint` pasa.
7. **Crear las secciones y reemplazar `app/page.tsx`.** Archivos en `components/home/`: `hero.tsx`, `features.tsx`, `games-preview.tsx`, `stats.tsx`, `activity.tsx`, `pricing.tsx`, `final-cta.tsx`. Todos de servidor, salvo que usen `Reveal`. `app/page.tsx` los compone en ese orden dentro de `<div className="home fade-in">`. Si la sección de estadísticas o precios supera los 50 líneas, se divide en subcomponentes. Prueba manual: `/` se ve como la landing del template y todos los botones navegan.
8. **Revisión final.** Comparar `/` con `references/templates/home-about/arcade-vault-standalone.html`, probar a 840 px y ejecutar `npm run lint` y `npm run build`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/`.
- [ ] `/` muestra, en este orden, el hero «EL ARCADE CLÁSICO ESTÁ DE VUELTA» y las secciones «// 01» a «// 04», la franja de estadísticas y «¿LISTO PARA JUGAR?».
- [ ] El hero muestra las 8 siluetas flotantes y los botones «EXPLORAR JUEGOS» y «CREAR CUENTA».
- [ ] «¿POR QUÉ ARCADE VAULT?» muestra 4 tarjetas, cada una con su icono.
- [ ] «JUEGOS DISPONIBLES AHORA» muestra exactamente 6 mini-tarjetas, que son los 6 primeros de `GAMES`.
- [ ] Pulsar una mini-tarjeta navega a `/juegos/{id}` de ese juego.
- [ ] «ACTIVIDAD EN VIVO» muestra 7 filas de últimas puntuaciones y 5 filas de top, con la primera, segunda y tercera destacadas.
- [ ] «PRECIOS» muestra la tarjeta «JUGADOR VAULT» con 6 ventajas y 3 preguntas frecuentes.
- [ ] «EXPLORAR JUEGOS», «VER TODOS LOS JUEGOS →» e «INSERTAR MONEDA →» llevan a `/biblioteca`.
- [ ] «CREAR CUENTA» y «EMPEZAR GRATIS →» llevan a `/auth`; «VER SALÓN →» lleva a `/salon`.
- [ ] Las secciones con `.reveal` quedan ocultas al cargar y reciben la clase `in` al entrar en pantalla al hacer scroll.
- [ ] `/biblioteca` muestra las 8 tarjetas, el buscador y los chips igual que antes en `/`.
- [ ] El nav muestra «Inicio», «Biblioteca» y «Salón de la Fama», y no muestra «Acerca de».
- [ ] El nav marca «Inicio» como activo solo en `/`, y «Biblioteca» en `/biblioteca`, `/juegos/*` y `/juegos/*/jugar`.
- [ ] El logo lleva a `/`.
- [ ] `VOLVER AL VAULT` (detalle y modal del reproductor), el botón del Salón de la Fama y el envío de `/auth` llevan a `/biblioteca`.
- [ ] Con ancho ≤ 840 px el panel móvil incluye «Inicio» y el home se ve en una sola columna, sin scroll horizontal.
- [ ] `/juegos/caida`, `/juegos/caida/jugar`, `/salon` y `/auth` siguen funcionando como en la spec 01.
- [ ] `app/globals.css` no contiene las clases `.about-*`, `.gamepad` ni las variantes de tema del template.

---

## Decisiones

- **Sí:** la landing en `/` y la Biblioteca en `/biblioteca`. Coincide con las rutas `home` y `biblioteca` del template y deja a la landing como página principal.
- **No:** dejar `/` como Biblioteca y poner el home en otra ruta. La landing no sería la entrada del sitio.
- **No:** juntar home y Biblioteca en una sola página. Se aleja del template.
- **Sí:** «Acerca de» queda fuera. Es otra pantalla con su propio contenido y merece su spec; así esta se mantiene en una sola pantalla.
- **Sí:** mock estático tipado en `lib/data.ts`, con los textos del template. Es el mismo criterio que la spec 01 y evita inventar datos derivados.
- **No:** derivar el top y la actividad de `seededScores`. Se aleja del template y no aporta nada visual.
- **Sí:** mantener «12+ JUEGOS» tal cual aunque la Biblioteca tenga 8. Es texto de marketing del template. Se corrige cuando haya juegos reales.
- **Sí:** reveal fiel al template, con un único componente cliente `Reveal`. El resto de la landing queda en componentes de servidor.
- **Sí:** siluetas como SVG estáticos animados por CSS (`float`). No necesitan JavaScript.
- **Sí:** «CREAR CUENTA» y «EMPEZAR GRATIS» enlazan a `/auth` sin pestaña preseleccionada. Es lo más simple, y la preselección puede venir con la sesión real.
- **Sí:** copiar al CSS solo los bloques del home. Evita arrastrar estilos de pantallas que aún no existen.
- **Sí:** el nav del template tiene el contador «CRÉDITOS · 03» fijo, y se mantiene como está en la spec 01.
- **Consecuencia aceptada:** los criterios de la spec 01 que mencionan `/` como Biblioteca quedan obsoletos. La spec 01 no se edita; esta spec es la fuente de verdad de las rutas.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `.reveal` empieza con opacidad 0, así que sin JavaScript o con un fallo del observador el contenido queda invisible | `Reveal` solo añade la clase `in`. Se prueba en el navegador que cada sección aparece al hacer scroll. Si hace falta, el CSS usa `@media (prefers-reduced-motion: reduce)` para mostrarlas sin animación. |
| Enlaces a `/` que se pasen por alto al mover la Biblioteca | El paso 3 lista los archivos conocidos. El paso 8 busca con grep `href="/"` y `push("/")` para confirmar que solo quedan el logo y «Inicio». |
| Conflicto de clases CSS al pegar los bloques del template (`fadeIn`, `pulse`, `blink` duplicadas) | Se copian solo los bloques indicados. Antes de pegar se comprueba qué `@keyframes` y clases ya existen en `globals.css`. |
| Avisos de hidratación por `toLocaleString("es-ES")` en puntuaciones | Se usa la misma configuración regional explícita de la spec 01. |
| Las 8 siluetas SVG y 7 filas animadas pueden afectar al rendimiento en móviles | Se reutiliza el CSS del template, que ya fija `opacity` y `pointer-events: none`. Se revisa en el paso 8. |

---

## Qué **no** está en este spec

- La página «Acerca de» ni su enlace en el nav.
- Datos reales o en vivo (actividad, ranking, estadísticas).
- Sesión real, backend o persistencia.
- Planes de pago: la landing muestra un único plan gratuito, solo como texto.
- Variantes de tema, el CSS de `GAMEPAD` y el CSS de `ABOUT PAGE`.
- Pruebas automatizadas.
- Rediseño de las pantallas de la spec 01.

Cada uno de estos puntos, si se aborda, va en su propio spec.
