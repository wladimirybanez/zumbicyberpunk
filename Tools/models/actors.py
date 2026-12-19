"""Aliado, infectados e chefes. Mesma base humana, roupas e deformacoes diferentes."""
import numpy as np
from human import Human, B
from sew import Model, hexc
from build import OUT, X, Y, Z, PURPLE, CYAN, BLACK, GRAPH, LIGHT, rx, ry, rz, step, mix, noise, soles, rifle, eyes, strands, stamp


def flat(c): return lambda Q, N: np.tile(hexc(c), (len(Q), 1))
def sets(h): return dict(arm=h.w('armLU', 'armLL', 'handL', 'armRU', 'armRL', 'handR'), leg=h.w('legLU', 'legLL', 'legRU', 'legRL'), foot=h.w('footL', 'footR'), hand=h.w('handL', 'handR'), head=h.w('head'), y=h.P[:, 1])


def ally():
    h = Human({'caucasian-male-young': 1, 'universal-male-young-averagemuscle-averageweight': 1}, 1.80); m = Model(h); q = sets(h); y, arm, foot, hand = q['y'], q['arm'], q['foot'], q['hand']; J = h.joint
    top = J['head'][1]; hip = J['legLU'][1]; knee = J['legLL'][1]; eye = h.eyes['L'][1]
    m.cloth((q['leg'] + h.w('hips', 'chest') > .5) & (y > .14) & (y < hip + .14) & (arm < .3) & (foot < .5), lambda Q: .012 + .012 * step(Q[:, 1], knee, knee - .15), 2, 420, lambda Q, N: mix(flat(0x28303e)(Q, N), hexc(0x3a4558), np.clip(noise(Q, 40), 0, 1)))
    m.cloth((foot > .3) | ((h.w('legLL', 'legRL') > .3) & (y < .28)), .02, 20, 200, flat(0x1a1c24), -.6); soles(m, h, 0x4a4f5c, 0.)
    m.cloth((hand < .6) & (h.w('head') < .4) & (y > hip + .05) & (y < top + .06) , lambda Q: .024 + .0 * Q[:, 0], 4, 620, lambda Q, N: mix(flat(0x2f4254)(Q, N), hexc(0x496274), np.clip(noise(Q, 30), 0, 1)), -.35)
    m.cloth(hand > .35, .004, 0, 150, flat(0x15171e)); m.cloth((q['head'] > .3), .0, 0, 160, flat(0xa8775a))
    c = np.array([0, eye + .01, -.02])  # capuz
    m.cloth(q['head'] > .25, .032, 8, 300, flat(0x2a3b4c), cut=lambda Q: np.maximum(Q[:, 2] + .085, np.abs(Q[:, 0]) - .078))
    f = h.eyes['L'][2]; m.box((.15, .05, .05), (0, eye + .002, f - .012), BLACK, 'head', None, (.94, .9), -.9); m.box((.125, .014, .006), (0, eye + .004, f - .040), CYAN, 'head', glow=1.)
    m.box((.11, .075, .06), (0, eye - .07, f - .012), 0x20242e, 'head', None, (1.15, 1.1), -.5); m.box((.05, .02, .01), (0, eye - .07, f - .046), CYAN, 'head', glow=.6)
    ch = J['chest'][1]; m.box((.28, .33, .13), (0, ch + .27, .155), 0x23262f, 'chest', None, (.88, .85), -.5); m.box((.2, .05, .15), (0, ch + .44, .15), 0x383d4a, 'chest', None, (.9, .9))
    m.box((.14, .022, .01), (0, ch + .30, .222), CYAN, 'chest', glow=1.); m.box((.05, .05, .01), (0, ch + .21, .222), CYAN, 'chest', rz(.78), glow=.7)
    for s, S in ((-1, 'L'), (1, 'R')):
        a = J[f'arm{S}U']; m.ball(.088, a + [s * .018, .012, 0], 0x39465a, f'arm{S}U', (1, .85, 1.05), 8, -.8); m.box((.012, .05, .05), a + [s * .105, .0, 0], CYAN, f'arm{S}U', glow=.9)
        k = J[f'leg{S}L']; m.ball(.065, k + [0, 0, -.045], 0x39465a, f'leg{S}L', (.9, 1.2, .6), 7, -.8); m.box((.05, .09, .05), (s * .15, hip + .06, .02), 0x3a2d27, 'hips')
    g = (0, J['chest'][1] + .22, -.3); rifle(m, g, 1.05, CYAN, CYAN); m.save(OUT + '/ally', {'gun': g})


