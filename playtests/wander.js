// Wander: one shared meadow. Walk up to people, play, become friends, gather a circle on the grass.
Kit.games = { ...Kit.games, wander: K => {
  const { x, rand, any, clamp, lerp, dist, TAU, mix } = K, SIZE = 2300, REACH = 165;
  const me = { me: true, name: 'You', x: SIZE / 2, y: SIZE / 2, team: K.kinds.map(k => K.wild(k)), trail: [], hearts: 0 };
  let folk = [], ring = null, near = null, deal = null, busy = false, cam = { x: me.x, y: me.y }, S = 100, hold = null, step1 = 0;
  const color = ['#ff9ec4', '#ffd166', '#8fd3ff', '#c3a6ff', '#8ff0c0', '#ffb48a', '#f6a6ff', '#a8e05a', '#7fe0e8', '#ffa0a0'];
  const spawn = i => { const a = i * 2.4, d = 260 + i * 88; const p = K.person({ x: clamp(me.x + Math.cos(a) * d, 120, SIZE - 120), y: clamp(me.y + Math.sin(a) * d, 160, SIZE - 100), trail: [], team: mix(K.kinds).slice(0, 2 + (i % 2)).map(k => K.wild(k)), col: color[i % 10], wait: rand(0, 3), cool: {} }); p.tx = p.x; p.ty = p.y; p.wish = any(K.LOOKS); return p; };
  folk = Array.from({ length: 10 }, (_, i) => spawn(i));
  const deco = Array.from({ length: 330 }, (_, i) => ({ x: rand(0, SIZE), y: rand(0, SIZE), k: i < 34 ? 'tree' : i < 80 ? 'bush' : 'flower', s: rand(.8, 1.3), c: any(['#ff9ec2', '#ffd36b', '#d3b0ff', '#fff']) })).filter(d => d.k === 'flower' || dist(d, me) > 230).sort((a, b) => a.y - b.y), ponds = [{ x: 520, y: 640, r: 210 }, { x: 1790, y: 1560, r: 250 }, { x: 1650, y: 480, r: 150 }];
  const members = () => ring ? ring.members : [], inRing = p => ring && dist(p, ring) < ring.r + 20, party = () => folk.filter(p => p.follow), all = p => p.team;
  const held = w => members().some(p => p.team.some(c => K.has(c, w))) || (inRing(me) && me.team.some(c => K.has(c, w)));
  const need = c => ring && ring.wants.some(w => !w.done && K.has(c, w));

  function love(p, k = 1) { if (p.friend) { K.puff(p.sx, p.sy - S, 'heart', 3); return; } p.hearts = Math.min(3, p.hearts + k); K.puff(p.sx, p.sy - S, 'heart', 5); if (p.hearts >= 3) { p.friend = true; p.team.forEach(K.cheer); me.team.forEach(K.cheer); K.sfx.win(); K.burst(p.sx, p.sy - S * .6, 26); K.toast(`You and ${p.name} are friends`); goal(); } }
  function goal() {
    const f = folk.filter(p => p.friend).length;
    K.goal(!f ? (folk.some(p => p.hearts) ? 'Keep playing together to become friends' : 'Walk up to someone') : !ring ? (party().length ? party().length < 2 ? 'Bring one more friend along' : 'Pick a spot and make your circle' : 'Ask a friend to come along') : ring.wants.every(w => w.done) ? 'Gather everyone for the big egg' : `Your circle is looking for ${ring.wants.filter(w => !w.done).map(K.say)[0]}`);
  }

  /* What you can do right now, always under your thumb */
  function bar() {
    if (busy) return K.clear(); if (deal) return dealUI();
    const b = (a, t, c = '') => `<button type="button" data-a="${a}" class="${c}">${t}</button>`; let h = ''; const gather = !ring && party().length > 1;
    if (near && !(gather && near.follow)) {
      const p = near, m = members().includes(p);
      h = `<div class="bar"><b>${p.name}${m ? ' <small>in your circle</small>' : p.friend ? ' <small>friend</small>' : ''}</b><div>${p.guest ? b('welcome', 'Welcome them in', 'go') : b('wave', 'Wave')}${b('deal:swap', 'Swap')}${b('deal:egg', 'Make an egg')}${p.friend && !m && !p.follow ? b('come', 'Come along', 'go') : ''}${gather ? b('ring', 'Make a circle here', 'go') : ''}</div></div>`;
    } if (ring && inRing(me) && ring.wants.every(w => w.done)) h = `<div class="bar"><b>The big egg is ready</b><div>${b('big', 'Warm it together', 'go')}</div></div>`;
    else if (gather && !h) h = `<div class="bar"><b>${party().length} friends with you</b><div>${b('ring', 'Make a circle here', 'go')}</div></div>`;
    K.html(h);
  }
  const thumb = (c, a, on) => `<button type="button" data-a="${a}" aria-pressed="${on}" class="th">${Art.creature(c.g, { still: 1 })}${need(c) ? '<i>★</i>' : ''}</button>`;
  const okSwap = () => { const { p, mine, theirs } = deal; return K.worth(mine) + (K.has(mine, p.wish) ? 3 : 0) + p.hearts * .4 + (members().includes(p) ? 1 : 0) >= K.worth(theirs) - .1; };
  function dealUI() {
    const { p, mode, mine, theirs } = deal, egg = mode === 'egg', ours = egg ? me.team.filter(c => p.team.some(o => o.g.genus === c.g.genus)) : me.team, their = egg ? p.team.filter(o => o.g.genus === mine?.g.genus) : p.team, yes = egg ? mine && theirs : okSwap();
    K.html(`<div class="deal"><div class="cols"><div><span>${p.name}</span><div class="strip">${their.map(c => thumb(c, 'theirs:' + c.id, c === theirs)).join('')}</div></div><div><span>You</span><div class="strip">${ours.map(c => thumb(c, 'mine:' + c.id, c === mine)).join('')}</div></div></div>
      <p>${egg ? (yes ? 'You each keep one.' : 'You need two of the same kind.') : yes ? (K.has(mine, p.wish) ? `${K.say(p.wish)}! They love it.` : 'They would be happy to.') : `They are hoping for ${K.say(p.wish)}, or something rarer.`}</p><div><button type="button" data-a="nope">Not now</button><button type="button" class="go" data-a="done" ${yes ? '' : 'disabled'}>${egg ? 'Make an egg' : 'Swap'}</button></div></div>`);
  }
  const on = {
    wave() { const p = near; if (!p) return; me.team.forEach(c => K.jump(c)); K.sfx.wave(); K.after(260, () => p.team.forEach(K.cheer)); if ((p.cool.wave || 0) < K.t) { p.cool.wave = K.t + 14; K.after(300, () => love(p)); } else K.puff(p.sx, p.sy - S, 'star', 3); },
    deal(mode) {
      const p = near; if (!p) return; deal = { p, mode }; const pairs = me.team.flatMap(a => p.team.map(b => [a, b]));
      if (mode === 'egg') { const q = pairs.filter(([a, b]) => a.g.genus === b.g.genus).sort((a, b) => K.worth(b[0]) + K.worth(b[1]) - K.worth(a[0]) - K.worth(a[1]))[0]; [deal.mine, deal.theirs] = q || []; }
      else { deal.mine = me.team.find(c => K.has(c, p.wish)) || [...me.team].sort((a, b) => K.worth(b) - K.worth(a))[0]; deal.theirs = p.team.find(need) || [...p.team].sort((a, b) => K.worth(b) - K.worth(a))[0]; } bar(); },
    mine(id) { deal.mine = me.team.find(c => c.id == id); if (deal.mode === 'egg' && deal.theirs?.g.genus !== deal.mine.g.genus) deal.theirs = deal.p.team.find(c => c.g.genus === deal.mine.g.genus); bar(); }, theirs(id) { deal.theirs = deal.p.team.find(c => c.id == id); bar(); },
    nope() { deal = null; bar(); },
    async done() {
      const { p, mode, mine, theirs } = deal; deal = null; busy = true; bar();
      if (mode === 'swap') { const loved = K.has(mine, p.wish); K.sfx.whoosh(); [mine, theirs].forEach(c => K.jump(c, 90, 620)); await K.wait(310); me.team[me.team.indexOf(mine)] = theirs; p.team[p.team.indexOf(theirs)] = mine; await K.wait(330); K.cheer(mine); K.cheer(theirs); K.sfx.yes(); if (loved) p.wish = any(K.LOOKS); love(p, loved ? 2 : 1); }
      else { K.jump(mine); K.jump(theirs); await K.wait(420); const a = K.child(mine, theirs), b = K.child(mine, theirs); await K.hatch(a.g, 'Keep it warm', ['You', p.name]); join(me, a); join(p, b); love(p, 1); }
      busy = false; check(); goal(); bar(); },
    come() { near.follow = true; near.team.forEach(K.cheer); K.sfx.yes(); goal(); bar(); },
    welcome() { const p = near; p.guest = false; p.hearts = Math.max(2, p.hearts); love(p); enter(p); },
    ring() { ring = { x: me.x, y: me.y - 40, r: 10, members: [], level: 1, wall: [] }; const f = party(); f.forEach(p => { p.follow = false; }); K.sfx.win(); K.to(ring, { r: 170 }, 900, 'back'); f.forEach(enter); wants(); goal(); bar(); },
    async big() { busy = true; bar(); const g = K.wild(any(K.kinds)).g; ring.wants.forEach(w => { g.slots[w.slot] = [w.name, w.name]; }); if (!['pattern'].some(s => ring.wants.find(w => w.slot === s))) g.slots.pattern = ['Stars', 'Plain']; members().forEach(p => p.team.forEach(K.cheer)); await K.hatch(g, 'Everyone together', ['You', ...members().map(p => K.short(p.name))]); join(me, K.make(g)); members().forEach(p => { join(p, K.make(g)); love(p); }); ring.wall.push(K.make(g)); ring.level++; K.to(ring, { r: ring.r + 26 }, 700, 'back'); K.burst(K.W / 2, K.H * .45, 60); wants(); busy = false; goal(); bar(); },
  };
  function join(p, c) { p.team.splice(1, 0, c); K.cheer(c); if (p.team.length > (p.me ? 7 : 4)) { const i = p.team.map((v, k) => [K.worth(v) + (need(v) ? 5 : 0), k]).slice(2).sort((a, b) => a[0] - b[0])[0][1]; p.team.splice(i, 1); } }
  function enter(p) { if (!ring.members.includes(p)) ring.members.push(p); p.follow = p.guest = false; p.wait = 0; K.to(ring, { r: 160 + ring.members.length * 14 + (ring.level - 1) * 20 }, 600, 'back'); K.toast(`${p.name} joined your circle`); K.after(700, check); }
  // The circle asks for looks. Some are already here, the rest are out there on someone else's creature.
  function wants() {
    const inside = mix([...members().flatMap(p => p.team), ...me.team].flatMap(K.looks)), out = mix(folk.filter(p => !members().includes(p)).flatMap(p => p.team).flatMap(K.looks)), pick = [], add = l => { for (const w of l) if (!pick.some(q => q.slot === w.slot)) { pick.push({ ...w }); return; } };
    add(inside); add(out.filter(w => !inside.some(q => K.same(q, w)))); add(out.filter(w => !inside.some(q => K.same(q, w)))); if (ring.level > 1) add(mix(K.LOOKS)); while (pick.length < 3) add(mix(K.LOOKS)); ring.wants = pick; K.after(900, check);
  }
  function check() { if (!ring || busy) return; let hit = false; for (const w of ring.wants) if (!w.done && held(w)) { w.done = true; hit = true; K.toast(`Your circle has ${K.say(w)}`); } if (hit) { K.sfx.win(); const s = scr(ring); K.puff(s.x, s.y - 60, 'star', 14); goal(); bar(); } }

  const scr = p => ({ x: p.x - cam.x + K.W / 2, y: p.y - cam.y + K.H * .5 });
  function walk(p, dt, speed) {
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); p.on = d > 8;
    if (p.on) { const v = Math.min(d / dt, speed * clamp(d / 60, .35, 1)); p.x += dx / d * v * dt; p.y += dy / d * v * dt; p.gait = (p.gait || 0) + v * dt; p.team[0].flip = dx > 6 ? -1 : dx < -6 ? 1 : p.team[0].flip; const l = p.trail[0]; if (!l || dist(l, p) > 9) { p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 80) p.trail.pop(); } }
    p.x = clamp(p.x, 70, SIZE - 70); p.y = clamp(p.y, 130, SIZE - 50);
  }
  function think(p, dt) {
    if (p === deal?.p || (p === near && !p.follow)) { p.tx = p.x; p.ty = p.y; p.team[0].flip = me.x > p.x ? -1 : 1; return; }
    if (p.follow) { const i = party().indexOf(p), a = 2.9 - i * 1.25, d = 118 + i * 10; if (dist(p, me) > 150 || me.on) { p.tx = me.x + Math.cos(a) * d; p.ty = me.y + Math.abs(Math.sin(a)) * 40 + 46 + (i % 2) * 34; } return; }
    p.wait -= dt; if (p.wait > 0 || dist(p, { x: p.tx, y: p.ty }) > 14 && p.wait > -7) return; p.wait = rand(1.5, 5);
    if (members().includes(p)) { const a = rand(0, TAU), r = rand(.35, .8) * ring.r; p.tx = ring.x + Math.cos(a) * r; p.ty = ring.y + Math.sin(a) * r * .72; return; }
    if (ring && !p.guest && members().length < 8 && Math.random() < .1 && !folk.some(q => q.guest)) p.guest = true;
    if (p.guest && ring) { const a = Math.atan2(p.y - ring.y, p.x - ring.x); p.tx = ring.x + Math.cos(a) * (ring.r + 60); p.ty = ring.y + Math.sin(a) * (ring.r * .72 + 50); return; }
    const o = any(folk); if (o !== p && !o.follow && !o.guest && dist(o, p) < 500 && Math.random() < .5) { p.tx = o.x + (p.x < o.x ? -85 : 85); p.ty = o.y + 6; p.visit = o; } else { p.tx = p.x + rand(-260, 260); p.ty = p.y + rand(-220, 220); }
  }

  return {
    on, size() { S = clamp(Math.min(K.W, K.H) * .26, 92, 130); }, begin() { goal(); bar(); },
    down(p) { hold = p; if (deal) on.nope(); const s = scr(me); if (Math.hypot(p.x - s.x, p.y - s.y + S * .4) < S * .5) { me.team.forEach(c => K.jump(c, 46)); K.sfx.hop(); hold = null; for (const f of folk) if (dist(f, me) < REACH + 40) K.after(rand(120, 360), () => { f.team.forEach(c => K.jump(c, 46)); if ((f.cool.hop || 0) < K.t) { f.cool.hop = K.t + 12; love(f); } }); } },
    up() { hold = null; },
    step(dt) {
      if (busy) hold = null;
      if (hold) { me.tx = me.x + (hold.x - scr(me).x) * 1.0; me.ty = me.y + (hold.y - scr(me).y); }
      walk(me, dt, 330); for (const p of folk) { think(p, dt); walk(p, dt, p.follow ? 340 : 95); p.team.forEach(c => K.live(c, dt)); if (p.visit && dist(p, p.visit) < 105) { K.puff(p.sx, p.sy - S * .8, 'heart', 2, { s: .7 }); p.team.forEach(c => K.jump(c, 20)); p.visit.team.forEach(c => K.jump(c, 20)); p.visit = null; } }
      me.team.forEach(c => K.live(c, dt));
      for (const p of folk) { if (p.follow) continue; const d = dist(p, me); if (d < 78 && d > 1) { p.x += (p.x - me.x) / d * 60 * dt; } }
      cam.x = lerp(cam.x, clamp(me.x, K.W / 2, SIZE - K.W / 2), 1 - Math.exp(-dt * 5)); cam.y = lerp(cam.y, clamp(me.y + (deal || near ? 40 : 0), K.H * .5, SIZE - K.H * .35), 1 - Math.exp(-dt * 5)); if (SIZE < K.W) cam.x = SIZE / 2;
      let n = null, best = REACH; for (const p of folk) { const d = dist(p, me) + (p.follow ? 90 : 0) - (p.guest ? 40 : 0); if (d < best) { best = d; n = p; } }
      if (!deal && n !== near) { near = n; bar(); goal(); } else if (deal && dist(deal.p, me) > REACH + 60) on.nope(); else if (!deal) bar();
      me.probe = (me.probe || 0) - dt; if (me.probe < 0) { me.probe = 1; check(); }
    },
    paint() {
      const L = cam.x - K.W / 2, T = cam.y - K.H * .5; x.fillStyle = '#8fd694'; x.fillRect(0, 0, K.W, K.H); x.save(); x.translate(-L, -T);
      for (let i = Math.floor(L / 190); i <= (L + K.W) / 190; i++) for (let j = Math.floor(T / 150); j <= (T + K.H) / 150; j++) { x.fillStyle = (i * 7 + j * 13) % 3 ? 'rgba(120,205,130,.55)' : 'rgba(170,230,150,.5)'; x.beginPath(); x.ellipse(i * 190 + (j % 2) * 95, j * 150, 128, 74, 0, 0, TAU); x.fill(); }
      for (const p of ponds) { x.fillStyle = '#7ad0d8'; x.beginPath(); x.ellipse(p.x, p.y, p.r + 14, p.r * .6 + 12, 0, 0, TAU); x.fill(); x.fillStyle = '#5db9ec'; x.beginPath(); x.ellipse(p.x, p.y, p.r, p.r * .6, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(p.x - p.r * .3, p.y - p.r * .2, p.r * .4, p.r * .1, 0, 0, TAU); x.fill(); }
      if (ring) { const r = ring.r, hue = ['#fff3b0', '#ffd1e6', '#c8f4ff']; for (let k = 0; k < 3; k++) { x.strokeStyle = hue[k]; x.globalAlpha = .75 - k * .2; x.lineWidth = 9 - k * 2; x.beginPath(); x.ellipse(ring.x, ring.y, r + k * 12 + Math.sin(K.t * 2 + k) * 3, (r + k * 12) * .72, 0, 0, TAU); x.stroke(); } x.globalAlpha = .32; x.fillStyle = '#fff7d6'; x.beginPath(); x.ellipse(ring.x, ring.y, r, r * .72, 0, 0, TAU); x.fill(); x.globalAlpha = 1; for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + K.t * .12; K.shape('star', ring.x + Math.cos(a) * r, ring.y + Math.sin(a) * r * .72, 5, '#fff'); } }
      const D = [], see = (px, py, m = 130) => px > L - m && px < L + K.W + m && py > T - m && py < T + K.H + m * 1.6;
      for (const d of deco) { if (!see(d.x, d.y)) continue; if (d.k === 'flower') { for (let i = 0; i < 5; i++) { x.fillStyle = d.c; x.beginPath(); x.arc(d.x + Math.cos(i * 1.257) * 4.6 * d.s, d.y + Math.sin(i * 1.257) * 4.6 * d.s, 3.6 * d.s, 0, TAU); x.fill(); } x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(d.x, d.y, 3 * d.s, 0, TAU); x.fill(); continue; }
        D.push([d.y, () => { if (ring && dist(d, ring) < ring.r + 30) return; const s = d.s * (d.k === 'tree' ? 1.25 : .6), b = (ox, oy, r) => { const q = x.createRadialGradient(d.x + ox - r * .3, d.y + oy - r * .4, r * .1, d.x + ox, d.y + oy, r); q.addColorStop(0, '#7fdc9a'); q.addColorStop(1, '#2f9a74'); x.fillStyle = q; x.beginPath(); x.arc(d.x + ox, d.y + oy, r, 0, TAU); x.fill(); }; x.fillStyle = 'rgba(20,60,50,.2)'; x.beginPath(); x.ellipse(d.x, d.y, 50 * s, 14 * s, 0, 0, TAU); x.fill(); if (d.k === 'tree') { x.fillStyle = '#7a5148'; x.beginPath(); x.roundRect(d.x - 8 * s, d.y - 50 * s, 16 * s, 52 * s, 6); x.fill(); b(-28 * s, -62 * s, 30 * s); b(28 * s, -64 * s, 32 * s); b(0, -92 * s, 42 * s); } else { b(-26 * s, -18 * s, 26 * s); b(26 * s, -18 * s, 28 * s); b(0, -30 * s, 34 * s); } }]); }
      ring?.wall.forEach((c, i) => { const a = TAU / 4 + (i - (ring.wall.length - 1) / 2) * .42; const px = ring.x + Math.cos(a) * ring.r * 1.12, py = ring.y + Math.sin(a) * ring.r * .8; D.push([py, () => { K.pill(px, py - 30, 62, 70, '#fff3dc', 12); K.draw(c, px, py - 2, 56, { flat: 1 }); }]); });
      for (const p of [me, ...folk]) {
        const s = scr(p); p.sx = s.x; p.sy = s.y; if (!see(p.x, p.y, 260)) continue;
        p.team.forEach((c, i) => { if (!p.me && i > (p.follow ? 1 : 2)) return; const f = i ? p.trail[Math.min(p.trail.length - 1, i * 6 - 1)] : p, home = { x: p.x + (i % 2 ? 1 : -1) * (34 + i * 12), y: p.y - 16 - i * 8 }, q = i && f ? { x: f.x, y: f.y } : i ? home : p; if (i) { c.wx = lerp(c.wx ?? q.x, dist(q, p) < 30 ? home.x : q.x, .12); c.wy = lerp(c.wy ?? q.y, dist(q, p) < 30 ? home.y : q.y, .12); c.flip = p.team[0].flip; } else { c.wx = p.x; c.wy = p.y; } const z = i ? S * .68 : S, gait = p.on ? Math.abs(Math.sin(p.gait / 26 + i * .8)) * 13 : 0;
          D.push([c.wy + (i ? 0 : .5), () => { if (!i) { x.fillStyle = p.me ? '#ffffff' : p.col; x.globalAlpha = .55; x.beginPath(); x.ellipse(p.x, p.y, z * .42, z * .15, 0, 0, TAU); x.fill(); x.globalAlpha = 1; } K.draw(c, c.wx, c.wy, z, { lift: gait, flat: !i && 1, glow: need(c) && !p.me ? 'rgba(255,240,140,.9)' : null }); }]); });
        if (!p.me) D.push([p.y + 60, () => { const ny = p.y + 17, close = p === near || p === deal?.p; K.text(close ? p.name : K.short(p.name), p.x, ny, 13, {}); if (!p.friend && p.hearts) K.hearts(p.x, ny + 17, p.hearts); else if (p.friend) K.shape('heart', p.x + K.width(close ? p.name : K.short(p.name), 13) / 2 + 12, ny - 1, 5.5, '#ff5f94'); if (p.guest) { K.pill(p.x, p.y - S * 1.05, 112, 28, '#fff', 14); K.text('Can I join?', p.x, p.y - S * 1.05, 13, { edge: 0, col: '#3a2a5c' }); } else if (close && !members().includes(p)) K.wish(p.wish, p.x, p.y - S * .98, 34, { z: 12 }); }]);
      }
      D.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
      if (ring) { const n = ring.wants.length; ring.wants.forEach((w, i) => K.wish(w, ring.x + (i - (n - 1) / 2) * 74, inRing(me) ? Math.max(ring.y - ring.r * .72 - 30, T + 134) : ring.y - ring.r * .72 - 30, 40, { z: 12, done: w.done, notail: 1, col: w.done ? '#e2ffe9' : '#fff', pulse: !w.done })); if (ring.wants.every(w => w.done)) { const p = K.egg(ring.big ||= K.wild().g); if (p) x.drawImage(p, ring.x - 55, ring.y - 96 + Math.sin(K.t * 5) * 3, 110, 110); } }
      x.restore();
      // Little pointers to what matters off screen.
      const point = (p, f) => { const s = scr(p), m = 46, top = 118; if (s.x > 20 && s.x < K.W - 20 && s.y > top && s.y < K.H - 60) return; const px = clamp(s.x, m, K.W - m), py = clamp(s.y, top + 20, K.H * .72), a = Math.atan2(s.y - py, s.x - px); f(px, py); x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(33, 0); x.lineTo(23, -8); x.lineTo(23, 8); x.fill(); x.restore(); };
      if (ring && !inRing(me)) point(ring, (px, py) => { K.pill(px, py, 44, 44, '#fff3b0'); K.shape('heart', px, py, 11, '#ff5f94'); });
      const miss = ring?.wants.find(w => !w.done), who = miss && folk.filter(p => !members().includes(p) && p.team.some(c => K.has(c, miss))).sort((a, b) => dist(a, me) - dist(b, me))[0];
      if (who) point(who, (px, py) => { K.pill(px, py, 48, 48, '#fff'); if (miss.slot === 'color') { x.fillStyle = Art.COLOR[miss.name][0]; x.beginPath(); x.arc(px, py, 14, 0, TAU); x.fill(); } else K.draw(K.demo(miss), px, py + 18, 38, { flat: 1 }); });
      if (!folk.some(p => p.hearts || p.friend) && !near) { const p = [...folk].sort((a, b) => dist(a, me) - dist(b, me))[0]; point(p, (px, py) => { K.pill(px, py, 44, 44, '#fff'); K.text('Hi', px, py, 15, { edge: 0, col: '#3a2a5c' }); }); }
    },
    peek: () => ({ me, folk, ring, near, deal, busy }),
  };
} };
