// Leaderboard for friends. Stores nicknames and weekly scores, nothing else about a player.
interface Env {
  DB: D1Database;
  JOIN_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

interface Member {
  id: string;
  group_id: string;
}

const MAX_MEMBERS = 30;
const MAX_BODY = 2000;
/** Without 0/O and 1/I, which are easy to mix up when typed from a message. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const isAllowedOrigin = (origin: string) => origin === 'https://sckevin98.github.io' || /^http:\/\/localhost:\d+$/.test(origin);

const random = (length: number) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => ALPHABET[b % ALPHABET.length]).join('');

async function hash(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

// ── input ────────────────────────────────────────────────────────────────────
async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'Zu viele Daten');
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // handled below
  }
  throw new HttpError(400, 'Ungültige Anfrage');
}

function readText(value: unknown, label: string, max: number): string {
  // Control and direction characters could garble the list for everyone else.
  const text = typeof value === 'string' ? value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim() : '';
  if (!text || text.length > max) throw new HttpError(400, `${label}: 1 bis ${max} Zeichen`);
  return text;
}

function readInt(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max) throw new HttpError(400, 'Ungültige Zahl');
  return value;
}

/** Mondays of this and last week; a day of slack covers every time zone. */
function readWeek(value: unknown): string {
  const time = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  const age = (Date.now() - time) / 86_400_000;
  if (!(age > -1 && age < 15) || new Date(time).getUTCDay() !== 1) throw new HttpError(400, 'Ungültige Woche');
  return value as string;
}

// ── actions ──────────────────────────────────────────────────────────────────
async function limit(request: Request, env: Env): Promise<void> {
  const { success } = await env.JOIN_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'local' });
  if (!success) throw new HttpError(429, 'Zu viele Versuche. Warte eine Minute.');
}

async function authenticate(request: Request, env: Env): Promise<Member> {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  const member = token && (await env.DB.prepare('SELECT id, group_id FROM members WHERE token_hash = ?').bind(await hash(token)).first<Member>());
  if (!member) throw new HttpError(401, 'Du bist nicht mehr in dieser Gruppe.');
  return member;
}

async function createGroup(request: Request, env: Env) {
  await limit(request, env);
  const body = await readBody(request);
  const name = readText(body.name, 'Gruppenname', 30);
  const nick = readText(body.nick, 'Spitzname', 20);
  const [groupId, memberId, token] = [crypto.randomUUID(), crypto.randomUUID(), random(32)];
  await env.DB.batch([
    env.DB.prepare('INSERT INTO groups (id, name, code, owner_id) VALUES (?, ?, ?, ?)').bind(groupId, name, random(8), memberId),
    env.DB.prepare('INSERT INTO members (id, group_id, token_hash, nick, joined_at) VALUES (?, ?, ?, ?, ?)').bind(memberId, groupId, await hash(token), nick, Date.now()),
  ]);
  return { token };
}

