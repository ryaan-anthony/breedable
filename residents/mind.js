// How a resident decides. Pure functions of what any player can see: looks, rarity and that something is hidden (GEN-015).
// It never knows whether someone is a player or a resident (RES-015).
const G = require('../prototype/genetics.js');

const VALUE = [1, 2.2, 5, 11, 24];                                        // by rarity
const shows = (c, d) => (c.looks?.[d.slot] || []).includes(d.name);
const odd = c => Object.entries(c.looks || {}).reduce((s, [slot, l]) => s + Math.max(...l.map(n => G.tierOf(slot, n))), 0);
// What a creature is worth to this one: rare, unusual, a favorite family, its dream, and a mystery.
const worth = (c, p) => VALUE[c.rarity ?? 0] + odd(c) * .5 + (c.hides?.length || 0) * .5 + (c.genus === p.loves ? 1 : 0) + (shows(c, p.dream) ? 8 : 0) + Math.min(3, (c.generation || 0) * .25);

// What anyone would say it's worth, with no favorites. Offers go by this too, since the other side doesn't share its tastes.
const plain = c => VALUE[c.rarity ?? 0] + odd(c) * .5;

const ready = c => c.hatched && !c.ready_at;
const spare = me => { const l = me.creatures.filter(c => c.hatched && c.place !== 'circle'), walking = l.filter(c => c.place === 'walk'); return l.filter(c => c.place === 'home' || walking.length > 1); };
const different = (a, b) => Object.keys(a.looks).reduce((n, k) => n + (a.looks[k].join() !== b.looks[k].join()), 0);

// Two of its own that would make something new. More of a hunch than a plan. A few, because some pairs turn out to be family.
function pairs(me, p, family = new Set(), random = Math.random) {
  const l = me.creatures.filter(ready), out = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const [a, b] = [l[i], l[j]]; if (a.genus === b.genus && !family.has([a.id, b.id].sort().join())) out.push([worth(a, p) + worth(b, p) + (a.species !== b.species ? 3 : 0) + different(a, b) * .6 + random() * p.fuzzy, a, b]); }
  return out.sort((x, y) => y[0] - x[0]).slice(0, 4).map(q => q.slice(1));
}

// Yes, no, or let it lie. Asks wait until this one would really have seen them.
function answer(ask, p, now, random = Math.random) {
  const age = 24 * 60 - (Date.parse(ask.expires_at) - now) / 60e3, [lo, hi] = p.reply, wait = lo + (hi - lo) * (parseInt(ask.id.slice(0, 6), 16) / 0xffffff) ** 2;
  if (age < wait) return { wait: wait - age };
  if (ask.kind === 'breed') return random() < (ask.wanted.ready_at ? 0 : .9) ? 'yes' : 'no';
  if (worth(ask.offered, p) >= worth(ask.wanted, p) * p.fair) return 'yes';
  return random() < .7 ? 'no' : 'later';
}

// Something it wants from a circle, and something it would give for it. Offers are fair, or nobody would ever agree.
function wish(circle, me, p, may = () => true, random = Math.random) {
  const busy = new Set(me.requests.filter(r => r.mine).map(r => r.offered.id)), mine = me.creatures.filter(c => c.hatched && !c.heirloom && !busy.has(c.id) && (c.place === 'home' || c.place === 'circle')), seen = new Map();
  for (const c of [...circle.table, ...circle.residents]) if (c.owner_id !== me.me.id && c.hatched && !c.heirloom && may(c.owner_id)) seen.set(c.id, c);
  const want = [...seen.values()].map(c => [worth(c, p) + (c.listed ? 2 : 0) + random() * 2, c]).sort((a, b) => b[0] - a[0]);
  for (const [, c] of want.slice(0, 6)) { const w = worth(c, p), give = mine.map(m => [worth(m, p), m]).filter(([v, m]) => plain(m) >= plain(c) * .85 && v <= w * 1.25 && v < w + 1).sort((a, b) => a[0] - b[0])[0]; if (give) return { offered: give[1], wanted: c }; }
  return null;
}
// Someone else's creature living in the same circle that would pair well with one of its own there.
function match(circle, me, p, may = () => true) {
  return couple(me.creatures.filter(c => ready(c) && c.circle_id === circle.id), circle.residents.filter(c => c.owner_id !== me.me.id && c.hatched && may(c.owner_id)), p);
}
function couple(mine, theirs, p) {
  const out = [];
  for (const a of mine) for (const b of theirs) if (a.genus === b.genus) out.push([worth(b, p) + (a.species !== b.species ? 3 : 0) + different(a, b) * .6, a, b]);
  return out.sort((x, y) => y[0] - x[0]).slice(0, 3).map(([, offered, wanted]) => ({ offered, wanted }));
}

// Offspring that began in the last day, its own and those with someone else, and one it is still asking for.
const lately = (me, now) => me.requests.filter(r => r.mine && r.kind === 'breed').length + me.creatures.filter(c => c.generation > 0 && now - Date.parse(c.hatches_at) < 864e5 || !c.hatched).length;

module.exports = { worth, odd, spare, pairs, answer, wish, match, couple, ready, lately };
