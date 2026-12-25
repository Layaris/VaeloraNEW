"""Materiali dei paesani: per ogni pezzo una funzione dipinge colore, rilievo (metri), ruvidità, metallo e trasparenza nel suo rettangolo dell'atlante.
Il colore è senza ombre: la luce la mette il motore, la cavità la mette l'occlusione cotta."""
import math
import numpy as np
from PIL import Image, ImageDraw
import os
from disegni import *
from geo import liscio, interp, norm
CAMBIA = {}           # tinte della persona: colore di partenza -> colore suo
STOFFA = [False]
def hx(s):
    s = CAMBIA.get(s, s).lstrip('#'); c = np.array([int(s[i:i+2], 16) / 255 for i in (0, 2, 4)])
    if STOFFA[0]:      # rossi e blu degli abiti: più bui di un quinto e un filo più spenti, come stoffa portata
        l = c.mean()
        if c[0] > 1.7 * max(c[1], c[2]) and c[0] > .3 or c[2] > 1.25 * c[0] and c[2] > .2: c = (l + (c - l) * .92) * .80
    return c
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
def tela(r, col, trama=.0011, usura=.25, scuro=.5, col2=None):
    a, b = r.n(.09), r.n(.012, 2); c = r.pieno(col) * (.94 + .09 * a[..., None] + .10 * (b[..., None] - .5))
    if col2 is not None: c = mix(c, r.pieno(col2), np.clip(r.n(.05, 4) * 3 - 1.7, 0, 1) * usura * .30)
    k = 2 * np.pi / max(trama, 2.6 / r.ppm); t = np.sin((r.U + r.V) * k) * .5 + np.sin((r.U - r.V) * k) * .5
    c = c * (1 + .06 * t[..., None]); h = t * .00012 + (r.n(.03, 3) - .5) * .0005 + (r.n(.006, 2) - .5) * .0002; return dict(c=c, h=h, r=np.full(a.shape, .97) - .06 * b, m=np.zeros(a.shape))
def cuoio(r, col, usura=.5, lucido=.52):
    a, b, g = r.n(.05), r.n(.0035, 3), r.n(.012, 4); c = r.pieno(col) * (.72 + .5 * a[..., None]) * (.88 + .24 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 9000), .03 * r.ppm, s=int(r.w))
    u = np.clip(g * 3.2 - 1.9, 0, 1) * usura; c = mix(c, r.pieno(np.minimum(hx(col) * 2.1 + .07, .6)), np.clip(u * .55 + sg * .45 * usura, 0, 1)); cre = np.abs(r.n(.014, 3) - .5) < .012
    c = c * (1 - .35 * sfoca(cre.astype(float), .7)[..., None]); return dict(c=c, h=(b - .5) * .0005 - sg * .0003 - sfoca(cre.astype(float), .8) * .0004 + a * .0006, r=lucido + .16 * b - .10 * a + .1 * u, m=np.zeros(a.shape))
def ferro(r, col='#6E655C', usura=.6):
    a, b = r.n(.04, 4), r.n(.006, 3); c = r.pieno(col) * (.55 + .55 * a[..., None]) * (.85 + .3 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 16000), .025 * r.ppm, s=int(r.h) + 7); c = mix(c, r.pieno('#B8AB9C'), sg * usura * .6)
    rug = np.clip(r.n(.03, 4) * 3 - 1.9, 0, 1); c = mix(c, r.pieno('#4A2E1E'), rug * .45); return dict(c=c, h=(b - .5) * .0004 - sg * .0002, r=np.clip(.40 + .22 * b + .25 * rug - .1 * sg, 0, 1), m=1 - rug * .55)
def oro_su(d, r, f, alto, col='#8C7048', scava=True, metallo=.78, ruv=.47):
    """Posa metallo dorato in rilievo dove f>0: chiaro sui pieni, bruno negli incavi."""
    b = r.n(.008, 3); s = sfoca(f, max(.8, .0010 * r.ppm)); g = np.clip(f, 0, 1); cc = mix(r.pieno('#5A3E20'), r.pieno(col) * 1.12, np.clip(s * 1.3 - .25 + (b - .5) * .5, 0, 1)); d['c'] = mix(d['c'], cc, g); d['h'] = d['h'] + s * alto
    if scava: d['c'] = d['c'] * (1 - .45 * np.clip(sfoca(f, .0022 * r.ppm) - g, 0, 1))[..., None]
    d['m'] = d['m'] * (1 - g) + metallo * g; d['r'] = d['r'] * (1 - g) + (ruv + .2 * b) * g; return d
def oro_da(r, lu, ri, col='#A38A62', alto=.004, scuro='#1E1409'):
    """Metallo da rilievo della bozza: colore dalla luminosità (cavità scure, pieni caldi)."""
    b = r.n(.004, 3); t = np.clip(lu * .75 + ri * .35 + (b - .5) * .16, 0, 1); x = [0, .25, .55, .8, 1]; K = np.stack([hx(scuro), hx('#3E2B19'), hx('#7A5F3E'), hx(col) * 1.08, hx('#DCC69C')]); c = np.stack([np.interp(t, x, K[:, i]) for i in range(3)], -1)
    return dict(c=c, h=sfoca(ri, .8) * alto + (b - .5) * .0002, r=np.clip(.70 - .30 * t + .1 * b, .2, 1), m=np.clip(.35 + t * 1.2, 0, 1))
# metallo antico: nero di sporco in fondo, bruno sul corpo, ottone spento sui pieni; l'argento consumato sta solo sugli spigoli vivi
RAMPE = dict(ottone=('#120C07', '#40301D', '#7D6644', '#B2966E'), bronzo=('#0E0906', '#33231A', '#604732', '#8C6B4A'), ferro=('#0E0B09', '#2E2723', '#544942', '#7E7166'))
ARGENTO = dict(ottone='#E8DABC', bronzo='#D2BF9F', ferro='#C0B7AB')
def rampa(t, nome): X = [0, .34, .70, 1]; P = [np.array([int(k[i:i+2], 16) / 255 for i in (1, 3, 5)]) for k in RAMPE[nome]]; return np.stack([np.interp(t, X, [q[i] for q in P]) for i in range(3)], -1)
def antico(r, H, alto, nome='ottone', base=.5, met=.60, ruv=.48, contr=1., arg=1., nero=1.):
    """Il colore segue l'altezza del rilievo H (0-1): scuro negli incavi, caldo sui pieni, chiaro solo dove la mano consuma."""
    px = 1. / r.ppm; f, g, q = r.n(.0045, 3), r.n(.032, 3), r.n(.012, 4); h = H * alto + (f - .5) * .00025 + (q - .5) * .0006; a = sfoca(h, .8); e = a - sfoca(a, 2.4); b = a - sfoca(a, 8.); n = lambda v: v / max(np.percentile(np.abs(v), 96), 2.2e-4); e, b = n(e), n(b); su = np.clip(e * .9 + b * .25 - .22, 0, 1); giu = np.clip(-e * .55 - b * .75 - .12, 0, 1)
    sg = graffi(r.h, r.w, int(r.W * r.H * 9000), .022 * r.ppm, s=int(r.w) + 5); de = (H - sfoca(H, 3.)) * 3.6 + (H - sfoca(H, 10.)) * 2.; t = np.clip(base + de * contr + (f - .5) * .18 + (g - .5) * .26 + (q - .5) * .26, 0, 1); us = np.clip(su * 1.2 * np.clip(q * 2.6 - .55, .1, 1) + sg * .24 * t, 0, 1) * arg; sp = np.clip(giu * 1.05 + np.clip(.40 - g, 0, 1) * .8 * (1 - su), 0, 1) * nero
    c = mix(rampa(t, nome), np.array([.045, .030, .022]), sp * .75); c = mix(c, hx(ARGENTO[nome]), us * .72); return dict(c=c, h=h - sg * .0001, r=np.clip(ruv + .24 * sp - .16 * us + .14 * (f - .5) + .12 * (g - .5), .28, .95), m=np.clip(met * (1.08 - .7 * sp) + .25 * us, 0, 1))
def martellato(r, passo=.016): a, b = r.n(passo, 1), r.n(passo * .6, 1); return np.clip(.5 + (a - .5) * .9 + (b - .5) * .4, 0, 1)
def cornice(d, r, b, larg=.0055, alto=.0022, nome='ottone', base=.62):
    """Orlo a cordone attorno al pezzo, con il filo nero dello sporco dove incontra il campo."""
    x = np.clip((b - larg) / larg, -1, 1); H = np.sqrt(1 - x * x) * (b < 2 * larg); k = antico(r, H, alto, nome, base, met=.68, ruv=.42, contr=.3, arg=.5); om = np.clip(1 - np.abs(b - 2.3 * larg) / (.8 * larg), 0, 1); d['c'] = d['c'] * (1 - .6 * om)[..., None]; h0 = d['h']; unisci_(d, k, np.clip(2.4 - np.abs((b - larg) / larg) * 2, 0, 1) * (b < 2.2 * larg)); d['h'] = h0 + H * alto - om * .0004; return d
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


def unisci_(d, k, g):
    """Dove g = 1 si passa al materiale k."""
    for q in 'chrm': d[q] = mix(d[q], k[q], g) if q == 'c' else d[q] * (1 - g) + k[q] * g
    return d
# ---------------------------------------------------------------- stoffe con le pieghe vere
def panno(r, col, usura=.25, col2=None, trama=.0011, lucido=0., sbiadito=.18):
    """Tela del colore dato; le creste delle pieghe sono un filo più chiare e consumate, gli incavi più scuri."""
    d = tela(r, col, trama, usura=usura, col2=col2); pi = getattr(r, 'piega', None)
    if r.p.nome.startswith(('manica', 'busto', 'giacca')): sbiadito = sbiadito * .45      # lì le pieghe le disegna pieghe(): le creste chiare facevano fasce
    if pi is not None: d['c'] = d['c'] * (1 + sbiadito * np.clip(pi, -1.6, 1.4))[..., None]; d['c'] = mix(d['c'], d['c'].mean(-1, keepdims=True) * np.ones(3), np.clip(pi, 0, 1) * .12)
    if hasattr(r.p, 'orlo') and r.H > .12:      # l'orlo di sotto: liso, un po' più chiaro sul filo e sporco sopra
        e = r.H - .012 - r.V; den = fili1d(r.U, 160, 51) * .6 + fili1d(r.U, 40, 52) * .4; sp = np.exp(-np.maximum(e, 0) / (.018 + .055 * den)) * usura; d['c'] = mix(d['c'], d['c'] * np.array([.56, .47, .38]) + .008, np.clip(sp * 1.1, 0, .75)); li = np.clip(1 - np.abs(e - .002) / .0035, 0, 1) * den * usura; d['c'] = d['c'] * (1 + .12 * li)[..., None]; d = cucitura(d, r, np.maximum(e, 0), .014, .008, '#d8c8a4' if d['c'].mean() < .3 else '#5a4a38')
    if lucido: d['r'] = d['r'] * (1 - lucido) + .42 * lucido - .06 * np.clip(pi if pi is not None else 0, 0, 1) * lucido
    return d
def polvere(d, r, z0=.0, z1=.45, k=.35, col='#5e452f'):
    """Terra della piazza sugli orli bassi."""
    z = r.P[..., 2]; f = np.clip((z1 - z) / (z1 - z0), 0, 1) ** 1.6 * np.clip(r.n(.05, 4) * 1.9 - .35, 0, 1) * k; d['c'] = mix(d['c'], r.pieno(col), f); d['r'] = d['r'] + .06 * f; return d
def fondo(r): return r.H - .012 * (2.1 if r.p.extra.get('orlato', True) and hasattr(r.p, 'orlo') else 0) - r.V          # distanza dall'orlo di sotto
def lati(r): return np.minimum(r.U, r.W - r.U)
def filo(e, a, w): return np.clip(1.4 - np.abs(e - a) / w, 0, 1)
def oro_tessuto(d, r, m, alto=.0008, col='#B08D55', logoro=.35): return oro_su(d, r, np.clip(m, 0, 1) * np.clip(r.n(.012, 3) * 3.4 - logoro, 0, 1), alto, col, metallo=.62, ruv=.46)
def striscia_ornata(d, r, e, l, largo, fondo_col, motivo='greca', passo=.034, oro='#B08D55', filetti=True):
    """Bordo tessuto: fondo di un altro colore, due filetti d'oro e un motivo in mezzo. e = distanza dall'orlo, l = lungo l'orlo."""
    g = liscio(largo + .0012, largo - .0012, e) * (e > -.02); 
    if fondo_col: unisci_(d, panno(r, fondo_col, .2, lucido=.25), g); d['h'] = d['h'] + g * .0010
    m = np.maximum(filo(e, largo - .0022, .0012), filo(e, .0035, .0016)) if filetti else 0 * e; a, b = .0085, largo - .0065; v = (e - a) / (b - a); q = (l / passo) % 1; dentro = (v > 0) & (v < 1)
    if motivo == 'greca': m = np.maximum(m, greca(l, e - a, b - a, b - a) * dentro)
    elif motivo == 'onda': m = np.maximum(m, dentro * np.maximum(filo(v * (b - a), (b - a) * (.5 + .36 * np.sin(q * 2 * np.pi)), .0013), filo(v * (b - a), (b - a) * (.5 - .36 * np.sin(q * 2 * np.pi)), .0013))); m = np.maximum(m, dentro * np.clip(2.2 - np.hypot(((l / passo * 2) % 1 - .5) * passo * .5, (v - .5) * (b - a)) / .0018, 0, 1))
    elif motivo == 'nuvole':
        s = passo; x = (q - .5) * s; y = (v - .5) * (b - a); rr = np.hypot(x, y); an = np.arctan2(y, x); sp = np.abs(((rr / (.30 * (b - a)) - an / (2 * np.pi)) % 1) - .5) < .20; m = np.maximum(m, dentro * sp * (rr < .46 * (b - a))); m = np.maximum(m, dentro * (filo(np.abs(x), s * .5 - .001, .0016) * (np.abs(y) < (b - a) * .3)))
    elif motivo == 'rombi': m = np.maximum(m, dentro * filo(np.abs(q - .5) * 2 * .5 * (b - a) + np.abs(v - .5) * (b - a), (b - a) * .42, .0014)); m = np.maximum(m, dentro * ((np.abs(q - .5) + np.abs(v - .5)) < .14))
    return oro_tessuto(d, r, m, oro and .0009, oro)
