"""Bardature del Destriero, una per stadio: 1 = sella semplice; 2 = da viaggio, con coperta rossa e oro, borse e rotolo. Costruite con il kit delle cose e appoggiate alla pelle vera del cavallo.
Uso (dopo cavallo.py): python sella.py <cartella dei png del mondo> <cartella di lavoro> [1 2]"""
import sys, os; Q_ = os.path.dirname(os.path.abspath(__file__)); arg = sys.argv[1:]; sys.argv = sys.argv[:1]; sys.path[:0] = [Q_, Q_ + '/../cose']
import pickle
import ricetta_cose as rc
from ricetta_cose import Cosa, corda as corda_, anello as anello_, palla, hexa, A3, np
import cavallo as cv; from forma import Campo, unita; from scipy.spatial import cKDTree
SK = cv.SK; TF, TU, H = cv.TF, cv.TU, cv.H
class Pelle:
    def __init__(s, lav): d = pickle.load(open(lav + '/cavallo.pkl', 'rb')); s.cam = Campo(d['D'], *d['assi']); P, W = d['P'], d['W']; W2 = W[:, SK.gemella]; s.K = cKDTree(np.vstack([P, P * [-1, 1, 1]])); s.W = np.vstack([W, W2])
    def fuori(s, c, d, sp=0.):
        """Dal punto c nel corpo, lungo d, fino alla pelle (più sp)."""
        c, d = np.asarray(c, float), unita(np.asarray(d, float)); t = np.linspace(0, .7, 351); v = s.cam(c + d * t[:, None]); i = np.where(v > 0)[0]; i = i[0] if len(i) else 350; q = c + d * t[i]; return q + s.cam.normale(q[None], .012)[0] * sp
    def pesi(s, P): d, i = s.K.query(P, 6); w = 1 / (d + .01); w /= w.sum(1, keepdims=True); return (s.W[i] * w[..., None]).sum(1)
PE = None
OSSA = {n: (p, tuple(x)) for n, p, x in SK.ossa}
def pelle(P): W = PE.pesi(P); return {n: W[:, i] for n, i in SK.ix.items()}
GR = np.radians
# pochi triangoli, tutti dove si vedono: cordoncini a tre lati, anelli corti, borchie a bottone
corda = lambda m, via, r, col, lati=3: corda_(m, via, r * (1.15 if lati < 4 else 1), col, min(lati, 4))
anello = lambda c, r, asse=(0, 1, 0), n=9: anello_(c, r, asse, min(n, 9))
def giro(z, a, sp, yc=None):
    """Punto sulla pelle del tronco alla quota z, all'angolo a (gradi: 0 in cima, + a sinistra, 180 sotto)."""
    yc = 1.16 if yc is None else yc; return PE.fuori((0, yc, z), (np.sin(GR(a)), np.cos(GR(a)), 0), sp)
def telo(m, z0, z1, a0, a1, sp, nz, na, orlo=None, strato='tela', spess=.008, onda=0., tinta=.5):
    """Panno appoggiato sulla schiena: i bordi seguono la curva 'orlo' (quanto si accorcia agli angoli)."""
    zz = np.linspace(z0, z1, nz); G = np.zeros((nz, na, 3)); uv = np.zeros((nz, na, 2))
    for i, z in enumerate(zz):
        k = orlo(i / (nz - 1)) if orlo else 1.
        for j, a in enumerate(np.linspace(a0, a1, na)): b = a * k; G[i, j] = giro(z, b, sp + onda * np.sin(z * 34 + b * .02) * max(0, abs(b) - 55) / 50); uv[i, j] = (z, a * .006)
    m.rete(G, uv, strato, tinta, gira=True); b = np.vstack([G[0], G[1:, -1], G[-1, ::-1][1:], G[::-1][1:, 0]]); return G, b
def nastro(m, via, largo, sp, col, strato='cuoio', tinta=.5, verso=None):
    """Cinghia piatta lungo una via già sulla pelle."""
    via = np.asarray(via, float); n = PE.cam.normale(via, .014) if verso is None else np.broadcast_to(np.asarray(verso, float), via.shape); d = unita(np.gradient(via, axis=0)); l = unita(np.cross(d, n)); m.tingi(col); G = np.stack([via - l * largo / 2 + n * sp * .1, via + n * sp, via + l * largo / 2 + n * sp * .1]); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(via, axis=0), axis=1))]; m.rete(G, np.stack([np.broadcast_to(u, (3, len(u))), np.broadcast_to(np.arange(3)[:, None] * largo / 2, (3, len(u)))], -1), strato, tinta, gira=(np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ n[0]) < 0); m.tingi()
