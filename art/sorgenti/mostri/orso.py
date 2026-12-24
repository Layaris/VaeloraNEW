"""Orso Bruno. Ricrea tutto da zero: python3 art/sorgenti/mostri/orso.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *
import quadrupedi as Q
from quadrupedi import Testa, bocca_giu, locale, mescola, gruppi, finiture, RUM, RUM2
from lupo import zampa

NOME = 'orso'; ULULA = True; FIANCO = .27; GROSSO = 1.2
ANDATURE = dict(passo=1.15, corsa=5.0, Tp=1.20, Tc=.58)
G = dict(bacino=(0, .800, -.58), lombi=(0, .850, -.29), dorso=(0, .880, .02), torace=(0, .870, .30), collo1=(0, .860, .47), collo2=(0, .890, .62), testa=(0, .930, .75),
         coda1=(0, .840, -.79), coda2=(0, .800, -.83), coda3=(0, .765, -.85), coda4=(0, .735, -.86), coda5=(0, .710, -.865), codaF=(0, .685, -.865),
         scapola=(.110, 1.000, .29), omero=(.190, .720, .450), avambraccio=(.200, .490, .290), mano=(.180, .175, .335), ditaA=(.180, .065, .400), puntaA=(.180, .020, .510),
         femore=(.130, .740, -.58), tibia=(.200, .420, -.420), piede=(.180, .150, -.640), ditaP=(.180, .060, -.500), puntaP=(.180, .020, -.390))
COLPI = dict(attacca1=.48, attacca2=1.16)
TESTA = dict(incl=.22, scala=1.50, occhio=(.0500, .022, .098), r_occhio=.0098, sguardo=(.72, .12, .68), bocca=(0, -.050, .060), apertura=.28, sotto=.014, largo_bocca=.044, bocca_fine=.203, naso_z=.222, naso_zona=(.2010, -.024, .05), taglio=.18, perno=.005, orecchio=(.080, .070, -.045))

def corpo(F, g):
    F.tubo([('torace', (0, .690, .50), (.150, .170)), ('torace', (0, .740, .34), (.235, .290)), ('dorso', (0, .745, .12), (.262, .305)), ('dorso', (0, .750, -.12), (.268, .295)), ('lombi', (0, .765, -.34), (.255, .275)), ('bacino', (0, .770, -.56), (.225, .240)), ('bacino', (0, .740, -.73), (.130, .160))], .06)
    F.tubo([('collo1', (0, 1.000, .46), (.085, .075)), ('torace', (0, 1.055, .32), (.115, .085)), ('dorso', (0, 1.010, .12), (.10, .065))], .09)                                                      # gobba delle spalle
    F.tubo([('torace', (0, .800, .36), (.210, .255)), ('collo1', (0, .825, .51), (.185, .220)), ('collo2', (0, .870, .65), (.155, .175)), ('testa', (0, .920, .77), (.120, .125))], .08)
    F.tubo([('scapola_s', (.115, .980, .270), (.070, .120)), ('scapola_s', (.185, .850, .360), (.095, .160)), ('omero_s', (.205, .700, .405), (.095, .140)), ('omero_s', (.206, .570, .335), (.082, .110)), ('avambraccio_s', (.200, .460, .297), (.070, .084)), ('avambraccio_s', (.190, .320, .312), (.057, .066)), ('mano_s', (.181, .180, .335), (.050, .053)), ('mano_s', (.180, .120, .365), (.052, .042)), ('ditaA_s', (.180, .070, .405), (.060, .038))], .06); piede(F, g, True)
    F.tubo([('femore_s', (.110, .800, -.53), (.100, .190)), ('femore_s', (.180, .640, -.510), (.115, .185)), ('femore_s', (.205, .480, -.450), (.090, .125)), ('tibia_s', (.198, .360, -.480), (.068, .086)), ('tibia_s', (.186, .240, -.560), (.052, .060)), ('piede_s', (.180, .140, -.620), (.048, .054)), ('piede_s', (.180, .080, -.570), (.050, .046)), ('ditaP_s', (.180, .062, -.495), (.056, .038))], .07); piede(F, g, False)
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.055, .050, .042, .034, .026, .008]; F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .05)

def piede(F, g, davanti):
    """Pianta larga con cinque dita; dietro appoggia anche il tallone."""
    o, m, d, p = ('ditaA_s', 'mano_s', g['ditaA'], g['puntaA']) if davanti else ('ditaP_s', 'piede_s', g['ditaP'], g['puntaP']); x, y, z = d; av = p[2] - z
    for i, l in enumerate((.74, .92, 1., .96, .80)): dx = (i - 2) * .0265; F.fuso(o, (x + dx * .9, .048, z + .01), (x + dx * 1.08, .030, z + av * .72 * l), .026, .0215, .014)
    F.uovo(o, (x, .034, z + .005), (.062, .034, .050), .025)
    if not davanti: F.tubo([('piede_s', (x, .045, z - .02), (.052, .042)), ('piede_s', (x, .044, z - .13), (.046, .040))], .04)

def testa(F, H, D):
    t = Testa(sys.modules[__name__], F, H, D); f, u, J, M = t.f, t.u, t.J, 'mandibola'
    u((0, .018, -.012), (.102, .090, .110), .04); f((0, .050, .035), (0, .034, .078), (.064, .044), (.046, .034), .035); f((.062, -.026, -.04), (.058, -.030, .055), (.060, .072), (.034, .044), .045)               # cranio largo, ganasce potenti
    f((0, -.010, .085), (0, -.016, .180), (.0540, .0520), (.0420, .0390), .026); f((.026, -.036, .09), (.021, -.038, .182), (.0280, .0190), (.0235, .0155), .014); f((0, .018, .09), (0, .012, .184), (.022, .016), (.020, .013), .016)
    f((.020, .036, .076), (.052, .031, .088), (.018, .012), (.016, .010), .024); u((0, -.002, .203), (.0265, .0205, .0170), .007); u((.0140, -.0030, .2215), (.0070, .0062, .009), .003, -1)
    f((.056, -.050, .01), J(.040, .05), (.022, .040), (.021, .027), .025, o=M); f(J(.035, .04), J(.0170, .122), (.0180, .0210), (.0155, .0150), .014, o=M); f(J(0, .03, .004), J(0, .124, .001), (.034, .015), (.0205, .0125), .016, o=M)
    t.occhio(.008, .64); t.orecchio((.082, .064, -.045), (.108, .104, -.050), (.027, .031, .028, .016), (.024, .021, .017, .011), .80, op_k=.02)

PELO = dict(sottile=.0052, lungo=.055, largo=.32, rilievo=1.3); LARGO = .36; ALTO = .34; MUSO = .44; LENTE = 1.8
J_ = lambda x, a, g=0: bocca_giu(TESTA, x, a, g)
def denti(T):
    R = []
    for x, z, h, r in ((.026, .168, .032, .0072), (.005, .187, .010, .0036), (.015, .183, .012, .0040), (.033, .140, .011, .0050), (.036, .115, .013, .0056)): R.append(('testa', (x, -.048, z), (x * 1.02, -.051 - h, z + .001), r, (0, 0, .007 if h > .02 else 0)))
    for x, a, h, r in ((.019, .117, .028, .0066), (.005, .129, .009, .0036), (.028, .09, .010, .0048), (.032, .065, .012, .0055)): R.append(('mandibola', J_(x, a, -.006), J_(x * 1.05, a + .001, -.010 - h), r, (0, 0, .006 if h > .02 else 0)))
    return R
TESTA.update(lingua=[J_(0, .01, -.004), J_(0, .04, -.009), J_(0, .07, -.010), J_(0, .10, -.007), J_(0, .118, -.004)], largo_lingua=.020)
def unghie(G):
    R = []
    for o, d, p, L in (('ditaA', G['ditaA'], G['puntaA'], .062), ('ditaP', G['ditaP'], G['puntaP'], .042)):
        for i, l in enumerate((.74, .92, 1., .96, .80)): dx = (i - 2) * .0265; a = (d[0] + dx * 1.08, .036, d[2] + (p[2] - d[2]) * .72 * l + .014); R.append((o, a, (a[0] + dx * .06, .006, a[2] + L), .0090, (0, -.012, 0)))
    return R

def folto(p, n, W, sk, HD):
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); su = gradino(-.1, .7, n[:, 1]); collo = b('collo1', 'collo2'); tr = b('torace', 'dorso', 'lombi', 'bacino', 'coda1', 'coda2', 'coda3', 'coda4', 'coda5') + d2('scapola', 'omero', 'femore'); gobba = b('torace', 'collo1') * gradino(.95, 1.05, p[:, 1])
    gu = b('testa', 'mandibola') * gradino(.03, -.03, h[:, 2]); br = d2('avambraccio', 'tibia') * gradino(.22, .30, p[:, 1]); pi = d2('mano', 'piede', 'ditaA', 'ditaP'); den = collo + tr * (.75 + .2 * su) + .8 * gu + .6 * br + .5 * gobba; den = den * (pi < .3) * ((b('testa', 'mandibola', 'orecchio_s', 'orecchio_d') < .45) | (gu > .4))
    return den, np.maximum(.105 * tr + .115 * collo + .060 * gu + .070 * br + .02 * gobba, .04), .12 + .06 * collo + .05 * gobba

C = {k: np.array(v) for k, v in dict(bruno=(.335, .215, .130), scuro=(.165, .105, .070), chiaro=(.560, .405, .260), nero=(.060, .052, .050), muso=(.520, .400, .280)).items()}
def colora(p, n, d, W, sk, HD, A, ao):
    """Bruno caldo, zampe scure, gobba e testa con punte dorate, muso chiaro."""
    b, d2 = gruppi(W, sk); h = locale(sys.modules[__name__], p, HD); te = b('testa', 'mandibola'); ore = d2('orecchio'); N1 = RUM.nuvole(p * 5.5, 3) - .5; N2 = RUM2.nuvole(p * 24, 2) - .5; y = p[:, 1] - .80 + N1 * .22
    col = mescola(np.tile(C['bruno'], (len(p), 1)), C['scuro'], gradino(-.02, -.36, y) * .9); st = RUM.nuvole(p * [26, 11, 11], 2); col = mescola(col, C['chiaro'], gradino(.05, .28, y) * (.35 + .5 * gradino(.45, .65, st)) * b('torace', 'dorso', 'collo1', 'collo2', 'lombi')); col = mescola(col, C['chiaro'], gradino(.54, .72, st) * .28)
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); col = mescola(col, C['scuro'] * .75, np.clip(zam * 1.1, 0, 1) * gradino(.50, .25, p[:, 1]) * .85)
    f = mescola(np.tile(C['bruno'] * 1.08, (len(p), 1)), C['chiaro'], gradino(.03, .08, h[:, 1]) * .35); f = mescola(f, C['muso'], gradino(.085, .125, h[:, 2] + N2 * .03) * .85); o = np.array(TESTA['occhio']); r = np.linalg.norm((np.stack([np.abs(h[:, 0]), h[:, 1], h[:, 2]], 1) - o), axis=1); f = mescola(f, C['scuro'], gradino(.036, .014, r) * .8); col = mescola(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); col = mescola(col, mescola(np.tile(C['bruno'] * .8, (len(p), 1)), C['scuro'], dentro * .8), np.clip(ore * 1.1, 0, 1)); col = col * (.55 + .85 * A[:, None]) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .16)
    return finiture(sys.modules[__name__], col, .80 + .12 * A, np.ones(len(p)), p, n, h, W, sk, HD, C['nero'])
def colora_pezzo(k, p, n, c): return Q.pezzo_comune(k, p, n, c, ((.36, .19, .07), (.16, .08, .03)), unghia=(.20, .16, .12), dente=(.86, .79, .64))

def animazioni_proprie(r, F0, k, chiavi):
    """Si alza in piedi e abbatte le zampe; al posto dell'ululato un ruggito in avanti."""
    al = [(0, F0), (.30, dict(pos=(0, -.10 * k, -.10 * k), rot=(4, 0, 0), collo1=(18, 0, 0), testa=(-6, 0, 0), bocca=.3)), (.72, dict(pos=(0, .02 * k, .02 * k), rot=(-56, 0, 0), lombi=(-5, 0, 0), dorso=(-4, 0, 0), torace=(2, 0, 0), collo1=(24, 0, 0), collo2=(22, 0, 0), testa=(6, 0, 0), bocca=1.4, As=(.05 * k, 1.16 * k, .02 * k, -20, 20), Ad=(-.05 * k, 1.10 * k, .06 * k, -20, 20), sc_s=-30, sc_d=-30, Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0), orecchie=(-20, 0))),
          (.98, dict(rot=(-60, 0, 2), testa=(2, 6, 0), As=(.05 * k, 1.26 * k, .06 * k, -60, -20), Ad=(-.05 * k, 1.22 * k, .08 * k, -60, -20))), (1.16, dict(pos=(0, -.09 * k, .16 * k), rot=(3, 0, 0), lombi=(5, 0, 0), dorso=(2, 0, 0), collo1=(16, 0, 0), collo2=(8, 0, 0), testa=(-14, 0, 0), bocca=1.2, As=(.02 * k, 0, .28 * k, -6, 0), Ad=(-.02 * k, 0, .24 * k, -6, 0), sc_s=-10, sc_d=-10, Ps=(0, 0, 0, 14, 4), Pd=(0, 0, 0, 14, 4))),
          (1.24, dict(pos=(0, -.12 * k, .17 * k))), (1.50, dict(pos=(0, -.05 * k, .10 * k), bocca=.3, collo1=(12, 0, 0), collo2=(4, 0, 0), testa=(-12, 0, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), As=(0, .06 * k, .16 * k, 30, 25), Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0))), (1.64, dict(As=(0, 0, 0, 0, 0), Ad=(0, .06 * k, .12 * k, 30, 25))), (1.80, F0)]
    r['attacca2'] = (1.80, lambda t: chiavi(al, t), False)
    ru = [(0, F0), (.40, dict(pos=(0, -.05 * k, -.08 * k), collo1=(22, 0, 0), collo2=(6, 0, 0), testa=(4, 0, 0), bocca=.1, orecchie=(-20, 0))), (.70, dict(pos=(0, -.03 * k, .05 * k), rot=(-3, 0, 0), collo1=(2, 0, 0), collo2=(-4, 0, 0), testa=(-14, 0, 0), bocca=1.45)), (.95, dict(testa=(-14, 12, 6), collo2=(-4, 5, 0))), (1.2, dict(testa=(-14, -12, -6), collo2=(-4, -5, 0), bocca=1.35)), (1.45, dict(testa=(-15, 9, 5), collo2=(-4, 4, 0), bocca=1.45)), (1.75, dict(testa=(-13, -4, 0), collo2=(-2, 0, 0), bocca=1.2)), (2.05, dict(bocca=.3, testa=(-10, 0, 0))), (2.5, F0)]
    r['ululato'] = (2.5, lambda t: chiavi(ru, t), False)

if __name__ == '__main__': Q.crea(sys.modules[__name__])
