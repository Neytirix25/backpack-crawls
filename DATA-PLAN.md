# Data Plan

No external data sources: the artifact is populated by user input and its own actions.

Art (2026-12-15): all pixel art was repainted in the style of the fantasy
scene example Muse generated for Nicole earlier that day (a castle under a
crescent moon; source file
`workspace/imagine_media/media-generation-show-me-an-example-of-a-fantas-0-07ea267f-8bca-4844-aa78-613d2929315b.webp`).
That scene itself is the game's scenery (`client/src/assets/scene*.webp`:
menu hero, battle arena crop, deepened page backdrop). Three sprite sheets
were generated with `media.image_gen` using the example as the style
reference — heroes/monsters/props, arms and armor, potions and trinkets,
112 sprites in all — then chroma-keyed to transparency; the raw sheets are
kept in `art-src/` and the keyed sheets in `client/src/assets/`
(`characters.webp`, `arms.webp`, `goods.webp`). `client/src/sprites.tsx`
holds each sprite's rectangle and picks per-item painted variants from the
item palette.

Profiles and Versus matchmaking (2026-12-15): each crawler (the owner, and
everyone the game is shared with, identified by the verified viewer in the
server actions) keeps their own save in `player_saves`; the original
`game_saves` row is the owner's pre-multiplayer game and carries over on
first load. A profile is cosmetic and stored in the save: name, motto, icon,
frame, Versus banner, title, accent, charm and backpack dye, all painted
from the existing sprite sheets and scenery. Locking a pack in for a Versus
stage writes a `versus_entries` row. Matchmaking prefers a live crawler
waiting on the same stage, waits briefly if another crawler is packing for
it, then uses that crawler's pack or the most recent player pack locked in
for the stage, and only then a hand-packed bot. Match previews carry a
profile and class only; the opponent snapshot is released by
`revealVersusOpponent` when the battle starts. Live battles are seeded with
canonical sides so both clients simulate the same fight.
