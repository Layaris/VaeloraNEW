"""Orso Bruno. Ricrea tutto da zero: python3 art/sorgenti/mostri/orso.py   (--prova: solo il livello vicino, non compresso)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q, movimento as M
from quadrupedi import mescola, gruppi, RUM, RUM2

NOME = 'orso'
# Giunture del lato sinistro (x, y, z) in metri: gobba a 1,16 m, groppa piu' bassa, pianta intera a terra anche dietro.
G = dict(bacino=(0, .800, -.55), lombi=(0, .840, -.28), dorso=(0, .870, .02), torace=(0, .870, .28), collo1=(0, .860, .46), collo2=(0, .885, .61), testa=(0, .925, .735),
         coda1=(0, .850, -.715), coda2=(0, .822, -.750), coda3=(0, .798, -.770), coda4=(0, .778, -.783), coda5=(0, .760, -.791), codaF=(0, .742, -.796),
         scapola=(.110, 1.000, .26), omero=(.200, .720, .425), avambraccio=(.219, .500, .262), mano=(.202, .150, .330), ditaA=(.200, .056, .405), puntaA=(.200, .016, .505),
         femore=(.142, .760, -.55), tibia=(.224, .450, -.400), piede=(.203, .115, -.640), ditaP=(.202, .052, -.480), puntaP=(.202, .016, -.385),
         pancia=(0, .930, -.10), magro=(.075, .800, -.235), lama=(.135, .900, .245), pelo1=(0, .860, .27), pelo2=(0, .840, -.30))
SM = sys.modules[__name__]; APE = .36   # apertura della bocca scolpita (radianti)
TESTA = dict(muso=(.066, .188), pieghe=((.150, .0020, .082, .0120, .0056, .0100), (.146, -.0120, .080, -.0040, .0050, .0092)), incl=.24, scala=1.70, occhio=(.0400, .0215, .0835), r_occhio=.0090, sguardo=(.60, .10, .79), taglio=.20, bocca=(0, -.040, .060),
             apertura=APE, perno=.005, chiusa=1.03, bocca_fine=.186, largo_bocca=.040, naso_z=.200, orecchio=(.074, .056, -.040), palpebra=.24, palpebra_su=2.35, piega_segue=.35, cipiglio=.16, orecchio_fine=.030)
K = TESTA['scala']; CER = V(0, TESTA['bocca'][1], TESTA['perno']); _c, _s = np.cos(APE), np.sin(APE)
def J(x, a, g=0.):
    """Punto della mandibola: x di lato, a in avanti dalla cerniera, g sotto il filo della bocca."""
    return (x, CER[1] - _s * a - g * _c, CER[2] + _c * a - g * _s)
VUOTI = [((0, -.0505, .082), (0, -.0485, .158), (.0315, .0175), (.0215, .0125)), (J(0, .084, -.004), J(0, .148, -.004), (.0270, .0120), (.0160, .0100))]
CAVO = Forma(); [CAVO.fuso('x', *v) for v in VUOTI]
def in_bocca(h):
    """Distanza (misure della testa) dal vuoto della bocca: sopra e sotto."""
    q = h * V(0, 1, 1) + np.abs(h) * V(1, 0, 0); return np.stack([Forma._dist(q, z[0], z[2]) for z in CAVO.pezzi], 1)
PASSO_DITA = .0285; DITA = tuple(((i - 2) * PASSO_DITA, l) for i, l in enumerate((.76, .93, 1., .97, .84)))   # di lato, quanto avanti: cinque dita quasi in fila

CORTO = .020   # di quanto si accorcia il muso, poco per volta dall'occhio al naso: vale per forma, denti, colori e pesi insieme
_telaio, _locale = Q.telaio_testa, Q.locale
def telaio_testa(m):
    H, D = _telaio(m); return (lambda p: H((p[0], p[1], p[2] - CORTO * np.clip((p[2] - .066) / .110, 0, 1)))), D
def locale(m, p, HD):
    h = _locale(m, p, HD).copy(); z = h[:, 2]; f = .110 - CORTO; h[:, 2] = np.where(z < .066, z, np.where(z < .066 + f, .066 + (z - .066) * .110 / f, z + CORTO)); return h
Q.telaio_testa, Q.locale = telaio_testa, locale

class Largo:
    """Allarga di lato quello che ci si mette dentro: un orso e' una botte."""
    def __init__(s, F, k): s.F, s.k = F, k
    def tubo(s, tratti, k=.03): s.F.tubo([(o, (p[0] * s.k, p[1], p[2]), (r[0] * s.k, r[1])) for o, p, r in tratti], k)
    def fuso(s, o, a, b, ra, rb, k): s.F.fuso(o, (a[0] * s.k, *a[1:]), (b[0] * s.k, *b[1:]), (ra[0] * s.k, ra[1]), (rb[0] * s.k, rb[1]), k)
    def uovo(s, o, c, r, k): s.F.uovo(o, (c[0] * s.k, *c[1:]), (r[0] * s.k, r[1], r[2]), k)

def corpo(F_, g):
    F = Largo(F_, 1.085)
    F.tubo([('torace', (0, .720, .53), (.145, .160)), ('torace', (0, .765, .37), (.222, .255)), ('dorso', (0, .785, .14), (.255, .262)), ('dorso', (0, .785, -.10), (.258, .258)), ('lombi', (0, .785, -.32), (.250, .255)), ('bacino', (0, .785, -.50), (.225, .238)), ('bacino', (0, .765, -.635), (.150, .178))], .06)
    F.tubo([('pancia', (0, .660, .20), (.200, .185)), ('pancia', (0, .628, .02), (.232, .195)), ('pancia', (0, .620, -.18), (.236, .190)), ('pancia', (0, .665, -.38), (.190, .165))], .06)   # pancia che pende
    F.tubo([('collo1', (0, .985, .45), (.100, .085)), ('torace', (0, 1.062, .29), (.125, .090)), ('torace', (0, 1.058, .18), (.120, .085)), ('dorso', (0, .990, .02), (.110, .070))], .10)   # gobba di muscoli sopra le spalle
    F.tubo([('torace', (0, .800, .36), (.210, .240)), ('collo1', (0, .825, .49), (.204, .218)), ('collo2', (0, .868, .63), (.190, .188)), ('testa', (0, .915, .73), (.154, .144))], .08)
    F.tubo([('scapola_s', (.115, .965, .245), (.085, .130)), ('scapola_s', (.178, .845, .335), (.108, .168)), ('omero_s', (.200, .705, .385), (.106, .150)), ('omero_s', (.208, .590, .320), (.094, .124)), ('avambraccio_s', (.209, .475, .268), (.092, .114)), ('avambraccio_s', (.203, .365, .288), (.0800, .0920)), ('avambraccio_s', (.190, .215, .326), (.0540, .0560)),
            ('mano_s', (.186, .145, .335), (.0610, .0600)), ('mano_s', (.185, .090, .365), (.0650, .0470)), ('ditaA_s', (.184, .058, .405), (.0660, .0340))], .06)
    F.fuso('avambraccio_s', (.208, .572, .146), (.203, .430, .205), (.042, .048), (.028, .034), .040)   # gomito
    F.tubo([('femore_s', (.105, .800, -.49), (.110, .200)), ('femore_s', (.180, .660, -.485), (.122, .195)), ('femore_s', (.206, .510, -.435), (.100, .138)), ('tibia_s', (.202, .390, -.470), (.086, .112)), ('tibia_s', (.192, .270, -.555), (.0720, .0900)),
            ('piede_s', (.187, .165, -.620), (.0640, .0740)), ('piede_s', (.187, .090, -.612), (.0610, .0600)), ('piede_s', (.186, .066, -.545), (.0590, .0390)), ('ditaP_s', (.186, .054, -.480), (.0620, .0320))], .07)
    F.uovo('piede_s', (.187, .046, -.640), (.052, .044, .054), .05)   # tallone
    zampa(F_, g, True); zampa(F_, g, False)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.046, .042, .036, .030, .023, .010]; F_.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .04)

def zampa(F, g, davanti):
    """Cinque dita separate su una pianta larga: ogni dito sale alla nocca e scende verso l'unghia."""
    o, d, p = ('ditaA_s', g['ditaA'], g['puntaA']) if davanti else ('ditaP_s', g['ditaP'], g['puntaP']); x, y, z = d; av = p[2] - z
    for dx, l in DITA:
        F.fuso(o, (x + dx * .80, .046, z - .004), (x + dx * 1.04, .040, z + av * .44 * l), .0215, .0195, .014); F.fuso(o, (x + dx * 1.04, .040, z + av * .44 * l), (x + dx * 1.12, .0205, z + av * .80 * l), .0188, .0155, .0060)
    F.uovo(o, (x, .026, z + .004), (.064, .026, .044), .02)

def testa(F, H, D):
    f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, H(a), H(b), tuple(np.array(ra) * K), tuple(np.array(rb) * K), k, op); u = lambda o, c, r, k=.02, op=1, assi=None: F.uovo(o, H(c), tuple(np.array(r) * K), k, op, D(np.eye(3) if assi is None else assi)); T, B = 'testa', 'mandibola'
    u(T, (0, .010, -.022), (.092, .074, .098), .04)                                   # cranio largo e tondo
    f(T, (0, .036, .010), (0, .021, .068), (.064, .043), (.045, .031), .035)             # fronte che scende nel muso
    f(T, (.054, -.020, -.030), (.046, -.026, .050), (.046, .056), (.028, .036), .04)     # ganasce potenti
    f(T, (.062, -.030, -.080), (.073, -.032, -.018), (.056, .066), (.042, .050), .045)   # guancia di pelo
    u(T, (0, -.064, -.045), (.060, .048, .066), .04)                                  # gola piena
    f(T, (0, -.0045, .066), (0, -.0115, .150), (.0520, .0450), (.0425, .0365), .026)     # muso corto e spesso
    f(T, (.0215, -.0300, .076), (.0175, -.0325, .164), (.0262, .0195), (.0215, .0160), .013)
    f(T, (0, .0185, .080), (0, .0145, .166), (.0290, .0215), (.0230, .0145), .018)       # canna larga e piana
    F.tubo([(T, H(p_), (a_ * K, b_ * K)) for p_, a_, b_ in (((.0545, -.0580, .050), .0070, .0120), ((.0525, -.0590, .074), .0078, .0165), ((.0450, -.0530, .102), .0076, .0165), ((.0365, -.0470, .128), .0072, .0150), ((.0305, -.0450, .152), .0070, .0128), ((.0205, -.0385, .172), .0064, .0090))], .014 * K)   # labbro mobile e pendente: a bocca chiusa copre i canini
    u(T, (0, -.0320, .1690), (.0240, .0140, .0145), .012)
    u(T, (0, .0030, .1795), (.0250, .0198, .0155), .0080)                               # naso grande
    u(T, (.0116, -.0010, .1965), (.0060, .0062, .0085), .003, -1); u(T, (.0212, -.0048, .1890), (.0050, .0024, .0090), .003, -1)
    f(B, (.050, -.058, .004), J(.042, .060, .018), (.024, .042), (.0195, .0315), .032); f(B, J(.0385, .050, .018), J(.0155, .148, .0135), (.0180, .0285), (.0135, .0185), .014)
    f(B, J(0, .050, .022), J(0, .148, .0160), (.037, .021), (.0215, .0160), .016); u(B, J(0, .151, .0125), (.0215, .0165, .0135), .010)   # mandibola larga, mento corto sotto il naso
    f(T, *VUOTI[0], .003, -1); f(B, *VUOTI[1], .003, -1)
    o = np.array(TESTA['occhio']); r = TESTA['r_occhio']; l, su, s = Q.assi_occhio(TESTA)
    f(T, (.044, .030, .020), (.036, .032, .058), (.026, .024), (.018, .016), .026)        # tempia
    u(T, tuple(o + s * .012), (.0135, .0105, .012), .012, -1); u(T, tuple(o), (r + .0038,) * 3, .010)
    u(T, tuple(o + su * .0150 - l * .0040 - s * .0050), (.0230, .0070, .0130), .018, 1, np.stack([l, su, s]))   # arcata pesante
    u(T, tuple(o + s * (r + .0030)), (.0118, .0062, .0110), .0015, -1, np.stack([l, su, s]))
    u(T, (0, .0600, .0970), (.0400, .0150, .0280), .036, -1)                            # sella tra fronte e canna
    orecchio(F, H, D)

