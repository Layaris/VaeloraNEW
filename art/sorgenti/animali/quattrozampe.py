"""Volpe di Luce, Lupacchiotto di Cenere, Lince d'Ombra, Leoncino delle Lanterne: cuccioli con le misure degli animali veri, sullo stesso scheletro.
Ogni specie è una scheda (SCHEDE): ossatura, muso, orecchie, coda, manto e ciò che porta. La specie si legge dal nome del file lanciato.
Regola di Daniele (25/12/2026): teneri ma veri. Occhi piccoli, scuri e lucidi; la testa sta nel corpo più di due volte; il pelo copre con ciocche corte che seguono la pelle.
I segni accesi sono scritti nel quadro con metallo 0,5: il gioco li legge come luce."""
from famiglio import *
import famiglio as fa
SPECIE = os.path.basename(sys.argv[0])[:-3]; ST = int(sys.argv[2]); fa.tinta = tinta
SCHEDE = dict(
    volpe=dict(g=1.00, gambe=1.04, zampa=1.0, ossa=.96, petto=1.0, taglio=dict(su=.78, giu=.56, incl=.07, largo=1.12), cranio=(.043, .038, .046), L=.054, r0=(.0225, .0185), r1=(.0100, .0088), guancia=((.029, -.014, .006), (.021, .020, .026)), occhio=(.0215, .0070), ro=.0088, sg=(.52, .10, .85),
        ore=((.027, .030, -.012), (.041, .092, -.016)), orl=((.0205, .0090), (.0165, .0066), .0034), naso=(.0066, .0050, .0052), coda=[(0, .198, -.150), (0, .186, -.205), (0, .160, -.262), (0, .142, -.322)], cf=(0, .152, -.385), cr=(.015, .026, .036, .034, .008),
        tinte=dict(manto='#8a5220', fondo='#53321a', chiaro='#b9a988', scuro='#1e1410', rosa='#7d5248', iride='#8a5418', iride2='#2a1408', luce='#ffc24a', luce2='#fff0b8')),
    lupacchiotto=dict(g=1.24, gambe=1.02, zampa=1.42, ossa=1.0, petto=1.04, taglio=dict(su=.64, giu=.50, incl=.15, largo=1.10), cranio=(.044, .0375, .049), L=.062, r0=(.0255, .0225), r1=(.0168, .0138), guancia=((.031, -.014, -.006), (.022, .026, .028)), occhio=(.0190, .0090), ro=.0082, sg=(.50, .10, .86),
        ore=((.026, .028, -.014), (.038, .074, -.018)), orl=((.0210, .0098), (.0165, .0070), .0044), naso=(.0088, .0064, .0060), coda=[(0, .196, -.150), (0, .168, -.190), (0, .132, -.220), (0, .102, -.246)], cf=(0, .078, -.278), cr=(.018, .027, .033, .030, .009),
        tinte=dict(manto='#4b4a4e', fondo='#2a2a2f', chiaro='#8b867f', scuro='#151418', rosa='#5c423d', iride='#9a5a1c', iride2='#2c1207', luce='#ff5a14', luce2='#ffc25a')),
    lince=dict(g=.96, gambe=1.24, zampa=1.50, ossa=1.02, petto=.94, taglio=dict(su=.76, giu=.60, incl=.06, largo=1.12), cranio=(.047, .043, .045), L=.018, r0=(.0260, .0215), r1=(.0180, .0145), guancia=((.034, -.016, .004), (.023, .027, .024)), occhio=(.0220, .0080), ro=.0100, sg=(.36, .06, .93),
        ore=((.029, .032, -.010), (.042, .078, -.012)), orl=((.0165, .0080), (.0105, .0052), .0028), naso=(.0074, .0050, .0050), coda=[(0, .214, -.146), (0, .212, -.168), (0, .206, -.188), (0, .198, -.206)], cf=(0, .190, -.226), cr=(.017, .018, .018, .017, .012),
        tinte=dict(manto='#625e61', fondo='#3a373c', chiaro='#b2aca7', scuro='#111014', rosa='#6a4a52', iride='#a89a3a', iride2='#3a3410', luce='#9a62ff', luce2='#e0ccff')),
    leoncino=dict(g=1.30, gambe=.90, zampa=1.60, ossa=1.10, petto=1.16, taglio=dict(su=.62, giu=.46, incl=.22, largo=1.10, oltre=.42), cranio=(.0450, .0365, .050), L=.045, r0=(.0290, .0245), r1=(.0235, .0205), guancia=((.031, -.013, .002), (.022, .023, .025)), occhio=(.0208, .0095), ro=.0086, sg=(.30, .06, .95),
        ore=((.0385, .0190, -.016), (.0570, .0400, -.020)), orl=((.0180, .0090), (.0165, .0078), .0120), naso=(.0172, .0088, .0052), coda=[(0, .200, -.150), (0, .170, -.200), (0, .138, -.250), (0, .126, -.306)], cf=(0, .148, -.364), cr=(.0150, .0105, .0085, .0085, .0170),
        tinte=dict(manto='#94683a', fondo='#6a4526', chiaro='#c0a47e', scuro='#22150e', rosa='#7e5246', iride='#d08a24', iride2='#5a300c', luce='#ff9a2e', luce2='#fff0b0')))
