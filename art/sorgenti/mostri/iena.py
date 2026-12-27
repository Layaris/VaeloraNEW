"""Iena delle Braci. Ricrea tutto da zero: python3 art/sorgenti/mostri/iena.py
Corpo suo: spalle alte, groppa bassa, collo grosso con la cresta dritta, muso corto e quadrato, orecchie tonde, mantello a macchie."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.spatial import cKDTree
from forma import *
import quadrupedi as Q
from quadrupedi import mescola, gruppi, RUM, RUM2
from lupo import zampa

NOME = 'iena'; SCALA_FINALE = 1.; CADUTA = .40; CHIARO_LONTANO = 1.05
ANDATURE = dict(passo=1.20, corsa=5.4, Tp=.84, Tc=.46); COLPI = dict(attacca1=.53, attacca2=1.20, attacca3=.42)
G = dict(bacino=(0, .625, -.33), lombi=(0, .680, -.15), dorso=(0, .738, .05), torace=(0, .755, .21), collo1=(0, .765, .32), collo2=(0, .825, .455), testa=(0, .875, .575),
         coda1=(0, .620, -.445), coda2=(0, .560, -.520), coda3=(0, .480, -.560), coda4=(0, .400, -.572), coda5=(0, .335, -.572), codaF=(0, .265, -.560),
         scapola=(.058, .835, .20), omero=(.098, .620, .375), avambraccio=(.102, .495, .240), mano=(.090, .200, .258), ditaA=(.090, .05, .290), puntaA=(.090, .014, .360),
         femore=(.066, .585, -.335), tibia=(.098, .425, -.225), piede=(.088, .225, -.425), ditaP=(.088, .05, -.385), puntaP=(.088, .014, -.318))
DITA = (1.16, 1.04); APE = .40
w = lambda z: z if z < .06 else .06 + (z - .06) * .82      # muso piu' corto di quello del lupo
TESTA = dict(muso=(.0616, .1748), canino=1.15, pieghe=((.1450, .0010, .0845, .0095, .0042, .0100), (.1400, -.0110, .0830, -.0040, .0038, .0092)), incl=.20, scala=1.40, occhio=(.0430, .0190, .0640), r_occhio=.0125, sguardo=(.74, .15, .66), taglio=.30, cipiglio=.30, bocca=(0, -.034, .058), apertura=APE, perno=.004, chiusa=1.045, bocca_fine=.1748, largo_bocca=.036, naso_z=.187, orecchio=(.054, .036, -.034), labbro_dentro=(.120, .062, .058), piega_segue=.35, piega_moto=(.0122, .0122, -.0025), palpebra_su=2.35, palpebra=.22, morso_max=1.22, mandibola_spessa=.0065, guancia_tesa=.018, nuca_ferma=(.05, .09), palpebra_larga=1.0, palpebra_sottile=1., palpebra_tono=.85, palpebra_piega=.35, orecchio_fine=.0065,
             naso_uovo=(-.0010, .1770, .0240, .0170, .0145), narici=((.0110, -.0014, .1845, .0052), (.0192, -.0055, .1812, .0042)))
K = TESTA['scala']; J0 = Q.punto_mandibola(TESTA); J = lambda x, a, g=0.: J0(x, w(a + .005) - .005, g)
TESTA['vuoti'] = [((0, -.0440, w(.066)), (0, -.0420, w(.176)), (.0285, .0165), (.0205, .0125)), (J(0, .070, -.004), J(0, .168, -.004), (.0240, .0110), (.0145, .0098))]
TESTA.update(lingua=[J(0, .034, .008), J(0, .062, .0020), J(0, .090, -.0020), J(0, .116, -.0025), J(0, .140, .0000), J(0, .158, .0035)], largo_lingua=.0172 * K)
LENTE = 2.1; LARGO = .23; ALTO = .27; MUSO = .33
PELO = dict(sottile=.0026, lungo=.034, largo=.19, rilievo=1., radice=-.0005, sfumo=.13, orecchie_unite=True, libera_orecchie=True, attaccati=(1.8, .020, .35, .60)); A_TERRA = True; FIANCO_MORBIDO = .45; MORTE = dict(bocca=.035, fuori=0., lingua=(0, 0, 0, 0))

def corpo(F, g):
    # tronco che scende: garrese alto, petto a botte, groppa bassa e corta
    F.tubo([('torace', (0, .615, .385), (.084, .110)), ('torace', (0, .650, .27), (.124, .190)), ('dorso', (0, .640, .12), (.140, .186)), ('dorso', (0, .632, -.03), (.130, .150)),
            ('lombi', (0, .628, -.16), (.108, .118)), ('bacino', (0, .608, -.29), (.096, .108)), ('bacino', (0, .588, -.405), (.062, .078))], .045)
    F.tubo([('torace', (0, .800, .33), (.056, .058)), ('torace', (0, .845, .22), (.056, .050)), ('dorso', (0, .795, .07), (.048, .040)), ('lombi', (0, .718, -.10), (.040, .030))], .055)   # garrese e filo della schiena
    # collo grosso quanto la testa
    F.tubo([('torace', (0, .690, .26), (.120, .180)), ('collo1', (0, .742, .37), (.136, .178)), ('collo2', (0, .808, .468), (.128, .156)), ('collo2', (0, .862, .548), (.110, .124)), ('testa', (0, .888, .588), (.084, .086))], .05)
    F.tubo([('torace', (0, .600, .385), (.078, .074)), ('collo1', (0, .660, .455), (.090, .080)), ('collo2', (0, .735, .540), (.086, .074)), ('collo2', (0, .800, .590), (.062, .050))], .05)
    # cresta: una lama di pelo dritta dalla nuca a meta' schiena
    F.tubo([('collo2', (0, .966, .535), (.012, .030)), ('collo2', (0, .972, .450), (.014, .054)), ('collo1', (0, .946, .345), (.015, .062)), ('torace', (0, .906, .220), (.015, .058)), ('dorso', (0, .840, .060), (.014, .042)), ('dorso', (0, .768, -.050), (.012, .020))], .020)
    # davanti: spalla larga, zampa lunga e dritta
    F.tubo([('scapola_s', (.070, .810, .205), (.040, .080)), ('scapola_s', (.098, .710, .300), (.055, .096)), ('omero_s', (.108, .625, .345), (.053, .088)), ('omero_s', (.110, .550, .280), (.048, .074)),
            ('avambraccio_s', (.107, .475, .245), (.0400, .0520)), ('avambraccio_s', (.101, .375, .250), (.0300, .0370)), ('avambraccio_s', (.092, .260, .255), (.0215, .0245)), ('mano_s', (.090, .202, .260), (.0260, .0300)),
            ('mano_s', (.090, .135, .268), (.0215, .0215)), ('ditaA_s', (.090, .056, .288), (.0275, .022))], .035)
    F.uovo('omero_s', (.102, .580, .230), (.038, .080, .062), .05)
    F.fuso('avambraccio_s', (.105, .512, .190), (.104, .440, .212), (.0170, .0185), (.0135, .0145), .028)      # gomito
    F.fuso('avambraccio_s', (.116, .480, .270), (.100, .330, .272), (.0265, .0255), (.0115, .0115), .016)
    F.fuso('avambraccio_s', (.103, .455, .210), (.093, .295, .236), (.0205, .0175), (.0085, .0085), .014)
    F.uovo('mano_s', (.090, .176, .240), (.0110, .0175, .0095), .014); zampa(F, g, True, DITA[0])
    # dietro: coscia corta e raccolta, garretto basso
    F.tubo([('femore_s', (.048, .625, -.315), (.050, .100)), ('femore_s', (.080, .535, -.300), (.057, .108)), ('femore_s', (.099, .448, -.250), (.045, .066)), ('tibia_s', (.098, .388, -.275), (.035, .050)),
            ('tibia_s', (.093, .315, -.345), (.0255, .034)), ('tibia_s', (.089, .254, -.408), (.0185, .0230)), ('piede_s', (.088, .220, -.424), (.0205, .0265)), ('piede_s', (.088, .140, -.405), (.0185, .0210)), ('ditaP_s', (.088, .056, -.387), (.0245, .0205))], .045)
    F.tubo([('femore_s', (.058, .585, -.395), (.036, .050)), ('femore_s', (.079, .480, -.368), (.034, .052)), ('tibia_s', (.089, .385, -.346), (.0215, .033)), ('tibia_s', (.088, .262, -.444), (.009, .010))], .04)
    F.fuso('femore_s', (.074, .555, -.205), (.096, .452, -.210), (.030, .048), (.022, .027), .06); F.uovo('piede_s', (.088, .248, -.446), (.012, .017, .011), .015); zampa(F, g, False, DITA[1])
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; F.tubo([(f'coda{min(i + 1, 5)}', c[i], r) for i, r in enumerate((.034, .034, .036, .042, .038, .012))], .035)

# orecchie grandi e tonde come palette
OR_A = np.array([.056, .032, -.036]); OR_B = np.array([.0905, .1080, -.044]); LAT = unita(V(.86, -.30, -.36)); OR_N = unita(np.cross(OR_B - OR_A, LAT)); OR_N = OR_N if OR_N[2] > 0 else -OR_N
def testa(F, H, D):
    f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, H(a), H(b), tuple(np.array(ra) * K), tuple(np.array(rb) * K), k, op)
    u = lambda o, c, r, k=.02, op=1, assi=None: F.uovo(o, H(c), tuple(np.array(r) * K), k, op, D(np.eye(3) if assi is None else assi))
    T, M, o_ = 'testa', 'mandibola', 'orecchio_s'
    u(T, (0, -.002, -.010), (.074, .056, .082), .03); f(T, (0, .022, -.030), (0, .016, .062), (.046, .040), (.040, .031), .03)      # cranio largo, cresta d'osso
    f(T, (.052, -.010, .005), (.048, -.015, .062), (.028, .038), (.021, .025), .025); f(T, (.054, -.030, -.012), (.043, -.040, .042), (.031, .040), (.021, .025), .03)   # zigomo e masseteri da spaccaossa
    f(T, (.052, -.014, -.060), (.068, -.022, -.006), (.050, .054), (.032, .036), .035); f(T, (.050, -.050, -.070), (.053, -.052, -.015), (.044, .040), (.027, .029), .035)
    u(T, (0, -.056, -.045), (.053, .042, .060), .035)
    f(T, (0, -.0070, w(.072)), (0, -.0105, w(.184)), (.0500, .0370), (.0375, .0305), .020); f(T, (.0215, -.0245, w(.076)), (.0190, -.0270, w(.182)), (.0255, .0200), (.0220, .0165), .012); f(T, (0, .0080, w(.088)), (0, .0075, w(.186)), (.0230, .0180), (.0225, .0145), .014)   # muso a cassetta
    F.tubo([(T, H((x, y, w(z))), (a_ * K, b_ * K)) for (x, y, z), a_, b_ in (((.0445, -.0452, .058), .0060, .0108), ((.0418, -.0440, .082), .0066, .0140), ((.0390, -.0415, .108), .0064, .0142), ((.0352, -.0400, .138), .0062, .0138), ((.0302, -.0388, .168), .0062, .0128), ((.0215, -.0325, .190), .0055, .0080))], .014 * K)   # labbro
    u(T, (0, -.0270, w(.185)), (.0240, .0128, .0140), .010); u(T, (0, -.0008, w(.200)), (.0225, .0155, .0140), .006); u(T, (.0112, -.0010, w(.215)), (.0057, .0054, .009), .003, -1); u(T, (.0198, -.0055, w(.207)), (.0042, .0024, .009), .004, -1)
    f(M, (.049, -.050, .006), J(.0385, .062, .013), (.021, .033), (.0165, .0235), .030); f(M, J(.0355, .055, .013), J(.0140, .168, .0100), (.0150, .0215), (.0112, .0142), .012); f(M, J(0, .055, .016), J(0, .170, .0125), (.0320, .0165), (.0190, .0130), .016); u(M, J(0, .172, .0100), (.0190, .0128, .0125), .010)
    f(T, *TESTA['vuoti'][0], .003, -1); f(M, *TESTA['vuoti'][1], .003, -1); f(T, (.044, .025, .010), (.038, .030, .044), (.022, .022), (.017, .015), .024)
    o = np.array(TESTA['occhio']); r = TESTA['r_occhio']; l, su, s = Q.assi_occhio(TESTA); q3 = np.stack([l, su, s])
    u(T, tuple(o + s * .014), (.016, .0125, .014), .012, -1); u(T, tuple(o), (r + .0036,) * 3, .010); u(T, tuple(o + su * .0182 - l * .0060 - s * .0050), (.0245, .0072, .0135), .018, 1, q3)
    u(T, (.0480, .0070, w(.118)), (.0110, .0100, .0330), .018, -1); u(T, (0, .0450, w(.086)), (.0220, .0085, .0180), .024, -1); u(T, tuple(o + s * (r + .003)), (.0154, .0076, .0122), .0015, -1, q3)
    A, B = OR_A, OR_B; L = D(np.array([LAT]))[0]
    F.tubo([(o_, H(tuple(A + (B - A) * t)), (wi * K, h * K)) for t, wi, h in ((-.16, .044, .0240), (.18, .0430, .0150), (.46, .0450, .0105), (.72, .0395, .0082), (.92, .0250, .0062), (1.02, .0090, .0040))], .012, 5, L)
    q = lambda t, z: tuple(A + (B - A) * t + OR_N * z); conca = [(.12, .0190, .0320, .0205), (.38, .0140, .0385, .0185), (.66, .0105, .0345, .0140), (.90, .0076, .0170, .0085)]
    for i in range(3):
        for j in range(9): r0, r1 = (np.array(conca[i]) + (np.array(conca[i + 1]) - np.array(conca[i])) * k / 9 for k in (j, j + 1)); F.fuso(o_, H(q(r0[0], r0[1])), H(q(r1[0], r1[1])), (r0[2] * K, r0[3] * K), (r1[2] * K, r1[3] * K), .003, -1, L)
def solo_sinistra(F, H, D):
    """Un orecchio smozzicato: due morsi vecchi sul bordo."""
    e = unita(np.cross(OR_B - OR_A, OR_N)); e = e if e[0] > 0 else -e
    for t, x, r, k in ((.66, .0385, .0088, .8), (.60, .0345, .0060, 1.1), (.90, .0150, .0066, .9)): F.uovo('orecchio_s', H(tuple(OR_A + (OR_B - OR_A) * t + e * x)), (r * K, r * K * k, .035 * K), .0012, -1, D(np.stack([e, unita(OR_B - OR_A), OR_N])))

def denti(T):
    """Canini tozzi e premolari a cono, da rompere le ossa."""
    R = []
    for x, z, h, r, sc in ((.0045, .1870, .0090, .0038, .8), (.0132, .1850, .0100, .0043, .8), (.0205, .1800, .0130, .0048, .85), (.0248, .1655, .0178, .0084, .85), (.0275, .1470, .0120, .0082, .72), (.0292, .1290, .0140, .0092, .70), (.0308, .1090, .0165, .0108, .50), (.0322, .0900, .0100, .0092, .5)):
        R.append(('testa', (x, -.0310, w(z)), (x * 1.04, -.0350 - h, w(z) + (.003 if h > .017 else -.001)), r, (0, 0, -.0045 if h > .017 else 0), sc))
    for x, a, h, r, sc in ((.0040, .1815, .0070, .0034, .8), (.0118, .1795, .0080, .0038, .8), (.0180, .1690, .0205, .0080, .85), (.0212, .1490, .0105, .0078, .72), (.0236, .1310, .0125, .0088, .70), (.0262, .1120, .0140, .0102, .50), (.0290, .0930, .0092, .0090, .5)):
        g = J(x, a, .004); p = J(x * (1. if h > .02 else 1.06), a - (.0095 if h > .02 else .001), -.001 - h); R.append(('mandibola', g, p, r, (0, 0, -.0045 if h > .02 else 0), sc))
    return R
def gengive(T):
    return [('testa', [(x, -.0330, w(z)) for x, z in ((.0, .1875), (.0095, .1865), (.0185, .1815), (.0254, .1680), (.0270, .1480), (.0292, .1300), (.0310, .1100), (.0326, .0860))], .0050), ('mandibola', [J(x, a, .0020) for x, a in ((.0, .1825), (.0090, .1805), (.0170, .1720), (.0208, .1520), (.0232, .1340), (.0258, .1140), (.0288, .0860))], .0046)]
def unghie(G): return Q.unghie_zampe(G, 1.05, .021)
def rilievo(p, h, te): return Q.rilievo_comune(sys.modules[__name__], p, h, te)

FILO = ([-.45, -.33, -.15, .05, .21, .34, .455, .56], [.665, .700, .735, .815, .915, .965, .985, .985])      # quota della schiena
def folto(p, n, W, sk, HD):
    """Corto e ruvido sul corpo, lungo e dritto solo sulla cresta e in fondo alla coda."""
    b, d2 = gruppi(W, sk); h = Q.locale(sys.modules[__name__], p, HD); ax = np.abs(h[:, 0]); collo, coda = b('collo1', 'collo2'), b(*[f'coda{i}' for i in range(1, 6)]); tronco = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore'); te = b('testa', 'mandibola'); ore = d2('orecchio'); gambe = d2('avambraccio', 'tibia'); piedi = d2('mano', 'piede', 'ditaA', 'ditaP')
    cr = cresta(p) * (1 - te * gradino(-.03, .01, h[:, 2])) * (1 - ore); z = gradino(.066, -.050, h[:, 2]); o = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio']) * [1, 1.2, .8], axis=1)
    dt = te * gradino(.060, .036, h[:, 2]) * gradino(.028, .039, o) * (1.4 - .4 * z) * gradino(.75, .35, ore)
    interno = gradino(.35, -.35, n[:, 0] * np.sign(p[:, 0])) * d2('femore', 'omero', 'tibia', 'avambraccio'); inguine = np.exp(-(((np.abs(p[:, 0]) - .03) / .06) ** 2 + ((p[:, 1] - .52) / .07) ** 2 + ((p[:, 2] + .20) / .10) ** 2)) + 1.25 * np.exp(-((p[:, 0] / .062) ** 2 + ((p[:, 1] - .545) / .080) ** 4 + ((p[:, 2] + .455) / .060) ** 4))
    dg = (gambe * (.50 + .5 * gradino(.2, -.6, n[:, 2])) + .6 * d2('mano', 'piede') * gradino(.08, .14, p[:, 1])) * gradino(.07, .15, p[:, 1]); den = (.85 * collo + .9 * coda + .85 * tronco + dg) * (1 - .85 * interno) * (1 - np.clip(inguine, 0, 1)) * gradino(.45, .15, te + ore * .6) + dt
    den = np.maximum(den, 2.6 * cr); den = den * np.maximum(piedi * (p[:, 1] < .075) < .3, 0) * (1 - coda * gradino(.278, .266, p[:, 1])); den = den * (1 - gradino(.25, .5, b('mandibola')) * gradino(.0, .020, h[:, 2])); og = Q.dentro_orecchio(p, n, h, W, sk); den = den * (og < .25)
    L = .046 * tronco + .058 * collo + coda * (.050 + .075 * gradino(.46, .36, p[:, 1])) + te * (.013 + .030 * z ** 1.4) + d2('mano', 'piede') * .015 + gambe * (.016 + .024 * gradino(.24, .46, p[:, 1])); L = L * (1 - cr) + cr * (.066 + .022 * gradino(.0, .25, p[:, 2]))
    return den, np.maximum(L, .012), .045 + .03 * collo + coda * .10 + te * .05 - .012 * (gambe + piedi) + .50 * cr + .02 * (og > .25)

def cresta(p): y = np.interp(p[:, 2], *FILO); return gradino(.048, .022, np.abs(p[:, 0])) * gradino(-.055, -.020, p[:, 1] - y) * gradino(-.09, .02, p[:, 2]) * gradino(.60, .55, p[:, 2])
# macchie: punti sparsi a distanza quasi uguale, ognuna con la sua grandezza e il suo bordo storto
_g = np.random.default_rng(31); _c = np.stack(np.meshgrid(np.arange(-3, 4), np.arange(0, 16), np.arange(-10, 14), indexing='ij'), -1).reshape(-1, 3) * .066; _c = _c + _g.uniform(-.024, .024, _c.shape); _r = _g.uniform(.0150, .0290, len(_c)) * (_g.random(len(_c)) < .94); _albero = cKDTree(_c)
def macchie(p, fine=1.):
    q = p + (np.stack([RUM.nuvole(p * 26 + a, 2) for a in (0., 7., 13.)], 1) - .5) * .034; d, i = _albero.query(q, k=4); return np.max(gradino(1.12, .74, d / np.maximum(_r[i] * fine, 1e-4) + (RUM2.nuvole(p * 90, 2) - .5)[:, None] * .5) * (_r[i] > 0), axis=1)

C = {k: np.array(v) for k, v in dict(sabbia=(.560, .455, .335), ocra=(.590, .420, .250), chiaro=(.690, .605, .490), bruno=(.300, .215, .160), macchia=(.170, .120, .095), nero=(.082, .068, .064), cenere=(.400, .360, .325)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Sabbia e ocra bruciata, macchie scure su fianchi e cosce, cresta con la punta nera, muso e zampe color fuliggine."""
    m = sys.modules[__name__]; b, d2 = gruppi(W, sk); h = Q.locale(m, p, HD); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); te = b('testa', 'mandibola'); ore = d2('orecchio'); coda = b(*[f'coda{i}' for i in range(1, 6)]); collo = b('collo1', 'collo2'); N1 = RUM.nuvole(p * 9, 3) - .5; N2 = RUM2.nuvole(p * 34, 2) - .5; tinta = lambda c: np.tile(c, (len(p), 1))
    y = p[:, 1] - np.interp(p[:, 2], *FILO); col = mescola(tinta(C['sabbia']), C['ocra'], gradino(-.16, -.05, y + N1 * .10) * .75); col = mescola(col, C['bruno'], gradino(-.050, .010, y + N1 * .05) * .50); col = mescola(col, C['chiaro'], gradino(-.22, -.33, y + .03 * n[:, 1] + N1 * .05) * .55 * (1 - d2('femore', 'omero') * .7))
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); st = RUM.nuvole(p * [55, 22, 22], 2)
    ma = macchie(p) * np.clip(b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore') + .75 * d2('avambraccio', 'tibia') + .45 * collo, 0, 1) * gradino(-.36, -.27, y + d2('femore', 'omero', 'avambraccio', 'tibia') * .5) * gradino(.17, .28, p[:, 1]) * (1 - te) * (1 - ore); col = mescola(col, C['macchia'], ma * .86 * (.80 + .20 * st))
    fu = zam * gradino(.30, .12, p[:, 1] + N1 * .12 + N2 * .05); col = mescola(col, C['nero'] * 1.25, fu * .88); col = mescola(col, C['bruno'], coda * .35); col = mescola(col, C['nero'], coda * gradino(.43, .36, p[:, 1] + N1 * .05) * .92)
    cr = cresta(p) * (1 - te * gradino(-.03, .01, h[:, 2])) * (1 - ore); col = mescola(col, C['bruno'] * .9, cr * .75); col = mescola(col, C['nero'], np.maximum(gradino(.012, .055, y), cr * gradino(.55, .85, st)) * np.clip(collo + b('torace', 'dorso') + te, 0, 1) * .90)
    # testa: fronte ocra, maschera di fuliggine da sotto gli occhi al naso, guance chiare
    f = mescola(tinta(C['sabbia'] * .98), C['ocra'], gradino(.005, .035, h[:, 1] + N2 * .02) * .70); f = mescola(f, C['chiaro'], gradino(.040, .060, ax) * gradino(.050, .010, h[:, 2]) * gradino(.012, -.010, h[:, 1]) * .55); mas = gradino(.076, .118, h[:, 2] + .25 * np.maximum(.01 - h[:, 1], 0) + N2 * .030 + N1 * .02); f = mescola(f, C['bruno'] * .62, mas * .90); f = mescola(f, C['nero'] * 1.3, gradino(.128, .165, h[:, 2] + N2 * .03) * .75)
    lac = np.exp(-(((h[:, 1] - np.interp(h[:, 2], [.060, .10], [.006, -.006])) / .0075) ** 2)) * gradino(.056, .068, h[:, 2]) * gradino(.115, .090, h[:, 2]) * gradino(.010, .020, ax); f = mescola(f, C['nero'], np.clip(lac, 0, 1) * .70); cig = np.exp(-(((ax - .026) / .010) ** 2 + ((h[:, 1] - .045) / .007) ** 2 + ((h[:, 2] - .052) / .018) ** 2)); f = mescola(f, C['chiaro'], cig * .5); f = mescola(f, C['macchia'], macchie(p * 1.75 + 3.1 * 0, .95) * gradino(.030, .0, h[:, 2]) * gradino(-.045, -.020, h[:, 1]) * .55)
    f = mescola(f, C['nero'], Q.contorno_occhio(TESTA, hs)); col = mescola(col, f, np.clip(te * 1.15, 0, 1) * (1 - cr * .9))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); t_or = ((hs - OR_A) @ (OR_B - OR_A)) / ((OR_B - OR_A) @ (OR_B - OR_A)); eo = mescola(tinta(C['bruno']), C['nero'], gradino(.55, .95, t_or + N2 * .2) * .85); eo = mescola(eo, np.array([.50, .39, .32]) * (.78 + .30 * RUM.nuvole(p * [200, 60, 200], 2)[:, None]), dentro * (.95 - .55 * gradino(.35, .05, t_or))); col = mescola(col, eo, np.clip(ore * 1.1, 0, 1))
    md = b('mandibola'); col = col * (1 - (.18 * md + .20 * md * gradino(-.3, -.8, n[:, 1])))[:, None]; io = np.linalg.norm(hs - TESTA['occhio'], axis=1); con = (.85 * (1 - .15 * te - .5 * ore) * (1 - .75 * te * gradino(.038, .020, io)))[:, None]; col = col * (1.06 + con * (A[:, None] - .60)) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .16)
    return Q.finiture_vere(m, col, .82 + .12 * A, np.ones(len(p)), p, n, h, W, sk, HD, C['nero'])
