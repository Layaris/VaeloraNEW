"""Lucertola di Brace: una salamandra vera, muso largo, zampe divaricate, pelle nera di basalto a squame con la brace che si vede nelle crepe. Dalla schiena le cresce una cresta di fiamma: tre lingue da piccola, una fila intera da grande, e la punta della coda che arde."""
from famiglio import *
import famiglio as fa
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.70, .86, 1.)[ST - 1]; TE = (1.64, 1.33, 1.13)[ST - 1]; CL = (.80, .90, 1.)[ST - 1]; LZ = (.78, .90, 1.)[ST - 1]; MU = (.66, .85, 1.)[ST - 1]; PA = (1.24, 1.10, 1.)[ST - 1]; FI = (.55, .80, 1.)[ST - 1]; fa.tinta = tinta
K = lambda x, y, z: V(x, y, z * LZ) * k_; K0 = lambda x, y, z: V(x, y, z) * k_; ZM = lambda z: np.where(z > .012, .012 + (z - .012) * MU, z)      # i piccoli: testa grande, muso e corpo corti, zampe tozze
TC = V(0, (.098, .095, .092)[ST - 1], (.126, .130, .132)[ST - 1])
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
def h_(p): return (p / k_ - TC) / TE
RO, SG = (.0112, .0106, .0102)[ST - 1] * k_ * TE ** .5, unita(V(.80, .22, .56)); OC = H(.0275, .0125, .0140)
CO = [K(0, .058, -.104), K(0, .046, -.104 - .062 * CL), K(0, .034, -.104 - .122 * CL), K(0, .027, -.104 - .178 * CL)]; CF = K(0, .024, -.104 - .232 * CL)
NERO, BRUNO, CALDO, VENTRE, BRACE, FUOCO, ORO = map(tinta, ('#1d1816', '#3b2a24', '#6b3a24', '#96684a', '#ff5a14', '#ff8a22', '#ffd77a'))
def volume():
    F = Forma(); t = TE; u = lambda o, c, r, k=.02, op=1: F.uovo(o, c, V(*r) * k_, k * k_, op); f = lambda o, a, b, ra, rb, k=.02: F.fuso(o, a, b, tuple(np.broadcast_to(ra, 2) * k_), tuple(np.broadcast_to(rb, 2) * k_), k * k_)
    u('bacino', K(0, .062, -.066), (.036, .030, .050), .03); u('corpo', K(0, .061, -.010), (.043 * PA ** .5, .033 * PA ** .5, .060 * LZ), .03); u('torace', K(0, .066, .046), (.040, .034, .046), .03); f('collo', K(0, .070, .076), H(0, -.004, -.018), (.032, .029), (.030 * t, .023 * t), .024)
    u('testa', H(0, 0, 0), (.0370 * t, .0245 * t, .0390 * t), .016); f('muso', H(0, -.0040, .016), H(0, -.0085, ZM(.0440)), (.0310 * t, .0180 * t), (.0205 * t, .0118 * t), .012); u('mascella', H(0, -.0180, .0170), (.0270 * t, .0070 * t, .0330 * t * MU ** .6), .007)
    u('testa', H(.0245, .0132, .0120), (.0130 * t, .0108 * t, .0165 * t), .008); u('testa', H(.0265, -.0065, -.0110), (.0145 * t, .0130 * t, .0170 * t), .012); u('collo', H(0, -.0200, -.0150), (.0230 * t, .0110 * t, .0200 * t), .012)      # orbite sporgenti, guance, gola
    for o1, o2, o3, a, b, c, r in (('braccio_s', 'avambraccio_s', 'mano_s', K(.028, .066, .054), K(.063, .053, .034), K(.069, .018, .070), .0185 * PA), ('coscia_s', 'stinco_s', 'piede_s', K(.026, .062, -.068), K(.065, .054, -.040), K(.070, .018, -.072), .0215 * PA)):
        f(o1, a, b, r, r * .78, .018); f(o2, b, c, r * .72, r * .56, .012); z = c[2] / k_ + .006; u(o3, K0(c[0] / k_ + .001, .0095, z), (.0145 * PA, .0085, .0145 * PA), .008)
        for i, an in enumerate((-.75, -.18, .40, 1.05)): d = V(np.sin(an), 0, np.cos(an)); q = K0(c[0] / k_ + .001, .0068, z); f(o3, q + d * .006 * k_, q + d * (.0265 - .003 * abs(i - 1.5)) * k_, .0052 * PA, .0044 * PA, .004); u(o3, q + d * (.0265 - .003 * abs(i - 1.5)) * k_, (.0056, .0046, .0056), .003)
    q = CO + [CF]; r = np.array((.0250, .0190, .0130, .0082, .0034)) * (1.06, 1.03, 1.)[ST - 1]
    for i in range(4): f(f'coda{i + 1}', q[i], q[i + 1], (r[i] * .92, r[i]), (r[i + 1] * .92, r[i + 1]), .020)
    return F
