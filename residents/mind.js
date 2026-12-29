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

const ready = c => c.hatched && c.opened !== false && c.place !== 'nest';
const different = (a, b) => Object.keys(a.looks).reduce((n, k) => n + (a.looks[k].join() !== b.looks[k].join()), 0);

// A swap is worth it or it isn't, give or take how generous this one is.
const answer = (ask, p) => worth(ask.offered, p) >= worth(ask.wanted, p) * p.fair;
// A pick nearly always gets one back. A little chance keeps it a surprise.
const likes = random => random() < .9;

// Something it wants from a friend, and something it would give for it. Offers are fair, or nobody would ever agree.
function wish(theirs, me, p, random = Math.random) {
  const busy = new Set(me.requests.filter(r => r.mine).map(r => r.offered.id)), mine = me.creatures.filter(c => ready(c) && !c.heirloom && !busy.has(c.id));
  const want = theirs.filter(c => c.hatched && !c.heirloom && !c.nesting).map(c => [worth(c, p) + random() * 2, c]).sort((a, b) => b[0] - a[0]);
  for (const [, c] of want.slice(0, 6)) { const w = worth(c, p), give = mine.map(m => [worth(m, p), m]).filter(([v, m]) => plain(m) >= plain(c) * .85 && v <= w * 1.25 && v < w + 1).sort((a, b) => a[0] - b[0])[0]; if (give) return { offered: give[1], wanted: c }; }
  return null;
}
// Which cards it would pick for one of its own, the likeliest first. More of a hunch than a plan.
const favorites = (mine, cards, p, random = Math.random) => cards.map(c => [worth(c, p) + (c.species !== mine.species ? 3 : 0) + different(mine, c) * .6 + random() * p.fuzzy, c]).sort((a, b) => b[0] - a[0]).map(q => q[1]);

// Offspring that began in the last day.
const lately = (me, now) => me.creatures.filter(c => c.generation > 0 && now - Date.parse(c.hatches_at) < 864e5 || !c.hatched).length;

module.exports = { worth, answer, likes, wish, favorites, ready, lately };
