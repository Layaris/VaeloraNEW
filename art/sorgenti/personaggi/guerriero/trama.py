"""Materiali: per ogni pezzo una funzione dipinge colore, rilievo (metri), ruvidità, metallo e trasparenza nel suo rettangolo dell'atlante.
Il colore è senza ombre: la luce la mette il motore, la cavità la mette l'occlusione cotta."""
import math
import numpy as np
from PIL import Image, ImageDraw
from disegni import *
from geo import liscio, interp, norm
import foto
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
def tela(r, col, trama=.0011, usura=.25, scuro=.5, col2=None):
    a, b = r.n(.09), r.n(.012, 2); c = r.pieno(col) * (.82 + .30 * a[..., None] + .16 * (b[..., None] - .5))
    if col2 is not None: c = mix(c, r.pieno(col2), np.clip(r.n(.05, 4) * 3 - 1.7, 0, 1) * usura)
    k = 2 * np.pi / max(trama, 2.6 / r.ppm); t = np.sin((r.U + r.V) * k) * .5 + np.sin((r.U - r.V) * k) * .5
    c = c * (1 + .06 * t[..., None]); h = t * .00012 + (r.n(.03, 3) - .5) * .0012 + (r.n(.006, 2) - .5) * .0003; return dict(c=c, h=h, r=np.full(a.shape, .88) - .08 * b, m=np.zeros(a.shape))
def cuoio(r, col, usura=.5, lucido=.52):
    a, b, g = r.n(.05), r.n(.0035, 3), r.n(.012, 4); c = r.pieno(col) * (.72 + .5 * a[..., None]) * (.88 + .24 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 9000), .03 * r.ppm, s=int(r.w))
    u = np.clip(g * 3.2 - 1.9, 0, 1) * usura; c = mix(c, r.pieno(np.minimum(hx(col) * 2.1 + .07, .6)), np.clip(u * .55 + sg * .45 * usura, 0, 1)); cre = np.abs(r.n(.014, 3) - .5) < .012
    c = c * (1 - .35 * sfoca(cre.astype(float), .7)[..., None]); return dict(c=c, h=(b - .5) * .0005 - sg * .0003 - sfoca(cre.astype(float), .8) * .0004 + a * .0006, r=lucido + .16 * b - .10 * a + .1 * u, m=np.zeros(a.shape))
def ferro(r, col='#6E655C', usura=.6):
    a, b = r.n(.04, 4), r.n(.006, 3); c = r.pieno(col) * (.55 + .55 * a[..., None]) * (.85 + .3 * b[..., None]); sg = graffi(r.h, r.w, int(r.W * r.H * 16000), .025 * r.ppm, s=int(r.h) + 7); c = mix(c, r.pieno('#B8AB9C'), sg * usura * .6)
    rug = np.clip(r.n(.03, 4) * 3 - 1.9, 0, 1); c = mix(c, r.pieno('#4A2E1E'), rug * .45); return dict(c=c, h=(b - .5) * .0004 - sg * .0002, r=np.clip(.40 + .22 * b + .25 * rug - .1 * sg, 0, 1), m=1 - rug * .55)
def oro_su(d, r, f, alto, col='#A38A62', scava=True, metallo=1.0, ruv=.36):
    """Posa metallo dorato in rilievo dove f>0: chiaro sui pieni, bruno negli incavi."""
    b = r.n(.008, 3); s = sfoca(f, max(.8, .0010 * r.ppm)); g = np.clip(f, 0, 1); cc = mix(r.pieno('#5A3E20'), r.pieno(col) * 1.12, np.clip(s * 1.3 - .25 + (b - .5) * .5, 0, 1)); d['c'] = mix(d['c'], cc, g); d['h'] = d['h'] + s * alto
    if scava: d['c'] = d['c'] * (1 - .45 * np.clip(sfoca(f, .0022 * r.ppm) - g, 0, 1))[..., None]
    d['m'] = d['m'] * (1 - g) + metallo * g; d['r'] = d['r'] * (1 - g) + (ruv + .2 * b) * g; return d
def oro_da(r, lu, ri, col='#A38A62', alto=.004, scuro='#1E1409'):
    """Metallo da rilievo della bozza: colore dalla luminosità (cavità scure, pieni caldi)."""
    b = r.n(.004, 3); t = np.clip(lu * .75 + ri * .35 + (b - .5) * .16, 0, 1); x = [0, .25, .55, .8, 1]; K = np.stack([hx(scuro), hx('#3E2B19'), hx('#7A5F3E'), hx(col) * 1.08, hx('#DCC69C')]); c = np.stack([np.interp(t, x, K[:, i]) for i in range(3)], -1)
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
PELLE = '#B97F5C'
def pelle(r, col=PELLE):
    a, b, p = r.n(.08), r.n(.018, 3), r.n(.0022, 2); c = r.pieno(col) * (.93 + .14 * a[..., None]) * (.95 + .10 * b[..., None]); ros = np.clip(r.n(.05, 3) * 2.4 - 1.1, 0, 1); c = c * mix(np.ones(3), np.array([1.05, .93, .88]), ros * .7)
    v = np.clip(1 - np.abs(r.n(.05, 2, 77) - .5) / .010, 0, 1) * np.clip(r.n(.09, 1, 5) * 3 - 1.2, 0, 1); v = sfoca(v, .0014 * r.ppm); c = c * mix(np.ones(3), np.array([.95, .97, 1.0]), v * .8)
    return dict(c=c, h=(p - .5) * .00022 + v * .0007, r=.46 + .10 * b + .08 * p, m=np.zeros(a.shape))
