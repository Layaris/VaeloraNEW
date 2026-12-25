"""Capelli raccolti, crocchie, barbe e ciocche. Si costruiscono sulla testa dritta e poi seguono la posa del capo."""
import math
import numpy as np
from geo import *
from vesti import pesi_corpo, mescola, fissa, Telo, ricorda, urto_corpo
class Testa:
    """La testa a riposo: superficie, punti notevoli, passaggio alla posa."""
    def __init__(s, c):
        s.c = c; s.v = c.v0; s.t = bvh(c.v0, c.f); s.H0 = c.ossa0['head'][1]; s.D, s.P = c.D0['head'], c.P0['head']; e = {k: (lambda v: (v.max(0) + v.min(0)) / 2)((c.parti[f'helper-{k}-eye'][0] - s.P) @ s.D + s.H0) for k in 'lr'}; s.oc = e; s.ez, s.ex, s.ey = e['l'][2], e['l'][0], e['l'][1]
        w = c.w['head'] > .5; q = c.v0[w]; s.cima = q[:, 2].max(); fr = q[(np.abs(q[:, 0]) < .006) & (q[:, 1] < s.ey)]; s.naso = fr[(fr[:, 2] < s.ez - .015) & (fr[:, 2] > s.ez - .07)]; s.naso = s.naso[s.naso[:, 1].argmin()]; s.mento = fr[(fr[:, 2] < s.naso[2] - .04)][:, 2].min() + .004; s.bocca = c.bocca
        late = q[(q[:, 0] > q[:, 0].max() - .012)]; s.or_ = late.mean(0); s.cen = V(0, s.or_[1] - .012, s.ez + .030); s.cy = s.cen[1]
    def posa(s, P): return s.P + (np.asarray(P) - s.H0) @ s.D.T
    def riposo(s, P): return (np.asarray(P) - s.P) @ s.D + s.H0
    def girare(s, N): return np.asarray(N) @ s.D.T
    def raggio(s, d): return raggio(s.t, s.cen, d, maxd=.3) or .1
def linea(T, uomo=True, alta=.0, stempia=.011):
    """Attaccatura dei capelli: altezza per angolo (0 fronte, pi nuca)."""
    e, o = T.ez, T.or_[2]; f = e + .060 + alta; X = [0, .35, .62, .85, 1.02, 1.20, 1.42, 1.62, 1.85, 2.1, 2.5, 3.1416]; st = stempia if uomo else .006; Y = [f - .004, f + st, f + st * .9, f - .010, e + .026, e + .004, e - .004, e + .026, e + .004, o - .032, o - .055, o - .060]
    x_ = np.linspace(-.6, 3.1416, 260); y_ = np.interp(np.abs(x_), X, Y); g = np.exp(-(np.arange(-24, 25) / 9.) ** 2); y_ = np.convolve(np.pad(y_, 24, 'edge'), g / g.sum(), 'valid')      # una M morbida, senza spigoli
    return lambda phi: np.interp(np.abs(phi), x_, y_)
def cuffia(T, pz, lin, raccolta, mat='capelli_tirati', nome='cuffia', gonfio=(.0025, .0065), nphi=56, nth=15, margine=-.008, uomo_=True):
    """Capelli tirati verso il punto 'raccolta' (direzione dal centro del capo). Il colore dei fili lo mette la pittura."""
    from trama import ciocche_grandi, verso_nodo; T.c.raccolta, T.c.mat_cuffia = raccolta, mat
    ph = np.linspace(-math.pi, math.pi, nphi + 1); A = norm(np.asarray(raccolta, float)); G = np.zeros((nth, nphi + 1, 3)); d3 = lambda p, t: V(math.sin(t) * math.sin(p), -math.sin(t) * math.cos(p), math.cos(t))
    for i, p in enumerate(ph[:-1]):
        a, b = .1, 2.7
        for _ in range(20):
            m = (a + b) / 2; q = T.cen + d3(p, m) * T.raggio(d3(p, m))
            if q[2] > lin(p) - margine: a = m
            else: b = m
        for j, u in enumerate(np.linspace(0, 1, nth)):
            th = a * (u ** .9) if j else 0.; d = d3(p, th); r = T.raggio(d); q = T.cen + d * r; e = q[2] - lin(p); su = float(interp(e if u > .35 else .2, [-.002, .012, .024, .042, .080], [-.0016, -.0008, .0004, gonfio[0], gonfio[0] + (gonfio[1] - gonfio[0]) * .65])) if u > .25 else gonfio[1]; G[j, i] = q + d * su
    G[:, -1] = G[:, 0]
    for _ in range(2): q = G[1:-2, :-1]; G[1:-2, :-1] = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; G[:, -1] = G[:, 0]; G[1:-2] = (G[:-3] + 2 * G[1:-2] + G[2:-1]) / 4
    for i in range(nphi):      # la lisciatura affonda la cuffia nella fronte: torna sempre sopra la pelle
        for j in range(1, nth):
            d = norm(G[j, i] - T.cen); r = np.linalg.norm(G[j, i] - T.cen); e = G[j, i, 2] - lin(ph[i]); G[j, i] = T.cen + d * max(r, T.raggio(d) + float(np.interp(e, [-.002, .012, .020, .028, .046], [-.0016, -.0008, -.0001, .0010, .0028])))
    psi, lu = verso_nodo(G, T, raccolta); g_, i_ = ciocche_grandi(psi, lu); al = liscio(.024, .058, G[..., 2] - lin(np.broadcast_to(ph, psi.shape).ravel()).reshape(psi.shape)); G = G + norm(G - T.cen) * ((.0052 * g_ + .0022 * i_ - .0010) * al * (1 if uomo_ else .8))[..., None]
    G[:, -1] = G[:, 0]
    p = griglia(nome, T.posa(G), mat, uv=None, angolo=180, alfa=True, doppia=False, dens=1.25); p.uv = np.stack([np.repeat(((ph + math.pi) / (2 * math.pi) * .46)[None], nth, 0).ravel(), np.repeat(np.linspace(0, .17, nth)[:, None], nphi + 1, 1).ravel()], 1); orienta(p, p.v - T.posa(T.cen)); fissa(p, 'head'); p.extra.update(raccolta=T.cen + A * .13, lin=lin); p.capo = T; pz.append(p); return p
