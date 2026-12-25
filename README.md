# MyEveryday

Self-built everyday tools that replace paid subscriptions, packaged as one installable web app
(PWA) for desktop and phone.

| Module | Status |
|---|---|
| Habit tracker (streaks, heatmap, HabitKit/CSV import) | done |
| Leveling: XP, area levels, ranks E to S, penalties, daily bonus quests | done |
| Daily planner: timeline with fixed times, week view, daily look back, XP | done |
| Fitness tracker: plans, set logging, rest timer, records, XP | done |
| Games: chess mate puzzles, Sudoku, crosswords, unlimited and offline | done |
| Knowledge: 300 own short idea cards to swipe through, saving with repetition, tips go to the planner | done |
| Today screen, week review, weight trend, backup reminder | done |
| Friends: optional leaderboard (Cloudflare Worker in `server/`) | done |
| Calorie tracker: saved meals, barcode scan, Open Food Facts search, goals, XP | done |

Built with Vite, React 19, TypeScript, the [Astryx](https://github.com/meta/astryx) design system,
and Dexie (IndexedDB). All data stays on the device and works offline;
only the optional leaderboard sends a nickname, rank, level and weekly score.

## Develop

```bash
npm install
npm run dev -- --host   # open the printed network URL on your phone (same Wi-Fi)
npm test
```

## Install on a phone

Open the GitHub Pages URL, then choose "Add to Home Screen" (iOS Safari) or "Install app"
(Android Chrome).

## Data

Settings > Data exports a JSON backup and imports MyEveryday backups, old MyHabits backups,
HabitKit exports, and CSV. Export a backup before you switch devices or clear browser data:
the data has no other copy.
