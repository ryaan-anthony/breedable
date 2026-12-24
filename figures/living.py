"""Twelve creatures with only living parts: fur, feathers, fins, horns, shells, wings, markings and glow."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
import studio
K = '#1c1420'
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def skin(c, spots=(), glow=None, **k):
    """Smooth hide with painted regions. glow: (colour, power) lights up wherever attribute g1 is painted."""
    k = {'rough': .52, 'sss': .22, 'sssr': (.9, .5, .45), 'scale': .08, 'coat': .05, **k}; m = mat(c, spots=spots, masks=[('g1', glow[0], {})] if glow else (), **k)
    if glow: g = m.node_tree; a = g.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'g1'; q = g.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = glow[1]; g.links.new(a.outputs['Fac'], q.inputs[0]); b = bsdf(m); b.inputs['Emission Color'].default_value = srgb(glow[0]); g.links.new(q.outputs[0], b.inputs['Emission Strength'])
    return m
def grad(stops, glow=0, hair=False, rough=.4, alpha=1, sss=.3, coat=.2, ribs=0, film=0, metal=0):
    """Colour running root to tip. Works on sheets (attribute t) and on fur."""
    m = bpy.data.materials.new('g'); g = N(m); out = g.add('OutputMaterial'); b = g.add('BsdfPrincipled', {'Roughness': rough, 'Metallic': metal}); g.l.new(b.outputs[0], out.inputs[0]); f = g.add('HairInfo').outputs['Intercept'] if hair else g.add('Attribute', attribute_name='t').outputs['Fac']
    c = g.ramp(f, [(p, srgb(h)) for p, h in stops])
    if ribs: s = g.add('Attribute', attribute_name='s').outputs['Fac']; w = g.math('ABSOLUTE', g.math('SUBTRACT', g.math('FRACT', g.math('MULTIPLY', s, float(ribs))), .5)); c = g.mix(g.math('MULTIPLY', g.add('MapRange', {0: w, 1: .36, 2: .5, 3: 0., 4: 1.}).outputs[0], .45), c, (1, 1, 1, 1))
    g.l.new(c, b.inputs['Base Color'])
    if glow: g.l.new(c, b.inputs['Emission Color']); g.l.new(g.math('MULTIPLY', g.math('POWER', f, 1.6), glow), b.inputs['Emission Strength'])
    if sss and not hair: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Scale'].default_value = .1
    if coat and not hair: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if film: b.inputs['Thin Film Thickness'].default_value = film; b.inputs['Thin Film IOR'].default_value = 1.6
    return m
def sheet(f, m, nu=40, nv=40, thick=.014, close=False):
    """A living membrane. f(u, v): u runs root to tip, v runs across."""
    bm = bmesh.new(); t = bm.verts.layers.float.new('t'); s = bm.verts.layers.float.new('s'); G = []
    for i in range(nu + 1):
        R = []
        for j in range(nv + (0 if close else 1)): p = bm.verts.new(f(i / nu, j / nv)); p[t] = i / nu; p[s] = j / nv; R.append(p)
        G.append(R)
    for i in range(nu):
        for j in range(nv): q = (j + 1) % len(G[0]); bm.faces.new((G[i][j], G[i][q], G[i + 1][q], G[i + 1][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = mesh(bm, m)
    if thick: q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = thick; q.offset = 0
    return o
def plume(m, L, w, bend=.2, cup=.15, point=.75, name='pl'):
    """One feather, root at the origin, along +Z, curving toward +Y."""
    def f(u, v): e = v * 2 - 1; W = w * math.sin(pi * min(1, u ** point * .93 + .06)) ** .7; return (e * W, bend * L * u * u + cup * W * e * e - .03 * w * (1 - abs(e)) * 2, L * u)
    return sheet(f, m, 18, 10, .008)
def place(o, p, d, face, s=1): o.matrix_world = Matrix.Translation(p) @ frame(d, V(face).cross(V(d))) @ Matrix.Scale(s, 4); return o
def coat(o, n, L, m, comb, rad=.004, keep=None, curl=.2, lie=.6):
    """Fur that can lie in a different direction at every point."""
    me = o.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); Q = np.empty(len(P) * 3); me.vertices.foreach_get('normal', Q); Q = Q.reshape(-1, 3)
    ctr = P[T].mean(1); ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); ar = ar * (np.clip(keep(ctr), 0, 1) if keep else 1); i = np.random.choice(len(T), n, p=ar / ar.sum()); w = np.random.dirichlet((1, 1, 1), n); p = (P[T[i]] * w[..., None]).sum(1); q = (Q[T[i]] * w[..., None]).sum(1); q /= np.linalg.norm(q, axis=1)[:, None]
    c = comb(p) if callable(comb) else np.tile(np.array(comb, float), (n, 1)); c = c / (np.linalg.norm(c, axis=1)[:, None] + 1e-6); L = (L(p) if callable(L) else np.full(n, L)) * np.random.uniform(.65, 1.1, n); cl = noise(p, 5) if n < 90000 else np.zeros(n); j = np.random.normal(0, curl, (n, 3)) * .6 + np.stack([cl, np.roll(cl, 1) * 0, cl], 1) * curl; X = np.zeros((n, 6, 3))
    for k in range(6): s = k / 5; X[:, k] = p + (q * (s * (1 - lie * .5 * s)) + c * (lie * s ** 1.6) + j * (s * s * .5)) * L[:, None]
    h = bpy.data.hair_curves.new('c'); h.add_curves([6] * n); h.points.foreach_set('position', X.reshape(-1).astype(np.float32)); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(np.array([1, 1, .9, .75, .5, .15]) * rad, n).astype(np.float32)); return link(bpy.data.objects.new('c', h), m)
def head(c, s, m=.2, cheek=1., jaw=.3):
    x, y, z = c; return [('e', c, (s, s * .95, s * .9)), ('e', (.44 * s, y - .4 * s, z - .26 * s), (.44 * s * cheek, .42 * s, .4 * s), 'm'), ('c', (0, y - .66 * s, z - .27 * s), (0, y - (.66 + m) * s, z - .3 * s), jaw * s, jaw * .72 * s)]
def look(c, s, iris, at=(.43, -.76, .06), r=.27, d=(.42, -1, .04), tall=1.18, lash=K, pupil=.56, slit=1., glow=0, low=None, brow=None):
    """Big glassy eyes, set into the head, with a dark lash line."""
    x, y, z = c; m = eye_mat(iris, pupil, size=.98, slit=slit, glow=glow); hi = mat('#ffffff', emit='#ffffff', power=2.2); r *= s
    for q in (1, -1):
        p = V((at[0] * s * q, y + at[1] * s, z + at[2] * s)); f = V((d[0] * q, d[1], d[2])).normalized(); B = Matrix.Translation(p) @ frame(f, V((0, 0, 1)).cross(f)) @ Matrix.Diagonal((r, r * tall, r * .62, 1)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=36, radius=1); mesh(bm, m).matrix_world = B
        for a, b, k in ((-.3, .4, .25), (.32, -.38, .12), (.1, .56, .07)): h = ball((0, 0, 0), 1, hi, 3); w = math.sqrt(1 - a * a - b * b); h.matrix_world = B @ Matrix.Translation((a, b, w * .985)) @ frame((a, b, w)) @ Matrix.Diagonal((k, k, .06, 1))
        for lm, n0, cut, rad in ((lash, V((float(os.environ.get('TILT', '.45')) * q, 1, 0)), .885, 1.05), (low, V((0, -1, 0)), .84, 1.05), (brow, V((.1 * q, 1, 0)), .52, 1.12)):
            if not lm: continue
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=36, radius=rad); n0 = n0.normalized(); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n0 * cut, plane_no=n0, clear_inner=True); o = mesh(bm, lm if hasattr(lm, 'node_tree') else mat(lm, rough=.3)); o.matrix_world = B; w = o.modifiers.new('s', 'SOLIDIFY'); w.thickness = .07; w.offset = -.3
def nose(c, s, m=.2, col='#3a1c28', w=.1): return ball((0, c[1] - (.66 + m + .2) * s, c[2] - .2 * s), (w * s, .06 * s, .07 * s), mat(col, rough=.12, coat=1), 4)
def mouth(o, c, s, m=.2, w=.2, drop=.42, col='#5a2030', r=.018, up=.08):
    S = Skin(o); P = []
    for t in np.linspace(-1, 1, 21): p, n = S.ray((t * w * s, c[1] - 3, c[2] - drop * s + up * s * t * t + .035 * s * (1 - abs(math.sin(t * pi)))), (0, 1, 0)); P += [p + n * .003] if p else []
    if len(P) > 4: tube(P, r * s, mat(col, rough=.5), 4)
def blush(o, c, s, col='#ff7f9a'):
    S = Skin(o)
    for q in (1, -1): p, n = S.ray((.66 * s * q, c[1] - 3, c[2] - .3 * s), (0, 1, 0)); (ball((0, 0, 0), 1, mat(col, rough=.6, alpha=.5), 4).__setattr__('matrix_world', Matrix.Translation(p) @ frame(n) @ Matrix.Diagonal((.13 * s, .09 * s, .012 * s, 1))) if p else None)
def paint(o, f):
    P = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); a = o.data.attributes.get('g1') or o.data.attributes.new('g1', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.clip(f(P), 0, 1).astype(np.float32)); return o
def fine(o): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; return bake(o)
def dots(cs, r): C = np.array(cs); return lambda P: step(1.12, .88, np.min(np.linalg.norm(P[:, None] - C[None], axis=2) / (np.array(r)[None] if hasattr(r, '__len__') else r), axis=1))
def spline(B, n): 
    g = lambda i: V(B[max(0, min(len(B) - 1, i))]); L = []
    for k in range(n + 1): u = k / n * (len(B) - 1); q = min(int(u), len(B) - 2); f = u - q; L.append(.5 * (2 * g(q) + (g(q + 1) - g(q - 1)) * f + (2 * g(q - 1) - 5 * g(q) + 4 * g(q + 1) - g(q + 2)) * f * f + (3 * g(q) - g(q - 1) - 3 * g(q + 1) + g(q + 2)) * f ** 3))
    return L
def velvet(o, n=60000, L=.03, keep=None, comb=(0, .45, -.8), rad=.0032):
    """A very short coat in the colours already painted on the skin."""
    m = o.data.materials[0].copy(); g = m.node_tree; b = bsdf(m); src = b.inputs['Base Color'].links[0].from_socket
    if not b.inputs['Emission Strength'].is_linked: g.links.new(src, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .22
    return coat(o, n, L, m, comb, rad, keep, .15, .75)
def paws(P, r, y=-.1): return [('e', (x, yy + y, r * .8), (r, r * 1.3, r * .8), 'm') for x, yy in P]
def earsheet(root, tip, w, m, cup=.3, both=True, face=(0, -1, 0), shape=.8):
    for q in ((1, -1) if both else (1,)):
        a = V((root[0] * q, *root[1:])); b = V((tip[0] * q, *tip[1:])); d = b - a; F = frame(d, V(face).cross(d)); n = F @ V((0, 1, 0)); x = F @ V((1, 0, 0)); sheet(lambda u, v: a + d * u + x * ((v * 2 - 1) * w * math.sin(pi * min(1, u ** shape * .9 + .1)) ** .8) - n * (cup * w * (1 - (v * 2 - 1) ** 2)) * (1 if n.y < 0 else -1) * -1, m, 24, 16, .03)

def solcub():       # lion cub with a sunrise mane
    c, s = (0, -.42, 1.22), .46; g = '#f6b04c'; b = clay([('e', (0, .1, .5), (.42, .46, .46)), ('c', (0, -.05, .75), (0, -.3, 1.0), .32, .3), ('c', (.2, -.32, .6), (.23, -.44, .12), .15, .12, 'm'), ('e', (.36, .08, .27), (.2, .34, .26), 'm')] + paws([(.23, -.44), (.4, -.22)], .13) + head(c, s, .14), skin(g, [((0, -.55, .55), (.24, .3, .45), '#fff0cf', .25), ((0, -.98, 1.07), (.27, .3, .17), '#fff4dc', .2)]), smooth=8)
    velvet(b, 70000, .035)
    f = grad([(0, '#ffcf6a'), (.35, '#ff9a3c'), (.7, '#ff4f6d'), (1, '#c93fd0')], .55, True, .5); C = np.array(c)
    coat(b, 26000, lambda p: .43 + .1 * np.sin(np.arctan2(p[:, 0], p[:, 2] - c[2]) * 5), f, lambda p: (p - C) * (1, 0, 1) + (0, .16, .0), rad=.0065, lie=.75, curl=.22, keep=lambda p: step(.13, .2, p[:, 1] - c[1] + .16) * step(.42, .36, np.abs(p[:, 1] - c[1])) * step(.75, .9, p[:, 2]))
    for q in (1, -1): clay([('e', (.36 * q, -.42, 1.62), (.15, .08, .15))], skin(g), vox=.015); ball((.355 * q, -.485, 1.615), (.095, .04, .095), skin('#ff9d8a'))
    T = spline([(0, .5, .25), (-.35, .85, .3), (-.6, .8, .75), (-.55, .6, 1.05)], 14); clay([('c', p, q, .06, .06) for p, q in zip(T, T[1:])], skin(g), vox=.02); e = ball(T[-1], .13, skin('#ff9a3c'), 4); coat(e, 5000, .3, f, lambda p: p * 0 + (.1, -.15, 1), rad=.007, lie=.9)
    look(c, s, '#d9731a'); nose(c, s, .14, '#7a2b3a'); mouth(b, c, s, .14); blush(b, c, s); return dict(look=.98, dist=11.6, az=32)
def swirlemur():    # lemur with a great banded spiral tail
    c, s = (0, -.4, 1.2), .42; F = '#8fa6c9'; b = clay([('e', (0, .08, .52), (.36, .4, .46)), ('c', (0, -.05, .8), (0, -.28, 1.0), .28, .28), ('c', (.2, -.28, .75), (.2, -.5, .14), .1, .085, 'm'), ('e', (.32, .05, .28), (.17, .32, .27), 'm')] + paws([(.2, -.5), (.34, -.25)], .1) + head(c, s, .26, .95), skin(F, [((0, -.5, .6), (.22, .3, .42), '#fbf6ee', .25), ((0, -.98, 1.13), (.42, .42, .32), '#fbf6ee', .12), ((.2, -.76, 1.24), (.16, .2, .19), '#33305e', .15), ((-.2, -.76, 1.24), (.16, .2, .19), '#33305e', .15)]), smooth=8)
    coat(b, 26000, .05, grad([(0, '#6d86b0'), (1, '#b7c9e4')], 0, True, .6), (0, .5, -.8), rad=.0045, keep=lambda p: step(-.42, -.3, p[:, 1])); velvet(b, 45000, .03, lambda p: step(-.25, -.38, p[:, 1]))
    n = 120; P = []
    for k in range(n + 1): t = k / n; a = -.5 * pi + t * 2.35 * 2 * pi; r = .68 * (1 - t) ** .8 + .07; P.append(V((-.16 - .1 * t, .82 + math.cos(a) * r * 1.0, .98 + math.sin(a) * r)))
    P = [V((0, .4, .22)), V((-.08, .6, .2))] + P; A = grad([(0, '#3a2f7a'), (1, '#5a49b8')], 0, True, .6); B = grad([(0, '#7af0e0'), (1, '#d8fff2')], .5, True, .6); w = 10
    for k in range(0, len(P) - 1, w):
        seg = P[k:k + w + 1]; i = k // w; u = k / len(P); r = .17 * (1 - .45 * u) + .02; o = clay([('c', p, q, r, r) for p, q in zip(seg[::3], seg[3::3] + [seg[-1]])], skin('#4a3d98' if i % 2 else '#9af5e6'), vox=.026, smooth=3); d = np.array((seg[-1] - seg[0]).normalized()); coat(o, 5200, .085, A if i % 2 else B, lambda p, d=d: np.tile(d, (len(p), 1)), rad=.0055, lie=.8)
    earsheet((.24, -.34, 1.46), (.5, -.3, 1.84), .15, grad([(0, '#8fa6c9'), (1, '#fbf6ee')])); look(c, s, '#f0a51c', r=.3); nose(c, s, .26); mouth(b, c, s, .26, .16); return dict(look=1.0, dist=11.8, az=40)
def noctare():      # night hare with glowing ears and markings
    c, s = (0, -.42, 1.14), .42; b = fine(clay([('e', (0, .14, .5), (.4, .5, .44)), ('c', (0, -.05, .7), (0, -.3, .95), .28, .27), ('c', (.17, -.32, .62), (.19, -.46, .11), .1, .085, 'm'), ('e', (.32, .2, .34), (.2, .38, .33), 'm'), ('e', (.33, -.1, .09), (.12, .36, .09), 'm')] + paws([(.19, -.46)], .1) + head(c, s, .14, 1.05), None, vox=.024, smooth=8)); b.data.materials.append(skin('#34348a', [((0, -.5, .6), (.2, .3, .42), '#cfd2ff', .3), ((0, -.95, 1.0), (.24, .26, .15), '#dfe2ff', .25)], ('#6affea', 2.0), rough=.45, sheen=.3))
    hip = [(.44, .02 + .42 * math.sin(t), .4 + .33 * math.cos(t)) for t in np.linspace(-.5, 2.6, 8)]; hip = [(q * x, y + .16, z) for x, y, z in hip for q in (1, -1)]; szs = [r for r in np.linspace(.05, .02, 8) for _ in (1, 2)]; brow = [(0, -.72, 1.42), (.085, -.7, 1.455), (-.085, -.7, 1.455), (.16, -.64, 1.47), (-.16, -.64, 1.47)]
    def mk(P): return dots(hip, szs)(P * (0, 1, 1) + np.where(P[:, :1] > 0, .44, -.44) * (1, 0, 0)) * (np.abs(P[:, 0]) > .2) * (P[:, 1] > -.25) + dots(brow, [.05, .032, .032, .02, .02])(P * (1, 0, 1) + (0, -.7, 0)) * (P[:, 1] < -.5)
    paint(b, mk); velvet(b, 60000, .026); E = grad([(0, '#34348a'), (.45, '#4a4fd0'), (.78, '#4fd6f0'), (1, '#c8fff4')], 1.3); [sheet((lambda q: lambda u, v: (lambda e, W: V((q * (.17 + .16 * u + .12 * u * u) + e * W, -.36 + .42 * u * u - .1 * W * 2 * (1 - e * e), 1.42 + 1.02 * u - .2 * u * u)))(v * 2 - 1, .17 * math.sin(pi * min(1, u ** .75 * .92 + .08)) ** .8))(q), E, 40, 20, .035) for q in (1, -1)]
    e = ball((-.05, .68, .42), .15, skin('#4a4fd0'), 4); coat(e, 7000, .3, grad([(0, '#4a4fd0'), (.5, '#4fc6f0'), (1, '#d8fff6')], 1.2, True), lambda p: p * 0 + (-.1, .5, .8), rad=.007, lie=.9)
    look(c, s, '#38d8e8', glow=.25, r=.29); nose(c, s, .14, '#ff9ac0', .07); mouth(b, c, s, .14, .14); return dict(look=1.14, dist=12.6, az=42)
def lumibex():      # ibex kid with opal horns
    c, s = (0, -.72, 1.5), .37; b = clay([('e', (0, .1, .88), (.32, .56, .32)), ('c', (0, -.32, .95), (0, -.62, 1.32), .24, .19), ('c', (.16, -.3, .7), (.17, -.34, .12), .1, .06, 'm'), ('c', (.17, .46, .74), (.18, .5, .36), .14, .07, 'm'), ('c', (.18, .5, .36), (.18, .44, .1), .07, .062, 'm'), ('c', (0, .62, 1.02), (0, .78, 1.12), .07, .03)] + head(c, s, .36, .85, .3), skin('#f4f0fb', [((0, .5, .95), (.6, .5, .45), '#b9a4ee', .5), ((0, .3, .2), (.6, 1.4, .3), '#8f7be0', .35), ((0, -1.18, 1.37), (.2, .2, .14), '#ffe4ec', .3)]), vox=.024, smooth=8)
    for x, y in ((.17, -.36), (.18, .43)):
        for q in (1, -1): clay([('c', (x * q, y, .1), (x * q, y - .02, .03), .062, .078)], skin('#5b45b8', coat=.6), vox=.014, smooth=3)
    H = grad([(0, '#6a4fd8'), (.4, '#e77fd8'), (.7, '#ffc48a'), (1, '#c9fff0')], .5, coat=.8, rough=.2, film=420)
    for q in (1, -1):
        L = spline([(.13 * q, -.72, 1.8), (.2 * q, -.66, 2.12), (.32 * q, -.36, 2.36), (.43 * q, .02, 2.34), (.48 * q, .22, 2.12)], 90); sheet(lambda u, v: (lambda k: L[k] + frame(L[min(90, k + 1)] - L[max(0, k - 1)], V((1, 0, 0))) @ V((math.cos(v * 2 * pi), math.sin(v * 2 * pi), 0)) * ((.092 * (1 - u) ** .75 + .008) * (1 + .13 * (1 - u) * math.sin(u * 95))))(round(u * 90)), H, 180, 24, 0, True)
    velvet(b, 60000, .028)
    M = grad([(0, '#b9a4ee'), (.6, '#e9a6ea'), (1, '#fff1fb')], .35, True); coat(b, 9000, .2, M, lambda p: p * 0 + (0, .75, -.55), rad=.006, lie=.85, keep=lambda p: step(.12, .05, np.abs(p[:, 0])) * step(-.62, -.5, p[:, 1]) * step(1.05, 1.15, p[:, 2]) * step(.2, .0, p[:, 1]) + step(.7, .76, p[:, 1])); coat(b, 4500, .17, M, lambda p: p * 0 + (0, -.35, -1), rad=.006, lie=.8, keep=lambda p: step(-.38, -.46, p[:, 1]) * step(1.3, 1.2, p[:, 2]) * step(.85, .98, p[:, 2]) * step(.16, .1, np.abs(p[:, 0])))
    earsheet((.27, -.66, 1.62), (.66, -.6, 1.6), .1, grad([(0, '#d9ccf8'), (1, '#8f7be0')]), face=(0, -1, .4)); look(c, s, '#7a4fe0', r=.3); nose(c, s, .36, '#a4608f', .09); mouth(b, c, s, .36, .15); blush(b, c, s, '#ff9ac8'); return dict(look=1.18, dist=13, az=42)
def frillisk():     # frilled lizard with a sunburst
    c, s = (0, -.62, 1.2), .4; b = clay([('e', (0, .12, .62), (.32, .52, .32)), ('c', (0, -.2, .75), (0, -.5, 1.02), .25, .22), ('c', (.24, -.24, .55), (.36, -.4, .1), .11, .085, 'm'), ('c', (.26, .42, .5), (.38, .4, .1), .15, .1, 'm')] + [('e', (x + k * .075, y - .11 + abs(k) * .03, .05), (.045, .1, .045), 'm') for x, y in ((.36, -.4), (.38, .38)) for k in (-1, 0, 1)] + [('c', p, q, max(.03, .2 * (1 - i / 16) ** 1.1), max(.028, .2 * (1 - (i + 1) / 16) ** 1.1)) for i, (p, q) in enumerate(zip(*(lambda L: (L, L[1:]))(spline([(0, .55, .55), (-.1, 1.0, .3), (-.5, 1.25, .25), (-.85, 1.05, .42), (-.78, .82, .66), (-.62, .9, .74)], 16))))] + head(c, s, .22, 1.05, .34), skin('#19b7b0', [((0, -.4, .55), (.24, .9, .5), '#fff2b8', .2), ((0, -1.0, 1.03), (.34, .4, .2), '#fff2b8', .2), ((-.62, .95, .6), (.3, .3, .3), '#ff5f9e', .5)], bump=((40, .25),)), vox=.022, smooth=7)
    F = grad([(0, '#19b7b0'), (.22, '#ffd84a'), (.55, '#ff7a4a'), (.82, '#ff3f8e'), (1, '#ffd0f0')], .75, ribs=15, alpha=.96)
    def f(u, v): a = (v - .5) * 1.62 * pi; R = .24 + .66 * u * (1 + .07 * abs(math.cos(a * 7.5)) * u); back = .16 - .1 * u + .22 * u * u; return V((math.sin(a) * R, -.46 + back + .035 * u * math.cos(v * 15 * 2 * pi), 1.16 + math.cos(a) * R * .98))
    sheet(f, F, 34, 180, .016); [ball((.12 * q * i / 9 * 0, .05 + .1 * i, .93 - .02 * i), (.03, .05, .075 - .004 * i), skin('#ff5f9e'), 3) for i in range(6) for q in (1,)]
    look(c, s, '#ff8a1c', at=(.5, -.7, .14), r=.28, d=(.55, -1, .05), slit=1.5); mouth(b, c, s, .22, .4, .4, '#0d6a68', up=.12); [ball((.05 * q, -1.02 - .085, 1.13), .014, mat('#0d6a68'), 3) for q in (1, -1)]; return dict(look=.98, dist=12.2, az=30)
def drifella():     # glowing jelly with trailing veils
    Z = 1.42; m = grad([(0, '#ff9ae0'), (.5, '#b48aff'), (1, '#5fd0ff')], .35, alpha=.8, rough=.12, coat=1, sss=.6); c = V((0, 0, Z))
    def bell(u, v): a = v * 2 * pi; h = u * 1.92; r = math.sin(h) * .62 * (1 + .07 * u ** 5 * math.sin(a * 9)); return c + V((math.sin(a) * r, -math.cos(a) * r, math.cos(h) * .56 + .02))
    sheet(bell, m, 60, 144, .02, True); core = ball(c + V((0, 0, .05)), (.5, .5, .42), skin('#e8b4ff', sss=.6, rough=.2)); bsdf(core.data.materials[0]).inputs['Emission Color'].default_value = srgb('#ff9ae0'); bsdf(core.data.materials[0]).inputs['Emission Strength'].default_value = .35
    G = mat('#fff3b8', emit='#ffe98a', power=3); [ball(c + V((math.sin(a) * math.sin(h) * .635, -math.cos(a) * math.sin(h) * .635, math.cos(h) * .575 + .02)), r, G, 3) for a, h, r in [(-.9, .55, .035), (-1.4, .85, .045), (.2, .35, .03), (-2.1, .7, .035), (.95, .8, .04), (-.3, .62, .022), (1.6, .5, .03), (-2.7, 1.0, .04)]]
    V1 = grad([(0, '#ffb0ea'), (.45, '#c79aff'), (1, '#7fe8ff')], .8, alpha=.72, rough=.15)
    for i in range(5):
        a = i * 1.2566 + .35; d = V((math.sin(a), -math.cos(a), 0)); w = V((d.y, -d.x, 0)); sheet(lambda u, v: c + V((0, 0, -.12)) + d * (.26 + .22 * u + .06 * math.sin(u * 6 + i)) + w * ((v - .5) * (.2 + .1 * math.sin(u * pi)) * (1 - .55 * u) + .1 * math.sin(u * 5 + i * 2) * u) + d * (.045 * math.sin(v * 9 + u * 24) * (.3 + u)) + V((0, 0, -1.02 * u - .06 * math.sin(i * 2) * u)), V1, 80, 16, .008)
    T = grad([(0, '#ff9ae0'), (1, '#e8ffff')], 1.6)
    for i in range(9): a = i * .698; L = [c + V((math.sin(a) * (.5 + .1 * k / 9 * math.sin(i * 3)), -math.cos(a) * (.5 + .1 * k / 9 * math.cos(i)), -.18 - (.55 + .3 * math.sin(i * 2.3) ** 2) * k / 9)) + V((.06 * math.sin(k * .8 + i), .06 * math.cos(k * .7 + i), 0)) for k in range(10)]; tube(L, [.024 - .0016 * k for k in range(10)], mat('#ffb8ee', rough=.2, sss=.5, emit='#ff9ae0', power=.5), 5); ball(L[-1], .036, G, 3)
    look((0, 0, Z), .6, '#5a3fe0', at=(.4, -.93, -.06), r=.22, d=(.4, -1, .1)); mouth(core, (0, 0, Z + .1), .6, .2, .11, .33, '#7a2f90', .018) if False else tube([(-.075, -.605, Z - .13), (-.035, -.62, Z - .155), (.035, -.62, Z - .155), (.075, -.605, Z - .13)], .011, mat('#7a2f90'), 4); [ball((.33 * q, -.515, Z - .1), (.06, .02, .035), mat('#ff7fc0', alpha=.6), 3) for q in (1, -1)]; return dict(look=1.05, dist=12, az=22)
def scarabby():     # chubby beetle with an oil-sheen shell
    c, s = (0, -.72, .8), .42; b = clay([('e', (0, .2, .55), (.56, .68, .36)), ('e', (0, -.32, .7), (.46, .34, .36))] + [('c', (.4, y, .42), (.62, y + dy, .12), .09, .075, 'm') for y, dy in ((-.3, -.12), (.15, .0), (.58, .12))] + [('e', (.64, y + dy - .05, .07), (.095, .13, .07), 'm') for y, dy in ((-.3, -.12), (.15, 0), (.58, .12))] + head(c, s, .08, 1.15, .36), skin('#4a3a86', [((0, -1.05, .66), (.42, .4, .26), '#ffd9b0', .15), ((0, 0, .1), (1, 1.4, .28), '#ff9d7a', .3)], coat=.4), vox=.024, smooth=8)
    S1 = grad([(0, '#1fd6b0'), (.45, '#3f7df5'), (.8, '#a044f0'), (1, '#ff5fb8')], .12, coat=1, rough=.16, metal=.65, film=520)
    for q in (1, -1):
        def f(u, v): h = u * pi * .93 + .03; a = v * 1.02 * pi * .5; r = math.sin(h) ** .72; return V((q * (.03 + math.sin(a) * r * .69) + q * .07 * u, .24 - math.cos(h) * .84, .56 + math.cos(a) * r * .6 + .05 * u))
        sheet(f, S1, 60, 40, .05)
        W = grad([(0, '#ffe9a8'), (1, '#ffb0e0')], .4, alpha=.6, rough=.1, ribs=5); sheet(lambda u, v: V((q * (.1 + .3 * v + .3 * u * v), .75 + .62 * u * (1 - .35 * v), .5 + .16 * u + .1 * v - .1 * v * v)), W, 24, 24, .008)
    P = grad([(0, '#4a3a86'), (1, '#ff9d5a')], .5)
    for q in (1, -1):
        L = spline([(.16 * q, -.86, 1.14), (.26 * q, -.92, 1.42), (.46 * q, -1.0, 1.55)], 12); tube(L, .024, skin('#4a3a86'), 5)
        ball(L[-1], .075, mat('#ffc46a', rough=.3, sss=.6, emit='#ffb04a', power=.9), 4)
    look(c, s, '#1fb8a0', at=(.46, -.74, .06), r=.3, d=(.45, -1, .04)); mouth(b, c, s, .08, .22, .46); blush(b, c, s); return dict(look=.76, dist=11.4, az=40)
def pufflin():      # round owlet in sunset feathers
    c = V((0, 0, .98)); R = V((.7, .66, .74)); b = clay([('e', c, R)] + [('e', (.2 * 1, -.6, .98), (.0001,) * 3)] if False else [('e', c, R)], skin('#7a6be0')); pal = [['#fff3e0', '#ffc9b0'], ['#ffd9c0', '#ff9da8'], ['#ffb0b8', '#f06fc0'], ['#e48ae0', '#a45be8'], ['#a882f0', '#5f63e8'], ['#6f8cf5', '#2fa0e8'], ['#5fc0f5', '#28d6d0']]
    src = [plume(grad([(0, a), (.55, a), (1, z)], .1, rough=.55, coat=0), .3, .1, .16, .25, .62) for a, z in pal]; G = [[] for _ in src]; n = 620
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996; d = V((math.sin(a) * r, -math.cos(a) * r, z)); p = c + V([x * y for x, y in zip(d, R)])
        if p.z < .34 or (d.y < -.55 and (p.x / .44) ** 2 + ((p.z - 1.1) / .3) ** 2 < 1): continue
        N_ = V([x / y for x, y in zip(d, R)]).normalized(); dn = (V((0, .12, -1)) - N_ * V((0, .12, -1)).dot(N_)).normalized(); belly = step(-.35, -.75, d.y) * step(.35, .0, z); k = int(np.clip((z + .85) / 1.8 * 7, 0, 6.99)); k = 0 if belly > .5 else k; G[k].append(Matrix.Translation(p - N_ * .02 - dn * .1) @ frame((dn + N_ * .2).normalized(), N_.cross(dn)) @ Matrix.Scale(random.uniform(.85, 1.1), 4))
    for o, g in zip(src, G): copies(o, g)
    f = grad([(0, '#fff4ea'), (1, '#ffffff')], .22, True, .7); D = clay([('e', (.23, -.57, 1.1), (.29, .13, .29), 'm')], skin('#fff6ee')); C2 = np.array(((.23, 0, 1.1), (-.23, 0, 1.1))); coat(D, 9000, .09, f, lambda p: (p - np.where(p[:, :1] > 0, C2[0], C2[1])) * (1, 0, 1), rad=.005, lie=.9, keep=lambda p: step(-.4, -.55, p[:, 1]))
    look((0, 0, 1.1), 1, '#ff9a1c', at=(.235, -.665, 0), r=.19, d=(.14, -1, 0), tall=1.02); clay([('c', (0, -.68, 1.03), (0, -.8, .93), .07, .025)], skin('#ffb03a', coat=.6), vox=.012, smooth=4)
    for q in (1, -1):
        for k in range(4): place(plume(grad([(0, '#6f8cf5'), (.6, '#28d6d0'), (1, '#e8fff6')], .5), .42 - .05 * k, .07, .3), (q * (.26 + .06 * k), -.2 + .06 * k, 1.58 - .05 * k), (q * (.45 + .22 * k), .1, 1 - .18 * k), (0, -1, 0))
        for k in range(5): place(plume(grad([(0, '#a882f0'), (.6, '#f06fc0'), (1, '#ffd0a0')], .2), .62 - .05 * k, .11, .1), (q * (.62 + .02 * k), -.1 + .11 * k, 1.12 - .02 * k), (q * (.55 - .03 * k), .12 + .1 * k, -.8), (q, 0, .3))
        for k in (-1, 0, 1): clay([('c', (.2 * q + k * .06, -.42, .1), (.2 * q + k * .1, -.62, .05), .05, .04)], skin('#ffb03a'), vox=.014, smooth=3)
        clay([('c', (.2 * q, -.2, .3), (.2 * q, -.4, .08), .07, .055)], skin('#ffb03a'), vox=.014)
    return dict(look=.98, dist=11.8, az=26)
def mantalu():      # sky manta pup
    Z = 1.15
    def surf(sg):
        def f(u, v): x = (v * 2 - 1); w = abs(x); yy = (u * 2 - 1); ch = .72 * (1 - w) ** .62 + .02; y = yy * ch + .1 + .38 * w * w; th = .3 * (1 - w) ** 1.5 * max(0, 1 - yy * yy) ** .6 + .012 * (1 - yy * yy); return V((x * 1.42, y, Z + sg * th * (1 if sg > 0 else .75) + .55 * w ** 1.7 - .1 * w))
        return f
    top = sheet(surf(1), None, 60, 120, 0); bot = sheet(surf(-1), None, 60, 120, 0); bm = bmesh.new(); [bm.from_mesh(o.data) for o in (top, bot)]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); [bpy.data.objects.remove(o) for o in (top, bot)]; b = mesh(bm, None); r = b.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .014; q = b.modifiers.new('s', 'SMOOTH'); q.iterations = 8; bake(b)
    b.data.materials.append(skin('#2f6fe8', [((0, .1, Z - .28), (1.2, 1.0, .27), '#f2fbff', .1), ((1.4, .4, Z + .4), (.55, .7, .4), '#7a4ff0', .5), ((-1.4, .4, Z + .4), (.55, .7, .4), '#7a4ff0', .5)], ('#8afff0', 2.2), rough=.25, coat=.6)); rs = np.random.RandomState(5); C = [(x, y, Z + .25) for x, y in rs.uniform((-.95, -.25), (.95, .75), (34, 2))]; R_ = rs.uniform(.02, .05, 34); paint(b, lambda P: step(1.12, .85, np.min(np.linalg.norm(P[:, None, :2] - np.array(C)[None, :, :2], axis=2) / R_[None], axis=1)) * (P[:, 2] > Z + .02 + .5 * np.abs(P[:, 0] / 1.42) ** 1.7 - .06))
    for q in (1, -1): clay([('c', (.24 * q, -.5, Z), (.33 * q, -.82, Z - .02), .1, .075), ('c', (.33 * q, -.82, Z - .02), (.26 * q, -1.0, Z - .1), .075, .035)], skin('#2f6fe8', [((.3 * q, -1.0, Z - .1), (.2, .2, .2), '#7a4ff0', .5)], coat=.5), vox=.02)
    L = spline([(0, .7, Z), (.05, 1.15, Z + .05), (-.2, 1.55, Z + .25), (-.55, 1.6, Z + .6), (-.75, 1.35, Z + .85)], 40); tube(L, [.075 * (1 - k / 44) + .008 for k in range(41)], skin('#4a5ff0'), 8)
    e = L[-1]; [sheet(lambda u, v, q=q: e + V((-.12 * u * 1.2 + q * .24 * u * v, -.34 * u + .12 * v * u, .2 * u + .26 * v * u * q * .6)), grad([(0, '#4a5ff0'), (1, '#8afff0')], 1.2, alpha=.9), 16, 12, .012) for q in (1, -1)]
    look((0, 0, Z), 1, '#1fb0d8', at=(.27, -.44, .13), r=.125, d=(.42, -1, .22)); S = Skin(b); tube([p + n * .004 for t in np.linspace(-1, 1, 17) for p, n in [S.ray((t * .2, -3, Z - .075 + .05 * t * t), (0, 1, 0))] if p], .011, mat('#1a3a8a'), 4); return dict(look=1.22, dist=12, az=20, el=20)
def velvane():      # plush bat with aurora wings
    c, s = (0, -.12, 1.42), .42; b = clay([('e', (0, .05, .95), (.34, .32, .4)), ('e', (.15, -.1, .6), (.08, .12, .07), 'm')] + head(c, s, .06, 1.05, .3), skin('#6a45b0', [((0, -.55, 1.3), (.3, .3, .17), '#f3dcff', .2)]), smooth=8); coat(b, 40000, .085, grad([(0, '#4e2f8e'), (.6, '#7f58cc'), (1, '#c9a4ff')], .05, True, .6), (0, .35, -.8), rad=.0048, keep=lambda p: 1 - step(-.4, -.5, p[:, 1]) * step(1.2, 1.25, p[:, 2])); coat(b, 9000, .16, grad([(0, '#e8d0ff'), (1, '#ffffff')], 0, True), (0, -.25, -.9), rad=.0055, keep=lambda p: step(-.12, -.2, p[:, 1]) * step(1.14, 1.04, p[:, 2]) * step(.75, .85, p[:, 2]))
    W = grad([(0, '#5a35a8'), (.3, '#c446c8'), (.6, '#ff7f9a'), (.85, '#ffc46a'), (1, '#fff3b0')], .9, alpha=.93, rough=.3); bone = skin('#4e2f8e')
    for q in (1, -1):
        sh = V((.26 * q, .1, 1.12)); el_ = V((.8 * q, .12, 1.5)); F = [V((1.5 * q, .02, 1.98)), V((1.72 * q, -.02, 1.36)), V((1.32 * q, .0, .78)), V((.72 * q, .06, .58)), V((.22 * q, .12, .72))]
        def f(u, v): k = v * 4; i = min(int(k), 3); t = k - i; tip = F[i].lerp(F[i + 1], t); sag = math.sin(pi * t); tip = tip.lerp(el_ if i < 3 else sh, .2 * sag); root = el_.lerp(sh, max(0, (v - .45) / .55) ** .8); p = root.lerp(tip, u); return p + V((0, -.12 * math.sin(pi * u) - .06 * sag * u, 0))
        sheet(f, W, 36, 100, .012); tube([sh, sh.lerp(el_, .5) + V((0, -.02, .05)), el_], [.055, .045, .038], bone, 6); [tube([el_, el_.lerp(p, .5) + V((0, -.13, 0)), p + V((0, -.01, 0))], [.032, .022, .009], bone, 5) for p in F[:4]]; ball(el_ + V((0, -.02, .03)), .045, bone, 3)
    earsheet((.2, -.1, 1.7), (.5, -.06, 2.28), .22, grad([(0, '#6a45b0'), (.5, '#e07fd0'), (1, '#ffc4a0')], .35), cup=.45, shape=.6); look(c, s, '#ffb020', r=.31); nose(c, s, .06, '#ff8ab0', .08); mouth(b, c, s, .06, .17); [clay([('c', (.07 * q, -.545, 1.235), (.072 * q, -.56, 1.17), .02, .006)], mat('#ffffff', rough=.2), vox=.006, smooth=1) for q in (1, -1)]; return dict(look=1.4, dist=14, az=18)
def tidepup():      # seal pup with streaming fins
    c, s = (0, -.62, 1.04), .44; T = spline([(0, .3, .42), (0, .85, .3), (-.12, 1.3, .32), (-.28, 1.6, .55)], 10); b = fine(clay([('e', (0, .05, .46), (.44, .66, .4)), ('c', (0, -.3, .6), (0, -.52, .88), .36, .32)] + [('c', p, q, .3 * (1 - i / 11) + .04, .3 * (1 - (i + 1) / 11) + .04) for i, (p, q) in enumerate(zip(T, T[1:]))] + head(c, s, .16, 1.15, .34), None, vox=.026, smooth=9)); b.data.materials.append(skin('#4aa8f0', [((0, -.55, .42), (.36, .55, .46), '#fbfeff', .2), ((0, -1.06, .92), (.4, .4, .24), '#fbfeff', .15), ((-.2, 1.5, .5), (.5, .5, .5), '#4f5ff0', .6), ((0, .2, .95), (.5, .8, .22), '#2f6fe0', .5)], ('#b8fff6', 1.7), rough=.25, coat=.5)); rs = np.random.RandomState(2); C = [(-.33 + .06 * rs.rand(), y, .6 + .14 * math.sin(y * 6)) for y in np.linspace(-.1, .95, 9)]; C += [(-x, y, z) for x, y, z in C] + [(-.13, -.6, 1.43), (0, -.56, 1.45), (.13, -.6, 1.43)]; paint(b, dots(C, [.05, .035, .045, .03, .045, .03, .04, .028, .025] * 2 + [.035, .045, .035]))
    F = grad([(0, '#4aa8f0'), (.4, '#5f7ff5'), (.75, '#a884ff'), (1, '#d8fbff')], .7, alpha=.94, ribs=7)
    for q in (1, -1):
        sheet(lambda u, v: V((q * (.34 + .62 * u * (1 - .25 * v)), -.32 + .55 * v * (.35 + u) + .1 * u, .34 - .27 * u + .1 * math.sin(pi * u) + .03 * math.sin(v * 14) * u)), F, 30, 50, .03)
        sheet(lambda u, v: V((q * (.3 + .3 * u + .12 * v * u), -.52 + .2 * u + .5 * u * v, 1.12 + .42 * u * (1 - v * 1.1) + .02 * math.sin(v * 16) * u)), F, 26, 40, .018)
        e = T[-1]; sheet(lambda u, v: e + V((q * (.03 + .46 * u * (1 - .55 * v)), .1 * u + .34 * u * v, -.05 + .38 * u * (.25 + v) + .04 * math.sin(v * 11 + u * 4) * u)), F, 30, 40, .02)
    sheet(lambda u, v: V((.03 * math.sin(v * 9) * u, -.5 + .95 * v + .28 * u, 1.38 - .62 * v ** .8 + .36 * u * math.sin(pi * (v * .85 + .12)) - .03)), F, 24, 60, .018)
    look(c, s, '#2455c8', r=.3); nose(c, s, .16, '#26305a', .12); mouth(b, c, s, .16, .18); blush(b, c, s); wh = mat('#ffffff', rough=.4); [tube([(.13 * q, -1.05, .92), (.3 * q, -1.12, .93 + k * .05), (.46 * q, -1.06, .9 + k * .11)], [.005, .004, .001], wh, 2) for q in (1, -1) for k in (-1, 0, 1)]; return dict(look=.84, dist=12.2, az=42)
def plumeko():      # gecko that fans like a peacock
    c, s = (0, -.72, .9), .4; b = clay([('e', (0, .05, .48), (.3, .58, .25)), ('c', (0, -.35, .58), (0, -.6, .8), .22, .22)] + [('c', (.22, y, .42), (.5, y + dy, .3), .1, .075, 'm') for y, dy in ((-.3, -.12), (.42, .06))] + [('c', (.5, y + dy, .3), (.56, y + dy - .1, .08), .075, .06, 'm') for y, dy in ((-.3, -.12), (.42, .06))] + [('c', (.56, y - .1, .07), (.56 + math.sin(a) * .17, y - .1 - math.cos(a) * .17, .045), .038, .034, 'm') for y in (-.42, .48) for a in (-.9, -.3, .3, .9)] + [('e', (.56 + math.sin(a) * .19, y - .1 - math.cos(a) * .19, .042), (.055, .055, .035), 'm') for y in (-.42, .48) for a in (-.9, -.3, .3, .9)] + [('c', (0, .5, .48), (0, .95, .5), .2, .13)] + head(c, s, .2, 1.1, .38), skin('#9be04a', [((0, -.3, .26), (.4, 1.2, .2), '#fff6c4', .25), ((0, -1.1, .74), (.4, .4, .2), '#fff6c4', .2), ((0, .1, .75), (.13, .7, .2), '#19b89a', .3), ((0, .9, .5), (.3, .3, .3), '#19b89a', .5)]), vox=.022, smooth=7)
    P = grad([(0, '#19b89a'), (.35, '#28d6c0'), (.62, '#3f8df5'), (.8, '#8a4ff0'), (1, '#ffb0f0')], .3, rough=.35, coat=.3); G1, G2 = mat('#ffe04a', emit='#ffd040', power=1.1, rough=.4), mat('#3a1f90', rough=.25, coat=1)
    for ring, (n, L, w, y, lean) in enumerate(((17, 1.45, .105, .98, .34), (13, 1.05, .095, .9, .2), (9, .68, .085, .82, .06))):
        for i in range(n):
            a = (i / (n - 1) - .5) * 2.55; d = V((math.sin(a), lean, math.cos(a))).normalized(); o = plume(P, L, w, -.08 if False else .1, .1, 1.5); base = V((0, y, .52)); place(o, base, d, (0, -1, .1)); M = o.matrix_world
            for r, z, mm in ((.066, .02, G1), (.038, .032, G2)): e = ball((0, 0, 0), 1, mm, 3); e.matrix_world = M @ Matrix.Translation((0, .1 * L * .64 + z, L * .8)) @ Matrix.Diagonal((r, .012, r * 1.35, 1))
    for k in range(5): a = (k - 2) * .38; place(plume(P, .34 - .04 * abs(k - 2), .055, .25, .1, 1.2), (.05 * (k - 2), -.62, 1.24), (math.sin(a), .45, math.cos(a)), (0, -1, 0))
    look(c, s, '#ff7a2a', at=(.52, -.68, .2), r=.3, d=(.55, -1, .1), slit=1.6); mouth(b, c, s, .2, .44, .4, '#3f7a1c', up=.14); blush(b, c, s, '#ff9a7a'); return dict(look=1.0, dist=12.8, az=28)

def meadow():
    """Swap the paper studio for soft grass and open sky."""
    def ground():
        m = bpy.data.materials.new('gr'); g = N(m); o = g.add('OutputMaterial'); b = g.add('BsdfPrincipled', {'Roughness': .95}); g.l.new(b.outputs[0], o.inputs[0]); p = g.add('NewGeometry').outputs['Position']; n = g.add('TexNoise', {'Vector': p, 'Scale': .7, 'Detail': 4.}).outputs[0]; g.l.new(g.ramp(n, [(.35, srgb('#3d7a45')), (.55, srgb('#5f9a4c')), (.72, srgb('#86b058'))]), b.inputs['Base Color']); return m
    return ground
def shot(path, size, spp, **kw):
    G = meadow()(); old = studio.mat
    def m2(c, **k): return G if c == '#MEADOW' else old(c, **k)
    studio.mat = m2; sc = bpy.context.scene
    try:
        air = kw.pop('el', 11); rs = np.random.RandomState(1); L = []
        for _ in range(85):
            x, y = rs.uniform(-4.5, 4.5, 2); 
            if math.hypot(x, y) < 1.35: continue
            for k in range(rs.randint(5, 11)): a = rs.rand() * 6.28; h = rs.uniform(.07, .2); L.append([(x + rs.normal(0, .035), y + rs.normal(0, .035), 0)] * 1 + [(x + math.cos(a) * h * .3, y + math.sin(a) * h * .3, h * .7), (x + math.cos(a) * h * .75, y + math.sin(a) * h * .75, h)])
        h = bpy.data.hair_curves.new('gr'); h.add_curves([3] * len(L)); h.points.foreach_set('position', np.array(L, np.float32).ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile([.013, .01, .001], len(L)).astype(np.float32)); link(bpy.data.objects.new('gr', h), grad([(0, '#3b7a42'), (1, '#86b856')], 0, True, .6))
        shoot(path, size, spp, tint='#MEADOW', el=air, sky=True, **kw)
    finally: studio.mat = old
ALL = dict(solcub=solcub, swirlemur=swirlemur, noctare=noctare, lumibex=lumibex, frillisk=frillisk, drifella=drifella, scarabby=scarabby, pufflin=pufflin, mantalu=mantalu, velvane=velvane, tidepup=tidepup, plumeko=plumeko)
if __name__ == '__main__':
    import time, traceback
    out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for n in sys.argv[4:] or ALL:
        t = time.time(); reset()
        try: k = ALL[n](); shot(f'{out}/{n}.png', size, spp, **k); print('DONE', n, round(time.time() - t), flush=True)
        except Exception: print('FAIL', n); traceback.print_exc()
