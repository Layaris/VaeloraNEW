"""Anello del Giuramento, Sale dell'Espiazione, Mantello del Viandante Senza Nome (docs/11.6): una forma per oggetto, con il nome uguale al suo id."""
from accessori import *
from oggetti import _cristallo
from ricerche import acceso, OROCHIARO

def anello_del_giuramento():   # fascia d'oro larga con una crepa di luce: è fatto per spezzarsi al posto di qualcos'altro
    M = matrice((0, 0, -14)); T = [matrice((62, 0, 0), (0, -8, 0)), M]
    def fascia(F):
        F.h += np.exp(-((np.abs(F.Y) - 11.4) / 1.7) ** 2) * 2.2 + F.rumore(9, ott=2) * .3; q = F.A * 34
        F.strato(gr(.3, .8, F.cordone([gira2([spirale(x, 0, 4.6, 1.5, 90, 1)], 0)[0] for x in np.arange(-96, 97, 16.)], 1.5, 1.3)), OROCHIARO)
        cr = [np.array([(x + dx, y) for dx, y in ((0, -15), (3.4, -9), (-2.6, -3), (3.2, 4), (-1.6, 9), (2, 15))]) for x in (-28, 25)]; m = F.linee(cr, 1.7); F.h -= F.sfoca(m, .3) * 2.4; F.strato(m, acceso('#ff4a20', 3))
    tornito([(-14, 33), (-12, 34.8), (12, 34.8), (14, 33)], ORO_TONDO, T, 0, rilievo=fascia, passo=.25); tornito([(14, 33), (13, 30), (-13, 30), (-14, 33)], ORO, T, 0, seme='dentro')
    # il castone: due mani d'oro stilizzate, quattro griffe, attorno a una pietra rossa
    B = [matrice((14, 0, 0), (0, 27, 13)), M]; tornito([(-3, 17), (2, 18.6), (6, 16), (8, 11)], ORO_TONDO, [matrice((90, 0, 0)), *B], 0, rilievo=lambda F: F.__setattr__('h', np.abs(np.sin(F.A * 8)) * 1.2)); cabochon(0, 0, 13.4, '#e01c14', B, z=5, forza=1.25, ell=1.12)
    for a in (45, 135, 225, 315): x, y = math.cos(a * g), math.sin(a * g); tubo(liscia([(x * 18, y * 18, 0), (x * 17, y * 17, 8), (x * 12, y * 12, 13)], passi=8), (3.2, 2.8, 1.6), OROCHIARO, B, passo=.25)
    return 1, 1

def sale_dell_espiazione():   # coppa bassa di pietra scura colma di cristalli bianchi, con un nastro e la cera spezzata
    M = matrice((24, -16, 0)); prof = [(2, 36), (5, 38), (12, 36), (22, 28), (30, 17), (33, 13), (37, 19), (41, 20)]
    tornito(prof, sasso('#8d8a96', '#3f3c48', '#16141c', .5), M, 0, rilievo=lambda F: (F.__setattr__('h', F.rumore(7, ott=3) * .5), F.strato(gr(.3, .7, F.cordone([np.array([(x, 9), (x + 6.2, 14), (x + 12.4, 9)]) for x in np.arange(-118, 118, 12.4)], 1.5, 1.2)), ORO_TONDO)))
    tornito([(1.4, 34), (.4, 36.4), (3.4, 39.2), (6, 37)], ORO_TONDO, M, 0, seme='orlo')
    F = Foglio(-35, -35, 35, 35, .3, 'sale'); d = np.hypot(F.X, F.Y); F.sagoma(gr(34.6, 34, d)); F.h = 27 * np.clip(1 - d / 35, 0, 1) ** .9 + F.rumore(5, ott=4) * 2.6 + F.rumore(1., ott=2) * 1.1; F.strato(1, sasso('#ffffff', '#dfe4f0', '#8f9ab8', .4)); F.fine(lambda x, y, h: (x, h - 3, y), trasf=M); r = np.random.default_rng(8)
    for x, z, h, w, a, b in ((0, 6, 33, 7.4, -4, 6), (-13, 10, 25, 6.2, 20, 4), (14, 9, 27, 6.4, -20, 6), (-4, 19, 17, 5, 8, 24), (23, 12, 15, 4.4, -34, 10), (-23, 12, 15, 4.4, 36, 8), (8, 20, 14, 4.4, -10, 26)): _cristallo(h, w, [matrice((b, 0, a), (x, 10 + h * .32, z)), M], '#eef4ff', .5, 6, int(h * 7 + x))
    for _ in range(26): a, q = r.uniform(0, 6.28), r.uniform(8, 32); s = r.uniform(1.6, 3.4); _cristallo(s * 2.4, s, [matrice((r.uniform(0, 90), r.uniform(0, 90), r.uniform(0, 90)), (math.cos(a) * q, 26 * (1 - q / 35) ** .9 - 1, math.sin(a) * q)), M], '#f4f8ff', .3, 5, int(q * 10))
    return 1, 1

