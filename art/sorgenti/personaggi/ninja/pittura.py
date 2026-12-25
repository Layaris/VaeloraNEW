"""Pittura del Ninja: materiali e volto del Guerriero come base, colori e disegni suoi.
Verde acqua profondo, nero caldo, argento brunito, un filo di rosso. La rondine è il suo segno."""
import comune
comune.eredita('pittura.py', globals(),
    ('PALP_SU = [(.0258, 1.7458), (.0285, 1.7484), (.0320, 1.7502), (.0360, 1.7511), (.0400, 1.7516), (.0450, 1.7518), (.0500, 1.7512), (.0550, 1.7501), (.0595, 1.7492), (.0628, 1.7486)]', 'PALP_SU = [(.0258, 1.7476), (.0285, 1.7495), (.0320, 1.7511), (.0360, 1.7520), (.0400, 1.7529), (.0440, 1.7533), (.0480, 1.7532), (.0520, 1.7529), (.0555, 1.7526), (.0595, 1.7528)]'),
    ("asse = cu([(.0129, 1.7535), (.0245, 1.7580), (.0390, 1.7640), (.0505, 1.7680), (.0615, 1.7676)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0009, .0029, .0041, .0025, .0003])",
     "asse = cu([(.0125, 1.7545), (.0245, 1.7590), (.0390, 1.7652), (.0520, 1.7700), (.0630, 1.7712)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0007, .0020, .0028, .0018, .0003])"),
    ("ci.affusola([P(x, z) for x, z in cu([(-.0590, 1.7360), (-.0592, 1.7280), (-.0588, 1.7205)], 20)], .0007, .0004)", "pass"),
    ('S(.07, av * seg(.034, 1.7215, .064, 1.7235, .0120, .0140)', 'S(.10, av * seg(.034, 1.7215, .064, 1.7235, .0065, .0080)'),
    ("r.pieno('#24150D'), r.pieno('#7A5236')", "r.pieno('#1B2725'), r.pieno('#86A89C')"), ("r.pieno('#5E544D'), r.pieno('#77544A')", "r.pieno('#988D83'), r.pieno('#8A6A5E')"), ('c = c * (1 - .72 * liscio(-.12, .20, Z))', 'c = c * (1 - .55 * liscio(-.02, .24, Z))'))
import rilievi
from trama import cadute
VAR = 'a'      # i verdi sono più spenti di quelli della scheda: la luce del gioco li accende
VERDE, VERDE2, VERDEL = '#3B4D49', '#273432', '#546A64'; NERO, NERO2 = '#3C3531', '#2C2724'; ROSSO_N = '#7A2A20'
RAMPE['argento'] = ('#090A0A', '#23282A', '#5A6362', '#A0A5A2'); ARGENTO['argento'] = '#E2E6E2'
RAMPE['brunito'] = ('#070808', '#171B1D', '#363D3F', '#697071'); ARGENTO['brunito'] = '#C2C8C6'
arg_ = lambda r, H, alto, base=.5, nome='argento', **k: metallo(r, H, alto, nome, base, **{**dict(met=.74, ruv=.42, contr=.7), **k})
def orlo_filo(d, r, t, col, largo=.0030, a=.0060):
    """Filetto cucito a distanza 'a' dal bordo; t = distanza dal bordo."""
    f = np.clip(1.4 - np.abs(t - a) / (largo * .5), 0, 1); k = tela(r, col, .0014, usura=.5, col2='#4A1812'); d['c'] = mix(d['c'], k['c'], f); d['h'] = d['h'] + f * .0010; return d
def punti(d, r, e, passo=.0065, col='#7D8F88'):
    """Impuntura lungo una linea (e = distanza con segno)."""
    f = np.clip(1.3 - np.abs(e) / .0009, 0, 1) * (((r.U + r.V) / passo) % 1 < .6); d['h'] = d['h'] + f * .0006 - np.clip(1 - np.abs(e) / .0020, 0, 1) * .0006; d['c'] = mix(d['c'], hx(col), f * .55); return d
def rondini(r, P, forza=1.0):
    """Rondini in volo ricamate: P = lista di (x, y in metri, apertura, angolo)."""
    o = np.zeros((r.h, r.w)); D = rilievi.rondine()
    for x, y, w, a in P: X, Y = r.U - x, r.V - y; u, v = (X * math.cos(a) + Y * math.sin(a)) / w + .5, (-X * math.sin(a) + Y * math.cos(a)) / w + .5; h, m = tavoletta(D, u, v); o = np.maximum(o, m * ((u > 0) & (u < 1) & (v > 0) & (v < 1)) * np.clip(.55 + (h - sfoca(h, .003 * r.ppm)) * 7, 0, 1))
    return o * forza
