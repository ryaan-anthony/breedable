"""Eighteen living skins, one per species. Plates, scutes, beads and feathers are real geometry laid on the body,
so two scaled creatures differ in the shape, size, layout and finish of their scales, not only in color."""
from studio import *
from original import pelt, tint, hide, verts, lin, strand, _m
from scipy.spatial import cKDTree
import individuals as I

FLUFFY = ('owl', 'sunbird', 'moth', 'angora', 'wool', 'coat')
LABEL = dict(frog='Tree frog skin', tortoise='Tortoise shell', glass='Glass skin', croc='Crocodile scutes', snake='Keeled snake scales', wool='Curly wool', moth='Moth fuzz', koi='Koi scales', angora='Angora fluff', jelly='Moon jelly', slug='Sea slug fingers', owl='Barred owl feathers', armadillo='Armadillo bands', sunbird='Sunbird feathers', octopus='Ringed octopus skin', coat='Long silky coat', beads='Beaded lizard hide', pangolin='Pangolin plates')

# ---------------------------------------------------------------- materials
def surf(rough=.5, metal=0., coat=0., crough=.1, sss=0., ssc=.05, ssr=(1, .5, .35), film=0., sheen=0., trans=0., micro=((90., .15, .006),), mode=None, spec=.5, glow=0., irid=None, ior=1.45):
    m = bpy.data.materials.new('skin'); g = N(m); out = g.add('OutputMaterial'); c = g.add('Attribute', attribute_name='col').outputs['Color']; p = g.add('NewGeometry').outputs['Position']; mr = lambda v, a, b, c_=0., d=1.: g.add('MapRange', {0: v, 1: a, 2: b, 3: c_, 4: d}).outputs[0]
    P = {'Roughness': rough, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': crough, 'Subsurface Weight': sss, 'Subsurface Scale': ssc, 'Subsurface Radius': ssr, 'Specular IOR Level': spec, 'Transmission Weight': trans, 'IOR': ior}
    if film: P['Thin Film Thickness'] = film; P['Thin Film IOR'] = 1.5
    if irid:                                                  # the color swings as the surface turns away
        f = g.add('LayerWeight', {'Blend': .45}).outputs['Facing']; c = g.mix(mr(f, .12, .5), c, srgb(irid[0])) if False else g.mix(mr(f, .3, .62), c, g.mix(.72, c, srgb(irid[0]))); c = g.mix(mr(f, .62, .95), c, g.mix(.7, c, srgb(irid[1])))
    prev = None
    def bump(h, st, d):
        nonlocal prev; prev = g.add('Bump', {'Height': h, 'Strength': st, 'Distance': d, **({'Normal': prev} if prev else {})}).outputs[0]
    for sc, st, d in micro: bump(g.add('TexNoise', {'Vector': p, 'Scale': float(sc), 'Detail': 4.}).outputs[0], st, d)
    if mode in ('feather', 'horn', 'fish'):
        s = g.add('SeparateColor', {0: g.add('Attribute', attribute_name='q').outputs['Color']}).outputs; u, r = s[0], s[2]; v = g.math('ABSOLUTE', g.math('MULTIPLY', g.math('SUBTRACT', s[1], .5), 2.))
        if mode == 'feather':
            k = g.math('SUBTRACT', g.math('MULTIPLY', u, 17.), g.math('MULTIPLY', v, 7.)); barb = g.math('ABSOLUTE', g.math('SINE', g.math('MULTIPLY', k, 3.14159))); bump(barb, .4, .006); c = g.mix(g.math('MULTIPLY', g.math('SUBTRACT', 1., barb), .3), c, g.mix(1., c, (.45, .4, .42, 1), 'MULTIPLY')); 
            fr = g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: g.math('MULTIPLY', k, 1.3), 1: g.math('MULTIPLY', r, 37.), 2: 0.}).outputs[0], 'Scale': 1.6, 'Detail': 3.}).outputs[0]; e = g.math('MAXIMUM', v, mr(u, .72, 1.)); P['Alpha'] = g.math('LESS_THAN', e, g.math('ADD', .62, g.math('MULTIPLY', fr, .62)))
        if mode == 'horn': st = g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: g.math('MULTIPLY', u, 1.4), 1: g.math('MULTIPLY', s[1], 26.), 2: g.math('MULTIPLY', r, 50.)}).outputs[0], 'Scale': 1., 'Detail': 3.}).outputs[0]; bump(st, .7, .012); c = g.mix(mr(st, .55, .35, 0., .4), c, g.mix(1., c, (.4, .36, .42, 1), 'MULTIPLY')); gr = g.math('SINE', g.math('MULTIPLY', g.math('ADD', u, g.math('MULTIPLY', v, -.25)), 44.)); bump(gr, .18, .006)
        if mode == 'fish': bump(g.math('SINE', g.math('MULTIPLY', g.math('SQRT', g.math('ADD', g.math('POWER', u, 2.), g.math('MULTIPLY', g.math('POWER', v, 2.), .3))), 70.)), .16, .004)
    if glow: P['Emission Color'] = c; P['Emission Strength'] = glow
    if sheen: P['Sheen Weight'] = sheen; P['Sheen Roughness'] = .4; P['Sheen Tint'] = c
    b = g.add('BsdfPrincipled', {'Base Color': c, **P, **({'Normal': prev} if prev else {})}); g.l.new(b.outputs[0], out.inputs[0]); return m

