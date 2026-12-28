"""Saves the cast as real 3D models for Inspect (CRE-016, CRE-017).
One file per species: body, moods, crests and tails as triangles, eyes as measurements, fur as a length on the skin, markings as points on the body. The phone draws the rest (world/look.js). OUT/raw keeps the plain version, OUT the packed one (pack.py).
The phone puts the skin on (world/dress.js), so the game ships bare bodies: `Moombo.body`. Plain `Moombo` is the same creature with its skin sculpted, to compare with.
Run: python3 model.py OUT [species.body ...]"""
import sys, os, json, time, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import launch as L, pack
from launch import *
import wild
FUR = dict(fuzz=.035, down=.06, fur=.1, fluff=.19, shag=.3, wool=.09)
SIZE = 5000.   # points are kept to a fifth of a millimetre, if a creature is two metres tall
VERT = np.dtype([('p', '<i2', 3), ('fur', '<u2'), ('n', 'i1', 3), ('kind', 'u1'), ('code', 'u1', 4), ('own', 'u1', 3), ('shade', 'u1'), ('rough', 'u1'), ('coat', 'u1'), ('ao', 'u1'), ('clear', 'u1'), ('uv', 'u1', 2), ('glow', 'u1'), ('pad', 'u1')])
KIND = dict(plain=0, skin=1, plate=2, spike=3)

# Fewer points on the many small plates and spikes; the phone smooths them.
_plates, _soup = wild.plates, wild.soup
# Plates are saved as plain strips; the phone cuts the round edge, so it stays round at any zoom.
wild.plates = lambda o, seeds, L_, W_, wd, *a, **k: _plates(o, seeds, L_, W_, lambda u: 1. + 0 * u, *a, **{**k, 'nu': 7 if L_ < .28 else 10, 'nv': 5 if L_ < .28 else 7})   # big plates bend more
def lean_soup(X, F, C, Q, m):
    n = len(X); quads = lambda a, b, wrap: np.array([(r * b + q, r * b + (q + 1) % b, (r + 1) * b + (q + 1) % b, (r + 1) * b + q) for r in range(a - 1) for q in range(b if wrap else b - 1)])
    if X.shape[1] == 81:      # a spike: rounder, closed at the tip, and it flares where it meets the skin
        X = X.reshape(n, 9, 9, 3); C = C.reshape(n, 9, 9, 3); c = X.mean(2); e1 = X[:, :, 0] - c; t = 2 * pi / 9; e2 = (X[:, :, 1] - c - e1 * math.cos(t)) / math.sin(t); R, K, U = [], [], []; a = np.arange(14) * 2 * pi / 14
        for q, wide in ((0, 1.2), (.3, 1.06), (1, 1.), (3, 1.), (5, 1.), (7, 1.), (7.7, .8), (8, .001)): i0 = min(int(q), 7); f = q - i0; mix = lambda Z: Z[:, i0] * (1 - f) + Z[:, i0 + 1] * f; R.append(mix(c)[:, None] + (mix(e1)[:, None] * np.cos(a)[:, None] + mix(e2)[:, None] * np.sin(a)[:, None]) * wide); K.append(np.repeat(mix(C[:, :, 0])[:, None], 14, 1)); U.append(np.full(14, q / 8))
        X, C = np.concatenate(R, 1), np.concatenate(K, 1); Q = np.zeros_like(X); Q[..., 0] = np.concatenate(U); o = _soup(X, quads(8, 14, True), C, Q, m); o['soup'] = 'spike'; o['ring'] = [8, 14]; return o
    o = _soup(X, F, C, Q, m); o['soup'] = 'plate'; o['ring'] = [X.shape[1]]; return o
wild.soup = lean_soup; import skins; skins.soup = lean_soup

