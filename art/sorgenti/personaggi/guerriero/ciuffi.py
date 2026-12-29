"""Capelli corti del Guerriero, rifatti da zero il 29/12/2026: pochi ciuffi grandi e pieni, larghi alla radice, una curva sola e una punta. Sostituiscono le lamelle di capelli.py solo nel taglio di serie.
Le punte stanno dove le mette la tavola di Daniele (millimetri sulla testa finita: x di lato, D quanto sta in avanti, z quota), misurate di fronte, di profilo e da dietro. Un verso solo: dal vortice sopra la fronte in avanti e in giù davanti, in alto e indietro sulla sommità, indietro sui lati, in giù sulla nuca."""
import math
import numpy as np
from mathutils import Vector
from geo import norm, V, liscio, normali_angoli
C0 = np.array([0, 66., 1790.])      # centro della testa
#        quota, mezza larghezza, davanti, dietro: il pieno dei capelli senza le punte
PIENO = [(1684, 50, 60, -14), (1700, 57, 64, -20), (1720, 66, 74, -25), (1750, 76, 100, -31), (1780, 83, 150, -34), (1810, 86, 164, -35), (1838, 84, 166, -32), (1858, 74, 158, -20), (1874, 56, 134, 4), (1883, 34, 108, 28), (1887, 4, 72, 60)]
Q = np.array(PIENO, float)
def dentro(P):
    x, D, z = P[..., 0], P[..., 1], P[..., 2]; a, f, b = [np.interp(z, Q[:, 0], Q[:, i]) for i in (1, 2, 3)]; m = np.clip(C0[1], b + 1, f - 1); r = np.where(D > m, f - m, m - b); k = ((np.abs(x) / a) ** 2.3 + (np.abs(D - m) / r) ** 2.3) ** (1 / 2.3); return np.where((z > Q[-1, 0]) | (z < 1640), 9., k)
def raggio_pieno(d):
    a, b = np.full(d.shape[:-1], 5.), np.full(d.shape[:-1], 190.)
    for _ in range(20): m = (a + b) / 2; k = dentro(C0 + d * m[..., None]) < 1; a, b = np.where(k, m, a), np.where(k, b, m)
    return a
def su(P, k=1.0):
    """il punto portato sulla superficie del pieno"""
    P = np.asarray(P, float); d = norm(P - C0); return C0 + d * (raggio_pieno(d) * k)[..., None]