# ---------------------------------------------------------------- measuring and placing
def norms(o): Q = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', Q); return Q.reshape(-1, 3)
def tree(o): bm = bmesh.new(); bm.from_mesh(o.data); t = BVHTree.FromBMesh(bm); bm.free(); return t
def dense(o, e=.0105):
    """Give the surface enough points to hold carved detail."""
    a = sum(p.area for p in o.data.polygons); k = math.sqrt(a / len(o.data.polygons))
    if k > e * 1.25: m = o.modifiers.new('d', 'SUBSURF'); m.levels = 2 if k > e * 2.6 else 1; bake(o)
    return o
def area(o):
    me = o.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); P = verts(o); a = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) / 6; w = np.zeros(len(P)); [np.add.at(w, T[:, i], a) for i in range(3)]; return w
def scatter(o, sp, rs, where=None, it=9):
    """Evenly spaced points; sp may vary over the body."""
    P = verts(o); w = area(o); s = sp(P) if callable(sp) else np.full(len(P), sp)
    if where is not None: w = w * where(P)
    d = w / s ** 2; n = max(4, int(d.sum() * 1.12)); C = P[rs.choice(len(P), n, p=d / d.sum(), replace=len(P) < n)]; ww = d / s ** 2
    for _ in range(it): j = cKDTree(C).query(P)[1]; W = np.bincount(j, ww, n) + 1e-12; C = np.stack([np.bincount(j, ww * P[:, k], n) / W for k in range(3)], 1)
    j = cKDTree(P).query(C)[1]; return P[j], norms(o)[j]
def rows(o, w, h, fixed=None, stagger=True, jitter=0., rs=None):
    """Courses from crown to feet, like shingles. Returns position, down direction, normal, row number."""
    T = tree(o); P = verts(o); lo, hi = P.min(0), P.max(0); c = V((lo + hi) / 2); R = float(np.linalg.norm(hi - lo)); NI, NJ = 150, 200; G = np.full((NI, NJ, 3), np.nan)
    for i, ph in enumerate(np.linspace(.015, pi - .03, NI)):
        for j in range(NJ):
            a = 2 * pi * j / NJ; d = V((math.sin(ph) * math.sin(a), math.sin(ph) * math.cos(a), math.cos(ph))); q = T.ray_cast(c + d * R, -d)[0]
            if q: G[i, j] = q
    for i in range(NI): b = np.isnan(G[i, :, 0]); G[i, b] = np.nanmean(G[i], 0) if not b.all() else G[i - 1, b]
    A = np.concatenate([[0], np.cumsum(np.percentile(np.linalg.norm(np.diff(G, axis=0), axis=2), 65, axis=1))]); out = []
    for k, s in enumerate(np.arange(h * .3, A[-1], h)):
        x = np.interp(s, A, np.arange(NI)); i = min(int(x), NI - 2); f = x - i; g = G[i] * (1 - f) + G[i + 1] * f; dn = G[min(i + 3, NI - 1)] - G[max(i - 3, 0)]; cl = np.vstack([g, g[:1]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(cl, axis=0), axis=1))]); n = fixed or max(3, round(L[-1] / w)); t = (np.arange(n) + (.5 * (k % 2) if stagger else .5)) / n * L[-1]
        if jitter: t = (t + rs.uniform(-1, 1, n) * jitter * w) % L[-1]
        q = np.stack([np.interp(t, L, cl[:, m]) for m in range(3)], 1); dcl = np.vstack([dn, dn[:1]]); d = np.stack([np.interp(t, L, dcl[:, m]) for m in range(3)], 1); out.append((q, d, np.full(n, k)))
    p, d = np.concatenate([a[0] for a in out]), np.concatenate([a[1] for a in out]); H = [T.find_nearest(V(q)) for q in p]; p = np.array([x[0] for x in H]); nn = np.array([x[1] for x in H]); d = d - nn * (d * nn).sum(1)[:, None]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; return p, d, nn, np.concatenate([a[2] for a in out])

def soup(X, F, C, Q, m):
    """One mesh from many small grids. X: (n, verts, 3)."""
    n, k = X.shape[:2]; f = (F[None] + np.arange(n)[:, None, None] * k).reshape(-1, F.shape[1]); me = bpy.data.meshes.new('plates'); me.vertices.add(n * k); me.vertices.foreach_set('co', X.reshape(-1).astype(np.float32)); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, F.shape[1], dtype=np.int32)); me.update(calc_edges=True)
    for nm, A in (('col', C), ('q', Q)): c = np.ones((n * k, 4), np.float32); c[:, :3] = A.reshape(-1, 3); me.attributes.new(nm, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel())
    me.shade_smooth(); return link(bpy.data.objects.new('plates', me), m)