_dress = W.dress
def dress(w, o):
    """Soft bumps become small round domes, and crinkles are drawn by the phone, so both stay sharp up close."""
    o['dressed'] = 1; kind, k = w.kind; keep = lambda P: w.clear(P) * w.bare(P, k.get('bare', '')); rs = np.random.RandomState(6)
    def note(): P = verts(o); c = np.ones((len(P), 4), np.float32); c[:, 0] = keep(P) * (step(.2, .36, P[:, 2]) if kind == 'bands' else 1); c[:, 1] = 1; (o.data.attributes.get('q') or o.data.attributes.new('q', 'FLOAT_COLOR', 'POINT')).data.foreach_set('color', c.ravel()); o['noted'] = 1
    if kind == 'wrinkle': C_, _ = scatter(o, k.get('sp', .12), rs); P = verts(o); push(o, np.zeros(len(P)), w.color(P)); o.data.materials.append(surf(**{**SMOOTH['skin'], 'rough': .55, 'coat': .1})); o['cells'] = C_.ravel().tolist(); return note()
    if kind == 'bands': _dress(w, o); return note()
    if kind != 'bumps': return _dress(w, o)
    P = verts(o); push(o, np.zeros(len(P)), w.color(P)); m = surf(**SMOOTH['skin']); o.data.materials.append(m); sp, h = k['sp'], k['h']; p, n = scatter(o, sp, rs); q = keep(p) > .5; p, n = p[q], n[q]; r = rs.uniform(.7, 1.1, len(p)) * sp * .27; c0 = w.color(p); tip = A(*lin(w.hex.get(k['tip'], k['tip']))); a = np.cross(n, np.where(np.abs(n[:, 2:]) < .9, A(0, 0, 1.)[None], A(1., 0, 0)[None])); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(n, a); X, C_, Q, na = [], [], [], 12
    for x in (1.02, .985, .9, .72, .42, .001): y = math.sqrt(max(0, 1 - x * x)); z = step(.35, .75, y) * .85; t = np.arange(na) * 2 * pi / na; X.append(p[:, None] + n[:, None] * (h * y - (.006 if x > 1 else 0)) + (a[:, None] * np.cos(t)[None, :, None] + b[:, None] * np.sin(t)[None, :, None]) * (r * x)[:, None, None]); C_.append(np.repeat((c0 * (1 - z) + tip * z)[:, None], na, 1)); Q.append(np.full((len(p), na), .25 + .75 * y))
    X, C_, Q = np.concatenate(X, 1), np.concatenate(C_, 1), np.concatenate(Q, 1)[..., None] * A(1., 0, 0); F = np.array([(i * na + j, i * na + (j + 1) % na, (i + 1) * na + (j + 1) % na, (i + 1) * na + j) for i in range(5) for j in range(na)]); d = _soup(X, F, C_, Q, m); d['soup'] = 'spike'; d['ring'] = [6, na]
W.dress = dress

# Plain materials mix their color from several nodes, so note the color they were asked for.
def named(color='#cccccc', *a, **k): m = _mat(color, *a, **k); m['hex'] = color; return m
import studio; _mat = studio.mat
for q in list(sys.modules.values()):
    if getattr(q, 'mat', None) is _mat: q.mat = named

_eye = W._eye
def eye(w, e, s, p, n, view):
    """Remember what each eye is, so the phone can draw it perfectly round."""
    had = set(bpy.context.scene.objects); _eye(w, e, s, p, n, view)
    for o in set(bpy.context.scene.objects) - had:
        if len(o.data.materials) and o.data.materials[0].name.startswith('iris'):
            f = (n * e['turn'] + V((0, -1, 0)) * (1 - e['turn'])).normalized(); c = p - f * e['R'] * e['emb']; o['eye'] = json.dumps(dict(c=[round(x, 4) for x in c], f=[round(x, 4) for x in f], R=round(e['R'], 4), iris=e['iris'], k=e['k'], pupil=e['pupil'], gaze=list(e['gaze']), white=[round(float(x), 3) for x in lin(e['white'])]))
W._eye = eye

def solid(o):
    """Points, triangles and normals as they look when rendered."""
    m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); g = lambda c, a, n, t=np.float32: (lambda q: (c.foreach_get(a, q), q.reshape(-1, n))[1])(np.empty(len(c) * n, t))
    P, F, N = g(m.vertices, 'co', 3), g(m.loop_triangles, 'vertices', 3, np.int32), g(m.vertices, 'normal', 3); M = np.array(o.matrix_world); K = np.linalg.inv(M[:3, :3]).T; N = N @ K.T; at = {a.name: g(a.data, 'color', 4)[:, :3] for a in m.attributes if a.data_type == 'FLOAT_COLOR' and a.domain == 'POINT'}
    F = F[:, ::-1] if np.linalg.det(M[:3, :3]) < 0 else F; return P @ M[:3, :3].T + M[:3, 3], F, N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9), at

