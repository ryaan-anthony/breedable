{
  const CAST = [
    ['fur', 'Thrumble', 'Volumetric fur', 'A shaggy mountain beast that is mostly hair. Every strand is traced.', .3],
    ['origami', 'Foldwyn', 'Origami', 'Half fox, half crane, folded from one patterned sheet.', 0],
    ['comic', 'Skarn', 'Comic cel shading', 'An armored grump with lava in its cracks and a fire on its tail.', .62],
    ['glass', 'Vellume', 'Living glass', 'A deep-water drifter. You can see its heart beating.', .35],
    ['voxel', 'Islekin', 'Voxel blocks', 'A hermit crab that moved into an island, house included.', 0],
    ['stars', 'Nebuloom', 'Points of light', 'A whale with no skin, only about seven thousand stars.', 0],
    ['paper', 'Terrapine', 'Cut paper', 'A slow walker with a forest and a mountain on its back.'],
    ['chrome', 'Quicksilk', 'Liquid metal', 'A sky ray made of mercury. It drips, then pulls itself back together.', .5],
    ['ink', 'Inkoro', 'Brush and ink', 'A long river spirit, painted in a few wet strokes.'],
    ['pixel', 'Capwing', 'Pixel art', 'An owl under a mushroom cap. Hops when it should fly.'],
    ['stained', 'Vitrelle', 'Stained glass', 'A moth of colored panes that glows when light is behind it.'],
    ['engrave', 'Gravenhorn', 'Banknote engraving', 'A ram-horned snail drawn in one ink, by line width alone.', .95],
  ].map(([id, name, style, line, yaw]) => ({ id, name, style, line, yaw, y0: yaw }));
  const $ = i => document.getElementById(i), by = Object.fromEntries(CAST.map(c => [c.id, c])), KEY = 'casting-1';
  let S = { order: [], creature: [], style: [] }, sel = null, db = null, dirty = false;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  $('wall').innerHTML = CAST.map(c => `<article id="a-${c.id}"><div class="stage ${c.yaw === undefined ? '' : 'turn'}" data-id="${c.id}">${SHADERS[c.id] || !['stained', 'paper'].includes(c.id) ? `<canvas width="480" height="480" role="img" aria-label="${c.name}, ${c.style}"></canvas>` : OTHERS[c.id]()}<div class="badge"></div></div>
    <div class="info"><h2>${c.name}</h2><b>${c.style}</b><p>${c.line}</p><div class="act"><button type="button" class="rank" data-rank="${c.id}">Rank it</button><button type="button" class="like" data-like="creature" data-of="${c.id}">Creature</button><button type="button" class="like" data-like="style" data-of="${c.id}">Style</button></div></div></article>`).join('');

  /* Drawing */
  const glc = document.createElement('canvas'); glc.width = glc.height = 480; let gl = null, res = 480; const progs = {};
  try { gl = glc.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (gl) gl.bindVertexArray(gl.createVertexArray()); } catch {}
  function program(id) {
    if (progs[id]) return progs[id]; const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, SHADERS[id])); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(id, gl.getProgramInfoLog(p)); const u = n => gl.getUniformLocation(p, n); return progs[id] = { p, R: u('uR'), T: u('uT'), Y: u('uY') };
  }
  function draw(c, t, q) {
    const cv = document.querySelector(`#a-${c.id} canvas`); if (!cv) return; const x = cv.getContext('2d');
    if (SHADERS[c.id]) {
      if (!gl || gl.isContextLost()) { x.fillStyle = '#443a52'; x.fillRect(0, 0, 480, 480); x.fillStyle = '#fff'; x.font = '700 22px sans-serif'; x.textAlign = 'center'; x.fillText('This one needs 3D graphics', 240, 240); return; }
      const g = program(c.id); gl.useProgram(g.p); gl.viewport(0, 0, q, q); gl.uniform2f(g.R, q, q); gl.uniform1f(g.T, t); gl.uniform1f(g.Y, c.yaw); gl.drawArrays(gl.TRIANGLES, 0, 3); x.imageSmoothingQuality = 'high'; x.drawImage(glc, 0, 480 - q, q, q, 0, 0, 480, 480);
    } else OTHERS[c.id](x, 480, t, c.yaw || 0);
    c.done = true;
  }
  const seen = new Set(), io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target.dataset.id) : seen.delete(e.target.dataset.id)), { rootMargin: '80px' });
  document.querySelectorAll('.stage').forEach(e => io.observe(e));
  let turn = 0, prev = 0, late = 0, drag = null;
  function loop(now) {
    // One creature per frame, taking turns, so phones keep up.
    const live = [...seen].map(i => by[i]).filter(c => document.querySelector(`#a-${c.id} canvas`) && (!c.done || c.moved || (!calm && c.id !== 'ink')));
    const c = live.find(c => !c.done) || (drag && live.includes(drag.c) ? drag.c : live[turn++ % (live.length || 1)]);
    if (c) { c.moved = false; draw(c, calm ? 1.2 : now / 1000, c.id === 'engrave' ? 480 : res); if (SHADERS[c.id] && prev) { late = now - prev > 60 ? late + 1 : Math.max(0, late - 1); if (late > 14 && res > 200) { res -= 80; late = 0; } } }
    prev = now; requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  document.addEventListener('pointerdown', e => { const s = e.target.closest?.('.turn'); if (s) { const c = by[s.dataset.id]; drag = { c, x: e.clientX, y: c.yaw }; s.setPointerCapture(e.pointerId); } });
  document.addEventListener('pointermove', e => { if (drag) { drag.c.yaw = drag.y - (e.clientX - drag.x) * .011 * (SHADERS[drag.c.id] ? 1 : -1); drag.c.moved = true; } });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { drag = null; });

  /* Ranking */
  function thumb(c) {
    const cv = document.querySelector(`#a-${c.id} canvas`); if (!cv) { const s = document.querySelector(`#a-${c.id} svg`).cloneNode(true); s.removeAttribute('role'); return s; }
    if (!c.done) draw(c, 1.2, 240); const o = document.createElement('canvas'); o.width = o.height = 124; o.getContext('2d').drawImage(cv, 0, 0, 124, 124); return o;
  }
  function show() {
    for (const c of CAST) { const n = S.order.indexOf(c.id), a = $('a-' + c.id); a.classList.toggle('on', n >= 0); if (n >= 0) a.querySelector('.badge').textContent = n + 1; a.querySelector('.rank').textContent = n >= 0 ? `Ranked ${n + 1}` : `Rank it`; a.querySelectorAll('.like').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.like].includes(c.id))); }
    if (!S.order.includes(sel)) sel = null; $('move').hidden = !sel;
    $('count').textContent = sel ? by[sel].name : S.order.length ? `${S.order.length} of ${CAST.length} ranked` : 'Nothing ranked yet';
    $('list').replaceChildren(...S.order.map((id, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.sel = id; b.setAttribute('aria-pressed', sel === id); b.setAttribute('aria-label', `${i + 1}, ${by[id].name}`); const n = document.createElement('i'); n.textContent = i + 1; b.append(thumb(by[id]), n); return b; }));
  }
  let timer; async function push() { if (!db) return; try { await db.doc('casting/ranking').set({ ...S, names: S.order.map(i => by[i].name), at: new Date().toISOString() }); } catch (e) { console.warn('Not saved', e); } }
  const keep = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} clearTimeout(timer); timer = setTimeout(push, 500); show(); };
  const clean = d => Object.fromEntries(['order', 'creature', 'style'].map(k => [k, [...new Set(Array.isArray(d?.[k]) ? d[k] : [])].filter(i => by[i])]));
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = S.order.indexOf(sel);
    if (d.rank) { const n = S.order.indexOf(d.rank); n < 0 ? S.order.push(d.rank) : S.order.splice(n, 1); keep(); }
    else if (d.like) { const l = S[d.like], n = l.indexOf(d.of); n < 0 ? l.push(d.of) : l.splice(n, 1); keep(); }
    else if (d.sel) { sel = sel === d.sel ? null : d.sel; show(); }
    else if (b.id === 'up' && i > 0) { S.order.splice(i, 1); S.order.splice(i - 1, 0, sel); keep(); }
    else if (b.id === 'down' && i >= 0 && i < S.order.length - 1) { S.order.splice(i, 1); S.order.splice(i + 1, 0, sel); keep(); }
    else if (b.id === 'off') { S.order.splice(i, 1); keep(); }
    else if (b.id === 'copy') { const n = l => l.map(i => by[i].name).join(', ') || 'none', txt = S.order.map((i, k) => `${k + 1}. ${by[i].name} (${by[i].style})`).join('\n') + `\nLove the creature: ${n(S.creature)}\nLove the style: ${n(S.style)}`; navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Blocked'; }); setTimeout(() => { b.textContent = 'Copy'; }, 1600); }
  });
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
  show();
  (async () => { try { db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('casting/ranking').get(); if (dirty) push(); else if (s.exists) { S = clean(s.data()); show(); } else if (S.order.length) push(); } catch (e) { console.warn(e); } })();
}
