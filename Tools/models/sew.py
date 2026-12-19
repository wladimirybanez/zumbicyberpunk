"""Costura: recorta pedacos do manequim, infla, alisa, simplifica e pinta. Tambem cria pecas rigidas."""
import base64, json, struct
import numpy as np
import fast_simplification
from scipy.spatial import cKDTree
from human import B, BONES


def hexc(h): return np.array([(h >> 16 & 255), (h >> 8 & 255), h & 255]) / 255.


def clip(P, F, f):
    """Corta a malha onde f < 0, dividindo os triangulos: a borda sai lisa."""
    P = list(P); out = []; cache = {}
    def mid(a, b):
        k = (min(a, b), max(a, b))
        if k not in cache: t = f[a] / (f[a] - f[b]); cache[k] = len(P); P.append(P[a] + (P[b] - P[a]) * t)
        return cache[k]
    for t in F:
        s = [f[i] >= 0 for i in t]; n = sum(s)
        if n == 3: out.append(list(t))
        elif n == 1: i = s.index(True); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; out.append([a, mid(a, b), mid(a, c)])
        elif n == 2: i = s.index(False); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; x, y = mid(a, b), mid(a, c); out += [[x, b, c], [x, c, y]]
    P = np.array(P); F = np.array(out); ids, inv = np.unique(F, return_inverse=True); return P[ids], inv.reshape(-1, 3)


