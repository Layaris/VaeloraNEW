"""Materiali: per ogni pezzo una funzione dipinge colore, rilievo (metri), ruvidità, metallo e trasparenza nel suo rettangolo dell'atlante.
Il colore è senza ombre: la luce la mette il motore, la cavità la mette l'occlusione cotta."""
import math
import numpy as np
from PIL import Image, ImageDraw
from disegni import *
from geo import liscio, interp, norm
def hx(s): s = s.lstrip('#'); return np.array([int(s[i:i+2], 16) / 255 for i in (0, 2, 4)])
SEME = [0]
def rumore(h, w, cella, ottave=3, s=None):
    if s is None: SEME[0] += 1; s = SEME[0]
    rs = np.random.RandomState(s); o = np.zeros((h, w)); a, t = 1., 0.
    for _ in range(ottave):
        gh, gw = max(3, int(h / cella) + 3), max(3, int(w / cella) + 3); g = rs.rand(gh, gw).astype(np.float32); H, W = int(gh * cella) + 1, int(gw * cella) + 1
        o += a * ridim(g, max(H, h), max(W, w))[:h, :w]; t += a; a *= .5; cella = max(1.0, cella / 2)
    return np.clip(o / t, 0, 1)
def graffi(h, w, n, lung, sp=1, s=None):
    rs = np.random.RandomState(s if s is not None else n); im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, l = rs.rand() * w, rs.rand() * h, rs.rand() * 6.28, lung * (rs.rand() ** 2 + .1); d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill=int(90 + rs.rand() * 165), width=sp)
    return sfoca(np.asarray(im).astype(float) / 255, .6)
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(t) else t)

class R:
    """Contesto di pittura: P posizione 3D per pixel, U e V in metri (V verso il basso), dim del pezzo, ppm pixel per metro."""
    def __init__(s, pezzo, P, mask, w, h, ppm):
        s.p, s.P, s.mask, s.w, s.h, s.ppm = pezzo, P, mask, w, h, ppm; s.U, s.V = np.meshgrid((np.arange(w) + .5) / ppm, (np.arange(h) + .5) / ppm); s.W, s.H = w / ppm, h / ppm
    def n(s, metri, ott=3, seme=None): return rumore(s.h, s.w, max(1.5, metri * s.ppm), ott, seme)
    def foglio(s): return Foglio(s.h, s.w, s.ppm)
    def pieno(s, c): return np.broadcast_to(hx(c) if isinstance(c, str) else c, (s.h, s.w, 3)).copy()
    def orlo(s, d=0): return np.minimum.reduce([s.U, s.W - s.U, s.V, s.H - s.V])
    def bordo(s):
        """Distanza in metri dal contorno vero del pezzo (anche ritagliato)."""
        m = np.pad(s.mask.astype(float), 1); d = np.zeros_like(m); r = 1; c = m > .5; passo = max(1, int(.001 * s.ppm)); 
        for _ in range(60):
            if not c.any(): break
            d[c] += 1; e = c.copy(); e[1:] &= c[:-1]; e[:-1] &= c[1:]; e[:, 1:] &= c[:, :-1]; e[:, :-1] &= c[:, 1:]; c = e
        return d[1:-1, 1:-1] / s.ppm

# ---------------------------------------------------------------- basi
def tela(r, col, trama=.0011, usura=.25, scuro=.5, col2=None, nuvole=1.0, filo=.06):
    a, b = r.n(.09), r.n(.012, 2); c = r.pieno(col) * (.97 + .30 * nuvole * (a[..., None] - .5) + .16 * (b[..., None] - .5))
    if col2 is not None: c = mix(c, r.pieno(col2), np.clip(r.n(.05, 4) * 3 - 1.7, 0, 1) * usura)
    k = 2 * np.pi / max(trama, 2.6 / r.ppm); t = np.sin((r.U + r.V) * k) * .5 + np.sin((r.U - r.V) * k) * .5
    c = c * (1 + filo * t[..., None]); h = t * .002 * filo + (r.n(.03, 3) - .5) * .0012 + (r.n(.006, 2) - .5) * .0003; return dict(c=c, h=h, r=np.full(a.shape, .88) - .08 * b, m=np.zeros(a.shape))
