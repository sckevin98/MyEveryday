# Mini crossword

**Why.** The generated crosswords were loose: most letters belonged to one word only. The user wants them like
the online puzzle of the New York Times, where every letter is crossed.

**Decided with the user.** Dense 5x5 puzzles replace the old ones; that size is enough for now.

## Puzzle
- 5x5 with up to six black squares in the corners, six patterns, mirrored at random. Every white cell belongs
  to an across and a down word of at least three letters.
- `words.txt` holds about 1,650 words of 3 to 5 letters with our own clues. The KWDB data set (8 to 12 letters)
  is gone, and with it the credit and the non-commercial condition it required.
- The generator fills the most restricted word first and steps back on dead ends. It counts steps instead of
  time: the puzzle of the day is seeded by date and must come out the same on every phone.
- Similar words (TAG and TAGE) never meet in one puzzle. Further puzzles avoid the last 100 answers.

## Playing
- Puzzle of the day, the same for everybody, plus as many further ones as wanted. One puzzle runs at a time.
- The clock runs only while the puzzle is on screen. Checking or uncovering a letter counts as help; then no
  time is kept. Solved puzzles store their time in `solvedGames.seconds`.
- After the last letter of a word the cursor jumps to the next word with a gap.
- Solved puzzles and XP of the old format stay; an unfinished old puzzle is dropped.

**Approaches considered.** 15x15 as in the paper (needs tens of thousands of words with clues), a public word
list with generated clues (poor clues, unclear licences), 7x7 (possible later, needs more words).
