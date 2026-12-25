// Breedable circle rules. Pure functions, no DOM. Runs in the browser and in Node (specs/circles.md).
// A pool is every creature living in one circle: { id, owner, g, parents, gen }.
(function (root) {
  const G = typeof module !== 'undefined' ? require('./genetics.js') : root.Genetics;
  const WEEK = 168, SWEET = 8, VARIETY = 40, TREASURE = 12, STEP = 0.1;   // starting values, tune from playtests
  const COUNTS = ['breed', 'hatch', 'trade', 'gift'];

  // How lively a circle is. Counts only, never averages, so nobody's creature can drag it down (CIR-014, CIR-017).
  function liveliness(pool, members, news, now, kin = () => 0) {
    const genes = new Set(), rare = new Set(); let family = 0;
    for (const c of pool) {
      for (const k of G.KEYS) for (const n of c.g.slots[k]) genes.add(k + n);
      for (const k of G.visibleSlots(c.g)) for (const n of G.shown(c.g, k)) if (G.tierOf(k, n) >= 2) rare.add(c.id + k + n);
      family += Math.min(kin(c.id), 6) / 3;                                  // CIR-031
    }
    const busy = news.filter(e => now - e.t < WEEK && COUNTS.includes(e.kind)).length;
    const part = (have, goal) => ({ have: Math.floor(have), goal, full: Math.min(1, have / goal) });
    const parts = {
      company: part(members, SWEET),                                         // CIR-013: levels off, never falls
      variety: part(genes.size, VARIETY),                                    // CIR-018
      treasure: part(rare.size + family, TREASURE),                          // CIR-019
      activity: part(busy, Math.max(4, Math.ceil(members * 0.75))),          // CIR-020; a small circle needs less (CIR-008)
    };
    const sum = Object.values(parts).reduce((s, p) => s + p.full, 0) / 4, level = Math.min(5, 1 + Math.floor(sum * 5));
    return { parts, level, boost: +(1 + STEP * (level - 1)).toFixed(2) };    // CIR-022
  }

  const has = (g, w) => G.visibleSlots(g).includes(w.slot) && G.shown(g, w.slot).includes(w.name);
  const matches = (q, g) => g.genus === q.genus && q.want.every(w => has(g, w));

  // A quest is built from a pairing that really works, so it can always be finished (CIR-032).
  // families: how many different members' creatures it takes, 2 or 3.
  const ASK = ['color', 'pattern', 'crest', 'tail', 'eyes', 'aura'], DULL = ['Plain', 'None'];
  function quest(pool, parentsOf, seed, families = 2) {
    const r = G.rng(seed), one = l => l[Math.floor(r() * l.length)];
    let best = null;
    for (let n = 0; n < 160 && pool.length > 1; n++) {
      const a = one(pool), b = one(pool);
      if (a.owner === b.owner || a.g.genus !== b.g.genus || G.related(a.id, b.id, parentsOf)) continue;
      let far = null;
      if (families > 2) {
        far = one(pool.filter(c => c.g.genus === a.g.genus && c.owner !== a.owner && c.owner !== b.owner && !G.related(a.id, c.id, parentsOf) && !G.related(b.id, c.id, parentsOf)));
        if (!far) continue;
      }
      const kids = Array.from({ length: 48 }, (_, i) => { const x = G.breed(a.g, b.g, seed + n * 97 + i, { preview: 1 }); return far ? G.breed(x, far.g, seed + n * 89 + i, { preview: 1 }) : x; });
      const kid = kids[0], sides = far ? [a, b, far] : [a, b], looks = ASK.flatMap(slot => G.shown(kid, slot).filter(m => !DULL.includes(m)).map(name => ({ slot, name })));
      // Each side must bring a look that no other side carries.
      const only = sides.map(s => looks.filter(w => s.g.slots[w.slot].includes(w.name) && sides.every(o => o === s || !o.g.slots[w.slot].includes(w.name))));
      if (only.some(l => !l.length)) continue;
      const want = only.map(one);
      if (new Set(want.map(w => w.slot)).size < want.length) continue;
      const q = { genus: a.g.genus, want };
      if (pool.some(c => matches(q, c.g))) continue;                         // nobody has it yet
      const odds = kids.filter(k => matches(q, k)).length / kids.length;
      if (odds < (far ? 0.04 : 0.1)) continue;
      const score = want.reduce((s, w) => s + G.tierOf(w.slot, w.name), 0) + r() * 0.5;
      if (!best || score > best.score) best = { ...q, score, species: a.g.species };
    }
    return best && { genus: best.genus, want: best.want, species: best.species };
  }

  // Members who share the credit: current members whose creatures are in its lineage, plus whoever hatched it (CIR-032).
  function credits(c, get, members) {
    const own = new Set([c.owner]), walk = id => { const p = get(id); if (p) { own.add(p.owner); p.parents.forEach(walk); } };
    c.parents.forEach(walk);
    return members.filter(m => own.has(m));
  }

  // Moving the last creature out means leaving (CIR-006).
  const leaves = (pool, owner, id) => !pool.some(c => c.owner === owner && c.id !== id);

  const api = { WEEK, SWEET, liveliness, quest, matches, has, credits, leaves };
  if (typeof module !== 'undefined') module.exports = api; else root.Circles = api;
})(typeof self !== 'undefined' ? self : this);
