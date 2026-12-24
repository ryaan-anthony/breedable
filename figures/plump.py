"""The first designs in 3D. Shapes come straight from the original drawing's own outlines; nothing is redesigned."""
import sys, os, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from original import pelt, tint, hide, verts, lin, _m
U = 75.; X = lambda x: (x - 120) / U; Z = lambda y: (212 - y) / U
def outline(d, n=26):
    """Sample an SVG path made of M and C commands."""
    v = [float(q) for q in re.findall(r'-?\d+\.?\d*', d)]; p = np.array(v).reshape(-1, 2); L = [p[0]]; t = np.linspace(0, 1, n)[1:, None]
    for i in range(1, len(p) - 2, 3): a, b, c, e = p[i - 1], p[i], p[i + 1], p[i + 2]; L += list((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e)
    return np.array([(X(x), Z(y)) for x, y in L])
def balloon(poly, y0, flat=.6, fat=9., vox=.011, smooth=8, step_=.022, shape=None):
    """Inflate a flat outline into a soft solid with the same silhouette."""
    q = np.vstack([poly, poly[:1]]); a, b = q[:-1], q[1:]; lo, hi = poly.min(0), poly.max(0); gx, gz = np.meshgrid(np.arange(lo[0], hi[0], step_), np.arange(lo[1], hi[1], step_)); P = np.stack([gx.ravel(), gz.ravel()], 1); ins = np.zeros(len(P), bool)
    for s, e in zip(a, b): c = ((s[1] > P[:, 1]) != (e[1] > P[:, 1])); ins ^= c & (P[:, 0] < (e[0] - s[0]) * (P[:, 1] - s[1]) / (e[1] - s[1] + 1e-12) + s[0])
    P = P[ins]; d = b - a; t = np.clip(((P[:, None] - a) * d).sum(2) / ((d * d).sum(1) + 1e-12), 0, 1); R = np.linalg.norm(P[:, None] - a - t[..., None] * d, axis=2).min(1); bm = bmesh.new()
    for (x, z), r in zip(P, R):
        if r > .02: y = y0 + (shape(x, z) if shape else 0); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Diagonal((r, min(r, fat) * flat, r, 1)))
    o = mesh(bm); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = smooth; m.factor = .5; return bake(o)
def velour(o, f, n, L=.017, comb=(0, 0, -1), curl=.16, rad=.00135, keep=None): tint(o, f); o.data.materials.append(hide()); return pelt(o, n, L, lambda P: np.clip(f(P), 0, 1) ** .6 * .97 + .012, comb, rad, keep, curl, .55, .25)
def edge(a, b, x): return np.clip((x - a) / (b - a), 0, 1)
PAL = dict(Clay=('#e2825a', '#b9573c', '#ffb48c', '#ffe0c4'))

