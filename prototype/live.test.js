const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = require('./genetics.js'), read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
globalThis.self = globalThis; globalThis.SERVER = ''; globalThis.Art = { GENERA: { Bobbin: ['Moombo'] } }; new Function(read('world', 'live.js'))(); const { Live } = globalThis;

test('without a server address the app is the self-contained game', () => assert.equal(Live.on, false));
test('a creature looks the same from what the server shows as from all its genes (GEN-015)', () => {
  for (let i = 0; i < 400; i++) { const g = (i % 2 ? G.wild : G.varied)('Bobbin', 'Moombo', i * 7919), seen = { genus: 'Bobbin', species: 'Moombo', hatched: true, looks: Object.fromEntries(G.KEYS.map(k => [k, G.shown(g, k)])) }, h = Live.genes(seen, G); for (const k of G.KEYS) assert.deepEqual(G.shown(h, k), G.shown(g, k)); assert.equal(G.rarity(h), G.rarity(g)); assert.ok(!h.egg); }
});
test('an egg shows its color and nothing else (CRE-007)', () => { const h = Live.genes({ genus: 'Bobbin', hatched: false, looks: { color: ['Coral'] } }, G); assert.ok(h.egg); assert.deepEqual(G.shown(h, 'color'), ['Coral']); });
test('every refusal a player can meet has words', () => {
  const codes = [...new Set([...read('server/app/game/play.rb').matchAll(/refuse\(:(\w+)\)/g)].map(m => m[1]))], inner = ['unknown_genus', 'already_started', 'no_guide', 'bad_place', 'bad_kind', 'not_in_circle', 'last_in_circle', 'gifted_lately'];   // the app never lets you get there
  for (const c of codes) assert.ok(Live.SAY[c] || inner.includes(c), c);
});
