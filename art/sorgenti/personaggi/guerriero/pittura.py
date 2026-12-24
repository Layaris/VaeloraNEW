"""Pittura del Guerriero, tutta nostra: per ogni pezzo una funzione che parte dai materiali di trama.py e dai rilievi di scultura.py.
Le immagini di riferimento servono solo a guardare e misurare: qui dentro non entra neanche un loro pixel."""
import math, functools
import numpy as np
from PIL import Image
import trama, scultura, disegni
from trama import hx, mix, tela, cuoio, ferro, oro_su, cucitura, spigolo, borchie, fascia, pelle, fila, rumore, voluta, ramo, Foglio, sfoca, ridim, lum
from geo import liscio, interp, norm
RAMPE = dict(oro=('#0F0B07', '#34261A', '#634D30', '#987A4B'), bronzo=('#0E0A06', '#2B2016', '#55432B', '#877049'), ferro=('#120E0C', '#2C2521', '#4B423B', '#756A5F'))
def rampa(t, nome): X = [0, .34, .70, 1]; P = [hx(k) for k in RAMPE[nome]]; return np.stack([np.interp(t, X, [q[i] for q in P]) for i in range(3)], -1)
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
def metallo(r, H, alto, nome='oro', base=.5, met=.55, ruv=.50, contr=1.0):
    """Metallo antico: il colore segue l'altezza del rilievo (scuro in fondo, caldo in cima), con macchie e graffi."""
    f, g = r.n(.0040, 3), r.n(.030, 3); s1, s2 = .010 * r.ppm, .035 * r.ppm; de = (H - sfoca(H, s1)) * 5.5 + (H - sfoca(H, s2)) * 2.4; t = np.clip(base + de * contr + (f - .5) * .16 + (g - .5) * .16, 0, 1); sg = trama.graffi(r.h, r.w, int(r.W * r.H * 12000), .02 * r.ppm, s=int(r.w) + 5)
    c = rampa(t, nome) * (1 + .22 * sg)[..., None]; return dict(c=c, h=H * alto + (f - .5) * .00025 - sg * .00012, r=np.clip(ruv + .20 * (1 - t) - .10 * t + .10 * (f - .5), .34, .95), m=met * np.clip(.35 + t, 0, 1))

# ---------------------------------------------------------------- pelle, volto, occhi
def vene(d, r, q): d['h'] = d['h'] + sfoca(q, .0022 * r.ppm) * .0009; d['c'] = d['c'] * mix(np.ones(3), np.array([.96, .98, 1.0]), sfoca(q, .0022 * r.ppm) * .7); return d
def d_braccio(r):
    import braccia
    T, A = r.p.Amap['arto'][..., 0], r.p.Amap['arto'][..., 1]; d = pelle(r); st = 2; ss = lambda x: ridim(x, r.h, r.w, Image.BILINEAR); T2, A2 = T[::st, ::st], A[::st, ::st]; M, M0 = ss(braccia.muscoli(T2, A2, 2.2)), ss(braccia.muscoli(T2, A2, .75)); d['h'] = d['h'] + sfoca(M - M0, .0010 * r.ppm) * .8      # solo il dettaglio che la rete non ha
    cav = np.clip((sfoca(M, .010 * r.ppm) - sfoca(M, .0015 * r.ppm)) / .0030, 0, 1); d['c'] = d['c'] * mix(np.ones(3), np.array([.88, .78, .72]), cav * .7); lu = np.clip((sfoca(M, .003 * r.ppm) - sfoca(M, .025 * r.ppm)) / .005, 0, 1); d['c'] = d['c'] * (1 + .06 * lu)[..., None]; d['r'] = d['r'] - .05 * lu
    gom = np.exp(-((T - 1.0) / .07) ** 2 - ((np.abs(A) - math.pi) / .7) ** 2); d['c'] = d['c'] * mix(np.ones(3), np.array([1.0, .86, .80]), gom * .6); return vene(d, r, braccia.vene(T, A))
def d_scollo(r):
    d = pelle(r); x, y, z = np.abs(r.P[..., 0]), r.P[..., 1], r.P[..., 2]; av = liscio(.0, -.05, y); q = lambda e, w: np.exp(-(e / w) ** 2)
    st = q(x, .0055) * liscio(1.500, 1.480, z) * liscio(1.30, 1.36, z); cl = q(z - 1.520 - .10 * x - .35 * np.clip(x - .055, 0, 1), .0065) * liscio(.012, .022, x) * liscio(.135, .10, x); fo = q(np.hypot(x / .015, (z - 1.522) / .012), 1); scm = q(x - np.interp(z, [1.525, 1.60], [.014, .052]), .0055) * liscio(1.525, 1.535, z) * liscio(1.625, 1.60, z); pet = q(z - 1.360 - .6 * np.clip(x - .02, 0, 1) ** 1.5, .010) * liscio(.02, .04, x)
    h = av * (cl * .0040 + scm * .0032 - st * .0042 - fo * .0045 - pet * .003); d['h'] = d['h'] + h; cav = np.clip(st + fo + pet, 0, 1) * av; d['c'] = d['c'] * mix(np.ones(3), np.array([.86, .76, .70]), cav * .6); d['c'] = d['c'] * (1 + .05 * (cl + scm) * av)[..., None]; return d
