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
# larghezza lungo il ciuffo: di solito larga alla radice; quelli del vortice nascono da un punto, le creste si assottigliano presto
FOGLIA = ([0, .15, .32, .50, .68, .84, 1], [.70, .97, 1, .84, .54, .25, .008]); VORTICE = ([0, .15, .32, .48, .66, .84, 1], [.34, .66, .94, 1, .68, .28, .008]); FRONTE = ([0, .18, .40, .56, .72, .86, 1], [.40, .82, 1, .74, .42, .20, .006]); CRESTA = ([0, .14, .28, .44, .62, .80, 1], [.75, 1, .96, .74, .43, .19, .006])
def ciuffi():
    """(radice, gomito, punta, larghezza, compagne). La radice e il gomito si appoggiano da soli sul pieno."""
    L = []; o = lambda r, g, t, w, n=2, **k: L.append((r, g, t, w, n, k))
    # sommità, davanti: nascono dal vortice e salgono, la punta in avanti e verso sinistra di chi porta i capelli
    G = dict(piatto=.36, forma=VORTICE); o((27, 161, 1834), (38, 165, 1852), (54, 182, 1880), 32, 0, **G); o((22, 160, 1836), (12, 154, 1866), (20, 164, 1906), 40, 1, **G); o((16, 159, 1838), (-22, 148, 1862), (-26, 156, 1899), 38, 1, **G); o((30, 156, 1838), (54, 136, 1864), (78, 138, 1894), 34, 0, **G); o((10, 156, 1840), (-44, 134, 1858), (-62, 138, 1890), 36, 1, **G)
    # sommità, creste: base lunga da dietro, fronte ripido, punta in alto e in avanti. Tutte pendono dalla stessa parte
    G = dict(piatto=.40, forma=CRESTA); o((-4, 74, 1884), (10, 108, 1892), (28, 134, 1918), 44, 1, **G); o((-50, 70, 1874), (-46, 96, 1882), (-38, 114, 1912), 40, 0, **G); o((-22, 34, 1882), (-12, 68, 1894), (6, 96, 1927), 50, 1, **G); o((20, 38, 1876), (40, 66, 1884), (62, 86, 1914), 42, 0, **G); o((-60, 28, 1860), (-64, 48, 1870), (-74, 68, 1898), 34, 0, **G); o((-8, 6, 1872), (8, 28, 1884), (28, 50, 1920), 42, 0, **G); o((-34, -4, 1862), (-36, 8, 1876), (-34, 24, 1907), 38, 0, **G); o((30, -6, 1860), (38, 4, 1872), (48, 14, 1900), 34, 0, **G)
    o((4, 24, 1884), (4, -8, 1872), (0, -30, 1888), 32, 1, piatto=.32); o((44, 24, 1870), (48, -8, 1854), (56, -28, 1866), 32, 1, piatto=.32); o((-36, 24, 1872), (-44, -8, 1854), (-52, -30, 1864), 32, 1, piatto=.32); o((16, 0, 1866), (20, -34, 1846), (24, -54, 1846), 34, 1, piatto=.28); o((-18, 0, 1866), (-20, -34, 1840), (-24, -56, 1834), 34, 1, piatto=.28); o((2, -20, 1846), (4, -40, 1816), (6, -60, 1804), 34, 1, piatto=.26)
    # dietro: lunghi e aderenti, dalla sommità alla nuca; solo l'ultima parte si stacca
    for x, z0, D, z1, w in ((20, 1886, -46, 1850, 40), (-24, 1884, -47, 1842, 42), (56, 1868, -36, 1826, 38), (-60, 1868, -36, 1818, 38), (2, 1874, -52, 1812, 46), (38, 1862, -50, 1796, 42), (-42, 1862, -50, 1790, 42), (68, 1838, -34, 1782, 36), (-70, 1838, -34, 1776, 36), (16, 1834, -48, 1764, 44), (-18, 1828, -47, 1748, 44), (48, 1822, -42, 1744, 40), (-50, 1822, -42, 1738, 40)):
        o((x * .84, 0, z0), (x * .99, -34, (z0 + z1) / 2 + 3), (x * 1.04, D, z1), w, 1, piatto=.10)
    for x, z0, z1, D, w in ((-56, 1786, 1696, 0, 32), (58, 1784, 1692, 0, 32), (-36, 1792, 1684, -16, 36), (38, 1788, 1688, -16, 36), (-14, 1782, 1680, -24, 36), (16, 1778, 1683, -24, 36)): o((x * .98, -30, z0), (x, -31, (z0 + z1) / 2), (x * .98, D, z1), w, 2, piatto=.12)
    # nuca: tre file che si coprono come tegole fino al collo; l'orlo sale e scende di due centimetri, più lungo nel mezzo
    for z0, quota_, w, fila in ((1752, (1716, 1708, 1703, 1709, 1702, 1708, 1716), 30, 0), (1736, (1702, 1694, 1689, 1694, 1687, 1695, 1691, 1703), 27, 1), (1718, (1692, 1683, 1674, 1681, 1666, 1678, 1672, 1690), 24, 2)):
        n = len(quota_)
        for i, z1 in enumerate(quota_): x = (i / (n - 1) * 2 - 1) * (54 - 3 * fila); D = -27 + .0105 * x * x + 2 * fila; o((x * .98, D - 2, z0 + 3 * (i % 2)), (x * 1.0, D - 3, (z0 + z1) / 2), (x * .95 + 2.5 * math.sin(i * 2.3 + fila), D + 1, z1), w, 1, piatto=.10)
    # lati: dal vortice e dalla tempia indietro, le punte escono in fuori; in alto salgono, in basso scendono
    for s in (-1, 1):
        k = 1 if s > 0 else .97
        for r, g, t, w in (((38, 148, 1856), (66, 120, 1868), (88, 108, 1890), 34), ((48, 116, 1872), (76, 76, 1864), (98, 58, 1878), 36), ((50, 70, 1880), (74, 28, 1860), (90, 4, 1870), 34), ((48, 154, 1838), (80, 116, 1842), (110, 100, 1850), 38), ((66, 116, 1852), (87, 64, 1840), (112, 40, 1844), 40), ((74, 64, 1848), (80, 14, 1832), (94, -18, 1836), 36),
            ((60, 152, 1824), (85, 112, 1816), (110, 88, 1812), 36), ((78, 116, 1822), (88, 66, 1808), (112, 40, 1802), 40), ((84, 66, 1816), (81, 12, 1800), (96, -18, 1796), 36), ((76, 124, 1806), (86, 82, 1794), (102, 52, 1780), 34), ((86, 60, 1798), (82, 10, 1776), (92, -14, 1760), 32), ((82, 20, 1782), (74, -8, 1752), (76, -20, 1722), 30), ((76, 8, 1762), (68, -6, 1728), (68, -8, 1692), 28)):
            a = np.array([s * k, 1, 1]); c_ = np.array([0, 5 * math.sin(r[1] + s * 2), 5 * math.cos(r[2] * .7 + s)]); o(np.array(r) * a, np.array(g) * a + c_ * .5, np.array(t) * a + c_, w * .82, 1); b_ = np.array([-3 * s, -11 + 4 * s, 9 * math.cos(r[1] * .9 + s)])
            if t[1] > -10: o(np.array(r) * a + b_ * .4, np.array(g) * a + b_, np.array(t) * a + b_ * [1.6, 1.4, 1], w * .60, 0)      # una compagna più stretta riempie fra un ciuffo e l'altro
        for r, g, t, w in (((60, 30, 1868), (72, -6, 1852), (74, -36, 1836), 40), ((76, 44, 1850), (87, 0, 1834), (87, -36, 1818), 40), ((84, 46, 1824), (87, 0, 1806), (86, -36, 1790), 42), ((86, 30, 1802), (84, -8, 1780), (80, -32, 1760), 40), ((72, 10, 1842), (82, -22, 1822), (78, -44, 1796), 38), ((76, 0, 1790), (70, -22, 1760), (66, -26, 1724), 36)): a = np.array([s, 1, 1]); o(np.array(r) * a, np.array(g) * a, np.array(t) * a, w, 1, piatto=.12)      # fra i lati e la nuca
    # attorno all'orecchio: una sopra che lo scopre, una dietro, una che chiude la tempia
    for s in (-1, 1):
        for r, g, t, w in (((79, 98, 1812), (85, 68, 1801), (84, 26, 1790), 26), ((82, 28, 1800), (80, 6, 1770), (71, -6, 1730), 26), ((76, 14, 1766), (70, -2, 1734), (64, -8, 1698), 24), ((79, 96, 1806), (80, 84, 1788), (75, 72, 1762), 20)): a = np.array([s, 1, 1]); o(np.array(r) * a, np.array(g) * a, np.array(t) * a, w, 1, piatto=.12)
    # ciocca piena davanti all'orecchio, una per lato, fino a metà naso
    for s, z in ((-1, 1710), (1, 1718)): o((s * 70, 122, 1812), (s * 75, 96, 1776), (s * 67, 72, z), 36, 1, sciolta=True); o((s * 78, 96, 1806), (s * 77, 78, 1774), (s * 70, 66, z + 18), 28, 0, sciolta=True)
    # fronte: sei ciuffi larghi che nascono dal vortice e si aprono a ventaglio
    F = lambda r, g, t, w, n=0: o(r, g, t, w, n, sciolta=True, forma=FRONTE)
    F((26, 162, 1838), (-58, 146, 1806), (-71, 112, 1736), 36, 1); F((34, 160, 1838), (68, 140, 1806), (69, 112, 1746), 30, 1); F((28, 163, 1838), (-40, 166, 1806), (-51, 146, 1755), 34, 1); F((37, 163, 1837), (52, 160, 1806), (50, 150, 1766), 24); F((29, 164, 1838), (-16, 176, 1806), (-30, 162, 1763), 34); F((31, 165, 1837), (13, 180, 1802), (-5, 172, 1755), 28); F((33, 164, 1838), (38, 172, 1812), (30, 164, 1784), 32)
    return L