def d_pelle(r): return pelle(r)
def tinta_viva(d, r, C, fac, quota=.75, alto=.0022, raggio=.030):
    """Muscoli e vene dalla bozza: solo i chiari e scuri stretti, la luce larga dipinta si toglie."""
    L = lum(C); det = L / (sfoca(L, raggio * r.ppm) + .02); fac = sfoca(fac, .004 * r.ppm); d['c'] = np.clip(d['c'] * (1 + (np.clip(det, .55, 1.6)[..., None] ** quota - 1) * fac[..., None]), 0, 1); d['h'] = d['h'] + fac * (np.clip(sfoca(det, .0015 * r.ppm), .5, 1.7) - 1) * alto; return d
def leggi_bozza(nome, X, Y):
    im = bozza(nome); h, w = im.shape[:2]; X, Y = np.clip(X, 0, w - 1.01), np.clip(Y, 0, h - 1.01); a, b = X.astype(int), Y.astype(int); fx, fy = (X - a)[..., None], (Y - b)[..., None]; return im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy
def d_braccio(r):
    """Pelle dalla tavola: colore vero, luce larga tolta quasi tutta, solchi e vene nel rilievo."""
    C, _ = foto.mescola_viste(r, 6); T = r.p.Amap['arto'][..., 0]; d = pelle(r); q = foto.stendi(r, C, .030, .80, .60); q = foto.tono_pelle(q); f = liscio(-.30, -.12, T); d['c'] = mix(d['c'], q, f * .92)
    b1, b2 = foto.dettaglio(r, C, .0012, .008), foto.dettaglio(r, C, .004, .028); d['h'] = d['h'] + f * (np.clip(b1, -.3, .3) * .0030 + np.clip(b2, -.4, .3) * .0060); d['r'] = d['r'] + .02 - .10 * f * np.clip(b2 * 2, 0, .5); return d
def d_scollo(r):
    C, w = foto.mescola_viste(r, 4); d = pelle(r); q = foto.tono_pelle(foto.stendi(r, C, .035, .80, .60)); L = lum(C); pel = np.clip((C[..., 0] - C[..., 2] - .10) * 10, 0, 1) * np.clip((L - .22) * 8, 0, 1); f = sfoca(pel, .002 * r.ppm) * liscio(.115, .085, np.abs(r.P[..., 0])) * liscio(1.60, 1.55, r.P[..., 2]) * (r.P[..., 1] < .0); d['c'] = mix(d['c'], q, f * .9); b1, b2 = foto.dettaglio(r, C, .0012, .008), foto.dettaglio(r, C, .004, .03); d['h'] = d['h'] + f * (np.clip(b1, -.2, .2) * .002 + np.clip(b2, -.35, .3) * .008); return d
def d_mano(r):
    d = pelle(r); c = r.ctx; g = np.zeros((r.h, r.w)); from vestiti import guanto
    st = 3; Q = r.P[::st, ::st].reshape(-1, 3); g = guanto(c, Q).reshape(r.P[::st, ::st].shape[:2]); g = np.clip(sfoca(ridim(g, r.h, r.w, Image.BILINEAR), 1) * 3 - 1, 0, 1); k = cuoio(r, '#241D1A', .35, .62); bo = np.clip(1 - np.abs(g - .5) * 2, 0, 1)
    for x in 'chrm': d[x] = mix(d[x], k[x], g) if x == 'c' else d[x] * (1 - g) + k[x] * g
    d['c'] = d['c'] * (1 - .4 * bo[..., None]); d['h'] = d['h'] + g * .0012; return d
def d_volto(r):
    c = r.ctx; d = pelle(r); x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; (el, rr), _ = c.occhio_l, 0; ex, ez = el[0], el[2]; t = [p for p in r.pezzi if p.nome == 'testa'][0].v
    fr = t[np.abs(t[:, 0]) < .012]; naso = fr[(fr[:, 2] < ez) & (fr[:, 2] > ez - .07)]; zn = naso[naso[:, 1].argmin(), 2]; zm = c.z_bocca; zc = c.z_mento
    im = bozza('volto'); Y = np.interp(z, [zc - .05, zc, zm, zn, ez, ez + .05], [193 + 40, 193, 164, 143, 110, 110 - 42]); X = 108.5 + x * (25.5 / ex)
    # si toglie la luce dipinta: la metà a destra di chi guarda è più uniforme, la si usa per tutti e due i lati con un po' dell'altra
    def camp(X, Y): xi, yi = np.clip(X, 0, 212.9), np.clip(Y, 0, 215.9); a, b = xi.astype(int), yi.astype(int); fx, fy = (xi - a)[..., None], (yi - b)[..., None]; return im[b, a] * (1 - fx) * (1 - fy) + im[b, np.minimum(a + 1, 213)] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, np.minimum(a + 1, 213)] * fx * fy
    C = .5 * camp(X, Y) + .5 * camp(217 - X, Y); L = lum(C); B = sfoca(L, .022 * r.ppm); det = np.clip(L / (B + .02), .5, 1.5)
    hw = np.interp(Y, [60, 109, 143, 164, 180, 193], [50, 51, 47, 41, 30, 18]); fac = liscio(.86, .52, np.abs(X - 108.5) / hw) * liscio(-.015, -.045, y - c.y_orecchio) * liscio(zc - .012, zc + .004, z) * liscio(ez + .026, ez + .014, z); scuro = np.clip((.62 - det) * 6, 0, 1) * (z > ez + .012); fac = fac * (1 - scuro); fac = sfoca(fac, .002 * r.ppm)
    tinta = C / (lum(C)[..., None] + .02); tb = hx(PELLE) / lum(hx(PELLE)); col = np.clip(d['c'] * (det[..., None] ** .85) * mix(np.ones(3), tinta / tb, .55), 0, 1); d['c'] = mix(d['c'], col, fac); d['h'] = d['h'] + fac * (sfoca(det, 1.5) - 1) * .0012
    # labbra, palpebre, barba appena rasata
    lab = np.exp(-(x / .024) ** 4 - ((z - zm) / .0085) ** 2) * (y < c.y_orecchio - .06); d['c'] = d['c'] * mix(np.ones(3), np.array([.93, .74, .70]), lab * .55); d['r'] = d['r'] - lab * .10
    bar = liscio(zn + .002, zm - .004, z) * liscio(zc - .05, zc - .005, z) * liscio(-.01, -.04, y - c.y_orecchio) * (1 - lab); d['c'] = d['c'] * mix(np.ones(3), np.array([.86, .88, .91]), bar * .35)
    # sopracciglia: fili uno per uno, basse e dritte, che salgono verso l'esterno
    rs = np.random.RandomState(3); so = np.zeros((r.h, r.w)); ax = np.abs(x); q = (ax - ex * .32) / (ex * 1.36); cen = c.z_ciglio + .0035 * np.sin(np.clip(q, 0, 1) * 2.4) + .0055 * np.clip(q, 0, 1); sp = interp(q, [-.05, .06, .45, .75, 1.02], [0, .0056, .0060, .0042, 0]); dz = (z - cen) / np.maximum(sp, 1e-5)
    so = np.where((q > -.05) & (q < 1.02), np.clip(1.25 - np.abs(dz), 0, 1), 0) * (y < c.y_orecchio - .03); pel = .55 + .45 * np.sin((ax * 1.0 + (z - cen) * (.9 + q)) * 2 * np.pi / .0016 + r.n(.004, 2) * 5); so = np.clip(so * (.75 + .5 * pel), 0, 1); d['c'] = mix(d['c'], r.pieno('#17100C'), so * .94); d['h'] = d['h'] + so * .0007; d['r'] = d['r'] + .2 * so
    # rima scura delle palpebre e cicatrice sottile
    for s, (o, ra) in ((1, c.occhio_l), (-1, c.occhio_r)):
        dd = np.hypot((x - o[0]) / 1.0, (z - o[2]) * 1.35) ; ri = np.clip(1 - np.abs(dd - .0150) / .004, 0, 1) * (z > o[2] - .002) * (y < c.y_orecchio - .02); d['c'] = d['c'] * (1 - .55 * ri[..., None] * liscio(.0, .006, z - o[2])[..., None])
    ci = np.clip(1 - np.abs(x + ex * 1.42 + (z - ez) * .10) / .0009, 0, 1) * liscio(ez - .016, ez - .010, z) * liscio(ez + .004, ez - .002, z) * (y < c.y_orecchio - .02); d['c'] = mix(d['c'], r.pieno('#8A4A38'), ci * .7); d['h'] = d['h'] - ci * .0006
    # cuoio capelluto scuro sotto i capelli
    cu = c.capelli_campo(x, y, z); d['c'] = mix(d['c'], r.pieno('#15100D'), cu); d['r'] = d['r'] + .25 * cu; return d
