"""Rilievi nostri del Ninja, scolpiti come quelli del Guerriero: la rondine (il suo simbolo) e l'ala a tre ordini di penne. Coordinate -1..1, y verso il basso."""
import functools, math
import numpy as np
from scultura import Creta, curva2
from disegni import sfoca
def _penna(c, a, b, w, h, base, piega=.0, spec=True):
    """Penna lunga: lama con la nervatura al centro e tre tagli nelle barbe."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; q = np.array([-d[1], d[0]]); m = a + d * L * .55 + q * piega * L; c.corda([a, m, b], w * .55, .006, h, h * .45, base=base, rm=w, spig=.55, k=.006, spec=spec)
    c.solco([a + d * L * .08, m, b - d * L * .06], w * .10, .004, h * .30, spec=spec)
@functools.lru_cache(None)
def rondine(n=720):
    """Rondine vista dall'alto che sale: ali a falce, coda a due punte lunghissime. È il simbolo del Ninja e la forma della sua giacca."""
    c = Creta(n, 1.06, 1.06); K = dict(spec=True)
    # coda: due filamenti lunghi, due penne corte
    c.corda([(.03, .14), (.13, .46), (.22, .74), (.40, 1.03)], .062, .008, .26, .14, base=.06, rm=.046, spig=.5, **K); c.corda([(.02, .16), (.05, .40), (.10, .60)], .055, .010, .22, .12, base=.05, spig=.5, **K)
    # remiganti: dalla più lontana alla più vicina, poi le copritrici sopra
    for i in range(8):
        t = i / 7; a = np.array([.80 - .62 * t, -.36 + .16 * t]); b = np.array([1.02 - .70 * t, .16 + .10 * math.sin(t * 2.6)]); _penna(c, a, b, .070, .20, .06 + .015 * i, -.10)
    for i in range(7): t = i / 6; a = np.array([.80 - .66 * t, -.36 - .20 * math.sin(t * 2.4) + .18 * t]); _penna(c, a, a + [.09 - .07 * t, .34], .072, .20, .16 + .01 * i, -.06)
    c.corda([(.06, -.26), (.24, -.44), (.52, -.52), (.80, -.38), (1.03, .10)], .080, .012, .34, .16, base=.14, rm=.062, spig=.45, k=.015, **K)
    # corpo affusolato, petto, testa, becco, occhio, mascherina incisa
    c.massa(0, -.10, .150, .36, .52, base=.10, k=.03); c.massa(0, -.46, .118, .130, .50, base=.18, k=.03); c.corda([(0, -.52), (0, -.62), (0, -.72)], .055, .006, .42, .20, base=.20, spig=.5, k=.01, spec=False)
    c.massa(.082, -.505, .020, .026, .10, base=.46, k=.004); c.solco([(.03, -.58), (.05, -.50), (.075, -.38)], .012, .006, .06)
    for y in (-.28, -.20, -.12, -.04, .04): c.solco([(0, y + .03), (.06, y), (.12, y - .03)], .012, .005, .05)
    h = sfoca(c.h, .0035 * c.p); return dict(h=h, m=sfoca(c.m, .005 * c.p), p=c.p)
@functools.lru_cache(None)
def guardia():
    """La guardia dei pugnali, lo stesso disegno di armi/pugnali: una rondine in picchiata, testa verso la lama, ali a falce, coda forcuta sul manico."""
    c = Creta(400, 1.0, .62); k = c.corda
    k([(.06, -.10), (.34, -.26), (.66, -.16), (.97, .30)], .17, .014, .26, .12, spig=.35, rm=.15)
    for i, (x, y) in enumerate([(.36, .10), (.54, .16), (.70, .26)]): k([(.12 + .12 * i, -.06 - .03 * i), (x - .06, y - .14), (x, y)], .060, .010, .24, .12, spig=.5)
    k([(.10, -.16), (.36, -.31), (.68, -.20), (.95, .27)], .040, .010, .40, .20, spig=.6)
    k([(.0, .16), (.10, .34), (.20, .56)], .090, .010, .26, .12, spig=.4); k([(0, -.44), (0, .0), (0, .26)], .13, .10, .34, .26, spec=False)
    c.massa(0, -.34, .105, .125, .46, forma=1.5); k([(0, -.40), (0, -.60)], .055, .006, .44, .16, spig=.5, spec=False); c.massa(0, -.02, .060, .085, .58, k=.01); return dict(h=sfoca(c.h, .006 * c.p), m=c.m, p=c.p)