def ricamo(d, r, disegna, col='#B08D55', alto=.0009, logoro=.30): f = r.foglio(); disegna(f); return oro_tessuto(d, r, f.mappa(), alto, col, logoro)
def damasco(d, r, passo=.085, k=.10):
    """Disegno tono su tono della seta: medaglioni a nuvola, si legge solo di sbieco."""
    n = max(24, int(passo * r.ppm)); f = Foglio(n, n, n / passo); rosone(f, passo * .5, passo * .5, passo * .24, .0022)
    for a in range(4): x, y = passo * (a % 2), passo * (a // 2); fiore(f, x, y, passo * .20, .3, 5, .0020)
    t = f.mappa(); iy, ix = (np.arange(r.h) % n), (np.arange(r.w) % n); m = t[iy][:, ix]; d['c'] = d['c'] * (1 + k * (m - .3))[..., None]; d['r'] = d['r'] - .14 * m; d['h'] = d['h'] + m * .00025; return d

# ---------------------------------------------------------------- pelle
UV_BASE = {}; CARTELLA = ['']
def maschera_base(r, nome):
    """Maschere CC0 del corpo di base (labbra, palpebre, unghie), lette con le UV del corpo."""
    if nome not in UV_BASE: UV_BASE[nome] = np.asarray(Image.open(os.path.join(CARTELLA[0], 'textures', f'mpfb_{nome}.jpg')).convert('L')).astype(np.float32) / 255
    im = UV_BASE[nome]; u, v = r.A['uvb'][..., 0], r.A['uvb'][..., 1]; x, y = np.clip(u * 2047, 0, 2046), np.clip((1 - v) * 2047, 0, 2046); a, b = x.astype(int), y.astype(int); fx, fy = x - a, y - b; return im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy
def pelle(r, col=None):
    col = col or r.ctx.sch['pelle']; a, b, p, g = r.n(.09), r.n(.020, 3), r.n(.0024, 2), r.n(.0010 if r.ppm > 1200 else .0016, 1); c = r.pieno(col) * (.93 + .13 * a[..., None]) * (.95 + .10 * b[..., None]); ros = np.clip(r.n(.05, 3) * 2.4 - 1.1, 0, 1); c = c * mix(np.ones(3), np.array([1.03, .955, .93]), ros * .85); gia = np.clip(r.n(.07, 3) * 2.2 - 1.1, 0, 1); c = c * mix(np.ones(3), np.array([.985, .98, .93]), gia * .6); c = c * (1 + (.10 * (p - .5) + .07 * (g - .5)) * (.6 if r.ctx.sch['sesso'] == 'f' else 1))[..., None]
    fp = r.ctx.sch['volto'].get('grana') or np.clip(.30 + 1.1 * r.ctx.sch['volto'].get('eta', .3), .3, 1.) * (.75 if r.ctx.sch['sesso'] == 'f' else 1.)      # la grana cresce con l'età
    return dict(c=c, h=((p - .5) * .00034 + (g - .5) * .00018) * fp, r=.62 + .10 * b + .10 * p, m=np.zeros(a.shape))
def ricuci(d, r, k=1.):
    """Vicino al taglio del collo tutte le pelli tornano alla stessa tinta: la giunta non si vede."""
    f = liscio(.004, .045, sfoca(r.A['cuci'][..., 0], 1.)) if 'cuci' in r.A else 1.; d['c'] = mix(r.pieno(r.ctx.sch['pelle']) * .97 * k, d['c'], f); d['r'] = .69 * (1 - f) + d['r'] * f; d['h'] = d['h'] * f; return d
def d_pelle(r): return ricuci(pelle(r), r)
def vene(d, r, k=1., s=77):
    v = np.clip(1 - np.abs(r.n(.055, 2, s) - .5) / .011, 0, 1) * np.clip(r.n(.09, 1, 5) * 3 - 1.1, 0, 1); v = sfoca(v, .0014 * r.ppm) * k; d['h'] = d['h'] + v * .0010; d['c'] = d['c'] * mix(np.ones(3), np.array([.93, .97, 1.0]), v * .8); return d
def d_mano(r):
    d = vene(pelle(r), r, .6 if r.ctx.sch['sesso'] == 'm' else .15); un = maschera_base(r, 'fingernails'); un = np.clip(sfoca(un, .8), 0, 1); c = r.ctx; P = r.P; k = r.p.nome[-1]; ny = np.zeros(un.shape)
    for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        for i in (1, 2, 3):
            q = c.ossa[f'{f}_0{i}_{k}'][1]; dd = np.linalg.norm(P - q, axis=-1); ny = np.maximum(ny, np.exp(-(dd / .013) ** 2))
    ten = np.zeros(un.shape); sol = np.zeros(un.shape); H0 = c.ossa['hand_' + k][1]; M1 = [c.ossa[f'{f}_01_{k}'][1] for f in ('index', 'middle', 'ring', 'pinky')]      # tendini sul dorso, solchi tra le nocche e alle pieghe delle dita
    def segm(a, b): v = b - a; t = np.clip(((P - a) @ v) / (v @ v), 0, 1); return np.linalg.norm(P - a - t[..., None] * v, axis=-1), t
    for i, m in enumerate(M1):
        dd, t = segm(H0 + (m - H0) * .25, m); ten = np.maximum(ten, np.exp(-(np.abs((P - m) @ norm(M1[3] - M1[0])) / .0042) ** 2) * liscio(.1, .5, t) * liscio(.030, .018, dd))
        if i < 3: b = (m + M1[i + 1]) / 2; ax_ = norm(m - H0); v = P - b - ax_ * .004; sol = np.maximum(sol, np.exp(-((v @ norm(M1[3] - M1[0])) / .0040) ** 2) * np.exp(-((v @ ax_) / .014) ** 2) * liscio(.03, .02, np.linalg.norm(v, axis=-1)))
    for f in ('index', 'middle', 'ring', 'pinky'):
        for i in (2, 3): q = c.ossa[f'{f}_0{i}_{k}'][1]; ax_ = norm(q - c.ossa[f'{f}_0{i-1}_{k}'][1]); s_ = (P - q) @ ax_; gi = np.linalg.norm(P - q, axis=-1) < .016; sol = np.maximum(sol, gi * .55 * np.maximum(np.exp(-((s_ - .0022) / .0014) ** 2), np.exp(-((s_ + .0022) / .0014) ** 2)))
    fz = 1. if c.sch['sesso'] == 'm' else .35; d['h'] = d['h'] + ten * .0011 * fz - sol * .0012; d['c'] = d['c'] * mix(np.ones(3), np.array([.66, .54, .48]), sol * .75) * (1 + .05 * fz * ten)[..., None]
    d['c'] = d['c'] * mix(np.ones(3), np.array([1.03, .84, .78]), ny * .55); ru = np.sin((r.U + r.V) * 2 * np.pi / .0028 + r.n(.01, 2) * 9) * .5 + .5; d['h'] = d['h'] - ny * ru * .00035; d['c'] = mix(d['c'], r.pieno('#e2b49c'), un * .72); d['r'] = d['r'] * (1 - un) + .30 * un; d['h'] = d['h'] + un * .0006
    if c.sch.get('sporco'): d['c'] = d['c'] * V_a(.84, .75, .68); s = np.clip(r.n(.03, 4) * 2.6 - .9, 0, 1) * c.sch['sporco']; d['c'] = mix(d['c'], r.pieno('#3a2a20'), s * .55); d['r'] = d['r'] + .12 * s
    return d
def d_pelle_fabbro(r):
    """Torso nudo di chi lavora al fuoco: muscoli segnati, sudore, fuliggine, qualche bruciatura."""
    d = vene(pelle(r), r, .30); P = r.P; c = r.ctx; C = c.muscoli_(r); d['c'] = d['c'] * V_a(.79, .71, .645); d['h'] = d['h'] + C['h']; d['c'] = d['c'] * mix(np.ones(3), np.array([.88, .80, .76]), np.clip(sfoca(C['ombra'], .006 * r.ppm), 0, 1) * .7); d['c'] = d['c'] * (1 + .10 * np.clip(C['luce'], 0, 1))[..., None]
    su = np.clip(r.n(.06, 3) * 2.6 - 1.0, 0, 1) * liscio(1.0, 1.45, P[..., 2]); d['r'] = d['r'] - .20 * su; fu = np.clip(r.n(.09, 4, 41) * 2.6 - 1.10, 0, 1) * (.55 + .45 * np.clip(r.n(.012, 3, 42) * 2 - .5, 0, 1)); d['c'] = mix(d['c'], r.pieno('#2e1f17'), fu * .58); d['r'] = d['r'] + .15 * fu
    ne = np.minimum(np.linalg.norm(P - c.cap['l'], axis=-1), np.linalg.norm(P - c.cap['r'], axis=-1)); a = liscio(.0165, .012, ne); d['c'] = d['c'] * mix(np.ones(3), np.array([.66, .47, .42]), a * .9); d['h'] = d['h'] + liscio(.005, .002, ne) * .002; pe = np.clip(r.n(.0018, 1, 9) * 4 - 2.6, 0, 1) * np.exp(-(P[..., 0] / .10) ** 2) * liscio(1.24, 1.32, P[..., 2]) * (P[..., 1] < c.ossa['neck_01'][1][1] - .06); d['c'] = mix(d['c'], r.pieno('#3a2a22'), pe * .22); return ricuci(d, r, V_a(.86, .79, .74))
def onde(L, dir_, passo, fase=0.): return np.sin((L @ np.asarray(dir_, float)) * 2 * np.pi / passo + fase)
def sopracciglia(r, x, z, S, ex, ez):
    """Peli uno per uno: radice sulla linea del sopracciglio, dritti verso l'alto al centro del viso e coricati verso la tempia."""
    rs = np.random.RandomState(17); O = np.zeros(z.shape); cen = lambda q: ez + S.get('alto', .0205) + S.get('arco', .004) * np.sin(np.clip(q, 0, 1) * 2.6) + S.get('sale', .002) * np.clip(q, 0, 1); a0, lu = ex * S.get('da', .34), ex * S.get('lungo', 1.40) * .78; lar = S.get('largo', .0040) * 1.05; ok = (z > ez + .004) & (z < ez + .045) & (np.abs(x) < ex * 2.4); xx, zz = x[ok], z[ok]; o = np.zeros(len(xx)); w = max(.00020, .55 / r.ppm)
    for lato in (-1, 1):
        ax = xx * lato
        for i in range(int(S.get('peli', 330 if r.ctx.sch['sesso'] == 'm' else 200))):
            q = rs.beta(1.35, 1.45); sp = lar * np.interp(q, [0, .10, .45, .8, 1], [.60, 1.0, 1.1, .72, .30]); t = rs.uniform(-1, .75); X0, Z0 = a0 + q * lu, cen(q) + t * sp * .75; an = np.interp(q, [0, .12, .4, 1], [1.45, 1.0, .42, -.10]) - .28 * t + rs.normal(0, .10); L_ = rs.uniform(.0048, .0078) * np.interp(q, [0, .2, 1], [.75, 1, .55]); m = (np.abs(ax - X0) < .010) & (np.abs(zz - Z0) < .010)
            if not m.any(): continue
            dx, dz = ax[m] - X0, zz[m] - Z0; u = dx * math.cos(an) + dz * math.sin(an); v = -dx * math.sin(an) + dz * math.cos(an) + 14 * np.clip(u, 0, None) ** 2; k = np.clip(1.5 - np.abs(v) / w, 0, 1) * (u > 0) * np.clip((L_ - u) / (L_ * .5), 0, 1); o[m] = 1 - (1 - o[m]) * (1 - .62 * k)
        q = (ax - a0) / lu; o = np.maximum(o, .34 * np.exp(-((zz - cen(q)) / (lar * .8)) ** 2) * liscio(-.02, .15, q) * liscio(1.02, .7, q))
    O[ok] = o; return O
V_a = lambda *a: np.array(a, float)
def d_volto(r):
    c = r.ctx; T = c.capo; s = c.sch; V_ = s['volto']; d = pelle(r); L = T.riposo(r.P); x, y, z = L[..., 0], L[..., 1], L[..., 2]; ax = np.abs(x); ez, ex = T.ez, T.ex; zn, zm, zc = T.naso[2], T.bocca, T.mento; av = liscio(T.or_[1] - .012, T.or_[1] - .040, y); don = s['sesso'] == 'f'; eta = V_.get('eta', .3)
    rx, rz, rl = c.rima; lab = np.clip(sfoca(maschera_base(r, 'lips'), .0008 * r.ppm), 0, 1) * liscio(rl + .0008, rl - .0022, ax); zr = np.interp(ax, rx, rz); pal = np.clip(sfoca(maschera_base(r, 'eyelids'), .0010 * r.ppm), 0, 1); mol = lambda k, m: d.__setitem__('c', d['c'] * mix(np.ones(3), (np.array(m) * .55 + np.mean(m) * .45) ** .66, np.clip(k, 0, 1)))
    g = lambda cx, cz, rx, rz: np.exp(-((ax - cx) / rx) ** 2 - ((z - cz) / rz) ** 2) * av
    # sangue sotto la pelle: guance, naso, orecchie; giallo in fronte, grigio sulla mandibola
    mol(g(.036, zn + .008, .020, .016) * V_.get('guance', .5) * .5, (1.06, .78, .72)); mol(g(0, zn + .004, .013, .012) * (.05 if don else .18), (1.03, .86, .82)); mol(liscio(T.or_[1] - .02, T.or_[1] + .0, y) * liscio(T.or_[0] - .012, T.or_[0] - .002, ax) * .7, (1.05, .76, .70)); mol(g(0, ez + .06, .06, .03) * .5, (1.01, .99, .92)); mol(liscio(zn, zm - .012, z) * av * (.0 if don else .45), (.90, .91, .93))
    # la struttura sotto la pelle: incavo sotto lo zigomo, tempie, fianchi del naso, bordo della mandibola; luce su zigomo, dorso del naso, arcata e mento
    sc = V_.get('scavo', .4 if don else .8); zg = np.interp(ax, [.022, .040, .058, .072], [zm + .012, zn - .003, zn + .012, zn + .024]); inc = np.exp(-((z - zg + .004) / np.interp(ax, [.02, .05, .07], [.007, .010, .012])) ** 2) * liscio(.026, .040, ax) * liscio(T.or_[1] + .004, T.or_[1] - .022, y); mol(inc * sc * .52, (.66, .50, .44)); cime = np.exp(-((z - zg - .016) / .0085) ** 2) * liscio(.030, .042, ax) * liscio(.068, .054, ax) * av
    mol(np.exp(-((ax - .064) / .013) ** 2 - ((z - ez - .026) / .020) ** 2) * sc * .5, (.72, .60, .54)); mol(np.exp(-((ax - .0125) / .0045) ** 2) * liscio(zn - .004, zn + .008, z) * liscio(ez + .012, ez - .004, z) * av * sc * .55, (.74, .60, .54)); ma = np.exp(-((z - np.interp(ax, [0, .02, .045, .062], [zc - .002, zc + .002, zc + .014, zc + .034])) / .0065) ** 2) * av; mol(ma * sc * .42, (.66, .50, .44))
    chi = np.maximum.reduce([cime * .9, np.exp(-(ax / .0042) ** 2) * liscio(zn - .002, zn + .006, z) * liscio(ez + .016, ez + .002, z) * av, g(.026, ez + .024, .013, .0045) * .6, g(0, zc + .012, .010, .007) * .6]); d['c'] = d['c'] * (1 + .085 * sc * chi)[..., None]; d['r'] = d['r'] - .13 * np.maximum(chi, g(0, ez + .050, .030, .016) * .8)
    # incavo attorno agli occhi, solchi, borse
    mol(g(ex * .80, ez + .004, .021, .012) * .55, (.84, .72, .68)); mol(g(ex * .95, ez - .017, .017, .0045) * (.25 + .7 * eta), (.70, .56, .53)); mol(g(.016, zn - .002, .0045, .008) * .7, (.80, .64, .58)); mol(g(0, (zn + zm) / 2 + .001, .004, .006) * .4, (.86, .76, .72)); mol(g(0, zm - .0125, .017, .0035) * .55, (.82, .70, .66))
    mol(pal * .5, (.86, .76, .74)); gi = r.nor if r.nor.shape[:2] == z.shape else None
    if gi is not None: mol(np.clip(-gi[..., 2] * 1.5 - .25, 0, 1) * liscio(zc + .022, zc - .004, z) * .85, (.62, .50, .46))
    mol(np.clip(1 - np.abs(np.hypot((ax - ex) * .92, (z - ez) * 1.35) - .0196) / .0011, 0, 1) * liscio(ez + .004, ez + .010, z) * av * (.55 if don else .65), (.70, .56, .52)); d['h'] = d['h'] - sfoca(np.clip(1 - np.abs(np.hypot((ax - ex) * .92, (z - ez) * 1.35) - .0196) / .0011, 0, 1) * liscio(ez + .004, ez + .010, z) * av, .8) * .0009      # piega della palpebra

    # rughe secondo l'età
    if eta > .1:
        fr = av * liscio(ez + .034, ez + .044, z) * liscio(ez + .085, ez + .068, z) * liscio(.055, .035, ax); w = np.zeros(z.shape)
        for i, a in enumerate((.044, .054, .065)): w = np.maximum(w, np.clip(1 - np.abs(z - ez - a - .0030 * np.cos(x * 46 + i * .4) - .0010 * np.sin(x * 130 + i * 2)) / .0013, 0, 1) * (1 - .3 * i))
        nl = np.clip(1 - np.abs(ax - np.interp(z, [zm - .010, zm, zn - .002, zn + .008], [.034, .032, .0235, .0165])) / .0016, 0, 1) * liscio(zm - .012, zm + .002, z) * liscio(zn + .010, zn + .002, z) * av; ap = av * liscio(ex + .017, ex + .021, ax) * liscio(ex + .040, ex + .030, ax); zp = np.zeros(z.shape)
        for a, b in ((-.75, -.10), (-.15, .06), (.40, .02)): zp = np.maximum(zp, np.clip(1 - np.abs(z - ez - a * (ax - ex - .012) + 14 * b * (ax - ex - .018) ** 2 * 4) / .0012, 0, 1) * (.6 + .4 * abs(a)))
        gl = np.clip(1 - np.abs(ax - .0065) / .0011, 0, 1) * liscio(ez + .010, ez + .016, z) * liscio(ez + .036, ez + .026, z) * av; tot = sfoca(np.maximum.reduce([w * fr * .8, nl * 1.2, zp * ap * .55, gl * .7]) * (.45 + .8 * r.n(.012, 2)), .0008 * r.ppm) * min(1., eta * 1.25); d['h'] = d['h'] - tot * .0030; mol(tot * .95, (.54, .39, .33))
        if eta > .6:      # borse sotto gli occhi e grinze fitte sulla guancia
            for dz in (.0150, .0215): q = np.clip(1 - np.abs(z - ez + dz + .0045 * ((ax - ex) / .016) ** 2 * -1) / .0011, 0, 1) * np.exp(-((ax - ex) / .013) ** 2) * av * eta; q = sfoca(q, .8); d['h'] = d['h'] - q * .0016; mol(q * .8, (.56, .40, .34))
        mac = np.clip(r.n(.006, 2, 31) * 5 - 3.9, 0, 1) * np.clip(r.n(.05, 2, 37) * 3 - 1.2, 0, 1) * max(0, eta - .45); mol(mac, (.86, .76, .68))
    if V_.get('nei'):
        for nx, nz, rr in V_['nei']: q = liscio(rr, rr * .5, np.hypot(x - nx, z - ez - nz)) * av; d['c'] = mix(d['c'], r.pieno('#3a2016'), q * .85); d['h'] = d['h'] + q * .0004
    if V_.get('lentiggini'):      # una spruzzata su naso e zigomi, mai sulle palpebre
        rs = np.random.RandomState(41); le = np.zeros(z.shape)
        for _ in range(150): px, pz, ra = rs.normal(0, .030), ez - .024 + rs.normal(0, .0095), rs.uniform(.0005, .0012); le = np.maximum(le, rs.uniform(.35, 1.) * liscio(ra * 1.35, ra * .55, np.hypot(x - px, z - pz)))
        mol(le * liscio(.064, .050, ax) * av * V_['lentiggini'], (.66, .46, .34))
    # labbra
    cl = V_.get('labbra', '#9c5a4a'); d['c'] = mix(d['c'], r.pieno(cl) * (.85 + .3 * r.n(.004, 2))[..., None], lab * V_.get('labbra_k', .55)); d['r'] = d['r'] * (1 - lab) + (.34 if don else .46) * lab; d['h'] = d['h'] - lab * np.clip(np.sin(x * 2 * np.pi / .0021 + r.n(.006, 2) * 5), 0, 1) * .00008; q = z - zr; fi = liscio(rl + .0016, rl - .0030, ax) * av; d['c'] = d['c'] * (1 + .16 * lab * liscio(.0010, .0030, q))[..., None]; ri = np.maximum(np.exp(-(q / .0009) ** 2) * .74, np.exp(-np.maximum(-q, 0) / .0016) * (q < 0) * .42) * fi; d['c'] = d['c'] * mix(np.ones(3), V_a(.42, .26, .22), ri); d['r'] = d['r'] + (.80 - d['r']) * np.clip(ri * 1.4, 0, 1)      # bocca chiusa: una linea sola, scura, che segue il taglio vero
    # sopracciglia, pelo per pelo
    so = sopracciglia(r, x, z, V_['ciglia'], ex, ez) * av; d['c'] = mix(d['c'], r.pieno(V_['ciglia'].get('col', '#2a1e17')), so * V_['ciglia'].get('k', .92)); d['h'] = d['h'] + so * .0004; d['r'] = d['r'] + .15 * so
    # rima delle palpebre (e trucco)
    for k in 'lr':
        o = T.oc[k]; dd = np.hypot((x - o[0]) * .92, (z - o[2]) * 1.55); ri = np.clip(1 - np.abs(dd - .0143) / .0026, 0, 1) * av; su = liscio(-.001, .005, z - o[2]); d['c'] = d['c'] * (1 - ((.46 if don else .34) * su + .10 * (1 - su)) * ri)[..., None]
        if don: co = np.clip(1 - np.abs(z - o[2] - .001 - (ax - ex - .012) * .40) / .0014, 0, 1) * liscio(ex + .009, ex + .013, ax) * liscio(ex + .025, ex + .017, ax) * av; d['c'] = mix(d['c'], r.pieno('#1a0f0c'), co * .8); om = np.exp(-((ax - ex - .004) / .016) ** 2 - ((z - o[2] - .0125) / .0060) ** 2) * av; d['c'] = d['c'] * mix(np.ones(3), np.array([.86, .66, .62]), om * .20)
    if V_.get('cicatrice'): cx, cz, l, a = V_['cicatrice']; cz = cz + ez; u, v = (x - cx) * math.cos(a) + (z - cz) * math.sin(a), -(x - cx) * math.sin(a) + (z - cz) * math.cos(a); q = np.clip(1 - np.abs(v - .0008 * np.sin(u * 300)) / .0013, 0, 1) * liscio(l, l * .7, np.abs(u)) * av; d['c'] = mix(d['c'], r.pieno('#c08a74'), q * .75); d['h'] = d['h'] - q * .0009
    if V_.get('fiore'): f = np.hypot(x, z - ez - .036); an = np.arctan2(z - ez - .036, x); q = liscio(.0036, .0030, f * (1 - .22 * np.cos(5 * an))) * av; d['c'] = mix(d['c'], r.pieno('#a3201c'), q * .85)
    d = ricuci(d, r, V_a(.86, .79, .74) if s.get('sporco') else 1.)      # la barba viene dopo: sfumando la giunta spariva a metà guancia
    # barba rasata: puntini grigi
    zb = V_.get('rasata', 0)
    if zb: b = liscio(zn + .000, zn - .006, z) * liscio(-.0, -.03, y - T.or_[1]) * (1 - lab); b = np.maximum(b, av * liscio(.040, .055, ax) * liscio(zn + .02, zn - .0, z)) * (1 - lab); pu = np.clip(r.n(.0016, 1) * 3 - 1.1, 0, 1); d['c'] = mix(d['c'], r.pieno('#3b2a22'), b * zb * (.32 + .18 * pu)); pv = peli(x, z, np.where((b > .04) & (ax < .080), b ** 1.7 * liscio(.080, .058, ax), -2.), int(2600 * zb), 75, (.0016, .0036), -math.pi / 2, r.ppm, .55, .5) if zb > .5 else 0.; d['c'] = mix(d['c'], r.pieno('#2c1f19'), pv * .8)
    if hasattr(c, 'zona_barba'):
        z_ = c.zona_barba(L.reshape(-1, 3)).reshape(z.shape); so_ = c.zona_barba((L + V_a(0, 0, .0045)).reshape(-1, 3)).reshape(z.shape); d['c'] = d['c'] * mix(np.ones(3), V_a(.52, .42, .37), liscio(-.0075, .0035, so_) * liscio(.044, .030, ax) * liscio(zm - .040, zm - .020, z) * av * .75); of = 1 - np.clip(sfoca(maschera_base(r, 'ears'), .003 * r.ppm) * 2, 0, 1); a_ = np.arctan2(x, -(y - T.cy)); pe = fili1d(a_ + .05 * r.n(.012, 2) + z * 1.2, 11, 23) * .5 + r.n(.0016, 1) * .5; g = np.clip(liscio(-.016, .012, z_ + (r.n(.010, 2) - .5) * .012) * (.55 + 1.5 * (pe - .42)) + liscio(.004, .016, z_) + .50 * liscio(-.003, .006, z_) * (z > T.bocca) * liscio(.040, .022, ax), 0, 1) * of * (1 - lab); d['c'] = mix(d['c'], r.pieno(V_.get('barba', '#231a16')) * (.7 + .8 * pe[..., None]), g * V_.get('barba_k', .93)); d['r'] = d['r'] * (1 - g) + .8 * g; d['h'] = d['h'] + g * (pe - .5) * .0007; pb = peli(x, z, np.where((np.abs(z_ + .001) < .013) & (z > zm + .002) & (ax < .046) & (lab < .3), av * np.exp(-((z_ + .001) / .0060) ** 2) * liscio(.046, .024, ax), -2.), 340, 74, (.0035, .0085), -math.pi / 2, r.ppm, .60, .55, 20.); d['c'] = mix(d['c'], r.pieno(V_.get('barba', '#231a16')), pb * (1 - lab) * .9)
        pp = peli(a_ * .075, z, np.where((np.abs(z_) < .022) & (y < T.or_[1]), (np.exp(-((z_ - .001) / .006) ** 2)) * of * (1 - lab), -2.), 420, 73, (.004, .010), -math.pi / 2, r.ppm, .55, .45, 14.); d['c'] = mix(d['c'], r.pieno(V_.get('barba', '#231a16')), pp * of * (1 - lab) * V_.get('barba_k', .93))
    # cuoio capelluto scuro e sfumato sotto i capelli
    gr = 1. if getattr(c, 'mat_cuffia', '').endswith('grigi') else 0.; k_, h_, co_, e, ini = fili_testa(L, T, c.raccolta, c.linea_capelli, r.ppm); gr_ = (r.n(.0045, 3, 63) - .5) * .009; cu = liscio(-.0135, .0125, e - ini + gr_) ** 1.55; cu = np.maximum(cu, liscio(.0030, .0120, e + gr_ * .5)); k_ = k_ * (.35 + .65 * liscio(.006, .028, e)); co_ = tinta_capelli(k_)      # vicino alla pelle i fili perdono contrasto: niente righe
    psi, lung = verso_nodo(L, T, c.raccolta); fr_ = np.where((np.abs(e) < .026) & (y < T.or_[1] + .03), np.exp(-((e - .000) / .0060) ** 2) + .22 * np.exp(-((e + .007) / .0050) ** 2), -2.)
    cu = 1 - (1 - cu) * (1 - peli(psi, -lung * .095, fr_, 1150 if don else 1050, 71, (.0025, .0085), math.pi / 2, r.ppm, .30, .75, 30., np.maximum(np.sin(lung), .15) * .095) * liscio(.030, .012, e)); omb = liscio(-.012, .012, e - ini * .5) * .30; d['c'] = d['c'] * (1 - omb * (1 - cu))[..., None]; d['c'] = mix(d['c'], co_ if not gr else tinta_capelli(k_, gr), cu * .96); d['r'] = d['r'] + (.88 - d['r']) * cu; d['h'] = d['h'] + h_ * .35 * cu; d['velo'] = liscio(-.016, .000, e) * liscio(T.or_[1] + .02, T.or_[1] - .01, y)      # sotto i capelli l'ombra cotta faceva pezze dritte
    if any(p.nome == 'cappello' for p in r.pezzi):      # l'ombra della tesa, con il bordo morbido che scende curvo sulle guance
        q = z - (ez - .012 - 2.6 * x ** 2) + (r.n(.03, 2, 66) - .5) * .004; d['c'] = d['c'] * mix(np.ones(3), V_a(.54, .49, .47), liscio(-.012, .014, q) * .72 * liscio(T.or_[1] + .02, T.or_[1] - .02, y))
    if s.get('sporco'): su = np.clip(r.n(.03, 3) * 2.6 - .7, 0, 1) * av; d['r'] = d['r'] - .15 * su * (1 - cu); q = np.clip(r.n(.035, 4, 19) * 3 - 1.8, 0, 1) * s['sporco']; d['c'] = mix(d['c'], r.pieno('#3a2a20'), q * .35)
    return d
def d_occhio(r):
    grande = 1.12 if r.ctx.sch['sesso'] == 'f' else 1.10; q = np.hypot(r.U - .012, r.V - .012) / .012 * 1.2 / grande; a = np.arctan2(r.V - .012, r.U - .012); c = r.pieno('#d8cec4') * (1 - .30 * np.clip(q - .50, 0, 1))[..., None]; i = liscio(.44, .40, q); fib = .7 + .5 * rumore(r.h, r.w, 3, 2, 5) + .25 * np.sin(a * 40); iri = mix(r.pieno('#1a0e08'), r.pieno('#8a5a30'), np.clip((q - .15) / .22, 0, 1) * fib * .95); c = mix(c, iri, i); c = mix(c, r.pieno('#040202'), liscio(.185, .150, q)); c = c * (1 - .6 * np.exp(-((q - .42) / .04) ** 2))[..., None]; lu = np.hypot(r.U - .012 + .0015, r.V - .012 + .0012) / .0013; c = mix(c, np.ones(3) * .95, np.clip(1.3 - lu, 0, 1) * .95); lu2 = np.hypot(r.U - .012 - .0020, r.V - .012 - .0022) / .0008; c = mix(c, np.ones(3) * .7, np.clip(1.2 - lu2, 0, 1) * .35)
    c = c * (1 - .50 * liscio(.0022, .0070, .012 - r.V))[..., None]; c = mix(c, np.ones(3), np.clip(1.3 - lu, 0, 1))
    return dict(c=c, h=np.zeros(q.shape), r=np.full(q.shape, .10), m=np.zeros(q.shape))
def d_ciglia(r): z = np.zeros((r.h, r.w)); return dict(c=r.pieno('#0E0A08' if r.ctx.sch['sesso'] == 'f' else '#241812'), h=z, r=z + .7, m=z, a=np.ones(z.shape))

# ---------------------------------------------------------------- capelli
TINTA = [None]        # capelli di un altro colore: quanto cambiano rosso, verde e blu, prima lo scuro e poi il chiaro
BIANCO = [0.]          # quanto il grigio va verso il bianco
GRIGIO = [0.]          # quanto è brizzolata la persona
def tinta_capelli(K, grigi=0.):
    a, b = (np.array([.098, .074, .063]), np.array([.315, .236, .190])) if not grigi else (np.array([.40, .395, .385]), np.array([.80, .79, .77]))
    if grigi and BIANCO[0]: a, b = a + .13 * BIANCO[0], b + np.array([.14, .135, .115]) * BIANCO[0]
    if TINTA[0] and not grigi: t = TINTA[0]; a, b = a * np.array((t[0], t[2], t[4])), b * np.array((t[1], t[3], t[5]))
    if GRIGIO[0] and not grigi: g = GRIGIO[0]; a, b = a + (.23 - a) * g * .8, b + (.47 - b) * g
    return a + (b - a) * np.clip(K, 0, 1)[..., None]
def fili1d(q, scala, seme):
    """Rumore lungo una sola coordinata: ogni valore è un filo."""
    rs = np.random.RandomState(seme); t = rs.rand(4096); o = np.zeros(q.shape)
    for k, a in ((1, .5), (2.7, .3), (6.1, .2)): x = q * scala * k; i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f); o += a * (t[i % 4096] * (1 - f) + t[(i + 1) % 4096] * f)
    return o
