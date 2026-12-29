"""Lupo Grigio. Ricrea tutto da zero: python3 art/sorgenti/mostri/lupo.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from forma import *

NOME = 'lupo'
# Giunture del lato sinistro (x, y, z) in metri: lupo al garrese 0,86 m, torace profondo, zampe lunghe.
G = dict(bacino=(0, .72, -.36), lombi=(0, .745, -.16), dorso=(0, .745, .06), torace=(0, .73, .22), collo1=(0, .72, .33), collo2=(0, .80, .465), testa=(0, .885, .57),
         coda1=(0, .725, -.47), coda2=(0, .665, -.555), coda3=(0, .57, -.61), coda4=(0, .46, -.635), coda5=(0, .36, -.64), codaF=(0, .27, -.625),
         scapola=(.055, .80, .21), omero=(.092, .60, .375), avambraccio=(.098, .475, .235), mano=(.088, .195, .255), ditaA=(.088, .05, .287), puntaA=(.088, .014, .36),
         femore=(.07, .67, -.37), tibia=(.102, .47, -.255), piede=(.09, .245, -.475), ditaP=(.09, .05, -.43), puntaP=(.09, .014, -.36))
APE = .40   # la bocca si scolpisce aperta cosi' (radianti): le animazioni la chiudono o la spalancano
TESTA = dict(muso=(.062, .200), pieghe=((.164, .0010, .090, .0095, .0042, .0100), (.158, -.0110, .088, -.0040, .0038, .0092)), orecchie_giro=.80, piega_segue=.35, piega_moto=(.0122, .0122, -.0025), incl=.24, scala=1.32, occhio=(.0420, .0165, .066), r_occhio=.0126, sguardo=(.72, .13, .68), taglio=.36, bocca=(0, -.034, .062), apertura=APE, perno=.005, chiusa=1.045, bocca_fine=.200, largo_bocca=.034, naso_z=.215, orecchio=(.046, .036, -.034), palpebra_su=2.35, palpebra=.20, nuca_ferma=(.05, .09), morso_max=1.25, mandibola_spessa=.0050, guancia_tesa=.020, orecchio_fine=.0065, palpebra_larga=1.0, palpebra_sottile=1., palpebra_tono=.85, palpebra_piega=.35)

def zampa(F, g, davanti, r=1.):
    """Dita vere con unghie: quattro, raccolte, le due centrali piu' avanti."""
    o, d, p = ('ditaA_s', g['ditaA'], g['puntaA']) if davanti else ('ditaP_s', g['ditaP'], g['puntaP'])
    x, y, z = d; av = p[2] - z
    for dx, l in ((-.0262, .72), (-.0092, 1.), (.0092, 1.), (.0262, .72)):
        dx *= r
        F.fuso(o, (x + dx * .78, y - .006, z - .004), (x + dx * 1.08, y - .015, z + av * .46 * l), .0142 * r, .0130 * r, .016)
        F.fuso(o, (x + dx * 1.08, y - .015, z + av * .46 * l), (x + dx * 1.16, .0140 * r, z + av * .84 * l), .0130 * r, .0110 * r, .0080)
    F.uovo(o, (x, .0175 * r, z + .010), (.0255 * r, .0170 * r, .0250 * r), .016)

def corpo(F, g):
    # tronco in un solo volume: petto profondo, ventre retratto
    F.tubo([('torace', (0, .60, .385), (.074, .104)), ('torace', (0, .640, .27), (.114, .182)), ('dorso', (0, .652, .12), (.134, .190)), ('dorso', (0, .684, -.03), (.124, .148)),
            ('lombi', (0, .710, -.17), (.100, .108)), ('bacino', (0, .706, -.30), (.094, .105)), ('bacino', (0, .685, -.43), (.062, .080))], .04)
    F.tubo([('torace', (0, .765, .33), .050), ('torace', (0, .818, .22), (.052, .046)), ('dorso', (0, .802, .08), (.045, .036))], .05)   # garrese
    # collo massiccio con gorgiera folta
    F.tubo([('torace', (0, .672, .26), (.114, .174)), ('collo1', (0, .726, .37), (.132, .178)), ('collo2', (0, .798, .465), (.126, .160)), ('collo2', (0, .868, .545), (.106, .126)), ('testa', (0, .895, .585), (.080, .084))], .05)
    F.tubo([('torace', (0, .585, .385), (.072, .074)), ('collo1', (0, .646, .460), (.088, .082)), ('collo2', (0, .730, .545), (.086, .078)), ('collo2', (0, .800, .590), (.060, .050))], .05)
    # davanti: spalla, braccio, punta del gomito, avambraccio che si stringe fino al polso
    F.tubo([('scapola_s', (.066, .785, .215), (.036, .075)), ('scapola_s', (.092, .690, .300), (.050, .090)), ('omero_s', (.102, .605, .345), (.050, .084)), ('omero_s', (.104, .530, .275), (.046, .072)),
            ('avambraccio_s', (.102, .455, .240), (.0385, .0500)), ('avambraccio_s', (.097, .36, .248), (.0285, .0355)), ('avambraccio_s', (.089, .250, .253), (.0195, .0225)), ('mano_s', (.088, .197, .258), (.0245, .0285)),
            ('mano_s', (.088, .135, .265), (.0205, .0200)), ('ditaA_s', (.088, .056, .285), (.0275, .022))], .035)
    F.uovo('omero_s', (.097, .560, .225), (.036, .078, .060), .05)
    F.fuso('avambraccio_s', (.100, .492, .186), (.099, .420, .208), (.0165, .0180), (.0130, .0140), .028)      # gomito: l'osso sporge dietro
    F.fuso('avambraccio_s', (.111, .460, .264), (.096, .315, .268), (.0260, .0250), (.0110, .0110), .016)      # muscolo davanti
    F.fuso('avambraccio_s', (.098, .440, .205), (.090, .285, .232), (.0200, .0170), (.0080, .0080), .014)      # muscolo dietro, che finisce nel tendine
    F.uovo('mano_s', (.088, .172, .236), (.0105, .017, .0090), .014)
    zampa(F, g, True, 1.16)
    # dietro
    F.tubo([('femore_s', (.050, .715, -.34), (.050, .115)), ('femore_s', (.082, .610, -.330), (.058, .122)), ('femore_s', (.102, .500, -.280), (.046, .072)), ('tibia_s', (.101, .425, -.310), (.036, .054)),
            ('tibia_s', (.096, .345, -.385), (.026, .036)), ('tibia_s', (.091, .275, -.455), (.0185, .024)), ('piede_s', (.090, .238, -.474), (.0205, .027)), ('piede_s', (.090, .150, -.453), (.0185, .0215)), ('ditaP_s', (.090, .056, -.432), (.0250, .021))], .045)
    F.tubo([('femore_s', (.060, .67, -.43), (.038, .055)), ('femore_s', (.082, .55, -.405), (.036, .058)), ('tibia_s', (.092, .43, -.385), (.022, .035)), ('tibia_s', (.090, .285, -.492), (.009, .010))], .04)
    F.fuso('femore_s', (.074, .625, -.225), (.098, .505, -.235), (.030, .052), (.022, .028), .06)   # piega di pelle tra fianco e ginocchio
    F.uovo('piede_s', (.090, .270, -.497), (.012, .018, .011), .015)
    zampa(F, g, False, 1.08)
    # coda folta
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.036, .050, .062, .064, .049, .013]
    F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .04)

