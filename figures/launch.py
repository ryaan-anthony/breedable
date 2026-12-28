"""Photographs the cast in layers, so the game can color and combine them from genes.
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
FIRST = dict(Glimpy='shy', Quizzle='sly', Lookalo='dreamy', Fivesy='startled', Flibbit='sly', Earlo='grumpy', Zuzzle='wink', Flopsom='grumpy', Snozzle='startled', Mooshi='shy', Moombo='wink', Dorbit='dreamy')   # made first, with crests and tails placed by hand
CAST = dict(FIRST, Gubbly='dreamy', Pomplet='sly', Tibbit='grumpy', Wumby='giggle', Ogglet='worried', Triptik='sly', Squintle='squint',
    Bumbo='proud', Jiggit='dreamy', Tottle='wink', Rockabo='sleepy', Doddle='curious', Hobnob='startled', Squonkle='sleepy', Plomp='grumpy', Lollop='startled', Mellozo='dreamy', Drowzle='wink', Lazlump='sly', Cushby='proud',
    Aerobo='worried', Bobadrift='shy', Zephlo='wink', Nimbo='shy', Ooloo='proud', Fringle='worried', Coiffo='grumpy', Zazzy='wink', Twizzet='curious', Plumadoo='dreamy', Sproingo='startled', Frazzle='sleepy', Tasselin='shy', Crownlet='proud', Whiffy='curious',
    Chompadoo='dreamy', Gnashley='worried', Smirkle='sly', Beamo='wink', Toofus='proud', Gigglesnap='giggle', Grumbo='grumpy', Teeheelo='shy', Blabbit='startled', Quorb='worried', Zibzab='curious', Wonkle='wink', Jumbix='startled', Oddsworth='proud', Glonk='dreamy',
    Swooshi='startled', Trailo='proud', Curlywig='giggle', Dragonfluff='grumpy', Taffeta='wink', Swishkin='shy', Tombolo='worried', Whirly='proud', Flickabee='sly')
EYES['code'] = ('#161616', '#626262', '#8e8e8e'); AZ, EL = -12, 5
HEX = dict(a='#ff0000', b='#0000ff', c='#00ff00', d='#ffffff', w='#00ff00')
LIDS = dict(happy=dict(up=.92, low=-.36, tilt=0.), closed=dict(up=-.42, low=-.5, tilt=.02), shy=dict(up=.5, low=-.6, tilt=-.1, gaze=(.25, -.45)), sly=dict(up=.28, low=-.55, tilt=.12, gaze=(-.4, 0)), dreamy=dict(up=.12, low=-.8, tilt=-.12), startled=dict(up=1., low=-1., k=.36), grumpy=dict(up=.36, low=-.5, tilt=.42), wink=dict(upL=-.42, upR=.9, low=-.5),
    giggle=dict(up=.34, low=-.16, tilt=-.06), worried=dict(up=.8, low=-.8, tilt=-.36, k=.42), squint=dict(up=.24, low=-.3, tilt=.06, gaze=(.15, -.2)), sleepy=dict(up=.07, low=-.62, tilt=-.04, gaze=(0, -.25)), proud=dict(up=.3, low=-.74, tilt=-.1, gaze=(.1, .3)), curious=dict(upL=.46, upR=.98, low=-.86, gaze=(.28, .22)))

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
            w.body = o = fuse([s for _, s in w.parts], w.vox, w.sm); w.kd = cKDTree(np.concatenate([s[0] for _, s in w.parts])); w.sc = np.concatenate([np.tile(w.pal[c], (len(s[0]), 1)) for c, s in w.parts]); w.sl = np.concatenate([np.full(len(s[0]), c) for c, s in w.parts]); w.S = Skin(o); w.over = dict(fur=.03, fluff=.05, shag=.03, scales=.02, wool=.05, down=.03, fuzz=.02, plume=.035, bigscales=.03).get(w.kind[0], 0.); E = w.sockets()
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
    keep, w.late = w.late, []; m = fz - .27; joy = mood in ('happy', 'giggle')
    if k in ('stub', 'duck', 'cone', 'wide'): w.beak(k, m + .06, dict(stub=.95, duck=.5, cone=.62, wide=.62)[k], 'd', low=low, gape=.42 if joy else .3 if mood == 'startled' else 0.)
    elif k == 'snoot': w.nose(m + .12, .06, '#5a2c44', 1.3); w.mouth(m - .04, *((.11, .05, 0, .07) if joy else (.07, -.03 if mood == 'grumpy' else .03)))
    elif k == 'grin': w.mouth(*dict(happy=(m - .02, .33, .15, 0, .17), startled=(m - .04, .11, 0, 0, .12, 1), grumpy=(m - .1, .24, -.07), closed=(m - .03, .27, .12, 0, .05), dreamy=(m - .03, .24, .1, 0, .07)).get(mood, (m - .03, .3, .11, 0, .13)))
    elif joy and k == 'teeth': w.mouth(m - .02, .29, .12, 0, .13, teeth=('fang', (-.18, -.06, .06, .18)), th=.05)
    elif joy and k == 'tusk': w.mouth(m, .21, .08, 0, .09, teeth=('tusk', (-.12, .12)), th=.06)
    elif joy and k == 'onetooth': w.mouth(m, .19, .09, 0, .1, teeth=('fang', (.07,)), th=.06)
    elif mood == 'worried' and k not in ('teeth', 'tusk', 'onetooth', 'buck'): w.mouth(m - .02, .1, -.035, .02)
    elif mood == 'proud' and k not in ('teeth', 'tusk', 'onetooth', 'buck', 'tongue'): w.mouth(m, .14, .07)
    elif mood == 'sleepy' and k not in ('teeth', 'tusk', 'onetooth', 'buck'): w.mouth(m - .02, .055, 0, 0, .04, 1)
    elif joy: w.mouth(m, .19, .08, 0, .09, **(dict(teeth=('buck', (-.035, .035)), th=.075) if k == 'buck' else {}))
    elif mood == 'startled': w.mouth(m - .02, .06, 0, 0, .06, 1)
    elif mood == 'closed' and k == 'tongue': w.mouth(m, .13, .05)
    else: H.mouthy(w, k, fz, hw, random.Random(0))
    L, w.late = w.late, keep; return L

def piece(kind, fn): w = C(); w.kind = kind; w.sm = 8; fn(w); w.solid(); return w
def moved(fn, M):
    """Build something, then put all of it somewhere else."""
    had = set(bpy.context.scene.objects); fn(); bpy.context.view_layer.update()
    for o in set(bpy.context.scene.objects) - had: o.matrix_world = M @ o.matrix_world

# ---------------------------------------------------------------- crests and tails that find their own place on any body
LEAN = dict(drop=.07, lean=.2); EARS = ('paddles', 'flops', 'spiky', 'tall', 'dishes', 'buttons'); XS = dict(ball=.5, egg=.37, cone=.3, lobes=.62, drop=.46, bell=.36, dome=.62, pear=.43, square=.62)
def seat(w, x, y=0.):
    p, n = bare(w).ray((x, y, 6), (0, 0, -1)); return (A(*p), A(*n)) if p else (A(x, y, w.tz - .3), A(np.sign(x) * .8, 0, .6))
def crest(w, p, n, ear, xc, up, col='d'):
    """One crest gene, rooted on the real top of the head. up lifts it out of the fur."""
    Z = lambda x, y=0.: seat(w, xc + x, y)[0][2] + up; z = max(Z(0), Z(.07), Z(-.07)) - .02; close = ear in ('paddles', 'tall', 'spiky', 'buttons'); narrow = w.slim
    if n == 'Tuft': [p.e(col, (xc + .12 * i, -.02, Z(.12 * i) + .08 - .02 * abs(i)), (.125, .115, .19), (0, 18 * i, 0)) for i in (-1, 0, 1)]
    if n == 'Nubs':
        for x in A(*((-.76, -.6, 0, .6, .76) if ear == 'stalks' else (-.42, -.21, 0, .21, .42))) * (.45 if w.slim == 'drop' else .62 if narrow else .8 if ear in EARS else 1.): q, nn = seat(w, xc + x, -.06); d = nn * .7 + A(0, 0, .6); d /= np.linalg.norm(d); q = q + A(0, 0, up); p.horn(col, [q - d * .08, q + d * .19], .085, .062)
    if n == 'Feelers':
        L = [(.09, 0, Z(.09) - .08), (.13, -.03, z + .42), (.17, -.05, z + .74)] if close or ear == 'stalks' else [(.13, 0, Z(.13) - .08), (.22, -.02, z + .32), (.46, -.05, z + .54)]; L = [(xc * 0 + a, b, c) for a, b, c in L]
        for s_ in (1, -1): p.hairs('b', [[(xc + a * s_, b, c) for a, b, c in L]], .035, 0); p.ball('d', (xc + L[-1][0] * s_, L[-1][1], L[-1][2] + .06), .13)
    if n == 'Curls': moved_up = lambda q: (q[0] + xc, q[1], q[2] + z); p.p('b', [moved_up(q) for q in [(0, 0, -.08), (0, .02, .3)] + [(.2 - .2 * (1 - i / 14) * math.cos(i * .5), .02, .36 + .2 * (1 - i / 16) * math.sin(i * .5)) for i in range(12)]], .1, .05)
    if n == 'Antlers':
        a, b, c = dict(paddles=(.6, .86, .82), stalks=(.6, .86, .8), tall=(.44, .7, .68), spiky=(.13, .19, .12), buttons=(.12, .2, .13)).get(ear, (.17, .33, .29) if narrow else (.26, .42, .36))
        if narrow: k = min(1., (.13 if w.slim == 'drop' else .3) / a); a, b, c = a * k, b * k + .1, c * k + .06
        for s_ in (1, -1): r = seat(w, xc + a * s_, -.05)[0]; r[2] += up; h = .46 if ear in ('spiky', 'buttons') else .4; p.horn('#fff0cf', [r + A(0, 0, -.1), r + A((b - a) * s_, -.03, h * .55 - .02), r + A((c - a) * s_, -.06, h)], .11, .03, rings=('d', 4))
    if n == 'Spire': p.horn('d', [(xc, -.06, z - .1), (xc, -.12, z + .32), (xc, -.06, z + .64)], .13, .035, rings=('w', 5))
    if n == 'Plumes': [p.blade('b' if i % 2 else 'd', (xc + .045 * i, .02, Z(.045 * i) - .08), (xc + (.2 if close else .25) * i, .05, z + .68 - .05 * i * i), .12, (0, -1, 0), 0, 'round', -.1, 'c', .035) for i in range(-3, 4)]
def sided(p, n, col='d'):
    """The same crest gene as a small one, for Topknots: they wear it in a pair, where ears would be (CAST-030)."""
    if n == 'Tuft': [p.e(col, (.12 * i, 0, .1 - .03 * abs(i)), (.13, .12, .2), (0, 20 * i, 0)) for i in (-1, 0, 1)]
    if n == 'Nubs': [p.horn(col, [(x, 0, -.1 - .3 * x * x), (x * 1.2, 0, .2 - .3 * x * x)], .1, .075) for x in (-.24, 0, .24)]
    if n == 'Feelers': p.hairs('b', [[(0, 0, -.1), (.03, -.02, .36), (.14, -.04, .66)]], .045, 0); p.ball('d', (.16, -.04, .76), .17)
    if n == 'Curls': p.p('b', [(0, 0, -.1), (0, .02, .3)] + [(.22 - .22 * (1 - i / 14) * math.cos(i * .5), .02, .36 + .22 * (1 - i / 16) * math.sin(i * .5)) for i in range(12)], .12, .06)
    if n == 'Antlers': p.horn('#fff0cf', [(0, 0, -.1), (.22, -.03, .3), (.06, -.06, .68)], .16, .04, rings=('d', 4))
    if n == 'Spire': p.horn('d', [(0, 0, -.1), (0, -.02, .4), (0, 0, .86)], .15, .035, rings=('w', 5))
    if n == 'Plumes': [p.blade('b' if i % 2 else 'd', (.05 * i, .02, -.08), (.27 * i, .05, .74 - .06 * i * i), .15, (0, -1, 0), 0, 'round', -.1, 'c', .04) for i in range(-2, 3)]

def showy(w, k, body, hw, r):
    """A Topknot's own top, which is never a gene."""
    r.random(); z = w.tz; big = dict(plume=1.45, fan=1.14, unihorn=1.25, three=1.08).get(k, 1.); keep = w.blade, w.horn, w.ball, w.hairs
    if k == 'mohawk':      # a fin that runs from the brow over the crown
        n = 8
        for i, t in enumerate(np.linspace(*((-44, 40) if body == 'drop' else (-46, 62)), n)): q, d = ridge(w, t); d = d * .8 + A(0, 0, .45); d /= np.linalg.norm(d); h = (.3 + .26 * math.sin(pi * (i + .7) / n)); side = (.09 if i % 2 else -.09); w.blade('d' if i % 2 else 'b', q - d * .07, q + d * h + A(side, 0, 0), .17, (1, -.55 if i % 2 else .55, 0), 0, 'round', 0, 'c', .05)
        return
    if k == 'mop':         # soft locks that spring out of the crown and hang
        for i, q in enumerate(np.linspace(0, 2 * pi, 14)[:-1]): a, b = math.cos(q), math.sin(q); f = .72 if b < -.5 else 1.; w.p('b' if i % 3 else 'd', [(.05 * a, .05 * b, z - .08), (.16 * a, .16 * b, z + .24), (.42 * a * f, .42 * b * f, z + .27), (.62 * a * f, .6 * b * f, z + (.04 if b < -.5 else -.06))], [.06, .075, .085, .055])
        w.p('d', [(0, 0, z - .08), (0, 0, z + .2), (.05, -.02, z + .42)], [.09, .1, .07]); return
    G = lambda c: tuple(A(0, 0, z - .06) + (A(*c) - A(0, 0, z - .06)) * big); up = w.lift_
    w.blade = lambda col, a, b, wd, *q, **o: keep[0](col, G(a), G(b), wd * big, *q, **o); w.horn = lambda col, pts, a, b, *q, **o: keep[1](col, [G(c) for c in pts], a * big, b * big, *q, **o); w.ball = lambda col, c, rr, *q, **o: keep[2](col, G(c), rr * big * 1.1, *q, **o); w.hairs = lambda col, L, rad=.008, *q, **o: keep[3](col, [[G(c) for c in l] for l in L], rad * 1.2, *q, **o)
    w.tz = z; H.top(w, k, z + up, hw, random.Random(3)); w.blade, w.horn, w.ball, w.hairs = keep
