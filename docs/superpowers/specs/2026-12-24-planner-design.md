# Daily planner: design

Approved 2026-12-24. Inspired by paper-style digital day planners; only ideas are reused, all
texts and visuals are our own.

**Intent.** Plan the day with fixed times, in a simple way.

**Scope**
- Day view: hour timeline (6 to 23 by default, adjustable), entries with start and duration,
  plus entries without a time. Tapping an hour adds an entry there.
- Week view: seven days at a glance, tapping one opens it.
- One "important" flag instead of an urgent/important matrix.
- Habits and training plans can be put on the timeline. Checking a habit there checks the habit
  itself; a training entry is done once a workout of that plan was finished that day.
- Open tasks from earlier days move to today with one tap.
- A look back at yesterday: four yes/no questions and one line of gratitude.
- XP (discipline): 5 per done task, at most 5 a day, and 10 for the look back. No penalty.
  Habit and training entries only give their own XP.

**Not in scope.** Month and year pages, delegating, notes, goals per life area, reminders while
the app is closed (needs a server).

**Approach.** Own module on the existing Dexie database. A calendar library was ruled out: too
heavy for one day column. Syncing an external calendar was ruled out: it needs accounts and a backend.
