"""Attrezzi per disegnare e ricami nostri (nuvole, volute, rosoni, fiori), tutti fatti con il codice."""
import os, math, functools
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def sfoca(a, r):
    if r <= 0: return a
    if a.ndim == 3: return np.stack([sfoca(a[..., i], r) for i in range(a.shape[2])], -1)
    n = max(1, int(math.ceil(r * 3))); k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum()
    def riga(x):
        p = np.pad(x, ((0, 0), (n, n)), mode='edge'); L = p.shape[1] + 2 * n; F = np.fft.irfft(np.fft.rfft(p, L, axis=1) * np.fft.rfft(k, L)[None], L, axis=1); return F[:, 2 * n:2 * n + x.shape[1]]
    return riga(riga(a.astype(float)).T).T
def ridim(a, h, w, m=Image.BICUBIC): return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), m))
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
def rosone(f, x, y, R, sp=.004):
    """Medaglione nostro: nuvole che girano attorno a un sole, chiuse da due cerchi intrecciati."""
    a = np.linspace(0, 2 * np.pi, 120); q = R * (1.02 + .05 * np.sin(a * 9)); q2 = R * (1.02 - .05 * np.sin(a * 9))
    for k in (q, q2): f.linea(list(zip(x + np.cos(a) * k, y + np.sin(a) * k)), sp * .7)
    for i in range(6):
        t = i * np.pi / 3; voluta(f, x + math.cos(t) * R * .62, y + math.sin(t) * R * .62, R * .27, t + 2.2, 1, 1.4, sp, 1.9); f.affusola([(x + math.cos(t + .5) * R * .20, y + math.sin(t + .5) * R * .20), (x + math.cos(t + .25) * R * .34, y + math.sin(t + .25) * R * .34), (x + math.cos(t - .15) * R * .42, y + math.sin(t - .15) * R * .42)], sp * 1.4, sp * .3)
    f.tondo(x, y, R * .15); f.tondo(x, y, R * .085, 0); f.tondo(x, y, R * .045)
    for i in range(12): t = i * np.pi / 6; voluta(f, x + math.cos(t) * R * 1.22, y + math.sin(t) * R * 1.22, R * .11, t, 1 if i % 2 else -1, sp=sp * .7)

def fiore(f, x, y, R, giro=0., petali=5, sp=.002):
    """Fiore di pruno a contorno, con pistilli."""
    for i in range(petali):
        a = giro + i * 2 * math.pi / petali; c = (x + math.cos(a) * R * .55, y + math.sin(a) * R * .55); t = np.linspace(0, 2 * np.pi, 22); f.linea(list(zip(c[0] + np.cos(t) * R * .42, c[1] + np.sin(t) * R * .42)), sp, True); f.affusola([(x, y), (x + math.cos(a) * R * .38, y + math.sin(a) * R * .38)], sp * .8, sp * .5)
    f.tondo(x, y, R * .14)
def greca(u, v, passo, alto):
    """Meandro a gradini continuo: 1 sul filo. u lungo il bordo, v 0..alto."""
    q = (u / passo) % 1; w = v / alto; s = .11; L = lambda a, b, c, d: ((q > a) & (q < b) & (w > c) & (w < d)); return (L(0, 1, 0, s) | L(0, s * .8, 0, 1) | L(0, .72, 1 - s, 1) | L(.72 - s * .8, .72, .36, 1) | L(.30, .72, .36, .36 + s) | L(.30, .30 + s * .8, .36, .70)).astype(float)
