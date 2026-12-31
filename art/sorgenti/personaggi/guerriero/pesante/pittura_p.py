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
BLU, BLU2, STOFFA, STOFFA2, CUOIO, ROSSO = '#46506C', '#1F222F', '#40475C', '#232838', '#2A211E', '#6E2A22'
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
    largo = largo * 1.38 * (.62 + .76 * r.n(.050, 2) if bronzo else 1); b = r.g_b; l = r.g_l; H = np.maximum(np.clip(1 - ((b - .0030) / .0032) ** 2, 0, 1), .62 * np.clip(1 - ((b - largo + .0016) / .0016) ** 2, 0, 1)); g = np.clip(1.5 - np.abs(((l / .016) % 1) - .5 - .25 * np.sign(b - largo * .62) * 0) * 5, 0, 1) * liscio(.0055, .0064, b) * liscio(largo - .0022, largo - .0032, b); H = np.maximum(H, .66 - .05 * g + .10 * r.n(.006, 3))
    if not bronzo and np.max(largo) > .024: H = np.maximum(H, np.clip(.86 + .12 * np.exp(-((b - largo * .16) / .0030) ** 2), 0, 1) - .60 * np.exp(-((b - largo * .82) / .0010) ** 2) + .05 * r.n(.006, 3))      # l'orlo largo è una fascia piena con una riga incisa sola: le tacche, così grandi, parevano una pellicola
    if chiodi: H = np.maximum(H, 1.15 * np.sqrt(np.clip(1 - (((l / chiodi) % 1 - .5) * chiodi / .0036) ** 2 - ((b - largo * .60) / .0036) ** 2, 0, 1)))
    f = liscio(largo + .0003, largo - .0004, b); larga = not bronzo and np.max(largo) > .024; k = oro(r, H, alto, .56 if larga else .47, contr=.7 if larga else .95, arg=.4 if bronzo else .7 if larga else .9); k = brunisci(k, r) if bronzo else piena(k, H, r, .60); om = np.clip(1 - (b - largo) / .0075, 0, 1) * (b > largo); d['c'] = d['c'] * (1 - .62 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 + f * (.0022 + H * alto); return d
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
    d = smalto(r); b = r.g_b; k = np.clip(1.3 - np.abs(b - .0185) / .0012, 0, 1); d['h'] = d['h'] - k * .0010 + liscio(.0175, .0200, b) * .0010; d['c'] = d['c'] * (1 - .45 * k)[..., None]; n = r.p.nome      # niente filo sottile sul bisello: mescolato al blu diventava una riga bianca (diciassettesimo giro)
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
        # due volute grandi e grosse per parte, in rilievo: si leggono da sei metri e fra loro resta il blu (diciassettesimo giro)
        f = r.foglio(); [ramo(f, [(r.W * a, r.H * b_) for a, b_ in Q], .0088, 2, .036, .026, s_, .18, .86, False) for Q, s_ in (([(.965, .66), (.88, .40), (.78, .56), (.66, .30)], 1), ([(.035, .66), (.12, .40), (.22, .56), (.34, .30)], -1))]; d = oro_su(d, r, f.mappa(), .0052, '#A07438', metallo=.88, ruv=.44)
    else:
        f = r.foglio(); [ramo(f, [(r.W * a, r.H * b_) for a, b_ in Q], .0070, 3, .017, .009, s_, .14, .90, False) for Q, s_ in (([(.44, .52), (.32, .60), (.20, .50), (.07, .58)], 1), ([(.56, .52), (.68, .60), (.80, .50), (.93, .58)], -1))]; d = oro_su(d, r, f.mappa(), .0046, '#A07438', metallo=.88, ruv=.44)
        d['c'] = d['c'] * (1 - .74 * liscio(.46, .20, w))[..., None]      # sotto la lama di sopra è ombra
    d = orlo(chiude(d, r), r, .0176 - .0072 * liscio(.05, .45, u) if 'cupola' in n else .0150, .0040, .0); d['r'] = np.maximum(d['r'], .72 * np.clip(d['m'] * 2.5, 0, 1)); return d      # una fascia sola, senza righe: la piastra blu resta larga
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
def fianchi(d, r, tav, alto):
    """I fianchi di un rilievo alto restano in ombra: lì l'immagine si stira, e di lato l'oro faceva righe da legno segato (diciannovesimo giro)."""
    H, M = tavoletta(tav(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); y, x = np.gradient(sfoca(H, .0007 * r.ppm)); q = np.maximum(liscio(1.8, 3.6, np.hypot(x, y) * r.ppm * alto), 1 - liscio(.75, .97, sfoca(M.astype(float), .0009 * r.ppm))); d['c'] = d['c'] * (1 - .80 * q)[..., None]; return d
def rilievo(tav, alto, base=.56): return lambda r: oro(r, tavoletta(tav(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0], alto, base, .34, .85, 1.0)
def d_drago(r):
    """Oro pieno con gli incavi neri; in fondo alle fauci e nelle orbite rosso scuro, occhi di brace spenta."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H = tavoletta(rilievi_p.testa(), U, W)[0]; d = incava(rilievo(rilievi_p.testa, .034, .60)(r), H, r, .88, .0026, .0085); x, y = np.abs(U * 2 - 1), W * 2 - 1; bo = liscio(1.0, .8, np.hypot(x / .42, (y - .47) / .24)) * liscio(.30, .16, tavoletta(rilievi_p.testa(), U, W)[0]); d['c'] = mix(d['c'], hx('#3A0D08'), bo * .85); d['m'] = d['m'] * (1 - .7 * bo); oc = liscio(1.0, .7, np.hypot((x - .255) / .075, (y + .085) / .042)); d['c'] = mix(d['c'], hx('#8E2412'), oc * .8); L = d['c'].mean(-1); d['c'] = d['c'] * np.minimum(1, .72 / np.maximum(L, 1e-3))[..., None]; return d      # l'oro è quello del diciottesimo giro: scurito tutto per togliere il teschio, il muso era diventato nero (chiusura del diciannovesimo)
def d_emblema_p(r):
    """Il drago della schiena: oro vecchio più chiaro di prima sulle squame, nero negli incavi."""
    D = rilievi_p.drago(); H = tavoletta(D, r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1])[0]; d = incava(rilievo(rilievi_p.drago, .028, .55)(r), H, r, .95); d['c'] = d['c'] * .90; d = fianchi(d, r, rilievi_p.drago, .028); return pittura.aperture(d, r, D, '#4C0B13', .34)
def d_corno(r):
    """Le corna e gli anelli: lo stesso oro dell'orlo delle piastre, lisce, con le costole per il lungo e l'ombra solo alla radice."""
    v = r.V / r.H; lama = 'spina' in r.p.nome; q = np.abs(np.sin(r.U / r.W * (3 if lama else 2) * math.pi)); H = np.clip(.78 + .16 * q + .14 * liscio(.4, 1, v) + .08 * (r.n(.010, 3) - .5), 0, 1); d = oro(r, H, .0020, .74 + .10 * v, .40, .55, .5); d['c'] = d['c'] * (1 - .35 * liscio(.12, .0, v) * lama)[..., None]; return d
def d_guardia(r):
    """Ala dell'avambraccio: il muso e le costole d'oro, il fondo di smalto blu."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, M = tavoletta(rilievi_p.guardia(), U, W); k = oro(r, H, .016, .52, .34, .85, 1.0); f = liscio(.05, .10, H); d = smalto(r); om = np.clip(sfoca(f, .0035 * r.ppm) - f, 0, 1); d['c'] = d['c'] * (1 - .8 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - f) + H * .016; return orlo(d, r, .0056, .0024, 0, True)
def d_rombo(r):
    """Ginocchiera di ferro grigio scuro: ogni faccia ha la sua luce, gli spigoli sono lucidati dall'uso; le due V sotto sono di smalto notte con l'orlo d'oro. La luce delle facce è anche dipinta, così si legge in bassa e da sei metri (diciannovesimo giro)."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; D = rilievi_p.ginocchio(); t = lambda k: tavoletta(dict(h=D[k], m=D['m']), U, W)[0]; H, fa, sp, au, so = t('h'), t('faccia'), t('spigolo'), t('oro'), t('sopra'); a, b = r.n(.022, 3), r.n(.005, 3)
    k = (.94 + .16 * (a - .5) + .14 * (b - .5)) * fa; sg = trama.graffi(r.h, r.w, int(r.W * r.H * 7000), .022 * r.ppm, s=5); c = hx('#3F4249') * k[..., None]; c = mix(c, hx('#8D9198'), sg * .22); f = dict(c=c, h=(b - .5) * .0005 - sg * .0002, r=np.clip(.46 + .16 * a, 0, 1), m=np.full(H.shape, .50))
    sm = smalto(r); sm['c'] = sm['c'] * (.95 * fa)[..., None]; d = su(sm, f, so); om = np.clip(sfoca(so, .0035 * r.ppm) * 1.5 - so, 0, 1) * (1 - so); d['c'] = d['c'] * (1 - .65 * om)[..., None]
    q = sp * np.clip(.10 + 1.5 * r.n(.009, 3), 0, 1); d['c'] = mix(d['c'], hx('#A3A6AB'), q * .80); d['r'] = d['r'] * (1 - .25 * q)
    g = piena(oro(r, np.clip(.45 + .55 * H, 0, 1), .006, .60, .38, .6, .5), np.clip(.5 + .6 * H, 0, 1), r, .6); om = np.clip(sfoca(au, .0025 * r.ppm) * 1.4 - au, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; d = su(d, g, au); d['h'] = H * .012; return d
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
        d = fregio(d, r, ricamo, .0190, 6, .0038); om = r.g_b.copy(); r.g_b = np.where(v < .06, .05, r.g_b); d = orlo(chiude(d, r), r, .0176, .0036, 0); r.g_b = om; return d
    return f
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
ORO_FILO = '#B98236'      # l'oro dei teli: caldo e pieno. Chiaro (#C99E5C) al sole diventava bianco (diciassettesimo giro)
def piena(k, H, r, quanto=.68, tinta='#91672F'):
    """Oro di fascia: una tinta sola, calda, con le macchie appena accennate. Il metallo a chiazze degli spallacci, steso su dieci centimetri di stoffa, pareva pelo di leopardo."""
    k['c'] = mix(k['c'], hx(tinta) * (.60 + .46 * H + .22 * (r.n(.030, 2, 21) - .5))[..., None], quanto); return k
def nastro_oro(d, r, q, alta, seme=1):
    """La fascia d'oro in fondo al telo, come sulla tavola: piena, alta, consumata. Il bordo di sopra è mangiato e lascia vedere il blu, quello di sotto segue gli strappi. È metallo battuto su stoffa: prende le ombre delle pieghe che ha sotto, se no sembrava un cartone incollato (diciottesimo giro)."""
    n, m, g = r.n(.050, 2, seme), r.n(.016, 3, seme + 5), r.n(.005, 3, seme + 9); alta = alta * (.84 + .30 * n); t = np.clip(q / alta, -1, 2); to = lambda a, w: np.sqrt(np.clip(1 - ((t - a) / w) ** 2, 0, 1)); buchi = liscio(.72, .80, m + .34 * (t - .85) + .16 * (g - .5))
    f = liscio(1.0, .96, t + .10 * (g - .5)) * (q > -1) * (1 - .80 * buchi * liscio(.30, .55, t)); H = np.clip(.90 + .10 * to(.07, .07) + .08 * to(.90, .05) - .26 * to(.80, .022) - .22 * to(.19, .022) + .13 * (m - .5) + .10 * (g - .5), 0, 1)
    ombra = d['c'].mean(-1); ombra = np.clip(ombra / (np.median(ombra) + 1e-6), .45, 1.15); k = piena(oro(r, H, .0026, .66, .40, .75, .4), H, r); k['c'] = k['c'] * (.84 + .28 * n)[..., None] * (.25 + .75 * ombra)[..., None]; k['c'] = k['c'] * (1 - .22 * liscio(.60, .76, r.n(.022, 3, seme + 2)))[..., None]
    om = np.clip(sfoca(f, .0040 * r.ppm) * 1.4 - f, 0, 1); d['c'] = d['c'] * (1 - .50 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - .25 * f) + f * (.0014 + H * .0024); return d
def pieghe_lunghe(d, r, seme, forza):
    """Tre pieghe che scendono dalla vita e si aprono, ognuna con la cresta e da un lato solo la sua ombra."""
    A = r.p.Amap; u = A['uv'][..., 0] if 'uv' in A else r.U / r.W; la = A['lar'][..., 0] if 'lar' in A else np.full_like(u, r.W); v = np.clip(r.V / r.H, 0, 1); q = np.random.RandomState(seme); H = np.zeros_like(u); B = np.zeros_like(u); x = (u - .5) * la
    def piega(e, w, a): nonlocal H, B; H = np.maximum(H, a * np.exp(-(e / w) ** 2)); B = np.maximum(B, a * np.exp(-((e - 1.5 * w) / (1.25 * w)) ** 2))      # la cresta e, da un lato solo, la sua ombra
    L = [(.16, .20, .012, .85), (.50, .46, .022, 1.0), (.84, .80, .015, .65)]
    for c0, c1, w, a in L: c0, c1 = c0 + q.uniform(-.04, .04), c1 + q.uniform(-.05, .05); c = c0 + (c1 - c0) * v ** .8; piega((u - c) * la + .006 * np.sin(5 * v + 9 * c0), w * (.55 + 1.5 * v), a * liscio(.0, .10, v) * (1 - .55 * liscio(.45, 1.0, v)))
    H = sfoca(H, .0016 * r.ppm); B = sfoca(B, .0020 * r.ppm); d['c'] = d['c'] * (1 - .50 * forza * B * (1 - H) + .16 * forza * H)[..., None]; d['h'] = d['h'] + forza * .0085 * H; return d
def pieghe(d, r, seme=1, forza=1.0, scollo=0.0, passo=.030):
    """Le pieghe del panno sono FORMA: creste strette che scendono dalla cintura e muoiono presto (rilievi_p.solchi, le stesse che piegano la maglia). Il colore non le schiarisce: prima lo faceva, e il telo era diventato raso azzurro. In fondo alla piega c'è solo un filo d'ombra (diciannovesimo giro). Le falde di lato (scollo 0) tengono invece le tre pieghe lunghe del diciottesimo giro: senza, erano lastre."""
    if not scollo: return pieghe_lunghe(d, r, seme, forza)
    A = r.p.Amap; u = A['uv'][..., 0] if 'uv' in A else r.U / r.W; v = A['uv'][..., 1] if 'uv' in A else np.clip(r.V / r.H, 0, 1); la = A['lar'][..., 0] if 'lar' in A else np.full_like(u, r.W)
    H = rilievi_p.solchi(u, v, la, 'v' if scollo else 'l', seme); B = np.clip(sfoca(H, .0055 * r.ppm) - H, 0, 1); d['c'] = d['c'] * (1 - .55 * forza * B)[..., None]; d['h'] = d['h'] + forza * .0050 * sfoca(H, .0006 * r.ppm); return d
def riccio(f, p, a, ro, verso, sp, giri=1.55):
    """Un ricciolo che esce dallo stelo seguendone la direzione a e si stringe su sé stesso, con la goccia in fondo."""
    n = 46; th = a; P = [np.array(p, float)]; t = np.linspace(0, 1, n); R_ = ro * (1.35 - 1.16 * t ** .75)
    for i in range(n - 1): th += verso * giri * 2 * math.pi / n; P.append(P[-1] + np.array([math.cos(th), math.sin(th)]) * R_[i] * giri * 2 * math.pi / n)
    f.affusola(np.array(P), sp, sp * .62); f.tondo(*P[-1], sp * .85)
def ramo(f, P, sp, n, r0, r1, lato=1, da=.10, a=.97, foglie=True):
    """Uno stelo sottile con i riccioli da una parte e dall'altra, via via più piccoli e più radi: in basso fitto, in alto quasi solo il filo."""
    C = curva2(P, 120); T = np.gradient(C, axis=0); f.affusola(C, sp * 1.25, sp * .45)
    for i in range(n):
        t = da + (a - da) * ((i + .3) / n) ** .86; k = int(t * 118); s = lato * (1 if i % 2 else -1); w = 1 - t; ro = r1 + (r0 - r1) * w; th = math.atan2(T[k][1], T[k][0]); riccio(f, C[k], th - s * .25, ro, s, sp * (.62 + .34 * w))
        if foglie and t < .72: b = C[min(k + 4, 118)]; g = th - s * 1.0; m = np.array([math.cos(g), math.sin(g)]); f.affusola(curva2([b, b + m * ro * .7, b + m * ro * 1.35 + T[k] / (np.linalg.norm(T[k]) + 1e-9) * ro * .7], 12), sp * 1.5, sp * .3)
def posa_oro(d, r, m, alto, seme=3):
    """Il filo d'oro sulla seta: ombra stretta attorno, che lo stacca dal blu, e consumo che cresce verso l'alto."""
    v = np.clip(r.V / r.H, 0, 1); us = np.clip(r.n(.011, 3, seme) * 4.6 - .35 - 1.5 * liscio(alto + .30, alto, v), 0, 1); m = m * us; om = np.clip(sfoca(m, .0032 * r.ppm) * 2.0, 0, 1) * (1 - m); d['c'] = d['c'] * (1 - .52 * om)[..., None]; return oro_su(d, r, m, .0020, ORO_FILO, metallo=.86, ruv=.46)
def filigrana_dietro(d, r):
    """Dietro: due steli specchiati che si aprono a lira, uno in mezzo che finisce a bocciolo, e i tralci lungo gli orli che si diradano."""
    f = r.foglio(); x, H, s = r.W * .5, r.H, r.W * .5 - .016; f.affusola(curva2([(x, H * .95), (x, H * .80), (x, H * .56)], 30), .0046, .0016)
    for y, l in ((.555, .040), (.60, .030), (.66, .026)): [f.affusola(curva2([(x, H * (y + .03)), (x + q * s * .13, H * y), (x + q * s * .04, H * (y - l))], 14), .0044, .0008) for q in (-1, 1)]
    for q in (-1, 1):
        g = -q; ramo(f, [(x, H * .93), (x + q * s * .42, H * .855), (x + q * s * .50, H * .775), (x + q * s * .20, H * .70), (x + q * s * .16, H * .63)], .0056, 5, s * .235, s * .120, g); ramo(f, [(x + q * s * .08, H * .955), (x + q * s * .30, H * .925), (x + q * s * .26, H * .87)], .0050, 2, s * .15, s * .10, -g)
        ramo(f, [(x + q * s * .30, H * .90), (x + q * s * .80, H * .845), (x + q * s * .74, H * .72), (x + q * s * .90, H * .59), (x + q * s * .80, H * .46), (x + q * s * .90, H * .33)], .0050, 7, s * .200, s * .080, -g)
    return posa_oro(d, r, f.mappa(), .36, 3)
def filigrana_davanti(d, r):
    """Davanti: in fondo una rete di losanghe a filo doppio, sopra un cespo di volute che non è specchiato al millimetro, un tralcio solo che sale a destra."""
    f = r.foglio(); x, H, s = r.W * .5, r.H, r.W * .5 - .016; a, b = s * .50, H * .052
    for j in range(3):
        for i in range(-2, 3):
            cx, cy = x + (i + .5 * (j % 2)) * a, H * .93 - j * b
            if abs(cx - x) > s * 1.05 or (j == 2 and abs(i) > 1): continue
            f.affusola([(cx, cy - b), (cx + a / 2, cy), (cx, cy + b)], .0042, .0042); f.affusola([(cx, cy - b), (cx - a / 2, cy), (cx, cy + b)], .0042, .0042); f.tondo(cx, cy, .0036)
    f.affusola(curva2([(x, H * .80), (x + s * .03, H * .68), (x - s * .02, H * .53)], 30), .0046, .0014)
    for q, k in ((-1, 1.0), (1, .93)):
        ramo(f, [(x + q * s * .04, H * .83), (x + q * s * .46, H * .775), (x + q * s * .40, H * .69), (x + q * s * .12, H * (.62 * k + .04)), (x + q * s * .20, H * (.55 * k + .03))], .0056, 4, s * .230, s * .115, -q)
    ramo(f, [(x + s * .55, H * .82), (x + s * .88, H * .74), (x + s * .78, H * .61), (x + s * .92, H * .48), (x + s * .84, H * .34)], .0050, 5, s * .195, s * .080, 1); ramo(f, [(x - s * .60, H * .82), (x - s * .90, H * .73), (x - s * .80, H * .63), (x - s * .92, H * .55)], .0050, 3, s * .185, s * .090, -1)
    return posa_oro(d, r, f.mappa(), .36, 8)
def filigrana_lato(seme):
    """I teli di lato: un ramo grande che sale lungo la fascia di dentro e due più piccoli, sempre più bassi. Una fila di rametti uguali sull'orlo pareva una carta da parati (diciottesimo giro)."""
    def g(d, r):
        f = r.foglio(); q = np.random.RandomState(seme); A = r.p.Amap; la = A['lar'][..., 0] if 'lar' in A else np.full(r.U.shape, r.W)
        for uu, al, ro, n, s in ((.24, .36, .024, 5, 1), (.44, .20, .018, 3, -1), (.74, .13, .014, 2, 1)):
            uu += q.uniform(-.03, .03); j = min(r.U.shape[1] - 1, int(uu * r.U.shape[1])); giu = min((r.V + r.g_v)[r.V.shape[0] // 2, j], r.H) - .080; L = np.interp(giu, r.V[:, 0], np.max(la, 1)); x = r.W * .5 + (uu - .5) * L; h = r.H * al; Lsu = np.interp(giu - h, r.V[:, 0], np.max(la, 1)); x1 = r.W * .5 + (uu - .5) * Lsu; o = ro * .9; ramo(f, [(x, giu), (x + s * o + (x1 - x) * .3, giu - h * .30), (x - s * o * .7 + (x1 - x) * .62, giu - h * .62), (x1 + s * o * .4, giu - h)], .0054, n, ro, ro * .50, s)
        return posa_oro(d, r, f.mappa(), .52, seme)
    return g
def fodera(r):
    """Il secondo telo: panno blu notte, unito, strappato a lingue; niente oro."""
    d = pieghe(tela(r, '#1F2534', .0024, usura=0, col2=None, nuvole=0), r, 7, .8, 0, .034); d = finitura(d, r, '#07070B', .5); a = squarci(r, 17, max(4, int(r.W / .040)), .10); lo = np.clip(sfoca(1 - a, .0022 * r.ppm) * 1.7, 0, 1) * a; d['c'] = d['c'] * (1 - .55 * lo)[..., None]; d['a'] = a; return stoffa(d)
def d_fiocco(r):
    """Nappa di seta: fili dritti cremisi, più scuri nelle gole, le punte d'oro consumate."""
    p = .0042; k = r.U / p + .35 * np.sin(r.V * 60); H = np.abs(np.sin(k * math.pi)); n = r.n(.010, 3); d = tela(r, '#4B1215', .0016, usura=0, col2=None, nuvole=0); d['c'] = d['c'] * (.42 + .70 * H + .16 * n)[..., None]; d['h'] = d['h'] + H * .0020
    if 'nappa_f' in r.p.nome: d = oro_su(d, r, liscio(.86, .90, r.V / r.H + .05 * (H - .5)) * np.clip(n * 4 - .7, 0, 1), .0006, ORO_FILO, metallo=.8, ruv=.5)
    d['r'] = np.full(H.shape, .82) - .2 * np.clip(d['m'], 0, 1); return finitura(d, r, '#120506', .5, forza=.5)
def telo(lati, fondo, disegno, strappi, col=STOFFA, col2=STOFFA2, r_=.018, centro=None, seme=1, passo=.030, scollo=0.0, tono=1.0):
    lati = lati if isinstance(lati, tuple) else (lati, lati)      # quanto è larga la banda d'oro sull'orlo di dentro e su quello di fuori
    def f(r):
        A = r.p.Amap; sx, dx = (A['uv'][..., 0] * A['lar'][..., 0], (1 - A['uv'][..., 0]) * A['lar'][..., 0]) if 'lar' in A else (r.U, r.W - r.U)      # quanto si è lontani dai due orli, misurato alla larghezza vera di quella riga
        # seta opaca, una tinta sola: le nuvole di chiaro e scuro parevano macchie. Il chiaroscuro lo fanno le pieghe (diciassettesimo giro)
        d = pieghe(tela(r, col, .0024, usura=0, col2=None, nuvole=0), r, seme, 1.0, scollo, passo); d['c'] = d['c'] * tono      # il telo davanti prende il sole in pieno: un filo più scuro, e sta con il petto
        if disegno: d = fregio(d, r, disegno, r_, 6, .0034)
        if centro: d = centro(d, r)
        def media(E, raggio): k = max(3, int(raggio * r.ppm)); m = np.pad(E, ((0, 0), (k, k)), mode='edge'); cs = np.cumsum(np.pad(m, ((0, 0), (1, 0))), 1); return (cs[:, 2 * k + 1:] - cs[:, :-2 * k - 1]) / (2 * k + 1)
        a = strappi(r); dentro = (a > .5) & (r.V > r.H * .3); giu = np.where(dentro.any(0), r.V[-1 - np.argmax(dentro[::-1], 0), np.arange(a.shape[1])], np.nan); giu = np.interp(np.arange(len(giu)), np.where(~np.isnan(giu))[0], giu[~np.isnan(giu)]); k_ = max(3, int(.013 * r.ppm)) | 1; giu = np.median(np.lib.stride_tricks.sliding_window_view(np.pad(giu, k_ // 2, mode='edge'), k_), 1); q = media(np.broadcast_to(giu, a.shape), .005) - r.V      # quanto si sta sopra l'orlo vero, quello strappato: il filo d'oro segue ogni lembo e i tagli stretti gli passano attraverso
        if fondo: d = nastro_oro(d, r, q, fondo, seme)
        for s, l in ((sx, lati[0]), (dx, lati[1])):
            if l: d = nastro_lato(d, r, np.where(q > fondo * .96, np.maximum(s - .0010, 0), 9), l)
        d = finitura(d, r, '#0D080A', .5); lo = np.clip(sfoca(1 - a, .0022 * r.ppm) * 1.7, 0, 1) * a; d['c'] = mix(d['c'], hx('#1A120C'), lo * .7); d['m'] = d['m'] * (1 - lo); d['a'] = a; return stoffa(d)
    return f
def nastro_lato(d, r, q, alta):
    """L'orlo di lato: una fascia d'oro piena e consumata, col cordone fuori e un filo inciso dentro."""
    l = r.V; n, m = r.n(.030, 3, 9), r.n(.012, 3, 4); t = q / alta; to = lambda a, w: np.sqrt(np.clip(1 - ((t - a) / w) ** 2, 0, 1)); H = np.clip(.88 + .12 * to(.13, .13) + .08 * to(.91, .08) - .26 * to(.76, .05) + .18 * (m - .5) + .14 * (n - .5), 0, 1); f = liscio(1.0, .95, t + .12 * (m - .5)) * (1 - .75 * liscio(.78, .86, m + .10 * t))
    k = piena(oro(r, H, .0022, .64, .40, .75, .4), H, r); k['c'] = k['c'] * (.84 + .28 * n)[..., None]; om = np.clip(sfoca(f, .0034 * r.ppm) * 1.4 - f, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - .4 * f) + f * (.0014 + H * .0020); return d
def rosso_pieno(f):
    """Le ombre del panno rosso restano rosse: la tinta delle serie riconosce la corda dal colore, e sul bruno faceva macchie."""
    def g(r): d = f(r); l = d['c'] @ np.array([.25, .60, .15]); k = hx(ROSSO); k = k / (k @ np.array([.25, .60, .15])); d['c'] = mix(d['c'], np.clip(l[..., None] * k, 0, 1), liscio(.30, .18, d['m'])); return d
    return g
S = trama.strappo; V_ = [([(.18, .92), (.24, .78), (.16, .64), (.24, .50)], 1), ([(.82, .92), (.76, .78), (.84, .64), (.76, .50)], -1)]
LATO = [([(.14, .84), (.34, .76), (.55, .84), (.78, .74), (.88, .60)], 1), ([(.18, .66), (.30, .52), (.20, .38)], -1), ([(.84, .50), (.74, .36), (.84, .22)], 1)]
pittura.MAT.update(pes_corazza=d_corazza, piastra_petto=d_petto, piastra_spalla=d_spalla, pes_cresta=d_cresta, pes_calza=d_calza, piastra_dorso=d_dorso, pes_drago=d_drago, pes_corno=d_corno, piastra_guardia=d_guardia, piastra_rombo=d_rombo, piastra_gamba=lambda r: (d_tibia if 'tibia' in r.p.nome else d_gamba)(r), pes_bavero=d_bavero, pes_cinghia=d_cinghia, pes_cuoio=d_cuoio, pes_borchia=d_borchia, piastra_scudetto=d_scudetto, pes_oro=rilievo(rilievi_p.fermaglio, .010, .58), pes_emblema=d_emblema_p, pes_fibbietta=rilievo(rilievi_p.fibbietta, .006, .60), pes_tracolla=d_tracolla, pes_giogo=d_tracolla, pes_belva=lambda r: rilievo(scultura.belva, .022, .62)(r),
    falda_pesa=falda(4, [([(.10, .56), (.28, .70), (.48, .64), (.68, .78), (.88, .62)], 1), ([(.86, .44), (.78, .30), (.86, .18)], -1)]), pes_strato=telo((.0140, 0), 0, [], lambda r: squarci(r, 15, 6, .085), seme=11),
    pes_tabarro=telo((.0215, .0215), .044, [], lambda r: squarci(r, 2, 6, .105), centro=filigrana_davanti, seme=3, scollo=1.0, tono=.84), pes_dietroc=telo((.0230, .0230), .048, [], lambda r: squarci(r, 6, 6, .105), centro=filigrana_dietro, seme=5, scollo=1.0), pes_lato=telo((.0210, 0), .058, [], lambda r: squarci(r, 9, 5, .100), centro=filigrana_lato(9), seme=7), pes_gonna=telo((.0200, 0), .057, [], lambda r: squarci(r, 21, 5, .100), centro=filigrana_lato(21), seme=9), pes_fodera=fodera, pes_fiocco=d_fiocco, pes_striscia=rosso_pieno(telo(.0045, .012, [([(.5, .85), (.4, .6), (.6, .35)], 1)], lambda r: S(r, .05, 12, .003), '#5E1A1C', '#3A1414', .010)))
