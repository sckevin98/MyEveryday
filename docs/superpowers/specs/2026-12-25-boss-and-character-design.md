# Weekly boss, trophies, character and rank exam

**Why.** Leveling only fills a bar. There is no opponent, no goal for the week and nothing to collect.

**Decided with the user.** Build order: (1) weekly boss and trophies, (2) character and equipment,
(3) rank exam. The character is the young man of the rooftop background.

## 1. Weekly boss
- One boss per week, Monday to Sunday. Every XP event deals its XP as damage, doubled for the area the
  boss is weak to. A missed habit heals it by the XP it costs, never above full HP.
- HP follow the average XP of up to three earlier weeks (x 1.15, at least 150; 250 without history). The
  first week is scaled to the days that are left, because the app may start midweek.
- Once at 0 the boss stays beaten; the next one comes on Monday. If it survives it escapes: no XP
  penalty, and it returns three weeks later. Beaten bosses go to the end of the queue.
- Trophies show how often each boss was beaten; unbeaten ones stay hidden.
- `game/boss.ts` recomputes all of this from the XP events. Nothing is stored.

## 1b. Daily boss
- One per day, with one of eight smaller enemies. HP are 90 % of the average XP of the last seven days, at
  least 30, 40 on the first day. Weakness doubles damage as above; missed habits do not heal it, because
  they are only known when the day is over. The same XP hit the weekly boss as well.

## 2. Character and equipment
- Three slots: weapon, armor, amulet. A weekly boss always drops its own epic item (shown up front).
- A daily boss drops a random common (75 %) or rare (25 %) item. The date seeds the draw, so recomputing
  gives the same item.
- A duplicate raises the item by one level, up to +5; each level is +1 % damage for everything.
- A drop and any change of equipment on a winning day count from the next day on.
- Items only change the boss fight, never XP, so the level keeps showing what was really done.
- One character picture per rank (E to S). Items are icons next to it: generated pictures do not layer.
- Only the choice of worn items is stored (`meta['game.equipment']`), with the day it counts from, so a
  change never rewrites earlier fights. Owned items follow from
  beaten bosses.

## 3. Rank exam
- The level of a rank only unlocks its exam: two or three goals within one week (`EXAMS` in `exam.ts`).
- The week in which the level is reached counts in full. Failing costs nothing, one exam per week.
- A passed rank stays when the level drops. Food is never a goal.

**Approaches considered.** Achievements only (simpler, but gives no weekly goal) and a layered paper doll
(needs hand-drawn, matching art). The user picked boss, trophies, exam and character with item icons.
