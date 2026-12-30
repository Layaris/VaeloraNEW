"""Pittura del Guerriero, tutta nostra: per ogni pezzo una funzione che parte dai materiali di trama.py e dai rilievi di scultura.py.
Le immagini di riferimento servono solo a guardare e misurare: qui dentro non entra neanche un loro pixel."""
import math, functools
import numpy as np
from PIL import Image
import trama, scultura, disegni
from trama import hx, mix, tela, cuoio, ferro, oro_su, cucitura, spigolo, borchie, fascia, pelle, fila, rumore, voluta, ramo, Foglio, sfoca, ridim, lum
from geo import liscio, interp, norm
# bronzo antico: nero di sporco in fondo, bruno sul corpo, ottone spento sui pieni; l'argento consumato è a parte e sta solo sugli spigoli vivi
RAMPE = dict(ottone=('#0C0806', '#2B1E15', '#54402D', '#8A6E50'), oro=('#0C0704', '#2E1D11', '#5E432A', '#8A6843'), bronzo=('#0B0705', '#271A11', '#4E3926', '#77593C'), ferro=('#0B0806', '#241C17', '#42372F', '#6E6054'), belva=('#070504', '#211812', '#523F2B', '#8C6F4A'), nero=('#070606', '#151210', '#29241F', '#5A5148'))
ARGENTO = dict(ottone='#D2B88E', oro='#D9C39C', bronzo='#D2BF9F', ferro='#B9AFA2', belva='#CFB486', nero='#A79C8E')
def rampa(t, nome): X = [0, .34, .70, 1]; P = [hx(k) for k in RAMPE[nome]]; return np.stack([np.interp(t, X, [q[i] for q in P]) for i in range(3)], -1)
def consumo(h, r, largo=.0011):
    """Dove la mano consuma e dove si ferma lo sporco: spigoli vivi e incavi letti dalla curvatura del rilievo (metri), da 0 a 1."""
    a = sfoca(h, .45 * largo * r.ppm); e = a - sfoca(a, 1.6 * largo * r.ppm); b = a - sfoca(a, 5.5 * largo * r.ppm); n = lambda q: q / max(np.percentile(np.abs(q), 96), 2.2e-4); e, b = n(e), n(b)
    return np.clip(e * .9 + b * .25 - .22, 0, 1), np.clip(-e * .55 - b * .75 - .12, 0, 1)
def su(d, k, f):
    """Posa il materiale k sopra d dove f = 1."""
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    return d
def finitura(d, r, sporco='#140D09', chiaro=1.0, scala=.0011, forza=1.0):
    """Vita del materiale: polvere e scuro nei solchi, spigoli lucidati dall'uso. Legge il rilievo, non inventa luce."""
    h = d['h']; a = (sfoca(h, .0010 * r.ppm) - sfoca(h, .0065 * r.ppm)) / scala; b = (sfoca(h, .003 * r.ppm) - sfoca(h, .022 * r.ppm)) / (scala * 1.8); giu, sopra = np.clip(-a * .8 - b * .5, 0, 1) * forza, np.clip(a * .9 + b * .3 - .10, 0, 1) * forza
    d['c'] = mix(d['c'], hx(sporco), giu * .62); d['c'] = d['c'] * (1 + .55 * chiaro * sopra[..., None]) + .035 * chiaro * sopra[..., None]; d['r'] = np.clip(d['r'] + .16 * giu - .10 * sopra, .3, 1); return d
def tavoletta(d, U, W):
    """Legge un rilievo di scultura.py: U e W da 0 a 1."""
    h, m = d['h'], d['m']; X, Y = np.clip(U, 0, 1) * (h.shape[1] - 1.01), np.clip(W, 0, 1) * (h.shape[0] - 1.01); a, b = X.astype(int), Y.astype(int); fx, fy = X - a, Y - b; q = lambda k: k[b, a] * (1 - fx) * (1 - fy) + k[b, a + 1] * fx * (1 - fy) + k[b + 1, a] * (1 - fx) * fy + k[b + 1, a + 1] * fx * fy; return q(h), q(m)
def metallo(r, H, alto, nome='oro', base=.5, met=.55, ruv=.50, contr=1.0, arg=1.0, mac=1.0):
    """Metallo antico: il colore segue l'altezza del rilievo (scuro in fondo, caldo in cima), con macchie e graffi. mac: quanto sono forti le chiazze scure."""
    f, g, q = r.n(.0040, 3), r.n(.030, 3), r.n(.011, 4); s1, s2 = .010 * r.ppm, .035 * r.ppm; de = (H - sfoca(H, s1)) * 5.5 + (H - sfoca(H, s2)) * 2.4; h = H * alto + ((f - .5) * .00022 + (q - .5) * .0005) * mac; su_, giu = consumo(h, r)
    sg = trama.graffi(r.h, r.w, int(r.W * r.H * 12000), .02 * r.ppm, s=int(r.w) + 5); t = np.clip(base + de * contr + (f - .5) * .20 + ((g - .5) * .30 + (q - .5) * .25) * mac, 0, 1); us = np.clip(su_ * 1.25 * np.clip(q * 2.6 - .55, .10, 1) + sg * .22 * t, 0, 1) * arg; sp = np.clip(giu * 1.1 + np.clip(.42 - g, 0, 1) * .9 * mac * (1 - su_), 0, 1)
    c = mix(rampa(t, nome), hx('#0B0705'), sp * .80); c = mix(c, hx(ARGENTO[nome]), us * .80); return dict(c=c, h=h - sg * .00010, r=np.clip(ruv + .22 * sp - .16 * us + .14 * (f - .5) + .10 * (g - .5), .30, .95), m=np.clip(met * (1.05 - .75 * sp) + .25 * us, 0, 1))

# ---------------------------------------------------------------- pelle, volto, occhi
def vene(d, r, q): d['h'] = d['h'] + sfoca(q, .0022 * r.ppm) * .0009; d['c'] = d['c'] * mix(np.ones(3), np.array([.96, .98, 1.0]), sfoca(q, .0022 * r.ppm) * .7); return d
def d_braccio(r):
    import braccia
    T, A = r.p.Amap['arto'][..., 0], r.p.Amap['arto'][..., 1]; d = pelle(r, vene=0); d['c'] = mix(d['c'], d['c'].mean((0, 1)), .72); st = 2; ss = lambda x: ridim(x, r.h, r.w, Image.BILINEAR); T2, A2 = T[::st, ::st], A[::st, ::st]; M = ss(braccia.muscoli(T2, A2, 1.4)); d['h'] = d['h'] + sfoca(ss(braccia.dettaglio(T2, A2, 1.0)), .0026 * r.ppm) * .50      # solo il dettaglio che la rete non ha
    # le ombre fra un muscolo e l'altro: larghe quanto il muscolo, brune e non arancioni; niente vene (nono giro)
    l = lambda m: m * r.ppm; cav = np.clip((sfoca(M, l(.009)) - sfoca(M, l(.0018))) / .0032, 0, 1); lar = np.clip((sfoca(M, l(.006)) - sfoca(M, l(.030))) / .0060, -1, 1); d['c'] = d['c'] * mix(np.ones(3), np.array([.69, .625, .56]), np.clip(sfoca(cav, l(.0040)) * .60 + np.clip(-lar, 0, 1) * .22, 0, 1)) * (1 + .08 * np.clip(lar, 0, 1))[..., None]; d['r'] = d['r'] - .08 * np.clip(lar, 0, 1)
    return d
def sotto_mandibola(x, y, z):
    """Quanto un punto sta all'ombra della mandibola (0-1): uguale per il volto e per il collo, così l'ombra continua senza stacco."""
    ax = np.abs(x); sm = interp(ax, [0, .021, .0305, .039, .050, .062, .071, .078], [1.6095, 1.6110, 1.6195, 1.6330, 1.6450, 1.6590, 1.6800, 1.7050]) - z
    return sm, liscio(-.0040, .0110, sm) * np.exp(-(np.maximum(sm - .010, 0) / .045) ** 2) * liscio(1.520, 1.575, z) * liscio(.035, -.01, y) * liscio(.086, .060, ax)
def d_scollo(r):
    d = pelle(r); x, y, z = np.abs(r.P[..., 0]), r.P[..., 1], r.P[..., 2]; av = liscio(.0, -.05, y); q = lambda e, w: np.exp(-(e / w) ** 2)
    st = q(x, .0055) * liscio(1.500, 1.480, z) * liscio(1.30, 1.36, z); cl = q(z - 1.520 - .10 * x - .35 * np.clip(x - .055, 0, 1), .0065) * liscio(.012, .022, x) * liscio(.135, .10, x); fo = q(np.hypot(x / .015, (z - 1.522) / .012), 1); scm = q(x - np.interp(z, [1.525, 1.60], [.014, .052]), .0055) * liscio(1.525, 1.535, z) * liscio(1.625, 1.60, z); pet = q(z - 1.360 - .6 * np.clip(x - .02, 0, 1) ** 1.5, .010) * liscio(.02, .04, x)
    import volto; Q = volto.disfa(r.P, r.ctx.testa0); qx, qz = volto.allarga(Q[..., 0], Q[..., 1], Q[..., 2]); om = .34 * sotto_mandibola(qx, Q[..., 1], qz)[1]; d['c'] = d['c'] * np.stack([1 - .80 * om, 1 - om, 1 - 1.06 * om], -1)
    h = av * (cl * .0040 + scm * .0032 - st * .0042 - fo * .0045 - pet * .003); d['h'] = d['h'] + h; cav = np.clip(st + fo + pet, 0, 1) * av; d['c'] = d['c'] * mix(np.ones(3), np.array([.86, .76, .70]), cav * .6); d['c'] = d['c'] * (1 + .05 * (cl + scm) * av)[..., None]; return d
def d_mano(r):
    from vestiti import guanto
    d = pelle(r); c = r.ctx; st = 2; Q = r.P[::st, ::st].reshape(-1, 3); g = guanto(c, Q, True).reshape(r.P[::st, ::st].shape[:2]); g = sfoca(ridim(g, r.h, r.w, Image.BILINEAR), .0012 * r.ppm); f = np.clip(g / .05 + .5, 0, 1); k = cuoio(r, '#2A211D', .45, .60); d = su(d, k, f); e = np.abs(g) / .9; orl = np.clip(1 - np.abs(g - .06) / .05, 0, 1); d['h'] = d['h'] + f * .0011 + orl * .0007; d['c'] = d['c'] * (1 - .45 * np.clip(1 - np.abs(g + .02) / .06, 0, 1) * (1 - f))[..., None]; noc = np.max([np.exp(-(np.linalg.norm(r.P - np.asarray(c.ossa[f'{k}_0{i}_l'][0]), axis=-1) / .0125) ** 4) for k in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (2, 3)], 0) * (1 - f); d['c'] = d['c'] * mix(np.ones(3), np.array([1.02, .85, .81]), noc * .75); d = finitura(d, r, forza=.6 * 1.0); return d
