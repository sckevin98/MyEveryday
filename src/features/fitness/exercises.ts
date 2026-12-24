import type { Exercise, Muscle } from './lib.ts';

const of = (muscle: Muscle, rows: [id: string, name: string, movement: string, isTimed?: true][]): Exercise[] =>
  rows.map(([id, name, movement, isTimed]) => ({ id, name, muscle, movement, ...(isTimed && { isTimed }) }));

// Ids are stored in plans and workouts: never rename or reuse one.
export const EXERCISES: Exercise[] = [
  ...of('chest', [
    ['bench-press', 'Bankdrücken', 'bench'],
    ['incline-bench-press', 'Schrägbankdrücken', 'incline'],
    ['dumbbell-bench-press', 'Kurzhantel-Bankdrücken', 'bench'],
    ['chest-press', 'Brustpresse', 'machinePress'],
    ['chest-fly', 'Butterfly', 'fly'],
    ['cable-fly', 'Kabelzug-Fliegende', 'fly'],
    ['push-up', 'Liegestütze', 'pushup'],
  ]),
  ...of('back', [
    ['pull-up', 'Klimmzüge', 'pullup'],
    ['lat-pulldown', 'Latzug', 'pulldown'],
    ['barbell-row', 'Langhantelrudern', 'row'],
    ['dumbbell-row', 'Kurzhantelrudern', 'row'],
    ['cable-row', 'Kabelrudern', 'seatedRow'],
    ['deadlift', 'Kreuzheben', 'hinge'],
    ['back-extension', 'Rückenstrecker', 'backExtension'],
  ]),
  ...of('shoulders', [
    ['overhead-press', 'Schulterdrücken', 'overhead'],
    ['dumbbell-shoulder-press', 'Kurzhantel-Schulterdrücken', 'overhead'],
    ['lateral-raise', 'Seitheben', 'lateral'],
    ['front-raise', 'Frontheben', 'frontRaise'],
    ['reverse-fly', 'Reverse Butterfly', 'fly'],
    ['face-pull', 'Face Pulls', 'facePull'],
    ['shrug', 'Shrugs', 'shrug'],
  ]),
  ...of('arms', [
    ['biceps-curl', 'Bizepscurls', 'curl'],
    ['hammer-curl', 'Hammercurls', 'curl'],
    ['barbell-curl', 'Langhantelcurls', 'curl'],
    ['triceps-pushdown', 'Trizepsdrücken am Kabel', 'pushdown'],
    ['skull-crusher', 'Stirndrücken', 'skullCrusher'],
    ['dips', 'Dips', 'dip'],
  ]),
  ...of('legs', [
    ['squat', 'Kniebeugen', 'squat'],
    ['front-squat', 'Frontkniebeugen', 'squat'],
    ['leg-press', 'Beinpresse', 'legPress'],
    ['lunge', 'Ausfallschritte', 'lunge'],
    ['romanian-deadlift', 'Rumänisches Kreuzheben', 'hinge'],
    ['leg-extension', 'Beinstrecker', 'legExtension'],
    ['leg-curl', 'Beinbeuger', 'legCurl'],
    ['hip-thrust', 'Hip Thrust', 'hipThrust'],
    ['calf-raise', 'Wadenheben', 'calf'],
  ]),
  ...of('core', [
    ['plank', 'Plank', 'plank', true],
    ['crunch', 'Crunches', 'crunch'],
    ['cable-crunch', 'Crunches am Gerät', 'crunch'],
    ['leg-raise', 'Beinheben', 'legRaise'],
    ['side-plank', 'Seitstütz', 'plank', true],
  ]),
];
