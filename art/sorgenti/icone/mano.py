"""Gli sfondi delle prove di mano (docs/14.3-14.4): cornice di bronzo, specchio d'acqua, roccia con la sua vena, galleggiante.
python3 art/sorgenti/icone/mano.py [nomi...] [--prova --uscita cartella]  ->  apps/client/public/icone/mestieri/<nome>.webp"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mestieri import *
from mestieri import _roccia
from armi import LOTO
from scipy.spatial import cKDTree
FINALE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../apps/client/public/icone/mestieri'))
giri = lambda r, n=121: np.stack([np.sin(np.linspace(0, 2 * math.pi, n)) * r, -np.cos(np.linspace(0, 2 * math.pi, n)) * r], 1)
def celle(F, n, seme):
    """distanza dal bordo tra una cella e l'altra, e un tono per cella"""
    r = np.random.default_rng(seme); P = r.uniform(-56, 56, (n, 2)); d, i = cKDTree(P).query(np.stack([F.X + F.rumore(9, ott=3) * 2.4, F.Y + F.rumore(9, ott=3) * 2.4], -1), 2); return (d[..., 1] - d[..., 0]).astype(np.float32), r.uniform(-1, 1, n)[i[..., 0]].astype(np.float32)
def cornice():
    a = np.linspace(0, 2 * math.pi, 181); b = metallo('#ffe2a0', '#a8702c', '#3a1e0a', .3, .5, 1.1, patina='#4a6a54', quanta=-.16)
    def ril(F, t): F.h += np.abs(np.sin(F.Y * .9)) ** .5 * .35 * gr(.3, 0, np.abs(np.cos(F.A))); F.solco([np.stack([F.x * 0 + q, np.linspace(0, F.Y.max(), len(F.x))], 1) for q in (-1.7, 1.7)], .6, .5)
    tubo(np.c_[giri(46.4, 181), a * 0], 3.1, b, None, chiuso=True, rilievo=ril, ell=.8); tubo(np.c_[giri(42.6, 181), a * 0 - 1], 1., metallo('#fff0c0', '#d8a040', '#6a3c12', .28, .3, 1.), None, chiuso=True)
    for k in range(4):
        T = [matrice((0, 0, -k * 90)), matrice(sposta=(0, 0, 0))]; fregio([np.array(p) * .34 + [0, -46.8] for p in _spz(LOTO)], None, b, T, z=2.4, alt=2.2, bis=1.6, retro=False, seme=f'lt{k}'); cabochon(0, -46.4, 1.9, '#ff7a20', T, z=4.6, forza=.7, ell=1.2)
    for k in range(8): T = [matrice((0, 0, -k * 45 - 22.5))]; fregio(giri(2.5) + [0, -46.4], [spirale(0, -46.4, 1.6, 1.2, 90, 1)], b, T, z=1.8, alt=1.4, bis=1., w=.7, retro=False, seme=f'bo{k}')
def _spz(q):
    from base import _spezzate
    return _spezzate(q)
def acqua():
    F = Foglio(-45, -45, 45, 45, .18, 'acq'); d = np.hypot(F.X, F.Y); F.sagoma(gr(44.6, 44.2, d)); fo = np.clip(d / 44 + F.rumore(16, ott=3) * .16, 0, 1); c, _ = celle(F, 90, 4); ca = np.exp(-(F.sfoca(c, .4) / .8) ** 2) * gr(.1, .7, fo); F.h = F.rumore(9, ott=2) * .5
    def m(s): x = misto(np.broadcast_to(lin('#0a3a4e'), s.h.shape + (3,)), lin('#1c8a96'), gr(.15, .75, fo)); x = misto(x, lin('#7cc4a4'), gr(.72, 1., fo) * .75); return misto(x, lin('#d8fff0'), ca * .2), 0., .12, lin('#58d0d0') * (ca * .1 + gr(.9, .2, fo) * .02)[..., None]
    F.strato(1, m); F.fine(lambda x, y, h: (x, -y, h * .4)); r = np.random.default_rng(3)
    for k in range(46):
        a = k / 46 * 6.283 + r.uniform(-.06, .06); q = r.uniform(3, 6.2); R = 43 - r.uniform(0, 2.4) - (k % 7 == 0) * 5; _roccia(q, [matrice((r.uniform(0, 40), r.uniform(0, 40), r.uniform(0, 90)), scala=(1.2, 1, .7)), matrice(sposta=(math.cos(a) * R, math.sin(a) * R, -1))], sasso(*(('#b8b4a4', '#6a685c', '#24241e', .6), ('#9aa49a', '#4c5a50', '#1a221c', .6), ('#c4b494', '#7a6648', '#2c2214', .6))[k % 3]), None, k, spig=.2)
    for k, (x, y, l, g_) in enumerate(((-26, 27, 8.4, 20), (-34, 17, 6.4, 100), (30, -26, 7.2, 200))):
        P = np.stack([np.sin(t := np.linspace(.22, 6.06, 80)) * l, -np.cos(t) * l], 1); P = np.vstack([[0, 0], P]); fregio(P, [np.array([(0, 0), (math.sin(q) * l * .86, -math.cos(q) * l * .86)]) for q in np.linspace(.5, 5.8, 9)], cuoio('#5f9a48', '#3c7434', '#16381a', .3, .5), [matrice((0, 0, g_)), matrice(sposta=(x, -y, 1))], alt=.8, bis=1, w=.35, retro=False, seme=f'ni{k}')
    for k in range(6): foglia(7, 2.8, [matrice((38, 0, 0)), matrice((0, 0, -k * 60)), matrice(sposta=(30, 26, 2.4))], ('#ffffff', '#ffb8c8', '#c04a70'), 200 + k, nerv=2, curva=.02)
    cabochon(30, -26, 1.5, '#ffd050', None, z=4.6, forza=.8, ell=1)
