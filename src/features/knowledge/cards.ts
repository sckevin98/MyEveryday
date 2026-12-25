/// <reference types="vite/client" />
import { parseCards } from './lib.ts';

// Only the lazy-loaded screen imports this, so the texts stay out of the app start.
const files = import.meta.glob<string>('./cards/*.txt', { query: '?raw', import: 'default', eager: true });

export const CARDS = Object.values(files).flatMap(parseCards);
export const cardById = new Map(CARDS.map((c) => [c.id, c]));
