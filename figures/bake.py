"""Makes the picture sheets of a creature with the phone's own drawing (world/look.js, world/dress.js), for skins that only the phone cuts.
Same three sheets as launch.py: light, code and extra. Each cell is drawn once per color with the others black, so how much of each color lands on a pixel is measured, not guessed.
Needs Chrome and playwright, and the bodies in prototype/model/. Run: python3 bake.py OUT species ...   python3 bake.py --wear writes each species' skin from cast.yml into its body file."""
import sys, os, json, base64, time, struct, zlib, threading, functools, http.server
import numpy as np, yaml
from PIL import Image
from scipy.ndimage import distance_transform_edt
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); CELL, FINE = 400, 3
CREST = ['Tuft', 'Nubs', 'Feelers', 'Curls', 'Antlers', 'Spire', 'Plumes']; TAIL = ['Stub', 'Puff', 'Fan', 'Ribbon', 'Lantern']; FACE = ['still', 'happy', 'own', 'closed']; COLORS = ['main', 'pale', 'second', 'accent']

def swap(s, *L):
    """The game's file with a few lines changed. Fails loudly if they are no longer there."""
    for a, b in L: assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
    return s
def drawing():
    s = open(f'{ROOT}/world/look.js').read(); i = s.index('vec3 show(vec3 v){'); j = s.index('\n', i)
    s = s[:i] + 'vec3 show(vec3 v){ v = clamp(v * .8, 0., 1.); return mix(v * 12.92, 1.055 * pow(max(v, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, v)); }' + s[j:]   # plain light, no film look
    return swap(s, ('if (gone) discard; out_ = vec4(show(c), 1.); }`', 'if (gone) discard; out_ = vec4(show(c), 1.); if (cAccent.r > 5.) out_ = vec4(0., 0., 0., 1.); if (cAccent.r < -5.) out_ = vec4(0.); }`'),
        ('c = mix(c, vec3(1., .96, .9), small * .8); out_ = vec4(show(c), 1.); }`', 'c = mix(c, vec3(1., .96, .9), small * .8); out_ = vec4(show(c), 1.); if (cIris.r > 5.) out_ = vec4(vec3(edge), 1.); if (cIris.r < -5.) out_ = vec4(0.); }`'),
        ("show = [seen.body, seen['crest-' + A.crest], seen['tail-' + A.tail], face].filter(Boolean)", "show = [...A.only, ...A.hold].map(k => seen[k])"),
        ("for (const m of show) { gl.bindVertexArray(m.v); part(m); }\n      if (face.eyes) {", "for (const [i, m] of show.entries()) { gl.uniform3fv(B.at('cAccent'), i < A.only.length ? A.colors.accent : [-9, -9, -9]); gl.bindVertexArray(m.v); part(m); }\n      if (show.includes(face) && face.eyes) {"),
        ("gl.uniform3fv(Q.at('cIris'), A.colors.iris)", "gl.uniform3fv(Q.at('cIris'), A.only.includes('body') ? A.colors.iris : [-9, -9, -9])"),
        ("  root.Look = {", """  const flat = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; });
  root.bake = async (species, crest, tail, jobs, S, fine) => {
    if (!gl && !setup()) throw new Error('No drawing'); const A = { crest, tail, mark: -1, fade: false, size: 1 }, W = S * fine, px = new Uint8Array(W * W * 4), out = []; cv.width = cv.height = W; let mine, last;
    for (const j of jobs) { if (!mine || j.mark !== last) { mine?.drop(); A.mark = last = j.mark; mine = await wear({ species }, A, () => true); } const c = k => Array(3).fill(j.lit === k ? .8 : 0);
      A.only = j.only; A.hold = j.hold; A.colors = { main: c('main'), pale: c('pale'), second: c('second'), accent: j.lit === 'mask' ? [9, 9, 9] : c('accent'), ink: c('ink'), iris: Array(3).fill(j.lit === 'mask' ? 9 : .42) }; paint(mine, A, { turn: HOME[0], el: HOME[1], mood: j.face, W, H: W, D: 1, s: W, cx: W / 2, cy: W / 2, squash: 1, now: 0, shells: 34 });
      gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, px); const o = new Float32Array(S * S * 4), n = fine * fine; for (let y = 0; y < W; y++) for (let x = 0, i = y * W * 4, t = (S - 1 - (y / fine | 0)) * S; x < W; x++, i += 4) { if (!px[i + 3]) continue; const q = (t + (x / fine | 0)) * 4; for (let k = 0; k < 3; k++) o[q + k] += flat[px[i + k]] / n; o[q + 3] += px[i + 3] / 255 / n; }
      const u = new Uint8Array(o.buffer); let b = ''; for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); out.push(btoa(b)); } mine.drop(); return out; };
  root.Look = {"""))