OR_A, OR_B = np.array([.070, .046, -.036]), np.array([.0910, .0865, -.0430]); OR_L = unita(V(.86, -.22, -.42)); OR_N = unita(np.cross(OR_B - OR_A, OR_L)); OR_N = OR_N if OR_N[2] > 0 else -OR_N
def orecchio(F, H, D):
    """Orecchio piccolo e tondo, spesso, conca bassa davanti."""
    A, B = OR_A, OR_B; L = D(np.array([OR_L]))[0]; q = lambda t, z=0.: H(tuple(A + (B - A) * t + OR_N * z)); T = 'orecchio_s'; prof = [(-.10, .0255, .0225), (.18, .0270, .0178), (.42, .0272, .0148), (.62, .0250, .0124), (.79, .0202, .0104), (.91, .0132, .0088), (.98, .0055, .0060)]
    F.tubo([(T, q(t), (w * K, s * K)) for t, w, s in prof], .018, 5, L)
    tt = np.linspace(.14, .80, 28); w = lambda t: np.interp(t, (.14, .30, .45, .62, .80), (.0162, .0208, .0216, .0180, .0095)) * K; z = lambda t: np.interp(t, (.14, .45, .80), (.0212, .0185, .0135)); s = lambda t: np.interp(t, (.14, .45, .80), (.0165, .0145, .0085)) * K
    for a, b in zip(tt[:-1], tt[1:]): F.fuso(T, q(a, z(a)), q(b, z(b)), (w(a), s(a)), (w(b), s(b)), .004, -1, L)

LARGO, ALTO, MUSO, LENTE, GROSSO = .39, .34, .42, 1.8, 1.2
def scolpisci(m, passo=1.):
    """Come quella comune, ma fitta anche di lato: le zampe dell'orso sono larghe e lontane dal centro."""
    F = Forma(); H, D = Q.telaio_testa(m); m.corpo(F, m.G); m.testa(F, H, D); b = m.G['testa']; f = GROSSO * passo; tz, ty = b[2] - .12, b[1] - .20; pz, pp = m.G['ditaA'][2], m.G['ditaP'][2]
    xs = asse([(0, .125, .0026 * f), (.125, .285, .0028 * f), (.285, LARGO, .006 * f)]); ys = asse([(-.012, .085, .0026 * f), (.085, ty, .0065 * f), (ty, b[1] + ALTO, .0026 * f)])
    zs = asse([(-.94, pp - .06, .007 * f), (pp - .06, pp + .12, .0030 * f), (pp + .12, pz - .04, .008 * f), (pz - .04, pz + .12, .0030 * f), (pz + .12, tz, .005 * f), (tz, b[2] + MUSO, .0024 * f)]); cam = Campo(F.griglia(xs, ys, zs), xs, ys, zs); cam.rete = rete(cam.D, xs, ys, zs); return F, cam

# ---------------------------------------------------------------- denti, unghie
def denti(T):
    """(osso, base, punta, raggio, piega, schiacciamento): incisivi, canini grossi, uno spazio vuoto e molari larghi e bassi."""
    R = []
    for x, z, h, r, sc in ((.0044, .1668, .0072, .0044, .8), (.0130, .1645, .0076, .0046, .8), (.0202, .1588, .0088, .0048, .85), (.0254, .1430, .0200, .0084, .85), (.0284, .1240, .0060, .0066, .6), (.0306, .1100, .0076, .0088, .55), (.0324, .0960, .0074, .0092, .6)):
        R.append(('testa', (x, -.0365, z), (x * 1.04, -.0405 - h, z + (.003 if h > .015 else -.001)), r, (0, 0, -.0048 if h > .015 else 0), sc))
    for x, a, h, r, sc in ((.0041, .1612, .0060, .0040, .8), (.0118, .1594, .0064, .0042, .8), (.0192, .1475, .0185, .0076, .85), (.0232, .1280, .0056, .0062, .6), (.0258, .1140, .0070, .0084, .55), (.0282, .0990, .0068, .0088, .6)):
        R.append(('mandibola', J(x, a, .004), J(x * 1.06, a - (.0035 if h > .015 else .001), -.001 - h), r, (0, 0, -.004 if h > .015 else 0), sc))
    return R
def gengive(T):
    return [('testa', [(x, -.0385, z) for x, z in ((0, .1670), (.0100, .1655), (.0190, .1605), (.0262, .1470), (.0285, .1280), (.0312, .1080), (.0328, .0930))], .0054),
            ('mandibola', [J(x, a, .0020) for x, a in ((0, .1620), (.0095, .1600), (.0180, .1510), (.0225, .1310), (.0258, .1110), (.0282, .0960))], .0050)]
TESTA.update(lingua=[J(0, .030, .009), J(0, .056, .0025), J(0, .082, -.0020), J(0, .106, -.0025), J(0, .126, .0000), J(0, .142, .0035)], largo_lingua=.0200 * K)
def unghie(G):
    """Artigli lunghi e curvi: davanti quasi il doppio che dietro."""
    R = []
    for o, d, p, L, r in (('ditaA', G['ditaA'], G['puntaA'], .070, .0098), ('ditaP', G['ditaP'], G['puntaP'], .044, .0084)):
        for dx, l in DITA: a = (d[0] + dx * 1.13, .0265, d[2] + (p[2] - d[2]) * .83 * l + .004); R.append((o, a, (a[0] + dx * .16, .0260, a[2] + L * (.88 + .12 * l)), r, (0, .0225, 0)))
    return R

# ---------------------------------------------------------------- pelo
PELO = dict(sottile=.0036, lungo=.052, largo=.25, rilievo=1.15, guardia=.24, corti=.066, attaccati=(1.9, .025))
TRONCO = ('torace', 'dorso', 'lombi', 'bacino', 'pancia')
def fessure(p):
    """Solchi tra le dita."""
    r = np.zeros(len(p)); ax = np.abs(p[:, 0])
    for d, u in ((G['ditaA'], G['puntaA']), (G['ditaP'], G['puntaP'])):
        t = np.clip((p[:, 2] - d[2]) / ((u[2] - d[2]) * .8), 0, 1); dx = np.abs(np.abs(ax - d[0]) / (PASSO_DITA * (.86 + .24 * t)) - np.array([[.5], [1.5]])).min(0) * PASSO_DITA; r = np.maximum(r, gradino(.0042, .0010, dx) * gradino(d[2] - .004, d[2] + .018, p[:, 2]) * (p[:, 2] < u[2] + .02) * (np.abs(ax - d[0]) < .066) * gradino(.085, .06, p[:, 1]))
    return r
def grinze(h, te): return te * gradino(.080, .094, h[:, 2]) * gradino(.160, .146, h[:, 2]) * gradino(-.022, -.010, h[:, 1]) * gradino(.006, .016, np.abs(h[:, 0]))
def onda(h): return np.sin((h[:, 2] + .55 * h[:, 1] + .10 * np.abs(h[:, 0])) * 560 + 1.5 * RUM.nuvole(h * 60, 2))
def rilievo(p, h, te): return -.0026 * fessure(p) + grinze(h, te) * .00022 * onda(h)

def folto(p, n, W, sk, HD):
    """Quanto pelo a strisce, quanto e' lungo e quanto si alza: corto sul muso, fitto sulle guance, lungo su collo, gobba, pancia e 'calzoni'; sulle zampe scende fino alle dita."""
    b, d2 = gruppi(W, sk); h = Q.locale(SM, p, HD); ax = np.abs(h[:, 0]); su = gradino(-.1, .7, n[:, 1]); giu = gradino(-.2, -.8, n[:, 1]); collo = b('collo1', 'collo2'); coda = b('coda1', 'coda2', 'coda3', 'coda4', 'coda5'); tr = b(*TRONCO) + d2('scapola', 'omero', 'femore'); te = b('testa', 'mandibola'); ore = d2('orecchio'); gambe = d2('avambraccio', 'tibia'); piedi = d2('mano', 'piede', 'ditaA', 'ditaP')
    z = gradino(.060, -.060, h[:, 2]); o = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio']) * [1, 1.15, .8], axis=1); basso = gradino(-.012, -.05, h[:, 1])
    dt = te * gradino(.074, .040, h[:, 2] - .30 * np.maximum(-h[:, 1], 0) - .016 * gradino(-.022, -.036, h[:, 1])) * gradino(.016, .026, o) * (1.55 - .4 * z) * np.maximum(b('mandibola') < .5, gradino(.066, .036, h[:, 2])) * gradino(.75, .35, ore); lt = .015 + .050 * z ** 1.3 + .022 * z * gradino(.050, .080, ax) + .016 * z * basso
    interno = gradino(.35, -.35, n[:, 0] * np.sign(p[:, 0])) * d2('femore', 'omero', 'tibia', 'avambraccio'); inguine = np.exp(-(((np.abs(p[:, 0]) - .05) / .07) ** 2 + ((p[:, 1] - .56) / .09) ** 2 + ((p[:, 2] + .42) / .10) ** 2))
    q = np.minimum.reduce([np.where(p[:, 2] > -.1, p[:, 2] - G['ditaA'][2], p[:, 2] - G['ditaP'][2])]); den = (.95 * collo + coda + tr * (.74 + .08 * su) + gambe * 1.5) * (1 - .75 * interno) * (1 - .9 * np.clip(inguine, 0, 1)) * gradino(.45, .15, te + ore * .6) + dt
    den = np.where(piedi > .35, 1.5 * piedi * gradino(.030, .055, p[:, 1]) * gradino(.055, .025, q) * gradino(-.35, .05, n[:, 1]), den)
    gob = b('torace', 'collo1', 'dorso') * gradino(.96, 1.08, p[:, 1]); L = .082 * tr + .092 * collo + .075 * coda + te * lt + gambe * (.052 + .034 * gradino(.16, .42, p[:, 1])) + piedi * .044 + .014 * gob + .026 * giu * b(*TRONCO) + .024 * gambe * gradino(.1, -.7, n[:, 2]) * gradino(.10, .24, p[:, 1]) + .020 * d2('omero') * gradino(.1, -.7, n[:, 2])
    co = ore * gradino(.55, .80, n @ unita(V(0, .1, 1))) * (((np.stack([ax, h[:, 1], h[:, 2]], 1) - OR_A) @ (OR_B - OR_A)) / ((OR_B - OR_A) @ (OR_B - OR_A)) < .42); fr = ore * (co < .1) * gradino(.2, -.3, n @ unita(V(0, .1, 1))); den = np.where(ore > .5, 1.7 * co + 1.1 * fr, den); L = np.where(ore > .5, .022 + .008 * fr, L)   # ciuffi nella conca e pelo sul dorso dell'orecchio: orecchio tondo e peloso
    L = L * (1 - .50 * gradino(-.35, -.85, n[:, 1]) * np.clip(tr, 0, 1) * gradino(.30, .12, p[:, 2]))   # sotto la pancia corto: niente frangia quando l'orso e' magro
    L = L * (1 - .75 * gradino(-.15, -.65, n[:, 1]) * np.clip(collo + te, 0, 1) * gradino(.40, .52, p[:, 2]))   # sotto la gola corto: di profilo nessun ciuffo appeso
    asc = np.exp(-(((np.abs(p[:, 0]) - .15) / .10) ** 2 + ((p[:, 1] - .62) / .13) ** 2 + ((p[:, 2] - .30) / .17) ** 2)) * gradino(.5, -.1, n[:, 0] * np.sign(p[:, 0])); L = L * (1 - .62 * np.clip(asc * 1.4, 0, 1))   # ascelle e petto tra le zampe: pelo corto, se no in piedi resta appeso
    return den, np.maximum(L, .012), .060 + .045 * collo + .05 * gob + te * (.03 + .06 * z * gradino(.045, .075, ax)) + (.035 + .10 * gradino(.0, -.7, n[:, 2])) * gambe - .035 * (collo + te) * gradino(.45, .85, n[:, 1]) + .05 * ore

_verso = Q.direzione_pelo
def direzione_pelo(m, p, n, W, sk, HD):
    """Tra collo, petto e spalla il pelo gira poco per volta: nessuna riga dove cambia l'osso."""
    W = W.copy(); i = [sk.ix[x] for x in ('collo1', 'collo2', 'torace', 'scapola_s', 'scapola_d')]; tot = W[:, i].sum(1); q = gradino(.20, .74, p[:, 2] + .25 * (p[:, 1] - .85)) * tot; W[:, i] = 0; W[:, i[2]] = tot; o = [sk.ix[x] for x in ('omero_s', 'omero_d')]; om = W[:, o].sum(1); k = om * gradino(.86, .56, p[:, 1]); W[:, o] = 0; W[:, o[0]] = k; W[:, i[2]] += om - k; d = _verso(m, p, n, W, sk, HD); q = q[:, None]
    v = V(0, -.55, -.85) + V(0, -.5, .2) * gradino(-.1, .7, n[:, 2])[:, None] + np.sign(p[:, :1]) * V(.15, 0, 0); d = d * (1 - q) + unita(v) * q; return unita(d - n * (d * n).sum(1, keepdims=True))
Q.direzione_pelo = direzione_pelo

