"""Volpe di Luce e Lupacchiotto di Cenere: due cuccioli sullo stesso scheletro, con muso, coda, orecchie, manto e carattere diversi. La specie si legge dal nome del file lanciato (volpe.py, lupacchiotto.py).
I segni accesi (fronte e fianchi della volpe, crepe di brace del lupo) sono scritti nel quadro con metallo 0,5: il gioco li legge come luce."""
from famiglio import *
import famiglio as fa
SPECIE = os.path.basename(sys.argv[0])[:-3]; VO = SPECIE == 'volpe'; ST = int(sys.argv[2]); k_ = (.62, .81, 1.)[ST - 1] * (1. if VO else 1.04); TE = (1.20, 1.08, 1.)[ST - 1]; ZA = (.84, .94, 1.)[ST - 1]
K = lambda x, y, z: V(x, y * (ZA + (1 - ZA) * min(max((y - .10) / .10, 0), 1)) if y > 0 else y, z) * k_
TC = V(0, .262, .098)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
LU = .060 if VO else .055                                                              # quanto sporge il muso
OC, RO, SG = H(.0415, .004, .0600), (.0268 if VO else .0258) * TE * k_, unita(V(.27, .05, .96)); OR = (H(.050, .044, -.006), H(.086, .134, -.010)) if VO else (H(.052, .044, -.008), H(.082, .112, -.012)); ON = unita(V(.30, -.10, .95)); PT = OR[0] * .48 + OR[1] * .52
CO = [K(0, .172, -.130), K(0, .176, -.188), K(0, .204, -.246), K(0, .262, -.282)] if VO else [K(0, .172, -.130), K(0, .170, -.176), K(0, .186, -.222), K(0, .222, -.250)]; CF = K(0, .350, -.268) if VO else K(0, .276, -.246); CR = ((.021, .037, .050, .047, .009) if VO else (.021, .032, .038, .033, .009))
G = [('corpo', None, K(0, .165, -.020)), ('bacino', 'corpo', K(0, .165, -.060)), ('torace', 'corpo', K(0, .170, .030)), ('testa', 'torace', K(0, .212, .068)), ('muso', 'testa', H(0, -.024, .060)), ('naso', 'muso', H(0, -.018, .064 + LU)), ('mascella', 'testa', H(0, -.040, .046)), ('guancia_s', 'testa', H(.054, -.030, .034)), ('orecchio_s', 'testa', OR[0]), ('punta_s', 'orecchio_s', PT), ('palpebra_s', 'testa', OC),
     ('braccio_s', 'torace', K(.042, .138, .048)), ('avambraccio_s', 'braccio_s', K(.044, .082, .032)), ('mano_s', 'avambraccio_s', K(.045, .028, .044)), ('coscia_s', 'bacino', K(.042, .142, -.082)), ('stinco_s', 'coscia_s', K(.053, .084, -.066)), ('piede_s', 'stinco_s', K(.053, .032, -.100)), ('coda1', 'bacino', CO[0]), ('coda2', 'coda1', CO[1]), ('coda3', 'coda2', CO[2]), ('coda4', 'coda3', CO[3]), ('cosa', 'testa' if VO and ST == 1 else 'torace', H(-.056, .070, .022) if VO and ST == 1 else K(0, .190, .105))]