def scopri(P):
    """l'orecchio resta fuori: chi gli passa davanti si ferma appena sopra"""
    P = np.array(P, float); m = liscio(10, 19, P[:, 1]) * liscio(66, 58, P[:, 1]) * liscio(60, 67, np.abs(P[:, 0])); P[:, 2] += np.maximum(0, 1774 - P[:, 2]) * m; return P
def bez(a, b, c, t): t = t[:, None]; return a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t ** 2
def crea(pelle, solo=None):
    """pelle: BVH della testa finita. Ritorna punti (metri), facce, (colonna, u, v) per la pittura, pesi, normali."""
    rs = np.random.RandomState(7); v, f, uv, nn, wt = [], [], [], [], {k: [] for k in ('head', 'capelli_alto', 'capelli_ciuffo', 'capelli_nuca')}
    m = lambda P: np.asarray(P) * [1e-3, -1e-3, 1e-3]
    def fuori(p, agio):
        """mai dentro la pelle: si misura dal centro della testa"""
        d = p - C0; l = np.linalg.norm(d); d = d / l; h = pelle.ray_cast(Vector(m(C0 + d * 260)), Vector(m(-d)), .26)
        if h[0] is None: return p
        r = 260 - h[3] * 1e3; return p if l > r + agio else C0 + d * (r + agio)
    def corpo(P, w, spess, osso, col, vv=(.10, .27), forma=FOGLIA):
        """un ciuffo pieno: sezione a lente con la costola, che si stringe in una punta"""
        n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R = norm(P - C0); B = norm(np.cross(T, R))
        for _ in range(2): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); la = w / 2 * np.interp(t, *forma); al = np.minimum(la * spess * 2, w * spess)
        S_ = [(-1, -.05), (-.58, .62), (0, 1), (.58, .62), (1, -.05), (0, -.55)]; o = len(v); k = len(S_)
        for i in range(n):
            for a, b in S_: v.append(P[i] + B[i] * a * la[i] + N[i] * b * al[i]); uv.append((col, a * .80 if b > -.5 else 0, vv[0] + (vv[1] - vv[0]) * t[i])); nn.append(norm(B[i] * a * .9 + N[i] * (b + .35)) * .62 + R[i] * .62)
            ww = liscio(.15, 1, t[i]) * .8
            for q in wt: wt[q] += [ww if q == osso else (1 - (ww if osso else 0)) if q == 'head' else 0] * k
        for i in range(n - 1):
            for j in range(k): a, b = o + i * k + j, o + i * k + (j + 1) % k; f.append((a, b, b + k, a + k))
        f.append(tuple(range(o + k - 1, o - 1, -1))[:4]); f.append((o + k - 1, o + 1, o, o)[:3])
    for j, (r, g, tp, w, n, k) in enumerate(ciuffi()):
        r, g, tp = [np.asarray(q, float) for q in (r, g, tp)]; sc = k.get('sciolta'); r = su(r, .93 if not sc else .975); g = su(g, 1.03) if not sc else g; c = 2 * g - (r + tp) / 2 if not sc else 2 * g - (r + tp) / 2; t = np.linspace(0, 1, 11 if w > 30 else 9); P = bez(r, c, tp, t)
        P = np.array([fuori(p, 3.0 + 5 * (0 if sc and i > 5 else 1) * (i > 0)) for i, p in enumerate(P)]); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = scopri(P)
        osso = 'capelli_alto' if tp[2] > 1876 else 'capelli_ciuffo' if sc and tp[1] > 110 else 'capelli_nuca' if tp[2] < 1745 and tp[1] < 10 else None; col = int(rs.randint(1, 5))
        corpo(P, w, k.get('piatto', .19 if not sc else .14), osso, col, forma=k.get('forma', FOGLIA))
        # sfrangiato solo in punta: una o due punte più piccole si aprono nell'ultimo tratto
        T = norm(P[-1] - P[-4]); lat = norm(np.cross(T, norm(P[-3] - C0)))
        for q in range(n):
            s = (1, -1)[(q + j) % 2]; a0 = .40; tt = np.linspace(a0, rs.uniform(.80, .90) - .10 * q, 7); X = np.stack([np.interp(tt, t, P[:, i]) for i in range(3)], 1); e = ((tt - a0) / (tt[-1] - a0))[:, None]; X = scopri(X + lat * s * w * (.16 + rs.uniform(.12, .24) * e ** 1.5) - norm(X - C0) * .8); corpo(X, w * rs.uniform(.44, .56), k.get('piatto', .2), osso, 1 + (col + q) % 4)
    return m(np.array(v)), f, uv, {q: np.array(x) for q, x in wt.items()}, np.array(nn) * [1, -1, 1]
