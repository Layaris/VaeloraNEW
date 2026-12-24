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
TESTA = dict(incl=.24, scala=1.12, occhio=(.0415, .018, .068), r_occhio=.0135, sguardo=(.80, .16, .58), bocca=(0, -.034, .045), apertura=.30)

def zampa(F, g, davanti, r=1., dita=1.):
    """Dita vere con unghie: quattro, le due centrali piu' avanti."""
    o, m, d, p = ('ditaA_s', 'mano_s', g['ditaA'], g['puntaA']) if davanti else ('ditaP_s', 'piede_s', g['ditaP'], g['puntaP'])
    x, y, z = d; av = p[2] - z
    for dx, l in ((-.0235, .70), (-.0085, 1.), (.0085, 1.), (.0235, .70)):
        dx *= r
        F.fuso(o, (x + dx * .8, y - .004, z + .002), (x + dx * 1.15, y - .014, z + av * .5 * l), .0135 * r, .0135 * r, .012)
        F.fuso(o, (x + dx * 1.15, y - .014, z + av * .5 * l), (x + dx * 1.28, .0135 * r, z + av * .86 * l), .0128 * r, .0112 * r, .006)
    F.uovo(o, (x, .017 * r, z + .004), (.026 * r, .017 * r, .026 * r), .012)

def corpo(F, g):
    # tronco in un solo volume: petto profondo, ventre retratto
    F.tubo([('torace', (0, .60, .385), (.070, .100)), ('torace', (0, .640, .27), (.112, .182)), ('dorso', (0, .652, .12), (.134, .190)), ('dorso', (0, .672, -.03), (.126, .160)),
            ('lombi', (0, .698, -.17), (.102, .118)), ('bacino', (0, .706, -.30), (.094, .105)), ('bacino', (0, .685, -.43), (.062, .080))], .04)
    F.tubo([('torace', (0, .76, .33), .045), ('torace', (0, .812, .22), (.050, .042)), ('dorso', (0, .800, .08), (.045, .035))], .05)   # garrese
    # collo con gorgiera folta
    F.tubo([('torace', (0, .675, .26), (.110, .170)), ('collo1', (0, .728, .37), (.118, .162)), ('collo2', (0, .800, .47), (.106, .138)), ('collo2', (0, .872, .555), (.086, .102)), ('testa', (0, .900, .60), (.070, .075))], .05)
    F.tubo([('torace', (0, .590, .385), (.066, .070)), ('collo1', (0, .660, .455), (.074, .072)), ('collo2', (0, .752, .545), (.070, .066)), ('collo2', (0, .82, .60), (.05, .04))], .05)
    # davanti
    F.tubo([('scapola_s', (.064, .780, .215), (.036, .075)), ('scapola_s', (.090, .690, .300), (.050, .090)), ('omero_s', (.100, .605, .345), (.050, .084)), ('omero_s', (.103, .530, .275), (.045, .074)),
            ('avambraccio_s', (.100, .460, .238), (.038, .052)), ('avambraccio_s', (.095, .36, .245), (.029, .037)), ('avambraccio_s', (.089, .245, .253), (.0215, .0245)), ('mano_s', (.088, .195, .257), (.0245, .0275)),
            ('mano_s', (.088, .135, .267), (.0205, .0205)), ('ditaA_s', (.088, .056, .285), (.0265, .021))], .035)
    F.uovo('omero_s', (.098, .555, .235), (.036, .072, .050), .04)
    F.uovo('mano_s', (.088, .168, .234), (.010, .012, .009), .012)
    zampa(F, g, True, 1.12)
    # dietro
    F.tubo([('femore_s', (.050, .715, -.34), (.050, .115)), ('femore_s', (.082, .610, -.330), (.058, .122)), ('femore_s', (.102, .500, -.280), (.046, .072)), ('tibia_s', (.101, .425, -.310), (.036, .054)),
            ('tibia_s', (.096, .345, -.385), (.026, .036)), ('tibia_s', (.091, .275, -.455), (.0185, .024)), ('piede_s', (.090, .238, -.474), (.0205, .027)), ('piede_s', (.090, .150, -.453), (.0180, .0210)), ('ditaP_s', (.090, .056, -.432), (.0240, .020))], .045)
    F.tubo([('femore_s', (.060, .67, -.43), (.038, .055)), ('femore_s', (.082, .55, -.405), (.036, .058)), ('tibia_s', (.092, .43, -.385), (.022, .035)), ('tibia_s', (.090, .285, -.492), (.009, .010))], .04)
    F.uovo('piede_s', (.090, .270, -.497), (.012, .018, .011), .015)
    zampa(F, g, False, 1.04)
    # coda folta
    c = [g[f'coda{i}'] for i in range(1, 6)] + [g['codaF']]; r = [.036, .050, .062, .064, .048, .010]
    F.tubo([(f'coda{min(i + 1, 5)}', c[i], r[i]) for i in range(6)], .04)

