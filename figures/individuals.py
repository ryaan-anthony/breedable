"""One species, many individuals: every Pebbybun shares a body, but skin and mood vary."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plump
from plump import *
from original import _m
from living import plume, place, grad, step
FACEZ = Z(121); SHIFT = .22
PALS = dict(clay=('#e2825a', '#b9573c', '#ffb48c', '#ffe0c4'), fern=('#79c25c', '#3f8f52', '#c3ee8c', '#f1f8cf'), sky=('#4f9fe6', '#3a5fc8', '#8fe0f0', '#e2f6fb'), plum=('#9a68c8', '#6a409c', '#f0a070', '#f3dcf0'), honey=('#f6bd45', '#e07a35', '#ffe9a0', '#fff6dc'), coral=('#ff8f98', '#e8607e', '#ffc9c0', '#fff0ea'), night=('#3f4c94', '#27305f', '#8fa4ee', '#d5dcfa'))
class Hide:
    """A living skin. put() dresses any part of the body in it."""
    def __init__(s, kind):
        s.k = kind; s.m = None if kind in ('down', 'shaggy') else s.make(kind); s.lid = None; s.near = None
        if kind == 'jelly': s.lid = s.m.copy(); b = next(q for q in s.lid.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Transmission Weight'].default_value = 0; b.inputs['Subsurface Scale'].default_value = .03
    def make(s, k):
        m = bpy.data.materials.new(k); g = N(m); out = g.add('OutputMaterial'); c = g.add('Attribute', attribute_name='col').outputs['Color']; p = g.add('NewGeometry').outputs['Position']; mr = lambda v, a, b, c=0., d=1.: g.add('MapRange', {0: v, 1: a, 2: b, 3: c, 4: d}).outputs[0]; no = lambda sc, d=4.: g.add('TexNoise', {'Vector': p, 'Scale': float(sc), 'Detail': d}).outputs[0]; vo = lambda sc, f='F1', **q: g.add('TexVoronoi', {'Vector': p, 'Scale': float(sc), **q}, feature=f)
        dk = lambda v: g.mix(1., v, (.42, .42, .5, 1) if SHIFT > .1 else (.8, .62, .5, 1), 'MULTIPLY'); P = {}; b1 = None; bump = lambda h, st, d, prev=None: g.add('Bump', {'Height': h, 'Strength': st, 'Distance': d, **({'Normal': prev} if prev else {})}).outputs[0]
        if k == 'dewy':       # tree frog: thin, wet and softly mottled
            c = g.mix(g.math('MULTIPLY', mr(no(3.2, 6.), .5, .66), .32), c, dk(c)); c = g.mix(g.math('MULTIPLY', mr(vo(15).outputs[0], .2, .12), .55), c, dk(c)); b1 = bump(no(60), .16, .01); b1 = bump(vo(38).outputs[0], .1, .01, b1); P = {'Roughness': .3, 'Subsurface Weight': .45, 'Subsurface Radius': (.7, .8, .3), 'Subsurface Scale': .09, 'Coat Weight': .75, 'Coat Roughness': .07}
        if k == 'scaled':     # skink: small overlapping scales with a colour shift
            q = g.add('VectorMath', {0: p, 1: (1., 1., 1.25)}, operation='MULTIPLY').outputs[0]; v = g.add('TexVoronoi', {'Vector': q, 'Scale': 24., 'Randomness': .72}, feature='F1'); e = g.add('TexVoronoi', {'Vector': q, 'Scale': 24., 'Randomness': .72}, feature='DISTANCE_TO_EDGE').outputs[0]; hs = g.add('SeparateColor', {0: v.outputs['Color']}).outputs; dr = no(1.5, 2.); c = g.add('HueSaturation', {'Color': c, 'Hue': g.math('ADD', g.math('ADD', .5 - SHIFT * .55, g.math('MULTIPLY', dr, SHIFT)), g.math('MULTIPLY', hs[0], .02)), 'Value': g.math('ADD', .9 if SHIFT > .1 else 1.12, g.math('MULTIPLY', hs[1], .22))}).outputs[0]; dome = g.math('SUBTRACT', 1., g.math('POWER', g.math('MULTIPLY', v.outputs[0], 1.5), 2.)); c = g.mix(g.math('MULTIPLY', mr(dome, .5, .0), .4 + 2.5 * SHIFT), c, dk(c)); b1 = bump(g.math('MULTIPLY', dome, mr(e, 0., .1)), .9, .045); P = {'Roughness': .3, 'Metallic': SHIFT, 'Coat Weight': .5, 'Coat Roughness': .14, 'Thin Film Thickness': 380. if SHIFT > .1 else 0., 'Thin Film IOR': 1.45}
        if k == 'pebbled':    # gecko: rounded bumps of mixed sizes, warm at the tips
            a, b_ = mr(vo(13).outputs[0], .46, .0), mr(vo(29).outputs[0], .45, 0.); h = g.math('MAXIMUM', g.math('POWER', a, .7), g.math('MULTIPLY', b_, .45)); tip = g.math('MULTIPLY', mr(a, .5, .8), mr(no(2.2), .38, .5)); c = g.mix(mr(h, .4, .02), c, dk(c)); c = g.mix(g.math('MULTIPLY', tip, .9), c, srgb('#ff9c5a')); b1 = bump(h, 1., .055); b1 = bump(no(90), .2, .008, b1); P = {'Roughness': .58, 'Subsurface Weight': .2, 'Subsurface Scale': .05}
        if k == 'jelly':      # moon jelly: light passes in, freckles glow from below
            f = mr(vo(8.5).outputs[0], .17, .07); c = g.mix(g.math('MULTIPLY', f, .75), c, srgb('#fff6c8')); P = {'Roughness': .13, 'Subsurface Weight': 1., 'Subsurface Radius': (1., .42, .5), 'Subsurface Scale': .42, 'Coat Weight': 1., 'Coat Roughness': .03, 'Transmission Weight': .22, 'IOR': 1.33, 'Emission Color': c, 'Emission Strength': g.math('ADD', .16, g.math('MULTIPLY', f, .6))}; b1 = bump(no(5.), .18, .03)
        bs = g.add('BsdfPrincipled', {'Base Color': c, **P, **({'Normal': b1} if b1 else {})}); g.l.new(bs.outputs[0], out.inputs[0]); return m
    def put(s, o, f, n=0, keep=None, comb=(0, .1, -1), size=1., soft=False, lid=False):
        tint(o, f)
        if s.m: o.data.materials.append(s.lid if s.lid and lid else s.m); return o
        o.data.materials.append(hide())
        if s.k == 'shaggy':
            face = lambda P: step(.8, 1.1, np.hypot(P[:, 0] / .6, (P[:, 2] - FACEZ) / .5) + 2 * (P[:, 1] > .1)); L = (lambda P: .022 + .3 * face(P) * step(.1, .5, P[:, 2])) if size == 1. and not soft else (.09 if not soft else .016)
            h = pelt(o, max(n, 30000), L, lambda P: np.clip(f(P) * (.75 + .5 * np.random.rand(len(P)) ** 3)[:, None], 0, 1) ** .8, comb, .0026, keep, .035, 1.25, .55); b = next(q for q in h.data.materials[0].node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .3; b.inputs['Specular IOR Level'].default_value = .7; return o
        P = verts(o); Q = np.empty(len(P) * 3); o.data.vertices.foreach_get('normal', Q); Q = Q.reshape(-1, 3); rs = np.random.RandomState(len(P) % 97); sp = .034 * (.75 + .25 * size); grid = {}; pick = []
        for i in rs.permutation(len(P))[:110000]:
            c = tuple(np.floor(P[i] / sp).astype(int))
            if any(np.sum((P[j] - P[i]) ** 2) < sp * sp for d in np.ndindex(3, 3, 3) for j in grid.get((c[0] + d[0] - 1, c[1] + d[1] - 1, c[2] + d[2] - 1), ())): continue
            grid.setdefault(c, []).append(i); pick.append(i)
        pick = np.array(pick); pick = pick[keep(P[pick]) > .5] if keep else pick; p, nn = P[pick], Q[pick]; m = len(p); cb = np.tile(np.array(comb, float), (m, 1)); t = cb - nn * (cb * nn).sum(1)[:, None]; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-6; d = t + nn * rs.uniform(.12, .3, (m, 1)) + rs.normal(0, .07, (m, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; b = np.cross(nn, d); b /= np.linalg.norm(b, axis=1)[:, None] + 1e-6
        near = np.clip((lambda e: (e - 1.) / 1.1)(s.near(p)), .3, 1) if s.near and size == 1. and not soft else np.ones(m); L = .115 * size * near * rs.uniform(.85, 1.15, m); W = L * .42; col = np.clip(f(p), 0, 1); X, Cc = [], []; K_ = 4; B_ = 15
        for q in range(B_):
            u = .12 + .86 * q / (B_ - 1); wd = math.sin(pi * min(1, u * .8 + .18)) ** .7
            for sd in (1, -1): a = p + d * (L * u)[:, None]; e = a + (b * sd * .8 + d * .75) * (W * wd)[:, None]; X.append(np.stack([a + (e - a) * v + nn * (.12 * W * v * (1 - v) * 4)[:, None] - nn * (.1 * L * u * u)[:, None] for v in np.linspace(0, 1, K_)], 1)); Cc.append(np.clip(col * (.86 + .1 * u) + (.34 * u ** 3) * (1 - col), 0, 1))
        X.append(np.stack([p + d * (L * v)[:, None] - nn * (.1 * L * v * v)[:, None] + nn * .002 for v in np.linspace(0, 1, K_)], 1)); Cc.append(np.clip(col * .7 + .3, 0, 1)); X = np.concatenate(X); Cc = np.concatenate(Cc); h = bpy.data.hair_curves.new('barb'); h.add_curves([K_] * len(X)); h.points.foreach_set('position', X.reshape(-1).astype(np.float32)); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(np.array([1, .95, .8, .3]) * .0031 * (.6 + .4 * size), len(X)).astype(np.float32)); a = h.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); cc = np.ones((len(X), 4), np.float32); cc[:, :3] = Cc ** .85; a.data.foreach_set('color', cc.ravel())
        if 'h' not in _m: from original import strand; _m['h'] = strand()
        link(bpy.data.objects.new('barb', h), _m['h']); return o

def eye(S, x, z, s, viewer, H, ec, E, K=.7):
    """Smaller than before, same depth. E carries the expression."""
    R, ri, rp = .288 * K, .24 * K, .143 * K * E.get('pupil', 1.); p, k = S.ray((x, -4, z), (0, 1, 0)); f = (k * .3 + V((0, -1, 0)) * .7).normalized(); F = Matrix.Translation(p - f * .15 * K) @ frame(f, V((0, 0, 1)).cross(f)); FT = F @ Matrix.Diagonal((1, 1.06, 1, 1)); o = F.translation; g = (viewer - o).normalized() * .8 + f * .2; gx, gz = E.get('gaze', (0, 0)); g = (g + V((gx, 0, gz))).normalized(); G = Matrix.Translation(o) @ frame(g, V((0, 0, 1)).cross(g)); r0 = R * .965; zr = math.sqrt(r0 * r0 - ri * ri); n = 128; bm = bmesh.new(); rows = []
    for r in np.concatenate([np.linspace(.001, rp, 6), np.linspace(rp * 1.02, ri, 22), ri + (r0 - ri) * np.sin(np.linspace(.03, 1, 18) * pi / 2)]): h = zr - .1 * K if r < rp else (zr - .006 - .034 * K * (1 - (r - rp) / (ri - rp)) ** .8 if r <= ri else math.sqrt(max(0, r0 * r0 - r * r))); rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in np.linspace(0, 2 * pi, n, False)])
    for a, b in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    mesh(bm, iris_mat(ri, rp)).matrix_world = G; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=R); c = mesh(bm, wet_mat()); c.matrix_world = G; c.visible_shadow = False; hi = mat('#ffffff', emit='#ffffff', power=2.6); lo_ = mat('#ffffff', emit='#fff1de', power=1.2, alpha=.85)
    for u, v, q, m in ((-.27, .34, .19, hi), (.3, -.34, .085, lo_)): u *= R; v *= R; w = math.sqrt(R * R - u * u - v * v); h = ball((0, 0, 0), 1, m, 4); h.matrix_world = FT @ Matrix.Translation(V((u, v, w * 1.003))) @ frame((u, v, w)) @ Matrix.Diagonal((q * R, q * R * 1.1, .0015, 1))
    Q = R * 1.045; side = 'L' if s < 0 else 'R'; up = E.get('up' + side, E.get('up', .8)); low = E.get('low', -.8); tl = E.get('tilt', .05)
    for sg, y, tilt in ((1, up, tl), (-1, -low, -tl * .3)):
        m = 1.25 * max(-.45, min(1, y * 1.15 + .12)); cut = y * R; nn = V((tilt * s, sg, -m)); L = nn.length; c0 = cut - m * math.sqrt(max(1e-6, Q * Q - cut * cut)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=72, radius=Q); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=nn / L * (c0 / L), plane_no=nn / L, clear_inner=True)
        if len(bm.verts) < 20: bm.free(); continue
        lid = mesh(bm); q = lid.modifiers.new('s', 'SOLIDIFY'); q.thickness = .018 if sg > 0 else .013; q.offset = 1; q = lid.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .0055; q = lid.modifiers.new('m', 'SMOOTH'); q.iterations = 4; bake(lid); lid.data.transform(FT); lid.data.update(); H.put(lid, lambda P: np.tile(ec, (len(P), 1)), 30000, None, (0, 0, sg), .5, True, True)
        nz = nn / L; ce = nz * (c0 / L); rr = math.sqrt(max(1e-8, Q * Q - (c0 / L) ** 2)); a1 = nz.cross(V((0, 0, 1))).normalized(); a2 = nz.cross(a1); pts = [ce + (a1 * math.cos(t) + a2 * math.sin(t)) * rr * 1.006 for t in np.linspace(0, 2 * pi, 180, False)]; ok = [q for q in pts if q.z > .34 * Q]; ok.sort(key=lambda q: q.x)
        if len(ok) > 6: tube([FT @ q for q in ok], [(.0075 if sg > 0 else .0045) * math.sin(pi * (i + 1) / (len(ok) + 1)) ** .4 for i in range(len(ok))], mat('#23100e', rough=.18, coat=.8), 5)
def mouth(S, E):
    """One small mouth that can grin, pout, smirk, gasp or yawn."""
    w, cor, wav, op, cx, sk, zc = (E.get(k, d) for k, d in (('w', .12), ('lift', .05), ('wave', .045), ('open', 0), ('cx', 0), ('skew', 0), ('mz', Z(140)))); rn = E.get('round', 0); F = lambda x, z, up: (lambda p, k: p + k * up if p else V((x, -.9, z)))(*S.ray((x, -4, z), (0, 1, 0)))
    top = lambda t: zc + cor * abs(t) ** 2 + sk * t * w - wav * abs(math.sin(t * pi)) * (1 - rn) + rn * op * .5 * math.sqrt(max(0, 1 - t * t)); bot = lambda t: top(t) - op * (1 if rn == 0 else 1.) * max(0, 1 - abs(t) ** 2.4) ** .6; ts = np.linspace(-1, 1, 41); ln = mat('#5a2c33', rough=.4, coat=.2)
    if op > .012:
        sheet = lambda f, m, n=28: living_sheet(f, m, n); living_sheet(lambda u, v: F(cx + (v * 2 - 1) * w * .99, top(v * 2 - 1) * (1 - u) + bot(v * 2 - 1) * u, .008), mat('#5e1424', rough=.45)); tz = lambda v: (v * 2 - 1); living_sheet(lambda u, v: F(cx + tz(v) * w * .62, bot(tz(v) * .62) + op * .42 * u * max(0, 1 - tz(v) ** 2) ** .5 + .008, .013 + .012 * math.sin(pi * u)), mat('#ff8a94', rough=.28, sss=.3, coat=.4)); tube([F(cx + t * w, bot(t), .01) for t in ts], .011, ln, 6)
    tube([F(cx + t * w, top(t), .012) for t in ts], [.0165 * (.5 + .5 * math.sin(pi * (i + .8) / 41.6) ** .5) for i in range(41)], ln, 7)
from living import sheet as _sheet
def living_sheet(f, m, n=28): return _sheet(f, m, n, n, 0)

MOOD = dict(
    happy=dict(up=.9, low=-.44, tilt=.12, w=.17, lift=.07, wave=.0, open=.15, earL=(6, 0), earR=(6, 0), squash=1.0, roll=-3),
    curious=dict(up=.9, low=-.86, upL=.72, gaze=(.18, .16), pupil=1.12, w=.095, wave=.0, lift=.05, skew=.14, cx=.03, earL=(0, 0), earR=(38, 10), roll=8, tilt=.05),
    grumpy=dict(up=.3, low=-.62, tilt=-.42, pupil=.92, w=.11, lift=-.07, wave=0, earL=(34, 24), earR=(34, 24), squash=.95, cheeks=1),
    startled=dict(up=.98, low=-.98, pupil=.62, w=.062, open=.13, round=1, lift=0, wave=0, earL=(-14, -6), earR=(-14, -6), squash=1.05, mz=Z(143)),
    sleepy=dict(up=-.12, low=-.66, tilt=.14, gaze=(0, -.18), w=.085, lift=.03, wave=.028, earL=(58, 8), earR=(50, 8), squash=.96, roll=6),
    sly=dict(up=.42, upR=.68, low=-.5, tilt=-.1, gaze=(-.3, .02), w=.14, lift=.03, wave=.0, skew=.32, cx=.035, earL=(4, 0), earR=(26, 6), roll=-5))
WHO = [('dewy', 'fern', 'happy', ('#1a0d05', '#7a3e12', '#e8a23c')), ('scaled', 'sky', 'curious', ('#120a18', '#8a4a16', '#ffc04a')), ('pebbled', 'plum', 'grumpy', ('#0f1408', '#4c6a1c', '#b8d850')), ('down', 'honey', 'startled', ('#0a1020', '#1f5a8c', '#6fc8ee')), ('jelly', 'coral', 'sleepy', ('#1c0a1c', '#6a2f78', '#d58ae0')), ('shaggy', 'night', 'sly', ('#1a0f06', '#8a5a1c', '#f0c05c'))]

def being(kind, pal, E, eyes_, az=0, el=5, lod=2):
    reset(); _m.clear(); base, dark, lite, tum = (lin(c) for c in PALS[pal]); H = Hide(kind); plump.LOOK.update(dict(zip(('rim', 'mid', 'lite'), eyes_))); q_ = E.get('squash', 1.); ps = Matrix.Rotation(math.radians(E.get('roll', 0)), 4, 'Y') @ Matrix.Diagonal((1 / math.sqrt(q_), 1 / math.sqrt(q_), q_, 1)); fluffy = kind in ('down', 'shaggy')
    prof = outline('120 58 158 58 172 88 182 124 196 176 170 210 120 210', 60); bm = bmesh.new(); n = 160; rings = []
    for x, z in prof: r = max(x, .0005); rings.append([bm.verts.new((r * math.sin(a), -r * math.cos(a) * .88, z)) for a in np.linspace(0, 2 * pi, n, False)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); body = mesh(bm); q = body.modifiers.new('s', 'SUBSURF'); q.levels = lod; bake(body); S = Skin(body); ex, ez, K = X(143), Z(115), .7
    if E.get('cheeks'): P = verts(body); w = np.max([np.exp(-(((P[:, 0] - s * .52) / .2) ** 2 + ((P[:, 2] - Z(141)) / .16) ** 2)) for s in (1, -1)], 0) * (P[:, 1] < 0); w = w * E['cheeks']; P[:, 1] -= .07 * w; P[:, 0] += .05 * w * np.sign(P[:, 0]); body.data.vertices.foreach_set('co', P.ravel()); body.data.update(); S = Skin(body)
    ins = lambda P: np.min([np.hypot((P[:, 0] - s * ex) / (.226 * K), (P[:, 2] - ez) / (.24 * K)) + 9 * (P[:, 1] > 0) for s in (1, -1)], 0); mw = E.get('w', .12); mk = lambda P: np.hypot((P[:, 0] - E.get('cx', 0)) / (mw + .025), (P[:, 2] - E.get('mz', Z(140)) + .03) / (.05 + E.get('open', 0) * .8)) + 9 * (P[:, 1] > 0)
    P = verts(body); P[:, 1] += .22 * edge(1.06, .9, ins(P)); body.data.vertices.foreach_set('co', P.ravel()); body.data.update(); rs = np.random.RandomState(3); st = [(q, r) for q, r in zip(rs.uniform((0, .5), (.8, 1.95), (26, 2)), rs.uniform(.022, .05, 26))]
    def skin(P):
        C = np.tile(base, (len(P), 1)); front = P[:, 1] < .0; back = step(1.2, 2.0, P[:, 2])[:, None]; C = C * (1 - .28 * back) + dark * .28 * back
        if kind == 'shaggy': m = np.max([step(1.15, .8, np.hypot(np.abs(P[:, 0]) - a[0], P[:, 2] - a[1]) / r) for a, r in st if not (abs(a[0]) < .5 and a[1] < 1.6)], 0) * .85; C = C * (1 - m[:, None]) + tum * m[:, None]
        e = np.hypot(P[:, 0] / (41 / U), (P[:, 2] - Z(178)) / (29 / U)); sf = .02 if kind != 'dewy' else .12; m = edge(1 + sf, 1 - sf, e) * front; C = C * (1 - m[:, None]) + tum * m[:, None]
        for s in (1, -1): e = np.hypot((P[:, 0] - s * X(155)) / (11 / U), (P[:, 2] - Z(136)) / (6.5 / U)); m = edge(1.25, .3, e) * .42 * front; C = C * (1 - m[:, None]) + lin('#ff5f80') * m[:, None]
        return C
    H.near = lambda P: np.minimum(ins(P), mk(P) + .3)
    H.put(body, skin, 330000, lambda P: ((ins(P) > 1.02) & (mk(P) > (1. if fluffy else 0)) & (ins(P) > (1.12 if fluffy else 1.02))) * 1.); flat = lambda c: (lambda P: np.tile(c, (len(P), 1)))
    for s, key in ((1, 'earR'), (-1, 'earL')):
        rl, pt = E.get(key, (0, 0)); piv = V((.27 * s, .03, 1.78)); Mx = Matrix.Translation(piv) @ Matrix.Rotation(math.radians(rl * s), 4, 'Y') @ Matrix.Rotation(math.radians(-pt), 4, 'X') @ Matrix.Translation(-piv); mir = lambda p: p * (-s, 1); lean = lambda x, z: .1 * (z - 1.9)
        a = balloon(mir(outline('92 80 70 60 50 22 66 12 86 4 104 40 108 72 104 76 97 80 92 80')), .05, .62, shape=lean); b = balloon(mir(outline('92 74 76 56 62 28 70 20 82 16 96 44 100 68 98 71 95 74 92 74')), -.055, .5, .11, shape=lean); [o.data.transform(Mx) or o.data.update() for o in (a, b)]; H.put(a, flat(dark), 70000, None, (0, 0, 1), .8); H.put(b, flat(lite), 40000, None, (0, 0, 1), .6, True)
        p, k = S.ray((X(174) * -s, -4, Z(157)), (0, 1, 0)); arm = clay([('e', (0, 0, 0), (.165, .125, .25))], None, .012, 2); arm.data.transform(Matrix.Translation(p + k * .035) @ Matrix.Rotation(math.radians(20 * s), 4, 'Y') @ Matrix.Rotation(math.radians(-38 * s), 4, 'Z')); H.put(arm, flat(dark), 60000)
        foot = clay([('e', (0, 0, 0), (.33, .36, .15)), ('e', (0, -.1, .015), (.28, .27, .15))], None, .013, 5); foot.data.transform(Matrix.Translation((.45 * s, -.42, .145)) @ Matrix.Rotation(math.radians(8 * s), 4, 'Z')); H.put(foot, flat(base * .7 + dark * .3), 80000, None, (0, -1, -.2), .8)
    if kind == 'down':
        m1 = grad([(0, PALS[pal][1]), (.6, PALS[pal][0]), (1, '#fff8dc')], 0, rough=.7, coat=0, ribs=0)
        for i in range(9): a = (i - 4) * .27; place(plume(m1, .46 - .03 * abs(i - 4), .075, .3, .3, .8), ((i - 4) * .035, -.02 + .02 * (i % 2), 1.96), (math.sin(a), .1 + .1 * (i % 2), math.cos(a)), (0, -1, 0))
        for i in range(15): a = (i % 5 - 2) * .42; b = (i // 5) * .4; place(plume(m1, .5, .1, .15, .3, .8), (.62, .56, .45 + .08 * (i // 5)), (.75 + .1 * math.cos(a), .45, .15 + b + math.sin(a) * .4), (0, -1, .3))
    else:
        tf = balloon(outline('104 74 94 50 106 42 112 44 112 32 128 28 134 38 146 42 142 62 134 74 124 76 112 76 104 74'), -.04, .72, shape=lambda x, z: -.05 * (z - 1.95)); H.put(tf, flat(lite), 60000, None, (0, 0, 1)); pf = clay([('e', (.86, .42, Z(170)), (.31, .3, .29)), ('e', (.98, .3, Z(160)), (.2, .2, .2)), ('e', (1.05, .38, Z(178)), (.16, .17, .16)), ('e', (.8, .5, Z(157)), (.2, .2, .2))], None, .014, 7); H.put(pf, lambda P: (lambda m: dark * (1 - m[:, None]) + lite * m[:, None])(edge(.3, .7, (P[:, 2] - .25) * .9 + (P[:, 0] - .6) * .35)), 90000, None, (.3, .5, .2))
    a_, e_ = math.radians(az), math.radians(el); viewer = ps.inverted() @ (V((-math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.3)))
    for s in (1, -1): eye(S, ex * s, ez, s, viewer, H, base * .8 + dark * .2, E, K)
    mouth(S, E); [setattr(o, 'matrix_world', ps @ o.matrix_world) for o in list(bpy.context.scene.objects)]
BG = dict(fern='#f3f1dc', sky='#fdeedd', plum='#e6f1ec', honey='#dcecf5', coral='#e6eefa', night='#fbe9dc', clay='#dff0e2')
def film(out, kind, pal, ey, size=360, spp=10, fps=12):
    """Moods come and go for no particular reason."""
    base = dict(up=.8, low=-.8, tilt=.05, gaze=(0, 0), pupil=1., w=.12, lift=.05, wave=.045, open=0., round=0., cx=0., skew=0., mz=Z(140), earL=(0, 0), earR=(0, 0), squash=1., roll=0., cheeks=0.); g = globals(); cache = {}
    def keep(fn):
        def f(*a, **k):
            key = fn.__name__ + repr([x.tolist() if hasattr(x, 'tolist') else x for x in a if not callable(x)]) + repr({q: v for q, v in k.items() if not callable(v)})
            if key not in cache: o = fn(*a, **k); me = o.data; cache[key] = ([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); return o
            me = bpy.data.meshes.new('c'); me.from_pydata(cache[key][0], [], cache[key][1]); me.shade_smooth(); return link(bpy.data.objects.new('c', me))
        return f
    g['balloon'], g['clay'] = keep(balloon), keep(clay)
    def full(m): d = {**base, **MOOD[m]}; u = d.pop('up'); d.setdefault('upL', u); d.setdefault('upR', u); return d
    seq = ['happy', 'curious', 'sly', 'grumpy', 'startled', 'sleepy']; hold, move = 11, 4; F = []
    for i, m in enumerate(seq):
        a, b = full(m), full(seq[(i + 1) % len(seq)])
        for k in range(hold + move):
            t = 0 if k < hold else (k - hold + 1) / (move + 1); t = t * t * (3 - 2 * t) if t else 0; e = {q: tuple(x + (y - x) * t for x, y in zip(a[q], b[q])) if isinstance(a[q], tuple) else a[q] + (b[q] - a[q]) * t for q in a}; n = i * (hold + move) + k; w = 2 * pi * n / (len(seq) * (hold + move))
            e['squash'] *= 1 + .012 * math.sin(w * 6) + (.05 * math.exp(-k / 2.) * math.cos(k * 1.6) if m == 'startled' else 0); e['roll'] += .8 * math.sin(w * 3)
            if m == 'happy' and k < hold: e['open'] *= 1 + .12 * math.sin(k * 1.8); e['roll'] += 3 * math.sin(k * 1.1)
            if (m, k) in (('curious', 6), ('sly', 7), ('grumpy', 5)): e['upL'] = e['upR'] = -.55; e['low'] = -.6
            F.append(e)
    for n, e in enumerate(F):
        p = f'{out}/{n:03d}.png'
        if os.path.exists(p): continue
        being(kind, pal, e, ey, -10, 5, 1); shoot(p, size, spp, az=-10, el=5, look=1.36, dist=13.7, tint=BG[pal]); print('F', n, flush=True)
if __name__ == '__main__' and sys.argv[1] == 'film': film(sys.argv[2], *WHO[0][:2], WHO[0][3]); sys.exit()
if __name__ == '__main__':
    import time, traceback
    out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for k, p, md, ey in WHO:
        if sys.argv[4:] and k not in sys.argv[4:]: continue
        t = time.time()
        try: being(k, p, MOOD[md], ey, -12, 5); shoot(f'{out}/{k}.png', size, spp, az=-12, el=5, look=1.36, dist=13.7, tint=BG[p]); print('DONE', k, round(time.time() - t), flush=True)
        except Exception: print('FAIL', k); traceback.print_exc()
