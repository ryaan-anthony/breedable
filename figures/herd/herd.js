{
  const DATA = [
    ["Dangaloo", "Tree mammals", "Shaggy fur", "Started a wave on Monday. Still finishing it."],
    ["Gogglit", "Tree mammals", "Velvet", "Has seen everything. Blinks about it."],
    ["Flitterim", "Tree mammals", "Spotted fur", "Calls it flying. It is mostly falling, with style."],
    ["Curlicoo", "Tree mammals", "Ringed fur", "Its tail makes most of the decisions."],
    ["Quillbo", "Tree mammals", "Quills", "Would love a hug. Has done the math."],
    ["Tuftamin", "Tree mammals", "Soft fur", "Hears gossip from three trees away."],
    ["Nibwick", "Tree mammals", "Wild shag", "Taps on things at 3 a.m. For science."],
    ["Honkaboo", "Tree mammals", "Short fur", "The nose arrives first. The rest is on its way."],
    ["Slinkaroo", "Tree mammals", "Sleek fur", "Can be in two rooms at once."],
    ["Cloakit", "Tree mammals", "Leathery skin", "Mysterious. Also cold."],
    ["Cheekum", "Ground mammals", "Fluff", "Storing something in there. Will not say what."],
    ["Snortle", "Ground mammals", "Bristles", "Finds everything. Tells everyone."],
    ["Trunket", "Ground mammals", "Wrinkly skin", "Never forgets. Keeps bringing it up."],
    ["Stiltsy", "Ground mammals", "Sleek coat", "Great view up here. Terrible at tying laces."],
    ["Digwick", "Ground mammals", "Velvet", "Goes by smell. Smells you."],
    ["Humphrey", "Ground mammals", "Woolly front", "Shoulders first, questions later."],
    ["Bouncel", "Ground mammals", "Fine fur", "Two speeds: nap and trampoline."],
    ["Rumblump", "Ground mammals", "Smooth skin", "Mostly mouth. The rest is opinion."],
    ["Zigabelle", "Ground mammals", "Stripes", "Long neck, long tongue, long stories."],
    ["Woolabee", "Ground mammals", "Wool", "A cloud with opinions and very good hearing."],
    ["Swivelo", "Tree reptiles", "Fine bumps", "Left eye on you. Right eye on dinner."],
    ["Stickadee", "Tree reptiles", "Speckled skin", "Walks on ceilings to avoid small talk."],
    ["Kiteling", "Tree reptiles", "Patterned skin", "Leaps first. Looks great doing it."],
    ["Coilette", "Tree reptiles", "Smooth scales", "Personal space is a strange idea."],
    ["Flaringo", "Tree reptiles", "Bumpy skin", "Dramatic entrance. Every single time."],
    ["Popthroat", "Tree reptiles", "Smooth skin", "Flirts in one color. It works."],
    ["Triplehorn", "Tree reptiles", "Lumpy hide", "Head-butts are a form of hello."],
    ["Sailback", "Tree reptiles", "Silky skin", "Runs on water. Forgets to stop."],
    ["Bluelick", "Tree reptiles", "Glossy scales", "Tongue out. Always. No reason given."],
    ["Glasskink", "Tree reptiles", "Glass skin", "Terrible at hide and seek. Or amazing."],
    ["Domely", "Ground reptiles", "Lumpy shell", "Home is where it already is."],
    ["Prickapuff", "Ground reptiles", "Spikes", "Flat, round and absolutely furious."],
    ["Snapjaw", "Ground reptiles", "Pebbled hide", "Smiling. Probably."],
    ["Hoodini", "Ground reptiles", "Satin scales", "Now you see it. Now you apologize."],
    ["Loomdrake", "Ground reptiles", "Folded skin", "Tastes the air. Judges the air."],
    ["Clubber", "Ground reptiles", "Armor bumps", "Do not play tag with it."],
    ["Bonkers", "Ground reptiles", "Leathery skin", "Thinks with its head. Literally."],
    ["Frillbert", "Ground reptiles", "Painted skin", "Three horns, zero chill."],
    ["Wrigglet", "Ground reptiles", "Ringed skin", "Two arms. Big plans."],
    ["Rugbert", "Ground reptiles", "Rubbery skin", "Comfort level: rug."],
    ["Gillum", "Amphibians", "Soft skin", "Smiles in its sleep. And awake. And always."],
    ["Grumbloat", "Amphibians", "Tiny bumps", "Already over it."],
    ["Clingaroo", "Amphibians", "Wet skin", "Four hugs at once."],
    ["Peekaboo", "Amphibians", "See-through skin", "Wears its heart on its inside."],
    ["Gobbelo", "Amphibians", "Patchy skin", "Eighty percent mouth. Accepts snacks."],
    ["Emberling", "Amphibians", "Bold spots", "Shiny, slow and very sure of itself."],
    ["Croakadoo", "Amphibians", "Stretchy skin", "Warming up. Has been since June."],
    ["Crestini", "Amphibians", "Frilled skin", "Dresses for the pond it wants."],
    ["Wigglepod", "Amphibians", "Jelly skin", "Not finished yet. Loves that journey."],
    ["Wartholo", "Amphibians", "Big warts", "Every bump has a backstory."],
    ["Probewick", "Flightless birds", "Shaggy down", "Finds things with its face."],
    ["Dapperly", "Flightless birds", "Sleek feathers", "Overdressed. Never apologizes."],
    ["Neckington", "Flightless birds", "Loose plumes", "Sees you coming from Tuesday."],
    ["Casquelle", "Flightless birds", "Coarse plumage", "Lovely bird. Do not wave."],
    ["Doodolph", "Flightless birds", "Puffy feathers", "Not extinct. Just napping."],
    ["Mossabelle", "Flightless birds", "Speckled feathers", "Booms at midnight. Sorry, neighbors."],
    ["Trotsworth", "Flightless birds", "Striped down", "Late for something. Nobody knows what."],
    ["Glowerbeak", "Flightless birds", "Layered feathers", "The original terrible bird. Retired."],
    ["Mopsie", "Flightless birds", "Fluffy down", "Ninety percent fluff. Ten percent feelings."],
    ["Bulkbert", "Flightless birds", "Thick down", "Big coat. Tiny head. Huge heart."],
    ["Glumfin", "Sea birds", "Smooth feathers", "Looks sad. Is hungry."],
    ["Scoopsy", "Sea birds", "Fluffy feathers", "Can carry a week of groceries."],
    ["Bootsie", "Sea birds", "Two-tone feathers", "Yes, they are real. Yes, you may look."],
    ["Swellington", "Sea birds", "Glossy feathers", "Compliment it before it bursts."],
    ["Chipnick", "Sea birds", "Smooth feathers", "Your lunch? You mean our lunch."],
    ["Ternabout", "Sea birds", "Fine feathers", "Flies around the world. Forgets why."],
    ["Stirabel", "Sea birds", "Rosy feathers", "Stirs the pond. Tastes the pond."],
    ["Emeraldine", "Sea birds", "Oily feathers", "Air-drying. Give it a minute."],
    ["Stiltmore", "Sea birds", "Slate feathers", "Has not moved since breakfast."],
    ["Quiffin", "Sea birds", "Sooty feathers", "That hair is natural. Stop asking."],
    ["Tootaloo", "Tropical birds", "Glossy feathers", "Beak first, body eventually."],
    ["Squawkins", "Tropical birds", "Bright feathers", "Repeats everything. Improves nothing."],
    ["Zipperwing", "Tropical birds", "Shimmer feathers", "Cannot sit. Will not sit."],
    ["Blareton", "Tropical birds", "Bold feathers", "Brought its own megaphone."],
    ["Swishabelle", "Tropical birds", "Flowing plumes", "The show started before you got here."],
    ["Trailora", "Tropical birds", "Jewel feathers", "Please do not step on the tail."],
    ["Punkadill", "Tropical birds", "Scruffy feathers", "It is not a phase."],
    ["Gawkward", "Tropical birds", "Mottled feathers", "Just remembered something from 2009."],
    ["Discodot", "Tropical birds", "Velvet feathers", "Half head, half haircut."],
    ["Fanfarro", "Tropical birds", "Powder feathers", "Hair up means it is party time."],
    ["Bloopert", "Sea life", "Speckled skin", "Claps for itself. As it should."],
    ["Pufferella", "Sea life", "Spikes", "Calm down? You calm down."],
    ["Flopaloon", "Sea life", "Velvety skin", "Eight arms. Still drops things."],
    ["Raymundo", "Sea life", "Smooth skin", "Big fan of being flat."],
    ["Trotfin", "Sea life", "Ridged skin", "Swims upright. Mostly drifts."],
    ["Bellatrix", "Sea life", "Jelly", "No brain, no worries."],
    ["Glimjaw", "Sea life", "Rough skin", "Leaves a light on for you."],
    ["Spiralto", "Sea life", "Slick skin", "The horn is a tooth. Do not ask."],
    ["Pinchley", "Sea life", "Shiny shell", "Handshakes are a commitment."],
    ["Inklington", "Sea life", "Color-shift skin", "Wearing its feelings. All of them."],
    ["Peeperpounce", "Bugs", "Fuzz", "Four eyes on you. All of them friendly."],
    ["Dustelle", "Bugs", "Moth fluff", "Just here for the light."],
    ["Glossback", "Bugs", "Polished shell", "Lifts things to feel something."],
    ["Munchalong", "Bugs", "Soft tufts", "Always eating. Never sharing."],
    ["Preyton", "Bugs", "Smooth skin", "Folding its arms. Judging your vibe."],
    ["Bumblebop", "Bugs", "Banded fuzz", "Too round to fly. Flies anyway."],
    ["Glidestone", "Bugs", "Slick skin", "Getting there. Do not rush it."],
    ["Rollipod", "Bugs", "Banded shell", "Socially a circle."],
    ["Zoomerang", "Bugs", "Glossy skin", "Saw you before you saw it."],
    ["Glowbert", "Bugs", "Glowing jelly", "Flirts in Morse code."]
  ];
  const GENERA = [...new Set(DATA.map(d => d[1]))], KEY = 'herd-100';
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
  let timer; async function push() { if (!db) return; try { await db.doc('casting/herd').set({ ...S, names: S.order.map(i => by[i].name), at: new Date().toISOString() }); } catch (e) { console.warn('Not saved', e); } }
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
  (async () => { try { db = await window.claude?.use?.('db'); if (!db) return; const s = await db.doc('casting/herd').get(); if (dirty) push(); else if (s.exists) { S = clean(s.data()); show(); } else if (S.order.length) push(); } catch (e) { console.warn(e); } })();
}
