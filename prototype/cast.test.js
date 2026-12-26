// Every creature Ryan chose is in the game, everywhere, with its pictures and its 3D model (CAST-001, CAST-002).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), root = (...p) => path.join(__dirname, '..', ...p), read = f => fs.readFileSync(root(f), 'utf8');
const lists = (text, from, to, line) => Object.fromEntries([...text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from))).matchAll(line)].map(([, genus, l]) => [genus, l.match(/\w+/g)]));
const app = lists(read('prototype/art.js'), 'const SPECIES', '};', /(\w+): \[(.*)\]/g), server = lists(read('server/app/game/genetics.rb'), 'SPECIES = {', '}.freeze', /"(\w+)" => %w\[(.*?)\]/g), all = Object.values(app).flat();
const cast = {}; let family; for (const l of read('data/creatures/cast.yml').split('\n')) { const m = l.match(/^( *)(\w+):$/); if (m && !m[1]) cast[family = m[2].replace(/s$/, '')] = []; else if (m && m[1].length === 2) cast[family].push(m[2]); }

test('the app, the server and the cast list hold the same 71, in ten families', () => {
  assert.deepEqual(app, server); const sorted = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].sort()])); assert.deepEqual(sorted(app), sorted(cast));
  assert.equal(all.length, 71); assert.equal(new Set(all).size, 71); assert.equal(Object.keys(app).length, 10); for (const l of Object.values(app)) assert.ok(l.length > 1);
});
test('every body wears the skin its recipe says, and no two in a family share one (CRE-012)', async () => {
  const page = { Genetics: {}, matchMedia: () => ({}) }; new Function('self', 'matchMedia', read('world/dress.js') + read('world/look.js'))(page, page.matchMedia); const said = Object.fromEntries([...read('data/creatures/cast.yml').matchAll(/^  (\w+):\n(?:    .*\n)*?    skin_recipe: \{kind: (\w+)/gm)].map(m => [m[1], m[2]]));
  for (const l of Object.values(app)) assert.equal(new Set(l.map(s => said[s])).size, l.length); for (const s of all) { const b = fs.readFileSync(root(`prototype/model/${s}.bin`)), m = await page.Look.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), () => false); assert.equal(m.kind, said[s], s); assert.ok(page.Dress.SKINS[m.kind], m.kind); }
});
test('residents know every family', () => assert.deepEqual([...require('../residents/persona.js').GENERA].sort(), Object.keys(app).sort()));
test('every creature has its pictures and its model, and the app stays small', () => {
  let size = 0; for (const s of all) for (const f of [...['light', 'code', 'extra'].map(k => `prototype/creatures/${s}-${k}.webp`), `prototype/model/${s}.bin`]) { assert.ok(fs.existsSync(root(f)), `${f} is missing`); size += fs.statSync(root(f)).size; } assert.ok(size < 90e6, `${size} bytes`);
});
test('bodies unpack and take their skin: right sizes, triangles that point at real points, eyes, moods, crests and tails', async () => {
  const page = { Genetics: {}, matchMedia: () => ({}) }; new Function('self', 'matchMedia', read('world/dress.js') + read('world/look.js'))(page, page.matchMedia);
  for (const s of all) {
    const b = fs.readFileSync(root(`prototype/model/${s}.bin`)), m = await page.Look.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), k => k === 'body' || k.startsWith('face') || k === 'crest-Tuft'), L = m.layers; assert.equal(m.name, s + '.body'); assert.ok(page.Dress.SKINS[m.kind], m.kind); page.Dress.put(m, m.kind);
    for (const k of ['body', 'face-still', 'face-happy', 'face-own', 'face-closed', 'crest-Tuft']) { assert.equal(L[k].V.length, L[k].n * 28); assert.equal(L[k].T.length, L[k].hard + L[k].soft); assert.ok(L[k].T.reduce((a, v) => Math.max(a, v), 0) < L[k].n, `${s} ${k}`); }
    assert.ok(L['face-still'].eyes.length); assert.deepEqual(m.packs.map(p => p.layers[0]).filter(k => /^(crest|tail)/.test(k)).length, 12);
  }
});
