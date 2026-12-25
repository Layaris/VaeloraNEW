"""Bardature del Destriero, una per stadio: 1 = sella semplice; 2 = da viaggio, con la gualdrappa di Solenne ricamata, borse e rotolo. Costruite con il kit delle cose, appoggiate alla pelle vera del cavallo e dipinte punto per punto (vernice.py).
Uso (dopo cavallo.py): python sella.py <cartella dei png del mondo> <cartella di lavoro> [1 2]"""
import sys, os; Q_ = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv[1:]; sys.argv = sys.argv[:1]; sys.path[:0] = [Q_, Q_ + '/../cose']
import pickle
import ricetta_cose as rc
from ricetta_cose import Cosa, corda as corda_, anello as anello_, palla, hexa, A3, np
import cavallo as cv, vernice as ve; from forma import Campo, unita, gradino; from scipy.spatial import cKDTree; from scipy.ndimage import map_coordinates
SK = cv.SK; TF, TU, H = cv.TF, cv.TU, cv.H
class Pelle:
    def __init__(s, lav): d = pickle.load(open(lav + '/cavallo.pkl', 'rb')); s.cam = Campo(d['D'], *d['assi']); P, W = d['P'], d['W']; W2 = W[:, SK.gemella]; s.K = cKDTree(np.vstack([P, P * [-1, 1, 1]])); s.W = np.vstack([W, W2])
    def fuori(s, c, d, sp=0.):
        """Dal punto c nel corpo, lungo d, fino alla pelle (più sp)."""
        c, d = np.asarray(c, float), unita(np.asarray(d, float)); t = np.linspace(0, .7, 351); v = s.cam(c + d * t[:, None]); i = np.where(v > 0)[0]; i = i[0] if len(i) else 350; q = c + d * t[i]; return q + s.cam.normale(q[None], .012)[0] * sp
    def pesi(s, P): d, i = s.K.query(P, 6); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); return (s.W[i] * w[..., None]).sum(1)
PE = None; OSSA = {n: (p, tuple(x)) for n, p, x in SK.ossa}; GR = np.radians
def pelle(P): W = PE.pesi(P); return {n: W[:, i] for n, i in SK.ix.items()}

class Bardo(Cosa):
    """Maglia che ricorda di che materia è ogni faccia (arte) e le misure vere sul pezzo (uv in metri)."""
    def __init__(s, seme): super().__init__(seme); s.arte = ('cuoio', '#4a2c1a'); s.A, s.M_ = [], []
    def grezzo(s, P, uv, facce, strato='tela', tinta=None, vento=0.): super().grezzo(P, uv, facce, 'tela', tinta, vento); s.M_.append(np.array(uv, float).reshape(-1, 2)); s.A += [s.arte] * len(s.F[-1])
    def di(s, *a): s.arte = a; return s
CUOIO, SCURO, OTTONE, ORO = '#4f2f1b', '#2c1a10', ('ottone', '#8d6a37'), '#7f5d2c'
def giro(z, a, sp, yc=1.16):
    """Punto sulla pelle del tronco alla quota z, all'angolo a (gradi: 0 in cima, + a sinistra, 180 sotto)."""
    return PE.fuori((0, yc, z), (np.sin(GR(a)), np.cos(GR(a)), 0), sp)
corda = lambda m, via, r, lati=3: corda_(m, via, r * (1.15 if lati < 4 else 1), None, lati)
anello = lambda c, r, asse=(0, 1, 0), n=9: anello_(c, r, asse, n)
corni = lambda G: np.vstack([G[0], G[1:, -1], G[-1, ::-1][1:], G[::-1][1:, 0]])
def telo(m, z0, z1, a1, sp, nz, na, orlo, onda=0.):
    zz = np.linspace(z0, z1, nz); G = np.zeros((nz, na, 3)); uv = np.zeros((nz, na, 2))
    for i, z in enumerate(zz):
        k = orlo(i / (nz - 1))
        for j, a in enumerate(np.linspace(-a1, a1, na)): b = a * k; G[i, j] = giro(z, b, sp + onda * np.sin(z * 34 + b * .02) * max(0, abs(b) - 55) / 50); uv[i, j] = (z, a / a1)
    m.rete(G, uv, 'tela', .5, gira=True); return G, corni(G)