TG = dict(su=(.74, .66, .60)[ST - 1], giu=(.70, .64, .58)[ST - 1], incl=.03, largo=1.40); FORMA = volume(); OC = posa_occhio(FORMA, OC, SG, RO, k_, .70)
def volume(): return FORMA
G = [('corpo', None, K(0, .062, -.010)), ('bacino', 'corpo', K(0, .062, -.046)), ('torace', 'corpo', K(0, .064, .022)), ('collo', 'torace', K(0, .070, .080)), ('testa', 'collo', H(0, -.002, -.020)), ('muso', 'testa', H(0, -.004, .016)), ('mascella', 'testa', H(0, -.012, -.010)), ('lingua', 'mascella', H(0, -.0130, .010)), ('palpebra_s', 'testa', OC),
     ('braccio_s', 'torace', K(.028, .066, .054)), ('avambraccio_s', 'braccio_s', K(.063, .053, .034)), ('mano_s', 'avambraccio_s', K(.069, .018, .070)), ('coscia_s', 'bacino', K(.026, .062, -.068)), ('stinco_s', 'coscia_s', K(.065, .054, -.040)), ('piede_s', 'stinco_s', K(.070, .018, -.072)),
     ('coda1', 'bacino', CO[0]), ('coda2', 'coda1', CO[1]), ('coda3', 'coda2', CO[2]), ('coda4', 'coda3', CO[3]), ('fiamma1', 'torace', K(0, .092, .040)), ('fiamma2', 'bacino', K(0, .088, -.060)), ('fiamma3', 'coda4', CF), ('fiamma4', 'testa', H(0, .022, -.016))]
SK = Ossa(G); p_ = .0029 * k_; ASSI = (asse([(0, .108 * k_, p_)]), asse([(-.006, (TC[1] + .040 * TE) * k_, p_)]), asse([(CF[2] - .014 * k_, (TC[2] + .066 * TE) * k_, p_)]))
def lingua_fuoco(R, base, alta, larga, osso, piega_=.35, n=5, seme=0, giro=0.):
    """Una lingua di fiamma: foglio in piedi, pieno alla base e a punta storta in cima, piegato all'indietro."""
    g = np.random.default_rng(seme); s = g.uniform(-1, 1) * .10; av = V(np.sin(giro), 0, np.cos(giro)); l = V(np.cos(giro), 0, -np.sin(giro)); G_ = []
    for t in np.linspace(0, 1, n): lar = larga * (np.sin(np.pi * min(1., .30 + .72 * t)) ** .9 if t < 1 else .02) ; c = base + (V(0, alta * t, 0) - av * alta * (piega_ * t ** 1.6 + .10 * np.sin(5 * t)) + l * alta * s * np.sin(3 * t)) * k_; G_.append([c + av * z * lar * k_ + l * (1 - abs(z)) * .0022 * k_ * (1 - t) for z in (1, 0, -1)])
    P, F = lamina(G_); R.append((P, F, osso, 15, V(base[1] / k_, alta, 0), False))
