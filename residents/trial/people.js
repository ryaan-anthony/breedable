// Pretend people for the trial. They use the app's doors with keys of their own, so a resident can't tell them from anyone.
const crypto = require('crypto'), H = 3600e3, MIN = 60e3, DAY = 24 * H, G = require('../../prototype/genetics.js');
// What anyone would say a creature is worth, with no favorites.
const plain = c => [1, 2.2, 5, 11, 24][c.rarity ?? 0] + Object.entries(c.looks || {}).reduce((s, [slot, l]) => s + Math.max(...l.map(n => G.tierOf(slot, n))), 0) * .5;

const TYPES = {
  friendly: { yes: .9, waves: .5 },            // says yes to most things
  eager: { yes: .8, waves: 1, asks: 3 },       // waves at everyone, asks friends for eggs and swaps
  shy: { yes: null, waves: 0 },                // looks, never answers anything
  no: { yes: 0, waves: .3, backs: 1 },         // makes friends, then declines everything
  blocker: { yes: 0, waves: 0, blocks: true }, // blocks whoever gets in touch
  unfriender: { yes: .5, waves: 1, backs: 1, drops: 2 * DAY }, // stops being friends after two days
  away: { yes: .9, waves: .5, gone: [2 * DAY, 9 * DAY] },
  late: { yes: .9, waves: .5, from: 6 * DAY },
  trader: { yes: .7, waves: .8, lists: true, asks: 1 },
  greedy: { yes: .2, waves: 1, asks: 4, low: true } }; // offers its plainest for their best