def infected(name, sex, shirt, pants, seed, hair=None):
    t = {'caucasian-male-young': 1, 'universal-male-young-minmuscle-minweight': .55} if sex == 'm' else {'caucasian-female-young': 1}
    h = Human(t, 1.76 if sex == 'm' else 1.66, jaw=.28, curl=.55); m = Model(h); q = sets(h); y, arm, foot, hand = q['y'], q['arm'], q['foot'], q['hand']; J = h.joint
    hip, knee, top, eye = J['legLU'][1], J['legLL'][1], J['head'][1], h.eyes['L'][1]; R, D, K = hexc(0xa3c070), hexc(0x5c7440), hexc(0x6a2026); f = h.eyes['L'][2]
    def skin(Q, N):
        c = mix(np.tile(R, (len(Q), 1)), D, np.clip(noise(Q, 26, seed) * .9 + .2, 0, 1) * .75)
        c = mix(c, K, np.clip(noise(Q, 17, seed + 3) * 2.2 - 1.0, 0, 1) * .8)
        hd = Q[:, 1] > top; e = np.minimum(((np.abs(Q[:, 0]) - .031) / .021) ** 2 + ((Q[:, 1] - eye) / .019) ** 2, 9); c = mix(c, hexc(0x20160f), np.clip(1.5 - e, 0, 1) * .9 * hd * (Q[:, 2] < -.06))
        return mix(c, hexc(0x5a1218), np.exp(-((Q[:, 0] / .034) ** 2 + ((Q[:, 1] - eye + .078) / .032) ** 2)) * (Q[:, 2] < -.07) * hd)
    m.cloth(q['head'] > .3, 0, 0, 240, skin); m.cloth((hand < .5) & (q['head'] < .6) & (y > hip) & (y < top + .08) & ((arm > .4) | (y < hip + .25) | (y > top - .14)), 0, 0, 150, skin); m.cloth(hand > .3, .002, 0, 90, skin)
    m.cloth((y < knee + .16) & (arm < .3), 0, 1, 150, lambda Q, N: np.where((Q[:, 0] > 0)[:, None], flat(0x25222a)(Q, N), skin(Q, N)) if sex == 'm' else skin(Q, N))
    P = h.P; rag = lambda Q, lo, amp, s=0.: Q[:, 1] - lo - amp * np.sin(np.arctan2(Q[:, 2], Q[:, 0] * 1.0) * 5 + s) - amp * .6 * np.sin(Q[:, 0] * 70 + s)
    dirty = lambda col: (lambda Q, N: mix(mix(flat(col)(Q, N), hexc(col) * .45, np.clip(noise(Q, 22, seed) + .2, 0, 1)), K, np.clip(noise(Q, 13, seed + 1) * 2.2 - .9, 0, 1) * .9))
    cutS = lambda Q: np.where(np.abs(Q[:, 0]) > J['armRU'][0] + .02, Q[:, 1] - J['armLL'][1] - (.12 if sex == 'f' else .03) * np.sign(Q[:, 0] + .01) - .02 * np.sin(Q[:, 2] * 90), np.minimum(rag(Q, hip + (.06 if sex == 'm' else .12), .035), ((Q[:, 0] - .05) / .05) ** 2 + ((Q[:, 1] - J['chest'][1] - .14) / .075) ** 2 + (Q[:, 2] > 0) * 9 - 1))
    m.cloth((hand < .4) & (q['head'] < .35) & (y > hip - .05) & (y < top + .02), .016, 3, 200, dirty(shirt), cut=cutS)
    m.cloth((q['leg'] + h.w('hips') > .5) & (y > .05) & (y < hip + .11) & (arm < .3) & (foot < .5), .014, 2, 170, dirty(pants), cut=lambda Q: rag(Q, np.where(Q[:, 0] > 0, .12, knee - .08) if sex == 'm' else np.full(len(Q), knee + .08), .03, 1.))
    for s in (-1, 1): e = h.eyes['L'] * [-s, 1, 1]; m.ball(.0165, e + [0, 0, -.012], 0xff5a2c, 'head', n=6, glow=1.)
    if hair == 'long':
        r = np.random.default_rng(seed)
        for i in range(14):
            a = -2.2 + 4.4 * i / 13; s0 = np.array([np.sin(a) * .05, 1.66, .0 + np.cos(a) * .05]); e = np.array([np.sin(a) * .115, 1.66 - r.uniform(.22, .40), .0 + np.cos(a) * .10])
            m.tube([s0, (s0 + e) / 2 + [np.sin(a) * .045, .07, np.cos(a) * .045], e], [.022, .024, .003], hexc(0x2b241f) * r.uniform(.7, 1.3), 'head', 4, .5)
    else: m.cloth((q['head'] > .5) & (y > eye + .035), .008, 1, 90, lambda Q, N: mix(flat(0x2a2420)(Q, N), D, np.clip(noise(Q, 40, seed) * 2, 0, 1)))
    m.save(OUT + '/' + name)