def borchia(m, c, r, col='#c99a3c'): n = PE.cam.normale(np.asarray(c, float)[None], .012)[0]; u = unita(np.cross(n, A3(0, 1, .01))); v = np.cross(n, u); m.tingi(col); m.grezzo(np.vstack([np.asarray(c) + n * r * .8, [np.asarray(c) + (u * np.cos(t) + v * np.sin(t)) * r for t in np.arange(7) * 2 * np.pi / 7]]), np.zeros((8, 2)), [[0, 1 + k, 1 + (k + 1) % 7] for k in range(7)], 'ferro', .6); m.tingi()

def testiera(m, col, ricca=False):
    """Capezza, morso con gli anelli e redini fino alla sella."""
    c = lambda f, u=-.05: H(0, u, f); an = lambda f, sp, n=13, u=-.055: [PE.fuori(c(f, u), (np.sin(a), 0, 0) + TU * np.cos(a), sp) for a in np.linspace(0, 2 * np.pi, n)]
    L = .024 if ricca else .021; m.nodo = 'testa'; nastro(m, an(.385, .006), L * 1.2, .006, col); fr = [PE.fuori(c(.045), (np.sin(a), 0, 0) + TU * np.cos(a), .006) for a in np.linspace(-1.75, 1.75, 11)]; nastro(m, fr, L, .006, col)
    for s in (-1, 1):
        g = [PE.fuori(c(f, u), (s, 0, 0) + TU * .15, .007) for f, u in ((.03, -.03), (.10, -.085), (.20, -.092), (.30, -.080), (.40, -.070), (.485, -.075))]; nastro(m, g, L, .006, col); an_ = np.array(g[-1]) + A3(s * .012, 0, 0) + TF * .012; m.tingi('#c9a24a' if ricca else '#8d8a84'); corda(m, anello(an_, .027, (1, 0, 0), 12), .0055, '#c9a24a' if ricca else '#9a968e', 5)
        for f, u in ((.045, -.045), (.385, -.075)): borchia(m, PE.fuori(c(f, u), (s, 0, 0), .006), .012, '#d4a53e' if ricca else '#9a968e')
        # redini: dal morso, lungo il collo, fino al pomo
        m.nodo = 'pelle'; pt = [an_ - TF * .02]; fine = A3(s * .035, 1.575, .30)
        for t in np.linspace(.10, 1, 15): q = pt[0] * (1 - t) + fine * t - A3(0, .16 * np.sin(np.pi * t), 0) + A3(s * (.05 * np.sin(np.pi * t)), 0, 0); d = PE.cam(q[None])[0]; q = q + (PE.cam.normale(q[None], .02)[0] * (.022 - d) if d < .022 else 0); pt.append(q)
        corda(m, pt, .0085, col); m.nodo = 'testa'
        if ricca: q = PE.fuori(c(.10, -.10), (s, 0, 0), .012); m.tingi('#a3241c'); m.tornio([(.004, 0), (.013, -.02), (.024, -.10)], 5, 'tela', q, tappo=False); m.tingi()
    if ricca:
        for a in np.linspace(-1.2, 1.2, 7): borchia(m, PE.fuori(c(.045), (np.sin(a), 0, 0) + TU * np.cos(a), .007), .0095)
    m.nodo = 'pelle'