def d_occhio(r):
    q = np.hypot(r.U - .012, r.V - .012) / .012 * 1.25; a = np.arctan2(r.V - .012, r.U - .012); c = r.pieno('#D9CCC0') * (1 - .25 * np.clip(q - .55, 0, 1))[..., None]; i = liscio(.50, .46, q); fib = .7 + .5 * rumore(r.h, r.w, 3, 2) + .25 * np.sin(a * 40); iri = mix(r.pieno('#1C0F08'), r.pieno('#4A2C17'), np.clip((q - .16) / .28, 0, 1) * fib * .8); c = mix(c, iri, i); c = mix(c, r.pieno('#050302'), liscio(.20, .16, q)); c = c * (1 - .6 * np.exp(-((q - .47) / .05) ** 2))[..., None]
    return dict(c=c, h=np.zeros(q.shape), r=np.full(q.shape, .08), m=np.zeros(q.shape))
def d_ciglia(r): z = np.zeros((r.h, r.w)); return dict(c=r.pieno('#0E0A08'), h=z, r=z + .7, m=z, a=(np.sin(r.U * 2 * np.pi / .0017) > -.75).astype(float))

# ---------------------------------------------------------------- busto
BLU, ROSSO, CUOIO, NERO, ORO = '#242B40', '#5C1B17', '#46281B', '#1E1A19', '#A38A62'
PIANI = {}
def piano_gilet(ax, z, fronte):
    """Ricami disegnati sul piano (distanza dal centro, altezza) e letti da lì: davanti nuvole sul fianco, dietro volute ai lati dell'emblema."""
    if not PIANI:
        p = 2000; a = Foglio(int(.5 * p), int(.3 * p), p, 2)
        for i, (x, zz, l, g) in enumerate(((.118, 1.275, .11, -1.35), (.150, 1.40, .09, -1.5), (.095, 1.30, .05, -1.0), (.170, 1.47, .06, -1.6), (.13, 1.245, .06, -.4))): ramo(a, x, 1.6 - zz, l, g, i + 60, .0030, .013)
        a.linea([(.135, 1.6 - 1.20), (.132, 1.6 - 1.30), (.146, 1.6 - 1.38), (.158, 1.6 - 1.44)], .0030); b = Foglio(int(.5 * p), int(.3 * p), p, 2)
        for i, (x, zz, l, g) in enumerate(((.150, 1.27, .10, -1.7), (.125, 1.50, .06, 2.6), (.05, 1.245, .06, .1), (.165, 1.42, .08, -1.5))): ramo(b, x, 1.6 - zz, l, g, i + 80, .0026, .012)
        PIANI['a'], PIANI['b'] = a.mappa(), b.mappa()
    i = np.clip((1.6 - z) * 2000, 0, 999).astype(int); j = np.clip(ax * 2000, 0, 599).astype(int); return np.where(fronte, PIANI['a'][i, j], PIANI['b'][i, j] * .8) * (z < 1.56)