@functools.lru_cache(None)
def ala():
    """Ala chiusa: penne a foglia sovrapposte, tre ordini che si allungano verso la punta. h rilievo, o dove la mano ha lucidato l'argento."""
    p = 420; L, A = 1.0, 2.0; w, h = 420, 840; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); H = np.full((h, w), .10); O = np.zeros((h, w))
    def penna(cx, y0, lung, la, ang, z):
        """Una penna: nasce in y0, scende per 'lung' con la punta a ogiva, costa in mezzo e barbe a spina di pesce."""
        c, s = math.cos(ang), math.sin(ang); u = (X - cx) * c + (Y - y0) * .5 * -s * 1; t = ((Y - y0) * c + (X - cx) * s * 2) / lung; m = la * np.interp(t, [0, .12, .45, .75, .92, 1], [.78, .92, 1, .82, .46, .02]); q = np.abs(u) / np.maximum(m, 1e-4); dentro = (t > 0) & (t < 1) & (q < 1)
        k = z + .10 * t + .24 * np.sqrt(np.clip(1 - q ** 2.4, 0, 1)) + .11 * np.exp(-(u / .030) ** 2) * np.clip(1.15 - t, 0, 1) + .030 * np.sin((t * lung * 1.0 + np.abs(u) * .9) * 58) * (q < .86) * (np.abs(u) > .035); H[dentro] = k[dentro]; o = np.clip(1 - np.abs(1 - q) / .16, 0, 1) * np.clip(t * 3, .2, 1) + np.exp(-(u / .024) ** 2) * .9; O[dentro] = o[dentro]
        om = (t > 0) & (t < 1.04) & (q >= 1) & (q < 1.22); H[om] = np.minimum(H[om], .05 + .5 * z)
    for i in (-2, 2, -1, 1, 0): penna(i * .30, -.10, 1.08 - .16 * abs(i), .21, -.10 * i, .16)
    for i in (-1.5, 1.5, -.5, .5): penna(i * .42, -.45, .82 - .10 * abs(i), .25, -.10 * i, .34)
    for i in (-1, 1, 0): penna(i * .50, -.78, .66, .32, -.12 * i, .52)
    r = np.hypot(X, (Y + .74) * 2.3); H = np.where(r < .52, .92 + .25 * np.sqrt(np.clip(1 - (r / .52) ** 2, 0, 1)), H); O = np.where(r < .52, .8 * np.clip(1 - np.abs(r - .44) / .06, 0, 1), O); H = np.where((r >= .52) & (r < .58), .12, H)
    # nello scudetto in alto, la rondine incisa
    d = rondine(); n_ = d['h'].shape[0]; U, W_ = X / .86 + .5, (Y + .735) * 2.3 / .86 + .5; k = (U > 0) & (U < 1) & (W_ > 0) & (W_ < 1); i, j = np.clip(W_ * n_, 0, n_ - 1).astype(int), np.clip(U * n_, 0, n_ - 1).astype(int); q = np.clip(d['m'][i, j] * 2 - .6, 0, 1) * k * (r < .47); H = H + q * (.10 + .55 * d['h'][i, j]); O = np.maximum(O, q * .8)
    return dict(h=sfoca(H, 1.2), m=np.ones((h, w)), o=sfoca(np.clip(O, 0, 1), 1.0), p=p)
