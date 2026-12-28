"""Gazza d'Argento: una gazza vera, nera e bianca, coda lunga a gradini, riflessi blu e verdi sulle penne, ladra di cose che luccicano. Piccola: coda corta e piumino ai fianchi; giovane: una moneta bucata nel becco; adulta: la coda intera orlata d'argento e una collana con quello che ha rubato."""
from famiglio import *
import famiglio as fa, gufetto as gu
from gufetto import penne
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.66, .84, 1.)[ST - 1]; TE = (1.30, 1.16, 1.06)[ST - 1]; CL = (.46, .80, 1.)[ST - 1]; fa.tinta = tinta
K = lambda x, y, z: V(x, y, z) * k_
TC = V(0, .262, .074)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
def h_(p): return (p / k_ - TC) / TE
ASB = unita(V(0, .40, .92)); RO, SG = (.0094, .0090, .0086)[ST - 1] * k_, unita(V(.90, .10, .42)); OC = H(.034, .006, .018); SP, GO, PO, UL = K(.052, .194, .026), K(.069, .172, -.040), K(.060, .154, -.108), K(.032, .137, -.190)
NERO, BLU, VERDE, VIOLA, BIANCO, ARGENTO, OMBRA = map(tinta, ('#15171d', '#1d3f78', '#1d6152', '#43306e', '#f1f1f0', '#cdd6e2', '#8b93a3'))
def volume():
    F = Forma(); u = lambda o, c, r, k=.02, op=1: F.uovo(o, c, V(*r) * k_, k * k_, op); t = TE; f = lambda o, a, b, ra, rb, k=.02: F.fuso(o, a, b, tuple(np.broadcast_to(ra, 2) * k_), tuple(np.broadcast_to(rb, 2) * k_), k * k_)
    f('bacino', K(0, .150, -.020), K(0, .142, -.082), (.054, .054), (.036, .032), .04); u('torace', K(0, .172, .008), (.061, .060, .074), .05); u('torace', K(0, .162, .040), (.052, .054, .046), .04)
    f('torace', K(0, .196, .044), H(0, -.018, -.010), (.042, .046), (.033 * t, .034 * t), .04)
    u('testa', H(0, 0, 0), (.0400 * t, .0375 * t, .0470 * t), .02); u('testa', H(0, .008, .016), (.0290 * t, .0260 * t, .0300 * t), .016); f('testa', H(0, -.003, .030), H(0, -.006, .052), (.0200 * t, .0190 * t), (.0125 * t, .0130 * t), .014)      # fronte bassa che scende sul becco
    f('coscia_s', K(.030, .138, -.026), K(.034, .098, -.012), (.0270, .0290), (.0130, .0140), .024); f('stinco_s', K(.034, .098, -.012), K(.036, .018, .002), .0082, .0064, .008)
    for d in (-1, 0, 1): f('piede_s', K(.036, .0120, .003), K(.036 + d * .017, .0068, .037 - .006 * abs(d)), .0070, .0052, .004)
    f('piede_s', K(.036, .0120, .001), K(.036, .0068, -.026), .0066, .0048, .004); f('coda1', K(0, .142, -.082), K(0, .134, -.138), (.030, .020), (.021, .010), .02); return F
TG = dict(su=(.80, .76, .72)[ST - 1], giu=(.78, .74, .70)[ST - 1], incl=.03, largo=1.24); FORMA = volume(); OC = posa_occhio(FORMA, OC, SG, RO, k_, .80)
def volume(): return FORMA
ZB = lambda z: .046 + (z - .046) * (.74, .90, 1.)[ST - 1]; BE = [H(0, -.004, .046), H(0, -.0041, ZB(.0595)), H(0, -.0050, ZB(.0725)), H(0, -.0070, ZB(.0830)), H(0, -.0098, ZB(.0890))]      # i piccoli hanno il becco corto
G = [('corpo', None, K(0, .130, -.008)), ('bacino', 'corpo', K(0, .140, -.024)), ('torace', 'corpo', K(0, .166, .010)), ('testa', 'torace', H(0, -.026, -.014)), ('mascella', 'testa', H(0, -.012, .040)), ('palpebra_s', 'testa', OC), ('ala1_s', 'torace', SP), ('ala2_s', 'ala1_s', GO), ('ala3_s', 'ala2_s', PO),
     ('coscia_s', 'bacino', K(.030, .138, -.026)), ('stinco_s', 'coscia_s', K(.034, .098, -.012)), ('piede_s', 'stinco_s', K(.036, .018, .002)), ('coda1', 'bacino', K(0, .142, -.092)), ('coda2', 'coda1', K(0, .134, -.160 - .05 * CL)), ('cosa', 'testa', H(0, -.014, .090))]
