"""Animazioni scritte posa per posa. Ogni posa dice dove stanno bacino, busto, piedi, mani e lama; le ossa si ricavano da lì.
Spazio: metri, fronte -Y, z in alto, destra del personaggio = -X. Angoli in gradi. 30 fotogrammi al secondo, tutto sul posto."""
import math
import numpy as np
from geo import norm, V, liscio
FPS = 30
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(p):
    """(avanti, di lato verso la sinistra, gira verso la sinistra) in gradi."""
    a, l, g = np.radians(p); return rz(g) @ rx(a) @ ry(l)
def asse(v, a): v = norm(np.asarray(v, float)); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def porta(a, b):
    """Rotazione minima da a verso b."""
    a, b = norm(a), norm(b); c = a @ b; x = np.cross(a, b); s = np.linalg.norm(x)
    if s < 1e-7: return np.eye(3) if c > 0 else asse(np.cross(a, V(.3, .5, .8)), math.pi)
    return asse(x, math.atan2(s, c))
def terna(x, y): x = norm(x); z = norm(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], 1)

BASE = dict(bac=(0, 0, -.02), bacr=(0, 0, 0), bus=(0, 0, 0), tes=(0, 0, 0), pl=(.17, -.03, 0), pla=(0, 18), pr=(-.17, -.03, 0), pra=(0, -18), ml=(.36, -.08, .93), md=(-.37, -.08, .94), lama=(-.15, -.75, -.65), pugno=1.0, gl=(.35, -1, 0), gr=(-.35, -1, 0), gol=(.8, .6, -.4), gor=(-.8, .6, -.4), sl=0, sd=0, filo=(0, 0, 0))
class Scheletro:
    def __init__(s, ossa, rot):       # ossa: nome -> (padre, testa, coda); rot: nome -> matrice di riposo 3x3
        s.o, s.r = ossa, rot; s.ordine = []
        def giu(p):
            for n, (q, *_) in ossa.items():
                if q == p: s.ordine.append(n); giu(n)
        giu(None); H = lambda n: s.o[n][1]
        s.k = 'hand_l' in ossa; dm = norm(H('middle_01_l') - H('hand_l')); lat = norm(H('index_01_l') - H('pinky_01_l')); lat = norm(lat - dm * (lat @ dm)); s.mano = {'l': (lat, dm), 'r': (lat * V(-1, 1, 1), dm * V(-1, 1, 1))}
        s.pal = {k: norm(H('middle_01_' + k) - H('hand_' + k)) for k in 'lr'}
    def risolvi(s, p):
        """Ritorna D (rotazione globale rispetto al riposo) per osso e lo spostamento del bacino."""
        o = s.o; H = lambda n: o[n][1]; D = {}; P = {}; I = np.eye(3); D['Root'] = I; P['Root'] = H('Root'); Rb = eul(p['bacr']); D['pelvis'] = Rb; P['pelvis'] = H('pelvis') + np.array(p['bac'], float)
        def testa(n): q = o[n][0]; P[n] = P[q] + D[q] @ (H(n) - H(q)); return P[n]
        for i, n in enumerate(('spine_01', 'spine_02', 'spine_03')): testa(n); D[n] = Rb @ eul(np.array(p['bus'], float) * (i + 1) / 3)
        Rt = D['spine_03']; testa('neck_01'); Rg = eul(p['tes']); D['neck_01'] = rz(math.radians(p['tes'][2] * .4)) @ eul((p['tes'][0] * .3, p['tes'][1] * .4, 0)) @ asse(V(1, 0, 0), 0) @ s.meta(Rt, .5); testa('head'); D['head'] = Rg if True else Rt
        # gambe: p[pl] = punto sotto la pianta anteriore; pla = (tallone alzato, verso di fuori)
        for k, lato in (('l', 1), ('r', -1)):
            pal, gir = p['p' + k + 'a']; b0 = H('ball_' + k) * V(1, 1, 0); g0 = math.atan2(*(H('ball_' + k) - H('foot_' + k))[:2] * V(1, -1)); F = rz(math.radians(gir) - g0) @ rx(math.radians(pal)); an = np.array(p['p' + k], float) + F @ (H('foot_' + k) - b0); 
            n1, n2, n3 = 'thigh_' + k, 'calf_' + k, 'foot_' + k; a = testa(n1); L1, L2 = np.linalg.norm(H(n2) - H(n1)), np.linalg.norm(H(n3) - H(n2)); polo = rz(math.radians(gir * .7)) @ V(0, -1, 0) + Rb @ V(0, -.4, 0)
            D[n1], D[n2] = s.due(H(n1), H(n2), H(n3), a, an, polo, V(0, -1, 0)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); D[n3] = F; testa('ball_' + k); D['ball_' + k] = rz(math.radians(gir) - g0) @ rx(math.radians(min(pal, 0) if pal < 0 else pal * .25))
        # braccia
        for k, seg in (('l', 1), ('r', -1)):
            t = np.array(p['ml' if k == 'l' else 'md'], float); cl = 'clavicle_' + k; c = testa(cl); sp0 = c + Rt @ (H('upperarm_' + k) - H(cl)); v = norm(Rt.T @ (t - sp0)); al = np.clip(v[2] * .5 + .25, -.12, .7) * .55; av = np.clip(-v[1] - .3, -.6, .7) * .30 + np.clip(-v[0] * seg, 0, 1) * .35
            D[cl] = Rt @ ry(-seg * al) @ rz(-seg * av); a = testa('upperarm_' + k); n1, n2, n3 = 'upperarm_' + k, 'lowerarm_' + k, 'hand_' + k; polo = Rt @ np.array(p['go' + k], float)
            e0 = norm(np.cross(H(n2) - H(n1), H(n3) - H(n2))); D[n1], D[n2] = s.due(H(n1), H(n2), H(n3), a, t, polo, V(seg * .2, 1, -.15)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); av0 = norm(D[n2] @ (H(n3) - H(n2))); lat, dm = s.mano[k]
            if k == 'r':
                y = norm(np.array(p['lama'], float)); f = np.array(p['filo'], float); d = av0 if np.linalg.norm(f) < .1 else f
                if np.linalg.norm(f) >= .1: d = norm(f) * 1.0 + av0 * .35
                Dm = terna(y, d) @ terna(lat, dm).T
            else: Dm = D[n2] @ s.sinistra(p)
            # metà della torsione del polso la fa l'avambraccio
            Q = Dm @ D[n2].T; ax, an = angolo_asse(Q); tw = ax * an @ av0 if np.ndim(ax) else 0; tw = float(np.dot(ax * an, av0)); D[n2] = asse(av0, np.clip(tw, -2.4, 2.4) * .55) @ D[n2]; D[n3] = Dm
            for dito, ch in (('index', (62, 78, 45)), ('middle', (70, 82, 48)), ('ring', (74, 84, 48)), ('pinky', (76, 84, 46)), ('thumb', (28, 38, 46))):
                g = p['pugno'] if k == 'l' else 1.0; R = D[n3]; ax0 = lat * (-1 if k == 'l' else 1)
                for i in (1, 2, 3):
                    n = f'{dito}_0{i}_{k}'; P[n] = P[o[n][0]] + D[o[n][0]] @ (H(n) - H(o[n][0])); q = math.radians(ch[i-1] * (g if k == 'l' else (.92 if dito != 'thumb' else 1)))
                    if dito == 'thumb': a_ = norm(dm * (1 if k == 'l' else -1) * .8 + ax0 * .55)
                    else: a_ = ax0
                    R = R @ asse(a_, q); D[n] = R
        for n in s.ordine:
            if n not in D: D[n] = D[o[n][0]]
        return D, np.array(p['bac'], float)
    def sinistra(s, p): return np.eye(3)
    @staticmethod
    def meta(R, k): ax, an = angolo_asse(R); return asse(ax, an * k)
    @staticmethod
    def due(h1, h2, h3, a, t, polo, pol0):
        """Due ossa verso un punto: rotazioni globali di braccio e avambraccio (o coscia e polpaccio)."""
        L1, L2 = np.linalg.norm(h2 - h1), np.linalg.norm(h3 - h2); d = t - a; L = np.clip(np.linalg.norm(d), abs(L1 - L2) * 1.05 + .02, (L1 + L2) * .9985); d = norm(d); c = np.clip((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1); pn = polo - d * (polo @ d); pn = norm(pn); g = a + d * L1 * c + pn * L1 * math.sqrt(1 - c * c); f = a + d * L
        n1 = np.cross(d, pn); r0 = norm(h2 - h1); r1 = norm(h3 - h2); d0 = norm(h3 - h1); p0 = (h2 - h1) - d0 * ((h2 - h1) @ d0)
        if np.linalg.norm(p0) < .02 or norm(p0) @ pol0 < .2: p0 = pol0 - d0 * (pol0 @ d0)
        n0 = np.cross(d0, norm(p0)); m = lambda x, n: np.stack([norm(x), norm(n - norm(x) * (n @ norm(x))), np.cross(norm(x), norm(n - norm(x) * (n @ norm(x))))], 1); return m(g - a, n1) @ m(r0, n0).T, m(f - g, n1) @ m(r1, n0).T
def angolo_asse(R):
    a = math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)); v = V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]); return (norm(v) if np.linalg.norm(v) > 1e-8 else V(0, 0, 1)), a

