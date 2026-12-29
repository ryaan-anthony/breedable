// Talks to the server, which decides everything that matters (TEC-002). This file asks it, copies the answer into the game, and says what went wrong in plain words.
self.Live = (() => {
  const HOST = (self.SERVER || '').replace(/\/$/, ''), KEY = 'oddacre-key', native = async (m, o = {}) => (await self.Capacitor.nativePromise('Safe', m, o)).value ?? null, phone = () => self.Capacitor?.isNativePlatform?.() && self.Capacitor.nativePromise;
  const SAY = { offline: 'No connection. Try again in a moment', slow_down: 'Too fast! Try again in a moment', try_again: 'Someone was quicker. Try again', related: 'They\'re too close family', different_family: 'They need to be the same family', not_hatched: 'That one is still waiting to hatch', nesting: 'That one is busy with an egg', heirloom: 'Your first one always stays yours', last_walker: 'Keep one with you', not_today: 'Not today', already_asking: 'That one is already in an offer', already_member: 'They\'re already in', already_friends: 'You\'re already friends', waved_already: 'You waved already. Give them time', not_near: 'They\'ve wandered off', code_expired: 'That code is too old. Ask for a new one', own_code: 'That\'s your own code', not_friends: 'You need to be friends first', changed: 'Something changed. Have another look', not_found: 'It\'s not there anymore' };
  let key = null, timer = null, tapped = '', touched = 0; self.document?.addEventListener('click', e => { tapped = e.target.closest?.('[data-a]')?.dataset.a || ''; }, true); for (const e of ['pointerdown', 'keydown']) self.document?.addEventListener(e, () => { touched = Date.now(); }, true);
  // The key is the player. It stays in the phone's own safe place, never in a link or a log (PRV-001). If it can't be read right now, wait; never make a second player.
  async function open_() { if (key) return key; key = phone() ? await native('get') : localStorage.getItem(KEY); if (!key) await fresh(); return key; }
  async function fresh() { const k = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); if (phone()) await native('set', { value: k }); else localStorage.setItem(KEY, k); key = k; }
  async function call(method, path, body) {
    let r; try { r = await fetch(`${HOST}/v1/${path}`, { method, headers: { Authorization: `Bearer ${key}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15e3) }); } catch { throw { code: 'offline' }; }
    if (r.status === 204) return null; const j = await r.json().catch(() => null); if (r.ok && j) return j; if (r.ok) return null; throw { code: j?.error || 'offline', status: r.status };
  }
  const minutes = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m > 90 ? `${Math.round(m / 60)} hours` : `${m} minute${m > 1 ? 's' : ''}`; };

  // What the server says about a creature, as the game draws it. Hidden genes are never sent, so what you see is all there is (GEN-015).
  const genes = (d, G) => { const slots = {}; for (const k of G.KEYS) { const l = d.looks?.[k] || [G.SLOTS[k].alleles[0][0]]; slots[k] = [l[0], l[1] || l[0]]; } return { genus: d.genus, species: d.species || Art.GENERA[d.genus][0], slots, ...(d.glows && { moon: parseInt(d.id.slice(0, 7), 16) + 1 }), ...(d.hatched === false && { egg: true }) }; };

  function attach(X) {
    const { K, me, den, grove, meadow, friends, asks, sent, known, nests } = X, { G } = K, all = new Map(), folk = new Map(), KEEP = 'oddacre-live';
    let saved = null; try { saved = JSON.parse(localStorage.getItem(KEEP)); } catch {}
    const watched = new Set(saved?.eggs || []), told = new Set(), decks = new Map(), keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ eggs: [...watched] })); } catch {} };   // eggs seen hatching that the server hasn't heard about yet
    let mine = [], world = null, invites = [], groves = [], picked = new Set(), acts = 0, waiting = 0, turn = Promise.resolve(), codes = 0, pulling = false, next = 0, down = 0, first = true, peopled = false, ripeAt = Infinity, due = null, beatAt = 0, keen = 0, seenPals = null, seenAsks = null, seenInvites = null, dipped = 0, mated = false;
    K.minutes = minutes; clearInterval(timer);

    let ahead = 0; const when = t => Date.parse(t) + ahead;   // the server's times, on this phone's clock, which may be off
    function being(d, own) {
      const sig = JSON.stringify([d.species, d.looks, d.hatched, d.glows]); let v = all.get(d.id); if (!v) all.set(d.id, v = K.make(genes(d, G), { sid: d.id, sig })); else if (v.sig !== sig) { v.g = genes(d, G); v.sig = sig; v.key = null; }
      v.gen = d.generation || 0; v.kids = d.descendants || 0; v.heirloom = !!d.heirloom; v.due = when(d.hatches_at); v.ripe = d.hatched; v.nesting = !!d.nesting || d.place === 'nest'; if (own) { v.ready_at = d.ready_at && when(d.ready_at); v.dipped = !!d.dipped; }
      const egg = own ? !d.opened && !watched.has(d.id) : mine.includes(v) ? !!v.g.egg : !d.hatched; if (egg !== !!v.g.egg) { v.g = { ...v.g, egg }; v.key = null; } v.egg = egg;
      const at = own ? d.place : 'theirs'; if (v.at !== at) { v.at = at; v.was = { x: v.wx, y: v.wy }; v.wx = v.wy = v.px = v.py = v.gx = undefined; } return v;
    }
    const other = d => { const v = all.get(d.id); return v && mine.includes(v) ? v : being(d); };
    const HUES = ['#ff9ec4', '#ffd166', '#8fd3ff', '#c3a6ff', '#8ff0c0', '#ffb48a', '#f6a6ff', '#a8e05a', '#7fe0e8', '#ffa0a0'];
    function person(d, whole) {
      let p = folk.get(d.id); if (!p) folk.set(d.id, p = K.person({ sid: d.id, team: [], trail: [], col: HUES[parseInt(d.id.slice(0, 6), 16) % HUES.length], wait: K.rand(0, 3), awake: true, x: 0, y: 0, tx: 0, ty: 0 }));
      p.name = d.name; p.lives = !!d.lives_here; if ('here' in d) p.awake = d.here || p.lives; if (d.places) p.places = d.places; if (d.showcase?.length && (whole || p.team[0]?.sid !== d.showcase[0].id)) p.team = d.showcase.map(c => other(c)); return p;
    }
    const seen = p => p.team.length > 0, fill = (l, m) => l.splice(0, l.length, ...m), listOf = p => meadow.folk.includes(p) ? meadow.folk : X.lands.find(l => l.members.includes(p))?.members || (grove.members.includes(p) ? grove.members : null);

    /* From the server into the game */
    function apply(w) {
      world = w; if (w.now) { const a = Date.now() - Date.parse(w.now); if (Math.abs(a - ahead) > 3e3) ahead = a; } for (const i of [...watched]) { const c = w.creatures.find(c => c.id === i); if (!c || c.opened) watched.delete(i); else tellOpened(i); } keep();
      const before = mine; mine = w.creatures.map(d => Object.assign(being(d, true), { d })); ripeAt = Math.min(...mine.filter(v => !v.ripe).map(v => v.due));
      fill(me.team, mine.filter(v => v.d.place === 'walk')); fill(den.res, mine.filter(v => v.d.place === 'home' || v.d.place === 'nest' && !v.egg && v.d.parents)); hatching(); for (const k of w.me.places) known.add(k); dipped = when(w.me.dipped_at) || 0; picked = new Set(w.picked); groves = w.groves;
      const out = [...sent]; fill(sent, []); fill(asks, []); for (const r of w.requests) { const q = { rid: r.id, p: person(r.mine ? r.to : r.from), a: other(r.mine ? r.offered : r.wanted), o: other(r.mine ? r.wanted : r.offered) }; (r.mine ? sent : asks).push(q); }
      for (const q of out) if (!sent.some(s => s.rid === q.rid) && mine.includes(q.o) && !before.includes(q.o)) { K.sfx.win(); K.toast(`${K.short(q.p.name)} said yes! ${q.o.g.species} is yours`); }   // a no is never announced
      const pals = w.friends.map(f => Object.assign(person(f), { friend: true, bond: true })).filter(seen); for (const p of friends) if (!pals.includes(p)) { p.bond = p.friend = false; } fill(friends, pals); invites = w.invites.map(i => ({ id: i.id, p: person(i.from), g: i.grove })).filter(i => seen(i.p));
      for (const q of w.waves) { const p = person(q); if (seen(p)) { p.pending = true; if (X.step === 'done' && peopled && !listOf(p)) X.comeIn(p); } }
      const fresh = (l, was, k) => was ? l.filter(q => !was.has(q[k])) : [], newPals = fresh(pals, seenPals, 'sid'), newAsks = fresh(asks, seenAsks, 'rid'), newInvites = fresh(invites, seenInvites, 'id'); seenPals = new Set(pals.map(p => p.sid)); seenAsks = new Set(asks.map(q => q.rid)); seenInvites = new Set(invites.map(i => i.id));
      for (const p of newPals) if (!p.lives && !p.hugged) celebrate(p); if (newAsks[0]) { K.sfx.wave(); K.toast(`${K.short(newAsks[0].p.name)} would like to swap`); } if (newInvites[0]) K.sfx.wave(); if (first && w.me.started) been(place()); first = false; again();
    }
    // One nest for each egg of yours, with the parent that is yours sitting on it.
    function hatching() {
      const eggs = mine.filter(v => v.d.place === 'nest' && v.egg), l = eggs.map(v => { const parents = v.d.parents || [], a = parents.find(p => p.mine), o = parents.find(p => p !== a), n = nests.find(n => n.v === v) || { v }; n.a = a && other(a); n.o = o && other(o); n.due = v.due; if (!n.egg || n.sig !== v.sig) { n.sig = v.sig; n.egg = K.make({ ...v.g, egg: true }); } return n; });
      if (!first) for (const n of l) if (!nests.includes(n) && n.a && n.o && !mated) { K.sfx.win(); K.toast(`${n.o.g.species} picked ${n.a.g.species} too!`); X.homeward(n.a); } mated = false;
      fill(nests, [...nests.filter(n => n.going || l.includes(n)), ...l.filter(n => !nests.includes(n))]); X.fitInn();
    }
    // Presents: the first egg of all, and the one a first friend brings (ONB-004).
    let line = Promise.resolve(); function presents() { for (const v of [...me.team, ...den.res]) if (v.egg && v.ripe && !told.has(v)) { told.add(v); const from = friends[0], own = v.heirloom; line = line.then(() => unwrap(v, own ? 'Your first egg' : from ? `A present from ${K.short(from.name)}` : 'A present for you')).catch(console.error); } }
    async function unwrap(v, title) { while (X.busy || X.sheet) await K.wait(200); await K.wait(v.heirloom ? 0 : 900); X.busy = true; X.bar(); try { await K.hatch({ ...v.g, egg: false }, title, [], { tap: 'Tap to hatch it', born: 'Yours to keep' }); opened(v); } finally { X.busy = false; } K.cheer(v); X.goal(); X.bar(); }
    const tellOpened = id => call('POST', `creatures/${id}/open`).catch(() => {}), opened = v => { watched.add(v.sid); keep(); v.g = { ...v.g, egg: false }; v.key = null; v.egg = false; return tellOpened(v.sid); };   // told again later if it didn't get through

    // Friends see which place you're in, and only those who share a grove are told about it (ENC-039).
    let was_ = null; const place = () => X.here === grove ? grove.sid : X.here.land && X.here !== X.inn ? X.here.key : 'meadow', been = at => { if (at !== was_ && world) { was_ = at; call('PATCH', 'me/place', { place: at }).catch(() => { was_ = null; }); } };
    function facts(d) {
      const p = person(d, true), had = p.asking, knew = p.friend; p.bond = d.friend; p.friend = d.friend || d.met; p.place = d.place; p.asking = d.you_waved; if (d.waved && !p.pending) p.hailed = false; p.pending = d.waved; if (!d.waved && p.waved) p.waved = 0;
      if (had && !d.you_waved && p.friend && seen(p)) p.greeted = true; else if (knew !== p.friend && !knew && p.friend && had) p.greeted = true; return p;
    }
    function around({ people }) {
      const l = people.map(facts).filter(seen), busy = p => p === X.sel?.p || p === X.deal?.p || p === X.inv?.p || p.hail || p.guide, at = p => X.lands.find(l => l.key === (p.host || p.place) && known.has(l.key));
      // Someone who leaves is never whisked away: they finish with you, then stroll off (ENC-041).
      const leaving = (list, stay) => { for (const p of list) if (stay(p)) p.going = 0; else p.going ||= Date.now(); return list.filter(p => stay(p) || Date.now() - p.going < 9e3); };
      for (const land of X.lands) {
        const want = l.filter(p => at(p) === land && !(meadow.folk.includes(p) && busy(p))); if (X.here !== land) { land.members = want; continue; }
        land.members = leaving(land.members, p => want.includes(p) || busy(p) || p.host === land.key); for (const p of want) if (!land.members.includes(p)) { land.members.push(p); X.places.settle(land, p); }
      }
      const out = l.filter(p => !X.lands.some(land => land.members.includes(p))), start = !peopled; meadow.folk = leaving(meadow.folk.filter(p => !X.lands.some(land => land.members.includes(p))), p => out.includes(p) || busy(p)); for (const p of out) if (!meadow.folk.includes(p)) { p.going = 0; p.nook = null; meadow.folk.push(p); start ? X.scatter(p) : X.comeIn(p); } peopled = true; answered();
    }
    const answered = () => { for (const p of folk.values()) if (p.greeted) { p.greeted = false; if (X.open() && listOf(p) && K.dist(p, me) < 700) X.greet(p); } };
    // Who shares this grove, whether they are in it right now or not.
    async function group() {
      const id = grove.sid, d = await call('GET', `groves/${id}`); if (grove.sid !== id) return; const l = d.members.map(d => Object.assign(facts(d), { inside: d.inside, spied: true, awake: d.inside })).filter(seen);
      for (const p of l) if (!grove.members.includes(p)) { grove.members.push(p); X.places.settle(grove, p); p.va = p.lit = p.out = 1; if (X.here === grove && p.inside) { X.hello(p); K.toast(`${K.short(p.name)} is here`); } } grove.members = grove.members.filter(p => l.includes(p)); answered();
    }
    // Redraw what's open, so a list never points at something that moved. A list you are typing in is left alone.
    function again() { const s = X.sheet, q = document.activeElement?.id === 'find_'; if (s?.k === 'pals' && !q) { const e = document.getElementById('list'), y = e?.scrollTop, z = document.querySelector('#sheet > div')?.scrollTop; X.show(s); const f = document.getElementById('list'); if (f) f.scrollTop = y; document.querySelector('#sheet > div').scrollTop = z; } X.goal(); X.bar(); }
    async function pull(now) {
      if (!world || pulling && !now) return; pulling = true; const n = acts; try {
        const quick = !now && Date.now() < keen; if (!quick || X.step !== 'done') { const w = await call('GET', 'me'); if (!world) return; if (n === acts && (now || !X.busy && !X.deal)) apply(w); }
        if (X.step === 'done' && n === acts) { if (X.here === grove) await group(); else if (X.open()) { const m = await call('GET', 'meadow'); if (n === acts && X.open() && !X.opening) around(m); } } if (quick && [...folk.values()].every(p => !p.asking)) { keen = 0; pull(true); } presents(); X.goal(); X.bar(); down = 0;
      } catch (e) { if (e.code !== 'offline' && !e.status) console.error(e); if (e.status === 401) return restart(); if (++down === 3 && e.code === 'offline') K.toast('No connection. Still trying'); }
      finally { pulling = false; next = Date.now() < keen ? Date.now() + 700 : Date.now() + (X.here === grove ? 8e3 : 12e3) * Math.min(6, 1 + down); }
    }
    // The server doesn't know this player anymore, so start again as a new one with the same key.
    const restart = () => { if (!world) return; world = null; clearInterval(timer); K.start(Kit.games.world); };
    // Time only counts while someone is really playing (ONB-012).
    function beat(t) { if (t < beatAt || t - touched > 45e3) return; beatAt = t + 30e3; call('POST', 'me/beat').then(r => { due = r.due; }).catch(() => {}); }
    function tick() {
      if (document.hidden || !world) return; const t = Date.now(), off = p => p.going && t - p.going > 9e3 && p !== X.sel?.p && p !== X.deal?.p; meadow.folk = meadow.folk.filter(p => !off(p)); if (X.here.land && X.here !== grove) X.here.members = X.here.members.filter(p => !off(p));
      beat(t); if (t > ripeAt + 900) { ripeAt = Infinity; next = 0; } if (t > next) pull();
    }
    addEventListener('visibilitychange', () => { if (!document.hidden) next = Math.min(next, Date.now() + 300); });

    // One thing at a time: ask, then show what the server made of it.
    let last = ['', 0]; const act = (f, good) => { if (tapped && tapped === last[0] && (waiting || Date.now() - last[1] < 300)) return; last = [tapped, Date.now()]; if (waiting > 2) return K.sfx.no();   // a double tap counts once
      waiting++; return turn = turn.then(() => run(f, good)).catch(console.error).finally(() => waiting--); };
    const wrong = e => { if (!e.code) console.error(e); K.sfx.no(); K.toast(SAY[e.code] || 'That didn\'t work'); };
    async function run(f, good) { if (!world) return; acts++; let r; try { r = await f() ?? true; } catch (e) { wrong(e); } if (!world) return; acts++; await pull(true); if (r) await good?.(r); X.goal(); X.bar(); return r; }
    const place_ = (v, o) => call('PATCH', `creatures/${v.sid}`, o), byId = id => folk.get(id), spare = () => X.free().filter(v => !v.heirloom && !sent.some(q => q.a === v));
    const eager = () => { keen = Date.now() + 12e3; next = Date.now() + 600; };   // an answer is on its way, so look often for a moment
    const wave = p => act(() => call('POST', `players/${p.sid}/wave`), r => { if (r.met) { p.pending = false; return X.greet(p); } X.hello(me); p.hail = K.t + 25; p.asking = true; X.sel = null; eager(); });
    const celebrate = p => { p.hugged = true; if (X.sheet?.k === 'code') X.show(null); K.sfx.win(); K.toast(`You and ${K.short(p.name)} are friends`); K.burst(K.W / 2, K.H * .4); if (X.step !== 'done') return; if (X.here === meadow) { if (!meadow.folk.includes(p)) meadow.folk.push(p); X.put(p, me.x + 110, me.y + 10); X.greet(p); } };
    const see = async p => { const { creatures } = await call('GET', `friends/${p.sid}/creatures`); return creatures.map(c => Object.assign(other(c), { nesting: c.nesting, heirloom: c.heirloom })); };

    /* Matching: a round of cards for each of your creatures, asked for when you play as it. */
    const card = c => ({ o: other(c), p: Object.assign(person(c.owner)), back: c.picked_you }), blank = { cards: [], ready: false };
    async function deal(v, want) { const d = decks.get(v.sid) || { cards: [], ready: false }; decks.set(v.sid, d); try { const r = await call('GET', `creatures/${v.sid}/cards${want ? `?first=${want.sid}` : ''}`); d.cards = r.cards.map(card); d.last = r.last; d.ready = true; if (want) { const i = d.cards.findIndex(q => q.o === want); if (i > 0) d.cards.unshift(...d.cards.splice(i, 1)); } } catch (e) { d.ready = true; wrong(e); } if (X.sheet?.k === 'deck' && X.as === v) X.show(X.sheet); return d; }
    async function choose(v, q, yes) {
      const d = decks.get(v.sid); d.cards = d.cards.filter(c => c !== q); d.seen = true; picked.delete(v.sid); acts++; try { const { egg } = await call('POST', `creatures/${v.sid}/picks`, { card_id: q.o.sid, yes: !!yes }); if (egg) { decks.clear(); mated = true; await pull(true); return egg; } } catch (e) { if (e.code !== 'not_found') wrong(e); } if (!d.cards.length && yes !== null) { const l = (await deal(v)).cards; if (l.length) d.seen = false; } return null;
    }

    const on = {
      wave() { const p = X.near; if (p) return wave(p); }, greet(id) { const p = byId(id); if (p) return wave(p); },
      along() { const { v } = X.sel; return act(() => place_(v, { place: 'walk', order: 1 }), () => { K.cheer(v); K.sfx.yes(); }); }, lead() { const { v } = X.sel; return act(() => place_(v, { place: 'walk', order: 0 }), () => { X.sel = null; K.sfx.win(); K.cheer(v); K.puff(K.W / 2, K.H / 2 - 50, 'star', 14); K.toast(`${v.g.species} takes the lead`); }); },
      stay() { const { v } = X.sel; X.sel = null; return act(() => place_(v, { place: 'home' })); },
      // Swapping. With a friend, everything they have. With someone you've met, whoever is with them.
      deal() { const p = X.near, want = X.sel?.v; if (!p) return; return act(async () => p.bond ? await see(p) : [...p.team], l => { const all = l.filter(v => !v.heirloom && !v.nesting && !v.egg), ours = spare(); X.sel = null; if (!all.length) return K.toast(`${K.short(p.name)} has nobody to swap yet`); if (!ours.length) return K.toast('You need another one to swap'); X.deal = { p, all, ours, a: ours[0], o: all.includes(want) ? want : all[0] }; X.bar(); }); },
      done() { const { p, a, o } = X.deal; X.deal = null; return swap(p, a, o); }, askswap() { const { p, a, o } = X.sheet; if (!a) return; X.show(null); return swap(p, a, o); },
      answer(id, yes) { const q = asks.find(q => q.rid === id); if (!q) return; if (!+yes) return act(() => call('POST', `requests/${id}/decline`)); X.show(null); return act(() => call('POST', `requests/${id}/accept`), () => { K.sfx.yes(); K.burst(K.W / 2, K.H / 2); K.toast(`${q.o.g.species} lives with you now`); }); },
      async pal(id) { const p = byId(id); if (!p) return; X.sel = null; X.show({ k: 'pal', p, all: null }); try { const l = await see(p); if (X.sheet?.k === 'pal' && X.sheet.p === p) X.show({ ...X.sheet, all: l }); } catch (e) { wrong(e); X.show(null); } },
      // The first of yours that could match this one, with its card on top.
      async meet() { const { o } = X.sheet; for (const v of X.free().filter(v => v.g.genus === o.g.genus)) { const d = await deal(v, o); if (d.cards[0]?.o === o) { X.as = v; return X.show({ k: 'deck' }); } } K.sfx.no(); K.toast('Too close family, or picked already'); },
      unfriend() { const { p } = X.sheet; X.show(null); return act(() => call('DELETE', `friends/${p.sid}`)); }, block() { const { p } = X.sheet; X.show(null); return act(() => call('POST', `players/${p.sid}/block`), () => { gone(p); }); },
      unblock(id) { return act(() => call('DELETE', `players/${id}/block`), () => X.show(world.blocked.length ? { k: 'blocked' } : { k: 'pals' })); }, leave() { X.show(null); return act(() => call('DELETE', `groves/${grove.sid}`), async () => { grove.members = []; await X.go(X.cave); grove.sid = null; if (!groves.length) Object.assign(X.gate, { open: 0, a: 0, b: 0 }); }); },
      dip() { const v = me.team[0]; return act(() => call('POST', `creatures/${v.sid}/dip`, { grove_id: grove.sid }), () => { grove.glow_ = 1; K.cheer(v); K.sfx.win(); K.puff(K.W / 2, K.H * .5, 'star', 12); K.toast(`${v.g.species}'s next egg may glow`); }); },
      // Someone opened the door for you. You both stand in front of it, and then you're in.
      enter(id) { const i = invites.find(i => i.id === id); if (!i) return; X.show(null); return act(() => call('POST', `invites/${id}/accept`), async g => { known.add('cave'); i.p.host = 'cave'; if (X.here !== X.cave) await X.go(X.cave); await X.openGate(i.p, g); }); },
      enter_(id) { const g = groves.find(g => g.id === id); X.show(null); if (g) return X.enterGrove(g); }, refuse(id) { return act(() => call('DELETE', `invites/${id}`)); },
      invite(id, gid) { const p = byId(id), g = groves.find(g => g.id === gid); X.show(null); return act(() => call('POST', `groves/${gid}/invites`, { player_id: id }), () => { K.sfx.whoosh(); K.toast(`Invited ${K.short(p.name)} to ${g.name}`); }); },
      // A real friend shows you a place they have been (ENC-044).
      async show_(id, key) { const p = byId(id), l = X.lands.find(l => l.key === key); X.show(null); if (!await discover(key, p)) return; known.add(key); l.up = 1; p.host = key; await X.go(l); if (!l.members.includes(p)) { l.members.push(p); X.places.settle(l, p); } X.put(p, me.x + 104, me.y - 26); p.spied = true; p.out = p.va = p.lit = 1; },
      open_(id) { const p = byId(id); X.show(null); return openGrove(p); },
      code(gate) { X.show({ k: 'code', gate: gate === true }); offer(); }, scan() { X.show({ k: 'scan' }); look(); },
      again() { X.show(null); return act(async () => { try { await call('DELETE', 'me'); } catch (e) { if (e.status !== 401) throw e; } world = null; clearInterval(timer); try { await fresh(); } catch {} K.start(Kit.games.world); }); },
    };
    const swap = (p, a, o) => act(() => call('POST', 'requests', { kind: 'trade', offered_id: a.sid, wanted_id: o.sid }), () => { K.sfx.whoosh(); K.cheer(a); K.toast(p.awake ? `Asked ${K.short(p.name)}` : `${K.short(p.name)} will see it when they're back`); next = Date.now() + 6e3; }), gone = p => { for (const l of [meadow, ...X.lands]) { const k = l === meadow ? 'folk' : 'members'; l[k] = l[k].filter(q => q !== p); } };
    const discover = async (key, p) => { try { await call('POST', 'me/places', { place: key, player_id: p.sid }); due = null; next = 0; return true; } catch (e) { wrong(e); due = null; return false; } };
    const openGrove = p => act(() => call('POST', 'groves', { friend_id: p.sid }), async g => { if (X.here !== X.cave) await X.go(X.cave); await X.openGate(p, g); });

    /* Codes: yours changes all the time, so an old picture of it is worth nothing (ENC-008). */
    const PRE = 'oddacre:';
    async function offer() {
      let until = 0; const n_ = ++codes; while (X.sheet?.k === 'code' && n_ === codes) { if (Date.now() > until) try { const { code, seconds } = await call('POST', 'code', X.here === grove ? { circle_id: grove.sid } : undefined), q = qrcode(0, 'L'); q.addData(PRE + code); q.make(); const n = q.getModuleCount(); let d = ''; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) d += `M${j} ${i}h1v1h-1z`; if (X.sheet?.k !== 'code') return; X.sheet.svg = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" aria-label="Your code" role="img"><path d="${d}" fill="#221842"/></svg>`; X.show(X.sheet); until = Date.now() + (seconds - 8) * 1e3; } catch { until = Date.now() + 3e3; } await new Promise(r => setTimeout(r, 1500)); if (X.sheet?.k === 'code') await pull(); }
    }
    // You end up where they are: in the grove they showed the code in, or right beside you (ENC-004).
    async function land({ friend, circle }) { const i = circle && invites.find(i => i.g.id === circle.id); if (i) return on.enter(i.id); if (X.step === 'done' && X.here !== meadow && X.here !== X.cave) await X.go(meadow); const p = byId(friend.id); if (p && !p.hugged) celebrate(p); }
    const scanned = async code => { tapped = ''; const r = await act(() => call('POST', 'code/scan', { code })); if (r) { X.show(null); land(r); } return !!r; };
    async function look() {
      let stream; const el = () => document.querySelector('#sheet video'), say = s => { const p = document.querySelector('#sheet .scan p'); if (p) p.textContent = s; }, here = () => X.sheet?.k === 'scan';
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { if (here()) say('Odd Acre can\'t use the camera. You can turn it on in your phone\'s settings, or let them scan yours.'); return; }
      try { const v = el(); if (!here() || !v) return; v.srcObject = stream; await v.play(); const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); let bad = '';
        while (here() && v.isConnected) { await new Promise(r => setTimeout(r, 160)); if (!v.videoWidth || document.hidden) continue; const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight)); cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; x.drawImage(v, 0, 0, cv.width, cv.height); const q = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })?.data; if (!q || q === bad) continue; if (!q.startsWith(PRE)) { bad = q; say('That isn\'t an Odd Acre code'); continue; }
          if (!await scanned(q.slice(PRE.length))) await new Promise(r => setTimeout(r, 2500)); } } finally { stream.getTracks().forEach(t => t.stop()); }
    }

    /* Starting up */
    async function reach() { for (let n = 0; ; n++) { try { await open_(); try { return await call('GET', 'me'); } catch (e) { if (e.status !== 401) throw e; return await call('POST', 'players', { key }); } } catch (e) { if (n === 1) K.goal('No connection. Still trying'); await new Promise(r => setTimeout(r, Math.min(15e3, 1500 * (n + 1)))); } } }
    async function begin() {
      if (!HOST) return K.goal('This copy has no game server'); X.busy = true; K.goal('Finding your creatures'); const w = await reach(); K.goal(''); touched = Date.now(); if (!w.me.started) await firstEgg(); else { X.step = 'done'; apply(w); }
      X.busy = false; X.goal(); X.bar(); timer = setInterval(tick, 500); next = 0; tick();
    }
    async function firstEgg() {
      const again_ = async f => { for (;;) try { return await f(); } catch (e) { K.toast(SAY[e.code] || SAY.offline); await new Promise(r => setTimeout(r, 2500)); } }, { eggs } = await again_(() => call('GET', 'me/eggs')), l = eggs.map(e => genes({ ...e, hatched: false }, G)), g = l[await K.choose(l, 'Pick your first egg')];
      const r = await again_(() => call('POST', 'me/start', { genus: g.genus }).catch(async e => { if (e.code === 'unknown_genus') return null; if (e.code !== 'already_started') throw e; const w = await call('GET', 'me'); return { creatures: w.creatures.filter(c => c.heirloom) }; })); if (!r) return firstEgg();   // the server offers other eggs now, so pick again
      await K.hatch(genes(r.creatures[0], G), 'Your first egg', [], { tap: 'Tap to hatch it', born: 'Yours to keep' }); X.step = 'done'; watched.add(r.creatures[0].id); apply(await again_(() => call('GET', 'me'))); K.cheer(me.team[0]);
    }

    return {
      on, begin, scanned, spare, deal, choose, discover, openGrove, grove: () => group().then(() => true, e => { wrong(e); return false; }), blocked: () => world?.blocked || [], invites: () => invites, groves: () => groves, due: () => due, picked: v => picked.has(v.sid), anyPicked: () => picked.size > 0, deck: v => decks.get(v?.sid) || blank,
      later() { due = null; call('DELETE', 'me/places').catch(() => {}); }, dippable: v => !!v && grove.members.length > 0 && !v.egg && !v.dipped && Date.now() - dipped > 20 * 3600e3,
      // What only a real friend can do with you: bring you to places they know, and open or share a grove.
      ways(p) { if (p.lives || !X.open() && X.here !== den) return []; const l = []; for (const key of ['cave', ...(p.places || []).filter(k => k !== 'cave')]) if (!known.has(key)) l.push([`show_:${p.sid}:${key}`, `See ${X.lands.find(q => q.key === key).name} together`]); if (known.has('cave')) { if (!groves.length) l.push([`open_:${p.sid}`, 'Open a secret door together']); else for (const g of groves) if (!(g.id === grove.sid && grove.members.includes(p))) l.push([`invite:${p.sid}:${g.id}`, `Invite to ${g.name}`]); } return l; },
      async counts() { try { const { matches, kinds } = await call('GET', 'friends'); for (const p of friends) { p.mates = matches[p.sid] || 0; p.kinds = kinds[p.sid] || []; } if (X.sheet?.k === 'pals') again(); } catch {} },
      // The server has to say it's ready, and what is in it.
      async ripen(n) { if (!n.v.ripe) await pull(true); if (!n.v.ripe) return false; n.going = true; opened(n.v); return true; }, hatched(n) { n.going = false; pull(true); },
      at(to, from) { if (from.land) for (const p of folk.values()) if (p.host === from.key && to === meadow) p.host = null; been(place()); next = Date.now() + 200; },
    };
  }

  return { on: !!HOST, attach, genes, SAY };
})();
