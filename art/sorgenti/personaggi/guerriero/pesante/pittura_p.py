"""Pittura dell'armatura pesante: smalto blu graffiato, oro vero, cuoio nero e stoffa blu orlata d'oro. Usa i materiali del Guerriero (trama.py, pittura.py)."""
import math, functools
import numpy as np
import comune
import trama, scultura, disegni, pittura, rilievi_p
from trama import hx, mix, tela, cuoio, oro_su, cucitura, voluta, sfoca, fila, borchie
from pittura import metallo, su, finitura, tavoletta, consumo
from disegni import tralcio
from scultura import curva2
from geo import liscio, interp
# oro caldo: bruno in fondo, ottone pieno, luce chiara sugli spigoli. Blu smaltato e blu di stoffa
pittura.RAMPE['orov'] = ('#0E0805', '#3C291A', '#7C5B35', '#B08A54'); pittura.ARGENTO['orov'] = '#C8A468'
BLU, BLU2, STOFFA, STOFFA2, CUOIO, ROSSO = '#2C3A58', '#171F33', '#2A3753', '#192137', '#2A211E', '#6E2A22'
def oro(r, H, alto=.003, base=.56, ruv=.36, contr=.8, arg=.8): return metallo(r, H, alto, 'orov', base, met=.86, ruv=ruv + .20, contr=contr, arg=arg)      # a +0 è oro brunito: la lucentezza la aggiunge il Fabbro grado per grado (effetti/potenziamento.ts)
def smalto(r, col=BLU, col2=BLU2, usura=1.0):
    """Lamiera laccata di blu: tono che cambia a nuvole, graffi chiari, scrostature brune agli spigoli."""
    a, b, g = r.n(.06, 3), r.n(.010, 3), r.n(.022, 4); c = mix(r.pieno(col2), r.pieno(col), np.clip(.35 + 1.1 * (a - .2), 0, 1)) * (.74 + .46 * b[..., None]); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 11000), .030 * r.ppm, s=int(r.w) + 11); c = mix(c, r.pieno('#8D9BBE'), sg * .40 * usura); sc = np.clip(g * 6 - 4.1, 0, 1) * usura; c = mix(c, r.pieno('#3A2A20'), sc * .75)
    return dict(c=c, h=(b - .5) * .0003 - sg * .0002 - sc * .0005, r=np.clip(.66 + .14 * b + .16 * sc - .05 * a, 0, 1), m=np.full(a.shape, .20) + .2 * sg)
def filo(d, r, e, largo, alto=.0014, base=.66):
    H = np.sqrt(np.clip(1 - (e / largo) ** 2, 0, 1)); k = oro(r, H, alto, base, contr=.35, arg=.6); om = np.clip(1 - np.abs(np.abs(e) - largo * 1.35) / (largo * .7), 0, 1); d['c'] = d['c'] * (1 - .5 * om)[..., None]; h0 = d['h']; d = su(d, k, np.clip((1.05 - np.abs(e) / largo) * 6, 0, 1)); d['h'] = h0 + H * alto; return d
