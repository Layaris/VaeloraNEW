"""Elmo, stivali, bracciali, cintura, collana, orecchini (1 x 1); scudo, faretra, catalizzatore (2 x 2)."""
from armature import *
from fuoco import fiamme
from armi import _legno_vivo, in3, sonaglio, loto
G5 = {1: '#58c8a0', 10: '#f0a838', 20: '#2fc89c', 32: '#ff4a24', 52: '#8a34f0'}

def tornio_f(raggi, mat, M, x=50, z=0, ell=1., seme='tf', apri=None, rilievo=None, passo=.3, off=0):
    """tornito con finestra: apri(F) -> maschera di ciò che resta"""
    p = np.array(raggi, float); F = foglio_tondo(p[:, 1].max(), p[0, 0], p[-1, 0], passo, seme); F.strato(1, mat)
    if apri: F.sagoma(np.clip(apri(F), 0, 1).astype(np.float32)); 
    else: F.ds = np.full_like(F.h, 99)
    if rilievo: rilievo(F)
    F.fine(tornio(F, [(y, r + off) for y, r in raggi], ell, cx=x, cz=z), trasf=M); return F
def zona(F, prof):
    """altezza di un foglio come funzione (x, y), per appoggiarci sopra altri pezzi"""
    H = nd.gaussian_filter(F.h, 2 / F.passo)
    return lambda x, y: nd.map_coordinates(H, [(np.asarray(y, float) - F.y0) / F.passo, (np.asarray(x, float) - F.x0) / F.passo], order=1, mode='nearest').reshape(np.shape(x)) * prof

def elmo(n):
    s = FASCE[n]; M = [matrice(sposta=(-50, 50, 0)), matrice((14, -24, 0))]; aperto = lambda F, a=52: gr(a - 1, a, np.abs(F.A) / g)
    cal = [(12, .4), (13, 8), (18, 18), (27, 27), (38, 32), (52, 34)]; nuca = [(50, 34), (64, 37), (88, 43)]
    pel = {1: CUOIO_CHIARO, 10: BRUNITO, 20: BRONZO, 32: BRUNITO, 52: OSSIDIANA}[n]; o = {1: FERRO, 10: RAME}.get(n, s.orn)
    tornio_f([(30, 30), (90, 33)], tinta('#0e0a08', .9), M, seme='dentro', apri=lambda F: aperto(F, 40), passo=.6)
    def spicchi(k, prof=1.6, costa=1.6):
        def f(F): q = np.abs(((F.A / math.pi / 2 * k) % 1) - .5) * 2; w = gr(1 - .16 * 50 / np.interp(F.Y, [12, 20, 50], [18, 40, 90]) * 1.4, 1, q); F.h += w * costa; F.strato(w > .15, o); return w
        return f
    if n == 1:
        tornio_f(cal, CUOIO, M, rilievo=spicchi(6)); tornio_f(nuca[:2] + [(78, 40)], CUOIO_CHIARO, M, apri=lambda F: aperto(F, 46) * gr(.2, .6, F.dist(np.pad(np.ones((F.H - 2, F.W), np.float32), ((1, 1), (0, 0))))), rilievo=lambda F: F.solco([np.array([(-200, y), (200, y)]) for y in (60, 69)], 1, 1.4))
        for v in (1, -1): pezza([np.array([(50 + v * x, y) for x, y in ((24, 52), (37, 52), (38, 74), (30, 90), (22, 78))])], CUOIO, lambda x, y, h: (x, -y, np.sqrt(np.clip(40**2 - (x - 50) ** 2, 1, None)) * .72 + h), M, alt=2.4, bis=2, cuci=2.2, borchie=([(50 + v * 31, 60), (50 + v * 30, 78)], 2), mbo=FERRO, seme=f'ore{v}', passo=.25)
        ghiera(s, 46, 56, 35.5, M, mat=FERRO, ell=1); tornito([(4, .3), (8, 4), (12, 5), (15, 7)], FERRO, M); tornio_f([(46, 36.5), (56, 36.5)], FERRO, M, rilievo=lambda F: F.borchie([(x, 51) for x in np.arange(-110, 110, 12.)], 2, mat=FILO))
    if n == 10:
        tornio_f(cal, metallo('#f0e2cc', '#8c7c6a', '#3a3028', .34, 1.3, 1.), M, rilievo=spicchi(8)); r = np.random.default_rng(3); m = 900; a = r.uniform(-math.pi, math.pi, m); y = 46 + r.uniform(0, 9, m); pelo(np.c_[50 + np.sin(a) * 35, y, np.cos(a) * 35], np.c_[np.sin(a), .55 + r.uniform(-.3, .3, m), np.cos(a)], 12, PELO_BRUNO, M, spes=1., seme=2)
        tornio_f(nuca, CUOIO, M, apri=lambda F: aperto(F, 50), rilievo=lambda F: lamelle(F, np.ones_like(F.h), 15, 12, CUOIO, None, 3, punta=.4))
        for v in (1, -1):   # palchi di cervo legati alla calotta, non corna da bue
            Q = lambda l, z0: [(50 + v * x, y, z0 + k * .5) for k, (x, y) in enumerate(liscia(l, passi=8))]; tubo(Q([(18, 26), (30, 14), (34, -4), (28, -22)], 4), (5.4, 4.8, 3.6, .5), OSSO, M, rilievo=_legno_vivo); tubo(Q([(32, 6), (42, -4), (45, -16)], 8), (3.8, 3, .5), OSSO, M); tubo(Q([(26, 20), (38, 16), (46, 6)], 6), (3.6, 2.6, .5), OSSO, M)
        fregio('M50 30 L56 44 L55 66 L50 74 L45 66 L44 44 Z', None, RAME, M, z=35, alt=3.4, bis=3, retro=False); tornito([(2, .3), (8, 3.6), (14, 6)], RAME, M)
    if n == 20:
        tornio_f(cal, BRONZO, M, rilievo=lambda F: (spicchi(4)(F), F.strato(gr(.3, .7, F.cordone([spirale(x, 40, 6, 1.6, 0, 1) for x in (-80, -27, 27, 80)], 1.8, 1.5)), OTTONE))); tornio_f(nuca, BRONZO, M, apri=lambda F: aperto(F, 50), rilievo=lambda F: lamelle(F, np.ones_like(F.h), 9, 12.5, BRONZO, OSSO, 3)); ghiera(s, 47, 57, 36, M, mat=OTTONE_VECCHIO, ell=1)
        # cresta di vertebre d'osso
        for k in range(9): a = (k / 8 - .5) * 1.9; rr = 33; tubo([(50, 44 - math.cos(a) * rr, math.sin(-a) * -rr * .95), (50, 44 - math.cos(a) * (rr + 17 - abs(a) * 5), math.sin(-a) * -(rr + 15) * .95)], (4.4, 3.4, .4), OSSO, M)
        for v in (1, -1): pezza([np.array([(50 + v * x, y) for x, y in ((20, 56), (37, 54), (39, 78), (24, 94), (16, 74))])], BRONZO, lambda x, y, h: (x, -y, np.sqrt(np.clip(41**2 - (x - 50) ** 2, 1, None)) * .8 + h), M, alt=2.6, bordo=2.4, mb=OTTONE_VECCHIO, seme=f'gu{v}', passo=.25)
        fregio('M50 40 L60 52 L56 60 L52 78 L48 78 L44 60 L40 52 Z', None, OSSO, M, z=36, alt=3.4, bis=3, retro=False); rombo(50, 52, 4.4, s.gem, M, z=39)
    if n == 32:   # elmo da ufficiale: tesa larga, ali d'oro, coda di crine
        r = np.random.default_rng(3); m = 500; t = r.uniform(0, 1, m); pelo(np.c_[50 + r.normal(0, 2.4, m), 6 + r.uniform(-2, 2, m), r.normal(0, 2.4, m)], np.c_[.75 + r.normal(0, .25, m), -.55 + r.normal(0, .3, m), -.2 + r.normal(0, .3, m)], 44, getattr(s, 'crine', ('#e0503c', '#8a1a18', '#2a0608')), M, spes=1.1, seme=2, cad=1.1)
        tornio_f(cal, BRUNITO, M, rilievo=spicchi(10)); tornito([(0, .3), (3, 3.4), (8, 3), (12, 6), (15, 9)], ORO, M)
        tornio_f([(48, 35), (54, 41), (62, 51)], BRUNITO, M, apri=lambda F: np.ones_like(F.h), rilievo=lambda F: (F.__setattr__('h', F.h + gr(58, 59, F.Y) * 1.8), F.strato(gr(58, 59, F.Y), ORO), F.strato(gr(.3, .7, F.cordone([np.stack([F.x, 54.5 + np.sin(F.x * .28) * 2], 1)], 1.2, 1)), ORO)))
        tornio_f([(58, 38), (74, 43), (94, 49)], BRUNITO, M, apri=lambda F: aperto(F, 56), rilievo=lambda F: (lamelle(F, np.ones_like(F.h), 8, 12, BRUNITO, ROSSO, 3), F.strato(gr(91, 91.5, F.Y), ORO)))
        for v in (1, -1): fregio([np.array([(50 + v * x, y) for x, y in l]) for l in tracciato('M4 46 C16 46 26 36 30 14 C36 22 38 30 36 38 C42 32 46 24 46 14 C52 34 42 54 24 58 L6 58 Z')], [np.array([(50 + v * x, y) for x, y in l]) for l in tracciato('M10 52 C24 52 32 42 34 30 M24 54 C36 52 42 42 44 30')], ORO, [matrice((0, v * 24, 0), (50 - 50 * math.cos(24 * g), 0, 0)), *M], z=30, alt=3.6, bis=3, w=1.4, seme=f'ala{v}', fondo=CUOIO_ROSSO)
        muso(50, 46, 15, ORO, M, z=40, occhi=s.gem, forza=1.4)
    if n == 52:
        for k, a in enumerate(range(-150, 180, 30)):
            q = a * g; h = 26 if abs(a) < 20 else 20 if abs(a) < 80 else 14; T = [matrice(sposta=(0, -3, 32)), matrice((-9, 0, 0)), matrice((0, a, 0), (50, 0, 0)), *M]; fregio(f'M-8 48 L8 48 L5 {30-h*.4} L0 {30-h} L-5 {30-h*.4} Z', None, OSSIDIANA, T, z=2, alt=4, bis=5, bordo=1.6, matbordo=ORO, retro=False, seme=f'co{k}')
        tornio_f(cal, OSSIDIANA, M, rilievo=spicchi(6)); ghiera(s, 46, 56, 36, M, mat=ORO, ell=1); tornio_f(nuca, OSSIDIANA, M, apri=lambda F: aperto(F, 50), rilievo=lambda F: (lamelle(F, np.ones_like(F.h), 14, 13, OSSIDIANA, None, 3.4, punta=.6), F.strato(gr(85, 85.5, F.Y), ORO)))
        for v in (1, -1): pezza([np.array([(50 + v * x, y) for x, y in ((13, 55), (38, 52), (42, 70), (36, 88), (17, 102), (20, 82), (9, 76), (24, 68))])], OSSIDIANA, lambda x, y, h: (x, -y, np.sqrt(np.clip(43**2 - (x - 50) ** 2, 1, None)) * .82 + h), M, alt=3.4, bis=3, bordo=2.2, mb=ORO, orn=[np.array([(50 + v * x, y) for x, y in ((33, 58), (34, 74), (24, 90))])], mo=ORO, wo=1.3, seme=f'ma{v}', passo=.25)
        fregio('M50 50 L56 58 L54 74 L50 84 L46 74 L44 58 Z', None, OSSIDIANA, M, z=36, alt=4, bis=3, bordo=1.5, matbordo=ORO, retro=False)
        rombo(50, 48, 8, s.gem, M, z=39, forza=.9)
    return 1, 1