def nastro(m, via, largo, sp, col=CUOIO, verso=None):
    """Cinghia piatta lungo una via già sulla pelle, con la schiena appena bombata."""
    via = np.asarray(via, float); n = PE.cam.normale(via, .014) if verso is None else np.broadcast_to(np.asarray(verso, float), via.shape); d = unita(np.gradient(via, axis=0)); l = unita(np.cross(d, n)); G = np.stack([via - l * largo / 2 + n * sp * .1, via + n * sp, via + l * largo / 2 + n * sp * .1]); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(via, axis=0), axis=1))]; m.di('cinghia', col, largo); m.rete(G, np.stack([np.broadcast_to(u, (3, len(u))), np.broadcast_to(np.arange(3)[:, None] * largo / 2, (3, len(u)))], -1), 'tela', .5, gira=(np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ n[0]) < 0)
def pannello(m, G, W, H_, col, gira, modo='uv'): n, k = G.shape[:2]; m.di('pannello', col, W, H_, modo); m.rete(G, np.stack(np.meshgrid(np.linspace(0, H_, k), np.linspace(0, W, n)), -1)[..., ::-1], 'tela', .5, gira=gira)
def borchia(m, c, r): n = PE.cam.normale(np.asarray(c, float)[None], .012)[0]; u = unita(np.cross(n, A3(0, 1, .01))); v = np.cross(n, u); m.di(*OTTONE); m.grezzo(np.vstack([np.asarray(c) + n * r * .8, [np.asarray(c) + (u * np.cos(t) + v * np.sin(t)) * r for t in np.arange(7) * 2 * np.pi / 7]]), np.zeros((8, 2)), [[0, 1 + k, 1 + (k + 1) % 7] for k in range(7)])

def testiera(m, col, ricca=False):
    """Capezza, morso con gli anelli e redini curve fino al pomo."""
    c = lambda f, u=-.05: H(0, u, f); an = lambda f, sp, n=13, u=-.055: [PE.fuori(c(f, u), (np.sin(a), 0, 0) + TU * np.cos(a), sp) for a in np.linspace(0, 2 * np.pi, n)]
    L = .025; m.nodo = 'testa'; nastro(m, an(.385, .006), L * 1.2, .006, col); fr = [PE.fuori(c(.045), (np.sin(a), 0, 0) + TU * np.cos(a), .006) for a in np.linspace(-1.75, 1.75, 11)]; nastro(m, fr, L, .006, col)
    for s in (-1, 1):
        g = [PE.fuori(c(f, u), (s, 0, 0) + TU * .15, .007) for f, u in ((.03, -.03), (.10, -.085), (.20, -.092), (.30, -.080), (.40, -.070), (.485, -.075))]; nastro(m, g, L, .006, col); an_ = np.array(g[-1]) + A3(s * .012, 0, 0) + TF * .012; m.di(*OTTONE); corda(m, anello(an_, .027, (1, 0, 0), 12), .0055, 4)
        for f, u in ((.045, -.045), (.385, -.075)): borchia(m, PE.fuori(c(f, u), (s, 0, 0), .006), .012)
        m.nodo = 'pelle'; p0, fine = an_ - TF * .02, A3(s * .035, 1.565, .285); pt = np.array([p0 * (1 - t) + fine * t - A3(0, .20 * np.sin(np.pi * t) ** 1.2, 0) + A3(s * (.075 * np.sin(np.pi * t)), 0, 0) for t in np.linspace(0, 1, 21)])
        for _ in range(12):                                                            # la redine si tende da sola: liscia e mai dentro il collo
            pt[1:-1] = pt[1:-1] * .4 + (pt[:-2] + pt[2:]) * .3; d = PE.cam(pt); k = (d < .020) & (np.arange(21) > 1); pt[k] += PE.cam.normale(pt[k], .02) * (.020 - d[k])[:, None]; pt[0], pt[-1] = p0, fine
        m.di('cordone', col); corda(m, pt, .0075); m.nodo = 'testa'
        if ricca: q = PE.fuori(c(.10, -.10), (s, 0, 0), .012); m.di('frangia', '#641d16'); m.tornio([(.010, 0), (.005, -.016), (.016, -.080)], 6, 'tela', q, tappo=False)
    if ricca: [borchia(m, PE.fuori(c(.045), (np.sin(a), 0, 0) + TU * np.cos(a), .007), .0095) for a in np.linspace(-1.2, 1.2, 7)]
    m.nodo = 'pelle'
