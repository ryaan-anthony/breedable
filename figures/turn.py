"""Photographs the launch cast from every direction, in the same color layers as launch.py, for the close-up view (CRE-016).
Every species gets a folder: body, moods, crests and tails as -light and -code sheets, markings as -code only. Code sheets are half size, with extra (accent, iris) on the right.
turn.json has the directions, where each layer sits, and a rough 3D shape that the app wraps in the pictures, so it can show any angle in between. View 0 is the side the game shows.
Run: python3 turn.py OUT [species ...]    Add --quick for a fast look, --views=0,5 for some views."""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import launch as L
from launch import *
from PIL import Image
from scipy.ndimage import distance_transform_edt
from bpy_extras.object_utils import world_to_camera_view as project
CELL, SPP = 640, 12
VIEWS = [(a * 30, 5) for a in range(12)] + [(a * 45 + 15, 45) for a in range(8)] + [(a * 45 + 15, -35) for a in range(8)] + [(0, 88), (0, -80)]   # turn, height
HALF = CELL // 2

def rig():
    """Camera and lights turn together, so the creature seems to turn under still light."""
    had = set(bpy.context.scene.objects); studio(); e = bpy.data.objects.new('rig', None); bpy.context.scene.collection.objects.link(e)
    for o in set(bpy.context.scene.objects) - had - {e}: o.parent = e
    bpy.context.scene.render.use_persistent_data = True; return e

def solid_of(objs):
    """The plain geometry of some objects as points and triangles, without fur strands."""
    dg = bpy.context.evaluated_depsgraph_get(); P, F, n = [], [], 0
    for o in objs:
        if o.type not in ('MESH', 'CURVE'): continue
        m = o.evaluated_get(dg).to_mesh(); m.calc_loop_triangles(); p = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', p); q = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', q); M = np.array(o.matrix_world); P.append(p.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]); F.append(q.reshape(-1, 3) + n); n += len(P[-1])
    return np.concatenate(P), np.concatenate(F)

def seen_from(P, a, h):
    """Where points land in the picture taken from turn a and height h, 0 to 1."""
    a, h = math.radians(a), math.radians(h); C_ = A(0, 0, 1.36) + 13.7 * A(-math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h)); R_ = A(math.cos(a), -math.sin(a), 0); F_ = (A(0, 0, 1.36) - C_) / 13.7; U_ = np.cross(R_, F_); Q = P - C_; d = Q @ F_
    return np.stack([.5 + (Q @ R_) / d * 135 / 36, .5 - (Q @ U_) / d * 135 / 36], 1)

