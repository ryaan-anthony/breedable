// Who a resident is. Worked out from its number and never stored, so it is the same person after every restart (RES-003, RES-004).
const crypto = require('crypto');
const G = require('../prototype/genetics.js');

const GENERA = ['Bobbin', 'Peeper', 'Earhand'], RARE = Object.entries(G.SLOTS).flatMap(([slot, s]) => s.alleles.filter(a => a[1] >= 2).map(a => ({ slot, name: a[0] })));
// Most people drop in now and then. A few can't put it down.
const PACES = [{ kind: 'casual', share: .4, visits: [2, 4], stay: [6, 15], reply: [20, 300] }, { kind: 'regular', share: .4, visits: [5, 9], stay: [10, 30], reply: [5, 90] }, { kind: 'keen', share: .2, visits: [10, 18], stay: [15, 45], reply: [1, 20] }];

const seedOf = (secret, i, what) => crypto.createHmac('sha256', secret).update(`${what}:${i}`).digest();
const keyOf = (secret, i) => seedOf(secret, i, 'key').toString('base64url');          // 43 letters, like a phone's

function persona(secret, i) {
  const r = G.rng(seedOf(secret, i, 'self').readUInt32LE(0)), rand = (a, b) => a + r() * (b - a), any = l => l[Math.floor(r() * l.length)];
  let x = r(); const pace = PACES.find(p => (x -= p.share) < 0) || PACES[0];
  return { i, pace: pace.kind, visits: rand(...pace.visits), stay: pace.stay, reply: pace.reply, zone: -Math.floor(rand(5, 9)), up: rand(6, 10), bed: rand(20.5, 24),
    bold: rand(.35, .95), sociable: rand(.35, 1), fair: rand(.75, 1.05), loves: any(GENERA), dream: any(RARE), room: Math.round(rand(14, 60)) };
}

// Hours of the day are the resident's own, somewhere in America to begin with.
const hourFor = (p, now) => (new Date(now).getUTCHours() + new Date(now).getUTCMinutes() / 60 + p.zone + 24) % 24;
const awake = (p, now) => { const h = hourFor(p, now); return h >= p.up && h < p.bed; };
// When it next picks up the game: spread over the hours it is awake, never on the dot.
function nextVisit(p, now, random = Math.random) {
  let t = now + (p.bed - p.up) / p.visits * 3600e3 * (.4 + random() * 1.2);
  for (let n = 0; n < 200 && !awake(p, t); n++) t += 15 * 60e3 * (.6 + random() * .8);
  return t;
}

module.exports = { persona, keyOf, awake, nextVisit, hourFor, PACES, GENERA };