PX_V = 5200
PALP_SU = [(.0258, 1.7458), (.0285, 1.7484), (.0320, 1.7502), (.0360, 1.7511), (.0400, 1.7516), (.0450, 1.7518), (.0500, 1.7512), (.0550, 1.7501), (.0595, 1.7492), (.0628, 1.7486)]      # orlo della palpebra di sopra, misurato con MISURA_OCCHI
@functools.lru_cache(None)
def segni_volto():
    """Disegno del volto sul piano di fronte (x, z), a mano: sopracciglia a peli, ciglia, piega della palpebra, linea della bocca, cicatrice."""
    W, H = .20, .20; z0 = 1.80; out = {}
    def foglio(): return Foglio(int(H * PX_V), int(W * PX_V), PX_V, 2)
    P = lambda x, z: (x + W / 2, z0 - z)
    rs = np.random.RandomState(4); f = foglio(); m = foglio(); cu = scultura.curva2
    asse = cu([(.0129, 1.7535), (.0245, 1.7580), (.0390, 1.7640), (.0505, 1.7680), (.0615, 1.7676)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0009, .0029, .0041, .0025, .0003])
    for s in (-1, 1):
        g = np.vstack([asse + np.stack([0 * sp, sp], 1), (asse - np.stack([0 * sp, sp], 1))[::-1]]); m.area([P(s * x, z) for x, z in g])
        for _ in range(560):
            i = min(rs.randint(0, 80), rs.randint(0, 130), 79); b = asse[i] + [rs.normal(0, .0009), np.clip(rs.normal(-.12, .55), -1.25, 1.05) * sp[i]]; t = i / 79; a = np.interp(t, [0, .2, .6, 1], [.80, .62, .36, .02]) + rs.normal(0, .14) - .25 * (b[1] - asse[i][1]) / max(sp[i], 1e-4); L = rs.uniform(.0045, .0085) * np.interp(t, [0, .3, 1], [.7, 1, .8]); q = [b + np.array([math.cos(a - .22 * k), math.sin(a - .22 * k)]) * L * k for k in (0, .5, 1)]; f.affusola([P(s * x, z) for x, z in q], .00052, .00006)
    out['peli'], out['ciglio'] = f.mappa(), sfoca(m.mappa(), 13); f = foglio(); l = foglio(); bo = foglio(); ci = foglio(); ru = foglio()
    for s in (-1, 1):
        f.affusola([P(s * x, z) for x, z in cu([(x, z + .0010) for x, z in PALP_SU[:-3]], 40)], .0028, .0044); f.affusola([P(s * x, z) for x, z in cu([(x, z + .0010 - .0004 * k) for k, (x, z) in enumerate(PALP_SU[-4:])], 20)], .0044, .0007)
        l.affusola([P(s * x, z) for x, z in cu([(x, z + .0052) for x, z in PALP_SU], 40)], .0007, .0007)
        ru.affusola([P(s * x, z) for x, z in cu([(.0060, 1.7490), (.0070, 1.7560), (.0055, 1.7620)], 12)], .0010, .0003); ru.affusola([P(s * x, z) for x, z in cu([(.021, 1.7345), (.031, 1.7310), (.042, 1.7325)], 12)], .0008, .0002)
    [bo.affusola([P(s * x, z) for x, z in cu([(.0120, 1.6674), (.0215, 1.6690), (.0282, 1.6694)], 40)], .0006, .0002) for s in (-1, 1)]
    ci.affusola([P(x, z) for x, z in cu([(-.0590, 1.7360), (-.0592, 1.7280), (-.0588, 1.7205)], 20)], .0007, .0004)
    out.update(ciglia=f.mappa(), piega=sfoca(l.mappa(), 2), bocca=sfoca(bo.mappa(), 1.2), cicatrice=sfoca(ci.mappa(), 1.2), rughe=sfoca(ru.mappa(), 3)); return out
def leggi_segni(x, z):
    out = {}; X, Y = np.clip((x + .10) * PX_V, 0, .20 * PX_V - 2.01), np.clip((1.80 - z) * PX_V, 0, .20 * PX_V - 2.01); a, b = X.astype(int), Y.astype(int); fx, fy = X - a, Y - b
    for n, k in segni_volto().items(): out[n] = k[b, a] * (1 - fx) * (1 - fy) + k[b, a + 1] * fx * (1 - fy) + k[b + 1, a] * (1 - fx) * fy + k[b + 1, a + 1] * fx * fy
    return out
