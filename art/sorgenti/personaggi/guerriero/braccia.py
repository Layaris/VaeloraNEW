"""Braccia scolpite sulla tavola: larghezze misurate sulla tavola, muscoli e vene scolpiti da noi (rilievo vero più mappa delle normali)."""
import math
import numpy as np
from geo import *
NT, NU = 46, 32                      # anelli e lati
T0, T1 = -.34, 1.36                  # 0 spalla, 1 gomito, 2 polso
#      T      avanti  dietro  fuori  dentro   (metri dall'asse dell'osso)
RAGGI = [(-.34, .070, .070, .050, .085), (-.12, .080, .078, .054, .092), (.02, .084, .081, .068, .090), (.18, .077, .078, .067, .080), (.36, .067, .070, .050, .072), (.56, .078, .076, .054, .077), (.76, .070, .062, .050, .069), (.95, .055, .047, .043, .055), (1.08, .056, .046, .047, .054), (1.25, .054, .046, .050, .050), (1.36, .050, .044, .046, .046)]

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
def _fuso(T, A, P, w, h, sp=.62):
    """Ventre di un muscolo: fuso bombato lungo la linea P [(T, gradi)...], largo w e alto h (metri), che si assottiglia nei tendini."""
    from scultura import curva2
    n = 26; P = curva2([(a * LA, math.radians(b) * LG) for a, b in P], n); t = np.linspace(0, 1, n); W = w * (.30 + .70 * np.sin(np.pi * np.clip(t, .0, 1) ** sp) ** .8); Hh = np.sin(np.pi * np.clip(.02 + t * .96, 0, 1) ** sp) ** .7; out = np.full(T.shape, 9.0); alt = np.zeros(T.shape)
    for g in (-2 * math.pi, 0, 2 * math.pi):
        X, Y = T * LA, (A + g) * LG
        if Y.max() < P[:, 1].min() - .06 or Y.min() > P[:, 1].max() + .06: continue
        for i in range(n - 1):
            a, e = P[i], P[i + 1] - P[i]; q = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); d = np.hypot(X - a[0] - q * e[0], Y - a[1] - q * e[1]) / (W[i] + (W[i + 1] - W[i]) * q); out = np.minimum(out, d); alt = np.maximum(alt, (Hh[i] + (Hh[i + 1] - Hh[i]) * q) * np.sqrt(np.clip(1 - d * d, 0, 1)))
    return h * (alt - .35 * np.clip(out - 1, 0, 1))
#        linea (T 0 spalla, 1 gomito, 2 polso; gradi 0 davanti, 90 fuori, 180 dietro)         larghezza, altezza
MUSCOLI = [([(-.30, 38), (-.06, 32), (.16, 44), (.38, 76)], .035, .021), ([(-.32, 88), (-.05, 88), (.18, 87), (.40, 84)], .036, .031), ([(-.28, 140), (-.02, 140), (.17, 126), (.38, 94)], .034, .021),      # deltoide: tre capi
    ([(.22, 0), (.46, -8), (.68, -8), (.92, 2)], .041, .031), ([(.22, -48), (.48, -42), (.72, -34), (.92, -14)], .028, .016),                                                                               # bicipite: due capi
    ([(.44, 66), (.62, 60), (.84, 48), (.98, 36)], .021, .019),                                                                                                                                          # brachiale
    ([(.14, 158), (.34, 146), (.54, 134), (.76, 142)], .037, .028), ([(.12, -152), (.36, -146), (.58, -142), (.80, -160)], .037, .025), ([(.52, 118), (.70, 112), (.92, 118)], .018, .010),                       # tricipite: tre capi
    ([(.70, 78), (.94, 66), (1.14, 42), (1.42, 22), (1.70, 14)], .031, .021), ([(.92, 106), (1.12, 100), (1.36, 92), (1.68, 88)], .024, .015), ([(.98, 142), (1.18, 138), (1.44, 130), (1.7, 126)], .022, .012),     # avambraccio fuori
    ([(.92, -36), (1.14, -40), (1.40, -30), (1.7, -22)], .032, .017), ([(.92, -86), (1.14, -88), (1.42, -82), (1.7, -76)], .030, .015), ([(.98, -140), (1.2, -138), (1.5, -134)], .024, .010), ([(.94, 180), (1.0, 180), (1.10, 178)], .015, .010)]
def muscoli(T, A, netto=1.0):
    """Anatomia scolpita da noi: ogni muscolo è un fuso; dove due fusi si toccano nasce il solco, come nel corpo vero. netto: quanto è deciso il solco."""
    T = np.asarray(T, float); A = (np.asarray(A) + math.pi) % (2 * math.pi) - math.pi; k = 420.0 * netto; s = np.exp(np.zeros(T.shape))
    for P, w, h in MUSCOLI: s = s + np.exp(k * _fuso(T, A, P, w, h))
    return np.log(s) / k
