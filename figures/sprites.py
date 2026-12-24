"""Photographs the approved creatures in layers, so the game can color and combine them from genes.
Every gene-colored surface is coded: red = main color, green = pale, blue = second color. The game swaps in real colors.
Run: python3 sprites.py OUT [species ...]"""
import sys, os, textwrap, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lineup as LU, skins, plump
from lineup import *
from lineup import _m
import OpenEXR
CELL, SPP = 400, 20
CREST = ['Tuft', 'Nubs', 'Feelers', 'Curls', 'Antlers', 'Spire', 'Plumes']; TAIL = ['Stub', 'Puff', 'Fan', 'Ribbon', 'Lantern']; PATTERN = ['Spots', 'Stripes', 'Patches', 'Swirls', 'Rings', 'Stars']
#            rig source, skin, its own mood, size
CAST = dict(Pebbybun=('Pebbybun', 'frog', 'sly', 1), Pebbypip=('Pebbypip', 'glass', 'curious', 1.04), Pebbypup=('Pebbycub', 'croc', 'grumpy', 1), Pebbytuft=('Pebbycub', 'wool', 'shy', .97),
    Cloudymoth=('Cloudymoth', 'moth', 'smitten', .95), Cloudypuff=('Cloudypuff', 'angora', 'giddy', .82), Cloudydrift=('Cloudypuff', 'jelly', 'smitten', .92), Cloudypip=('Cloudykit', 'slug', 'startled', .93),
    Fernythicket=('Fernykit', 'coat', 'giddy', 1), Fernykit=('Fernykit', 'armadillo', 'sly', 1), Fernypip=('Fernykit', 'beads', 'curious', 1), Fernybud=('Fernypaw', 'pangolin', 'proud', .98))
MOOD['still'] = dict(up=.8, low=-.78, tilt=.06, w=.1, lift=.04, wave=.03, earL=(4, 0), earR=(8, 0)); MOOD['closed'] = dict(up=-.42, low=-.5, tilt=.02, w=.09, lift=.035)
LU.COL['Code'] = ('#ff0000', '#dd0000', '#00ff00', '#00ff00'); LU.COL['Code2'] = ('#0000ff', '#0000dd', '#00ff00', '#00ff00'); LU.EYE['code'] = ('#1c1c1c', '#8c8c8c', '#f2f2f2')
_l = skins.lin; skins.lin = lambda h: _l('#00ff00')                    # fixed trims (plate tips, finger tips) take the pale color

src = open(LU.__file__).read(); src = src[src.index('def character('):src.index('C18 = [')]
src = src.replace("tum = lin(q[0] if len(cs) > 1 else p[3])", "tum = lin('#00ff00')").replace("* .42 * front", "* 0. * front")
a, b, c, d = (src.index(k) for k in ("    t0 = Rg['top']", "    if crest == 'Tuft'", "    tx, ty = Rg['tail']", "    a_, e_ = math.radians(az)")); t1 = src.index("    if tail == 'Puff'")
body, pre, crest, tpre, tail_, face = src[src.index('\n') + 1:a], src[a:b], src[b:c], src[c:t1], src[t1:d], src[d:]
face = face[:face.index("; bpy.context.view_layer.update(); [setattr(o, 'matrix_world', ps")]
extra_crest = """
    if crest == 'Spire':
        n = 30
        for i in range(n): u = i / n; A_ = V((0, cy - .1 - .06 * u, Z(t0 + 4) + .62 * u)); q_ = clay([('e', (A_.x, A_.y, A_.z), (.105 * (1 - u) + .016, .105 * (1 - u) + .016, .03))], mat('#ffe9b8' if i % 5 < 3 else '#e2b46c', rough=.3, sss=.3, coat=.4), .009, 2)
    for s in (1, -1):
        if crest == 'Feelers': L = spline([V((x * s, cy - .02, Z(t0) + z)) for x, z in ((.1, -.08), (.16, .2), (.34, .4), (.5, .38))], 16); o = clay([('c', tuple(a), tuple(b), .032, .032) for a, b in zip(L, L[1:])], None, .009, 2); H.put(o, flat(dark), 14000, None, (0, 0, 1), .5, True); o = clay([('e', tuple(L[-1]), (.095, .095, .095))], None, .01, 2); H.put(o, flat(lite), 24000, None, (0, 0, 1), .5, True)
    if crest == 'Plumes':
        for i in range(5): t = (i - 2) * .36; h_ = .62 - .05 * abs(i - 2); o = clay([('c', (.05 * (i - 2), cy + .03, Z(t0 + 6)), (h_ * .72 * math.sin(t), cy + .05, Z(t0) + h_ * .72 * math.cos(t)), .035, .07), ('e', (h_ * math.sin(t), cy + .05, Z(t0) + h_ * math.cos(t)), (.105, .06, .13))], None, .011, 4); H.put(o, (lambda P: (lambda m: foot * (1 - m[:, None]) + lite * m[:, None])(edge(.36, .56, np.hypot(P[:, 0], P[:, 2] - Z(t0))))), 24000, None, (0, 0, 1), .5, True)
"""
extra_tail = """
    if tail == 'Fan':
        r0 = T3(4, 4, .42)
        for i in range(5): t = .25 + i * .33; L_ = .72 - .05 * abs(i - 2); e_ = r0 + V((L_ * math.sin(t), .06, L_ * math.cos(t))); o = clay([('c', tuple(r0), tuple(r0.lerp(e_, .8)), .05, .1), ('e', tuple(e_), (.125, .07, .135))], None, .012, 4); H.put(o, (lambda P: (lambda m: lin(q[1]) * (1 - m[:, None]) + lite * m[:, None])(edge(.5, .66, np.linalg.norm(P - np.array(r0), axis=1)))), 26000, None, (.5, 0, 1), .5, True)
"""
tab = lambda s, n=4: textwrap.indent(s.strip('\n') + '\n', ' ' * n)
code = "def build(sp, skin_, own, size, az=-12, el=5):\n    n, col, pat, ink, mood, crest, tail, eyec = 0, 'Code+Code2', 'Plain', 'Cream', 'still', 'None', 'None', 'code'\n    global T\n" + body + "    tag('body')\n" + pre + "    for crest in CREST:\n" + tab(crest + extra_crest) + "        tag('crest-' + crest)\n" + tpre + "    for tail in TAIL:\n" + tab(tail_ + extra_tail) + "        tag('tail-' + tail)\n    for mood in ('still', 'happy', own, 'closed'):\n        E = dict(MOOD[mood]); E['mz'] = Z(Rg['my'] + (2.5 if E.get('round') else 0)); E.pop('gaze', None) if mood == 'still' else 0\n" + tab(face) + "        tag('face-' + ('own' if mood == own else mood))\n    return ps, ins, mk, Rg, img\n"
SEEN, TAGS = set(), {}
def tag(k):
    new = [o for o in bpy.context.scene.objects if o not in SEEN]; TAGS[k] = new; SEEN.update(new)