Q = SCHEDE[SPECIE]; VO, LU_, LI, LE = (SPECIE == x for x in ('volpe', 'lupacchiotto', 'lince', 'leoncino')); GATTO = LI or LE; CU = (1.10, 1.16, 1.18)[ST - 1] if LE else 1.; CRI = LE and ST > 1; MC = (.86, 1.)[ST - 2] if CRI else 0; g_ = Q['g']; zp = Q['zampa']
k_ = (.66, .83, 1.)[ST - 1]; TE = (1.52, 1.27, 1.13)[ST - 1]; GA = Q['gambe'] * (.62, .84, 1.)[ST - 1]; MU = ((.76, .90, 1.) if LU_ else (.74, .86, 1.) if LE else (.62, .84, 1.))[ST - 1]; OR_ = (.70, .88, 1.)[ST - 1]; LZ = (.84, .94, 1.)[ST - 1]; B_ = .118; PIC = LE and ST == 1
if PIC: Q.update(cranio=(.0455, .0410, .0450), L=.026, r0=(.0262, .0222), r1=(.0205, .0170), guancia=((.0325, -.0150, .003), (.022, .026, .024)), occhio=(.0215, .0085), ro=.0100, sg=(.32, .05, .94), taglio=dict(su=.76, giu=.60, incl=.10, largo=1.12, oltre=.30), orl=((.0200, .0100), (.0205, .0088), .0150), naso=(.0110, .0070, .0052))      # il cucciolo parte dalla testa della Lince, un felino riuscito: viso corto, occhi grandi e puliti, orecchie tonde e vicine
TG = {k: v * ((1.16, 1.07, 1.)[ST - 1] if k in ('su', 'giu') else (.3, .7, 1.)[ST - 1] if k == 'incl' else 1.) for k, v in Q['taglio'].items()}      # taglia, testa, zampe, muso, orecchie: i piccoli hanno testa grande, zampe e muso corti
def su(y): return y * GA if y < B_ else y + B_ * (GA - 1)
def alt(p): y = p[:, 1] / k_; return np.where(y < B_ * GA, y / GA, y - B_ * (GA - 1))                                          # quota di un punto come nella scheda, tolta la lunghezza delle zampe
K = lambda x, y, z: V(x, su(y), z * LZ) * k_
TC = V(0, su(.268) + .010 * (TE - 1.13), .126 * LZ)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
def h_(p): return (p / k_ - TC) / TE
L_ = Q['L'] * MU; ZM = .035 + L_; tr = lambda v: tuple(np.array(v) * TE * k_)
OA, OB = np.array(Q['ore'][0]), np.array(Q['ore'][1])
if PIC: OA, OB = V(.0295, .0235, -.015), V(.0540, .0620, -.019)
if CRI: OA, OB = OA + [.0030, .0060, .0100], OB + [.0040, .0020, .0140]      # le orecchie spuntano dalla criniera
OB = OA + (OB - OA) * OR_; OR = (H(*OA), H(*OB)); ON = unita(V(.34, -.06, .94)); PT = OR[0] * .48 + OR[1] * .52; CO = [K(*c) for c in Q['coda']]; CF = K(*Q['cf'])
def volume():
    F = Forma(); g = g_ * (1.12, 1.04, 1.)[ST - 1]; pt = Q['petto']; z_ = zp * (1.10, 1.05, 1.)[ST - 1]; u = lambda o, c, r, k=.02, op=1, a=None: F.uovo(o, c, V(*r) * k_, k * k_, op, a); s2 = lambda r: tuple(np.broadcast_to(r, 2) * k_); f = lambda o, a, b, ra, rb, k=.02, op=1, lato=None: F.fuso(o, a, b, s2(ra), s2(rb), k * k_, op, lato); t = TE
    # tronco: bacino, reni, costato profondo, petto; poi collo
    u('bacino', K(0, .178, -.094), (.045 * g, .054, .062), .04); f('corpo', K(0, .184, -.066), K(0, .183, .014), (.043 * g, .046), (.047 * g, .052), .05); u('torace', K(0, .176, .026), (.049 * g * pt, .062, .072), .05); u('torace', K(0, .172, .066), (.040 * g * pt, .050 * pt, .036 * pt), .04)
    f('torace', K(0, .196, .066), K(0, .240, .100), (.043 * g, .046), (.036 * g, .038), .04); f('testa', K(0, .240, .100), H(0, -.004, -.006), (.036 * g, .038), (.036 * g, .034), .03)
    # testa: cranio, guance, fronte, muso, labbra, mento
    u('testa', H(0, .002, 0), np.array(Q['cranio']) * t, .02); gc, gr = Q['guancia']; u('guancia_s', H(*gc), np.array(gr) * t, .022); u('testa', H(.016, .018, .026), (.015 * t, .012 * t, .014 * t), .016)
    r0, r1 = np.array(Q['r0']) * t, np.array(Q['r1']) * t; f('muso', H(0, -.010, .030), H(0, -.0185, ZM), r0, r1, .016); u('mascella', H(0, -.0300, .030 + L_ * .50), (r1[0] * .92, .0080 * t, (.018 + L_ * .42) * t), .010)
    if GATTO: cu = CU; u('muso', H(.0100 * cu, -.0205, ZM + .001), (.0125 * t * cu, .0112 * t * cu, .0115 * t), .008); u('mascella', H(0, -.0350, ZM - .004), (.0105 * t * cu, .0085 * t, .0090 * t), .008)                         # cuscinetti dei baffi e mento da gatto
    else: u('muso', H(.0062, -.0225, ZM - .008), (.0072 * t * r1[0] / t / .0100, .0070 * t, .0150 * t), .008)
    if LE:                                                                             # la canna del naso larga, piatta e dritta dalla fronte al tartufo, il muso squadrato e il mento forte: senza, di fronte era un orsetto
        q = .74 if PIC else 1.
        f('muso', H(.0090 * q, .0135, .026), H(.0072 * q, -.0035, ZM - .003), (.0120 * q * t, .0115 * t), (.0105 * q * t, .0095 * t), .006); u('mascella', H(.0065, -.0375, ZM - .006), (.0112 * t, .0097 * t, .0108 * t), .007); u('muso', H(.0150 * q, -.0225, ZM - .012), (.0105 * q * t, .0125 * t, .0160 * t), .008)
    elif LI: f('muso', H(0, .0060, .036), H(0, -.0050, ZM - .001), (.0120 * t, .0100 * t), (.0095 * t, .0080 * t), .008)
    # orecchie a vela, scavate davanti
    a, b = OR; w = unita(b - a); l = unita(np.cross(ON, w)); (ra, rb), (rc, rd), re = Q['orl']; f('orecchio_s', a - w * .008 * k_, PT, (ra * t, rb * t), (rc * t, rd * t), .012, 1, l); f('punta_s', PT, b, (rc * t, rd * t), (re * t, min(re, .0045) * t), .008, 1, l); n = unita(np.cross(w, l)); n = n * np.sign(n @ ON)
    f('orecchio_s', a + w * .008 * k_ + n * .0078 * t * k_, PT + n * .0056 * t * k_, (ra * .74 * t, rb * .80 * t), (rc * .74 * t, rd * .76 * t), .004, -1, l); f('punta_s', PT + n * .0056 * t * k_, b - w * .010 * k_ + n * .0036 * k_, (rc * .74 * t, rd * .76 * t), (max(re * .55, .0016) * t, .0022 * t), .004, -1, l)
    if CRI:                                                                            # la criniera è un volume vero: un disco dietro il viso, la gorgiera, il collare di pelo sul collo
        u('testa', H(0, -.010, -.028), (.0690 * MC * t, .0620 * MC * t, .0240 * t), .014); u('testa', H(0, -.034, -.012), (.0500 * MC * t, .0380 * MC * t, .0260 * t), .016); u('collo', H(0, -.018, -.046), (.0640 * MC * t, .0640 * MC * t, .0330 * t), .024)
    # zampe davanti: spalla, omero, avambraccio, polso, mano con quattro dita
    q = .5 * (1 + z_) * Q['ossa']; f('braccio_s', K(.028 * g, .196, .044), K(.036 * g, .152, .058), .021 * q, .024 * q, .03); f('braccio_s', K(.036 * g, .152, .056), K(.038 * g, .112, .040), .0235 * q, .0165 * q, .022); f('avambraccio_s', K(.038 * g, .112, .040), K(.037 * g, .026, .053), .0165 * q, .0122 * z_ * Q['ossa'], .012); u('mano_s', K(.037 * g, .0165, .058), (.0140 * z_, .0135, .0180 * z_), .009)
    # zampe dietro: coscia piena, ginocchio avanti, garretto alto
    u('coscia_s', K(.034 * g, .166, -.098), (.0245 * g, .046, .040), .03); f('coscia_s', K(.036 * g, .160, -.092), K(.042 * g, .110, -.066), (.022 * q, .031 * q), .0180 * q, .024); f('stinco_s', K(.042 * g, .110, -.066), K(.041 * g, .054, -.122), .0175 * q, .0108 * q, .014); f('piede_s', K(.041 * g, .054, -.122), K(.041 * g, .022, -.108), .0110 * q, .0118 * z_, .010); u('piede_s', K(.041 * g, .0155, -.097), (.0135 * z_, .0130, .0185 * z_), .009)
    for zc, o, x0 in ((.071 + .006 * (z_ - 1), 'mano_s', .037 * g), (-.083 + .006 * (z_ - 1), 'piede_s', .041 * g)):
        for d in (-1.5, -.5, .5, 1.5): u(o, K(x0 + d * .0068 * z_, .0105, zc - .0035 * abs(d)), (.0050 * z_, .0092, .0098 * z_), .0028)
    q = CO + [CF]; cr = np.array(Q['cr']) * ((.80, .92, 1.)[ST - 1] if VO or LU_ else 1.)
    for i in range(4): f(f'coda{i + 1}', q[i], q[i + 1], cr[i], cr[i + 1], .030 if VO or LU_ else .014)
    return F
FORMA = volume(); volume_ = volume; SG = unita(V(*Q['sg'])); RO = Q['ro'] * TE * k_ * (1.26, 1.22, 1.18)[ST - 1]
OC = posa_occhio(FORMA, H(Q['occhio'][0], Q['occhio'][1], .030), SG, RO, k_, .64)
def volume(): return FORMA
FI = K(0, .196, .122)
G = [('corpo', None, K(0, .182, -.020)), ('bacino', 'corpo', K(0, .184, -.066)), ('torace', 'corpo', K(0, .184, .020)), ('collo', 'torace', K(0, .205, .074)), ('testa', 'collo', K(0, .246, .106)), ('muso', 'testa', H(0, -.012, .036)), ('naso', 'muso', H(0, -.014, ZM)), ('mascella', 'testa', H(0, -.024, .020)), ('guancia_s', 'testa', H(*Q['guancia'][0])), ('orecchio_s', 'testa', OR[0]), ('punta_s', 'orecchio_s', PT), ('palpebra_s', 'testa', OC),
     ('braccio_s', 'torace', K(.036 * g_, .156, .056)), ('avambraccio_s', 'braccio_s', K(.038 * g_, .112, .040)), ('mano_s', 'avambraccio_s', K(.037 * g_, .034, .051)), ('coscia_s', 'bacino', K(.036 * g_, .168, -.092)), ('stinco_s', 'coscia_s', K(.042 * g_, .110, -.066)), ('piede_s', 'stinco_s', K(.041 * g_, .050, -.121)), ('coda1', 'bacino', CO[0]), ('coda2', 'coda1', CO[1]), ('coda3', 'coda2', CO[2]), ('coda4', 'coda3', CO[3]), ('cosa', 'testa' if VO and ST == 1 else 'collo' if LE else 'torace', H(-.030, .040, -.004) if VO and ST == 1 else FI)]
SK = Ossa(G); T_ = {k: tinta(v) for k, v in Q['tinte'].items()}; MANTO, FONDO, CHIARO, SCURO, ROSA, ACCESO, ACCESO2 = (T_[k] for k in ('manto', 'fondo', 'chiaro', 'scuro', 'rosa', 'luce', 'luce2'))
p_ = .0033 * k_; ASSI = (asse([(0, .115 * k_ * g_ * TE ** .5, p_)]), asse([(-.010, (TC[1] + OB[1] * TE + .02) * k_, p_)]), asse([(min(CF[2], CO[3][2]) - .045 * k_, (TC[2] + (ZM + .03) * TE) * k_, p_)]))

