// Weeks of residents and pretend people on the real server, then a pass or fail for fair, polite and reliable (RES-010, RES-017, RES-018).
// DAYS=14 EACH=2 node residents/trial/trial.js    needs the trial server (server.rb) on TRIAL_URL and an empty database.
const fs = require('fs'), { persona, awake } = require('../persona.js'), { Resident } = require('../resident.js'), { Person, TYPES, plain } = require('./people.js'), G = require('../../prototype/genetics.js');
const URL_ = process.env.TRIAL_URL || 'http://127.0.0.1:3998', DAYS = +(process.env.DAYS || 14), EACH = +(process.env.EACH || 2), AT_ONCE = +(process.env.AT_ONCE || 6), SEED = +(process.env.SEED || 1), QUIET = !!process.env.CALM;
const MIN = 60e3, H = 60 * MIN, DAY = 24 * H, T0 = Math.ceil(Date.now() / DAY) * DAY + 14 * H, END = T0 + DAYS * DAY; let T = T0; const now = () => T, random = G.rng(SEED);
let KEY = 'first'.repeat(8), sentKey = KEY, down = false;
const log = { people: new Map(), refused: {}, blocks: [], drops: [], meadows: [], waved: [], asked: [], replies: [], contacts: [], did: {}, refusedR: {}, trouble: {}, turns: new Map(), offers: [], answers: [], picks: [], decks: [], eggs: [], calls: 0 }, born = new Map();
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };

async function http(headers, method, path, body) {
  log.calls++; const r = await fetch(`${URL_}/v1/${path}`, { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30e3) });
  if (r.ok) return r.status === 204 ? null : r.json().catch(() => null); const code = (await r.json().catch(() => ({}))).error || String(r.status), e = new Error(code); e.status = r.status; if ([404, 409, 422].includes(r.status)) e.refused = code; throw e;
}
const person = (key, ...a) => http({ Authorization: `Bearer ${key}` }, ...a);
// Everything a resident does goes past here, so each time one reaches out to a person is on record.
const resident = n => async (method, path, body) => {
  const r = await http({ Authorization: `Bearer ${KEY}`, Resident: String(n) }, method, path, body); let m;
  if (path === 'me' && method === 'GET') born.set(r.me.id, n);
  if ((m = path.match(/^players\/(.+)\/wave$/))) log.contacts.push({ t: T, n, to: m[1], kind: r.met ? 'waved back' : 'wave' });
  if (path === 'requests' && method === 'POST') { log.contacts.push({ t: T, n, to: r.to.id, kind: r.kind }); if (r.kind === 'trade') log.offers.push({ n, to: r.to.id, give: plain(r.offered), want: plain(r.wanted) }); }
  if ((m = path.match(/^creatures\/(.+)\/picks$/))) log.eggs.push({ t: T, from: m[1], to: body.card_id, yes: body.yes, egg: !!r.egg });
  if ((m = path.match(/^requests\/(.+)\/(accept|decline)$/))) log.answers.push({ t: T, n, id: m[1], yes: m[2] === 'accept' });
  return r;
};

const actors = [], residents = new Map(), wake = n => new Resident(persona(n), resident(n), { now, real: now, random, count: k => bump(k.startsWith('refused') ? log.refusedR : log.did, k) });
const seat = (n, at) => { const a = { at, n, r: wake(n) }; residents.set(n, a); actors.push(a); };
let growAt = T0; const trouble = what => bump(log.trouble, (down && /down/.test(what) || keyAt && /unknown_player/.test(what) ? 'planned, ' : '') + what);
async function grow() { try { const { wanted, numbers } = await http({ Authorization: `Bearer ${KEY}` }, 'GET', 'residents'); if (numbers.length < wanted) seat((await http({ Authorization: `Bearer ${KEY}` }, 'POST', 'residents')).number, T + MIN); } catch (e) { trouble('grow: ' + e.message); } growAt = T + 90e3; }
const clock = q => fetch(`${URL_}/trial?${new URLSearchParams(q)}`);

