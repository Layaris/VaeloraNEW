"""Le dieci cose che cerca il Saggio (dati/ricerche.json, docs/10.5): una forma per oggetto, con il nome uguale al suo id."""
from oggetti import *
from oggetti import _cristallo, _roccia

def acceso(c, f): a = lin(c); return lambda s: (np.broadcast_to(a * .6, s.h.shape + (3,)), 0., .5, np.broadcast_to(a * f, s.h.shape + (3,)))
def rilievo(f):
    """rilievo per i tubi: f(F, t) ritorna quanto alzare"""
    def g_(F, t): F.h += f(F, t)
    return g_

def occhio_lucido():   # l'occhio della volpe che non dorme: iride d'ambra, pupilla sottile, palpebre scure
    M = matrice((6, -14, 12)); F = Foglio(-43, -30, 43, 30, .2, 'occhio'); a = np.linspace(-1, 1, 80); su = np.c_[a * 42, -27 * (1 - a * a) ** .85]; giu = np.c_[a[::-1] * 42, 23 * (1 - a * a) ** .85]; mand = np.vstack([su, giu])
    F.sagoma([mand]); d = np.hypot(F.X, F.Y + 1); an = np.arctan2(F.Y + 1, F.X); F.h = np.sqrt(np.clip(1 - (F.X / 47) ** 2 - (F.Y / 40) ** 2, 0, 1)) * 24 + gr(21, 17, d) * 1.6; fib = F.rumore(3, ott=3); amb, bru, chi = lin('#f08a10'), lin('#4a1602'), lin('#ffe070')
    def pelle(s):
        ven = s.linee([liscia([(v * 41, 2), (v * 33, y * .5), (v * 27, y), (v * 23, y * 1.2 + 1)], passi=8) for v in (1, -1) for y in (-11, -4, 5, 11)], .7); c = misto(np.broadcast_to(lin('#efdcae'), s.h.shape + (3,)), lin('#a8542e'), np.clip(ven * .7 + gr(28, 41, np.abs(s.X)) * .7, 0, 1)); c = misto(c, lin('#3a1c0c'), gr(7, .5, s.ds) * .8)
        raggi = np.clip(.5 + .5 * np.sin(an * 46 + fib * 3) * .7 + fib * .4, 0, 1); t = np.clip(d / 20, 0, 1); ir = misto(np.broadcast_to(amb, c.shape), chi, raggi * gr(.95, .35, t) * .8); ir = misto(ir, bru, gr(.78, 1., t) * .95); i = gr(20.4, 19.6, d); c = misto(c, ir, i)
        pu = gr(1.05, .92, np.hypot(s.X / 5.4, (s.Y + 1) / 16.5)); c = misto(c, lin('#070302'), pu); return c, 0., .06, ir * (i * (1 - pu) * gr(1.05, .3, t) * .75)[..., None]
    F.strato(1, pelle); F.fine(lambda x, y, h: (x, -y, h), trasf=M)
    lid = cuoio('#d88a52', '#7a3a1c', '#240e06', .55)
    for l, r in ((su, (2.6, 7.4, 7.8, 6.4, 2.2)), (giu[::-1], (2.4, 4.6, 5.4, 4.6, 2.2))): z = np.sqrt(np.clip(1 - (l[:, 0] / 47) ** 2 - (l[:, 1] / 42) ** 2, 0, 1)) * 22 + 1; tubo(np.c_[l * 1.04, z], r, lid, M, seme=f'lid{r[1]}', rilievo=rilievo(lambda F, t: F.rumore(1.6, ott=2, sx=9, sy=1) * .8 + np.sin(F.A * 6 + F.rumore(9) * 2) * .35))
    for k in range(9): t = -.72 + k * .18; x = t * 42; y = -27 * (1 - t * t) ** .85; tubo(liscia([(x, y - 3, 15 - abs(t) * 12), (x + t * 6, y - 9, 15 - abs(t) * 12), (x + t * 16, y - 14 - 2 * (k % 2), 11 - abs(t) * 12)], passi=6), (2.1, 1.5, .2), cuoio('#5a3420', '#22100a', '#080302'), M, passo=.25)
    return 1, 1
