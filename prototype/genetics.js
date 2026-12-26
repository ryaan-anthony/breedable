// Breedable genetics engine. Pure functions, no DOM. Runs in the browser and in Node.
// Same parents + seed + version + new-partner flag + circle boost always give the same child (GEN-012).
(function (root) {
  const VERSION = 1, VARIED = 2;   // VARIED marks first eggs, which roll differently (GEN-019)
  const TIERS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  const MUTATION = 0.025;          // per slot (GEN-006)
  const NOVELTY = 1.5;             // first-time partners (BRD-011)
  const MUTATION_WEIGHT = [50, 30, 14, 5, 1];  // by tier (GEN-007)
  const WILD_WEIGHT = [75, 25, 0, 0, 0];       // wild eggs never hold Rare+ (GEN-017)

  // Alleles run from most to least dominant, so rare looks tend to hide (GEN-005).
  // Each entry is [name, tier index].
  const SLOTS = {
    color: { label: 'Color', codominant: true, alleles: [['Clay', 0], ['Fern', 0], ['Sky', 0], ['Honey', 0], ['Plum', 1], ['Coral', 1], ['Frost', 2], ['Midnight', 3], ['Sunrise', 4]] },
    pattern: { label: 'Pattern', alleles: [['Plain', 0], ['Spots', 0], ['Stripes', 1], ['Patches', 1], ['Swirls', 2], ['Rings', 2], ['Stars', 3]] },
    ink: { label: 'Pattern color', alleles: [['Cream', 0], ['Cocoa', 0], ['Berry', 1], ['Mint', 1], ['Gold', 2], ['Glow', 3]] },
    eyes: { label: 'Eyes', alleles: [['Hazel', 0], ['Blue', 0], ['Violet', 1], ['Green', 2], ['Silver', 3]] },
    crest: { label: 'Crest', alleles: [['Tuft', 0], ['Nubs', 0], ['Feelers', 1], ['Curls', 1], ['Antlers', 2], ['Spire', 3], ['Plumes', 4]] },
    tail: { label: 'Tail', alleles: [['Stub', 0], ['Puff', 0], ['Fan', 1], ['Ribbon', 2], ['Lantern', 3]] },
    size: { label: 'Size', alleles: [['Medium', 0], ['Little', 0], ['Large', 1]] },
    aura: { label: 'Aura', alleles: [['None', 0], ['Sparks', 1], ['Bubbles', 2], ['Fireflies', 3], ['Aurora', 4]] },
  };
  const KEYS = Object.keys(SLOTS);
  const rank = (slot, name) => SLOTS[slot].alleles.findIndex(a => a[0] === name);
  const tierOf = (slot, name) => SLOTS[slot].alleles[rank(slot, name)][1];

  // Heirlooms: one Rare or Epic gene per new player, never found in wild eggs (GEN-016).
  const HEIRLOOMS = [];
  for (const slot of ['pattern', 'eyes', 'crest', 'tail', 'aura'])
    for (const [name, t] of SLOTS[slot].alleles) if (t === 2 || t === 3) HEIRLOOMS.push({ slot, name });

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Pick a tier present in the slot by weight, then an allele of that tier evenly.
  function roll(slot, weights, r) {
    const list = SLOTS[slot].alleles;
    const tiers = [...new Set(list.map(a => a[1]))].filter(t => weights[t] > 0);
    let x = r() * tiers.reduce((s, t) => s + weights[t], 0);
    let tier = tiers[tiers.length - 1];
    for (const t of tiers) { x -= weights[t]; if (x < 0) { tier = t; break; } }
    const pool = list.filter(a => a[1] === tier);
    return pool[Math.floor(r() * pool.length)][0];
  }

  function wild(genus, species, seed) {
    const r = rng(seed), slots = {};
    for (const k of KEYS) slots[k] = [roll(k, WILD_WEIGHT, r), roll(k, WILD_WEIGHT, r)];
    return { genus, species, slots, seed, version: VERSION };
  }

  // A first egg gives every Common and Uncommon look the same chance to show, so no two players start alike (GEN-019).
  // In a wild roll the dominant looks win too often. The second gene is a wild roll that can't cover the first. Auras stay special.
  function varied(genus, species, seed) {
    const r = rng(seed), slots = {};
    for (const k of KEYS) {
      const list = SLOTS[k].alleles.filter(a => WILD_WEIGHT[a[1]] > 0), see = k === 'aura' ? roll(k, WILD_WEIGHT, r) : list[Math.floor(r() * list.length)][0], other = roll(k, WILD_WEIGHT, r);
      slots[k] = [see, rank(k, other) < rank(k, see) ? see : other];
    }
    return { genus, species, slots, seed, version: VARIED };
  }

  // A starter also shows its owner's heirloom and always passes it on.
  function starter(genus, species, seed, heirloom) {
    const g = varied(genus, species, seed);
    if (heirloom) g.slots[heirloom.slot] = [heirloom.name, heirloom.name];
    return g;
  }

  // What you can see in one slot: one allele, or two when both colors show.
  function shown(g, slot) {
    const [a, b] = g.slots[slot];
    const [hi, lo] = rank(slot, a) <= rank(slot, b) ? [a, b] : [b, a];
    return SLOTS[slot].codominant && hi !== lo ? [hi, lo] : [hi];
  }
  function hidden(g, slot) {
    const see = shown(g, slot);
    if (see.length === 2) return null;
    const [a, b] = g.slots[slot];
    return a === b ? null : (a === see[0] ? b : a);
  }
  // A creature is as rare as the rarest thing you can see on it (GEN-009).
  // With no pattern there is no pattern color to see.
  function visibleSlots(g) {
    return KEYS.filter(k => k !== 'ink' || shown(g, 'pattern')[0] !== 'Plain');
  }
  function rarity(g) {
    return Math.max(...visibleSlots(g).flatMap(k => shown(g, k).map(n => tierOf(k, n))));
  }

  function breed(first, second, seed, opts = {}) {
    if (first.genus !== second.genus) throw new Error('BRD-001: same genus only');
    const r = rng(seed), slots = {}, mutated = [];
    const novel = !!opts.novel, boost = opts.boost || 1, chance = opts.preview ? 0 : MUTATION * (novel ? NOVELTY : 1) * boost;   // boost: a lively circle (CIR-022)
    for (const k of KEYS) {
      const pair = [first.slots[k][r() < 0.5 ? 0 : 1], second.slots[k][r() < 0.5 ? 0 : 1]];
      if (r() < chance) {
        const side = r() < 0.5 ? 0 : 1, gene = roll(k, MUTATION_WEIGHT, r);
        if (gene !== pair[side]) { pair[side] = gene; mutated.push({ slot: k, side }); }
      }
      slots[k] = pair;           // [from first, from second]
    }
    const species = r() < 0.5 ? first.species : second.species;   // GEN-011
    return { genus: first.genus, species, slots, seed, version: VERSION, novel, boost, mutated };
  }

  // What anyone notices first: shape, body color, pattern, crest and tail.
  const looks = g => [g.species, shown(g, 'color')[0], shown(g, 'pattern')[0] + (shown(g, 'pattern')[0] === 'Plain' ? '' : shown(g, 'ink')[0]), shown(g, 'crest')[0], shown(g, 'tail')[0]];
  // Two creatures pass for copies when they share a shape and body color, or nearly everything else.
  function alike(a, b, strict) { const x = looks(a), y = looks(b), n = x.filter((v, i) => v !== y[i]).length; return n < 2 || (x[0] === y[0] && x[1] === y[1] && (strict || n < 3)); }
  // The guide's creature: one that shares none of those looks with yours, so your offspring is clearly a mix.
  function guide(first, species, next) { let g, n = 0; const x = looks(first); do g = starter(first.genus, species[Math.floor(next() / 4294967296 * species.length)], next(), null); while (n++ < 80 && looks(g).some((v, i) => v === x[i])); return g; }
  // Picks the seed for an egg. If the offspring passes for a copy of a parent, roll again, a few times at most (GEN-020).
  // A second roll can't bring a mutation or change which Rare or better genes it shows or carries, and parents who look alike get their first roll, so this can't be used to fish for rare genes.
  // once: the egg with the guide, one per player. It is held to more, with more tries, and never has its parent's shape and body color together.
  function fresh(first, second, opts, next, once = false) {
    const seed = next(), one = breed(first, second, seed, opts);
    const tries = once ? 400 : 12, rare = g => KEYS.map(k => g.slots[k].filter(n => tierOf(k, n) > 1).sort() + '/' + shown(g, k).filter(n => tierOf(k, n) > 1)).join() + shown(g, 'pattern').includes('Plain'), good = c => (once || (!c.mutated.length && rare(c) === rare(one))) && !alike(c, first, once) && !alike(c, second, once);
    if (!once && (one.mutated.length || alike(first, second))) return seed;
    for (let s = seed, c = one, n = 0; ; s = next(), c = breed(first, second, s, opts)) { if (good(c)) return s; if (++n > tries) return seed; }
  }

  // Where each visible look came from, and which hidden genes it gives away (GEN-015).
  function story(first, second, child) {
    return visibleSlots(child).map(slot => {
      const see = shown(child, slot);
      const mutation = child.mutated.find(m => m.slot === slot && see.includes(child.slots[slot][m.side]));
      const from = [0, 1].filter(i => see.includes(child.slots[slot][i]) &&
        !child.mutated.some(m => m.slot === slot && m.side === i));
      const reveals = from.filter(i => !shown([first, second][i], slot).includes(child.slots[slot][i]));
      return { slot, see, from, reveals, mutation: !!mutation };
    });
  }

  // Blocked within two generations: parent, grandparent, full or half sibling (BRD-004).
  function related(a, b, parentsOf) {
    const pa = parentsOf(a), pb = parentsOf(b);
    const up = (p) => p.concat(p.flatMap(parentsOf));
    return a === b || up(pa).includes(b) || up(pb).includes(a) || pa.some(x => pb.includes(x));
  }

  const cooldown = (breeds) => 4 + 3 * (breeds - 1);   // hours, after the nth breed (BRD-002)

  function variants() {
    let n = 1;
    for (const k of KEYS) {
      const c = SLOTS[k].alleles.length;
      if (k === 'ink') continue;
      if (k === 'pattern') n *= 1 + (c - 1) * SLOTS.ink.alleles.length;
      else n *= SLOTS[k].codominant ? c * (c + 1) / 2 : c;
    }
    return n;
  }

  const api = { VERSION, VARIED, TIERS, MUTATION, NOVELTY, SLOTS, KEYS, HEIRLOOMS, rng, wild, varied, starter, looks, alike, guide, fresh, shown, hidden,
    visibleSlots, rarity, breed, story, related, cooldown, variants, tierOf, rank };
  if (typeof module !== 'undefined') module.exports = api; else root.Genetics = api;
})(typeof self !== 'undefined' ? self : this);
