// Look closer: one creature on its own, to orbit, zoom into and pet (CRE-016). Pictures and shapes come from figures/turn.py.
// Two steps on the graphics chip. First, color and stack the layers for each direction, the way art.js does. Then wrap a light 3D shape in the three nearest pictures.
(root => {
  const G = root.Genetics, DIR = root.TURNS || 'turn/', RAD = Math.PI / 180, FAR = 13.7, MID = 1.36, LENS = 3.75, CELL = 640, COLS = 6, ROWS = 5, HOME = [-12, 5];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion:reduce)'), LAYERS = ['body', 'face', 'crest', 'tail'];
  const FLAT = 'attribute vec2 a;varying vec2 q;void main(){q=a;gl_Position=vec4(a,0.,1.);}';
  const STACK = `precision highp float; varying vec2 q; uniform float view, face, fade; uniform vec3 cMain, cPale, cSecond, cAccent, cInk, cIris, mark;
    uniform sampler2D ${LAYERS.flatMap(n => [n + 'L', n + 'C']).join(', ')}, marksC, reach; ${LAYERS.map(n => `uniform vec4 ${n}B; uniform vec2 ${n}G;`).join(' ')}
    vec3 lin(vec3 v){ return mix(v / 12.92, pow((v + .055) / 1.055, vec3(2.4)), step(.04045, v)); }
    vec3 srgb(vec3 v){ v = clamp(v, 0., 1.); return mix(v * 12.92, 1.055 * pow(max(v, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, v)); }
    vec4 paint(sampler2D L, sampler2D C, vec4 B, vec2 G, float i, vec2 p, float m, float f){
      vec2 u = (p - B.xy) / (B.zw - B.xy); if (i < 0. || u.x <= 0. || u.y <= 0. || u.x >= 1. || u.y >= 1.) return vec4(0.);
      vec2 at = (vec2(mod(i, G.x), floor(i / G.x)) + clamp(u, .003, .997)) / G; vec4 l = texture2D(L, at); if (l.a < .004) return vec4(0.);
      vec2 h = vec2(at.x * .5, at.y); vec3 k = texture2D(C, h).rgb, x = texture2D(C, h + vec2(.5, 0.)).rgb; float e = max(0., x.r - .032) / .968, w = x.g; m *= k.r; k.r -= m; float g = k.r * f; k.r -= g; k.b += g;
      float own = max(0., 1. - w - k.r - k.g - k.b - m - e); vec3 v = lin(min(l.rgb / l.a, 1.)) / .8, y = v / .8, t = min(y, 1.), hi = max(y - 1., 0.) * .7, iw = clamp((v - .5) / .35, 0., 1.);
      return vec4(srgb(own * v + t * (k.r * cMain + k.g * cPale + k.b * cSecond + m * cInk + e * cAccent) + hi * (k.r + k.g + k.b + m + e) + w * v * (cIris * 1.5 * (1. - iw) + iw)), 1.) * l.a; }
    void main(){ vec2 p = q * vec2(.5, -.5) + .5, g = bodyG; float m = clamp((dot(texture2D(marksC, (vec2(mod(view, g.x), floor(view / g.x)) + clamp(p, .002, .998)) / g).rgb, mark) - .314) / .37, 0., 1.), high = texture2D(reach, (vec2(mod(view, ${COLS}.), floor(view / ${COLS}.)) + vec2(p.x, 1. - p.y)) / vec2(${COLS}., ${ROWS}.)).b * 4. - .5, f = clamp((1.287 - high) / 1.096, 0., 1.) * .8 * fade;
      vec4 c = paint(bodyL, bodyC, bodyB, bodyG, view, p, m, f), o = paint(tailL, tailC, tailB, tailG, view, p, 0., 0.); c = o + c * (1. - o.a);
      o = paint(faceL, faceC, faceB, faceG, face, p, m, f); c = o + c * (1. - o.a); o = paint(crestL, crestC, crestB, crestG, view, p, 0., 0.); gl_FragColor = o + c * (1. - o.a); }`;
  const WRAP = `attribute vec3 a, n; varying vec3 P, N; uniform vec3 C, R, U, F; uniform vec2 half_, mid; uniform float size, squash;
    void main(){ P = a; N = n; vec3 s = a; s.z *= squash; s.xy *= 2. - squash; s -= C; float d = dot(s, F); vec2 e = vec2(dot(s, R), dot(s, U)) / d * ${(LENS * 2).toFixed(2)}; gl_Position = vec4((e * size * .5 + mid) / half_ * d, (d - ${FAR}) / 4. * d, d); }`;
  const SHOW = `precision highp float; varying vec3 P, N; uniform sampler2D shots, reach; uniform vec3 vC[3], vR[3], vU[3], vF[3]; uniform vec2 vA[3]; uniform vec3 vW; uniform float soft;
    vec4 shot(int i, float w, inout float sum, inout float edge, inout float seen){ vec3 C, R, U, F; vec2 A; if (i == 0) { C = vC[0]; R = vR[0]; U = vU[0]; F = vF[0]; A = vA[0]; } else if (i == 1) { C = vC[1]; R = vR[1]; U = vU[1]; F = vF[1]; A = vA[1]; } else { C = vC[2]; R = vR[2]; U = vU[2]; F = vF[2]; A = vA[2]; }
      if (w <= 0.) return vec4(0.); vec3 s = P - C; float d = dot(s, F); vec2 p = .5 + vec2(dot(s, R), dot(s, U)) / d * ${LENS}, far = texture2D(reach, (A + clamp(p, .002, .998)) / vec2(${COLS}., ${ROWS}.)).rg; w *= .001 + smoothstep(.0, .5, dot(normalize(N), -F)); if (d > ((far.r * 255. + far.g) / 255. - .5) * 8. + ${FAR} + .09) w *= .0005; vec2 G = vec2(${COLS}., ${ROWS}.), at = (A + clamp(p, .008, .992)) / G, h = vec2(.006, 0.) / G.x, v = vec2(0., .006) / G.y; vec4 t = texture2D(shots, at); seen += w; edge += w * t.a; float m = min(min(texture2D(shots, at + h).a, texture2D(shots, at - h).a), min(texture2D(shots, at + v).a, texture2D(shots, at - v).a)); m = min(m, t.a); w *= .0004 + m * m * m * m; sum += w; return t * w; } /* a picture that only caught an edge hardly counts */
    void main(){ float w = 0., e = 0., s = 0.; vec4 c = shot(0, vW.x, w, e, s); c += shot(1, vW.y, w, e, s); c += shot(2, vW.z, w, e, s); float a = min(1., mix(smoothstep(.3, .75, c.a / max(w, 1e-6)), e / max(s, 1e-6), smoothstep(.93, .995, vW.x)) * 1.25); if (a < .04 || c.a <= 0.) discard; /* at a picture, its own outline is best; in between, the shape's */ if (soft < .5 ? a < .9 : a >= .9) discard; gl_FragColor = vec4(c.rgb / c.a, 1.) * a; }`;

  // How far each direction could see, so a picture is never used for a part that was hidden from it.
  const REACH = `precision highp float; varying vec3 P, N; uniform vec3 C, F; void main(){ float d = clamp((dot(P - C, F) - ${FAR}) / 8. + .5, 0., .999) * 255.; gl_FragColor = vec4(floor(d) / 255., fract(d), clamp((P.z + .5) / 4., 0., 1.), 1.); }`, SPOT = 384;

  // Where the camera is for a turn and a height, in degrees.
  function eye(a, h) { a *= RAD; h *= RAD; const D = [-Math.sin(a) * Math.cos(h), -Math.cos(a) * Math.cos(h), Math.sin(h)], R = [Math.cos(a), -Math.sin(a), 0], F = D.map(v => -v); return { D, R, F, C: [D[0] * FAR, D[1] * FAR, D[2] * FAR + MID], U: [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]] }; }
  let gl, stack, wrap, deep, cv, open = null, unit = 0;
  function program(vs, fs) { const p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return { p, at: k => u[k] ??= gl.getUniformLocation(p, k) }; }
  function setup() {
    try {
      cv = document.createElement('canvas'); gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: true }); if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 || (unit = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) - 1) < 11) return gl = null;
      stack = program(FLAT, STACK); wrap = program(WRAP, SHOW); deep = program(WRAP, REACH); stack.tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, stack.tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); cv.addEventListener('webglcontextlost', () => { gl = null; open?.plain(); }); return gl;
    } catch (e) { console.warn('No close-up drawing', e); return gl = null; }
  }
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  const blank = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  async function texture(src, soft) { const i = await image(src); if (!gl) throw new Error('No graphics'); const t = blank(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, soft); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); return t; }
  function shape(parts) {   // one shape from body, crest and tail, with soft normals
    const P = [], I = []; for (const m of parts) { const n = P.length / 3; for (const v of m.p) P.push(v / 1000); for (const i of m.f) I.push(i + n); } const N = new Float32Array(P.length);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) N[q + k] += n[k]; }
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; return { p: buf(gl.ARRAY_BUFFER, new Float32Array(P)), n: buf(gl.ARRAY_BUFFER, N), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I)), count: I.length };
  }

  /* One visit. v is a creature the game keeps alive: it blinks and changes mood there. */
  function look(v, { info, pet, done }) {
    if (open) return; const g = v.g, o = document.createElement('div'), A = Art.parts(g), at = `${DIR}${g.species}/`, faces = {}, T = {}; let meta = null, views = [], worn = [], solid = null, frame_ = null, ready = false, gone = false, raf = 0, last = performance.now();
    let az = HOME[0], el = HOME[1], va = 0, ve = 0, reveal = 0, zoom = 1, zoomTo = 1, px = 0, py = 0, pxTo = 0, pyTo = 0, up = 0, sq = 0, W = 0, H = 0, D = 1, base = 1; const touch = new Map(); let pinch = null, tap = null, lastTap = 0, wide = false;
    o.className = 'look'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', `Your ${g.species}`); o.style.setProperty('--c', Art.COLOR[G.shown(g, 'color')[0]][0]);
    o.innerHTML = `<div class="stage" tabindex="0" role="img" aria-label="${Art.label(g)}. Drag or use the arrow keys to turn."><i class="shade"></i><canvas class="glow"></canvas><canvas class="flat"></canvas><canvas class="glow"></canvas></div><button type="button" class="x" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg></button><section><button type="button" class="more" aria-expanded="false"><i></i><b>${g.species}</b><span>${g.genus}</span></button><div class="rest"><div>${info}</div></div></section>`;
    document.body.append(o); const stage = o.firstChild, [back, flat, front] = o.querySelectorAll('canvas'), shade = o.querySelector('.shade'), more = o.querySelector('.more');
    for (const [c, f] of [[back, 0], [front, 1]]) { c.width = c.height = 800; Art.aura(c.getContext('2d'), G.shown(g, 'aura')[0], 800, f); }
    Art.draw(g, 'still', 800).then(p => { flat.width = flat.height = 800; flat.getContext('2d').drawImage(p, 0, 0); });
    if (gl || setup()) { flat.before(cv); cv.className = 'gl'; load().catch(e => { console.warn('Only the front', e); plain(); }); } else plain();
    function plain() { ready = false; o.classList.remove('ready'); az = HOME[0]; el = HOME[1]; }

    async function load() {
      const r = await fetch(at + 'turn.json'); if (!r.ok) throw new Error('No pictures'); meta = await r.json(); const want = { body: 'body', crest: 'crest-' + A.crest, tail: 'tail-' + A.tail };
      await Promise.all([...Object.entries(want).flatMap(([k, n]) => [texture(`${at}${n}-light.webp`, true).then(t => T[k + 'L'] = t), texture(`${at}${n}-code.webp`, false).then(t => T[k + 'C'] = t)]), texture(`${at}marks-${A.mark > 2 ? 1 : 0}-code.webp`, false).then(t => T.marksC = t)]);
      if (gone) return drop(); gl.useProgram(stack.p); for (const [k, n] of Object.entries(want)) box(k, meta[n]);
      for (const [k, c] of Object.entries(A.colors)) gl.uniform3fv(stack.at('c' + k[0].toUpperCase() + k.slice(1)), c);
      gl.uniform3f(stack.at('mark'), ...[0, 1, 2].map(k => +(A.mark >= 0 && A.mark % 3 === k))); gl.uniform1f(stack.at('fade'), A.fade ? 1 : 0); [...LAYERS.flatMap(n => [n + 'L', n + 'C']), 'marksC', 'reach'].forEach((k, i) => gl.uniform1i(stack.at(k), i));
      T.shots = blank(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, CELL * COLS, CELL * ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); frame_ = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame_); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.shots, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('No room to draw');
      views = meta.views.map(q => eye(...q)); solid = shape([want.body, want.crest, want.tail].map(n => meta.shape[n])); sight(); ready = true; reveal = calm.matches ? 0 : 1; o.classList.add('ready');
      for (const k of ['closed', 'happy', 'own']) { const n = 'face-' + k, [L, C] = await Promise.all([texture(`${at}${n}-light.webp`, true), texture(`${at}${n}-code.webp`, false)]); T[n + 'L'] = L; T[n + 'C'] = C; if (gone) return drop(); faces[k] = { L, C, m: meta[n] }; }
    }
    const mesh = p => { for (const [k, b] of [['a', solid.p], ['n', solid.n]]) { const l = gl.getAttribLocation(p, k); if (l < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, solid.i); };
    function sight() {
      T.reach = blank(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); const w = SPOT * COLS, h = SPOT * ROWS; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer(), z = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.reach, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      gl.useProgram(deep.p); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); mesh(deep.p); gl.uniform2f(deep.at('half_'), 1, 1); gl.uniform2f(deep.at('mid'), 0, 0); gl.uniform1f(deep.at('size'), 2); gl.uniform1f(deep.at('squash'), 1);
      views.forEach((q, i) => { gl.viewport(i % COLS * SPOT, Math.floor(i / COLS) * SPOT, SPOT, SPOT); for (const k of 'CRUF') gl.uniform3fv(deep.at(k), q[k]); gl.drawElements(gl.TRIANGLES, solid.count, gl.UNSIGNED_SHORT, 0); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(z);
    }
    const box = (k, m) => { gl.uniform4f(stack.at(k + 'B'), ...m.box.map(n => n / 320)); gl.uniform2f(stack.at(k + 'G'), m.cols, Math.ceil((m.frames || meta.views).length / m.cols)); };
    const drop = () => { if (!gl) return; for (const t of Object.values(T)) gl.deleteTexture(t); if (frame_) gl.deleteFramebuffer(frame_); if (solid) for (const k of 'pni') gl.deleteBuffer(solid[k]); };
    // Paint one direction's picture, with the mood it has now. Only done when a direction comes near or the mood changes.
    function dress(f, mood) {
      const F = faces[mood], key = F ? mood : 'still'; if (worn[f] === key) return; worn[f] = key; gl.bindFramebuffer(gl.FRAMEBUFFER, frame_); gl.useProgram(stack.p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.viewport(f % COLS * CELL, Math.floor(f / COLS) * CELL, CELL, CELL);
      [T.bodyL, T.bodyC, F ? F.L : T.bodyL, F ? F.C : T.bodyC, T.crestL, T.crestC, T.tailL, T.tailC, T.marksC, T.reach].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); if (F) box('face', F.m);
      gl.uniform1f(stack.at('view'), f); gl.uniform1f(stack.at('face'), !F ? -1 : F.m.frames ? F.m.frames.indexOf(f) : f); gl.bindBuffer(gl.ARRAY_BUFFER, stack.tri); const a = gl.getAttribLocation(stack.p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // The three nearest directions. The fourth sets where a picture has faded to nothing, so none ever pops in.
    function near(E) { const l = views.map((q, i) => [Math.acos(clamp(q.D[0] * E.D[0] + q.D[1] * E.D[1] + q.D[2] * E.D[2], -1, 1)), i]).sort((p, q) => p[0] - q[0]), end = (l[3] || [9])[0]; const w = l.slice(0, 3).map(([d, i]) => [i, Math.max(0, 1 - d / end) ** 3 / (d ** 4 + .00001)]), sum = w.reduce((s, q) => s + q[1], 0); return w.map(([i, x]) => [i, x / sum]); }

    function size() { D = Math.min(2.5, devicePixelRatio || 1); W = o.clientWidth; H = o.clientHeight; base = Math.min(W * 1.3, H * .78, 820); if (cv) { cv.width = W * D; cv.height = H * D; } }
    function frame(now) {
      if (gone) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!touch.size) { az += va * dt; el = clamp(el + ve * dt, -85, 88); const k = Math.exp(-dt * 2.8); va *= k; ve *= k; } reveal *= Math.exp(-dt * 4.5); if (reveal < .002) reveal = 0;
      const e = 1 - Math.exp(-dt * 12), lim = base * (zoomTo - 1) * .42; zoom += (zoomTo - zoom) * e; pxTo = clamp(pxTo, -lim, lim); pyTo = clamp(pyTo, -lim, lim); px += (pxTo - px) * e; py += (pyTo - py) * e; up += ((wide ? 1 : 0) - up) * e; sq *= Math.exp(-dt * 5);
      const s = base * zoom * (1 - up * .34), cx = W / 2 + px, cy = H * (.43 - up * .19) + py, breathe = calm.matches ? 1 : 1 + Math.sin(now / 900) * .006 + Math.sin(now / 45) * sq * .045, put = (c, w, h, x, y) => { c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.transform = `translate(${x}px,${y}px)`; }, tilt = Math.sin(el * RAD);
      put(back, s, s, cx - s / 2, cy - s / 2); put(front, s, s, cx - s / 2, cy - s / 2); const fs = s / A.size; put(flat, fs, fs, cx - fs / 2, cy - s / 2 - fs * (.93 - .9 * A.size)); const sh = s * .58 * (.16 + .84 * Math.abs(tilt)); put(shade, s * .58, sh, cx - s * .29, cy + s * .372 * Math.cos(el * RAD) - sh / 2); shade.style.opacity = clamp(1 + tilt * 9, 0, 1);
      if (!ready || !gl) return; const E = eye(az - reveal * 360, el), N = near(E), mood = v.shut > 0 ? 'closed' : v.face; for (const [i, w] of N) if (w > 0) dress(i, mood);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(wrap.p); gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      for (const k of 'CRUF') { gl.uniform3fv(wrap.at(k), E[k]); gl.uniform3fv(wrap.at(`v${k}[0]`), N.flatMap(([i]) => views[i][k])); } gl.uniform2fv(wrap.at('vA[0]'), N.flatMap(([i]) => [i % COLS, Math.floor(i / COLS)])); gl.uniform3f(wrap.at('vW'), ...N.map(q => q[1]));
      gl.uniform2f(wrap.at('half_'), W / 2, H / 2); gl.uniform2f(wrap.at('mid'), cx - W / 2, H / 2 - cy); gl.uniform1f(wrap.at('size'), s); gl.uniform1f(wrap.at('squash'), breathe); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.shots); gl.uniform1i(wrap.at('shots'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.reach); gl.uniform1i(wrap.at('reach'), 1); mesh(wrap.p);
      gl.disable(gl.BLEND); gl.uniform1f(wrap.at('soft'), 0); gl.drawElements(gl.TRIANGLES, solid.count, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(wrap.at('soft'), 1); gl.enable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, solid.count, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    }

    /* Fingers: one orbits, two zoom and slide, a tap is a pet, two quick taps zoom in and out */
    const two = () => { const [p, q] = [...touch.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }, per = () => 190 / (base * .62 * Math.sqrt(zoom)), stop = () => { va = ve = 0; };
    stage.onpointerdown = e => { try { stage.setPointerCapture(e.pointerId); } catch {} touch.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }); stop(); if (touch.size === 1) tap = { x: e.clientX, y: e.clientY, t: performance.now() }; else { tap = null; const q = two(); pinch = { d: q.d / zoomTo, x: q.x - pxTo, y: q.y - pyTo }; } };
    stage.onpointermove = e => { const p = touch.get(e.pointerId); if (!p) return; if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 9) tap = null; if (tap) return; const now = performance.now(), dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(8, now - p.t) / 1000; p.x = e.clientX; p.y = e.clientY; p.t = now;
      if (touch.size > 1) { const q = two(); zoomTo = clamp(q.d / pinch.d, 1, 3); pxTo = q.x - pinch.x; pyTo = q.y - pinch.y; return; } if (!ready) return; az += dx * per(); el = clamp(el + dy * per(), -85, 88); va = va * .6 + clamp(dx * per() / dt, -500, 500) * .4; ve = ve * .6 + clamp(dy * per() / dt, -300, 300) * .4; };
    stage.onpointerup = stage.onpointercancel = e => { const p = touch.get(e.pointerId); touch.delete(e.pointerId); if (!p) return; if (performance.now() - p.t > 90) stop(); if (touch.size || e.type === 'pointercancel' || !tap) { tap = null; return; } const now = performance.now(), long = now - tap.t > 450; tap = null; if (long) return;
      if (now - lastTap < 300) { lastTap = 0; const close = zoomTo > 1.2; zoomTo = close ? 1 : 2.2; pxTo = close ? 0 : (W / 2 - e.clientX) * 1.2; pyTo = close ? 0 : (H * .43 - e.clientY) * 1.2; return; } lastTap = now; sq = 1; pet(); const h = document.createElement('i'); h.className = 'love'; h.textContent = '♥'; h.style.left = e.clientX + 'px'; h.style.top = e.clientY + 'px'; o.append(h); setTimeout(() => h.remove(), 900); };
    o.addEventListener('wheel', e => { if (e.target.closest('section')) return; e.preventDefault(); zoomTo = clamp(zoomTo * Math.exp(-e.deltaY / 400), 1, 3); }, { passive: false });
    const expand = w => { wide = w; o.classList.toggle('wide', w); more.setAttribute('aria-expanded', w); if (w) { zoomTo = 1; pxTo = pyTo = 0; } }; let sy = null, slid = false;
    more.onpointerdown = e => { sy = e.clientY; slid = false; }; more.onpointermove = e => { if (sy !== null && Math.abs(e.clientY - sy) > 18) { expand(e.clientY < sy); sy = null; slid = true; } }; more.onpointerup = more.onpointercancel = () => { sy = null; }; more.onclick = () => { if (!slid) expand(!wide); slid = false; };
    const key = e => { const k = e.key, t = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (t && ready) { va = t[0] * 90 || va; ve = t[1] * 70 || ve; } else if (k === '+' || k === '=') zoomTo = clamp(zoomTo * 1.3, 1, 3); else if (k === '-') zoomTo = clamp(zoomTo / 1.3, 1, 3); else return; e.preventDefault(); };
    function close() { if (gone) return; gone = true; open = null; cancelAnimationFrame(raf); drop(); removeEventListener('resize', size); removeEventListener('keydown', key); o.classList.add('bye'); setTimeout(() => o.remove(), 240); done(); }
    o.querySelector('.x').onclick = close; addEventListener('resize', size); addEventListener('keydown', key); size(); raf = requestAnimationFrame(frame); stage.focus({ preventScroll: true });
    open = { close, plain, peek: () => ({ az, el, zoom, wide, ready, faces: Object.keys(faces) }), set: q => { stop(); reveal = 0; if ('az' in q) az = q.az; if ('el' in q) el = q.el; if ('zoom' in q) zoom = zoomTo = q.zoom; } };
  }
  root.Look = { open: look, close: () => open?.close(), peek: () => open?.peek(), set: q => open?.set(q), get on() { return !!open; } };
})(self);