def testa(F, H, D):
    """H: da coordinate della testa (x, su, avanti) al mondo; D: direzioni."""
    f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, H(a), H(b), tuple(np.array(ra) * K), tuple(np.array(rb) * K), k, op)
    u = lambda o, c, r, k=.02, op=1, assi=None: F.uovo(o, H(c), tuple(np.array(r) * K), k, op, D(np.eye(3) if assi is None else assi))
    T, M = 'testa', 'mandibola'
    u(T, (0, -.002, -.005), (.071, .052, .085), .03)                         # cranio piatto e largo
    f(T, (0, .018, .02), (0, .008, .095), (.050, .036), (.034, .028), .03)      # fronte
    f(T, (.048, -.012, .015), (.044, -.014, .075), (.026, .036), (.018, .022), .025) # zigomo
    f(T, (.036, -.024, -.035), (.060, -.034, .012), (.040, .052), (.028, .036), .03)  # guancia di pelo
    f(T, (0, -.004, .075), (0, -.011, .190), (.0405, .037), (.0275, .0250), .022) # muso
    f(T, (.017, -.024, .080), (.0125, -.027, .190), (.0215, .0175), (.0165, .0138), .012) # labbro di sopra
    f(T, (0, .018, .07), (0, .007, .188), (.015, .012), (.0145, .010), .014)       # canna del naso
    f(T, (.014, .034, .050), (.043, .036, .066), (.015, .011), (.0155, .0105), .010) # arcata sopra l'occhio: sguardo duro
    u(T, (0, -.004, .203), (.0185, .0150, .0140), .006)                    # naso
    u(T, (.0100, -.0045, .2185), (.0050, .0048, .008), .003, -1)            # narici
    u(T, (.0180, -.0085, .210), (.0040, .0024, .008), .002, -1)
    # mandibola, scolpita a bocca aperta: le animazioni la chiudono
    J = lambda s, a, g=0: (s, -.036 - np.sin(APE) * a - (.012 + g) * np.cos(APE), .040 + np.cos(APE) * a - (.012 + g) * np.sin(APE))
    f(M, (.040, -.036, .012), J(.030, .040), (.016, .030), (.015, .020), .02)
    f(M, J(.027, .035), J(.0110, .134), (.0135, .0170), (.0120, .0120), .012)
    f(M, J(0, .03, .004), J(0, .136, .001), (.024, .012), (.0155, .0105), .014)
    # orbite, palpebre
    o = np.array(TESTA['occhio']); r = TESTA['r_occhio']; s = unita(np.array(TESTA['sguardo']))
    u(T, tuple(o + s * .014), (.016, .013, .014), .012, -1)
    u(T, tuple(o), (r + .0038,) * 3, .006)
    l = unita(np.cross([0, 1, 0], s)); l = l if l[0] > 0 else -l; su = np.cross(s, l); su = su if su[1] > 0 else -su
    a = .32; l2 = l * np.cos(a) + su * np.sin(a); su2 = su * np.cos(a) - l * np.sin(a)   # taglio a mandorla, angolo esterno piu' alto
    u(T, tuple(o + s * (r + .003)), (.0140, .0078, .0125), .0015, -1, np.stack([l2, su2, s]))
    # orecchie sottili e dritte, conca davanti
    A = np.array([.046, .034, -.034]); B = np.array([.066, .122, -.040]); lat = unita(V(.84, -.20, -.45)); L = D(np.array([lat]))[0]
    n = np.cross(B - A, lat); n = unita(n); n = n if n[2] > 0 else -n; C = (A + B) / 2 + lat * .001
    F.tubo([(T_or, H(tuple(A - (B - A) * .12)), (.034 * K, .020 * K)), (T_or, H(tuple(A + (B - A) * .28)), (.0340 * K, .0165 * K)), (T_or, H(tuple(A + (B - A) * .68)), (.0215 * K, .0095 * K)), (T_or, H(tuple(B)), (.0050 * K, .0040 * K))], .014, 5, L)
    q = lambda t, z: tuple(A + (B - A) * t + n * z)
    F.fuso(T_or, H(q(.14, .0150)), H(q(.52, .0115)), (.0235 * K, .0150 * K), (.0190 * K, .0100 * K), .003, -1, L)
    F.fuso(T_or, H(q(.52, .0115)), H(q(.90, .0060)), (.0190 * K, .0100 * K), (.0050 * K, .0045 * K), .003, -1, L)