// Things that go wrong, on purpose.
const EVENTS = QUIET ? [] : [
  [.35, 'the residents program restarts and forgets everything', () => { for (const [n, a] of residents) { a.r = wake(n); a.at = T + random() * 5 * MIN; } back_.push(T); }],
  [.5, 'the server is unreachable for two hours', async () => { down = T; dark.push([T, T + 2 * H]); await clock({ down: 1 }); }],
  [.7, 'the key is replaced, and residents restart ten minutes later', async () => { sentKey = 'other'.repeat(8); await clock({ key: sentKey }); keyAt = T + 10 * MIN; }],
  [.85, 'the residents program is off for a whole day', () => { off = T + DAY; dark.push([T, off]); }]];
let keyAt = null, off = 0; const dark = [], awayFor = (a, b) => dark.reduce((s, [x, y]) => s + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0); const happened = [], outages = [], back_ = [];

async function main() {
  await clock({ now: T, key: KEY, down: 0 }); let i = 0; for (const type in TYPES) for (let k = 0; k < EACH; k++) actors.push({ at: T0 + (i++ * 7 + 20) * MIN, r: new Person(type, k, person, { now, random, log }) });
  const began = Date.now(); let told = 0; const todo = [...EVENTS], heard = new Set();
  while (T < END) {
    if (Math.floor((T - T0) / DAY) > told) { told = Math.floor((T - T0) / DAY); console.error(`day ${told}: ${residents.size} residents, ${log.calls} calls, ${Math.round((Date.now() - began) / 1000)}s`); }
    if (todo.length && T - T0 > todo[0][0] * DAYS * DAY) { const [, what, f] = todo.shift(); happened.push(`day ${((T - T0) / DAY).toFixed(1)}: ${what}`); outages.push(T); await f(); }
    if (down && T > down + 2 * H) { down = false; back_.push(T); await clock({ down: 0 }); } if (keyAt && T > keyAt) { KEY = sentKey; keyAt = null; back_.push(T); for (const [n, a] of residents) { a.r = wake(n); a.at = T + random() * 5 * MIN; } } if (off && T > off) { off = 0; back_.push(T); for (const [n, a] of residents) { a.r = wake(n); a.at = T + random() * 5 * MIN; } }
    if (T >= growAt && !off) await grow();
    const due = actors.filter(a => a.at <= T && !(off && a.n)); let next = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < due.length) { const a = due[next++]; try { a.at = await a.r.turn(); if (a.n) { const l = log.turns.get(a.n) || { last: T, gap: 0 }; const lost = awayFor(l.last, T); l.gap = Math.max(l.gap, T - l.last - lost); l.last = T; log.turns.set(a.n, l); } } catch (e) { trouble((a.n ? 'resident: ' : 'person: ') + e.message); a.at = T + (a.n ? 2 + random() * 6 : 30) * MIN; if (!e.status && !/fetch|abort/i.test(e.message)) console.error(e); } } }));
    if (!down && !keyAt && !off) try { const { waves, asks, picks } = await http({ Authorization: `Bearer ${KEY}` }, 'GET', 'residents/waiting'), who = new Set(); for (const [n, k] of [...waves, ...asks, ...picks]) if (!heard.has(k) && residents.has(n)) { heard.add(k); who.add(n); } for (const n of who) await residents.get(n).r.reply(); } catch (e) { trouble('resident: ' + e.message); }   // as run.js listens, a minute at a time (RES-019)
    T += MIN; await clock({ now: T });
  }
  console.error(`played ${DAYS} days in ${Math.round((Date.now() - began) / 1000)}s`); await verdict();
}

