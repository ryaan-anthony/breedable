{
  const CAST = [
    ['Pebbybun', 'Pebbybun', 'Pebblin', 'Thumps twice for yes and once for snacks.'],
    ['Pebbycub', 'Pebbycub', 'Pebblin', 'Laughs first, asks what was funny later.'],
    ['Pebbypip', 'Pebbypip', 'Pebblin', 'Those ears hear a hug coming a mile off.'],
    ['Cloudymoth', 'Cloudymoth', 'Cloudrel', 'Follows bright lights and good moods.'],
    ['Cloudykit', 'Cloudykit', 'Cloudrel', 'Purrs so hard it drifts sideways.'],
    ['Cloudypuff', 'Cloudypuff', 'Cloudrel', 'Bumps heads to say hello. Gently.'],
    ['Fernykit', 'Fernykit', 'Fernwick', 'Always the first one to find you.'],
    ['Fernypaw', 'Fernypaw', 'Fernwick', 'Counts its own stars to fall asleep.'],
    ['Fernyfrond', 'Fernyfrond', 'Fernwick', 'Shy for a minute, then your best friend.'],
  ].map(([id, name, style, line]) => ({ id, name, style, line }));
  const $ = i => document.getElementById(i), by = Object.fromEntries(CAST.map(c => [c.id, c])), KEY = 'casting-4';
  let S = { order: [], face: [], colors: [] }, sel = null, db = null, dirty = false;

  $('wall').innerHTML = CAST.map((c, i) => `<article id="a-${c.id}"><div class="stage"><img src="${c.id}.jpg" alt="${c.name}: ${c.style}" width="800" height="800" ${i > 4 ? 'loading="lazy"' : ''}><div class="badge"></div></div>
    <div class="info"><h2>${c.name}</h2><b>${c.style}</b><p>${c.line}</p><div class="act"><button type="button" class="rank" data-rank="${c.id}">Rank it</button><button type="button" class="like" data-like="face" data-of="${c.id}">Love the face</button><button type="button" class="like" data-like="colors" data-of="${c.id}">Love the colors</button></div></div></article>`).join('');

  /* Ranking */
  function thumb(c) { const m = new Image(); m.src = c.id + '.jpg'; m.alt = ''; return m; }
  function show() {
    for (const c of CAST) { const n = S.order.indexOf(c.id), a = $('a-' + c.id); a.classList.toggle('on', n >= 0); if (n >= 0) a.querySelector('.badge').textContent = n + 1; a.querySelector('.rank').textContent = n >= 0 ? `Ranked ${n + 1}` : `Rank it`; a.querySelectorAll('.like').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.like].includes(c.id))); }
    if (!S.order.includes(sel)) sel = null; $('move').hidden = !sel;
    $('count').textContent = sel ? by[sel].name : S.order.length ? `${S.order.length} of ${CAST.length} ranked` : 'Nothing ranked yet';
    $('list').replaceChildren(...S.order.map((id, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.sel = id; b.setAttribute('aria-pressed', sel === id); b.setAttribute('aria-label', `${i + 1}, ${by[id].name}`); const n = document.createElement('i'); n.textContent = i + 1; b.append(thumb(by[id]), n); return b; }));
  }
  let timer; async function push() { if (!db) return; try { await db.doc('casting/original').set({ ...S, names: S.order.map(i => by[i].name), at: new Date().toISOString() }); } catch (e) { console.warn('Not saved', e); } }
  const keep = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} clearTimeout(timer); timer = setTimeout(push, 500); show(); };
  const clean = d => Object.fromEntries(['order', 'face', 'colors'].map(k => [k, [...new Set(Array.isArray(d?.[k]) ? d[k] : [])].filter(i => by[i])]));
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = S.order.indexOf(sel);
    if (d.rank) { const n = S.order.indexOf(d.rank); n < 0 ? S.order.push(d.rank) : S.order.splice(n, 1); keep(); }
    else if (d.like) { const l = S[d.like], n = l.indexOf(d.of); n < 0 ? l.push(d.of) : l.splice(n, 1); keep(); }
    else if (d.sel) { sel = sel === d.sel ? null : d.sel; show(); }
    else if (b.id === 'up' && i > 0) { S.order.splice(i, 1); S.order.splice(i - 1, 0, sel); keep(); }
    else if (b.id === 'down' && i >= 0 && i < S.order.length - 1) { S.order.splice(i, 1); S.order.splice(i + 1, 0, sel); keep(); }
    else if (b.id === 'off') { S.order.splice(i, 1); keep(); }
    else if (b.id === 'copy') { const n = l => l.map(i => by[i].name).join(', ') || 'none', txt = S.order.map((i, k) => `${k + 1}. ${by[i].name} (${by[i].style})`).join('\n') + `\nLove the face: ${n(S.face)}\nLove the colors: ${n(S.colors)}`; navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Blocked'; }); setTimeout(() => { b.textContent = 'Copy'; }, 1600); }
  });
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
  show();
  (async () => { try { db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('casting/original').get(); if (dirty) push(); else if (s.exists) { S = clean(s.data()); show(); } else if (S.order.length) push(); } catch (e) { console.warn(e); } })();
}