def filo_argento(d, r, f, alto=.0010):
    """Ricamo a filo: fili fitti in diagonale, chiaro, poco metallo (non è una placca)."""
    f = np.clip(f, 0, 1) * np.clip(r.n(.012, 3) * 3.4 - .4, .55, 1); k = .80 + .20 * np.sin((r.U * .8 + r.V) * 2 * math.pi / .0024); d['c'] = mix(d['c'], hx('#9AA7A1') * (k * (.85 + .3 * r.n(.006, 2)))[..., None], f * .92); d['h'] = d['h'] + sfoca(f, max(.8, .0008 * r.ppm)) * alto; d['m'] = d['m'] * (1 - f) + .18 * f; d['r'] = d['r'] * (1 - f) + .58 * f; return d
def onda(r, x, y, passo=.030, sp=.0011):
    """Trama a piume: archi sovrapposti a file sfalsate."""
    j = np.floor(y / passo); u = (x / passo + .5 * (j % 2)) % 1 - .5; v = y / passo - j; q = np.hypot(u, v) ; return np.clip(1.4 - np.abs(q - .52) * passo / sp, 0, 1) + .6 * np.clip(1.4 - np.abs(u) * passo / (sp * .7), 0, 1) * (v < .46) * (v > .12)
def piega(d, r, ph, m, alto, passo):
    """Una serie di pieghe: cresta larga e tonda, valle morbida ma più stretta della cresta. Il fondo prende ombra, il fianco della cresta un filo di luce."""
    f = np.abs(np.sin(np.pi * ph)); f = sfoca(1 - (1 - f) ** 1.7, max(.8, .055 * passo * r.ppm)); s = 1 - f; d['c'] = d['c'] * ((1 - .44 * m * s ** 1.5) * (1 + .13 * m * liscio(.75, 1, f)))[..., None]; d['h'] = d['h'] + m * f * alto; return d
def drappo(d, r, forza=1., passo=.042, alto=.0050):
    """Pieghe vere di stoffa pesante che pende: cresta tonda, valle stretta e scura, larghezze diverse; in alto nascono fini, in basso si aprono."""
    q = np.random.RandomState(int(r.w) + 7); n = max(3, int(r.W / passo)); a = trama.ridim(q.rand(4, n + 2), r.h, r.w); b = trama.ridim(q.rand(3, n + 1), r.h, r.w); v = r.V / r.H; ph = r.U / passo + .95 * (a - .5) + .25 * np.sin(v * 2.4 + 1); m = forza * (.35 + .65 * b) * (.40 + .60 * liscio(0, .55, v)); return piega(d, r, ph, m, alto, passo)
def grinze(d, r, q, m, alto=.0030, passo=.030):
    """Grinze dove la stoffa tira: q = fase lungo la quale si ripetono, m = quanto si vedono."""
    return piega(d, r, q, m * .8, alto, passo)
def zeta(d, r, l, b, forza=.8, passo=.0130, alto=.0050, col='#667F79'):
    """Fila di piccole code di rondine cucite a mano: l = lungo l'orlo, b = distanza dal centro della fila. È il suo punto di cucitura."""
    x = ((l / passo) % 1 - .5) * 2; e = b / alto; q = np.abs(e - (.9 - 1.7 * np.abs(x))) * .55; f = np.clip(1.5 - q / .20, 0, 1) * (np.abs(x) < .92) * (np.abs(e) < 1.15) * forza; d['c'] = mix(d['c'], hx(col), f * .85); d['h'] = d['h'] + f * .0009; return d
