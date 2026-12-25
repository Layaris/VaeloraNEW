"""Materie dipinte punto per punto: cuoio con grana, graffi e cuciture; stoffa di Solenne ricamata; ottone brunito; corda, lana, vimini, legno.
Ogni funzione riceve i punti (p nello spazio, u e v in metri sul pezzo) e rende (colore, altezza in metri, ruvidità, metallo). Colori in hex come si vedono."""
import numpy as np
from corpo import RUM, RUM2, gradino, mescola, pelo_steso, unita, riempi, allarga, tinta
V = lambda *a: np.array(a, float); G = lambda a, b, x: gradino(a, b, x); N = lambda p, f, o=3: RUM.nuvole(p * f, o); N2 = lambda p, f, o=3: RUM2.nuvole(p * f + 5.3, o)
pieno = lambda c, n: np.tile(np.asarray(tinta(c) if isinstance(c, str) else c, float), (n, 1))
def graffi(p, dove=.62):
    """Segni sottili in tre versi, solo a chiazze."""
    r = 0
    for k, d in enumerate((V(.8, .3, .5), V(-.4, .8, .45), V(.2, .55, -.8))): d = unita(d); r = np.maximum(r, G(.80, .93, pelo_steso(p + 3.7 * k, np.tile(d, (len(p), 1)), 330., .055, 9)) * G(dove, dove + .10, N2(p + k, 14, 2)))
    return r
def cuoio(p, col, e=None, lungo=None, usura=.6, cuci=True, scala=1.):
    """e: distanza dal bordo, lungo: metri lungo il bordo (per le cuciture)."""
    n = len(p); a, b, g = N(p, 16 / scala), N(p, 230 / scala, 2), N2(p, 60 / scala, 4); c = pieno(col, n) * (.66 + .62 * a)[:, None] * (.80 + .40 * b)[:, None]; u = np.clip(g * 3.4 - 1.85, 0, 1) * usura; sg = graffi(p / scala); c = mescola(c, np.minimum(pieno(col, n) * 1.75 + .05, .75), np.clip(u * .55 + sg * .55 * usura, 0, 1)); cre = G(.030, .006, np.abs(N(p, 48 / scala, 3) - .5)) * G(.5, .62, N2(p, 9 / scala, 2)); c = c * (1 - .45 * cre)[:, None]; h = (b - .5) * .0009 + a * .0008 - sg * .0005 - cre * .0008; r = .58 + .20 * b - .10 * a + .10 * u
    if e is not None:
        e = e / scala; c = c * (1 - .50 * G(.009, .002, e))[:, None]; f = G(.0026, .0004, e) * (.3 + .9 * g); c = mescola(c, np.minimum(pieno(col, n) * 2.1 + .06, .8), f * .7); h = h - .0012 * G(.0040, .0, e)
        if cuci and lungo is not None: m = np.abs(e - .0090); f = G(.0021, .0010, m) * G(.36, .28, np.abs((lungo / scala / .0135) % 1 - .5)); c = c * (1 - .45 * G(.0040, .0018, m))[:, None]; h = h - .0010 * G(.0040, .0015, m) + f * .0016; c = mescola(c, pieno('#a98a5c', n) * (.8 + .4 * b)[:, None], f * .92); r = r + .2 * f
    return c, h, np.clip(r, .35, .95), np.zeros(n)
def ottone(p, ao, col='#8d6a37', scala=1.):
    """Ottone vecchio: bruno negli incavi e a chiazze, chiaro dove la mano lo lucida."""
    n = len(p); a, b, g = N(p, 34 / scala), N(p, 160 / scala, 2), N2(p, 75 / scala, 3); sg = graffi(p / scala, .50); t = np.clip(1.25 * ao - .28 + (a - .5) * 1.0 + (b - .5) * .5, 0, 1); c = mescola(pieno('#20140a', n), pieno(col, n), t); c = mescola(c, pieno('#dcc290', n), np.clip(t * 1.6 - .95, 0, 1) * np.clip(g * 3 - 1.2, 0, 1) * .75 + sg * .35 * t); return c, (b - .5) * .0006 - sg * .0003, np.clip(.62 - .22 * t + .16 * (b - .5), .30, .9), np.clip(.35 + .55 * t, 0, 1)
