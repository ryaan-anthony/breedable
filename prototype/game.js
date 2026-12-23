// Breedable playable core loop. Everything is local and the other players are pretend.
{
  const G = Genetics, $ = id => document.getElementById(id), KEY = 'breedable-play-1';
  const NAMES = ['LivelySunfish', 'SilveryDragonfly', 'StrawFlamingo', 'TangyFern', 'ZippyComet'];
  let S = null, tab = 'home', pick = [null, null], sound = false, ac;
  const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const any = a => a[Math.floor(Math.random() * a.length)];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const C = id => S.all[id], parentsOf = id => C(id)?.parents || [];
  const mine = () => Object.values(S.all).filter(c => c.owner === 'me').sort((a, b) => b.n - a.n);
  const friend = i => S.people[i], hereNow = i => S.here.includes(i);
  const canMeet = i => S.people[i].friend && (hereNow(i) || S.people[i].circle);

  function note(f, d = .12, at = 0) {
    if (!sound) return; ac ||= new AudioContext();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = f;
    v.gain.setValueAtTime(.14, t); v.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  const chime = () => [523, 659, 784, 1047].forEach((f, i) => note(f, .35, i * .09));
  let tt; const toast = m => { const e = $('toast'); ($('sheet').open ? $('sheet') : document.body).append(e); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); };

  function add(genome, owner, parents = [], origin = 'Wild egg') {
    const id = 'k' + (++S.n);
    const gen = parents.length ? 1 + Math.max(...parents.map(p => C(p).gen)) : 0;
    S.all[id] = { id, n: S.n, g: genome, owner, parents, gen, breeds: 0, ready: 0, known: [], partners: [], origin, born: S.clock };
    return S.all[id];
  }
  const offspringOf = id => { const seen = new Set(), walk = p => Object.values(S.all).forEach(c => { if (c.parents.includes(p) && !seen.has(c.id)) { seen.add(c.id); walk(c.id); } }); walk(id); return seen.size; };
  const knows = (c, slot) => c.known.includes(slot);
  // What the player can work out: an unknown hidden gene is treated as the visible one.
  const knownGenome = c => ({ ...c.g, slots: Object.fromEntries(G.KEYS.map(k => { const s = G.shown(c.g, k); return [k, s.length === 2 || knows(c, k) ? c.g.slots[k] : [s[0], s[0]]]; })) });
  function discover(g, how) {
    for (const k of G.visibleSlots(g)) for (const n of G.shown(g, k)) { const b = k + ':' + n; if (S.book[b] !== 'found') S.book[b] = how; }
  }

  function begin(genus) {
    S = { n: 0, clock: 9, all: {}, people: [], here: [0, 1, 2], book: {}, nest: [], nextWild: 33, genus, quest: null, me: any(['SunnyOtter', 'CosmicFern', 'NimbleFox', 'MerryPebble']) };
    const H = [...G.HEIRLOOMS].sort(() => Math.random() - .5), sp = Art.GENERA[genus];
    // Two neighbours share an heirloom, so it can be brought out within two generations.
    const others = Object.keys(Art.GENERA).filter(x => x !== genus);
    NAMES.forEach((name, i) => {
      S.people.push({ name, friend: false, circle: false });
      const gn = i < 3 ? genus : others[i - 3], h = i < 2 ? H[1] : H[i];
      const f = add(G.starter(gn, Art.GENERA[gn][i % 3], seed(), h), i, [], 'Starter'); f.heirloom = h; f.known = [h.slot];
      add(G.wild(gn, any(Art.GENERA[gn]), seed()), i); add(G.wild(any(Object.keys(Art.GENERA)), 'x', seed()), i);
    });
    Object.values(S.all).forEach(c => { if (c.g.species === 'x') c.g.species = any(Art.GENERA[c.g.genus]); });
    S.nest = [{ g: G.starter(genus, any(sp), seed(), H[0]), heirloom: H[0], first: true }, { g: G.wild(genus, any(sp), seed()), second: true }];
    S.questGene = H[1];
    hatch(0);
  }

  const card = (c, x = '') => `<button type="button" class="c ${x}" data-c="${c.id}">${Art.creature(c.g, { still: 1 })}${c.g.species}<small class="t${G.rarity(c.g)}">${G.TIERS[G.rarity(c.g)]}</small></button>`;
  const wait = c => Math.max(0, c.ready - S.clock);

  /* Scene */
  function scene() {
    const h = S ? S.clock % 24 : 9, t = h < 6 || h >= 21 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : 'dusk';
    $('scene').dataset.t = t;
    if (!S) return;
    $('time').textContent = `Day ${Math.floor(S.clock / 24) + 1}, ${((h + 11) % 12) + 1} ${h < 12 ? 'am' : 'pm'}`;
    const list = mine().slice(0, 7), spots = [[50, 7, 150], [22, 14, 122], [74, 15, 118], [36, 27, 92], [64, 26, 94], [10, 30, 78], [90, 29, 78]];
    $('herd').innerHTML = (S.nest.length ? `<button type="button" class="n" data-nest style="--x:${list.length ? 86 : 50}%;--y:${list.length ? 3 : 14}%;z-index:45" data-l="${S.nest.length > 1 ? S.nest.length + ' eggs' : 'An egg'}" aria-label="Open egg">${Art.egg(S.nest[0].g)}</button>` : '')
      + list.map((c, i) => { const [x, y, w] = spots[i]; return `<button type="button" data-c="${c.id}" aria-label="${c.g.species}" style="--x:${x}%;--y:${y}%;--w:clamp(${w * .86}px,${w / 4.2}vw,${w * 1.35}px);z-index:${40 - y}">${Art.creature(c.g)}</button>`; }).join('');
  }

  /* Tabs */
  const V = {
    home() {
      const m = mine(), left = S.nextWild - S.clock;
      return `<h2>Your meadow</h2>${S.nest.length ? '' : `<p class="soft">${left > 0 ? `A wild egg turns up in ${left} hours. Up to three will wait for you.` : ''}</p>`}
        <div class="grid">${m.map(c => card(c)).join('')}</div>`;
    },
    pair() {
      const [a, b] = pick.map(id => id && C(id));
      const slot = (c, i) => `<button type="button" class="slot" data-slot="${i}">${c ? Art.creature(c.g, { still: 1 }) + `<b>${c.g.species}</b><span class="soft">${c.owner === 'me' ? 'Yours' : S.people[c.owner].name}</span>` : `<b>${i ? 'Choose a partner' : 'Choose one of yours'}</b>`}</button>`;
      let more = '<p class="soft">Rare looks hide easily. Two parents who both carry one can bring it out.</p>';
      if (a && b) {
        const why = blocked(a, b);
        if (why) more = `<p><b>${why}</b></p>`;
        else {
          const x = knownGenome(a), y = knownGenome(b), r = [11, 12, 13].map(i => G.breed(x, y, a.n * 1000 + b.n * 10 + i, { preview: true }));
          more = `<div class="row"><button type="button" class="go" id="breed">Breed</button>${b.owner === 'me' ? '' : `<span>You each get an egg.</span>`}${a.partners.includes(b.id) ? '' : '<span class="tag">New partner: more mutations</span>'}</div>
            <h3>Could look like</h3><div class="maybe">${r.map(g => Art.creature(g, { still: 1 })).join('')}</div>
            <p class="soft">Hidden genes you haven't found yet can still surprise you.</p>`;
        }
      }
      return `<h2>Breed</h2><div class="duo">${slot(a, 0)}${slot(b, 1)}</div>${more}`;
    },
    people() {
      const fr = S.people.filter(p => p.friend).length, circle = S.people.some(p => p.circle);
      const row = (p, i) => {
        const all = Object.values(S.all).filter(c => c.owner === i), cs = [...all.filter(c => c.heirloom), ...all.filter(c => !c.heirloom).reverse()].slice(0, 6), ok = canMeet(i), h = Object.values(S.all).find(c => c.heirloom && c.owner === i);
        return `<div class="person"><div class="row"><h3>${p.name}</h3><span class="soft">${p.circle ? 'In your circle' : p.friend ? 'Friend' : ''}${hereNow(i) ? (p.friend ? ', here now' : 'Here now') : (p.friend ? ', away' : 'Away')}</span></div>
          <div class="trio">${cs.map(c => `<button type="button" data-c="${c.id}">${Art.creature(c.g, { still: 1 })}${c.g.species}</button>`).join('')}</div>
          ${h ? `<p>Heirloom: <b class="t${G.tierOf(h.heirloom.slot, h.heirloom.name)}">${h.heirloom.name} ${G.SLOTS[h.heirloom.slot].label.toLowerCase()}</b></p>` : ''}
          <div class="row">${p.friend ? (ok ? `<button type="button" data-with="${i}">Breed together</button><button type="button" data-trade="${i}">Trade</button>` : '<span class="soft">Meet again, or share a circle, to breed and trade.</span>') + (circle && !p.circle ? `<button type="button" data-invite="${i}">Invite to circle</button>` : '') : `<button type="button" class="go" data-friend="${i}">Make friends</button>`}</div></div>`;
      };
      const order = S.people.map((p, i) => i).filter(i => S.people[i].friend || hereNow(i));
      return `<h2>People</h2><p class="soft">Pretend players. In the real game these are people in the same room.</p>${quest()}
        ${!circle && fr >= 2 ? '<button type="button" class="go" id="circle">Start a circle</button><p class="soft">A circle can breed and trade from anywhere, and take on a quest.</p>' : ''}
        ${order.map(i => row(S.people[i], i)).join('')}`;
    },
    book() {
      const total = G.KEYS.filter(k => k !== 'size').reduce((n, k) => n + G.SLOTS[k].alleles.length, 0), got = Object.entries(S.book).filter(([k, v]) => v === 'found' && !k.startsWith('size')).length;
      const base = G.wild(S.genus, Art.GENERA[S.genus][0], 1); for (const k of G.KEYS) base.slots[k] = Array(2).fill(G.SLOTS[k].alleles[0][0]);
      return `<h2>Gene book</h2><p class="soft">${got} of ${total} found. Grey ones you've spotted on someone else's creature.</p>` + G.KEYS.filter(k => k !== 'size').map(k => `<h3>${G.SLOTS[k].label}</h3><div class="book">${G.SLOTS[k].alleles.map(([n, t]) => {
        const st = S.book[k + ':' + n], g = { ...base, slots: { ...base.slots, [k]: [n, n] } }; if (k === 'ink') g.slots.pattern = ['Spots', 'Spots'];
        return `<div class="gene ${st === 'found' ? '' : st ? 'sp' : 'no'}">${Art.creature(g, { still: 1, noShadow: 1 })}${st ? n : 'Unknown'}<br><b class="t${t}">${G.TIERS[t]}</b></div>`; }).join('')}</div>`).join('')
        + '<div class="row"><button type="button" id="again">Start over</button></div>';
    },
  };

  function quest() {
    const q = S.quest; if (!q) return '';
    const label = `${q.gene.name} ${G.SLOTS[q.gene.slot].label.toLowerCase()}`;
    const g = { ...G.wild(S.genus, C(q.start).g.species, 1) }; for (const k of G.KEYS) g.slots[k] = Array(2).fill(G.SLOTS[k].alleles[0][0]);
    g.slots.color = [q.color, q.color]; g.slots[q.gene.slot] = [q.gene.name, q.gene.name]; if (q.gene.slot === 'pattern') g.slots.ink = ['Cream', 'Cream'];
    return `<div class="quest ${q.done ? 'done' : ''}">${Art.creature(g, { still: 1, noShadow: 1 })}<div><h3>${q.done ? 'Circle quest complete' : 'Circle quest'}</h3><p>${q.done ? `${C(q.done).g.species} joins your circle's mural, with everyone who helped.` : `Breed a creature with your ${q.color} color and ${NAMES[0]}'s ${label}. ${NAMES[1]}'s family carries it too.`}</p></div></div>`;
  }

  function blocked(a, b) {
    if (a.id === b.id) return 'Choose two different creatures.';
    if (a.g.genus !== b.g.genus) return `${a.g.genus} and ${b.g.genus} can't breed. Choose two of the same genus.`;
    if (G.related(a.id, b.id, parentsOf)) return 'These two are close family. Choose someone less related.';
    if (b.owner !== 'me' && !canMeet(b.owner)) return `${S.people[b.owner].name} is away. Share a circle to breed from anywhere.`;
    for (const c of [a, b]) if (wait(c)) return `${c.g.species} is resting for ${wait(c)} more hours.`;
    return '';
  }

  // Anyone's hatchling can finish the quest (CIR-032).
  function finishes(c) {
    const q = S.quest; if (!q || q.done || !c.parents.length) return false;
    if (!G.shown(c.g, 'color').includes(q.color) || G.shown(c.g, q.gene.slot)[0] !== q.gene.name) return false;
    q.done = c.id; return true;
  }

  function draw() {
    document.body.classList.toggle('intro', !S); scene();
    if (!S) { $('panel').innerHTML = `<h2>Choose your first egg</h2><p>It carries an heirloom: a rare gene you'll be known for.</p><div class="eggs">${Object.keys(Art.GENERA).map((n, i) => { const g = G.wild(n, Art.GENERA[n][0], i + 1); g.slots.color = [['Clay', 'Honey'], ['Sky', 'Frost'], ['Fern', 'Plum']][i]; return `<button type="button" data-egg="${n}">${Art.egg(g)}${n}</button>`; }).join('')}</div><p class="soft">${['Pebblin hop.', 'Cloudrel float.', 'Fernwick hide in ferns.'].join(' ')}</p>`; return; }
    $('panel').innerHTML = V[tab]();
    document.querySelectorAll('nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  }
  const go = t => { tab = t; draw(); $('panel').scrollTop = 0; };
  const sheet = (h, c = '') => { const d = $('sheet'); document.body.append($('toast')); d.innerHTML = `<div class="in ${c}">${h}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; };
  const close = () => $('sheet').close();

  /* Hatching */
  function hatch(i) {
    const e = S.nest[i]; let taps = 0; save();
    const show = () => {
      sheet(`${e.novel ? '<span class="tag">New partner bonus</span>' : ''}<button type="button" class="eggb ${taps ? 'k' : ''} ${e.novel ? 'shim' : ''}" id="tap" aria-label="Tap the egg">${Art.egg(e.g, taps)}</button><h2>${['Tap the egg', 'It moved', 'Almost'][taps]}</h2>${e.parents && !taps ? '<p class="soft">In the real game this takes 5 minutes.</p>' : ''}`, 'hatch');
      $('tap').onclick = () => { note(300 + taps * 90); if (++taps < 3) show(); else born(); }; $('tap').focus();
    };
    const born = () => {
      S.nest.splice(S.nest.indexOf(e), 1);
      const c = add(e.g, 'me', e.parents || [], e.origin || (e.first ? 'Starter' : 'Wild egg'));
      if (e.heirloom) { c.heirloom = e.heirloom; c.known.push(e.heirloom.slot); S.start = c.id; }
      const before = { ...S.book }; discover(c.g, 'found');
      const fresh = Object.keys(S.book).filter(k => before[k] !== 'found' && S.book[k] === 'found');
      const st = e.parents ? G.story(C(e.parents[0]).g, C(e.parents[1]).g, c.g) : null;
      if (st) for (const s of st) for (const side of s.reveals) { const p = C(e.parents[side]); if (!knows(p, s.slot)) p.known.push(s.slot); }
      const won = finishes(c);
      save(); chime();
      const bits = Array.from({ length: 16 }, (_, k) => { const a = k * .39, r = 110 + (k % 4) * 22; return `<i style="--dx:${(r * Math.cos(a)).toFixed()}px;--dy:${(r * Math.sin(a)).toFixed()}px;--c:${Art.COLOR[G.shown(c.g, 'color')[0]][k % 3]}"></i>`; }).join('');
      const r = G.rarity(c.g);
      const rows = st ? `<div class="genes" style="width:100%;text-align:left">${st.filter(s => s.see[0] !== 'None' && (s.slot !== 'size' || s.mutation)).map(s => `<div><span class="soft">${G.SLOTS[s.slot].label}</span><b>${s.see.join(' + ')} ${s.mutation ? '<span class="tag">Mutation</span>' : s.reveals.length ? '<span class="tag h">Was hidden</span>' : ''}</b><span class="who">${s.from.map(k => Art.creature(C(e.parents[k]).g, { still: 1, noShadow: 1 })).join('')}</span></div>`).join('')}</div>` : '';
      sheet(`<div class="burst"><div class="pop">${Art.creature(c.g)}</div>${bits}</div><h2>${c.g.species}</h2><b class="t${r}">${G.TIERS[r]}</b>
        ${won ? '<p><span class="tag">Circle quest complete</span></p>' : ''}
        ${e.helped ? `<p><span class="tag">Circle quest complete</span> ${e.helped}'s hatchling did it.</p>` : ''}
        ${e.first ? `<p>Your heirloom is <b class="t${G.tierOf(e.heirloom.slot, e.heirloom.name)}">${e.heirloom.name} ${G.SLOTS[e.heirloom.slot].label.toLowerCase()}</b>. All its offspring will carry it, but it may hide.</p>` : ''}
        ${rows}${fresh.length && !e.first ? `<p class="soft">New in your gene book: ${fresh.map(k => k.split(':')[1]).join(', ')}</p>` : ''}
        <button type="button" class="go" id="ok">${S.nest[0]?.second ? 'Hatch its companion' : 'Welcome home'}</button>`, 'hatch');
      $('ok').onclick = () => { if (S.nest[0]?.second) return hatch(0); close(); pick = [null, null]; go(won || e.helped ? 'people' : 'home'); }; $('ok').focus();
      draw();
    };
    show();
  }

  function detail(c) {
    const me = c.owner === 'me';
    if (!me) { discover(c.g, 'spotted'); save(); }
    const rows = G.KEYS.map(k => {
      const s = G.shown(c.g, k), hid = G.hidden(c.g, k), kn = knows(c, k);
      const right = s.length === 2 ? 'Both show' : k === 'color' ? 'Nothing hidden' : kn ? (hid ? `Hides ${hid}` : 'Nothing hidden') : 'Hides ?';
      return `<div><span class="soft">${G.SLOTS[k].label}</span><b class="t${Math.max(...s.map(n => G.tierOf(k, n)))}">${s.join(' + ')}</b><span class="soft">${right}</span></div>`; }).join('');
    const n = offspringOf(c.id), age = Math.floor((S.clock - c.born) / 24);
    sheet(`<div class="hero">${Art.creature(c.g)}</div><div style="text-align:center"><h2>${c.g.species}</h2><p><b class="t${G.rarity(c.g)}">${G.TIERS[G.rarity(c.g)]}</b> <span class="soft">${c.g.genus}, generation ${c.gen}</span></p>
      <p class="soft">${age ? `Hatched ${age} day${age > 1 ? 's' : ''} ago` : 'Hatched today'}. ${n ? `${n} descendant${n > 1 ? 's' : ''}.` : ''} ${wait(c) ? `Resting for ${wait(c)} hours.` : ''}</p>
      ${c.heirloom ? `<p><span class="tag h">Heirloom: ${c.heirloom.name}</span></p>` : ''}</div>
      <div class="genes">${rows}</div><p class="soft">A hidden gene is revealed when an offspring shows it.</p>
      <div class="row">${me ? `<button type="button" class="go" id="use">Breed</button>` : canMeet(c.owner) ? '<button type="button" class="go" id="use">Breed with this one</button>' : ''}<button type="button" id="x">Close</button></div>`);
    $('x').onclick = close;
    if ($('use')) $('use').onclick = () => { if (me) pick[pick[0] && pick[0] !== c.id && !pick[1] ? 1 : 0] = c.id; else pick[1] = c.id; if (pick[0] === pick[1]) pick[1] = null; close(); go('pair'); };
  }

  function choose(i) {
    const other = C(pick[1 - i]), groups = [['Yours', mine()]];
    if (i === 1) S.people.forEach((p, k) => { if (canMeet(k)) groups.push([p.name, Object.values(S.all).filter(c => c.owner === k)]); });
    sheet(`<h2>${i ? 'Choose a partner' : 'Choose one of yours'}</h2>` + groups.map(([n, l]) => { l = l.filter(c => !other || (c.id !== other.id && c.g.genus === other.g.genus)); return l.length ? `<h3>${n}</h3><div class="grid">${l.map(c => { const w = wait(c), rel = other && G.related(c.id, other.id, parentsOf); return card(c).replace('</small>', `${w ? `, resting ${w}h` : rel ? ', close family' : ''}</small>`); }).join('')}</div>` : ''; }).join('') + (i === 1 && groups.length === 1 ? '<p class="soft">Make friends to breed with their creatures.</p>' : '') + '<button type="button" id="x">Close</button>');
    $('x').onclick = close;
    $('sheet').querySelectorAll('[data-c]').forEach(b => b.onclick = e => { e.stopPropagation(); pick[i] = b.dataset.c; close(); go('pair'); });
  }

  function breedNow() {
    const [a, b] = pick.map(C), novel = !a.partners.includes(b.id);
    if (blocked(a, b)) return draw();
    for (const [x, y] of [[a, b], [b, a]]) { x.breeds++; x.ready = S.clock + G.cooldown(x.breeds); if (novel) x.partners.push(y.id); }
    let helped = '';
    const mk = () => G.breed(a.g, b.g, seed(), { novel }), org = b.owner === 'me' ? 'Bred by you' : `Bred with ${S.people[b.owner].name}`;
    // Both players get an egg, rolled separately (BRD-008).
    if (b.owner !== 'me') { const c = add(mk(), b.owner, [a.id, b.id], 'Bred with you'); if (finishes(c)) helped = S.people[b.owner].name; }
    S.nest.push({ g: mk(), parents: [a.id, b.id], novel, origin: org, helped });
    hatch(S.nest.length - 1);
  }

  function trade(i) {
    let give = null, get = null; const p = S.people[i];
    const theirs = Object.values(S.all).filter(c => c.owner === i && !(c.heirloom && c.origin === 'Starter')), ours = mine().filter(c => c.id !== S.start);
    const show = () => {
      sheet(`<h2>Trade with ${p.name}</h2><h3>You get</h3><div class="grid">${theirs.map(c => card(c, get === c.id ? 'on' : '')).join('')}</div><h3>You give</h3>${ours.length ? `<div class="grid">${ours.map(c => card(c, give === c.id ? 'on' : '')).join('')}</div>` : '<p class="soft">Hatch another creature first. Your heirloom starter stays with you.</p>'}
        <div class="row"><button type="button" class="go" id="swap" ${give && get ? '' : 'disabled'}>Offer trade</button><button type="button" id="x">Close</button></div>`);
      $('x').onclick = close;
      $('sheet').querySelectorAll('[data-c]').forEach((b, k) => b.onclick = e => { e.stopPropagation(); const at = $('sheet').scrollTop; if (k < theirs.length) get = b.dataset.c; else give = b.dataset.c; show(); $('sheet').scrollTop = at; });
      $('swap').onclick = () => {
        const a = C(give), b = C(get);
        if (G.rarity(a.g) < G.rarity(b.g)) { toast(`${p.name} would like something at least ${G.TIERS[G.rarity(b.g)]}.`); return; }
        a.owner = i; b.owner = 'me'; discover(b.g, 'found'); pick = [null, null]; save(); chime(); close(); go('home'); toast(`${b.g.species} is yours. ${a.g.species} went to ${p.name}.`);
      };
    };
    show();
  }

  function rest() {
    S.clock += 4; while (S.clock >= S.nextWild) { if (S.nest.filter(e => !e.parents).length < 3) { const n = any(Object.keys(Art.GENERA)); S.nest.push({ g: G.wild(n, any(Art.GENERA[n]), seed()) }); toast('A wild egg turned up.'); } S.nextWild += 24; }
    const k = Math.floor(S.clock / 4); S.here = [k % 5, (k + 1) % 5, (k + 3) % 5];
    save(); draw();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.egg) { note(440); begin(d.egg); draw(); }
    else if (d.tab) { note(500, .06); go(d.tab); }
    else if (d.nest !== undefined) hatch(0);
    else if (d.slot) choose(+d.slot);
    else if (d.friend) { S.people[d.friend].friend = true; Object.values(S.all).filter(c => c.owner === +d.friend).forEach(c => discover(c.g, 'spotted')); save(); chime(); draw(); toast(`You and ${S.people[d.friend].name} are friends.`); }
    else if (d.invite) { S.people[d.invite].circle = true; save(); draw(); }
    else if (d.with) { pick[1] = null; if (pick[0] && C(pick[0]).owner !== 'me') pick[0] = null; const kinds = Object.values(S.all).filter(c => c.owner === +d.with).map(c => c.g.genus), fits = mine().filter(c => kinds.includes(c.g.genus)); if (!fits.length) return toast(`You have no creature that can breed with ${S.people[d.with].name}'s yet. Try a trade.`); if (!pick[0] || !kinds.includes(C(pick[0]).g.genus)) pick[0] = (fits.find(c => !wait(c)) || fits[0]).id; go('pair'); choose(1); }
    else if (d.trade) trade(+d.trade);
    else if (d.c) detail(C(d.c));
    else if (b.id === 'breed') breedNow();
    else if (b.id === 'rest') rest();
    else if (b.id === 'circle') { S.people.forEach(p => { p.circle = p.friend; }); S.quest = { gene: S.questGene, color: G.shown(C(S.start).g, 'color')[0], start: S.start }; save(); chime(); draw(); $('panel').scrollTop = 0; }
    else if (b.id === 'sound') { sound = !sound; b.textContent = sound ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', sound); chime(); }
    else if (b.id === 'again') { if (b.dataset.sure) { S = null; tab = 'home'; pick = [null, null]; try { localStorage.removeItem(KEY); } catch {} draw(); } else { b.dataset.sure = 1; b.textContent = 'Erase everything and start over?'; } }
  });
  // The two starters must hatch before anything else opens.
  const starting = () => S?.nest[0]?.first || S?.nest[0]?.second;
  $('sheet').addEventListener('cancel', e => { if (starting()) e.preventDefault(); });
  $('sheet').addEventListener('close', () => { if (S) draw(); if (starting()) hatch(0); });
  $('stars').innerHTML = Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 173) % 800}" cy="${(i * 97) % 260}" r="${1 + i % 3 * .7}" fill="#fff"/>`).join('');
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch {}
  draw(); if (starting()) hatch(0);
  window.__game = { get S() { return S; } };   // for playtests
}
