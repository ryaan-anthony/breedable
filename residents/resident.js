// One resident playing. It uses the same doors as the app and gets no favors (RES-002).
const M = require('./mind.js'), { nextVisit, waking, awake, eggsToday, theirDay } = require('./persona.js');

const MIN = 60e3, WAVE_EVERY = 5, ASK_EVERY = 7;   // days between bothering the same person (RES-018)
class Resident {
  // now runs its own day. real is the server's clock, for times the server sent. They differ only when trying things out faster than life.
  constructor(persona, api, { now = Date.now, real = Date.now, random = Math.random, count = () => {} } = {}) { Object.assign(this, { p: persona, api, now, real, random, count }); this.visit = this.until = 0; this.family = new Set(); this.bothered = new Set(); this.asked = -1; }
  rand(a, b) { return a + this.random() * (b - a); }
  chance(q) { return this.random() < q; }
  any(l) { return l[Math.floor(this.random() * l.length)]; }
  day() { return Math.floor(this.now() / 864e5); }
  // May it bother this person now? On their day, and once.
  may(id, every) { return theirDay(this.p, id, every, this.now()) && !this.bothered.has(`${id} ${this.day()}`); }
  bother(id) { if (this.bothered.size > 500) this.bothered.clear(); this.bothered.add(`${id} ${this.day()}`); }
  // A refusal is part of the game: someone was faster, or it wasn't allowed. Anything else is for the caller.
  async try(what, method, path, body) { try { const r = await this.api(method, path, body); this.count(what); return r ?? true; } catch (e) { if (e.refused) { this.count('refused: ' + e.refused); this.why = e.refused; return null; } throw e; } }

  // One look at the game. Mostly a glance to see if anyone waved or asked, a few times a day a proper visit. Returns when to look again.
  async turn() {
    const t = this.now(), p = this.p, again = m => waking(p, t + m * MIN, this.random);
    if (this.met && !awake(p, t)) return again(0);
    let me = await this.api('GET', 'me');
    if (!me.me.started) { await this.try('started', 'POST', 'me/start', { genus: this.chance(.6) ? p.loves : this.any(['Bobbin', 'Peeper', 'Earhand']) }); return t + this.rand(1, 4) * MIN; }
    if (me.me.guide) { await this.try('second egg', 'POST', 'me/guide_egg'); this.met = true; return t + this.rand(1, 6) * MIN; }
    // After a restart it doesn't start over: the next visit is somewhere in the hours to come.
    if (!this.visit) this.visit = this.met ? t : t + this.random() * (nextVisit(p, t, this.random) - t); this.met = true;

    let soon = this.rand(...p.glance);
    for (const r of me.requests) if (!r.mine) { const a = M.answer(r, p, this.real(), this.random); if (a.wait) soon = Math.min(soon, a.wait); else if (a !== 'later') await this.try(a === 'yes' ? `agreed to ${r.kind}` : 'said no', 'POST', `requests/${r.id}/${a === 'yes' ? 'accept' : 'decline'}`); }
    for (const w of me.waves) if (this.chance(.92)) await this.try('waved back', 'POST', `players/${w.id}/wave`);

    if (t >= this.visit) {
      this.until = t + this.rand(...p.stay) * MIN; this.visit = Math.max(this.until, nextVisit(p, t, this.random)); this.count('visits');
      for (const c of me.creatures) if (c.place === 'wild') await this.try('took a wild egg', 'POST', `creatures/${c.id}/take`);
      me = await this.api('GET', 'me'); await this.circles(me); await this.home();
    }
    if (t < this.until) { await this.out(); return t + Math.min(soon, this.rand(1, 4)) * MIN; }
    return again(Math.min(soon, Math.max(1, (this.visit - t) / MIN)));
  }

  // In the meadow: wave at some new faces.
  async out() { const { people } = await this.api('GET', 'meadow'); for (const q of people) if (!q.friend && !q.you_waved && !q.waved && this.chance(this.p.bold * .5) && this.may(q.id, WAVE_EVERY)) { this.bother(q.id); await this.try('waved', 'POST', `players/${q.id}/wave`); } }