def ciocche_grandi(psi, lung=0., seme=2, n=11):
    """Una decina di ciocche di larghezza diversa: 0 nel solco, 1 al colmo; e un numero a caso per ognuna."""
    rs = np.random.RandomState(seme); w = rs.uniform(.55, 1.6, n); b = np.r_[0, np.cumsum(w)] / w.sum(); q = ((psi + .10 * np.sin(lung * 2.2 + psi * 2)) / (2 * np.pi)) % 1; i = np.clip(np.searchsorted(b, q, 'right') - 1, 0, n - 1); t = (q - b[i]) / (b[i + 1] - b[i]); return (1 - np.abs(2 * t - 1) ** 2.6), rs.rand(n)[i]
def verso_nodo(L, T, R):
    a = norm(np.asarray(R, float)); X = norm(np.cross(a, np.array([0, 1, .01]))); Y = np.cross(a, X); Q = L - T.cen; return np.arctan2(Q @ Y, Q @ X), np.arccos(np.clip(norm(Q) @ a, -1, 1))
def peli(A, B, scelti, n, seme, lung, dritto, ppm, forza=.5, sparsi=.25, curva=0., scala=1.):
    """Peli sparsi uno per uno: A, B coordinate in metri dei punti, scelti = peso di ogni punto come radice, dritto = angolo di partenza."""
    O = np.zeros(A.shape); ok = scelti > -1; a, b, q = A[ok], B[ok], np.maximum(scelti[ok], 0); s = np.broadcast_to(np.asarray(scala, float), A.shape)[ok]; o = np.zeros(len(a)); rs = np.random.RandomState(seme); w = max(.00020, .50 / ppm)
    if q.sum() <= 0: return O
    for i in rs.choice(len(a), n, p=q / q.sum()):
        db = b - b[i]; m = np.abs(db) < lung[1]; da = (a[m] - a[i]) * s[i]; db = db[m]; an = dritto + rs.normal(0, sparsi); l_ = rs.uniform(*lung); u = da * math.cos(an) + db * math.sin(an); v = -da * math.sin(an) + db * math.cos(an) + rs.normal(0, 1) * curva * np.clip(u, 0, None) ** 2; k = np.clip(1.5 - np.abs(v) / w, 0, 1) * (u > 0) * np.clip((l_ - u) / (l_ * .6), 0, 1) * np.clip(u / (l_ * .15), 0, 1); o[m] = 1 - (1 - o[m]) * (1 - forza * rs.uniform(.6, 1.1) * k)
    O[ok] = o; return O