SK = Ossa(G); LUCODA = .285 * CL; p_ = .0031 * k_; ASSI = (asse([(0, .100 * k_, p_)]), asse([(-.006, (TC[1] + .062 * TE) * k_, p_)]), asse([(-.175 * k_, (TC[2] + .075 * TE) * k_, p_)]))
def sull_ala(s, w):
    """Punto dell'ala chiusa lungo il fianco: s da spalla (0) a punta (1), w dal dorso (-1) alla pancia (1)."""
    q = V(*[np.interp(s, (0, .42, .78, 1), [a[i] for a in (SP, GO, PO, UL)]) for i in range(3)]); la = np.interp(s, (0, .15, .42, .75, 1), (.026, .037, .038, .027, .009)) * k_; return q + V(.16 - .20 * abs(w), -1., -.10) * w * la
def ala(cam):
    n, m = 10, 7; S_, W_ = np.linspace(0, 1, n), np.linspace(-1, 1, m); E = np.array([[sull_ala(s, w) for w in W_] for s in S_]).reshape(-1, 3); nn = unita(cam.normale(E, .02) * [1, .7, .15] + V(.25, .1, 0)); g = np.array([[(.0185 * (1 - w * w) ** .8 + .0050) * (1 - .45 * s) for w in W_] for s in S_]).reshape(-1, 1) * k_; d = np.clip(.0075 * k_ - cam(E), 0, .036 * k_)[:, None]; A = E + nn * (d + g); B = E + nn * (d - .0015 * k_); P = np.vstack([A, B]); k = n * m; F = []
    for i in range(n - 1):
        for j in range(m - 1): a = i * m + j; F += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m), (k + a, k + a + m + 1, k + a + 1), (k + a, k + a + m, k + a + m + 1)]
    giro = [j for j in range(m)] + [i * m + m - 1 for i in range(1, n)] + [(n - 1) * m + j for j in range(m - 2, -1, -1)] + [i * m for i in range(n - 2, 0, -1)]
    for a, b in zip(giro, giro[1:] + giro[:1]): F += [(a, k + a, k + b), (a, k + b, b)]
    F = np.array(F); f = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]); F = F if f[0] > 0 else F[:, ::-1]; w = np.zeros((len(P), len(SK.ossa))); s = np.tile(np.repeat(S_, m), 2); a, b = gradino(.28, .50, s), gradino(.62, .84, s); w[:, SK.ix['ala1_s']] = 1 - a; w[:, SK.ix['ala2_s']] = a * (1 - b); w[:, SK.ix['ala3_s']] = a * b; return P, F, w
def timoniere(R):
    """La coda: sei penne per lato, a gradini, le due di mezzo lunghissime; sottili, un poco a tetto, ognuna sotto la vicina."""
    for i in range(6):
        L = LUCODA * (1 - .125 * i - .03 * (i > 0)); x0, ap = .0035 + .0038 * i, .040 * i; b = K(x0, .1425 - .0022 * i, -.100); d = unita(V(ap + .012, -.10 - .012 * i, -1.)); l = unita(V(1, -.16 - .05 * i, ap)); G_ = []
        for t, lar in ((0, .40), (.30, .80), (.62, 1.), (.86, 1.02), (.96, .84), (1., .42)): c = b + d * L * t * k_ + V(0, -.018 * t * t * CL, 0) * k_; G_.append([c + l * z * .0175 * lar * k_ + V(0, -.0022 * abs(z) * lar, 0) * k_ for z in (-1, 0, 1)])
        G_ = np.maximum(np.array(G_), [[[2e-4, -9, -9]]]) if i == 0 else np.array(G_); P, F = lamina(G_); w = np.zeros((len(P), len(SK.ossa))); t = gradino(-.13 * k_, (-.16 - .10 * CL) * k_, P[:, 2]); w[:, SK.ix['coda1']] = 1 - t; w[:, SK.ix['coda2']] = t; R.append((P, F, w, 14, V(i / 6, L * k_, 0), True))