def d_mano(r):
    from vestiti import guanto
    d = pelle(r); c = r.ctx; st = 2; Q = r.P[::st, ::st].reshape(-1, 3); g = guanto(c, Q, True).reshape(r.P[::st, ::st].shape[:2]); g = sfoca(ridim(g, r.h, r.w, Image.BILINEAR), .0012 * r.ppm); f = np.clip(g / .05 + .5, 0, 1); k = cuoio(r, '#2A211D', .45, .60); d = su(d, k, f); e = np.abs(g) / .9; orl = np.clip(1 - np.abs(g - .06) / .05, 0, 1); d['h'] = d['h'] + f * .0011 + orl * .0007; d['c'] = d['c'] * (1 - .45 * np.clip(1 - np.abs(g + .02) / .06, 0, 1) * (1 - f))[..., None]; d = finitura(d, r, forza=.6 * 1.0); return d
PX_V = 5200
PALP_SU = [(.0265, 1.7445), (.0285, 1.7470), (.0320, 1.7491), (.0360, 1.7510), (.0400, 1.7520), (.0450, 1.7527), (.0500, 1.7521), (.0545, 1.7505), (.0585, 1.7496), (.0625, 1.7494)]      # orlo della palpebra di sopra, misurato con MISURA_OCCHI
@functools.lru_cache(None)
def segni_volto():
    """Disegno del volto sul piano di fronte (x, z), a mano: sopracciglia a peli, ciglia, piega della palpebra, linea della bocca, cicatrice."""
    W, H = .20, .20; z0 = 1.80; out = {}
    def foglio(): return Foglio(int(H * PX_V), int(W * PX_V), PX_V, 2)
    P = lambda x, z: (x + W / 2, z0 - z)
    rs = np.random.RandomState(4); f = foglio(); m = foglio(); cu = scultura.curva2
    asse = cu([(.0090, 1.7536), (.025, 1.7590), (.042, 1.7652), (.056, 1.7688), (.0675, 1.7668)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .12, .45, .75, 1], [.0034, .0041, .0040, .0033, .0004])
    for s in (-1, 1):
        g = np.vstack([asse + np.stack([0 * sp, sp], 1), (asse - np.stack([0 * sp, sp], 1))[::-1]]); m.area([P(s * x, z) for x, z in g])
        for _ in range(900):
            i = rs.randint(0, 78); b = asse[i] + [rs.normal(0, .0004), rs.uniform(-1, .75) * sp[i]]; t = i / 79; a = np.interp(t, [0, .2, .6, 1], [1.35, .85, .32, -.25]) + rs.normal(0, .14) - .25 * (b[1] - asse[i][1]) / max(sp[i], 1e-4); L = rs.uniform(.0040, .0072) * np.interp(t, [0, .3, 1], [.8, 1, .7]); q = [b + np.array([math.cos(a - .22 * k), math.sin(a - .22 * k)]) * L * k for k in (0, .5, 1)]; f.affusola([P(s * x, z) for x, z in q], .00055, .00015)
    out['peli'], out['ciglio'] = f.mappa(), sfoca(m.mappa(), 4); f = foglio(); l = foglio(); bo = foglio(); ci = foglio(); ru = foglio()
    for s in (-1, 1):
        f.affusola([P(s * x, z) for x, z in cu(PALP_SU, 40)], .0013, .0022)
        l.affusola([P(s * x, z) for x, z in cu([(x, z + .0042) for x, z in PALP_SU], 40)], .0007, .0007)
        ru.affusola([P(s * x, z) for x, z in cu([(.0060, 1.7490), (.0070, 1.7560), (.0055, 1.7620)], 12)], .0010, .0003); ru.affusola([P(s * x, z) for x, z in cu([(.021, 1.7345), (.031, 1.7310), (.042, 1.7325)], 12)], .0008, .0002)
    [bo.affusola([P(s * x, z) for x, z in cu([(.0268, 1.6661), (.0235, 1.6659), (.0170, 1.6654)], 30)], .0006, .0004) for s in (-1, 1)]
    ci.affusola([P(x, z) for x, z in cu([(-.0590, 1.7360), (-.0592, 1.7280), (-.0588, 1.7205)], 20)], .0007, .0004)
    out.update(ciglia=f.mappa(), piega=sfoca(l.mappa(), 2), bocca=sfoca(bo.mappa(), 1.2), cicatrice=sfoca(ci.mappa(), 1.2), rughe=sfoca(ru.mappa(), 3)); return out
def leggi_segni(x, z):
    out = {}; X, Y = np.clip((x + .10) * PX_V, 0, .20 * PX_V - 2.01), np.clip((1.80 - z) * PX_V, 0, .20 * PX_V - 2.01); a, b = X.astype(int), Y.astype(int); fx, fy = X - a, Y - b
    for n, k in segni_volto().items(): out[n] = k[b, a] * (1 - fx) * (1 - fy) + k[b, a + 1] * fx * (1 - fy) + k[b + 1, a] * (1 - fx) * fy + k[b + 1, a + 1] * fx * fy
    return out
