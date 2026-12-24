"""Pose: dove stanno bacino, busto, testa, piedi e mani; le ossa si ricavano da lì (cinematica inversa).
Metri, fronte -Y, z in alto, sinistra del personaggio = +X, angoli in gradi (avanti, di lato verso la sua sinistra, gira verso la sua sinistra)."""
import math
import numpy as np
from geo import norm, V, liscio
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(p): a, l, g = np.radians(np.asarray(p, float)); return rz(g) @ rx(a) @ ry(l)
def asse(v, a): v = norm(np.asarray(v, float)); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def angolo_asse(R):
    a = math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)); v = V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]); return (norm(v) if np.linalg.norm(v) > 1e-8 else V(0, 0, 1)), a
def meta(R, k): a, n = angolo_asse(R); return asse(a, n * k)
def terna(x, y): x = norm(x); z = norm(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], 1)
"""Mano: 'dl'/'dd' verso delle dita, 'nl'/'nd' verso del palmo (0 = la mano segue l'avambraccio). 'cl'/'cd' chiusura di indice, medio, anulare, mignolo, pollice (0..1)."""
BASE = dict(bac=(0, 0, 0), bacr=(0, 0, 0), bus=(0, 0, 0), tes=(0, 0, 0), pl=(.13, -.03, 0), pla=(0, 14), pr=(-.13, -.03, 0), pra=(0, -14), ml=(.33, -.05, .88), md=(-.33, -.05, .88), gl=(.3, -1, 0), gol=(.7, .9, -.2), gor=(-.7, .9, -.2),
    dl=(0, 0, 0), nl=(0, 0, 0), dd=(0, 0, 0), nd=(0, 0, 0), cl=(.25, .3, .35, .4, .2), cd=(.25, .3, .35, .4, .2), sl=0., sd=0., res=0.)