def fili_testa(L, T, R, lin, ppm):
    """Capelli tirati verso il nodo: chiarezza, rilievo, colore, distanza dall'attaccatura e punto in cui comincia ogni filo."""
    psi, lung = verso_nodo(L, T, R); g, id_ = ciocche_grandi(psi, lung); K = fili1d(psi + .03 * np.sin(lung * 2.5 + psi * 2), 10, 3); K2 = fili1d(psi + .012 * np.sin(lung * 4), 21, 4); at = liscio(.12, .55, lung); K2 = .5 + (K2 - .5) * at      # vicino al nodo i fili sono più fitti dei punti: lì si sfumano invece di incrociarsi
    ph = np.arctan2(L[..., 0], -(L[..., 1] - T.cy)); e = L[..., 2] - lin(ph.ravel()).reshape(ph.shape) + .0045 * (fili1d(ph, 5, 21) - .5) * 2 + .0030 * (fili1d(ph, 17, 22) - .5) * 2
    lu = np.exp(-((lung - .98 - .16 * (K - .5) - .16 * (id_ - .5)) / .11) ** 2); k = np.clip((K * .45 + K2 * .55 - .30) * 1.25, 0, 1) * (.46 + .42 * g) * (.88 + .24 * id_) + .26 * lu * (.2 + 1.1 * K2) * g; h = (K - .5) * .0014 + (K2 - .5) * .0007 + (g ** .7 - 1) * .0022; ini = .0110 * (fili1d(psi, 3.2, 61) - .5) + .0070 * (fili1d(psi, 9, 62) - .5) + .0012 * (fili1d(psi, 34, 5) - .5); return k, h, tinta_capelli(k), e, ini
def d_capelli_tirati(r, grigi=0.):
    """Fili che corrono tutti verso il nodo, in ciocche grandi; l'attaccatura è già dipinta sulla pelle, qui comincia solo dove è piena."""
    T = r.p.capo; L = T.riposo(r.P); k, h, c, e, ini = fili_testa(L, T, r.ctx.raccolta, r.p.extra['lin'], r.ppm); ps_ = verso_nodo(L, T, r.ctx.raccolta)[0]; al = (e > .0150 + .0150 * (fili1d(ps_, 46, 8) - .5) + .0060 * (fili1d(ps_, 13, 9) - .5)).astype(float); k = k * (.35 + .65 * liscio(.006, .028, e)); return dict(c=tinta_capelli(k, grigi), h=h, r=.90 - .10 * np.clip(k, 0, 1), m=np.zeros(k.shape), a=al, velo=liscio(.060, .030, e) * liscio(T.or_[1] + .02, T.or_[1] - .01, L[..., 1]))
V_ = lambda *a: np.array(a, float)
def d_capelli_tirati_grigi(r): return d_capelli_tirati(r, 1.)
def d_capelli_crocchia(r, grigi=0.):
    q = r.U / r.W * 2 * np.pi; v = r.V / r.H; t = q + v * 5.5; K = fili1d(t, 2.6, 7) * .5 + fili1d(t, 4.5, 8) * .5; ci = np.abs(np.sin(t * 2.5)) ** .5; return dict(c=tinta_capelli((K - .28) * 1.6 * (.5 + .6 * ci), grigi), h=(K - .5) * .0014 + (ci - 1) * .0035, r=.92 - .12 * K, m=np.zeros(K.shape))
def d_capelli_crocchia_grigi(r): return d_capelli_crocchia(r, 1.)
def d_capelli(r, grigi=0.):
    """Ciuffi: ogni colonna della tela è un tipo. Corpo pieno fatto di fili, che in punta si apre in tre o quattro pennelli."""
    n = 6; cw = r.w / n; rs = np.random.RandomState(9); K = np.zeros((r.h, r.w)); A = np.zeros((r.h, r.w)); v = r.V / r.H
    for k in range(n):
        x0, x1 = int(k * cw), int((k + 1) * cw); w = x1 - x0; u = (np.arange(w) + .5) / w * 2 - 1; vv = np.clip(v[:, x0:x1], 0, 1); m = 6 + k % 3; al = np.zeros((r.h, w)); lu = np.zeros((r.h, w)); q = u[None] + .08 * np.sin(vv * 3.4 + k) * vv; ce_ = rs.uniform(-.25, .25)
        for i in range(m):      # ogni pennello si stacca a un'altezza sua e finisce in un pelo solo
            c0 = -.80 + 1.60 * (i + .5) / m + rs.uniform(-.04, .04); ce = c0 + (ce_ - c0) * .62 * vv ** 1.6 + rs.uniform(-.10, .10) * vv ** 2; fine = np.clip(1 - .42 * abs(c0 - ce_) - rs.uniform(0, .26), .42, 1); via = rs.uniform(0, .13); lar = np.interp((vv - via) / (fine - via), [-1e-3, 0, .22, .42, .70, .90, 1.], [0, .30, 1.15, 1.20, .62, .26, 0]) / m; g = 1 - np.abs(q - ce) / np.maximum(lar, 1e-4); al = np.maximum(al, (g > 0) * (vv < fine)); lu = np.maximum(lu, np.clip(g, 0, 1) ** .5 * rs.uniform(.65, 1.15))
        f = fili1d(q * 1.2 + vv * .1, 4.2, 30 + k) * .5 + fili1d(q + .04 * np.sin(vv * 4), 7.5, 40 + k) * .5; K[:, x0:x1] = np.clip((f - .25) * 1.5, 0, 1) * (.30 + .70 * lu); A[:, x0:x1] = al
    return dict(c=tinta_capelli(.10 + K * (.55 + .45 * np.clip(v * 2.0, 0, 1)), grigi), h=K * .0012, r=.80 - .12 * K, m=np.zeros(K.shape), a=A)
def d_capelli_grigi(r): return d_capelli(r, 1.)
def d_chioma_grigia(r): return d_chioma(r, 1.)
def d_chioma(r, grigi=0.):
    u, v = r.U / r.W, r.V / r.H; q = u + .012 * np.sin(v * 7 + u * 9); K = fili1d(q, 11, 11) * .55 + fili1d(q, 26, 12) * .45; ci = np.abs(np.sin(q * 34 + 1.5 * np.sin(v * 3))) ** .5; fine = .90 + .10 * fili1d(q, 22, 13) - .16 * np.abs(u * 2 - 1) ** 3 - .10 * (1 - fili1d(q, 80, 14)); la = np.minimum(u, 1 - u) * r.W + (fili1d(v * .3, 40, 15) - .5) * .012; a = ((v < fine) & (la > .002) & ~((v > .72) & (K < .32 + .3 * (v - .72)))).astype(float); return dict(c=tinta_capelli((K - .26) * 1.7 * (.5 + .55 * ci), grigi), h=(K - .5) * .0016 + (ci - 1) * .0030, r=.88 - .14 * K, m=np.zeros(K.shape), a=a)
def d_barba_grigia(r): return d_barba_nera(r, 1.)
def d_barba_nera(r, grigi=0.):
    """Il volume della barba: parte solo dove quella dipinta sulla pelle è già piena, così il bordo non si legge."""
    T = r.p.capo; L = T.riposo(r.P); z = r.p.extra['zona'](L.reshape(-1, 3)).reshape(L.shape[:2]); q = np.arctan2(L[..., 0], -(L[..., 1] - T.cy)); K = fili1d(q + .05 * r.n(.012, 2) + L[..., 2] * 1.2, 11, 23) * .5 + r.n(.0018, 2) * .5; e = z + (K - .5) * .024 - .040 * liscio(.034, .056, np.abs(L[..., 0])); no = maschera_base(r, 'lips') + maschera_base(r, 'ears'); baf = L[..., 2] > T.bocca + .002; a = ((e > .017) & (no < .25) & ~baf).astype(float); return dict(c=tinta_capelli((K - .34) * 1.2, grigi), h=(K - .5) * .0022, r=.76 - .08 * K, m=np.zeros(K.shape), a=a)

# ---------------------------------------------------------------- metalli, cuoi e cose piccole
def d_bronzo(r): return antico(r, martellato(r), .0010, 'ottone', .62, met=.66, ruv=.44, contr=.30, arg=.30, nero=.40)
def d_oro_fine(r): b = r.n(.004, 3); return dict(c=r.pieno('#C9A052') * (.75 + .45 * b[..., None]), h=(b - .5) * .0002, r=.30 + .15 * b, m=np.ones(b.shape))
def d_bronzo_scuro(r): return antico(r, martellato(r, .013), .0014, 'bronzo', .62, met=.66, ruv=.42, contr=.30, arg=.30, nero=.40)
def d_ferro(r):
    d = antico(r, martellato(r, .02), .0010, 'ferro', .60, met=.6, ruv=.5, contr=.30, arg=.30, nero=.40)
    if min(r.W, r.H) < .16: d['c'] = mix(d['c'], d['c'].mean((0, 1), keepdims=True) * np.ones(3), .72)      # pezzi sottili: niente macchie, sembravano strisce
    return d
def d_acciaio(r):
    d = ferro(r, '#A39C95', .7); u = r.U / r.W; e = np.abs(((u * 2) % 1) - .5) * 2; d['c'] = d['c'] * (.78 + .30 * liscio(.25, .8, e))[..., None]; d['r'] = d['r'] - .10; return d
def d_asta(r):
    d = cuoio(r, '#3a2417', .5, .55); q = fili1d(r.V * 3 + .3 * np.sin(r.U * 20), 60, 5); q = fili1d(r.U * 18 + .4 * r.n(.05, 2), 14, 6); d['c'] = d['c'] * (.72 + .6 * q)[..., None]; d['h'] = d['h'] + (q - .5) * .0008; return d