def spike(m, at, d, L, r, col, bone, glow=0., n=5): at, d = np.array(at, float), np.array(d, float); d /= np.linalg.norm(d); m.tube([at - d * .03, at + d * L * .5 + [0, L * .08, 0], at + d * L + [0, L * .22, 0]], [r, r * .6, .002], col, bone, n, glow=glow)


def flesh(h, base, dark, seed, vein=None, red=0x7a2226):
    def f(Q, N):
        c = mix(np.tile(hexc(base), (len(Q), 1)), hexc(dark), np.clip(noise(Q, 16, seed) * .9 + .25, 0, 1) * .8); c = mix(c, hexc(red), np.clip(noise(Q, 11, seed + 2) * 2.2 - .8, 0, 1) * .75)
        e = h.eyes['L']; d = ((np.abs(Q[:, 0]) - abs(e[0])) / .024) ** 2 + ((Q[:, 1] - e[1]) / .02) ** 2; return mix(c, hexc(0x180d0c), np.clip(1.6 - d, 0, 1) * (Q[:, 2] < -.06) * (Q[:, 1] > h.joint['head'][1]))
    return f


def bodyskin(m, q, tris, col, glow=0., low=-1):
    a = q['arm']; m.cloth((a < .75) & (q['y'] > low), 0, 0, int(tris * .66), col, glow); m.cloth(a > .3, 0, 0, int(tris * .34), col, glow)


def fire_eyes(m, h, col, r=.019):
    for s in (-1, 1): m.ball(r, h.eyes['L'] * [s * -1, 1, 1] + [0, 0, -.012], col, 'head', n=8, glow=1.)