T_or = 'orecchio_s'; K = TESTA['scala']; CER = V(0, TESTA['bocca'][1], TESTA['perno'])   # cerniera della mandibola
def J(x, a, g=0.):
    """Punto della mandibola: x di lato, a in avanti dalla cerniera, g sotto il filo della bocca."""
    c, s = np.cos(APE), np.sin(APE); return (x, CER[1] - s * a - g * c, CER[2] + c * a - g * s)
# vuoto della bocca, in misure della testa: palato sopra, letto della lingua sotto
VUOTI = [((0, -.0440, .066), (0, -.0420, .176), (.0270, .0165), (.0185, .0120)), (J(0, .070, -.004), J(0, .168, -.004), (.0225, .0110), (.0125, .0095))]
CAVO = Forma(); [CAVO.fuso('x', *v) for v in VUOTI]
def in_bocca(h):
    """Distanza (misure della testa) dal vuoto della bocca e a quale mascella appartiene."""
    q = h * V(0, 1, 1) + np.abs(h) * V(1, 0, 0); return np.stack([Forma._dist(q, z[0], z[2]) for z in CAVO.pezzi], 1)

def testa(F, H, D):
    """H: da coordinate della testa (x, su, avanti) al mondo; D: direzioni."""
    f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, H(a), H(b), tuple(np.array(ra) * K), tuple(np.array(rb) * K), k, op)
    u = lambda o, c, r, k=.02, op=1, assi=None: F.uovo(o, H(c), tuple(np.array(r) * K), k, op, D(np.eye(3) if assi is None else assi))
    T, M = 'testa', 'mandibola'
    u(T, (0, -.004, -.010), (.071, .053, .084), .03)                          # cranio largo
    f(T, (0, .017, .015), (0, .013, .068), (.052, .037), (.041, .031), .03)     # fronte
    f(T, (.050, -.012, .005), (.046, -.016, .066), (.026, .036), (.019, .023), .025)  # zigomo
    f(T, (.050, -.030, -.010), (.040, -.040, .042), (.026, .036), (.018, .022), .03)  # massetere: guancia forte
    f(T, (.050, -.014, -.060), (.066, -.022, -.004), (.050, .054), (.032, .036), .035)  # guancia di pelo
    f(T, (.050, -.050, -.070), (.052, -.052, -.015), (.044, .040), (.026, .028), .035)  # basetta dietro la mandibola
    u(T, (0, -.056, -.045), (.052, .040, .060), .035)                          # gola piena
    f(T, (0, -.0075, .072), (0, -.0115, .184), (.0475, .0350), (.0325, .0272), .020)  # muso quadrato
    f(T, (.0200, -.0245, .076), (.0160, -.0275, .182), (.0245, .0190), (.0195, .0150), .012)  # labbro di sopra
    f(T, (0, .0060, .088), (0, .0045, .186), (.0205, .0170), (.0190, .0130), .014)   # canna del naso larga e piana
    F.tubo([(T, H(p_), (a_ * K, b_ * K)) for p_, a_, b_ in (((.0430, -.0452, .058), .0060, .0108), ((.0400, -.0440, .082), .0066, .0140), ((.0365, -.0415, .108), .0064, .0142), ((.0325, -.0400, .138), .0062, .0138), ((.0275, -.0388, .168), .0062, .0128), ((.0195, -.0325, .190), .0055, .0080))], .014 * K)   # labbro pendente: a bocca chiusa copre i canini
    u(T, (0, -.0270, .1850), (.0215, .0125, .0140), .010)                      # labbro davanti
    u(T, (0, -.0010, .2000), (.0195, .0150, .0140), .006)                      # naso
    u(T, (.0102, -.0010, .2150), (.0054, .0054, .009), .003, -1)               # narici
    u(T, (.0185, -.0055, .207), (.0040, .0024, .009), .004, -1)
    # mandibola forte, scolpita a bocca aperta
    f(M, (.046, -.050, .006), J(.0355, .062, .013), (.018, .030), (.0150, .0220), .030)
    f(M, J(.0330, .055, .013), J(.0120, .168, .0100), (.0142, .0205), (.0100, .0135), .012)
    f(M, J(0, .055, .016), J(0, .170, .0125), (.0300, .0160), (.0165, .0125), .016)
    u(M, J(0, .172, .0100), (.0165, .0125, .0125), .010)                       # mento
    # bocca scavata: restano i bordi delle labbra e lo spazio per denti e lingua
    f(T, *VUOTI[0], .003, -1); f(M, *VUOTI[1], .003, -1)
    f(T, (.043, .022, .012), (.037, .027, .046), (.022, .022), (.017, .015), .024)   # tempia: riempie tra fronte e arcata
    # orbite e taglio dell'occhio
    o = np.array(TESTA['occhio']); r = TESTA['r_occhio']; l, su, s = ASSI_OCCHIO
    u(T, tuple(o + s * .014), (.016, .0125, .014), .012, -1)
    u(T, tuple(o), (r + .0036,) * 3, .010)
    u(T, tuple(o + su * .0182 - l * .0070 - s * .0050), (.0250, .0074, .0140), .018, 1, np.stack([l, su, s]))   # arcata sopra l'occhio, inclinata verso il naso: sguardo duro
    u(T, (.0470, .0070, .1180), (.0110, .0100, .0380), .018, -1)                # incavo tra canna e labbro
    u(T, (0, .0410, .0880), (.0200, .0080, .0190), .024, -1)                   # scalino tra fronte e naso
    u(T, tuple(o + s * (r + .003)), (.0158, .0078, .0125), .0015, -1, np.stack([l, su, s]))
    # orecchie corte e spesse, conca davanti
    A, B = OR_A, OR_B; lat = unita(V(.84, -.20, -.45)); L = D(np.array([lat]))[0]; n = OR_N
    F.tubo([(T_or, H(tuple(A - (B - A) * .14)), (.046 * K, .0250 * K)), (T_or, H(tuple(A + (B - A) * .28)), (.0395 * K, .0150 * K)), (T_or, H(tuple(A + (B - A) * .68)), (.0262 * K, .0092 * K)), (T_or, H(tuple(A + (B - A) * .90)), (.0135 * K, .0060 * K)), (T_or, H(tuple(A + (B - A) * 1.03)), (.0040 * K, .0030 * K))], .016, 5, L)
    q = lambda t, z: tuple(A + (B - A) * t + n * z)
    conca = [(.14, .0200, .0330, .0215), (.34, .0150, .0362, .0205), (.64, .0100, .0252, .0140), (.93, .0070, .0098, .0085)]
    for i in range(3):
        for j in range(9): r0, r1 = (np.array(conca[i]) + (np.array(conca[i + 1]) - np.array(conca[i])) * k / 9 for k in (j, j + 1)); F.fuso(T_or, H(q(r0[0], r0[1])), H(q(r1[0], r1[1])), (r0[2] * K, r0[3] * K), (r1[2] * K, r1[3] * K), .003, -1, L)