def d_volto(r):
    """Volto giovane, duro: incarnato a zone, sopracciglia a peli, bordo degli occhi scuro, labbra naturali, cicatrice sottile."""
    import volto
    c = r.ctx; d = pelle(r, vene=0.0); d['h'] = d['h'] + (r.n(.0011, 2) - .5) * .00012; P = volto.disfa(r.P, c.testa0); x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); av = liscio(-.055, -.095, y); G = lambda cx, sx, cz, sz: np.exp(-((ax - cx) / sx) ** 2 - ((z - cz) / sz) ** 2); T = lambda col, f: d.__setitem__('c', d['c'] * mix(np.ones(3), np.array(col), np.clip(f, 0, 1)))
    T((1.03, .92, .88), av * (.30 * G(.044, .020, 1.708, .014) + .9 * G(0, .012, 1.699, .010) + .3 * G(0, .02, 1.630, .012))); T((1.0, .84, .78), .8 * np.exp(-((ax - .094) / .010) ** 2) * liscio(1.69, 1.70, z)); T((1.03, 1.0, .92), av * .5 * G(0, .05, 1.79, .02)); T((.62, .50, .44), av * (.80 * G(.040, .020, 1.7555, .0042) + .75 * G(.0235, .0065, 1.7500, .0085))); T((.80, .70, .65), av * .85 * G(.040, .018, 1.7365, .0045)); T((.82, .90, .97), av * (.30 + .3 * (r.n(.0016, 2) - .5)) * liscio(1.680, 1.655, z) * liscio(1.605, 1.620, z)); T((.90, .84, .80), av * .2 * G(.058, .012, 1.672, .016))
    T((.34, .22, .18), av * .9 * np.exp(-((ax - .0088) / .0040) ** 2 - ((z - 1.6885) / .0021) ** 2)); T((.76, .64, .58), av * (.45 * np.exp(-((ax - .0212 + .35 * (z - 1.697)) / .0020) ** 2 - ((z - 1.6955) / .0065) ** 2) + .30 * np.exp(-((ax - .0125) / .0050) ** 2 - ((z - 1.725) / .016) ** 2) + .35 * G(0, .013, 1.6525, .0035) + .06 * G(.050, .012, 1.682, .020))); T((.87, .81, .78), av * .55 * np.exp(-(np.hypot((ax - .058 + .026 * (tt := np.clip(((ax - .058) * -.026 + (z - 1.700) * -.034) / .001832, 0, 1))), z - 1.700 + .034 * tt) / .0085) ** 2) * (1 - .4 * tt)); T((.80, .68, .62), av * .55 * np.exp(-((np.hypot((ax - .0125) / .0072, (z - 1.6955) / .0075) - 1) / .20) ** 2) * liscio(.0125, .0150, ax) * liscio(1.6885, 1.6910, z)); T((1.18, 1.16, 1.13), av * (.9 * G(0, .0026, 1.717, .020) + .5 * G(0, .0065, 1.7005, .006) + .55 * G(.047, .012, 1.713, .009)))
    T((.80, .70, .65), .9 * liscio(-.25, -.75, r.nor[..., 2]) * liscio(1.665, 1.650, z) * liscio(.02, -.03, y))      # sotto la mandibola: il volto si stacca dal collo
    T((1.10, 1.06, 1.03), av * (.8 * np.exp(-((ax - .0052) / .0016) ** 2 - ((z - 1.6755) / .0032) ** 2) + .7 * np.exp(-((z - 1.6722 + .20 * np.abs(ax - .006)) / .0010) ** 2) * liscio(.022, .012, ax))); T((.84, .76, .72), av * .6 * G(0, .0028, 1.6775, .0050))      # solco sopra il labbro e bordo chiaro
    T((.80, .72, .72), av * liscio(1.6632, 1.6642, z) * liscio(.0012, -.0010, z - 1.6735 + .19 * np.abs(ax - .005)) * liscio(.026, .020, ax))
    s = leggi_segni(x, z); f = av
    lab = np.clip(1 - np.maximum(ax / .0268 - 1 + 1, 0) ** 2.2 - np.where(z > 1.6628, (z - 1.6628) / np.where(ax < .006, (.0068 + ax * .50), .0112 * np.clip(1.07 - ax / .0300, 0, 1) + 1e-5), (1.6628 - z) / (.0104 * np.clip(1 - (ax / .0240) ** 2, 0, 1) ** .9 + 1e-5)) ** 2, 0, 1); lab = np.clip(lab * 3.2, 0, 1) * f; lc = np.where((z > 1.6628)[..., None], hx('#7E3D2F'), hx('#9C5A49')); d['c'] = mix(d['c'], lc * (.92 + .16 * r.n(.0016, 2)[..., None]), sfoca(lab, .0008 * r.ppm) * .88); d['r'] = d['r'] - .12 * lab
    d['h'] = d['h'] - f * s['bocca'] * .0010 - f * s['piega'] * .0009 - f * s['rughe'] * .0008 - f * s['cicatrice'] * .0014 + f * (s['ciglio'] * .0018 + s['peli'] * .0010); d['c'] = mix(d['c'], hx('#3B1A13'), f * s['bocca'] * .85); d['c'] = mix(d['c'], hx('#5A2E20'), f * np.clip(s['piega'] * .7 + s['rughe'] * .45, 0, 1)); d['c'] = mix(d['c'], hx('#5E2F22'), f * s['cicatrice'] * .75); d['c'] = mix(d['c'], hx('#1A100B'), f * np.clip(s['ciglio'] * .74 + s['peli'] * .85, 0, .97)); d['c'] = mix(d['c'], hx('#120A07'), f * np.clip(s['ciglia'] * 1.1, 0, .90)); d['r'] = d['r'] + .22 * f * s['ciglio']
    cu = c.capelli_campo(x, y, z) * (1 - .0 * f); d['c'] = mix(d['c'], hx('#17100C'), cu); d['r'] = d['r'] + .30 * cu; return d
