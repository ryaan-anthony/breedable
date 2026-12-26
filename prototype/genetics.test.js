// Run: node --test prototype/*.test.js
const test = require('node:test'), assert = require('node:assert');
const G = require('./genetics.js');
const N = 40000;
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) < tol, `${what}: got ${got.toFixed(4)}, want ${want}`);
const all = (over = {}) => { const g = G.wild('A', 'x', 1); for (const k of G.KEYS) { const n = G.SLOTS[k].alleles[0][0]; g.slots[k] = [n, n]; } Object.assign(g.slots, over); return g; };

test('GEN-003 at least 200,000 visible variants', () => assert.ok(G.variants() >= 200000, String(G.variants())));

test('GEN-012 same inputs give the same child', () => {
  const a = G.wild('A', 'x', 1), b = G.wild('A', 'y', 2);
  assert.deepStrictEqual(G.breed(a, b, 99), G.breed(a, b, 99));
  assert.notDeepStrictEqual(G.breed(a, b, 99).slots, G.breed(a, b, 100).slots);
});

test('BRD-001 different genera cannot breed', () => assert.throws(() => G.breed(G.wild('A', 'x', 1), G.wild('B', 'y', 2), 3)));

test('GEN-004, GEN-005 two carriers show a hidden gene a quarter of the time', () => {
  const p = all({ crest: ['Tuft', 'Spire'] }); let n = 0;
  for (let i = 0; i < N; i++) if (G.shown(G.breed(p, p, i), 'crest')[0] === 'Spire') n++;
  near(n / N, 0.25, 0.012, 'Spire rate');
});

test('GEN-005 two colors both show', () => assert.deepStrictEqual(G.shown(all({ color: ['Sky', 'Clay'] }), 'color'), ['Clay', 'Sky']));

test('GEN-011 species is 50/50', () => {
  const a = G.wild('A', 'x', 1), b = G.wild('A', 'y', 2); let n = 0;
  for (let i = 0; i < N; i++) if (G.breed(a, b, i).species === 'x') n++;
  near(n / N, 0.5, 0.01, 'species');
});

test('GEN-006, BRD-011 mutation rate and new-partner bonus', () => {
  // Epic crest parents: a reroll almost never lands on the same gene, so counted ≈ rolled.
  const p = all({ crest: ['Plumes', 'Plumes'] }); let plain = 0, novel = 0;
  for (let i = 0; i < N * 3; i++) {
    plain += G.breed(p, p, i).mutated.some(m => m.slot === 'crest');
    novel += G.breed(p, p, i, { novel: true }).mutated.some(m => m.slot === 'crest');
  }
  near(plain / (N * 3), 0.025 * 0.99, 0.002, 'base');
  near(novel / (N * 3), 0.0375 * 0.99, 0.0025, 'novel');
});

test('GEN-007 mutations land on tiers at 50/30/14/5/1, on either side equally', () => {
  const p = all({ crest: ['Plumes', 'Plumes'] }), c = [0, 0, 0, 0, 0], side = [0, 0]; let n = 0;
  for (let i = 0; i < N * 15; i++) { const b = G.breed(p, p, i); for (const m of b.mutated) if (m.slot === 'crest') { n++; side[m.side]++; c[G.tierOf('crest', b.slots.crest[m.side])]++; } }
  [50, 30, 14, 5].forEach((w, t) => near(c[t] / n, w / 99, 0.015, G.TIERS[t]));
  assert.strictEqual(c[4], 0);   // rerolling the same gene is not a mutation
  near(side[0] / n, 0.5, 0.02, 'side');
});

test('GEN-007 a Legendary can appear by mutation', () => {
  const p = all(); let hit = false;
  for (let i = 0; i < N * 5 && !hit; i++) hit = G.breed(p, p, i).slots.crest.includes('Plumes');
  assert.ok(hit);
});

test('GEN-012 the new-partner flag is stored and replays the same offspring', () => {
  const a = G.wild('A', 'x', 1), b = G.wild('A', 'y', 2);
  for (let i = 0; i < 500; i++) { const c = G.breed(a, b, i, { novel: i % 2 === 0, boost: 1 + i % 3 / 10 }); assert.deepStrictEqual(G.breed(a, b, c.seed, { novel: c.novel, boost: c.boost }), c); }
});

test('GEN-018 previews never show a gene the parents lack', () => {
  for (let i = 0; i < 3000; i++) { const a = G.wild('A', 'x', i), b = G.wild('A', 'y', i + 5e5), c = G.breed(a, b, i, { preview: true }); assert.strictEqual(c.mutated.length, 0); }
});

test('GEN-017 wild genes are three quarters Common', () => {
  let c = 0; for (let i = 0; i < N; i++) c += G.tierOf('crest', G.wild('A', 'x', i).slots.crest[0]) === 0;
  near(c / N, 0.75, 0.01, 'Common');
});

test('GEN-017 wild eggs never carry Rare or better', () => {
  for (let i = 0; i < 5000; i++) { const g = G.wild('A', 'x', i); for (const k of G.KEYS) for (const n of g.slots[k]) assert.ok(G.tierOf(k, n) < 2); }
});

test('GEN-016 a starter shows its heirloom and every child carries it', () => {
  for (const h of G.HEIRLOOMS) {
    const s = G.starter('A', 'x', 5, h);
    assert.deepStrictEqual(G.shown(s, h.slot), [h.name]);
    for (let i = 0; i < 200; i++) { const b = G.breed(s, G.wild('A', 'y', i), i); if (!b.mutated.some(m => m.slot === h.slot)) assert.ok(b.slots[h.slot].includes(h.name)); }
  }
});