def sella(m, cuoio, scuro, oro=None, staffa='#9a968e'):
    """Sella vera: arcione davanti e paletta dietro, seggio incavato, quartieri che scendono, staffe, sottopancia. Il cavaliere siede a (0, 1,50, 0,06)."""
    m.nodo = 'corpo'; zz = np.linspace(-.20, .32, 12); aa = np.linspace(-62, 62, 11); G = np.zeros((12, 11, 3)); su = lambda z: .034 + .115 * np.exp(-((z - .305) / .050) ** 2) + .125 * np.exp(-((z + .185) / .055) ** 2)
    for i, z in enumerate(zz):
        for j, a in enumerate(aa): k = abs(a) / 62; q = giro(z, a * (1 - .20 * (abs(i - 5.5) / 5.5) ** 3), .016); al = su(z) * (1 - k ** 2.2) + .020; G[i, j] = q + A3(0, al, 0) + A3(np.sign(a) * .018 * np.sin(np.pi * k), 0, 0)
    uv = np.stack(np.meshgrid(aa * .006, zz), -1); m.tingi(cuoio); m.rete(G, uv, 'cuoio', .55, gira=True); m.tingi(scuro); [m.rete(np.stack([G[i], G[i] - A3(0, .075, 0)]), np.zeros((2, 11, 2)), 'cuoio', .8, gira=i != 0) for i in (0, -1)]; b = np.vstack([G[0], G[1:, -1], G[-1, ::-1][1:], G[::-1][1:, 0]]); corda(m, b - A3(0, .008, 0), .011, oro or scuro, 5)
    for s in (-1, 1):
        zq = np.linspace(-.035, .265, 5); aq = np.linspace(46, 101, 6); Q = np.array([[giro(z + .035 * np.sin(np.pi * (a - 46) / 55), s * (46 + (a - 46) * (1 - .16 * (2 * k_ - 1) ** 4)), .030) for a in aq] for k_, z in zip(np.linspace(0, 1, 5), zq)]); m.tingi(cuoio); m.rete(Q, np.stack(np.meshgrid(aq * .006, zq), -1), 'cuoio', .5, gira=s > 0); b = np.vstack([Q[0], Q[1:, -1], Q[-1, ::-1][1:]]); corda(m, b, .006, oro or scuro, 4)
        top = giro(.13, s * 60, .040); x = giro(.13, s * 95, .050); giu = A3(x[0] + s * .012, .800, .135); nastro(m, [top, giro(.13, s * 78, .046), x, x * [1, 0, 1] + A3(0, .99, 0), giu + A3(0, .085, 0)], .030, .006, scuro, verso=(s, .25, 0)); t = np.linspace(-.25, np.pi + .25, 8); corda(m, np.stack([0 * t + giu[0], giu[1] + .012 + .085 * np.sin(t), giu[2] + .060 * np.cos(t)], -1), .0085, staffa, 4); m.tingi(staffa); m.trave(giu + A3(0, 0, -.062), giu + A3(0, 0, .062), .052, .011, strato='ferro', smusso=.3, tinta=.5); m.tingi()
    nastro(m, [giro(.20, a, .016) for a in np.linspace(96, 264, 13)], .085, .008, scuro); [borchia(m, giro(.20 + k * .022, s * 104, .020), .011, staffa) for s in (-1, 1) for k in (-1, 1)]; m.nodo = 'pelle'

def sella_1():
    m = Cosa(81); m.nodo = 'pelle'; m.tingi('#b7a78c'); G, b = telo(m, -.27, .37, -84, 84, .015, 7, 17, lambda t: 1 - .10 * abs(2 * t - 1) ** 5); corda(m, b, .007, '#8a6a42', 4); sella(m, '#9a6238', '#4a2c1a'); testiera(m, '#6a4226')
    return m, dict(lato=1024, ao=.35, ossa=OSSA, pelle=pelle, piega=50)
