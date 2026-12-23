// Seven creatures drawn without 3D shaders. Canvas ones take (ctx, size, time, yaw). SVG ones return markup.
(function (root) {
const { sin, cos, PI, abs, max, min, hypot, floor, sqrt, pow } = Math;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => max(a, min(b, x));

/* Voxels: a hermit crab that wears an island. Built once as blocks, drawn back to front. */
let vox;
function buildVox() {
  const V = new Map(), put = (x, y, z, c, g = 0) => V.set(x + ',' + y + ',' + z, [x, y, z, c, g]), r = rnd(7);
  const pick = a => a[floor(r() * a.length)], N = (x, z) => sin(x * .55 + 1) * 1.1 + cos(z * .6) * 1.1;
  for (let x = -9; x <= 9; x++) for (let z = -9; z <= 7; z++) { const d = hypot(x / 9.3, (z + 1) / 8.3); if (d > 1) continue; const top = floor(6 + 5.2 * pow(1 - d, .55) + N(x, z) * .5), bot = floor(6 - 1.5 * (1 - d) * 2);
    for (let y = bot; y <= top; y++) put(x, y, z, y === top ? pick(['#7bd04e', '#6cc244', '#8add5a']) : y > top - 2 ? pick(['#a56a3e', '#94592f']) : pick(['#8f8fa6', '#7e7e98', '#a0a0b4'])); }
  const H = (x, z) => { let y = 20; while (y > 0 && !V.has(x + ',' + y + ',' + z)) y--; return y; };
  for (const [tx, tz, h, s] of [[-4, -2, 4, 2], [3, -5, 3, 2]]) { const b = H(tx, tz); for (let y = 1; y <= h; y++) put(tx, b + y, tz, '#7a4a2c'); for (let a = -s; a <= s; a++) for (let c = -s; c <= s; c++) for (let e = 0; e <= s; e++) if (hypot(a, c, e * 1.1) < s + .5) put(tx + a, b + h + e, tz + c, pick(['#ff8fb8', '#ff7aa9', '#ffb0cd'])); }
  { const b = H(3, 1); for (let x = 1; x <= 4; x++) for (let z = -1; z <= 2; z++) for (let y = 1; y <= 3; y++) put(x, b + y, z, '#fff3d8'); for (let k = 0; k < 3; k++) for (let x = 0 + k; x <= 5 - k; x++) for (let z = -2; z <= 3; z++) put(x, b + 4 + k, z, k % 2 ? '#e0533d' : '#f0674c'); put(2, b + 1, 2, '#6b3d28'); put(2, b + 2, 2, '#6b3d28'); put(3, b + 2, 2, '#ffe36b'); put(4, b + 5, -1, '#8a8aa0'); put(4, b + 6, -1, '#8a8aa0'); put(4, b + 7, -1, '#8a8aa0'); }
  for (const x of [-3, -2]) { const b = H(x, 4); for (let z = 2; z <= 6; z++) put(x, H(x, z), z, '#5cc8f2'); for (let y = 4; y <= b; y++) put(x, y, 7, pick(['#8fe0ff', '#6fd2fa', '#c4f2ff'])); }
  // Crab: g is the moving group. 1 body, 2 left claw, 3 right claw, 4 legs.
  const C = ['#ff7a45', '#f96c38', '#ff8a58'];
  for (let x = -5; x <= 5; x++) for (let y = 1; y <= 5; y++) for (let z = 3; z <= 10; z++) if (hypot(x / 5.4, (y - 3) / 2.9, (z - 6) / 4.4) < 1) put(x, y, z, y < 2 ? '#ffd0a0' : pick(C), 1);
  for (const s of [-1, 1]) { for (let y = 5; y <= 8; y++) put(s * 2, y, 9, '#ff9a6a', 1); for (let a = -1; a <= 1; a++) for (let b = 0; b <= 2; b++) for (let c = 0; c <= 1; c++) put(s * 2 + a, 8 + b, 9 + c, c && a === 0 && b < 2 ? '#1c1430' : c && a === -1 && b === 2 ? '#ffffff' : '#fffaf0', 1);
    for (let i = 0; i < 4; i++) put(s * (5 + i), 2 + floor(i / 2), 8, C[0], s < 0 ? 2 : 3); for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 3; c++) { if (b > 2 && a > 0 && a < 4 && a !== 1) continue; if ((a === 0 || a === 4) && b === 0) continue; put(s * (7 + a), 3 + b, 8 + c, b > 3 ? '#ffd9b8' : pick(C), s < 0 ? 2 : 3); }
    for (const z of [2, 5]) for (let i = 0; i < 5; i++) put(s * (5 + i), i < 3 ? 2 : 3 - i + 1, z, pick(['#e85a2c', '#d94e22']), 4 + (z === 2 ? 1 : 0)); }
  for (const x of [-1, 0, 1]) put(x, 2, 10, '#a83218', 1); put(-2, 3, 10, '#ffb08a', 1); put(2, 3, 10, '#ffb08a', 1);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sh = (h, k) => 'rgb(' + hex(h).map(v => floor(clamp(v * k, 0, 255))).join() + ')';
  return [...V.values()].map(([x, y, z, c, g]) => ({ x, y, z, g, c: [sh(c, 1.1), sh(c, .86), sh(c, .66)], n: [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(([a, b, d]) => { const o = V.get((x + a) + ',' + (y + b) + ',' + (z + d)); return !o || o[4] !== g; }) }));
}
function voxel(c, S, t, yaw) {
  vox ||= buildVox(); const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#6fd6f5'); g.addColorStop(.62, '#c9f3f0'); g.addColorStop(.63, '#ffe9b0'); g.addColorStop(1, '#ffd98c'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  const u = S / 38, a = yaw + .5, ca = cos(a), sa = sin(a), P = (x, y, z) => { const X = x * ca + z * sa, Z = -x * sa + z * ca; return [S * .48 + X * u * 1.08, S * .7 + Z * u * .5 - y * u * .98]; };
  c.fillStyle = 'rgba(150,95,30,.3)'; c.beginPath(); c.ellipse(S * .48, S * .72, S * .38, S * .14, 0, 0, 7); c.fill();
  const off = q => q === 1 ? sin(t * 2.4) * .18 : q === 2 ? max(0, sin(t * 1.7)) * 2 : q === 3 ? max(0, sin(t * 1.7 + 2.4)) * 2 : q === 4 ? max(0, sin(t * 5)) * .5 : q === 5 ? max(0, -sin(t * 5)) * .5 : sin(t * 2.4 - .5) * .14;
  const L = vox.map(v => ({ v, d: -v.x * sa + v.z * ca + v.y * .55 + (v.g ? .01 : 0) })).sort((p, q) => p.d - q.d);
  const quad = (p, f) => { c.fillStyle = c.strokeStyle = f; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); }; c.lineWidth = .7;
  for (const { v } of L) { const { x, z } = v, y = v.y + off(v.g), h = .5, A = (i, j, k) => P(x + i * h, y + j * h, z + k * h);
    if (sa < 0 && v.n[1]) quad([A(1, -1, -1), A(1, 1, -1), A(1, 1, 1), A(1, -1, 1)], v.c[2]); if (sa > 0 && v.n[2]) quad([A(-1, -1, -1), A(-1, 1, -1), A(-1, 1, 1), A(-1, -1, 1)], v.c[2]);
    if (ca > 0 && v.n[3]) quad([A(-1, -1, 1), A(-1, 1, 1), A(1, 1, 1), A(1, -1, 1)], v.c[1]); if (ca < 0 && v.n[4]) quad([A(-1, -1, -1), A(-1, 1, -1), A(1, 1, -1), A(1, -1, -1)], v.c[1]);
    if (v.n[0]) quad([A(-1, 1, -1), A(1, 1, -1), A(1, 1, 1), A(-1, 1, 1)], v.c[0]); }
}

/* Origami: one folded sheet. Flat facets, crisp creases, printed pattern on one side. */
function origami(c, S, t, yaw) {
  const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#f7c9d4'); g.addColorStop(1, '#ee9fb4'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  const f = sin(t * 2.1) * .42 + .25, bob = sin(t * 2.1 - 1) * .05, T = [], R = '#e8402f', W = '#fff8ec', K = '#27325e', Y = '#f4b63c';
  const tri = (a, b, d, col, pr) => T.push({ p: [a, b, d], col, pr }), mir = p => [-p[0], p[1], p[2]], both = (a, b, d, col, pr) => { tri(a, b, d, col, pr); tri(mir(a), mir(b), mir(d), col, pr); };
  const nk = [0, .42, .62], ch = [0, -.32, .5], bk = [0, .34, -.35], bl = [0, -.42, -.3], sd = [.3, .02, .25], hp = [.27, -.02, -.4], rp = [0, .12, -.85];
  both(nk, sd, ch, R); both(nk, bk, sd, R); both(ch, sd, bl, W); both(sd, hp, bl, R); both(sd, bk, hp, R); both(bk, rp, hp, R); both(hp, rp, bl, W);
  // fox head on a crane neck
  const n1 = [0, .95, .95], th = [.13, .5, .72]; both(nk, th, n1, R); both(ch, th, [0, .6, .98], W); both(th, n1, [0, .6, .98], W);
  const br = [0, 1.2, 1.0], no = [0, .84, 1.62], ck = [.3, .98, 1.02], jw = [0, .8, 1.08], ey = [.16, 1.08, 1.14]; both(br, ck, ey, R); both(br, ey, no, R); both(ey, ck, no, W); both(ck, jw, no, W); both(br, ck, [0, 1.0, .82], R); both(ck, jw, [0, 1.0, .82], R);
  both([.08, 1.17, 1.0], [.29, 1.02, .98], [.32, 1.62, .9], K); both([.12, 1.16, 1.03], [.26, 1.06, 1.02], [.3, 1.5, .93], Y); tri([-.05, .87, 1.55], [.05, .87, 1.55], [0, .83, 1.66], K); both([.085, 1.06, 1.24], [.2, 1.05, 1.13], [.15, 1.005, 1.24], K);
  // wings, two folds each
  const w0 = [.12, .36, .4], w1 = [.14, .3, -.4], m0 = [.85, .42 + f * .75, .42], m1 = [.8, .38 + f * .72, -.52], tp = [1.65, .4 + f * 1.75, -.35]; both(w0, m0, w1, R, 1); both(m0, m1, w1, R, 1); both(m0, tp, m1, K, 1); both([.45, .34 + f * .35, -.46], m1, [.6, .2 + f * .4, -1.0], Y);
  // fan tail and legs
  for (let i = -2; i <= 2; i++) { const a = i * .34, b = a + .17, e = a - .17, q = 1.05; tri([0, .1, -.78], [sin(e) * q, .5 + cos(e) * .5, -1.35], [sin(b) * q, .5 + cos(b) * .5, -1.35], i % 2 ? Y : R, i % 2 ? 0 : 1); }
  both([.1, -.34, .1], [.2, -.3, .0], [.17, -1.0, .16], K); both([.17, -1.0, .16], [.12, -.98, .0], [.24, -1.0, .42], K);
  const a = yaw + .62, ca = cos(a), sa = sin(a), el = .2, Q = ([x, y, z]) => { y += bob; const X = x * ca + z * sa, Z = -x * sa + z * ca; return [X, y * cos(el) - Z * sin(el), Z * cos(el) + y * sin(el)]; }, L3 = [-.5, .7, .55], pj = ([x, y, z]) => { const k = 6 / (6 - z) * S * .226; return [S * .52 + x * k, S * .57 - y * k]; };
  c.fillStyle = 'rgba(140,30,70,.2)'; c.beginPath(); c.ellipse(S * .5, S * .88, S * .27, S * .035, 0, 0, 7); c.fill();
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const F = T.map(o => { const q = o.p.map(Q), u = q[1].map((v, i) => v - q[0][i]), w = q[2].map((v, i) => v - q[0][i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l); if (n[2] < 0) n = n.map(v => -v); return { ...o, q, n, d: (q[0][2] + q[1][2] + q[2][2]) / 3 }; }).sort((x, y) => x.d - y.d);
  for (const o of F) { const p = o.q.map(pj), li = clamp(o.n[0] * L3[0] + o.n[1] * L3[1] + o.n[2] * L3[2]), k = .56 + .56 * li, col = m => 'rgb(' + hex(o.col).map(v => floor(clamp(v * m + 8, 0, 255))).join() + ')';
    const path = () => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }; path(); const gr = c.createLinearGradient(...p[0], ...p[2]); gr.addColorStop(0, col(k * 1.07)); gr.addColorStop(1, col(k * .9)); c.fillStyle = gr; c.fill();
    if (o.pr) { c.save(); path(); c.clip(); c.strokeStyle = o.col === K ? 'rgba(244,182,60,.75)' : 'rgba(255,236,200,.7)'; c.lineWidth = S * .003; const at = (u, v) => [0, 1].map(i => p[0][i] + (p[1][i] - p[0][i]) * u + (p[2][i] - p[0][i]) * v); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const [x, y] = at((i + (j % 2) * .5) / 5, j / 5); for (const r of [.026, .017, .008]) { c.beginPath(); c.arc(x, y, S * r, PI, 0); c.stroke(); } } c.restore(); }
    path(); c.strokeStyle = li > .45 ? 'rgba(255,255,255,.55)' : 'rgba(60,10,30,.22)'; c.lineWidth = S * .002; c.stroke(); }
}

