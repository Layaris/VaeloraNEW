"""Disegni: rilievi ricavati dalle bozze di Daniele (fibbia, emblema, placca) e ricami nostri disegnati con il codice."""
import os, math, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
QUI = os.path.dirname(os.path.abspath(__file__)); DET = os.path.join(QUI, '../../../../riferimenti/daniele/dettagli')
def sfoca(a, r):
    if r <= 0: return a
    if a.ndim == 3: return np.stack([sfoca(a[..., i], r) for i in range(a.shape[2])], -1)
    n = max(1, int(math.ceil(r * 3))); k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum()
    def riga(x):
        p = np.pad(x, ((0, 0), (n, n)), mode='edge'); L = p.shape[1] + 2 * n; F = np.fft.irfft(np.fft.rfft(p, L, axis=1) * np.fft.rfft(k, L)[None], L, axis=1); return F[:, 2 * n:2 * n + x.shape[1]]
    return riga(riga(a.astype(float)).T).T
def ridim(a, h, w, m=Image.BICUBIC): return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), m))
@functools.lru_cache(None)
def bozza(nome): return np.asarray(Image.open(os.path.join(DET, nome + '.png')).convert('RGB')).astype(float) / 255
def ritaglio(nome, x0, y0, x1, y1, h, w): return np.clip(np.stack([ridim(bozza(nome)[y0:y1, x0:x1, i], h, w, Image.LANCZOS) for i in range(3)], -1), 0, 1)
def lum(a): return a @ np.array([.3, .59, .11])
def campiona(a, nv, nu):
    """Valori della mappa sui nodi della griglia (bilineare, dopo una sfocatura adatta al passo)."""
    h, w = a.shape; b = sfoca(a, min(h / nv, w / nu) * .30); y = np.linspace(0, h - 1, nv); x = np.linspace(0, w - 1, nu); yi = np.minimum(y.astype(int), h - 2); xi = np.minimum(x.astype(int), w - 2); fy, fx = (y - yi)[:, None], (x - xi)[None]
    return b[yi][:, xi] * (1 - fy) * (1 - fx) + b[yi + 1][:, xi] * fy * (1 - fx) + b[yi][:, xi + 1] * (1 - fy) * fx + b[yi + 1][:, xi + 1] * fy * fx
def poligono(pts, h, w, sf=1.0):
    im = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(im).polygon([(x * w * 2, y * h * 2) for x, y in pts], fill=255); return sfoca(np.asarray(im.resize((w, h), Image.BOX)).astype(float) / 255, sf)
def norma(a, lo=2, hi=98): l, h = np.percentile(a, [lo, hi]); return np.clip((a - l) / (h - l), 0, 1)
def rilievo(rgb, raggio):
    """Altezza dalla luminosità: si toglie la luce larga, si tengono i pieni e i vuoti."""
    l = lum(rgb); b = norma(l / (sfoca(l, raggio) * .75 + .25 * l.mean() + .03)); return sfoca(b, 1.2)

@functools.lru_cache(None)
def fibbia():
    n = 512; c = ritaglio('fibbia', 113, 16, 218, 133, n, n); l = lum(c)
    # contorno a fiamma, seguito sulla bozza
    P = [(.03,.13),(.10,.10),(.17,.17),(.22,.05),(.33,.15),(.42,.12),(.53,.0),(.60,.14),(.70,.15),(.80,.06),(.90,.08),(.955,.02),(.98,.12),(.94,.26),(.99,.30),(.93,.42),(1.0,.52),(.93,.60),(.95,.72),(.86,.78),(.83,.90),(.72,.93),(.64,.94),(.60,1.0),(.52,.93),(.44,.86),(.33,.88),(.24,.80),(.17,.80),(.20,.70),(.08,.68),(.05,.58),(.10,.52),(.02,.44),(.09,.40),(.03,.30),(.13,.29)]
    m = poligono(P, n, n, 2); r = rilievo(c, 60); y, x = np.mgrid[0:n, 0:n] / n; cup = np.clip(1 - ((x - .52) / .56) ** 2 - ((y - .5) / .60) ** 2, 0, 1) ** .6
    muso = np.exp(-((x - .56) / .16) ** 2 - ((y - .50) / .13) ** 2); bocca = np.exp(-((x - .57) / .17) ** 2 - ((y - .72) / .075) ** 2)
    h = np.clip(.45 * cup + .42 * r + .22 * muso - .30 * bocca * (1 - r), 0, 1.1); return dict(h=h, m=m, c=c, l=norma(l, 1, 99.5), r=r)
