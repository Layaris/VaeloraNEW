"""Volpe Rossa. Ricrea tutto da zero: python3 art/sorgenti/mostri/volpe.py
Modellata piu' o meno alla scala del lupo e scritta a misura vera (garrese 0,40 m)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q
from quadrupedi import locale, mescola, gruppi, RUM, RUM2
from lupo import zampa

NOME = 'volpe'; SCALA_FINALE = .54; ULULA = False; CADUTA = .34; CHIARO_LONTANO = 1.085
ANDATURE = dict(passo=3.20, corsa=6.2, Tp=.43, Tc=.36); COLPI = dict(attacca1=.32, attacca2=1.20, attacca3=.42)
# corpo lungo e leggero, zampe sottili, coda lunga quasi quanto il tronco
G = dict(bacino=(0, .600, -.33), lombi=(0, .615, -.15), dorso=(0, .612, .05), torace=(0, .600, .20), collo1=(0, .600, .30), collo2=(0, .682, .392), testa=(0, .770, .470),
         coda1=(0, .603, -.425), coda2=(0, .556, -.545), coda3=(0, .488, -.675), coda4=(0, .425, -.805), coda5=(0, .385, -.935), codaF=(0, .368, -1.080),
         scapola=(.044, .665, .19), omero=(.069, .487, .322), avambraccio=(.073, .386, .205), mano=(.063, .158, .222), ditaA=(.063, .041, .249), puntaA=(.063, .012, .308),
         femore=(.053, .545, -.34), tibia=(.079, .386, -.238), piede=(.068, .204, -.425), ditaP=(.068, .041, -.388), puntaP=(.068, .012, -.329))
DITA = (.84, .80); APE = .40
TESTA = dict(muso=(.050, .176), canino=.82, pieghe=((.142, .0010, .080, .0075, .0030, .0076), (.138, -.0085, .078, -.0030, .0028, .0068)), incl=.22, scala=1.10, occhio=(.0335, .0135, .0575), r_occhio=.0115, sguardo=(.70, .15, .70), taglio=.46, cipiglio=.30, bocca=(0, -.0275, .050), apertura=APE, perno=.004, chiusa=1.045, bocca_fine=.175, largo_bocca=.026, naso_z=.188, orecchio=(.038, .032, -.026), labbro_dentro=(.110, .058, .056), piega_segue=.35, piega_moto=(.0090, .0105, -.0025), palpebra_su=2.35, palpebra=.24, morso_max=1.15, mandibola_spessa=.0034, guancia_tesa=.015, nuca_ferma=(.045, .085), palpebra_larga=1.0, palpebra_sottile=1., palpebra_tono=.95, palpebra_piega=.35,
             naso_uovo=(-.0015, .1790, .0142, .0110, .0118), narici=((.0064, -.0016, .1870, .0046), (.0114, -.0045, .1835, .0036)))
K = TESTA['scala']; J = Q.punto_mandibola(TESTA)
TESTA['vuoti'] = [((0, -.0370, .054), (0, -.0325, .1555), (.0165, .0105), (.0108, .0086)), (J(0, .054, -.0035), J(0, .1450, -.0035), (.0160, .0090), (.0080, .0072))]
TESTA.update(lingua=[J(0, .026, .007), J(0, .050, .0015), J(0, .074, -.0020), J(0, .098, -.0022), J(0, .120, .0000), J(0, .136, .0030)], largo_lingua=.0104 * K)

def corpo(F, g):
    F.tubo([('torace', (0, .497, .345), (.056, .080)), ('torace', (0, .543, .235), (.086, .140)), ('dorso', (0, .555, .10), (.099, .143)), ('dorso', (0, .574, -.04), (.093, .118)), ('lombi', (0, .592, -.17), (.079, .092)), ('bacino', (0, .593, -.285), (.077, .088)), ('bacino', (0, .577, -.390), (.053, .066))], .04)
    F.tubo([('torace', (0, .640, .30), .040), ('torace', (0, .683, .20), (.042, .034)), ('dorso', (0, .678, .06), (.036, .026))], .05)
    F.tubo([('torace', (0, .572, .235), (.086, .126)), ('collo1', (0, .606, .325), (.091, .121)), ('collo2', (0, .682, .404), (.088, .108)), ('collo2', (0, .744, .460), (.074, .084)), ('testa', (0, .774, .492), (.057, .060))], .05)
    F.tubo([('torace', (0, .485, .342), (.052, .054)), ('collo1', (0, .542, .396), (.065, .060)), ('collo2', (0, .622, .464), (.063, .056)), ('collo2', (0, .694, .503), (.046, .038))], .05)   # pettorina
    F.tubo([('scapola_s', (.050, .655, .195), (.026, .056)), ('scapola_s', (.069, .575, .262), (.035, .068)), ('omero_s', (.077, .497, .300), (.036, .062)), ('omero_s', (.078, .430, .242), (.033, .053)),
            ('avambraccio_s', (.075, .368, .209), (.0275, .0365)), ('avambraccio_s', (.071, .290, .214), (.0205, .0255)), ('avambraccio_s', (.064, .200, .220), (.0145, .0168)), ('mano_s', (.063, .160, .223), (.0172, .0200)),
            ('mano_s', (.063, .110, .231), (.0130, .0132)), ('ditaA_s', (.063, .046, .247), (.0195, .0160))], .03)
    F.uovo('omero_s', (.073, .455, .200), (.027, .060, .046), .04); F.fuso('avambraccio_s', (.075, .398, .163), (.073, .342, .186), (.0125, .0135), (.0098, .0108), .020)      # gomito
    F.fuso('avambraccio_s', (.082, .372, .232), (.071, .255, .232), (.0185, .0180), (.0080, .0080), .013)      # muscolo davanti
    F.uovo('mano_s', (.063, .140, .206), (.0080, .0115, .0080), .006); zampa(F, g, True, DITA[0])
    F.uovo('mano_s', (.063, .166, .2395), (.0125, .0125, .0055), .006); F.fuso('avambraccio_s', (.069, .262, .1945), (.0645, .172, .2015), (.0042, .0052), (.0034, .0040), .004)      # polso che si legge, tendine dietro l'avambraccio
    for dx in (-.0068, .0068): F.fuso('mano_s', (.063 + dx, .138, .2355), (.063 + dx * 1.5, .068, .2515), (.0030, .0034), (.0032, .0034), .0035)      # tendini sul dorso, fino alle nocche
    F.fuso('mano_s', (.063, .128, .2130), (.063, .070, .2300), (.0045, .0045), (.0055, .0050), .004)
    F.tubo([('femore_s', (.040, .590, -.315), (.039, .092)), ('femore_s', (.064, .505, -.306), (.045, .098)), ('femore_s', (.079, .415, -.262), (.036, .058)), ('tibia_s', (.078, .350, -.290), (.027, .042)),
            ('tibia_s', (.074, .285, -.350), (.0195, .0275)), ('tibia_s', (.069, .230, -.409), (.0140, .0180)), ('piede_s', (.068, .199, -.424), (.0155, .0205)), ('piede_s', (.068, .125, -.407), (.0126, .0142)), ('ditaP_s', (.068, .046, -.389), (.0182, .0155))], .04)
    F.tubo([('femore_s', (.048, .555, -.395), (.030, .044)), ('femore_s', (.064, .455, -.372), (.028, .046)), ('tibia_s', (.071, .356, -.352), (.0195, .032)), ('tibia_s', (.068, .240, -.441), (.0068, .0076))], .045)
    F.fuso('femore_s', (.058, .520, -.205), (.077, .420, -.220), (.024, .042), (.018, .023), .05); F.uovo('piede_s', (.068, .224, -.443), (.0088, .0125, .0095), .007); zampa(F, g, False, DITA[1])
    F.fuso('piede_s', (.068, .205, -.4440), (.068, .080, -.4110), (.0050, .0052), (.0052, .0050), .004)      # tendine del garretto
    for dx in (-.0062, .0062): F.fuso('piede_s', (.068 + dx, .180, -.4060), (.068 + dx * 1.5, .064, -.3790), (.0028, .0032), (.0030, .0034), .0035)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.036, .062, .092, .102, .074, .016]
    F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .035)

OR_A = np.array([.0415, .030, -.029]); OR_B = np.array([.0625, .1180, -.034]); LAT = unita(V(.86, -.20, -.40)); OR_N = unita(np.cross(OR_B - OR_A, LAT)); OR_N = OR_N if OR_N[2] > 0 else -OR_N
def testa(F, H, D):
    f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, H(a), H(b), tuple(np.array(ra) * K), tuple(np.array(rb) * K), k, op)
    u = lambda o, c, r, k=.02, op=1, assi=None: F.uovo(o, H(c), tuple(np.array(r) * K), k, op, D(np.eye(3) if assi is None else assi))
    T, M, o_ = 'testa', 'mandibola', 'orecchio_s'
    u(T, (0, -.003, -.010), (.057, .044, .070), .03); f(T, (0, .0155, .010), (0, .0085, .060), (.041, .029), (.0285, .0215), .025)      # cranio, fronte che scende dolce
    f(T, (.039, -.011, .004), (.034, -.0140, .056), (.020, .027), (.0130, .0165), .022); f(T, (.041, -.025, -.010), (.031, -.032, .036), (.019, .027), (.0130, .0165), .024)
    f(T, (.041, -.010, -.052), (.060, -.020, -.004), (.038, .044), (.0225, .0270), .03); f(T, (.042, -.040, -.056), (.046, -.041, -.012), (.034, .032), (.0200, .0210), .03)      # guance larghe di pelo: faccia a triangolo
    u(T, (0, -.045, -.036), (.042, .032, .050), .03)
    f(T, (0, -.0050, .060), (0, -.0088, .165), (.0325, .0260), (.0180, .0170), .018); f(T, (.0130, -.0190, .062), (.0085, -.0205, .162), (.0170, .0140), (.0112, .0098), .010); f(T, (0, .0040, .074), (0, .0010, .166), (.0140, .0135), (.0118, .0092), .012)   # muso fine, a punta
    F.tubo([(T, H(p_), (a_ * K, b_ * K)) for p_, a_, b_ in (((.0350, -.0490, .034), .0042, .0074), ((.0332, -.0450, .050), .0046, .0092), ((.0302, -.0402, .066), .0050, .0112), ((.0258, -.0360, .090), .0048, .0112), ((.0215, -.0325, .115), .0046, .0110), ((.0172, -.0310, .143), .0045, .0104), ((.0110, -.0262, .164), .0040, .0072))], .011 * K)   # labbro: copre i canini, dritto fino all'angolo
    f(T, (.0345, -.0270, .046), (.0212, -.0270, .112), (.0070, .0130), (.0050, .0095), .010)   # guancia: parete tra il pelo e il vuoto della bocca
    u(T, (0, -.0208, .1610), (.0135, .0092, .0110), .008); u(T, (0, -.0012, .1775), (.0122, .0102, .0112), .005); u(T, (.0064, -.0014, .1888), (.0034, .0035, .0065), .002, -1); u(T, (.0116, -.0045, .1840), (.0026, .0017, .0065), .003, -1)
    f(M, (.0370, -.040, .004), J(.0275, .048, .0105), (.0140, .0240), (.0115, .0172), .024); f(M, J(.0255, .044, .0105), J(.0080, .150, .0078), (.0108, .0160), (.0070, .0100), .010); f(M, J(0, .044, .013), J(0, .152, .0092), (.0230, .0125), (.0112, .0092), .012); u(M, J(0, .1535, .0066), (.0112, .0096, .0092), .007)
    f(T, *TESTA['vuoti'][0], .0025, -1); f(M, *TESTA['vuoti'][1], .0025, -1)
    f(T, (.034, .018, .008), (.0295, .0225, .040), (.0180, .0180), (.0135, .0120), .02)
    o = np.array(TESTA['occhio']); r = TESTA['r_occhio']; l, su, s = Q.assi_occhio(TESTA); q3 = np.stack([l, su, s])
    u(T, tuple(o + s * .012), (.0140, .0110, .0120), .010, -1); u(T, tuple(o), (r + .0030,) * 3, .008); u(T, tuple(o + su * .0158 - l * .0050 - s * .0050), (.0200, .0056, .0110), .014, 1, q3)
    u(T, (.0350, .0060, .1000), (.0085, .0085, .0320), .015, -1); u(T, (0, .0330, .0800), (.0160, .0060, .0190), .022, -1); u(T, tuple(o + s * (r + .0026)), (.0142, .0066, .0112), .0014, -1, q3)
    A, B = OR_A, OR_B; L = D(np.array([LAT]))[0]
    F.tubo([(o_, H(tuple(A + (B - A) * t)), (w * K, h * K)) for t, w, h in ((-.12, .0375, .0200), (.22, .0350, .0118), (.58, .0245, .0080), (.84, .0136, .0066), (1.02, .0040, .0036))], .014, 5, L)
    q = lambda t, z: tuple(A + (B - A) * t + OR_N * z); conca = [(.10, .0165, .0280, .0180), (.30, .0118, .0312, .0158), (.60, .0094, .0200, .0106), (.86, .0084, .0086, .0062)]
    for i in range(3):
        for j in range(10): r0, r1 = (np.array(conca[i]) + (np.array(conca[i + 1]) - np.array(conca[i])) * k / 10 for k in (j, j + 1)); F.fuso(o_, H(q(r0[0], r0[1])), H(q(r1[0], r1[1])), (r0[2] * K, r0[3] * K), (r1[2] * K, r1[3] * K), .0025, -1, L)

LENTE = 2.1; LARGO = .19; ALTO = .24; MUSO = .28
PELO = dict(sottile=.0028, lungo=.034, largo=.17, rilievo=1., radice=-.0005, sfumo=.13, orecchie_unite=True, libera_orecchie=True, attaccati=(1.8, .022, .35, .60)); A_TERRA = True; FIANCO_MORBIDO = .70; MORTE = dict(bocca=.035, fuori=0., lingua=(0, 0, 0, 0))
def denti(T):
    """Denti piccoli e fitti, canini lunghi e sottili."""
    R = []
    for x, z, h, r, sc in ((.0026, .1660, .0060, .0024, .8), (.0076, .1645, .0066, .0027, .8), (.0122, .1535, .0135, .0050, .85), (.0148, .1390, .0062, .0042, .55), (.0166, .1245, .0074, .0050, .50), (.0186, .1080, .0110, .0072, .45), (.0206, .0900, .0076, .0066, .5)):
        R.append(('testa', (x, -.0242, z), (x * 1.04, -.0272 - h, z + (.002 if h > .015 else -.001)), r, (0, 0, -.0036 if h > .015 else 0), sc))
    for x, a, h, r, sc in ((.0024, .1580, .0046, .0022, .8), (.0068, .1565, .0052, .0024, .8), (.0100, .1470, .0150, .0048, .85), (.0124, .1290, .0056, .0040, .55), (.0144, .1140, .0070, .0048, .50), (.0166, .0970, .0092, .0066, .45)):
        R.append(('mandibola', J(x, a, .003), J(x * 1.06, a - (.0026 if h > .012 else .001), -.001 - h), r, (0, 0, -.003 if h > .012 else 0), sc))
    return R
def gengive(T):
    return [('testa', [(x, -.0258, z) for x, z in ((.0, .1665), (.0060, .1655), (.0115, .1590), (.0145, .1420), (.0165, .1250), (.0186, .1060), (.0208, .0820))], .0036), ('mandibola', [J(x, a, .0015) for x, a in ((.0, .1590), (.0056, .1575), (.0098, .1490), (.0122, .1300), (.0142, .1140), (.0168, .0940), (.0188, .0780))], .0032)]
def unghie(G): return Q.unghie_zampe(G, .77, .017)
def rilievo(p, h, te): return Q.rilievo_comune(sys.modules[__name__], p, h, te)

def folto(p, n, W, sk, HD):
    """Pelo lungo e morbido su collo, guance, petto e soprattutto coda; corto sul muso, cortissimo sulle calze nere."""
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); ax = np.abs(h[:, 0]); su = gradino(-.1, .7, n[:, 1]); collo, coda = b('collo1', 'collo2'), b(*[f'coda{i}' for i in range(1, 6)]); tronco = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore'); te = b('testa', 'mandibola'); ore = d2('orecchio'); gambe = d2('avambraccio', 'tibia'); piedi = d2('mano', 'piede', 'ditaA', 'ditaP')
    z = gradino(.062, -.045, h[:, 2]); o = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio']) * [1, 1.2, .8], axis=1); basso = gradino(-.010, -.038, h[:, 1])
    dt = te * gradino(.068, .044, h[:, 2] - .30 * np.maximum(-h[:, 1], 0)) * gradino(.026, .036, o) * (1.6 - .5 * z) * np.maximum(b('mandibola') < .5, gradino(.062, .036, h[:, 2])) * gradino(.75, .35, ore); lt = .012 + .040 * z ** 1.4 + .034 * z * gradino(.034, .052, ax) + .014 * z * basso
    interno = gradino(.35, -.35, n[:, 0] * np.sign(p[:, 0])) * d2('femore', 'omero', 'tibia', 'avambraccio'); inguine = np.exp(-(((np.abs(p[:, 0]) - .025) / .05) ** 2 + ((p[:, 1] - .48) / .06) ** 2 + ((p[:, 2] + .20) / .09) ** 2)) + 1.15 * np.exp(-((p[:, 0] / .050) ** 2 + ((p[:, 1] - .515) / .065) ** 4 + ((p[:, 2] + .435) / .05) ** 4))
    dg = (gambe * (.70 + .5 * gradino(.2, -.6, n[:, 2])) + 1.15 * d2('mano', 'piede') * gradino(.06, .09, p[:, 1])) * gradino(.05, .10, p[:, 1]); den = (1.05 * collo + 1.15 * coda + tronco * (.92 + .10 * su) + dg) * (1 - .85 * interno) * (1 - .9 * np.clip(inguine, 0, 1)) * gradino(.45, .15, te + ore * .6) + dt; den = den * np.maximum(piedi * (p[:, 1] < .065) < .3, 0) * (1 - coda * gradino(-1.060, -1.074, p[:, 2]))
    L = .068 * tronco + .096 * collo + coda * (.074 + .058 * gradino(-.46, -.62, p[:, 2])) * (1 - .45 * gradino(-.96, -1.06, p[:, 2])) + te * lt + d2('mano', 'piede') * .018 + gambe * (.014 + .046 * gradino(.21, .38, p[:, 1])) + .016 * b('torace') * gradino(.2, .8, n[:, 2]) + .014 * d2('femore') * gradino(.0, -.7, n[:, 2]); L = L * (1 - .25 * (collo + te * z) * gradino(.45, .85, n[:, 1]))
    den = den * (1 - gradino(.25, .5, b('mandibola')) * gradino(.0, .020, h[:, 2]))
    og = Q.dentro_orecchio(p, n, h, W, sk); den = den * (og < .25) * (1 - te * (1 - np.maximum(gradino(.028, .042, ax) * gradino(.020, -.004, h[:, 1]), gradino(-.045, -.068, h[:, 2]))))
    return den, np.maximum(L, .011), .058 + .05 * collo + .16 * coda + te * (.04 + .09 * z * gradino(.030, .050, ax)) - .018 * (gambe + piedi) + .11 * d2('mano', 'piede') * gradino(.06, .10, p[:, 1]) - .05 * (collo + te) * gradino(.45, .85, n[:, 1]) + .02 * (og > .25)

C = {k: np.array(v) for k, v in dict(rosso=(.610, .292, .128), scuro=(.375, .180, .092), bianco=(.830, .800, .745), nero=(.078, .066, .064), calza=(.118, .100, .094), giallo=(.690, .430, .235), grigio=(.560, .500, .440)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Rosso vivo, sella piu' scura con punte brizzolate, gola petto e punta della coda bianchi, calze e dietro delle orecchie neri."""
    m = sys.modules[__name__]; b, d2 = gruppi(W, sk); h = locale(m, p, HD); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); te = b('testa', 'mandibola'); ore = d2('orecchio'); coda = b(*[f'coda{i}' for i in range(1, 6)]); tr = b('torace', 'dorso', 'lombi', 'bacino'); N1 = RUM.nuvole(p * 9, 3) - .5; N2 = RUM2.nuvole(p * 34, 2) - .5; tinta = lambda c: np.tile(c, (len(p), 1))
    y = p[:, 1] - np.interp(p[:, 2], [-.45, -.2, .2, .36, .50], [.585, .585, .575, .640, .720]) + N1 * .08; col = mescola(tinta(C['rosso']), C['scuro'], gradino(.015, .105, y) * .80); col = mescola(col, C['giallo'], gradino(.03, -.10, y) * .55)
    fia = 1 - .90 * np.clip(d2('femore', 'tibia', 'omero', 'scapola'), 0, 1); col = mescola(col, C['bianco'] * .92, gradino(-.070, -.125, y + .02 * n[:, 1]) * fia * (1 - .5 * coda)); st = RUM.nuvole(p * [52, 20, 20], 2); br = np.clip(b('bacino', 'lombi') + d2('femore') * .8, 0, 1) * gradino(-.09, .02, y); col = mescola(col, C['grigio'], br * gradino(.50, .85, st) * .45)   # brizzolato sui fianchi di dietro
    li_c = p[:, 1] - np.interp(p[:, 2], [.20, .28, .36, .44, .50, .56], [.400, .475, .560, .655, .725, .760]) + N1 * .075 + N2 * .03 + .10 * np.maximum(np.abs(p[:, 0]) - .03, 0); cs = np.clip(b('collo1', 'collo2') + b('torace') * gradino(.20, .30, p[:, 2]) + te, 0, 1) * gradino(.030, -.030, li_c); col = mescola(col, C['bianco'], cs * .96)
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); sale = .5 * gradino(.0, .9, n[:, 2]); col = mescola(col, C['rosso'] * .86, np.clip(zam * 1.2, 0, 1) * .7); fi = RUM.nuvole(p * [150, 45, 150], 2)[:, None]; fo = RUM2.nuvole(p * [60, 14, 60], 3)[:, None]; calza = C['calza'] * (.62 + .85 * fi) * (.80 + .45 * fo) * (.92 + .22 * np.abs(n[:, :1])) + C['scuro'] * (.13 * gradino(.52, .85, fi) + .07 * gradino(.05, .20, p[:, 1:2])); col = mescola(col, calza, np.clip(zam * 1.3, 0, 1) * gradino(.30, .17, p[:, 1] - .13 * sale + N1 * .07 + N2 * .03) * .97)
    so = coda * gradino(-.2, .6, n[:, 1] + .3 * n[:, 2]); col = mescola(col, C['scuro'] * .9, so * .55); col = mescola(col, C['giallo'], coda * gradino(.1, -.6, n[:, 1]) * .55); col = mescola(col, C['nero'], coda * gradino(.44, .74, RUM.nuvole(p * [46, 16, 16], 2)) * .34 * gradino(-.46, -.56, p[:, 2])); col = mescola(col, C['nero'], np.exp(-(((p[:, 2] + .575) / .030) ** 2)) * coda * gradino(.45, .9, n[:, 1]) * .6)
    col = mescola(col, C['bianco'], coda * gradino(-.915, -.960, p[:, 2] + N1 * .10 + N2 * .03) * .97)
    # testa: rosso sopra, labbro guance e gola bianchi, riga scura dall'occhio al naso
    f = mescola(tinta(C['rosso'] * 1.02), C['scuro'], gradino(.014, .038, h[:, 1] + N2 * .02) * .45); f = mescola(f, C['giallo'], gradino(.018, .034, ax) * gradino(.050, .020, h[:, 2]) * .30); li = h[:, 1] + .012 - .055 * np.maximum(h[:, 2] - .07, 0) + .20 * np.clip(.030 - h[:, 2], 0, .14) + N2 * .010 + N1 * .012; f = mescola(f, C['bianco'], gradino(.004, -.007, li) * .97)
    lac = np.exp(-(((h[:, 1] - np.interp(h[:, 2], [.066, .10, .140], [.004, -.0035, -.0085])) / .0052) ** 2)) * gradino(.064, .076, h[:, 2]) * gradino(.148, .118, h[:, 2] + N2 * .02) * gradino(.006, .012, ax); f = mescola(f, C['scuro'] * .45, np.clip(lac, 0, 1) * .78)
    cig = np.exp(-(((ax - .020) / .008) ** 2 + ((h[:, 1] - .034) / .006) ** 2 + ((h[:, 2] - .048) / .016) ** 2)); f = mescola(f, C['giallo'] * 1.1, cig * .5); f = mescola(f, C['nero'], Q.contorno_occhio(TESTA, hs)); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); t_or = ((hs - OR_A) @ (OR_B - OR_A)) / ((OR_B - OR_A) @ (OR_B - OR_A)); eo = mescola(tinta(C['nero']), C['rosso'], gradino(.40, .10, t_or + N2 * .15) * .92); eo = mescola(eo, C['bianco'] * [.92, .86, .78] * (.74 + .34 * RUM.nuvole(p * [200, 60, 200], 2)[:, None]), dentro * (.95 - .50 * gradino(.32, .05, t_or))); col = mescola(col, eo, np.clip(ore * 1.1, 0, 1))
    md = b('mandibola'); col = col * (1 - (.22 * md + .20 * md * gradino(-.3, -.8, n[:, 1])))[:, None]; col = mescola(col, C['nero'], np.clip(tr + b('collo1', 'collo2'), 0, 1) * gradino(-.02, .08, y) * gradino(.46, .82, st) * .30)
    io = np.linalg.norm(hs - TESTA['occhio'], axis=1); con = (.80 * (1 - .15 * te - .5 * ore) * (1 - .7 * te * gradino(.034, .018, io)))[:, None]; col = col * (1.06 + con * (A[:, None] - .60)) * (1 + N1[:, None] * .18) * (1 + N2[:, None] * .14)
    return Q.finiture_vere(m, col, .80 + .12 * A, np.ones(len(p)), p, n, h, W, sk, HD, C['nero'])
