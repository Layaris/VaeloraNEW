"""Posa della tavola di Daniele e risolutore di pose per la stanza di prova (le mosse di gioco stanno in movimenti.py, di un altro lavoro).
Le stoffe seguono le stesse molle del motore (apps/client/src/personaggi/molle.ts), portate alla quiete."""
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
            sn = norm(np.cross(lat, dm)); sn = -sn if sn[0] * seg < 0 else sn
            for dito, ch in (('index', (66, 84, 48)), ('middle', (72, 86, 50)), ('ring', (76, 88, 50)), ('pinky', (78, 88, 48))) if k == 'l' else (('index', (56, 70, 44)), ('middle', (60, 74, 50)), ('ring', (62, 76, 52)), ('pinky', (64, 74, 48))):
                g = p['pugno'] if k == 'l' else 1.0; R = D[n3]; ax0 = lat * (-1 if k == 'l' else 1)
                for i in (1, 2, 3):
                    n = f'{dito}_0{i}_{k}'; P[n] = P[o[n][0]] + D[o[n][0]] @ (H(n) - H(o[n][0])); q = math.radians(ch[i-1] * (g if k == 'l' else 1))
                    a_ = ax0
                    if i == 1 and dito == 'pinky': R = asse(norm(np.cross(lat, dm)) * (1 if k == 'l' else -1), math.radians(-10)) @ R
                    R = R @ asse(a_, q); D[n] = R
            s.pollice(D, P, k, sn, p['pugno'] if k == 'l' else 1.0)
        for n in s.ordine:
            if n not in D: D[n] = D[o[n][0]]
        return D, np.array(p['bac'], float)
    def pollice(s, D, P, k, sn, g):
        """Il pollice chiude sopra indice e medio: si cercano le rotazioni delle tre falangi che portano punta e nocca al loro posto."""
        H = lambda n: s.o[n + '_' + k][1]; h = 'hand_' + k; loc = lambda x: D[h].T @ (x - P[h]); q = lambda a, b: (loc(P[a + '_' + k]) + loc(P[b + '_' + k])) / 2; j = [H('thumb_01'), H('thumb_02'), H('thumb_03'), s.o['thumb_03_' + k][2]]; v = [j[i + 1] - j[i] for i in range(3)]; o = j[0] - H('hand')
        A, B = q('middle_02', 'middle_03') - sn * .019, q('index_02', 'index_03') - sn * .024
        def rot(w): a = np.linalg.norm(w); return asse(w / a, a) if a > 1e-9 else np.eye(3)
        def err(x):
            R, p, u, out = np.eye(3), o, [], []
            for i in range(3): R = R @ rot(x[i * 3:i * 3 + 3]); p = p + R @ v[i]; u.append(p); out.append(R)
            return np.r_[(u[2] - A) * 100, (u[1] - B) * 70, x * np.array([.25, .25, .25, .35, .35, .35, .35, .35, .35])], out
        x = np.zeros(9)
        for _ in range(40):
            e, _o = err(x); J = np.stack([(err(x + d)[0] - e) / 1e-4 for d in np.eye(9) * 1e-4], 1); x = x - np.linalg.solve(J.T @ J + np.eye(9) * 1e-3, J.T @ e) * .6
        for i, R in enumerate(err(x * min(1., g * 1.05))[1]): n = f'thumb_0{i + 1}_{k}'; D[n] = D[h] @ R; P[n] = P[s.o[n][0]] + D[s.o[n][0]] @ (s.o[n][1] - s.o[s.o[n][0]][1])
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

BOZZA = dict(bac=(0, 0, -.045), bacr=(0, 1, 4), bus=(-2, 0, -3), tes=(4, 0, -5), pl=(.31, -.06, 0), pla=(0, 34), pr=(-.27, -.05, 0), pra=(0, -14), md=(-.47, -.12, .985), lama=(-.42, -.32, -.84), ml=(.47, -.06, .93), gor=(-.8, .7, 0), gol=(.8, .7, 0), pugno=.85)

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