CAM = [0, 5]
LOOK = dict(rim='#120705', mid='#47200f', lite='#a65f2a')
def iris_mat(ri, rp):
    m = bpy.data.materials.new('iris'); g = N(m); out = g.add('OutputMaterial'); s = g.add('SeparateXYZ', {0: g.add('TexCoord').outputs['Object']}); x, y, z = s.outputs; r = g.math('SQRT', g.math('ADD', g.math('POWER', x, 2.), g.math('POWER', y, 2.))); an = g.math('ARCTAN2', y, x); mr = lambda v, a, b, c=0., d=1.: g.add('MapRange', {0: v, 1: a, 2: b, 3: c, 4: d}).outputs[0]
    ang = lambda k, w: g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: g.math('MULTIPLY', g.math('COSINE', an), k), 1: g.math('MULTIPLY', g.math('SINE', an), k), 2: g.math('MULTIPLY', r, w)}).outputs[0], 'Scale': 1., 'Detail': 6., 'Roughness': .65}).outputs[0]
    fib = ang(11., 9.); big = ang(3.2, 14.); t = mr(r, rp, ri); c = g.ramp(t, [(0, srgb('#2a1209')), (.12, srgb(LOOK['lite'])), (.45, srgb(LOOK['mid'])), (.8, srgb(LOOK['mid'])), (.97, srgb(LOOK['rim']))])
    c = g.mix(g.math('MULTIPLY', mr(fib, .42, .68), .75), c, srgb(LOOK['lite']), 'MIX'); c = g.mix(mr(big, .5, .72), c, srgb('#3d1a0c')); c = g.mix(mr(t, .72, 1.), c, srgb(LOOK['rim']))
    # Light enters at the upper left and pools at the lower right, inside the iris.
    d = g.math('ADD', g.math('MULTIPLY', x, .5), g.math('MULTIPLY', y, -.87)); pool = g.math('MULTIPLY', mr(d, ri * .05, ri * .8), mr(t, 1., .55)); c = g.mix(g.math('MULTIPLY', pool, .7), c, srgb('#e08a3e')); em = g.math('ADD', .1, g.math('MULTIPLY', pool, .6))
    c = g.mix(mr(r, rp * 1.0, rp * 1.05, 1., 0.), c, (.0012, .0008, .001, 1)); wht = mr(r, ri * .985, ri * 1.05); c = g.mix(wht, c, srgb('#f1e4d8')); em = g.math('MULTIPLY', em, mr(r, rp, rp * 1.08)); em = g.math('MULTIPLY', em, g.math('SUBTRACT', 1., g.math('MULTIPLY', wht, .9)))
    b = g.add('BsdfPrincipled', {'Base Color': c, 'Roughness': .45, 'Specular IOR Level': .2, 'Emission Color': c, 'Emission Strength': em, 'Normal': g.add('Bump', {'Height': fib, 'Strength': .5, 'Distance': .01}).outputs[0]}); g.l.new(b.outputs[0], out.inputs[0]); return m
def wet_mat():
    m = bpy.data.materials.new('cornea'); g = N(m); out = g.add('OutputMaterial'); f = g.add('Fresnel', {'IOR': 1.5}).outputs[0]; x = g.add('MixShader', {0: g.math('ADD', .015, g.math('MULTIPLY', f, 1.0), clamp=True)}); g.l.new(g.add('BsdfTransparent').outputs[0], x.inputs[1]); g.l.new(g.add('BsdfGlossy', {'Roughness': .015}).outputs[0], x.inputs[2]); g.l.new(x.outputs[0], out.inputs[0]); return m