def thin(P, F, goal):
    """The same surface with fewer triangles, where it is flat."""
    if len(P) <= goal: return P, F
    o = raw(P, F); q = o.modifiers.new('d', 'DECIMATE'); q.ratio = goal / len(P); P, F, *_ = solid(o); bpy.data.objects.remove(o); return P, F

def relax(Q, G, go, times):
    """Ease every point toward its neighbours, as much as go says."""
    E_ = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); n = np.bincount(E_[:, 0], minlength=len(Q))[:, None] + 1e-9
    for _ in range(times): Q = Q + .6 * go * (np.stack([np.bincount(E_[:, 0], Q[E_[:, 1], a], len(Q)) for a in range(3)], 1) / n - Q)
    return Q
def facing(Q, G):
    X = np.cross(Q[G[:, 1]] - Q[G[:, 0]], Q[G[:, 2]] - Q[G[:, 0]]); N = np.zeros_like(Q); [np.add.at(N, G[:, a], X) for a in range(3)]; return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)

def hemisphere(n=44):
    i = np.arange(n) + .5; r = np.sqrt(i / n); a = i * 2.39996; return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - i / n)], 1)
def shade_of(P, N, T, reach=1.1):
    """How open each point is to the light around it."""
    H_ = hemisphere(); out = np.zeros(len(P)); up = np.where(np.abs(N[:, 2:3]) < .9, A(0, 0, 1)[None], A(1, 0, 0)[None]); X = np.cross(up, N); X /= np.linalg.norm(X, axis=1)[:, None] + 1e-9; Y = np.cross(N, X)
    for i in range(len(P)):
        o = V(P[i] + N[i] * .012); D = H_ @ np.stack([X[i], Y[i], N[i]]); s = 0.
        for d in D: h = T.ray_cast(o, V(d), reach)[3]; s += 1. if h is None else .75 * (h / reach) ** .7
        out[i] = s / len(D)
    return out

