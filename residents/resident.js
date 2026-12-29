// One resident playing. It uses the same doors as the app and gets no favors (RES-002).
const M = require('./mind.js'), { nextVisit, waking, awake, eggsToday, most, theirDay, dayOf } = require('./persona.js');

const MIN = 60e3, WAVE_EVERY = 5, ASK_EVERY = 7;   // days between bothering the same person (RES-018)
class Resident {
  // now runs its own day. real is the server's clock, for times the server sent. They differ only when trying things out faster than life.
  constructor(persona, api, { now = Date.now, real = Date.now, random = Math.random, count = () => {} } = {}) { Object.assign(this, { p: persona, api, now, real, random, count }); this.visit = this.until = 0; this.asked = null; }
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
    await this.hatch(me); await this.reply(me);

    if (t >= this.visit) {
      await this.try('went exploring', 'PATCH', 'me/place', { place: this.chance(.45) ? this.any(['cave', 'lake', 'snow']) : 'meadow' }); this.until = t + this.rand(...p.stay) * MIN; this.visit = Math.max(this.until, nextVisit(p, t, this.random)); this.count('visits');
      me = await this.api('GET', 'me'); await this.cards(me); await this.swap(me); await this.walk(me);
    }
    if (t < this.until) { await this.out(); return t + Math.min(soon, this.rand(1, 4)) * MIN; }
    return again(Math.min(soon, Math.max(1, (this.visit - t) / MIN)));
  }

  // Someone waved, asked for a swap or picked one of its creatures. It answers at once, whatever it was doing and whatever the hour: nobody should stand there waiting (RES-019).
  async reply(me) {
    me ||= await this.api('GET', 'me');
    for (const w of me.waves) { const r = await this.try('waved back', 'POST', `players/${w.id}/wave`); if (r?.friend) await this.hatch(await this.api('GET', 'me')); }   // a first friend brings a present
    for (const r of me.requests) if (!r.mine) { const yes = M.answer(r, this.p); await this.try(yes ? 'agreed to swap' : 'said no', 'POST', `requests/${r.id}/${yes ? 'accept' : 'decline'}`); }
    let room = most(this.p) - M.lately(me, this.real());   // casual, however many people pick it (RES-017). The rest waits, and a pick is never lost
    for (const id of me.picked || []) if (room > 0) for (const c of (await this.try('looked at who picked it', 'GET', `creatures/${id}/cards`))?.cards || []) if (c.picked_you) if (await this.pick(id, c, M.likes(this.random))) { room--; break; }   // it went off to nest
  }

  // An egg that's ready doesn't wait for a proper visit.
  async hatch(me) { for (const c of me.creatures) if (c.hatched && c.opened === false) await this.try('watched one hatch', 'POST', `creatures/${c.id}/open`); }

  // In the meadow: wave at some new faces.
  async out() { const { people } = await this.api('GET', 'meadow'); for (const q of people) if (!q.friend && !q.met && !q.you_waved && !q.waved && this.chance(this.p.bold * .5) && this.may(q.id, WAVE_EVERY)) await this.try('waved', 'POST', `players/${q.id}/wave`); }   // the server refuses a second one within a day

  async pick(id, card, yes) { const r = await this.try(yes ? 'picked' : 'passed', 'POST', `creatures/${id}/picks`, { card_id: card.id, yes }); if (r?.egg) this.count('matched'); return r?.egg; }

  // A few cards for one or two of its own, on days it feels like an egg (RES-017).
  async cards(me) {
    const p = this.p; if (me.creatures.length >= p.room) return;
    for (const mine of me.creatures.filter(c => M.ready(c) && !c.ready_at).sort(() => this.random() - .5).slice(0, 2)) {
      if (M.lately(me, this.real()) >= eggsToday(p, this.now()) || this.chance(.3)) return;
      const r = await this.try('looked at cards', 'GET', `creatures/${mine.id}/cards`); if (!r?.cards.length) continue;
      const some = r.cards.slice(0, Math.round(this.rand(3, 9))), best = new Set(M.favorites(mine, some, p, this.random).slice(0, Math.round(this.rand(1, 3))));
      for (const c of some) if (await this.pick(mine.id, c, best.has(c))) return;
    }
  }

  // Now and then a swap with a friend, wherever they are (TRD-003). One a day of anyone.
  async swap(me) {
    const f = this.free(me) && this.chance(.4) && this.any(me.friends.filter(f => this.may(f.id, ASK_EVERY))); if (!f) return;
    const r = await this.try('looked in on a friend', 'GET', `friends/${f.id}/creatures`), w = r && M.wish(r.creatures, me, this.p, this.random); if (!w) return;
    this.mark(); await this.try('offered a swap', 'POST', 'requests', { kind: 'trade', offered_id: w.offered.id, wanted_id: w.wanted.id });
  }

  // The favorites come along for the walk.
  async walk(me) {
    const p = this.p, best = me.creatures.filter(M.ready).sort((a, b) => M.worth(b, p) - M.worth(a, p)).slice(0, 3), out = best.find(c => c.place === 'home');
    if (out && this.chance(.3)) await this.try('changed who walks', 'PATCH', `creatures/${out.id}`, { place: 'walk', order: 0 });
  }
}
module.exports = { Resident };
