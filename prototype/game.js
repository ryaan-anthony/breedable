// Breedable playable. Everything is local and the other players are pretend.
{
  const G = Genetics, K = Circles, $ = id => document.getElementById(id), KEY = 'breedable-play-2';
  const NAMES = ['LivelySunfish', 'SilveryDragonfly', 'StrawFlamingo', 'TangyFern', 'ZippyComet', 'MauveCicada', 'HeartyScad', 'TotalWren', 'BrainyYak', 'PolarChickadee', 'WheatPipit', 'PearlyWaterfowl'];
  const ROOM = 5, ME = 'me';                        // the first five come and go; the rest live in an older circle
  const PLACES = { Cove: 'cove', Bay: 'cove', Ridge: 'ridge', Peak: 'ridge', Glade: 'glade', Grove: 'glade', Hollow: 'hollow', Garden: 'hollow' }, WORDS = ['Golden', 'Moonlit', 'Sunny', 'Whispering', 'Windy', 'Starlit', 'Quiet', 'Dancing', 'Misty', 'Merry'];
  let S = null, tab = 'home', pick = [null, null], cur = null, view = 'home', sound = false, ac;
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0], any = a => a[Math.floor(Math.random() * a.length)], mix = a => [...a].sort(() => Math.random() - .5);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const C = id => S.all[id], parentsOf = id => { const c = C(id); return c ? (c.sib ? [c.sib] : c.parents) : []; }, list = () => Object.values(S.all);
  const mine = () => list().filter(c => c.owner === ME).sort((a, b) => b.n - a.n), of = i => list().filter(c => c.owner === i);
  const P = i => S.people[i], nm = i => i === ME ? 'You' : P(i).name, hereNow = i => S.here.includes(i) && !P(i).blocked, wait = c => Math.max(0, c.ready - S.clock);
  const circle = id => S.circles.find(c => c.id === id), joined = () => S.circles.filter(c => c.members.includes(ME)), poolOf = o => list().filter(c => c.home === o.id && (c.owner === ME || !P(c.owner).blocked));
  const sharedWith = i => joined().filter(o => o.members.includes(i)), together = i => P(i).friend && hereNow(i);
  // Friends in the same room, or a creature living in a circle we share (BRD-006, TRD-003).
  const reach = c => c.owner === ME || (!P(c.owner).blocked && (together(c.owner) || (c.home && circle(c.home).members.includes(ME))));
  const kin = id => { const seen = new Set(), go = p => list().forEach(c => { if (c.parents.includes(p) && !seen.has(c.id)) { seen.add(c.id); go(c.id); } }); go(id); return seen.size; };
  const life = o => K.liveliness(poolOf(o), o.members.length, o.news, S.clock, kin);
  const esc = g => `${g.name} ${G.SLOTS[g.slot].label.toLowerCase()}`, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
  const pic = (c, o = {}) => Art.creature(c.g || c, { still: 1, ...o });

  function note(f, d = .12, at = 0) {
    if (!sound) return; ac ||= new AudioContext();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = f;
    v.gain.setValueAtTime(.14, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  const chime = () => [523, 659, 784, 1047].forEach((f, i) => note(f, .35, i * .09));
  let tt; const toast = m => { const e = $('toast'); ($('sheet').open ? $('sheet') : document.body).append(e); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3000); };

  /* World */
  function add(g, owner, parents = [], origin = 'Wild egg', x = {}) {
    const id = 'k' + (++S.n), gen = parents.length ? 1 + Math.max(...parents.map(p => C(p).gen)) : 0;
    return S.all[id] = { id, n: S.n, g, owner, parents, gen, breeds: 0, ready: 0, known: [], partners: [], origin, born: S.clock, home: null, given: -999, ...x };
  }
  const knows = (c, k) => c.known.includes(k);
  // An unknown hidden gene is treated as the visible one, so previews never give it away (GEN-018).
  const knownGenome = c => ({ ...c.g, slots: Object.fromEntries(G.KEYS.map(k => { const s = G.shown(c.g, k); return [k, s.length === 2 || knows(c, k) ? c.g.slots[k] : [s[0], s[0]]]; })) });
  function discover(g, how) { for (const k of G.visibleSlots(g)) for (const n of G.shown(g, k)) { const b = k + ':' + n; if (S.book[b] !== 'found') S.book[b] = how; } }
  const say = (o, kind, text, c, more = {}) => { o.news.unshift({ t: S.clock, kind, text, c: c?.id, ...more }); o.news.length = Math.min(o.news.length, 40); if (cur !== o.id || tab !== 'circle') o.fresh = true; };
  const newQuest = o => { const p = poolOf(o), n = o.mural.length; o.quest = (n > 1 && o.members.length > 3 && K.quest(p, parentsOf, seed(), 3)) || K.quest(p, parentsOf, seed(), 2); if (o.quest) o.quest.at = S.clock; };
  const placeName = () => { const w = any(WORDS), p = any(Object.keys(PLACES)); return { name: `${w} ${p}`, place: PLACES[p] }; };
  function mate(a, b, o) { const novel = !a.partners.includes(b.id); for (const [x, y] of [[a, b], [b, a]]) { x.breeds++; x.ready = S.clock + G.cooldown(x.breeds); if (novel) x.partners.push(y.id); } return { novel, boost: o ? life(o).boost : 1 }; }

  function begin(genus) {
    S = { v: 2, n: 0, clock: 9, all: {}, people: [], here: [0, 1, 2], book: {}, nest: [], nextWild: 33, genus, circles: [], inbox: [], firstQR: true, votes: [], me: any(['SunnyOtter', 'CosmicFern', 'NimbleFox', 'MerryPebble']) };
    const H = mix(G.HEIRLOOMS), kinds = Object.keys(Art.GENERA), others = kinds.filter(x => x !== genus);
    NAMES.forEach((name, i) => {
      S.people.push({ name, friend: false, blocked: false, met: i < 3 ? 9 : -999, asked: false });
      const gn = i < 3 ? genus : i < ROOM ? others[i - 3] : kinds[i % kinds.length], h = i < 2 ? H[1] : H[i % H.length], sp = Art.GENERA[gn];
      const f = add(G.starter(gn, sp[(i * 3 + 1) % 4], seed(), h), i, [], 'Starter'); f.heirloom = h; f.known = [h.slot];
      add(G.wild(gn, any(sp), seed()), i); const g2 = i < 2 ? genus : any(kinds); add(G.wild(g2, any(Art.GENERA[g2]), seed()), i);
    });
    // An older circle, so joining one shows what a circle can become.
    const o = { id: 'c0', name: 'Golden Cove', place: 'cove', members: [2, 5, 6, 7, 8, 9, 10, 11], news: [], mural: [], quest: null, fresh: true }; S.circles.push(o);
    for (const i of o.members) of(i).slice(0, i === 2 ? 1 : 3).forEach(c => { c.home = 'c0'; });
    for (let k = 0; k < 9; k++) { S.clock = k - 60; const q = npcPair(o); if (q) npcHatch(o, ...q); list().forEach(c => { c.ready = 0; }); }
    for (let k = 0; k < 2; k++) { S.clock = -40 + k * 20; newQuest(o); solve(o); }
    S.clock = 9; list().forEach(c => { c.ready = 0; }); newQuest(o);
    S.nest = [{ g: G.starter(genus, Art.GENERA[genus][0], seed(), H[0]), heirloom: H[0], first: true }, { g: G.wild(genus, any(Art.GENERA[genus].slice(1)), seed()), second: true }];
    hatch(0);
  }

  /* Pretend members play too */
  function npcPair(o) {
    const p = poolOf(o).filter(c => c.owner !== ME && !wait(c));
    for (let n = 0; n < 30 && p.length > 1; n++) { const a = any(p), b = any(p); if (a.owner !== b.owner && a.g.genus === b.g.genus && !G.related(a.id, b.id, parentsOf) && of(a.owner).length < 6) return [a, b]; }
  }
  function npcHatch(o, a, b, want) {
    const how = mate(a, b, o); let g; for (let n = 0; n < 200; n++) { g = G.breed(a.g, b.g, seed(), how); const hit = o.quest && K.matches(o.quest, g); if (want ? hit : !hit) break; }
    const c = add(g, a.owner, [a.id, b.id], `Bred in ${o.name}`, { home: o.id }); say(o, 'hatch', `${nm(a.owner)} and ${nm(b.owner)} hatched ${Art.a(g.species)}.`, c); finish(o, c); return c;
  }
  // Only used for the older circle's history.
  function solve(o) { if (!o.quest) return; const p = poolOf(o).filter(c => c.owner !== ME && c.g.genus === o.quest.genus); for (const a of mix(p)) for (const b of mix(p)) if (a.owner !== b.owner && !G.related(a.id, b.id, parentsOf)) for (let i = 0; i < 12; i++) if (K.matches(o.quest, G.breed(a.g, b.g, i, { preview: 1 }))) { npcHatch(o, a, b, true); return; } }

  // Anyone's hatchling can finish the quest (CIR-032).
  function finish(o, c) {
    const q = o?.quest; if (!q || !c.parents.length || !K.matches(q, c.g)) return null;
    const who = K.credits(c, C, o.members); if (who.length < 2) return null;
    const m = { g: c.g, who, t: S.clock, want: q.want }; o.mural.unshift(m); say(o, 'mural', `${and(who.map(nm))} finished the quest. It is on the mural.`, c); newQuest(o); return m;
  }

  function rest() {
    S.clock += 4; let told = '';
    while (S.clock >= S.nextWild) { if (S.nest.filter(e => e.wild).length < 3) { const n = any(Object.keys(Art.GENERA)); S.nest.push({ g: G.wild(n, any(Art.GENERA[n]), seed()), wild: 1 }); told = 'A wild egg turned up.'; } S.nextWild += 24; }
    const k = Math.floor(S.clock / 4); S.here = [k % 5, (k + 1) % 5, (k + 3) % 5]; S.here.forEach(i => { P(i).met = S.clock; });
    S.inbox = S.inbox.filter(r => r.until > S.clock && valid(r));
    // Someone in the room may ask to be friends.
    const shy = S.here.find(i => !P(i).friend && !P(i).blocked && !P(i).asked && Math.random() < .5); if (shy !== undefined) { P(shy).asked = true; S.inbox.push({ id: seed(), kind: 'friend', from: shy, until: S.clock + 24 }); told ||= `${nm(shy)} wants to be friends.`; }
    for (const o of joined()) {
      const pair = Math.random() < (o.members.length > 4 ? .55 : .35) && npcPair(o); if (pair) npcHatch(o, ...pair);
      const theirs = mix(poolOf(o).filter(c => c.owner !== ME && !wait(c))), my = mix(poolOf(o).filter(c => c.owner === ME && !wait(c))), asks = S.inbox.filter(r => r.kind === 'breed').length;
      if (asks < 2 && Math.random() < .5) for (const a of my) { const b = theirs.find(b => !blocked(a, b) && !S.inbox.some(r => r.from === b.owner)); if (b) { S.inbox.push({ id: seed(), kind: 'breed', from: b.owner, a: a.id, b: b.id, circle: o.id, until: S.clock + 24 }); told ||= `${nm(b.owner)} would like to breed with your ${a.g.species}.`; o.fresh = true; break; } }
      if (!S.gifted && S.clock > 40 && Math.random() < .4) { const c = theirs.find(c => !c.heirloom && of(c.owner).length > 2); if (c) { S.gifted = true; S.inbox.push({ id: seed(), kind: 'gift', from: c.owner, b: c.id, circle: o.id, until: S.clock + 24 }); told ||= `${nm(c.owner)} has a gift for you.`; o.fresh = true; } }
      if (o.quest === null) newQuest(o);
    }
    const host = circle('c0'); if (!host.members.includes(ME) && !S.hosted && joined().length && together(2)) { S.hosted = true; S.inbox.push({ id: seed(), kind: 'circle', from: 2, circle: 'c0', until: S.clock + 96 }); told ||= `${nm(2)} invited you to ${host.name}.`; }
    for (const v of S.votes.splice(0)) toast(`The circle voted. ${nm(v)} stays.`);
    if (told) toast(told); save(); draw();
  }
  function valid(r) { if (P(r.from).blocked) return false; if (r.kind === 'breed') return C(r.a).owner === ME && C(r.b).owner === r.from && !blocked(C(r.a), C(r.b)); if (r.kind === 'gift') return C(r.b).owner === r.from; return true; }

  function blocked(a, b) {
    if (a.id === b.id) return 'Choose two different creatures.';
    if (a.g.genus !== b.g.genus) return `${a.g.genus} and ${b.g.genus} can't breed. Choose two of the same genus.`;
    if (G.related(a.id, b.id, parentsOf)) return 'These two are close family. Choose someone less related.';
    if (!reach(b)) return `${nm(b.owner)} is away. Creatures in a circle you share can breed from anywhere.`;
    for (const c of [a, b]) if (wait(c)) return `${c.g.species} is resting for ${wait(c)} more hours.`;
    return '';
  }

  /* Scene: your meadow, or the circle you are visiting */
  const here = () => tab === 'circle' && circle(cur);
  function scene() {
    const h = S ? S.clock % 24 : 9, t = h < 6 || h >= 21 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'dusk', sc = $('scene'), o = S && here(), l = o && life(o).level;
    sc.dataset.t = t; sc.dataset.place = o ? o.place : 'meadow'; sc.dataset.life = l || 0; sc.setAttribute('aria-label', o ? o.name : 'Your meadow');
    if (!S) return;
    $('time').textContent = `Day ${Math.floor(S.clock / 24) + 1}, ${((h + 11) % 12) + 1} ${h < 12 ? 'am' : 'pm'}`; $('title').textContent = o ? o.name : 'Breedable';
    let L; if (o) { const p = poolOf(o), by = [ME, ...mix2(o.members.filter(m => m !== ME))].map(m => p.filter(c => c.owner === m).sort((a, b) => G.rarity(b.g) - G.rarity(a.g))); L = []; for (let k = 0; L.length < 9 && k < 4; k++) for (const q of by) if (q[k] && L.length < 9) L.push(q[k]); } else L = mine().slice(0, 7);
    const spots = [[50, 3, 205], [21, 9, 165], [79, 10, 162], [36, 23, 125], [65, 22, 128], [9, 26, 104], [91, 27, 102], [51, 32, 92], [24, 34, 84]];
    $('herd').innerHTML = (!o && S.nest.length ? `<button type="button" class="n" data-nest style="--x:${L.length ? 86 : 50}%;--y:${L.length ? 3 : 14}%;z-index:45" data-l="${S.nest.length > 1 ? S.nest.length + ' eggs' : 'An egg'}" aria-label="Open egg">${Art.egg(S.nest[0].g)}</button>` : '')
      + L.map((c, i) => { const [x, y, w] = spots[i]; return `<button type="button" data-c="${c.id}" aria-label="${c.g.species}${c.owner === ME ? '' : `, ${nm(c.owner)}'s`}" style="--x:${x}%;--y:${y}%;--w:clamp(${w * .8}px,${w / 4}vw,${w * 1.3}px);z-index:${40 - y}">${Art.creature(c.g)}</button>`; }).join('');
  }
  const mix2 = a => a.map((v, i) => [v, (i * 7 + S.clock) % 11]).sort((x, y) => x[1] - y[1]).map(x => x[0]);   // a slow shuffle, so everyone gets a turn up front

  /* Small pieces */
  const tier = g => `<small class="t${G.rarity(g)}">${G.TIERS[G.rarity(g)]}</small>`;
  const card = (c, x = '', extra = '') => `<button type="button" class="c ${x}" data-c="${c.id}">${pic(c)}${c.g.species}${tier(c.g)}${extra}</button>`;
  const homeTag = c => c.home ? `<small class="soft">${circle(c.home).name}</small>` : '';
  const pips = l => `<span class="pips" role="img" aria-label="Liveliness ${l} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
  const show3 = i => { const a = of(i); return [...a.filter(c => c.heirloom), ...a.filter(c => !c.heirloom).sort((x, y) => G.rarity(y.g) - G.rarity(x.g))].slice(0, 3); };
  const trio = l => `<div class="trio">${l.map(c => `<button type="button" data-c="${c.id}" aria-label="${c.g.species}">${pic(c)}</button>`).join('')}</div>`;
  const btn = (act, text, x = '', dis = '') => `<button type="button" class="${x}" data-do="${act}" ${dis ? 'disabled' : ''}>${text}</button>`;
  // The quest creature, drawn from what it needs. Everything else stays plain.
  const questLook = q => { const g = { genus: q.genus, species: q.species, slots: {} }; for (const k of G.KEYS) g.slots[k] = Array(2).fill(G.SLOTS[k].alleles[0][0]); g.slots.color = ['Frost', 'Frost']; g.slots.ink = ['Cocoa', 'Cocoa']; for (const w of q.want) g.slots[w.slot] = [w.name, w.name]; return g; };

  const ask = r => {
    const c = r.b && C(r.b), a = r.a && C(r.a), o = r.circle && circle(r.circle), left = `<small class="soft">${plural(r.until - S.clock, 'hour')} left</small>`;
    const body = { friend: `<b>${nm(r.from)}</b> wants to be friends.`, breed: `<b>${nm(r.from)}</b> would like to breed with your ${a?.g.species}. You each get an egg.`, gift: `<b>${nm(r.from)}</b> has a gift for you: ${Art.a(c?.g.species)}.`, circle: `<b>${nm(r.from)}</b> invited you to <b>${o?.name}</b>, ${plural(o?.members.length, 'member')}.` }[r.kind];
    const pics = r.kind === 'breed' ? pic(a) + pic(c) : r.kind === 'gift' ? pic(c) : trioPics(r.kind === 'circle' ? poolOf(o).slice(0, 2) : show3(r.from).slice(0, 2));
    return `<div class="ask"><div class="two">${pics}</div><div><p>${body}</p>${left}<div class="row">${btn('yes:' + r.id, { friend: 'Accept', breed: 'Breed', gift: 'Say thanks', circle: 'Join' }[r.kind], 'go sm')}${btn('no:' + r.id, 'Not now')}</div></div></div>`;
  };
  const trioPics = l => l.map(c => pic(c)).join('');
  const asks = f => S.inbox.filter(f).map(ask).join('');

  /* Tabs */
  const V = {
    home() {
      const m = mine(), left = S.nextWild - S.clock;
      return `<h2>Your meadow</h2>${S.nest.length ? '' : `<p class="soft">${left > 0 ? `A wild egg turns up in ${plural(left, 'hour')}. Up to three will wait for you.` : ''}</p>`}
        <div class="grid">${m.map(c => card(c, '', homeTag(c))).join('')}</div>`;
    },
    pair() {
      const [a, b] = pick.map(id => id && C(id));
      const slot = (c, i) => `<button type="button" class="slot" data-slot="${i}">${c ? pic(c) + `<b>${c.g.species}</b><span class="soft">${c.owner === ME ? 'Yours' : nm(c.owner)}</span>` : `<b>${i ? 'Choose a partner' : 'Choose one of yours'}</b>`}</button>`;
      let more = '<p class="soft">Rare looks hide easily. Two parents who both carry one can bring it out.</p>';
      if (a && b) {
        const why = blocked(a, b);
        if (why) more = `<p><b>${why}</b></p>`;
        else {
          const x = knownGenome(a), y = knownGenome(b), kids = Array.from({ length: 60 }, (_, i) => G.breed(x, y, a.n * 1000 + b.n * 10 + i, { preview: true })), o = a.home && a.home === b.home && circle(a.home), up = o && life(o).boost > 1;
          const aim = joined().find(q => q.quest && (a.home === q.id || b.home === q.id) && a.owner !== b.owner && kids.some(k => K.matches(q.quest, k)));
          more = `<div class="row"><button type="button" class="go" id="breed">Breed</button>${b.owner === ME ? '' : '<span>You each get an egg.</span>'}</div>
            <div class="row">${aim ? `<span class="tag q">Could finish the ${aim.name} quest</span>` : ''}${a.partners.includes(b.id) ? '' : '<span class="tag">New partner: more mutations</span>'}${up ? `<span class="tag">Lively circle: more mutations</span>` : ''}</div>
            <h3>Could look like</h3><div class="maybe">${[...(aim ? [kids.find(k => K.matches(aim.quest, k))] : []), ...kids].slice(0, 3).map(g => pic(g)).join('')}</div>
            <p class="soft">Hidden genes you haven't found yet can still surprise you.</p>`;
        }
      }
      return `<h2>Breed</h2><div class="duo">${slot(a, 0)}${slot(b, 1)}</div>${more}`;
    },
    friends() {
      const all = S.people.map((_, i) => i), fr = all.filter(i => P(i).friend && !P(i).blocked).sort((a, b) => hereNow(b) - hereNow(a)), near = all.filter(i => !P(i).friend && !P(i).blocked && S.clock - P(i).met < 24).sort((a, b) => hereNow(b) - hereNow(a)), bl = all.filter(i => P(i).blocked), rq = S.inbox.filter(r => r.kind === 'friend');
      const seen = i => { const h = S.clock - P(i).met; return hereNow(i) ? '<span class="on">Here now</span>' : h < 24 ? 'Met today' : P(i).met < 0 ? 'Not met yet' : `Met ${plural(Math.floor(h / 24), 'day')} ago`; };
      const row = i => { const sh = sharedWith(i), can = joined().filter(o => !o.members.includes(i)); return `<div class="person"><button type="button" class="who" data-do="friend:${i}"><b>${nm(i)}</b><span class="soft">${seen(i)}${sh.length ? `, in ${and(sh.map(o => o.name))}` : ''}</span></button>
        ${hereNow(i) ? trio(show3(i)) : ''}<div class="row">${hereNow(i) ? btn('meet:' + i, 'See creatures') : ''}${can.length ? (hereNow(i) ? btn('invite:' + i, 'Invite to circle', 'go sm') : '<span class="soft">Invite them to a circle next time you meet.</span>') : ''}</div></div>`; };
      return `<div class="row between"><h2>Friends</h2>${btn('code', 'Show my code')}</div>
        ${rq.length ? `<div class="row between"><h3>Wants to be friends</h3>${rq.length > 1 ? btn('acceptall', 'Accept all') : ''}</div>${asks(r => r.kind === 'friend')}` : ''}
        ${fr.length ? fr.map(row).join('') : '<p>Friends are people you meet in person. When you are together you can see each other\'s creatures, breed, trade and give gifts.</p>'}
        ${fr.length && !joined().length ? `<div class="nudge"><p><b>Friends can only play together in the same room.</b> Start a circle to keep going from anywhere.</p>${btn('newcircle', 'Start a circle', 'go sm')}</div>` : ''}
        <h3>Around you</h3>${near.length ? near.map(i => `<div class="person near"><div class="row between"><div><b>${nm(i)}</b><br><span class="soft">${hereNow(i) ? 'Here now' : 'Earlier today'}</span></div>${btn('add:' + i, P(i).sent ? 'Asked' : 'Add friend', 'go sm', P(i).sent)}</div>${trio(show3(i))}</div>`).join('') : '<p class="soft">Nobody new nearby.</p>'}
        ${bl.length ? `<h3>Blocked</h3>${bl.map(i => `<div class="row between"><span>${nm(i)}</span>${btn('unblock:' + i, 'Unblock')}</div>`).join('')}` : ''}<p class="soft">These are pretend players. In the real game, they are people in the same room.</p>`;
    },
    circle() {
      const js = joined(), o = circle(cur), inv = asks(r => r.kind === 'circle');
      if (!js.length) return `<h2>Circles</h2><p>A circle is a place your creatures share with people you trust. Members can breed, trade and give gifts from anywhere, and work on quests together.</p>${inv}<div class="row">${btn('newcircle', 'Start a circle', 'go')}</div>${S.people.some(p => p.friend) ? '' : '<p class="soft">You can start one now. You will need a friend or two to bring it to life.</p>'}`;
      if (!o) { cur = js[0].id; return V.circle(); }
      const l = life(o), p = poolOf(o), wh = `<div class="chips" role="group" aria-label="Your circles">${js.map(x => `<button type="button" data-do="visit:${x.id}" aria-pressed="${x.id === o.id}">${x.name}${x.fresh && x.id !== o.id ? '<i class="dot"></i>' : ''}</button>`).join('')}${btn('newcircle', 'New circle')}</div>`;
      const seg = `<div class="seg" role="group" aria-label="${o.name}">${[['home', 'Now'], ['pool', 'Creatures'], ['members', 'Members'], ['mural', 'Mural']].map(([k, t]) => `<button type="button" data-do="view:${k}" aria-pressed="${view === k}">${t}</button>`).join('')}</div>`;
      return wh + inv + seg + { home: circleHome, pool: circlePool, members: circleMembers, mural: circleMural }[view](o, l, p);
    },
    book() {
      const total = G.KEYS.filter(k => k !== 'size').reduce((n, k) => n + G.SLOTS[k].alleles.length, 0), got = Object.entries(S.book).filter(([k, v]) => v === 'found' && !k.startsWith('size')).length;
      const base = { genus: S.genus, species: Art.GENERA[S.genus][0], slots: Object.fromEntries(G.KEYS.map(k => [k, Array(2).fill(G.SLOTS[k].alleles[0][0])])) };
      return `<h2>Gene book</h2><p class="soft">${got} of ${total} found. Grey ones you've spotted on someone else's creature.</p>` + G.KEYS.filter(k => k !== 'size').map(k => `<h3>${G.SLOTS[k].label}</h3><div class="book">${G.SLOTS[k].alleles.map(([n, t]) => {
        const st = S.book[k + ':' + n], g = { ...base, slots: { ...base.slots, [k]: [n, n] } }; if (k === 'ink') g.slots.pattern = ['Spots', 'Spots'];
        return `<div class="gene ${st === 'found' ? '' : st ? 'sp' : 'no'}">${pic(g)}${st ? n : 'Unknown'}<br><b class="t${t}">${G.TIERS[t]}</b></div>`; }).join('')}</div>`).join('')
        + '<div class="row"><button type="button" id="again">Start over</button></div>';
    },
  };

  /* A circle: what's happening, who lives here, who's in it, what you made together */
  const wants = (o, c) => o.quest && c.g.genus === o.quest.genus ? o.quest.want.filter(w => K.has(c.g, w) || (knows(c, w.slot) && c.g.slots[w.slot].includes(w.name))) : [];
  function circleHome(o, l, p) {
    const q = o.quest, my = p.filter(c => c.owner === ME), solo = o.members.length < 2;
    const quest = solo ? `<div class="nudge"><p><b>It's quiet here.</b> Invite a friend from your friends list when you're together.</p>${btn('tab:friends', 'Open friends', 'go sm')}</div>`
      : q ? `<div class="quest"><div class="qpic">${pic(questLook(q))}</div><div><h3>Circle quest</h3><p>Together, hatch ${Art.a(q.genus)} with:</p><ul>${q.want.map(w => { const by = [...new Set(p.filter(c => c.g.genus === q.genus && K.has(c.g, w)).map(c => nm(c.owner)))]; return `<li><b>${esc(w)}</b><span>${by.length ? `Seen on ${and(by.slice(0, 2).map(n => n === 'You' ? 'yours' : `${n}'s`))}` : 'Hidden in someone\'s family'}</span></li>`; }).join('')}</ul>${btn('hunt', 'Find parents', 'go sm')}</div></div>`
      : '<p class="soft">A new quest appears when two members have creatures of the same genus.</p>';
    const M = { company: ['Members', 'Invite friends'], variety: ['Different genes', 'Bring creatures that look new here'], treasure: ['Rare looks and big families', 'Bring your rarest'], activity: ['This week', 'Breed, trade or give a gift'] };
    const low = Object.entries(l.parts).sort((a, b) => a[1].full - b[1].full)[0][0];
    return `${asks(r => r.circle === o.id && r.kind !== 'circle')}${quest}
      <div class="life"><div class="row between"><h3>Liveliness</h3>${pips(l.level)}</div><p class="soft">${l.boost > 1 ? `Eggs from two creatures living here mutate ${Math.round((l.boost - 1) * 100)}% more often.` : 'A livelier circle gets more mutations.'}</p>
      ${Object.entries(M).map(([k, [t, tip]]) => `<div class="bar"><span>${t}${k === low && l.level < 5 ? ` <em>${tip}</em>` : ''}</span><span>${l.parts[k].have}</span><i style="--v:${l.parts[k].full * 100}%"></i></div>`).join('')}</div>
      <h3>Lately</h3><div class="news">${o.news.slice(0, 6).map(e => { const c = e.c && C(e.c); return `<div>${c ? `<button type="button" data-c="${c.id}" aria-label="${c.g.species}">${pic(c)}</button>` : '<span></span>'}<p>${e.text}<br><small class="soft">${ago(e.t)}</small></p></div>`; }).join('') || '<p class="soft">Nothing yet.</p>'}</div>`;
  }
  const ago = t => { const h = S.clock - t; return h < 1 ? 'Just now' : h < 24 ? `${plural(h, 'hour')} ago` : `${plural(Math.floor(h / 24), 'day')} ago`; };
  let only = false;
  function circlePool(o, l, p) {
    const q = o.quest, f = only && q, L = p.filter(c => !f || c.g.genus === q.genus).sort((a, b) => (f ? wants(o, b).length - wants(o, a).length : 0) || (b.owner === ME) - (a.owner === ME) || G.rarity(b.g) - G.rarity(a.g));
    return `<div class="row between"><h3>${plural(p.length, 'creature')} live here</h3>${btn('bring', 'Bring one of yours')}</div>${q ? `<label class="check"><input type="checkbox" id="only" ${only ? 'checked' : ''}> Only ${q.genus}, for the quest</label>` : ''}
      <div class="grid">${L.map(c => card(c, '', `<small class="soft">${c.owner === ME ? 'Yours' : nm(c.owner)}</small>${wait(c) ? `<small class="soft">Resting ${wait(c)}h</small>` : ''}${wants(o, c).map(w => `<span class="tag q">${w.name}</span>`).join('')}`)).join('')}</div>`;
  }
  function circleMembers(o, l, p) {
    return `<h3>${plural(o.members.length, 'member')}</h3>${o.members.filter(m => m === ME || !P(m).blocked).map(m => { const c = p.filter(c => c.owner === m); return `<button type="button" class="person who mem" ${m === ME ? 'data-do="view:pool"' : `data-do="member:${m}"`}><span><b>${m === ME ? S.me + ' (you)' : nm(m)}</b><br><span class="soft">${m !== ME && P(m).friend ? 'Friend, ' : ''}${plural(c.length, 'creature')} here</span></span><span class="mini">${c.slice(0, 3).map(x => pic(x)).join('')}</span></button>`; }).join('')}
      <p class="soft">Invite people from your friends list.</p><div class="row">${btn('leave', 'Leave this circle', 'quiet')}</div>`;
  }
  const circleMural = o => o.mural.length ? `<h3>Made together</h3><div class="mural">${o.mural.map(m => `<figure>${pic(m)}<figcaption><b>${m.g.species}</b>${and(m.who.map(nm))}</figcaption></figure>`).join('')}</div>` : '<div class="nudge"><p><b>The mural is waiting.</b> Finish a circle quest and the creature is painted here, with everyone whose family it came from.</p></div>';

  function draw() {
    document.body.classList.toggle('intro', !S);
    if (S && tab === 'circle') { if (!circle(cur)?.members.includes(ME)) cur = joined()[0]?.id || null; if (cur) circle(cur).fresh = false; }
    scene();
    if (!S) { $('title').textContent = 'Breedable'; $('panel').innerHTML = `<h2>Choose your first egg</h2><p>It carries an heirloom: a rare gene you'll be known for.</p><div class="eggs">${Object.keys(Art.GENERA).map((n, i) => { const g = G.wild(n, Art.GENERA[n][0], i + 1); g.slots.color = [['Clay', 'Honey'], ['Sky', 'Frost'], ['Fern', 'Plum']][i]; return `<button type="button" data-egg="${n}">${Art.egg(g)}${n}<small class="soft">${['Hops', 'Floats', 'Curls up'][i]}</small></button>`; }).join('')}</div>`; return; }
    $('panel').innerHTML = V[tab]();
    const dots = { friends: S.inbox.some(r => r.kind === 'friend'), circle: S.inbox.some(r => r.kind !== 'friend') || joined().some(o => o.fresh) };
    document.querySelectorAll('nav button').forEach(b => { b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.classList.toggle('dotted', !!dots[b.dataset.tab] && b.dataset.tab !== tab); });
  }
  const go = (t, v) => { tab = t; if (v) view = v; draw(); $('panel').scrollTop = 0; };
  const sheet = (h, c = '') => { const d = $('sheet'); document.body.append($('toast')); d.innerHTML = `<div class="in ${c}">${h}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; };
  const close = () => $('sheet').close(), shut = '<button type="button" data-do="close">Close</button>';

  /* Hatching */
  function hatch(i) {
    const e = S.nest[i]; let taps = 0; save();
    const step = () => {
      sheet(`${e.novel ? '<span class="tag">New partner bonus</span>' : ''}<button type="button" class="eggb ${taps ? 'k' : ''} ${e.novel ? 'shim' : ''}" id="tap" aria-label="Tap the egg">${Art.egg(e.g, taps)}</button><h2>${['Tap the egg', 'It moved', 'Almost'][taps]}</h2>${e.parents && !taps ? '<p class="soft">In the real game this takes 5 minutes.</p>' : ''}`, 'hatch');
      $('tap').onclick = () => { note(300 + taps * 90); if (++taps < 3) step(); else born(); }; $('tap').focus();
    };
    const born = () => {
      S.nest.splice(S.nest.indexOf(e), 1);
      const o = e.home && circle(e.home), c = add(e.g, ME, e.parents || [], e.origin || (e.first ? 'Starter' : 'Wild egg'), { home: o?.members.includes(ME) ? o.id : null, sib: e.sib });
      if (e.heirloom) { c.heirloom = e.heirloom; c.known.push(e.heirloom.slot); S.start = c.id; }
      const before = { ...S.book }; discover(c.g, 'found');
      const fresh = Object.keys(S.book).filter(k => before[k] !== 'found' && S.book[k] === 'found' && !/^size|:(Plain|None)$/.test(k)), st = e.parents ? G.story(C(e.parents[0]).g, C(e.parents[1]).g, c.g) : null;
      if (st) for (const s of st) for (const side of s.reveals) { const p = C(e.parents[side]); if (!knows(p, s.slot)) p.known.push(s.slot); }
      if (o && e.parents) say(o, 'hatch', `You hatched ${Art.a(c.g.species)}.`, c);
      let won = null, at = null; if (e.parents) for (const q of joined()) if (!won && e.parents.some(x => C(x).home === q.id)) { won = finish(q, c); at = q; }
      save(); chime();
      const bits = Array.from({ length: 16 }, (_, k) => { const a = k * .39, r = 120 + (k % 4) * 22; return `<i style="--dx:${(r * Math.cos(a)).toFixed()}px;--dy:${(r * Math.sin(a)).toFixed()}px;--c:${Art.COLOR[G.shown(c.g, 'color')[0]][k % 3]}"></i>`; }).join(''), r = G.rarity(c.g);
      const rows = st ? `<div class="genes">${st.filter(s => s.see[0] !== 'None' && (s.slot !== 'size' || s.mutation)).map(s => `<div><span class="soft">${G.SLOTS[s.slot].label}</span><b>${s.see.join(' + ')} ${s.mutation ? '<span class="tag">Mutation</span>' : s.reveals.length ? '<span class="tag h">Was hidden</span>' : ''}</b><span class="who2">${s.from.map(k => pic(C(e.parents[k]))).join('')}</span></div>`).join('')}</div>` : '';
      const quest = m => `<div class="nudge win"><p><b>Circle quest complete</b><br>${e.helped ? `${e.helped}'s egg from this pair did it.` : ''} It goes on the ${(at || circle(e.wonAt)).name} mural with ${and(m.who.map(x => x === ME ? 'you' : nm(x)))}.</p></div>`;
      sheet(`<div class="burst"><div class="pop">${Art.creature(c.g, { face: 'happy' })}</div>${bits}</div><h2>${c.g.species}</h2><b class="t${r}">${G.TIERS[r]}</b>
        ${won ? quest(won) : e.won ? quest(e.won) : ''}
        ${e.first ? `<p>Your heirloom is <b class="t${G.tierOf(e.heirloom.slot, e.heirloom.name)}">${esc(e.heirloom)}</b>. All its offspring will carry it, but it may hide.</p>` : ''}${e.both ? `<p>${e.both} got one too. They're siblings.</p>` : ''}
        ${rows}${fresh.length && !e.first ? `<p class="soft">New in your gene book: ${fresh.map(k => k.split(':')[1]).join(', ')}</p>` : ''}
        <button type="button" class="go" id="ok">${S.nest[0]?.second ? 'Hatch its companion' : 'Welcome home'}</button>`, 'hatch');
      $('ok').onclick = () => { if (S.nest[0]?.second) return hatch(0); close(); pick = [null, null]; if (won || e.won) { cur = (at || circle(e.wonAt)).id; go('circle', 'mural'); } else if (c.home) { cur = c.home; go('circle', 'home'); } else go('home'); }; $('ok').focus({ preventScroll: true });
      draw();
    };
    step();
  }

  function breedNow(a = C(pick[0]), b = C(pick[1])) {
    if (blocked(a, b)) return draw();
    const o = a.home && a.home === b.home ? circle(a.home) : null, how = mate(a, b, o), roll = () => G.breed(a.g, b.g, seed(), how), other = b.owner; let won = null, at = null;
    if (o) say(o, 'breed', `${other === ME ? 'You paired two of yours' : `You and ${nm(other)} paired ${a.g.species} and ${b.g.species}`}.`);
    // Both players get an egg, rolled separately (BRD-008).
    if (other !== ME) { const c = add(roll(), other, [a.id, b.id], 'Bred with you', { home: b.home }); for (const q of joined()) if (!won && (a.home === q.id || b.home === q.id)) { won = finish(q, c); at = q; } }
    S.nest.push({ g: roll(), parents: [a.id, b.id], novel: how.novel, home: a.home || (other !== ME && b.home) || null, origin: other === ME ? 'Bred by you' : `Bred with ${nm(other)}`, won, wonAt: at?.id, helped: won ? nm(other) : '' });
    hatch(S.nest.length - 1);
  }

  /* One creature */
  function detail(c) {
    const me = c.owner === ME, o = here(); if (!me) { discover(c.g, 'spotted'); save(); }
    const rows = G.KEYS.map(k => {
      const s = G.shown(c.g, k), hid = G.hidden(c.g, k), kn = knows(c, k), right = s.length === 2 ? 'Both show' : k === 'color' ? 'Nothing hidden' : kn ? (hid ? `Hides ${hid}` : 'Nothing hidden') : 'Hides ?';
      return `<div><span class="soft">${G.SLOTS[k].label}</span><b class="t${Math.max(...s.map(n => G.tierOf(k, n)))}">${s.join(' + ')}</b><span class="soft">${right}</span></div>`; }).join('');
    const n = kin(c.id), age = Math.floor((S.clock - c.born) / 24), near = reach(c), js = joined();
    sheet(`<div class="hero">${Art.creature(c.g)}</div><div class="mid"><h2>${c.g.species}</h2><p><b class="t${G.rarity(c.g)}">${G.TIERS[G.rarity(c.g)]}</b> <span class="soft">${c.g.genus}, generation ${c.gen}</span></p>
      <p class="soft">${me ? 'Yours' : `${nm(c.owner)}'s`}${c.home ? `, lives in ${circle(c.home).name}` : ''}. ${age > 0 ? `Hatched ${plural(age, 'day')} ago` : 'Hatched today'}. ${n ? `${plural(n, 'descendant')}.` : ''} ${wait(c) ? `Resting for ${plural(wait(c), 'hour')}.` : ''}</p>
      ${c.heirloom ? `<p><span class="tag h">Heirloom: ${c.heirloom.name}</span></p>` : ''}</div>
      <div class="row mid">${me ? btn('use:' + c.id, 'Breed', 'go') + (js.length ? btn('move:' + c.id, 'Move') : '') + (c.id === S.start ? '' : btn('give:' + c.id, 'Give')) : near ? btn('use:' + c.id, 'Breed with this one', 'go') + (c.heirloom && c.origin === 'Starter' ? '' : btn('want:' + c.id, 'Offer a trade')) : ''}${shut}</div>
      <div class="genes">${rows}</div><p class="soft">A hidden gene is revealed when an offspring shows it.</p>`);
  }
  function use(c) {
    const me = c.owner === ME; if (me) pick[pick[0] && pick[0] !== c.id && !pick[1] ? 1 : 0] = c.id; else { pick[1] = c.id; const a = pick[0] && C(pick[0]); if (!a || a.owner !== ME || a.g.genus !== c.g.genus) { const fit = mine().filter(m => m.g.genus === c.g.genus); pick[0] = (fit.find(m => !blocked(m, c)) || fit[0])?.id || null; if (!pick[0]) toast(`You need ${Art.a(c.g.genus)} of your own first. Try a trade.`); } }
    if (pick[0] === pick[1]) pick[1] = null; close(); go('pair');
  }
  function choose(i) {
    const other = C(pick[1 - i]), groups = [['Yours', mine()]];
    if (i === 1) { for (const o of joined()) groups.push([o.name, poolOf(o).filter(c => c.owner !== ME)]); S.people.forEach((p, k) => { if (together(k)) groups.push([`${p.name}, here now`, of(k).filter(c => !c.home || !circle(c.home).members.includes(ME))]); }); }
    if (i === 1) groups.push(groups.shift());
    sheet(`<h2>${i ? 'Choose a partner' : 'Choose one of yours'}</h2>` + groups.map(([n, l]) => { l = l.filter(c => !other || (c.id !== other.id && c.g.genus === other.g.genus)); return l.length ? `<h3>${n}</h3><div class="grid">${l.map(c => card(c, '', `${c.owner === ME || n.endsWith('here now') ? '' : `<small class="soft">${nm(c.owner)}</small>`}${wait(c) ? `<small class="soft">Resting ${wait(c)}h</small>` : other && G.related(c.id, other.id, parentsOf) ? '<small class="soft">Close family</small>' : ''}${c.home && circle(c.home).members.includes(ME) ? wants(circle(c.home), c).map(w => `<span class="tag q">${w.name}</span>`).join('') : ''}`)).join('')}</div>` : ''; }).join('') + shut);
    $('sheet').querySelectorAll('[data-c]').forEach(b => b.onclick = e => { e.stopPropagation(); pick[i] = b.dataset.c; close(); go('pair'); });
  }

  /* Trading, giving, moving */
  function trade(get) {
    const b = C(get), i = b.owner, ours = mine().filter(c => c.id !== S.start); let give = null;
    const step = () => {
      sheet(`<h2>Offer a trade</h2><div class="duo"><div class="slot">${pic(b)}<b>${b.g.species}</b>${tier(b.g)}<span class="soft">${nm(i)}</span></div><div class="slot">${give ? pic(C(give)) + `<b>${C(give).g.species}</b>${tier(C(give).g)}<span class="soft">Yours</span>` : '<b>Choose what to give</b>'}</div></div>
        ${ours.length ? `<div class="grid">${ours.map(c => card(c, give === c.id ? 'on' : '')).join('')}</div>` : '<p class="soft">Hatch another creature first. Your heirloom starter stays with you.</p>'}<div class="row"><button type="button" class="go" id="swap" ${give ? '' : 'disabled'}>Offer trade</button>${shut}</div>`);
      $('sheet').querySelectorAll('.grid [data-c]').forEach(x => x.onclick = e => { e.stopPropagation(); const at = $('sheet').scrollTop; give = x.dataset.c; step(); $('sheet').scrollTop = at; });
      $('swap').onclick = () => {
        const a = C(give); if (G.rarity(a.g) < G.rarity(b.g)) return toast(`${nm(i)} would like something at least ${G.TIERS[G.rarity(b.g)]}.`);
        const done = () => { const o = b.home && circle(b.home), was = a.home && circle(a.home); a.owner = i; b.owner = ME; if (!o?.members.includes(ME)) b.home = null; a.home = o?.members.includes(ME) ? o.id : was?.members.includes(i) ? was.id : null; for (const x of [o, was]) if (x) tidy(x); discover(b.g, 'found'); pick = [null, null]; if (o?.members.includes(ME)) say(o, 'trade', `You and ${nm(i)} traded ${a.g.species} and ${b.g.species}.`, a); save(); chime(); close(); draw(); toast(`${b.g.species} is yours. ${a.g.species} went to ${nm(i)}.`); };
        lastOut(a, done, b.home);
      };
    };
    step();
  }
  const tidy = o => { o.members = o.members.filter(m => m === ME || poolOf(o).some(c => c.owner === m) || P(m).blocked); if (!poolOf(o).some(c => c.owner === ME) && o.members.includes(ME)) o.members = o.members.filter(m => m !== ME); };
  // Your last creature leaving takes you with it, so always ask first (CIR-006).
  function lastOut(c, done, back) {
    const o = c.home && circle(c.home); if (!o || !o.members.includes(ME) || back === o.id || !K.leaves(poolOf(o), ME, c.id)) return done();
    sheet(`<div class="mid"><div class="two big">${pic(c, { face: 'own' })}</div><h2>Leave ${o.name}?</h2><p>${c.g.species} is your last creature there. When it goes, you leave the circle too. You can be invited back.</p></div><div class="row mid"><button type="button" class="go" id="yes">Leave circle</button><button type="button" data-do="close">Stay</button></div>`);
    $('yes').onclick = done;
  }
  function give(c) {
    const left = 168 - (S.clock - c.given), to = S.people.map((_, i) => i).filter(i => !P(i).blocked && (together(i) || sharedWith(i).length));
    sheet(`<div class="mid"><div class="two big">${pic(c, { face: 'happy' })}</div><h2>Give ${c.g.species} to</h2></div>${left > 0 ? `<p>This creature was given recently. It can be given again in ${plural(Math.ceil(left / 24), 'day')}.</p>` : to.length ? to.map(i => btn('giveto:' + c.id + ':' + i, `<b>${nm(i)}</b> <span class="soft">${together(i) ? 'Here now' : and(sharedWith(i).map(o => o.name))}</span>`, 'line')).join('') : '<p>You can give to a friend you are with, or to anyone in your circles.</p>'}<div class="row">${shut}</div>`);
  }
  function giveTo(c, i) {
    lastOut(c, () => { const was = c.home && circle(c.home), o = was?.members.includes(i) ? was : sharedWith(i)[0]; c.owner = i; c.given = S.clock; c.home = o ? o.id : null; if (was) tidy(was); if (o) { say(o, 'gift', `You gave ${nm(i)} ${Art.a(c.g.species)}.`, c); } pick = [null, null]; save(); chime(); close(); draw(); toast(`${nm(i)} loves it.`); }, sharedWith(i).some(o => o.id === c.home) ? null : undefined);
  }
  function move(c) {
    sheet(`<div class="mid"><div class="two big">${pic(c)}</div><h2>Where should ${c.g.species} live?</h2></div>${[{ id: '', name: 'Your meadow', sub: 'Only you can see it, or friends you are with' }, ...joined().map(o => ({ id: o.id, name: o.name, sub: `${plural(o.members.length, 'member')} can breed and trade with it` }))].map(o => btn(`home:${c.id}:${o.id}`, `<b>${o.name}</b> <span class="soft">${(c.home || '') === o.id ? 'Lives here now' : o.sub}</span>`, 'line', (c.home || '') === o.id)).join('')}<div class="row">${shut}</div>`);
  }
  function setHome(c, id) { lastOut(c, () => { const was = c.home && circle(c.home); c.home = id || null; if (was) tidy(was); if (id) say(circle(id), 'move', `You brought ${c.g.species} here.`, c); save(); close(); if (id) { cur = id; go('circle'); } else draw(); toast(`${c.g.species} now lives in ${id ? circle(id).name : 'your meadow'}.`); }, id); }
  const bring = (o, title, then) => { const m = mine().filter(c => c.home !== o.id); sheet(`<h2>${title}</h2>${m.length ? `<div class="grid">${m.map(c => card(c, '', homeTag(c))).join('')}</div>` : '<p>All your creatures already live here.</p>'}${shut}`); $('sheet').querySelectorAll('[data-c]').forEach(b => b.onclick = e => { e.stopPropagation(); then(C(b.dataset.c)); }); };

  /* Friends */
  function befriend(i, qr) {
    P(i).friend = true; P(i).sent = false; S.inbox = S.inbox.filter(r => !(r.kind === 'friend' && r.from === i)); of(i).forEach(c => discover(c.g, 'spotted')); chime();
    if (qr && S.firstQR) {   // the first friend made by code earns both players an egg (ONB-004)
      S.firstQR = false; const gn = any(Object.keys(Art.GENERA)), sp = any(Art.GENERA[gn]), sib = 'ff' + S.n; add(G.wild(gn, sp, seed()), i, [], 'First friends', { sib }); S.nest.push({ g: G.wild(gn, sp, seed()), sib, origin: `First friends with ${nm(i)}`, both: nm(i) }); save(); draw(); return hatch(S.nest.length - 1);
    }
    save(); draw(); toast(`You and ${nm(i)} are friends.`);
  }
  function code() {
    const n = S.here.filter(i => !P(i).friend && !P(i).blocked), r = G.rng([...S.me].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)); let q = ''; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { const f = (a, b) => x >= a && x < a + 7 && y >= b && y < b + 7, e = [[0, 0], [14, 0], [0, 14]].find(([a, b]) => f(a, b)); const on = e ? (() => { const u = x - e[0], v = y - e[1], m = Math.max(Math.abs(u - 3), Math.abs(v - 3)); return m !== 2; })() : r() < .48; if (on) q += `<rect x="${x}" y="${y}" width="1.02" height="1.02" rx=".28"/>`; }
    sheet(`<div class="mid"><h2>${S.me}</h2><svg class="qr" viewBox="-2 -2 25 25" role="img" aria-label="Your friend code"><rect x="-2" y="-2" width="25" height="25" rx="3" fill="#fff"/><g fill="#173f3d">${q}</g></svg><p>Let a friend scan this to become friends right away.${S.firstQR ? ' <b>Your first one earns you both an egg.</b>' : ''}</p></div>${n.length ? `<p class="soft">Pretend someone here scans it:</p><div class="row">${n.map(i => btn('scan:' + i, nm(i))).join('')}</div>` : '<p class="soft">Everyone here is already your friend.</p>'}<div class="row">${shut}</div>`);
  }
  function person(i, o) {
    const t = together(i), sh = sharedWith(i), cs = o ? poolOf(o).filter(c => c.owner === i) : t ? of(i) : [];
    sheet(`<h2>${nm(i)}</h2><p class="soft">${P(i).friend ? 'Friend' : 'Circle member'}${hereNow(i) ? ', here now' : ''}${sh.length ? `. In ${and(sh.map(x => x.name))}` : ''}</p>
      ${cs.length ? `<div class="grid">${cs.map(c => card(c, '', wait(c) ? `<small class="soft">Resting ${wait(c)}h</small>` : '')).join('')}</div>` : `<p>${sh.length ? 'Visit your circle to see the creatures they share.' : 'You can see each other\'s creatures when you are together, or in a circle you share.'}</p>`}
      ${!o && sh.length ? `<div class="row">${sh.map(x => btn('visit:' + x.id, `Visit ${x.name}`, 'go sm')).join('')}</div>` : ''}
      <div class="row foot">${o ? btn(`vote:${i}:${o.id}`, 'Ask the circle to remove them', 'quiet') : btn('unfriend:' + i, 'Unfriend', 'quiet')}${btn('block:' + i, 'Block', 'quiet')}${shut}</div>`);
  }
  function invite(i) {
    const can = joined().filter(o => !o.members.includes(i));
    if (can.length === 1) return invited(i, can[0]);
    sheet(`<h2>Invite ${nm(i)} to</h2>${can.map(o => btn(`inviteto:${i}:${o.id}`, `<b>${o.name}</b> <span class="soft">${plural(o.members.length, 'member')}</span>`, 'line')).join('')}<div class="row">${shut}</div>`);
  }
  function invited(i, o) {
    const g = new Set(poolOf(o).map(c => c.g.genus)), cs = of(i).filter(c => !c.home).sort((a, b) => !!b.heirloom - !!a.heirloom || g.has(b.g.genus) - g.has(a.g.genus)).slice(0, 3);
    if (!cs.length) return toast(`${nm(i)}'s creatures all live in another circle.`);
    cs.forEach(c => { c.home = o.id; }); o.members.push(i); say(o, 'join', `${nm(i)} joined and brought ${plural(cs.length, 'creature')}.`, cs[0]); if (!o.quest) newQuest(o); save(); chime(); close(); cur = o.id; go('circle', 'home'); toast(`${nm(i)} said yes.`);
  }

  /* Starting and leaving a circle */
  function newCircle(opts = [placeName(), placeName(), placeName()]) {
    sheet(`<h2>Name your circle</h2><p>Each name comes with its own place.</p>${opts.map((o, i) => `<button type="button" class="line place" data-p="${o.place}" data-i="${i}"><b>${o.name}</b></button>`).join('')}<div class="row"><button type="button" id="more">Show me others</button>${shut}</div>`);
    $('more').onclick = () => newCircle(); $('sheet').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const o = { id: 'c' + seed(), ...opts[b.dataset.i], members: [], news: [], mural: [], quest: null };
      bring(o, 'Who moves in first?', c => lastOut(c, () => { const was = c.home && circle(c.home); S.circles.push(o); o.members.push(ME); c.home = o.id; if (was) tidy(was); say(o, 'join', `You started ${o.name}.`, c); save(); chime(); close(); cur = o.id; go('circle', 'home'); toast(`${o.name} is open.`); })); });
  }
  function leave(o) {
    sheet(`<h2>Leave ${o.name}?</h2><p>Your creatures come home with you. The mural keeps your name. You can be invited back.</p><div class="row"><button type="button" class="go" id="yes">Leave circle</button><button type="button" data-do="close">Stay</button></div>`);
    $('yes').onclick = () => { poolOf(o).filter(c => c.owner === ME).forEach(c => { c.home = null; }); o.members = o.members.filter(m => m !== ME); if (!o.members.length) S.circles = S.circles.filter(x => x !== o); S.inbox = S.inbox.filter(r => r.circle !== o.id); cur = null; save(); close(); draw(); };
  }

  const DO = {
    close, code, acceptall: () => { S.inbox.filter(r => r.kind === 'friend').forEach(r => befriend(r.from)); }, newcircle: () => newCircle(), leave: () => leave(circle(cur)), hunt: () => { only = true; go('circle', 'pool'); },
    bring: () => { const o = circle(cur); bring(o, `Bring to ${o.name}`, c => setHome(c, o.id)); },
    tab: t => go(t), view: v => { if (v !== 'pool') only = false; go('circle', v); }, visit: id => { cur = id; if ($('sheet').open) close(); go('circle', 'home'); },
    friend: i => person(+i), meet: i => person(+i), member: i => person(+i, circle(cur)), invite: i => invite(+i), inviteto: (i, id) => invited(+i, circle(id)),
    add: i => { i = +i; if (hereNow(i)) befriend(i); else { P(i).sent = true; toast(`${nm(i)} will see it next time they play.`); setTimeout(() => { if (P(i).sent) befriend(i); }, 1500); draw(); } },
    scan: i => { close(); befriend(+i, true); }, unfriend: i => { P(i).friend = false; save(); close(); draw(); },
    block: i => { P(i).friend = false; P(i).blocked = true; S.inbox = S.inbox.filter(r => r.from !== +i); if (pick[1] && C(pick[1]).owner === +i) pick[1] = null; save(); close(); draw(); toast(`You won't see each other anymore.`); }, unblock: i => { P(i).blocked = false; save(); draw(); },
    vote: (i, id) => { sheet(`<h2>Remove ${nm(i)}?</h2><p>More than half of ${circle(id).name} has to agree. If they do, liveliness drops for a while, and ${nm(i)} keeps all their creatures.</p><p class="soft">If someone is bothering you, blocking works right away and is private.</p><div class="row">${btn(`voted:${i}`, 'Start a vote')}${btn('block:' + i, 'Block instead')}<button type="button" data-do="close">Cancel</button></div>`); },
    voted: i => { S.votes.push(+i); save(); close(); toast('The circle is voting. Rest to see the result.'); },
    yes: id => { const r = S.inbox.find(x => x.id === +id); if (!r) return; if (r.kind !== 'circle') S.inbox = S.inbox.filter(x => x !== r);
      if (r.kind === 'friend') befriend(r.from); else if (r.kind === 'breed') { if (!valid(r)) return draw(); breedNow(C(r.a), C(r.b)); }
      else if (r.kind === 'gift') { const c = C(r.b), o = circle(r.circle); c.owner = ME; c.given = S.clock; discover(c.g, 'found'); tidy(o); say(o, 'gift', `${nm(r.from)} gave you ${Art.a(c.g.species)}.`, c); save(); chime(); draw(); detail(c); }
      else { const o = circle(r.circle); bring(o, `Who joins ${o.name} with you?`, c => lastOut(c, () => { const was = c.home && circle(c.home); S.inbox = S.inbox.filter(x => x !== r); o.members.push(ME); c.home = o.id; if (was) tidy(was); say(o, 'join', `You joined with ${c.g.species}.`, c); save(); chime(); close(); cur = o.id; go('circle', 'home'); toast(`Welcome to ${o.name}.`); })); } },
    no: id => { S.inbox = S.inbox.filter(x => x.id !== +id); save(); draw(); },
    use: id => use(C(id)), want: id => trade(id), give: id => give(C(id)), giveto: (id, i) => giveTo(C(id), +i), move: id => move(C(id)), home: (id, to) => setHome(C(id), to),
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.do) { const [f, ...a] = d.do.split(':'); note(480, .05); DO[f](...a); }
    else if (d.egg) { note(440); begin(d.egg); draw(); }
    else if (d.tab) { note(500, .06); only = false; go(d.tab, d.tab === 'circle' ? 'home' : null); }
    else if (d.nest !== undefined) hatch(0);
    else if (d.slot) choose(+d.slot);
    else if (d.c) detail(C(d.c));
    else if (b.id === 'breed') breedNow();
    else if (b.id === 'rest') rest();
    else if (b.id === 'sound') { sound = !sound; b.setAttribute('aria-pressed', sound); chime(); }
    else if (b.id === 'again') { if (d.sure) { S = null; tab = 'home'; cur = null; pick = [null, null]; try { localStorage.removeItem(KEY); } catch {} draw(); } else { d.sure = 1; b.textContent = 'Erase everything and start over?'; } }
  });
  document.addEventListener('change', e => { if (e.target.id === 'only') { only = e.target.checked; draw(); } });
  // The two starters must hatch before anything else opens.
  const starting = () => S?.nest[0]?.first || S?.nest[0]?.second;
  $('sheet').addEventListener('cancel', e => { if (starting()) e.preventDefault(); });
  $('sheet').addEventListener('close', () => { if (S) draw(); if (starting()) hatch(0); });
  $('stars').innerHTML = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 173) % 800}" cy="${(i * 97) % 260}" r="${1 + i % 3 * .7}" fill="#fff"/>`).join('');
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
  draw(); if (starting()) hatch(0);
  window.__game = { get S() { return S; }, life, poolOf, circle, draw, rest };   // for playtests
}