def orlo(d, r, largo=.0085, alto=.0030, chiodi=.030):
    """Cornice d'oro sagomata: cordone fuori, gola incisa a tacche, filo sottile dentro, un chiodo ogni passo."""
    largo *= 1.38; b = r.g_b; l = r.g_l; H = np.maximum(np.clip(1 - ((b - .0030) / .0032) ** 2, 0, 1), .62 * np.clip(1 - ((b - largo + .0016) / .0016) ** 2, 0, 1)); g = np.clip(1.5 - np.abs(((l / .016) % 1) - .5 - .25 * np.sign(b - largo * .62) * 0) * 5, 0, 1) * liscio(.0055, .0064, b) * liscio(largo - .0022, largo - .0032, b); H = np.maximum(H, .46 - .26 * g + .10 * r.n(.006, 3))
    if chiodi: H = np.maximum(H, 1.15 * np.sqrt(np.clip(1 - (((l / chiodi) % 1 - .5) * chiodi / .0036) ** 2 - ((b - largo * .60) / .0036) ** 2, 0, 1)))
    f = liscio(largo + .0003, largo - .0004, b); k = oro(r, H, alto, .47, contr=.95, arg=.9); om = np.clip(1 - (b - largo) / .0075, 0, 1) * (b > largo); d['c'] = d['c'] * (1 - .62 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * (.0022 + H * alto); return d
def fregio(d, r, P, r_=.014, n=5, sp=.0028, verso=1, forza=1.0):
    """Tralcio di nuvole in oro rilevato; P in frazioni di larghezza e altezza."""
    f = r.foglio()
    for Q, s in P: tralcio(f, [(r.W * a, r.H * b) for a, b in Q], r_, n, sp, s)
    m = f.mappa() * np.clip(r.n(.012, 3) * 4 - .5, 0, 1); return oro_su(d, r, m * forza, .0014, '#94713F', metallo=.82, ruv=.56)
def chiude(d, r, forza=.7): return finitura(d, r, '#0D0A0C', .5, forza=forza)

def d_corazza(r):
    """Cuoio blu trapuntato: cuciture a pannelli, filetti d'oro, fianco nero a lacci."""
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = su(cuoio(r, '#2C3B60', .7, .50), smalto(r), .45 + 0 * x); fr = y < -.02; K = np.zeros_like(x)
    for e in (np.where(fr, ax - interp(z, [1.2, 1.32, 1.42, 1.55], [.100, .118, .128, .110]), ax - interp(z, [1.2, 1.35, 1.5], [.075, .100, .120])), np.where(fr, z - 1.415 - .25 * (ax - .10), z - 1.46 + .25 * ax), z - 1.345 - .06 * ax): k = np.clip(1.3 - np.abs(e) / .0015, 0, 1); K = np.maximum(K, k); d = cucitura(d, r, np.abs(e), .0052, .0070, '#A5834F')
    d['h'] = d['h'] - K * .0018; d['c'] = d['c'] * (1 - .5 * K)[..., None]
    lat = liscio(-.050, -.044, y) * liscio(.052, .046, y) * liscio(1.44, 1.42, z) * liscio(.08, .10, ax); d = su(d, cuoio(r, CUOIO, .7, .52), lat); q = np.abs(((z / .022) % 1) - .5) * .022; la = np.clip(1.3 - np.abs(q - np.abs(y) * .18) / .0022, 0, 1) * lat * (np.abs(y) < .030); d['c'] = mix(d['c'], hx('#8A6A3C'), la * .8); d['h'] = d['h'] + la * .0014
    for s in (-.047, .049): d = filo(d, r, np.where((z < 1.44) & (ax > .08), y - s, 9), .0024)
    return chiude(d, r)
def d_petto(r):
    """Piastra blu del petto: orlo d'oro, bisello interno, un tralcio nell'angolo e il muscolo segnato appena."""
    d = smalto(r); b = r.g_b; k = np.clip(1.3 - np.abs(b - .0185) / .0012, 0, 1); d['h'] = d['h'] - k * .0010 + liscio(.0175, .0200, b) * .0010; d['c'] = d['c'] * (1 - .45 * k)[..., None]; n = r.p.nome; d = filo(d, r, np.where('ventre' in n or 'dorso' in n, 9, b - .0215), .0011, .0008)
    if 'petto' in n: d = fregio(d, r, [([(.93, .30), (.80, .18), (.66, .24), (.56, .14)], 1), ([(.90, .40), (.84, .56), (.70, .62)], -1)], .0125, 4, .0026)
    elif 'scapola' in n: d = fregio(d, r, [([(.86, .22), (.70, .16), (.56, .26)], 1), ([(.80, .72), (.66, .82), (.54, .74)], -1)], .0125, 4, .0026)
    else:
        u = r.p.Amap['uw'][..., 0]; e = (np.abs((u * 5) % 1 - .5)) / 5 * r.W * .5; k = np.clip(1.2 - e / .0014, 0, 1) * (b > .012); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .45 * k)[..., None]; d = filo(d, r, np.where(np.abs(u) < .04, u * r.W * .5, 9), .0030, .0020)
    return orlo(chiude(d, r), r, .0088 if 'ventre' not in n and 'dorso' not in n else .0062, .0030, .030 if 'ventre' not in n and 'dorso' not in n else 0)