def pezzi(cam):
    P, F, w = ala(cam); R = occhi(OC, RO, SG) + palpebre(OC, RO, SG, TG, NERO) + [(P, F, w, 11, NERO)]; timoniere(R)
    a = np.arange(8) * np.pi / 4; r = [(.0112, .0104), (.0096, .0096), (.0072, .0078), (.0043, .0050), (.0008, .001)]; P, F = anelli([b + V(0, .0015, 0) * TE * k_ + (np.outer(np.cos(a), V(1, 0, 0)) * x + np.outer(np.maximum(np.sin(a), -.35), V(0, 1, .10)) * y) * TE * k_ for b, (x, y) in zip(BE, r)]); R.append((P, F, 'testa', 3, tinta('#17181c'), False))
    r = [(.0094, .0072), (.0080, .0064), (.0056, .0050), (.0026, .0026), (.0006, .0006)]; P, F = anelli([b - V(0, .0035, .004 * i) * TE * k_ + (np.outer(np.cos(a), V(1, 0, 0)) * x + np.outer(np.minimum(np.sin(a), .25), V(0, 1, .10)) * y) * TE * k_ for i, (b, (x, y)) in enumerate(zip(BE, r))]); R.append((P, F, 'mascella', 3, tinta('#1b1c20'), False))
    for x, z, l in ((.019, .031, 0), (.036, .037, 0), (.053, .031, 0), (.036, -.026, -1)): d = V((x - .036) * .5, -.001, .013 if l == 0 else -.012); P, F = tubo([K(x, .0075, z), K(x, .0085, z) + d * k_ * .6, K(x, .0016, z) + d * k_ * 1.1], V(.0044, .0034, .0008) * k_, 4); R.append((P, F, 'piede_s', 3, tinta('#101114')))
    L_ = []
    for i in range(9):                                                                 # remiganti vere: le corte in alto sulla schiena, le lunghe in fuori, ognuna sotto la vicina
        s = .20 + .78 * i / 8; a_, b_ = float(gradino(.28, .50, s)), float(gradino(.62, .84, s)); w = np.zeros(len(SK.ossa)); w[SK.ix['ala1_s']], w[SK.ix['ala2_s']], w[SK.ix['ala3_s']] = 1 - a_, a_ * (1 - b_), a_ * b_
        L_.append((sull_ala(s, .15 + .20 * s) / k_ + V(.0215 - .0125 * s - .0007 * i, 0, 0), V(-.10 - .16 * s, .30 - .42 * s, -1.), V(0, 1, 0), .070 + .030 * np.sin(np.pi * (s - .1) / 1.1), .0125, w))
    penne_vere(R, L_, k_)
    if ST > 1: moneta(R, H(0, -.0195, ZB(.0800)), V(.35, .10, 1.), .0185 * TE, 'cosa')
    if ST == 3: collana(R, cam)
    return R
def moneta(R, c, n, r, osso, tin='#aeb7c4'):
    """Moneta d'argento col buco quadrato."""
    n = unita(np.array(n, float)); u = unita(np.cross(V(0, 1, 0), n)); v = np.cross(n, u); m = 16 if osso == 'cosa' else 12; a = np.arange(m) * 2 * np.pi / m; ce = lambda q, h: c + n * h * k_ + (np.outer(np.cos(a), u) + np.outer(np.sin(a), v)) * np.reshape(q, (-1, 1)) * k_; qu = .30 * r / np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a))); s = .0017
    P, F = anelli([ce(qu, -s * .6), ce(np.full(m, r * .80), -s * .6), ce(np.full(m, r * .86), -s), ce(np.full(m, r), -s), ce(np.full(m, r), s), ce(np.full(m, r * .86), s), ce(np.full(m, r * .80), s * .6), ce(qu, s * .6)], False); F = np.vstack([F, [(7 * m + i, 7 * m + (i + 1) % m, (i + 1) % m) for i in range(m)], [(7 * m + i, (i + 1) % m, i) for i in range(m)]]); R.append((P, F, osso, 6, tinta(tin), False))
def collana(R, cam):
    """Filo d'argento al collo con il bottino: due monetine, un anello, una goccia di vetro azzurro."""
    ax = unita(V(0, .80, .60)); c = K(0, .212, .050); u = V(1, 0, 0); v = np.cross(ax, u); an = np.linspace(0, 2 * np.pi, 21)[:-1]; RR = []
    for h, sp in ((-.0026, .000), (-.0013, .0030), (.0013, .0030), (.0026, .000)):
        r = []
        for x in an: d = u * np.cos(x) + v * np.sin(x); t = np.linspace(.01, .12, 111) * k_; q = c + ax * h * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 100; r.append(q[i] + d * (sp + .002) * k_)
        RR.append(r)
    P, F = anelli(RR, False); w = np.zeros((len(P), len(SK.ossa))); w[:, SK.ix['torace']] = 1; R.append((P, F, w, 6, tinta('#aeb7c4'), False)); g = np.array(RR[1]); av = g[np.argsort(-(g[:, 2] - .4 * g[:, 1]))]; f = av[0] * [0, 1, 1]
    for x, r, che in ((0, .0135, 0), (.021, .0100, 0), (-.021, .0095, 1), (.038, .0060, 2), (-.038, .0085, 0)):
        i = np.argmin(np.abs(g[:, 0] - x * k_) - g[:, 2]); b = g[i]; n = unita(V(x * 14, .25, 1.)); q = b + V(0, -r * 1.05, .003) * k_
        if che == 0: moneta(R, q + n * .002 * k_, n, r, 'torace')
        elif che == 1: a = np.linspace(0, 2 * np.pi, 11); P, F = tubo([q + (V(1, 0, 0) * np.cos(z) + V(0, 1, 0) * np.sin(z)) * r * k_ for z in a], .0020 * k_, 5); R.append((P, F, 'torace', 6, tinta('#b8923c'), False))
        else: P, F = sfera(q, V(r, r * 1.3, r) * k_, 7, 5); R.append((P, F, 'torace', 13, tinta('#7fd0ff'), False))