/* Stars: a whale with no surface, only seven thousand points of light. */
let pts;
function stars(c, S, t, yaw) {
  if (!pts) { const r = rnd(11); pts = { w: [], bg: [] }; const rad = u => pow(max(0, sin(pow(u, .62) * PI)), .72) * .5 * (1 - .32 * u) + .02;
    for (let i = 0; i < 5200; i++) { const u = pow(r(), .82), a = r() * 2 * PI, R = rad(u) * (.9 + .12 * r()), y = cos(a) * R * (cos(a) < 0 ? .92 : .8); pts.w.push([1.25 - u * 2.7, y, sin(a) * R, u, cos(a) < -.35 && u < .55 ? 1 : 0, r()]); }
    for (let i = 0; i < 900; i++) { const u = r(), v = r() - .5, s = r() < .5 ? -1 : 1; pts.w.push([-1.42 - u * .5 - abs(v) * .1, v * .06, s * u * .75 + v * .22 * (1 - u), 1, 2, r()]); }
    for (let i = 0; i < 800; i++) { const u = r(), v = r() - .5, s = r() < .5 ? -1 : 1; pts.w.push([.42 - u * .5 + v * .3 * (1 - u * .7), -.2 - u * .32, s * (.38 + u * .75), .3, 3, r()]); }
    for (let i = 0; i < 520; i++) pts.bg.push([r(), r(), r()]); }
  c.globalCompositeOperation = 'source-over'; const g = c.createRadialGradient(S * .55, S * .4, 0, S * .5, S * .5, S * .8); g.addColorStop(0, '#2a1a5e'); g.addColorStop(.5, '#120e38'); g.addColorStop(1, '#05061a'); c.fillStyle = g; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'lighter';
  for (const [x, y, s] of pts.bg) { c.globalAlpha = .25 + .5 * abs(sin(t * (.4 + s) + x * 40)); c.fillStyle = s > .8 ? '#ffd9a8' : '#bcd2ff'; const z = s > .95 ? S * .006 : S * .0028; c.fillRect(x * S, y * S, z, z); }
  const a = -.7 + yaw, ca = cos(a), sa = sin(a), e = .42, sw = x => sin(t * 1.3 + x * 1.5) * .11 * (1 - x * .75), pr = (x, y, z) => { y += sw(x) + .1; const X = x * ca + z * sa, Z = -x * sa + z * ca, Y = y * cos(e) - Z * sin(e), q = 5 / (5 - Z); return [S * .56 + X * S * .275 * q, S * .5 - Y * S * .275 * q, Z, q]; };
  const pal = ['#5f7bff', '#58d4ff', '#c884ff', '#ff8ad0'];
  for (const [x, y, z, u, k, r] of pts.w) { let yy = y; if (k === 3) yy += sin(t * 1.3) * .22 * (abs(z) - .38); const [X, Y, Z, q] = pr(x, yy, z), tw = .55 + .45 * sin(t * 2 * (r + .4) + r * 60); c.globalAlpha = clamp((.32 + .5 * (Z + .6)) * tw * (k === 1 ? .9 : .72), .05, 1); c.fillStyle = k === 1 ? '#ffe9c4' : pal[floor((u * 2.2 + r * 1.6) % 4)]; const s = S * (r > .985 ? .0095 : r > .9 ? .0052 : .0031) * q; c.fillRect(X - s / 2, Y - s / 2, s, s); if (r > .985) { c.globalAlpha *= .5; c.fillRect(X - s * 2.4, Y - s * .09, s * 4.8, s * .18); c.fillRect(X - s * .09, Y - s * 2.4, s * .18, s * 4.8); } }
  // constellation bones
  const B = [[1.05, .1, .1], [.6, .4, .05], [.05, .36, 0], [-.5, .24, .03], [-1, .1, 0], [-1.4, .02, 0], [-1.85, 0, .6]].map(p => pr(...p)), B2 = [B[5], pr(-1.85, 0, -.6)], B3 = [pr(.4, -.2, .36), pr(-.02, -.5, 1.05)]; c.strokeStyle = '#d8e6ff'; c.lineWidth = S * .0022; c.globalAlpha = .5; for (const l of [B, B2, B3, [B[1], B3[0]]]) { c.beginPath(); l.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
  c.globalAlpha = 1; for (const [x, y] of [...B, B2[1], ...B3]) { const h = c.createRadialGradient(x, y, 0, x, y, S * .024); h.addColorStop(0, '#fff'); h.addColorStop(.25, 'rgba(170,200,255,.6)'); h.addColorStop(1, 'rgba(120,150,255,0)'); c.fillStyle = h; c.fillRect(x - S * .03, y - S * .03, S * .06, S * .06); }
  c.globalCompositeOperation = 'source-over'; const [ex, ey] = pr(.86, .02, .36), s = S * .027; c.fillStyle = '#0a0a24'; c.beginPath(); c.arc(ex, ey, s, 0, 7); c.fill(); c.strokeStyle = '#ffe9c4'; c.lineWidth = S * .004; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + s * .3, ey - s * .35, s * .34, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,233,196,.8)'; c.lineWidth = S * .004; c.beginPath(); const m = [[1.2, -.06, .13], [1.0, -.14, .3], [.76, -.12, .4]].map(p => pr(...p)); c.moveTo(m[0][0], m[0][1]); c.quadraticCurveTo(m[1][0], m[1][1], m[2][0], m[2][1]); c.stroke();
}