T_or = 'orecchio_s'; APE = TESTA['apertura']; K = TESTA['scala']

def assi_occhio():
    s = unita(np.array(TESTA['sguardo'])); l = unita(np.cross([0, 1, 0], s)); l = l if l[0] > 0 else -l; su = np.cross(s, l); su = su if su[1] > 0 else -su; a = .32
    return l * np.cos(a) + su * np.sin(a), su * np.cos(a) - l * np.sin(a), s
ASSI_OCCHIO = assi_occhio()
PELO = dict(sottile=.0033, lungo=.034, largo=.50, rilievo=1.)
LARGO = .20

def denti(T):
    R = []; c, s_ = np.cos(APE), np.sin(APE); J = lambda s, a, g=0: (s, -.036 - s_ * a - (.012 - g) * c, .040 + c * a - (.012 - g) * s_)
    for x, z, h, r in ((.0165, .178, .026, .0046), (.0030, .196, .008, .0024), (.0085, .194, .010, .0027), (.021, .150, .009, .0028), (.024, .130, .011, .0032), (.027, .108, .015, .0040), (.029, .088, .011, .0036)):
        R.append(('testa', (x, -.0335, z), (x * 1.02, -.0355 - h, z + .001), r, (0, 0, .005 if h > .02 else 0)))
    for x, a, h, r in ((.0120, .130, .024, .0043), (.0030, .141, .007, .0022), (.0075, .139, .008, .0024), (.018, .108, .008, .0027), (.0215, .088, .011, .0034), (.0245, .068, .014, .0040)):
        R.append(('mandibola', J(x, a, .010), J(x * 1.05, a + .001, .013 + h), r, (0, 0, .004 if h > .02 else 0)))
    return R
def unghie(G): import quadrupedi; return quadrupedi.unghie_zampe(G)
_J = lambda a, g: (0, -.036 - np.sin(APE) * a - (.012 - g) * np.cos(APE), .040 + np.cos(APE) * a - (.012 - g) * np.sin(APE))
TESTA.update(lingua=[_J(.01, .012), _J(.04, .016), _J(.075, .018), _J(.105, .015), _J(.128, .013)], largo_lingua=.0125 * K)

def folto(p, n, W, sk, HD):
    """Quanto pelo lungo, quanto e' lungo e quanto si alza: collo, garrese, petto, dorso, cosce, coda, guance."""
    b = lambda *a: sum(W[:, sk.ix[x]] for x in a); d2 = lambda *a: b(*[x + s for x in a for s in ('_s', '_d')]); h = locale(p, HD); su = gradino(-.1, .7, n[:, 1])
    collo, coda = b('collo1', 'collo2'), b('coda1', 'coda2', 'coda3', 'coda4', 'coda5'); tronco = b('torace', 'dorso', 'lombi', 'bacino') + d2('scapola', 'omero', 'femore')
    guancia = gradino(.03, -.02, h[:, 2]) * gradino(.030, .050, np.abs(h[:, 0])) * b('testa', 'mandibola') * (h[:, 1] < .03)
    ventre = gradino(-.3, -.8, n[:, 1]) * tronco; dietro = d2('femore', 'omero') * gradino(-.3, -.9, n[:, 2])
    gambe = d2('avambraccio', 'tibia', 'mano', 'piede', 'ditaA', 'ditaP')
    den = 1.0 * collo + 1.15 * coda + tronco * (.55 + .45 * su) + 1.3 * guancia + .25 * ventre + .5 * dietro; den = den * (gambe < .35) * (b('testa', 'mandibola', 'orecchio_s', 'orecchio_d') * (guancia < .3) < .45)
    L = .062 * tronco + .088 * collo + .100 * coda + .040 * guancia + .022 * su * tronco + .012 * ventre + .012 * dietro
    return den, np.maximum(L, .02), .13 + .13 * collo + .18 * coda + .08 * guancia

def locale(p, HD):
    o = np.array(HD[0]((0, 0, 0))); R = HD[1](np.eye(3)); return (p - o) @ R.T / K