OR_A = np.array([.050, .034, -.036]); OR_B = np.array([.0715, .1005, -.040]); OR_N = np.cross(OR_B - OR_A, unita(V(.84, -.20, -.45))); OR_N = unita(OR_N); OR_N = OR_N if OR_N[2] > 0 else -OR_N
def assi_occhio():
    s = unita(np.array(TESTA['sguardo'])); l = unita(np.cross([0, 1, 0], s)); l = l if l[0] > 0 else -l; su = np.cross(s, l); su = su if su[1] > 0 else -su; a = TESTA['taglio']
    return l * np.cos(a) + su * np.sin(a), su * np.cos(a) - l * np.sin(a), s
ASSI_OCCHIO = assi_occhio()
def solo_sinistra(F, H, D):
    """Segni di lotta che la meta' destra non ha: il bordo dell'orecchio strappato, con morsi di misura diversa."""
    e = unita(np.cross(OR_B - OR_A, OR_N)); e = e if e[0] > 0 else -e; A, B = OR_A, OR_B
    for t, x, r, k in ((.735, .0285, .0070, .7), (.665, .0245, .0062, 1.0), (.610, .0295, .0058, .6), (.575, .0350, .0050, 1.2), (.40, .0405, .0052, .55), (.36, .0425, .0040, 1.)): c = A + (B - A) * t + e * x; F.uovo(T_or, H(tuple(c)), (r * K, r * K * k, .035 * K), .0012, -1, D(np.stack([e, unita(B - A), OR_N])))