def dorso(z, x=0.):
    w = np.linspace(.13, .02, 221) * k_; pp = np.stack([0 * w + x, w, 0 * w + z * k_], 1); return pp[np.where(FORMA_C(pp) < 0)[0][0]] if (FORMA_C(pp) < 0).any() else K0(x, .06, z)
def pezzi(cam):
    global FORMA_C
    FORMA_C = cam; R = occhi(OC, RO, SG, 'testa', .49) + palpebre(OC, RO, SG, TG, BRUNO)
    P, F = lamina([[H(0, -.0125, .012) + (V(x * .0055 * (1 - .4 * t), .0008 * (1 - x * x), .026 * t)) * TE * k_ for x in (-1, 0, 1)] for t in (0, .5, 1)]); R.append((P, F, 'lingua', 3, tinta('#a8483c'), False))
    for i, (z, h, l) in enumerate({1: ((.052, .026, .0105), (.018, .032, .0125), (-.018, .024, .0105)), 2: ((.070, .026, .0105), (.040, .038, .0130), (.008, .044, .0140), (-.026, .038, .0130), (-.060, .028, .0110)), 3: ((.078, .028, .0105), (.054, .042, .0130), (.026, .054, .0150), (-.004, .058, .0155), (-.034, .050, .0145), (-.062, .040, .0130), (-.090, .029, .0110))}[ST]): lingua_fuoco(R, dorso(z) - V(0, .004, 0) * k_, h, l, 'fiamma1' if z > -.01 else 'fiamma2', .45, 5, i)
    if ST > 1: [lingua_fuoco(R, dorso(TC[2] + z * TE) - V(0, .003, 0) * k_, h * FI, .0085, 'fiamma4', .75, 4, 20 + i) for i, (z, h) in enumerate(((-.004, .026), (-.024, .034)))]
    for i, (dz, h) in enumerate(((.0, .040), (-.010, .052), (-.022, .036)) if ST > 1 else ((-.004, .026),)): lingua_fuoco(R, CF + V(0, .002 - .002 * i, dz + .012) * k_, h * FI, .0110 * FI ** .5, 'fiamma3', .55, 5, 40 + i, .5 * (i - 1))
    return R
def bb(w, *a): return sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))
TESTA = ('testa', 'muso', 'mascella', 'palpebra')
def squame(p, w): te = np.clip(bb(w, *TESTA), 0, 1); za = np.clip(bb(w, 'braccio', 'avambraccio', 'mano', 'coscia', 'stinco', 'piede'), 0, 1); return celle(p * [1, 1, .82], (np.where(te > .5, .0072, np.where(za > .5, .0068, .0088)) * k_)[:, None])
def verso(p, n, w): return np.tile(V(0, -.2, -1.), (len(p), 1))
def crepe(p, w, n):
    """Dove la brace si vede: nei solchi più larghi, sul dorso e sui fianchi, a chiazze. Più è grande, più arde."""
    c = celle(p * [1, 1, .8] + .003 * k_ * (RUM.nuvole(p * 90 / k_, 2) - .5)[:, None], .0230 * k_, 5); g = np.clip(1 - bb(w, 'mano', 'piede', 'palpebra') - .6 * bb(w, *TESTA), 0, 1); m = RUM.nuvole(p * 11 / k_ + 4, 2); return gradino(.085, .025, c[1] - c[0]) * gradino(-.45, .05, n[:, 1]) * g * gradino((.54, .47, .41)[ST - 1], (.62, .55, .50)[ST - 1], m), c
