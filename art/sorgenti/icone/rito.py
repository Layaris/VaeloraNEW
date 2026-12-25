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
        for v in (1, -1): tubo(in3(specchiata(liscia([(50, 129), (76, 120), (93, 94), (97, 62), (90, 30), (78.6, 4)]), v), 1), 1.05, gemma(c, 2.2), M)   # il filo di luce
        tubo(in3(liscia([(21, 14), (34, 20), (50, 18), (66, 20), (79, 14)])), 2.4, ORO, M); bronzea(50, 32, 27, 58, OSSIDIANA, ORO, M, z=4, fasce=(.2, .62, .9), segni=8, luce=c); fregio('M50 100 L60 114 L62 126 L50 142 L38 126 L40 114 Z', None, ORO, M, z=6, alt=5, bis=4, retro=False); rombo(50, 120, 5.6, c, M, z=11, forza=1.1)
        for x, y, r in ((50, 4, 5), (37, 6, 2.6), (63, 6, 2.6)): rombo(x, y, r, c, M, forza=1.5, a=1.8)
    return 1, 3

def ventaglio(n):
    """carta o seta tesa tra le stecche, a pieghe vere; inclinato come le altre armi. Il 32 è un'altra sagoma: seta ricamata in una cornice a cinque lobi"""
    s = FASCE[n]; M = [matrice(sposta=(-50, 100, 0)), matrice((0, -8, 0))]; c = GEMME[n]
    ASSE = 14; P = (26, 136) if n != 32 else (32, 136); T = [matrice((0, 0, -ASSE), (P[0], -P[1], 0)), *M]   # da qui in poi si disegna diritti: perno in (0, 0), su = y negativa
    tubo(in3(liscia([(0, -4), (.6 if n < 20 else 0, 26), (0, 52)])), (5, 5, 4.2), s.legno, T, rilievo=_legno_vivo if n < 20 else None); presa(s, 10, 41, 5.8, T, x=0, stile='nastro' if n > 10 else 'spira', mat1=s.st if n > 1 else CUOIO)
    for y in (9, 42): tornito([(y - 2.5, 5.2), (y - 1.6, 6.4), (y + 1.6, 6.4), (y + 2.5, 5.2)], s.orn if n > 1 else BRUNITO, T, 0, 1)
    tornito([(48, 3.8), (53, 6.6), (58, 4.6), (66, .2)], s.orn if n > 1 else BRUNITO, T, 0, 1)
    if n == 32:
        CY = -66
        def cinque(r): t = np.linspace(0, 2 * math.pi, 361)[:-1]; q = r * (.9 + .16 * np.abs(np.cos(2.5 * t)) ** .55); return np.stack([np.sin(t) * q * .92, CY - np.cos(t) * q * 1.2], 1)
        chiudi = lambda l: np.concatenate([l, l[:2]])
        fregio([cinque(47)], [chiudi(cinque(38))], ROSSO, T, z=1, alt=1.8, bis=6, w=1.1, seme='seta', fondo=ORO, retro=False)
        foglia = lambda x, y, a, l, w: np.array([(x + math.cos(a * g) * u - math.sin(a * g) * v, y + math.sin(a * g) * u + math.cos(a * g) * v) for u, v in [(l * t, w * math.sin(math.pi * t ** .7)) for t in np.linspace(0, 1, 16)] + [(l * t, -w * math.sin(math.pi * t ** .7)) for t in np.linspace(1, 0, 16)[1:-1]]])
        d_oro = dict(mat=ORO, M=T, alt=1.6, bis=1.4, w=.8, retro=False)
        for v in (1, -1):   # la fenice: due ali di piume, tre piume di coda, corpo e testa
            for k, (a, l) in enumerate(((-72, 40), (-54, 40), (-35, 36), (-15, 29))): a = a if v > 0 else 180 - a; fregio([foglia(5 * v, CY + 8, a, l, 4.2)], None, z=3 + k * .5, seme=f'ala{k}{v}', **d_oro)
            a = 62 if v > 0 else 118; fregio([foglia(2 * v, CY + 16, a, 24, 3.2)], None, z=3, seme=f'coda{v}', **d_oro)
        fregio([foglia(0, CY + 16, 90, 26, 3.4)], None, z=3.4, seme='coda', **d_oro)
        fregio(f'M0 {CY-24} C5 {CY-24} 7 {CY-18} 4 {CY-13} C9 {CY-4} 9 {CY+10} 0 {CY+24} C-9 {CY+10} -9 {CY-4} -4 {CY-13} C-6 {CY-17} -10 {CY-18} -14 {CY-16} C-11 {CY-22} -6 {CY-24} 0 {CY-24} Z', None, z=6, seme='corpo', mat=ORO, M=T, alt=3, bis=3, retro=False); rombo(0, CY + 4, 3.6, c, T, z=9, forza=.9)
        for v, a in ((-1, -112), (0, -90), (1, -68)): fregio([foglia(0, CY - 22, a, 12, 1.5)], None, z=5, seme=f'cr{v}', **d_oro)
        bordo = chiudi(cinque(47.5)); tubo(in3(bordo, 3), 3, ORO, T, rilievo=lambda F, t: F.cordone([np.stack([np.sin(F.y * .45) * 2.4, F.y], 1)], .9, .8))
        for t in range(5): a = (t * 72 + 36) * g; rombo(math.sin(a) * 47.5 * .9 * .92, CY - math.cos(a) * 47.5 * .9 * 1.2, 3.6, c, T, z=7, forza=.9, a=1.3)
        fregio('M0 -26 L9 -10 L22 -4 L10 3 L0 14 L-10 3 L-22 -4 L-9 -10 Z', ['M0 -20 L7 -6', 'M0 -20 L-7 -6'], ORO, T, z=8, alt=5, bis=4, retro=False, fondo=CUOIO_ROSSO); rombo(0, -5, 6.4, c, T, z=13, forza=1.05, a=1.4); tubo(in3(liscia([(4, 8), (15, 9), (18, 16)]), 7), 1, ROSSO, T); nappa(P[0] + 14, P[1] + 20, 38, ROSSO, M, z=8, nodo=ORO, w=5.4)
        return 1, 2
    A0, A1, N = {1: (-25, 25, 9), 10: (-25, 25, 7), 20: (-25, 25, 9), 52: (-25, 25, 7)}[n]; R = {1: 122, 10: 116, 20: 122, 52: 110}[n]; r0 = R * .36
    ang = lambda x, y: np.degrees(np.arctan2(x, -y)); piega = lambda x, y: (np.abs(((ang(x, y) - A0) / (A1 - A0) * N) % 1 - .5) * 2 - .5) * 6 * np.hypot(x, y) / R   # zig zag vero tra una stecca e l'altra
    pol = lambda a, r: (math.sin(a * g) * r, -math.cos(a * g) * r); arco_ = lambda r, a0=A0, a1=A1, k=80: np.array([pol(a, r) for a in np.linspace(a0, a1, k)]); passo = (A1 - A0) / N
    orlo = arco_(R) if n in (1, 20) else np.array([q for k in range(N) for q in ([pol(A0 + passo * (k + t), R * (1 + (.13 if n == 52 else .05) * (1 - abs(2 * t - 1)) ** (1 if n == 52 else .5))) for t in np.linspace(0, 1, 12, endpoint=False)])] + [pol(A1, R)])
    foglio = np.concatenate([orlo, arco_(r0)[::-1]]); mat, filo, filo2 = {1: (TELA, LEGNO, CUOIO), 10: (AVORIO, ROSSO, ROSSO), 20: (VERDE, OTTONE, OTTONE), 52: (VIOLA, ORO, ORO)}[n]
    segni = [arco_(R * .93), arco_(r0 + 4)]
    if n == 1: segni += [np.array(liscia([pol(a, R * q) for a, q in ((-23, .56), (-16, .7), (-11, .62), (-3, .82), (4, .66), (10, .75), (16, .6), (23, .68))]))]   # un filo di montagne a inchiostro
    if n == 10: segni += [np.array([pol(a, r0 + 8), pol(a, R * .88)]) for a in np.linspace(A0 + passo / 2, A1 - passo / 2, N)] + [np.array([pol(a + v * 2, R * (q + .07)), pol(a, R * q), pol(a - v * 2, R * (q + .07))]) for a in np.linspace(A0 + passo / 2, A1 - passo / 2, N) for q in (.52, .64, .76) for v in (1,)]
    if n == 20: segni += [np.array(liscia([pol(a, R * (.8 + .035 * math.sin(a * 1.1 + f))) for a in np.linspace(A0, A1, 40)])) for f in (0, 3.14)] + [np.array([pol(a + q * 3.4 * math.sin(t), R * .59 + q * 11 * math.cos(t) * (1 if math.cos(t) > 0 else .7)) for t in np.linspace(0, 2 * math.pi, 31)]) for a in (-16, 0, 16) for q in (1, .45)]
    if n == 52: segni += [np.array([pol(a, R * .52), pol(a + 2.2, R * .7), pol(a, R * .88), pol(a - 2.2, R * .7), pol(a, R * .52)]) for a in np.linspace(A0 + passo / 2, A1 - passo / 2, N)]
    luce = dict(bordo=2.2, matbordo=gemma(c, 1.6)) if n == 52 else dict(bordo=2.6, matbordo=filo2)
    fregio([foglio], segni, mat, T, alt=1, bis=1.2, w=1.5 if n > 1 else 1.1, seme='carta', fondo=filo, retro=False, mappa=lambda x, y, h: (x, -y, h * .8 + piega(x, y) + 3), **luce)
    for k in range(N + 1):   # le stecche: sotto la carta restano in vista fino a dove comincia, le due di fuori la chiudono
        a = A0 + passo * k; fuori_ = k in (0, N); l = R * (1.02 if fuori_ else .44); w = 3.6 if fuori_ else 1.9; Mk = [matrice((0, 0, -a), (0, 0, 0)), *T]
        fregio(f'M{-w*.5} 6 L{w*.5} 6 L{w} {-l*.9} L0 {-l} L{-w} {-l*.9} Z', [f'M0 -8 L0 {-l*.9}'] if fuori_ else None, {1: s.legno, 10: OSSO, 20: BRONZO, 52: OSSIDIANA}[n], Mk, z=5.5 if fuori_ else 1.5 + (k % 2) * .5, alt=2.6 if fuori_ else 1.6, bis=1.6, w=1, seme=f's{k}', fondo=s.orn if n > 1 else None, retro=False, **(dict(bordo=1.1, matbordo=ORO) if fuori_ and n == 52 else {}))
    if n == 1: presa(s, -8, 9, 6, T, x=0, stile='spira', mat1=CUOIO); tubo(in3(liscia([(4, 2), (13, 3), (16, 10)]), 8), .9, CUOIO, T); nappa(P[0] + 13, P[1] + 13, 36, TELA, M, z=9, nodo=CUOIO, w=5)
    if n == 10:
        for k, a in enumerate((-30, 26)): penna(P[0] + (k * 2 - 1) * 8, P[1] + 8, 40, a, (AVORIO, ROSSO)[k], M, z=9)
        for v in (1, -1): tubo(in3(specchiata(liscia([(50, 8), (62, -2), (70, -15)]), v), 8) - np.array([50, 0, 0]), (4, 3.2, .8), OSSO, T, rilievo=_legno_vivo)
        rombo(0, -3, 7.6, c, T, z=11, forza=.95, a=1.4)
    if n == 20:
        fregio('M0 -26 L9 -12 L6 6 L0 12 L-6 6 L-9 -12 Z', None, OTTONE, T, z=8, alt=4, bis=4, retro=False); cabochon(0, -7, 6.2, c, T, z=11, forza=1.1)
        for v in (1, -1): anello(14 * v, 12, 4.4, 1, OTTONE, T, z=7); sonaglio(14 * v, 15, 5.4, OTTONE_VECCHIO, T, z=7)
    if n == 52:
        tubo(in3(orlo * 1.004, 4), .9, gemma(c, 2.2), T)   # il filo di luce segue l'orlo
        fregio('M0 -30 C16 -26 24 -10 19 7 C15 -4 8 -8 0 -8 C-8 -8 -15 -4 -19 7 C-24 -10 -16 -26 0 -30 Z', None, OSSIDIANA, T, z=9, alt=5, bis=4, bordo=1.6, matbordo=ORO, retro=False); fregio('M0 -16 L8 -4 L0 15 L-8 -4 Z', None, ORO, T, z=12, alt=4, retro=False); rombo(0, -3, 5.4, c, T, z=16, forza=1.15)
    return 1, 2

FORME = {'campana': (campana, T5, {'alone': .3}), 'ventaglio': (ventaglio, T5, {'alone': .3})}