ANDATURE = dict(); COLPI = dict(attacca1=.53, attacca2=1.20, attacca3=.42)
LENTE = 2.1
CHIARO_LONTANO = 1.05
PELO = dict(sottile=.0026, lungo=.034, largo=.19, rilievo=1., radice=-.0005, sfumo=.13, orecchie_unite=True, libera_orecchie=True, attaccati=(1.8, .020, .35, .60)); A_TERRA = True; FIANCO_MORBIDO = .40; MORTE = dict(bocca=.035, fuori=0., lingua=(0, 0, 0, 0))
LARGO = .22

def denti(T):
    """(osso, base, punta, raggio, piega, schiacciamento): incisivi, canini grossi, ferini e molari in fila dentro le gengive."""
    R = []
    for x, z, h, r, sc in ((.0040, .1870, .0095, .0036, .8), (.0118, .1850, .0100, .0040, .8), (.0182, .1800, .0125, .0044, .85), (.0222, .1655, .0172, .0076, .85), (.0252, .1480, .0095, .0062, .55), (.0268, .1335, .0110, .0074, .50), (.0284, .1150, .0165, .0105, .45), (.0300, .0940, .0110, .0095, .5)):
        R.append(('testa', (x, -.0310, z), (x * 1.04, -.0350 - h, z + (.003 if h > .017 else -.001)), r, (0, 0, -.0045 if h > .017 else 0), sc))
    for x, a, h, r, sc in ((.0036, .1815, .0070, .0032, .8), (.0105, .1795, .0080, .0036, .8), (.0158, .1690, .0205, .0074, .85), (.0192, .1500, .0085, .0060, .55), (.0215, .1345, .0105, .0072, .50), (.0240, .1150, .0140, .0100, .45), (.0268, .0940, .0095, .0090, .5)):
        R.append(('mandibola', J(x, a, .004), J(x * (1.0 if h > .02 else 1.06), a - (.0105 if h > .02 else .001), -.001 - h), r, (0, 0, -.0045 if h > .02 else 0), sc))
    return R
def gengive(T):
    return [('testa', [(x, -.0330, z) for x, z in ((.0, .1875), (.0085, .1865), (.0165, .1815), (.0230, .1680), (.0248, .1480), (.0270, .1300), (.0288, .1100), (.0305, .0860))], .0050),
            ('mandibola', [J(x, a, .0020) for x, a in ((.0, .1825), (.0080, .1805), (.0150, .1720), (.0188, .1520), (.0212, .1340), (.0238, .1140), (.0268, .0860))], .0046)]
def unghie(G): import quadrupedi; return quadrupedi.unghie_zampe(G)
TESTA.update(lingua=[J(0, .034, .008), J(0, .062, .0020), J(0, .090, -.0020), J(0, .116, -.0025), J(0, .140, .0000), J(0, .158, .0035)], largo_lingua=.0168 * K)

# ------------------------------------------------ cicatrici: solo sul lato sinistro
# taglio sull'occhio (coordinate dell'occhio: verso fuori, su), taglio di traverso sul muso (su, avanti), due unghiate sulla spalla (y, z del mondo)
OCCHIO_T = [((.0000, .0400), (.0080, .0085), .0023), ((.0065, -.0085), (-.0020, -.0380), .0024)]
MUSO_T = [((.0260, .1190), (-.0200, .1440), .0022)]
ARTIGLI = [((.735, .330), (.590, .208), .0088), ((.690, .362), (.548, .243), .0100), ((.628, .378), (.545, .305), .0066)]
def _tratto(q, a, b): a, b = np.array(a), np.array(b); t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(q - a - t[:, None] * (b - a), axis=1), t
def cicatrici(p, h):
    """s: 0..1 quanto e' nuda e incavata la pelle; w: il pelo che si apre ai lati. Larghezza irregolare, tratti che quasi si chiudono, capi che sfumano nel pelo. Solo a sinistra."""
    s = np.zeros(len(p)); w = np.zeros(len(p)); l, su, g = ASSI_OCCHIO; o = h - np.array(TESTA['occhio']); tr = np.stack([RUM.nuvole(h * 70, 3), RUM.nuvole(h * 70 + 9, 3)], 1) - .5
    def segna(q, k, a, b, r, fr=1.):
        nonlocal s, w
        d, t = _tratto(q, a, b); z = RUM.nuvole(np.stack([t * 9 + 40 * r * 1e2, t * 0, t * 0], 1), 2); r = r * (.45 + 1.15 * z) * np.sqrt(np.clip(4 * t * (1 - t) + .02, 0, 1)); d = d + (RUM.nuvole(q[:, [0, 1, 0]] * 260 * fr, 2) - .5) * r * .9; forza = k * gradino(.18, .42, z + .25) * gradino(-.02, .16, np.minimum(t, 1 - t) + .02)
        s = np.maximum(s, forza * gradino(r * 1.25, r * .25, d)); w = np.maximum(w, forza * np.exp(-((d - r * 1.9) / (r * 1.1)) ** 2))
    qo = np.stack([o @ l, o @ su], 1) + tr * .009; ko = (h[:, 0] > .02) * (np.abs(o @ g) < .045) * (h[:, 1] < .06); qm = h[:, 1:] + tr * .008; km = (h[:, 0] > .004) * 1.
    for z in OCCHIO_T: segna(qo, ko, *z)
    for z in MUSO_T: segna(qm, km, *z)
    ks = (p[:, 0] > .06) * (p[:, 1] > .42); qs = p[:, 1:] + (np.stack([RUM.nuvole(p * 24, 3), RUM.nuvole(p * 24 + 5, 3)], 1) - .5) * .034
    for z in ARTIGLI: segna(qs, ks, *z, .3)
    return s, w