def bare(w):
    """The body alone, before arms, feet and fur."""
    if not hasattr(w, 'S0'): o = fuse([s for _, s in w.parts[:w.trunk]], .03, 6); w.S0 = Skin(o); bpy.data.objects.remove(o)
    return w.S0
def ridge(w, t):
    """A spot on the crown, t degrees from straight up, toward the back."""
    t = math.radians(t); d = A(0, math.sin(t), math.cos(t)); c = A(0, 0, w.tz - .62); p, n = bare(w).ray(c + d * 3, -d); return A(*p), A(*n)

def bigtail(w, k, yb):
    """A Bigtail's own tail, on its left, which is never a gene."""
    c0 = A(0, yb - .1, .5); g = dict(fan=1.18, curl=1.3, flat=1.2, huge=1.).get(k, 1.); G = lambda c: tuple(c0 + (A(*c) - c0) * g); P, E_, B = w.p, w.e, w.blade
    if k == 'two': [w.p('b', pts, [.1, .1, .085, .07]) or w.e('d', pts[-1] + A(0, 0, .1), .17) for pts in ([A(0, yb - .1, .5), A(.55, yb + .3, .62), A(.98, yb + .2, 1.1), A(.94, yb + .12, 1.52)], [A(0, yb - .1, .42), A(.7, yb + .3, .3), A(1.22, yb + .2, .42), A(1.38, yb + .12, .8)])]; return
    if k == 'beads': w.p('b', [(.0, yb - .15, .42)] + [(.3 + .25 * i, yb + .12, .42 + .062 * i * i) for i in range(5)], .06, .045); [w.e('d' if i % 2 else 'b', (.3 + .25 * i, yb + .12, .42 + .062 * i * i), .21 - .018 * i) for i in range(5)]; return
    w.p = lambda col, pts, a, b=None, *q, **o: P(col, [G(c) for c in pts], (A(*a) if np.ndim(a) else a) * g, None if b is None else b * g, *q, **o); w.e = lambda col, c, rr, *q, **o: E_(col, G(c), tuple(A(*rr) * g) if np.ndim(rr) else rr * g, *q, **o); w.blade = lambda col, a, b, wd, *q, **o: B(col, G(a), G(b), wd * g, *q, **o)
    H.tail(w, k, yb, random.Random(3)); w.p, w.e, w.blade = P, E_, B