test('GEN-015 a reveal always names a gene the parent really hides', () => {
  let seen = 0;
  for (let i = 0; i < 5000; i++) {
    const a = G.wild('A', 'x', i), b = G.wild('A', 'y', i + 9e5), c = G.breed(a, b, i);
    for (const s of G.story(a, b, c)) for (const side of s.reveals) { seen++; assert.strictEqual(G.hidden([a, b][side], s.slot), c.slots[s.slot][side]); }
  }
  assert.ok(seen > 500);
});

test('BRD-004 close family blocked, cousins allowed', () => {
  const P = { kid: ['ma', 'pa'], sis: ['ma', 'pa'], half: ['ma', 'zed'], cousin: ['sis', 'zoe'], grand: ['kid', 'yan'] };
  const of = id => P[id] || [];
  for (const [a, b] of [['kid', 'ma'], ['kid', 'sis'], ['kid', 'half'], ['grand', 'ma']]) { assert.ok(G.related(a, b, of), a + b); assert.ok(G.related(b, a, of), b + a); }
  assert.ok(!G.related('grand', 'cousin', of)); assert.ok(!G.related('ma', 'pa', of));
});

test('BRD-002 cooldown is 4, 7, 10, 13', () => assert.deepStrictEqual([1, 2, 3, 4].map(G.cooldown), [4, 7, 10, 13]));

test('The gene list matches specs/genetics.md', () => {
  const spec = require('node:fs').readFileSync(require('node:path').join(__dirname, '../specs/genetics.md'), 'utf8').split('## Gene list')[1];
  const name = { color: 'Color (codominant)', pattern: 'Pattern', ink: 'Pattern color', eyes: 'Eyes', crest: 'Crest', tail: 'Tail', size: 'Size', aura: 'Aura' };
  for (const k of G.KEYS) assert.ok(spec.includes(`- ${name[k]}: ${G.SLOTS[k].alleles.map(([n, t]) => n + ' ' + 'CUREL'[t]).join(', ')}\n`), k);
});

const seeds = s => { const r = G.rng(s); return () => Math.floor(r() * 4294967296); };
test('GEN-019 every look a first egg can have is equally likely', () => {
  for (const k of ['color', 'pattern', 'crest', 'tail', 'eyes', 'size']) { const c = {}; for (let i = 0; i < N; i++) { const v = G.shown(G.varied('A', 'x', i), k)[0]; c[v] = (c[v] || 0) + 1; } const l = Object.values(c); l.forEach(v => near(v / N, 1 / l.length, 0.012, k)); assert.ok(l.length > 2); }
  for (let i = 0; i < 5000; i++) { const g = G.varied('A', 'x', i); for (const k of G.KEYS) for (const n of g.slots[k]) assert.ok(G.tierOf(k, n) < 2); }
});
test('GEN-020 the first egg is never a copy of either parent', () => {
  let copies = 0; for (let i = 0; i < 4000; i++) { const next = seeds(i), a = G.starter('A', 'x', next(), G.HEIRLOOMS[i % 11]), b = G.guide(a, ['y', 'z', 'w'], next), c = G.breed(a, b, G.fresh(a, b, { novel: true }, next, true), { novel: true }); assert.ok(!G.looks(a).some((v, j) => v === G.looks(b)[j])); for (const p of [a, b]) copies += G.alike(c, p, true); } assert.strictEqual(copies, 0);
});
test('GEN-020 rerolling never adds mutations and barely moves rare genes', () => {
  let one = 0, two = 0, rare = 0, plain = 0; for (let i = 0; i < N; i++) { const next = seeds(i), a = G.varied('A', 'x', next()), b = G.varied('A', 'y', next()); a.slots.crest = b.slots.crest = ['Tuft', 'Spire']; const f = G.breed(a, b, next()), g = G.breed(a, b, G.fresh(a, b, {}, next)); one += f.mutated.length > 0; two += g.mutated.length > 0; plain += G.shown(f, 'crest')[0] === 'Spire'; rare += G.shown(g, 'crest')[0] === 'Spire'; }
  near(two / N, one / N, 0.01, 'mutations'); near(rare / N, plain / N, 0.05, 'hidden Epic showing'); console.log('Spire shows', (plain / N).toFixed(3), 'then', (rare / N).toFixed(3));
});

test('GEN-020 rerolling never fishes for hidden rare genes', () => {
  for (const [slot, gene, cover] of [['pattern', 'Stars', 'Plain'], ['crest', 'Spire', 'Tuft'], ['tail', 'Lantern', 'Stub'], ['ink', 'Glow', 'Cream'], ['eyes', 'Silver', 'Hazel']]) {
    let one = 0, two = 0; for (let i = 0; i < N; i++) { const next = seeds(i), a = all({ color: ['Clay', 'Clay'] }), b = all({ color: ['Fern', 'Sky'], crest: ['Nubs', 'Nubs'], tail: ['Puff', 'Puff'], pattern: ['Spots', 'Spots'] }); b.species = 'y'; a.slots[slot] = [cover, gene]; const has = g => g.slots[slot].includes(gene); one += has(G.breed(a, b, next())); two += has(G.breed(a, b, G.fresh(a, b, {}, next))); }
    near(two / N, one / N, 0.012, 'carried ' + gene);
  }
});
