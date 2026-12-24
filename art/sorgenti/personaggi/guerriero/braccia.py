"""Braccia scolpite sulla tavola: larghezze misurate sulla tavola, muscoli e vene scolpiti da noi (rilievo vero più mappa delle normali)."""
import math
import numpy as np
from geo import *
NT, NU = 46, 32                      # anelli e lati
T0, T1 = -.34, 1.36                  # 0 spalla, 1 gomito, 2 polso
#      T      avanti  dietro  fuori  dentro   (metri dall'asse dell'osso)
RAGGI = [(-.34, .070, .070, .050, .085), (-.12, .080, .078, .054, .092), (.02, .081, .078, .058, .090), (.25, .070, .072, .056, .076), (.5, .073, .070, .055, .074), (.75, .067, .058, .052, .068), (.95, .058, .050, .047, .058), (1.08, .056, .046, .047, .054), (1.25, .054, .046, .050, .050), (1.36, .050, .044, .046, .046)]

def asse(c):
    S, E, F = c.ossa['upperarm_l'][0], c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]
    P = lambda T: np.where((T <= 1)[:, None], S + (E - S) * T[:, None], E + (F - E) * (T - 1)[:, None])
    T = np.linspace(T0, T1, 341); A = P(T); k = T < .12       # sopra la spalla l'asse piega verso il collo
    L = np.linalg.norm(E - S); d0 = norm(V(.86, -.02, -.42)); A[k] = S + (E - S) * .12 + d0 * (T[k] - .12)[:, None] * L
    for _ in range(90): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    D = norm(np.gradient(A, axis=0)); av = norm(V(0, -1, 0) - D * (D @ V(0, -1, 0))[:, None]); fu = np.cross(D, av); fu = np.where((fu @ V(1, 0, .6))[:, None] < 0, -fu, fu); return T, A, D, av, fu
LA, LG = .281, .066                  # metri per unità di T e raggio medio: servono a misurare le distanze sulla pelle
def _tratto(T, A, P, w0, w1, wm=None):
    """Quanto un punto (T, angolo) è vicino alla linea P [(T, gradi)...] larga w (metri): 1 al centro, 0 fuori."""
    from scultura import curva2
    P = curva2([(a * LA, math.radians(b) * LG) for a, b in P], 24); W = np.interp(np.linspace(0, 1, 24), [0, .5, 1], [w0, wm or (w0 + w1) / 2, w1]); best = np.full(T.shape, 9.0)
    for g in (-2 * math.pi, 0, 2 * math.pi):
        X, Y = T * LA, (A + g) * LG
        if Y.max() < P[:, 1].min() - .05 or Y.min() > P[:, 1].max() + .05: continue
        for i in range(23):
            a, e = P[i], P[i + 1] - P[i]; t = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); best = np.minimum(best, np.hypot(X - a[0] - t * e[0], Y - a[1] - t * e[1]) / (W[i] + (W[i + 1] - W[i]) * t))
    return np.exp(-(best * 1.5) ** 2)
def muscoli(T, A):
    """Anatomia scolpita da noi: pance dei muscoli e solchi che le separano. T 0 spalla, 1 gomito, 2 polso; angolo 0 davanti, 90 fuori, 180 dietro."""
    A = (np.asarray(A) + math.pi) % (2 * math.pi) - math.pi; q = lambda *a, **k: _tratto(T, A, *a, **k)
    pance = [([(-.22, 60), (.05, 45), (.30, 62)], .030, .016, .0050), ([(-.24, 95), (.05, 92), (.38, 82)], .032, .016, .0060), ([(-.20, 135), (.05, 140), (.28, 112)], .030, .014, .0050), ([(.34, -4), (.60, 2), (.88, -8)], .026, .016, .0095), ([(.36, -40), (.62, -34), (.86, -26)], .020, .014, .0050), ([(.18, 146), (.40, 140), (.64, 128)], .024, .014, .0085), ([(.20, -148), (.44, -146), (.72, -138)], .026, .014, .0075), ([(.52, 84), (.74, 76), (.95, 62)], .016, .012, .0050), ([(.50, -170), (.75, 178), (.95, 178)], .016, .010, .0022),
        ([(.80, 70), (1.05, 52), (1.32, 22), (1.6, 8)], .022, .010, .0080), ([(.98, 112), (1.15, 104), (1.45, 96)], .020, .010, .0055), ([(1.0, 150), (1.2, 146), (1.5, 140)], .018, .009, .0045), ([(.96, -30), (1.15, -52), (1.45, -48)], .028, .012, .0070), ([(1.0, -110), (1.2, -112), (1.5, -110)], .022, .010, .0045), ([(.985, 180), (1.0, 180), (1.02, 180)], .015, .013, .0060)]
    solchi = [([(-.16, 18), (.10, 26), (.30, 52), (.46, 80)], .007, .005, .0062), ([(-.14, 172), (.10, 164), (.30, 124), (.46, 86)], .007, .005, .0058), ([(-.20, 76), (.02, 70), (.26, 72)], .005, .003, .0018), ([(-.20, 116), (.02, 118), (.24, 100)], .005, .003, .0020), ([(.44, 60), (.66, 50), (.90, 34)], .006, .004, .0046), ([(.48, 104), (.70, 100), (.92, 92)], .006, .004, .0036), ([(.30, -80), (.60, -84), (.90, -78)], .008, .005, .0050), ([(.34, -178), (.52, 176), (.68, 168)], .007, .004, .0045), ([(.66, 160), (.74, 180), (.68, -160)], .006, .005, .0030), ([(.66, 152), (.84, 158), (.98, 165)], .005, .004, .0026), ([(.66, -154), (.84, -160), (.98, -166)], .005, .004, .0026), ([(.38, -18), (.62, -16), (.84, -16)], .003, .002, .0010),
        ([(.96, 6), (1.12, -8), (1.35, -14)], .008, .004, .0048), ([(.92, 84), (1.12, 78), (1.40, 56)], .006, .004, .0040), ([(1.04, 128), (1.22, 124), (1.5, 118)], .005, .003, .0028), ([(1.04, 172), (1.25, 172), (1.5, 170)], .006, .004, .0034), ([(.90, -18), (.97, 5), (.95, 34)], .005, .004, .0022)]
    h = 0
    for P, a, b, al in pance: h = h + al * q(P, a, b)
    for P, a, b, al in solchi: h = h - al * q(P, a, b)
    return h
