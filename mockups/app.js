/* Breedable mockups: fake local data only. No network, no tracking. */
(function () {
  "use strict";

  var GENERA = [
    { id: "mossback", name: "Mossback" },
    { id: "emberling", name: "Emberling" },
    { id: "tidewisp", name: "Tidewisp" }
  ];

  var SPECIES = [
    { id: "mossling", genus: "mossback", name: "Mossling" },
    { id: "barkin", genus: "mossback", name: "Barkin" },
    { id: "fernox", genus: "mossback", name: "Fernox" },
    { id: "peatle", genus: "mossback", name: "Peatle" },
    { id: "cindcub", genus: "emberling", name: "Cindcub" },
    { id: "flarekit", genus: "emberling", name: "Flarekit" },
    { id: "ashmoth", genus: "emberling", name: "Ashmoth" },
    { id: "coalynx", genus: "emberling", name: "Coalynx" },
    { id: "driplet", genus: "tidewisp", name: "Driplet" },
    { id: "brinemin", genus: "tidewisp", name: "Brinemin" },
    { id: "fogfin", genus: "tidewisp", name: "Fogfin" },
    { id: "kelplet", genus: "tidewisp", name: "Kelplet" }
  ];

  var RARITIES = ["Common", "Uncommon", "Rare", "Legendary"];

  var ADJECTIVES = ["Brave", "Quiet", "Lucky", "Nimble", "Sunny", "Clever", "Gentle", "Bold"];
  var NOUNS = ["Pebble", "Nimbus", "Acorn", "Lantern", "Comet", "Willow", "Harbor", "Maple"];

  var SIL = {
    mossback: '<svg viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="50" rx="24" ry="16" fill="#4a4a4a"/><circle cx="40" cy="30" r="14" fill="#4a4a4a"/><ellipse cx="22" cy="28" rx="8" ry="5" fill="#4a4a4a"/><ellipse cx="58" cy="28" rx="8" ry="5" fill="#4a4a4a"/></svg>',
    emberling: '<svg viewBox="0 0 80 80" aria-hidden="true"><polygon points="40,8 58,36 50,70 30,70 22,36" fill="#4a4a4a"/><circle cx="33" cy="34" r="3" fill="#f7f7f7"/><circle cx="47" cy="34" r="3" fill="#f7f7f7"/></svg>',
    tidewisp: '<svg viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="42" rx="26" ry="14" fill="#4a4a4a"/><polygon points="62,42 76,32 76,52" fill="#4a4a4a"/><circle cx="28" cy="40" r="3" fill="#f7f7f7"/></svg>',
    egg: '<svg viewBox="0 0 80 80" aria-hidden="true"><ellipse cx="40" cy="44" rx="18" ry="24" fill="#4a4a4a"/></svg>'
  };

  var DEMO_CREATURES = [
    creature("c1", "Mossling", "mossback", "mossling", "Uncommon", true, {
      cooldown: false, relativeOf: ["c3", "c4", "pc4"], originWho: "Starter egg", originWhen: "First launch",
      traits: [["Coat", "Moss", "Common"], ["Ears", "Round", "Uncommon"], ["Mark", "None", "Common"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c2", "Barkin", "mossback", "barkin", "Common", false, {
      cooldown: false, relativeOf: [], originWho: "Starter egg", originWhen: "First launch",
      traits: [["Coat", "Bark", "Common"], ["Ears", "Tuft", "Common"], ["Mark", "Spot", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c3", "Mossling", "mossback", "mossling", "Rare", true, {
      cooldown: true, relativeOf: ["c1", "c4"], originWho: "You + BravePebble", originWhen: "12 Dec 2026",
      traits: [["Coat", "Deep moss", "Rare"], ["Ears", "Round", "Uncommon"], ["Mark", "Ring", "Rare"]],
      parents: ["c1", "p-brave-1"], grandparents: [null, null, null, null]
    }),
    creature("c4", "Mossling", "mossback", "mossling", "Uncommon", false, {
      cooldown: false, relativeOf: ["c1", "c3"], originWho: "You + BravePebble", originWhen: "12 Dec 2026",
      traits: [["Coat", "Moss", "Common"], ["Ears", "Round", "Uncommon"], ["Mark", "None", "Common"]],
      parents: ["c1", "p-brave-1"], grandparents: [null, null, null, null]
    }),
    creature("c5", "Cindcub", "emberling", "cindcub", "Common", false, {
      cooldown: false, relativeOf: [], originWho: "Trade with QuietNimbus", originWhen: "18 Dec 2026",
      traits: [["Coat", "Ash", "Common"], ["Tail", "Short", "Common"], ["Glow", "Dim", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c6", "Flarekit", "emberling", "flarekit", "Legendary", true, {
      cooldown: false, relativeOf: [], originWho: "You + SunnyAcorn", originWhen: "20 Dec 2026",
      traits: [["Coat", "Flare", "Legendary"], ["Tail", "Long", "Rare"], ["Glow", "Bright", "Rare"]],
      parents: ["c5", "p-sunny-1"], grandparents: [null, null, "c5", null]
    }),
    creature("c7", "Driplet", "tidewisp", "driplet", "Uncommon", false, {
      cooldown: false, relativeOf: [], originWho: "Invite egg (TBD)", originWhen: "21 Dec 2026",
      traits: [["Coat", "Clear", "Common"], ["Fin", "Fan", "Uncommon"], ["Glow", "Soft", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c8", "Fogfin", "tidewisp", "fogfin", "Rare", false, {
      cooldown: false, relativeOf: [], originWho: "You + LuckyComet", originWhen: "22 Dec 2026",
      traits: [["Coat", "Mist", "Rare"], ["Fin", "Split", "Uncommon"], ["Glow", "Soft", "Uncommon"]],
      parents: ["c7", "p-lucky-1"], grandparents: [null, null, null, null]
    })
  ];

  var NEARBY = [
    {
      id: "np1", username: "BravePebble",
      showcase: [
        mini("Mossling", "mossback"),
        mini("Fernox", "mossback"),
        mini("Cindcub", "emberling")
      ]
    },
    {
      id: "np2", username: "QuietNimbus",
      showcase: [
        mini("Driplet", "tidewisp"),
        mini("Brinemin", "tidewisp"),
        mini("Kelplet", "tidewisp")
      ]
    },
    {
      id: "np3", username: "SunnyAcorn",
      showcase: [
        mini("Flarekit", "emberling"),
        mini("Ashmoth", "emberling"),
        mini("Barkin", "mossback")
      ]
    }
  ];

  var PARTNER_CREATURES = [
    creature("pc1", "Mossling", "mossback", "mossling", "Rare", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Deep moss", "Rare"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc2", "Fernox", "mossback", "fernox", "Uncommon", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Fern", "Uncommon"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc3", "Cindcub", "emberling", "cindcub", "Common", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Ash", "Common"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc4", "Barkin", "mossback", "barkin", "Common", false, {
      owner: "BravePebble", cooldown: false, relativeOf: ["c1"],
      traits: [["Coat", "Bark", "Common"]], parents: ["c1", "pc1"], grandparents: [null, null, null, null]
    })
  ];

  var SCREENS = [
    ["#/welcome", "1. First launch"],
    ["#/starter-1", "1b. First starter egg"],
    ["#/starter-2", "1c. Second starter egg"],
    ["#/username", "2. Username"],
    ["#/incubate", "3. Incubation"],
    ["#/hatch", "3b. Hatch"],
    ["#/collection", "4. Collection"],
    ["#/creature/c3", "5. Creature detail"],
    ["#/species", "6. Species list"],
    ["#/nearby", "7. Nearby"],
    ["#/encounter-confirm", "7b. Mutual confirm"],
    ["#/encounter-active", "7c. Active encounter"],
    ["#/breed", "8. Breed pick"],
    ["#/breed-wait", "8b. Breed waiting"],
    ["#/breed-result", "8c. Result egg"],
    ["#/trade", "9. Trade offer"],
    ["#/trade-lock", "9b. Trade lock"],
    ["#/trade-confirm", "9c. Trade confirm"],
    ["#/trade-success", "9d. Swap success"],
    ["#/gate", "10. Parental gate"],
    ["#/more", "More / shop TBD"]
  ];

  var SPEC = {
    welcome: "PRV-001 no sign-up · PRV-003 no personal info · PRV-004 ID only for the game · PRV-005 no ads/analytics",
    "starter-1": "ONB-001 starter egg from 3 genera (Proposed) · genus names TBD (creatures spec missing)",
    "starter-2": "ONB-002 second starter for solo first breed (Proposed) · same-genus pairing TBD vs BRD-001 Locked",
    username: "PRV-006 pick 1 of 3 generated names, limited reroll, never typed · TEC-006 server names · reroll limit TBD",
    incubate: "BRD-007 eggs incubate before hatching (Proposed) · duration TBD",
    hatch: "BRD-007 hatch · COL-003 Agreed: hatched creatures never age or grow",
    collection: "COL-001 filters genus/species/rarity (Proposed) · favorites TBD (not in COL) · COL-003 no aging",
    creature: "COL-002 model, traits+tiers, 2-gen lineage, origin who/when never where · COL-003 · creature rename TBD · PRV-006 is player names · favorite TBD",
    species: "ONB-003 species list shows silhouettes (Proposed) · species counts TBD",
    nearby: "ENC-001 BLE nearby list · ENC-002 3-creature showcase · PRV-006 generated names only · PRV-003/PRV-008 no location or raw BLE",
    "encounter-confirm": "ENC-003 mutual confirm (Proposed) · parent approval for new players TBD (SPEC open question)",
    "encounter-active": "ENC-003 time-limited encounter · duration TBD · BRD-006 breeding needs encounter · trade encounter rule TBD",
    breed: "BRD-001 Locked same genus only · BRD-002 cooldown (duration TBD) · BRD-004 close relatives · BRD-003 fertility TBD · BRD-005 daily cap TBD · BRD-006 encounter",
    "breed-wait": "Both players approve (TEC-004 Proposed) · BRD-006 active encounter · offspring ownership TBD",
    "breed-result": "BRD-007 result egg · who receives offspring TBD · ONB-005 first hybrid credit TBD on this path",
    trade: "TRD-001 two-sided offer · TRD-002 creature-for-creature · encounter required TBD vs breeding rule",
    "trade-lock": "TRD-001 lock both sides before confirm",
    "trade-confirm": "TRD-001 confirm after lock · TEC-004 two-player flow",
    "trade-success": "TRD-001 atomic swap · history TBD (ROADMAP M4)",
    gate: "PRV-010 parental gate before purchases and external links · TEC-008 client applies gate · gate UX TBD",
    more: "PRV-010 entry points for purchase/external link · shop contents TBD · PRV-007 no free-text chat"
  };

  var MAIN = { collection: 1, species: 1, nearby: 1, creature: 1, more: 1 };

  var state = loadState();
  var filters = { genus: "all", species: "all", rarity: "all", fav: false };

  function creature(id, name, genus, species, rarity, favorite, extra) {
    extra = extra || {};
    return {
      id: id,
      name: name,
      genus: genus,
      species: species,
      rarity: rarity,
      favorite: !!favorite,
      cooldown: !!extra.cooldown,
      relativeOf: extra.relativeOf || [],
      originWho: extra.originWho || "Unknown (TBD)",
      originWhen: extra.originWhen || "TBD",
      traits: extra.traits || [],
      parents: extra.parents || [null, null],
      grandparents: extra.grandparents || [null, null, null, null],
      owner: extra.owner || "You"
    };
  }

  function mini(name, genus) {
    return { name: name, genus: genus };
  }

  function genusName(id) {
    var g = GENERA.filter(function (x) { return x.id === id; })[0];
    return g ? g.name : id;
  }

  function speciesName(id) {
    var s = SPECIES.filter(function (x) { return x.id === id; })[0];
    return s ? s.name : id;
  }

  function silhouette(genus, kind) {
    var egg = kind === "egg" || kind === "egg-compact";
    var compact = kind === "compact" || kind === "egg-compact";
    var svg = egg ? SIL.egg : (SIL[genus] || SIL.mossback);
    var cls = "sil" + (egg ? " egg" : "") + (kind === "unknown" ? " unknown" : "") + (compact ? " compact" : "");
    return '<div class="' + cls + '">' + svg + (compact ? "" : '<span class="sil-label">placeholder</span>') + "</div>";
  }

  function defaultState() {
    return {
      launched: false,
      username: null,
      rerollsLeft: 3,
      nameOptions: rollNames(),
      starterGenus: null,
      starter1: null,
      starter2: null,
      hatched: false,
      favorites: { c1: true, c3: true, c6: true },
      encounterPlayer: "BravePebble",
      encounterActive: false,
      breedOwn: "c1",
      breedPartner: "pc1",
      tradeGive: "c5",
      tradeGet: "pc2",
      tradeLocked: false,
      tradeConfirmed: false
    };
  }

  function loadState() {
    try {
      var raw = sessionStorage.getItem("breedable-mock");
      if (raw) return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {}
    return defaultState();
  }

  function saveState() {
    try { sessionStorage.setItem("breedable-mock", JSON.stringify(state)); } catch (e) {}
  }

  function rollNames() {
    var used = {};
    var out = [];
    while (out.length < 3) {
      var n = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)] +
        NOUNS[Math.floor(Math.random() * NOUNS.length)];
      if (!used[n]) { used[n] = 1; out.push(n); }
    }
    return out;
  }

  function route() {
    var hash = (location.hash || "#/welcome").replace(/^#/, "");
    if (hash.charAt(0) !== "/") hash = "/" + hash;
    var parts = hash.split("/").filter(Boolean);
    return { name: parts[0] || "welcome", id: parts[1] || null, raw: hash };
  }

  function go(path) {
    location.hash = path;
  }

  function collectionCreatures() {
    return DEMO_CREATURES.map(function (c) {
      var copy = Object.assign({}, c);
      copy.favorite = !!state.favorites[c.id];
      return copy;
    });
  }

  function findCreature(id) {
    var all = collectionCreatures().concat(PARTNER_CREATURES);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return collectionCreatures()[0] || DEMO_CREATURES[0];
  }

  function renderSilhouettes() {}

  function headerFor(name) {
    var titles = {
      welcome: "Breedable",
      "starter-1": "Starter egg",
      "starter-2": "Second egg",
      username: "Your name",
      incubate: "Incubating",
      hatch: "Hatched",
      collection: "Collection",
      creature: "Creature",
      species: "Species",
      nearby: "Nearby",
      "encounter-confirm": "Confirm meet",
      "encounter-active": "Encounter",
      breed: "Breed",
      "breed-wait": "Waiting",
      "breed-result": "New egg",
      trade: "Trade",
      "trade-lock": "Trade",
      "trade-confirm": "Trade",
      "trade-success": "Trade",
      gate: "Parental gate",
      more: "More"
    };
    return titles[name] || "Breedable";
  }

  function showChrome(name) {
    var header = document.getElementById("app-header");
    var tabs = document.getElementById("tab-bar");
    var onboarding = { welcome: 1, "starter-1": 1, "starter-2": 1, username: 1, incubate: 1, hatch: 1 };
    header.hidden = name === "welcome";
    tabs.hidden = !MAIN[name];
    document.getElementById("app-title").textContent = headerFor(name);
    document.getElementById("back-btn").hidden = name === "welcome";
    document.getElementById("back-btn").style.visibility = MAIN[name] ? "hidden" : "visible";
    document.getElementById("more-btn").style.visibility = MAIN[name] ? "visible" : "hidden";
    document.getElementById("more-btn").hidden = false;
    Array.prototype.forEach.call(tabs.querySelectorAll("a"), function (a) {
      if (a.getAttribute("data-tab") === name || (name === "creature" && a.getAttribute("data-tab") === "collection")) {
        a.setAttribute("aria-current", "page");
      } else {
        a.removeAttribute("aria-current");
      }
    });
    document.getElementById("spec-note").textContent = SPEC[name] || "TBD";
    void onboarding;
  }

  function render() {
    var r = route();
    if (!state.launched && ["collection", "species", "nearby", "creature"].indexOf(r.name) !== -1 && location.hash && location.hash !== "#/welcome") {
      /* allow deep links for review */
    }
    showChrome(r.name);
    var html = "";
    switch (r.name) {
      case "welcome": html = viewWelcome(); break;
      case "starter-1": html = viewStarter(1); break;
      case "starter-2": html = viewStarter(2); break;
      case "username": html = viewUsername(); break;
      case "incubate": html = viewIncubate(); break;
      case "hatch": html = viewHatch(); break;
      case "collection": html = viewCollection(); break;
      case "creature": html = viewCreature(r.id); break;
      case "species": html = viewSpecies(); break;
      case "nearby": html = viewNearby(); break;
      case "encounter-confirm": html = viewEncounterConfirm(); break;
      case "encounter-active": html = viewEncounterActive(); break;
      case "breed": html = viewBreed(); break;
      case "breed-wait": html = viewBreedWait(); break;
      case "breed-result": html = viewBreedResult(); break;
      case "trade": html = viewTrade("offer"); break;
      case "trade-lock": html = viewTrade("lock"); break;
      case "trade-confirm": html = viewTrade("confirm"); break;
      case "trade-success": html = viewTrade("success"); break;
      case "gate": html = viewGate(); break;
      case "more": html = viewMore(); break;
      default: html = viewWelcome();
    }
    document.getElementById("app").innerHTML = html;
    if ((location.search || "").indexOf("scroll=end") !== -1) {
      document.getElementById("app").scrollTop = 9999;
    }
    bindApp();
    markNav(r);
    saveState();
  }

  function viewWelcome() {
    return (
      '<div class="stack">' +
        '<div class="sil egg">' + SIL.egg + '<span class="sil-label">placeholder</span></div>' +
        "<h3>Welcome to Breedable</h3>" +
        '<p class="lead">No sign-up. The app creates a random player ID on this device and uses it only to run the game.</p>' +
        '<div class="banner">No name, email, photo, contacts, or location is collected. PRV-003.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/starter-1">Start</button>' +
      "</div>"
    );
  }

  function viewStarter(which) {
    if (which === 2 && !state.starterGenus) state.starterGenus = "mossback";
    var chosen = which === 1 ? state.starter1 : state.starter2;
    var cards = GENERA.map(function (g) {
      var same = which === 1 || !state.starterGenus || state.starterGenus === g.id;
      var selected = chosen === g.id;
      return (
        '<button type="button" class="card choice egg-pick' + (selected ? " selected" : "") + (same ? "" : " disabled") + '"' +
          (same ? ' data-pick-genus="' + g.id + '" data-which="' + which + '"' : " disabled") + ">" +
          silhouette(g.id, "egg-compact") +
          "<div><strong>" + g.name + "</strong>" +
          '<div class="tiny">Egg · genus TBD art</div>' +
          (same ? "" : '<div class="tiny">Other genus · solo breed needs same genus (BRD-001)</div>') +
          "</div></button>"
      );
    }).join("");
    var next = which === 1 ? "#/starter-2" : "#/username";
    return (
      '<div class="stack">' +
        "<h3>" + (which === 1 ? "Pick 1 of 3 starter eggs" : "Pick a second starter") + "</h3>" +
        '<p class="lead">' + (which === 1
          ? "One egg from each genus. Genus and species names here are mock placeholders."
          : "A second starter enables the solo first breed. Mockup keeps the second egg in the same genus. TBD.") + "</p>" +
        '<div class="stack">' + cards + "</div>" +
        '<button type="button" class="btn btn-block" data-go="' + next + '"' + (chosen ? "" : " disabled") + ">Continue</button>" +
      "</div>"
    );
  }

  function viewUsername() {
    var opts = state.nameOptions.map(function (n) {
      var sel = state.username === n;
      return '<button type="button" class="card choice' + (sel ? " selected" : "") + '" data-pick-name="' + n + '"><strong>' + n + "</strong><div class=\"tiny\">Generated · Adjective+Noun</div></button>";
    }).join("");
    return (
      '<div class="stack">' +
        "<h3>Pick a generated name</h3>" +
        '<p class="lead">Names are generated. You cannot type a name. The real app gets options from the server (TEC-006); this mock fakes them locally. Collision suffix rules TBD.</p>' +
        '<div class="stack">' + opts + "</div>" +
        '<div class="row spread">' +
          '<button type="button" class="btn btn-ghost" id="reroll-btn"' + (state.rerollsLeft ? "" : " disabled") + ">Reroll</button>" +
          '<span class="muted">Rerolls left: ' + state.rerollsLeft + " (limit TBD)</span>" +
        "</div>" +
        '<button type="button" class="btn btn-block" data-go="#/incubate"' + (state.username ? "" : " disabled") + ">Pick</button>" +
      "</div>"
    );
  }

  function viewIncubate() {
    var g = state.starterGenus || "mossback";
    return (
      '<div class="stack">' +
        "<h3>Eggs incubating</h3>" +
        '<p class="lead">Two starter eggs. Timer is a placeholder; incubation length TBD.</p>' +
        '<div class="grid-2">' +
          '<div class="card">' + silhouette(g, "egg") + "<div class=\"tiny\">Starter 1</div></div>" +
          '<div class="card">' + silhouette(g, "egg") + "<div class=\"tiny\">Starter 2</div></div>" +
        "</div>" +
        '<div class="timer" aria-label="Incubation timer placeholder">--:--:--</div>' +
        '<p class="tiny">Placeholder timer. Real countdown TBD.</p>' +
        '<button type="button" class="btn btn-block" data-go="#/hatch">Skip to hatch (mock)</button>' +
      "</div>"
    );
  }

  function viewHatch() {
    var g = state.starterGenus || "mossback";
    return (
      '<div class="stack">' +
        "<h3>Your starters hatched</h3>" +
        '<p class="lead">Appearance is fixed at hatch. Creatures never age or grow.</p>' +
        '<div class="grid-2">' +
          '<div class="card">' + silhouette(g) + "<strong>Starter A</strong></div>" +
          '<div class="card">' + silhouette(g) + "<strong>Starter B</strong></div>" +
        "</div>" +
        '<div class="banner">COL-003 Agreed: genome and render stay as first rendered.</div>' +
        '<button type="button" class="btn btn-block" id="finish-hatch">Open collection</button>' +
      "</div>"
    );
  }

  function viewCollection() {
    var list = collectionCreatures().filter(function (c) {
      if (filters.genus !== "all" && c.genus !== filters.genus) return false;
      if (filters.species !== "all" && c.species !== filters.species) return false;
      if (filters.rarity !== "all" && c.rarity !== filters.rarity) return false;
      if (filters.fav && !c.favorite) return false;
      return true;
    });
    var genusChips = chip("genus", "all", "All genera") + GENERA.map(function (g) {
      return chip("genus", g.id, g.name);
    }).join("");
    var speciesChips = chip("species", "all", "All species") + SPECIES.filter(function (s) {
      return filters.genus === "all" || s.genus === filters.genus;
    }).map(function (s) { return chip("species", s.id, s.name); }).join("");
    var rarityChips = chip("rarity", "all", "All rarities") + RARITIES.map(function (r) {
      return chip("rarity", r, r);
    }).join("");
    var tiles = list.map(function (c) {
      return (
        '<button type="button" class="creature-tile" data-go="#/creature/' + c.id + '">' +
          '<span class="fav" aria-hidden="true">' + (c.favorite ? "★" : "☆") + "</span>" +
          silhouette(c.genus) +
          '<span class="name">' + speciesName(c.species) + "</span>" +
          '<span class="meta">' + genusName(c.genus) + " · " + c.rarity + "</span>" +
        "</button>"
      );
    }).join("") || '<p class="muted">No creatures match these filters.</p>';
    return (
      '<div class="stack">' +
        '<p class="tiny">Fake demo collection so filters can be tried. Rarity tier names TBD (genetics spec missing).</p>' +
        '<div class="chip-scroll" role="group" aria-label="Genus filter">' + genusChips + "</div>" +
        '<div class="chip-scroll" role="group" aria-label="Species filter">' + speciesChips + "</div>" +
        '<div class="chip-scroll" role="group" aria-label="Rarity filter">' + rarityChips +
          '<button type="button" class="chip" data-filter="fav" data-value="toggle" aria-pressed="' + filters.fav + '">Favorites</button></div>' +
        '<div class="grid-2">' + tiles + "</div>" +
      "</div>"
    );
  }

  function chip(kind, value, label) {
    var on = filters[kind] === value;
    return '<button type="button" class="chip" data-filter="' + kind + '" data-value="' + value + '" aria-pressed="' + on + '">' + label + "</button>";
  }

  function viewCreature(id) {
    var c = findCreature(id || "c3");
    var traits = c.traits.map(function (t) {
      return '<div class="trait"><span>' + t[0] + ": " + t[1] + '</span><span class="badge">' + t[2] + "</span></div>";
    }).join("");
    function lin(label, pid) {
      var name = pid ? (String(pid).indexOf("p-") === 0 ? "Partner creature" : speciesName((findCreature(pid) || {}).species) || pid) : "Unknown / starter";
      return '<div class="card"><div class="tiny">' + label + "</div><strong>" + name + "</strong></div>";
    }
    return (
      '<div class="stack">' +
        '<div class="hero-sil">' + silhouette(c.genus) + "</div>" +
        '<div class="row spread"><h3 style="margin:0">' + speciesName(c.species) + '</h3><span class="badge">' + c.rarity + "</span></div>" +
        '<p class="muted">' + genusName(c.genus) + " · owner " + c.owner + "</p>" +
        '<div class="banner">COL-003: this creature never ages or grows. Render stays as hatched.</div>' +
        "<h4>Traits</h4>" + traits +
        "<h4>Lineage · 2 generations</h4>" +
        '<div class="lineage">' + lin("Parent A", c.parents[0]) + lin("Parent B", c.parents[1]) +
          lin("Grand A1", c.grandparents[0]) + lin("Grand A2", c.grandparents[1]) +
          lin("Grand B1", c.grandparents[2]) + lin("Grand B2", c.grandparents[3]) + "</div>" +
        "<h4>Origin</h4>" +
        '<div class="card"><div>Who: ' + c.originWho + "</div><div>When: " + c.originWhen + '</div><div class="tiny">Where is never stored or shown. PRV-003 / COL-002.</div></div>' +
        '<div class="actions">' +
          '<button type="button" class="btn" data-go="#/breed">Breed</button>' +
          '<button type="button" class="btn" data-go="#/trade">Trade</button>' +
          '<button type="button" class="btn btn-ghost" disabled>Rename · locked</button>' +
          '<button type="button" class="btn btn-ghost" data-fav="' + c.id + '">' + (c.favorite ? "Unfavorite" : "Favorite") + "</button>" +
        "</div>" +
        '<p class="tiny">Player rename is an earned reward (PRV-006). Creature rename is TBD and shown locked here. Favorite is TBD.</p>' +
      "</div>"
    );
  }

  function viewSpecies() {
    var discovered = { mossling: 1, barkin: 1, cindcub: 1, flarekit: 1, driplet: 1, fogfin: 1 };
    return GENERA.map(function (g) {
      var cells = SPECIES.filter(function (s) { return s.genus === g.id; }).map(function (s) {
        var known = !!discovered[s.id];
        return (
          '<div class="card">' +
            silhouette(g.id, known ? "" : "unknown") +
            "<strong>" + (known ? s.name : "???") + "</strong>" +
            '<div class="tiny">' + (known ? "Discovered" : "Silhouette") + "</div>" +
          "</div>"
        );
      }).join("");
      return '<section class="stack" style="margin-bottom:14px"><h3>' + g.name + '</h3><div class="grid-2">' + cells + "</div></section>";
    }).join("") + '<p class="tiny">Per-genus species counts TBD. Mock shows 4 per genus.</p>';
  }

  function viewNearby() {
    var cards = NEARBY.map(function (p) {
      var show = p.showcase.map(function (c) {
        return '<div>' + silhouette(c.genus) + '<div class="tiny">' + c.name + "</div></div>";
      }).join("");
      return (
        '<button type="button" class="card player-card" data-meet="' + p.username + '" style="width:100%;text-align:left">' +
          '<div class="row spread"><strong>' + p.username + '</strong><span class="tiny">Nearby</span></div>' +
          '<div class="tiny">Generated username only · no distance or place</div>' +
          '<div class="grid-3 showcase">' + show + "</div>" +
        "</button>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        '<div class="banner">BLE list while the app is open. Mock data; no Bluetooth in this page.</div>' +
        cards +
      "</div>"
    );
  }

  function viewEncounterConfirm() {
    var who = state.encounterPlayer || "BravePebble";
    return (
      '<div class="stack">' +
        "<h3>Meet " + who + "?</h3>" +
        '<p class="lead">Both players must confirm. This mock waits, then treats the other player as confirmed.</p>' +
        '<div class="card"><strong>You</strong><div class="tiny">' + (state.username || "LuckyPebble") + " · ready to confirm</div></div>" +
        '<div class="card"><strong>' + who + '</strong><div class="tiny">Waiting for their confirm</div></div>' +
        '<div class="banner">Encounter record: two player IDs + timestamp. Never location or raw BLE. PRV-008.</div>' +
        '<p class="tiny">Parent approval for a new player: TBD (SPEC open question).</p>' +
        '<button type="button" class="btn btn-block" data-go="#/encounter-active">Confirm encounter</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/nearby">Cancel</button>' +
      "</div>"
    );
  }

  function viewEncounterActive() {
    var who = state.encounterPlayer || "BravePebble";
    return (
      '<div class="stack">' +
        "<h3>Encounter with " + who + "</h3>" +
        '<p class="lead">Time-limited. Countdown length TBD.</p>' +
        '<div class="timer" aria-label="Encounter countdown placeholder">14:59</div>' +
        '<div class="banner">Cross-player breeding needs this active encounter (BRD-006). Whether trading also needs an encounter, and whether it shares this timer, is TBD.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/breed">Breed</button>' +
        '<button type="button" class="btn btn-block" data-go="#/trade">Trade</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/nearby">Back to Nearby</button>' +
      "</div>"
    );
  }

  function viewBreed() {
    var own = collectionCreatures();
    if (!own.length) own = DEMO_CREATURES;
    var ownId = state.breedOwn || "c1";
    var partnerId = state.breedPartner || "pc1";
    var ownC = findCreature(ownId);
    var partnerC = findCreature(partnerId);
    var ownCards = own.slice(0, 4).map(function (c) {
      var blocked = c.cooldown ? "On cooldown (grows each breed; duration TBD)" :
        (c.relativeOf.indexOf(partnerId) !== -1 ? "Close relative of selected partner" : "");
      if (c.relativeOf.indexOf("c1") !== -1 && c.id !== "c1") {
        blocked = blocked || "Close relative of starter Mossling (parent/child)";
      }
      return pickCard(c, ownId === c.id, "own", blocked, !!blocked);
    }).join("");
    var partnerCards = PARTNER_CREATURES.map(function (c) {
      var otherGenus = ownC && c.genus !== ownC.genus;
      var relative = ownC && (ownC.relativeOf.indexOf(c.id) !== -1 || (c.relativeOf && c.relativeOf.indexOf(ownC.id) !== -1));
      var blocked = otherGenus ? "Other genus · disabled (BRD-001)" : (relative ? "Close relative (parent/child or sibling)" : "");
      return pickCard(c, partnerId === c.id, "partner", blocked, otherGenus || relative);
    }).join("");
    var relativeBlock = ownC && partnerC && (ownC.relativeOf.indexOf(partnerC.id) !== -1 || partnerC.relativeOf.indexOf(ownC.id) !== -1);
    var can = ownC && partnerC && ownC.genus === partnerC.genus && !ownC.cooldown && !relativeBlock;
    return (
      '<div class="stack">' +
        '<div class="banner">Active encounter with ' + (state.encounterPlayer || "BravePebble") + " required for cross-player breed. BRD-006. Mock deep links do not enforce the encounter.</div>" +
        "<h4>Your creature</h4>" + ownCards +
        "<h4>Partner creature · same genus only</h4>" + partnerCards +
        '<div class="banner warn">Shown blocks: cooldown on Mossling c3; full siblings c3+c4; Emberling partner disabled if you picked Mossback. Fertility drop BRD-003 TBD. Daily pair cap BRD-005 TBD. Lifetime limit question still open in SPEC.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/breed-wait"' + (can ? "" : " disabled") + ">Propose breed</button>" +
      "</div>"
    );
  }

  function pickCard(c, selected, side, blocked, forceDisable) {
    var disabled = !!forceDisable;
    return (
      '<button type="button" class="card choice' + (selected ? " selected" : "") + (disabled || blocked ? " disabled" : "") + '"' +
        (disabled ? " disabled" : ' data-breed-' + side + '="' + c.id + '"') + ">" +
        '<div class="row">' +
          '<div style="width:56px">' + silhouette(c.genus, "compact") + "</div>" +
          "<div><strong>" + speciesName(c.species) + "</strong>" +
          '<div class="tiny">' + genusName(c.genus) + " · " + c.rarity + (c.owner && c.owner !== "You" ? " · " + c.owner : "") + "</div>" +
          (blocked ? '<div class="tiny">' + blocked + "</div>" : "") +
          (c.cooldown ? '<div class="tiny">Cooldown placeholder 4h example</div>' : "") +
          "</div>" +
        "</div>" +
      "</button>"
    );
  }

  function viewBreedWait() {
    return (
      '<div class="stack">' +
        "<h3>Waiting for both players</h3>" +
        '<div class="card"><strong>You</strong><div class="tiny">Approved</div></div>' +
        '<div class="card"><strong>' + (state.encounterPlayer || "BravePebble") + '</strong><div class="tiny">Waiting for approve</div></div>' +
        '<p class="tiny">Two-player approve uses a live connection in the real app (TEC-004). This mock skips the wait.</p>' +
        '<p class="tiny">Does each player get an offspring? TBD.</p>' +
        '<button type="button" class="btn btn-block" data-go="#/breed-result">Mock: partner approved</button>' +
      "</div>"
    );
  }

  function viewBreedResult() {
    var g = (findCreature(state.breedOwn) || {}).genus || "mossback";
    return (
      '<div class="stack">' +
        "<h3>Breed succeeded</h3>" +
        '<p class="lead">Result is an egg. It must incubate before hatching.</p>' +
        silhouette(g, "egg") +
        '<div class="banner">Offspring ownership TBD. Hybrid first-breeder credit ONB-005 TBD.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/incubate">Incubate egg</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/collection">Collection</button>' +
      "</div>"
    );
  }

  function viewTrade(phase) {
    var give = findCreature(state.tradeGive || "c5");
    var get = findCreature(state.tradeGet || "pc2");
    if (phase === "success") {
      return (
        '<div class="stack">' +
          "<h3>Swap complete</h3>" +
          '<p class="lead">Atomic creature-for-creature swap. Both creatures changed owners together.</p>' +
          '<div class="grid-2">' +
            '<div class="card">' + silhouette(get.genus) + "<strong>You received</strong><div>" + speciesName(get.species) + "</div></div>" +
            '<div class="card">' + silhouette(give.genus) + "<strong>You gave</strong><div>" + speciesName(give.species) + "</div></div>" +
          "</div>" +
          '<button type="button" class="btn btn-block" data-go="#/collection">Collection</button>' +
        "</div>"
      );
    }
    var locked = phase === "lock" || phase === "confirm";
    return (
      '<div class="stack">' +
        '<p class="lead">Creature-for-creature only. No items or currency in v1 mock. TRD-002. Whether a trade needs an active encounter is TBD.</p>' +
        '<div class="grid-2">' +
          '<div class="card' + (locked ? " selected" : "") + '"><div class="tiny">Your offer</div>' + silhouette(give.genus) + "<strong>" + speciesName(give.species) + "</strong></div>" +
          '<div class="card' + (locked ? " selected" : "") + '"><div class="tiny">Their offer</div>' + silhouette(get.genus) + "<strong>" + speciesName(get.species) + "</strong><div class=\"tiny\">" + (state.encounterPlayer || "BravePebble") + "</div></div>" +
        "</div>" +
        (phase === "offer"
          ? '<button type="button" class="btn btn-block" data-go="#/trade-lock">Lock offers</button>'
          : "") +
        (phase === "lock"
          ? '<div class="banner">Both sides locked. Offers cannot change. TRD-001.</div><button type="button" class="btn btn-block" data-go="#/trade-confirm">Continue to confirm</button>'
          : "") +
        (phase === "confirm"
          ? '<div class="card"><strong>You</strong><div class="tiny">Confirmed</div></div><div class="card"><strong>' + (state.encounterPlayer || "BravePebble") + '</strong><div class="tiny">Waiting to confirm</div></div><button type="button" class="btn btn-block" data-go="#/trade-success">Mock: both confirmed</button>'
          : "") +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/encounter-active">Cancel</button>' +
      "</div>"
    );
  }

  function viewGate() {
    return (
      '<div class="stack">' +
        '<div class="gate-box">' +
          "<h3>Ask a parent</h3>" +
          '<p class="lead">A parental gate appears before any purchase or external link. Gate method TBD. No birth year is asked.</p>' +
          '<p class="tiny">Placeholder only. PRV-010 / TEC-008.</p>' +
        "</div>" +
        '<button type="button" class="btn btn-block" data-go="#/more">Parent continues (mock)</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/collection">Cancel</button>' +
      "</div>"
    );
  }

  function viewMore() {
    return (
      '<div class="stack">' +
        "<h3>More</h3>" +
        '<p class="lead">These entries are TBD. They exist so the parental gate can be opened.</p>' +
        '<button type="button" class="btn btn-block" data-go="#/gate">Shop / purchase (TBD)</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/gate">External link (TBD)</button>' +
        '<div class="banner">No free-text chat. Preset emotes only, if any. PRV-007.</div>' +
        '<p class="tiny">Signed in as ' + (state.username || "unnamed") + ". Player ID is hidden in this mock.</p>" +
      "</div>"
    );
  }

  function bindApp() {
    var root = document.getElementById("app");
    root.onclick = function (ev) {
      var t = ev.target.closest("[data-go],[data-pick-genus],[data-pick-name],[data-filter],[data-meet],[data-fav],[data-breed-own],[data-breed-partner],#reroll-btn,#finish-hatch");
      if (!t || t.disabled) return;
      if (t.id === "reroll-btn") {
        if (state.rerollsLeft > 0) {
          state.rerollsLeft -= 1;
          state.nameOptions = rollNames();
          state.username = null;
          render();
        }
        return;
      }
      if (t.id === "finish-hatch") {
        state.hatched = true;
        state.launched = true;
        go("#/collection");
        return;
      }
      if (t.hasAttribute("data-go")) {
        var dest = t.getAttribute("data-go");
        if (dest === "#/encounter-active") state.encounterActive = true;
        if (dest === "#/starter-1") state.launched = true;
        go(dest);
        return;
      }
      if (t.hasAttribute("data-pick-genus")) {
        var gid = t.getAttribute("data-pick-genus");
        var which = t.getAttribute("data-which");
        if (which === "1") {
          state.starter1 = gid;
          state.starterGenus = gid;
          state.starter2 = null;
        } else {
          state.starter2 = gid;
        }
        render();
        return;
      }
      if (t.hasAttribute("data-pick-name")) {
        state.username = t.getAttribute("data-pick-name");
        render();
        return;
      }
      if (t.hasAttribute("data-filter")) {
        var kind = t.getAttribute("data-filter");
        var value = t.getAttribute("data-value");
        if (kind === "fav") filters.fav = !filters.fav;
        else {
          filters[kind] = value;
          if (kind === "genus") filters.species = "all";
        }
        render();
        return;
      }
      if (t.hasAttribute("data-meet")) {
        state.encounterPlayer = t.getAttribute("data-meet");
        go("#/encounter-confirm");
        return;
      }
      if (t.hasAttribute("data-fav")) {
        var id = t.getAttribute("data-fav");
        state.favorites[id] = !state.favorites[id];
        render();
        return;
      }
      if (t.hasAttribute("data-breed-own")) {
        state.breedOwn = t.getAttribute("data-breed-own");
        render();
        return;
      }
      if (t.hasAttribute("data-breed-partner")) {
        state.breedPartner = t.getAttribute("data-breed-partner");
        render();
      }
    };
  }

  function markNav(r) {
    var links = document.querySelectorAll("#screen-list a");
    Array.prototype.forEach.call(links, function (a) {
      if (a.getAttribute("href") === "#/" + r.name || a.getAttribute("href") === "#/creature/" + r.id) {
        a.setAttribute("aria-current", "page");
      } else if (r.name === "creature" && a.getAttribute("href") === "#/creature/c3") {
        a.setAttribute("aria-current", "page");
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  function buildNav() {
    document.getElementById("screen-list").innerHTML = SCREENS.map(function (s) {
      return '<a href="' + s[0] + '">' + s[1] + "</a>";
    }).join("");
  }

  document.getElementById("back-btn").onclick = function () {
    history.length > 1 ? history.back() : go("#/collection");
  };
  document.getElementById("more-btn").onclick = function () { go("#/more"); };
  document.getElementById("reset-btn").onclick = function () {
    state = defaultState();
    filters = { genus: "all", species: "all", rarity: "all", fav: false };
    try { sessionStorage.removeItem("breedable-mock"); } catch (e) {}
    go("#/welcome");
    render();
  };

  window.addEventListener("hashchange", render);
  buildNav();
  if (!location.hash) location.hash = "#/welcome";
  else render();
})();
