# Rewards: hits, chests, streak, album

**Why.** Beating a boss, the best moment of the game, happened in a small toast. The user wants checking
things off to feel rewarding enough to come back for.

**Principles.** Rewards answer real deeds only. Nothing plays because a screen was opened: a chest waits
until it is tapped. No login rewards, no countdown pressure, no guilt messages.

**Decided with the user.** Packages 1 and 2 below. Package 3 (friends' news with cheering, group boss) is
left for later.

## 1. The feeling of checking off
- **Hits.** While a boss is on screen, the damage flies out of its picture and the row jolts. The header
  shows the XP on every screen. Android phones buzz briefly; iPhones have no vibration in the browser.
- **Critical hits.** About every tenth deed deals double damage (`isCrit` in `boss.ts`). The draw is
  seeded by day and deed, so unchecking and checking again cannot reroll it. The leaderboard's `dealt`
  leaves them out, because luck must not decide it.
- **Chests.** Every beaten boss leaves a chest on the start screen. The glow shows the rarity shortly
  before the item appears. Until then the item is not listed anywhere, except that weekly bosses announce
  their epic item up front. Opened chests are stored in `meta['game.openedChests']` by `fightKey`; taking a
  win back and earning it again does not fill the chest a second time.
- **Rank.** Passing an exam opens the only full-screen moment of the app, with the character picture of the
  new rank once it exists. Restoring a backup does not trigger it.

## 2. Staying with it
- **Streak** (`streak.ts`). Days in a row with at least one deed that gave XP, shown as a flame in the header.
  One empty day per week (Monday to Sunday) is forgiven: it does not count, but does not end the streak.
  Streaks of single habits stay strict and unchanged.
- **Album.** All 24 items on the status screen, missing ones as shadows.

## Implementation notes
- `useChange` reports how values moved while a component is mounted; the first render never counts.
- In CSS the final state is the resting one and animations only lead there, so reduced motion simply
  switches them off.

**Approaches considered.** Real randomness for critical hits (would need storing every roll and could be
rerolled) and opening chests automatically (breaks the rule that nothing pops up by itself).