def pchip(t, T, Y, ciclo=False):
    T, Y = np.asarray(T, float), np.asarray(Y, float)
    if len(T) == 1: return Y[0]
    if ciclo: n = len(T) - 1; D_ = T[-1] - T[0]; T = np.r_[T[-2] - D_, T, T[1] + D_]; Y = np.vstack([Y[-2], Y, Y[1]])
    h = np.diff(T)[:, None]; s = np.diff(Y, axis=0) / h; m = np.zeros_like(Y); w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]; ok = s[:-1] * s[1:] > 0
    with np.errstate(divide='ignore', invalid='ignore'): m[1:-1] = np.where(ok, (w1 + w2) / (w1 / s[:-1] + w2 / s[1:]), 0)
    if ciclo: m[1:-1] = np.where(ok, m[1:-1], 0)
    i = int(np.clip(np.searchsorted(T, t) - 1, 0, len(T) - 2)); u = (t - T[i]) / h[i, 0]; a, b, c, d = 2*u**3 - 3*u**2 + 1, u**3 - 2*u**2 + u, -2*u**3 + 3*u**2, u**3 - u**2; return a * Y[i] + b * h[i, 0] * m[i] + c * Y[i+1] + d * h[i, 0] * m[i+1]
class Mossa:
    """Lista di (istante 0..1, {parametri}). Un parametro non scritto resta com'era nella posa prima."""
    def __init__(s, nome, durata, pose, ciclo=False, extra=None, eventi=()):
        s.nome, s.durata, s.ciclo, s.extra, s.eventi = nome, durata, ciclo, extra, list(eventi); s.can = {}; ora = {k: np.atleast_1d(np.array(v, float)) for k, v in BASE.items()}; s.T = []
        for i, (t, d) in enumerate(pose):
            for k, v in d.items():
                if k not in BASE: raise KeyError(k)
                ora[k] = np.atleast_1d(np.array(v, float))
                if k == 'lama': ora[k] = norm(ora[k])
            for k, v in ora.items(): s.can.setdefault(k, []).append(v.copy())
            s.T.append(t)
        if ciclo: s.T.append(1.0); [l.append(l[0].copy()) for l in s.can.values()]
        s.n = max(2, int(round(durata * FPS)) + 1)
    def posa(s, u):
        p = {k: pchip(u, s.T, np.array(l), s.ciclo) for k, l in s.can.items()}; p['pugno'] = float(p['pugno'][0])
        if s.extra: s.extra(p, u)
        return p

