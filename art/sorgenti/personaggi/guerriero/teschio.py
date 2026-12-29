"""Testa di drago scavata per bracciale e ginocchiera del Guerriero (terzo giro, 29/12/2026): disegno nostro. Fronte larga con le corna piegate indietro, orbite fonde, muso lungo e stretto con le zanne; dagli zigomi e dalla punta del muso scendono tre creste che si spengono nella piastra a metà avambraccio.
Misure in millimetri: x di lato, y dalla nuca al polso, h quanto sporge. Un solo rilievo fa la maglia e la pittura, così luce e colore vanno d'accordo; dove h <= 0 c'è solo la piastra."""
import numpy as np
from geo import liscio
def _curva(a, b, giro=5.):
    """una linea per punti, ammorbidita"""
    t = np.arange(a[0] - 20, a[-1] + 20, .5); q = np.interp(t, a, b); k = np.exp(-np.arange(-24, 25) ** 2 / (2 * giro ** 2)); return t, np.convolve(np.pad(q, 24, mode='edge'), k / k.sum(), 'valid')
FINE = -14, 142
FILO = _curva([-14, 0, 12, 28, 42, 54, 72, 92, 110, 122, 130, 137, 142], [0, 5, 11, 15, 14, 18, 19, 18, 18, 20.5, 19.5, 13, 0], 4)      # linea di mezzo: muso basso e lungo, quasi parallelo alla piastra, appena gonfio sulle narici
FILO_BASSO = _curva([-14, 0, 12, 28, 42, 54, 72, 92, 110, 122, 130, 137, 142], [0, 5, 13, 20, 17, 20, 20, 19, 19, 20, 18, 11, 0], 4)      # sul ginocchio
LARGO = _curva([-14, 0, 10, 24, 38, 48, 58, 70, 84, 98, 112, 124, 132, 138, 142], [9, 17, 25, 31, 36, 34, 27, 20, 16.5, 15.0, 15.5, 16.5, 14.5, 10, 4], 4)      # mezza larghezza
GANASCIA = _curva([54, 62, 72, 90, 110, 128, 140, 148, 153], [0, 21, 26.5, 25, 24, 23.5, 20.5, 15, 0], 3)      # mezza larghezza della mascella di sotto: sporge ai lati e davanti al muso, più bassa
CRESTE = [      # punti (x, y), mezza larghezza e altezza all'inizio e alla fine
    ([(0, -14), (0, 8), (0, 30)], 3.2, 3.6, 3.0, 5.5),                                 # lama sulla fronte
    ([(4, 62), (9, 49), (20, 33), (33, 17), (42, 2)], 3.6, 6.2, 5.0, 7.5),               # arcata, che va nel corno
    ([(12, 26), (20, 12), (25, -3)], 3.0, 3.6, 3.0, 5.0),                               # seconda arcata, corno piccolo
    ([(7, 55), (17, 55), (28, 49), (36, 38)], 3.0, 3.4, 3.5, 6.5),                       # bordo di sotto dell'orbita
    ([(4, 58), (7.0, 78), (8.5, 98), (8.0, 121)], 2.8, 3.4, 2.5, 5.0),                     # costa del muso
    ([(35, 36), (34.5, 52), (32, 70), (30, 92), (28, 118), (25, 150), (21, 184)], 5.0, 1.6, 8.0, .5),          # dallo zigomo giù nella piastra
    ([(0, 146), (0, 165), (0, 190)], 5.8, 1.5, 7.5, .5)]                               # dalla punta del muso giù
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
    a = np.abs(x); W = np.interp(y, *LARGO); s = a / W; h = np.interp(y, *(filo or FILO)) * np.clip(1 - .22 * s - .78 * np.clip(s, 0, 2) ** 3.4, -1, 1); h = np.where((y < FINE[0]) | (y > FINE[1]), 0, np.maximum(h, 0) * liscio(-14, -4, y))
    c = [_corda(a, y, *k) for k in CRESTE]; h = h + np.max(c[:5], 0) * liscio(1.25, .9, s); J = np.interp(y, *GANASCIA); q = a / np.maximum(J, 1); gan = np.where(J > 1.5, 10.5 * np.clip(1 - np.clip(q, 0, 2) ** 7, 0, 1) - 7.5 * liscio(6.0, 3.2, a - W) * liscio(-1.5, 0, a - W) * liscio(58, 70, y), 0)      # la gengiva è un solco: lì stanno i denti
    h = np.maximum(h, np.maximum(gan, np.maximum(c[5], c[6])))
    g = lambda cx, cy, rx, ry, an: np.hypot(((a - cx) * np.cos(an) + (y - cy) * np.sin(an)) / rx, (-(a - cx) * np.sin(an) + (y - cy) * np.cos(an)) / ry)
    orb = liscio(1.12, .72, g(20, 42.5, 10, 6.2, -.55)); h = h * (1 - .86 * orb); na = liscio(1.2, .6, g(6.4, 128, 2.6, 4.4, .35)); h = h - 7 * na * (h > 7);      # orbita e narice
    return np.maximum(h, 0), liscio(.05, .8, h)