@functools.lru_cache(None)
def emblema():
    n = 512; c = ritaglio('retro', 122, 134, 210, 230, n, n); l = lum(c); oro = c[..., 0] - c[..., 2]; ros = c[..., 0] - c[..., 1]
    m = sfoca(((sfoca(oro, 4) > .10) | (sfoca(l, 4) > .36)).astype(float), 5)
    y, x = np.mgrid[0:n, 0:n] / n; disco = np.clip((1 - np.hypot((x - .52) / .50, (y - .49) / .52)) * 6, 0, 1); m = np.clip(m * 1.4, 0, 1) * disco
    cen = np.exp(-(np.hypot(x - .5, y - .46) / .24) ** 4); m = np.maximum(m, cen); r = rilievo(c, 50)
    return dict(h=np.clip(r * .85 + .2 * cen, 0, 1), m=m, c=c, l=norma(l, 1, 99.5), rosso=np.clip(sfoca(ros, 3) * 7 - 1.1, 0, 1) * np.exp(-(np.hypot(x - .5, y - .45) / .22) ** 4), r=r)
@functools.lru_cache(None)
def placca():
    h, w = 768, 288; im = bozza('bracciale'); ys = np.array([5, 16, 30, 50, 76, 90, 116, 133, 150, 171.]); xl = np.array([80, 58, 47, 42, 50, 57, 67, 65, 72, 98.]); xr = np.array([90, 93, 97, 102, 102, 102, 104, 105, 106, 107.])
    t = np.linspace(0, 1, h); y = 5 + t * 166; a, b = np.interp(y, ys, xl), np.interp(y, ys, xr); wide = np.maximum(b - a, 30); mid = (a + b) / 2; u = np.linspace(-.5, .5, w)
    X = mid[:, None] + u[None] * wide[:, None]; Y = np.repeat(y[:, None], w, 1); X = np.clip(X, 0, 115.9); Y = np.clip(Y, 0, 215.9); xi, yi = X.astype(int), Y.astype(int); fx, fy = (X - xi)[..., None], (Y - yi)[..., None]
    c = im[yi, xi] * (1 - fx) * (1 - fy) + im[yi, xi + 1] * fx * (1 - fy) + im[yi + 1, xi] * (1 - fx) * fy + im[yi + 1, xi + 1] * fx * fy
    P = [(.5, .0), (.66, .05), (.90, .10), (1, .20), (.97, .33), (.80, .42), (.74, .60), (.80, .74), (.95, .82), (.90, .95), (.5, 1), (.10, .95), (.05, .82), (.2, .74), (.26, .60), (.2, .42), (.03, .33), (.0, .20), (.10, .10), (.34, .05)]
    r = rilievo(c, 45); y, x = np.mgrid[0:h, 0:w]; x = x / w * 2 - 1; y = y / h; costa = np.clip(1 - np.abs(x) * 1.7, 0, 1) * .45; muso = np.exp(-(x / .55) ** 2 - ((y - .26) / .16) ** 2)
    return dict(h=np.clip(.42 * r + costa + .35 * muso, 0, 1.1), m=poligono(P, h, w, 2), c=c, l=norma(lum(c), 1, 99.5), r=r)

# ------------------------------------------------------------------ ricami nostri
class Foglio:
    """Tela in metri: linee e forme morbide, 3 volte più fitta della texture."""
    def __init__(s, h, w, ppm, k=3): s.h, s.w, s.k, s.p = h, w, k, ppm * k; s.im = Image.new('L', (w * k, h * k)); s.d = ImageDraw.Draw(s.im)
    def linea(s, pts, sp, chiusa=False):
        q = [(x * s.p, y * s.p) for x, y in pts]; q = q + q[:1] if chiusa else q; r = max(1, sp * s.p); s.d.line(q, fill=255, width=int(round(r)), joint='curve')
        for x, y in (q[0], q[-1]): s.d.ellipse([x - r/2, y - r/2, x + r/2, y + r/2], fill=255)
    def affusola(s, pts, a, b):
        q = np.array(pts) * s.p; n = len(q)
        for i in range(n - 1):
            r = (a + (b - a) * i / n) * s.p / 2; x, y = q[i]; s.d.line([tuple(q[i]), tuple(q[i+1])], fill=255, width=max(1, int(2 * r))); s.d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    def area(s, pts, v=255): s.d.polygon([(x * s.p, y * s.p) for x, y in pts], fill=v)
    def tondo(s, x, y, r, v=255): s.d.ellipse([(x - r) * s.p, (y - r) * s.p, (x + r) * s.p, (y + r) * s.p], fill=v)
    def mappa(s): return np.asarray(s.im.resize((s.w, s.h), Image.BOX)).astype(float) / 255