_ciuffi = Q.ciuffi
def ciuffi(m, P, T, Wv, tipo, sk, HD, cam, quanti, seme=5, Wf=None):
    """Le punte dei peli lunghi seguono anche le ossa 'pelo': quando il corpo si muove restano indietro e poi arrivano."""
    r = _ciuffi(m, P, T, Wv, tipo, sk, HD, cam, quanti, seme, Wf); W = r['W']; f = np.clip((r['uv'][:, 1] - .01) / .98, 0, 1) ** 1.3 * .62 * (1 - np.clip(2.5 * sum(W[:, sk.ix[x]] for x in ('pancia', 'magro_s', 'magro_d')), 0, 1)); s = lambda *a: sum(W[:, sk.ix[x]] for x in a); q = {'pelo0': s('collo1', 'collo2'), 'pelo1': s('torace') + .5 * s('dorso'), 'pelo2': s('lombi', 'bacino') + .5 * s('dorso')}
    tot = sum(q.values()); W *= (1 - f * np.clip(tot, 0, 1))[:, None]
    for n, w in q.items(): W[:, sk.ix[n]] += w * f
    from mathutils.bvhtree import BVHTree; Tc = T[tipo == 0]; al = BVHTree.FromPolygons(P.tolist(), Tc.tolist()); Wf_ = Wv if Wf is None else Wf   # la radice ha gli stessi pesi del punto di pelle da cui esce: con il braccio alzato non si stacca
    for i in np.where(r['uv'][:, 1] < .02)[0]:
        q_, _, k, _ = al.find_nearest(r['P'][i]); a, b, c = P[Tc[k]]; u, v = np.linalg.lstsq(np.stack([b - a, c - a], 1), np.array(q_) - a, rcond=None)[0]; w = np.clip([1 - u - v, u, v], 0, 1); W[i] = (Wf_[Tc[k]] * (w / w.sum())[:, None]).sum(0)
    r['W'] = W; return r
Q.ciuffi = ciuffi