def butcher():
    h = Human({'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': 1.25}, 1.74, jaw=.2, curl=.9); m = Model(h); q = sets(h); y = q['y']; J = h.joint; hip = J['legLU'][1]; ch = J['chest'][1]
    sk = flesh(h, 0xb7a487, 0x7d6a58, 1); bodyskin(m, q, 3000, sk, low=.3)
    m.cloth((q['leg'] + h.w('hips') > .5) & (y > .2) & (y < hip + .08) & (q['arm'] < .3), .02, 3, 500, flat(0x3a3340)); m.cloth((q['foot'] > .3) | ((h.w('legLL', 'legRL') > .3) & (y < .36)), .03, 18, 300, flat(0x241d1c), -.6); soles(m, h, 0x1a1618, 0.)
    m.cloth((q['arm'] < .25) & (q['head'] < .2) & (y > J['legLL'][1]) & (y < J['armLU'][1] + .02), .038, 6, 900, lambda Q, N: mix(mix(flat(0xc9bba5)(Q, N), hexc(0x8a7a66), np.clip(noise(Q, 12) + .1, 0, 1)), hexc(0x8a1218), np.clip(noise(Q, 9, 2.) * 2.4 - .1, 0, 1)), -.3,
            cut=lambda Q: np.minimum(np.where(Q[:, 2] < -.02, .2, -1.), np.where(Q[:, 1] > ch + .15, .19 - np.abs(Q[:, 0]) - (Q[:, 1] - ch - .15) * .25, .4)))
    m.cloth((q['arm'] < .3) & (y > hip + .06) & (y < hip + .13), .045, 1, 300, 0x3a2418, -.5)
    for s in (-1, 1): m.tube([[s * .12, ch + .36, -.16], [s * .13, J['armLU'][1] + .13, -.02], [s * .06, ch + .2, .19]], .016, 0x3a2418, 'chest', 6)
    m.box((.30, .13, .012), (0, h.eyes['L'][1] - .075, h.eyes['L'][2] - .055), 0x5d5a62, 'head', None, (1.1, 1), -.8)  # focinheira
    for i in range(5): m.box((.014, .12, .012), (-.06 + i * .03, h.eyes['L'][1] - .075, h.eyes['L'][2] - .064), 0x1a171c, 'head')
    H = J['handR'] + [0, -.07, 0]; m.tube([H + [0, .02, .16], H + [0, -.02, -.12]], .02, 0x3a2418, 'handR', 7); m.box((.028, .70, .34), H + [0, -.06, -.42], 0xa9adb8, 'handR', rx(1.15), (1, .9), -1.); m.box((.032, .70, .05), H + [0, -.215, -.49], 0x9a1c20, 'handR', rx(1.15)); m.box((.034, .06, .06), H + [0, .20, -.62], 0x15131c, 'handR', rx(1.15))
    fire_eyes(m, h, 0xff4a2c); m.save(OUT + '/boss_butcher')


def matriarch():
    h = Human({'caucasian-female-young': 1, 'universal-female-young-maxmuscle-averageweight': -.5}, 1.92, jaw=.5, curl=.15); m = Model(h); q = sets(h); y = q['y']; J = h.joint; r = np.random.default_rng(9); hip = J['legLU'][1]
    sk = flesh(h, 0xb9b3c4, 0x6d5f86, 3, red=0x4a2a5c); bodyskin(m, q, 2600, sk)
    m.cloth((q['arm'] < .3) & (q['head'] < .2) & (y > .25) & (y < J['armLU'][1] - .03), .03, 6, 900, lambda Q, N: mix(flat(0x2e2438)(Q, N), hexc(0x57406e), np.clip(noise(Q, 14), 0, 1)), cut=lambda Q: np.where(Q[:, 1] < hip, Q[:, 1] - .52 - .14 * np.sin(Q[:, 0] * 45 + Q[:, 2] * 30), .1))
    for i in range(34):
        a = r.uniform(-2.5, 2.5); s0 = np.array([np.sin(a) * .06, 1.90, np.cos(a) * .05 - .02]); L = r.uniform(.5, .95); e = s0 + [np.sin(a) * .12 + r.uniform(-.04, .04), -L, np.cos(a) * .10]
        m.tube([s0, s0 + [np.sin(a) * .07, -L * .2, np.cos(a) * .07], (s0 + e) / 2 + [np.sin(a) * .05, 0, np.cos(a) * .05], e], [.02, .028, .022, .003], hexc(0xd8d2e4) * r.uniform(.55, 1), 'head' if L < .6 else 'pony', 4, .5)
    for i in range(16):  # bolsas de esporos
        a = r.uniform(-1.4, 1.4); yy = r.uniform(J['chest'][1] - .05, J['armLU'][1]); R = r.uniform(.035, .075); p = [np.sin(a) * .15, yy, .02 + np.cos(a) * .11]; m.ball(R, p, 0x9dff5a, 'chest', n=8, glow=.85); m.ball(R * 1.12, np.array(p) - [0, R * .3, .01], 0x4f4468, 'chest', n=7)
    for s in (-1, 1):
        for i in range(3): d = np.array([s * (.7 + i * .1), .75 - i * .45, .55]); b = np.array([s * .06, J['armLU'][1] - .05 - i * .11, .10]); m.tube([b, b + d * .25, b + d * .5 + [0, .10, -.05], b + d * .72 + [0, -.04, -.28]], [.03, .026, .018, .002], 0x53406e, 'chest', 6, glow=-.6)
        for k in range(4): H = J['hand' + ('L' if s < 0 else 'R')]; spike(m, H + [0, -.15, -.03 + k * .02], (s * .05, -1, -.1), .17, .009, 0x1c1526, 'hand' + ('L' if s < 0 else 'R'))
    fire_eyes(m, h, 0xb6ff5a); m.save(OUT + '/boss_matriarch', {'pony': [0, 1.80, .0]})