def enc(x): return np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-9, None) ** (1 / 2.4) - .055)
def solve(P):
    """From the drawings in one color each to light, code and extra, so that art.js adds them up to the same picture."""
    Al = P['none'][..., 3]; u = np.clip(Al, 1e-3, 1)[..., None]; g = lambda k: P[k][..., :3] / u; z = g('none'); b = z / .8; f = [np.clip(g(k) - z, 0, None) / .64 for k in COLORS]; a = sum(f); am, bm = a.mean(-1), b.mean(-1); part = [x.mean(-1) / np.clip(am, 1e-4, None) for x in f]
    lit = np.minimum(am, 1); x = am + bm / .8; dim = x <= 1; own = np.where(dim, 1 - am / np.clip(x, 1e-4, None), 1 - lit); v = np.where(dim, x * .8, (bm + .7 * lit + .3 * (am - lit)) / (1 - lit + .7 * lit / .8)); own = np.where(am < .004, 1, own)
    tone = a * .8 + b; hue = tone / np.clip(tone.mean(-1, keepdims=True), 1e-4, None); v = v[..., None] * hue; L = enc(np.clip(v * .8, 0, 1)); iris = np.clip(P['mask'][..., 0] / u[..., 0], 0, 1) if 'mask' in P else 0 * Al
    r, p, s, e = (q * (1 - own) * (1 - iris) for q in part); near = distance_transform_edt(Al < .02, return_distances=False, return_indices=True); far = distance_transform_edt(Al < .02) > 5; spread = lambda q: np.where(far, 0, q[near[0], near[1]])   # colors run a little past the edge, so squeezing the picture leaves no grey rim
    r, p, s, e, iris = map(spread, (r, p, s, e, iris)); L = np.stack([spread(L[..., k]) for k in range(3)], -1); one = np.ones_like(Al); return np.dstack([L, np.clip(Al, 0, 1)]), np.dstack([r, p, s, one]), np.dstack([np.where(e > .004, e * 247 / 255 + 8 / 255, 0), iris, 0 * one, one]), am

def species(page, n, out):
    t = time.time(); ask = lambda crest, tail, jobs: [np.frombuffer(base64.b64decode(q), np.float32).reshape(CELL, CELL, 4).astype(float) for q in page.evaluate('([a, b, c, d, e, f]) => bake(a, b, c, d, e, f)', [n, crest, tail, jobs, CELL, FINE])]
    def cell(crest, tail, only, hold, face='still', mask=False): k = ['none'] + COLORS + (['mask'] if mask else []); return dict(zip(k, ask(crest, tail, [dict(lit=q, only=only, hold=hold, face=face, mark=-1) for q in k])))
    cells = []; first = None
    for f in FACE: q = solve(cell('Tuft', 'Stub', ['body', 'face-' + f], [], f, True)); first = q if first is None else first; cells.append(q[:3])
    cells += [solve(cell(c, 'Stub', ['crest-' + c], ['body', 'face-still']))[:3] for c in CREST] + [solve(cell('Tuft', c, ['tail-' + c], []))[:3] for c in TAIL]
    M = ask('Tuft', 'Stub', [dict(lit=q, only=['body', 'face-still'], hold=[], face='still', mark=m) for m in range(6) for q in ('none', 'ink', 'main')]); full = first[3] * first[1][..., 0]; m = []
    for i in range(6): z, k, w = (M[i * 3 + j][..., :3].mean(-1) for j in range(3)); ink, main = np.clip(k - z, 0, None), np.clip(w - z, 0, None); m.append(np.where(ink + main > .004, ink / np.clip(ink + main, 1e-4, None), 0))
    o = np.ones((CELL, CELL)); cells += [(np.dstack([o * 0] * 3 + [o]), np.dstack(m[i:i + 3] + [o]), np.dstack([o * 0] * 3 + [o])) for i in (0, 3)]
    for i, k in enumerate(('light', 'code', 'extra')):
        sheet = np.zeros((4 * CELL, 5 * CELL, 4))
        for j, q in enumerate(cells): y, x = divmod(j, 5); sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = q[i]
        im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype(np.uint8)); im = im if i == 0 else im.convert('RGB'); im.save(f'{out}/{n}-{k}.webp', quality=(86, 82, 78)[i], method=5, **({'alpha_quality': 90} if i == 0 else {}))
    print('DONE', n, round(time.time() - t), flush=True)

def wear():
    """Notes each species' own skin in its body file. The shape is not touched."""
    for F in yaml.safe_load(open(f'{ROOT}/data/creatures/cast.yml')).values():
        for n, e in F.items():
            p = f'{ROOT}/prototype/model/{n}.bin'; b = open(p, 'rb').read(); h = struct.unpack('<I', b[4:8])[0]; J = json.loads(zlib.decompress(b[8:8 + h])); k = e['skin_recipe']['kind']
            if J['kind'] != k: print(n, J['kind'], 'to', k); J['kind'] = k; z = zlib.compress(json.dumps(J, separators=(',', ':')).encode(), 9); open(p, 'wb').write(b[:4] + struct.pack('<I', len(z)) + z + b[8 + h:])

if __name__ == '__main__':
    if sys.argv[1] == '--wear': wear(); sys.exit()
    from playwright.sync_api import sync_playwright
    class Files(http.server.SimpleHTTPRequestHandler):
        def log_message(s, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Files, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); out = sys.argv[1]; os.makedirs(out, exist_ok=True); at = f'http://127.0.0.1:{srv.server_port}/'
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); page = b.new_page(); page.on('pageerror', lambda e: print('ERR', e)); page.goto(at + 'figures/README.md'); page.set_default_timeout(0); page.evaluate(f"() => {{ self.MODELS = '{at}prototype/model/'; }}")
        for f in (open(f'{ROOT}/prototype/genetics.js').read(), open(f'{ROOT}/world/dress.js').read(), drawing()): page.evaluate('s => { (0, eval)(s); }', f)
        for n in sys.argv[2:]:
            if not os.path.exists(f'{out}/{n}-extra.webp'): species(page, n, out)