def crocchia(T, pz, dove, r=.030, alto=.050, mat='capelli_crocchia', nome='crocchia', asse=(0, .25, 1), fascia='fascetta', schiaccia=1.):
    """Nodo di capelli attorcigliati sopra il capo, con una fascetta alla base."""
    d = norm(np.asarray(dove, float)); o = T.cen + d * (T.raggio(d) + .004); a = norm(np.asarray(asse, float)); X = norm(np.cross(V(0, 1, .01), a)); Y = np.cross(a, X); th = np.linspace(0, 2 * np.pi, 15); pr = [(-.006, .62), (.006, .60), (.014, .66), (.25 * alto, .95), (.50 * alto, 1.06), (.72 * alto, .98), (.88 * alto, .72), (.97 * alto, .38), (alto, .02)]
    G = np.array([[o + a * h + (X * math.cos(q) + Y * math.sin(q) * schiaccia) * r * k * (1 + .06 * math.sin(3 * q + h * 90)) for q in th] for h, k in pr]); p = griglia(nome, T.posa(G), mat, angolo=180, dens=1.3); orienta(p, p.v - T.posa(o + a * alto * .5)); pz.append(fissa(p, 'head'))
    if fascia: P = np.array([o + a * .008 + (X * math.cos(q) + Y * math.sin(q) * schiaccia) * r * .66 for q in np.linspace(0, 2 * np.pi, 14, endpoint=False)]); p = tubo(nome + '_fascia', T.posa(P), .0065, fascia, ns=5, chiuso=True, dens=1.); pz.append(fissa(p, 'head'))
    return o, a