def sella_2():
    m = Cosa(82); m.nodo = 'pelle'; R, O = '#8f1d1a', '#c9983a'
    m.tingi(R); G, b = telo(m, -.68, .40, -104, 104, .015, 12, 21, lambda t: 1 - .05 * abs(2 * t - 1) ** 6 - .05 * np.exp(-((t - .55) / .12) ** 2), onda=.012)
    for q, l in ((3.2, .034),):                                               # balza d'oro tutto attorno
        q_ = q * .010; via = [giro(np.clip(p[2], -.68 + q_, .40 - q_), np.degrees(np.arctan2(p[0], p[1] - 1.16)) * (1 - q_ * .55), .019) for p in b]; nastro(m, via, l, .001, O, 'tela', .6)
    corda(m, b, .009, O)
    for i in range(0, 12):                                                            # frange lungo i due lembi
        for s in (0, -1): p = G[i, s]; m.tingi(O if i % 2 else '#e0bd6a'); m.tornio([(.006, .004), (.019, -.066)], 4, 'tela', p, tappo=False)
    for s in (-1, 1):                                                                 # il sole d'oro sull'anca
        c0 = -.49; raggi = [];
        for k in range(24): t = k * np.pi / 12; r = .085 if k % 2 else .050; p = PE.fuori((0, 1.16, c0 + r * np.cos(t)), (s * np.sin(GR(62)) , np.cos(GR(62)) + 0, 0), .016) if 0 else giro(c0 + r * np.cos(t), s * (62 + r * np.sin(t) / .0052), .021); raggi.append(p)
        ce = giro(c0, s * 62, .027); m.tingi('#dcae4c'); m.grezzo(np.vstack([ce, raggi]), np.zeros((25, 2)), [[0, 1 + k, 1 + (k + 1) % 24] if s < 0 else [0, 1 + (k + 1) % 24, 1 + k] for k in range(24)], 'tela', .6); borchia(m, ce, .026, '#e8c260')
        # borse da viaggio, dietro la sella
        m.nodo = 'corpo'; n = A3(s, .18, 0); p = giro(-.36, s * 72, .075); m.tingi('#7a4a2a'); m.spingi(*p, 0); w, h, d = .15, .125, .055; pr = [(1., 1.), (1., .5), (1.03, 0.), (.98, -.6), (.86, -1.)]
        V_ = []
        for kz, ky in pr: a = np.linspace(0, 2 * np.pi, 13); sq = lambda v: np.sign(v) * np.abs(v) ** .55; V_.append(np.stack([d * kz * sq(np.sin(a)) * (1.12 if abs(ky) < .7 else .9), 0 * a + h * ky, w * kz * sq(np.cos(a))], -1))
        m.rete(np.array(V_[::-1]), np.stack(np.meshgrid(np.linspace(0, .5, 13), np.linspace(0, .25, 5)), -1), 'cuoio', .5); m.grezzo(np.vstack([V_[-1][:-1]]), np.zeros((12, 2)), [[0, i + 1, i] for i in range(1, 11)], 'cuoio', .3); t = np.linspace(-1, 1, 5); m.tingi('#6a3d22'); K = np.array([[A3(x_ * s, y_, z_ * w * 1.06) for z_ in t] for x_, y_ in ((-d, h + .012), (0, h + .030), (d * 1.12, h * .95), (d * 1.32, h * .30), (d * 1.30, -h * .10))]); m.rete(K, np.stack(np.meshgrid(t * .15, np.linspace(0, .2, 5)), -1), 'cuoio', .6, gira=s < 0); m.togli()
        for z in (-.07, .07): nastro(m, [p + A3(s * d * k, y, z) for k, y in ((.9, .15), (1.25, .115), (1.42, .03), (1.42, -.045))], .020, .004, '#3f2415', verso=(s, .1, 0)); borchia(m, p + A3(s * d * 1.50, -.03, z), .013, O)
        m.nodo = 'pelle'
    m.nodo = 'corpo'; via = [giro(-.30, a, .070) for a in np.linspace(-66, 66, 11)]; a = np.arange(8) * 2 * np.pi / 8; m.tingi('#6f7f52'); m.spazza(via, np.stack([.062 * np.cos(a), .062 * np.sin(a)], -1), 'tela', su=(0, 0, 1), tinta=.5); [corda(m, anello(giro(-.30, x, .070), .066, tuple(unita(giro(-.30, x + 3, .07) - giro(-.30, x - 3, .07))), 12), .009, '#3f2415', 4) for x in (-40, 40)]; m.nodo = 'pelle'
    sella(m, '#7a4426', '#371f12', O, O); testiera(m, '#5a2418', True)
    # pettorale con il medaglione del sole
    via = [giro(.22, -92, .026)] + [PE.fuori((0, 1.12, .40), (np.sin(x), .05 - .10 * np.cos(x), np.cos(x)), .020) for x in np.linspace(-1.35, 1.35, 15)] + [giro(.22, 92, .026)]; nastro(m, via, .042, .007, '#5a2418'); c = PE.fuori((0, 1.12, .40), (0, -.05, 1), .030); m.nodo = 'torace'; m.tingi('#dcae4c'); q = []
    for k in range(24): t = k * np.pi / 12; r = .068 if k % 2 else .046; q.append(c + A3(r * np.sin(t), r * np.cos(t), -abs(r * np.sin(t)) * .25))
    m.grezzo(np.vstack([c + A3(0, 0, .018), q]), np.zeros((25, 2)), [[0, 1 + (k + 1) % 24, 1 + k] for k in range(24)], 'ferro', .6); m.tingi('#b5261c'); palla(m, c + A3(0, 0, .018), .022, 'vetro', (1, 1, .7), (4, 8), tinta=.7); m.tingi(); m.nodo = 'pelle'; return m, dict(lato=1024, ao=.35, ossa=OSSA, pelle=pelle, piega=50)

if __name__ == '__main__':
    tex, lav = os.path.abspath(arg[0]), os.path.abspath(arg[1]); PE = Pelle(lav); rc.disegna_piume(lav)
    if 'conta' in arg: [print(k, sum(len(f) if len(f[0]) == 3 else 2 * len(f) for f in globals()['sella_' + k]()[0].F)) for k in '12']; sys.exit()
    for k in arg[2:] or ['1', '2']: n = 'sella_' + k; rc.COSE[n] = globals()[n]; rc.cuoci(n, tex, lav)