def voluta(f, x, y, r, ang, verso=1, giri=1.35, sp=.003, coda=1.6):
    """Ricciolo di nuvola con la coda che scappa via."""
    t = np.linspace(0, 1, 46); a = ang + verso * t * giri * 2 * np.pi; q = r * (1 - t) ** .8 + r * .10; p = np.stack([x + np.cos(a) * q, y + np.sin(a) * q], 1)
    d = np.array([-math.sin(ang), math.cos(ang)]) * verso; c = [p[0] - d * r * coda * k + np.array([math.cos(ang), math.sin(ang)]) * r * .55 * k * k for k in np.linspace(1, .05, 14)]
    f.affusola(np.vstack([c, p]), sp * .35, sp * 1.1)
def ramo(f, x, y, lung, ang, seme, sp=.003, r=.016):
    rs = np.random.RandomState(seme); n = 26; t = np.linspace(0, 1, n); a = ang + np.sin(t * 5 + rs.rand() * 6) * .55; dx = np.cumsum(np.cos(a)) * lung / n; dy = np.cumsum(np.sin(a)) * lung / n; P = np.stack([x + dx, y + dy], 1); f.affusola(P, sp * 1.1, sp * .6)
    for i, k in enumerate(range(3, n - 1, 5)): voluta(f, *P[k], r * (1.1 - .5 * t[k]) * (.8 + .4 * rs.rand()), a[k] + (1.3 if i % 2 else -1.3), 1 if i % 2 else -1, sp=sp)
    voluta(f, *P[-1], r * .8, a[-1], 1, sp=sp)
def drago(f, x, y, R, sp=.0045):
    """Medaglione nostro: drago arrotolato, corpo a spirale con cresta, testa al centro, artigli e nuvole."""
    t = np.linspace(0, 1, 160); a = -2.2 + t * 2 * np.pi * 1.55; q = R * (1 - .62 * t); P = np.stack([x + np.cos(a) * q, y + np.sin(a) * q], 1); f.affusola(P[::-1], sp * 2.6, sp * .7)
    N = np.stack([np.cos(a), np.sin(a)], 1)
    for k in range(6, 150, 6):
        b = P[k] + N[k] * sp * 1.2; s = R * .13 * (1 - .4 * abs(t[k] - .5)); T = np.array([-N[k][1], N[k][0]]); f.area([b - T * s * .4, b + N[k] * s - T * s * .5, b + T * s * .4])
    h = P[-1]; T = np.array([-N[-1][1], N[-1][0]]); n = N[-1]; s = R * .20
    f.area([h - n * s * .7, h + T * s * 1.7 - n * s * .25, h + T * s * 1.9 + n * s * .15, h + T * s * .9 + n * s * .2, h + T * s * 1.5 + n * s * .55, h + T * s * .3 + n * s * .8, h - T * s * .5 + n * s * .5])
    for k, l in ((-.5, 1.6), (.1, 1.9), (.6, 1.4)): f.affusola([h + n * s * k, h - T * s * l * .5 + n * s * (k * 1.6), h - T * s * l + n * s * (k * 2.2)], sp, sp * .2)
    for k in (35, 78, 112):
        b = P[k]; n2, T2 = N[k], np.array([-N[k][1], N[k][0]])
        for u in (-.5, 0, .5): f.affusola([b, b - n2 * R * .12 + T2 * u * R * .06, b - n2 * R * .19 + T2 * u * R * .20], sp * .8, sp * .2)
    for i in range(7): voluta(f, x + math.cos(i * .9 + .4) * R * 1.18, y + math.sin(i * .9 + .4) * R * 1.18, R * .16, i * .9, 1 if i % 2 else -1, sp=sp * .6)
def rosone(f, x, y, R, sp=.004):
    """Medaglione nostro: nuvole che girano attorno a un sole, chiuse da due cerchi intrecciati."""
    a = np.linspace(0, 2 * np.pi, 120); q = R * (1.02 + .05 * np.sin(a * 9)); q2 = R * (1.02 - .05 * np.sin(a * 9))
    for k in (q, q2): f.linea(list(zip(x + np.cos(a) * k, y + np.sin(a) * k)), sp * .7)
    for i in range(6):
        t = i * np.pi / 3; voluta(f, x + math.cos(t) * R * .62, y + math.sin(t) * R * .62, R * .27, t + 2.2, 1, 1.4, sp, 1.9); f.affusola([(x + math.cos(t + .5) * R * .20, y + math.sin(t + .5) * R * .20), (x + math.cos(t + .25) * R * .34, y + math.sin(t + .25) * R * .34), (x + math.cos(t - .15) * R * .42, y + math.sin(t - .15) * R * .42)], sp * 1.4, sp * .3)
    f.tondo(x, y, R * .15); f.tondo(x, y, R * .085, 0); f.tondo(x, y, R * .045)
    for i in range(12): t = i * np.pi / 6; voluta(f, x + math.cos(t) * R * 1.22, y + math.sin(t) * R * 1.22, R * .11, t, 1 if i % 2 else -1, sp=sp * .7)