  async circles(me) {
    const p = this.p, room = () => M.spare(me).sort((a, b) => M.worth(a, p) - M.worth(b, p)), again = async () => { me = await this.api('GET', 'me'); };
    const ask = id => this.may(id, ASK_EVERY), invite = async (c, f) => { this.bother(f.id); this.asked = this.day(); return this.try('invited', 'POST', `circles/${c.id}/invites`, { player_id: f.id }); }, free = () => me.friends.filter(f => ask(f.id));
    for (const i of me.invites) { const [c] = room(); if (!c) break; if (this.chance(.5 + p.sociable * .45)) { if (await this.try('joined a circle', 'POST', `invites/${i.id}/accept`, { creature_id: c.id })) await again(); } else await this.try('turned down a circle', 'DELETE', `invites/${i.id}`); }
    if (me.friends.length && room().length > 1 && this.chance(p.sociable * (me.circles.length ? .03 : .35) / (1 + me.circles.length))) {
      const { names } = await this.api('GET', 'circle_names'), c = await this.try('started a circle', 'POST', 'circles', { ticket: this.any(names).ticket, creature_id: room()[0].id }); if (c) { await again(); for (const f of free().sort(() => this.random() - .5).slice(0, 3)) await invite(c, f); }
    }
    for (const c0 of [...me.circles].sort(() => this.random() - .5).slice(0, 2)) {
      const c = await this.api('GET', `circles/${c0.id}`), mine = me.creatures.filter(q => q.circle_id === c.id && q.hatched), dull = [...mine].filter(q => !q.heirloom && !q.listed).sort((a, b) => M.worth(a, p) - M.worth(b, p))[0];
      if (dull && this.chance(.15)) await this.try('put one on the table', 'POST', `creatures/${dull.id}/table`);
      // One thing a day to ask of anyone, whether that's a swap, an egg or coming along.
      if (this.asked !== this.day() && this.chance(.7)) {
        const f = this.any(free()), w = M.wish(c, me, p, ask, this.random), eggs = M.lately(me, this.real()) < eggsToday(p, this.now()) ? M.match(c, me, p, ask) : [];
        if (f && (this.chance(p.sociable * (c.people < 6 ? .3 : .1)) || !w && !eggs.length && this.chance(.35))) await invite(c, f);
        else if (w && (this.chance(.45) || !eggs.length)) { this.asked = this.day(); this.bother(w.wanted.owner_id); await this.try('offered a swap', 'POST', 'requests', { kind: 'trade', offered_id: w.offered.id, wanted_id: w.wanted.id }); }
        else for (const w of eggs) { this.asked = this.day(); if (await this.try('asked for an egg', 'POST', 'requests', { kind: 'breed', offered_id: w.offered.id, wanted_id: w.wanted.id })) { this.bother(w.wanted.owner_id); break; } }
      }
      if (mine.length < 3 && room().length > 2 && this.chance(.2)) { if (await this.try('moved one in', 'PATCH', `creatures/${this.any(room()).id}`, { place: 'circle', circle_id: c.id })) await again(); }
    }
  }

  async home() {
    const p = this.p, me = await this.api('GET', 'me');
    if (me.creatures.length < p.room && M.lately(me, this.real()) < eggsToday(p, this.now()) && this.chance(.6)) for (const [a, b] of M.pairs(me, p, this.family, this.random)) { if (await this.try('bred at home', 'POST', `creatures/${a.id}/breed`, { partner_id: b.id })) break; if (this.why === 'related') this.family.add([a.id, b.id].sort().join()); }
    // The favorites come along for the walk.
    const best = me.creatures.filter(c => c.hatched && (c.place === 'home' || c.place === 'walk')).sort((a, b) => M.worth(b, p) - M.worth(a, p)).slice(0, 3), out = best.find(c => c.place === 'home'); if (out && this.chance(.3)) await this.try('changed who walks', 'PATCH', `creatures/${out.id}`, { place: 'walk', order: 0 });
  }
}
module.exports = { Resident };