def d_spalla(r):
    """Spallaccio: smalto blu con orlo d'oro largo; sulle lame una fila di nuvole, sulla cresta le costole."""
    d = smalto(r); b = r.g_b; n = r.p.nome; u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; k = np.clip(1.3 - np.abs(b - .0205) / .0012, 0, 1); d['h'] = d['h'] - k * .0010; d['c'] = d['c'] * (1 - .45 * k)[..., None]
    if 'cresta' in n:
        for q in (-.62, -.30, .02, .34, .66): d = filo(d, r, np.where(b > .008, (u - q) * r.W * .5, 9), .0020)
    elif 'cupola' in n:
        d = fregio(d, r, [([(.06, .52), (.13, .38), (.22, .46), (.27, .30)], 1), ([(.94, .52), (.87, .38), (.78, .46), (.73, .30)], -1), ([(.10, .72), (.20, .66), (.30, .78)], -1), ([(.90, .72), (.80, .66), (.70, .78)], 1)], .0150, 4, .0030); f = borchie(r, [(r.W * a, r.H * q) for a, q in ((.16, .22), (.84, .22), (.32, .90), (.68, .90))], .0060); d = oro_su(d, r, np.clip(f * 1.6, 0, 1), .0030, '#94713F', metallo=.85, ruv=.56)
    else: d = fregio(d, r, [([(.12, .52), (.26, .36), (.40, .50), (.50, .38)], 1), ([(.88, .52), (.74, .36), (.60, .50), (.50, .38)], -1)], .0115, 5, .0026)
    return orlo(chiude(d, r), r, .0105, .0034)
