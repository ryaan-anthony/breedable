// Who a resident is. Worked out from its number and never stored, so it is the same person after every restart or change of key (RES-003, RES-004, RES-016).
const G = require('../prototype/genetics.js');

const GENERA = ['Bobbin', 'Peeper', 'Earhand', 'Wobbler', 'Loafer', 'Drifter', 'Topknot', 'Grinner', 'Oddlet', 'Bigtail'], RARE = Object.entries(G.SLOTS).flatMap(([slot, s]) => s.alleles.filter(a => a[1] >= 2).map(a => ({ slot, name: a[0] })));
// Casual players (RES-017). visits: a day. stay, glance: minutes. eggs: the most it sets out to make in a day. fuzzy: how little it plans who to pick.
const PACES = [
  { kind: 'casual', share: .55, visits: [1, 3], stay: [3, 10], glance: [15, 60], eggs: [0, 1], fuzzy: 14 },
  { kind: 'regular', share: .35, visits: [3, 5], stay: [5, 15], glance: [6, 30], eggs: [0, 2], fuzzy: 8 },
  { kind: 'keen', share: .1, visits: [5, 9], stay: [8, 25], glance: [2, 12], eggs: [1, 3], fuzzy: 4 }];

const hash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0; };
const dayOf = (p, now) => Math.floor((now + p.zone * 3600e3) / 864e5);   // its own day, which turns over while it sleeps

function persona(i) {
  const r = G.rng(hash(`resident ${i}`)), rand = (a, b) => a + r() * (b - a), any = l => l[Math.floor(r() * l.length)];
  let x = r(); const { share, visits, ...pace } = PACES.find(p => (x -= p.share) < 0) || PACES[0];
  return { i, ...pace, visits: rand(...visits), zone: -Math.floor(rand(5, 9)), up: rand(6, 10), bed: rand(20.5, 24), bold: rand(.35, .95), sociable: rand(.35, 1), fair: rand(.7, 1), loves: any(GENERA), dream: any(RARE), room: Math.round(rand(14, 60)) };
}

// Today's appetite for eggs. Some days it doesn't feel like it.
const eggsToday = (p, now) => { const [lo, hi] = p.eggs; return lo + hash(`eggs ${p.i} ${dayOf(p, now)}`) % (hi - lo + 1); };
// And the most it says yes to, picks of others included. After that they wait for another day, and it never says no for being tired.
const most = p => p.eggs[1] + 2;
// Nobody is pestered: each person has one day in so many when this one may bother them. Worked out, not remembered, so a restart can't forget it (RES-018).
const theirDay = (p, id, every, now) => (dayOf(p, now) + hash(`${p.i} ${id}`)) % every === 0;

// Hours of the day are the resident's own, somewhere in America to begin with.
const hourFor = (p, now) => (new Date(now).getUTCHours() + new Date(now).getUTCMinutes() / 60 + p.zone + 24) % 24;
const awake = (p, now) => { const h = hourFor(p, now); return h >= p.up && h < p.bed; };
// The first waking moment at or after t, not on the dot.
const waking = (p, t, random = Math.random) => { for (let n = 0; n < 200 && !awake(p, t); n++) t += 15 * 60e3 * (.6 + random() * .8); return t; };
// When it next sits down to play: spread over the hours it is awake.
const nextVisit = (p, now, random = Math.random) => waking(p, now + (p.bed - p.up) / p.visits * 3600e3 * (.4 + random() * 1.2), random);

module.exports = { persona, awake, waking, nextVisit, eggsToday, most, theirDay, dayOf, hourFor, PACES, GENERA };
