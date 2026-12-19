"""Gera os personagens do jogo em src/art/models. Uso: MH_DATA=<pasta> python build.py [nome ...]"""
import sys, os
import numpy as np
from scipy.spatial import ConvexHull, Delaunay
from human import Human, axis_angle, B
from sew import Model, hexc

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/art/models'); os.makedirs(OUT, exist_ok=True)
X, Y, Z = np.eye(3)
PURPLE, CYAN, BLACK, GRAPH, LIGHT = 0xa626ff, 0x2be8f0, 0x15131c, 0x2c2936, 0xcfcad8
rx = lambda a: axis_angle(X, a); ry = lambda a: axis_angle(Y, a); rz = lambda a: axis_angle(Z, a)
step = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * np.asarray(t)[..., None]


def noise(P, f=20., s=0.):
    return (np.sin(P[:, 0] * f + s + 1.7 * np.sin(P[:, 1] * f * .8 + s)) + np.sin(P[:, 1] * f * 1.3 + 2 * s + 1.3 * np.sin(P[:, 2] * f + s)) + np.sin(P[:, 2] * f * .9 - s)) / 3


def skull2d(n=15):
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False); pts = []
    out = [(-.22, -.5), (-.12, -.5), (-.12, -.36), (-.08, -.36), (-.08, -.5), (.08, -.5), (.08, -.36), (.12, -.36), (.12, -.5), (.22, -.5), (.25, -.2)]
    a = np.linspace(-.42, np.pi + .42, 30); out += [(np.cos(q) * .5, .06 + np.sin(q) * .45) for q in a] + [(-.25, -.2)]
    eye = lambda x: np.stack([x + np.cos(t) * .14, .02 + np.sin(t) * .15 - np.cos(t) * .03 * np.sign(x)], 1)
    nose = np.array([(0, -.1), (.07, -.25), (-.07, -.25)])
    from matplotlib.path import Path
    O = Path(out); H = [Path(eye(-.2)), Path(eye(.2)), Path(nose)]
    def dens(p): p = np.array(p); q = np.roll(p, -1, 0); return np.concatenate([p + (q - p) * k for k in (0, .34, .67)])
    g = np.stack(np.meshgrid(np.linspace(-.5, .5, n), np.linspace(-.5, .5, n)), -1).reshape(-1, 2)
    g = g[O.contains_points(g, radius=-.015) & ~np.any([h.contains_points(g, radius=.02) for h in H], 0)]
    P = np.concatenate([dens(out), eye(-.2), eye(.2), dens(nose), g]); F = Delaunay(P).simplices; c = P[F].mean(1)
    F = F[O.contains_points(c) & ~np.any([h.contains_points(c) for h in H], 0)]
    u, v = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; cr = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; F[cr < 0] = F[cr < 0][:, ::-1]; return P, F


SK = skull2d()


def stamp(m, size, at, n, color=PURPLE, glow=1., bone=None, up=Y):
    n = np.array(n, float); n /= np.linalg.norm(n); ux = np.cross(up, n); ux /= np.linalg.norm(ux); uy = np.cross(n, ux)
    m.project(SK[0] * size, np.array(at, float), ux, uy, n, SK[1], color, glow, bone=bone, half=size)


def soles(m, h, color, glow, thick=.026):
    for S in 'LR':
        i = np.where((h.w('foot' + S) > .6) & (h.P[:, 1] < .05))[0]; p = h.P[i][:, [0, 2]]; o = p[ConvexHull(p).vertices]; c = o.mean(0); o = c + (o - c) * [1.13, 1.05]
        n = len(o); lv = [(-.014, .96), (-.014, 1.0), (thick * .6, 1.02), (thick, .97)]
        P = np.concatenate([np.insert((c + (o - c) * s), 1, y, axis=1) for y, s in lv]); F = []
        for k in range(len(lv) - 1):
            for j in range(n): a, b = k * n + j, k * n + (j + 1) % n; F += [[a, a + n, b], [b, a + n, b + n]]
        for j in range(1, n - 1): F += [[0, j, j + 1], [(len(lv) - 1) * n, (len(lv) - 1) * n + j + 1, (len(lv) - 1) * n + j]]
        F = np.array(F); e = P[F[0]]; 
        if np.cross(e[1] - e[0], e[2] - e[0]) @ (e.mean(0) - P.mean(0)) < 0: F = F[:, ::-1]
        m.add(P, F, color, glow, bone='foot' + S, flat=True)