def d_gilet(r):
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = tela(r, BLU, col2='#171A2A', usura=.7); f = r.foglio(); fronte = y < .0
    # davanti: stoffa, pannello rosso e ricamo ripresi dal ritaglio del petto (6 pixel per centimetro), senza la luce dipinta
    im = bozza('petto-e-bordi'); X, Y = np.clip(181 - ax * 640, 0, 224.9), np.clip(173 - (z - 1.29) * 650, 0, 215.9); a, b = X.astype(int), Y.astype(int); fx, fy = (X - a)[..., None], (Y - b)[..., None]; C = im[b, a] * (1 - fx) * (1 - fy) + im[b, a + 1] * fx * (1 - fy) + im[b + 1, a] * (1 - fx) * fy + im[b + 1, a + 1] * fx * fy
    L = lum(C); ruo = C[..., 0] - C[..., 2]; oro = np.clip((ruo - .16) * 7, 0, 1) * np.clip((L - .40) * 7, 0, 1); ros = np.clip((ruo - .17) * 8, 0, 1) * (1 - oro)
    banda = interp(z, [1.28, 1.375, 1.465, 1.535], [.066, .106, .138, .156]); zona = liscio(0, .012, ax - banda) * liscio(1.24, 1.27, z) * liscio(1.545, 1.50, z) * fronte
    pan = np.where(fronte, liscio(.0, .004, ax - interp(z, [1.2, 1.30, 1.38, 1.44, 1.47], [.14, .135, .150, .162, .2])), liscio(0, .004, ax - interp(z, [1.2, 1.35, 1.5], [.165, .175, .2]))); rt = tela(r, ROSSO, col2='#3A100E', usura=.5)
    for k in 'chrm': d[k] = mix(d[k], rt[k], pan) if k == 'c' else d[k] * (1 - pan) + rt[k] * pan
    o = np.clip(sfoca(oro, .8) * 1.5 - .15, 0, 1) * zona * (1 - pan) * .6; o = np.maximum(o, piano_gilet(ax, z, fronte)) * np.clip(r.n(.012, 3) * 3.4 - .4, 0, 1); d = oro_su(d, r, o, .0011, metallo=.75, ruv=.42)
    cuc = np.clip(1 - np.abs(ax - interp(z, [1.2, 1.35, 1.5], [.10, .115, .13])) / .0014, 0, 1) * (~fronte); d['h'] = d['h'] - cuc * .0012; d['c'] = d['c'] * (1 - .4 * cuc[..., None])
    # dietro: riccioli d'oro sottili attorno all'emblema
    pas = (~fronte) * np.clip(1 - np.abs(ax - .085 - .02 * np.sin(z * 34)) / .0012, 0, 1) * liscio(1.26, 1.30, z); d = oro_su(d, r, pas * .8, .0008, metallo=.7, ruv=.45); return d
def d_bavero(r):
    d = cuoio(r, '#2A2322', .5, .60); S = (r.W - .008) / 2; t = np.minimum(np.minimum(r.U, np.abs(S - r.U)), np.minimum(np.abs(r.U - S - .008), r.W - r.U)); z = r.P[..., 2]; bl = tela(r, BLU, usura=.5, col2='#171A2A'); g = liscio(1.555, 1.60, z) * (r.U < S)
    for k in 'chrm': d[k] = mix(d[k], bl[k], g) if k == 'c' else d[k] * (1 - g) + bl[k] * g
    ro = tela(r, ROSSO, usura=.3); f = liscio(.0062, .0048, t)
    for k in 'chrm': d[k] = mix(d[k], ro[k], f) if k == 'c' else d[k] * (1 - f) + ro[k] * f
    d['h'] = d['h'] + f * .0012; d = cucitura(d, r, t, .0100, .0065, '#7A5A3A'); return spigolo(d, r, t, .0015, k=.5)
def fascia(r, col, passo=.055, br=.0050, cuc=True, orlo_col=None):
    """Cinghia: V o U è il lato corto. Bordo consumato, doppia impuntura, borchie."""
    corto_u = r.W < r.H; s = r.U if corto_u else r.V; l = r.V if corto_u else r.U; S, L = (r.W, r.H) if corto_u else (r.H, r.W); d = cuoio(r, col, .7, .50); t = np.minimum(s, S - s) - .004; d['h'] = d['h'] + liscio(0, .003, t) * .0010
    if cuc: d = cucitura(d, r, t, .0040)
    d = spigolo(d, r, np.maximum(t, 0), .0028, k=.9)
    if passo: f = borchie(r, [((S / 2, x) if corto_u else (x, S / 2)) for x in fila(0, L, passo)], br); d = oro_su(d, r, np.clip(f * 1.6, 0, 1), .0022)
    return d
def d_cuoio_borchie(r): return fascia(r, CUOIO)
def d_cinghia(r): return fascia(r, '#6A3222', .030, .0036)
def d_cintura(r):
    d = fascia(r, '#3F281E', None); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); f = r.foglio(); q = (lambda a, b: (b, a)) if r.W < r.H else (lambda a, b: (a, b))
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
    d = fascia(r, '#3A2620', None); s, S = (r.U, r.W) if r.W < r.H else (r.V, r.H); ro = cuoio(r, '#74251E', .4, .6); f = liscio(S * .56, S * .53, s)
    for k in 'chrm': d[k] = mix(d[k], ro[k], f) if k == 'c' else d[k] * (1 - f) + ro[k] * f
    g = np.clip(1 - np.abs(s - S * .545) / .0016, 0, 1); return oro_su(d, r, g, .0010)
def d_gallone(r):
    d = tela(r, '#5C4422', usura=.2); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); k = np.abs(((l / .018) % 1) - .5) * 2; z = np.clip(1 - np.abs((s / S - .5) * 2.4 - (k * 2 - 1) * .8) / .28, 0, 1); z = np.maximum(z, np.clip(1 - np.abs(np.abs(s - S / 2) - S * .32) / .0012, 0, 1)); return oro_su(d, r, z, .0008, metallo=.8, ruv=.42)