def d_volto(r):
    """Volto giovane, duro: incarnato a zone, sopracciglia a peli, bordo degli occhi scuro, labbra naturali, cicatrice sottile."""
    import volto
    c = r.ctx; d = pelle(r, vene=0.0); d['h'] = d['h'] * .45 + (r.n(.0011, 2) - .5) * .00008; P = volto.disfa(r.P, c.testa0); y = P[..., 1]; x, z = volto.allarga(P[..., 0], y, P[..., 2]); z = z + interp(z, [1.600, 1.625, 1.642, 1.676, 1.685, 1.700, 1.715], [0, 0, .003, .003, -.0015, -.0015, 0]); ax = np.abs(x); av = liscio(-.055, -.095, y); G = lambda cx, sx, cz, sz: np.exp(-((ax - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); T = lambda col, f: d.__setitem__('c', d['c'] * mix(np.ones(3), np.array(col), np.clip(f, 0, 1)))
    # una sola tinta: ogni zona cambia chiaro e scuro, mai colore (le macchie viola e arancio nascevano anche da qui)
    O = lambda q, f: T((1 - .80 * q, 1 - q, 1 - 1.06 * q), f); S = lambda q, f: T((1 + q,) * 3, f)
    seg = lambda x0, z0, x1, z1, w0, w1: (lambda t: np.exp(-(np.hypot(ax - x0 - (x1 - x0) * t, z - z0 - (z1 - z0) * t) / (w0 + (w1 - w0) * t)) ** 2))(np.clip(((ax - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1))
    O(.05, av * (.9 * G(0, .012, 1.699, .010))); O(.12, .8 * np.exp(-((ax - .094) / .010) ** 2) * liscio(1.69, 1.70, z)); O(.56, av * (.80 * G(.040, .021, 1.7550, .0046) + .75 * G(.0235, .0065, 1.7500, .0085))); O(.28, av * .85 * G(.042, .019, 1.7385, .0040)); O(.42, av * .55 * G(.0600, .0055, 1.7470, .0055))
    # zigomo in luce e guancia che rientra: dal lato dello zigomo all'angolo della bocca, poi lo spigolo della mandibola
    S(.07, av * seg(.034, 1.7215, .064, 1.7235, .0120, .0140)); O(.10, av * .95 * seg(.066, 1.7040, .0370, 1.6760, .0100, .0060)); O(.025, av * seg(.0620, 1.7120, .0470, 1.6950, .0110, .0090)); S(.07, av * seg(.0600, 1.6520, .0300, 1.6240, .0040, .0036))
    S(.10, av * .6 * G(0, .013, 1.640, .008)); S(.10, av * .6 * G(0, .010, 1.6595, .0022)); O(.05, av * (.5 + .8 * (r.n(.0016, 2) - .5)) * liscio(1.680, 1.655, z) * liscio(1.605, 1.620, z)); O(.14, av * .50 * seg(.0185, 1.6935, .0315, 1.6730, .0030, .0026))
    O(.78, av * .9 * np.exp(-((ax - .0088) / .0040) ** 2 - ((z - 1.6885) / .0021) ** 2)); O(.36, av * (.45 * np.exp(-((ax - .0212 + .35 * (z - 1.697)) / .0020) ** 2 - ((z - 1.6955) / .0065) ** 2) + .42 * np.exp(-((ax - .0125) / .0050) ** 2 - ((z - 1.725) / .016) ** 2) + .95 * G(0, .0145, 1.6530, .0032))); O(.30, av * .45 * np.exp(-((np.hypot((ax - .0125) / .0072, (z - 1.6955) / .0075) - 1) / .20) ** 2) * liscio(.0125, .0150, ax) * liscio(1.6885, 1.6910, z)); O(.16, av * .8 * np.exp(-((ax - .0095) / .0030) ** 2 - ((z - 1.716) / .018) ** 2)); S(.30, av * (.9 * G(0, .0028, 1.717, .021) + .5 * G(0, .0065, 1.7005, .006)))
    # il filo della mandibola, dall'orecchio al mento: appena sopra prende luce, subito sotto il collo va in ombra e il volto si stacca
    sm, om = sotto_mandibola(x, y, z); lm = liscio(.0, -.035, y) * liscio(.080, .068, ax)
    O(.34, om); S(.10, lm * np.exp(-((sm + .0060) / .0036) ** 2) * liscio(.018, .030, ax))
    # la piega vera della bocca, misurata sulla rete con un raggio da davanti: i due labbri si dipingono da lì
    zc = interp(ax, [0, .004, .008, .012, .016, .023, .028], [1.6658, 1.6662, 1.6667, 1.6672, 1.6674, 1.6677, 1.6672]) + .0004 * np.exp(-((ax - .027) / .0085) ** 2) + .0011 * np.exp(-(ax / .012) ** 2); hu = interp(ax, [0, .0050, .012, .020, .0275], [.0056, .0080, .0064, .0034, .0005]); hl = .0104 * np.clip(1 - (ax / .0236) ** 2, 0, 1) ** .9; sopra = z > zc
    S(.08, av * (.6 * np.exp(-((ax - .0052) / .0016) ** 2 - ((z - 1.6785) / .0032) ** 2) + 1.7 * np.exp(-((z - zc - hu - .0007) / .0009) ** 2) * liscio(.026, .014, ax))); O(.28, av * .6 * G(0, .0028, 1.6775, .0050))      # solco sopra il labbro e bordo chiaro
    O(.50, av * np.exp(-((z - zc) / .0006) ** 2) * liscio(.030, .022, ax)); S(.0, av * .8 * np.exp(-((z - zc + .0048) / .0018) ** 2 - ((ax - .005) / .0085) ** 2))
    O(.30, av * G(.0285, .0030, 1.6684, .0026))      # l'angolo della bocca resta in ombra
    s = leggi_segni(x, z); f = av
    lab = np.clip((np.where(sopra, hu, hl) - np.abs(z - zc)) / .0014, 0, 1) * f * liscio(.0285, .0265, ax); lc = np.where(sopra[..., None], hx('#7A4A39'), hx('#7F4F40')); d['c'] = mix(d['c'], lc * (.92 + .16 * r.n(.0016, 2)[..., None]), sfoca(lab, .0006 * r.ppm) * .92); vo = np.clip(1 - ((zc - z - hl * .48) / np.maximum(hl * .56, 1e-4)) ** 2, 0, 1) * (hl > .0012) * f; d['h'] = d['h'] + vo * .0016 * np.clip(hl / .0104, 0, 1) + lab * sopra * .0005; d['c'] = d['c'] * (1 - .24 * lab * sopra * np.clip(1 - (z - zc) / .0036, 0, 1))[..., None]; d['c'] = d['c'] * (1 + .24 * f * np.exp(-((zc - z - hl * .42) / .0021) ** 2 - ((ax - .0045) / .0085) ** 2))[..., None]; d['r'] = d['r'] - .12 * lab
    d['h'] = d['h'] - f * s['bocca'] * .0010 - f * s['piega'] * .0009 - f * s['rughe'] * .0008 - f * s['cicatrice'] * .0014 + f * (s['ciglio'] * .0003 + s['peli'] * .0004); d['c'] = mix(d['c'], hx('#3B1A13'), f * np.clip(s['bocca'] * 1.1, 0, .80)); d['c'] = mix(d['c'], hx('#5A2E20'), f * np.clip(s['piega'] * .7 + s['rughe'] * .45, 0, 1)); d['c'] = mix(d['c'], hx('#5E2F22'), f * s['cicatrice'] * .75); d['c'] = mix(d['c'], hx('#21150E'), f * np.clip(s['ciglio'] * .82 * interp(ax, [.012, .022, .050, .064], [.75, 1, .92, .25]) + s['peli'] * .66 * interp(ax, [.044, .062], [1, .55]), 0, .92)); d['c'] = mix(d['c'], hx('#120A07'), f * np.clip(s['ciglia'] * 1.1, 0, .90)); d['r'] = d['r'] + .22 * f * s['ciglio']
    cu = c.capelli_campo(x, y, z) * (1 - .0 * f); d['c'] = mix(d['c'], hx('#17100C'), cu); d['r'] = d['r'] + .30 * cu; return d
BIANCO = .0092      # metà larghezza della parte chiara, metri: oltre, verso i due angoli, l'occhio è in ombra come nella tavola
def d_occhio(r):
    cc, rr = r.ctx.occhio_l if r.p.nome.endswith('l') else r.ctx.occhio_r; X, Z = (r.P[..., 0] - cc[0]) / rr, (r.P[..., 2] - cc[2]) / rr; q = np.hypot(X, Z); a = np.arctan2(Z, X); ri = .46; f = rumore(r.h, r.w, 2.0, 2, 5); fib = .5 + .5 * np.sin(a * 46 + 5 * np.sin(a * 9)) * .6 + (f - .5) * .5
    ri = .0058 / rr; Z = Z - .0011 / rr; q = np.hypot(X, Z); a = np.arctan2(Z, X); c = mix(r.pieno('#5E544D'), r.pieno('#77544A'), np.clip((np.abs(X) - .50) * 1.8, 0, .8)); c = c * (1 - .72 * liscio(-.12, .20, Z))[..., None]; c = mix(c, r.pieno('#2A1A14'), .90 * liscio(BIANCO - .0008, BIANCO + .0014, np.abs(X) * rr)); t = np.clip(q / ri, 0, 1); iride = mix(r.pieno('#24150D'), r.pieno('#7A5236'), np.clip(fib * .8 * liscio(.35, .7, t) * liscio(.6, -.8, Z / ri), 0, 1)); iride = mix(iride, r.pieno('#0B0604'), np.clip(liscio(.82, .99, t) + liscio(.44, .36, t), 0, 1)); iride = iride * (1 - .60 * np.clip(Z / ri * 1.2, 0, 1))[..., None]; c = mix(c, iride, liscio(ri + .03, ri - .02, q))
    lu = np.clip(1.6 - np.hypot(X + .10, Z - .05) / .040, 0, 1); c = mix(c, np.ones(3) * .92, np.clip(lu, 0, 1)); z = np.zeros((r.h, r.w)); return dict(c=c, h=z, r=z + .82, m=z)

# ---------------------------------------------------------------- capelli
def ciocche_fili(u, v, seme, w, h):
    """Fili di capelli: chiaro e scuro lungo la ciocca, larghezze diverse."""
    a = ridim(np.random.RandomState(seme).rand(3, max(4, int(w / 1.6))), h, w); b = ridim(np.random.RandomState(seme + 1).rand(4, max(4, w // 5)), h, w); c = ridim(np.random.RandomState(seme + 2).rand(5, max(3, w // 22)), h, w); return np.clip(.40 * a + .35 * b + .30 * c - .02, 0, 1)
CAP = ('#0F0A08', '#251C18', '#423630', '#7C695C')
def colore_capelli(t): P = [hx(k) for k in CAP]; return np.stack([np.interp(t, [0, .35, .72, 1], [q[i] for q in P]) for i in range(3)], -1)
def d_capelli(r):
    """Tela a colonne: ogni colonna è una ciocca intera, piena alla radice, con la punta fine e qualche filo che si stacca."""
    import capelli
    n = capelli.TIPI; cw = r.w / n; c = np.zeros((r.h, r.w, 3)); A = np.zeros((r.h, r.w)); K = np.zeros((r.h, r.w)); v = (r.V / r.H)[:, :1]; PUNTE = [[(-.05, 1.0, .72), (.62, .74, .30)], [(-.30, .99, .56), (.44, .86, .44)], [(-.58, .80, .32), (.02, 1.0, .50), (.60, .88, .32)], [(.26, 1.0, .56), (-.46, .88, .42)], [(-.62, .90, .28), (-.10, .78, .40), (.45, 1.0, .42)], [(0, 1.0, .97), (-.72, .60, .20)]]
    for k in range(n):
        x0, x1 = int(round(k * cw)), int(round((k + 1) * cw)); w = x1 - x0; u = ((np.arange(w) + .5) / w * 2 - 1)[None]; f = ciocche_fili(u, v, 60 + k * 5, w, r.h); 
        # le punte: ogni colonna finisce in due o tre ciocchette aguzze di lunghezza diversa, separate da tagli fini
        a_ = np.zeros((r.h, w)); pr = np.full((r.h, w), -1.)
        for o, fine_, la in PUNTE[k]:
            c_ = o * liscio(.10, .75, v) + .16 * o * liscio(.7, 1, v); m_ = la + (1.02 - la) * liscio(.62, .22, v); q = m_ * np.clip(1 - (np.clip(v - .30, 0, 9) / (fine_ - .30)) ** 1.7, 0, 1); d_ = (q - np.abs(u - c_)) / np.maximum(q, .05); a_ = np.maximum(a_, liscio(-.04, .04, q - np.abs(u - c_) - .012)); pr = np.maximum(pr, d_)
        A[:, x0:x1] = a_; K[:, x0:x1] = f * (.45 + .55 * liscio(0, .55, pr))
    lu = np.exp(-((r.V / r.H - .38 - .12 * (K - .5)) / .10) ** 2); t = np.clip(K * 1.10 - .16 + .22 * lu * K * 1.4, 0, 1) * np.interp(r.V / r.H, [0, .10, 1], [.35, .9, 1.]) + .16 * K * liscio(.55, 1.0, r.V / r.H); return dict(c=colore_capelli(t), h=K * .0022, r=.84 - .12 * K, m=0 * K + .22, a=A)
def d_massa(r):
    f = ciocche_fili(r.U, r.V, 300, r.w, r.h); v = r.V / r.H; g = ridim(np.random.RandomState(9).rand(1, max(4, int(r.W / .012))) * np.ones((2, 1)), r.h, r.w); t = np.clip(f * .95 - .18, 0, 1) * .8; den = .70 + .30 * g; return dict(c=colore_capelli(t), h=f * .0016, r=.86 - .10 * f, m=0 * f, a=(v < den).astype(float))

# ---------------------------------------------------------------- busto
BLU, ROSSO, CUOIO = '#3C4256', '#542720', '#4A2A1C'
BLU_G = '#383C49'      # il gilet: blu notte quasi spento (nono giro: "troppo acceso")
def d_giogo(r):
    """Mezzaluna di cuoio scuro sotto il colletto: orlo liso, impuntura, due borchie in mezzo."""
    d = cuoio(r, '#2C221C', .65, .48); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); t = np.minimum(s, S - s); d = trama.cucitura(d, r, t, .0065, .006, '#7A5C3C'); d = trama.spigolo(d, r, np.maximum(t - .002, 0), .0030, '#7C6448', k=.7); c_ = np.clip(1.4 - np.abs(l - L / 2) / .0012, 0, 1); d['h'] = d['h'] - c_ * .0010; d['c'] = d['c'] * (1 - .5 * c_)[..., None]
    z = r.P[..., 2]; e = s if z[s < .2 * S].mean() > z[s > .8 * S].mean() else S - s; d = su(d, cuoio(r, '#561A15', .4, .55), liscio(.185 * S, .165 * S, e)); d['h'] = d['h'] + .0010 * liscio(.185 * S, .165 * S, e)      # filo rosso in basso al colletto, dove si posa sul giogo: sul colletto resterebbe coperto
    f = borchie(r, [((S * q, L / 2) if r.W < r.H else (L / 2, S * q)) for q in (.34, .70)] + [((S * .5, L * q) if r.W < r.H else (L * q, S * .5)) for q in (.18, .82)], .0050); return finitura(oro_su(d, r, np.clip(f * 1.6, 0, 1), .0022), r)
def d_broccato(r):
    """Fascia di cuoio bruno coperta di lamina di bronzo scuro e lisa: un tralcio a esse con le volute sottili in rilievo, oro solo sul filo delle creste, due bordi scuri (decimo giro: prima erano macchie su oro chiaro, pareva pelo di leopardo)."""
    d = cuoio(r, '#33261A', .35, .56); s, S, l, L = (r.U, r.W, r.V, r.H) if r.W < r.H else (r.V, r.H, r.U, r.W); q = (lambda a, b: (b, a)) if r.W < r.H else (lambda a, b: (a, b)); f = r.foglio(); t = np.minimum(s, S - s); n = max(3, round(L / .030)); p = L / n
    xs = np.linspace(0, L, n * 14); f.linea([q(x, S * (.5 + .13 * math.sin(x * math.pi / p))) for x in xs], .0011)
    for i in range(n): v_ = (-1) ** i; voluta(f, *q((i + .5) * p, S * (.5 - .10 * v_)), S * .155, 1.57 * v_, 1 if i % 2 else -1, giri=1.15, sp=.0014)
    m = np.clip(f.mappa(), 0, 1); a = sfoca(m, .0005 * r.ppm); g = r.n(.020, 3); piano = liscio(.0052, .0066, t); lam = piano * np.clip(.55 + .9 * (g - .35), .25, 1)
    d['c'] = mix(d['c'], hx('#4A3823') * (.72 + .55 * g)[..., None], lam * .85); d['m'] = lam * .38; d['r'] = .60 + .10 * (1 - lam); d['h'] = d['h'] + a * .0013 * piano
    om = np.clip(sfoca(m, .0017 * r.ppm) * 1.7 - m, 0, 1) * piano; d['c'] = d['c'] * (1 - .62 * om)[..., None]; cre = m * piano; d['c'] = mix(d['c'], hx('#7A5C34'), cre * .85); d['c'] = mix(d['c'], hx('#C09A5C'), cre * liscio(.60, .90, a) * np.clip(r.n(.011, 3) * 2.8 - .65, 0, 1) * .85); d['m'] = np.maximum(d['m'], cre * .55)
    co = np.clip(1.3 - np.abs(t - .0050) / .0011, 0, 1); d['c'] = mix(d['c'], hx('#16100C'), liscio(.0050, .0040, t) * .85); d['h'] = d['h'] + co * .0008; d['c'] = mix(d['c'], hx('#5E4629'), co * .55 * np.clip(g * 2.2 - .4, .2, 1)); return finitura(d, r, '#120B07', .6)
def d_gilet(r):
    """Stoffa blu notte, pannello rosso sul fianco con filetto d'oro, ricamo di nuvole e fiamme; dietro pezze di cuoio blu cucite e riccioli."""
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = tela(r, BLU_G, col2='#1F2129', usura=.55, nuvole=.55, filo=.09); fr = y < .0; lim = np.where(fr, interp(z, [1.2, 1.30, 1.36, 1.42, 1.47, 1.53, 1.58], [.156, .152, .148, .142, .140, .148, .166]), interp(z, [1.2, 1.35, 1.5], [.160, .170, .19])); pan = liscio(-.0008, .0008, ax - lim); d = su(d, tela(r, ROSSO, col2='#401A18', usura=.6), pan)
    P = piani(); i = np.clip((1.60 - z) * 2600, 0, P['a'].shape[0] - 1).astype(int); j = np.clip(ax * 2600, 0, P['a'].shape[1] - 1).astype(int); o = np.where(fr, P['a'][i, j], P['b'][i, j]) * (z < 1.565); fil = np.clip(1.4 - np.abs(ax - lim + .004) / .0016, 0, 1) + .8 * np.clip(1.4 - np.abs(ax - lim - .006) / .0008, 0, 1); cons = np.clip(r.n(.010, 3) * 3.6 - .55, 0, 1)
    cu = np.clip(1.4 - np.abs(ax - interp(z, [1.2, 1.35, 1.5, 1.6], [.092, .108, .126, .10])) / .0012, 0, 1) * ~fr + np.clip(1.4 - np.abs(z - 1.300 - .10 * ax) / .0012, 0, 1) * ~fr + np.clip(1.4 - np.abs(z - 1.470 + .08 * ax) / .0012, 0, 1) * ~fr; d['h'] = d['h'] - np.clip(cu, 0, 1) * .0014; br_ = np.where(fr, liscio(.011, .008, np.abs(ax - lim + .008 + .010 * (r.n(.030, 2) - .5))) * liscio(.50, .60, r.n(.0050, 3)) * liscio(1.27, 1.30, z), 0); filo_ = .82 + .18 * np.sin((r.U * .8 + r.V) * 2 * math.pi / .0021); d = oro_su(d, r, np.clip(np.maximum(o, fil) * np.clip(cons * 1.5, 0, 1) * filo_, 0, 1), .0014, '#A98650', metallo=.52, ruv=.48); k_ = br_ * (.55 + .45 * r.n(.004, 2)); d['c'] = mix(d['c'], hx('#7D5C31'), np.clip(k_, 0, 1) * .85); d['h'] = d['h'] + br_ * .0012      # broccato d'oro consumato lungo la cucitura: filo, non metallo
    d['c'] = d['c'] * (1 - .30 * np.where(fr, 0, liscio(.024, .010, np.abs(ax - .139))))[..., None]      # ombra accanto alle due fasce in rilievo (busto.broccato e spallaccio)
    ro_ = np.where(fr, 0, liscio(.104, .096, np.hypot(x, z - 1.466) + .010 * (r.n(.012, 3) - .5))); d['c'] = mix(d['c'], hx('#541813') * (.7 + .6 * r.n(.02, 3))[..., None], ro_ * .9)
    mac = np.clip(r.n(.016, 4) * 4 - 2.65, 0, 1) * (1 - pan); d['c'] = mix(d['c'], hx('#562723'), mac * .55); return finitura(d, r, '#0C0B10', .6)
@functools.lru_cache(None)
def piani():
    p = 2600; h, w = int(.46 * p), int(.27 * p); a = Foglio(h, w, p, 2); Z = lambda z: 1.60 - z
    # davanti: ramo di nuvole e lingue di fiamma che sale lungo il pannello rosso
    disegni.tralcio(a, [(.078, Z(1.235)), (.096, Z(1.275)), (.084, Z(1.32)), (.102, Z(1.365)), (.098, Z(1.42)), (.108, Z(1.47))], .0135, 7, .0026); disegni.tralcio(a, [(.128, Z(1.30)), (.140, Z(1.35)), (.132, Z(1.40)), (.150, Z(1.45))], .0105, 4, .0024, -1)
    # fascia di fiamme d'oro lungo la cucitura: lingue grosse che entrano nel blu e nel rosso, a strappi, con le punte a uncino
    rs = np.random.RandomState(21); sm = lambda z: float(interp(z, [1.2, 1.30, 1.36, 1.42, 1.47, 1.53, 1.58], [.156, .152, .148, .142, .140, .148, .166]))
    a.affusola([(sm(z) - .006 + .0022 * math.sin(z * 160), Z(z)) for z in np.linspace(1.24, 1.545, 60)], .0085, .0060)
    for i, z in enumerate(np.linspace(1.255, 1.525, 15)):
        v = -1 if i % 3 else 1; L_ = rs.uniform(.026, .050) * (.55 if v > 0 else 1); x = sm(z) - .006; a.affusola(scultura.curva2([(x, Z(z)), (x + v * L_ * .42, Z(z) - L_ * .10), (x + v * L_ * .80, Z(z) - L_ * .52), (x + v * L_ * .72, Z(z) - L_ * 1.05)], 24), rs.uniform(.0075, .0115), .0006)
        if i % 2: a.affusola(scultura.curva2([(x + v * L_ * .3, Z(z) - L_ * .1), (x + v * L_ * .72, Z(z) + L_ * .05), (x + v * L_ * 1.05, Z(z) - L_ * .20)], 16), .0050, .0006)
    b = Foglio(h, w, p, 2)
    disegni.tralcio(b, [(.030, Z(1.262)), (.062, Z(1.275)), (.088, Z(1.262)), (.104, Z(1.30))], .0125, 4, .0026); disegni.tralcio(b, [(.100, Z(1.53)), (.075, Z(1.552)), (.045, Z(1.548))], .0100, 3, .0024)
    for q in np.arange(1.24, 1.60, .030): b.linea([(.1265, Z(q)), (.1365, Z(q + .012)), (.1465, Z(q)), (.1365, Z(q - .012))], .0024, True); b.tondo(.1365, Z(q), .0032); b.linea([(.1265, Z(q + .015)), (.1465, Z(q + .015))], .0016)
    return dict(a=a.mappa(), b=b.mappa())
def cinghia(col=CUOIO, passo=.048, br=.0048):
    def f(r): return finitura(fascia(r, col, passo, br), r, '#120B08', .9)
    return f
def incava(d, H, r, q=.85, a=.0030, b=.0100):
    """Nono giro: incavi netti. Dove il rilievo sta sotto a quello che ha intorno (a due larghezze, in metri) il metallo diventa nero e opaco; le cime prendono un filo di luce."""
    f1, f2 = H - sfoca(H, a * r.ppm), H - sfoca(H, b * r.ppm); giu = np.clip(liscio(-.012, -.085, f1) + .75 * liscio(-.05, -.26, f2), 0, 1); su_ = liscio(.02, .11, f1)
    d['c'] = mix(d['c'], hx('#080504'), giu * q) * (1 + .30 * su_)[..., None]; d['r'] = np.clip(d['r'] + .25 * giu - .06 * su_, .28, .95); d['m'] = d['m'] * (1 - .75 * giu); return d
def aperture(d, r, tav, rosso='#8C2214', lume=.26):
    """Le aperture del drago: fondo quasi nero, rosso cupo in quattro di loro. Il rosso sta in fondo: sotto l'orlo di sopra e ai lati è in ombra, prende luce solo in basso al centro."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; b, _ = tavoletta(dict(h=tav['buchi'], m=tav['m']), U, W); s, _ = tavoletta(dict(h=tav['rosso'], m=tav['m']), U, W); b = np.clip(b * 1.5, 0, 1); giu = max(1, int(.0042 * r.ppm)); so = np.roll(b, giu, 0); so[:giu] = 0; fondo = np.clip(sfoca(b, .0030 * r.ppm) * sfoca(so, .0024 * r.ppm) * 1.5 - .22, 0, 1) * (.72 + .56 * r.n(.006, 3))
    d['c'] = mix(d['c'], mix(hx('#070404'), hx(rosso) * (lume + (1 - lume) * fondo)[..., None], np.clip(s * 1.4, 0, 1)), b); d['m'] = d['m'] * (1 - .92 * b); d['r'] = d['r'] * (1 - b) + .86 * b; return d
def d_emblema(r):
    """Bronzo bruno antico: testa di drago e fiamme, nero negli incavi, argento solo sugli spigoli."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, m = tavoletta(scultura.emblema(), U, W); d = aperture(incava(metallo(r, H, .034, 'bronzo', .54, met=.72, ruv=.46, contr=1.25, arg=.35), H, r, q=.97), r, scultura.emblema(), '#BE2F1A', .42); return dict(d, c=d['c'] * (.78 + .30 * liscio(.28, .60, H) + .10 * liscio(.70, .95, H))[..., None] * np.array([.97, 1.0, 1.10]))      # dodicesimo giro: bronzo scuro, la luce solo in cima ai rilievi
def d_fibbia(r): H, m = tavoletta(scultura.belva(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return metallo(r, H, .022, 'ottone', .55 + .10 * liscio(.55, .85, 2 * np.hypot(r.p.Amap['tav'][..., 0] - .5, r.p.Amap['tav'][..., 1] - .5)), met=.70, ruv=.46, contr=.95, arg=1.2)
def bronzo_vivo(r, H, base=.64, luce=.88, fondo=.92, alto=.55):
    """Bronzo antico letto dal rilievo H (millimetri): nero negli incavi, bruno sul corpo, chiaro solo sul filo delle creste, che l'uso ha consumato a tratti. Circa un quinto della superficie prende luce."""
    p = r.ppm / 1e3; a = sfoca(H, .5 * p); e = a - sfoca(a, 2.2 * p); b_ = a - sfoca(a, 6.5 * p); n, g, q = r.n(.006, 3), r.n(.022, 3), r.n(.0014, 2); cre = liscio(.34, .95, e + .08 * b_) * np.clip(-.05 + 1.7 * n, .08, 1); giu = np.clip(liscio(-.10, -.75, e) + .8 * liscio(-.2, -2.6, b_), 0, 1); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 16000), .016 * r.ppm, s=int(r.w) + 9)
    t = np.clip(base + .11 * b_ + .30 * (g - .5) + .25 * (n - .5), .16, .92); c = rampa(t, 'belva'); c = mix(c, hx('#0A0705'), giu * fondo); c = mix(c, hx('#C9A876'), np.clip(cre + sg * .25 * (1 - giu), 0, 1) * luce)
    return dict(c=c, h=a * 1e-3 * alto + (q - .5) * .00025 - sg * .00012, r=np.clip(.55 + .22 * giu - .15 * cre + .12 * (n - .5), .3, .95), m=np.clip(.70 - .35 * giu + .1 * cre, 0, 1))
def lamiera(r, chiaro=1.0):
    """Ferro brunito delle piastre: nero caldo, mai buco, con chiazze e segni d'uso."""
    n, g, q = r.n(.018, 3), r.n(.05, 2), r.n(.004, 3); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 9000), .022 * r.ppm, s=int(r.w) + 3); c = hx('#332B26') * (chiaro * (.62 + .50 * n + .35 * (g - .5) + .22 * (q - .5)))[..., None]; c = mix(c, hx('#6B6054'), sg * .34); return dict(c=c, h=(q - .5) * .00035 - sg * .0001, r=.60 + .16 * (n - .5) - .08 * sg, m=0 * n + .42)
def d_placca(r):
    """Piastra di ferro brunito con la testa di drago e le sue creste (stesso rilievo di teschio.py), fascia bordata sul polso, cornice sottile di bronzo."""
    import teschio, volumi
    u, w = r.p.Amap['tav'][..., 0] * 2 - 1, r.p.Amap['tav'][..., 1]; x, y = u * 48, (w - volumi.TESTA) * r.ctx.avamb[2] * 1e3; H, m = teschio.quota(x, y); a = np.abs(u); L_ = r.ctx.avamb[2] * 1e3
    e1, e2 = (w - .835) * L_, (.985 - w) * L_; po = liscio(-.4, .4, e1); lab = np.maximum(np.clip(1 - np.abs(e1 - 2) / 2.2, 0, 1), np.clip(1 - np.abs(e1 - 7) / 1.1, 0, 1) * .5); pun = np.clip(1 - (a * 48 / 13 + np.abs(w - .915) * L_ / 11), 0, 1); H = np.maximum(H, po * (1.2 + 3.4 * lab + 5.0 * pun))      # al polso: una fascia piana, due fili rilevati e una punta piatta nel mezzo
    # in cima: una piastra di bronzo incassata sette millimetri dal bordo, incisa con due volute e un rombo, come sulla tavola
    b_ = r.g_b * 1e3; pi = liscio(6.0, 7.2, b_) * liscio(-11, -14, y); q1, q2 = a * 48 - 15, y + 21; ro, te = np.hypot(q1, q2), np.arctan2(q2, q1); sp = np.abs((ro - te * 4.6 / (2 * np.pi)) % 4.6 - 2.3) * liscio(9.5, 8.5, ro) + 2.3 * liscio(8.5, 9.5, ro); ra = np.abs(a * 48 - 1.5 - .16 * (y + 40)); inc = np.maximum(np.maximum(np.clip(1.5 - np.abs(sp - 2.3 * (ro > 9.5)) / .55, 0, 1) * (ro < 9.2), np.clip(1.4 - np.abs(b_ - 9.2) / .6, 0, 1)), np.clip(1.4 - ra / .6, 0, 1) * (y < -16)); H = np.maximum(H, pi * np.clip(1.9 + .9 * np.clip(1 - np.abs(b_ - 7.6) / 1.0, 0, 1) - 1.7 * inc, 0, 9))
    d = lamiera(r); k = bronzo_vivo(r, H, .60, .60, .84, .80); bu = teschio.buio(x, y) * m; lu = liscio(17, 31, sfoca(H, .0012 * r.ppm)); k['c'] = k['c'] * ((.80 + .70 * lu) * (1 - .90 * bu))[..., None]; k['r'] = k['r'] + .3 * bu; f = np.maximum(np.maximum(np.clip(sfoca(m, .0012 * r.ppm) * 2.2, 0, 1), pi), po)
    om = np.clip(sfoca(m, .0035 * r.ppm) * 1.5, 0, 1) * (1 - m); d['c'] = d['c'] * (1 - .60 * om)[..., None]; h0 = d['h']; d = su(d, k, f); d['h'] = h0 * (1 - f) + f * k['h']; return bordo_oro(d, r, r.g_b, .0032, .0016, 'belva', .15, .0, vario=1)
def d_bracciale(r):
    """Cuoio nero a fasce sovrapposte, cinghie rosse con fibbiette dorate."""
    d = cuoio(r, '#15110F', .5, .50); v = r.p.Amap['tav'][..., 0]; 
    for q in (.16, .30, .44, .58, .72, .86): e = (v - q) * .22; d['h'] = d['h'] + liscio(-.0004, .0004, e) * np.exp(-np.clip(e, 0, 1) / .016) * .0018; d['c'] = d['c'] * (1 - .35 * np.clip(1 - np.abs(e) / .0016, 0, 1))[..., None]
    a = r.p.Amap['tav'][..., 1]; f = np.zeros_like(v)
    for q in (.14, .52, .86): e = np.abs(v - q) * .22; b = liscio(.0105, .0095, e); d = su(d, cuoio(r, '#4C1D13', .6, .52), b); d['h'] = d['h'] + b * .0020; d = cucitura(d, r, .0100 - e, .0022, .0060, '#6E5236'); f = np.maximum(f, np.clip(1.3 - np.abs(e - .0098) / .0010, 0, 1) * .55); s = np.abs(((a * 7) % 1) - .5) / 7 * .33; f = np.maximum(f, np.sqrt(np.clip(1 - (e / .0044) ** 2 - (s / .0044) ** 2, 0, 1)))
    return finitura(oro_su(d, r, np.clip(f * 1.4, 0, 1), .0018, '#94764A', metallo=.6, ruv=.45), r)
def bordo_oro(d, r, b, larg=.0032, alto=.0016, nome='bronzo', base=.62, arg=.16, vario=0):
    """Cornice di bronzo a cordone, larga due volte 'larg', con il filo scuro dello sporco dove incontra il pezzo."""
    # vario: l'orlo consumato della tavola. Lo spessore cambia lungo il bordo e la luce resta solo a tratti: se no pare una riga disegnata
    if vario: n_ = r.n(.030, 2); larg = larg * (.86 + .50 * liscio(.32, .68, n_))
    x = (b - larg) / larg; H = np.sqrt(np.clip(1 - x * x, 0, 1)); k = metallo(r, H, alto, nome, base, met=.64, ruv=.48, contr=.35, arg=arg); om = np.clip(1 - np.abs(b - 2.25 * larg) / (.65 * larg), 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]
    if vario: k['c'] = k['c'] * (.34 + .60 * liscio(.55, .76, .6 * r.n(.016, 3) + .4 * r.n(.005, 2)))[..., None]
    h0 = d['h']; d = su(d, k, np.clip(2.2 - np.abs(x) * 2, 0, 1)); d['h'] = h0 + H * alto - om * .0003; return d
def d_dorso(r): d = cuoio(r, '#2B2320', .7, .56); f = r.foglio(); voluta(f, r.W * .5, r.H * .45, .012, .5, 1, sp=.0026); d = oro_su(d, r, f.mappa(), .0014, metallo=.45, ruv=.5); return finitura(bordo_oro(d, r, r.g_b), r)

# ---------------------------------------------------------------- gambe
def d_gambale(r):
    """Stivale alto di cuoio nero: cuciture verticali, toppe sovrapposte, due cinghie con borchie."""
    d = cuoio(r, '#2A211B', .35, .52); a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]
    for q in (-.5, .5, -math.pi, math.pi, 1.75, -1.75): e = np.abs(a - q) * .07; k = np.clip(1.3 - e / .0012, 0, 1); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .0048, .0065, '#7A5A3A')
    for q, k in ((.405, .02), (.345, -.015), (.285, .018)): e = z - q - k * np.sin(a * 1.5); d['h'] = d['h'] + liscio(.0004, -.0004, e) * np.exp(np.clip(e, -1, 0) / .02) * .0018; d['c'] = d['c'] * (1 - .4 * np.clip(1.2 - np.abs(e) / .0014, 0, 1))[..., None]; d = cucitura(d, r, -e, .0055, .0065, '#7A5A3A')
    f = np.zeros_like(a)
    for q, w in ((.462, .0135), (.200, .0100)): e = np.abs(z - q); b = liscio(w, w - .001, e); d = su(d, cuoio(r, '#5E3320', .9, .55), b); d['h'] = d['h'] + b * .0024; d = cucitura(d, r, w - e, .0024, .0060, '#6E5236'); s = np.abs(((a / .42) % 1) - .5) * .42 * .075; f = np.maximum(f, np.sqrt(np.clip(1 - (e / .0048) ** 2 - (s / .0048) ** 2, 0, 1)))
    return finitura(oro_su(d, r, np.clip(f * 1.4, 0, 1), .0020, '#75593A', metallo=.45, ruv=.5), r)
def acciaio_nero(r, base=.42, alto=.0): return metallo(r, .5 + 0 * r.U, alto, 'ferro', base - .14, met=.60, ruv=.44, contr=.2, arg=.6)
def gradino(d, e, h, scuro=.45, w=.0016):
    """Lamiera sopra lamiera: dove e > 0 il pezzo è più alto di h; sotto il taglio resta la riga nera."""
    d['h'] = d['h'] + h * liscio(-.0004, .0004, e); d['c'] = d['c'] * (1 - scuro * np.clip(1 - np.abs(e + w * .6) / w, 0, 1))[..., None]; return d
def filo(d, r, e, largo, alto=.0014, nome='bronzo', base=.62, arg=.5):
    """Cordoncino di bronzo dove |e| < largo (e = distanza con segno dalla linea, in metri)."""
    H = np.sqrt(np.clip(1 - (e / largo) ** 2, 0, 1)); k = metallo(r, H, alto, nome, base, met=.68, ruv=.44, contr=.35, arg=arg); om = np.clip(1 - np.abs(np.abs(e) - largo * 1.3) / (largo * .6), 0, 1); d['c'] = d['c'] * (1 - .5 * om)[..., None]; h0 = d['h']; d = su(d, k, np.clip((1.05 - np.abs(e) / largo) * 6, 0, 1)); d['h'] = h0 + H * alto; return d
def d_schiniero(r):
    """Dodicesimo giro ("un pannello nero con righe uguali"): cuoio duro bruno-nero, liso sui pieni, con una toppa cucita sul fianco e tre borchie; al centro la costa di bronzo cesellata, larga come nella tavola; intorno il bordo grosso di bronzo consumato."""
    d = finitura(cuoio(r, '#2A211C', .35, .50), r, forza=.7); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; a = np.abs(u); L = r.W / 2; n1 = r.n(.030, 3); d['c'] = d['c'] * (.86 + .28 * liscio(.25, .80, n1))[..., None]
    # la toppa: un secondo strato di cuoio che dal ginocchio scende stretto verso la caviglia
    t_ = (a - (.56 + .16 * w + .03 * np.sin(w * 9))) * L; d = gradino(d, t_, .0022, .75, .0024); d = cucitura(d, r, t_, .0045, .0070, '#94704A'); d['c'] = d['c'] * (1 - .28 * liscio(.0, .002, t_))[..., None]
    f = np.zeros_like(a)
    for q in (.20, .50, .80): f = np.maximum(f, np.sqrt(np.clip(1 - ((a - (.49 + .16 * q)) * L / .0052) ** 2 - ((w - q) * r.H / .0052) ** 2, 0, 1)))
    d = oro_su(d, r, np.clip(f * 1.4, 0, 1), .0024, '#8A6A42', metallo=.62, ruv=.46)
    # la costa centrale: due falde di bronzo cesellato con il filo d'acciaio in mezzo, chiuse da un orlo
    lc = .262; b_ = np.clip(1 - np.abs(a - lc + .022) / .018, 0, 1); ce = np.clip(1 - np.abs(np.abs(((w * 7 - a * 2.2) % 1) - .5) - .24) / .09, 0, 1) * liscio(.050, .075, a) * liscio(lc - .040, lc - .058, a); k = bronzo_vivo(r, 2.0 * b_ - 1.5 * ce + .6, .52); d = su(d, k, liscio(lc, lc - .008, a)); d['c'] = d['c'] * (1 - .75 * np.clip(1 - np.abs(a - lc - .012) / .016, 0, 1))[..., None]; ac = liscio(.040, .032, a); d['c'] = mix(d['c'], hx('#847E78') * (.75 + .5 * r.n(.02, 3))[..., None], ac * .9); d['m'] = d['m'] * (1 - ac) + .70 * ac; cr = np.clip(1 - a * L / .0022, 0, 1); d['c'] = mix(d['c'], hx('#A79C8E'), cr * np.clip(r.n(.014, 3) * 2.2 - .35, .2, 1) * .8)
    return bordo_oro(d, r, r.g_b, .0026, .0020, 'bronzo', .56, .1, vario=1)
def piastra(tav, alto=.010, nome='ferro', oro=True, base=.44):
    def f(r):
        H, m = tavoletta(tav(), r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]); d = metallo(r, H, alto, nome, base, met=.72, ruv=.44, contr=.45); t = tav(); O, _ = tavoletta(dict(h=t['o'], m=t['m']), r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]); g = np.clip(O, 0, 1); k = metallo(r, H, alto, 'ottone', .60, met=.72, ruv=.46, contr=.6, arg=.6); d = su(d, k, g); return bordo_oro(d, r, r.g_b, .0026, .0020, base=.50)
    return f