SK = Ossa(G); MANTO, FONDO, CHIARO, SCURO, ROSA = map(tinta, ('#8a5a2a', '#61391a', '#b5a27c', '#2b1a14', '#8c5647') if VO else ('#4a4a50', '#2c2b31', '#857f79', '#18161a', '#66403a')); fa.tinta = tinta; ACCESO, ACCESO2 = map(tinta, ('#ffc24a', '#fff0b8') if VO else ('#ff5a14', '#ffc25a')); IRIDE, IRIDE2 = map(tinta, ('#c8801e', '#5c2c0a') if VO else ('#d8661a', '#4e1608'))
def volume():
    F = Forma(); t = TE; g = 1. if VO else 1.12; u = lambda o, c, r, k=.02, op=1, a=None: F.uovo(o, c, V(*r) * k_, k * k_, op, a); f = lambda o, a, b, ra, rb, k=.02, op=1, lato=None: F.fuso(o, a, b, tuple(V(*ra) * k_) if not np.isscalar(ra) else ra * k_, tuple(V(*rb) * k_) if not np.isscalar(rb) else rb * k_, k * k_, op, lato)
    u('bacino', K(0, .160, -.078), (.060 * g, .060, .070), .05); u('torace', K(0, .166, .024), (.064 * g, .070, .074), .06); u('torace', K(0, .160, .066), (.042 * g, .052, .036), .04); f('corpo', K(0, .160, -.05), K(0, .162, .01), .054 * g, .058 * g, .05)
    f('testa', K(0, .185, .046), K(0, .232, .082), .052 * g, .054 * g, .04); u('testa', H(0, .002, 0), (.082 * t, .074 * t, .076 * t), .035); u('guancia_s', H(.046, -.026, .026), ((.044 if VO else .050) * t, .036 * t, .044 * t), .03); u('testa', H(0, .034, .050), (.030 * t, .026 * t, .026 * t), .03)
    f('muso', H(0, -.024, .046), H(0, -.024, .058 + LU), (.040 * t * (1 if VO else 1.12), .031 * t), ((.0180 if VO else .0215) * t, (.0155 if VO else .0180) * t), .034); u('mascella', H(0, -.0415, .058 + LU * .38), ((.0165 if VO else .020) * t, .0095 * t, .036 * t), .014)
    u('testa', H(.0435, .005, .0670), (.0265 * t, .0265 * t, .020 * t), .012, -1); u('muso', H(0, -.0365, .054 + LU), (.030 * t, .0012 * t, .030 * t), .003, -1)                 # orbite, taglio della bocca
    a, b = OR; w = unita(b - a); l = unita(np.cross(ON, w)); f('orecchio_s', a - w * .006 * k_, PT, (.040 * t, .0165 * t), (.0265 * t, .0110 * t), .016, 1, l); f('punta_s', PT, b, (.0265 * t, .0110 * t), (.0035 * t, .0035 * t), .012, 1, l); n = unita(np.cross(w, l)); n = n * np.sign(n @ ON)                     # orecchie a vela, scavate davanti
    f('orecchio_s', a + w * .010 * k_ + n * .0150 * t * k_, PT + n * .0105 * t * k_, (.029 * t, .0135 * t), (.0185 * t, .0088 * t), .006, -1, l); f('punta_s', PT + n * .0105 * t * k_, b - w * .014 * k_ + n * .0050 * k_, (.0185 * t, .0088 * t), (.003 * t, .003 * t), .006, -1, l)
    f('braccio_s', K(.041, .142, .046), K(.044, .084, .033), .030 * g, .020 * g, .028); f('avambraccio_s', K(.044, .084, .033), K(.045, .032, .042), .0195 * g, .0150 * g, .014); u('mano_s', K(.045, .018, .050), (.0205 * g, .0175, .024), .012)
    f('coscia_s', K(.040, .146, -.080), K(.052, .088, -.066), (.030 * g, .042), .024 * g, .030); f('stinco_s', K(.052, .088, -.066), K(.053, .042, -.100), .022 * g, .0135 * g, .016); f('piede_s', K(.053, .042, -.100), K(.053, .020, -.090), .0135 * g, .0150 * g, .010); u('piede_s', K(.053, .017, -.080), (.0200 * g, .0165, .027), .012)
    for z, o, x0 in ((.068, 'mano_s', .045), (-.060, 'piede_s', .053)):
        for d in (-1.5, -.5, .5, 1.5): u(o, K(x0 + d * .0092 * g, .0125, z - .0035 * abs(d)), (.0066 * g, .0110, .0110), .003)
    q = CO + [CF]
    for i in range(4): f(f'coda{i + 1}', q[i], q[i + 1], CR[i], CR[i + 1], .040)
    return F
p_ = .0036 * k_; ASSI = (asse([(0, .125 * k_ * TE ** .5 * 1.06, p_)]), asse([(-.012, .44 * k_ * TE ** .5 * 1.02, p_)]), asse([(-.345 * k_ if VO else -.30 * k_, .27 * k_ * TE ** .5 * 1.04, p_)]))
def pesi(q, o='torace'): w = np.zeros((len(q), len(SK.ossa))); w[:, SK.ix[o]] = 1; return w
def pezzi(cam):
    R = occhi(OC, RO, SG) + palpebra(OC, RO, SG, (MANTO if VO else FONDO) * .95, 1.12); P, F = sfera(H(0, -.0165, .0605 + LU), V(.0135 if VO else .0165, .0100 if VO else .0120, .0095) * TE * k_, 10, 6); R.append((P, F, 'naso', 3, tinta('#1a0f0e')))
    if VO and ST == 1: fiore(R)
    if ST > 1 or not VO: collare(R, cam)
    return R
def fiore(R):
    """Una margherita infilata dietro l'orecchio."""
    c = H(-.058, .078, .026); n = unita(V(-.42, .42, .80)); u = unita(np.cross(V(0, 1, 0), n)); v = np.cross(n, u)
    for i in range(8): a = i * np.pi / 4; d, l = u * np.cos(a) + v * np.sin(a), -u * np.sin(a) + v * np.cos(a); g = [[c + (d * r + l * w * z + n * (.006 * np.sin(r * 90) + .002 * (i % 2) - .0016 * abs(z))) * TE * k_ for z in (-1, 0, 1)] for r, w in ((.004, .003), (.016, .0075), (.027, .0066), (.032, .0025))]; P, F = lamina(g); R.append((P, F, 'cosa', 9, tinta('#efe9dc'), False))
    P, F = sfera(c + n * .004 * k_, .0088 * TE * k_, 8, 5); R.append((P, F, 'cosa', 7, tinta('#d9971e'), False))
