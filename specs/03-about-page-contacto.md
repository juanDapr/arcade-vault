# SPEC 03 — Página «Acerca de» con formulario de contacto por Resend

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-18
> **Objetivo:** Portar `about.jsx` de `references/templates/home-about/` a Next.js como la página `/acerca`, con un formulario de contacto que envía el mensaje por correo mediante Resend desde una Server Action.

---

## Por qué existe este spec

La spec 02 dejó «Acerca de» fuera y la reservó para su propia spec. El template trae dos bloques en esa pantalla: una presentación del proyecto y un formulario de contacto. En el template el formulario solo muestra un mensaje de éxito falso. Aquí el envío es real, así que aparecen tres cosas que el template no tiene: un secreto (`RESEND_API_KEY`), un código que corre solo en servidor y un estado de error. El resto del aspecto sigue el template tal cual.

---

## Alcance

**Dentro:**

- Página `/acerca` con los bloques del template, en este orden: hero «ACERCA DE ARCADE VAULT» con la misión y las 3 tarjetas de highlights, divisor de píxeles y sección «CONTÁCTANOS».
- Textos, clases CSS, iconos SVG (`HEART`, `BROWSER`, `PLANT`), retrasos de transición y estructura del DOM copiados tal cual de `about.jsx`.
- Efecto `reveal` en el divisor y en la sección de contacto, reutilizando `components/home/reveal.tsx`.
- Formulario de contacto con los campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE, la sacudida (`shake`) cuando hay campos vacíos y la terminal de éxito `VAULT-OS // TERMINAL` con el botón «ENVIAR OTRO MENSAJE».
- Envío real: Server Action `sendContactMessage` en `app/acerca/actions.ts` que valida los datos y llama a la API de Resend.
- Estados añadidos al template: botón deshabilitado «TRANSMITIENDO…» mientras se envía, terminal de error con botón «REINTENTAR» que conserva lo escrito, y un campo honeypot oculto contra bots.
- Enlace «Acerca de» en el nav (escritorio y panel móvil), activo solo en `/acerca`.
- Portar al `app/globals.css` el bloque `ABOUT PAGE` (líneas 1071–1150 de `references/templates/home-about/styles.css`) y la variante `.line.error` de la terminal.
- Configuración por variables de entorno: `RESEND_API_KEY`, `CONTACT_TO_EMAIL` y `CONTACT_FROM_EMAIL`, documentadas en `.env.example`.
- Dependencia nueva: paquete `resend`.

**Fuera de alcance (para specs futuros):**

- Dominio propio verificado en Resend. En desarrollo el remitente es `onboarding@resend.dev`, que solo entrega al correo dueño de la cuenta de Resend.
- Límite de envíos por IP o captcha. Solo hay honeypot.
- Correo de confirmación al visitante. Solo se envía un correo al equipo.
- Guardar los mensajes en base de datos o cualquier registro persistente.
- Plantillas de correo con HTML (React Email). El correo es texto plano.
- Adjuntos en el formulario.
- El CSS de `GAMEPAD` y `Theme variants` del template.
- Cambios a las pantallas de las specs 01 y 02, salvo el enlace del nav.
- Tests automatizados (el repo no tiene runner configurado).
- Metadata específica por página (se mantiene la de `layout.tsx`).

---

## Modelo de datos

No hay datos persistentes. Estructuras nuevas, solo en memoria, en `app/acerca/actions.ts`:

```ts
export interface ContactInput {
  name: string;      // 1..60 caracteres tras trim
  email: string;     // formato de correo válido, máx. 120
  msg: string;       // 1..2000 caracteres tras trim
  website: string;   // honeypot: debe llegar vacío
}

export type ContactResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "failed" };
```

Variables de entorno (se leen solo en el servidor, nunca con prefijo `NEXT_PUBLIC_`):

| Variable | Obligatoria | Valor |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | Clave de la API de Resend. |
| `CONTACT_TO_EMAIL` | Sí | Correo que recibe los mensajes. |
| `CONTACT_FROM_EMAIL` | No | Remitente. Por defecto `Arcade Vault <onboarding@resend.dev>`. |

Convenciones:

- El correo va en texto plano con el nombre, el correo y el mensaje. El asunto es `[Arcade Vault] Mensaje de {name}`, con saltos de línea eliminados del nombre.
- El correo del visitante va en `replyTo`, nunca en `from`.
- El honeypot lleno devuelve `{ ok: true }` sin llamar a Resend, para no dar pistas al bot.
- Una variable obligatoria ausente devuelve `{ ok: false, reason: "failed" }` y registra el motivo con `console.error` en el servidor, sin exponer el detalle al cliente.
- Los textos de la terminal de error siguen el estilo de la de éxito, p. ej. `> ERROR: NO SE PUDO TRANSMITIR EL MENSAJE. INTÉNTALO DE NUEVO.`

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable.