# INIZIO CIUFFI. Quinto giro (77, "riporto liscio come un casco"): ogni ciuffo è una conchiglia larga di fili che nasce stretta, si apre e si chiude in una punta curva più una o due minori.
# Sulla tavola c'è un solco dal vortice sopra la fronte alla corona, da tutte e due le parti: sopra il solco i ciuffi salgono e piegano la punta in avanti, sotto scendono all'indietro. Le radici sono sfalsate, mai più di quattro vicine.
APRE = ([0, .10, .32, .48, .64, 1], [.06, .50, 1, .96, .82, .7])
def ciuffi():
    """(via, larghezza, punte, opzioni). Le punte stanno dove le mette la tavola; le radici e il ventre si appoggiano da soli sul pieno."""
    L = []; c = lambda via, w, n=2, **k: L.append((via, w, n, k)); su_ = dict(posa=.42, alza=4, gancio=.22); giu = dict(posa=.62, alza=2.5, gancio=.36, div=6)
    # dal vortice in su: una massa di ciuffi larghi che si accavallano, salgono sulla sommità e alzano la punta; a sinistra del vortice (la sua) stanno più dritti
    sopra = dict(posa=.50, alza=7, gancio=.34, div=6, cono=1)
    alza = dict(posa=.50, alza=5, gancio=.30, div=5, cono=1, ap=.80)      # cinque ciocche larghe alla base, coricate all'indietro: la radice sta sotto la frangia, la punta si stacca appena dalla sommità
    c([(-20, 152, 1842), (-64, 128, 1862), (-90, 82, 1880)], 48, 3, **alza); c([(-2, 157, 1844), (-26, 142, 1880), (-54, 96, 1904)], 50, 3, **alza)
    c([(22, 157, 1845), (17, 154, 1888), (0, 122, 1928)], 50, 3, **alza); c([(33, 156, 1843), (48, 149, 1886), (60, 108, 1914)], 46, 2, **alza); c([(44, 152, 1838), (76, 130, 1858), (98, 80, 1874)], 44, 2, **alza)
    # sommità: dalla corona in avanti, tre file sfalsate di ciuffi larghi; ogni punta è un cono, si legge da davanti e di lato
    for r, t, w in (((-2, 40, 1885), (-14, 112, 1927), 70), ((-46, 34, 1872), (-52, 94, 1908), 52), ((34, 46, 1880), (48, 110, 1912), 60), ((56, 40, 1868), (69, 104, 1892), 44), ((-20, 8, 1876), (-42, 66, 1926), 66), ((12, 92, 1884), (18, 140, 1914), 48), ((-32, 88, 1880), (-31, 134, 1908), 48), ((10, -6, 1868), (8, 52, 1937), 74), ((-44, -4, 1862), (-55, 46, 1903), 46), ((40, -6, 1864), (46, 49, 1907), 48)):
        r, t = np.array(r, float), np.array(t, float); c([r, r + (t - r) * [.5, .62, .34], t], w, 3 if w > 51 and w < 64 else 2, posa=.46, alza=6, gancio=.50 if w > 58 else .32, div=5 if w > 64 else 6, cono=1)
    grandi = dict(posa=.55, alza=3, gancio=.34, div=5); piano = dict(posa=1., alza=3, gancio=.34, div=6)
    for s in (-1, 1):
        k = lambda *p: [np.array(q, float) * [s, 1, 1] + [0, 4 * s, -2 * s] for q in p]
        # spalla della testa: salgono di lato
        c(k((50, 30, 1870), (74, 60, 1874), (84, 92, 1889)), 34, 2, posa=.5, alza=4, cono=1); c(k((52, -10, 1860), (76, 14, 1864), (96, 40, 1874)), 34, 2, posa=.7, alza=4, cono=1); c(k((38, -18, 1860), (66, -12, 1858), (84, 0, 1858)), 34, 2, posa=.8, alza=3)
        # sotto il solco: poche ciocche lunghe che scendono all'indietro seguendo il cranio, sfalsate; tre punte per parte si staccano dal contorno
        c(k((62, 138, 1846), (94, 74, 1856), (82, -14, 1846)), 46, 3, **piano); c(k((56, 66, 1868), (82, 16, 1862), (92, -36, 1838)), 46, 2, cono=.7, **giu)
        c(k((68, 138, 1830), (96, 74, 1832), (94, -18, 1816)), 46, 2, cono=.7, **giu); c(k((72, 40, 1850), (86, -4, 1838), (74, -44, 1796)), 44, 3, **piano)
        c(k((76, 122, 1816), (94, 62, 1814), (90, -20, 1786)), 42, 3, **piano); c(k((86, 78, 1806), (92, 30, 1800), (88, -28, 1760)), 42, 2, cono=.6, **giu)
        c(k((86, 40, 1804), (82, -4, 1780), (62, -36, 1730)), 38, 3, **piano); c(k((82, 12, 1780), (70, -12, 1748), (54, -26, 1712)), 28, 2, **giu)
        for v, w in ((((64, 134, 1838), (96, 70, 1844), (92, -8, 1834)), 14), (((80, 104, 1820), (96, 50, 1820), (94, -16, 1802)), 14), (((76, 30, 1844), (86, -10, 1826), (78, -44, 1776)), 13)): c(k(*v), w, 1, posa=1., alza=6, gancio=.5)
        c(k((82, 92, 1808), (85, 70, 1796), (85, 46, 1779)), 26, 2, posa=1., alza=1.5, gancio=.2)      # l'attaccatura sopra l'orecchio
        # basetta: tre ciocche corte e aderenti, così di fronte si vede l'orecchio
        for r, g, t, w in (((67, 134, 1812), (71, 116, 1782), (66, 106, 1752), 24), ((72, 112, 1806), (73, 96, 1774), (67, 86, 1734), 22), ((76, 92, 1800), (75, 80, 1770), (69, 70, 1744), 17)): c([np.array(p, float) * [s, 1, 1] + [0, 0, 3 * s] for p in (r, g, t)], w, 1, posa=0, alza=0, gancio=.12)
    # da dietro: punte irregolari che escono dal contorno sopra le orecchie, piu lunghe in alto; i due lati non sono uguali
    for r, g, t, w in (((-66, 30, 1862), (-88, 10, 1874), (-99, -4, 1892), 34), ((-74, 30, 1840), (-95, 6, 1838), (-106, -14, 1842), 38), ((-78, 20, 1820), (-93, -6, 1804), (-98, -26, 1778), 36), ((-74, 0, 1800), (-84, -20, 1778), (-88, -34, 1746), 30),
        ((68, 34, 1866), (90, 12, 1876), (98, -6, 1888), 28), ((76, 34, 1848), (97, 8, 1842), (109, -8, 1832), 38), ((78, 18, 1828), (95, -6, 1816), (101, -26, 1796), 30), ((76, 4, 1804), (88, -16, 1784), (93, -30, 1758), 34)): c([r, g, t], w, 2, posa=.42, alza=3, gancio=.22, div=6, cono=1, ap=.5)
    # dietro: dalla corona, ciocche lunghe che finiscono a quote sempre diverse, con le punte che escono dalla massa
    for via, w in (([(-30, -24, 1846), (-46, -36, 1800), (-40, -50, 1744)], 42), ([(34, -24, 1848), (52, -36, 1800), (46, -50, 1738)], 42), ([(4, -28, 1838), (2, -38, 1786), (-4, -44, 1722)], 48), ([(-18, -30, 1822), (-24, -38, 1780), (-24, -44, 1712)], 40), ([(24, -30, 1826), (30, -38, 1786), (32, -45, 1716)], 38),
        ([(14, -14, 1862), (30, -34, 1838), (42, -57, 1788)], 40), ([(-12, -10, 1864), (-34, -30, 1840), (-54, -54, 1800)], 42), ([(38, 2, 1864), (62, -22, 1844), (80, -48, 1812)], 38), ([(-34, 6, 1864), (-60, -14, 1848), (-84, -42, 1822)], 38), ([(0, -20, 1858), (-6, -38, 1826), (-16, -56, 1768)], 40), ([(22, -4, 1868), (26, -34, 1846), (16, -47, 1806)], 30)): c(via, w, 3 if w > 41 else 2, posa=.62, alza=3, gancio=.24, cono=int(via[-1][2] > 1760))
    # corona vista da dietro: due ciuffi alti, gli altri si sdraiano e scendono lunghi sul cranio, senza stella
    for via, w in (([(-6, 14, 1876), (-15, -4, 1892), (-22, -14, 1914)], 50), ([(16, 10, 1876), (26, -6, 1888), (36, -14, 1902)], 46)): c(via, w, 2, posa=.36, alza=3, gancio=.5, cono=1)
    for via, w in (([(2, 8, 1876), (4, -32, 1858), (-8, -56, 1796)], 50), ([(-24, 6, 1870), (-48, -26, 1850), (-54, -52, 1786)], 48), ([(28, 6, 1870), (52, -26, 1848), (62, -50, 1790)], 48), ([(-40, 14, 1866), (-72, -14, 1852), (-82, -44, 1812)], 44), ([(42, 14, 1866), (74, -14, 1850), (84, -44, 1816)], 44)): c(via, w, 3, posa=.8, alza=4, gancio=.3, div=6)
    for via in ([(-8, 0, 1872), (-26, -34, 1846), (-30, -56, 1792)], [(16, 0, 1872), (28, -34, 1846), (26, -56, 1782)]): c(via, 15, 1, posa=.9, alza=7, gancio=.5)
    # nuca: punte lunghe da una a tre volte, vicine al collo
    for y, x1, z0, z1, w in ((-50, -47, 1756, 1712, 26), (-37, -33, 1766, 1690, 30), (-21, -22, 1758, 1700, 26), (-7, -5, 1772, 1674, 32), (9, 8, 1758, 1692, 26), (22, 19, 1768, 1682, 30), (36, 34, 1758, 1703, 26), (50, 45, 1762, 1716, 26)): D = -25 + .0095 * y * y; c([(y * 1.2, -32, z0), ((y * 1.1 + x1) / 2, D - 5, (z0 + z1) / 2 + 4), (x1, D + 7, z1)], w, 2, posa=.8, alza=1, gancio=.2)
    # fronte: ciuffi larghi che nascono lungo il solco e si aprono a ventaglio, con le punte lunghe e sottili
    # undici ciocche tutte diverse, a una punta sola: ogni apertura fra l'una e l'altra si chiude a punta; la terza arriva fra le sopracciglia
    for r, g, t, w in (((-2, 159, 1842), (-66, 140, 1818), (-77, 108, 1750), 40), ((8, 161, 1844), (-46, 166, 1818), (-46, 154, 1756), 32), ((21, 163, 1845), (-15, 179, 1812), (-7, 169, 1750), 30), ((33, 163, 1845), (30, 177, 1812), (12, 170, 1770), 23), ((14, 162, 1845), (-30, 175, 1815), (-29, 163, 1771), 21), ((36, 162, 1844), (47, 170, 1814), (32, 164, 1779), 21), ((27, 164, 1846), (8, 181, 1814), (4, 171, 1758), 26), ((18, 163, 1845), (-22, 178, 1814), (-20, 166, 1786), 20), ((30, 164, 1846), (21, 180, 1813), (23, 168, 1789), 18), ((39, 160, 1843), (60, 158, 1814), (45, 157, 1753), 31), ((45, 157, 1839), (73, 138, 1812), (72, 110, 1744), 36)): c([r, g, t], w, 1, posa=0, arco=1, alza=0, gancio=.13, div=4 if w < 31 else 5, ap=.42)
    # sotto, quattro ciocche corte e coricate sulla fronte: coprono l'attaccatura, se no fra una ciocca e l'altra si vedeva una fascia dritta
    for r, g, t, w in (((-8, 157, 1841), (-62, 134, 1822), (-74, 118, 1788), 30), ((8, 158, 1842), (-36, 159, 1824), (-60, 142, 1797), 28), ((24, 160, 1843), (8, 171, 1825), (-10, 168, 1795), 30), ((36, 159, 1843), (46, 163, 1825), (27, 166, 1792), 32), ((44, 156, 1840), (66, 144, 1822), (55, 148, 1788), 32)): c([r, g, t], w, 1, posa=0, arco=1, alza=-3, gancio=.10, div=5, ap=.55)
    return L
