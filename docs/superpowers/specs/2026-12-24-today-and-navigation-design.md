# Today screen, navigation, weight and week review: design

Approved 2026-12-24.

**Navigation.** The app keeps growing, so a fixed tab per module does not scale. The bottom bar
holds "Heute", up to three favorites picked by the user, and "Alle". "Alle" shows every area as a
tile with its scene, grouped by topic. A side drawer and a scrolling tab bar were ruled out: both
hide areas once there are many. Settings moved to a gear in the header.

**Heute.** One screen for the day: open planner entries, habits, training, food, bonus quests.
Everything can be checked off right there.

**Backup.** The data exists only on the device. The app asks for persistent storage, reminds after
7 days without a backup, and hands the file to the share sheet on phones.

**Weight.** One value per day, a chart with raw values and a smoothed trend. No XP: weight is not
a score.

**Week review.** Trainings, habits, food, tasks and XP of a week next to the week before, plus the
gratitude notes. Neutral numbers, no judgement.