def sella(m, cuoio, scuro, ricca=False):
    """Sella vera: arcione davanti e paletta dietro che scendono fino alla coperta, seggio incavato, quartieri, staffe, sottopancia. Il cavaliere siede a (0, 1,50, 0,06)."""
    m.nodo = 'corpo'; zz = np.linspace(-.20, .31, 12); aa = np.linspace(-62, 62, 11); G = np.zeros((12, 11, 3)); su = lambda z: .034 + .088 * np.exp(-((z - .30) / .045) ** 2) + .118 * np.exp(-((z + .185) / .055) ** 2); ang = lambda i, a: a * (1 - .20 * (abs(i - 5.5) / 5.5) ** 3)
    for i, z in enumerate(zz):
        for j, a in enumerate(aa): k = abs(a) / 62; q = giro(z, ang(i, a), .016); G[i, j] = q + A3(0, su(z) * (1 - k ** 2.2) + .020, 0) + A3(np.sign(a) * .018 * np.sin(np.pi * k), 0, 0)
    pannello(m, G, .52, .70, cuoio, True)
    for i, dz, gi in ((0, -.004, False), (11, .012, True)):                            # le due facce degli arcioni, piene fino alla coperta
        b = np.array([giro(zz[i] + dz * 2.5, ang(i, a), .014) for a in aa]); W_ = np.stack([G[i], G[i] * .45 + b * .55 + A3(0, 0, dz), b]); pannello(m, W_, .10, .70, scuro, gi, 'v')
    m.di('cordone', ORO if ricca else SCURO); corda(m, corni(G) - A3(0, .004, 0), .010)
    for s in (-1, 1):
        zq = np.linspace(-.035, .265, 5); aq = np.linspace(46, 101, 6); Q = np.array([[giro(z + .035 * np.sin(np.pi * (a - 46) / 55), s * (46 + (a - 46) * (1 - .16 * (2 * k_ - 1) ** 4)), .030) for a in aq] for k_, z in zip(np.linspace(0, 1, 5), zq)]); pannello(m, Q, .30, .33, cuoio, s > 0); m.di('cordone', ORO if ricca else SCURO); corda(m, corni(Q)[:-5], .0055)
        x = giro(.13, s * 95, .050); giu = A3(x[0] + s * .012, .800, .135); nastro(m, [giro(.13, s * 60, .040), giro(.13, s * 78, .046), x, x * [1, 0, 1] + A3(0, .99, 0), giu + A3(0, .085, 0)], .032, .006, scuro, (s, .25, 0)); t = np.linspace(-.25, np.pi + .25, 9); m.di(*(OTTONE if ricca else ('ottone', '#77706a'))); corda(m, np.stack([0 * t + giu[0], giu[1] + .012 + .085 * np.sin(t), giu[2] + .060 * np.cos(t)], -1), .0085, 4); m.trave(giu + A3(0, 0, -.062), giu + A3(0, 0, .062), .052, .011, strato='ferro', smusso=.3, tinta=.5)
    nastro(m, [giro(.20, a, .016) for a in np.linspace(96, 264, 13)], .085, .008, scuro); [borchia(m, giro(.20 + k * .022, s * 104, .024), .011) for s in (-1, 1) for k in (-1, 1)]; m.nodo = 'pelle'

def sella_1():
    m = Bardo(81); m.nodo = 'pelle'; m.di('coperta', 'feltro', -.27, .37); G, b = telo(m, -.27, .37, 84, .015, 7, 17, lambda t: 1 - .10 * abs(2 * t - 1) ** 5); m.di('cordone', '#54422c'); corda(m, b, .007); sella(m, '#5f3a20', '#33200f'); testiera(m, '#4a2c1a'); return m, dict(lato=1024, ao=.35, ossa=OSSA, pelle=pelle, piega=50)