/* Ink: a long river spirit in a few loaded brush strokes on wet paper. */
function ink(c, S, t) {
  const r = rnd(23); c.fillStyle = '#f3ece0'; c.fillRect(0, 0, S, S); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(120,95,60,${r() * .05})`; c.fillRect(r() * S, r() * S, r() * S * .03, S * .0015); }
  const wash = (x, y, R, a, col = '40,46,58') => { for (let i = 0; i < 5; i++) { const X = x + (r() - .5) * R * .7, Y = y + (r() - .5) * R * .5, q = R * (.5 + r() * .7), g = c.createRadialGradient(X, Y, q * .1, X, Y, q); g.addColorStop(0, `rgba(${col},${a * .5})`); g.addColorStop(.82, `rgba(${col},${a * .42})`); g.addColorStop(.93, `rgba(${col},${a * .75})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(X - q, Y - q, q * 2, q * 2); } };
  c.fillStyle = '#d8412c'; c.beginPath(); c.arc(S * .7, S * .25, S * .135, 0, 7); c.fill(); for (let i = 0; i < 260; i++) { const a = r() * 7, q = S * .135 * (.75 + r() * .28); c.fillStyle = 'rgba(243,236,224,.35)'; c.fillRect(S * .7 + cos(a) * q, S * .25 + sin(a) * q, S * .006, S * .002); }
  wash(S * .2, S * .74, S * .2, .07); wash(S * .75, S * .84, S * .24, .07); wash(S * .5, S * .6, S * .2, .045, '50,90,110');
  // One stroke: many bristles, each running dry at its own point.
  const cr = (p, u) => { const n = p.length - 1, i = min(floor(u * n), n - 1), f = u * n - i, q = k => p[clamp(k, 0, n)], z = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map(d => .5 * (2 * z[1][d] + (z[2][d] - z[0][d]) * f + (2 * z[0][d] - 5 * z[1][d] + 4 * z[2][d] - z[3][d]) * f * f + (3 * z[1][d] - z[0][d] - 3 * z[2][d] + z[3][d]) * f * f * f)); };
  const stroke = (p, w, o = {}) => { const { dark = .8, dry = .5, col = '22,24,32' } = o, len = 70, B = floor(26 + max(...[.2, .5, .8].map(w)) * 900), C = [], D = []; for (let i = 0; i <= len; i++) { const u = i / len, a = cr(p, u), b = cr(p, min(1, u + .01)), a0 = cr(p, max(0, u - .01)), dx = b[0] - a0[0], dy = b[1] - a0[1], l = hypot(dx, dy) || 1; C.push(a); D.push([-dy / l, dx / l]); }
    for (let b = 0; b < B; b++) { const e = b / (B - 1) * 2 - 1, load = r(), jit = (r() - .5) * .05, end = 1 - dry * pow(r(), 2.2) * (.35 + .65 * abs(e)), al = dark * (.35 + .65 * load) * (abs(e) > .9 ? .75 : 1); let on = false; c.lineCap = 'butt'; for (let i = 0; i < len; i++) { const u = i / len; if (u > end && r() > .3) { on = false; continue; } if (dry > .3 && load < .25 && sin(i * .9 + b) > .55) { on = false; continue; } const k = w(u), x = (C[i][0] + D[i][0] * (e + jit) * k) * S, y = (C[i][1] + D[i][1] * (e + jit) * k) * S, k2 = w((i + 1) / len), x2 = (C[i + 1][0] + D[i + 1][0] * (e + jit) * k2) * S, y2 = (C[i + 1][1] + D[i + 1][1] * (e + jit) * k2) * S; c.strokeStyle = `rgba(${col},${al * (1 - u * .25)})`; c.lineWidth = max(.6, 2.6 * k * S / B); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); } } };
  const s = sin(t * 1.1) * .008, body = [[.345, .335 + s], [.3, .43], [.36, .53], [.52, .555 - s], [.67, .6], [.7, .71], [.58, .785 + s], [.41, .765], [.27, .8], [.17, .885], [.09, .87 - s]];
  // fins of the back, then body, then head
  for (let i = 0; i < 15; i++) { const u = .1 + i * .052, a = cr(body, u), b = cr(body, u + .02), dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy), sd = 1, nx = dy / l * sd, ny = -dx / l * sd, L = .07 * sin(u * PI) + .022; stroke([[a[0] + nx * .025, a[1] + ny * .025], [a[0] + nx * L + dx * .5, a[1] + ny * L + dy * .5], [a[0] + nx * L * 1.5 + dx * 1.9, a[1] + ny * L * 1.5 + dy * 1.9]], q => .011 * (1 - q * .85), { dry: .7, dark: .7 }); }
  stroke(body, u => .046 * pow(sin(PI * min(1, u * .82 + .16)), .8) * (1 - .55 * u) + .008, { dry: .3, dark: .5, col: '46,58,74' }); stroke(body.map(([x, y]) => [x + .008, y + .014]), u => .024 * sin(PI * (u * .85 + .12)) * (1 - .5 * u) + .003, { dry: .75, dark: .85 });
  for (const [x, y, d] of [[.335, .53, -1], [.42, .56, -1], [.64, .755, 1], [.5, .79, 1]]) { stroke([[x, y], [x + .015 * d, y + .055], [x - .012, y + .1]], u => .015 * (1 - u * .6), { dry: .2 }); for (const k of [-1, 0, 1]) stroke([[x - .012, y + .095], [x - .012 + k * .018, y + .118], [x - .014 + k * .03, y + .122]], () => .004, { dry: 0 }); }
  for (let i = 0; i < 5; i++) stroke([[.1, .87 - s], [.06 - i * .004, .83 - i * .02], [.05 + i * .02, .77 - i * .012]], u => .009 * (1 - u * .8), { dry: .8 });
  const hx = .335, hy = .27 + s; stroke([[hx + .075, hy + .035], [hx + .02, hy - .012], [hx - .05, hy + .01], [hx - .118, hy + .045]], u => .058 * (1 - u * .52), { dry: .12, dark: .5, col: '46,58,74' }); stroke([[hx + .08, hy - .005], [hx + .01, hy - .05], [hx - .06, hy - .025], [hx - .125, hy + .025]], u => .014 * (1 - u * .5), { dry: .5 });
  for (const [x, w] of [[.045, .1], [.0, .12]]) stroke([[hx + x, hy - .04], [hx + x + .05, hy - w * .85], [hx + x + .1, hy - w * 1.12]], u => .02 * sin(PI * (u * .8 + .15)), { dry: .35 });
  for (let i = 0; i < 9; i++) stroke([[hx + .07 + i * .003, hy + .0 + i * .012], [hx + .13 + i * .004, hy + .0 + i * .022 + s * 2], [hx + .175 - i * .004, hy - .025 + i * .032 + s * 3]], u => .01 * (1 - u * .9), { dry: .8 });
  for (const [a, b] of [[-.09, .03], [-.02, .1]]) stroke([[hx - .105, hy + .06], [hx - .17, hy + .05 + a * .5 + s], [hx - .235, hy + .03 + b * .8 - s * 2], [hx - .27, hy + .09 + b * .9]], u => .005 * (1 - u * .7), { dry: .1 });
  const ex = (hx - .03) * S, ey = (hy + .012) * S; c.fillStyle = '#f7f1e6'; c.beginPath(); c.ellipse(ex, ey, S * .021, S * .019, -.2, 0, 7); c.fill(); c.fillStyle = '#14141c'; c.beginPath(); c.arc(ex - S * .004, ey, S * .0125, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - S * .007, ey - S * .005, S * .0042, 0, 7); c.fill();
  c.fillStyle = '#14141c'; c.beginPath(); c.ellipse((hx - .125) * S, (hy + .036) * S, S * .012, S * .009, .3, 0, 7); c.fill(); stroke([[hx - .12, hy + .068], [hx - .08, hy + .08], [hx - .04, hy + .066]], () => .0032, { dry: 0 });
  for (let i = 0; i < 34; i++) { c.fillStyle = `rgba(22,24,32,${.2 + r() * .6})`; c.beginPath(); c.arc(S * (.45 + r() * .5), S * (.42 + r() * .5), S * .0035 * r() + .5, 0, 7); c.fill(); }
  c.fillStyle = '#d8412c'; c.fillRect(S * .855, S * .83, S * .06, S * .06); c.fillStyle = '#f3ece0'; for (const [x, y, q] of [[.885, .869, .011], [.87, .852, .006], [.885, .846, .006], [.9, .852, .006]]) { c.beginPath(); c.arc(S * x, S * y, S * q, 0, 7); c.fill(); }
}