def bb(w, *a): return sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))
def bianco(p, n, w):
    """Ventre e fianchi bianchi, dal petto alle cosce: il confine è netto, a punte di piuma."""
    x, y, z = np.abs(p[:, 0]) / k_, p[:, 1] / k_, p[:, 2] / k_; o = .005 * np.sin(z * 210) + .008 * (RUM2.nuvole(p * 55 / k_, 2) - .5); return gradino(.170, .160, y + o + .10 * np.maximum(z - .02, 0)) * gradino(.092, .078, z + o * 1.5) * gradino(-.078, -.062, z + o) * (1 - np.clip(bb(w, 'stinco', 'piede', 'testa', 'coda1'), 0, 1)) * gradino(.080, .100, y)
def irida(a, b=0.):
    """Riflesso delle penne scure: blu, poi verde, poi viola, secondo dove cade la luce."""
    a = a % 1.; return mescola(mescola(np.tile(BLU, (len(a), 1)), VERDE, gradino(.30, .50, a) * gradino(.80, .62, a)), VIOLA, gradino(.74, .92, a) + gradino(.12, .0, a))
def verso(p, n, w): te = np.clip(bb(w, 'testa', 'mascella'), 0, 1)[:, None]; za = np.clip(bb(w, 'stinco', 'piede'), 0, 1)[:, None]; return (-ASB * (1 - te) + unita(p - H(0, -.004, .085)) * te) * (1 - za) + V(0, -1, .0) * za
def trama_corpo(p, w):
    te = np.clip(bb(w, 'testa'), 0, 1); s = (p @ ASB) / k_; g = np.arctan2(p[:, 0], (p[:, 1] - .150 * k_) * .9 + .0) ; return penne(g * np.where(te > .5, .040, .066), s, np.where(te > .5, .0100, .0190), np.where(te > .5, .0095, .0175))
def trama_ala(p):
    """Copritrici corte davanti, poi le secondarie, poi le lunghe remiganti. l: lungo l'ala; ritorna anche la fascia."""
    d = p - SP; a = unita(UL - SP); l = d @ a / np.linalg.norm(UL - SP); c = (d - np.outer(d @ a, a)) @ V(0, -1, 0) / k_; lun = l > .42; o, al, x, z = penne(np.where(lun, c * 1.0, c) + .5 + .10 * l * lun, .5 - l * .20, np.where(lun, .0105, .0170), np.where(lun, .070, .0190), .10); return o, al, x, z, l, c, lun
