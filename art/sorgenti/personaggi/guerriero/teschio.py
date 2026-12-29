"""Teschio di belva a facce per bracciale e ginocchiera del Guerriero (29/12/2026): disegno nostro, spigoli vivi, orbite incavate, muso che sporge due centimetri, zanne. Prima era un drago tondo con i baffi: da lontano sembrava un polpo.
Un punto = (x di lato, y dalla nuca al muso, h quanto sporge), millimetri; la metà di destra si specchia. La stessa forma fa la maglia e il rilievo della pittura, così luce e colore vanno d'accordo."""
import functools
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
P = dict(c0=(0, 6, 5), c1=(0, 20, 17), c2=(0, 37, 20), c3=(0, 50, 15), c4=(0, 68, 21), c5=(0, 80, 23), c6=(0, 88, 12), c7=(0, 93, 14), c8=(0, 100, 3),
    a0=(37, -19, 14), a1=(14, 9, 12), a2=(35, 14, 5), a3=(25, 14, 15),                       # orecchio-corno a punta, con la sua costola
    b1=(8, 40, 20), b2=(20, 32, 22), b3=(33, 25, 14), b4=(40, 30, 3),                        # arcata: sporge sopra l'orbita
    s1=(10, 45, 13), s2=(17, 54, 12), s3=(28, 52, 11), s4=(35, 40, 10),                      # bordo di sotto dell'orbita
    o1=(13, 41, 4), o2=(20, 47, 1.5), o3=(28, 44, 1.5), o4=(30, 36, 3), o5=(20, 37, 1.5),    # fondo dell'orbita
    k1=(38, 50, 9), k2=(31, 63, 8), k3=(42, 47, 0), k4=(35, 67, 0),                          # zigomo
    m1=(8, 60, 16), m2=(9, 78, 19), m3=(5, 87, 9), m4=(9, 91, 15), n1=(19, 64, 8), n2=(17, 82, 10), n3=(14, 95, 8), g1=(24, 70, 0), g2=(21, 85, 0), g3=(16, 101, 0), r1=(8, 103, 0))
SP = 'c1 c2,c2 c3,c3 c4,c4 c5,c1 a1,a1 a3,a3 a0,a0 a1,a0 a2,c2 b1,b1 b2,b2 b3,b3 b4,b1 s1,s1 s2,s2 s3,s3 s4,s4 b3,s1 o1,o1 o2,o2 o3,o3 o4,o4 o5,o5 o1,b2 o5,s4 o4,s3 k1,k1 k2,k2 n1,n1 n2,n2 n3,c3 m1,m1 m2,m2 c5,m2 m4,m4 m3,m3 c6,m4 n3,m1 s2,a2 b3,c7 m4,c5 m3'.split(',')
ZANNE = [(13, 95, 7, 4.2, 15), (6.5, 97, 9, 3.0, 9), (17.5, 86, 7, 3.0, 9)]      # x, y, h, larghezza, lunghezza
@functools.lru_cache(None)
def rete():
    """punti (n, 3) in millimetri e triangoli"""
    n, v = {}, []
    for s in (1, -1):
        for k, (x, y, h) in P.items():
            if s < 0 and x == 0: n[k, s] = n[k, 1]; continue
            n[k, s] = len(v); v.append((s * x, y, h))
    e = sorted({tuple(sorted((n[a, s], n[b, s]))) for q in SP for a, b in (q.split(),) for s in (1, -1)}); orlo = [n[k, 1] for k in ('c0', 'a1', 'a0', 'a2', 'b4', 'k3', 'k4', 'g1', 'g2', 'g3', 'r1', 'c8')]; giro = orlo + [n[k, -1] for k in ('r1', 'g3', 'g2', 'g1', 'k4', 'k3', 'b4', 'a2', 'a0', 'a1')]
    r = delaunay_2d_cdt([Vector(q[:2]) for q in v], e, [giro], 1, 1e-6); assert len(r[0]) == len(v), 'spigoli che si incrociano'; o = [q[0] for q in r[3]]; V_ = np.array([v[i] for i in o], float)
    F = [tuple(t) if np.linalg.det((V_[list(t[1:])] - V_[t[0]])[:, :2]) > 0 else tuple(t[::-1]) for t in r[2]]; inv = {i: j for j, i in enumerate(o)}; return V_, F, [inv[i] for i in giro]
def quota(x, y):
    """rilievo (mm) e dentro/fuori nel punto (x, y): per la pittura"""
    v, F, _ = rete(); h, m = np.zeros(x.shape), np.zeros(x.shape)
    for t in F:
        a, b, c = v[list(t)]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; k = (u >= -1e-6) & (w >= -1e-6) & (u + w <= 1 + 1e-6); h[k] = (a[2] + u * (b[2] - a[2]) + w * (c[2] - a[2]))[k]; m[k] = 1
    return h, m
def maglia(sotto=4.):
    """tutto chiuso ai lati, con le zanne: punti (x, y, h), punti da cui prendere la pittura (x, y), facce"""
    v, F, giro = rete(); n = len(v); V_ = [*map(tuple, v)]; q = [(a, b) for a, b, _ in v]; F = list(F); k = {i: n + j for j, i in enumerate(giro)}
    for i in giro: V_.append((v[i][0], v[i][1], -sotto)); q.append((v[i][0] * .96, v[i][1]))
    for i, j in zip(giro, giro[1:] + giro[:1]): F += [(j, i, k[i]), (j, k[i], k[j])]
    for x, y, h, w, l in ZANNE:
        for s in (1, -1):
            o = len(V_); V_ += [(s * x - w / 2, y, h), (s * x + w / 2, y, h), (s * x, y + 1, h + w * .7), (s * x * .96, y + l, h - 3)]; q += [(s * 8.6, 78)] * 3 + [(s * 8, 70)]; F += [(o, o + 2, o + 3), (o + 2, o + 1, o + 3), (o + 1, o, o + 3)]
    return np.array(V_, float), np.array(q, float), F
