"""Cinghiale. Ricrea tutto da zero: python3 art/sorgenti/mostri/cinghiale.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q
from quadrupedi import Testa, bocca_giu, locale, mescola, gruppi, finiture, RUM, RUM2
from lupo import zampa

NOME = 'cinghiale'; ULULA = False; FIANCO = .185
ANDATURE = dict(passo=1.05, corsa=5.2, Tp=.90, Tc=.44)
G = dict(bacino=(0, .600, -.42), lombi=(0, .640, -.20), dorso=(0, .660, .03), torace=(0, .650, .21), collo1=(0, .640, .34), collo2=(0, .650, .455), testa=(0, .650, .55),
         coda1=(0, .610, -.585), coda2=(0, .550, -.615), coda3=(0, .490, -.625), coda4=(0, .430, -.625), coda5=(0, .380, -.62), codaF=(0, .330, -.615),
         scapola=(.075, .74, .22), omero=(.120, .500, .370), avambraccio=(.118, .385, .240), mano=(.100, .185, .258), ditaA=(.100, .060, .272), puntaA=(.100, .012, .315),
         femore=(.085, .560, -.42), tibia=(.125, .400, -.300), piede=(.105, .225, -.480), ditaP=(.105, .060, -.452), puntaP=(.105, .012, -.405))
COLPI = dict(attacca1=.50, attacca2=.86)
TESTA = dict(incl=.42, scala=1.08, occhio=(.0560, .034, .085), r_occhio=.0100, sguardo=(.90, .12, .40), bocca=(0, -.068, .070), apertura=.17, sotto=.012, largo_bocca=.036, bocca_fine=.318, naso_z=.35, naso_zona=(.322, -.09, .05), naso_colore=(.20, .140, .125), taglio=.15, perno=.01, orecchio=(.062, .068, -.05))

def zoccolo(F, g, davanti):
    o, d = ('ditaA_s', g['ditaA']) if davanti else ('ditaP_s', g['ditaP']); x, y, z = d
    for s in (-1, 1): F.fuso(o, (x + s * .0125, .046, z + .006), (x + s * .0155, .013, z + .036), (.0135, .021), (.0125, .0125), .005); F.uovo(o, (x + s * .016, .068, z - .022), (.0085, .013, .010), .010)

def corpo(F, g):
    F.tubo([('torace', (0, .500, .40), (.090, .110)), ('torace', (0, .550, .28), (.162, .228)), ('dorso', (0, .545, .12), (.190, .252)), ('dorso', (0, .542, -.05), (.190, .238)), ('lombi', (0, .555, -.21), (.170, .205)), ('bacino', (0, .575, -.38), (.142, .165)), ('bacino', (0, .560, -.51), (.090, .115))], .05)
    F.tubo([('collo1', (0, .755, .38), (.050, .050)), ('torace', (0, .800, .24), (.060, .060)), ('dorso', (0, .775, .06), (.055, .050)), ('lombi', (0, .725, -.12), (.045, .035))], .07)     # gobba e criniera
    F.tubo([('torace', (0, .600, .30), (.145, .195)), ('collo1', (0, .610, .41), (.130, .170)), ('collo2', (0, .625, .51), (.110, .135)), ('testa', (0, .640, .60), (.085, .095))], .06)
    F.tubo([('scapola_s', (.085, .720, .200), (.045, .080)), ('scapola_s', (.125, .610, .290), (.058, .110)), ('omero_s', (.132, .500, .325), (.056, .090)), ('omero_s', (.128, .430, .270), (.046, .066)), ('avambraccio_s', (.119, .370, .243), (.036, .046)), ('avambraccio_s', (.108, .280, .250), (.027, .033)), ('mano_s', (.100, .190, .257), (.025, .028)),
            ('mano_s', (.100, .125, .264), (.0195, .0210)), ('ditaA_s', (.100, .062, .272), (.0245, .0235))], .04); zoccolo(F, g, True)
    F.tubo([('femore_s', (.075, .610, -.38), (.060, .135)), ('femore_s', (.115, .510, -.365), (.068, .130)), ('femore_s', (.128, .420, -.325), (.052, .080)), ('tibia_s', (.122, .350, -.355), (.038, .054)), ('tibia_s', (.110, .280, -.430), (.026, .033)), ('piede_s', (.105, .222, -.480), (.0235, .0300)), ('piede_s', (.105, .140, -.466), (.0190, .0215)), ('ditaP_s', (.105, .062, -.452), (.0240, .0230))], .05)
    F.tubo([('femore_s', (.080, .570, -.50), (.045, .055)), ('femore_s', (.105, .440, -.450), (.036, .055)), ('tibia_s', (.108, .260, -.500), (.010, .012))], .05); zoccolo(F, g, False)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.022, .015, .011, .010, .013, .006]; F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .025)

def testa(F, H, D):
    t = Testa(sys.modules[__name__], F, H, D); f, u, J, M = t.f, t.u, t.J, 'mandibola'
    u((0, .020, -.020), (.080, .080, .100), .04); f((0, .034, .03), (0, -.010, .305), (.054, .046), (.028, .026), .04); f((0, -.012, .05), (0, -.042, .300), (.060, .058), (.036, .034), .03)     # cuneo lungo e dritto
    f((.050, -.030, -.03), (.046, -.045, .10), (.044, .075), (.030, .040), .04); f((.040, .044, .045), (.054, .046, .085), (.022, .014), (.018, .011), .015)                                            # ganasce, arcata
    f((.028, -.056, .12), (.024, -.062, .300), (.022, .016), (.018, .013), .015); u((.036, -.054, .245), (.017, .019, .030), .015)                                                           # labbro rialzato sulla zanna
    u((0, -.037, .318), (.046, .043, .017), .010); u((0, -.037, .640), (.30, .30, .307), .004, -1); u((.0150, -.036, .334), (.0085, .0110, .016), .003, -1)                # grugno a disco
    f((.046, -.062, .01), J(.034, .06), (.018, .036), (.018, .024), .025, o=M); f(J(.029, .05), J(.016, .225), (.0150, .0190), (.0135, .0130), .014, o=M); f(J(0, .04, .004), J(0, .228, .001), (.028, .015), (.0190, .0115), .016, o=M)
    t.occhio(.008, .62); t.orecchio((.062, .070, -.045), (.104, .172, -.075), (.040, .043, .030, .006), (.022, .017, .010, .004), lat=(.80, -.30, -.50))

PELO = dict(sottile=.0046, lungo=.050, largo=.24, rilievo=1.6, dritto=True); LARGO = .24; ALTO = .24; MUSO = .45; LENTE = 1.7
J_ = lambda x, a, g=0: bocca_giu(TESTA, x, a, g)
def denti(T):
    R = [('testa', (.036, -.070, .232), (.074, .012, .246), .0105, (-.024, .020, 0)), ('testa', (.038, -.064, .200), (.062, -.030, .206), .0088, (-.010, .010, 0))]   # zanne ricurve in fuori e in su
    for x, z, h, r in ((.012, .300, .008, .0040), (.004, .304, .008, .0038), (.026, .17, .008, .0050), (.028, .14, .009, .0055)): R.append(('testa', (x, -.066, z), (x, -.070 - h, z), r, (0, 0, 0)))
    for x, a, h, r in ((.005, .226, .010, .0038), (.012, .222, .009, .0038), (.022, .11, .008, .0050)): R.append(('mandibola', J_(x, a, -.006), J_(x, a, -.010 - h), r, (0, 0, 0)))
    return R
TESTA.update(lingua=[J_(0, .03, -.004), J_(0, .09, -.007), J_(0, .14, -.007), J_(0, .18, -.005), J_(0, .205, -.003)], largo_lingua=.014)

def folto(p, n, W, sk, HD):
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); ax = np.abs(p[:, 0]); cresta = gradino(.075, .02, ax) * gradino(.5, .9, n[:, 1]) * b('collo1', 'collo2', 'torace', 'dorso', 'testa') * (h[:, 2] < .02); tr = b('torace', 'dorso', 'lombi', 'bacino', 'collo1', 'collo2') + d2('scapola', 'omero', 'femore'); coda = b('coda4', 'coda5')
    ga = d2('avambraccio', 'tibia', 'mano', 'piede', 'ditaA', 'ditaP'); gn = b('testa') * gradino(.01, -.03, h[:, 2]) * (h[:, 1] < .02); den = 4.5 * cresta + tr * .62 + 1.2 * coda + .9 * gn; den = den * (ga < .3) * ((b('testa', 'mandibola', 'orecchio_s', 'orecchio_d') < .5) | (gn > .4) | (cresta > .3)); return den, np.maximum(.056 * tr + .085 * cresta + .06 * coda + .045 * gn, .03), .17 + .50 * cresta + .1 * gn

C = {k: np.array(v) for k, v in dict(bruno=(.305, .235, .175), scuro=(.135, .108, .092), chiaro=(.500, .415, .320), nero=(.070, .062, .060), punta=(.590, .490, .370)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Setole bruno scure con punte paglierine, zampe e muso quasi neri, guance chiare."""
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); te = b('testa', 'mandibola'); ore = d2('orecchio'); N1 = RUM.nuvole(p * 8, 3) - .5; N2 = RUM2.nuvole(p * 30, 2) - .5; y = p[:, 1] - .60 + N1 * .16
    col = mescola(np.tile(C['bruno'], (len(p), 1)), C['scuro'], gradino(.02, .20, y)); col = mescola(col, C['scuro'], gradino(-.10, -.24, y) * .6); st = RUM.nuvole(p * [60, 20, 20], 2); col = mescola(col, C['punta'], gradino(.50, .80, st) * .26 * gradino(-.28, .0, y))
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); col = mescola(col, C['nero'], np.clip(zam * 1.2, 0, 1) * gradino(.40, .26, p[:, 1]) * .9)
    f = mescola(np.tile(C['bruno'] * .92, (len(p), 1)), C['scuro'] * .85, gradino(.10, .24, h[:, 2] + N2 * .05)); f = mescola(f, C['chiaro'], np.exp(-(((h[:, 1] + .045) / .032) ** 2 + ((h[:, 2] - .10) / .065) ** 2)) * .75); f = mescola(f, C['punta'], gradino(.55, .75, st) * .35); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); col = mescola(col, mescola(np.tile(C['scuro'], (len(p), 1)), np.array([.36, .26, .22]), dentro * .8), np.clip(ore * 1.1, 0, 1)); col = col * (.42 + 1.10 * A[:, None]) * (1 + N1[:, None] * .25) * (1 + N2[:, None] * .2)
    x = np.abs(p[:, 1] - .62 - .9 * (p[:, 2] + .10)); g = (p[:, 0] > .05) * gradino(.006, .002, x) * (np.abs(p[:, 2] + .10) < .07); col = mescola(col, np.array([.40, .28, .25]), g * .7)                                                          # vecchio taglio sul fianco
    zo = d2('ditaA', 'ditaP') * gradino(.040, .032, p[:, 1]); col, r, ril = finiture(sys.modules[__name__], col, .74 + .14 * A, np.ones(len(p)), p, n, h, W, sk, HD, C['nero']); col = mescola(col, np.array([.11, .095, .085]) * (.7 + .6 * N2[:, None] + .3), zo); return np.clip(col, 0, 1), np.where(zo > .5, .42, r), ril * (1 - zo)
