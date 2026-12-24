{
  const CAST = [
    ['01', 'Pebbybun', 'Pebblin', 'Tree frog skin', 'Easygoing until someone touches the tuft.'],
    ['02', 'Pebbycub', 'Pebblin', 'Tortoise shell', 'Laughs at its own jokes before telling them.'],
    ['03', 'Pebbypip', 'Pebblin', 'Glass skin', 'Has questions. So many questions.'],
    ['10', 'Pebbypup', 'Pebblin', 'Crocodile scutes', 'Not grumpy. That is just its face. It is also grumpy.'],
    ['13', 'Pebbyhop', 'Pebblin', 'Keeled snake scales', 'Worries for everyone so you don\'t have to.'],
    ['18', 'Pebbytuft', 'Pebblin', 'Curly fleece', 'Hides in its own hair when it meets you.'],
    ['04', 'Cloudymoth', 'Cloudrel', 'Moth fuzz', 'Has never once had a bad day.'],
    ['05', 'Cloudykit', 'Cloudrel', 'Koi scales', 'Knows it looks good. Waits for you to notice.'],
    ['06', 'Cloudypuff', 'Cloudrel', 'Angora fluff', 'Asleep more often than not, sometimes mid-air.'],
    ['11', 'Cloudydrift', 'Cloudrel', 'Moon jelly', 'Falls in love with everything it floats past.'],
    ['14', 'Cloudypip', 'Cloudrel', 'Sea slug fingers', 'Greets you like you were gone for years.'],
    ['16', 'Cloudytot', 'Cloudrel', 'Barred owl feathers', 'Will get up in five minutes. It said so an hour ago.'],
    ['07', 'Fernykit', 'Fernwick', 'Armadillo bands', 'You will find out what it did. Eventually.'],
    ['08', 'Fernypaw', 'Fernwick', 'Sunbird feathers', 'Startled by its own feet.'],
    ['09', 'Fernyfrond', 'Fernwick', 'Ringed octopus skin', 'Shy at first, then never leaves your side.'],
    ['12', 'Fernythicket', 'Fernwick', 'Long silky coat', 'All hair and no plan.'],
    ['15', 'Fernypip', 'Fernwick', 'Beaded lizard hide', 'Tilts its head until it understands.'],
    ['17', 'Fernybud', 'Fernwick', 'Pangolin plates', 'Disapproves. Loves you anyway.']
  ].map(([id, name, genus, style, line]) => ({ id, name, genus, style, line }));
  const GENERA = ['Pebblin', 'Cloudrel', 'Fernwick'], KEEP = 4;
  const $ = i => document.getElementById(i), by = Object.fromEntries(CAST.map(c => [c.id, c])), KEY = 'core-18';
  let S = { order: [], design: [], skin: [] }, sel = null, db = null, dirty = false;
  $('wall').innerHTML = GENERA.map((g, k) => `<section><h2 class="g">${g}</h2><div class="wall">${CAST.filter(c => c.genus === g).map(c => `<article id="a-${c.id}"><div class="stage"><img src="${c.id}.jpg" alt="${c.name}, ${c.style}" width="640" height="640" ${k ? 'loading="lazy"' : ''}><div class="badge"></div><span class="in">Launch cast</span></div>
    <div class="info"><h3>${c.name}</h3><b>${c.style}</b><p>${c.line}</p><div class="act"><button type="button" class="rank" data-rank="${c.id}">Rank it</button><button type="button" class="like" data-like="design" data-of="${c.id}">Design</button><button type="button" class="like" data-like="skin" data-of="${c.id}">Skin</button></div></div></article>`).join('')}</div></section>`).join('');
  // The first four of each genus, in the order you rank them, make the launch cast.
  const launch = () => new Set(GENERA.flatMap(g => S.order.filter(i => by[i].genus === g).slice(0, KEEP)));

  /* Ranking */
  function thumb(c) { const m = new Image(); m.src = c.id + '.jpg'; m.alt = ''; return m; }
  function show() {
    const L = launch(); for (const c of CAST) { $('a-' + c.id).classList.toggle('cast', L.has(c.id)); const n = S.order.indexOf(c.id), a = $('a-' + c.id); a.classList.toggle('on', n >= 0); if (n >= 0) a.querySelector('.badge').textContent = n + 1; a.querySelector('.rank').textContent = n >= 0 ? `Ranked ${n + 1}` : `Rank it`; a.querySelectorAll('.like').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.like].includes(c.id))); }
    if (!S.order.includes(sel)) sel = null; $('move').hidden = !sel;
    $('count').textContent = sel ? by[sel].name : S.order.length ? GENERA.map(g => `${g} ${Math.min(KEEP, S.order.filter(i => by[i].genus === g).length)}/${KEEP}`).join(', ') : 'Nothing ranked yet';
    $('list').replaceChildren(...S.order.map((id, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.sel = id; b.setAttribute('aria-pressed', sel === id); b.setAttribute('aria-label', `${i + 1}, ${by[id].name}`); const n = document.createElement('i'); n.textContent = i + 1; b.append(thumb(by[id]), n); return b; }));
  }
  let timer; async function push() { if (!db) return; try { await db.doc('casting/core18').set({ ...S, names: S.order.map(i => by[i].name), launch: [...launch()].map(i => by[i].name), at: new Date().toISOString() }); } catch (e) { console.warn('Not saved', e); } }
  const keep = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} clearTimeout(timer); timer = setTimeout(push, 500); show(); };
  const clean = d => Object.fromEntries(['order', 'design', 'skin'].map(k => [k, [...new Set(Array.isArray(d?.[k]) ? d[k] : [])].filter(i => by[i])]));
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = S.order.indexOf(sel);
    if (d.rank) { const n = S.order.indexOf(d.rank); n < 0 ? S.order.push(d.rank) : S.order.splice(n, 1); keep(); }
    else if (d.like) { const l = S[d.like], n = l.indexOf(d.of); n < 0 ? l.push(d.of) : l.splice(n, 1); keep(); }
    else if (d.sel) { sel = sel === d.sel ? null : d.sel; show(); }
    else if (b.id === 'up' && i > 0) { S.order.splice(i, 1); S.order.splice(i - 1, 0, sel); keep(); }
    else if (b.id === 'down' && i >= 0 && i < S.order.length - 1) { S.order.splice(i, 1); S.order.splice(i + 1, 0, sel); keep(); }
    else if (b.id === 'off') { S.order.splice(i, 1); keep(); }
    else if (b.id === 'copy') { const n = l => l.map(i => by[i].name).join(', ') || 'none', txt = S.order.map((i, k) => `${k + 1}. ${by[i].name} (${by[i].genus})`).join('\n') + `\nLove the design: ${n(S.design)}\nLove the skin: ${n(S.skin)}`; navigator.clipboard.writeText(txt).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Blocked'; }); setTimeout(() => { b.textContent = 'Copy'; }, 1600); }
  });
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
  show();
  (async () => { try { db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('casting/core18').get(); if (dirty) push(); else if (s.exists) { S = clean(s.data()); show(); } else if (S.order.length) push(); } catch (e) { console.warn(e); } })();
}
