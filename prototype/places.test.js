const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
// The app's side of playing with the server, with a pretend server. Coming and going (ENC-039, ENC-041), waves (ENC-043), matches and nests (BRD-015, COL-016).
async function playing(f) {
  const G = require('./genetics.js'), real = Date.now, s = { T: 1e12, pulls: 0, arrivals: 0, sent: [], said: [], greeted: [], me: { places: ['cave'] }, creatures: [], people: [], more: {} }; Date.now = () => s.T; let tick, stored = { 'oddacre-key': 'k' };
  const ctx = { SERVER: 'http://x', Art: { GENERA: { Bobbin: ['Moombo'] } }, addEventListener() {}, localStorage: { getItem: k => stored[k] ?? null, setItem(k, v) { stored[k] = v; } }, document: { hidden: false, addEventListener() {}, getElementById() {}, querySelector() {} } }; Object.assign(globalThis, ctx, { self: globalThis }); const timers = [globalThis.setInterval, globalThis.clearInterval, globalThis.fetch]; globalThis.setInterval = f => { tick = f; return 1; }; globalThis.clearInterval = () => {};
  s.cr = (id, o = {}) => ({ id, genus: 'Bobbin', species: 'Moombo', hatched: true, opened: true, looks: {}, hatches_at: '2020-01-01T00:00:00Z', place: 'walk', ...o });
  globalThis.fetch = async (u, { method, body }) => { const at = u.replace('http://x/v1/', ''); if (method !== 'GET') s.sent.push([method, at, body && JSON.parse(body)]); let j = s.more[`${method} ${at}`] ?? {}; if (at === 'me' && method === 'GET') { s.pulls++; j = { me: { id: 'me', started: true, ...s.me }, creatures: s.creatures, picked: [], groves: [], invites: [], requests: s.requests || [], friends: s.people.filter(p => p.friend), waves: [] }; } else if (at === 'meadow') j = { people: s.people }; return { ok: true, status: 200, json: async () => structuredClone(j) }; };
  try {
    new Function(fs.readFileSync(path.join(__dirname, '..', 'world', 'live.js'), 'utf8'))(); const nop = () => {}, none = ['sel', 'deal', 'sheet', 'near', 'busy', 'inv', 'opening', 'as'], any = o => new Proxy(o, { get: (q, k) => k in q ? q[k] : none.includes(k) ? null : nop });
    s.meadow = { folk: [] }; s.lands = ['cave', 'lake', 'snow'].map(key => ({ key, land: true, members: [] })); const K = any({ G, make: (g, o) => ({ g, id: 1, ...o }), person: o => ({ ...o }), rand: a => a, t: 0, dist: () => 50, short: n => n, sfx: any({}), toast: t => s.said.push(t), after: (ms, f) => f(), wait: async () => {}, hatch: async () => {} }), here = p => { s.arrivals++; };
    s.X = any({ K, me: { team: [] }, den: { res: [] }, grove: { land: true, key: 'grove', members: [] }, inn: { land: true, key: 'inn' }, cave: s.lands[0], meadow: s.meadow, friends: [], asks: [], sent: [], known: new Set(), nests: [], on: {}, lands: s.lands, here: s.meadow, step: 'done', open: () => true, places: { settle(l, p) { p.going = 0; } }, scatter: here, comeIn: here, greet: p => s.greeted.push(p.name), free: () => [...s.X.me.team, ...s.X.den.res].filter(c => !c.egg) });
    s.live = globalThis.Live.attach(s.X); s.wait = () => new Promise(r => setTimeout(r, 2)); s.go = async (n = 60) => { s.pulls = s.arrivals = 0; for (let i = 0; i < n; i++) { s.T += 1000; tick(); await s.wait(); } }; await s.live.begin(); await s.wait(); await f(s);
  } finally { Date.now = real; [globalThis.setInterval, globalThis.clearInterval, globalThis.fetch] = timers; }
}
const pal = (s, o) => ({ id: 'abcdef12', name: 'Friend', friend: true, met: true, here: true, place: 'meadow', showcase: [s.cr('f1')], ...o });

