# Games area: design

Approved 2026-12-24: one "Spiele" area instead of a tile per game, with chess, Sudoku and crosswords.
2048 and Memory were proposed and dropped; more games only when asked for.

**Shared.** The hub lists the games and marks running ones. A running Sudoku or crossword is saved
after every tap in `meta`, one per game. Finished ones go to `solvedGames`. All games share
15 XP Geist per day (chess puzzle 3, the others 10), so playing never beats a training.

**Sudoku.** Generated on the device. Easy and medium are solvable by single candidates and single
places alone; hard and expert are not. Every puzzle has exactly one solution. Notes, undo, hint.
Only duplicates are marked: showing wrong numbers right away would solve it by trial.

**Crosswords.** Replaced on 2026-12-25 by dense 5x5 puzzles, see `2026-12-25-mini-crossword-design.md`.