TINTA = dict(dorso=(.215, .212, .215), fianco=(.450, .432, .412), ventre=(.760, .735, .690), ocra=(.480, .385, .285), nero=(.085, .080, .080))
def colora(p, n, d, W, sk, HD, A, ao):
    """Pelo dipinto punto per punto: sella scura, ventre e muso chiari, ocra su orecchie e zampe, punte nere."""
    from quadrupedi import RUM, RUM2; b = lambda *a: sum(W[:, sk.ix[x]] for x in a); d2 = lambda *a: b(*[x + s for x in a for s in ('_s', '_d')]); C = {k: np.array(v) for k, v in TINTA.items()}; mix = lambda a, b_, t: a + (b_ - a) * np.asarray(t)[:, None]
    h = locale(p, HD); ax = np.abs(h[:, 0]); te = b('testa', 'mandibola'); ore = d2('orecchio'); coda = b(*[f'coda{i}' for i in range(1, 6)]); N1 = RUM.nuvole(p * 9, 3) - .5; N2 = RUM2.nuvole(p * 34, 2) - .5
    y = p[:, 1] - np.interp(p[:, 2], [-.5, -.2, .2, .45, .6], [.70, .71, .70, .78, .86]) + N1 * .10; col = mix(np.tile(C['fianco'], (len(p), 1)), C['dorso'], gradino(-.02, .085, y)); col = mix(col, C['ventre'], gradino(-.05, -.17, y + .03 * n[:, 1]) * .85)
    zam = d2('avambraccio', 'mano', 'ditaA', 'tibia', 'piede', 'ditaP'); est = gradino(-.2, .7, n[:, 0] * np.sign(p[:, 0])); col = mix(col, mix(np.tile(C['ventre'] * .92, (len(p), 1)), C['ocra'], est * .55 + .12), np.clip(zam * 1.2, 0, 1)); av = d2('avambraccio', 'mano') * gradino(.5, .95, n[:, 2]) * gradino(.10, .2, p[:, 1]); col = mix(col, C['dorso'], av * .55)
    cs = b('collo1', 'collo2', 'torace') * gradino(.2, .8, n[:, 2]); col = mix(col, C['ventre'] * .88, cs * .6); sp = b('torace', 'dorso') * gradino(.075, .02, np.abs(p[:, 2] - .12 + N1 * .1)) * gradino(-.12, .02, y); col = mix(col, C['ventre'] * .72, sp * .35)   # macchia chiara dietro la spalla
    col = mix(col, C['dorso'] * .8, coda * gradino(-.3, .5, n[:, 1] - n[:, 2]) * .55); pt = coda * gradino(.44, .33, p[:, 1] + N1 * .06); col = mix(col, C['nero'], pt * .9)
    # testa: canna e fronte scure, guance e labbra chiare, bordo nero all'occhio
    f = mix(np.tile(C['fianco'] * .92, (len(p), 1)), C['dorso'], gradino(.012, .045, h[:, 1] + N2 * .02) * .75); f = mix(f, C['ocra'] * 1.05, gradino(.030, .012, ax) * gradino(.05, .10, h[:, 2]) * gradino(-.012, .004, h[:, 1]) * .55); f = mix(f, C['ventre'] * 1.10, gradino(.004, -.016, h[:, 1] - .10 * np.maximum(h[:, 2] - .08, 0) + N2 * .012) * .92)
    o = np.array(TESTA['occhio']); r = np.linalg.norm((np.stack([ax, h[:, 1], h[:, 2]], 1) - o) * [1, 1.25, .85], axis=1); cig = np.exp(-(((ax - .024) / .010) ** 2 + ((h[:, 1] - .040) / .007) ** 2)); f = mix(f, C['ventre'], cig * .55); sotto = np.exp(-(((ax - .047) / .012) ** 2 + ((h[:, 1] + .002) / .008) ** 2 + ((h[:, 2] - .065) / .02) ** 2)); f = mix(f, C['ventre'], sotto * .6)
    lac = np.exp(-(((ax - .030 + .25 * (h[:, 2] - .085)) / .0035) ** 2 + ((h[:, 1] - .008) / .010) ** 2)) * gradino(.075, .085, h[:, 2]) * gradino(.115, .095, h[:, 2]); oh = np.stack([ax, h[:, 1], h[:, 2]], 1) - o; l2, su2, _s = ASSI_OCCHIO; r = np.sqrt(((oh @ l2) / 1.55) ** 2 + (oh @ su2) ** 2 + ((oh @ _s) * .5) ** 2); f = mix(f, C['nero'], np.clip(gradino(.0125, .0095, r) + lac * .75, 0, 1)); col = mix(col, f, np.clip(te * 1.15, 0, 1))
    dentro = ore * gradino(.15, .6, n @ unita(V(0, .1, 1)) + 0 * ax); eo = mix(np.tile(C['ocra'] * .72, (len(p), 1)), C['nero'], gradino(.075, .120, h[:, 1]) * .85); eo = mix(eo, np.array([.58, .52, .47]), dentro * .8); col = mix(col, eo, np.clip(ore * 1.1, 0, 1))
    # punte nere e ciocche
    gu = np.clip(b('torace', 'dorso', 'lombi', 'bacino', 'collo1', 'collo2') + coda, 0, 1) * gradino(-.10, .06, y); st = RUM.nuvole((p - d * .0) * [55, 22, 22], 2); col = mix(col, C['nero'], gu * gradino(.52, .72, st) * .55)
    col = col * (.55 + .85 * A[:, None]) * (1 + N1[:, None] * .22) * (1 + N2[:, None] * .16); ruv = .80 + .12 * A; ril = np.ones(len(p))
    # cicatrici: tre graffi sulla spalla sinistra e uno sul muso
    for z0, sl in ((.30, .0), (.33, .012), (.36, .02)):
        t = (p[:, 1] - .60) / .13; x = np.abs(p[:, 2] - (z0 - .10 * t)); g = (p[:, 0] > .05) * gradino(.0065, .002, x) * (np.abs(t) < 1) * (1 - np.abs(t) ** 3); col = mix(col, np.array([.36, .26, .23]), g * .75); ril = ril * (1 - g * .9)
    g = (h[:, 0] > .004) * gradino(.0028, .0010, np.abs(h[:, 0] - .014 - .45 * (h[:, 2] - .12))) * gradino(.085, .10, h[:, 2]) * gradino(.165, .15, h[:, 2]) * (h[:, 1] > -.006); col = mix(col, np.array([.40, .29, .26]), g * .8); ril = ril * (1 - g)
    # naso umido, labbra nere, bocca, cuscinetti
    na = te * gradino(.1955, .2005, h[:, 2] + N2 * .003) * gradino(-.0205, -.016, h[:, 1]); por = RUM.nuvole(p * 420, 2); col = mix(col, np.array([.050, .046, .048]) * (.7 + .8 * por[:, None]), na); ruv = np.where(na > .5, .28 + .2 * por, ruv); ril = ril * (1 - na * .75)
    z = np.maximum(h[:, 2] - .040, 0); ang = np.arctan2(-(h[:, 1] + .036), z + 1e-6); boc = te * gradino(-.006, .004, h[:, 2] - .035) * gradino(.034, .029, ax) * (h[:, 1] < -.030) * (h[:, 2] < .198); in_ = boc * np.where(n[:, 1] < 0, gradino(-.45, -.75, n @ HD[1](np.array([[0, 1, 0]]))[0]) * (ang < APE * .6), gradino(.35, .65, n[:, 1]) * (ang < APE * 1.6) * (ang > APE * .4)); col = mix(col, np.array([.36, .14, .14]) * (.6 + .5 * por[:, None]), in_); lab = boc * (1 - in_) * gradino(.012, .004, np.minimum(np.abs(ang - .02) * z, np.abs(ang - APE) * z)) * (np.abs(n[:, 1]) < .9); col = mix(col, C['nero'] * .8, lab * .75); ruv = np.where(in_ > .5, .35, ruv); ril = ril * (1 - in_)
    cu = d2('ditaA', 'ditaP') * gradino(-.5, -.8, n[:, 1]) * (p[:, 1] < .02); col = mix(col, np.array([.09, .08, .08]), cu); ril = ril * (1 - cu)
    return np.clip(col, 0, 1), ruv, ril