def soul(S, x, z, s, viewer, base, dark, R=.288, ri=.24, rp=.143, open_=.252, low=.226, sweet=.09):
    """An eye with depth: pupil, recessed iris, clear wet surface, and soft lids that carry the expression."""
    p, k = S.ray((x, -4, z), (0, 1, 0)); f = (k * .16 + V((0, -1, 0)) * .84).normalized(); F = Matrix.Translation(p - f * .138) @ frame(f, V((0, 0, 1)).cross(f)); T = Matrix.Diagonal((1, 1.07, 1, 1)); o = F.translation; g = (viewer - o).normalized(); g = (g * .75 + f * .25).normalized(); G = Matrix.Translation(o) @ frame(g, V((0, 0, 1)).cross(g)) @ T
    bm = bmesh.new(); rho = np.concatenate([np.linspace(.001, rp, 8), np.linspace(rp * 1.02, ri, 26), ri + (R * .965 - ri) * np.sin(np.linspace(.03, 1, 22) * pi / 2)]); n = 160; r0 = R * .965; zr = math.sqrt(r0 * r0 - ri * ri); rows = []
    for r in rho: h = zr - .1 if r < rp else (zr - .008 - .034 * (1 - (r - rp) / (ri - rp)) ** .8 if r <= ri else math.sqrt(max(0, r0 * r0 - r * r))); rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), h)) for a in np.linspace(0, 2 * pi, n, False)])
    for a, b in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    mesh(bm, iris_mat(ri, rp)).matrix_world = G; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=128, v_segments=96, radius=R); c = mesh(bm, wet_mat()); c.matrix_world = G; c.visible_shadow = False
    # The main sparkle, plus a small one low on the other side, as in the drawing.
    hi = mat('#ffffff', emit='#ffffff', power=2.6); FT = F @ T
    for u, v, q, m in ((-.36, .42, .06, hi), (.4, -.42, .026, mat('#ffffff', emit='#fff1de', power=1.2, alpha=.85))): u *= .2; v *= .2; w = math.sqrt(R * R - u * u - v * v); h = ball((0, 0, 0), 1, m, 5); h.matrix_world = FT @ Matrix.Translation(V((u, v, w * 1.003))) @ frame((u, v, w)) @ Matrix.Diagonal((q, q * 1.12, .002, 1))
    Q = R * 1.035; ec = base * .82 + dark * .18
    for sg, cut, tl in ((1, open_, sweet), (-1, low, -.04)):
        nn = V((tl * s, sg, -1.25)); c0 = cut - 1.25 * math.sqrt(Q * Q - cut * cut); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=128, v_segments=96, radius=Q); L = nn.length; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=nn / L * (c0 / L), plane_no=nn / L, clear_inner=True); lid = mesh(bm); q = lid.modifiers.new('s', 'SOLIDIFY'); q.thickness = .02; q.offset = 1; q = lid.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .0065; q = lid.modifiers.new('m', 'SMOOTH'); q.iterations = 4; bake(lid); lid.data.transform(FT); lid.data.update(); velour(lid, lambda P: np.tile(ec, (len(P), 1)), 60000, .013, comb=(0, 0, sg))
        edge_ = []
        for th in np.linspace(.12, pi - .12, 60):
            lo, hi_ = 0., pi / 2; d = V((math.cos(th), sg * math.sin(th), 0))
            for _ in range(30): md = (lo + hi_) / 2; pt = (d * math.sin(md) + V((0, 0, math.cos(md)))) * Q; lo, hi_ = (md, hi_) if nn.dot(pt) < c0 else (lo, md)
            edge_.append(FT @ (pt * 1.004))
        tube(edge_, [(.0095 if sg > 0 else .0075) * math.sin(pi * (i + 1) / 61) ** .4 for i in range(60)], mat('#2b110d', rough=.18, coat=.8), 6)
        if sg < 0: tube([o + (e - o) * .985 + (FT.to_3x3() @ V((0, .006, 0))) for e in edge_], .006, mat('#fff2ea', rough=.05, coat=1, alpha=.45), 5)

