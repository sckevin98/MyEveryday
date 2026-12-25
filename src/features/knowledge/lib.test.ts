import { describe, expect, test } from 'vitest';
import { CARDS } from './cards.ts';
import { buildFeed, EMPTY_STATE, knowledgeDays, type KnowledgeState, markRead, parseState, setHidden, toggleSaved, TOPICS } from './lib.ts';

const today = '2026-12-25';
const topicOf = (id: string) => CARDS.find((c) => c.id === id)!.topic;

describe('cards', () => {
  test('300 cards with unique ids and titles, and enough in every topic', () => {
    expect(CARDS).toHaveLength(300);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(300);
    expect(new Set(CARDS.map((c) => c.title)).size).toBe(300);
    for (const t of TOPICS) expect(CARDS.filter((c) => c.topic === t.id).length).toBeGreaterThanOrEqual(37);
  });

  test('every text fits on one phone screen', () => {
    expect(CARDS.filter((c) => c.text.length > 230 || c.title.length > 45 || (c.action?.length ?? 0) > 90).map((c) => c.id)).toEqual([]);
  });
});

describe('feed', () => {
  test('new cards come first and topics alternate', () => {
    const feed = buildFeed(CARDS, { ...EMPTY_STATE, seen: { p01: '2026-12-20', p02: '2026-12-10' } }, today);
    expect(feed).toHaveLength(300);
    expect(feed.slice(-2)).toEqual(['p02', 'p01']);
    expect(feed.slice(0, 100).some((id, i) => i > 0 && topicOf(id) === topicOf(feed[i - 1]))).toBe(false);
  });

  test('hidden cards and switched off topics stay out', () => {
    const feed = buildFeed(CARDS, { ...EMPTY_STATE, hidden: ['w01'], topicsOff: ['money'] }, today);
    expect(feed).not.toContain('w01');
    expect(feed.some((id) => topicOf(id) === 'money')).toBe(false);
  });

  test('a due card is the third one, a card due later is not repeated early', () => {
    const s: KnowledgeState = { ...EMPTY_STATE, seen: { p01: '2026-12-22', p02: '2026-12-24' }, saved: { p01: { step: 0, due: today }, p02: { step: 0, due: '2026-12-27' } } };
    const feed = buildFeed(CARDS, s, today);
    expect(feed[2]).toBe('p01');
    expect(feed.at(-1)).toBe('p02');
    expect(feed).toHaveLength(300);
  });

  test('due cards show even when everything else is hidden', () => {
    const only = CARDS.slice(0, 2);
    const saved = Object.fromEntries(only.map((c) => [c.id, { step: 0, due: today }]));
    expect(buildFeed(only, { ...EMPTY_STATE, saved }, today)).toHaveLength(2);
  });
});

describe('state', () => {
  test('a card counts once per day, five make a day', () => {
    let s = EMPTY_STATE;
    for (const id of ['p01', 'p01', 'p02', 'p03', 'p04']) s = markRead(s, id, today);
    expect(s.days[today]).toBe(4);
    expect(knowledgeDays(s)).toEqual([]);
    s = markRead(s, 'p05', today);
    expect(knowledgeDays(s)).toEqual([today]);
    expect(EMPTY_STATE.days).toEqual({});
  });

  test('a saved card comes back after 3, 10 and 30 days, then rests in the collection', () => {
    let s = toggleSaved(EMPTY_STATE, 'p01', today);
    expect(s.saved.p01).toEqual({ step: 0, due: '2026-12-28' });
    expect(markRead(s, 'p01', '2026-12-26').saved.p01.due).toBe('2026-12-28');
    s = markRead(s, 'p01', '2026-12-28');
    expect(s.saved.p01).toEqual({ step: 1, due: '2027-01-07' });
    s = markRead(s, 'p01', '2027-01-07');
    s = markRead(s, 'p01', '2027-02-06');
    expect(s.saved.p01).toEqual({ step: 3 });
    expect(toggleSaved(s, 'p01', today).saved).toEqual({});
  });

  test('hiding can be taken back, old states get the missing fields', () => {
    expect(setHidden(setHidden(EMPTY_STATE, 'p01', true), 'p01', false).hidden).toEqual([]);
    expect(parseState('{"hidden":["p01"]}')).toEqual({ ...EMPTY_STATE, hidden: ['p01'] });
    expect(parseState(undefined)).toEqual(EMPTY_STATE);
  });
});
