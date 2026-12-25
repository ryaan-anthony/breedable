// Egg Relay: draw a route through your circle. Everyone the egg visits adds a gene, and everyone gets a sibling.
Kit.games = { ...Kit.games, relay: K => {
  const { G, x, rand, any, clamp, dist, TAU, mix } = K, HUE = ['#ff8fb8', '#ffc24d', '#6fcdf5', '#b394ff', '#68dba4', '#ff9d73', '#f48fe0', '#9bdc5a'];
  let offers = new Map(), ring = [], out = [], mine = [], start = null, path = [], draw = null, egg = null, want = null, level = 0, wall = [], busy = false, ask = null, next = 24, share = null, R = 130, V = 130, Z = 74, C = { x: 0, y: 0 };
  const stops = () => Math.min(5, 3 + Math.floor(level / 3)), all = () => [...ring, ...out];
  const folk = o => K.person({ team: K.kinds.map(k => K.wild(k)), a: 0, x: K.W / 2, y: -100, runs: 0, ...o });
  // The look someone would add to this egg. A wish is built from what people here can add, so there is always a way.
  const gift = (p, genus = start?.g.genus) => { const l = p.team.filter(c => c.g.genus === genus).flatMap(c => K.looks(c).map(w => ({ ...w, c }))); const o = offers.get(p); return (o && l.find(w => K.same(w, o))) || l.sort((a, b) => G.tierOf(b.slot, b.name) - G.tierOf(a.slot, a.name))[0]; };
  const plan = () => { const s = {}; if (start) for (const w of K.looks(start)) s[w.slot] = w; for (const p of path) { const w = gift(p); if (w) s[w.slot] = w; } return s; }, got = () => { const s = plan(); return want.looks.map(w => !!s[w.slot] && K.same(s[w.slot], w)); };
  function seat() { R = Math.min(K.W * .37, 330); V = clamp((K.H - 480) * .5, 105, 250); Z = clamp(Math.min(R * .56, V * .5), 62, 104); C = { x: K.W / 2, y: 150 + V + Z * .3 }; ring.forEach((p, i) => { const a = -TAU / 4 + (i + .5 - ring.length / 2) * (TAU * .74 / ring.length); p.hx = C.x + Math.cos(a) * R; p.hy = C.y + Math.sin(a) * V + Z * .35; }); const wide = K.W > 760; out.forEach((p, i) => { p.hx = wide ? C.x + (i % 2 ? 1 : -1) * (R + 170) : i % 2 ? K.W - Z * .55 : Z * .55; p.hy = wide ? C.y + 40 : C.y + V + Z * 1.15; }); }
  function visitors() { while (out.length < 2) { const p = folk({ x: out.length % 2 ? K.W + 90 : -90, y: C.y + V }); out.push(p); } seat(); }

  function dream() {
    level++; offers = new Map(); const genus = any(K.kinds), n = Math.min(4, 2 + Math.floor(level / 2)), looks = []; const start0 = mine.filter(c => c.g.genus === genus).flatMap(K.looks);
    const from = level < 2 ? mix(ring) : [...mix(out).slice(0, 1), ...mix(ring)];                       // later wishes need someone new
    for (const p of from) { if (looks.length >= Math.min(n, stops())) break; const l = mix(p.team.filter(c => c.g.genus === genus).flatMap(K.looks)).find(w => !looks.some(q => q.slot === w.slot) && !start0.some(q => K.same(q, w))); if (l) { looks.push({ slot: l.slot, name: l.name }); offers.set(p, l); } }
    if (!looks.length) { level--; return ring[0].team.push(K.wild(genus, any(K.LOOKS.filter(w => w.slot === 'pattern')))), dream(); }
    want = { genus, looks, pic: K.make({ ...K.demo(looks, genus).g }) }; if (!mine.some(c => c.g.genus === genus)) mine.push(K.wild(genus)); start = mine.find(c => c.g.genus === genus); path = []; say(); ui();
  }
  const say = () => K.goal(ask ? `${ask.p.name}'s egg stopped by. Add someone` : share ? 'Everyone got a sibling' : path.length ? `${path.length} of ${stops()} stops` : 'Draw a route from your egg through your circle');

  function ui() {
    const b = (a, t, c = '', d = '') => `<button type="button" data-a="${a}" class="${c}" ${d}>${t}</button>`, th = (c, a, on, dis) => `<button type="button" class="th" data-a="${a}:${c.id}" aria-pressed="${on}" ${dis ? 'disabled' : ''}>${Art.creature(c.g, { still: 1 })}</button>`;
    if (busy && !share && !ask) return K.clear();
    if (share) return K.html(`<div class="deal share"><p>Swap yours for someone else's?</p><div class="kin">${share.kin.map((k, i) => `<button type="button" class="th" data-a="kin:${i}" ${i ? '' : 'aria-pressed="true"'}>${Art.creature(k.c.g, { still: 1 })}<span>${i ? K.short(k.p.name) : 'Yours'}</span></button>`).join('')}</div><div>${b('keep', 'Keep mine', 'go')}</div></div>`);
    if (ask) return K.html(`<div class="tray"><b>Tap one to add its genes</b><div class="strip">${ask.can.map(c => th(c, 'help', false)).join('')}</div></div>`);
    K.html(`<div class="tray"><b>${want ? `Start with ${Art.a(want.genus)}` : ''}</b><div class="strip">${[...mine].sort((a, c) => (c.g.genus === want?.genus) - (a.g.genus === want?.genus)).map(c => th(c, 'start', c === start, c.g.genus !== want?.genus)).join('')}</div></div>`);
  }
  function love(p, k = 1) { K.puff(p.x, p.y - Z, 'heart', 5); if (p.friend) return; p.hearts = Math.min(3, p.hearts + k); if (p.hearts >= 3) { p.friend = true; K.toast(`You and ${p.name} are friends`); K.sfx.win(); } }
  const home = () => ({ x: C.x, y: C.y + V + Z * .3 });

  async function run() {
    busy = true; draw = null; const route = path, s = home(); egg = { x: s.x, y: s.y, z: 74, g: JSON.parse(JSON.stringify(start.g)), looks: [] }; K.clear(); K.goal('Off it goes'); K.sfx.whoosh();
    for (const p of route) { await K.to(egg, { x: p.x, y: p.y - Z * .55 }, 460, 'inout', 70); const w = gift(p, egg.g.genus); K.sfx.beat(egg.looks.length); p.team.forEach(K.cheer); if (w) { egg.g.slots[w.slot] = [w.name, w.name]; egg.looks = egg.looks.filter(q => q.slot !== w.slot).concat(w); p.said = { w, t: 1.4 }; K.puff(p.x, p.y - Z, 'star', 6); } await K.wait(320); }
    await K.to(egg, { x: C.x, y: C.y, z: 110 }, 520, 'inout', 60); const made = want.looks.every(w => K.has(egg.g, w)), g = egg.g; all().forEach(p => p.team.forEach(c => K.jump(c)));
    // Siblings share the looks and differ in the rest.
    const egg_ = egg.looks, twin = p => { const own_ = p.team.find(c => c.g.genus === g.genus)?.g, q = own_ && Math.random() < .7 ? own_ : K.wild(g.genus).g, t = JSON.parse(JSON.stringify(g)); for (const k of ['size', 'eyes', 'ink']) t.slots[k] = q.slots[k]; if (!want.looks.some(w => w.slot === 'color') ) t.slots.color = [q.slots.color[0], q.slots.color[0]]; if (!want.looks.some(w => w.slot === 'tail') && !egg_.some(w => w.slot === 'tail')) t.slots.tail = [q.slots.tail[0], q.slots.tail[0]]; return K.make(t); }, own = K.make(g);
    await K.hatch(g, made ? 'You did it together' : 'Something new', ['You', ...route.map(p => K.short(p.name))]); egg = null; K.burst(C.x, C.y, made ? 60 : 24);
    const kin = [{ c: own }, ...route.map(p => ({ p, c: twin(p) }))];
    for (const p of route) { p.runs++; love(p, 1 + (made ? 1 : 0)); if (out.includes(p) && (p.runs > 1 || made)) { out.splice(out.indexOf(p), 1); ring.length < 8 && ring.splice(Math.floor(ring.length / 2), 0, p); K.after(500, () => K.toast(`${p.name} joined your circle`)); } }
    if (made) wall.unshift({ c: own, n: route.length + 1 }); share = { kin, made }; visitors(); say(); ui();
  }
  function settle() { const { kin, made } = share; mine.unshift(kin[0].c); kin.slice(1).forEach(k => { const t = k.p.team; t.unshift(k.c); while (t.length > 5) { const i = t.findLastIndex(c => t.filter(q => q.g.genus === c.g.genus).length > 1); t.splice(i < 0 ? t.length - 1 : i, 1); } }); while (mine.length > 9) { const i = mine.findLastIndex(c => mine.filter(q => q.g.genus === c.g.genus).length > 1); mine.splice(i, 1); } share = null; busy = false; path = []; made || !want.looks.every(w => K.has(start, w) || all().some(p => { const g = gift(p); return g && K.same(g, w); })) ? dream() : (say(), ui()); next = rand(9, 14); }
  // Someone else's egg comes around, and it's your turn to add.
  async function visit() { const p = any(ring), genus = any(K.kinds), can = mine.filter(c => c.g.genus === genus); if (!can.length || busy) return; busy = true; path = []; const c = p.team.find(c => c.g.genus === genus) || K.wild(genus); egg = { x: p.x, y: p.y - 40, z: 70, g: JSON.parse(JSON.stringify(c.g)), looks: K.looks(c).slice(0, 2) }; K.sfx.wave(); p.team.forEach(K.cheer); const s = home(); await K.to(egg, { x: s.x, y: s.y }, 700, 'inout', 80); ask = { p, can }; say(); ui(); }

  const on = {
    start(id) { start = mine.find(c => c.id == id); path = []; K.cheer(start); say(); ui(); },
    async help(id) { const c = mine.find(c => c.id == id), p = ask.p; ask = null; K.clear(); const w = K.looks(c)[0]; if (w) egg.g.slots[w.slot] = [w.name, w.name]; K.sfx.yes(); K.puff(egg.x, egg.y, 'star', 8); K.goal(`${p.name} says thanks`); const via = any(ring.filter(q => q !== p)); await K.to(egg, { x: via.x, y: via.y - 40 }, 480, 'inout', 60); via.team.forEach(K.cheer); await K.to(egg, { x: C.x, y: C.y, z: 100 }, 480, 'inout', 60); const g = egg.g; await K.hatch(g, `${p.name}'s egg`, ['You', K.short(p.name), K.short(via.name)]); egg = null; share = { kin: [{ c: K.make(g) }, { p, c: K.make({ ...g, slots: { ...g.slots, eyes: K.wild(g.genus).g.slots.eyes } }) }], made: false }; love(p, 1); love(via, 1); settle(); K.toast(`You kept ${Art.a(g.species)} too`); },
    kin(i) { i = +i; if (!i) return on.keep(); const a = share.kin[0], b = share.kin[i]; [a.c, b.c] = [b.c, a.c]; K.sfx.yes(); K.toast(`${b.p.name} says yes`); love(b.p); settle(); }, keep: settle,
  };
  const over = p => all().find(q => Math.hypot(p.x - q.x, p.y - (q.y - Z * .45)) < Z * .62);
  return {
    on, size: seat, begin() { ring = [0, 1, 2, 3].map(() => folk()); mine = [...K.kinds.map(k => K.wild(k)), K.wild()]; seat(); visitors(); ring.forEach((p, i) => { p.x = C.x; p.y = C.y; }); dream(); },
    down(p) { if (busy || !want) return; const s = home(); if (Math.hypot(p.x - s.x, p.y - s.y) < 74) { path = []; draw = { x: p.x, y: p.y }; K.sfx.pop(); } else { const q = over(p); if (q) { q.team.forEach(c => K.jump(c, 20)); K.sfx.hop(); K.toast('Start your route from the egg'); } } },
    move(p) { if (!draw) return; draw.x = p.x; draw.y = p.y; const q = over(p); if (!q) return; const i = path.indexOf(q); if (i >= 0) { if (i === path.length - 2) { path.pop(); K.sfx.pop(); say(); } return; } if (path.length < stops()) { path.push(q); q.team.forEach(c => K.jump(c, 22)); K.sfx.beat(path.length); say(); } },
    up() { if (!draw) return; draw = null; path.length ? run() : say(); },
    step(dt) { for (const p of all()) { p.x += (p.hx - p.x) * Math.min(1, dt * 5); p.y += (p.hy - p.y) * Math.min(1, dt * 5); p.team.forEach(c => K.live(c, dt)); if (p.said && (p.said.t -= dt) < 0) p.said = null; } mine.forEach(c => K.live(c, dt)); if (!busy && !draw) { next -= dt; if (next < 0) { next = rand(26, 38); visit(); } } },
    paint() {
      const q = x.createLinearGradient(0, 0, 0, K.H); q.addColorStop(0, '#8fd0ff'); q.addColorStop(.55, '#cfe4ff'); q.addColorStop(1, '#ffe3ef'); x.fillStyle = q; x.fillRect(0, 0, K.W, K.H); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 7; i++) { const px = (i * 211 + K.t * 7) % (K.W + 260) - 130, py = 70 + i * 97 % (K.H * .8); for (const [a, b, r] of [[0, 0, 34], [36, 6, 26], [-34, 8, 24]]) { x.beginPath(); x.arc(px + a, py + b, r, 0, TAU); x.fill(); } }
      const s = home(); x.strokeStyle = '#fff'; x.lineWidth = 16; x.globalAlpha = .65; x.beginPath(); x.ellipse(C.x, C.y + Z * .25, R, V, 0, 0, TAU); x.stroke(); x.globalAlpha = 1;
      // What the circle is dreaming of
      if (want && !egg) { const ok = got(), Q = Math.min(R, V), z = Math.min(Q * .92, 190); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(C.x, C.y + 4, Q * .62, 0, TAU); x.fill(); K.draw(want.pic, C.x, C.y + z * .36 - 8, z * .84, { flat: 1 }); const n = want.looks.length, gap = Math.min(66, R * 1.3 / n); want.looks.forEach((w, i) => { const px = C.x + (i - (n - 1) / 2) * gap, py = C.y + Q * .6 - 4, tw = Math.max(44, K.width(K.say(w), 12) + 16); K.pill(px, py + (n > 2 && i % 2 ? 20 : 0), tw, 21, ok[i] ? '#28b872' : '#5b4694'); K.text(K.say(w), px, py + 1 + (n > 2 && i % 2 ? 20 : 0), 12, { edge: 0 }); }); }
      const pts = [s, ...path.map(p => ({ x: p.x, y: p.y - Z * .4 }))]; if (draw) pts.push(draw); if (pts.length > 1) { x.lineCap = x.lineJoin = 'round'; for (const [c, w] of [['rgba(90,60,160,.25)', 20], ['#ff6f9f', 13], ['#ffe9f2', 4]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.stroke(); } }
      for (const p of all().sort((a, b) => a.y - b.y)) {
        const o = out.includes(p), genus = egg?.g.genus || start?.g.genus, c = p.team.find(c => c.g.genus === genus) || p.team[0], w = start && gift(p, genus), lead = w?.c || c, i = path.indexOf(p), need = level < 3 && w && want?.looks.some(q => K.same(q, w)) && !busy;
        if (o) { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(p.x, p.y + 2, Z * .5, Z * .17, 0, 0, TAU); x.fill(); } K.draw(lead, p.x, p.y, Z * 1.06, { glow: i >= 0 ? 'rgba(255,130,180,.8)' : need && draw ? 'rgba(255,236,120,.9)' : null });
        const nx = clamp(p.x, K.width(K.short(p.name), 13) / 2 + 8, K.W - K.width(K.short(p.name), 13) / 2 - 8); K.text(K.short(p.name), nx, p.y + 13, 13); if (o) K.text('New here', nx, p.y + 28, 11, { col: '#ffe98a' }); else if (p.friend) K.shape('heart', nx + K.width(K.short(p.name), 13) / 2 + 10, p.y + 12, 5, '#ff5f94'); else if (p.hearts) K.hearts(nx, p.y + 28, p.hearts, 3, 4);
        if (w && !busy) K.wish(w, clamp(p.x, 34, K.W - 34), p.y - Z * 1.02, 24, { z: 11, col: need ? '#fff0a0' : '#fff', pulse: need && !path.length }); else if (p.said) K.wish(p.said.w, clamp(p.x, 40, K.W - 40), p.y - Z * 1.05, 34, { z: 13, col: '#fff0a0' }); if (i >= 0) { x.fillStyle = '#ff5f94'; x.beginPath(); x.arc(p.x - Z * .42, p.y - Z * .85, 12, 0, TAU); x.fill(); K.text(i + 1, p.x - Z * .42, p.y - Z * .85 + 1, 14, { edge: 0 }); }
      }
      if (!busy && start) { const e = K.egg(start.g), z = 92 + (path.length ? 0 : Math.sin(K.t * 4) * 5); if (e) x.drawImage(e, s.x - z / 2, s.y - z / 2, z, z); K.draw(start, s.x - 48, s.y + 38, 50); }
      // A fingertip shows the first route.
      if (level === 1 && !busy && !draw && start) { const to = all().filter(p => { const w = gift(p); return w && want.looks.some(q => K.same(q, w)); }).slice(0, 2), l = [s, ...to.map(p => ({ x: p.x, y: p.y - Z * .4 }))], u = Math.min(l.length - 1.001, (K.t % 3.2) / 2.4 * (l.length - 1)), i = Math.floor(u), f = u - i, px = K.lerp(l[i].x, l[i + 1]?.x ?? l[i].x, f), py = K.lerp(l[i].y, l[i + 1]?.y ?? l[i].y, f); x.fillStyle = 'rgba(255,95,148,.35)'; x.beginPath(); x.arc(px, py, 24, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 13, 0, TAU); x.fill(); }
      if (egg) { const e = K.egg(egg.g), z = egg.z * 1.3; if (e) x.drawImage(e, egg.x - z / 2, egg.y - z / 2 - (egg.lift || 0), z, z); egg.looks.forEach((w, i) => { const a = -TAU / 4 + (i - (egg.looks.length - 1) / 2) * .8; K.pill(egg.x + Math.cos(a) * egg.z * .8, egg.y + Math.sin(a) * egg.z * .7 - (egg.lift || 0), K.width(K.say(w), 11) + 14, 18, '#5b4694'); K.text(K.say(w), egg.x + Math.cos(a) * egg.z * .8, egg.y + Math.sin(a) * egg.z * .7 - (egg.lift || 0) + 1, 11, { edge: 0 }); }); }
      wall.slice(0, K.W < 700 ? 3 : 6).forEach((m, i) => { const px = K.W - 32 - i * 42, py = 92; K.pill(px, py, 40, 46, '#fff3dc', 10); K.draw(m.c, px, py + 19, 36, { flat: 1 }); });
    },
    peek: () => ({ visit, ring, out, mine, start, want, path, busy, ask, share, egg, level, wall, home, gift, Z }),
  };
} };