def colora(p, n, w, tp, ex, A, ao):
    N1, N2 = RUM.nuvole(p * 18 / k_, 3) - .5, RUM2.nuvole(p * 70 / k_, 2) - .5; q = h_(p); x = np.abs(q[:, 0]); te = np.clip(bb(w, *TESTA), 0, 1); c1, c2, z = squame(p, w); cr, _ = crepe(p, w, n)
    col = mescola(np.tile(BRUNO, (len(p), 1)), NERO, np.clip(.35 + .9 * gradino(-.1, .7, n[:, 1] + .5 * N1) * .7 + .5 * (z - .5), 0, .9)); col = mescola(col, CALDO, np.clip(gradino(.25, -.35, n[:, 1] + .5 * N1) * .75 + .25 * (z > .86), 0, .8)); ma = gradino(.60, .66, RUM2.nuvole(p * 19 / k_ + 9, 2)) * gradino(-.5, .1, n[:, 1]); col = mescola(col, tinta('#b4521c'), ma * (.55 + .3 * (z - .5)) * (1 - .4 * te))      # macchie aranciate da salamandra
    ve = gradino(-.35, -.75, n[:, 1] + .2 * N2); col = mescola(col, VENTRE, ve * .85); col = mescola(col, VENTRE * .9, te * gradino(-.012, -.018, q[:, 1]) * .8); col = mescola(col, col * 1.55 + .02, gradino(.26, .05, c1) * .35); col = mescola(col, NERO * .55, gradino(.16, .03, c2 - c1) * .85)
    ym = -.0128 - .05 * np.maximum(q[:, 2] - .030, 0) - .06 * np.maximum(.012 - q[:, 2], 0); bo = te * gradino(.0012, .0005, np.abs(q[:, 1] - ym)) * gradino(-.016, -.008, q[:, 2]); col = mescola(col, NERO * .3, bo * .95); na = te * gradino(.0017, .0009, np.hypot(x - .0085, (q[:, 1] + .0010))) * (q[:, 2] > ZM(.044)); col = mescola(col, NERO * .2, na); vo_ = np.linalg.norm(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC, axis=1) / RO; dr = vicino_rima(p, OC, RO, SG, TG); col = mescola(col, NERO * .35, te * gradino(.17, .05, dr) * (vo_ < 1.4) * 0.9)
    ruv = .56 + .12 * gradino(.16, .03, c2 - c1) - .16 * gradino(.25, .05, c1); met = 0 * ruv; quanto = 0 * ruv; un = 0 * ruv
    al = gradino(.05, .025, np.linalg.norm(p - (CF + V(0, 0, .010) * k_), axis=1) / k_) * .8; cr = np.maximum(cr, al * gradino(.30, .06, c2 - c1)); col = mescola(col, tinta('#7a1c06'), gradino(.02, .35, cr) * .9); col = mescola(col, mescola(np.tile(BRACE, (len(p), 1)), ORO, gradino(.75, 1., cr) * .75), gradino(.35, .75, cr)); met = np.where(cr > .5, .5, met)
    k = tp == 15
    if k.any(): t = np.clip((p[k][:, 1] / k_ - ex[k][:, 0]) / np.maximum(ex[k][:, 1], .01), 0, 1); r = t + .22 * (RUM2.nuvole(p[k] * V(120, 45, 120) / k_, 2) - .5); c = mescola(np.tile(ORO, (k.sum(), 1)), FUOCO, gradino(.05, .40, r)); c = mescola(c, BRACE, gradino(.40, .75, r)); col[k] = mescola(c, tinta('#c22a08'), gradino(.78, 1.05, r)); met[k] = .5; ruv[k] = .6
    k = (tp >= 3) & (tp < 13); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; k = tp == 1
    if k.any():      # occhio d'ambra con la fessura
        c = occhio_vero(p[k], OC, SG, tinta('#e08a1c'), tinta('#7a2c08'), .10, .13); v = unita(p[k] - OC); l = unita(np.cross(V(0, 1, 0), SG)); s = np.cross(SG, l); ex_, ey_ = v @ l, v @ s; col[k] = mescola(c, V(.012, .008, .006), gradino(.17, .10, np.abs(ex_) + .20 * ey_ ** 2) * gradino(.80, .70, np.abs(ey_)) * (np.linalg.norm(c, axis=1) < 1.2)); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .04, 1), met, quanto
