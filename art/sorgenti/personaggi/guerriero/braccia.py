"""Braccia scolpite sulla tavola: larghezze lette da fronte, retro e profilo, muscoli e vene dalla pittura (rilievo vero più mappa delle normali)."""
import math
import numpy as np
from geo import *
import foto
PX = 1 / 392                         # metri per pixel dei ritagli
NT, NU = 46, 32                      # anelli e lati
T0, T1 = -.34, 1.36                  # 0 spalla, 1 gomito, 2 polso
# righe (T, bordo esterno x y, bordo interno x y) nei ritagli
_f = lambda x, y: (120 + x / 4, y / 4)
_r = lambda x, y: (x / 3, y / 3)
_p = lambda x, y: (x / 3 - 334, y / 3)
FRONTE = [(-.34, *_f(470, 532), *_f(592, 600)), (-.25, *_f(425, 545), *_f(597, 632)), (0, *_f(350, 605), *_f(598, 716)), (.25, *_f(329, 700), *_f(534, 775)), (.5, *_f(288, 788), *_f(498, 880)), (.75, *_f(257, 862), *_f(456, 955)), (1, *_f(220, 957), *_f(400, 1036)), (1.2, *_f(196, 1006), *_f(372, 1104)), (1.36, *_f(200, 1010), *_f(352, 1128))]
RETRO = [(-.34, *_r(230, 430), *_r(262, 428)), (-.25, *_r(205, 442), *_r(270, 445)), (0, *_r(170, 492), *_r(284, 520)), (.25, *_r(162, 546), *_r(288, 582)), (.5, *_r(143, 620), *_r(286, 652)), (.75, *_r(130, 692), *_r(264, 716)), (1, *_r(103, 762), *_r(225, 788)), (1.2, *_r(92, 815), *_r(215, 838)), (1.36, *_r(92, 840), *_r(212, 850))]
PROF = [(-.34, *_p(1130, 415), *_p(1225, 415)), (-.25, *_p(1115, 432), *_p(1250, 428)), (0, *_p(1088, 490), *_p(1274, 492)), (.25, *_p(1085, 560), *_p(1246, 566)), (.5, *_p(1079, 624), *_p(1245, 640)), (.75, *_p(1092, 700), *_p(1233, 706)), (1, *_p(1091, 770), *_p(1214, 762)), (1.2, *_p(1101, 822), *_p(1222, 785)), (1.36, *_p(1104, 834), *_p(1224, 790))]
#      T      avanti  dietro  fuori  dentro   (metri dall'asse dell'osso)
RAGGI = [(-.34, .070, .070, .050, .085), (-.12, .082, .080, .068, .092), (.02, .083, .080, .073, .090), (.25, .070, .072, .064, .076), (.5, .073, .070, .058, .076), (.75, .067, .058, .052, .068), (.95, .058, .050, .047, .058), (1.08, .056, .046, .047, .054), (1.25, .054, .046, .050, .050), (1.36, .050, .044, .046, .046)]

def asse(c):
    S, E, F = c.ossa['upperarm_l'][0], c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]
    P = lambda T: np.where((T <= 1)[:, None], S + (E - S) * T[:, None], E + (F - E) * (T - 1)[:, None])
    T = np.linspace(T0, T1, 341); A = P(T); k = T < .12       # sopra la spalla l'asse piega verso il collo
    L = np.linalg.norm(E - S); d0 = norm(V(.86, -.02, -.42)); A[k] = S + (E - S) * .12 + d0 * (T[k] - .12)[:, None] * L
    for _ in range(90): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    D = norm(np.gradient(A, axis=0)); av = norm(V(0, -1, 0) - D * (D @ V(0, -1, 0))[:, None]); fu = np.cross(D, av); fu = np.where((fu @ V(1, 0, .6))[:, None] < 0, -fu, fu); return T, A, D, av, fu
def coordinate(T, ang):
    """Bozza per ogni punto (T, angolo): 0 davanti, +90 fuori, 180 dietro."""
    out = []
    for nome, K, fa in (('fronte', FRONTE, 0.0), ('retro', RETRO, math.pi), ('profilo', PROF, math.pi / 2)):
        g = foto.riga(T, foto.dentro(nome, K)); s = .5 - .5 * np.sin(ang) if nome != 'profilo' else .5 + .5 * np.cos(ang); X, Y = g(np.clip(s, .035, .965)); w = np.clip(np.cos(ang - fa), 0, 1)
        if nome == 'profilo': w = w * .92
        else: w = np.maximum(w, .02 + .75 * (np.sin(ang) < 0) * np.abs(np.cos(ang)))       # il lato interno non si vede di profilo: lo coprono fronte e retro
        out.append((nome, X, Y, w))
    return out
