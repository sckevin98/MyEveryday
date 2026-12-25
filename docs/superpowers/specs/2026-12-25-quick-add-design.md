# Quick add, undo and barcode shortcut

**Why.** Check-offs already take one tap on "Heute", but logging anything new meant switching areas first.

**Quick add.** A plus button in the middle of the bottom bar opens a small menu from every screen: food,
barcode, planner entry, weight, habit, training. Each choice opens the existing form and returns to the
screen the user came from (training opens the running workout). The plus takes a slot, so the bar holds
two favorites instead of three. A new area adds its action in `src/features/quickadd/QuickAdd.tsx`.

- Food goes to the meal that fits the time of day and can be changed in the dialog.
- The barcode flow closes after one product; the food flow stays open for several.

**Undo.** Store functions that log or delete return a function that reverts the write. Screens hand it to
`useUndo()`, which shows a toast with "Rückgängig". It replaces the confirm dialog for small things
(diary, meals, foods, plans, planner entries, weight). Habits and workouts keep the confirm dialog, because
they carry history, and get undo on top. Habit taps have no toast: a second tap already reverts them.

**App shortcut.** The manifest has one shortcut, "Barcode scannen", which opens `#/today?add=scan`.
Android shows it on a long press on the app icon; iOS does not support manifest shortcuts.

**Approaches considered.** Inline inputs on "Heute" (screen gets longer, only works there) and a plus
button per area (exists already, needs the area switch). The user picked the global plus button.

**Not included.** Keeping the screen on during workouts (user does not need it), reminders (need a server).