def rilievo(tav, alto, base=.56): return lambda r: oro(r, tavoletta(tav(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0], alto, base, .34, .85, 1.0)
def d_drago(r):
    """Oro pieno; in fondo alle fauci e nelle orbite rosso scuro, occhi di brace spenta."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; d = rilievo(rilievi_p.testa, .024)(r); x, y = np.abs(U * 2 - 1), W * 2 - 1; bo = liscio(1.0, .8, np.hypot(x / .42, (y - .47) / .24)) * liscio(.30, .16, tavoletta(rilievi_p.testa(), U, W)[0]); d['c'] = mix(d['c'], hx('#3A0D08'), bo * .85); d['m'] = d['m'] * (1 - .7 * bo); oc = liscio(1.0, .7, np.hypot((x - .255) / .075, (y + .085) / .042)); d['c'] = mix(d['c'], hx('#8E2412'), oc * .8); return d
def d_corno(r): v = r.V / r.H; H = .6 + .25 * np.sin(r.V * 2 * math.pi / .0110) * liscio(.55, .15, v) + .2 * np.sin(r.U / r.W * 2 * math.pi * 3); return oro(r, H, .0010, .50 + .28 * v, .32, .5, .8)
def d_guardia(r):
    """Ala dell'avambraccio: il muso e le costole d'oro, il fondo di smalto blu."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, M = tavoletta(rilievi_p.guardia(), U, W); k = oro(r, H, .016, .52, .34, .85, 1.0); f = liscio(.05, .10, H); d = smalto(r); om = np.clip(sfoca(f, .0035 * r.ppm) - f, 0, 1); d['c'] = d['c'] * (1 - .8 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - f) + H * .016; return orlo(d, r, .0062, .0024, 0)
def d_rombo(r):
    """Rombo d'acciaio brunito a facce, cornice d'oro a fiamma, fondo blu."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, M = tavoletta(rilievi_p.ginocchio(), U, W); x, y = np.abs(U * 2 - 1) * .86, W * 2 - 1; q = np.maximum(x / .37 + np.abs(y + .02) / .62 * .55, np.abs(y + .02) / .62 + x * .22); g = liscio(.02, .06, H) * liscio(.98, 1.03, q); d = smalto(r); ac = metallo(r, H, .006, 'ferro', .66, met=.60, ruv=.58, contr=.35, arg=.9); fa = 1 + .30 * np.where(U < .5, 1, -1) - .30 * np.clip(y / .5, -1, 1); ac['c'] = ac['c'] * fa[..., None] * np.array([.86, .95, 1.12]); d = su(d, ac, liscio(1.0, .97, q)); k = oro(r, np.clip(.38 + .62 * H, 0, 1), .014, .52, .34, .8, 1.0); h0 = d['h']; d = su(d, k, g); d['h'] = h0 + H * .010; ri = np.clip(1 - np.abs(q - 1.0) / .03, 0, 1); d['c'] = d['c'] * (1 - .6 * ri)[..., None]; return orlo(d, r, .0060, .0024, 0)
def d_gamba(r):
    d = su(smalto(r, '#2B3856', '#1A2338'), pittura.acciaio_nero(r, .75), .30 + 0 * r.U); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; a = np.abs(u); L = r.W / 2; b = r.g_b; f = r.foglio(); cx = r.W / 2
    for s in (-1, 1): f.affusola(curva2([(cx + s * L * .12, r.H * .62), (cx + s * L * .34, r.H * .30), (cx + s * L * .60, r.H * .30), (cx + s * L * .80, r.H * .16)], 30), .0075, .0012); f.affusola(curva2([(cx + s * L * .16, r.H * .40), (cx + s * L * .34, r.H * .16), (cx + s * L * .52, r.H * .14)], 24), .0050, .0010)
    d = oro_su(d, r, f.mappa(), .0022, '#94713F', metallo=.85, ruv=.56); d = filo(d, r, np.where(b > .006, u * L, 9), .0040, .0024); return orlo(chiude(d, r), r, .0085, .0030, .026)
def d_bavero(r):
    """Sullo scollo fascia d'oro lavorata; sul collo stoffa blu rigida con il filo d'oro sull'orlo."""
    z, u = r.P[..., 2], r.p.Amap['uw'][..., 0]; l = r.V if r.H > r.W else r.U; t = np.minimum(u, 1 - u) * .046; f = liscio(1.555, 1.520, z + .18 * np.clip(r.P[..., 1] + .06, 0, .2)); rs = .034; k = np.abs(((l / rs) % 1) - .5) * 2; ro = np.clip(1 - np.abs(np.abs(u - .5) * 2.6 - k * .95) / .20, 0, 1); ro = np.maximum(ro, np.sqrt(np.clip(1 - ((u - .5) * .046 / .0052) ** 2 - ((k - 0) * rs / 2 / .0052) ** 2, 0, 1))); co = np.maximum(np.clip(1 - np.abs(t - .0030) / .0028, 0, 1), .8 * np.clip(1 - np.abs(t - .0085) / .0012, 0, 1)); fo_ = r.foglio(); [tralcio(fo_, [((u_ * r.W if r.H > r.W else x_), (x_ if r.H > r.W else u_ * r.H)) for u_, x_ in ((.34, a_), (.62, a_ + .035), (.36, a_ + .07), (.60, a_ + .10))], .0085, 5, .0022, 1 if i_ % 2 else -1) for i_, a_ in enumerate(np.arange(.01, max(r.H, r.W) - .10, .10))]; H = np.maximum(co, .60 + .42 * np.clip(fo_.mappa() * 1.4, 0, 1) * (t > .0095) - .30 * np.clip(1 - np.abs(t - .0100) / .0010, 0, 1)); g = oro(r, H, .0026, .60, .36, .8, 1.0)
    d = tela(r, STOFFA, .0018, usura=.5, col2=STOFFA2); q = np.clip(1.3 - np.abs(t - .0120) / .0012, 0, 1); d['h'] = d['h'] - q * .0010; d['c'] = d['c'] * (1 - .35 * q)[..., None]; d = cucitura(d, r, t, .0150, .0070, '#8E7440'); d = su(d, g, f); d = filo(d, r, np.where(f < .5, t - .0035, 9), .0030, .0018); return finitura(d, r, '#0D0A0C', .5, forza=.6)
def d_cinghia(r):
    d = trama.fascia(r, CUOIO, .046, .0042); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); e = np.minimum(l, L - l); f = np.clip(1.3 - np.abs(np.minimum(s, S - s) - .0052) / .0010, 0, 1); d = oro_su(d, r, f * .9, .0010, '#86652F', metallo=.8, ruv=.56); p = liscio(.034, .032, l + np.abs(s - S / 2) * .8) ; k = oro(r, .5 + .5 * np.clip(1 - np.abs(s - S / 2) / .004, 0, 1), .0018, .62); d = su(d, k, p); d['h'] = d['h'] + p * .0016; return chiude(d, r)
