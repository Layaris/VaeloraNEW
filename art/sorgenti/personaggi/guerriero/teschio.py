"""Testa di drago scavata per bracciale e ginocchiera del Guerriero (terzo giro, 29/12/2026): disegno nostro. Fronte larga con le corna piegate indietro, orbite fonde, muso corto e bocca aperta con le zanne; dagli zigomi e dal mento scendono creste che si spengono nella piastra verso il polso.
Misure in millimetri: x di lato, y dalla nuca al polso, h quanto sporge. Un solo rilievo fa la maglia e la pittura, così luce e colore vanno d'accordo; dove h <= 0 c'è solo la piastra."""
import numpy as np
from geo import liscio
def _curva(a, b, giro=5.):
    """una linea per punti, ammorbidita"""
    t = np.arange(a[0] - 20, a[-1] + 20, .5); q = np.interp(t, a, b); k = np.exp(-np.arange(-24, 25) ** 2 / (2 * giro ** 2)); return t, np.convolve(np.pad(q, 24, mode='edge'), k / k.sum(), 'valid')
FINE = -14, 108
# Nono giro (81, "un disegno piatto"): non piu un cranio lungo da cavallo ma il muso corto di una belva. Arcate grosse a V, orbite incassate con l'occhio, naso che sporge, bocca aperta con quattro zanne vere, ganascia; di lato la criniera a fiamme.
FILO = _curva([-14, 0, 12, 26, 38, 48, 58, 66, 71, 75, 79, 87, 92, 98, 104, 108], [0, 7, 12, 17, 15.5, 18, 23, 26, 25, 17, 7, 6.5, 14, 16, 11, 0], 2)      # linea di mezzo: fronte, sella, naso, bocca, mento
FILO_BASSO = FILO      # lo stesso sul ginocchio
LARGO = _curva([-14, 0, 12, 24, 38, 50, 60, 70, 80, 90, 98, 104, 108], [10, 20, 29, 35, 38, 36, 32, 29, 27, 25, 21, 14, 4], 3)      # mezza larghezza della maschera
CRESTE = [      # punti (x, y), mezza larghezza e altezza all'inizio e alla fine
    ([(0, -14), (0, 8), (0, 30)], 5.0, 5.0, 3.0, 5.0),                                  # lama sulla fronte
    ([(3, 53), (11, 42), (23, 31), (35, 18), (43, 2)], 6.5, 8.0, 8.5, 9.0),              # arcata grossa, che va nel corno
    ([(10, 25), (19, 13), (24, -3)], 4.5, 4.5, 3.5, 5.5),                               # seconda arcata, corno piccolo
    ([(11, 63), (22, 60), (32, 52), (40, 38)], 5.5, 4.0, 5.5, 8.0),                      # zigomo
    ([(12.5, 56), (13.5, 66), (17, 76), (24, 86), (24, 97)], 4.5, 3.0, 5.0, 3.5),          # labbro di sopra che gira nella ganascia
    ([(2, 51), (9, 57), (12, 62)], 2.6, 2.6, 2.4, 2.0),                                  # pieghe del naso
    ([(2, 57), (8, 63), (11, 67)], 2.4, 2.4, 2.0, 1.6)]
SOTTO = [([(33, 62), (38, 78), (35, 104), (31, 134), (26, 166), (22, 186)], 5.5, 1.6, 9.0, .5),          # dallo zigomo giu nella piastra
    ([(24, 88), (27, 104), (22, 126), (19, 146)], 5.0, 1.2, 9.0, .5),                      # seconda fiamma
    ([(0, 104), (0, 120), (0, 138), (0, 158)], 6.0, 1.2, 10.0, .5),                       # la barba: dalla punta del mento al polso
    ([(37, 44), (45, 38), (50, 26)], 5.0, 1.5, 8.0, 1.0), ([(37, 58), (45, 56), (51, 48)], 5.0, 1.5, 7.5, 1.0)]      # criniera di lato
