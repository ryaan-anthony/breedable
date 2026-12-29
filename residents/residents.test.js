const test = require('node:test'), assert = require('node:assert');
const { persona, awake, nextVisit, eggsToday, theirDay, dayOf, PACES } = require('./persona.js'), M = require('./mind.js'), { Resident } = require('./resident.js'), G = require('../prototype/genetics.js');

const DAY = 864e5, T = Date.UTC(2027, 0, 5, 18), folk = Array.from({ length: 2000 }, (_, i) => persona(i + 1));
let n = 0; const creature = (o = {}) => { const g = G.wild('Bobbin', 'Moombo', ++n); return { id: 'c' + n, genus: 'Bobbin', species: 'Moombo', place: 'home', hatched: true, generation: 0, rarity: 1, hides: [], hatches_at: new Date(T - 9 * DAY).toISOString(), looks: Object.fromEntries(Object.keys(G.SLOTS).map(k => [k, G.shown(g, k)])), ...o }; };
const world = (o = {}) => ({ me: { id: 'me', started: true }, creatures: [], friends: [], picked: [], requests: [], waves: [], ...o });

test('a resident is the same person every time, and they differ (RES-004, RES-016)', () => {
  assert.deepEqual(persona(7), persona(7)); assert.ok(new Set(folk.map(p => JSON.stringify([p.up, p.loves, p.dream]))).size > 1900);
  for (const k of PACES) { const share = folk.filter(p => p.kind === k.kind).length / folk.length; assert.ok(Math.abs(share - k.share) < .04, `${k.kind} ${share}`); }
});
test('most are casual: a few short visits, only when awake (RES-017)', () => {
  const daily = folk.map(p => p.visits * (p.stay[0] + p.stay[1]) / 2), mean = daily.reduce((a, b) => a + b) / daily.length; assert.ok(mean < 45, `${mean} minutes a day`);
  for (const p of folk.slice(0, 300)) assert.ok(awake(p, nextVisit(p, T)) && nextVisit(p, T) > T);
});
test('about one egg a day at most, and three for the keenest (RES-017)', () => {
  let sum = 0; for (const p of folk) for (let d = 0; d < 30; d++) { const e = eggsToday(p, T + d * DAY); assert.ok(e >= p.eggs[0] && e <= p.eggs[1]); sum += e; }
  assert.ok(sum / folk.length / 30 < 1);
});
test('each person has one day in seven, whatever the hour (RES-018)', () => {
  for (const p of folk.slice(0, 200)) { let days = 0; for (let d = 0; d < 7; d++) days += theirDay(p, 'someone', 7, T + d * DAY); assert.equal(days, 1); }
});

// A pretend server that says yes to everything and remembers what it was asked.
const play = async (p, me, extra = {}, turns = 400, step) => {
  let t = T; const calls = [], api = async (m, path, body) => { if (m !== 'GET') { calls.push({ day: dayOf(p, t), path, body }); if (path === 'requests') me.me.asked_at = new Date(t).toISOString(); } if (path === 'me') return me; if (path === 'meadow') return { people: extra.people || [] }; if (path.startsWith('friends/')) return { creatures: extra.theirs.filter(c => c.owner_id === path.split('/')[1]) }; if (path.endsWith('/cards')) return { cards: extra.cards || [] }; return { id: 'new' }; };
  const born = i => new Resident(p, api, { now: () => t, real: () => t, random: G.rng(p.i * 1e4 + i) }); let r = born(0); for (let i = 0; i < turns; i++) { if (step && i % step === step - 1) r = born(i); const at = await r.turn(); assert.ok(at > t, 'time moves on'); t = at; } return { calls, days: (t - T) / DAY };
};
const per = (calls, key) => { const c = {}; for (const q of calls) { const k = key(q); c[k] = (c[k] || 0) + 1; } return Math.max(0, ...Object.values(c)); };