AX, CC = unita(V(0, .70, .72)), K(0, .198, .054)
def collare(R, cam):
    """Volpe: nastro chiaro con un piccolo sole d'oro, da grande anche due capi che volano. Lupo: corda, poi cuoio borchiato, poi la pietra di brace."""
    u = V(1, 0, 0); v = np.cross(AX, u); an = np.linspace(0, 2 * np.pi, 21)[:-1]; RR = []; lar, sp0 = (.0085 + .002 * ST, .0095) if VO else ((.0070, .0110) if ST == 1 else (.0110, .0085))
    for h, sp in ((-1, .0), (-.75, .75), (0, 1.), (.75, .75), (1, .0)):
        r = []
        for x in an: d = u * np.cos(x) + v * np.sin(x); t = np.linspace(.01, .17, 111) * k_; q = CC + AX * h * lar * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 110; r.append(q[i] + d * (sp * sp0 + .003) * k_)
        RR.append(r)
    P, F = anelli(RR, False); R.append((P, F, pesi(P, 'testa') * .5 + pesi(P) * .5, 4 if VO or ST == 1 else 8, tinta('#c9b98e' if VO else '#8a6d46' if ST == 1 else '#4a2a1a'), False)); g = np.array(RR[2]); f = g[np.argmax(g[:, 2] - g[:, 1])]; n = unita(np.cross(u, -AX)); n = n * np.sign(n[2]); s = np.arange(16) * np.pi / 8; ruota_ = lambda c, h, r: c + n * h * k_ + (np.outer(np.cos(s), u) + np.outer(np.sin(s), np.cross(n, u))) * np.reshape(r, (-1, 1)) * k_
    if VO:
        c = f + n * .011 * k_ - AX * .014 * k_; ra = np.where(np.arange(16) % 2, .0165, .0265) * (1 + .12 * (ST == 3)); P, F = anelli([[c - n * .002 * k_] * 16, ruota_(c, 0, ra * .98), ruota_(c, .0035, ra * .92), ruota_(c, .0055, np.full(16, .0118)), ruota_(c, .0040, np.full(16, .0100))], False); R.append((P, F, 'cosa', 6, tinta('#ffd060'), False)); P, F = anelli([ruota_(c, .0030, np.full(16, .0102))[::2], ruota_(c, .0080, np.full(16, .0072))[::2], [c + n * .0105 * k_] * 8], False); R.append((P, F, 'cosa', 13, ACCESO, False))
        if ST == 3:
            i = int(np.argmin(np.abs(np.arctan2(g[:, 0], -(g - CC) @ v) - 2.4))); m = max(range(20), key=lambda j: g[j][1] - .6 * abs(g[j][0] - .03)); b = g[m]; o = unita(b - CC); P, F = sfera(b + o * .003 * k_, V(.012, .010, .010) * k_, 8, 5); R.append((P, F, 'torace', 4, tinta('#b9a878'), False))
            for z0, L in ((-1, .125), (1, .100)): G_ = [[b + o * (.006 + .012 * np.sin(np.pi * t)) * k_ + V(z0 * .030 * t + .012 * z0, .010 * np.sin(4.2 * t + z0) - .020 * t, -L * t) * k_ + V(z * (.0085 + .004 * t), .0015 * z * np.sin(6 * t), 0) * k_ for z in (-1, 0, 1)] for t in np.linspace(0, 1, 6)]; P, F = lamina(G_); R.append((P, F, 'torace', 4, tinta('#c9b98e'), False))
    elif ST == 1:
        c = f + n * .004 * k_; P, F = sfera(c, V(.0135, .0120, .0110) * k_, 8, 6); R.append((P, F, 'cosa', 4, tinta('#7a5c38'), False))
        for z in (-1, 1): P, F = tubo([c, c + V(z * .012, -.014, .006) * k_, c + V(z * .016, -.032, .006) * k_], V(.0052, .0050, .0064) * k_, 5); R.append((P, F, 'cosa', 4, tinta('#8a6d46'), False))
    else:
        for i in range(0, 20, 2):
            if abs(g[i][0]) < .012 * k_ and g[i][2] > CC[2]: continue
            d = unita(g[i] - CC - AX * ((g[i] - CC) @ AX)); l = unita(np.cross(AX, d)); b = g[i]; P, F = anelli([[b + (AX * np.cos(a) + l * np.sin(a)) * .0058 * k_ for a in np.arange(5) * 2 * np.pi / 5], [b + d * .009 * k_] * 5], False); R.append((P, F, pesi(P, 'testa') * .5 + pesi(P) * .5, 6, tinta('#b9b0a0'), False))
        c = f + n * .003 * k_ - AX * .010 * k_; P, F = anelli([[c - n * .002 * k_] * 16, ruota_(c, .000, np.full(16, .0190)), ruota_(c, .005, np.full(16, .0175)), ruota_(c, .005, np.full(16, .0125)), [c + n * .002 * k_] * 16], False); R.append((P, F, 'cosa', 6, tinta('#b9b0a0'), False)); P, F = anelli([ruota_(c, .0035, np.full(16, .0122))[::2], ruota_(c, .0080, np.full(16, .0085))[::2], [c + n * .0105 * k_] * 8], False); R.append((P, F, 'cosa', 13, ACCESO, False))
        if ST == 3:                                                                    # imbraco da esploratore: una cinghia dietro le zampe e una lungo il dorso
            RR = []
            for z, sp in ((-.0125, .000), (-.0095, .0075), (.0095, .0075), (.0125, .000)):
                r = []
                for x in an: d = V(np.cos(x), np.sin(x), 0); t = np.linspace(.01, .16, 111) * k_; q = K(0, .165, -.012) + V(0, 0, z) * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 110; r.append(q[i] + d * sp * k_ + d * .002 * k_)
                RR.append(r)
            P, F = anelli(RR, False); R.append((P, F, pesi(P, 'corpo'), 8, tinta('#4a2a1a'), False)); z = np.linspace(.052, -.012, 6); w = np.linspace(.42, .10, 161) * k_; cr = []
            for a in z * k_: pp = np.stack([0 * w, w, 0 * w + a], 1); j = np.where(cam(pp) < .004 * k_)[0]; cr.append(pp[j[0]])
            G_ = [[q + V(e * .0105 * k_, (.0045 if e == 0 else .0015) * k_, 0) for e in (-1, 0, 1)] for q in cr]; P, F = lamina(G_); R.append((P, F, pesi(P, 'corpo') * .5 + pesi(P) * .5, 8, tinta('#5a3420'), False)); q = cr[-1] + V(0, .009, 0) * k_; e = np.arange(8) * np.pi / 4; P, F = anelli([[q + V(np.cos(a) * .0150, -.004, np.sin(a) * .0150) * k_ for a in e], [q + V(np.cos(a) * .0125, .002, np.sin(a) * .0125) * k_ for a in e], [q + V(0, .0035, 0) * k_] * 8], False); R.append((P, F, 'corpo', 6, tinta('#b9b0a0'), False))