G = dict(  # guardia di partenza e arrivo di ogni colpo: ginocchia piegate, lama davanti, sinistra raccolta
    bac=(0, .02, -.085), bacr=(6, 0, -14), bus=(8, 0, -10), tes=(4, 0, 0), pl=(.17, -.24, 0), pla=(0, 8), pr=(-.20, .20, 0), pra=(8, -42), md=(-.30, -.34, 1.10), lama=(.25, -.75, .62), ml=(.26, -.30, 1.16), gor=(-.7, .5, -.7), gol=(.7, .5, -.7), pugno=1)
def T(u, **k): return (u, k)
def con(d, **k): return {**d, **k}

def ciclo_piede(u, appoggio, davanti, dietro, alza, larg, seg, calcio=.0, tallone=55, punta=-14):
    """Traiettoria della pianta: in appoggio va indietro a velocità costante, poi si stacca, si raccoglie e torna avanti."""
    u = u % 1
    if u < appoggio: q = u / appoggio; y = davanti + (dietro - davanti) * q; return (seg * larg, y, 0.0), (np.interp(q, [0, .25, .55, 1], [punta * .4, 0, 0, tallone * .55]))
    q = (u - appoggio) / (1 - appoggio); y = np.interp(q, [0, .10, .25, .40, .55, .70, .85, .95, 1], [dietro, dietro + .10 * (dietro - davanti), dietro * .92, dietro * .38, davanti * .30, davanti * .95, davanti * 1.22, davanti * 1.10, davanti]); z = np.interp(q, [0, .10, .25, .40, .55, .70, .85, 1], [0, alza * .30, alza * .85 + calcio, alza + calcio * .6, alza * .90, alza * .62, alza * .28, 0]); return (seg * larg * (1 - .25 * math.sin(math.pi * q)), y, z), np.interp(q, [0, .12, .3, .5, .72, .9, 1], [tallone * .55, tallone, tallone * 1.35, tallone * .9, 12, punta, punta * .4])
def corsa(p, u):
    app = .135 / .70; dv, dt = -.36, -.36 + 6.2 * .135 * 1.0; a = 2 * math.pi * u
    for k, f, s in (('l', 0, 1), ('r', .5, -1)): (p['p' + k], pal) = ciclo_piede(u + f, app, dv, dt, .26, .085, s, .12); p['p' + k + 'a'] = np.array([pal, 4 * s])
    f = 2 * a - 2 * math.pi * app; p['bac'] = V(.012 * math.cos(a - app * math.pi), 0, -.055 - .040 * math.cos(f)); g = math.cos(a - .15); p['bacr'] = V(9, 3 * math.sin(a), 11 * g); p['bus'] = V(9 + 2 * math.cos(f), -3 * math.sin(a), -26 * g); p['tes'] = V(2 - 1.5 * math.cos(f), 0, 1.5 * g)
    q = math.cos(a - .10); p['ml'] = V(.27 - .07 * max(0, -q), -.06 + .34 * q, 1.12 + .10 * abs(q) + .05 * -q); p['gol'] = V(.5, 1, -.35); q = -q * .55; p['md'] = V(-.34, .02 + .24 * q, .985 + .05 * abs(q)); p['gor'] = V(-.6, 1, -.3); p['lama'] = norm(V(-.22 + .05 * q, .80, .10 + .16 * q))
