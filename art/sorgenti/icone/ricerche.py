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
def truciolo(b, asse, R, giri, largo, M, tono, seme):
    """nastro di ferro tornito: si arrotola, finisce a punta, ha il filo lucido e il dorso scuro"""
    r = np.random.default_rng(seme); asse = unita(np.array(asse, float)); u = unita(np.cross(asse, [.31, .52, .8])); v = np.cross(asse, u); n = int(26 * giri) + 12; F = Foglio(-1, 0, 1, 1, 1, f'tru{seme}'); F.W, F.H = 15, n; F.x, F.y = np.linspace(-1, 1, 15, dtype=np.float32), np.linspace(0, 1, n, dtype=np.float32); F.X, F.Y = np.meshgrid(F.x, F.y)
    t = F.Y; w = t * giri * 6.283 + seme; q = R * np.maximum(np.sin(np.clip(t * .8 + .2, 0, 1) * math.pi), 0) ** .5 * (1 - .15 * t) * (1 + .05 * np.sin(t * 60)); l = largo * np.minimum(gr(0, .22, t), gr(1, .6, t)) + .05; P = np.array(b) + (u * np.cos(w)[..., None] + v * np.sin(w)[..., None]) * q[..., None] + asse * ((t - .5) * largo * 1.5 * giri + F.X * l * .5)[..., None]
    filo_ = gr(.62, .95, np.abs(F.X)); riga = .5 + .5 * np.sin(F.X * 9 + seme) * r.uniform(.3, 1); C = misto(np.broadcast_to(lin('#5c6672') * tono, P.shape), lin('#b4c0ce') * tono, riga * .5 * (.6 + .4 * np.sin(t * 90))); C = misto(C, lin('#eef4fa'), filo_ * .85); A = np.stack([np.full(t.shape, .3), .42 - filo_ * .08, t * 0], -1); maglia(P * [1, -1, 1], np.ones(t.shape, bool), C, A, np.zeros_like(C), M)
def limatura_tiepida():   # mucchio di trucioli di ferro scuri e taglienti, con un filo di calore sul fondo
    M = matrice((18, -12, 0)); r = np.random.default_rng(21); _roccia(22, [matrice(scala=(1.3, .75, .9), sposta=(0, -13, 0)), M], sasso('#5a5e66', '#1c1e23', '#070709', .6), .07, 4, c='#ff5a18', forza=3.)
    for k in range(44):
        a, q = r.uniform(0, 6.28), r.uniform(0, 1) ** .55; x, z = math.cos(a) * 33 * q, math.sin(a) * 21 * q; y = 26 - 42 * (1 - q) ** .8 * r.uniform(.75, 1.05); truciolo((x, y, z), r.normal(0, 1, 3) + [0, -.6, 0], r.uniform(4.6, 8.4), r.uniform(.8, 2.1), r.uniform(5, 8), M, r.uniform(.6, 1.35), k)
    for k, (x, y, z, dx, dy, R, l) in enumerate(((-17, 15, 24, 1, -.35, 7.6, 5.4), (15, 17, 25, 1, .3, 7.8, 5.4), (0, -1, 25, 1, -.75, 7.4, 5.2), (-21, -2, 15, .5, -1, 6.4, 4.8), (22, -2, 16, .45, 1, 6.6, 4.8), (3, -21, 14, 1, .4, 6.8, 5), (-1, 24, 32, 1, .08, 6., 4.4))): truciolo((x, y, z), (dx, dy, .15), R, 3.6, l, M, 1.5 + .15 * (k % 3), 60 + k)   # i trucioli grandi a cavatappi, davanti
    for k in range(34):   # schegge dritte e aguzze
        a, q = r.uniform(0, 6.28), r.uniform(.1, 1); b = np.array([math.cos(a) * 33 * q, 24 - 42 * (1 - q) ** .8, math.sin(a) * 21 * q]); d = unita(np.array([math.cos(a) * (.3 + q), -r.uniform(.2, 1), r.uniform(0, .8)])); l = r.uniform(7, 12); tubo([b - d * 3, b + d * l * .5, b + d * l], (.6, 1.8, .05), metallo('#ffffff', '#7c8694', '#23272e', .26, .2, 1.3, met=.7), M, passo=.4, ell=.3, gira=r.uniform(0, 180), seme=f'sch{k}')
    return 1, 1
