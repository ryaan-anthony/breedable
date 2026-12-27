// As many residents as the server ever has, at real speed, all coming back at once after a restart, next to people looking at their meadow. Is the game still quick for people? (RES-011, RES-012)
// Needs SERVER_URL of a throwaway server run as in production, and its RESIDENTS_KEY. MANY residents (2000), PEOPLE playing at the same time (60), MINUTES (15).
const crypto = require('crypto'), { spawn } = require('child_process'), path = require('path');
const { SERVER_URL, RESIDENTS_KEY, MANY = '2000', PEOPLE = '60', MINUTES = '15' } = process.env, took = {}, wrong = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(key, method, where, body) {
  const t = performance.now(); let s; try { const r = await fetch(`${SERVER_URL}/v1/${where}`, { method, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20e3) }); s = r.status; const j = await r.json().catch(() => null); if (r.ok) return j; } catch (e) { s = e.name; } finally { if (key !== RESIDENTS_KEY) (took[`${method} ${where}`] ??= []).push(performance.now() - t); }
  wrong[s] = (wrong[s] || 0) + 1; return null;
}
async function person(until) {
  await sleep(Math.random() * 60e3); const key = crypto.randomBytes(32).toString('base64url'); await call(null, 'POST', 'players', { key }); const { eggs } = await call(key, 'GET', 'me/eggs') || { eggs: [] }; if (eggs[0]) await call(key, 'POST', 'me/start', { genus: eggs[0].genus });
  while (Date.now() < until) { await call(key, 'GET', 'me'); await call(key, 'GET', 'meadow'); await sleep(20e3); }
}
(async () => {
  const have = (await call(RESIDENTS_KEY, 'GET', 'residents')).numbers.length; for (let i = have; i < +MANY; i++) { await call(RESIDENTS_KEY, 'POST', 'residents'); await sleep(260); }   // under the server's limit for one address: 9 minutes for 2,000
  const { numbers } = await call(RESIDENTS_KEY, 'GET', 'residents') || { numbers: [] }; if (numbers.length < +MANY) throw new Error(`only ${numbers.length} residents`); console.log('residents ready', numbers.length); await sleep(60e3); for (const k in wrong) delete wrong[k];
  const until = Date.now() + MINUTES * 60e3, go = () => spawn('node', [path.join(__dirname, '..', 'run.js')], { env: { ...process.env, SPEED: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); let said = '', run = go(); const hear = () => run.stdout.on('data', d => said += d); hear();
  setTimeout(() => { run.once('exit', () => { said += '\n'; run = go(); hear(); console.log('halfway: the residents program was stopped and started again'); }); run.kill('SIGTERM'); }, MINUTES * 30e3);
  await Promise.all(Array.from({ length: +PEOPLE }, () => person(until))); run.kill('SIGTERM'); await sleep(1000);
  for (const [k, l] of Object.entries(took)) { l.sort((a, b) => a - b); const q = f => Math.round(l[Math.min(l.length - 1, Math.floor(l.length * f))]); console.log(k.padEnd(18), `${l.length} times, usual ${q(.5)} ms, slowest in 20 ${q(.95)} ms, slowest in 100 ${q(.99)} ms, worst ${q(1)} ms`); }
  console.log('people refused or failed', JSON.stringify(wrong)); console.log('residents, before and after the restart:\n' + said.trim());
  const ran = said.trim().split(/\n+/).filter(Boolean).map(l => JSON.parse(l)), all = [...took['GET me'], ...took['GET meadow']].sort((a, b) => a - b), slow = all[Math.floor(all.length * .99)], ok = slow <= 500 && !Object.keys(wrong).length && !/trouble|waiting/.test(said) && ran.length === 2 && ran.every(r => r.residents === +MANY); console.log(ok ? 'pass' : 'FAIL', 'people wait half a second at most 99 times in 100, nobody is refused, and no resident is in trouble'); process.exitCode = ok ? 0 : 1;
})();
