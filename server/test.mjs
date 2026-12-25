// Runs against `npm run dev` (local database, nothing reaches Cloudflare).
import assert from 'node:assert/strict';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8787';
async function call(method, path, { token, body, raw } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), Origin: 'https://sckevin98.github.io' },
    body: raw ?? (body && JSON.stringify(body)),
  });
  return { status: res.status, cors: res.headers.get('Access-Control-Allow-Origin'), data: await res.json() };
}
const monday = (weeksAgo) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - weeksAgo * 7);
  return d.toISOString().slice(0, 10);
};
const me = (over) => ({ rank: 'D', level: 7, weeks: [{ week: monday(0), score: 124, beaten: true }, { week: monday(1), score: 80, beaten: false }], ...over });

const anna = (await call('POST', '/groups', { body: { name: 'Testgruppe', nick: 'Anna' } })).data.token;
const { data: group, cors } = await call('GET', '/group', { token: anna });
assert.equal(cors, 'https://sckevin98.github.io');
assert.match(group.code, /^[A-Z2-9]{8}$/);
assert.equal(group.isOwner, true);

// Codes may be typed in lower case and with separators.
const typed = `${group.code.slice(0, 4)}-${group.code.slice(4)}`.toLowerCase();
const ben = (await call('POST', '/join', { body: { code: typed, nick: ' Ben\u202e ' } })).data.token;
assert.equal((await call('POST', '/join', { body: { code: 'NOPE2345', nick: 'X' } })).status, 404);
assert.equal((await call('POST', '/join', { body: { code: group.code, nick: '' } })).status, 400);

const updated = await call('PUT', '/me', { token: ben, body: me() });
const row = updated.data.members.find((m) => m.isMe);
assert.deepEqual([row.nick, row.rank, row.level, row.weeks.length], ['Ben', 'D', 7, 2]);
assert.equal((await call('PUT', '/me', { token: ben, body: me({ weeks: [{ week: monday(0), score: 130, beaten: true }] }) })).data.members.find((m) => m.isMe).weeks.find((w) => w.week === monday(0)).score, 130);
assert.ok(!JSON.stringify(updated.data).includes('token'));

for (const bad of [{ rank: 'Z' }, { level: -1 }, { level: 1.5 }, { weeks: [{ week: '2020-01-06', score: 1 }] }, { weeks: [{ week: monday(0), score: 1000 }] }, { weeks: [null] }, { weeks: 'x' }]) {
  assert.equal((await call('PUT', '/me', { token: ben, body: me(bad) })).status, 400, JSON.stringify(bad));
}
assert.equal((await call('PUT', '/me', { token: ben, raw: 'x'.repeat(3000) })).status, 413);
assert.equal((await call('PUT', '/me', { token: ben, raw: '[]' })).status, 400);
assert.equal((await call('GET', '/group')).status, 401);
assert.equal((await call('GET', '/group', { token: 'wrong' })).status, 401);

// A member of another group can neither see nor remove anyone here.
const eve = (await call('POST', '/groups', { body: { name: 'Andere', nick: 'Eve' } })).data.token;
const annaId = group.members[0].id;
await call('DELETE', `/members/${annaId}`, { token: eve });
assert.equal((await call('DELETE', `/members/${annaId}`, { token: ben })).status, 403);
assert.equal((await call('GET', '/group', { token: anna })).data.members.length, 2);

// The owner leaves: Ben takes over, and may then remove others.
await call('DELETE', '/me', { token: anna });
assert.equal((await call('GET', '/group', { token: anna })).status, 401);
assert.equal((await call('GET', '/group', { token: ben })).data.isOwner, true);
const cleo = (await call('POST', '/join', { body: { code: group.code, nick: 'Cleo' } })).data.token;
const cleoId = (await call('GET', '/group', { token: cleo })).data.members.find((m) => m.isMe).id;
assert.equal((await call('DELETE', `/members/${cleoId}`, { token: ben })).status, 200);
assert.equal((await call('GET', '/group', { token: cleo })).status, 401);
await call('DELETE', '/me', { token: ben });
await call('DELETE', '/me', { token: eve });

// An empty group is gone, and bulk joining is stopped.
const statuses = [];
// Cloudflare counts with a delay, so the live server needs some more tries than the local one.
for (let i = 0; i < 60 && !statuses.includes(429); i++) {
  statuses.push((await call('POST', '/join', { body: { code: group.code, nick: 'Z' } })).status);
  if (i > 12) await new Promise((r) => setTimeout(r, 300));
}
assert.equal(statuses[0], 404);
assert.ok(statuses.includes(429), String(statuses));
console.log('ok');