def d_occhio(r):
    cc, rr = r.ctx.occhio_l if r.p.nome.endswith('l') else r.ctx.occhio_r; X, Z = (r.P[..., 0] - cc[0]) / rr, (r.P[..., 2] - cc[2]) / rr; q = np.hypot(X, Z); a = np.arctan2(Z, X); ri = .46; f = rumore(r.h, r.w, 2.0, 2, 5); fib = .5 + .5 * np.sin(a * 46 + 5 * np.sin(a * 9)) * .6 + (f - .5) * .5
    ri = .0062 / rr; c = mix(r.pieno('#8F8379'), r.pieno('#77544A'), np.clip((np.abs(X) - .50) * 1.8, 0, .8)); c = c * (1 - .62 * liscio(.10, .46, Z))[..., None]; t = np.clip(q / ri, 0, 1); iride = mix(r.pieno('#2B1D15'), r.pieno('#80634D'), np.clip(fib * .8 * liscio(.35, .7, t) * liscio(.6, -.8, Z / ri), 0, 1)); iride = mix(iride, r.pieno('#0C0604'), np.clip(liscio(.78, .98, t) + liscio(.48, .40, t), 0, 1)); iride = iride * (1 - .45 * np.clip(Z / ri * 1.2, 0, 1))[..., None]; c = mix(c, iride, liscio(ri + .03, ri - .02, q))
    lu = np.clip(1.6 - np.hypot(X + .10, Z - .10) / .055, 0, 1); c = mix(c, np.ones(3) * .92, np.clip(lu, 0, 1)); z = np.zeros((r.h, r.w)); return dict(c=c, h=z, r=z + .50, m=z)