def sella_2():
    m = Bardo(82); m.nodo = 'pelle'; m.di('coperta', 'solenne', -.68, .40); G, b = telo(m, -.68, .40, 104, .015, 12, 21, lambda t: 1 - .05 * abs(2 * t - 1) ** 6 - .05 * np.exp(-((t - .55) / .12) ** 2), .012); m.di('cordone', ORO); corda(m, b, .0085)
    for i in range(12):                                                                # frange di filo lungo i due lembi
        for s in (0, -1): m.di('frangia', '#9a7538' if i % 2 else '#7c231a'); m.tornio([(.006, .004), (.017, -.070)], 5, 'tela', G[i, s], tappo=False)
    for s in (-1, 1):                                                                  # borse da viaggio, dietro la sella
        m.nodo = 'corpo'; p = giro(-.34, s * 74, .072); m.spingi(*p, 0); w, h, d = .14, .118, .052; V_ = []; sq = lambda v: np.sign(v) * np.abs(v) ** .55; a = np.linspace(0, 2 * np.pi, 13)
        for kz, ky in [(1., 1.), (1., .5), (1.03, 0.), (.98, -.6), (.86, -1.)]: V_.append(np.stack([d * kz * sq(np.sin(a)) * (1.12 if abs(ky) < .7 else .9), 0 * a + h * ky, w * kz * sq(np.cos(a))], -1))
        pannello(m, np.array(V_[::-1]), .25, .62, CUOIO, False, 'u'); m.grezzo(V_[-1][:-1], np.zeros((12, 2)), [[0, i + 1, i] for i in range(1, 11)]); t = np.linspace(-1, 1, 5); K = np.array([[A3(x_ * s, y_, z_ * w * 1.06) for z_ in t] for x_, y_ in ((-d, h + .012), (0, h + .030), (d * 1.12, h * .95), (d * 1.32, h * .30), (d * 1.30, -h * .10))]); pannello(m, K, .24, .30, '#5d3820', s < 0); m.togli()
        for z in (-.065, .065): nastro(m, [p + A3(s * d * k, y, z) for k, y in ((.9, .143), (1.25, .108), (1.42, .03), (1.42, -.045))], .020, .004, SCURO, (s, .1, 0)); borchia(m, p + A3(s * d * 1.50, -.03, z), .012)
        m.nodo = 'pelle'
    m.nodo = 'corpo'; via = [giro(-.29, a, .066) for a in np.linspace(-62, 62, 11)]; a = np.arange(8) * 2 * np.pi / 8; m.di('rotolo', '#6a6048'); m.spazza(via, np.stack([.060 * np.cos(a), .060 * np.sin(a)], -1), 'tela', su=(0, 0, 1), tinta=.5, uv0=(0, 0))
    for x in (-36, 36): m.di('cordone', SCURO); corda(m, anello(giro(-.29, x, .066), .064, tuple(unita(giro(-.29, x + 3, .07) - giro(-.29, x - 3, .07)))), .009)
    m.nodo = 'pelle'; sella(m, CUOIO, SCURO, True); testiera(m, '#3a2015', True)
    via = [giro(.22, -92, .026)] + [PE.fuori((0, 1.12, .40), (np.sin(x), .05 - .10 * np.cos(x), np.cos(x)), .020) for x in np.linspace(-1.35, 1.35, 15)] + [giro(.22, 92, .026)]; nastro(m, via, .044, .007, '#3a2015'); [borchia(m, PE.fuori((0, 1.12, .40), (np.sin(x), .05 - .10 * np.cos(x), np.cos(x)), .027), .011) for x in np.r_[np.linspace(-1.2, -.35, 4), np.linspace(.35, 1.2, 4)]]
    c = PE.fuori((0, 1.12, .40), (0, -.05, 1), .030); m.nodo = 'torace'; m.di('ottone', '#94703a'); a = np.arange(20) * np.pi / 10; q = [[c + A3(r * k * np.sin(t), r * k * np.cos(t), z - abs(r * k * np.sin(t)) * .3) for t, k in zip(a, np.where(np.arange(20) % 2, 1., fo))] for r, z, fo in ((.066, 0, .74), (.044, .012, 1.), (.036, .008, 1.), (.0, .020, 1.))]; P = np.concatenate(q); F = [[i * 20 + j, (i + 1) * 20 + j, (i + 1) * 20 + (j + 1) % 20, i * 20 + (j + 1) % 20] for i in range(3) for j in range(20)]; m.grezzo(P, np.zeros((80, 2)), F); m.di('smalto', '#7c1d16'); palla(m, c + A3(0, 0, .014), .019, 'tela', (1, 1, .7), (4, 8)); m.nodo = 'pelle'; return m, dict(lato=1024, ao=.35, ossa=OSSA, pelle=pelle, piega=50)

