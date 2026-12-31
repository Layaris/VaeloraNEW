"""Pittura dell'armatura pesante: smalto blu graffiato, oro vero, cuoio nero e stoffa blu orlata d'oro. Usa i materiali del Guerriero (trama.py, pittura.py)."""
import math, functools
import numpy as np
import comune
import trama, scultura, disegni, pittura, rilievi_p
from trama import hx, mix, tela, cuoio, oro_su, cucitura, voluta, sfoca, fila, borchie
from pittura import incava, metallo, su, finitura, tavoletta, consumo
from disegni import tralcio
from scultura import curva2
from geo import liscio, interp
# oro caldo: bruno in fondo, ottone pieno, luce chiara sugli spigoli. Blu smaltato e blu di stoffa
pittura.RAMPE['orov'] = ('#120C07', '#4A3622', '#8E6E47', '#C9A673'); pittura.ARGENTO['orov'] = '#E0C594'
BLU, BLU2, STOFFA, STOFFA2, CUOIO, ROSSO = '#414A68', '#1D2131', '#495777', '#252D43', '#2A211E', '#6E2A22'
def oro(r, H, alto=.003, base=.56, ruv=.36, contr=.8, arg=.8): return metallo(r, H, alto, 'orov', base, met=.86, ruv=ruv + .20, contr=contr, arg=arg, mac=.40)      # chiazze scure piccole e poche: forti, da lontano l'oro pareva pelo di leopardo (sedicesimo giro). A +0 è oro brunito: la lucentezza la aggiunge il Fabbro grado per grado (effetti/potenziamento.ts)
def smalto(r, col=BLU, col2=BLU2, usura=1.0):
    """Lamiera laccata di blu: tinta quasi piana, ammaccature larghe, pochi graffi lunghi, scrostature sul metallo nudo vicino agli spigoli. Niente grana fitta: da lontano sembrava tela di jeans. Vissuto: scuro nei fondi, consumato a chiazze larghe (tredicesimo giro)."""
    a, b, g = r.n(.10, 2), r.n(.034, 3), r.n(.016, 4); u_ = r.n(.055, 4, 7); c = mix(r.pieno(col2), r.pieno(col), np.clip(.50 + 1.7 * (a - .5) + .9 * (u_ - .5), 0, 1)) * (.90 + .20 * b[..., None]); c = mix(c, r.pieno('#6B7494'), np.clip(u_ * 5 - 2.95, 0, 1) * .20 * usura); c = mix(c, r.pieno('#1C1B1E'), np.clip(2.0 - a * 5.2, 0, 1) * .55); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 3200), .060 * r.ppm, s=int(r.w) + 11); c = mix(c, r.pieno('#9AA3B8'), sg * .42 * usura)
    bo = liscio(.034, .006, r.g_b) if getattr(r, 'g_b', None) is not None else 0 * a; sc = np.clip(g * 7 - 5.3 + 1.5 * bo, 0, 1) * usura; om = np.clip(sfoca(sc, .0016 * r.ppm) * 1.4 - sc, 0, 1); c = mix(c, r.pieno('#5D6068'), sc * .72) * (1 - .45 * om)[..., None]
    return dict(c=c, h=(b - .5) * .0011 - sg * .0002 - sc * .0006, r=np.clip(.55 + .10 * b + .10 * sc - .05 * a, 0, 1), m=np.clip(.20 + .34 * sc + .25 * sg, 0, 1))
def brunisci(k, r):
    """Da oro a bronzo consumato: metallo sotto .55, chiazze scure larghe."""
    k['m'] = np.minimum(k['m'] * .62, .55); k['c'] = k['c'] * (.52 + .42 * liscio(.38, .66, r.n(.030, 3)))[..., None]; return k
def filo(d, r, e, largo, alto=.0014, base=.66):
    """Orlo di bronzo: più spesso e più fine a tratti, mai una riga sola tirata. Il metallo dipinto a .5 dice al gioco che è bronzo e non oro (opaco.ts)."""
    largo = largo * (.55 + 1.0 * r.n(.045, 2)); H = np.sqrt(np.clip(1 - (e / largo) ** 2, 0, 1)); k = brunisci(oro(r, H, alto, base, contr=.35, arg=.35), r); om = np.clip(1 - np.abs(np.abs(e) - largo * 1.35) / (largo * .7), 0, 1); d['c'] = d['c'] * (1 - .5 * om)[..., None]; h0 = d['h']; d = su(d, k, np.clip((1.05 - np.abs(e) / largo) * 6, 0, 1)); d['h'] = h0 + H * alto; return d