OCCHIO = (18.5, 46.0, 9.5, 5.4, -.62)      # centro, mezze misure, inclinazione dell'orbita
def _ell(a, y, cx, cy, rx, ry, an): return np.hypot(((a - cx) * np.cos(an) + (y - cy) * np.sin(an)) / rx, (-(a - cx) * np.sin(an) + (y - cy) * np.cos(an)) / ry)
def _bocca(a, y):
    """la bocca aperta: 1 dentro. In alto segue il labbro ad arco, sotto la gengiva"""
    return liscio(1.10, .82, (np.clip(a / 18.5, 0, 9) ** 2.6 + np.abs((y - 82 - .0055 * a * a) / 8.2) ** 2.6) ** (1 / 2.6))
def _corda(x, y, P, l0, l1, h0, h1):
    """costa a spigolo lungo una linea: altezza nel punto"""
    P = np.array(P, float); t = np.linspace(0, 1, len(P)); n = max(9, 3 * len(P)); u = np.linspace(0, 1, n); P = np.stack([np.interp(u, t, P[:, i]) for i in (0, 1)], 1)
    for _ in range(3): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; o = np.zeros(x.shape)
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; d = b - a; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1); q = (L[i] + t * (L[i + 1] - L[i])) / L[-1]; e = np.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t); o = np.maximum(o, (h0 + (h1 - h0) * q) * np.clip(1 - e / (l0 + (l1 - l0) * q), 0, 1) ** .85)
    return o
def quota(x, y, filo=None):
    """rilievo (mm, 0 = piastra) e dentro/fuori"""
    a = np.abs(x); W = np.interp(y, *LARGO); s = a / W; mez = np.interp(y, *(filo or FILO)); lato = np.interp(y, [-14, 0, 20, 40, 60, 74, 84, 96, 108], [0, 5, 10, 11, 12, 13, 13, 11, 0]); mu = liscio(17.5, 8.5, a - 3.0 * liscio(66, 80, y)); k = np.where(y < 34, liscio(30, 0, a), mu)      # il naso e una scatola che sporge, le guance stanno piu basse
    h = (lato + (mez - lato) * k) * np.clip(1 - np.clip(s, 0, 2) ** 5, -1, 1); h = np.where((y < FINE[0]) | (y > FINE[1]), 0, np.maximum(h, 0) * liscio(-14, -4, y))
    h = h + np.max([_corda(a, y, *k) for k in CRESTE], 0) * liscio(1.30, .95, s); bo = _bocca(a, y); h = h * (1 - bo) + np.minimum(h, 3.0) * bo
    orb = liscio(1.15, .75, _ell(a, y, *OCCHIO)); h = h * (1 - orb) + np.minimum(h, 4.0) * orb; oc = _ell(a, y, OCCHIO[0], OCCHIO[1] + .6, 5.4, 3.9, OCCHIO[4]); h = np.maximum(h, np.where(oc < 1, 4.0 + 6.0 * np.sqrt(np.clip(1 - oc ** 2, 0, 1)), 0))
    na = liscio(1.2, .6, _ell(a, y, 6.0, 69.5, 3.4, 2.5, .35)); h = h - 9 * na * (h > 9); h = np.maximum(h, np.max([_corda(a, y, *k) for k in SOTTO], 0))
    return np.maximum(h, 0), liscio(.05, .8, h)
def buio(x, y):
    """fondo delle orbite, delle narici e della bocca, per la pittura"""
    a = np.abs(x); oc = _ell(a, y, OCCHIO[0], OCCHIO[1] + .6, 5.4, 3.9, OCCHIO[4]); return np.maximum(liscio(1.10, .85, _ell(a, y, *OCCHIO)) * liscio(.80, 1.0, oc), np.maximum(liscio(1.2, .7, _ell(a, y, 6.0, 69.5, 3.4, 2.5, .35)), _bocca(a, y)))