def cuoio(r, col, usura=.5, lucido=.52, fine=1.0):
    a, b, g = r.n(.05 * fine), r.n(.0035, 3), r.n(.012 * fine, 4); c = r.pieno(col) * (.72 + .5 * a[..., None]) * (.88 + .24 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 9000), .03 * r.ppm, s=int(r.w))
    u = np.clip(g * 3.2 - 1.9, 0, 1) * usura; c = mix(c, r.pieno(np.minimum(hx(col) * 2.1 + .07, .6)), np.clip(u * .55 + sg * .45 * usura, 0, 1)); cre = np.abs(r.n(.014, 3) - .5) < .012
    c = c * (1 - .35 * sfoca(cre.astype(float), .7)[..., None]); return dict(c=c, h=(b - .5) * .0005 - sg * .0003 - sfoca(cre.astype(float), .8) * .0004 + a * .0006, r=lucido + .16 * b - .10 * a + .1 * u, m=np.zeros(a.shape))
def ferro(r, col='#6E655C', usura=.6):
    a, b = r.n(.04, 4), r.n(.006, 3); c = r.pieno(col) * (.55 + .55 * a[..., None]) * (.85 + .3 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 16000), .025 * r.ppm, s=int(r.h) + 7); c = mix(c, r.pieno('#B8AB9C'), sg * usura * .6)
    rug = np.clip(r.n(.03, 4) * 3 - 1.9, 0, 1); c = mix(c, r.pieno('#4A2E1E'), rug * .45); return dict(c=c, h=(b - .5) * .0004 - sg * .0002, r=np.clip(.40 + .22 * b + .25 * rug - .1 * sg, 0, 1), m=1 - rug * .55)
def oro_su(d, r, f, alto, col='#8C7048', scava=True, metallo=.8, ruv=.46):
    """Posa metallo dorato in rilievo dove f>0: chiaro sui pieni, bruno negli incavi."""
    b, q = r.n(.008, 3), r.n(.024, 3); s = sfoca(f, max(.8, .0010 * r.ppm)); g = np.clip(f, 0, 1); cc = mix(r.pieno('#24160B'), r.pieno(col) * .86, np.clip(s * 1.3 - .30 + (b - .5) * .7 + (q - .5) * .8, 0, 1)); cc = mix(cc, r.pieno('#CDB68E'), np.clip(s * 2.4 - 1.75, 0, 1) * np.clip(b * 3 - 1.5, 0, 1) * .55 * np.clip(metallo * 2 - .8, 0, 1)); d['c'] = mix(d['c'], cc, g); d['h'] = d['h'] + s * alto
    if scava: d['c'] = d['c'] * (1 - .45 * np.clip(sfoca(f, .0022 * r.ppm) - g, 0, 1))[..., None]
    d['m'] = d['m'] * (1 - g) + metallo * g; d['r'] = d['r'] * (1 - g) + (ruv + .2 * b) * g; return d
def oro_da(r, lu, ri, col='#A38A62', alto=.004, scuro='#1E1409'):
    """Metallo da rilievo della bozza: colore dalla luminosità (cavità scure, pieni caldi)."""
    b = r.n(.004, 3); t = np.clip(lu * .75 + ri * .35 + (b - .5) * .16, 0, 1); x = [0, .25, .55, .8, 1]; K = np.stack([hx(scuro), hx('#3E2B19'), hx('#7A5F3E'), hx(col) * 1.08, hx('#A98548')]); c = np.stack([np.interp(t, x, K[:, i]) for i in range(3)], -1)
    return dict(c=c, h=sfoca(ri, .8) * alto + (b - .5) * .0002, r=np.clip(.70 - .30 * t + .1 * b, .2, 1), m=np.clip(.35 + t * 1.2, 0, 1))
def cucitura(d, r, dist, a=.0045, passo=.006, col='#8C6A44'):
    """Impuntura a distanza a dal bordo; dist = distanza dal bordo in metri, passo lungo U+V."""
    f = np.clip(1 - np.abs(dist - a) / .0009, 0, 1) * ((((r.U + r.V) / passo) % 1) < .62); d['c'] = mix(d['c'], r.pieno(col), f * .8); d['h'] = d['h'] + f * .0005 - np.clip(1 - np.abs(dist - a) / .0018, 0, 1) * .0005; return d