LAMA52 = metallo('#efe4ff', '#8268b8', '#2a1c4a', .36, .8, 1., met=.55); PIASTRA52 = metallo('#cbb8f0', '#4a3a72', '#181028', .36, .9, 1., met=.5)
def _stivale(n, s, T, f):
    """uno stivale di profilo, gonfiato: gambale, piede, suola, tacco, piastre"""
    c1, c2, o = {1: (CUOIO_CHIARO, CUOIO, FERRO), 10: (CUOIO, CUOIO_NERO, RAME), 20: (CUOIO_NERO, BRONZO, OTTONE_VECCHIO), 32: (CUOIO_NERO, BRUNITO, ORO), 52: (cuoio('#a088b0', '#4a3850', '#1a1220', .42), PIASTRA52, ORO_TONDO)}[n]
    pt = {1: '86 74 Q90 80 88 87', 10: '88 74 Q92 80 90 87', 20: '89 72 Q95 78 92 87', 32: '92 68 Q97 76 92 87', 52: '99 60 Q97 76 90 87'}[n]; su_ = {20: -34, 32: 16, 52: 2}.get(n, 12); sag = f'M28 {su_} L60 {su_-2} C60 {su_*.5+20} 56 40 56 54 Q62 62 74 66 Q84 68 {pt} L27 88 Q24 78 28 62 C30 44 26 {su_*.5+22} 28 {su_} Z'
    if n == 32: sag = 'M30 16 L60 14 C60 28 56 42 56 54 Q64 62 78 64 Q98 65 113 73 Q114 82 102 87 L27 88 Q24 78 28 62 C31 46 28 30 30 16 Z'
    P = np.concatenate(tracciato(sag)); F = Foglio(P[:, 0].min() - 1, P[:, 1].min() - 1, P[:, 0].max() + 1, P[:, 1].max() + 1, .25, f'stiv{n}{f}'); F.sagoma(sag); F.h = np.sqrt(np.clip(1 - (1 - np.clip(F.ds / 16, 0, 1)) ** 2, 0, 1)) * 15; z = zona(F, 1); F.h += np.sin(F.Y * .5 + np.sin(F.X * .12) * 2) * gr(46, 56, F.Y) * gr(74, 66, F.Y) * 1.1 * gr(70, 56, F.X); F.solco(['M56 56 Q46 66 48 86', 'M40 12 Q42 40 36 60'], 1, 1.4); F.strato(1, c1); F.fine(trasf=T, retro=False)
    su = sopra(z, 1); pezza(f'M26 85 L{ {52:93,32:101}.get(n, 91)} 84 L{ {52:93,32:101}.get(n, 91)} 91 L56 91 L54 90 L46 90 L45 95 L26 95 Z', CUOIO_NERO if n != 1 else CUOIO, lambda x, y, h: (x, -y, h + 10), T, alt=4, bis=2, seme='suola', passo=.25)
    if n == 1:
        for y in (24, 38, 52): pezza(f'M26 {y} L60 {y-1} L59 {y+5} L26 {y+6} Z', CUOIO, su, T, alt=2, cuci=1.4, seme=f'cg{y}', passo=.25); fregio(f'M46 {y-2} L56 {y-2} L56 {y+7} L46 {y+7} Z M49 {y+1} L49 {y+4} L53 {y+4} L53 {y+1} Z', None, FERRO, T, z=17, alt=1.8, bis=1.2, retro=False)
        pezza('M25 9 L63 7 L62 17 L26 19 Z', TELA, su, T, alt=3, opera=lambda F: pieghe(F, F.X / 14, 2, 8, 1.6), seme='risv', passo=.25)
    if n == 10:
        r = np.random.default_rng(1); m = 420; x, y = r.uniform(25, 63, m), r.uniform(6, 18, m); pelo(np.c_[x, y, 16 * np.sqrt(np.clip(1.1 - ((x - 44) / 21) ** 2, 0, 1)) + 2], np.c_[(x - 44) / 30, .7 + r.uniform(-.4, .4, m), np.full(m, .7)], 13, PELO_BRUNO, T, spes=1., seme=1)
        for k, (y, d) in enumerate(((34, 0), (46, 1), (58, 4))): pezza(f'M25 {y+2} L{60+d*2} {y-3+d} L{60+d*2} {y+3+d} L25 {y+9} Z', CUOIO_ROSSO, su, T, alt=2, borchie=([(52, y + d + 1)], 2.4), mbo=RAME, seme=f'bd{k}', passo=.25)
        pezza('M70 66 Q86 66 92 80 L90 87 L68 87 Q74 76 70 66 Z', BRUNITO, su, T, alt=2.4, bordo=1.8, mb=RAME, seme='punta', passo=.25)
    if n >= 20:
        bs = dict(alt=2.6, bordo=2.1, mb=o, mo=o, wo=1.4, passo=.25)
        if n == 20:   # gambale altissimo, a tre piastre, con la ginocchiera che svetta
            for k, (a, b) in enumerate(((30, 56), (8, 33), (-14, 11))): pezza(f'M36 {a} L59 {a-3} L56 {b-4} L47 {b+3} L37 {b-2} Z', c2, sopra(z, 1.5 + k), T, orn=[spirale(47, (a + b) / 2, 5, 1.6, 90, 1)], seme=f'sch{k}', **bs)
            pezza('M22 -34 L30 -50 L46 -58 L64 -50 L68 -36 L60 -16 L48 -8 L34 -16 Z', c2, sopra(z, 5), T, seme='gin', **{**bs, 'bordo': 2.8}); rombo(47, -34, 7, s.gem, T, z=22)
            pezza('M70 66 Q86 66 94 80 L91 87 L66 87 Q74 76 70 66 Z', c2, sopra(z, 2), T, seme='pu', **bs)
        if n == 32:   # scarpa d'arme: lame sovrapposte e punta lunga che si alza
            for k, sg in enumerate(('M54 57 L66 63 Q70 74 62 87 L50 87 Q57 72 54 57 Z', 'M65 62 L80 64 Q82 76 76 87 L60 87 Q68 74 65 62 Z', 'M78 62 Q90 63 99 67 Q99 78 92 87 L73 87 Q80 76 78 62 Z', 'M95 65 Q106 66 118 70 Q117 82 104 88 L87 87 Q96 77 95 65 Z')): pezza(sg, c2, sopra(z, 1.4 + k * .8), T, seme=f'pu{k}', **bs)
            pezza('M36 30 L58 26 L56 54 L48 62 L38 52 Z', c2, sopra(z, 2), T, orn=[spirale(47, 42, 5.5, 1.6, 90, 1)], seme='schin', **bs); pezza('M24 14 L40 6 L66 4 L65 20 L52 34 L38 27 L26 25 Z', c2, sopra(z, 4), T, seme='gin', **{**bs, 'bordo': 2.6}); rombo(50, 17, 5.5, s.gem, T, z=22)
        if n == 52:   # cresta di lame dietro il polpaccio, come una pinna
            for k, (y, l) in enumerate(((66, 22), (48, 30), (28, 36), (8, 34))): fregio(f'M34 {y+6} L{26-l*.55} {y-4} L{27-l} {y-l*.75} L{30-l*.25} {y-l*.42} L36 {y-14} Z', [np.array([(31, y - 2), (29 - l * .7, y - l * .5)])], LAMA52, T, z=5 - k, alt=5, bis=4, bordo=2.8, matbordo=ORO_TONDO, retro=False, fondo=ORO, w=1.4, seme=f'pin{k}')
            pezza('M34 28 L58 20 L55 54 L48 66 L36 52 Z', c2, sopra(z, 2), T, orn=['M47 30 L52 40 L47 54 L42 40 Z'], seme='schin', **bs); pezza('M68 64 L86 64 L94 70 L95 80 L90 87 L64 87 Q73 76 68 64 Z', c2, sopra(z, 2), T, seme='pu', **bs); pezza('M55 58 L68 64 Q72 74 64 87 L52 87 Q58 72 55 58 Z', c2, sopra(z, 1.4), T, seme='pu2', **bs)
            pezza('M22 6 L36 -2 L60 -20 L68 4 L64 20 L52 34 L38 24 L24 22 Z', c2, sopra(z, 4), T, seme='gin', **{**bs, 'bordo': 2.4}); rombo(50, 9, 9.5, s.gem, T, z=22, a=1.6)
        pezza('M24 60 L55 57 L55 63 L25 67 Z', CUOIO_ROSSO if n == 32 else s.cuoio2, sopra(z, 3), T, alt=1.6, borchie=([(32, 63.5), (42, 62.5)], 1.8), mbo=o, seme='cv', passo=.25)