def rit(r, a): return ridim(a, r.h, r.w)
def d_fibbia(r): e = fibbia(); return oro_da(r, rit(r, e['l']), rit(r, e['r']), alto=.0045)
def d_placca(r):
    e = placca(); d = oro_da(r, rit(r, e['l']), rit(r, e['r']), '#A88A5C', .0040, '#17110C'); b = r.bordo(); return oro_su(d, r, np.clip(1 - np.abs(b - .003) / .0026, 0, 1), .0012)
def d_emblema(r):
    e = emblema(); d = oro_da(r, rit(r, e['l']), rit(r, e['r']), '#AC8D5C', .0042); f = rit(r, e['rosso']); d['c'] = mix(d['c'], r.pieno('#8C1512') * (.6 + .8 * rit(r, e['l']))[..., None], f); d['m'] = d['m'] * (1 - f); d['r'] = d['r'] * (1 - f) + .16 * f; return d
def d_borchia(r):
    q = np.hypot(r.U - .03, r.V - .03) / .03; a = np.arctan2(r.V - .03, r.U - .03); d = ferro(r, '#7A6448'); f = np.maximum.reduce([np.clip(1 - np.abs(q - .92) / .10, 0, 1), np.clip(1 - np.abs(q - .52) / .06, 0, 1), np.clip(1 - q / .22, 0, 1), np.clip(np.cos(a * 8) * 2 - .8, 0, 1) * (np.abs(q - .72) < .13)]); return oro_su(d, r, f, .0024)
def d_punta(r):
    d = cuoio(r, '#5E261C', .5); b = r.bordo(); d = oro_su(d, r, np.clip(1 - np.abs(b - .005) / .0045, 0, 1), .0018); f = borchie(r, [(x, .012 + abs(x - r.W / 2) * -.1 + .012) for x in fila(.02, r.W - .02, .032)], .004); return oro_su(d, r, np.clip(f * 1.5, 0, 1), .002)
def d_corda(r):
    d = tela(r, '#6E241B', .0016, usura=.3, col2='#A86A3A'); t = np.sin((r.U * 1.2 + r.V) * 2 * np.pi / .0065); d['h'] = d['h'] + t * .0007; d['c'] = d['c'] * (.86 + .22 * t[..., None]); return d
def d_treccia_piatta(r):
    d = tela(r, '#75211C', .0014, usura=.3); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.sin((l + np.abs(s - S / 2) * 1.5) * 2 * np.pi / .017); d['h'] = d['h'] + t * .0020; d['c'] = d['c'] * (.80 + .26 * t[..., None]); return d