def spigolo(d, r, dist, w=.0022, col=None, k=.6):
    f = np.clip(1 - dist / w, 0, 1) * (.4 + .9 * r.n(.008, 3)); d['c'] = d['c'] * (1 + k * f[..., None]) + .03 * f[..., None] if col is None else mix(d['c'], r.pieno(col), np.clip(f * k * 1.6, 0, 1)); d['r'] = d['r'] - .12 * f; return d
def borchie(r, pts, raggio):
    f = np.zeros((r.h, r.w))
    for x, y in pts: q = np.hypot(r.U - x, r.V - y) / raggio; f = np.maximum(f, np.sqrt(np.clip(1 - q * q, 0, 1)))
    return f
def fila(a, b, passo): n = max(1, int((b - a) / passo)); return a + (np.arange(n) + .5) * (b - a) / n

# ---------------------------------------------------------------- pelle
PELLE = '#99725B'
def pelle(r, col=PELLE, vene=1.0):
    a, b, p = r.n(.08), r.n(.018, 3), r.n(.0022, 2); c = r.pieno(col) * (.93 + .14 * a[..., None]) * (.95 + .10 * b[..., None]); ros = liscio(.38, .85, r.n(.05, 3)); c = c * mix(np.ones(3), np.array([1.01, .985, .975]), ros * .45)
    v = np.clip(1 - np.abs(r.n(.05, 2, 77) - .5) / .010, 0, 1) * np.clip(r.n(.09, 1, 5) * 3 - 1.2, 0, 1); v = sfoca(v, .0014 * r.ppm); c = c * mix(np.ones(3), np.array([.95, .97, 1.0]), v * .8 * vene)
    return dict(c=c, h=(p - .5) * .00034 + v * .0007 * vene, r=.50 + .10 * b + .08 * p, m=np.zeros(a.shape))
# ---------------------------------------------------------------- busto
BLU, ROSSO, CUOIO, NERO, ORO = '#414A60', '#572A24', '#46281B', '#30251E', '#A38A62'
def d_bavero(r):
    """Bavero di cuoio nero con filo rosso sottile sull'orlo, un'impuntura e una costa in rilievo; in piedi, intorno al collo, è cuoio blu ardesia, liso, orlato di rosso (nono giro)."""
    d = cuoio(r, '#20150F', .22, .56); u = r.U; t = np.minimum(u, r.W - u); z = r.P[..., 2]; bl = cuoio(r, '#343B4C', .22, .46); g = liscio(1.540, 1.566, z); ro = cuoio(r, '#381512', .5, .55); f = np.maximum(liscio(.0050, .0040, t), np.clip(1.6 - np.abs(z - 1.5660) / .0026, 0, 1))
    for m, e in ((bl, g), (ro, f)):
        for k in 'chrm': d[k] = mix(d[k], m[k], e) if k == 'c' else d[k] * (1 - e) + m[k] * e
    q = np.clip(1.3 - np.abs(t - .0135) / .0016, 0, 1) * (1 - g); d['h'] = d['h'] + f * .0012 + q * .0010; d['c'] = d['c'] * (1 + .25 * q)[..., None]; k = cucitura({a: b.copy() for a, b in d.items()}, r, t, .0088, .0065, '#6E5236'); return {a: mix(k[a], d[a], g) if a == 'c' else k[a] * (1 - g) + d[a] * g if a in k and np.ndim(k[a]) == 2 else k[a] for a in k}
def fascia(r, col, passo=.055, br=.0050, cuc=True, orlo_col=None):
    """Cinghia: V o U è il lato corto. Bordo consumato, doppia impuntura, borchie."""
    corto_u = r.W < r.H; s = r.U if corto_u else r.V; l = r.V if corto_u else r.U; S, L = (r.W, r.H) if corto_u else (r.H, r.W); d = cuoio(r, col, .45, .50, .6); t = np.minimum(s, S - s) - .004; d['h'] = d['h'] + liscio(0, .003, t) * .0010
    if cuc: d = cucitura(d, r, t, .0040)
    d = spigolo(d, r, np.maximum(t, 0), .0028, k=.9)
    if passo: f = borchie(r, [((S / 2, x) if corto_u else (x, S / 2)) for x in fila(0, L, passo)], br); d = oro_su(d, r, np.clip(f * 1.6, 0, 1), .0022)
    return d