for (const [how, step] of [['', 0], [', even when restarted all day long', 5]]) test('the keenest never pesters: one thing asked a day, once a week per person' + how + ' (RES-018)', async () => {
  const theirs = ['a', 'b', 'c'].flatMap(o => [creature({ owner_id: o }), creature({ owner_id: o, species: 'Dorbit' })]), me = world({ creatures: [creature({ place: 'walk' }), creature(), creature(), creature({ species: 'Dorbit' })], friends: ['a', 'b', 'c'].map(id => ({ id })) }), owner = id => theirs.find(c => c.id === id)?.owner_id; let asked = 0;
  for (const p of folk.filter(p => p.kind === 'keen').slice(0, 12)) {
    const { calls } = await play(p, { ...me, me: { ...me.me } }, { theirs, people: [{ id: 'z' }] }, 1500, step), asks = calls.filter(c => c.path === 'requests').map(c => ({ ...c, who: owner(c.body.wanted_id) })); asked += asks.length;
    assert.ok(per(asks, c => c.day) <= 1); assert.ok(per(asks, c => c.who + c.day) <= 1); assert.ok(asks.every(c => c.body.kind === 'trade'));
    for (const w of ['a', 'b', 'c']) { const d = [...new Set(asks.filter(q => q.who === w).map(q => q.day))]; for (let i = 1; i < d.length; i++) assert.ok(d[i] - d[i - 1] >= 7); }
  }
  assert.ok(asked > 20, 'it still asks sometimes');
});
test('no more eggs once it has made enough today (RES-017)', async () => {
  const p = folk.find(p => p.kind === 'keen'), fresh = () => creature({ generation: 1, hatched: false, hatches_at: new Date(T + 40 * DAY).toISOString() }), me = world({ creatures: [creature({ place: 'walk' }), creature(), creature(), fresh(), fresh(), fresh()] }), cards = [creature({ owner_id: 'a' }), creature({ owner_id: 'b' })], { calls } = await play(p, me, { cards });
  assert.equal(calls.filter(c => c.path.endsWith('/picks')).length, 0);
});
test('it picks a few cards on a visit and passes on others, and never waves again at someone it has met (RES-006, RES-017)', async () => {
  const cards = Array.from({ length: 12 }, () => creature({ owner_id: 'a' })), me = world({ creatures: [creature({ place: 'walk' }), creature()] }), l = folk.filter(p => p.eggs[0] > 0).slice(0, 10); let yes = 0, no = 0;
  for (const p of l) { const { calls, days } = await play(p, me, { cards, people: [{ id: 'z', met: true }] }, 300); const picks = calls.filter(c => c.path.endsWith('/picks')); yes += picks.filter(c => c.body.yes).length / days; no += picks.filter(c => !c.body.yes).length; assert.ok(!calls.some(c => c.path.endsWith('/wave'))); }
  assert.ok(yes / l.length > .5 && yes / l.length < 40, yes / l.length); assert.ok(no > 0);
});
test('whoever picked one of its creatures nearly always gets picked back, until it goes to nest (RES-006, RES-019)', async () => {
  let got = 0; for (let i = 0; i < 400; i++) { const r = new Resident(persona(3), async (m, path, body) => path === 'me' ? world({ picked: ['c'] }) : path.endsWith('/cards') ? { cards: [{ id: 'x', picked_you: true }, { id: 'y', picked_you: true }, { id: 'z' }] } : (assert.notEqual(body.card_id, 'z'), n_.push(body), { egg: body.yes ? {} : null }), { random: G.rng(i) }), n_ = []; await r.reply(); got += n_[0].yes; assert.equal(n_.filter(b => b.yes).length <= 1, true); assert.equal(n_.length, n_[0].yes ? 1 : 2); }
  assert.ok(got > 320 && got < 395, got);
});
test('it only swaps fairly (RES-004)', () => {
  const p = { ...folk.find(p => p.kind === 'regular'), fuzzy: 0 }, poor = creature({ rarity: 0, looks: {} }), rich = creature({ rarity: 4 }), ask = (offered, wanted) => ({ id: 'ffffff', kind: 'trade', offered, wanted });
  assert.equal(M.answer(ask(rich, poor), p), true); for (let i = 0; i < 50; i++) assert.equal(M.answer(ask(poor, rich), p), false);
});
test('it answers everyone who is waiting, even at night (RES-019)', async () => {
  const p = persona(3); let t = Date.UTC(2026, 0, 5); while (awake(p, t)) t += 3600e3; const calls = [], c = creature(), r = new Resident(p, async (method, path) => { calls.push(method + ' ' + path); return { creatures: [], requests: [{ id: 'q', kind: 'trade', offered: creature({ rarity: 4 }), wanted: c }, { id: 'mine', mine: true }], waves: [{ id: 'x' }, { id: 'y' }] }; }, { now: () => t });
  await r.reply(); assert.deepEqual(calls, ['GET me', 'POST players/x/wave', 'POST players/y/wave', 'POST requests/q/accept']);
});
test('a restart does not wake everyone to play at once', async () => {
  let at = 0; for (const p of folk.slice(0, 200)) { const r = new Resident(p, async () => world({ creatures: [creature({ place: 'walk' })] }), { now: () => T }); await r.turn(); if (r.visit <= T + 60e3) at++; } assert.ok(at < 10, `${at} at once`);
});
test('a restart in the middle of its night does not wake it (RES-017)', async () => {
  const p = persona(3); let t = Date.UTC(2026, 0, 5); while (awake(p, t)) t += 3600e3; const calls = [];
  const r = new Resident(p, async (method, path) => { calls.push(method + ' ' + path); return { me: { id: 'me', started: true }, creatures: [], friends: [], requests: [], waves: [{ id: 'x' }] }; }, { now: () => t, random: () => .5 });
  const next = await r.turn(); assert.deepEqual(calls, ['GET me']); assert.ok(next > t && awake(p, next));
});
test('what it offers in a swap is fair to anyone, whatever its own favorites (RES-004)', () => {
  const p = { ...persona(3), loves: 'Bobbin' }, mine = [1, 2, 3, 4].map(i => ({ id: 'm' + i, owner_id: 'me', genus: 'Bobbin', hatched: true, place: 'home', rarity: 0, looks: {} })), c = r => [{ id: 't', genus: 'Peeper', hatched: true, rarity: r, looks: {} }], me = { me: { id: 'me' }, creatures: mine, requests: [] };
  assert.equal(M.wish(c(1), me, p), null, 'a plain one it happens to love is no swap for an uncommon one'); assert.equal(M.wish(c(0), me, { ...p, loves: 'Peeper' }).wanted.id, 't');
});
