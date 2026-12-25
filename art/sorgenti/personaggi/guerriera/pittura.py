"""Pittura della Guerriera: stoffe, cuoio e metallo sono quelli del Guerriero; volto, scollo e braccia sono suoi."""
import comune
from volto_dipinto import VOLTO
comune.eredita('pittura.py', globals(), *VOLTO)
_scollo = d_scollo
def d_scollo(r):
    """Sotto il gilet ha una fascia di lino incrociata: il petto è coperto fino a due dita sotto le clavicole."""
    d = _scollo(r); x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; f = np.zeros_like(x)
    for s in (-1, 1):      # il lembo destro sotto, il sinistro sopra
        e = 1.488 + .34 * s * x - z; m = liscio(-.0005, .0005, e) * liscio(.02, -.02, y) * liscio(.17, .15, np.abs(x)); k = tela(r, '#3A322D', col2='#2A2421', usura=.5); orl = np.clip(1.5 - np.abs(e - .0050) / .0030, 0, 1); k['c'] = mix(k['c'], hx('#6A2A22'), orl * .9); k['h'] = k['h'] + .0016 + orl * .0009 + .0009 * np.sin(e * 2 * math.pi / .021 + 1.5 * r.n(.03, 2)) * liscio(.008, .02, e)
        d['c'] = d['c'] * (1 - .55 * np.clip(1 + e / .006, 0, 1) * (e < 0))[..., None]; d = su(d, k, m); f = np.maximum(f, m)
    return d
def d_labbra(r): z = np.zeros((r.h, r.w)); return dict(c=r.pieno('#3A1712'), h=z, r=z + .8, m=z)
def d_cordone(r):
    """Cordone rosso dei capelli: due capi ritorti, polvere nei solchi."""
    s = .5 + .5 * np.sin((r.U * .9 + r.V) * 2 * math.pi / .0052); c = mix(r.pieno('#3A100C'), r.pieno('#96352A'), s ** .7) * (.85 + .3 * r.n(.004, 2)[..., None]); return dict(c=c, h=s * .0012, r=np.full((r.h, r.w), .82), m=np.zeros((r.h, r.w)))
MAT.update(cordone=d_cordone, scollo=d_scollo, labbra=d_labbra)