class Ciocche:
    """Strisce di capelli: la tela ha sei tipi di ciocca in colonna."""
    def __init__(s, T, seme=1): s.T, s.rs = T, np.random.RandomState(seme); s.V, s.F, s.U, s.N, s.W = [], [], [], [], []
    def metti(s, p, n, dire, L, larg, piega=(0, 0, 0), tipo=0, cuore=.30, giu=0., seg=7, su=.003, punta=.05, muove=0., t=None, interra=0., nastro=False):
        """p, n: radice e normale; dire: verso di partenza; giu: quanto la gravità la piega."""
        T = s.T; t = t or T.t; u = np.linspace(0, 1, seg); P = [np.asarray(p) + np.asarray(n) * su]; dd = norm(np.asarray(dire, float)); passo = L / (seg - 1); piega = np.asarray(piega, float)
        for i in range(1, seg):
            dd = norm(dd + piega / seg + V(0, 0, -1) * giu / seg); q = P[-1] + dd * passo; h = t.find_nearest(Vector(q)); e = (q - np.array(h[0])) @ np.array(h[1])
            if e < su + .0015: q = q + np.array(h[1]) * (su + .0015 - e)
            P.append(q)
        P = np.array(P); P = P - norm(P - T.cen) * (interra * np.interp(u, [0, .16, .30], [1, .35, 0]))[:, None]; Tn = norm(np.gradient(P, axis=0)); R0 = norm(P - T.cen); B = norm(np.cross(Tn, R0)); Nn = norm(np.cross(B, Tn)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn); w = larg * np.interp(u, [0, .18, .5, .8, 1], [.35, .95, 1, .62, punta] if nastro else [.70, 1, 1, .66, punta])
        if nastro:      # un nastro piatto e sottile, con una fetta sola della tela: tanti peli fini al posto di pochi pennelli larghi
            o, la = len(s.V), min(1., larg / .0062); c0 = (tipo + .5 + (1 - la) * .42 * s.rs.uniform(-1, 1)) / 6; hw = .5 / 6 * .94 * la
            for i in range(seg):
                for j in (-1, 1): s.V.append(P[i] + B[i] * j * w[i] / 2); s.U.append((c0 + j * hw, u[i])); s.N.append(norm(Nn[i] * .55 + R0[i] * .6 + B[i] * j * .3)); s.W.append(muove * u[i])
            s.F += [(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2) for i in range(seg - 1)]; return
        G = np.stack([P - B * (w / 2)[:, None] - Nn * (w * cuore * .5)[:, None], P + Nn * (w * cuore * .5)[:, None], P + B * (w / 2)[:, None] - Nn * (w * cuore * .5)[:, None]], 1); k = (tipo + .5) / 6; hw = .5 / 6 * .94; o = len(s.V)
        for i in range(seg):
            for j in range(3): s.V.append(G[i, j]); s.U.append((k + (j - 1) * hw, u[i])); s.N.append(norm(Nn[i] * .55 + R0[i] * .6 + B[i] * (j - 1) * .45)); s.W.append(muove * u[i])
        for i in range(seg - 1):
            for j in range(2): a = o + i * 3 + j; s.F.append((a, a + 1, a + 4, a + 3))
    def chiudi(s, pz, nome='ciocche', mat='capelli', osso=None, dens=1.2):
        if not s.V: return
        T = s.T; p = Pezzo(nome, T.posa(np.array(s.V)), s.F, np.array(s.U) * V(.20, .13), mat, None, dens, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(T.girare(np.array(s.N))); w = np.array(s.W); mescola(p, {'head': 1 - w, osso: w} if osso else {'head': 1.}); pz.append(p); return p
def pelle_vicino(T, x, z, davanti=True):
    """Punto e normale della pelle davanti (o dietro) alla quota z."""
    h = T.t.ray_cast(Vector((x, T.cy - .3 if davanti else T.cy + .3, z)), Vector((0, 1 if davanti else -1, 0)), .5); return np.array(h[0]), np.array(h[1])
def ciuffi(T, C, lin, raccolta, n=26, L=.05, larg=.0045, tipi=(3, 6), fuori=.12, da=0., a=math.pi):
    """Ciocche sottili lungo l'attaccatura, tirate verso la crocchia: rompono il bordo della cuffia."""
    A = T.cen + norm(np.asarray(raccolta, float)) * .13; rs = C.rs
    for i in range(n):
        p = (da + (a - da) * (i + rs.uniform(.1, .9)) / n) * (1 if i % 2 else -1); z = lin(p) + rs.uniform(-.006, .003); d = V(math.sin(p), -math.cos(p), 0); lo, hi = .15, 2.6
        for _ in range(18):
            m = (lo + hi) / 2; q = V(math.sin(m) * d[0], math.sin(m) * d[1], math.cos(m)); k = T.cen + q * T.raggio(q)
            if k[2] > z: lo = m
            else: hi = m
        C.metti(k, q, (A - k) / np.linalg.norm(A - k) + q * fuori, L * rs.uniform(.7, 1.3), larg * rs.uniform(.7, 1.3), -q * .5, rs.randint(*tipi), .06, 0, 6, su=.0012)
def baffi_e_pizzo(T, largo=.030, mento=.020):
    """Zona dipinta sotto le ciocche di baffi e pizzo: così la radice non si legge come un pezzo attaccato."""
    return lambda L: np.minimum(T.or_[1] - .048 - L[:, 1], np.maximum(np.minimum.reduce([largo - np.abs(L[:, 0]), .0065 - np.abs(L[:, 2] - T.bocca - .0140 + np.abs(L[:, 0]) * .30), .02 + 0 * L[:, 0]]), np.minimum.reduce([mento - np.abs(L[:, 0]), T.bocca - .014 - L[:, 2], L[:, 2] - T.mento + .012])))      # solo davanti: alla stessa altezza c'è anche il collo
def barba_ciuffi(T, C, zona, L=.020, larg=.0125, np_=11, giri=(.10, .42, .78), arco=1.28, sale=.0012):
    """Ciuffi veri sopra la barba: file sfalsate di pennelli che scendono, più lunghi al mento."""
    rs = C.rs
    for j, w in enumerate(giri):
        for i in range(np_ + (j % 2)):
            p = -arco + 2 * arco * (i + (.5 if j % 2 == 0 else 0)) / np_ + rs.uniform(-.03, .03); d = V(math.sin(p), -math.cos(p), 0); B = []
            for z in np.linspace(T.bocca + .050, T.mento - .012, 40):
                o = V(0, T.cy + .010, z); h = T.t.ray_cast(Vector(o), Vector(d), .3)
                if h[0] is not None and zona(np.array([h[0]]))[0] > .004: B.append((np.array(h[0]), np.array(h[1])))
            if len(B) < 4: continue
            q, n = B[int(w * (len(B) - 1))]
            if q[1] > T.or_[1] - .074 or abs(q[0]) > T.or_[0] - .012: continue
            mento = math.exp(-(p / .55) ** 2)
            if abs(q[0]) < .024 and q[2] > T.bocca - .011: continue
            C.metti(q, n, V(-p * .15, -.05, -1) + n * .30, L * (.62 + .62 * mento) * rs.uniform(.85, 1.2), larg * rs.uniform(.85, 1.15), V(-q[0] * 9 * mento, .25, -.2), rs.randint(6), .34, .4, 5, su=sale + .0008 * j)
def baffi(T, C, n=7, largo=.026, L=.017, giu=.45, larg=.0068, alto=.0150, cala=.0060, lungo=.3):
    """Baffi di peli fini, dal solco sotto il naso agli angoli della bocca: fitti al centro, sempre più radi, corti e sottili verso il bordo di sopra e verso le punte."""
    R = C.rs.uniform
    for s in (-1, 1):
        #  quanti, larghezza, lunghezza, quota in più, oltre la fine, tratti, stacco
        for q_, la, lu, su_, oltre, seg, st in ((2 * n, .0040, 1., .0, 1., 5, .0005), (2 * n, .0031, .92, .0012, 1.04, 5, .0011), (int(2.4 * n), .0017, .62, .0030, 1.10, 4, .0002), (int(1.3 * n), .0013, .46, .0050, 1.14, 4, .0002)):
            for k in range(q_):
                w = (k + R(.1, .9)) / q_ * oltre; q, m = pelle_vicino(T, s * (.0026 + w * (largo - .0026)), T.bocca + alto + su_ * (1 - .35 * w) - w * cala - .0024 * R(0, 1)); C.metti(q, m, V(s * (.60 + .50 * w + R(-.10, .10)), -.12, -giu - .25 * w + R(-.16, .16)), L * lu * (.85 + lungo * w) * R(.7, 1.25), la * R(.75, 1.2), V(s * .3, .2, -.8), C.rs.randint(6), .32, .5, seg, su=st, nastro=True)
def basetta(T, L, alto): return np.maximum(alto, np.interp(L[:, 1], [T.or_[1] - .084, T.or_[1] - .062], [-9, T.ez - .012]) * (np.abs(L[:, 0]) > .045) + -9 * (np.abs(L[:, 0]) <= .045))      # davanti all'orecchio la barba sale fino ai capelli
def barba(T, pz, mat, zona, nome='barba', alto=.004, dens=1.5):
    """Barba corta: guscio della mandibola con il bordo sfumato dai fili. zona(L) > 0 dove c'è barba."""
    c = T.c; m0 = np.array([T.v[list(q)].mean(0) for q in c.f]); s = (zona(m0) > -.012) & (m0[:, 2] > T.mento - .06) & (m0[:, 2] < T.ez) & (c.w['head'][[q[0] for q in c.f]] > .05) & (np.abs(m0[:, 0]) < .058) & (m0[:, 2] < T.bocca + .008); from vesti import parte_corpo
    p = parte_corpo(c, nome, s, mat, dens=dens, alfa=True, angolo=180); N = normali_vertici(c.v, c.f)[p.dal_corpo]; z = zona(T.v[p.dal_corpo]); p.v = p.v + N * ((.0002 + alto * liscio(.008, .034, z)) * liscio(.060, .034, np.abs(T.v[p.dal_corpo][:, 0])))[:, None]; p.capo = T; p.extra['zona'] = zona; p.extra.pop('N', None); c.zona_barba = zona; pz.append(p); return p

# ------------------------------------------------------------------ le cinque teste
def fabbro(c, pz):
    T = c.capo = Testa(c); R = (0, .62, 1); l = linea(T, alta=-.009); c.linea_capelli = l; cuffia(T, pz, l, R); crocchia(T, pz, (0, .60, 1), .027, .046, asse=(0, .75, 1)); C = Ciocche(T, 3)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, np.interp(np.abs(L[:, 0]), [0, .018, .030, .044, .058, .068, .08], [T.bocca + .0205, T.bocca + .0190, T.bocca - .001, T.bocca - .004, T.bocca + .012, T.bocca + .050, T.ez]) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .016, T.mento + .034]), T.or_[1] - .030 - L[:, 1] - np.maximum(0, L[:, 2] - T.bocca) * .35]); barba(T, pz, 'barba_nera', zb, alto=.0035); barba_ciuffi(T, C, zb, .017); baffi(T, C, 6, .024, .014); C.chiudi(pz); return T