def bb(w, *a): return sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',)))
def manto(p, w, n):
    """Il colore di fondo punto per punto: dove è chiaro, dove è scuro. Serve al quadro e ai ciuffi."""
    N1 = RUM.nuvole(p * 15 / k_, 3) - .5; N2 = RUM2.nuvole(p * 55 / k_, 2) - .5; q = (p / k_ - TC) / TE; x = np.abs(q[:, 0]); te, y = bb(w, 'testa', 'muso', 'naso', 'mascella', 'guancia'), p[:, 1] / (k_ * (ZA + (1 - ZA) * .3)); z = p[:, 2] / k_; col = np.tile(MANTO, (len(p), 1)); col = mescola(col, FONDO, np.clip(.10 + .75 * gradino(.30, .95, n[:, 1]) * (1 - te * .6) + 1.1 * N1, 0, .85)); col = mescola(col, CHIARO * .95, np.clip(-.05 - .5 * n[:, 1] + .7 * N1, 0, .45))
    pan = (1 - te) * np.maximum(gradino(-.35, -.75, n[:, 1] + .3 * N2), gradino(.45, .80, n[:, 2] + .4 * N2) * gradino(.02, .05, z) * gradino(.10, .13, y)) * gradino(.05, .09, y) * (1 - bb(w, 'coda1', 'coda2', 'coda3', 'coda4'))
    if VO: gu = te * gradino(.005, -.009, q[:, 1] + .012 - .22 * np.maximum(x - .035, 0) + .010 * N2) * np.maximum(gradino(.010, .018, x - .06 * np.maximum(q[:, 2] - .06, 0)), gradino(-.030, -.036, q[:, 1])) * gradino(-.030, .010, q[:, 2])
    else: gu = te * np.maximum(gradino(-.008, -.022, q[:, 1] + .010 * N2 - .10 * np.maximum(x - .04, 0)) * gradino(-.020, .015, q[:, 2]), gradino(.0125, .0075, np.hypot(x - .030, (q[:, 1] - .036) * 1.2)) * (q[:, 2] > .02))
    col = mescola(col, CHIARO * 1.05, np.clip(np.maximum(pan, gu), 0, 1) * .94)
    if not VO: col = mescola(col, SCURO * 1.3, te * gradino(.022, .008, x + .15 * N2 * .1) * gradino(.0, .02, q[:, 1]) * .55)
    sc = gradino(.085, .055, y + .022 * N2) * bb(w, 'mano', 'avambraccio', 'piede', 'stinco'); col = mescola(col, SCURO if VO else CHIARO * .72, sc * (.92 if VO else .55))
    cc = bb(w, 'coda3') * .0 + bb(w, 'coda4'); dt = (p - CO[3]) @ unita(CF - CO[3]) / np.linalg.norm(CF - CO[3]); pu = gradino(.10, .42, dt + .5 * N2) * gradino(.2, .6, cc); col = mescola(col, CHIARO * 1.08 if VO else SCURO, pu * .95)
    oc, ot = bb(w, 'orecchio', 'punta'), bb(w, 'punta'); den = gradino(.35, .75, n @ ON); col = mescola(col, ROSA if VO else ROSA * .8, oc * den * .85); fuo = oc * (1 - den); dp = np.linalg.norm((np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OR[1]) / k_, axis=1); col = mescola(col, SCURO, fuo * gradino(.066, .035, dp + .02 * N2) * .92); return col