def tessuto(p, u, v, col, filo=.0032, pieghe=.5):
    """Lana pesante: trama e ordito, pieghe più scure, stinta e impolverata a chiazze."""
    n = len(p); a, g = N(p, 11), N2(p, 40, 3); tr = .5 + .25 * np.sin(u / filo * np.pi) * np.sign(np.sin(v / filo * np.pi)) + .25 * np.sin(v / filo * np.pi); f = pelo_steso(np.stack([u, v * .15, 0 * u], 1), np.tile(V(0, 1, 0), (n, 1)), 34., .10, 7); c = pieno(col, n) * (.62 + .60 * a)[:, None] * (.80 + .40 * tr)[:, None] * (1 - pieghe * .42 * (1 - f))[:, None]; c = mescola(c, pieno(col, n) * 1.35 + .035, np.clip(g * 3 - 1.75, 0, 1) * .45); return c, tr * .0007 + f * .0020 * pieghe, .90 - .05 * tr, np.zeros(n)
def filo_oro(d, p, u, v, m, col='#a47a36', alto=.0014):
    """Posa un ricamo d'oro spento dove m > 0: punti di filo di traverso, consumato a chiazze."""
    c, h, r, me = d; n = len(p); pu = .5 + .5 * np.sin((u + v) / .0042 * np.pi); lo = np.clip(N2(p, 38, 3) * 3.4 - 1.35, 0, 1); q = mescola(pieno('#4a2f12', n), pieno(col, n), .30 + .70 * lo) * (.72 + .46 * pu)[:, None]; return mescola(c, q, m * (.55 + .45 * lo)), h + m * alto * (.6 + .4 * pu), np.where(m > .4, .66, r), np.where(m > .4, .22, me)
def corda(p, u, v, col, giri=.018):
    n = len(p); t = np.abs(np.sin((u / giri + v * 22) * np.pi)); b = N(p, 190, 2); return pieno(col, n) * (.36 + .72 * t ** .6)[:, None] * (.8 + .4 * b)[:, None], t * .0014, .80 - .10 * t, np.full(n, .12)
def legno(p, u, v, col, scala=1.):
    n = len(p); f = pelo_steso(np.stack([u * .06, v, 0 * u], 1) / scala, np.tile(V(1, 0, 0), (n, 1)), 260., .02, 5); a = N(p, 26 / scala); return pieno(col, n) * (.55 + .5 * f + .3 * a)[:, None], f * .0008, .82 - .1 * f, np.zeros(n)

def stendi(uv, lato):
    """Punti del quadro coperti: maschera, triangolo, pesi dei tre angoli."""
    tri, bar = riempi(uv, lato); k = tri >= 0; return k, tri[k], bar[k]
def rilievo(H, k, metri, forza=1.):
    """Dall'altezza (per punto coperto) al quadro delle normali, nello spazio del quadro stesso. metri: quanto è grande un punto del quadro."""
    I = np.zeros(k.shape + (1,)); I[k] = H[:, None]; M = np.ones(k.shape + (1,)); M[k] = metri[:, None]; I = allarga(I, k, 4)[..., 0]; M = allarga(M, k, 4)[..., 0]; dx = (np.roll(I, -1, 1) - np.roll(I, 1, 1)) / (2 * M); dy = (np.roll(I, -1, 0) - np.roll(I, 1, 0)) / (2 * M); n = np.stack([-dx * forza, dy * forza, np.ones_like(I)], -1); n = n / np.linalg.norm(n, axis=-1, keepdims=True); n[~allarga(k[..., None].astype(float), k, 4)[..., 0].astype(bool)] = (0, 0, 1); return n * .5 + .5