def stivali(n):
    s = FASCE[n]; _stivale(n, s, matrice((0, -14, 4), (-34 if n == 20 else -19, 9, -26), .94), 0); _stivale(n, s, matrice((4, -14, 0)), 1); return 1, 1

def bracciali(n):
    s = FASCE[n]; c1, c2, o = {1: (CUOIO_CHIARO, CUOIO, FERRO), 10: (CUOIO, CUOIO_NERO, RAME), 20: (CUOIO_NERO, BRONZO, OTTONE_VECCHIO), 32: (CUOIO_NERO, BRUNITO, ORO), 52: (NERO, OSSIDIANA, ORO)}[n]
    for i, T in enumerate((matrice((8, 24, -20), (24, 7, -26), .9), matrice((8, -20, 16), (-11, -5, 6)))):
        prof = [(-44, 25), (-30, 24), (0, 20), (30, 16.5), (42, 18)]; kw = dict(x=0, ell=.9, passo=.3)
        tornio_f(prof, c1, T, seme=f'br{i}', rilievo=lambda F: (F.__setattr__('h', F.rumore(7, ott=2, sx=3, sy=.7) * .9 + gr(-41, -42, F.Y) * 1.4 + gr(39, 40, F.Y) * 1.4)), **kw); tornio_f([(-42, 22), (40, 15)], tinta('#0c0806', .9), T, x=0, ell=.9, passo=1.)
        z = lambda x, y: np.sqrt(np.clip(np.interp(y, *np.array(prof).T) ** 2 - np.asarray(x) ** 2, 2, None)) * .9
        for y in ((-30, 0, 26) if n < 20 else (-14, 30)): tornio_f([(y - 3.6, np.interp(y, *np.array(prof).T)), (y + 3.6, np.interp(y, *np.array(prof).T))], {1: CUOIO, 10: CUOIO_ROSSO, 32: CUOIO_ROSSO}.get(n, s.cuoio2), T, off=1, rilievo=lambda F: (F.__setattr__('h', np.clip(F.dist(np.pad(np.ones((F.H - 2, F.W), np.float32), ((1, 1), (0, 0)))) / 1.4, 0, 1) * 1.8), F.borchie([(q, F.y.mean()) for q in (-34, -22, 22, 34)], 1.9, mat=o)), **kw)
        if n == 1: pezza('M-14 -38 L14 -38 L11 34 L0 39 L-11 34 Z', CUOIO, sopra(z, 1.6), T, alt=2.6, cuci=2.2, opera=lambda F: F.solco([np.array([(-8, y), (8, y + 9), (0, y + 4)])[:2] for y in range(-28, 24, 12)] + [np.array([(8, y), (-8, y + 9)]) for y in range(-28, 24, 12)], 1.5, 1.6), seme='la', passo=.25)
        if n == 10:
            pezza('M-15 -40 L15 -40 L12 30 L0 38 L-12 30 Z', BRUNITO, sopra(z, 1.6), T, alt=2.8, bordo=2.2, mb=RAME, borchie=([(0, -24), (0, 0), (0, 22)], 2.8), mbo=RAME, seme='pi', passo=.25); r = np.random.default_rng(i); m = 380; a = r.uniform(-2.2, 2.2, m); pelo(np.c_[np.sin(a) * 25, -42 + r.uniform(0, 7, m), np.cos(a) * 23], np.c_[np.sin(a), -.2 + r.uniform(-.5, .6, m), np.cos(a)], 10, PELO_BRUNO, T, spes=1., seme=4)
        if n >= 32:   # come il bracciale di Daniele: cuoio fasciato, tre lame d'acciaio che si coprono, testa di belva o cristallo, cinghie con fibbia, graffi
            q32 = n == 32; AC = metallo('#d8cab8', '#5e554c', '#1e1916', .38, 2.2, 1.2, met=.8) if q32 else PIASTRA52; op = lambda F: (F.__setattr__('h', F.h + np.exp(-(F.X / 2.6) ** 2) * 2.6), F.strato(np.maximum.reduce([F.linee([np.array([(x, y), (x + dx, y + dy)])], .8) for x, y, dx, dy in F.caso.uniform([-13, F.y0 + 4, -9, 3], [13, F.y1 - 6, 9, 10], (7, 4))]) * .8, tinta('#efe2cc', .4, met=.5)))
            for k, sg in enumerate(('M-13 12 L13 12 L15 28 L9 38 L0 46 L-9 38 L-15 28 Z', 'M-15 -6 L15 -6 L17 12 L9 22 L0 27 L-9 22 L-17 12 Z')): pezza(sg, AC, sopra(z, 1.5 + k * 1.6), T, alt=3.2, bis=3, bordo=2.6, mb=ORO_TONDO, opera=op, seme=f'la{k}{n}', passo=.22)
            pezza('M-20 -44 L-13 -57 L-6 -48 L0 -54 L6 -48 L13 -57 L20 -44 L22 -20 L15 -2 L0 8 L-15 -2 L-22 -20 Z' if q32 else 'M-23 -46 L-12 -48 L0 -62 L12 -48 L23 -46 L20 -26 L25 -14 L14 0 L0 9 L-14 0 L-25 -14 L-20 -26 Z', AC, sopra(z, 5), T, alt=3.4, bordo=2.8, mb=ORO_TONDO, seme=f'te{n}', passo=.22, opera=None if q32 else op)
            if q32: muso(0, -24, 20, ORO, T, z=27, occhi=s.gem, forza=1.4)
            else: loto(0, -20, .8, ORO, T, z=28); rombo(0, -25, 10.5, s.gem, T, z=31, a=1.5, forza=.95); [tubo([(v * 17, -12, 16), (v * 29, -20, 18), (v * 35, -38, 20)], (4.2, 3.2, .3), ORO_TONDO, T) for v in (1, -1)]
            for y in (10, 31): zz = float(z(0, y)); pezza(f'M-21 {y-3.6} L21 {y-3.6} L21 {y+3.6} L-21 {y+3.6} Z', CUOIO_ROSSO if q32 else cuoio('#a080d0', '#4c3474', '#180e2c', .42), lambda x, y, h: (x, -y, np.sqrt(np.clip(1.02 - (x / 23) ** 2, .02, 2)) * (zz + 6) + h), T, alt=2, bis=1.6, cuci=1.2, seme=f'ci{y}', passo=.22); fregio(f'M-6 {y-5.4} L6 {y-5.4} L6 {y+5.4} L-6 {y+5.4} Z M-2.8 {y-2.4} L-2.8 {y+2.4} L2.8 {y+2.4} L2.8 {y-2.4} Z', None, ORO_TONDO, T, z=zz + 7.5, alt=2.2, bis=1.6, retro=False)
        if n == 20:
            sg = {20: 'M-15 -46 L0 -52 L15 -46 L16 -10 L11 30 L0 42 L-11 30 L-16 -10 Z', 32: 'M-17 -44 L-8 -54 L0 -48 L8 -54 L17 -44 L18 -16 L13 0 L14 30 L0 44 L-14 30 L-13 0 L-18 -16 Z', 52: 'M-20 -50 L-8 -46 L0 -58 L8 -46 L20 -50 L17 -20 L22 -8 L13 6 L16 28 L0 46 L-16 28 L-13 6 L-22 -8 L-17 -20 Z'}[n]
            pezza(sg, c2, sopra(z, 2), T, alt=3, bordo=2.4, mb=o, mo=o, wo=1.5, orn=[spirale(0, 14, 6, 1.6, 90, 1), 'M0 22 L0 32'] if n < 52 else ['M0 -4 L7 12 L0 32 L-7 12 Z'], seme=f'pl{n}', passo=.25); (muso(0, -26, 17, ORO, T, z=24, occhi=s.gem, corna=False) if n == 32 else rombo(0, -25, 8 if n == 20 else 9, s.gem, T, z=25))
            if n == 52: [tubo([(v * 15, -10, 16), (v * 26, -18, 18), (v * 31, -32, 20)], (3.4, 2.6, .3), ORO, T) for v in (1, -1)]
            if n == 20: [tubo(in3(liscia([(v * 9, y, ) for y in (-40, -30)] + [(v * 12, -8)]), 23), (2, 1.8, .6), OSSO, T) for v in (1, -1)]
    return 1, 1