def d_cintura(r):
    d = fascia(r, '#30201A', None); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); f = r.foglio(); q = (lambda a, b: (b, a)) if r.W < r.H else (lambda a, b: (a, b))
    for i, x in enumerate(fila(0, L, .042)):
        if i % 3 == 1: f.linea([q(x - .020, S/2), q(x - .010, S/2 - .012), q(x + .010, S/2 - .012), q(x + .020, S/2), q(x + .010, S/2 + .012), q(x - .010, S/2 + .012)], .0028, True); f.area([q(x - .007, S/2), q(x, S/2 - .007), q(x + .007, S/2), q(x, S/2 + .007)])
        else: f.area([q(x - .005, S/2), q(x, S/2 - .005), q(x + .005, S/2), q(x, S/2 + .005)])
    return oro_su(d, r, f.mappa(), .0022)
def d_corpetto(r):
    d = cuoio(r, NERO, .5, .50); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); f = r.foglio(); q = (lambda a, b: (b, a)) if r.W < r.H else (lambda a, b: (a, b)); xs = fila(0, L, .055)
    for i, x in enumerate(xs): 
        e = np.abs(l - x); d['h'] = d['h'] - np.clip(1 - e / .0016, 0, 1) * .0014; d['c'] = d['c'] * (1 - .4 * np.clip(1 - e / .0016, 0, 1))[..., None]
    n = 80; xx = np.linspace(0, L, n * 2); f.linea([q(x, S * .52 + .010 * abs(math.sin(x * math.pi / .11)) - .012) for x in xx], .0024); f.linea([q(x, S * .52 + .010 * abs(math.sin(x * math.pi / .11)) - .004) for x in xx], .0012); return oro_su(d, r, f.mappa(), .0016)
def d_giromanica(r):
    d = fascia(r, '#3A2620', None); s, S = (r.U, r.W) if r.W < r.H else (r.V, r.H); ro = cuoio(r, '#592825', .4, .7); f = liscio(S * .56, S * .53, s)
    for k in 'chrm': d[k] = mix(d[k], ro[k], f) if k == 'c' else d[k] * (1 - f) + ro[k] * f
    g = np.clip(1 - np.abs(s - S * .545) / .0016, 0, 1); return oro_su(d, r, g, .0010)
def d_gallone(r):
    d = tela(r, '#5C4422', usura=.2); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); k = np.abs(((l / .018) % 1) - .5) * 2; z = np.clip(1 - np.abs((s / S - .5) * 2.4 - (k * 2 - 1) * .8) / .28, 0, 1); z = np.maximum(z, np.clip(1 - np.abs(np.abs(s - S / 2) - S * .32) / .0012, 0, 1)); return oro_su(d, r, z, .0008, metallo=.8, ruv=.42)
def d_punta(r):
    d = cuoio(r, '#592F27', .5); b = r.bordo(); d = oro_su(d, r, np.clip(1 - np.abs(b - .005) / .0045, 0, 1), .0018); f = borchie(r, [(x, .012 + abs(x - r.W / 2) * -.1 + .012) for x in fila(.02, r.W - .02, .032)], .004); return oro_su(d, r, np.clip(f * 1.5, 0, 1), .002)
def d_corda(r):
    """Corda rossa a trefoli; ogni terzo giro un filo d'oro ritorto, consumato a tratti."""
    d = tela(r, '#6A251B', .0016, usura=.30, col2='#47170F'); q = (r.U * 1.2 + r.V) / .0065; t = np.sin(q * 2 * np.pi); d['h'] = d['h'] + t * .0007; d['c'] = d['c'] * (.82 + .26 * t[..., None]); o = np.clip(1.3 - np.abs(((q / 3) % 1) - .5) / .085, 0, 1) * np.clip(r.n(.03, 3) * 4 - 1.3, 0, 1); d['c'] = mix(d['c'], r.pieno('#A07C46') * (.8 + .4 * r.n(.002, 2))[..., None], o * .9); d['h'] = d['h'] + o * .0005; return d
def d_treccia_piatta(r):
    d = tela(r, '#6F2F2C', .0014, usura=.3); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.sin((l + np.abs(s - S / 2) * 1.5) * 2 * np.pi / .017); d['h'] = d['h'] + t * .0020; d['c'] = d['c'] * (.80 + .26 * t[..., None]); return d