def passo(p, u):
    a = 2 * math.pi * u; app = .60; dv, dt = -.36, .42
    for k, f, s in (('l', 0, 1), ('r', .5, -1)): (p['p' + k], pal) = ciclo_piede(u + f, app, dv, dt, .10, .10, s, .03, 42, -18); p['p' + k + 'a'] = np.array([pal, 8 * s])
    f = 2 * a; p['bac'] = V(.022 * math.sin(a + .2), 0, -.045 - .016 * math.cos(f - .5)); g = math.cos(a); p['bacr'] = V(3, -3 * math.sin(a), 7 * g); p['bus'] = V(2, 3 * math.sin(a), -13 * g); p['tes'] = V(1, 0, 0); p['ml'] = V(.33, -.04 + .20 * g, .93 + .03 * abs(g)); p['md'] = V(-.37, .0 - .12 * g, .955); p['lama'] = norm(V(-.42, -.62 - .05 * g, -.58)); p['gol'] = V(.6, 1, -.2); p['gor'] = V(-.7, .8, -.2)
def respiro(k=1., per=1):
    def f(p, u):
        s = math.sin(2 * math.pi * u * per); p['bac'] = p['bac'] + V(.010 * math.sin(2 * math.pi * u), 0, .006 * s * k); p['bus'] = p['bus'] + V(-1.4 * s * k, 0, .8 * math.sin(2 * math.pi * u + 1)); p['ml'] = p['ml'] + V(.006 * s, 0, .010 * s * k); p['md'] = p['md'] + V(-.006 * s, 0, .010 * s * k); p['tes'] = p['tes'] + V(.8 * s, 0, 2.2 * math.sin(2 * math.pi * u + 2))
    return f
def giro(p, u):
    """Rotazione della tempesta: due giri interi, il bacino guida, i piedi si spostano su un cerchio piccolo."""
    a = np.interp(u, [0, .16, .27, .54, .81, .92, 1], [0, -.09, .16, .84, 1.62, 2.02, 2.0]) * 2 * math.pi; R = rz(a)
    for k in ('pl', 'pr', 'ml', 'md', 'lama', 'bac', 'filo'): p[k] = R @ np.array(p[k], float)
    for k in ('bacr', 'tes'): p[k] = np.array(p[k], float) + V(0, 0, math.degrees(a))
    for k in ('pla', 'pra'): p[k] = np.array(p[k], float) + V(0, math.degrees(a))
    for i, k in enumerate(('pl', 'pr')): z = max(0, math.sin(a * 1.5 + i * math.pi)) * .07 * (liscio(.18, .26, u) - liscio(.84, .92, u)); p[k] = p[k] + V(0, 0, z)