RUM = Rumore(23)

def fessure(p):
    """Solchi tra le dita."""
    r = np.zeros(len(p)); ax = np.abs(p[:, 0])
    for d, k in ((G['ditaA'], 1.16), (G['ditaP'], 1.08)):
        t = np.clip((p[:, 2] - d[2]) / .06, 0, 1); dx = np.abs(ax - d[0]); g = np.minimum(dx, np.abs(dx - .0177 * k * (1 + .12 * t))); r = np.maximum(r, gradino(.0036, .0008, g) * gradino(d[2] + .004, d[2] + .022, p[:, 2]) * (p[:, 2] < d[2] + .10) * gradino(.075, .055, p[:, 1]))
    return r
def rilievo(p, h, te):
    """Altezza in metri aggiunta alla pelle: cicatrici e pieghe del naso arricciato."""
    s, w = cicatrici(p, h); ax = np.abs(h[:, 0]); pie = te * gradino(.088, .102, h[:, 2]) * gradino(.178, .160, h[:, 2]) * gradino(-.022, -.010, h[:, 1]) * gradino(.006, .016, ax)
    sp = (te < .5) * 1.; return (.0004 + .0010 * sp) * w - (.0016 + .0022 * sp) * s - .0022 * fessure(p) + pie * .00025 * np.sin((h[:, 2] + .55 * h[:, 1] + .10 * ax) * 620 + 1.5 * RUM.nuvole(h * 60, 2))

def folto(p, n, W, sk, HD):
    """Quanto pelo a strisce, quanto e' lungo e quanto si alza. Corto su fronte e guance, si allunga verso il collo; si accorcia verso il polso."""
    b = lambda *a: sum(W[:, sk.ix[x]] for x in a); d2 = lambda *a: b(*[x + s for x in a for s in ('_s', '_d')]); h = locale(p, HD); ax = np.abs(h[:, 0]); su = gradino(-.1, .7, n[:, 1])
    collo, coda = b('collo1', 'collo2'), b('coda1', 'coda2', 'coda3', 'coda4', 'coda5'); tronco = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore'); te = b('testa', 'mandibola'); ore = d2('orecchio'); gambe = d2('avambraccio', 'tibia'); piedi = d2('mano', 'piede', 'ditaA', 'ditaP')
    z = gradino(.074, -.050, h[:, 2]); o = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio']) * [1, 1.2, .8], axis=1); basso = gradino(-.012, -.045, h[:, 1])
    dt = te * (1 - .9 * gradino(.45, .80, n[:, 1]) * gradino(-.030, .010, h[:, 2])) * gradino(.082, .052, h[:, 2] - .30 * np.maximum(-h[:, 1], 0)) * gradino(.028, .039, o) * (1.6 - .5 * z) * np.maximum(b('mandibola') < .5, gradino(.075, .045, h[:, 2])) * gradino(.75, .35, ore); lt = .013 + .046 * z ** 1.4 + .024 * z * gradino(.040, .062, ax) + .014 * z * basso
    interno = gradino(.35, -.35, n[:, 0] * np.sign(p[:, 0])) * d2('femore', 'omero', 'tibia', 'avambraccio'); inguine = np.exp(-(((np.abs(p[:, 0]) - .03) / .06) ** 2 + ((p[:, 1] - .60) / .07) ** 2 + ((p[:, 2] + .22) / .10) ** 2)) + 1.25 * np.exp(-((p[:, 0] / .062) ** 2 + ((p[:, 1] - .628) / .085) ** 4 + ((p[:, 2] + .485) / .062) ** 4))
    dg = (gambe * (.62 + .5 * gradino(.2, -.6, n[:, 2])) + .8 * d2('mano', 'piede') * gradino(.08, .14, p[:, 1])) * gradino(.07, .15, p[:, 1]); den = (1.0 * collo + 1.05 * coda + tronco * (.92 + .10 * su) + dg) * (1 - .85 * interno) * (1 - np.clip(inguine, 0, 1)) * gradino(.45, .15, te + ore * .6) + dt
    s, w = cicatrici(p, h); den = den * (s < .10) * (1 - .70 * w * (te < .5)) * np.maximum(piedi * (p[:, 1] < .075) < .3, 0) * (1 - coda * gradino(.275, .262, p[:, 1]))
    avanti = np.maximum.reduce([cicatrici(p + V(0, -.6, -.8) * k, h)[0] for k in (.012, .026)]) * (te < .5)
    L = .070 * tronco + .094 * collo + .112 * coda * (1 - .52 * gradino(.42, .28, p[:, 1])) + te * lt + d2('mano', 'piede') * .017 + gambe * (.018 + .046 * gradino(.24, .46, p[:, 1])) + .020 * su * tronco * gradino(.0, .25, p[:, 2]) + .012 * b('torace') * gradino(.2, .8, n[:, 2]); L = L * (1 - .60 * avanti) * (1 - .45 * coda * gradino(.0, .7, n[:, 2])) * (1 - .28 * (collo + te * z) * gradino(.45, .85, n[:, 1]))
    den = den * (1 - gradino(.25, .5, b('mandibola')) * gradino(.0, .020, h[:, 2]))   # niente peli lunghi sotto la mandibola: sembravano staccati
    og = Q_dentro(p, n, h, W, sk); den = den * (og < .25)   # dentro la conca il pelo e' dipinto: a strisce sembravano chicchi
    return den, np.maximum(L, .012), .055 + .05 * collo + coda * .11 + te * (.04 + .06 * z * gradino(.035, .055, ax)) - .015 * (gambe + piedi) - .05 * (collo + te) * gradino(.45, .85, n[:, 1]) + .02 * (og > .25)