def scopri(P):
    """l'orecchio resta fuori: chi gli passa davanti si ferma appena sopra"""
    P = np.array(P, float); m = liscio(10, 19, P[:, 1]) * liscio(62, 54, P[:, 1]) * liscio(60, 67, np.abs(P[:, 0])); P[:, 2] += np.maximum(0, 1773 - P[:, 2]) * m; return P
LINEE = []
def stesa(via, t, posa, alza=0, arco=0):
    """cammino liscio per i punti dati: la radice affonda nel pieno, il ventre ci si appoggia, la punta è libera"""
    V_ = np.array([np.asarray(p, float) for p in via])
    if posa: V_[0] = su(V_[0], 1.); V_[1] = su(V_[1], 1.02) if posa > .5 else V_[1]
    if len(V_) == 3: a, b, c = V_; g = 2 * b - (a + c) / 2; q = t[:, None]; P = a * (1 - q) ** 2 + 2 * g * q * (1 - q) + c * q ** 2
    b = np.clip((t - posa) / max(.12, .7 * (1 - posa)), 0, 1)[:, None] if posa else np.ones((len(t), 1)); b = b * b * (3 - 2 * b); X = su(P, 1.); f = (alza + 8) * liscio(0, .3, t)[:, None] - 8 if posa else -1.5 * (1 - liscio(0, .2, t))[:, None]; R = norm(P - C0)
    return (X * (1 - b) + P * b) + R * f * (1 - b * (t > .5)[:, None])