def orlo(d, r, largo=.0085, alto=.0030, chiodi=.030, bronzo=False):
    """Cornice d'oro sagomata: cordone fuori, gola incisa a tacche, filo sottile dentro, un chiodo ogni passo."""
    largo = largo * 1.38 * (.62 + .76 * r.n(.050, 2) if bronzo else 1); b = r.g_b; l = r.g_l; H = np.maximum(np.clip(1 - ((b - .0030) / .0032) ** 2, 0, 1), .62 * np.clip(1 - ((b - largo + .0016) / .0016) ** 2, 0, 1)); g = np.clip(1.5 - np.abs(((l / .016) % 1) - .5 - .25 * np.sign(b - largo * .62) * 0) * 5, 0, 1) * liscio(.0055, .0064, b) * liscio(largo - .0022, largo - .0032, b); H = np.maximum(H, .46 - .26 * g + .10 * r.n(.006, 3))
    if not bronzo and largo > .024: H = np.maximum(H, np.clip(.86 + .12 * np.exp(-((b - largo * .16) / .0030) ** 2), 0, 1) - .60 * np.exp(-((b - largo * .82) / .0010) ** 2) + .05 * r.n(.006, 3))      # l'orlo largo è una fascia piena con una riga incisa sola: le tacche, così grandi, parevano una pellicola
    if chiodi: H = np.maximum(H, 1.15 * np.sqrt(np.clip(1 - (((l / chiodi) % 1 - .5) * chiodi / .0036) ** 2 - ((b - largo * .60) / .0036) ** 2, 0, 1)))
    f = liscio(largo + .0003, largo - .0004, b); piena = not bronzo and largo > .024; k = oro(r, H, alto, .56 if piena else .47, contr=.7 if piena else .95, arg=.4 if bronzo else .7 if piena else .9); k = brunisci(k, r) if bronzo else k; om = np.clip(1 - (b - largo) / .0075, 0, 1) * (b > largo); d['c'] = d['c'] * (1 - .62 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * (.0022 + H * alto); return d
def fregio(d, r, P, r_=.014, n=5, sp=.0028, verso=1, forza=1.0):
    """Tralcio di nuvole in oro rilevato; P in frazioni di larghezza e altezza."""
    f = r.foglio()
    for Q, s in P: tralcio(f, [(r.W * a, r.H * b) for a, b in Q], r_, n, sp, s)
    m = f.mappa() * np.clip(r.n(.012, 3) * 4 - .5, 0, 1); return oro_su(d, r, m * forza, .0014, '#94713F', metallo=.82, ruv=.56)
def chiude(d, r, forza=.7): return finitura(d, r, '#0D0A0C', .5, forza=forza)

def d_corazza(r):
    """Cuoio blu trapuntato: cuciture a pannelli, filetti d'oro, fianco nero a lacci."""
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = su(cuoio(r, '#2B303B', .7, .50), smalto(r), .45 + 0 * x); fr = y < -.02; K = np.zeros_like(x)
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
    return orlo(chiude(d, r), r, .0100 if 'ventre' not in n else .0082, .0036, .030 if 'ventre' not in n else 0, True)
def d_dorso(r):
    """Lamiera lunga della schiena: orlo di ferro brunito sottile, chiodi radi, una piega a sbalzo. L'oro qui lo portano drago, cinghie e fibbia."""
    d = chiude(smalto(r), r); b = r.g_b; l = r.g_l; k = metallo(r, np.sqrt(np.clip(1 - ((b - .0035) / .0038) ** 2, 0, 1)), .0022, 'orov', .30, met=.8, ruv=.55, contr=.6, arg=.7); f = liscio(.0076, .0068, b); om = np.clip(1 - (b - .0072) / .006, 0, 1) * (b > .0072); d['c'] = d['c'] * (1 - .55 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * .0024
    e = np.abs(b - .0230); q = np.clip(1.3 - e / .0012, 0, 1); d['h'] = d['h'] - q * .0012 + liscio(.0220, .0245, b) * .0014; d['c'] = d['c'] * (1 - .45 * q)[..., None]; ch = np.sqrt(np.clip(1 - (((l / .046) % 1 - .5) * .046 / .0042) ** 2 - ((b - .0148) / .0042) ** 2, 0, 1)); return oro_su(d, r, np.clip(ch * 1.6, 0, 1), .0024, '#7E6036', metallo=.85, ruv=.5)
def d_spalla(r):
    """Spallaccio: smalto blu con orlo d'oro largo; sulle lame una fila di nuvole, sulla cresta le costole."""
    d = smalto(r); b = r.g_b; n = r.p.nome; u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; k = np.clip(1.3 - np.abs(b - .0330) / .0013, 0, 1); d['h'] = d['h'] - k * .0010; d['c'] = d['c'] * (1 - .45 * k)[..., None]
    if 'cupola' in n:
        # una voluta sola per parte, dove la belva non arriva: fitte coprivano il blu e da due metri lo spallaccio pareva tutto d'oro (sedicesimo giro)
        d = fregio(d, r, [([(.945, .80), (.90, .62), (.82, .66), (.77, .50)], 1), ([(.055, .80), (.10, .62), (.18, .66), (.23, .50)], -1)], .0185, 4, .0044, forza=1.15); f = borchie(r, [(r.W * a, r.H * q) for a, q in ((.16, .20), (.84, .20))], .0060); d = oro_su(d, r, np.clip(f * 1.6, 0, 1), .0030, '#94713F', metallo=.85, ruv=.56)
    else: d = fregio(d, r, [([(.12, .52), (.26, .36), (.40, .50), (.50, .38)], 1), ([(.88, .52), (.74, .36), (.60, .50), (.50, .38)], -1)], .0115, 5, .0026)
    d = orlo(chiude(d, r), r, .0178, .0038, .0); d['r'] = np.maximum(d['r'], .72 * np.clip(d['m'] * 2.5, 0, 1)); return d      # una fascia sola, senza righe: la piastra blu resta larga
def d_cresta(r):
    """Cresta: una lamina d'oro brunito, liscia, con una costola sola in mezzo e il filo sull'orlo. I solchi fitti, da dietro, erano righe a scaletta che in corsa sbiancavano (sedicesimo giro)."""
    w = r.p.Amap['uw'][..., 1]; a = np.abs(w); H = np.clip(.80 - .16 * a + .20 * np.clip(1 - a / .16, 0, 1) + .34 * np.clip(1 - np.abs(a - .86) / .12, 0, 1) + .05 * (r.n(.020, 3) - .5), 0, 1); d = incava(oro(r, H, .006, .50, .46, .6, .5), H, r, .25, .0018, .006); d['r'] = np.maximum(d['r'], .74); return d
def d_calza(r):
    """Calzoni neri fumo: la lana del Guerriero più scura, con le grinze che si raccolgono sopra lo stivale."""
    d = pittura.MAT['calzoni'](r); a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; g = np.abs(np.sin(a * 5.5 + 6 * z + .8 * np.sin(a * 2.3 + 14 * z))); w = liscio(.74, .56, z); d['c'] = d['c'] * (np.array([.80, .79, .79]) * (1 + .34 * g[..., None] * w[..., None]) * (1 - .55 * w * (1 - g) ** 3)[..., None]); d['h'] = d['h'] + .0030 * w * g; return d
def brunito(f, q=.25):
    """Solo gli spallacci: oro un quarto più scuro, così a +0 restano spenti e il Fabbro ha dove salire."""
    def g(r): d = f(r); d['c'] = d['c'] * (1 - q * liscio(.40, .62, d['m']))[..., None]; return d
    return g
def rilievo(tav, alto, base=.56): return lambda r: oro(r, tavoletta(tav(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0], alto, base, .34, .85, 1.0)
def d_drago(r):
    """Oro pieno con gli incavi neri; in fondo alle fauci e nelle orbite rosso scuro, occhi di brace spenta."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H = tavoletta(rilievi_p.testa(), U, W)[0]; d = incava(rilievo(rilievi_p.testa, .034, .60)(r), H, r, .88, .0026, .0085); x, y = np.abs(U * 2 - 1), W * 2 - 1; bo = liscio(1.0, .8, np.hypot(x / .42, (y - .47) / .24)) * liscio(.30, .16, tavoletta(rilievi_p.testa(), U, W)[0]); d['c'] = mix(d['c'], hx('#3A0D08'), bo * .85); d['m'] = d['m'] * (1 - .7 * bo); oc = liscio(1.0, .7, np.hypot((x - .255) / .075, (y + .085) / .042)); d['c'] = mix(d['c'], hx('#8E2412'), oc * .8); return d
def d_emblema_p(r):
    """Il drago della schiena: oro vecchio più chiaro di prima sulle squame, nero negli incavi."""
    H = tavoletta(scultura.emblema(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0]; d = incava(rilievo(scultura.emblema, .028, .55)(r), H, r, .95); d['c'] = d['c'] * .86; return pittura.aperture(d, r, scultura.emblema())
def d_corno(r):
    v = r.V / r.H; lama = 'spina' in r.p.nome
    H = .45 + .5 * np.abs(np.sin(r.U / r.W * 2 * math.pi)) ** 2 + .12 * (r.n(.008, 3) - .5); return oro(r, H if not lama else .70 + .30 * np.clip(1 - np.abs(r.U / r.W - .5) / .10, 0, 1) + .06 * (r.n(.010, 3) - .5), .0014, (.62 if lama else .54) + .16 * v, .44, .6, .7)
def d_guardia(r):
    """Ala dell'avambraccio: il muso e le costole d'oro, il fondo di smalto blu."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, M = tavoletta(rilievi_p.guardia(), U, W); k = oro(r, H, .016, .52, .34, .85, 1.0); f = liscio(.05, .10, H); d = smalto(r); om = np.clip(sfoca(f, .0035 * r.ppm) - f, 0, 1); d['c'] = d['c'] * (1 - .8 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - f) + H * .016; return orlo(d, r, .0056, .0024, 0, True)
def d_rombo(r):
    """Rombo d'acciaio brunito a facce, cornice d'oro a fiamma, fondo blu."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, M = tavoletta(rilievi_p.ginocchio(), U, W); x, y = np.abs(U * 2 - 1) * .86, W * 2 - 1; q = np.maximum(x / .37 + np.abs(y + .02) / .62 * .55, np.abs(y + .02) / .62 + x * .22); g = liscio(.02, .06, H) * liscio(.98, 1.03, q); d = smalto(r); ac = metallo(r, H, .006, 'ferro', .66, met=.60, ruv=.58, contr=.35, arg=.9); fa = 1 + .30 * np.where(U < .5, 1, -1) - .30 * np.clip(y / .5, -1, 1); ac['c'] = (.25 * ac['c'] + .75 * ac['c'].mean(-1, keepdims=True)) * fa[..., None] * np.array([.84, .97, 1.16]); d = su(d, ac, liscio(1.0, .97, q)); k = oro(r, np.clip(.38 + .62 * H, 0, 1), .014, .52, .34, .8, 1.0); h0 = d['h']; d = su(d, k, g); d['h'] = h0 + H * .010; ri = np.clip(1 - np.abs(q - 1.0) / .03, 0, 1); d['c'] = d['c'] * (1 - .6 * ri)[..., None]; return orlo(d, r, .0060, .0024, 0, True)
def d_gamba(r):
    d = su(smalto(r, '#2A304C', '#171B2C'), pittura.acciaio_nero(r, .75), .30 + 0 * r.U); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; a = np.abs(u); L = r.W / 2; b = r.g_b; f = r.foglio(); cx = r.W / 2
    for s in (-1, 1): f.affusola(curva2([(cx + s * L * .12, r.H * .62), (cx + s * L * .34, r.H * .30), (cx + s * L * .60, r.H * .30), (cx + s * L * .80, r.H * .16)], 30), .0075, .0012); f.affusola(curva2([(cx + s * L * .16, r.H * .40), (cx + s * L * .34, r.H * .16), (cx + s * L * .52, r.H * .14)], 24), .0050, .0010)
    d = oro_su(d, r, f.mappa(), .0022, '#94713F', metallo=.85, ruv=.56); d = filo(d, r, np.where(b > .006, u * L, 9), .0040, .0024); return orlo(chiude(d, r), r, .0078, .0030, .026, True)
def d_tibia(r):
    """Lamiera dello stinco: smalto notte, uno spigolo in mezzo che prende luce, due solchi ai lati, filo d'oro solo sul contorno."""
    d = su(smalto(r, '#24242C', '#131218'), pittura.acciaio_nero(r, .75), .25 + 0 * r.U); u = r.p.Amap['uw'][..., 0]; e = np.abs(u) * r.W / 2; d['c'] = d['c'] * (1 + .30 * np.clip(1 - e / .0030, 0, 1))[..., None]; k = np.clip(1.3 - np.abs(e - .026) / .0013, 0, 1); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .5 * k)[..., None]; return filo(chiude(d, r), r, r.g_b - .0040, .0026, .0018, .56)
def d_bavero(r):
    """Sullo scollo fascia d'oro lavorata; sul collo stoffa blu rigida con il filo d'oro sull'orlo."""
    z, u = r.P[..., 2], r.p.Amap['uw'][..., 0]; l = r.V if r.H > r.W else r.U; t = np.minimum(u, 1 - u) * .046; f = liscio(1.555, 1.520, z + .18 * np.clip(r.P[..., 1] + .06, 0, .2)); rs = .034; k = np.abs(((l / rs) % 1) - .5) * 2; ro = np.clip(1 - np.abs(np.abs(u - .5) * 2.6 - k * .95) / .20, 0, 1); ro = np.maximum(ro, np.sqrt(np.clip(1 - ((u - .5) * .046 / .0052) ** 2 - ((k - 0) * rs / 2 / .0052) ** 2, 0, 1))); co = np.maximum(np.clip(1 - np.abs(t - .0030) / .0028, 0, 1), .8 * np.clip(1 - np.abs(t - .0085) / .0012, 0, 1)); fo_ = r.foglio(); [tralcio(fo_, [((u_ * r.W if r.H > r.W else x_), (x_ if r.H > r.W else u_ * r.H)) for u_, x_ in ((.34, a_), (.62, a_ + .035), (.36, a_ + .07), (.60, a_ + .10))], .0085, 5, .0022, 1 if i_ % 2 else -1) for i_, a_ in enumerate(np.arange(.01, max(r.H, r.W) - .10, .10))]; H = np.maximum(co, .60 + .42 * np.clip(fo_.mappa() * 1.4, 0, 1) * (t > .0095) - .30 * np.clip(1 - np.abs(t - .0100) / .0010, 0, 1)); g = oro(r, H, .0026, .60, .36, .8, 1.0)
    d = tela(r, STOFFA, .0018, usura=.5, col2=STOFFA2); q = np.clip(1.3 - np.abs(t - .0120) / .0012, 0, 1); d['h'] = d['h'] - q * .0010; d['c'] = d['c'] * (1 - .35 * q)[..., None]; d = cucitura(d, r, t, .0150, .0070, '#8E7440'); d = su(d, g, f); d = filo(d, r, np.where(f < .5, t - .0035, 9), .0030, .0018); return finitura(d, r, '#0D0A0C', .5, forza=.6)
def d_cinghia(r):
    d = d_tracolla(r); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); e = np.minimum(l, L - l); p = liscio(.034, .032, l + np.abs(s - S / 2) * .8) ; k = oro(r, .5 + .5 * np.clip(1 - np.abs(s - S / 2) / .004, 0, 1), .0018, .62); d = su(d, k, p); d['h'] = d['h'] + p * .0016; return chiude(d, r)
def d_tracolla(r):
    """Cinghia di cuoio bruno consumato: bordi rialzati con il filo d'oro, borchie a cupola in fila."""
    d = trama.fascia(r, '#5B3A22', None); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.minimum(s, S - s); us = np.clip(r.n(.014, 4) * 4 - 2.2, 0, 1); d['c'] = mix(d['c'], hx('#8A6440'), us * .5); q = np.clip(1.3 - np.abs(t - .0046) / .0010, 0, 1); d['h'] = d['h'] - q * .0012; d['c'] = d['c'] * (1 - .5 * q)[..., None]; d = oro_su(d, r, liscio(.0028, .0021, t) * np.clip(r.n(.010, 3) * 4 - .6, 0, 1), .0012, '#94713F', metallo=.82, ruv=.52)
    ch = np.sqrt(np.clip(1 - (((l / .034) % 1 - .5) * .034 / .0046) ** 2 - ((s - S / 2) / .0046) ** 2, 0, 1)); return chiude(oro_su(d, r, np.clip(ch * 1.6, 0, 1), .0034, '#94713F', metallo=.85, ruv=.50), r)
def d_cuoio(r):
    d = trama.fascia(r, CUOIO, None); s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); t = np.minimum(s, S - s); d = filo(d, r, t - .0060, .0024); q = np.sqrt(np.clip(1 - (((l / .040) % 1 - .5) * .040 / .0052) ** 2 - ((s - S / 2) / .0052) ** 2, 0, 1)); return chiude(oro_su(d, r, np.clip(q * 1.6, 0, 1), .0024, '#94713F', metallo=.85, ruv=.56), r)