def Q_dentro(p, n, h, W, sk): import quadrupedi; return quadrupedi.dentro_orecchio(p, n, h, W, sk)
def locale(p, HD):
    o = np.array(HD[0]((0, 0, 0))); R = HD[1](np.eye(3)); return (p - o) @ R.T / K

TINTA = dict(dorso=(.200, .196, .200), fianco=(.420, .402, .384), ventre=(.700, .675, .630), ocra=(.440, .350, .255), nero=(.075, .070, .070), fango=(.205, .165, .125))
def colora(p, n, d, W, sk, HD, A, ao):
    """Pelo dipinto punto per punto: sella scura, ventre e guance chiari, ocra su orecchie e zampe, punte nere, cicatrici."""
    from quadrupedi import RUM, RUM2; RUM_ = globals()['RUM']; b = lambda *a: sum(W[:, sk.ix[x]] for x in a); d2 = lambda *a: b(*[x + s for x in a for s in ('_s', '_d')]); C = {k: np.array(v) for k, v in TINTA.items()}; mix = lambda a, b_, t: a + (b_ - a) * np.asarray(t)[:, None]; tinta = lambda c: np.tile(c, (len(p), 1))
    h = locale(p, HD); ax = np.abs(h[:, 0]); hs = np.stack([ax, h[:, 1], h[:, 2]], 1); te = b('testa', 'mandibola'); ore = d2('orecchio'); coda = b(*[f'coda{i}' for i in range(1, 6)]); N1 = RUM.nuvole(p * 9, 3) - .5; N2 = RUM2.nuvole(p * 34, 2) - .5
    y = p[:, 1] - np.interp(p[:, 2], [-.5, -.2, .2, .45, .6], [.70, .71, .70, .78, .86]) + N1 * .10; col = mix(tinta(C['fianco']), C['dorso'], gradino(-.02, .085, y)); col = mix(col, C['ventre'], gradino(-.03, -.20, y + .03 * n[:, 1]) * (.85 - .40 * d2('scapola', 'omero') - .55 * d2('femore')))
    # zampe: ocra scuro fuori, piu' chiare dentro, sporche di terra in basso
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP') * gradino(.52, .43, p[:, 1]); est = gradino(-.2, .7, n[:, 0] * np.sign(p[:, 0])); col = mix(col, mix(tinta(C['ventre'] * .70), C['ocra'] * .92, est * .75 + .15), np.clip(zam * 1.2, 0, 1) * .88)
    av = d2('avambraccio', 'mano') * gradino(.4, .95, n[:, 2]) * gradino(.08, .2, p[:, 1]) * gradino(.48, .36, p[:, 1]); col = mix(col, C['dorso'], av * .60); fg = zam * gradino(.24, .03, p[:, 1] + N1 * .16 + N2 * .05); col = mix(col, C['fango'], fg * .78); fe = fessure(p); col = mix(col, C['nero'], fe * .75)
    cs = b('collo1', 'collo2', 'torace') * gradino(.2, .8, n[:, 2]); col = mix(col, C['ventre'] * .88, cs * .6); sp = b('torace', 'dorso') * gradino(.075, .02, np.abs(p[:, 2] - .12 + N1 * .1)) * gradino(-.12, -.02, y) * gradino(.05, .0, y); col = mix(col, C['ventre'] * .72, sp * .35)   # macchia chiara dietro la spalla
    col = mix(col, C['dorso'] * .8, coda * gradino(-.3, .5, n[:, 1] - n[:, 2]) * .55); pt = coda * gradino(.44, .33, p[:, 1] + N1 * .06); col = mix(col, C['nero'], pt * .9)
    # testa: fronte scura, canna ocra, guance chiare che entrano nel collare, bordo nero all'occhio
    f = mix(tinta(C['fianco'] * .90), C['dorso'], gradino(.008, .040, h[:, 1] + N2 * .02) * .80); f = mix(f, C['ocra'] * .92, gradino(.034, .014, ax) * gradino(.06, .10, h[:, 2]) * gradino(-.012, .004, h[:, 1]) * .60); f = mix(f, C['ventre'] * 1.08, gradino(.002, -.018, h[:, 1] - .06 * np.maximum(h[:, 2] - .08, 0) + N2 * .014) * 1. * .88)
    f = mix(f, C['dorso'] * 1.1, np.exp(-(((ax - .060) / .012) ** 2 + ((h[:, 1] + .006 + .22 * (h[:, 2] - .02)) / .007) ** 2)) * gradino(.07, .03, h[:, 2]) * .55)   # riga scura sullo zigomo
    o = np.array(TESTA['occhio']); cig = np.exp(-(((ax - .024) / .010) ** 2 + ((h[:, 1] - .043) / .007) ** 2 + ((h[:, 2] - .055) / .02) ** 2)); f = mix(f, C['ventre'], cig * .55); sotto = np.exp(-(((ax - .049) / .012) ** 2 + ((h[:, 1] + .004) / .008) ** 2 + ((h[:, 2] - .062) / .02) ** 2)); f = mix(f, C['ventre'], sotto * .5)
    oh = hs - o; l2, su2, _s = ASSI_OCCHIO; r = np.sqrt(((oh @ l2) / 1.5) ** 2 + (oh @ su2) ** 2 + ((oh @ _s) * .5) ** 2); lac = np.exp(-(((ax - .031 + .30 * (h[:, 2] - .080)) / .0036) ** 2 + ((h[:, 1] - .004) / .011) ** 2)) * gradino(.070, .080, h[:, 2]) * gradino(.112, .092, h[:, 2]); f = mix(f, C['nero'], np.clip(gradino(.0110, .0090, r) * (1 - .97 * gradino(-.0045, .002, oh @ su2)) + lac * .60, 0, 1)); col = mix(col, f, np.clip(te * 1.15, 0, 1))
    gua = np.clip(te + b('collo1', 'collo2'), 0, 1) * gradino(.004, -.022, h[:, 1] + .10 * np.minimum(h[:, 2] + .03, 0) + N2 * .02 + N1 * .02) * gradino(-.075, -.115, h[:, 1] + N1 * .05) * gradino(-.030, -.050, h[:, 2]); f_ = gradino(-.040, -.175, h[:, 2] + N1 * .10 + N2 * .04); col = mix(col, C['ventre'] * 1.02, gua * (1 - f_) * .80); col = mix(col, C['fianco'], np.clip(te, 0, 1) * gradino(-.05, -.10, h[:, 2]) * f_ * .5)   # la guancia chiara sfuma nel collare, senza un confine
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1))); t_or = ((hs - OR_A) @ (OR_B - OR_A)) / ((OR_B - OR_A) @ (OR_B - OR_A)); eo = mix(tinta(C['ocra'] * .34 + C['fianco'] * .34), C['nero'], gradino(.45, 1.0, t_or) * .75); eo = mix(eo, np.array([.46, .42, .37]) * (.80 + .28 * RUM.nuvole(p * [200, 60, 200], 2)[:, None]), dentro * (.95 - .55 * gradino(.35, .05, t_or))); col = mix(col, eo, np.clip(ore * 1.1, 0, 1))
    md = b('mandibola'); col = mix(col, col * [.60, .58, .57], md * .85 * gradino(-.3, -.8, n[:, 1]) + md * .30)   # sotto la mandibola resta in ombra
    # punte nere e ciocche
    gu = np.clip(b('torace', 'dorso', 'lombi', 'bacino', 'collo1', 'collo2') + coda, 0, 1) * gradino(-.10, .06, y); st = RUM.nuvole(p * [55, 22, 22], 2); col = mix(col, C['nero'], gu * gradino(.40, .80, st) * .30)
    io = np.linalg.norm(np.stack([ax, h[:, 1], h[:, 2]], 1) - TESTA['occhio'], axis=1); con = (.85 * (1 - .15 * te - .50 * ore) * (1 - .75 * te * gradino(.038, .020, io)))[:, None]; col = col * (1.06 + con * (A[:, None] - .60)) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .16); ruv = .80 + .12 * A; ril = np.ones(len(p)); por = RUM.nuvole(p * 420, 2)
    # baffi: radici sparse, non a griglia
    g = np.random.default_rng(4); B = np.array([(-.0080 - .0085 * i + g.normal(0, .0016), .134 + .0098 * j + g.normal(0, .0026) + .004 * (i % 2), g.uniform(.0006, .0012)) for i in range(4) for j in range(4)]); baf = np.zeros(len(p))
    for y_, z_, r_ in B: baf = np.maximum(baf, gradino(r_ * 1.5, r_ * .6, np.hypot(h[:, 1] - y_ + .05 * (h[:, 2] - .15), h[:, 2] - z_)))
    col = mix(col, C['nero'], baf * te * (ax > .015) * .65)
    # cicatrici: pelle nuda, chiara e rosata, bordo scuro
    s, w = cicatrici(p, h); col = mix(col, np.minimum(col * 1.28 + .02, .75), w * (1 - s) * .75); pelle = mix(tinta(np.array([.500, .425, .395])), np.array([.400, .322, .298]), gradino(.55, 1., s)); sp = (te < .5)[:, None] if te.ndim == 1 else te < .5; gr = pelle.mean(1, keepdims=True); pelle = np.where(sp, (gr + (pelle - gr) * .45) * mix(np.array([.95]), np.array([.60]), gradino(.35, 1., s)), pelle) * (.78 + .44 * por[:, None]); col = mix(col, pelle, np.clip(s * 1.25, 0, 1) * .88); ruv = ruv * (1 - .25 * s); ril = ril * (1 - .55 * s)
    # naso umido
    na = te * gradino(1.16, 1.0, np.sqrt((h[:, 0] / .0232) ** 2 + ((h[:, 1] + .0010) / .0165) ** 2 + ((h[:, 2] - .2025) / .0150) ** 2) + N2 * .05); nar = na * np.maximum(gradino(.0072, .0046, np.linalg.norm(hs - [.0104, -.0014, .2110], axis=1)), gradino(.0060, .0040, np.linalg.norm((hs - [.0185, -.0055, .2070]) * [1, 1.4, .6], axis=1))); filo = te * gradino(.0018, .0007, ax) * gradino(.190, .195, h[:, 2]) * (h[:, 1] < -.012); na = np.clip(na + filo, 0, 1); col = mix(col, np.array([.050, .046, .048]) * (.7 + .8 * por[:, None]) * (1 - .85 * nar[:, None]), na); ruv = np.where(na > .5, .36 + .2 * por + .4 * nar, ruv); ril = ril * (1 - na * .75)
    # bocca: gengive e palato, gola buia, labbra nere
    q = in_bocca(h); sopra = b('testa') > b('mandibola'); dv = np.where(sopra, q[:, 0], q[:, 1]); in_ = te * gradino(.0024, .0006, dv) * (h[:, 2] > .055); gm = -((h[:, 1] - CER[1]) * np.cos(APE) + (h[:, 2] - CER[2]) * np.sin(APE)); vs = n @ HD[1](np.array([[0, 1, 0]]))[0]; bordo = np.where(sopra, gradino(-.25, -.65, vs) * gradino(-.030, -.036, h[:, 1]), gradino(.0060, .0025, gm + N2 * .003)) * gradino(.074, .092, h[:, 2])
    rosa_l = te * (1 - in_) * sopra * gradino(-.60, -.82, vs) * gradino(-.030, -.036, h[:, 1]) * gradino(.052, .066, h[:, 2]); lab = te * (1 - in_) * (1 - rosa_l) * np.maximum(gradino(.0070, .0035, dv) * gradino(.084, .104, h[:, 2]), bordo); fondo = gradino(.115, .060, h[:, 2])[:, None]
    rosa = np.array([.47, .165, .155]) * (.70 + .45 * por[:, None]) * (1 + .22 * np.sin(h[:, 2:3] * 560) * (np.abs(h[:, :1]) < .013)) * (1 - .52 * fondo); col = mix(col, rosa, in_); col = mix(col, np.array([.120, .062, .058]) * (.75 + .5 * por[:, None]), rosa_l * .95); ruv = np.where(rosa_l > .5, .34, ruv); col = mix(col, C['nero'] * .75, np.clip(lab, 0, 1)); ruv = np.where(in_ > .5, .30, np.where(lab > .5, .50, ruv)); ril = ril * (1 - in_) * (1 - .6 * lab)
    pie = te * gradino(.088, .102, h[:, 2]) * gradino(.178, .160, h[:, 2]) * gradino(-.022, -.010, h[:, 1]) * gradino(.006, .016, ax); col = col * (1 - .05 * pie * gradino(.0, -1., np.sin((h[:, 2] + .55 * h[:, 1] + .10 * ax) * 620 + 1.5 * RUM_.nuvole(h * 60, 2))))[:, None]
    # cuscinetti sotto le zampe: uno grande e quattro piccoli, neri; in mezzo resta pelo sporco
    cu = np.zeros(len(p)); px = np.abs(p[:, 0])
    for d, u_, k in ((G['ditaA'], G['puntaA'], 1.16), (G['ditaP'], G['puntaP'], 1.08)):
        for cx, cz, rx, rz in [(0, .010, .0185, .0135)] + [(dx * 1.12, (u_[2] - d[2]) * .66 * l / k, .0082, .0125) for dx, l in ((-.0262, .74), (-.0092, 1.), (.0092, 1.), (.0262, .74))]: cu = np.maximum(cu, gradino(1.15, .85, np.hypot((px - d[0] - cx * k) / (rx * k), (p[:, 2] - d[2] - cz * k) / (rz * k))))
    so = d2('ditaA', 'ditaP') * gradino(-.35, -.7, n[:, 1]) * (p[:, 1] < .025); col = mix(col, C['fango'] * .55, so * .8); cu = cu * so; col = mix(col, np.array([.085, .070, .068]) * (.7 + .6 * por[:, None]), cu); ruv = ruv * (1 - .3 * cu); ril = ril * (1 - cu)
    return np.clip(col, 0, 1), ruv, ril