def crea(pelle, solo=None):
    """pelle: BVH della testa finita. Ritorna punti (metri), facce, (colonna, u, v) per la pittura, pesi, normali."""
    LINEE.clear(); rs = np.random.RandomState(11); v, f, uv, nn, wt = [], [], [], [], {k: [] for k in ('head', 'capelli_alto', 'capelli_ciuffo', 'capelli_nuca')}
    m = lambda P: np.asarray(P) * [1e-3, -1e-3, 1e-3]
    def fuori(p, agio):
        """mai dentro la pelle: si misura dal centro della testa"""
        d = p - C0; l = np.linalg.norm(d); d = d / l; h = pelle.ray_cast(Vector(m(C0 + d * 260)), Vector(m(-d)), .26)
        if h[0] is None: return p
        r = 260 - h[3] * 1e3; return p if l > r + agio else C0 + d * (r + agio)
    def foglio(X, NN, U, VV, WW, osso, punta=False):
        """una griglia righe per colonne"""
        o = len(v); r, k = X.shape[:2]
        for i in range(r):
            for j in range(k):
                v.append(X[i, j]); nn.append(NN[i, j]); uv.append((U[0], U[1][i, j], VV[i]))
                for q in wt: wt[q].append(WW[i] if q == osso else (1 - (WW[i] if osso else 0)) if q == 'head' else 0)
        for i in range(r - 1):
            for j in range(k - 1): a, b = o + i * k + j, o + i * k + j + 1; f.append((a, b, b + k, a + k) if i < r - 2 or not punta else (a, b, b + k))
    for j, (via, w, n, k) in enumerate(ciuffi()):
        t = np.linspace(0, 1, 13); P = stesa(via, t, k['posa'], k['alza'], k.get('arco', 0)); P = np.array([fuori(p, 4. if p[2] > 1700 else 2.) if i else p for i, p in enumerate(P)]); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = scopri(P); tp = P[-1]
        osso = 'capelli_alto' if tp[2] > 1876 else 'capelli_ciuffo' if k.get('arco') else 'capelli_nuca' if tp[2] < 1745 and tp[1] < 10 else None; col = int(rs.randint(1, 5)); lato = 1 if rs.rand() < .5 else -1
        T = norm(np.gradient(P, axis=0)); R = norm(P - C0); B = norm(np.cross(T, R))
        for _ in range(3): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        z = B[6, 2]; verso = np.sign(z) if abs(z) > .35 else lato; lato = -verso; P = P + B * (verso * w * k.get('gancio', .2) * (t ** 3.5 - t))[:, None]; LINEE.append(P); T = norm(np.gradient(P, axis=0))      # la punta si piega in su, come una fiamma
        N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); K = 9 if w > 43 else 7 if w > 27 else 5 if w > 18 else 3; a = np.linspace(-1, 1, K); al = w * k.get('piatto', .20)
        solchi = np.array([(-1) ** i for i in range(K)]) * .12; solchi[[0, -1]] = 0; b = (1 - a * a) ** .75 + solchi - .12; b[[0, -1]] = -.12; zig = np.array([(-1) ** (i + col) for i in range(K)]) * (.60 if K > 3 else 0); la = w / 2 * np.maximum(np.interp(t, *APRE), k.get('ap', 0)); s0 = k.get('div', 5 if n > 1 else 7); e_ = np.interp(t, [0, .2, 1], [.5, 1, .9])
        X = P[:, None] + B[:, None] * (a[None, :, None] * la[:, None, None]) + N[:, None] * (b[None, :, None] * (al * e_)[:, None, None]); no = norm(B[:, None] * (a * .85 + zig)[None, :, None] + N[:, None] * (1.05 - .35 * a * a)[None, :, None]); no = norm(no * .62 + R[:, None] * .5); ww = liscio(.15, 1, t) * .8; vv = .10 + .17 * t
        rg = [0, 2, 4, s0] if s0 > 5 else [0, 2, s0]; foglio(X[rg], no[rg], (col, np.repeat((a * .8)[None], len(rg), 0)), vv[rg], ww[rg], osso)
        # le punte: il foglio si divide in due o tre lingue, ognuna si chiude per conto suo
        u1, u2 = rs.uniform(.68, .80), rs.uniform(.78, .90); tagli = [(0, K - 1, 1.)] if n < 2 or K < 5 else {5: [(0, 2, 1.), (2, 4, u2)], 7: [(0, 4, 1.), (4, 6, u2)] if n < 3 else [(0, 1, u1), (1, 4, 1.), (4, 6, u2)], 9: [(0, 6, 1.), (6, 8, u2)] if n < 3 else [(0, 2, u1), (2, 6, 1.), (6, 8, u2)]}[K]
        for q, (c0, c1, lu) in enumerate(tagli):
            if lato < 0: c0, c1 = K - 1 - c1, K - 1 - c0
            cc = np.arange(c0, c1 + 1); E = np.linspace(0, 1, 5); tt = t[s0] + E * (lu - t[s0]); I = lambda A: np.stack([np.interp(tt, t, A[:, i]) for i in range(3)], 1); Pt, Bt, Nt, Rt = I(P), norm(I(B)), norm(I(N)), norm(I(R)); am = a[cc].mean(); h0 = (a[cc[-1]] - a[cc[0]]) / 2; rest = np.interp(E, [0, .2, .45, .7, .88, 1], [1, .84, .60, .35, .15, .0]); x = (a[cc] - am) / h0
            fine = 0 if lu == 1. else am * 1.25 + .25 * np.sign(am); mez = am + (fine - am) * E ** 1.3 if lu == 1. else am + (fine - am) * E; aa = mez[:, None] + x[None] * h0 * rest[:, None]; bb = b[cc][None] * (1 - E[:, None]) + ((1 - x * x) * h0 * rest[:, None] * 1.1 - .1) * E[:, None]; gi = 0 if lu == 1. else -1.5 * E
            Y = Pt[:, None] + Bt[:, None] * (aa * la[s0])[..., None] + Nt[:, None] * (bb * al * e_[s0] + (np.ones(5) * gi)[:, None])[..., None]; no = norm(Bt[:, None] * (x * .8 * E[:, None] + a[cc] * .85 * (1 - E[:, None]) + zig[cc] * (1 - .5 * E[:, None]))[..., None] + Nt[:, None] * .9); no = norm(no * .62 + Rt[:, None] * .5); tv = np.interp(tt, t, ww); 
            U_ = np.clip(np.repeat((a[cc] * .8)[None], 5, 0), -.8, .8)
            if k.get('cono') and lu == 1.: sp = h0 * rest * la[s0] * k['cono'] * liscio(0, .35, E); Q_ = Pt + Bt * (mez * la[s0])[:, None] - Nt * sp[:, None]; Bq = Bt * .7; foglio(np.stack([Y[:, -1], Q_, Y[:, 0]], 1), norm(np.stack([Bq + Rt * .5, Rt * .5 - Nt * .4, Rt * .5 - Bq], 1)), (col, np.tile([.35, 0, -.35], (5, 1))), .10 + .17 * (t[s0] + E * (1 - t[s0])), tv, osso, True)      # chiglia: la punta che esce dalla massa è piena, non una lama
            foglio(Y, no, (col, U_), .10 + .17 * (t[s0] + E * (1 - t[s0])), tv, osso, True)
    return m(np.array(v)), f, uv, {q: np.array(x) for q, x in wt.items()}, np.array(nn) * [1, -1, 1]
