"""Ricetta dell'arco del Ninja: arco ricurvo asimmetrico di legno scuro laccato (braccio alto più lungo), avvolgimenti verde mare, puntali e rondine d'argento brunito; con lui la freccia e la faretra da schiena.
Origine nell'impugnatura, asta verso +Z, dorso (la faccia che guarda il bersaglio) verso -Y; nel gioco diventano Y e +Z. La corda la disegna il gioco fra punta_alto, corda e punta_basso.
Uso: python -I ricetta.py <cartella di lavoro> [lato]     poi node finisci.mjs <cartella di lavoro>"""
import os, sys, math, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import disegni, trama, scultura, pittura, ricetta as rg
from trama import hx, mix
def _mod(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(QUI, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
sc, pu = _mod('sciabola', '../sciabola/ricetta.py'), _mod('pugnali', '../pugnali/ricetta.py')      # la rondine, l'argento e la fasciatura sono gli stessi dei pugnali
# ------------------------------------------------ profilo: (avanti, altezza). Le braccia tornano verso chi tira e in cima girano di nuovo in avanti
ALTO = [(0, 0), (.004, .060), (.016, .140), (.028, .230), (.020, .370), (-.022, .520), (-.078, .640), (-.116, .725), (-.120, .782), (-.098, .832), (-.062, .866)]
BASSO = [(0, 0), (.004, -.060), (.014, -.125), (.020, -.200), (.006, -.310), (-.038, -.415), (-.086, -.495), (-.108, -.540), (-.100, -.580), (-.066, -.612)]
CA, CB = curva(ALTO, 200), curva(BASSO, 200)
def linea(C, a, b, n):
    """n punti del profilo fra due altezze (in valore assoluto)."""
    y = np.abs(C[:, 1]); i = np.interp(np.linspace(a, b, n), y, np.arange(len(C))); return np.stack([np.interp(i, np.arange(len(C)), C[:, k]) for k in (0, 1)], 1)
def mezzo(y, alto):      # mezza larghezza e mezzo spessore: larghe e piatte a metà braccio, strette e quadrate in cima
    m = .866 if alto else .612; t = np.abs(y) / m; return np.interp(t, [0, .06, .13, .45, .78, .90, 1], [.0145, .0150, .0205, .0190, .0125, .0085, .0040]), np.interp(t, [0, .06, .13, .45, .78, .90, 1], [.0165, .0150, .0100, .0078, .0080, .0070, .0030])
def barra(nome, L, a, b, mat, ns, dens=1.0, angolo=48, fuori=0.0, q=.72):
    """Barra a sezione di rettangolo morbido lungo L (avanti, altezza). u 0,25 = dorso, 0,75 = ventre."""
    P = np.stack([0 * L[:, 0], -L[:, 0], L[:, 1]], 1); T = norm(np.gradient(P, axis=0)); X = np.tile(V(1, 0, 0), (len(P), 1)); F = np.cross(X, T); F = np.where(F[:, 1:2] > 0, -F, F); th = np.linspace(0, 2 * math.pi, ns + 1) + math.pi / ns; co, si = np.cos(th), np.sin(th); co, si = np.sign(co) * np.abs(co) ** q, np.sign(si) * np.abs(si) ** q
    G = P[:, None] + X[:, None] * (co[None] * (a + fuori)[:, None])[..., None] + F[:, None] * (si[None] * (b + fuori)[:, None])[..., None]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; g = 2 * math.pi * float(np.sqrt(np.mean(a ** 2 + b ** 2) / 2)); W, U = np.meshgrid(th / (2 * math.pi), s, indexing='xy')
    p = griglia(nome, G, mat, uv=np.stack([U, (W - W.min()) * g], -1), dens=dens, angolo=angolo); p.att['uw'] = np.stack([W.ravel(), np.repeat(s / s[-1], ns + 1)], 1); return orienta(p, (G - P[:, None]).reshape(-1, 3))
def tappo(nome, L, a, b, mat, ns, **k):
    """Barra che si chiude a punta: l'ultimo anello si stringe quasi a zero."""
    return barra(nome, L, a, b, mat, ns, **k)
def gem(p, capo): p.gemello = capo; p.uv = p.uv / np.maximum(np.ptp(p.uv, axis=0), 1e-6) * np.ptp(capo.uv, axis=0); return p
def arco(liv):
    n, ns, g, f, nt = ((26, 10, (17, 11), 4, 13), (15, 6, (11, 7), 2, 8), (9, 4, (7, 5), 2, 5))[liv]; pz = []
    for nome, C, al, m in (('braccio_a', CA, True, .775), ('braccio_b', CB, False, .535)): L = linea(C, .052, m, n if al else max(5, n - 3)); pz.append(barra(nome, L, *mezzo(L[:, 1], al), 'legno', ns))
    L = np.concatenate([linea(CB, .056, .0005, max(2, f + 1)), linea(CA, .0005, .062, max(2, f + 1))]); L = L[np.r_[True, np.abs(np.diff(L[:, 1])) > 1e-3]]; u = np.linspace(-1, 1, len(L)); a, b = mezzo(L[:, 1], True); pz.append(barra('impugnatura', L, a, b + .0012, 'manico', max(6, ns), dens=1.7, fuori=.0022 + .0012 * (1 - u ** 2)))
    # fasciature verde mare fra due cordoncini d'argento: tre sul braccio lungo, due sul corto
    primo = None
    for i, (C, al, y) in enumerate(((CA, True, .092), (CA, True, .345), (CA, True, .610), (CB, False, .084), (CB, False, .345))):
        if liv == 2 and i in (0, 3): continue
        L = linea(C, y, y + .040, 4); h = np.array([.0002, .0026, .0026, .0002]) if liv < 2 else np.full(4, .0022); L = L if liv < 2 else L[[0, 3]]; h = h if liv < 2 else h[[0, 3]]; a, b = mezzo(L[:, 1], al); p = barra(f'fascia{i}', L, a, b, 'fascia', ns, dens=1.7, fuori=h, angolo=70); pz.append(gem(p, primo) if primo else p); primo = primo or p
    # puntali: abbracciano la cima con un collarino, la tacca della corda, il becco che gira in avanti
    for nome, C, al, y0, y1 in (('puntale_a', CA, True, .735, .866), ('puntale_b', CB, False, .490, .612)):
        L = linea(C, y0, y1, nt); a, b = mezzo(L[:, 1], al); t = np.linspace(0, 1, nt); h = np.interp(t, [0, .06, .14, .40, .47, .56, .7, 1], [.0040, .0040, .0016, .0018, .0040, .0036, .0014, -.0024]); p = barra(nome, L, a, b, 'argento_', ns, dens=1.6, fuori=h); pz.append(gem(p, pz[-1]) if not al else p)
    if liv < 2:
        r = sc.scatola('rondine', _TAV['rondine'], .078, .050, 0, .098, *g, .013, 'argento_'); z = float(np.interp(.098, CA[:, 1], CA[:, 0])); b = float(mezzo(np.array([.098]), True)[1][0])
        for p, s in zip(r, (-1, 1)): p.v[:, 1] = -z + s * np.where(np.abs(p.v[:, 1]) > 1e-6, b - .0020, b - .0042) + p.v[:, 1]
        pz += r
    return pz
def _asta(nome, P0, P1, r, ns, dens=.55):
    P = np.linspace(P0, P1, 2); th = np.linspace(0, 2 * math.pi, ns + 1); d = norm(P1 - P0); x = norm(np.cross(d, V(.3, .8, .1))); y = np.cross(d, x); C = (np.cos(th)[:, None] * x + np.sin(th)[:, None] * y) * r; G = P[:, None] + C[None]; L = np.linalg.norm(P1 - P0); p = griglia(nome, G, 'asta', uv=np.stack(np.meshgrid(np.linspace(0, 2 * math.pi * r, ns + 1), [0, L])[::-1], -1), dens=dens, angolo=80); p.att['uw'] = np.stack([np.tile(th / 6.2832, 2), np.repeat([0, 1.], ns + 1)], 1); return orienta(p, (G - P[:, None]).reshape(-1, 3))
def _penne(nome, C, d, rot, liv, scala=1.0, lung=.090):
    """Tre penne da un'asta: C è la cocca, d verso la punta."""
    k = 4 if liv == 0 else 3; w = np.linspace(0, 1, k); al = np.interp(w, [0, .25, .72, 1], [.006, .0150, .0165, .0020]) * scala; x = norm(np.cross(d, V(.3, .8, .1))); y = np.cross(d, x); out = []
    for j in range(3):
        an = j * 2 * math.pi / 3 + rot; e = x * math.cos(an) + y * math.sin(an); m = C + d * (.012 + lung * (1 - w))[:, None]; G = np.stack([m + e * .002, m + e * (.003 + al)[:, None] - d * (.012 * w)[:, None]], 1); uv = np.stack([np.stack([w * lung, 0 * w], -1), np.stack([w * lung, 0 * w + .018], -1)], 1)
        for s in (0, 1): p = griglia(f'{nome}{j}{s}', G, 'penna', uv=uv, dens=1.4, inverti=bool(s)); p.att['uw'] = np.stack([np.tile([0, 1.], k), np.repeat(w, 2)], 1); out.append(p)
    return out
LUNGA = .85
def freccia(liv):
    """Cocca nell'origine, punta verso -Y (nel gioco +Z)."""
    d = V(0, -1, 0); o = V(0, 0, 0); ns = (6, 5, 3)[liv]; pz = [_asta('asta', o, d * (LUNGA - .055), .0042, ns)]; q = _penne('penna', o + d * .004, d, .5, liv); [gem(p, q[0]) for p in q[1:]]; pz += q
    s = np.array([0, .10, .16, .42, .72, 1.]) if liv == 0 else np.array([0, .16, .42, 1.]) if liv == 1 else np.array([0, .42, 1.]); r = np.interp(s, [0, .10, .16, .42, .72, 1], [.0050, .0062, .0048, .0150, .0098, .0003]); G = []
    for a, b in zip(s, r): m = min(b, .0050 if a < .2 else (.0034 if a < .9 else .0003)); G.append([d * (LUNGA - .072 + .072 * a) + V(b * math.cos(t), 0, m * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 5 if liv else 7)])
    G = np.array(G); p = griglia('cuspide', G, 'argento_', dens=2.2, angolo=28); p.att['uw'] = np.stack([np.tile(np.linspace(0, 1, G.shape[1]), len(G)), np.repeat(s, G.shape[1])], 1); orienta(p, (G - G.mean(1, keepdims=True)).reshape(-1, 3)); pz.append(p); return pz
def faretra(liv):
    """Da schiena: origine a metà, bocca verso +Z, il lato con la rondine verso +Y (nel gioco -Z, lontano dal corpo)."""
    ns, n = ((14, 9), (9, 5), (6, 3))[liv]; z = np.linspace(-.215, .190, n); t = np.linspace(0, 1, n); a = np.interp(t, [0, .06, .2, .9, 1], [.026, .037, .041, .049, .052]); b = a * .74; th = np.linspace(0, 2 * math.pi, ns + 1) - math.pi / 2; G = np.stack([a[:, None] * np.cos(th), b[:, None] * np.sin(th), np.repeat(z[:, None], ns + 1, 1)], -1); per = 2 * math.pi * .042; p = griglia('corpo', G, 'faretra', uv=np.stack(np.meshgrid(th * .042 + per / 4, z + .215)[::-1], -1), dens=1.0, angolo=50); p.att['uw'] = np.stack([np.tile(np.linspace(0, 1, ns + 1), n), np.repeat(t, ns + 1)], 1); orienta(p, (G * [1, 1, 0]).reshape(-1, 3)); pz = [p]
    def anello(nome, zz, rr, capo=None):
        G = np.stack([np.stack([r * np.cos(th), r * .74 * np.sin(th), 0 * th + q], -1) for q, r in zip(zz, rr)]); p = griglia(nome, G, 'argento_', uv=np.stack(np.meshgrid(th * .05, np.linspace(0, .030, len(zz)))[::-1], -1), dens=1.1, angolo=40); m = G.mean((0, 1)); orienta(p, (G * [1, 1, 0]).reshape(-1, 3)); return p
    pz.append(anello('bocca', [.166, .172, .192, .197, .185] if liv < 2 else [.168, .194, .186], [.0500, .0555, .0560, .0510, .0480] if liv < 2 else [.0515, .0560, .048])); pz.append(anello('fondo', [-.186, -.192, -.222, -.236, -.238] if liv < 2 else [-.190, -.222, -.238], [.0385, .0430, .0360, .0200, .0005] if liv < 2 else [.041, .036, .0005]))
    G = np.stack([np.stack([r * np.cos(th), r * .74 * np.sin(th), 0 * th + q], -1) for q, r in ((.186, .0485), (.150, .001))]); p = griglia('dentro', G, 'nero', dens=.25); orienta(p, np.tile(V(0, 0, 1), (len(p.v), 1))); pz.append(p)
    caso = np.random.RandomState(3); F = ((-.026, .004, .128), (-.010, -.016, .146), (.010, .015, .118), (.028, -.002, .138), (.002, .000, .158), (-.018, .018, .150), (.020, -.017, .124))[:7 if liv < 2 else 5]; A0 = P0 = None
    for i, (x, y, h) in enumerate(F):
        o = V(x, y, .165); d = norm(V(x * .9 + caso.uniform(-.01, .01), y * .7 + caso.uniform(-.01, .01), .20)); cima = o + d * h; s = _asta(f'asta_f{i}', cima - d * .125, cima, .0038, 4 if liv < 2 else 3); A0 = A0 or s; pz.append(s if s is A0 else gem(s, A0)); q = _penne(f'penna_f{i}', cima - d * .002, -d, i * 1.1, 1 if liv < 2 else 2, .95, .080)
        if liv == 2: q = q[:4]
        for p in q: P0 = P0 or p; pz.append(p if p is P0 else gem(p, P0))
    return pz
# ------------------------------------------------ pittura
def d_legno(r):
    """Lacca nera calda sul legno: venature lunghe, spigoli consumati fino al bruno rossiccio; sul dorso un filetto verde mare per lato e vicino all'impugnatura una piuma d'argento."""
    u, v = r.p.Amap['uw'][..., 0] % 1, r.p.Amap['uw'][..., 1]; w = np.random.RandomState(6).rand(90); ve = np.interp((r.V + .0022 * np.sin(r.U * 19) + .002 * r.n(.05, 2)) / .00055 % 89, np.arange(90), w); a, b = r.n(.05, 3), r.n(.006, 3); d = dict(c=mix(r.pieno('#0F0B0B'), r.pieno('#2A1A14'), np.clip(.22 + .8 * (a - .4) + .35 * (ve - .5), 0, 1)), h=(ve - .5) * .00010 + (b - .5) * .00012, r=np.clip(.33 + .10 * b + .08 * a, 0, 1), m=0 * u)
    sp = np.min([np.abs(u - k) for k in (.125, .375, .625, .875)], 0); us = np.clip(liscio(.055, .0, sp) * (r.n(.016, 4) * 4 - 1.9), 0, 1); d['c'] = mix(d['c'], r.pieno('#56382A'), us * .7); d['r'] = d['r'] + .22 * us; d['h'] = d['h'] - us * .0002
    g = trama.graffi(r.h, r.w, int(r.W * r.H * 4000), .030 * r.ppm, s=8); d['c'] = mix(d['c'], r.pieno('#7A5A45'), g * .35); dor = (u > .125) & (u < .375); e = np.abs(np.abs(u - .25) - .082) * r.H; li = np.clip(1.4 - e / .0010, 0, 1) * dor * np.clip(r.n(.012, 3) * 4 - .9, 0, 1); d['c'] = mix(d['c'], hx('#2F7A70'), li * .85); d['h'] = d['h'] - li * .0002
    y = (u - .25) * r.H; lu = .17; f = v * r.W; q = f / lu; ape = np.interp(q, [0, .12, .5, 1], [.0015, .0062, .0048, 0]) * (q < 1); rac = np.clip(1.4 - np.abs(y) / .0008, 0, 1) * (q < 1.05) * dor; ba = np.abs(((f - np.abs(y) * 1.5) / .0046) % 1 - .5) * 2; H = np.maximum(rac, .8 * np.clip(1 - ba / .55, 0, 1) * (np.abs(y) < ape) * dor) * liscio(.03, .06, f); H = H * np.clip(r.n(.010, 3) * 3 - .35, .1, 1)
    d['c'] = mix(d['c'], hx('#AEB6B2'), np.clip(H * 1.3, 0, 1)); d['m'] = np.clip(H * 1.2, 0, .85); d['r'] = d['r'] * (1 - .2 * H); d['h'] = d['h'] + H * .0004; return d
def d_fascia(r):
    """Cordino verde mare girato stretto, un giro rosso spento, cordoncini d'argento ai due capi."""
    v = r.p.Amap['uw'][..., 1]; gi = np.abs((((r.U + .0016 * r.V / r.H) / .0026) % 1) - .5) * 2; co = np.sqrt(np.clip(1 - gi ** 2, 0, 1)); tr = .5 + .5 * np.sin((r.V + r.U * .8) * 2 * math.pi / .0016); d = trama.tela(r, '#1B4E4A', .0016, usura=.5, col2='#102F2C'); d['c'] = d['c'] * (.42 + .62 * co + .10 * tr)[..., None]; d['h'] = co * .0008 + tr * .0001; ro = np.abs(v - .5) < .055; d['c'] = np.where(ro[..., None], mix(d['c'], hx('#6B2A22'), .85) * (.5 + .5 * co)[..., None], d['c'])
    e = np.minimum(v, 1 - v) * r.W; k = liscio(.0068, .0062, e); s = pittura.metallo(r, np.sqrt(np.clip(1 - ((e - .0034) / .0032) ** 2, 0, 1)), .0016, 'argento', .56, met=.76, ruv=.42, contr=.7); return pittura.su(d, s, k)
def d_puntale(r):
    u, v = r.p.Amap['uw'][..., 0] % 1, r.p.Amap['uw'][..., 1]; ba = np.abs(((r.U - np.abs(u - .25) * r.H * 1.4) / .0072) % 1 - .5) * 2; H = np.where((v > .15) & (v < .38), .35 + .5 * np.clip(1 - ba / .6, 0, 1), .62 + .2 * r.n(.008, 3)); H = np.maximum(H, np.clip(1.3 - np.min([np.abs(v - k) for k in (.03, .12, .42, .56)], 0) * r.W / .0016, 0, 1)); d = pittura.metallo(r, H, .0022, 'argento', .56, met=.76, ruv=.42, contr=.8); return d
def d_argento_(r): return d_puntale(r) if r.p.nome.startswith('puntale') else pu.d_argento_(r) if 'tav' in r.p.extra else d_liscio(r)
def d_liscio(r):
    if r.p.nome == 'cuspide':      # foglia affilata: costola chiara, piani satinati, fili lucidi
        u, v = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; co = np.abs(((u * 2) % 1) - .5) * 2; H = .58 + .10 * r.n(.004, 2) + .30 * liscio(.86, .98, co) + .22 * liscio(.10, .0, co) * (v > .2); H = np.where(v < .17, .45 + .4 * np.clip(1.4 - np.abs(v - .10) / .02, 0, 1), H); return pittura.metallo(r, H, .0010, 'argento', .62, met=.80, ruv=.34, contr=.6)
    l = r.U if r.p.nome in ('bocca', 'fondo') else r.V; L = r.W if r.p.nome in ('bocca', 'fondo') else r.H; H = .50 + .10 * r.n(.010, 3); e = np.minimum(l, L - l); H = np.maximum(H, np.clip(1.3 - np.abs(e - L * .30) / .0012, 0, 1))
    if r.p.nome == 'bocca': ba = np.abs((r.V / .0125) % 1 - .5) * 2; H = np.maximum(H, .85 * np.clip(1.2 - np.abs(ba - np.abs(l / L - .5) * 3) / .30, 0, 1) * (np.abs(l / L - .5) < .17))
    return pittura.metallo(r, H, .0016, 'argento', .52, met=.76, ruv=.44, contr=.8)
def d_asta(r):
    d = trama.tela(r, '#3A2A20', .003, usura=.4, col2='#241812'); v = r.U / r.W if r.W > r.H else r.V / r.H; k = np.max([liscio(.0075, .006, np.abs(r.U - q)) for q in (.010, .112)], 0) if r.W > .3 else 0 * r.U; d['c'] = mix(d['c'], hx('#1F5B56'), k * .9); d['r'] = d['r'] * .72; return d
def d_penna(r):
    u, v = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; q = np.sin((v * r.W / .0036 + u * 2.2) * 2 * np.pi); d = trama.tela(r, '#33625C', .002, usura=.3, col2='#1E403D'); d['c'] = d['c'] * (.84 + .16 * q)[..., None]; d['c'] = mix(d['c'], hx('#C9CDC6') * (.90 + .10 * q)[..., None], liscio(.70, .76, v) * .85); d['c'] = d['c'] * (1 - .45 * np.clip(1 - u / .10, 0, 1))[..., None]; d['h'] = q * .0001; return d
def d_faretra(r):
    """Cuoio bruno scuro cucito, due fasce verde mare fra punti chiari, la rondine d'argento a metà."""
    u, v = r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]; d = trama.cuoio(r, '#2E2621', .7, .56); L = v * r.W
    for q, w in ((.24, .010), (.74, .010)): e = np.abs(L - q * r.W); b = liscio(w, w - .001, e); d = pittura.su(d, trama.cuoio(r, '#1F524D', .6, .5), b); d['h'] = d['h'] + b * .0014; d = trama.cucitura(d, r, np.abs(e - w * 1.25), .0010, .0060, '#8A968F')
    e = np.minimum(u, 1 - u) * r.H; d = trama.cucitura(d, r, np.abs(e - .003), .0012, .0070, '#8A968F'); t = _TAV['rondine']; X, Y = (.5 - (r.V / r.H - .5) * r.H / .064), 1 - ((L - .5 * r.W) / .046 + .5); H, M = pittura.tavoletta(t, np.clip(X, 0, 1), np.clip(Y, 0, 1)); M = M * ((X > 0) & (X < 1) & (Y > 0) & (Y < 1)); s = pittura.metallo(r, H, .0040, 'argento', .52, met=.72, ruv=.46, contr=.8); om = np.clip(trama.sfoca(M, .003 * r.ppm) * 1.4 - M, 0, 1); d['c'] = d['c'] * (1 - .55 * om)[..., None]; return pittura.su(d, s, np.clip(M * 2 - .5, 0, 1))
def d_nero(r): return dict(c=r.pieno('#0D0B0A'), h=0 * r.U, r=0 * r.U + .95, m=0 * r.U)
def d_manico(r): d = pu.d_manico(r); d['c'] = d['c'] * .82; return d
# ------------------------------------------------ stampa
def disponi(pz, lato, mar):
    """Scaffali: i pezzi più alti prima. Cerca la densità più grande che ci sta."""
    pp = [p for p in pz if p.gemello is None]
    for p in pp: p.uv = p.uv - p.uv.min(0); p.dim = np.maximum(p.uv.max(0), 1e-3)
    def prova(k):
        x = y = alta = 0; out = {}
        for p in sorted(pp, key=lambda p: -p.dim[1] * p.dens):
            w, h = [max(4, math.ceil(v * p.dens * k)) + 2 * mar for v in p.dim]
            if w > lato: return None
            if x + w > lato: x, y, alta = 0, y + alta, 0
            out[p.nome] = (x + mar, y + mar, w - 2 * mar, h - 2 * mar); x += w; alta = max(alta, h)
        return out if y + alta <= lato else None
    k = 4000
    while prova(k) is None: k *= .985
    for n, q in prova(k).items(): p = next(p for p in pp if p.nome == n); p.rett, p.ppm = q, k * p.dens
    for p in pz:
        if p.gemello is not None: p.rett, p.ppm = p.gemello.rett, p.gemello.ppm; p.uv = p.uv - p.uv.min(0)
    return k
def riusa(q, capo):
    m = {p.nome: p for p in capo}
    for p in q: c = m[p.nome]; g = c.gemello or c; p.gemello = g; p.rett, p.ppm = g.rett, g.ppm; p.uv = (p.uv - p.uv.min(0)) / np.maximum(np.ptp(p.uv, axis=0), 1e-6) * g.dim
if __name__ == '__main__':
    lav, lato = os.path.abspath(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); _TAV = dict(rondine=pu._rondine())
    pittura.PEZZI.clear(); pittura.LUCIDI = ('braccio_',)      # qui comanda il materiale, non i nomi del Guerriero; la lacca può essere lucida
    pittura.MAT.update(legno=d_legno, fascia=d_fascia, argento_=d_argento_, manico=d_manico, asta=d_asta, penna=d_penna, faretra=d_faretra, nero=d_nero); cose = dict(arco=arco, freccia=freccia, faretra=faretra); L = {n: [f(i) for i in range(3)] for n, f in cose.items()}
    # le frecce della faretra usano i pixel di quella vera
    F = {p.nome: p for p in L['freccia'][0]}
    for p in L['faretra'][0]:
        if p.nome.startswith('penna_f'): gem(p, F['penna00'])
    tutti = [p for n in L for p in L[n][0]]
    for q in L.values():
        for l in q:
            for p in l: p.pesi = {'x': np.ones(len(p.v))}
    print('pixel per metro', round(disponi(tutti, lato, 4))); rg.rasterizza(tutti, lato); C, N, ORM, A = rg.dipingi(tutti, None, lato); m = rg.materiale('arco', rg.imm('arco_bc', C, lav, True), rg.imm('arco_n', N * .5 + .5, lav, False), rg.imm('arco_orm', ORM, lav, False), False); somma = 0
    def nodo(n, x, y, z, padre): e = bpy.data.objects.new(n, None); e.location = (x, y, z); bpy.context.scene.collection.objects.link(e); e.parent = padre
    capi = {}
    for n in L:
        for i, q in enumerate(L[n]):
            if i: riusa(q, L[n][0])
            ob = rg.mesh(n if not i else f'{n}_l{i}', q, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear(); t = sum(len(x) - 2 for p in q for x in p.f); somma += t; print(n, i, 'triangoli', t)
            while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
            if i: ob.parent = capi[n]
            else: capi[n] = ob
    print('in tutto', somma); a = capi['arco']; pa, pb = np.array([-.110, .806]), np.array([-.095, -.562])      # tacche della corda: (avanti, altezza), sul ventre dei puntali
    for n, (z, y) in (('punta_alto', pa), ('punta_basso', pb), ('corda', pb + (pa - pb) * ((.060 - pb[1]) / (pa[1] - pb[1]))), ('base_lama', pb), ('punta_lama', pa)): nodo(n, 0, -(z - (.009 if n != 'corda' else .009)), y, a)      # base_lama e punta_lama servono al bagliore, come nelle altre armi
    nodo('punta_freccia', 0, -LUNGA, 0, capi['freccia']); nodo('bocca_faretra', 0, 0, .190, capi['faretra'])
    bpy.ops.wm.save_as_mainfile(filepath=lav + '/arco.blend'); bpy.ops.export_scene.gltf(filepath=lav + '/arco.glb', export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
