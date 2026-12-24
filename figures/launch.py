"""Photographs the launch cast in layers, so the game can color and combine them from genes.
Color code: red = main, blue = second, green = pale, white = accent. The game swaps in real colors.
Each species gives three sheets: light (with alpha), code (main, pale, second) and extra (accent, iris).
Run: python3 launch.py OUT [species ...]    Add --quick for a fast look."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import whims as H
from wild import *
from wild import _m
import wild, random, OpenEXR
CELL, SPP = 400, 20
CREST = dict(Tuft='tuft', Nubs='nubs', Feelers='bobbles', Curls='curl', Antlers='horns', Spire='unihorn', Plumes='fan')
TAIL = dict(Stub='stub', Puff='ball', Fan='fan', Ribbon='curl', Lantern='lantern'); PATTERN = ['Spots', 'Stripes', 'Patches', 'Swirls', 'Rings', 'Stars']
CAST = dict(Glimpy='shy', Quizzle='sly', Lookalo='dreamy', Fivesy='startled', Flibbit='sly', Earlo='grumpy', Zuzzle='wink', Flopsom='grumpy', Snozzle='startled', Mooshi='shy', Mimbo='wink', Dorbit='dreamy')
EYES['code'] = ('#161616', '#626262', '#8e8e8e'); AZ, EL = -12, 5
HEX = dict(a='#ff0000', b='#0000ff', c='#00ff00', d='#ffffff', w='#00ff00')
LIDS = dict(happy=dict(up=.92, low=-.36, tilt=0.), closed=dict(up=-.42, low=-.5, tilt=.02), shy=dict(up=.5, low=-.6, tilt=-.1, gaze=(.25, -.45)), sly=dict(up=.28, low=-.55, tilt=.12, gaze=(-.4, 0)), dreamy=dict(up=.12, low=-.8, tilt=-.12), startled=dict(up=1., low=-1., k=.36), grumpy=dict(up=.36, low=-.5, tilt=.42), wink=dict(upL=-.42, upR=.9, low=-.5))

class C(W):
    """A creature in code colors, built one layer at a time."""
    def __init__(w): super().__init__(*[HEX[k] for k in 'abcd']); w.hex.update(HEX); w.pal = {k: A(*lin(h)) for k, h in w.hex.items()}; w.edge = 0.
    def _m(w, col, **k):
        h = w.hex.get(col, col); h = HEX['c'] if h == '#fff0cf' else h
        if h not in HEX.values(): return super()._m(col, **k)
        m = mat('#e7e7e7', **{**dict(rough=.4, sss=.2, coat=.25), **k}).copy(); t = m.node_tree; v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'code'; v.inputs['Color'].default_value = (*lin(h), 1); g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'pos'; t.links.new(g.outputs['Position'], v.inputs['Color']); return m
    def solid(w):
        """Fuse and dress the soft parts, then add the hard ones."""
        w.memo, w.epos = {}, getattr(w, 'epos', [])
        if w.parts:
            w.body = o = fuse([s for _, s in w.parts], w.vox, w.sm); w.kd = cKDTree(np.concatenate([s[0] for _, s in w.parts])); w.sc = np.concatenate([np.tile(w.pal[c], (len(s[0]), 1)) for c, s in w.parts]); w.sl = np.concatenate([np.full(len(s[0]), c) for c, s in w.parts]); w.S = Skin(o); w.over = dict(fur=.03, fluff=.05, shag=.03, scales=.02, wool=.05, down=.03).get(w.kind[0], 0.); E = w.sockets()
            P = verts(o)
            for e, s, p, n in E: f = (n * e['turn'] + V((0, -1, 0)) * (1 - e['turn'])).normalized(); d = P - A(*p); al = d @ A(*f); ra = np.linalg.norm(d - al[:, None] * A(*f), axis=1); rr = e['R'] * math.sqrt(1 - e['emb'] ** 2) * .9; P = P - A(*f) * (1.1 * e['R'] * step(1.08, .88, ra / rr) * (np.abs(al) < e['R'] * 1.3))[:, None]
            o.data.vertices.foreach_set('co', P.ravel()); o.data.update(); w.dress(o)
        [f() for f in w.late]
    def sockets(w, eyes=None):
        E = []
        for e in w.eyes if eyes is None else eyes:
            for s in ((1, -1) if e['m'] else (1,)):
                p, n = w.S.ray((e['x'] * s, -6, e['z']), (0, 1, 0)) if e['at'] is None else w.S.at(mir(e['at']) if s < 0 else e['at']); E.append((e, s, p, n))
                if eyes is None: w.epos.append((A(*p), e['R']))
        return E

    def look(w, e, s, p, n, view):
        had = set(bpy.context.scene.objects); w._eye(e, s, p, n, view); up = e['upR' if s > 0 else 'upL']; up = e['up'] if up is None else up
        if up >= 0: return
        for o in set(bpy.context.scene.objects) - had:        # a shut eye is lids and one soft line
            if not (getattr(o.data, 'attributes', None) and o.data.attributes.get('col')): bpy.data.objects.remove(o)
        R = e['R']; f = (n * e['turn'] + V((0, -1, 0)) * (1 - e['turn'])).normalized(); F = Matrix.Translation(p - f * R * e['emb']) @ frame(f, V((0, 0, 1)).cross(f)); L = []
        for t in np.linspace(-1, 1, 26): x, y = t * .74 * R, -R * (.44 - .2 * t * t); L.append(F @ V((x, y, math.sqrt((1.13 * R) ** 2 - x * x - y * y))))
        tube(L, [R * .06 * (1 - .75 * abs(t) ** 3) for t in np.linspace(-1, 1, 26)], mat('#23100e', rough=.3, coat=.4), 6)

SEEN, TAGS = set(), {}
def tag(k): new = [o for o in bpy.context.scene.objects if o not in SEEN]; TAGS[k] = new; SEEN.update(new)

def mouths(w, k, mood, fz, hw, low):
    """The same mouth in another mood. Returns the pieces to add later."""
    keep, w.late = w.late, []; m = fz - .27; joy = mood == 'happy'
    if k in ('stub', 'duck', 'cone'): w.beak(k, m + .06, dict(stub=.95, duck=.5, cone=.62)[k], 'd', low=low, gape=.42 if joy else .3 if mood == 'startled' else 0.)
    elif k == 'snoot': w.nose(m + .12, .06, '#5a2c44', 1.3); w.mouth(m - .04, *((.11, .05, 0, .07) if joy else (.07, -.03 if mood == 'grumpy' else .03)))
    elif joy: w.mouth(m, .19, .08, 0, .09, **(dict(teeth=('buck', (-.035, .035)), th=.075) if k == 'buck' else {}))
    elif mood == 'startled': w.mouth(m - .02, .06, 0, 0, .06, 1)
    elif mood == 'closed' and k == 'tongue': w.mouth(m, .13, .05)
    else: H.mouthy(w, k, fz, hw, random.Random(0))
    L, w.late = w.late, keep; return L

def piece(kind, fn): w = C(); w.kind = kind; w.sm = 8; fn(w); w.solid()

def sculpt(name):
    own = CAST[name]; i = H.ORDER.index(name); q = H.recipe(i); r = random.Random(q['seed'] * 97 + 5); w = C(); parts, (fz, hw, tz, sx, sz, yb) = H.BODY[q['body']]; w.tz = tz; fam = H.FAM[i // 10]
    for t in parts: w.p('a', t[1], t[2]) if t[0] == 'p' else w.e(*t)
    w.fy = {'ball': .74, 'egg': .6, 'pear': .47, 'loaf': .63, 'square': .64, 'lobes': .58, 'nut': .57, 'dome': .77}[q['body']]; r.choice([0, 1, 2]); H.arms(w, q['arms'], sx, sz, r); H.feet(w, q['feet'], sx, r)
    if q['top'] == 'earhands':                     # these ears are the family, not a gene
        s = 'b' if r.random() < .5 else 'a'; r.random(); w.p(s, [(.3, 0, tz - .2), (.72, -.02, tz + .12), (1.02, -.1, tz - .3), (1.06, -.2, sz + .1)], [.11, .12, .1, .09], None, 1); [w.e('d', (1.08 + dx, -.26, sz + dz), .1 if dz else .15, m=1) for dx, dz in ((0, 0), (-.13, -.1), (0, -.15), (.13, -.1))]
    elif q['top'] in ('paddles', 'flops', 'spiky', 'tall', 'dishes', 'buttons'):   # so are other ears
        H.top(w, q['top'], tz, hw, r)
    else: r.random()                               # keeps each face as it was picked
    mk = q['mark']; cz = (fz + .3) / 2 - .05       # belly, mask and fades belong to the species; markings come from genes
    if mk == 'belly': w.patch('c', (0, -w.fy, min(cz, fz - .52)), (sx * .62, .6, .36), .1, 0, 0)
    if mk == 'dip': w.fade('b', (0, 0, -1), -.95, -.35)
    if mk == 'socks': w.fade('d', (0, 0, 1), tz - .5, tz - .1)
    if mk == 'mask': w.patch('c', (0, -w.fy, fz - .06), (hw * 1.75, .55, .36), .08, 0, 0)
    H.eyes(w, q['eyes'], fz, hw, 'code', q['pupil'], r); w.sm = 45 if q['body'] == 'square' else 14; k = q['mouth']; mz = fz if q['eyes'] not in ('stalks', 'bump') else fz + .12
    if k == 'snoot': w.e('c', (0, -w.fy * .96, mz - .22), (.2, .16, .15))
    low = 'b' if r.random() < .5 else None; M = {m: mouths(w, k, m, mz, hw, low) for m in ('still', 'happy', own, 'closed')}
    w.kind = (q['skin'][0], q['skin'][1]); w.solid(); tag('body'); a, e_ = math.radians(AZ), math.radians(EL); view = V((-math.sin(a) * math.cos(e_), -math.cos(a) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.2))
    for m, L in M.items():
        ey = [dict(e) if m == 'still' else {**e, 'upL': None, 'upR': None, **{a_: b_ for a_, b_ in LIDS[m].items() if a_ != 'k' or e['iris'] < .92}} for e in w.eyes]
        if m == 'wink' and not w.eyes[0]['m']: ey[1].update(up=-.42, upL=None, upR=None); ey[0].update(up=.9, upL=None, upR=None)
        if m != 'closed': [e.update(up=min(e['up'], .98) if e['iris'] < .92 else e['up']) for e in ey]
        [w.look(*x, view) for x in w.sockets(ey)]; [f() for f in L]; tag('face-' + ('own' if m == own else m))
    ct = tz - (.1 if q['body'] == 'lobes' else .04)
    for n, t in CREST.items(): piece(w.kind, lambda p: H.top(p, t, ct, hw, random.Random(3))); tag('crest-' + n)
    dx = sx - .62
    def tails(p, t):
        if t == 'stub': p.e('a', (sx * .95, yb * .55, .5), (.24, .2, .2))
        elif t == 'lantern': p.p('b', [(.1, yb - .1, .45), (.7, yb + .15, .4), (1.05, yb + .1, .8), (.98, yb + .05, 1.25)], .085, .06); p.late.append(lambda: ball((.96 , yb + .04, 1.42), .2, mat('#ffc83a', rough=.2, sss=.8, coat=1, emit='#ffb52e', power=.75), 5))
        else: H.tail(p, t, yb, random.Random(3))
        if t != 'stub': p.parts = [(c, (X + (dx, 0, 0), F)) for c, (X, F) in p.parts]
    for n, t in TAIL.items():
        had = set(bpy.context.scene.objects); piece(w.kind, lambda p: tails(p, t))
        if n in ('Fan', 'Lantern'):
            bpy.context.view_layer.update()
            for o in set(bpy.context.scene.objects) - had:
                if n == 'Fan' or o.matrix_world.translation.z > 1: o.matrix_world = Matrix.Translation((dx, 0, 0)) @ o.matrix_world
        tag('tail-' + n)
    return w

def coded():
    """Light everything as if it were pale grey, and write the color code beside it."""
    for m in list(bpy.data.materials):
        if not m.node_tree: continue
        t = m.node_tree
        for a in [n for n in t.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == 'col']:
            outs = [l.to_socket for l in a.outputs['Color'].links]; N_ = lambda op, x, y: (lambda n: ([t.links.new(v, n.inputs[j]) if hasattr(v, 'links') else setattr(n.inputs[j], 'default_value', v) for j, v in enumerate((x, y))], setattr(n, 'operation', op), n.outputs[0])[2])(t.nodes.new('ShaderNodeMath'))
            s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(a.outputs['Color'], s.inputs[0]); R, G, B = s.outputs; mn = N_('MINIMUM', N_('MINIMUM', R, G), B); L = N_('MINIMUM', N_('MULTIPLY', N_('SUBTRACT', N_('ADD', N_('ADD', R, G), B), N_('MULTIPLY', mn, 2.)), .8), .82)
            for o in outs: t.links.new(L, o)
            v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'code'; t.links.new(a.outputs['Color'], v.inputs['Color']); g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'pos'; t.links.new(g.outputs['Position'], v.inputs['Color'])
        if m.name.startswith('iris'): v = t.nodes.new('ShaderNodeOutputAOV'); v.aov_name = 'iris'; v.inputs['Color'].default_value = (1, 1, 1, 1)
def studio(az=AZ, el=EL, look=1.36, dist=13.7, lens=135):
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
def split(q):
    """Three pictures: the light, the code and the extra."""
    C_, Al, K, _, I_ = q; a = np.clip(Al, 1e-4, 1)[..., None]; L = np.clip(enc(np.clip(C_ / a * .8, 0, 1)), 0, 1); d = K.min(-1, keepdims=True); K = K - d; s = K.sum(-1, keepdims=True) + d; ir = (I_[..., None] / a > .5) * 1.; g = np.clip(s / a * 1.6, 0, 1) * (1 - ir); s = np.clip(s, 1e-4, None); L = L + (L.mean(-1, keepdims=True) - L) * .8 * g; o = np.ones_like(Al)
    return np.dstack([L, np.clip(Al, 0, 1)]), np.dstack([K / s * g, o]), np.dstack([d / s * g, ir, 0 * o, o])

def markings(w, B):
    """Each pattern wraps the real body: marks grow around points on its surface."""
    P = (B[3] / np.clip(B[1], 1e-3, None)[..., None]).reshape(-1, 3); on = B[1].ravel() > .3; clear = w.clear(P); out = []
    for j, k in enumerate(PATTERN):
        if k == 'Stripes': m = step(.38, .62, .5 + .5 * np.sin(P[:, 2] * 13 + .9 * np.sin(np.abs(P[:, 0]) * 5) - 1.1 * np.abs(P[:, 0])))
        else:
            sp, R = dict(Spots=(.27, .085), Patches=(.6, .25), Swirls=(.46, .185), Rings=(.4, .15), Stars=(.42, .16))[k]; S_, n = scatter(w.body, sp, np.random.RandomState(4 + j)); ok = w.clear(S_) > .75; S_, n = S_[ok], n[ok]; i = cKDTree(S_).query(P)[1]; d = P - S_[i]; nn = n[i]; d = d - nn * (d * nn).sum(1)[:, None]; r_ = np.linalg.norm(d, axis=1); R = R * np.random.RandomState(2).uniform(.8, 1.12, len(S_))[i]; right = np.cross(np.tile(A(0, 0, 1.), (len(nn), 1)), nn); right /= np.linalg.norm(right, axis=1)[:, None] + 1e-6; x = (d * right).sum(1); y = (d * np.cross(nn, right)).sum(1); t = np.arctan2(y, x); u = r_ / R
            if k == 'Spots': m = step(1.1, .9, u)
            if k == 'Patches': m = step(1.08, .92, u * (1 + .16 * np.sin(3 * t + i) + .1 * np.sin(5 * t + 2 * i)))
            if k == 'Rings': m = step(1.1, .95, u) * step(.5, .64, u)
            if k == 'Swirls': m = step(1.08, .95, u) * step(-.1, .25, np.sin(t + 11 * u))
            if k == 'Stars': f = np.abs(((t - pi / 2) / (2 * pi / 5)) % 1 - .5) * 2; m = step(1.08, .92, u / (.46 + .54 * f ** 1.3))
        out.append((m * on * step(.35, .7, clear)).reshape(CELL, CELL))
    return out

def shoot_species(name, out):
    from PIL import Image
    reset(); _m.clear(); H._m.clear() if hasattr(H, '_m') else 0; SEEN.clear(); TAGS.clear(); SEEN.update(bpy.context.scene.objects); t = time.time(); w = sculpt(name); bpy.context.view_layer.update(); coded(); studio(); print(name, 'built', round(time.time() - t), flush=True); tmp = f'{out}/{name}.exr'
    B = snap(tmp, {'body', 'face-still'}); cells = [split(B)] + [split(snap(tmp, {'body', 'face-' + k})) for k in ('happy', 'own', 'closed')]
    cells += [split(snap(tmp, {'crest-' + k}, {'body', 'face-still'})) for k in CREST] + [split(snap(tmp, {'tail-' + k})) for k in TAIL]
    o = np.ones((CELL, CELL)); k = markings(w, B); cells += [(np.dstack([o * 0] * 3 + [o]), np.dstack(k[i:i + 3] + [o]), np.dstack([o * 0] * 3 + [o])) for i in (0, 3)]
    for i, n in enumerate(('light', 'code', 'extra')):
        sheet = np.zeros((4 * CELL, 5 * CELL, 4))
        for j, q in enumerate(cells): y, x = divmod(j, 5); sheet[y * CELL:(y + 1) * CELL, x * CELL:(x + 1) * CELL] = q[i]
        im = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype(np.uint8)); im = im if i == 0 else im.convert('RGB'); im.save(f'{out}/{name}-{n}.webp', quality=(86, 82, 78)[i], method=5, **({'alpha_quality': 90} if i == 0 else {}))
    os.remove(tmp); print('DONE', name, round(time.time() - t), flush=True)
if __name__ == '__main__':
    import traceback; av = [a for a in sys.argv[1:] if a != '--quick']; SPP = 6 if '--quick' in sys.argv else SPP; out = av[0]; os.makedirs(out, exist_ok=True)
    for n in av[1:] or CAST:
        if os.path.exists(f'{out}/{n}-extra.webp'): continue
        try: shoot_species(n, out)
        except Exception: print('FAIL', n); traceback.print_exc()
