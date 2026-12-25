"""Simboli e rilievi dei due maghi, disegnati da noi con la creta di scultura.py.
Eclissario: la falena che porta l'eclissi, e le lune che calano. Sciamana: la gru in volo, il fiore a campana, le onde del ventaglio. Coordinate -1..1, y verso il basso."""
import functools, math
import numpy as np
from scultura import Creta, curva2
from disegni import sfoca
_f = lambda c, k=.0035: dict(h=sfoca(c.h, k * c.p), m=sfoca(c.m, .005 * c.p), p=c.p)
@functools.lru_cache(None)
def falena(n=640):
    """Falena ad ali aperte: in mezzo il disco nero dell'eclissi con la corona di raggi."""
    c = Creta(n, 1.25, 1.0); k = c.corda
    for i in range(5): t = i / 4; k([(.16, -.10 + .10 * t), (.60 - .10 * t, -.44 + .30 * t), (1.18 - .42 * t, -.70 + .52 * t)], .105, .016, .24 - .02 * i, .10, base=.05 + .012 * i, spig=.55, rm=.115)      # ala di sopra: cinque lame
    for i in range(4): t = i / 3; k([(.14, .10 + .06 * t), (.44 - .10 * t, .26 + .18 * t), (.74 - .36 * t, .44 + .42 * t)], .095, .014, .20, .09, base=.05 + .012 * i, spig=.55, rm=.10)
    k([(.12, -.14), (.56, -.56), (1.20, -.74)], .050, .012, .36, .18, base=.12, spig=.6)
    k([(.03, -.40), (.12, -.66), (.30, -.86)], .022, .008, .22, .10, base=.05, spig=.3)      # antenne
    for i in range(16): a = i * math.pi / 8 + .1; q = .36 if i % 2 else .46; k([(math.cos(a) * .22, math.sin(a) * .22), (math.cos(a) * q, math.sin(a) * q)], .050, .006, .46, .20, base=.10, spig=.7, spec=False)
    c.massa(0, 0, .275, .275, .44, base=.18, k=.01, forma=2.0); X, Y = np.meshgrid(c.x, c.y); r = np.hypot(X, Y); c.h = np.where(r < .205, .30 + .05 * (r < .19), c.h); c.m = np.maximum(c.m, r < .27); return _f(c)
@functools.lru_cache(None)
def lune():
    """Lama dell'Eclissario: una costa al centro e lune che calano, dalla piena in alto alla falce sottile in punta."""
    w, h = 420, 840; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); H = .30 + .20 * np.clip(1 - np.abs(X) * 1.1, 0, 1); O = np.zeros((h, w)); y2 = Y * 2
    for q in (.62, .80): e = np.abs(np.abs(X) - q * (1 - .18 * (Y + 1) / 2)); H = H - .16 * np.clip(1 - e / .035, 0, 1); O = np.maximum(O, .7 * np.clip(1 - np.abs(e - .05) / .03, 0, 1))
    for i, (yc, r, d) in enumerate(((-1.44, .40, 9), (-.62, .33, .92), (.02, .28, .66), (.54, .23, .46), (.96, .19, .32), (1.30, .15, .22))):
        a = np.hypot(X, y2 - yc) / r; b = np.hypot(X - r * d * .95, y2 - yc) / (r * .98); k = (a < 1) & (b > 1); H = np.where(a < 1.14, np.minimum(H, .22), H); H = np.where(k, .52 + .34 * np.sqrt(np.clip(1 - a ** 2, 0, 1)) + .10 * np.clip((b - 1) * 4, 0, 1), H); O = np.where(k, np.clip(1.2 - np.abs(a - .92) / .10, .45, 1), O)
        if i == 0: H = np.where(a < .62, .30, H); O = np.where(a < .62, 0, O)
    return dict(h=sfoca(H, 1.4), m=np.ones((h, w)), o=sfoca(np.clip(O, 0, 1), 1.0), p=420)