def d_cuoio(r):
    d = trama.fascia(r, CUOIO, None); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.minimum(s, S - s); d = filo(d, r, t - .0060, .0024); q = np.sqrt(np.clip(1 - (((l / .040) % 1 - .5) * .040 / .0052) ** 2 - ((s - S / 2) / .0052) ** 2, 0, 1)); return chiude(oro_su(d, r, np.clip(q * 1.6, 0, 1), .0024, '#94713F', metallo=.85, ruv=.56), r)
def d_borchia(r): q = np.hypot(r.U - .03, r.V - .03) / .03; a = np.arctan2(r.V - .03, r.U - .03); H = np.clip(1 - np.abs(q - .86) / .13, 0, 1) * .7 + np.clip(1 - np.abs(q - .52) / .07, 0, 1) * .5 + np.sqrt(np.clip(1 - (q / .26) ** 2, 0, 1)) * .9 + .35 * np.clip(np.cos(a * 8) * 2 - .7, 0, 1) * (np.abs(q - .69) < .11); d = oro(r, H, .0045, .56); s = liscio(.32, .38, q) * liscio(.48, .43, q); d['c'] = mix(d['c'], hx(BLU), s * .8); return d
def d_scudetto(r):
    """Scaglie d'oro brunito, fila su fila, con l'orlo."""
    p = .0125; j = np.floor(r.V / (p * .72)); x = ((r.U / p + .5 * (j % 2)) % 1 - .5) * p; y = r.V - j * p * .72; q = np.hypot(x, y - p * .10) / (p * .62); H = np.clip(1 - q * q, 0, 1) * .5 + .5 * np.clip(y / p, 0, 1); k = oro(r, H, .0022, .40, .42, .9, .8); return orlo(k, r, .0105, .0032)
def falda(quante, ricamo):
    """Piastra del fianco: smalto blu a lamelle larghe, orlo d'oro grosso con i chiodi, nuvole vicino all'orlo."""
    def f(r):
        d = smalto(r, '#2D3C5E', '#192340'); u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; q = (u * quante) % 1; e = np.minimum(q, 1 - q) / quante * r.W; k = np.clip(1.2 - e / .0016, 0, 1); d['h'] = d['h'] - k * .0018 + .0012 * q; d['c'] = d['c'] * (1 - .5 * k)[..., None] * (.88 + .18 * q)[..., None]
        d = fregio(d, r, ricamo, .0190, 6, .0038); om = r.g_b.copy(); r.g_b = np.where(v < .06, .05, r.g_b); d = orlo(chiude(d, r), r, .0165, .0036, .034); r.g_b = om; return d
    return f
