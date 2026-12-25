"""Le armi della Sciamana: la campana rituale (asta lunga con la campana appesa in cima) e il ventaglio. Unità di 1/100 di casella, y in giù."""
from armi import *
from armi import _legno_vivo, _sp

GEMME = {1: '#58c8a0', 10: '#f0a838', 20: '#4ae0b0', 32: '#ff5a30', 52: '#8a34f0'}
def specchiata(l, v): return [(50 + (x - 50) * v, y) for x, y in l]
def bronzea(x, y, r, h, mat, orlo, M, z=0, luce=None, fasce=(.2, .62, .9), segni=0):
    """una campana vera: spalla tonda, vita, labbro che si apre; fasce in rilievo e, se ci sono, segni incisi attorno"""
    prof = [(y, .1), (y + h * .02, r * .3), (y + h * .08, r * .52), (y + h * .2, r * .64), (y + h * .5, r * .71), (y + h * .74, r * .82), (y + h * .9, r * .98), (y + h * .97, r * 1.06), (y + h, r * 1.02)]
    def segna(F):
        t = (F.Y - y) / h
        for f in fasce: b = gr(.034, .02, np.abs(t - f)); F.h += b * 1.7; F.strato(b, orlo)
        if segni:
            k = F.A / (2 * math.pi) * segni; u = (k % 1 - .5) * 2; v = (t - .41) / .145; q = np.abs(u) + np.abs(v)   # rombi tra le due fasce
            o = gr(.92, .8, q) * gr(.52, .64, q) + gr(.3, .2, q); F.h += o * 1.1; F.strato(gr(.3, .7, o), orlo)
            if luce: F.strato(gr(.5, .42, q) * gr(.26, .34, q), gemma(luce, 1.7))
    tubo(in3([(x, y - h * .12), (x, y + h * .06)], z), r * .13, orlo, M); anello(x, y - h * .13, r * .17, r * .055, orlo, M, z=z)
    tornito(prof, mat, M, x, .9, z, 'campana', segna, passo=.24); tubo(in3([(x, y + h * .8), (x, y + h * 1.1)], z), r * .07, BRUNITO, M); tornito([(y + h * 1.04, .1), (y + h * 1.08, r * .15), (y + h * 1.17, r * .2), (y + h * 1.24, .1)], orlo, M, x, 1, z)