def guscio(pelle, G=36, H=20):
    """Il pieno sotto i ciuffi: chiude tutto, più basso delle punte, con l'attaccatura al suo posto. Ritorna la griglia in metri (H, G+1, 3)."""
    ph = np.linspace(-math.pi, math.pi, G + 1); orlo = np.interp(np.abs(ph), [0, .40, .62, .82, 1.0, 1.15, 1.35, 1.52, 1.68, 2.02, 2.2, 2.45, math.pi], [1816, 1814, 1804, 1788, 1764, 1748, 1740, 1752, 1776, 1776, 1736, 1702, 1694]); o = np.zeros((H, G + 1, 3))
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
    L = ciuffi(); mez = np.array([np.asarray(q[1], float) for q in L]); ver = norm(np.array([np.asarray(q[2], float) - np.asarray(q[0], float) for q in L])); extra = []; vv, ff = np.asarray(v), list(f)
    for giro in range(4):
        t = BVHTree.FromPolygons(vv.tolist(), ff); buchi = [i for i in range(len(P)) if any(N[i] @ d > .25 and t.ray_cast(Vector(P[i] + N[i] * .0006), Vector(d), .3)[0] is None for d in viste)]; print('fessure', giro, len(buchi), 'su', len(P))
        if len(buchi) < 6: break
        S = P[buchi] * [1e3, -1e3, 1e3]; vivi = np.ones(len(S), bool)
        while vivi.any():
            k = [np.sum(np.linalg.norm(S[vivi] - q, axis=1) < 16) for q in S]; c = S[int(np.argmax(np.where(vivi, k, -1)))]; vivi &= np.linalg.norm(S - c, axis=1) > 15; e = np.exp(-(np.linalg.norm(mez - c, axis=1) / 22) ** 2) + 1e-9; d = (ver * e[:, None]).sum(0); R = norm(c - C0); d = norm(d - R * (d @ R)); extra.append((c, d))
        w = [corpo_piatto(pelle, c, d) for c, d in extra]; o = len(v); vv, ff = np.vstack([v] + [q[0] for q in w]), list(f)
        for q in w: ff += [tuple(i + o for i in k) for k in q[1]]; o += len(q[0])
    return [corpo_piatto(pelle, c, d) for c, d in extra]
