# Backpack Crawls

A roguelite dungeon crawler by Neytirix Games where your backpack is your
character: arrange items on a grid, merge them to grow stronger, and fight
your way down the dungeon or up the Versus ladder.

## Play

The game is a static site, deployed to GitHub Pages by
`.github/workflows/deploy.yml` on every push to `main`.

## Develop

```
npm install
npm run dev        # local server with hot reload
npm run build      # static build in dist/
npm run typecheck
```

## How the web build differs from the Muse version

GitHub Pages can't run a server, so `client/src/api.ts` now does the
server's job in the browser:

- **Saves** live in the browser's localStorage (`backpack-crawls:save`), one
  save per browser. Clearing site data resets the game.
- **Versus** has no other crawlers to match with, so every lock-in meets a
  hand-packed arena bot, which is what the server did when a stage was
  empty. The arena lobby is always empty.
- `client/src/sdk.tsx` replaces the three Muse SDK pieces the screens used
  (`OneScreen`, `useSpaceViewer`, the shared query client) and the profile
  input limits.

`server/` and `drizzle/` are the original Muse backend, kept as a reference
for adding real saves or online matchmaking later. They aren't built or
deployed.

---

## Original source notes (from the Muse export)

The full source for the Backpack Crawls game as it runs in Muse
(exported 2026-12-21). TypeScript + React + Tailwind, with a small
server-actions backend and SQLite (via Drizzle) for saves and
Versus matchmaking.

## What's where

- `client/src/game.ts` — core game logic: items, classes, shop,
  merging, combat simulation. Pure TypeScript, no UI.
- `client/src/arena.ts` — Versus ladder / bot opponents.
- `client/src/App.tsx` — main game screen (backpack grid, drag & drop).
- `client/src/Menu.tsx`, `Battle.tsx`, `Versus.tsx`,
  `Matchmaking.tsx`, `Profile.tsx`, `ui.tsx` — screens and shared UI.
- `client/src/sprites.tsx` + `client/src/assets/*.webp` — sprite
  sheets (heroes/monsters, arms & armor, potions & trinkets) and
  the painted castle scenery.
- `client/src/profileCatalog.ts` — profile cosmetics catalog.
- `client/src/theme.css` — the moonlit indigo/torch-gold theme.
- `server/src/actions.ts` — server actions: per-player saves and
  Versus matchmaking (live crawler first, then a player pack, then a bot).
- `server/src/schema.ts` + `drizzle/` — database schema and migrations.
- `art-src/` — the raw generated sprite sheets before chroma-keying.

## Running it outside Muse

This was built as a Muse web artifact, so two pieces are
Muse-specific:

1. `@hatch/space-sdk` (in `package.json`) provides the typed
   client/server action plumbing (`client/src/api.ts`,
   `server/src/actions.ts`) and the database handle. It isn't on npm.
2. `space.json` is Muse artifact metadata.

To run it standalone (e.g. in a Vite/React app or a Discord
Activity), keep everything in `client/src/` and replace
`client/src/api.ts` with your own save/matchmaking calls (or local
storage) — the game itself (`game.ts`, `arena.ts`, all screens)
doesn't depend on Muse. `server/src/actions.ts` is a readable
reference for the save + matchmaking logic if you reimplement the
backend.

Player save data (`app.db`) is intentionally not included.
