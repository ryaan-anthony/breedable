"""A small toy-photography studio in Blender: clay-like modelling, materials, eyes, fur, lights and camera.
Creatures face -Y, stand on z=0 and are about two units tall."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
pi = math.pi

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(4); np.random.seed(4)

def srgb(h):
    h = h.lstrip('#'); return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294.6 for i in (0, 2, 4)) + (1,)

class N:
    """Tiny helper for building shader graphs."""
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.n = s.t.nodes; s.l = s.t.links; s.n.clear()
    def add(s, kind, ins=None, **kw):
        x = s.n.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(x, k, v)
        for k, v in (ins or {}).items():
            i = x.inputs[k]
            if hasattr(v, 'node'): s.l.new(v, i)
            else: i.default_value = v
        return x
    def math(s, op, a, b=0., c=0., clamp=False): return s.add('Math', {0: a, 1: b, 2: c}, operation=op, use_clamp=clamp).outputs[0]
    def mix(s, f, a, b, blend='MIX'):
        x = s.n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = blend
        for i, v in ((0, f), (6, a), (7, b)):
            if hasattr(v, 'node'): s.l.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[2]
    def ramp(s, f, stops):
        x = s.add('ValToRGB', {'Fac': f}); e = x.color_ramp.elements
        while len(e) > 1: e.remove(e[0])
        e[0].position, e[0].color = stops[0]
        for p, c in stops[1:]: q = e.new(p); q.color = c
        return x.outputs[0]

def mat(color='#cccccc', rough=.5, sss=.0, sssr=(1, .4, .25), scale=.12, metal=0, coat=0, sheen=0, trans=0, ior=1.45, emit=None, power=0, bump=(), mottle=0, spots=(), masks=(), absorb=None, alpha=1):
    """spots: (centre, radii, colour, softness). masks: (attribute, colour, {roughness, metallic}). bump: (scale, strength)."""
    m = bpy.data.materials.new('m'); g = N(m); out = g.add('OutputMaterial'); b = g.add('BsdfPrincipled'); g.l.new(b.outputs[0], out.inputs[0])
    col = srgb(color); pos = g.add('NewGeometry').outputs['Position']; oc = g.add('TexCoord').outputs['Object']
    c = g.add('RGB'); c.outputs[0].default_value = col; c = c.outputs[0]
    if mottle:
        n = g.add('TexNoise', {'Vector': oc, 'Scale': 4., 'Detail': 6.}).outputs[0]
        c = g.mix(g.math('MULTIPLY', g.math('SUBTRACT', n, .35, clamp=True), mottle * 2.2, clamp=True), c, tuple(x * .55 for x in col[:3]) + (1,))
    wob = g.add('TexNoise', {'Vector': pos, 'Scale': 5.}).outputs[0]
    for q in spots:
        (cx, cy, cz), rad, h = q[:3]; soft = q[3] if len(q) > 3 else .12
        d = g.add('VectorMath', {0: pos, 1: (cx, cy, cz)}, operation='SUBTRACT').outputs[0]; d = g.add('VectorMath', {0: d, 1: rad}, operation='DIVIDE').outputs[0]; d = g.add('VectorMath', {0: d}, operation='LENGTH').outputs['Value']
        d = g.math('ADD', d, g.math('MULTIPLY', g.math('SUBTRACT', wob, .5), .12)); f = g.add('MapRange', {0: d, 1: 1 - soft, 2: 1 + soft, 3: 1., 4: 0.}).outputs[0]; c = g.mix(f, c, srgb(h))
    r = g.math('ADD', rough, 0.); me = g.math('ADD', metal, 0.)
    for a, h, kw in masks:
        f = g.add('Attribute', attribute_name=a).outputs['Fac']; c = g.mix(f, c, srgb(h))
        for k, tgt in (('rough', 'r'), ('metal', 'm')):
            if k in kw:
                cur = r if tgt == 'r' else me; v = g.math('ADD', g.math('MULTIPLY', cur, g.math('SUBTRACT', 1., f)), g.math('MULTIPLY', f, kw[k]))
                if tgt == 'r': r = v
                else: me = v
    g.l.new(c, b.inputs['Base Color']); g.l.new(r, b.inputs['Roughness']); g.l.new(me, b.inputs['Metallic'])
    b.inputs['IOR'].default_value = ior
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = sssr; b.inputs['Subsurface Scale'].default_value = scale
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06
    if sheen: b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Roughness'].default_value = .45; g.l.new(c, b.inputs['Sheen Tint'])
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = srgb(emit); b.inputs['Emission Strength'].default_value = power
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if absorb: v = g.add('VolumeAbsorption', {'Color': srgb(absorb[0]), 'Density': absorb[1]}); g.l.new(v.outputs[0], out.inputs[1])
    prev = None
    for sc, st in bump:
        n = g.add('TexNoise', {'Vector': oc, 'Scale': float(sc), 'Detail': 4.}).outputs[0]; k = g.add('Bump', {'Height': n, 'Strength': st, 'Distance': .02})
        if prev: g.l.new(prev, k.inputs['Normal'])
        prev = k.outputs[0]
    if prev: g.l.new(prev, b.inputs['Normal'])
    return m

def link(o, m=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    return o
def mesh(bm, m=None, smooth=True, name='o'):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    return link(bpy.data.objects.new(name, me), m)
def frame(z, x=None):
    """Rotation whose Z is z and whose X leans toward x."""
    z = V(z).normalized(); x = V(x) if x is not None else (V((1, 0, 0)) if abs(z.x) < .9 else V((0, 1, 0))); y = z.cross(x)
    if y.length < 1e-5: y = z.orthogonal()
    y.normalize(); x = y.cross(z); return Matrix((x, y, z)).transposed().to_4x4()

def clay(parts, m, vox=.028, smooth=10, name='body'):
    """Fuse balls and tapers into one soft skin. ('e',c,radii,rot?) or ('c',a,b,ra,rb). A trailing 'm' mirrors it."""
    bm = bmesh.new()
    def ball(c, r, rot=None): bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=Matrix.Translation(c) @ (rot.to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1)))
    from mathutils import Euler
    for p in parts:
        for s in ((1, -1) if p[-1] == 'm' else (1,)):
            fx = lambda c: (c[0] * s, c[1], c[2])
            if p[0] == 'e':
                rot = Euler(p[3]).to_matrix() if len(p) > 3 and p[3] != 'm' else None
                if rot and s < 0: e = p[3]; rot = Euler((e[0], -e[1], -e[2])).to_matrix()
                ball(fx(p[1]), p[2], rot)
            else:
                a, b = V(fx(p[1])), V(fx(p[2])); n = max(3, int((a - b).length / (min(p[3], p[4]) * .35 + .01)))
                for i in range(n + 1): t = i / n; r = p[3] + (p[4] - p[3]) * t; ball(a.lerp(b, t), (r, r, r))
    o = mesh(bm, m, name=name); bpy.context.view_layer.objects.active = o
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True
    if smooth: q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = smooth
    return bake(o)
def bake(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = me; me.shade_smooth(); return o
def ball(c, r, m, sub=5, rot=None):
    r = (r, r, r) if not hasattr(r, '__len__') else r; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1, matrix=Matrix.Translation(c) @ (rot.to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1))); return mesh(bm, m)
def tube(pts, rad, m, res=8, cyc=False, tight=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res; cu.use_fill_caps = True; rad = rad if hasattr(rad, '__len__') else [rad] * len(pts)
    s = cu.splines.new('POLY' if tight else 'NURBS'); s.points.add(len(pts) - 1)
    for p, c, r in zip(s.points, pts, rad): p.co = (*c, 1); p.radius = r
    if not tight: s.order_u = min(4, len(pts)); s.use_endpoint_u = True; s.resolution_u = 8
    s.use_cyclic_u = cyc; s.use_smooth = True; return link(bpy.data.objects.new('t', cu), m)
def carve(o, f, attrs=('m1',)):
    """Move every vertex along its normal. f(P, N) returns (offset, mask1, mask2...) as arrays."""
    me = o.data; n = len(me.vertices); P = np.empty(n * 3); Q = np.empty(n * 3); me.vertices.foreach_get('co', P); me.vertices.foreach_get('normal', Q); P = P.reshape(-1, 3); Q = Q.reshape(-1, 3)
    r = f(P, Q); me.vertices.foreach_set('co', (P + Q * np.asarray(r[0])[:, None]).ravel())
    for a, v in zip(attrs, r[1:]): me.attributes.new(a, 'FLOAT', 'POINT').data.foreach_set('value', np.clip(v, 0, 1).astype(np.float32))
    me.update(); return o
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(P, s, seed=0):
    from mathutils import noise as mn; return np.array([mn.fractal(V(p) * s + V((seed * 7.1, 3, 1)), 1., 2., 3) for p in P])
class Skin:
    def __init__(s, *os):
        bm = bmesh.new()
        for o in os: bm.from_mesh(o.data)
        s.t = BVHTree.FromBMesh(bm); bm.free()
    def at(s, p): c, n, *_ = s.t.find_nearest(V(p)); return c, n
    def ray(s, a, d): c, n, *_ = s.t.ray_cast(V(a), V(d).normalized()); return c, n
def copies(src, mats):
    """Instance one object many times."""
    for M in mats: o = bpy.data.objects.new('i', src.data); bpy.context.scene.collection.objects.link(o); o.matrix_world = M
    bpy.data.objects.remove(src)

def eye_mat(iris, pupil=.5, white='#fbf7f0', size=.9, slit=1., glow=0):
    m = bpy.data.materials.new('eye'); g = N(m); out = g.add('OutputMaterial'); b = g.add('BsdfPrincipled', {'Roughness': .04, 'Coat Weight': 1., 'Coat Roughness': .01}); g.l.new(b.outputs[0], out.inputs[0])
    s = g.add('SeparateXYZ', {0: g.add('TexCoord').outputs['Object']}); x, y, z = s.outputs; r = g.math('SQRT', g.math('ADD', g.math('POWER', g.math('MULTIPLY', x, 1.), 2.), g.math('POWER', y, 2.))); rp = g.math('SQRT', g.math('ADD', g.math('POWER', g.math('MULTIPLY', x, slit), 2.), g.math('POWER', y, 2.)))
    fib = g.add('TexNoise', {'Vector': g.add('CombineXYZ', {0: g.math('MULTIPLY', g.math('ARCTAN2', y, x), 6.), 1: g.math('MULTIPLY', r, 2.)}).outputs[0], 'Scale': 3.}).outputs[0]
    ic = srgb(iris); lite = tuple(min(1, v * 2.6 + .05) for v in ic[:3]) + (1,); dark = tuple(v * .18 for v in ic[:3]) + (1,)
    c = g.mix(g.math('MULTIPLY', fib, .7), ic, lite); c = g.mix(g.math('MULTIPLY', g.math('SUBTRACT', .15, y), 1.3, clamp=True), c, lite); c = g.mix(g.math('GREATER_THAN', y, .25), c, dark) if False else c
    rim = g.add('MapRange', {0: r, 1: size - .2, 2: size, 3: 0., 4: 1.}).outputs[0]; c = g.mix(rim, c, dark)
    c = g.mix(g.add('MapRange', {0: rp, 1: pupil - .03, 2: pupil + .03, 3: 1., 4: 0.}).outputs[0], c, (.003, .003, .006, 1)); front = g.math('GREATER_THAN', z, 0.); c = g.mix(g.math('MULTIPLY', g.add('MapRange', {0: r, 1: size - .02, 2: size + .02, 3: 1., 4: 0.}).outputs[0], front), srgb(white), c)
    g.l.new(c, b.inputs['Base Color'])
    if glow: g.l.new(c, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    return m
def eyes(c, r, look, m, lid=None, cut=.35, tilt=0., low=None, both=True, spark=True):
    """Glossy eyes, mirrored. cut: how far down the lid comes (1 open, 0 half). tilt: sleepy (+) or stern (-)."""
    hi = mat('#ffffff', emit='#ffffff', power=1.6)
    for s in ((1, -1) if both else (1,)):
        p = V((c[0] * s, c[1], c[2])); d = V((look[0] * s, look[1], look[2])).normalized(); R = frame(d, V((0, 0, 1)).cross(d)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1); o = mesh(bm, m); o.matrix_world = Matrix.Translation(p) @ R @ Matrix.Diagonal((r, r, r, 1))
        if spark:
            for a, b, q in ((-.3, .38, .17), (.3, -.32, .075)): z = math.sqrt(1 - a * a - b * b); h = ball((0, 0, 0), 1, hi, 3); h.matrix_world = Matrix.Translation(p) @ R @ Matrix.Translation(V((a, b, z)) * r * .985) @ frame((a, b, z)) @ Matrix.Diagonal((r * q, r * q, r * .05, 1))
        for lm, up, k in ((lid, 1, cut), (low, -1, .55)):
            if not lm: continue
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1.09); n = V((tilt * s, up, .0)).normalized(); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=n * k, plane_no=n, clear_inner=True); o = mesh(bm, lm); o.matrix_world = Matrix.Translation(p) @ R @ Matrix.Diagonal((r, r, r, 1)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .09; q.offset = -.2; q = o.modifiers.new('b', 'BEVEL'); q.width = .03; q.segments = 3; q.limit_method = 'ANGLE'
def fur(o, count, length, m, comb=(0, .5, -.8), rad=.0035, keep=None, curl=.25, lie=.65):
    """Short plush. comb is the direction the coat lies."""
    me = o.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); Q = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', Q); Q = Q.reshape(-1, 3)
    A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; ar = np.linalg.norm(np.cross(B - A, C - A), axis=1); i = np.random.choice(len(T), count, p=ar / ar.sum()); u, v = np.random.rand(2, count); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; w = 1 - u - v
    p = A[i] * w[:, None] + B[i] * u[:, None] + C[i] * v[:, None]; n = Q[T[i, 0]] * w[:, None] + Q[T[i, 1]] * u[:, None] + Q[T[i, 2]] * v[:, None]; n /= np.linalg.norm(n, axis=1)[:, None]; L = length(p) if callable(length) else np.full(count, length)
    if keep is not None: k = keep(p) > np.random.rand(count); p, n, L = p[k], n[k], L[k]
    c = np.array(comb, float); c /= np.linalg.norm(c); t = c - n * (n @ c)[:, None]; L = L * np.random.uniform(.6, 1.1, len(p)); j = np.random.normal(0, curl, (len(p), 3)); K = 5; X = np.zeros((len(p), K, 3))
    for k in range(K): s = k / (K - 1); X[:, k] = p + (n * (s * (1 - lie * .5 * s))[..., None] if False else n * (s * (1 - lie * .45 * s))) * L[:, None] + t * (lie * s * s) * L[:, None] + j * (s * s * .5) * L[:, None]
    h = bpy.data.hair_curves.new('fur'); h.add_curves([K] * len(p)); h.points.foreach_set('position', X.reshape(-1).astype(np.float32)); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(np.linspace(rad, rad * .25, K), len(p)).astype(np.float32)); return link(bpy.data.objects.new('fur', h), m)

def shoot(path, size=640, samples=96, az=38, el=9, dist=9.5, look=.86, lens=135, tint='#faf5ee', sky=False):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 10; c.transparent_max_bounces = 40; c.transmission_bounces = 10; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 4
    sc.render.resolution_x = sc.render.resolution_y = size; sc.render.filepath = path; sc.render.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .0
    # Seamless paper sweep
    bm = bmesh.new(); prof = [(-14, 0), (3.2, 0)] + [(3.2 + 3 * math.sin(t * pi / 16), 3 - 3 * math.cos(t * pi / 16)) for t in range(1, 9)] + [(6.2, 14)]; rows = [[bm.verts.new((x, y, z)) for x in (-24, 24)] for y, z in prof]
    for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    sw = mesh(bm, mat(tint, rough=.9)); sw.rotation_euler = (0, 0, -math.radians(az))
    a, e = math.radians(az), math.radians(el); T = V((0, 0, look)); C = T + dist * V((-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); cam = bpy.data.cameras.new('c'); cam.lens = lens; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = C; co.rotation_euler = (T - C).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co
    right = V((math.cos(a), -math.sin(a), 0)); back = V((math.sin(a), math.cos(a), 0))
    def lamp(p, power, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.size = size; l.shape = 'DISK'; l.color = srgb(col)[:3]; q = bpy.data.objects.new('l', l); sc.collection.objects.link(q); q.location = p; q.rotation_euler = (V((0, 0, .7)) - V(p)).to_track_quat('-Z', 'Y').to_euler()
    lamp(-right * 4.2 - back * 4.4 + V((0, 0, 6)), 520, 3.6, '#fff7ec'); lamp(right * 5.5 - back * 2.5 + V((0, 0, 3)), 130, 4, '#fff0e6'); lamp(right * 3 + back * 4.2 + V((0, 0, 4.6)), 260, 2, '#fff6ea')
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = srgb('#fbf7f2'); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    if sky: w.node_tree.nodes['Background'].inputs[0].default_value = srgb('#cfe6ff'); w.node_tree.nodes['Background'].inputs[1].default_value = .7; lamp(right * 1.5 + back * 5 + V((0, 0, 3.2)), 330, 2.4, '#bfe4ff')
    bpy.ops.render.render(write_still=True)
