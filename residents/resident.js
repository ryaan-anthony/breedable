// One resident playing. It uses the same doors as the app and gets no favors (RES-002).
const M = require('./mind.js'), { nextVisit, waking, awake, eggsToday, theirDay, dayOf } = require('./persona.js');

const MIN = 60e3, WAVE_EVERY = 5, ASK_EVERY = 7;   // days between bothering the same person (RES-018)
class Resident {
  // now runs its own day. real is the server's clock, for times the server sent. They differ only when trying things out faster than life.
  constructor(persona, api, { now = Date.now, real = Date.now, random = Math.random, count = () => {} } = {}) { Object.assign(this, { p: persona, api, now, real, random, count }); this.visit = this.until = 0; this.family = new Set(); this.asked = null; }
  rand(a, b) { return a + this.random() * (b - a); }
  chance(q) { return this.random() < q; }
  any(l) { return l[Math.floor(this.random() * l.length)]; }
  // One ask a day of anyone, and only on that person's day, so never the same person twice in a week. The server keeps the time of the last one, so a restart can't forget it.
  may(id, every) { return theirDay(this.p, id, every, this.now()); }
  free(me) { const today = dayOf(this.p, this.now()), last = me.me.asked_at; return this.asked !== today && !(last && dayOf(this.p, this.now() - (this.real() - Date.parse(last))) === today); }
  mark() { this.asked = dayOf(this.p, this.now()); }
  // A refusal is part of the game: someone was faster, or it wasn't allowed. Anything else is for the caller.
  async try(what, method, path, body) { try { const r = await this.api(method, path, body); this.count(what); return r ?? true; } catch (e) { if (e.refused) { this.count('refused: ' + e.refused); this.why = e.refused; return null; } throw e; } }

  // One look at the game. Mostly a glance to see if anyone waved or asked, a few times a day a proper visit. Returns when to look again.
  async turn() {
    const t = this.now(), p = this.p, again = m => waking(p, t + m * MIN, this.random);
    if (this.met && !awake(p, t)) return again(0);
    let me = await this.api('GET', 'me');
    if (!me.me.started) { const { eggs } = await this.api('GET', 'me/eggs'), l = eggs.map(e => e.genus); await this.try('started', 'POST', 'me/start', { genus: l.includes(p.loves) && this.chance(.6) ? p.loves : this.any(l) }); this.met = true; return t + this.rand(1, 4) * MIN; }
    if (!awake(p, t)) return again(0);   // a restart in the middle of its night doesn't wake it
    // After a restart it doesn't start over: the next visit is somewhere in the hours to come.
    if (!this.visit) this.visit = this.met ? t : t + this.random() * (nextVisit(p, t, this.random) - t); this.met = true;

    let soon = this.rand(...p.glance);
    await this.reply(me);

    if (t >= this.visit) {
      await this.try('went exploring', 'PATCH', 'me/place', { place: this.chance(.45) ? this.any(['cave', 'lake', 'snow']) : 'meadow' }); this.until = t + this.rand(...p.stay) * MIN; this.visit = Math.max(this.until, nextVisit(p, t, this.random)); this.count('visits');
      for (const c of me.creatures) if (c.hatched && c.opened === false) await this.try('watched one hatch', 'POST', `creatures/${c.id}/open`);
      me = await this.api('GET', 'me'); await this.circles(me); await this.friends(); await this.home();
    }
    if (t < this.until) { await this.out(); return t + Math.min(soon, this.rand(1, 4)) * MIN; }
    return again(Math.min(soon, Math.max(1, (this.visit - t) / MIN)));
  }

  // Someone waved or asked for something. It answers at once, whatever it was doing and whatever the hour: nobody should stand there waiting (RES-019).
  async reply(me) {
    me ||= await this.api('GET', 'me');
    for (const w of me.waves) await this.try('waved back', 'POST', `players/${w.id}/wave`);
    for (const r of me.requests) if (!r.mine) { const yes = M.answer(r, this.p, this.random); await this.try(yes ? `agreed to ${r.kind}` : 'said no', 'POST', `requests/${r.id}/${yes ? 'accept' : 'decline'}`); }
  }

  // In the meadow: wave at some new faces.
  async out() { const { people } = await this.api('GET', 'meadow'); for (const q of people) if (!q.friend && !q.you_waved && !q.waved && this.chance(this.p.bold * .5) && this.may(q.id, WAVE_EVERY)) await this.try('waved', 'POST', `players/${q.id}/wave`); }   // the server refuses a second one within a day

