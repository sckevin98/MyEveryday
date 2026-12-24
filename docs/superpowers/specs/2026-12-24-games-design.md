# Games area: design

Approved 2026-12-24: one "Spiele" area instead of a tile per game, with chess, Sudoku and crosswords.
2048 and Memory were proposed and dropped; more games only when asked for.

**Shared.** The hub lists the games and marks running ones. A running Sudoku or crossword is saved
after every tap in `meta`, one per game. Finished ones go to `solvedGames`. All games share
15 XP Geist per day (chess puzzle 3, the others 10), so playing never beats a training.

**Sudoku.** Generated on the device. Easy and medium are solvable by single candidates and single
places alone; hard and expert are not. Every puzzle has exactly one solution. Notes, undo, hint.
Only duplicates are marked: showing wrong numbers right away would solve it by trial.

**Crosswords.** Generated from our own German word list with about 730 clues, because no freely
licensed German clue collection was found. Free-form layout with a clue line below the grid: the
clue-in-cell style is unreadable on a phone. Own letter keys, so the system keyboard never covers
the grid. Words of the last puzzle are not used in the next one.
