# Calorie tracker: design

Approved 2026-12-24.

**Intent.** Log food with as little typing as possible. The user eats the same meals several
times a week, so saved meals are the main path, not an extra.

**Scope**
- Saved meals: compose from foods, or save an already logged meal. One tap logs all items; an
  empty meal slot suggests the meals usually eaten there, and "like yesterday".
- Foods: barcode scan, online search (Open Food Facts), recent and favorite foods from the
  device, own foods, or plain calories.
- Diary per day with four slots, totals for energy, protein, carbs and fat.
- Goals for energy and protein, typed in or roughly estimated. Body data is not stored.
- XP (vitality): 10 for logging at least two slots, 10 for reaching the protein goal.
  Deliberately none for eating little and no penalty for eating more.

**Not in scope.** Weight history, micronutrients, photo recognition.

**Approaches**
- Open Food Facts from the browser (picked): free, CORS enabled, no key or backend.
  Volunteer data, so values are shown and editable before saving.
- Bundled food table: offline, but no branded products and large. Paid APIs need a secret key
  and therefore a backend.

**Constraints**
- 15 product reads and 10 searches per minute and IP: search only on submit, never while typing.
- The data is under the ODbL, so the source is credited where results are shown.
- iOS Safari has no barcode API, so `barcode-detector` (zxing, WebAssembly) is loaded on demand.
  The camera needs https or localhost.