def _soffio_mat():
    """aria: luce tenue su trasparente, l'opacità sta nel primo canale di 'mer'"""
    import bpy
    m = bpy.data.materials.get('soffio')
    if m: return m
    from base import _nodo
    m = bpy.data.materials.new('soffio'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new; o = _nodo(nt, 'ShaderNodeOutputMaterial'); mx = _nodo(nt, 'ShaderNodeMixShader'); t = _nodo(nt, 'ShaderNodeBsdfTransparent'); e = _nodo(nt, 'ShaderNodeEmission'); c = _nodo(nt, 'ShaderNodeAttribute', attribute_name='col'); a = _nodo(nt, 'ShaderNodeAttribute', attribute_name='mer'); q = _nodo(nt, 'ShaderNodeSeparateColor')
    L(a.outputs['Color'], q.inputs[0]); L(q.outputs[0], mx.inputs[0]); L(c.outputs['Color'], e.inputs[0]); L(t.outputs[0], mx.inputs[1]); L(e.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); return m
MAT['soffio'] = _soffio_mat
def soffio(punti, largo, forza, M, z=20., seme=1):
    """nastro d'aria che nasce stretto, si allarga e svanisce, con filamenti"""
    L = liscia(punti, passi=30); n = len(L); D = unita(np.gradient(L, axis=0)); N = np.stack([-D[:, 1], D[:, 0]], 1); u = np.linspace(-1, 1, 41); t = np.linspace(0, 1, n); w = largo * (.3 + .7 * gr(0, .6, t)); F = Foglio(0, 0, 40, n - 1, 1, f'sof{seme}'); fil = F.rumore(5, ott=2, sx=1, sy=14); P = L[:, None] + N[:, None] * (u[None, :, None] * w[:, None, None])
    al = forza * np.clip(1 - u[None] ** 2, 0, 1) ** 1.4 * (gr(0, .12, t) * gr(1, .45, t))[:, None] * np.clip(.8 + fil * .55, 0, 1); C = misto(np.broadcast_to(lin('#8cb8dc'), (n, 41, 3)), lin('#f2faff'), np.clip(al * 1.2, 0, 1)); maglia(np.stack([P[..., 0], -P[..., 1], np.full(P.shape[:2], z)], -1), np.ones((n, 41), bool), C, np.stack([al] * 3, -1), np.zeros((n, 41, 3)), M, mat='soffio')
def corno_fischiante():   # corno forato come un flauto, con l'aria che esce
    M = matrice((6, -16, 0)); A = liscia([(32, -14, 0), (24, 10, 8), (2, 29, 10), (-22, 31, 6), (-40, 20, 0)], passi=18)
    def ril(F, t):
        F.h += np.abs(np.sin(F.Y * .36)) ** .6 * .9 * gr(.15, .3, t) + F.rumore(1.8, ott=2, sx=1, sy=12) * .6
        fo = np.zeros_like(F.h)
        for k in (.3, .44, .58): d = np.hypot((F.A - .1) * F.r0 * .8, F.Y - k * F.y1); fo = np.maximum(fo, gr(1.05, .85, d / 3.4)); F.h += np.exp(-((d - 4.6) / .9) ** 2) * 1.2
        F.h -= fo * 3; F.strato(fo, tinta('#120804', .9)); F.strato(gr(.7, 1, t) * .8, cuoio('#8a6a4c', '#3a281c', '#120a06', .3))
    tubo(A, (16, 13.5, 10.5, 7.2, 4.4), OSSO, M, rilievo=ril); d = unita(A[0] - A[2])
    tubo([A[0] - d * 2.5, A[0] + d * 1.5, A[0] + d * 4], (17, 18.6, 17.4), RAME, M, rilievo=rilievo(lambda F, t: np.exp(-((t - .5) / .2) ** 2) * 1.2)); tubo([A[0] + d * 3.6, A[0] + d * 3.9], (17, .1), tinta('#160a05', .9), M); tubo([A[-3], A[-1], A[-1] + unita(A[-1] - A[-4]) * 5], (5.4, 5.8, 3.4), RAME, M)
    for q in (22, 50): tubo([A[q - 1], A[q], A[q + 1]], np.interp(q, [0, 36, 72], [17.6, 12.4, 6.6]), CUOIO_ROSSO, M, rilievo=rilievo(lambda F, t: np.sin(F.Y * 3) * .4))
    soffio([(33, -18), (31, -30), (16, -39), (-4, -34), (-22, -36), (-42, -46)], 6.5, .95, M, 18, 1); soffio([(38, -19), (41, -32), (30, -45), (10, -48), (-10, -44)], 4.5, .85, M, 16, 2); soffio([(27, -16), (20, -25), (4, -24), (-12, -22), (-32, -30)], 4.2, .8, M, 22, 3)
    return 1, 1
def sacca_di_vetro():   # la sacca del veleno con il suo pungiglione
    M = matrice((12, -14, 10)); c = '#7ae010'; ampolla([(-14, 8), (-8, 14), (2, 26), (16, 32), (28, 28), (37, 16), (41, 1)], 4, c, M, luce=1.25); g_ = cuoio('#f4fff0', '#7ca48c', '#1c3a30', .14)
    tornito([(-22, 6), (-19, 10.5), (-15, 11), (-11, 14), (-7, 13)], g_, M, 0, rilievo=lambda F: F.__setattr__('h', np.abs(np.sin(F.A * 5)) * 1.4)); tubo(liscia([(0, -18, 0), (-3, -30, 2), (8, -41, 3), (22, -40, 3), (31, -26, 3)], passi=14), (9.5, 8, 6.4, 3.6, .3), g_, M, rilievo=rilievo(lambda F, t: np.exp(-((t - .3) / .03) ** 2) * 1.6 + np.exp(-((t - .52) / .03) ** 2) * 1.2 + F.rumore(4, ott=2) * .4)); cabochon(33, -19, 2.8, c, M, z=2, forza=1.5, ell=1.5)
    for a in (-.9, 0, .9): Y = np.linspace(-9, 33, 20); R = np.interp(Y, [-14, -8, 2, 16, 28, 37], [8.6, 14.6, 26.6, 32.6, 28.6, 17]); tubo(np.stack([np.sin(a) * R, Y, np.cos(a) * R], 1), (2., 1.5, .4), g_, M)
    return 1, 1
def cristallo_vertebrale():   # tre vertebre vere, incrostate di cubetti di sale
    T = [matrice((12, -30, 12))]; os_ = cuoio('#ffffff', '#e6e6de', '#8a949a', .4, 1.); r = np.random.default_rng(6)
    def sale(x, y, z, l, Q, luce_=.12): R = matrice(tuple(r.uniform(0, 90, 3)), (x, -y, z))[:3]; V = np.array([(a, b, c) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], float) * l / 2 * r.uniform(.8, 1.2, 3); sfaccetta(V @ R[:, :3].T + R[:, 3], '#9ed2f0', .08, luce='#7cc4f4', forza=luce_, trasf=Q, var=.45, seme=int(r.integers(1, 90)))
    grana = lambda F: F.__setattr__('h', F.h + F.rumore(6, ott=2) * .7 - gr(.6, .9, F.rumore(2.6, ott=2)) * .6)
    for j, (x, y, k) in enumerate(((3, -30, .8), (-2, -2, .95), (1, 29, 1.1))):
        Q = [matrice((0, 8 * j - 8, (1 - j) * 6), (x, -y, 0), k), *T]
        tornito([(-11.5, .1), (-11, 12), (-9.5, 16), (-7, 16.6), (-3, 12.6), (1, 11.6), (4, 12.8), (8, 16.8), (10.5, 16), (11.5, 12), (12, .1)], os_, Q, 0, .86, rilievo=grana, seme=f'vert{j}')   # corpo a rocchetto
        for s in (1, -1):
            tubo(liscia([(s * 9, -3, -3), (s * 20, -6, -5), (s * 31, -3, -7), (s * 37, 4, -8)], passi=9), (6.4, 4.6, 4.2, 5.4, 2.4), os_, Q, rilievo=lambda F, t: grana(F), seme=f'tra{j}{s}', ell=.8)   # ali laterali
            tubo(liscia([(s * 10, -5, -7), (s * 13, -13, -9), (s * 11, -19, -8)], passi=8), (5, 4, 3.4), os_, Q, rilievo=lambda F, t: grana(F), seme=f'fac{j}{s}')
            for _ in range(5): u = r.uniform(.3, 1); sale(s * (12 + 25 * u), -6 + 9 * u ** 3 - r.uniform(1, 4), r.uniform(-5, 2), r.uniform(3.6, 7), Q)
        tubo(liscia([(0, 0, -8), (0, 6, -22), (0, 14, -32)], passi=8), (6, 4.6, 3), os_, Q, rilievo=lambda F, t: grana(F), seme=f'spi{j}')
        for _ in range(16): a = r.uniform(-1.5, 1.5); sale(math.sin(a) * 15.5, r.choice([-9, 9]) + r.normal(0, 1.8), math.cos(a) * 13.5, r.uniform(3.4, 7.5), Q)
        if j < 2: tornito([(12, .1), (12.3, 12.5), (15, 14), (18, 12.5), (18.4, .1)], cuoio('#d8f2ff', '#6ab0d6', '#1e4a68', .16), Q, 0, .86, rilievo=grana, seme=f'disco{j}')
    return 1, 1
def cuore_freddo():   # cuore di ghiaccio con la luce che pulsa nelle crepe e i vasi che nascono dalla sua massa
    M = matrice((8, -16, -6)); c = '#4aa8e4'; a = lin(c)
    for v in (1, -1): V = [(0, -20, 0), (v * 9, -29, 9), (v * 22, -33, 6), (v * 33, -25, 4), (v * 37, -8, 2), (v * 30, 12, 2), (0, 42, 0), (0, -14, 17), (v * 14, -14, 21), (v * 25, -8, 16), (v * 16, 12, 17), (0, 14, 19), (v * 20, -20, -14), (v * 22, 4, -14), (0, 0, -16)]; sfaccetta([(x, -y, z) for x, y, z in V], c, .12, luce=c, forza=.32, trasf=M, var=.45, seme=4 + v)
    for i, (P, r) in enumerate((([(1, -17, 18.5), (-2, -4, 20.5), (4, 8, 20.5), (0, 22, 14.5), (1, 39, 3)], 1.7), ([(-2, -4, 20.5), (-13, -11, 22.), (-25, -9, 17)], 1.3), ([(4, 8, 20.5), (15, 1, 21.), (27, -5, 15.5)], 1.3), ([(0, 21, 15), (-10, 12, 18.8), (-19, 11, 14)], 1.))): tubo(P, (r, r * .8, r * .25), acceso('#d4f6ff', 2.6), M, passo=.25, seme=f've{i}')
    def ghiaccio(s): n = s.rumore(8, ott=3); k = np.clip(.75 + n * .5, .3, 1.2)[..., None]; ch = np.clip(gr(.05, .35, s.cresta) * .8 + gr(.06, .0, np.abs(s.rumore(9, ott=2))) * .5, 0, 1)[..., None]; return a * k * (1 - ch) + lin('#e4f8ff') * ch, 0., .12, a * (.32 * k * (1 - ch)) + lin('#bfeaff') * ch * .35
    def sfacc(F, t): q = (F.A + t * .9) % (math.pi / 3) - math.pi / 6; F.h += F.r0 * .9 * (math.cos(math.pi / 6) / np.cos(q) - 1) + gr(.86, .95, t) * 1.3   # sezione a sei facce e labbro
    for i, (A, r) in enumerate((([(-13, -18, 3), (-14, -30, 3), (-19, -39, 3), (-27, -44, 3)], (15, 9.5, 7.6, 7.2)), ([(8, -14, 2), (9, -29, 2), (13, -39, 2), (12, -49, 2)], (15, 10, 8.4, 8)), ([(24, -20, 2), (32, -29, 2), (41, -33, 2)], (11, 6.6, 5.6)))):
        L = liscia(A, passi=10); tubo(L, r, ghiaccio, M, rilievo=sfacc, seme=f'vaso{i}', passo=.25); e = unita(L[-1] - L[-2]); tubo([L[-1] - e * .4, L[-1] + e * .1], (r[-1] * .78, .1), acceso('#c4f4ff', 1.9), M)
    for x, y, h, g_, z in ((-24, -29, 13, -28, 9), (-3, -26, 14, 6, 12), (20, -29, 12, 20, 9), (-33, 9, 15, -120, 3), (33, 7, 14, 118, 3)): _cristallo(h, h * .3, [matrice((-20, 0, -g_), (x, -y, z)), M], '#8cd0f8', .35, 5, h)   # brina che salda i vasi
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
    F = Foglio(-46, -46, 46, 30, .2, 'foglia'); F.sagoma([sag]); F.h = tondo_(F.ds, 1.6) * 1.2 + F.rumore(8, ott=3) * 1.1; F.strato(1, tinta('#a81410', .42, var=0)); n = 0; from scipy.spatial import cKDTree
    pv = np.concatenate([np.stack([np.interp(np.linspace(0, len(l) - 1, 300), np.arange(len(l)), np.asarray(l, float)[:, q]) for q in (0, 1)], 1) for l in [a for a, _ in v] + w]); dv = F.sfoca(cKDTree(pv).query(np.stack([F.X, F.Y], -1))[0].astype(np.float32), .4)
    def lamina(s):   # colore continuo: caldo vicino a nervature e bordo, cupo a metà
        nn = s.sfoca(s.rumore(11, ott=2), 1.2); c = misto(np.broadcast_to(lin('#c81e14'), s.h.shape + (3,)), lin('#640a0c'), np.clip(gr(.5, 6.5, dv) * .8 - nn * .3, 0, 1)); c = misto(c, lin('#f0702a'), np.clip(gr(6, .3, s.ds) * .75 + gr(1.8, 0, dv) * .35, 0, 1)); fine = np.sin(s.X * 1.7 + s.Y * 2.6) * np.sin(s.X * 2.6 - s.Y * 1.7); return c * (1 + fine[..., None] * .06), 0., .38, lin('#ff2a10') * (np.clip(gr(5, 0, dv), 0, 1) * .10)[..., None]
    F.strato(1, lamina); F.h -= gr(.4, 4.5, dv) * .0 - np.minimum(dv, 5) * .16
    for l, r_ in v: n = np.maximum(n, F.cordone([np.asarray(l)], r_ * 2, r_ * 1.1))
    n = np.maximum(n, F.cordone(w, 1.1, .7)); F.strato(gr(.3, .8, n) * .9, cuoio('#ffd890', '#d88a34', '#6a240c', .4)); F.fine(lambda x, y, h: (x, -y, h + 6 - (x / 14) ** 2 * .9 - ((y + 5) / 20) ** 2 * 2 + np.sin(x * .16) * 1.6), trasf=M, retro=False)
    tubo(liscia([(0, 24, 5), (1, 34, 6), (7, 45, 8)], passi=10), (1.8, 1.6, 2.6), cuoio('#d88a4c', '#7a2a14', '#2a0806'), M); return 1, 1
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