TIPI = (('falda', .16, .4, .0001), ('capelli', .22, .05, 0), ('capo', .02, 1, .03), ('strac', .025, .9, .02), ('', .035, .9, .02))
def quiete(sk, D, bac, passi=90):
    """Porta teli e falde alla posizione di riposo con peso e urti sulle gambe, come nel gioco."""
    o = sk.o; H = lambda n: o[n][1]; P = {}
    for n in sk.ordine: q = o[n][0]; P[n] = H(n) + (bac if n == 'pelvis' else 0) if q in (None, 'Root') else P[q] + D[q] @ (H(n) - H(q))
    cap = [(P[a + l], P[b + l], ra, rb) for l in 'lr' for a, b, ra, rb in (('thigh_', 'calf_', .135, .142), ('calf_', 'foot_', .120, .075))]; sec = [n for n in sk.ordine if n.startswith(('falda', 'tab_', 'str_', 'blu_', 'rosso', 'strac', 'capo', 'capelli'))] ; seg = lambda p, a, b: np.linalg.norm(p - a - (b - a) * np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)); cn = [(a + l, b + l) for l in 'lr' for a, b in (('thigh_', 'calf_'), ('calf_', 'foot_'))]; lim = {n: [seg(o[n][2], H(a), H(b)) * .97 for a, b in cn] for n in sec}; punta = {}; vel = {n: np.zeros(3) for n in sec}
    for _ in range(passi):
        for n in sec:
            q = o[n][0]; te = P[q] + D[q] @ (H(n) - H(q)); P[n] = te; asse_ = o[n][2] - H(n); L = np.linalg.norm(asse_); d = D[q] @ asse_; m = te + d; _, mo, pe, ra = next(t for t in TIPI if n.startswith(t[0])); p = punta.get(n, m); v = vel[n] * .85 + (m - p) * mo; v[2] -= pe * 9.8 / 3600; p = p + v
            if ra != 0:
                for ci, (a, b, r1, r2) in enumerate(cap):
                    s = b - a; u = np.clip((p - a) @ s / (s @ s), 0, 1); r = min(r1 + (r2 - r1) * u + ra, lim[n][ci]); c = a + s * u; l = np.linalg.norm(p - c)
                    if l < r: e = norm(m - c) * .35 * r + (p - c); p = p + norm(e) * (r - l)
            e = norm(p - te); punta[n] = te + e * L; vel[n] = v; D[n] = porta(d, e) @ D[q]
    return D

A = dict(BOZZA, bac=(.0, 0, -.006), bacr=(0, 0, 0), bus=(-1, 0, -6), pl=(.27, .02, 0), pla=(0, 40), pr=(-.31, -.10, 0), pra=(0, -8), tes=(4, 0, 4), md=(-.455, -.10, .965), lama=(-.50, -.10, -.86), filo=(.86, -.15, -.50), ml=(.365, -.03, .955), gor=(0, 1, -.1), gol=(0, 1, -.1), pugno=.95)
B = dict(A, bac=(0, 0, -.004), bacr=(0, 0, 0), bus=(-1, 0, 0), tes=(2, 0, 0), pl=(.265, .0, 0), pla=(0, 22), pr=(-.265, .0, 0), pra=(0, -22), md=(-.375, -.04, .955), ml=(.375, -.04, .955), lama=(-.42, -.25, -.86), filo=(.80, .35, -.45))
POSE = {'A': A, 'O': dict(A, tes=(4, 0, -13)), 'B': B, 'V': dict(A, bacr=(0, 0, 0), bus=(0, 0, 0), tes=(3, 0, 0)), 'P': A, 'R': dict(BASE, bac=(0, 0, 0), pl=(.19, -.05, 0), pr=(-.19, -.05, 0), ml=(.45, -.1, 1.0), md=(-.45, -.1, 1.0))}