# ---------------------------------------------------------------- capelli
def ciocche_fili(u, v, seme, w, h):
    """Fili di capelli: chiaro e scuro lungo la ciocca, larghezze diverse."""
    a = ridim(np.random.RandomState(seme).rand(3, max(4, w // 2)), h, w); b = ridim(np.random.RandomState(seme + 1).rand(4, max(4, w // 7)), h, w); c = ridim(np.random.RandomState(seme + 2).rand(5, max(3, w // 22)), h, w); return np.clip(.40 * a + .35 * b + .30 * c - .02, 0, 1)
CAP = ('#0A0605', '#1A110D', '#33221A', '#61422E')
def colore_capelli(t): P = [hx(k) for k in CAP]; return np.stack([np.interp(t, [0, .35, .72, 1], [q[i] for q in P]) for i in range(3)], -1)
def d_capelli(r):
    """Tela a colonne: ogni colonna è una ciocca intera, piena alla radice, con la punta fine e qualche filo che si stacca."""
    import capelli
    n = capelli.TIPI; cw = r.w / n; c = np.zeros((r.h, r.w, 3)); A = np.zeros((r.h, r.w)); K = np.zeros((r.h, r.w)); v = (r.V / r.H)[:, :1]; TG = [[(0, 1.0, 1.0)], [(-.22, .97, .74), (.40, .90, .46)], [(-.45, .84, .44), (.06, 1.0, .66), (.58, .78, .34)], [(.18, 1.0, .80), (-.55, .80, .36)], [(0, 1.0, .9)]]
    for k in range(n):
        x0, x1 = int(round(k * cw)), int(round((k + 1) * cw)); w = x1 - x0; u = ((np.arange(w) + .5) / w * 2 - 1)[None]; f = ciocche_fili(u, v, 60 + k * 5, w, r.h); 
        A[:, x0:x1] = 1; K[:, x0:x1] = f * (1 - .25 * np.abs(u) ** 2)
    lu = np.exp(-((r.V / r.H - .38 - .12 * (K - .5)) / .10) ** 2); t = np.clip(K * 1.10 - .16 + .34 * lu * K * 1.4, 0, 1) * np.interp(r.V / r.H, [0, .10, 1], [.35, .9, 1.]); return dict(c=colore_capelli(t), h=K * .0016, r=.80 - .16 * K, m=0 * K, a=A)
def d_massa(r):
    f = ciocche_fili(r.U, r.V, 300, r.w, r.h); v = r.V / r.H; g = ridim(np.random.RandomState(9).rand(1, max(4, int(r.W / .012))) * np.ones((2, 1)), r.h, r.w); t = np.clip(f * .95 - .18, 0, 1) * .8; den = .70 + .30 * g; return dict(c=colore_capelli(t), h=f * .0016, r=.86 - .10 * f, m=0 * f, a=(v < den).astype(float))

# ---------------------------------------------------------------- busto
BLU, ROSSO, CUOIO = '#3C4256', '#4E2119', '#4A2A1C'
def d_gilet(r):
    """Stoffa blu notte, pannello rosso sul fianco con filetto d'oro, ricamo di nuvole e fiamme; dietro pezze di cuoio blu cucite e riccioli."""
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = tela(r, BLU, col2='#292E3C', usura=.6); fr = y < .0; lim = np.where(fr, interp(z, [1.2, 1.30, 1.36, 1.42, 1.47, 1.53, 1.58], [.156, .152, .148, .142, .140, .148, .166]), interp(z, [1.2, 1.35, 1.5], [.160, .170, .19])); pan = liscio(-.0008, .0008, ax - lim); d = su(d, tela(r, ROSSO, col2='#401A18', usura=.6), pan)
    P = piani(); i = np.clip((1.60 - z) * 2600, 0, P['a'].shape[0] - 1).astype(int); j = np.clip(ax * 2600, 0, P['a'].shape[1] - 1).astype(int); o = np.where(fr, P['a'][i, j], P['b'][i, j]) * (z < 1.565); fil = np.clip(1.4 - np.abs(ax - lim + .004) / .0016, 0, 1) + .8 * np.clip(1.4 - np.abs(ax - lim - .006) / .0008, 0, 1); cons = np.clip(r.n(.010, 3) * 3.6 - .55, 0, 1)
    cu = np.clip(1.4 - np.abs(ax - interp(z, [1.2, 1.35, 1.5, 1.6], [.092, .108, .126, .10])) / .0012, 0, 1) * ~fr + np.clip(1.4 - np.abs(z - 1.300 - .10 * ax) / .0012, 0, 1) * ~fr + np.clip(1.4 - np.abs(z - 1.470 + .08 * ax) / .0012, 0, 1) * ~fr; d['h'] = d['h'] - np.clip(cu, 0, 1) * .0014; br_ = np.where(fr, liscio(.011, .008, np.abs(ax - lim + .008 + .010 * (r.n(.030, 2) - .5))) * liscio(.50, .60, r.n(.0050, 3)) * liscio(1.27, 1.30, z), 0); d = oro_su(d, r, np.clip(np.maximum(o, fil) * cons, 0, 1), .0012, '#93703F', metallo=.6, ruv=.45); k_ = br_ * (.55 + .45 * r.n(.004, 2)); d['c'] = mix(d['c'], hx('#7D5C31'), np.clip(k_, 0, 1) * .85); d['h'] = d['h'] + br_ * .0012      # broccato d'oro consumato lungo la cucitura: filo, non metallo
    fas = np.where(fr, 0, liscio(.0125, .0118, np.abs(ax - .1365))); ff = np.where(fr, 0, np.clip(1.4 - np.abs(np.abs(ax - .1365) - .0120) / .0012, 0, 1)); d['c'] = mix(d['c'], d['c'] * .55 + hx('#2A1A12') * .4, fas * (1 - np.clip(o, 0, 1))); d = oro_su(d, r, ff, .0012, '#A5834F', metallo=.6, ruv=.45)
    mac = np.clip(r.n(.016, 4) * 4 - 2.65, 0, 1) * (1 - pan); d['c'] = mix(d['c'], hx('#562723'), mac * .55); return finitura(d, r, '#0C0B10', .6)
@functools.lru_cache(None)
def piani():
    p = 2600; h, w = int(.46 * p), int(.27 * p); a = Foglio(h, w, p, 2); Z = lambda z: 1.60 - z
    # davanti: ramo di nuvole e lingue di fiamma che sale lungo il pannello rosso
    disegni.tralcio(a, [(.078, Z(1.235)), (.096, Z(1.275)), (.084, Z(1.32)), (.102, Z(1.365)), (.098, Z(1.42)), (.108, Z(1.47))], .0135, 7, .0026); disegni.tralcio(a, [(.128, Z(1.30)), (.140, Z(1.35)), (.132, Z(1.40)), (.150, Z(1.45))], .0105, 4, .0024, -1)
    for x, z, L, g in ((.104, 1.350, .040, -2.2), (.116, 1.378, .036, -2.4), (.128, 1.412, .036, -2.3), (.093, 1.300, .034, -2.5)): q = np.array([math.cos(g), math.sin(g)]); a.affusola(scultura.curva2([(x, Z(z)), (x + q[0] * L * .6 + .004, Z(z) + q[1] * L * .4), (x + q[0] * L, Z(z) + q[1] * L)], 14), .0046, .0006)
    b = Foglio(h, w, p, 2)
    disegni.tralcio(b, [(.030, Z(1.262)), (.062, Z(1.275)), (.088, Z(1.262)), (.104, Z(1.30))], .0125, 4, .0026); disegni.tralcio(b, [(.100, Z(1.53)), (.075, Z(1.552)), (.045, Z(1.548))], .0100, 3, .0024)
    for q in np.arange(1.24, 1.60, .030): b.linea([(.1265, Z(q)), (.1365, Z(q + .012)), (.1465, Z(q)), (.1365, Z(q - .012))], .0024, True); b.tondo(.1365, Z(q), .0032); b.linea([(.1265, Z(q + .015)), (.1465, Z(q + .015))], .0016)
    return dict(a=a.mappa(), b=b.mappa())
def cinghia(col=CUOIO, passo=.048, br=.0048):
    def f(r): return finitura(fascia(r, col, passo, br), r, '#120B08', .9)
    return f
def d_emblema(r):
    """Bronzo dorato antico: il drago arrotolato nel suo cerchio, scuro negli incavi."""
    U, W = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H, m = tavoletta(scultura.drago(), U, W); return metallo(r, H, .017, 'oro', .50)
def d_fibbia(r): H, m = tavoletta(scultura.belva(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return metallo(r, H, .022, 'oro', .50 + .22 * liscio(.55, .85, 2 * np.hypot(r.p.Amap['tav'][..., 0] - .5, r.p.Amap['tav'][..., 1] - .5)))
def d_placca(r):
    H, m = tavoletta(scultura.muso(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); d = metallo(r, H, .013, 'bronzo', .66, met=.34, ruv=.60, contr=.42); return d
def d_bracciale(r):
    """Cuoio nero a fasce sovrapposte, cinghie rosse con fibbiette dorate."""
    d = cuoio(r, '#2B2320', .8, .56); v = r.p.Amap['tav'][..., 0]; 
    for q in (.16, .30, .44, .58, .72, .86): e = (v - q) * .22; d['h'] = d['h'] + liscio(-.0004, .0004, e) * np.exp(-np.clip(e, 0, 1) / .016) * .0018; d['c'] = d['c'] * (1 - .35 * np.clip(1 - np.abs(e) / .0016, 0, 1))[..., None]
    a = r.p.Amap['tav'][..., 1]; f = np.zeros_like(v)
    for q in (.14, .52, .86): e = np.abs(v - q) * .22; b = liscio(.0105, .0095, e); d = su(d, cuoio(r, '#502924', .8, .55), b); d['h'] = d['h'] + b * .0020; d = cucitura(d, r, .0100 - e, .0022, .0060, '#6E5236'); f = np.maximum(f, np.clip(1.3 - np.abs(e - .0098) / .0010, 0, 1) * .55); s = np.abs(((a * 7) % 1) - .5) / 7 * .33; f = np.maximum(f, np.sqrt(np.clip(1 - (e / .0044) ** 2 - (s / .0044) ** 2, 0, 1)))
    return finitura(oro_su(d, r, np.clip(f * 1.4, 0, 1), .0018, '#75593A', metallo=.45, ruv=.5), r)
def bordo_oro(d, r, b, larg=.0032, alto=.0016, col='#75593A'): return oro_su(d, r, np.clip(1.5 - np.abs(b - larg) / larg * 1.5, 0, 1), alto, col, metallo=.45, ruv=.5)
def d_dorso(r): d = cuoio(r, '#2B2320', .7, .56); f = r.foglio(); voluta(f, r.W * .5, r.H * .45, .012, .5, 1, sp=.0026); d = oro_su(d, r, f.mappa(), .0014, metallo=.45, ruv=.5); return finitura(bordo_oro(d, r, r.g_b), r)

# ---------------------------------------------------------------- gambe
def d_gambale(r):
    """Stivale alto di cuoio nero: cuciture verticali, toppe sovrapposte, due cinghie con borchie."""
    d = cuoio(r, '#211A17', .8, .55); a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]
    for q in (-.5, .5, -math.pi, math.pi, 1.75, -1.75): e = np.abs(a - q) * .07; k = np.clip(1.3 - e / .0012, 0, 1); d['h'] = d['h'] - k * .0014; d['c'] = d['c'] * (1 - .4 * k)[..., None]; d = cucitura(d, r, e, .0048, .0065, '#7A5A3A')
    for q, k in ((.405, .02), (.345, -.015), (.285, .018)): e = z - q - k * np.sin(a * 1.5); d['h'] = d['h'] + liscio(.0004, -.0004, e) * np.exp(np.clip(e, -1, 0) / .02) * .0018; d['c'] = d['c'] * (1 - .4 * np.clip(1.2 - np.abs(e) / .0014, 0, 1))[..., None]; d = cucitura(d, r, -e, .0055, .0065, '#7A5A3A')
    f = np.zeros_like(a)
    for q, w in ((.462, .0135), (.200, .0100)): e = np.abs(z - q); b = liscio(w, w - .001, e); d = su(d, cuoio(r, '#5E3320', .9, .55), b); d['h'] = d['h'] + b * .0024; d = cucitura(d, r, w - e, .0024, .0060, '#6E5236'); s = np.abs(((a / .42) % 1) - .5) * .42 * .075; f = np.maximum(f, np.sqrt(np.clip(1 - (e / .0048) ** 2 - (s / .0048) ** 2, 0, 1)))
    return finitura(oro_su(d, r, np.clip(f * 1.4, 0, 1), .0020, '#75593A', metallo=.45, ruv=.5), r)
def piastra(tav, alto=.010, nome='ferro', oro=True, base=.44):
    def f(r):
        H, m = tavoletta(tav(), r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]); d = metallo(r, H, alto, nome, base, met=.34, ruv=.60, contr=.36); t = tav(); O, _ = tavoletta(dict(h=t['o'], m=t['m']), r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]); g = np.clip(O, 0, 1); k = metallo(r, H, alto, 'oro', base + .08, met=.36, ruv=.56, contr=.55); d['c'] = mix(d['c'], k['c'], g); return bordo_oro(d, r, r.g_b, .0052, .0022)
    return f
def d_cavigliera(r): d = cuoio(r, '#4A2B1D', .9, .55); f = r.foglio(); [voluta(f, x, r.H * .55, .010, i * 1.0, 1 if i % 2 else -1, sp=.0026) for i, x in enumerate(fila(0, r.W, .045))]; d = oro_su(d, r, f.mappa(), .0014, metallo=.45, ruv=.5); return finitura(bordo_oro(d, r, r.g_b, .0040), r)
def d_perno(r): q = np.hypot(r.U - .03, (r.V - .03) * .74) / .021; H = np.clip(1 - np.abs(q - .82) / .14, 0, 1) * .5 + np.sqrt(np.clip(1 - (q / .46) ** 2, 0, 1)) * .8 + .15; return metallo(r, H, .004, 'oro', .48)
def d_borchia(r): q = np.hypot(r.U - .03, r.V - .03) / .03; a = np.arctan2(r.V - .03, r.U - .03); H = np.clip(1 - np.abs(q - .88) / .12, 0, 1) * .6 + np.clip(1 - np.abs(q - .50) / .07, 0, 1) * .4 + np.sqrt(np.clip(1 - (q / .26) ** 2, 0, 1)) * .8 + .35 * np.clip(np.cos(a * 8) * 2 - .7, 0, 1) * (np.abs(q - .69) < .11); return metallo(r, H, .0045, 'oro', .46)
def d_tomaia(r): return finitura(trama.d_tomaia(r), r)
def d_lamina(r): return finitura(bordo_oro(cuoio(r, '#2E2520', .9, .55), r, r.g_b), r)
def d_puntale(r): d = metallo(r, .5 + 0 * r.U, .0006, 'bronzo', .50, met=.5, ruv=.5); return bordo_oro(d, r, r.g_b, .0030)
def d_suola(r): d = cuoio(r, '#3E352E', 1.0, .70); d['c'] = mix(d['c'], hx('#7C6C58'), r.n(.02, 4) * .4); return d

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
    sg = trama.graffi(r.h, r.w, int(r.W * r.H * 2600), .06 * r.ppm, 2, s=int(r.w) + 3); d['c'] = d['c'] * (1 + .45 * sg)[..., None] + .02 * sg[..., None]; d['h'] = d['h'] - sg * .0004; return d
def bordo_spesso(d, r, b, largo, dentro, passo=.026):
    """Orlo di bronzo battuto: due labbri rilevati, in mezzo un canale scuro o una fascia di cuoio rosso, un chiodo ogni passo."""
    f = liscio(largo, largo - .0008, b); H = np.zeros(b.shape); lab = np.maximum(np.clip(1 - np.abs(b - .0022) / .0022, 0, 1), np.clip(1 - np.abs(b - largo + .0017) / .0017, 0, 1)) ** .6; l = r.g_l; ch = np.sqrt(np.clip(1 - (((l / passo) % 1 - .5) * passo / .0046) ** 2 - ((b - largo * .53) / .0046) ** 2, 0, 1)); H = np.maximum(lab * .8, ch)
    k = metallo(r, H, .0040, 'bronzo', .16, met=.24, ruv=.66, contr=.7); k['c'] = k['c'] * np.array([.74, .66, .56]); m = np.clip(np.maximum(lab, ch) * 2.2, 0, 1)
    if dentro is not None:
        z = dentro(r)
        for c_ in 'crm': k[c_] = mix(z[c_], k[c_], m) if c_ == 'c' else z[c_] * (1 - m) + k[c_] * m
    d = su(d, k, f); d['h'] = d['h'] + f * .0030 + H * f * .0022; om = np.clip(1 - np.abs(b - largo - .0025) / .0030, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; return d
def falda(col, quante, scalini, largo, dentro=None, passo=.026, base='cuoio', col2=None):
    def f(r):
        d = cuoio(r, col, 1.0, .66) if base == 'cuoio' else tela(r, col, usura=.7, col2=col2); d = lamelloni(d, r, quante, scalini) if base == 'cuoio' else cuciture_stoffa(d, r, quante)
        v = r.p.Amap['uv'][..., 1]; b = np.where(v < .10, .05, r.g_b); d = bordo_spesso(d, r, b, largo, dentro, passo); d = finitura(d, r); g = np.clip(d['m'] * 3, 0, 1); d['r'] = np.maximum(d['r'], .86 - .30 * g); d['m'] = np.minimum(d['m'], .40) * g; return d
    return f
def cuciture_stoffa(d, r, quante):
    """Pannello di stoffa pesante: cuciture verticali doppie e qualche rammendo."""
    u = r.p.Amap['uv'][..., 0]; e = np.abs((u * quante) % 1 - .5) / quante * r.W; d['h'] = d['h'] - np.clip(1 - e / .0016, 0, 1) * .0016 + np.clip(1 - np.abs(e - .004) / .003, 0, 1) * .0008; d['c'] = d['c'] * (1 - .40 * np.clip(1 - e / .0018, 0, 1))[..., None]; return cucitura(d, r, e, .0050, .0070, '#6E5F48')
def opaca(f):
    """Stoffa: mai lucida, l'oro dei ricami solo appena."""
    def g(r): d = finitura(f(r), r, '#0D0808', .5); m = np.clip(d['m'], 0, 1); d['r'] = np.maximum(d['r'], .88 - .20 * m); d['m'] = m * .15; return d
    return g

# ---------------------------------------------------------------- tavolette delle piastre: h rilievo, o dove è dorato
def _tav(c, o): return dict(h=sfoca(c.h, .004 * c.p), m=c.m, o=sfoca(o, .004 * c.p))
def _doppia(fa):
    @functools.lru_cache(None)
    def g(): c, d = scultura.Creta(*fa.dim), scultura.Creta(*fa.dim); fa(c, d); c.h = c.h + d.h; return dict(h=sfoca(c.h, .004 * c.p), m=c.m, o=np.clip(sfoca(d.h, .004 * c.p) * 14, 0, 1), p=c.p)
    return g
def _scudo(c, d):
    """Ginocchiera: scudo a punta con orlo grosso; in alto un rombo sfaccettato con la borchia, sotto due lame a freccia una sull'altra, ai lati due penne."""
    X, Y = np.meshgrid(c.x, c.y); a = np.abs(X); c.h = c.h + .16 * np.clip(1 - a, 0, 1); c.m[:] = 1
    for y0, alt in ((.02, .10), (.40, .10)): e = Y - (y0 + .62 - .80 * a); c.h = c.h + alt * np.clip(e / -.05, 0, 1) * np.exp(np.clip(e, -2, 0) / .5)      # lame: gradino a freccia, spesso in fondo e che muore in alto
    d.corda([(.93, -1), (.93, 1)], .11, .11, .34, spig=.35)
    for y0 in (.02, .40): d.corda([(0, y0 + .62), (.45, y0 + .25), (.92, y0 - .13)], .055, .040, .22, spig=.6)
    r = a / .46 + np.abs(Y + .38) / .50; k = r < 1; d.h = np.maximum(d.h, np.where(k, .16 + .30 * np.clip(1 - r, 0, 1) + .06 * np.clip(1 - np.abs(r - .52) / .08, 0, 1), 0)); d.m = np.maximum(d.m, k); d.corda([(0, -.90), (.47, -.38)], .055, .055, .32, spig=.5); d.corda([(.47, -.38), (0, .14)], .055, .055, .32, spig=.5); d.massa(0, -.38, .115, .125, .62, k=.01, spec=False)
    for P in ([(.50, -.62), (.66, -.74), (.80, -.95)], [(.56, -.44), (.70, -.52), (.84, -.70)], [(.56, -.24), (.70, -.28), (.84, -.42)]): d.corda(P, .060, .010, .20, .10, spig=.5)
    d.corda([(0, .10), (0, .66)], .060, .040, .26, spig=.7, spec=False); d.corda([(.12, .30), (.26, .20), (.40, .02)], .045, .008, .18, spig=.5); d.corda([(0, .72), (0, 1.0)], .10, .05, .30, spig=.7, spec=False)
_scudo.dim = (512, 1.0, 1.0)
def _ala(c, d):
    for s in (.16, .40, .64):
        t = np.linspace(0, 1, 30); x, y = s + .06, .12 - s * .40; q = .15 * (1 - .8 * t); d.corda(np.stack([x + np.cos(2.4 - t * 8.6) * q * .9, y + np.sin(2.4 - t * 8.6) * q * 1.6], 1), .045, .020, .15, liscia=False); d.corda([(x - .10, y + .30), (x + .06, y + .22), (x + .17, y - .10), (x + .20, y - .34)], .05, .008, .14, spig=.4)
    d.corda([(0, .75), (.12, .45), (.10, .10), (0, -.2)], .05, .02, .14, spig=.5); c.corda([(.05, .85), (.35, .30), (.75, -.05), (.98, -.10)], .10, .05, .10, spig=.6)
_ala.dim = (420, 1.0, 1.0)
def _tibia(c, d):
    c.corda([(0, -1), (0, 1)], .22, .16, .16, spig=.8, spec=False); d.corda([(0, -.95), (0, -.2), (0, .72)], .085, .040, .14, spig=.5, spec=False); d.corda([(.42, -.92), (.38, 0), (.30, .70)], .045, .03, .12, spig=.4); d.corda([(.0, .95), (.22, .80), (.45, .84), (.70, .70)], .06, .02, .14, spig=.4); d.corda([(.06, -.60), (.22, -.72), (.36, -.92)], .05, .01, .13, spig=.4); d.corda([(.06, -.10), (.20, -.22), (.34, -.42)], .045, .01, .12, spig=.4); c.corda([(.72, -.95), (.66, .0), (.62, .9)], .10, .08, .08)
_tibia.dim = (512, 1.0, 1.0)
SCUDO, ALA, TIBIA = _doppia(_scudo), _doppia(_ala), _doppia(_tibia)

PEZZI = dict(fascia_petto=cinghia('#452A1E', .055), cintura_alta=cinghia('#472B1F', .060, .0055), scudo=piastra(SCUDO, .016, 'bronzo', base=.74), ala=piastra(ALA, .013, 'bronzo', base=.62), tibia=piastra(TIBIA, .012, 'bronzo', base=.60), cavigliera=d_cavigliera, perno=d_perno, linguetta=d_lamina, lamina=d_lamina, puntale=d_puntale, suola=d_suola, sotto=d_suola, tomaia=d_tomaia, gambale=d_gambale, bracciale=d_bracciale, fascia_rossa=trama.d_treccia_piatta,
    falda_sopra=falda('#46291C', 3, (.55,), .0190, lambda r: cuoio(r, '#5F2B24', .8, .6), .028), falda_sotto=falda('#333A4E', 3, (), .0150, None, .032, 'tela', '#1F2433'), falda_rossa=falda('#3E211A', 2, (), .0170, lambda r: cuoio(r, '#5F2A22', .8), .036),
    lombare=lambda r: finitura(bordo_oro(cuoio(r, '#40291E', .9, .6), r, r.g_b, .0036, .0020), r), croce=cinghia('#462C20', .040, .0050), cinta=cinghia('#462C20', .050, .0045), cintina=cinghia('#3E2A20', .070, .0035), aletta=piastra(ALA, .012, 'bronzo', base=.60), laminb=d_lamina, tallone=d_lamina, stecche=d_lamina)
def d_calzoni(r):
    """Lana scura: le pieghe grosse stanno nella rete, qui le valli strette e la polvere sulle creste."""
    import gambe
    d = trama.d_pantaloni(r); a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; M = sfoca(gambe.pieghe(z, a), .0012 * r.ppm); L = sfoca(M, .012 * r.ppm); e = np.clip((M - L) / .004, -1, 1); d['h'] = d['h'] + (M - L) * .8; d['c'] = d['c'] * (1 + .10 * np.maximum(e, 0) - .22 * np.maximum(-e, 0))[..., None]; return d
MAT = dict(braccio=d_braccio, scollo=d_scollo, volto=d_volto, occhio=d_occhio, mano=d_mano, capelli=d_capelli, massa=d_massa, gilet=d_gilet, emblema=d_emblema, fibbia=d_fibbia, placca=d_placca, dorso=d_dorso, borchia=d_borchia, tabarro=opaca(trama.d_tabarro), dietro_rosso=opaca(trama.d_dietro_rosso), dietro_blu=opaca(trama.d_dietro_blu), striscia=opaca(trama.d_striscia), straccio=opaca(trama.d_straccio), calzoni=opaca(d_calzoni))
PELLI = ('volto', 'scollo', 'braccio', 'mano')
def dipingi(r):
    """Dipinge il pezzo e tiene i materiali credibili sotto il cielo del gioco: cuoio e stoffa non diventano mai plastica."""
    d = _dipingi(r)
    if r.p.nome.startswith('occhio'): return d
    n = 1 - np.clip(d['m'] * 2.5, 0, 1); lim = .70 if r.p.mat in PELLI else .92 if r.p.mat in ('capelli', 'massa') else .80; d['r'] = np.maximum(d['r'], lim * n + .46 * (1 - n)); return d
def _dipingi(r):
    n = r.p.nome
    for k, f in PEZZI.items():
        if n.startswith(k + '_') or n == k: return f(r)
    if n.startswith("occhio"): return d_occhio(r)
    f = MAT.get(r.p.mat); return f(r) if f else finitura(getattr(trama, 'd_' + r.p.mat)(r), r)