def guscio(pelle, G=36, H=20):
    """Il pieno sotto i ciuffi: chiude tutto, più basso delle punte, con l'attaccatura al suo posto. Ritorna la griglia in metri (H, G+1, 3)."""
    ph = np.linspace(-math.pi, math.pi, G + 1); orlo = np.interp(np.abs(ph), [0, .40, .62, .82, 1.0, 1.15, 1.35, 1.52, 1.68, 2.02, 2.2, 2.45, math.pi], [1816, 1814, 1804, 1788, 1764, 1748, 1740, 1752, 1776, 1776, 1742, 1722, 1714]); o = np.zeros((H, G + 1, 3))
    for j, p in enumerate(ph):
        a, b = .05, 2.8; dd = lambda th: np.array([math.sin(th) * math.sin(p), math.sin(th) * math.cos(p), math.cos(th)])
        for _ in range(20): q = (a + b) / 2; d = dd(q); a, b = (q, b) if (C0 + d * raggio_pieno(d))[2] > orlo[j] else (a, q)
        for i in range(H):
            t = i / (H - 1); d = dd(.01 + (a - .01) * t); r = float(raggio_pieno(d)) * .98; h = pelle.ray_cast(Vector((C0 + d * 260) * [1e-3, -1e-3, 1e-3]), Vector(-d * [1, -1, 1]), .26); k = 260 - h[3] * 1e3 if h[0] is not None else r - 8; r = max(k + 2.5, r + (k + 1.5 - r) * float(liscio(.72, 1, t))); o[i, j] = C0 + d * r
    return o * [1e-3, -1e-3, 1e-3]