def under(w, k):
    """What hangs below a Drifter."""
    if k == 'point': w.p('a', [(0, 0, .5), (0, .05, .05), (.12, .05, -.25), (.3, .05, -.3)], [.45, .22, .1, .05])
    if k == 'fringe': [w.e('b', (.6 * math.cos(a), .55 * math.sin(a), .3), (.13, .13, .2)) for a in np.linspace(0, 2 * pi, 13)[:-1]]
    if k == 'bubbles': [w.ball('d', (x, -.1, z), r_) for x, z, r_ in ((-.2, .0, .13), (.18, -.12, .09), (0, -.32, .06))]

FY = {'ball': .74, 'egg': .6, 'pear': .47, 'loaf': .63, 'square': .64, 'lobes': .58, 'nut': .57, 'dome': .77, 'drop': .73, 'tall': .52, 'cone': .64, 'stack': .47, 'lean': .5, 'bell': .55}
def order(name):
    """What to make: a species in its own skin (Moombo), its body in the skin of another in its family (Moombo.shag), or bare for the phone to dress (Moombo.body)."""
    name, _, skin = name.partition('.'); i = H.ORDER.index(name); q = H.recipe(i); f = i // 10 * 10
    if skin and skin != 'body': q['skin'] = next(H.recipe(j)['skin'] for j in range(f, f + 10) if H.ORDER[j] in CAST and H.recipe(j)['skin'][0] == skin)
    return name, i, q, skin in ('', 'body') and name in FIRST
