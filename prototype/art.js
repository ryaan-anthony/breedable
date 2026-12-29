// Puts creatures on the page. Each species was photographed in 3D in layers (body, faces, crests, tails, markings).
// This file colors and stacks those layers from a genome, so offspring look like their parents (CRE-001, GEN-013).
(function (root) {
  const G = root.Genetics, DIR = root.CREATURES || 'creatures/';
  const SPECIES = {   // sheet name = species name
    Bobbin: ['Snozzle', 'Mooshi', 'Moombo', 'Dorbit', 'Gubbly', 'Pomplet', 'Tibbit', 'Wumby'],
    Peeper: ['Quizzle', 'Glimpy', 'Lookalo', 'Fivesy', 'Ogglet', 'Triptik', 'Squintle'],
    Earhand: ['Flibbit', 'Earlo', 'Zuzzle', 'Flopsom'],
    Wobbler: ['Bumbo', 'Jiggit', 'Tottle', 'Rockabo', 'Doddle', 'Hobnob'],
    Loafer: ['Squonkle', 'Plomp', 'Lollop', 'Mellozo', 'Drowzle', 'Lazlump', 'Cushby'],
    Drifter: ['Aerobo', 'Bobadrift', 'Zephlo', 'Nimbo', 'Ooloo'],
    Topknot: ['Fringle', 'Coiffo', 'Zazzy', 'Twizzet', 'Plumadoo', 'Sproingo', 'Frazzle', 'Tasselin', 'Crownlet', 'Whiffy'],
    Grinner: ['Chompadoo', 'Gnashley', 'Smirkle', 'Beamo', 'Toofus', 'Gigglesnap', 'Grumbo', 'Teeheelo', 'Blabbit'],
    Oddlet: ['Quorb', 'Zibzab', 'Wonkle', 'Jumbix', 'Oddsworth', 'Glonk'],
    Bigtail: ['Swooshi', 'Trailo', 'Curlywig', 'Dragonfluff', 'Taffeta', 'Swishkin', 'Tombolo', 'Whirly', 'Flickabee'],
  };
  // One color gene brings a whole outfit: main, pale, second, accent. With two, the second gene's main color takes the hands and feet.
  const COLOR = {
    Clay: ['#ff6d4a', '#ffeadf', '#2fc4b8', '#ffe066'], Fern: ['#43c465', '#f1ffe0', '#ff6fa8', '#ffe14d'], Sky: ['#3f9fff', '#eef8ff', '#ffd23f', '#ff6b8b'], Honey: ['#ffb52e', '#fff6da', '#e8437a', '#4cc9f0'], Plum: ['#8a52ea', '#f1e8ff', '#2ee0c0', '#ff9a4d'],
    Coral: ['#ff5f86', '#ffeaf0', '#6a4cf0', '#ffe14d'], Frost: ['#d9f2fb', '#ffffff', '#6aa8f8', '#ff8fb0'], Midnight: ['#363c94', '#dfe8ff', '#ff8fc7', '#8dffcf'], Sunrise: ['#ff7a3d', '#ffeeb0', '#f0468a', '#7a5cff'],
  };
  const INK = { Cream: '#fff1d6', Cocoa: '#6b4034', Berry: '#c22f73', Mint: '#7fecc0', Gold: '#ffc93a', Glow: '#e4ffff' };
  const IRIS = { Hazel: '#c98a4a', Blue: '#58a8f0', Violet: '#a47cf4', Green: '#a4dc3c', Silver: '#dfe8f6' };
  const CREST = ['Tuft', 'Nubs', 'Feelers', 'Curls', 'Antlers', 'Spire', 'Plumes'], TAIL = ['Stub', 'Puff', 'Fan', 'Ribbon', 'Lantern'], MARK = ['Spots', 'Stripes', 'Patches', 'Swirls', 'Rings', 'Stars'];
  const FACE = { still: 0, happy: 1, own: 2, closed: 3 }, CELL = 400;
  const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
  const out = Uint8ClampedArray.from({ length: 2049 }, (_, i) => { const v = i / 2048; return 255 * (v > .0031308 ? 1.055 * v ** (1 / 2.4) - .055 : v * 12.92) + .5; });
  const hex = h => [1, 3, 5].map(i => lin[parseInt(h.slice(i, i + 2), 16)]);

  /* Photo sheets. One species is about 38 MB once opened, so only the last few stay; the finished pictures are kept elsewhere. */
  const FEW = 6, sheets = new Map(), img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const sheet = n => { let s = sheets.get(n); sheets.delete(n); s ??= Promise.all(['light', 'code', ...(n === 'Egg' ? [] : ['extra'])].map(k => img(`${DIR}${n}-${k}.webp`))); sheets.set(n, s); s.catch(() => sheets.delete(n)); for (const k of sheets.keys()) { if (sheets.size <= FEW) break; if (k !== 'Egg') sheets.delete(k); } return s; };
  const pad = document.createElement('canvas'), pc = pad.getContext('2d', { willReadFrequently: true });
  function cell(im, k, S) { pad.width = pad.height = S; pc.drawImage(im, k % 5 * CELL, Math.floor(k / 5) * CELL, CELL, CELL, 0, 0, S, S); return pc.getImageData(0, 0, S, S); }

  // Code sheet: red = main color, green = pale, blue = second color. Extra sheet: red = accent, green = iris. Anything else keeps the photo's own color.
  function tint([light, code, extra], k, S, P, mark, fade) {
    const L = cell(light, k, S), K = cell(code, k, S).data, X = extra && cell(extra, k, S).data, d = L.data, M = mark && cell(code, 16 + (mark.i > 2), S).data, ch = mark && mark.i % 3;
    for (let p = 0; p < d.length; p += 4) {
      if (!d[p + 3]) continue;
      const e = X ? Math.max(0, X[p] - 8) / 247 : 0, w = X ? X[p + 1] / 255 : 0; let r = K[p] / 255, g = K[p + 1] / 255, b = K[p + 2] / 255; const m = M ? r * Math.max(0, Math.min(1, (M[p + ch] - 80) / 95)) : 0;   // ignore faint bleed from the other markings
      r -= m;
      if (fade) { const y = Math.floor(p / 4 / S) / S, f = r * Math.max(0, Math.min(1, (y - .52) / .3)) * .8; r -= f; b += f; }
      const own = Math.max(0, 1 - w - r - g - b - m - e);
      for (let c = 0; c < 3; c++) {
        const v = lin[d[p + c]] / .8, x = v / .8, hi = x > 1 ? (x - 1) * .7 : 0, t = Math.min(1, x), iw = Math.max(0, Math.min(1, (v - .5) / .35));
        d[p + c] = out[Math.max(0, Math.min(2048, (own * v + t * (r * P.main[c] + g * P.pale[c] + b * P.second[c] + m * P.ink[c] + e * P.accent[c]) + hi * (r + g + b + m + e) + w * v * (P.iris[c] * 1.5 * (1 - iw) + iw)) * 2048 | 0))];
      }
    }
    pc.putImageData(L, 0, 0); return pad;
  }

  // What a genome puts on: colors, and which crest, tail and marking.
  function parts(g) {
    const see = k => G.shown(g, k), [a, b] = see('color'), colors = { main: hex(COLOR[a][0]), pale: hex(COLOR[a][1]), second: hex(b ? COLOR[b][0] : COLOR[a][2]), accent: hex(COLOR[b || a][3]), ink: hex(INK[see('ink')[0]]), iris: hex(IRIS[see('eyes')[0]]) };
    return { colors, fade: !!b, crest: see('crest')[0], tail: see('tail')[0], mark: MARK.indexOf(see('pattern')[0]), size: { Little: .82, Medium: .91, Large: 1 }[see('size')[0]] * 1.06 };
  }
  async function draw(g, face, S) {
    const im = await sheet(g.species), see = k => G.shown(g, k), { colors: P, fade: b, mark: mk, size: s } = parts(g);
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.setTransform(s, 0, 0, s, S * (1 - s) / 2, S * (.93 - .9 * s));
    aura(x, see('aura')[0], S, 0);
    x.drawImage(tint(im, 11 + TAIL.indexOf(see('tail')[0]), S, P), 0, 0);
    x.drawImage(tint(im, FACE[face], S, P, mk >= 0 && { i: mk }, b), 0, 0);
    x.drawImage(tint(im, 4 + CREST.indexOf(see('crest')[0]), S, P), 0, 0);
    aura(x, see('aura')[0], S, 1); return c;
  }
  // Grove glow: moonlight along the edge, and freckles of light that belong to this one creature.
  async function drawn(g, face, S) {
    const c = await draw(g, face, S); if (!g.moon) return c; const t = document.createElement('canvas'), o = document.createElement('canvas'); t.width = t.height = o.width = o.height = S; const x = t.getContext('2d'), y = o.getContext('2d'), u = S / 400;
    x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; const q = x.createLinearGradient(0, S * .2, 0, S); q.addColorStop(0, 'rgba(120,255,235,0)'); q.addColorStop(.6, 'rgba(70,190,255,.14)'); q.addColorStop(1, 'rgba(120,80,255,.42)'); x.fillStyle = q; x.fillRect(0, 0, S, S);
    y.fillStyle = '#7dffe9'; y.fillRect(0, 0, S, S); y.globalCompositeOperation = 'destination-out'; y.filter = `blur(${7 * u}px)`; y.drawImage(c, 0, 0); y.drawImage(c, 0, 0); y.filter = 'none'; x.globalCompositeOperation = 'lighter'; const m = document.createElement('canvas'); m.width = m.height = S; const z = m.getContext('2d'); z.drawImage(o, 0, 0); z.globalCompositeOperation = 'destination-in'; z.drawImage(c, 0, 0); x.drawImage(m, 0, 0);
    const r = G.rng(g.moon), body = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, S, S).data, eye = (await sheet(g.species))[2], e = cell(eye, FACE[face], S).data, near = (px, py) => { for (let i = -14; i <= 14; i += 7) for (let j = -14; j <= 14; j += 7) { const k = ((py + j * u | 0) * S + (px + i * u | 0)) * 4; if (!(body[k + 3] > 200) || e[k + 1] > 20) return false; } return true; };
    z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, S, S); for (let i = 0, n = 0; i < 260 && n < 26; i++) { const px = (70 + r() * 260) * u, py = (90 + r() * 260) * u; if (!near(px, py)) continue; n++; const w = (2.4 + r() * r() * 6) * u, h = z.createRadialGradient(px, py, 0, px, py, w * 2.1); h.addColorStop(0, '#ffffff'); h.addColorStop(.28, '#8ffff0'); h.addColorStop(.46, '#2fd6c266'); h.addColorStop(1, '#5ff5e000'); z.fillStyle = h; z.beginPath(); z.arc(px, py, w * 2.1, 0, 7); z.fill(); } x.drawImage(m, 0, 0);
    const f = document.createElement('canvas'); f.width = f.height = S; const w = f.getContext('2d'); w.filter = `blur(${13 * u}px)`; w.globalAlpha = .85; const sil = document.createElement('canvas'); sil.width = sil.height = S; const v = sil.getContext('2d'); v.drawImage(c, 0, 0); v.globalCompositeOperation = 'source-in'; v.fillStyle = '#5ff0ff'; v.fillRect(0, 0, S, S); w.drawImage(sil, 0, 0); w.filter = 'none'; w.globalAlpha = 1; w.drawImage(t, 0, 0); return f;
  }
  // Just the eyes, glowing, for creatures you can't see yet.
  async function eyes(g, S) {
    const im = await sheet(g.species), { colors: P, size: s } = parts(g), L = cell(im[2], FACE.still, S), d = L.data, c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = c.height = t.width = t.height = S; const x = c.getContext('2d');
    for (let p = 0; p < d.length; p += 4) { const w = d[p + 1] / 255; for (let k = 0; k < 3; k++) d[p + k] = out[Math.min(2048, (P.iris[k] * .75 + .3) * 2048 | 0)]; d[p + 3] = w > .12 ? Math.min(255, w * 330) : 0; }
    t.getContext('2d').putImageData(L, 0, 0); x.setTransform(s, 0, 0, s, S * (1 - s) / 2, S * (.93 - .9 * s)); x.shadowColor = `rgb(${P.iris.map(v => out[Math.min(2048, (v * .8 + .15) * 2048 | 0)]).join()})`; for (const b of [.11, .05, .02]) { x.shadowBlur = S * b; x.drawImage(t, 0, 0); } return c;
  }
  async function egg(g, cracks, S) {
    const im = await sheet('Egg'), [a, b] = G.shown(g, 'color'), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.drawImage(tint(im, 0, S, { main: hex(COLOR[a][1]), pale: hex('#ffffff'), second: hex(b ? COLOR[b][0] : COLOR[a][0]), accent: [1, 1, 1], ink: [1, 1, 1], iris: [1, 1, 1] }), 0, 0);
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
  const keyOf = g => g.species + (g.moon ? 'moon' + g.moon : '') + G.KEYS.map(k => k === 'ink' && G.shown(g, 'pattern')[0] === 'Plain' ? '' : G.shown(g, k).join('+'));
  async function picture(key, face, S) {
    const id = `${key}|${face}|${S}`; let p = cache.get(id);
    if (p) { cache.delete(id); cache.set(id, p); return p; }
    const e = genomes.get(key); p = key.startsWith('egg') ? egg(e, +face, S) : drawn(e, face, S); cache.set(id, p); p.catch(() => cache.delete(id));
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
    a: w => (/^[AEIO]/.test(w) ? 'an ' : 'a ') + w, key: keyOf, draw: drawn, parts, aura, eggPic: egg,
    GENERA: SPECIES, COLOR: Object.fromEntries(Object.entries(COLOR).map(([k, [m, p, s]]) => [k, [m, s, p]])), label, eyes,
    creature(g, o = {}) { if (g.egg) return this.egg(g); const k = keyOf(g); genomes.set(k, g); return tag(k, 'creature', o.still ? 200 : 400, o.face || 'still', label(g)); },
    egg(g, cracks = 0) { const k = 'egg' + G.shown(g, 'color').join('+'); genomes.set(k, g); return tag(k, 'egg', 400, cracks, 'Egg'); },
  };
})(self);