def d_nappa(r):
    d = tela(r, '#4C1D18', .002, usura=.2); st = ridim(np.random.RandomState(5).rand(2, max(4, r.w // 3)), r.h, r.w); or_ = ridim(np.random.RandomState(8).rand(1, max(4, r.w // 4)) * np.ones((2, 1)), r.h, r.w); d['c'] = mix(d['c'], r.pieno('#8E6C3A'), np.clip(or_ * 6 - 4.4, 0, 1) * .7); d['c'] = d['c'] * (.65 + .52 * st[..., None]); d['h'] = d['h'] + st * .002; d['a'] = (r.V < r.H * (.90 + .10 * st)).astype(float); return d
def d_oro(r): return oro_da(r, np.clip(.45 + .5 * r.n(.01, 3), 0, 1), r.n(.006, 2), alto=.0006)

# ---------------------------------------------------------------- stoffe che pendono
def strappo(r, prof=.05, seme=1, lati=.004):
    """Trasparenza dell'orlo: denti lunghi e corti, fili, qualche buco vicino al fondo."""
    rs = np.random.RandomState(seme); g = r.g_v; n = ridim(rs.rand(1, max(3, int(r.W / .022))) * np.ones((2, 1)), r.h, r.w, Image.BILINEAR) * .65 + ridim(rs.rand(1, max(4, int(r.W / .006))) * np.ones((2, 1)), r.h, r.w, Image.BILINEAR) * .35; a = (g > n * prof + .001).astype(float)
    b = r.n(.02, 3, seme + 40); L = np.minimum(r.U, r.W - r.U); a *= (L > lati * r.n(.012, 3, seme + 50) * (1 - np.clip(g * 3, 0, .9))).astype(float); return a
def banda_oro(d, r, fo, alta, largo=0.0, b=None):
    """Gallone tessuto in fondo al telo: filo d'oro spento, greca scura, due cordoncini ai bordi."""
    q = fo if b is None else np.minimum(fo, b * alta / largo); f = liscio(alta, alta - .0012, q); y = q / alta; l = r.U + .4 * r.V; q = q + .004 * (r.n(.012, 3) - .5); k = tela(r, '#4E3820', .0016, usura=.7, col2='#2C1D11'); g = np.abs(((l / .026) % 1) - .5) * 2; gr = np.clip(1.4 - np.abs(np.abs(y - .5) * 2.6 - g) / .16, 0, 1) * np.clip(r.n(.007, 3) * 3 - .8, 0, 1); co = np.maximum(np.clip(1 - np.abs(y - .90) / .07, 0, 1), np.clip(1 - np.abs(y - .12) / .07, 0, 1)); us = np.clip(r.n(.010, 3) * 3 - .3, .2, 1)
    k['c'] = mix(k['c'], r.pieno('#9C7843'), np.maximum(gr * .85, co) * us); k['h'] = k['h'] + np.maximum(gr, co) * .0010
    for c_ in 'chr': d[c_] = mix(d[c_], k[c_], f) if c_ == 'c' else d[c_] * (1 - f) + k[c_] * f
    d['m'] = np.maximum(d['m'] * (1 - f), f * .4 * np.maximum(gr, co)); d['h'] = d['h'] + f * .0012; return d
def d_tabarro(r):
    d = tela(r, BLU, .0026, usura=.08, col2='#2B3040', nuvole=.06, filo=.14); x, v, W, H = r.U, r.V, r.W, r.H; ro = tela(r, ROSSO, .0026, usura=.3, col2='#3D1A18', nuvole=.4, filo=.10); bl_ = W * (.17 + .07 * v / H) + .006 * np.sin(v * 22); br_ = W * .935 + .003 * np.sin(v * 17); so = sfoca(((x < bl_) | (x > br_)).astype(float), 1)
    for k in 'chrm': d[k] = mix(d[k], ro[k], so) if k == 'c' else d[k] * (1 - so) + ro[k] * so
    # sotto la fibbia il panno tirato fa pieghe a V che si spengono scendendo
    xv = np.abs(x - W * .56); an = np.sin((v - .30 * xv - 2.2 * xv ** 2) * 2 * np.pi / .082 + 3.0 * r.n(.05, 2)); an = np.sign(an) * np.abs(an) ** 1.3 * liscio(.0, .05, v) * liscio(H * .34, H * .12, v) * (.4 + .9 * r.n(.06, 2)); d['h'] = d['h'] + an * .0022; d['c'] = d['c'] * (1 + .03 * np.clip(an, 0, 1) - .04 * np.clip(-an, 0, 1))[..., None]
    d = cadute(d, r, .80, .026); f = r.foglio(); G = lambda *P: [(W * a, H * b) for a, b in P]
    # ricamo fitto nella metà bassa, come sulla tavola; sopra la stoffa è nuda e consumata
    tralcio(f, G((.86, .36), (.78, .27), (.62, .30), (.50, .25)), .0135, 4, .0034); tralcio(f, G((.30, .52), (.34, .42), (.46, .36), (.62, .39)), .0140, 5, .0034, -1); tralcio(f, G((.84, .40), (.72, .47), (.52, .46), (.36, .54), (.33, .66)), .0150, 6, .0036); tralcio(f, G((.32, .72), (.40, .80), (.34, .88), (.46, .93)), .0150, 5, .0036, -1); tralcio(f, G((.50, .92), (.64, .84), (.80, .86), (.90, .78), (.86, .68), (.92, .56)), .0155, 7, .0036); tralcio(f, G((.56, .80), (.70, .77), (.78, .80)), .0110, 3, .0030, -1)
    tralcio(f, G((.10, .97), (.15, .88), (.08, .78), (.14, .68), (.08, .58), (.13, .48), (.07, .38), (.12, .28), (.07, .18), (.10, .08)), .0110, 13, .0032)
    mac = np.clip(r.n(.012, 4) * 4.2 - 2.75, 0, 1) * (1 - so); d['c'] = mix(d['c'], r.pieno('#4A2320'), mac * .3)
    # medaglione: il drago della casata, ricamato a filo
    import scultura, pittura
    U_, V_ = (x - W * .580) / .190 + .5, (v - H * .640) / .178 + .5; D = scultura.emblema(); h_, m_ = pittura.tavoletta(D, U_, V_); de = np.clip((h_ - sfoca(h_, .0030 * r.ppm)) * 9 + .55, 0, 1); dr = m_ * de * ((U_ > 0) & (U_ < 1) & (V_ > 0) & (V_ < 1))
    m = np.maximum(f.mappa(), dr); fo = r.g_v; m = np.maximum(m, np.clip(1 - np.minimum(np.abs(x - bl_), np.abs(x - br_)) / .0020, 0, 1)); m = np.maximum(m, np.clip(1 - np.abs(np.minimum(x, W - x) - .009) / .0016, 0, 1) * (v > .03)); m = m * np.clip(r.n(.012, 3) * 3.5 - .30, 0, 1); d = oro_su(d, r, m, .0012, '#A5834F', metallo=.72, ruv=.42); d = banda_oro(d, r, fo, .036); d['a'] = strappo(r, .034, 2, .002); return d
def cadute(d, r, forza=1.0, passo=.030):
    """Panno che pende: canne lunghe e irregolari, più fonde verso il basso, scure in valle e appena chiare sulla cresta."""
    q = np.random.RandomState(int(r.w) + 13); n = max(4, int(r.W / passo)); a = ridim(q.rand(3, n), r.h, r.w); b = ridim(q.rand(4, n * 2 + 1), r.h, r.w); f = sfoca(.65 * a + .35 * b, .007 * r.ppm); f = (f - f.mean()) / (f.std() + 1e-6); k = forza * (.55 + .45 * liscio(0, .5, r.V / r.H))
    d['c'] = d['c'] * (1 + k * (.10 * np.clip(f, 0, 1.6) - .15 * np.clip(-f, 0, 1.8)))[..., None]; d['h'] = d['h'] + k * f * .0036; return d
def d_dietro_rosso(r):
    """Telo rosso intero: filetto d'oro sui lati, fiore ricamato in basso, gallone sul fondo a punta."""
    d = cadute(tela(r, '#572A24', usura=.5, col2='#381A17'), r); x, W, H = r.U, r.W, r.H; f = r.foglio(); b = np.minimum(x, W - x); fo = r.g_v; m = np.clip(1 - np.abs(b - .007) / .0016, 0, 1) * (r.V > .02); m = np.maximum(m, np.clip(1 - np.abs(b - .015) / .0009, 0, 1) * (r.V > .02))
    tralcio(f, [(W * .5, H * .76), (W * .66, H * .70), (W * .60, H * .60), (W * .50, H * .54)], .0140, 4, .0034); tralcio(f, [(W * .5, H * .76), (W * .34, H * .70), (W * .40, H * .60), (W * .50, H * .54)], .0140, 4, .0034, -1); m = np.maximum(m, f.mappa()); m = m * np.clip(r.n(.012, 3) * 3.2 - .4, 0, 1); d = oro_su(d, r, m, .0010, '#A5834F', metallo=.72, ruv=.42); d = banda_oro(d, r, fo, .034); d['a'] = strappo(r, .012, 6, .002); return d
def d_dietro_blu(r):
    d = cadute(tela(r, '#343A49', usura=.25, col2='#202330', nuvole=.35, filo=.09), r); x, W = r.U, r.W; f = r.foglio(); b = np.minimum(x, W - x); fo = r.g_v; m = np.clip(1 - np.abs(b - .008) / .0016, 0, 1) * (r.V > .02); 
    H = r.H; tralcio(f, [(W * .22, H * .80), (W * .45, H * .74), (W * .70, H * .80), (W * .84, H * .66), (W * .74, H * .50), (W * .84, H * .36)], .0165, 7, .0030); tralcio(f, [(W * .20, H * .66), (W * .30, H * .52), (W * .20, H * .38)], .0110, 3, .0024)
    m = np.maximum(m, f.mappa()); m = m * np.clip(r.n(.012, 3) * 3.2 - .4, 0, 1); d = oro_su(d, r, m, .0010, metallo=.72, ruv=.42); d = banda_oro(d, r, fo, .034); d['a'] = strappo(r, .012, 9, .002); return d
def d_striscia(r): d = cadute(tela(r, ROSSO, usura=.6, col2='#371716'), r, 1.2, .018); f = r.foglio(); ramo(f, r.W * .5, r.H * .55, .15, 1.57, 5, .0030, .012); m = f.mappa() * np.clip(r.n(.012, 3) * 3 - .6, 0, 1); d = oro_su(d, r, m, .0009, metallo=.7, ruv=.45); d['a'] = strappo(r, .05, 12, .003); return d
def d_straccio(r): d = cadute(tela(r, '#4C1F1A', usura=.5, col2='#331614'), r, 1.2, .022); b = r.g_v; d = oro_su(d, r, np.clip(1 - np.abs(b - .07) / .0022, 0, 1) * np.clip(r.n(.02, 3) * 3 - 1, 0, 1), .0008, metallo=.7, ruv=.45); d['c'] = d['c'] * (.7 + .3 * liscio(0, .12, b))[..., None]; x = r.U / r.W; tg = np.abs((x * 3 + .14 * np.sin(r.V * 14)) % 1 - .5) * 2; a = strappo(r, .16, 15, .003); d['a'] = a * (tg < .985 - .42 * liscio(.14, .0, b) - .10 * liscio(.42, .12, b)); return d
def d_pantaloni(r):
    d = tela(r, '#443B3A', .0034, usura=.6, col2='#373132'); u = r.U / r.W; z = r.P[..., 2]; pol = liscio(.75, .47, z) * r.n(.06, 4); d['c'] = mix(d['c'], r.pieno('#5E5147'), pol * .25)
    for q, w, c in ((.25, .0022, '#8A2A20'), (.272, .0014, '#8A2A20'), (0.53, .0017, '#3A302B'), (.78, 0, None)):
        e = np.abs(r.U - q * r.W - .010 * np.sin(z * 9)); 
        if c: f = np.clip(1 - e / w, 0, 1) * (1 if q == .53 else np.clip(r.n(.02, 3) * 4 - .8, 0, 1)); d['c'] = mix(d['c'], r.pieno(c), f * .85); d['h'] = d['h'] + f * .0006
        else: f = np.clip(1 - e / .0022, 0, 1); d['h'] = d['h'] - f * .0016; d['c'] = d['c'] * (1 - .22 * f)[..., None]
    return d

# ---------------------------------------------------------------- ferro delle gambe e delle braccia
def d_tomaia(r):
    d = cuoio(r, '#1E1917', .6, .46); y = r.P[..., 1]; 
    for q in (.02, -.075): e = np.abs(y - q); k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .005)
    pol = liscio(.075, .02, r.P[..., 2]) * r.n(.03, 4); d['c'] = mix(d['c'], r.pieno('#6B5640'), pol * .35); d['r'] = d['r'] + pol * .3; return d