def d_nappa(r):
    d = panno(r, '#7A1E18', .1); st = ridim(np.random.RandomState(5).rand(3, max(4, r.w // 3)), r.h, r.w); d['c'] = d['c'] * (.55 + .8 * st[..., None]); d['h'] = d['h'] + st * .002; al = (r.V < r.H * (.70 + .32 * st)).astype(float); d['a'] = np.where((r.V > r.H * .55) & (st < .30), 0, al); return d
def d_fascetta(r): return panno(r, '#6a1d18', .2)
def d_fascetta_blu(r): return panno(r, '#2c3a52', .2)
def lungo_corto(r): return (r.U, r.V, r.W, r.H) if r.W >= r.H else (r.V, r.U, r.H, r.W)       # l, s, L, S
def cinghia_(r, col, passo=.05, br=.0042, cuc=True, lucido=.48):
    l, s, L, S = lungo_corto(r); d = cuoio(r, col, .7, lucido); t = np.minimum(s, S - s) - .006; d['h'] = d['h'] + liscio(0, .003, t) * .0012
    if cuc: d = cucitura(d, r, t, .0040)
    d = spigolo(d, r, np.maximum(t, 0), .0030, k=.9)
    if passo: f = borchie(r, [((x, S / 2) if r.W >= r.H else (S / 2, x)) for x in fila(0, L, passo)], br); d = oro_su(d, r, np.clip(f * 1.6, 0, 1), .0024)
    return d
def d_cinghia(r): return cinghia_(r, '#5a3220')
def d_cintura_fabbro(r): return cinghia_(r, '#2e1d14', .060, .0065)
def d_cintura_mercante(r): return cinghia_(r, '#2b1a12', .048, .0055)
def d_cintura_maestro(r): return cinghia_(r, '#33201a', .056, .0070)
def d_suola(r):
    d = cuoio(r, '#3d342c', .9, .74); k = np.clip(1 - np.abs(((r.V / .0065) % 1) - .5) / .22, 0, 1); d['c'] = d['c'] * (1 - .30 * k)[..., None]; d['h'] = d['h'] - k * .0007; e = np.minimum(r.V, r.H - r.V); d = cucitura(d, r, e, .0050, .0085, '#a08a68'); z = r.P[..., 2]; d['c'] = mix(d['c'], r.pieno('#5f4a35'), np.clip(np.clip(r.n(.02, 4) * 1.5 - .3, 0, 1) * .5 + np.clip(1 - z / .012, 0, 1) * .45, 0, .8)); return d
def d_stivale(r):
    d = cuoio(r, '#352820', .7, .68); z = r.P[..., 2]; g = 'gambale' in r.p.nome; a = r.n(.02, 3)
    if g:
        e = np.abs(r.U / r.W - .5) * r.W; k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0016; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .0050); t = r.H - .012 - r.V; bo = liscio(.034, .031, t); unisci_(d, cuoio(r, '#4a2c1c', .7), bo); d['h'] = d['h'] + bo * .0014; d = cucitura(d, r, np.abs(t - .017), .011)
        for y in (.30, .62): q = np.abs(r.V / r.H - y - .02 * np.sin(r.U / r.W * 12.6)) * r.H; b = liscio(.0125, .0105, q); unisci_(d, cuoio(r, '#4a2c1c', .8, .45), b); d['h'] = d['h'] + b * .0028; d = cucitura(d, r, np.abs(q - .0105), .004); f = borchie(r, [(r.W * x, r.H * (y + .02 * math.sin(x * 12.6))) for x in (.12, .38, .62, .88)], .0050); d = oro_su(d, r, np.clip(f * 1.5, 0, 1), .002)
    else:
        for q in (.42, .66): e = np.abs(r.V / r.H - q - .05 * np.cos(r.U / r.W * 6.28)) * r.H; k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0015; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .005)
        cr = np.clip(1 - np.abs(np.sin(r.V * 2 * np.pi / .017 + 2 * a)) / .35, 0, 1) * liscio(.5, .6, r.V / r.H) * liscio(.78, .7, r.V / r.H); d['h'] = d['h'] - cr * .0010
    return polvere(d, r, 0, .13, .30)
def d_scarpa(r): d = panno(r, '#5a1f1a', .4, '#2e120f', lucido=.3); e = np.abs(r.V / r.H - .55) * r.H; d = oro_tessuto(d, r, np.maximum(filo(e, .006, .0012), filo(e, 0, .0014)), .0006); return polvere(d, r, 0, .16, .5)
def d_bracciale_fabbro(r, col='#33241b'):
    d = cuoio(r, col, .9, .50); b = np.minimum(r.V, r.H - r.V) - .010
    for y in (.30, .70): e = np.abs(r.V / r.H - y) * r.H; q = liscio(.0105, .0085, e); unisci_(d, cuoio(r, '#5a3322', .8), q); d['h'] = d['h'] + q * .0024; d = cucitura(d, r, np.abs(e - .0085), .0035); f = borchie(r, [(r.W * x, r.H * y) for x in np.arange(.06, 1, .125)], .0040); d = oro_su(d, r, np.clip(f * 1.5, 0, 1), .002)
    d = cucitura(d, r, b, .006); return spigolo(d, r, np.maximum(b, 0), .003, k=.8)
def d_bracciale_mercante(r): return d_bracciale_fabbro(r, '#4a3020')
def d_bracciale_maestro(r):
    n = 7; q = (r.V / r.H * n) % 1; g = liscio(0, .10, np.minimum(q, 1 - q)); d = antico(r, g * (.6 + .4 * q), .0034, 'ferro', .52, met=.6, contr=.5, arg=.6); d['c'] = d['c'] * (.5 + .5 * g)[..., None]; b = np.minimum(r.V, r.H - r.V) - .010; m = np.clip(1.3 - np.abs(b - .006) / .006, 0, 1); f = r.foglio(); [voluta(f, r.W * (.25 + .5 * i), r.H * .5, .020, 1.2, 1 if i else -1, sp=.0035) for i in (0, 1)]; return oro_su(d, r, np.maximum(m, f.mappa()), .0022)
def d_fodero_blu(r): d = cuoio(r, '#1f2c49', .45, .42); l = np.abs(((r.U / r.W * 2) % 1) - .5) * r.W / 2; return cucitura(d, r, np.abs(l - .006), .003)
def d_borsa(r): d = cuoio(r, '#5c3a22', .8, .5); return cucitura(d, r, np.abs(r.V - r.H * .5), .002) if 0 else d
def d_borsa_patta(r): d = cuoio(r, '#6a4226', .8, .48); b = r.bordo(); d = cucitura(d, r, b, .006); d = spigolo(d, r, b, .003, k=.8); return oro_su(d, r, np.clip(borchie(r, [(r.W * .25, r.H * .8)], .007) * 1.5, 0, 1), .003)

# ---------------------------------------------------------------- abiti
def d_lino(r): return panno(r, '#b3a68e', .3, '#8d7f68', sbiadito=.10)
def d_lino_bruno(r): return panno(r, '#6b5946', .3, '#4a3b2d')
def d_seta_chiara(r): return panno(r, '#d9c7a4', .2, '#b59d72', lucido=.4, sbiadito=.10)
def d_calzoni(r): return polvere(panno(r, '#26211f', .5, '#151211'), r, .25, .7, .4)
# custode: grigio-blu quieto, nuvole tono su tono
def veste_custode(r): return panno(r, '#626e7c', .5, '#4c5663', sbiadito=.07 if hasattr(r.p, 'orlo') else .14)
def d_veste_custode(r):
    d = veste_custode(r)
    if hasattr(r.p, 'orlo'): d = striscia_ornata(d, r, fondo(r), r.U, .052, '#2b3444', 'nuvole', .046, '#8f8468'); d = polvere(d, r, .05, .5, .55)
    return d
def d_veste_custode_manica(r): return striscia_ornata(veste_custode(r), r, fondo(r), r.U, .044, '#2b3444', 'nuvole', .040, '#8f8468')
def bavero(r, col, motivo, oro='#B08D55', **k):
    """Fascia del collo: filetti ai bordi e motivo in mezzo."""
    d = panno(r, col, .25, lucido=k.pop('lucido', .2)); l, s, L, S = lungo_corto(r); s = s - .006; S = S - .012; m = np.maximum(filo(s, .0045, .0011), filo(S - s, .0045, .0011)); d['h'] = d['h'] + liscio(0, .002, np.minimum(s, S - s)) * .0010; a = .010; v = (s - a) / (S - 2 * a); den = (v > 0) & (v < 1); q = (l / k.get('passo', .040)) % 1; al = S - 2 * a
    if motivo == 'greca': m = np.maximum(m, greca(l, s - a, al, al) * den)
    elif motivo == 'fiori':
        f = r.foglio(); n = max(1, int(L / .055)); P = lambda x, y: (x, y) if r.W >= r.H else (y, x)
        for i in range(n): x = (i + .5) * L / n; fiore(f, *P(x, S / 2 + .006), al * .36, i * .7, 5, .0014); voluta(f, *P(x + .0275, S / 2 + .006 + (.004 if i % 2 else -.004)), al * .22, i * 1.3, 1 if i % 2 else -1, sp=.0016)
        m = np.maximum(m, f.mappa())
    elif motivo == 'nuvole': x = (q - .5) * k.get('passo', .040); y = (v - .5) * al; rr = np.hypot(x, y); an = np.arctan2(y, x); m = np.maximum(m, den * (np.abs(((rr / (.30 * al) - an / (2 * np.pi)) % 1) - .5) < .20) * (rr < .48 * al))
    return oro_tessuto(d, r, m, .0008, oro)
def veste_scura(r): return panno(r, '#35333a', .5, '#232227', sbiadito=.14)
def d_veste_maestro(r): return polvere(striscia_ornata(veste_scura(r), r, fondo(r), r.U, .060, '#4c1c17', 'greca', .052, '#94794a'), r, .05, .5, .5) if hasattr(r.p, 'orlo') else veste_scura(r)
def d_veste_maestro_manica(r): return veste_scura(r)
def d_bavero_maestro(r): return bavero(r, '#4c1c17', 'greca', '#94794a')
def d_tela_gambale(r):
    """Fasce di tela grezza avvolte: ogni giro ha il bordo in ombra e il filo consumato."""
    q = (r.V / .046 + r.U / r.W * 1.0) % 1; d = panno(r, '#7d6f58', .5, '#5a4e3c'); k = np.exp(-(q / .10) ** 2) + .5 * np.exp(-((q - 1) / .06) ** 2); d['c'] = d['c'] * (1 - .52 * np.clip(k, 0, 1))[..., None] * (.90 + .16 * q)[..., None]; d['h'] = d['h'] + q * .0016
    for y in (.16, .80): e = np.abs(r.V / r.H - y - .012 * np.sin(r.U / r.W * 12.6)) * r.H; b = liscio(.0055, .0040, e); unisci_(d, cuoio(r, '#33231a', .7), b); d['h'] = d['h'] + b * .0022
    return polvere(d, r, .06, .34, .6)
def d_asta_legno(r):
    d = cuoio(r, '#7a5532', .35, .55); q = fili1d(r.U * 18 + .4 * r.n(.05, 2), 9, 6); d['c'] = d['c'] * (.74 + .5 * q)[..., None]; d['h'] = d['h'] + (q - .5) * .0006; no = np.clip(r.n(.03, 2, 8) * 5 - 3.7, 0, 1); d['c'] = mix(d['c'], r.pieno('#3d2817'), no * .7); return d
def d_bavero_custode(r): return bavero(r, '#2b3444', 'nuvole', '#8f8468')
def fascia_(r, col, col2, pieghe=5, k=.0022):
    d = panno(r, col, .4, col2); l, s, L, S = lungo_corto(r); w = s / S * pieghe * np.pi + .8 * np.sin(l * 9) + .5 * np.sin(l * 23 + 1); q = np.abs(np.sin(w)) ** .7; d['h'] = d['h'] + q * k; d['c'] = d['c'] * (.72 + .36 * q)[..., None]; return d
def capo_(r, d, oro='#B08D55', frangia=.035):
    """Capo di fascia: orlo ricamato e frangia."""
    e = r.H - r.V; m = np.maximum(filo(e, frangia + .006, .0014), filo(e, frangia + .030, .0014)); m = np.maximum(m, greca(r.U, e - frangia - .010, .016, .016) * (e > frangia + .010) * (e < frangia + .026)); d = oro_tessuto(d, r, m, .0006, oro); fr = fili1d(r.U, 700, 3); d['c'] = d['c'] * np.where(e < frangia, .6 + .7 * fr, 1)[..., None]; d['a'] = np.where((e < frangia) & ((fr < .42) | (e < .012 * fili1d(r.U, 300, 9))), 0., 1.); return d
def d_fascia_custode(r): d = fascia_(r, '#6a4a30', '#4a3220') if r.p.nome == 'fascia' else panno(r, '#6a4a30', .3, '#4a3220'); return capo_(r, d, '#9a8560') if r.p.nome.startswith('capo') else d
# mercante generale: ardesia scura, sopragonna vinaccia, oro consumato
def d_veste_mercante(r): return panno(r, '#48566c', .6, '#333e50')
def d_gonna_mercante(r): return polvere(striscia_ornata(panno(r, '#3f5072', .5, '#2c3a55', sbiadito=.07), r, fondo(r), r.U, .055, '#1d222c', 'greca', oro='#A3814C'), r, .1, .6, .45)
def d_sopragonna_mercante(r): d = panno(r, '#5a241d', .6, '#3a1512'); e = np.minimum(fondo(r), lati(r)); l = np.where(fondo(r) < lati(r), r.U, r.V); return striscia_ornata(d, r, e, l, .042, '#3a1613', 'onda', .034)
def d_bavero_mercante(r): return bavero(r, '#191b22', 'greca', '#A3814C')
def d_fascia_mercante(r): d = fascia_(r, '#95552f', '#6b3a20') if r.p.nome == 'fascia' else panno(r, '#95552f', .3, '#6b3a20'); return capo_(r, d) if r.p.nome.startswith('capo') else d
def d_berretto(r): d = panno(r, '#1d1e25', .4, '#14141a', lucido=.15); e = r.V; q = (r.U / r.W * 8 + .5) % 1; k = np.clip(1 - np.abs(q - .5) * r.W / 8 / .0016, 0, 1) * (r.V > .05); d['h'] = d['h'] - k * .002; d['c'] = d['c'] * (1 - .4 * k)[..., None]; return oro_tessuto(d, r, np.maximum(filo(e, .012, .0012), filo(e, .038, .0012)), .0007, '#A3814C')
# mercante di stoffe: seta rossa e oro, giacca color paglia
def seta_rossa(r): return damasco(panno(r, '#8f1d1a', .3, '#6a1313', lucido=.32, sbiadito=.22), r)
def d_seta_rossa(r): return seta_rossa(r)
def d_gonna_rossa(r):
    d = seta_rossa(r); e = fondo(r); d = striscia_ornata(d, r, e, r.U, .085, '#6a1512', 'nuvole', .078, '#C39A55')
    def dis(f):
        n = 9
        for i in range(n): x = (i + .5) * r.W / n; h = .20 + .06 * (i % 2); y = r.H - .025 - .10; ramo(f, x, y, h, -1.57 + .25 * math.sin(i * 2.1), i + 3, .0030, .020); fiore(f, x + .02 * math.sin(i), y - h * .95, .020, i, 5, .0024); fiore(f, x - .03, y - h * .45, .014, i * 2, 5, .0020)
    return polvere(ricamo(d, r, dis, '#C39A55'), r, .05, .4, .30)
def d_manica_rossa(r): return striscia_ornata(seta_rossa(r), r, fondo(r), r.U, .040, '#6a1512', 'nuvole', .036, '#C39A55')
def seta_paglia(r): return damasco(panno(r, '#b8965f', .35, '#94703e', lucido=.3, sbiadito=.18), r, .10, .14)
def d_giacca_oro(r):
    d = seta_paglia(r); e = r.bordo() if r.p.nome == 'giacca' else fondo(r); g = liscio(.0165, .015, e); unisci_(d, panno(r, '#7a1b18', .2, lucido=.3), g); d['h'] = d['h'] + g * .001; return oro_tessuto(d, r, np.maximum(filo(e, .0165, .0014), filo(e, .003, .0016)), .0008, '#C39A55')
def d_sopragonna_oro(r):
    d = seta_paglia(r); a, b = fondo(r), lati(r); e = np.minimum(a, b); l = np.where(a < b, r.U, r.V); d = striscia_ornata(d, r, e, l, .034, '#7a1b18', 'onda', .030, '#C39A55')
    def dis(f):
        for i in range(6): x = (i + .5) * r.W / 6; ramo(f, x, r.H * .92, .22, -1.57 + .3 * math.sin(i * 1.7), i + 40, .0028, .018); fiore(f, x + .02, r.H * .92 - .24, .022, i, 5, .0024)
    return ricamo(d, r, dis, '#8f2a20', .0006, .2)
def d_bavero_oro(r): return bavero(r, '#7a1b18', 'fiori', '#C9A05A', lucido=.3)
def d_fascia_verde(r): d = damasco(panno(r, '#23352c', .3, '#182620', lucido=.3), r, .05, .2); l, s, L, S = lungo_corto(r); s = s - .006; S = S - .012; m = np.maximum.reduce([filo(s, .005, .0015), filo(S - s, .005, .0015), filo(s, .012, .0009), filo(S - s, .012, .0009)]); return oro_tessuto(d, r, m, .0009, '#C39A55')
def d_cordone_oro(r): d = panno(r, '#a47e42', .3, '#6e5128', lucido=.3); l, s, L, S = lungo_corto(r); t = np.sin((l + s * .8) * 2 * np.pi / .011); d['h'] = d['h'] + t * .0014; d['c'] = d['c'] * (.72 + .34 * t[..., None]); return d
def d_nastro_rosso(r): return capo_(r, panno(r, '#7a1b18', .2, '#5a1210', lucido=.5), '#C39A55')
# maestro d'armi: lamelle brunite, bronzo, blu notte
def lamelle(r, col=None, pw=.030, ph=.046, corda='#6a2a1e', V=None, U=None):
    """Lamelle di ferro legate con cordoncino: file sovrapposte, ogni piastrina ha i suoi fori e i suoi graffi."""
    nome = 'bronzo' if r.ctx.nome == 'guardia' else 'ferro'; U = r.U if U is None else U; V = r.V if V is None else V; fi = np.floor(V / ph); q = (V / ph) % 1; u = (U / pw + .5 * (fi % 2)); iu = np.floor(u); p = u % 1; tab = np.random.RandomState(4).rand(64, 64); id_ = tab[fi.astype(int) % 64, iu.astype(int) % 64]; ex = np.minimum(p, 1 - p) * pw; ey = (1 - q) * ph; ar = np.where(q > .72, np.hypot((p - .5) * pw, (q - .72) * ph) , 0); fuori_ = np.where(q > .72, np.clip((pw * .5 - np.hypot((p - .5) * pw, np.maximum(q - .72, 0) * ph * 1.1)) / .0016, 0, 1), 1); g = liscio(0, .0014, ex) * fuori_; b = np.exp(-((np.minimum(ex, np.where(q > .72, pw * .5 - ar, 9)) - .0022) / .0011) ** 2)
    d = antico(r, np.clip(g * (.45 + .30 * q + .25 * np.clip(1 - np.abs(p - .5) * 2, 0, 1)), 0, 1), .0044, nome, .50, met=.62, ruv=.47, contr=.55, arg=.45); d['c'] = d['c'] * (.24 + .76 * g)[..., None] * (.80 + .38 * q)[..., None] * (.84 + .32 * id_)[..., None]; arr = np.clip(r.n(.035, 4) * 3 - 1.95, 0, 1) * (tab[(iu.astype(int) * 7) % 64, fi.astype(int) % 64] > .45); d['c'] = mix(d['c'], np.array([.23, .125, .075]), arr * .5); d['m'] = d['m'] * (1 - .6 * arr); d['r'] = d['r'] + .2 * arr; d['c'] = mix(d['c'], hx(ARGENTO[nome]), np.clip(b * g * np.clip(q * 1.4 - .25, 0, 1) * (.35 + .65 * id_), 0, 1) * .42)
    lac = np.maximum(np.clip(1.5 - np.hypot((np.abs(p - .5) - .20) * pw, 0) / .0014, 0, 1) * (q < .30) * (q > .05), 0); k = panno(r, corda, .2); k['h'] = d['h'] + .0010; unisci_(d, k, lac * .95); return d
def d_lamelle(r):
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; c = r.ctx; C = c.centro(1.25); a = np.arctan2(x - C[0], -(y - C[1])); d = lamelle(r, U=a * .165, V=(1.9 - z), pw=.036, ph=.050); b = r.bordo(); o = liscio(.019, .017, b); unisci_(d, cuoio(r, '#3a251b', .7), o); d['h'] = d['h'] + o * .003; return oro_su(d, r, np.maximum(filo(b, .018, .0016), filo(b, .004, .0030)), .002)
def d_falda_lamelle(r): d = lamelle(r, ph=.050, pw=.033); b = r.bordo(); o = liscio(.018, .016, b); unisci_(d, cuoio(r, '#3a251b', .7), o); d['h'] = d['h'] + o * .003; return oro_su(d, r, np.maximum(filo(b, .017, .0016), filo(b, .004, .0030)), .002)
def d_bronzo_spalla(r):
    b = r.bordo(); f = r.foglio(); W, H = r.W, r.H
    for i in range(5): x = W * (i + .5) / 5; voluta(f, x, H * .45, min(H * .24, .020), 1.57 + .6 * (i - 2), 1 if i < 2 else -1, sp=.0040)
    f.affusola([(W * .5, H * .15), (W * .5, H * .85)], .0046, .0024); m = sfoca(f.mappa(), .9); d = antico(r, np.clip(.30 + .16 * (martellato(r) - .5) + .75 * m, 0, 1), .0030, 'bronzo', .46, met=.62, ruv=.46, contr=.35, arg=.14, nero=.6); f2 = borchie(r, [(x, H * .10) for x in fila(.02, W - .02, .05)], .0050); unisci_(d, antico(r, f2, .003, 'bronzo', .58, ruv=.45, arg=.12), np.clip(f2 * 2, 0, 1)); d['c'] = mix(d['c'].mean((0, 1), keepdims=True) * np.ones(3), d['c'], .62) * .80; k = cornice(d, r, b, nome='bronzo', base=.34); k['c'] = k['c'] * (1 - .42 * liscio(.016, .010, b))[..., None]; return k
def d_giubba(r): d = panno(r, '#4d3727', .5, '#33241a'); z = r.P[..., 2]; k = np.abs(np.sin((r.U + r.V) * np.pi / .034)) * np.abs(np.sin((r.U - r.V) * np.pi / .034)); d['h'] = d['h'] + k ** .5 * .0016; d['c'] = d['c'] * (.82 + .24 * k ** .5)[..., None]; return d
def d_gonna_maestro(r): d = panno(r, '#26324b', .6, '#182135'); a, b = fondo(r), lati(r); return striscia_ornata(d, r, np.minimum(a, b), np.where(a < b, r.U, r.V), .046, '#161d2e', 'nuvole', .042, '#A98850')
def d_fascia_maestro(r): return fascia_(r, '#7a3a20', '#522412')
def d_fascia_fronte(r): d = panno(r, '#6a1c17', .4, '#451210'); return d
# fabbro: cuoio grosso, bruciature, fascia arancio bruciato
def d_corpetto_fabbro(r):
    d = cuoio(r, '#33261e', .8, .5); x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; C = r.ctx.centro(1.15); a = np.degrees(np.arctan2(x - C[0], -(y - C[1])))
    for q in (-90, -35, 35, 90, 145, -145): e = np.abs(a - q) * .0026; k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0018; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, np.where(e < .03, e, 9), .0055)
    b = r.bordo(); o = liscio(.015, .013, b); unisci_(d, cuoio(r, '#5a3322', .8), o); d['h'] = d['h'] + o * .002; return cucitura(d, r, b, .007)
