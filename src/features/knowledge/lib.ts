// Pure knowledge feed: no React, no storage, no card texts.
import { type DateKey } from '../habits/lib.ts';
import { seeded } from '../game/loot.ts';
import { shiftDay } from '../planner/lib.ts';

export const TOPICS = [
  { id: 'psychology', prefix: 'p', label: 'Psychologie' },
  { id: 'productivity', prefix: 'o', label: 'Produktivität' },
  { id: 'fitness', prefix: 'f', label: 'Fitness und Ernährung' },
  { id: 'money', prefix: 'g', label: 'Geld' },
  { id: 'history', prefix: 'h', label: 'Geschichte' },
  { id: 'science', prefix: 'w', label: 'Wissenschaft' },
  { id: 'philosophy', prefix: 's', label: 'Philosophie' },
  { id: 'communication', prefix: 'k', label: 'Kommunikation' },
] as const;

export type TopicId = (typeof TOPICS)[number]['id'];

export interface KnowledgeCard {
  /** Stored in user data, never rename one. */
  id: string;
  topic: TopicId;
  title: string;
  text: string;
  /** Something to try; not every card has one. */
  action?: string;
  source: string;
}

/** One card per line: `id|title|text|action|source`. The first letter of the id names the topic. */
export function parseCards(raw: string): KnowledgeCard[] {
  return raw.split(/\r?\n/).filter(Boolean).map((line) => {
    const [id, title, text, action, source] = line.split('|');
    const topic = TOPICS.find((t) => t.prefix === id[0]);
    if (!topic || !source) throw new Error(`Bad card: ${line}`);
    return { id, topic: topic.id, title, text, ...(action && { action }), source };
  });
}

export interface KnowledgeState {
  /** Card id to the day it was last read. */
  seen: Record<string, DateKey>;
  /** `step` counts the repetitions so far; without `due` it stays in the collection but comes up no more. */
  saved: Record<string, { step: number; due?: DateKey }>;
  hidden: string[];
  /** Topics that are switched off, so a new topic is on by default. */
  topicsOff: TopicId[];
  /** Cards read per day. */
  days: Record<DateKey, number>;
}

export const KNOWLEDGE_KEY = 'knowledge.state';
export const EMPTY_STATE: KnowledgeState = { seen: {}, saved: {}, hidden: [], topicsOff: [], days: {} };

/** Cards per day that give the XP, once. */
export const READ_GOAL = 5;
/** Days until a saved card comes back, each counted from the time before. */
export const REPEAT_DAYS = [3, 10, 30];
/** In the feed every third card is a repetition while some are due. */
const REPEAT_EVERY = 3;

export const parseState = (value: string | undefined): KnowledgeState => ({ ...EMPTY_STATE, ...(value && JSON.parse(value)) });

const isDue = (s: KnowledgeState, id: string, today: DateKey) => {
  const due = s.saved[id]?.due;
  return !!due && due <= today;
};

/** A card counts once per day. Reading a saved card that is due moves it to its next date. */
export function markRead(s: KnowledgeState, id: string, today: DateKey): KnowledgeState {
  if (s.seen[id] === today) return s;
  const next = { ...s, seen: { ...s.seen, [id]: today }, days: { ...s.days, [today]: (s.days[today] ?? 0) + 1 } };
  if (!isDue(s, id, today)) return next;
  const step = s.saved[id].step + 1;
  return { ...next, saved: { ...s.saved, [id]: step < REPEAT_DAYS.length ? { step, due: shiftDay(today, REPEAT_DAYS[step]) } : { step } } };
}

export function toggleSaved(s: KnowledgeState, id: string, today: DateKey): KnowledgeState {
  const { [id]: old, ...rest } = s.saved;
  return { ...s, saved: old ? rest : { ...rest, [id]: { step: 0, due: shiftDay(today, REPEAT_DAYS[0]) } } };
}

export const setHidden = (s: KnowledgeState, id: string, isHidden: boolean): KnowledgeState => ({
  ...s,
  hidden: [...s.hidden.filter((h) => h !== id), ...(isHidden ? [id] : [])],
});

/** Mixes the topics: takes the next card of another topic than the one before, if there is one. */
function mixTopics(cards: KnowledgeCard[]): KnowledgeCard[] {
  const rest = [...cards];
  const mixed: KnowledgeCard[] = [];
  while (rest.length) {
    const i = rest.findIndex((c) => c.topic !== mixed.at(-1)?.topic);
    mixed.push(...rest.splice(Math.max(0, i), 1));
  }
  return mixed;
}

/** Order for one visit: new cards first, then the ones read longest ago, with due repetitions in between. */
export function buildFeed(cards: KnowledgeCard[], s: KnowledgeState, today: DateKey): string[] {
  const shuffled = cards
    .filter((c) => !s.hidden.includes(c.id) && !s.topicsOff.includes(c.topic))
    .map((c) => ({ c, order: seeded(`${today} ${c.id}`) }))
    .sort((a, b) => a.order - b.order)
    .map(({ c }) => c);
  const due = shuffled.filter((c) => isDue(s, c.id, today)).sort((a, b) => s.saved[a.id].due!.localeCompare(s.saved[b.id].due!));
  const fresh = mixTopics(shuffled.filter((c) => !s.seen[c.id] && !due.includes(c)));
  const old = shuffled.filter((c) => s.seen[c.id] && !due.includes(c)).sort((a, b) => s.seen[a.id].localeCompare(s.seen[b.id]));

  const feed: KnowledgeCard[] = [];
  for (const card of [...fresh, ...old]) {
    if (due.length && feed.length % REPEAT_EVERY === REPEAT_EVERY - 1) feed.push(due.shift()!);
    feed.push(card);
  }
  return [...feed, ...due].map((c) => c.id);
}

/** Days with enough cards read, for the leveling engine. */
export const knowledgeDays = (s: KnowledgeState): DateKey[] => Object.keys(s.days).filter((d) => s.days[d] >= READ_GOAL);