def rifle(m, o, k=1., accent=CYAN, second=PURPLE):
    """Fuzil curto neon; a origem e o punho, cano para -Z."""
    b = lambda s, p, c, t=(1, 1), r=None, g=0.: m.box(np.array(s) * k, np.array(o) + np.array(p) * k, c, 'gun', r, t, g)
    b((.052, .085, .30), (0, .045, -.06), BLACK, (.75, 1)); b((.046, .06, .22), (0, .05, -.31), GRAPH, (.8, 1)); b((.05, .03, .34), (0, .095, -.16), BLACK, (.7, 1))
    m.tube(np.array(o) + np.array([[0, .055, -.40], [0, .055, -.54]]) * k, .011 * k, 0x8f8b9f, 'gun', 8); m.tube(np.array(o) + np.array([[0, .055, -.52], [0, .055, -.60]]) * k, .019 * k, BLACK, 'gun', 8)
    b((.034, .11, .045), (0, -.035, .02), BLACK, r=rx(-.3)); b((.036, .17, .06), (0, -.06, -.13), GRAPH, (1, .9), rx(.22)); b((.038, .03, .062), (0, -.10, -.121), second, r=rx(.22), g=.9)
    b((.04, .075, .17), (0, .03, .17), GRAPH, (1, .9)); b((.044, .09, .02), (0, .025, .26), BLACK); b((.03, .045, .09), (0, .135, -.10), GRAPH, (.7, .8)); b((.018, .018, .012), (0, .14, -.15), accent, g=1.)
    for s in (-1, 1):
        for j in range(5): b((.006, .014, .028), (s * .0245, .058, -.02 - j * .036), accent, g=1.)
        b((.006, .012, .13), (s * .0225, .048, -.31), second, g=1.); b((.006, .03, .05), (s * .026, .03, .05), LIGHT)
    b((.04, .035, .06), (0, .012, -.33), BLACK)


def eyes(m, h, iris, glow=.15, white=0xe9e4ee, r=.0135, look=0., lash=True):
    for S, s in (('L', -1), ('R', 1)):
        c = h.eyes[S] + [0, 0, .0]; i = np.unique(h.faces[f'helper-{S.lower()}-eye']); q = h.P[i]; c = (q.min(0) + q.max(0)) / 2; R = (q.max(0) - q.min(0))[1] / 2
        n = 14; P, F = [c + [0, 0, -R]], []; ring = [.16, .34, .52, .56, .9, 1.3, 1.7]
        for a in ring:
            for j in range(n): t = j / n * 2 * np.pi; P.append(c + R * np.array([np.sin(a) * np.cos(t), np.sin(a) * np.sin(t), -np.cos(a)]))
        for j in range(n): F.append([0, 1 + (j + 1) % n, 1 + j])
        for k in range(len(ring) - 1):
            for j in range(n): a, b = 1 + k * n + j, 1 + k * n + (j + 1) % n; F += [[a, b, a + n], [b, b + n, a + n]]
        I, Wt, K = hexc(iris), hexc(white), hexc(0x0c0a12); cols = np.array([K] + [K] * n + [I * 1.0] * n + [I * .55] * n + [Wt * .8] * n + [Wt] * n * 3)
        g = np.zeros(len(P)); g[1 + n:1 + 3 * n] = glow
        F = np.array(F); e = np.array(P)[F[0]]
        if np.cross(e[1] - e[0], e[2] - e[0])[2] > 0: F = F[:, ::-1]
        m.add(P, F, lambda a, b, cols=cols: cols, lambda a, b, g=g: g, bone='head')
        if lash: # cilios
            for part in ('1', '2'):
                F2 = h.faces[f'helper-{S.lower()}-eyelashes-{part}']; i, v = np.unique(F2, return_inverse=True); v = v.reshape(-1, 3); m.add(np.concatenate([h.P[i], h.P[i] + [0, 0, .0006]]), np.concatenate([v, v[:, ::-1] + len(i)]), 0x0a0810, 0, bone='head')


