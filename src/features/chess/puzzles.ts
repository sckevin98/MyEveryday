import { parsePuzzles, type Puzzle } from './lib';

const files = import.meta.glob<string>('../../assets/chess/mate*.txt', { query: '?raw', import: 'default' });
const cache = new Map<number, Promise<Puzzle[]>>();

/** One file per number of moves, loaded when first needed and available offline. */
export function loadPuzzles(mateIn: number): Promise<Puzzle[]> {
  let list = cache.get(mateIn);
  if (!list) {
    list = files[`../../assets/chess/mate${mateIn}.txt`]().then((text) => parsePuzzles(text, mateIn));
    list.catch(() => cache.delete(mateIn));
    cache.set(mateIn, list);
  }
  return list;
}