#        curva (x, y, h) dalla radice alla punta, raggio alla radice
CORNA = [([(33, 17, 8), (40, 6, 15), (42, -9, 19), (38, -26, 17), (30, -42, 9)], 8.6), ([(20, 9, 12), (24, -4, 16), (23, -18, 14)], 5.4)]
ZANNE = [([(12.6, 72, 18), (15.2, 84, 23), (13.6, 99, 19)], 4.9), ([(5.5, 74.5, 20), (6.0, 80, 20), (5.6, 85, 17)], 2.7), ([(8.6, 94, 13), (9.6, 86, 20), (8.4, 75, 19)], 3.6), ([(19.5, 79, 12), (20.8, 86, 14), (19.8, 92, 12)], 2.8)]      # canini di sopra e di sotto, denti davanti e di lato
LATI = 6
def _cono(P, r, n, lati=LATI):
    from geo import norm
    P = np.array(P, float); t = np.linspace(0, 1, n); k = np.linspace(0, 1, len(P)); q = np.stack([np.interp(t, k, P[:, i]) for i in range(3)], 1); 
    for _ in range(3): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    T = norm(np.gradient(q, axis=0)); B = norm(np.cross(T, np.array([0, 0, 1.]))); N = np.cross(B, T); v, f = [], []
    for i in range(n):
        e = r * min(1 - .72 * t[i], 2.6 * (1 - t[i])) + .15; v += [q[i] + (B[i] * np.cos(a) + N[i] * np.sin(a)) * e for a in np.arange(lati) * 2 * np.pi / lati + .3]
    for i in range(n - 1):
        for j in range(lati): a, b = i * lati + j, i * lati + (j + 1) % lati; f.append((a, b, b + lati, a + lati))
    return np.array(v), f, np.repeat(t, lati)
def maglia(passo=(3.15, 3.5), fino=194, corna_=True, filo=None):
    """punti (x, y, h), punti da cui prendere la pittura (x, y), facce; il bordo affonda appena nella piastra"""
    X = np.r_[np.arange(-50.4, 50.5, passo[0])]; X = X - X.mean(); Y = np.arange(-15, fino, passo[1]); x, y = np.meshgrid(X, Y); h = sum(p * quota(x + dx, y + dy, filo)[0] for dx, dy, p in ((0, 0, .28), (1.5, 0, .12), (-1.5, 0, .12), (0, 1.7, .12), (0, -1.7, .12), (1.3, 1.5, .06), (-1.3, 1.5, .06), (1.3, -1.5, .06), (-1.3, -1.5, .06))); H = np.where(h > .5, h, -1.6); n = len(X); vivo = h > .5; idx = np.arange(x.size).reshape(x.shape); F = []
    for i in range(len(Y) - 1):
        for j in range(n - 1):
            if not (vivo[i, j] or vivo[i, j + 1] or vivo[i + 1, j] or vivo[i + 1, j + 1]): continue
            a, b, c, d = idx[i, j], idx[i, j + 1], idx[i + 1, j + 1], idx[i + 1, j]; F += [(a, b, c), (a, c, d)] if abs(H[i, j] - H[i + 1, j + 1]) < abs(H[i, j + 1] - H[i + 1, j]) else [(a, b, d), (b, c, d)]
    us = sorted({k for f in F for k in f}); k = {a: b for b, a in enumerate(us)}; V_ = [np.stack([x.ravel(), y.ravel(), H.ravel()], 1)[us]]; Q = [V_[0][:, :2]]; F = [tuple(k[i] for i in f) for f in F]; o = len(us)
    for L, c in ((CORNA, 9), (ZANNE, 4)) if corna_ else ():
        for P, r in L:
            v, f, t = _cono(P, r, c)
            for s in (1, -1): V_.append(v * [s, 1, 1]); Q.append(np.stack([np.where(t < .3, s * 13., s * 11. - s * t * 2), 22 - t * 14], 1) if L is CORNA else np.stack([s * (21 + t * 6), 60.4 - t * 3.2], 1)); F += [tuple((i + o) for i in (q if s > 0 else q[::-1])) for q in f]; o += len(v)
    return np.vstack(V_), np.vstack(Q), F
def corna():
    """da che punto della maglia cominciano le corna, e quanti punti sono"""
    return -sum(2 * LATI * n * len(L) for L, n in ((CORNA, 9), (ZANNE, 4))), 2 * LATI * 9 * len(CORNA)