# ---------------------------------------------------------------- busto
def d_giacca(r):
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = tela(r, VERDE, .0018, usura=.35, col2=VERDE2, nuvole=.40, filo=.10); fr = y < .02
    # la stoffa tira dalla fascia verso le ascelle e si raccoglie sopra la vita
    w = 1.2 * np.sin(z * 31 + ax * 9) + .8 * np.sin(z * 17 - ax * 23 + 2); d = grinze(d, r, (ax * .85 + (z - 1.2) * .55) / .030 + .35 * w, liscio(1.345, 1.235, z) * (.55 + .45 * np.sin(ax * 40 + z * 20)) * .9, .0034); d = grinze(d, r, ((1.43 - z) * .9 + ax * .75) / .034 + .3 * w, liscio(.085, .150, ax) * liscio(1.300, 1.345, z) * liscio(1.450, 1.415, z) * .8, .0030)
    sp = np.where(fr, liscio(1.452, 1.462, z - .22 * ax), liscio(1.452, 1.462, z - .10 * ax)); k = tela(r, NERO, .0016, usura=.5, col2=NERO2); q = np.abs(((ax * .8 + z) / .020) % 1 - .5) * 2; q2 = np.abs(((ax * .8 - z) / .020) % 1 - .5) * 2; tr = np.maximum(np.clip((q - .90) * 12, 0, 1), np.clip((q2 - .90) * 12, 0, 1)); k['h'] = k['h'] - tr * .0010 + .0012; k['c'] = k['c'] * (1 - .30 * tr)[..., None]; d = su(d, k, sp)      # sprone nero trapuntato a losanghe sulle spalle
    e = np.where(fr, z - .22 * ax, z - .10 * ax) - 1.457; d = punti(orlo_filo(d, r, np.abs(e), ROSSO_N, .0026, 0), r, e + .007)
    if VAR == 'b': o = onda(r, ax, 1.45 - z, .034) * (1 - sp) * liscio(.05, .10, ax) * liscio(1.22, 1.30, z) * .85; d = filo_argento(d, r, o, .0008)
    cu = np.minimum(np.abs(ax - interp(z, [1.2, 1.35, 1.46], [.105, .118, .135])), 9); d['h'] = d['h'] - np.clip(1 - cu / .0014, 0, 1) * .0014 * (1 - sp); d['c'] = d['c'] * (1 - .35 * np.clip(1 - cu / .0018, 0, 1) * (1 - sp))[..., None]; d = punti(d, r, cu - .0045 + 9 * sp); d['h'] = d['h'] + (1 - sp) * (r.n(.045, 2) - .5) * .0030
    return finitura(d, r, '#0A0E0E', .5)
def d_bavero_n(r):
    """Risvolto a scialle: nero caldo, filetto rosso, filo d'argento nella versione ricca."""
    s = np.minimum(r.U, r.W - r.U) if r.W < r.H else np.minimum(r.V, r.H - r.V); d = tela(r, NERO, .0016, usura=.5, col2='#332C29'); d = orlo_filo(d, r, s, ROSSO_N, .0026, .0100); d = punti(d, r, s - .0145); d['h'] = d['h'] + liscio(.0, .006, s) * .0010
    if VAR == 'b': l = r.V if r.W < r.H else r.U; m = (r.U - r.W / 2) if r.W < r.H else (r.V - r.H / 2); g = np.clip(1.4 - np.abs(m - .0055 * np.sin(l / .030 * 2 * np.pi)) / .0011, 0, 1) + np.clip(1.4 - np.abs(m + .0055 * np.sin(l / .030 * 2 * np.pi)) / .0011, 0, 1); d = filo_argento(d, r, g, .0009)
    return finitura(d, r, '#0A0808', .5)
def d_orlo_n(r): s, S = (r.U, r.W) if r.W < r.H else (r.V, r.H); t = np.minimum(s, S - s); d = cuoio(r, '#2A2320', .5, .6); d = punti(d, r, t - .0045); return finitura(orlo_filo(d, r, np.abs(s - S / 2), ROSSO_N, .0024, 0), r)
def manica_(col, col2, ricco):
    def f(r):
        u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; d = tela(r, col, .0018, usura=.5, col2=col2, nuvole=.7, filo=.10); b = (1 - v) * r.H; d['h'] = d['h'] + .0030 * np.sin(u * 2 * np.pi * 7 + 2 * np.sin(v * 4)) * v; d = orlo_filo(d, r, b, ROSSO_N if ricco else '#6E8C86', .0030, .0095); fa = liscio(.0065, .0055, b); d = su(d, tela(r, NERO, .0016), fa); d = punti(d, r, b - .0150)
        if ricco and VAR == 'b': d = filo_argento(d, r, onda(r, u * r.W, b, .026) * liscio(.055, .045, b) * liscio(.017, .019, b), .0009)
        return finitura(d, r, '#0A0E0E', .5)
    return f
