"""Le sei chiome. Uso (dopo chiome.mjs estrai): python chiome.py <corpo> <cartella>      poi chiome.mjs cuci, poi mani.mjs
Regola: poche ciocche larghe, una direzione chiara, lunghezze diverse, sempre una punta. Davanti niente fessure a cima piatta e niente orli dritti; di spalle si devono contare le masse."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ciocche import *
def fili(c, da, a, n, lungo=(.10, .22), w=(3., 5.5), fuori=.05):
    """i capelli corti dell'attaccatura: fili sottili, sfalsati, che nascono dalla pelle e si perdono nella massa"""
    for i in range(n):
        p = da + (a - da) * (i + .5) / n + c.j(1.5); l = c.u(*lungo); f = 1 + c.u(-.01, fuori); g = p + (1 if p > 0 else -1) * l * c.u(20, 90); c.ciocca([c.su(p, f, .1), c.su(p + (g - p) * .5, f - l * .5, .8), c.su(g, f - l, .2)], c.u(*w), 1, ossa='testa', agio=.3, righe=4, livello=0, radice=.15, piatto=.10, v=(.10, .26))
class Verso:
    """Come corrono i capelli tirati indietro: per ogni punto dell'attaccatura (gradi dalla fronte) la strada sulla testa e dove cadono. In mezzo si interpola, così due ciocche vicine non si incrociano per caso."""
    def __init__(s, c, chiavi): s.c, s.a = c, np.array([k[0] for k in chiavi], float); s.K = np.array([[*sum(k[1], ()), *sum(k[2], ())] for k in chiavi], float); s.n = len(chiavi[0][1])
    def __call__(s, p, h=1., da=1., svia=0., giu=None, z=None):
        l, a = (1 if p >= 0 else -1), abs(p); k = [np.interp(a, s.a, s.K[:, i]) for i in range(s.K.shape[1])]; T = k[:2 * s.n]; C = k[2 * s.n:]; o = float(liscio(58, 80, a) * liscio(132, 108, a)); da = da * (1 - o) + min(da, 1.50 / s.c.orlo(math.radians(a))) * o; via = [s.c.su(l * T[0], T[1] * da * 1.035, -3.), s.c.su(l * T[0], T[1] * da * .965, .3)] + [s.c.su(l * T[2 * i], T[2 * i + 1], h * min(1, .35 + .3 * i)) for i in range(1, s.n)]
        for i in range(0, len(C), 3): q = (i // 3 + 1) / (len(C) // 3); via.append(V(l * C[i] + svia * q, C[i + 1] - h, C[i + 2] if giu is None or q < 1 else giu))
        return via
def basette(c, lunghe=1.):
    for s in (-1, 1):
        for p, f0, f1, w in ((66, .90, 1.05, 9), (73, .90, 1.10 * lunghe, 10), (80, .86, 1.04, 9)): c.ciocca([c.su(s * (p - 3), f0, 1.), c.su(s * (p + 2), (f0 + f1) / 2, 1.6), c.su(s * (p + 1), f1 + c.j(.02), .6)], [w * .7, w, w * .5], 1, ossa='testa', piatto=.16, v=(.06, .28), righe=5, agio=.4, livello=1, radice=.5, gancio=.1 * s)
def nuca(c):
    """i capelli corti dietro le orecchie e sul collo: sottili, di lunghezze diverse, rompono l'orlo della massa"""
    for da, a in ((104, 178), (-178, -104)): fili(c, da, a, 22, (.08, .20), (3.5, 7.), .085)
def eclissario():
    c = Capo(LAV, 'eclissario', 7); c.spesso = (9., 9.); c.fondo = 5.; c.nodo = (norm(V(0, -.94, .42)), 9., .80)
    F = Verso(c, [(0, ((0, 1.), (0, .78), (1, .45), (6, .12), (177, .25), (179, .60)), ((0, -92, 1690), (0, -118, 1570), (0, -130, 1300))), (30, ((30, 1.), (29, .80), (29, .50), (44, .22), (150, .28), (165, .62)), ((15, -90, 1690), (18, -116, 1570), (17, -128, 1310))), (55, ((55, 1.), (56, .82), (62, .58), (86, .38), (136, .42), (160, .66)), ((27, -86, 1690), (34, -112, 1570), (30, -124, 1330))),
        (75, ((75, 1.), (80, .86), (92, .68), (112, .56), (138, .54), (160, .70)), ((36, -80, 1690), (47, -106, 1570), (42, -118, 1360))), (95, ((95, 1.), (102, .88), (114, .74), (128, .66), (145, .64), (160, .74)), ((44, -74, 1690), (60, -98, 1570), (54, -112, 1390))), (120, ((120, 1.), (126, .90), (134, .82), (144, .76), (153, .75), (162, .80)), ((46, -66, 1690), (66, -90, 1570), (58, -106, 1410))),
        (150, ((150, 1.), (153, .94), (156, .88), (160, .84), (165, .82), (170, .86)), ((30, -66, 1690), (40, -92, 1570), (38, -108, 1450))), (180, ((180, 1.), (180, .95), (180, .92), (180, .90), (180, .88), (180, .90)), ((0, -68, 1690), (0, -94, 1570), (0, -110, 1420)))])
    # lo strato di sotto: tutta la testa, basso e regolare, con le punte già sfalsate
    for i, p in enumerate(np.linspace(-172, 172, 27)): c.ciocca(F(p, -4., .92, c.j(6), 1480 + c.j(30) - 50 * max(0, 1 - abs(p) / 90)), [22, 27, 32, 33, 31, 24, 26, 32, 34, 24], 2, div=.80, piatto=.12, v=(.03, .16), colonne=5, righe=14, livello=2 if i % 2 == 0 else 1, radice=1., piano=.3, agio=-6., aria=2.)
    # sopra: undici masse larghe e diverse, continue dalla fronte alla schiena: sono quelle che si contano da dietro
    DUE = lambda a, b, k=0.: [(-1, k, a), (k, 1, b)]; TRE = lambda a, b, d: [(-1, -.5, a), (-.5, .5, b), (.5, 1, d)]; onda = lambda p: .985 + (.008 * math.sin(p * .33 + .6) + .007 * math.sin(p * .83)) * float(liscio(75, 45, abs(p)))
    c.tenda(lambda p: F(p, .8, onda(p)), [(-20, 13, TRE(.90, 1., .95), .72, 1.25, 1), (13, 43, DUE(.92, .84, .25), .72, .9, 3), (43, 74, TRE(.97, .90, .82), .70, 1.15, 0), (74, 102, DUE(.90, .82), .74, .8, 4), (102, 140, DUE(.93, .84), .74, .9, 2), (140, 180, DUE(.88, .95), .76, .8, 5),
        (-50, -20, DUE(.88, .97, -.25), .70, 1., 4), (-76, -50, DUE(.84, .93), .72, 1.1, 2), (-106, -76, TRE(.80, .92, .86), .72, .9, 5), (-142, -106, DUE(.84, .90), .74, .9, 1), (-180, -142, DUE(.92, .86), .76, .8, 3)], bomba=6.5, nasce=(0., .22), v=(.05, .30), agio=.9)
    for p, w, f, e in ((-3, 13, .34, -12), (9, 11, .42, 16), (19, 13, .30, 30), (-15, 12, .40, -28), (-27, 11, .36, -44), (31, 11, .38, 50)): c.ciocca([c.su(p, .985 + c.j(.02), -1), c.su(p * .98, .84, 1.), c.su(p + (e - p) * .4, .62, 1.6), c.su(p + (e - p) * .8, f, 1.2), c.su(e, f * .5, -.6)], [w * .35, w * .9, w, w * .8, w * .3], 1, ossa='testa', piatto=.13, v=(.08, .26), righe=8, div=.55, agio=1., livello=1, radice=.4, trama=.3)      # fili più alti che rompono la placca liscia sulla fronte
    # davanti: due ciuffi morbidi, uno per tempia, con un filo che li accompagna: nascono dentro la massa e scendono vicini al viso
    for s, z in ((1, 1674), (-1, 1694)):
        k = lambda p, f, h=0.: c.su(s * p, f, h)
        c.ciocca([k(6, .66, 1), k(15, .84, 5), k(30, .98, 6), k(48, 1.10, 7), V(s * 68, 106, 1728), V(s * 64, 104, z)], [8, 14, 17, 17, 13, 8], 2, ossa='ciuffo', div=.60, gancio=.18 * s, v=(.08, .30), piatto=.22, agio=2.5, radice=.04)
        c.ciocca([k(16, .70, 1), k(28, .84, 4), k(46, .98, 5), k(62, 1.10, 6), V(s * 74, 86, 1724), V(s * 71, 86, z + 24)], [6, 10, 12, 12, 9, 5], 1, ossa='ciuffo', gancio=.2 * s, v=(.10, .32), piatto=.22, agio=2.5, radice=.04)
    c.ciocca([c.su(2, .70, 1), c.su(-7, .88, 5), c.su(-15, 1.02, 7), c.su(-18, 1.17, 6)], [5, 9, 8, 4], 1, ossa='ciuffo', gancio=-.25, v=(.10, .30), piatto=.24, agio=2.5, radice=.04)
    c.pezzi = {1: 'via', 0: 'posa'}; basette(c)
    for s in (-1, 1): c.ciocca([c.su(s * 68, .82, .5), c.su(s * 84, .86, 2.4), c.su(s * 101, .93, 2.4), c.su(s * 119, .985, .8)], [8, 19, 20, 7], 1, ossa='testa', piatto=.16, v=(.06, .28), righe=8, agio=1., livello=1, radice=.3)      # sopra l'orecchio la pelle restava scoperta
    return c
def strade(c, x0, K, gonfio=7.):
    """Capelli sciolti con la riga: ogni scheda nasce dalla riga, gira morbida sulla testa e cade. K: chiavi per lato, (gradi dove scende, angolo sulla riga, punti sulla testa, punti nell'aria)"""
    A = np.array([k[0] for k in K], float); T = np.array([[k[1], *sum(k[2], ()), *sum(k[3], ())] for k in K], float); nt = len(K[0][2])
    def via(s, a, h, sv=0., z=None):
        # dalla riga partono in diagonale, in avanti davanti e indietro dietro: dritte di lato facevano bande orizzontali
        q = [np.interp(a, A, T[:, i]) for i in range(T.shape[1])]; av = float(liscio(112, 62, a)) - .5 * float(liscio(112, 160, a)); P = [c.riga(x0 + s * .2, q[0], min(h, 0) * .4 - 1.2), c.riga(x0 + s * 7, q[0] + .035 * av, h * .55 + gonfio * .42), c.riga(x0 + s * 21, q[0] + .13 * av, h * .85 + gonfio * .85)] + [c.su(s * q[1 + 2 * i], q[2 + 2 * i], h + gonfio * (1. if i == 0 else .8)) for i in range(nt)]; R = q[1 + 2 * nt:]
        for i in range(0, len(R), 3): f = (i // 3 + 1) / (len(R) // 3); x, D, zz = R[i:i + 3]; n = norm(V(x, D - 20, 0)); P.append(V(s * (x + n[0] * h) + sv * f, D + n[1] * h, z if f == 1 and z else zz))
        return P
    return via
def eclissario_f():
    c = Capo(LAV, 'eclissario_f', 9); c.spesso = (10., 10.); c.fondo = 5.5; R = -13
    F0 = c.orlo(0) * .985; K = [(17, F0 * .96, ((21, 1.045), (43, 1.06)), ((75, 107, 1712), (82, 97, 1620), (77, 97, 1530), (62, 105, 1462))), (24, F0 * .80, ((25, .97), (47, 1.035)), ((77, 103, 1712), (84, 93, 1620), (78, 95, 1530), (62, 104, 1462))), (38, F0 * .50, ((31, .82), (53, .98)), ((80, 97, 1712), (86, 86, 1620), (80, 90, 1530), (66, 98, 1452))), (62, F0 * .20, ((47, .66), (70, .92)), ((89, 74, 1705), (95, 64, 1612), (90, 70, 1520), (80, 84, 1410))), (92, -.08, ((76, .55), (93, .90)), ((93, 38, 1700), (99, 14, 1606), (94, -30, 1510), (82, -76, 1380))),
        (122, -.30, ((114, .52), (125, .84)), ((76, -34, 1692), (82, -64, 1596), (80, -92, 1490), (68, -108, 1330))), (152, -.48, ((150, .54), (155, .80)), ((44, -77, 1690), (49, -97, 1590), (48, -110, 1480), (42, -122, 1300))), (180, -.66, ((180, .56), (180, .80)), ((0, -93, 1690), (0, -109, 1590), (0, -118, 1480), (0, -128, 1278)))]
    v = strade(c, R, K); c.fili = [1512 / 2048, 8 / 2048, 1950 / 2048, 544 / 2048]; quale = lambda *n: n[c.rs.randint(len(n))]; forma = lambda w: np.array([1.05, 1.02, 1, 1.04, 1.06, 1.06, 1.05, 1.02, .98]) * w
    def strato(quante, h, w, colonne, livello, sbando=5., zeta=(-20, 40), da=17., fino=176., aria=5., **k):
        """un giro di schede per lato, dalla fronte alla nuca: stesse strade, altezze e lunghezze un poco diverse"""
        for s in (-1, 1):
            for i in range(quante): a = da + (fino - da) * (i + .5 + c.j(.30)) / quante; hh = h + c.j(.15); q = v(s, a, hh, c.j(sbando), v(s, a, 0)[-1][2] + c.u(*zeta)); q[0] = np.r_[q[0][:3] + V(c.j(2.), 0, 0), q[0][3:]]; c.scheda(q, forma(w * c.u(.88, 1.12)), quale(*colonne), livello(i) if callable(livello) else livello, ossa='davanti' if a < 88 else 'lungo', piega=.06 * s, aria=aria + c.j(.15), **k)
    # dal basso in alto: larghe e scure, poi sempre più strette e rade
    strato(12, -5., 40, ('fitta0',), lambda i: 2 if i % 2 else 1, 4., (30, 70), agio=-5., aria=1., arco=.02)
    strato(17, -1.2, 33, ('fitta1', 'fitta2'), lambda i: 2 if i % 3 == 1 else 1, 5., (-10, 50), agio=-1., aria=4.5, arco=.03)
    strato(20, 1.8, 27, ('fitta1', 'fitta2', 'fitta2', 'media1'), lambda i: 1 if i % 4 == 1 else 0, 7., (-15, 110), agio=2., aria=8.5, arco=.05)
    strato(22, 4.4, 19, ('media0', 'media1', 'media2'), lambda i: 1 if i % 4 == 0 else 0, 9., (-20, 170), agio=4.6, aria=12.5)
    strato(10, 6.6, 17, ('rada0', 'rada1'), 0, 14., (-10, 200), agio=7., aria=15.)
    # qualche filo attraversa la riga: non è un taglio netto
    for i in range(4): s = quale(-1, 1); a = -.30 + i * .32 + c.j(.08); x = R - s * c.u(3, 8); c.scheda([c.riga(x, a, -1.), c.riga(R + s * 6, a + .02, 3.6), c.riga(R + s * 22, a + .05 + c.j(.04), 5.6), c.riga(R + s * 40, a + .03, 5.)], [9, 13, 14, 12], quale('rada0', 'rada1'), 0, 6, 'testa', v=(.10, .62))
    for s, z in ((1, 1652), (-1, 1668)):      # davanti, un ciuffo morbido per lato che incornicia il viso
        k = lambda p, f, h=0.: c.su(s * p, f, h)
        for d, w, col, h in ((0, 22, 'media1', 0), (3, 17, 'media0', 1.8), (-3, 15, 'rada0', 3.2)): c.scheda([c.riga(R + s * 4, F0 * .97, -1), k(19 + d, 1.00, 4 + h), k(41 + d, 1.08, 9 + h), V(s * (71 + h), 112, 1744), V(s * (75 + h), 109, 1700), V(s * (66 + d), 108, z + d * 6)], [w * .45, w * .85, w, w, w * .9, w * .8], col, 1 if d == 0 else 0, 15, 'ciuffo', agio=2.)
    # l'attaccatura non è un orlo: capelli corti che nascono dalla fronte, si diradano e si perdono nella massa
    for s in (-1, 1):
        for p in np.arange(9., 66, 4.6): q = R / 2 + s * (p + c.j(1.2)); f = 1.01 + c.u(-.01, .03); c.scheda([c.su(q, f, .15), c.su(q + s * 5, f - .06, 1.8), c.su(q + s * (13 + c.j(3)), f - .13, 3.2)], [9, 10, 8], 'corta', 0, 5, 'testa', agio=.2, v=(.0, .95))
    # la massa di mezzo copre il punto dove finisce la riga
    for i, (x, w, col, h) in enumerate(((-13, 40, 'fitta1', 0), (9, 34, 'fitta2', .8), (-24, 30, 'fitta2', 1.), (-3, 26, 'media1', 2.4), (16, 20, 'media2', 2.8), (-16, 20, 'media0', 3.2))): c.scheda([c.riga(-13 + x * .1, -.14 - .03 * i, -1.), c.riga(-9 + x * .4, -.46, 5 + h), c.su(180 - x * .6, .60, 8 + h), c.su(180 - x * .5, .80, 8 + h), V(x, -94 - h, 1690), V(x * 1.1, -112 - h, 1590), V(x * 1.1, -126 - h, 1480), V(x, -134 - h, 1262 + 14 * i)], [w * .5, w * .8, w, w, w, w, w, w], col, 2 if i == 0 else 1 if i < 3 else 0, 16, agio=1.5 + i, aria=5. + 2.4 * i, arco=.04)
    c.pezzi = {0: 'posa', 1: 'posa'}; return c
def tirati(c, N, sotto, eroi, alza=.10, stretto=9., piatto=.20, su=1., telo=None):
    """Tirati indietro fino al nodo N: ogni ciocca nasce sull'attaccatura, corre sulla testa e si infila nel cordone. sotto: quante nello strato basso; eroi: (gradi, larghezza, quota, storta)"""
    L = norm(N - c.C); alto = np.linalg.norm(N - c.C)
    def via(p, h, st=0., da=1.):
        o = c.orlo(math.radians(p)); da = min(da, 1.50 / o) if 74 < abs(p) < 114 else da; d0 = c.verso(math.radians(p), da * o)      # sopra l'orecchio si parte più in alto, se no la ciocca gli passava attraverso
        an = math.acos(np.clip(d0 @ L, -1, 1)); ax = norm(np.cross(d0, L) + 1e-6); P = []
        for t in (-.035, .045, .16, .36, .58, .78, .93):
            d = norm((math.sin((1 - t) * an) * d0 + math.sin(t * an) * L) / max(math.sin(an), .05) + V(0, 0, alza) * math.sin(math.pi * max(0, t)) * float(liscio(25, 80, abs(p)) * liscio(168, 130, abs(p))) + ax * st * math.sin(math.pi * max(0, t))); r = c.raggio(d) + c.pieno(d); f = float(liscio(.45, 1., t)); hh = -3. if t < 0 else h * min(1, t * 4) - (2.4 * max(0, 1 - t / .3) if abs(p) > 70 and h > 0 else 0) + max(0, alto - 4 - r) * f ** 2; P.append(np.r_[c.C + d * (r + hh), hh])
        e = P[-1][:3] - N; e = e - L * (e @ L); P.append(N + norm(e + 1e-6) * stretto + L * 3); return P
    for i, p in enumerate(np.linspace(-180, 180, sotto, endpoint=False) + 3.): c.ciocca(via(p, -5. if telo else -1.6, c.j(.04), (.99 if abs(p) < 70 else .93) - .02 * (i % 3) + c.j(.01)), [20 if abs(p) < 70 else 5, 24 if abs(p) < 70 else 15, 28, 30, 28, 22, 15, 10], 1, ossa='testa', piatto=.13, v=(.03, .20), colonne=5, righe=10, div=.9, livello=2 if i % 2 else 1, radice=.8, fine=1., agio=-3.)
    if telo:      # masse vicine con lo stesso bordo: il contorno della testa resta una linea sola. telo: (da, a, quanto si gonfia, colonna)
        c.tenda(lambda p: via(p, .6, 0., .985 + .008 * math.sin(p * .33) + .007 * math.sin(p * .83)), [(a, b, [(-1, 1, .985)], .86, g, k) for a, b, g, k in telo], bomba=3.6, nasce=(0., .16), ossa=lambda a: (lambda t, p: {'head': 1.}), v=(.05, .30), agio=.6, trama=.30); return
    for p, w, h, st in eroi:
        o = float(liscio(66, 78, abs(p)) * liscio(140, 118, abs(p))); w, h = w * (1 - .30 * o), h - 3.2 * o      # sopra l'orecchio la testa rientra: una ciocca larga lì sporge come un'ala
        c.ciocca(via(p, h * su, st, .99 + c.j(.02)), w * np.array([.62, .78, .95, 1, .92, .72, .46, .30] if abs(p) < 70 else [.12, .42, .84, 1, .92, .72, .46, .30]), 1, ossa='testa', piatto=piatto, v=(.05, c.u(.26, .34)), righe=12, div=.9, radice=.8 if abs(p) < 70 else .30, gancio=st * .6)
def coda(c, A, eroi, ossa, verso=None, piatto=.26):
    """La coda: ciocche larghe attorno alla curva A. eroi: (dove sul giro in gradi, quanto fuori, larghezza, lunga, svia)"""
    A = np.array(A, float); q = np.linspace(0, 1, 9)
    for g, r, w, lu, sv in eroi:
        B = fila(A, np.linspace(0, 1, 40)); B = B[:max(12, min(40, int(40 * min(lu, 1.))))]; P = fila(B, q); T = norm(np.gradient(P, axis=0)); X = np.tile(V(1, 0, 0), (9, 1)); Y = -norm(np.cross(X, T)); a = math.radians(g); k = np.interp(q, [0, .12, .4, .75, 1], [.45, .8, 1., .95, .62]) * r; fu = X * math.sin(a) + Y * math.cos(a); P = P + fu * k[:, None] * V(1, .7, .7) + X * (sv * q ** 1.6)[:, None]
        if lu > 1: P[-1] = P[-1] + (P[-1] - P[-2]) * (lu - 1) * 8 * .8
        NN = norm(X * math.sin(a) + Y * (math.cos(a) + .3)); n = lambda P, B=P, NN=NN: NN[np.argmin(np.linalg.norm(P[:, None] - B[None], axis=2), axis=1)]; c.ciocca(P, w * np.array([.55, .85, 1, 1.05, 1.05, 1, .95, .85, .7]), 2 if w > 24 else 1, ossa=ossa, verso=n if verso is None else verso, piatto=piatto, v=(.05, c.u(.26, .35)), righe=12, div=.70, gancio=.14 * (1 if sv >= 0 else -1), radice=.6, livello=2 if r > .6 * max(e[1] for e in eroi) else 1)
def frangia(c, p0, f0, punte, h=7., passo=.35):
    """Tutte dal ciuffo di partenza, oblique: ognuna copre la radice della vicina, le punte hanno lunghezze diverse. punte: (gradi, frazione, larghezza[, gancio])"""
    for p, f, w, *g in punte:
        d = p - p0; r = p0 + d * passo * .5; c.ciocca([c.su(r, f0, .5), c.su(p0 + d * passo, .84, h * .7), c.su(p0 + d * .66, 1.0, h), c.su(p0 + d * .88, 1 + (f - 1) * .52, h * .95), c.su(p, f, h * .55)], [w * .5, w * .95, w, w * .74, w * .32], 1, ossa='ciuffo', gancio=(g[0] if g else .22) * (1 if d > 0 else -1), v=(.07, c.u(.27, .34)), piatto=.22, agio=2.5, radice=.4, righe=8, div=.5, trama=.3)
CODA = lambda s: (lambda t, p: (lambda k, w: {'head': 1 - k, 'capelli_nuca': k * (1 - w), 'spine_03': k * w})(float(liscio(.04, .35, t)), s * float(liscio(.45, 1., t)))); CODINO = lambda m: (lambda t, p: {'head': 1 - m * t, 'capelli_nuca': m * t})
def ciuffi_lati(c, L):
    """i ciuffi sciolti davanti alle orecchie: (lato, larghezza, punti)"""
    for s, w, P in L: c.ciocca([c.su(s * P[0][0], P[0][1], .5), c.su(s * P[1][0], P[1][1], 5), c.su(s * P[2][0], P[2][1], 6)] + [V(s * x, D, z) for x, D, z in P[3:]], [w * .5, w * .85, w] + [w * k for k in np.linspace(.95, .45, len(P) - 3)], 2 if w > 13 else 1, ossa='ciuffo', div=.62, gancio=.2 * s, v=(.07, .32), piatto=.24, agio=2.5, radice=.35, righe=9)
def sciamana():
    c = Capo(LAV, 'sciamana', 5); c.fondo = 3.; c.spesso = (9., 6.); c.alza = lambda d: -6. * float(liscio(.50, .85, abs(d[0]))); N = V(0, -53, 1763)      # ai lati la massa è più bassa: se no la testa rientra di colpo sopra l'orecchio e il contorno va a spicchi
   
    tirati(c, N, 26, [(-8, 40, 5, .10), (14, 38, 3.5, -.12), (-30, 40, 3, -.10), (36, 40, 4.5, .12), (-54, 38, 4, .10), (60, 36, 3, -.10), (-78, 32, 3, -.10), (82, 32, 3.5, .10), (-112, 30, 2.5, .08), (116, 30, 2.5, -.08), (-146, 28, 2.5, .06), (150, 28, 2.5, -.06)], stretto=8, telo=[(-22, 8, 1.2, 1), (8, 30, .9, 4), (30, 58, 1.1, 0), (58, 84, .8, 3), (84, 112, .9, 5), (112, 146, .9, 2), (146, 180, .8, 1), (-46, -22, .9, 5), (-74, -46, 1.1, 2), (-100, -74, .8, 0), (-136, -100, .9, 4), (-180, -136, .8, 3)])
    coda(c, [(0, -56, 1763), (0, -80, 1762), (0, -101, 1735), (0, -110, 1664), (0, -114, 1570), (0, -118, 1470), (0, -124, 1385), (0, -126, 1330)], [(0, 8, 39, 1., 0), (-62, 23, 37, .92, -14), (58, 23, 39, .84, 11), (-118, 27, 33, .78, -6), (122, 27, 33, .96, 14), (180, 19, 37, .86, 0), (-22, 24, 41, 1.0, 17), (24, 26, 39, .90, -17), (-88, 28, 29, .66, 6), (92, 28, 29, .72, -6)], CODA(.75))
    frangia(c, -14, .70, [(58, 1.50, 19), (45, 1.44, 23), (30, 1.36, 22), (15, 1.27, 19), (2, 1.18, 13), (-26, 1.24, 16), (-40, 1.38, 22), (-53, 1.50, 19)], 6.5)
    ciuffi_lati(c, [(1, 15, ((40, .84), (56, .99), (66, 1.14), (74, 88, 1738), (74, 84, 1694), (68, 86, 1656))), (1, 9, ((52, .88), (63, 1.0), (71, 1.12), (77, 78, 1736), (76, 75, 1690))), (-1, 15, ((40, .84), (56, .99), (66, 1.14), (74, 88, 1740), (73, 85, 1702), (68, 87, 1672))), (-1, 8, ((52, .88), (63, 1.0), (71, 1.12), (77, 78, 1738), (75, 75, 1704)))])
    fili(c, 24, 100, 20); fili(c, -100, -24, 20); basette(c); return c      # niente ciocchine sulla nuca: di profilo facevano una sega. L'orlo è quello continuo della massa
def sciamana_f():
    c = Capo(LAV, 'sciamana_f', 5); c.fondo = 3.; c.spesso = (9., 5.); N = V(0, 16, 1858)
    tirati(c, N, 26, [(-10, 38, 4, .08), (16, 38, 3, -.08), (-36, 38, 3, -.08), (40, 38, 4, .08), (-64, 36, 3.5, .08), (68, 36, 3, -.08), (-96, 32, 3, -.06), (98, 32, 3, .06), (-130, 32, 2, .06), (134, 32, 2, -.06), (170, 34, 3, .05)], alza=.0, stretto=16)
    O, R = V(0, 17, 1877), 32.      # la crocchia: un cuore pieno e nove ciocche larghe che ci girano attorno, più tre punte che scappano
    for i, (g, inc, w, r) in enumerate(((0, 8, 40, .80), (90, 40, 40, .80), (180, 70, 40, .80), (20, 14, 26, 1.), (100, 28, 26, 1.02), (200, 20, 24, 1.03), (290, 34, 26, 1.), (150, 52, 24, 1.04), (330, 60, 22, 1.05), (60, 74, 22, 1.03), (240, 82, 20, 1.05))):
        ax = norm(V(math.sin(math.radians(g)) * math.sin(math.radians(inc)), math.cos(math.radians(g)) * math.sin(math.radians(inc)), math.cos(math.radians(inc)))); e = norm(np.cross(ax, V(.3, .5, .81))); b = np.cross(ax, e); k = (-.35, .1, .4)[i % 3] * R * r; q = math.sqrt((R * r) ** 2 - k * k); a = np.linspace(0, 4.4 if i > 2 else 6.0, 11) + g; c.ciocca([O + (ax * k + (e * math.cos(t) + b * math.sin(t)) * q) * V(1, 1, .9) for t in a], w * np.array([.4, .8, 1, 1, 1, 1, 1, 1, .9, .7, .4]), 1, ossa='testa', verso=lambda P: norm(P - O), piatto=.16, v=(.06, .34), righe=11, div=.85, agio=0, liscia=0, livello=2 if i in (0, 1, 3, 4, 6) else 1)
    for x, D, z in ((-22, -26, 1905), (16, -34, 1900), (5, -10, 1925)): d = norm(V(x, D, z) - O); c.ciocca([O + d * 20, O + d * 34 + V(0, 0, 3), V(x, D, z) - V(0, 0, 4)], [9, 10, 6], 1, ossa='testa', verso=norm(V(0, -.4, 1)), livello=0, righe=5, piatto=.3)
    # la chioma dietro, sciolta dalla crocchia fino a metà schiena: sette masse larghe sopra, quattro corte sotto
    for x0, x1, x2, x3, D, z, w, g in ((-12, -30, -38, -30, 0, 1424, 40, .1), (12, 30, 38, 32, 0, 1398, 40, -.1), (-6, -14, -14, -16, -2, 1372, 44, -.1), (6, 14, 14, 12, -2, 1390, 44, .1), (-15, -40, -49, -38, 3, 1352, 38, -.15), (14, 41, 50, 44, 3, 1312, 40, .15), (-10, -25, -33, -44, 6, 1296, 42, .16), (9, 24, 33, 22, 6, 1268, 44, -.16), (-3, -4, 6, -10, 9, 1244, 46, .16)):
        c.ciocca([V(x0 * .8, 6, 1872), V(x0 * 1.5, -24 - D, 1862), V(x1, -60 - D, 1800), V((x1 + x2) / 2, -76 - D, 1725), V(x2, -86 - D, 1640), V((x2 + x3) / 2 + g * 60, -110 - D, 1500), V(x3, -118 - D, z)], w * np.array([.4, .6, .9, 1, 1.05, 1.05, .72]), 3 if w > 42 else 2, gancio=g, div=.76, v=(.05, c.u(.26, .35)), piatto=.20, agio=1.5, righe=16, radice=.7)
    # sopra le masse della coda, ciocche strette di lunghezze diverse: da sola era una lastra
    for i in range(17):
        k = -1 + 2 * (i + .5) / 17 + c.j(.05); D = 5 + 7 * (i % 3) - 6 * k * k; z = 1236 + 190 * abs(k) ** 1.5 + c.j(45); apre = 34 + 10 * (i % 2); w = (15, 19, 23)[i % 3]; onda = 7 * math.sin(i * 2.4)
        c.ciocca([V(k * 13, 6, 1874), V(k * 20, -26 - D, 1863), V(k * apre * .9, -62 - D, 1800), V(k * apre * 1.06, -79 - D, 1725), V(k * apre * 1.12 + onda, -90 - D, 1640), V(k * apre * .98 - onda * .8, -113 - D, 1500), V(k * apre * .55 + onda * 1.5, -121 - D, z)], w * np.array([.4, .7, .95, 1, 1, .9, .55]), 2 if i % 2 else 1, gancio=c.j(.3), div=.64, v=(.05, c.u(.24, .35)), piatto=.34, agio=1.5, righe=11, radice=.7, colonne=5, livello=1 if i % 3 else 0)
    frangia(c, -7, .74, [(-52, 1.52, 17), (-41, 1.44, 21), (-29, 1.36, 21), (-18, 1.27, 18), (-10, 1.18, 11), (4, 1.20, 14), (14, 1.29, 19), (27, 1.38, 21), (40, 1.46, 21), (52, 1.55, 17)], 6.5, .30)
    ciuffi_lati(c, [(s, w, ((44, .84), (58, .99), (68, 1.14), (74, 86, 1738), (75, 80, 1688), (70, 82, 1636), (64, 86, z))) for s, w, z in ((1, 16, 1592), (-1, 15, 1610))] + [(s, 9, ((54, .88), (64, 1.0), (71, 1.12), (78, 78, 1734), (78, 74, 1680), (74, 74, z))) for s, z in ((1, 1628), (-1, 1642))])
    return c
def ninja():
    c = Capo(LAV, 'ninja', 5); c.fondo = 3.; c.spesso = (9., 5.); N = V(0, -39, 1834)
    tirati(c, N, 26, [(-10, 38, 5, .10), (15, 38, 3.5, -.12), (-34, 40, 3, -.10), (40, 38, 4.5, .12), (-60, 36, 4, .10), (66, 36, 3, -.10), (-90, 32, 3, -.08), (94, 32, 3.5, .08), (-124, 30, 2.5, .08), (128, 30, 2.5, -.08), (-156, 30, 3, .06), (164, 30, 2.5, -.06)], alza=.12, stretto=8, telo=[(-18, 12, 1.2, 1), (12, 30, .9, 4), (30, 58, 1.1, 0), (58, 84, .8, 3), (84, 112, .9, 5), (112, 146, .9, 2), (146, 180, .8, 1), (-46, -18, .9, 5), (-74, -46, 1.1, 2), (-100, -74, .8, 0), (-136, -100, .9, 4), (-180, -136, .8, 3)])
    for g, a, w, L, cu in ((0, .10, 28, 150, 70), (-50, .42, 27, 138, 78), (48, .44, 26, 158, 66), (-100, .50, 24, 120, 60), (104, .50, 25, 132, 74), (165, .42, 26, 112, 40), (-150, .46, 22, 128, 58), (-22, .30, 24, 166, 92), (22, .34, 22, 118, 88), (0, .30, 30, 140, 104), (-68, .30, 26, 152, 96), (72, .28, 26, 146, 98), (180, .20, 30, 128, 66), (-130, .30, 24, 142, 80), (134, .28, 24, 148, 84), (-30, .36, 24, 150, 74), (30, .40, 24, 134, 82), (150, .34, 22, 138, 72), (-85, .40, 22, 146, 70)):      # il codino: quindici ciocche a ventaglio, che ricadono staccate dalla nuca
        ax = norm(V(0, -.93, .66)); e1 = V(1, 0, 0); e2 = np.cross(ax, e1); r = math.radians(g); la = e1 * math.sin(r) + e2 * math.cos(r) * -1; di = norm(ax + la * a); p0 = N + ax * 15 + la * 5
        basso = lambda p: V(p[0], p[1], 1866 + 12 * math.tanh((p[2] - 1866) / 12) if p[2] > 1866 else p[2])      # oltre 1,887 m il file del corpo non sa scrivere
        c.ciocca([basso(p0 + di * L * t + V(0, -.10, -1) * cu * t ** 2.1) for t in np.linspace(0, 1, 6)], w * .66 * np.array([.6, .9, 1, .92, .72, .42]), 2 if w > 25 else 1, ossa=CODINO(.45), verso=norm(la * .8 + V(0, -.60, .30)), piatto=.34, v=(.06, .34), righe=8, div=.55, gancio=.16 * (1 if g > 0 else -1), agio=2)
    frangia(c, 16, .72, [(-60, 1.55, 18), (-49, 1.50, 23), (-36, 1.44, 24), (-23, 1.36, 22), (-10, 1.30, 18), (3, 1.21, 13), (28, 1.30, 17), (41, 1.44, 22), (54, 1.55, 18)], 6.5)
    ciuffi_lati(c, [(1, 14, ((42, .84), (57, .99), (67, 1.14), (74, 86, 1738), (75, 82, 1700), (70, 84, 1668))), (-1, 14, ((42, .84), (57, .99), (67, 1.14), (74, 86, 1740), (75, 82, 1708), (71, 84, 1682))), (1, 8, ((53, .88), (64, 1.0), (72, 1.12), (78, 78, 1734), (78, 74, 1694)))])
    fili(c, 24, 100, 20); fili(c, -100, -24, 20); basette(c); return c
def ninja_f():
    c = Capo(LAV, 'ninja_f', 5); c.fondo = 3.; c.spesso = (9., 5.); N = V(0, -10, 1848)
    tirati(c, N, 26, [(-10, 38, 4, .08), (16, 38, 3, -.08), (-36, 38, 3, -.08), (40, 38, 4, .08), (-64, 36, 3.5, .08), (68, 36, 3, -.08), (-96, 32, 3, -.06), (98, 32, 3, .06), (-130, 32, 2.5, .06), (134, 32, 2.5, -.06), (172, 34, 3, .05)], alza=.04, stretto=9)
    # la coda alta che ricade fino alle spalle: masse larghe, lunghezze diverse, punte che si chiudono a due a due
    coda(c, [(0, -11, 1848), (0, -44, 1862), (0, -80, 1860), (0, -108, 1828), (0, -122, 1772), (0, -122, 1690), (0, -122, 1610), (0, -124, 1556)], [(0, 8, 38, .94, 0), (180, 21, 38, .82, 9), (-120, 30, 34, .74, -12), (118, 30, 34, .88, 12), (-58, 31, 38, 1.0, 15), (62, 31, 38, .80, -12), (-20, 26, 40, .86, -21), (22, 29, 40, 1.02, 21), (-90, 35, 28, .66, 9), (88, 35, 28, .70, -6)] + [(g, r, w, lu, sv) for g, r, w, lu, sv in ((-75, 36, 17, .90, 16), (-48, 36, 15, .96, -10), (-32, 34, 18, .78, 12), (-10, 33, 15, .92, -14), (8, 33, 17, .84, 12), (30, 35, 15, .98, -8), (46, 36, 18, .74, 16), (72, 36, 16, .92, -14), (104, 35, 16, .82, 10), (-104, 35, 16, .80, -8))], CODINO(.75))
    frangia(c, 14, .74, [(-60, 1.60, 18), (-50, 1.52, 22), (-39, 1.46, 23), (-28, 1.40, 22), (-17, 1.36, 21), (-6, 1.29, 18), (5, 1.22, 13), (22, 1.27, 15), (33, 1.38, 20), (44, 1.48, 21), (55, 1.60, 18)], 6.5, .30)
    ciuffi_lati(c, [(1, 17, ((46, .84), (60, .99), (70, 1.14), (77, 84, 1738), (78, 78, 1690), (74, 80, 1640))), (-1, 17, ((46, .84), (60, .99), (70, 1.14), (77, 84, 1740), (78, 78, 1696), (74, 80, 1652))), (1, 10, ((54, .88), (65, 1.0), (72, 1.12), (80, 77, 1732), (80, 72, 1676))), (-1, 9, ((54, .88), (65, 1.0), (72, 1.12), (80, 77, 1734), (79, 72, 1686)))])
    return c
def corto(corpo):
    """Il taglio corto degli uomini (il secondo della scelta): ai lati e sulla nuca capelli rasi che si accorciano verso il collo, sopra tre strati di ciocche mosse, dal vortice in avanti e di lato"""
    c = Capo(LAV, corpo, 11); c.fondo = 1.6; c.spesso = (9., 2.2); lato = -1 if corpo == 'sciamana' else 1; g = lambda p: abs((p + 180) % 360 - 180)
    c.alza = lambda d: -1.5 * float(liscio(.70, .95, abs(d[0])))
    # i lati e la nuca: file fitte di ciocchine corte, sempre più sottili e aderenti scendendo
    for r, (f0, lu, h, w, passo) in enumerate(((.40, .24, 3.4, 12, 13), (.54, .20, 2.5, 11, 12), (.67, .18, 1.8, 10, 11), (.79, .14, 1.1, 8.5, 9), (.88, .10, .6, 6, 6))):
        for p in np.arange(38 if r > 1 else 44, 322 if r > 1 else 316, passo) + r * 4.:
            q = (p + 180) % 360 - 180; ind = 1 if q > 0 else -1; k = float(liscio(170, 120, abs(q))); o = 1.38 / c.orlo(math.radians(q)) if 64 < abs(q) < 116 else 9.; a = f0 + c.j(.02); b = min(a + lu + c.j(.03), 1.0 + c.j(.025), o)
            if b - a < .05: continue
            c.ciocca([c.su(q, a, h * .5), c.su(q + ind * 2.5 * k, (a + b) / 2, h), c.su(q + ind * 6. * k + c.j(2), b, h * .35)], [w * .55, w, w * .35], 1, ossa='testa', piatto=.16, v=(.06, .30), righe=3, div=.55, radice=.6, agio=.3, livello=1 if r < 3 else 0, colonne=3)
    # davanti, sotto la frangia: le stesse direzioni del ciuffo, così fra uno strato e l'altro si vedono capelli e non la calotta liscia
    for f0, f1, w, h in ((.34, .86, 19, 2.), (.58, 1.02, 17, 2.4)):
        for p in np.arange(-72, 73, 11) + c.j(3): q = p * lato; sv = (16 if p < 22 else -13) * -lato; c.ciocca([c.su(q - sv * .4, f0, 0.), c.su(q, f0 + (f1 - f0) * .35, h), c.su(q + sv * .5, f0 + (f1 - f0) * .7, h + .8), c.su(q + sv, f1 - .03 * abs(p) / 60 + c.j(.03), h * .5)] if abs(q + sv) < 66 else [c.su(q - sv * .4, f0, 0.), c.su(q - sv * .1, f0 + .18, h), c.su(q + sv * .1, .80, h * .4)], [w * .5, w, w * .9, w * .3] if abs(q + sv) < 66 else [w * .5, w, w * .3], 2, ossa='testa', piatto=.20, v=(.05, .30), righe=6, div=.6, gancio=.2 * (1 if sv > 0 else -1), radice=.5, agio=.4, livello=1)
    # sopra: tre strati, ognuno più corto e più alto di quello sotto. Verso la fronte vanno in avanti e di lato, dietro scendono sulla nuca
    for quante, da, a, w, h, punta, liv in ((22, .30, .74, 20, 3.0, 3.5, 2), (18, .16, .60, 19, 5.0, 7.0, 2), (12, .04, .42, 18, 6.5, 10., 2)):
        for i in range(quante):
            p = -180 + 360 * (i + .5) / quante + c.j(6); av = max(0., math.cos(math.radians(p))); f1 = a * (1 + .16 * av - .12 * float(liscio(60, 85, g(p)) * liscio(140, 110, g(p)))) + c.j(.06); sv = (lato * 20 * av + c.j(12)) * (1 if g(p) < 100 else .7); q = [c.su(p - sv * .3, da, 0.), c.su(p, da + (f1 - da) * .30, h), c.su(p + sv * .5, da + (f1 - da) * .65, h + 1.2), c.su(p + sv * 1.1, f1, punta + c.j(1.5))]
            c.ciocca(q, [w * .5, w, w * .85, w * .30], 2 if i % 2 else 1, ossa='testa', piatto=.24, v=(.05, c.u(.24, .33)), righe=7, div=.50, gancio=.30 * (1 if sv > 0 else -1), radice=.5, agio=.6, livello=liv if i % 3 else 1)
    frangia(c, 20 * lato, .56, [(p * lato, f, w) for p, f, w in ((-54, 1.10, 14), (-44, 1.22, 17), (-33, 1.28, 18), (-22, 1.24, 17), (-10, 1.20, 15), (1, 1.12, 12), (34, 1.10, 13), (45, 1.18, 14), (55, 1.12, 12))], 7.)
    fili(c, 24, 100, 14, (.05, .12)); fili(c, -100, -24, 14, (.05, .12)); return c
if __name__ == '__main__':
    CORPO, LAV = sys.argv[1:3]
    if sys.argv[3:] == ['corto']: scrivi(corto(CORPO), LAV, CORPO, 'corto')      # poi: chiome.mjs taglio <corpo> <cartella> 1
    else: scrivi(globals()[CORPO](), LAV, CORPO)
