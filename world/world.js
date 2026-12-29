// One world: your home, the meadow, and the places someone brings you to. The server decides everything that matters (TEC-002); this draws it and makes it feel alive.
// Where people stand and stroll is worked out here and means nothing (ENC-040). live.js talks to the server and fills in who is where.
Kit.games = { world: K => {
  const { G, x, rand, any, clamp, lerp, dist, TAU, mix } = K, M = 1900, $ = i => document.getElementById(i);
  // One line at the top says everything, and it is empty most of the time. A passing remark takes it over for a moment. Making a friend is hearts, never confetti.
  let said_ = '', until_ = 0; const line_ = K.goal; K.goal = s => { said_ = s; if (K.t >= until_) line_(s); }; K.toast = s => { until_ = K.t + 2.6; line_(s); K.after(2650, () => { if (K.t >= until_) line_(said_); }); }; K.burst = (px, py) => K.puff(px, py, 'heart', 7);
  const me = { me: true, name: 'You', team: [], trail: [], x: M / 2, y: M / 2, tx: M / 2, ty: M / 2 }, meadow = { folk: [], reach: M / 2 }, lo = () => M / 2 - meadow.reach, hi = () => M / 2 + meadow.reach, friends = [], asks = [], sent = [], known = new Set();
  // Day and night follow the phone's clock, everywhere but the cave.
  const DAY = () => [['#6fc3ff', '#ff8a6b', '#1c1f5c'], ['#b4e2ff', '#ffb98f', '#4a4596'], ['#f2fbff', '#ffe6bd', '#b08fd0'], ['#a6e08f', '#b9d67c', '#5fae95'], ['#6fb96a', '#84ab55', '#3f8a78']].map(c => Sky.shade(...c));
  const HOLD = .5, WALK = 3, den = { den: true, name: 'Home', res: [], members: [], x: M / 2 - 250, y: M / 2 - 260, R: 400 }, cave = { land: true, key: 'cave', name: 'Glimmer Cave', res: [], members: [], x: M / 2 + 400, y: M / 2 - 400, R: 760 };
  let step = 'pick', sel = null, press = null, here = meadow, near = null, deal = null, busy = false, hold = null, S = 100, cam = { x: me.x, y: me.y }, sheet = null, arrows = [], tidy = 1;
  const inside = () => here !== meadow, room = () => here === meadow ? meadow.folk : here.members, folk = () => here === meadow || here === grove ? room() : here.members.filter(p => p.awake), mine = () => here === den ? [...me.team, ...den.res] : me.team, owned = v => me.team.includes(v) || den.res.includes(v), open = () => here === meadow || !!here.land && here !== inn;   // where people can meet
  const put = (p, px, py) => { p.x = p.tx = px; p.y = p.ty = py; p.trail = []; p.team.forEach(c => { c.wx = c.wy = undefined; }); };
  // The meadow grows with the people in it, so there is always the same room to wander (ENC-038). It eases back when they leave, but never past you.
  function stretch(dt) {
    const n = meadow.folk.length, far = here === meadow ? Math.max(Math.abs(me.x - M / 2), Math.abs(me.y - M / 2)) + 40 : 0, want = Math.max(M / 2, far, M / 2 * Math.sqrt(n / 9)); meadow.reach += clamp((want - meadow.reach) * dt * .6, -40 * dt, 400 * dt);
    while (grown < meadow.reach - 40) { const a = grown, e = Math.min(meadow.reach, a + 160); for (let i = Math.round(260 * (e * e - a * a) / (M * M / 4)); i > 0; i--) { let px, py; do { px = rand(-e, e); py = rand(-e, e); } while (Math.max(Math.abs(px), Math.abs(py)) < a); const k = Math.random(), d = { x: M / 2 + px, y: M / 2 + py, k: k < .1 ? 'tree' : k < .23 ? 'bush' : 'flower', s: rand(.8, 1.3), c: any(['#ff9ec2', '#ffd36b', '#d3b0ff', '#fff']) }; if (dry(d)) deco.push(d); } grown = e; }
    if (grown > meadow.reach + 400) { grown = Math.max(M / 2, meadow.reach); for (let i = deco.length; i--;) if (Math.max(Math.abs(deco[i].x - M / 2), Math.abs(deco[i].y - M / 2)) > grown) deco.splice(i, 1); }
  }
  let grown = M / 2;
  // Water. Nothing grows in it, and anyone can wade through.
  const ponds = [{ x: 420, y: 520, r: 190 }, { x: 1480, y: 1330, r: 220 }], wet = (px, py, m = 0) => here.wet ? true : (here === cave ? cave.pools : here.land ? [] : ponds).some(o => ((px - o.x) / (o.r + 14 + m)) ** 2 + ((py - o.y) / (o.r * .6 + 12 + m * .7)) ** 2 < 1), dry = d => !wet(d.x, d.y, d.k === 'tree' ? 62 : d.k === 'bush' ? 38 : 8);
  const deco = Array.from({ length: 260 }, (_, i) => ({ x: rand(0, M), y: rand(0, M), k: i < 26 ? 'tree' : i < 60 ? 'bush' : 'flower', s: rand(.8, 1.3), c: any(['#ff9ec2', '#ffd36b', '#d3b0ff', '#fff']) })).filter(dry).filter(d => d.k === 'flower' || (dist(d, me) > 250 && Math.hypot(d.x - me.x - 290, d.y - me.y - 200) > 190));

  const b = (a, t, c = '', d = '') => `<button type="button" data-a="${a}" class="${c}" ${d}>${t}</button>`, th = (c, a, on) => `<button type="button" data-a="${a}" aria-pressed="${!!on}" aria-label="${c.g.species}" class="th">${Art.creature(c.g, { still: 1 })}</button>`;
  /* Tap any creature to see what you can do with it: your leader, a follower, a stranger or someone you know (ENC-035). Hold it to look closer. */
  const waves = () => open() ? room().filter(p => p.waved) : [], waiting = v => asks.find(q => q.a === v), rested = v => !(v.ready_at > Date.now());
  const gone = q => q.here ? !folk().includes(q.p) || !q.p.team.includes(q.v) : !owned(q.v);
  function pick(q) { sel = q; near = q?.here ? q.p : null; if (q) { q.v.face = 'happy'; q.v.mood = 1.6; } goal(); bar(); }
  function options() {
    const { v, p } = sel, out = (title, sub, acts) => K.html(`<div class="bar"><b>${title}${sub ? ` <small>${sub}</small>` : ''}</b><div>${acts}</div></div>`);
    if (!p) { const sub = rested(v) ? K.looks(v).map(K.say).slice(0, 3).join(', ') : `resting, ${K.minutes(v.ready_at - Date.now())}`, ask = waiting(v) ? b('pals', 'See who asked', 'go') : ''; return out(`Your ${v.g.species}`, sub, ask + (v === me.team[0] ? '' : me.team.includes(v) ? b('lead', 'Take the lead', 'go') + b('stay', here === den ? 'Stay home' : 'Send home') : b('along', 'Walk with me', 'go'))); }
    if (p.waved) return K.html(`<div class="bar"><div>${b('wave', 'Wave back', 'go')}</div></div>`);
    if (!p.awake) return out(p.name, 'away right now', p.bond ? b('pal:' + p.sid, 'See everyone') : ''); if (!p.friend) return out(p.name, p.hail ? 'you waved' : `with a ${v.g.species}`, p.hail ? '' : b('wave', 'Wave', 'go'));
    out(p.name, p.bond ? 'friend' : 'you\'ve met', b('deal', 'Swap', 'go') + (p.bond ? b('pal:' + p.sid, 'See everyone') : ''));
  }
  const hello = p => { if (p.me) p.hi = K.t + 1.6; K.jump(p.team[0]); K.sfx.wave(); };
  function bar() {
    const hot = asks.length + live.invites().length; $('n').textContent = hot || friends.length || ''; $('n').classList.toggle('hot', hot > 0);
    if (busy || sheet) return K.clear(); if (deal) return dealUI(); if (sel && inv?.at !== 'ask') return options(); if (step !== 'done' || !calmBar()) K.clear();
  }

  // A creature's story, written down when it hatched.
  const TIER = ['#7d8aa5', '#2f9e62', '#2f7fe0', '#8a4be0', '#e08a00'], LIVES = '<small class="story game"><b>Lives in Odd Acre</b> · Played by the game</small>';   // the game's own players (RES-008)
  const stats = v => { const l = ['color', 'pattern', 'crest', 'tail', 'eyes', 'aura'].flatMap(k => G.shown(v.g, k).filter(n => !['Plain', 'None'].includes(n)).map(n => [k, n, G.tierOf(k, n)])).sort((q, r) => r[2] - q[2]); return `<ul class="stats">${v.g.moon ? '<li><span>Glow</span><b>Moonlight</b><em style="color:#0b8f86">Hidden Grove only</em></li>' : ''}${l.map(([k, n, t]) => `<li><span>${k[0].toUpperCase() + k.slice(1)}</span><b>${n}</b><em style="color:${TIER[t]}">${G.TIERS[t]}</em></li>`).join('')}</ul><small class="story">${v.gen ? `Generation ${v.gen}` : 'First of its line'} · ${v.kids ? `${v.kids} descendant${v.kids > 1 ? 's' : ''}` : 'No descendants yet'}</small>`; };
  /* Swapping: pick one of theirs and one of yours, then ask. */
  function dealUI() { const { p, a, o, all, ours } = deal; K.html(`<div class="deal"><div class="cols"><div><span>${p.name}</span><div class="strip">${all.map(c => th(c, 'theirs:' + c.id, c === o)).join('') || 'Nobody to swap yet'}</div></div><div><span>You</span><div class="strip">${ours.map(c => th(c, 'ours:' + c.id, c === a)).join('') || 'Nobody to swap yet'}</div></div></div><p>Pick one each, then ask.</p><div>${b('nope', 'Not now')}${b('done', 'Ask', 'go', a && o ? '' : 'disabled')}</div></div>`); }
  // They remember you now. The first one ever also becomes a friend and has a present for you (ONB-004).
  function greet(p) {
    p.friend = true; p.waved = p.hail = 0; p.hi = K.t + 2.6; [...p.team, ...me.team].forEach(K.cheer); K.sfx.yes(); K.burst(p.sx ?? K.W / 2, (p.sy ?? K.H / 2) - S * .6); near = null; if (sel?.p === p) sel = null; p.glad = K.t + 2.6; p.run = 230; beside(p, 104); p.wait = 3; K.after(1600, () => { p.run = 0; }); snubs = 0; nextHail = Math.max(nextHail, K.t + 40); if (!(p.bond && friends.length < 2)) K.toast(`You met ${K.short(p.name)}`); goal(); bar();
  }

  const crowd = () => den.res.length + me.team.length, grow = (ms = 900) => { const r = Math.max(330, 92 * Math.sqrt(crowd())); if (Math.abs(r - (den.goalR || den.R)) < 3) return; den.goalR = r; ms ? K.to(den, { R: r }, ms, 'inout') : (den.R = r); };
  async function go(to) {
    if (busy) return; busy = true; hold = null; near = sel = deal = null; bar(); K.sfx.whoosh(); await K.to(K, { veil: 1 }, 280, 'inout'); const from = here; here = to; if (from.land) { places_.leave(); rings = []; drops = []; }
    if (to === meadow) put(me, clamp(from.x, lo() + 120, hi() - 120), clamp(from.y + 135, lo() + 160, hi() - 90));
    else { put(me, 650, 650 + to.R * .72 - 130); if (to === cave) { came = K.t; cave.gems.forEach(g => { g.on = g.k = 0; }); cave.members.forEach(p => { p.slot = null; }); cave.members.forEach(p => places_.settle(cave, p)); } else if (to.land) places_.enter(to); to.res.forEach((c, i, l) => { const a = i * 2.39996 + 1, r = to.R * .86 * Math.sqrt((i + 1.5) / (l.length + 1.5)); c.px = 650 + Math.cos(a) * r; c.py = 650 + Math.sin(a) * r * .72; c.gx = undefined; }); }
    if (from === grove && to === cave) put(me, gate.x, gate.y + 120); if (from === inn && to === den) put(me, 650, 650 - den.R * .72 * .86 + 120); live.at(to, from);
    cam.x = me.x; cam.y = me.y; await K.to(K, { veil: 0 }, 380, 'inout'); if (to !== meadow && to !== den && to !== inn) K.toast(to.name); to.res?.forEach(K.cheer); busy = false; goal(); bar();
  }

  /* Sheets */
  function show(s) {
    sheet = s; const e = $('sheet'); hold = null; if (!s) { e.hidden = true; e.innerHTML = ''; bar(); goal(); return; } const h = SHEETS[s.k](s);
    for (const k of ['deck', 'matched']) e.classList.toggle(k, s.k === k); e.innerHTML = `<div role="dialog" aria-label="${{ pals: 'Friends', code: 'My code', deck: 'Find a match' }[s.k] || 'Odd Acre'}">${h}</div>`; e.hidden = false; bar(); if (s.k === 'deck') wireDeck(); if (s.k === 'pals') wirePals();
  }
  const req = (l, say, acts) => `<div class="req"><div>${l.join('')}</div><span>${say}</span><div>${acts}</div></div>`, pic = v => Art.creature(v.g, { still: 1 });
  const SHEETS = {
    pals: () => `${asks.length || live.invites().length ? `<h2>For you</h2>${live.invites().map(i => req([pic(i.p.team[0])], `${i.p.name} opened a secret door`, b('refuse:' + i.id, 'No thanks') + b('enter:' + i.id, 'Go in', 'go'))).join('')}${asks.map(q => req([pic(q.a), '<i>⇄</i>', pic(q.o)], `${q.p.name} would swap for your ${q.a.g.species}`, b(`answer:${q.rid}:0`, 'Not now') + b(`answer:${q.rid}:1`, 'Swap', 'go'))).join('')}` : ''}<h2>Friends</h2>${palsList()}<div class="row">${b('code', 'My code')}${b('shut', 'Close')}</div><div class="row">${here === grove ? b('quit', 'Leave this grove', 'quiet') : ''}${live.blocked().length ? b('blocked', 'People you blocked', 'quiet') : ''}</div><div class="row test">${b('over', 'Start over')}</div>`,
    over: () => `<h2>Start over?</h2><p>Your creatures will be gone for good.</p><div class="row">${b('shut', 'Keep them')}${b('again', 'Start over')}</div>`,
    code: s => `<h2>My code</h2><div class="qr real">${s.svg || '<p>One moment</p>'}</div><p>${s.gate ? 'Someone next to you scans this, and the door opens for you both.' : `Someone next to you scans it, and you're friends${here === grove ? '. They can come in here too' : ''}.`}</p><div class="row">${b('scan', 'Scan theirs', 'go')}${b('shut', 'Close')}</div>`,
    scan: () => `<div class="scan"><h2>Scan their code</h2><video playsinline muted autoplay aria-label="Camera"></video><p>Point at the code on their phone.</p></div><div class="row">${b('shut', 'Back')}</div>`,
    deck: () => deckSheet(), matched: s => matchSheet(s), egg: s => eggSheet(s), pal: s => palSheet(s), swapfor: s => swapSheet(s), bye: s => byeSheet(s), doors: () => doorSheet(), blocked: () => `<h2>People you blocked</h2><div class="rooms">${live.blocked().map(p => b('unblock:' + p.id, `<b>${p.name}</b><small>Unblock</small>`)).join('')}</div><div class="row">${b('pals_', 'Back')}</div>`, quit: () => `<h2>Leave ${grove.name}?</h2><p>To come back, a friend has to invite you.</p><div class="row">${b('shut', 'Stay', 'go')}${b('leave', 'Leave')}</div>`,
  };

  const on = {
    pals() { if (busy) return; deal = null; if (sheet) return show(null); look_ = ''; show({ k: 'pals' }); live.counts(); },
    closer() { const { v, p } = sel; sheet = { k: 'closer' }; bar(); K.sfx.whoosh(); Look.open(v, { who: p ? `${K.short(p.name)}'s ${v.g.species}` : `Your ${v.g.species}`, info: stats(v) + (p?.lives ? LIVES : ''), pet() { K.cheer(v); K.sfx.hop(); }, done() { sheet = null; if (!p && !owned(v)) return pick(null); goal(); bar(); } }); },
    shut() { if (sheet?.k === 'closer') return Look.close(); if (sheet?.k === 'scan') return live.on.code(); show(null); }, over() { show({ k: 'over' }); },
    ours(id) { deal.a = deal.ours.find(c => c.id == id); bar(); }, theirs(id) { deal.o = deal.all.find(c => c.id == id); bar(); }, nope() { deal = null; bar(); },
  };

  /* A place to explore beyond the meadow (ENC-039). It is dark, so you see eyes before you see who they belong to. Crystals wake up as you pass and stay lit until you leave. */
  const CRY = [['#7df6e6', '#1fb6b0'], ['#ff9be0', '#c23fa8'], ['#b9a2ff', '#6a4ae0'], ['#ffd98a', '#e0922a']];
  const nook = (a, k) => ({ x: 650 + Math.cos(a) * cave.R * k, y: 650 + Math.sin(a) * cave.R * .72 * k });
  Object.assign(cave, { gems: [[2.55, .34], [3.55, .5], [4.35, .3], [5.25, .56], [5.95, .3], [.35, .62], [2.9, .78], [4.05, .8], [4.95, .84], [5.75, .8]].map(([a, k], i) => ({ ...nook(a, k), i, c: CRY[i % 4], on: 0, k: 0, s: .85 + (i * 7 % 5) * .09 })), caps: Array.from({ length: 26 }, (_, i) => ({ ...nook(3.3 + i * 2.39996, .5 + (i * 37 % 45) / 100), s: .7 + (i * 5 % 6) * .1, c: i % 3 })), pools: [{ ...nook(3.1, .52), r: 128 }, { ...nook(5.6, .56), r: 150 }], motes: Array.from({ length: 34 }, (_, i) => ({ ...nook(i * 2.39996, .15 + (i * 29 % 80) / 100), i })) });
  cave.caps = cave.caps.filter(c => !cave.pools.some(o => Math.hypot((c.x - o.x) / (o.r + 26), (c.y - o.y) / (o.r * .6 + 22)) < 1) && Math.hypot(c.x - 650, c.y - 650 - cave.R * .68) > 170);
  const HOMES = [[4.05, .62], [5.0, .66], [3.42, .7], [5.86, .52], [4.62, .5], [.12, .56], [2.75, .56]];
  const eyesOf = v => { const k = Art.key(v.g); if (!glows.has(k)) { glows.set(k, null); Art.eyes(v.g, 256).then(c => glows.set(k, c)).catch(() => {}); } return glows.get(k); }, glows = new Map();
  function eyes(v, px, py, s, a = 1) { const p = v.shut > 0 ? null : eyesOf(v), z = s * 1.32; if (!p) return; x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'lighter'; x.translate(px, py - (v.lift || 0)); x.scale(v.flip || 1, 1); x.drawImage(p, -z / 2, -z * .915, z, z); x.restore(); }
  const gleam = (px, py, r, c, a = 1, f = 1) => { x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'lighter'; x.translate(px, py); x.scale(1, f); const q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore(); };
  function gem(g) { const s = g.s, u = g.k; oval(g.x, g.y + 2, 40 * s, 13 * s, 'rgba(5,3,20,.5)'); for (const [dx, h, w, t] of [[-20, 44, 12, -.34], [20, 50, 13, .32], [-7, 78, 16, -.08], [9, 60, 13, .12]]) { x.save(); x.translate(g.x + dx * s, g.y); x.rotate(t); const q = x.createLinearGradient(-w * s, 0, w * s, 0); q.addColorStop(0, g.c[0]); q.addColorStop(.5, g.c[0]); q.addColorStop(.52, g.c[1]); q.addColorStop(1, g.c[1]); x.fillStyle = q; x.beginPath(); x.moveTo(-w * s, 0); x.lineTo(-w * s, -h * s * .72); x.lineTo(0, -h * s); x.lineTo(w * s, -h * s * .72); x.lineTo(w * s, 0); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-w * s * .62, -h * s * .7, w * s * .24, h * s * .5); if (u > .02) { x.globalAlpha = u * .12; x.fillStyle = '#fff'; x.fill(); } x.restore(); } }
  function cap(c) { const s = c.s, h = ['#7df6e6', '#c9a6ff', '#8fd0ff'][c.c]; for (const [dx, k] of [[-13, .7], [12, .62], [0, 1]]) { const px = c.x + dx * s, top = c.y - 30 * k * s; x.strokeStyle = '#e8dcff'; x.lineWidth = 6 * k * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, c.y); x.lineTo(px, top); x.stroke(); x.fillStyle = h; x.beginPath(); x.ellipse(px, top, 16 * k * s, 14 * k * s, 0, Math.PI, 0); x.quadraticCurveTo(px, top + 6 * k * s, px - 16 * k * s, top); x.fill(); oval(px - 5 * k * s, top - 6 * k * s, 3 * k * s, 2 * k * s, 'rgba(255,255,255,.8)'); } }
  // Light follows you, and lingers on whatever you woke.
  function glowing(dt) {
    for (const g of cave.gems) { if (!g.on && Math.hypot(me.x - g.x, (me.y - g.y) * 1.3) < 135) { g.on = 1; K.sfx.beat(cave.gems.filter(q => q.on).length); const s = scr(g); K.puff(s.x, s.y - 50, 'star', 6); } g.k += (g.on - g.k) * Math.min(1, dt * 3.2); }
    for (const p of cave.members) { const near_ = Math.hypot(me.x - p.x, (me.y - p.y) * 1.2) < 205 || cave.gems.some(g => g.k > .5 && Math.hypot(g.x - p.x, g.y - p.y) < 150); p.lit = clamp((p.lit || 0) + (near_ ? 2.4 : -1.1) * dt, 0, 1); if (p.lit > .75 && !p.spied) { p.spied = true; K.jump(p.team[0]); K.sfx.hop(); if (p.friend) hello(p); goal(); } }
  }
  const dark_ = document.createElement('canvas'), dx_ = dark_.getContext('2d');
  function paintCave() {
    const c = cave, R = c.R, V = R * .72, D = [], L = cam.x - K.W / 2, U = cam.y - K.H * .5, on = (q, m = 150) => q.x > L - m && q.x < L + K.W + m && q.y > U - m && q.y < U + K.H + m * 1.4; x.fillStyle = '#150f36'; x.fillRect(0, 0, K.W, K.H); x.save(); x.translate(-L, -U);
    oval(650, 690, R * 1.09, V * 1.09, '#0d0926'); oval(650, 650, R * 1.05, V * 1.05, '#4b3f8f');
    x.save(); x.beginPath(); x.ellipse(650, 650, R * 1.05, V * 1.05, 0, 0, TAU); x.clip(); for (let i = Math.floor(L / 170); i <= (L + K.W) / 170; i++) for (let j = Math.floor(U / 120); j <= (U + K.H) / 120; j++) oval(i * 170 + (j % 2) * 85, j * 120, 112, 58, (i * 7 + j * 13) % 3 ? 'rgba(98,84,176,.55)' : 'rgba(66,56,134,.6)'); x.restore();
    for (const p of c.pools) { oval(p.x, p.y + 3, p.r + 16, p.r * .6 + 13, '#2b2468'); oval(p.x, p.y, p.r + 6, p.r * .6 + 5, '#7df6e6'); oval(p.x, p.y, p.r, p.r * .6, '#23a7b8'); oval(p.x + p.r * .1, p.y + p.r * .08, p.r * .72, p.r * .4, '#1c8fae'); }
    for (const r of rings) { const s = r.z * (K.still ? 30 : 16 + 34 * r.u); x.globalAlpha = r.a * (1 - r.u); x.strokeStyle = '#d6fff8'; x.lineWidth = 2.6 - r.u * 1.4; x.beginPath(); x.ellipse(r.x, r.y, s, s * .36, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1;
    for (const d of drops) D.push([d.y + 1, () => { x.fillStyle = '#c8fff6'; x.beginPath(); x.arc(d.x, d.y - d.h, d.r, 0, TAU); x.fill(); }]);
    // The walls: big soft rocks all around, with teeth of stone hanging from the ones at the back.
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + .07; if (Math.abs(a - TAU / 4) < .13 || Math.abs(a - TAU * .75) < .2) continue; const q = { x: 650 + Math.cos(a) * R * 1.07, y: 650 + Math.sin(a) * V * 1.07 }, k = 1 + (i * 7 % 5) * .13, back = Math.sin(a) < .1; if (!on(q, 230)) continue; D.push([back ? -999 + q.y * .01 : q.y + 60, () => { if (back) { ball(q.x, q.y - 60 * k, 96 * k, '#5b4aa6', '#241a58'); ball(q.x + 34 * k, q.y - 6, 62 * k, '#6a58b8', '#2c2068'); } else ball(q.x, q.y + 34, 84 * k, '#4b3c92', '#1b1446'); }]); }
    for (const g of c.gems) if (on(g)) D.push([g.y, () => gem(g)]); for (const p of c.caps) if (on(p)) D.push([p.y, () => cap(p)]);
    const door = { x: 650, y: 650 + V * .9 }; oval(door.x, door.y, 60, 29, '#8fd694'); ring(door.x, door.y, 60, ['#8fd694', '#b9f0a8', '#efffcf']); K.text('Meadow', door.x, door.y + 1, 14);
    places_.secretDoor(D, gate); people(D); D.sort((q, r) => q[0] - r[0]).forEach(d => d[1]()); x.restore();
    // Dark over everything, with holes where there is light.
    const w = Math.ceil(K.W / 2), h = Math.ceil(K.H / 2); if (dark_.width !== w || dark_.height !== h) { dark_.width = w; dark_.height = h; } dx_.setTransform(1, 0, 0, 1, 0, 0); dx_.globalCompositeOperation = 'source-over'; dx_.clearRect(0, 0, w, h); dx_.fillStyle = 'rgba(9,5,34,.94)'; dx_.fillRect(0, 0, w, h); dx_.globalCompositeOperation = 'destination-out'; dx_.setTransform(.5, 0, 0, .5, -L / 2, -U / 2);
    const hole = (px, py, r, a) => { const q = dx_.createRadialGradient(px, py, r * .15, px, py, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.55, `rgba(0,0,0,${a * .72})`); q.addColorStop(1, 'rgba(0,0,0,0)'); dx_.fillStyle = q; dx_.beginPath(); dx_.arc(px, py, r, 0, TAU); dx_.fill(); }, puls = K.still ? 1 : 1 + .03 * Math.sin(K.t * 2.1);
    hole(me.x, me.y - 40, 265 * puls, 1); hole(gate.x, gate.y - 50, 170 + 90 * gate.open, .55 + .3 * gate.hint + .15 * gate.open); hole(door.x, door.y - 20, 190, .9); for (const g of c.gems) if (on(g, 260)) hole(g.x, g.y - 38, 56 + 184 * g.k, .3 + .7 * g.k); for (const p of c.caps) if (on(p, 90)) hole(p.x, p.y - 22, 54 * p.s, .4); for (const p of c.pools) if (on(p, 260)) { dx_.save(); dx_.translate(0, p.y * .4); dx_.scale(1, .6); hole(p.x, p.y, p.r * 1.35, .62); dx_.restore(); } for (const p of c.members) if (p.lit > .01) hole(p.x, p.y - 44, 118, p.lit * .85);
    x.drawImage(dark_, 0, 0, w * 2, h * 2);
    x.save(); x.translate(-L, -U); gleam(me.x, me.y - 30, 250, '#ffdca855', .5); places_.secretGlow(gate, S); gleam(door.x, door.y - 20, 150, '#c8ffb088', .45); for (const g of c.gems) if (on(g, 260)) gleam(g.x, g.y - 40, 70 + 130 * g.k, g.c[1] + 'cc', (.14 + .42 * g.k) * (K.still ? 1 : .9 + .1 * Math.sin(K.t * 1.7 + g.i * 2))); for (const p of c.caps) if (on(p, 90)) gleam(p.x, p.y - 26, 52 * p.s, ['#2fd6c2', '#8a5af0', '#3f9fff'][p.c] + 'bb', .5); for (const p of c.pools) if (on(p, 260)) gleam(p.x, p.y, p.r * 1.3, '#1fb6b0aa', .5, .6);
    if (!K.still) for (const m of c.motes) { const px = m.x + Math.sin(K.t * .23 + m.i) * 46, py = m.y - 40 + Math.cos(K.t * .31 + m.i * 2) * 34; if (px > L && px < L + K.W && py > U && py < U + K.H) gleam(px, py, 7, m.i % 3 ? '#b8fff0ff' : '#ffe9a8ff', .3 + .45 * Math.max(0, Math.sin(K.t * .9 + m.i * 1.7))); }
    for (const p of c.members) p.team.slice(0, 2).forEach((v, i) => { if (v.wx !== undefined && p.lit < .98 && on({ x: v.wx, y: v.wy })) eyes(v, v.wx, v.wy, i ? S * .68 : S, 1 - p.lit); });
    x.restore();
  }
  // Seen from the meadow: a hole in a hill, with whoever is in there peeking out.
  const inCave = () => [...cave.members].sort((a, b_) => !!b_.friend - !!a.friend);
  const mouth = D => { places_.caveMouth(D, cave.x, cave.y, inCave()); D.push([cave.y + 46, () => K.text(cave.name, cave.x, cave.y + 44, 16)]); };

  /* Moving about */
  const scr = p => { const z = zoom(); return { x: (p.x - cam.x) * z + K.W / 2, y: (p.y - cam.y) * z + K.H * .5 }; };
  function walk(p, dt, v) { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); p.on = d > 8; if (p.on) { const s = Math.min(d / dt, v * clamp(d / 60, .35, 1)); p.x += dx / d * s * dt; p.y += dy / d * s * dt; p.gait = (p.gait || 0) + s * dt; if (Math.abs(dx) > 6) p.team[0].flip = dx > 0 ? -1 : 1; const l = p.trail[0]; if (!l || dist(l, p) > 9) { p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 80) p.trail.pop(); } }
    if (inside()) { const r = here.R * .94, q = Math.hypot((p.x - 650) / r, (p.y - 650) / (r * .72)); if (q > 1) { p.x = 650 + (p.x - 650) / q; p.y = 650 + (p.y - 650) / q; } here.block?.(p); } else { p.x = clamp(p.x, lo() + 70, hi() - 70); p.y = clamp(p.y, lo() + 130, hi() - 50); const hx = p.x - cave.x, hy = p.y - cave.y; if (known.has('cave') && Math.abs(hx) < 150 && hy < -4 && hy > -100) { if (hy > -40 && Math.abs(hx) < 110) p.y = cave.y - 4; else if (hy < -80) p.y = cave.y - 100; else p.x = cave.x + Math.sign(hx || 1) * 150; } } }
  const face = p => { p.tx = p.x; p.ty = p.y; if (p.awake) p.team[0].flip = me.x > p.x ? -1 : 1; };
  // What someone does next. Whoever you are with stands still and looks at you. Everyone else has a day of their own.
  function think(p, dt) {
    if (p.guide) { p.tx = p.guide.x; p.ty = p.guide.y; return; } if (inv?.p === p) return; if (p === near || p === deal?.p || p.waved || p.hail && dist(p, me) < 240) return face(p);
    if (p.going) { const l = lands.find(l => l.key === p.place && known.has(l.key)); if (here.land) { p.tx = 650; p.ty = 650 + here.R * .72 * .9; } else if (l) { p.tx = l.x; p.ty = l.y + 14; } else p.tx = p.x < M / 2 ? lo() - 200 : hi() + 200; return; }
    if (!p.awake) return face(p); if (p.words && p.asked_) return;
    if (here.land) { if (here.think?.(p, dt)) return; p.nook ||= p.nook_; p.wait -= dt; if (p.wait > 0) return; p.wait = rand(4, 11); if (p.friend && p.spied && dist(p, me) > 170 && dist(p, me) < 700) { p.tx = me.x + rand(-120, 120); p.ty = me.y + rand(-60, 90); } else if (!p.friend) { p.tx = p.nook.x + rand(-46, 46); p.ty = p.nook.y + rand(-24, 30); } return; }
    p.wait -= dt; if (p.wait > 0) return; if (p.lives) return stroll(p); p.wait = rand(2.5, 6.5); if (dist(p, me) > 420 && Math.random() < .6) { p.tx = me.x + rand(-200, 200); p.ty = me.y + rand(-150, 150); } else { p.tx = p.x + rand(-260, 260); p.ty = p.y + rand(-210, 210); }
  }

  /* Little splashes for anyone wading: a ring on the water and a few drops with each step, and a slow ring when they stand still. */
  let rings = [], drops = [];
  function wade(dt) {
    for (const p of open() ? [me, ...room()] : []) p.team.slice(0, 3).forEach((c, i) => {
      if (c.wx === undefined || !wet(c.wx, c.wy, -16)) { c.dip = null; return; } const z = i ? .68 : 1, was = c.dip, moved = was ? Math.hypot(c.wx - was.x, c.wy - was.y) : 99; if (was) was.t += dt; if (was && moved < 30 * z && (was.t < 1.7 || moved > 5)) return;
      const step_ = moved >= 30 * z; c.dip = { x: c.wx, y: c.wy, t: 0 }; rings.push({ x: c.wx, y: c.wy + 2, u: 0, z: z * (was ? 1 : 1.35), a: step_ ? .75 : .4 }); if (step_ && !K.still) for (let n = was ? 3 : 6; n--;) drops.push({ x: c.wx + rand(-16, 16) * z, y: c.wy, h: 2, vx: rand(-34, 34), vh: rand(55, 105) * z, r: rand(1.4, 2.8) * z });
    });
    for (const r of rings) r.u += dt / 1.1; for (const d of drops) { d.x += d.vx * dt; d.h += d.vh * dt; d.vh -= 330 * dt; } rings = rings.filter(r => r.u < 1).slice(-90); drops = drops.filter(d => d.h > 0).slice(-120);
  }

  /* Drawing */
  const ball = (px, py, r, a, c) => { const q = x.createRadialGradient(px - r * .3, py - r * .4, r * .1, px, py, r); q.addColorStop(0, a); q.addColorStop(1, c); x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }, oval = (px, py, w, h, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, w, h, 0, 0, TAU); x.fill(); };
  function plant(d, c1 = '#7fdc9a', c2 = '#2f9a74') { const s = d.s * (d.k === 'tree' ? 1.25 : .6); oval(d.x, d.y, 50 * s, 14 * s, 'rgba(20,60,50,.2)'); if (d.k === 'tree') { x.fillStyle = '#7a5148'; x.beginPath(); x.roundRect(d.x - 8 * s, d.y - 50 * s, 16 * s, 52 * s, 6); x.fill(); ball(d.x - 28 * s, d.y - 62 * s, 30 * s, c1, c2); ball(d.x + 28 * s, d.y - 64 * s, 32 * s, c1, c2); ball(d.x, d.y - 92 * s, 42 * s, c1, c2); } else { ball(d.x - 26 * s, d.y - 18 * s, 26 * s, c1, c2); ball(d.x + 26 * s, d.y - 18 * s, 28 * s, c1, c2); ball(d.x, d.y - 30 * s, 34 * s, c1, c2); } }
  const bloom = (px, py, s, c) => { for (let i = 0; i < 5; i++) { x.fillStyle = c; x.beginPath(); x.arc(px + Math.cos(i * 1.257) * 4.6 * s, py + Math.sin(i * 1.257) * 4.6 * s, 3.6 * s, 0, TAU); x.fill(); } x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(px, py, 3 * s, 0, TAU); x.fill(); };
  const ring = (px, py, r, hue, k = 1) => { for (let i = 0; i < 3; i++) { x.strokeStyle = ['#fff3b0', hue[2], hue[1]][i]; x.globalAlpha = (.95 - i * .25) * k; x.lineWidth = 8 - i * 2; x.beginPath(); x.ellipse(px, py, r + i * 9 + Math.sin(K.t * 2.4 + i) * 2, (r + i * 9) * .5, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; };
  function house(px, py, k) { oval(px, py + 8 * k, 92 * k, 26 * k, 'rgba(20,50,60,.22)'); const q = x.createRadialGradient(px - 30 * k, py - 90 * k, 8, px, py - 40 * k, 110 * k); q.addColorStop(0, '#fff9ea'); q.addColorStop(1, '#f3c9a4'); x.fillStyle = q; x.beginPath(); x.roundRect(px - 74 * k, py - 84 * k, 148 * k, 90 * k, 34 * k); x.fill(); const r = x.createLinearGradient(px, py - 170 * k, px, py - 66 * k); r.addColorStop(0, '#ff9dbb'); r.addColorStop(1, '#e2608f'); x.fillStyle = r; x.beginPath(); x.moveTo(px - 100 * k, py - 66 * k); x.quadraticCurveTo(px - 74 * k, py - 160 * k, px, py - 166 * k); x.quadraticCurveTo(px + 74 * k, py - 160 * k, px + 100 * k, py - 66 * k); x.quadraticCurveTo(px, py - 88 * k, px - 100 * k, py - 66 * k); x.fill(); for (const d of [-46, 46]) { oval(px + d * k, py - 46 * k, 15 * k, 15 * k, '#fff'); oval(px + d * k, py - 46 * k, 11 * k, 11 * k, '#ffd76a'); } x.fillStyle = '#8a52c8'; x.beginPath(); x.roundRect(px - 22 * k, py - 52 * k, 44 * k, 58 * k, [22 * k, 22 * k, 6 * k, 6 * k]); x.fill(); x.fillStyle = '#ffe9a8'; x.beginPath(); x.roundRect(px - 16 * k, py - 46 * k, 32 * k, 52 * k, [16 * k, 16 * k, 4 * k, 4 * k]); x.fill(); K.shape('heart', px, py - 116 * k, 11 * k, '#fff'); }
  const see = v => { const t = scr({ x: v.px, y: v.py }); return t.x > -110 && t.x < K.W + 110 && t.y > -40 && t.y < K.H + 150; };
  function dwellers(D) {
    for (const v of den.res) {
      if (v.egg) continue; if (v.px === undefined) { const a = rand(0, TAU), r = (den.goalR || den.R) * .86 * Math.sqrt(Math.random()); v.px = 650 + Math.cos(a) * r; v.py = 650 + Math.sin(a) * r * .72; } if ((v.roam = (v.roam || 0) - .016) < 0 || v.gx === undefined) { v.roam = rand(3, 9); const a = rand(0, TAU), r = rand(.25, .82); v.gx = 650 + Math.cos(a) * den.R * r; v.gy = 650 + Math.sin(a) * den.R * .72 * r; }
      const dx = v.gx - v.px, dy = v.gy - v.py, d = Math.hypot(dx, dy), held = sel?.v === v, nap = Sky.d > .6 && v.id % 2 === 0 && !held; if (d > 6 && !held) { v.px += dx / d * Math.min(.8, d); v.py += dy / d * Math.min(.8, d); v.flip = dx > 0 ? -1 : 1; } if (nap) { v.shut = .2; v.gx = v.px; v.gy = v.py; } if (!see(v)) continue;
      D.push([v.py, () => { if (nap) K.text('z', v.px + 24, v.py - S * .78 + Math.sin(K.t * 2 + v.ph) * 4, 16); x.globalAlpha = .5; oval(v.px, v.py, 30, 10, '#fff'); x.globalAlpha = 1; K.draw(v, v.px, v.py, S * .76, { lift: d > 6 && !held && !nap ? Math.abs(Math.sin(K.t * 7 + v.ph)) * 8 : 0, flat: 1, glow: held ? 'rgba(255,255,255,.95)' : null }); if (waiting(v)) { K.shape('dot', v.px + 26, v.py - S * .72, 24, '#ff5f94'); K.text('!', v.px + 26, v.py - S * .72 + 1, 18, { edge: 0 }); } }]);
    }
  }
  const seenAt = p => here.wet ? p.va ?? 1 : 1;   // only the lake shows a reflection before its owner
  function people(D) { drawLeaving(D); drawLight(D);
    for (const p of [me, ...folk()]) { const s = scr(p); p.sx = s.x; p.sy = s.y; if (s.x < -200 || s.x > K.W + 200 || s.y < -120 || s.y > K.H + 220) continue; const out = !p.me && !p.awake;
      p.team.slice(0, p.me ? 5 : 3).forEach((c, i) => { const f = i ? p.trail[Math.min(p.trail.length - 1, i * 6 - 1)] : p, home = { x: p.x + (i % 2 ? 1 : -1) * (36 + i * 12), y: p.y - 16 - i * 7 }, big_ = grown_(p), q = i ? c.sit || (big_ > .15 && !p.on ? pose(p, i) : f && dist(f, p) > 30 ? f : home) : p; if (i) { c.wx = lerp(c.wx ?? q.x, q.x, .12); c.wy = lerp(c.wy ?? q.y, q.y, .12); c.flip = p.team[0].flip; } else { c.wx = p.x; c.wy = p.y; } if (out) c.shut = .2; const z = i ? S * (.68 + .32 * big_) : S, g = p.on ? Math.abs(Math.sin(p.gait / 26 + i * .8)) * 13 : 0;
        D.push([c.wy + (i ? 0 : .5), () => { const deep = here.key === 'snow' ? c.dunk || 0 : 0; if (!i && deep < .5) { x.globalAlpha = .55 * seenAt(p); oval(p.x, p.y, z * .42, z * .15, p.me ? '#fff' : p.col); x.globalAlpha = 1; } const o_ = { lift: g + (c.fl || 0), tilt: c.tl || 0, shear: c.sh || 0, a: seenAt(p) * (1 - .8 * aside(p)), flat: (!i || c.fl > 2 || seenAt(p) < .9 || here.wet) && 1, glow: c.dipped ? 'rgba(110,235,255,.7)' : sel?.v === c ? 'rgba(255,255,255,.95)' : null }; deep > .03 ? places_.dip(c, z, deep, o_) : K.draw(c, c.wx, c.wy, z, o_); if (!i && p.me && p.hi > K.t) { const k = Math.min(1, (p.hi - K.t) * 3); x.globalAlpha = k; K.pill(p.x + S * .42, p.y - S * 1.02, 46, 30, '#fff', 15); K.text('Hi!', p.x + S * .42, p.y - S * 1.02 + 1, 15, { edge: 0, col: '#33234f' }); x.globalAlpha = 1; } if (out && !i) K.text('z', p.x + 30, p.y - S * .95 + Math.sin(K.t * 2) * 5, 20); }]); });
      if (!aside(p) && !p.me && (here !== cave || p.lit > .5) && seenAt(p) > .5 && !(here.key === 'snow' && !p.out)) D.push([p.y + 60, () => { const close = p === near || p === deal?.p, n = close ? p.name : K.short(p.name), y = p.y + 17; K.text(n, p.x, y, 13, out ? { col: '#ddd2f5' } : {}); const w = K.width(n, 13) / 2 + 12; if (p.bond) K.shape('heart', p.x + w, y - 1, 5.5, '#ff5f94'); }]); }
  }
  function paintMeadow() {
    const L = cam.x - K.W / 2, U = cam.y - K.H * .5, D = [], see = (px, py, m = 140) => px > L - m && px < L + K.W + m && py > U - m && py < U + K.H + m * 1.6; x.fillStyle = '#8fd694'; x.fillRect(0, 0, K.W, K.H); x.save(); x.translate(-L, -U);
    for (let i = Math.floor(L / 190); i <= (L + K.W) / 190; i++) for (let j = Math.floor(U / 150); j <= (U + K.H) / 150; j++) oval(i * 190 + (j % 2) * 95, j * 150, 128, 74, (i * 7 + j * 13) % 3 ? 'rgba(120,205,130,.55)' : 'rgba(170,230,150,.5)');
    for (const p of ponds) { oval(p.x, p.y, p.r + 14, p.r * .6 + 12, '#7ad0d8'); oval(p.x, p.y, p.r, p.r * .6, '#5db9ec'); oval(p.x - p.r * .3, p.y - p.r * .2, p.r * .4, p.r * .1, 'rgba(255,255,255,.3)'); if (Sky.d > .05) for (let i = 0; i < 16; i++) { const a = i * 2.4, k = Math.sqrt((i + .5) / 16) * .9; x.globalAlpha = Sky.d * (.4 + .5 * Math.abs(Math.sin(K.t + i * 2))); oval(p.x + Math.cos(a) * p.r * k, p.y + Math.sin(a) * p.r * .6 * k, 2, 1.7, '#fff'); } x.globalAlpha = 1; }
    for (const r of rings) { const s = r.z * (K.still ? 30 : 16 + 34 * r.u); x.globalAlpha = r.a * (1 - r.u); x.strokeStyle = '#e9fbff'; x.lineWidth = 2.6 - r.u * 1.4; x.beginPath(); x.ellipse(r.x, r.y, s, s * .36, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1;
    for (const d of drops) if (see(d.x, d.y)) D.push([d.y + 1, () => { x.globalAlpha = .85; x.fillStyle = '#dff6ff'; x.beginPath(); x.arc(d.x, d.y - d.h, d.r, 0, TAU); x.fill(); x.globalAlpha = 1; }]);
    for (const l of lands.filter(l => known.has(l.key))) { const D2 = [], up = l.up ?? 1, wrap = f => { if (up > .999) return f(); if (up < .02) return; x.save(); x.translate(l.x, l.y + 10); x.scale(up, up); x.translate(-l.x, -l.y - 10); f(); x.restore(); }; if (!see(l.x, l.y, 300)) continue; wrap(() => l === cave ? mouth(D2) : l.mouth(D2, [...l.members].sort((a, c) => !!c.friend - !!a.friend))); if (l !== cave) D2.push([l.y + 46, () => K.text(l.name, l.x, l.y + 44, 16)]); D.push(...D2.map(([y, f]) => [y, () => wrap(f)])); } D.push([den.y + 6, () => { house(den.x, den.y, 1.15); K.text('Home', den.x, den.y + 34, 16); }]);
    for (const d of deco) { if (!see(d.x, d.y) || lands.some(l => known.has(l.key) && (l.up ?? 1) > .3 && Math.abs(d.x - l.x) < (d.k === 'tree' ? 300 : 215) && d.y > l.y - 215 && d.y < l.y + (d.k === 'tree' ? 330 : 170)) || (Math.abs(d.x - den.x) < 175 && d.y > den.y - 190 && d.y < den.y + 150)) continue; d.k === 'flower' ? bloom(d.x, d.y, d.s, d.c) : D.push([d.y, () => { if (d.k === 'tree' && [me, ...folk()].some(p => Math.abs(p.x - d.x) < 105 && d.y > p.y && d.y - p.y < 165)) x.globalAlpha = .35; plant(d); x.globalAlpha = 1; }]); }
    people(D); D.sort((q, r) => q[0] - r[0]).forEach(d => d[1]());
    places_.gold();
    if (Sky.d > .02) { const l = [[me.x, me.y - 40, 235, .85], [den.x, den.y - 40, 190, .9]]; for (const c of lands) if (known.has(c.key)) l.push([c.x, c.y - 40, 210, .8]); l.push(...stars_); for (const p of meadow.folk) l.push([p.x, p.y - 36, 115, .6]); places_.dusk('#0f1656', .6 * Sky.d, l); for (const d of [-53, 53]) gleam(den.x + d, den.y - 53, 62, '#ffc45acc', .6 * Sky.d); gleam(den.x, den.y - 10, 90, '#ffb85a99', .5 * Sky.d, .7);
      for (let i = Math.floor(L / 120); i <= (L + K.W) / 120; i++) for (let j = Math.floor(U / 130); j <= (U + K.H) / 130; j++) { const n = Math.abs(i * 73 + j * 151); if (n % 5 > 1) continue; gleam(i * 120 + n % 90 + Math.sin(K.t * .5 + n) * 36, j * 130 + n % 70 + Math.cos(K.t * .6 + n * 2) * 24, 13, '#e4ff7aee', Sky.d * Math.max(0, Math.sin(K.t * 1.2 + n))); } }
    if (nest) { K.pill(den.x + 9, den.y + 64, 92, 32, '#fffaf4', 16); K.draw(nest.egg, den.x - 24, den.y + 78, 27, { flat: 1 }); K.text(ripe() ? 'Ready!' : left_(), den.x + 20, den.y + 65, 15, { edge: 0, col: ripe() ? '#e0407a' : '#33234f' }); } x.restore();
  }
  // The yard: everyone you have hatched, with the house at the back. The nests are inside.
  function paintYard() {
    const c = den, h = DAY(), q = x.createLinearGradient(0, 0, 0, K.H); q.addColorStop(0, h[0]); q.addColorStop(.6, h[1]); q.addColorStop(1, h[2]); x.fillStyle = q; x.fillRect(0, 0, K.W, K.H); for (let i = 0; i < 40; i++) { x.globalAlpha = .35 + .35 * Math.sin(K.t * 1.3 + i * 2); K.shape('dot', (i * 173 - cam.x * .12 + 4000) % K.W, (i * 97 - cam.y * .12 + 4000) % K.H, 1.6 + i % 3, '#fff'); } x.globalAlpha = 1;
    const D = [], R = c.R, V = R * .72, at = (a, k) => ({ x: 650 + Math.cos(a) * R * k, y: 650 + Math.sin(a) * V * k }); x.save(); x.translate(K.W / 2 - cam.x, K.H * .5 - cam.y);
    oval(650, 650 + 46, R * 1.06, V * 1.08, 'rgba(30,20,70,.35)'); oval(650, 650 + 26, R * 1.07, V * 1.07, h[4]); oval(650, 650, R * 1.07, V * 1.07, h[3]); oval(650, 640, R * .82, V * .8, 'rgba(255,255,255,.13)');
    for (let i = 0; i < 36 * Math.min(6, (R / 330) ** 2); i++) { const p = at(i * 2.39996 + Math.sin(i * 7.1), .97 * Math.sqrt((i * 37 % 101) / 101)); if (see({ px: p.x, py: p.y })) bloom(p.x, p.y, .9, ['#ff9ec2', '#ffd36b', '#d3b0ff', '#fff'][i % 4]); }
    const nt = Math.round((6) * Math.max(1, R / 400)); for (let i = 0; i <= nt; i++) { const a = Math.PI * (1.04 + i * .92 / nt), p = at(a, 1); D.push([p.y, () => plant({ ...p, k: i % 2 ? 'bush' : 'tree', s: 1 + (i % 3) * .12 }, i % 3 ? '#9fe8b0' : '#ffc4e0', i % 3 ? '#2f9a80' : '#c0609a')]); }
    const door = { x: 650, y: 650 + V * .9 }; oval(door.x, door.y, 58, 28, '#8fd694'); ring(door.x, door.y, 58, h); K.text('Meadow', door.x, door.y + 1, 14);
    D.push([650 - V * .86, () => house(650, 650 - V * .86, 1.5)]);
    dwellers(D); people(D); D.sort((q_, r) => q_[0] - r[0]).forEach(d => d[1]()); places_.gold(.7); if (Sky.d > .02) { const l = [[me.x, me.y - 40, 240, .9], [door.x, door.y - 10, 150, .8], [650, 650 - V * .86, 260, .9]]; places_.dusk('#120f4a', .3 * Sky.d, l); } x.restore();
  }
  const places_ = Places.attach({ K, me, nests: D => drawNests(D), grown: p => grown_(p), ball, oval, plant, bloom, ring, eyes, gleam, hello, gem, cap, people, put, goal, get cam() { return cam; }, get S() { return S; }, get here() { return here; }, ripple: (px, py, z) => rings.push({ x: px, y: py + 2, u: 0, z, a: .9 }), wet(D) { for (const r of rings) { const s = r.z * (K.still ? 30 : 16 + 34 * r.u); x.globalAlpha = r.a * (1 - r.u); x.strokeStyle = '#fff'; x.lineWidth = 2.6 - r.u * 1.4; x.beginPath(); x.ellipse(r.x, r.y, s, s * .36, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; } }), lands = [cave, ...places_.all]; places_.homes(cave, HOMES);

  const grove = places_.grove, inn = places_.inn, gate = { x: 650, y: 168, open: 0, a: 0, b: 0, me: null, pal: null, hint: 0, found: false, near: false };
  const WAY = { lake: ['I\'m off to the lake.', 'Come along?'], cave: ['Ever seen the cave glow?', 'I\'ll show you.'], snow: ['I know a warm spring', 'up in the snow. Come?'] };
  let told_ = 0, inv = null, invited = null, peopled = false, nextHail = 6, opening = false, glowSaid = 0, came = 0, closed = '';
  const saying = (p, words, s = 4) => { p.words = [].concat(words); p.until = K.t + s; }, beside = (p, d = 96) => { const s = p.x > me.x ? 1 : -1; p.tx = me.x + s * d; p.ty = me.y + 6; };
  // Ignoring a wave is fine. Walk off, or just wait: the hand goes down, they never follow or wave again, and they stay around so you can wave first whenever you like.
  let snubs = 0; const letGo = p => { p.waved = 0; p.wt = 0; p.reached = false; p.run = 0; p.wait = rand(1.5, 3); p.tx = p.x; p.ty = p.y; snubs++; nextHail = K.t + 50 + Math.min(snubs, 4) * 40; goal(); bar(); };
  // Meeting someone: the camera moves in on both groups and everyone stands at their true size. It eases back when you walk off.
  let partner = null, close = 0; const zoom = () => K.still ? 1 : 1 + .24 * close * close * (3 - 2 * close), ease_ = () => close * close * (3 - 2 * close);
  function meeting(dt) {
    const near_ = (p, d = 190) => p && here !== den && folk().includes(p) && dist(p, me) < d, w = waves()[0], h = room_().find(p => p.hail), g = room_().find(p => p.glad > K.t);
    const p = opening || leading() || gate.near && here === cave && !deal ? null : [deal?.p, inv?.at === 'ask' && inv.p, sel?.here && sel.p, h, g, w?.reached && w].find(p => near_(p)); if (p) partner = p; close = clamp(close + (p ? 2.2 : -2.6) * dt, 0, 1); if (!close) partner = null; giveRoom(); }
  // Whoever you meet has you to themselves: everyone else nearby fades back, steps away, and can't be tapped by mistake.
  const aside = p => partner && p !== me && p !== partner && dist(p, me) < 420 ? ease_() : 0;
  function giveRoom() {
    const l = folk().filter(p => p !== partner && p !== near && p !== inv?.p && !p.guide && !p.waved); if (here === grove || here === den) return;
    for (const p of l) { if (partner && close > .25 && dist(p, me) < 290 && dist(p, { x: p.tx ?? p.x, y: p.ty ?? p.y }) < 30) { const mx = (me.x + partner.x) / 2, my = (me.y + partner.y) / 2, a = Math.atan2(p.y - my, p.x - mx) + rand(-.3, .3); p.visit = null; p.tx = mx + Math.cos(a) * 340; p.ty = my + Math.sin(a) * 340; if (here === meadow) { p.tx = clamp(p.tx, lo() + 90, hi() - 90); p.ty = clamp(p.ty, lo() + 150, hi() - 70); } p.run = 130; p.wait = 5; } else if (p.run === 130 && !(partner && close > .25)) p.run = 0; }
  }
  const room_ = () => here === den ? [] : folk(), grown_ = p => partner && (p === me || p === partner) ? ease_() : 0;
  // Where a follower stands while two groups meet: behind their leader and to the outside, like a family photo.
  const pose = (p, i) => { const o = p === me ? partner : me, d = p.x === o.x ? (p === me ? -1 : 1) : Math.sign(p.x - o.x); return [{ x: p.x + d * 55, y: p.y - 34 }, { x: p.x + d * 8, y: p.y - 90 }, { x: p.x + d * 70, y: p.y - 100 }, { x: p.x + d * 44, y: p.y - 112 }][Math.min(3, i - 1)]; };
  const both = (a, o) => a.g.species === o.g.species ? `Two ${a.g.species}s` : `${a.g.species} and ${o.g.species}`;

  /* The nest room, inside your home. Every creature that found a match sits here with its egg, five real minutes each, as many as you like (COL-016). */
  const NEST = 300e3, nests = []; let nest = null, leaving = [], opened = false, eggPress = null;
  const wait_ = n => n ? Math.max(0, n.due - Date.now()) : 0, clock_ = n => { const s = Math.ceil(wait_(n) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, due = () => wait_(nest), ripe = () => !!nest && !due(), left_ = () => clock_(nest);
  const innSpot = i => ({ x: nests.length < 2 ? 650 : 650 + (i % 2 ? 96 : -96), y: 650 - inn.V * .56 + Math.floor(i / 2) * 142 });
  const fitInn = () => { const rows = Math.ceil(nests.length / 2); inn.V = Math.max(262, ((rows - 1) * 142 + 150) / 1.44); inn.R = inn.V / .72; }; fitInn();
  const free = () => [...me.team, ...den.res].filter(c => !c.egg);
  /* Matching (BRD-014, BRD-015). You play as one of your creatures and look through the creatures of everyone you have waved with. Both have to pick each other. A pass is never shown to anyone. */
  let as = null; const deck = () => live.deck(as);
  function deckSheet() {
    const l = [...free()].sort((q, r) => live.picked(r) - live.picked(q)); if (!l.includes(as)) as = l[0]; const d = deck(), [c, u] = d.cards, face = ({ o, p, back }) => `<figure>${Art.creature(o.g)}</figure><b>${o.g.species}</b><span>${K.short(p.name)}'s${p.bond && !p.lives ? ' <i>Your friend</i>' : ''}</span>${back ? '<strong>Picked you!</strong>' : ''}<small>${K.looks(o).slice(0, 4).map(k => `<em>${k.name}</em>`).join('')}</small>`, name = as.g.species;
    const none = !d.ready ? '<p>Looking around</p>' : d.last ? `<p>${name} is your only one, so keep each other company for now.</p>` : `<p>${d.seen ? 'That\'s everyone for now.' : `Nobody from the ${as.g.genus} family yet. Wave to more people!`}</p>`;
    return `<div class="as"><span>Playing as${rested(as) ? '' : ` <small>${name} is resting, ${K.minutes(as.ready_at - Date.now())}. Picks are kept</small>`}</span><div class="strip">${l.map(v => th(v, 'as:' + v.id, v === as).replace('</button>', live.picked(v) ? '<i>♥</i></button>' : '</button>')).join('')}</div></div><div class="pile">${c ? `${u ? `<article class="under">${face(u)}</article>` : ''}<article id="card">${face(c)}<s class="yes">Pick</s><s class="no">Next</s></article>` : none}</div><div class="mine" id="mine">${Art.creature(as.g)}</div><div class="row">${c ? b('swipe:0', 'Next') + b('swipe:1', 'Pick', 'go') : ''}</div>${b('shut', '✕', 'x')}`;
  }
  const matchSheet = s => `<div class="both"><div>${Art.creature(s.a.g, { face: 'happy' })}<b>${s.a.g.species}</b></div><div>${Art.creature(s.o.g, { face: 'happy' })}<b>${K.short(s.p.name)}'s ${s.o.g.species}</b></div></div><h2>You picked each other!</h2><p>${s.a.g.species} is off home to sit on an egg.</p><div class="row">${free().length > 1 ? b('deck', 'Keep looking') : ''}${b('shut', 'Yay!', 'go')}</div>`;
  const eggSheet = ({ n }) => `<h2>${n.a && n.o ? both(n.a, n.o) : 'Your egg'}</h2>${n.a && n.o ? `<div class="cols fam"><div>${pic(n.a)}<b>Your ${n.a.g.species}</b></div><div>${pic(n.o)}<b>Their ${n.o.g.species}</b></div></div>` : ''}<p id="eta">${wait_(n) ? `Hatches in ${clock_(n)}` : 'Ready to hatch!'}</p><div class="row">${b('shut', 'Close', 'go')}</div>`;
  function wireDeck() {   // drag the card: right to pick, left for the next one
    const c = $('card'); if (!c) return; let x0 = null, dx = 0; const lay = () => { c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.style.setProperty('--y', clamp(dx / 90, 0, 1)); c.style.setProperty('--n', clamp(-dx / 90, 0, 1)); };
    c.onpointerdown = e => { x0 = e.clientX; c.style.transition = 'none'; try { c.setPointerCapture(e.pointerId); } catch {} }; c.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; lay(); }; c.onpointerup = c.onpointercancel = () => { if (x0 === null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 84) on.swipe(dx > 0 ? 1 : 0); else { dx = 0; lay(); } };
  }
  // Whoever found a match walks home on its own.
  const homeward = a => { const from = a.was; if (here !== meadow || from?.x === undefined) return; const d = Math.hypot(den.x - from.x, den.y + 30 - from.y) || 1; leaving.push({ c: a, ...from, dx: (den.x - from.x) / d, dy: (den.y + 30 - from.y) / d, far: d, t: 0, i: 0 }); };
  async function swipe(yes) {
    const c = $('card'), a = as, q = deck().cards[0]; if (!q || !c || c.dataset.gone) return; c.dataset.gone = 1; c.style.transition = 'transform .26s ease-in, opacity .26s'; c.style.transform = `translateX(${yes ? 420 : -420}px) rotate(${yes ? 24 : -24}deg)`; c.style.opacity = 0;
    if (yes) { K.sfx.beat(4); $('mine')?.classList.add('hop'); } else K.sfx.hop(); const answer = live.choose(a, q, yes); await K.wait(270); const won = q.back && yes ? await answer : null; if (!won && sheet?.k === 'deck') show(sheet);
    if (await answer) { K.sfx.win(); as = null; show({ k: 'matched', a, o: q.o, p: q.p }); }
  }

  /* Friends: real ones first, then neighbors you have swapped or matched with. Each has a page with the creatures they have now. It has to work for dozens (ENC-045). */
  let look_ = ''; const whereIs = p => !p.awake ? 'Away right now' : p.lives ? room().includes(p) && here !== den ? 'Here now' : 'Lives in Odd Acre' : grove.sid && grove.members.includes(p) && p.inside ? `In ${grove.name}` : lands.find(l => l.key === p.place)?.name || 'Playing now';
  function rowsOf() {
    const q = look_.trim().toLowerCase(), l = friends.filter(p => !q || p.name.toLowerCase().includes(q) || (p.kinds || []).some(k => k.toLowerCase().includes(q)) || p.team.some(o => o.g.species.toLowerCase().includes(q))), row = p => `<button type="button" class="pr" data-a="pal:${p.sid}">${pic(p.team[0])}<span>${p.name}<small>${whereIs(p)}</small></span>${p.mates ? `<i>${p.mates} can match</i>` : ''}</button>`, part = (t, l) => l.length ? `<h4>${t}</h4>${l.map(row).join('')}` : ''; return part('Real friends', l.filter(p => !p.lives)) + part('Neighbors', l.filter(p => p.lives)) || '<p>Nobody by that name.</p>';
  }
  const palsList = () => friends.length ? `${friends.length > 6 ? `<input class="find" id="find_" type="search" placeholder="Find a friend or creature" aria-label="Find a friend or creature" autocomplete="off" value="${look_.replace(/[&<>"]/g, '')}">` : ''}<div class="list" id="list">${rowsOf()}</div>` : '<p>Swap or match with someone, and they\'ll be here.</p>';
  const wirePals = () => { const e = $('find_'); if (e) e.oninput = () => { look_ = e.value; $('list').innerHTML = rowsOf(); }; };
  const palSheet = s => { const o = s.o && s.all?.includes(s.o) ? s.o : null, mates = o && !o.nesting && free().some(a => a.g.genus === o.g.genus) && open(), ways = live.ways(s.p); return `<h2>${s.p.name}</h2><p>${whereIs(s.p)}</p>${ways.length ? `<div class="row">${ways.map(w => b(w[0], w[1], 'go')).join('')}</div>` : ''}<div class="team">${s.all ? s.all.map(c => `<button type="button" class="th" data-a="their:${c.id}" aria-pressed="${c === o}">${pic(c)}${c.g.species}${c.nesting ? '<small>nesting</small>' : ''}</button>`).join('') : '<p>One moment</p>'}</div><div class="row">${o ? o.nesting ? '<p>Busy with an egg right now.</p>' : `${o.heirloom ? '' : b('swapfor', 'Swap')}${mates ? b('meet', 'Match', 'go') : ''}` || '<p>This one always stays theirs.</p>' : '<p>Tap one to swap or match.</p>'}</div><div class="row">${b('pals_', 'Back')}${b('bye', 'Say goodbye', 'quiet')}</div>`; };
  const swapSheet = s => `<h2>Swap for ${s.o.g.species}</h2><p>Which one would you give ${K.short(s.p.name)}?</p><div class="team">${live.spare().map(c => `<button type="button" class="th" data-a="give:${c.id}" aria-pressed="${c === s.a}">${pic(c)}${c.g.species}</button>`).join('') || '<p>You need another one to swap.</p>'}</div><div class="row">${b('pal:' + s.p.sid, 'Back')}${b('askswap', 'Ask', 'go', s.a ? '' : 'disabled')}</div>`;
  const byeSheet = s => `<h2>Say goodbye?</h2><p>${s.p.name} won't be told.</p><div class="row">${b('unfriend', 'Stop being friends')}${b('block', 'Never see them again')}</div><div class="row">${b('pal:' + s.p.sid, 'Stay friends', 'go')}</div>`;
  const doorSheet = () => `<h2>Which grove?</h2><div class="rooms">${live.groves().map(g => b('enter_:' + g.id, `<b>${g.name}</b><small>${g.people} ${g.people > 1 ? 'friends' : 'friend'}</small>`)).join('')}</div><div class="row">${b('shut', 'Not now')}</div>`;

  // Touch the egg and it hatches right there. Hold it, or touch it early, to see both parents.
  const eggAt = (i = 0) => scr({ x: innSpot(i).x + 25, y: innSpot(i).y - S * .26 }), onEgg = p => { if (here !== inn || busy) return false; const i = nests.findIndex((n, i) => { const s = innSpot(i), q = scr(s); return Math.hypot(p.x - q.x, (p.y - q.y + S * .36) * .9) < 78; }); if (i < 0) return false; eggPress = { n: nests[i], t: K.t }; return true; };
  const letEgg = () => { if (!eggPress) return; const { n } = eggPress; eggPress = null; if (!wait_(n)) hatchNest(n); else { n.nudge = K.t; n.a && K.cheer(n.a); K.sfx.hop(); show({ k: 'egg', n }); } };
  async function hatchNest(n) {
    if (busy || wait_(n)) return; busy = true; hold = null; me.tx = me.x; me.ty = me.y; bar(); goal(); if (!await live.ripen(n)) { busy = false; bar(); return; } const { a, v: u } = n, moon = !!u.g.moon; n.h = n.open = n.out = 0; n.going = true; K.to(n, { h: 1 }, 1150); for (let i = 0; i < 4; i++) K.after(i * 260, () => K.sfx.beat(i + 1)); await K.wait(1150);
    K.sfx.win(); const i = nests.indexOf(n), c = eggAt(i), at = innSpot(i); K.puff(c.x, c.y, 'star', moon ? 14 : 9); K.after(140, () => K.puff(c.x, c.y - 20, 'star', 6)); [a, me.team[0]].forEach(c => c && K.cheer(c)); K.to(n, { open: 1 }, 620, 'back'); K.toast(`${u.g.species}!`); await K.wait(1200); K.sfx.hop(); K.to(n, { out: 1 }, 520, 'back'); await K.wait(300); K.cheer(u); K.toast(moon ? 'Only the grove makes these' : n.o ? 'They got one too' : 'This one is yours'); await K.wait(1500);
    for (const c of [u, a]) if (c) c.px = c.py = c.gx = undefined; nests.splice(nests.indexOf(n), 1); fitInn(); live.hatched(n); K.toast(`${u.g.species} is in the yard`); busy = false; goal(); bar();
  }
  function nesting(dt) {
    nest = [...nests].sort((q, r) => q.due - r.due)[0] || null; for (const l of leaving) { l.t += dt; const v = clamp((l.t - .2) * 2, 0, 1) * 150; l.x += l.dx * v * dt; l.y += l.dy * v * dt; l.c.flip = l.dx > 0 ? -1 : 1; K.live(l.c, dt); } leaving = leaving.filter(l => l.t < 3 && l.t * 150 < l.far + 90);
    if (eggPress && K.t - eggPress.t > HOLD) { const { n } = eggPress; eggPress = null; K.sfx.pop(); show({ k: 'egg', n }); } if (sheet?.k === 'egg' && $('eta')) $('eta').textContent = wait_(sheet.n) ? `Hatches in ${clock_(sheet.n)}` : 'Ready to hatch!';
    for (const n of nests) { [n.a, n.v].forEach(c => c && K.live(c, dt)); if (!wait_(n) && !n.told && !busy && !sheet && !opening) { n.told = true; K.sfx.win(); if (here !== inn) K.toast('An egg is ready at home'); goal(); } }
    if (here === den && !busy && Math.hypot(me.x - 650, (me.y - (650 - den.R * .72 * .86) - 34) * 1.2) < 44) go(inn);
    const show_ = step === 'done' && here !== den && here !== inn && friends.length && !busy && !sheet && !deal && !sel && !opening && !inv && !Look.on && !$('ui').innerHTML; if ($('find').hidden === !!show_) $('find').hidden = !show_; $('find').classList.toggle('new', !opened || live.anyPicked());
  }
  const twigs = Array.from({ length: 40 }, (_, i) => ({ a: i * 2.39996, r: .8 + (i * 7 % 10) / 34, l: .34 + (i * 5 % 7) * .05, y: (i * 11 % 9) - 2, c: ['#a87545', '#c79660', '#8d5f39', '#dcb27c'][i % 4], w: 3.500 + i % 3 }));
  const drawNests = D => nests.forEach((n, i) => oneNest(D, n, innSpot(i)));
  function oneNest(D, n, at) {
    const { x: nx, y: ny } = at, W = 66, H = 25, wake = !wait_(n), ex = nx + 25, rim = front => { for (const t of twigs) { const s = Math.sin(t.a); if ((s > -.05) !== front) continue; x.strokeStyle = t.c; x.lineWidth = t.w; x.lineCap = 'round'; x.beginPath(); x.ellipse(nx, ny + t.y - (front ? 3 : 8), W * t.r, H * t.r, 0, t.a - t.l, t.a + t.l); x.stroke(); } };
    D.push([ny - 3, () => { if (n.v.g.moon) gleam(ex, ny - 20, 150, '#4fe6ffaa', .55 + .15 * Math.sin(K.t * 1.6), .7); oval(nx, ny + 11, 86, 26, 'rgba(60,20,30,.25)'); oval(nx, ny + 2, W + 9, H + 8, '#7a5230'); oval(nx, ny - 5, W - 5, H - 5, '#5a3a22'); rim(false); oval(nx, ny - 6, W - 12, H - 9, '#f6e6c4'); }]);
    D.push([ny - 2, () => { if (!n.a) return; n.a.flip = -1; if (!wake && Math.sin(K.t * .37 + n.a.ph) > -.35) n.a.shut = .15; K.draw(n.a, nx - 25, ny - 1, S * .92, { flat: 1 }); }]); const ez = S * .6, mid = ny + 3 - ez * .46, zig = () => { for (let i = 0; i <= 8; i++) x.lineTo(ex - ez * .5 + ez * i / 8, mid + (i % 2 ? 5 : -5)); };
    D.push([ny - 1, () => {
      const h = n.h || 0, op = n.open || 0, out = Math.min(1, n.out || 0), nud = Math.max(0, 1 - (K.t - (n.nudge ?? -9)) * 2.5), wob = K.still ? 0 : h ? Math.sin(K.t * 38) * .1 * (h < 1 ? .4 + h : 0) : nud ? Math.sin(K.t * 26) * .1 * nud : wake ? Math.sin(K.t * 17 + nx) * .09 * Math.max(0, Math.sin(K.t * 2.3 + nx)) : 0, eg = a => K.draw(n.egg, ex, ny + 3, ez, { flat: 1, tilt: wob, a, glow: op ? null : n.v.g.moon ? 'rgba(120,240,255,.8)' : wake ? 'rgba(255,244,180,.9)' : null });
      if (!op) { eg(1); if (h > .1) { x.save(); x.translate(ex, ny + 3); x.rotate(wob); x.translate(-ex, -ny - 3); x.beginPath(); x.rect(ex - ez * .5, ny - ez, ez * h, ez * 1.1); x.clip(); x.lineJoin = 'round'; for (const [w, c] of [[5, 'rgba(255,255,255,.8)'], [2.500, '#6b4a5e']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 1; i <= 7; i++) x.lineTo(ex - ez * .4 + ez * .8 * i / 8, mid + (i % 2 ? 5 : -5)); x.stroke(); } x.restore(); } return; }
      const k = Math.max(.05, op); K.draw(n.v, ex + out * 6, ny - 2 - Math.sin(Math.min(1, k) * Math.PI) * 24 - out * 6, S * (.35 + .5 * k), { flat: 1 }); x.save(); x.beginPath(); zig(); x.lineTo(ex + ez, ny + 40); x.lineTo(ex - ez, ny + 40); x.closePath(); x.clip(); x.translate(0, 8 * Math.min(1, op) + 14 * out); if (out < .97) eg(1 - out); x.restore();
      const f = Math.min(1, op); if (f < .98) { x.save(); x.globalAlpha = 1 - f; x.translate(ex + f * 52, ny - f * 90); x.rotate(f * 1.5); x.translate(-ex, -ny); x.beginPath(); zig(); x.lineTo(ex + ez, ny - ez * 1.3); x.lineTo(ex - ez, ny - ez * 1.3); x.closePath(); x.clip(); eg(1 - f); x.restore(); }
    }]); D.push([ny + 1, () => rim(true)]); if (!n.going) D.push([ny + 40, () => { K.pill(nx, ny + 33, 70, 26, '#fffaf4', 13); K.text(wake ? 'Ready!' : clock_(n), nx, ny + 34, 14, { edge: 0, col: wake ? '#e0407a' : '#33234f' }); }]);
  }
  const drawLeaving = D => leaving.forEach(l => D.push([l.y, () => K.draw(l.c, l.x, l.y, S * .95, { lift: Math.abs(Math.sin(l.t * 9 + l.i)) * 10, a: clamp((3 - l.t) * 1.6, 0, 1) })]));
  // Seen from the meadow: the way home shows how the first egg is doing.
  function homeBadge(px, py) { if (!nest) return; const u = 1 - due() / NEST, r = ripe(); x.lineWidth = 5; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(px, py, 26, 0, TAU); x.stroke(); x.strokeStyle = r ? '#ff5f94' : '#ffb52e'; x.beginPath(); x.arc(px, py, 26, -TAU / 4, -TAU / 4 + TAU * Math.max(.02, u)); x.stroke(); const b_ = r && !K.still ? 1 + .1 * Math.sin(K.t * 6) : 1; K.pill(px + 19, py + 19, 30 * b_, 30 * b_, '#fff'); K.draw(nest.egg, px + 19, py + 30, 25 * b_, { flat: 1 }); if (nests.length > 1) { K.shape('dot', px + 32, py + 6, 18, '#ff5f94'); K.text(nests.length, px + 32, py + 7, 11, { edge: 0 }); } }

  /* What changes by itself, never more than one thing at once. */
  const idle_ = own => !busy && !sheet && !deal && !sel && !Look.on && (own || !inv) && !opening && !waves().length;
  // Residents have their own day in the meadow: a stroll to a tree, a stop, a visit to a neighbor. None of it is about you. You cross paths, or you go to them.
  const strollers = () => meadow.folk.filter(p => p.lives && !p.waved && !p.hail && p !== near && p !== inv?.p);
  function stroll(p, tries = 0) {
    const k = Math.random(), l = strollers().filter(q => q !== p && !q.visit && dist(p, q) < 900), q = k < .3 && l.length ? any(l) : null, d = deco.filter(d => d.k !== 'flower' && dist(p, d) > 160 && dist(p, d) < 650), spot = !q && k < .8 && d.length ? any(d) : null, to = q ? { x: q.x + (p.x < q.x ? -98 : 98), y: q.y + 8 } : spot ? { x: spot.x + rand(-60, 60), y: spot.y + rand(36, 70) } : { x: p.x + rand(-420, 420), y: p.y + rand(-340, 340) };
    if (tries < 6 && (dist(to, me) < 250 || strollers().some(o => o !== p && o !== q && Math.hypot((o.tx ?? o.x) - to.x, (o.ty ?? o.y) - to.y) < 210))) return stroll(p, tries + 1);   // room to breathe: never on top of you or another group
    p.tx = clamp(to.x, lo() + 90, hi() - 90); p.ty = clamp(to.y, lo() + 150, hi() - 70); p.run = 0; p.visit = q; const trip = dist(p, { x: p.tx, y: p.ty }) / 82; p.wait = trip + rand(3, 9); if (q) { q.tx = q.x; q.ty = q.y; q.wait = trip + rand(4, 7); }
  }
  // New faces walk in from the edge of the meadow, far from you.
  function comeIn(p) { for (let i = 0; i < 30; i++) { const side = Math.floor(rand(0, 4)), u = rand(lo() + 160, hi() - 160); put(p, side === 0 ? lo() + 60 : side === 1 ? hi() - 60 : u, side === 2 ? lo() + 130 : side === 3 ? hi() - 50 : u); if (dist(p, me) > 620) break; } p.nook = p.nook_ = null; p.out = p.lit = p.va = 1; p.wait = 0; if (!meadow.folk.includes(p)) meadow.folk.push(p); }
  function scatter(p) { let n = 0; do put(p, clamp(me.x + rand(-850, 850), lo() + 120, hi() - 120), clamp(me.y + rand(-850, 850), lo() + 180, hi() - 100)); while (++n < 80 && (dist(p, me) < 520 || meadow.folk.some(q => q !== p && dist(p, q) < 230))); p.out = p.lit = p.va = 1; p.wait = rand(0, 4); }
  const leading = () => !!inv && inv.at !== 'come' && inv.at !== 'ask';
  // It's time for somewhere new, so a neighbor who is a friend asks you along, out in the meadow only (ONB-012).
  function invite(key) {
    const l = lands.find(l => l.key === key), all = friends.filter(p => p.lives && p !== near && p.team.length), p = all.find(p => meadow.folk.includes(p) && p !== invited) || all.find(p => p !== invited) || all[0]; if (!l || !p || here !== meadow) return;
    if (!meadow.folk.includes(p)) { lands.forEach(l => { l.members = l.members.filter(q => q !== p); }); comeIn(p); } p.awake = true; p.going = 0; p.visit = null; invited = p; inv = { p, l, at: 'come', t: 0 };
  }
  const lead = {
    yes() { if (inv?.at !== 'ask') return; const { p } = inv; p.words = null; K.cheer(p.team[0]); K.cheer(me.team[0]); K.sfx.yes(); inv.at = 'go'; inv.t = 0; bar(); goal(); },
    no() { if (!inv) return; const { p } = inv; p.run = 0; p.words = null; p.wait = rand(1, 3); p.tx = p.x; p.ty = p.y; inv = null; live.later(); bar(); goal(); },
  };
  const appear = l => { known.add(l.key); l.up = 0; K.sfx.win(); K.to(l, { up: 1 }, 950, 'back'); for (let i = 0; i < 5; i++) K.after(i * 130, () => { const s = scr({ x: l.x + rand(-130, 130), y: l.y - rand(0, 120) }); K.puff(s.x, s.y, 'star', 5); }); };
  async function reveal() { const q = inv, { p, l } = q; q.at = 'show'; if (!await live.discover(l.key, p)) { inv = null; p.run = 0; bar(); goal(); return; } appear(l); K.cheer(p.team[0]); await K.wait(1500); if (inv !== q) return; q.at = 'in'; q.t = 0; goal(); }
  async function arriveWith() { const { p, l } = inv; inv = null; p.run = 0; p.host = l.key; meadow.folk = meadow.folk.filter(q => q !== p); await go(l); if (!l.members.includes(p)) l.members.push(p); places_.settle(l, p); put(p, me.x + (me.x > 650 ? -104 : 104), me.y - 26); p.spied = true; p.out = p.va = p.lit = 1; p.bath = false; p.nook = p.nook_ = { x: p.x, y: p.y }; K.cheer(p.team[0]); goal(); }

  // The secret door, at the back of the cave. It takes you and one real friend (CIR-040).
  const real = () => friends.find(p => !p.lives && p.awake), atGate = () => here === cave && Math.hypot(me.x - gate.x, (me.y - gate.y) * 1.1) < 165;
  async function openGate(p, g) {
    if (opening) return; opening = true; sel = near = null; bar(); goal(); if (!cave.members.includes(p)) { meadow.folk = meadow.folk.filter(q => q !== p); cave.members.push(p); put(p, 650, 650 + 547 * .55); } p.host = 'cave'; p.awake = true; p.spied = true; p.run = 430; me.tx = gate.x - 62; me.ty = gate.y + 52; p.guide = { x: gate.x + 62, y: gate.y + 52 }; p.lit = 1; hello(p);
    for (let i = 0; i < 60 && (dist(p, p.guide) > 14 || dist(me, { x: gate.x - 62, y: gate.y + 52 }) > 30); i++) await K.wait(100); p.team[0].flip = 1; me.team[0].flip = -1; await K.wait(300); gate.me = me.team[0]; gate.pal = p.team[0]; K.cheer(me.team[0]); K.sfx.beat(1); await K.to(gate, { a: 1 }, 500); K.cheer(p.team[0]); K.sfx.beat(4); await K.to(gate, { b: 1 }, 500); await K.wait(350); K.sfx.win();
    gate.shake = 1; K.to(gate, { shake: 0 }, 1500); await K.to(gate, { open: 1 }, 1500, 'inout'); await K.wait(700); p.guide = null; p.run = 0; cave.members = cave.members.filter(q => q !== p); p.host = null; opening = false; await enterGrove(g);
  }
  let entering = false; async function enterGrove(g) { if (entering) return; entering = true; try { grove.sid = g.id; grove.name = g.name; grove.members = []; if (await live.grove()) await go(grove); else { put(me, gate.x, gate.y + 90); me.ty = me.y; } } finally { entering = false; } }
  // With a real friend, a trail of light runs through the meadow to where the cave is hiding. Follow it and the cave opens for you both (ENC-044).
  let lit = 0, retry = 0; const trail = () => step === 'done' && here === meadow && !known.has('cave') && !!real();
  function followLight(dt) {
    lit = clamp(lit + (trail() ? .7 : -2) * dt, 0, 1); if (!trail() || busy || leading() || K.t < retry) return; const p = real(); if (meadow.folk.includes(p) && dist(p, me) > 190 && p !== near) { p.run = 330; p.wait = 1; beside(p, 112); } else if (p.run === 330) p.run = 0;
    if (dist(me, { x: cave.x, y: cave.y + 40 }) < 250) { busy = true; hold = null; me.tx = me.x; me.ty = me.y; bar(); live.discover('cave', p).then(ok => { if (!ok) { busy = false; retry = K.t + 12; bar(); return; } if (meadow.folk.includes(p) && dist(p, me) > 320) put(p, me.x - 260, me.y + 60); p.run = 331; p.wait = 4; beside(p, 112); appear(cave); K.cheer(me.team[0]); K.cheer(p.team[0]); goal(); K.after(1700, () => { busy = false; p.run = 0; p.host = 'cave'; const in_ = () => { me.tx = cave.x; me.ty = cave.y + 14; }; if (me.y > cave.y + 20) in_(); else { me.tx = cave.x + (me.x < cave.x ? -175 : 175); me.ty = cave.y + 70; K.after(1100, in_); } goal(); bar(); }); }); }
  }
  let stars_ = [];
  function drawLight(D) { stars_ = [];
    if (lit < .02 || here !== meadow) return; const dx = cave.x - me.x, dy = cave.y + 40 - me.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, step_ = 46, off = K.still ? 0 : (me.x * ux + me.y * uy) % step_;
    D.push([-1e5, () => { for (let i = 1; i < 15; i++) { const q = i * step_ - off + 40; if (q > d) break; const sw = Math.sin((me.x * ux + me.y * uy + q) * .013) * 26 * Math.min(1, (d - q) / 160), px = me.x + ux * q - uy * sw, py = me.y + uy * q + ux * sw, w = K.still ? 1 : .55 + .45 * Math.sin(K.t * 4.2 - i * .75), a = lit * Math.min(1, i / 2) * w; stars_.push([px, py, 62, .95 * a]); gleam(px, py, 26, '#ffe27acc', a * .7, .7); x.globalAlpha = Math.min(1, a * 1.3); K.shape('star', px, py + 1, 11 + 4 * w, '#e59a1c'); K.shape('star', px, py, 8.5 + 4 * w, '#fff3a6'); x.globalAlpha = 1; } }]);
  }
  const atPool = () => here === grove && Math.hypot(me.x - 650, (me.y - 668) * 1.5) < 175;
  function calm(dt) {
    if (step !== 'done') return; const t = K.t;
    for (const p of [...meadow.folk, ...lands.flatMap(l => l.members), ...grove.members]) { if (p.until < t) p.words = null; if (p.hail && t > p.hail) p.hail = 0; if (p.waved) { const d = dist(p, me); if (d < 185) { p.reached = true; p.run = 0; } if (room().includes(p) && !busy && !sheet && !Look.on) p.wt = (p.wt || 0) + dt; if (sel?.p !== p && (p.wt > 13 || d > 340 || p.reached && d > 240)) letGo(p); } }
    if (inv) {
      const { p, l } = inv; inv.t += dt; if (!friends.includes(p)) { inv = null; return; } const d = dist(p, me); if (here !== meadow && !leading()) return lead.no();
      if (inv.at === 'come') { p.run = d > 500 ? 190 : 120; beside(p, 100); if (d < 130 && idle_(1)) { inv.at = 'ask'; inv.t = 0; p.run = 0; p.tx = p.x; p.ty = p.y; p.words = WAY[l.key]; p.until = Infinity; K.jump(p.team[0]); K.sfx.wave(); sel = null; bar(); goal(); } else if (inv.t > 45) { p.run = 0; inv = null; live.later(); } }   // they'll try again in a while
      else if (inv.at === 'ask') { face(p); if (d > 210 || inv.t > 30) lead.no(); }   // walking away is the same as "not now"
      else if (inv.at === 'go' && here === meadow && !busy) { const to = { x: l.x + 40, y: l.y + 130 }, left = dist(p, to); p.run = d > 260 ? 70 : 290; p.tx = to.x; p.ty = to.y; if (!hold) { const a = Math.atan2(p.y - me.y, p.x - me.x); if (d > 105) { me.tx = p.x - Math.cos(a) * 92; me.ty = p.y - Math.sin(a) * 70; } } if (left < 40 && d < 240) { p.tx = p.x; p.ty = p.y; reveal(); } if (inv.t > 25) { put(p, to.x, to.y); if (d > 240 && inv.t > 32) put(me, to.x - 90, to.y + 30); } }
      else if (inv.at === 'in' && here === meadow && !busy) { p.run = 260; p.tx = l.x; p.ty = l.y + 14; me.tx = l.x; me.ty = l.y + 30; if (dist(p, { x: l.x, y: l.y + 14 }) < 70 || inv.t > 60) arriveWith(); }
      return;
    }
    followLight(dt); if (here === cave && !busy && !opening) { const p = real(); if (p?.host === 'cave' && !cave.members.includes(p)) { meadow.folk = meadow.folk.filter(q => q !== p); cave.members.push(p); put(p, me.x + 108, me.y + 6); p.nook = p.nook_ = { x: p.x, y: p.y }; p.spied = true; p.run = 0; p.out = p.lit = p.va = 1; } } if (opening) return; if (t > told_) { told_ = t + .6; goal(); }
    if (open() && !busy) {
      for (const p of meadow.folk) if (p.visit && dist(p, p.visit) < 125) { const q = p.visit; p.visit = null; p.tx = p.x; p.ty = p.y; if (!q.waved && q !== near) { p.team[0].flip = q.x > p.x ? -1 : 1; q.team[0].flip = p.x > q.x ? -1 : 1; K.cheer(p.team[0]); K.after(500, () => K.cheer(q.team[0])); p.wait = q.wait = rand(4, 8); } }
      // Whoever would like to wave does so once you have been near them for a moment, and never one after the other. A real player's wave shows right away.
      for (const p of room()) p.by = dist(p, me) < 250 ? (p.by || 0) + dt : 0; if (idle_()) { const p = room().find(p => p.pending && !p.hailed && (!p.lives || t > nextHail && p.by > 1.4) && (here !== cave || p.lit > .6)); if (p) { nextHail = t + 60; p.hailed = true; p.visit = null; p.wt = 0; p.reached = false; p.waved = t; hello(p); goal(); bar(); } }
      // People notice a look that only comes from the grove (CIR-042).
      const shine = here === meadow && me.team.find(v => v.g.moon); if (shine && t > glowSaid && idle_()) { const p = meadow.folk.find(p => p.lives && !p.asked_ && dist(p, me) < 330); if (p) { p.asked_ = true; glowSaid = t + 14; p.tx = p.x; p.ty = p.y; p.wait = 6; K.cheer(p.team[0]); K.sfx.wave(); saying(p, ['It glows!', 'Where did you get that?'], 5); } }
      if (here === meadow && idle_() && live.due()) invite(live.due());
    }
    if (here === cave) { gate.hint = clamp(gate.hint + dt * (t - came > 14 ? .5 : 0), 0, 1); const g = atGate(); if (g && !gate.found) { gate.found = true; K.sfx.beat(2); } if (g !== gate.near) { gate.near = g; if (g && !sel && !live.groves().length) for (const p of cave.members) if (p.lives && p.friend && dist(p, me) < 330 && !p.passed) { p.passed = true; K.after(900, () => saying(p, 'I\'ll wait out here.', 3.4)); break; } bar(); goal(); } if (live.groves().length && !busy && !entering) { gate.open = 1; if (Math.hypot(me.x - gate.x, me.y - gate.y) < 44) { if (live.groves().length < 2) enterGrove(live.groves()[0]); else { put(me, gate.x, gate.y + 90); show({ k: 'doors' }); } } } }
    if (here === grove) { const q = atPool(); if (q !== grove.near) { grove.near = q; bar(); } }
  }
  function calmBar() {
    const say = s => (K.html(`<div class="bar">${s}</div>`), true);
    if (inv?.at === 'ask') return say(`<div>${b('later_', 'Not now')}${b('goalong', 'Go together', 'go')}</div>`); if (leading() || opening) return false;
    const w = waves()[0]; if (w) return say(`<div>${b('greet:' + w.sid, 'Wave back', 'go')}</div>`);
    if (here === cave && gate.near && !live.groves().length) return say(`<div>${b('knock', real() ? `Bring ${K.short(real().name)}` : 'Bring a friend', 'go')}</div>`);
    if (here === grove && grove.near && live.dippable(me.team[0])) return say(`<div>${b('dip', 'Dip in the pool', 'go')}</div>`);
    const i = open() && here !== grove && live.invites().find(i => i.id !== closed); if (i) return say(`<b>${i.p.name} opened a secret door</b><div>${b('shush:' + i.id, 'Not now')}${b('enter:' + i.id, 'Go in', 'go')}</div>`); return false;
  }
  // The only line at the top.
  function goal() {
    const say = () => {
      if (step !== 'done') return said_; if (inv?.at === 'ask' || opening) return ''; if (leading()) return `Off with ${K.short(inv.p.name)}`;
      if (here === grove) return grove.members.length ? grove.members.some(p => p.inside) ? '' : 'Quiet in here' : 'Waiting for your friend to come in'; if (here === cave && gate.near && !live.groves().length) return 'Opens for you and a friend'; if (here === cave && gate.hint > .2 && !gate.found) return 'What\'s that light?';
      if (here === inn) return busy ? '' : ripe() ? 'Touch the egg' : nests.length ? '' : 'Eggs will wait for you here'; if (here.land) return waves().length ? '' : here.members.some(p => !p.spied) ? here.say || 'Follow the eyes' : ''; if (here === den) return busy ? '' : ripe() ? 'An egg is ready inside' : nest ? '' : den.res.length ? 'Tap one to bring it along' : ''; if (waves().length) return `${K.short(waves()[0].name)} waved at you`;
      return busy || $('ui').innerHTML && live.invites().length ? '' : ripe() ? 'An egg is ready at home' : trail() ? 'Follow the light together' : !friends.length ? K.t > 14 && meadow.folk.some(p => dist(p, me) < 330 && !p.hail) ? 'Tap someone to wave' : '' : !opened && free().length > 1 ? 'Find a match' : '';
    }; K.goal(say());
  }
  Object.assign(on, {
    goalong: lead.yes, later_: lead.no, swipe(v) { swipe(+v); }, shush(id) { closed = id; bar(); }, blocked() { show({ k: 'blocked' }); }, quit() { show({ k: 'quit' }); }, bye() { show({ k: 'bye', p: sheet.p }); },
    knock() { const p = real(); if (!p) return live.on.code(true); return live.openGrove(p); },
    pals_() { show({ k: 'pals' }); }, their(id) { show({ ...sheet, o: sheet.all.find(c => c.id == id) }); }, swapfor() { show({ ...sheet, k: 'swapfor' }); }, give(id) { show({ ...sheet, a: live.spare().find(c => c.id == id) }); },
    deck() { if (busy) return; opened = true; if (!free().includes(as)) as = free().find(v => live.picked(v)) || me.team[0]; show({ k: 'deck' }); live.deal(as); }, as(id) { as = free().find(c => c.id == id) || as; show({ k: 'deck' }); live.deal(as); },
  });
  function overlay() {   // words and hands sit on top of everything, so they can always be read
    for (const p of [me, ...folk()]) { const s = scr(p); if (s.x < -60 || s.x > K.W + 60 || s.y < 40 || s.y > K.H + 90) continue; const top = s.y - S * 1.12 * zoom();
      if (p.words?.length) { const w = Math.max(...p.words.map(l => K.width(l, 16))) + 34, h = p.words.length * 21 + 19, px = clamp(s.x, w / 2 + 8, K.W - w / 2 - 8), py = Math.max(top - h / 2, 118 + h / 2); x.globalAlpha = .2; K.pill(px, py + 4, w, h, '#2a1a4a', 20); x.globalAlpha = 1; x.fillStyle = '#fffaf4'; x.beginPath(); x.moveTo(clamp(s.x, px - w / 2 + 18, px + w / 2 - 18) - 9, py + h / 2 - 1); x.lineTo(clamp(s.x, px - w / 2 + 18, px + w / 2 - 18) + 9, py + h / 2 - 1); x.lineTo(s.x, py + h / 2 + 11); x.fill(); K.pill(px, py, w, h, '#fffaf4', 20); p.words.forEach((l, i) => K.text(l, px, py + (i - (p.words.length - 1) / 2) * 21 + 1, 16, { edge: 0, col: '#33234f' })); }
      else if (!p.me && p.hail) hand(s.x, top - 6, 0, '#fff3b0'); else if (!p.me && p.waved && (here !== cave || p.lit > .4)) hand(s.x, top - 6, 1, '#fff'); }
  }
  // A small open hand. It waves while someone waits for you, and rests while you wait for them.
  function hand(px, py, wag, col) {
    const u = K.still ? 0 : Math.sin(K.t * (wag ? 9 : 2.2)) * (wag ? .3 : .07); x.globalAlpha = .2; K.shape('dot', px, py + 4, 37, '#2a1a4a'); x.globalAlpha = 1; K.shape('dot', px, py, 37, col); x.save(); x.translate(px, py + 11); x.rotate(u); x.scale(1.02, 1.02); x.strokeStyle = x.fillStyle = '#ff5f94'; x.lineCap = 'round'; x.lineWidth = 5; for (const [a, r] of [[-.42, 20], [-.14, 23], [.13, 22.5], [.4, 19]]) { x.beginPath(); x.moveTo(Math.sin(a) * 8, -Math.cos(a) * 8); x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); x.stroke(); } x.beginPath(); x.moveTo(5, -3); x.lineTo(12.500, -9); x.stroke(); x.beginPath(); x.roundRect(-7.500, -12, 15, 14.500, 6); x.fill(); x.restore();
  }
  /* Playing with the server */
  const live = Live.attach({ K, me, den, inn, grove, meadow, cave, lands, friends, asks, sent, known, nests, on, places: places_, gate, fitInn, free, owned, rested, put, comeIn, greet, hello, goal, bar, show, pick, go, enterGrove, openGate, invite, saying, open, room,
    get here() { return here; }, get step() { return step; }, set step(v) { step = v; }, get busy() { return busy; }, set busy(v) { busy = v; }, get sheet() { return sheet; }, get sel() { return sel; }, set sel(v) { sel = v; }, get near() { return near; }, get deal() { return deal; }, set deal(v) { deal = v; }, get inv() { return inv; }, get opening() { return opening; }, get as() { return as; }, set as(v) { as = v; }, scatter, homeward, b });
  Object.assign(on, live.on);

  return {
    on, size() { S = clamp(Math.min(K.W, K.H) * .25, 90, 126); }, begin() { K.veil = 0; return live.begin(); },
    down(p) {
      if (busy || sheet || opening) return; if (onEgg(p)) return; if (leading()) return; const was = sel?.v; if (deal) on.nope(); hold = press = null;
      const a = arrows.find(a => Math.hypot(p.x - a.x, p.y - a.y) < 34); if (a) { me.tx = a.to.x; me.ty = a.to.y; K.sfx.pop(); return; }
      const at = v => scr(v.wx !== undefined && (me.team.includes(v) || folk().some(q => q.team.includes(v))) ? { x: v.wx, y: v.wy } : { x: v.px, y: v.py });
      const l = [...me.team.map(v => ({ v })), ...folk().flatMap(q => q.team.slice(0, 3).map(v => ({ v, p: q, here: true }))), ...(here === den ? den.res.map(v => ({ v })) : [])].map(q => { const t = at(q.v), big = q.v === me.team[0] || q.p?.team[0] === q.v; if (q.p && q.p !== me && aside(q.p) > .4) return [1e9, q]; const zz = S * zoom(), full = q.here && grown_(q.p) > .5 || me.team.includes(q.v) && grown_(me) > .5; return [Math.hypot(p.x - t.x, p.y - t.y + zz * (big || full ? .42 : .3)) / (big ? 1.2 : 1), q]; }).filter(q => q[0] < S * zoom() * .42).sort((q, r) => q[0] - r[0])[0]?.[1];
      if (!l) { hold = p; if (sel) pick(null); return; }
      press = { q: { ...l, walks: me.team.includes(l.v) || !!l.here }, t: 0 };   // keep holding to look closer (ENC-035)
      K.sfx.pop(); if (l.v === was) return pick(null); pick(l);
      if (l.here && dist(l.p, me) > 125) { const d = me.x < l.p.x ? -1 : 1; me.tx = l.p.x + d * 98; me.ty = l.p.y + 6; } else { me.tx = me.x; me.ty = me.y; }   // walk over to whoever you tapped
    },
    up() { hold = press = null; letEgg(); },
    step(dt) {
      if (press) { const { q } = press; if (busy || sheet || deal || q.v.egg || K.ptr?.moved || gone(q)) press = null; else if ((press.t += dt) > HOLD) { press = null; pick(q); me.tx = me.x; me.ty = me.y; on.closer(); } }
      Sky.step(dt); stretch(dt); wade(dt); if (here === cave) glowing(dt); else if (here.land) places_.step(here, dt); calm(dt); meeting(dt); nesting(dt);
      if (hold && !busy) { const s = scr(me); me.tx = me.x + hold.x - s.x; me.ty = me.y + hold.y - s.y; } if (!busy && !sheet && !(here.land && places_.riding(here, dt))) walk(me, dt, 330 * (inside() ? clamp(here.R / 480, 1, 1.8) : 1)); for (const p of folk()) { think(p, dt); walk(p, dt, p.run || 95); p.team.forEach(c => K.live(c, dt)); const d = dist(p, me); if (d < 78 && d > 1 && !p.guide) { p.x += (p.x - me.x) / d * 60 * dt; } } mine().forEach(c => K.live(c, dt));
      const mid = partner ? ease_() / 2 : 0, fx = me.x + (partner ? (partner.x - me.x) * mid + (Math.min(2, partner.team.length) - Math.min(2, me.team.length)) * Math.sign(partner.x - me.x) * 44 * mid : 0), fy = me.y + (partner ? (partner.y - me.y) * mid - 34 * mid * 2 : 0); const Q = inside() ? here.R * 1.1 : 0, west = inside() ? 650 - Q : lo(), east = inside() ? 650 + Q : hi(), fit = (v, w, a, z) => z - a < w ? (a + z) / 2 : clamp(v, a + w / 2, z - w / 2); cam.x = lerp(cam.x, fit(fx, K.W, west, east), 1 - Math.exp(-dt * 5)); cam.y = lerp(cam.y, fit(fy + (here === grove ? (deal ? 40 : -105) : here === inn ? -46 : near || deal ? 40 : 0), K.H, inside() ? 650 - Q * .72 - 210 : lo(), inside() ? 650 + Q * .72 + 190 : hi() + K.H * .12), 1 - Math.exp(-dt * 5)); if (busy || sheet) return;
      if (sel && gone(sel)) pick(null);
      if ((tidy -= dt) < 0) { tidy = .8; grow(here === den ? 900 : 0); goal(); } if (inside()) { if (!opening && dist(me, { x: 650, y: 650 + here.R * .72 * .9 }) < 46) go(here === grove ? cave : here === inn ? den : meadow); } else { const c = !leading() && lands.find(l => known.has(l.key) && Math.hypot(me.x - l.x, (me.y - l.y - 14) * 1.5) < 50) || !leading() && [den].find(c => Math.hypot(me.x - c.x, (me.y - c.y) * 1.5) < 52); if (c) go(c); }
    },
    paint() { if (sheet?.k === 'closer') return; const z_ = zoom(); x.save(); if (z_ > 1.001) { x.translate(K.W / 2, K.H / 2); x.scale(z_, z_); x.translate(-K.W / 2, -K.H / 2); } here === cave ? paintCave() : here.land ? places_.paint(here) : inside() ? paintYard() : paintMeadow(); x.restore();
      arrows = []; { const pt = (p, f, m = 0) => { const s = scr(p); if (s.x > 10 - m && s.x < K.W - 10 + m && s.y > 90 - m && s.y < K.H - 40 + m) return;  let px = clamp(s.x, 44, K.W - 44), py = clamp(s.y, 130, K.H * .74); const side = px < 45 || px > K.W - 45, x0 = px, y0 = py, low = K.H * .74, free_ = (u, v) => u > 43 && u < K.W - 43 && v > 129 && v < low + 1 && !arrows.some(o => Math.hypot(o.x - u, o.y - v) < 53); search: for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) { const k = Math.ceil(i / 2) * 27 * (i % 2 ? 1 : -1), into = row * 54, u = side ? x0 + (x0 < K.W / 2 ? into : -into) : x0 + k, v = side ? y0 + k : y0 + (y0 < K.H / 2 ? into : -into); if (free_(u, v)) { px = u; py = v; break search; } } const a = Math.atan2(s.y - py, s.x - px); arrows.push({ x: px, y: py, to: p }); f(px, py); x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(33, 0); x.lineTo(23, -8); x.lineTo(23, 8); x.fill(); x.restore(); }; if (here === cave && (gate.hint > .2 || gate.open) && !gate.near) pt({ x: gate.x, y: gate.y - 40 }, (px, py) => { K.pill(px, py, 48, 48, '#0f3d52'); K.pill(px, py, 38, 38, '#57e6d6'); K.shape('star', px, py, 11, '#fff'); }, 60); if (trail()) pt({ x: cave.x, y: cave.y + 40 }, (px, py) => { K.pill(px, py, 48, 48, '#0f3d52'); K.pill(px, py, 38, 38, '#ffd75e'); K.shape('star', px, py, 11, '#fff'); }, 60); if (inside()) { pt({ x: 650, y: 650 + here.R * .72 * .9 }, (px, py) => { K.pill(px, py, 44, 44, '#8fd694'); bloom(px, py, 2, '#fff'); }); } else { pt({ x: den.x, y: den.y + 40 }, (px, py) => { K.pill(px, py, 44, 44, '#fff'); x.save(); x.beginPath(); x.arc(px, py, 21, 0, TAU); x.clip(); house(px, py + 14, .2); x.restore(); homeBadge(px, py); }); if (step === 'done') for (const l of places_.all) if (known.has(l.key)) pt({ x: l.x, y: l.y - 30 }, (px, py) => { const v = [...l.members].sort((a, c) => !!c.friend - !!a.friend)[0]; K.pill(px, py, 48, 48, l.sky[0]); K.pill(px, py, 40, 40, l.sky[1]); if (v) { x.save(); x.beginPath(); x.arc(px, py, 21, 0, TAU); x.clip(); K.draw(v.team[0], px, py + 18, 38, { flat: 1 }); x.restore(); } }, 60); const in_ = inCave()[0]; if (step === 'done' && known.has('cave')) pt({ x: cave.x, y: cave.y - 30 }, (px, py) => { K.pill(px, py, 48, 48, '#1a1550'); if (in_) { x.save(); x.beginPath(); x.arc(px, py, 23, 0, TAU); x.clip(); in_.friend ? K.draw(in_.team[0], px, py + 19, 40, { flat: 1 }) : eyes(in_.team[0], px, py + 19, 40); x.restore(); } }, 60); const v = waves()[0] || (!friends.length && !near && [...meadow.folk].sort((q, r) => dist(q, me) - dist(r, me))[0]); if (v) pt(v, (px, py) => { K.pill(px, py, 48, 48, '#fff'); K.draw(v.team[0], px, py + 19, 40, { flat: 1 }); }); } }
      overlay(); if (press?.t > .12) { const { v } = press.q, s = scr(press.q.walks ? { x: v.wx, y: v.wy } : { x: v.px, y: v.py }), u = clamp((press.t - .12) / (HOLD - .12), 0, 1); x.lineCap = 'round'; for (const [w, c, e] of [[9, 'rgba(255,255,255,.35)', 1], [6, '#fff', u]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(s.x, s.y - S * .44, S * .66, -TAU / 4, -TAU / 4 + TAU * e); x.stroke(); } }
      if (K.veil > 0) { const r = Math.hypot(K.W, K.H) * K.veil; oval(K.W / 2, K.H / 2, r, r, '#fff6dc'); } },
    peek: () => ({ step, me, den, inn, nests, nest, meadow, cave, lands, grove, gate, known, friends, asks, sent, here, near, busy, sheet, deal, sel, inv, partner, live, on, go, free, as, waves, eggAt, folk, real, opening, inside: inside() }),
  };
} };
