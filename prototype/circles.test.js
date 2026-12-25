const test = require('node:test'), assert = require('node:assert');
const G = require('./genetics.js'), K = require('./circles.js');
const mk = (id, owner, seed, genus = 'A', parents = []) => ({ id, owner, g: G.wild(genus, 'x', seed), parents });
const pool = n => Array.from({ length: n * 2 }, (_, i) => { const c = mk('c' + i, i >> 1, i + 1); c.g = G.starter('A', 'x', i + 1, i % 2 ? null : G.HEIRLOOMS[i % G.HEIRLOOMS.length]); return c; });
const none = () => [];

test('CIR-017 a new creature never lowers variety or treasure', () => {
  for (let s = 0; s < 200; s++) { const p = pool(3), a = K.liveliness(p, 3, [], 0), b = K.liveliness([...p, mk('z', 9, s + 500)], 3, [], 0); for (const k of ['variety', 'treasure']) assert.ok(b.parts[k].have >= a.parts[k].have); assert.ok(b.level >= a.level); }
});
test('CIR-013 every member helps up to the sweet spot, then it levels off and never falls', () => {
  let last = -1; for (let n = 1; n <= 40; n++) { const f = K.liveliness([], n, [], 0).parts.company.full; n <= K.SWEET ? assert.ok(f > last) : assert.strictEqual(f, 1); last = f; }
});
test('CIR-008 a small circle needs less activity', () => assert.ok(K.liveliness([], 3, [], 0).parts.activity.goal < K.liveliness([], 30, [], 0).parts.activity.goal));
test('CIR-020 activity counts the last 7 days only', () => {
  const news = [{ t: 0, kind: 'breed' }, { t: 100, kind: 'trade' }, { t: 160, kind: 'join' }];
  assert.strictEqual(K.liveliness([], 1, news, 101).parts.activity.have, 2); assert.strictEqual(K.liveliness([], 1, news, 169).parts.activity.have, 1);
});
test('CIR-022 the mutation boost runs from none to 1.4', () => {
  assert.strictEqual(K.liveliness([], 1, [], 0).boost, 1);
  const p = pool(12), news = Array.from({ length: 20 }, () => ({ t: 0, kind: 'hatch' })); assert.strictEqual(K.liveliness(p, 12, news, 1, () => 9).boost, 1.4);
  const q = { crest: 0 }, a = p[0].g; let base = 0, more = 0; for (let i = 0; i < 60000; i++) { base += G.breed(a, a, i).mutated.length; more += G.breed(a, a, i, { boost: 1.4 }).mutated.length; } assert.ok(Math.abs(more / base - 1.4) < 0.05, String(more / base));
});
for (const f of [2, 3]) test(`CIR-032 a ${f}-family quest can always be finished, and needs ${f} members`, () => {
  let made = 0;
  for (let s = 0; s < 60; s++) {
    const p = pool(5), q = K.quest(p, none, s * 7919 + 1, f); if (!q) continue; made++;
    assert.strictEqual(q.want.length, f); assert.ok(!p.some(c => K.matches(q, c.g)));
    assert.ok(q.want.every(w => p.some(c => c.g.slots[w.slot].includes(w.name))));
    // Someone breeding on purpose gets there.
    let done = false; const live = p.filter(c => c.g.genus === q.genus);
    for (const a of live) for (const b of live) { if (done || a.owner === b.owner) continue; for (let i = 0; i < 200 && !done; i++) { const x = G.breed(a.g, b.g, i * 31 + s, { preview: 1 }); if (f === 2) done = K.matches(q, x); else for (const c of live) { if (c.owner !== a.owner && c.owner !== b.owner && K.matches(q, G.breed(x, c.g, i, { preview: 1 }))) { done = true; break; } } } }
    assert.ok(done, 'quest ' + s);
  }
  assert.ok(made > 40, 'made ' + made);
});
test('CIR-032 only current members with a creature in the lineage are credited', () => {
  const all = { a: { owner: 1, parents: [] }, b: { owner: 2, parents: ['g'] }, g: { owner: 7, parents: [] } };
  assert.deepStrictEqual(K.credits({ owner: 'me', parents: ['a', 'b'] }, id => all[id], ['me', 1, 2, 3]), ['me', 1, 2]);
});
test('CIR-006 taking out your last creature means leaving', () => {
  const p = [mk('a', 'me', 1), mk('b', 'me', 2), mk('c', 1, 3)]; assert.ok(!K.leaves(p, 'me', 'a')); assert.ok(K.leaves(p, 1, 'c'));
});