def dritte(v, f, nome, N=None):
    """Ogni faccia guarda in fuori. Girate al contrario il gioco rovescia la luce: la sommità restava buia e il sotto chiaro."""
    v = np.asarray(v, float); c = C0 * [1e-3, -1e-3, 1e-3]; g = 0; o = []
    for q in f:
        a = v[list(q)]; n = np.cross(a[1] - a[0], a[2] - a[0]) if len(q) == 3 else np.cross(a[2] - a[0], a[3] - a[1]); g += float(n @ (norm(a.mean(0) - c) if N is None else np.asarray(N)[list(q)].mean(0))); o.append(q[::-1])
    if nome: print(nome, 'facce verso', 'fuori' if g > 0 else 'dentro: girate')
    return f if g > 0 else o
def coperture(pelle, m_, v, f):
    """Dove fra un ciuffo e l'altro si vede ancora il pieno: si guarda da trentadue parti, si mette lì un ciuffo piatto nel verso dei vicini, e si riguarda. Così non resta nessuna fessura scura."""
    from mathutils.bvhtree import BVHTree
    g = m_.reshape(15, -1, 3); no = norm(np.cross(np.gradient(g, axis=1), np.gradient(g, axis=0))); no = np.where((no * (g - C0 * [1e-3, -1e-3, 1e-3])).sum(-1, keepdims=True) < 0, -no, no); P, N = [], []
    for i in range(g.shape[0] - 1):
        for j in range(g.shape[1] - 1):
            for a in (.25, .75):
                for b in (.25, .75): q = lambda k: (k[i, j] * (1 - a) + k[i + 1, j] * a) * (1 - b) + (k[i, j + 1] * (1 - a) + k[i + 1, j + 1] * a) * b; P.append(q(g)); N.append(q(no))
    P, N = np.array(P), norm(np.array(N)); viste = [np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]) for e in (0, .3, .7) for a in np.arange(10) * math.pi / 5] + [np.array([0, 0, 1.])]
    mez = np.vstack(LINEE); ver = np.vstack([norm(np.gradient(q, axis=0)) for q in LINEE]); extra = []; vv, ff = np.asarray(v), list(f)
    for giro in range(4):
        t = BVHTree.FromPolygons(vv.tolist(), ff); buchi = [i for i in range(len(P)) if any(N[i] @ d > .25 and t.ray_cast(Vector(P[i] + N[i] * .0006), Vector(d), .3)[0] is None for d in viste)]; print('fessure', giro, len(buchi), 'su', len(P))
        if len(buchi) < 6: break
        S = P[buchi] * [1e3, -1e3, 1e3]; vivi = np.ones(len(S), bool)
        while vivi.any():
            k = [np.sum(np.linalg.norm(S[vivi] - q, axis=1) < 16) for q in S]; c = S[int(np.argmax(np.where(vivi, k, -1)))]; vivi &= np.linalg.norm(S - c, axis=1) > 15; e = np.exp(-(np.linalg.norm(mez - c, axis=1) / 14) ** 2) + 1e-9; d = (ver * e[:, None]).sum(0); R = norm(c - C0); d = norm(d - R * (d @ R)); extra.append((c, d))
        w = [corpo_piatto(pelle, c, d) for c, d in extra]; o = len(v); vv, ff = np.vstack([v] + [q[0] for q in w]), list(f)
        for q in w: ff += [tuple(i + o for i in k) for k in q[1]]; o += len(q[0])
    return [corpo_piatto(pelle, c, d) for c, d in extra]