class Solutore:
    def __init__(s, ossa):
        s.o, s.ordine = ossa, []
        def giu(p):
            for n, (q, *_) in ossa.items():
                if q == p: s.ordine.append(n); giu(n)
        giu(None); H = lambda n: s.o[n][1]; s.mano = {}
        for k in 'lr':
            dm = norm(H('middle_01_' + k) - H('hand_' + k)); lat = norm(H('index_01_' + k) - H('pinky_01_' + k)); lat = norm(lat - dm * (lat @ dm)); n = np.cross(dm, lat) * (1 if k == 'l' else -1); s.mano[k] = (dm, lat, n)     # n: verso del palmo
    def risolvi(s, p):
        p = {**BASE, **p}; o = s.o; H = lambda n: o[n][1]; D, P = {}, {}; D['Root'] = np.eye(3); P['Root'] = H('Root'); Rb = eul(p['bacr']); D['pelvis'] = Rb; P['pelvis'] = H('pelvis') + np.array(p['bac'], float)
        def testa(n): q = o[n][0]; P[n] = P[q] + D[q] @ (H(n) - H(q)); return P[n]
        for i, n in enumerate(('spine_01', 'spine_02', 'spine_03')): testa(n); D[n] = Rb @ eul(np.array(p['bus'], float) * (i + 1) / 3)
        resp = float(np.ravel(p['res'])[0]); D['spine_03'] = D['spine_03'] @ rx(math.radians(-resp * 1.2)); Rt = D['spine_03']; testa('neck_01'); Rg = eul(p['tes']); D['neck_01'] = meta(Rg @ Rt.T, .45) @ Rt; testa('head'); D['head'] = Rg
        for k, sg in (('l', 1), ('r', -1)):
            pal, gir = p['p' + k + 'a']; b0 = H('ball_' + k) * V(1, 1, 0); d0 = H('ball_' + k) - H('foot_' + k); g0 = math.atan2(d0[0], -d0[1]); F = rz(math.radians(gir) - g0) @ rx(math.radians(pal)); an = np.array(p['p' + k], float) + F @ (H('foot_' + k) - b0)
            n1, n2, n3 = 'thigh_' + k, 'calf_' + k, 'foot_' + k; a = testa(n1); polo = rz(math.radians(gir * .7)) @ V(0, -1, 0) + Rb @ V(0, -.4, 0); D[n1], D[n2] = due(H(n1), H(n2), H(n3), a, an, polo, V(0, -1, 0)); testa(n2); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); D[n3] = F; testa('ball_' + k); D['ball_' + k] = rz(math.radians(gir) - g0) @ rx(math.radians(pal * .25))
            # braccio
            t = np.array(p['ml' if k == 'l' else 'md'], float); cl = 'clavicle_' + k; c = testa(cl); sp0 = c + Rt @ (H('upperarm_' + k) - H(cl)); v = norm(Rt.T @ (t - sp0)); al = np.clip(v[2] * .5 + .25, -.12, .7) * .55 + float(np.ravel(p['sl' if k == 'l' else 'sd'])[0]) + resp * .025; av = np.clip(-v[1] - .3, -.6, .7) * .30 + np.clip(-v[0] * sg, 0, 1) * .30
            D[cl] = Rt @ ry(-sg * al) @ rz(-sg * av); a = testa('upperarm_' + k); n1, n2, n3 = 'upperarm_' + k, 'lowerarm_' + k, 'hand_' + k; polo = Rt @ np.array(p['go' + k], float); D[n1], D[n2] = due(H(n1), H(n2), H(n3), a, t, polo, V(sg * .2, 1, -.15)); testa(n2); testa(n3)
            av0 = norm(D[n2] @ (H(n3) - H(n2))); dm, lat, nn = s.mano[k]; q = lambda w: np.array(p[w + ('l' if k == 'l' else 'd')], float); dd, pn = q('d'), q('n'); Dm = D[n2]
            if np.linalg.norm(pn) > .1: dd = dd if np.linalg.norm(dd) > .1 else av0; Dm = terna(dd, pn) @ terna(dm, nn).T
            ax, an_ = angolo_asse(Dm @ D[n2].T); tw = float(np.dot(ax * an_, av0)); tw = np.clip(tw, -2.6, 2.6); D[n2] = asse(av0, tw * .55) @ D[n2]; D[n1] = asse(norm(D[n1] @ (H(n2) - H(n1))), np.clip(tw, -1.2, 1.2) * .12) @ D[n1]; D[n3] = Dm
            ch = q('c')
            for (dito, an3), g in zip((('index', (62, 82, 48)), ('middle', (68, 86, 50)), ('ring', (72, 86, 50)), ('pinky', (74, 86, 48)), ('thumb', (22, 34, 42))), ch):
                R = Dm; piega = np.cross(dm, nn)            # asse che porta le dita verso il palmo
                if dito == 'thumb': dt = norm(H('thumb_02_' + k) - H('thumb_01_' + k)); piega = norm(np.cross(dt, norm(nn * .8 - lat * .9)))
                for i in (1, 2, 3): n = f'{dito}_0{i}_{k}'; D[o[n][0]] = R; testa(n); R = R @ asse(piega, math.radians(an3[i-1]) * g); D[n] = R
        for n in s.ordine:
            if n not in D: D[n] = D[o[n][0]]
            if n not in P: testa(n)
        return D, P
def due(h1, h2, h3, a, t, polo, pol0):
    """Due ossa verso un punto: rotazioni globali del primo e del secondo."""
    L1, L2 = np.linalg.norm(h2 - h1), np.linalg.norm(h3 - h2); d = t - a; L = np.clip(np.linalg.norm(d), abs(L1 - L2) * 1.05 + .02, (L1 + L2) * .9985); d = norm(d); c = np.clip((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1); pn = norm(polo - d * (polo @ d)); g = a + d * L1 * c + pn * L1 * math.sqrt(1 - c * c); f = a + d * L
    n1 = np.cross(d, pn); r0, r1, d0 = norm(h2 - h1), norm(h3 - h2), norm(h3 - h1); p0 = (h2 - h1) - d0 * ((h2 - h1) @ d0)
    if np.linalg.norm(p0) < .02 or norm(p0) @ pol0 < .2: p0 = pol0 - d0 * (pol0 @ d0)
    n0 = np.cross(d0, norm(p0)); m = lambda x, n: np.stack([norm(x), norm(n - norm(x) * (n @ norm(x))), np.cross(norm(x), norm(n - norm(x) * (n @ norm(x))))], 1); return m(g - a, n1) @ m(r0, n0).T, m(f - g, n1) @ m(r1, n0).T