async function join(request: Request, env: Env) {
  await limit(request, env);
  const body = await readBody(request);
  const nick = readText(body.nick, 'Spitzname', 20);
  const code = readText(body.code, 'Code', 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const group = await env.DB.prepare('SELECT id FROM groups WHERE code = ?').bind(code).first<{ id: string }>();
  if (!group) throw new HttpError(404, 'Diesen Code gibt es nicht.');
  const token = random(32);
  // Checked inside the insert, so two people joining at once cannot exceed the limit.
  const { meta } = await env.DB.prepare(
    `INSERT INTO members (id, group_id, token_hash, nick, joined_at)
     SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM members WHERE group_id = ?2) < ?6`,
  ).bind(crypto.randomUUID(), group.id, await hash(token), nick, Date.now(), MAX_MEMBERS).run();
  if (!meta.changes) throw new HttpError(409, 'Die Gruppe ist voll.');
  return { token };
}

async function readGroup(me: Member, env: Env) {
  const [groups, members, scores] = await env.DB.batch([
    env.DB.prepare('SELECT name, code, owner_id FROM groups WHERE id = ?').bind(me.group_id),
    env.DB.prepare('SELECT id, nick, rank, level FROM members WHERE group_id = ? ORDER BY joined_at').bind(me.group_id),
    env.DB.prepare('SELECT s.member_id, s.week, s.score, s.beaten FROM scores s JOIN members m ON m.id = s.member_id WHERE m.group_id = ?').bind(me.group_id),
  ]);
  const group = groups.results[0] as { name: string; code: string; owner_id: string };
  const rows = scores.results as { member_id: string; week: string; score: number; beaten: number }[];
  return {
    name: group.name,
    code: group.code,
    isOwner: group.owner_id === me.id,
    members: (members.results as { id: string; nick: string; rank: string; level: number }[]).map((m) => ({
      ...m,
      isMe: m.id === me.id,
      weeks: rows.filter((s) => s.member_id === m.id).map(({ week, score, beaten }) => ({ week, score, beaten: beaten === 1 })),
    })),
  };
}

async function update(request: Request, me: Member, env: Env) {
  const body = await readBody(request);
  if (typeof body.rank !== 'string' || !/^[EDCBAS]$/.test(body.rank)) throw new HttpError(400, 'Ungültiger Rang');
  if (!Array.isArray(body.weeks) || body.weeks.length > 2) throw new HttpError(400, 'Ungültige Wochen');
  const weeks = body.weeks.map((w: Record<string, unknown> | null) => ({ week: readWeek(w?.week), score: readInt(w?.score, 999), beaten: w?.beaten === true ? 1 : 0 }));
  await env.DB.batch([
    env.DB.prepare('UPDATE members SET rank = ?, level = ? WHERE id = ?').bind(body.rank, readInt(body.level, 9999), me.id),
    ...weeks.map((w) =>
      env.DB.prepare('INSERT INTO scores (member_id, week, score, beaten) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET score = excluded.score, beaten = excluded.beaten').bind(me.id, w.week, w.score, w.beaten),
    ),
    // Only this and last week are shown, so older ones are not kept.
    env.DB.prepare("DELETE FROM scores WHERE member_id = ? AND week < date('now', '-21 days')").bind(me.id),
  ]);
  return readGroup(me, env);
}

async function remove(memberId: string, me: Member, env: Env) {
  if (memberId !== me.id) {
    const group = await env.DB.prepare('SELECT 1 FROM groups WHERE id = ? AND owner_id = ?').bind(me.group_id, me.id).first();
    if (!group) throw new HttpError(403, 'Nur wer die Gruppe erstellt hat, kann andere entfernen.');
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM scores WHERE member_id IN (SELECT id FROM members WHERE id = ? AND group_id = ?)').bind(memberId, me.group_id),
    env.DB.prepare('DELETE FROM members WHERE id = ? AND group_id = ?').bind(memberId, me.group_id),
    env.DB.prepare(
      `UPDATE groups SET owner_id = (SELECT id FROM members WHERE group_id = ?1 ORDER BY joined_at LIMIT 1)
       WHERE id = ?1 AND owner_id = ?2 AND EXISTS (SELECT 1 FROM members WHERE group_id = ?1)`,
    ).bind(me.group_id, memberId),
    env.DB.prepare('DELETE FROM groups WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM members WHERE group_id = ?1)').bind(me.group_id),
  ]);
  return { ok: true };
}

async function route(request: Request, env: Env): Promise<unknown> {
  const { pathname } = new URL(request.url);
  const action = `${request.method} ${pathname}`;
  if (action === 'POST /groups') return createGroup(request, env);
  if (action === 'POST /join') return join(request, env);
  const me = await authenticate(request, env);
  if (action === 'GET /group') return readGroup(me, env);
  if (action === 'PUT /me') return update(request, me, env);
  if (action === 'DELETE /me') return remove(me.id, me, env);
  const other = /^DELETE \/members\/([0-9a-f-]{36})$/.exec(action);
  if (other) return remove(other[1], me, env);
  throw new HttpError(404, 'Nicht gefunden');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    const headers = new Headers({ Vary: 'Origin', 'Cache-Control': 'no-store' });
    if (isAllowedOrigin(origin)) {
      headers.set('Access-Control-Allow-Origin', origin);
      headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
      headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      headers.set('Access-Control-Max-Age', '86400');
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      return Response.json(await route(request, env), { headers });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status, headers });
      console.error(e);
      return Response.json({ error: 'Der Server hat ein Problem. Versuch es später noch einmal.' }, { status: 500, headers });
    }
  },
} satisfies ExportedHandler<Env>;
