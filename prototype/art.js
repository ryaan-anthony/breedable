// Draws a creature from its genome (GEN-013, CRE-001). Every visible gene is a real shape or color,
// so offspring look like their parents. Original art, no image files.
(function (root) {
  const G = root.Genetics;
  //            base       shade      light      belly
  const COLOR = {
    Clay:     ['#e2825a', '#b9573c', '#ffb48c', '#ffe0c4'],
    Fern:     ['#6fbf5e', '#3f8f52', '#b0e889', '#e6f7c4'],
    Sky:      ['#5fb4e8', '#357fc4', '#a8e0ff', '#def4ff'],
    Honey:    ['#f5bb3f', '#d38a22', '#ffe186', '#fff3c9'],
    Plum:     ['#a56fd6', '#7244ad', '#d3a8f5', '#f0dcff'],
    Coral:    ['#ff7c86', '#d84c6c', '#ffb5b0', '#ffe2da'],
    Frost:    ['#cfeaf2', '#8dbfd6', '#ffffff', '#f7feff'],
    Midnight: ['#3a4a96', '#232c68', '#6f86dd', '#a9b9f5'],
    Sunrise:  ['#ff8f4f', '#e2457f', '#ffd95e', '#fff0b0'],
  };
  const INK = { Cream: '#fff1d6', Cocoa: '#6b4034', Berry: '#c22f73', Mint: '#8ff0c6', Gold: '#ffd34d', Glow: '#eaffff' };
  const IRIS = { Round: '#4b2f2a', Sleepy: '#3d5a80', Sparkle: '#7a4fe0', Cat: '#c9e04a', Moon: '#2b2f6b' };

  // One rig per genus, a few numbers per species (CRE-002).
  const SPECIES = {
    Pebbybun:  { rig: 'stone', ear: 'long',  w: 1 },
    Pebbycub:  { rig: 'stone', ear: 'round', w: 1.08 },
    Pebbypip:  { rig: 'stone', ear: 'fin',   w: .94 },
    Cloudymoth:{ rig: 'cloud', ear: 'feeler', wing: 'moth', w: 1 },
    Cloudykit: { rig: 'cloud', ear: 'point',  wing: 'bird', w: .96 },
    Cloudypuff:{ rig: 'cloud', ear: 'none',   wing: 'fin', w: 1.08 },
    Fernykit:  { rig: 'fern', ear: 'tall',  w: 1 },
    Fernypaw:  { rig: 'fern', ear: 'round', w: 1.05 },
    Fernyfrond:{ rig: 'fern', ear: 'leaf',  w: .97 },
  };
  const GENERA = { Pebblin: ['Pebbybun', 'Pebbycub', 'Pebbypip'], Cloudrel: ['Cloudymoth', 'Cloudykit', 'Cloudypuff'], Fernwick: ['Fernykit', 'Fernypaw', 'Fernyfrond'] };

  const el = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const oval = (x, y, a, b, f, t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${t}/>`;
  const line = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
  const flip = (s, cx = 120) => s + `<g transform="translate(${2 * cx} 0) scale(-1 1)">${s}</g>`;

  const RIG = {
    stone: {
      body: 'M120 58C158 58 172 88 182 124C196 176 170 210 120 210C70 210 44 176 58 124C68 88 82 58 120 58Z',
      eyes: [97, 143, 116], crest: [120, 64], tail: [172, 178], belly: [120, 178, 40, 28], horn: [82, 158, 76], ground: 212,
    },
    cloud: {
      body: 'M78 170C52 172 38 150 50 132C34 112 50 86 72 88C78 62 108 52 124 66C144 52 172 66 172 90C196 94 204 122 188 136C196 158 176 174 158 168C146 184 124 186 116 174C104 184 86 182 78 170Z',
      eyes: [98, 142, 118], crest: [120, 64], tail: [180, 150], belly: [120, 158, 34, 18], horn: [80, 162, 78], ground: 216,
    },
    fern: {
      body: 'M120 132C160 128 176 164 172 190C170 208 150 212 120 212C90 212 70 208 68 190C64 164 80 128 120 132Z',
      head: 'M120 56C160 54 184 78 186 102C200 112 194 124 182 126C172 150 146 156 120 156C94 156 68 150 58 126C46 124 40 112 54 102C56 78 80 54 120 56Z',
      eyes: [94, 146, 108], crest: [120, 62], tail: [164, 184], belly: [120, 186, 26, 24], horn: [80, 160, 72], ground: 214,
    },
  };

  function ears(kind, p, q) {
    if (kind === 'long') return flip(`<g class="ear">${el('M92 80C70 60 50 22 66 12C86 4 104 40 108 72Z', p[1])}${el('M92 74C76 56 62 28 70 20C82 16 96 44 100 68Z', q[2])}</g>`);
    if (kind === 'round') return flip(oval(74, 76, 21, 21, p[1]) + oval(76, 78, 12, 12, q[2]));
    if (kind === 'fin') return flip(el('M72 108C40 100 26 78 30 66C48 64 74 78 82 94Z', p[1]) + el('M70 102C50 94 40 80 40 74C52 74 68 84 76 94Z', q[2]));
    if (kind === 'point') return flip(el('M70 92C62 60 66 40 76 40C92 46 106 62 108 74Z', p[1]) + el('M78 82C72 64 74 54 79 53C88 58 95 66 98 74Z', q[2]));
    if (kind === 'feeler') return flip(line('M106 72C100 46 84 34 66 38', p[1], 5) + oval(64, 39, 9, 9, q[2]));
    if (kind === 'tall') return flip(`<g class="ear">${el('M66 96C44 58 42 22 58 18C82 26 106 50 112 70Z', p[1])}${el('M72 84C56 58 54 36 61 33C76 40 92 58 98 70Z', q[2])}</g>`);
    if (kind === 'leaf') return flip(`<g class="ear">${el('M66 100C22 98 12 66 18 52C52 46 88 66 92 84Z', p[1])}${line('M80 90C58 84 38 70 26 58', q[2], 5)}${line('M60 82L56 68M46 74L40 62', q[2], 3.5)}</g>`);
    return '';
  }

  function wings(kind, p, q) {
    if (kind === 'moth') return flip(`<g class="wing">${el('M64 124C30 84 4 92 6 118C8 142 40 150 64 142Z', q[0])}${el('M66 138C40 146 26 164 38 176C52 184 70 166 76 152Z', q[1])}${oval(28, 116, 9, 9, p[2])}</g>`);
    if (kind === 'bird') return flip(`<g class="wing">${el('M62 116C34 96 14 100 10 112C22 114 18 122 18 126C28 126 26 134 28 138C38 136 44 144 64 142Z', q[0])}${line('M54 124C42 116 32 114 24 114M54 132C44 128 38 126 32 128', q[2], 4)}</g>`);
    return flip(`<g class="wing">${el('M60 126C34 116 18 128 20 144C34 154 52 150 66 146Z', q[0])}${line('M52 134C42 130 34 134 30 142', q[2], 4)}</g>`);
  }

  function tail(kind, [x, y], p, q) {
    const g = s => `<g class="tail" style="transform-origin:${x}px ${y}px">${s}</g>`;
    if (kind === 'Stub') return g(oval(x + 10, y - 2, 17, 14, p[1], `transform="rotate(-28 ${x} ${y})"`));
    if (kind === 'Puff') return g(oval(x + 18, y - 8, 24, 22, q[1]) + oval(x + 14, y - 13, 17, 15, q[2]) + oval(x + 28, y - 2, 11, 10, q[2]));
    if (kind === 'Frond') {
      const c = '#4fae57'; let s = line(`M${x} ${y}C${x + 34} ${y - 2} ${x + 46} ${y - 40} ${x + 34} ${y - 74}`, '#2f7f49', 6);
      for (const [dx, dy, r] of [[25, -10, 40], [35, -26, 20], [39, -44, 0], [38, -60, -14]]) s += oval(x + dx + 11, y + dy, 13, 6, c, `transform="rotate(${r - 20} ${x + dx} ${y + dy})"`) + oval(x + dx - 11, y + dy - 2, 13, 6, '#7bd071', `transform="rotate(${r + 24} ${x + dx} ${y + dy})"`);
      return g(s + oval(x + 34, y - 80, 7, 11, '#a6ea85'));
    }
    if (kind === 'Ribbon') return g(line(`M${x} ${y}C${x + 34} ${y + 14} ${x + 30} ${y - 30} ${x + 46} ${y - 34}S${x + 38} ${y - 78} ${x + 54} ${y - 84}`, q[1], 17) + line(`M${x} ${y - 3}C${x + 34} ${y + 11} ${x + 30} ${y - 33} ${x + 46} ${y - 37}S${x + 38} ${y - 78} ${x + 54} ${y - 84}`, q[2], 7));
    return g(line(`M${x} ${y}C${x + 40} ${y + 4} ${x + 52} ${y - 40} ${x + 28} ${y - 62}`, p[1], 7) + oval(x + 26, y - 72, 30, 30, '#ffe98a', 'opacity=".28"') + oval(x + 26, y - 72, 17, 19, '#ffd34d') + oval(x + 22, y - 77, 7, 8, '#fffbe0'));
  }

  function crest(kind, [x, y], horn, p, q) {
    if (kind === 'Tuft') return el(`M${x - 16} ${y + 8}C${x - 26} ${y - 14} ${x - 14} ${y - 22} ${x - 8} ${y - 20}C${x - 8} ${y - 32} ${x + 8} ${y - 36} ${x + 14} ${y - 26}C${x + 26} ${y - 22} ${x + 22} ${y - 2} ${x + 14} ${y + 8}Z`, p[2]) + line(`M${x - 6} ${y}C${x - 8} ${y - 10} ${x - 4} ${y - 14} ${x} ${y - 16}M${x + 6} ${y}C${x + 8} ${y - 8} ${x + 8} ${y - 12} ${x + 8} ${y - 14}`, p[0], 3.5);
    if (kind === 'Nubs') return flip(el(`M${x - 34} ${y + 14}C${x - 38} ${y - 8} ${x - 28} ${y - 14} ${x - 22} ${y - 12}C${x - 12} ${y - 6} ${x - 12} ${y + 6} ${x - 14} ${y + 12}Z`, '#fff0cf') + line(`M${x - 33} ${y + 2}C${x - 26} ${y - 1} ${x - 20} ${y - 1} ${x - 15} ${y + 2}`, '#dcb98a', 3));
    if (kind === 'Sprout') return line(`M${x} ${y + 6}C${x - 2} ${y - 10} ${x + 2} ${y - 18} ${x} ${y - 28}`, '#2f7f49', 5) + el(`M${x} ${y - 24}C${x - 12} ${y - 48} ${x - 36} ${y - 46} ${x - 40} ${y - 36}C${x - 32} ${y - 20} ${x - 14} ${y - 18} ${x} ${y - 24}Z`, '#58b85c') + el(`M${x} ${y - 24}C${x + 10} ${y - 50} ${x + 32} ${y - 52} ${x + 38} ${y - 44}C${x + 34} ${y - 26} ${x + 16} ${y - 18} ${x} ${y - 24}Z`, '#93de74') + line(`M${x - 6} ${y - 27}C${x - 16} ${y - 35} ${x - 24} ${y - 36} ${x - 30} ${y - 36}`, '#2f7f49', 2.5);
    if (kind === 'Curls') { const h = horn[0], v = horn[2]; return flip(line(`M${h + 12} ${v}C${h - 8} ${v - 26} ${h - 42} ${v - 14} ${h - 36} ${v + 12}C${h - 32} ${v + 28} ${h - 12} ${v + 24} ${h - 14} ${v + 10}`, '#c98f5a', 15) + line(`M${h + 10} ${v - 3}C${h - 8} ${v - 28} ${h - 40} ${v - 16} ${h - 36} ${v + 8}`, '#f7d9a0', 6)); }
    if (kind === 'Antlers') return flip(line(`M${x - 18} ${y + 8}C${x - 26} ${y - 16} ${x - 46} ${y - 22} ${x - 48} ${y - 48}M${x - 30} ${y - 14}C${x - 28} ${y - 30} ${x - 24} ${y - 36} ${x - 22} ${y - 44}M${x - 44} ${y - 28}C${x - 56} ${y - 30} ${x - 62} ${y - 34} ${x - 64} ${y - 42}`, '#b87f4e', 9) + line(`M${x - 20} ${y + 4}C${x - 27} ${y - 17} ${x - 45} ${y - 24} ${x - 48} ${y - 46}`, '#f0cf96', 3.5));
    if (kind === 'Crystal') return el(`M${x - 30} ${y + 8}L${x - 38} ${y - 16}L${x - 26} ${y - 32}L${x - 12} ${y - 14}L${x - 10} ${y + 6}Z`, '#6bd6e8') + el(`M${x + 30} ${y + 8}L${x + 38} ${y - 12}L${x + 28} ${y - 26}L${x + 14} ${y - 12}L${x + 10} ${y + 6}Z`, '#4fb3dc') + el(`M${x - 15} ${y + 8}L${x - 17} ${y - 28}L${x} ${y - 56}L${x + 17} ${y - 28}L${x + 15} ${y + 8}Z`, '#8deaf5') + el(`M${x} ${y - 56}L${x + 17} ${y - 28}L${x + 15} ${y + 8}L${x + 2} ${y + 8}Z`, '#55c0e2') + el(`M${x - 11} ${y - 26}L${x - 2} ${y - 42}L${x - 3} ${y}L${x - 10} ${y}Z`, '#e8feff');
    return `<g class="bob">${line(`M${x + 8} ${y - 26}C${x + 40} ${y - 30} ${x + 56} ${y - 14} ${x + 66} ${y + 2}`, '#ff9ac4', 13, 'opacity=".75"')}${line(`M${x + 6} ${y - 32}C${x + 40} ${y - 42} ${x + 62} ${y - 30} ${x + 76} ${y - 14}`, '#ffe07a', 8, 'opacity=".9"')}${star(x, y - 28, 24, '#ffd34d')}${star(x - 2, y - 30, 13, '#fffbe0')}</g>`;
  }
  function star(x, y, r, f, inner = .5) {
    let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * inner : r; d += (i ? 'L' : 'M') + (x + k * Math.cos(a)).toFixed(1) + ' ' + (y + k * Math.sin(a)).toFixed(1); }
    return `<path d="${d}Z" fill="${f}" stroke="${f}" stroke-width="${r * .18}" stroke-linejoin="round"/>`;
  }

  // Kept to the sides and brow so the face stays readable.
  function pattern(kind, c, rig) {
    const low = rig === 'fern' ? [[84, 176, 9], [156, 184, 11], [150, 154, 7], [92, 200, 8]] : [[72, 160, 12], [168, 168, 13], [84, 192, 8], [158, 194, 8]];
    const top = [[82, 84, 9], [160, 86, 11], [120, 76, 8], [62, 112, 7], [180, 116, 8]];
    if (kind === 'Spots') return [...top, ...low].map(([x, y, r]) => oval(x, y, r, r * .9, c)).join('');
    if (kind === 'Stripes') return flip(line('M40 100C58 98 68 102 74 108M38 128C54 124 64 128 70 134M42 158C58 152 72 156 80 162M56 188C70 180 82 182 90 188', c, 9)) + line('M120 54L120 82M104 56L107 76M136 56L133 76', c, 8);
    if (kind === 'Patches') return el('M30 60C76 40 112 60 106 92C98 126 70 142 40 132Z', c, 'opacity=".95"') + el('M196 140C160 136 140 164 150 190C160 214 200 214 214 190Z', c, 'opacity=".95"');
    if (kind === 'Swirls') { const s = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M0 0C7 -5 13 4 6 10C-4 17 -17 8 -14 -6C-10 -23 14 -24 22 -8', c, 6.5)}</g>`; return s(74, 92, .8) + s(168, 98, -.8) + s(76, 172, 1) + s(166, 180, -.95) + s(122, 76, .5); }
    if (kind === 'Petals') return [...top.slice(0, 3), ...low.slice(0, 2)].map(([x, y, r]) => { let s = ''; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; s += oval((x + r * .95 * Math.cos(a)).toFixed(1), (y + r * .95 * Math.sin(a)).toFixed(1), r * .72, r * .72, c); } return s + oval(x, y, r * .5, r * .5, '#ffcf4d'); }).join('');
    if (kind === 'Stars') return line('M66 104L84 82L120 74L158 84L180 108M70 164L88 192M170 164L154 192', c, 2, 'opacity=".7"') + [[66, 104, 6], [84, 82, 9], [120, 74, 6], [158, 84, 10], [180, 108, 6], [70, 164, 9], [88, 192, 6], [170, 164, 8], [154, 192, 6]].map(([x, y, r]) => star(x, y, r, c, .45)).join('');
    return '';
  }

  function eye(kind, x, y, lid) {
    const i = IRIS[kind]; let s = oval(x, y, 15, 16.5, '#fffdf8') + oval(x, y + 1, 12.5, 14, i);
    if (kind === 'Round') s += oval(x, y + 1, 9, 10.5, '#1d1210');
    if (kind === 'Sleepy') s += oval(x, y + 2, 8, 9, '#14203a');
    if (kind === 'Sparkle') s += oval(x, y + 2, 9.5, 10.5, '#2c1766') + star(x + 2, y + 3, 6.5, '#ffe9a8', .5);
    if (kind === 'Cat') s += oval(x, y + 1, 3.6, 12, '#17210a');
    if (kind === 'Moon') s += oval(x, y + 1, 9, 9, '#ffeaa0') + oval(x + 4.5, y - 1.5, 7.5, 7.5, i);
    s += oval(x - 4.5, y - 5.5, 4.4, 5, '#fff') + oval(x + 4.5, y + 6.5, 2.2, 2.4, '#fff', 'opacity=".8"');
    if (kind === 'Sleepy') s += el(`M${x - 17} ${y - 1}C${x - 16} ${y - 22} ${x + 16} ${y - 22} ${x + 17} ${y - 1}C${x + 8} ${y - 5} ${x - 8} ${y - 5} ${x - 17} ${y - 1}Z`, lid);
    return `<g class="eye" style="transform-origin:${x}px ${y}px">${s}</g>`;
  }

  function aura(kind) {
    if (kind === 'Pollen') return ['', [[34, 78, 5], [206, 60, 6], [24, 150, 4], [216, 128, 4], [52, 40, 4], [190, 26, 3]].map(([x, y, r], i) => `<g class="float f${i % 3}">${oval(x, y, r, r, '#ffe680')}</g>`).join('')];
    if (kind === 'Bubbles') return ['', [[30, 92, 12], [212, 78, 15], [44, 44, 8], [204, 154, 9], [20, 164, 7]].map(([x, y, r], i) => `<g class="float f${i % 3}">${oval(x, y, r, r, '#c8f4ff', 'fill-opacity=".35" stroke="#e9fdff" stroke-width="2"')}${oval(x - r * .35, y - r * .4, r * .25, r * .2, '#fff')}</g>`).join('')];
    if (kind === 'Fireflies') return ['', [[30, 70, 4], [208, 58, 5], [22, 138, 5], [218, 130, 4], [62, 28, 4], [176, 22, 4], [210, 192, 4]].map(([x, y, r], i) => `<g class="float f${i % 3}">${oval(x, y, r * 3, r * 3, '#d8ff7a', 'opacity=".28"')}${oval(x, y, r, r, '#f6ffc8')}</g>`).join('')];
    if (kind === 'Aurora') return [`<g class="bob">${line('M10 168C-4 60 70 4 120 6S244 60 230 168', '#59e6b5', 16, 'opacity=".55"')}${line('M26 168C14 74 76 22 120 24S226 74 214 168', '#7cc4ff', 13, 'opacity=".55"')}${line('M40 166C32 88 84 40 120 41S208 88 200 166', '#d79bff', 11, 'opacity=".55"')}</g>`, ''];
    return ['', ''];
  }

  let uid = 0;
  function creature(g, o = {}) {
    const sp = SPECIES[g.species], r = RIG[sp.rig], id = 'c' + (++uid), see = k => G.shown(g, k);
    const cols = see('color'), p = COLOR[cols[0]], q = cols[1] ? COLOR[cols[1]] : p;
    const belly = cols[1] ? q[0] : p[3], ink = INK[see('ink')[0]], pat = see('pattern')[0];
    const [back, front] = aura(see('aura')[0]), ey = r.eyes, kind = see('eyes')[0];
    // Shape, shadow plane, light plane, pattern, highlight: all clipped to the silhouette.
    const form = (d, n, inner) => `<clipPath id="${id}${n}"><path d="${d}"/></clipPath><path d="${d}" fill="${p[1]}"/><g clip-path="url(#${id}${n})"><path d="${d}" fill="${p[0]}" transform="translate(-9 -10)"/>${inner}</g>`;
    const shine = (x, y) => oval(x, y, 30, 15, p[2], `opacity=".6" transform="rotate(-24 ${x} ${y})"`);
    const face = oval(ey[0] - 13, ey[2] + 22, 10, 6, '#ff6f8f', 'opacity=".42"') + oval(ey[1] + 13, ey[2] + 22, 10, 6, '#ff6f8f', 'opacity=".42"')
      + eye(kind, ey[0], ey[2], p[1]) + eye(kind, ey[1], ey[2], p[1])
      + (sp.rig === 'fern' ? el(`M113 ${ey[2] + 14}C117 ${ey[2] + 11} 123 ${ey[2] + 11} 127 ${ey[2] + 14}C126 ${ey[2] + 20} 114 ${ey[2] + 20} 113 ${ey[2] + 14}Z`, '#5a2c33') : '')
      + line(`M111 ${ey[2] + 22}C113 ${ey[2] + 29} 119 ${ey[2] + 29} 120 ${ey[2] + 23}C121 ${ey[2] + 29} 127 ${ey[2] + 29} 129 ${ey[2] + 22}`, '#5a2c33', 3.6);
    const c = crest(see('crest')[0], r.crest, r.horn, p, q), t = tail(see('tail')[0], r.tail, p, q);
    let b;
    if (sp.rig === 'stone') b = t + ears(sp.ear, p, q) + form(r.body, 'b', oval(...r.belly, belly) + pattern(pat, ink, 'stone') + shine(92, 78))
      + flip(oval(88, 209, 25, 12, q[1]) + oval(86, 206, 22, 10, q[0])) + flip(oval(66, 158, 11, 18, p[1], 'transform="rotate(24 66 158)"')) + c + face;
    else if (sp.rig === 'cloud') b = t + wings(sp.wing, p, q) + ears(sp.ear, p, q) + flip(oval(100, 184, 11, 15, q[1])) + form(r.body, 'b', oval(...r.belly, belly) + pattern(pat, ink, 'cloud') + shine(86, 90)
      + line('M58 140C66 150 78 150 84 142M182 138C174 148 164 148 158 142', p[1], 4, 'opacity=".45"')) + c + face;
    else b = t + flip(oval(82, 200, 20, 15, p[1])) + form(r.body, 'b', oval(...r.belly, belly) + pattern(pat, ink, 'fern')) + flip(oval(101, 208, 15, 9, q[1]) + oval(100, 205, 13, 7, q[0]))
      + el('M66 134C72 156 84 150 90 164C98 154 106 158 112 172C116 160 124 160 128 172C134 158 142 154 150 164C156 150 168 156 174 134C150 160 90 160 66 134Z', '#4fae57') + el('M78 142C92 158 148 158 162 142C148 164 92 164 78 142Z', '#93de74')
      + ears(sp.ear, p, q) + form(r.head, 'h', oval(120, 142, 30, 20, belly) + pattern(pat, ink, 'fern') + shine(86, 76)) + c + face;
    const k = ({ Little: .8, Medium: .93, Large: 1.07 })[see('size')[0]], W = sp.w || 1;
    const lift = sp.rig === 'cloud' ? 'hover' : 'breathe';
    const shadow = oval(120, r.ground + 4, 58 * k, 9, '#0b2b2a', 'opacity=".25"');
    return `<svg class="creature${o.still ? ' still' : ''}" viewBox="-14 -34 268 262" role="img" aria-label="${label(g)}">${o.noShadow ? '' : shadow}<g transform="translate(${120 - 120 * k * W} ${r.ground - r.ground * k}) scale(${k * W} ${k})">${back}<g class="${lift}">${b}</g>${front}</g></svg>`;
  }

  function label(g) {
    const s = k => G.shown(g, k);
    return `${g.species}: ${s('color').join(' and ')}, ${s('pattern')[0] === 'Plain' ? 'plain' : s('ink')[0] + ' ' + s('pattern')[0]}, ${s('crest')[0]} crest, ${s('tail')[0]} tail`;
  }

  // The shell hints at the colors inside.
  function egg(g, cracks = 0) {
    const cols = G.shown(g, 'color'), p = COLOR[cols[0]], q = COLOR[cols[1] || cols[0]], id = 'e' + (++uid);
    const d = 'M120 34C164 34 190 104 190 146C190 190 160 214 120 214C80 214 50 190 50 146C50 104 76 34 120 34Z';
    const k = ['M118 66L108 88L126 100L112 122', 'M112 122L134 134L122 158M126 100L150 104L160 122', 'M122 158L100 168L92 150L72 156M160 122L176 140M134 134L156 156L146 176'];
    return `<svg class="egg" viewBox="20 14 200 214" aria-hidden="true">${oval(120, 216, 56, 9, '#0b2b2a', 'opacity=".25"')}<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${p[1]}"/><g clip-path="url(#${id})"><path d="${d}" fill="${p[0]}" transform="translate(-10 -9)"/>${el('M30 150C60 130 84 172 120 150S180 130 210 152L210 178C180 156 150 198 120 176S60 158 30 176Z', q[2])}${[[88, 82, 9], [148, 92, 12], [84, 122, 7], [156, 196, 10], [96, 198, 8]].map(([x, y, r]) => oval(x, y, r, r, q[2])).join('')}${oval(92, 74, 24, 12, '#fff', 'opacity=".4" transform="rotate(-50 92 74)"')}</g>${k.slice(0, cracks).map(c => line(c, '#3a2430', 5)).join('')}</svg>`;
  }

  root.Art = { creature, egg, star, COLOR, INK, SPECIES, GENERA, label };
})(typeof self !== 'undefined' ? self : this);