def d_braccio_n(r):
    """Sotto la manica: maglia nera aderente fino al gomito, bende chiare di polvere verso il polso; qui e là la pelle."""
    T, A = r.p.Amap['arto'][..., 0], r.p.Amap['arto'][..., 1]; d = tela(r, '#403834', .0014, usura=.5, col2='#2E2825', filo=.16); d['h'] = d['h'] + .0011 * np.sin(A * 26) + .0022 * np.sin(T * 40 + 2 * np.sin(A * 2)) * np.exp(-((T - 1.0) / .22) ** 2); g = (T * 9.5 + A / (2 * np.pi)) ; fr = g % 1; be = liscio(1.02, 1.05, T + .02 * np.sin(A * 2)); b = tela(r, '#4F4A43', .0013, usura=.6, col2='#332E2A', filo=.14); b['h'] = b['h'] + .0020 * liscio(0, .5, fr); b['c'] = b['c'] * (.60 + .40 * liscio(0, .10, fr))[..., None]; d = su(d, b, be); e = np.abs(T - .93); d['c'] = d['c'] * (1 - .4 * np.clip(1 - np.abs(T - 1.03) / .02, 0, 1))[..., None]; d = su(d, tela(r, VERDE, .0018, usura=.5, col2=VERDE2, nuvole=.7, filo=.10), liscio(.20, .12, T))      # la spalla è del colore della manica: quando tende l'arco si intravede
    return finitura(d, r, '#0B0908', .5)
def colletto(d, r):
    """Maglia nera a collo alto: un solo orlo pulito che gira intorno al collo, uguale sui due pezzi di pelle che si toccano."""
    y, z = r.P[..., 1], r.P[..., 2]; e = interp(y, [-.09, -.03, .03, .08], [1.612, 1.628, 1.640, 1.644]) - z; k = tela(r, '#231F1D', .0014, usura=.5, col2='#171413', filo=.16); k['h'] = k['h'] + .0009 * np.sin(np.arctan2(r.P[..., 0], -y + .01) * 90) + .0010 + .0008 * liscio(.009, .008, e); k = punti(k, r, e - .0095, .0050, '#5B6E69'); return su(d, k, liscio(-.0003, .0003, e))
def d_sottotunica(r): return finitura(colletto(pelle(r), r), r, '#0B0908', .3)
def d_volto_n(r): return colletto(d_volto(r), r)
def d_obi(r):
    """Fascia avvolta: pieghe di traverso, tessitura a coste."""
    s, S, l = (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U); d = tela(r, '#403834', .0016, usura=.5, col2='#2C2624', filo=.12); q = s / S * 4 + .35 * np.sin(l * 21) + .2 * np.sin(l * 9 + 1); f = q % 1; g_ = sfoca(np.minimum(f / .8, (1 - f) / .2), .0016 * r.ppm); d['h'] = d['h'] + .0030 * g_; d['c'] = d['c'] * (.55 + .45 * liscio(0, .26, g_))[..., None]; return finitura(d, r, '#0E0B0A', .5)
def d_cordone(r):
    d = tela(r, ROSSO_N, .0014, usura=.3, col2='#4F1A14'); q = (r.U * (1 if r.W < r.H else 1.2) + r.V * (1.2 if r.W < r.H else 1)) / .0060; t = np.sin(q * 2 * np.pi); d['h'] = d['h'] + t * .0008; d['c'] = d['c'] * (.80 + .28 * t[..., None]); return d