def cintura(n):
    s = FASCE[n]; T = matrice((30, -16, 0)); c, o = {1: (CUOIO_CHIARO, FERRO), 10: (CUOIO, RAME), 20: (CUOIO_NERO, OTTONE_VECCHIO), 32: (CUOIO_NERO, ORO), 52: (CUOIO_NERO, ORO)}[n]; H = 11 if n < 20 else 12.5
    def ril(F): k = np.pad(np.ones((F.H - 2, F.W), np.float32), ((1, 1), (0, 0))); d = F.dist(k); F.h = np.clip(d / 1.6, 0, 1) * 2.2; b = gr(3, 2.6, d); F.h += b * 1.2; F.strato(b, {1: CUOIO, 10: CUOIO_NERO}.get(n, o)); F.borchie([(x, 0) for x in np.arange(-130, 131, 13.)], 2.6 if n > 1 else 2, mat=o)
    tornio_f([(-H, 44), (H, 44)], c, T, x=0, rilievo=ril, seme=f'ci{n}', ell=.8); tornio_f([(-H, 42), (H, 42)], CUOIO, T, x=0, ell=.8, passo=.6)
    zc = lambda x, y: np.sqrt(np.clip(46**2 - np.asarray(x) ** 2, 4, None)) * .8 + 0 * np.asarray(y)
    if n == 1:
        fregio('M-17 -15 L17 -15 L17 15 L-17 15 Z M-11 -9 L-11 9 L11 9 L11 -9 Z', None, FERRO, T, z=37, alt=4.4, bis=2.6, retro=False); tubo(in3([(-14, 0), (13, 0)], 42), 2.2, FERRO, T); pezza('M16 -8 L44 -6 L50 2 L43 12 L16 9 Z', CUOIO, lambda x, y, h: (x, -y - (x - 16) * .15, 37 - (x - 16) * .3 + h), T, alt=2.4, cuci=2, seme='lin', passo=.25)
    else:
        for v in (1, -1): pezza(f'M{v*16} -13 L{v*30} -11 L{v*35} 0 L{v*30} 11 L{v*16} 13 Z', {10: BRUNITO, 20: BRONZO, 32: BRUNITO, 52: OSSIDIANA}[n], sopra(zc, 3), T, alt=2.6, bordo=2, mb=o, borchie=([(v * 26, 0)], 2.6), mbo=o, seme=f'pc{v}', passo=.25)
        if n >= 20: pezza('M-13 10 L13 10 L15 40 L0 52 L-15 40 Z', {20: VERDE, 32: ROSSO, 52: VIOLA}[n], lambda x, y, h: (x, -y, 34 + h), T, alt=1.8, bordo=2.2, mb=o, orn=[spirale(0, 32, 5.4, 1.6, 90, 1)], mo=o, opera=lambda F: pieghe(F, F.X / 13, n, 6, 2.4), seme='pen', passo=.25)
        if n == 10: fregio('M0 -20 L14 -13 L19 0 L14 13 L0 20 L-14 13 L-19 0 L-14 -13 Z', [spirale(0, 0, 11, 2, 0, 1)], RAME, T, z=38, alt=4.6, bis=4, w=1.8, retro=False); nappa(20, 6, 36, ROSSO, T, z=33, w=5); [tubo(in3(liscia([(-24 - k * 6, 9), (-25 - k * 6, 16), (-28 - k * 6, 24)]), 34 - k * 4), (2.8, 2.4, .3), OSSO, T) for k in range(3)]
        elif n == 52:   # falce doppia con cristallo: niente maschera, si riconosce da lontano
            fregio('M0 -30 L7 -19 L22 -28 C40 -12 38 14 16 28 L0 36 L-16 28 C-38 14 -40 -12 -22 -28 L-7 -19 Z', None, OSSIDIANA, T, z=37, alt=5, bis=4, bordo=2.6, matbordo=ORO, retro=False); fregio('M0 26 C-20 22 -28 2 -17 -14 C-16 2 -10 10 0 12 C10 10 16 2 17 -14 C28 2 20 22 0 26 Z', None, ORO, T, z=42, alt=4, bis=3.4, retro=False); rombo(0, -4, 11, s.gem, T, z=44, a=1.5, forza=.9); [rombo(v * 26, 0, 4.4, s.gem, T, z=41, a=1.4, forza=.7) for v in (1, -1)]
        else: muso(0, 1, {20: 24, 32: 27, 52: 27}[n], {20: OSSO}.get(n, ORO), T, z=36, occhi=s.gem, forza=1.3)
    return 1, 1