def bruciature(d, r, n=.5): q = np.clip(r.n(.028, 3, 51) * 4 - 2.75, 0, 1) * n;  d['c'] = mix(d['c'], r.pieno('#120c09'), q); bo = np.clip(1 - np.abs(q - .35) / .2, 0, 1); d['c'] = mix(d['c'], r.pieno('#7a5638'), bo * .25 * n); d['r'] = d['r'] + .2 * q; return d
def pelle_conciata(r, col): d = cuoio(r, col, .5, .74); pi = getattr(r, 'piega', None); d['c'] = d['c'] * (1 + .22 * np.clip(pi, -1.5, 1.5))[..., None] if pi is not None else d['c']; return d
def d_grembiule(r):
    """Un solo pezzo di cuoio grosso: teso, lucido dove strofina, nero di bruciature e di scintille in basso."""
    d = pelle_conciata(r, '#50392a'); d['c'] = mix(d['c'], d['c'].mean(-1, keepdims=True) * V_(1.10, .98, .88), .35); gi = np.clip(r.V / r.H, 0, 1); lar = np.clip(r.n(.16, 3, 33) * 2.2 - .55, 0, 1); d['c'] = d['c'] * (.93 + .13 * lar)[..., None]; fum = np.clip(r.n(.09, 4, 34) * 2.6 - 1.0, 0, 1) * liscio(.15, .85, gi); d['c'] = mix(d['c'], r.pieno('#1c130e'), fum * .46 * liscio(.10, .95, gi)); q = np.clip(r.n(.012, 2, 52) * 7 - 5.2, 0, 1) * liscio(.15, .6, gi) * np.clip(r.n(.12, 2, 53) * 3 - 1.1, 0, 1); d['c'] = mix(d['c'], r.pieno('#0d0907'), q * .85); d['h'] = d['h'] - q * .0008
    a, b = fondo(r), lati(r); e = np.minimum(a, b); o = liscio(.016, .014, e); d['c'] = d['c'] * (1 - .28 * o)[..., None]; d['h'] = d['h'] + o * .0016; d = cucitura(d, r, np.abs(e - .010), .0055); us = np.exp(-((r.U / r.W - .5) / .28) ** 2 - ((gi - .30) / .22) ** 2); d['r'] = d['r'] - .12 * us; return polvere(d, r, .3, .6, .12)
def d_falda_fabbro(r):
    d = bruciature(pelle_conciata(r, '#3a291f'), r, .4); a, b = fondo(r), lati(r); e = np.minimum(a, b); o = liscio(.026, .024, e); unisci_(d, panno(r, '#84482b', .5, '#5c3321'), o); d['h'] = d['h'] + o * .0012; return oro_tessuto(d, r, np.maximum(filo(e, .025, .0014), filo(e, .004, .0016)), .0008)
def d_fascia_fabbro(r): return fascia_(r, '#8a4b2c', '#5f3320')
# ---------------------------------------------------------------- chi sta in piazza
def d_veste_armaiolo(r): return polvere(panno(r, '#5b4a3a', .5, '#3f3228'), r, .3, .8, .35)
def d_bavero_armaiolo(r): return bavero(r, '#3a2a20', 'rombi', '#8f7648')
def d_veste_paese(r): return polvere(striscia_ornata(panno(r, '#656a55', .5, '#4a4d3e'), r, fondo(r), r.U, .034, '#4a4f3c', 'rombi', oro='#a59a72') if r.p.nome != 'busto' else panno(r, '#656a55', .5, '#4a4d3e'), r, .3, .8, .35)
def d_bavero_paese(r): return bavero(r, '#4a4f3c', 'rombi', '#a59a72')
def d_calzoni_panno(r): return polvere(panno(r, '#5d5548', .5, '#423c33'), r, .15, .6, .5)
def d_scarpa_panno(r): return polvere(panno(r, '#3f3a36', .4, '#2a2623'), r, 0, .18, .45)
def punto(d, r, m, col, alto=.0007): m = np.clip(m, 0, 1) * np.clip(r.n(.010, 3) * 3.2 - .3, 0, 1); d['c'] = mix(d['c'], r.pieno(col), m * .9); d['h'] = d['h'] + m * alto; return d      # ricamo di lana, senza oro
def fiorellini(d, r, col, passo=.062, R=.011):
    f = r.foglio(); rs = np.random.RandomState(3)
    for i, y in enumerate(np.arange(passo * .5, r.H, passo)):
        for x in np.arange(passo * (.25 + .5 * (i % 2)), r.W, passo): fiore(f, x + rs.rand() * .008, y + rs.rand() * .008, R, rs.rand() * 6, 5, .0030)
    return punto(d, r, f.mappa(), col)
def veste_donna(r): return fiorellini(panno(r, '#5d747a', .4, '#465a60'), r, '#c9c2a4')
def d_scialle(r):
    """Scialle di lana ruggine con il bordo a rombi e la frangia."""
    d = panno(r, '#9c4a34', .5, '#76341f'); e = np.minimum(r.V, r.H - r.V) if r.W > r.H else np.minimum(r.U, r.W - r.U); l = r.U if r.W > r.H else r.V; q = (l / .036) % 1; d = punto(d, r, np.maximum(np.maximum(filo(e, .010, .0020), filo(e, .038, .0020)), filo(np.abs(q - .5) * .036 + np.abs(e - .024), .010, .0024)), '#e0c890'); return d
def d_corallo(r): return dict(c=r.pieno('#a83a28') * (.8 + .4 * r.n(.004, 2))[..., None], h=np.zeros((r.h, r.w)), r=np.full((r.h, r.w), .42), m=np.zeros((r.h, r.w)))
def d_veste_donna(r): return veste_donna(r) if r.p.nome == 'busto' else striscia_ornata(veste_donna(r), r, fondo(r), r.U, .030, '#e0d3b8', 'onda', oro='#a5553f')
def d_gonna_donna(r): return polvere(striscia_ornata(panno(r, '#a0604a', .4, '#7a4434', sbiadito=.08), r, fondo(r), r.U, .050, '#6d3a2e', 'nuvole', oro='#d0a878'), r, .05, .5, .4)
def d_grembiule_lino(r):
    d = grembiule_lino(r); f = r.foglio(); g = r.foglio(); n = 7
    for i in range(n): x = r.W * (i + .5) / n; h = .085 + .045 * (i % 2); ramo(f, x, r.H - .050, h, -1.57 + .22 * math.sin(i * 2.3), i + 5, .0034, .013); fiore(g, x + .012 * math.sin(i), r.H - .050 - h, .019, i, 5, .0042); fiore(g, x - .024, r.H - .050 - h * .4, .012, 2 * i, 5, .0034)
    return punto(punto(d, r, f.mappa(), '#5f7050'), r, g.mappa(), '#a5452f')
def grembiule_lino(r): e = np.minimum(fondo(r), lati(r)); return oro_su(panno(r, '#cdbf9f', .35, '#a69675', sbiadito=.07), r, np.maximum(filo(e, .016, .0018), filo(e, .024, .0010)), .0004, '#a5553f', metallo=0., ruv=.9)
def intreccio(r, a, b, passo=.013):
    i = np.floor(r.V / (passo * .55)); u = r.U / passo + (i % 2) * .5; k = np.abs(np.sin(u * np.pi)); v = np.abs(np.sin(r.V / (passo * .55) * np.pi)); h = k ** .6 * v ** .5; n = r.n(.02, 3); c = mix(r.pieno(b), r.pieno(a), np.clip(h * .9 + (n - .5) * .22, 0, 1)); return dict(c=c * (.9 + .16 * n[..., None]), h=h * .0032, r=.88 - .1 * h, m=np.zeros(h.shape))
def d_coperta(r):
    """Coperta di lana arrotolata: ruggine con righe ocra e brune, due frange lise."""
    d = panno(r, '#a04a2a', .5, '#7a341c'); l, s_, L, S = lungo_corto(r); q = np.minimum(l, L - l); riga_ = lambda a, w: np.clip(1.4 - np.abs(q - a) / w, 0, 1)
    for a, w, c in ((.045, .014, '#d9a850'), (.075, .006, '#3a2a24'), (.100, .008, '#e2cfa2'), (.128, .006, '#3a2a24'), (.215, .010, '#d9a850')): k = riga_(a, w); d['c'] = mix(d['c'], r.pieno(c), k * .9)
    n = r.n(.008, 3); d['c'] = d['c'] * (.86 + .28 * n)[..., None]; d['h'] = d['h'] + (n - .5) * .0016; return d
def d_coperta_testa(r):
    """Il rotolo visto di testa: la spirale degli strati."""
    x, y = r.U - r.W / 2, r.V - r.H / 2; ra = np.hypot(x, y); q = (ra / .013 - np.arctan2(y, x) / 6.2832) % 1; k = np.clip(1 - np.abs(q - .5) / .28, 0, 1); d = panno(r, '#a34a27', .4, '#7a3218'); d['c'] = d['c'] * (1.08 - .72 * k)[..., None]; d['h'] = d['h'] - k * .003; return d
