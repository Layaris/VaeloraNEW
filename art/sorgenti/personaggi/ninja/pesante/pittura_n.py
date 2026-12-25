"""Pittura dell'armatura del Ninja: lacca notte verdastra, argento brunito sugli orli, cordino verde mare, un filo di rosso. I colori sono quelli della scheda A.
Il gioco riconosce tre zone dal metallo dipinto (personaggi/vesti.ts): argento sopra .60, lacca fra .08 e .55, panni a zero."""
import math
import numpy as np
import comune_n
import trama, disegni, rilievi, pittura
from trama import hx, mix, tela, cuoio, oro_su, sfoca
from pittura import metallo, su, finitura, tavoletta, arg_, filo_argento, rondini, onda, orlo_filo, punti, drappo, zeta
from geo import liscio, interp
LACCA, LACCA2, MARE, MARE2, ROSSO = '#2A3634', '#161E1E', '#29504A', '#1A3632', '#7A2A20'
arg = lambda r, H, alto, base=.50, **k: arg_(r, H, alto, base, **{**dict(met=.80, ruv=.46, contr=.75, arg=.9), **k})
bru = lambda r, H, alto, base=.50, **k: arg_(r, H, alto, base, 'brunito', **{**dict(met=.80, ruv=.50, contr=.9, arg=.55), **k})      # gli orli: argento scurito dal fumo, chiaro solo sullo spigolo. Chiari dappertutto parevano un disegno a gesso
def lacca(r, col=LACCA, col2=LACCA2, usura=1.0):
    """Lamiera sottile laccata: tinta piana e scura, pochi graffi, il ferro che affiora sugli spigoli."""
    a, b, g = r.n(.09, 2), r.n(.030, 3), r.n(.014, 4); c = mix(r.pieno(col2), r.pieno(col), np.clip(.55 + .8 * (a - .4), 0, 1)) * (.94 + .10 * b[..., None]); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 2600), .045 * r.ppm, s=int(r.w) + 7); c = mix(c, r.pieno('#8FA09B'), sg * .36 * usura); bo = liscio(.022, .004, r.g_b) if getattr(r, 'g_b', None) is not None else 0 * a; sc = np.clip(g * 7 - 5.5 + 1.4 * bo, 0, 1) * usura; c = mix(c, r.pieno('#5C6664'), sc * .7)
    return dict(c=c, h=(b - .5) * .0008 - sg * .0002 - sc * .0004, r=np.clip(.56 + .10 * b + .08 * sc, 0, 1), m=np.clip(.26 + .16 * sc + .12 * sg, 0, .52))
def orlo(d, r, largo=.0060, alto=.0022, dentro=True, forza=1.0):
    """Cordone d'argento sull'orlo, sotto una riga scura, e un filo sottile più dentro."""
    b = r.g_b; H = np.sqrt(np.clip(1 - ((b - largo * .48) / (largo * .50)) ** 2, 0, 1)); f = liscio(largo, largo - .0007, b); k = bru(r, H, alto, .56); om = np.clip(1 - (b - largo) / .0050, 0, 1) * (b > largo); d['c'] = d['c'] * (1 - .60 * om)[..., None]; h0 = d['h']; d = su(d, k, f * forza); d['h'] = h0 + f * (.0010 + H * alto)
    if dentro: e = np.abs(b - largo * 2.0); q = np.clip(1.4 - e / .0010, 0, 1); d = su(d, bru(r, .7 + 0 * b, .0004, .40), q * .7)
    return d
chiude = lambda d, r: finitura(d, r, '#070909', .5, forza=.7)
def d_penna(r):
    """Penna di lacca: costa d'argento al centro, barbe incise a spina di pesce, l'orlo chiaro."""
    d = lacca(r); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; L = r.W / 2; e = np.abs(u) * L; q = ((r.V + e * .95) / .0135) % 1; k = np.clip(1.25 - np.abs(q - .5) * .0135 * 2 / .0022, 0, 1) * liscio(.006, .010, e); d['h'] = d['h'] - k * .0013 + .0010 * np.abs(q - .5) * 2; d['c'] = d['c'] * (1 - .50 * k)[..., None] * (.90 + .16 * np.abs(q - .5) * 2)[..., None]
    H = np.sqrt(np.clip(1 - (e / .0046) ** 2, 0, 1)); om = np.clip(1 - np.abs(e - .0062) / .0024, 0, 1); d['c'] = d['c'] * (1 - .5 * om)[..., None]; h0 = d['h']; f = np.clip((1.05 - e / .0046) * 5, 0, 1); d = su(d, bru(r, H, .0022, .62), f); d['h'] = h0 + H * .0022; return orlo(chiude(d, r), r, .0056, .0024)
def d_piastra(r):
    """Piastra del petto: liscia, con una rondine d'argento a sbalzo verso il centro."""
    d = chiude(lacca(r), r); o = rondini(r, [(r.W * .52, r.H * .44, min(r.W, r.H) * .62, .0)], 1.0); return orlo(oro_su(d, r, np.clip(o * 1.3, 0, 1), .0016, '#8E9894', metallo=.8, ruv=.5), r, .0056, .0024)
