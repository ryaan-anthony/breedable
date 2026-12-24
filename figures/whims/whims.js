{
  const DATA = [
    ["Mimbo", "Bobbins", "Fluff", "Laughs a second after everyone else."],
    ["Gubbly", "Bobbins", "Glossy skin", "Hums when it thinks it is alone."],
    ["Pomplet", "Bobbins", "Down", "Collects hugs. Never returns them."],
    ["Tibbit", "Bobbins", "Smooth skin", "Small opinion, large volume."],
    ["Snozzle", "Bobbins", "Shag", "Smells excitement from a mile off."],
    ["Wumby", "Bobbins", "Feathers", "Falls over on purpose."],
    ["Fubble", "Bobbins", "Velvet", "Has never finished a sentence."],
    ["Dorbit", "Bobbins", "Scales", "Spins twice before sitting down."],
    ["Mooshi", "Bobbins", "Pearl skin", "Leans on people it trusts."],
    ["Blinko", "Bobbins", "Jelly", "Winks at the wrong moments."],
    ["Flaffa", "Earhands", "Jelly", "Claps with its ears. Loudly."],
    ["Wuffet", "Earhands", "Powder skin", "Shakes hands without any hands."],
    ["Loppadoo", "Earhands", "Rolls", "Hugs from a great distance."],
    ["Yimyam", "Earhands", "Soft bumps", "Covers its eyes during the good parts."],
    ["Flibbit", "Earhands", "Lumps", "Waves at itself in puddles."],
    ["Oolo", "Earhands", "Big plates", "Listens with its whole body."],
    ["Earlo", "Earhands", "Fur", "Heard that. And that."],
    ["Zuzzle", "Earhands", "Soft spikes", "Fans its friends when it is hot."],
    ["Hushaby", "Earhands", "Crinkles", "Keeps secrets folded up."],
    ["Flopsom", "Earhands", "Wool", "Trips over its own hello."],
    ["Ogglet", "Peepers", "Wool", "Sees both sides of every argument."],
    ["Monomo", "Peepers", "Glass", "One eye. Zero blinks."],
    ["Triptik", "Peepers", "Fluff", "The middle one is the suspicious one."],
    ["Winkadoo", "Peepers", "Glossy skin", "Nobody knows which eye to look at."],
    ["Glimpy", "Peepers", "Down", "Peeks first, asks later."],
    ["Quizzle", "Peepers", "Smooth skin", "Raises an eyebrow it does not have."],
    ["Lookalo", "Peepers", "Shag", "Watching. Fondly."],
    ["Lookabee", "Peepers", "Feathers", "Stares until you smile."],
    ["Squintle", "Peepers", "Velvet", "Always reading the small print."],
    ["Fivesy", "Peepers", "Scales", "Counts everything in fives."],
    ["Bumbo", "Wobblers", "Scales", "Gravity is more of a suggestion."],
    ["Jiggit", "Wobblers", "Pearl skin", "Dances to silence."],
    ["Tumlo", "Wobblers", "Jelly", "Always lands on its bottom."],
    ["Swaybo", "Wobblers", "Powder skin", "Never quite standing up."],
    ["Weebla", "Wobblers", "Rolls", "Bounces back. Every time."],
    ["Tottle", "Wobblers", "Soft bumps", "Late, but charming about it."],
    ["Rockabo", "Wobblers", "Lumps", "Rocks itself to sleep standing."],
    ["Tiltsy", "Wobblers", "Big plates", "Sees the world at an angle."],
    ["Doddle", "Wobblers", "Fur", "Takes the long way, twice."],
    ["Hobnob", "Wobblers", "Soft spikes", "Knows everybody. Forgets every name."],
    ["Squonkle", "Loafers", "Soft spikes", "Professionally comfortable."],
    ["Plomp", "Loafers", "Crinkles", "Sat down in March."],
    ["Snuzz", "Loafers", "Wool", "Snores in three languages."],
    ["Flumpus", "Loafers", "Glass", "Allergic to stairs."],
    ["Lollop", "Loafers", "Fluff", "Moves only for snacks and thunder."],
    ["Mellozo", "Loafers", "Glossy skin", "Has already forgiven you."],
    ["Drowzle", "Loafers", "Down", "Blinks one eye at a time to save energy."],
    ["Lazlump", "Loafers", "Smooth skin", "Will help tomorrow."],
    ["Cushby", "Loafers", "Shag", "Best seat in the house. It is the seat."],
    ["Yawnder", "Loafers", "Feathers", "Contagious yawns. Sorry."],
    ["Hoverly", "Drifters", "Feathers", "Forgot where the floor is."],
    ["Floofle", "Drifters", "Velvet", "Goes wherever the giggles go."],
    ["Aerobo", "Drifters", "Scales", "Afraid of heights. Copes."],
    ["Wispo", "Drifters", "Pearl skin", "Arrives sideways."],
    ["Bobadrift", "Drifters", "Jelly", "Follows people home, politely."],
    ["Lullabo", "Drifters", "Powder skin", "Hums you to sleep by accident."],
    ["Zephlo", "Drifters", "Velvet", "Never in the same photo twice."],
    ["Nimbo", "Drifters", "Soft bumps", "Bumps into ceilings and apologizes."],
    ["Ooloo", "Drifters", "Lumps", "Floats higher when complimented."],
    ["Skimmy", "Drifters", "Big plates", "Has never left a footprint."],
    ["Fringle", "Topknots", "Big plates", "Spent all morning on this."],
    ["Coiffo", "Topknots", "Fur", "Do not touch the hair."],
    ["Zazzy", "Topknots", "Soft spikes", "Dressed for a party you did not hear about."],
    ["Twizzet", "Topknots", "Crinkles", "Points at things with its head."],
    ["Plumadoo", "Topknots", "Wool", "Taller than you remember."],
    ["Sproingo", "Topknots", "Glass", "Its hair arrives after it does."],
    ["Frazzle", "Topknots", "Fluff", "Woke up like this. Exactly like this."],
    ["Tasselin", "Topknots", "Glossy skin", "Bows first, always."],
    ["Crownlet", "Topknots", "Down", "Politely in charge."],
    ["Whiffy", "Topknots", "Smooth skin", "Changes its style mid-conversation."],
    ["Chompadoo", "Grinners", "Smooth skin", "Smiles with all of it."],
    ["Gnashley", "Grinners", "Shag", "Harmless. Terrible at proving it."],
    ["Smirkle", "Grinners", "Feathers", "Knows what you did."],
    ["Beamo", "Grinners", "Velvet", "Smiling since it hatched."],
    ["Toofus", "Grinners", "Scales", "One tooth. Very proud."],
    ["Gigglesnap", "Grinners", "Pearl skin", "Laughs at the word elbow."],
    ["Yakkity", "Grinners", "Jelly", "Talks in its sleep. And yours."],
    ["Grumbo", "Grinners", "Powder skin", "That is its happy face."],
    ["Teeheelo", "Grinners", "Rolls", "Starts giggles, denies everything."],
    ["Blabbit", "Grinners", "Soft bumps", "Cannot keep a surprise."],
    ["Quorb", "Oddlets", "Soft bumps", "Nobody asks about the hole."],
    ["Zibzab", "Oddlets", "Lumps", "Made of leftover ideas."],
    ["Fizzgo", "Oddlets", "Big plates", "Changes its mind at high speed."],
    ["Wonkle", "Oddlets", "Fur", "Slightly wrong in a lovely way."],
    ["Jumbix", "Oddlets", "Soft spikes", "Assembled in the dark."],
    ["Oddsworth", "Oddlets", "Crinkles", "Very formal about being strange."],
    ["Plinket", "Oddlets", "Wool", "Counts its corners at night."],
    ["Mishmo", "Oddlets", "Glass", "A bit of everything, mostly nice."],
    ["Glonk", "Oddlets", "Fluff", "The noise it makes is glonk."],
    ["Whatsit", "Oddlets", "Velvet", "Even it does not know."],
    ["Swooshi", "Bigtails", "Glossy skin", "The tail is driving."],
    ["Trailo", "Bigtails", "Down", "Leaves a very clean floor."],
    ["Fwump", "Bigtails", "Smooth skin", "Uses its tail as a chair."],
    ["Curlywig", "Bigtails", "Shag", "Wound up and ready to go."],
    ["Dragonfluff", "Bigtails", "Feathers", "Not one bit dragon."],
    ["Taffeta", "Bigtails", "Velvet", "Says goodbye with a flourish."],
    ["Swishkin", "Bigtails", "Scales", "Knocks things over with love."],
    ["Tombolo", "Bigtails", "Pearl skin", "Balances by worrying."],
    ["Whirly", "Bigtails", "Jelly", "Chased it once. Caught it."],
    ["Flickabee", "Bigtails", "Fur", "Taps your shoulder, looks away."]
  ];
  const GENERA = [...new Set(DATA.map(d => d[1]))], KEY = 'whims-100';
  const CAST = DATA.map(([name, genus, skin, line], i) => ({ id: name.toLowerCase(), name, genus, skin, line, g: GENERA.indexOf(genus), k: i % 10 }));
  const $ = i => document.getElementById(i), by = Object.fromEntries(CAST.map(c => [c.id, c]));
  let S = { order: [], design: [], skin: [] }, sel = null, db = null, dirty = false, only = false;
  // Each genus is one picture sheet, five across and two down.
  const pic = (c, n) => { n.style.backgroundImage = `url(g${c.g}.jpg)`; n.style.backgroundPosition = `${c.k % 5 * 25}% ${Math.floor(c.k / 5) * 100}%`; return n; };
  $('nav').innerHTML = GENERA.map((g, i) => `<a href="#g${i}">${g}</a>`).join('');
  $('wall').innerHTML = GENERA.map((g, i) => `<section id="g${i}"><h2>${g} <small></small></h2><div class="grid">${CAST.filter(c => c.g === i).map(c => `<article id="a-${c.id}"><button type="button" class="pic" data-rank="${c.id}" aria-label="Rank ${c.name}"><span class="badge"></span></button><h3>${c.name}</h3><b>${c.skin}</b><p>${c.line}</p><div class="act"><button type="button" data-like="design" data-of="${c.id}">Design</button><button type="button" data-like="skin" data-of="${c.id}">Skin</button></div></article>`).join('')}</div></section>`).join('');
  CAST.forEach(c => pic(c, $('a-' + c.id).querySelector('.pic')));
  function show() {
    for (const c of CAST) { const a = $('a-' + c.id), n = S.order.indexOf(c.id); a.classList.toggle('on', n >= 0); a.hidden = only && n < 0 && !S.design.includes(c.id) && !S.skin.includes(c.id); a.querySelector('.badge').textContent = n >= 0 ? n + 1 : ''; a.querySelector('.pic').setAttribute('aria-pressed', n >= 0); a.querySelectorAll('[data-like]').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.like].includes(c.id))); }
    GENERA.forEach((g, i) => { const n = S.order.filter(q => by[q].g === i).length; $('g' + i).querySelector('small').textContent = n ? `${n} picked` : ''; $('g' + i).hidden = only && !$('g' + i).querySelector('article:not([hidden])'); });
    if (!S.order.includes(sel)) sel = null; $('move').hidden = !sel; $('only').setAttribute('aria-pressed', only);
    $('count').textContent = sel ? by[sel].name : S.order.length ? `${S.order.length} picked` : 'Tap your favorites';
    $('list').replaceChildren(...S.order.map((id, i) => { const b = pic(by[id], document.createElement('button')); b.type = 'button'; b.dataset.sel = id; b.setAttribute('aria-pressed', sel === id); b.setAttribute('aria-label', `${i + 1}, ${by[id].name}`); const n = document.createElement('i'); n.textContent = i + 1; b.append(n); return b; }));
  }
  let timer; async function push() { if (!db) return; try { await db.doc('casting/whims').set({ ...S, names: S.order.map(i => by[i].name), at: new Date().toISOString() }); } catch (e) { console.warn('Not saved', e); } }
  const keep = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} clearTimeout(timer); timer = setTimeout(push, 500); show(); };
  const clean = d => Object.fromEntries(['order', 'design', 'skin'].map(k => [k, [...new Set(Array.isArray(d?.[k]) ? d[k] : [])].filter(i => by[i])]));
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, i = S.order.indexOf(sel), flip = (l, v) => { const n = l.indexOf(v); n < 0 ? l.push(v) : l.splice(n, 1); };
    const to = n => { S.order.splice(i, 1); S.order.splice(n, 0, sel); keep(); };
    if (d.rank) { flip(S.order, d.rank); keep(); } else if (d.like) { flip(S[d.like], d.of); keep(); }
    else if (d.sel) { sel = sel === d.sel ? null : d.sel; show(); }
    else if (b.id === 'top') to(0); else if (b.id === 'up' && i > 0) to(i - 1); else if (b.id === 'down' && i < S.order.length - 1) to(i + 1);
    else if (b.id === 'off') { S.order.splice(i, 1); keep(); } else if (b.id === 'only') { only = !only; show(); scrollTo(0, 0); }
    else if (b.id === 'copy') { const n = l => l.map(i => by[i].name).join(', ') || 'none', t = S.order.map((i, k) => `${k + 1}. ${by[i].name} (${by[i].genus})`).join('\n') + `\nLove the design: ${n(S.design)}\nLove the skin: ${n(S.skin)}`; navigator.clipboard.writeText(t).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Blocked'; }); setTimeout(() => { b.textContent = 'Copy'; }, 1600); }
  });
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch {}
  show();
  (async () => { try { db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('casting/whims').get(); if (dirty) push(); else if (s.exists) { S = clean(s.data()); show(); } else if (S.order.length) push(); } catch (e) { console.warn(e); } })();
}