class Model:
    def __init__(self, human):
        self.h = human; self.parts = []
        body = np.unique(human.faces['body']); self.tree = cKDTree(human.P[body]); self.body = body

    def weights(self, P):
        d, i = self.tree.query(P, k=4); w = 1 / (d + 1e-3) ** 6; w /= w.sum(1, keepdims=True)
        return (self.h.M[self.body[i]] * w[:, :, None]).sum(1)

    def add(self, P, F, color, glow=0., W=None, bone=None, flat=False):
        P = np.asarray(P, float); F = np.asarray(F, int)
        if flat: P = P[F].reshape(-1, 3); W = W[F].reshape(-1, W.shape[1]) if W is not None else None; F = np.arange(len(P)).reshape(-1, 3)
        n = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        for k in range(3): np.add.at(n, F[:, k], fn)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        C = color(P, n) if callable(color) else np.tile(hexc(color) if isinstance(color, int) else color, (len(P), 1))
        G = glow(P, n) if callable(glow) else np.full(len(P), float(glow))
        if bone is not None: W = np.zeros((len(P), len(BONES))); W[:, B[bone]] = 1
        if W is None: W = self.weights(P)
        self.parts.append((P, F, n, np.clip(C, 0, 1), G, W)); return self

    def cloth(self, mask, inflate=0., smooth=0, tris=None, color=0xffffff, glow=0., shape=None, cut=None, group='body', faces=None, bone=None):
        """mask: vertices do manequim; shape(P,N)->P deforma; cut(P)->bool mantem faces."""
        h = self.h; F = h.faces[group] if faces is None else faces
        F = F[mask[F].all(1)]; src, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); ids = src
        P = h.P[ids].copy(); N = h.N[ids]
        P += N * (inflate(h.P[ids]) if callable(inflate) else inflate)[:, None] if callable(inflate) else N * inflate
        if smooth:
            E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); cnt = np.zeros(len(P))
            for a in (0, 1): np.add.at(cnt, E[:, a], 1)
            for _ in range(smooth):
                s = np.zeros_like(P); np.add.at(s, E[:, 0], P[E[:, 1]]); np.add.at(s, E[:, 1], P[E[:, 0]]); P = .45 * P + .55 * s / cnt[:, None]
        if shape: P = shape(P, N)
        if cut: P, F = clip(P, F, np.asarray(cut(P), float))
        if tris and len(F) > tris:
            P, F = fast_simplification.simplify(P.astype(np.float32), F.astype(np.int32), 1 - tris / len(F)); P = np.asarray(P, float); F = np.asarray(F)
        d, i = cKDTree(h.P[src]).query(P, k=min(4, len(src))); q = 1 / (d + 1e-3) ** 6; q /= q.sum(1, keepdims=True)  # peso so da regiao recortada
        return self.add(P, F, color, glow, W=(h.M[src[i]] * q[:, :, None]).sum(1), bone=bone)

    # ---- pecas rigidas ----
    def box(self, size, at, color, bone, rot=None, taper=(1, 1), glow=0.):
        s = np.array(size) / 2; P = np.array([[x, y, z] for y in (-1, 1) for z in (-1, 1) for x in (-1, 1)], float)
        P[P[:, 1] > 0] *= [taper[0], 1, taper[1]]; P *= s
        if rot is not None: P = P @ rot.T
        F = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]
        return self.add(P + at, F, color, glow, bone=bone, flat=True)

    def tube(self, path, radii, color, bone=None, sides=7, flat=1., glow=0., up=(1, 0, 0), caps=True):
        path = np.array(path, float); n = len(path); radii = np.broadcast_to(np.asarray(radii, float), (n,)); P = []
        u = np.array(up, float)
        for i in range(n):
            t = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-12
            u = u - t * (u @ t); u /= np.linalg.norm(u) + 1e-12; v = np.cross(t, u)
            for s in range(sides): a = s / sides * 2 * np.pi; P.append(path[i] + (np.cos(a) * u + np.sin(a) * v * flat) * radii[i])
        F = []
        for i in range(n - 1):
            for s in range(sides):
                a, b = i * sides + s, i * sides + (s + 1) % sides; F += [[a, b, a + sides], [b, b + sides, a + sides]]
        if caps:
            P += [path[0], path[-1]]; k = n * sides; e = (n - 1) * sides
            for s in range(sides): F += [[k, (s + 1) % sides, s], [k + 1, e + s, e + (s + 1) % sides]]
        return self.add(P, F, color, glow, bone=bone)

    def ball(self, r, at, color, bone=None, scale=(1, 1, 1), n=10, glow=0., rot=None):
        P, F = [], []; m = max(4, n // 2)
        for i in range(m + 1):
            for j in range(n): a, b = i / m * np.pi, j / n * 2 * np.pi; P.append([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)])
        for i in range(m):
            for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; F += [[a, b, a + n], [b, b + n, a + n]]
        P = np.array(P) * r * np.array(scale)
        if rot is not None: P = P @ rot.T
        return self.add(P + at, F, color, glow, bone=bone)

    def project(self, P2, origin, ux, uy, n, F, color, glow=1., lift=.004, bone=None, half=None):
        """Estampa um desenho plano sobre o que ja foi costurado, acompanhando a curvatura."""
        A = np.concatenate([p[0] for p in self.parts]); Np = np.concatenate([p[2] for p in self.parts]); A = A[Np @ n > .15]
        P = origin + P2[:, :1] * ux + P2[:, 1:] * uy; rel = A - origin; uv = np.stack([rel @ ux, rel @ uy], 1); d = rel @ n
        ok = np.abs(uv).max(1) < (half or .25); t = cKDTree(uv[ok]); D = d[ok]
        dist, i = t.query(P2, k=14); w = (D[i] > D[i].max(1, keepdims=True) - .007) / (dist + .004); w /= w.sum(1, keepdims=True)  # so a camada de fora
        return self.add(P + np.outer((D[i] * w).sum(1) + lift, n), F, color, glow, bone=bone)

    # ---- saida ----
    def save(self, path, extra=None):
        P = np.concatenate([p[0] for p in self.parts]); N = np.concatenate([p[2] for p in self.parts]); C = np.concatenate([p[3] for p in self.parts])
        G = np.concatenate([p[4] for p in self.parts]); W = np.concatenate([p[5] for p in self.parts]); o = 0; F = []
        for p in self.parts: F.append(p[1] + o); o += len(p[0])
        F = np.concatenate(F); assert len(P) < 65536, len(P)
        top = np.argsort(-W, 1)[:, :4]; tw = np.take_along_axis(W, top, 1); tw /= tw.sum(1, keepdims=True); q = np.floor(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        out = struct.pack('<II', len(P), len(F) * 3)
        out += np.clip(np.round(P * 8000), -32767, 32767).astype('<i2').tobytes()
        if len(P) % 2: out += b'\0\0'
        out += np.concatenate([np.round(N * 127), np.round(np.clip(G, -1, 1) * 127)[:, None]], 1).astype('i1').tobytes()
        out += np.concatenate([np.round(C * 255), np.zeros((len(C), 1))], 1).astype('u1').tobytes() + top.astype('u1').tobytes() + q.astype('u1').tobytes() + F.astype('<u2').tobytes()
        open(path + '.bin', 'wb').write(out); j = self.h.joint | (extra or {})
        json.dump({k: [round(float(x), 4) for x in v] for k, v in j.items()}, open(path + '.json', 'w'))
        print(path.split('/')[-1], len(P), 'vertices', len(F), 'tris', len(out) // 1024, 'KB')