def mantello_del_viandante_senza_nome():   # mantello con il cappuccio, vuoto dentro: nessun volto
    M = matrice((4, -16, 0)); N = cuoio('#7f8894', '#39414c', '#10141a', .8, .7); st = stoffa('#8b97a6', '#3b4652', '#0f141a', .8, .4); orlo = BRONZO; buio = tinta('#050608', .95)
    u = lambda F: F.X / (20 + (F.Y + 20) * .36)
    def cade(prof, off=0): return lambda x, y, h: (x, -y, h + off + prof * np.sqrt(np.clip(1 - (x / (24 + np.clip(y + 22, 0, 80) * .4)) ** 2, 0, 1)))
    # l'interno, poi i due lembi aperti a metà
    F = Foglio(-46, -20, 46, 47, .3, 'int'); F.sagoma('M-20 -18 L20 -18 L36 44 L-36 44 Z'); F.h = np.zeros_like(F.h); pieghe(F, u(F), 3, 8, 2.4, gr(-20, 30, F.Y)); F.strato(1, stoffa('#5a3230', '#2c1414', '#0a0404', .8)); F.fine(cade(6, -4), trasf=M)
    for v in (1, -1):
        s = [(2, -16), (14, -20), (27, -13), (35, 8), (41, 28), (46, 43), (36, 48), (26, 45), (15, 49), (6 if v > 0 else 9, 45), (3 if v > 0 else 5, 20)]; q = np.array([(x * v, y) for x, y in s], float); F = Foglio(-47, -23, 47, 50, .25, f'lem{v}'); F.sagoma([liscia(q, chiusa=True, passi=8)]); F.h = tondo2(F.ds, 2.4) * 2; pieghe(F, u(F), 11 + v, 9, 5.2, gr(-22, 26, F.Y)); b = gr(3.2, 2.4, F.ds); F.strato(1, st); F.h += b * .8; F.strato(b * .95, cuoio('#c79a5c', '#7a5228', '#2a180a', .5)); F.fine(cade(17, v * .6), trasf=M)
    # mantellina sulle spalle e cappuccio
    F = Foglio(-34, -26, 34, 6, .25, 'spa'); F.sagoma([liscia(np.array([(-10, -24), (10, -24), (27, -14), (32, 0), (18, 1), (8, 5), (0, 2), (-9, 5), (-19, 1), (-32, 0), (-27, -14)], float), chiusa=True, passi=8)]); F.h = tondo2(F.ds, 2.4) * 2; pieghe(F, F.X / 26, 7, 8, 3.2, gr(-24, -4, F.Y)); b = gr(2.8, 2., F.ds) * gr(-16, -8, F.Y); F.strato(1, st); F.strato(b, cuoio('#c79a5c', '#7a5228', '#2a180a', .5)); F.fine(cade(21, 3), trasf=M)
    H = [matrice((8, 0, 0), (0, 25, 8)), M]; P = [(-21, .5), (-19, 8), (-13, 15), (-4, 19), (6, 19.6), (14, 17), (19, 14)]
    tornio_f(P, st, H, x=0, seme='capp', ell=1.05, apri=lambda F: 1 - gr(1.02, .98, np.hypot(F.A / .92, (F.Y - 5) / 15.5)), rilievo=lambda F: (pieghe(F, F.A / 2.4, 5, 7, 1.8, gr(-20, 6, F.Y)), F.strato(gr(1.22, 1.16, np.hypot(F.A / .92, (F.Y - 5) / 15.5)), cuoio('#c79a5c', '#7a5228', '#2a180a', .5))))
    tornio_f([(y, max(r_ - 2.2, .1)) for y, r_ in P], buio, H, x=0, seme='vuoto', ell=.55)
    # fermaglio con la catenella
    cabochon(0, -8, 5.2, '#6fb7d8', M, z=27, forza=.8, ell=1.1); tornito([(-2, 7.4), (1.5, 8), (3, 6)], orlo, [matrice((90, 0, 0), (0, 8, 25)), M], 0)
    for v in (1, -1): treccia3(liscia([(v * 6, -8, 26), (v * 12, -4, 25), (v * 18, -9, 21)], passi=8), 1.7, orlo, M, 5)
    return 1, 1
def tondo2(d, w): return np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1))

U = [0]
FORME = {'anello_del_giuramento': (anello_del_giuramento, U, dict(alone=.3)), 'sale_dell_espiazione': (sale_dell_espiazione, U, dict(alone=.3)), 'mantello_del_viandante_senza_nome': (mantello_del_viandante_senza_nome, U, dict(alone=.15))}
