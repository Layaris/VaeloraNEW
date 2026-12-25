"""Corpo del Ninja: asciutto e lungo, muscoli piccoli e tesi, spalle strette e basse. Le ossa sono quelle del Guerriero, ferme al loro posto: le mosse sono le stesse."""
import comune
comune.eredita('corpo.py', globals(), ("bu.crea(dati, 'm', 1.0, .45, .6, 1.0, extra=FORME", "bu.crea(dati, 'm', .66, .36, .6, 1.0, extra=FORME"), ('x * .31 * b', 'x * .06 * b'), ('.012 * ind', '.002 * ind'), ('P[:, 2] += alza_spalle(P)', 'P[:, 2] += alza_spalle(P); P = asciuga(P)'))
QUI = comune.G      # le posizioni di riposo delle ossa si leggono da lì
def alza_spalle(P):
    l = volto.liscio; x, z = np.abs(P[:, 0]), P[:, 2]; return .006 * l(.045, .135, x) * l(1.36, 1.50, z) * l(1.70, 1.62, z) * l(.40, .30, x)
def asciuga(P):
    """Torace stretto e piatto: la gabbia si chiude ai lati e il petto rientra, senza toccare collo e bacino."""
    l = volto.liscio; x, y, z = P.T; m = l(1.12, 1.26, z) * l(1.60, 1.50, z) * l(.30, .20, np.abs(x)); a = x * (1 - .115 * m); b = np.where(y < 0, y * (1 - .10 * m * l(1.30, 1.40, z)), y * (1 - .06 * m)); return np.stack([a, b, z], 1)
for k in [k for k in FORME if k.startswith(('torso', 'arms', 'legs', 'neck', 'stomach', 'chin/chin-width', 'head/'))]: FORME.pop(k)
FORME.update({'torso/torso-vshape-incr': .15, 'stomach/stomach-tone-incr': .6, 'torso/torso-scale-horiz-decr': .15, **due('arms/*-upperarm-muscle-incr', .2), **due('arms/*-upperarm-shoulder-muscle-decr', .5), **due('arms/*-lowerarm-muscle-incr', .3),
              'head/head-oval': .35, 'head/head-invertedtriangular': .45, 'head/head-fat-decr': .25, 'chin/chin-width-decr': .35, 'neck/neck-scale-horiz-decr': .10})