FERMO = dict(bac=(-.012, .0, -.030), bacr=(0, 1, 6), bus=(-2, -1, -4), tes=(2, 0, -2), pl=(.205, -.10, 0), pla=(0, 26), pr=(-.185, .05, 0), pra=(0, -30), md=(-.375, -.06, .955), lama=(-.52, -.42, -.74), ml=(.360, -.05, .925), gor=(-.8, .7, -.1), gol=(.8, .7, -.1), pugno=.72)
def tutte():
    M = [Mossa('fermo', 4.0, [T(0, **FERMO)], True, respiro(1, 1), [])]
    M.append(Mossa('guardia', 2.0, [T(0, **G)], True, respiro(1.3, 1)))
    M.append(Mossa('cammina', 1.0, [T(0, pugno=.6)], True, passo, [(.02, 'passo'), (.52, 'passo')]))
    M.append(Mossa('corre', .70, [T(0, pugno=.95)], True, corsa, [(.03, 'passo'), (.53, 'passo')]))
    # 1: fendente dall'alto a destra verso il basso a sinistra
    M.append(Mossa('attacco1', .45, [T(0, **G), T(.20, bac=(.0, .05, -.07), bacr=(2, 0, -34), bus=(-2, 6, -34), md=(-.42, .10, 1.62), lama=(-.45, .72, .55), ml=(.30, -.42, 1.30), pr=(-.20, .22, 0)),
        T(.33, bac=(.02, -.05, -.11), bacr=(8, 0, 4), bus=(12, 0, 8), md=(-.12, -.50, 1.42), lama=(-.25, -.78, .55), ml=(.32, -.14, 1.20)), T(.42, bac=(.03, -.09, -.13), bacr=(12, 0, 20), bus=(18, -4, 28), md=(.16, -.52, 1.08), lama=(.45, -.80, -.38), ml=(.40, .02, 1.12)),
        T(.56, bacr=(13, 0, 26), bus=(20, -5, 38), md=(.30, -.34, .86), lama=(.72, -.05, -.66), ml=(.42, .10, 1.08)), T(.74, bacr=(11, 0, 20), bus=(15, -3, 28), md=(.26, -.36, .90), lama=(.75, -.25, -.55)), T(1, **G)], eventi=[(.24, 'scia_inizio'), (.40, 'colpo'), (.58, 'scia_fine')]))
    # 2: rovescio orizzontale da sinistra a destra
    M.append(Mossa('attacco2', .45, [T(0, **G), T(.18, bac=(.03, .02, -.10), bacr=(8, 0, 24), bus=(8, 0, 40), md=(.26, -.30, 1.24), lama=(.80, .42, .22), ml=(.40, .0, 1.15), gor=(-.4, -.2, -.6)), T(.33, bac=(.0, -.06, -.12), bacr=(8, 0, 4), bus=(9, 0, 6), md=(.04, -.58, 1.26), lama=(.62, -.78, .08), ml=(.38, .06, 1.10)),
        T(.42, bac=(-.02, -.08, -.13), bacr=(8, 0, -14), bus=(8, 0, -24), md=(-.32, -.54, 1.24), lama=(-.62, -.76, .04), ml=(.34, -.10, 1.10)), T(.56, bacr=(6, 0, -26), bus=(6, 0, -44), md=(-.60, -.14, 1.20), lama=(-.92, .32, .06), ml=(.28, -.26, 1.14)), T(.75, bacr=(6, 0, -24), bus=(6, 0, -34), md=(-.54, -.16, 1.16), lama=(-.88, .05, .22)), T(1, **G)], eventi=[(.22, 'scia_inizio'), (.40, 'colpo'), (.58, 'scia_fine')]))
    # 3: colpo dal basso con passo avanti e tutto il corpo che sale
    M.append(Mossa('attacco3', .60, [T(0, **G), T(.20, bac=(-.02, .06, -.20), bacr=(16, 0, -30), bus=(20, 0, -34), md=(-.42, .20, .82), lama=(-.35, .62, -.60), ml=(.28, -.36, 1.02)), T(.33, bac=(.0, -.04, -.17), bacr=(12, 0, -8), bus=(14, 0, -6), pr=(-.20, -.06, .06), pra=(20, -20), md=(-.24, -.38, .84), lama=(-.12, -.72, -.62)),
        T(.44, bac=(.0, -.14, -.05), bacr=(2, 0, 12), bus=(-2, 0, 18), pr=(-.16, -.40, 0), pra=(0, -14), pl=(.18, .04, 0), pla=(22, 20), md=(.04, -.58, 1.30), lama=(.10, -.72, .60), ml=(.42, .05, 1.10)), T(.58, bac=(.0, -.14, -.01), bacr=(-4, 0, 20), bus=(-12, 0, 30), md=(.18, -.26, 1.74), lama=(.35, .45, .80), ml=(.44, .12, 1.04)), T(.74, bacr=(-2, 0, 14), bus=(-6, 0, 20), md=(.10, -.30, 1.62), lama=(.25, .20, .92)), T(1, **G)], eventi=[(.26, 'scia_inizio'), (.42, 'colpo'), (.62, 'scia_fine')]))
    # 4: affondo con torsione
    M.append(Mossa('attacco4', .55, [T(0, **G), T(.20, bac=(-.02, .09, -.12), bacr=(6, 0, -44), bus=(4, 0, -40), md=(-.42, .20, 1.24), lama=(.05, -.98, .05), ml=(.24, -.48, 1.24), gor=(-.5, 1, .2)), T(.32, bac=(.0, -.10, -.15), bacr=(10, 0, -8), bus=(12, 0, -6), pl=(.15, -.46, .03), pla=(-10, 6), md=(-.22, -.40, 1.24), lama=(.02, -1, .02)),
        T(.41, bac=(.02, -.24, -.20), bacr=(12, 0, 18), bus=(18, 0, 26), pl=(.15, -.56, 0), pla=(0, 6), pr=(-.20, .26, 0), pra=(34, -36), md=(-.04, -.92, 1.22), lama=(.02, -1, .0), ml=(.40, .20, 1.10)), T(.55, bac=(.02, -.25, -.20), md=(-.02, -.92, 1.21), lama=(.06, -1, -.04)), T(.74, bac=(.01, -.12, -.14), bacr=(9, 0, 4), bus=(11, 0, 6), pl=(.17, -.36, .02), md=(-.16, -.60, 1.16), lama=(.12, -.92, .25), pra=(14, -42)), T(1, **G)], eventi=[(.24, 'scia_inizio'), (.40, 'colpo'), (.56, 'scia_fine')]))
    # 5: chiusura a due mani dall'alto, la più pesante
    DUE = lambda m: dict(md=m, ml=(m[0] + .035, m[1] + .03, m[2] - .10))
    M.append(Mossa('attacco5', .80, [T(0, **G), T(.18, bac=(.0, .05, -.14), bacr=(4, 0, -20), bus=(4, 0, -16), **DUE((-.16, -.32, 1.32)), lama=(-.1, -.2, .97)), T(.31, bac=(.0, .05, .03), bacr=(-8, 0, -6), bus=(-22, 0, -4), pl=(.16, -.18, .05), pla=(24, 8), pra=(26, -30), **DUE((-.06, -.02, 1.94)), lama=(.0, .80, .45), gol=(.9, -.1, -.1), gor=(-.9, -.1, -.1)),
        T(.40, bac=(.0, -.12, -.10), bacr=(12, 0, 0), bus=(14, 0, 2), pl=(.18, -.40, .02), pla=(-8, 8), **DUE((-.03, -.52, 1.62)), lama=(.0, -.55, .82), tes=(10, 0, 0)), T(.46, bac=(.0, -.17, -.26), bacr=(24, 0, 2), bus=(34, 0, 4), pl=(.20, -.44, 0), pla=(0, 10), pra=(30, -36), **DUE((-.02, -.72, 1.00)), lama=(.0, -.92, -.30), tes=(16, 0, 0)), T(.58, bac=(.0, -.17, -.29), bacr=(26, 0, 2), bus=(38, 0, 4), **DUE((-.02, -.62, .72)), lama=(.0, -.88, -.42)), T(.76, bac=(.0, -.12, -.22), bacr=(18, 0, -4), bus=(24, 0, -2), **DUE((-.10, -.50, .86)), lama=(.05, -.90, -.15)), T(1, **G)], eventi=[(.30, 'scia_inizio'), (.45, 'colpo'), (.62, 'scia_fine')]))
    # schivata: tuffo basso di lato in avanti, un passo solo
    M.append(Mossa('schivata', .34, [T(0, **G), T(.28, bac=(.0, -.06, -.30), bacr=(34, 0, -10), bus=(26, 0, -16), tes=(6, 0, 0), pl=(.16, -.46, .08), pla=(-12, 4), pr=(-.14, .52, .05), pra=(62, -10), md=(-.42, .24, .90), lama=(-.30, .90, .12), ml=(.30, -.30, .86)), T(.62, bac=(.0, -.04, -.32), bacr=(32, 0, 6), bus=(24, 0, 8), pl=(.15, -.20, 0), pla=(0, 4), pr=(-.13, .34, .16), pra=(70, -10), md=(-.40, .22, .86), ml=(.32, .10, .84)), T(1, **G)], eventi=[(.05, 'passo'), (.7, 'passo')]))
    M.append(Mossa('colpito', .35, [T(0, **G), T(.22, bac=(-.02, .12, -.10), bacr=(-10, 4, -22), bus=(-16, 8, -26), tes=(-16, 6, -18), md=(-.46, -.16, 1.12), lama=(-.40, -.60, .55), ml=(.36, -.26, 1.28), pr=(-.22, .30, 0)), T(.50, bac=(-.01, .10, -.13), bacr=(4, 2, -18), bus=(12, 4, -18), tes=(10, 2, -8), ml=(.24, -.34, 1.10)), T(1, **G)]))
    M.append(Mossa('morte', 1.4, [T(0, **G), T(.12, bac=(-.02, .10, -.06), bacr=(-12, 0, -16), bus=(-20, 0, -14), tes=(-20, 0, 0), md=(-.50, -.10, 1.20), lama=(-.6, -.5, .3), ml=(.42, -.14, 1.26)), T(.34, bac=(.0, .04, -.44), bacr=(14, 0, -8), bus=(26, 4, -6), tes=(24, 0, 0), pl=(.18, -.14, 0), pla=(20, 14), pr=(-.18, .30, .02), pra=(64, -14), md=(-.42, -.22, .52), lama=(-.35, -.85, -.12), ml=(.36, -.20, .62), pugno=.5),
        T(.48, bac=(.0, .0, -.50), bacr=(18, 0, -4), bus=(30, 6, -4), md=(-.44, -.30, .36), lama=(-.35, -.9, -.03), ml=(.34, -.34, .42)), T(.72, bac=(.02, -.10, -.86), bacr=(82, 0, 0), bus=(6, 0, 6), tes=(78, 0, 40), pl=(.16, .50, .05), pla=(66, 14), pr=(-.17, .74, .05), pra=(74, -14), md=(-.52, -.52, .10), lama=(-.5, -.85, .02), ml=(.44, -.58, .10), gol=(1, .3, .2), gor=(-1, .3, .2)), T(.82, bac=(.02, -.10, -.84), bus=(2, 0, 6)), T(.92, bac=(.02, -.10, -.875), bacr=(86, 0, 0), bus=(4, 0, 6), md=(-.52, -.54, .075), ml=(.44, -.60, .075), pugno=.25), T(1)]))
    SALTO = dict(md=(-.44, .04, 1.18), lama=(-.35, .75, .25), ml=(.44, -.10, 1.30))
    M.append(Mossa('salto', .90, [T(0, **con(FERMO, pl=(.15, -.10, 0), pr=(-.15, .06, 0))), T(.13, bac=(0, .03, -.24), bacr=(16, 0, 0), bus=(20, 0, 0), pla=(0, 10), pra=(0, -12), md=(-.40, .22, .84), ml=(.40, .22, .86), lama=(-.3, .8, -.2)), T(.26, bac=(0, 0, .03), bacr=(2, 0, 0), bus=(-6, 0, 0), pl=(.13, -.02, .03), pla=(50, 6), pr=(-.13, .06, .03), pra=(50, -6), **SALTO), T(.50, bac=(0, 0, .02), bacr=(8, 0, 0), bus=(8, 0, 0), pl=(.14, -.24, .30), pla=(10, 6), pr=(-.14, .16, .20), pra=(40, -6)), T(.74, bac=(0, 0, -.01), pl=(.16, -.10, .02), pla=(14, 10), pr=(-.16, .08, .02), pra=(18, -12)), T(.85, bac=(0, .02, -.24), bacr=(16, 0, 0), bus=(20, 0, 0), pl=(.17, -.10, 0), pla=(0, 14), pr=(-.17, .06, 0), pra=(0, -16), md=(-.44, -.10, .86), ml=(.44, -.10, .88), lama=(-.35, -.5, -.3)), T(1, **con(FERMO, pl=(.17, -.10, 0), pr=(-.17, .06, 0)))], eventi=[(.24, 'passo'), (.80, 'passo')]))
    M.append(Mossa('ruota_tempesta', 1.15, [T(0, **G), T(.16, bac=(0, .02, -.18), bacr=(10, 0, -20), bus=(10, 0, -40), md=(-.50, .10, 1.06), lama=(-.80, .55, .05), ml=(.20, -.36, 1.16)), T(.27, bac=(0, 0, -.16), bacr=(8, 0, 0), bus=(8, 0, -8), pl=(.24, -.10, 0), pla=(6, 6), pr=(-.24, .10, 0), pra=(10, -10), md=(-.62, -.18, 1.16), lama=(-.96, -.20, .06), ml=(.46, .10, 1.16)), T(.54, bac=(0, 0, -.12), md=(-.62, -.20, 1.30), lama=(-.95, -.20, .14)), T(.81, bac=(0, 0, -.15), bacr=(10, 0, 0), bus=(12, 0, 8), md=(-.60, -.26, 1.05), lama=(-.90, -.36, -.12)), T(.92, bac=(0, 0, -.19), bacr=(10, 0, 0), bus=(12, 0, 20), md=(-.30, -.46, .98), lama=(-.40, -.86, -.10), ml=(.40, .0, 1.08)), T(1, **con(G))], False, giro, [(.18, 'scia_inizio'), (.27, 'colpo'), (.54, 'colpo'), (.81, 'colpo'), (.9, 'scia_fine')]))
    M.append(Mossa('carica_leone', .75, [T(0, **G), T(.14, bac=(0, .10, -.24), bacr=(24, 0, -24), bus=(20, 0, -20), md=(-.40, .22, 1.02), lama=(-.10, .80, .45), ml=(.24, -.44, 1.16)), T(.28, bac=(0, -.10, -.22), bacr=(34, 0, -8), bus=(18, 0, -10), tes=(6, 0, 0), pl=(.14, -.44, .06), pla=(-10, 4), pr=(-.13, .52, .06), pra=(64, -8), md=(-.42, .20, 1.10), lama=(-.12, .72, .55), ml=(.20, -.46, 1.18)), T(.46, pl=(.13, .50, .10), pla=(66, 4), pr=(-.13, -.46, .05), pra=(-10, -6), bac=(0, -.10, -.19)), T(.62, pl=(.15, -.46, .04), pla=(-10, 4), pr=(-.14, .40, .06), pra=(60, -8), bac=(0, -.10, -.18), bacr=(20, 0, -20), bus=(4, 0, -26), md=(-.36, .16, 1.60), lama=(-.30, .72, .60)),
        T(.72, bac=(0, -.22, -.26), bacr=(22, 0, 10), bus=(28, 0, 18), pl=(.17, -.56, 0), pla=(0, 6), pr=(-.18, .28, 0), pra=(40, -24), md=(.04, -.72, 1.06), lama=(.18, -.92, -.22), ml=(.42, .10, 1.06)), T(.84, bacr=(22, 0, 16), bus=(30, 0, 28), md=(.18, -.60, .78), lama=(.45, -.70, -.52)), T(1, **G)], eventi=[(.28, 'passo'), (.46, 'passo'), (.62, 'scia_inizio'), (.72, 'colpo'), (.86, 'scia_fine')]))
    M.append(Mossa('fendente_sole', 1.1, [T(0, **G), T(.14, bac=(0, .04, -.24), bacr=(14, 0, -10), bus=(20, 0, -10), **DUE((-.18, -.28, .84)), lama=(-.3, -.35, -.80)), T(.32, bac=(0, .02, .05), bacr=(-10, 0, 0), bus=(-26, 0, 0), tes=(-14, 0, 0), pl=(.17, -.14, 0), pla=(34, 10), pr=(-.17, .12, 0), pra=(34, -14), **DUE((-.02, .06, 2.0)), lama=(0, .62, .72), gol=(.9, -.2, -.1), gor=(-.9, -.2, -.1)), T(.39, bac=(0, .02, .04), **DUE((-.02, .08, 1.98)), lama=(0, .82, .50)),
        T(.44, bac=(0, -.14, -.12), bacr=(14, 0, 0), bus=(18, 0, 0), tes=(8, 0, 0), pl=(.19, -.42, .03), pla=(-10, 8), **DUE((-.01, -.62, 1.62)), lama=(0, -.72, .68)), T(.48, bac=(0, -.20, -.36), bacr=(30, 0, 0), bus=(40, 0, 0), tes=(22, 0, 0), pl=(.21, -.50, 0), pla=(0, 10), pr=(-.18, .24, 0), pra=(44, -24), **DUE((0, -.76, .82)), lama=(0, -.95, -.32)), T(.60, bac=(0, -.20, -.39), bacr=(32, 0, 0), bus=(42, 0, 0), **DUE((0, -.74, .66)), lama=(0, -.95, -.30)), T(.76, bac=(0, -.18, -.34), bacr=(26, 0, -4), bus=(32, 0, -4)), T(1, **G)], eventi=[(.36, 'scia_inizio'), (.47, 'colpo'), (.62, 'scia_fine')]))
    M.append(Mossa('furia', .90, [T(0, **G), T(.22, bac=(0, .04, -.26), bacr=(20, 0, 0), bus=(30, 0, 0), tes=(20, 0, 0), pl=(.24, -.10, 0), pla=(0, 24), pr=(-.24, .06, 0), pra=(0, -26), md=(-.24, -.40, .88), lama=(.55, -.60, -.55), ml=(.24, -.40, .92), gor=(-1, .3, .1), gol=(1, .3, .1)), T(.46, bac=(0, -.02, -.10), bacr=(-6, 0, 0), bus=(-22, 0, 0), tes=(-24, 0, 0), md=(-.62, .02, 1.32), lama=(-.42, -.12, .90), ml=(.62, .02, 1.30), gor=(-.5, .8, -.8), gol=(.5, .8, -.8)), T(.72, bac=(0, -.02, -.11), bus=(-20, 0, 0), md=(-.61, .03, 1.30), ml=(.61, .03, 1.28)), T(1, **G)]))
    M.append(Mossa('saluto', 1.6, [T(0, **FERMO), T(.22, bacr=(0, 0, 4), bus=(-3, 0, 0), md=(-.16, -.38, 1.26), lama=(.10, -.05, -1), ml=(.10, -.36, 1.28), pugno=.9, gor=(-1, .2, -.2), gol=(1, .2, -.2)), T(.45, bacr=(16, 0, 2), bus=(22, 0, 0), tes=(34, 0, 0), bac=(-.01, .06, -.04), md=(-.14, -.46, 1.12), ml=(.09, -.44, 1.14)), T(.62), T(.82, bacr=(0, 0, 4), bus=(-3, 0, 0), tes=(2, 0, -2), bac=(-.01, 0, -.03), md=(-.18, -.36, 1.22), ml=(.12, -.34, 1.24)), T(1, **FERMO)]))
    return M