def d_rondine(r):
    H, m = tavoletta(rilievi.rondine(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return arg_(r, H, .016, .54, contr=.9, arg=1.2)
# ---------------------------------------------------------------- stoffe
def orla(d, r, b, largo=.013, filo_=True):
    """Orlo riportato di cuoio nero con impuntura, e il filo rosso dove finisce."""
    f = liscio(largo, largo - .0008, b); k = cuoio(r, '#2A2421', .6, .62, .5); k['h'] = k['h'] + .0014; d = su(d, k, f); d = punti(d, r, b - largo * .5, col='#8C968F'); om = np.clip(1 - np.abs(b - largo - .001) / .0022, 0, 1); d['c'] = d['c'] * (1 - .45 * om)[..., None]; return orlo_filo(d, r, b, ROSSO_N, .0020, largo + .0035) if filo_ else d
def panno(col, col2, ricamo=None, passo=.046, forza=1.0):
    def f(r):
        d = drappo(tela(r, col, .0020, usura=.35, col2=col2, nuvole=.40, filo=.10), r, forza, passo)
        if ricamo: d = ricamo(d, r)
        d = orla(d, r, r.g_b); g = np.clip(r.n(.02, 4) * 2.2 - 1.0, 0, 1) * liscio(r.H * .55, r.H, r.V); d['c'] = mix(d['c'], hx('#5B564B'), g * .30); return finitura(d, r, '#090B0B', .4)
    return f
def ric_grembo(d, r): return filo_argento(d, r, rondini(r, [(r.W * .34, r.H * .58, .080, -.35), (r.W * .66, r.H * .40, .056, .30)] + ([(r.W * .52, r.H * .22, .040, -.1)] if VAR == 'b' else []), .95), .0011)
def ric_coda(d, r):
    o = onda(r, r.U, r.V, .040, .0012) * liscio(r.H * (.45 if VAR == 'b' else .62), r.H * (.75 if VAR == 'b' else .95), r.V) * .8; o = np.maximum(o, rondini(r, [(r.W * .48, r.H * .30, .115, .25), (r.W * .40, r.H * .52, .080, -.3)], .9 if VAR == 'b' else .80)); return filo_argento(d, r, o, .0010)
def d_capofascia(r):
    d = drappo(tela(r, ROSSO_N if r.p.nome.endswith('1') else '#403834', .0016, usura=.45, col2='#4A1812' if r.p.nome.endswith('1') else '#2A2421', filo=.12), r, .9, .026, .0036); b = np.minimum(r.U, r.W - r.U); d = punti(d, r, b - .004); y = r.g_v; g = np.clip(1.4 - np.abs(np.abs(y - .050) - .010) / .0014, 0, 1) + np.clip(1.4 - np.abs(y - .050 - .006 * np.sign(np.sin(r.U / .012 * np.pi)) * 0) / .0010, 0, 1); d = filo_argento(d, r, g, .0009); d['a'] = strappo_(r); return finitura(d, r, '#090807', .4)
def strappo_(r): return trama.strappo(r, .030, 5 + len(r.p.nome), .0015)
def d_velo(r):
    d = cadute(tela(r, VERDEL, .0024, usura=.5, col2='#33504E', filo=.14), r, 1.2, .026); b = r.bordo(); d = filo_argento(d, r, np.clip(1.4 - np.abs(b - .006) / .0014, 0, 1) + rondini(r, [(r.W * .5, r.H * .62, .060, .5), (r.W * .42, r.H * .36, .085, -.2)], .9), .0008); d['a'] = np.ones_like(r.U); return finitura(d, r, '#0A0E0E', .3)
def fodera_(col, col2): return lambda r: finitura(tela(r, col, .0018, usura=.5, col2=col2), r, '#090807', .4)
def d_cappuccio(r):
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; import abiti; d = tela(r, '#364643' if VAR == 'a' else '#403834', .0020, usura=.30, col2='#212C2A' if VAR == 'a' else '#211C1A', nuvole=.35, filo=.12); b = (1 - v) * r.H; pi_ = sfoca(abiti.pieghe_cappuccio(u * 2 * np.pi - np.pi, v) / .85, .0016 * r.ppm); d['h'] = d['h'] + (r.n(.020, 3) - .5) * .0014 + (pi_ - sfoca(pi_, .014 * r.ppm)) * .0060; d['c'] = d['c'] * (.50 + .66 * liscio(.10, .80, pi_) ** .8)[..., None]; d = orlo_filo(d, r, b, ROSSO_N, .0026, .0120); d = punti(d, r, b - .0175); d = zeta(d, r, r.U, b - .0290, .75); e = np.abs(np.abs(u - .5) - .5) * r.W; d['h'] = d['h'] - np.clip(1 - e / .0016, 0, 1) * .0014
    if VAR == 'b': d = filo_argento(d, r, onda(r, r.U, b, .030) * liscio(.075, .062, b) * liscio(.020, .022, b), .0009)
    return finitura(d, r, '#090B0B', .5)
def d_maschera(r):
    """Stoffa fine tirata sul naso: pieghe orizzontali che si aprono verso le orecchie, un orlo doppio in alto."""
    a, v = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; d = tela(r, '#2F3738', .0011, usura=.3, col2='#242A2B', nuvole=.35, filo=.10); b = v * r.H; w = liscio(.12, .8, np.abs(a)); q = np.sin(v * 24 + 3.2 * np.abs(a) + 1.3 * np.sin(a * 2 + .6)); d = grinze(d, r, (v * 24 + 3.2 * np.abs(a) + 1.3 * np.sin(a * 2 + .6)) / (2 * np.pi), w * .7, .0022); d['h'] = d['h'] + liscio(.0075, .0065, b) * .0009; d = punti(d, r, b - .0062, .0040, '#5B6E69'); return finitura(d, r, '#080909', .4)
def d_calzoni_n(r): d = d_calzoni(r); l = (d['c'] @ np.array([.3, .55, .15]))[..., None]; m = np.median(l); d['c'] = np.clip(m + (l - m) * .62, 0, None) / m * hx('#363231'); d['r'] = np.maximum(d['r'], .95); d['m'] = d['m'] * 0; return d      # lana bruna scura e opaca: le pieghe si leggono poco, niente riflessi
def d_fasce(r):
    a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; g = (z / .052 + a / (2 * np.pi)); f = g % 1; id_ = np.random.RandomState(2).rand(40)[np.floor(g).astype(int) % 40]; d = tela(r, '#4A443D', .0015, usura=.55, col2='#322C28', filo=.15); d['h'] = d['h'] + .0024 * liscio(1, .15, f) + .0008 * np.sin((z * 1.6 + a * .05) * 420) * .3; d['c'] = d['c'] * (.84 + .28 * id_)[..., None] * (1 - .50 * np.clip(1 - (1 - f) / .10, 0, 1))[..., None]; d['c'] = mix(d['c'], hx('#5F5547'), np.clip(r.n(.03, 4) * 2 - .8, 0, 1) * liscio(.36, .14, z) * .5); return finitura(d, r, '#090807', .5)
def d_stivale(r):
    """Pelle morbida: cucitura lungo il fianco, pieghe dove il piede si flette, il taglio dell'alluce scuro in fondo."""
    import abiti
    s, al = r.p.Amap['piede'][..., 0], r.p.Amap['piede'][..., 1]; x, z = np.abs(r.P[..., 0]), r.P[..., 2]; x0 = interp(abiti.YT_ - s, [-.21, -.12, .08], [.2065, .2120, .2040]); d = cuoio(r, '#453E37', .6, .58); su_ = np.sin(al)
    d = grinze(d, r, s / .0135 + .5 * np.sin(al * 3) + 1.4 * (r.n(.03, 2) - .5), liscio(.080, .100, s) * liscio(.176, .150, s) * su_ * .45, .0012, .013); k = abiti.solco_alluce(x, x0, s) * su_ * liscio(.18, .215, s); d['h'] = d['h'] - k * .0030; d['c'] = d['c'] * (1 - .72 * k)[..., None]
    e = z - .034 - .030 * liscio(.10, .0, s); d['h'] = d['h'] - np.clip(1 - np.abs(e) / .0013, 0, 1) * .0010; d = punti(d, r, e - .0035, .0050, '#8A7A60'); d = punti(d, r, e + .0035, .0050, '#8A7A60'); pol = liscio(.060, .018, z) * r.n(.03, 4); d['c'] = mix(d['c'], hx('#6A5C49'), pol * .45); return finitura(d, r)
def d_rinforzo(r):
    """Cuoio grosso di punta e tallone: più scuro, bordo rialzato e doppia cucitura."""
    import abiti
    s = r.p.Amap['piede'][..., 0]; d = cuoio(r, '#2A2624', .8, .52); d = punti(d, r, r.g_b - .0050, .0050, '#8A8F88'); d = punti(d, r, r.g_b - .0078, .0050, '#8A8F88'); d['h'] = d['h'] + liscio(.0, .003, r.g_b) * .0010; x = np.abs(r.P[..., 0]); k = abiti.solco_alluce(x, interp(r.P[..., 1], [-.21, -.12, .08], [.2065, .2120, .2040]), s) * liscio(.05, .07, r.P[..., 2] + .025); d['c'] = d['c'] * (1 - .70 * k)[..., None]
    pol = liscio(.055, .016, r.P[..., 2]) * r.n(.03, 4); d['c'] = mix(d['c'], hx('#6A5C49'), pol * .40); return finitura(spigolo(d, r, r.g_b, .0020, k=.7), r)
def d_suola_n(r): d = cuoio(r, '#3A322B', .7, .75); l = np.clip(1.3 - np.abs(((r.P[..., 2] / .0040) % 1) - .5) / .12, 0, 1); d['c'] = d['c'] * (1 - .25 * l)[..., None]; d['c'] = mix(d['c'], hx('#5E5243'), np.clip(r.n(.02, 4) * 1.8 - .6, 0, 1) * .5); return d
def d_cuoio_n(r): s, S = (r.U, r.W) if r.W < r.H else (r.V, r.H); t = np.minimum(s, S - s) - .003; d = cuoio(r, '#33291F', .7, .55); d = punti(d, r, t - .0025, .0055, '#8A7A60'); return finitura(spigolo(d, r, np.maximum(t, 0), .0022, k=.6), r)
def d_bracciale_n(r):
    d = cuoio(r, '#25211F', .7, .56); v, a = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]
    for q in (.10, .36, .62, .88): e = np.abs(v - q) * .24; b = liscio(.0085, .0078, e); d = su(d, cuoio(r, '#3A3028', .8, .55), b); d['h'] = d['h'] + b * .0018; d = punti(d, r, e - .0060, .0055, '#8A8F88')
    lac = np.clip(1.3 - np.abs(np.abs(((v * 11) % 1) - .5) - np.abs(a - .02) * 6) / .10, 0, 1) * (np.abs(a - .02) < .10); d['c'] = mix(d['c'], hx(ROSSO_N), lac * .85); d['h'] = d['h'] + lac * .0014; return finitura(d, r)
# ---------------------------------------------------------------- metallo
def d_ala_n(r):
    t = rilievi.ala(); U, W = r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]; H, m = tavoletta(t, U, W); O, _ = tavoletta(dict(h=t['o'], m=t['m']), U, W); base = .50 if VAR == 'a' else .54; d = arg_(r, H, .010, base, 'brunito' if VAR == 'a' else 'argento', contr=.42, arg=.7); d = su(d, arg_(r, H, .010, .70, contr=.3, arg=.9), np.clip(O, 0, 1) * .85); return bordo_n(d, r)
