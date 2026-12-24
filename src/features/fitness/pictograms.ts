export interface Pictogram {
  head: [x: number, y: number];
  /** Stroked in the text color. */
  body: string;
  /** Equipment and floor, stroked in the muscle color. */
  gear: string;
}

const disc = (x: number, y: number, r = 5) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const STAND = 'M24 17V31L19 43M24 31L29 43';
const FLOOR = 'M5 43H43';

// Stick figures on a 48 x 48 grid, one per movement; similar exercises share one.
export const PICTOGRAMS: Record<string, Pictogram> = {
  bench: { head: [9, 28], body: 'M14 30H30L36 35V43M20 30V19', gear: `M6 35H29M11 35V43M26 35V43${disc(20, 13)}` },
  incline: { head: [13, 16], body: 'M15 21L23 34H33V43M17 25L29 18', gear: `M9 22L19 38H28M18 38V43${disc(33, 15)}` },
  machinePress: { head: [16, 12], body: 'M16 17V32H28V43M16 21H32', gear: 'M10 14V37H22M15 37V43M33 13V29M33 21H41V43' },
  fly: { head: [24, 9], body: `${STAND}M24 18C17 17 12 19 9 25M24 18C31 17 36 19 39 25`, gear: 'M5 27H13M35 27H43' },
  pushup: { head: [39, 20], body: 'M34 23L8 38M33 24V38', gear: FLOOR },
  pullup: { head: [24, 14], body: 'M24 21V32L20 43M24 32L28 43M24 21L15 17V6M24 21L33 17V6', gear: 'M7 5H41' },
  pulldown: { head: [24, 18], body: 'M24 25V36L17 43M24 36L31 43M24 25L14 21V11M24 25L34 21V11', gear: 'M24 3V9M8 12L13 9H35L40 12' },
  row: { head: [38, 13], body: 'M33 17L17 23L22 32L19 43M31 18L25 28L32 31', gear: disc(36, 33) },
  seatedRow: { head: [15, 13], body: 'M15 18V34L27 30L36 36M15 22L18 28H27', gear: 'M8 38H22M27 23V31M27 27H43M40 28V43' },
  hinge: { head: [38, 13], body: 'M33 17L17 22L22 32L19 43M31 18V33', gear: disc(31, 38) },
  backExtension: { head: [40, 21], body: 'M35 23L22 27L9 40M33 24L29 29', gear: 'M22 32V43M16 43H28M6 36L12 43' },
  overhead: { head: [24, 16], body: 'M24 22V32L19 43M24 32L29 43M24 23L15 18V8M24 23L33 18V8', gear: 'M6 7H42M8 3V11M40 3V11' },
  lateral: { head: [24, 9], body: `${STAND}M24 19H9M24 19H39`, gear: 'M8 14V24M40 14V24' },
  frontRaise: { head: [18, 9], body: 'M18 14V30L15 43M18 30L22 43M18 18H34', gear: disc(38, 18, 4) },
  facePull: { head: [16, 12], body: 'M16 17V31L12 43M16 31L21 43M16 20L25 23L25 14', gear: 'M25 14H42M42 6V43' },
  shrug: { head: [24, 9], body: `${STAND}M24 17L15 20V30M24 17L33 20V30`, gear: 'M10 31H20M28 31H38M7 20V11M4 14L7 11L10 14M41 20V11M38 14L41 11L44 14' },
  curl: { head: [19, 9], body: 'M19 14V30L16 43M19 30L23 43M19 18L20 28L30 23', gear: disc(33, 19) },
  pushdown: { head: [17, 10], body: 'M17 15V31L14 43M17 31L21 43M17 19L16 27L28 30', gear: 'M32 4V30M26 31H38' },
  skullCrusher: { head: [10, 29], body: 'M15 30H30L36 35V43M20 30V19L12 15', gear: `M6 35H29M11 35V43M26 35V43${disc(9, 12, 4)}` },
  dip: { head: [24, 9], body: 'M24 16V30L22 38L28 42M24 16L15 18L13 26M24 16L33 18L35 26', gear: 'M7 27H17M31 27H41M12 27V43M36 27V43' },
  squat: { head: [28, 10], body: 'M26 16L17 29L31 30L27 43H32', gear: disc(20, 15) },
  legPress: { head: [9, 21], body: 'M11 26L17 37L25 25L34 20', gear: 'M5 29L12 41H22M29 11L40 28' },
  lunge: { head: [23, 9], body: 'M23 14V28L34 30V43H38M23 28L18 38L8 42', gear: disc(17, 16, 4) },
  legExtension: { head: [16, 10], body: 'M16 15V29H27L37 21', gear: `M10 14V33H25M17 33V43${disc(40, 18, 4)}` },
  legCurl: { head: [8, 27], body: 'M13 30H30L36 18', gear: `M6 35H33M11 35V43M29 35V43${disc(38, 14, 4)}` },
  hipThrust: { head: [8, 20], body: 'M13 24H29L36 28V43H40', gear: `M5 29H15V43${disc(26, 17)}` },
  calf: { head: [20, 8], body: 'M20 13V28V37L26 40M20 17V27', gear: 'M23 44H33M39 32V14M34 19L39 14L44 19' },
  plank: { head: [39, 23], body: 'M34 26L8 39M33 27V39H39', gear: FLOOR },
  crunch: { head: [14, 21], body: 'M17 26L23 39L32 27L37 39M18 28L27 27', gear: FLOOR },
  legRaise: { head: [8, 36], body: 'M13 38H26L33 17M15 38', gear: `${FLOOR}M40 27C41 21 40 17 38 14M35 15L38 13L41 16` },
  custom: { head: [24, 9], body: `${STAND}M24 18L13 23M24 18L35 23`, gear: 'M9 19V28M39 19V28' },
};
