# MyEveryday

Personal everyday tools in one installable PWA: habits, fitness, daily planner and
calorie tracker. Astryx-specific agent rules live in `.claude/CLAUDE.md`.

## Commands

- `npm run dev -- --host`: dev server, reachable from a phone on the same Wi-Fi.
- `npm test`: Vitest, pure logic only.
- `npm run typecheck` / `npm run build`
- `npm run astryx -- component <Name>`: Astryx docs. The CLI needs Node >= 22.13.

## Architecture

- `src/shared/areas.ts`: registry of all areas (tile, icon, scene). A new module adds an entry there
  and its routes in `src/App.tsx`. The bottom bar only shows Heute, two favorites, the plus button and Alle.
- `src/features/quickadd/`: the plus button. A module that logs something adds its form to `ACTIONS`.
- Store functions that log or delete return an `Undo` (`src/shared/undoable.ts`); screens pass it to `useUndo()`.
- `src/features/today/`: start screen that reuses the stores of the other modules.
- `src/db.ts`: one Dexie (IndexedDB) database for all modules. A module adds tables in a new
  `db.version(n)` block; shipped versions are never edited. Backup export lives here too and
  must include every module's tables.
- `src/features/<module>/`: `lib.ts` holds pure, tested logic; `store.ts` holds Dexie
  reads (`useLiveQuery`) and writes; screens are `*Screen.tsx`.
- `src/shared/theme.ts` extends the neutral Astryx theme with the logo palette; `src/shared/areas.ts`
  maps the first path segment to a background in `src/assets/scenes/` (WebP, about 880 px wide).
  Cards are translucent on purpose; anything sticky or stacked uses the opaque popover color.
- Motion (end of `src/index.css`): the background drifts slowly, everything else only answers a tap.
  Never animate because a screen opened; the user finds that annoying.
- Data stays on the device; the JSON backup is the only copy elsewhere. The one exception is the optional
  friends leaderboard, see below.

## Habits

Ported from `../MyHabitTracker` (old static PWA). `Habit.entries` maps `YYYY-MM-DD` to a
count; `schedule` holds weekday indices Mon=0..Sun=6. Category keys stay English
(`Health`, ...) so old MyHabits backups and HabitKit exports import unchanged; German labels
come from `labels.ts`.

`habitkit_export.json` in the repo root holds personal data. It is gitignored and the test that
uses it skips when it is missing.

## Fitness

Design: `docs/superpowers/specs/2026-12-24-fitness-tracker-design.md`. Built-in exercises live in
`exercises.ts` (ids are stored in user data, never rename them), only custom ones are in Dexie.
Pictograms are drawn per movement in `pictograms.ts`. A workout without `finishedAt` is the
running one; there is at most one. Records and XP are recomputed, never stored. The habit linked
through `meta['fitness.habitId']` gives no XP of its own on training days.

## Planner

Design: `docs/superpowers/specs/2026-12-24-planner-design.md`. An entry with a `ref` points to a
habit or training plan; its title and done state are read live from there (`useEntries`), its own
`done` is unused. A review is stored under the day it looks back at.

## Nutrition

Design: `docs/superpowers/specs/2026-12-24-calorie-tracker-design.md`. Diary entries and meals copy
nutrient values, they never reference a food. `off.ts` talks to Open Food Facts: 10 searches and 15
product reads per minute, so search on submit only, and keep the source credit in the picker.
Never add XP for eating less. `Scanner.tsx` is lazy-loaded (WebAssembly).

## Games

Design: `docs/superpowers/specs/2026-12-24-games-design.md`. `src/features/games/` is the hub and holds
what all games share: finished games, the saved running game (in `meta`), the daily XP limit. Each game
has its own folder and loads on demand. Crosswords (`docs/superpowers/specs/2026-12-25-mini-crossword-design.md`) are dense
5x5 grids generated from `crossword/words.txt`: own clues, 3 to 5 letters, format `Word;clue`, checked by a test.
The puzzle of the day depends on that list and on `PATTERNS`, so changing either changes it for whoever updates first.

### Chess

Design: `docs/superpowers/specs/2026-12-24-chess-design.md`. Mate puzzles are static files in
`src/assets/chess/` (sorted by rating, the levels rely on it). `rules.ts` is the only user of
`chess.js`; keep it out of `lib.ts`, which the XP store imports at app start.

## Knowledge

Design: `docs/superpowers/specs/2026-12-25-knowledge-design.md`. Cards are own texts in `src/features/knowledge/cards/<topic>.txt`,
one per line: `id|title|text|action|source`. Ids are stored in user data, never rename or reuse them; the first letter is the topic.
Never copy texts from Deepstash or books. State lives in `meta['knowledge.state']`. Only `cards.ts` imports the texts, keep it out of
`lib.ts` and `store.ts`, which the XP store loads at app start.

## Leveling (`src/features/game/`)

One global XP system across all modules. `engine.ts` recomputes everything from raw data on
each render (habit entries, `bonusDone` rows, workouts, planner, diary, `meta['game.startDate']`). No XP totals are
stored, so the score cannot drift from what was logged, and the engine is fully unit-tested.

- Four areas (Stärke, Vitalität, Geist, Disziplin). Habits map to an area by category through
  `CATEGORY_AREA`. New modules emit their own events into `computeProgress` and pick an area.
- Each area has its own level; total XP drives the overall level and the rank (E to S).
- Mandatory quests are the habits scheduled that day. A missed one costs XP once the day is
  over; an area never drops below 0, and levels can drop. Bonus quests come from a fixed pool,
  three per day picked by date seed, and give XP without any penalty.
- Daily and weekly bosses (`boss.ts`): XP events are their damage, recomputed day by day; daily drops are
  random but seeded by date. Pictures go to
  `src/assets/bosses/<id>.webp` (an icon shows while one is missing). Character pictures: `src/assets/character/<rank>.webp`.
- Equipment (`loot.ts`) only changes boss damage, never XP. Item ids are stored, never rename them.
- Item sets (`SETS` in `loot.ts`, one per weekly boss) also only change the fight; the leaderboard's `dealt` and `maxHp` ignore them.
  Item pictures: `src/assets/loot/<id>.webp`. The final blow (`KillScene.tsx`) uses `src/assets/attack/<rank>.webp`, the character
  picture until that exists.
- Rewards (hits, critical hits, chests, streak, album): `docs/superpowers/specs/2026-12-25-rewards-design.md`. Only a deed or a tap
  triggers them. `XpEvent.id` seeds the critical hits, keep it stable. Opened chests are stored in `meta['game.openedChests']`.
- Ranks need a passed exam (`exam.ts`); the level only unlocks it. Design: `docs/superpowers/specs/2026-12-25-boss-and-character-design.md`.
- The start date is set on first run, so imported history is never scored.

## Friends (`src/features/friends/`, `server/`)

Design: `docs/superpowers/specs/2026-12-25-friends-design.md`. `payloadOf` in `store.ts` is everything that
leaves the device; never add health data, habits or entries. The server is a Cloudflare Worker with D1
(`cd server && npm run dev`, then `npm test`); deploy it by hand with `npm run deploy`, before the app if the
API changes. The same Cloudflare account holds other projects of the user: only touch `myeveryday-friends`.

## Deploy

Every push to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`) with
`BASE_PATH=/<repo>/`. Routing uses `HashRouter` because Pages has no SPA fallback.