def d_cavigliera(r):
    """Acciaio nero; davanti una punta di bronzo in rilievo, a due facce, con un solo solco parallelo al bordo; orlo di sotto spesso."""
    d = lamiera(r); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; a = np.abs(u); m = .056; e = np.minimum((.66 - a - .52 * (1 - w)) * m, (.80 - w) * .055)
    k = bronzo_vivo(r, 1.2 + 1.6 * np.clip(1 - np.abs(e - .0022) / .0024, 0, 1) - 1.6 * np.clip(1 - np.abs(e - .0062) / .0014, 0, 1), .60 - .07 * np.sign(u)); d = su(d, k, liscio(.0, .0008, e)); d['c'] = d['c'] * (1 - .6 * np.clip(1 - np.abs(e + .0010) / .0012, 0, 1))[..., None]; cr = np.clip(1 - a * m / .0026, 0, 1); d['c'] = mix(d['c'], hx('#A98B5E'), cr * (e > 0) * .5 * np.clip(r.n(.012, 3) * 2 - .3, .2, 1))
    d = finitura(d, r, forza=.5); return bordo_oro(d, r, r.g_b, .0018, .0015, 'belva', .15, .0, vario=1)
def d_bronzo(r): return metallo(r, .5 + .10 * r.n(.006, 2), .0004, 'bronzo', .66, met=.75, ruv=.42, contr=.35, arg=.5)
def d_perno(r): q = np.hypot(r.U - .03, (r.V - .03) * .74) / .021; H = np.clip(1 - np.abs(q - .82) / .14, 0, 1) * .5 + np.sqrt(np.clip(1 - (q / .46) ** 2, 0, 1)) * .8 + .15; return metallo(r, H, .004, 'oro', .48)
def d_borchia(r): q = np.hypot(r.U - .03, r.V - .03) / .03; a = np.arctan2(r.V - .03, r.U - .03); H = np.clip(1 - np.abs(q - .88) / .12, 0, 1) * .6 + np.clip(1 - np.abs(q - .50) / .07, 0, 1) * .4 + np.sqrt(np.clip(1 - (q / .26) ** 2, 0, 1)) * .8 + .35 * np.clip(np.cos(a * 8) * 2 - .7, 0, 1) * (np.abs(q - .69) < .11); d = metallo(r, H, .0045, 'ottone', .56, met=.70, ruv=.48, contr=.8); s_ = liscio(.36, .42, q) * liscio(.80, .74, q) * (1 - np.clip(np.cos(a * 8) * 2 - .7, 0, 1) * (np.abs(q - .69) < .11)); d['c'] = mix(d['c'], hx('#5A1A14'), s_ * .85); d['m'] = d['m'] * (1 - .8 * s_); return d
def d_tomaia(r):
    """Cuoio nero ingrassato: lucido sui pieni, cinghia di traverso, terra solo lungo la suola."""
    return finitura(trama.d_tomaia(r), r)