def bordo_n(d, r, larg=.0030): return bordo_oro(d, r, r.g_b, larg, .0018, 'argento', base=.60)
def d_maschera_b(r):
    """Mezza maschera d'argento: becco di rondine sul naso, due file di penne che scappano verso le guance, fessure per il fiato."""
    a, v = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; u = np.abs(a); f = np.zeros_like(u)
    for i in range(6):      # penne: archi che partono dal naso e corrono verso l'orecchio
        q = v - (.10 + .115 * i + .05 * np.sin(u * 2.4) - .10 * u); k = liscio(.18 + .03 * i, .30 + .03 * i, u); f = np.maximum(f, k * np.where(q > 0, np.exp(-q / .070), np.exp(q / .008)))
    la_ = .205 * np.clip(1 - v / .70, 0, 1) ** .75; be = liscio(.008, -.008, u - la_); cr = np.exp(-(u / .016) ** 2) * be; fe = sum(np.exp(-((u - .34 - .03 * i) / .070) ** 2 - ((v - .74 - .065 * i + .10 * u) / .012) ** 2) for i in range(3)); H = .30 + .50 * f + .45 * be * (1 - .5 * u / np.maximum(la_, .02)) + .4 * cr - .9 * np.clip(fe, 0, 1); d = arg_(r, H, .0060, .50, contr=.8, arg=1.1); d['c'] = d['c'] * (1 - .85 * np.clip(fe, 0, 1))[..., None]; d['m'] = d['m'] * (1 - np.clip(fe, 0, 1)); return bordo_n(d, r, .0022)