def plates(o, seeds, L, W, wd, lift, col, m, scale=None, nu=9, nv=9, root=.3, rs=None, turn=0., hug=True):
    """Overlapping plates that follow the body. wd(u): half width. lift(u, v): height. col(C, u, v, r): color."""
    p, d, nn = seeds; n = len(p); T = tree(o); s = np.ones(n) if scale is None else scale; rs = rs or np.random.RandomState(2)
    if turn: b0 = np.cross(nn, d); a = rs.normal(0, turn, n)[:, None]; d = d * np.cos(a) + b0 * np.sin(a)
    b = np.cross(nn, d); u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); u, v = u.ravel(), v.ravel(); x = p[:, None] + d[:, None] * ((u - root) * L)[None, :, None] * s[:, None, None] + b[:, None] * (v * wd(u) * W)[None, :, None] * s[:, None, None]; h = lift(u, v)[None] * s[:, None]
    if hug: Y = x.reshape(-1, 3); H = [T.find_nearest(V(q)) for q in Y]; x = (np.array([q[0] for q in H]) ).reshape(n, -1, 3); nb = np.array([q[1] for q in H]).reshape(n, -1, 3); nb = nb * .5 + nn[:, None] * .5
    else: nb = nn[:, None]
    x = x + nb * h[..., None]; r = rs.rand(n); C = np.clip(np.stack([col(None, uu, vv, r) for uu, vv in zip(u, v)], 1), 0, 1); Q = np.stack([np.tile(u, (n, 1)), np.tile(v * .5 + .5, (n, 1)), np.tile(r[:, None], (1, len(u)))], 2); F = np.array([(i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1) for i in range(nu - 1) for j in range(nv - 1)]); return soup(x, F, C, Q, m)
def cells(P, C):
    """For each point: nearest seed, distance to it, distance to the cell wall."""
    D, J = cKDTree(C).query(P, k=min(6, len(C))); j = J[:, 0]; e = np.full(len(P), 9.)
    for k in range(1, J.shape[1]): q = C[J[:, k]] - C[j]; e = np.minimum(e, (D[:, k] ** 2 - D[:, 0] ** 2) / (2 * np.linalg.norm(q, axis=1) + 1e-9))
    return j, D[:, 0], e
def push(o, h, C):
    """Raise the skin by h and paint it."""
    P = verts(o) + norms(o) * h[:, None]; o.data.vertices.foreach_set('co', P.ravel()); a = o.data.attributes.get('col') or o.data.attributes.new('col', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(P), 4), np.float32); c[:, :3] = np.clip(C, 0, 1); a.data.foreach_set('color', c.ravel()); o.data.update(); return o
def fingers(o, p, nn, d, L, r, root, tip, m, bend=.5, nu=11, na=10):
    """Soft tapering fingers that grow out of the skin."""
    n = len(p); b = np.cross(nn, d); X, C = [], []
    for i in range(nu):
        u = i / (nu - 1); ax = p + nn * (L * u)[:, None] - d * (L * bend * u * u)[:, None]; rad = r * (1.25 - .55 * u + .25 * math.sin(u * pi)) * (math.sqrt(max(0, 1 - max(0, (u - .8) / .2) ** 2)) if u > .8 else 1)
        for k in range(na): a = 2 * pi * k / na; X.append(ax + (b * math.cos(a) + d * math.sin(a)) * rad[:, None]); C.append(root * (1 - step(.45, .85, u)) + tip * step(.45, .85, u))
    F = np.array([(i * na + k, i * na + (k + 1) % na, (i + 1) * na + (k + 1) % na, (i + 1) * na + k) for i in range(nu - 1) for k in range(na)]); X = np.stack(X, 1); return soup(X, F, np.stack(C, 1), np.zeros_like(X), m)
def curls(o, p, nn, n, L, r, f, rad=.0021):
    """Locks of wool: neighbouring hairs share one coil."""
    rs = np.random.RandomState(5); k = 15; t = np.linspace(0, 1, k); m = len(p); i = np.repeat(np.arange(m), n); a = rs.uniform(0, 6.28, m); hand = rs.choice((-1, 1), m); x = np.cross(nn, rs.normal(size=(m, 3))); x /= np.linalg.norm(x, axis=1)[:, None]; y = np.cross(nn, x); off = rs.normal(0, r * .3, (len(i), 3)); X = np.zeros((len(i), k, 3)); G = np.array([0, 0, -.45])
    for q, u in enumerate(t): w = a[i] + hand[i] * u * 15.; rr = r * (.35 + .75 * u); X[:, q] = p[i] + nn[i] * (L * (u - .35 * u * u))[..., None] + G * L * u * u + (x[i] * np.cos(w)[:, None] + y[i] * np.sin(w)[:, None]) * rr + off * (.5 + .6 * u)
    h = bpy.data.hair_curves.new('w'); h.add_curves([k] * len(i)); h.points.foreach_set('position', X.reshape(-1).astype(np.float32)); z = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); z.data.foreach_set('value', np.tile(np.linspace(1, .5, k) * rad, len(i)).astype(np.float32)); z = h.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); cc = np.ones((len(i), 4), np.float32); cc[:, :3] = (np.clip(f(p), 0, 1) ** .8 * rs.uniform(.72, 1.1, (m, 1)))[i] * rs.uniform(.86, 1.08, (len(i), 1)); z.data.foreach_set('color', np.clip(cc, 0, 1).ravel())
    if 'h' not in _m: _m['h'] = strand()
    return link(bpy.data.objects.new('w', h), _m['h'])