def colora_pezzo(k, p, n, c): return Q.pezzo_comune(k, p, n, c, ((.42, .20, .07), (.20, .09, .03)), dente=(.84, .77, .60))

def animazioni_proprie(r, F0, k, chiavi):
    """Incornata dal basso in alto con le zanne; carica con testa bassa."""
    inc = [(0, F0), (.28, dict(pos=(0, -.05 * k, -.10 * k), rot=(3, 0, 0), collo1=(20, 0, 0), collo2=(14, 0, 0), testa=(8, 0, -10), sc_s=8, sc_d=8, orecchie=(-20, 0), bocca=.3)), (.42, dict(pos=(0, -.03 * k, .20 * k), rot=(-2, 0, 0), collo1=(16, 0, 0), collo2=(8, 6, 0), testa=(-4, 6, -14), As=(0, 0, .22 * k, -6, 0), Ad=(0, 0, .16 * k, -6, 0), Ps=(0, 0, 0, 26, 8), Pd=(0, 0, 0, 26, 8))),
           (.52, dict(pos=(0, .01 * k, .26 * k), rot=(-8, 0, 0), collo1=(-8, 0, 0), collo2=(-14, -10, 0), testa=(-26, -10, 20), bocca=.9)), (.66, dict(collo1=(-2, 0, 0), collo2=(-6, -6, 0), testa=(-16, -6, 12))), (.86, dict(pos=(0, -.02 * k, .10 * k), rot=(0, 0, 0), collo1=(10, 0, 0), collo2=(4, 0, 0), testa=(-10, 0, 0), bocca=.1, As=(0, .05 * k, .10 * k, 30, 25), Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0))), (.96, dict(As=(0, 0, 0, 0, 0), Ad=(0, .05 * k, .08 * k, 30, 25))), (1.05, F0)]
    d, f, c = r['corre']
    def corre(t): q = f(t); q['collo1'] = (q['collo1'][0] * .45 - 4, 0, 0); q['collo2'] = (q['collo2'][0] - 6, 0, 0); return q   # muso lungo: testa piu' alta, non tocca terra
    r['corre'] = (d, corre, c); r['attacca1'] = (1.05, lambda t: chiavi(inc, t), False)
    car = [(0, F0), (.20, dict(pos=(0, -.03 * k, -.06 * k), collo1=(22, 0, 0), collo2=(16, 0, 0), testa=(6, 0, 0), Ad=(0, .10 * k, .06 * k, 45, 40), bocca=.3, orecchie=(-25, 0))), (.32, dict(Ad=(0, .01 * k, -.12 * k, 40, 10))), (.42, dict(Ad=(0, .10 * k, .04 * k, 45, 40))), (.54, dict(Ad=(0, .01 * k, -.12 * k, 40, 10), pos=(0, -.07 * k, -.14 * k), lombi=(6, 0, 0))),
           (.72, dict(pos=(0, .02 * k, .22 * k), rot=(-5, 0, 0), lombi=(-5, 0, 0), As=(0, .10 * k, .26 * k, 30, 20), Ad=(0, .08 * k, .20 * k, 30, 20), Ps=(0, 0, 0, 38, 12), Pd=(0, 0, 0, 38, 12))), (.84, dict(pos=(0, -.04 * k, .34 * k), rot=(3, 0, 0), As=(0, 0, .34 * k, -8, 0), Ad=(0, 0, .28 * k, -8, 0), collo1=(10, 0, 0), collo2=(0, 0, 0), testa=(-14, 0, 0), bocca=.9)), (.95, dict(collo1=(-6, 0, 0), collo2=(-10, 0, 0), testa=(-22, 0, 8), rot=(-5, 0, 0))),
           (1.20, dict(pos=(0, -.02 * k, .12 * k), rot=(0, 0, 0), lombi=(0, 0, 0), collo1=(10, 0, 0), collo2=(4, 0, 0), testa=(-10, 0, 0), bocca=.1, As=(0, .05 * k, .14 * k, 30, 25), Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0))), (1.32, dict(As=(0, 0, 0, 0, 0), Ad=(0, .05 * k, .10 * k, 30, 25))), (1.45, F0)]
    r['attacca2'] = (1.45, lambda t: chiavi(car, t), False)

if __name__ == '__main__': Q.crea(sys.modules[__name__])
