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
LUNGA = ([0, .10, .28, .60, .78, .90, 1], [.42, .70, .96, 1, .72, .36, .008]); STELO = ([0, .16, .40, .60, .78, .90, 1], [.40, .80, 1, .84, .46, .20, .006])
def ciuffi():
    """(radice, gomito, punta, larghezza, compagne). La radice e il gomito si appoggiano da soli sul pieno."""
    L = []; o = lambda r, g, t, w, n=2, **k: L.append((r, g, t, w, n, k))
    # Quarto giro: "sembra una pigna" (revisore, 74). Niente più file di ciuffi corti: dalla corona e dal vortice davanti partono ciocche lunghe, almeno quattro volte la larghezza, stese una accanto all'altra. Dentro non finisce nessuna punta: le punte stanno solo sul contorno, dov'erano prima.
    l = lambda via, w, n=1, **k: L.append((via[0], via[len(via) // 2], via[-1], w, n, {'via': via, 'piatto': .13, 'forma': LUNGA, **k}))
    K = lambda x=0, y=0: (-6 + x, -8 + y, 1868)
    # davanti alla sommità: dal vortice in alto, punta in avanti, basse e strette
    G = dict(piatto=.14, forma=STELO, posa=.05)
    for x, r, g, t, w in ((0, (27, 161, 1834), (40, 164, 1856), (54, 182, 1880), 25), (0, (20, 158, 1836), (12, 156, 1868), (20, 164, 1906), 29), (0, (12, 156, 1838), (-20, 148, 1866), (-26, 156, 1899), 28), (0, (34, 156, 1838), (58, 136, 1868), (78, 138, 1894), 27), (0, (6, 154, 1840), (-44, 134, 1862), (-62, 138, 1890), 28)): l([r, g, t], w, 1, **G)
    # creste: nascono dalla corona, corrono in avanti sulla sommità e si alzano solo in punta
    G = dict(piatto=.15, forma=STELO, posa=.40, alza=6)
    for t, x0, x1, w in (((28, 134, 1918), 2, 12, 36), ((-38, 114, 1912), -44, -46, 34), ((6, 96, 1927), -20, -10, 40), ((62, 86, 1914), 26, 44, 34), ((-74, 68, 1898), -48, -64, 30), ((28, 50, 1920), -4, 12, 34), ((-34, 24, 1907), -26, -36, 30), ((48, 14, 1900), 18, 38, 28)): l([(x0, max(-10, t[1] - 88), 1876), ((x0 + x1) / 2, max(-2, t[1] - 56), 1886), (x1, t[1] - 27, 1890), t], w, 1, **G)
    # sulla sommità fra le creste: ciocche stese che portano dalla corona al vortice, senza punte in vista
    for x, x1, w in ((-62, -30, 34), (-40, -8, 36), (-14, 8, 38), (12, 22, 38), (38, 34, 36), (60, 44, 34)): l([K(x * .3, 4), (x, 34, 1880), (x * .98, 92, 1880), (x1, 146, 1850)], w, 0, piatto=.11, posa=2.)
    # dietro: a ventaglio dalla corona fino all'orlo della nuca
    orlo_ = (1690, 1674, 1684, 1664, 1678, 1660, 1682, 1668, 1689); n = len(orlo_)
    for i, z1 in enumerate(orlo_):
        q = i / (n - 1) * 2 - 1; x = q * 78; y = q * 52; D = -27 + .0105 * y * y
        l([K(x * .16), (x * .66, -26, 1838), (x, -30 + 14 * q * q, 1792), (x * .90, -30 + 12 * q * q, 1742), (y * 1.04, D - 1, 1712), (y + 3 * math.sin(i * 2.3), D + 1, z1)], 38 if i % 2 else 31, 2, posa=.80, piatto=.15, alza=2.5 * (i % 2))
    # orlo: punte sotto, fra una ciocca e l'altra, di lunghezza diversa
    for i, z1 in enumerate((1682, 1694, 1676, 1690, 1672, 1693, 1678, 1686)): y = ((i + .5) / 8 * 2 - 1) * 52; D = -27 + .0105 * y * y; l([(y * 1.2, -29, 1770), (y * 1.08, D - 3, 1735), (y, D - 1, z1)], 21, 1, posa=.8, piatto=.10)
    for x0, x1, x2, z1 in ((10, 34, 26, 1758), (-14, -30, -44, 1766), (-2, 8, 0, 1748), (34, 58, 66, 1776), (-36, -62, -58, 1754)): l([K(x0), ((x0 + x1) / 2, -26, 1842), (x1, -36, 1802), (x2, -34, z1)], 16, 0, posa=2., piatto=.16, alza=7)
    # contorno di profilo: poche ciocche sottili che si staccano dalla schiena del capo
    for x, z0, D, z1 in ((34, 1864, -56, 1848), (-38, 1860, -53, 1834), (22, 1850, -57, 1812), (-54, 1846, -46, 1804), (50, 1836, -50, 1784), (-28, 1826, -54, 1768), (44, 1806, -46, 1742)): l([K(x * .4), (x * .8, -26, (z0 + 1868) / 2), (x, -36, (z0 + z1) / 2 + 6), (x * 1.04, D, z1)], 20, 1, posa=.36, piatto=.13, alza=7)
    # lati: dal vortice e dalla tempia fino in fondo alla testa, tutte nello stesso verso
    for s in (-1, 1):
        k = 1 if s > 0 else .97; sp = lambda P: [np.array(p, float) * [s * k, 1, 1] for p in P]
        for via, w in (([(34, 152, 1848), (62, 112, 1872), (72, 54, 1874), (78, 6, 1862), (80, -26, 1852)], 34), ([(42, 154, 1842), (74, 112, 1856), (84, 54, 1854), (82, 2, 1842), (74, -36, 1836)], 36), ([(48, 153, 1834), (82, 112, 1838), (90, 54, 1832), (87, 0, 1822), (87, -36, 1818)], 36), ([(54, 149, 1826), (84, 110, 1820), (90, 54, 1811), (87, 0, 1799), (86, -36, 1790)], 36),
            ([(62, 143, 1816), (84, 106, 1804), (88, 60, 1794), (85, 8, 1780), (80, -32, 1760)], 34), ([(68, 136, 1808), (83, 100, 1793), (85, 64, 1786), (81, 14, 1764), (72, -14, 1740), (66, -26, 1724)], 30), ([K(20 * s), (56, -10, 1856), (82, -16, 1812), (80, -20, 1762), (68, -14, 1722), (64, -10, 1694)], 34), ([K(26 * s), (64, 2, 1858), (85, -4, 1816), (82, -4, 1768), (70, -4, 1730), (66, -8, 1690)], 32)): l(sp([np.array(p) * [s, 1, 1] if i == 0 and p[2] == 1868 else p for i, p in enumerate(via)]) if s > 0 or via[0][0] > 63 or via[0][2] == 1868 else [(22, 159, 1840), (-26, 152, 1872 - (via[0][0] - 34) * 1.4)] + sp(via[1:]), w, 1, posa=.80, piatto=.14, alza=2.2 * (len(L) % 2))
        l(sp([(58, 146, 1822), (79, 120, 1803), (82, 96, 1790), (81, 78, 1786)]), 30, 0, posa=2., piatto=.10)
        for t, w in (((88, 108, 1890), 26), ((94, 66, 1880), 27)): l(sp([(52, t[1] - 84, 1876), (66, t[1] - 52, 1870), (80, t[1] - 24, t[2] - 14), t]), w, 1, posa=.40, piatto=.15, alza=6, forma=STELO)
        # le punte viste da dietro: scendono dalla corona verso i lati, così da dietro si vede il dorso della ciocca e non il sotto
        for t, w in (((99, 14, 1878), 23), ((92, -4, 1862), 20), ((112, 8, 1844), 27), ((97, -16, 1830), 22), ((112, 4, 1802), 27), ((96, -16, 1792), 22), ((99, 4, 1778), 22), ((88, -14, 1758), 22), ((75, -18, 1722), 21), ((65, -9, 1692), 20)):
            x, D, z = t; h = 1868 - z; l(sp([(14, -6, 1874), (x * .46, -20, 1874 - h * .22), (x * .80, D * .5 - 14, 1872 - h * .62 if h > 30 else z + 4), t]) if h < 80 else sp([(18, -8, 1870), (58, -24, 1846), (80, -20, 1806), (min(x + 4, 80), D - 2, z + 38), t]), w, 1, posa=.42 if z > 1770 else .72, piatto=.14, alza=5 if z > 1770 else 2.5)
        # sopra le ciocche larghe qualcuna sottile passa di traverso: tutte parallele sembravano pettinate con la gommina
        for via in ([(46, 152, 1840), (80, 104, 1858), (86, 50, 1838), (86, 6, 1812)], [(56, 148, 1826), (85, 104, 1812), (90, 52, 1826), (84, 0, 1836)], [(40, 154, 1846), (70, 108, 1868), (80, 58, 1862), (84, 8, 1846)], [(66, 140, 1812), (85, 96, 1806), (89, 48, 1800), (84, 2, 1776)]): l(sp(via), 15, 0, posa=2., piatto=.16, alza=7)
        # le punte del contorno, dov'erano: ognuna è la fine di una ciocca lunga e stretta che nasce molto più avanti
        for t, z0, w in (((104, 40, 1788), 1812, 20),):
            c_ = np.array([0, 5 * math.sin(t[1] * 1.3 + s * 2), 4 * math.cos(t[2] * .7 + s)]); D0 = min(154, t[1] + 118); g = np.array([200, t[1] + 62, (t[2] * .55 + z0 * .45)]); g = su(g); r = np.array([(200 if D0 < 140 else 60), D0, z0]); r = su(r); l([p * [s * k, 1, 1] + c_ * f_ for p, f_ in ((r, 0), ((r + g) / 2 * [1.1, 1, 1], .3), (g, .6), (np.array(t, float), 1))], w * 1.05, 0, posa=.34, piatto=.13, alza=4.5)
    # attorno all'orecchio: una sopra che lo scopre, una dietro, una che chiude la tempia
    for s in (-1, 1):
        for r, g, t, w in (((79, 98, 1812), (85, 68, 1801), (84, 26, 1790), 26), ((82, 28, 1800), (80, 6, 1770), (71, -6, 1730), 26), ((76, 14, 1766), (70, -2, 1734), (64, -8, 1698), 24), ((79, 96, 1806), (80, 84, 1788), (75, 72, 1762), 20)): a = np.array([s, 1, 1]); o(np.array(r) * a, np.array(g) * a, np.array(t) * a, w, 1, piatto=.12)
    # ciocca piena davanti all'orecchio, una per lato, fino a metà naso
    for s, z in ((-1, 1710), (1, 1718)): o((s * 70, 122, 1812), (s * 75, 96, 1776), (s * 67, 72, z), 36, 1, sciolta=True); o((s * 78, 96, 1806), (s * 77, 80, 1774), (s * 71, 70, z + 16), 30, 0, sciolta=True); o((s * 81, 88, 1804), (s * 80, 78, 1782), (s * 75, 71, z + 34), 24, 0, sciolta=True)
    # fronte: sei ciuffi larghi che nascono dal vortice e si aprono a ventaglio
    F = lambda r, g, t, w, n=0: o(r, g, t, w, n, sciolta=True, forma=FRONTE)
    F((26, 162, 1838), (-58, 146, 1806), (-71, 112, 1736), 36, 1); F((34, 160, 1838), (68, 140, 1806), (69, 112, 1746), 30, 1); F((28, 163, 1838), (-40, 166, 1806), (-51, 146, 1755), 34, 1); F((37, 163, 1837), (52, 160, 1806), (50, 150, 1766), 24); F((29, 164, 1838), (-16, 176, 1806), (-30, 162, 1763), 34); F((31, 165, 1837), (13, 180, 1802), (-5, 172, 1755), 28); F((33, 164, 1838), (38, 172, 1812), (30, 164, 1784), 32)
    return L
def scopri(P):
    """l'orecchio resta fuori: chi gli passa davanti si ferma appena sopra"""
    P = np.array(P, float); m = liscio(10, 19, P[:, 1]) * liscio(66, 58, P[:, 1]) * liscio(60, 67, np.abs(P[:, 0])); P[:, 2] += np.maximum(0, 1774 - P[:, 2]) * m; return P
def bez(a, b, c, t): t = t[:, None]; return a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t ** 2
LINEE = []
def stesa(via, t, posa, alza=0):
    """cammino liscio per i punti dati, steso sul pieno fino a `posa`; da lì in poi la punta è libera"""
    V_ = np.array([np.asarray(p, float) for p in via]); V_[:-1] = np.where((np.arange(len(V_) - 1) / (len(V_) - 1) < posa)[:, None], su(V_[:-1], 1.0), V_[:-1]); q = np.r_[0, np.cumsum(np.linalg.norm(np.diff(V_, axis=0), axis=1))]; q /= q[-1]; g = np.gradient(V_, q, axis=0); P = []
    for x in t: i = min(int(np.searchsorted(q, x, 'right')) - 1, len(V_) - 2); h = q[i + 1] - q[i]; a = (x - q[i]) / h; P.append((2 * a ** 3 - 3 * a * a + 1) * V_[i] + (a ** 3 - 2 * a * a + a) * h * g[i] + (3 * a * a - 2 * a ** 3) * V_[i + 1] + (a ** 3 - a * a) * h * g[i + 1])
    P = np.array(P); b = np.clip((t - posa) / max(.12, .6 * (1 - posa)), 0, 1)[:, None] if posa < 1 else 0; X = su(P, 1.02); return (X + norm(X - C0) * alza * liscio(0, .22, t)[:, None]) * (1 - b) + P * b
def crea(pelle, solo=None):
    """pelle: BVH della testa finita. Ritorna punti (metri), facce, (colonna, u, v) per la pittura, pesi, normali."""
    LINEE.clear(); rs = np.random.RandomState(7); v, f, uv, nn, wt = [], [], [], [], {k: [] for k in ('head', 'capelli_alto', 'capelli_ciuffo', 'capelli_nuca')}
    m = lambda P: np.asarray(P) * [1e-3, -1e-3, 1e-3]
    def fuori(p, agio):
        """mai dentro la pelle: si misura dal centro della testa"""
        d = p - C0; l = np.linalg.norm(d); d = d / l; h = pelle.ray_cast(Vector(m(C0 + d * 260)), Vector(m(-d)), .26)
        if h[0] is None: return p
        r = 260 - h[3] * 1e3; return p if l > r + agio else C0 + d * (r + agio)
    def corpo(P, w, spess, osso, col, vv=(.10, .27), forma=FOGLIA, fili=False):
        """un ciuffo pieno: sezione a lente con la costola, che si stringe in una punta"""
        n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R = norm(P - C0); B = norm(np.cross(T, R))
        for _ in range(2): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); la = w / 2 * np.interp(t, *forma); al = np.minimum(la * spess * 2, w * spess)
        S_ = [(-1, -.05), (-.58, .62), (0, 1), (.58, .62), (1, -.05)] if not fili else [(-1, -.10), (-.66, .52), (-.26, .92), (-.04, .84), (.30, 1), (.66, .58), (1, -.10)]; o = len(v); k = len(S_)      # sotto resta aperto: non si vede mai, e da lontano il fondo sbucava fuori a schegge
        for i in range(n):
            for a, b in S_: v.append(P[i] + B[i] * a * la[i] + N[i] * b * al[i]); uv.append((col, a * .80 if b > -.5 else 0, vv[0] + (vv[1] - vv[0]) * t[i])); nn.append(norm(B[i] * a * .9 + N[i] * (b + .35)) * .62 + R[i] * .62)
            ww = liscio(.15, 1, t[i]) * .8
            for q in wt: wt[q] += [ww if q == osso else (1 - (ww if osso else 0)) if q == 'head' else 0] * k
        for i in range(n - 1):
            for j in range(k - 1): a, b = o + i * k + j, o + i * k + j + 1; f.append((a, b, b + k, a + k))
    for j, (r, g, tp, w, n, k) in enumerate(ciuffi()):
        r, g, tp = [np.asarray(q, float) for q in (r, g, tp)]; sc = k.get('sciolta'); r = su(r, .93 if not sc else .975); g = su(g, 1.03) if not sc else g; c = 2 * g - (r + tp) / 2; via = k.get('via'); t = np.linspace(0, 1, 11 if w > 30 else 9) if via is None else np.linspace(0, 1, 8 + 2 * len(via)); P = bez(r, c, tp, t) if via is None else stesa(via, t, k.get('posa', .8), k.get('alza', 0))
        P = np.array([fuori(p, 3.0 + 5 * (0 if sc and i > 5 else 1) * (i > 0)) for i, p in enumerate(P)]); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = scopri(P)
        osso = 'capelli_alto' if tp[2] > 1876 else 'capelli_ciuffo' if sc and tp[1] > 110 else 'capelli_nuca' if tp[2] < 1745 and tp[1] < 10 else None; col = int(rs.randint(1, 5))
        corpo(P, w, k.get('piatto', .19 if not sc else .14), osso, col, forma=k.get('forma', FOGLIA), fili=via is not None and w > 27); LINEE.append(P)
        # sfrangiato solo in punta: una o due punte più piccole si aprono nell'ultimo tratto
        T = norm(P[-1] - P[-4]); lat = norm(np.cross(T, norm(P[-3] - C0)))
        for q in range(n):
            s = (1, -1)[(q + j) % 2]; a0 = .40 if via is None else .66; tt = np.linspace(a0, rs.uniform(.80, .90) - .10 * q, 7); X = np.stack([np.interp(tt, t, P[:, i]) for i in range(3)], 1); e = ((tt - a0) / (tt[-1] - a0))[:, None]; X = scopri(X + lat * s * w * (.16 + rs.uniform(.12, .24) * e ** 1.5) - norm(X - C0) * .8); corpo(X, w * rs.uniform(.44, .56), k.get('piatto', .2), osso, 1 + (col + q) % 4)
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
    t = np.linspace(0, 1, 7); P = np.array([c + d * lungo * (k - .42) for k in t]); P = scopri(np.array([su(p, 1.0) for p in P])); R = norm(P - C0); m = np.array([1e-3, -1e-3, 1e-3]); r = []
    for p, n in zip(P, R): h = pelle.ray_cast(Vector((C0 + n * 260) * m), Vector(-n * m * 1e3), .26); r.append(0 if h[0] is None else 260 - h[3] * 1e3)
    P = C0 + R * np.maximum(np.linalg.norm(P - C0, axis=1) + 1.2, np.array(r) + 3.0)[:, None]; T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R)); la = w / 2 * np.interp(t, [0, .2, .5, .8, 1], [.02, .7, 1, .7, .02]); v, u, nn, f = [], [], [], []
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