# ---------------------------------------------------------------- the skins
class Coat:
    """put() dresses one part of the body. Large parts get the full skin, small parts a finer version of it."""
    near = belly = None
    def __init__(s, kind): s.k = kind; s.m = {}; s.rs = np.random.RandomState(7)
    def mat(s, key, **k):
        if key not in s.m: s.m[key] = surf(**k)
        return s.m[key]
    def face(s, P): return np.ones(len(P)) if s.near is None else np.clip((s.near(P) - 1) / 2.6, 0, 1)   # 0 beside eyes and mouth, 1 away from them
    def bel(s, P): return np.zeros(len(P)) if s.belly is None else s.belly(P)
    def put(s, o, f, n=0, keep=None, comb=(0, .1, -1), size=1., soft=False, lid=False):
        part = 'body' if n >= 200000 else 'fine' if lid or (soft and size < .65) else 'limb'; s.rs = np.random.RandomState(7); near, bel = s.near, s.belly
        if part != 'body': s.near = s.belly = None
        tint(o, f); getattr(s, s.k)(o, f, part, 1. if part == 'body' else .6, keep or (lambda P: np.ones(len(P))), comb, soft, size); s.near, s.belly = near, bel; return o
    def wear(s, o, m): o.data.materials.clear(); o.data.materials.append(m); return o
    def mosaic(s, o, f, sp, m, h=.018, groove=.02, dark=.45, dome=.5, flat=True, extra=None, where=None):
        """Tiles that meet at grooves. Each tile takes one color, so markings break up along the tiles."""
        dense(o); C, Nn = scatter(o, sp, s.rs, where); P = verts(o); j, d, e = cells(P, C); w = np.array(sp(C) if callable(sp) else np.full(len(C), sp))[j]; r = np.clip(d / (w * .6), 0, 1); t = step(0, groove, e); H = t * (h * (w / .1) ** .5) * (1 - dome * r * r); c = np.clip(f(C) if flat else f(P)[:, :], 0, 1); c = c[j] if flat else c; c = c * (1 + s.rs.normal(0, .07, len(C)))[j][:, None]
        if extra: H, c = extra(P, C, j, d, e, w, H, c)
        c = c * (dark + (1 - dark) * t)[:, None]; H = H * (step(-.02, .3, s.face(P)) if s.near else 1.); push(o, H, c); return s.wear(o, m)
    # -- armor and scales
    def tortoise(s, o, f, part, k, keep, comb, soft, size):
        shell = s.mat('a', rough=.34, coat=.45, crough=.18, micro=((26., .12, .01), (120., .12, .004))); lea = s.mat('b', rough=.62, sss=.15, micro=((70., .3, .006),))
        if part != 'body': return s.mosaic(o, f, .075 if part == 'limb' else .035, lea, .014, .012, .6)
        sp = lambda P: .075 + .4 * step(.35, .95, s.face(P)) * (1 - .3 * s.bel(P))
        def rings(P, C, j, d, e, w, H, c):
            big = step(.2, .32, w); g = np.sin(e * 165 + 1.5 * np.sin(j * 7.)); H = H * (1 - big) + big * (step(0, .035, e) * .05 + .035 * step(.03, .2, e) + .0045 * g * step(.02, .05, e)); ctr = step(.07, .17, e) * big; amber = np.array(lin('#ffdf7a')); rim = np.array(lin('#8a4a22')); c = c * (1 - .85 * (big * step(.1, .02, e))[:, None]) + rim * .85 * (big * step(.1, .02, e))[:, None]; c = c * (1 + .1 * g * big)[:, None]; return H, c * (1 - .4 * ctr[:, None]) + amber * .4 * ctr[:, None]
        return s.mosaic(o, f, sp, shell, .016, .016, .4, extra=rings)
    def croc(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.42, coat=.25, crough=.25, micro=((45., .3, .008), (140., .15, .003)))
        if part == 'fine' or tuple(comb) == (0, 0, 1): return s.mosaic(o, f, .04 if part == 'fine' else .075, m, .016, .012, .5)
        dense(o); h = .2 * k; p, d, nn, kk = rows(o, 0, h, 24 if part == 'body' else 13, False); fa = s.face(p); big = fa > .62; C2, N2 = scatter(o, .078, s.rs, lambda P: (s.face(P) <= .66) * 1.) if s.near else (np.zeros((0, 3)), 0); C = np.vstack([p[big], C2]); B = np.vstack([np.cross(nn, d)[big], np.zeros_like(C2)]); D = np.vstack([d[big], np.zeros_like(C2)]); amp = np.concatenate([np.ones(big.sum()), np.zeros(len(C2))]) * (1 - .92 * s.bel(C)) * np.concatenate([(.35 + .65 * step(.97, .75, nn[:, 2]))[big] * (1. if part == 'body' else .45), np.ones(len(C2))]); P = verts(o); j, dd, e = cells(P, C); q = P - C[j]; v = (q * B[j]).sum(1) / k; u = (q * D[j]).sum(1) / h; a = amp[j]; t = step(0, .022 * k, e); keel = np.exp(-(v / .042) ** 2) * step(-.55, .3, u) * step(.56, .4, u); H = t * (.02 + .02 * a * step(0, .09, e) + .058 * a * keel) * k; c = np.clip(f(C), 0, 1)[j] * (1 + s.rs.normal(0, .08, len(C)))[j][:, None]; c = c * (.4 + .6 * t)[:, None]; hi = (.5 * a * keel)[:, None]; push(o, H, c * (1 - hi) + (c * .4 + .6) * hi * 1.); return s.wear(o, m)
    def snake(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.24, metal=.3, coat=.6, crough=.08, film=430., micro=((160., .08, .002),), irid=('#37c8d8', '#7a5cf0')); bm_ = s.mat('b', rough=.28, coat=.6, crough=.1, film=300., micro=((60., .06, .003),))
        if part == 'fine': return s.mosaic(o, f, .03, bm_, .01, .008, .6)
        dense(o); P = verts(o); b = s.bel(P); z = P[:, 2] / .105 + .35 * (P[:, 0] / .5) ** 2; fr = z % 1; H = b * (.02 * (1 - fr) ** .6 * step(0, .08, fr)); push(o, H, f(P) * (.35 * (1 - b) + b * (.55 + .45 * step(0, .16, fr)))[:, None]); s.wear(o, bm_); f1 = f
        for sc, sel in ((1., lambda q: s.face(q) > .42), (.55, lambda q: (s.face(q) <= .46))):
            if sc < 1 and s.near is None: continue
            q = sc * max(k, .7); p, d, nn, kk = rows(o, .115 * q, .064 * q); ok = (keep(p) > .5) & sel(p) & (s.bel(p) < .5); c = np.clip(f1(p[ok]), 0, 1); c = c * s.rs.uniform(.85, 1.12, (len(c), 1)); plates(o, (p[ok], d[ok], nn[ok]), .175 * q, .066 * q, lambda u: np.interp(u, [0, .5, 1], [.55, 1, .06]), lambda u, v: (.004 + .02 * u ** 1.3 + .010 * np.exp(-(v / .16) ** 2) * u ** .5 * (1 - u ** 6)) * q, lambda _, u, v, r: c * (.42 + .62 * min(1, u * 1.5)) * (1 - .35 * (abs(v) > .9)) + .16 * math.exp(-(v / .14) ** 2) * u, m, nu=8, nv=7)
    def koi(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.2, metal=.42, coat=.8, crough=.05, mode='fish', micro=((200., .05, .001),)); wet = s.mat('b', rough=.22, metal=.12, coat=.8, crough=.06, sss=.2, micro=((40., .06, .004),))
        push(o, np.zeros(len(verts(o))), f(verts(o)) * (1. if part == 'fine' else .8)); s.wear(o, wet)
        if part == 'fine' or (soft and part == 'limb'): return
        for sc, sel in ((1., lambda q: s.face(q) > .5), (.6, lambda q: s.face(q) <= .54)):
            if sc < 1 and s.near is None: continue
            q = sc * k; p, d, nn, kk = rows(o, .2 * q, .125 * q); ok = (keep(p) > .5) & sel(p) & (s.face(p) > .1); c = np.clip(f(p[ok]), 0, 1); c = c * s.rs.uniform(.9, 1.15, (len(c), 1)); plates(o, (p[ok], d[ok], nn[ok]), .29 * q, .128 * q, lambda u: np.sqrt(np.clip(1 - (np.clip(u - .45, 0, 1) / .55) ** 2, .0004, 1)) * np.interp(u, [0, .3], [.75, 1]), lambda u, v: (.003 + .03 * u + .012 * (1 - v * v) * np.sin(u * 3)) * q, lambda _, u, v, r: (lambda e: c * (1 - e) + (c * .25 + np.array([.78, .74, .62])) * e)(step(.8, 1., max(u, abs(v) * .92 * (u > .2)))) * (.38 + .62 * min(1, u * 1.25)), m, nu=11, nv=11)
    def armadillo(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.46, coat=.2, crough=.3, micro=((55., .25, .006),)); lea = s.mat('b', rough=.6, sss=.2, micro=((60., .35, .006), (18., .1, .01)))
        if part == 'fine': return s.wear(push(o, np.zeros(len(verts(o))), f(verts(o))), lea)
        if part == 'limb': return s.mosaic(o, f, .062, m, .014, .012, .5)
        if s.near is not None: return s.mosaic(o, f, lambda P: .05 + .1 * step(.1, .9, s.face(P)), m, .026, .018, .42, .35, flat=False)
        dense(o); P0 = verts(o); T_ = .165; p, d, nn, kk = rows(o, .088, .0825); C = p; j, dd, e = cells(P0, C); b = s.bel(P0); z = (P0[:, 2] + .12 * P0[:, 1] ** 2 * 0) / T_; fr = z % 1; t = step(0, .014, e); band = (.045 * (1 - fr) ** 1.2 * step(0, .1, fr)) * (1 - b); H = band + t * .012 * (1 - .6 * b); c = np.clip(f(C), 0, 1)[j] * (1 + s.rs.normal(0, .06, len(C)))[j][:, None]; c = c * (.5 + .5 * t)[:, None] * (1 - .6 * (1 - b) * step(.14, .0, fr) - .45 * (1 - b) * step(.86, 1., fr))[:, None]; push(o, H, c); return s.wear(o, m)
    def beads(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.26, coat=.5, crough=.12, sss=.12, micro=((110., .08, .002),)); sp = (lambda P: .05 + .042 * s.face(P)) if part == 'body' else .062 if part == 'limb' else .032
        def dome(P, C, j, d, e, w, H, c): r = np.clip(d / (w * .56), 0, 1); return np.sqrt(np.clip(1 - r * r, 0, 1)) * w * .42, c * (.3 + .7 * step(1., .72, r))[:, None]
        return s.mosaic(o, f, sp, m, extra=dome, groove=.004, dark=.55)
    def pangolin(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.36, coat=.35, crough=.2, mode='horn', micro=((70., .1, .003),)); lea = s.mat('b', rough=.6, sss=.15, micro=((50., .35, .007),)); push(o, np.zeros(len(verts(o))), f(verts(o)) * (1. if part == 'fine' else .75 + .25 * s.bel(verts(o)))[:, None] if part != 'fine' else f(verts(o))); s.wear(o, lea)
        if part == 'fine': return
        for sc, sel in ((1., lambda q: s.face(q) > .72), (.42, lambda q: s.face(q) <= .76)):
            if sc < 1 and s.near is None: continue
            q = sc * (k if part == 'body' else .5); p, d, nn, kk = rows(o, .33 * q, .19 * q); ok = (keep(p) > .5) & sel(p) & (s.bel(p) < .35); c = np.clip(f(p[ok]), 0, 1) * s.rs.uniform(.85, 1.2, (ok.sum(), 1)); tip = np.array(lin('#e9d2a4')); plates(o, (p[ok], d[ok], nn[ok]), .5 * q, .215 * q, lambda u: np.interp(u, [0, .25, .5, .72, .88, 1], [.7, .95, 1, .8, .45, .03]), lambda u, v: (.006 + .085 * u ** 1.2 + .022 * (1 - v * v)) * q, lambda _, u, v, r: (lambda e: c * (1 - e) + (c * .3 + tip * .7) * e)(step(.62, 1., max(u, .75 * u + .32 * abs(v)))) * (.35 + .65 * min(1, u * 1.3)), m, nu=12, nv=11, turn=.05)
    # -- feathers
    def owl(s, o, f, part, k, keep, comb, soft, size):
        if part == 'fine': return s._short(o, f, .02, comb)
        m = s.mat('a', rough=.75, spec=.2, sheen=.25, mode='feather', micro=((200., .05, .002),)); push(o, np.zeros(len(verts(o))), f(verts(o)) * .6); s.wear(o, hide())
        q = max(k, .62); p, d, nn, kk = rows(o, .17 * q, .115 * q, jitter=.22, rs=s.rs); ok = (keep(p) > .5) & (s.face(p) > .55); c = np.clip(f(p[ok]), 0, 1) * s.rs.uniform(.8, 1.2, (ok.sum(), 1)); lite = c * .25 + np.array([.72, .62, .7]); dk = c * np.array([.2, .16, .3])
        def col(_, u, v, r): w = u - .05 * v * v; bar = step(.70, .74, w) * step(.86, .82, w); b2 = step(.46, .5, w) * step(.62, .58, w); e = step(.88, .93, w); x = c * (.55 + .5 * u); x = x * (1 - .8 * max(bar, b2)) + dk * .8 * max(bar, b2); return x * (1 - e) + lite * e
        sc_ = .62 + .38 * step(.55, 1., s.face(p[ok])); plates(o, (p[ok], d[ok], nn[ok]), .46 * q, .125 * q, lambda u: np.sin(np.clip(u ** .8 * .9 + .1, 0, 1) * pi) ** .5 * .96 + .04, lambda u, v: (.004 + .055 * u ** 1.6 + .022 * (1 - v * v) * (1 - .5 * u)) * q, col, m, scale=sc_, nu=30, nv=9, turn=.13)
        if s.near is not None: pelt(o, 150000, lambda P: .025 + .05 * s.face(P), lambda P: np.clip(f(P) * 1.05, 0, 1), lambda P: np.stack([P[:, 0] * .8, -.0 * P[:, 0], P[:, 2] - I.FACEZ + .02], 1), .0015, lambda P: keep(P) * (s.face(P) < .7), .1, .7, .25)
    def sunbird(s, o, f, part, k, keep, comb, soft, size):
        if part == 'fine': return s._short(o, f, .012, comb)
        m = s.mat('a', rough=.26, metal=.55, coat=.3, crough=.12, mode='fish', irid=('#ffb03a', '#ff5a3c'), micro=((200., .05, .002),)); push(o, np.zeros(len(verts(o))), f(verts(o)) * .5); s.wear(o, hide())
        for sc, sel in ((1., lambda q: s.face(q) > .4), (.6, lambda q: s.face(q) <= .46)):
            if sc < 1 and s.near is None: continue
            q = sc * max(k, .75); p, d, nn, kk = rows(o, .112 * q, .07 * q, jitter=.12, rs=s.rs); ok = (keep(p) > .5) & sel(p); c = np.clip(f(p[ok]) * 1.15, 0, 1); c = s.plume_colors(p[ok], nn[ok], c, part) * s.rs.uniform(.8, 1.15, (ok.sum(), 1)); plates(o, (p[ok], d[ok], nn[ok]), .2 * q, .082 * q, lambda u: np.sqrt(np.clip(1 - (np.clip(u - .4, 0, 1) / .6) ** 2, .0025, 1)) * np.interp(u, [0, .3], [.7, 1]), lambda u, v: (.003 + .034 * u + .016 * (1 - v * v)) * q, lambda _, u, v, r: c * (.22 + .85 * u) + .12 * step(.8, 1., u), m, nu=11, nv=9, turn=.09)
    def plume_colors(s, p, nn, c, part):
        em, ru, tl = (np.array(lin(h)) for h in ('#19a86e', '#e8246e', '#1f8fc0')); mixc = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]; n = s.rs.normal(0, .06, len(p))
        if part != 'body': return mixc(c, em, np.full(len(p), .8)) if p[:, 1].mean() < .3 and p[:, 2].mean() > 1.3 else c
        if s.near is not None: t = step(.02, .42, p[:, 1] + n + .75 * step(.28, .8, nn[:, 2])); return mixc(mixc(c, em, t), tl, step(.6, 1., t) * step(.2, .7, p[:, 1]))
        z = p[:, 2]; hi = z.max(); c = mixc(c, em, step(.0, .45, p[:, 1] + n)); return mixc(c, ru, step(hi - .66, hi - .5, z + .5 * n - .75 * np.abs(p[:, 0]) ** 1.5) * step(.0, -.2, p[:, 1]))
    def _short(s, o, f, L, comb): s.wear(o, hide()); return pelt(o, 26000, L, lambda P: np.clip(f(P), 0, 1), comb, .0016, None, .12, .7, .2)
    # -- fur, fuzz and wool
    def moth(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part == 'limb' and abs(comb[0]) == 1:                 # powdery wings
            m = s.mat('a', rough=.55, sheen=.6, micro=((200., .05, .002),)); p, d, nn, kk = rows(o, .036, .026, jitter=.2, rs=s.rs); c = np.clip(f(p), 0, 1); r_ = np.linalg.norm(p - p.mean(0), axis=1); r_ = r_ / r_.max(); ring = step(.12, .05, np.abs(r_ - .42))[:, None]; c = c * (1 - ring * .75) + np.array(lin('#ffe9c4')) * ring * .75; c = c * s.rs.uniform(.75, 1.2, (len(c), 1)); return plates(o, (p, d, nn), .062, .022, lambda u: np.interp(u, [0, .7, .9, 1], [.6, 1, .95, .6]), lambda u, v: .003 + .013 * u, lambda _, u, v, r: c * (.6 + .5 * u), m, nu=4, nv=3)
        if part == 'fine': return s._short(o, f, .02, comb)
        face = lambda P: .025 + .05 * s.face(P); pelt(o, 170000 if part == 'body' else 40000, face if part == 'body' else .06, lambda P: np.clip(f(P) * s.rs.uniform(.7, 1.12, (len(P), 1)), 0, 1), comb, .0034, keep, .16, .28, .5)
    def angora(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part == 'fine': return s._short(o, f, .02, comb)
        c = V(verts(o).mean(0)); out = lambda P: (P - np.array(c)) + np.array((0, 0, -.25)); L = (lambda P: .03 + .24 * s.face(P)) if part == 'body' else .13; pelt(o, 260000 if part == 'body' else 45000, L, lambda P: np.clip(f(P) * 1.04, 0, 1) ** .85, out, .00125, keep, .3, .22, .55)
    def wool(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part == 'fine': return s._short(o, f, .016, comb)
        p, nn = scatter(o, .066 if part == 'body' else .056, s.rs, lambda P: (s.face(P) > .22) * keep(P) + 1e-6); ok = (keep(p) > .5) & (s.face(p) > .22); curls(o, p[ok], nn[ok], 56, .15 if part == 'body' else .1, .036 if part == 'body' else .03, f, .0019)
        if s.near is not None: pelt(o, 70000, .022, lambda P: np.clip(f(P), 0, 1), comb, .0016, lambda P: keep(P) * (s.face(P) < .34), .12, .7, .2)
    def coat(s, o, f, part, k, keep, comb, soft, size): return I.Hide('shaggy').put(o, f, 200000 if part == 'body' else 40000, keep, comb, size, soft)
    # -- soft skins
    def frog(s, o, f, part, k, keep, comb, soft, size):
        if 'a' not in s.m: s.m['a'] = I.Hide('dewy').m
        return s.wear(o, s.m['a'])
    def glass(s, o, f, part, k, keep, comb, soft, size): return s.wear(o, s.mat('b', rough=.12, coat=1., crough=.02, sss=1., ssc=.2, micro=((6., .12, .02),)) if part == 'fine' and size == .5 else s.mat('a', rough=.05, coat=1., crough=.02, sss=1., ssc=.6, ssr=(1, .7, .7), trans=.78, ior=1.18, glow=.2, micro=((5., .16, .03),)))
    def jelly(s, o, f, part, k, keep, comb, soft, size):
        if 'j' not in s.m: q = I.Hide('jelly'); s.m['j'], s.m['l'] = q.m, q.lid
        if part == 'fine' and size == .5: return s.wear(o, s.m['l'])
        if part == 'body':                                       # a glowing net of canals under the surface
            dense(o); C, _ = scatter(o, lambda P: .14 + .16 * s.face(P), s.rs); P = verts(o); j, d, e = cells(P, C); vein = step(.016, .002, e) * step(.15, .6, s.face(P)) * (1 - .8 * s.bel(P)); c = f(P); g = np.array(lin('#ffd2f0')); push(o, 0 * e, c * (1 - .38 * vein[:, None]) + g * .38 * vein[:, None])
        return s.wear(o, s.m['j'])
    def slug(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.18, coat=.9, crough=.05, sss=.55, ssc=.12, micro=((14., .18, .02), (70., .06, .004)))
        if part == 'fine': return s.wear(o, m)
        P0 = verts(o); s.wear(o, m)
        if part == 'body': where = lambda P: ((P[:, 1] > -.12) | (P[:, 2] > np.percentile(P0[:, 2], 93))) * (s.bel(P) < .2) * 1. + 1e-9
        elif n_puff(o): where = lambda P: np.ones(len(P))
        else: return
        p, nn = scatter(o, .15 if part == 'body' else .12, s.rs, where); ok = where(p) > .5; p, nn = p[ok], nn[ok]; up = np.array((0, 0, -1.)); d = up - nn * (nn @ up)[:, None]; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-6; r = s.rs.uniform(.8, 1.2, len(p)); fingers(o, p, nn, d, .3 * r * (1 if part == 'body' else .6), .04 * r * (1 if part == 'body' else .8), np.clip(f(p), 0, 1), np.array(lin('#ffe07a')), s.mat('t', rough=.2, coat=.8, crough=.05, sss=.8, ssc=.12, glow=.08, micro=()))
    def octopus(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.3, coat=.7, crough=.12, sss=.35, ssc=.08, micro=((30., .22, .01), (95., .2, .005)))
        if part == 'fine': return s.wear(o, m)
        dense(o); C, _ = scatter(o, (lambda P: .16 + .19 * s.face(P)) if part == 'body' else .19, s.rs); P = verts(o); ok = (s.face(C) > .3) & (s.bel(C) < .3); C = C[ok]; D, j = cKDTree(C).query(P); R = (s.rs.uniform(.055, .1, len(C)) * (.6 + .4 * s.face(C)) * (1 if part == 'body' else .75))[j]; x = D / R; ring = step(.62, .78, x) * step(1.22, 1.06, x); core = step(.66, .5, x); halo = step(1.7, 1.2, x); c = f(P); ink, mid = np.array(lin('#2a3fb8')), np.array(lin('#ff5fa0')); c = c * (1 - .28 * halo[:, None]); c = c * (1 - .85 * core[:, None]) + mid * .85 * core[:, None]; c = c * (1 - .92 * ring[:, None]) + ink * .92 * ring[:, None]; C3, _ = scatter(o, .06, s.rs); j3, d3, e3 = cells(P, C3); pap = np.exp(-(d3 / .014) ** 2) * (1 - halo); push(o, .02 * step(1.3, .8, x) - .008 * core + .016 * pap, c * (1 + .25 * pap)[:, None]); return s.wear(o, m)
LIFT = dict(owl=.05, pangolin=.045, koi=.03, sunbird=.025, snake=.02, beads=.03, croc=.012, tortoise=.008, armadillo=.012, angora=.055, wool=.06, coat=.0, moth=.02)
def n_puff(o): P = verts(o); return P[:, 1].mean() > .2 and np.ptp(P[:, 2]) < 1.
