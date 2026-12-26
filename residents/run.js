// Runs every resident. Needs SERVER_URL and RESIDENTS_KEY (the same as the server's). Nothing is stored: each resident's key and character come from its number.
const { persona, keyOf } = require('./persona.js'), { Resident } = require('./resident.js');

const { SERVER_URL, RESIDENTS_KEY, MOST = '2000', SPEED = '1' } = process.env, AT_ONCE = 6, speed = +SPEED;   // SPEED is for trying things out: how much faster than life
if (!SERVER_URL || !(RESIDENTS_KEY?.length >= 32)) { console.error('Set SERVER_URL and RESIDENTS_KEY (32 letters or more)'); process.exit(1); }
const born = Date.now(), now = () => born + (Date.now() - born) * speed, sleep = ms => new Promise(r => setTimeout(r, ms)), counts = {}, count = k => { counts[k] = (counts[k] || 0) + 1; };

async function call(key, method, path, body) {
  const r = await fetch(new URL('/v1/' + path, SERVER_URL), { method, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20e3) });
  if (r.ok) return r.status === 204 || r.headers.get('content-length') === '0' ? null : r.json().catch(() => null);
  const code = (await r.json().catch(() => ({}))).error || String(r.status), e = new Error(code); if (r.status === 422 || r.status === 404 || r.status === 409) e.refused = code; e.status = r.status; throw e;
}

const all = [], add = async i => { const key = keyOf(RESIDENTS_KEY, i); await call(key, 'POST', 'players', { key, residents_key: RESIDENTS_KEY }); all.push({ at: 0, r: new Resident(persona(RESIDENTS_KEY, i), (...a) => call(key, ...a), { now, count }) }); };

// As many as the world needs, arriving a few at a time so they aren't all the same age (RES-011, RES-012). Those already here come back at once.
async function grow() {
  let first = true; for (;;) {
    try { const { wanted, here } = await call(RESIDENTS_KEY, 'GET', 'residents'), goal = Math.min(+MOST, wanted); while (first && all.length < here) await add(all.length); first = false; if (all.length < goal) await add(all.length); } catch (e) { count('waiting for the server: ' + e.message); }
    await sleep(Math.max(50, (40 + Math.random() * 100) * 1000 / speed));
  }
}
async function play() {
  for (;;) {
    const t = now(), next = all.filter(q => !q.busy && q.at <= t).sort((a, b) => a.at - b.at)[0]; if (!next) { await sleep(Math.max(5, 500 / speed)); continue; }
    next.busy = true; try { next.at = await next.r.turn(); } catch (e) { count('trouble: ' + e.message); next.at = now() + (e.status === 429 ? 5 : 2) * 60e3 * (1 + Math.random()); } next.busy = false;
  }
}
const report = () => console.log(JSON.stringify({ residents: all.length, ...counts }));
if (speed === 1) setInterval(report, 3600e3); else setInterval(report, 10e3);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { report(); process.exit(0); });
grow(); for (let i = 0; i < AT_ONCE; i++) play();