def limatura_tiepida():   # mucchio di trucioli di ferro, tiepido dentro
    M = matrice((24, -12, 0)); _roccia(26, [matrice(scala=(1.2, .5, .8), sposta=(0, -17, 0)), M], metallo('#8a7c74', '#3a302c', '#120c0a', .5, 1., 1., met=.7), .1, 4, forza=1.2); r = np.random.default_rng(7); fe = metallo('#ffffff', '#cfc8c4', '#7c726c', .4, .4, .9, met=.4); ca = metallo('#ffd8b0', '#b06a44', '#3a1408', .3, .4, 1.)
    for k in range(230):
        a, q = r.uniform(0, 6.28), r.uniform(0, 1) ** .55; x, z = math.cos(a) * 37 * q, math.sin(a) * 27 * q; y = 26 - 27 * (1 - q * q) ** .8 - r.uniform(0, 3); n = r.uniform(.6, 2.1); R = r.uniform(2.4, 5.4); t = np.linspace(0, 1, 26); w = t * n * 2 * math.pi; asse = unita(r.normal(0, 1, 3)); u = unita(np.cross(asse, [.3, .5, .8])); v = np.cross(asse, u); P = np.array([x, y, z]) + (u * np.cos(w)[:, None] + v * np.sin(w)[:, None]) * (R * (1 - t * .45))[:, None] + asse * (t[:, None] - .5) * r.uniform(5, 12)
        m = acceso('#ff6a1c', 3.4) if r.uniform() < .055 else ca if r.uniform() < .15 else fe; tubo(P, (.6, 1.7, 1.5, .4), m, M, passo=.5, ell=.6, seme=f'tr{k}')
    for k in range(7): x, y = r.uniform(-22, 22), r.uniform(-34, -10); tubo([(x, y, 14), (x + 1, y - 2, 14), (x + 1.5, y - 4, 14)], (.3, 1., .2), acceso('#ff8a2c', 5), M, passo=.4)
    return 1, 1
def corno_fischiante():   # corno forato come un flauto, con l'aria che esce
    M = matrice((6, -16, 0)); A = liscia([(30, -26, 0), (22, 4, 8), (0, 25, 10), (-24, 28, 6), (-40, 18, 0)], passi=18)
    def ril(F, t):
        F.h += np.abs(np.sin(F.Y * .36)) ** .6 * .9 * gr(.15, .3, t) + F.rumore(1.8, ott=2, sx=1, sy=12) * .6
        fo = np.zeros_like(F.h)
        for k in (.3, .44, .58): fo = np.maximum(fo, gr(1.05, .85, np.hypot((F.A - .1) * F.r0 * .8, F.Y - k * F.y1) / 3.4)); F.h += np.exp(-((np.hypot((F.A - .1) * F.r0 * .8, F.Y - k * F.y1) - 4.6) / .9) ** 2) * 1.2
        F.h -= fo * 3; F.strato(fo, tinta('#120804', .9)); F.strato(gr(.7, 1, t) * .8, cuoio('#8a6a4c', '#3a281c', '#120a06', .3))
    tubo(A, (16, 13.5, 10.5, 7.2, 4.4), OSSO, M, rilievo=ril); d = unita(A[0] - A[2])
    tubo([A[0] - d * 2.5, A[0] + d * 1.5, A[0] + d * 4], (17, 18.6, 17.4), RAME, M, rilievo=rilievo(lambda F, t: np.exp(-((t - .5) / .2) ** 2) * 1.2)); tubo([A[0] + d * 3.6, A[0] + d * 3.9], (17, .1), tinta('#160a05', .9), M); tubo([A[-3], A[-1], A[-1] + unita(A[-1] - A[-4]) * 5], (5.4, 5.8, 3.4), RAME, M)
    for q in (22, 50): tubo([A[q - 1], A[q], A[q + 1]], np.interp(q, [0, 36, 72], [17.6, 12.4, 6.6]), CUOIO_ROSSO, M, rilievo=rilievo(lambda F, t: np.sin(F.Y * 3) * .4))
    for x, y, k, v in ((24, -36, 1., 1), (2, -20, .8, -1)): P = np.vstack([liscia([(x - 30 * k * v, y + 14 * k), (x - 14 * k * v, y + 7 * k)], passi=10)[:-1], spirale(x - 2 * v, y - 3 * k, 9 * k, 1.25, 90, -v)]); tubo(np.c_[P, np.full(len(P), 20.)], (.3, 1.9 * k, 1.5 * k, .4), acceso('#a8dcff', 1.5), M, seme=f'vento{x}')
    return 1, 1