# ------------------------------------------------------------------ cose che porta
def pesi(q, o='torace'): w = np.zeros((len(q), len(SK.ossa))); w[:, SK.ix[o]] = 1; return w
def pezzi(cam):
    R = occhi(OC, RO, SG) + palpebre(OC, RO, SG, TG, MANTO); n = np.array(Q['naso']) * TE * k_ * (np.array([1.10, 1.05, .9]) if PIC else np.array([.76, .98, 1.]) if LE else 1.); P, F = sfera(posa_occhio(FORMA, H(0, -.0125, ZM), V(0, .34 if LE else .12, .94 if LE else .99), n[2], k_, .15 if GATTO else .35), n, 14 if LE else 10, 8 if LE else 6); P[:, 0] *= np.interp(P[:, 1], [P[:, 1].min(), P[:, 1].max()], [.20 if LE else .62, 1.06]); R.append((P, F, 'naso', 3, tinta('#17100f') if not LE else tinta('#8c5446')))      # naso a cuore: largo sopra, stretto sotto
    if VO and ST == 1: fiore(R)
    else: collare(R, cam)
    return R
def fiore(R):
    """Una margherita infilata dietro l'orecchio."""
    c = OR[0] * V(-1, 1, 1) + V(-.004, .012, .010) * k_; n = unita(V(-.42, .42, .80)); u = unita(np.cross(V(0, 1, 0), n)); v = np.cross(n, u)
    for i in range(8): a = i * np.pi / 4; d, l = u * np.cos(a) + v * np.sin(a), -u * np.sin(a) + v * np.cos(a); g = [[c + (d * r + l * w * z + n * (.004 * np.sin(r * 110) + .0014 * (i % 2) - .0010 * abs(z))) * TE * k_ for z in (-1, 0, 1)] for r, w in ((.003, .0022), (.011, .0052), (.0185, .0046), (.022, .0018))]; P, F = lamina(g); R.append((P, F, 'cosa', 9, tinta('#d8d2c4'), False))
    P, F = sfera(c + n * .003 * k_, .0058 * TE * k_, 8, 5); R.append((P, F, 'cosa', 7, tinta('#c98a1c'), False))