def strands(m, rng, base, n, length, spread, dark, bright, bone, w=.011, drop=1., part=.5, glow=.22):
    for i in range(n):
        a = rng.uniform(-1, 1); dep = rng.uniform(0, 1); L = length * rng.uniform(.72, 1.08); x = a * spread; wave = rng.uniform(-1, 1) * .018
        p = [base + [a * .012, rng.uniform(-.012, .016), .0], base + [x * .35, .032 + dep * .022, .045 + dep * .02], base + [x * .75, .012 + dep * .02, .085 + dep * .035],
             base + [x + wave, -L * .32 * drop, .10 + dep * .045], base + [x * 1.15 - wave, -L * .68 * drop, .092 + dep * .05], base + [x * 1.2 + wave * 1.6, -L * drop, .075 + dep * .06]]
        t = np.linspace(0, 5, 11); p = np.array([[np.interp(q, range(6), [v[k] for v in p]) for k in range(3)] for q in t])
        for _ in range(2): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
        pur = rng.uniform() < part; y0, y1 = p[:, 1].max(), p[:, 1].min(); d, b = hexc(dark), hexc(bright)
        col = lambda P, N, pur=pur, y0=y0, y1=y1: mix(d, b, (step(y0 - P[:, 1], .0, .12) * .95 + .05) if pur else step(y0 - P[:, 1], (y0 - y1) * .6, (y0 - y1) * 1.05) * .8)
        r = w * rng.uniform(.75, 1.3); m.tube(p, r * np.array([.8, 1, 1.15, 1.2, 1.2, 1.15, 1.05, .9, .7, .42, .05]), col, bone, 5, .5, glow if pur else 0.)