def collana(n):
    s = FASCE[n]; T = matrice((6, -10, 0)); U = liscia([(-34, -46), (-41, -26), (-34, -4), (-16, 12), (0, 17), (16, 12), (34, -4), (41, -26), (34, -46)], passi=20); d = np.r_[0, np.cumsum(np.hypot(*np.diff(U, axis=0).T))]; pu = lambda t: np.array([np.interp(t * d[-1], d, U[:, 0]), np.interp(t * d[-1], d, U[:, 1])])
    if n in (1, 10):   # cordino con perline o denti
        tubo(in3(U), 2., CUOIO if n == 1 else CUOIO_NERO, T); N = 17
        for k in range(N):
            x, y = pu((k + .5) / N)
            if n == 1: cabochon(x, y, 5.2 if k % 2 else 4.2, '#8a5830' if k % 2 else '#c8b088', T, z=-1, forza=.06, ell=1); cabochon(x, y, .1, '#000000', T) if 0 else None
            elif abs(k - 8) > 1: a = (k - 8) / 8; tubo([(x, y - 2, 1), (x + a * 3, y + 6, 3), (x + a * 8, y + 14, 2)], (3.4, 2.8, .4), OSSO, T); ghiera(s, 0, 1, 1, T) if 0 else tornito([(y - 4, 3), (y + 1, 3.6)], RAME, T, x)
    else:
        L = int(d[-1] / 6)
        for k in range(L):
            x, y = pu((k + .5) / L); x2, y2 = pu((k + .7) / L); an = math.degrees(math.atan2(y2 - y, x2 - x)); anello(0, 0, 5, 1.8, ORO_TONDO, [matrice((68 if k % 2 else 12, 0, 0)), matrice((0, 0, -an), (x, -y, 0)), T], ell=.72)
    c = G5[n]; T = [matrice(scala=1.32, sposta=(0, 6, 1)), T]
    if n == 1: fregio('M0 14 L13 24 L10 42 L0 50 L-10 42 L-13 24 Z', [spirale(0, 32, 7, 1.7, 0, 1)], FERRO, T, z=2, alt=4, bis=3, w=1.8); cabochon(0, 32, 5.4, c, T, z=5)
    if n == 10: rombo(0, 30, 11, c, T, z=2, a=1.6, forza=.8); anello(0, 30, 14, 2.4, RAME, T, z=1, ell=1.3); tubo([(-13, 14, 0), (0, 10, 2), (13, 14, 0)], 3, RAME, T)
    if n == 20: fregio('M0 10 C18 12 24 28 18 40 C12 50 4 50 0 56 C-4 50 -12 50 -18 40 C-24 28 -18 12 0 10 Z', [spirale(11, 24, 5, 1.4, 180, -1), spirale(-11, 24, 5, 1.4, 0, 1)], OTTONE_VECCHIO, T, z=0, alt=4, bis=3.4, w=1.6); cabochon(0, 33, 9.5, c, T, z=3, forza=.8)
    if n == 32: loto(0, 33, 1.18, ORO, T, z=0, alt=5); rombo(0, 28, 10.5, c, T, z=4, a=1.4, forza=.8); [rombo(v * 17, 38, 3.6, c, T, z=4) for v in (1, -1)]
    if n == 52: fregio('M0 58 C-26 54 -36 28 -20 6 C-20 26 -12 36 0 38 C12 36 20 26 20 6 C36 28 26 54 0 58 Z', ['M0 51 C-18 48 -26 34 -24 22', 'M0 51 C18 48 26 34 24 22'], OSSIDIANA, T, z=0, alt=5, bis=4, bordo=1.8, matbordo=ORO, fondo=ORO, w=1.5); rombo(0, 20, 9.5, c, T, z=2, a=1.7, forza=.9)
    return 1, 1

def orecchini(n):
    s = FASCE[n]; o = {1: FERRO, 10: RAME, 20: OTTONE_VECCHIO}.get(n, ORO_TONDO); c = G5[n]
    for i, (x, y) in enumerate(((-21, -3), (21, 5))):
        T = [matrice((4, -16 if i else 14, 0)), matrice((0, 0, 0), (x, -y, 0))]; tubo(in3(liscia([(-1, -26), (6, -33), (4, -43), (-5, -44), (-9, -35)], passi=12)), (1.7, 1.7, 1.2), o, T)
        if n == 1: anello(0, -10, 14, 3.4, o, T); cabochon(0, 14, 8.6, c, T, z=-2, forza=.7); tornito([(3, 2), (7, 4.4)], o, T, 0)
        if n == 10: anello(0, -14, 10, 2.2, o, T); [(tubo([(k * 7, -6 + abs(k) * -2, 2), (k * 8, 8, 3), (k * 11, 26 - abs(k) * 8, 2)], (3.6, 3.2, .4), OSSO, T), tornito([(-7 - abs(k) * 2, 2.6), (-1, 4)], RAME, T, k * 7, z=2)) for k in (-1, 0, 1)]; cabochon(0, -14, 6, c, T, z=0)
        if n == 20: fregio('M0 -28 C16 -26 20 -8 12 2 L0 8 L-12 2 C-20 -8 -16 -26 0 -28 Z', None, BRONZO, T, alt=3.6, bis=3, bordo=2, matbordo=OTTONE); cabochon(0, -11, 7.4, c, T, z=3); [sonaglio(k * 9, 4 - abs(k) * 4, 5.4, OTTONE, T, z=0) for k in (-1, 0, 1)]
        if n == 32: fregio('M0 -30 L8 -18 L20 -20 L14 -6 L0 4 L-14 -6 L-20 -20 L-8 -18 Z', None, ORO, T, alt=4, bis=3.4); rombo(0, -14, 5.4, c, T, z=4); rombo(0, 18, 9.5, c, T, z=0, a=1.7); tornito([(1, 2), (6, 5)], ORO, T, 0); [tubo([(k * 12, -6, 0), (k * 12, 10, 0)], .9, ORO, T) for k in (-1, 1)]; [rombo(k * 12, 14, 4, c, T) for k in (-1, 1)]
        if n == 52: fregio('M0 14 C-18 10 -22 -12 -12 -28 C-12 -14 -8 -6 0 -4 C8 -6 12 -14 12 -28 C22 -12 18 10 0 14 Z', None, OSSIDIANA, T, alt=4, bis=3.4, bordo=1.9, matbordo=ORO); rombo(0, -16, 6, c, T, z=1, a=1.6, forza=.9); tornito([(12, 2), (17, 4.6)], ORO, T, 0); rombo(0, 30, 8, c, T, a=1.8, forza=.9)
    return 1, 1