ns = {**globals(), **{k: v for k, v in LU.__dict__.items() if not k.startswith('__')}, 'CREST': CREST, 'TAIL': TAIL, 'tag': tag}
exec(compile(code, 'build', 'exec'), ns)

def coded():
    """Light everything as if it were pale grey, and write the color code beside it."""
    for m in bpy.data.materials:
        if not m.node_tree: continue
        t = m.node_tree
        for a in [n for n in t.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == 'col']:
            outs = [l.to_socket for l in a.outputs['Color'].links]; dot = t.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = (.8, .8, .8); t.links.new(a.outputs['Color'], dot.inputs[0]); mn = t.nodes.new('ShaderNodeMath'); mn.operation = 'MINIMUM'; mn.inputs[1].default_value = .82; t.links.new(dot.outputs['Value'], mn.inputs[0])
            for s in outs: t.links.new(mn.outputs[0], s)
            v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'code'; t.links.new(a.outputs['Color'], v.inputs['Color']); g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'pos'; t.links.new(g.outputs['Position'], v.inputs['Color'])
        if m.name.startswith('iris'): v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'iris'; v.inputs['Color'].default_value = (1, 1, 1, 1)

def studio(az=-12, el=5, look=1.36, dist=13.7, lens=135):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = False; c.max_bounces = 8; c.transparent_max_bounces = 24; c.transmission_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    sc.render.resolution_x = sc.render.resolution_y = CELL; sc.render.film_transparent = True; f = sc.render.image_settings
    if hasattr(f, 'media_type'): f.media_type = 'MULTI_LAYER_IMAGE'
    f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_depth = '16'; vl = bpy.context.view_layer
    for n in ('code', 'pos', 'iris'):
        if n not in [a.name for a in vl.aovs]: a = vl.aovs.add(); a.name = n; a.type = 'COLOR'
    a, e = math.radians(az), math.radians(el); T = V((0, 0, look)); C = T + dist * V((-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); cam = bpy.data.cameras.new('c'); cam.lens = lens; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = C; co.rotation_euler = (T - C).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co; right = V((math.cos(a), -math.sin(a), 0)); back = V((math.sin(a), math.cos(a), 0))
    def lamp(p, power, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.size = size; l.shape = 'DISK'; l.color = srgb(col)[:3]; q = bpy.data.objects.new('l', l); sc.collection.objects.link(q); q.location = p; q.rotation_euler = (V((0, 0, .7)) - V(p)).to_track_quat('-Z', 'Y').to_euler()
    lamp(-right * 4.2 - back * 4.4 + V((0, 0, 6)), 520, 3.6, '#fff7ec'); lamp(right * 5.5 - back * 2.5 + V((0, 0, 3)), 130, 4, '#fff0e6'); lamp(right * 3 + back * 4.2 + V((0, 0, 4.6)), 260, 2, '#fff6ea')
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = srgb('#fbf7f2'); w.node_tree.nodes['Background'].inputs[1].default_value = .62

def snap(path, show, hold=()):
    for k, L in TAGS.items():
        for o in L:
            try: o.hide_render = k not in show and k not in hold; o.is_holdout = k in hold
            except ReferenceError: pass
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
    X = OpenEXR.File(path, separate_channels=True); ch = {f'{p.name()}.{k}' if '.' not in k else k: v for p in X.parts for k, v in p.channels.items()}; g = lambda n: next(np.asarray(v.pixels, float) for k, v in ch.items() if k.lower().endswith(n)); tri = lambda n: np.stack([g(f'{n}.{x}') for x in 'rgb'], -1)
    return tri('combined'), g('combined.a'), tri('code'), tri('pos'), tri('iris')[..., 0]

enc = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-9, None) ** (1 / 2.4) - .055)
def pair(q):
    """Two pictures: the light (with alpha) and the color code (alpha 0 = already its own color)."""
    C, A, K, _, I_ = q; a = np.clip(A, 1e-4, 1)[..., None]; L = np.clip(enc(np.clip(C / a * .8, 0, 1)), 0, 1); s = K.sum(-1, keepdims=True); w = K / np.clip(s, 1e-4, None); g = np.clip(s / a * 1.6, 0, 1); w = w * g; w[I_ / a[..., 0] > .5] = 1.                         # white code = iris
    m = np.clip(s / a * 1.6, 0, 1) * (I_ / a[..., 0] <= .5)[..., None]; L = L + (L.mean(-1, keepdims=True) - L) * .8 * m       # skins stay neutral so any color sits cleanly
    return np.dstack([L, np.clip(A, 0, 1)]), np.dstack([w, np.ones_like(A)])

