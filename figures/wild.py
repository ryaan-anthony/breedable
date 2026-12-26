"""A creature workshop. Each species is sculpted from soft parts, then given eyes, a mouth and one simple skin.
w.e ellipsoid, w.p path of balls, w.web membrane, w.blade flat ear/fin/feather, w.horn, w.beak, w.eye, w.mouth, w.nose."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skins import *
from skins import surf, _m
import individuals as I
from mathutils import Euler
A = lambda *q: np.array(q, float)
_srgb = srgb
def srgb(h): h = h.lstrip('#'); return _srgb(''.join(c * 2 for c in h) if len(h) == 3 else h)
lin = lambda h: np.array(srgb(h)[:3])
_ico = {}
def ico(n):
    if n not in _ico:
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); bm.verts.ensure_lookup_table(); _ico[n] = (np.array([v.co[:] for v in bm.verts]), np.array([[v.index for v in f.verts] for f in bm.faces])); bm.free()
    return _ico[n]
def raw(X, F, m=None):
    me = bpy.data.meshes.new('o'); me.vertices.add(len(X)); me.vertices.foreach_set('co', X.reshape(-1).astype(np.float32)); k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); return link(bpy.data.objects.new('o', me), m)
def cat(P, n):
    """Smooth curve through points; works for any number of columns."""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 1 - 1e-9, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def blobs(C, R, rot=None):
    """Balls and ellipsoids as one soup of triangles."""
    X, F, n = [], [], 0
    for c, r in zip(C, np.broadcast_to(np.asarray(R, float).reshape(len(R), -1), (len(C), 3)) if np.ndim(R) else np.full((len(C), 3), R)):
        v, f = ico(5 if max(r) > .55 else 4 if max(r) > .2 else 3 if max(r) > .07 else 2); q = v * r; q = q @ rot.T if rot is not None else q; X.append(q + c); F.append(f + n); n += len(v)
    return np.concatenate(X), np.concatenate(F)
def fuse(S, vox=.013, sm=10, m=None):
    n = 0; Fs = []
    for X, F in S: Fs.append(F + n); n += len(X)
    o = raw(np.concatenate([s[0] for s in S]), np.concatenate(Fs), m); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox
    if sm: q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = sm
    return bake(o)
rotm = lambda r: np.array(Euler([math.radians(a) for a in r]).to_matrix())
mir = lambda p: np.asarray(p, float) * (-1, 1, 1)

def iris2(ri, rp, shape, cols, white, glow):
    """Iris with fibres and a pool of light. The pupil can be round, slit, wide, wavy, notched or crossed."""
    m = bpy.data.materials.new('iris'); g = N(m); out = g.add('OutputMaterial'); s = g.add('SeparateXYZ', {0: g.add('TexCoord').outputs['Object']}); u = g.math('DIVIDE', s.outputs[0], ri); v = g.math('DIVIDE', s.outputs[1], ri); M = g.math; ab = lambda q: M('ABSOLUTE', q); sq = lambda a, b: M('SQRT', M('ADD', M('POWER', a, 2.), M('POWER', b, 2.))); mr = lambda q, a, b, c=0., d=1.: g.add('MapRange', {0: q, 1: a, 2: b, 3: c, 4: d}).outputs[0]
    au, av = ab(u), ab(v); r = sq(u, v); k = rp / ri
    pd = dict(round=lambda: r, slit=lambda: sq(M('MULTIPLY', au, 3.4), M('MULTIPLY', av, .62)), cat=lambda: M('ADD', M('MULTIPLY', au, 1.9), M('MULTIPLY', M('POWER', av, 2.), .75)), wide=lambda: M('POWER', M('ADD', M('POWER', M('MULTIPLY', au, .68), 4.), M('POWER', M('MULTIPLY', av, 1.9), 4.)), .25),
        wave=lambda: M('MAXIMUM', M('MULTIPLY', au, .62), M('MULTIPLY', ab(M('SUBTRACT', v, M('MULTIPLY', M('COSINE', M('MULTIPLY', u, 7.5)), .17))), 2.7)), gecko=lambda: M('MAXIMUM', M('MULTIPLY', av, .6), M('ADD', M('MULTIPLY', au, 3.2), M('MULTIPLY', M('COSINE', M('MULTIPLY', v, 17.)), .16))),
        cross=lambda: M('MINIMUM', M('MAXIMUM', M('MULTIPLY', au, .7), M('MULTIPLY', av, 2.6)), M('MAXIMUM', M('MULTIPLY', av, .7), M('MULTIPLY', au, 2.6))), key=lambda: M('MINIMUM', sq(u, M('ADD', v, -.12)), sq(M('MULTIPLY', au, 3.6), M('ADD', M('MULTIPLY', v, .75), .22))))[shape]()
    an = M('ARCTAN2', v, u); fib = g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: M('MULTIPLY', M('COSINE', an), 9.), 1: M('MULTIPLY', M('SINE', an), 9.), 2: M('MULTIPLY', r, 2.)}).outputs[0], 'Scale': 1., 'Detail': 5.}).outputs[0]
    rim, mid, lite = (srgb(c) for c in cols); c = g.ramp(r, [(0, lite), (min(.9, k + .1), lite), (.72, mid), (.97, rim)]); c = g.mix(M('MULTIPLY', mr(fib, .42, .68), .55), c, lite); c = g.mix(mr(r, .78, 1.), c, rim); d = M('ADD', M('MULTIPLY', u, .5), M('MULTIPLY', v, -.87)); pool = M('MULTIPLY', mr(d, 0., .8), mr(r, 1., .6)); c = g.mix(M('MULTIPLY', pool, .65), c, lite); em = M('ADD', .12 + glow, M('MULTIPLY', pool, .55)); pu = mr(pd, k, k * 1.07 + .012, 1., 0.); pu = M('MULTIPLY', pu, mr(r, .97, .9)); c = g.mix(pu, c, (.0012, .0008, .001, 1)); wh = mr(r, .985, 1.05); c = g.mix(wh, c, srgb(white)); em = M('MULTIPLY', em, M('SUBTRACT', 1., pu)); em = M('MULTIPLY', em, M('SUBTRACT', 1., M('MULTIPLY', wh, .85)))
    b = g.add('BsdfPrincipled', {'Base Color': c, 'Roughness': .45, 'Specular IOR Level': .2, 'Emission Color': c, 'Emission Strength': em, 'Normal': g.add('Bump', {'Height': fib, 'Strength': .4, 'Distance': .01}).outputs[0]}); g.l.new(b.outputs[0], out.inputs[0]); return m
def facets(c1, c2, R):
    m = bpy.data.materials.new('facets'); g = N(m); out = g.add('OutputMaterial'); p = g.add('TexCoord').outputs['Object']; v = g.add('TexVoronoi', {'Vector': p, 'Scale': 9. / R, 'Randomness': .15}).outputs[0]; f = g.add('LayerWeight', {'Blend': .5}).outputs['Facing']; c = g.mix(f, srgb(c1), srgb(c2)); d = g.math('MULTIPLY', v, 9.) if False else v; c = g.mix(g.add('MapRange', {0: d, 1: .45, 2: .75}).outputs[0], c, g.mix(1., c, (.35, .3, .4, 1), 'MULTIPLY')); b = g.add('BsdfPrincipled', {'Base Color': c, 'Roughness': .12, 'Metallic': .25, 'Coat Weight': 1., 'Coat Roughness': .03, 'Emission Color': c, 'Emission Strength': .12, 'Normal': g.add('Bump', {'Height': v, 'Strength': .4, 'Distance': .01}, invert=True).outputs[0]}); g.l.new(b.outputs[0], out.inputs[0]); return m

EYES = dict(brown=('#120705', '#5a2a14', '#b87838'), amber=('#2a1204', '#b0651a', '#ffc04a'), gold=('#4a2a04', '#e0a020', '#ffe27a'), green=('#0f1c08', '#4c7a1c', '#c4e860'), blue=('#081428', '#2458a8', '#7cc4f8'), ice=('#1c3a52', '#8cc4e0', '#e4f8ff'), red=('#2c0408', '#b8202c', '#ff7a5c'), pink=('#4a0c2c', '#d84c8c', '#ffb4d4'), violet=('#160a2c', '#5a34a8', '#b89cf8'), teal=('#04201f', '#14746c', '#64e4cc'), orange=('#3a1002', '#e0601a', '#ffb050'), black=('#080608', '#1c1420', '#5a4a6a'), grey=('#14161c', '#5c6470', '#b8c4d0'), white=('#4a5468', '#c8d4e4', '#ffffff'), lime=('#2a3a04', '#a8d020', '#eaff80'))
SMOOTH = dict(skin=dict(rough=.42, coat=.3, crough=.2, sss=.25, ssc=.06, micro=((40., .08, .005),)), wet=dict(rough=.18, coat=.9, crough=.05, sss=.4, ssc=.1, micro=((18., .1, .01),)), matte=dict(rough=.75, sss=.2, sheen=.3, micro=((70., .12, .004),)), glass=dict(rough=.05, coat=1., crough=.02, sss=1., ssc=.6, ssr=(1, .7, .7), trans=.8, ior=1.18, glow=.2, micro=((5., .14, .03),)), jelly=dict(rough=.1, coat=1., crough=.03, sss=1., ssc=.45, ssr=(1, .5, .55), trans=.3, ior=1.3, glow=.22, micro=((6., .12, .02),)), shell=dict(rough=.16, metal=.15, coat=1., crough=.03, micro=()), pearl=dict(rough=.2, metal=.3, coat=.8, crough=.06, film=380., micro=((30., .05, .004),)), rubber=dict(rough=.33, coat=.15, crough=.3, sss=.12, micro=((90., .1, .003),)))
BEAK = dict(   # stations: forward, height, half width, half height
    cone=([(-.08, .02, .15, .12), (.12, .02, .1, .085), (.3, -.02, .02, .02)], [(-.08, -.07, .11, .06), (.1, -.07, .07, .045), (.23, -.06, .015, .015)]), stub=([(-.06, .02, .12, .09), (.08, .02, .08, .065), (.17, -.03, .02, .03)], [(-.06, -.06, .08, .05), (.09, -.07, .03, .03)]),
    hook=([(-.12, .05, .2, .2), (.12, .06, .17, .17), (.28, -.05, .1, .13), (.33, -.22, .03, .06)], [(-.1, -.15, .15, .1), (.1, -.17, .11, .08), (.18, -.16, .05, .05)]), duck=([(-.08, .04, .16, .09), (.15, -.01, .15, .05), (.36, -.01, .2, .04), (.44, -.01, .15, .03)], [(-.08, -.06, .13, .05), (.2, -.08, .13, .03), (.38, -.075, .16, .025)]),
    wide=([(-.12, .03, .34, .1), (.06, .03, .3, .08), (.2, -.02, .16, .05), (.27, -.05, .04, .04)], [(-.12, -.08, .31, .07), (.06, -.09, .26, .05), (.19, -.09, .11, .03)]), long=([(-.08, .02, .1, .09), (.2, .01, .05, .045), (.8, -.06, .02, .02)], [(-.08, -.05, .07, .05), (.2, -.045, .035, .03), (.72, -.08, .015, .014)]),
    curve=([(-.08, .03, .11, .1), (.25, .04, .06, .055), (.6, -.12, .035, .035), (.78, -.38, .02, .025)], [(-.08, -.05, .08, .05), (.25, -.04, .04, .035), (.56, -.17, .025, .02)]), toucan=([(-.1, .06, .17, .2), (.25, .12, .17, .2), (.6, .06, .13, .16), (.82, -.1, .05, .08)], [(-.1, -.12, .13, .08), (.3, -.08, .12, .07), (.62, -.12, .07, .04)]),
    spoon=([(-.08, .02, .1, .09), (.25, .0, .07, .045), (.55, -.05, .08, .035), (.72, -.08, .19, .035), (.84, -.09, .13, .03)], [(-.08, -.05, .07, .05), (.3, -.05, .05, .03), (.72, -.13, .16, .025)]), puffin=([(-.08, .05, .1, .24), (.12, .04, .09, .2), (.27, -.03, .05, .12), (.36, -.12, .02, .05)], [(-.08, -.16, .08, .1), (.12, -.15, .07, .09), (.25, -.14, .03, .04)]), needle=([(-.06, .0, .06, .05), (.1, .0, .025, .025), (.75, .03, .01, .01)], [(-.06, -.03, .04, .03), (.1, -.02, .016, .014), (.6, .0, .007, .007)]),
    axe=([(-.12, .1, .2, .28), (.15, .13, .17, .26), (.38, .02, .11, .2), (.48, -.2, .03, .08)], [(-.1, -.2, .16, .11), (.15, -.2, .13, .09), (.3, -.2, .06, .05)]), pouch=([(-.08, .03, .13, .08), (.4, .0, .09, .045), (.9, -.05, .06, .035), (.98, -.12, .025, .04)], [(-.1, -.16, .17, .15), (.2, -.24, .19, .23), (.55, -.17, .12, .13), (.86, -.1, .03, .03)]), chisel=([(-.08, .02, .12, .1), (.2, .02, .07, .06), (.45, .01, .03, .022)], [(-.08, -.06, .08, .05), (.2, -.05, .045, .035), (.4, -.03, .02, .014)]))

class W:
    def __init__(w, a, b=None, c=None, d=None, **more):
        w.pal = {k: A(*lin(h)) for k, h in dict(a=a, b=b or a, c=c or a, d=d or b or a, k='#2a2028', w='#fffaf0', p='#ff9fb0', o='#ff9a2e', y='#ffd24a', **more).items()}; w.hex = dict(a=a, b=b or a, c=c or a, d=d or b or a, k='#2a2028', w='#fffaf0', p='#ff9fb0', o='#ff9a2e', y='#ffd24a', **more); w.parts, w.late, w.eyes, w.pts, w.clr = [], [], [], [], []; w.kind = ('skin', {}); w.az, w.el, w.lift, w.sm, w.vox = -20, 6, 0, 10, .013; w.roll = 0; w.edge = 1.
    # -- soft parts, all fused into one skin
    def _put(w, col, C, R, rot=None, m=0):
        w.parts.append((col, blobs(C, R, rot)))
        if m: X, F = blobs(C, R, rot); w.parts.append((col, (X * (-1, 1, 1), F[:, ::-1])))
    def e(w, col, c, r, rot=(0, 0, 0), m=0): w._put(col, [A(*c)], [A(*(r if np.ndim(r) else (r,) * 3))], rotm(rot), m)
    def p(w, col, pts, r0, r1=None, m=0, s=(1, 1, 1)):
        P = np.array(pts, float); R = np.asarray(r0, float) if np.ndim(r0) else np.linspace(r0, r0 if r1 is None else r1, len(P)); Q = cat(np.column_stack([P, R]), 160); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q[:, :3], axis=0), axis=1))]); t = [0.]
        while t[-1] < L[-1]: t.append(t[-1] + max(.012, .3 * np.interp(t[-1], L, Q[:, 3])))
        Z_ = np.stack([np.interp(t, L, Q[:, k]) for k in range(4)], 1); w._put(col, Z_[:, :3], np.maximum(Z_[:, 3:], .012) * A(*s), None, m)
    def web(w, col, ribs, r=.024, m=0, dip=.12, bone=None):
        for (a, b), (c, d) in zip(ribs, ribs[1:]):
            a, b, c, d = (A(*q) for q in (a, b, c, d)); n = int(max(np.linalg.norm(b - d), np.linalg.norm(a - c)) / (r * 1.1)) + 2; C = []
            for i in range(n): t = i / (n - 1); p, q = a + (c - a) * t, b + (d - b) * t; q = q + (p - q) * dip * math.sin(pi * t); k = int(np.linalg.norm(q - p) / (r * 1.1)) + 2; C += [p + (q - p) * j / (k - 1) for j in range(k)]
            w._put(col, C, np.full((len(C), 1), r), None, m)
        for a, b in ribs if bone else []: w.p(bone, [a, (A(*a) + A(*b)) / 2, b], r * 1.7, r * 1.2, m)
    def foot(w, col, x, y, r=.2, kind='pad', z=0, claw='w'):
        if kind in ('pad', 'claw'): w.e(col, (x, y, z + r * .5), (r, r * 1.2, r * .55), m=1); [w.e(col, (x + r * .55 * i, y - r * .95, z + r * .38), r * .4, m=1) for i in (-1, 0, 1)]
        if kind == 'claw': [w.horn(claw, [(x + r * .55 * i, y - r * 1.15, z + r * .42), (x + r * .6 * i, y - r * 1.5, z + r * .3), (x + r * .6 * i, y - r * 1.65, z + r * .1)], r * .2, r * .05, m=1) for i in (-1, 0, 1)]
        if kind == 'round': w.e(col, (x, y, z + r * .55), (r, r * 1.15, r * .6), m=1)
        if kind == 'web': w.web(col, [((x, y + r * .4, z + .04), (x + r * q, y - r * 1.3 + abs(q) * r * .2, z + .035)) for q in (-.85, -.05, .75)], .032, m=1, bone=col)
        if kind == 'bird': [w.p(col, [(x, y, z + r * .5), (x + dx * r * .6, y + dy * r * .6, z + r * .32), (x + dx * r * 1.2, y + dy * r * 1.2, z + r * .16)], r * .24, r * .15, m=1) for dx, dy in ((-.6, -1), (0, -1.2), (.7, -1), (.1, .8))]
    # -- hard or thin parts
    def _m(w, col, **k): return mat(w.hex.get(col, col), **{**dict(rough=.4, sss=.2, coat=.25), **k})
    def horn(w, col, pts, r0, r1=.02, m=0, s=(1, 1, 1), rings=None, **k):
        def go():
            for q in ((1, -1) if m else (1,)):
                t = W('#fff'); t.p('a', [mir(p) if q < 0 else p for p in pts], r0, r1, s=s); o = fuse([x[1] for x in t.parts], max(.006, min(.012, float(np.min(r0)) * .28)), 3)
                if rings: P = verts(o); L = cat([mir(p) if q < 0 else p for p in pts], 60); j = cKDTree(L).query(P)[1]; f = step(.35, .65, .5 + .5 * np.sin(j / 60 * rings[1] * 2 * pi))[:, None]; tint(o, lambda _: A(*lin(w.hex.get(col, col))) * (1 - f) + A(*lin(w.hex.get(rings[0], rings[0]))) * f); o.data.materials.append(surf(rough=.35, coat=.35, sss=.2, micro=()))
                else: o.data.materials.append(w._m(col, **k))
        w.late.append(go)
    def blade(w, col, root, tip, wid, nrm=(0, -1, 0), m=0, shape='oval', bend=0., edge=None, th=.03, kind='skin', inner=None):
        def go(root=root, tip=tip, nrm=nrm, wid=wid, col=col, inn=False):
            for q in ((1, -1) if m else (1,)):
                a, b, n = (mir(x) if q < 0 else A(*x) for x in (root, tip, nrm)); d = b - a; L = np.linalg.norm(d); d /= L; s = np.cross(d, n); s /= np.linalg.norm(s); n = np.cross(s, d); nu, nv = 30, 15; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij')
                pf = dict(oval=lambda u: np.sin(np.clip(u * .93 + .07, 0, 1) * pi) ** .6, point=lambda u: np.interp(u, [0, .15, .4, .7, .9, 1], [.55, .85, 1, .62, .25, .02]), round=lambda u: np.sqrt(np.clip(1 - (np.clip(u - .55, 0, 1) / .45) ** 2, 0, 1)) * np.interp(u, [0, .55], [.4, 1]), fan=lambda u: np.interp(u, [0, .85, 1], [.18, 1, .92]), long=lambda u: np.sqrt(np.clip(1 - (np.clip(u - .85, 0, 1) / .15) ** 2, 0, 1)) * np.interp(u, [0, .3, 1], [.5, 1, .85]), drop=lambda u: np.interp(u, [0, .5, .8, .95, 1], [.25, .6, 1, .7, .05]))[shape]
                uu = u - (.1 * np.abs(np.sin(v * pi * 2.5)) * u if shape == 'fan' else 0); w_ = pf(u) * wid; c = a + d * (uu * L)[..., None] + s * (v * w_)[..., None] + n * (bend * u * u * L - .18 * wid * v * v * (kind != 'wing'))[..., None]; h = (th * np.sqrt(np.clip(1 - v * v, 0, 1)) * np.clip(pf(u) * 1.5, .05, 1))[..., None] * n; F = np.array([(i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv - 1)]); X = np.concatenate([(c + h).reshape(-1, 3), (c - h).reshape(-1, 3)]); o = raw(X, np.concatenate([F, F[:, ::-1] + nu * nv])); base = A(*lin(w.hex.get(col, col))); ec = A(*lin(w.hex.get(edge or col, edge or col))); t = step(.55, .95, np.tile(np.maximum(u, np.abs(v) * .9 * (kind == 'wing')).ravel(), 2))[:, None]; tint(o, lambda _: base * (1 - t) + ec * t); qd = o.data.attributes.new('q', 'FLOAT_COLOR', 'POINT'); Q = np.ones((len(X), 4), np.float32); Q[:, 0] = np.tile(u.ravel(), 2); Q[:, 1] = np.tile(v.ravel() * .5 + .5, 2); Q[:, 2] = .5; qd.data.foreach_set('color', Q.ravel())
                o.data.materials.append(dict(skin=lambda: surf(rough=.45, coat=.2, sss=.35, ssc=.05, micro=()), feather=lambda: surf(rough=.6, sheen=.3, mode='feather', micro=()), wing=lambda: surf(rough=.12, coat=.8, trans=.75, sss=.5, ssc=.1, ior=1.1, film=420., glow=.12, micro=()), wet=lambda: surf(rough=.18, coat=.8, sss=.5, ssc=.08, micro=()))[kind]())
        w.late.append(go)
        if inner: r_, t_, n_ = A(*root), A(*tip), A(*nrm); n_ = n_ / np.linalg.norm(n_); w.blade(inner, r_ + (t_ - r_) * .1 + n_ * th * 1.0, r_ + (t_ - r_) * .84 + n_ * th * 1.0, wid * .62, nrm, m, shape, bend, None, th * .7, kind)
    def ear(w, col, inn, x, z, rx, rz, tilt=20, y=.05, shape='oval', bend=0.): t = math.radians(tilt); w.blade(col, (x, y, z), (x + 2 * rz * math.sin(t), y, z + 2 * rz * math.cos(t)), rx, (math.sin(t) * .1, -1, 0), 1, shape, bend, None, .045, 'skin', inn)
    def ball(w, col, c, r, m=0, **k): w.late.append(lambda: [ball(tuple(mir(c) if q < 0 else c), r, w._m(col, **k), 4) for q in ((1, -1) if m else (1,))])
    def hairs(w, col, pts, rad=.008, m=1): w.late.append(lambda: [tube([V(p) for p in cat([mir(p) if q < 0 else p for p in L], 24)], [rad * (1 - .7 * i / 23) for i in range(24)], w._m(col, rough=.5, sss=0, coat=0), 4) for L in pts for q in ((1, -1) if m else (1,))])
    # -- face
    def eye(w, x, z, R=.18, col='brown', pupil='round', k=.5, up=.85, low=-.8, tilt=.05, gaze=(0, 0), white='#f4e8dc', iris=.83, at=None, turn=.45, emb=.5, lid=None, glow=0., kind='iris', m=None, upL=None, upR=None, cols=None):
        w.eyes.append(dict(x=x, z=z, R=R, col=EYES.get(col), pupil=pupil, k=k, up=up, low=low, tilt=tilt, gaze=gaze, white=white, iris=iris, at=at, turn=turn, emb=emb, lid=lid, glow=glow, kind=kind, m=(abs(x if at is None else at[0]) > .02) if m is None else m, upL=upL, upR=upR, cols=cols))
    def mouth(w, z, wd=.12, lift=.05, wave=0., open=0., round=0., skew=0., cx=0., teeth=None, th=.05, dy=0): w.clr.append((A(0, z), wd * 1.05 + .02, .07 + open)); w.late.append(lambda: w._mouth(z, wd, lift, wave, open, round, skew, cx, teeth, th, dy))
    def _mouth(w, z, wd, lift, wave, open, rnd, skew, cx, teeth, th, dy):
        had = set(bpy.context.scene.objects); I.Z = lambda y: z; I.mouth(w.S, dict(w=wd, lift=lift, wave=wave, open=open, round=rnd, skew=skew, cx=cx, mz=z)); [setattr(o, 'location', (0, -.004 - w.over - dy, 0)) for o in bpy.context.scene.objects if o not in had]
        if teeth:
            kind, xs = teeth; m = mat('#fffaf0', rough=.2, coat=.5, sss=.2)
            for x in xs:
                t = (x - cx) / wd; zz = z + lift * t * t - wave * abs(math.sin(t * pi)) - (open * max(0, 1 - abs(t) ** 2.4) ** .6 if kind == 'tusk' else 0); p, k = w.S.ray((x, -5, zz), (0, 1, 0))
                if not p: continue
                if kind == 'buck': o = ball(p + V((0, -.012 - w.over, -th * .75)), (th * .55, th * .3, th), m, 4)
                else: s = -1 if kind == 'fang' else 1; t_ = W('#fff'); t_.p('a', [p + V((0, -.012 - w.over, 0)), p + V((0, -.03 - w.over, s * th * .8)), p + V((0, -.028 - w.over, s * th * 1.5))], th * .5, .01); fuse([q[1] for q in t_.parts], .006, 2, m)
    def nose(w, z, s=.07, col='#4a2830', wide=1.2, x=0, out=0): w.late.append(lambda: (lambda p: p and ball(p + V((0, -.01 - out - w.over, 0)), (s * wide, s * .7, s * .85), w._m(col, rough=.2, coat=.7), 4))(w.S.ray((x, -5, z), (0, 1, 0))[0]))
    def dots(w, x, z, s=.02, col='#3a2028'): w.late.append(lambda: [(lambda p, k: p and setattr(ball((0, 0, 0), 1, w._m(col, rough=.4), 3), 'matrix_world', Matrix.Translation(p) @ frame(k) @ Matrix.Diagonal((s, s * 1.3, s * .3, 1))))(*w.S.ray((x * q, -5, z), (0, 1, 0))) for q in (1, -1)])
    def beak(w, kind, z, s=1., col='o', low=None, tip=None, gape=0., y=None, wide=1.):
        w.clr.append((A(0, z), .16 * s * wide, .16 * s))
        def go():
            q = w.S.ray((0, -5, z), (0, 1, 0))[0]; y0 = q.y if y is None else y
            for i, st in enumerate(BEAK[kind]):
                Q = cat(st, 110) * s; Q[:, 2] *= wide; C = np.stack([0 * Q[:, 0], y0 - Q[:, 0], z + Q[:, 1] - (gape * Q[:, 0] if i else -gape * .3 * Q[:, 0])], 1); R = np.stack([Q[:, 2], np.minimum(Q[:, 2], Q[:, 3]), Q[:, 3]], 1); o = fuse([blobs(C, np.maximum(R, .016 if kind == 'needle' else .012))], .0065 if kind == 'needle' else .008, 4); P = verts(o); c1 = A(*lin(w.hex.get((low or col) if i else col, (low or col) if i else col))); c2 = A(*lin(w.hex.get(tip or col, tip or col))); t = (step(.62, .8, (y0 - P[:, 1]) / (st[-1][0] * s)) if tip else np.zeros(len(P)))[:, None]; tint(o, lambda _: c1 * (1 - t) + c2 * t); o.data.materials.append(surf(rough=.3, coat=.5, crough=.12, sss=.25, ssc=.04, micro=((50., .06, .003),)))
        w.late.append(go)
    # -- markings
    def spots(w, col, sp=.3, r=(.06, .1), where=None, ring=None): w.pts.append(('spots', col, sp, r, where, ring))
    def mark(w, col, fn): w.pts.append(('fn', col, fn))
    def patch(w, col, c, r, soft=.06, front=0, m=1): c, r = A(*c), A(*r); w.mark(col, lambda P: step(1 + soft, 1 - soft, np.linalg.norm(((P * (1, 1, 1) if not m else np.column_stack([np.abs(P[:, 0]), P[:, 1:]])) - c) / r, axis=1)) * (P[:, 1] < c[1] + .05 if front else 1.))
    def stripes(w, col, d=(0, 0, 1), f=9., wd=.5, wob=.4, where=None, ph=0.): d = A(*d); w.mark(col, lambda P: step(wd - .08, wd + .08, .5 + .5 * np.sin((P @ d) * f + ph + wob * np.sin(np.abs(P[:, 0]) * 7 + P[:, 1] * 4))) * (where(P) if where else 1.))
    def fade(w, col, d, a, b, k=1.): d = A(*d); w.mark(col, lambda P: k * step(a, b, P @ d))
    def blush(w, x, z, col='#ff6f8c', r=.1, k=.45): w.mark(col, lambda P: k * step(1.2, .2, np.hypot((np.abs(P[:, 0]) - x) / r, (P[:, 2] - z) / (r * .65))) * (P[:, 1] < 0))
    def skin(w, kind, **k): w.kind = (kind, k)
    # -- assembly
    def clear(w, P):
        """0 on the face, 1 away from it."""
        q = np.ones(len(P))
        for p, R in w.epos: q = np.minimum(q, step(1.05, 1.9, np.linalg.norm(P - p, axis=1) / R))
        for c, a, b in w.clr: q = np.minimum(q, np.maximum(step(1., 1.9, np.hypot(P[:, 0] / a, (P[:, 2] - c[1]) / b)), P[:, 1] > np.median(P[:, 1]) + .1))
        return q
    def color(w, P):
        d, j = w.kd.query(P, k=5); q = 1 / (d + .012) ** 2; C = (w.sc[j] * (q / q.sum(1)[:, None])[..., None]).sum(1)
        for t in w.pts:
            if t[0] == 'fn': m = np.asarray(t[2](P), float)[:, None]
            else:
                if id(t) not in w.memo: S_, _ = scatter(w.body, t[2], np.random.RandomState(4)); S_ = S_[w.clear(S_) > .8]; S_ = S_[t[4](S_) > .5] if t[4] else S_; w.memo[id(t)] = (S_, np.random.RandomState(2).uniform(*t[3], len(S_)))
                S_, r = w.memo[id(t)]; D, i = cKDTree(S_).query(P); x = D / r[i]; m = step(1.08, .92, x)[:, None]
                if t[5]: C = C * (1 - step(1.5, 1.38, x)[:, None]) + A(*lin(w.hex.get(t[5], t[5]))) * step(1.5, 1.38, x)[:, None]
            C = C * (1 - m) + A(*lin(w.hex.get(t[1], t[1]))) * m
        return np.clip(C, 0, 1)
    def bare(w, P, letters): return np.ones(len(P)) if not letters else 1. * ~np.isin(w.sl[w.kd.query(P)[1]], list(letters))
    def build(w):
        w.memo = {}; w.body = o = fuse([s for _, s in w.parts], w.vox, w.sm); w.kd = cKDTree(np.concatenate([s[0] for _, s in w.parts])); w.sc = np.concatenate([np.tile(w.pal[c], (len(s[0]), 1)) for c, s in w.parts]); w.sl = np.concatenate([np.full(len(s[0]), c) for c, s in w.parts]); w.S = Skin(o); w.epos = []; E = []; w.over = dict(fur=.03, fluff=.05, shag=.03, plume=.035, scales=.02, wool=.05, down=.03, bigscales=.03).get(w.kind[0], .0)
        for e in w.eyes:
            for s in ((1, -1) if e['m'] else (1,)):
                if e['at'] is None: p, n = w.S.ray((e['x'] * s, -6, e['z']), (0, 1, 0))
                else: p, n = w.S.at(mir(e['at']) if s < 0 else e['at'])
                if not p: raise ValueError(f"eye misses the body at {e['x']}, {e['z']}")
                E.append((e, s, p, n)); w.epos.append((A(*p), e['R']))
        w.color(verts(o)); P = verts(o)
        for e, s, p, n in E: f = (n * e['turn'] + V((0, -1, 0)) * (1 - e['turn'])).normalized(); d = P - A(*p); al = d @ A(*f); ra = np.linalg.norm(d - al[:, None] * A(*f), axis=1); rr = e['R'] * math.sqrt(1 - e['emb'] ** 2) * .9; P = P - A(*f) * (1.1 * e['R'] * step(1.08, .88, ra / rr) * (np.abs(al) < e['R'] * 1.3))[:, None]
        o.data.vertices.foreach_set('co', P.ravel()); o.data.update(); w.dress(o); a, e_ = math.radians(w.az), math.radians(w.el); view = V((-math.sin(a) * math.cos(e_), -math.cos(a) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.2)); [w._eye(*q, view) for q in E]; [f() for f in w.late]
    def _eye(w, e, s, p, n, view):
        R, em = e['R'], e['emb']; f = (n * e['turn'] + V((0, -1, 0)) * (1 - e['turn'])).normalized(); F = Matrix.Translation(p - f * R * em) @ frame(f, V((0, 0, 1)).cross(f)); o = F.translation; g = (view - o).normalized() * .75 + f * .25; g = (g + V((e['gaze'][0], 0, e['gaze'][1]))).normalized(); G = Matrix.Translation(o) @ frame(g, V((0, 0, 1)).cross(g)); r0 = R * .965; ri = R * e['iris']; zr = math.sqrt(max(1e-6, r0 * r0 - ri * ri)); c = 72; hi = mat('#ffffff', emit='#ffffff', power=2.6); lo_ = mat('#ffffff', emit='#fff1de', power=1.2, alpha=.85)
        if e['kind'] == 'facet': q = ball((0, 0, 0), R, facets(*(e['cols'] or ('#d02a5a', '#5a2ac0')), R), 5); q.matrix_world = F
        else:
            rs = np.concatenate([[R * .001], np.linspace(R * .05, ri, 22), ri + (r0 - ri) * np.sin(np.linspace(.04, 1, 16) * pi / 2)]); X = []; b = .6 if e['iris'] < .92 else .2
            for r in rs: h = zr - R * .03 - R * .12 * b * (1 - r / ri) ** .8 if r <= ri else math.sqrt(max(0, r0 * r0 - r * r)); X += [(r * math.cos(t), r * math.sin(t), h) for t in np.linspace(0, 2 * pi, c, False)]
            Fc = np.array([(i * c + j, (i + 1) * c + j, (i + 1) * c + (j + 1) % c, i * c + (j + 1) % c) for i in range(len(rs) - 1) for j in range(c)]); raw(np.array(X), Fc, iris2(ri, e['k'] * ri, e['pupil'], e['cols'] or e['col'], e['white'], e['glow'])).matrix_world = G; q = ball((0, 0, 0), R, I.wet_mat(), 5); q.matrix_world = G; q.visible_shadow = False
        for u, v, k, m in ((-.3, .36, .18, hi), (.32, -.36, .08, lo_)): u *= R; v *= R; z = math.sqrt(R * R - u * u - v * v); h = ball((0, 0, 0), 1, m, 3); h.matrix_world = F @ Matrix.Translation(V((u, v, z * 1.004))) @ frame((u, v, z)) @ Matrix.Diagonal((k * R, k * R * 1.1, .0015, 1))
        Q = R * 1.045; up = e['upR' if s > 0 else 'upL']; up = e['up'] if up is None else up; lc = A(*lin(w.hex.get(e['lid'], e['lid']))) if e['lid'] else w.color(A(*p)[None] - A(*f)[None] * 0 + A(0, 0, R * 1.25))[0] * .88
        for sg, y, tl in ((1, up, e['tilt']), (-1, -e['low'], -e['tilt'] * .3)):
            if y >= 1: continue
            m = 1.25 * max(-.45, min(1, y * 1.15 + .12)); cut = y * R; nn = V((tl * s, sg, -m)); L = nn.length; c0 = cut - m * math.sqrt(max(1e-6, Q * Q - cut * cut)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=72, v_segments=54, radius=Q); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=nn / L * (c0 / L), plane_no=nn / L, clear_inner=True)
            if len(bm.verts) < 20: bm.free(); continue
            q = mesh(bm); z = q.modifiers.new('s', 'SOLIDIFY'); z.thickness = R * (.09 if sg > 0 else .065); z.offset = 1; z = q.modifiers.new('r', 'REMESH'); z.mode = 'VOXEL'; z.voxel_size = R * .032; z = q.modifiers.new('m', 'SMOOTH'); z.iterations = 4; bake(q); q.matrix_world = F; tint(q, lambda P: np.tile(lc, (len(P), 1))); q.data.materials.append(surf(rough=.45, coat=.25, sss=.2, ssc=.03, micro=()))
            nz = nn / L; ce = nz * (c0 / L); rr = math.sqrt(max(1e-8, Q * Q - (c0 / L) ** 2)); a1 = nz.cross(V((0, 0, 1))).normalized(); a2 = nz.cross(a1); T = [ce + (a1 * math.cos(t) + a2 * math.sin(t)) * rr * 1.006 for t in np.linspace(0, 2 * pi, 120, False)]; T = sorted((q for q in T if q.z > .34 * Q), key=lambda q: q.x)
            if len(T) > 6: tube([F @ q for q in T], [R * (.038 if sg > 0 else .022) * math.sin(pi * (i + 1) / (len(T) + 1)) ** .4 for i in range(len(T))], mat('#23100e', rough=.18, coat=.8), 4)
    # -- skins, kept simple
    def dress(w, o):
        kind, k = w.kind; f = w.color; bare = k.get('bare', ''); keep = lambda P: w.clear(P) * w.bare(P, bare); P = verts(o); comb = k.get('comb', (0, .5, -1)); rs = np.random.RandomState(6); z0 = lambda: np.zeros(len(P))
        base = lambda **q: o.data.materials.append(surf(**{**SMOOTH[k.get('on', 'skin')], **q}))
        if kind in SMOOTH: push(o, z0(), f(P)); return o.data.materials.append(surf(**{**SMOOTH[kind], **k.get('m', {})}))
        seeds = lambda sp, th=.5: (lambda q: (q[0][keep(q[0]) > th], q[1][keep(q[0]) > th]))(scatter(o, sp, rs))
        def down(p, n, c=comb): c = np.tile(A(*c), (len(p), 1)); d = c - n * (c * n).sum(1)[:, None]; return d / (np.linalg.norm(d, axis=1)[:, None] + 1e-6)
        if kind in ('bumps', 'lumps', 'beads'):
            sp, h, tipc = k.get('sp', dict(bumps=.13, lumps=.3, beads=.09)[kind]), k.get('h', dict(bumps=.022, lumps=.07, beads=.02)[kind]), k.get('tip'); C, n = seeds(sp); D, j = cKDTree(C).query(P); r = rs.uniform(.7, 1.1, len(C))[j] * sp * dict(bumps=.27, lumps=.5, beads=.5)[kind]; x = np.clip(D / r, 0, 1); q = np.sqrt(1 - x * x) if kind != 'lumps' else (1 - x * x) ** 2; c = f(P); c = c * (1 - .0 * q[:, None])
            if tipc: t = (step(.35, .75, q) * .85)[:, None]; c = c * (1 - t) + A(*lin(w.hex.get(tipc, tipc))) * t
            if kind == 'beads': c = c * (.72 + .28 * step(0, .4, q))[:, None]
            push(o, h * q, c); return base()
        if kind == 'wrinkle': C, n = scatter(o, k.get('sp', .12), rs); j, d, e = cells(P * A(*k.get('s', (1, 1, 1))), C * A(*k.get('s', (1, 1, 1)))); t = step(0, .02, e); q = keep(P); push(o, .013 * t * q, f(P) * (1 - .2 * (1 - t) * q)[:, None]); return base(rough=.55, coat=.1)
        if kind == 'bands': d = P @ A(*k.get('d', (0, 0, 1))) * k.get('f', 6.); fr = d % 1; q = keep(P) * step(.2, .36, P[:, 2]); push(o, k.get('h', .035) * np.sin(fr * pi) ** .6 * q, f(P) * (1 - .3 * step(.1, 0, np.minimum(fr, 1 - fr)) * q)[:, None]); return base()
        if kind in ('spikes', 'quills'):
            push(o, z0(), f(P)); base(); p, n = seeds(k.get('sp', .16)); q = p[:, 2] > k.get('above', -9); p, n = p[q], n[q]; d = down(p, n); L, r = k.get('L', .16), k.get('r', .035); q = rs.uniform(.8, 1.15, len(p)); nu, na = 9, 9; b = np.cross(n, d); X, C = [], []; tip = A(*lin(w.hex.get(k.get('tip', 'w'), k.get('tip', 'w')))); c0 = f(p)
            for i in range(nu):
                u = i / (nu - 1); ax = p - n * .01 + n * (L * q * u)[:, None] * k.get('up', 1.) + d * (L * q * k.get('lean', .35) * u * (.4 + u))[:, None]; rad = r * ((1 - u) ** .75 + .05)
                for a in range(na): t = 2 * pi * a / na; X.append(ax + (b * math.cos(t) + d * math.sin(t)) * rad); z = step(.4, .8, u); C.append(c0 * (1 - z) + tip * z)
            F = np.array([(i * na + a, i * na + (a + 1) % na, (i + 1) * na + (a + 1) % na, (i + 1) * na + a) for i in range(nu - 1) for a in range(na)]); X = np.stack(X, 1); return soup(X, F, np.stack(C, 1), np.zeros_like(X), surf(rough=.35, coat=.35, sss=.2, micro=()))
        if kind in ('scales', 'bigscales', 'plume'):
            q = k.get('size', dict(scales=.12, bigscales=.24, plume=.2)[kind]); c_ = f(P); push(o, z0(), c_ * (1 - .22 * keep(P))[:, None]); base(); p, n = seeds(q * .62, .55); d = down(p, n); c = f(p) * rs.uniform(.93, 1.07, (len(p), 1)); sc = .55 + .45 * step(.5, 1., keep(p)); feather = kind == 'plume'; ec = c * .55 + .4 if feather else c * .8 + .14 if w.edge else c
            return plates(o, (p, d, n), q * 1.35, q * (.42 if feather else .5), lambda u: np.sqrt(np.clip(1 - (np.clip(u - .45, 0, 1) / .55) ** 2, .003, 1)) * np.interp(u, [0, .35], [.65, 1]), lambda u, v: q * (.02 + .17 * u + .07 * (1 - v * v)), lambda _, u, v, r: (lambda e: c * (1 - e) + ec * e)(.5 * step(.82, 1., u)) * (.66 + .36 * min(1, u * 1.3)), surf(rough=.6, sheen=.25, micro=()) if feather else surf(**{**SMOOTH[k.get('on', 'skin')], 'micro': (), 'rough': .3}), scale=sc, nu=10, nv=7, turn=.06)
        o.data.materials.append(hide()); push(o, z0(), f(P) * .92); g = lambda P: np.clip(f(P) * 1.12, 0, 1); mask = lambda P: w.bare(P, bare) * (w.clear(P) > .04)
        T = dict(fuzz=(260000, .035, .0019, .1, .4, .15), down=(230000, .06, .0017, .16, .4, .35), fur=(230000, .1, .0018, .1, .8, .4), fluff=(260000, .19, .0014, .28, .35, .5), shag=(210000, .3, .0023, .08, .95, .6))
        if kind == 'wool': p, n = seeds(.075); curls(o, p, n, 50, .13, .042, g, .002); q = mask(P) * (w.clear(P) < .7); return q.sum() > 50 and pelt(o, 140000, .03, g, comb, .0016, lambda P: mask(P) * (w.clear(P) < .7), .12, .7, .2)
        n, L, r, cu, lie, cl = T[kind]; L = k.get('L', L); pelt(o, n, lambda P: L * (.16 + .84 * w.clear(P)), g, comb, r, mask, cu, lie, cl)

SPEC = {}; ORDER = []
def species(name, genus, label, line):
    def d(fn): SPEC[name] = (fn, genus, label, line); ORDER.append(name); return fn
    return d
def bounds():
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); L = [np.array([(o.matrix_world @ V(c))[:] for c in o.bound_box]) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE')]; return np.concatenate(L)
def render(name, path, size, spp):
    reset(); _m.clear(); w = SPEC[name][0](); w.build(); B = V((0, 0, 0)); a = math.radians(w.az); P = bounds(); lo, hi = P.min(0), P.max(0)
    if w.roll: [setattr(o, 'matrix_world', Matrix.Rotation(math.radians(w.roll), 4, 'Y') @ o.matrix_world) for o in list(bpy.context.scene.objects)]; P = bounds()
    r = A(math.cos(a), -math.sin(a), 0); x = P @ r; sh = -(x.min() + x.max()) / 2 * r; dz = w.lift - P[:, 2].min() if w.lift or P[:, 2].min() < -.02 else 0.; [setattr(o, 'matrix_world', Matrix.Translation((float(sh[0]), float(sh[1]), float(dz))) @ o.matrix_world) for o in list(bpy.context.scene.objects)]; z0, z1 = P[:, 2].min() + dz, P[:, 2].max() + dz; z0 = min(z0, .0) if not w.lift else z0 - .25; ex = max(x.max() - x.min(), (z1 - z0) * 1.02); h = w.bgh if hasattr(w, 'bgh') else None
    import colorsys; c = w.hex['a'].lstrip('#'); q = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]; H, S_, V_ = colorsys.rgb_to_hsv(*q); H = (H + .45) % 1 if S_ > .12 else (sum(map(ord, name)) * .137) % 1; t = colorsys.hsv_to_rgb(H, .13, .97); shoot(path, size, spp, az=w.az, el=w.el, look=float((z0 + z1) / 2), dist=float(ex / .2667 / .84), tint='#%02x%02x%02x' % tuple(int(v * 255) for v in t))
if __name__ == '__main__':
    import time, traceback, herd
    herd = sys.modules['herd']; out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); sel = sys.argv[4:]
    for i, n in enumerate(herd.ORDER):
        if sel and str(i + 1) not in sel and n not in sel: continue
        f = f'{out}/{i + 1:03d}.png'
        if os.path.exists(f): continue
        t = time.time()
        try: herd.render(n, f, size, spp); print('DONE', i + 1, n, round(time.time() - t), flush=True)
        except Exception: print('FAIL', i + 1, n, traceback.format_exc()[-600:], flush=True)