# ------------------------------------------------------------------ 2 x 2
def scudo(n):
    s = FASCE[n]; T = [matrice(sposta=(-100, 100, 0)), matrice((6, -22, {1: 0, 10: 6}.get(n, 0)))]; cup = lambda R, k: (lambda x, y: np.sqrt(np.clip(1 - ((x - 100) / R) ** 2 - ((y - 100) / R) ** 2, 0, 1)) * k)
    if n == 1:   # tondo, assi di legno, bordo e umbone di ferro
        F = Foglio(8, 8, 192, 192, .35, 'scu'); d = np.hypot(F.X - 100, F.Y - 100); an = np.arctan2(F.Y - 100, F.X - 100); F.sagoma(gr(90.2, 89.8, d + np.sin(an * 9) * .5)); F.strato(1, LEGNO); q = ((F.X - 100) / 21 + .5) % 1; F.h = 3 - np.exp(-(np.minimum(q, 1 - q) / .05) ** 2) * 2.6 + F.rumore(3, sx=1, sy=12) * .8; b = gr(78, 78.6, d); F.h += b * (2 + np.sin(np.clip((d - 78) / 12, 0, 1) * math.pi) * 2.6); F.strato(b, FERRO)
        for y in (62, 138): k = gr(6.6, 6.1, np.abs(F.Y - y)) * (d < 79); F.h += k * 2; F.strato(k, FERRO)
        u = gr(33, 32.4, d); F.h = F.h * (1 - u) + u * (4 + np.sqrt(np.clip(1 - (d / 24) ** 2, 0, 1)) * 17 + gr(24, 26, d) * 2); F.strato(u, FERRO); F.borchie([(100 + math.cos(a) * r, 100 + math.sin(a) * r) for r, m in ((84, 16), (28.6, 8)) for a in np.linspace(0, 2 * math.pi, m, endpoint=False)], 3.2, mat=FILO); F.borchie([(x, y) for y in (62, 138) for x in (52, 76, 124, 148)], 2.8, mat=FILO); F.fine(sopra(cup(110, 34)), trasf=T)
    if n == 10:   # pelle tesa su telaio, zanne sul bordo
        sg = 'M100 8 C130 10 160 24 172 48 C180 84 172 130 150 162 Q126 188 100 194 Q74 188 50 162 C28 130 20 84 28 48 C40 24 70 10 100 8 Z'; pezza(sg, CUOIO, sopra(cup(130, 44)), T, alt=5, bis=8, bordo=9, mb=CUOIO_NERO, cuci=11, opera=lambda F: (F.solco(['M100 20 L100 180', 'M36 76 Q100 92 164 76', 'M42 140 Q100 122 158 140'], 1.6, 2)), borchie=([(100 + v * x, y) for v in (1, -1) for x, y in ((26, 13), (54, 26), (70, 48), (74, 78), (70, 112), (58, 143), (36, 171))], 3.6), mbo=RAME, seme='sc10', passo=.35)
        for v in (1, -1): pezza(lato('M100 40 L118 58 L112 92 L126 118 L108 152 L100 170 Z', v), CUOIO_ROSSO, sopra(cup(130, 44), 5), T, alt=3, bordo=2.6, mb=RAME, seme=f'em{v}')
        muso(100, 98, 36, RAME, T, z=53, occhi=G5[10]); [tubo([(100 + v * (66 - k * k * 1.6), 44 + k * 26, 30), (100 + v * (84 - k * k * 1.6), 46 + k * 26, 30), (100 + v * (97 - k * k * 1.6), 38 + k * 26, 32)], (5, 4, .4), OSSO, T) for v in (1, -1) for k in range(4)]
        for k, a in enumerate((-16, 0, 16)): penna(100 + (k - 1) * 16, 168, 40, a, (AVORIO, ROSSO, AVORIO)[k], T, z=28, w=7)
    if n == 20:
        F = Foglio(6, 6, 194, 194, .35, 'sc20'); d = np.hypot(F.X - 100, F.Y - 100); an = np.arctan2(F.Y - 100, F.X - 100); F.sagoma(gr(90.6, 90.2, d)); F.strato(1, BRONZO); F.h = 3 + sum(np.exp(-((d - r) / 1.8) ** 2) * 2.6 for r in (36, 40, 66, 70, 87.6)); o = F.cordone([spirale(100 + math.cos(a) * 53, 100 + math.sin(a) * 53, 11, 1.8, math.degrees(a), 1) for a in np.linspace(0, 2 * math.pi, 8, endpoint=False)], 2.4, 2.2); F.strato(gr(.3, .7, o), OTTONE); o = F.cordone([np.array([(100 + math.cos(a + e) * r, 100 + math.sin(a + e) * r) for e, r in ((0, 73), (.1, 85), (.2, 73))]) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)], 1.6, 1.5); F.strato(gr(.3, .7, o), OSSO); F.fine(sopra(cup(118, 40)), trasf=T)
        for a in range(45, 360, 90): c_, s_ = math.cos(a * g), math.sin(a * g); tubo([(100 + c_ * 78, 100 + s_ * 78, 26), (100 + c_ * 92, 100 + s_ * 92, 22), (100 + c_ * 108, 100 + s_ * 104, 24)], (6, 5, .5), OSSO, T)
        muso(100, 100, 34, OSSO, T, z=42, occhi=G5[20], forza=1.2)
    if n == 32:   # nuvola a otto lobi, alta e tonda, lacca e metallo: niente stemma
        a = np.linspace(0, 2 * math.pi, 361); q = .9 + .1 * np.abs(np.cos(a * 4)) ** .55; sg = [np.stack([100 + np.sin(a) * 86 * q, 98 - np.cos(a) * 95 * q], 1)]; L = [(100 + math.sin(x) * 62, 98 - math.cos(x) * 70, x) for x in np.linspace(0, 2 * math.pi, 9)[:-1]]
        [nappa(100 + v * 30, 180, 40, ROSSO, T, z=8, nodo=ORO, w=6, seme=f'ns{v}') for v in (1, -1)]
        pezza(sg, BRUNITO, sopra(cup(140, 50)), T, alt=5, bis=9, bordo=7, mb=ORO, orn=[spirale(x, y, 11.5, 1.8, math.degrees(e), 1 if x >= 100 else -1) for x, y, e in L], mo=ORO, wo=2.4, seme='sc32', passo=.35)
        F = Foglio(40, 36, 160, 160, .35, 'cuore32'); d = np.hypot(F.X - 100, (F.Y - 98) * .94); F.sagoma(gr(52.2, 51.8, d)); F.strato(1, CUOIO_ROSSO); F.h = 2.4 + sum(np.exp(-((d - x) / 1.7) ** 2) * 2.8 for x in (44.5, 50)); F.strato(gr(42.4, 43, d), ORO); F.borchie([(100 + math.cos(x) * 47.2, 98 + math.sin(x) * 47.2 / .94) for x in np.linspace(0, 2 * math.pi, 25)[:-1]], 1.7, mat=BRUNITO); F.fine(sopra(cup(140, 50), 5), trasf=T)
        muso(100, 97, 43, ORO, T, z=52, occhi=s.gem, forza=1.2)
    if n == 52:   # la luna che regge il loto d'ametista: falce larga, disco scuro, tre schegge sotto
        c1, c2 = (100, 108), (100, 82); a = np.radians(np.linspace(-38, 218, 200)); out = np.stack([c1[0] + np.cos(a) * 90, c1[1] + np.sin(a) * 90], 1); p0, p1 = out[-1], out[0]; R = 72.; a2 = np.arctan2([p0[1] - c2[1], p1[1] - c2[1]], [p0[0] - c2[0], p1[0] - c2[0]]); e = np.linspace(a2[0] % (2 * math.pi), a2[1] % (2 * math.pi), 200) if a2[0] % (2 * math.pi) > a2[1] % (2 * math.pi) else np.linspace(a2[0] % (2 * math.pi), a2[1] % (2 * math.pi) - 2 * math.pi, 200); inn = np.stack([c2[0] + np.cos(e) * R, c2[1] + np.sin(e) * R], 1); inn[0], inn[-1] = p0, p1
        AME = metallo('#d8c8f4', '#5a4684', '#1a1230', .34, .9, .9, met=.7); disco = np.radians(np.linspace(0, 360, 181)); F = pezza([np.stack([100 + np.cos(disco) * 71, 84 + np.sin(disco) * 71], 1)], OSSIDIANA, sopra(cup(140, 46)), T, alt=5, bis=9, bordo=4.6, mb=ORO, seme='sc52', passo=.35, orn=[np.stack([100 + np.cos(disco) * 53, 84 + np.sin(disco) * 53], 1)] + [spirale(100 + math.cos(x) * 61, 84 + math.sin(x) * 61, 4.6, 1.3, math.degrees(x), 1) for x in np.radians(np.arange(195, 346, 25))], mo=ORO, wo=1.8)
        pezza([np.vstack([out, inn])], AME, sopra(cup(140, 46), 6), T, alt=8, bis=13, bordo=3.6, mb=ORO, seme='falce', passo=.35, orn=[spirale(100 + v * 46, 160, 8, 1.7, 90, v) for v in (1, -1)] + [spirale(100 + v * 67, 136, 5, 1.5, 90, v) for v in (1, -1)], mo=ORO, wo=1.8)
        loto(100, 82, 2.1, ORO, T, z=48, alt=7); loto(100, 88, 1.25, ORO_TONDO, T, z=55, alt=5); rombo(100, 73, 17, s.gem, T, z=58, forza=.9, a=1.35)
        for x, y, q in ((100, 176, 9), (72, 171, 5.5), (128, 171, 5.5)): rombo(x, y, q, s.gem, T, z=36, a=1.6, forza=.85)
    return 2, 2

