const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
// People coming and going between the meadow and the places to explore, with a pretend server (ENC-039, ENC-041).
test('a friend who moves on leaves, arrives once where they went, and nothing keeps asking the server', async () => {
  const G = require('./genetics.js'), real = Date.now; let T = 1e12, tick, place = 'meadow', pulls = 0, arrivals = 0; Date.now = () => T;
  const ctx = { SERVER: 'http://x', Art: { GENERA: { Bobbin: ['Moombo'] } }, addEventListener() {}, localStorage: { getItem: () => 'k', setItem() {} }, document: { hidden: false, addEventListener() {}, getElementById() {} } }; Object.assign(globalThis, ctx, { self: globalThis }); const timers = [globalThis.setInterval, globalThis.clearInterval, globalThis.fetch]; globalThis.setInterval = f => { tick = f; return 1; }; globalThis.clearInterval = () => {};
  const cr = id => ({ id, genus: 'Bobbin', species: 'Moombo', hatched: true, opened: true, looks: {}, hatches_at: '2020-01-01T00:00:00Z', place: 'walk' }), pal = () => ({ id: 'abcdef12', name: 'Friend', friend: true, here: true, place, showcase: [cr('f1')] });
  globalThis.fetch = async u => { let j = {}; if (u.endsWith('/me')) { pulls++; j = { me: { id: 'me', started: true }, creatures: [cr('m1')], circles: [], requests: [], friends: [pal()], invites: [], waves: [] }; } else if (u.endsWith('/meadow')) j = { people: [pal()] }; return { ok: true, status: 200, json: async () => j }; };
  try {
    new Function(fs.readFileSync(path.join(__dirname, '..', 'world', 'live.js'), 'utf8'))(); const nop = () => {}, odd = ['sel', 'deal', 'sheet', 'saved', 'guide', 'near', 'busy'], any = o => new Proxy(o, { get: (q, k) => k in q ? q[k] : odd.includes(k) ? null : nop });
    const meadow = { folk: [] }, lands = ['cave', 'lake', 'snow'].map(key => ({ key, land: true, members: [] })), K = any({ G, make: g => ({ g, id: 1 }), person: o => ({ ...o }), rand: a => a, t: 0, short: n => n, sfx: any({}) });
    const X = any({ K, me: { team: [] }, den: { res: [] }, circles: [], meadow, friends: [], asks: [], sent: [], on: {}, lands, here: meadow, step: 'done', open: () => true, arrive: p => { arrivals++; meadow.folk.push(p); }, settle: (l, p) => { p.going = 0; } }), wait = () => new Promise(r => setTimeout(r, 2));
    await globalThis.Live.attach(X).begin(); await wait(); const minute = async () => { pulls = arrivals = 0; for (let i = 0; i < 60; i++) { T += 1000; tick(); await wait(); } };
    await minute(); assert.equal(meadow.folk.length, 1); place = 'cave'; await minute(); assert.equal(meadow.folk.length, 0); assert.equal(lands[0].members.length, 1); assert.ok(pulls <= 6, `${pulls} checks in a minute`);
    place = 'meadow'; await minute(); assert.equal(meadow.folk.length, 1); assert.equal(lands[0].members.length, 0); assert.equal(arrivals, 1); assert.ok(pulls <= 6, `${pulls} checks in a minute`);
    X.here = lands[0]; place = 'cave'; await minute(); assert.equal(lands[0].members.length, 1); place = 'meadow'; await minute(); assert.equal(lands[0].members.length, 0, 'gone from the cave while you are in it');
  } finally { Date.now = real; [globalThis.setInterval, globalThis.clearInterval, globalThis.fetch] = timers; }
});
