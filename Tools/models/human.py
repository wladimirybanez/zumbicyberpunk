"""Manequim: carrega a base humana CC0 do MakeHuman, poe em pose de descanso e simplifica o esqueleto."""
import json, os
import numpy as np

SRC = os.environ.get('MH_DATA', '/tmp/mhd')
BONES = ['hips', 'chest', 'head', 'pony', 'armLU', 'armLL', 'handL', 'armRU', 'armRL', 'handR', 'legLU', 'legLL', 'footL', 'legRU', 'legRL', 'footR', 'gun']
B = {n: i for i, n in enumerate(BONES)}
FLIP = np.array([-1, 1, -1.0])  # nossa frente e -Z


def _target(name):
    out = np.zeros((19158, 3))
    for l in open(f'{SRC}/{name}.target'):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): out[int(p[0])] = [float(x) for x in p[1:]]
    return out


def _mapping(n):
    s = n[-1] if n.endswith(('.L', '.R')) else ''
    k = n[:-2] if s else n
    if k.startswith(('finger', 'wrist', 'metacarpal')): return {'hand' + s: 1}
    if k.startswith('lowerarm'): return {f'arm{s}L': 1}
    if k.startswith('upperarm'): return {f'arm{s}U': 1}
    if k == 'shoulder01': return {'chest': .5, f'arm{s}U': .5}
    if k.startswith(('foot', 'toe')): return {'foot' + s: 1}
    if k.startswith('lowerleg'): return {f'leg{s}L': 1}
    if k.startswith('upperleg'): return {f'leg{s}U': 1}
    if k in ('root', 'spine05') or k.startswith('pelvis'): return {'hips': 1}
    if k == 'spine04': return {'hips': .5, 'chest': .5}
    if k.startswith(('spine', 'clavicle', 'breast')): return {'chest': 1}
    if k == 'neck01': return {'chest': .7, 'head': .3}
    if k == 'neck02': return {'chest': .35, 'head': .65}
    return {'head': 1}


def axis_angle(a, t):
    a = a / (np.linalg.norm(a) + 1e-12); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b)
    return axis_angle(c, np.arccos(np.clip(a @ b, -1, 1))) if np.linalg.norm(c) > 1e-6 else np.eye(3)


class Human:
    def __init__(self, targets, height, jaw=0.0, curl=1.0):
        V, faces, groups, g = [], [], [], ''
        for l in open(f'{SRC}/base.obj'):
            if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('g '): g = l.split()[1]
            elif l.startswith('f '): faces.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]]); groups.append(g)
        V = np.array(V)
        for n, k in targets.items(): V = V + _target(n) * k
        body = np.unique([i for f, q in zip(faces, groups) if q == 'body' for i in f])
        lo, hi = V[body, 1].min(), V[body, 1].max(); s = height / (hi - lo)
        V = (V - [0, lo, 0]) * s * FLIP
        self.sk = json.load(open(f'{SRC}/default.mhskel')); W = json.load(open(f'{SRC}/default_weights.mhw'))['weights']
        J = {k: V[v].mean(0) for k, v in self.sk['joints'].items()}
        bones = self.sk['bones']; head = {b: J[d['head']] for b, d in bones.items()}; tail = {b: J[d['tail']] for b, d in bones.items()}
        # ---- pose de descanso: bracos ao lado do corpo, maos fechadas ----
        rot = {}
        def chain(b):
            r, t = np.eye(3), np.zeros(3); path = []
            while b: path.append(b); b = bones[b]['parent']
            for q in reversed(path):
                if q in rot: h = r @ head[q] + t; r2 = rot[q] @ r; t = h - r2 @ head[q]; r = r2
            return r, t
        for S, sx in (('L', -1), ('R', 1)):
            rot['upperarm01.' + S] = between(head['lowerarm01.' + S] - head['upperarm01.' + S], np.array([sx * .24, -1, .0]))
            r, _ = chain('upperarm01.' + S)
            rot['lowerarm01.' + S] = between(r @ (head['wrist.' + S] - head['lowerarm01.' + S]), np.array([sx * .12, -1, -.06]))
            for f in range(1, 6):
                n1, n3 = f'finger{f}-1.{S}', f'finger{f}-3.{S}'
                d1 = tail[n1] - head[n1]; d3 = tail[n3] - head[n3]; d1 /= np.linalg.norm(d1); d3 /= np.linalg.norm(d3)
                ax = np.cross(d1, d3)
                for k, a in ((1, .75 if f > 1 else .25), (2, 1.05 if f > 1 else .45), (3, .6 if f > 1 else .5)):
                    b = f'finger{f}-{k}.{S}'; r, _ = chain(b); rot[b] = axis_angle(r @ ax, a * curl)
        if jaw: rot['jaw'] = axis_angle(np.array([1., 0, 0]), jaw)
        P = np.zeros_like(V); tot = np.zeros(len(V)); M = np.zeros((len(V), len(BONES))); self.raw = {}
        for b, lst in W.items():
            i = np.array([int(x[0]) for x in lst]); w = np.array([x[1] for x in lst]); r, t = chain(b)
            P[i] += w[:, None] * (V[i] @ r.T + t); tot[i] += w; self.raw[b] = (i, w)
            for k, q in _mapping(b).items(): M[i, B[k.replace('armLL', 'armLL')]] += w * q
        bad = tot < 1e-6; P[~bad] /= tot[~bad, None]; P[bad] = V[bad]; M[bad, B['head']] = 1
        self.P, self.M = P, M / M.sum(1, keepdims=True)
        pj = lambda b, q=None: (lambda rt: rt[0] @ (head if q is None else tail)[b] + rt[1])(chain(b))
        self.joint = {'hips': pj('root') * [0, 1, 1], 'chest': pj('spine04') * [0, 1, 1], 'head': pj('neck02') * [0, 1, 1]}
        for S in 'LR':
            self.joint |= {f'arm{S}U': pj('upperarm01.' + S), f'arm{S}L': pj('lowerarm01.' + S), f'hand{S}': pj('wrist.' + S),
                           f'leg{S}U': pj('upperleg01.' + S), f'leg{S}L': pj('lowerleg01.' + S), f'foot{S}': pj('foot.' + S)}
        self.eyes = {S: pj('eye.' + S) for S in 'LR'}
        self.faces = {}
        for f, q in zip(faces, groups):
            self.faces.setdefault(q, []).extend([[f[0], f[1], f[2]], [f[0], f[2], f[3]]] if len(f) == 4 else [f])
        self.faces = {k: np.array(v) for k, v in self.faces.items() if not k.startswith('joint')}
        F = self.faces['body']; n = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        for k in range(3): np.add.at(n, F[:, k], fn)
        self.N = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)

    def w(self, *names): return self.M[:, [B[n] for n in names]].sum(1)