const share = (l, f) => l.length ? l.filter(f).length / l.length : null, mid = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; }, pct = v => v === null ? 'none' : `${Math.round(v * 100)}%`, hrs = ms => ms === null ? 'none' : ms < 2 * H ? `${Math.round(ms / MIN)} min` : `${(ms / H).toFixed(1)} h`;
const quiet_ = t => outages.some(o => t > o - 3 * H && t < o + 26 * H);
async function verdict() {
  const db = (await import('node:child_process')).execFileSync, sql = q => db('psql', ['-h', process.env.PGHOST, '-p', process.env.PGPORT, '-U', process.env.PGUSER, '-d', process.env.TRIAL_DB || 'breedable_trial', '-AtF', '|', '-c', q], { encoding: 'utf8' }).trim().split('\n').filter(Boolean).map(l => l.split('|'));
  const out = { fair: [], polite: [], reliable: [] }, check = (group, what, value, ok) => out[group].push({ what, value: String(value), ok }), people = [...log.people.values()], byId = log.people, toPeople = log.contacts.filter(c => byId.has(c.to)), reach = toPeople.filter(c => c.kind !== 'waved back'), asks = reach.filter(c => c.kind !== 'wave');
  const perDay = (l, key) => { const m = new Map(); for (const c of l) { const k = key(c) + '|' + Math.floor((c.t - T0) / DAY); m.set(k, (m.get(k) || 0) + 1); } return [...m.values()]; }, gaps = l => { const last = new Map(); let g = Infinity; for (const c of l) { const k = c.n + c.to; if (last.has(k)) g = Math.min(g, c.t - last.get(k)); last.set(k, c.t); } return g; }, playedDays = people.reduce((s, p) => s + Math.max(0, (END - p.joined) / DAY), 0);

  // Polite
  const day = perDay(asks, c => c.to), wavesDay = perDay(reach.filter(c => c.kind === 'wave'), c => c.to);
  check('polite', 'Swaps a person is asked for in a day, on average', (asks.length / playedDays).toFixed(2), asks.length / playedDays <= 1.5); check('polite', 'The most in one day for anyone', Math.max(0, ...day), Math.max(0, ...day) <= 2);
  check('polite', 'Waves a person gets in a day, on average', (reach.filter(c => c.kind === 'wave').length / playedDays).toFixed(2), reach.filter(c => c.kind === 'wave').length / playedDays <= 4); check('polite', 'The most waves in one day for anyone', Math.max(0, ...wavesDay), Math.max(0, ...wavesDay) <= 10);
  const all = log.contacts.filter(c => !['wave', 'waved back'].includes(c.kind)), ownDay = new Map(); for (const c of all) { const p = persona(c.n), k = c.n + '|' + Math.floor((c.t + p.zone * H) / DAY); ownDay.set(k, (ownDay.get(k) || 0) + 1); }
  check('polite', 'The most one resident asks of anyone in its day', Math.max(0, ...ownDay.values()), Math.max(0, ...ownDay.values()) <= 1); check('polite', 'Shortest time before the same resident asks the same person again', gaps(asks) === Infinity ? 'never again' : hrs(gaps(asks)), gaps(asks) >= 5.9 * DAY); check('polite', 'Shortest time before the same resident waves at the same stranger again', gaps(reach.filter(c => c.kind === 'wave')) === Infinity ? 'never again' : hrs(gaps(reach.filter(c => c.kind === 'wave'))), gaps(reach.filter(c => c.kind === 'wave')) >= 3.9 * DAY);
  const after = (list, kinds) => list.reduce((s, b) => s + toPeople.filter(c => c.to === b.h && born.get(b.r) === c.n && c.t > b.t && (!kinds || kinds.includes(c.kind))).length, 0);
  check('polite', `Contact after a block (${log.blocks.length} blocks)`, after(log.blocks), after(log.blocks) === 0); check('polite', `Contact after a person ends a friendship (${log.drops.length} ended)`, after(log.drops, ['wave', 'trade']), after(log.drops, ['wave', 'trade']) === 0);
  const shy = people.filter(p => p.type === 'shy').map(p => p.id), shyDays = people.filter(p => p.type === 'shy').reduce((s, p) => s + (END - p.joined) / DAY, 0); const shyN = reach.filter(c => shy.includes(c.to)); check('polite', 'What someone who never answers gets in a day', (shyN.length / shyDays).toFixed(2), shyN.length / shyDays <= 2.5);
  const asleep = reach.filter(c => !awake(persona(c.n), c.t)).length; check('polite', 'Times a resident reached out first while it should be asleep', asleep, asleep === 0);

  // Fair
  const offers = log.offers.filter(o => byId.has(o.to)), ratio = offers.map(o => o.give / o.want); check('fair', `Swaps residents offer people: worth given for what they ask (${offers.length})`, ratio.length ? `middle ${pct(mid(ratio))}, lowest ${pct(Math.min(...ratio))}` : 'none', !ratio.length && DAYS < 3 || (mid(ratio) >= .85 && Math.min(...ratio) >= .8));
  const byAsk = new Map(log.answers.map(a => [a.id, a])), yes = k => share(log.asked.filter(a => a.kind === k && byAsk.has(a.id) && (k !== 'low' || a.want > a.give * 1.3)), a => byAsk.get(a.id).yes); check('fair', 'Yes to a fair swap from a friend', pct(yes('fair')), yes('fair') === null && DAYS < 3 || yes('fair') >= .5); check('fair', `Yes to a greedy swap, asking for something worth at least a third more (${log.asked.filter(a => a.kind === 'low' && byAsk.has(a.id) && a.want > a.give * 1.3).length})`, pct(yes('low')), yes('low') === null ? DAYS < 3 : yes('low') <= .45);
  // Matching: what became of each pick a person made for a resident's creature.
  const theirs = log.picks.filter(q => born.has(q.r) && !quiet_(q.t) && q.t < END - DAY && !q.back && q.rested), backOf = q => log.eggs.find(e => e.from === q.to && e.to === q.from && e.t >= q.t && e.t <= q.t + DAY), backs = theirs.map(backOf), said = theirs.map((q, i) => backs[i] && backs[i].t - q.t).filter(v => v !== undefined), taken = q => [...log.eggs, ...log.picks].some(e => e.egg && [e.from, e.to].some(c => c === q.from || c === q.to) && e.t >= q.t && e.t <= q.t + DAY);
  check('fair', `Picks a resident picked back, of those it answered (${said.length})`, pct(share(backs.filter(Boolean), b => b.yes)), share(backs.filter(Boolean), b => b.yes) >= .8); check('reliable', `Picks answered within a day or one of the two found another match first (${theirs.length}, both rested)`, pct(share(theirs, q => !!backOf(q) || taken(q))), share(theirs, q => !!backOf(q) || taken(q)) >= .85); check('reliable', 'Usual wait for an answer to a pick', hrs(mid(said)), mid(said) <= 5 * MIN);
  out.reliable.push({ what: 'Of those, answered directly', value: pct(share(backs, Boolean)), ok: true });
  check('fair', 'Residents picked first, and a person finished the match', log.picks.filter(q => q.back && q.egg).length, log.picks.some(q => q.back && q.egg)); const deck = log.decks.filter(d => !d.first).map(d => d.n); check('fair', 'Cards a person finds for one creature, after the first day: middle and share with none', `${mid(deck)}, ${pct(share(deck, n => !n))}`, mid(deck) >= 1);
  const low = log.asked.filter(a => a.kind === 'low' && byAsk.get(a.id)?.yes && a.want > a.give * 2.2).length; check('fair', 'Residents talked into giving away something worth more than double', low, low <= 2);
  const looks = await rarities(sql); const rate = (l, t) => l.reduce((s, x) => s + (x.r >= t ? 1 : 0), 0) / Math.max(1, l.length), R = looks.filter(x => x.res), P = looks.filter(x => !x.res);
  check('fair', `Rare or better, first eggs aside (always an heirloom): residents ${R.length}, people ${P.length}`, `${pct(rate(R, 2))} and ${pct(rate(P, 2))}`, rate(R, 2) <= rate(P, 2) * 1.6 + .03); const nr = R.filter(x => x.g > 0), np = P.filter(x => x.g > 0); check('fair', 'Rare or better among offspring they bred', `${pct(rate(nr, 2))} and ${pct(rate(np, 2))}`, rate(nr, 2) <= rate(np, 2) * 1.6 + .03);
  const bred = sql(`select p.resident_number, date_trunc('day', c.created_at), count(*) from creatures c join players p on p.id=c.owner_id where p.resident_number is not null and c.generation>0 group by 1,2`).map(r => +r[2]); check('fair', 'Offspring a resident gets in a day: average of days with any, and most', bred.length ? `${(bred.reduce((a, b) => a + b, 0) / bred.length).toFixed(2)}, ${Math.max(...bred)}` : 'none', !bred.length || Math.max(...bred) <= 8);
  const per = sql(`select p.resident_number is not null, round(count(c.id)::numeric/count(distinct p.id),1), max(c.generation) from players p join creatures c on c.owner_id=p.id group by 1 order by 1`); check('fair', 'Creatures each has, and longest line: people, then residents', per.map(r => `${r[1]} each, line ${r[2]}`).join('; '), true);
  const early = +sql(`select count(*) from creatures c join creatures b on b.id=c.parent_b_id where c.generation>0 and c.hatches_at < c.created_at + interval '4 minutes 59 seconds' and not (b.owner_id is null and b.released_at < b.created_at + interval '2 seconds')`)[0][0]; check('fair', 'Offspring that skipped the wait to hatch', early, early === 0);

  // Reliable
  const res = log.waved.filter(w => !w.friend && born.has(w.r)), quiet = quiet_, calm = res.filter(w => !quiet(w.t) && w.t < END - 3 * H), back = w => log.contacts.find(c => c.n === born.get(w.r) && c.to === w.h && c.kind === 'waved back' && c.t >= w.t && c.t <= w.t + 3 * H), waits = calm.map(w => back(w)).map((b, i) => b && b.t - calm[i].t);
  const soon = res.filter(w => back_.some(b => w.t >= b && w.t < b + DAY) && w.t < END - 3 * H), hit = soon.filter(w => back(w)).length; if (back_.length) check('reliable', `Waves answered in the day after each failure (${soon.length} sent)`, pct(soon.length ? hit / soon.length : null), soon.length > 0 && hit / soon.length >= .7);
  const askedSoon = log.asked.filter(a => back_.some(b => a.t >= b && a.t < b + DAY) && a.t < END - DAY && !a.gone), faces = log.meadows.filter(m => back_.some(b => m.t >= b + H && m.t < b + DAY)).map(m => m.n);
  if (back_.length && DAYS >= 3) { check('reliable', `Asks answered within a day after each failure (${askedSoon.length})`, pct(share(askedSoon, a => byAsk.has(a.id))), share(askedSoon, a => byAsk.has(a.id)) >= .7); check('reliable', 'New faces from an hour after each failure, on average', (faces.reduce((a, b) => a + b, 0) / Math.max(1, faces.length)).toFixed(1), faces.reduce((a, b) => a + b, 0) / Math.max(1, faces.length) >= 3.5); }
  out.reliable.push({ what: 'Share of the time judged separately, around failures', value: pct(Math.min(1, outages.length * 29 * H / (DAYS * DAY))), ok: true });
  check('reliable', `Waves answered (${calm.length} sent)`, pct(share(waits, w => w !== undefined)), share(waits, w => w !== undefined) >= .75); check('reliable', 'Usual wait for a wave back', hrs(mid(waits.filter(w => w !== undefined))), mid(waits.filter(w => w !== undefined)) <= MIN);
  const asked = log.asked.filter(a => !quiet(a.t) && a.t < END - DAY && !a.gone), got = asked.map(a => byAsk.get(a.id)), wait = asked.map((a, i) => got[i] && got[i].t - a.t).filter(w => w); check('reliable', `Asks answered within a day (${asked.length})`, pct(share(got, g => !!g)), share(got, g => !!g) === null && DAYS < 3 || share(got, g => !!g) >= .8); check('reliable', 'Usual wait for an answer', hrs(mid(wait)), !wait.length || mid(wait) <= 6 * H);
  const full = log.meadows.filter(m => !quiet(m.t) && m.t > T0 + 8 * H).map(m => m.n); check('reliable', 'New faces in a person\'s meadow: average and fewest', `${(full.reduce((a, b) => a + b, 0) / full.length).toFixed(1)}, ${Math.min(...full)}`, full.reduce((a, b) => a + b, 0) / full.length >= 4 && Math.min(...full) >= 1);
  const gap = [...log.turns.values()].map(l => l.gap); check('reliable', 'Longest any resident went without looking', hrs(Math.max(...gap)), Math.max(...gap) <= 16 * H); const last = [...residents.values()].filter(a => END - (log.turns.get(a.n)?.last ?? 0) > 14 * H && a.at < END - H).length + [...log.turns.values()].filter(l => END - l.last > 16 * H).length; if (!off) check('reliable', 'Residents that had stopped by the end', last, last === 0);
  const odd = Object.entries(log.trouble).filter(([k]) => !k.startsWith('planned')); check('reliable', 'Unexpected errors', odd.map(([k, n]) => `${k} ${n}`).join(', ') || 0, odd.length === 0);
  const bad = { 'nobody walking': `select count(*) from players p where last_wild_on is not null and not exists (select 1 from creatures c where c.owner_id=p.id and c.place='walk')`, 'nesting with no egg': `select count(*) from creatures c where c.place='nest' and c.opened and not exists (select 1 from creatures e where e.place='nest' and not e.opened and e.owner_id=c.owner_id and c.id in (e.parent_a_id, e.parent_b_id))`, 'more than three walking': `select count(*) from (select owner_id from creatures where place='walk' group by 1 having count(*)>3) t`, 'residents in a grove': `select count(*) from memberships m join players p on p.id=m.player_id where p.resident_number is not null`, 'picks between people who no longer know each other': `select count(*) from picks k join creatures a on a.id=k.from_id join creatures b on b.id=k.to_id where not exists (select 1 from meetings m where m.low_id=least(a.owner_id,b.owner_id) and m.high_id=greatest(a.owner_id,b.owner_id))` };
  for (const k in bad) { const n = +sql(bad[k])[0][0]; check('reliable', `Broken records: ${k}`, n, n === 0); }
  const report = { days: DAYS, people: people.length, residents: residents.size, calls: log.calls, happened, results: out, did: log.did, refused: log.refusedR, people_refused: log.refused, trouble: log.trouble }; fs.writeFileSync(process.env.OUT || 'trial.json', JSON.stringify(report, null, 1));
  for (const g in out) { console.log(`\n${g.toUpperCase()}`); for (const c of out[g]) console.log(`${c.ok ? 'pass' : 'FAIL'}  ${c.what}: ${c.value}`); } console.log('\nHappened:', happened.join('; ')); console.log('Residents did:', JSON.stringify(log.did)); console.log('Refused:', JSON.stringify(log.refusedR)); console.log('Trouble:', JSON.stringify(log.trouble)); process.exitCode = Object.values(out).flat().every(c => c.ok) ? 0 : 1;
}
// How rare each creature looks is worked out from its genes, the way the server does.
async function rarities(sql) { return sql(`select p.resident_number is not null, c.generation, c.slots from creatures c join players p on p.id=c.owner_id where not c.heirloom`).map(([r, g, slots]) => ({ res: r === 't', g: +g, r: G.rarity({ slots: JSON.parse(slots) }) })); }
main();
