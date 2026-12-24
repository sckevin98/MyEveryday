# Games area: design

Approved 2026-12-24: one "Spiele" area instead of a tile per game, with chess, Sudoku and crosswords.
2048 and Memory were proposed and dropped; more games only when asked for.

**Shared.** The hub lists the games and marks running ones. A running Sudoku or crossword is saved
after every tap in `meta`, one per game. Finished ones go to `solvedGames`. All games share
15 XP Geist per day (chess puzzle 3, the others 10), so playing never beats a training.

**Sudoku.** Generated on the device. Easy and medium are solvable by single candidates and single
places alone; hard and expert are not. Every puzzle has exactly one solution. Notes, undo, hint.
Only duplicates are marked: showing wrong numbers right away would solve it by trial.

**Crosswords.** Generated from two lists. `words.txt` holds about 730 short words with our own clues
and makes the crossings. `kwdb.txt` holds 4,493 words with 8 to 12 letters from the KWDB Open Dataset
v1.0 (kwdb.ch, CC BY-NC 4.0): non-commercial use only, credit is shown on the screen. Changes to the
dataset: duplicates and clues that contain the answer removed, umlauts written as AE, OE, UE. Free-form layout with a clue line below the grid: the
clue-in-cell style is unreadable on a phone. Own letter keys, so the system keyboard never covers
the grid. The last 300 words are not asked again.