def mercante_generale(c, pz):
    T = c.capo = Testa(c); R = (0, .15, 1); l = linea(T, alta=-.004); c.linea_capelli = l; cuffia(T, pz, l, R); C = Ciocche(T, 4); berretto(T, pz)
    c.zona_barba = baffi_e_pizzo(T, .032, .017)
    baffi(T, C, 8, .0295, .019, .50, alto=.0164, cala=.0065, lungo=.7)
    for q_, la, lu in ((26, .0050, 1.), (22, .0032, .85), (16, .0018, .55)):      # pizzo: dentro pieno, ai lati e in alto pochi peli corti
        for k in range(q_): x = ((k + C.rs.uniform(0, 1)) / q_ - .5) * (.036 if la > .004 else .042 if la > .002 else .048); q, n = pelle_vicino(T, x, T.mento + .009 + abs(x) * .35 + C.rs.uniform(0, .0095) + (.003 if la < .002 else 0)); C.metti(q, n, V(x * 9, -.45 if la > .002 else -.2, -1), (.050 - abs(x) * 1.3) * lu * C.rs.uniform(.6, 1.1), la * C.rs.uniform(.75, 1.15), V(-x * 25, .25 + C.rs.uniform(-.1, .1), -.3), C.rs.randint(6), .35, .4, 6 if la > .002 else 4, su=C.rs.uniform(.0004, .0026) if la > .002 else .0003, nastro=True)
    C.chiudi(pz); return T
