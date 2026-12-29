// Runs every resident. Needs SERVER_URL and RESIDENTS_KEY (the same as the server's). Nothing is stored, and the key can change any time (RES-016).
const { persona } = require('./persona.js'), { Resident } = require('./resident.js');

const { SERVER_URL, RESIDENTS_KEY, MOST = '2000', SPEED = '1' } = process.env, AT_ONCE = 6, speed = +SPEED;   // SPEED is for trying things out: how much faster than life
if (!SERVER_URL || !(RESIDENTS_KEY?.length >= 32)) { console.error('Set SERVER_URL and RESIDENTS_KEY (32 letters or more)'); process.exit(1); }
const born = Date.now(), now = () => born + (Date.now() - born) * speed, sleep = ms => new Promise(r => setTimeout(r, ms)), counts = {}, count = k => { counts[k] = (counts[k] || 0) + 1; };

async function call(number, method, path, body) {
  const headers = { Authorization: `Bearer ${RESIDENTS_KEY}`, 'Content-Type': 'application/json' }; if (number) headers.Resident = String(number); count('calls');
  const r = await fetch(new URL('/v1/' + path, SERVER_URL), { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20e3) });
  if (r.ok) return r.status === 204 ? null : r.json().catch(() => null);
  const code = (await r.json().catch(() => ({}))).error || String(r.status), e = new Error(code); if ([404, 409, 422].includes(r.status)) e.refused = code; e.status = r.status; throw e;
}

const all = [], add = (n, at = 0) => all.push({ n, at, r: new Resident(persona(n), (...a) => call(n, ...a), { now, count }) });

// As many as the world needs, arriving one at a time so they aren't all the same age (RES-011, RES-012). Those already here come back over the first few minutes.
async function grow() {
  let known = null; for (;;) {
    try { const { wanted, numbers } = await call(null, 'GET', 'residents'); if (!known) { known = numbers.slice(0, +MOST); for (const n of known) add(n, now() + Math.random() * 5 * 60e3); } if (all.length < Math.min(+MOST, wanted)) add((await call(null, 'POST', 'residents')).number); } catch (e) { count('waiting for the server: ' + e.message); }
    await sleep(Math.max(50, (40 + Math.random() * 100) * 1000 / speed));
  }
}
// Whoever waves gets an answer in a second or two, and whoever asks or picks within a minute, as if the other one were right there (RES-019). One question for everybody, so it costs next to nothing.
const heard = new Map();
async function listen() {
  for (;;) {
    try {
      const { waves, asks, picks } = await call(null, 'GET', 'residents/waiting'), t = Date.now(); for (const [k, at] of heard) if (t - at > 30 * 3600e3) heard.delete(k);
      for (const [l, lo, hi] of [[waves, .3, 1.2], [asks, 8, 40], [picks, 5, 30]]) for (const [n, k] of l) if (!heard.has(k)) { const q = all.find(q => q.n === n); if (!q) continue; heard.set(k, t); setTimeout(() => q.r.reply().catch(e => { heard.delete(k); count('trouble: ' + e.message); }), (lo + Math.random() * (hi - lo)) * 1000 / speed); }
    } catch (e) { count('waiting for the server: ' + e.message); }
    await sleep(Math.max(400, 700 / speed));
  }
}
async function play() {
  for (;;) {
    const t = now(); let next = null; for (const q of all) if (!q.busy && q.at <= t && (!next || q.at < next.at)) next = q; if (!next) { await sleep(Math.max(5, 500 / speed)); continue; }
    next.busy = true; try { next.at = await next.r.turn(); } catch (e) { count('trouble: ' + e.message); next.at = now() + (2 + Math.random() * 6) * 60e3; } next.busy = false;
  }
}
const report = () => console.log(JSON.stringify({ residents: all.length, ...counts }));   // only totals, never who
setInterval(report, speed === 1 ? 3600e3 : 10e3).unref();
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { report(); process.exit(0); });
grow(); listen(); for (let i = 0; i < AT_ONCE; i++) play();