def d_lamina(r):
    """Lamella di cuoio duro quasi nero: bronzo solo sull'orlo davanti, quello che si accavalla; niente cornice tutta intorno (undicesimo giro: "rettangoli chiari disegnati")."""
    d = finitura(mescola_(cuoio(r, '#26201D', .7, .50), acciaio_nero(r, .44), .55), r, forza=.6); q = r.p.Amap['q'][..., 0]; L = np.abs(np.gradient(q)[0]).mean() + np.abs(np.gradient(q)[1]).mean(); b = np.clip((1 - q) / max(L, 1e-6) / r.ppm, 0, 1); d['c'] = d['c'] * (.62 + .38 * liscio(0, .5, q))[..., None]; return bordo_oro(d, r, b, .0046, .0030, base=.76, arg=.5)
def mescola_(a, b, f): return {k: a[k] * (1 - f) + b[k] * f for k in 'chrm'}
def d_laminb(r): return d_lamina(r)
def d_puntale(r):
    """Punta di ferro: acciaio liso, più chiaro sullo spigolo che la attraversa e su quello di mezzo; dietro, e dove posa sulla suola, un orlo di bronzo. q: 0 dietro, 5 lo spigolo, 8 la suola."""
    q, tr = r.p.Amap['q'][..., 0], r.p.Amap['q'][..., 1]; n, g = r.n(.012, 3), r.n(.04, 2); d = metallo(r, .5 + 0 * q, .0002, 'ferro', .90, met=.74, ruv=.46, contr=.15, arg=.5); l_ = d['c'] @ np.array([.3, .6, .1]); l_ = (.5 * l_ + .5 * l_.mean()) * 1.22; la = np.clip(1 - np.abs(q - 5.1) / .55, 0, 1); sp = np.clip(1 - (1 - tr) / .05, 0, 1) * liscio(5.2, 4.6, q)
    l_ = l_ * (.60 + .40 * liscio(.05, .45, tr)) * (.84 + .32 * n) * (1 - .42 * np.clip(1 - np.abs(q - 2.4) / 1.6, 0, 1)) * (1 - .20 * liscio(5.4, 6.2, q)) * (1 + .75 * la * np.clip(g * 2 - .3, .4, 1) + .55 * sp * n); d['c'] = np.clip(l_, 0, 1)[..., None] * np.array([1.05, 1.0, .93]); d['m'] = 0 * q + .74; d['r'] = d['r'] - .08 * la
    L = np.abs(np.gradient(q)[0]).mean() + np.abs(np.gradient(q)[1]).mean(); return bordo_oro(d, r, np.clip(np.minimum(q, 8 - q) / max(L, 1e-6) / r.ppm, 0, 1), .0036, .0026, base=.72, arg=.25, vario=1)