def berretto(T, pz):
    """Berretto di stoffa scura a spicchi, con fascia alta e fermaglio di bronzo."""
    ph = np.linspace(-math.pi, math.pi, 33); pr = [(.034, .004), (.036, .0085), (.062, .0095), (.070, .0100), (.072, .012), (.088, .016), (.104, .013), (.118, .000), (.127, -.030), (.130, -.075)]; G = np.zeros((len(pr) + 1, 33, 3)); o = V(0, T.cy, 0)
    for i, p in enumerate(ph):
        d = V(math.sin(p), -math.cos(p), 0); r1 = max(raggio(T.t, o + V(0, 0, T.ez + .036), d, maxd=.3), .06); r2 = max(raggio(T.t, o + V(0, 0, T.ez + .070), d, maxd=.3), .06)
        for j, (h, f) in enumerate(pr): r = (r1 if h < .05 else r2 * .5 + r1 * .5) + f + (.0035 * math.cos(p * 8) if h > .08 else 0); G[j, i] = o + d * max(r, .004) + V(0, 0, T.ez + h + .014 * math.cos(p) * (h < .2) * -1 + .012)
        G[-1, i] = o + V(0, 0, T.ez + .147)
    p = griglia('berretto', T.posa(G), 'berretto', angolo=60, dens=1.1); orienta(p, p.v - T.posa(T.cen)); pz.append(fissa(p, 'head')); q, n = pelle_vicino(T, 0, T.ez + .055); q = G[2, 16]; a = np.linspace(0, 2 * np.pi, 13); g = np.array([[q + V(math.sin(b) * r * .8, -h, math.cos(b) * r) for b in a] for r, h in ((.0165, -.002), (.0165, .003), (.012, .005), (.009, .004), (.006, .0075), (.0, .009))]); p = griglia('fermaglio', T.posa(g), 'bronzo', angolo=50, dens=1.6); orienta(p, np.repeat(T.girare(V(0, -1, 0))[None], len(p.v), 0)); pz.append(fissa(p, 'head'))
def custode(c, pz):
    T = c.capo = Testa(c); R = (0, .30, 1); l = linea(T, alta=.004, stempia=.018); c.linea_capelli = l; cuffia(T, pz, l, R, 'capelli_tirati_grigi'); crocchia(T, pz, (0, .28, 1), .026, .044, 'capelli_crocchia_grigi', asse=(0, .35, 1), fascia='fascetta_blu'); C = Ciocche(T, 5); spillone(T, pz, (0, .28, 1), (0, .35, 1))
    c.zona_barba = baffi_e_pizzo(T, .034, .022)
    for s in (-1, 1):
        for k in range(15): w = k / 14; q, n = pelle_vicino(T, s * (.003 + w * .027), T.bocca + .0172 - w * .0065 - .0024 * (k % 2)); C.metti(q, n, V(s * (.75 + .25 * w), -.22, -.55 - .35 * w), (.052 + .030 * w) * C.rs.uniform(.45, 1.1), .0074 * C.rs.uniform(.7, 1.05), V(s * .25, .10, -1.3), k % 6, .30, 1.5, 8, su=.0008)
    for k in range(26):
        x = (k - 12.5) * .0024; r_ = (k * 7) % 5 / 5; q, n = pelle_vicino(T, x, T.mento + .013 + abs(x) * .50 + .006 * (k % 3) / 2); C.metti(q, n, V(x * 6, -.50, -1), .150 - abs(x) * 2.6 - .050 * r_, .0112 * C.rs.uniform(.7, 1.05), V(-x * 24, .30 + .1 * r_, -.2), k % 6, .35, .5, 9, su=.0006 + .0012 * (k % 3), muove=.35)
    C.chiudi(pz, mat='capelli_grigi'); return T