def d_lamelle(r):
    """Fila di lamelle strette: ognuna col suo dorso tondo, due giri di cordino verde mare in alto, un orlo d'argento in basso."""
    d = lacca(r); s, S = r.U, r.W; p = S / max(3, round(S / .0185)); q = (s / p) % 1; x = np.abs(q - .5) * 2; tondo = np.sqrt(np.clip(1 - x ** 2 * .92, 0, 1)); g = np.clip(1.2 - (1 - x) * p / 2 / .0012, 0, 1); d['h'] = d['h'] + tondo * .0026 - g * .0010; d['c'] = d['c'] * (1 - .62 * g)[..., None] * (.80 + .34 * tondo)[..., None]
    v = r.V
    for k, z in enumerate((.013, .023)):      # il cordino entra ed esce dalle lamelle: un punto in diagonale per ognuna
        y = v - z - (q - .5) * .0045 * (1 if k else -1); f = np.clip(1.25 - np.abs(y) / .0030, 0, 1) * liscio(.0, .10, q) * liscio(1, .90, q); c = tela(r, MARE, .0012, usura=.4, col2=MARE2); c['c'] = c['c'] * (.70 + .5 * np.clip(1 - np.abs(y) / .0030, 0, 1))[..., None]; h0 = d['h']; d = su(d, c, np.clip(f * 2, 0, 1)); d['h'] = h0 + f * .0018
    e = r.g_b if 'tasso' in r.p.nome else r.H - v; la = .0050 if 'tasso' in r.p.nome else .0036; f = liscio(la + .0002, la - .0005, e); H = np.sqrt(np.clip(1 - ((e - la * .5) / (la * .52)) ** 2, 0, 1)); d = chiude(d, r); h0 = d['h']; d = su(d, bru(r, H, .0020, .54), f); d['h'] = h0 + f * (.0008 + H * .0018); return d
def d_cuoio(r):
    s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.minimum(s, S - s); d = cuoio(r, '#33291F', .7, .55); d = punti(d, r, t - .0052, .0055, '#8A7A60'); q = np.sqrt(np.clip(1 - (((l / .046) % 1 - .5) * .046 / .0040) ** 2 - ((s - S / 2) / .0040) ** 2, 0, 1)); return oro_su(chiude(d, r), r, np.clip(q * 1.6, 0, 1), .0020, '#8E9894', metallo=.85, ruv=.5)
def d_rondine(r): H, m = tavoletta(rilievi.rondine(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return arg(r, H, .016, .34, contr=1.15, arg=.85)
def d_disco(r):
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; R = np.hypot(U * 2 - 1, W * 2 - 1); H, m = tavoletta(rilievi.rondine(), (U - .5) / .80 + .5, (W - .5) / .80 + .5); m = m * (np.abs(U - .5) < .4) * (np.abs(W - .5) < .4); d = lacca(r); d = su(d, arg(r, H, .010, .56, arg=1.1), np.clip(m * 2 - .5, 0, 1)); H2 = np.sqrt(np.clip(1 - ((R - .90) / .10) ** 2, 0, 1)); h0 = d['h']; d = su(d, arg(r, H2, .0024, .52), liscio(.79, .82, R)); d['h'] = h0 + H2 * .0024; return d
def telo(ricamo, col='#33443F', col2='#1F2A28'):
    def f(r):
        d = drappo(tela(r, col, .0020, usura=.35, col2=col2, nuvole=.40, filo=.10), r, .8, .055); d = ricamo(d, r); x = np.minimum(r.U, r.W - r.U); E = r.V + r.g_v; k = max(3, int(.006 * r.ppm)); E = sfoca(E, k); pen = np.clip(np.gradient(E, axis=1) * r.ppm, -3, 3); y = (E - r.V) / np.sqrt(1 + pen ** 2); b = np.minimum(x, np.maximum(y, 0))
        fa = liscio(.0165, .0158, b); k_ = tela(r, '#1C2322', .0016, usura=.4, col2='#121717'); d = su(d, k_, fa); d['h'] = d['h'] + fa * .0010; d = filo_argento(d, r, np.maximum(np.clip(1.4 - np.abs(b - .0032) / .0018, 0, 1), np.clip(1.4 - np.abs(b - .0160) / .0014, 0, 1)), .0012); l = r.U + r.V; q = np.abs((l / .016) % 1 - .5) * 2; d = filo_argento(d, r, np.clip(1.3 - np.abs((b - .0098) / .0042 - (q - .5) * 1.6) / .30, 0, 1) * (b < .0145) * (b > .005), .0010); d = orlo_filo(d, r, b, ROSSO, .0020, .0205); d['a'] = np.ones_like(r.U); return finitura(d, r, '#080A0A', .45)
    return f
def ric_davanti(d, r):
    o = rondini(r, [(r.W * .5, r.H * .70, r.W * .62, 0), (r.W * .36, r.H * .46, r.W * .30, -.4), (r.W * .64, r.H * .33, r.W * .24, .35)], .95); return filo_argento(d, r, np.maximum(o, onda(r, r.U, r.V, .026, .0011) * liscio(r.H * .74, r.H * .98, r.V) * .55), .0011)
def ric_dietro(d, r):
    o = rondini(r, [(r.W * .30, r.H * .52, r.W * .30, .25), (r.W * .70, r.H * .40, r.W * .30, -.25), (r.W * .5, r.H * .22, r.W * .26, 0)], .90); return filo_argento(d, r, np.maximum(o, onda(r, r.U, r.V, .030, .0011) * liscio(r.H * .55, r.H * .92, r.V) * .55), .0010)
pittura.MAT.update(piastra_pn_penna=d_penna, piastra_pn_piastra=d_piastra, piastra_pn_lamelle=d_lamelle, pn_cuoio=d_cuoio, pn_rondine=d_rondine, piastra_pn_disco=d_disco, pn_tabarro=telo(ric_davanti), pn_coda=telo(ric_dietro))