def dardo(x, y, a, l, M, z, s, penne, k=1.):
    Q = [matrice((0, 0, a), (x, -y, z)), *M]; tubo([(0, 0, 0), (0, -l, 0)], 1.7 * k, LEGNO, Q)
    for v, ry in ((1, 20), (-1, -20), (1, 80)): fregio([np.array([(v * a_, b_) for a_, b_ in ((1, -l + 3), (8.5 * k, -l - 1), (8.5 * k, -l + 18), (1, -l + 28))])], [np.array([(v * 2, -l + 6 + q), (v * 7.6 * k, -l + 2 + q)]) for q in (3, 8, 13, 18)], penne, [matrice((0, ry, 0)), *Q], alt=.8, bis=.6, w=.5, fondo=None, seme=f'pe{x}{v}{ry}')
    tornito([(-l - 3, 1.2), (-l, 2.6), (-l + 3, 2.2)], s.orn, Q, 0)
def faretra(n):
    s = FASCE[n]; T = [matrice(sposta=(0, 100, 0)), matrice((10, -18, -37))]; c, o = {1: (CUOIO_CHIARO, CUOIO), 10: (CUOIO, RAME), 20: (CUOIO_NERO, OTTONE_VECCHIO), 32: (CUOIO_NERO, ORO), 52: (NERO, ORO)}[n]
    pz = {1: TELA, 10: ROSSO, 20: AVORIO, 32: ROSSO, 52: VIOLA}[n]
    # tracolla dietro
    B = liscia([(20, 66), (62, 60), (78, 100), (64, 160), (22, 186)], passi=16); pezza([np.vstack([B + [0, -5], (B + [3, 6])[::-1]])], s.cuoio2 if n > 1 else CUOIO, lambda x, y, h: (x, -y, -16 + h), T, alt=2.4, bordo=1.6, mb=o, seme='trac')
    for k, (x, a, l, z) in enumerate(((-16, 9, 62, -8), (15, -10, 60, -6), (-3, 3, 70, -10), (-22, 13, 48, 6), (20, -12, 50, 6), (6, -4, 58, 8), (-8, 5, 54, 10))): dardo(x, 62, a, l, T, z, s, pz if k % 2 else {1: SABBIA, 10: AVORIO, 20: VERDE, 32: BLU, 52: NERO}[n], 1.25)
    prof = {1: [(56, 32), (90, 30), (170, 25), (186, 22), (192, 6)], 10: [(56, 33), (90, 30), (170, 26), (188, 24), (194, 8)], 20: [(56, 34), (80, 29), (150, 30), (180, 24), (196, 10)], 32: [(54, 38), (70, 31), (120, 30), (172, 26), (190, 16), (202, 2)], 52: [(52, 38), (70, 30), (130, 32), (176, 24), (206, 1)]}[n]
    def corpo_(F):
        F.h += F.rumore(12, ott=2) * .6
        if n == 1: F.solco([np.array([(x, 60), (x, 190)]) for x in (-60, 60)], 1.2, 1.6); F.strato(gr(.3, .7, F.cordone([np.array([(-6, y), (6, y + 9)]) for y in range(84, 164, 12)] + [np.array([(6, y), (-6, y + 9)]) for y in range(84, 164, 12)], 1.8, 1.4)), TELA)
        if n == 10: lamelle(F, gr(82, 84, F.Y) * gr(168, 166, F.Y), 14, 13, CUOIO, None, 3.4, punta=.5)
        if n == 20: F.strato(gr(.3, .7, F.cordone([spirale(x, y, 9, 1.8, 90, 1) for x in (-46, 0, 46) for y in (100, 126, 152)], 2, 1.7)), OSSO)
        if n == 32: F.strato(gr(.3, .7, F.cordone(treccia_y(0, 84, 164, 9, 40) + treccia_y(56, 84, 164, 8, 40) + treccia_y(-56, 84, 164, 8, 40), 2, 1.7)), ORO)
        if n == 52: lamelle(F, gr(82, 84, F.Y) * gr(172, 170, F.Y), 17, 16, OSSIDIANA, None, 4, punta=.7)
    from armi import treccia
    global treccia_y
    treccia_y = lambda x, a, b, amp, p: treccia(lambda y: x + 0 * np.asarray(y, float), a, b, lambda y: amp + 0 * np.asarray(y, float), p)
    tornio_f(prof, c, T, x=0, ell=.8, rilievo=corpo_, seme=f'fa{n}'); tornio_f([(56, prof[0][1] - 3), (64, prof[0][1] - 4)], tinta('#0c0806', .9), T, x=0, ell=.8)
    for y in ((58, 80, 172) if n > 1 else (58, 176)): r = float(np.interp(y, *np.array(prof).T)); tornio_f([(y - 5, r + 1), (y + 5, r + 1)], o if n > 1 else CUOIO, T, x=0, ell=.8, rilievo=lambda F: (F.__setattr__('h', np.clip(F.dist(np.pad(np.ones((F.H - 2, F.W), np.float32), ((1, 1), (0, 0)))) / 2, 0, 1) * 2.6), F.borchie([(x, F.y.mean()) for x in np.arange(-80, 81, 16.)], 2.2, mat=o if n > 1 else FERRO)), seme=f'fg{y}')
    if n == 10: r = np.random.default_rng(1); m = 700; a = r.uniform(-1.9, 1.9, m); pelo(np.c_[np.sin(a) * 34, 54 + r.uniform(0, 14, m), np.cos(a) * 28], np.c_[np.sin(a), .4 + r.uniform(-.5, .5, m), np.cos(a)], 15, PELO_BRUNO, T, spes=1.2, seme=4); nappa(18, 84, 46, ROSSO, T, z=25, w=6)
    if n == 1: borsello(0, 108, T, lambda x, y: np.sqrt(np.clip(30**2 - np.asarray(x) ** 2, 1, None)) * .8, CUOIO, 1.5, off=1)
    if n == 20: muso(0, 80, 21, OSSO, T, z=22, occhi=G5[20], forza=1.2); [tubo(in3(liscia([(k * 8, 186), (k * 9, 196), (k * 11, 208)]), 14), (3, 2.6, .4), OSSO, T) for k in (-1, 0, 1)]
    if n == 32: muso(0, 80, 26, ORO, T, z=24, occhi=s.gem, forza=1.3); nappa(26, 86, 50, ROSSO, T, z=20, w=6, nodo=ORO)
    if n == 52: fregio('M0 56 L12 74 L30 70 L20 88 L10 96 L0 118 L-10 96 L-20 88 L-30 70 L-12 74 Z', None, ORO, T, z=24, alt=5, bis=4, retro=False); rombo(0, 84, 9, s.gem, T, z=28)
    return 2, 2

def sfera(x, y, r, c, M, forza=1., z=0, vene=1., nucleo=None):
    a = lin(c)
    def m(F): n = F.rumore(r * .9, ott=4); n2 = F.rumore(r * .5, ott=4); k = np.exp(-(n / .1) ** 2) * vene; q = np.clip(.3 + n2 * .6, 0, 1); return misto(np.broadcast_to(a * .05, F.h.shape + (3,)), a, q * .5), 0., .08, a[None, None] * (forza * (q ** 2 * .7 + k * 1.6))[..., None] + (k ** 3 * .5 * forza)[..., None]
    t = np.linspace(0, math.pi, 40); tornito([(y - math.cos(q) * r, max(math.sin(q) * r, .05)) for q in t], m, M, x, z=z, seme=f'sf{c}{x}', passo=.35)
    F = foglio_tondo(r, 0, math.pi * r, .8, 'vs'); F.strato(1, tinta('#ffffff', var=0)); C, A, E = F._dipingi(); q = F.Y / r; R = r * 1.04; P = np.stack([x + np.sin(F.A) * np.sin(q) * R, -(y - np.cos(q) * R), z + np.cos(F.A) * np.sin(q) * R], -1); maglia(P, F.sag > .5, np.ones_like(C), A, E, M, mat='vetro')