OCCHI = ((.80, .55, .20), (.34, .17, .05))
def colora_pezzo(k, p, n, c):
    from quadrupedi import RUM, pezzo_comune
    if k == 1: # iride ambra, pupilla, cornea scura al bordo e un punto di luce in alto
        v = unita(p - c[:, :3]); s = c[:, 3:]; a = np.arccos(np.clip((v * s).sum(1), -1, 1)); ir, bo = map(np.array, OCCHI); z = RUM.nuvole(p * 900, 2)[:, None]; col = ir * (.75 + .5 * z) + (bo - ir) * gradino(.40, .64, a)[:, None]; col = col * (.62 + .55 * gradino(.35, -.45, v[:, 1:2] - s[:, 1:2]))   # piu' chiara in basso
        col = np.where((a < .27)[:, None], .010, col); col = np.where((a > .64)[:, None], np.array([.030, .022, .018]), col); col = np.where(((a > .84))[:, None], np.array([.36, .28, .24]), col); lu = unita(s + V(0, .34, .0) + V(.16, 0, 0)); b = np.arccos(np.clip((v * lu).sum(1), -1, 1)); return col + (np.array([1., .98, .92]) - col) * gradino(.17, .10, b)[:, None], np.full(len(p), .05)
    if k == 2: z = RUM.nuvole(p * 300, 2)[:, None]; h = p @ V(0, 1, 0); return np.array([.86, .80, .66]) * (.72 + .40 * z), np.full(len(p), .26)
    if k == 5: import quadrupedi as Q; return Q.palpebra_dipinta(p, c, np.array(TINTA['dorso']) * .45 + np.array(TINTA['fianco']) * .55, sys.modules[__name__])
    return pezzo_comune(k, p, n, c)

if __name__ == '__main__':
    import quadrupedi; quadrupedi.crea(sys.modules[__name__])