def colora(p, n, w, tp, ex, A, ao):
    N1, N2 = RUM.nuvole(p * 16 / k_, 3) - .5, RUM2.nuvole(p * 60 / k_, 2) - .5; q = h_(p); te = np.clip(bb(w, 'testa', 'mascella', 'palpebra'), 0, 1); o, al, x, z = trama_corpo(p, w); ne = np.tile(NERO, (len(p), 1)); ne = mescola(ne, irida(.18 + .5 * N1 + .25 * z), (.16 + .30 * gradino(.3, .8, al) * gradino(.75, .2, np.abs(x))) * gradino(-.3, .6, n[:, 1] + .4)); ne = mescola(ne, OMBRA * .55, gradino(.10, .03, np.abs(x)) * .25 * o * (1 - te)); ne = mescola(ne, NERO * .45, (1 - o) * .8 * (1 - .75 * te))
    bi = mescola(np.tile(BIANCO, (len(p), 1)), OMBRA, np.clip((1 - o) * .30 + .10 * N1 + .12 * gradino(-.2, -.9, n[:, 1]), 0, .5)); f = bianco(p, n, w); col = mescola(ne, bi, f); ruv = mescola(np.full((len(p), 1), .62), np.array([.80]), f)[:, 0]
    if ST == 1: gi = gradino(.55, .75, RUM.nuvole(p * 40 / k_ + 3, 3)) * (1 - te) * (1 - f) * .22; col = mescola(col, OMBRA * .8, gi)      # piumino grigio che resta ai fianchi
    za = np.clip(bb(w, 'stinco', 'piede'), 0, 1) * gradino(.100, .090, p[:, 1] / k_); col = mescola(col, tinta('#1c1d22') * (.8 + .6 * gradino(.2, .8, np.sin(p[:, 1] / k_ * 900) * .5 + .5))[:, None], za); vo_ = np.linalg.norm(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC, axis=1) / RO; dr = vicino_rima(p, OC, RO, SG, TG); col = mescola(col, OMBRA * .42, te * gradino(1.55, 1.10, vo_) * .55 * (tp == 0)); col = mescola(col, NERO * .3, te * gradino(.15, .05, dr) * (vo_ < 1.4) * .9)
    k = tp == 11; ale = np.zeros(len(p))
    if k.any():                                                                        # ala: spalla bianca, copritrici nere, remiganti blu e verdi
        oo, a2, xx, zz, l, c, lun = trama_ala(p[k]); cc = mescola(np.tile(NERO, (k.sum(), 1)), irida(.10 + .42 * l + .22 * zz + .10 * xx), np.where(lun, .72, .34) * gradino(1., .3, np.abs(xx)) + .10); cc = mescola(cc, NERO * .4, (1 - oo) * .7)
        s_ = gradino(.006, .002, c - .004 + .22 * l) * gradino(.47, .455, l - .10 * np.abs(xx) ** 2 * .3) * gradino(.03, .045, l); cb = mescola(np.tile(BIANCO, (k.sum(), 1)), OMBRA, np.clip((1 - oo) * .30, 0, .5)); col[k] = mescola(cc, cb, s_); ruv[k] = np.where(s_ > .5, .80, .66)      # più lucide di così, le penne scure rispecchiano terra e cielo a quadretti
    k = tp == 18
    if k.any():                                                                        # remiganti: blu lucido le corte, verdi le lunghe con la finestra bianca dentro la barba; orlo scuro, stelo leggibile
        s, xx, i = nella_penna(p[k], ex[k]); cc = mescola(np.tile(NERO, (k.sum(), 1)), irida(.16 + .26 * i + .22 * s), .80 * gradino(1.05, .35, np.abs(xx - .15))); fb = gradino(.45, .60, i) * gradino(.08, .20, xx) * gradino(.20, .34, s) * gradino(.84, .74, s) * gradino(.96, .86, xx); cc = mescola(cc, BIANCO * .92, fb); cc = cc * (.86 + .22 * (.5 + .5 * np.sin(s * 130 + 14 * np.abs(xx))))[:, None]; cc = mescola(cc, OMBRA * .7, gradino(.12, .05, np.abs(xx)) * .55); cc = mescola(cc, NERO * .4, gradino(.88, 1., np.abs(xx)) * .8); col[k] = cc; ruv[k] = np.where(fb > .5, .80, .64)
    k = tp == 14; lu = np.zeros(len(p))
    if k.any():                                                                        # timoniere: rachide, barbe, riflesso che corre dal blu al verde al viola, orlo d'argento da adulta
        i, L = ex[k][:, 0], ex[k][:, 1]; ce = ex[k][:, 3:6]; s = np.clip((-.100 * k_ - p[k][:, 2]) / (LUCODA * k_), 0, 1.05); xm = (.0035 + .0038 * i * 6 + .040 * i * 6 * s * LUCODA) * k_; xx = (np.abs(p[k][:, 0]) - xm) / (.0175 * k_); ba = .5 + .5 * np.sin((s * LUCODA * 1400 + np.abs(xx) * 5)); cc = mescola(np.tile(NERO, (k.sum(), 1)), irida(.12 + .62 * s + .10 * i * 6 * .3 + .06 * N1[k]), .78 * gradino(1.1, .5, np.abs(xx))); cc = cc * (.80 + .30 * ba)[:, None]; cc = mescola(cc, NERO * .5, gradino(.90, 1.05, s * 1. / np.maximum(L / (LUCODA * k_), .1)) * .5); cc = mescola(cc, ARGENTO * .55, gradino(.10, .04, np.abs(xx)) * .5); col[k] = cc; ruv[k] = .62
        if ST == 3: e = gradino(.80, .95, np.abs(xx)) * gradino(.35, .6, s); col[k] = mescola(cc, ARGENTO, e * .8)
    col = np.where((tp == 14)[:, None], col, col * (.80 + .36 * A[:, None])) * (1 + .10 * N2[:, None]); met = 0 * ruv; quanto = np.where((tp == 11), .10, np.where(f > .5, .9, .40)) * (1 - .9 * za) * (tp != 14); k = (tp >= 3) & (tp != 11) & (tp < 13); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; quanto[(tp > 0) & (tp != 11) & (tp != 2)] = 0
    k = tp == 6; lum = col[k].mean(1, keepdims=True); lum = lum.mean() + (lum - lum.mean()) * .35 if k.any() else lum; ar_ = (ex[k][:, 2] > ex[k][:, 0])[:, None]; col[k] = np.where(ar_, lum * V(1.24, 1.25, 1.26) + .05, col[k]); met[k] = .22; ruv[k] = .34;      # argento quasi opaco: del tutto metallo rifletteva il cielo e sembrava vetro
    k = tp == 13; col[k] = ex[k][:, :3]; met[k] = .5; ruv[k] = .15; k = tp == 1
    if k.any(): col[k] = occhio_vero(p[k], OC, SG, tinta('#4a3018'), tinta('#140c08'), .52, .14); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .05, 1), met, quanto
