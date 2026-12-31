"""Le sette chiome (il Guerriero ha la sua, spettinata.py). Uso (dopo chiome.mjs estrai): python chiome.py <corpo> <cartella>      poi chiome.mjs cuci, poi mani.mjs
Tutte a schede: strisce strette con i fili disegnati (fili.py), in quattro o cinque strati sopra una calotta scura. Regola: una direzione chiara, attaccatura a peli corti, in fondo ciuffi di lunghezze diverse."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ciocche import *
RADICE = (0., .075, 1.)
def bordo(c, da, a, f0, verso=4., passo=2.6, giri=2, lungo=.24, nomi=('rada0', 'rada1')):
    """l'orlo dei capelli, lo stesso per tutti: sotto c'è la radice dipinta sulla pelle (tinte.py), qui la peluria rada e trasparente che nasce sull'orlo e corre indietro posata sulla testa; i fili lunghi cominciano un centimetro più in su. f0: dove nasce, per ogni grado; verso: quanto piega di lato andando indietro"""
    for s in (-1, 1):
        for g in range(giri):
            for p in np.arange(da, a, passo) + g * passo / giri:
                q = s * (p + c.j(1.8)); f = f0(q) + .060 - .150 * c.u(0, 1) ** .75; L = lungo * c.u(.55, 1.2); vv = verso * float(liscio(0, 25, p)); c.scheda([c.su(q, f, .1), c.su(q + s * vv * .7, f - L * .25, .5), c.su(q + s * vv * 1.7, f - L * .6, 1.0), c.su(q + s * vv * 2.8, f - L, .5)], [7, 9, 11, 10], nomi[c.rs.randint(2)], 0 if g else 1, 6, 'testa', agio=.15, v=(0., .72), colonne=2)      # i fili della striscia nascono ognuno alla sua altezza (fili.py), e le strisce stanno sparse per un centimetro e mezzo, sempre più fitti andando in su: la pelle si vede fra i primi
def lanugine(c, f0):
    """alle tempie e sulla fronte, fuori dall'orlo: capelli fini uno per uno, sempre più radi verso il viso. Da soli i ciuffi finivano a sega"""
    for s in (-1, 1):
        for p in np.arange(6., 96., 2.9):
            q = s * (p + c.j(1.4)); f = f0(q) + .012 + .075 * c.u(0, 1) ** 1.6; L = c.u(.09, .16); vv = s * (2. + 5. * float(liscio(20, 60, p))); c.scheda([c.su(q, f, .1), c.su(q + vv * .5, f - L * .5, .7), c.su(q + vv, f - L, .9)], [5., 6., 6.], ('rada1', 'rada0')[c.rs.randint(2)], 0, 4, 'testa', agio=.15, v=(0., .60), colonne=2)
def nuca(c):
    """dietro le orecchie e sulla nuca i capelli non finiscono a filo: un centimetro di peli radi, ognuno nato a un'altezza sua, sempre più pochi verso il collo"""
    for s in (-1, 1):
        for g in range(6):
            for p in np.arange(78, 180, 4.6) + g * .77:
                q = s * min(179.5, p + c.j(1.4)); f = .930 + .150 * c.rs.rand() ** 1.7; L = c.u(.10, .20); vv = 3.2 * float(liscio(180, 150, p)); c.scheda([c.su(q, f, .15), c.su(q + s * vv, f - L * .45, .9), c.su(q + s * vv * 2.2, f - L, .8)], [5.5, 6., 6.], ('rada0', 'rada1')[c.rs.randint(2)], 0, 3, 'testa', agio=.15, v=(0., .70), colonne=2)
def ciglia(c, donna):
    """le ciglia: due strisce sottili di peli per occhio, nate sull'orlo della palpebra di sopra (testa.py lo misura), più lunghe verso fuori"""
    from fili import POSTO
    f = f'{c.lav}/ciglia.json'
    if not os.path.exists(f): return
    for B in json.load(open(f)):
        B = np.array(B) * 1e3; B = B[np.argsort(np.abs(B[:, 0]))]; s = np.sign(B[0, 0]); t = np.linspace(0, 1, len(B)); tt = np.linspace(.04, 1, 9); k = np.ones(5) / 5
        P = np.stack([np.interp(tt, t, np.convolve(np.pad(B[:, i], 2, mode='edge'), k, 'valid')) for i in range(3)], 1); P = np.stack([P[:, 0], -P[:, 1], P[:, 2]], 1)      # x di lato, D avanti, quota
        for giro, (col, su, ap) in enumerate((('corta', 1., 1.), ('rada1', .7, 1.3))):
            L = (6.6 if donna else 4.4) * (.40 + .60 * liscio(0, .70, tt)) * (.10 + .90 * liscio(1.0, .86, tt)) * (1. - .12 * giro); di = np.stack([s * (-.10 + .60 * tt ** 1.5) * ap, 1. - .45 * tt, 0 * tt], 1); di = di / np.linalg.norm(di, axis=1)[:, None]
            X = np.stack([P - di * .8, P + di * (L * .55)[:, None] + V(0, 0, 1) * (L * .10 * su)[:, None], P + di * (L * .82)[:, None] + V(0, 0, 1) * (L * .60 * su)[:, None]]); x0, x1 = POSTO[col]; u = np.abs((tt * 2) % 2 - 1); U = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * (.04 + .92 * u))[None], np.array([.22, .66, .985])[:, None]), -1); N = np.broadcast_to(norm(V(0, .8, .6)), X.shape); c.ciglia.append((X, N, U, 1 - giro))