test('a friend who moves on leaves, arrives once where they went, and nothing keeps asking the server', () => playing(async s => {
  const at = place => { s.people = [pal(s, { place })]; }; s.creatures = [s.cr('m1')]; at('meadow'); await s.go(); assert.equal(s.meadow.folk.length, 1); at('cave'); await s.go(); assert.equal(s.meadow.folk.length, 0); assert.equal(s.lands[0].members.length, 1); assert.ok(s.pulls <= 6, `${s.pulls} checks in a minute`);
  at('meadow'); await s.go(); assert.equal(s.meadow.folk.length, 1); assert.equal(s.lands[0].members.length, 0); assert.equal(s.arrivals, 1); assert.ok(s.pulls <= 6, `${s.pulls} checks in a minute`);
  s.X.here = s.lands[0]; at('cave'); await s.go(); assert.equal(s.lands[0].members.length, 1); at('meadow'); await s.go(); assert.equal(s.lands[0].members.length, 0, 'gone from the cave while you are in it');
  s.X.here = s.meadow; at('snow'); await s.go(); assert.equal(s.meadow.folk.length, 1, 'nobody walks off to a place you have never seen: they are simply in the meadow');
}));
test('whoever you waved at is greeted once, as soon as they answer (ENC-043)', () => playing(async s => {
  s.creatures = [s.cr('m1')]; const q = o => { s.people = [pal(s, { friend: false, met: false, lives_here: true, ...o })]; }; q(); await s.go(20); const p = s.meadow.folk[0]; s.X.near = p; s.more['POST players/abcdef12/wave'] = { met: false, friend: false }; q({ you_waved: true }); s.live.on.wave(); await s.go(3); assert.deepEqual(s.greeted, []); assert.ok(p.hail);
  q({ met: true }); await s.go(4); assert.deepEqual(s.greeted, ['Friend']); await s.go(30); assert.deepEqual(s.greeted, ['Friend'], 'only once');
}));
test('a pick goes out as yes or no, and a match puts one of yours in a nest with its egg (BRD-015, COL-016)', () => playing(async s => {
  s.creatures = [s.cr('m1'), s.cr('m2', { place: 'home' })]; await s.go(20); const a = s.X.me.team[0], card = { ...s.cr('t1'), owner: { id: 'abcdef12', name: 'Friend' }, picked_you: true }; s.more['GET creatures/m1/cards'] = { cards: [card, { ...card, id: 't2', picked_you: false }] }; await s.live.deal(a); assert.equal(s.live.deck(a).cards.length, 2);
  s.more['POST creatures/m1/picks'] = { egg: { id: 'e1' } }; const egg = s.cr('e1', { place: 'nest', opened: false, hatched: false, hatches_at: new Date(s.T + 3e5).toISOString(), parents: [{ ...s.cr('m1'), mine: true }, { ...s.cr('t1'), mine: false }] }); s.creatures = [s.cr('m1', { place: 'nest' }), s.cr('m2'), egg];
  assert.ok(await s.live.choose(a, s.live.deck(a).cards[0], 1)); assert.deepEqual(s.sent.find(q => q[1].endsWith('/picks')), ['POST', 'creatures/m1/picks', { card_id: 't1', yes: true }]); assert.equal(s.X.nests.length, 1); assert.equal(s.X.nests[0].a, a); assert.ok(!s.X.me.team.includes(a) && s.X.me.team.length === 1);
  assert.equal(await s.live.ripen(s.X.nests[0]), false, 'not before the server says so'); s.creatures[2] = { ...egg, hatched: true }; assert.equal(await s.live.ripen(s.X.nests[0]), true); assert.ok(s.sent.some(q => q[1] === 'creatures/e1/open')); s.creatures = [s.cr('m1', { place: 'home' }), s.cr('m2'), s.cr('e1', { place: 'home' })]; s.live.hatched(s.X.nests[0]); await s.go(20); assert.equal(s.X.nests.length, 0); assert.equal(s.X.den.res.length, 2);
}));
test('a swap somebody agreed to is announced, a no never is (PLY-010)', () => playing(async s => {
  const r = { id: 'r1', kind: 'trade', mine: true, from: { id: 'me' }, to: { id: 'abcdef12', name: 'Friend' }, offered: s.cr('m2'), wanted: s.cr('t1') }; s.creatures = [s.cr('m1'), s.cr('m2')]; s.requests = [r, { ...r, id: 'r2', offered: s.cr('m1'), wanted: s.cr('t9') }]; await s.go(20); assert.equal(s.X.sent.length, 2); s.requests = []; s.creatures = [s.cr('m1'), s.cr('t1')]; s.said.length = 0; await s.go(20); assert.deepEqual(s.said, ['Friend said yes! Moombo is yours']);
}));
test('time only counts while someone is touching the phone (ONB-012)', () => playing(async s => {
  s.creatures = [s.cr('m1')]; await s.go(200); const n = s.sent.filter(q => q[1] === 'me/beat').length; assert.ok(n >= 1 && n <= 2, `${n}`);
}));
