"""Volpe Rossa. Ricrea tutto da zero: python3 art/sorgenti/mostri/volpe.py
Modellata alla scala del lupo e scritta a misura vera (garrese 0,42 m)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q
from quadrupedi import Testa, bocca_giu, locale, mescola, gruppi, finiture, RUM, RUM2
from lupo import zampa

NOME = 'volpe'; SCALA_FINALE = .54; ULULA = False; FIANCO = .115
ANDATURE = dict(passo=1.25, corsa=6.6, Tp=.82, Tc=.42)
G = dict(bacino=(0, .655, -.35), lombi=(0, .670, -.16), dorso=(0, .665, .05), torace=(0, .655, .20), collo1=(0, .655, .30), collo2=(0, .735, .405), testa=(0, .825, .49),
         coda1=(0, .650, -.45), coda2=(0, .600, -.58), coda3=(0, .525, -.72), coda4=(0, .455, -.86), coda5=(0, .410, -.99), codaF=(0, .385, -1.12),
         scapola=(.045, .72, .19), omero=(.075, .545, .325), avambraccio=(.080, .425, .205), mano=(.070, .175, .222), ditaA=(.070, .046, .250), puntaA=(.070, .012, .318),
         femore=(.058, .60, -.36), tibia=(.085, .425, -.255), piede=(.073, .225, -.455), ditaP=(.073, .046, -.415), puntaP=(.073, .012, -.35))
TESTA = dict(incl=.22, scala=1.06, occhio=(.0370, .016, .066), r_occhio=.0125, sguardo=(.78, .16, .60), bocca=(0, -.030, .042), apertura=.28, sotto=.009, largo_bocca=.026, bocca_fine=.205, naso_z=.225, naso_zona=(.2065, -.016, .05), taglio=.38, orecchio=(.044, .04, -.034))

def corpo(F, g):
    F.tubo([('torace', (0, .535, .325), (.056, .080)), ('torace', (0, .575, .23), (.088, .138)), ('dorso', (0, .585, .10), (.100, .140)), ('dorso', (0, .600, -.04), (.096, .122)), ('lombi', (0, .625, -.17), (.082, .098)), ('bacino', (0, .635, -.29), (.080, .092)), ('bacino', (0, .620, -.41), (.055, .070))], .04)
    F.tubo([('torace', (0, .605, .23), (.088, .125)), ('collo1', (0, .655, .33), (.092, .122)), ('collo2', (0, .735, .42), (.086, .108)), ('collo2', (0, .805, .485), (.072, .082)), ('testa', (0, .835, .52), (.058, .060))], .05)
    F.tubo([('torace', (0, .530, .325), (.050, .052)), ('collo1', (0, .60, .395), (.060, .056)), ('collo2', (0, .69, .475), (.056, .052)), ('collo2', (0, .765, .525), (.042, .036))], .05)
    F.tubo([('scapola_s', (.050, .672, .180), (.026, .050)), ('scapola_s', (.074, .615, .250), (.036, .066)), ('omero_s', (.082, .55, .295), (.038, .066)), ('omero_s', (.084, .480, .240), (.034, .056)), ('avambraccio_s', (.081, .415, .207), (.028, .038)),
            ('avambraccio_s', (.076, .32, .213), (.0215, .027)), ('avambraccio_s', (.071, .22, .220), (.0165, .0190)), ('mano_s', (.070, .175, .223), (.0190, .0210)), ('mano_s', (.070, .12, .232), (.0165, .0165)), ('ditaA_s', (.070, .052, .248), (.0215, .0175))], .03)
    F.uovo('mano_s', (.070, .150, .204), (.008, .010, .008), .010); zampa(F, g, True, .90)
    F.tubo([('femore_s', (.042, .645, -.335), (.040, .092)), ('femore_s', (.068, .550, -.325), (.047, .098)), ('femore_s', (.085, .455, -.280), (.037, .058)), ('tibia_s', (.084, .385, -.312), (.028, .042)), ('tibia_s', (.079, .315, -.378), (.021, .029)), ('tibia_s', (.074, .255, -.440), (.0150, .0195)),
            ('piede_s', (.073, .220, -.455), (.0170, .0220)), ('piede_s', (.073, .140, -.436), (.0150, .0175)), ('ditaP_s', (.073, .052, -.416), (.0200, .0170))], .04)
    F.tubo([('femore_s', (.050, .605, -.415), (.030, .044)), ('femore_s', (.068, .495, -.395), (.028, .046)), ('tibia_s', (.075, .39, -.385), (.017, .027)), ('tibia_s', (.073, .262, -.472), (.007, .008))], .035); zampa(F, g, False, .86)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.036, .066, .092, .098, .076, .010]
    F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .035)

def testa(F, H, D):
    t = Testa(sys.modules[__name__], F, H, D); f, u, J, M = t.f, t.u, t.J, 'mandibola'
    u((0, .000, -.005), (.064, .050, .078), .03); f((0, .016, .015), (0, .004, .085), (.044, .032), (.026, .022), .03); f((.044, -.012, .010), (.036, -.014, .070), (.024, .032), (.014, .017), .025)
    f((.038, -.026, -.030), (.062, -.034, .004), (.034, .046), (.022, .028), .03)                                   # guance larghe di pelo
    f((0, -.006, .070), (0, -.012, .200), (.0300, .0270), (.0150, .0140), .022); f((.012, -.020, .080), (.0070, -.021, .200), (.0150, .0115), (.0095, .0085), .010); f((0, .010, .06), (0, .001, .200), (.010, .010), (.0095, .008), .012)
    f((.014, .031, .046), (.038, .030, .060), (.013, .009), (.013, .009), .010); u((0, -.004, .214), (.0125, .0110, .0110), .005); u((.0068, -.0045, .226), (.0034, .0034, .006), .002, -1)
    f((.036, -.030, .010), J(.024, .04), (.013, .026), (.011, .015), .02, o=M); f(J(.021, .035), J(.0060, .150), (.0105, .0130), (.0075, .0085), .010, o=M); f(J(0, .03, .003), J(0, .150, .001), (.019, .009), (.0095, .0075), .012, o=M)
    t.occhio(taglio=.50); t.orecchio((.043, .034, -.030), (.068, .146, -.034), (.043, .038, .023, .0030), (.021, .0155, .0085, .0028))

PELO = dict(sottile=.0036, lungo=.034, largo=.30, rilievo=.9); LARGO = .17; ALTO = .27; MUSO = .33
def denti(T):
    R = []
    for x, z, h, r in ((.0105, .186, .021, .0040), (.0035, .203, .006, .0020), (.0150, .150, .008, .0026), (.0185, .120, .010, .0030), (.0225, .095, .010, .0032)): R.append(('testa', (x, -.0265, z), (x * 1.02, -.028 - h, z + .001), r, (0, 0, .004 if h > .02 else 0)))
    for x, a, h, r in ((.0070, .146, .018, .0037), (.0125, .115, .007, .0026), (.0170, .085, .010, .0032)): R.append(('mandibola', J_(x, a, -.004), J_(x * 1.05, a + .001, -.006 - h), r, (0, 0, .003 if h > .015 else 0)))
    return R
J_ = lambda x, a, g=0: bocca_giu(TESTA, x, a, g)
TESTA.update(lingua=[J_(0, .01, -.002), J_(0, .05, -.007), J_(0, .09, -.007), J_(0, .12, -.004), J_(0, .142, -.002)], largo_lingua=.0095)
def unghie(G): return Q.unghie_zampe(G, .82, .020)

def folto(p, n, W, sk, HD):
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); su = gradino(-.1, .7, n[:, 1]); collo, coda = b('collo1', 'collo2'), b(*[f'coda{i}' for i in range(1, 6)]); tr = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore')
    gu = gradino(.02, -.02, h[:, 2]) * gradino(.030, .050, np.abs(h[:, 0])) * b('testa', 'mandibola') * (h[:, 1] < .02); ga = d2('avambraccio', 'tibia', 'mano', 'piede', 'ditaA', 'ditaP'); den = .9 * collo + 1.1 * coda + tr * (.42 + .35 * su) + 1.3 * gu
    te = b('testa', 'mandibola'); nu = Q.nuca(h, te); do = Q.dentro_orecchio(p, n, h, W, sk) * (h[:, 1] < .12); den = (den + 1.3 * nu) * (ga < .3) * ((te + d2('orecchio') < .45) | (gu > .3) | (nu > .12)) + 1.3 * do * (do > .4)
    return den, np.maximum(.060 * tr + .080 * collo + .140 * coda + te * (.026 + .040 * nu) + .016 * do, .022), .08 + .07 * collo + .14 * coda + .06 * gu + .04 * do

C = {k: np.array(v) for k, v in dict(rosso=(.640, .300, .120), scuro=(.400, .175, .080), bianco=(.850, .815, .760), nero=(.080, .068, .066), giallo=(.720, .420, .200)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Rosso vivo, dorso piu' scuro, gola petto e punta della coda bianchi, calze e orecchie nere."""
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); ax = np.abs(h[:, 0]); te = b('testa', 'mandibola'); ore = d2('orecchio'); coda = b(*[f'coda{i}' for i in range(1, 6)]); N1 = RUM.nuvole(p * 9, 3) - .5; N2 = RUM2.nuvole(p * 34, 2) - .5
    y = p[:, 1] - np.interp(p[:, 2], [-.5, -.2, .2, .40, .55], [.61, .61, .60, .67, .75]) + N1 * .07; col = mescola(np.tile(C['rosso'], (len(p), 1)), C['scuro'], gradino(.02, .11, y) * .85); col = mescola(col, C['giallo'], gradino(.0, -.08, y) * .5); col = mescola(col, C['bianco'], gradino(-.085, -.13, y) * gradino(.2, -.5, n[:, 1]) * .9)
    cs = b('collo1', 'collo2', 'torace') * gradino(.15, .65, n[:, 2] - .3 * n[:, 1] + N2 * .3); col = mescola(col, C['bianco'], cs * .95)
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); col = mescola(col, C['nero'], np.clip(zam * 1.3, 0, 1) * gradino(.33, .22, p[:, 1] + N1 * .12)); col = mescola(col, C['bianco'], coda * gradino(-.97, -1.02, p[:, 2] + N1 * .10)); col = mescola(col, C['nero'], coda * gradino(.55, .75, RUM.nuvole(p * [40, 14, 14], 2)) * .45 * (p[:, 2] > -.97))
    f = mescola(np.tile(C['rosso'] * 1.02, (len(p), 1)), C['scuro'], gradino(.020, .045, h[:, 1]) * .35); f = mescola(f, C['bianco'], gradino(.002, -.014, h[:, 1] - .10 * np.maximum(h[:, 2] - .07, 0) + N2 * .010) * .97); lac = np.exp(-(((ax - .024 + .10 * (h[:, 2] - .10)) / .0045) ** 2 + ((h[:, 1] - .001) / .010) ** 2)) * gradino(.075, .09, h[:, 2]) * gradino(.15, .12, h[:, 2]); f = mescola(f, C['nero'], lac * .7); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); eo = mescola(np.tile(C['nero'], (len(p), 1)), C['rosso'], gradino(.075, .045, h[:, 1]) * .8); col = mescola(col, mescola(eo, np.array([.74, .68, .60]), dentro * .9), np.clip(ore * 1.1, 0, 1))
    col = col * (.62 + .72 * A[:, None]) * (1 + N1[:, None] * .20) * (1 + N2[:, None] * .14); return finiture(sys.modules[__name__], col, .78 + .12 * A, np.ones(len(p)), p, n, h, W, sk, HD, C['nero'])
def colora_pezzo(k, p, n, c): return Q.pezzo_comune(k, p, n, c, ((.86, .56, .12), (.50, .24, .05)))

if __name__ == '__main__': Q.crea(sys.modules[__name__])