def catalizzatore(n):
    s = FASCE[n]; T = [matrice(sposta=(-100, 100, 0)), matrice((12, -12, 0))]; c = {1: '#38c8a0', 10: '#f08a28', 20: '#28d098', 32: '#ff3a18', 52: '#7a2cf0'}[n]
    if n == 1:   # radici che stringono una pietra viva
        sfera(100, 82, 50, c, T, .9)
        for k, a in enumerate(np.linspace(0, 360, 7, endpoint=False)): q = a * g; f = 1 + .15 * math.sin(k * 2.3); R = lambda r, y: (100 + math.sin(q + (110 - y) * .006) * r, y, math.cos(q + (110 - y) * .006) * r); tubo([R(16, 184), R(24, 164), R(46, 138), R(58, 104), R(55 * f, 70), R(38, 40 + k % 3 * 6)], (9, 8, 7, 6, 4.6, 1), LEGNO, T, rilievo=_legno_vivo, seme=f'ra{k}')
        tornito([(160, 18), (176, 26), (190, 34), (196, 30)], LEGNO, T, 100, rilievo=lambda F: _legno_vivo(F, 0)); treccia3([(100 + math.sin(a) * 26, 168, math.cos(a) * 26) for a in np.linspace(0, 2 * math.pi, 40)], 4, TELA, T); nappa(124, 166, 34, ROSSO, T, z=22, w=5)
    if n == 10:   # talismano di corna e piume
        for v in (1, -1): Q = lambda l: [(100 + v * x, y, z) for x, y, z in liscia(l, passi=14)]; tubo(Q([(4, 160, 0), (34, 146, 0), (62, 110, 0), (70, 66, 0), (52, 20, 4)]), (11, 10, 8, 6, 1), OSSO, T, rilievo=_legno_vivo); tubo(Q([(62, 108, 0), (84, 96, 2), (94, 72, 4)]), (7, 5, .8), OSSO, T); tubo(Q([(69, 74, 0), (86, 56, 2), (88, 34, 4)]), (6, 4, .8), OSSO, T)
        sfera(100, 86, 38, c, T, .8); anello(100, 86, 42, 4.4, RAME, T, z=0); [tubo([(100 + v * 40, 86, 0), (100 + v * 66, 92, 0)], 2.4, CUOIO_NERO, T) for v in (1, -1)]; tubo([(100, 44, 0), (100, 20, 0)], 2, CUOIO_NERO, T) if 0 else None
        presa(s, 140, 182, 13, T, x=100, stile='spira', mat1=ROSSO); tornito([(180, 13), (188, 15), (196, 10), (200, 1)], RAME, T, 100); [penna(100 + k * 14, 150, 48, k * 22, (AVORIO, ROSSO)[k % 2], T, z=16, w=8) for k in (-2, -1, 1, 2)]
    if n == 20:   # braciere di bronzo a tre piedi con fiamma di giada
        tornito([(92, 60), (98, 64), (104, 58), (118, 56), (146, 44), (160, 26), (164, 6)], BRONZO, T, 100, rilievo=lambda F: (F.strato(gr(.3, .7, F.cordone([spirale(x, 124, 11, 1.8, 90, 1) for x in np.arange(-180, 181, 36.)], 2.6, 2.2)), OTTONE), F.strato(gr(103, 101, F.Y), OTTONE_VECCHIO)))
        for a in (0, 120, 240): q = (a + 25) * g; d = lambda r: (100 + math.sin(q) * r, math.cos(q) * r); tubo(liscia([(d(36)[0], 136, d(36)[1]), (d(58)[0], 154, d(58)[1]), (d(50)[0], 178, d(50)[1]), (d(60)[0], 198, d(60)[1])], passi=14), (10, 9, 6.5, 8), BRONZO, T)
        for v in (1, -1): anello(100 + v * 66, 112, 13, 3.6, OSSO, T, z=0)
        muso(100, 128, 24, OSSO, T, z=48, occhi=c, forza=1.4); fiamme(0, 8, 6, .8, ((.0, .25, .12), (.02, .75, .38), (.16, 1., .55)), 6); aggiungi(np.array([[-.02, 80, 0], [.02, 80, 0], [0, 80.02, 0]]), np.array([[0, 1, 2]]), np.zeros((3, 3)), np.array([0, 1., 0]), np.zeros((3, 3))); tornito([(94, 57), (96, 1)], BRACE, T, 100) if 0 else None
    if n == 32:   # loto d'oro con la perla di fuoco
        for giro_, m, l, ap, z in ((0, 8, 74, 60, 0), (1, 8, 78, 36, 0), (2, 6, 66, 18, 0)):
            for k in range(m): Q = [matrice(sposta=(0, 0, 22 - giro_ * 5)), matrice((ap, 0, 0)), matrice((0, k * 360 / m + giro_ * 22, 0), (100, -150 + giro_ * 2, 0)), *T]; fregio(f'M-10 0 C-30 {-l*.4} -20 {-l*.8} 0 {-l} C20 {-l*.8} 30 {-l*.4} 10 0 Z', [f'M0 -8 L0 {-l*.8}'] if giro_ < 2 else None, (CUOIO_ROSSO, ORO, ORO)[giro_], Q, alt=2.6, bis=4, w=1.8, bordo=2.4, matbordo=ORO, seme=f'lo{giro_}', passo=.45)
        sfera(100, 78, 40, c, T, 1.); tornito([(150, 24), (160, 16), (168, 20), (180, 34), (190, 44), (196, 42)], ORO, T, 100, rilievo=lambda F: F.solco([np.array([(x, 176), (x, 192)]) for x in np.arange(-130, 131, 10.)], 2, 1.6)); nappa(134, 158, 36, ROSSO, T, z=26, w=6, nodo=ORO); nappa(66, 158, 36, ROSSO, T, z=26, w=6, nodo=ORO, seme='q')
    if n == 52:   # sfera armillare d'ossidiana
        sfera(100, 88, 40, c, T, 1.1); 
        for a, b, r in ((70, 20, 74), (62, -40, 66), (8, 0, 58)): Q = [matrice(sposta=(-100, 88, 0)), matrice((a, 0, b)), matrice(sposta=(100, -88, 0)), *T]; anello(100, 88, r, 3.6, ORO_TONDO, Q, ell=1.); [rombo(100 + math.cos(k) * r, 88 + math.sin(k) * r, 5, c, Q, z=2, forza=.9) for k in np.linspace(0, 2 * math.pi, 4, endpoint=False)]
        fregio('M100 196 C60 192 24 160 26 112 C40 140 66 152 100 154 C134 152 160 140 174 112 C176 160 140 192 100 196 Z', [spirale(64, 164, 8, 1.6, 0, 1), spirale(136, 164, 8, 1.6, 180, -1), 'M78 170 Q100 180 122 170'], OSSIDIANA, T, z=0, alt=10, bis=8, bordo=3, matbordo=ORO, fondo=ORO, w=2.4); rombo(100, 160, 10, c, T, z=10)
        for x, y, r in ((40, 34, 5), (160, 30, 6), (100, 6, 5)): rombo(x, y, r, c, T, a=1.8, forza=1.1)
    return 2, 2
FORME = {**{f'{k}_umbrar': (f, [32], {}) for k, f in (('elmo', elmo), ('stivali', stivali), ('scudo', scudo))}, 'elmo': (elmo, T5, {}), 'stivali': (stivali, T5, {}), 'bracciali': (bracciali, T5, {}), 'cintura': (cintura, T5, {}), 'collana': (collana, T5, {}), 'orecchini': (orecchini, T5, {}), 'scudo': (scudo, T5, {}), 'faretra': (faretra, T5, {}), 'catalizzatore': (catalizzatore, T5, {'alone': .4, 'fuoco': [20]})}
