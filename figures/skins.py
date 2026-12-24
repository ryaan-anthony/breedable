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
    def calm(s, P): return step(.3, .95, s.face(P)) * (1 - .92 * s.bel(P))   # texture fades out over the face and belly
    def smooth(s, o, f, **k): push(o, np.zeros(len(verts(o))), f(verts(o))); return s.wear(o, s.mat('plain', **{**dict(rough=.42, coat=.3, crough=.2, sss=.2, ssc=.06, micro=((40., .08, .005),)), **k}))
    def lay(s, o, f, w, h, keep, shade=.25, **k):
        """Clean skin first, then courses of plates that start small beside the face and grow toward the back."""
        P = verts(o); q = s.calm(P)[:, None]; push(o, np.zeros(len(P)), f(P) * (1 - shade * q)); p, d, nn, kk = rows(o, w, h, rs=s.rs, **k); a = s.calm(p); ok = (keep(p) > .5) & (a > .22); return (p[ok], d[ok], nn[ok]), .45 + .55 * step(.2, .9, a[ok]), np.clip(f(p[ok]), 0, 1)
    def put(s, o, f, n=0, keep=None, comb=(0, .1, -1), size=1., soft=False, lid=False):
        part = 'body' if n >= 200000 else 'fine' if lid or (soft and size < .65) else 'limb'; s.rs = np.random.RandomState(7); near, bel = s.near, s.belly
        if part != 'body': s.near = s.belly = None
        tint(o, f); getattr(s, s.k)(o, f, part, 1. if part == 'body' else .6, keep or (lambda P: np.ones(len(P))), comb, soft, size); s.near, s.belly = near, bel; return o
    def wear(s, o, m): o.data.materials.clear(); o.data.materials.append(m); return o
    def mosaic(s, o, f, sp, m, h=.018, groove=.02, dark=.45, dome=.5, flat=True, extra=None, where=None):
        """Tiles that meet at grooves. Each tile takes one color, so markings break up along the tiles."""
        dense(o); C, Nn = scatter(o, sp, s.rs, where); P = verts(o); j, d, e = cells(P, C); w = np.array(sp(C) if callable(sp) else np.full(len(C), sp))[j]; r = np.clip(d / (w * .6), 0, 1); t = step(0, groove, e); H = t * (h * (w / .1) ** .5) * (1 - dome * r * r); c = np.clip(f(C) if flat else f(P)[:, :], 0, 1); c = c[j] if flat else c; c = c * (1 + s.rs.normal(0, .035, len(C)))[j][:, None]
        if extra: H, c = extra(P, C, j, d, e, w, H, c)
        c = c * (dark + (1 - dark) * t)[:, None]; q = step(.42, .55, s.calm(C))[j] * step(.02, .2, s.face(P)); push(o, H * q, c * q[:, None] + f(P) * (1 - q[:, None])); return s.wear(o, m)
    # -- armor and scales
    def tortoise(s, o, f, part, k, keep, comb, soft, size):
        shell = s.mat('a', rough=.34, coat=.45, crough=.18, micro=((26., .12, .01), (120., .12, .004))); lea = s.mat('b', rough=.62, sss=.15, micro=((70., .3, .006),))
        if part != 'body': return s.smooth(o, f)
        sp = lambda P: .3 + .2 * s.face(P)
        def rings(P, C, j, d, e, w, H, c):
            big = step(.2, .32, w); g = np.sin(e * 165 + 1.5 * np.sin(j * 7.)); H = H * (1 - big) + big * (step(0, .035, e) * .05 + .035 * step(.03, .2, e) + .002 * g * step(.02, .05, e)); ctr = step(.07, .17, e) * big; amber = np.array(lin('#ffdf7a')); rim = np.array(lin('#8a4a22')); c = c * (1 - .75 * (big * step(.1, .02, e))[:, None]) + rim * .75 * (big * step(.1, .02, e))[:, None]; c = c * (1 + .03 * g * big)[:, None]; return H, c * (1 - .4 * ctr[:, None]) + amber * .4 * ctr[:, None]
        return s.mosaic(o, f, sp, shell, .016, .016, .66, extra=rings)
    def croc(s, o, f, part, k, keep, comb, soft, size):
        m = s.mat('a', rough=.42, coat=.25, crough=.25, micro=((45., .3, .008), (140., .15, .003)))
        if part != 'body': return s.smooth(o, f)
        dense(o); h = .25 * k; p, d, nn, kk = rows(o, 0, h, 18, False); fa = s.face(p); big = fa > .62; C2, N2 = scatter(o, .13, s.rs, lambda P: (s.face(P) <= .66) * 1.) if s.near else (np.zeros((0, 3)), 0); C = np.vstack([p[big], C2]); B = np.vstack([np.cross(nn, d)[big], np.zeros_like(C2)]); D = np.vstack([d[big], np.zeros_like(C2)]); amp = np.concatenate([np.ones(big.sum()), np.zeros(len(C2))]) * (1 - .92 * s.bel(C)) * np.concatenate([(.35 + .65 * step(.97, .75, nn[:, 2]))[big] * (1. if part == 'body' else .45), np.ones(len(C2))]); P = verts(o); j, dd, e = cells(P, C); q = P - C[j]; v = (q * B[j]).sum(1) / k; u = (q * D[j]).sum(1) / h; a = amp[j]; t = step(0, .022 * k, e); keel = np.exp(-(v / .055) ** 2) * step(-.55, .3, u) * step(.56, .4, u); H = t * (.02 + .02 * a * step(0, .09, e) + .05 * a * keel) * k; c = np.clip(f(C), 0, 1)[j] * (1 + s.rs.normal(0, .035, len(C)))[j][:, None]; c = c * (.66 + .34 * t)[:, None]; hi = (.28 * a * keel)[:, None]; q_ = step(.42, .55, s.calm(C))[j] * step(.02, .2, s.face(P)); c = c * (1 - hi) + (c * .4 + .6) * hi; push(o, H * q_, c * q_[:, None] + f(P) * (1 - q_[:, None])); return s.wear(o, m)
    def snake(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s.smooth(o, f, rough=.28, coat=.6, crough=.1)
        m = s.mat('a', rough=.26, metal=.2, coat=.5, crough=.1, micro=(), irid=('#4fc4dc', '#7a6cf0')); dense(o); sd, sc, c = s.lay(o, f, .16, .09, keep); s.wear(o, s.smooth(o, lambda P: f(P) * (1 - .25 * s.calm(P)[:, None]), rough=.28, coat=.6, crough=.1).data.materials[0]); P = verts(o); b = s.bel(P); fr = (P[:, 2] / .15) % 1; push(o, b * .012 * (1 - fr) * step(0, .1, fr), f(P) * (1 - .25 * s.calm(P)[:, None] - .14 * (b * step(.14, .02, fr))[:, None]))
        plates(o, sd, .235, .09, lambda u: np.interp(u, [0, .5, 1], [.55, 1, .06]), lambda u, v: .004 + .022 * u ** 1.3 + .008 * (1 - v * v), lambda _, u, v, r: c * (.68 + .36 * min(1, u * 1.5)), m, scale=sc, nu=9, nv=7)
    def koi(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s.smooth(o, f, rough=.24, metal=.1, coat=.7, crough=.07)
        m = s.mat('a', rough=.26, metal=.25, coat=.7, crough=.07, micro=()); sd, sc, c = s.lay(o, f, .29, .19, keep, .15); s.wear(o, s.mat('plain', rough=.24, metal=.1, coat=.7, crough=.07, sss=.2, micro=()))
        plates(o, sd, .42, .185, lambda u: np.sqrt(np.clip(1 - (np.clip(u - .45, 0, 1) / .55) ** 2, .0004, 1)) * np.interp(u, [0, .3], [.75, 1]), lambda u, v: .003 + .034 * u + .012 * (1 - v * v), lambda _, u, v, r: (lambda e: c * (1 - e) + (c * .45 + .5) * e)(.7 * step(.84, 1., max(u, abs(v) * .92 * (u > .2)))) * (.68 + .34 * min(1, u * 1.25)), m, scale=sc, nu=13, nv=11)
    def armadillo(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body' or s.near is not None: return s.smooth(o, f, rough=.5, coat=.15, micro=((55., .16, .006),))
        m = s.mat('a', rough=.48, coat=.2, crough=.3, micro=((55., .16, .006),)); dense(o); P = verts(o); b = s.bel(P); fr = (P[:, 2] / .21) % 1; H = .06 * (1 - fr) ** 1.1 * step(0, .12, fr) * (1 - b); push(o, H, f(P) * (1 - (1 - b) * (.4 * step(.12, .0, fr) + .25 * step(.86, 1., fr)))[:, None]); return s.wear(o, m)
    def beads(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s.smooth(o, f, rough=.3, coat=.45, crough=.14)
        m = s.mat('a', rough=.3, coat=.45, crough=.14, sss=.15, micro=())
        def dome(P, C, j, d, e, w, H, c): r = np.clip(d / (w * .58), 0, 1); return np.sqrt(np.clip(1 - r * r, 0, 1)) * w * .3, c * (.6 + .4 * step(1., .72, r))[:, None]
        return s.mosaic(o, f, .125, m, extra=dome, groove=.004, dark=.8)
    def pangolin(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s.smooth(o, f)
        m = s.mat('a', rough=.4, coat=.3, crough=.2, micro=()); sd, sc, c = s.lay(o, f, .42, .27, keep, .2); s.wear(o, s.mat('plain', rough=.42, coat=.3, crough=.2, sss=.2, ssc=.06, micro=((40., .08, .005),))); tip = np.array(lin('#e9d2a4'))
        plates(o, sd, .6, .27, lambda u: np.interp(u, [0, .25, .5, .72, .88, 1], [.7, .95, 1, .82, .5, .06]), lambda u, v: .006 + .075 * u ** 1.2 + .02 * (1 - v * v), lambda _, u, v, r: (lambda e: c * (1 - e) + (c * .4 + tip * .6) * e)(.75 * step(.8, 1., max(u, .75 * u + .32 * abs(v)))) * (.62 + .4 * min(1, u * 1.3)), m, scale=sc, nu=13, nv=11)
    # -- feathers
    def owl(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s._short(o, f, .02 if part == 'fine' else .035, comb)
        m = s.mat('a', rough=.75, spec=.2, sheen=.25, mode='feather', micro=()); sd, sc, c = s.lay(o, f, .25, .17, lambda P: keep(P) * (s.face(P) > .55), .3, jitter=.12); s.wear(o, hide()); lite = c * .45 + np.array([.5, .43, .5])
        def col(_, u, v, r): e = .75 * step(.84, .92, u - .05 * v * v); b = .2 * step(.62, .82, u); x = c * (.7 + .35 * u) * (1 - b); return x * (1 - e) + lite * e
        plates(o, sd, .52, .175, lambda u: np.sqrt(np.clip(1 - (np.clip(u - .55, 0, 1) / .45) ** 2, .02, 1)) * np.interp(u, [0, .4], [.65, 1]), lambda u, v: .004 + .05 * u ** 1.5 + .022 * (1 - v * v) * (1 - .5 * u), col, m, scale=sc, nu=28, nv=9, turn=.07); return pelt(o, 170000, .045, lambda P: np.clip(f(P) * 1.03, 0, 1), lambda P: np.stack([P[:, 0] * .8, 0 * P[:, 0], P[:, 2] - I.FACEZ + .02], 1), .0015, lambda P: keep(P) * (1 - step(.4, .75, s.calm(P))), .1, .7, .2)
    def sunbird(s, o, f, part, k, keep, comb, soft, size):
        if part != 'body': return s._short(o, lambda P: s.plume_colors(P, norms(o)[:0], f(P), part), .02, comb)
        m = s.mat('a', rough=.3, metal=.4, coat=.25, crough=.15, irid=('#ffb03a', '#ff7a4c'), micro=()); sd, sc, c = s.lay(o, f, .17, .115, keep, .25, jitter=.08); c = s.plume_colors(sd[0], sd[2], c, part) * s.rs.uniform(.93, 1.07, (len(c), 1)); s.wear(o, hide())
        plates(o, sd, .29, .12, lambda u: np.sqrt(np.clip(1 - (np.clip(u - .4, 0, 1) / .6) ** 2, .0025, 1)) * np.interp(u, [0, .3], [.7, 1]), lambda u, v: .003 + .034 * u + .016 * (1 - v * v), lambda _, u, v, r: c * (.55 + .5 * u), m, scale=sc, nu=11, nv=9, turn=.05); return pelt(o, 130000, .03, lambda P: np.clip(f(P), 0, 1), comb, .0015, lambda P: keep(P) * (1 - step(.4, .75, s.calm(P))), .1, .7, .2)
    def plume_colors(s, p, nn, c, part):
        em, ru, tl = (np.array(lin(h)) for h in ('#19a86e', '#e8246e', '#1f8fc0')); mixc = lambda a, b, t: a * (1 - t[:, None]) + b * t[:, None]; n = s.rs.normal(0, .06, len(p))
        if part != 'body': return mixc(c, em, np.full(len(p), .8)) if p[:, 1].mean() < .3 and p[:, 2].mean() > 1.5 and np.ptp(p[:, 2]) > .35 else c
        if s.near is not None: t = step(.02, .42, p[:, 1] + n + .75 * step(.28, .8, nn[:, 2])); return mixc(mixc(c, em, t), tl, step(.6, 1., t) * step(.2, .7, p[:, 1]))
        z = p[:, 2]; hi = z.max(); c = mixc(c, em, step(.0, .45, p[:, 1] + n)); return mixc(c, ru, step(hi - .66, hi - .5, z + .5 * n - .75 * np.abs(p[:, 0]) ** 1.5) * step(.0, -.2, p[:, 1]))
    def _short(s, o, f, L, comb): s.wear(o, hide()); return pelt(o, 26000, L, lambda P: np.clip(f(P), 0, 1), comb, .0016, None, .12, .7, .2)
    # -- fur, fuzz and wool
    def moth(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part == 'fine': return s._short(o, f, .02, comb)
        pelt(o, 300000 if part == 'body' else 70000, (lambda P: .022 + .045 * s.face(P)) if part == 'body' else .04, lambda P: np.clip(f(P) * 1.25, 0, 1) ** .85, comb, .0023, keep, .14, .3, .3)
    def angora(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part == 'fine': return s._short(o, f, .02, comb)
        c = V(verts(o).mean(0)); out = lambda P: (P - np.array(c)) + np.array((0, 0, -.25)); L = (lambda P: .03 + .24 * s.face(P)) if part == 'body' else .13; pelt(o, 260000 if part == 'body' else 45000, L, lambda P: np.clip(f(P) * 1.04, 0, 1) ** .85, out, .00125, keep, .3, .22, .55)
    def wool(s, o, f, part, k, keep, comb, soft, size):
        s.wear(o, hide())
        if part != 'body': return s._short(o, f, .016 if part == 'fine' else .03, comb)
        p, nn = scatter(o, .085 if part == 'body' else .056, s.rs, lambda P: (s.face(P) > .22) * keep(P) + 1e-6); ok = (keep(p) > .5) & (s.calm(p) > .4); curls(o, p[ok], nn[ok], 56, .15 if part == 'body' else .1, .046 if part == 'body' else .03, f, .0019)
        if s.near is not None: pelt(o, 150000, .03, lambda P: np.clip(f(P), 0, 1), comb, .0016, lambda P: keep(P) * (1 - step(.4, .7, s.calm(P))), .12, .7, .2)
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
        m = s.mat('a', rough=.3, coat=.7, crough=.12, sss=.35, ssc=.08, micro=((30., .1, .006),))
        if part != 'body': return s.wear(o, m)
        dense(o); C, _ = scatter(o, .4, s.rs); P = verts(o); ok = (s.face(C) > .75) & (s.bel(C) < .1); C = C[ok]; D, j = cKDTree(C).query(P); R = (s.rs.uniform(.085, .125, len(C)) * (.6 + .4 * s.face(C)) * (1 if part == 'body' else .75))[j]; x = D / R; ring = step(.62, .78, x) * step(1.22, 1.06, x); core = step(.66, .5, x); halo = step(1.7, 1.2, x); c = f(P); ink, mid = np.array(lin('#2a3fb8')), np.array(lin('#ff5fa0')); c = c * (1 - .12 * halo[:, None]); c = c * (1 - .85 * core[:, None]) + mid * .85 * core[:, None]; c = c * (1 - .92 * ring[:, None]) + ink * .92 * ring[:, None]; C3, _ = scatter(o, .06, s.rs); j3, d3, e3 = cells(P, C3); pap = np.exp(-(d3 / .014) ** 2) * (1 - halo); push(o, .02 * step(1.3, .8, x) - .008 * core , c); return s.wear(o, m)
LIFT = dict(owl=.04, sunbird=.025, angora=.055, wool=.06, coat=.0, moth=.015)
def n_puff(o): P = verts(o); return P[:, 1].mean() > .2 and np.ptp(P[:, 2]) < 1.