def corpo_piatto(pelle, c, d, lungo=60, w=36):
    """un ciuffo basso steso sul pieno, centrato in c: ritorna punti in metri, facce, (colonna, u, v), normali"""
    t = np.array([0, .3, .65, 1]); P = np.array([c + d * lungo * (k - .42) for k in t]); P = scopri(np.array([su(p, 1.0) for p in P])); R = norm(P - C0); m = np.array([1e-3, -1e-3, 1e-3]); r = []
    for p, n in zip(P, R): h = pelle.ray_cast(Vector((C0 + n * 260) * m), Vector(-n * m * 1e3), .26); r.append(0 if h[0] is None else 260 - h[3] * 1e3)
    P = C0 + R * np.maximum(np.linalg.norm(P - C0, axis=1) + 1.2, np.array(r) + 3.0)[:, None]; T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R)); la = w / 2 * np.array([.05, 1, .8, .02]); v, u, nn, f = [], [], [], []
    for i in range(4):
        for a, b in ((-1, -1.6), (0, 1.1), (1, -1.6)): v.append(P[i] + B[i] * a * la[i] + R[i] * b); u.append((0, a * .8, .10 + .17 * t[i])); nn.append(norm(B[i] * a * .8 + R[i]))
    for i in range(3):
        for j in range(2): a = i * 3 + j; f.append((a, a + 1, a + 4, a + 3))
    v, nn = np.array(v) * m, np.array(nn) * [1, -1, 1]; return v, dritte(v, f, None, nn), u, nn
