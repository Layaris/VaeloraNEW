"""Il baule del magazzino della Compagnia (docs/12): legno, fasce di ferro, serratura d'ottone."""
from oggetti import *

def baule():
    M = matrice((22, 20, 0)); W, R, E = 38, 21.2, 1.36
    ass = lambda k: legno(*k, .55, 'y')
    chiaro, scuro = ass(('#c8874a', '#7c4620', '#2e160a')), ass(('#b87840', '#6e3c1a', '#28120a'))
    testa = cuoio('#6a3818', '#482410', '#1c0c04', .85, .4)
    q = lambda F: (F.A + math.pi / 4) % (math.pi / 2) - math.pi / 4
    def quadro(F, t): F.h += F.r0 * (math.cos(math.pi / 4) / np.cos(q(F)) - 1) - .9 * gr(.1, .02, np.abs(q(F) / .56 % 1 - .5) * 1.) + F.rumore(3, ott=2) * .3
    def doghe(F, t): s = np.abs((F.A / .42) % 1 - .5); F.h += -1.1 * gr(.42, .5, s) + F.rumore(3, ott=2) * .3; F.strato(gr(.43, .5, s) * .75, tinta('#1c0c05', .8))
    def fascia(F, t): F.h += F.r0 * (math.cos(math.pi / 4) / np.cos(q(F)) - 1) + F.rumore(4, ott=2) * .25
    def tappa(x, y, r, m, f=None):   # chiude la testa di un tubo
        v = 1 if x > 0 else -1; tubo([(x - v * .3, y, 0), (x, y, 0), (x + v * .2, y, 0)], (r, r * .55, .1), m, M, ell=E, rilievo=f)
    def quadro0(F, t): F.h += np.interp(t, [0, 1], [1, 0]) * F.r0 * (math.cos(math.pi / 4) / np.cos(q(F)) - 1)
    tubo([(-W, 11, 0), (W, 11, 0)], R, chiaro, M, ell=E, rilievo=quadro, seme='cassa')
    tubo([(-W, -5, 0), (W, -5, 0)], 15.6, scuro, M, ell=E, rilievo=doghe, seme='coperchio')
    for x in (-W, W): tappa(x, 11, R, testa, quadro0); tappa(x, -5, 15.6, testa)
    for x in (-W + 3.4, W - 3.4, -13, 13):   # fasce di ferro con i chiodi d'ottone
        tubo([(x - 3.2, 11, 0), (x + 3.2, 11, 0)], R + 2.2, FERRO_B, M, ell=E, rilievo=fascia, seme=f'f{x}'); tubo([(x - 3.2, -5, 0), (x + 3.2, -5, 0)], 17.4, FERRO_B, M, ell=E, seme=f'g{x}')
        for y in (3, 11, 19): tornito([(-1, 2.1), (0, 2.), (1.3, 1.1), (1.7, .1)], OTTONE_B, [matrice((90, 0, 0), (x, -y, 23.4)), M], 0)
    for r, y in ((R + 1.6, -4.2),): tubo([(-W - .8, y - 1.6, 21.6), (W + .8, y - 1.6, 21.6)], 2.6, FERRO_B, M, seme='orlo')
    tubo([(0, -10, 22.4), (0, -9.6, 22.4), (0, -4, 22.4), (0, 3, 22.4), (0, 8, 22.4), (0, 10, 22.4)], (6, 8, 8.4, 8, 5.6, .6), OTTONE_B, M, ell=.42, seme='serratura', rilievo=lambda F, t: F.__setattr__('h', F.rumore(6, ott=2) * .12))
    for y, r in ((-1.5, 2.3), (2.6, 1.3)): tubo([(0, y, 25.6), (0, y + 2.4, 25.6)], r, tinta('#080403', .9), M, ell=.5)
    return 1, 1
FERRO_B = metallo('#dce4ee', '#7c8794', '#262c34', .46, 1., 1.2, None, 0)
OTTONE_B = metallo('#ffe39a', '#c98a2c', '#4a2808', .3, .8, 1.)
FORME = {'baule': (baule, [0], {})}
