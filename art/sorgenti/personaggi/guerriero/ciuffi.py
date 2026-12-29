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
    c([(14, 158, 1839), (-6, 156, 1880), (-9, 150, 1912)], 66, 3, **sopra)
    c([(27, 158, 1838), (25, 166, 1870), (31, 166, 1899)], 54, 2, **sopra)
    c([(-4, 157, 1842), (-36, 146, 1876), (-46, 142, 1900)], 58, 2, **sopra)
    c([(-20, 156, 1842), (-60, 132, 1868), (-75, 116, 1892)], 52, 2, **sopra)
    c([(-36, 153, 1838), (-76, 124, 1850), (-97, 90, 1868)], 46, 3, **sopra)
    c([(38, 156, 1834), (54, 162, 1858), (52, 180, 1878)], 44, 2, cono=1, div=6, **su_)
    c([(46, 153, 1830), (74, 138, 1850), (80, 134, 1880)], 42, 2, cono=1, div=6, **su_)
    c([(56, 147, 1827), (84, 118, 1836), (101, 100, 1850)], 40, 2, cono=1, div=6, **su_)
    for v, w in (([(20, 160, 1838), (4, 170, 1862), (-18, 160, 1884)], 24), ([(-14, 158, 1842), (-52, 148, 1856), (-80, 128, 1870)], 22)): c(v, w, 1, posa=.6, alza=11, gancio=.5)
    # sommità: dalla corona in avanti, tre file sfalsate di ciuffi larghi; ogni punta è un cono, si legge da davanti e di lato
    for r, t, w in (((-2, 40, 1885), (-14, 112, 1927), 70), ((-46, 34, 1872), (-52, 94, 1908), 52), ((34, 46, 1880), (48, 110, 1912), 60), ((56, 40, 1868), (69, 104, 1892), 44), ((-20, 8, 1876), (-42, 66, 1926), 66), ((12, 92, 1884), (18, 140, 1914), 48), ((-32, 88, 1880), (-31, 134, 1908), 48), ((10, -6, 1868), (8, 52, 1937), 74), ((-44, -4, 1862), (-55, 46, 1903), 46), ((40, -6, 1864), (46, 49, 1907), 48)):
        r, t = np.array(r, float), np.array(t, float); c([r, r + (t - r) * [.5, .62, .34], t], w, 3 if w > 51 and w < 64 else 2, posa=.46, alza=6, gancio=.50 if w > 58 else .32, div=5 if w > 64 else 6, cono=1)
    grandi = dict(posa=.55, alza=3, gancio=.34, div=5); piano = dict(posa=1., alza=3, gancio=.34, div=6)
    for s in (-1, 1):
        k = lambda *p: [np.array(q, float) * [s, 1, 1] + [0, 4 * s, -2 * s] for q in p]
        # spalla della testa: salgono di lato
        c(k((50, 30, 1870), (74, 60, 1874), (84, 92, 1889)), 34, 2, posa=.5, alza=4, cono=1); c(k((52, -10, 1860), (76, 14, 1864), (96, 40, 1874)), 34, 2, posa=.7, alza=4, cono=1); c(k((38, -18, 1860), (66, -12, 1858), (84, 0, 1858)), 34, 2, posa=.8, alza=3)
        # sotto il solco: tre piani sfalsati che vanno indietro e in giù; solo cinque punte per parte si staccano dal contorno
        c(k((70, 126, 1844), (88, 86, 1848), (90, 36, 1852)), 42, 3, **piano); c(k((80, 72, 1850), (86, 34, 1848), (106, -6, 1862)), 52, 2, cono=1, **grandi); c(k((66, 26, 1858), (76, -8, 1850), (76, -34, 1836)), 40, 3, **piano)
        c(k((62, 146, 1830), (88, 106, 1830), (92, 58, 1824)), 42, 3, **piano); c(k((86, 94, 1828), (90, 50, 1822), (109, 6, 1826)), 52, 2, cono=1, **grandi); c(k((84, 40, 1832), (82, -2, 1818), (90, -40, 1800)), 44, 2, **giu)
        c(k((76, 126, 1812), (88, 90, 1808), (91, 46, 1796)), 38, 2, **piano); c(k((90, 72, 1808), (88, 24, 1798), (98, -14, 1782)), 44, 2, cono=.8, **giu); c(k((86, 28, 1804), (78, -10, 1784), (76, -38, 1750)), 40, 3, **piano)
        c(k((84, 16, 1784), (76, -8, 1754), (78, -30, 1722)), 36, 2, **giu); c(k((78, 8, 1760), (69, -8, 1726), (64, -14, 1688)), 30, 2, **giu)
        # ciocche sottili che passano sopra quelle larghe, un poco di traverso: senza, i ciuffi sembrano foglie
        for v, w in ((((66, 134, 1834), (90, 88, 1838), (97, 40, 1838)), 15), (((84, 84, 1836), (90, 44, 1834), (99, 2, 1828)), 14), (((80, 40, 1842), (82, 0, 1836), (88, -34, 1818)), 14), (((82, 108, 1814), (90, 66, 1812), (95, 24, 1802)), 14), (((88, 50, 1812), (84, 6, 1804), (84, -30, 1772)), 14), (((58, 60, 1874), (72, 96, 1878), (76, 130, 1888)), 14)): c(k(*v), w, 1, posa=1., alza=6, gancio=.6)
        c(k((83, 90, 1806), (86, 72, 1792), (86, 50, 1777)), 26, 2, posa=1., alza=2, gancio=.2)      # l'attaccatura sopra l'orecchio: senza, resta un quadretto di pelle
        # basetta: quattro ciocche a punta, di lunghezza diversa
        for r, g, t, w in (((66, 138, 1816), (78, 118, 1782), (71, 104, 1742), 36), ((76, 112, 1808), (79, 94, 1766), (70, 84, 1724), 32), ((82, 92, 1800), (79, 78, 1758), (69, 65, 1708), 26), ((84, 78, 1796), (80, 66, 1766), (75, 58, 1734), 20)): c([np.array(p, float) * [s, 1, 1] + [0, 0, 3 * s] for p in (r, g, t)], w, 1, posa=0, alza=0, gancio=.12)
    # dietro: dalla corona, ciocche lunghe che finiscono a quote sempre diverse, con le punte che escono dalla massa
    for via, w in (([(-30, -24, 1846), (-46, -36, 1800), (-46, -50, 1744)], 44), ([(34, -24, 1848), (52, -36, 1800), (56, -50, 1736)], 44), ([(4, -28, 1838), (2, -38, 1786), (-4, -44, 1722)], 48), ([(-18, -30, 1822), (-24, -38, 1780), (-24, -44, 1712)], 40), ([(24, -30, 1826), (30, -38, 1786), (32, -45, 1716)], 38),
        ([(14, -14, 1862), (30, -34, 1838), (42, -57, 1788)], 40), ([(-12, -10, 1864), (-34, -30, 1840), (-54, -54, 1800)], 42), ([(38, 2, 1864), (62, -22, 1844), (80, -48, 1812)], 38), ([(-34, 6, 1864), (-60, -14, 1848), (-84, -42, 1822)], 38), ([(0, -20, 1858), (-6, -38, 1826), (-16, -56, 1768)], 40), ([(22, -4, 1868), (26, -34, 1846), (16, -47, 1806)], 30)): c(via, w, 3 if w > 41 else 2, posa=.62, alza=3, gancio=.24, cono=int(via[-1][2] > 1760))
    # corona vista da dietro: pochi ciuffi grandi che partono sfalsati, salgono a raggiera e cadono verso l'esterno; uno solo è il più alto
    for via, w in (([(-6, 14, 1876), (-17, -8, 1892), (-28, -22, 1915)], 50), ([(14, 10, 1876), (26, -10, 1888), (39, -20, 1903)], 46), ([(-22, 6, 1870), (-48, -10, 1878), (-76, -24, 1895)], 48), ([(28, 6, 1870), (56, -10, 1872), (87, -22, 1887)], 48)): c(via, w, 2, posa=.36, alza=3, gancio=.5, cono=1)
    c([(2, 4, 1874), (4, -20, 1866), (-6, -52, 1850)], 44, 3, posa=.6, alza=3, gancio=.3, div=6, cono=1)
    for via, w in (([(-12, -14, 1862), (-26, -42, 1846), (-30, -58, 1812)], 34), ([(18, -14, 1862), (22, -42, 1846), (30, -58, 1818)], 34)): c(via, w, 2, posa=.6, alza=2, gancio=.3, div=6)
    # nuca: punte lunghe da una a tre volte, vicine al collo
    for y, z0, z1, w in ((-50, 1752, 1692, 28), (-36, 1764, 1670, 30), (-20, 1756, 1696, 28), (-6, 1770, 1676, 32), (9, 1758, 1693, 28), (22, 1768, 1666, 30), (36, 1756, 1690, 28), (50, 1762, 1677, 28)): D = -25 + .0095 * y * y; c([(y * 1.2, -32, z0), (y * 1.1, D - 5, (z0 + z1) / 2 + 4), (y + 3 * math.sin(y), D + 7, z1)], w, 2, posa=.8, alza=1, gancio=.2)
    # fronte: ciuffi larghi che nascono lungo il solco e si aprono a ventaglio, con le punte lunghe e sottili
    for r, g, t, w, n in (((2, 160, 1840), (-60, 146, 1808), (-71, 112, 1737), 42, 3), ((41, 158, 1835), (70, 140, 1806), (71, 112, 1744), 36, 2), ((12, 162, 1845), (-42, 166, 1808), (-52, 146, 1752), 40, 2), ((38, 161, 1836), (55, 160, 1806), (50, 150, 1765), 28, 2), ((23, 163, 1845), (-16, 176, 1808), (-30, 162, 1761), 38, 2), ((31, 164, 1844), (15, 180, 1804), (-5, 172, 1753), 32, 2), ((35, 163, 1844), (38, 172, 1812), (31, 164, 1780), 28, 1)): c([r, g, t], w, n, posa=0, arco=1, alza=0, gancio=.14, div=6)
    for r, g, t, w in (((4, 162, 1840), (-50, 160, 1810), (-61, 134, 1748), 14), ((17, 166, 1846), (0, 181, 1806), (-17, 170, 1762), 13), ((37, 162, 1837), (62, 152, 1808), (62, 134, 1754), 13)): c([r, g, t], w, 1, posa=0, arco=1, alza=3, gancio=.3)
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
        solchi = np.array([(-1) ** i for i in range(K)]) * .12; solchi[[0, -1]] = 0; b = (1 - a * a) ** .75 + solchi - .12; b[[0, -1]] = -.12; zig = np.array([(-1) ** (i + col) for i in range(K)]) * (.60 if K > 3 else 0); la = w / 2 * np.interp(t, *APRE); s0 = k.get('div', 5 if n > 1 else 7); e_ = np.interp(t, [0, .2, 1], [.5, 1, .9])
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