def d_argento(r): return arg_(r, .5 + .4 * r.n(.005, 2), .0008, .66)
def d_fodero(r):
    """Fodero di cuoio nero laccato, bocca e puntale d'argento, cordone rosso avvolto."""
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; d = cuoio(r, '#1D2526', .5, .46); g = v * r.H; k = arg_(r, .5 + .4 * np.cos(u * 4 * np.pi) + .3 * np.sin(g / .010 * np.pi), .0016, .56); d = su(d, k, np.maximum(liscio(.036, .035, g), liscio(r.H - .024, r.H - .023, g))); c = np.maximum(liscio(.016, .015, np.abs(g - r.H * .78)), liscio(.010, .009, np.abs(g - r.H * .55))); q = d_cordone(r); q['h'] = q['h'] + .0018 + .0010 * np.sin(g / .0052 * 2 * np.pi); q['c'] = q['c'] * (.8 + .2 * np.sin(g / .0052 * 2 * np.pi))[..., None]; return finitura(su(d, q, c), r, forza=.6)
def d_astuccio(r):
    """Astuccio di cuoio con la patta e una rondine piccola impressa."""
    d = cuoio(r, '#2A2421', .7, .56); g = r.V; e = g - r.H * .34; d['h'] = d['h'] + liscio(.0004, -.0004, e) * .0016; d['c'] = d['c'] * (1 - .5 * np.clip(1 - np.abs(e - .001) / .002, 0, 1))[..., None]; d = punti(d, r, e + .0045); o = np.max([rondini(r, [(r.W * k, r.H * .60, .030, 0)]) for k in (.0, .25, .5, .75, 1.)], 0); return finitura(filo_argento(d, r, o, .0008), r)