/* Pixels: 13 columns, mirrored. Every dot placed by hand, two frames, sixteen colours. */
const PIX = { '.': 0, k: '#1b1033', c: '#ff5d8f', C: '#ff8fb0', d: '#c23a78', w: '#fff6e0', s: '#ffd6e8', b: '#5b3fd6', B: '#8a6cff', D: '#3a2596', e: '#fff', p: '#17102e', y: '#ffd447', o: '#ff9d3c', g: '#5fe0b0' };
const ROWS = ['.........kkkk', '......kkkCCcc', '....kkCCCCccc', '...kCCwwCcccc', '..kCCwwwwcccs', '.kCCcwwwwccss', '.kCcccwwccccs', 'kCccccccccccc', 'kcsscccccwwcc', 'kccssccccwwwc', 'kddcccccccwwc', '.kkddddcccccc', '...kkkkdddddd', '...kBBbkkkkkk', '..kBBbbbBBBBB', '..kBbkkkbBBBB', '.kBbkeekpbBBB', '.kbbkepppkbBB', '.kbbkpppekbbo', '..kbbkkkkbboy', '...kbbssbbbky', '...kDbbbbbbbk', '..kDkDDbbbbbg', '..kk.kkDDDDgg', '.....kookkkDk', '....kooo..kk.'];
function pixel(c, S, t) {
  const fr = floor(t * 3) % 2, hop = [0, 0, -1, -2, -2, -1, 0, 0][floor(t * 7) % 8], u = floor(S / 40), W = u * 40, ox = floor((S - W) / 2); c.fillStyle = '#2b1a5a'; c.fillRect(0, 0, S, S); const P = (x, y, col) => { c.fillStyle = col; c.fillRect(ox + x * u, ox + y * u, u, u); }, r = rnd(5);
  for (let y = 0; y < 41; y++) for (let x = -1; x < 41; x++) { const v = y / 30 + ((x + y) % 2) * .09; P(x, y, v < .33 ? '#2b1a5a' : v < .66 ? '#46277c' : v < .97 ? '#7a3b93' : '#7a3b93'); }
  for (let i = 0; i < 26; i++) { const x = floor(r() * 40), y = floor(r() * 22); if ((floor(t * 2) + i) % 5) P(x, y, i % 3 ? '#c9a4ff' : '#fff0b0'); }
  for (let y = 33; y < 41; y++) for (let x = -1; x < 41; x++) P(x, y, y === 33 ? '#6fe39a' : y === 34 ? ((x * 7) % 3 ? '#43b97f' : '#6fe39a') : (x * 5 + y * 3) % 7 ? '#2b7f6b' : '#236a5e');
  for (const [x, h] of [[3, 4], [34, 5], [37, 3]]) for (let y = 0; y < h; y++) { P(x, 32 - y, '#e8dcff'); if (y === h - 1) for (let k = -1; k < 2; k++) { P(x + k, 32 - y, '#54d6ff'); if (!k) P(x, 31 - y, '#a6f0ff'); } }
  for (let x = 11; x < 29; x++) if (x + hop > 10) P(x, 34, '#1d5b52');
  // wings behind
  const w = fr ? [[4, 20], [3, 21], [2, 22], [2, 23], [3, 24]] : [[4, 17], [3, 16], [2, 15], [1, 15], [1, 16]]; for (const m of [0, 1]) for (const [i, [x, y]] of w.entries()) for (let k = 0; k < 5 - i * .6; k++) { const X = x + k + 3, Y = y + (k > 2 ? 1 : 0) + hop; P(m ? 39 - X : X, Y, k === 0 || i === 0 || i === 4 ? '#1b1033' : i % 2 ? '#ff9d3c' : '#ffd447'); }
  ROWS.forEach((R, y) => [...R].forEach((ch, x) => { if (!PIX[ch]) return; let col = PIX[ch]; if (floor(t * 1.2) % 4 === 3 && t * 1.2 % 1 < .3 && y >= 16 && y <= 18 && x >= 5 && x <= 8) col = y === 17 ? '#1b1033' : '#5b3fd6'; const sq = hop === 0 && y < 13 && fr ? 0 : 0; P(7 + x, 7 + y + hop + sq, col); const mch = (y >= 16 && y <= 18 && x >= 5 && x <= 8) ? ROWS[y][x] : ch; P(32 - x, 7 + y + hop, PIX[mch] && !(floor(t * 1.2) % 4 === 3 && t * 1.2 % 1 < .3) ? PIX[mch] : col); }));
}