# ---------------------------------------------------------------- colore
TINTA = {k: np.array(v) for k, v in dict(bruno=(.335, .236, .160), scuro=(.222, .150, .102), oro=(.585, .452, .305), rosso=(.350, .232, .148), nero=(.052, .044, .042), muso=(.560, .425, .290), fango=(.190, .145, .105)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Bruno caldo: gobba e nuca con punte dorate, fianchi rossicci, pancia e zampe scure, muso chiaro."""
    C = TINTA; b, d2 = gruppi(W, sk); h = Q.locale(SM, p, HD); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); te = b('testa', 'mandibola'); ore = d2('orecchio'); N1 = RUM.nuvole(p * 5.5, 3) - .5; N2 = RUM2.nuvole(p * 24, 2) - .5; por = RUM.nuvole(p * 420, 2); tinta = lambda c: np.tile(c, (len(p), 1))
    y = p[:, 1] - .78 + N1 * .22; st = RUM.nuvole(p * [20, 9, 9], 2); col = mescola(tinta(C['bruno']), C['rosso'], gradino(.30, .80, RUM2.nuvole(p * 3.1, 2)) * .50); col = mescola(col, C['scuro'], gradino(-.04, -.38, y) * .75 * (1 - .75 * gradino(.35, .8, n[:, 2]) * b('torace', 'collo1', 'collo2', 'pancia', 'dorso')))
    gob = np.exp(-(((p[:, 2] - .24) / .24) ** 2)) * gradino(.05, .30, y) * b('torace', 'dorso', 'collo1', 'collo2', 'scapola_s', 'scapola_d'); col = mescola(col, C['oro'], np.clip(gob * (.46 + .34 * gradino(.20, .85, st)), 0, .80)); col = mescola(col, C['oro'], gradino(.38, .88, st) * gradino(-.12, .16, y) * .24); col = mescola(col, C['scuro'], gradino(.030, .008, np.abs(p[:, 0] + N1 * .05)) * gradino(.10, .20, y) * b('dorso', 'lombi', 'bacino') * .45)   # riga scura sulla schiena
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); col = mescola(col, C['scuro'] * .92, np.clip(zam * 1.1, 0, 1) * gradino(.54, .20, p[:, 1] + N1 * .12) * .85); col = mescola(col, C['fango'], zam * gradino(.14, .01, p[:, 1] + N1 * .10 + N2 * .04) * .55); fe = fessure(p); col = mescola(col, C['nero'], fe * .7)
    # testa: fronte e guance dorate, muso chiaro che sfuma, ombra attorno agli occhi
    f = mescola(tinta(C['bruno'] * 1.10), C['oro'], gradino(.02, .075, h[:, 1] + N2 * .03) * gradino(.075, .03, h[:, 2]) * .40); f = mescola(f, C['oro'], np.exp(-(((ax - .082) / .022) ** 2 + ((h[:, 1] + .022) / .034) ** 2 + ((h[:, 2] + .015) / .045) ** 2)) * .38); f = mescola(f, C['muso'], gradino(.072, .118, h[:, 2] + N2 * .035 - .25 * np.maximum(h[:, 1] - .01, 0)) * .85); f = mescola(f, C['scuro'], gradino(.034, .010, np.linalg.norm((hs - TESTA['occhio']) * [1, 1.1, .9], axis=1) + N2 * .006) * .72); f = mescola(f, C['bruno'] * .70, gradino(-.040, -.065, h[:, 1]) * gradino(.09, .03, h[:, 2]) * .55); f = mescola(f, C['bruno'] * .8, gradino(.013, .004, ax + N2 * .006) * gradino(.0, .012, h[:, 1]) * gradino(.055, .10, h[:, 2]) * .35); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); to = ((hs - OR_A) @ (OR_B - OR_A)) / ((OR_B - OR_A) @ (OR_B - OR_A)); eo = mescola(tinta(C['bruno'] * .92), C['scuro'], gradino(.3, .95, to) * .5); eo = mescola(eo, mescola(tinta(np.array([.40, .285, .205])), C['scuro'], gradino(.55, .15, to) * .6) * (.8 + .4 * RUM.nuvole(p * [200, 60, 200], 2)[:, None]), dentro * .9); col = mescola(col, eo, np.clip(ore * 1.1, 0, 1)); md = b('mandibola'); col = mescola(col, col * [.66, .62, .60], md * .75 * gradino(-.3, -.8, n[:, 1]) + md * .20)
    con = (.84 * (1 - .15 * te - .45 * ore))[:, None]; col = col * (1.06 + con * (A[:, None] - .60)) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .11); ruv = .80 + .12 * A; ril = np.ones(len(p))
    # baffi, bordo degli occhi e lacrimatoio
    g = np.random.default_rng(4); baf = np.zeros(len(p))
    for lato_ in (-1, 1):   # ogni guancia ha i suoi, sparsi e di grandezza diversa
        for i in range(11): by_, bz_, br_ = -.013 - .024 * g.random() ** .8, .106 + .046 * g.random(), g.uniform(.6, 1.25); baf = np.maximum(baf, gradino(.0014 * br_, .0004 * br_, np.hypot(h[:, 1] - by_, h[:, 2] - bz_)) * (h[:, 0] * lato_ > 0) * g.uniform(.35, 1.))
    col = mescola(col, C['nero'], baf * te * (ax > .015) * .55); o = np.array(TESTA['occhio']); r0 = TESTA['r_occhio']; l2, su2, sg = Q.assi_occhio(TESTA); oh = hs - o; r = np.sqrt(((oh @ l2) / 1.5) ** 2 + (oh @ su2) ** 2 + ((oh @ sg) * .5) ** 2) / r0; lac = np.exp(-(((oh @ l2 + 1.75 * r0) / (.55 * r0)) ** 2 + ((oh @ su2 + .15 * r0) / (.30 * r0)) ** 2)); col = mescola(col, C['nero'], te * np.clip(gradino(.92, .74, r) + .5 * lac, 0, 1))
    # naso umido, narici, solco sotto
    na = te * gradino(1.16, 1., np.sqrt((h[:, 0] / .0275) ** 2 + ((h[:, 1] - .0005) / .0200) ** 2 + ((h[:, 2] - .1850) / .0165) ** 2) + N2 * .05); nar = na * np.maximum(gradino(.0078, .0050, np.linalg.norm(hs - [.0116, -.0010, .1965], axis=1)), gradino(.0062, .0042, np.linalg.norm((hs - [.0212, -.0048, .1890]) * [1, 1.4, .6], axis=1))); filo = te * gradino(.0020, .0008, ax) * gradino(.166, .172, h[:, 2]) * (h[:, 1] < -.013); na = np.clip(na + filo, 0, 1)
    col = mescola(col, np.array([.056, .048, .048]) * (.7 + .8 * por[:, None]) * (1 - .85 * nar[:, None]), na); ruv = np.where(na > .5, .36 + .2 * por + .4 * nar, ruv); ril = ril * (1 - na * .75)
    # bocca: gengive e palato, gola buia, labbra nere
    q = in_bocca(h); sopra = b('testa') > b('mandibola'); by = CER[1]; dv = np.where(sopra, q[:, 0], q[:, 1]); in_ = te * gradino(.0024, .0006, dv) * (h[:, 2] > .054); gm = -((h[:, 1] - CER[1]) * _c + (h[:, 2] - CER[2]) * _s); vs = n @ HD[1](np.array([[0, 1, 0]]))[0]; bordo = np.where(sopra, gradino(-.25, -.65, vs) * gradino(by + .004, by - .002, h[:, 1]), gradino(.0060, .0025, gm + N2 * .003)) * gradino(.092, .118, h[:, 2])
    rosa_l = te * (1 - in_) * sopra * gradino(-.60, -.82, vs) * gradino(by + .004, by - .002, h[:, 1]) * gradino(.048, .062, h[:, 2]); lab = te * (1 - in_) * (1 - rosa_l) * np.maximum(gradino(.0070, .0035, dv) * gradino(.078, .098, h[:, 2]), bordo); fondo = gradino(.105, .056, h[:, 2])[:, None]
    rosa = np.array([.47, .180, .165]) * (.70 + .45 * por[:, None]) * (1 + .22 * np.sin(h[:, 2:3] * 520) * (np.abs(h[:, :1]) < .015)) * (1 - .55 * fondo); col = mescola(col, rosa, in_); col = mescola(col, np.array([.22, .100, .095]) * (.75 + .5 * por[:, None]), rosa_l * .95); ruv = np.where(rosa_l > .5, .34, ruv); col = mescola(col, C['nero'] * .8, np.clip(lab, 0, 1)); ruv = np.where(in_ > .5, .30, np.where(lab > .5, .50, ruv)); ril = ril * (1 - in_) * (1 - .6 * lab); col = col * (1 - .05 * grinze(h, te) * gradino(0, -1., onda(h)))[:, None]
    # piante: cuscino largo, cinque polpastrelli, tallone nudo dietro
    cu = np.zeros(len(p)); px = np.abs(p[:, 0]); ell = lambda cx, cz, rx, rz: gradino(1.15, .85, np.hypot((px - cx) / rx, (p[:, 2] - cz) / rz))
    for i, (g_, u_) in enumerate(((G['ditaA'], G['puntaA']), (G['ditaP'], G['puntaP']))):
        cu = np.maximum(cu, ell(g_[0], g_[2] + .004, .052, .026))
        for dx, l in DITA: cu = np.maximum(cu, ell(g_[0] + dx * 1.10, g_[2] + (u_[2] - g_[2]) * .72 * l, .0105, .0150))
        if i: cu = np.maximum(cu, ell(g_[0], -.640, .036, .060)); cu = np.maximum(cu, ell(g_[0], -.550, .042, .060) * .7)
    asc_ = np.exp(-(((np.abs(p[:, 0]) - .20) / .10) ** 2 + ((p[:, 1] - .62) / .15) ** 2 + ((p[:, 2] - .20) / .15) ** 2)); col = mescola(col, C['rosso'] * (.80 + .35 * por[:, None]), np.clip(asc_ * 1.2, 0, 1) * .75)   # ascella bruna e calda: tesa nella zampata non diventa grigia
    so = d2('mano', 'piede', 'ditaA', 'ditaP') * gradino(-.35, -.7, n[:, 1]) * (p[:, 1] < .03); col = mescola(col, C['fango'] * .6, so * .8); cu = cu * so; col = mescola(col, np.array([.105, .082, .076]) * (.7 + .6 * por[:, None]), cu); return np.clip(col, 0, 1), ruv * (1 - .3 * cu), ril * (1 - cu)

def colora_pezzo(k, p, n, c):
    if k == 1:   # iride bruna, pupilla tonda, punto di luce
        v = unita(p - c[:, :3]); s = c[:, 3:]; a = np.arccos(np.clip((v * s).sum(1), -1, 1)); z = RUM.nuvole(p * 900, 2)[:, None]; col = np.array([.50, .27, .10]) * (.75 + .5 * z) + (np.array([.17, .08, .03]) - np.array([.50, .27, .10])) * gradino(.40, .66, a)[:, None]; col = col * (.62 + .55 * gradino(.35, -.45, v[:, 1:2] - s[:, 1:2]))
        col = np.where((a < .30)[:, None], .010, col); col = np.where((a > .68)[:, None], np.array([.028, .020, .017]), col); col = np.where((a > .90)[:, None], np.array([.26, .19, .16]), col); lu = unita(s + V(0, .34, 0) + V(.16, 0, 0)); b = np.arccos(np.clip((v * lu).sum(1), -1, 1)); return col + (np.array([1., .98, .92]) - col) * gradino(.20, .12, b)[:, None], np.full(len(p), .05)
    if k == 3: z = RUM.nuvole(p * [260, 260, 40], 2)[:, None]; t = gradino(.0, .055, p[:, 2] - np.where(p[:, 2] > 0, .490, -.400))[:, None]; return (np.array([.235, .190, .145]) + (np.array([.62, .54, .42]) - np.array([.235, .190, .145])) * t) * (.70 + .55 * z), np.full(len(p), .34)   # artigli scuri alla radice e consumati in punta
    if k == 5: return Q.palpebra_dipinta(p, c, TINTA['bruno'] * .62 + TINTA['scuro'] * .22, SM)
    return Q.pezzo_comune(k, p, n, c, dente=(.84, .77, .61))

_fianco = Q.pesi_fianco
def pesi_fianco(P, T, W, sk):
    """L'orso si siede: tra natica, fianco e coscia il passaggio e' ancora piu' disteso, se no da seduto la pelle si piega dentro il corpo."""
    W = _fianco(P, T, W, sk); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.unique(np.sort(E, 1), axis=0); a = sk.p['femore_s']; d = np.linalg.norm((P * V(0, 1, 1) + np.abs(P) * V(1, 0, 0) - a) * V(.5, 1, 1), axis=1); z = .7 * gradino(.42, .20, d) * gradino(a[1] - .26, a[1] - .10, P[:, 1])
    for l in ('_s', '_d'): x = W[:, sk.ix['femore' + l]] * gradino(-.17, .05, P[:, 1] - a[1]); W[:, sk.ix['femore' + l]] -= x; W[:, sk.ix['bacino']] += x   # sopra l'articolazione comanda il bacino
    for _ in range(int(16 * (len(P) / 4600) ** .5)): S = np.zeros_like(W); c = np.zeros(len(P)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); W = W * (1 - z[:, None]) + z[:, None] * S / np.maximum(c, 1)[:, None]
    h = (P - np.array(sk.p['testa'])) / K; HD_ = Q.telaio_testa(SM); h = Q.locale(SM, P, HD_); g_ = .75 * gradino(.012, .030, np.abs(h[:, 0])) * gradino(-.055, -.015, h[:, 2]) * gradino(.112, .084, h[:, 2]) * gradino(.012, -.018, h[:, 1]) * (W[:, [sk.ix['testa'], sk.ix['mandibola']]].sum(1) > .5)
    for _ in range(int(9 * (len(P) / 4600) ** .5)): S = np.zeros_like(W); c = np.zeros(len(P)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); W = W * (1 - g_[:, None]) + g_[:, None] * S / np.maximum(c, 1)[:, None]   # guancia che si tende tra le mascelle
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; fi = np.exp(-(((z + .235) / .165) ** 2 + ((y - .700) / .190) ** 2)) * gradino(.02, .17, x); la = np.exp(-(((z - .245) / .075) ** 2 + ((y - .985) / .105) ** 2)) * gradino(.05, .13, x)   # fianco scavato e lama della scapola: servono all'orso affamato
    for n_, k in (('magro', .85 * fi), ('lama', .95 * la)):
        for l, sg in (('_s', 1), ('_d', -1)): q = np.clip(k, 0, 1) * (P[:, 0] * sg > 0); W *= (1 - q)[:, None]; W[:, sk.ix[n_ + l]] += q
    o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); return W / W.sum(1, keepdims=True)
Q.pesi_fianco = pesi_fianco


# ---------------------------------------------------------------- ossa in piu': pancia che dondola e pelo che resta indietro
M.CATENA += [('pancia', 'dorso'), ('pelo0', 'collo1'), ('pelo1', 'torace'), ('pelo2', 'lombi'), ('magro', 'lombi'), ('lama', 'scapola')]; M.PARI |= {'magro', 'lama'}; G['pelo0'] = (0, .860, .47); MOLLI = ('pancia', 'pelo0', 'pelo1', 'pelo2')
class Ossa(M.Scheletro):
    """Come lo scheletro comune, con zampe che possono anche ruotare di lato (chiavi gAs, gAd, gPs, gPd = verso, rollio) e parti molli che scorrono."""
    def posa(s, q):
        g = lambda k, n=3: np.array(q.get(k, (0,) * n), float); E = lambda a: Rz(a[2]) @ Ry(a[1]) @ Rx(a[0]); r = np.radians; loc = {}; W = {}; P = {}; su = np.zeros((len(s.ossa), 3)); radice = E(r(g('rot'))); pos = s.p['bacino'] + g('pos'); c = g('coda', 2); att = q.get('att', 0.); li = g('lingua', 4)
        for n, p, x in s.ossa:
            b = n[:-2] if n[-2:] in ('_s', '_d') else n; lato = n[-1] if n != b else ''; sg = -1 if lato == 'd' else 1; ex = V(0, 0, 0); L = np.eye(3)
            if b in ('omero', 'avambraccio', 'mano', 'ditaA', 'femore', 'tibia', 'piede', 'ditaP'): continue
            if b == 'bacino': L = radice
            elif b in MOLLI: ex = g('t_' + b)
            elif b == 'mandibola': L = Rx(q.get('bocca', 0.) * M.BOCCA - s.ape * s.chiusa)
            elif b.startswith('coda'): i = int(b[4]); L = E(r(V(c[0] * (.5 if i == 1 else 1), c[1] * (.4 + .2 * i), 0)))
            elif b == 'orecchio': o = g('orecchie', 2); L = E(r(V(o[0], 0, o[1] * sg)))
            elif b == 'scapola': L = E(r(V(q.get('sc_' + lato, 0), 0, 0))); ex = V(-sg * q.get('dentro_' + lato, 0), q.get('su_' + lato, 0), q.get('giu_' + lato, 0))
            elif b == 'palpebra': L = M.attorno(s.asse_occhio * V(sg, 1, 1), sg * r(62 * q.get('occhi', 0.)))
            elif b == 'labbro': v = q.get('labbro', 0.); L = M.attorno(s.asse_muso, sg * r(.40 * v)); ex = V(sg * .00006 * v, .00050 * v, .00012 * v) * s.K   # labbro mobile: si alza e si sporge in avanti
            elif b == 'naso': ex = V(0, .0052, -.0040) * s.K * q.get('naso', 0.)
            elif b == 'piega': ex = V(sg * .0124, .0064, -.0042) * s.K * q.get('naso', 0.)
            elif b == 'ciglio': L = M.attorno(s.asse_muso, -sg * r(6 * q.get('ciglio', 0.))); ex = V(-sg * .0022, -.0046, .0022) * s.K * q.get('ciglio', 0.)
            elif b.startswith('lingua'): ex = V(0, 0, q.get('fuori', 0.) * s.K * (1 if b == 'lingua1' else .5)); L = E(r(V(*(li[:2] if b == 'lingua1' else li[2:]), 0)))
            else: L = E(r(g(b)))
            su[s.ix[n]] = ex; W[n] = L if p is None else W[p] @ L; P[n] = pos if p is None else P[p] + W[p] @ (x - s.p[p] + ex); loc[n] = L
        for sg, cat, pa in (('A', ('omero', 'avambraccio', 'mano', 'ditaA'), 'scapola'), ('P', ('femore', 'tibia', 'piede', 'ditaP'), 'bacino')):
            for l in 'sd':
                a, b, c_, d = [k + '_' + l for k in cat]; pp = pa + '_' + l if pa == 'scapola' else pa; f = g(sg + l, 5); x = s.p; m_ = 1 if l == 's' else -1; f[0] *= m_ if att <= .5 else 1; P[a] = P[pp] + W[pp] @ (x[a] - x[pp]); gi = r(g('g' + sg + l, 2)) * m_; Gi = Ry(gi[0]) @ Rz(gi[1]); Rm, Rd = Gi @ Rx(r(f[3])), Gi @ Rx(r(f[4]))
                if att > 0: tz = r(q.get('gira' + sg + l, 0.)); Rm = M._lerp(Rm, Rz(tz) @ radice @ Rx(r(f[3])), att); Rd = M._lerp(Rd, Rz(tz) @ radice @ Rx(r(f[4])), att)
                al = x[d] + f[:3]; al[1] = f[1] - s._basso(sg, l, Rm, Rd)
                if att > 0: al2 = pos + radice @ (x[d] + V(0, f[1], f[2]) - x['bacino']); al2[1] = max(al2[1] * q.get('molla' + sg + l, 0.), f[0] - s._basso(sg, l, Rm, Rd)); al = al * (1 - att) + al2 * att
                v1, v2, vm = x[b] - x[a], x[c_] - x[b], x[d] - x[c_]; T = al - Rm @ vm - P[a]; l1, l2 = np.linalg.norm(v1), np.linalg.norm(v2); D = np.linalg.norm(T); lim = (l1 + l2) * .990; mor = gradino(0, .035, f[1]) * (1 - att)
                s.scarto = max(s.scarto, (D - lim) * (1 - mor)); u_ = (l1 + l2) * .86; v_ = (l1 + l2) * .085; D = D * (1 - mor) + (D if D < u_ else u_ + v_ * (1 - np.exp((u_ - D) / v_))) * mor; D = np.clip(D, abs(l1 - l2) * 1.05, lim)
                an = lambda v: np.arctan2(v[2], -v[1]); di = (an(v2) - an(v1) + np.pi) % (2 * np.pi) - np.pi; dn = np.sign(di) * np.arccos(np.clip((D * D - l1**2 - l2**2) / (2 * l1 * l2), -1, 1)); R2 = Rx(-(dn - di)); base = M._lerp(np.eye(3), W[pp], max(att, q.get('segue' + sg + l, 0.)))
                A = M.minima(base @ (v1 + R2 @ v2), T) @ base; W[a] = A; W[b] = A @ R2; W[c_] = Rm; W[d] = Rd; P[b] = P[a] + W[a] @ v1; P[c_] = P[b] + W[b] @ v2; P[d] = P[c_] + W[c_] @ vm
                for n in (a, b, c_, d): loc[n] = W[s.padre[n]].T @ W[n]
        s.P, s.W = P, W; return pos, np.array([M.quat(loc[o[0]]) for o in s.ossa]), su
M.Scheletro = Ossa

def molle(f, durata, ciclica):
    """Aggiunge a una mossa il ritardo delle parti molli: molla e freno mossi dall'accelerazione del corpo. Pancia lenta e pesante, pelo piu' svelto."""
    PA = dict(pancia=((0, -.20, .45), 13., .26, .036, (1., 1., .8)), pelo0=((0, .10, 1.02), 17., .30, .034, (1, .30, 1)), pelo1=((0, .24, .83), 15.5, .26, .040, (1, .30, 1)), pelo2=((0, .20, .20), 15., .26, .038, (1, .30, 1))); dt = 1 / 240; giri = 5 if ciclica else 1; N = int(round(durata / dt)); t = np.arange(N * giri + 1) * dt; R3 = lambda a: Rz(a[2]) @ Ry(a[1]) @ Rx(a[0]); T = np.arange(0, N + 1, 4) * dt
    q = [f(x if x < durata else 0. if ciclica else durata) for x in T]; po = np.array([z.get('pos', (0, 0, 0)) for z in q], float); ro = np.radians(np.array([np.array(z.get('rot', (0, 0, 0)), float) + .5 * np.array(z.get('torace', (0, 0, 0)), float) for z in q])); Rm = np.array([R3(a) for a in ro]); cur = {}
    for n, (br, om, ze, lim, amp) in PA.items():
        y = po + np.einsum('nij,j->ni', Rm, V(*br)); y = np.stack([np.interp(t % durata if ciclica else t, T, y[:, j]) for j in range(3)], 1); liscio = np.hanning(17); liscio /= liscio.sum()
        y = np.stack([np.convolve(np.pad(y[:, j], 8, 'edge'), liscio, 'valid') for j in range(3)], 1); ac = np.gradient(np.gradient(y, dt, axis=0), dt, axis=0); ac = np.clip(ac, -60, 60); x = np.zeros(3); v = np.zeros(3); X = []
        for i in range(len(t)): v = v + dt * (-om * om * x - 2 * ze * om * v - ac[i]); x = x + dt * v; X.append(lim * np.tanh(x / lim) * V(*amp))
        cur[n] = np.array(X)[-(N + 1):]
        if ciclica: cur[n][-1] = cur[n][0]
    tt = np.arange(N + 1) * dt
    def g(x):
        z = dict(f(x)); a = np.radians(np.array(z.get('rot', (0, 0, 0)), float)); Ri = R3(a).T
        for n, c in cur.items(): b = 2 * np.pi * (round(durata * .8) / durata if ciclica else .8) * x + 1.7 * len(n); vento = V(.004 * np.sin(b), .001 * np.sin(b + 1), .005 * np.sin(b * 1. + .7)) * (n != 'pancia'); z['t_' + n] = Ri @ np.array([np.interp(x, tt, c[:, j]) for j in range(3)]) + vento
        return z
    return g

# ---------------------------------------------------------------- movimenti
ANDATURE = dict(passo=1.10, corsa=5.0, Tp=1.16, Tc=.60); COLPI = dict(attacca1=.48, attacca2=1.10, attacca3=.42)
PIEDI = dict(As=(-.010, 0, .045, 0, 0), Ad=(-.010, 0, -.050, 0, 0), Ps=(-.012, 0, -.050, 0, 0), Pd=(-.012, 0, .040, 0, 0), gAs=(-9, 0), gAd=(-9, 0), gPs=(6, 0), gPd=(6, 0), sc_s=-2, sc_d=2)   # punte davanti un po' in dentro, come gli orsi veri
F0 = {**dict(pos=(0, -.012, 0), rot=(0, 0, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(15, 0, 0), collo2=(6, 0, 0), testa=(-14, 0, 0), bocca=.02, labbro=0, naso=0, ciglio=.2, occhi=0, orecchie=(0, 0), coda=(0, 0), lingua=(0, 0, 0, 0), fuori=0, su_s=0, su_d=0), **PIEDI}

def pianta(t, T, vel, duty, fasi, alza, seguito, base, peso, largo=(0., 0.), tacco=.62, volo=(58., 26.)):
    """Passo plantigrado: il piede tocca di tallone, resta piatto finche' il corpo non lo supera, poi si srotola sulle dita. In appoggio arretra alla velocita' del corpo: non scivola."""
    S = vel * duty * T; q = {}
    for k, f0 in fasi.items():
        f = (t / T - f0) % 1.; A = k[0] == 'A'; i = 0 if A else 1; c = base[i]; gx = largo[i]; ve = -9 if A else 6
        if f < duty: u = f / duty; z = S * (.5 - u); tocca = 1 - gradino(0, .13, u); y = .0002 * (tocca > .05); st = gradino(tacco, 1.04, u); m = (-9 if A else -13) * tocca + (46 if A else 50) * st; d = (-9 if A else -13) * tocca + 8 * gradino(.88, 1, u); su = np.sin(np.pi * u) ** .8
        else:
            u = (f - duty) / (1 - duty); mt = -S / duty * (1 - duty) * seguito; h = u; z = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * mt + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * mt; y = alza[i] * np.sin(np.pi * u ** .85) ** 1.3; a = np.sin(np.pi * u ** .72); su = -.35 * np.sin(np.pi * u)
            m = (42 if A else 46) * (1 - gradino(0, .85, u)) + (-9 if A else -13) * gradino(.35, 1, u) + volo[i] * a ** 1.5; d = 8 * (1 - gradino(.1, .8, u)) + (-9 if A else -13) * gradino(.35, 1, u) + (volo[i] + 16) * a; gx = gx + (.030 if A else .012) * np.sin(np.pi * u); ve = ve - (22 if A else 0) * np.sin(np.pi * u)   # la zampa davanti gira in dentro mentre avanza
        q[k] = (gx, y, z + c, m, d); q['g' + k] = (ve, 0)
        if A: q['sc_' + k[1]] = -np.clip((z + c) / 1.15, -.42, .42) * 46; q['su_' + k[1]] = peso * su
    return q

def animazioni(m):
    s, c, pi2 = np.sin, np.cos, 2 * np.pi; ch = M.chiavi; vp, vc, Tp, Tc = (ANDATURE[k] for k in ('passo', 'corsa', 'Tp', 'Tc')); r = {}
    def fermo(t):   # respiro profondo, peso da una spalla all'altra, muso che fiuta l'aria
        w = pi2 * t / 5; b = s(w * 2); g = gradino(1.0, 1.7, t) * (1 - gradino(3.0, 3.8, t)); fi = g * s(pi2 * 2.4 * t); o = gradino(1.1, 1.2, t) * (1 - gradino(1.4, 1.55, t)) + gradino(3.5, 3.6, t) * (1 - gradino(3.7, 3.9, t)); oc = np.exp(-((t - .7) / .06) ** 2) + np.exp(-((t - 4.1) / .06) ** 2)
        return {**F0, **dict(pos=(.018 * s(w), -.012 + .004 * b, 0), rot=(0, 0, 1.1 * s(w)), torace=(-.9 * b, 0, -.9 * s(w)), dorso=(.6 * b, 0, 0), collo1=(15 + 1.4 * b - 5 * g, 7 * g, 0), collo2=(6 - 1.2 * b - 3 * g, 7 * g, 0), testa=(-14 + .8 * b - 4 * g + 1.6 * fi, 7 * g, 4 * g), naso=.30 * g * (.5 + .5 * s(pi2 * 2.4 * t)), labbro=3 * g, bocca=.02 + .015 * (b + 1), orecchie=(-12 * o, 10 * o), sc_s=-2 - 1.2 * b, sc_d=2 - 1.2 * b, su_s=.006 * b, su_d=.006 * b, occhi=min(oc, 1), t_=0)}
    def cammina(t):   # ambio dondolante: dietro e davanti dello stesso lato quasi insieme, testa bassa che oscilla
        w = pi2 * t / Tp; q = {**F0, **pianta(t, Tp, vp, .63, dict(Ps=0, As=.16, Pd=.5, Ad=.66), (.100, .045), .5, (.005, -.030), .032, (-.030, -.030), volo=(58., 6.))}; k = c(w - pi2 * .40)
        q.update(pos=(.036 * k, -.040 + .013 * c(2 * w - 1.6), 0), rot=(1 + .9 * s(2 * w), 4.0 * c(w), -3.2 * k), lombi=(0, -3.0 * c(w), 1.2 * k), dorso=(1, -2.5 * c(w), 1.5 * k), torace=(1 + 1.2 * s(2 * w + 1), 2.0 * c(w - .9), 2.6 * k), collo1=(25 + 2.4 * s(2 * w + 2), 3.5 * s(w - .8), 0), collo2=(9 - 1.2 * s(2 * w + 2), 3.5 * s(w - .8), 0), testa=(-23 - 1.6 * s(2 * w + 2.6), 1.5 * s(w - .8), 3.0 * k), bocca=.05 + .03 * s(2 * w), coda=(4 * s(2 * w), 6 * s(w)), orecchie=(-4 + 3 * s(2 * w), 0)); return q
    def corre(t):   # galoppo pesante: il treno dietro spinge insieme, la schiena si inarca e si distende, la testa pompa
        w = pi2 * t / Tc; e = c(w - 2.1); f = s(w - .5); q = {**F0, **pianta(t, Tc, vc, .215, dict(Pd=0, Ps=.10, Ad=.43, As=.56), (.150, .095), .42, (.000, -.045), .018, (-.015, -.020), .35, (72., 40.))}
        q.update(pos=(0, -.088 + .036 * c(2 * (w - 2.1)), 0), rot=(2 - 6.5 * s(w - .55) + 12 * min(e, 0) + 4 * max(e, 0), 0, 2.5 * s(w)), lombi=(5 - 8 * e, 0, 0), dorso=(5 - 8 * e, 0, 0), torace=(6 * e, 0, -2 * s(w)), collo1=(20 + 7 * e, 0, 0), collo2=(8 + 4 * f, 0, 0), testa=(-20 - 6 * f - 3 * e, 0, 2 * s(w)), orecchie=(-34, 6), bocca=.50 + .14 * f, labbro=7, naso=.25, ciglio=.8, occhi=.10, coda=(8, 5 * s(w)), lingua=(4 * f, 0, 6 * f, 0)); return q
    r['fermo'] = (5., fermo, True); r['cammina'] = (Tp, cammina, True); r['corre'] = (Tc, corre, True)
    rin = dict(labbro=36, naso=1., ciglio=.75, orecchie=(-46, 10), occhi=.02)
    # zampata larga: si carica sulla destra, la zampa sale di lato e falcia da fuori a dentro con tutto il peso
    z1 = [(0, {**F0, 'segueAs': 0.}), (.20, dict(pos=(-.060, -.085, -.080), rot=(1, 11, 6), lombi=(-1, 4, 0), dorso=(-1, 6, 0), torace=(-2, 8, 5), collo1=(15, -11, 0), collo2=(6, -10, 0), testa=(-10, -8, 4), bocca=.45, **rin, As=(.250, .30, .16, 30, 46), gAs=(12, -14), sc_s=-22, su_s=.045, giu_s=.02, sc_d=5, dentro_s=-.02)),
          (.35, dict(pos=(-.060, -.135, .010), rot=(3, 13, 5), torace=(-1, 10, 4), collo1=(16, -16, 0), collo2=(6, -13, 0), testa=(-14, -10, 2), bocca=1.0, As=(.460, .62, .40, -20, 0), gAs=(10, -48), sc_s=-34, su_s=.055, giu_s=.03, dentro_s=-.05, segueAs=.3)),
          (.48, dict(pos=(-.045, -.070, .150), rot=(-2, -3, 1), lombi=(0, -3, 0), dorso=(0, -6, 0), torace=(0, -9, 0), collo1=(-7, 0, 0), collo2=(-4, 0, 0), testa=(8, -4, 3), bocca=1.15, As=(.060, .36, .94, -30, -24), gAs=(-34, -74), sc_s=-36, su_s=.020, dentro_s=-.01, giu_s=.05, Ps=(-.012, 0, -.050, 26, 4), Pd=(-.012, 0, .040, 10, 0))),
          (.58, dict(pos=(.010, -.095, .170), rot=(2, -14, -5), lombi=(1, -5, 0), dorso=(2, -8, 0), torace=(3, -13, -4), collo1=(16, 12, 0), collo2=(6, 10, 0), testa=(-15, 8, -2), bocca=1.1, As=(-.200, .34, .68, -8, 0), gAs=(-60, -44), sc_s=-36, su_s=.030, giu_s=.06)),
          (.72, dict(pos=(.010, -.075, .125), rot=(3, -9, -3), torace=(2, -8, -2), bocca=.7, As=(-.090, .12, .44, 12, 18), gAs=(-34, -10), sc_s=-26, su_s=.030, giu_s=.04, dentro_s=-.01, segueAs=0.)), (.90, dict(pos=(0, -.050, .070), rot=(1, -3, 0), lombi=(0, 0, 0), dorso=(0, -1, 0), torace=(0, -2, 0), collo1=(17, 3, 0), collo2=(6, 2, 0), testa=(-14, 2, 0), bocca=.30, labbro=18, naso=.5, ciglio=.6, orecchie=(-22, 4), As=(-.010, 0, .100, 0, 0), gAs=(-14, 0), sc_s=-6, su_s=0, giu_s=0, dentro_s=0, Ps=PIEDI['Ps'], Pd=PIEDI['Pd'])), (1.20, {**F0, 'segueAs': 0.})]
    r['attacca1'] = (1.20, lambda t: ch(z1, t), False)
    # si alza in piedi, resta un attimo in cima e cala con le due zampe: l'impatto e' a 1,16
    alto = dict(pos=(0, -.075, -.130), rot=(-60, 0, 0), lombi=(-5, 0, 0), dorso=(-5, 0, 0), torace=(-2, 0, 0), collo1=(28, 0, 0), collo2=(24, 0, 0), testa=(6, 0, 0), sc_s=-10, sc_d=-10, giu_s=-.03, giu_d=-.03, dentro_s=-.05, dentro_d=-.05, segueAs=.8, segueAd=.8)
    IN_PIEDI = dict(Ps=(.090, 0, -.050, 0, 0), Pd=(.090, 0, .040, 0, 0), gPs=(24, 0), gPd=(24, 0)); ARTIGLI = dict(As=(.300, 1.66, -.12, -84, -62), Ad=(.290, 1.54, -.06, -84, -62), gAs=(20, -16), gAd=(20, -16))   # zampe alte e aperte, palmi in avanti, artigli fuori
    z2 = [(0, {**F0, 'segueAs': 0., 'segueAd': 0.}), (.15, dict(pos=(-.030, -.055, -.050), rot=(2, 0, -1), Ps=IN_PIEDI['Ps'], gPs=IN_PIEDI['gPs'], bocca=.15, labbro=14)), (.30, dict(Pd=IN_PIEDI['Pd'], gPd=IN_PIEDI['gPd'], pos=(0, -.120, -.145), rot=(5, 0, 0), lombi=(5, 0, 0), collo1=(24, 0, 0), collo2=(8, 0, 0), testa=(-18, 0, 0), bocca=.35, **rin, su_s=.03, su_d=.03)), (.70, dict(alto, **IN_PIEDI, bocca=1.0, **ARTIGLI, su_s=0, su_d=0)),
          (.94, dict(pos=(0, -.030, -.130), rot=(-64, 0, 1), torace=(-6, 0, 0), collo1=(26, 0, 0), testa=(4, 4, 0), bocca=1.15, As=(.300, 1.92, -.14, -92, -66), Ad=(.290, 1.86, -.10, -92, -66), sc_s=-26, sc_d=-26, giu_s=-.01, giu_d=-.01)), (1.05, dict(pos=(0, .010, .020), rot=(-34, 0, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(22, 0, 0), collo2=(16, 0, 0), testa=(-6, 0, 0), bocca=1.20, As=(.050, .86, .34, -18, -6), Ad=(.050, .84, .32, -18, -6), segueAs=.4, segueAd=.4, dentro_s=0, dentro_d=0)),
          (1.13, dict(pos=(0, -.105, .100), rot=(4, 0, 0), lombi=(5, 0, 0), dorso=(3, 0, 0), torace=(3, 0, 0), collo1=(18, 0, 0), collo2=(9, 0, 0), testa=(-20, 0, 0), bocca=.86, As=(.035, 0, .225, 0, 0), Ad=(.035, 0, .190, 0, 0), gAs=(-4, 0), gAd=(-4, 0), sc_s=-8, sc_d=-8, giu_s=0, giu_d=0, su_s=.045, su_d=.045, segueAs=0., segueAd=0.)),
          (1.17, dict(pos=(0, -.165, .105), rot=(8, 0, 0), collo1=(16, 0, 0), testa=(-19, 0, 0), su_s=.075, su_d=.075, bocca=.80)), (1.25, dict(pos=(0, -.185, .105), rot=(9, 0, 0), testa=(-18, 0, 0), su_s=.085, su_d=.085, bocca=.66)), (1.42, dict(pos=(-.020, -.090, .090), rot=(3, 0, 0), lombi=(2, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(18, 0, 0), collo2=(7, 0, 0), testa=(-16, 0, 0), bocca=.35, labbro=20, naso=.6, ciglio=.7, orecchie=(-24, 4), su_s=.02, su_d=.02, Ps=PIEDI['Ps'], gPs=PIEDI['gPs'])), (1.62, dict(pos=(0, -.050, .055), Pd=PIEDI['Pd'], gPd=PIEDI['gPd'], As=PIEDI['As'], gAs=PIEDI['gAs'], labbro=8, naso=.2)), (1.80, dict(pos=(0, -.025, .015), Ad=PIEDI['Ad'], gAd=PIEDI['gAd'], bocca=.10, labbro=2, naso=0)), (1.95, {**F0, 'segueAs': 0., 'segueAd': 0.})]
    r['attacca2'] = (1.95, lambda t: ch(z2, t), False)
    # ruggito in piedi: si alza, gonfia il petto, ruggisce scuotendo la testa, ricade pesante
    su = {**alto, **IN_PIEDI, 'As': (.260, 1.14, -.14, -40, -8), 'Ad': (.250, 1.08, -.12, -40, -8), 'gAs': (10, -12), 'gAd': (10, -12)}; ru = dict(rin, labbro=44, orecchie=(-40, 14))
    z3 = [(0, {**F0, 'segueAs': 0., 'segueAd': 0.}), (.17, dict(pos=(-.030, -.050, -.050), rot=(2, 0, -1), Ps=IN_PIEDI['Ps'], gPs=IN_PIEDI['gPs'])), (.34, dict(Pd=IN_PIEDI['Pd'], gPd=IN_PIEDI['gPd'], pos=(0, -.115, -.145), rot=(5, 0, 0), lombi=(5, 0, 0), collo1=(26, 0, 0), collo2=(8, 0, 0), testa=(-16, 0, 0), bocca=.10, su_s=.03, su_d=.03)), (.85, dict(su, bocca=.15, su_s=0, su_d=0, labbro=6, orecchie=(-10, 0))), (1.08, dict(pos=(0, -.050, -.150), rot=(-66, 0, 0), torace=(-8, 0, 0), collo1=(20, 0, 0), collo2=(20, 0, 0), testa=(10, 0, 0), bocca=.35, labbro=18, naso=.5, ciglio=.6)), (1.30, dict(pos=(0, -.060, -.105), rot=(-58, 0, 0), torace=(0, 0, 0), collo1=(27, 0, 0), collo2=(23, 0, 0), testa=(2, 0, 0), bocca=1.38, **ru, As=(.420, 1.50, -.22, -76, -50), Ad=(.410, 1.42, -.19, -76, -50), gAs=(34, -24), gAd=(34, -24))),
          (1.52, dict(testa=(0, 15, 8), collo2=(21, 7, 0), rot=(-58, 2, 1), bocca=1.40)), (1.76, dict(testa=(2, -15, -8), collo2=(22, -7, 0), rot=(-59, -2, -1), bocca=1.40)), (2.00, dict(testa=(0, 12, 7), collo2=(21, 6, 0), rot=(-58, 2, 1), bocca=1.28)), (2.22, dict(testa=(3, -7, -4), collo2=(22, -3, 0), rot=(-60, 0, 0), bocca=1.32)), (2.48, dict(testa=(8, 0, 0), collo2=(24, 0, 0), bocca=.45, labbro=22, naso=.5, As=(.220, 1.10, -.06, -20, 14), Ad=(.210, 1.06, -.04, -20, 14), gAs=(8, -8), gAd=(8, -8))),
          (2.80, dict(pos=(0, -.090, .070), rot=(3, 0, 0), lombi=(4, 0, 0), dorso=(2, 0, 0), collo1=(20, 0, 0), collo2=(8, 0, 0), testa=(-18, 0, 0), bocca=.30, As=(.010, 0, .120, 0, 0), Ad=(.010, 0, .060, 0, 0), gAs=(-4, 0), gAd=(-4, 0), dentro_s=0, dentro_d=0, sc_s=-4, sc_d=-2, giu_s=0, giu_d=0, su_s=.04, su_d=.04, segueAs=0., segueAd=0.)), (2.90, dict(pos=(0, -.120, .070), su_s=.06, su_d=.06)), (3.08, dict(pos=(-.020, -.075, .050), Ps=PIEDI['Ps'], gPs=PIEDI['gPs'])), (3.25, dict(pos=(0, -.040, .030), lombi=(1, 0, 0), dorso=(0, 0, 0), labbro=6, naso=.1, su_s=.01, su_d=.01, orecchie=(-12, 0), As=PIEDI['As'], gAs=PIEDI['gAs'], Pd=PIEDI['Pd'], gPd=PIEDI['gPd'])), (3.40, {**F0, 'segueAs': 0., 'segueAd': 0.})]
    r['ululato'] = (3.4, lambda t: ch(z3, t), False)
    # annusa la terra, raspa il terreno con gli artigli e fiuta la buca, poi si scrolla dalla testa alla coda
    naso_giu = dict(pos=(0, -.085, .020), rot=(6, 0, 0), dorso=(4, 0, 0), su_s=.05, su_d=.05, orecchie=(-6, 0))
    z4 = [(0, F0), (.80, dict(naso_giu, collo1=(46, 5, 0), collo2=(26, 5, 0), testa=(-30, 3, 0)))] + [(.80 + .22 * (i + 1), dict(testa=(-30 + 3 * (-1) ** i, 3 - 3.5 * i, 2 * (-1) ** i), collo1=(46, 5 - 2.6 * i, 0), naso=.5 * (i % 2 == 0), labbro=9 * (i % 2 == 0))) for i in range(5)]
    z4 += [(2.20, dict(pos=(.050, -.075, -.020), rot=(5, -2, -3), torace=(0, 0, -3), collo1=(38, -5, 0), collo2=(22, -5, 0), testa=(-24, -3, 0), naso=0, labbro=0, su_s=.045, su_d=.0, Ad=(-.020, .10, .100, 34, 40), gAd=(-10, 0), sc_d=-3))]
    for i in range(4):   # quattro raspate: allunga la zampa, pianta gli artigli, tira indietro e butta la terra
        t0 = 2.42 + .50 * i; k = (1., .92, 1.05, .85)[i]; z4 += [(t0, dict(pos=(.052, -.080, .015), rot=(6, 2, -3), Ad=(-.025, .115, .235 * k, 2, 6), sc_d=-5, giu_d=0, testa=(-24, -4, 1))), (t0 + .10, dict(pos=(.050, -.100, .015), rot=(8, 1, -2), Ad=(-.025, .012, .230 * k, 12, 26), collo1=(40, -5, 0))), (t0 + .27, dict(pos=(.048, -.105, -.030), rot=(7, -4, -4), Ad=(-.020, .012, -.080 * k, 30, 40), sc_d=4, giu_d=0, collo1=(42, -7, 0), testa=(-26, -5, -2))), (t0 + .37, dict(pos=(.050, -.085, -.030), rot=(5, -3, -3), Ad=(-.020, .100, -.130 * k, 62, 78), sc_d=4))]
    z4 += [(4.52, dict(pos=(.010, -.090, .020), rot=(6, 0, 0), torace=(0, 0, 0), Ad=PIEDI['Ad'], gAd=PIEDI['gAd'], sc_d=2, giu_d=0, su_s=.05, su_d=.05, collo1=(47, -4, 0), collo2=(26, -4, 0), testa=(-30, -4, 0)))] + [(4.68 + .16 * i, dict(naso=.6 * (i % 2 == 0), labbro=10 * (i % 2 == 0), testa=(-30 + 2.5 * (-1) ** i, -4 + 2 * i, 0))) for i in range(5)]
    z4 += [(5.75, dict(pos=(0, -.030, -.010), rot=(-1, 0, 0), dorso=(0, 0, 0), collo1=(18, 0, 0), collo2=(6, 0, 0), testa=(-14, 0, 0), naso=0, labbro=0, su_s=0, su_d=0))] + [(5.92 + .105 * i, dict(testa=(-14, 5 * (-1) ** i * k, 20 * (-1) ** i * k), collo2=(6, 0, 9 * (-1) ** i * k), collo1=(18, 0, -4 * (-1) ** i * k), torace=(0, 0, -7 * (-1) ** i * k), lombi=(0, 0, 5 * (-1) ** i * k), rot=(-1, 0, 2.5 * (-1) ** i * k), occhi=.7, orecchie=(-18, 12 * (-1) ** i))) for i, k in enumerate((.5, .9, 1., 1., .8, .6, .35, .15))] + [(6.95, dict(occhi=.1, testa=(-13, 0, 0), collo1=(14, 0, 0), collo2=(6, 0, 0), torace=(-1, 0, 0), lombi=(0, 0, 0), rot=(0, 0, 0), bocca=.10, orecchie=(0, 0))), (7.5, F0)]
    r['fermo2'] = (7.5, lambda t: ch(z4, t), False)
    dolore = dict(labbro=16, naso=.7, ciglio=1.25, occhi=.76, orecchie=(-48, 16))
    z5 = [(0, F0), (.08, dict(pos=(-.045, -.030, -.055), rot=(1, -7, 5), torace=(4, -10, 4), dorso=(4, -6, 2), lombi=(2, -3, 0), collo1=(18, -14, -2), collo2=(6, -14, -5), testa=(-8, -16, -16), bocca=.30, su_s=.065, sc_s=14, dentro_s=.03, su_d=.035, Ad=(.060, .025, -.070, 8, 12), **dolore)),
          (.17, dict(pos=(-.080, -.060, -.050), rot=(2, -6, 5), torace=(4, -9, 5), collo1=(21, -10, 0), collo2=(8, -9, -3), testa=(-12, -9, -9), bocca=.22, Ad=(.120, 0, -.050, 0, 0), su_d=.045, su_s=.030)), (.32, dict(pos=(-.075, -.070, -.030), rot=(1, -2, 3), torace=(1, -3, 1), dorso=(1, -1, 0), lombi=(0, 0, 0), collo1=(18, -4, 0), collo2=(7, -3, -1), testa=(-13, -3, -3), bocca=.14, occhi=.35, ciglio=1.1, su_s=.01, su_d=.015, sc_s=0, dentro_s=0, Ad=(.055, .040, -.050, 10, 16))), (.50, F0)]
    r['colpito'] = (.50, lambda t: ch(z5, t), False)
    # morte: le zampe davanti cedono, resta un attimo in ginocchio, poi crolla sul fianco come un masso e rimbalza appena
    steso = dict(att=1., terra=1., dentro_d=.05)
    z6 = [(0, F0), (.15, dict(pos=(.030, -.050, -.050), rot=(-3, 4, -5), torace=(1, -4, 3), collo1=(20, -9, 0), collo2=(8, -9, -3), testa=(-10, -10, -12), bocca=.22, **dolore)), (.36, dict(pos=(-.030, -.100, .010), rot=(3, 0, 4), collo1=(26, 4, 0), collo2=(12, 4, 0), testa=(-6, 4, 6), occhi=.5, bocca=.30)),
          (.62, dict(pos=(-.060, -.250, .030), rot=(13, 0, 10), collo1=(30, 0, 4), collo2=(14, 0, 0), testa=(-14, 0, 8), bocca=.40, As=(0, .001, .200, -58, 0), Ad=(0, .001, .160, -60, 0), att=0., terra=0., labbro=10, naso=.3, occhi=.6)),
          (.98, dict(pos=(-.50, -.52, 0), rot=(3, 0, 80), lombi=(3, 0, 0), torace=(0, 0, 0), dorso=(0, 0, 0), collo1=(16, 4, 0), collo2=(6, 4, 0), testa=(-8, 2, -4), bocca=.16, labbro=0, naso=0, ciglio=.4, **steso, As=(.13, .12, .10, 30, 30), Ad=(0, .02, .20, 14, 20), Ps=(.12, .10, .10, 12, 20), Pd=(0, .02, .04, 8, 20), orecchie=(-24, 0))),
          (1.10, dict(rot=(2, -1, 93), collo1=(12, -7, -4), collo2=(5, -5, -6), testa=(-10, -3, -10), As=(.13, .17, .12, 40, 40), Ps=(.12, .15, .12, 20, 28), occhi=.8, lingua=(-8, -5, 4, -20))), (1.21, dict(collo1=(12, -14, -8), collo2=(5, -12, -12), testa=(-10, -6, -16))), (1.30, dict(rot=(2, -1, 89), testa=(-10, -3, -16), As=(.02, .24, .13, 66, 74), Ps=(.02, .07, .10, 22, 30), Ad=(0, .10, .27, 30, 56), bocca=.10, lingua=(-10, -10, -2, -10), occhi=.92)), (1.45, dict(rot=(2, -1, 90), testa=(-10, -6, -16), As=(0, .25, .10, 74, 82))), (2.0, dict(bocca=.07, labbro=0, ciglio=.1, occhi=.98, fuori=.022, lingua=(-6, -16, 16, -26), orecchie=(-14, 0)))]
    r['morte'] = (2.0, lambda t: ch(z6, t), False)
    # caduto: buttato sul fianco, annaspa, si rigira sulla pancia e si tira su una zampa alla volta
    z7 = [(0, F0), (.11, dict(pos=(-.050, -.070, -.040), rot=(2, -4, 10), collo1=(20, -9, 0), testa=(-10, -10, -10), bocca=.30, **dolore)), (.40, dict(pos=(-.46, -.48, 0), rot=(2, 0, 76), lombi=(4, 0, 0), collo1=(12, -14, -8), collo2=(5, -12, -12), testa=(-10, -6, -16), bocca=.08, labbro=0, naso=0, ciglio=.6, **steso, As=(.13, .13, .10, 30, 30), Ad=(0, .03, .18, 14, 20), Ps=(.12, .12, .12, 12, 20), Pd=(0, .03, .05, 8, 20))),
          (.52, dict(pos=(-.50, -.52, 0), rot=(2, -1, 92), collo1=(12, -14, -8), collo2=(5, -12, -12), testa=(-10, -6, -16), bocca=.06, naso=0, ciglio=.5, occhi=.80, As=(.05, .16, .14, 46, 44), Ps=(.05, .14, .16, 26, 32))), (.68, dict(rot=(2, -1, 89), testa=(-10, -5, -16), bocca=.05, As=(.04, .12, .08, 40, 40), Ps=(.04, .10, .12, 24, 32))), (.94, dict(rot=(2, -1, 88), bocca=.05, ciglio=.7, occhi=.45, As=(.06, .12, .04, 32, 32), Ad=(0, .05, .10, 30, 30), Ps=(.10, .12, .02, 10, 20))),
          (1.10, dict(pos=(-.36, -.46, 0), rot=(1, 0, 60), collo1=(20, 0, -8), collo2=(8, 1, -8), testa=(-15, 0, -9), occhi=.2, As=(.10, .10, .14, 34, 34), Ad=(0, .05, .20, 20, 30), Ps=(.12, .02, -.14, 18, 24))), (1.42, dict(pos=(-.070, -.205, .015), rot=(2, 0, 8), lombi=(2, 0, 0), collo1=(24, 0, -5), collo2=(6, 0, 0), testa=(-22, 0, -5), att=0., terra=0., dentro_d=0., As=(0, 0, .160, -16, 0), Ad=PIEDI['Ad'], Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], gPs=(18, 0), gPd=(18, 0), su_s=.05, su_d=.05)),
          (1.72, dict(pos=(0, -.120, .010), rot=(-3, 0, 2), lombi=(4, 0, 0), collo1=(22, 0, 0), testa=(-20, 0, 0), su_s=.02, su_d=.02, As=PIEDI['As'], Ad=PIEDI['Ad'], Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], gPs=PIEDI['gPs'], gPd=PIEDI['gPd'], orecchie=(-26, 4), labbro=14, naso=.5, ciglio=.8, occhi=.1)), (1.94, dict(pos=(0, -.035, 0), rot=(0, 0, -3), torace=(0, 0, 4), testa=(-14, 0, 9))), (2.05, dict(rot=(0, 0, 2.5), torace=(0, 0, -4), testa=(-14, 0, -8))), (2.25, F0)]
    r['caduto'] = (2.25, lambda t: ch(z7, t), False)
    import moto_bestie; moto_bestie.rifai(m, r, F0, 1.)
    return {n: (d, molle(f, d, cic), cic) for n, (d, f, cic) in r.items()}
M.animazioni = animazioni

# ---------------------------------------------------------------- segni delle varianti (GR3): nodi 'acc_…', spenti finche' la variante non li chiede in tinte.json
def scolpisci_e_ricorda(m, passo=1.): global CAMPO; F, CAMPO = scolpisci(m, passo); return F, CAMPO
Q.scolpisci = scolpisci_e_ricorda
_semplifica = Q.semplifica
Q.semplifica = lambda P, F, n, lenti: _semplifica(P, F, n, [((c + V(0, 0, .02), 2.15, .16) if k == 1.55 else (c, k, r)) for c, k, r in lenti] + [(np.array(Q.telaio_testa(SM)[0]((0, 0, .188))), 1.7, .075), (np.array(Q.telaio_testa(SM)[0]((0, -.075, .150))), 1.6, .050)] * (n > 5000))   # zampe grandi: triangoli anche per dita e tallone
def fuori(o, d, da=.02, a=.75):
    """Punto della pelle uscendo da o nella direzione d, con la normale."""
    t = np.linspace(da, a, 900); q = np.array(o, float) + np.outer(t, unita(np.array(d, float))); i = np.where(CAMPO(q) > 0)[0]; p = q[i[0] if len(i) else -1]; return p, CAMPO.normale(p[None], .02)[0]
def attorno_al_corpo(z, fi): return fuori((0, .80 if z < .42 else .86, z), (np.sin(fi), np.cos(fi), 0))
def lin(c): c = np.array(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def spezza(P, F, C):
    """Facce piatte: ogni triangolo i suoi vertici."""
    P, F = np.array(P, float), np.array(F); n = unita(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); k = F.ravel(); return P[k], np.repeat(n, 3, 0), np.array(C, float)[k], np.arange(len(k)).reshape(-1, 3)

def cristallo(base, d, L, r, g, lati=6):
    """Scheggia di ghiaccio: prisma storto con la punta spostata. Alla radice e' scuro come il pelo da cui esce, in cima quasi bianco."""
    d = unita(d); u = unita(np.cross(d, V(.3, .2, 1))); v = np.cross(d, u); a = np.arange(lati) * 2 * np.pi / lati + g.uniform(0, 1); rr = r * g.uniform(.72, 1.18, lati); giro = lambda t, k: [base + d * (L * t) + (u * np.cos(x) + v * np.sin(x)) * q * k for x, q in zip(a, rr)]
    P = giro(-.16, 1.10) + giro(.20, 1.04) + giro(.66 + g.uniform(-.08, .08), .86) + [base + d * L + (u * g.normal() + v * g.normal()) * r * .25]; n = lati; F = []
    for a_ in (0, n):
        for j in range(n): k = (j + 1) % n; F += [(a_ + j, a_ + k, a_ + n + k), (a_ + j, a_ + n + k, a_ + n + j)]
    for j in range(n): F.append((2 * n + j, 2 * n + (j + 1) % n, 3 * n))
    C = [lin((.16, .22, .30))] * n + [lin((.36, .56, .72))] * n + [lin((.62, .83, .95))] * n + [lin((.95, .99, 1.))]; P, N, C, F = spezza(P, F, C); return P, N, np.concatenate([C, np.ones((len(C), 1))], 1), F

def schegge():
    """Dove spuntano i cristalli: grappoli sulla gobba, file piu' basse sulla schiena, ghiaccioli corti sotto la pancia. Sempre gli stessi a ogni distanza, dal piu' grande al piu' piccolo: da lontano spariscono solo i piccoli."""
    g = np.random.default_rng(31); R = []
    for z, fi, L in ((.30, .10, .30), (.20, -.30, .27), (.14, .38, .25), (.36, -.62, .19), (.32, .72, .18), (.05, -.10, .21), (.10, -.85, .17), (.16, .98, .16), (-.10, .22, .15), (-.24, -.18, .135), (-.40, .16, .12), (-.54, -.12, .10)):
        R.append((z, fi, L, V(.35 * np.sin(fi), .75, -.62)))
        for _ in range(3): R.append((z + g.normal(0, .035), fi + g.normal(0, .15), L * g.uniform(.38, .62), V(.8 * np.sin(fi) + g.normal(0, .25), .75, -.55 + g.normal(0, .25))))
    for i in range(10): R.append((-.32 + .058 * i, np.pi + g.normal(0, .22), g.uniform(.05, .11), V(0, -1, 0)))
    return sorted(R, key=lambda x: -x[2])
def ghiaccio(liv):
    R = []; g = np.random.default_rng(3)
    for i, (z, fi, L, dd) in enumerate(schegge() if liv == 0 else [x for x in schegge() if x[3][1] > 0][:(0, 18, 11)[liv]] + [x for x in schegge() if x[3][1] < 0][:(0, 8, 6)[liv]]): h = np.random.default_rng(200 + i); p, n = attorno_al_corpo(z, fi); giu = dd[1] < 0; R.append((p, cristallo(p, dd if giu else unita(n * .8 + dd), L, .16 * L + .006, h, 6 if L > .15 and liv == 0 else 5 if liv == 0 else 4)))
    return R

def asta(p, d, L, r, g, lancia=False, liv=0):
    """Freccia o lancia spezzata: fusto, punta scheggiata; la freccia ha ancora un po' di penne, la lancia una legatura."""
    d = unita(d); u = unita(np.cross(d, V(.2, .1, 1))); v = np.cross(d, u); n = 6 if liv == 0 else 3; a = np.arange(n) * 2 * np.pi / n; P, C, F = [], [], []
    def anelli(q, col):
        o = len(P)
        for t, k in q: P.extend([p + d * t + (u * np.cos(x) + v * np.sin(x)) * r * k for x in a]); C.extend([lin(col)] * n)
        for i in range(len(q) - 1):
            for j in range(n): x, y = o + i * n + j, o + i * n + (j + 1) % n; F.extend([(x, y, y + n), (x, y + n, x + n)])
    anelli([(-.05, 1.), (L * .5, .95), (L, .9)], (.36, .26, .17)); o = len(P) - n
    for j in range(n): P.append(p + d * (L + g.uniform(.01, .05) * (2 if lancia else 1)) + (u * np.cos(a[j]) + v * np.sin(a[j])) * r * .55); C.append(lin((.62, .50, .34))); F.append((o + j, o + (j + 1) % n, len(P) - 1))
    if lancia: anelli([(L * .10, 1.45), (L * .13, 1.6), (L * .24, 1.55), (L * .27, 1.35)], (.30, .10, .08))
    elif liv < 2:
        for x in np.arange(3) * 2 * np.pi / 3 + .4:
            w = u * np.cos(x) + v * np.sin(x); o = len(P); P.extend([p + d * L * .62 + w * r, p + d * L * .70 + w * r * 5.5, p + d * L * .93 + w * r * 5 * g.uniform(.5, 1.), p + d * L * .97 + w * r]); C.extend([lin((.50, .46, .40))] * 4); F.extend([(o, o + 1, o + 2), (o, o + 2, o + 3), (o, o + 2, o + 1), (o, o + 3, o + 2)])
    P, N, C, F = spezza(P, F, C); return P, N, np.concatenate([C, np.ones((len(C), 1))], 1), F
def ferite(liv):
    g = np.random.default_rng(5); R = []
    for z, fi, L, r, lan, dd in ((.20, .34, .46, .0150, True, (.35, .55, -.75)), (.33, -.45, .27, .0072, False, (-.35, .6, -.55)), (.06, -.62, .22, .0072, False, (-.6, .5, -.5)), (-.42, .55, .24, .0072, False, (.5, .7, -.25))): p, n = attorno_al_corpo(z, fi); R.append((p, asta(p, V(*dd) + n * .35, L, r, g, lan, liv)))
    return R

def sfregio(punti, larga, alto, testa_=False, passi=16, tinta=(.66, .47, .39), ombra=(.17, .075, .060), forza=.94):
    """Cicatrice: striscia di pelle nuda appoggiata alla superficie, larga in modo irregolare, bordi e capi trasparenti che spariscono nel pelo."""
    q = np.array(punti, float); t = np.linspace(0, 1, passi); c = np.stack([np.interp(t, np.linspace(0, 1, len(q)), q[:, j]) for j in range(2)], 1); c = np.stack([np.convolve(np.pad(c[:, j], 2, 'edge'), [.1, .2, .4, .2, .1], 'valid') for j in range(2)], 1); H = Q.telaio_testa(SM)[0]; tg = unita(np.gradient(c, axis=0)); no = np.stack([-tg[:, 1], tg[:, 0]], 1); ru = RUM.nuvole(np.stack([t * 7 + q[0, 0] * 90, t * 0, t * 0 + 3.], 1), 2); P, N, C, F = [], [], [], []; K_ = K if testa_ else 1.
    S_ = ((-1.15, 0., -.5, .5), (-.62, .55, .2, .8), (-.24, .96, 1.0, .10), (.20, .96, -1.0, .0), (.58, .55, -.2, 1.), (1.15, 0., .5, .5)); m = len(S_); r2 = RUM.nuvole(np.stack([t * 13 + q[0, 1] * 70, t * 0 + 9., t * 0], 1), 2)
    for i in range(passi):
        w = larga * (.22 + 1.05 * ru[i]) * np.sqrt(np.clip(4 * t[i] * (1 - t[i]) + .04, 0, 1)); fine = gradino(0, .16, min(t[i], 1 - t[i]))
        for s_, al, inc, ch in S_:
            y, z = c[i] + no[i] * (s_ * w + (r2[i] - .5) * larga * .7); X = np.linspace(.14, .0, 700) if testa_ else np.linspace(.46, .0, 900); Z = np.array([H((x, y, z)) for x in X[::1]]) if testa_ else np.stack([X, X * 0 + y, X * 0 + z], 1); d = np.where(CAMPO(Z) < 0)[0]; p = Z[d[0] if len(d) else -1]; n = CAMPO.normale(p[None], .008)[0]; lat = unita(np.cross(n, V(0, tg[i, 0], tg[i, 1]))); P.append(p + n * alto); N.append(unita(n + lat * inc * .8)); C.append(np.append(lin((np.array(tinta) * ch + np.array(ombra) * (1 - ch)) * (.70 + .6 * r2[i])), al * fine * forza))
    for i in range(passi - 1):
        for j in range(m - 1): a = i * m + j; F += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
    P, N, F = np.array(P), np.array(N), np.array(F); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); z = (f * N[F[:, 0]]).sum(1) < 0; F[z] = F[z][:, ::-1]; return P, N, np.array(C), F
FIANCO_T = [(((1.04, .34), (.88, .17), (.66, .05)), .030), (((1.00, .42), (.81, .24), (.58, .12)), .036), (((.92, .47), (.75, .33), (.56, .215)), .026), (((.97, -.40), (.83, -.51), (.68, -.55)), .026), (((.93, -.30), (.77, -.41), (.60, -.45)), .032)]
MUSO_T = [(((-.003, .089), (-.016, .097), (-.040, .108)), .0085), (((-.004, .071), (-.018, .079), (-.044, .088)), .0072), (((.000, .113), (-.014, .122), (-.034, .130)), .0052)]
def sfregi(liv):
    return [(None, sfregio(q, w, .016, False, (18, 9, 5)[liv])) for q, w in FIANCO_T] + ([(None, sfregio(q, w, .0016, True, (22, 9)[liv])) for q, w in MUSO_T] if liv < 2 else [])

def costole(liv):
    """L'orso affamato: ombre larghe e sfumate tra una costola e l'altra, sui due fianchi."""
    R = []; n = (8, 6, 4)[liv]; S_ = ((-1., 0.), (-.5, .5), (0., 1.), (.5, .5), (1., 0.)); m = len(S_)
    for i in range(5):
        P, N, C, F = [], [], [], []
        for t in np.linspace(0, 1, n):
            y = 1.02 - .015 * i - (.34 - .035 * i) * t; z0 = .20 - .078 * i - .05 * np.sin(np.pi * t)
            for s_, al in S_:
                z = z0 + s_ * .036; X = np.linspace(.46, 0, 900); d = np.where(CAMPO(np.stack([X, X * 0 + y, X * 0 + z], 1)) < 0)[0]; p = np.array([X[d[0]], y, z]); no = CAMPO.normale(p[None], .03)[0]; P.append(p + no * .016); N.append(unita(no + V(0, 0, -.55 * s_))); C.append(np.append(lin(np.array((.12, .075, .052))), .34 * al * np.sin(np.pi * np.clip(t, .0, 1)) ** .7))
        for i_ in range(n - 1):
            for j in range(m - 1): a = i_ * m + j; F += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
        P, N, C, F = np.array(P), np.array(N), np.array(C), np.array(F); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); z = (f * N[F[:, 0]]).sum(1) < 0; F[z] = F[z][:, ::-1]; R.append((None, (P, N, C, F))); R.append((None, (P * (-1, 1, 1), N * (-1, 1, 1), C, F[:, ::-1])))
    return R
def brina(liv):
    """Gelo sul mantello: ciuffi bianchi incrostati attorno alla radice dei cristalli (che cosi' escono dal pelo) e lungo schiena, spalle e nuca."""
    g = np.random.default_rng(21); R = []; q = [x for x in schegge() if x[3][1] > 0][:(48, 26, 0)[liv]]
    for z, fi, L, _ in q:
        for a in range((4, 2, 0)[liv]): R.append(carta(g, z + .035 + g.normal(0, .025), fi + g.normal(0, .10 + .25 * L), (.055 + .28 * L) * g.uniform(.8, 1.2), .75, (.42, .50, .58), (.93, .97, 1.), 1.0 + .5 * liv, False))
    n = (150, 70, 0)[liv]
    for z, fi in zip(g.uniform(-.70, .60, n), np.clip(g.normal(0, .55, n), -1.25, 1.25)): R.append(carta(g, z, fi, .17 * g.uniform(.7, 1.4), .17, (.40, .46, .52), (.90, .95, 1.), .80 + .5 * liv, False))
    for _, x in R: x[2][:2, 3] = 0.; x[2][:, :3] *= (2.7, 1.6, 1.)   # nasce trasparente dal mantello; il bianco compensa l'azzurro della variante
    return R
def carta(g, z, fi, L, alzata, c0, c1, largo=1., due=True):
    """Un ciuffo di pelo a due facce con la stessa luce della pelle sotto."""
    p, no = attorno_al_corpo(z, fi); d = unita(no * alzata + V(0, -.12 * abs(np.sin(fi)), -.85) + g.normal(0, .10, 3)); lt = unita(np.cross(d, no) + no * g.normal(0, .35)); w = L * .17 * largo; c = g.integers(0, 4); k = g.uniform(.85, 1.1); P, U, C = [], [], []
    for f in (0., 1.):
        for s_ in (-1, 1): P.append(p - no * .004 + d * L * (f - .10) - V(0, .10 * L * f * f, 0) + lt * s_ * w); U.append(((c + .5 + .47 * s_) / Q.COLONNE, .01 + .98 * f)); C.append(np.append(lin(np.clip((np.array(c0) * (1 - f) + np.array(c1) * f) * k, 0, 1)), 1.))
    if not due: F = np.array([(0, 1, 3), (0, 3, 2)]); return p, (np.array(P), np.tile(unita(no + V(0, .25, 0)), (4, 1)), np.array(C), F if np.dot(np.cross(P[1] - P[0], P[3] - P[0]), no) > 0 else F[:, ::-1], np.array(U))
    return p, (np.array(P * 2), np.tile(unita(no + V(0, .25, 0)), (8, 1)), np.array(C * 2), np.array([(0, 1, 3), (0, 3, 2), (4, 7, 5), (4, 6, 7)]), np.array(U * 2))

def irto(liv):
    """Pelo ritto sulla schiena, dalla nuca alla groppa: carte alte della stessa trama dei ciuffi."""
    g = np.random.default_rng(9); n = (270, 110, 120)[liv]; R = []; b0, b1 = np.array(TINTA['bruno']) * .9, np.array(TINTA['bruno']) * .7 + np.array(TINTA['oro']) * .45
    for i in range(n): z = g.uniform(-.62, .60); gob = np.exp(-((z - .25) / .22) ** 2); R.append(carta(g, z, g.normal(0, .17), (.085 + .085 * gob) * g.uniform(.7, 1.25), .62 + .30 * gob, b0, b1, (.85, 1.35, .95)[liv]))
    if liv == 2:
        for p, q in R: q[0][3::4] = q[0][2::4] = (q[0][2] + q[0][3]) / 2   # senza trama ogni ciuffo diventa una punta
    return R

def aggiungi(percorso, sk, corpo, liv, SFONDO=None):
    """Aggiunge al .glb i pezzi delle varianti: ognuno un nodo legato allo stesso scheletro. I pezzi rigidi prendono il peso del punto in cui sono piantati."""
    import json, struct; b = open(percorso, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); buf = bytearray(b[28 + n:]); P0, W0 = corpo['P'], corpo['W']
    def A(a, tipo, ct, tgt, mm=False):
        while len(buf) % 4: buf.append(0)
        j['bufferViews'].append(dict(buffer=0, byteOffset=len(buf), byteLength=a.nbytes, target=tgt)); buf.extend(a.tobytes()); r = dict(bufferView=len(j['bufferViews']) - 1, componentType=ct, count=len(a), type=tipo)
        if mm: r['min'], r['max'] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        j['accessors'].append(r); return len(j['accessors']) - 1
    f32 = lambda a: np.ascontiguousarray(a, np.float32); radice = next(x for x in j['nodes'] if x['name'] == NOME); tri = {}; pelo = next((x['pbrMetallicRoughness']['baseColorTexture']['index'] for x in j['materials'] if x['name'] == 'pelo'), None)
    MAT = dict(acc_ghiaccio=dict(name='occhi', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.12), emissiveFactor=[.03, .07, .10]), acc_ferite=dict(name='legno', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.8)), acc_sfregi=dict(name='occhi', alphaMode='BLEND', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.5)), acc_irto=dict(name='pelo', alphaMode='MASK', alphaCutoff=.35, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.85, **({'baseColorTexture': dict(index=pelo)} if pelo is not None else {}))))
    MAT['acc_sfregi'] = dict(name='pelo', alphaMode='MASK', alphaCutoff=.02, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.6)); MAT['acc_costole'] = dict(MAT['acc_sfregi'], name='pelo', alphaMode='MASK', alphaCutoff=.02, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1.)); MAT['acc_brina'] = dict(MAT['acc_irto'], alphaCutoff=.02)   # 'pelo': bordi sfumati e niente ombra portata
    for nome, fa in (('acc_ghiaccio', ghiaccio), ('acc_ferite', ferite), ('acc_sfregi', sfregi), ('acc_irto', irto), ('acc_costole', costole), ('acc_brina', brina)):
        if nome == 'acc_brina' and pelo is None: continue
        X = [[] for _ in range(6)]; o = 0
        for piede_, q in fa(liv):
            P, N, C, F = q[:4]; vic = lambda p: W0[((P0 - p) ** 2).sum(1).argmin()]; W = np.tile(vic(piede_), (len(P), 1)) if piede_ is not None else np.array([vic(p) for p in P]); [x.append(v) for x, v in zip(X, (P, N, C, W, F + o, q[4] if len(q) > 4 else np.zeros((len(P), 2))))]; o += len(P)
        P, N, C, W, F, U = map(np.concatenate, X); J_ = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J_, 1); w = w / w.sum(1, keepdims=True); at = dict(POSITION=A(f32(P), 'VEC3', 5126, 34962, True), NORMAL=A(f32(N), 'VEC3', 5126, 34962), COLOR_0=A(f32(C), 'VEC4', 5126, 34962), JOINTS_0=A(np.ascontiguousarray(np.where(w > 0, J_, 0), np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=A(f32(w), 'VEC4', 5126, 34962))
        if nome in ('acc_irto', 'acc_brina') and pelo is not None: at['TEXCOORD_0'] = A(f32(U), 'VEC2', 5126, 34962)
        j['materials'].append(MAT[nome]); j['meshes'].append(dict(name=nome[4:] + '_forma', primitives=[dict(attributes=at, indices=A(np.ascontiguousarray(F.ravel(), np.uint32), 'SCALAR', 5125, 34963), material=len(j['materials']) - 1)])); j['nodes'] += [dict(name=nome, children=[len(j['nodes']) + 1], extras=dict(accessorio=True)), dict(name=nome[4:] + '_pezzo', mesh=len(j['meshes']) - 1, skin=0)]; radice['children'].append(len(j['nodes']) - 2); tri[nome] = len(F)
    while len(buf) % 4: buf.append(0)
    j['buffers'][0]['byteLength'] = len(buf); js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf); print('  varianti:', tri)
_scrivi = Q.scrivi_glb
def scrivi(percorso, nome, sk, parti, tx, an, extra): _scrivi(percorso, nome, sk, parti, tx, an, extra); aggiungi(percorso, sk, parti[0][1], int(extra['livello']))
Q.scrivi_glb = scrivi

LIVELLI = [('', 8900, 3250, 1024, 5), ('_l1', 2350, 300, 512, 5), ('_l2', 1300, 0, 512, 3)]
if __name__ == '__main__': prova = '--prova' in sys.argv; sys.argv = sys.argv[:1]; Q.crea(SM, LIVELLI[:1] if prova else LIVELLI, comprimi=not prova)