def sculpt(name):
    bare_ = name.endswith('.body'); name, i, q, first = order(name); own = CAST[name]; r = random.Random(q['seed'] * 97 + 5); w = C(); parts, (fz, hw, tz, sx, sz, yb) = H.BODY[q['body']]; w.tz = tz; fam = H.FAM[i // 10]; w.trunk = len(parts); fur = q['skin'][1].get('L', .09) if q['skin'][0] in ('fuzz', 'down', 'fur', 'fluff', 'shag', 'wool') else 0.; w.lift_ = fur * .45
    for t in parts: w.p('a', t[1], t[2]) if t[0] == 'p' else w.e(*t)
    w.fy = FY[q['body']]; r.choice([0, 1, 2]); H.arms(w, q['arms'], sx, sz, r); H.feet(w, q['feet'], sx, r)
    if fam == 'Bigtails': bigtail(w, q['tail'], yb)
    if q['top'] == 'earhands':                     # these ears are the family, not a gene
        s = 'b' if r.random() < .5 else 'a'; r.random(); w.p(s, [(.3, 0, tz - .2), (.72, -.02, tz + .12), (1.02, -.1, tz - .3), (1.06, -.2, sz + .1)], [.11, .12, .1, .09], None, 1); [w.e('d', (1.08 + dx, -.26, sz + dz), .1 if dz else .15, m=1) for dx, dz in ((0, 0), (-.13, -.1), (0, -.15), (.13, -.1))]
    elif q['top'] in EARS:                         # so are other ears
        H.top(w, q['top'], tz, hw, r)
    elif fam == 'Topknots': showy(w, q['top'], q['body'], hw, r)
    else: r.random()                               # keeps each face as it was picked
    if fam == 'Drifters': under(w, q['under'])
    mk = q['mark']; cz = (fz + .3) / 2 - .05       # belly, mask, halves and fades belong to the species; markings come from genes
    if mk == 'belly': w.patch('c', (0, -w.fy, min(cz, fz - .52)), (sx * .62, .6, .36), .1, 0, 0)
    if mk == 'dip': w.fade('b', (0, 0, -1), -.95, -.35)
    if mk == 'socks':
        w.fade('d', (0, 0, 1), tz - .5, tz - .1)
        if q['top'] == 'mop': col_, f_ = w.pts.pop()[1:]; w.mark(col_, lambda P: f_(P) * A(*[bare(w).at(p)[0] is not None and (bare(w).at(p)[0] - V(p)).length < .035 for p in P]))   # the locks keep their own colors
    if mk == 'mask': w.patch('c', (0, -w.fy, fz - .06), (hw * 1.75, .55, .36), .08, 0, 0)
    if mk == 'halves': w.mark('b', lambda P: step(-.05, .05, P[:, 0] + .12 * np.sin(P[:, 2] * 5)))
    H.eyes(w, q['eyes'], fz, hw, 'code', q['pupil'], r); w.sm = 45 if q['body'] == 'square' else 14; k = q['mouth']; not first and fur > .06 and q['eyes'] == 'tiny' and [e.update(R=.108, emb=.08) for e in w.eyes]; mz = fz if q['eyes'] not in ('stalks', 'bump') else fz + .12   # small eyes must not drown in fur
    if k == 'snoot': w.e('c', (0, -w.fy * .96, mz - .22), (.2, .16, .15))
    low = 'b' if r.random() < .5 else None; M = {m: mouths(w, k, m, mz, hw, low) for m in ('still', 'happy', own, 'closed')}
    w.kind = ('skin', {}) if bare_ else (q['skin'][0], q['skin'][1]); w.solid(); tag('body'); a, e_ = math.radians(AZ), math.radians(EL); view = V((-math.sin(a) * math.cos(e_), -math.cos(a) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.2))
    for m, L in M.items():
        ey = [dict(e) if m == 'still' else {**e, 'upL': None, 'upR': None, **{a_: b_ for a_, b_ in LIDS[m].items() if a_ != 'k' or e['iris'] < .92}} for e in w.eyes]
        if m == 'wink' and not w.eyes[0]['m'] and len(ey) > 1: ey[1].update(up=-.42, upL=None, upR=None); ey[0].update(up=.9, upL=None, upR=None)
        if m == 'curious' and not w.eyes[0]['m'] and len(ey) > 1: ey[1].update(up=.46, upL=None, upR=None); ey[0].update(up=.98, upL=None, upR=None)
        if m != 'closed': [e.update(up=min(e['up'], .98) if e['iris'] < .92 else e['up']) for e in ey]
        [w.look(*x, view) for x in w.sockets(ey)]; had = set(bpy.context.scene.objects); [f() for f in L]; [o.__setitem__('mouth', 1) for o in set(bpy.context.scene.objects) - had]; tag('face-' + ('own' if m == own else m))
    ct = tz - (.1 if q['body'] == 'lobes' else .04); w.slim = q['body'] in ('cone', 'drop') and q['body']; col = 'b' if q['mark'] == 'socks' else 'd'
    for n, t in CREST.items():
        lost = first and (n == 'Nubs' and q['skin'][0] in ('spikes', 'fur', 'wool', 'down', 'fluff', 'shag', 'keeled', 'shimmer') or n in ('Tuft', 'Nubs') and q['mark'] == 'socks' or n in ('Feelers', 'Antlers', 'Plumes') and q['eyes'] == 'stalks' or n == 'Antlers' and name == 'Snozzle')   # placed by hand these sank out of sight, or matched the color under them
        if first and not lost: piece(w.kind, lambda p: H.top(p, t, ct, hw, random.Random(3)))
        elif fam == 'Topknots':
            k_ = .9 if fur > .15 or q['top'] == 'fan' else .72
            for s_ in (1, -1): x = XS[q['body']] * s_; o_, nn = seat(w, x, .02); tilt = min(46, .85 * math.degrees(math.acos(min(1, max(-1, nn[2]))))) * s_; moved(lambda: piece(w.kind, lambda p: sided(p, n, col)), Matrix.Translation(o_ + nn * w.lift_ * 1.1) @ Matrix.Rotation(math.radians(tilt), 4, 'Y') @ Matrix.Diagonal((k_ * s_, k_, k_, 1)))
        else: piece(w.kind, lambda p: crest(w, p, n, 'stalks' if q['eyes'] == 'stalks' else q['top'], LEAN.get(q['body'], 0.), w.lift_ + .12 * (q['eyes'] == 'bump' and n == 'Nubs') + .24 * (q['eyes'] == 'stalks' and n == 'Plumes'), col))
        tag('crest-' + n)
    dx = sx - .62
    def tails(p, t):
        if t == 'stub': p.e('a', (sx * .95, yb * .55, .5), (.24, .2, .2))
        elif t == 'lantern': p.p('b', [(.1, yb - .1, .45), (.7, yb + .15, .4), (1.05, yb + .1, .8), (.98, yb + .05, 1.25)], .085, .06); p.late.append(lambda: ball((.96 , yb + .04, 1.42), .2, mat('#ffc83a', rough=.2, sss=.8, coat=1, emit='#ffb52e', power=.75), 5))
        else: H.tail(p, t, yb, random.Random(3))
        if t != 'stub': p.parts = [(c, (X + (dx, 0, 0), F)) for c, (X, F) in p.parts]
    def whole(n, t):
        had = set(bpy.context.scene.objects); piece(w.kind, lambda p: tails(p, t))
        if n in ('Fan', 'Lantern'):
            bpy.context.view_layer.update()
            for o in set(bpy.context.scene.objects) - had:
                if n == 'Fan' or o.type == 'MESH' and verts(o)[:, 2].min() > 1.1: o.matrix_world = Matrix.Translation((dx, 0, 0)) @ o.matrix_world
    for n, t in TAIL.items():
        if fam == 'Bigtails': k_ = 1.12 if n == 'Stub' else .95; o_ = V((0, yb - .1, .45)); moved(lambda: whole(n, t), Matrix.Translation(o_ + V((-.12 if n == 'Stub' else -.3, 0, 0))) @ Matrix.Rotation(math.radians(24), 4, 'Z') @ Matrix.Diagonal((-k_, k_, k_, 1)) @ Matrix.Translation(-o_))   # on the other side, a little smaller (CAST-030)
        else: whole(n, t)
        tag('tail-' + n)
    w.fit = (1., 0.) if first and name != 'Moombo' else fit(w, .4 if fam == 'Drifters' else 0., fur); return w

def fit(w, floor, fur):
    """How much smaller, and how much higher, a creature must be to stand on the ground with everything inside the picture."""
    bpy.context.view_layer.update(); P = []
    for L in TAGS.values():
        for o in L:
            if o.name not in bpy.context.scene.objects or o.type not in ('MESH', 'CURVE'): continue
            M = np.array(o.matrix_world); X = verts(o)[::7] if o.type == 'MESH' else np.array([c[:] for c in o.bound_box]); P.append(X @ M[:3, :3].T + M[:3, 3])
    P = np.concatenate(P); low = verts(w.body)[:, 2].min(); low = low if abs(low + .02) > .06 or floor else 0.; a, e = math.radians(AZ), math.radians(EL); D = A(-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)); R = A(math.cos(a), -math.sin(a), 0); U = np.cross(R, -D)
    for s in np.arange(1., .5, -.01):
        dz = floor - low * s if low else floor; Q = P * s + A(0, 0, dz - 1.36) ; d = 13.7 - Q @ D; m = fur * s * 1.35; x = (np.abs(Q @ R) + m) / d * 3.75; y = (Q @ U + m) / d * 3.75; f = (Q @ U - m) / d * 3.75
        if x.max() < .466 and y.max() < .47 and f.min() > -.462: break
    return round(float(s), 3), round(float(dz), 4)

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
def studio(az=AZ, el=EL, look=1.36, dist=13.7, lens=135, fit=(1., 0.)):
    k, dz = fit; at = lambda p: (V(p) - V((0, 0, dz))) / k   # the camera and the lamps move, which is the same as shrinking the creature
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = False; c.max_bounces = 8; c.transparent_max_bounces = 24; c.transmission_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    sc.render.resolution_x = sc.render.resolution_y = CELL; sc.render.film_transparent = True; f = sc.render.image_settings
    if hasattr(f, 'media_type'): f.media_type = 'MULTI_LAYER_IMAGE'
    f.file_format = 'OPEN_EXR_MULTILAYER'; f.color_depth = '16'; vl = bpy.context.view_layer
    for n in ('code', 'pos', 'iris'):
        if n not in [a.name for a in vl.aovs]: a = vl.aovs.add(); a.name = n; a.type = 'COLOR'
    a, e = math.radians(az), math.radians(el); T = V((0, 0, look)); C = T + dist * V((-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); cam = bpy.data.cameras.new('c'); cam.lens = lens; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = at(C); co.rotation_euler = (T - C).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co; right = V((math.cos(a), -math.sin(a), 0)); back = V((math.sin(a), math.cos(a), 0))
    def lamp(p, power, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = power / k ** 2; l.size = size / k; l.shape = 'DISK'; l.color = srgb(col)[:3]; q = bpy.data.objects.new('l', l); sc.collection.objects.link(q); q.location = at(p); q.rotation_euler = (V((0, 0, .7)) - V(p)).to_track_quat('-Z', 'Y').to_euler()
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
    reset(); _m.clear(); H._m.clear() if hasattr(H, '_m') else 0; SEEN.clear(); TAGS.clear(); SEEN.update(bpy.context.scene.objects); t = time.time(); w = sculpt(name); bpy.context.view_layer.update(); coded(); studio(fit=w.fit); print(name, 'built', round(time.time() - t), flush=True); tmp = f'{out}/{name}.exr'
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
        if order(n)[2]['skin'][0] in [w[0] for w in H.WORN.values()]: print('Only the phone cuts this skin: python3 bake.py OUT', n); continue
        try: shoot_species(n, out)
        except Exception: print('FAIL', n); traceback.print_exc()