@functools.lru_cache(None)
def gru(n=640):
    """Gru in volo vista di tre quarti: ali grandi a ventaglio, collo teso, zampe lunghe."""
    c = Creta(n, 1.05, 1.05); k = lambda P, *a, **q: c.corda(P, *a, **{**dict(spec=False, spig=.5), **q})
    for s, dx, dy in ((1, 0, 0), (-1, -.06, .04)):
        for i in range(8): t = i / 7; a = (dx + s * (.10 + .36 * t), dy - .02 - .20 * t); b = (dx + s * (.30 + .70 * t), dy + .40 - .62 * t ** 1.4); k([a, ((a[0] + b[0]) / 2 + .03 * s, (a[1] + b[1]) / 2 - .05), b], .060, .010, .18, .08, base=.05 + .008 * i, rm=.062)
        for i in range(6): t = i / 5; a = (dx + s * (.08 + .34 * t), dy - .06 - .22 * t); k([a, (a[0] + s * .09, a[1] + .10), (a[0] + s * (.10 + .10 * t), a[1] + .20 - .10 * t)], .055, .014, .16, .08, base=.15)
        k([(dx + s * .04, dy - .02), (dx + s * .28, dy - .26), (dx + s * .62, dy - .36), (dx + s * .98, dy - .24)], .055, .012, .30, .14, base=.12, rm=.05)
    k([(-.02, .26), (.0, .02), (.05, -.20)], .10, .055, .40, .28, base=.14, rm=.12, spig=.1); k([(.05, -.20), (.12, -.44), (.06, -.64), (.14, -.80)], .050, .034, .36, .30, base=.14, spig=.1); c.massa(.155, -.83, .060, .050, .36, base=.16, spec=False); k([(.18, -.84), (.27, -.88), (.38, -.89)], .026, .005, .30, .12, base=.12)
    for d in (-.03, .03): k([(-.03 + d, .28), (-.07 + d, .58), (-.12 + d * 1.6, .98)], .020, .010, .22, .12, base=.05)
    return _f(c)
@functools.lru_cache(None)
def fiore():
    """Placca della Sciamana: un fiore a campana rovesciato, petali a goccia, e onde piccole ai lati."""
    w, h = 420, 840; X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); H = np.full((h, w), .22) + .12 * np.clip(1 - np.abs(X), 0, 1); O = np.zeros((h, w)); y2 = Y * 2
    for j in range(7):      # onde a ventaglio in fila
        yc = 1.9 - .42 * j
        for i in (-1, 0, 1): r = np.hypot((X - (i + .5 * (j % 2)) * .62) / .40, (y2 - yc) / .44); a = (r < 1) & (y2 < yc + .05); e = np.clip(1 - np.abs((r * 3) % 1 - .5) / .30, 0, 1); H = np.where(a, .30 + .14 * e + .05 * (1 - r), H); O = np.where(a, e * .45 * (r > .3), O)
    for k in (-2, 2, -1, 1, 0):      # petali
        an = k * .42; u = X * math.cos(an) + (y2 + 1.55) * math.sin(an); v = -X * math.sin(an) + (y2 + 1.55) * math.cos(an); t = v / 1.15; m = .30 * np.interp(t, [0, .25, .65, .9, 1], [.25, .75, 1, .55, .02]); q = np.abs(u) / np.maximum(m, 1e-3); d = (t > 0) & (t < 1) & (q < 1); H = np.where(d, .46 + .05 * (2 - abs(k)) + .28 * np.sqrt(np.clip(1 - q ** 2, 0, 1)) - .10 * np.exp(-(u / .03) ** 2), H); O = np.where(d, np.clip(1.1 - np.abs(1 - q) / .16, 0, 1), O); om = (t > 0) & (t < 1.05) & (q >= 1) & (q < 1.25); H = np.where(om, np.minimum(H, .24), H)
    return dict(h=sfoca(H, 1.4), m=np.ones((h, w)), o=sfoca(np.clip(O, 0, 1), 1.0), p=420)
@functools.lru_cache(None)
def corolla(n=520):
    """Fermaglio della Sciamana: corolla a otto petali con la campanella in mezzo."""
    c = Creta(n, 1.0, 1.0)
    for g, (r0, r1, w, b) in enumerate(((.30, .96, .22, .04), (.20, .66, .17, .20))):
        for i in range(8): a = (i + .5 * g) * math.pi / 4 + .39; c.corda([(math.cos(a) * r0, math.sin(a) * r0), (math.cos(a) * (r0 + r1) / 2, math.sin(a) * (r0 + r1) / 2), (math.cos(a) * r1, math.sin(a) * r1)], w * .55, .03, .24, .12, base=b, rm=w, spig=.25, spec=False); c.solco([(math.cos(a) * r0, math.sin(a) * r0), (math.cos(a) * r1 * .9, math.sin(a) * r1 * .9)], .022, .010, .08, spec=False)
    c.massa(0, 0, .24, .24, .40, base=.34, k=.01); c.solco([(-.16, .03), (0, .05), (.16, .03)], .030, .030, .16, spec=False); return _f(c)