AX, CC = unita(V(0, .66, .75)), K(0, .212, .082)
def collare(R, cam):
    """Volpe: nastro con un piccolo sole. Lupo: corda, cuoio borchiato, pietra di brace e imbraco. Lince: fascia viola con la luna. Leoncino: cordone rosso e lanternina."""
    u = V(1, 0, 0); v = np.cross(AX, u); an = np.linspace(0, 2 * np.pi, 21)[:-1]; RR = []; lar, sp0, tp, co = dict(volpe=(.0085, .0050, 4, '#a89a74'), lupacchiotto=(.0060, .0075, 4, '#7a5f3c') if ST == 1 else (.0085, .0050, 8, '#44281a'), lince=(.0080, .0050, 4, '#3a2466'), leoncino=(.0052, .0062, 4, '#7c1f14'))[SPECIE]
    for h, sp in ((-1, .0), (-.75, .75), (0, 1.), (.75, .75), (1, .0)):
        r = []
        for x in an: d = u * np.cos(x) + v * np.sin(x); t = np.linspace(.01, .15, 121) * k_; q = CC + AX * h * lar * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 60; r.append(q[i] + d * (sp * sp0 + .0035) * k_)
        RR.append(r)
    P, F = anelli(RR, False); R.append((P, F, pesi(P, 'collo') * .6 + pesi(P) * .4, tp, tinta(co), False)); g = np.array(RR[2]); f = g[np.argmax(g[:, 2] - g[:, 1])]; n = unita(np.cross(u, -AX)); n = n * np.sign(n[2]); n = unita(n + V(0, -.12, .3)); m = 12; s = np.arange(m) * 2 * np.pi / m; ruota_ = lambda c, h, r: c + n * h * k_ + (np.outer(np.cos(s), u) + np.outer(np.sin(s), np.cross(n, u))) * np.reshape(r, (-1, 1)) * k_
    def ciondolo(c, r, denti=0., gemma=True, met='#b8923c'):
        ra = r * np.where(np.arange(m) % 2, 1 - denti, 1.); P, F = anelli([[c - n * .002 * k_] * m, ruota_(c, .0, ra * .98), ruota_(c, .0030, ra * .92), ruota_(c, .0045, np.full(m, r * .58))], False); R.append((P, F, 'cosa', 6, tinta(met), False)); P, F = anelli([ruota_(c, .0030, np.full(m, r * .58))[::2], ruota_(c, .0062, np.full(m, r * .38))[::2], [c + n * .0078 * k_] * (m // 2)], False); R.append((P, F, 'cosa', 13 if gemma else 6, ACCESO if gemma else tinta(met), False))
    c = f + n * .005 * k_ - AX * .012 * k_
    if VO:
        ciondolo(c, .0165, .34, ST == 3)
        if ST == 3:
            b = max(g, key=lambda q: q[1] - .6 * abs(q[0] - .02)); o = unita(b - CC); P, F = sfera(b + o * .002 * k_, V(.0085, .0070, .0070) * k_, 8, 5); R.append((P, F, 'torace', 4, tinta('#968862'), False))
            for z0, L in ((-1, .066), (1, .054)): P, F = lamina([[b + o * (.004 + .008 * np.sin(np.pi * t)) * k_ + V(z0 * .034 * np.sin(1.5 * t) + .006 * z0, .003 * np.sin(4.2 * t + z0) - .030 * t * t, -L * t) * k_ + V(z * (.0050 + .003 * t), -z * z0 * (.0030 + .0040 * t), 0) * k_ for z in (-1, 0, 1)] for t in np.linspace(0, 1, 6)]); R.append((P, F, 'torace', 4, tinta('#a89a74'), False))
    elif LU_ and ST == 1:
        P, F = sfera(f + n * .003 * k_, V(.0095, .0085, .0080) * k_, 8, 6); R.append((P, F, 'cosa', 4, tinta('#6a5030'), False))
        for z in (-1, 1): P, F = tubo([f + n * .003 * k_, f + V(z * .009, -.011, .005) * k_, f + V(z * .012, -.026, .005) * k_], V(.0038, .0036, .0046) * k_, 5); R.append((P, F, 'cosa', 4, tinta('#7a5f3c'), False))
    elif LU_:
        ciondolo(c, .0135, 0., True, '#8f8878')
        for i in range(0, 20, 2):
            if g[i][2] > CC[2] and abs(g[i][0]) < .012 * k_: continue
            d = unita(g[i] - CC - AX * ((g[i] - CC) @ AX)); l = unita(np.cross(AX, d)); b = g[i]; P, F = anelli([[b + (AX * np.cos(a) + l * np.sin(a)) * .0040 * k_ for a in np.arange(5) * 2 * np.pi / 5], [b + d * .0045 * k_] * 5], False); R.append((P, F, pesi(P, 'collo') * .6 + pesi(P) * .4, 6, tinta('#8f8878'), False))
        if ST == 3:                                                                    # una cinghia dietro le spalle e una lungo la schiena
            RR = []
            for z, sp in ((-.0085, .000), (-.0065, .0050), (.0065, .0050), (.0085, .000)):
                r = []
                for x in an: d = V(np.cos(x), np.sin(x), 0); t = np.linspace(.01, .16, 121) * k_; q = K(0, .180, -.012) + V(0, 0, z) * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 60; r.append(q[i] + d * (sp + .0015) * k_)
                RR.append(r)
            P, F = anelli(RR, False); R.append((P, F, pesi(P, 'corpo'), 8, tinta('#44281a'), False)); w = np.linspace(.40, .16, 161) * k_; cr = []
            for a in np.linspace(.050, -.012, 6) * k_: pp = np.stack([0 * w, w, 0 * w + a], 1); cr.append(pp[np.where(cam(pp) < .003 * k_)[0][0]])
            P, F = lamina([[q + V(e * .0072 * k_, (.0032 if e == 0 else .0012) * k_, 0) for e in (-1, 0, 1)] for q in cr]); R.append((P, F, pesi(P, 'corpo') * .5 + pesi(P) * .5, 8, tinta('#4e3020'), False))
    elif LI:
        if ST > 1: ciondolo(c, (.0120, .0140)[ST - 2], 0., True, '#a4a8b4')
    elif ST == 1: P, F = sfera(f + n * .004 * k_ - AX * .006 * k_, .0085 * k_, 9, 6); R.append((P, F, 'cosa', 6, tinta('#b8923c'), False))      # sonaglio
    else:                                                                              # lanternina di carta con i due cerchi d'ottone
        L = f + n * .009 * k_ + V(0, -.021, .003) * k_; a = np.arange(10) * np.pi / 5; q = lambda h, r: L + (V(0, h, 0) + np.outer(np.cos(a), V(1, 0, 0)) * r + np.outer(np.sin(a), V(0, 0, 1)) * r) * k_ * (1.05 if ST == 3 else .85); es = ((-.0125, .0062), (-.0080, .0110), (0, .0128), (.0080, .0110), (.0125, .0062))
        for (h0, r0), (h1, r1) in zip(es, es[1:]): P, F = anelli([q(h0, r0), q(h1, r1)], False); R.append((P, F, 'cosa', 13, ACCESO if abs(h0 + h1) < .012 else ACCESO * [.80, .52, .30], False))      # carta calda: chiara nel mezzo, ambra verso i cerchi
        for h, r in es[1:-1]: P, F = anelli([q(h - .0006, r + .0003), q(h, r + .0009), q(h + .0006, r + .0003)]); R.append((P, F, 'cosa', 8, tinta('#6b3a16'), False))      # stecche
        for h in (-1, 1): P, F = anelli([q(h * .0120, .0072), q(h * .0150, .0066), q(h * .0155, .0010)]); R.append((P, F, 'cosa', 6, tinta('#b8923c'), False))
        P, F = tubo([L + V(0, .014, 0) * k_, L + V(0, .022, -.003) * k_, f + n * .002 * k_ + V(0, .004, 0) * k_], .0021 * k_, 5); R.append((P, F, 'cosa', 8, tinta('#3a2016'), False)); P, F = tubo([L - V(0, .015, 0) * k_, L - V(0, .022, 0) * k_, L - V(0, .034, 0) * k_], V(.0016, .0030, .0036) * k_, 5); R.append((P, F, 'cosa', 4, tinta('#7c1f14'), False))

# ------------------------------------------------------------------ manto
CR = [tinta(c) for c in ('#3e2111', '#7a4420', '#b87838')]                            # criniera: radice, mezzo, punta
def bb(w, *a): return sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))
TESTA = ('testa', 'muso', 'naso', 'mascella', 'guancia', 'palpebra'); CODA = ('coda1', 'coda2', 'coda3', 'coda4')
def chiazze(p, passo, r, seme=1):
    """Macchie tonde sparse come sul pelo di un felino: distanza dal centro più vicino, in parti di r (1 = bordo)."""
    q = p / k_ / passo; c = np.floor(q); D = np.full(len(p), 9.)
    for i in range(-1, 2):
        for j in range(-1, 2):
            for l in range(-1, 2):
                v = c + [i, j, l]; s = lambda a: np.modf(np.abs(np.sin(v @ [12.9898 + a, 78.233, 37.719 + 3 * a] + seme)) * 43758.5453)[0]; o = v + .2 + .6 * np.stack([s(0), s(1.7), s(3.1)], 1); D = np.minimum(D, np.linalg.norm(q - o, axis=1) * passo / r / (.75 + .5 * s(5.3)))
    return D
def criniera(p):
    """0..1: dove comincia la criniera (il disco dietro il viso e il collo), con il bordo a ciocche; e quanto si è verso l'orlo."""
    if not CRI: return np.zeros(len(p)), np.zeros(len(p))
    q = h_(p); r = np.hypot(q[:, 0], q[:, 1] + .008) / MC; an = np.arctan2(q[:, 0], q[:, 1] + .008); o = .0035 * np.sin(np.abs(an) * 17 + 2) + .004 * (RUM2.nuvole(p * 70 / k_, 2) - .5); d = (p - CC) @ AX / k_
    return gradino(.0035, -.0045, q[:, 2] + o - .42 * np.maximum(r - .046, 0)) * gradino(-.012, .004, d + o) * gradino(.030, .040, r + .4 * np.maximum(-q[:, 2] - .01, 0)), gradino(.040, .066, r)
def manto(p, w, n):
    """Colore di fondo punto per punto: serve al quadro e alle ciocche."""
    N1 = RUM.nuvole(p * 15 / k_, 3) - .5; N2 = RUM2.nuvole(p * 55 / k_, 2) - .5; q = h_(p); x = np.abs(q[:, 0]); y, z = alt(p), p[:, 2] / k_ / LZ; te = np.clip(bb(w, *TESTA), 0, 1); cd = bb(w, *CODA); tr_ = np.clip(1 - te - cd, 0, 1); col = np.tile(MANTO, (len(p), 1)); X = np.abs(p[:, 0]) / k_
    za, piedi = bb(w, 'mano', 'avambraccio', 'piede', 'stinco'), bb(w, 'mano', 'piede'); sch = gradino(.10, .80, n[:, 1] + .6 * N1) * tr_; ve = gradino(-.25, -.70, n[:, 1] + .3 * N2) * tr_ * gradino(.075, .10, y); pe = tr_ * gradino(.35, .75, n[:, 2] + .3 * N2) * gradino(.035, .055, z) * gradino(.115, .135, y)
    if VO:
        col = mescola(col, FONDO, np.clip(.75 * sch + .7 * N1, 0, .72)); col = mescola(col, CHIARO * .80, np.clip(.45 * tr_ * gradino(.3, -.3, n[:, 1]) + .8 * N1, 0, .42)); col = mescola(col, CHIARO, np.maximum(ve, pe) * .92)
        lab = np.where(q[:, 2] > .036, gradino(-.0105, -.0165, q[:, 1] + .004 * N2) * gradino(.0040, .0070, x), gradino(-.002, -.012, q[:, 1] + .16 * np.minimum(x - .034, 0) + .010 * N2)) * gradino(-.028, -.010, q[:, 2]); col = mescola(col, CHIARO * 1.05, te * np.maximum(lab, gradino(-.026, -.031, q[:, 1])) * .95); col = mescola(col, FONDO * 1.15, te * .55 * gradino(.008, .004, x) * gradino(.030, .045, q[:, 2]) * gradino(-.014, -.009, q[:, 1]))
        ca = gradino(.098, .062, y + .016 * N2 + .010 * n[:, 2]) * np.clip(za, 0, 1); col = mescola(col, SCURO, ca * .93)
        d = (p - CO[3]) @ unita(CF - CO[3]) / np.linalg.norm(CF - CO[3]); col = mescola(col, FONDO, cd * np.clip(.35 + N1 * 1.4, 0, .6) * gradino(-.2, .6, n[:, 1])); col = mescola(col, CHIARO * 1.06, gradino(.0, .28, d + .45 * N2) * gradino(.2, .5, bb(w, 'coda4')) * .96)
    elif LU_:
        sel = np.clip(tr_ * gradino(.158, .200, y + .030 * N1) * gradino(.082, .052, z), 0, 1); col = mescola(col, FONDO, np.clip(.85 * sel + .30 * sch + .8 * N1, 0, .88)); col = mescola(col, CHIARO * .85, np.clip(tr_ * gradino(.155, .115, y) * .55 + .7 * N1, 0, .55)); col = mescola(col, CHIARO, np.maximum(ve, pe) * .80); col = mescola(col, CHIARO * .78, np.clip(za, 0, 1) * gradino(.10, .05, y) * .70); col = mescola(col, FONDO, np.clip(za, 0, 1) * gradino(.5, .9, n[:, 2]) * gradino(.02, .05, y) * .35)
        gu = np.where(q[:, 2] > .038, gradino(-.008, -.015, q[:, 1]) * gradino(.004, .008, x), gradino(.002, -.010, q[:, 1] + .014 * N2)) * gradino(-.030, -.008, q[:, 2]); col = mescola(col, CHIARO * 1.02, te * np.maximum(gu, gradino(-.026, -.031, q[:, 1])) * .88); col = mescola(col, CHIARO * .95, te * gradino(.0075, .0045, np.hypot(x - .0165, (q[:, 1] - .0185) * 1.3)) * (q[:, 2] > .01) * .80); col = mescola(col, FONDO * .85, te * gradino(.0095, .003, x + .08 * np.abs(N2) * .1) * gradino(.004, .012, q[:, 1]) * .70); col = mescola(col, FONDO * .8, te * gradino(.014, .024, q[:, 1]) * .45)
        d = (p - CO[2]) @ unita(CF - CO[2]) / np.linalg.norm(CF - CO[2]); col = mescola(col, FONDO, cd * gradino(-.2, .7, n[:, 1]) * .65); col = mescola(col, SCURO, gradino(.55, .80, d + .3 * N2) * gradino(.3, .7, bb(w, 'coda3', 'coda4')) * .92)
    elif LI:
        col = mescola(col, FONDO, np.clip(.60 * sch + .8 * N1, 0, .7)); col = mescola(col, CHIARO * .82, np.clip(.50 * (tr_ + za) * gradino(.2, -.4, n[:, 1]) + .7 * N1, 0, .5)); col = mescola(col, CHIARO * 1.05, np.maximum(ve, pe) * .92); m = chiazze(p, .026, .0078); col = mescola(col, SCURO, gradino(1.10, .70, m + .35 * N2) * np.clip(1 - te - ve - pe, 0, 1) * gradino(.016, .03, y) * (.55 + .3 * sch))
        gu = np.where(q[:, 2] > .032, gradino(-.006, -.013, q[:, 1]) * gradino(.004, .009, x), gradino(-.004, -.014, q[:, 1] + .010 * N2)) * gradino(-.034, -.012, q[:, 2]); col = mescola(col, CHIARO * 1.12, te * np.maximum(gu, gradino(-.026, -.031, q[:, 1])) * .94); col = mescola(col, CHIARO * 1.05, te * gradino(.0085, .0045, np.hypot(x - .0200, (q[:, 1] - .0195) * 1.5)) * (q[:, 2] > .01) * .75)
        for a in (.0062, .0165): col = mescola(col, SCURO, te * gradino(.0026, .0010, np.abs(x - a - .10 * np.maximum(q[:, 1] - .02, 0))) * gradino(.020, .026, q[:, 1]) * .75)
        col = mescola(col, SCURO, te * gradino(.0030, .0012, np.abs(q[:, 1] - .001 + .55 * (x - .031))) * gradino(.031, .036, x) * gradino(-.03, -.01, q[:, 2]) * .50); col = mescola(col, SCURO, gradino(.45, .75, (p - CO[0]) @ unita(CF - CO[0]) / np.linalg.norm(CF - CO[0])) * np.clip(cd * 1.3, 0, 1) * .95)
    else:
        col = mescola(col, FONDO, np.clip(.60 * sch + .8 * N1, 0, .62)); col = mescola(col, CHIARO * .88, np.clip(.45 * (tr_ + za) * gradino(.2, -.4, n[:, 1]) + .7 * N1, 0, .5)); col = mescola(col, CHIARO * 1.05, np.maximum(ve, pe) * .85); m = chiazze(p, .030, .0095, 7); col = mescola(col, FONDO * .82, gradino(1.15, .80, m + .3 * N2) * gradino(.25, .55, m) * np.clip(1 - te - ve, 0, 1) * (.78, .40, .20)[ST - 1])
        m2 = chiazze(p, .0125 * TE, .0036 * TE, 5); col = mescola(col, SCURO * 1.5, te * gradino(1.10, .72, m2 + .25 * N2) * gradino(.012, .020, q[:, 1]) * gradino(.052, .040, q[:, 2]) * (.62, .22, 0.)[ST - 1])      # i piccoli di leone hanno la fronte e i fianchi a macchie: senza, da vicino sembravano orsetti
        col = mescola(col, SCURO * 1.2, te * gradino(.0032, .0010, np.abs(x - .0135 + .30 * np.maximum(.006 - q[:, 1], 0))) * gradino(-.012, -.004, q[:, 1]) * gradino(.013, .008, q[:, 1]) * (q[:, 2] > .02) * .55)      # riga scura dall'occhio al naso
        gu = np.where(q[:, 2] > .034, gradino(-.004, -.012, q[:, 1]) * gradino(.004, .009, x), gradino(-.008, -.018, q[:, 1] + .010 * N2)) * gradino(-.030, -.005, q[:, 2]); col = mescola(col, CHIARO * 1.10, te * np.maximum(gu, gradino(-.026, -.031, q[:, 1])) * .92); col = mescola(col, CHIARO * 1.02, te * gradino(.0090, .0045, np.hypot(x - .0200, (q[:, 1] - .0010) * 1.2)) * (q[:, 2] > .01) * .6); col = mescola(col, FONDO, te * gradino(.012, .003, x) * gradino(.010, .024, q[:, 1]) * .45)
        d = (p - CO[3]) @ unita(CF - CO[3]) / np.linalg.norm(CF - CO[3]); col = mescola(col, SCURO * 1.3, gradino(.25, .55, d) * gradino(.2, .5, bb(w, 'coda4')) * .92)
    if CRI: cr, orl = criniera(p); cr = cr * (1 - np.clip(bb(w, 'orecchio', 'punta'), 0, 1)); col = mescola(col, mescola(np.tile(CR[0], (len(p), 1)), CR[1], np.clip(.30 + .55 * orl + 1.1 * N2, 0, 1)), cr)
    oc = np.clip(bb(w, 'orecchio', 'punta'), 0, 1); den = gradino(.30, .70, n @ ON); col = mescola(col, mescola(np.tile(ROSA, (len(p), 1)), CHIARO, np.clip(.25 + N2, 0, .6)), oc * den * .85); fuo = oc * (1 - den); dp = np.linalg.norm((np.stack([X, p[:, 1] / k_, z], 1) - OR[1] / k_), axis=1) / TE; col = mescola(col, SCURO, fuo * (gradino(.062, .036, dp + .02 * N2) if VO else gradino(.030, .012, dp) * (1 if LI else .6) if not LE else gradino(.040, .024, dp)) * .90); return np.clip(col, 0, 1)
def crepa(f, p, e=.0016):
    """Distanza vera dalla linea dove f cambia segno: le crepe restano sottili ovunque."""
    v = f(p); g = np.sqrt(sum(((f(p + np.eye(3)[i] * e * k_) - v) / e) ** 2 for i in range(3))); return np.abs(v) / np.maximum(g, 2.)
def segni(p, w, n):
    """Dove il pelo è acceso (0..1): poco e sottile, come una luce sotto il pelo. Volpe: fiamma in fronte, da grande due virgole sulla spalla. Lupo: crepe di brace sul dorso. Lince: niente, si accendono i pennelli e la coda (gli orli delle macchie erano puntini viola senza senso). Leoncino: niente, la luce è nella lanterna."""
    q = h_(p); x = np.abs(q[:, 0]); te = np.clip(bb(w, *TESTA), 0, 1); y, z = alt(p), p[:, 2] / k_ / LZ
    if VO:
        r = gradino(1.10, .80, x / .0042 + np.abs(q[:, 1] - .0255) / .0110) * te * (q[:, 2] > .0)
        if ST > 1: r = np.maximum(r, gradino(.0016, .0007, np.abs(x - .0085 - 9. * (q[:, 1] - .026) ** 2 * 6)) * gradino(.0085, .0065, np.abs(q[:, 1] - .027)) * te * (q[:, 2] > .0))
        return r
    if LU_:
        so = RUM.nuvole(p * 9 / k_ + 7, 2); d1, d2 = crepa(lambda q: RUM.nuvole(q * 13 / k_ + 2.7, 2) - .5, p), crepa(lambda q: RUM2.nuvole(q * 27 / k_, 2) - .5, p); dove = gradino(.128, .165, y) * (1 - np.clip(te + bb(w, 'orecchio', 'punta', 'coda2', 'coda3', 'coda4', 'collo'), 0, 1)) * gradino((.54, .47, .40)[ST - 1], (.60, .53, .46)[ST - 1], so); return np.maximum(gradino(.0021, .0008, d1), gradino(.0013, .0005, d2) * gradino(.010, .005, d1)) * np.clip(dove, 0, 1)
    return 0 * x
def verso(p, n, w):
    te = np.clip(bb(w, *TESTA), 0, 1)[:, None]; co = bb(w, *CODA)[:, None]; za = np.clip(bb(w, 'mano', 'avambraccio', 'piede', 'stinco'), 0, 1)[:, None]; oc = np.clip(bb(w, 'orecchio', 'punta'), 0, 1)[:, None]
    r = (V(0, -.42, -1.) * (1 - te) + (unita(p - H(0, -.006, ZM + .012)) + V(0, .05, -.30)) * te) * (1 - co) * (1 - za) * (1 - oc) + unita(CF - CO[1]) * co + V(0, -1, -.12) * za + unita(OR[1] - OR[0]) * oc
    if CRI: q = unita((h_(p) - V(0, -.008, 0)) * [1, 1, 0]); c = criniera(p)[0][:, None] * (1 - oc); r = r * (1 - c) + (q * .85 + V(0, -.18, -.60)) * c
    return r
def colora(p, n, w, tp, ex, A, ao):
    N2 = RUM2.nuvole(p * 60 / k_, 2) - .5; q = h_(p); x = np.abs(q[:, 0]); te = np.clip(bb(w, *TESTA), 0, 1); base = manto(p, w, n); col = base * (.58 + .66 * A[:, None]) * (1 + .24 * N2[:, None]) * (.86 + .28 * RUM2.nuvole(p * 26 / k_, 2)[:, None])
    col = mescola(col, base * 1.0 + .05 * CHIARO, gradino(.72, .95, A) * .35)                                                                                 # le punte dei peli prendono più luce del fondo
    # occhio: la palpebra è pelle col suo pelo corto; scuro solo il margine umido, un'ombra leggera attorno e l'angolo verso il naso
    dr = vicino_rima(p, OC, RO, SG, TG); vo = np.linalg.norm(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC, axis=1) / RO; col = mescola(col, col * .62, te * gradino(1.45, 1.10, vo) * .14); col = mescola(col, SCURO * .8, gradino(.17, .05, dr) * (vo < 1.4) * te * np.where(tp == 2, .42 if PIC else .90, .30 + .60 * gradino(.55, .30, (np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC) @ assi_occhio(SG)[2] / RO)))      # sulla pelle il bordo scuro sta agli angoli e sotto: sopra si vedrebbe a occhi chiusi
    if GATTO: s, l, u_ = assi_occhio(SG); o = (np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC) / RO; a_, b_ = o @ l, o @ u_; col = mescola(col, SCURO * .8, te * gradino(.20, .06, np.abs(b_ + TG['incl'] + .9 * (np.abs(a_) - .9))) * gradino(-.80, -.95, a_) * gradino(-1.55, -1.25, a_) * (.08 if LE else .30))
    # bocca: dal naso scende il solco, poi la linea gira attorno ai cuscinetti (gatti: piega in giù e finisce lì) o corre dritta lungo il labbro (cani); sfuma verso l'angolo, mai all'insù
    dz = np.maximum(ZM - q[:, 2], 0)
    if GATTO: cu = CU; ym = -.0268 - .0030 * gradino(.001, .0120 * cu, x) if LI else -.0238 - .0078 * np.clip(x / (.0135 * cu), 0, 1.25) ** .8; ym = ym - (.05 if LI else .14) * np.maximum(dz - .006, 0); fine = gradino(.011, .004, dz) if LE else gradino(.021, .009, dz)
    else: ym = -.0262 - .0016 * gradino(.001, .008, x) - .050 * dz; fine = gradino(L_ * .80, L_ * .35, dz)
    bo = te * gradino(.0013, .0004, np.abs(q[:, 1] - ym)) * fine * (q[:, 2] > .02); BO = bo; col = mescola(col, SCURO * .8, bo * .80); col = mescola(col, base * .60, te * gradino(.0048, .0010, np.abs(q[:, 1] - ym - .0008)) * fine * (q[:, 2] > .02) * .38); col = mescola(col, SCURO * .9, te * gradino(.0009, .0003, x) * (q[:, 1] < -.017) * (q[:, 1] > ym) * (q[:, 2] > ZM - .014) * .62)
    ba = te * gradino(.0011, .0005, np.min([np.hypot(q[:, 2] - (ZM - a), (q[:, 1] + b)) for a, b in ((.010, .0175), (.016, .0165), (.022, .0160), (.012, .0215), (.019, .0210))], axis=0)) * (x > .004); col = mescola(col, SCURO, ba * .7)
    ruv = .82 - .10 * A; met = 0 * ruv; quanto = np.ones(len(p)) * (1 - .55 * te * gradino(.02, .045, q[:, 2])) * (1 - .5 * bb(w, 'orecchio', 'punta')); xp = np.where(p[:, 2] > -.01, .037 * g_, .041 * g_); z_ = zp * (1.08, 1.04, 1.)[ST - 1]; di = gradino(.026, .014, alt(p)) * gradino(.0014, .0004, np.min([np.abs(np.abs(np.abs(p[:, 0]) / k_ - xp) - a * z_) for a in (0., .0068)], axis=0)) * (n[:, 2] > .1); col = mescola(col, SCURO * .7, di * .75); un = gradino(.0068, .0050, alt(p)) * gradino(.55, .85, n[:, 2]) * bb(w, 'mano', 'piede'); col = mescola(col, SCURO * 1.2, un * .6)
    se = segni(p, w, n) * (tp == 0); col = mescola(col, mescola(np.tile(ACCESO, (len(p), 1)), ACCESO2, gradino(.6, 1., se) * (.35 + .5 * A)), gradino(.15, .7, se)); met = np.where(se > .3, .5, met); quanto = quanto * (1 - .7 * se)
    k = (tp >= 3) & (tp < 13); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; met[k] = np.where(met[k] > .3, np.maximum(met[k], .85), 0); quanto[tp > 0] = 0; k = tp == 3; nr = np.min([np.hypot((np.abs(q[k][:, 0]) - .0032 * Q['naso'][0] / .0066), (q[k][:, 1] + .0135) * 1.3)], axis=0); col[k] = mescola(col[k], SCURO * .15, gradino(.0024, .0012, nr) * .95); k = tp == 13; col[k] = mescola(np.tile(ACCESO, (k.sum(), 1)), ACCESO2, gradino(.35, .7, RUM.nuvole(p[k] * 260 / k_, 2)) * .8); met[k] = .5; ruv[k] = .25
    if LE and ST > 1 and k.any(): y_ = p[k][:, 1]; y_ = np.abs((y_ - y_.min()) / max(np.ptp(y_), 1e-6) - .5) * 2; col[k] = mescola(np.tile(tinta('#a8420c'), (k.sum(), 1)), tinta('#e08a2c'), gradino(.95, .15, y_))      # lanterna di carta: brace ai cerchi, miele nel mezzo, mai bianca
    k = tp == 2; quanto[k] = .9; ruv[k] = np.where(dr[k] < .14, .25, ruv[k]); k = tp == 1
    if k.any(): col[k] = occhio_vero(p[k], OC, SG, T_['iride'], T_['iride2'], .46 if GATTO else .52); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .04, 1), met, quanto