def sacca_di_vetro():   # la sacca del veleno con il suo pungiglione
    M = matrice((12, -14, 10)); c = '#7ae010'; ampolla([(-14, 8), (-8, 14), (2, 26), (16, 32), (28, 28), (37, 16), (41, 1)], 4, c, M, luce=1.25); g_ = cuoio('#f4fff0', '#7ca48c', '#1c3a30', .14)
    tornito([(-22, 6), (-19, 10.5), (-15, 11), (-11, 14), (-7, 13)], g_, M, 0, rilievo=lambda F: F.__setattr__('h', np.abs(np.sin(F.A * 5)) * 1.4)); tubo(liscia([(0, -18, 0), (-3, -30, 2), (8, -41, 3), (22, -40, 3), (31, -26, 3)], passi=14), (9.5, 8, 6.4, 3.6, .3), g_, M, rilievo=rilievo(lambda F, t: np.exp(-((t - .3) / .03) ** 2) * 1.6 + np.exp(-((t - .52) / .03) ** 2) * 1.2 + F.rumore(4, ott=2) * .4)); cabochon(33, -19, 2.8, c, M, z=2, forza=1.5, ell=1.5)
    for a in (-.9, 0, .9): Y = np.linspace(-9, 33, 20); R = np.interp(Y, [-14, -8, 2, 16, 28, 37], [8.6, 14.6, 26.6, 32.6, 28.6, 17]); tubo(np.stack([np.sin(a) * R, Y, np.cos(a) * R], 1), (2., 1.5, .4), g_, M)
    return 1, 1
def cristallo_vertebrale():   # tre vertebre diventate sale
    T = [matrice((14, -24, 14))]; c = '#c4dcec'
    for j, (y, k) in enumerate(((-29, .78), (-1, .95), (30, 1.12))):
        Q = [matrice((0, j * 14 - 10, (j - 1) * 5), (0, -y, 0), k), *T]; r = np.random.default_rng(j); V = [(math.cos(a) * 14 * r.uniform(.9, 1.1), s * h, math.sin(a) * 12) for a in np.arange(7) * 2 * math.pi / 7 for s in (1, -1) for h in (9.5,)] + [(math.cos(a) * 10, 0, math.sin(a) * 9) for a in np.arange(7)]
        sfaccetta(V, c, .1, luce='#9accf0', forza=.16, trasf=Q, var=.4, seme=j + 2)
        for a, h, w, z in ((78, 32, 7, 0), (-78, 32, 7, 0), (52, 20, 4.6, 5), (-52, 20, 4.6, 5), (128, 18, 4.4, 4), (-128, 18, 4.4, 4)): s = math.sin(a * g); _cristallo(h, w, [matrice((0, 0, -a), (s * (13 + h * .28), math.cos(a * g) * 9, z)), *Q], c, .2, 5, int(h + abs(a) + (a > 0) + j))
        _cristallo(20, 5, [matrice((80, 0, 0), (0, 2, 15)), *Q], '#e4f2fa', .25, 5, j + 9)
    tubo([(0, -42, 0), (0, 44, 0)], 5, acceso('#7cc4f0', .8), T); return 1, 1