def spillone(T, pz, dove, asse, mat='bronzo', l=.055):
    d = norm(np.asarray(dove, float)); o = T.cen + d * (T.raggio(d) + .004) + norm(np.asarray(asse, float)) * .022; P = np.array([o + V(x, 0, .1 * x) for x in np.linspace(-l, l, 7)]); pz.append(fissa(tubo('spillone', T.posa(P), [.001, .0022, .0026, .0028, .003, .0055, .004], mat, ns=6, dens=1.2, tappi=True), 'head'))
def maestro_armi(c, pz):
    T = c.capo = Testa(c); R = (0, .55, 1); l = linea(T, alta=-.007); c.linea_capelli = l; cuffia(T, pz, l, R); crocchia(T, pz, (0, .55, 1), .025, .042, asse=(0, .7, 1), fascia='bronzo'); C = Ciocche(T, 6)
    ph = np.linspace(-math.pi, math.pi, 41)[:-1]; P = []       # fascia di stoffa sulla fronte, annodata dietro
    for p in ph: d = V(math.sin(p), -math.cos(p), 0); q = V(0, T.cy, T.ez + .050 - .012 * (1 - math.cos(p)) / 2); P.append(q + d * (raggio(T.t, q, d, maxd=.3) + .006 + .012 * liscio(.5, 1.5, abs(p))))
    P = np.array(P); f = nastro('fascia_fronte', P, .026, T.t, 'fascia_fronte', alto=.0065, nu=4, chiuso=True, normale=norm((P - T.cen) * V(1, 1, 0)), dens=1.1); f.v = T.posa(f.v); pz.append(fissa(f, 'head'))
    for s in (-1, 1):
        q = P[0]; G = np.array([[q + V(s * (.004 + w * .022) + x * .010, .008 + .010 * math.sin(w * 3), -w * .17 + .003 * i) for i, x in enumerate((-1, 0, 1))] for w in np.linspace(0, 1, 7)]); p = griglia(f'capo_fascia{s}', T.posa(G), 'fascia_fronte', doppia=True, angolo=180); orienta(p, np.repeat(V(0, 1, 0)[None], len(p.v), 0)); pz.append(fissa(p, 'head'))
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .020, T.bocca + .019, T.bocca + .002, T.bocca - .002, T.bocca + .022, T.ez - .010]) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .014, T.mento + .040]), T.or_[1] - .016 - L[:, 1]]); barba(T, pz, 'barba_nera', zb, alto=.003); barba_ciuffi(T, C, zb, .014, .011, arco=1.10); baffi(T, C, 7, .028, .017, .60); C.chiudi(pz); return T
def mercante_stoffe(c, pz):
    T = c.capo = Testa(c); R = (0, .55, 1); l = linea(T, False, -.010); c.linea_capelli = l; cuffia(T, pz, l, R, gonfio=(.0035, .010)); o, a = crocchia(T, pz, (0, .50, 1), .036, .048, asse=(0, .8, 1), schiaccia=.85); C = Ciocche(T, 7)
    # chioma sciolta dietro: due teli simulati che poggiano sulle spalle
    urti = [urto_corpo(c, .012)] + [(p.fitta[0], p.fitta[1], .010) for p in pz if p.nome in ('busto', 'giacca')]
    for j, (apre, L, z0, su) in enumerate(((1.12, .56, -.020, .005), (.88, .62, .010, .011))):
        nu, nv = 41, 41; ph = np.linspace(math.pi - apre, math.pi + apre, nu); G = np.zeros((nv, nu, 3)); R_ = np.zeros((nv, nu, 3))
        for i, p in enumerate(ph):
            q0 = V(0, T.cy, T.or_[2] + z0 + .05); d = V(math.sin(p), -math.cos(p), 0); b = q0 + d * (raggio(T.t, q0, d, maxd=.3) + su - .012 + .002 * math.sin(i * 1.7)); 
            for k, w in enumerate(np.linspace(0, 1, nv)): G[k, i] = b + d * (.05 * math.sin(min(w * 2.2, 1.57)) + .012 * w * math.sin(i * .9 + j)) + V(-b[0] * .25 * w, 0, -L * w)
        G = T.posa(G); t = Telo(G); fe = np.zeros((nv, nu)); fe[:4] = 1
        def fai(): t.simula(fe, urti, passi=45, piega=.8, massa=.3, tira=20); return t.G
        t.G = ricorda(('chioma', j, G, [u[0] for u in urti]), fai); t.liscia(2); p = t.pezzo(f'chioma{j}', 'chioma', 4, 4, alfa=True, doppia=True, angolo=180, dens=1.0); orienta(p, np.repeat(V(0, 1, .2)[None], len(p.v), 0)); w = pesi_corpo(c, p, ('spine', 'neck', 'head', 'clavicle')).pesi; a_ = np.repeat(np.linspace(0, 1, p.forma[0]), p.forma[1]); h = 1 - liscio(.12, .55, a_); p.pesi = {k: x * (1 - h) for k, x in w.items()}; p.pesi['head'] = p.pesi.get('head', 0) + h; pz.append(p)
    for s in (-1, 1):       # ciocche davanti alle orecchie
        for k, (f, L, w) in enumerate(((1.10, .15, .008), (1.20, .19, .009), (1.04, .10, .006))): z = l(f) + .022; d = V(math.sin(f) * s, -math.cos(f), 0); q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3); C.metti(b, d, d * .4 + V(0, -.12, -1), L, w, d * -.35, k + 3 * (k == 2), .15, .8, 9, su=.004, muove=.2)
    ornamento(T, pz, o, a); C.chiudi(pz); return T