def rilievo(p, n, w, tp, ex): c1, c2, z = squame(p, w); return ((tp == 0) | (tp == 2)) * (.0013 * gradino(.0, .26, c2 - c1) + .0006 * gradino(.35, .0, c1) - .0010 * crepe(p, w, n)[0]) * k_
PELO = (520. / k_, .020 * k_, .0008 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b in TESTA: return 10 if n[1] > -.35 else 11
    if b in ('braccio', 'avambraccio', 'mano'): return 20 + (n[1] < -.15)
    if b in ('coscia', 'stinco', 'piede'): return 22 + (n[1] < -.15)
    if b.startswith('coda') and c[2] < CO[1][2]: return 26 + (n[1] < 0)
    return 0 if n[1] > -.30 else 1
TRIANGOLI = 1700; LENTI = [(H(0, .0, .012), 1.9, .070 * k_ * TE)]; SIGMA = {x: v * k_ for x, v in {'': .018, 'testa': .012, 'collo': .018, 'muso': .008, 'mascella': .0035, 'mano': .005, 'piede': .005, 'avambraccio': .008, 'stinco': .008, 'braccio': .012, 'coscia': .012, 'coda1': .020, 'coda2': .020, 'coda3': .018, 'coda4': .016, 'corpo': .026, 'torace': .026, 'bacino': .026}.items()}
def chiome(cam, P, T, W, livello):
    """Spine corte: due file ai lati della schiena e lungo la coda, qualcuna dietro le guance."""
    gr = (1., 1.4, 2.)[livello]; R = []
    for dove, m, L, l, d, seme in ((lambda a, b: gradino(.0060, .0025, np.abs(np.abs(a[:, 0]) / k_ - .017)) * (b[:, 1] > .4) * (a[:, 2] > -.10 * k_) * (a[:, 2] < .09 * k_), (22, 11, 4), .0095, .0048, V(.25, .55, -.80), 3), (lambda a, b: (a[:, 2] < CO[0][2]) * (b[:, 1] > .75) * 1., (16, 8, 4), .0095, .0046, V(.10, .60, -.80), 4), (lambda a, b: gradino(.016, .008, np.linalg.norm(np.abs(h_(a)) * V(1, 0, 0) + h_(a) * V(0, 1, 1) - V(.036, -.004, -.018), axis=1)), (8, 4, 2), .0130, .0050, V(.75, .10, -.65), 5)):
        p, n, w = semina(cam, P, T, W, dove, m[0], seme); p, n, w = p[:m[livello]], n[:m[livello]], w[:m[livello]]
        if len(p): R.append(punte(p, n, w, d + n * .25, L * k_, l * k_ * gr, lambda a, k: np.tile((NERO, CALDO, tinta('#d8641c'))[k], (len(a), 1)) ** 2.2, .8, .06, .55, seme, .4, .10))
    return somma(R)
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=.062 * k_, coda=1.1, orecchie=0, passo=(.105 * k_ * LZ, .50), corsa=(.62 * k_ * LZ, .30), dondola=.4, schiena=.2, china=.55)
def mosse(D, sk, car):
    """Striscia a onde: il corpo va di qua e di là e la coda lo segue. Da ferma fa le flessioni e gonfia la cresta; per attaccare scatta e morde in una fiammata."""
    S, ar, TA, sin, cos, onda, batte = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda, moti.batte; HH = car['h']
    def fuoco(P, s, alto=1., largo=1.):      # la fiamma non sta mai ferma; giri interi al secondo per chiudere l'anello
        for i, (a, b) in enumerate(((5, 0.), (6, 1.4), (7, 2.3), (6, 3.1))): v = .13 * sin(TA * a * s + b) + .07 * sin(TA * (2 * a + 1) * s + 2 * b); P.c(f'fiamma{i + 1}', largo * (1 + .06 * sin(TA * a * s + b)), alto * (1 + v), largo).r(f'fiamma{i + 1}', .10 * sin(TA * (a - 1) * s + b), 0, .07 * sin(TA * a * s))
    def biscia(P, f, a, v=1.):
        P.r('torace', 0, a * .55 * sin(TA * f), 0).r('bacino', 0, -a * .55 * sin(TA * f), 0).r('collo', 0, -a * .45 * sin(TA * f - .4), 0).r('testa', 0, -a * .35 * sin(TA * f - .2), 0)
        for i in range(1, 5): P.r(f'coda{i}', 0, a * v * .55 * sin(TA * f + 2.5 - i * 1.0), 0)
    def lecca(P, x, *q): a = max(ar(x, t, t + .012, t + .03, t + .05) for t in q); P.t('lingua', 0, -.002 * k_ * a, .026 * TE * k_ * a).r('lingua', .35 * a * sin(x * 260), 0, 0).r('mascella', .10 * a)
    def pose(P, x, s, dur, alto=1., largo=1.): fuoco(P, round(dur * 1.) * x if dur >= 1 else x, alto, largo)
    def fermo(P, x, s): g = .55 * (S(.10, .14, x) - S(.36, .40, x)) - .60 * (S(.52, .56, x) - S(.84, .88, x)); a = sin(TA * 4 * x); P.c('torace', 1 + .016 * a, 1 + .020 * a, 1).c('mascella', 1, 1 + .05 * sin(TA * 8 * x), 1); P.r('collo', -.10 + .03 * a, g * .45).r('testa', -.04, g * .55, .14 * g); P.r('torace', 0, .10 * g); [P.r(f'coda{i}', 0, .16 * sin(TA * x - i * .8) + .08 * sin(TA * 2 * x - i)) for i in range(1, 5)]; P.occhi(batte(s, .5, 2.1, 2.35)); lecca(P, x, .20, .26, .66); pose(P, x, s, 3.6)
    D['fermo'] = (3.6, 1, fermo)
    def fermo2(P, x, s):                                                               # flessioni e cresta che divampa
        a = ar(x, .06, .16, .78, .92); u = (.5 - .5 * cos(TA * 3 * S(.18, .62, x) * 1.0)) * ar(x, .16, .20, .60, .64); P.t('corpo', 0, HH * (.10 * a - .34 * u), 0).r('corpo', -.20 * a + .16 * u); P.r('collo', -.22 * a + .18 * u).r('testa', -.14 * a - .10 * u, .35 * ar(x, .64, .68, .72, .78)); f = ar(x, .62, .68, .74, .88); P.r('mascella', .45 * f); lecca(P, x, .08, .92); fuoco(P, 4 * x, 1 + .20 * a + .75 * f, 1 + .25 * f); [P.r(f'coda{i}', -.12 * a, .32 * sin(TA * 2 * x - i * .8) * a) for i in range(1, 5)]; P.occhi(batte(s, .4, 1.6) + .3 * f); P.piede('as', .06 * HH * a).piede('ad', .06 * HH * a)
    D['fermo2'] = (3.8, 0, fermo2)
    def cammina(P, x, s): moti.passo(P, x, .62, car['passo'][0] * .62, HH * .26, dict(ps=0, pd=.5, **{'as': .48, 'ad': .98})); biscia(P, x + .10, .55); P.t('corpo', .05 * HH * sin(TA * x + .4), .03 * HH * cos(2 * TA * x), 0).r('corpo', 0, .10 * sin(TA * x + .10), .05 * sin(TA * x)); P.occhi(0); fuoco(P, x, .96)
    D['cammina'] = (car['passo'][1], 1, cammina)
    def corre(P, x, s): moti.passo(P, x, .42, car['corsa'][0] * .42, HH * .40, dict(ps=0, pd=.5, **{'as': .50, 'ad': .0})); biscia(P, x + .10, .85, 1.1); P.t('corpo', .06 * HH * sin(TA * x), HH * (.14 + .06 * cos(2 * TA * x)), 0).r('corpo', -.10, .14 * sin(TA * x + .10), .07 * sin(TA * x)); P.r('mascella', .12); P.occhi(0); fuoco(P, x, .88, 1.05); [P.r(f'fiamma{i}', -.30) for i in (1, 2, 4)]
    D['corre'] = (car['corsa'][1], 1, corre)
    def attacca(P, x, s):
        c, v = ar(x, 0, .14, .18, .28), ar(x, .20, .34, .44, .60); av = ar(x, .18, .38, .52, .88); P.avanza = av * HH * 5.4; P.t('corpo', 0, HH * (-.24 * c + .42 * ar(x, .18, .28, .32, .44)), -.45 * HH * c).r('corpo', .06 * c - .22 * ar(x, .18, .26, .30, .38)); biscia(P, x * 3, .30 * ar(x, .16, .24, .8, .95)); P.r('collo', .16 * c - .25 * v).r('testa', -.10 * v + .45 * ar(x, .36, .42, .46, .56)).r('mascella', .75 * ar(x, .22, .32, .37, .42)); fuoco(P, 2 * x, 1 - .35 * c + .95 * ar(x, .26, .36, .50, .80), 1 + .30 * ar(x, .26, .36, .50, .80)); P.r('coda1', -.3 * v); P.occhi(.4 * ar(x, .34, .40, .46, .54))
        for z in ('as', 'ad'): P.piede(z, .9 * HH * v - .3 * HH * c, HH * .32 * ar(x, .18, .27, .31, .42), -.4 * v)
        for z in ('ps', 'pd'): P.piede(z, -.5 * HH * v, HH * .28 * ar(x, .20, .29, .33, .44), .5 * v)
    D['attacca'] = (.90, 0, attacca)
    def dorme(P, x, s): a = sin(TA * x); P.t('corpo', 0, -.46 * HH + .012 * HH * a, 0).c('torace', 1 + .02 * a, 1 + .035 * a, 1); P.r('torace', .04, .42).r('bacino', .02, -.38).r('collo', .16, .45).r('testa', .12 + .02 * a, .40, .12); [P.r(f'coda{i}', .03, -.62, 0) for i in range(1, 5)]; P.occhi(1.); fuoco(P, 4 * x, .42 + .07 * a, .9)
    D['dorme'] = (4.0, 1, dorme)
    def paura(P, x, s): t = .012 * sin(TA * 11 * x); P.t('corpo', HH * t, -.50 * HH, -.12 * HH).r('corpo', 0, 0, t).r('testa', .06 + t, .10 * sin(TA * x)); fuoco(P, x, .30, .8); P.r('coda1', .30, .1 * sin(TA * 6 * x)).r('coda2', .25, .2 * sin(TA * 6 * x - 1)).r('coda3', .15, .25 * sin(TA * 6 * x - 2)); P.occhi(-.25); [P.piede(z, (.12 if z[0] == 'a' else -.10) * HH) for z in ('as', 'ad', 'ps', 'pd')]
    D['paura'] = (1.4, 1, paura)
    for n in ('raccoglie', 'esulta', 'mangia', 'arriva', 'via'):
        d, c, f = D[n]; D[n] = (d, c, (lambda f, n, d: lambda P, x, s: (f(P, x, s), fuoco(P, max(1, round(d * 1.2)) * x, {'esulta': 1 + .8 * ar(x, .4, .55, .7, .9), 'arriva': 1 + .9 * ar(x, .1, .25, .5, .8), 'mangia': .9}.get(n, 1.))))(f, n, d))
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.58, .44, .74), (0, .070, -.03)), ((1.05, .30, -.06), (0, .07, -.06)), ((0, .30, .95), (0, .08, 0)), ((-.62, .52, -.84), (0, .06, -.08)), ((.30, .24, .42), (0, .095, .11)), ((.05, 1.1, .1), (0, .06, -.06)))]
if __name__ == '__main__': crea(M, 'lucertola')