OCCHI = ((.80, .52, .13), (.42, .20, .04))
def colora_pezzo(k, p, n, c):
    from quadrupedi import RUM
    if k == 1:
        a = np.arccos(np.clip((unita(p - c[:, :3]) * c[:, 3:]).sum(1), -1, 1)); ir, bo = map(np.array, OCCHI); v = RUM.nuvole(p * 900, 2)[:, None]; col = ir * (.75 + .5 * v) + (bo - ir) * gradino(.40, .66, a)[:, None]; col = np.where((a < .27)[:, None], .012, col); col = np.where((a > .66)[:, None], np.array([.035, .025, .02]), col); col = np.where(((a > .84))[:, None], np.array([.42, .33, .28]), col); return col, np.full(len(p), .06)
    if k == 2: v = RUM.nuvole(p * 300, 2)[:, None]; return np.array([.88, .83, .70]) * (.78 + .35 * v), np.full(len(p), .30)
    if k == 3: v = RUM.nuvole(p * 250, 2)[:, None]; return np.array([.10, .085, .075]) * (.7 + .9 * v), np.full(len(p), .38)
    v = RUM.nuvole(p * 260, 2)[:, None]; return np.array([.62, .27, .27]) * (.75 + .5 * v), np.full(len(p), .32)

if __name__ == '__main__':
    import quadrupedi; quadrupedi.crea(sys.modules[__name__])