def asta(s, n, M, da=112):
    storta = n < 20; tubo(in3(liscia([(50, da), (51.5 if storta else 50, 160), (48.5 if storta else 50, 224), (50, 288)])), (5.4, 5, 4.6, 4), s.legno, M, rilievo=_legno_vivo if storta else None)
    for a, b in ((136, 162),) if n < 52 else ((136, 162), (204, 222)): presa(s, a, b, 5.8, M, stile='nastro' if n > 1 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (134, 163, 212, 276) if n > 1 else (276,): ghiera(s, y - 3, y + 3.5, 6, M, mat=s.orn if n > 1 else BRUNITO)
    tornito([(276, 4.8), (286, 4.2), (296, .3)], s.orn if n > 1 else BRUNITO, M)
def campana(n):
    s = FASCE[n]; M = matrice((0, -12, {1: -9, 10: -8, 20: -8, 32: -7, 52: -7}[n])); c = GEMME[n]; asta(s, n, M, {1: 118, 10: 116, 20: 112, 32: 116, 52: 116}[n])
    if n == 1:   # un ramo che si piega e regge una campana di ferro
        tubo(in3(liscia([(50, 126), (58, 108), (80, 84), (84, 50), (70, 20), (44, 10), (30, 20)], passi=20)), (5.6, 6, 6, 5.4, 4.8, 3.8, 2), s.legno, M, rilievo=_legno_vivo); tubo(in3(liscia([(80, 82), (92, 70), (94, 58)])), (3, 2, .6), s.legno, M, rilievo=_legno_vivo)
        tubo(in3([(42, 12), (42, 34)]), 1.3, CUOIO, M); bronzea(42, 40, 26, 52, OTTONE_VECCHIO, BRUNITO, M, fasce=(.24, .86)); nappa(66, 104, 34, TELA, M, z=6, nodo=CUOIO, w=5)
    if n == 10:  # corna di cervo e corda rossa
        for v in (1, -1): f = lambda l: in3(specchiata(liscia(l, passi=16), v)); tubo(f([(50, 122), (64, 108), (84, 88), (90, 54), (76, 20), (70, 6)]), (6, 6, 5.4, 4.4, 3, .8), OSSO, M, rilievo=_legno_vivo); tubo(f([(88, 68), (97, 54), (97, 40)]), (3.4, 2.4, .6), OSSO, M); tubo(f([(84, 34), (92, 20), (91, 8)]), (3, 2, .6), OSSO, M)
        treccia3(in3(liscia([(20, 26), (36, 32), (50, 34), (64, 32), (80, 26)]), 2), 2.6, ROSSO, M); bronzea(50, 46, 26, 48, RAME, OTTONE, M, z=2, fasce=(.2, .62, .9), segni=9); rombo(50, 111, 5.5, c, M, z=8, forza=.9, a=1.5); presa(s, 112, 130, 7, M, stile='spira', mat1=ROSSO)
        for k, a in enumerate((-24, 24)): penna(50 + (k * 2 - 1) * 6, 124, 38, a, (AVORIO, ROSSO)[k], M, z=6)
    if n == 20:  # cerchio di bronzo con i sonagli
        anello(50, 60, 40, 3.8, BRONZO, M, ell=1.28, rilievo=lambda F, t: F.cordone([np.stack([np.sin(F.y * .5) * 3, F.y], 1)], 1.2, 1)); fregio('M50 0 L57 12 L50 22 L43 12 Z', None, OTTONE, M, alt=5, seme='cima'); tornito([(106, 3), (112, 10), (118, 8), (124, 6)], OTTONE, M)
        bronzea(50, 32, 27, 58, BRONZO, OSSO, M, fasce=(.2, .62, .9), segni=10, luce=c); tubo(in3([(50, 14), (50, 26)]), 1.6, OTTONE, M)
        for x, y in ((12, 74), (88, 74)): anello(x, y + 8, 5, 1.1, OTTONE, M, z=4); sonaglio(x, y + 12, 6, OTTONE_VECCHIO, M, z=4)
    if n == 32:  # due ali d'oro attorno alla campana, nappe rosse
        for v in (1, -1):
            for k, (d, z) in enumerate((('M50 126 C82 118 100 88 98 52 C97 32 88 14 74 4 C82 24 84 44 80 62 C76 86 64 102 50 108 Z', 0), ('M50 118 C70 112 84 96 88 76 C78 88 66 94 54 98 Z', 5))): d = [np.array(specchiata(p, v)) for p in _sp(d)]; fregio(d, [np.array(specchiata(p, v)) for p in _sp('M56 116 C80 104 92 82 91 52 C90 38 87 26 82 16')] if not k else None, ORO, M, z=z, alt=5, bis=4, w=1.5, seme=f'ala{k}{v}', fondo=CUOIO_ROSSO, retro=False)
            tubo(in3(liscia(specchiata([(74, 8), (66, 16), (50, 20)], v))), 2.6, ORO, M); nappa(50 + 34 * v, 104, 40, ROSSO, M, z=7, nodo=ORO, w=5)
        fregio('M50 0 L58 12 L50 28 L42 12 Z', None, ORO, M, z=3, alt=5, bis=4, retro=False); rombo(50, 13, 4.6, c, M, z=8, forza=1); bronzea(50, 36, 28, 58, metallo('#ffe9b0', '#c08a34', '#4a280c', .28, .6, .8, met=.75), CUOIO_ROSSO, M, z=3, fasce=(.2, .62, .9), segni=8, luce=c); rombo(50, 118, 6, c, M, z=11, forza=1)
    if n == 52:  # mezzaluna d'ossidiana, campana nera con i segni accesi
        fregio('M50 128 C10 116 -6 66 22 4 C18 48 26 88 50 100 C74 88 82 48 78 4 C106 66 90 116 50 128 Z', ['M50 116 C22 106 8 74 16 38', 'M50 116 C78 106 92 74 84 38'], OSSIDIANA, M, alt=6, bis=5, w=1.8, fondo=ORO, bordo=2, matbordo=ORO, seme='luna')
        tubo(in3(liscia([(21, 14), (34, 20), (50, 18), (66, 20), (79, 14)])), 2.4, ORO, M); bronzea(50, 32, 27, 58, OSSIDIANA, ORO, M, z=4, fasce=(.2, .62, .9), segni=8, luce=c); fregio('M50 100 L60 114 L62 126 L50 142 L38 126 L40 114 Z', None, ORO, M, z=6, alt=5, bis=4, retro=False); rombo(50, 120, 5.6, c, M, z=11, forza=1.1)
        for x, y, r in ((50, 4, 5), (37, 6, 2.6), (63, 6, 2.6)): rombo(x, y, r, c, M, forza=1.5, a=1.8)
    return 1, 3

def ventaglio(n):
    s = FASCE[n]; M = [matrice(sposta=(-50, 100, 0)), matrice((0, -10, -6))]; c = GEMME[n]; P = (50, 128)
    def stecca(a, l, lar, mat, z, seme, orn=None, punta=0., **k):   # una stecca con la sua piega di stoffa, girata attorno al perno
        g_ = f'M{-lar*.16} 0 L{lar*.16} 0 L{lar} {-l*.93} Q{lar*.5} {-l*(1+punta)} 0 {-l*(1+punta)} Q{-lar*.5} {-l*(1+punta)} {-lar} {-l*.93} Z'
        return fregio(g_, orn, mat, [matrice((0, 9, -a), (P[0], -P[1], z)), *M], alt=2.6, bis=2.4, seme=seme, retro=False, **k)
    lung = lambda a, su=118, lati=62: 1 / math.sqrt((math.cos(a * g) / su) ** 2 + (math.sin(a * g) / lati) ** 2)   # larga quanto la casella: le stecche di lato sono più corte
    tubo(in3(liscia([(50, 122), (51 if n < 20 else 50, 150), (50, 184)])), (4.8, 4.6, 3.6), s.legno, M, rilievo=_legno_vivo if n < 20 else None); presa(s, 142, 172, 5.4, M, stile='nastro' if n > 10 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (141, 173): ghiera(s, y - 2.5, y + 2.5, 5.6, M, mat=s.orn if n > 1 else BRUNITO)
    tornito([(180, 3.4), (185, 5.8), (191, 4.2), (198, .2)], s.orn if n > 1 else BRUNITO, M)
    if n == 1:   # stecche di legno e tela
        A = np.linspace(-46, 46, 9)
        for k, a in enumerate(A): stecca(a, lung(a), 9.5, TELA if k % 2 else SABBIA, k * .35, f'v{k}', [f'M0 -14 L0 {-lung(a)*.9}'], fondo=LEGNO, w=2.2)
        presa(s, 118, 134, 6.4, M, stile='spira', mat1=CUOIO); nappa(62, 132, 34, TELA, M, z=8, nodo=CUOIO, w=4.5)
    if n == 10:  # penne
        for k, a in enumerate((-51, 51, -34, 34, -17, 17, 0)): stecca(a, lung(a, 122, 64), 10, (ROSSO, AVORIO)[(k // 2) % 2], k * .5, f'p{k}', [f'M0 -10 L0 {-lung(a)*.96}', *[f'M0 {-q} L{v*7.5} {-q-11}' for q in range(44, int(lung(a) * .84), 12) for v in (1, -1)]], punta=.08, fondo=OSSO, w=1.3)
        for v in (1, -1): tubo(in3(specchiata(liscia([(50, 134), (64, 122), (72, 106)]), v), 7), (4.4, 3.4, .8), OSSO, M, rilievo=_legno_vivo)
        rombo(50, 122, 8, c, M, z=8, forza=.95, a=1.4); presa(s, 130, 141, 6, M, stile='spira', mat1=ROSSO)
    if n == 20:  # lamine di bronzo e seta verde, sonagli
        A = np.linspace(-48, 48, 9)
        for k, a in enumerate(A): stecca(a, lung(a), 9.8, BRONZO if k % 2 else VERDE, k * .3, f'b{k}', [f'M0 -20 L0 {-lung(a)*.9}'] if not k % 2 else [f'M-5 {-lung(a)*.78} L0 {-lung(a)*.9} L5 {-lung(a)*.78} L0 {-lung(a)*.66} Z'], punta=.05 if k % 2 else -.02, fondo=OTTONE, w=1.6)
        fregio('M50 100 L60 114 L56 132 L50 138 L44 132 L40 114 Z', None, OTTONE, M, z=7, alt=4, bis=4, retro=False); cabochon(50, 118, 6.5, c, M, z=10, forza=1.1)
        for v in (1, -1): anello(50 + 16 * v, 138, 4.6, 1, OTTONE, M, z=6); sonaglio(50 + 16 * v, 141, 5.5, OTTONE_VECCHIO, M, z=6)
    if n == 32:  # seta rossa pieghettata, stecche d'oro
        A = np.linspace(-50, 50, 11)
        for k, a in enumerate(A): l = lung(a, 120, 64); stecca(a, l * (1 if k % 2 else .97), 8.8, ROSSO if k % 2 else ORO, k * .3, f'r{k}', [f'M-5.4 {-l*.8} Q0 {-l*.92} 5.4 {-l*.8}', f'M-4.6 {-l*.68} Q0 {-l*.78} 4.6 {-l*.68}', f'M0 -16 L0 {-l*.6}'] if k % 2 else [f'M0 -18 L0 {-l*.86}'], punta=.02 if k % 2 else .07, fondo=ORO if k % 2 else CUOIO_ROSSO, w=1.7)
        fregio('M50 92 L62 112 L74 118 L62 126 L50 142 L38 126 L26 118 L38 112 Z', ['M50 100 L58 114', 'M50 100 L42 114'], ORO, M, z=8, alt=5, bis=4, retro=False, fondo=CUOIO_ROSSO); rombo(50, 118, 7, c, M, z=13, forza=1.05, a=1.4); tubo(in3(liscia([(50, 134), (62, 140), (66, 148)]), 7), 1, ROSSO, M); nappa(66, 146, 38, ROSSO, M, z=8, nodo=ORO, w=5)
    if n == 52:  # lame d'ossidiana orlate d'oro
        A = np.linspace(-50, 50, 9)
        for k, a in enumerate(A):
            l = lung(a, 116, 62); w = 9.4; d = f'M-1.6 0 L1.6 0 L{w} {-l*.8} L{w*.55} {-l*.9} L0 {-l*1.07} L{-w*.55} {-l*.9} L{-w} {-l*.8} Z'; Mk = [matrice((0, 9, -a), (P[0], -P[1], k * .35)), *M]
            fregio(d, [f'M0 -26 L0 {-l*.62}'], OSSIDIANA if k % 2 else VIOLA, Mk, alt=3, bis=2.6, seme=f'o{k}', retro=False, fondo=ORO, w=1.5, bordo=1.5, matbordo=ORO); rombo(0, -l * .78, 3.2, c, Mk, z=2.6, forza=1.5, a=1.8)
        fregio('M50 92 C70 98 80 116 74 134 C70 122 62 118 50 118 C38 118 30 122 26 134 C20 116 30 98 50 92 Z', None, OSSIDIANA, M, z=8, alt=5, bis=4, bordo=1.6, matbordo=ORO, retro=False); fregio('M50 108 L58 120 L50 140 L42 120 Z', None, ORO, M, z=11, alt=4, retro=False); rombo(50, 121, 5.4, c, M, z=15, forza=1.1)
    return 1, 2

FORME = {'campana': (campana, T5, {'alone': .3}), 'ventaglio': (ventaglio, T5, {'alone': .3})}