def muscoli(nt=420, nu=300):
    """Rilievo dei muscoli dalla pittura: banda larga (forma) in metri, sulla griglia T x angolo."""
    T, a = np.meshgrid(np.linspace(T0, T1, nt), np.linspace(-math.pi, math.pi, nu, endpoint=False), indexing='ij'); num, den = 0, 0
    for n, X, Y, w in coordinate(T, a): q = w ** 5 + 1e-9; num = num + foto.lum(foto.leggi(n, X, Y)) * q; den = den + q
    L = np.log(num / den + .03); m = 3; W = np.concatenate([L[:, -nu // m:], L, L[:, :nu // m]], 1); px = nt / (1.70 * .281); b = foto.sfoca(W, .0035 * px) - foto.sfoca(W, .024 * px); b = b[:, nu // m:nu // m + nu]
    return np.clip(b, -.35, .28)
def crea(c):
    Tf, A, D, av, fu = asse(c); T = T0 + (T1 - T0) * np.linspace(0, 1, NT); I = lambda M: np.stack([np.interp(T, Tf, M[:, k]) for k in range(3)], 1); A, av, fu = I(A), norm(I(av)), norm(I(fu)); ang = np.linspace(-math.pi, math.pi, NU + 1); K = np.array(RAGGI)
    ra = [np.interp(T, K[:, 0], K[:, i]) for i in range(1, 5)]; B = np.zeros((NT, NU))
    for j in range(NT):
        for i, q in enumerate(ang[:-1]): B[j, i] = min(raggio(c.t, A[j], av[j] * math.cos(q) + fu[j] * math.sin(q), maxd=.14) or .10, .10)
    for _ in range(3): B = (np.roll(B, 1, 1) + 2 * B + np.roll(B, -1, 1)) / 4; B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
    ca, sa = np.cos(ang[:-1]), np.sin(ang[:-1]); e1 = np.where(ca > 0, ra[0][:, None], ra[1][:, None]); e2 = np.where(sa > 0, ra[2][:, None], ra[3][:, None]); E = 1 / np.sqrt((ca / e1) ** 2 + (sa / e2) ** 2); E = E * (1 + .05 * np.sin(2 * ang[:-1]) ** 2)
    k = liscio(-.22, .10, T)[:, None] * np.where(sa < 0, liscio(-.05, .40, T)[:, None], 1.0); R = B * (1 - k) + (E * .72 + .28 * B * (E.mean(1) / B.mean(1))[:, None]) * k
    M = muscoli(); M = foto.sfoca(np.concatenate([M, M, M], 1), 4)[:, 300:600]; yi = np.clip((T - T0) / (T1 - T0) * 419, 0, 419).round().astype(int); xi = (np.arange(NU) / NU * 300).round().astype(int) % 300
    R = R + M[yi][:, xi] * .030 * liscio(-.20, .0, T)[:, None] * liscio(1.34, 1.15, T)[:, None]
    # scavo netto fra deltoide e braccio, gomito più ossuto dietro
    R = np.c_[R, R[:, 0]]; G = A[:, None] + (av[:, None] * np.cos(ang)[None, :, None] + fu[:, None] * np.sin(ang)[None, :, None]) * R[..., None]
    g = griglia('braccio_l', G, 'braccio', dens=1.25, angolo=180); N = normali_vertici(g.v, g.f); C = np.repeat(A[:, None], NU + 1, 1).reshape(-1, 3)
    if ((g.v - C) * N).sum(1).mean() < 0: g.f = [q[::-1] for q in g.f]
    TT, AA = np.repeat(T[:, None], NU + 1, 1).ravel(), np.tile(ang, NT); g.pesi = c.pesi(g.v)
    for n, X, Y, w in coordinate(TT, AA): foto.segna(g, n, X, Y, w)
    g.att['arto'] = np.stack([TT, AA], 1); return g