def vene(T, A):
    A = (np.asarray(A) + math.pi) % (2 * math.pi) - math.pi; r = 0
    for P, w in (([(.30, 28), (.46, 30), (.60, 14), (.78, 20), (.93, 8)], .0016), ([(.93, 8), (1.05, 20), (1.18, 10), (1.34, 24)], .0016), ([(.90, 6), (1.02, -14), (1.20, -10), (1.38, -26)], .0014), ([(1.06, 60), (1.18, 72), (1.32, 66)], .0013), ([(.58, 16), (.68, 0), (.80, 2)], .0011)): r = np.maximum(r, _tratto(T, A, P, w, w * .8))
    return r
def crea(c):
    Tf, A, D, av, fu = asse(c); T = T0 + (T1 - T0) * np.linspace(0, 1, NT); I = lambda M: np.stack([np.interp(T, Tf, M[:, k]) for k in range(3)], 1); A, av, fu = I(A), norm(I(av)), norm(I(fu)); ang = np.linspace(-math.pi, math.pi, NU + 1); K = np.array(RAGGI)
    ra = [np.interp(T, K[:, 0], K[:, i]) for i in range(1, 5)]; B = np.zeros((NT, NU))
    for j in range(NT):
        for i, q in enumerate(ang[:-1]): B[j, i] = min(raggio(c.t, A[j], av[j] * math.cos(q) + fu[j] * math.sin(q), maxd=.14) or .10, .10)
    for _ in range(3): B = (np.roll(B, 1, 1) + 2 * B + np.roll(B, -1, 1)) / 4; B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
    ca, sa = np.cos(ang[:-1]), np.sin(ang[:-1]); e1 = np.where(ca > 0, ra[0][:, None], ra[1][:, None]); e2 = np.where(sa > 0, ra[2][:, None], ra[3][:, None]); E = 1 / np.sqrt((ca / e1) ** 2 + (sa / e2) ** 2); E = E * (1 + .05 * np.sin(2 * ang[:-1]) ** 2)
    k = liscio(-.22, .10, T)[:, None] * np.where(sa < 0, liscio(-.05, .40, T)[:, None], 1.0); R = B * (1 - k) + (E * .72 + .28 * B * (E.mean(1) / B.mean(1))[:, None]) * k
    R = R + muscoli(*np.meshgrid(T, ang[:-1], indexing='ij')) * liscio(-.26, -.05, T)[:, None]
    # scavo netto fra deltoide e braccio, gomito più ossuto dietro
    R = np.c_[R, R[:, 0]]; G = A[:, None] + (av[:, None] * np.cos(ang)[None, :, None] + fu[:, None] * np.sin(ang)[None, :, None]) * R[..., None]
    g = griglia('braccio_l', G, 'braccio', dens=1.25, angolo=180); N = normali_vertici(g.v, g.f); C = np.repeat(A[:, None], NU + 1, 1).reshape(-1, 3)
    if ((g.v - C) * N).sum(1).mean() < 0: g.f = [q[::-1] for q in g.f]
    TT, AA = np.repeat(T[:, None], NU + 1, 1).ravel(), np.tile(ang, NT); g.pesi = c.pesi(g.v)
    g.att['arto'] = np.stack([TT, AA], 1); return g
