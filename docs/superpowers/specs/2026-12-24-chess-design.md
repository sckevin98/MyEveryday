# Chess mate trainer: design

Requested 2026-12-24: random positions without a daily limit, showing in how many moves to mate.

**Data.** 10,088 puzzles from the Lichess puzzle database (CC0), shipped as text files
`src/assets/chess/mateN.txt` (`id|fen|moves|rating`, sorted by rating), so it works offline.
Filter: theme `mateIn1..5`, popularity >= 85, >= 200 plays, rating deviation <= 90, taken evenly
from the first 628k rows. Every line was replayed with chess.js: it ends in mate after exactly N
moves. An engine generating positions was ruled out: positions from real games teach more and need
no computing on the phone.

**Rules.** `chess.js` (BSD-2-Clause) in `rules.ts`, loaded with the screen, not at app start.
The first move of a puzzle is the opponent's. Any mating move counts, otherwise only the listed one.

**Difficulty.** Thirds of each file, so every combination has puzzles.

**Pieces.** Colin M.L. Burnett's set from Wikimedia Commons, used under its BSD license.

**XP.** 3 XP Geist per solved puzzle, five per day at most, so practising longer stays practice.
Puzzles whose solution was shown do not count.