def material(o):
    """What an object is made of, when it isn't painted point by point."""
    b = next((n for n in o.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); v = lambda k, d: d if b is None or b.inputs[k].is_linked else b.inputs[k].default_value
    code = next((n.inputs['Color'].default_value[:3] for n in o.data.materials[0].node_tree.nodes if n.type == 'OUTPUT_AOV' and n.aov_name == 'code' and not n.inputs['Color'].is_linked), None)
    return dict(code=code, own=tuple(lin(o.data.materials[0]['hex'])) if o.data.materials[0].get('hex') else tuple(v('Base Color', (.8, .8, .8, 1)))[:3], rough=v('Roughness', .4), coat=v('Coat Weight', 0.), glow=v('Emission Strength', 0.) if b else 0.)

def pieces(w, k, objs, goal):
    """Everything in one layer, as one list of points and one of triangles. Fur comes last so it can be drawn on its own."""
    Vs, Fs, eyes, n = [], [], [], 0; furry = w.kind[0] in FUR; byte = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
    for o in sorted(objs, key=lambda o: o.data.materials[0].name.startswith('hide') if len(o.data.materials) else False):
        if o.type not in ('MESH', 'CURVE') or not len(o.data.materials): continue
        m = o.data.materials[0].name
        if o.get('eye'): eyes.append(json.loads(o['eye'])); continue
        if m.startswith('cornea') or (o.type == 'MESH' and len(o.data.vertices) == 162 and material(o)['glow'] > 1): continue   # the phone draws these
        P, F, N, at = solid(o)
        if o.get('soup') == 'spike': a_, b_ = o['ring']; c = P.reshape(-1, a_, b_, 3); c = np.broadcast_to(c[:, :1].mean(2, keepdims=True), c.shape).reshape(-1, 3); s_ = np.sign(((P - c) * N).sum(1).mean()); N = N * s_; F = F if s_ > 0 else F[:, ::-1]
        if o.get('soup') == 'plate': k_ = o['ring'][0]; c = P.reshape(-1, k_, 3); T_ = BVHTree.FromPolygons(verts(w.body).tolist(), [list(p.vertices) for p in w.body.data.polygons]) if getattr(w, 'body', None) else None; q = np.array([T_.find_nearest(V(x))[1] for x in c[:, k_ // 2]]) if T_ and k == 'body' else c[:, k_ // 2] - P.mean(0); s_ = np.sign((N.reshape(-1, k_, 3)[:, k_ // 2] * q).sum(1).mean()); N = N * s_; F = F if s_ > 0 else F[:, ::-1]
        hair = m.startswith('hide'); soup_ = o.get('soup'); mt = material(o); big = o is getattr(w, 'body', None)
        if hair and not furry: continue
        want = goal if big else len(P) if soup_ else min(len(P), max(260, {'body': 1400}.get(k, 900) if o.type == 'CURVE' or len(P) < 20000 else 1700) * (2.6 if w.kind[0] in ('lumps', 'bands') and k[:4] in ('tail', 'cres') else 1)); Q, G = thin(P, F, int(want))
        if len(Q) < len(P): D, j = cKDTree(P).query(Q, k=4); q = 1 / (D + 1e-4); q /= q.sum(1)[:, None]; mix = lambda a: (a[j] * q[..., None]).sum(1); N = mix(N); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; at = {a: mix(b) for a, b in at.items()}
        if big and w.kind[0] not in ('lumps', 'scales', 'bigscales', 'plume', 'spikes', 'bumps', 'bands'):       # soften the seams between the balls a body is made of, but not the face or thin arms
            c = np.cumsum([len(x[0]) for _, x in w.parts[:w.trunk]])[-1]; X_ = np.concatenate([x[0] for _, x in w.parts]); limb = cKDTree(X_[c:]).query(Q)[0] if len(X_) > c else np.full(len(Q), 9.); go = (step(.5, 1., w.clear(Q)) * step(.06, .2, limb))[:, None]; Q = relax(Q, G, go, 40 if w.level else 26); N = facing(Q, G)
            if w.bare_ or w.kind[0] in ('wet', 'glass', 'jelly', 'pearl'): N = relax(N, G, .2 + .8 * go, 10); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9   # a mirror shows every wobble
        elif k[:4] == 'face' and len(P) > 12000: Q = relax(Q, G, 1., 2); N = facing(Q, G)
        v = np.zeros(len(Q), VERT); v['p'] = np.round((Q * w.fit[0] + A(0, 0, w.fit[1])) * SIZE); v['n'] = np.round(N * 127); v['kind'] = KIND[soup_ or ('skin' if big or (hair or m.startswith('skin')) and k[:4] != 'face' else 'plain')]; v['shade'] = 255; v['clear'] = 0
        if 'col' in at: C_ = np.clip(at['col'], 0, 1); d = C_.min(1); K = C_ - d[:, None]; s = np.clip(K.sum(1) + d, 1e-4, None); v['code'] = byte(np.column_stack([K, d]) / s[:, None])[:, [0, 1, 2, 3]]; v['shade'] = byte(s / (.92 if hair else 1.))
        elif mt['code'] is not None: C_ = A(*mt['code']); d = C_.min(); v['code'] = byte(A(*(C_ - d), d))
        v['own'] = byte(enc(np.tile(A(*mt['own']), (len(Q), 1)))); v['rough'] = byte(mt['rough']); v['coat'] = byte(mt['coat']); v['glow'] = byte(mt['glow'] / 2)
        if 'q' in at and (o.get('noted') or soup_ or w.kind[0] not in ('wrinkle', 'bands')): v['uv'] = byte(at['q'][:, :2])
        if w.bare_: v['uv'] = (255 * bool(o.get('dressed')), 255 * bool(o.get('mouth')))   # a bare body notes what a skin covers, and what must move out of its way
        if o.get('cells'): M_ = np.array(o.matrix_world); w.cells.setdefault(k, []).extend((A(*o['cells']).reshape(-1, 3) @ M_[:3, :3].T + M_[:3, 3]).round(3).ravel().tolist())
        if k == 'body': c = w.clear(Q); v['clear'] = byte(c); v['fur'] = np.round((.16 + .84 * c) * (c > .04) * 65535) if hair else 0
        elif hair: v['fur'] = 65535
        Vs.append(v); Fs.append((G + n, hair)); n += len(Q)
    hard = np.concatenate([f for f, h in Fs if not h] or [np.zeros((0, 3), int)]); soft = np.concatenate([f for f, h in Fs if h] or [np.zeros((0, 3), int)]); return np.concatenate(Vs) if Vs else np.zeros(0, VERT), hard, soft, eyes

def marks(w):
    """Where each pattern grows, so the edges can be worked out exactly at any distance."""
    out = {}
    for j, k in enumerate(PATTERN):
        if k == 'Stripes': continue
        sp, R = dict(Spots=(.27, .085), Patches=(.6, .25), Swirls=(.46, .185), Rings=(.4, .15), Stars=(.42, .16))[k]; S_, n = scatter(w.body, sp, np.random.RandomState(4 + j)); ok = w.clear(S_) > .75; S_, n = S_[ok], n[ok]; out[k] = np.column_stack([S_ * w.fit[0] + A(0, 0, w.fit[1]), w.fit[0] * R * np.random.RandomState(2).uniform(.8, 1.12, len(S_)), n]).round(4).ravel().tolist()
    return out

def save(name, out):
    reset(); L._m.clear(); H._m.clear() if hasattr(H, '_m') else 0; SEEN.clear(); TAGS.clear(); SEEN.update(bpy.context.scene.objects); t = time.time(); w = sculpt(name); bpy.context.view_layer.update(); kind, opt = w.kind; furry = kind in FUR; b_ = L.order(name)[2]['body']; w.trunk = len(H.BODY[b_][0]); w.level = b_ == 'square'; w.cells = {}; w.bare_ = name.endswith('.body')   # boxy bodies show ridges through fur
    alive = lambda O: [o for o in O if o.name in bpy.context.scene.objects]
    for k in TAGS: TAGS[k] = [o for o in TAGS[k] if any(o is q for q in bpy.context.scene.objects)]
    M = marks(w); got = {k: pieces(w, k, O, 9000 if furry else 26000 if kind == 'bands' else 20000 if w.bare_ else 15000) for k, O in TAGS.items()}; pt = lambda v: v['p'].astype(float) / SIZE; tree_ = lambda ks: BVHTree.FromPolygons(*(lambda X: (np.concatenate([x[0] for x in X]).tolist(), np.concatenate([x[1] + n for x, n in zip(X, np.cumsum([0] + [len(x[0]) for x in X[:-1]]))]).tolist()))([(pt(got[k][0]), np.concatenate(got[k][1:3])) for k in ks]))
    for k, (v, h, s, e) in got.items():
        if len(v): v['ao'] = np.clip(shade_of(pt(v), v['n'] / 127., tree_(['body', 'face-still'] if k == 'body' else [q for q in dict.fromkeys(['body', k]) if len(got[q][0])])), 0, 1) * 255
    P = bytearray(); head = dict(name=name, kind=L.order(name)[2]['skin'][0], **(dict(bare=1, coat=round(L.order(name)[2]['skin'][1].get('L', 0) or 0, 3)) if w.bare_ else {}), fur=round(opt.get('L', FUR.get(kind, 0)) * w.fit[0], 4) if furry else 0, fit=w.fit, roll=opt.get('f', 0) if kind == 'bands' else 0, size=SIZE, marks=M, layers={})
    for k, (v, h, s, e) in got.items():
        a = len(P); P += v.tobytes(); b = len(P); P += np.concatenate([h, s]).astype('<u2' if len(v) < 65536 else '<u4').tobytes(); P += b'\0' * (-len(P) % 4); head['layers'][k] = dict(at=a, n=len(v), tri=b, hard=len(h) * 3, soft=len(s) * 3, wide=int(len(v) >= 65536), **(dict(eyes=[{**q, 'c': [round(q['c'][i] * w.fit[0] + (w.fit[1] if i == 2 else 0), 4) for i in range(3)], 'R': round(q['R'] * w.fit[0], 4)} for q in e]) if e else {}), **(dict(cells=w.cells[k]) if k in w.cells else {}))
    J = json.dumps(head, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); os.makedirs(f'{out}/raw', exist_ok=True); open(f'{out}/raw/{name}.bin', 'wb').write(struct.pack('<II', 0x44334252, len(J)) + J + P); z = pack.pack(f'{out}/raw/{name}.bin', f'{out}/{name}.bin')[1]; print('SAVED', name, kind, round((len(J) + len(P)) / 1024), 'KB, packed', z // 1024, 'KB', {k: (len(q[0]), (len(q[1]) + len(q[2]))) for k, q in got.items()}, round(time.time() - t), 's', flush=True)

if __name__ == '__main__':
    import traceback; av = sys.argv[1:]; os.makedirs(av[0], exist_ok=True)
    for n in av[1:] or [n + '.body' for n in CAST]:
        try: save(n, av[0])
        except Exception: print('FAIL', n); traceback.print_exc()