def armored():
    h = Human({'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .8}, 1.86, jaw=.1, curl=1.); m = Model(h); q = sets(h); y = q['y']; J = h.joint; hip = J['legLU'][1]; ch = J['chest'][1]; St, Dk, Yl = 0x79808f, 0x3a3f4c, 0xf2b92c
    bodyskin(m, q, 1800, flesh(h, 0x8c9a78, 0x4f5d48, 5)); m.cloth((q['leg'] + h.w('hips') > .5) & (y < hip + .1) & (q['arm'] < .3), .018, 3, 500, flat(0x2a2a33)); m.cloth(q['foot'] > .3, .035, 16, 250, flat(0x2c303a), -.9); soles(m, h, 0x1a1a20, 0.)
    m.cloth((q['arm'] < .35) & (q['head'] < .2) & (y > ch - .02) & (y < J['armLU'][1] + .06), .05, 6, 500, flat(Dk), -1.)
    z = -.215; core = [0, ch + .20, z - .02]; m.ball(.085, core, 0xff6a2c, 'chest', (1, 1, .5), 12, 1.)
    m.tube([[np.cos(t) * .10, core[1] + np.sin(t) * .10, z - .03] for t in np.linspace(0, 6.283, 9)], .022, St, 'chest', 5, glow=-1.)
    for s in (-1, 1):
        S = 'L' if s < 0 else 'R'; m.box((.17, .30, .03), (s * .195, ch + .21, z + .02), St, 'chest', ry(s * .45), (1.1, 1), -1.); m.box((.15, .04, .034), (s * .195, ch + .10, z + .018), Yl, 'chest', ry(s * .45)); m.box((.16, .04, .034), (s * .195, ch + .31, z + .018), Yl, 'chest', ry(s * .45))
        a = J[f'arm{S}U']; m.box((.25, .06, .30), a + [s * .07, .12, 0], St, f'arm{S}U', rz(-s * .35), (.85, .85), -1.); m.box((.05, .20, .30), a + [s * .18, -.02, 0], Dk, f'arm{S}U', rz(-s * .12), (.9, .9), -1.)
        for j in range(3): spike(m, a + [s * (.02 + j * .06), .16 - j * .03, 0], (s * .4, 1, 0), .13, .022, 0xb9bec9, f'arm{S}U', -1.)
        w = J[f'arm{S}L']; m.box((.17, .24, .17), w + [0, -.14, 0], St, f'arm{S}L', None, (1.15, 1.15), -1.); m.box((.175, .04, .175), w + [0, -.20, 0], Yl, f'arm{S}L')
        k = J[f'leg{S}L']; m.box((.17, .26, .06), k + [0, -.10, -.09], St, f'leg{S}L', None, (1.1, 1), -1.); m.box((.17, .22, .05), k + [0, .22, -.12], Dk, f'leg{S}U', None, (1.1, 1), -1.)
    e = h.eyes['L']; m.cloth((q['head'] > .5) & (y > e[1] - .09), .03, 6, 260, flat(St), -1., cut=lambda Q: np.maximum(Q[:, 2] + .08, np.abs(Q[:, 1] - e[1]) - .022)); m.box((.05, .16, .30), (0, e[1] + .15, .0), Yl, 'head', None, (.5, .7))
    m.box((.46, .42, .05), (0, ch + .22, .21), Dk, 'chest', None, (.9, 1), -1.)
    for s in (-1, 1): m.tube([[s * .12, ch + .2, .24], [s * .12, ch + .48, .27], [s * .13, ch + .60, .25]], [.045, .045, .04], 0x55505c, 'chest', 8, glow=-.8); m.ball(.035, (s * .13, ch + .60, .25), 0xff6a2c, 'chest', n=7, glow=.9)
    fire_eyes(m, h, 0xff6a2c); m.save(OUT + '/boss_armored')


def alpha():
    h = Human({'caucasian-male-young': 1, 'universal-male-young-maxmuscle-maxweight': .25, 'universal-male-young-minmuscle-minweight': .3}, 1.82, jaw=.75, curl=.2); m = Model(h); q = sets(h); y = q['y']; J = h.joint; hip = J['legLU'][1]; ch = J['chest'][1]; r = np.random.default_rng(3)
    vein = lambda Q, N: np.clip(1 - np.abs(noise(Q, 15, 8.)) * 11, 0, 1) * (Q[:, 1] > .3) * .9
    bodyskin(m, q, 3600, lambda Q, N: mix(mix(flat(0x4a2a3c)(Q, N), hexc(0x1d1220), np.clip(noise(Q, 18) + .3, 0, 1)), hexc(0xff2d4e), vein(Q, N)), vein)
    m.cloth((q['leg'] + h.w('hips') > .5) & (y < hip + .07) & (y > .3) & (q['arm'] < .3), .012, 2, 400, flat(0x17131c), cut=lambda Q: Q[:, 1] - .52 - .05 * np.sin(Q[:, 0] * 60 + Q[:, 2] * 40))
    for i in range(8): yy = ch - .05 + i * .065; spike(m, (0, yy, .10 + .03 * np.sin(i / 7 * 3.1)), (0, .5, 1), .16 + .12 * np.sin(i / 7 * 3.14), .026, 0x1a1119, 'chest'); m.ball(.018, (0, yy, .12), 0xff2d4e, 'chest', n=6, glow=1.)
    for s in (-1, 1):
        S = 'L' if s < 0 else 'R'
        for k in range(4): spike(m, J['hand' + S] + [0, -.12, -.045 + k * .026], (s * .08, -1, -.25), .34, .014, 0xd9cfd8, 'hand' + S, -1.)
        for k in range(3): spike(m, J[f'arm{S}U'] + [s * .05, .05 - k * .03, .03], (s * (.6 + k * .3), 1 - k * .3, .4), .22, .024, 0x1a1119, f'arm{S}U')
        spike(m, J[f'arm{S}L'] + [0, 0, .04], (s * .2, .2, 1), .26, .022, 0xd9cfd8, f'arm{S}L', -1.)
        e = h.eyes['L'] * [-s, 1, 1]; m.ball(.012, e + [s * .018, .032, -.006], 0xff2d4e, 'head', n=6, glow=1.); spike(m, [s * .06, e[1] + .07, -.02], (s * .5, 1, .5), .20, .02, 0x1a1119, 'head')
    fire_eyes(m, h, 0xff2d4e, .021); m.save(OUT + '/boss_alpha')


CHARS = dict(ally=ally, zombie_m=lambda: infected('zombie_m', 'm', 0x8d8371, 0x3c4152, 1), zombie_f=lambda: infected('zombie_f', 'f', 0x8c5560, 0x4a4456, 5, 'long'), butcher=butcher, matriarch=matriarch, armored=armored, alpha=alpha)