def buio(x, y):
    """fondo delle orbite, delle narici e della bocca, per la pittura"""
    a = np.abs(x); q = np.hypot(((a - 20) * np.cos(-.55) + (y - 42.5) * np.sin(-.55)) / 10, (-(a - 20) * np.sin(-.55) + (y - 42.5) * np.cos(-.55)) / 6.2); W = np.interp(y, *LARGO)
    return np.maximum(liscio(1.05, .75, q), np.maximum(liscio(1.2, .7, np.hypot((a - 6.4) / 2.8, (y - 128) / 4.4)), .85 * liscio(4.2, 2.0, a - W) * liscio(-1.6, -.2, a - W) * liscio(60, 72, y) * liscio(147, 141, y)))
#        curva (x, y, h) dalla radice alla punta, raggio alla radice
CORNA = [([(31, 17, 6), (37, 6, 14), (39, -9, 19), (35, -26, 17), (28, -42, 9)], 8.6), ([(18, 9, 10), (22, -4, 15), (21, -18, 13)], 5.0)]
ZANNE = [([(15.5, 78, 12), (20, 80, 8), (21.5, 83, 2)], 2.3), ([(14.0, 94, 12), (18.6, 96, 8), (20.2, 99, 2)], 2.5), ([(14.6, 116, 14), (20.4, 119, 11), (22.4, 125, 0)], 3.8), ([(8.5, 134, 13), (11, 143, 10), (11.5, 151, 1)], 3.0)]      # dal labbro di sopra in giù e in fuori, la terza è il canino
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
    X = np.r_[np.arange(-44.2, 44.3, passo[0])]; X = X - X.mean(); Y = np.arange(-15, fino, passo[1]); x, y = np.meshgrid(X, Y); h = sum(p * quota(x + dx, y + dy, filo)[0] for dx, dy, p in ((0, 0, .28), (1.5, 0, .12), (-1.5, 0, .12), (0, 1.7, .12), (0, -1.7, .12), (1.3, 1.5, .06), (-1.3, 1.5, .06), (1.3, -1.5, .06), (-1.3, -1.5, .06))); H = np.where(h > .5, h, -1.6); n = len(X); vivo = h > .5; idx = np.arange(x.size).reshape(x.shape); F = []
    for i in range(len(Y) - 1):
        for j in range(n - 1):
            if not (vivo[i, j] or vivo[i, j + 1] or vivo[i + 1, j] or vivo[i + 1, j + 1]): continue
            a, b, c, d = idx[i, j], idx[i, j + 1], idx[i + 1, j + 1], idx[i + 1, j]; F += [(a, b, c), (a, c, d)] if abs(H[i, j] - H[i + 1, j + 1]) < abs(H[i, j + 1] - H[i + 1, j]) else [(a, b, d), (b, c, d)]
    us = sorted({k for f in F for k in f}); k = {a: b for b, a in enumerate(us)}; V_ = [np.stack([x.ravel(), y.ravel(), H.ravel()], 1)[us]]; Q = [V_[0][:, :2]]; F = [tuple(k[i] for i in f) for f in F]; o = len(us)
    for L, c in ((CORNA, 9), (ZANNE, 4)) if corna_ else ():
        for P, r in L:
            v, f, t = _cono(P, r, c)
            for s in (1, -1): V_.append(v * [s, 1, 1]); Q.append(np.stack([np.where(t < .3, s * 13., s * 11. - s * t * 2), 22 - t * 14], 1) if L is CORNA else np.stack([s * (18 + t * 7), 54.6 - t * 3.4], 1)); F += [tuple((i + o) for i in (q if s > 0 else q[::-1])) for q in f]; o += len(v)
    return np.vstack(V_), np.vstack(Q), F
def corna():
    """da che punto della maglia cominciano le corna, e quanti punti sono"""
    return -sum(2 * LATI * n * len(L) for L, n in ((CORNA, 9), (ZANNE, 4))), 2 * LATI * 9 * len(CORNA)
