# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: an online platform to play games and compete for the highest score. The README (in Spanish) says the project follows Spec Driven Design (`/spec` and `/spec-impl`), using skills from `Klerith/fernando-skills` (installed via `npx skills@latest add Klerith/fernando-skills`). No `spec/` directory or skills exist in the repo yet. The code is still the unmodified Create Next App scaffold (`app/page.tsx` is the default starter page, and the metadata in `app/layout.tsx` is the default).

## Commands

- `npm run dev`: start the dev server
- `npm run build`: production build
- `npm run start`: serve the production build
- `npm run lint`: ESLint (flat config, `eslint-config-next` core-web-vitals + typescript)

No test runner is configured.

## Next.js version caveat

`AGENTS.md` warns that this Next.js (16.5.1, React 19.3) has breaking changes from what you may know. Read the relevant guide in `node_modules/next/dist/docs/` (start at `index.md` or `llms.txt`) before writing Next.js code. `AGENTS.md` also asks you to keep a record of anonymized Next.js friction (crashes, wrong behavior, unclear docs) and to run `npx --no-install next internal agent-feedback-instructions` once before the final response if any candidates were retained. `next dev` regenerates the `AGENTS.md` block, so commit it with your work.

## Architecture notes

- App Router only, with all routes under `app/`. Path alias `@/*` maps to the repo root.
- `next.config.ts` enables `experimental.agentFeedback`, `cacheComponents` and `partialPrefetching`. `cacheComponents` changes caching and dynamic-rendering semantics, so check the docs before using data fetching, `cookies()` or `headers()`.
- Tailwind CSS v4 is wired through Turbopack. `next.config.ts` has a `turbopack.rules` entry that runs `*.css` through `@tailwindcss/turbopack`, and `app/globals.css` uses `@import "tailwindcss"` with an `@theme inline` block. There is no `tailwind.config` or PostCSS config.
- `app/layout.tsx` uses the globally available `LayoutProps<"/">` type helper (generated typed routes) and loads Geist fonts through `next/font/google`.
