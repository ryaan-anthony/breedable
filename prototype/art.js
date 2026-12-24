// Puts creatures on the page. Each species was photographed in 3D in layers (body, faces, crests, tails, markings).
// This file colors and stacks those layers from a genome, so offspring look like their parents (CRE-001, GEN-013).
(function (root) {
  const G = root.Genetics, DIR = root.CREATURES || 'creatures/';
  const SPECIES = {   // sheet name = species name
    Pebblin: ['Pebbybun', 'Pebbypip', 'Pebbypup', 'Pebbytuft'],
    Cloudrel: ['Cloudymoth', 'Cloudypuff', 'Cloudydrift', 'Cloudypip'],
    Fernwick: ['Fernythicket', 'Fernykit', 'Fernypip', 'Fernybud'],
  };
  //              main       pale       (used as the second color, only main counts)
  const COLOR = { Clay: ['#ee7f52', '#ffe0c4'], Fern: ['#62b84f', '#e9f7c0'], Sky: ['#4ba9ec', '#dcf3ff'], Honey: ['#f8b62c', '#fff1bd'], Plum: ['#a266dc', '#f0dcff'], Coral: ['#ff6b7d', '#ffe0d8'], Frost: ['#d2ecf6', '#ffffff'], Midnight: ['#38499f', '#b3c1fa'], Sunrise: ['#ff7a3d', '#ffe58a'] };
  const SECOND = { Sunrise: '#f0468a', Frost: '#9fd0e8' };
  const INK = { Cream: '#fff1d6', Cocoa: '#6b4034', Berry: '#c22f73', Mint: '#7fecc0', Gold: '#ffc93a', Glow: '#e4ffff' };
  const IRIS = { Hazel: '#c98a4a', Blue: '#58a8f0', Violet: '#a47cf4', Green: '#a4dc3c', Silver: '#dfe8f6' };
  const CREST = ['Tuft', 'Nubs', 'Feelers', 'Curls', 'Antlers', 'Spire', 'Plumes'], TAIL = ['Stub', 'Puff', 'Fan', 'Ribbon', 'Lantern'], MARK = ['Spots', 'Stripes', 'Patches', 'Swirls', 'Rings', 'Stars'];
  const FACE = { still: 0, happy: 1, own: 2, closed: 3 }, CELL = 400;
  const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
  const out = Uint8ClampedArray.from({ length: 2049 }, (_, i) => { const v = i / 2048; return 255 * (v > .0031308 ? 1.055 * v ** (1 / 2.4) - .055 : v * 12.92) + .5; });
  const hex = h => [1, 3, 5].map(i => lin[parseInt(h.slice(i, i + 2), 16)]);

  /* Photo sheets, loaded once each */
  const sheets = {}, img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const sheet = n => sheets[n] ??= Promise.all([img(`${DIR}${n}-light.webp`), img(`${DIR}${n}-code.webp`)]);
  const pad = document.createElement('canvas'), pc = pad.getContext('2d', { willReadFrequently: true });
  function cell(im, k, S) { pad.width = pad.height = S; pc.drawImage(im, k % 5 * CELL, Math.floor(k / 5) * CELL, CELL, CELL, 0, 0, S, S); return pc.getImageData(0, 0, S, S); }

  // Red code = main color, green = pale, blue = second color, white = iris, black = keep the photo's own color.
  function tint([light, code], k, S, P, mark, fade) {
    const L = cell(light, k, S), K = cell(code, k, S).data, d = L.data, M = mark && cell(code, 16 + (mark.i > 2), S).data, ch = mark && mark.i % 3;
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue;
      const w = Math.min(K[p], K[p + 1], K[p + 2]) / 255; let r = K[p] / 255 - w, g = K[p + 1] / 255 - w, b = K[p + 2] / 255 - w; const m = M ? r * Math.max(0, Math.min(1, (M[p + ch] - 80) / 95)) : 0;   // ignore faint bleed from the other markings
      r -= m;
      if (fade) { const y = Math.floor(p / 4 / S) / S, f = r * Math.max(0, Math.min(1, (y - .52) / .3)) * .8; r -= f; b += f; }
      const own = Math.max(0, 1 - w - r - g - b - m);
      for (let c = 0; c < 3; c++) {
        const v = lin[d[p + c]] / .8, x = v / .8, hi = x > 1 ? (x - 1) * .7 : 0, t = Math.min(1, x), iw = Math.max(0, Math.min(1, (v - .5) / .35));
        d[p + c] = out[Math.max(0, Math.min(2048, (own * v + t * (r * P.main[c] + g * P.pale[c] + b * P.second[c] + m * P.ink[c]) + hi * (r + g + b + m) + w * v * (P.iris[c] * 1.5 * (1 - iw) + iw)) * 2048 | 0))];
      }
    }
    pc.putImageData(L, 0, 0); return pad;
  }

  async function draw(g, face, S) {
    const im = await sheet(g.species), see = k => G.shown(g, k), [a, b] = see('color'), P = { main: hex(COLOR[a][0]), pale: hex(COLOR[a][1]), second: hex(b ? SECOND[b] || COLOR[b][0] : SECOND[a] || COLOR[a][0]), ink: hex(INK[see('ink')[0]]), iris: hex(IRIS[see('eyes')[0]]) };
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), mk = MARK.indexOf(see('pattern')[0]);
    const s = { Little: .82, Medium: .91, Large: 1 }[see('size')[0]] * 1.06; x.setTransform(s, 0, 0, s, S * (1 - s) / 2, S * (.93 - .9 * s));
    aura(x, see('aura')[0], S, 0);
    x.drawImage(tint(im, 11 + TAIL.indexOf(see('tail')[0]), S, P), 0, 0);
    x.drawImage(tint(im, FACE[face], S, P, mk >= 0 && { i: mk }, !!b), 0, 0);
    x.drawImage(tint(im, 4 + CREST.indexOf(see('crest')[0]), S, P), 0, 0);
    aura(x, see('aura')[0], S, 1); return c;
  }
  async function egg(g, cracks, S) {
    const im = await sheet('Egg'), [a, b] = G.shown(g, 'color'), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.drawImage(tint(im, 0, S, { main: hex(COLOR[a][1]), pale: hex('#ffffff'), second: hex(b ? COLOR[b][0] : COLOR[a][0]), ink: [1, 1, 1], iris: [1, 1, 1] }), 0, 0);
    x.lineJoin = x.lineCap = 'round'; x.scale(S / 400, S / 400);
    for (const [col, w] of [['#4a2c2c', 5], ['#ffffffaa', 1.6]]) { x.strokeStyle = col; x.lineWidth = w; for (const [n, d] of [[1, 'M176 168L200 188L190 208L218 222'], [2, 'M218 222L240 204L252 226L274 214M190 208L168 224L176 244']]) if (cracks >= n) x.stroke(new Path2D(d)); }
    return c;
  }
  function aura(x, kind, S, front) {
    if (kind === 'None') return; const u = S / 400; x.save(); x.scale(u, u);
    if (kind === 'Aurora') { if (!front) for (const [i, c] of ['#7dffcf', '#8fc4ff', '#e79bff'].entries()) { x.globalAlpha = .5; x.strokeStyle = c; x.lineWidth = 15; x.filter = `blur(${7 * u}px)`; x.beginPath(); x.ellipse(200, 218, 146 + i * 15, 150 + i * 15, 0, Math.PI * 1.06, Math.PI * 1.94); x.stroke(); } x.restore(); return; }
    for (let i = 0; i < 11; i++) {
      if ((i % 3 === 0) !== !front) continue; const a = i * 2.4 + .5, R = 128 + i * 41 % 34, px = 200 + R * Math.cos(a) * 1.08, py = 206 + R * Math.sin(a) * .98, r = 5 + i * 7 % 8;
      if (kind === 'Bubbles') { x.fillStyle = '#ffffff30'; x.strokeStyle = '#ffffffd0'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, r + 3, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px - r * .3, py - r * .35, 2.4, 0, 7); x.fill(); }
      else { const h = kind === 'Sparks' ? '#ffdf6b' : '#d8ff5e', q = x.createRadialGradient(px, py, 0, px, py, r * (kind === 'Sparks' ? 1.3 : 2.4)); q.addColorStop(0, '#fff'); q.addColorStop(.3, h); q.addColorStop(1, h + '00'); x.fillStyle = q; x.beginPath(); x.arc(px, py, r * 2.4, 0, 7); x.fill(); }
    }
    x.restore();
  }

  /* On the page: every creature is a canvas that remembers its genome */
  const cache = new Map(), genomes = new Map(), wait = []; let busy = false;
  const keyOf = g => g.species + G.KEYS.map(k => k === 'ink' && G.shown(g, 'pattern')[0] === 'Plain' ? '' : G.shown(g, k).join('+'));
  async function picture(key, face, S) {
    const id = `${key}|${face}|${S}`; let p = cache.get(id);
    if (p) { cache.delete(id); cache.set(id, p); return p; }
    const e = genomes.get(key); p = key.startsWith('egg') ? egg(e, +face, S) : draw(e, face, S); cache.set(id, p); p.catch(() => cache.delete(id));
    let px = 0; for (const [k] of [...cache].reverse()) { px += (+k.split('|')[2]) ** 2; if (px > 9e6) cache.delete(k); }
    return p;
  }
  async function show(el, face) { try { const p = await picture(el.dataset.art, face, el.width), x = el.getContext('2d'); if (!el.isConnected) return; x.clearRect(0, 0, el.width, el.height); x.drawImage(p, 0, 0); el.dataset.on = 1; } catch (e) { console.warn('No picture', el.dataset.art, e); } }
  async function pump() { busy = true; while (wait.length) { const el = wait.shift(); if (el.isConnected) { await show(el, el.dataset.face); await new Promise(r => setTimeout(r)); } } busy = false; }
  new MutationObserver(() => { for (const el of document.querySelectorAll('canvas[data-art]:not([data-q])')) { el.dataset.q = 1; const r = el.getBoundingClientRect(); r.top < innerHeight && r.height ? wait.unshift(el) : wait.push(el); } if (wait.length && !busy) pump(); }).observe(document, { childList: true, subtree: true });

  // Creatures in view blink, and change mood for no particular reason.
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  setInterval(() => {
    if (calm.matches || document.hidden) return;
    const live = [...document.querySelectorAll('.herd canvas.creature[data-on],.hero canvas.creature[data-on],.burst canvas.creature[data-on]')]; if (!live.length) return;
    const el = live[Math.floor(Math.random() * live.length)]; if (el.dataset.busy) return;
    if (Math.random() < .3) el.dataset.face = ['still', 'still', 'happy', 'own'][Math.floor(Math.random() * 4)];
    el.dataset.busy = 1; show(el, 'closed').then(() => setTimeout(() => { show(el, el.dataset.face); delete el.dataset.busy; }, Math.random() < .08 ? 1800 : 130));
  }, 620);

  const label = g => { const s = k => G.shown(g, k).join(' and '); return `${s('color')} ${g.species}${s('pattern') === 'Plain' ? '' : `, ${s('ink')} ${s('pattern')}`}, ${s('crest')} crest, ${s('tail')} tail`; };
  const tag = (key, cls, S, face, text) => `<canvas class="${cls}" data-art="${key}" data-face="${face}" width="${S}" height="${S}" role="img" aria-label="${text}"></canvas>`;
  root.Art = {
    key: keyOf, draw, eggPic: egg,
    GENERA: SPECIES, COLOR: Object.fromEntries(Object.entries(COLOR).map(([k, [m, p]]) => [k, [m, SECOND[k] || m, p]])), label,
    creature(g, o = {}) { const k = keyOf(g); genomes.set(k, g); return tag(k, 'creature', o.still ? 200 : 400, o.face || 'still', label(g)); },
    egg(g, cracks = 0) { const k = 'egg' + G.shown(g, 'color').join('+'); genomes.set(k, g); return tag(k, 'egg', 400, cracks, 'Egg'); },
  };
})(self);