def d_sciarpa(r):
    d = panno(r, '#a07a48', .4, '#785730'); l, s_, L, S = lungo_corto(r); k = fili1d(s_ + .004 * np.sin(l * 40), 70, 33); d['h'] = d['h'] + k * .0045; d['c'] = d['c'] * (.74 + .42 * k)[..., None]
    if r.p.nome == 'sciarpa_capo': e = L - l if r.P[-1 if r.H >= r.W else r.h // 2, r.w // 2 if r.H >= r.W else -1, 2] < r.P[0 if r.H >= r.W else r.h // 2, r.w // 2 if r.H >= r.W else 0, 2] else l; d['c'] = mix(d['c'], r.pieno('#6b2c1c'), np.maximum(filo(e, .030, .005), filo(e, .046, .0022)) * .85); d['c'] = d['c'] * (1 - .45 * (e < .016) * (fili1d(s_, 260, 9) < .5))[..., None]
    return d
def d_zucca(r): d = cuoio(r, '#8a5a30', .5, .46); n = r.n(.03, 3); d['c'] = d['c'] * (.8 + .4 * n)[..., None]; return d
def d_corda(r): d = panno(r, '#8d7348', .3, '#5c4727'); l, s_, L, S = lungo_corto(r); t = np.sin((l + s_ * .9) * 2 * np.pi / .010); d['c'] = d['c'] * (.78 + .3 * t)[..., None]; d['h'] = d['h'] + t * .0010; return d
def d_vimini(r): return intreccio(r, '#a88452', '#4a3420')
def d_paglia(r): d = intreccio(r, '#bda77c', '#75603c', .010); e = r.V if r.H < r.W else r.U; d['c'] = d['c'] * (1 - .25 * np.clip(1 - np.abs(np.sin(r.V * np.pi / .035)) / .25, 0, 1))[..., None]; return d
def d_elmo(r):
    d = antico(r, martellato(r, .024), .0012, 'ferro', .64, met=.66, ruv=.42, contr=.25, arg=.25, nero=.25); d['c'] = mix(d['c'], sfoca(d['c'].mean(-1), 6.)[..., None] * np.array([1.02, 1., .96]), .55); b = d_bronzo(r); b['c'] = mix(b['c'], b['c'].mean((0, 1), keepdims=True) * np.ones(3), .45); t = r.V / r.H; q = (r.U / r.W * 8) % 1; k = np.clip(1.3 - np.abs(q - .5) * r.W / 8 / .0035, 0, 1) * (t > .30); g = np.maximum(k, liscio(.30, .27, t)); unisci_(d, b, g); d['h'] = d['h'] + g * .0014; f = borchie(r, [(r.W * (i + .5) / 16, r.H * .16) for i in range(16)], .0046); unisci_(d, antico(r, f, .003, 'ottone', .66, ruv=.45, arg=.25), np.clip(f * 2, 0, 1)); om = np.clip(1 - np.abs(t - .305) * r.H / .004, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; return d
def d_crine(r): d = d_nappa(r); return d
# ---------------------------------------------------------------- le cose dei quattro nuovi (giro 17)
def accesa(r, c):      # nel gioco metallo pieno e lucidissimo insieme vogliono dire "fa luce": li legge paesani.ts
    u = np.ones((r.h, r.w)); return dict(c=np.clip(c, .012, .9), h=0 * u, r=.06 * u, m=u)
def d_lume(r):
    """La carta della lanterna: calda e chiara al centro, ambra verso i bordi, con le stecche in ombra."""
    v = np.clip(r.V / r.H, 0, 1); q = (r.U / r.W * 6) % 1; f = .30 + .70 * np.exp(-((v - .55) / .34) ** 2) * (.78 + .22 * np.sin(q * np.pi)); st = np.clip(1.4 - np.minimum(q, 1 - q) * r.W / 6 / .0026, 0, 1); f = f * (.90 + .20 * r.n(.02, 3)) * (1 - .82 * st); return accesa(r, mix(r.pieno('#7a2a08'), r.pieno('#ffd890'), np.clip(f, 0, 1)) * (.35 + .65 * f)[..., None])
def d_cristallo(r):
    """Scheggia di pietra viola: facce piatte, vene chiare, accesa dentro."""
    q = (r.U / r.W * 6) % 1; fa = np.random.RandomState(6).rand(8)[np.clip((r.U / r.W * 6).astype(int), 0, 7)]; ve = np.clip(1 - np.abs(r.n(.012, 3, 5) - .5) / .03, 0, 1); f = .30 + .45 * fa + .35 * ve + .30 * np.clip(1 - np.minimum(q, 1 - q) / .06, 0, 1); return accesa(r, mix(r.pieno('#2a0c5a'), r.pieno('#d9b4ff'), np.clip(f, 0, 1)))
def d_giada(r):
    """Tegoline di bronzo passate al verde, sbiadite sui bordi: il tetto della lanterna."""
    b = r.n(.010, 3); k = np.abs(np.sin(r.U * np.pi / .012)) ** .5; d = panno(r, '#2f6d5c', .4, '#1b463c'); d['c'] = d['c'] * (.62 + .46 * k)[..., None] * (.85 + .3 * b[..., None]); d['h'] = d['h'] + k * .0010; d['r'] = .50 + .2 * b; d['m'] = np.full(b.shape, .25); return oro_su(d, r, filo(r.H - r.V, .004, .0030), .0010, '#a8874e')
def d_pagina(r):
    """Due pagine scritte a mano in righe che non sono parole, con il disegno di una pietra e i suoi cerchi."""
    d = panno(r, '#cdbd98', .3, '#a8946a', trama=.0006, sbiadito=0.); d['c'] = d['c'] * (.90 + .16 * r.n(.03, 3))[..., None]; e = r.orlo(); d['c'] = mix(d['c'], r.pieno('#8a6f45'), np.exp(-np.maximum(e, 0) / .006) * .55); f = r.foglio(); rs = np.random.RandomState(12); W, H = r.W, r.H; lu = W if W > H else H
    met = W * .5 if W > H * 1.05 else W; pagine = 2 if W > H * 1.05 else 1
    for p in range(pagine):
        x0, x1 = p * met + .016, (p + 1) * met - .014
        for i, y in enumerate(np.arange(.018, H - .016, .0088)):
            if (p == 1 or pagine == 1) and .055 < y < .135: continue
            x = x0 + (.010 if i % 5 == 0 else 0)
            while x < x1 - .004: l = rs.uniform(.004, .013); f.linea([(x + l * t, y + .0011 * math.sin(t * 9 + i + x * 300)) for t in np.linspace(0, 1, 7)], .0012); x += l + rs.uniform(.0022, .0040)
    cx, cy = (pagine - .5) * met, .095; g = r.foglio()
    for q in (.020, .027, .034): g.linea([(cx + math.cos(a) * q, cy + math.sin(a) * q) for a in np.linspace(.35 + q * 9, 5.9, 40)], .0009)
    pi = [(cx, cy - .017), (cx + .008, cy - .004), (cx + .005, cy + .014), (cx - .005, cy + .014), (cx - .008, cy - .004)]; g.area(pi); d['c'] = mix(d['c'], r.pieno('#2e2016'), f.mappa() * .80); d['c'] = mix(d['c'], r.pieno('#5a2f8a'), g.mappa() * .85); d['r'] = np.full(d['r'].shape, .82); return d
def d_copertina(r): d = cuoio(r, '#3b2350', .7, .5); b = r.bordo(); return oro_su(d, r, np.maximum(filo(b, .008, .0016), filo(b, .013, .0008)), .0008, '#b8935a')
def d_taglio(r): d = panno(r, '#c4b28a', .2); k = fili1d(r.V if r.W > r.H else r.U, 900, 4); d['c'] = d['c'] * (.72 + .4 * k)[..., None]; return d
def d_pergamena(r): d = panno(r, '#c9b88f', .4, '#a08a5e', trama=.0007); d['c'] = d['c'] * (.86 + .22 * r.n(.03, 3))[..., None]; e = np.minimum(r.V, r.H - r.V) if r.H > r.W else np.minimum(r.U, r.W - r.U); d['c'] = mix(d['c'], r.pieno('#7a5f38'), np.exp(-np.maximum(e, 0) / .006) * .6); return d
def d_mantellina(r):
    """La mantellina del saggio: lana lilla scura con le stelle ricamate e l'orlo d'oro."""
    d = panno(r, '#5d4a7c', .4, '#43345c', sbiadito=.12); f = r.foglio(); rs = np.random.RandomState(8)
    for y in np.arange(.040, r.H - .06, .052):
        for x in np.arange(.02 + .03 * ((y / .052) % 2 > 1), r.W, .062):
            X, Y, R = x + rs.uniform(-.008, .008), y + rs.uniform(-.008, .008), rs.uniform(.005, .009)
            for a in np.arange(4) * np.pi / 4: f.affusola([(X, Y), (X + math.cos(a) * R, Y + math.sin(a) * R)], .0022, .0006); f.affusola([(X, Y), (X - math.cos(a) * R, Y - math.sin(a) * R)], .0022, .0006)
    d = oro_tessuto(d, r, f.mappa(), .0006, '#c8a868', .15); return striscia_ornata(d, r, fondo(r), r.U, .040, '#2a1f40', 'onda', .034, '#c0a060')
def d_mantello(r):
    """Il mantello del capitano: lana rossa pesante, bordo blu con la greca d'ottone, scolorito in alto dal sole."""
    d = panno(r, '#7a201b', .5, '#541411', sbiadito=.20); d['c'] = d['c'] * (1.06 - .16 * np.clip(r.V / r.H, 0, 1))[..., None]; e = np.minimum(fondo(r), lati(r)); d = striscia_ornata(d, r, e, np.where(fondo(r) < lati(r), r.U, r.V), .046, '#1c2640', 'greca', .044, '#a98850'); return polvere(d, r, .05, .6, .5)
def d_grano(r): d = cuoio(r, '#6a3a20', .4, .40); d['c'] = d['c'] * (.75 + .5 * np.abs(np.sin((r.V if r.H > r.W else r.U) * np.pi / .0165)))[..., None]; return d
def d_secchio(r):
    """Doghe di legno strette da due cerchi di ferro."""
    q = (r.U / .034) % 1; i = np.floor(r.U / .034).astype(int) % 32; to = np.random.RandomState(3).uniform(.80, 1.14, 32)[i]; ve = fili1d(r.U + .003 * np.sin(r.V * 30 + i), 60, 9); d = cuoio(r, '#8a6238', .4, .7); d['c'] = d['c'] * (to * (.70 + .5 * ve))[..., None]; g = np.clip(1.3 - np.minimum(q, 1 - q) * .034 / .0014, 0, 1); d['c'] = d['c'] * (1 - .7 * g)[..., None]; d['h'] = d['h'] - g * .0016
    for y in (.22, .76): b = liscio(.0100, .0085, np.abs(r.V / r.H - y) * r.H); unisci_(d, d_ferro(r), b); d['h'] = d['h'] + b * .0018
    return d
def d_carota(r): d = cuoio(r, '#c0602a', .2, .6); v = r.V if r.H > r.W else r.U; k = np.clip(1 - np.abs(np.sin(v * 230 + 2 * r.n(.01, 2))) / .22, 0, 1); d['c'] = d['c'] * (1 - .35 * k)[..., None]; return d
def d_foglia(r): d = panno(r, '#5f7a34', .3, '#3f5522', trama=.0008); d['c'] = d['c'] * (.6 + .7 * fili1d(r.U + r.V * .2, 160, 7))[..., None]; return d
def d_filo_paglia(r): d = panno(r, '#cdb068', .2); return d
def d_criniera(r): d = d_nappa(r); g = d['c'].mean(-1, keepdims=True); d['c'] = g * np.array([1.25, .95, .68]) * 1.1; return d
# ---------------------------------------------------------------- le cose di pescatore, minatore, gioielliere, allevatrice
def d_mantella_paglia(r):
    """Fasci di paglia legati a file: ogni fila copre la testa di quella sotto e finisce sfrangiata."""
    n = 4; y = r.V / r.H * n; i = np.minimum(np.floor(y), n - 1); q = y - i; st = fili1d(r.U + .004 * np.sin(r.V * 22 + i) + i * .013, 330, 21); gr = fili1d(r.U + i * .37, 46, 5); bo = .80 + .30 * fili1d(r.U + i * .11, 120, 3); d = panno(r, '#b79a5c', .3, '#7d6535'); d['c'] = d['c'] * ((.50 + .60 * st) * (.78 + .36 * gr) * (.62 + .50 * np.clip(q * 1.5, 0, 1)))[..., None]; k = np.clip(1.25 - np.abs(q - .20) / .045, 0, 1) * (i > 0); d['c'] = mix(d['c'], r.pieno('#6b4a28'), k * .55); d['h'] = st * .0022 + q * .0035 - k * .002; d['a'] = np.where((i == n - 1) & (q > bo - .12 + .2 * st - .1), 0., 1.); d['r'] = np.full(st.shape, .86); return d
def d_mantella_piume(r):
    """Piume a scaglie, chiare in punta e brune alla radice, con il fusto in mezzo: la fila in fondo ha il bordo a onde."""
    px, py = .056, .042; tot = np.zeros((r.h, r.w)); col = r.pieno('#4a3222') * .8; h = np.zeros((r.h, r.w)); al = np.zeros((r.h, r.w)); rg = int(r.H / py) + 2
    for j in range(rg, -2, -1):
        y0 = j * py; u = r.U / px + .5 * (j % 2); i = np.floor(u); x = (u - i - .5) * px; v = (r.V - y0) / (py * 2.3); w = px * .56 * np.sqrt(np.clip(1 - np.clip(v * 2 - 1, 0, 1) ** 2.2, 0, 1)); m = (v > 0) & (v < 1) & (np.abs(x) < w) & (y0 + py * 2.3 < r.H + .004); ca = np.random.RandomState(4).rand(97)[((i * 7 + j * 13) % 97).astype(int)]; ba = fili1d(r.U * 1. + np.abs(x) * .0 + r.V * .9 * np.sign(x), 520, 8)
        c_ = mix(r.pieno('#5d3d26'), r.pieno('#c49a62'), np.clip(v * 1.25 - .25, 0, 1)) * (.74 + .42 * ca)[..., None]; c_ = mix(c_, r.pieno('#e9dcc0'), np.clip((v - .86) / .06, 0, 1) * .85); c_ = mix(c_, r.pieno('#2b1b12'), np.exp(-((v - .74) / .06) ** 2) * .75); c_ = c_ * (.80 + .34 * ba)[..., None]; c_ = mix(c_, r.pieno('#e6d2a8'), np.clip(1.2 - np.abs(x) / .0011, 0, 1) * .7 * (v < .9)); col = np.where(m[..., None], c_, col); h = np.where(m, .0030 * (1 - (x / px * 1.6) ** 2) + .0025 * v, h); al = np.where(m, 1., al)
    al = np.where(r.V < r.H - .055, 1., al); return dict(c=col, h=h, r=np.full(h.shape, .74), m=np.zeros(h.shape), a=al)
def d_pesce(r):
    """Dorso scuro, fianco d'argento, scaglie piccole. La cucitura del pezzo sta sulla pancia."""
    q = np.abs(r.U / r.W - .5) * 2; s = np.abs(np.sin(r.U * np.pi / .007 + (np.floor(r.V / .005) % 2) * 1.57)) * np.abs(np.sin(r.V * np.pi / .005)); c = mix(r.pieno('#3d5a5e'), r.pieno('#8f9690'), np.clip((q - .12) * 2.6, 0, 1)); c = mix(c, r.pieno('#b8683a'), np.exp(-((q - .42) / .07) ** 2) * .45); return dict(c=c * (.72 + .40 * s)[..., None], h=s * .0006, r=.40 + .16 * (1 - s), m=np.full(s.shape, .25))
def d_canna(r):
    """Bambù lucidato dalle mani: nodi scuri ogni palmo."""
    l, s_, L, S = lungo_corto(r); q = np.minimum(l % .17, .17 - l % .17); d = cuoio(r, '#a98a4a', .25, .42); d['c'] = d['c'] * (.80 + .34 * fili1d(s_ * 3 + .02 * l, 160, 4))[..., None]; k = np.exp(-(q / .0045) ** 2); d['c'] = mix(d['c'], r.pieno('#4a3318'), k * .85); d['h'] = d['h'] + k * .0014; return d
def d_uovo(r):
    """Guscio panna con le macchie turchesi e brune, un poco lucido."""
    n = r.n(.018, 3, 4); m = r.n(.006, 2, 9); d = dict(c=r.pieno('#d8c8a4') * (.88 + .20 * r.n(.05, 2))[..., None], h=(m - .5) * .0003, r=np.full(n.shape, .38), m=np.zeros(n.shape)); k = np.clip((n - .56) * 16, 0, 1); d['c'] = mix(d['c'], r.pieno('#2f7f80'), k * .85); k2 = np.clip((m - .66) * 16, 0, 1); d['c'] = mix(d['c'], r.pieno('#5d3f28'), k2 * .8); return d
def d_pietra(r): n = r.n(.012, 3); d = cuoio(r, '#6a625a', .6, .8); d['c'] = d['c'] * (.6 + .8 * n)[..., None]; d['h'] = (n - .5) * .003; return d
def d_rame(r):
    n = r.n(.010, 3); k = np.clip((n - .5) * 9, 0, 1); d = cuoio(r, '#6a625a', .5, .7); d['c'] = mix(d['c'] * (.6 + .7 * n)[..., None], r.pieno('#c9713a') * (.7 + .6 * n)[..., None], k); d['m'] = k * .7; d['r'] = .75 - .40 * k; return d
def d_velluto(r):
    """Il fondo del banchetto: velluto scuro a caselle con il filo d'oro."""
    d = panno(r, '#3a1230', .3, '#24081e'); q = np.minimum(np.abs((r.U / .056 + .5) % 1 - .5) * .056, np.abs((r.V / .052 + .5) % 1 - .5) * .052); return oro_su(d, r, np.clip(1.4 - q / .0016, 0, 1), .0008, '#b8935a')
def d_gemma(r):
    """Pietra tagliata che fa luce: il colore viene dal nome del pezzo."""
    a, b = dict(rossa=('#5a0410', '#ff7a6a'), verde=('#04402a', '#7affc0'), blu=('#06205c', '#8ac4ff'), ambra=('#5c2404', '#ffd070'))[r.p.nome.split('_')[1]]; fa = np.random.RandomState(6).rand(9)[np.clip((r.U / r.W * 8).astype(int), 0, 8)]; q = (r.U / r.W * 8) % 1; f = .25 + .55 * fa + .35 * np.clip(1 - np.minimum(q, 1 - q) / .08, 0, 1); return accesa(r, mix(r.pieno(a), r.pieno(b), np.clip(f, 0, 1)))
def d_turbante(r):
    """Seta verde a pieghe fitte, avvolta: ogni giro ha un filo d'oro sul bordo."""
    d = fascia_(r, '#1f5a44', '#123a2c', 4, .0026); l, s, L, S = lungo_corto(r); return oro_tessuto(d, r, np.maximum(filo(s, .008, .0016), filo(S - s, .008, .0016)), .0006, '#c39a55')
def d_piuma(r): d = d_nappa(r); g = d['c'].mean(-1, keepdims=True); q = (r.V / r.H)[..., None]; d['c'] = g * np.array([2.6, 1.9, 1.2]) * (1 - .6 * (q > .72)); d['a'] = np.ones(r.V.shape); return d
def d_fazzoletto(r): d = fiorellini(panno(r, '#a8452c', .4, '#7a2f1c'), r, '#e2c48e', .026, .0048); return d
def grinza(X, Z, pts, w, forza):
    """Una piega sola lungo una curva (metri sulla stoffa): cresta con il solco a fianco, che nasce piena e muore sfumando."""
    a, b, c = (np.asarray(p, float) for p in pts); u = np.linspace(0, 1, 13)[:, None]; Q = a * (1 - u) ** 2 + 2 * b * u * (1 - u) + c * u ** 2; best = np.full(X.shape, 9.); lato = np.zeros(X.shape); tt = np.zeros(X.shape)
    for i in range(12):
        p, v = Q[i], Q[i + 1] - Q[i]; L = max(v @ v, 1e-9); t = np.clip(((X - p[0]) * v[0] + (Z - p[1]) * v[1]) / L, 0, 1); dx, dz = X - p[0] - t * v[0], Z - p[1] - t * v[1]; e = np.hypot(dx, dz); m = e < best; best = np.where(m, e, best); lato = np.where(m, (dx * v[1] - dz * v[0]) / math.sqrt(L), lato); tt = np.where(m, (i + t) / 12, tt)
    s_ = np.where(lato < 0, -1, 1) * best; W = w * (.75 + .9 * tt); A = liscio(0, .10, tt) * (1 - tt) ** .75 * forza * 1.25; return A * (np.exp(-(s_ / W) ** 2) - .62 * np.exp(-((s_ - 1.7 * W) / W) ** 2))
def pieghe(r, d):
    """Pieghe dell'abito cucito addosso. Nascono dove la stoffa è tenuta (spalla e ascella, cintura, gomito, polso) e muoiono nel vuoto: ognuna ha la sua lunghezza e la sua direzione. Stanno nel rilievo e un poco nel colore."""
    c = r.ctx; S = r.P.shape[:2]; P = r.P.reshape(-1, 3); z = P[:, 2]; zv = c.ossa['spine_01'][1][2] + .03; C = c.centro(zv + .1); th = np.arctan2(P[:, 0] - C[0], C[1] - P[:, 1]); cr = lambda q, sc, se: 1 - np.abs(2 * np.clip((fili1d(q + 50, sc, se) - .5) * 1.6 + .5, 0, 1) - 1); tot = np.zeros(len(P)); brac = np.zeros(len(P)); onda = (r.n(.09, 2, 17).ravel() - .5) * .030
    for i, k in enumerate('lr'):
        A, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); t, o = np.full(len(P), 9.), np.full(len(P), 9.)
        for j, (a, b) in enumerate(((A, E), (E, W))): u = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); q = np.linalg.norm(P - (a + u[:, None] * (b - a)), axis=1); m = q < o; t = np.where(m, j + u, t); o = np.where(m, q, o)
        al = np.where(r.arto == k, 1., 0.) if hasattr(r, 'arto') else liscio(.12, .075, o) * liscio(.10, .32, t); brac = np.maximum(brac, al); L = np.linalg.norm(E - A)
        ax = norm(E - A); dentro = norm(A - E) + norm(W - E); dentro = dentro - ax * (dentro @ ax); X = norm(dentro if np.linalg.norm(dentro) > .05 else np.cross(ax, V_(0, 0, 1.01))); Y = np.cross(ax, X); fi = np.arctan2((P - A) @ Y, (P - A) @ X); piega_g = .30 + .70 * np.cos(fi / 2) ** 2      # l'incavo del gomito è dalla parte di X
        tl = t * L + onda; tot += al * (cr(tl + .016 * np.cos(fi) + .010 * np.sin(2 * fi + 2 * i), 24, 71 + i) * (1.05 * piega_g * np.exp(-((t - 1.02) / .15) ** 2) + .50 * liscio(1.62, 1.84, t)) + .52 * cr(fi * .040 + .42 * tl, 19, 75 + i) * liscio(.12, .34, t) * liscio(1.75, 1.45, t) * (1 - .7 * np.exp(-((t - 1.02) / .14) ** 2)))
    X = th * .150 + onda * .5; Z = z + onda * .6; zs = min(c.ossa['upperarm_l'][1][2], c.ossa['upperarm_r'][1][2]); rs = np.random.RandomState(len(c.nome) * 7 + 3); g_ = np.zeros(len(P)); j = lambda k: (rs.rand() - .5) * 2 * k
    for g in (1, -1):
        for dietro in (0, 1):      # davanti e sulla schiena: dall'ascella verso la vita, ognuna più corta o più lunga
            x0 = (.172 if not dietro else .300); v = 1 if not dietro else -1
            for q, lu in ((.045, .25), (.100, .17)) if (g > 0) != bool(dietro) else ((.070, .22), (.130, .19)): a = (g * (x0 + j(.006)), zs - q + j(.012)); fine = (a[0] - g * v * lu * (.44 + j(.16)), a[1] - lu * (.88 + j(.10))); g_ += grinza(X if not dietro else g * np.mod(g * X, .9425), Z, (a, (a[0] - g * v * lu * (.34 + j(.08)), a[1] - lu * (.26 + j(.12))), fine), .0125 + abs(j(.005)), .44 + j(.16))
        if 1:      # dalla cucitura della spalla giù sul petto, appena
            a = (g * (.085 + j(.01)), zs + .035); g_ += grinza(X, Z, (a, (a[0] - g * .004, a[1] - .06), (a[0] - g * (.030 + j(.01)), a[1] - .15 + j(.03))), .010, .55)
    n = 15; giro = (np.arange(n) + .5) / n * .9425 - .47125 + np.array([j(.020) for _ in range(n)])      # arricciature sopra la cintura: corte, storte, mai uguali
    for x0 in giro: lu = .045 + .085 * rs.rand() ** 1.5; g_ += grinza(X, Z, ((x0, zv + .030), (x0 + j(.012), zv + .03 + lu * .5), (x0 + j(.030), zv + .03 + lu)), .0070 + .003 * rs.rand(), .75 + .4 * rs.rand())
    tot = sfoca((tot + (1 - brac) * g_).reshape(S), .0020 * r.ppm); br = np.clip(brac.reshape(S), 0, 1); d['h'] = d['h'] + tot * .0080; cav = tot - sfoca(tot, .016 * r.ppm); d['c'] = d['c'] * (1 + np.clip(cav * (.18 - .06 * br), -.14, .07))[..., None]; return d
