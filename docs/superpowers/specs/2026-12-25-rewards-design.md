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

## 3. Item sets (added the same day)
- The three items of a weekly boss form a set, one per slot. Two worn items give +5 % damage, all three also
  the ability listed in `SETS` (`loot.ts`); its numbers are constants in `boss.ts`.
- Sets change the fight only. `dealt` ignores them, and the golem set lowers the starting HP but not `maxHp`,
  so the leaderboard stays fair.
- The album is sorted by set, missing items show as shadows.

## 4. The final blow
- A full-screen scene when a deed beats a boss: the boss appears, the character cuts in, a slash (rank E: a
  shock wave) splits the boss, its chest drops and can be opened right away. 1.8 s for a daily, 2.8 s for a
  weekly boss. A tap skips it, and it plays once per fight.
- If one deed beats both bosses, only the weekly one gets the scene; the other chest waits on the start screen.
- Level-ups of the same deed are listed in the scene, a passed rank exam follows after it.
- Built from still pictures and CSS. Videos were ruled out: 16 bosses times 6 ranks, several MB each.