def vene(T, A):
    A = (np.asarray(A) + math.pi) % (2 * math.pi) - math.pi; r = 0
    for P, w in (([(.30, 28), (.46, 30), (.60, 14), (.78, 20), (.93, 8)], .0016), ([(.93, 8), (1.05, 20), (1.18, 10), (1.34, 24)], .0016), ([(.90, 6), (1.02, -14), (1.20, -10), (1.38, -26)], .0014), ([(1.06, 60), (1.18, 72), (1.32, 66)], .0013), ([(.58, 16), (.68, 0), (.80, 2)], .0011)): r = np.maximum(r, _tratto(T, A, P, w, w * .8))
    return r
def crea(c):
    Tf, A, D, av, fu = asse(c); B2 = A.copy()
    for _ in range(520): B2[1:-1] = (B2[:-2] + 2 * B2[1:-1] + B2[2:]) / 4       # al gomito gli anelli girano piano: se girano di colpo si incrociano e la pelle si buca
    D = norm(np.gradient(B2, axis=0)); av = norm(V(0, -1, 0) - D * (D @ V(0, -1, 0))[:, None]); fu = np.cross(D, av); fu = np.where((fu @ V(1, 0, .6))[:, None] < 0, -fu, fu); T = T0 + (T1 - T0) * np.linspace(0, 1, NT); A = A + V(0, 0, .030) * liscio(.42, .0, Tf)[:, None]; I = lambda M: np.stack([np.interp(T, Tf, M[:, k]) for k in range(3)], 1); A, av, fu = I(A), norm(I(av)), norm(I(fu)); ang = np.linspace(-math.pi, math.pi, NU + 1); K = np.array(RAGGI) * [1, 1.06, 1.06, 1.08, 1.05]; K[:, 1:] *= (1 + .09 * liscio(.55, .15, K[:, 0]))[:, None]
    ra = [np.interp(T, K[:, 0], K[:, i]) for i in range(1, 5)]; B = np.zeros((NT, NU))
    for j in range(NT):
        for i, q in enumerate(ang[:-1]): B[j, i] = min(raggio(c.t, A[j], av[j] * math.cos(q) + fu[j] * math.sin(q), maxd=.14) or .10, .10)
    for _ in range(3): B = (np.roll(B, 1, 1) + 2 * B + np.roll(B, -1, 1)) / 4; B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
    ca, sa = np.cos(ang[:-1]), np.sin(ang[:-1]); e1 = np.where(ca > 0, ra[0][:, None], ra[1][:, None]); e2 = np.where(sa > 0, ra[2][:, None], ra[3][:, None]); E = 1 / np.sqrt((ca / e1) ** 2 + (sa / e2) ** 2); E = E * (1 + .05 * np.sin(2 * ang[:-1]) ** 2)
    k = liscio(-.22, .10, T)[:, None] * np.where(sa < 0, liscio(-.05, .40, T)[:, None], 1.0); R = B * (1 - k) + (E * .72 + .28 * B * (E.mean(1) / B.mean(1))[:, None]) * k * .86
    R = R + muscoli(*np.meshgrid(T, ang[:-1], indexing='ij'), netto=.75) * liscio(-.26, -.05, T)[:, None]
    R = R * (1 - .17 * liscio(1.08, 1.20, T) - .22 * liscio(-.20, -.32, T))[:, None]      # sotto il bracciale la pelle rientra
    R = np.c_[R, R[:, 0]]; G = A[:, None] + (av[:, None] * np.cos(ang)[None, :, None] + fu[:, None] * np.sin(ang)[None, :, None]) * R[..., None]
    g = griglia('braccio_l', G, 'braccio', dens=1.25, angolo=180); N = normali_vertici(g.v, g.f); C = np.repeat(A[:, None], NU + 1, 1).reshape(-1, 3)
    if ((g.v - C) * N).sum(1).mean() < 0: g.f = [q[::-1] for q in g.f]
    TT, AA = np.repeat(T[:, None], NU + 1, 1).ravel(), np.tile(ang, NT); g.pesi = c.pesi(g.v)
    # al gomito i pesi vanno per anelli: presi dal corpo saltavano da un osso all'altro e la pelle si piegava su se stessa; sotto il bracciale solo l'avambraccio, come il bracciale
    k = liscio(.50, .75, TT); m = liscio(.82, 1.12, TT); g.pesi = {n: g.pesi.get(n, 0 * k) * (1 - k) + k * {'upperarm_l': 1 - m, 'lowerarm_l': m}.get(n, 0) for n in {*g.pesi, 'upperarm_l', 'lowerarm_l'}}
    g.att['arto'] = np.stack([TT, AA], 1); return g