def remesh(P, F, vox, goal=None):
    """The same shape as one closed skin: points, triangles and which way each point faces."""
    me = bpy.data.meshes.new('h'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('h', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('m', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; ev = lambda: (bpy.context.view_layer.update(), o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())[1]
    if goal: n = len(ev().polygons) * 2; m = o.modifiers.new('m', 'DECIMATE'); m.ratio = min(1, goal / max(n, 1))
    e = ev(); n = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('normal', n); P, F = solid_of([o]); bpy.data.objects.remove(o); return P, F, n.reshape(-1, 3)

def shape(k, hull, alphas, fine=False, face=None):
    """A light shell around the layer, puffed out where there is fur until it covers what the pictures show. The face stays where it is."""
    from PIL import ImageDraw
    vox, goal = (.05, 5200) if k == 'body' else (.03, 1300)
    if fine: vox, goal = .02, 44000 if k == 'body' else 5000   # spikes need their real shape
    P0, F0, N0 = remesh(*hull, vox); away = np.ones(len(P0)) if face is None else np.clip((cKDTree(face[0]).query(P0)[0] - .04) / .16, 0, 1); best = None
    for puff in (.02, .04, .06, .08, .1, .125, .15, *([] if k == 'body' else [.18, .21])):
        Q = P0 + N0 * (.012 + (puff - .012) * away)[:, None]; F1 = F0
        if face is not None: F1 = np.concatenate([F0, face[1] + len(Q)]); Q = np.concatenate([Q, face[0]])
        P, F, _ = remesh(Q, F1, vox, goal); lost = whole = 0
        for f, al in alphas.items():
            q = seen_from(P, VIEWS[f][0] + AZ, VIEWS[f][1]) * CELL; im = Image.new('L', (CELL, CELL)); dr = ImageDraw.Draw(im); [dr.polygon([tuple(q[i]) for i in t], fill=1) for t in F]; lost += ((al > 128) & (np.asarray(im) == 0)).sum(); whole += (al > 128).sum()
        miss = lost / max(whole, 1); best = P, F
        if miss < (.03 if k == 'body' else .012): break
    print('shape', k, len(P), len(F), 'puff', puff, 'missed', round(miss, 4), flush=True); return dict(p=(best[0] * 1000).round().astype(int).ravel().tolist(), f=best[1].ravel().tolist())

def window(keys, pad=.035):
    """Only render where these layers are."""
    sc = bpy.context.scene; bpy.context.view_layer.update(); P = [project(sc, sc.camera, o.matrix_world @ V(c)) for k in keys for o in TAGS[k] for c in o.bound_box]
    r = sc.render; r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x = max(0, min(p.x for p in P) - pad), min(1, max(p.x for p in P) + pad); r.border_min_y, r.border_max_y = max(0, min(p.y for p in P) - pad), min(1, max(p.y for p in P) + pad)

tiny = lambda x: (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8)
def parts(q):
    """Light at full size; code and extra at half size, grown a little past the edge so colors never fray."""
    light, code, extra = split(q); i = distance_transform_edt(q[1] < .75, return_distances=False, return_indices=True) if (q[1] >= .75).any() else None
    half = lambda x: (x[..., :3] if i is None else x[..., :3][i[0], i[1]]).reshape(HALF, 2, HALF, 2, 3).mean((1, 3))
    return tiny(light), tiny(half(code)), tiny(half(extra))

def sheet(cells, box):
    """Cut every cell to the same box and lay them out in a grid. Boxes are in half-size pixels."""
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; cols = min(len(cells), 4096 // (2 * w)); rows = -(-len(cells) // cols); A_ = np.zeros((rows * h * 2, cols * w * 2, 4), np.uint8); B_ = np.zeros((rows * h, cols * w * 2, 3), np.uint8)
    for j, (l, c, e) in enumerate(cells):
        y, x = divmod(j, cols)
        if l is not None: A_[y * h * 2:(y + 1) * h * 2, x * w * 2:(x + 1) * w * 2] = l[y0 * 2:y1 * 2, x0 * 2:x1 * 2]
        B_[y * h:(y + 1) * h, x * w:(x + 1) * w] = c[y0:y1, x0:x1]
        if e is not None: B_[y * h:(y + 1) * h, (cols + x) * w:(cols + x + 1) * w] = e[y0:y1, x0:x1]
    return A_, B_, cols
def bounds2(masks):
    m = np.any(masks, 0); m = m.reshape(HALF, 2, HALF, 2).any((1, 3)); y, x = np.where(m.any(1))[0], np.where(m.any(0))[0]
    return [0, 0, 8, 8] if not len(x) else [int(max(0, x[0] - 2)), int(max(0, y[0] - 2)), int(min(HALF, x[-1] + 3)), int(min(HALF, y[-1] + 3))]

def shoot(name, out, frames):
    reset(); L._m.clear(); H._m.clear() if hasattr(H, '_m') else 0; SEEN.clear(); TAGS.clear(); SEEN.update(bpy.context.scene.objects); t = time.time(); w = sculpt(name); bpy.context.view_layer.update(); coded(); e = rig(); bpy.context.scene.cycles.samples = L.SPP * 2 // 3 if any(o.type == 'CURVES' for o in TAGS['body']) else L.SPP;   # fur hides grain
    d = f'{out}/{name}'; os.makedirs(d, exist_ok=True); tmp = f'{d}/tmp.exr'
    for k in TAGS: TAGS[k] = [o for o in TAGS[k] if o.name in bpy.context.scene.objects]
    r = bpy.context.scene.render; meta = {}; T = V((0, 0, 1.36)); cam = bpy.context.scene.camera; hulls = {k: solid_of(TAGS[k]) for k in TAGS if k[:4] != 'face'}; face = solid_of(TAGS['face-still']); kept = lambda f: f'{d}/side-{f}.npz'   # each side is kept on disk until all are done
    for f in frames:
        if os.path.exists(kept(f)): continue
        got = {}; put = lambda k, c: got.update({f'{k}.{n}': x for n, x in zip('lce', c) if x is not None})
        a, h = VIEWS[f]; e.rotation_euler.z = -math.radians(a); A0, E0 = math.radians(AZ), math.radians(h); cam.location = T + 13.7 * V((-math.sin(A0) * math.cos(E0), -math.cos(A0) * math.cos(E0), math.sin(E0))); cam.rotation_euler = (T - cam.location).to_track_quat('-Z', 'Y').to_euler(); front = math.cos(math.radians(a + AZ)) * math.cos(E0) > -.2; r.use_border = False
        q = snap(tmp, {'body', 'face-still'}); base = parts(q); put('body', base); mk = markings(w, q); half = lambda m: m.reshape(HALF, 2, HALF, 2).mean((1, 3))
        for n in (0, 3): put(f'marks-{n // 3}', (None, tiny(np.dstack([half(m) for m in mk[n:n + 3]])), None))
        if front:
            for k in ('happy', 'own', 'closed'):
                window(['face-still', 'face-' + k]); p = parts(snap(tmp, {'body', 'face-' + k})); b = r.border_min_x, 1 - r.border_max_y, r.border_max_x, 1 - r.border_min_y; m = np.zeros((CELL, CELL), bool); m[math.ceil(b[1] * CELL) + 2:int(b[3] * CELL) - 2, math.ceil(b[0] * CELL) + 2:int(b[2] * CELL) - 2] = True
                p[0][..., 3] *= m; put('face-' + k, p)
        for k in [k for k in TAGS if k[:5] in ('crest', 'tail-')]: window([k]); put(k, parts(snap(tmp, {k}, {'body', 'face-still'})))
        np.savez_compressed(f'{d}/tmp.npz', **got); os.replace(f'{d}/tmp.npz', kept(f)); print(name, f, round(time.time() - t), flush=True)
    sides = {f: np.load(kept(f)) for f in frames}
    for k in sorted({n[:-2] for s in sides.values() for n in s.files}):
        F = [f for f, s in sides.items() if k + '.c' in s.files]; cells = [tuple(sides[f][f'{k}.{n}'] if f'{k}.{n}' in sides[f].files else None for n in 'lce') for f in F]; box = meta['body']['box'] if k[:5] == 'marks' else bounds2([c[0][..., 3] > 5 for c in cells]); A_, B_, cols = sheet(cells, box); fur = 78 if k == 'body' else 74
        if k[:5] != 'marks': Image.fromarray(A_).save(f'{d}/{k}-light.webp', quality=fur, method=5, alpha_quality=80)
        else: B_ = B_[:, :B_.shape[1] // 2]
        Image.fromarray(B_).save(f'{d}/{k}-code.webp', quality=76, method=5); meta[k] = dict(box=box, cols=cols, frames=F) if len(F) < len(frames) else dict(box=box, cols=cols)
    meta['views'] = [[VIEWS[f][0] + AZ, VIEWS[f][1]] for f in frames]; meta['shape'] = {k: shape(k, L_, {f: sides[f][f'{k}.l'][..., 3] for f in frames}, w.kind[0] in ('spikes', 'quills'), face if k == 'body' else None) for k, L_ in hulls.items()}
    [os.remove(kept(f)) for f in frames]; os.path.exists(tmp) and os.remove(tmp); json.dump(meta, open(f'{d}/turn.json', 'w'), separators=(',', ':')); print('DONE', name, round(time.time() - t), flush=True)

if __name__ == '__main__':
    import traceback; av = [a for a in sys.argv[1:] if a[0] != '-']; L.SPP = 6 if '--quick' in sys.argv else SPP; L.CELL = CELL; only = [a for a in sys.argv if a.startswith('--views=')]; frames = [int(x) for x in only[0][8:].split(',')] if only else range(len(VIEWS))
    for n in av[1:] or CAST:
        if os.path.exists(f'{av[0]}/{n}/turn.json'): continue
        try: shoot(n, av[0], frames)
        except Exception: print('FAIL', n); traceback.print_exc()