def _parete(ro, mat, seme, vena, chiaro):
    """roccia a lastre con la vena di metallo che l'attraversa; i colpi e le crepe li disegna il gioco"""
    F = Foglio(-45, -45, 45, 45, .18, f'par{seme}'); d = np.hypot(F.X, F.Y); F.sagoma(gr(44.6, 44.2, d)); c, t = celle(F, 22, seme); c2, t2 = celle(F, 90, seme + 1); F.h = t * 2.6 + t2 * .8 + F.rumore(14, ott=4) * 2.2 - np.exp(-(c / 1.1) ** 2) * 2.4 - np.exp(-(c2 / .5) ** 2) * .7 - np.clip(d / 44, 0, 1) ** 3 * 5; F.strato(1, ro)
    v = F.dist((1 - gr(.4, .6, F.linee([liscia(vena, passi=14)], 1.4))).astype(np.float32)) + F.rumore(4, ott=3) * 2.2; q = gr(3.6, 1.6, v); F.h += q * 1.6; F.strato(q, mat); F.fine(lambda x, y, h: (x, -y, h)); r = np.random.default_rng(seme); L = liscia(vena, passi=14)
    for k in range(20): p = L[r.integers(2, len(L) - 2)] + r.normal(0, 3.4, 2); q_ = r.uniform(1.8, 4.4); np.hypot(*p) < 38 and _roccia(q_, [matrice((r.uniform(0, 90), r.uniform(0, 90), 0), scala=(1.2, 1, .8)), matrice(sposta=(p[0], -p[1], 2.4))], mat, None, k + seme, spig=.4)
def rame(): _parete(sasso('#b8a48c', '#6a5844', '#241a12', .9), RAME_VIVO, 11, [(-42, 14), (-22, 6), (-6, 12), (10, -4), (24, -8), (42, -22)], '#ff9a5a')
def argento(): _parete(sasso('#b4b8c0', '#5e646e', '#1e2228', .85), ARGENTO_VIVO, 23, [(-30, -36), (-16, -16), (2, -8), (6, 10), (22, 20), (32, 34)], '#e8f4ff')
def ferro_nero(): _parete(sasso('#a8765c', '#5a3a2c', '#1c100c', .9), metallo('#c8d4f4', '#3c4460', '#10121c', .2, .4, .8, met=.6), 37, [(-42, -10), (-24, -14), (-8, 0), (8, 2), (20, 16), (40, 18)], '#8ab0ff')
def galleggiante():
    M = matrice((24, 0, 16)); tornito([(-34, .4), (-33, 1.6), (-20, 1.8), (-18, 4), (-8, 13), (3, 18)], tinta('#e0301c', .18, var=.1), M, 0); tornito([(3, 18), (4.4, 18.6), (16, 16), (28, 7), (36, 2.4), (44, .6)], tinta('#fff4dc', .2, var=.08), M, 0); tornito([(1.4, 17.6), (3, 19.4), (5, 18.6)], tinta('#2a1208', .3), M, 0); tornito([(-34, 2.6), (-30, 2.8), (-28, 1.8)], OTTONE, M, 0)
TUTTI = dict(cornice=(cornice, 512), acqua=(acqua, 512), rame=(rame, 512), argento=(argento, 512), ferro_nero=(ferro_nero, 512), galleggiante=(galleggiante, 96))
if __name__ == '__main__':
    a = sys.argv[1:]; prova = '--prova' in a; us = a[a.index('--uscita') + 1] if '--uscita' in a else FINALE; os.makedirs(us, exist_ok=True)
    for n in [x for x in a if not x.startswith('--') and x != us] or TUTTI:
        t = time.time(); f, px = TUTTI[n]; pulisci(); f(); luci(1., 1.); im = ritocca(rendi(1, 1, px if prova else px * 2, 24 if prova else 64, margine=.004), 1, 1, casella=px, pennello=.4, contrasto=.35, alone=.1)
        im.save(os.path.join(us, n + ('.png' if prova else '.webp')), **({} if prova else dict(quality=80, method=6, alpha_quality=90))); print(n, im.size, round(time.time() - t, 1), 's', flush=True)