def cuore_freddo():   # cuore di ghiaccio con la luce che pulsa nelle crepe
    M = matrice((8, -16, -6)); c = '#4aa8e4'
    for v in (1, -1): V = [(0, -20, 0), (v * 9, -29, 9), (v * 22, -33, 6), (v * 33, -25, 4), (v * 37, -8, 2), (v * 30, 12, 2), (0, 42, 0), (0, -14, 17), (v * 14, -14, 21), (v * 25, -8, 16), (v * 16, 12, 17), (0, 14, 19), (v * 20, -20, -14), (v * 22, 4, -14), (0, 0, -16)]; sfaccetta([(x, -y, z) for x, y, z in V], c, .07, luce=c, forza=.32, trasf=M, var=.6, seme=4 + v)
    for i, (P, r) in enumerate((([(1, -17, 18.5), (-2, -4, 20.5), (4, 8, 20.5), (0, 22, 14.5), (1, 39, 3)], 1.7), ([(-2, -4, 20.5), (-13, -11, 22.), (-25, -9, 17)], 1.3), ([(4, 8, 20.5), (15, 1, 21.), (27, -5, 15.5)], 1.3), ([(0, 21, 15), (-10, 12, 18.8), (-19, 11, 14)], 1.))): tubo(P, (r, r * .8, r * .25), acceso('#d4f6ff', 2.6), M, passo=.25, seme=f've{i}')
    gh = tinta('#8cc8e8', .1, var=.12)
    for A, r in (([(-7, -25, 0), (-9, -36, 0), (-18, -44, 0)], (7, 6, 5.4)), ([(8, -24, 0), (12, -36, 0), (10, -46, 0)], (8, 6.6, 6))): L = liscia(A, passi=8); tubo(L, r, gh, M); tubo([L[-1], L[-1] + (L[-1] - L[-2]) * .05], (r[-1] * .8, .1), acceso('#8ce0ff', 1.6), M)
    for x, y, h, a in ((-31, 9, 17, -120), (32, 7, 16, 118), (-22, 23, 13, -140), (21, 25, 14, 142)): _cristallo(h, h * .24, [matrice((0, 0, -a), (x, -y, 3)), M], '#a4e0ff', .35, 5, h)
    return 1, 1
def cenere_tiepida():   # coccio con la cenere che cova ancora
    M = matrice((30, -16, 0)); t_ = cuoio('#c08058', '#5e3422', '#1e0e08', .6); prof = [(-10, 30), (-7, 33), (-2, 30), (6, 35), (18, 36), (30, 27), (37, 18), (41, 19)]
    tornito(prof, t_, M, 0, rilievo=lambda F: (F.__setattr__('h', F.rumore(6, ott=3) * .7 + np.sin(F.Y * 1.5) * .25), F.strato(gr(.3, .7, F.cordone([spirale(x, 17, 6.4, 1.6, 90, 1) for x in np.arange(-98, 99, 21.)], 1.9, 1.7)), OTTONE_VECCHIO))); treccia3([(math.sin(a) * 32, -3, math.cos(a) * 32) for a in np.linspace(0, 2 * math.pi, 50)], 3.2, ROSSO, M, 8); tornito([(-10, 30), (-4, 29), (4, 27), (5, .1)], tinta('#1c120e', .9), M, 0)
    F = Foglio(-30, -30, 30, 30, .3, 'cen'); d = np.hypot(F.X, F.Y); F.sagoma(gr(29.6, 29, d)); n = F.rumore(9, ott=4); F.h = 23 * np.clip(1 - d / 29, 0, 1) ** .85 + n * 2.4 + F.rumore(1.4, ott=2) * .7; F.strato(1, sasso('#f0eae2', '#a29890', '#4a423c', .95)); cr = gr(.09, .015, np.abs(F.rumore(13, ott=3))) * gr(28, 20, d); F.h -= cr * 1.6; F.strato(cr, acceso('#ff5c14', 4.2)); F.fine(lambda x, y, h: (x, 5 + h, y), trasf=M); r = np.random.default_rng(5)
    for k in range(15): a, q = r.uniform(0, 6.28), r.uniform(3, 22); _cristallo(r.uniform(3, 6), 1.8, [matrice((r.uniform(0, 90), r.uniform(0, 90), 0), (math.cos(a) * q, 7 + 23 * (1 - q / 29) ** .85, math.sin(a) * q)), M], '#3a302c' if k % 3 else '#ff7a2c', 0 if k % 3 else 1.8, 5, k)
    for k in range(9): x, y = r.normal(0, 13), r.uniform(-48, -32); tubo([(x, y, 4), (x + 1, y - 2, 4), (x + 1, y - 4, 4)], (.2, 1.1, .2), acceso('#ff8a34', 5), M, passo=.4)
    return 1, 1
