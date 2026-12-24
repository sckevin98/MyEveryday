# Fitness tracker: design

Approved 2026-12-24.

**Intent.** Cover the basics of everyday gym apps: build own plans by tapping exercises with
icons, then log sets with weight and reps. Training feeds the existing leveling.

**Scope**
- About 40 built-in exercises with an icon, filterable by muscle group, plus custom ones.
- Plans: tap exercises, reorder, choose the number of sets.
- Workout: start a plan or train freely; values from last time are prefilled; rest timer after
  each set; the running workout is stored, so closing the app loses nothing.
- History of workouts, and records and history per exercise.
- XP (strength): 30 per training day, 10 per new record, at most 3 records a day. No penalty.
- An optional linked habit is checked off when a workout ends and gives no XP of its own that day.

**Not in scope.** Cardio with distance, supersets, videos.

**Approaches**
- Own pictograms per movement, tinted by muscle group (picked): tiny, offline, match the design.
  Trade-off: similar exercises share an icon.
- Open exercise database with photos: more detail, but large and off-style.

**Decisions left to the builder**
- A record is a better estimated one-rep max (Epley) for weighted sets, or more reps/seconds
  without weight. The first session of an exercise sets the baseline and is not a record.
- Records and XP are recomputed from the logged workouts, never stored.