def crepa(f, p, e=.0016):
    """Distanza vera (in metri del cucciolo grande) dalla linea dove f cambia segno: così le crepe restano sottili ovunque, senza macchie."""
    v = f(p); g = np.sqrt(sum(((f(p + np.eye(3)[i] * e * k_) - v) / e) ** 2 for i in range(3))); return np.abs(v) / np.maximum(g, 2.)
def segni(p, w, n):
    """Dove il pelo è acceso (0..1). Volpe: rombo e due virgole in fronte, da grande riccioli sui fianchi e sulle cosce. Lupo: crepe di brace, sempre di più."""
    q = (p / k_ - TC) / TE; x = np.abs(q[:, 0]); te = bb(w, 'testa')
    if VO:
        d = x / .0085 + np.abs(q[:, 1] - .046) / .0185; r = gradino(1.06, .86, d); xx, yy = x - .0205, q[:, 1] - .050; v = np.abs(np.hypot(xx + .010, yy) - .0125); r = np.maximum(r, gradino(.0026, .0012, v) * (xx > -.002) * (np.abs(yy) < .0115)); r = r * te * (q[:, 2] > .01)
        if ST > 1:
            for c, ra, o in ((K(.05, .172, -.080), .026, 'bacino'), (K(.05, .180, .020), .022, 'torace')) if ST == 3 else ((K(.05, .172, -.080), .022, 'bacino'),):
                d = (p - c) / k_; rr, a = np.hypot(d[:, 2], d[:, 1]), np.arctan2(d[:, 1], -d[:, 2]); g = (a + np.pi) / (2 * np.pi); sp = np.minimum(np.abs(rr - ra * (g * .55 + .10)), np.abs(rr - ra * (g * .55 + .65))); r = np.maximum(r, gradino(.0030, .0014, sp) * (rr < ra * 1.18) * (np.abs(n[:, 0]) > .35) * (bb(w, 'mano', 'avambraccio', 'piede', 'testa', 'braccio') < .4))
        return r
    D1, D2 = crepa(lambda q: RUM.nuvole(q * 13 / k_ + 2.7, 2) - .5, p), crepa(lambda q: RUM2.nuvole(q * 27 / k_, 2) - .5, p); so = RUM.nuvole(p * 9 / k_ + 7, 2); z = p[:, 2] / k_; dove = np.maximum(gradino(-.15, .15, n[:, 1]) * (1 - te), np.maximum(bb(w, 'coscia', 'braccio', 'torace', 'bacino', 'corpo') * gradino(-.6, -.3, n[:, 1]) * gradino(.6, .3, n[:, 2]), te * gradino(.030, .040, q[:, 1]) * .9)) * (1 - bb(w, 'mano', 'avambraccio', 'piede', 'stinco', 'coda3', 'coda4')) * gradino((.50, .40, .30)[ST - 1], (.56, .46, .36)[ST - 1], so); return np.maximum(gradino(.0036, .0014, D1 * (1 + .5 * so)), gradino(.0021, .0008, D2) * gradino(.017, .009, D1)) * np.clip(dove, 0, 1) * (1 - bb(w, 'orecchio', 'punta'))