def pebbybun(color='Clay'):
    reset(); _m.clear(); base, dark, lite, tum = (lin(c) for c in PAL[color]); DEPTH = .88
    prof = outline('120 58 158 58 172 88 182 124 196 176 170 210 120 210', 60); bm = bmesh.new(); n = 160; rings = []
    for x, z in prof: r = max(x, .0005); rings.append([bm.verts.new((r * math.sin(a), -r * math.cos(a) * DEPTH, z)) for a in np.linspace(0, 2 * pi, n, False)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); body = mesh(bm); q = body.modifiers.new('s', 'SUBSURF'); q.levels = 1; bake(body)
    def skin(P):
        C = np.tile(base, (len(P), 1)); front = P[:, 1] < 0; e = np.hypot(P[:, 0] / (41 / U), (P[:, 2] - Z(178)) / (29 / U)); m = edge(1.02, .99, e) * front; C = C * (1 - m[:, None]) + tum * m[:, None]
        for s in (1, -1): e = np.hypot((P[:, 0] - s * X(156)) / (11.5 / U), (P[:, 2] - Z(138)) / (7 / U)); m = edge(1.2, .4, e) * .5 * front; C = C * (1 - m[:, None]) + lin('#ff6f8f') * m[:, None]
        return C
    S = Skin(body); inside = lambda P: np.min([np.hypot((P[:, 0] - s * X(143)) / .218, (P[:, 2] - Z(116)) / .232) + 9 * (P[:, 1] > 0) for s in (1, -1)], 0)
    q = verts(body); dent = edge(1.06, .9, inside(q)); q[:, 1] += .3 * dent + .035 * edge(1.75, 1.0, inside(q)) * (1 - dent) * (np.abs(q[:, 0]) < X(143)); q[:, 2] += 0; body.data.vertices.foreach_set('co', q.ravel()); body.data.update(); velour(body, skin, 540000, keep=lambda P: (inside(P) > 1.02) * 1.); flat = lambda c: (lambda P: np.tile(c, (len(P), 1)))
    front = lambda x, z, up=0.: (lambda p, k: p + k * up)(*S.ray((x, -4, z), (0, 1, 0)))
    for s in (1, -1):
        mir = lambda p: p * (s, 1)
        lean = lambda x, z: .1 * (z - 1.9)
        velour(balloon(mir(outline('92 80 70 60 50 22 66 12 86 4 104 40 108 72 104 76 97 80 92 80')) * 1, .05, .62, shape=lean), flat(dark), 90000, .015)
        velour(balloon(mir(outline('92 74 76 56 62 28 70 20 82 16 96 44 100 68 98 71 95 74 92 74')), -.055, .5, .11, shape=lean), flat(lite), 60000, .014)
        # Mitten arms rest on the tummy; feet peek out in front.
        arm = clay([('e', (0, 0, 0), (.165, .125, .25))], None, .012, 2); p, k = S.ray((X(174) * -s, -4, Z(157)), (0, 1, 0)); a = Matrix.Translation(p + k * .035) @ Matrix.Rotation(math.radians(20 * s), 4, 'Y') @ Matrix.Rotation(math.radians(-38 * s), 4, 'Z'); arm.data.transform(a); velour(arm, flat(dark), 60000)
        foot = clay([('e', (0, 0, 0), (.33, .36, .15)), ('e', (0, -.1, .015), (.28, .27, .15))], None, .013, 5); foot.data.transform(Matrix.Translation((.45 * s, -.42, .145)) @ Matrix.Rotation(math.radians(8 * s), 4, 'Z')); sole = lambda P: (lambda m: base * m[:, None] + dark * (1 - m[:, None]))(edge(.075, .1, P[:, 2])); velour(foot, sole, 90000)
    tuft = balloon(outline('104 74 94 50 106 42 112 44 112 32 128 28 134 38 146 42 142 62 134 74 124 76 112 76 104 74'), -.04, .72, shape=lambda x, z: -.05 * (z - 1.95)); velour(tuft, flat(lite), 70000, .02); T = Skin(tuft); dk = mat('#f0936c', rough=.8)
    for d in ('114 64 112 54 116 50 120 48', '126 64 128 56 128 52 128 50'): L = [T.ray((x, -4, z), (0, 1, 0)) for x, z in outline(d, 14)]; tube([p + k * .006 for p, k in L if p], [.021 * math.sin(pi * (i + 1.5) / (len(L) + 2)) ** .5 for i in range(len([1 for p, _ in L if p]))], dk, 6)
    puff = clay([('e', (.86, .42, Z(170)), (.31, .3, .29)), ('e', (.98, .3, Z(160)), (.2, .2, .2)), ('e', (1.05, .38, Z(178)), (.16, .17, .16)), ('e', (.8, .5, Z(157)), (.2, .2, .2))], None, .014, 7); velour(puff, lambda P: (lambda m: dark * (1 - m[:, None]) + lite * m[:, None])(edge(.36, .62, (P[:, 2] - .25) * .9 + (P[:, 0] - .6) * .35)), 110000, .045, curl=.35, rad=.0016)
    a_ = math.radians(CAM[0]); e_ = math.radians(CAM[1]); viewer = V((-math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.3))
    for s in (1, -1): soul(S, X(143) * s, Z(116), s, viewer, base, dark)
    w = [front(a, b_, .012) for a, b_ in outline('111 138 113 145 119 145 120 139 121 145 127 145 129 138', 14)]; tube(w, .019, mat('#5a2c33', rough=.4, coat=.2), 8)

if __name__ == '__main__':
    import time; size, spp = int(sys.argv[1]), int(sys.argv[2]); out = sys.argv[3]
    for tag, az, el in [q for q in (('front', 0, 5), ('side', -34, 8)) if q[0] in (sys.argv[4:] or q)]:
        t = time.time(); CAM[:] = [az, el]; pebbybun(); shoot(f'{out}/{tag}.png', size, spp, az=az, el=el, look=1.32, dist=12.4, tint='#dff0e2'); print('DONE', tag, round(time.time() - t), flush=True)