def d_guardolo(r):
    """Fianco della suola: cuoio duro bruno sotto, sopra un bordo di metallo liso con i chiodi, come nella tavola."""
    d = metallo(r, .5 + 0 * r.U, .0004, 'ferro', .80, met=.50, ruv=.52, contr=.3, arg=.5); d['c'] = mix(d['c'], hx('#6B5A48'), np.clip(r.n(.02, 4) * 1.6 - .5, 0, 1) * .28); z = r.p.Amap['alto'][..., 0]; e = np.abs(z - .55); d['h'] = d['h'] - np.clip(1 - e / .05, 0, 1) * .0014; d['c'] = d['c'] * (1 - .60 * np.clip(1 - e / .07, 0, 1))[..., None] * mix(.62, 1.25, liscio(.50, .62, z))[..., None]; return d
def d_suola(r): d = metallo(r, .5 + 0 * r.U, .0, 'ferro', .88, met=.46, ruv=.54, contr=.2); d['c'] = mix(d['c'], hx('#6B5A48'), np.clip(r.n(.02, 4) * 1.6 - .55, 0, 1) * .45); return d

# ---------------------------------------------------------------- falde
def lamelle(d, r, passo, su_, prof=.0024):
    """Lamelle verticali cucite, una sull'altra, con le file di lacci alle altezze su_."""
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; L = r.W / passo; q = (u * L) % 1; e = np.minimum(q, 1 - q) * passo; id_ = np.random.RandomState(4).rand(64)[np.floor(u * L).astype(int) % 64]; g = liscio(0, .0024, e); d['h'] = d['h'] + g * prof * (.4 + .6 * q); d['c'] = d['c'] * (.45 + .55 * g)[..., None] * (.84 + .32 * id_)[..., None]
    for y in su_: k = np.clip(1.4 - np.hypot((q - .5) * passo * .8, (v - y) * r.H) / .0050, 0, 1); d['c'] = mix(d['c'], hx('#5A2A1C'), k * .8); d['h'] = d['h'] + k * .0012
    return d