/* Stained glass: coloured panes held in lead, with light coming through from behind. */
function stained() {
  const pane = (d, a, b, k = '') => `<path d="${d}" fill="url(#sg-${a}-${b})" ${k}/>`, defs = new Set(), P = (d, a, b) => { defs.add(a + '-' + b); return pane(d, a, b); };
  const C = { t: ['#8ff5e2', '#12a596'], b: ['#8fd0ff', '#1b56c8'], v: ['#d9a8ff', '#6a2cc0'], r: ['#ff9e8a', '#cf2436'], y: ['#fff0a0', '#f2a51c'], g: ['#d6f58a', '#3e9a2c'], p: ['#ffb8dc', '#d23a8c'], w: ['#ffffff', '#cfe4ea'], n: ['#4a5fb8', '#141f58'] };
  const half = [['M200 168C150 96 92 52 40 58C26 84 34 118 54 142Z', 't', 1], ['M54 142C34 118 26 84 40 58C22 62 12 96 18 128C26 152 40 160 54 142Z', 'b', 1], ['M200 178L54 142C40 160 40 184 58 204L128 206Z', 'v', 1], ['M200 188L128 206C104 218 84 226 74 222L58 204L128 206Z', 'p', 1], ['M58 204C40 184 30 168 18 170C16 196 38 224 74 222Z', 'r', 1],
    ['M196 206C160 214 126 230 104 254L150 290Z', 'y', 1], ['M104 254C84 274 82 304 100 326L150 290Z', 'g', 1], ['M100 326C112 348 140 352 158 336L150 290Z', 't', 1], ['M196 206L150 290L158 336C178 316 192 276 198 236Z', 'b', 1]];
  const R = (x, y, r, a) => { defs.add(a + '-0'); return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sg-${a}-0)"/>`; };
  let w = half.map(([d, a]) => P(d, a, 0)).join('') + R(78, 104, 21, 'y') + R(78, 104, 9, 'n') + R(116, 292, 14, 'r') + R(116, 292, 5.5, 'w') + P('M118 132C104 118 100 100 106 88C122 96 132 112 134 128Z', 'v', 0);
  const bg = []; for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 16, b = a + PI / 8, r = 330; bg.push(`<path d="M200 196L${200 + cos(a) * r} ${196 + sin(a) * r}L${200 + cos(b) * r} ${196 + sin(b) * r}Z" fill="${['#1a2f73', '#22408c', '#17265f', '#2a4b9c'][i * 3 % 4]}"/>`); }
  const body = P('M200 196C178 196 172 214 176 238C180 276 190 322 200 344C210 322 220 276 224 238C228 214 222 196 200 196Z', 'y', 0) + P('M177 244C190 252 210 252 223 244L220 268C208 276 192 276 180 268Z', 'r', 0) + P('M182 284C192 290 208 290 218 284L212 308C206 313 194 313 188 308Z', 'v', 0)
    + P('M200 120C166 118 152 142 156 168C160 194 180 208 200 208C220 208 240 194 244 168C248 142 234 118 200 120Z', 'w', 0) + P('M200 120C182 119 166 126 159 142C176 134 190 142 200 158C210 142 224 134 241 142C234 126 218 119 200 120Z', 'v', 0) + `<ellipse cx="180" cy="168" rx="15" ry="18" fill="#101a4a"/><ellipse cx="220" cy="168" rx="15" ry="18" fill="#101a4a"/>`;
  const el = `<g stroke="#0c1026" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round">${bg.join('')}<circle cx="200" cy="196" r="172" fill="none"/><g class="sg-w">${w}</g><g class="sg-w2" transform="translate(400 0) scale(-1 1)"><g class="sg-w">${w}</g></g><path d="M188 122C176 84 150 66 134 74C124 82 134 96 144 90M212 122C224 84 250 66 266 74C276 82 266 96 256 90" fill="none" stroke-width="6"/>${body}</g>`;
  return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" role="img"><defs>${[...defs].map(k => { const a = k[0]; return `<radialGradient id="sg-${k}" cx=".42" cy=".36" r=".78"><stop offset="0" stop-color="${C[a][0]}"/><stop offset="1" stop-color="${C[a][1]}"/></radialGradient>`; }).join('')}<radialGradient id="sg-l" cx=".5" cy=".46" r=".62"><stop offset="0" stop-color="#fff6cf" stop-opacity=".3"/><stop offset=".5" stop-color="#ffe9a8" stop-opacity=".1"/><stop offset="1" stop-color="#050a2a" stop-opacity="0"/></radialGradient><filter id="sg-t"><feTurbulence type="fractalNoise" baseFrequency=".035 .02" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.5 0 0 0 -.62"/></filter></defs><rect width="400" height="400" fill="#0c1026"/>${el}<rect width="400" height="400" filter="url(#sg-t)" opacity=".42" style="mix-blend-mode:soft-light"/><rect class="sg-glow" width="400" height="400" fill="url(#sg-l)" style="mix-blend-mode:screen"/><g fill="#fff"><circle cx="175" cy="161" r="5"/><circle cx="215" cy="161" r="5"/><circle cx="185" cy="175" r="2.4"/><circle cx="225" cy="175" r="2.4"/></g><path d="M192 190C196 196 204 196 208 190" fill="none" stroke="#0c1026" stroke-width="4" stroke-linecap="round"/></svg>`;
}

