"""The 18 core characters: original outlines and markings, living skins, and a mood each."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import individuals as I, plump
from individuals import *
from original import _m
from living import plume, place, grad, step, spline
from skins import Coat, FLUFFY, LIFT
HERE = os.path.dirname(os.path.abspath(__file__))
COL = dict(Clay=('#e2825a', '#b9573c', '#ffb48c', '#ffe0c4'), Honey=('#f5bb3f', '#d38a22', '#ffe186', '#fff3c9'), Frost=('#cfeaf2', '#8dbfd6', '#ffffff', '#f7feff'), Coral=('#ff7c86', '#d84c6c', '#ffb5b0', '#ffe2da'), Sky=('#5fb4e8', '#357fc4', '#a8e0ff', '#def4ff'), Plum=('#a56fd6', '#7244ad', '#d3a8f5', '#f0dcff'), Midnight=('#3a4a96', '#232c68', '#6f86dd', '#a9b9f5'), Sunrise=('#ff8f4f', '#e2457f', '#ffd95e', '#fff0b0'))
INK = dict(Cream='#fff1d6', Cocoa='#6b4034', Berry='#c22f73', Mint='#8ff0c6'); EYE = dict(brown=('#120705', '#47200f', '#a65f2a'), violet=('#140a24', '#4a2a96', '#a98af0'), green=('#0f1408', '#4c6a1c', '#b8d850'), blue=('#0a1020', '#1f4a86', '#6fb4ee'), amber=('#1a0d05', '#8a4a12', '#f0b04a'), teal=('#06181a', '#14666a', '#5fd8c8'))
MOOD.update(giddy=dict(up=.46, low=-.14, w=.16, lift=.07, wave=0, open=.17, earL=(-4, 0), earR=(12, 0), squash=1.03, roll=5), proud=dict(up=.5, low=-.52, tilt=.16, gaze=(0, .05), w=.12, lift=.06, wave=.0, earL=(0, -6), earR=(0, -6), squash=1.04), shy=dict(up=.6, low=-.7, tilt=.16, gaze=(.3, -.2), pupil=1.1, w=.06, lift=.025, wave=.02, earL=(30, 10), earR=(20, 10), roll=6), worried=dict(up=.86, low=-.84, tilt=.42, pupil=1.12, gaze=(-.1, .1), w=.085, lift=-.035, wave=-.015, earL=(36, 14), earR=(36, 14), squash=.98), calm=dict(up=.78, low=-.76, tilt=.08, w=.1, lift=.04, wave=.045, earL=(4, 0), earR=(8, 0), roll=-2), smitten=dict(up=.9, low=-.72, tilt=.1, pupil=1.2, gaze=(.05, .1), w=.11, lift=.05, wave=.04, earL=(14, 0), earR=(14, 0), roll=-6))
RIG = dict(stone=dict(g=212, eye=(143, 115), my=140, belly=(120, 178, 41, 29), top=64, tail=(172, 178)), cloud=dict(g=231, eye=(142, 116), my=138, belly=(120, 160, 35, 19), top=64, tail=(180, 150)), fern=dict(g=214, eye=(145, 107), my=134, belly=(120, 188, 27, 25), top=62, tail=(164, 184)))
SP = dict(Pebbybun=('stone', 'long', 1, None), Pebbycub=('stone', 'round', 1.08, None), Pebbypip=('stone', 'fin', .96, None), Cloudymoth=('cloud', 'feeler', 1, 'moth'), Cloudykit=('cloud', 'point', .97, 'bird'), Cloudypuff=('cloud', 'none', 1.07, 'fin'), Fernykit=('fern', 'tall', 1, None), Fernypaw=('fern', 'round', 1.04, None), Fernyfrond=('fern', 'leaf', .98, None))
EAR = dict(long=('92 80 70 60 50 22 66 12 86 4 104 40 108 72 104 76 97 80 92 80', '92 74 76 56 62 28 70 20 82 16 96 44 100 68 98 71 95 74 92 74', (100, 78)), point=('70 92 62 60 66 40 76 40 92 46 106 62 108 74 98 84 80 92 70 92', '78 82 72 64 74 54 79 53 88 58 95 66 98 74 92 80 84 82 78 82', (90, 84)), tall=('66 96 44 58 42 22 58 18 82 26 106 50 112 70 100 84 78 96 66 96', '72 84 56 58 54 36 61 33 76 40 92 58 98 70 90 78 80 84 72 84', (90, 84)), fin=('72 108 40 100 26 78 30 66 48 64 74 78 82 94 82 102 78 108 72 108', '70 102 50 94 40 80 40 74 52 74 68 84 76 94 76 98 74 102 70 102', (78, 100)), leaf=('66 100 22 98 12 66 18 52 52 46 88 66 92 84 86 94 76 100 66 100', '68 92 40 88 28 70 30 62 52 58 74 70 80 82 78 88 74 92 68 92', (80, 92)))

def character(n, sp, col, pat, ink, skin_, mood, crest, tail, eyec, size=1., az=-12, el=5):
    reset(); _m.clear(); rig, ear, wide, wing = SP[sp]; Rg = RIG[rig]; plump.Z = I.Z = lambda y: (Rg['g'] - y) / U; global Z; Z = plump.Z; cs = col.split('+'); p = COL[cs[0]]; q = COL[cs[1]] if len(cs) > 1 else p; base, dark, lite = lin(p[0]), lin(p[1]), lin(q[2]); tum = lin(q[0] if len(cs) > 1 else p[3]); foot = lin(q[0]); I.PALS['x'] = (p[0], p[1], q[2], q[3])
    I.SHIFT = .22 if cs[0] in ('Sky', 'Midnight', 'Plum') else .05; H = Coat(skin_); E = dict(MOOD[mood]); E['mz'] = Z(Rg['my'] + (2.5 if E.get('round') else 0)); plump.LOOK.update(dict(zip(('rim', 'mid', 'lite'), EYE[eyec]))); fluffy = skin_ in FLUFFY; X_ = plump.X; ex, ez, K = X_(Rg['eye'][0]), Z(Rg['eye'][1]), .7; flat = lambda c: (lambda P: np.tile(c, (len(P), 1)))
    qq = E.get('squash', 1.); s0 = size; lift = V((0, 0, 0)); ps = Matrix.Rotation(math.radians(E.get('roll', 0)), 4, 'Y') @ Matrix.Diagonal((wide * s0 / math.sqrt(qq), s0 * wide / math.sqrt(qq), qq * s0, 1))
    img = None
    if pat != 'Plain': im = bpy.data.images.load(f'{HERE}/patterns/{rig}-{pat}.png'); w, h = im.size; img = np.array(im.pixels[:]).reshape(h, w, 4)[::-1, :, 0]
    inkc = lin(INK[ink])
    def sub(o, k=1): m = o.modifiers.new('s', 'SUBSURF'); m.levels = k; return bake(o)
    head = None
    if rig == 'stone':
        prof = outline('120 58 158 58 172 88 182 124 196 176 170 210 120 210', 60); bm = bmesh.new(); m_ = 160; rings = []
        for x, z in prof: r = max(x, .0005); rings.append([bm.verts.new((r * math.sin(a), -r * math.cos(a) * .88, z)) for a in np.linspace(0, 2 * pi, m_, False)])
        for a, b in zip(rings, rings[1:]):
            for i in range(m_): j = (i + 1) % m_; bm.faces.new((a[i], b[i], b[j], a[j]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); body = sub(mesh(bm), 2)
    elif rig == 'cloud': body = sub(balloon(outline('78 170 52 172 38 150 50 132 34 112 50 86 72 88 78 62 108 52 124 66 144 52 172 66 172 90 196 94 204 122 188 136 196 158 176 174 158 168 146 184 124 186 116 174 104 184 86 182 78 170'), 0, .92, vox=.018, smooth=20, step_=.045))
    else:
        head = sub(balloon(outline('120 56 160 54 184 78 186 102 200 112 194 124 182 126 172 150 146 156 120 156 94 156 68 150 58 126 46 124 40 112 54 102 56 78 80 54 120 56'), -.1, .86, vox=.018, smooth=34, step_=.045)); body = balloon(outline('120 132 160 128 176 164 172 190 170 208 150 212 120 212 90 212 70 208 68 190 64 164 80 128 120 132'), .02, .95, vox=.016, smooth=9, step_=.04)
    hd = head or body
    if E.get('cheeks'): P = verts(hd); w = np.max([np.exp(-(((P[:, 0] - s * .52) / .2) ** 2 + ((P[:, 2] - E['mz']) / .16) ** 2)) for s in (1, -1)], 0) * (P[:, 1] < 0); P[:, 1] -= .06 * w; P[:, 0] += .05 * w * np.sign(P[:, 0]); hd.data.vertices.foreach_set('co', P.ravel()); hd.data.update()
    S = Skin(hd); ins = lambda P: np.min([np.hypot((P[:, 0] - s * ex) / (.226 * K), (P[:, 2] - ez) / (.24 * K)) + 9 * (P[:, 1] > 0) for s in (1, -1)], 0); mw = E.get('w', .12); mk = lambda P: np.hypot((P[:, 0] - E.get('cx', 0)) / (mw + .025), (P[:, 2] - E['mz'] + .03) / (.05 + E.get('open', 0) * .8)) + 9 * (P[:, 1] > 0)
    P = verts(hd); P[:, 1] += .22 * edge(1.06, .9, ins(P)); hd.data.vertices.foreach_set('co', P.ravel()); hd.data.update()
    def paint(P, face):
        C = np.tile(base, (len(P), 1)); front = P[:, 1] < .02; up = step(Z(110), Z(60), P[:, 2])[:, None]; C = C * (1 - .22 * up) + dark * .22 * up; blend = lambda C, m, c: C * (1 - m[:, None]) + c * m[:, None]
        if img is not None:
            u = np.clip((P[:, 0] * U + 120) * 4, 0, 959).astype(int); v = np.clip((Rg['g'] - P[:, 2] * U) * 4, 0, 959).astype(int); m = img[v, u].copy()
            if face: m *= (ins(P) > 1.3) * (mk(P) > 1.5)
            C = blend(C, m * .92, inkc)
        bx, by, rx, ry = Rg['belly']; sf = .02 if skin_ != 'dewy' else .08
        if rig != 'fern' or not face: C = blend(C, edge(1 + sf, 1 - sf, np.hypot((P[:, 0] - X_(bx)) / (rx / U), (P[:, 2] - Z(by)) / (ry / U))) * front, tum)
        if rig == 'fern' and face: C = blend(C, edge(1 + sf, 1 - sf, np.hypot(P[:, 0] / (31 / U), (P[:, 2] - Z(140)) / (19 / U))) * front, tum)
        if face:
            for s in (1, -1): C = blend(C, edge(1.25, .3, np.hypot((P[:, 0] - s * X_(Rg['eye'][0] + 13)) / (11 / U), (P[:, 2] - Z(Rg['eye'][1] + 21)) / (6.5 / U))) * .42 * front, lin('#ff5f80'))
        return C
    I.FACEZ = Z(Rg['eye'][1] + 6); H.near = lambda P: np.minimum(ins(P), mk(P) + .3); cov = lambda P: ((ins(P) > (1.12 if fluffy else 1.02)) & (mk(P) > (1. if fluffy else 0))) * 1.
    bx, by, rx, ry = Rg['belly']; bell = lambda P: edge(1.05, .95, np.hypot((P[:, 0] - X_(bx)) / (rx / U), (P[:, 2] - Z(by)) / (ry / U))) * (P[:, 1] < 0); H.belly = bell if not head else None
    H.put(hd, lambda P: paint(P, True), 330000, cov)
    if head: H.near, H.belly = None, bell; H.put(body, lambda P: paint(P, False), 200000)
    H.near = H.belly = None
    for s, key in ((1, 'earR'), (-1, 'earL')):                   # ears, arms, feet, wings
        rl, pt = E.get(key, (0, 0)); mir = lambda p: p * (-s, 1); turn = lambda c, k=1: Matrix.Translation(c) @ Matrix.Rotation(math.radians(rl * s * k), 4, 'Y') @ Matrix.Rotation(math.radians(-pt), 4, 'X') @ Matrix.Translation(-c); yh = .05 if rig != 'fern' else -.02
        if ear in EAR:
            o_, i_, pv = EAR[ear]; Mx = turn(V((X_(pv[0]) * -s, .03, Z(pv[1]))), 1 if ear == 'long' else .45); zc = Z(pv[1]) + .3; ln_ = lambda x, z: .1 * (z - zc); a = balloon(mir(outline(o_)), yh, .55, shape=ln_, step_=.028); b = balloon(mir(outline(i_)), yh - .1, .5, .1, shape=ln_, step_=.024); [o.data.transform(Mx) or o.data.update() for o in (a, b)]; H.put(a, flat(dark), 70000, None, (0, 0, 1), .8); b.data.transform(Matrix.Translation((0, -.04, 0))) if skin_ in ('beads', 'octopus', 'armadillo', 'tortoise', 'croc', 'owl', 'sunbird', 'snake', 'koi', 'pangolin') else 0; H.put(b, flat(lite), 40000, None, (0, 0, 1), .6, True)
        if ear == 'round': c = V((X_(166) * s, .02, Z(76))); Mx = turn(V((X_(158) * s, .02, Z(90))), .35); a = clay([('e', tuple(c), (21 / U, .14, 21 / U))], None, .013, 3); b = clay([('e', (c.x - .02 * s, c.y - .1, c.z - .015), (13 / U, .06, 13 / U))], None, .011, 2); [o.data.transform(Mx) or o.data.update() for o in (a, b)]; H.put(a, flat(dark), 60000, None, (0, 0, 1), .8); b.data.transform(Matrix.Translation((0, -.04, 0))) if skin_ in ('wool', 'sunbird') else 0; H.put(b, flat(lite), 30000, None, (0, 0, 1), .6, True)
        if ear == 'feeler': c = V((X_(134) * s, -.05, Z(72))); Mx = turn(c, .5); L = [Mx @ V((X_(x) * s, -.05 - .05 * (72 - y) / 34, Z(y))) for x, y in ((133, 74), (138, 56), (152, 42), (170, 39))]; a = clay([('c', tuple(u), tuple(v), .036, .034) for u, v in zip(spline(L, 10), spline(L, 10)[1:])], None, .011, 2); H.put(a, flat(dark), 14000, None, (0, 0, 1), .5, True); b = clay([('e', tuple(L[-1] + V((.04 * s, 0, .01))), (.115, .115, .115))], None, .012, 2); H.put(b, flat(lite), 24000, None, (0, 0, 1), .5, True)
        if rig == 'stone':
            p_, k = S.ray((X_(174) * -s, -4, Z(157)), (0, 1, 0)); arm = clay([('e', (0, 0, 0), (.165, .125, .25))], None, .012, 2); arm.data.transform(Matrix.Translation(p_ + k * .035) @ Matrix.Rotation(math.radians(20 * s), 4, 'Y') @ Matrix.Rotation(math.radians(-38 * s), 4, 'Z')); H.put(arm, flat(dark), 60000)
            ft = clay([('e', (0, 0, 0), (.33, .36, .15)), ('e', (0, -.1, .015), (.28, .27, .15))], None, .013, 5); ft.data.transform(Matrix.Translation((.45 * s, -.42, .145)) @ Matrix.Rotation(math.radians(8 * s), 4, 'Z')); H.put(ft, flat(foot * .75 + (dark if len(cs) < 2 else foot) * .25), 80000, None, (0, -1, -.2), .8)
        if rig == 'cloud': ft = clay([('e', (X_(140) * s, -.12, Z(186)), (.15, .16, .21))], None, .012, 2); H.put(ft, flat(lin(q[1])), 40000, None, (0, 0, -1), .7)
        if rig == 'fern': hp = clay([('e', (X_(158) * s, .1, Z(199)), (.27, .34, .2))], None, .013, 3); H.put(hp, flat(dark), 60000, None, (0, 0, -1), .8); ft = clay([('e', (X_(139) * s, -.47, Z(206)), (.2, .24, .11))], None, .012, 3); H.put(ft, flat(foot), 40000, None, (0, -1, -.2), .7)
        if wing:
            W = dict(moth=[('64 124 30 84 4 92 6 118 8 142 40 150 64 142 70 138 70 130 64 124', lite * .5 + foot * .5, .12), ('66 138 40 146 26 164 38 176 52 184 70 166 76 152 76 146 72 140 66 138', lin(q[1]), .2)], bird=[('62 116 34 96 14 100 10 112 22 114 18 122 18 126 28 126 26 134 28 138 38 136 44 144 64 142 70 134 70 124 62 116', foot * .5 + lite * .5, .12)], fin=[('60 126 34 116 18 128 20 144 34 154 52 150 66 146 70 140 68 130 60 126', foot, .1)])[wing]
            for d, c, y in W: o = balloon(mir(outline(d)), y, .34, .3, vox=.012, smooth=5, step_=.026, shape=lambda x, z: .12 * max(0, abs(x) - .75)); H.put(o, flat(c), 70000, None, (s, 0, -.1), .85)
            if wing == 'moth': o = clay([('e', (X_(212) * s, .0, Z(117)), (.13, .09, .13))], None, .011, 2); H.put(o, flat(lite), 20000, None, (0, 0, 1), .5, True)
            if wing == 'bird':
                for a in ('54 124 42 116 32 114 24 114', '54 132 44 128 38 126 32 128'): L = [V((v_[0], 0, v_[1])) for v_ in mir(outline(a, 12))]; WS = Skin(o); pts = [r_[0] + r_[1] * .004 for r_ in (WS.ray((v.x, -3, v.z), (0, 1, 0)) for v in L) if r_[0]]; len(pts) > 4 and tube(pts, .02, mat(q[1], rough=.5), 5)
    t0 = Rg['top']; cy = -.04 if rig != 'fern' else -.12; TS = Skin(hd)
    if crest == 'Tuft':
        if skin_ in ('owl', 'sunbird'): [place(plume(grad([(0, p[1]), (.6, p[0]), (1, q[2])], 0, rough=.7, coat=0), .44 - .035 * abs(i - 3), .07, .3, .3, .8), ((i - 3) * .04, cy + .02 * (i % 2), Z(t0 + 5)), (math.sin((i - 3) * .3), .1 + .1 * (i % 2), math.cos((i - 3) * .3)), (0, -1, 0)) for i in range(7)]
        else: o = balloon(outline(f'104 {t0+10} 94 {t0-14} 106 {t0-22} 112 {t0-20} 112 {t0-32} 128 {t0-36} 134 {t0-26} 146 {t0-22} 142 {t0-2} 134 {t0+10} 124 {t0+12} 112 {t0+12} 104 {t0+10}'), cy, .72); H.put(o, flat(lite), 60000, None, (0, 0, 1))
    hm = lambda c, c2, fr, a: (lambda o: (carve(o, lambda P, Q_: (.006 * np.sin(P @ np.array(a) * fr), step(.4, -.4, np.sin(P @ np.array(a) * fr))), ('m1',)), o.data.materials.append(mat(c, rough=.36, sss=.3, coat=.3, masks=[('m1', c2, {})])))[0]); horn = hm('#fff0cf', '#dcb98a', 60, (0, 0, 1))
    for s in (1, -1):
        if crest == 'Nubs': horn(clay([('c', (X_(146) * s, cy, Z(t0 + 10)), (X_(148) * s, cy - .02, Z(t0 - 9)), .155, .075)], None, .01, 4))
        if crest == 'Antlers':
            for ds in (f'138 {t0+8} 146 {t0-16} 166 {t0-22} 168 {t0-48}', f'150 {t0-14} 148 {t0-30} 144 {t0-36} 142 {t0-44}', f'164 {t0-28} 176 {t0-30} 182 {t0-34} 184 {t0-42}'): L = [V((x * s, cy + .1 * (z - Z(t0)), z)) for x, z in outline(ds, 12)]; o = clay([('c', tuple(a), tuple(b), .068 * (1 - .035 * i), .068 * (1 - .035 * (i + 1))) for i, (a, b) in enumerate(zip(L, L[1:]))], None, .011, 3); hm('#c98d58', '#a86c3c', 40, (0, 0, 1))(o)
        if crest == 'Curls': L = []; [L.append(V(((X_(162) + .06 * i / 26 + math.cos(1.9 - i * .235) * (.25 - .0062 * i)) * s, cy - .02 - .006 * i, Z(74) + math.sin(1.9 - i * .235) * (.25 - .0062 * i)))) for i in range(27)]; o = clay([('c', tuple(a), tuple(b), .1 * (1 - .026 * i), .1 * (1 - .026 * (i + 1))) for i, (a, b) in enumerate(zip(L, L[1:]))], None, .011, 3); o.data.materials.append(mat('#f3d6a0', rough=.36, sss=.3, coat=.3, mottle=.3))
    tx, ty = Rg['tail']; T3 = lambda dx, dy, y: V((X_(tx + dx), y, Z(ty + dy)))
    if tail == 'Puff': o = clay([('e', tuple(T3(14, -8, .38)), (.31, .3, .29)), ('e', tuple(T3(22, -18, .28)), (.2, .2, .2)), ('e', tuple(T3(28, 0, .34)), (.16, .17, .16)), ('e', tuple(T3(8, -21, .46)), (.2, .2, .2))], None, .014, 7); zc = Z(ty - 8); H.put(o, lambda P: (lambda m: lin(q[1]) * (1 - m[:, None]) + lite * m[:, None])(edge(-.25, .15, P[:, 2] - zc)), 90000, None, (.3, .5, .2))
    if tail == 'Stub': o = clay([('e', tuple(T3(12, -3, .4)), (.25, .24, .2))], None, .013, 3); H.put(o, flat(dark), 50000, None, (.4, .4, .3), .8)
    if tail in ('Ribbon', 'Lantern'):
        P_ = [(-8, 2), (14, 4), (30, -14), (36, -36), (40, -58), (52, -82)] if tail == 'Ribbon' else [(-8, 2), (24, 3), (42, -22), (40, -46), (29, -62)]; L = spline([T3(a, b, .42 - .03 * i) for i, (a, b) in enumerate(P_)], 34); w = .115 if tail == 'Ribbon' else .055; o = clay([('c', tuple(a), tuple(b), w, w) for a, b in zip(L, L[1:])], None, .012, 3); H.put(o, flat(lin(q[1]) if tail == 'Ribbon' else dark), 60000, None, (0, 0, 1), .7, True)
        if tail == 'Ribbon': o = clay([('c', tuple(a + V((0, -.085, 0))), tuple(b + V((0, -.085, 0))), .05, .05) for a, b in zip(L[2:], L[3:])], None, .011, 2); H.put(o, flat(lite), 30000, None, (0, 0, 1), .5, True)
        else: e = L[-1]; ball(e + V((0, 0, .14)), (.2, .2, .23), mat('#ffc83a', rough=.2, sss=.8, coat=1, emit='#ffb52e', power=.75), 5); ball(e + V((-.06, -.16, .2)), (.06, .03, .07), mat('#fff8dc', emit='#fff3c4', power=1.2), 4); l = bpy.data.lights.new('g', 'POINT'); l.energy = 9; l.color = (1, .72, .3); l.shadow_soft_size = .2; lo = bpy.data.objects.new('g', l); bpy.context.scene.collection.objects.link(lo); lo.location = e + V((0, -.35, .15))
    a_, e_ = math.radians(az), math.radians(el); viewer = ps.inverted() @ (V((-math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_))) * 11 + V((0, 0, 1.3)))
    for s in (1, -1): eye(S, ex * s, ez, s, viewer, H, base * .8 + dark * .2, E, K)
    if rig == 'fern': pt, k = S.ray((0, -4, Z(125)), (0, 1, 0)); o = clay([('e', tuple(pt + V((0, -.005, .012))), (.085, .05, .045)), ('e', tuple(pt + V((0, -.01, -.02))), (.045, .045, .035))], mat('#5a2c33', rough=.2, coat=.7), .007, 3)
    had = set(bpy.context.scene.objects); mouth(S, E); [setattr(o, 'location', (0, -LIFT.get(skin_, 0), 0)) for o in bpy.context.scene.objects if o not in had]; bpy.context.view_layer.update(); [setattr(o, 'matrix_world', ps @ o.matrix_world) for o in list(bpy.context.scene.objects)]
C18 = [
    (1, 'Pebbybun', 'Clay', 'Plain', 'Cream', 'frog', 'calm', 'Tuft', 'Puff', 'brown'),
    (2, 'Pebbycub', 'Honey', 'Plain', 'Cocoa', 'tortoise', 'giddy', 'Nubs', 'Ribbon', 'violet'),
    (3, 'Pebbypip', 'Frost', 'Stripes', 'Berry', 'glass', 'curious', 'Tuft', 'Lantern', 'green', 1.06),
    (4, 'Cloudymoth', 'Clay+Coral', 'Patches', 'Mint', 'moth', 'happy', 'Curls', 'Puff', 'brown'),
    (5, 'Cloudykit', 'Honey', 'Swirls', 'Cream', 'koi', 'proud', 'Antlers', 'Puff', 'amber'),
    (6, 'Cloudypuff', 'Frost', 'Spots', 'Cream', 'angora', 'sleepy', 'Nubs', 'Ribbon', 'blue', 0.82),
    (7, 'Fernykit', 'Clay', 'Stars', 'Cream', 'armadillo', 'sly', 'Tuft', 'Ribbon', 'violet'),
    (8, 'Fernypaw', 'Honey', 'Plain', 'Cream', 'sunbird', 'startled', 'Tuft', 'Lantern', 'green', 0.92),
    (9, 'Fernyfrond', 'Sky+Frost', 'Plain', 'Berry', 'octopus', 'shy', 'Nubs', 'Stub', 'blue'),
    (10, 'Pebbycub', 'Plum', 'Stripes', 'Berry', 'croc', 'grumpy', 'Nubs', 'Lantern', 'green'),
    (11, 'Cloudypuff', 'Midnight+Sunrise', 'Stars', 'Cream', 'jelly', 'smitten', 'Tuft', 'Ribbon', 'violet'),
    (12, 'Fernykit', 'Sky+Frost', 'Spots', 'Berry', 'coat', 'giddy', 'Nubs', 'Puff', 'blue', 1.04),
    (13, 'Pebbybun', 'Sky', 'Stripes', 'Berry', 'snake', 'worried', 'Nubs', 'Lantern', 'green'),
    (14, 'Cloudykit', 'Coral', 'Stars', 'Cream', 'slug', 'happy', 'None', 'Puff', 'brown'),
    (15, 'Fernykit', 'Honey+Frost', 'Stripes', 'Mint', 'beads', 'curious', 'Tuft', 'Puff', 'teal'),
    (16, 'Cloudymoth', 'Plum', 'Plain', 'Cream', 'owl', 'sleepy', 'Tuft', 'Puff', 'blue'),
    (17, 'Fernypaw', 'Midnight', 'Swirls', 'Cream', 'pangolin', 'grumpy', 'Antlers', 'Ribbon', 'amber'),
    (18, 'Pebbycub', 'Frost+Midnight', 'Spots', 'Cream', 'wool', 'shy', 'Nubs', 'Puff', 'blue')]
BACK = dict(Clay='#dff0e2', Honey='#dcebf5', Frost='#fbe3dc', Coral='#e2edf9', Sky='#fdeedd', Plum='#e9f3dc', Midnight='#fbe9dc')
if __name__ == '__main__':
    import time, traceback
    out, size, spp = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for c in C18:
        if sys.argv[4:] and str(c[0]) not in sys.argv[4:]: continue
        t = time.time(); f = f'{out}/{c[0]:02d}.png'
        if os.path.exists(f): continue
        try: character(*c); shoot(f, size, spp, az=-12, el=5, look=1.36, dist=13.7, tint=BACK[c[2].split('+')[0]]); print('DONE', c[0], c[1], round(time.time() - t), flush=True)
        except Exception: print('FAIL', c[0]); traceback.print_exc()