BOZZA = dict(bac=(0, 0, -.045), bacr=(0, 1, 4), bus=(-2, 0, -3), tes=(4, 0, -5), pl=(.31, -.06, 0), pla=(0, 34), pr=(-.27, -.05, 0), pra=(0, -14), md=(-.47, -.12, .985), lama=(-.42, -.32, -.84), ml=(.47, -.06, .93), gor=(-.8, .7, 0), gol=(.8, .7, 0), pugno=.85)

# ------------------------------------------------------------------ verso Blender
def leggi(ao):
    o = {b.name: (b.parent.name if b.parent else None, np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}; return Scheletro(o, {b.name: np.array(b.matrix_local.to_3x3()) for b in ao.data.bones})
def applica(ao, sk, D, bac, fot=None, solo=None):
    from mathutils import Matrix
    for n in sk.ordine:
        if solo and n not in solo: continue
        q = sk.o[n][0]; R0 = sk.r[n]; L = R0.T @ (D[q].T if q else np.eye(3)) @ D[n] @ R0; b = ao.pose.bones[n]; b.rotation_mode = 'QUATERNION'; k = Matrix(L.tolist()).to_quaternion()
        if fot is not None and fot > 0 and k.dot(b.rotation_quaternion) < 0: k.negate()
        b.rotation_quaternion = k
        if fot is not None: b.keyframe_insert('rotation_quaternion', frame=fot, group=n)
        if n == 'pelvis':
            b.location = (R0.T @ bac).tolist()
            if fot is not None: b.keyframe_insert('location', frame=fot, group=n)
def scrivi(ao, nomi=None):
    import bpy
    sk = leggi(ao); solo = [n for n in sk.ordine if n in SOLO(sk)]; ao.animation_data_create(); out = []
    for m in tutte():
        if nomi and m.nome not in nomi: continue
        a = bpy.data.actions.new(m.nome); a.use_fake_user = True; ao.animation_data.action = a
        for i in range(m.n): applica(ao, sk, *sk.risolvi(m.posa(i / (m.n - 1))), fot=i, solo=solo)
        out.append(m)
    ao.animation_data.action = None; return out
def SOLO(sk): return {n for n in sk.ordine if not n.startswith(('falda', 'tab_', 'str_', 'blu_', 'rosso', 'strac', 'capo', 'capelli', 'presa', 'schiena', 'Root'))}
