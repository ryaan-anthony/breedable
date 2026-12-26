// One resident playing. It uses the same doors as the app and gets no favors (RES-002).
const M = require('./mind.js'), { nextVisit, awake } = require('./persona.js');

const MIN = 60e3;
class Resident {
  constructor(persona, api, { now = Date.now, random = Math.random, count = () => {} } = {}) { Object.assign(this, { p: persona, api, now, random, count }); this.until = 0; this.family = new Set(); }
  rand(a, b) { return a + this.random() * (b - a); }
  chance(q) { return this.random() < q; }
  any(l) { return l[Math.floor(this.random() * l.length)]; }
  // A refusal is part of the game: someone was faster, or it wasn't allowed. Anything else is for the caller.
  async try(what, method, path, body) { try { const r = await this.api(method, path, body); this.count(what); return r ?? true; } catch (e) { if (e.refused) { this.count('refused: ' + e.refused); this.why = e.refused; return null; } throw e; } }

  // One look at the game. Returns when to look again.
  async turn() {
    const t = this.now(), p = this.p;
    if (t > this.until) { if (!awake(p, t) && this.met) return nextVisit(p, t, this.random); this.until = t + this.rand(...p.stay) * MIN; this.fresh = true; }
    let me = await this.api('GET', 'me');
    if (!me.me.started) { await this.try('started', 'POST', 'me/start', { genus: this.chance(.6) ? p.loves : this.any(['Bobbin', 'Peeper', 'Earhand']) }); return t + this.rand(1, 4) * MIN; }
    if (me.me.guide) { await this.try('second egg', 'POST', 'me/guide_egg'); this.met = true; return t + this.rand(1, 6) * MIN; }
    this.met = true; let soon = Infinity;

    for (const c of me.creatures) if (c.place === 'wild') await this.try('took a wild egg', 'POST', `creatures/${c.id}/take`);
    for (const r of me.requests) if (!r.mine) { const a = M.answer(r, p, t, this.random); if (a.wait) soon = Math.min(soon, a.wait * MIN); else if (a !== 'later') await this.try(a === 'yes' ? `agreed to ${r.kind}` : 'said no', 'POST', `requests/${r.id}/${a === 'yes' ? 'accept' : 'decline'}`); }
    for (const w of me.waves) if (this.chance(.92)) await this.try('waved back', 'POST', `players/${w.id}/wave`);
    await this.out();
    if (this.fresh) { this.fresh = false; me = await this.api('GET', 'me'); await this.circles(me); await this.home(); }

    if (t < this.until) return t + Math.min(soon, this.rand(1, 4) * MIN);
    return Math.min(nextVisit(p, t, this.random), awake(p, t + soon) ? t + soon : Infinity);
  }

  // In the meadow: wave at new faces, sooner or later.
  async out() { const { people } = await this.api('GET', 'meadow'); for (const q of people) if (!q.friend && !q.you_waved && !q.waved && this.chance(this.p.bold * .3)) await this.try('waved', 'POST', `players/${q.id}/wave`); }

  async circles(me) {
    const p = this.p, room = () => M.spare(me).sort((a, b) => M.worth(a, p) - M.worth(b, p)), again = async () => { me = await this.api('GET', 'me'); };
    for (const i of me.invites) { const [c] = room(); if (!c) break; if (this.chance(.5 + p.sociable * .45)) { if (await this.try('joined a circle', 'POST', `invites/${i.id}/accept`, { creature_id: c.id })) await again(); } }
    if (me.friends.length && room().length > 1 && this.chance(p.sociable * (me.circles.length ? .12 : .6) / (1 + me.circles.length))) {
      const { names } = await this.api('GET', 'circle_names'), c = await this.try('started a circle', 'POST', 'circles', { ticket: this.any(names).ticket, creature_id: room()[0].id }); if (c) { await again(); for (const f of [...me.friends].sort(() => this.random() - .5).slice(0, 4)) await this.try('invited', 'POST', `circles/${c.id}/invites`, { player_id: f.id }); }
    }
    for (const c0 of [...me.circles].sort(() => this.random() - .5).slice(0, 3)) {
      const c = await this.api('GET', `circles/${c0.id}`), f = this.any(me.friends); if (f && this.chance(p.sociable * .4)) await this.try('invited', 'POST', `circles/${c.id}/invites`, { player_id: f.id });
      const mine = me.creatures.filter(q => q.circle_id === c.id && q.hatched), dull = [...mine].filter(q => !q.heirloom && !q.listed).sort((a, b) => M.worth(a, p) - M.worth(b, p))[0];
      if (dull && this.chance(.35)) await this.try('put one on the table', 'POST', `creatures/${dull.id}/table`);
      const w = this.chance(.6) && M.wish(c, me, p, this.random); if (w) await this.try('offered a swap', 'POST', 'requests', { kind: 'trade', offered_id: w.offered.id, wanted_id: w.wanted.id });
      if (this.chance(.6)) for (const w of M.match(c, me, p)) if (await this.try('asked for an egg', 'POST', 'requests', { kind: 'breed', offered_id: w.offered.id, wanted_id: w.wanted.id })) break;
      if (mine.length < 3 && room().length > 2 && this.chance(.3)) { if (await this.try('moved one in', 'PATCH', `creatures/${this.any(room()).id}`, { place: 'circle', circle_id: c.id })) await again(); }
    }
  }

  async home() {
    const p = this.p, me = await this.api('GET', 'me');
    if (me.creatures.length < p.room && this.chance(.7)) for (const [a, b] of M.pairs(me, p, this.family)) { if (await this.try('bred at home', 'POST', `creatures/${a.id}/breed`, { partner_id: b.id })) break; if (this.why === 'related') this.family.add([a.id, b.id].sort().join()); }
    // The favorites come along for the walk.
    const best = me.creatures.filter(c => c.hatched && (c.place === 'home' || c.place === 'walk')).sort((a, b) => M.worth(b, p) - M.worth(a, p)).slice(0, 3), out = best.find(c => c.place === 'home'); if (out && this.chance(.6)) await this.try('changed who walks', 'PATCH', `creatures/${out.id}`, { place: 'walk', order: 0 });
  }
}
module.exports = { Resident };
