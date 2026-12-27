// The real thing: the same meadow, played with the server. Without a server address the game stays the self-contained one for trying things out.
// The server decides everything that matters (TEC-002). This file asks it, copies the answer into the game, and says what went wrong in plain words.
self.Live = (() => {
  const HOST = (self.SERVER || '').replace(/\/$/, ''), KEY = 'breedable-key', native = async (m, o = {}) => (await self.Capacitor.nativePromise('Safe', m, o)).value ?? null, phone = () => self.Capacitor?.isNativePlatform?.() && self.Capacitor.nativePromise;
  const SAY = { offline: 'No connection. Try again in a moment', slow_down: 'Too fast! Try again in a moment', try_again: 'Someone was quicker. Try again', resting: 'One of them needs a rest first', related: 'They\'re too close family', different_family: 'They need to be the same family', not_hatched: 'That one is still waiting to hatch', heirloom: 'Your first one always stays yours', last_walker: 'Keep one with you', too_soon: 'You asked not long ago. Try again later', not_today: 'Not today', already_asking: 'That one is already in an offer', already_member: 'They\'re already in that circle', already_friends: 'You\'re already friends', waved_already: 'You waved already. Give them time', not_near: 'They\'ve wandered off', code_expired: 'That code is too old. Ask for a new one', own_code: 'That\'s your own code', name_expired: 'Pick a name again', not_friends: 'You need to be friends first', changed: 'Something changed. Have another look', not_found: 'It\'s not there anymore' };
  let key = null, timer = null, tapped = '', chosen = () => ''; self.document?.addEventListener('click', e => { tapped = (e.target.closest?.('[data-a]')?.dataset.a || '') + chosen(); }, true);
  // The key is the player. It stays in the phone's own safe place, never in a link or a log (PRV-001). If it can't be read right now, wait; never make a second player.
  async function open_() { if (key) return key; key = phone() ? await native('get') : localStorage.getItem(KEY); if (!key) await fresh(); return key; }
  async function fresh() { const k = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); if (phone()) await native('set', { value: k }); else localStorage.setItem(KEY, k); key = k; }
  async function call(method, path, body) {
    let r; try { r = await fetch(`${HOST}/v1/${path}`, { method, headers: { Authorization: `Bearer ${key}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15e3) }); } catch { throw { code: 'offline' }; }
    if (r.status === 204) return null; const j = await r.json().catch(() => null); if (r.ok && j) return j; if (r.ok) return null; throw { code: j?.error || 'offline', status: r.status };
  }
  const minutes = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m > 90 ? `${Math.round(m / 60)} hours` : `${m} minute${m > 1 ? 's' : ''}`; };

  // What the server says about a creature, as the game draws it. Hidden genes are never sent, so what you see is all there is (GEN-015).
  const genes = (d, G) => { const slots = {}; for (const k of G.KEYS) { const l = d.looks?.[k] || [G.SLOTS[k].alleles[0][0]]; slots[k] = [l[0], l[1] || l[0]]; } return { genus: d.genus, species: d.species || Art.GENERA[d.genus][0], slots, ...(d.hatched === false && { egg: true }) }; };

  function attach(X) {
    const { K, me, den, circles, meadow, friends, asks, sent } = X, { G } = K, b = X.b, all = new Map(), folk = new Map(), LONG = 1e9;
    const watched = new Set(X.saved?.eggs || []), told = X.saved?.told || {}, taken = new Set(), known = { asks: null, invites: null, waves: null, friends: null }; let mine = [], world = null, invites = [], acts = 0, waiting = 0, turn = Promise.resolve(), codes = 0, pulling = false, next = 0, down = 0, tickets = {}, first = true, due = Infinity;
    clearInterval(timer); chosen = () => ` ${X.sel?.v?.sid || ''}`;

    const key_ = d => JSON.stringify([d.species, d.looks, d.hatched]);
    function being(d, own) {
      let v = all.get(d.id); const sig = key_(d); if (!v) all.set(d.id, v = K.make(genes(d, G), { sid: d.id, sig })); else if (v.sig !== sig) { v.g = genes(d, G); v.sig = sig; v.key = null; }
      v.gen = d.generation || 0; v.kids = d.descendants || 0; v.heirloom = !!d.heirloom; v.due = Date.parse(d.hatches_at); v.ripe = d.hatched; if (own) v.ready_at = d.ready_at && Date.parse(d.ready_at); if (own) { const egg = !d.opened && !watched.has(d.id); if (egg !== !!v.g.egg) { v.g = { ...v.g, egg }; v.key = null; } } else if (!mine.includes(v) && !!v.g.egg !== !d.hatched) { v.g = { ...v.g, egg: !d.hatched }; v.key = null; } v.egg = !!v.g.egg;
      const at = own ? d.place + d.circle_id : 'theirs'; if (v.at !== at) { v.at = at; v.wx = v.wy = v.px = v.py = v.gx = undefined; } return v;
    }
    const HUES = ['#ff9ec4', '#ffd166', '#8fd3ff', '#c3a6ff', '#8ff0c0', '#ffb48a', '#f6a6ff', '#a8e05a', '#7fe0e8', '#ffa0a0'];
    function person(d, whole) {
      let p = folk.get(d.id); if (!p) folk.set(d.id, p = K.person({ name: d.name, sid: d.id, team: [], left: [], trail: [], col: HUES[parseInt(d.id.slice(0, 6), 16) % HUES.length], wait: K.rand(0, 3), cool: {}, awake: true, x: 0, y: 0, tx: 0, ty: 0 }));
      p.name = d.name; p.lives = !!d.lives_here; if ('here' in d) p.awake = d.here; if (d.showcase?.length && (whole || p.team[0]?.sid !== d.showcase[0].id)) p.team = d.showcase.map(c => being(c)); return p;
    }
    const seen = p => p.team.length || p.left.length ? (p.team.length || p.team.push(p.left[0]), true) : false, fill = (l, m) => l.splice(0, l.length, ...m), mineIn = c => mine.filter(v => v.d.circle_id === c.sid);

    /* From the server into the game */
    function apply(w) {
      world = w; me.sid = w.me.id; for (const i of [...watched]) { const c = w.creatures.find(c => c.id === i); if (!c || c.opened) watched.delete(i); else tellOpened(i); }
      mine = w.creatures.map(d => Object.assign(being(d, true), { d })); due = Math.min(...mine.filter(v => !v.ripe).map(v => v.due));
      fill(me.team, mine.filter(v => v.d.place === 'walk')); fill(den.res, mine.filter(v => v.d.place === 'home'));
      for (const s of w.circles) { let c = circles.find(c => c.sid === s.id); if (!c) { c = X.make(s.name, [], X.spot_of(s.name)); Object.assign(c, { sid: s.id, others: [], rows: new Map(), seen: first, buzz: 0 }); } c.count = s.people; if (c.changed !== s.changed_at) { c.changed = s.changed_at; c.stale = true; } }
      for (const c of [...circles]) if (!w.circles.some(s => s.id === c.sid)) { circles.splice(circles.indexOf(c), 1); if (X.here === c) K.toast(`You're no longer in ${c.name}`); }
      const old = new Set(asks.map(q => q.rid)); asks.length = sent.length = 0; const offers = [], out = [];
      for (const r of w.requests) { const p = person(r.mine ? r.to : r.from), a = being2(r.mine ? r.offered : r.wanted), o = being2(r.mine ? r.wanted : r.offered), q = { rid: r.id, p, a, o, kind: r.kind === 'trade' ? 'swap' : 'egg', at: circles.find(c => c.sid === r.circle_id), list: [o] }; if (r.mine) { sent.push(q); out.push(q); } else if (r.wanted.listed && r.kind === 'trade') offers.push(q); else asks.push(q); }
      for (const c of circles) { c.res = mineIn(c).filter(v => !v.d.listed); const row = v => { let t = c.rows.get(v.sid); if (!t) c.rows.set(v.sid, t = { c: v }); return t; }; c.table = [...mineIn(c).filter(v => v.d.listed).map(v => Object.assign(row(v), { mine: true, offers: offers.filter(q => q.a === v).map(q => ({ p: q.p, c: q.o, rid: q.rid })) })), ...c.others.map(({ v, p }) => Object.assign(row(v), { mine: false, p, offers: [], offered: out.find(q => q.o === v)?.a || null }))]; if (X.here !== c) X.grow(c, 0); }
      const pals = w.friends.map(f => person(f)).filter(seen); for (const p of friends) if (!pals.includes(p)) p.friend = false; for (const p of pals) p.friend = true; fill(friends, pals); invites = w.invites.map(i => ({ id: i.id, p: person(i.from), cid: i.circle.id, name: i.circle.name, people: i.circle.people })).filter(i => seen(i.p));
      const wavers = w.waves.map(q => person(q)).filter(seen); for (const p of folk.values()) if (p.waved && !wavers.includes(p)) p.waved = 0; for (const p of wavers) { p.waved = LONG; p.awake = true; if (X.step === 'done' && !listOf(p)) X.arrive(p, K.rand(260, 480)); }
      news({ offers, wavers, pals }); if (first && w.me.started) been(X.here.land ? X.here.key : 'meadow'); first = false; X.save(); again();
    }
    const being2 = d => { const v = all.get(d.id); return v && mine.includes(v) ? v : being(d); };
    // Things that happened since the last look, each told once.
    function news({ offers, wavers, pals }) {
      const was = (k, l) => { const s = known[k]; known[k] = new Set(l.map(q => q.rid || q.id || q.sid)); return s ? l.filter(q => !s.has(q.rid || q.id || q.sid)) : []; };
      const before = known.mine; known.mine = new Set(mine.map(v => v.sid)); const gift = before && ready().find(v => !before.has(v.sid) && !v.gen && !v.heirloom && !taken.has(v.sid));   // the egg a first friend brings (ONB-004)
      for (const p of was('friends', pals)) if (!p.met_) { p.met_ = true; if (X.sheet?.k === 'code') on.shut(); celebrate(p); if (X.here === meadow && X.step === 'done' && !listOf(p)) X.arrive(p, 150); if (gift && !gift.told) { gift.told = true; K.after(1200, () => open(gift, ['You', K.short(p.name)])); } }   // they scanned your code, or waved back
      for (const p of was('waves', wavers)) { p.hi = K.t + 2.6; K.sfx.wave(); X.tell({ p, say: `<b>${p.name}</b> waved at you`, act: 'Wave back', go: () => wave(p) }); }
      for (const i of was('invites', invites)) X.tell({ p: i.p, say: `<b>${i.p.name}</b> invited you to ${i.name}`, act: 'See', go: () => X.show(asked(i)) });
      for (const q of was('asks', [...asks, ...offers])) X.tell({ p: q.p, say: `<b>${q.p.name}</b> ${q.kind === 'egg' ? 'would like an egg with' : 'would swap for'} your ${q.a.g.species}`, act: 'See', go: () => X.show({ k: 'pals' }) });
      const egg = ready().find(v => !taken.has(v.sid)); if (egg && X.step === 'done' && egg.told !== true) { egg.told = true; X.tell({ p: { team: [egg] }, say: 'Your egg is ready', act: 'Hatch it', go: () => on.hatch(egg.id) }); }
    }
    const ready = () => mine.filter(v => v.egg && v.ripe);
    // Who is in a circle. Fetched when something changed there, a neighborhood at a time (TEC-016).
    async function detail(c) {
      const d = await call('GET', `circles/${c.sid}`); if (!circles.includes(c)) return; c.stale = false; c.count = d.people; const theirs = d.members.filter(m => m.id !== me.sid), listed = new Set(d.table.map(t => t.id)), before = new Set(c.others.map(o => o.v)), had = c.loaded; c.loaded = true;
      const l = theirs.map(m => { const p = person(m, true); p.friend = m.friend; p.awake = m.here; p.left = []; if (!m.friend) p.via = m.brought_by && { name: m.brought_by.name, friend: true }; return p; }); for (const r of d.residents) { const p = r.owner_id !== me.sid && folk.get(r.owner_id); if (p && l.includes(p) && !listed.has(r.id)) p.left.push(being(r)); }
      const now = l.filter(seen); if (X.here === c) for (const p of now) if (!c.members.includes(p)) { X.put(p, 650 + K.rand(-60, 60), 650 + c.R * .5); K.puff(K.W / 2, K.H * .6, 'star', 10); } c.members = now; c.others = d.table.filter(t => t.owner_id !== me.sid).map(t => ({ v: being(t), p: person(t.owner) }));
      const since = told[c.sid] || (had ? 0 : d.lately[0]?.at) || 0, news_ = d.lately.filter(e => e.at > since && e.who && e.who.id !== me.sid), who = e => folk.get(e.who.id); if (d.lately[0]) told[c.sid] = d.lately[0].at;
      for (const e of news_.slice(0, 4).reverse()) { const p = who(e), v = p?.team[0]; if (v && ['joined', 'bred'].includes(e.kind)) X.heard(c, e.kind, `${K.short(p.name)} ${e.kind === 'joined' ? 'joined' : 'made an egg'}`, v); } const n = had && c.others.find(o => !before.has(o.v)); if (n) X.heard(c, 'table', 'New on the table', n.v);
      if (world) apply(world);
    }
    // Friends see which place you're in.
    let was_ = null; const been = place => { if (place !== was_ && world) { was_ = place; call('PATCH', 'me/place', { place }).catch(() => { was_ = null; K.after(20e3, () => { if (was_ === null) been(X.here.land ? X.here.key : 'meadow'); }); }); } };
    // Where someone is: out in the meadow, or in one of the places to explore (ENC-039).
    const landOf = p => X.lands.find(l => l.key === p.place), listOf = p => X.lands.find(l => l.members.includes(p))?.members || (meadow.folk.includes(p) ? meadow.folk : null);
    function around({ people }) {
      const l = people.map(d => { const p = person(d, true); p.friend = d.friend; p.awake = d.here ?? true; p.hail = d.you_waved && !d.friend ? LONG : 0; p.place = d.place; return p; }).filter(seen), busy = p => p === X.sel?.p || p === X.deal?.p;
      // Someone who leaves is never whisked away: they finish with you, then stroll off.
      const leaving = (list, stay) => { for (const p of list) if (stay(p)) p.going = 0; else { p.going ||= Date.now(); p.wait = 0; } const now = list.filter(p => stay(p) || Date.now() - p.going < 9e3); return now; };
      for (const land of X.lands) {
        const want = l.filter(p => landOf(p) === land && !(meadow.folk.includes(p) && busy(p))); if (X.here !== land) { land.members = want.filter(p => !(X.here.land && X.here.members.includes(p))); continue; }
        land.members = leaving(land.members, p => p.waved || want.includes(p) || busy(p)); for (const p of want) if (!land.members.includes(p)) { land.members.push(p); X.settle(land, p); }
      }
      const out = l.filter(p => !X.lands.some(land => land.members.includes(p))); meadow.folk = leaving(meadow.folk.filter(p => !X.lands.some(land => land.members.includes(p) && X.here === land)), p => p.guide || p.waved || out.includes(p) || busy(p)); const start = meadow.folk.filter(p => !p.guide).length === 0;
      for (const p of out) if (!meadow.folk.includes(p)) p.going = 0, X.arrive(p, start ? K.rand(280, 620) : 640);
    }
    // Redraw what's open, so a list never points at something that moved.
    function again() { const s = X.sheet; if (!s) return X.goal(), X.bar(); if (['pals', 'table', 'mine', 'homes', 'bring'].includes(s.k)) { if (s.c && !circles.includes(s.c) && s.k !== 'homes' || s.k === 'mine' && !s.c.table.includes(s.t)) return X.show(null); const e = document.getElementById('sheet'), y = e.firstElementChild?.scrollTop; X.show(s); if (e.firstElementChild) e.firstElementChild.scrollTop = y; } }
    async function pull(now) {
      if (!world || pulling && !now) return; pulling = true; const n = acts; try { const w = await call('GET', 'me'); if (!world) return; if (n === acts && (now || !X.busy && !X.deal)) { apply(w); if (X.open() && X.step === 'done') { const m = await call('GET', 'meadow'); if (n === acts && X.open()) around(m); } for (const c of circles.filter(c => c.stale || c === X.here).slice(0, 4)) await detail(c); X.goal(); X.bar(); } down = 0; } catch (e) { if (e.code !== 'offline' && !e.status) console.error(e); if (e.status === 401) return restart(); if (++down === 3 && e.code === 'offline') K.toast('No connection. Still trying'); } finally { pulling = false; next = Date.now() + (X.open() || X.here === den ? 20e3 : 10e3) * Math.min(6, 1 + down); }
    }
    // The server doesn't know this player anymore, so start again as a new one with the same key.
    const restart = () => { if (!world) return; world = null; clearInterval(timer); local.again(); };
    const tick = () => { if (document.hidden || !world) return; if (X.here.sid && !X.busy && !circles.includes(X.here)) return X.go(meadow); const t = Date.now(), off = p => p.going && t - p.going > 9e3 && p !== X.sel?.p && p !== X.deal?.p; for (const q of [meadow, X.here.land && X.here]) if (q) { const k = q === meadow ? 'folk' : 'members'; if (q[k].some(off)) { q[k] = q[k].filter(p => !off(p)); next = 0; } } if (t > due + 1500) { due = Infinity; next = 0; } if (t > next) pull(); };
    addEventListener('visibilitychange', () => { if (!document.hidden) next = Math.min(next, Date.now() + 300); });

    // One thing at a time: ask, then show what the server made of it.
    let last_ = ['', 0]; const act = (f, good, same = tapped + f) => { if (same === last_[0] && (waiting || Date.now() - last_[1] < 300)) return; last_ = [same, Date.now()]; if (waiting > 2) return K.sfx.no();   // a double tap counts once
      waiting++; return turn = turn.then(() => run(f, good)).catch(console.error).finally(() => waiting--); };
    async function run(f, good) { if (!world) return; acts++; let r; try { r = await f() ?? true; } catch (e) { if (!e.code) console.error(e); K.sfx.no(); K.toast(SAY[e.code] || 'That didn\'t work'); } if (!world) return; acts++; await pull(true); if (r) await good?.(r === true ? null : r); X.goal(); X.bar(); return r; }
    const last = v => { const c = X.homeOf(v); return c && c !== den && c.res.length < 2 && !c.table.some(t => t.mine) ? c : null; }, place = (v, o) => call('PATCH', `creatures/${v.sid}`, o), asked = i => ({ k: 'asked', p: i.p, name: i.name, crew: [], people: i.people, id: i.id }), born = l => (l || []).map(d => all.get(d.id)).filter(Boolean);
    let line = Promise.resolve(); const open = (v, who) => line = line.then(() => hatch(v, who)).catch(console.error);   // one egg at a time
    const tellOpened = id => call('POST', `creatures/${id}/open`).catch(() => {}), opened = v => { watched.add(v.sid); v.g = { ...v.g, egg: false }; v.key = null; v.egg = false; X.save(); tellOpened(v.sid); };   // told again later if it didn't get through
    async function hatch(v, who = []) { while (X.busy) await K.wait(200); if (!v.egg) return; X.busy = true; X.bar(); try { await K.hatch({ ...v.g, egg: false }, 'Keep it warm', who, { tap: 'Tap to hatch it', born: 'This one is yours' }); opened(v); } finally { X.busy = false; } K.cheer(v); X.goal(); X.bar(); }
    const wave = p => act(() => call('POST', `players/${p.sid}/wave`), r => { if (r.friend) p.waved = p.hail = 0; else { X.hello(me); p.hail = LONG; } });
    const celebrate = p => { p.hi = K.t + 2.6; p.team.forEach(K.cheer); me.team.forEach(K.cheer); K.sfx.win(); K.burst(p.sx ?? K.W / 2, (p.sy ?? K.H / 2) - 60, 34); K.toast(`You and ${p.name} are friends`); }, soon = l => { const v = born(l).find(v => !v.ripe); if (v) K.toast(`Your egg hatches in ${minutes(v.due - Date.now())}`); };
    const local = { ...X.on };

    const on = {
      wave() { const p = X.near; if (!p) return; return p.guide ? local.wave() : wave(p); }, greet(name) { const p = X.around().find(p => p.waved && p.name === name); X.show(null); if (p) wave(p); },
      hatch(id) { const v = mine.find(v => v.id == id) || X.sel?.v; X.show(null); X.sel = null; if (v?.egg && v.ripe) return open(v); },
      along() { const { v } = X.sel; if (last(v)) return X.show({ k: 'leave', c: last(v), v }); return act(() => place(v, { place: 'walk', order: 1 }), () => { K.cheer(v); K.sfx.yes(); }); },
      lead() { const { v } = X.sel, step = X.step; if (me.team.indexOf(v) < 1) return; return act(() => place(v, { place: 'walk', order: 0 }), () => { X.sel = null; K.sfx.win(); K.cheer(v); K.puff(K.W / 2, K.H / 2 - 50, 'star', 14); K.toast(`${v.g.species} takes the lead`); if (step === 'lead') X.next('code'); }); },
      stay() { const { v } = X.sel; if (me.team.length < 2) return K.toast('Keep one with you'); X.sel = null; return act(() => place(v, { place: 'home' })); },
      send(i) { const { v } = X.sel, c = circles[i]; X.sel = null; return act(() => place(v, { place: 'circle', circle_id: c.sid }), () => { K.sfx.whoosh(); K.toast(`${v.g.species} lives in ${c.name} now`); }); },
      move(id) { const v = mine.find(v => v.id == id), h = X.homeOf(v), c = X.here; if (last(v)) return X.show({ k: 'leave', c: h, v, to: h === c ? null : c }); if (h !== c && !h && me.team.length < 2) return K.toast('Keep one with you'); return act(() => place(v, h === c ? { place: 'home' } : { place: 'circle', circle_id: c.sid }), () => { if (h !== c) { v.px = me.x + K.rand(-60, 60); v.py = me.y - 30; K.sfx.yes(); } }); },
      async leave() { const { c, v, to } = X.sheet; X.show(null); X.sel = X.near = null; if (X.here === c) await X.go(meadow); return act(() => place(v, to ? { place: 'circle', circle_id: to.sid, leave: true } : { place: me.team.length < 3 ? 'walk' : 'home', leave: true }), () => K.toast(`You left ${c.name}`)); },
      async begin() { const p = X.sheet?.p || friends[0]; let names; try { ({ names } = await call('GET', 'circle_names')); } catch (e) { return K.toast(SAY[e.code] || SAY.offline); } tickets = Object.fromEntries(names.map(n => [n.name, n.ticket])); const l = X.movers(); X.show({ k: 'begin', c: l[l.length - 1], names: names.map(n => n.name), name: names[0].name, p }); },
      found() { const { c: v, name, p } = X.sheet; if (!v) return; X.show(null); X.sel = X.near = null; return act(async () => { const d = await call('POST', 'circles', { ticket: tickets[name], creature_id: v.sid }); if (p) await call('POST', `circles/${d.id}/invites`, { player_id: p.sid }).catch(() => {}); return d; }, d => { K.sfx.win(); K.burst(K.W / 2, K.H * .4, 40); const c = circles.find(c => c.sid === d.id); if (c) { c.seen = false; X.heard(c, 'new', 'Your new circle', v); } if (p) K.toast(`Invited ${p.name} to ${name}`); }); },
      invite(i) { const p = X.sheet.p, c = circles[i]; X.show(null); return act(() => call('POST', `circles/${c.sid}/invites`, { player_id: p.sid }), () => { p.asked = true; K.sfx.whoosh(); p.team.forEach(K.cheer); K.toast(`Invited ${p.name} to ${c.name}`); }); },
      invited(i) { X.show(asked(invites[i])); }, refuse(id) { return act(() => call('DELETE', `invites/${id}`)); },
      accept() { const { id, name, c } = X.sheet, l = X.movers(), v = l.includes(c) ? c : l[l.length - 1]; if (!v) return; X.show(null); return act(() => call('POST', `invites/${id}/accept`, { creature_id: v.sid }), d => { K.sfx.win(); K.toast(`Your ${v.g.species} moved into ${name}`); const c = into_ === id && circles.find(c => c.sid === d.id); into_ = null; if (c) K.after(500, () => X.go(c)); }); },
      answer(i, yes) { const q = asks[i]; if (!q) return; if (!+yes) return act(() => call('POST', `requests/${q.rid}/decline`)); X.show(null); return act(() => call('POST', `requests/${q.rid}/accept`), r => { K.burst(K.W / 2, K.H / 2, 22); K.sfx.yes(); q.kind === 'swap' ? K.toast(`${q.o.g.species} lives with you now`) : soon(r?.creatures); }); },
      // Everything the two of you have, wherever it lives. They answer when they like, here or not.
      deal(mode) { const p = X.near, want = X.sel?.v; if (!p || p.guide) return local.deal(mode); return act(() => call('GET', `friends/${p.sid}/creatures`), ({ creatures }) => {
        const egg = mode === 'egg', free = v => !v.egg && !sent.some(q => q.a === v) && (egg ? !(v.ready_at > Date.now()) : !v.heirloom), kin = (v, l) => l.some(q => q.g.genus === v.g.genus), theirs = creatures.map(c => being(c)).filter(v => egg || !v.heirloom), all = egg ? theirs.filter(v => kin(v, mine.filter(free))) : theirs, ours = mine.filter(free).filter(v => !egg || kin(v, all));
        const o = all.includes(want) ? want : all[0], a = egg ? ours.find(v => v.g.genus === o?.g.genus) : ours[0]; if (!all.length && !egg) return K.toast(`${K.short(p.name)} has nobody to swap yet`); X.sel = null; X.deal = { p, mode, all, ours, a, o }; X.bar(); }); },
      visit(i) { const p = friends[i], land = X.lands.find(l => l.members.includes(p)) || meadow; X.show(null); const beside = () => { if (land !== meadow) { p.spied = true; p.lit = p.va = 1; if (p.out !== undefined) p.out = 1; X.put(me, Math.max(330, Math.min(970, p.x + 110)), p.y + 24); } else if (!meadow.folk.includes(p)) X.arrive(p, 130); else X.put(p, me.x + 120, me.y + 12); p.going = 0; X.pick({ v: p.team[0], p, here: true }); }; if (X.here === land) return beside(); return X.go(land).then(beside); },
      done() { const { p, mode, a, o } = X.deal; X.deal = null; if (p.guide) return local.done.call(on, (X.deal = { p, mode, a, o })); return act(() => call('POST', 'requests', { kind: mode === 'egg' ? 'breed' : 'trade', offered_id: a.sid, wanted_id: o.sid }), () => { K.sfx.whoosh(); K.toast(p.awake && !p.going ? `Asked ${p.name}` : `${p.name} will see it when they're back`); }); },
      put(id) { const v = X.choices().find(v => v.id == id), c = X.sheet.c; if (!v) return; return act(async () => { if (v.d.circle_id !== c.sid) await place(v, { place: 'circle', circle_id: c.sid }); return call('POST', `creatures/${v.sid}/table`); }, () => { K.sfx.yes(); K.toast(`${v.g.species} is on the table`); if (X.sheet) X.show({ k: 'table', c }); }); },
      give(id) { const v = X.choices().find(v => v.id == id), { t, c } = X.sheet; if (!v) return; return act(() => call('POST', 'requests', { kind: 'trade', offered_id: v.sid, wanted_id: t.c.sid }), () => { K.sfx.whoosh(); K.toast(`Offer sent to ${t.p.name}`); if (X.sheet) X.show({ k: 'table', c }); }); },
      take() { const { c, t } = X.sheet; return act(() => call('DELETE', `creatures/${t.c.sid}/table`), () => { if (X.sheet) X.show(c === X.here ? { k: 'table', c } : { k: 'pals' }); }); },
      decline() { const { t, f, c } = X.sheet; return act(() => call('POST', `requests/${f.rid}/decline`), () => { if (X.sheet) X.show(c.table.includes(t) ? { k: 'mine', c, t } : null); }); },
      agree() { const { f } = X.sheet; X.show(null); return act(() => call('POST', `requests/${f.rid}/accept`), () => { K.sfx.win(); K.burst(K.W / 2, K.H * .4, 40); K.toast(`${f.c.g.species} is yours!`); }); },
      table() { local.table(); }, more() {}, crowd() {}, rings() {},
      code() { X.show({ k: 'code' }); offer(); }, scan() { X.show({ k: 'scan' }); look(); }, shut() { const s = X.sheet?.k; if (s === 'scan') return on.code(); local.shut(); },
      again() { X.show(null); return act(async () => { try { await call('DELETE', 'me'); } catch (e) { if (e.status !== 401) throw e; } world = null; clearInterval(timer); try { await fresh(); } catch {} local.again(); }); },
    };

    /* Codes: yours changes all the time, so an old picture of it is worth nothing (ENC-008). */
    const PRE = 'breedable:';
    async function offer() {
      let until = 0; const n_ = ++codes; while (X.sheet?.k === 'code' && n_ === codes) { if (Date.now() > until) try { const { code, seconds } = await call('POST', 'code', X.here.sid ? { circle_id: X.here.sid } : undefined), q = qrcode(0, 'L'); q.addData(PRE + code); q.make(); const n = q.getModuleCount(); let d = ''; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) d += `M${j} ${i}h1v1h-1z`; if (X.sheet?.k !== 'code') return; X.sheet.svg = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" aria-label="Your code" role="img"><path d="${d}" fill="#221842"/></svg>`; X.show(X.sheet); until = Date.now() + (seconds - 8) * 1e3; } catch { until = Date.now() + 3e3; } await new Promise(r => setTimeout(r, 1500)); if (X.sheet?.k === 'code') await pull(); }
    }
    // You end up where they are: in the circle they showed the code in, or out in the meadow (ENC-004).
    let into_ = null; async function land({ friend, circle }) {
      if (X.step !== 'done') return; const c = circle && circles.find(c => c.sid === circle.id), i = circle && invites.find(i => i.cid === circle.id); if (c) return X.here === c || X.go(c); if (i) { into_ = i.id; return X.show(asked(i)); }
      await call('GET', 'meadow').then(around).catch(() => {}); const p = folk.get(friend.id), land = p && X.lands.find(l => l.members.includes(p)) || meadow; if (X.here !== land) await X.go(land); if (p && land === meadow && !meadow.folk.includes(p)) X.arrive(p, 130);
    }
    async function look() {
      let stream; const el = () => document.querySelector('#sheet video'), say = s => { const p = document.querySelector('#sheet .scan p'); if (p) p.textContent = s; }, here = () => X.sheet?.k === 'scan';
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { if (here()) say('Breedable can\'t use the camera. You can turn it on in your phone\'s settings, or let them scan yours.'); return; }
      try { const v = el(); if (!here() || !v) return; v.srcObject = stream; await v.play(); const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); let bad = '';
        while (here() && v.isConnected) { await new Promise(r => setTimeout(r, 160)); if (!v.videoWidth || document.hidden) continue; const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; x.drawImage(v, 0, 0, cv.width, cv.height); const q = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })?.data; if (!q || q === bad) continue; if (!q.startsWith(PRE)) { bad = q; say('That isn\'t a Breedable code'); continue; }
          const r = await act(() => call('POST', 'code/scan', { code: q.slice(PRE.length) })); if (!r) { await new Promise(r => setTimeout(r, 2500)); continue; } X.show(null); land(r); if (X.step === 'code') X.next('near'); } } finally { stream.getTracks().forEach(t => t.stop()); }
    }

    /* Starting up */
    async function reach() { for (let n = 0; ; n++) { try { await open_(); try { return await call('GET', 'me'); } catch (e) { if (e.status !== 401) throw e; return await call('POST', 'players', { key }); } } catch (e) { if (n === 1) K.goal('No connection. Still trying'); await new Promise(r => setTimeout(r, Math.min(15e3, 1500 * (n + 1)))); } } }
    async function begin() {
      X.busy = true; K.goal('Finding your creatures'); const w = await reach(); K.goal(''); let guide = w.me.guide && genes(w.me.guide, G);
      if (!w.me.started) guide = await firstEgg(); else { if (w.creatures.every(c => c.place !== 'walk')) return; apply(w); const s = X.step; if (guide) X.step = s === 'egg' ? 'egg' : 'wave'; else if (X.saved?.guide && ['wave', 'egg', 'lead', 'code', 'near', 'bye'].includes(s)) { guide = X.saved.guide.g; if (['wave', 'egg'].includes(s)) X.step = 'lead'; } else X.step = 'done'; }
      X.busy = false; const first_ = mine.find(v => v.heirloom && v.egg && v.ripe); if (first_) { taken.add(first_.sid); await open(first_); } if (guide) X.meetGuide(guide); X.save(); X.goal(); X.bar(); timer = setInterval(tick, 1000); next = 0; tick();
    }
    async function firstEgg() {
      const again_ = async f => { for (;;) try { return await f(); } catch (e) { K.toast(SAY[e.code] || SAY.offline); await new Promise(r => setTimeout(r, 2500)); } }, { eggs } = await again_(() => call('GET', 'me/eggs')), l = eggs.map(e => genes({ ...e, hatched: false }, G)), g = l[await K.choose(l, 'Pick your first egg')];
      const r = await again_(() => call('POST', 'me/start', { genus: g.genus }).catch(async e => { if (e.code === 'unknown_genus') return null; if (e.code !== 'already_started') throw e; const w = await call('GET', 'me'); return { creatures: w.creatures.filter(c => c.heirloom), guide: w.me.guide }; })); if (!r) return firstEgg();   // the server offers other eggs now, so pick again
      await K.hatch(genes(r.creatures[0], G), 'Your first egg', [], { tap: 'Tap to hatch it', born: 'This one is yours' }); const w = await again_(() => call('GET', 'me')); apply(w); opened(me.team[0]); K.cheer(me.team[0]); X.step = 'wave'; return genes(r.guide, G);
    }
    async function guideEgg() { const r = await act(() => call('POST', 'me/guide_egg')); if (!r && (!world || world.me.guide)) return; const v = born(r?.creatures)[0] || mine.find(v => v.egg && v.gen); if (v) { taken.add(v.sid); await open(v, ['You', 'Pip']); }   // it may have worked even if the answer got lost
      X.pick(null); X.next('lead'); }

    // What a tap offers. Friends swap and make eggs anywhere; with anyone else it takes the creatures living in a circle you share (TRD-003, BRD-006).
    function options({ v, p, here }) {
      const left = v.due - Date.now(); if (p?.guide) return null;
      if (v.egg) return p ? [`${K.short(p.name)}'s egg`, '', ''] : ['Your egg', v.ripe ? 'It\'s ready!' : `${minutes(left)} to go`, v.ripe ? b('hatch:' + v.id, 'Hatch it', 'go') : ''];
      const looks = K.looks(v).map(K.say).slice(0, 3).join(', '), rest = v.ready_at > Date.now() ? `resting, ${minutes(v.ready_at - Date.now())}` : looks, waits = asks.some(q => q.a === v) ? b('pals', 'See who asked', 'go') : '';
      if (!p) { if (v === me.team[0]) return [`Your ${v.g.species}`, rest, waits]; if (me.team.includes(v)) return [`Your ${v.g.species}`, rest, waits + b('lead', 'Take the lead', 'go') + (X.guide ? '' : b('stay', X.here === den ? 'Stay home' : 'Send home'))]; return [`Your ${v.g.species}`, rest, waits + b('along', 'Walk with me', 'go') + (X.here === den ? circles.slice(0, 2).map((c, i) => b('send:' + i, `Leave in ${c.name}`)).join('') : '')]; }
      if (!here) { const asked_ = sent.some(q => q.o === v); return [`${K.short(p.name)}'s ${v.g.species}`, asked_ ? 'asked' : looks, (asked_ ? '' : (v.heirloom ? '' : b('ask:swap', 'Ask to swap')) + b('ask:egg', 'Ask for an egg'))]; }
      if (!p.friend && X.here.sid) return [p.name, p.awake ? '' : 'away right now', ''];   // their creatures living here are the ones to ask about
      if (p.friend) return [p.name, !p.awake ? 'friend, away right now' : p.asked ? 'friend, invited' : 'friend', b('deal:swap', 'Swap') + b('deal:egg', 'Make an egg') + (p.asked || !X.open() && !circles.some(c => !c.members.includes(p)) ? '' : b('bring', 'Invite to a circle'))];
      return null;
    }
    // Extra lines for the list under the heart.
    const extra = () => ready().map(v => `<div class="req"><div>${Art.creature(v.g)}</div><span>Your egg is ready</span><div>${b('hatch:' + v.id, 'Hatch it', 'go')}</div></div>`).join('') + invites.map((i, n) => `<div class="req"><div>${Art.creature(i.p.team[0].g, { still: 1 })}</div><span>${i.p.name} invited you to ${i.name}</span><div>${b('refuse:' + i.id, 'No thanks')}${b('invited:' + n, 'See', 'go')}</div></div>`).join('');
    const codeSheet = s => `<h2>My code</h2><div class="qr real">${s.svg || '<p>One moment</p>'}</div><p>Someone next to you scans it, and you're friends${X.here.sid ? `. They can join ${X.here.name} too` : ''}.</p><div class="row">${b('scan', 'Scan theirs', 'go')}${b('shut', 'Close')}</div>`, scanSheet = () => `<div class="scan"><h2>Scan their code</h2><video playsinline muted autoplay aria-label="Camera"></video><p>Point at the code on their phone.</p></div><div class="row">${b('shut', 'Back')}</div>`;
    return { on, begin, guideEgg, options, extra, codeSheet, scanSheet, wave, hot: () => ready().length + invites.length, kept: () => ({ eggs: [...watched], told }), pool: (kind, o) => kind === 'egg' ? X.here.res.filter(v => !v.egg && v.g.genus === o.g.genus) : X.choices(),
      // Someone can be in the meadow and in a circle at once, so everyone finds a fresh spot when you come back out.
      out() { been('meadow'); for (const p of [...meadow.folk]) if (circles.some(c => c.members.includes(p))) { meadow.folk.splice(meadow.folk.indexOf(p), 1); X.arrive(p, K.rand(300, 600)); } next = 0; }, into(c) { been(c.land ? c.key : 'meadow'); if (c.land) next = 0; if (c.sid) { c.stale = true; next = 0; } } };
  }
  return { on: !!HOST, attach, genes, SAY };
})();