def ornamento(T, pz, o, a):
    """Pettine d'oro con tre fiori e due fili di perle."""
    fiori = []; X = V(1, 0, 0)
    for x, r in ((-.024, .013), (0, .017), (.024, .013)):
        q = o + V(x, -.022, .012 - abs(x) * .3); n = norm(V(x * 8, -1, .55)); u = norm(np.cross(V(0, 0, 1), n)); w = np.cross(n, u); g = np.array([[q + (u * math.cos(b) + w * math.sin(b)) * r * k * (1 + .22 * math.cos(5 * b) * (k > .3)) + n * h for b in np.linspace(0, 2 * np.pi, 21)] for k, h in ((1, 0), (.75, .004), (.40, .0025), (.26, .006), (.0, .008))]); p = griglia('fiore', g, 'oro_fine', dens=2.0, angolo=60); orienta(p, np.repeat(n[None], len(p.v), 0)); fiori.append(p)
    p = unisci('fiori', fiori); p.v = T.posa(p.v); pz.append(fissa(p, 'head')); L = []
    for s in (-1, 1):
        P = np.array([o + V(s * (.040 + .012 * w), -.012 + .006 * w, .006 - .062 * w) for w in np.linspace(0, 1, 9)]); L.append(tubo('perle', P, [.0012, .003, .0012, .003, .0012, .003, .0012, .0045, .001], 'oro_fine', ns=5, dens=1.2))
    P = np.array([o + V(x, -.010, .004 + .2 * abs(x)) for x in np.linspace(-.044, .044, 9)]); L.append(tubo('pettine', P, .0028, 'oro_fine', ns=5)); p = unisci('perle', L); p.v = T.posa(p.v); pz.append(fissa(p, 'head'))
def elmo(T, pz):
    """Elmo a spicchi con fascia di bronzo, cuspide e coda di crine rosso."""
    ph = np.linspace(-math.pi, math.pi, 33); o = V(0, T.cy, 0); pr = [(.030, .006), (.032, .0125), (.050, .0130), (.056, .0125), (.080, .0140), (.104, .006), (.124, -.018), (.138, -.050), (.146, -.080)]; G = np.zeros((len(pr) + 1, 33, 3))
    for i, p in enumerate(ph):
        d = V(math.sin(p), -math.cos(p), 0); r1 = max(raggio(T.t, o + V(0, 0, T.ez + .040), d, maxd=.3), .06); r2 = max(raggio(T.t, o + V(0, 0, T.ez + .066), d, maxd=.3), .06); giu = -.030 * liscio(1.0, 1.9, abs(p))
        for j, (h, f) in enumerate(pr): r = (r1 if h < .055 else (r1 + r2) / 2) + f + (.0028 * abs(math.cos(p * 4)) if h > .07 else 0); G[j, i] = o + d * max(r, .008) + V(0, 0, T.ez + h + .012 + (giu if h < .055 else 0))
        G[-1, i] = o + V(0, 0, T.ez + .162)
    p = griglia('elmo', T.posa(G), 'elmo', angolo=50, dens=1.1); orienta(p, p.v - T.posa(T.cen)); pz.append(fissa(p, 'head')); c0 = o + V(0, 0, T.ez + .155)
    pz.append(fissa(tubo('cuspide', T.posa(np.array([c0 + V(0, 0, h) for h in (0, .008, .016, .024, .034, .050)])), [.013, .015, .008, .010, .007, .001], 'bronzo', ns=8, dens=1.2), 'head'))
    P = np.array([c0 + V(0, y, z) for y, z in ((0, .026), (.022, .034), (.050, .020), (.072, -.018), (.082, -.070), (.084, -.120))]); pz.append(fissa(tubo('crine', T.posa(P), [.007, .012, .017, .020, .018, .010], 'crine', ns=9, alfa=True, doppia=True, dens=1.0), 'head'))
