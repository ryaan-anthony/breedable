"""Packs a model from model.py for the phone: a fraction of the size, with every point where it was. world/look.js unpacks it.
A shape is walked from triangle to neighbouring triangle, so each point is stored only as how far it is from where you would guess. Then it is all zipped (deflate).
Run: python3 pack.py FROM_DIR TO_DIR [species ...]"""
import sys, os, json, struct, zlib
import numpy as np
STRIDE = 28; NEAR = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 26]; ALONG = [24, 25]   # bytes guessed from two neighbours, and bytes that run evenly across a plate

def walk(T, n):
    """Every triangle as one step from a neighbour. Returns the steps, the point order, the three points each new one is guessed from, and the points named outright."""
    E = {}
    for t, (a, b, c) in enumerate(T): E.setdefault((a, b), (t, c)); E.setdefault((b, c), (t, a)); E.setdefault((c, a), (t, b))
    done, new, out, into = [False] * len(T), [-1] * n, [-1] * n, [-1] * n; order, par, ops, far, A, B, C, shut, stack = [], [], [], [], [], [], [], [], []; last = 0
    def gate(a, b, c): i = len(A); A.append(a); B.append(b); C.append(c); shut.append(False); out[a] = into[b] = i; stack.append(i)
    def fresh(v, *g): new[v] = len(order); order.append(v); par.append(g)
    for s in range(len(T)):
        if done[s]: continue
        done[s] = True; g = last
        for j, v in enumerate(T[s]):
            if new[v] < 0: ops.append(5); fresh(v, g, g, g)
            else: ops.append(6); far.append(new[v])
            g = new[v]; last = g if j == 0 else last
        a, b, c = T[s]; gate(a, b, c); gate(b, c, a); gate(c, a, b)
        while stack:
            i = stack.pop()
            if shut[i]: continue
            shut[i] = True; a, b, c = A[i], B[i], C[i]; q = E.get((b, a))
            if q is None or done[q[0]]: ops.append(0); continue
            t, v = q; done[t] = True; l, r = into[a], out[b]; left = l >= 0 and not shut[l] and A[l] == v; right = r >= 0 and not shut[r] and B[r] == v
            if left: shut[l] = True
            if right: shut[r] = True
            if left or right: ops.append(1 + left + 2 * right)
            elif new[v] < 0: ops.append(1); fresh(v, new[a], new[b], new[c])
            else: ops.append(7); far.append(new[v])
            if not left: gate(a, v, b)
            if not right: gate(v, b, a)
    return ops, order, par, far

def facing(P, F):
    """What the triangles around each point face, in steps of 1/127. The phone does the same sum."""
    X = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]).astype(float); N = np.zeros((len(P), 3))
    for a in range(3): [np.add.at(N[:, k], F[:, a], X[:, k]) for k in range(3)]
    return np.floor(N / (np.sqrt((N ** 2).sum(1))[:, None] + 1e-9) * 127 + .5).astype(int)

def layer(V, H, S):
    """One layer as a list of byte strings. V: points as raw bytes. H, S: triangles without and with fur."""
    F = np.concatenate([H, S]); ops, order, par, far = walk(H.tolist() + S.tolist(), len(V)); O = np.array(order); new = np.full(len(V), -1); new[O] = np.arange(len(O)); V = V[O]; F = new[F]; G = np.array(par); G[0] = 0
    P = V[:, :6].copy().view('<i2').astype(int).reshape(-1, 3); g = P[G[:, 0]] + P[G[:, 1]] - P[G[:, 2]]; g[0] = 0; d = P - g; z = np.where(d < 0, -2 * d - 1, 2 * d).astype(np.uint32); D = [np.array(ops, np.uint8), np.array(far, '<u4').view(np.uint8)] + [(z[:, a] >> s & 255).astype(np.uint8) for a in range(3) for s in (0, 8, 16)]
    N = V[:, 8:11].copy().view('i1').astype(int); D += [((N - facing(P, F))[:, a] & 255).astype(np.uint8) for a in range(3)]; I = V.astype(int)
    for k in [7] + NEAR + ALONG: q = I[:, k]; e = q[G[:, 0]] + q[G[:, 1]]; e = e - q[G[:, 2]] if k in ALONG else e >> 1; e[0] = 0; D.append((q - e & 255).astype(np.uint8))
    return dict(n=len(O), steps=len(ops), far=len(far)), D

def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[4:8])[0]; J = json.loads(b[8:8 + n]); b = b[8 + n:]; out = {}
    for k, m in J['layers'].items(): V = np.frombuffer(b, np.uint8, m['n'] * STRIDE, m['at']).reshape(-1, STRIDE); F = np.frombuffer(b, '<u4' if m['wide'] else '<u2', m['hard'] + m['soft'], m['tri']).astype(int).reshape(-1, 3); out[k] = V, F[:m['hard'] // 3], F[m['hard'] // 3:]
    return J, out

def pack(src, dst):
    J, L = read(src); body = b''; J['packs'] = []; ks = list(L)
    for g in [['body'], [k for k in ks if k[:4] == 'face']] + [[k] for k in ks if k[:4] in ('cres', 'tail')]:
        Q = []
        for k in g: m, D = layer(*L[k]); o = J['layers'][k]; J['layers'][k] = {**m, 'hard': o['hard'], 'soft': o['soft'], **{q: o[q] for q in ('eyes', 'cells') if q in o}}; Q.append(D)
        raw = b''.join(D[i].tobytes() for i in range(len(Q[0])) for D in Q); c = zlib.compressobj(9, zlib.DEFLATED, 15, 9); z = c.compress(raw) + c.flush(); J['packs'].append(dict(at=len(body), size=len(z), raw=len(raw), layers=g)); body += z
    c = zlib.compressobj(9, zlib.DEFLATED, 15, 9); h = c.compress(json.dumps(J, separators=(',', ':')).encode()) + c.flush(); open(dst, 'wb').write(struct.pack('<II', 0x50334252, len(h)) + h + body); return os.path.getsize(src), os.path.getsize(dst), {q['layers'][0]: q['size'] for q in J['packs']}

if __name__ == '__main__':
    a, b = sys.argv[1:3]; os.makedirs(b, exist_ok=True)
    for f in sorted(os.listdir(a)):
        if f.endswith('.bin') and (len(sys.argv) < 4 or f[:-4] in sys.argv[3:]): x, y, q = pack(f'{a}/{f}', f'{b}/{f}'); print(f[:-4], x // 1024, 'KB to', y // 1024, 'KB', q, flush=True)
