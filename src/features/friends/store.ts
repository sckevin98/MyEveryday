import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import type { GameState } from '../game/store';
import { type FriendGroup, scoreOf } from './lib';

const API = import.meta.env.DEV ? 'http://127.0.0.1:8787' : 'https://myeveryday-friends.kevinschaefer-981.workers.dev';
const TOKEN_KEY = 'friends.token';
/** Last answer of the server, so the list also shows without a connection. */
const GROUP_KEY = 'friends.group';
/** Several check-offs in a row become one request. */
const SYNC_DELAY = 3000;

const readToken = async () => (await db.meta.get(TOKEN_KEY))?.value;
const saveGroup = (group: FriendGroup) => db.meta.put({ key: GROUP_KEY, value: JSON.stringify(group) });
const forget = () => db.meta.bulkDelete([TOKEN_KEY, GROUP_KEY]);

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await readToken();
  let res: Response;
  try {
    res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error('Keine Verbindung zur Rangliste.');
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  // Removed from the group, or the group is gone. Only if the token is still the one that was refused.
  if (res.status === 401 && token && token === (await readToken())) await forget();
  if (!res.ok) throw new Error(data.error ?? 'Die Rangliste antwortet gerade nicht.');
  return data;
}

/** Undefined while loading, null without a group. */
export function useFriendGroup(): FriendGroup | null | undefined {
  return useLiveQuery(async () => {
    const row = (await readToken()) && (await db.meta.get(GROUP_KEY));
    return row ? (JSON.parse(row.value) as FriendGroup) : null;
  });
}

async function enter(path: string, body: unknown): Promise<void> {
  const { token } = await call<{ token: string }>('POST', path, body);
  await db.meta.put({ key: TOKEN_KEY, value: token });
  await saveGroup(await call<FriendGroup>('GET', '/group'));
}

export const createGroup = (name: string, nick: string) => enter('/groups', { name, nick });
export const joinGroup = (code: string, nick: string) => enter('/join', { code, nick });

export async function leaveGroup(): Promise<void> {
  await call('DELETE', '/me');
  await forget();
}

export async function removeMember(id: string): Promise<void> {
  await call('DELETE', `/members/${id}`);
  await saveGroup(await call<FriendGroup>('GET', '/group'));
}

/** Everything about the player that leaves the device, besides the nickname. */
const payloadOf = (p: GameState) => ({
  rank: p.rank.rank,
  level: p.overall.level,
  weeks: p.fights.slice(-2).map((f) => ({ week: f.from, score: scoreOf(f), beaten: !!f.beatenOn })),
});

export async function sync(p: GameState): Promise<void> {
  if (await readToken()) await saveGroup(await call<FriendGroup>('PUT', '/me', payloadOf(p)));
}

/** Sends the score on app start and after every change of it. Does nothing without a group. */
export function useFriendsSync(p: GameState | undefined): void {
  const payload = p && JSON.stringify(payloadOf(p));
  const hasGroup = !!useFriendGroup();
  useEffect(() => {
    if (!p || !hasGroup) return;
    // Without a connection the next change or start tries again.
    const send = () => void sync(p).catch(() => undefined);
    const timer = setTimeout(send, SYNC_DELAY);
    window.addEventListener('online', send);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', send);
    };
    // `p` is a new object on every database change; only a changed payload is worth a request.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [payload, hasGroup]);
}