def rilievo(p, n, w, tp, ex):
    o, al, x, z = trama_corpo(p, w); r = (tp == 0) * (1 - .65 * np.clip(bb(w, 'testa'), 0, 1)) * (o * .0008 + .0003 * gradino(.12, 0, np.abs(x))) * k_ * (1 - np.clip(bb(w, 'stinco', 'piede'), 0, 1)); k = tp == 11
    if k.any(): oo, a2, xx, zz, *_ = trama_ala(p[k]); r[k] = (oo * .0017 + .0005 * gradino(.12, 0, np.abs(xx))) * k_
    return r
PELO = (560. / k_, .018 * k_, .0006 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b in ('testa', 'mascella', 'palpebra'): return 10
    if b in ('piede', 'stinco') and c[1] < .085 * k_: return 20 + (c[0] > .036 * k_)
    return 0 if n[1] > -.25 else 1
TRIANGOLI = 980; LENTI = [(H(0, .0, .02), 1.8, .075 * k_ * TE)]; SIGMA = {x: v * k_ for x, v in {'': .018, 'testa': .018, 'mascella': .004, 'piede': .005, 'stinco': .008, 'coscia': .014, 'coda1': .014, 'torace': .026, 'bacino': .026, 'corpo': .03}.items()}
def chiome(cam, P, T, W, livello):
    """Piume che si staccano dalla sagoma: gola, petto, calzoni, groppa; più le penne lunghe che escono dall'ala."""
    gr = (1., 1.45, 2.2)[livello]; R = []; sc = lambda c: (lambda a, k: np.tile(c[k], (len(a), 1)) ** 2.2 * (.85 + .4 * RUM.nuvole(a * 60 / k_, 2))[:, None])
    def metti(dove, quanti, verso_, lungo, largo, col=None, sch=.28, curva=.05, morb=.85, seme=3, aff=.45, caos=.10):
        m = quanti[livello]
        if not m: return
        p, n, w = semina(cam, P, T, W, lambda a, b: dove(a, b) * (np.linalg.norm((np.abs(a) * V(1, 0, 0) + a * V(0, 1, 1) - SP * .4 - GO * .6) / k_ * [.6, 1, .55], axis=1) > .034), quanti[0], seme); p, n, w = p[:m], n[:m], w[:m]
        if not len(p): return
        f = bianco(p, n, w)[:, None]; base = (NERO * 1.15 + BLU * .13 + .02) * (1 - f) + (BIANCO * .92) * f; R.append(punte(p, n, w, verso_(p, n), lungo * k_, largo * k_ * gr, (lambda a, k: np.clip(base * (.85, 1., 1.06)[k], 0, 1) ** 2.2) if col is None else sc(col), sch, curva, morb, seme + 1, aff, caos))
    y, z = (lambda a: a[:, 1] / k_), (lambda a: a[:, 2] / k_)
    metti(lambda a, b: gradino(.055, .070, z(a)) * gradino(.185, .200, y(a)) * gradino(.250, .235, y(a)) * (h_(a)[:, 2] < .03), (18, 9, 4), lambda p, n: V(0, -.90, -.10) + n * .22, .019, .0105, None, seme=5, curva=.16)      # barba sotto la gola
    metti(lambda a, b: gradino(.110, .120, y(a)) * gradino(.170, .160, y(a)) * gradino(-.02, .02, z(a)), (26, 12, 4), lambda p, n: V(0, -.62, -.80) + n * .13, .021 + .007 * (ST == 1), .0125, None, seme=8, curva=.12)
    metti(lambda a, b: gradino(.125, .112, y(a)) * gradino(.088, .096, y(a)) * (np.abs(a[:, 0]) > .012 * k_), (18, 8, 3), lambda p, n: V(.02, -1., -.05) + n * .10, .016, .0100, None, seme=12, curva=.12)
    metti(lambda a, b: gradino(-.050, -.070, z(a)) * gradino(-.125, -.112, z(a)), (20, 9, 3), lambda p, n: V(0, -.16, -1.) + n * .14, .028, .0125, None, seme=15)
    metti(lambda a, b: gradino(.250, .275, y(a)) * (h_(a)[:, 2] < .005) + gradino(.2, .23, y(a)) * (z(a) < .045), (14, 6, 0), lambda p, n: V(0, -.35, -1.) + n * .16, .016, .0095, None, seme=18)
    return somma(R)
def _euler(m): return np.array([np.arcsin(np.clip(-m[1, 2], -1, 1)), np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])
def _ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def _rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def ali(P, a, b=0., rit=None):
    """a: quanto è aperta (da lungo il fianco a stesa di lato, con il dorso in su); b: su e giù; rit: la punta che arriva in ritardo."""
    r = b if rit is None else rit; e = _euler(_rz(b) @ _ry(-1.38 * a) @ _rz(1.42 * a)); P.r('ala1', *e).r('ala2', .30 * r * a, -.10 * a, 0).r('ala3', .42 * r * a, -.12 * a, 0).c('ala1', 1, 1 + .80 * a, 1 + .62 * a)
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=.118 * k_, passo=(.120 * k_, .46), corsa=(1.2 * k_, .5), ali=ali)
def mosse(D, sk, car):
    """Le mosse da uccello del gufo, con il suo carattere: scatti di testa, coda che batte, passo spavaldo, e la moneta mostrata a tutti."""
    gu.mosse(D, sk, car); S, ar, TA, sin, cos, onda, batte = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda, moti.batte; HH = car['h']
    def coda(P, su, lato=0.): P.r('coda1', su, lato).r('coda2', su * .5, lato * .8)
    def respiro(P, t): a = sin(TA * t); P.c('torace', 1 + .014 * a, 1 + .016 * a, 1 + .008 * a)
    def scatti(x, posti):                                                              # la testa di un corvo non gira: scatta e si ferma
        g = np.zeros(3); [g.__iadd__(np.array(v) * (S(a, a + .022, x) - S(b, b + .022, x))) for a, b, v in posti]; return g
    def zampe(P, x, giu=.5): P.libere |= {'ps', 'pd'}; P.r('coscia', x).r('stinco', -.35 * x).r('piede', giu)
    def fermo(P, x, s): g = scatti(x, ((.06, .22, (0, .75, .18)), (.22, .34, (.10, .35, -.42)), (.46, .60, (.05, -.80, -.12)), (.60, .74, (-.12, -.40, .45)), (.84, .92, (.42, .10, 0)))); P.r('testa', *g); P.occhi(batte(s, .24, 1.0, 1.95, 2.75)); respiro(P, 3 * x); b = ar(x, .34, .36, .37, .41) + .8 * ar(x, .42, .44, .45, .49) + ar(x, .76, .78, .79, .83); coda(P, .30 * b - .02 * sin(TA * x), .05 * sin(TA * 2 * x)); P.r('corpo', -.05 * b + .03 * sin(TA * x), g[1] * .06, 0); ali(P, .05 * ar(x, .74, .77, .79, .84)); P.r('cosa', .10 * onda(x, 6) * ar(x, .06, .08, .2, .3))
    D['fermo'] = (3.6, 1, fermo)
    def fermo2(P, x, s):                                                               # si pavoneggia: tira su il petto, mostra la moneta a destra e a sinistra, gira su se stessa di un saltello e batte la coda
        a = ar(x, .05, .13, .84, .95); g = scatti(x, ((.14, .27, (-.30, .85, .15)), (.27, .40, (-.30, -.85, -.15)), (.40, .47, (-.45, 0, 0)))); b = ar(x, .48, .53, .54, .59) + ar(x, .60, .65, .66, .71); P.r('testa', *g).r('corpo', -.20 * a + .22 * b, .5 * (S(.48, .58, x) - S(.60, .70, x)), 0).t('corpo', 0, HH * (.03 * a + .30 * b), 0); [P.piede(z, 0, HH * .30 * b, .5 * b) for z in ('ps', 'pd')]; ali(P, .30 * b, .25 * onda(x, 12) * b); coda(P, .55 * ar(x, .74, .76, .77, .80) + .55 * ar(x, .81, .83, .84, .87) + .35 * b - .1 * a); P.occhi(batte(s, .4, 1.5, 2.9)); P.r('mascella', .22 * abs(onda(x, 9)) * ar(x, .72, .75, .86, .9) * (ST == 1)); P.r('cosa', .35 * onda(x, 7) * ar(x, .14, .18, .42, .55)); P.c('torace', 1 + .05 * a, 1 + .02 * a, 1 + .05 * a); respiro(P, x * 3)
    D['fermo2'] = (3.6, 0, fermo2)
    def cammina(P, x, s): moti.passo(P, x, .58, car['passo'][0] * .58, HH * .34, dict(ps=0, pd=.5)); P.t('corpo', .06 * HH * sin(TA * x + .6), .05 * HH * cos(2 * TA * x + .5), 0).r('corpo', -.05, .07 * sin(TA * x), .09 * sin(TA * x + .6)); f = S(.0, .18, (2 * x) % 1) - (2 * x) % 1; P.t('testa', 0, .004 * k_, .020 * k_ * f * 1.4).r('testa', .10 * f, -.05 * sin(TA * x), -.08 * sin(TA * x + .6)); coda(P, .10 + .05 * sin(2 * TA * x), .12 * sin(TA * x)); P.r('cosa', .12 * sin(2 * TA * x)); P.occhi(0)
    D['cammina'] = (car['passo'][1], 1, cammina)
    def vola(P, x, s): c = cos(TA * 2 * x); ali(P, 1., .62 * sin(TA * 2 * x), .62 * sin(TA * 2 * x - .9)); P.t('corpo', .010 * k_ * sin(TA * x), (.34 - .026 * c) * k_, 0).r('corpo', .30, 0, .05 * sin(TA * x)).r('testa', -.22, 0, -.05 * sin(TA * x)); zampe(P, 1.25); coda(P, -.16 + .07 * c, .05 * sin(TA * x)); P.r('cosa', .12 * c)
    D['vola'] = (.66, 1, vola)
    def dorme(P, x, s): a = sin(TA * x); P.t('corpo', 0, -.62 * HH + .012 * HH * a, 0).r('corpo', -.06).c('torace', 1.08 + .02 * a, 1.02 + .03 * a, 1.03).c('bacino', 1.05, 1, 1.05); P.r('testa', .20 + .02 * a, 2.35, .30).t('testa', .010 * k_, -.006 * k_, -.010 * k_); P.occhi(1.); coda(P, .26, 0)      # il becco sotto le penne della schiena
    D['dorme'] = (4.0, 1, dorme)
    def attacca(P, x, s):                                                              # picchiata: salta, chiude le ali e becca due volte
        c, al = ar(x, 0, .10, .12, .20), ar(x, .14, .32, .46, .82); av = ar(x, .14, .44, .56, .90); b = ar(x, .38, .43, .44, .50) + ar(x, .52, .57, .58, .66); a = ar(x, .12, .20, .36, .44) + ar(x, .62, .70, .78, .92); P.avanza = av * HH * 4.4; P.t('corpo', 0, HH * (-.18 * c + 1.0 * al - .45 * b), 0).r('corpo', .10 * c - .35 * ar(x, .14, .22, .26, .36) + .62 * ar(x, .34, .42, .60, .72)); ali(P, a, .8 * cos(TA * 4. * x) * a); P.r('testa', -.35 * al + .85 * b).t('testa', 0, 0, .012 * k_ * b).r('mascella', .5 * ar(x, .32, .37, .39, .43) + .5 * ar(x, .48, .51, .53, .57)); coda(P, .4 * c - .5 * ar(x, .3, .4, .6, .7)); l = ar(x, .16, .26, .60, .82); P.c('cosa', 1 - .97 * ar(x, .10, .16, .80, .90))
        if l > .02: P.libere |= {'ps', 'pd'}; P.r('coscia', .7 * l).r('piede', .4 * l)
    D['attacca'] = (.95, 0, attacca)
    for n in ('mangia', 'raccoglie'): d, c, f = D[n]; D[n] = (d, c, (lambda f, n: lambda P, x, s: (f(P, x, s), P.c('cosa', .03 if n == 'mangia' else max(.03, S(.30, .34, x)))))(f, n))      # la moneta sparisce mentre mangia e torna quando raccoglie
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.72, .42, .86), (0, .165, -.04)), ((1.15, .30, -.06), (0, .16, -.06)), ((0, .30, 1.10), (0, .17, 0)), ((-.75, .60, -.90), (0, .16, -.06)), ((.42, .34, .46), (0, .235, .05)), ((.1, 1.2, .3), (0, .16, -.06)))]
if __name__ == '__main__': crea(M, 'gazza')