def cappello(T, pz):
    """Cappello di paglia a cono, legato sotto il mento."""
    ph = np.linspace(-math.pi, math.pi, 37); o = V(0, T.cy + .004, T.ez + .046); A = norm(V(0, .10, 1)); X = V(1, 0, 0); Y = np.cross(A, X); pr = [(.205, -.026), (.212, -.022), (.208, -.017), (.160, .014), (.110, .046), (.060, .082), (.022, .108), (.001, .114)]
    G = np.array([[o + A * h + (X * math.sin(p) - Y * math.cos(p)) * r * (1 + .012 * math.sin(p * 5 + r * 30)) for p in ph] for r, h in pr]); p = griglia('cappello', T.posa(G), 'paglia', angolo=60, doppia=True, dens=.75); orienta(p, p.v - T.posa(o - A * .2)); pz.append(fissa(p, 'head'))
    for s in (-1, 1): P = [V(s * T.or_[0] * 1.02, T.or_[1] - .022, T.ez + .035), V(s * T.or_[0] * .98, T.or_[1] - .030, T.ez - .030), V(s * .052, T.or_[1] - .036, T.mento + .035), V(s * .020, T.or_[1] - .052, T.mento - .010)]; Q = curva(P, 9); q, n = vicino(T.t, Q); Q = np.where(((Q - q) * n).sum(1, keepdims=True) < .003, q + n * .003, Q); pz.append(fissa(tubo(f'laccio{s}', T.posa(Q), .0024, 'fascetta', ns=5, dens=.6), 'head'))
def guardia(c, pz):
    T = c.capo = Testa(c); l = linea(T); c.linea_capelli = l; cuffia(T, pz, l, (0, .6, .8)); elmo(T, pz); c.zona_barba = baffi_e_pizzo(T, .026, .010); C = Ciocche(T, 11)
    baffi(T, C, 7, .0245, .0150, .42, alto=.0162, cala=.0050, lungo=.45)
    C.chiudi(pz); return T
def mercante_armi(c, pz):
    T = c.capo = Testa(c); R = (0, .95, .55); l = linea(T, alta=.002, stempia=.016); c.linea_capelli = l; cuffia(T, pz, l, R); crocchia(T, pz, (0, .95, .50), .022, .034, asse=(0, .9, -.1)); C = Ciocche(T, 12)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0215, T.bocca + .0205, T.bocca + .004, T.bocca + .006, T.bocca + .034, T.ez])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .020, T.mento + .030]), T.or_[1] - .012 - L[:, 1]]); barba(T, pz, 'barba_nera', zb, alto=.005); barba_ciuffi(T, C, zb, .026, .014); baffi(T, C, 7, .028, .020, .55)
    for k in range(23): x = (k - 11) * .0027 + C.rs.uniform(-.001, .001); q, n = pelle_vicino(T, x, T.mento + .010 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.060 - abs(x) * .9) * C.rs.uniform(.6, 1.1), .0098 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 6, su=.001 + .001 * (k % 3))
    C.chiudi(pz); return T
def passante_a(c, pz): T = c.capo = Testa(c); l = linea(T); c.linea_capelli = l; cuffia(T, pz, l, (0, .7, .7)); cappello(T, pz); return T
def passante_b(c, pz):
    T = c.capo = Testa(c); R = (0, .80, .62); l = linea(T, False, -.013); c.linea_capelli = l; cuffia(T, pz, l, R, gonfio=(.0045, .012)); crocchia(T, pz, (0, .80, .66), .040, .050, asse=(0, .70, .72), schiaccia=.9, fascia='fascetta'); spillone(T, pz, (0, .80, .66), (0, .70, .72), 'bronzo', .066); C = Ciocche(T, 13)
    for s in (-1, 1):      # dalla riga in mezzo scendono sulle tempie e girano sopra l'orecchio verso il nodo
        for k in range(9):
            w = k / 8; p0 = V(s * (.0035 + .004 * (k % 2)), 0, 0); f = .02 + .02 * w; d = V(math.sin(f) * s, -math.cos(f), 0); z = T.ez + .062 + .026 * w; q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3) + p0; C.metti(b, norm(b - T.cen), V(s * 1., .10 + .5 * w, -.62 + .55 * w), .118 + .02 * w, .0190, V(-s * .25, 1.7, -.95 + .75 * w), k % 6, .22, .15, 11, su=.0030 + .0011 * (k % 3), punta=.25, interra=.0105)
    for s in (-1, 1):
        for k, (f, L, w) in enumerate(((1.08, .050, .0045), (1.18, .066, .0045))): z = l(f) + .022; d = V(math.sin(f) * s, -math.cos(f), 0); q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3); C.metti(b, d, d * .2 + V(0, .5, -1), L, w, V(0, .9, 0) - d * .3, k, .15, .4, 8, su=.003)
    C.chiudi(pz); return T
TESTE = dict(guardia=guardia, mercante_armi=mercante_armi, passante_a=passante_a, passante_b=passante_b, fabbro=fabbro, mercante_generale=mercante_generale, custode=custode, maestro_armi=maestro_armi, mercante_stoffe=mercante_stoffe)
import capelli_nuovi; TESTE.update(capelli_nuovi.TESTE)
import capelli_mestieri; TESTE.update(capelli_mestieri.TESTE, soldato_borgo=guardia)