def shoot_species(name, out):
    from PIL import Image
    src_, sk, own, size = CAST[name]; reset(); _m.clear(); ns['_m'].clear(); SEEN.clear(); TAGS.clear(); SEEN.update(bpy.context.scene.objects); t = time.time(); ps, ins, mk, Rg, _ = ns['build'](src_, sk, own, size)
    bpy.context.view_layer.update(); [setattr(o, 'matrix_world', ps @ o.matrix_world) for o in list(bpy.context.scene.objects)]; coded(); studio(); print(name, 'built', round(time.time() - t), flush=True); tmp = f'{out}/{name}.exr'
    cells = []; B = snap(tmp, {'body', 'face-still'}); cells.append(pair(B)); [cells.append(pair(snap(tmp, {'body', 'face-' + k}))) for k in ('happy', 'own', 'closed')]
    [cells.append(pair(snap(tmp, {'crest-' + k}, {'body', 'face-still'}))) for k in CREST]; [cells.append(pair(snap(tmp, {'tail-' + k}))) for k in TAIL]
    P = B[3] / np.clip(B[1], 1e-3, None)[..., None]; D = np.array([ps[i][i] for i in range(3)]); P = P / D; F = P.reshape(-1, 3); keep = ((ins(F) > 1.35) & (mk(F) > 1.6)).reshape(CELL, CELL); masks = []
    for k in PATTERN:
        im = np.asarray(Image.open(f'{HERE}/patterns/{Rg_name(src_)}-{k}.png').convert('L'), float) / 255; u = np.clip((P[..., 0] * plump.U + 120) * 4, 0, 959).astype(int); v = np.clip((Rg['g'] - P[..., 2] * plump.U) * 4, 0, 959).astype(int); masks.append(im[v, u] * keep * (B[1] > .3))
    one = np.ones((CELL, CELL)); cells += [(np.dstack([one * 0, one * 0, one * 0, one]), np.dstack(masks[i:i + 3] + [one])) for i in (0, 3)]
    for i, tag_ in enumerate(('light', 'code')):
        sheet = np.zeros((4 * CELL, 5 * CELL, 4))
        for j, q in enumerate(cells): y, x = divmod(j, 5); sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = q[i]
        im = Image.fromarray((sheet * 255 + .5).astype(np.uint8)); im = im if i == 0 else im.convert('RGB'); im.save(f'{out}/{name}-{tag_}.webp', quality=86 if i == 0 else 82, method=5, **({'alpha_quality': 90} if i == 0 else {}))
    os.remove(tmp); print('DONE', name, round(time.time() - t), flush=True)
Rg_name = lambda s: SP[s][0]
if __name__ == '__main__':
    import traceback; out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or CAST:
        if os.path.exists(f'{out}/{n}-code.webp'): continue
        try: shoot_species(n, out)
        except Exception: print('FAIL', n); traceback.print_exc()