/* Cut paper: eleven layers of card, each casting a shadow on the one behind. */
function paper() {
  const L = (d, f, c = '') => `<path d="${d}" fill="${f}" class="${c}"/>`, lay = (s, c = '') => `<g filter="url(#pp-s)" class="${c}">${s}</g>`, leaf = (x, y, s, a, f) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${L('M0 0C-14 -16 -14 -42 0 -60C14 -42 14 -16 0 0Z', f)}<path d="M0 -4V-46" stroke="#0003" stroke-width="2" fill="none"/></g>`;
  const pine = (x, y, s, f, g) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M-4 0H4V-20H-4Z', '#7a4630')}${L('M0 -92L16 -62H8L24 -38H12L30 -12H-30L-12 -38H-24L-8 -62H-16Z', f)}${L('M0 -92L16 -62H8L24 -38H12L30 -12H0Z', g)}</g>`;
  return `<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" role="img"><defs><filter id="pp-s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="2" dy="6" stdDeviation="4.5" flood-color="#2a0f2e" flood-opacity=".42"/></filter><filter id="pp-g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .15 0 0 0 0 .2 .55 0 0 0 -.2"/></filter></defs>
  <rect width="400" height="400" fill="#ffb27a"/>${lay(L('M0 0H400V214C330 176 280 230 214 200C140 166 70 226 0 190Z', '#ff8f6b'))}${lay(L('M0 0H400V120C340 96 300 140 230 116C150 90 80 142 0 104Z', '#f26b66'))}${lay(L('M0 0H400V46C330 70 280 34 200 52C120 70 60 36 0 58Z', '#c9466b'))}
  ${lay('<circle cx="296" cy="104" r="44" fill="#fff0c9"/><circle cx="284" cy="96" r="7" fill="#f7dca4"/><circle cx="308" cy="116" r="10" fill="#f7dca4"/>')}
  ${lay(L('M0 330C80 300 140 322 210 312C290 300 340 318 400 302V400H0Z', '#8a3a68'))}
  <g class="pp-b">${lay(L('M306 262C340 262 362 282 384 268C378 300 344 312 306 296Z', '#3fae8d'))}
  ${lay(L('M92 268C84 300 88 340 96 352H142C146 334 144 308 150 292Z', '#2f8f7a') + L('M262 280C256 312 262 340 268 352H314C318 332 314 300 320 280Z', '#2f8f7a'))}
  <g class="pp-t">${lay(pine(150, 150, .98, '#1f6f64', '#17574f') + pine(258, 158, .82, '#1f6f64', '#17574f'))}${lay(L('M118 176C150 116 178 82 200 76C224 84 262 134 292 182Z', '#5b4a8a') + L('M200 76C224 84 262 134 292 182H226C224 150 214 110 200 76Z', '#463873') + L('M200 76C190 80 178 94 168 110L182 106L192 118L204 104L216 116L230 110C220 92 210 80 200 76Z', '#fff4e4'))}${lay(pine(112, 206, .74, '#2f9478', '#237762') + pine(178, 176, .72, '#2f9478', '#237762') + pine(290, 206, .66, '#2f9478', '#237762') + pine(232, 178, .56, '#37a586', '#2a866c'))}</g>
  ${lay(L('M66 278C66 206 126 160 204 160C284 160 336 208 338 278Z', '#e8a33d'))}${lay([['M112 262L104 226L132 200L164 212L166 250L142 270Z', '#f7c765'], ['M178 250L176 210L204 188L234 208L232 250L206 266Z', '#ffd989'], ['M244 250L246 212L274 200L304 228L296 262L270 270Z', '#f7c765']].map(a => L(...a)).join(''))}${lay(L('M124 252L120 230L136 214L154 222L155 244L141 256Z', '#d9822b') + L('M190 242L189 218L205 206L222 217L221 242L206 252Z', '#d9822b') + L('M256 243L257 221L274 213L291 232L286 253L271 258Z', '#d9822b'))}
  ${lay(L('M54 270C120 292 280 292 350 270C352 290 336 304 306 308C240 316 160 316 98 308C70 304 52 290 54 270Z', '#c9692c'))}
  ${lay(L('M150 290C144 320 146 344 152 358H204C208 336 204 312 210 294Z', '#4fc3a0') + L('M216 294C212 322 216 344 222 358H270C276 334 270 310 276 290Z', '#4fc3a0') + [160, 176, 192, 230, 245, 260].map(x => L(`M${x - 7} 358C${x - 7} 346 ${x + 7} 346 ${x + 7} 358Z`, '#fff0c9')).join(''))}
  <g class="pp-h">${lay(L('M112 282C96 262 92 240 86 226C74 196 36 190 20 214C6 236 14 266 40 274C62 280 72 300 104 306Z', '#4fc3a0'))}${lay(L('M22 246C34 262 58 262 70 250C68 268 44 278 30 268Z', '#fff0c9'))}<circle cx="42" cy="228" r="11.5" fill="#fff"/><circle cx="40" cy="229" r="8" fill="#2a1430"/><circle cx="37" cy="225" r="2.8" fill="#fff"/><circle cx="60" cy="243" r="7" fill="#ff8f8f" opacity=".75"/><path d="M22 247C30 254 40 255 48 250" stroke="#1d6b58" stroke-width="3" fill="none" stroke-linecap="round"/>${lay(leaf(62, 202, .62, 18, '#ffd989') + leaf(72, 206, .5, 52, '#f7c765'))}</g></g>
  ${lay(L('M0 362C60 340 110 366 176 356C250 344 320 370 400 346V400H0Z', '#5a2456'))}${lay(leaf(30, 392, 1.1, -24, '#3f8f7c') + leaf(44, 396, 1.25, 8, '#57b394') + leaf(350, 398, 1.2, -10, '#3f8f7c') + leaf(368, 396, 1.35, 22, '#57b394') + leaf(382, 398, 1, 44, '#3f8f7c'))}
  <rect width="400" height="400" filter="url(#pp-g)" opacity=".4" style="mix-blend-mode:multiply"/></svg>`;
}
root.OTHERS = { voxel, origami, stars, ink, pixel, stained, paper };
})(self);
