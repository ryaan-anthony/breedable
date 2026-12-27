// Shared by all playtests: canvas loop, touch, creatures, people, sound and little feelings.
// Other players are pretend and act on their own.
const Kit = (() => {
  const G = Genetics, cv = document.getElementById('c'), x = cv.getContext('2d'), ui = document.getElementById('ui');
  const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const seed = () => Math.random() * 4294967296 >>> 0, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const K = { G, x, ui, TAU, rand, any, clamp, lerp, dist, mix, seed, W: 0, H: 0, t: 0, game: null, still };
  function size() { const d = Math.min(2, devicePixelRatio || 1); K.W = innerWidth; K.H = innerHeight; cv.width = K.W * d; cv.height = K.H * d; x.setTransform(d, 0, 0, d, 0, 0); K.game?.size?.(); }
  addEventListener('resize', size);

  /* Sound */
  let ac, on = false;
  const note = (f, d = .14, at = 0, v = .1, type = 'triangle') => { if (!on) return; ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); };
  K.sfx = { pop: () => note(520, .08), hop: () => note(rand(300, 360), .07, 0, .04, 'sine'), yes: () => [660, 880].forEach((f, i) => note(f, .16, i * .07)), no: () => note(220, .16, 0, .07, 'sine'), wave: () => [590, 740].forEach((f, i) => note(f, .1, i * .08, .07, 'sine')), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, .4, i * .08)), whoosh: () => note(400, .22, 0, .05, 'sine'), beat: n => note(300 + n * 90, .14) };
  K.toggleSound = () => { on = !on; if (on) K.sfx.yes(); return on; };

  /* Tweens and timers that stop when the game does */
  let jobs = [];
  const ease = { out: t => 1 - (1 - t) ** 3, inout: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, line: t => t };
  K.to = (o, to, ms, e = 'out', arc = 0) => new Promise(ok => { const from = {}; for (const k in to) { from[k] = o[k] ?? 0; } jobs = jobs.filter(j => !(j.o === o && j.to && Object.keys(to).some(k => k in j.to))); jobs.push({ o, to, from, ms: Math.max(1, ms), e: ease[e], arc, t: 0, ok }); });
  K.after = (ms, f) => { const j = { t: 0, ms, f }; jobs.push(j); return j; }; K.wait = ms => new Promise(ok => K.after(ms, ok));
  function run(dt) {
    for (const j of [...jobs]) {
      j.t += dt * 1000; const u = Math.min(1, j.t / j.ms);
      if (j.to) { const v = j.e(u); for (const k in j.to) j.o[k] = lerp(j.from[k], j.to[k], v); if (j.arc) j.o.lift = Math.sin(u * Math.PI) * j.arc; }
      if (u >= 1) { jobs.splice(jobs.indexOf(j), 1); (j.ok || j.f)?.(); }
    }
  }

  /* Pointer */
  const at = e => ({ x: e.clientX, y: e.clientY }); K.ptr = null;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} K.ptr = { ...at(e), sx: e.clientX, sy: e.clientY, t: K.t, moved: false, vx: 0, vy: 0 }; K.game?.down?.(K.ptr); });
  cv.addEventListener('pointermove', e => { const p = K.ptr; if (!p) return; p.vx = lerp(p.vx, e.clientX - p.x, .5); p.vy = lerp(p.vy, e.clientY - p.y, .5); p.x = e.clientX; p.y = e.clientY; if (Math.hypot(p.x - p.sx, p.y - p.sy) > 9) p.moved = true; K.game?.move?.(p); });
  const up = () => { const p = K.ptr; K.ptr = null; if (p) K.game?.up?.(p); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* Creatures */
  let n = 0;
  K.kinds = Object.keys(Art.GENERA);
  K.make = (g, o = {}) => ({ id: ++n, g, face: 'still', mood: rand(1, 6), blink: rand(1, 5), shut: 0, sq: 0, lift: 0, hop: 0, flip: 1, ph: rand(0, 9), parents: [], ...o });
  K.wild = (genus = any(K.kinds), look) => { const h = Math.random() < .45 ? any(G.HEIRLOOMS) : null, g = G.starter(genus, any(Art.GENERA[genus]), seed(), h); if (look) g.slots[look.slot] = [look.name, look.name]; return K.make(g); };
  K.offspring = (a, b, o, once) => G.breed(a, b, G.fresh(a, b, o, seed, once), o);
  K.child = (a, b) => K.make(K.offspring(a.g, b.g, { novel: true }), { parents: [a.id, b.id] });
  // Looks people ask for: things you can see from across the room.
  const DULL = ['Plain', 'None', 'Stub', 'Tuft', 'Puff'];
  K.looks = c => ['color', 'pattern', 'crest', 'tail', 'aura'].flatMap(slot => G.shown(c.g || c, slot).filter(v => !DULL.includes(v)).map(name => ({ slot, name })));
  K.LOOKS = ['color', 'pattern', 'crest', 'tail', 'aura'].flatMap(slot => G.SLOTS[slot].alleles.map(a => a[0]).filter(v => !DULL.includes(v)).map(name => ({ slot, name })));
  K.has = (c, w) => G.shown(c.g || c, w.slot).includes(w.name); K.same = (a, b) => a.slot === b.slot && a.name === b.name;
  K.say = w => ({ tail: `${w.name} tail` })[w.slot] || w.name;
  K.worth = c => 1 + G.rarity(c.g) + (K.looks(c).length - 1) * .3;
  // A plain creature wearing just this look, so a wish is a picture.
  const demo = new Map(); K.demo = (w, genus = 'Peeper') => { const k = w.slot + w.name + genus; if (!demo.has(k)) { const g = { genus, species: Art.GENERA[genus][0], slots: {} }; for (const s of G.KEYS) g.slots[s] = Array(2).fill(G.SLOTS[s].alleles[0][0]); g.slots.color = ['Frost', 'Frost']; g.slots.ink = ['Berry', 'Berry']; for (const v of [].concat(w)) g.slots[v.slot] = [v.name, v.name]; demo.set(k, K.make(g)); } return demo.get(k); };

  // Pictures are colored once per look, a few at a time so nothing stutters.
  const pics = new Map(), todo = []; let working = false;
  async function work() { working = true; while (todo.length) { const [id, f] = todo.shift(); try { const p = await f(); pics.set(id, p); } catch { pics.delete(id); } await new Promise(r => setTimeout(r, 3)); } working = false; }
  function pic(id, f, first) { if (pics.has(id)) { const p = pics.get(id); return p; } pics.set(id, null); first ? todo.unshift([id, f]) : todo.push([id, f]); if (!working) work(); if (pics.size > 260) for (const k of pics.keys()) { if (pics.size < 220) break; if (pics.get(k)) pics.delete(k); } return null; }
  const PX = 256;
  K.pic = (c, face = 'still') => { if (c.g.egg) return K.egg(c.g); const k = c.key ||= Art.key(c.g), p = pic(k + face, () => Art.draw(c.g, face, PX), face === 'still'); return p || (face !== 'still' ? pics.get(k + 'still') : null); };
  K.egg = (g, cracks = 0) => { const k = 'egg' + G.shown(g, 'color').join() + cracks; return pic(k, () => Art.eggPic(g, cracks, PX), true) || pics.get('egg' + G.shown(g, 'color').join() + 0); };

  const shade = (px, py, w, a = .22) => { x.fillStyle = `rgba(20,30,60,${a})`; x.beginPath(); x.ellipse(px, py, w, w * .3, 0, 0, TAU); x.fill(); };
  // Feet at (px, py). s is the height on screen.
  K.draw = (c, px, py, s, o = {}) => {
    const br = still ? 0 : Math.sin(K.t * 2.4 + c.ph) * .018, up = (c.lift || 0) + (o.lift || 0), sx = 1 + (c.sq || 0) - br, sy = 1 - (c.sq || 0) + br;
    if (!o.flat) shade(px, py, s * .3 * (1 - clamp(up / 260, 0, .6)), .2 * (o.a ?? 1));
    const p = K.pic(c, c.shut > 0 ? 'closed' : o.face || c.face), z = s * 1.32;
    x.save(); x.globalAlpha = o.a ?? 1; x.translate(px, py - up); if (o.shear) x.transform(1, 0, o.shear, 1, 0, 0); if (o.tilt || c.tilt) x.rotate((o.tilt || 0) + (c.tilt || 0)); x.scale((c.flip || 1) * sx, sy);
    if (o.glow) { const q = x.createRadialGradient(0, -s * .45, s * .1, 0, -s * .45, s * .82); q.addColorStop(0, o.glow); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, -s * .45, s * .82, 0, TAU); x.fill(); }
    if (p) x.drawImage(p, -z / 2, -z * .915, z, z); else { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(0, -s * .38, s * .3, s * .36, 0, 0, TAU); x.fill(); }
    x.restore();
  };
  K.live = (c, dt) => { c.blink -= dt; c.shut = Math.max(0, (c.shut || 0) - dt); if (c.blink < 0) { c.blink = rand(1.6, 6); c.shut = .13; } c.mood -= dt; if (c.mood < 0) { c.mood = rand(3, 9); c.face = any(['still', 'still', 'happy', 'own']); } if (c.sq) c.sq *= Math.max(0, 1 - dt * 7); };
  K.jump = (c, h = 34, ms = 360) => { c.sq = -.12; const o = { lift: 0 }; jobs.push({ o: c, to: {}, from: {}, ms, e: ease.line, arc: h, t: 0, ok: () => { c.lift = 0; c.sq = .16; } }); };
  K.cheer = c => { c.face = 'happy'; c.mood = 2.4; K.jump(c); };

  /* Feelings that float up */
  let bits = [];
  const shapes = {
    heart: s => { x.beginPath(); x.moveTo(0, s * .9); x.bezierCurveTo(-s * 1.5, -s * .1, -s * .8, -s * 1.2, 0, -s * .4); x.bezierCurveTo(s * .8, -s * 1.2, s * 1.5, -s * .1, 0, s * .9); x.fill(); },
    star: s => { x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .45 : s, a = i * TAU / 10 - TAU / 4; x.lineTo(r * Math.cos(a), r * Math.sin(a)); } x.fill(); },
    dot: s => { x.beginPath(); x.arc(0, 0, s * .6, 0, TAU); x.fill(); },
  };
  K.shape = (k, px, py, s, col) => { x.save(); x.translate(px, py); x.fillStyle = col; shapes[k](s); x.restore(); };
  const HUES = ['#ff7eb0', '#ffd84d', '#6fe0c0', '#7ab8ff', '#c79bff', '#ff9d6b'];
  K.puff = (px, py, kind = 'heart', k = 6, o = {}) => { for (let i = 0; i < k; i++) bits.push({ x: px + rand(-14, 14), y: py + rand(-10, 10), vx: rand(-60, 60) * (o.v || 1), vy: rand(-150, -60) * (o.v || 1), s: rand(6, 12) * (o.s || 1), kind, col: o.col || (kind === 'heart' ? '#ff6f9f' : any(HUES)), life: 1, g: o.g ?? 60, r: rand(-1, 1) }); };
  K.burst = (px, py, k = 40) => { for (let i = 0; i < k; i++) { const a = rand(0, TAU), v = rand(120, 420); bits.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, s: rand(5, 13), kind: any(['star', 'dot', 'heart']), col: any(HUES), life: 1.3, g: 420, r: rand(-6, 6) }); } };
  function drawBits(dt) { for (const b of bits) { b.life -= dt * .8; b.vy += b.g * dt; b.vx *= 1 - dt * 1.6; b.x += b.vx * dt; b.y += b.vy * dt; x.save(); x.globalAlpha = clamp(b.life * 1.6, 0, 1); x.translate(b.x, b.y); x.rotate(b.r * b.life); x.fillStyle = b.col; shapes[b.kind](b.s); x.restore(); } bits = bits.filter(b => b.life > 0); }

  /* Words and bubbles */
  const FONT = "'Grandstander','Trebuchet MS',sans-serif";
  K.text = (s, px, py, z = 15, o = {}) => { x.font = `${o.w || 800} ${z}px ${FONT}`; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; if (o.edge !== 0) { x.lineWidth = o.lw || z * .28; x.lineJoin = 'round'; x.strokeStyle = o.edge || 'rgba(34,24,66,.72)'; x.strokeText(s, px, py); } x.fillStyle = o.col || '#fff'; x.fillText(s, px, py); };
  K.width = (s, z = 15) => { x.font = `800 ${z}px ${FONT}`; return x.measureText(s).width; };
  K.pill = (px, py, w, h, col, r = h / 2) => { x.fillStyle = col; x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, r); x.fill(); };
  // A thought: a picture of a look, with its name.
  K.wish = (w, px, py, s = 44, o = {}) => {
    const label = K.say(w), z = o.z || 13, tw = Math.max(s, K.width(label, z)) + 14, h = s + z + 11; x.save(); x.translate(px, py); if (o.pulse) { const q = 1 + Math.sin(K.t * 6) * .05; x.scale(q, q); } x.shadowColor = 'rgba(30,20,60,.25)'; x.shadowBlur = 8; x.shadowOffsetY = 2; K.pill(0, -h / 2, tw, h, o.col || '#fff', 15); x.shadowColor = 'transparent'; if (!o.notail) { x.fillStyle = o.col || '#fff'; x.beginPath(); x.moveTo(-7, -2); x.lineTo(7, -2); x.lineTo(0, 8); x.fill(); }
    if (w.slot === 'color') { x.fillStyle = Art.COLOR[w.name][0]; x.beginPath(); x.arc(0, -h + s / 2 + 5, s * .36, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(-s * .11, -h + s / 2 - s * .07, s * .11, 0, TAU); x.fill(); } else K.draw(K.demo(w), 0, -h + s + 3, s, { flat: 1 });
    K.text(label, 0, -z / 2 - 4, z, { edge: 0, col: o.ink || '#3a2a5c' }); if (o.done) { x.fillStyle = '#23b06b'; x.beginPath(); x.arc(tw / 2 - 4, -h + 5, 10, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(tw / 2 - 8, -h + 5); x.lineTo(tw / 2 - 5, -h + 9); x.lineTo(tw / 2, -h + 1); x.stroke(); } x.restore(); return h;
  };
  K.hearts = (px, py, k, of = 3, s = 6) => { for (let i = 0; i < of; i++) K.shape('heart', px + (i - (of - 1) / 2) * s * 2.7, py, s, i < k ? '#ff5f94' : 'rgba(255,255,255,.55)'); };

  /* People */
  const NAMES = ['LivelySunfish', 'SilveryDragonfly', 'StrawFlamingo', 'TangyFern', 'ZippyComet', 'MauveCicada', 'HeartyScad', 'TotalWren', 'BrainyYak', 'PolarChickadee', 'WheatPipit', 'PearlyWaterfowl', 'MerryPebble', 'NimbleFox', 'CosmicOwl', 'SunnyOtter', 'BouncyHeron', 'VelvetNewt', 'BreezyLynx', 'CozyBadger', 'DaringFinch', 'EagerMarten', 'FuzzyWalrus', 'GentleOrca', 'HappyIbis', 'JollyPuffin', 'KindGecko', 'LuckyToad', 'MellowSeal', 'NiftyCrane', 'PeachyMole', 'QuickHare', 'RosyLlama', 'SnappyCrab', 'TidyStork', 'WittyKoala', 'ZestyPanda', 'BoldTapir', 'CalmBison', 'DandyQuail', 'FrostyLemur', 'GiddyShrew', 'HumbleElk', 'IndigoCarp', 'MintyVole', 'PlushMoth', 'SpryStoat', 'SwiftGull'];
  let bag = []; K.person = (o = {}) => { if (!bag.length) bag = mix(NAMES); return { name: bag.pop(), hearts: 0, friend: false, ...o }; }; K.short = s => s.replace(/^([A-Z][a-z]+)([A-Z].*)$/, '$2');

  /* The page around the canvas */
  K.goal = s => { const e = document.getElementById('goal'); if (e.textContent !== s) { e.textContent = s; e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); } };
  let tt; K.toast = s => { const e = document.getElementById('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); };
  K.html = s => { if (ui.dataset.h !== s) { ui.innerHTML = s; ui.dataset.h = s; } }; K.clear = () => K.html('');
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { K.sfx.pop(); const [f, ...a] = b.dataset.a.split(':'); K.game?.on?.[f]?.(...a); } });
  // Everyone taps in time to hatch an egg. The same small ritual in every version.
  K.hatch = (g, title, who, say = {}) => new Promise(done => {
    let k = 0; const o = document.createElement('div'); o.className = 'hatch'; document.body.append(o); const pic_ = c => `<canvas width="400" height="400"></canvas>`; o.innerHTML = `<h2>${title}</h2><button type="button" class="eggb" aria-label="Tap the egg">${pic_()}</button><div class="with">${who.map(w => `<span>${w}</span>`).join('')}</div><p>${say.tap || 'Tap together'}</p>`;
    const cx = o.querySelector('canvas').getContext('2d'), paint = p => { cx.clearRect(0, 0, 400, 400); cx.drawImage(p, 0, 0, 400, 400); }; Art.eggPic(g, 0, 400).then(paint); const b = o.querySelector('button'); b.focus({ preventScroll: true });
    b.onclick = async () => { if (k > 2) return; k++; K.sfx.beat(k); b.classList.remove('k'); void b.offsetWidth; b.classList.add('k'); o.querySelectorAll('.with span').forEach((s, i) => setTimeout(() => { s.classList.remove('k'); void s.offsetWidth; s.classList.add('k'); }, 60 + i * 50));
      if (k < 3) return paint(await Art.eggPic(g, k, 400)); paint(await Art.draw(g, 'happy', 400)); K.sfx.win(); o.classList.add('born'); o.querySelector('h2').textContent = g.species; o.querySelector('p').textContent = say.born || (who.length > 2 ? 'Everyone got one' : 'You both got one'); setTimeout(() => { o.classList.add('bye'); setTimeout(() => { o.remove(); done(); }, 260); }, 1500); };
  });

  // A few eggs to pick from. Answers with the one that was tapped.
  K.choose = (eggs, title) => new Promise(done => {
    const o = document.createElement('div'); o.className = 'hatch pick'; o.innerHTML = `<h2>${title}</h2><div>${eggs.map(g => `<button type="button" class="eggb" aria-label="${g.genus} egg"><canvas width="300" height="300"></canvas><b>${g.genus}</b></button>`).join('')}</div>`; document.body.append(o);
    o.querySelectorAll('button').forEach((e, i) => { Art.eggPic(eggs[i], 0, 300).then(p => e.firstChild.getContext('2d').drawImage(p, 0, 0, 300, 300)); e.onclick = () => { if (o.classList.contains('bye')) return; K.sfx.yes(); o.classList.add('bye'); setTimeout(() => { o.remove(); done(i); }, 260); }; });
  });

  /* Loop */
  let last = 0;
  function frame(ms) { const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (K.game && !document.hidden) { K.t += dt; run(dt); K.game?.step?.(dt); x.clearRect(0, 0, K.W, K.H); K.game?.paint?.(dt); drawBits(dt); } requestAnimationFrame(frame); }
  K.start = g => { jobs = []; bits = []; K.clear(); K.ptr = null; K.game = null; K.t = 0; const o = g(K); K.game = o; o.size?.(); o.begin?.(); };
  K.stop = () => { jobs = []; bits = []; K.game = null; K.clear(); x.clearRect(0, 0, K.W, K.H); };
  size(); requestAnimationFrame(frame); return K;
})();