def rilievo(p, n, w, tp, ex): return (tp == 3) * .0004 * k_ * RUM2.nuvole(p * 520 / k_, 2) + (tp == 4) * .0016 * k_ * pelo_steso(p, np.tile(V(.5, .5, .6), (len(p), 1)), 80. / k_, .05 * k_, 7)
PELO = (640. / k_, .020 * k_, .0011 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o; y = c[1] / k_ / GA
    if b in ('orecchio', 'punta'): return 30 + (n @ ON > .15)
    if b in ('testa', 'muso', 'mascella', 'guancia', 'palpebra', 'naso'): return 10
    if b in ('avambraccio', 'mano', 'braccio') and y < .100: return 20 + (c[0] > .037 * g_ * k_)
    if b in ('stinco', 'piede', 'coscia') and y < .100: return 22 + (c[0] > .041 * g_ * k_)
    if b.startswith('coda') and c[2] < CO[1][2]: return 26 + (n[1] < 0) * (not (VO or LU_))
    return 0 if n[1] > -.45 else 1
TRIANGOLI = 1560; LENTI = [(H(0, -.004, .030), 1.9, .085 * k_ * TE)]; SIGMA = {x: v * k_ for x, v in {'': .018, 'testa': .016, 'collo': .024, 'muso': .010, 'naso': .003, 'mascella': .004, 'orecchio': .004, 'punta': .010, 'guancia': .012, 'mano': .006, 'piede': .006, 'avambraccio': .009, 'stinco': .009, 'braccio': .016, 'coscia': .018, 'coda1': .014, 'coda2': .020, 'coda3': .020, 'coda4': .018, 'torace': .030, 'bacino': .030, 'corpo': .030}.items()}

# ------------------------------------------------------------------ ciocche
def chiome(cam, P, T, W, livello):
    """Ciocche corte dove il pelo si stacca dalla sagoma: guance, collo, petto, gomiti, calzoni, coda. Seguono la pelle, col colore del manto in quel punto."""
    gr = (1., 1.45, 2.2)[livello]; R = []; ph = lambda a: np.abs(h_(a) * [1, 1, 1]); Y, Z = alt, lambda a: a[:, 2] / k_ / LZ
    def lontano(a):                                                                    # quanto un punto è lontano dall'orecchio: lì niente ciocche, prenderebbero il nero del suo dorso
        q = np.stack([np.abs(a[:, 0]), a[:, 1], a[:, 2]], 1) - OR[0]; v = OR[1] - OR[0]; t = np.clip(q @ v / (v @ v), 0, 1); return np.linalg.norm(q - t[:, None] * v, axis=1)
    def metti(dove, quanti, verso_, lungo, largo, sch=.30, curva=.10, seme=3, aff=.5, caos=.08, morb=.90, stacco=(.88, .97, 1.08), tinte=None, vario=.12, luce=None):
        m = quanti[livello]
        if not m: return
        p, n, w = semina(cam, P, T, W, (lambda a, b: dove(a, b) * (lontano(a) > .024 * TE * k_)) if LE else dove, quanti[0], seme); p, n, w = p[:m], n[:m], w[:m]
        if not len(p): return
        base = manto(p, w, n) if tinte is None else tinte(p); base = base if luce is None else base * luce(p)[:, None]; r = np.random.default_rng(seme).uniform(1 - vario, 1 + vario, (len(p), 1)); L = np.broadcast_to(lungo(p) if callable(lungo) else lungo, len(p)); R.append(punte(p, n, w, verso_(p, n), L * k_, largo * k_ * gr, lambda a, k: np.clip((base[k] if isinstance(base, list) else base) * stacco[k] * r, 0, 1) ** 2.2, sch, curva, morb, seme + 1, aff, caos))
    te = lambda p: bb(p, 0)
    gc = np.array(Q['guancia'][0]); ge = dict(volpe=.024, lupacchiotto=.027, lince=.040, leoncino=.020)[SPECIE] * (.8, .92, 1.)[ST - 1]; vg = V(.35, -.95, -.35) if LI else V(.40, -.45, -.80)
    metti(lambda a, b: gradino(.030, .012, np.linalg.norm((h_(a) - (gc + V(.012, -.006, -.010))) * [.7, .9, 1], axis=1)), (30, 14, 5), lambda p, n: vg + n * .10, ge, .0072 if LE else .0095, seme=3, curva=.12)
    metti(lambda a, b: (Z(a) > .045) * (Z(a) < .125) * (Y(a) > .195) * gradino(.030, .042, np.where((a - CC) @ AX > 0, (a - CC) @ AX, 0 if CRI else np.maximum(-((a - CC) @ AX), 0) * 1.7) / k_) * (h_(a)[:, 1] < .020), (30, 14, 5), lambda p, n: V(0, -.62, -.70) + n * .16, .024 * (1.45 if LU_ else 1.), .0105, seme=11, curva=.14, tinte=(lambda p: [np.tile(np.clip(CR[k] * (.9, 1., .92)[k], 0, 1), (len(p), 1)) for k in (0, 1, 2)]) if CRI else None)
    metti(lambda a, b: gradino(.030, .016, np.abs(a[:, 0]) / k_) * ((a - CC) @ AX / k_ < -.012) * gradino(.075, .088, Z(a)) * gradino(.130, .145, Y(a)) * gradino(.200, .185, Y(a)), (20, 9, 3), lambda p, n: V(0, -.95, .06) + n * .16, .023 * (1.2 if LU_ else 1.), .0110, seme=8, curva=.18)
    metti(lambda a, b: gradino(-.105, -.120, Z(a)) * gradino(.105, .120, Y(a)) * gradino(.175, .160, Y(a)), (16, 7, 0), lambda p, n: V(.05, -.85, -.50) + n * .14, .021, .0100, curva=.15, seme=17)
    metti(lambda a, b: gradino(.118, .126, Y(a)) * gradino(.142, .134, Y(a)) * (np.abs(a[:, 0]) < .030 * k_) * (Z(a) < .05) * (Z(a) > -.07), (12, 5, 0), lambda p, n: V(0, -.55, -.80) + n * .28, .019, .0095, seme=20)
    metti(lambda a, b: gradino(.014, .006, np.abs(a[:, 0]) / k_) * (Y(a) > .215) * (Z(a) < .055) * (Z(a) > -.10), (14, 6, 0), lambda p, n: V(0, .10, -1.) + n * .12, .022, .0095, seme=23, curva=.05)
    if VO or LU_:
        CA, CB = CO[1], CF; asc = lambda a: np.clip((a - CA) @ unita(CB - CA) / np.linalg.norm(CB - CA), 0, 1); z1 = CO[1][2] / k_ / LZ + (.004 if LU_ else .025)
        metti(lambda a, b: gradino(z1, z1 - .02, Z(a)) * 1., (66, 32, 14), lambda p, n: unita(CF - CO[2]) * (.55 + .5 * asc(p))[:, None] + unita(CO[2] - CO[1]) * (.55 * (1 - asc(p)))[:, None] + n * .045, lambda p: (.038 + .018 * np.sin(np.pi * np.minimum(asc(p) * 1.05, 1))) * (1.15 if VO else 1.0) * (.85, .95, 1.)[ST - 1], .0150, sch=.22, curva=.10, seme=14, caos=.045, morb=.95, stacco=(.97, 1.0, 1.04), vario=.035, luce=lambda p: .90 + .10 * gradino(.05, .5, asc(p)))      # alla radice la coda ha il colore della groppa, poi schiarisce
    elif LI: metti(lambda a, b: gradino(CO[2][2], CO[3][2], a[:, 2]), (12, 6, 3), lambda p, n: unita(CF - CO[2]) + n * .12, .018, .0100, seme=14)
    else: metti(lambda a, b: gradino(CO[3][2] / k_ / LZ - .022, CO[3][2] / k_ / LZ - .035, Z(a)), (20, 9, 4), lambda p, n: unita(CF - CO[3]) + n * .20, .026, .0095, seme=14, curva=.05)
    if CRI:                                                                            # criniera pettinata: file ordinate di ciocche larghe, come petali, dal bordo del viso all'indietro; punte color fiamma
        pp, nn, ww = semina(cam, P, T, W, lambda a, b: (criniera(a)[0] > .4) * 1., 500, 31); q = h_(pp); an = np.arctan2(q[:, 0], q[:, 1] + .008); r = np.random.default_rng(9); sc = (.80, 1.)[ST - 2]; file = []
        for z0, m, L, la, ra_, di in ((-.0030, (13, 10, 0), .036, .0125, .92, -.46), (-.0120, (13, 10, 5), .048, .0135, .72, -.64), (-.0230, (12, 9, 5), .058, .0145, .50, -.82), (-.0370, (9, 7, 4), .064, .0150, .32, -.94), (-.0540, (6, 6, 3), .062, .0155, .20, -.98)):
            M_ = m[livello]
            for i in range(M_):
                a = np.pi * (i + (.5 if len(file) % 2 else .28)) / M_; j = np.argmin(np.abs(an - a) * .055 + np.abs(q[:, 2] - z0) * 1.6)
                if z0 > -.03 and np.hypot(q[j, 0] - (OA[0] + OB[0]) / 2, q[j, 1] - (OA[1] + OB[1]) / 2 - .004) < .023: continue
                e = unita(q[j] * [1, 1, 0] + V(1e-4, .008, 0)); file.append((pp[j], nn[j], ww[j], e * ra_ * (.68 + .32 * min(a / .7, 1)) + V(0, -.16 - .20 * np.sin(a) - (.55 * max(1 - a / 1.6, 0) if z0 < -.02 else 0), di), L * sc * r.uniform(.86, 1.16) * (1 + .18 * (a > 2.2)), la, r.uniform(.9, 1.12)))
        for f in [f for f in file if f[0][1] > H(0, -.030, 0)[1]] if livello == 0 else []:                                   # tra una ciocca e l'altra un filo più sottile e più chiaro: sono le righe del pelo
            g_l = unita(np.cross(f[3], f[1])) * r.choice([-1, 1]) * f[5] * .55 * k_; file.append((f[0] + g_l + f[1] * .0022 * k_, f[1], f[2], f[3] + g_l / k_ * 6, f[4] * r.uniform(.88, 1.06), .0044, r.uniform(1.12, 1.42)))
        for la in sorted({f[5] for f in file}):
            f = [x for x in file if x[5] == la]; p_1, n_1, w_1, d_1, L_1 = (np.array([x[i] for x in f]) for i in range(5)); t_1 = np.array([x[6] for x in f])[:, None]
            R.append(punte(p_1, n_1, w_1, d_1, L_1 * k_, la * k_ * gr * (1.16 if livello == 0 else 1.), lambda a, k: np.clip(np.tile(CR[k], (len(a), 1)) * t_1, 0, 1) ** 2.2, .30, .26 if livello == 0 else .16, .90, 33, .45, .09, livello == 0 and la > .006))      # da vicino ciocche piene, larghe e curve, una sopra l'altra; da lontano bastano le punte
    if LE and ST == 1: metti(lambda a, b: gradino(.013, .006, np.abs(a[:, 0]) / k_) * (h_(a)[:, 1] > .022) * (h_(a)[:, 2] < .022) + gradino(.014, .006, np.abs(a[:, 0]) / k_) * (Y(a) > .215) * (Z(a) > -.02) * (Z(a) < .09), (26, 12, 5), lambda p, n: V(0, .10, -.80) + n * .42, .021, .0082, seme=44, curva=.12, tinte=lambda p: [np.tile(np.clip(tinta(c), 0, 1), (len(p), 1)) for c in ('#3e2111', '#6b3a1a', '#a56a34')])      # la crestina del cucciolo: un giorno sarà criniera
    X = []; m = 0; l = unita(np.cross(ON, unita(OR[1] - OR[0])))      # pelo chiaro dentro l'orecchio; pennelli della lince
    def sing(o, q, n, d, L): w = np.zeros(len(SK.ossa)); w[SK.ix[o]] = 1; X.append((q, n, w, unita(d), L))
    for i in range(m): sing('orecchio_s', OR[0] + (l * (i - (m - 1) / 2) * .0075 + ON * .002 + V(0, .003, 0)) * TE * k_, ON, unita(OR[1] - OR[0]) + ON * .16 + l * (i - (m - 1) / 2) * .10, .020 + .006 * (i % 2)); 
    def getta(col, largo, sch=.3):
        if X: p, n, w, d, L = (np.array(z) for z in zip(*X)); R.append(punte(p, n, w, d, L * k_ * TE, largo * k_ * gr, lambda a, k: np.tile(col * (.8, .92, 1.05)[k], (len(a), 1)) ** 2.2, sch, .05, .85, 30, .4, .06)); X.clear()
    getta(CHIARO * .92, .0055)
    if LI:
        for i in range((4, 2, 1)[livello]): sing('punta_s', OR[1] - unita(OR[1] - OR[0]) * .006 * k_, V(0, 0, 1), unita(OR[1] - OR[0]) + V(.18 * (i - 1.5) * .5, 0, -.12 * (i % 2)), .026 * (.7, .9, 1.)[ST - 1])
        getta(SCURO, .0042, .8)
    return somma(R)
LP = .034 * GA                                                                         # quota del polso: misura la falcata
PASSO_ = .92 if VO else 1.18 if LU_ else 1.12 if LI else 1.36      # falcata e tempo insieme: la velocità resta quella
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=su(.165) * k_, coda=.8 if not GATTO else .5, orecchie=.7, passo=(.200 * k_ * GA, .52), corsa=(1.0 * k_ * (.9 + .1 * GA) * PASSO_, .40 * PASSO_), dondola=.5, schiena=1.)
def mosse(D, sk, car):
    """Canidi: la volpe si stira e invita a giocare, il lupo si siede e ulula con un orecchio piegato. Felini: seduti si lavano la zampa; per attaccare schiacciano la pancia a terra e balzano."""
    S, ar, TA, sin, cos, onda = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda; HH = car['h']; dorm = D['dorme'][2]
    def coda(P, t, a, su=0.):
        for i in range(1, 5): P.r(f'coda{i}', su * .3, a * sin(TA * t - i * .8) * (.4 + .2 * i))
    def inchino(P, x, s):
        a = ar(x, .06, .18, .62, .76); b = ar(x, .24, .30, .32, .40) + ar(x, .44, .50, .52, .60); P.t('corpo', 0, HH * (-.24 * a + .05 * b), -.10 * HH * a).r('corpo', .40 * a).r('bacino', -.18 * a); P.r('testa', -.50 * a - .16 * b, .26 * a * onda(x, 2), .20 * a * onda(x, 2)).r('mascella', .30 * a + .1 * b); P.piede('as', .50 * HH * a, .10 * HH * b * a).piede('ad', .50 * HH * a, .10 * HH * b * a).piede('ps', -.04 * HH * a).piede('pd', -.04 * HH * a); coda(P, x * 9, .45 * a + .10, 1.3 * a); P.r('orecchio', -.25 * a + .25 * b); P.occhi(.35 * ar(x, .16, .22, .30, .36) + moti.batte(s, 2.6)); m = ar(x, .80, .84, .90, .95) * onda(x, 12); P.r('corpo', 0, 0, .10 * m).r('testa', 0, .22 * m, .25 * m).r('orecchio', 0, 0, .3 * m); moti.respiro(P, x * 3)
    def seduto(P, a): P.t('corpo', 0, -.24 * HH * a, -.06 * HH * a).r('corpo', -.58 * a).r('bacino', -.26 * a); P.r('torace', .10 * a).r('testa', .50 * a); P.piede('ps', .42 * HH * a, 0).piede('pd', .42 * HH * a, 0).piede('as', .10 * HH * a).piede('ad', .10 * HH * a); P.r('coda1', .55 * a)
    def ulula(P, x, s):
        a = ar(x, .05, .18, .80, .94); u_ = ar(x, .24, .36, .62, .74); v = .03 * sin(s * 32) * u_; seduto(P, a); P.r('collo', -.25 * u_).r('testa', -1.0 * u_ + v, .12 * sin(TA * x * 2) * a * (1 - u_)).r('mascella', .40 * u_ + v); P.r('orecchio', -.75 * u_); P.occhi(1. * ar(x, .26, .36, .62, .72)); coda(P, x * 3, .20, -.2 * a); P.c('torace', 1 + .04 * u_)
    def lava(P, x, s):
        a = ar(x, .05, .18, .82, .95); u_ = ar(x, .22, .32, .66, .76); l = onda(x, 7) * u_; seduto(P, a); P.libere |= {'as'} if a > .02 else set(); P.r('braccio_s', (-.70 * u_ + .30) * a - .06 * l, 0, -.25 * u_).r('avambraccio_s', -1.15 * u_ - .12 * l).r('mano_s', .75 * u_ + (0 if u_ else 0)); P.r('collo', .18 * u_).r('testa', .30 * u_ + .16 * l, .30 * u_, .22 * u_).r('mascella', .16 * u_ + .10 * l); P.occhi(.85 * u_); P.r('orecchio', .1 * l); coda(P, x * 2, .35, .1)
    D['fermo2'] = (3.4, 0, inchino) if VO else (3.8, 0, ulula) if LU_ else (3.8, 0, lava)
    def dorme(P, x, s): dorm(P, x, s); P.t('corpo', 0, -.16 * HH, 0).r('testa', -.10); P.r('coda1', .10, -.35).r('coda2', 0, -.35).r('coda3', 0, -.30)      # acciambellati, il muso nella coda
    D['dorme'] = (4.0, 1, dorme)
    if not GATTO:                                                                      # la volpe rimbalza leggera, la coda dritta come un timone; il lupo mangia la strada: falcata lunga e bassa, testa giù e ferma
        co_ = car['corsa']
        def corre(P, x, s):
            if VO: moti.passo(P, x, .22, co_[0] * .22, HH * .46, dict(ps=0, pd=.07, **{'as': .36, 'ad': .47})); al, b, bat = .34, cos(TA * (x - .10)), .15
            else: moti.passo(P, x, .36, co_[0] * .36, HH * .28, dict(ps=0, pd=.20, **{'as': .42, 'ad': .66})); al, b, bat = .07, cos(TA * (x - .16)), .07
            v = cos(TA * (x - .82)); P.t('corpo', 0, HH * ((.06 if VO else -.06) + al * v), 0).r('corpo', bat * sin(TA * (x - .02)), 0, 0 if VO else .05 * sin(TA * x)); P.r('bacino', (-.24 if VO else -.13) * b).r('torace', (.17 if VO else .09) * b, 0 if VO else .07 * sin(TA * x)).c('corpo', 1 - .02 * b, 1 - .03 * b, 1 + (.06 if VO else .03) * b)
            P.r('testa', -bat * .8 * sin(TA * (x - .08)) + (-.06 if VO else .16), 0, 0).t('testa', 0, 0 if VO else -.10 * HH, 0).r('orecchio', -.50 + .18 * sin(TA * x + 1)).r('mascella', .14 if VO else .20)
            for i in range(1, 5): P.r(f'coda{i}', ((.42 if VO else -.10) if i == 1 else 0) + (.10 if VO else .06) * sin(TA * x - i * .9), .05 * sin(TA * x - i * .7), 0)
            P.r('cosa', .22 * sin(TA * x + 2.2)).t('cosa', 0, .06 * HH * max(0, v), 0)
        D['corre'] = (co_[1], 1, corre)
    if GATTO:                                                                          # i gatti non trottano: camminano bassi, testa ferma e spalle che salgono una alla volta; corrono a balzi lunghi, la schiena si piega ad arco e si distende
        pa, co_ = car['passo'], car['corsa']; pes = 1.25 if LE else 1.
        def cammina(P, x, s):
            moti.passo(P, x, .62, pa[0] * .62, HH * .20, dict(ps=0, pd=.5, **{'as': .24, 'ad': .74})); P.t('corpo', .035 * HH * pes * sin(TA * x + .6), HH * (-.07 + .022 * cos(2 * TA * x + .5)), 0).r('corpo', .03, .06 * sin(TA * x), .055 * pes * sin(TA * x + .6))
            P.r('bacino', 0, -.10 * sin(TA * x), .07 * sin(TA * x)).r('torace', 0, .09 * sin(TA * x + .5), -.06 * sin(TA * x + .5)).t('testa', 0, -.05 * HH - .018 * HH * cos(2 * TA * x + .5), .03 * HH * sin(2 * TA * x)).r('testa', -.03, -.10 * sin(TA * x + .3), -.05 * sin(TA * x + .6))
            for i in range(1, 5): P.r(f'coda{i}', (-.16, .05, .16, .22)[i - 1], .20 * sin(TA * x - i * .75), 0)
            P.r('cosa', .10 * sin(2 * TA * x + 1.5), 0, .22 * sin(TA * x - .4))
        def corre(P, x, s):
            moti.passo(P, x, *((.33, co_[0] * .33, HH * .24, dict(ps=0, pd=.13, **{'as': .44, 'ad': .60})) if LE else (.20, co_[0] * .20, HH * .46, dict(ps=0, pd=.02, **{'as': .42, 'ad': .46})))); b = cos(TA * (x - .06)) * (.70 if LE else 1.); v = cos(TA * (x - .80))                 # b: +1 raccolto coi posteriori a terra, -1 disteso
            P.t('corpo', 0, HH * (-.05 + .07 * v if LE else -.10 + .36 * v), 0).r('corpo', (.09 if LE else .17) * sin(TA * (x - .02)), 0, .06 * sin(TA * x) if LE else 0).r('bacino', -.36 * b + .04).r('torace', .27 * b).c('corpo', 1 - .03 * b, 1 + .02 * b, 1 - .10 * b)
            P.r('testa', (-.05 if LE else -.17) * sin(TA * (x - .02)) - .13 * b - .04 + (.10 if LE else 0)).t('testa', 0, -.06 * HH if LE else 0, 0).r('orecchio', -.60).r('mascella', .06)
            for i in range(1, 5): P.r(f'coda{i}', (-.10 + .22 * b) if i == 1 else .16 * sin(TA * x - i * .8), .06 * sin(TA * x - i * .8), 0)
            P.r('cosa', .30 * sin(TA * x + 2.2), 0, .16 * sin(TA * x + .6)).t('cosa', 0, .05 * HH * max(0, v), 0)
        D['cammina'], D['corre'] = (pa[1], 1, cammina), (co_[1], 1, corre)
    if LU_:
        for n, (d, c, f) in list(D.items()): D[n] = (d, c, (lambda f: lambda P, x, s: (f(P, x, s), P.r('punta_d', 1.25, 0, .30)))(f))
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.72, .42, 1.05), (0, .19, -.02)), ((1.35, .30, -.04), (0, .19, -.04)), ((0, .32, 1.30), (0, .20, 0)), ((-.80, .60, -1.0), (0, .18, -.04)), ((.30, .36, .62), (0, .255, .10)), ((.1, 1.3, .5), (0, .18, -.02)))]