def d_borchia(r): q = np.hypot(r.U - .03, r.V - .03) / .03; a = np.arctan2(r.V - .03, r.U - .03); H = np.clip(1 - np.abs(q - .86) / .13, 0, 1) * .7 + np.clip(1 - np.abs(q - .52) / .07, 0, 1) * .5 + np.sqrt(np.clip(1 - (q / .26) ** 2, 0, 1)) * .9 + .35 * np.clip(np.cos(a * 8) * 2 - .7, 0, 1) * (np.abs(q - .69) < .11); d = oro(r, H, .0045, .56); s = liscio(.32, .38, q) * liscio(.48, .43, q); d['c'] = mix(d['c'], hx(BLU), s * .8); return d
def d_scudetto(r):
    """Scaglie d'oro brunito, fila su fila, con l'orlo."""
    p = .0125; j = np.floor(r.V / (p * .72)); x = ((r.U / p + .5 * (j % 2)) % 1 - .5) * p; y = r.V - j * p * .72; q = np.hypot(x, y - p * .10) / (p * .62); H = np.clip(1 - q * q, 0, 1) * .5 + .5 * np.clip(y / p, 0, 1); k = oro(r, H, .0022, .40, .42, .9, .8); return orlo(k, r, .0105, .0032)
def falda(quante, ricamo):
    """Piastra del fianco: smalto blu a lamelle larghe, orlo d'oro grosso con i chiodi, nuvole vicino all'orlo."""
    def f(r):
        d = smalto(r, '#363E58', '#191D2B'); u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; q = (u * quante) % 1; e = np.minimum(q, 1 - q) / quante * r.W; k = np.clip(1.2 - e / .0016, 0, 1); d['h'] = d['h'] - k * .0018 + .0012 * q; d['c'] = d['c'] * (1 - .5 * k)[..., None] * (.88 + .18 * q)[..., None]
        d = fregio(d, r, ricamo, .0190, 6, .0038); om = r.g_b.copy(); r.g_b = np.where(v < .06, .05, r.g_b); d = orlo(chiude(d, r), r, .0150, .0036, 0); r.g_b = om; return d
    return f