def verso(p, n, w): te = bb(w, 'testa', 'muso', 'naso', 'mascella', 'guancia')[:, None]; co = bb(w, 'coda1', 'coda2', 'coda3', 'coda4')[:, None]; za = bb(w, 'mano', 'avambraccio', 'piede', 'stinco')[:, None]; return (V(0, -.35, -1.) * (1 - te) + (unita(p - H(0, -.01, .125)) + V(0, -.1, -.35)) * te) * (1 - co) * (1 - za) + unita(CF - CO[1]) * co + V(0, -1, -.1) * za
def colora(p, n, w, tp, ex, A, ao):
    N2 = RUM2.nuvole(p * 60 / k_, 2) - .5; q = (p / k_ - TC) / TE; x = np.abs(q[:, 0]); te = bb(w, 'testa', 'muso', 'naso', 'mascella', 'guancia'); col = manto(p, w, n); oo = (np.stack([x, q[:, 1], q[:, 2]], 1) - V(.0415, .004, .060)); ri = np.linalg.norm(oo * [1, 1.06, .8], axis=1); col = mescola(col, SCURO * .8, te * gradino(.0345, .0290, ri + .003 * (oo[:, 1] < 0) - .004 * gradino(.02, .035, x - .0415 + .3 * oo[:, 1])) * .92)              # orlo scuro degli occhi, tirato verso fuori
    bo = te * gradino(.0032, .0012, np.abs(q[:, 1] + .0365 - .16 * np.maximum(x - .010, 0) - 9. * np.maximum(x - .018, 0) ** 2)) * gradino(.052, .060, q[:, 2]) * gradino(.031, .025, x) ; col = mescola(col, SCURO * .7, bo * .85); col = mescola(col, SCURO, te * gradino(.0020, .0008, x) * gradino(.074, .084, q[:, 2]) * (q[:, 1] < -.022) * (q[:, 1] > -.037) * .7); ba = te * gradino(.0022, .001, np.min([np.hypot(x - a, q[:, 1] - b) for a, b in ((.018, -.026), (.022, -.022), (.021, -.030))], axis=0)) * (q[:, 2] > .07); col = mescola(col, SCURO, ba * .8)
    col = col * (.64 + .62 * A[:, None]) * (1 + .22 * N2[:, None]) * (.88 + .24 * RUM2.nuvole(p * 26 / k_, 2)[:, None]); ruv = .80 - .10 * A; met = 0 * ruv; quanto = np.ones(len(p)) * (1 - .45 * te) * (1 - .6 * bb(w, 'orecchio', 'punta')); dt = gradino(.045, .020, p[:, 1] / k_) * gradino(.0018, .0006, np.min([np.abs(np.abs(p[:, 0] / k_ - (.045 if 0 else np.where(p[:, 2] > -.01, .045, .053))) - a) for a in (0., .0092)], axis=0)) * (n[:, 2] > .1); col = mescola(col, SCURO * .7, dt * .7)
    se = segni(p, w, n) * (tp == 0); col = mescola(col, mescola(np.tile(ACCESO, (len(p), 1)), ACCESO2, gradino(.6, 1., se) * (.35 + .5 * A)), gradino(.15, .7, se)); met = np.where(se > .3, .5, met); quanto = quanto * (1 - .7 * se)
    k = (tp >= 3) & (tp < 13); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; met[k] = np.where(met[k] > .3, np.maximum(met[k], .85), 0); quanto[tp > 0] = 0; k = tp == 13; col[k] = mescola(np.tile(ACCESO, (k.sum(), 1)), ACCESO2, gradino(.35, .7, RUM.nuvole(p[k] * 260 / k_, 2)) * .8); met[k] = .5; ruv[k] = .2
    k = tp == 2; col[k] = ex[k][:, :3] * (.66 + .5 * A[k])[:, None]; quanto[k] = .4; k = tp == 1
    if k.any(): col[k] = colore_occhio(p[k], OC, SG, IRIDE, IRIDE2, .56); ruv[k] = .05
    return np.clip(col, 0, 1), np.clip(ruv, .05, 1), met, quanto