  async circles(me) {
    const p = this.p, room = () => M.spare(me).sort((a, b) => M.worth(a, p) - M.worth(b, p)), again = async () => { me = await this.api('GET', 'me'); };
    const ask = id => this.may(id, ASK_EVERY), invite = async (c, f) => { this.mark(); return this.try('invited', 'POST', `circles/${c.id}/invites`, { player_id: f.id }); }, free = () => me.friends.filter(f => ask(f.id));
    for (const i of me.invites) { const [c] = room(); if (!c) break; if (this.chance(.5 + p.sociable * .45)) { if (await this.try('joined a circle', 'POST', `invites/${i.id}/accept`, { creature_id: c.id })) await again(); } else await this.try('turned down a circle', 'DELETE', `invites/${i.id}`); }
    const along = this.free(me) && this.any(free());   // nobody starts a circle with no one to bring
    if (along && room().length > 1 && this.chance(p.sociable * (me.circles.length ? .03 : .35) / (1 + me.circles.length))) {
      const { names } = await this.api('GET', 'circle_names'), c = await this.try('started a circle', 'POST', 'circles', { ticket: this.any(names).ticket, creature_id: room()[0].id }); if (c) { await again(); await invite(c, along); }
    }
    for (const c0 of [...me.circles].sort(() => this.random() - .5).slice(0, 2)) {
      const c = await this.api('GET', `circles/${c0.id}`), mine = me.creatures.filter(q => q.circle_id === c.id && q.hatched), dull = [...mine].filter(q => !q.heirloom && !q.listed).sort((a, b) => M.worth(a, p) - M.worth(b, p))[0];
      if (dull && this.chance(.15)) await this.try('put one on the table', 'POST', `creatures/${dull.id}/table`);
      // One thing a day to ask of anyone, whether that's a swap, an egg or coming along.
      if (this.free(me) && this.chance(.7)) {
        const f = this.any(free()), w = M.wish(c, me, p, ask, this.random), eggs = M.lately(me, this.real()) < eggsToday(p, this.now()) ? M.match(c, me, p, ask) : [];
        if (f && (this.chance(p.sociable * (c.people < 6 ? .3 : .1)) || !w && !eggs.length && this.chance(.35))) await invite(c, f);
        else if (w && (this.chance(.45) || !eggs.length)) { this.mark(); await this.try('offered a swap', 'POST', 'requests', { kind: 'trade', offered_id: w.offered.id, wanted_id: w.wanted.id }); }
        else for (const w of eggs) if (await this.try('asked for an egg', 'POST', 'requests', { kind: 'breed', offered_id: w.offered.id, wanted_id: w.wanted.id })) { this.mark(); break; }
      }
      if (mine.length < 3 && room().length > 2 && this.chance(.2)) { if (await this.try('moved one in', 'PATCH', `creatures/${this.any(room()).id}`, { place: 'circle', circle_id: c.id })) await again(); }
    }
  }

  // Now and then an egg with a friend, wherever they are (BRD-006). It counts as the one thing asked that day.
  async friends() {
    const p = this.p, me = await this.api('GET', 'me'), f = this.free(me) && this.chance(.3) && M.lately(me, this.real()) < eggsToday(p, this.now()) && this.any(me.friends.filter(f => this.may(f.id, ASK_EVERY))); if (!f) return;
    const r = await this.try('looked in on a friend', 'GET', `friends/${f.id}/creatures`); if (!r) return;
    for (const w of M.couple(me.creatures.filter(M.ready), r.creatures, p)) if (await this.try('asked a friend for an egg', 'POST', 'requests', { kind: 'breed', offered_id: w.offered.id, wanted_id: w.wanted.id })) { this.mark(); break; }
  }

  async home() {
    const p = this.p, me = await this.api('GET', 'me');
    if (me.creatures.length < p.room && M.lately(me, this.real()) < eggsToday(p, this.now()) && this.chance(.6)) for (const [a, b] of M.pairs(me, p, this.family, this.random)) { if (await this.try('bred at home', 'POST', `creatures/${a.id}/breed`, { partner_id: b.id })) break; if (this.why === 'related') this.family.add([a.id, b.id].sort().join()); }
    // The favorites come along for the walk.
    const best = me.creatures.filter(c => c.hatched && (c.place === 'home' || c.place === 'walk')).sort((a, b) => M.worth(b, p) - M.worth(a, p)).slice(0, 3), out = best.find(c => c.place === 'home'); if (out && this.chance(.3)) await this.try('changed who walks', 'PATCH', `creatures/${out.id}`, { place: 'walk', order: 0 });
  }
}
module.exports = { Resident };