class Verso:
    """Come corrono i capelli tirati indietro: per ogni punto dell'attaccatura (gradi dalla fronte) la strada sulla testa e dove cadono. In mezzo si interpola, così due ciocche vicine non si incrociano per caso."""
    def __init__(s, c, chiavi): s.c, s.a = c, np.array([k[0] for k in chiavi], float); s.K = np.array([[*sum(k[1], ()), *sum(k[2], ())] for k in chiavi], float); s.n = len(chiavi[0][1])
    def __call__(s, p, h=1., da=1., svia=0., giu=None, z=None):
        l, a = (1 if p >= 0 else -1), abs(p); k = [np.interp(a, s.a, s.K[:, i]) for i in range(s.K.shape[1])]; T = k[:2 * s.n]; C = k[2 * s.n:]; via = [s.c.su(l * T[0], T[1] * da * 1.035, -3.), s.c.su(l * T[0], T[1] * da * .965, .3)] + [s.c.su(l * T[2 * i], T[2 * i + 1], h * min(1, .35 + .3 * i)) for i in range(1, s.n)]
        for i in range(0, len(C), 3): q = (i // 3 + 1) / (len(C) // 3); via.append(V(l * C[i] + svia * q, C[i + 1] - h, C[i + 2] if giu is None or q < 1 else giu))
        return via
EMME = lambda p: .050 * math.exp(-(p / 11.) ** 2) - .060 * math.exp(-((abs(p) - 31.) / 14.) ** 2) - .030 * float(liscio(78, 58, abs(p)))      # l'attaccatura degli uomini: una punta in mezzo, due rientri ai lati
def eclissario():
    c = Capo(LAV, 'eclissario', 7); c.spesso = (6.5, 8.5); c.fondo = 6.; c.fino = .85; c.righe1 = .62; c.alza = lambda d: -2.5 * float(liscio(.45, .85, abs(d[0]))) * float(liscio(-.55, .1, d[1])) - 1. * float(liscio(.45, .9, d[1])) - 2. * float(liscio(.32, .62, abs(d[0])) * liscio(.45, .75, d[2])); c.nodo = (norm(V(0, -.94, .42)), 9., .80)
    F = Verso(c, [(0, ((0, 1.), (0, .78), (1, .45), (6, .12), (177, .25), (179, .60)), ((0, -92, 1690), (0, -118, 1570), (0, -130, 1300))), (30, ((30, 1.), (29, .80), (29, .50), (44, .22), (150, .28), (165, .62)), ((15, -90, 1690), (18, -116, 1570), (17, -128, 1310))), (55, ((55, 1.), (58, .86), (68, .66), (90, .50), (136, .50), (160, .68)), ((27, -86, 1690), (34, -112, 1570), (30, -124, 1330))),
        (75, ((75, 1.), (79, .92), (92, .79), (112, .69), (138, .65), (160, .73)), ((36, -80, 1690), (47, -106, 1570), (42, -118, 1360))), (95, ((95, 1.), (102, .92), (114, .84), (128, .78), (145, .74), (160, .78)), ((44, -74, 1690), (60, -98, 1570), (54, -112, 1390))), (120, ((120, 1.), (126, .90), (134, .82), (144, .76), (153, .75), (162, .80)), ((46, -66, 1690), (66, -90, 1570), (58, -106, 1410))),
        (150, ((150, 1.), (153, .94), (156, .88), (160, .84), (165, .82), (170, .86)), ((30, -66, 1690), (40, -92, 1570), (38, -108, 1450))), (180, ((180, 1.), (180, .95), (180, .92), (180, .90), (180, .88), (180, .90)), ((0, -68, 1690), (0, -94, 1570), (0, -110, 1420)))])
    c.fili = [1580 / 2048, 8 / 2048, 2018 / 2048, 544 / 2048]; onda = lambda p: .902 - .02 * float(liscio(92, 112, abs(p))) + EMME(p) + .012 * math.sin(p * .33 + .6) + .010 * math.sin(p * .83) + c.j(.055)
    v = lambda s, a, h, sv=0., z=None: F(s * a, h, onda(s * a) if h > -3 else .92, sv, z); DA = (0., .075, 1.)      # tirati indietro la radice è in vista: quella disegnata, scura per 4 cm, si stringe in uno
    quale, strato = strati(c, v, (.55, .85, 1, 1.02, 1.04, 1.06, 1.06, 1.05, 1.02, .98), 0)
    strato(11, -5., 43, ('fitta0',), lambda i: 2 if i % 2 else 1, 4., (30, 70), 2., 178., agio=-5., aria=1., arco=.02, colonne=2, v=DA)
    strato(15, -1.4, 35, ('fitta1', 'fitta2'), lambda i: 2 if i % 3 == 1 else 1, 5., (-10, 60), 0., 178., agio=-1., aria=4.5, arco=.03, v=DA)
    strato(17, 1.1, 29, ('fitta1', 'fitta2', 'fitta2', 'media1'), lambda i: i % 2, 7., (-15, 120), 0., 176., agio=2., aria=8.5, arco=.05, v=DA)
    strato(16, 2.6, 20, ('media0', 'media1', 'media2'), lambda i: 1 if i % 4 == 0 else 0, 9., (-20, 180), 0., 150., agio=4.6, aria=12.5, v=DA)
    strato(6, 4., 16, ('rada0', 'rada1'), 0, 14., (-10, 200), 4., 140., agio=7., aria=15., colonne=2, v=DA)
    # davanti: due ciuffi morbidi, uno per tempia: nascono dentro la massa e scendono vicini al viso
    for s, z in ((1, 1674), (-1, 1694)):
        k = lambda p, f, h=0.: c.su(s * p, f, h)
        for d, w, col, h in ((0, 17, 'media1', 0), (4, 13, 'media0', 1.8), (-3, 12, 'rada0', 3.)): c.scheda([k(35 + d, .84, -3), k(40 + d, .92, 1. + h * .5), k(47 + d, 1.0, 3.5 + h), k(57 + d, 1.10, 6 + h), V(s * (69 + h), 104, 1728), V(s * (65 + d), 103, z + 5 * d)], [w * .7, w * .8, w * .85, w * .85, w * .8, w * .7], col, 1 if d == 0 else 0, 14, 'ciuffo', agio=.5, v=(.08, 1.))
    bordo(c, 0., 100., lambda p: .965 + EMME(p), 5., 2.4, 3); nuca(c); lanugine(c, lambda p: .985 + EMME(p))
    c.pezzi = {1: 'via', 0: 'posa'}; return c
def strade(c, x0, K, gonfio=7.):
    """Capelli sciolti con la riga: ogni scheda nasce dalla riga, gira morbida sulla testa e cade. K: chiavi per lato, (gradi dove scende, angolo sulla riga, punti sulla testa, punti nell'aria)"""
    A = np.array([k[0] for k in K], float); T = np.array([[k[1], *sum(k[2], ()), *sum(k[3], ())] for k in K], float); nt = len(K[0][2])
    def via(s, a, h, sv=0., z=None):
        # dalla riga partono in diagonale, in avanti davanti e indietro dietro: dritte di lato facevano bande orizzontali
        q = [np.interp(a, A, T[:, i]) for i in range(T.shape[1])]; lar = min(21., .6 * abs(c.su(s * q[1], q[2])[0] - x0)); av = float(liscio(112, 62, a)) - .5 * float(liscio(112, 160, a)); P = [c.riga(x0 + s * .2, q[0], min(h, 0) * .4 - 1.2), c.riga(x0 + s * lar / 3, q[0] + .035 * av, h * .55 + gonfio * .42), c.riga(x0 + s * lar, q[0] + .13 * av, h * .85 + gonfio * .85)] + [c.su(s * q[1 + 2 * i], q[2 + 2 * i], h + gonfio * (1. if i == 0 else .8)) for i in range(nt)]; R = q[1 + 2 * nt:]
        for i in range(0, len(R), 3): f = (i // 3 + 1) / (len(R) // 3); x, D, zz = R[i:i + 3]; n = norm(V(x, D - 20, 0)); P.append(V(s * (x + n[0] * h) + sv * f, D + n[1] * h, z if f == 1 and z else zz))
        return P
    return via
def strati(c, v, forma=(1.05, 1.02, 1, 1.04, 1.06, 1.06, 1.05, 1.02, .98), davanti=88, sciolti=False):
    """gli strati di una chioma a schede. v(lato, gradi, altezza, sbando, quota) -> la strada. Dal basso in alto: larghe e scure, poi sempre più strette e rade"""
    quale = lambda *n: n[c.rs.randint(len(n))]; forma = np.array(forma); punte = c.rs.permutation(np.linspace(-45, 95, 18)).reshape(2, 9)      # in fondo la chioma si apre in ciuffi di lunghezze diverse
    def strato(quante, h, w, nomi, livello, sbando=5., zeta=(-20, 40), da=17., fino=176., aria=5., **k):
        """un giro di schede per lato, dalla fronte alla nuca: stesse strade, altezze e lunghezze un poco diverse"""
        for s in (-1, 1):
            for i in range(quante): a = da + (fino - da) * (i + .5 + c.j(.30)) / quante; hh = h + c.j(.15); g = min(8, int(a / 20.)); q = v(s, a, hh, c.j(sbando) + s * .32 * (a - 20. * g - 10.), v(s, a, 0)[-1][2] + c.u(*zeta) * .6 + punte[(s + 1) // 2][g]); q[0] = np.r_[q[0][:3] + V(c.j(2.), 0, 0), q[0][3:]]; c.scheda(q, forma[:len(q)] * w * c.u(.88, 1.12), quale(*nomi), livello(i) if callable(livello) else livello, ossa=(lambda k: lambda t, p: {n: c.lungo(p[2], True).get(n, 0) * (1 - k) + c.lungo(p[2]).get(n, 0) * k for n in ('head', 'capelli_ciuffo', 'capelli_nuca', 'spine_03')})(float(liscio(48, 128, a))) if sciolti else 'davanti' if a < davanti else 'lungo', piega=.03 * s, aria=aria + c.j(.15), **k)
    return quale, strato
def attacca(c, da, a, passo, f0=1.01, centro=0., verso=5., w=9, lungo=.13):
    """l'attaccatura non è un orlo: capelli corti che nascono dalla pelle, si diradano e si perdono nella massa"""
    for s in (-1, 1):
        for p in np.arange(da, a, passo): q = centro + s * (p + c.j(1.2)); f = f0(q) if callable(f0) else f0 + c.u(-.01, .03); c.scheda([c.su(q, f, .1), c.su(q + s * verso, f - lungo * .46, 1.1), c.su(q + s * (verso * 2.6 + c.j(3)), f - lungo, .6)], [w, w + 1, w - 1], 'corta', 0, 5, 'testa', agio=.2, v=(.0, .95))
def eclissario_f():
    c = Capo(LAV, 'eclissario_f', 9); c.spesso = (7.5, 8.); c.fondo = 5.; R = -13
    F0 = c.orlo(0) * .985; K = [(17, F0 * .96, ((21, 1.045), (43, 1.06)), ((70, 106, 1712), (78, 97, 1620), (77, 97, 1530), (62, 105, 1462))), (24, F0 * .80, ((25, .97), (47, 1.035)), ((72, 102, 1712), (80, 93, 1620), (78, 95, 1530), (62, 104, 1462))), (38, F0 * .50, ((31, .82), (53, .98)), ((75, 96, 1712), (82, 86, 1620), (80, 90, 1530), (66, 98, 1452))), (62, F0 * .20, ((47, .66), (70, .92)), ((82, 74, 1705), (91, 64, 1612), (90, 70, 1520), (80, 84, 1410))), (92, -.05, ((76, .55), (93, .90)), ((85, 38, 1700), (94, 14, 1606), (94, -30, 1510), (82, -76, 1380))),
        (122, -.17, ((114, .52), (125, .84)), ((76, -34, 1692), (82, -64, 1596), (80, -92, 1490), (68, -108, 1330))), (152, -.27, ((150, .54), (155, .80)), ((44, -77, 1690), (49, -97, 1590), (48, -110, 1480), (42, -122, 1300))), (180, -.34, ((180, .56), (180, .80)), ((0, -93, 1690), (0, -109, 1590), (0, -118, 1480), (0, -128, 1278)))]
    v = strade(c, R, K, 5.5); c.fili = [1512 / 2048, 8 / 2048, 1950 / 2048, 544 / 2048]; quale, strato = strati(c, v, sciolti=True)      # sciolti: dal davanti al dietro passano da un osso all'altro a poco a poco, se no al vento si aprivano in due e di profilo si vedeva il collo
    strato(12, -5., 40, ('fitta0',), lambda i: 2 if i % 2 else 1, 4., (30, 70), agio=-5., aria=1., arco=.02, v=(0., .11, 1.))
    strato(17, -1.2, 33, ('fitta1', 'fitta2'), lambda i: 2 if i % 3 == 1 else 1, 5., (-10, 50), agio=-1., aria=4.5, arco=.03, v=(0., .11, 1.))
    strato(20, 1.8, 27, ('fitta1', 'fitta2', 'fitta2', 'media1'), lambda i: 1 if i % 4 == 1 else 0, 7., (-15, 110), agio=2., aria=8.5, arco=.05, v=(0., .11, 1.))
    strato(22, 4.4, 19, ('media0', 'media1', 'media2'), lambda i: 1 if i % 4 == 0 else 0, 9., (-20, 170), agio=4.6, aria=12.5, v=(0., .11, 1.))
    strato(10, 6.6, 17, ('rada0', 'rada1'), 0, 14., (-10, 200), agio=7., aria=15., v=(0., .11, 1.))
    for q, da, fino in ((3, 14., 25.), (4, 26., 54.)): strato(q, 3.4, 12, ('media1', 'media2'), 0, 1., (0, 90), da=da, fino=fino, agio=3.4, aria=9., v=(0., .11, 1.))      # strette e staccate lungo la fronte e la tempia: le schede larghe con un angolo finivano sotto la pelle e l'attaccatura faceva un gradino
    strato(7, .4, 36, ('fitta1', 'fitta2'), lambda i: 2 if i % 2 else 1, 3., (0, 60), da=72., fino=140., agio=1., aria=6., arco=.04, v=(0., .11, 1.))
    for s in (-1, 1):      # e sotto, lisci accanto al collo: di profilo, fra le ciocche davanti e quelle dietro, si vedeva la pelle
        for i, a in enumerate(np.linspace(70, 150, 11)): k = i / 10; c.scheda([c.su(s * a, .55, -3.), c.su(s * a, .85, -2.), V(s * (74 - 26 * k ** 2), 34 - 84 * k, 1700), V(s * (70 - 24 * k ** 2), 30 - 90 * k, 1650), V(s * (68 - 24 * k ** 2), 24 - 92 * k, 1606 + c.u(-34, 22))], [24, 28, 28, 25, 11], ('fitta1', 'media1')[i % 2], 1 if i % 2 else 0, 9, lambda t, p: {n: (n == 'head') * .5 + .5 * q for n, q in {'head': 0, **c.lungo(p[2])}.items()}, agio=.5, v=(.05, .97), arco=.03, colonne=2)      # seguono il vento a metà: fermi del tutto, sotto la chioma restava un pettine
    for s, z in ((1, 1652), (-1, 1668)):      # davanti, un ciuffo morbido per lato che incornicia il viso
        k = lambda p, f, h=0.: c.su(s * p, f, h)
        for d, w, col, h in ((0, 22, 'media1', 0), (3, 17, 'media0', 1.8), (-3, 15, 'rada0', 3.2)): c.scheda([c.riga(R + s * 4, F0 * .97, -1), k(19 + d, 1.00, 4 + h), k(41 + d, 1.08, 9 + h), V(s * (71 + h), 112, 1744), V(s * (75 + h), 109, 1700), V(s * (66 + d), 108, z + d * 6)], [w * .45, w * .85, w, w, w * .9, w * .8], col, 1 if d == 0 else 0, 15, 'ciuffo', agio=2.)
    bordo(c, 2., 66., lambda p: .985, 14., 3.4, 3); attacca(c, 2., 64., 3.8, 1.0, R * .7, 9., 8, .12)
    for s in (-1, 1):      # e davanti all'orlo, capelli radi che nascono sulla pelle e corrono con le ciocche: le schede da sole finivano sulla fronte con un taglio netto e un dente
        for i, p in enumerate(np.arange(-1., 56., 1.7)):
            q, n = R * .7 + s * (p + c.j(1.)), c.u(.015, .055) * float(liscio(-2, 14, p) * liscio(70, 45, p) + .15); g = .026 * float(liscio(12, 28, p)); c.scheda([c.su(q, 1.02 + n + g, .2), c.su(q + s * 7, 1.005 + n * .8 + g, 3.), c.su(q + s * 15, .985 + n * .6 + g, 6.5), c.su(q + s * 24, .97 + n * .5 + g, 8.5)], [5., 7, 8, 8], ('rada1', 'rada0', 'rada1')[i % 3], 0, 5, 'testa', agio=.2, v=(.02, .85), colonne=2)
    for x in (-7, -3, 0, 3, 7): c.scheda([c.su(R * .7 + x, 1.03 - .003 * abs(x), .2), c.riga(R + x * .6, F0 * .95, 1.2), c.riga(R + x * .4, F0 * .88, .8)], [2., 6, 5], 'media1', 0, 4, 'testa', agio=.2, v=(.10, .75), colonne=2)      # dove la riga arriva alla fronte restava un triangolo di pelle
    # capelli corti lungo la riga: coprono i denti delle radici
    for s in (-1, 1):
        for a in np.arange(F0 * .93, -.12, -.055): a = a + c.j(.02); x = R - s * c.u(0, 2.5); av = float(np.clip((F0 * .88 - a) / .22, -.25, 1)); c.scheda([c.riga(x, a, .2), c.riga(x + s * 12, a + .065 * av + .02 * c.j(1.), 3.2), c.riga(x + s * 27, a + .155 * av + c.j(.03), 5.6)], [11, 12, 11], 'corta', 0, 4, 'testa', agio=.2, v=(.50, .95), arco=.03, colonne=2)
    for s in (-1, 1):      # con poche ciocche la riga era a scaglie: qui i capelli partono larghi e lisci, solo nei livelli da lontano
        for i, a in enumerate(np.linspace(F0 * .84, -.20, 9)): b = a < .1; c.scheda([c.riga(R - s * .5, a, 1.), c.riga(R + s * 12, a + .02, 7. - 1.6 * b), c.riga(R + s * 30, a + .03, 9.6 - 2. * b), c.riga(R + s * 50, a + .02, 7. - 1.5 * b), c.riga(R + s * 62, a, 1.)], [30, 34, 36, 36, 34], 'fitta2', 2, 7, 'testa', agio=.3, v=(.20, .62), arco=.02, colonne=2, specchio=i % 2 > 0); c.SC[-1]['lontano'] = True
    # la massa di mezzo copre il punto dove finisce la riga
    for i, (x, w, col, h) in enumerate(((-13, 40, 'fitta1', 0), (9, 34, 'fitta2', .8), (-30, 30, 'fitta2', 1.), (-3, 26, 'media1', 2.4), (22, 20, 'media2', 2.8), (-18, 20, 'media0', 3.2), (2, 16, 'rada0', 2.6), (-26, 16, 'rada1', 2.6))): c.scheda([c.riga(-13 + x * .30, .02 + .02 * (i % 3), -1.), c.riga(-12 + x * .55, -.14, 5.5 + h), c.riga(-9 + x * .8, -.42, 7.5 + h), c.su(180 - x * .6, .60, 8 + h), c.su(180 - x * .5, .80, 8 + h), V(x, -94 - h, 1690), V(x * 1.1, -112 - h, 1590), V(x * 1.1, -126 - h, 1480), V(x, -134 - h, 1262 + 14 * i)], [w * .55, w * .85, w, w, w, w, w, w, w], col, 2 if i == 0 else 1 if i < 3 else 0, 16, agio=1.5 + min(i, 4) * .8, aria=5. + 2.4 * min(i, 5), arco=.04, v=(.10, 1.))
    c.pezzi = {0: 'posa', 1: 'posa'}; return c
def verso_nodo(c, N, alza=.10, stretto=9.):
    """le strade dei capelli tirati indietro fino al nodo N: (gradi, quota, storta, dove nasce) -> punti"""
    L = norm(N - c.C); alto = np.linalg.norm(N - c.C)
    def via(p, h, st=0., da=1.):
        o = c.orlo(math.radians(p)); d0 = c.verso(math.radians(p), da * o)
        an = math.acos(np.clip(d0 @ L, -1, 1)); ax = norm(np.cross(d0, L) + 1e-6); P = []
        for t in (-.03, .05, .17, .36, .58, .78, .93):
            d = norm((math.sin((1 - t) * an) * d0 + math.sin(t * an) * L) / max(math.sin(an), .05) + V(0, 0, alza) * math.sin(math.pi * max(0, t)) * float(liscio(25, 80, abs(p)) * liscio(168, 130, abs(p))) + ax * st * math.sin(math.pi * max(0, t))); r = c.raggio(d) + c.pieno(d); f = float(liscio(.45, 1., t)); hh = min(h, 0) - 1. if t < 0 else h * min(1, .3 + t * 4) + max(0, alto - 4 - r) * f ** 2; P.append(np.r_[c.C + d * (r + hh), hh])
        e = P[-1][:3] - N; e = e - L * (e @ L); P.append(N + norm(e + 1e-6) * stretto + L * 3); return P
    return via
def tirati(c, N, alza=.10, stretto=9., orlo=lambda p: 0.):
    """tirati indietro, a schede: quattro strati attorno alla testa, larghi all'attaccatura e stretti nel nodo; sull'orlo i capelli corti"""
    via = verso_nodo(c, N, alza, stretto); forma = np.array([.55, .85, 1.05, 1., .86, .62, .42, .30]); quale = lambda n: n[c.rs.randint(len(n))]
    for quante, h, w, nomi, liv, arco, lato in ((22, -2.6, 33, ('fitta0',), lambda i: 2 if i % 2 else 1, .02, 2), (30, -.3, 26, ('fitta1', 'fitta2'), lambda i: 2 if i % 4 == 1 else 1 if i % 2 == 0 else 0, .03, 3), (30, .9, 20, ('fitta1', 'fitta2', 'media1'), lambda i: 1 if i % 3 == 1 else 0, .05, 3), (18, 1.7, 16, ('media0', 'media1', 'media2'), 0, .06, 3), (8, 2.6, 13, ('rada0', 'rada1'), 0, .05, 2)):
        for i in range(quante + 2): p = -180 + 360 * (i + .5 + c.j(.3)) / quante if i < quante else (-2.5, 3.)[i - quante] + c.j(1.); o = .908 + orlo(p) + c.j(.045) - .015 * float(liscio(100, 116, abs(p))) + .012 * math.sin(p * .33 + .6) + .010 * math.sin(p * .83); st = c.j(.04 + .02 * max(0, h)); c.scheda(via(p, h + c.j(.15), st, o), forma * w * c.u(.9, 1.12), quale(nomi), liv(i) if callable(liv) else liv, 11, 'testa', agio=h, arco=w / 640, piega=.015 * (1 if p > 0 else -1), v=RADICE, colonne=lato, liscia=3)
    bordo(c, 0., 100., lambda p: .965 + orlo(p), 5., 2.8, 3); nuca(c); lanugine(c, lambda p: .985 + orlo(p))
def cadente(c, A, ossa, giro, larga, punte, strati, piatto=.7, base=.45):
    """una coda di fili attorno alla curva A. giro: raggio in millimetri; larga: quanto si apre; punte: i ciuffi in cui finisce (di lato, in fuori, quanto è lungo); strati: (quante, raggio, larghezza, colonne, livello)"""
    A = np.array(A, float); FA = fila(A, np.linspace(0, 1, 60)); q = np.linspace(0, 1, 9)
    for quante, r, w, nomi, liv in strati:
        for i in range(quante):
            g = 2 * math.pi * (i + c.j(.3)) / quante; k = min(range(len(punte)), key=lambda k: abs(punte[k][0] - math.sin(g) * max(abs(x[0]) for x in punte) * (.55 + .45 * r)) + c.u(0, 5)); px, pf, lu = punte[k]; lu = lu * c.u(.90, 1.04); B = fila(FA[:max(16, int(60 * min(1, lu)))], q); T = norm(np.gradient(B, axis=0)); X = np.tile(V(1, 0, 0), (9, 1)); Y = -norm(np.cross(X, T)); s = liscio(.45, 1., q)[:, None]; gonfia = np.interp(q, [0, .10, .35, .7, 1], [base, .85, 1., .95, .7])[:, None] * r * giro
            anello = X * math.sin(g) + Y * math.cos(g); P = B + (X * math.sin(g) * larga + Y * math.cos(g) * piatto) * gonfia * (1 - .72 * s) + (X * px + Y * pf) * s ** 1.3 + X * c.j(3.) * s; NN = norm(anello + Y * .35)
            c.scheda(P, w * np.array([.6, .85, 1, 1.05, 1.05, 1, .95, .9, .8]) * c.u(.9, 1.1), nomi[c.rs.randint(len(nomi))], liv(i) if callable(liv) else liv, 13, ossa, agio=1., aria=2. + 3. * r, arco=.07, verso=lambda P, B=P, NN=NN: NN[np.argmin(np.linalg.norm(P[:, None] - B[None], axis=2), axis=1)], v=(.03, 1.), colonne=3 if r > .5 else 2)
def frangia(c, p0, f0, punte, h=6., passo=.35):
    """dal ciuffo di partenza, oblique, a due strati: punte di lunghezze diverse, fra una e l'altra si vede la fronte. punte: (gradi, frazione, larghezza)"""
    for j, (dp, dh, lar, nomi, liv) in enumerate(((0., 0., 1.35, ('media1', 'media0'), 2), (2.5, 1.5, 1.05, ('media2', 'media1'), 1), (-3., 2.6, .8, ('rada0', 'media0'), 0))):
        for i, (p, f, w, *_) in enumerate(punte):
            d = p + dp + c.j(1.5) - p0; f = f * (1 - .02 * j) + c.j(.03); r = p0 + d * passo * .5; w = w * lar; hh = h * .62 + dh; c.scheda([c.su(r, f0 - .10 - .04 * j, -.5), c.su(p0 + d * passo, .80, hh * .75), c.su(p0 + d * .62, .97, hh), c.su(p0 + d * .86, 1 + (f - 1) * .52, hh), c.su(p0 + d, f, hh * .75)], [w * .7, w, w, w * .9, w * .75], nomi[i % len(nomi)], liv if liv < 2 or i % 2 else 1, 9, 'ciuffo', agio=1.6 + .5 * j, v=RADICE)
def mossa(c, punte, alto=13., nasce=.22):
    """la frangia lunga e mossa: ogni ciocca nasce vicino al vertice, si gonfia sopra la fronte e cade di traverso, larga e piena fino in mezzo, poi si stringe in una punta sola (la stringe la forma, non l'immagine: se no la fine è un pettine). Poche e larghe, sette al massimo, una sopra l'altra: undici strette erano un pettine; le due strisce sopra ogni ciocca le si aprono di fianco e tornano nella stessa punta. punte: (gradi dove nasce, gradi dove finisce, frazione dove finisce, larghezza, quanto si gonfia)"""
    for i, (p0, p1, f, w, g) in enumerate(punte):
        s = 1 if p1 >= p0 else -1
        for j, (dp, q, lar, col, liv) in enumerate(((0., 1., 1.15, ('fitta1', 'fitta2')[i % 2], 2 if i % 2 else 1), (4. * s, .93, .66, ('fitta2', 'media1')[i % 2], 1 if i % 2 else 0), (-5. * s, .97, .26, 'media0', 0))):
            h, ff = alto * g * (1 + .12 * j) + 1.3 * j, 1 + (f - 1) * q; k = lambda t: p0 + (p1 - p0) * (.45 * t + .55 * t ** 1.7) + dp * math.sin(math.pi * min(1, t * .9)) + c.j(.8); L = w * lar
            c.scheda([c.su(k(0) * .8, nasce - .10 + .03 * (i % 3), -1.), c.su(k(.10), nasce + .10, h * .70), c.su(k(.26), .56, h), c.su(k(.45), .80, h * .90), c.su(k(.66), 1.0, h * .66), c.su(k(.85), 1 + (ff - 1) * .55, h * .46), c.su(k(1.), ff, h * .34 + 1.)], L * np.array([.55, .90, 1.08, 1.0, .74, .40, .04]), col, liv, 12, 'ciuffo', agio=1.2 + .7 * j, arco=.13, v=(0., .06, .60), colonne=3 if j < 2 else 2)
def ciocche_fuori(c, via, dove):
    """il contorno contro il cielo: ciuffi che corrono con gli altri verso il nodo e se ne staccano solo in punta, su dalla testa. dove: (gradi, da dove, quanta strada fanno, larghezza, quanto escono)"""
    for i, (p, da, a, w, su) in enumerate(dove):
        for j in (0, 1):
            A = np.array([q for q in via(p + 5 * j, 3. + j, c.j(.05), da) if len(q) == 4]); q = np.linspace(0, 1, len(A)); P = np.stack([np.interp(np.linspace(.0, a, 6), q, A[:, k]) for k in range(4)], 1); t = np.linspace(0, 1, 6); R = norm(P[:, :3] - c.C); s = (su * (.75 + .25 * j) * t ** 2.4)[:, None]; P = np.c_[P[:, :3] + R * s + V(0, 0, 1) * s * .3, P[:, 3:] + s]
            c.scheda(list(P), w * (1., .5)[j] * np.array([.6, .95, .9, .65, .34, .05]), ('media0', 'rada0')[j], 0, 9, 'testa', agio=.6, arco=.10, v=(0., .08, .80), colonne=2)
CODA = lambda s: (lambda t, p: (lambda k, w: {'head': 1 - k, 'capelli_nuca': k * (1 - w), 'spine_03': k * w})(float(liscio(.04, .35, t)), s * float(liscio(.45, 1., t)))); CODINO = lambda m: (lambda t, p: {'head': 1 - m * t, 'capelli_nuca': m * t})
def ciuffi_lati(c, L):
    """i ciuffi sciolti davanti alle orecchie, morbidi: (lato, larghezza, punti)"""
    def guancia(s, x, D, z, stacco):
        """quanto è larga la faccia lì: il ciuffo cade lungo la guancia, qualunque sia la testa"""
        h = c.pelle_.ray_cast(Vector((s * 300., D - 6, z)), Vector((-s, 0, 0)), 300.); return min(x, abs(h[0][0]) + stacco) if h[0] is not None else x
    for s, w, P in L:
        P = [q if len(q) == 2 else (guancia(s, *q, 3. + 1.5 * k), *q[1:]) for k, q in enumerate(P)]
        for k in range(1, len(P)):      # sotto la mandibola la faccia finisce: la ciocca non rientra verso il collo, continua a cadere
            if len(P[k]) == 3 and len(P[k - 1]) == 3: P[k] = (max(P[k][0], P[k - 1][0] - 6.), *P[k][1:])
        for j, (dx, lar, col) in enumerate(((0., 1.15, 'media1'), (2.2, .85, 'media0'), (-2.5, .8, 'rada0'))):
            k = lambda i, h: c.su(s * (P[i][0] + dx), P[i][1] - .03 * j, h + j); c.scheda([k(0, -1.), k(1, 3.), k(2, 5.)] + [V(s * (x + dx * .6 + 2.5 * math.sin(i * 1.5 + j)), D + j * .8, z + 7 * j) for i, (x, D, z) in enumerate(P[3:])], [w * lar * .6, w * lar, w * lar * 1.05] + [w * lar * (1. - .78 * q ** 1.3) for q in np.linspace(.12, 1., len(P) - 3)], col, 1 if j == 0 else 0, 13, 'ciuffo', agio=2., v=RADICE)
STRATI = lambda n=1.: ((int(9 * n), .35, 30, ('fitta0', 'fitta1'), lambda i: 2 if i % 2 else 1), (int(15 * n), .75, 25, ('fitta1', 'fitta2'), lambda i: 2 if i % 4 == 0 else 1 if i % 2 else 0), (int(17 * n), 1., 19, ('fitta2', 'media1', 'media2'), lambda i: 1 if i % 3 == 0 else 0), (int(12 * n), 1.12, 14, ('media0', 'media1'), 0), (int(6 * n), 1.25, 13, ('rada0', 'rada1'), 0))
def testa(corpo, rett, seme=5): c = Capo(LAV, corpo, seme); c.fondo = 4.; c.spesso = (8., 7.); c.righe1 = .62; c.fili = [x / 2048 for x in rett]; return c
def sciamana():
    c = testa('sciamana', (116, 100, 644, 484)); c.alza = lambda d: -4. * float(liscio(.50, .85, abs(d[0]))) + 4. * float(liscio(.55, .95, d[2])); N = V(0, -53, 1763); tirati(c, N, stretto=8, orlo=EMME)      # ai lati la massa è più bassa: se no la testa rientra di colpo sopra l'orecchio
    cadente(c, [(0, -56, 1763), (0, -80, 1762), (0, -101, 1735), (0, -110, 1664), (0, -114, 1570), (0, -118, 1470), (0, -124, 1385), (0, -126, 1330)], CODA(.75), 24., 1.55, ((-34, 2, .84), (-15, 7, 1.), (3, 3, .90), (19, 8, .97), (36, 1, .80)), STRATI(.72))
    mossa(c, [(-13, 7, 1.26, 25, 1.15), (-5, 34, 1.40, 27, 1.1), (4, 53, 1.62, 25, .95), (17, 67, 1.72, 18, .75), (-16, -24, 1.34, 25, 1.05), (-26, -51, 1.58, 25, .9), (-37, -66, 1.73, 17, .7)], 13.)
    ciocche_fuori(c, verso_nodo(c, N, .10, 8), [(-20, .55, .62, 15, 9), (16, .50, .58, 14, 11), (-48, .60, .66, 15, 7), (44, .62, .62, 15, 8), (-74, .66, .60, 14, 6), (72, .62, .66, 14, 7), (4, .30, .50, 13, 13), (-100, .7, .55, 13, 6), (98, .7, .6, 13, 5)])
    ciuffi_lati(c, [(1, 13, ((40, .84), (56, .99), (66, 1.14), (74, 88, 1738), (74, 84, 1694), (68, 86, 1650))), (-1, 13, ((40, .84), (56, .99), (66, 1.14), (74, 88, 1740), (73, 85, 1702), (68, 87, 1666)))]); return c
def sciamana_f():
    c = testa('sciamana_f', (104, 780, 624, 1160)); N = V(0, 16, 1858); tirati(c, N, alza=.0, stretto=16)
    O, R = V(0, 17, 1877), 32.      # la crocchia: strisce che girano attorno a una palla, su tre altezze, più tre punte che scappano
    for i in range(26):
        g, inc, r = i * 137.5, (6, 30, 58, 80)[i % 4] + c.j(8), (.80, .96, 1.04)[i % 3]; ax = norm(V(math.sin(math.radians(g)) * math.sin(math.radians(inc)), math.cos(math.radians(g)) * math.sin(math.radians(inc)), math.cos(math.radians(inc)))); e = norm(np.cross(ax, V(.3, .5, .81))); b = np.cross(ax, e); k = (-.40, .05, .45, -.15, .25)[i % 5] * R * r; q = math.sqrt((R * r) ** 2 - k * k); a = np.linspace(0, 4.6 if i > 5 else 6.1, 11) + g; w = (34, 26, 20)[i % 3]
        c.scheda([O + (ax * k + (e * math.cos(t) + b * math.sin(t)) * q) * V(1, 1, .9) for t in a], w * np.array([.6, .9, 1, 1, 1, 1, 1, 1, .95, .85, .7]), ('fitta0', 'fitta1', 'fitta2')[i % 3], 2 if i < 6 else 1 if i % 3 else 0, 13, 'testa', verso=lambda P: norm(P - O), agio=0, liscia=0, arco=.10, v=(.04, .92))
    for x, D, z in ((-22, -26, 1905), (16, -34, 1900), (5, -10, 1922)): d = norm(V(x, D, z) - O); c.scheda([O + d * 20, O + d * 34 + V(0, 0, 3), V(x, D, z) - V(0, 0, 4)], [12, 13, 11], 'media0', 0, 5, 'testa', verso=norm(V(0, -.4, 1)), v=(.4, 1.))
    # la chioma dietro, sciolta dalla crocchia fino a metà schiena: quattro strati, sei punte
    punte = ((-48, 1372), (-29, 1262), (-9, 1318), (10, 1226), (30, 1296), (49, 1385))
    for j, (quante, D0, w, nomi, liv) in enumerate(((12, 0., 33, ('fitta0', 'fitta1'), lambda i: 2 if i % 2 else 1), (15, 4., 27, ('fitta1', 'fitta2'), lambda i: 2 if i % 3 == 0 else 1 if i % 3 == 1 else 0), (15, 8., 21, ('fitta2', 'media1', 'media2'), lambda i: 1 if i % 3 == 0 else 0), (11, 11., 15, ('media0', 'media1'), 0), (5, 14., 14, ('rada0', 'rada1'), 0))):
        for i in range(quante):
            k = -1 + 2 * (i + .5) / quante + c.j(.05); D = D0 - 7 * k * k; px, z = min(punte, key=lambda u: abs(u[0] - 48 * k) + c.u(0, 6)); z = z + c.u(-12, 26); apre = 50; xx = lambda t: 48 * k * (1 - t) + (px + 4 * k) * t; onda = c.j(4.)
            c.scheda([V(k * 14, 6, 1874), V(k * 24, -26 - D, 1863), V(k * 40, -62 - D, 1800), V(k * 46, -79 - D, 1725), V(48 * k + onda, -90 - D, 1640), V(xx(.45) - onda, -113 - D, 1500), V(xx(1.), -121 - D, z)], w * np.array([.5, .75, .95, 1, 1, .85, .62]) * c.u(.92, 1.1), nomi[c.rs.randint(len(nomi))], liv(i) if callable(liv) else liv, 16, 'lungo', agio=1.5 + j, aria=3. + 2.5 * j, arco=.05, v=(.05, 1.), colonne=2 if j == 0 else 3)
    mossa(c, [(-9, -2, 1.22, 18, .9), (-6, 14, 1.34, 23, 1.), (-2, 33, 1.52, 25, 1.), (6, 49, 1.80, 23, .85), (16, 62, 2.00, 16, .65), (-13, -19, 1.36, 22, 1.05), (-18, -40, 1.62, 24, .9), (-28, -58, 1.94, 16, .7)], 8.)
    ciuffi_lati(c, [(s, w, ((44, .84), (58, .99), (68, 1.14), (74, 86, 1738), (75, 80, 1688), (70, 82, 1636), (64, 86, z))) for s, w, z in ((1, 13, 1586), (-1, 12, 1604))]); return c
def ninja():
    c = testa('ninja', (124, 8, 564, 496)); N = V(0, -39, 1834); tirati(c, N, alza=.12, stretto=8, orlo=EMME)
    ventaglio = [(0, .10, 150, 70), (-50, .42, 138, 78), (48, .44, 158, 66), (-100, .50, 120, 60), (104, .50, 132, 74), (165, .42, 112, 40), (-150, .46, 128, 58), (-22, .30, 166, 92), (22, .34, 118, 88), (0, .30, 140, 104), (-68, .30, 152, 96), (72, .28, 146, 98), (180, .20, 128, 66), (-130, .30, 142, 80), (134, .28, 148, 84), (-30, .36, 150, 74), (30, .40, 134, 82), (150, .34, 138, 72), (-85, .40, 146, 70)]; basso = lambda p: V(p[0], p[1], 1866 + 12 * math.tanh((p[2] - 1866) / 12) if p[2] > 1866 else p[2])      # oltre 1,887 m il file del corpo non sa scrivere
    for j in range(2):
        for i, (g, a, L, cu) in enumerate(ventaglio):      # il codino: strisce a ventaglio, che ricadono staccate dalla nuca
            ax = norm(V(0, -.93, .66)); e1 = V(1, 0, 0); e2 = np.cross(ax, e1); r = math.radians(g + 9 * j); la = e1 * math.sin(r) + e2 * math.cos(r) * -1; di = norm(ax + la * a * (1 - .25 * j)); p0 = N + ax * 12 + la * 4; L = L * (1.02 - .12 * j); w = (24, 17)[j]
            c.scheda([basso(p0 + di * L * t + V(0, -.10, -1) * cu * t ** 2.1 + e1 * 5 * math.sin(i * 2.1) * t * t) for t in np.linspace(0, 1, 6)], w * np.array([.6, .95, 1, 1., .95, .8]), (('fitta1', 'fitta2', 'media1'), ('media0', 'media2', 'rada0'))[j][i % 3], (2 if i % 3 == 0 else 1) if not j else 0, 10, CODINO(.45), verso=norm(la * .8 + V(0, -.60, .30)), agio=2, v=(.02, 1.))
    mossa(c, [(14, -7, 1.28, 25, 1.15), (7, -34, 1.42, 27, 1.1), (-3, -53, 1.60, 25, .95), (-16, -66, 1.68, 17, .75), (17, 25, 1.36, 25, 1.05), (28, 51, 1.56, 24, .9), (37, 65, 1.66, 16, .7)], 12.)
    ciocche_fuori(c, verso_nodo(c, N, .12, 8), [(-20, .55, .55, 14, 8), (16, .50, .52, 14, 10), (-50, .62, .6, 14, 7), (46, .62, .6, 14, 7), (-78, .68, .6, 13, 6), (76, .66, .6, 13, 6)])
    ciuffi_lati(c, [(1, 12, ((42, .84), (57, .99), (67, 1.14), (74, 86, 1738), (75, 82, 1700), (70, 84, 1664))), (-1, 12, ((42, .84), (57, .99), (67, 1.14), (74, 86, 1740), (75, 82, 1708), (71, 84, 1678)))]); return c
def ninja_f():
    c = testa('ninja_f', (120, 8, 556, 496)); N = V(0, -10, 1848); tirati(c, N, alza=.04, stretto=9)
    # la coda alta che ricade fino alle spalle e si apre in cinque punte
    cadente(c, [(0, -11, 1848), (0, -44, 1862), (0, -80, 1860), (0, -108, 1828), (0, -122, 1772), (0, -122, 1690), (0, -122, 1610), (0, -124, 1556)], CODINO(.75), 27., 1.15, ((-36, 3, .82), (-17, 10, .98), (2, 4, .88), (20, 11, 1.), (38, 2, .78)), STRATI(1.05), .85)
    mossa(c, [(10, -8, 1.24, 22, 1.05), (6, -28, 1.40, 25, 1.05), (-2, -46, 1.56, 23, .9), (-14, -61, 1.71, 16, .65), (17, 24, 1.30, 22, 1.), (24, 43, 1.50, 23, .9), (33, 59, 1.68, 16, .7)], 9.)
    ciuffi_lati(c, [(1, 13, ((46, .84), (60, .99), (70, 1.14), (77, 84, 1738), (78, 78, 1690), (74, 80, 1636))), (-1, 13, ((46, .84), (60, .99), (70, 1.14), (77, 84, 1740), (78, 78, 1696), (74, 80, 1650)))]); return c
def guerriera():
    c = testa('guerriera', (320, 8, 620, 316)); N = V(0, -34, 1845); tirati(c, N, alza=.05, stretto=9)
    # la coda alta, legata col nastro rosso di prima, che scende fino alle scapole
    cadente(c, [(0, -34, 1845), (0, -64, 1862), (0, -98, 1856), (0, -124, 1818), (0, -136, 1756), (0, -138, 1676), (0, -138, 1592), (0, -142, 1512)], CODA(.75), 25., 1.15, ((-34, 3, .84), (-16, 9, .97), (2, 4, .90), (19, 10, 1.), (36, 2, .80)), STRATI(.95), .85)
    # la frangia si apre da una riga di lato: ciocche che si assottigliano, piene, non nastri piatti
    mossa(c, [(-17, 1, 1.24, 24, 1.05), (-11, 27, 1.40, 26, 1.05), (-3, 46, 1.64, 24, .9), (9, 61, 1.92, 16, .65), (-19, -26, 1.30, 22, 1.), (-27, -48, 1.58, 21, .85), (-35, -61, 1.88, 15, .65)], 10.)
    ciuffi_lati(c, [(1, 11, ((44, .84), (58, .99), (68, 1.14), (76, 86, 1738), (78, 82, 1690), (73, 86, 1640), (66, 92, 1604))), (-1, 11, ((44, .84), (58, .99), (68, 1.14), (76, 86, 1740), (78, 82, 1700), (74, 86, 1656), (69, 91, 1630)))]); return c
POSTI = dict(eclissario=(1580, 8, 2018, 544), sciamana=(116, 100, 644, 484), ninja=(124, 8, 564, 496))
def corto(corpo):
    """Il taglio corto degli uomini: ai lati e sulla nuca file di peli corti che si accorciano e si diradano verso il collo, sopra tre strati di strisce mosse, dal vortice in avanti e di lato"""
    c = testa(corpo, POSTI[corpo], 11); c.fondo = 1.8; c.spesso = (9., 2.2); c.fino = .74; lato = -1 if corpo == 'sciamana' else 1; g = lambda p: abs((p + 180) % 360 - 180); quale = lambda *n: n[c.rs.randint(len(n))]
    c.alza = lambda d: -1.5 * float(liscio(.70, .95, abs(d[0])))
    for r, (f0, lu, h, w, passo) in enumerate(((.36, .30, 3.2, 20, 12), (.50, .27, 2.4, 19, 11), (.63, .24, 1.7, 17, 10), (.74, .20, 1.1, 16, 8), (.84, .16, .7, 14, 7), (.93, .10, .4, 11, 6))):
        for p in np.arange(40, 320, passo) + r * 4.:
            q = (p + 180) % 360 - 180; ind = 1 if q > 0 else -1; k = float(liscio(170, 120, abs(q))); o = 1.47 / c.orlo(math.radians(q)) if 64 < abs(q) < 116 else 9.; a = f0 + c.j(.02); b = min(a + lu + c.j(.03), 1.01 + c.j(.03), o)
            if b - a < .05: continue
            c.scheda([c.su(q, a, h * .5 - .4), c.su(q + ind * 2.5 * k, (a + b) / 2, h), c.su(q + ind * 6. * k + c.j(2), b, h * .30 + .2)], [w, w, w * .9], 'corta' if r > 2 else quale('media0', 'media2', 'media1'), 2 if r < 3 and int(p) % 2 else 1, 4, 'testa', agio=.25, v=(.10, .98) if r > 2 else (.0, 1.), colonne=2)
    # davanti, sotto la frangia: le stesse direzioni del ciuffo
    for f0, f1, w, h in ((.30, .86, 24, 2.), (.54, 1.0, 21, 2.4)):
        for p in np.arange(-72, 73, 10) + c.j(3): q = p * lato; sv = (16 if p < 22 else -13) * -lato; corre = abs(q + sv) < 66; c.scheda([c.su(q - sv * .4, f0, -.6), c.su(q, f0 + (f1 - f0) * .35, h), c.su(q + sv * .5, f0 + (f1 - f0) * .7, h + .8), c.su(q + sv, f1 - .03 * abs(p) / 60 + c.j(.03), h * .5)] if corre else [c.su(q - sv * .4, f0, -.6), c.su(q - sv * .1, f0 + .18, h), c.su(q + sv * .1, .80, h * .4)], [w * .8, w, w, w * .8] if corre else [w * .8, w, w * .8], quale('fitta1', 'fitta2'), 1, 6, 'testa', agio=.4, v=RADICE)
    # sopra: tre strati, ognuno più corto e più alto di quello sotto. Verso la fronte vanno in avanti e di lato, dietro scendono sulla nuca
    for j, (quante, da, a, w, h, punta, nomi) in enumerate(((22, .26, .76, 26, 2.6, 2.6, ('fitta1', 'fitta2')), (20, .14, .62, 23, 4.4, 5.0, ('fitta2', 'media1', 'media2')), (15, .03, .44, 20, 6.0, 7.5, ('media0', 'media1', 'media2')))):
        for i in range(quante):
            p = -180 + 360 * (i + .5) / quante + c.j(6); av = max(0., math.cos(math.radians(p))); f1 = a * (1 + .16 * av - .12 * float(liscio(60, 85, g(p)) * liscio(140, 110, g(p)))) + c.j(.06); sv = (lato * 20 * av + c.j(12)) * (1 if g(p) < 100 else .7)
            c.scheda([c.su(p - sv * .3, da, -.8), c.su(p, da + (f1 - da) * .30, h), c.su(p + sv * .5, da + (f1 - da) * .65, h + 1.), c.su(p + sv * 1.1, f1, punta + c.j(1.2))], [w * .8, w, w, w * .85], quale(*nomi), 2 if i % 3 and j < 2 else 1, 7, 'testa', arco=.10, agio=.6, v=RADICE)
    for i in range(4): p = 25. + 47 * i; c.scheda([c.su(p, .20, 3.), c.su(p, .10, 5.4), c.su(p + 8, .001, 6.4 + .4 * i), c.su(p + 180, .10, 5.4), c.su(p + 188, .22, 3.4)], [14, 17, 18, 17, 15], 'media1', 1, 7, 'testa', agio=.6, v=(.12, .9))      # il vortice: qualche ciocca che lo attraversa, se no in cima resta un buco
    frangia(c, 20 * lato, .56, [(p * lato, f, w) for p, f, w in ((-54, 1.08, 14), (-43, 1.19, 16), (-31, 1.25, 17), (-19, 1.21, 16), (-7, 1.15, 14), (6, 1.10, 12), (36, 1.09, 13), (48, 1.14, 14))], 7.)
    for s in (-1, 1):
        for p, f0, f1, w in ((66, .84, 1.05, 13), (73, .84, 1.09, 13), (80, .80, 1.02, 12)): c.scheda([c.su(s * (p - 3), f0, .6), c.su(s * (p + 2), (f0 + f1) / 2, 1.2), c.su(s * (p + 1), f1, .3)], [w, w, w * .8], 'corta', 1, 5, 'testa', agio=.3, v=(.15, .98))
    return c
if __name__ == '__main__':
    CORPO, LAV = sys.argv[1:3]
    if sys.argv[3:] == ['corto']: scrivi(corto(CORPO), LAV, CORPO, 'corto')      # poi: chiome.mjs taglio <corpo> <cartella> 1
    else: c = globals()[CORPO](); ciglia(c, CORPO.endswith('_f')); scrivi(c, LAV, CORPO)