def d_nappa(r):
    d = tela(r, '#7A231C', .002, usura=.2); t = rumore(r.h, r.w, 2.2, 1); st = ridim(np.random.RandomState(5).rand(3, max(4, r.w // 3)), r.h, r.w); d['c'] = d['c'] * (.65 + .7 * st[..., None]); d['h'] = d['h'] + st * .002; al = (r.V < r.H * (.70 + .32 * st)).astype(float); d['a'] = np.where((r.V > r.H * .55) & (st < .30), 0, al); return d
def d_oro(r): return oro_da(r, np.clip(.45 + .5 * r.n(.01, 3), 0, 1), r.n(.006, 2), alto=.0006)

# ---------------------------------------------------------------- stoffe che pendono
def strappo(r, prof=.05, seme=1, lati=.004):
    """Trasparenza dell'orlo: denti lunghi e corti, fili, qualche buco vicino al fondo."""
    rs = np.random.RandomState(seme); g = r.g_v; n = ridim(rs.rand(1, max(3, int(r.W / .022))) * np.ones((2, 1)), r.h, r.w, Image.BILINEAR) * .65 + ridim(rs.rand(1, max(4, int(r.W / .006))) * np.ones((2, 1)), r.h, r.w, Image.BILINEAR) * .35; a = (g > n * prof + .001).astype(float)
    b = r.n(.02, 3, seme + 40); a *= ~((g < prof * 1.5) & (b < .27)); L = np.minimum(r.U, r.W - r.U); a *= (L > lati * r.n(.012, 3, seme + 50) * (1 - np.clip(g * 3, 0, .9))).astype(float); return a
def d_tabarro(r):
    d = tela(r, BLU, usura=.6, col2='#151826'); x, v, W, H = r.U, r.V, r.W, r.H; ro = tela(r, ROSSO, usura=.5, col2='#40120F'); so = x < W * .30 + .012 * np.sin(v * 22) ; so = sfoca(so.astype(float), 1)
    for k in 'chrm': d[k] = mix(d[k], ro[k], so) if k == 'c' else d[k] * (1 - so) + ro[k] * so
    f = r.foglio(); rosone(f, W * .62, H * .62, W * .24, .0042)
    for i, (px, py, l, a) in enumerate(((.62, .42, .13, -1.5), (.42, .80, .13, -.3), (.90, .76, .12, 1.9), (.66, .86, .12, .3), (.12, .55, .17, 1.6), (.14, .22, .16, 1.6), (.12, .80, .12, 1.4), (.45, .92, .12, .1), (.9, .46, .10, 1.6), (.48, .46, .08, -1.2), (.80, .42, .09, -1.9), (.75, .93, .08, -.2))): ramo(f, W * px, H * py, l, a, i + 3, .0036, .017)
    m = f.mappa(); fo = r.g_v; m = np.maximum(m, np.clip(1 - np.abs(x - W * .30 - .012 * np.sin(v * 22)) / .0018, 0, 1)); m = np.maximum(m, np.clip(1 - np.abs(np.minimum(x, W - x) - .009) / .0016, 0, 1) * (v > .03)); m = np.maximum(m, np.clip(1 - np.abs(fo - .040) / .0018, 0, 1)); gr = (np.abs(((x / .020) % 1) - .5) < .28) & (np.abs(fo - .026) < .0060); m = np.maximum(m, gr * .9)
    m = m * np.clip(r.n(.012, 3) * 3.5 - .30, 0, 1); d = oro_su(d, r, m, .0010, metallo=.72, ruv=.42); d['a'] = strappo(r, .085, 2, .006); return d
def d_dietro_rosso(r):
    d = tela(r, '#631C17', usura=.45, col2='#4A1411'); x, W = r.U, r.W; f = r.foglio(); b = np.minimum(x, W - x); fo = r.g_v; m = np.clip(1 - np.abs(b - .008) / .0016, 0, 1) * (r.V > .02); m = np.maximum(m, np.clip(1 - np.abs(b - .017) / .0009, 0, 1) * (r.V > .02)); m = np.maximum(m, np.clip(1 - np.abs(fo - .012) / .002, 0, 1)); m = np.maximum(m, np.clip(1 - np.abs(fo - .050) / .002, 0, 1))
    m = np.maximum(m, ((np.abs(((x / .024) % 1) - .5) < .30) & (np.abs(((fo / .010) % 1) - .5) < .25) & (fo > .018) & (fo < .044)) * .9); rosone(f, W * .52, r.H * .74, W * .22, .0034); ramo(f, W * .5, r.H * .62, .09, -1.5, 8, .0028, .013); m = np.maximum(m, f.mappa()); m = m * np.clip(r.n(.012, 3) * 3.2 - .4, 0, 1); d = oro_su(d, r, m, .0010, metallo=.72, ruv=.42); d['a'] = strappo(r, .045, 6, .005); return d
def d_dietro_blu(r):
    d = tela(r, '#262E44', usura=.6, col2='#161A2C'); x, W = r.U, r.W; f = r.foglio(); b = np.minimum(x, W - x); fo = r.g_v; m = np.clip(1 - np.abs(b - .008) / .0016, 0, 1) * (r.V > .02); m = np.maximum(m, np.clip(1 - np.abs(fo - .010) / .002, 0, 1)); m = np.maximum(m, np.clip(1 - np.abs(fo - .052) / .002, 0, 1))
    m = np.maximum(m, ((np.abs((((x + fo * .8) / .024) % 1) - .5) < .22) & (fo > .018) & (fo < .044)) * .9)
    for i, (px, py, l, a) in enumerate(((.75, .72, .12, -1.6), (.45, .62, .10, -1.2), (.9, .55, .10, -1.7), (.2, .5, .10, -1.3))): ramo(f, W * px, r.H * py, l, a, i + 20, .0030, .016)
    m = np.maximum(m, f.mappa()); m = m * np.clip(r.n(.012, 3) * 3.2 - .4, 0, 1); d = oro_su(d, r, m, .0010, metallo=.72, ruv=.42); d['a'] = strappo(r, .050, 9, .005); return d
def d_striscia(r): d = tela(r, ROSSO, usura=.6, col2='#3A100E'); f = r.foglio(); ramo(f, r.W * .5, r.H * .55, .15, 1.57, 5, .0030, .012); m = f.mappa() * np.clip(r.n(.012, 3) * 3 - .6, 0, 1); d = oro_su(d, r, m, .0009, metallo=.7, ruv=.45); d['a'] = strappo(r, .07, 12, .005); return d
def d_straccio(r): d = tela(r, '#5E1A16', usura=.8, col2='#35100D'); b = r.g_v; d = oro_su(d, r, np.clip(1 - np.abs(b - .07) / .0022, 0, 1) * np.clip(r.n(.02, 3) * 3 - 1, 0, 1), .0008, metallo=.7, ruv=.45); d['c'] = d['c'] * (.7 + .3 * liscio(0, .12, b))[..., None]; d['a'] = strappo(r, .26, 15, .012); return d
def lamelle(d, r, passo, prof=.0022):
    """File di piastrine sovrapposte: ognuna ha la sua ombra e un bordo appena più chiaro."""
    fila_ = np.floor(r.V / passo); q = (r.V / passo) % 1; u = ((r.U / (passo * 1.15) + .5 * (fila_ % 2)) % 1); e = np.minimum(np.minimum(u, 1 - u) * passo * 1.15, (1 - q) * passo); g = liscio(0, .0018, e); rs = np.random.RandomState(4); tab = rs.rand(64, 64); id_ = tab[fila_.astype(int) % 64, np.floor(r.U / (passo * 1.15) + .5 * (fila_ % 2)).astype(int) % 64]
    d['h'] = d['h'] + g * prof * (.4 + .6 * q); d['c'] = d['c'] * (.55 + .45 * g)[..., None] * (.85 + .3 * id_)[..., None]; d['c'] = d['c'] * (1 + .22 * np.exp(-((e - .0026) / .0012) ** 2))[..., None]; return d
def d_falda_cuoio(r):
    d = lamelle(cuoio(r, '#43241A', .9, .62), r, .078, .0016); b = r.g_b; o = liscio(.0215, .0195, b); k = cuoio(r, '#4A2418', .6)
    for q in 'chrm': d[q] = mix(d[q], k[q], o) if q == 'c' else d[q] * (1 - o) + k[q] * o
    d['h'] = d['h'] + o * .0015; m = np.maximum(np.clip(1 - np.abs(b - .0215) / .0016, 0, 1), np.clip(1 - np.abs(b - .0025) / .0032, 0, 1)); l = r.g_l; bo = np.sqrt(np.clip(1 - (((l / .026) % 1 - .5) * .026 / .0045) ** 2 - ((b - .012) / .0045) ** 2, 0, 1)); return oro_su(d, r, np.maximum(m, np.clip(bo * 1.5, 0, 1)), .0022)
def d_falda_blu(r):
    d = lamelle(cuoio(r, '#29334A', .7, .62), r, .064, .0014); b = r.g_b; o = liscio(.0225, .0205, b); k = ferro(r, '#8E8272')
    for q in 'chrm': d[q] = mix(d[q], k[q], o) if q == 'c' else d[q] * (1 - o) + k[q] * o
    d['h'] = d['h'] + o * .0016; l = r.g_l; bo = np.sqrt(np.clip(1 - (((l / .034) % 1 - .5) * .034 / .0045) ** 2 - ((b - .012) / .0045) ** 2, 0, 1)); m = np.maximum(np.clip(1 - np.abs(b - .0215) / .0016, 0, 1), np.clip(bo * 1.5, 0, 1)); return oro_su(d, r, m, .0022)
def d_falda_rossa(r):
    d = cuoio(r, '#6E271D', .7, .62); b = r.g_b; l = r.g_l; m = np.maximum(np.clip(1 - np.abs(b - .003) / .0032, 0, 1), np.clip(1 - np.abs(b - .020) / .0014, 0, 1)); bo = np.sqrt(np.clip(1 - (((l / .030) % 1 - .5) * .030 / .0040) ** 2 - ((b - .012) / .0040) ** 2, 0, 1)); return oro_su(d, r, np.maximum(m, np.clip(bo * 1.5, 0, 1)), .0016)
def d_pantaloni(r):
    d = tela(r, '#201D1C', .0022, usura=.5, col2='#1B1817'); u = r.U / r.W; z = r.P[..., 2]; pol = liscio(.75, .47, z) * r.n(.06, 4); d['c'] = mix(d['c'], r.pieno('#57483A'), pol * .30)
    for q, w, c in ((.25, .0022, '#8A2A20'), (.272, .0014, '#8A2A20'), (0.5, .0, None), (.78, 0, None)):
        e = np.abs(r.U - q * r.W - .010 * np.sin(z * 9)); 
        if c: f = np.clip(1 - e / w, 0, 1) * np.clip(r.n(.02, 3) * 4 - .8, 0, 1); d['c'] = mix(d['c'], r.pieno(c), f * .85); d['h'] = d['h'] + f * .0006
        else: f = np.clip(1 - e / .0022, 0, 1); d['h'] = d['h'] - f * .0016; d['c'] = d['c'] * (1 - .35 * f)[..., None]
    # pieghe piccole che la geometria non porta: stanno nel rilievo
    A = u * 2 * np.pi; tot = 0
    for m, k, s in ((9, 14, 1), (15, 22, 2), (23, 30, 3)): w = A * m + 2.2 * np.sin(z * k + s) + r.n(.10, 2, 30 + s) * 7; tot = tot + (1 - np.abs(np.sin(w / 2)) ** .7) / m * 9
    d['h'] = d['h'] + sfoca(tot, .003 * r.ppm) * .0030 * interp(z, [.45, .55, .7, 1.1], [1.4, 1.2, .7, .35]); return d

# ---------------------------------------------------------------- ferro delle gambe e delle braccia
def d_cuoio_nero(r): return cuoio(r, NERO, .4, .5)
def d_schiniere(r):
    d = cuoio(r, '#2A2320', .7, .44); f = r.foglio(); 
    for q in (.5, .22, .78): e = np.abs(r.U / r.W - q) * r.W; k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0016; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .0055)
    for y in (.36, .62): e = np.abs(r.V / r.H - y - .03 * np.sin(r.U / r.W * 12)) * r.H; k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] + np.clip(1 - e / .006, 0, 1) * .0010 - k * .0006; d['c'] = mix(d['c'], r.pieno('#6B4A30'), k * .6)
    return d
def d_tibia(r):
    d = ferro(r, '#5E554D'); b = r.g_b; f = r.foglio(); W, H = r.W, r.H; f.affusola([(W * .5, H * .05), (W * .5, H * .7)], .0055, .003)
    for s in (-1, 1):
        f.affusola([(W * (.5 + s * .13), H * .10), (W * (.5 + s * .10), H * .70)], .0028, .0015); voluta(f, W * (.5 + s * .14), H * .84, .016, 1.57 + s, s, sp=.003); voluta(f, W * (.5 + s * .10), H * .13, .012, -1.57 + s, -s, sp=.0028)
    m = np.maximum(f.mappa(), np.clip(1 - np.abs(b - .0035) / .0038, 0, 1)); d = oro_su(d, r, m, .0022, '#9C7F52'); return spigolo(d, r, b, .0014, '#D8C7AE', .5)
def d_ala(r):
    d = ferro(r, '#574E46'); b = r.g_b; f = r.foglio(); W, H = r.W, r.H
    for s in (-1, 1):
        voluta(f, W * (.5 + s * .22), H * .50, .020, 1.2 * s, s, sp=.0035); voluta(f, W * (.5 + s * .36), H * .55, .015, -1.2 * s, -s, sp=.003); f.tondo(W * (.5 + s * .40), H * .60, .007); f.affusola([(W * (.5 + s * .08), H * .8), (W * (.5 + s * .18), H * .62), (W * (.5 + s * .30), H * .72)], .003, .002)
    m = np.maximum(f.mappa(), np.clip(1 - np.abs(b - .0040) / .0042, 0, 1)); return spigolo(oro_su(d, r, m, .0026, '#A98A58'), r, b, .0014, '#D8C7AE', .5)
def d_scudo(r):
    d = ferro(r, '#7C7268'); b = r.g_b; f = r.foglio(); W, H = r.W, r.H; f.linea([(W * .5, H * .22), (W * .72, H * .50), (W * .5, H * .80), (W * .28, H * .50)], .003, True); f.affusola([(W * .5, H * .3), (W * .5, H * .98)], .004, .002); m = np.maximum(f.mappa(), np.clip(1 - np.abs(b - .0050) / .0055, 0, 1)); return spigolo(oro_su(d, r, m, .0026, '#B0905C'), r, b, .0016, '#E2D2B8', .6)
def d_bracciale(r):
    d = cuoio(r, '#292220', .7, .46); 
    for y in (.33, .46, .60, .73): e = np.abs(r.V / r.H - y) * r.H; k = np.clip(1 - e / .0016, 0, 1); d['h'] = d['h'] - k * .0014 + np.clip(1 - e / .006, 0, 1) * .0006; d['c'] = d['c'] * (1 - .45 * k)[..., None]
    b = np.minimum(r.V, r.H - r.V); m = np.clip(1 - np.abs(b - .003) / .003, 0, 1); return oro_su(d, r, m * .8, .0012, '#8A6B44')
def d_dorso(r):
    d = cuoio(r, '#2A2321', .6, .5); b = r.g_b; m = np.clip(1 - np.abs(b - .0030) / .0034, 0, 1); f = r.foglio(); voluta(f, r.W * .5, r.H * .45, .013, .5, 1, sp=.003); return oro_su(d, r, np.maximum(m, f.mappa()), .0018, '#A08250')
def d_tomaia(r):
    d = cuoio(r, '#262020', .8, .42); y = r.P[..., 1]; 
    for q in (.02, -.075): e = np.abs(y - q); k = np.clip(1 - e / .0018, 0, 1); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .005)
    pol = liscio(.075, .02, r.P[..., 2]) * r.n(.03, 4); d['c'] = mix(d['c'], r.pieno('#6B5640'), pol * .5); d['r'] = d['r'] + pol * .3; return d