def resina_cantante():   # goccia d'ambra sulla scorza, con le onde della voce dentro
    M = matrice((6, -14, 6)); fregio('M-30 -30 L-14 -43 L-4 -36 L10 -44 L25 -33 L32 -8 L28 16 L34 34 L14 44 L-8 39 L-26 44 L-34 22 L-28 0 Z', None, LEGNO, M, z=-16, alt=11, bis=7, retro=False, solchi=[liscia([(x, -36), (x + 3, -8), (x - 3, 16), (x + 1, 40)], passi=9) for x in (-25, -18, -11, 11, 18, 25)], w=2.4, seme='scorza')
    ampolla([(-36, .6), (-28, 4), (-17, 10), (-4, 19), (10, 25), (22, 24), (31, 16), (35, 1)], -34, '#ff9410', M, luce=1.1, spes=1.6, ell=.75)
    for k, (y, w) in enumerate(((2, 9), (11, 13), (20, 11))): x = np.linspace(-w, w, 40); R = np.interp(y, [-4, 10, 22, 31], [19, 25, 24, 16]); q = y + np.sin(x * .52 + k) * 3.; tubo(np.stack([x, q, np.sqrt(np.maximum(R * R - x * x, 1)) * .75 + .3], 1), (.3, 1.25, 1.25, .3), acceso('#fff0a8', 2.2), M, seme=f'onda{k}')
    for x, y, r_, l in ((-24, 14, 3.4, 13), (25, 20, 2.8, 10)): tubo([(x, y - l, -4), (x, y, -2), (x, y + 2, -2)], (.6, r_ * .8, r_ * .5), gemma('#ff9a18', 1.), M); cabochon(x, y + 1, r_ * 1.2, '#ffa024', M, z=-3, forza=1.2, ell=1.25)
    return 1, 1
def foglia_che_non_cade():   # foglia cremisi, viva, con una goccia di luce
    M = matrice((10, -20, 16)); me = [(0, -44), (6, -30), (13, -33), (13, -21), (17, -14), (30, -30), (32, -20), (43, -21), (37, -10), (44, -3), (31, 3), (21, 8), (30, 14), (27, 21), (12, 19), (4, 22), (2, 27)]; sag = np.array(me + [(-x, y) for x, y in me[::-1]], float)
    v = [([(0, 26), (0, -4), (0, -40)], 1.5)] + [(liscia([(0, 20), (s * 14, 2), (s * 38, -15)], passi=9), 1.3) for s in (1, -1)] + [(liscia([(0, 22), (s * 12, 17), (s * 26, 17)], passi=9), 1.) for s in (1, -1)]; w = [np.array([(0, y), (s * 9, y - 12)]) for y in (2, -10, -21) for s in (1, -1)] + [np.array([(s * x, y), (s * (x + a), y + b)]) for s in (1, -1) for x, y, a, b in ((14, 3, 3, -12), (22, -4, 4, -12), (20, -2, 9, 5), (28, -8, 10, 3))]
    F = Foglio(-46, -46, 46, 30, .2, 'foglia'); F.sagoma([sag]); F.h = tondo_(F.ds, 1.6) * 1.2 + F.rumore(8, ott=3) * 1.1; F.strato(1, cuoio('#ff8a5c', '#c01c14', '#4a0406', .36, 1.)); F.strato(gr(5, .5, F.ds) * .5, cuoio('#ffb040', '#d85c14', '#5a1404', .4)); n = 0
    for l, r_ in v: n = np.maximum(n, F.cordone([np.asarray(l)], r_ * 2, r_ * 1.1))
    n = np.maximum(n, F.cordone(w, 1.1, .7)); F.strato(gr(.3, .8, n) * .9, cuoio('#ffd890', '#d88a34', '#6a240c', .4)); F.fine(lambda x, y, h: (x, -y, h + 6 - (x / 14) ** 2 * .9 - ((y + 5) / 20) ** 2 * 2 + np.sin(x * .16) * 1.6), trasf=M, retro=False)
    tubo(liscia([(0, 24, 5), (1, 34, 6), (7, 45, 8)], passi=10), (1.8, 1.6, 2.6), cuoio('#d88a4c', '#7a2a14', '#2a0806'), M); cabochon(12, 12, 3.6, '#ffe9b0', M, z=5, forza=1.6, ell=1.2); return 1, 1