def heroine():
    h = Human({'caucasian-female-young': 1, 'universal-female-young-maxmuscle-averageweight': .35}, 1.74); m = Model(h); P, M = h.P, h.M; y = P[:, 1]
    arm = h.w('armLU', 'armLL', 'handL', 'armRU', 'armRL', 'handR'); leg = h.w('legLU', 'legLL', 'legRU', 'legRL'); foot = h.w('footL', 'footR'); hand = h.w('handL', 'handR')
    skin = hexc(0xd49a7a); r = np.random.default_rng(4)

    def face(Q, N):
        c = np.tile(skin, (len(Q), 1)); ax = np.abs(Q[:, 0]); yy = Q[:, 1]; front = step(-Q[:, 2], .09, .12)
        c = mix(c, hexc(0xc47c62), .45 * front * np.exp(-((ax - .045) / .018) ** 2 - ((yy - 1.585) / .016) ** 2))  # bochecha
        c = mix(c, hexc(0x2a1830), .85 * front * np.exp(-((ax - .032) / .019) ** 4 - ((yy - 1.627) / .0085) ** 4))  # sombra de olho
        lip = front * np.exp(-((ax) / .0235) ** 4 - ((yy - 1.5605) / np.maximum(.0085 - ax * .16, .002)) ** 4); c = mix(c, hexc(0x8e2f52), np.clip(lip * 1.2, 0, 1))
        return c
    neck = (arm < .25) & (y > 1.40)
    m.cloth((h.w('head') > .02) & (y > 1.42) & (arm < .1), tris=4600, color=face)
    m.cloth((arm < .5) & (y > .97) & (y < 1.46), tris=1500, color=lambda Q, N: mix(np.tile(skin, (len(Q), 1)), hexc(0xb87658), .5 * np.exp(-(Q[:, 0] / .006) ** 2) * (Q[:, 2] < 0) * (Q[:, 1] < 1.17)))
    m.cloth((arm > .5) & (hand < .6) & (y < 1.12), tris=700, color=0xd49a7a); eyes(m, h, 0x7346c4, .18)
    for s in (-1, 1):  # sobrancelha e pintura de guerra
        q = np.array([[s * .012, 1.643], [s * .022, 1.6475], [s * .036, 1.651], [s * .050, 1.6465]]); n = []; f = []
        for i, (a, b) in enumerate(q): w = [.0034, .0042, .0034, .001][i]; n += [[a, b - w], [a, b + w]]
        for i in range(3): k = 2 * i; f += [[k, k + 2, k + 1], [k + 1, k + 2, k + 3]]
        n = np.array(n) - [0, 1.63]; f = np.array(f); f = f if s < 0 else f[:, ::-1]; m.project(n * [-1, 1], np.array([0, 1.63, 0]), -X, Y, -Z, f, 0x1d1322, 0, .0032, 'head', .09)
    m.project(np.array([[0, 0], [.022, -.006], [.021, -.0095], [.001, -.004]]), np.array([-.036, 1.6, 0]), -X, Y, -Z, np.array([[0, 2, 1], [0, 3, 2]]), PURPLE, .9, .002, 'head', .06)

    # top, calca, botas, luvas, jaqueta
    leather = lambda Q, N: hexc(0x17151f) + .02 * noise(Q, 60)[:, None]
    m.cloth((arm < .4) & (y > 1.165) & (y < 1.40) , .006, 2, 1100, leather, -.8, cut=lambda c: np.minimum(1.325 + np.abs(c[:, 0]) * .5 - c[:, 1], c[:, 1] - 1.178))
    stamp(m, .085, (0, 1.262, 0), (0, .05, -1), PURPLE, .95)
    def folds(Q, N):
        k = step(Q[:, 1], .5, .2); f = np.sin(Q[:, 1] * 75 + 5 * np.sin(np.arctan2(Q[:, 2], np.abs(Q[:, 0]) - .13) * 2)) * (.0028 + .0055 * k)
        kn = np.exp(-((Q[:, 1] - .47) / .05) ** 2) * .004 * np.sin(Q[:, 1] * 130); return Q + N * (f + kn)[:, None]
    m.cloth((leg + h.w('hips', 'chest') > .5) & (y > .13) & (y < 1.03) & (arm < .3) & (foot < .5), lambda Q: .007 + .012 * step(Q[:, 1], .85, .6) + .012 * step(Q[:, 1], .45, .25), 3, 3000,
            lambda Q, N: mix(np.tile(hexc(0x24212c), (len(Q), 1)), hexc(0x3a3547), np.clip(.5 + .9 * noise(Q, 45), 0, 1) * .5), shape=folds)
    m.cloth((foot > .3) | ((h.w('legLL', 'legRL') > .3) & (y < .30)), lambda Q: .020 + .006 * step(Q[:, 1], .1, .24), 24, 1300, lambda Q, N: mix(np.tile(hexc(0x1b1922), (len(Q), 1)), hexc(0x35313f), step(Q[:, 1], .2, .24)), -.9)
    soles(m, h, PURPLE, 1.)
    m.cloth(hand > .35, .003, 0, 1500, lambda Q, N: np.tile(hexc(0x16141c), (len(Q), 1)), -.5)
    def opening(c):
        a = np.abs(c[:, 0]); front = a - (.048 + np.clip(1.42 - c[:, 1], 0, .3) * .16); hem = np.where(a < .165, c[:, 1] - 1.185, c[:, 1] - 1.062)
        return np.minimum(np.where(c[:, 2] < -.01, front, .05), hem)
    def jacket(Q, N):
        a = np.abs(Q[:, 0]) > .17; f = np.where(a, np.sin(Q[:, 1] * 95 + np.arctan2(Q[:, 2], 1e-3 + np.abs(Q[:, 0]) - .19) * 1.5) * .0065 * step(Q[:, 1], 1.36, 1.2), np.sin(Q[:, 0] * 40 + Q[:, 1] * 30) * .002); return Q + N * f[:, None]
    jc = lambda Q, N: mix(np.tile(hexc(0x211e2a), (len(Q), 1)), hexc(0x4a4458), np.clip(step(Q[:, 1], 1.21, 1.19) * (np.abs(Q[:, 0]) < .17) + step(Q[:, 1], 1.085, 1.07) * (np.abs(Q[:, 0]) > .17), 0, 1) * .9)
    m.cloth((y > 1.165) & (y < 1.475) & (arm < 2) & (h.w('head') < .25) | ((arm > .5) & (y > 1.045) & (y < 1.475)), lambda Q: np.where(np.abs(Q[:, 0]) > .17, .02, .021), 5, 3600, jc, -1., shape=jacket, cut=opening)
    a = np.linspace(-2.45, 2.45, 17)  # gola alta, aberta na frente
    for rr, yy, w in ((.074, 1.447, .016), (.083, 1.472, .015), (.088, 1.495, .011)): m.tube([[np.sin(t) * rr, yy + .010 * np.cos(t), .012 + np.cos(t) * rr * .86] for t in a], w, 0x2b2735, 'chest', 6, .6, -.9, up=Y)
    for s in (-1, 1):
        m.tube([[s * .062, 1.425, -.092], [s * .075, 1.33, -.142], [s * .083, 1.25, -.140], [s * .088, 1.19, -.118]], .0045, LIGHT, 'chest', 5)  # ziper
        m.tube([[s * .125, 1.40, .060], [s * .140, 1.32, .078], [s * .120, 1.22, .078]], .0045, PURPLE, 'chest', 5, glow=1.)
        m.tube([[s * .205, 1.35, -.075], [s * .226, 1.27, -.074]], .0045, PURPLE, f'arm{"L" if s < 0 else "R"}U', 5, glow=1.)
    stamp(m, .165, (0, 1.33, 0), (0, .08, 1), PURPLE, 1.); m.box((.15, .010, .004), (0, 1.228, .121), CYAN, 'chest', rx(-.1), glow=1.); m.box((.07, .008, .004), (.025, 1.212, .119), CYAN, 'chest', rx(-.1), glow=1.)
    for s in (-1, 1): stamp(m, .092, (s * .19, 1.335, -.02), (s, .12, 0), PURPLE, 1.)
    m.tube([[np.sin(t) * .052, 1.452 - .012 * np.cos(t + np.pi), -.018 + np.cos(t) * .05] for t in np.linspace(0, 2 * np.pi, 15)], .0075, BLACK, 'head', 6, glow=-.8, up=Y)
    m.box((.012, .02, .006), (0, 1.432, -.079), LIGHT, 'chest', rz(.78))

    # cinto, bolsas, corrente, tiras
    m.cloth((arm < .3) & (y > .955) & (y < 1.02), .017, 1, 500, 0x3a2a22, -.6); m.box((.052, .04, .012), (0, .988, -.137), LIGHT, 'hips')
    for x, z, w, c, t in ((-.145, .03, .06, 0x4a3327, -1.25), (-.12, .085, .062, 0x4a3327, -.75), (.15, .02, .058, 0x4a3327, 1.3), (.125, .085, .06, 0x3c2b3f, .75)):
        m.box((w, .085, .04), (x * 1.1, .955, z * 1.08), c, 'hips', ry(t), (.94, .92)); m.box((w * 1.05, .03, .045), (x * 1.11, .988, z * 1.09), hexc(c) * 1.35, 'hips', ry(t), (.96, .9))
    m.box((.034, .10, .026), (.130, .955, -.085), BLACK, 'hips', ry(.75)); m.box((.018, .055, .006), (.1405, .962, -.0965), CYAN, 'hips', ry(.75), glow=1.)
    for i in range(16): t = i / 15; m.box((.013, .008, .005), (.135 - .14 * t, .945 - .062 * np.sin(np.pi * t), -.118 - .030 * np.sin(np.pi * t)), LIGHT, 'hips', rz(.9 if i % 2 else -.5))
    for S, s in (('L', -1), ('R', 1)):
        L = h.w('leg' + S + 'U') > .5
        for a, b in ((.715, .75), (.625, .655)): m.cloth(L & (y > a - .012) & (y < b + .012), .040, 1, 300, 0x5a4234, -.4)
        k = h.joint[f'leg{S}L']; hp = (h.joint[f'leg{S}U'] + k) / 2
        m.box((.035, .20, .085), (hp[0] + s * .098, .69, hp[2] + .01), BLACK, f'leg{S}U', rz(s * .05), (.95, .9), -.6); m.box((.006, .10, .014), (hp[0] + s * .118, .70, hp[2] - .012), PURPLE, f'leg{S}U', rz(s * .05), glow=1.)
        m.ball(.066, (k[0], k[1] - .008, k[2] - .044), 0x3b3150 if s > 0 else GRAPH, f'leg{S}L', (.88, 1.15, .55), 10, -.9); m.box((.062, .075, .02), (k[0], k[1] - .004, k[2] - .078), 0x4b3a70 if s > 0 else 0x4a4658, f'leg{S}L', None, (.75, .7), -.9)
        m.box((.02, .034, .006), (k[0], k[1] - .004, k[2] - .0895), PURPLE if s > 0 else LIGHT, f'leg{S}L', rz(.5), glow=1. if s > 0 else 0.)
        f = h.joint['foot' + S]
        for j in range(4): m.box((.05 - j * .004, .006, .006), (f[0], .145 - j * .026, f[2] - .062 - j * .020), PURPLE, 'foot' + S if j else f'leg{S}L', rx(-.6), glow=.8)
        hd = h.joint['hand' + S]; m.tube([[hd[0] + np.cos(t) * .036, hd[1] + .025, hd[2] + np.sin(t) * .036] for t in np.linspace(0, 6.283, 13)], .012, BLACK, f'arm{S}L', 6, glow=-.7, up=Y)
        m.box((.012, .028, .036), (hd[0] + s * .046, hd[1] + .025, hd[2]), CYAN if s > 0 else PURPLE, f'arm{S}L', glow=1.)
        m.tube([[s * .077, 1.583, -.028], [s * .078, 1.545, -.030], [s * .078, 1.52, -.03]], [.0025, .004, .001], LIGHT, 'head', 5)

    # cabelo
    base = np.array([0, 1.715, .062]); d, b = hexc(0x18121f), hexc(0x7a2bd0)
    z = P[:, 2]; line = np.interp(z, [-.17, -.125, -.08, -.045, .0, .03, .06, .1], [1.70, 1.690, 1.655, 1.636, 1.638, 1.585, 1.55, 1.54])
    phi = lambda Q: np.arctan2(Q[:, 0], (Q[:, 1] - base[1]) * 1.0 + (base[2] - Q[:, 2]) * .35)
    LZ, LY = [-.17, -.125, -.08, -.05, .0, .03, .06, .1], [1.70, 1.690, 1.650, 1.630, 1.634, 1.585, 1.55, 1.54]
    m.cloth((h.w('head') > .5) & (y > line - .03), .011, 2, 2400, lambda Q, N: mix(np.tile(d, (len(Q), 1)), b, np.clip(np.sin(np.arctan2(Q[:, 0], Q[:, 2] - .10) * 23) * 1.4 - .8, 0, 1) * .5), -.55,
            shape=lambda Q, N: Q + N * (.0022 * np.sin(np.arctan2(Q[:, 0], Q[:, 2] - .10) * 46))[:, None], cut=lambda Q: Q[:, 1] - np.interp(Q[:, 2], LZ, LY))
    m.tube([[np.cos(t) * .022, base[1] + .008 + np.sin(t) * .022, base[2] + .022] for t in np.linspace(0, 6.283, 11)], .010, PURPLE, 'pony', 6, glow=.8)
    m.ball(.026, base + [0, .004, .012], 0x18121f, 'head', n=8)
    strands(m, r, base + [0, .006, .018], 56, .27, .085, 0x18121f, 0x9a35f0, 'pony', .0115, part=.6)
    for s in (-1, 1):
        for i in range(8):
            q = i / 7; o = r.uniform(-.004, .004, 3); L = [.20, .15, .235, .12, .18, .10, .21, .14][i]; x0 = .004 + q * .030
            p = np.array([[s * x0, 1.726 - q * .004, -.100 + q * .012], [s * (.030 + q * .022), 1.712 - q * .01, -.140 + q * .022], [s * (.060 + q * .012), 1.672 - q * .01, -.142 + q * .030], [s * (.078 + q * .006), 1.672 - L * .42, -.122 + q * .032], [s * (.082 + q * .004), 1.672 - L * .75, -.105 + q * .03], [s * (.076 + q * .008), 1.672 - L, -.100 + q * .03]]) + o
            t = np.linspace(0, 5, 12); p = np.array([[np.interp(u, range(6), p[:, k]) for k in range(3)] for u in t]); p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
            pu = i % 3 == 1; m.tube(p, .0075 * r.uniform(.7, 1.15) * np.array([.6, 1, 1.2, 1.25, 1.2, 1.1, 1, .9, .75, .55, .3, .04]), lambda Q, N, pu=pu: mix(np.tile(d, (len(Q), 1)), hexc(0x9a35f0), step(1.72 - Q[:, 1], .02 if pu else .07, .09 if pu else .22)), 'head', 5, .5, .18 if pu else 0.)
    rifle(m, (0, 1.2, -.3)); m.save(OUT + '/heroine', {'pony': base + [0, .006, .018], 'gun': [0, 1.2, -.3]})


CHARS = {'heroine': heroine}
if __name__ == '__main__':
    import actors; CHARS |= actors.CHARS
    for n in sys.argv[1:] or CHARS: CHARS[n]()