def d_lamina(r): d = cuoio(r, '#2C2421', .8, .42); b = r.g_b; return oro_su(d, r, np.clip(1 - np.abs(b - .0028) / .0030, 0, 1), .0014, '#8E7048')
def d_puntale(r): d = ferro(r, '#8A8075', .9); b = r.g_b; return spigolo(oro_su(d, r, np.clip(1 - np.abs(b - .003) / .003, 0, 1), .0014, '#8E7048'), r, b, .0015, '#E0D2BC', .6)
def d_suola(r): d = cuoio(r, '#3A332E', .9, .62); d['c'] = mix(d['c'], r.pieno('#7C6C58'), r.n(.02, 4) * .45); return d
def d_capelli(r):
    """Ciocche: ogni colonna della tela è un tipo. Fili sottili, radice scura, punta che si apre."""
    n = 6; cw = r.w / n; rs = np.random.RandomState(9); K = np.zeros((r.h, r.w)); A = np.zeros((r.h, r.w)); v = r.V / r.H
    for k in range(n):
        x0, x1 = int(k * cw), int((k + 1) * cw); w = x1 - x0; u = (np.arange(w) + .5) / w * 2 - 1; vv = v[:, x0:x1]; fili = np.zeros((r.h, w)); al = np.zeros((r.h, w))
        for _ in range(26 if k < 3 else 15):
            a = rs.uniform(-.92, .92); fine = 1 - abs(a) * rs.uniform(.12, .42) - rs.uniform(0, .10); on = rs.uniform(-.12, .12); c = a * (1 - .55 * np.clip(vv, 0, 1) ** 2.2) + on * np.sin(vv * 4 + rs.rand() * 6); sp = rs.uniform(.045, .13) * np.clip((fine - vv) * 6, 0, 1) ** .6; g = np.clip(1.3 - np.abs(u[None] - c) / np.maximum(sp, 1e-4), 0, 1) * (vv < fine); t = rs.uniform(.45, 1); fili = np.where(g > .35, np.maximum(fili * .55, g * t), fili); al = np.maximum(al, g)
        K[:, x0:x1] = fili; A[:, x0:x1] = al
    c = mix(r.pieno('#070505'), r.pieno('#1E1511'), np.clip(K * 1.15 - .1, 0, 1)) * (.62 + .5 * np.clip(v * 2.2, 0, 1))[..., None]; return dict(c=c, h=K * .0012, r=.95 - .14 * K, m=np.zeros(K.shape), a=(A > .38).astype(float))