def metti(pz):
    """Al posto delle lamelle, dopo la pittura e la fisionomia: stesse immagini, stesse ossa."""
    from mathutils.bvhtree import BVHTree
    P = {p.nome: p for p in pz}; t = P['testa']; b = BVHTree.FromPolygons(np.asarray(t.v).tolist(), [list(q) for q in t.f]); m, c = P['massa'], P['capelli']; g = guscio(b, 40, 15); assert g.size == m.v.size; m.v = g.reshape(-1, 3); q = m.uv[:, 1] / m.uv[:, 1].max(); m.uv[:, 1] = np.interp(q, [0, .88, 1], [0, .66, 1]) * m.uv[:, 1].max()      # i fili staccati solo sull'orlo: più su il guscio è pieno
    m.f = dritte(m.v, m.f, 'guscio'); v, f, uv, w, n = crea(b); f = dritte(v, f, 'ciuffi', n)
    for v2, f2, u2, n2 in coperture(b, m.v, v, f): o = len(v); v = np.vstack([v, v2]); f = f + [tuple(i + o for i in q) for q in f2]; uv = uv + u2; n = np.vstack([n, n2]); w = {k: np.r_[q, np.full(len(v2), 1. if k == 'head' else 0.)] for k, q in w.items()}
    u = np.array(uv); c.v, c.f, c.pesi = v, f, w; c.uv = np.stack([(u[:, 0] + .5 + u[:, 1] * .5) / 6 * c.dim[0], u[:, 2] * c.dim[1]], 1); c.att = {}; c.extra = {'N': norm(n)}; print('ciuffi', sum(len(q) - 2 for q in f), 'triangoli')