def lamelloni(d, r, quante, scalini, prof=.0030):
    """Tre o quattro lamelle grandi di cuoio, una sull'altra di lato, ognuna al più spezzata a un'altezza diversa; niente chiodi (stanno solo sull'orlo), graffi veri."""
    u, v = r.p.Amap['uv'][..., 0] + .012 * np.sin(r.p.Amap['uv'][..., 1] * 5), r.p.Amap['uv'][..., 1]; L = r.W; q = u * quante; k = np.clip(np.floor(q), 0, quante - 1); x = (q - k) / quante * L; id_ = np.random.RandomState(8).rand(12); t = id_[k.astype(int) % 12]
    d['h'] = d['h'] + liscio(0, .0022, x) * prof * (1 - .5 * (q - k)); d['c'] = d['c'] * (.50 + .50 * liscio(0, .0030, x))[..., None] * (.88 + .24 * t)[..., None]
    for n, y0 in enumerate(scalini):
        y = y0 + (t - .5) * .16 + .10 * (q - k - .5); e = (v - y) * r.H; d['h'] = d['h'] + liscio(.0008, -.0008, e) * np.exp(np.clip(e, -1, 0) / .03) * prof; d['c'] = d['c'] * (1 - .50 * np.clip(1 - np.abs(e - .0012) / .0030, 0, 1))[..., None]; d['c'] = d['c'] * (1 + .30 * np.clip(1 - np.abs(e + .0016) / .0016, 0, 1))[..., None]
    sg = trama.graffi(r.h, r.w, int(r.W * r.H * 2600), .06 * r.ppm, 2, s=int(r.w) + 3); d['c'] = d['c'] * (1 + .22 * sg)[..., None] + .008 * sg[..., None]; d['h'] = d['h'] - sg * .0004; return d
def bordo_spesso(d, r, b, largo, dentro, passo=.026):
    """Orlo di bronzo battuto a mano, mai dritto e qua e là sbeccato: due labbri rilevati, in mezzo un canale scuro o una fascia di cuoio rosso, un chiodo ogni passo."""
    b = b + .0016 * (r.n(.010, 3) - .5); f = liscio(largo, largo - .0008, b + .0050 * np.clip(r.n(.028, 3) * 4 - 2.7, 0, 1)); H = np.zeros(b.shape); lab = np.maximum(np.clip(1 - (np.abs(b - .0040) / .0042) ** 2.4, 0, 1), .75 * np.clip(1 - (np.abs(b - largo + .0024) / .0025) ** 2, 0, 1)); l = r.g_l; ch = np.sqrt(np.clip(1 - (((l / passo) % 1 - .5) * passo / .0043) ** 2 - ((b - largo * .60) / .0043) ** 2, 0, 1)); H = np.maximum(lab * .8, ch)
    k = metallo(r, H, .0036, 'bronzo', .52, met=.34, ruv=.62, contr=.35, arg=.05); m = np.clip(np.maximum(lab, ch) * 2.2, 0, 1)
    if dentro is not None:
        z = dentro(r)
        for c_ in 'crm': k[c_] = mix(z[c_], k[c_], m) if c_ == 'c' else z[c_] * (1 - m) + k[c_] * m
    d = su(d, k, f); d['h'] = d['h'] + f * .0030 + H * f * .0022; om = np.clip(1 - np.abs(b - largo - .0025) / .0030, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; return d
def falda(col, quante, scalini, largo, dentro=None, passo=.026, base='cuoio', col2=None, ricamo=False):
    def f(r):
        d = cuoio(r, col, .35, .60, .5) if base == 'cuoio' else tela(r, col, usura=.7, col2=col2); d = lamelloni(d, r, quante, scalini) if base == 'cuoio' else cuciture_stoffa(lamelloni(d, r, 4, (.42, .70), .0016), r, quante)
        if ricamo: g = r.foglio(); [disegni.tralcio(g, [(r.W * a, r.H * b) for a, b in P], .017, 5, .0032, s) for P, s in (([(.12, .60), (.30, .72), (.50, .62), (.70, .74), (.90, .62)], 1), ([(.86, .48), (.80, .34), (.88, .20)], -1))]; d = oro_su(d, r, np.clip(g.mappa() * np.clip(r.n(.014, 3) * 3.2 - .6, 0, 1), 0, 1), .0010, '#8E6A3C', metallo=.5, ruv=.5)
        v = r.p.Amap['uv'][..., 1]; b = np.where(v < .10, .05, r.g_b); d = bordo_spesso(d, r, b, largo, dentro, passo); d = finitura(d, r, chiaro=.15); g = np.clip(d['m'] * 3, 0, 1); d['r'] = np.maximum(d['r'], .74 - .32 * g); return d
    return f
def cuciture_stoffa(d, r, quante):
    """Pannello di stoffa pesante: cuciture verticali doppie e qualche rammendo."""
    u = r.p.Amap['uv'][..., 0]; e = np.abs((u * quante) % 1 - .5) / quante * r.W; d['h'] = d['h'] - np.clip(1 - e / .0016, 0, 1) * .0016 + np.clip(1 - np.abs(e - .004) / .003, 0, 1) * .0008; d['c'] = d['c'] * (1 - .40 * np.clip(1 - e / .0018, 0, 1))[..., None]; return cucitura(d, r, e, .0050, .0070, '#6E5F48')
def opaca(f):
    """Stoffa: mai lucida, l'oro dei ricami solo appena."""
    def g(r): d = finitura(f(r), r, '#0D0808', .06); m = np.clip(d['m'], 0, 1); d['r'] = np.maximum(d['r'], .88 - .20 * m); d['m'] = m * .15; return d
    return g

# ---------------------------------------------------------------- tavolette delle piastre: h rilievo, o dove è dorato
def _tav(c, o): return dict(h=sfoca(c.h, .004 * c.p), m=c.m, o=sfoca(o, .004 * c.p))
def _doppia(fa):
    @functools.lru_cache(None)
    def g(): c, d = scultura.Creta(*fa.dim), scultura.Creta(*fa.dim); fa(c, d); c.h = c.h + d.h; return dict(h=sfoca(c.h, .004 * c.p), m=c.m, o=np.clip(sfoca(d.h, .004 * c.p) * 14, 0, 1), p=c.p)
    return g
def _scudo(c, d):
    """Ginocchiera come nella tavola: cornice grossa smussata di bronzo, fondo nero inciso, al centro una punta di diamante d'acciaio tenuta da sei staffe."""
    X, Y = np.meshgrid(c.x, c.y); a, y = np.abs(X), Y + .06; c.m[:] = 1; cor = np.maximum(a, np.abs(Y)); d.m[:] = 1; d.h = np.maximum(d.h, .46 * np.clip(np.minimum((cor - .70) / .09, (1.02 - cor) / .10), 0, 1))
    H = np.where(y < 0, .60, .68); q = np.maximum(a / .52 + np.abs(y) / H * .42, np.abs(y) / H + a * .18); c.h = c.h + .10 + .62 * np.clip(1 - q, 0, 1) + .10 * np.clip((1.0 - q) / .05, 0, 1); k = np.clip(1 - np.abs(q - 1.04) / .055, 0, 1); d.h = np.maximum(d.h, .05 * k)
    for P in ([(0, -.64), (0, -.84)], [(0, .60), (0, .86)]): d.corda(P, .060, .080, .32, .44, spig=.7, spec=False, liscia=False)
    for P in ([(.40, -.32), (.80, -.60)], [(.42, .20), (.80, .40)]): d.corda(P, .050, .075, .32, .44, spig=.7, liscia=False)
    for P in ([(.60, -.22), (.68, -.04), (.60, .10), (.54, .0)], [(.22, -.66), (.38, -.62), (.52, -.66), (.60, -.60)], [(.18, .64), (.34, .56), (.50, .60), (.60, .52)]): c.corda(P, .030, .016, .16, .10, spig=.3)
_scudo.dim = (512, 1.0, 1.0)
def _ala(c, d):
    """Ala sotto il ginocchio: due lingue di fiamma larghe che corrono verso l'esterno, una costa che scende alla punta."""
    for P, r in (([(.10, .55), (.22, .20), (.46, -.05), (.60, -.42)], .150), ([(.30, .52), (.50, .28), (.74, .12), (.90, -.22)], .125), ([(.06, .10), (.12, -.16), (.26, -.36), (.30, -.62)], .100)): d.corda(P, r * .5, .012, .22, .12, rm=r, spig=.7); C = np.array(P) + [.012, .02]; d.solco(C[:3], .020, .006, .07)
    d.corda([(0, .95), (0, .40), (0, -.10)], .10, .05, .26, .20, spig=.85, spec=False); c.corda([(.05, .85), (.35, .30), (.75, -.05), (.98, -.10)], .10, .05, .10, spig=.6)
_ala.dim = (420, 1.0, 1.0)
def _tibia(c, d):
    c.corda([(0, -1), (0, 1)], .22, .16, .16, spig=.8, spec=False); d.corda([(0, -.95), (0, -.2), (0, .72)], .085, .040, .14, spig=.5, spec=False); d.corda([(.42, -.92), (.38, 0), (.30, .70)], .045, .03, .12, spig=.4); d.corda([(.0, .95), (.22, .80), (.45, .84), (.70, .70)], .06, .02, .14, spig=.4); d.corda([(.06, -.60), (.22, -.72), (.36, -.92)], .05, .01, .13, spig=.4); d.corda([(.06, -.10), (.20, -.22), (.34, -.42)], .045, .01, .12, spig=.4); c.corda([(.72, -.95), (.66, .0), (.62, .9)], .10, .08, .08)
_tibia.dim = (512, 1.0, 1.0)
SCUDO, ALA, TIBIA = _doppia(_scudo), _doppia(_ala), _doppia(_tibia)

PEZZI = dict(guardolo=d_guardolo, giogo=d_giogo, broccato=d_broccato, spallaccio=cinghia('#241A15', .046, .0046), fascia_petto=cinghia('#452A1E', .055), cintura_alta=cinghia('#472B1F', .060, .0055), raggi=lambda r: metallo(r, .5 + .4 * r.n(.004, 2), .0008, 'ottone', .74, met=.72, ruv=.46, contr=.6), scudo=lambda r: d_scudo(r), scudetto=lambda r: d_scudetto(r), ala=piastra(ALA, .013, 'bronzo', base=.56), schiniero=d_schiniero, cinghietta=cinghia('#6A2018', .050, .0034), cavigliera=d_cavigliera, perno=d_perno, linguetta=d_lamina, lamina=d_lamina, puntale=d_puntale, suola=d_suola, sotto=d_suola, tomaia=d_tomaia, gambale=d_gambale, bracciale=d_bracciale, fascia_rossa=trama.d_treccia_piatta,
    falda_sopra=falda('#3B2A22', 3, (.55,), .0270, lambda r: cuoio(r, '#6A2A20', .7, .6), .030, ricamo=True), falda_sotto=falda('#333A4E', 3, (), .0210, None, .034, 'tela', '#1F2433'), falda_rossa=falda('#47201A', 2, (), .0220, lambda r: cuoio(r, '#6A2A20', .7), .036, ricamo=True),
    punta=lambda r: finitura(bordo_spesso(cuoio(r, '#4A1F18', .6, .6), r, r.g_b, .0185, lambda r: cuoio(r, '#5E2A1E', .7, .6), .026), r, chiaro=.15), lombare=lambda r: finitura(bordo_oro(cuoio(r, '#4C231A', .6, .6), r, r.g_b, .0058, .0026, base=.52), r, chiaro=.2), croce=cinghia('#3C261C', .040, .0050), cinta=cinghia('#30211A', .050, .0045), cintina=cinghia('#3E2A20', .070, .0035), aletta=piastra(ALA, .012, 'ferro', base=.56), laminb=d_laminb, tallone=d_lamina)
def d_scudo(r):
    """La punta di diamante al centro della ginocchiera prende luce a facce: lo spigolo è chiaro, la faccia in alto a sinistra pure, quella in basso a destra resta nera."""
    d = piastra(SCUDO, .015, 'ferro', base=.62)(r); u, w = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1] * 2 - 1; a, y = np.abs(u), w + .06; H = np.where(y < 0, .60, .68); H = H + .10; q = np.maximum(a / .66 + np.abs(y) / H * .42, np.abs(y) / H + a * .18); f = liscio(.0100, .0112, r.g_b); n = r.n(.012, 3)
    d['c'] = d['c'] * mix(np.ones(3), 0 * f[..., None] + 1, f); ac = r.pieno('#473727') * (.55 + .75 * n)[..., None] * (1.0 - .34 * np.sign(u) * liscio(0, .02, a) - .34 * np.clip(y / .5, -1, 1))[..., None] * (1.35 - 1.05 * liscio(.05, .85, a))[..., None]; sf = np.clip(1 - np.abs(np.abs(y) / H - a / .66 * .80) / .05, 0, 1) * f; d['c'] = mix(d['c'], ac * (1 - .45 * sf)[..., None], f * .90); d['h'] = d['h'] - sf * .0012; d['m'] = d['m'] * (1 - f) + .40 * f; d['r'] = np.maximum(d['r'] * (1 - f) + (.50 + .16 * n) * f, .44)
    po = liscio(.70, .66, np.maximum(a, np.abs(w))); d['c'] = d['c'] * (1 - .55 * po)[..., None]; d['r'] = np.minimum(d['r'] + .12 * po, 1); return d
