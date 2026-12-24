"""The original playable cast, re-rendered: same shapes and eyes, with real fur, fluff, feathers and light."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from living import plume, place, sheet, grad, spline
import living, studio
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cast.json')))
B = lambda p: V((p[0], -p[2], p[1]))                       # the playable is y-up, facing +z
lin = lambda h: np.array(srgb(h)[:3])
def caps(P, p):                                              # distance from points to one shape
    a, b = np.array(B(p['a'])), np.array(B(p['b'])); Q = P.copy()
    if p['pair']: Q[:, 0] = np.abs(Q[:, 0])
    d = b - a; t = np.clip(((Q - a) @ d) / max(d @ d, 1e-9), 0, 1); return np.linalg.norm(Q - a - t[:, None] * d, axis=1) - (p['r0'] + (p['r1'] - p['r0']) * t)
def solid(prims, M, vox=.016, smooth=8):
    bm = bmesh.new()
    for p in prims:
        for s in ((1, -1) if p['pair'] else (1,)):
            a, b, n = (V((q.x * s, q.y, q.z)) for q in (B(p['a']), B(p['b']), B(p['n']).normalized())); f = p['flat']; k = max(2, int((a - b).length / (min(p['r0'], p['r1']) * .3 + .008)))
            for i in range(k + 1):
                t = i / k; r = p['r0'] + (p['r1'] - p['r0']) * t; S = Matrix.Identity(3); [S[u].__setitem__(v, S[u][v] - (1 - f) * n[u] * n[v]) for u in range(3) for v in range(3)]
                bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=M @ Matrix.Translation(a.lerp(b, t)) @ (S * r).to_4x4())
    o = mesh(bm); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox
    if smooth: q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = smooth
    return bake(o)
def verts(o): P = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); return P.reshape(-1, 3)
def tint(o, f): c = np.ones((len(o.data.vertices), 4), np.float32); c[:, :3] = f(verts(o)); a = o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', c.ravel()); return o
_m = {}
def hide():
    m = bpy.data.materials.new('hide'); g = N(m); out = g.add('OutputMaterial'); b = g.add('BsdfPrincipled', {'Roughness': .8, 'Base Color': g.add('Attribute', attribute_name='col').outputs['Color']}); g.l.new(b.outputs[0], out.inputs[0]); return m
def strand():
    m = bpy.data.materials.new('strand'); g = N(m); out = g.add('OutputMaterial'); h = g.add('HairInfo'); c = g.add('Attribute', attribute_name='col').outputs['Color']; k = g.math('ADD', .84, g.math('MULTIPLY', h.outputs['Random'], .3)); k = g.math('MULTIPLY', k, g.math('ADD', .74, g.math('MULTIPLY', h.outputs['Intercept'], .42))); hs = g.add('HueSaturation', {'Color': c, 'Value': k, 'Saturation': 1.06}).outputs[0]
    b = g.add('BsdfPrincipled', {'Base Color': hs, 'Roughness': .55, 'Specular IOR Level': .25, 'Emission Color': hs, 'Emission Strength': .12}); t = g.add('BsdfTranslucent', {'Color': hs}); x = g.add('MixShader', {0: .38}); g.l.new(b.outputs[0], x.inputs[1]); g.l.new(t.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], out.inputs[0]); return m
def pelt(o, n, L, col, comb, rad=.0021, keep=None, curl=.12, lie=.8, clump=.35):
    """Fine fur. Every hair takes the colour of the skin where it grows."""
    if 'h' not in _m: _m['h'] = strand()
    me = o.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); P = verts(o); Q = np.empty(len(P) * 3); me.vertices.foreach_get('normal', Q); Q = Q.reshape(-1, 3); ctr = P[T].mean(1); ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1)
    if keep is not None: ar = ar * np.clip(keep(ctr), 0, 1)
    i = np.random.choice(len(T), n, p=ar / ar.sum()); w = np.random.dirichlet((1, 1, 1), n); p = (P[T[i]] * w[..., None]).sum(1); q = (Q[T[i]] * w[..., None]).sum(1); q /= np.linalg.norm(q, axis=1)[:, None]
    c = comb(p) if callable(comb) else np.tile(np.array(comb, float), (n, 1)); c = c - q * (c * q).sum(1)[:, None]; c /= np.linalg.norm(c, axis=1)[:, None] + 1e-6; LL = (L(p) if callable(L) else np.full(n, L)) * np.random.uniform(.7, 1.08, n)
    # Neighbouring hairs drift together into small locks.
    cs = .055; cell = np.floor(p / cs).astype(int); H = lambda k: np.modf(np.sin(cell @ np.array([127.1, 311.7, 74.7]) + k * 19.19) * 43758.5453)[0]; lock = np.stack([H(1), H(2), H(3)], 1); j = np.random.normal(0, curl, (n, 3)) + lock * clump * .5; K_ = 6; X = np.zeros((n, K_, 3))
    for k in range(K_): s = k / (K_ - 1); X[:, k] = p + (q * (s * (1 - lie * .55 * s)) + c * (lie * s ** 1.5) + j * (s ** 1.6)) * LL[:, None]
    h = bpy.data.hair_curves.new('f'); h.add_curves([K_] * n); h.points.foreach_set('position', X.reshape(-1).astype(np.float32)); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(np.array([1, 1, .92, .75, .5, .12]) * rad, n).astype(np.float32)); a = h.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); cc = np.ones((n, 4), np.float32); cc[:, :3] = np.clip(col(p), 0, 1) ** .74; a.data.foreach_set('color', cc.ravel()); return link(bpy.data.objects.new('f', h), _m['h'])

def iris(col, light, moon=False):
    """The original eye: a big dark pupil in a deep rim, with light pooling at the bottom of the iris."""
    m = bpy.data.materials.new('iris'); g = N(m); out = g.add('OutputMaterial'); s = g.add('SeparateXYZ', {0: g.add('TexCoord').outputs['Object']}); x, y, z = s.outputs; r = g.math('SQRT', g.math('ADD', g.math('POWER', x, 2.), g.math('POWER', y, 2.))); an = g.math('ARCTAN2', y, x)
    fib = g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: g.math('MULTIPLY', g.math('COSINE', an), 7.), 1: g.math('MULTIPLY', g.math('SINE', an), 7.), 2: g.math('MULTIPLY', r, 1.6)}).outputs[0], 'Scale': 2.6, 'Detail': 5.}).outputs[0]
    mr = lambda v, a, b, c=0., d=1.: g.add('MapRange', {0: v, 1: a, 2: b, 3: c, 4: d}).outputs[0]
    c = g.mix(mr(fib, .35, .68), srgb(col), srgb(light)); pool = g.math('MULTIPLY', mr(y, .12, -.62), mr(r, .4, .62)); c = g.mix(g.math('MULTIPLY', pool, .85), c, srgb(light)); c = g.mix(g.math('MULTIPLY', mr(y, .1, .7), .75), c, tuple(v * .16 for v in srgb(col)[:3]) + (1,)); c = g.mix(mr(r, .7, .87), c, (.004, .003, .004, 1)); c = g.mix(mr(r, .5, .555, 1., 0.), c, (.002, .0015, .003, 1))
    c = g.mix(mr(r, .895, .93), c, (.86, .84, .82, 1)); c = g.mix(g.math('MULTIPLY', mr(y, .3, .95), .8), c, (.02, .015, .02, 1)) if False else c
    b = g.add('BsdfPrincipled', {'Base Color': c, 'Roughness': .3, 'Coat Weight': .7, 'Coat Roughness': .02, 'Coat IOR': 1.3, 'Specular IOR Level': .15, 'Emission Color': c, 'Emission Strength': .42}); g.l.new(b.outputs[0], out.inputs[0]); return m
def eyes_on(R, M, gaze, col, light, lid=0, scale=1.):
    m = iris(col, light); hi = mat('#ffffff', emit='#ffffff', power=3.); soft = mat('#ffffff', emit='#dfefff', power=1.1); dark = mat('#140c10', rough=.25, coat=.6)
    for q in (1, -1):
        e = B(R['eye']); p = M @ V((e.x * q, e.y, e.z)); r = R['er'] * scale; fwd = (M.to_3x3() @ V((.2 * q, -1, -.0))).normalized(); d = (fwd * .62 + (gaze - p).normalized() * .38).normalized(); X = (M.to_3x3() @ V((0, 0, 1))).cross(d); F = Matrix.Translation(p) @ frame(d, X); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=48, radius=1); mesh(bm, m).matrix_world = F @ Matrix.Scale(r, 4)
        for a, b, k, mm in ((-.3, .36, .215, hi), (.3, -.36, .1, hi), (-.02, .52, .06, soft), (.4, .12, .05, soft)): w = math.sqrt(1 - a * a - b * b); h = ball((0, 0, 0), 1, mm, 4); h.matrix_world = F @ Matrix.Translation(V((a, b, w)) * r * 1.002) @ frame((a, b, w)) @ Matrix.Diagonal((r * k, r * k, r * .03, 1))
        # A soft dark rim seats the eye; it thickens along the top like the original.
        ring = [F @ (V((math.cos(t), math.sin(t), 0)).normalized() * r * .965 + V((0, 0, r * (.27 - .05 * math.sin(t))))) for t in np.linspace(0, 2 * pi, 48, False)]; tube(ring, [r * (.05 + .055 * max(0, math.sin(t)) ** 1.5) for t in np.linspace(0, 2 * pi, 48, False)], dark, 6, cyc=True)
def patch(S, M, f, m, n=20, lift=.006):
    """A thin shape laid on the face. f(u, v) gives x and height in head space."""
    def g(u, v): x, z = f(u, v); o = M @ V((x, -3, z)); d = M.to_3x3() @ V((0, 1, 0)); p, k = S.ray(o, d); return (p + k * lift) if p else M @ V((x, -.6, z))
    return sheet(g, m, n, n, .004)

def build(name, c1, c2=None, ink=None, pat=None, iris_=('#5a2c12', '#e08a3c'), tail='puff', roll=0., nod=0., grin=0, ruff=None, pale=None, seed=1, bg='#faf5ee'):
    reset(); _m.clear(); np.random.seed(seed); random.seed(seed); d = D[name]; P0, R = d['P'], d['R']; rig = name[:3]; s = R['s']; base = lin(c1); sec = lin(c2) if c2 else None; pal = lin(pale) if pale else base * .25 + np.array((.75, .7, .62)); two = sec if sec is not None else pal; inkc = lin(ink) if ink else None
    hc = B(R['h']); neck = hc + V((0, .05, -.8 * s)); az = -30; cam = V((math.sin(math.radians(30)) * 11, -math.cos(math.radians(30)) * 11, 2.2)); HM = Matrix.Translation(neck) @ Matrix.Rotation(math.radians(roll), 4, 'Y') @ Matrix.Rotation(math.radians(nod), 4, 'X') @ Matrix.Translation(-neck); HI = np.array(HM.inverted()); I = Matrix(); inv = lambda P: P @ HI[:3, :3].T + HI[:3, 3]
    grp = lambda *g, mats=(0, 1): [p for p in P0 if p['grp'] in g and p['mat'] in mats]; bp, hp = grp('body'), grp('head'); mz, be, ey, er = (np.array(B(R[k][:3])) for k in ('muzzle', 'belly', 'eye', 'eye')); er = R['er']; rs = np.random.RandomState(seed)
    body, hd = solid(bp, I), solid(hp, HM, .014, 9)
    # Markings are planned on the surface, mirrored like a real animal's.
    marks = []; hv = verts(hd); bv = verts(body)
    if pat in ('spots', 'stars', 'swirls'):
        for src, inh, cnt in ((bv, 0, 60), (inv(hv), 1, 34)):
            for v in src[rs.permutation(len(src))[:cnt * 12]]:
                r = rs.uniform(.045, .085) * (1.35 if pat == 'swirls' else 1.15 if pat == 'stars' else 1)
                if v[0] < .03 or any(k[1] == inh and np.linalg.norm(k[0] - v) < k[2] + r + .055 for k in marks): continue
                if inh and (np.linalg.norm(v - ey) < er * 1.5 + r or v[1] < hc.y - .42 * s): continue
                if not inh and (v[2] < .2 or np.linalg.norm((v - be) * (1, .8, .9)) < R['belly'][3] * 1.1): continue
                marks.append((v, inh, r, rs.uniform(0, 6.28)))
                if sum(k[1] == inh for k in marks) >= cnt: break
    def paint(P, inh):
        q = P.copy(); q[:, 0] = np.abs(q[:, 0]); C = np.tile(base, (len(P), 1)); z = P[:, 2]; C = C * (.86 + .2 * step(.1, 1.7, z))[:, None]; n = noise(P[::1], 3.) if len(P) < 40000 else np.zeros(len(P)); C *= (1 + .07 * n)[:, None]; mk = np.zeros(len(P))
        for v, h, r, a in marks:
            if h != inh: continue
            D_ = q - v; dist = np.linalg.norm(D_, axis=1); near = dist < r * 1.6
            if not near.any(): continue
            nn = v - (np.array(hc) if inh else np.array((0, 0, v[2] * .7 + .15))); nn = nn / np.linalg.norm(nn); t1 = np.cross(nn, (0.1, .2, 1)); t1 /= np.linalg.norm(t1); t2 = np.cross(nn, t1); th = np.arctan2(D_[near] @ t1, D_[near] @ t2) + a; k = dist[near]
            if pat == 'spots': m = step(1.1, .85, k / r)
            elif pat == 'stars': kk = np.abs((th / 1.2566) % 1 - .5) * 2; m = step(.012, -.012, k - r * (.4 + .68 * kk ** 2.2))
            else: m = step(.55, .75, np.abs(((th / 6.2832 + k / r * 1.9) % 1) - .5) * 2) * step(1.05, .92, k / r)
            mk[near] = np.maximum(mk[near], m)
        if pat == 'stripes': w = np.sin(P[:, 2] * 15 + np.abs(P[:, 0]) * 6 + P[:, 1] * 5 + 1.2 * np.sin(P[:, 1] * 6)); back = step(-.1, .28, P[:, 1] - (hc.y if inh else 0)) if not inh else step(-.25, .1, P[:, 1] - hc.y) + step(.55, .7, (P[:, 2] - hc.z) / s) * (np.abs(P[:, 0]) < .3 * s); mk = step(.5, .72, w) * np.clip(back, 0, 1)
        if inkc is not None and mk.any(): C = C * (1 - mk[:, None]) + inkc * mk[:, None]
        if inh:
            m = step(1.14, .9, np.linalg.norm((q - mz) * (.84, .9, 1.), axis=1) / R['muzzle'][3]); C = C * (1 - m[:, None]) + (pal if sec is None or True else sec) * m[:, None]
            b = np.linalg.norm((q - ey - np.array((.02 * s, .04, .56 * s))) / (.075 * s, .3, .05 * s), axis=1); m = step(1.35, .6, b) * .75; C = C * (1 - m[:, None]) + pal * m[:, None]                         # little brow spots
            b = np.linalg.norm((q - ey - np.array((.2 * s, .02, -.47 * s))) / (.2 * s, .3, .14 * s), axis=1); m = step(1.25, .3, b) * .5; C = C * (1 - m[:, None]) + lin('#ff7d86') * m[:, None]
        else:
            m = step(1.16, .86, np.linalg.norm((q - be) * (1, .85, .84), axis=1) / R['belly'][3]); C = C * (1 - m[:, None]) + pal * m[:, None]; a = np.min([caps(P, p) for p in bp if p['mat'] == 0], 0); sk = [caps(P, p) for p in bp if p['mat'] == 1]
            if sk: m = step(-.03, .035, a - np.min(sk, 0)); C = C * (1 - m[:, None]) + two * m[:, None]
        return np.clip(C, 0, 1)
    fb = lambda P: paint(P, 0); fh = lambda P: paint(inv(P), 1); H = hide(); [tint(o, f).data.materials.append(H) for o, f in ((body, fb), (hd, fh))]
    def face(P): q = inv(P); q[:, 0] = np.abs(q[:, 0]); return q
    nz = np.array(B(R['nose'])); my = R['mouth'][0]
    def lh(P): q = face(P); e = np.linalg.norm(q - ey, axis=1); f = .02 + .03 * step(.0, .5, (q[:, 1] - hc.y + .7 * s) / s) + .06 * step(.62 * s, .95 * s, q[:, 0]) * step(.0, -.4 * s, q[:, 2] - hc.z) * step(-.6 * s, -.2 * s, q[:, 1] - hc.y); return f * step(er * .98, er * 1.3, e) + .004
    def kh(P): q = face(P); mo = (np.abs(q[:, 0]) < (.2 if grin else .0) * s) & (np.abs(q[:, 2] - my + .07 * s * grin) < .13 * s) & (q[:, 1] < hc.y - .7 * s); return (np.linalg.norm(q - ey, axis=1) > er * .97) * (np.linalg.norm(q - nz, axis=1) > .05) * ~mo
    def ch(P): q = face(P); o = q - np.array(((.0, hc.y - 1.0 * s, hc.z - .15 * s))); o[:, 0] = np.where(inv(P)[:, 0] < 0, -o[:, 0], o[:, 0]); o = o * (1, .9, .75) + (0, .25, -.02); return o @ np.array(HM.to_3x3()).T
    pelt(hd, 230000, lh, fh, ch, keep=kh); pelt(body, 230000, lambda P: .045 + .015 * step(.3, .6, P[:, 2]), fb, (0, .35, -1))
    # Chest fluff, and a full ruff where the leaf collar and stones used to be.
    ru = lin(ruff) if ruff else pal
    if rig == 'Fer': pelt(body, 46000, .2, lambda P: np.tile(ru, (len(P), 1)) * (.9 + .1 * step(.4, .8, P[:, 2]))[:, None], lambda P: (P - np.array((0, -.3, .9))) * (1, 1, .2) + (0, 0, -.18), .0024, lambda P: step(.55, .62, P[:, 2]) * step(.84, .77, P[:, 2]) * step(.02, -.12, P[:, 1]), .1, .95, .7)
    elif rig == 'Peb': pelt(body, 26000, .13, lambda P: np.tile(ru, (len(P), 1)), lambda P: (P - np.array((0, -.1, .95))) * (1, 1, .2) + (0, 0, -.3), .0023, lambda P: step(.66, .73, P[:, 2]) * step(.92, .85, P[:, 2]) * step(.1, -.08, P[:, 1]) * step(.33, .24, np.abs(P[:, 0])), .1, .85, .7)
    else:
        pf = solid([p for p in P0 if p['mat'] == 10], I, .02, 4); ff = lambda P: np.tile(ru, (len(P), 1)) * (.8 + .22 * step(.4, 1.15, P[:, 2]))[:, None]; tint(pf, ff).data.materials.append(H); pelt(pf, 150000, .085, ff, lambda P: np.stack([np.sin(P[:, 1] * 23 + P[:, 2] * 11), np.sin(P[:, 2] * 21 + 1), np.cos(P[:, 0] * 25)], 1), .0024, None, .4, .55, 1.3)
    # Ears
    eo = [p for p in P0 if p['grp'] == 'ear' and p['mat'] != 11]; ei = [p for p in P0 if p['mat'] == 11 and p['grp'] == 'ear']
    if eo:
        o = solid(eo, HM, .012, 4); tipz = verts(o)[:, 2].max(); lo = verts(o)[:, 2].min(); dk = base * .5 if sec is None else sec
        fe = lambda P: (lambda m: np.tile(base, (len(P), 1)) * (1 - m[:, None]) + dk * m[:, None])(step(.66, .9, (P[:, 2] - lo) / (tipz - lo)) if name not in ('Pebbycub', 'Fernypaw') else np.zeros(len(P))); tint(o, fe).data.materials.append(H); pelt(o, 80000, .035, fe, lambda P: (P - np.array(HM @ hc)) * (1, .3, 1), .002)
    if ei: o = solid(ei, HM, .011, 3); pk = lin('#ffb3a6') * .55 + pal * .45; f = lambda P: np.tile(pk, (len(P), 1)); tint(o, f).data.materials.append(H); pelt(o, 42000, .03, f, lambda P: (P - np.array(HM @ hc)) * (1, .3, 1), .0018)
    # Horns keep their ridges; antlers get velvet.
    cr = [p for p in P0 if p['grp'] == 'crest']; hn = [p for p in cr if p['mat'] == 2]
    if hn:
        if name == 'Cloudypuff': q0 = dict(hn[0]); q0.update(a=[.5 * s, hc.z + .55 * s, .02], b=hn[0]['a'], r0=hn[0]['r0'] * .95, r1=hn[0]['r0']); hn = [q0] + hn
        o = solid(hn, HM, .009, 4)
        if 'Fernyfrond' == name or 'Pebbypip' == name: vc = lin('#c98f5e'); f = lambda P: np.tile(vc, (len(P), 1)) * (.75 + .5 * step(1.6, 2.2, P[:, 2]))[:, None]; tint(o, f).data.materials.append(H); pelt(o, 60000, .014, f, (0, 0, 1), .0016)
        else: carve(o, lambda P, Q: (.007 * np.sin((inv(P)[:, 2] * 1.15 + inv(P)[:, 1] * -1.0 + np.abs(inv(P)[:, 0]) * .5) * 85), step(.5, -.3, np.sin((inv(P)[:, 2] * 1.15 - inv(P)[:, 1] + np.abs(inv(P)[:, 0]) * .5) * 85))), ('m1',)); o.data.materials.append(mat('#f2dcb2', rough=.38, sss=.25, coat=.25, masks=[('m1', '#c99a62', {})]))
    else:
        t = HM @ B(R['top']); pelt(hd, 5200, .24, lambda P: np.tile(two if sec is not None else pal, (len(P), 1)), lambda P: (P - np.array(t)) * (1.1, .4, 0) + (.35, -.75, .5), .0026, lambda P: step(.11, .05, np.linalg.norm((P - np.array(t) - (0, .02, 0)) * (1, .8, .3), axis=1)), .12, .75, .9)
    # Wings
    if name == 'Cloudykit':
        W = [grad([(0, c1), (.5, a), (1, b)], 0, rough=.55, coat=0, sss=.3) for a, b in ((c1, '#ffd9d2'), ('#ffb0ae', '#fff1ea'))]
        for q in (1, -1):
            r0 = V((.36 * q, .26, .98))
            for row, (n, L, wd) in enumerate(((8, .82, .1), (7, .56, .095), (6, .34, .08))):
                for i in range(n): u = i / (n - 1); a = 1.05 - 1.5 * u; dd = V((q * math.cos(a), .28 + .1 * u, math.sin(a))).normalized(); place(plume(W[row > 0], L * (1 - .32 * u), wd, .12, .15, .8), r0 + V((q * .2 * (1 - u) * (1 - row * .2), -.012 * row - .01 * u, .1 * (1 - u) - .03 * u)), dd, (q * .25, -1, .1))
    if name == 'Cloudymoth':
        for q in (1, -1):
            for (rt, tp, w, st) in ((V((.3 * q, .22, .92)), V((1.12 * q, .42, 1.5)), .36, [(0, c1), (.45, '#c49bea'), (.75, '#f3e6ff'), (1, '#ffc4dc')]), (V((.3 * q, .24, .78)), V((.95 * q, .42, .5)), .26, [(0, c1), (.6, '#e4c8fb'), (1, '#ffd3e2')])):
                dv = tp - rt; F = frame(dv, V((0, -1, 0)).cross(dv)); x = F.to_3x3() @ V((1, 0, 0)); y = F.to_3x3() @ V((0, 1, 0)); o = sheet(lambda u, v: rt + dv * u * 1.0 + x * ((v * 2 - 1) * w * math.sin(pi * min(1, u ** 1.15 * .8 + .1)) ** .8) + y * .06 * math.sin(pi * u), grad(st, .06, rough=.6, coat=0, ribs=8), 40, 40, .03); c = rt + dv * .66 + y * .075
                for rr, h_, l_ in ((.13, '#ffe7a8', 0), (.085, '#6b3fb0', .008), (.04, '#ffffff', .016)): e = ball((0, 0, 0), 1, mat(h_, rough=.6), 4); e.matrix_world = Matrix.Translation(c + y * l_) @ F @ Matrix.Diagonal((rr * w * 2.6, .012, rr * w * 3.1, 1))
    if name == 'Cloudypuff': o = solid(grp('wing'), I, .014, 5); f = lambda P: np.tile(two, (len(P), 1)); tint(o, f).data.materials.append(H); pelt(o, 70000, .06, f, lambda P: P * (1, .4, 0) + (0, 0, .1), .0022)
    # Tail
    tb = B(R['tail']); fl = lambda c: (lambda P: np.tile(c, (len(P), 1)))
    if tail == 'puff': o = ball(tb + V((-.06, .16, .1)), .15, None); f = fl(pal if sec is None else two); tint(o, f).data.materials.append(H); pelt(o, 42000, .16, f, lambda P: P - np.array(tb), .0024, None, .22, .3, .8)
    if tail in ('brush', 'ringed'):
        L = spline([tb + V((0, -.1, 0)), tb + V((-.1, .3, .05)), tb + V((-.38, .5, .38)), tb + V((-.42, .42, .85)), tb + V((-.2, .3, 1.08))], 30); rr = lambda t: .06 + .17 * math.sin(pi * t ** .8) ** .8; bm = bmesh.new(); [bmesh.ops.create_icosphere(bm, subdivisions=3, radius=rr(i / 30), matrix=Matrix.Translation(p)) for i, p in enumerate(L)]; o = mesh(bm); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .02; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = 5; bake(o); A = np.array([tuple(p) for p in L]); idx = lambda P: np.linalg.norm(P[:, None] - A[None], axis=2).argmin(1); tg = np.gradient(A, axis=0)
        def f(P): t = idx(P) / 30 + .02 * np.random.rand(len(P)); m = step(.66, .74, t) if tail == 'brush' else step(-.15, .15, np.sin(t * 26)); return base * (1 - m[:, None]) + (pal if tail == 'brush' else two) * m[:, None]
        tint(o, f).data.materials.append(H); pelt(o, 130000, .12, f, lambda P: tg[idx(P)], .0023, None, .14, .85, .7)
    # Face
    S = Skin(hd); eyes_on(R, HM, cam, *iris_); n0 = HM @ B(R['nose']); nm = mat('#2c1518', rough=.22, coat=.7, sss=.1, bump=((160, .12),)); k = s / .46
    o = clay([('e', (.024 * k, 0, .008), (.034 * k, .026 * k, .026 * k), 'm'), ('e', (0, -.004, -.014), (.026 * k, .024 * k, .022 * k))], nm, vox=.005, smooth=3); o.matrix_world = Matrix.Translation(n0 + HM.to_3x3() @ V((0, -.012, 0))) @ HM.to_3x3().to_4x4(); [ball(n0 + HM.to_3x3() @ V((.021 * k * q, -.036 * k, -.002)), (.007 * k, .006, .005 * k), mat('#080304'), 3) for q in (1, -1)]
    ln = mat('#3a1a1c', rough=.5); lift = .028
    def on(x, z): p, m_ = S.ray(HM @ V((x, -3, z)), HM.to_3x3() @ V((0, 1, 0))); return p + m_ * lift if p else None
    z0 = R['nose'][1] - .03 * k; w = .15 * k; dp = my - .005
    if grin:
        h = .125 * k; patch(S, HM, lambda u, v: ((v * 2 - 1) * w * .84 * math.sqrt(max(0, 1 - u ** 2.2)), dp - .002 - u * h - .012 * (1 - u) * abs(math.sin((v * 2 - 1) * pi))), mat('#6b1626', rough=.45), 26, .012); patch(S, HM, lambda u, v: ((v * 2 - 1) * w * .5 * math.sqrt(max(0, 1 - (u * 2 - 1) ** 2)), dp - h * .72 + (u - .5) * h * .5), mat('#ff8790', rough=.3, sss=.4, coat=.4), 16, .02)
    pts = [on(x, dp - .022 * k * abs(math.sin(x / w * pi)) + .03 * k * (abs(x) / w) ** 3) for x in np.linspace(-w, w, 33)]; pts = [p for p in pts if p]; tube(pts, [.0065 * k * (.45 + .55 * math.sin(pi * i / (len(pts) - 1))) for i in range(len(pts))], ln, 4); pts = [p for p in (on(0, z) for z in np.linspace(z0, dp, 6)) if p]; tube(pts, .005 * k, ln, 4) if len(pts) > 2 else None
    wh = mat('#fff8ee', rough=.4)
    for q in (1, -1):
        for j in (-1, 0, 1): a = on(.11 * k * q, dp + .045 * k + j * .022 * k); a and tube([a, a + HM.to_3x3() @ V((.17 * q, -.05, .02 + j * .05)), a + HM.to_3x3() @ V((.33 * q, -.02, -.01 + j * .11))], [.0032, .0022, .0007], wh, 3)
    allv = np.concatenate([np.array([o.matrix_world @ V(c) for c in o.bound_box]) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVES')]); top = allv[:, 2].max() + .05; a = math.radians(az); xs = allv @ np.array((math.cos(a), -math.sin(a), 0)); mid = (xs.max() + xs.min()) / 2; fh_ = max(top * 1.17, (xs.max() - xs.min()) * 1.1); return dict(look=float(top * .47), dist=float(fh_ * 135 / 36), az=az, el=7, tint=bg)
CAST = dict(
    Pebbybun=dict(bg='#f6ebda', c1='#dd8250', pale='#ffeed6', iris_=('#5a2a10', '#e8923c'), roll=7, tail='puff'),
    Pebbycub=dict(bg='#fdf0d2', c1='#6fb6ea', c2='#ffdc7a', pale='#fff0c8', ink='#3a78c8', pat='spots', iris_=('#4a2a9a', '#b48aff'), roll=-6, grin=1, tail='puff'),
    Pebbypip=dict(bg='#dfeef2', c1='#ff8f3f', c2='#ffd968', pale='#fff2cf', iris_=('#2f6a24', '#a8e05a'), roll=8, tail='brush'),
    Cloudymoth=dict(bg='#eadcf5', c1='#a883dc', c2='#f1e8ff', pale='#fbf4ff', ruff='#ffffff', iris_=('#1f3f9a', '#6fc0ff'), roll=-7, grin=1, tail='puff'),
    Cloudykit=dict(bg='#fbdfd8', c1='#f7939a', c2='#ffe3d6', pale='#fff1ea', ruff='#fffaf4', iris_=('#1c6a5c', '#5fe0b8'), roll=6, tail='brush'),
    Cloudypuff=dict(bg='#d5e8f7', c1='#6db9ea', c2='#eaf7ff', pale='#f8fdff', ruff='#ffffff', iris_=('#5a2c12', '#eaa04a'), roll=-8, grin=1, tail='puff'),
    Fernykit=dict(bg='#f9ecd2', c1='#f2a62c', c2='#fff6ea', pale='#fffaf0', ruff='#fff6ea', ink='#a8622c', pat='stripes', iris_=('#5a2a10', '#f0a040'), roll=8, tail='brush'),
    Fernypaw=dict(bg='#e0e5f7', c1='#6472c4', c2='#ffaea6', pale='#cdd6ff', ruff='#ffb9ae', ink='#fff3c4', pat='stars', iris_=('#1f58a8', '#7fd8ff'), roll=-7, tail='ringed'),
    Fernyfrond=dict(bg='#e6f0d4', c1='#7cb858', c2='#ffe08a', pale='#fff6d2', ruff='#fff0b8', ink='#e6f5c0', pat='swirls', iris_=('#7a3a10', '#ffb648'), roll=6, tail='puff'))
if __name__ == '__main__':
    import time, traceback
    out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for n in sys.argv[4:] or CAST:
        t = time.time()
        try: k = build(n, **CAST[n]); shoot(f'{out}/{n}.png', size, spp, **k); print('DONE', n, round(time.time() - t), flush=True)
        except Exception: print('FAIL', n); traceback.print_exc()