def gallone(d, r, q, alta, seme=1):
    """Banda d'oro tessuta: due cordoni, in mezzo un intreccio a rombi. q: distanza dal bordo."""
    f = liscio(alta, alta - .0010, q); y = q / alta; l = r.g_v * 0 + r.U + r.V; g = np.abs(((l / (alta * .85)) % 1) - .5) * 2; ro = np.clip(1 - np.abs(np.abs(y - .5) * 2.7 - g) / .24, 0, 1); co = np.maximum(np.clip(1 - np.abs(y - .90) / .08, 0, 1), np.clip(1 - np.abs(y - .10) / .09, 0, 1)); us = np.clip(r.n(.012, 3) * 3.4 - .45, .12, 1); H = np.maximum(.60 - .15 * ro + .10 * us, co); k = oro(r, H, .0012, .56, .46, .62, .55); k['m'] = k['m'] * .60; f = f * liscio(.02, .12, r.n(.020, 4, 31) - .10 + .10 * (y < .3)); om = np.clip(1 - (q - alta) / .004, 0, 1) * (q > alta); d['c'] = d['c'] * (1 - .4 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * (.0012 + H * .0012); return d
def stoffa(d): m = np.clip(d['m'], 0, 1); d['r'] = np.maximum(d['r'], .86 - .42 * m); d['m'] = m * .62; return d
def telo(lati, fondo, disegno, strappi, col=STOFFA, col2=STOFFA2, r_=.018, centro=None):
    def f(r):
        d = trama.cadute(tela(r, col, .0024, usura=.45, col2=col2, nuvole=.5), r, 1.15, .032); x = np.minimum(r.U, r.W - r.U); d = fregio(d, r, disegno, r_, 6, .0034); fo = r.g_v
        if centro: d = centro(d, r)
        q = np.minimum(np.where(r.V > .01, x - .002, 9) * fondo / lati, fo - .010); d = gallone(d, r, np.maximum(q, 0), fondo); d = finitura(d, r, '#0D080A', .5); d['a'] = strappi(r); return stoffa(d)
    return f
def stemma(d, r):
    """Fiamma della casata sul fondo del tabarro: quattro petali e tre punte, in oro."""
    f = r.foglio(); x, y = r.W * .5, r.H * .74; s = r.W * .21
    for a in (-math.pi / 2, 0, math.pi, math.pi / 2): t = np.array([math.cos(a), math.sin(a)]); n = np.array([-t[1], t[0]]); L_ = s * (1.9 if abs(t[1]) > .5 else 1.25); f.area(curva2([(x, y), tuple(np.array([x, y]) + t * L_ * .45 + n * s * .34), tuple(np.array([x, y]) + t * L_), tuple(np.array([x, y]) + t * L_ * .45 - n * s * .34), (x, y)], 40).tolist())
    for q in (-1, 1): voluta(f, x + q * s * 1.05, y - s * .95, s * .42, 1.2, q, 1.3, .0036, 2.2); voluta(f, x + q * s * 1.05, y + s * 1.0, s * .42, -1.2, -q, 1.3, .0036, 2.2)
    # in fondo il ricamo si infittisce: fiamme che salgono dalla banda
    for i, (q, h) in enumerate(((.16, .15), (.30, .08), (.70, .08), (.84, .15), (.50, .04))):
        a = (r.W * q, r.H * .955); m = -1 if q < .5 else 1; f.affusola(curva2([a, (a[0] + m * s * .10, a[1] - r.H * h * .5), (a[0] - m * s * .14, a[1] - r.H * h)], 24), .0085, .0012); voluta(f, a[0] + m * s * .22, a[1] - r.H * h * .62, s * .24, 1.0, m, 1.2, .0032, 2.0)
    return oro_su(d, r, f.mappa() * np.clip(r.n(.012, 3) * 4 - .4, 0, 1), .0016, '#94713F', metallo=.8, ruv=.56)
S = trama.strappo; V_ = [([(.18, .92), (.24, .78), (.16, .64), (.24, .50)], 1), ([(.82, .92), (.76, .78), (.84, .64), (.76, .50)], -1)]
LATO = [([(.14, .84), (.34, .76), (.55, .84), (.78, .74), (.88, .60)], 1), ([(.18, .66), (.30, .52), (.20, .38)], -1), ([(.84, .50), (.74, .36), (.84, .22)], 1)]
pittura.MAT.update(pes_corazza=d_corazza, piastra_petto=d_petto, piastra_spalla=d_spalla, pes_drago=d_drago, pes_corno=d_corno, piastra_guardia=d_guardia, piastra_rombo=d_rombo, piastra_gamba=d_gamba, pes_bavero=d_bavero, pes_cinghia=d_cinghia, pes_cuoio=d_cuoio, pes_borchia=d_borchia, piastra_scudetto=d_scudetto, pes_oro=rilievo(rilievi_p.fermaglio, .010, .58), pes_emblema=rilievo(scultura.emblema, .020, .56), pes_belva=rilievo(scultura.belva, .022, .56),
    falda_pesa=falda(4, [([(.10, .56), (.28, .70), (.48, .64), (.68, .78), (.88, .62)], 1), ([(.86, .44), (.78, .30), (.86, .18)], -1)]), falda_pesb=falda(6, [([(.14, .74), (.32, .80), (.50, .74), (.68, .82), (.88, .70)], 1)]),
    pes_tabarro=telo(.0200, .058, V_, lambda r: S(r, .036, 2, .002), centro=stemma), pes_dietroc=telo(.0200, .058, V_, lambda r: S(r, .030, 6, .002), centro=stemma), pes_lato=telo(.0200, .088, LATO, lambda r: S(r, .034, 9, .002)), pes_gonna=telo(.0190, .080, LATO, lambda r: S(r, .040, 21, .002)), pes_striscia=telo(.0045, .016, [([(.5, .85), (.4, .6), (.6, .35)], 1)], lambda r: S(r, .05, 12, .003), ROSSO, '#431813', .010))