1. **Leer la documentación de Next.js.** Revisar en `node_modules/next/dist/docs/` cómo escribir Server Actions, cómo se usan con formularios de un componente cliente (`useActionState` o llamada directa), el manejo de variables de entorno y cómo interactúa `cacheComponents` con una página estática. Sin cambios de código.
2. **Instalar `resend` y documentar el entorno.** `npm install resend`. Crear `.env.example` con las tres variables sin valores. Añadir `!.env.example` a `.gitignore`, que hoy ignora `.env*`. Prueba manual: `npm run build` pasa.
3. **Portar el CSS.** Copiar al final de `app/globals.css` solo el bloque `ABOUT PAGE` (1071–1150) y añadir `.terminal-success .line.error`. Antes de pegar, comprobar que `@keyframes shake` y `.btn.press` no estén ya definidos, y no duplicar `.reveal`. Prueba manual: `npm run build` pasa y ninguna pantalla existente cambia.
4. **Página `/acerca` estática.** Crear en `components/about/`: `highlight-icon.tsx` (servidor, los 3 SVG), `about-hero.tsx` (servidor), `about-divider.tsx` (servidor, 24 píxeles) y `contact-intro.tsx` (servidor, kicker, título, subtítulo y 3 tips). Crear `app/acerca/page.tsx` que los compone dentro de `<div className="about fade-in">` y envuelve el divisor y la sección de contacto en `Reveal`. Si `Reveal` no deja pasar `aria-hidden` al divisor, añadirle esa prop opcional. Prueba manual: `/acerca` se ve igual que el template, con el lado del formulario vacío.
5. **Formulario con el comportamiento del template.** Crear `components/about/contact-form.tsx` (cliente) con los tres campos, el campo honeypot oculto, la sacudida de 400 ms ante campos vacíos y la terminal de éxito con «ENVIAR OTRO MENSAJE». Por ahora el éxito es local, sin servidor. Colocarlo en la página. Prueba manual: enviar vacío sacude el formulario; enviar con datos muestra la terminal con el nombre en mayúsculas.
6. **Server Action con Resend.** Crear `app/acerca/actions.ts` con `"use server"` y `sendContactMessage(input: ContactInput): Promise<ContactResult>`: valida longitudes y formato, atiende el honeypot, lee las variables de entorno, envía con `resend.emails.send` y devuelve `ContactResult`. Conectar el formulario: botón «TRANSMITIENDO…» deshabilitado mientras envía, terminal de éxito si `ok`, terminal de error con «REINTENTAR» si no. Prueba manual: con claves reales llega el correo; sin `RESEND_API_KEY` aparece la terminal de error y el texto escrito se conserva.
7. **Enlace en el nav.** En `components/nav.tsx` añadir «Acerca de» → `/acerca` en escritorio y panel móvil, con `isAbout` para marcar el activo. Prueba manual: el enlace aparece y se marca solo en `/acerca`.
8. **Revisión final.** Comparar `/acerca` con `references/templates/home-about/arcade-vault-standalone.html`, probar a 840 px, comprobar que `RESEND_API_KEY` no aparece en el código enviado al navegador y ejecutar `npm run lint` y `npm run build`.

---

## Criterios de aceptación

- [ ] `npm run lint` termina sin errores.
- [ ] `npm run build` termina sin errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en `/acerca`.
- [ ] `/acerca` muestra, en este orden, el hero «ACERCA DE ARCADE VAULT», 3 tarjetas de highlights con su icono, el divisor de 24 píxeles y la sección «CONTÁCTANOS».
- [ ] Los textos del hero, los highlights, el intro de contacto y los 3 tips coinciden con `about.jsx`.
- [ ] El divisor y la sección de contacto empiezan ocultos y reciben la clase `in` al entrar en pantalla.
- [ ] El formulario tiene los campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE, y el botón «▶ ENVIAR MENSAJE».
- [ ] Enviar con algún campo vacío o solo con espacios sacude el formulario durante 400 ms y no llama al servidor.
- [ ] Enviar con datos válidos y claves correctas deja un correo en la bandeja de `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {nombre}`, el mensaje en el cuerpo y el correo del visitante en `Reply-To`.
- [ ] Mientras se envía, el botón está deshabilitado y dice «TRANSMITIENDO…».
- [ ] Tras un envío correcto aparece la terminal `VAULT-OS // TERMINAL` con «MENSAJE RECIBIDO… GRACIAS, {NOMBRE EN MAYÚSCULAS}.».
- [ ] «ENVIAR OTRO MENSAJE» vuelve al formulario con los tres campos vacíos.
- [ ] Sin `RESEND_API_KEY` o sin `CONTACT_TO_EMAIL`, enviar muestra la terminal de error y no rompe la página.
- [ ] En la terminal de error, «REINTENTAR» vuelve al formulario con nombre, correo y mensaje conservados.
- [ ] Con el honeypot lleno, la acción devuelve éxito y no se envía ningún correo.
- [ ] El honeypot no es visible ni alcanzable con el tabulador.
- [ ] Un mensaje de más de 2000 caracteres o un correo mal formado se rechaza en el servidor con `reason: "invalid"`.
- [ ] `RESEND_API_KEY` no aparece en el código JavaScript enviado al navegador.
- [ ] El nav muestra «Acerca de» en escritorio y en el panel móvil, y lo marca activo solo en `/acerca`.
- [ ] Con ancho ≤ 840 px la página se ve en una sola columna, sin scroll horizontal.
- [ ] `.env.example` está en git y `.env.local` sigue ignorado.
- [ ] `/`, `/biblioteca`, `/salon` y `/auth` siguen funcionando como en la spec 02.
- [ ] `app/globals.css` no contiene las clases `.gamepad` ni las variantes de tema del template.