def d_dipinto(r):
    """Pezzo che prende la pittura dalla tavola. o: base (tela, cuoio, ferro), tono medio, larghezza e quota della luce tolta, rilievi, metallo."""
    o = dict(base='cuoio', tono=None, largo=.05, quota=.7, alto=.0030, forma=.0050, oro=1, satura=1.0, guadagno=1.0, forza=5); o.update(r.p.extra['dipinto']); C, _ = foto.mescola_viste(r, o['forza']); q = foto.stendi(r, C, o['largo'], o['quota'], o['tono']); L = lum(q)[..., None]; q = np.clip(L + (q - L) * o['satura'], 0, 1) * o['guadagno']
    g = np.clip(sfoca(foto.oro(C), .0012 * r.ppm) * 1.3 - .1, 0, 1) * o['oro']; b1, b2 = np.clip(foto.dettaglio(r, C, .0008, .006), -.6, .5), np.clip(foto.dettaglio(r, C, .003, .022), -.7, .6); f, gr = r.n(.0030, 2), r.n(.03, 3)
    if o['base'] == 'tela': t = tela(r, '#808080', usura=0); ruv, met, q, h0 = .90 - .10 * gr, 0 * f, q * (.90 + .20 * lum(t['c'])[..., None] / .45), t['h']
    elif o['base'] == 'ferro': sg = graffi(r.h, r.w, int(r.W * r.H * 14000), .02 * r.ppm, s=int(r.w) + 3); ruv, met, h0 = .40 + .18 * f - .08 * sg, .62 + 0 * f, (f - .5) * .0002 - sg * .0002; q = q * (1 + .25 * sg)[..., None]
    else: ruv, met, h0 = .50 + .18 * f + .10 * gr, 0 * f, (f - .5) * .0004
    q = q * (.93 + .14 * f[..., None]); gl = lum(q)[..., None]; q = mix(q, np.minimum((gl + (q - gl) * .62) * 1.22 + .02, .85), g); return dict(c=q, h=h0 + b1 * o['alto'] + b2 * o['forma'] + g * .0009, r=ruv * (1 - g) + (.36 + .16 * f) * g - .06 * np.clip(b2 * 2, 0, 1), m=met * (1 - g) + .80 * g)
def dipingi(r): return d_dipinto(r) if 'dipinto' in r.p.extra else globals()['d_' + r.p.mat](r)
