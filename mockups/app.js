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
    creature("c1", "mossback", "mossling", "Uncommon", true, {
      cooldown: false, relativeOf: ["c3", "c4", "pc4"], originWho: "Starter egg", originWhen: "First launch",
      traits: [["Coat", "Moss", "Common"], ["Ears", "Round", "Uncommon"], ["Mark", "None", "Common"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c2", "mossback", "barkin", "Common", false, {
      cooldown: false, relativeOf: [], originWho: "Starter egg", originWhen: "First launch",
      traits: [["Coat", "Bark", "Common"], ["Ears", "Tuft", "Common"], ["Mark", "Spot", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c3", "mossback", "mossling", "Rare", true, {
      cooldown: true, relativeOf: ["c1", "c4"], originWho: "You + BravePebble", originWhen: "12 Dec 2026",
      traits: [["Coat", "Deep moss", "Rare"], ["Ears", "Round", "Uncommon"], ["Mark", "Ring", "Rare"]],
      parents: ["c1", "p-brave-1"], grandparents: [null, null, null, null]
    }),
    creature("c4", "mossback", "mossling", "Uncommon", false, {
      cooldown: false, relativeOf: ["c1", "c3"], originWho: "You + BravePebble", originWhen: "12 Dec 2026",
      traits: [["Coat", "Moss", "Common"], ["Ears", "Round", "Uncommon"], ["Mark", "None", "Common"]],
      parents: ["c1", "p-brave-1"], grandparents: [null, null, null, null]
    }),
    creature("c5", "emberling", "cindcub", "Common", false, {
      cooldown: false, relativeOf: [], originWho: "Trade with QuietNimbus", originWhen: "18 Dec 2026",
      traits: [["Coat", "Ash", "Common"], ["Tail", "Short", "Common"], ["Glow", "Dim", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c6", "emberling", "flarekit", "Legendary", true, {
      cooldown: false, relativeOf: [], originWho: "You + SunnyAcorn", originWhen: "20 Dec 2026",
      traits: [["Coat", "Flare", "Legendary"], ["Tail", "Long", "Rare"], ["Glow", "Bright", "Rare"]],
      parents: ["c5", "p-sunny-1"], grandparents: [null, null, "c5", null]
    }),
    creature("c7", "tidewisp", "driplet", "Uncommon", false, {
      cooldown: false, relativeOf: [], originWho: "First-friend egg", originWhen: "21 Dec 2026",
      traits: [["Coat", "Clear", "Common"], ["Fin", "Fan", "Uncommon"], ["Glow", "Soft", "Uncommon"]],
      parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("c8", "tidewisp", "fogfin", "Rare", false, {
      cooldown: false, relativeOf: [], originWho: "You + LuckyComet", originWhen: "22 Dec 2026",
      traits: [["Coat", "Mist", "Rare"], ["Fin", "Split", "Uncommon"], ["Glow", "Soft", "Uncommon"]],
      parents: ["c7", "p-lucky-1"], grandparents: [null, null, null, null]
    })
  ];

  var PARTNER_CREATURES = [
    creature("pc1", "mossback", "mossling", "Rare", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Deep moss", "Rare"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc2", "mossback", "fernox", "Uncommon", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Fern", "Uncommon"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc3", "emberling", "cindcub", "Common", false, {
      owner: "BravePebble", cooldown: false, relativeOf: [],
      traits: [["Coat", "Ash", "Common"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc4", "mossback", "barkin", "Common", false, {
      owner: "BravePebble", cooldown: false, relativeOf: ["c1"],
      traits: [["Coat", "Bark", "Common"]], parents: ["c1", "pc1"], grandparents: [null, null, null, null]
    }),
    creature("pc5", "emberling", "ashmoth", "Uncommon", false, {
      owner: "SunnyAcorn", cooldown: false, relativeOf: [],
      traits: [["Coat", "Ash", "Uncommon"]], parents: [null, null], grandparents: [null, null, null, null]
    }),
    creature("pc6", "tidewisp", "kelplet", "Common", false, {
      owner: "QuietNimbus", cooldown: false, relativeOf: [],
      traits: [["Coat", "Kelp", "Common"]], parents: [null, null], grandparents: [null, null, null, null]
    })
  ];

  var CIRCLE_DEFS = [
    {
      id: "park",
      name: "Park Moss",
      members: [
        { username: "You", species: "mossling", genus: "mossback" },
        { username: "BravePebble", species: "fernox", genus: "mossback" },
        { username: "QuietNimbus", species: "kelplet", genus: "tidewisp" },
        { username: "SunnyAcorn", species: "ashmoth", genus: "emberling" }
      ],
      health: { diversity: 18, rarity: { Common: 12, Uncommon: 7, Rare: 3, Legendary: 1 }, breeds: 9, trades: 4, size: 4, sweet: "6–12 TBD" }
    },
    {
      id: "ember",
      name: "Ember Hall",
      members: [
        { username: "You", species: "cindcub", genus: "emberling" },
        { username: "LuckyComet", species: "flarekit", genus: "emberling" },
        { username: "BoldMaple", species: "coalynx", genus: "emberling" }
      ],
      health: { diversity: 11, rarity: { Common: 6, Uncommon: 3, Rare: 2, Legendary: 1 }, breeds: 3, trades: 1, size: 3, sweet: "6–12 TBD" }
    }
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
    ["#/friends", "7. Friends"],
    ["#/qr", "7b. QR meet"],
    ["#/encounters", "7c. Encounters"],
    ["#/requests", "7d. Incoming requests"],
    ["#/friend/f-remote", "7e. Remote friend"],
    ["#/friend/f-room", "7f. Together now"],
    ["#/gift/f-remote", "7g. Gift"],
    ["#/circle-invite/f-remote", "7h. Invite friend to circle"],
    ["#/circle-invite-accept", "7i. Circle invite accept"],
    ["#/first-friend", "7j. First-friend eggs"],
    ["#/circles", "8. My circles"],
    ["#/circle/park", "8b. Circle detail"],
    ["#/circle-members/park", "8c. Circle members"],
    ["#/circle-pool/park", "8d. Circle pool"],
    ["#/circle-move/park", "8e. Move creature"],
    ["#/circle-leave/ember", "8g. Leave circle"],
    ["#/breed", "9. Breed pick"],
    ["#/breed-wait", "9b. Breed waiting"],
    ["#/breed-result", "9c. Result eggs"],
    ["#/trade", "10. Trade offer"],
    ["#/trade-lock", "10b. Trade lock"],
    ["#/trade-confirm", "10c. Trade confirm"],
    ["#/trade-success", "10d. Swap success"],
    ["#/bonuses", "11. Pending Bonuses"],
    ["#/more", "More"]
  ];

  var SPEC = {
    welcome: "PRV-001 no sign-up · PRV-003 no personal info · PRV-004 ID only for the game · PRV-005 no ads/analytics",
    "starter-1": "ONB-001 starter egg from 3 genera (Proposed) · genus names TBD (creatures spec missing)",
    "starter-2": "ONB-002 second starter for solo first breed (Proposed) · same-genus pairing TBD vs BRD-001 Locked",
    username: "PRV-006 pick 1 of 3 generated names, limited reroll, never typed · TEC-006 server names · reroll limit TBD",
    incubate: "BRD-007 eggs incubate before hatching (Proposed) · duration TBD",
    hatch: "BRD-007 hatch · COL-003 Agreed: hatched creatures never age or grow · species name only",
    collection: "COL-001 filters genus/species/rarity (Proposed) · favorites TBD (not in COL) · COL-003 no aging · species name only",
    creature: "COL-002 model, traits+tiers, 2-gen lineage, origin who/when never where · COL-003 · shown by species name only · favorite TBD",
    species: "ONB-003 species list shows silhouettes (Proposed) · species counts TBD",
    friends: "Friends first · ENC-006 username + remove · Gift ENC-007 · invite-to-circle on friend rows only",
    qr: "ENC-004 show my code / scan theirs · instantly friends · first friendship grants sibling starter eggs ONB-004 · QR payload TBD",
    encounters: "ENC-001 BLE same-room detections · ENC-002 ~24h Proposed · ENC-003 friend request or one-tap block · no Gift",
    requests: "ENC-005 accept one or accept all pending · no broadcast confirm-all",
    friend: "ENC-006 remote: no creatures · together now: all creatures, breed/trade · Gift ENC-007",
    gift: "ENC-007 Gift friends or circle members only · never strangers or encounter entries · transfer rules TBD",
    "circle-invite-accept": "CIR-001 join only in person · accept or decline · TBD: auto-friend?",
    "first-friend": "ONB-004 first QR friendship · both players get a sibling starter egg · each rolled separately · species name only",
    circles: "CIR-001 opt-in · CIR-003 many circles · CIR-004 each creature in one circle",
    circle: "CIR-006 health counts never averages · CIR-002 remote breed/trade · CIR-005 keep one creature to stay",
    "circle-members": "CIR-007 username + one showcase creature · no ranking · CIR-008 vote-out only here, low-key, confirm first",
    "circle-pool": "CIR-002 members breed and trade remotely · species name only",
    "circle-move": "CIR-004 each creature lives in one circle and can move · CIR-005 keep at least one to stay",
    "circle-invite": "CIR-001 invite from friends list only · join in person · TBD: auto-friend?",
    "circle-leave": "CIR-005 leave warns if this removes your last creature in the circle",
    "circle-vote": "CIR-008 Proposed: vote-out discouraged · majority of active members · active definition TBD",
    breed: "BRD-001 Locked same genus only · BRD-002 cooldown (duration TBD) · BRD-004 relatives within two generations · BRD-006 same-room friend or shared circle · BRD-008 both get an egg",
    "breed-wait": "Both players approve (TEC-004 Proposed) · BRD-006 same-room friend or circle · BRD-008 both get an egg",
    "breed-result": "BRD-007 result eggs · BRD-008 both players get an egg · ONB-005 first hybrid credit TBD on this path",
    trade: "TRD-001 two-sided offer · TRD-002 creature-for-creature · TRD-003 same-room friend or shared circle",
    "trade-lock": "TRD-001 lock both sides before confirm",
    "trade-confirm": "TRD-001 confirm after lock · TEC-004 two-player flow",
    "trade-success": "TRD-001 atomic swap · history TBD (ROADMAP M4)",
    bonuses: "ONB-006 Proposed · Pending Bonuses merit badges · each task awards a new egg · list TBD · no shop, no currency",
    more: "PRV-007 no free-text chat · PRV-010/TEC-008 parental gate Deferred out of v1"
  };

  var MAIN = {
    collection: 1, species: 1, friends: 1, circles: 1, creature: 1, bonuses: 1, more: 1
  };

  var state = loadState();
  var filters = { genus: "all", species: "all", rarity: "all", fav: false };

  function creature(id, genus, species, rarity, favorite, extra) {
    extra = extra || {};
    return {
      id: id,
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
      friends: [
        { id: "f-room", username: "BravePebble", sameRoom: true },
        { id: "f-remote", username: "SunnyAcorn", sameRoom: false },
        { id: "f-lucky", username: "LuckyComet", sameRoom: false }
      ],
      encounters: [
        { id: "e1", username: "QuietNimbus", hoursLeft: 18, requested: false },
        { id: "e2", username: "GentleWillow", hoursLeft: 6, requested: false },
        { id: "e3", username: "BoldMaple", hoursLeft: 22, requested: true }
      ],
      incoming: [
        { id: "r1", username: "NimbleHarbor" },
        { id: "r2", username: "CleverLantern" }
      ],
      blocked: [],
      creatureCircle: { c1: "park", c2: "park", c3: "park", c4: "park", c5: "ember", c6: "park", c7: "park", c8: "park" },
      circleJoined: { park: true, ember: true },
      breedOwn: "c1",
      breedPartner: "pc1",
      breedMode: "friend",
      tradeGive: "c5",
      tradeGet: "pc2",
      tradeLocked: false,
      tradeConfirmed: false,
      tradePartner: "BravePebble",
      qrMet: null,
      qrMode: "show",
      giftCreature: "c2",
      giftDone: false,
      inviteFriend: "f-remote",
      inviteCircle: null,
      circleInviteSent: false,
      voteConfirm: null,
      circleInviteDecision: null,
      firstFriendEggs: null,
      inviteJoined: false,
      voteTarget: null,
      voteStarted: false,
      moveCreature: "c2",
      moveTo: "ember"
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
      copy.circle = state.creatureCircle[c.id] || null;
      return copy;
    });
  }

  function findCreature(id) {
    var all = collectionCreatures().concat(PARTNER_CREATURES);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return collectionCreatures()[0] || DEMO_CREATURES[0];
  }

  function findFriend(id) {
    for (var i = 0; i < state.friends.length; i++) if (state.friends[i].id === id) return state.friends[i];
    return null;
  }

  function findCircle(id) {
    for (var i = 0; i < CIRCLE_DEFS.length; i++) if (CIRCLE_DEFS[i].id === id) return CIRCLE_DEFS[i];
    return CIRCLE_DEFS[0];
  }

  function creaturesInCircle(circleId) {
    return collectionCreatures().filter(function (c) { return c.circle === circleId; });
  }

  function partnerCreaturesFor(username) {
    return PARTNER_CREATURES.filter(function (c) { return c.owner === username; });
  }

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
      friends: "Friends",
      qr: "QR meet",
      encounters: "Encounters",
      requests: "Requests",
      friend: "Friend",
      gift: "Gift",
      "circle-invite-accept": "Circle invite",
      "first-friend": "First friends",
      circles: "Circles",
      circle: "Circle",
      "circle-members": "Members",
      "circle-pool": "Circle pool",
      "circle-move": "Move creature",
      "circle-invite": "Invite",
      "circle-leave": "Leave circle",
      "circle-vote": "Vote-out",
      breed: "Breed",
      "breed-wait": "Waiting",
      "breed-result": "New eggs",
      trade: "Trade",
      "trade-lock": "Trade",
      "trade-confirm": "Trade",
      "trade-success": "Trade",
      bonuses: "Pending Bonuses",
      more: "More"
    };
    return titles[name] || "Breedable";
  }

  function showChrome(name) {
    var header = document.getElementById("app-header");
    var tabs = document.getElementById("tab-bar");
    header.hidden = name === "welcome";
    tabs.hidden = !MAIN[name];
    document.getElementById("app-title").textContent = headerFor(name);
    document.getElementById("back-btn").hidden = name === "welcome";
    document.getElementById("back-btn").style.visibility = MAIN[name] && name !== "creature" ? "hidden" : "visible";
    if (name === "welcome") document.getElementById("back-btn").style.visibility = "hidden";
    document.getElementById("more-btn").style.visibility = MAIN[name] ? "visible" : "hidden";
    document.getElementById("more-btn").hidden = false;
    Array.prototype.forEach.call(tabs.querySelectorAll("a"), function (a) {
      var tab = a.getAttribute("data-tab");
      var on = tab === name ||
        (name === "creature" && tab === "collection") ||
        ((name === "encounters" || name === "requests" || name === "qr" || name === "friend" || name === "gift" || name === "first-friend" || name === "circle-invite-accept") && tab === "friends") ||
        (name.indexOf("circle") === 0 && tab === "circles");
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.getElementById("spec-note").textContent = SPEC[name] || "TBD";
  }

  function render() {
    var r = route();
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
      case "friends": html = viewFriends(); break;
      case "qr": html = viewQr(); break;
      case "encounters": html = viewEncounters(); break;
      case "requests": html = viewRequests(); break;
      case "friend": html = viewFriend(r.id); break;
      case "gift": html = viewGift(r.id); break;
      case "circle-invite-accept": html = viewCircleInviteAccept(); break;
      case "first-friend": html = viewFirstFriend(); break;
      case "circles": html = viewCircles(); break;
      case "circle": html = viewCircle(r.id); break;
      case "circle-members": html = viewCircleMembers(r.id); break;
      case "circle-pool": html = viewCirclePool(r.id); break;
      case "circle-move": html = viewCircleMove(r.id); break;
      case "circle-invite": html = viewCircleInvite(r.id); break;
      case "circle-leave": html = viewCircleLeave(r.id); break;
      case "circle-vote": html = viewCircleMembers(r.id || "park"); break;
      case "nearby": html = viewEncounters(); break;
      case "breed": html = viewBreed(); break;
      case "breed-wait": html = viewBreedWait(); break;
      case "breed-result": html = viewBreedResult(); break;
      case "trade": html = viewTrade("offer"); break;
      case "trade-lock": html = viewTrade("lock"); break;
      case "trade-confirm": html = viewTrade("confirm"); break;
      case "trade-success": html = viewTrade("success"); break;
      case "bonuses": html = viewBonuses(); break;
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
    var first = state.firstFriendEggs && state.firstFriendEggs.you;
    if (first) {
      return (
        '<div class="stack">' +
          "<h3>Egg incubating</h3>" +
          '<p class="lead">Your first-friend egg. Timer is a placeholder; incubation length TBD.</p>' +
          '<div class="card">' + silhouette(first.genus, "egg") + "<div class=\"tiny\">" + first.name + " · sibling starter egg</div></div>" +
          '<div class="timer" aria-label="Incubation timer placeholder">--:--:--</div>' +
          '<p class="tiny">Placeholder timer. Real countdown TBD.</p>' +
          '<button type="button" class="btn btn-block" data-go="#/hatch">Skip to hatch (mock)</button>' +
        "</div>"
      );
    }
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
    var pair = SPECIES.filter(function (s) { return s.genus === g; }).slice(0, 2);
    return (
      '<div class="stack">' +
        "<h3>Your starters hatched</h3>" +
        '<p class="lead">Appearance is fixed at hatch. Creatures never age or grow. Shown by species name only.</p>' +
        '<div class="grid-2">' +
          '<div class="card">' + silhouette(g) + "<strong>" + pair[0].name + "</strong></div>" +
          '<div class="card">' + silhouette(g) + "<strong>" + pair[1].name + "</strong></div>" +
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
        '<button type="button" class="btn btn-ghost btn-block hub-link" data-go="#/bonuses">Pending Bonuses</button>' +
        '<p class="tiny">Fake demo collection so filters can be tried. Rarity tier names TBD (genetics spec missing). Shown by species name only.</p>' +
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
    var circle = c.circle ? findCircle(c.circle).name : "None";
    return (
      '<div class="stack">' +
        '<div class="hero-sil">' + silhouette(c.genus) + "</div>" +
        '<div class="row spread"><h3 style="margin:0">' + speciesName(c.species) + '</h3><span class="badge">' + c.rarity + "</span></div>" +
        '<p class="muted">' + genusName(c.genus) + " · owner " + c.owner + " · circle " + circle + "</p>" +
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
          '<button type="button" class="btn btn-ghost" data-fav="' + c.id + '">' + (c.favorite ? "Unfavorite" : "Favorite") + "</button>" +
        "</div>" +
        '<p class="tiny">Shown by species name only. Favorite is TBD. Cross-player breed/trade needs a same-room friend or a shared circle.</p>' +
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

  function viewFriends() {
    var cards = state.friends.map(function (f) {
      var together = !!f.sameRoom;
      return (
        '<div class="card">' +
          '<button type="button" class="friend-open" data-go="#/friend/' + f.id + '">' +
            '<div class="row spread"><strong>' + f.username + '</strong><span class="badge">' + (together ? "Together now" : "Remote") + "</span></div>" +
            '<div class="tiny">' + (together ? "Together now · all creatures · breed and trade" : "Remote · no creatures") + "</div>" +
          "</button>" +
          '<div class="friend-actions">' +
            (together ? '<button type="button" class="btn" data-go="#/friend/' + f.id + '">View creatures</button>' : '<button type="button" class="btn" data-go="#/friend/' + f.id + '">View friend</button>') +
            '<button type="button" class="btn btn-ghost" data-go="#/gift/' + f.id + '">Gift</button>' +
            '<button type="button" class="btn btn-ghost" data-go="#/circle-invite/' + f.id + '">Invite to circle</button>' +
            '<button type="button" class="btn btn-ghost" data-remove-friend="' + f.id + '">Remove friend</button>' +
          "</div>" +
        "</div>"
      );
    }).join("") || '<p class="muted">No friends yet. Meet someone in person with QR, or send a friend request from Encounters.</p>';
    return (
      '<div class="stack">' +
        '<div class="banner">Friends first. QR meet or an encounter friend request. ENC-004 / ENC-003.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/qr">QR meet in person</button>' +
        '<button type="button" class="btn btn-ghost btn-block hub-link" data-go="#/encounters">Encounters · ' + state.encounters.length + " nearby detections</button>" +
        '<button type="button" class="btn btn-ghost btn-block hub-link" data-go="#/requests">Incoming requests · ' + state.incoming.length + "</button>" +
        "<h4>Friends</h4>" +
        cards +
      "</div>"
    );
  }

  function viewQr() {
    var met = state.qrMet;
    var show = state.qrMode !== "scan";
    return (
      '<div class="stack">' +
        "<h3>Meet in person</h3>" +
        '<p class="lead">Show my QR, or scan theirs. Instantly friends. A new player scans an existing player\'s QR. No new-player invites or links. No typed names, photos, or location.</p>' +
        '<div class="chip-row">' +
          '<button type="button" class="chip" data-qr-mode="show" aria-pressed="' + show + '">Show my code</button>' +
          '<button type="button" class="chip" data-qr-mode="scan" aria-pressed="' + (!show) + '">Scan theirs</button>' +
        "</div>" +
        (show
          ? '<div class="qr-box">My QR code<br>payload TBD</div><p class="tiny">Your generated name: ' + (state.username || "LuckyPebble") + ". Player ID stays hidden.</p>"
          : (met
            ? '<div class="banner">Now friends with ' + met + ". ENC-004.</div><button type=\"button\" class=\"btn btn-block\" data-go=\"#/first-friend\">See first-friend eggs</button>"
            : '<div class="qr-box">Scan viewfinder<br>placeholder</div><button type="button" class="btn btn-block" id="qr-scan">Mock: scan CleverWillow</button>')) +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Back to friends</button>' +
      "</div>"
    );
  }

  function viewEncounters() {
    var cards = state.encounters.map(function (e) {
      return (
        '<div class="card">' +
          '<div class="row spread"><strong>' + e.username + '</strong><span class="tiny">' + e.hoursLeft + "h left</span></div>" +
          '<div class="tiny">Generated username only · same-room BLE · drops off after ~24h (Proposed)</div>' +
          '<div class="btn-row" style="margin-top:8px">' +
            '<button type="button" class="btn" data-request="' + e.id + '"' + (e.requested ? " disabled" : "") + ">" + (e.requested ? "Request sent" : "Send friend request") + "</button>" +
            '<button type="button" class="btn btn-ghost" data-block="' + e.id + '">Block</button>' +
          "</div>" +
        "</div>"
      );
    }).join("") || '<p class="muted">No detections right now. Entries drop off when they expire.</p>';
    return (
      '<div class="stack">' +
        '<div class="banner">BLE detections of people in the same room. Mock data; no Bluetooth, location, or raw BLE in this page. PRV-003 / PRV-008.</div>' +
        cards +
        '<p class="tiny">Only way forward besides QR: send friend request. One-tap block. No Gift, no creature showcase.</p>' +
      "</div>"
    );
  }

  function viewRequests() {
    var cards = state.incoming.map(function (r) {
      return (
        '<div class="card">' +
          '<div class="row spread"><strong>' + r.username + '</strong><span class="tiny">Wants to be friends</span></div>' +
          '<button type="button" class="btn btn-block" data-accept="' + r.id + '" style="margin-top:8px">Accept</button>' +
        "</div>"
      );
    }).join("") || '<p class="muted">No pending requests.</p>';
    return (
      '<div class="stack">' +
        '<p class="lead">Accept one request at a time, or accept all pending. This does not broadcast a confirm-all to nearby players.</p>' +
        cards +
        '<button type="button" class="btn btn-block" id="accept-all"' + (state.incoming.length ? "" : " disabled") + ">Accept all pending</button>" +
      "</div>"
    );
  }

  function viewFriend(id) {
    var f = findFriend(id || "f-remote");
    if (!f) return '<p class="muted">Friend not found.</p>';
    if (!f.sameRoom) {
      return (
        '<div class="stack">' +
          "<h3>" + f.username + "</h3>" +
          '<p class="lead">Remote friend. You see no creatures. Breed and trade stay locked until you are together now.</p>' +
          '<div class="banner">Remote friends see no creatures and cannot breed or trade. ENC-006.</div>' +
          '<button type="button" class="btn btn-block" data-go="#/gift/' + f.id + '">Gift</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-remove-friend="' + f.id + '">Remove friend</button>' +
        "</div>"
      );
    }
    var theirs = partnerCreaturesFor(f.username);
    var tiles = theirs.map(function (c) {
      return (
        '<div class="card">' + silhouette(c.genus) +
          "<strong>" + speciesName(c.species) + "</strong>" +
          '<div class="tiny">' + genusName(c.genus) + " · " + c.rarity + "</div></div>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        '<div class="row spread"><h3 style="margin:0">' + f.username + '</h3><span class="badge">Together now</span></div>' +
        '<p class="lead">Together now. You can see all of their creatures and breed or trade.</p>' +
        '<div class="grid-2">' + tiles + "</div>" +
        '<button type="button" class="btn btn-block" data-breed-friend="' + f.username + '">Breed</button>' +
        '<button type="button" class="btn btn-block" data-trade-friend="' + f.username + '">Trade</button>' +
        '<button type="button" class="btn btn-block" data-go="#/gift/' + f.id + '">Gift</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-remove-friend="' + f.id + '">Remove friend</button>' +
      "</div>"
    );
  }

  function canGift(username) {
    if (state.friends.some(function (f) { return f.username === username; })) return true;
    return CIRCLE_DEFS.some(function (c) {
      return state.circleJoined[c.id] && c.members.some(function (m) { return m.username === username; });
    });
  }

  function viewGift(id) {
    var f = findFriend(id);
    var username = f ? f.username : "";
    if (!f || !canGift(username)) {
      return (
        '<div class="stack">' +
          "<h3>Gift unavailable</h3>" +
          '<div class="banner warn">Gifting is friends or circle members only. Never strangers or encounter entries. ENC-007.</div>' +
          '<button type="button" class="btn btn-block" data-go="#/friends">Friends</button>' +
        "</div>"
      );
    }
    var picks = collectionCreatures().map(function (c) {
      return (
        '<button type="button" class="card choice' + (state.giftCreature === c.id ? " selected" : "") + '" data-gift-pick="' + c.id + '">' +
          "<strong>" + speciesName(c.species) + "</strong>" +
          '<div class="tiny">' + genusName(c.genus) + " · " + c.rarity + "</div>" +
        "</button>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        "<h3>Gift to " + username + "</h3>" +
        '<p class="lead">Friends or circle members only. Transfer rules TBD.</p>' +
        (state.giftDone
          ? '<div class="banner">Mock gift sent: ' + speciesName((findCreature(state.giftCreature) || {}).species) + ".</div>"
          : picks + '<button type="button" class="btn btn-block" id="gift-confirm">Send gift</button>') +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Back to friends</button>' +
      "</div>"
    );
  }

  function rollStarterEgg() {
    var s = SPECIES[Math.floor(Math.random() * SPECIES.length)];
    return { species: s.id, genus: s.genus, name: s.name };
  }

  function viewFirstFriend() {
    var eggs = state.firstFriendEggs;
    if (!eggs) {
      return (
        '<div class="stack">' +
          "<h3>First friends</h3>" +
          '<p class="lead">Scan an existing player\'s QR in person to become first friends. ONB-004.</p>' +
          '<button type="button" class="btn btn-block" data-go="#/qr">QR meet</button>' +
        "</div>"
      );
    }
    return (
      '<div class="stack">' +
        "<h3>First friends with " + eggs.friend + "</h3>" +
        '<p class="lead">Both players get an egg. Each egg is one random starter species, rolled separately from the starter gene pool. The two eggs are siblings. ONB-004.</p>' +
        '<div class="grid-2">' +
          '<div class="card">' + silhouette(eggs.you.genus, "egg") + "<strong>Your egg</strong><div class=\"tiny\">" + eggs.you.name + " · starter species</div></div>" +
          '<div class="card">' + silhouette(eggs.them.genus, "egg") + "<strong>Their egg</strong><div class=\"tiny\">" + eggs.them.name + " · " + eggs.friend + "</div></div>" +
        "</div>" +
        '<div class="banner">Siblings from the first friendship. Shown by species name only. Eggs incubate before hatching. BRD-007.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/incubate">Incubate your egg</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Friends</button>' +
      "</div>"
    );
  }

  function viewCircleInviteAccept() {
    var decided = state.circleInviteDecision;
    var friend = findFriend(state.inviteFriend);
    var circle = state.inviteCircle ? findCircle(state.inviteCircle) : null;
    if (!circle) {
      return '<div class="stack"><p class="lead">Pick a circle on the invite screen first.</p><button type="button" class="btn btn-block" data-go="#/friends">Friends</button></div>';
    }
    var invitee = friend ? friend.username : "your friend";
    var sender = state.username || "You";
    return (
      '<div class="stack">' +
        "<h3>Circle invite</h3>" +
        '<p class="lead">Mock of ' + invitee + "'s screen. " + sender + " invited them to " + circle.name + ". Join only in person. CIR-001.</p>" +
        '<div class="banner warn">TBD: auto-friend?</div>' +
        (decided === "accept" ? '<div class="banner">Accepted. ' + invitee + " joined " + circle.name + " in this mock. Friendship was not auto-decided.</div>" : "") +
        (decided === "decline" ? '<div class="banner">Declined. Friendship was not auto-decided.</div>' : "") +
        (!decided
          ? '<button type="button" class="btn btn-block" data-circle-invite="accept">Accept</button><button type="button" class="btn btn-ghost btn-block" data-circle-invite="decline">Decline</button>'
          : '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Friends</button>') +
      "</div>"
    );
  }

  function viewCircles() {
    var cards = CIRCLE_DEFS.filter(function (c) { return state.circleJoined[c.id]; }).map(function (c) {
      var mine = creaturesInCircle(c.id).length;
      return (
        '<button type="button" class="card choice hub-link" data-go="#/circle/' + c.id + '">' +
          "<strong>" + c.name + "</strong>" +
          '<div class="tiny">' + c.health.size + " members · your creatures in circle: " + mine + "</div>" +
        "</button>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        '<div class="banner">Circles are opt-in. Join only in person. Members breed and trade remotely. CIR-001 / CIR-002.</div>' +
        cards +
        '<p class="tiny">Circle names here are mock placeholders. Naming rules TBD; players never type a free-text name (PRV-006).</p>' +
      "</div>"
    );
  }

  function viewCircle(id) {
    var c = findCircle(id || "park");
    if (!state.circleJoined[c.id]) {
      return '<div class="stack"><p class="lead">You are not in this circle.</p><button type="button" class="btn btn-block" data-go="#/circles">My circles</button></div>';
    }
    var h = c.health;
    var mine = creaturesInCircle(c.id);
    return (
      '<div class="stack">' +
        "<h3>" + c.name + "</h3>" +
        '<p class="lead">Health uses counts, never averages. Sweet-spot size TBD.</p>' +
        '<div class="card">' +
          '<div class="metric"><span>Gene diversity</span><strong>' + h.diversity + " trait values</strong></div>" +
          '<div class="metric"><span>Rarity pool</span><strong>C ' + h.rarity.Common + " · U " + h.rarity.Uncommon + " · R " + h.rarity.Rare + " · L " + h.rarity.Legendary + "</strong></div>" +
          '<div class="metric"><span>7-day activity</span><strong>' + h.breeds + " breeds · " + h.trades + " trades</strong></div>" +
          '<div class="metric"><span>Size vs sweet spot</span><strong>' + h.size + " members · sweet spot " + h.sweet + "</strong></div>" +
        "</div>" +
        '<p class="tiny">Your creatures in this circle: ' + mine.length + ". Keep at least one to stay. CIR-005.</p>" +
        '<button type="button" class="btn btn-block" data-go="#/circle-members/' + c.id + '">Members</button>' +
        '<button type="button" class="btn btn-block" data-go="#/circle-pool/' + c.id + '">Creature pool · breed / trade</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/circle-move/' + c.id + '">Move creature in / out</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/circle-leave/' + c.id + '">Leave circle</button>' +
      "</div>"
    );
  }

  function viewCircleMembers(id) {
    var c = findCircle(id || "park");
    var rows = c.members.map(function (m) {
      var confirming = state.voteConfirm === m.username;
      var vote = "";
      if (m.username !== "You") {
        vote = confirming
          ? '<div class="banner warn" style="margin-top:8px">Confirm vote-out for ' + m.username + "? Discouraged. Proposed majority of active members. CIR-008.</div>" +
            '<button type="button" class="vote-link" data-vote-confirm="' + m.username + '">Confirm vote-out</button> · ' +
            '<button type="button" class="vote-link" data-vote-cancel="1">Cancel</button>'
          : '<button type="button" class="vote-link" data-vote="' + m.username + '">Vote-out</button>';
      }
      return (
        '<div class="card">' +
          '<div class="row">' +
            '<div style="width:56px">' + silhouette(m.genus, "compact") + "</div>" +
            "<div><strong>" + m.username + "</strong>" +
            '<div class="tiny">Showcase · ' + speciesName(m.species) + "</div>" +
            vote +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        "<h3>" + c.name + " members</h3>" +
        '<p class="lead">Username and one showcase creature. No ranking. Vote-out is discouraged and lives only here.</p>' +
        (state.voteStarted ? '<div class="banner">Mock vote started against ' + state.voteTarget + ". This mock does not remove anyone.</div>" : "") +
        rows +
      "</div>"
    );
  }

  function viewCirclePool(id) {
    var c = findCircle(id || "park");
    var mine = creaturesInCircle(c.id).map(function (cr) {
      return '<div class="card">' + silhouette(cr.genus) + "<strong>" + speciesName(cr.species) + '</strong><div class="tiny">You · ' + cr.rarity + "</div></div>";
    }).join("");
    var others = PARTNER_CREATURES.filter(function (cr) {
      return c.members.some(function (m) { return m.username === cr.owner; });
    }).map(function (cr) {
      return '<div class="card">' + silhouette(cr.genus) + "<strong>" + speciesName(cr.species) + '</strong><div class="tiny">' + cr.owner + " · " + cr.rarity + "</div></div>";
    }).join("");
    return (
      '<div class="stack">' +
        "<h3>" + c.name + " pool</h3>" +
        '<p class="lead">Members trade and breed remotely. Creatures shown by species name only.</p>' +
        "<h4>Your creatures in this circle</h4>" +
        '<div class="grid-2">' + (mine || '<p class="muted">None</p>') + "</div>" +
        "<h4>Other members</h4>" +
        '<div class="grid-2">' + others + "</div>" +
        '<button type="button" class="btn btn-block" data-breed-circle="' + c.id + '">Breed</button>' +
        '<button type="button" class="btn btn-block" data-trade-circle="' + c.id + '">Trade</button>' +
      "</div>"
    );
  }

  function viewCircleMove(id) {
    var c = findCircle(id || "park");
    var options = collectionCreatures().map(function (cr) {
      var here = cr.circle === c.id;
      return (
        '<button type="button" class="card choice' + (state.moveCreature === cr.id ? " selected" : "") + '" data-move-pick="' + cr.id + '">' +
          "<strong>" + speciesName(cr.species) + "</strong>" +
          '<div class="tiny">Now in ' + (cr.circle ? findCircle(cr.circle).name : "no circle") + (here ? " · this circle" : "") + "</div>" +
        "</button>"
      );
    }).join("");
    var dest = CIRCLE_DEFS.filter(function (x) { return state.circleJoined[x.id]; }).map(function (x) {
      return '<button type="button" class="chip" data-move-to="' + x.id + '" aria-pressed="' + (state.moveTo === x.id) + '">' + x.name + "</button>";
    }).join("");
    var picked = findCreature(state.moveCreature);
    var lastWarn = picked && picked.circle && creaturesInCircle(picked.circle).length === 1 && state.moveTo !== picked.circle;
    return (
      '<div class="stack">' +
        "<h3>Move a creature</h3>" +
        '<p class="lead">Each creature lives in one circle and can move. You must keep at least one creature in a circle to stay.</p>' +
        options +
        "<h4>Move to</h4>" +
        '<div class="chip-row">' + dest + "</div>" +
        (lastWarn ? '<div class="banner warn">This is your last creature in ' + findCircle(picked.circle).name + ". Moving it out means you leave that circle.</div>" : "") +
        '<button type="button" class="btn btn-block" id="move-confirm">Move creature</button>' +
      "</div>"
    );
  }

  function viewCircleInvite(id) {
    var friend = findFriend(id || state.inviteFriend || "f-remote");
    if (!friend) {
      return '<div class="stack"><p class="lead">Invite-to-circle starts from a friend row.</p><button type="button" class="btn btn-block" data-go="#/friends">Friends</button></div>';
    }
    state.inviteFriend = friend.id;
    var circles = CIRCLE_DEFS.filter(function (c) { return state.circleJoined[c.id]; }).map(function (c) {
      return '<button type="button" class="chip" data-invite-circle="' + c.id + '" aria-pressed="' + (state.inviteCircle === c.id) + '">' + c.name + "</button>";
    }).join("");
    var circle = state.inviteCircle ? findCircle(state.inviteCircle) : null;
    return (
      '<div class="stack">' +
        "<h3>Invite " + friend.username + " to a circle</h3>" +
        '<p class="lead">Invite-to-circle starts from the friends list. Join only in person. CIR-001.</p>' +
        "<h4>Circle</h4>" +
        '<div class="chip-row">' + circles + "</div>" +
        (circle
          ? '<div class="qr-box">In-person invite<br>for ' + friend.username + "<br>method TBD</div>"
          : '<p class="tiny">Pick a circle first.</p>') +
        '<div class="banner warn">TBD: auto-friend?</div>' +
        (state.circleInviteSent && circle
          ? '<div class="banner">Invite shown to ' + friend.username + " for " + circle.name + ". They accept or decline on their device.</div>"
          : '<button type="button" class="btn btn-block" id="invite-mock"' + (circle ? "" : " disabled") + ">Show invite in person</button>") +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/circle-invite-accept"' + (state.circleInviteSent && circle ? "" : " disabled") + ">Open accept / decline mock</button>" +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Back to friends</button>' +
      "</div>"
    );
  }

  function viewCircleLeave(id) {
    var c = findCircle(id || "ember");
    if (!state.circleJoined[c.id]) {
      return '<div class="stack"><p class="lead">You are not in this circle.</p><button type="button" class="btn btn-block" data-go="#/circles">My circles</button></div>';
    }
    var mine = creaturesInCircle(c.id);
    var last = mine.length <= 1;
    return (
      '<div class="stack">' +
        "<h3>Leave " + c.name + "?</h3>" +
        '<p class="lead">You have ' + mine.length + " creature" + (mine.length === 1 ? "" : "s") + " in this circle.</p>" +
        (last
          ? '<div class="banner warn">Leaving removes your last creature from this circle. You must keep at least one creature in a circle to stay. CIR-005.</div>'
          : '<div class="banner">Your other creatures can stay in this circle only if you remain a member. TBD whether leftover creatures must move first.</div>') +
        '<button type="button" class="btn btn-block" data-leave="' + c.id + '">Leave circle</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/circle/' + c.id + '">Stay</button>' +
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
    var partnerName = state.tradePartner || "BravePebble";
    var pool = state.breedMode === "circle"
      ? PARTNER_CREATURES.filter(function (c) {
          var circle = findCircle(state.breedCircle || "park");
          return circle.members.some(function (m) { return m.username === c.owner; });
        })
      : partnerCreaturesFor(partnerName);
    if (!pool.length) pool = PARTNER_CREATURES;
    var ownCards = own.slice(0, 4).map(function (c) {
      var blocked = c.cooldown ? "On cooldown (grows each breed; duration TBD)" :
        (c.relativeOf.indexOf(partnerId) !== -1 ? "Relative within two generations" : "");
      if (c.relativeOf.indexOf("c1") !== -1 && c.id !== "c1") {
        blocked = blocked || "Relative within two generations of starter Mossling";
      }
      return pickCard(c, ownId === c.id, "own", blocked, !!blocked);
    }).join("");
    var partnerCards = pool.map(function (c) {
      var otherGenus = ownC && c.genus !== ownC.genus;
      var relative = ownC && (ownC.relativeOf.indexOf(c.id) !== -1 || (c.relativeOf && c.relativeOf.indexOf(ownC.id) !== -1));
      var blocked = otherGenus ? "Other genus · disabled (BRD-001)" : (relative ? "Relative within two generations" : "");
      return pickCard(c, partnerId === c.id, "partner", blocked, otherGenus || relative);
    }).join("");
    var relativeBlock = ownC && partnerC && (ownC.relativeOf.indexOf(partnerC.id) !== -1 || partnerC.relativeOf.indexOf(ownC.id) !== -1);
    var can = ownC && partnerC && ownC.genus === partnerC.genus && !ownC.cooldown && !relativeBlock;
    var gate = state.breedMode === "circle"
      ? "Shared circle · remote breed allowed. CIR-002 / BRD-006."
      : "Same-room friend " + partnerName + " · remote friends cannot breed. ENC-006 / BRD-006.";
    return (
      '<div class="stack">' +
        '<div class="banner">' + gate + " Mock deep links do not enforce same-room or circle access.</div>" +
        "<h4>Your creature</h4>" + ownCards +
        "<h4>Partner creature · same genus only</h4>" + partnerCards +
        '<div class="banner warn">Shown blocks: cooldown on Mossling; relatives within two generations; other genus disabled. Fertility drop BRD-003 TBD. Daily pair cap BRD-005 TBD. Lifetime limit question still open in SPEC. Both players get an egg. BRD-008.</div>' +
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
        '<div class="card"><strong>' + (state.tradePartner || "BravePebble") + '</strong><div class="tiny">Waiting for approve</div></div>' +
        '<p class="tiny">Two-player approve uses a live connection in the real app (TEC-004). This mock skips the wait.</p>' +
        '<p class="tiny">Both players get an egg. BRD-008.</p>' +
        '<button type="button" class="btn btn-block" data-go="#/breed-result">Mock: partner approved</button>' +
      "</div>"
    );
  }

  function viewBreedResult() {
    var g = (findCreature(state.breedOwn) || {}).genus || "mossback";
    return (
      '<div class="stack">' +
        "<h3>Breed succeeded</h3>" +
        '<p class="lead">Both players get an egg. Each egg must incubate before hatching.</p>' +
        '<div class="grid-2">' +
          '<div class="card">' + silhouette(g, "egg") + "<strong>Your egg</strong></div>" +
          '<div class="card">' + silhouette(g, "egg") + "<strong>Their egg</strong><div class=\"tiny\">" + (state.tradePartner || "BravePebble") + "</div></div>" +
        "</div>" +
        '<div class="banner">BRD-008: both players get an egg. Hybrid first-breeder credit ONB-005 TBD.</div>' +
        '<button type="button" class="btn btn-block" data-go="#/incubate">Incubate egg</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/collection">Collection</button>' +
      "</div>"
    );
  }

  function viewTrade(phase) {
    var give = findCreature(state.tradeGive || "c5");
    var get = findCreature(state.tradeGet || "pc2");
    var partner = state.tradePartner || "BravePebble";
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
        '<p class="lead">Creature-for-creature only. TRD-002. Trade with a same-room friend or a shared-circle member. TRD-003. Partner: ' + partner + ".</p>" +
        '<div class="grid-2">' +
          '<div class="card' + (locked ? " selected" : "") + '"><div class="tiny">Your offer</div>' + silhouette(give.genus) + "<strong>" + speciesName(give.species) + "</strong></div>" +
          '<div class="card' + (locked ? " selected" : "") + '"><div class="tiny">Their offer</div>' + silhouette(get.genus) + "<strong>" + speciesName(get.species) + "</strong><div class=\"tiny\">" + partner + "</div></div>" +
        "</div>" +
        (phase === "offer"
          ? '<button type="button" class="btn btn-block" data-go="#/trade-lock">Lock offers</button>'
          : "") +
        (phase === "lock"
          ? '<div class="banner">Both sides locked. Offers cannot change. TRD-001.</div><button type="button" class="btn btn-block" data-go="#/trade-confirm">Continue to confirm</button>'
          : "") +
        (phase === "confirm"
          ? '<div class="card"><strong>You</strong><div class="tiny">Confirmed</div></div><div class="card"><strong>' + partner + '</strong><div class="tiny">Waiting to confirm</div></div><button type="button" class="btn btn-block" data-go="#/trade-success">Mock: both confirmed</button>'
          : "") +
        '<button type="button" class="btn btn-ghost btn-block" data-go="#/friends">Cancel</button>' +
      "</div>"
    );
  }

  function viewBonuses() {
    var badges = [
      { title: "First friend", task: "Make your first friend", state: "completed", progress: "1/1", detail: "Egg earned · claimed · first-friend egg" },
      { title: "First circle joined", task: "Join your first circle", state: "progress", progress: "0/1", detail: "Awards a new egg" },
      { title: "First trade", task: "Complete your first trade", state: "progress", progress: "0/1", detail: "Awards a new egg" },
      { title: "First gift", task: "Send your first gift", state: "locked", progress: "0/1", detail: "Awards a new egg" },
      { title: "First breed with a new partner", task: "Breed with a new partner", state: "progress", progress: "0/1", detail: "Awards a new egg" }
    ];
    var cards = badges.map(function (b) {
      var done = b.state === "completed";
      var locked = b.state === "locked";
      var pct = done ? "100%" : "0%";
      var label = done ? "Completed" : (locked ? "Locked" : "In progress");
      return (
        '<div class="card merit' + (done ? " done" : "") + (locked ? " locked" : "") + (b.title.length > 22 ? " merit-wide" : "") + '">' +
          '<div class="merit-mark">' + silhouette("mossback", "egg-compact") + "</div>" +
          "<strong>" + b.title + "</strong>" +
          '<div class="tiny">Do: ' + b.task + "</div>" +
          '<div class="row spread merit-meta"><span class="badge">' + label + '</span><span class="tiny">' + b.progress + "</span></div>" +
          '<div class="progress-bar" aria-hidden="true"><span style="width:' + pct + '"></span></div>' +
          '<div class="tiny">' + b.detail + "</div>" +
        "</div>"
      );
    }).join("");
    return (
      '<div class="stack">' +
        "<h3>Pending Bonuses</h3>" +
        '<p class="lead">Merit badges. Each task awards a new egg. Placeholder list, not final. ONB-006.</p>' +
        '<div class="badge-grid">' + cards + "</div>" +
      "</div>"
    );
  }

  function viewMore() {
    return (
      '<div class="stack">' +
        "<h3>More</h3>" +
        '<div class="banner">No free-text chat. Preset emotes only, if any. PRV-007.</div>' +
        '<button type="button" class="btn btn-ghost btn-block hub-link" data-go="#/bonuses">Pending Bonuses</button>' +
        '<p class="tiny">Signed in as ' + (state.username || "unnamed") + ". Player ID is hidden in this mock.</p>" +
      "</div>"
    );
  }

  function addFriend(username, sameRoom) {
    var exists = state.friends.some(function (f) { return f.username === username; });
    if (!exists) state.friends.push({ id: "f-" + username, username: username, sameRoom: !!sameRoom });
  }

  function bindApp() {
    var root = document.getElementById("app");
    root.onclick = function (ev) {
      var t = ev.target.closest("[data-go],[data-pick-genus],[data-pick-name],[data-filter],[data-fav],[data-breed-own],[data-breed-partner],[data-request],[data-block],[data-accept],[data-remove-friend],[data-breed-friend],[data-trade-friend],[data-breed-circle],[data-trade-circle],[data-move-pick],[data-move-to],[data-leave],[data-vote],[data-vote-confirm],[data-vote-cancel],[data-qr-mode],[data-gift-pick],[data-invite-circle],[data-circle-invite],#reroll-btn,#finish-hatch,#qr-scan,#accept-all,#move-confirm,#invite-mock,#gift-confirm");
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
      if (t.id === "qr-scan") {
        var already = state.friends.some(function (f) { return f.username === "CleverWillow"; });
        state.qrMet = "CleverWillow";
        addFriend("CleverWillow", true);
        if (!already && !state.firstFriendEggs) {
          state.firstFriendEggs = {
            friend: "CleverWillow",
            you: rollStarterEgg(),
            them: rollStarterEgg()
          };
          go("#/first-friend");
        } else {
          render();
        }
        return;
      }
      if (t.id === "accept-all") {
        state.incoming.forEach(function (r) { addFriend(r.username); });
        state.incoming = [];
        render();
        return;
      }
      if (t.id === "move-confirm") {
        var picked = findCreature(state.moveCreature);
        if (picked && state.moveTo) {
          var from = state.creatureCircle[picked.id];
          state.creatureCircle[picked.id] = state.moveTo;
          if (from && creaturesInCircle(from).length === 0) state.circleJoined[from] = false;
        }
        go("#/circle/" + (state.moveTo || "park"));
        return;
      }
      if (t.id === "invite-mock") {
        state.inviteJoined = true;
        state.circleInviteSent = true;
        render();
        return;
      }
      if (t.id === "gift-confirm") {
        state.giftDone = true;
        render();
        return;
      }
      if (t.hasAttribute("data-go")) {
        var dest = t.getAttribute("data-go");
        if (dest === "#/starter-1") state.launched = true;
        if (dest.indexOf("#/gift/") === 0) state.giftDone = false;
        if (dest.indexOf("#/circle-invite/") === 0) {
          state.circleInviteSent = false;
          state.circleInviteDecision = null;
          state.inviteCircle = null;
          state.inviteFriend = dest.split("/")[2] || state.inviteFriend;
        }
        go(dest);
        return;
      }
      if (t.hasAttribute("data-qr-mode")) {
        state.qrMode = t.getAttribute("data-qr-mode");
        render();
        return;
      }
      if (t.hasAttribute("data-gift-pick")) {
        state.giftCreature = t.getAttribute("data-gift-pick");
        render();
        return;
      }
      if (t.hasAttribute("data-invite-circle")) {
        state.inviteCircle = t.getAttribute("data-invite-circle");
        state.circleInviteSent = false;
        render();
        return;
      }
      if (t.hasAttribute("data-circle-invite")) {
        state.circleInviteDecision = t.getAttribute("data-circle-invite");
        render();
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
        return;
      }
      if (t.hasAttribute("data-request")) {
        var rid = t.getAttribute("data-request");
        state.encounters.forEach(function (e) { if (e.id === rid) e.requested = true; });
        render();
        return;
      }
      if (t.hasAttribute("data-block")) {
        var bid = t.getAttribute("data-block");
        state.encounters = state.encounters.filter(function (e) {
          if (e.id === bid) { state.blocked.push(e.username); return false; }
          return true;
        });
        render();
        return;
      }
      if (t.hasAttribute("data-accept")) {
        var aid = t.getAttribute("data-accept");
        state.incoming = state.incoming.filter(function (r) {
          if (r.id === aid) { addFriend(r.username); return false; }
          return true;
        });
        render();
        return;
      }
      if (t.hasAttribute("data-remove-friend")) {
        var fid = t.getAttribute("data-remove-friend");
        state.friends = state.friends.filter(function (f) { return f.id !== fid; });
        if (route().name === "friends") render();
        else go("#/friends");
        return;
      }
      if (t.hasAttribute("data-breed-friend")) {
        state.breedMode = "friend";
        state.tradePartner = t.getAttribute("data-breed-friend");
        state.breedPartner = (partnerCreaturesFor(state.tradePartner)[0] || {}).id || "pc1";
        go("#/breed");
        return;
      }
      if (t.hasAttribute("data-trade-friend")) {
        state.tradePartner = t.getAttribute("data-trade-friend");
        state.tradeGet = (partnerCreaturesFor(state.tradePartner)[0] || {}).id || "pc2";
        go("#/trade");
        return;
      }
      if (t.hasAttribute("data-breed-circle")) {
        state.breedMode = "circle";
        state.breedCircle = t.getAttribute("data-breed-circle");
        var circle = findCircle(state.breedCircle);
        var other = circle.members.filter(function (m) { return m.username !== "You"; })[0];
        state.tradePartner = other ? other.username : "BravePebble";
        state.breedPartner = (partnerCreaturesFor(state.tradePartner)[0] || PARTNER_CREATURES[0]).id;
        go("#/breed");
        return;
      }
      if (t.hasAttribute("data-trade-circle")) {
        var cid = t.getAttribute("data-trade-circle");
        var circ = findCircle(cid);
        var mate = circ.members.filter(function (m) { return m.username !== "You"; })[0];
        state.tradePartner = mate ? mate.username : "BravePebble";
        state.tradeGet = (partnerCreaturesFor(state.tradePartner)[0] || PARTNER_CREATURES[1]).id;
        go("#/trade");
        return;
      }
      if (t.hasAttribute("data-move-pick")) {
        state.moveCreature = t.getAttribute("data-move-pick");
        render();
        return;
      }
      if (t.hasAttribute("data-move-to")) {
        state.moveTo = t.getAttribute("data-move-to");
        render();
        return;
      }
      if (t.hasAttribute("data-leave")) {
        var lid = t.getAttribute("data-leave");
        state.circleJoined[lid] = false;
        Object.keys(state.creatureCircle).forEach(function (cid) {
          if (state.creatureCircle[cid] === lid) state.creatureCircle[cid] = null;
        });
        go("#/circles");
        return;
      }
      if (t.hasAttribute("data-vote")) {
        state.voteConfirm = t.getAttribute("data-vote");
        render();
        return;
      }
      if (t.hasAttribute("data-vote-cancel")) {
        state.voteConfirm = null;
        render();
        return;
      }
      if (t.hasAttribute("data-vote-confirm")) {
        state.voteTarget = t.getAttribute("data-vote-confirm");
        state.voteStarted = true;
        state.voteConfirm = null;
        render();
      }
    };
  }

  function markNav(r) {
    var links = document.querySelectorAll("#screen-list a");
    Array.prototype.forEach.call(links, function (a) {
      var href = a.getAttribute("href");
      if (href === "#/" + r.name || href === "#/" + r.name + "/" + r.id) {
        a.setAttribute("aria-current", "page");
      } else if (r.name === "creature" && href === "#/creature/c3") {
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