def gallone(d, r, q, alta, seme=1, fiamme=True):
    """Banda d'oro ricamata. In basso due cordoni e un intreccio minuto; sopra, se è alta, una fila di fiamme disuguali che sale nel blu. q: distanza dal bordo."""
    l = r.U + r.V * (0 if fiamme else 1); grande = fiamme and alta > .05; base = alta * (.56 if grande else 1); y = q / base; p = min(base * .85, .026); g = np.abs(((l / p) % 1) - .5) * 2; z = np.abs(((y - .5) * base / p * 1.6) % 1 - .5) * 2; ro = np.clip(1 - np.abs(z - g) / .30, 0, 1); n = r.n(.012, 3); us = np.clip(n * 3.4 - .45, .12, 1); fi = .5 + .5 * np.sin((l * .9 + q * 1.2) * 2 * math.pi / .0024)
    co = np.maximum.reduce([np.clip(1 - np.abs(q - c_) / .0036, 0, 1) for c_ in (.0040, base - .0050)]); H = np.maximum(.70 - .17 * ro + .10 * us + .08 * fi, co); f = liscio(base, base - .0010, q)
    if not fiamme:      # i galloni di lato: un nastro d'oro piatto con due righe incise e un puntino ogni tanto. La treccia di prima, da lontano, era un cordone (quattordicesimo giro)
        pu = np.sqrt(np.clip(1 - (((l / .036) % 1 - .5) * .036 / .0032) ** 2 - ((q - base * .5) / .0032) ** 2, 0, 1)); H = np.maximum(.60 + .08 * us + .06 * fi - .34 * np.clip(1.3 - np.abs(np.minimum(q, base - q) - .0046) / .0010, 0, 1), .95 * pu)
    if grande:      # nella banda alta tre onde intrecciate a filo inciso su oro pieno: rombi e buchi scuri, in piccolo, parevano squame o leopardo
        H0 = 0; ph = l / .062 * 2 * math.pi; Y = (y - .5) * 2
        for i_ in range(3): on = Y - .56 * np.sin(ph + i_ * 2 * math.pi / 3); e_ = np.abs(on) / np.sqrt(1 + (.56 * np.cos(ph + i_ * 2 * math.pi / 3) * base / .062 * math.pi) ** 2); H0 = np.maximum(H0, np.clip(1.4 - np.abs(e_ - .13) / .045, 0, 1))
        H = np.maximum(.72 - .09 * H0 + .10 * us + .10 * fi, co)
        pa = .046; k = l / pa + .15 * np.sin(l * 31); i = np.floor(k); x = (k - i - .5) * 2; al = .62 + .38 * np.abs(np.sin(i * 2.4 + seme)); t = (q - base) / (alta - base) / al; cu = x - .28 * np.sin(t * 2.6) * np.where(i % 2 > 0, 1, -1); la = .92 * np.clip(1 - t, 0, 1) ** .75; e = la - np.abs(cu); fl = np.clip(e / .10, 0, 1) * (t < 1) * (q >= base - .001); ve = np.clip(1 - np.abs(cu) / .10, 0, 1) * (t < .8); fl = fl * (1 - .55 * np.clip(1.4 - np.abs(np.abs(cu) - .30) / .10, 0, 1) * (t < .50)); f = np.maximum(f, fl); H = np.where(q > base, .50 + .35 * ve + .10 * fi, H)
    k = oro(r, H, .0012, .62, .48, .62, .62); k['m'] = k['m'] * .48; k['c'] = k['c'] * (np.array([.68, .57, .42]) if fiamme else np.array([1.14, .97, .71])); f = f * liscio(.02, .12, r.n(.020, 4, 31) - (.03 if grande else .10) + .10 * (y < .3)); om = np.clip(sfoca(f, .0035 * r.ppm) * 1.3 - f, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * (.0012 + H * .0012); return d
def stoffa(d): m = np.clip(d['m'], 0, 1); d['r'] = np.maximum(d['r'], .96 - .34 * m); d['m'] = m * .58; return d
def squarci(r, seme, quanti=5, fondo=.040):
    """Orlo di stoffa vecchia: quasi dritto, sfilacciato di un millimetro, con pochi strappi veri, a cuneo, di misura diversa. Restituisce la trasparenza."""
    q = np.random.RandomState(seme); g, x = r.g_v, r.U; a = (g > .0008 + .0030 * r.n(.0035, 2, seme) * r.n(.03, 2, seme + 3)).astype(float); x0, x1 = x[r.g_v < .01].min() if (r.g_v < .01).any() else 0, r.W
    T = []
    for k in range(quanti):
        c = r.W * (k + .5 + q.uniform(-.34, .34)) / quanti; p = fondo * q.uniform(.35, 1.) ** 1.4; l = q.uniform(.0035, .0085) * (.6 + p / fondo); s = q.uniform(-.35, .35); T.append((c, s)); e = np.abs(x - c - s * g + .0009 * np.sin(g * 420 + k)) - l * np.clip(1 - g / p, 0, 1) ** .8 * (g < p); a = np.where((g < p) & (e < 0), 0, a)
    # fra uno strappo e l'altro il lembo è consumato in modo diverso: chi è più corto, chi finisce a punta di sbieco. Tutti pari parevano i tasti di un pianoforte
    T = [(-9, 0)] + sorted(T) + [(9, 0)]
    for (c0, s0), (c1, s1) in zip(T[:-1], T[1:]):
        dentro = (x >= c0 + s0 * g) & (x < c1 + s1 * g); u = np.clip((x - max(c0, x0)) / max(min(c1, x1) - max(c0, x0), .01), 0, 1); taglio = fondo * (q.uniform(0, .20) + q.uniform(.05, .34) * (u if q.rand() > .5 else 1 - u)) + .0022 * r.n(.006, 2, seme + 7); a = np.where(dentro & (g < taglio), 0, a)
    return a
def nastro_oro(d, r, q, alta, seme=1):
    """Fascia d'oro piatta in fondo al telo: un nastro tessuto, liscio, consumato a chiazze larghe, chiuso fra due righe incise. Niente intrecci né punte: da vicino parevano pizzo e pelo."""
    n, m = r.n(.045, 2, seme), r.n(.011, 3, seme + 1); f = liscio(alta, alta - .0010, q) * (q > -1); ri = np.maximum(np.clip(1.3 - np.abs(q - .0065) / .0011, 0, 1), np.clip(1.3 - np.abs(q - alta + .0070) / .0011, 0, 1)); sa = np.clip(1.3 - np.abs(q - alta + .0105) / .0007, 0, 1); co = np.clip(1 - np.abs(q - alta + .0024) / .0026, 0, 1); H = np.clip(.64 + .22 * (n - .5) + .10 * (m - .5) - .34 * ri - .20 * sa + .22 * co, 0, 1)
    k = oro(r, H, .0010, .64, .52, .45, .45); k['m'] = k['m'] * .55; k['c'] = k['c'] * np.array([1.06, .89, .63]) * (1.02 + .22 * n)[..., None]; k['c'] = k['c'] * (1 - .20 * liscio(.62, .80, r.n(.022, 3, seme + 5)))[..., None]; om = np.clip(sfoca(f, .0035 * r.ppm) * 1.3 - f, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - .5 * f) + f * (.0014 + H * .0010); return d
def telo(lati, fondo, disegno, strappi, col=STOFFA, col2=STOFFA2, r_=.018, centro=None):
    lati = lati if isinstance(lati, tuple) else (lati, lati)      # quanto è larga la banda d'oro sull'orlo di dentro e su quello di fuori
    def f(r):
        A = r.p.Amap; sx, dx = (A['uv'][..., 0] * A['lar'][..., 0], (1 - A['uv'][..., 0]) * A['lar'][..., 0]) if 'lar' in A else (r.U, r.W - r.U)      # quanto si è lontani dai due orli, misurato alla larghezza vera di quella riga
        # seta opaca: pieghe larghe e basse, niente lampi. Il raso viola nasceva dal contrasto fra canna e canna, non dalla tinta (quindicesimo giro)
        d = trama.cadute(tela(r, col, .0024, usura=.35, col2=col2, nuvole=.45), r, 1.0, .052); gr = d['c'] @ np.array([.25, .60, .15]); d['c'] = mix(d['c'], gr[..., None] * np.array([1., 1., 1.06]), .22 if col is STOFFA else 0); d = fregio(d, r, disegno, r_, 6, .0034)
        if centro:      # in cima, sotto lo scudetto, la seta cade in pieghe a V
            pi = np.sin((r.V + .95 * np.sqrt((r.U - r.W * .5) ** 2 + 2e-4)) / .074 * 2 * math.pi + 7.0 * r.n(.15, 2, 5) + 2.2 * r.n(.05, 2, 6)); d['c'] = d['c'] * (1 + .17 * pi * liscio(.55, .12, r.V / r.H))[..., None]; d = centro(d, r)
        def media(E, raggio): k = max(3, int(raggio * r.ppm)); m = np.pad(E, ((0, 0), (k, k)), mode='edge'); cs = np.cumsum(np.pad(m, ((0, 0), (1, 0))), 1); return (cs[:, 2 * k + 1:] - cs[:, :-2 * k - 1]) / (2 * k + 1)
        E = r.V + r.g_v; q = media(E, .016) - r.V      # quanto si sta sopra l'orlo: la fascia lo segue dritta, e gli strappi le passano attraverso
        d = nastro_oro(d, r, q, fondo * (.86 + .28 * r.n(.09, 2, 3)), 2)
        for s, l in ((sx, lati[0]), (dx, lati[1])):
            if l: d = gallone(d, r, np.where(q > fondo * .96, np.maximum(s - .0015, 0), 9), l, fiamme=False)
        d = finitura(d, r, '#0D080A', .5); a = strappi(r); lo = np.clip(sfoca(1 - a, .0022 * r.ppm) * 1.7, 0, 1) * a; d['c'] = mix(d['c'], hx('#1A120C'), lo * .7); d['m'] = d['m'] * (1 - lo); d['a'] = a; return stoffa(d)
    return f
def stemma(d, r):
    """Il ricamo della tavola: una palma di foglie d'oro che sale dal fondo, stretta e fitta, con due foglie che si aprono ai lati, un rombo sotto e tralci consumati lungo gli orli. Sta tutto fra metà telo e la banda: in cima resta seta."""
    f, v = r.foglio(), r.foglio(); lar = r.p.Amap['lar'][..., 0] if 'lar' in r.p.Amap else None; x, H = r.W * .5, r.H; s = r.W * .5 - .030      # s: mezza larghezza libera fra le due bande
    def foglia(p0, p1, largo, piega=0.0, nervo=True):
        p0, p1 = np.array(p0, float), np.array(p1, float); t = p1 - p0; L_ = np.linalg.norm(t); t /= L_; n = np.array([-t[1], t[0]]); k = np.linspace(0, 1, 26); asse = p0 + t * (k * L_)[:, None] + n * (piega * np.sin(k * math.pi) * L_)[:, None]; w = largo * np.sin(np.clip(k ** .72, 0, 1) * math.pi) ** .8
        f.area(np.vstack([asse + n * w[:, None], (asse - n * w[:, None])[::-1]]).tolist())
        if nervo: v.affusola(asse[3:20], .0024, .0010)
    y = H * .800
    foglia((x, y), (x, H * .520), s * .19); foglia((x, y - H * .030), (x, H * .620), s * .33)
    for q in (-1, 1):
        foglia((x + q * s * .06, y - H * .01), (x + q * s * .52, H * .585), s * .17, -q * .18); foglia((x + q * s * .10, y), (x + q * s * .90, H * .660), s * .18, -q * .24); foglia((x + q * s * .10, y + H * .004), (x + q * s * .84, H * .762), s * .13, -q * .10); foglia((x + q * s * .05, y + H * .012), (x + q * s * .50, H * .865), s * .12, q * .16)
        voluta(f, x + q * s * .62, H * .528, s * .19, 1.2, q, 1.3, .0060, 2.2); voluta(f, x + q * s * .74, H * .835, s * .15, -1.2, -q, 1.2, .0054, 1.6)
        f.affusola(curva2([(x + q * s * .97, H * .900), (x + q * s * .84, H * .800), (x + q * s * 1.0, H * .680), (x + q * s * .84, H * .560), (x + q * s * .97, H * .450), (x + q * s * .90, H * .380)], 50), .0066, .0018)
        for k_, y_ in enumerate((.44, .54, .63, .73)): foglia((x + q * s * .94, H * (y_ + .03)), (x + q * s * (.68 if k_ % 2 else .76), H * (y_ - .028)), s * .075, q * .12, False)
    foglia((x, H * .915), (x, H * .806), s * .17); f.tondo(x, H * .800, s * .11)
    for q, h in ((-.84, .085), (-.58, .050), (-.30, .075), (.26, .060), (.54, .085), (.82, .055)): foglia((x + q * s, H * (.965 - .15 * abs(q))), (x + q * s * .94, H * (.965 - .15 * abs(q) - h)), s * .11, .06, False)
    m = np.clip(f.mappa() - .75 * v.mappa(), 0, 1) * np.clip(r.n(.010, 3) * 4.4 - .55, 0, 1); return oro_su(d, r, m, .0018, '#C99E5C', metallo=.8, ruv=.54)
def rosso_pieno(f):
    """Le ombre del panno rosso restano rosse: la tinta delle serie riconosce la corda dal colore, e sul bruno faceva macchie."""
    def g(r): d = f(r); l = d['c'] @ np.array([.25, .60, .15]); k = hx(ROSSO); k = k / (k @ np.array([.25, .60, .15])); d['c'] = mix(d['c'], np.clip(l[..., None] * k, 0, 1), liscio(.30, .18, d['m'])); return d
    return g
S = trama.strappo; V_ = [([(.18, .92), (.24, .78), (.16, .64), (.24, .50)], 1), ([(.82, .92), (.76, .78), (.84, .64), (.76, .50)], -1)]
LATO = [([(.14, .84), (.34, .76), (.55, .84), (.78, .74), (.88, .60)], 1), ([(.18, .66), (.30, .52), (.20, .38)], -1), ([(.84, .50), (.74, .36), (.84, .22)], 1)]
pittura.MAT.update(pes_corazza=d_corazza, piastra_petto=d_petto, piastra_spalla=d_spalla, pes_cresta=d_cresta, pes_calza=d_calza, piastra_dorso=d_dorso, pes_drago=d_drago, pes_corno=d_corno, piastra_guardia=d_guardia, piastra_rombo=d_rombo, piastra_gamba=lambda r: (d_tibia if 'tibia' in r.p.nome else d_gamba)(r), pes_bavero=d_bavero, pes_cinghia=d_cinghia, pes_cuoio=d_cuoio, pes_borchia=d_borchia, piastra_scudetto=d_scudetto, pes_oro=rilievo(rilievi_p.fermaglio, .010, .58), pes_emblema=d_emblema_p, pes_fibbietta=rilievo(rilievi_p.fibbietta, .006, .60), pes_tracolla=d_tracolla, pes_giogo=d_tracolla, pes_belva=lambda r: rilievo(scultura.belva, .022, .62)(r),
    falda_pesa=falda(4, [([(.10, .56), (.28, .70), (.48, .64), (.68, .78), (.88, .62)], 1), ([(.86, .44), (.78, .30), (.86, .18)], -1)]), pes_strato=telo((.0150, 0), .052, LATO[:1], lambda r: squarci(r, 15, 6, .075)),
    pes_tabarro=telo((.0250, .0250), .096, [], lambda r: squarci(r, 2, 7, .140), centro=stemma), pes_dietroc=telo((.0270, .0270), .092, [], lambda r: squarci(r, 6, 7, .140), centro=stemma), pes_lato=telo((.0260, 0), .112, LATO, lambda r: squarci(r, 9, 8, .135)), pes_gonna=telo((.0240, 0), .112, LATO, lambda r: squarci(r, 21, 8, .135)), pes_striscia=rosso_pieno(telo(.0045, .012, [([(.5, .85), (.4, .6), (.6, .35)], 1)], lambda r: S(r, .05, 12, .003), ROSSO, '#431813', .010)))