def colora_pezzo(k, p, n, c):
    if k == 1: return Q.occhio_dipinto(p, c, (.80, .47, .13), (.36, .15, .035), (.105, .33))   # pupilla a fessura
    if k == 5: return Q.palpebra_dipinta(p, c, C['rosso'] * .80 + C['scuro'] * .12, sys.modules[__name__])
    return Q.pezzo_comune(k, p, n, c)

def animazioni_proprie(r, F0, k, chiavi):
    """La volpe porta la coda bassa, cammina su una riga sola, morde due volte di scatto e caccia con il tuffo ad arco."""
    s, c, pi2 = np.sin, np.cos, 2 * np.pi; F0.update(codab=-20, coda=(-1, 0), collo1=(8, 0, 0), collo2=(3, 0, 0), testa=(-9, 0, 0)); PIEDI = {z: F0[z] for z in ('As', 'Ad', 'Ps', 'Pd')}; via = lambda n: r[n][1]
    def coda(q, giu=0., molla=1.):
        v = np.array(q.get('coda', (0, 0)), float); q['coda'] = (v[0] * molla, v[1] * .45 * (1 - q.get('att', 0.)) - .8 * q.get('att', 0.));   # distesa: la coda e' grossa quanto il tronco e resta in linea, se no lo solleva da terra
        q['codab'] = q.get('codab', 0.) + giu; return q
    f_, ca, co = via('fermo'), via('cammina'), via('corre')
    def fermo(t):
        w = pi2 * t / 4; b = s(w * 2); g = gradino(.7, .9, t) * (1 - gradino(2.2, 2.5, t)); g2 = gradino(2.5, 2.7, t) * (1 - gradino(3.4, 3.7, t)); sc = lambda a: np.exp(-((t - a) / .07) ** 2)
        return {**f_(t), **dict(collo1=(8 + 1.2 * b, 6 * g - 4 * g2, 0), collo2=(3 - 1.2 * b, 8 * g - 6 * g2, 0), testa=(-9 + .8 * b, 11 * g - 8 * g2, 6 * g - 3 * g2), codab=-20 + 1.2 * b, coda=(-1 + .6 * b, 3.5 * s(w + .6)), orecchie=(0, 0), orecchio_s=(-4 * g2, -26 * g2 - 16 * sc(1.6), 6 * g2), orecchio_d=(-4 * g, -24 * g - 16 * sc(3.0), 6 * g))}
    def cammina(t):
        q = ca(t); w = pi2 * t / r['cammina'][0]
        for z in ('As', 'Ad', 'Ps', 'Pd'): v = q[z]; q[z] = (-.026 * k, *v[1:])   # orme quasi in fila
        q.update(collo1=(24 + 2 * s(2 * w + 2), 0, 0), testa=(-28 - 1.5 * s(2 * w + 2.6), 0, 0), codab=-9, coda=(1 + 1.2 * s(2 * w), 3.2 * s(w + 1)), bocca=.03); return q
    def corre(t):
        q = co(t); w = pi2 * t / r['corre'][0]; q['pos'] = np.array(q['pos'], float) - V(0, .016 * k, 0)
        for z in ('As', 'Ad'): v = q[z]; q[z] = (*v[:2], v[2] - .030 * k, *v[3:])   # zampe piu' corte del lupo: toccano un poco piu' indietro
        q.update(codab=-2 + 4 * s(w), coda=(2.5 + 3.5 * s(w - 1.2), 2 * s(w)), bocca=.26 + .05 * s(w - .5), labbro=2, naso=.1); return q
    r['fermo'] = (4., fermo, True); r['cammina'] = (r['cammina'][0], cammina, True); r['corre'] = (r['corre'][0], corre, True)
    # caduta e rialzo: il corpo si ribalta attorno alle zampe distese e a rialzarsi le ripunta di lato. Cosi' ginocchia e gomiti non si chiudono mai sotto la pancia (la coscia ripiegata sembrava un prosciutto)
    fine = r['morte'][1](9.); dolore = dict(labbro=17, naso=.7, ciglio=1.25, occhi=.74, orecchie=(-44, 14)); molle = {z: fine[z] for z in ('rot', 'lombi', 'collo1', 'collo2', 'testa', 'coda', 'As', 'Ad', 'Ps', 'Pd', 'orecchie')}; giace = dict(att=1., terra=1., dentro_d=.03 * k)
    su_piede = lambda x, zs, zd, a=0., p=0.: dict(As=(x, .002, zs[0], a, 0), Ad=(-x, .002, zd[0], a, 0), Ps=(x, .002, zs[1], p, 0), Pd=(-x, .002, zd[1], p, 0))
    def corri(tappe, passa):   # passa {inizio del tratto: come}: 'i' accelera, 'l' costante, 'f' rallenta. Senza, ogni tappa si fermerebbe un istante e la caduta andrebbe a scatti
        def f(t):
            for (a, _), (b, _) in zip(tappe, tappe[1:]):
                if a in passa and a < t < b: u = (t - a) / (b - a); u = {'i': u * u, 'l': u, 'f': 1 - (1 - u) ** 2}[passa[a]]; t = a + (b - a) * (.5 - np.sin(np.arcsin(1 - 2 * u) / 3)); break
            return chiavi(tappe, t)
        return f
    ribalta = dict(pos=(-.205, -.165, 0), rot=(2, -2, 44), lombi=(2, 0, 0), collo1=(16, -4, -6), collo2=(6, 0, -4), testa=(-10, -4, -8), bocca=.12, codab=-10, coda=(4, 4), att=.45, dentro_d=.015 * k, **su_piede(0, (.06 * k, .05 * k), (.0, -.17 * k), 10, 6))
    quasi = dict(pos=(-.268, -.310, 0), rot=(2, -1, 66), collo1=(14, 0, -3), collo2=(6, 2, -2), testa=(-10, -5, -4), att=.80, dentro_d=.025 * k, coda=(6, 7), codab=-5, **su_piede(0, (.10 * k, .08 * k), (.04 * k, -.15 * k), 12, 8))
    tocca = dict(pos=(-.300, -.430, 0), rot=(2, 0, 82), lombi=(3, 0, 0), collo1=(12, 4, 0), collo2=(5, 5, 0), testa=(-9, -6, 0), bocca=.10, labbro=3, naso=.15, ciglio=.6, occhi=.6, orecchie=(-26, 4), testa_terra=.7, codab=0, coda=(8, 10), As=(0, .035, .13 * k, 14, 20), Ad=(0, .02, .20 * k, 10, 24), Ps=(0, .035, .08 * k, 6, 16), Pd=(0, .02, .02 * k, 4, 18), **giace)
    morte = [(0, F0), (.13, dict(pos=(.02 * k, -.05 * k, -.05 * k), rot=(-3, 3, -5), torace=(1, -4, 3), collo1=(15, -10, 0), collo2=(5, -11, -3), testa=(-6, -12, -13), bocca=.16, **dolore)),
             (.36, dict(pos=(-.05, -.115, .01), rot=(6, 0, 12), torace=(0, 0, 0), lombi=(2, 0, 0), collo1=(24, 0, 0), collo2=(10, 0, 0), testa=(-10, 0, 4), bocca=.24, occhi=.55, labbro=10, naso=.3)), (.54, dict(**ribalta, occhi=.6, labbro=5, naso=.1)), (.64, quasi), (.74, dict(tocca, bocca=.14)), (.88, dict(tocca, rot=(2, 0, 88), testa_terra=1., bocca=.08, occhi=.75, labbro=0, naso=0)), (1.10, {**fine, 'bocca': .05, 'occhi': .92, 'testa_terra': 1.}), (1.6, {**fine, 'testa_terra': 1.})]
    r['morte'] = (1.6, corri(morte, {.36: 'i', .54: 'l', .64: 'l'}), False)
    giu = [(0, F0), (.09, dict(pos=(-.05 * k, -.05 * k, -.03 * k), rot=(2, -4, 12), collo1=(15, -10, 0), testa=(-6, -12, -12), bocca=.12, **dolore)), (.19, ribalta), (.27, quasi), (.35, tocca), (.48, {**molle, **giace, 'testa_terra': 1., 'bocca': .05, 'occhi': .85, 'labbro': 0, 'naso': 0}), (.62, dict(occhi=.80, bocca=.04)),
           (.80, dict(rot=(2, 0, 84), collo1=(16, 9, -14), collo2=(8, 8, -16), testa=(-14, 4, -20), testa_terra=0., bocca=.06, labbro=3, naso=.5, ciglio=1.1, occhi=.35, orecchie=(-20, 0), As=(0, .06, .12 * k, 20, 24), Ad=(0, .02, .20 * k, 12, 24), Ps=(0, .05, .10 * k, 10, 16), Pd=(0, .02, .02 * k, 8, 18))),
           (.95, dict(rot=(2, 0, 70), pos=(-.290, -.410, 0), collo1=(20, 8, -17), collo2=(8, 6, -17), testa=(-16, 2, -22), occhi=.2, As=(0, .04, .10 * k, 10, 10), Ad=(0, .02, .14 * k, 6, 10), Ps=(0, .04, .08 * k, 6, 8), Pd=(0, .02, -.10 * k, 4, 8))),
           (1.08, dict(pos=(-.250, -.315, -.005), rot=(1, 0, 56), att=.75, terra=0., collo1=(20, 6, -13), collo2=(7, 4, -12), testa=(-17, 1, -18), **su_piede(0, (.08 * k, .08 * k), (.03 * k, -.20 * k), 2, 0))),
           (1.18, dict(pos=(-.185, -.205, -.01), rot=(-1, 0, 38), dentro_d=0., lombi=(3, 0, 0), collo1=(20, 4, -10), collo2=(6, 3, -8), testa=(-18, 0, -14), bocca=.08, att=.40, coda=(8, 4), codab=-6, **su_piede(0, (.06 * k, .06 * k), (.0, -.20 * k), -6, -4))),
           (1.25, dict(pos=(-.135, -.160, -.01), rot=(-1, 0, 27), att=.25, As=(0, .040, .05 * k, 14, 16), Pd=(0, .035, -.10 * k, 16, 14))), (1.31, dict(pos=(-.098, -.132, -.01), rot=(-2, 0, 19), att=.12, As=PIEDI['As'], Pd=PIEDI['Pd'], Ad=(0, .022, -.02 * k, 8, 10), Ps=(0, .030, .01 * k, 16, 14))),
           (1.38, dict(pos=(-.055, -.105, -.01), rot=(-2, 0, 12), att=0., collo1=(18, 0, -4), collo2=(4, 0, 0), testa=(-16, 0, -4), labbro=9, codab=-14, coda=(4, 2), **PIEDI)), (1.52, dict(pos=(0, -.055, .01 * k), rot=(-2, 0, 1), lombi=(2, 0, 0), collo1=(14, 0, 0), testa=(-14, 0, 0), orecchie=(-26, 4), labbro=8, naso=.4, ciglio=.7, occhi=.1, codab=-16, coda=(2, 0))),
           (1.68, dict(pos=(0, -.030 * k, 0), rot=(0, 0, -3), lombi=(0, 0, 0), torace=(0, 0, 4), testa=(-10, 0, 9))), (1.78, dict(rot=(0, 0, 2), torace=(0, 0, -4), testa=(-10, 0, -8))), (1.95, F0)]
    r['caduto'] = (1.95, corri(giu, {.09: 'i', .19: 'l', .27: 'l', .95: 'i', 1.08: 'l', 1.18: 'l', 1.25: 'l', 1.31: 'l', 1.38: 'f'}), False)
    for n in ('colpito', 'morte', 'caduto'): d, f, cic = r[n]; r[n] = (d, (lambda f: lambda t: coda(dict(f(t)), 0., .5))(f), cic)
    rin = dict(labbro=36, naso=1., ciglio=1.25, orecchie=(-68, 20), occhi=.14)
    # morso doppio: acquattata, scatto, un morso, mezzo passo indietro e subito il secondo piu' lungo
    basso = lambda a: dict(As=(0, 0, .035 * k, a, 0), Ad=(0, 0, -.045 * k, a, 0))      # acquattata: il polso cede all'indietro, se no l'avambraccio resta orizzontale come un gradino
    morso = [(0, F0), (.17, dict(pos=(0, -.080 * k, -.075 * k), rot=(4, 0, 0), lombi=(7, 0, 0), collo1=(26, 0, 0), collo2=(-10, 0, 0), testa=(-16, 0, 0), bocca=.40, **rin, codab=-8, coda=(3, 0), sc_s=8, sc_d=8, su_s=.018 * k, su_d=.018 * k, **basso(-24))),
             (.27, dict(pos=(0, -.105 * k, .12 * k), rot=(1, 0, 0), lombi=(-2, 0, 0), collo1=(26, 0, 0), collo2=(8, 0, 0), testa=(-34, 0, 6), bocca=1.32, As=(0, 0, .30 * k, -10, 0), Ad=PIEDI['Ad'], sc_s=-12, sc_d=-4, Ps=(0, 0, -.05 * k, 24, 6), Pd=(0, 0, .04 * k, 20, 5), codab=2, coda=(4, 3))),
             (.32, dict(pos=(0, -.10 * k, .17 * k), bocca=.16, labbro=34, testa=(-18, 0, 10), occhi=.40)), (.41, dict(pos=(0, -.115 * k, .06 * k), rot=(3, 0, 0), lombi=(5, 0, 0), collo1=(24, 0, 0), collo2=(-4, 6, 0), testa=(-16, 6, -6), bocca=.70, labbro=36, occhi=.12, codab=-4)),
             (.50, dict(pos=(0, -.120 * k, .20 * k), rot=(2, 0, 0), lombi=(-2, 0, 0), collo1=(27, 0, 0), collo2=(11, -4, 0), testa=(-36, -4, -8), bocca=1.28, Ad=(0, 0, .16 * k, 4, 0), Ps=(0, 0, -.05 * k, 40, 10), Pd=(0, 0, .04 * k, 36, 8), codab=3)), (.55, dict(pos=(0, -.115 * k, .23 * k), bocca=.18, labbro=34, testa=(-19, 0, -12), occhi=.45)),
             (.62, dict(testa=(-15, 14, 8), collo2=(12, 6, 0), pos=(0, -.12 * k, .18 * k), coda=(4, -4))), (.74, dict(pos=(0, -.05 * k, .09 * k), rot=(0, 0, 0), lombi=(0, 0, 0), testa=(-12, 0, 0), collo1=(14, 0, 0), collo2=(4, 0, 0), As=PIEDI['As'], Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], bocca=.16, labbro=8, naso=.3, ciglio=.4, occhi=0, orecchie=(-14, 2), codab=-12, coda=(1, 0), sc_s=-2, sc_d=0, su_s=0, su_d=0)), (.90, F0)]
    r['attacca1'] = (.90, lambda t: chiavi(morso, t), False)
    # tuffo ad arco: ascolta e si carica, vola alta, si piega in cima e scende a muso in giu' con le zampe davanti unite
    v = .60 * k; I = lambda z, y=0., a=0., b=0., x=0.: (x * k, y * k, z, a, b); un = .014
    tuffo = [(0, F0), (.20, dict(pos=(0, -.075 * k, -.045 * k), rot=(3, 0, 0), **basso(-18), lombi=(7, 0, 0), collo1=(4, 0, 0), collo2=(2, 0, 0), testa=(6, 0, 12), orecchie=(10, -6), ciglio=.5, bocca=0, codab=-10, coda=(0, 5), sc_s=8, sc_d=8, su_s=.018 * k, su_d=.018 * k)),
             (.34, dict(pos=(0, -.135 * k, -.085 * k), rot=(3, 0, 0), **basso(-32), lombi=(10, 0, 0), collo1=(14, 0, 0), testa=(-2, 0, -8), codab=-4, coda=(3, -4))), (.44, dict(pos=(0, .02 * k, .10 * k), rot=(-34, 0, 0), lombi=(-6, 0, 0), dorso=(-4, 0, 0), collo1=(20, 0, 0), collo2=(10, 0, 0), testa=(4, 0, 0), As=I(.22 * k, .50, 60, 66, un), Ad=I(.16 * k, .46, 66, 68, un), Ps=I(-.05 * k, 0, 58, 24), Pd=I(.04 * k, 0, 58, 24), sc_s=-22, sc_d=-18, su_s=0, su_d=0, codab=-6, coda=(-2, 0), orecchie=(-6, 0))),
             (.60, dict(pos=(0, .46 * k, .32 * k), rot=(4, 0, 0), lombi=(12, 0, 0), dorso=(12, 0, 0), torace=(8, 0, 0), collo1=(25, 0, 0), collo2=(12, 0, 0), testa=(-10, 0, 0), bocca=.10, As=I(.45 * k, .27, 30, 50, un), Ad=I(.38 * k, .23, 34, 52, un), Ps=I(.02 * k, .50, 70, 110), Pd=I(.08 * k, .47, 68, 108), sc_s=-12, sc_d=-10, codab=4, coda=(4, 0), **{**rin, 'labbro': 16})),
             (.73, dict(pos=(0, .47 * k, .46 * k), rot=(33, 0, 0), lombi=(8, 0, 0), dorso=(6, 0, 0), torace=(2, 0, 0), collo1=(16, 0, 0), collo2=(4, 0, 0), testa=(-32, 0, 0), bocca=.42, labbro=30, As=I(v + .07 * k, .085, 2, 10, un), Ad=I(v + .01 * k, .05, 4, 10, un), Ps=I(.10 * k, .82, 66, 90), Pd=I(.16 * k, .78, 62, 88), sc_s=-14, sc_d=-12, codab=14, coda=(6, 0))),
             (.80, dict(pos=(0, .27 * k, v - .05 * k), rot=(31, 0, 0), collo1=(24, 0, 0), collo2=(10, 0, 0), As=I(v + .10 * k, 0, -4, 0, un), Ad=I(v + .04 * k, 0, -2, 0, un), Ps=I(.22 * k, .62, 56, 70), Pd=I(.28 * k, .57, 52, 68), testa=(-24, 0, 4), bocca=.50, sc_s=-6, sc_d=-4, su_s=.02 * k, su_d=.02 * k)),
             (.87, dict(pos=(0, .05 * k, v - .02 * k), rot=(18, 0, 0), lombi=(9, 0, 0), dorso=(5, 0, 0), collo1=(34, 0, 0), collo2=(20, 0, 0), testa=(-14, 0, 8), bocca=.08, labbro=18, occhi=.45, Ps=I(v - .20 * k, .22, 40, 44), Pd=I(v - .12 * k, .18, 36, 40), codab=6, coda=(3, 0))), (.96, dict(pos=(0, -.13 * k, v - .04 * k), rot=(6, 0, 0), lombi=(8, 0, 0), dorso=(3, 0, 0), torace=(0, 0, 0), collo1=(40, 0, 0), collo2=(24, 6, 0), testa=(-18, 12, -8), Ps=I(v - .07 * k), Pd=I(v + .03 * k), codab=-4)), (1.05, dict(testa=(-18, -12, 8), collo2=(22, -6, 0), pos=(0, -.12 * k, v - .05 * k), coda=(2, 4))),
             (1.21, dict(pos=(0, -.065 * k, .43 * k), rot=(1, 0, 0), lombi=(3, 0, 0), dorso=(0, 0, 0), testa=(-12, 0, 0), collo1=(18, 0, 0), collo2=(5, 0, 0), bocca=.14, As=(0, 0, .33 * k, 0, 0), Pd=(0, 0, .34 * k, 0, 0), sc_s=0, sc_d=-6, su_s=0, su_d=.01 * k, orecchie=(-20, 4), labbro=10, naso=.4, ciglio=.6, occhi=.08, codab=-10, coda=(1, 2))),
             (1.37, dict(pos=(0, -.055 * k, .155 * k), rot=(0, 0, 0), lombi=(1, 0, 0), testa=(-11, 0, 0), collo1=(13, 0, 0), collo2=(4, 0, 0), Ad=PIEDI['Ad'], Ps=PIEDI['Ps'], sc_s=-6, sc_d=0, su_d=0, orecchie=(-10, 2), labbro=4, naso=.2, ciglio=.3, occhi=0, codab=-15, coda=(0, -1))), (1.52, dict(pos=(0, -.028 * k, .035 * k), lombi=(0, 0, 0), collo1=(9, 0, 0), collo2=(3, 0, 0), testa=(-9, 0, 0), orecchie=(-3, 0), labbro=0, naso=0, ciglio=.1, codab=-19, coda=(-1, 0), **PIEDI)), (1.70, F0)]
    r['attacca2'] = (1.70, lambda t: chiavi(tuffo, t), False)
    # verso: tre guaiti secchi con tutto il corpo, l'ultimo lungo e roco; poi tende le orecchie e ascolta la risposta
    gua = [(0, F0), (.20, dict(pos=(0, -.055 * k, -.035 * k), rot=(3, 0, 0), lombi=(3, 0, 0), collo1=(20, 0, 0), collo2=(8, 0, 0), testa=(-14, 0, 0), bocca=.04, orecchie=(-34, 10), ciglio=.5, occhi=.10, codab=-16, sc_s=6, sc_d=6, su_s=.012 * k, su_d=.012 * k)),
           (.31, dict(pos=(0, -.028 * k, .035 * k), rot=(-1, 0, 0), lombi=(-1, 0, 0), torace=(-2, 0, 0), collo1=(-6, 0, 0), collo2=(-8, 0, 0), testa=(-16, 0, 0), bocca=.50, labbro=14, naso=.45, occhi=.35, orecchie=(-44, 14), codab=-7, coda=(3, 0), sc_s=-4, sc_d=-4, su_s=0, su_d=0)),
           (.45, dict(pos=(0, -.045 * k, .005 * k), rot=(1, 0, 0), collo1=(8, 0, 0), collo2=(2, 0, 0), testa=(-14, 0, 0), bocca=.10, labbro=5, codab=-13)), (.56, dict(pos=(0, -.028 * k, .038 * k), rot=(-1, 0, 0), collo1=(-7, 3, 0), collo2=(-9, 3, 0), testa=(-17, 2, 3), bocca=.56, labbro=15, codab=-6)),
           (.72, dict(pos=(0, -.055 * k, -.010 * k), rot=(2, 0, 0), collo1=(12, 0, 0), collo2=(4, 0, 0), testa=(-14, 0, 0), bocca=.08, labbro=4, codab=-14)), (.90, dict(pos=(0, -.040 * k, .030 * k), rot=(-1, 0, 0), lombi=(-1, 0, 0), torace=(-3, 0, 0), collo1=(-20, -3, 0), collo2=(-12, -3, 0), testa=(-18, -2, -3), bocca=.68, labbro=18, naso=.6, occhi=.55, orecchie=(-48, 16), codab=-3, coda=(4, 2))),
           (1.02, dict(testa=(-20, -1, -2), bocca=.58)), (1.14, dict(testa=(-18, 1, 1), bocca=.68)), (1.26, dict(testa=(-20, 2, 2), bocca=.58)), (1.38, dict(testa=(-18, 0, 0), bocca=.62, coda=(4, -2))), (1.58, dict(pos=(0, -.024 * k, .010 * k), rot=(0, 0, 0), lombi=(0, 0, 0), torace=(0, 0, 0), collo1=(4, 0, 0), collo2=(0, 0, 0), testa=(-10, 0, 0), bocca=.10, labbro=2, naso=0, ciglio=.1, occhi=0, orecchie=(-10, 2), codab=-16, coda=(0, 0), sc_s=0, sc_d=0)),
           (1.82, dict(collo1=(2, 6, 0), collo2=(0, 6, 0), testa=(-6, 6, 10), bocca=.03, labbro=0, orecchie=(10, -8))), (2.15, dict(testa=(-6, 7, 11), orecchio_s=(0, -16, 0))), (2.60, {**F0, 'orecchio_s': (0, 0, 0)})]
    r['ululato'] = (2.6, lambda t: chiavi(gua, t), False)
    # secondo fermo: sente un topo sotto terra; piega la testa da una parte e dall'altra, un orecchio alla volta, poi annusa
    asc = [(0, F0), (.35, dict(collo1=(2, 0, 0), collo2=(0, 0, 0), testa=(4, 0, 0), orecchie=(10, -8), pos=(0, -.012 * k, .02 * k))), (.75, dict(testa=(7, 4, 24), collo2=(4, 4, 5), orecchio_s=(0, -22, 0))), (1.45, dict(testa=(8, 5, 25), orecchio_s=(0, -4, 0), orecchio_d=(0, -18, 0), codab=-16, coda=(-1, 5))), (1.75, dict(testa=(7, -5, -24), collo2=(4, -5, -5), orecchio_d=(0, -2, 0))), (2.45, dict(testa=(9, -6, -26), orecchio_s=(0, -20, 0), codab=-14, coda=(0, -5))), (2.52, dict(occhi=1.)), (2.62, dict(occhi=0)),
           (3.15, dict(pos=(0, -.100 * k, .03 * k), rot=(9, 0, 0), dorso=(4, 0, 0), collo1=(52, 0, 0), collo2=(30, 0, 0), testa=(-22, 4, 0), orecchio_s=(0, 0, 0), sc_s=6, sc_d=8, su_s=.028 * k, su_d=.028 * k, orecchie=(4, -2), codab=-10, coda=(1, 3))), (3.35, dict(naso=.4, testa=(-17, 3, 3))), (3.55, dict(naso=0, testa=(-22, -4, 0), collo1=(54, -4, 0))), (3.75, dict(naso=.4, testa=(-16, -6, -3))), (3.95, dict(naso=0, testa=(-21, -2, 0))),
           (4.40, dict(pos=(0, -.012 * k, 0), rot=(0, 0, 0), dorso=(0, 0, 0), collo1=(3, -10, 0), collo2=(0, -10, 0), testa=(-4, -14, -4), orecchie=(6, -4), sc_s=-2, sc_d=2, su_s=0, su_d=0, codab=-17, coda=(-1, -3))), (4.95, dict(testa=(-4, -15, -5), orecchio_d=(0, -20, 0))), (5.60, F0)]
    r['fermo2'] = (5.6, lambda t: chiavi(asc, t), False)

if __name__ == '__main__': Q.crea(sys.modules[__name__])