def corpo_piatto(pelle, c, d, lungo=60, w=36):
    """un ciuffo basso steso sul pieno, centrato in c: ritorna punti in metri, facce, (colonna, u, v), normali"""
    t = np.linspace(0, 1, 7); P = np.array([c + d * lungo * (k - .42) for k in t]); P = scopri(np.array([su(p, 1.0) for p in P])); R = norm(P - C0); m = np.array([1e-3, -1e-3, 1e-3]); r = []
    for p, n in zip(P, R): h = pelle.ray_cast(Vector((C0 + n * 260) * m), Vector(-n * m * 1e3), .26); r.append(0 if h[0] is None else 260 - h[3] * 1e3)
    P = C0 + R * np.maximum(np.linalg.norm(P - C0, axis=1) + 1.2, np.array(r) + 3.0)[:, None]; T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R)); la = w / 2 * np.interp(t, *FOGLIA); v, u, nn, f = [], [], [], []
    for i in range(7):
        for a, b in ((-1, -1.6), (-.5, .4), (0, 1.1), (.5, .4), (1, -1.6)): v.append(P[i] + B[i] * a * la[i] + R[i] * b); u.append((0, a * .8, .10 + .17 * t[i])); nn.append(norm(B[i] * a * .8 + R[i]))
    for i in range(6):
        for j in range(4): a = i * 5 + j; f.append((a, a + 1, a + 6, a + 5))
    v, nn = np.array(v) * m, np.array(nn) * [1, -1, 1]; return v, dritte(v, f, None, nn), u, nn