def colora_pezzo(k, p, n, c):
    if k == 1: return Q.occhio_dipinto(p, c, (.86, .46, .12), (.36, .12, .03))
    if k == 5: return Q.palpebra_dipinta(p, c, C['bruno'] * .8 + C['ocra'] * .15, sys.modules[__name__])
    return Q.pezzo_comune(k, p, n, c)

def animazioni_proprie(r, F0, k, chiavi):
    """La iena cammina a testa bassa, corre rampante, morde e strappa, ride a scatti con il collo teso."""
    s, c, pi2 = np.sin, np.cos, 2 * np.pi; via = lambda n: r[n][1]; f_, ca, co = via('fermo'), via('cammina'), via('corre'); PIEDI = {z: F0[z] for z in ('As', 'Ad', 'Ps', 'Pd')}
    F0.update(collo1=(26, 0, 0), collo2=(9, 0, 0), testa=(-28, 0, 0), coda=(1, 0))
    def fermo(t):
        q = f_(t); b = s(pi2 * t / 2); g = gradino(.9, 1.3, t) * (1 - gradino(2.3, 2.8, t)); q.update(collo1=(26 + 1.8 * b, 6 * g, 0), collo2=(9 - 1.2 * b, 8 * g, 0), testa=(-28 + 1.0 * b, 8 * g, 7 * g), coda=(1 + 1.0 * b, 4 * s(pi2 * t / 4 + .6)), bocca=.05 + .03 * (b + 1)); return q
    def cammina(t):
        q = ca(t); w_ = pi2 * t / r['cammina'][0]; q.update(collo1=(39 + 3 * s(2 * w_ + 2), 2.5 * s(w_), 0), collo2=(12, 2 * s(w_ - .4), 0), testa=(-42 - 2 * s(2 * w_ + 2.6), 0, 2 * s(w_)), coda=(1 + 1.5 * s(2 * w_), 6 * s(w_ + 1)), bocca=.12); return q
    def corre(t):
        q = co(t); w_ = pi2 * t / r['corre'][0]; q.update(codab=4, coda=(9 + 5 * c(w_ - 1.2), 4 * s(w_)), bocca=.38 + .06 * s(w_ - .5)); return q
    r['fermo'] = (4., fermo, True); r['cammina'] = (r['cammina'][0], cammina, True); r['corre'] = (r['corre'][0], corre, True)
    rin = dict(labbro=36, naso=1., ciglio=1., orecchie=(-34, 10), occhi=.12)
    # morso che strappa: affonda basso, chiude, scuote tre volte la testa puntando le zampe, tira indietro
    strappo = [(0, F0), (.22, dict(pos=(0, -.070 * k, -.10 * k), rot=(2, 0, 0), lombi=(4, 0, 0), collo1=(14, 0, 0), collo2=(-8, 0, 0), testa=(-14, 0, -8), bocca=.55, **rin, codab=6, coda=(10, 0), sc_s=9, sc_d=9, su_s=.015 * k, su_d=.015 * k)),
               (.40, dict(bocca=1.50, pos=(0, -.105 * k, .14 * k), rot=(4, 0, 0), collo1=(34, 0, 0), collo2=(12, 0, 0), testa=(-42, 0, 8), As=(0, 0, .36 * k, -12, 0), sc_s=-12, sc_d=-6, Ps=(0, 0, -.05 * k, 26, 6), Pd=(0, 0, .04 * k, 22, 5))), (.485, dict(bocca=1.58, pos=(0, -.125 * k, .21 * k), collo1=(36, 0, 0), collo2=(14, 0, 0), testa=(-44, 0, 10), Ad=(0, 0, .13 * k, 6, 0))),
               (.54, dict(bocca=.12, labbro=24, naso=.8, testa=(-24, 0, 12), occhi=.5)), (.62, dict(testa=(-20, 20, -16), collo2=(15, 10, 0), collo1=(38, 6, 0), pos=(0, -.14 * k, .17 * k), torace=(0, 0, 3))), (.70, dict(testa=(-20, -20, 16), collo2=(15, -10, 0), collo1=(38, -6, 0), pos=(0, -.14 * k, .13 * k), torace=(0, 0, -3), coda=(10, 8))), (.78, dict(testa=(-20, 14, -12), collo2=(13, 8, 0), collo1=(34, 4, 0), pos=(0, -.12 * k, .07 * k), torace=(0, 0, 2))),
               (.93, dict(pos=(0, -.04 * k, .02 * k), rot=(0, 0, 0), lombi=(0, 0, 0), torace=(0, 0, 0), collo1=(20, 0, 0), collo2=(6, 0, 0), testa=(-22, 0, 0), bocca=.22, labbro=8, naso=.3, ciglio=.4, occhi=0, orecchie=(-14, 0), codab=2, coda=(4, 0), sc_s=-2, sc_d=0, su_s=0, su_d=0, **PIEDI)), (1.10, F0)]
    r['attacca1'] = (1.10, lambda t: chiavi(strappo, t), False)
    # risata: testa bassa e in avanti, poi colpi di gola sempre piu' alti, il corpo sobbalza, chiude a bocca larga
    giu = dict(pos=(0, -.050 * k, .01 * k), rot=(2, 0, 0), collo1=(38, 0, 0), collo2=(6, 0, 0), testa=(-34, 0, 0), orecchie=(-30, 12), ciglio=.7, labbro=16, naso=.5, occhi=.25, sc_s=5, sc_d=5, su_s=.012 * k, su_d=.012 * k)
    ris = [(0, F0), (.30, dict(giu, bocca=.10))]
    for i in range(7):
        t0 = .30 + i * .20; a = i / 6; ris += [(t0 + .09, dict(bocca=.62 + .20 * a, pos=(0, (-.030 + .010 * a) * k, .02 * k), collo1=(30 - 38 * a, 3 * (-1) ** i, 0), collo2=(2 - 14 * a, 3 * (-1) ** i, 0), testa=(-30 + 4 * a, 0, 6 * (-1) ** i), torace=(-2 - 2 * a, 0, 0))), (t0 + .20, dict(bocca=.22, pos=(0, -.052 * k, .0), collo1=(35 - 38 * a, 0, 0), collo2=(6 - 14 * a, 0, 0), testa=(-26 + 4 * a, 0, 0), torace=(1, 0, 0)))]
    ris += [(1.90, dict(bocca=1.0, labbro=26, naso=.9, collo1=(-10, 0, 0), collo2=(-14, 0, 0), testa=(-22, 0, 8), occhi=.5, pos=(0, -.020 * k, .02 * k))), (2.20, dict(bocca=.85, testa=(-24, 0, -6))), (2.50, dict(bocca=.12, labbro=4, naso=0, ciglio=.2, occhi=0, collo1=(16, 0, 0), collo2=(4, 0, 0), testa=(-22, 0, 0), torace=(0, 0, 0), rot=(0, 0, 0), orecchie=(-8, 0), sc_s=0, sc_d=0, su_s=0, su_d=0)), (2.80, F0)]
    r['ululato'] = (2.80, lambda t: chiavi(ris, t), False)

if __name__ == '__main__': Q.crea(sys.modules[__name__])