def rilievo(p, n, w, tp, ex): return (tp == 3) * .0005 * k_ * RUM2.nuvole(p * 420 / k_, 2) + (tp == 4) * (.0020 if VO or ST > 1 else .0035) * k_ * pelo_steso(p, np.tile(V(.5, .5, .6), (len(p), 1)), (60. if VO else 95.) / k_, .05 * k_, 7) - (tp == 0) * .0012 * k_ * (segni(p, w, n) if not VO else 0)
PELO = (560. / k_, .026 * k_, .0012 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b in ('orecchio', 'punta'): return 30 + (n @ ON > .15)
    if b in ('testa', 'muso', 'mascella', 'guancia', 'palpebra', 'naso'): return 10
    if b in ('avambraccio', 'mano') and c[1] < .080 * k_: return 20 + (c[0] > .045 * k_)
    if b in ('stinco', 'piede') and c[1] < .085 * k_: return 22 + (c[0] > .053 * k_)
    if b.startswith('coda') and c[2] < -.150 * k_: return 26
    return 0 if n[1] > -.45 else 1
TRIANGOLI = 1420; LENTI = [(H(0, .0, .06), 1.6, .15 * k_)]; SIGMA = {x: v * k_ for x, v in {'': .020, 'testa': .022, 'muso': .012, 'naso': .004, 'mascella': .006, 'orecchio': .005, 'punta': .012, 'guancia': .016, 'mano': .007, 'piede': .007, 'avambraccio': .010, 'stinco': .010, 'braccio': .016, 'coscia': .020, 'coda1': .014, 'coda2': .022, 'coda3': .024, 'coda4': .022, 'torace': .032, 'bacino': .032, 'corpo': .032}.items()}
def chiome(cam, P, T, W, livello):
    """Ciocche larghe e morbide dove il pelo si stacca dalla sagoma: guance, petto, ciuffo in fronte, collo, coda, calzoni."""
    gr = (1., 1.45, 2.2)[livello]; R = []; h = lambda a: (a / k_ - TC) / TE; co = ('coda1', 'coda2', 'coda3', 'coda4')
    def metti(dove, quanti, verso_, lungo, largo, sch=.35, curva=.10, seme=3, aff=.5, caos=.09, luce=1., morb=.75, stacco=(.80, .95, 1.12)):
        m = quanti[livello]
        if not m: return
        p, n, w = semina(cam, P, T, W, dove, quanti[0], seme); p, n, w = p[:m], n[:m], w[:m]
        if not len(p): return
        base = manto(p, w, n); r = np.random.default_rng(seme).uniform(.92, 1.08, (len(p), 1)); col = lambda a, k: np.clip(base * stacco[k] * r * luce, 0, 1) ** 2.2; R.append(punte(p, n, w, verso_(p, n), lungo(p) * k_, largo * k_ * gr, col, sch, curva, morb, seme + 1, aff, caos))
    una = lambda p: np.ones(len(p)); g = 1. if VO else 1.25
    metti(lambda a, b: gradino(.022, .008, np.linalg.norm((np.stack([h(a)[:, 0], h(a)[:, 1], h(a)[:, 2]], 1) - V(.076 if VO else .080, -.026, .006)) * [.6, 1, 1], axis=1) - .012), (24, 11, 4), lambda p, n: V(.55, -.45, -.75) + n * .06, lambda p: una(p) * .036 * TE * g, .0155, curva=.18, seme=3)
    metti(lambda a, b: gradino(.030, .012, np.abs(h(a)[:, 0])) * gradino(.050, .062, h(a)[:, 1]) * (h(a)[:, 2] > -.03), (6, 3, 2), lambda p, n: V(.10, .60, -.62) + n * .1, lambda p: una(p) * .030 * TE, .0140, seme=5, caos=.14)
    metti(lambda a, b: gradino(.034, .020, np.abs(a[:, 0]) / k_) * gradino(.060, .082, a[:, 2] / k_) * gradino(.105, .120, a[:, 1] / k_) * gradino(-.020, -.028, ((a - CC) @ AX) / k_), (18, 8, 3), lambda p, n: V(0, -.95, .10) + n * .16, lambda p: una(p) * .030 * g, .0170, seme=8, curva=.25)
    metti(lambda a, b: gradino(.0, -.03, a[:, 2] / k_ - .055) * gradino(.185, .20, a[:, 1] / k_) * gradino(-.06, -.03, a[:, 2] / k_) * (h(a)[:, 1] < .03), (18, 9, 4), lambda p, n: V(0, -.10, -1.) + n * .20, lambda p: una(p) * .032 * g, .0180, curva=.2, seme=11)
    CA, CB = CO[1], CF; asc = lambda a: np.clip((a - CA) @ unita(CB - CA) / np.linalg.norm(CB - CA), 0, 1); metti(lambda a, b: gradino(-.165, -.19, a[:, 2] / k_) * 1., (62, 30, 13), lambda p, n: unita(CF - CO[2]) * (.55 + .5 * asc(p))[:, None] + unita(CO[2] - CO[1]) * (.55 * (1 - asc(p)))[:, None] + n * .075, lambda p: (.040 + .026 * np.sin(np.pi * np.minimum(asc(p) * 1.05, 1))) * (1.16 if VO else 1.02), .0225, sch=.26, curva=.16, seme=14, caos=.045, morb=.92, stacco=(.92, .98, 1.06))
    metti(lambda a, b: gradino(-.095, -.115, a[:, 2] / k_) * gradino(.100, .115, a[:, 1] / k_) * gradino(.165, .15, a[:, 1] / k_), (12, 6, 0), lambda p, n: V(.05, -.8, -.6) + n * .14, lambda p: una(p) * .026 * g, .0155, curva=.2, seme=17)
    metti(lambda a, b: gradino(.10, .115, a[:, 1] / k_) * gradino(.125, .115, a[:, 1] / k_) * (np.abs(a[:, 0]) < .03 * k_) * gradino(.05, .03, a[:, 2] / k_) * (a[:, 2] / k_ > -.06), (8, 4, 0), lambda p, n: V(0, -.6, -.8) + n * .3, lambda p: una(p) * .024, .0130, seme=20)
    X = []; m = (4, 2, 0)[livello]; l = unita(np.cross(ON, unita(OR[1] - OR[0])))               # pelo chiaro dentro l'orecchio
    for i in range(m): w = np.zeros(len(SK.ossa)); w[SK.ix['orecchio_s']] = 1; X.append((OR[0] + (l * (i - (m - 1) / 2) * .012 + ON * .004 + V(0, .004, 0)) * TE * k_, ON, w, unita(OR[1] - OR[0]) + ON * .20 + l * (i - (m - 1) / 2) * .10, .034 + .010 * (i % 2)))
    if X: p, n, w, d, L = (np.array(z) for z in zip(*X)); R.append(punte(p, n, w, unita(d), L * k_ * TE, .0085 * k_ * gr, lambda a, k: np.tile(CHIARO * (.8, .95, 1.1)[k], (len(a), 1)) ** 2.2, .3, .05, .8, 30, .4, .06))
    return somma(R)
CAR = dict(palpebra=1.50, h=.155 * k_ * ZA, coda=1., orecchie=.8, passo=(.215 * k_, .50 if VO else .54), corsa=((1.05 if VO else .98) * k_, .40), dondola=.7, schiena=1.)
def mosse(D, sk, car):
    """Volpe: si stira e invita a giocare. Lupo: si siede e ulula, con un orecchio che resta sempre piegato."""
    S, ar, TA, sin, cos, onda = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda; HH = car['h']; dorm = D['dorme'][2]
    def coda(P, t, a, su=0.):
        for i in range(1, 5): P.r(f'coda{i}', su * .3, a * sin(TA * t - i * .8) * (.4 + .2 * i))
    def inchino(P, x, s):
        a = ar(x, .06, .18, .62, .76); b = ar(x, .24, .30, .32, .40) + ar(x, .44, .50, .52, .60); P.t('corpo', 0, HH * (-.20 * a + .05 * b), -.12 * HH * a).r('corpo', .42 * a).r('bacino', -.18 * a); P.r('testa', -.52 * a - .16 * b, .30 * a * onda(x, 2), .22 * a * onda(x, 2)).r('mascella', .34 * a + .1 * b); P.piede('as', .55 * HH * a, .10 * HH * b * a).piede('ad', .55 * HH * a, .10 * HH * b * a).piede('ps', -.04 * HH * a).piede('pd', -.04 * HH * a); coda(P, x * 9, .55 * a + .15, 1.2 * a); P.r('orecchio', -.25 * a + .25 * b); P.occhi(.35 * ar(x, .16, .22, .30, .36) + moti.batte(s, 2.6)); m = ar(x, .80, .84, .90, .95) * onda(x, 12); P.r('corpo', 0, 0, .10 * m).r('testa', 0, .22 * m, .25 * m).r('orecchio', 0, 0, .3 * m); moti.respiro(P, x * 3)
    def ulula(P, x, s):
        a = ar(x, .05, .18, .80, .94); u_ = ar(x, .24, .36, .62, .74); v = .03 * sin(s * 32) * u_; P.t('corpo', 0, -.30 * HH * a, -.10 * HH * a).r('corpo', -.62 * a).r('bacino', -.30 * a); P.r('torace', .10 * a).r('testa', .55 * a - 1.28 * u_ + v, .12 * sin(TA * x * 2) * a * (1 - u_)).r('mascella', .42 * u_ + v); P.r('orecchio', -.75 * u_); P.occhi(1.50 * ar(x, .26, .36, .62, .72)); P.piede('ps', .52 * HH * a, 0).piede('pd', .52 * HH * a, 0).piede('as', .16 * HH * a).piede('ad', .16 * HH * a); coda(P, x * 3, .22, -.8 * a); P.r('coda1', .35 * a).c('torace', 1 + .05 * u_, 1 + .05 * u_, 1 + .05 * u_)
    D['fermo2'] = (3.4, 0, inchino) if VO else (3.8, 0, ulula)
    def dorme(P, x, s): dorm(P, x, s); P.r('coda1', .25, -.35).r('coda2', 0, -.35).r('coda3', 0, -.30)      # acciambellati, il muso nella coda
    D['dorme'] = (4.0, 1, dorme)
    if not VO:
        for n, (d, c, f) in list(D.items()): D[n] = (d, c, (lambda f: lambda P, x, s: (f(P, x, s), P.r('punta_d', 1.35, 0, .35)))(f))
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.72, .42, 1.10), (0, .20, -.01)), ((1.35, .35, -.02), (0, .20, -.02)), ((0, .30, 1.32), (0, .21, 0)), ((-.80, .60, -1.0), (0, .19, -.04)), ((.34, .36, .72), (0, .245, .07)), ((.1, 1.3, .5), (0, .18, 0)))]