FERME = ('mantella_', 'pesce', 'canna', 'uovo', 'pietra', 'rame', 'gemma', 'piuma', 'turbante', 'volto', 'mano', 'pelle', 'occhio', 'ciglia', 'capelli', 'chioma', 'barba', 'bronzo', 'oro', 'ferro', 'acciaio', 'elmo', 'lamelle', 'asta', 'crine', 'nappa', 'vimini', 'paglia', 'corallo', 'cinghia', 'cintura', 'suola', 'bracciale', 'zucca', 'corda', 'falda_lamelle', 'stivale', 'borsa', 'corpetto', 'falda_fabbro', 'lume', 'cristallo', 'giada', 'pagina', 'copertina', 'taglio', 'pergamena', 'grano', 'secchio', 'carota', 'foglia', 'filo_paglia', 'criniera', 'fodero')
def vissuto(d, r):
    """La stoffa portata: fili grossi e fini, sole sulle spalle, unto dove si tocca, terra sugli orli bassi, gomiti e ginocchia lisi, solchi più scuri."""
    P = r.P; z = P[..., 2]; c = r.ctx; seta = 'rossa' in r.p.mat or 'oro' in r.p.mat; k = .5 if seta or r.p.mat == 'seta_chiara' else 1.; m0 = 1 - np.clip(d['m'] * 2, 0, 1)
    fu, fv = fili1d(r.U + .004 * r.n(.04, 2), 55, 61), fili1d(r.V + .004 * r.n(.04, 2), 55, 62); gr = r.n(.16, 2); d['c'] = d['c'] * (1 + k * m0 * (.030 * (fu - .5) + .09 * (gr - .5)))[..., None]; d['h'] = d['h'] + ((fu - .5) + (fv - .5)) * .0002
    un = np.clip(r.n(.045, 4) * 2.7 - 1.45, 0, 1) * k * m0; d['c'] = d['c'] * mix(np.ones(3), np.array([.76, .72, .66]), un * .30); d['r'] = d['r'] - .05 * un      # macchie vecchie, lavate
    N = getattr(r, 'Nq', None)
    li = np.zeros(z.shape)
    for q in ('lowerarm_l', 'lowerarm_r', 'calf_l', 'calf_r'): dd = np.linalg.norm(P - c.ossa[q][1], axis=-1); li = np.maximum(li, liscio(.105, .055, dd))
    if r.p.nome.startswith(('manica', 'busto', 'giacca', 'calzone')): li = li * np.clip(r.n(.02, 4) * 2.4 - .7, 0, 1) * k; g = d['c'].mean(-1, keepdims=True); d['c'] = mix(d['c'], g * .55 + d['c'] * .60 + .055, li * .55); d['r'] = d['r'] + .03 * li
    if r.p.nome.startswith(('bavero', 'colletto', 'manica')) or r.p.nome.startswith('giro'): e = np.minimum(fondo(r) if r.p.nome.startswith('manica') else r.orlo(), .03); s_ = np.exp(-np.maximum(e, 0) / .006) * np.clip(r.n(.02, 3) * 1.8 - .4, 0, 1) * k; d['c'] = mix(d['c'], d['c'] * np.array([.62, .56, .48]) + .012, s_ * .7)
    te = np.clip(1 - z / (.34 if k == 1. else .16), 0, 1) ** 1.5 * np.clip(r.n(.06, 4) * 2.0 - .35, 0, 1) * k; d['c'] = mix(d['c'], r.pieno('#59422d'), te * .62); d['r'] = np.clip(d['r'] + .05 * te, 0, 1)
    h = d['h']; a = sfoca(h, .0025 * r.ppm) - sfoca(h, .018 * r.ppm); a = a / max(np.percentile(np.abs(a), 97), 4e-4); d['c'] = d['c'] * (1 - .13 * np.clip(-a, 0, 1) + .06 * np.clip(a, 0, 1) * m0)[..., None]; return d
def dipingi(r):
    GRIGIO[0] = r.ctx.sch['volto'].get('grigio', 0.); BIANCO[0] = r.ctx.sch['volto'].get('bianco', 0.); TINTA[0] = r.ctx.sch['volto'].get('tinta'); STOFFA[0] = not r.p.mat.startswith(('volto', 'mano', 'pelle', 'occhio', 'ciglia', 'capelli', 'chioma', 'barba')); STOFFA_ = STOFFA[0]; d = globals()['d_' + r.p.mat](r); STOFFA[0] = False
    if STOFFA_ and not r.p.mat.startswith(FERME) and r.P[..., 2].min() < .55:      # terra della piazza: si ferma a strisce e a macchie sugli orli, mai una fascia pari
        zz = r.P[..., 2]; zo = zz[r.mask].min(); alt = .035 + .13 * r.n(.10, 3, 91) ** 1.5 + .05 * fili1d(r.U, 30, 92); f = np.clip((zo + alt - zz) / .05, 0, 1) * (.45 + .55 * r.n(.012, 3, 93)); d['c'] = mix(d['c'], r.pieno('#4f3924') * (.75 + .5 * r.n(.02, 2, 94))[..., None], np.clip(f, 0, 1) * .72 * liscio(.60, .35, zo)); d['r'] = d['r'] + .1 * f
    if r.p.nome in ('busto', 'giacca') and r.p.mat not in ('giubba',) or r.p.nome.startswith('manica_'): d = pieghe(r, d)
    if not r.p.mat.startswith(FERME) and r.p.mat != 'grembiule' or r.p.mat.startswith('bavero'): d = vissuto(d, r)
    return d