def tondo_(d, w): return np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1))
OROCHIARO = metallo('#fff4c0', '#e6ac40', '#7a4a16', .34, .5, 1., met=.55)
def molla_solare():   # molla a spirale d'oro con un piccolo sole nel perno
    M = matrice((26, -26, 0)); t = np.linspace(0, 1, 260); a = t * 2.3 * 2 * math.pi + .6; R = 16 + 25 * t; P = np.stack([np.cos(a) * R, np.sin(a) * R, np.zeros_like(a)], 1); fuori = P[-1] + np.array([[math.cos(a[-1] + k * .16) * k * 1.2 - math.sin(a[-1]) * k * 3, math.sin(a[-1]) * k * 1.2 + math.cos(a[-1]) * k * 3, 0] for k in (1, 2, 3)])
    tubo(np.vstack([P, fuori]), (2., 2., 2.1, 2.1, 2.2), ORO_TONDO, M, ell=1., passo=.22, rilievo=rilievo(lambda F, t: F.rumore(2, ott=2) * .12))
    for z, r_ in ((5, 1.3), (-5, 1.3)): tubo(np.vstack([P, fuori]) + [0, 0, z], r_ + .7, OROCHIARO, M, passo=.25)
    b = np.vstack([P, fuori]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(b, axis=0), axis=1))]; F = Foglio(-6, 0, 6, L[-1], .3, 'nas'); F.h = F.rumore(5, ott=2) * .1; F.strato(1, OROCHIARO); B = np.stack([np.interp(F.y, L, b[:, j]) for j in (0, 1)], 1)
    for s in (1, -1): N = unita(np.gradient(B, axis=0)); F.fine(lambda x, y, h: (B[:, 0][:, None] + N[:, 1][:, None] * s * 1.3 + x * 0, -(B[:, 1][:, None] - N[:, 0][:, None] * s * 1.3) + x * 0, x), trasf=M)
    q = np.arange(24) * math.pi / 12; so = np.c_[np.cos(q) * np.where(np.arange(24) % 2, 8., 14.), np.sin(q) * np.where(np.arange(24) % 2, 8., 14.)]; fregio([so], None, ORO_TONDO, M, z=5, alt=4, bis=3, retro=False, seme='sole'); cabochon(0, 0, 7., '#ffb41c', M, z=8, forza=2., ell=1.); tornito([(-7, 5.4), (7, 5.4)], ORO, [matrice((90, 0, 0)), M], 0)
    e = b[-1]; tornito([(-8, 4.6), (-7, 5.4), (7, 5.4), (8, 4.6), (8.4, .1)], RAME, [matrice((90, 0, 0), (e[0], -e[1], 0)), M], 0); return 1, 1

U = [0]
FORME = {k: (f, U, dict(alone=a)) for k, f, a in (('occhio_lucido', occhio_lucido, .25), ('limatura_tiepida', limatura_tiepida, .5), ('corno_fischiante', corno_fischiante, .3), ('sacca_di_vetro', sacca_di_vetro, .35), ('cristallo_vertebrale', cristallo_vertebrale, .25), ('cuore_freddo', cuore_freddo, .45), ('cenere_tiepida', cenere_tiepida, .5), ('resina_cantante', resina_cantante, .4), ('foglia_che_non_cade', foglia_che_non_cade, .2), ('molla_solare', molla_solare, .4))}