---

## Decisiones

- **Sí:** ruta `/acerca`. Sigue la convención de rutas en español de la spec 01 (`/juegos`, `/jugar`, `/salon`).
- **No:** `/about`. Rompe esa convención aunque coincida con el nombre del template.
- **Sí:** Server Action para el envío. La clave de Resend se queda en el servidor, no hay endpoint público que mantener y encaja con el App Router.
- **No:** Route Handler `/api/contacto`. Más código y un endpoint abierto sin ningún otro consumidor.
- **Sí:** configuración por variables de entorno con remitente por defecto `onboarding@resend.dev`. No hay dominio verificado todavía, y así el cambio a un dominio propio no toca el código.
- **Sí:** correo del visitante en `replyTo`. Resend exige un remitente verificado, así que no se puede usar el del visitante como `from`.
- **Sí:** estado de error con terminal y «REINTENTAR». Un envío real puede fallar y el template no lo contempla; sin él, el visitante creería que el mensaje salió.
- **Sí:** honeypot como única protección anti-spam. Es barato y no requiere estado.
- **No:** límite por IP en memoria. En entornos serverless cada instancia tiene su propia memoria, así que no es fiable.
- **No:** captcha. Añade una dependencia y fricción visual en un formulario de bajo tráfico.
- **Sí:** correo en texto plano. Evita inyección de HTML con contenido del visitante y no necesita plantillas.
- **No:** correo de confirmación al visitante. Duplica el volumen de correo y el template promete solo «te responderemos pronto».
- **Sí:** validación en cliente (campos vacíos, como el template) y de nuevo en el servidor. El cliente se puede saltar.
- **Sí:** el éxito se muestra tras la respuesta del servidor, no antes. Es la diferencia clave con el template.
- **Sí:** componentes de servidor por defecto; `"use client"` solo en `contact-form.tsx` y en `Reveal`, que ya existe.
- **Sí:** copiar al CSS solo el bloque `ABOUT PAGE`. Es el mismo criterio de la spec 02 y evita arrastrar `GAMEPAD` y temas.
- **Sí:** desbloquear `.env.example` en `.gitignore`. Es la forma de documentar las variables sin comprometer secretos.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Con `onboarding@resend.dev` Resend solo entrega al correo dueño de la cuenta; un `CONTACT_TO_EMAIL` distinto falla | Documentarlo en `.env.example`. En desarrollo, `CONTACT_TO_EMAIL` debe ser el correo de la cuenta de Resend. Para producción hace falta un dominio verificado (otra spec). |
| La clave de API se filtra al navegador o a git | Variable sin prefijo `NEXT_PUBLIC_`, lectura solo dentro de `actions.ts` y `.env.local` ignorado por git. El paso 8 busca la clave en el código del cliente. |
| Bots o abuso del formulario | Honeypot y validación de longitudes en el servidor. El límite por IP o captcha queda para otra spec si el spam aparece. |
| Inyección de cabeceras por saltos de línea en el nombre | El asunto se construye eliminando `\r` y `\n` del nombre, y el cuerpo va en texto plano. |
| Cuota o caída de Resend | La acción captura la excepción y la respuesta con error, y devuelve `reason: "failed"`. El visitante ve la terminal de error y no pierde lo escrito. |
| `.reveal` oculta el contenido si el observador no corre | Se reutiliza `Reveal` ya probado en la spec 02, incluido el respaldo de `prefers-reduced-motion`. |
| Duplicar `@keyframes shake` o `.reveal` al pegar el CSS | El paso 3 comprueba qué existe antes de pegar. |
| Cambios en las Server Actions de Next 16 respecto a lo conocido | El paso 1 obliga a leer la documentación local antes de escribir código. |

---

## Qué **no** está en este spec

- Dominio propio verificado en Resend ni cambio de remitente a producción.
- Límite por IP, captcha o cualquier otra protección anti-spam además del honeypot.
- Correo de confirmación al visitante.
- Guardado de mensajes en base de datos.
- Correos con HTML o plantillas.
- Adjuntos.
- Datos reales en el resto del sitio, sesión o backend.
- Pruebas automatizadas.
- Rediseño de las pantallas de las specs 01 y 02.

Cada uno de estos puntos, si se aborda, va en su propio spec.