def d_scudetto(r):
    """Secondo strato della ginocchiera (undicesimo giro: "vuota"): acciaio nero a due facce, tre frecce di bronzo in rilievo una dentro l'altra e in alto una gemma rossa a rombo nel suo castone. La forma è la stessa della rete (gambe.disegno_ginocchio)."""
    import gambe
    u, w = r.p.Amap['uw'][..., 0], -(r.p.Amap['uw'][..., 1] * 2 - 1); T = r.p.Amap['fr'][..., 0]; a = np.abs(u); n, g = r.n(.012, 3), r.n(.045, 2); c_, _ = gambe.disegno_ginocchio(u, w, T); go = 1 - (a / .34 + np.abs(w - .46) / .34)
    d = metallo(r, .5 + 0 * a, .0002, 'ferro', .46, met=.44, ruv=.52, contr=.15); d['c'] = d['c'] * ((1.10 - .28 * np.sign(u) * liscio(0, .02, a)) * (.75 + .5 * g))[..., None]; d['m'] = 0 * a + .40; om = np.clip(liscio(.0, .10, c_) * liscio(.34, .16, c_), 0, 1); d['c'] = d['c'] * (1 - .75 * om)[..., None]
    k = bronzo_vivo(r, 7.0 * np.clip(c_ * 1.15, 0, 1), .66); d = su(d, k, liscio(.20, .30, c_)); d['c'] = mix(d['c'], hx('#D2A468'), liscio(.80, .97, c_) * np.clip(n * 2.6 - .55, .15, 1) * .75)
    k = bronzo_vivo(r, 3.0 * np.clip(1 - np.abs(go - .10) / .09, 0, 1), .66); d = su(d, k, liscio(-.01, .02, go)); f = liscio(.19, .22, go); fa = np.where(w > .46, 1.35, .80) * np.where(u < 0, 1.15, .85); ge = hx('#7A1712') * (sfoca(fa, .0006 * r.ppm) * (.85 + .3 * n))[..., None]; d['c'] = mix(d['c'] * (1 - .6 * np.clip(1 - np.abs(go - .195) / .03, 0, 1))[..., None], ge, f); d['m'] = d['m'] * (1 - f) + .08 * f; d['r'] = d['r'] * (1 - f) + .26 * f
    return bordo_oro(finitura(d, r, forza=.5), r, r.g_b, .0026, .0018, base=.62)
def d_calzoni(r):
    """Lana scura: le pieghe grosse stanno nella rete, qui le valli strette e la polvere sulle creste."""
    import gambe
    d = finitura(trama.d_pantaloni(r), r, '#0D0808', .5); a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; M = sfoca(gambe.pieghe(z, a), .0015 * r.ppm); L = sfoca(M, .020 * r.ppm); e = np.clip((M - L) / .0045, -1, 1); d['h'] = d['h'] + (M - L) * 1.35; d['c'] = d['c'] * (1 + .20 * np.maximum(e, 0) - .26 * np.maximum(-e, 0))[..., None]; d['r'] = np.maximum(d['r'], .80); d['m'][:] = 0; return d
MAT = dict(bronzo=d_bronzo, oro=d_bronzo, braccio=d_braccio, scollo=d_scollo, volto=d_volto, occhio=d_occhio, mano=d_mano, capelli=d_capelli, massa=d_massa, gilet=d_gilet, emblema=d_emblema, fibbia=d_fibbia, placca=d_placca, dorso=d_dorso, borchia=d_borchia, tabarro=opaca(trama.d_tabarro), dietro_rosso=opaca(trama.d_dietro_rosso), dietro_blu=opaca(trama.d_dietro_blu), striscia=opaca(trama.d_striscia), straccio=opaca(trama.d_straccio), calzoni=d_calzoni)
PELLI = ('volto', 'scollo', 'braccio', 'mano')
def dipingi(r):
    """Dipinge il pezzo e tiene i materiali credibili sotto il cielo del gioco: cuoio e stoffa non diventano mai plastica."""
    d = _dipingi(r)
    if r.p.nome.startswith('occhio'): return d
    n = 1 - np.clip(d['m'] * 2.5, 0, 1); lim = .60 if r.p.mat == 'braccio' else .68 if r.p.mat in PELLI else .70 if r.p.mat == 'capelli' else .85 if r.p.mat == 'massa' else .52 if r.p.nome.startswith(LUCIDI) else .80; d['r'] = np.maximum(d['r'], lim * n + .34 * (1 - n)); return d
LUCIDI = ('gambale', 'schiniero', 'tomaia', 'lamina', 'laminb', 'linguetta', 'tallone', 'bracciale', 'cavigliera', 'cinghietta')
def _dipingi(r):
    n = r.p.nome
    for k, f in PEZZI.items():
        if n.startswith(k + '_') or n == k: return f(r)
    if n.startswith("occhio"): return d_occhio(r)
    f = MAT.get(r.p.mat); return f(r) if f else finitura(getattr(trama, 'd_' + r.p.mat)(r), r)