def metti(pz):
    """Al posto delle lamelle, dopo la pittura e la fisionomia: stesse immagini, stesse ossa."""
    from mathutils.bvhtree import BVHTree
    P = {p.nome: p for p in pz}; t = P['testa']; b = BVHTree.FromPolygons(np.asarray(t.v).tolist(), [list(q) for q in t.f]); m, c = P['massa'], P['capelli']; g = guscio(b, 40, 15); assert g.size == m.v.size; m.v = g.reshape(-1, 3); q = m.uv[:, 1] / m.uv[:, 1].max(); m.uv[:, 1] = np.interp(q, [0, .88, 1], [0, .66, 1]) * m.uv[:, 1].max()      # i fili staccati solo sull'orlo: più su il guscio è pieno
    m.f = dritte(m.v, m.f, 'guscio'); v, f, uv, w, n = crea(b); f = dritte(v, f, 'ciuffi', n)
    for v2, f2, u2, n2 in coperture(b, m.v, v, f): o = len(v); v = np.vstack([v, v2]); f = f + [tuple(i + o for i in q) for q in f2]; uv = uv + u2; n = np.vstack([n, n2]); w = {k: np.r_[q, np.full(len(v2), 1. if k == 'head' else 0.)] for k, q in w.items()}
    u = np.array(uv); c.v, c.f, c.pesi = v, f, w; c.uv = np.stack([(u[:, 0] + .5 + u[:, 1] * .5) / 6 * c.dim[0], u[:, 2] * c.dim[1]], 1); c.att = {}; c.extra = {'N': norm(n)}; print('ciuffi', sum(len(q) - 2 for q in f), 'triangoli')