def d_manico(r):
    """Come in pugnali.glb: cordino piatto verde acqua incrociato su pelle scura, restano le losanghe."""
    d = cuoio(r, '#1B2022', .4, .5); a = np.abs((((r.V + r.U * .75) / .0165) % 1) - .5) * 2; b = np.abs((((r.V - r.U * .75) / .0165) % 1) - .5) * 2; fa, fb = liscio(.66, .56, a), liscio(.66, .56, b); f = np.maximum(fa, fb); k = cuoio(r, '#174743', .7, .66); d = su(d, k, f); d['c'] = d['c'] * (1 - .45 * liscio(.10, .0, np.abs(a - .66)) * (1 - fb))[..., None]; d['h'] = d['h'] + f * .0011 + np.minimum(fa, fb) * .0005; return d
def d_guardia_n(r): H, _ = tavoletta(rilievi.guardia(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return arg_(r, H, .008, .60)
def d_faretra(r):
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; d = cuoio(r, '#2E2621', .7, .56); g = v * r.H
    for q, w in ((.03, .012), (.30, .008), (.68, .008), (.955, .015)): e = np.abs(v - q) * r.H; b = liscio(w, w - .001, e); d = su(d, cuoio(r, '#1F2A2A', .6, .5), b); d['h'] = d['h'] + b * .0016; d = punti(d, r, e - w * .6, .0055, '#8A968F')
    return finitura(filo_argento(d, r, rondini(r, [(r.W * .25, r.H * .50, .070, .2)], .9), .0010), r)
def d_asta(r): return tela(r, '#5B4630', .003, usura=.3)
def d_penna(r): u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; d = tela(r, '#3E5C59', .002, usura=.2); q = np.sin((v * 5 + u * 1.2) * 2 * np.pi * 2); d['c'] = d['c'] * (.86 + .14 * q)[..., None]; d['c'] = mix(d['c'], hx('#C9CDC6'), liscio(.72, .80, v) * .8); return d
def d_massa_n(r):
    """La cuffia sotto le ciocche: all'orlo si dirada in fili sottili di lunghezza diversa, così l'attaccatura non fa lo scalino."""
    d = d_massa(r); v = r.V / r.H; q = np.random.RandomState(19); f = lambda p, n=1: trama.ridim(np.repeat(q.rand(1, max(8, int(r.W / p))), 2, 0), r.h, r.w); orlo = (1 - v) * r.H; lung = .0010 + .0050 * f(.0016) ** 1.5; d['a'] = (orlo > lung * liscio(.16, .10, orlo / r.H)).astype(float); return d
def d_nero(r): return dict(c=r.pieno('#0D0B0A'), h=0 * r.U, r=0 * r.U + .95, m=0 * r.U)
CAP = ('#100E0F', '#231F20', '#403C3D', '#7D7873')
MAT.update(volto=d_volto_n, giacca=d_giacca, bavero=d_bavero_n, orlo=d_orlo_n, manicotto=manica_('#38312E', '#252020', False), manica=manica_(VERDE, VERDE2, True), fodera=fodera_('#1D1918', '#120F0E'), fodera_rossa=lambda r: finitura(drappo(tela(r, '#4C1C17', .0018, usura=.4, col2='#2C100D', nuvole=.5), r, .85, .070), r, '#120706', .4), braccio=d_braccio_n, scollo=d_sottotunica, obi=d_obi, cordone=d_cordone, rondine=d_rondine, falda_lembo=panno('#3A332F', '#262120'), falda_grembo=panno(VERDE, VERDE2, ric_grembo, .075, .60), falda_coda=panno('#354642', '#232E2C', ric_coda, .092, .72), capofascia=d_capofascia, velo=d_velo,
    cappuccio=d_cappuccio, maschera=d_maschera, piastra_maschera=d_maschera_b, calzoni=d_calzoni_n, fasce=d_fasce, stivale=d_stivale, suola=d_suola_n, piastra_cuoio=d_rinforzo, guardia=d_guardia_n, cuoio_n=d_cuoio_n, bracciale=d_bracciale_n, piastra_ala=d_ala_n, piastra_piuma=d_ala_n, argento=d_argento, fodero=d_fodero, astuccio=d_astuccio, manico=d_manico, faretra=d_faretra, massa=d_massa_n, asta=d_asta, penna=d_penna, nero=d_nero)
PEZZI.clear(); PELLI = ('volto', 'mano'); LUCIDI = ('tomaia', 'fodero', 'bracciale')