# ------------------------------------------------------------------ pittura
def emblema(tex):
    """Il sole con la criniera di leone, preso dagli stendardi del Borgo già approvati."""
    from PIL import Image; I = np.asarray(Image.open(tex + '/stoffe_bc.png').convert('RGB')).astype(float) / 255; k = I.shape[0] / 1000; return gradino(.24, .40, I[..., 1]), k
def tralcio(q, y):
    """Onda con una voluta in ogni ansa: q lungo l'orlo, y dal centro della fascia (metri)."""
    L = .096; c = np.floor(q / L); x = q - (c + .5) * L; s = np.where(c % 2 == 0, 1., -1.); f = gradino(.0030, .0016, np.abs(y - s * .013 * np.cos(np.pi * x / L) * -1)); r = np.hypot(x, y - s * .004); t = np.arctan2((y - s * .004) * s, x) / (2 * np.pi); return np.maximum(f, gradino(.24, .14, np.abs(((r / .0088 - t) % 1) - .5)) * gradino(.0185, .0165, r) * (r > .002))
def dipingi(n, m, tex, lav):
    import bpy; from PIL import Image
    ob = bpy.data.objects[n]; me = ob.data; lato = 1024; uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); uv[:, 1] = 1 - uv[:, 1]; P, M_, F = np.vstack(m.P), np.vstack(m.M_), np.vstack(m.F); ini = np.empty(len(me.polygons), int); me.polygons.foreach_get('loop_start', ini); T, U, D = [], [], []
    for i, f in enumerate(F):
        for a in ((0, 1, 2), (0, 2, 3))[:1 if f[3] < 0 else 2]: T.append(f[list(a)]); U.append(uv[ini[i] + np.array(a)]); D.append(i)
    T, U, D = np.array(T), np.array(U), np.array(D); k, t, b = ve.stendi(U, lato); b = b[..., None]; p = (P[T[t]] * b).sum(1); uvm = (M_[T[t]] * b).sum(1); u, v = uvm.T; ao = np.asarray(Image.open(f'{lav}/{n}_orm.png').convert('RGB')).astype(float)[k][:, 0] / 255
    ar = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); d1_, d2_ = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; au = np.abs(d1_[:, 0] * d2_[:, 1] - d1_[:, 1] * d2_[:, 0]); metri = (np.sqrt(ar / np.maximum(au, 1e-12)) / lato)[t]; print(n, 'triangoli', len(T), f'{1000 * np.median(metri):.1f} mm a punto, coperto {k.mean():.0%}')
    chi = {a: i for i, a in enumerate(dict.fromkeys(m.A))}; A = np.array([chi[a] for a in m.A])[D[t]]; C, Hh, R, Me = np.zeros((len(t), 3)), np.zeros(len(t)), np.zeros(len(t)), np.zeros(len(t)); E, ke = emblema(tex)
    for a, i in chi.items():
        q = A == i; pp, uu, vv, o = p[q], u[q], v[q], ao[q]
        if not len(pp): continue
        if a[0] == 'cinghia': r = ve.cuoio(pp, a[1], np.minimum(vv, a[2] - vv), uu, .7, a[2] > .021)
        elif a[0] == 'pannello': W, H_, mo = a[2:]; ed = {'uv': np.minimum(np.minimum(uu, W - uu), np.minimum(vv, H_ - vv)), 'u': np.minimum(uu, W - uu), 'v': np.minimum(uu, W - uu)}[mo]; r = ve.cuoio(pp, a[1], ed, np.where(np.minimum(uu, W - uu) < np.minimum(vv, H_ - vv), vv, uu), .8)
        elif a[0] == 'ottone': r = ve.ottone(pp, o, a[1])
        elif a[0] == 'cordone': r = ve.corda(pp, uu, vv, a[1])
        elif a[0] == 'frangia': fi = np.clip(1.7 * ve.N(pp * [1, .06, 1], 330) - .35, 0, 1); r = (ve.pieno(a[1], len(pp)) * (.75 + .75 * fi)[:, None], fi * .001, .85 - .1 * fi, 0 * fi); ao[q] = np.maximum(o, .75)
        elif a[0] == 'smalto': n_ = len(pp); r = (np.tile(ve.tinta(a[1]), (n_, 1)) * (.7 + .6 * ve.N(pp, 60))[:, None], np.zeros(n_), np.full(n_, .22), np.zeros(n_))
        elif a[0] == 'rotolo': r = ve.tessuto(pp, uu, vv, a[1], .0045, .8); st = ve.G(.012, .009, np.abs(np.abs(uu - uu.max() / 2) - .10)); r = (ve.mescola(r[0], ve.pieno('#5a1a14', len(pp)), st * .85), *r[1:])
        else:                                                                          # coperta: u = quota lungo il cavallo, v = da -1 a 1 da un lembo all'altro
            z0, z1 = a[2:]; giu = (1 - np.abs(vv)) * (.545 if a[1] == 'solenne' else .43); d1, d2 = uu - z0, z1 - uu; e = np.minimum(np.minimum(d1, d2), giu); lu = np.where(giu < np.minimum(d1, d2), uu, vv * .545); sx = vv * .545
            if a[1] == 'feltro': r = ve.tessuto(pp, uu, sx, '#7d7058', .005, .5); f = ve.G(.0050, .0036, np.abs(e - .030)) + ve.G(.0030, .0018, np.abs(e - .043)); r = (ve.mescola(r[0], ve.pieno('#4d2a1a', len(pp)), f * .8), *r[1:])
            else:
                r = ve.tessuto(pp, uu, sx, '#64201a', .0036, .75); f = np.maximum(ve.G(.012, .010, np.abs(e - .026)), ve.G(.0035, .0020, np.abs(e - .046))); f = np.maximum(f, tralcio(lu + 3, e - .078) * (e > .05)); f = np.maximum(f, ve.G(.0030, .0016, np.abs(e - .108)))
                Rm = .098; x, y = sx / Rm, (uu + .535) / Rm; I = map_coordinates(E, [(400 - y * 186) * ke, (250 + x * 186) * ke], order=1, mode='nearest') * (np.hypot(x, y) < 1.0); f = np.maximum(f * (np.hypot(x, y) > 1.08), I); r = ve.filo_oro(r, pp, uu, sx, np.clip(f, 0, 1))
            po = ve.G(.12, .0, giu) * np.clip(ve.N(pp, 9) * 2 - .5, 0, 1) * .45; r = (ve.mescola(r[0], ve.pieno('#8d7a5c', len(pp)), po), *r[1:])
        C[q], Hh[q], R[q], Me[q] = r
    C = C * (.42 + .58 * ao)[:, None]; img = lambda X, f: (np.clip(ve.allarga(np.where(k[..., None], _metti(k, X), f), k, 8), 0, 1) * 255 + .5).astype('u1'); Image.fromarray(img(C, C.mean(0))).save(f'{lav}/{n}_bc.png'); Image.fromarray(img(np.stack([ao, R, Me], 1), (1, .8, 0))).save(f'{lav}/{n}_orm.png'); Image.fromarray((ve.rilievo(Hh, k, metri, 1.) * 255 + .5).astype('u1')).save(f'{lav}/{n}_n.png')
def _metti(k, X): I = np.zeros(k.shape + (X.shape[1],)); I[k] = X; return I

if __name__ == '__main__':
    tex, lav = os.path.abspath(arg[0]), os.path.abspath(arg[1]); PE = Pelle(lav); rc.disegna_piume(lav)
    for k in arg[2:] or ['1', '2']: n = 'sella_' + k; m_ = globals()[n](); rc.COSE[n] = lambda m_=m_: m_; rc.cuoci(n, tex, lav); dipingi(n, m_[0], tex, lav)