class Person {
  constructor(type, n, call, { now, random, log }) { Object.assign(this, { type, n, call, now, random, log, is: TYPES[type], key: crypto.randomBytes(32).toString('base64url'), friendsSince: new Map(), blocked: new Set(), dropped: new Map(), start: now() }); }
  api(...a) { return this.call(this.key, ...a); }
  async try(...a) { try { return await this.api(...a) ?? true; } catch (e) { if (!e.refused) throw e; this.log.refused[e.refused] = (this.log.refused[e.refused] || 0) + 1; return null; } }
  chance(q) { return this.random() < q; }
  later() { let t = this.now() + (2 + this.random() * 5) * H; while (new Date(t - 5 * H).getUTCHours() < 7 || new Date(t - 5 * H).getUTCHours() > 21) t += H; return t; }
  async turn() {
    const t = this.now(), age = t - this.start, is = this.is;
    if (is.from && age < is.from) return this.start + is.from; if (is.gone && age > is.gone[0] && age < is.gone[1]) return this.start + is.gone[1];
    let me; if (!this.id) { me = await this.api('POST', 'players', { key: this.key }); this.id = me.me.id; this.joined = t; this.log.people.set(this.id, this); }
    me = await this.api('GET', 'me');
    if (!me.me.started) { const { eggs } = await this.api('GET', 'me/eggs'); await this.api('POST', 'me/start', { genus: eggs[Math.floor(this.random() * eggs.length)].genus }); return t + 2 * MIN; }
    if (me.me.guide) { await this.api('POST', 'me/guide_egg'); return t + 2 * MIN; }
    if (!this.left) this.left = 3; this.left--;
    for (const c of me.creatures) if (c.hatched && c.opened === false) await this.try('POST', `creatures/${c.id}/open`);
    const { people } = await this.api('GET', 'meadow'), seen = new Set([...me.waves, ...me.requests.filter(r => !r.mine).map(r => r.from), ...me.invites.map(i => i.from)].map(p => p.id)); this.log.meadows.push({ t, n: people.filter(p => p.place === 'meadow' && !p.friend).length, all: people.length, first: age < DAY, h: this.id });
    for (const f of me.friends) if (!this.friendsSince.has(f.id)) this.friendsSince.set(f.id, t);
    if (is.blocks) for (const id of seen) if (!this.blocked.has(id)) { this.blocked.add(id); await this.try('POST', `players/${id}/block`); this.log.blocks.push({ h: this.id, r: id, t }); }
    if (is.drops) for (const f of me.friends) if (t - this.friendsSince.get(f.id) > is.drops) { await this.try('DELETE', `friends/${f.id}`); this.dropped.set(f.id, t); this.log.drops.push({ h: this.id, r: f.id, t }); }
    if (is.yes !== null && !is.blocks) {
      for (const w of me.waves) if (is.backs || this.chance(is.yes)) await this.try('POST', `players/${w.id}/wave`);
      for (const r of me.requests.filter(r => !r.mine)) { const yes = this.chance(is.yes) && (r.kind === 'breed' || plain(r.offered) >= plain(r.wanted) * .8); if (await this.try('POST', `requests/${r.id}/${yes ? 'accept' : 'decline'}`)) this.log.replies.push({ kind: r.kind, yes, gave: plain(r.wanted), got: plain(r.offered) }); }
      for (const i of me.invites) { const c = me.creatures.find(c => c.hatched && c.place === 'home'); if (c && this.chance(is.yes)) await this.try('POST', `invites/${i.id}/accept`, { creature_id: c.id }); else if (this.chance(.6)) await this.try('DELETE', `invites/${i.id}`); }
    }
    for (const p of people) if (!p.friend && !p.you_waved && !p.waved && !this.dropped.has(p.id) && this.chance(is.waves * .5)) { const r = await this.try('POST', `players/${p.id}/wave`); if (r) this.log.waved.push({ h: this.id, r: p.id, t, friend: r.friend }); }
    if (is.asks && this.left === 0) await this.ask();
    if (is.lists && this.left === 1) for (const c0 of me.circles.slice(0, 2)) { const c = me.creatures.find(c => c.circle_id === c0.id && c.hatched && !c.listed && !c.heirloom); if (c && this.chance(.4)) await this.try('POST', `creatures/${c.id}/table`); }
    if (this.left === 0 && this.chance(.6)) { const l = me.creatures.filter(c => c.hatched && !c.ready_at); search: for (const a of l) for (const b of l) if (a.id < b.id && a.genus === b.genus) { if (await this.try('POST', `creatures/${a.id}/breed`, { partner_id: b.id })) break search; } }
    return this.left ? t + (1 + this.random() * 4) * MIN : this.later();
  }
  async ask() {
    const me = await this.api('GET', 'me'), mine = me.creatures.filter(c => c.hatched && !c.heirloom && !me.requests.some(r => r.mine && r.offered.id === c.id)).sort((a, b) => plain(a) - plain(b));
    for (const f of me.friends.sort(() => this.random() - .5).slice(0, this.is.asks)) {
      const { creatures } = await this.api('GET', `friends/${f.id}/creatures`), l = creatures.filter(c => !c.heirloom).sort((a, b) => plain(b) - plain(a)); if (!l.length || !mine.length) continue;
      if (this.is.low) { const r = await this.try('POST', 'requests', { kind: 'trade', offered_id: mine[0].id, wanted_id: l[0].id }); if (r?.id) this.log.asked.push({ id: r.id, t: this.now(), kind: 'low', h: this.id, r: f.id, give: plain(mine[0]), want: plain(l[0]) }); continue; }
      const b = creatures.find(b => me.creatures.some(a => a.hatched && !a.ready_at && a.genus === b.genus)), a = b && me.creatures.find(a => a.hatched && !a.ready_at && a.genus === b.genus);
      if (b && this.chance(.6)) { const r = await this.try('POST', 'requests', { kind: 'breed', offered_id: a.id, wanted_id: b.id }); if (r?.id) this.log.asked.push({ id: r.id, t: this.now(), kind: 'breed', h: this.id, r: f.id }); }
      else { const w = l[Math.floor(this.random() * l.length)], g = mine.find(m => plain(m) >= plain(w)); if (g) { const r = await this.try('POST', 'requests', { kind: 'trade', offered_id: g.id, wanted_id: w.id }); if (r?.id) this.log.asked.push({ id: r.id, t: this.now(), kind: 'fair', h: this.id, r: f.id, give: plain(g), want: plain(w) }); } }
    }
  }
}
module.exports = { Person, TYPES, plain };
