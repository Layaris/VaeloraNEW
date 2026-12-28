"""Gufetto delle Nebbie: un piccolo gufo vero, grigio azzurro, il disco chiaro del muso con occhi scuri d'ambra della misura giusta, ciuffi che si alzano quando ascolta. Cresce: appena nato, con mezzo guscio in testa; giovane con la sciarpa color notte; adulto con la lanternina che si accende nella nebbia."""
from famiglio import *
import famiglio as fa
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.66, .84, 1.)[ST - 1]; TE = (1.06, .97, .90)[ST - 1]
K = lambda x, y, z: V(x, y, z) * k_
TC = V(0, .274, .020)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
RO, SG = (.0238, .0232, .0226)[ST - 1] * k_, unita(V(.30, .02, .95)); OC = H(.0420, .004, .0700); SP, GO, PO = K(.098, .196, -.004), K(.120, .134, -.030), K(.108, .082, -.074)      # spalla, gomito, polso dell'ala
G = [('corpo', None, K(0, .130, -.005)), ('bacino', 'corpo', K(0, .110, -.020)), ('torace', 'corpo', K(0, .165, .000)), ('testa', 'torace', K(0, .232, .008)), ('mascella', 'testa', H(0, -.030, .085)), ('orecchio_s', 'testa', H(.064, .066, .000)), ('palpebra_s', 'testa', OC), ('ala1_s', 'torace', SP), ('ala2_s', 'ala1_s', GO), ('ala3_s', 'ala2_s', PO),
     *[(f'pen{i}_s', ('ala1_s', 'ala2_s', 'ala3_s')[0 if s_ < .39 else 1 if s_ < .73 else 2], K(.1, .1, 0)) for i, s_ in enumerate(.24 + .74 * np.arange(9) / 8)],      # ogni remigante ha il suo osso: con l'ala aperta si gira di traverso, a ventaglio; prima restava lungo il braccio e l'ala sembrava una tavoletta
     ('coscia_s', 'bacino', K(.050, .088, .000)), ('stinco_s', 'coscia_s', K(.053, .054, .012)), ('piede_s', 'stinco_s', K(.053, .022, -.004)), ('coda1', 'bacino', K(0, .078, -.088)), ('cosa', 'testa', H(0, .060, -.004))] + ([('lume', 'torace', K(0, .204, .116))] if ST == 3 else [])
GRIGIO, CHIARO, PANNA, NOTTE, CORNO, AMBRA = map(tinta, ('#495a70', '#7f8b99', '#aba08a', '#202a3b', '#96631f', '#c9811a')); fa.tinta = tinta
def volume():
    F = Forma(); u = lambda o, c, r, k=.02, op=1, a=None: F.uovo(o, c, V(*r) * k_, k * k_, op, a); t = TE
    u('bacino', K(0, .112, -.012), (.096, .084, .092), .05); u('torace', K(0, .165, .000), (.103, .090, .094), .06); u('torace', K(0, .135, .040), (.076, .078, .062), .05)       # corpo a uovo, petto gonfio
    u('testa', H(0, 0, 0), (.108 * t, .088 * t, .090 * t), .035); u('testa', H(.050, .002, .040), (.056 * t, .058 * t, .046 * t), .03); u('testa', H(0, -.040, .035), (.070 * t, .040 * t, .050 * t), .03)
    u('testa', H(.049, .004, .104), (.049 * t, .051 * t, .024 * t), .010, -1)                              # i due piatti del muso e le orbite
    F.fuso('testa', H(0, .010, .078), H(.050, .062, .060), .012 * t * k_, .012 * t * k_, .018 * k_)                                                                                 # sopracciglia a V
    F.fuso('orecchio_s', H(.060, .064, .010), H(.076, .086, .000), (.022 * t * k_, .013 * t * k_), (.012 * t * k_, .007 * t * k_), .024 * k_)                                        # ciuffi
    F.fuso('coscia_s', K(.050, .092, .000), K(.053, .058, .010), .037 * k_, .027 * k_, .03 * k_); F.fuso('stinco_s', K(.053, .058, .010), K(.053, .026, -.002), .025 * k_, .0165 * k_, .016 * k_)       # calzoni di piume
    for d in (-1, 0, 1): F.fuso('piede_s', K(.053, .015, .000), K(.053 + d * .021, .0100, .038 - .006 * abs(d)), .0105 * k_, .0082 * k_, .006 * k_)
    F.fuso('piede_s', K(.053, .015, .000), K(.053, .0095, -.026), .0100 * k_, .0075 * k_, .006 * k_); F.fuso('coda1', K(0, .088, -.075), K(0, .052, -.150), (.040 * k_, .022 * k_), (.034 * k_, .008 * k_), .03 * k_); return F
TG = dict(su=(.84, .78, .72)[ST - 1], giu=(.80, .76, .72)[ST - 1], incl=.02, largo=1.16); FORMA = volume(); OC = posa_occhio(FORMA, H(.0420, .004, .0700), SG, RO, k_, .66); p_ = .0033 * k_; ASSI = (asse([(0, .15 * k_ * 1.08, p_)]), asse([(-.008, .42 * k_ * 1.06, p_)]), asse([(-.19 * k_, .16 * k_ * 1.08, p_)]))
PEN = [.24 + .74 * i / 8 for i in range(9)]; VPEN = [V(-.40 - .10 * s, -.62 - .30 * s, -1. + .30 * s) for s in PEN]
def sull_ala(s, w):
    """Punto dell'ala chiusa: s da spalla (0) a punta (1), w da davanti (-1) a dietro (1)."""
    q = [np.interp(s, (0, .42, .78, 1), [a[i] for a in (SP, GO, PO, K(.080, .050, -.108))]) for i in range(3)]; la = np.interp(s, (0, .15, .42, .75, 1), (.042, .056, .060, .046, .016)) * k_; return V(*q) + V(-.10, -.42 * s, -1.) * w * la
def addosso(p, cam, alto=.006):
    """L'ala chiusa abbraccia il fianco: ogni punto va alla stessa distanza dal corpo, così da dietro non sembra un braccio staccato."""
    p = np.atleast_2d(p); n = unita(cam.normale(p, .02) * [1, .3, .8]); return p + n * np.clip(alto * k_ - cam(p), -.030 * k_, .05 * k_)[:, None]
CAM0 = campo(FORMA, ASSI) if 'ASSI' in globals() else None
def base_penna(i, cam): s = PEN[i]; return addosso(sull_ala(s, .15), cam, .0205 - .0060 * s - .0006 * i)[0]
SK = Ossa([(a, b, OC if a == 'palpebra_s' else base_penna(int(a[3]), CAM0) if a[:3] == 'pen' else c) for a, b, c in G])
def volume(): return FORMA
def _giro_penna(i):
    """Asse e angolo che portano la remigante dalla posa chiusa (lungo il braccio) a quella aperta: le interne dritte all'indietro, le ultime quasi in linea con la punta."""
    s = PEN[i]; br = unita(sull_ala(min(s + .10, 1), 0) - sull_ala(s - .10, 0)); co = V(-.10, -.42 * s, -1.); co = unita(co - br * (co @ br)); f = np.radians(np.interp(i, (0, 4, 6, 8), (4, 16, 34, 62))); d = co * np.cos(f) + br * np.sin(f); n = unita(np.cross(br, co)); A = lambda v: np.stack([v, unita(np.cross(n, v)), n], 1)
    v = unita(VPEN[i] - n * (VPEN[i] @ n)); R = A(d) @ A(v).T; a = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1)); return unita(V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]) + 1e-12), a
GIRI = [_giro_penna(i) for i in range(9)]
def ventaglio(P, a):
    a = float(np.clip(a, 0, 1))
    if a < .02: return
    for i, (x, g) in enumerate(GIRI):
        c, s = np.cos(g * a), np.sin(g * a); X = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); R = np.eye(3) + s * X + (1 - c) * X @ X; P.r(f'pen{i}', np.arcsin(np.clip(-R[1, 2], -1, 1)), np.arctan2(R[0, 2], R[2, 2]), np.arctan2(R[1, 0], R[1, 1])).c(f'pen{i}', 1 + .12 * a)
def ala(cam):
    """Foglia spessa appoggiata al fianco: fuori bombata, dentro cava."""
    n, m = 8, 5; S_, W_ = np.linspace(0, 1, n), np.linspace(-1, 1, m); E = np.array([[sull_ala(s, w) for w in W_] for s in S_]).reshape(-1, 3); E = addosso(E, cam); nn = cam.normale(E, .02); nn = unita(nn * [1, .3, .8]); g = np.array([[(.017 * (1 - w * w) + .003) * (1 - .55 * s) for w in W_] for s in S_]).reshape(-1, 1) * k_; d = np.maximum(0, .006 * k_ - cam(E))[:, None]
    A = E + nn * (d + g); B = E + nn * (d - .002 * k_); P = np.vstack([A, B]); k = n * m; F = []
    for i in range(n - 1):
        for j in range(m - 1): a = i * m + j; F += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m), (k + a, k + a + m + 1, k + a + 1), (k + a, k + a + m, k + a + m + 1)]
    giro = [j for j in range(m)] + [i * m + m - 1 for i in range(1, n)] + [(n - 1) * m + j for j in range(m - 2, -1, -1)] + [i * m for i in range(n - 2, 0, -1)]
    for a, b in zip(giro, giro[1:] + giro[:1]): F += [(a, k + a, k + b), (a, k + b, b)]
    F = np.array(F); f = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]); F = F if f[0] > 0 else F[:, ::-1]; w = np.zeros((len(P), len(SK.ossa))); s = np.tile(np.repeat(S_, m), 2); a, b = gradino(.28, .50, s), gradino(.62, .84, s); w[:, SK.ix['ala1_s']] = 1 - a; w[:, SK.ix['ala2_s']] = a * (1 - b); w[:, SK.ix['ala3_s']] = a * b; return P, F, w
def pezzi(cam):
    P, F, w = ala(cam); R = occhi(OC, RO, SG) + palpebre(OC, RO, SG, TG, PANNA) + [(P, F, w, 11, GRIGIO)]
    a = np.arange(8) * np.pi / 4; B = [H(0, .000, .078), H(0, -.008, .094), H(0, -.020, .102), H(0, -.034, .099), H(0, -.043, .092)]; r = [(.0130, .010), (.0125, .012), (.0098, .0105), (.0056, .006), (.0008, .001)]      # becco a uncino
    P, F = anelli([b + (np.outer(np.cos(a), V(1, 0, 0)) * x + np.outer(np.sin(a), unita(V(0, .75, .55))) * y) * TE * k_ for b, (x, y) in zip(B, r)]); R.append((P, F, 'testa', 3, CORNO, False)); P, F = sfera(H(0, -.033, .085), V(.0075, .0055, .0100) * TE * k_, 8, 5); R.append((P, F, 'mascella', 3, CORNO * .75, False))
    for x, z, l in ((.032, .034, .0), (.053, .040, .0), (.074, .034, .0), (.053, -.028, -1.)):                                                                                        # artigli
        d = V((x - .053) * .5, -.003, .013 if l == 0 else -.011); P, F = tubo([K(x, .0125, z), K(x, .0125, z) + d * k_ * .6, K(x, .0025, z) + d * k_ * 1.15], V(.0062, .0046, .0010) * k_, 4); R.append((P, F, 'piede_s', 3, NOTTE * .7))
    pw = lambda **o: np.array([o.get(x[0] if isinstance(x, (tuple, list)) else x, 0.) for x in SK.ossa]); L_ = []
    for i in range(9):                                                                 # remiganti: dalle corte vicino al corpo alle lunghe della punta, ognuna sopra la vicina
        s = PEN[i]; L_.append((base_penna(i, cam) / k_, VPEN[i], V(-.35, .5, -1.), .064 + .024 * np.sin(np.pi * (s - .15) / .95), .0175, pw(**{f'pen{i}_s': 1.})))
    penne_vere(R, L_, k_); L_ = []
    for i, (dx, dy, dz, l_, z) in enumerate(((.30, .95, -.10, .046, .004), (.62, .80, -.16, .041, .000), (.02, 1., -.18, .037, -.002), (.92, .55, -.22, .031, -.004), (.42, .85, -.42, .040, -.010))):      # ciuffi: cinque piume morbide che si aprono, curve all'indietro
        L_.append((H(.064 + .012 * dx, .070 + .004 * dy, .004 + z) / k_, V(dx, dy, dz), V(1, -.4, 0), l_ * TE * (.86, .95, 1.)[ST - 1], .0088 * TE, pw(orecchio_s=1.)))
    penne_vere(R, L_, k_, (0, 1, 0), ((0, .60), (.45, 1.), (.85, .62), (1., .16)), -.16)
    if ST == 1: guscio(R)
    if ST > 1: sciarpa(R, cam)
    if ST == 3: lanterna(R)
    return R
def guscio(R):
    """Mezzo guscio d'uovo rimasto in testa, orlo rotto a denti, un poco storto."""
    n = 12; a = np.arange(n) * 2 * np.pi / n; c = H(.006, .064, -.012); ax = unita(V(.16, 1, -.20)); u = unita(np.cross(ax, V(0, 0, 1))); v = np.cross(ax, u); q = lambda h, r: c + (ax * np.reshape(h, (-1, 1)) * np.ones((n, 1)) + (np.outer(np.cos(a), u) + np.outer(np.sin(a), v)) * r) * TE * k_; de = np.array([0, .016, .003, .020, -.003, .013, .004, .019, 0, .015, -.002, .012])
    es = [q(de, .0690), q(np.full(n, .036), .0620), q(np.full(n, .055), .0410), q(np.full(n, .064), .0160)]; P, F = anelli(es); R.append((P, F, 'cosa', 12, tinta('#b8ab8e'), False)); P, F = anelli([q(de, .0680), q(np.full(n, .034), .0575), q(np.full(n, .052), .0390)]); R.append((P, F[:, ::-1], 'cosa', 12, tinta('#8d7f68'), False))
def pesi(q, o='torace'): w = np.zeros((len(q), len(SK.ossa))); w[:, SK.ix[o]] = 1; return w
def sciarpa(R, cam):
    """Sciarpa color notte: un giro morbido, il nodo di lato e due capi che pendono."""
    ax = unita(V(0, 1., .12)); c = K(0, .222, .012); u = V(1, 0, 0); v = np.cross(ax, u); an = np.linspace(0, 2 * np.pi, 21)[:-1]; RR = []
    for h, sp in ((-.020, .002), (-.012, .015), (.002, .019), (.013, .014), (.018, .002)):
        r = []
        for x in an: d = u * np.cos(x) + v * np.sin(x); t = np.linspace(.02, .22, 101) * k_; q = c + ax * (h - .010 * np.sin(x)) * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 100; r.append(q[i] + d * (sp + .0025 * np.sin(x * 5 + h * 200)) * k_)
        RR.append(r)
    P, F = anelli(RR, False); R.append((P, F, pesi(P), 4, tinta('#1c2b52'), False)); g = np.array(RR[2]); i = int(np.argmin(np.abs(np.arctan2(g[:, 0], g[:, 2]) - .72))); n0 = g[i] + unita(g[i] * [1, 0, 1]) * .004 * k_; P, F = sfera(n0, V(.0165, .0150, .0125) * k_, 9, 6); R.append((P, F, 'torace', 4, tinta('#1b2849'), False)); f = unita(n0 * [1, 0, 1]); l = np.cross(V(0, 1, 0), f)
    for s, L in ((-1, .070), (1, .054)):
        G_ = [[n0 + (V(0, -1, 0) * L * t + l * s * .020 * t + f * (.010 + .022 * np.sin(np.pi * t * .6)) + l * z * (.010 + .007 * t)) * k_ + f * .003 * np.sin(5 * t + 2 * z) * k_ for z in (-1, 0, 1)] for t in np.linspace(0, 1, 5)]; P, F = lamina(G_); R.append((P, F, 'torace', 4, tinta('#2b4078'), False))
        for z in (-1, -.5, 0, .5, 1): i_ = int(z + 1.); q = np.array(G_[-1][min(i_, 1)]) * (1 - (z + 1 - min(i_, 1))) + np.array(G_[-1][min(i_, 1) + 1]) * (z + 1 - min(i_, 1)); P, F = tubo([q + V(0, .003, 0) * k_, q - V(0, .007, 0) * k_ + l * z * .001 * k_, q - V(0, .017 - .002 * abs(z), 0) * k_ + l * z * .003 * k_], V(.0022, .0030, .0010) * k_, 3); R.append((P, F, 'torace', 4, tinta('#3d5790'), False))
LU = V(0, .159, .124)
def lanterna(R):
    """Lanternina d'ottone appesa alla sciarpa: cappello a tegola, vetro acceso, quattro montanti."""
    n = 8; a = np.arange(n) * 2 * np.pi / n; q = lambda h, r: K(*LU) + (V(0, h, 0) + np.outer(np.cos(a), V(1, 0, 0)) * r + np.outer(np.sin(a), V(0, 0, 1)) * r) * k_
    P, F = anelli([q(-.021, .0165), q(-.010, .0205), q(.008, .0205), q(.018, .0160)]); R.append((P, F, 'lume', 13, tinta('#ffb84a'), False)); P, F = anelli([q(-.018, .0190), q(-.021, .0235), q(-.027, .0215), q(-.031, .0120)]); R.append((P, F, 'lume', 6, tinta('#e8b23a'), False)); P, F = anelli([q(.014, .0190), q(.017, .0275), q(.022, .0225), q(.032, .0110), q(.037, .0060), q(.041, .0066)]); R.append((P, F, 'lume', 6, tinta('#e8b23a'), False))
    for i in range(0, n, 2): P, F = tubo([q(-.020, .0205)[i], q(.018, .0205)[i]], .0024 * k_, 4); R.append((P, F, 'lume', 6, tinta('#e8b23a'), False))
    b = np.linspace(0, 2 * np.pi, 9); P, F = tubo([K(*LU) + V(np.cos(x) * .010, .050 + np.sin(x) * .011, 0) * k_ for x in b], .0024 * k_, 4); R.append((P, F, 'lume', 6, tinta('#e8b23a'), False))
def penne(u, v, lu, lv, orlo=.16):
    """Piume dipinte in file sfalsate, ognuna copre l'attacco di quella sotto. u di lato, v in alto, lu e lv larghezza e passo. Ritorna (distanza dall'orlo 0..1, lungo la piuma 0 in punta, di lato -1..1, numero a caso)."""
    r = []
    for j in (1, 0):                                                                   # prima quella che scende da sopra
        fi = np.floor(v / lv) + j; c = u / lu + .5 * (fi % 2); x = (c - np.floor(c)) * 2 - 1; al = (v / lv - fi) + .75; t = al - .62 * np.abs(x) ** 2.2; r.append((t, al, x, np.modf(np.abs(np.sin(fi * 12.9898 + np.floor(c) * 78.233)) * 43758.5)[0]))
    s = r[0][0] > 0; t, al, x, z = (np.where(s, a, b) for a, b in zip(*r)); return np.clip(t / orlo, 0, 1), np.clip(al, 0, 1.75), x, z
def disco(p):
    """1 dentro i due piatti chiari del muso."""
    q = (p / k_ - TC) / TE; x = np.abs(q[:, 0]); d = np.linalg.norm((np.stack([x, q[:, 1]], 1) - V(.047, .003)) / [.052, .055], axis=1); return gradino(1.06, .96, d) * gradino(.030, .046, q[:, 2]), d
def verso(p, n, w): te = w[:, SK.ix['testa']][:, None]; q = (p / k_ - TC) / TE; e = np.stack([np.sign(q[:, 0] + 1e-9) * .047, 0 * q[:, 0] + .004, q[:, 2]], 1); di = disco(p)[0][:, None]; return V(0, -1., -.15) * (1 - di) + unita(q - e + 1e-6) * di
def colora(p, n, w, tp, ex, A, ao):
    N1, N2 = RUM.nuvole(p * 16 / k_, 3) - .5, RUM2.nuvole(p * 60 / k_, 2) - .5; q = (p / k_ - TC) / TE; b = lambda *a: sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',))); te = b('testa', 'orecchio', 'mascella', 'palpebra'); y = p[:, 1] / k_; an = np.arctan2(p[:, 0], p[:, 2]); pe = (1 - te) * gradino(1.35, .95, np.abs(an) + .9 * np.maximum(y - .19, 0) * 5) * gradino(.05, .075, y)
    ra = np.where(te > .5, .085, .10); o, al, x, z = penne(an * ra, y - .10 * np.abs(p[:, 0]) / k_, np.where(te > .5, .021, .027), np.where(te > .5, .017, .023)); scuro = mescola(np.tile(GRIGIO, (len(p), 1)), NOTTE, np.clip(.22 + .9 * N1 + .35 * (z - .5), 0, .7)); col = mescola(scuro, CHIARO, np.clip(.10 + .55 * gradino(.9, .2, al) * z, 0, .6)); col = mescola(col, NOTTE * .8, (1 - o) * .75); col = mescola(col, CHIARO * 1.12, gradino(.13, .05, np.abs(x)) * .35 * o)
    pan = mescola(np.tile(PANNA, (len(p), 1)), CHIARO, np.clip(.30 + 1.1 * N1, 0, .8)); go = gradino(.55, .25, np.abs(x)) * gradino(.15, .35, al) * gradino(.85, .6, al); pan = mescola(pan, NOTTE * 1.35, go * (.35 + .5 * z)); pan = mescola(pan, GRIGIO, (1 - o) * .55); col = mescola(col, pan, pe * .95)                 # petto chiaro con una goccia scura per piuma
    di, d = disco(p); ag = np.arctan2(q[:, 1] - .003, np.abs(q[:, 0]) - .047); raggi = .5 + .5 * np.sin(ag * 34 + 5 * N2); dc = mescola(np.tile(PANNA * 1.06, (len(p), 1)), CHIARO * .9, np.clip(.75 * raggi * gradino(.55, .95, d) + .6 * N1, 0, .85)); dc = mescola(dc, tinta('#8a6a48'), gradino(.80, .48, d) * .70); dc = mescola(dc, NOTTE * .9, gradino(.62, .40, np.linalg.norm((np.stack([np.abs(q[:, 0]), q[:, 1]], 1) - V(.0425, .004)) / [.052, .055], axis=1)) * .34); col = mescola(col, dc, di); col = mescola(col, NOTTE * .75, te * gradino(.10, .03, np.abs(d - 1.03)) * gradino(.025, .040, q[:, 2]) * .60); vo_ = np.linalg.norm(np.stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]], 1) - OC, axis=1) / RO; dr = vicino_rima(p, OC, RO, SG, TG); col = mescola(col, NOTTE * .6, te * (tp == 2) * gradino(.15, .05, dr) * .85)
    so = te * gradino(.013, .006, np.abs((q[:, 1] - .012) - 1.02 * np.abs(q[:, 0]))) * gradino(.040, .055, q[:, 2]) * gradino(-.004, .004, q[:, 1]); col = mescola(col, PANNA * 1.12, so * .95); oc = b('orecchio') * gradino(.080, .115, q[:, 1]); col = mescola(col, NOTTE * .8, oc * .9)                    # sopracciglia chiare, punte dei ciuffi scure
    za = gradino(.030, .020, y + .008 * N2) * b('piede', 'stinco'); col = mescola(col, tinta('#a8814a') * (.7 + .5 * np.sin(p[:, 2] / k_ * 900)[:, None] * .3 + .3 * z[:, None]), za * .92); col = mescola(col, PANNA * .9, gradino(.085, .06, y) * (1 - za) * b('coscia', 'stinco') * .6)
    k = tp == 11
    if k.any():                                                                        # ala: tre ordini di piume, le remiganti scure a fasce chiare
        d_ = p[k] - SP; s = -(d_ @ unita(PO - SP)) * -1 / np.linalg.norm(PO - SP) * .78; c = d_ @ unita(np.cross(unita(PO - SP), V(1, 0, 0))) / k_; l = s * .19; oo, a2, xx, zz = penne(c + .5, .5 - l, np.where(l > .095, .0145, .020), np.where(l > .095, .046, .022), .10); cc = mescola(np.tile(GRIGIO * 1.12, (k.sum(), 1)), NOTTE, np.clip(.10 + .5 * (zz - .5) + .8 * N1[k] + .25 * gradino(.08, .14, l), 0, .55)); cc = mescola(cc, CHIARO, np.where(l > .095, gradino(.35, .6, np.sin(a2 * 13)) * .55, gradino(.35, .12, np.hypot(xx, (a2 - .30) * 2)) * .85)); cc = mescola(cc, NOTTE * .7, (1 - oo) * .8); cc = mescola(cc, CHIARO * 1.1, gradino(.12, .04, np.abs(xx)) * .3); col[k] = cc
    k = tp == 18
    if k.any():                                                                        # remiganti a fasce chiare e scure; i ciuffi scuri con l'orlo chiaro
        s, xx, i = nella_penna(p[k], ex[k]); ci = ex[k][:, 1] > .5; ba = .5 + .5 * np.sin(s * 24 - 5 * np.abs(xx) + 9 * i); cc = mescola(np.tile(GRIGIO * 1.10, (k.sum(), 1)), NOTTE * 1.1, .12 + .42 * gradino(.35, .65, ba)); cc = mescola(cc, CHIARO, gradino(.42, .12, ba) * gradino(.98, .80, s) * .75); cc = mescola(cc, NOTTE * 1.2, gradino(.86, .98, s) * .5); cu = mescola(np.tile(GRIGIO * 1.35, (k.sum(), 1)), NOTTE * 1.5, gradino(.45, .10, np.abs(xx)) * .75 + .20 * gradino(.6, 1., s)); cu = mescola(cu, CHIARO * 1.1, gradino(.70, 1., np.abs(xx)) * gradino(1., .3, s) * .7); cu = cu * (1.02 + .7 * gradino(.1, -.5, n[k][:, 2]))[:, None]; cc = np.where(ci[:, None], cu, cc)      # da dietro prendono solo la luce del cielo: più chiari, altrimenti sembrano neri
        cc = cc * (.88 + .20 * (.5 + .5 * np.sin(s * 150 + 16 * np.abs(xx))))[:, None]; cc = mescola(cc, CHIARO * .9, gradino(.13, .05, np.abs(xx)) * .45); cc = mescola(cc, NOTTE * .6, gradino(.90, 1., np.abs(xx)) * ~ci * .6); col[k] = cc
    col = col * (.72 + .50 * A[:, None]) * (1 + .18 * N2[:, None]) * (.90 + .20 * RUM2.nuvole(p * 26 / k_, 2)[:, None]); ruv = .82 - .08 * A; ruv = np.where(za > .5, .55, ruv); met = 0 * ruv; quanto = np.where(tp == 11, .6, 1.) * (1 - .3 * te) * (1 - .8 * za); k = (tp >= 3) & (tp != 11) & (tp < 12); m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; quanto[(tp > 0) & (tp != 11) & (tp != 2)] = 0
    k = tp == 4; col[k] *= (1 + .45 * gradino(.1, -.5, n[k][:, 2]))[:, None]; k = tp == 12; col[k] = ex[k][:, :3] * (.86 + .22 * N1[k] + .1)[:, None]; col[k] = mescola(col[k], tinta('#5a6a7e'), gradino(.60, .70, RUM2.nuvole(p[k] * 95 / k_, 2)) * .75); ruv[k] = .62; k = tp == 13; ce = np.linalg.norm((p[k] / k_ - LU) * [1, .8, 1], axis=1); fi = gradino(.016, -.006, np.abs(p[k][:, 1] / k_ - LU[1])); col[k] = mescola(np.tile(tinta('#f39a2a'), (k.sum(), 1)), tinta('#fff3c8'), fi * .85); ruv[k] = .18; met[k] = .5; k = tp == 1
    if k.any(): col[k] = occhio_vero(p[k], OC, SG, tinta('#b87412'), tinta('#5a2c08'), .47, .12); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .05, 1), met, quanto
def rilievo(p, n, w, tp, ex):
    """Piume che si coprono una con l'altra, scaglie sulle dita, pieghe della sciarpa."""
    te = w[:, SK.ix['testa']] > .5; o, al, x, z = penne(np.arctan2(p[:, 0], p[:, 2]) * np.where(te, .085, .10), p[:, 1] / k_ - .10 * np.abs(p[:, 0]) / k_, np.where(te, .021, .027), np.where(te, .017, .023)); r = (tp == 0) * (o * .0011 + .0005 * gradino(.12, .0, np.abs(x))) * k_ * (1 - disco(p)[0]) + (tp == 4) * .0022 * k_ * pelo_steso(p, np.tile(V(.7, .3, .6), (len(p), 1)), 60. / k_, .05 * k_, 7) + (tp == 3) * .0004 * k_ * RUM2.nuvole(p * 300 / k_, 2); k = tp == 11
    if k.any(): d_ = p[k] - SP; l = (d_ @ unita(PO - SP)) / np.linalg.norm(PO - SP) * .78 * .19; c = d_ @ unita(np.cross(unita(PO - SP), V(1, 0, 0))) / k_; oo, a2, xx, zz = penne(c + .5, .5 - l, np.where(l > .095, .0145, .020), np.where(l > .095, .046, .022), .10); r[k] = (oo * .0012 + .0006 * gradino(.12, 0, np.abs(xx))) * k_
    return r
PELO = (520. / k_, .020 * k_, .0008 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b == 'orecchio': return 30 + (n[2] > .1)
    if b in ('testa', 'mascella'): return 10 + (n[2] < -.25)
    if b in ('piede', 'stinco') and c[1] < .045 * k_: return 20 + (n[1] < -.2)
    if b == 'coda1' and c[2] < -.10 * k_: return 24 + (n[1] < 0)
    return 0 if n[2] > 0 else 1
TRIANGOLI = 1050; LENTI = [(H(0, .0, .05), 1.6, .15 * k_)]; SIGMA = {x: v * k_ for x, v in {'': .020, 'testa': .016, 'mascella': .004, 'orecchio': .008, 'piede': .007, 'stinco': .010, 'coscia': .016, 'coda1': .018, 'torace': .030, 'bacino': .030, 'corpo': .03}.items()}
def chiome(cam, P, T, W, livello):
    """Piume vere: orlo dei piatti, ciuffi, bavaglio e calzoni, più le remiganti e la coda che escono a ventaglio."""
    gr = (1., 1.45, 2.2)[livello]; h = lambda a: (a / k_ - TC) / TE; R = []; C = lambda base, mez, pun: (lambda a, k: np.tile(np.asarray((base, mez, pun)[k]), (len(a), 1)) ** 2.2 * (.85 + .5 * RUM.nuvole(a * 60 / k_, 2))[:, None])
    def metti(dove, quanti, verso_, lungo, largo, col, sch=.28, curva=.05, morb=.7, seme=3, aff=.45, caos=.12):
        m = quanti[livello]; 
        if not m: return
        p, n, w = semina(cam, P, T, W, dove, quanti[0], seme); p, n, w = p[:m], n[:m], w[:m]; R.append(punte(p, n, w, verso_(p, n), lungo(p) * k_, largo * k_ * gr, col, sch, curva, morb, seme + 1, aff, caos))
    def orlo(a, b): return (np.abs(disco(a)[1] - 1.06) < .07) * (h(a)[:, 2] > .012) * (h(a)[:, 1] < .050) * 1.
    metti(orlo, (0, 0, 0), lambda p, n: unita(np.stack([h(p)[:, 0] - .040, h(p)[:, 1] - .004, 0 * p[:, 0]], 1)) * .75 + n * .15 + V(0, -.10, -.45), lambda p: .015 * TE, .0080, C(PANNA * .85, CHIARO * .8, GRIGIO * .8), .28, .10, .85, 3, .5, .08)
    metti(lambda a, b: (gradino(.105, .125, a[:, 1] / k_) * gradino(.225, .200, a[:, 1] / k_) * gradino(.02, .05, a[:, 2] / k_) * (W[:, 0].mean() * 0 + 1)), (34, 16, 0), lambda p, n: V(0, -1., .02) + n * .30, lambda p: .020 + .007 * (ST == 1), .0110, C(CHIARO * .84, CHIARO * .9, PANNA * .84), .22, .30, .92, 12, .5, .08)
    metti(lambda a, b: gradino(.105, .09, a[:, 1] / k_) * gradino(.045, .06, a[:, 1] / k_) * (a[:, 0] > .02), (22, 10, 0), lambda p, n: V(0, -1., 0) + n * .25, lambda p: 0 * p[:, 0] + .021, .0130, C(CHIARO * .9, PANNA * .9, PANNA * .9), .25, .20, .85, 15, .5, .08)
    metti(lambda a, b: gradino(.02, -.02, a[:, 2] / k_) * gradino(.10, .13, a[:, 1] / k_) * gradino(.335, .315, a[:, 1] / k_) * 1., (44, 22, 10), lambda p, n: V(0, -1., -.12) + n * .28, lambda p: .025 + .006 * (ST == 1), .0145, C(GRIGIO * 1.05, GRIGIO * 1.18, GRIGIO * 1.36), .25, .10, .75, 18)
    # timoniere a ventaglio (le remiganti sono penne vere, in pezzi)
    X = []
    for i in range((4, 3, 2)[livello]): x = (i + .5) / (4, 3, 2)[livello]; w = np.zeros(len(SK.ossa)); w[SK.ix['coda1']] = 1; X.append((K(.030 * x + .004, .062, -.128), V(.1, .9, -.35), w, V(.34 * x, -.42, -1.), .062 - .012 * x))
    p, n, w, d, L = (np.array(z) for z in zip(*X)); R.append(punte(p, unita(n), w, unita(d), L * k_, .0140 * k_ * (1, 1.25, 1.7)[livello], C(GRIGIO * .95, NOTTE * 1.4, GRIGIO * .98), .16, .0, .8, 21, .5, .03)); return somma(R)
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=.130 * k_, passo=(.110 * k_, .56), corsa=(1.2 * k_, .5))
def mosse(D, sk, car):
    """Tutte sue: cammina dondolando, vola, gira la testa quasi del tutto, e quando ha paura si fa sottile."""
    S, ar, TA, sin, cos, onda, batte = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda, moti.batte; HH = car['h']; D.clear(); moti.VELOCITA.clear(); moti.VELOCITA.update(cammina=car['passo'][0] / car['passo'][1], vola=3.0 * k_)
    def ali(P, a, b=0., rit=None): r = b if rit is None else rit; P.r('ala1', .10 * a, -.42 * a, 1.42 * a + b).r('ala2', 0, -.30 * a, .10 * a + .45 * r).r('ala3', 0, -.35 * a, .05 * a + .50 * r).c('ala1', 1, 1 + .42 * a, 1 + .45 * a); ventaglio(P, a)
    ali = car.get('ali', ali)      # chi tiene le ali lungo la schiena (la gazza) le apre in un altro modo
    def volo(P, s, fre=2.4, amp=.78, a=1.): f = TA * fre * s; ali(P, a, amp * a * sin(f), amp * a * sin(f - .9)); P.r('ala1', -.26 * a * cos(f)); return cos(f)      # scendendo il bordo davanti va giù, salendo va su
    def zampe(P, x, giu=.5): P.libere |= {'ps', 'pd'}; P.r('coscia', x).r('stinco', -.5 * x).r('piede', giu)
    def respiro(P, t): a = sin(TA * t); P.c('torace', 1 + .016 * a, 1 + .012 * a, 1 + .020 * a)
    def fermo(P, x, s):
        respiro(P, 2 * x); g = .62 * (S(.08, .12, x) - S(.38, .42, x)) - .70 * (S(.50, .54, x) - S(.90, .94, x)); t = .42 * (S(.20, .25, x) - S(.38, .42, x)) + .34 * (S(.66, .71, x) - S(.90, .94, x)); P.r('testa', .06 * sin(TA * x), g, t).t('testa', 0, .006 * k_ * sin(TA * 3 * x), 0); P.occhi(batte(s, .35, 1.55, 1.85, 3.25)); P.r('orecchio', 0, 0, -.22 * ar(x, .20, .25, .34, .42) + .20 * ar(x, .66, .7, .80, .9)); P.r('corpo', 0, g * .06, 0).r('coda1', .06 * sin(TA * 2 * x)); b = ar(x, .44, .46, .47, .50); P.r('ala1', 0, 0, .16 * b); P.r('cosa', .03 * sin(TA * 2 * x))
    D['fermo'] = (3.8, 1, fermo)
    def fermo2(P, x, s):                                                               # si guarda dietro senza muovere il corpo, poi arruffa le piume
        g = 2.55 * (S(.05, .20, x) - S(.42, .56, x)); P.r('testa', -.05 * S(.05, .2, x) * (1 - S(.42, .56, x)), g, .22 * ar(x, .24, .28, .34, .40)); P.occhi(batte(s, .10, 1.1, 1.35) + .55 * ar(x, .64, .68, .80, .88)); a = ar(x, .62, .70, .84, .94); sc = onda(x, 11) * ar(x, .66, .70, .82, .90); P.c('torace', 1 + .10 * a, 1 + .05 * a, 1 + .10 * a).c('bacino', 1 + .08 * a, 1, 1 + .08 * a).r('corpo', 0, .16 * sc, .05 * sc).r('testa', .12 * a, -.20 * sc, .10 * sc); ali(P, .28 * a, .16 * sc); P.r('orecchio', 0, 0, .25 * a).r('coda1', -.25 * a, .3 * sc); P.t('corpo', 0, .03 * HH * a, 0)
    D['fermo2'] = (4.0, 0, fermo2)
    def cammina(P, x, s): moti.passo(P, x, .60, car['passo'][0] * .60, HH * .20, dict(ps=0, pd=.5)); P.t('corpo', .09 * HH * sin(TA * x + .6), .05 * HH * cos(2 * TA * x + .5), 0).r('corpo', .06, .10 * sin(TA * x), .17 * sin(TA * x + .6)); P.r('testa', -.06 + .05 * sin(2 * TA * x), -.10 * sin(TA * x), -.17 * sin(TA * x + .6)).t('testa', 0, 0, .010 * k_ * sin(2 * TA * x + 1)); ali(P, .03, .025 + .03 * sin(2 * TA * x)); P.r('coda1', 0, .25 * sin(TA * x)); P.r('cosa', .08 * sin(2 * TA * x)); P.occhi(0)
    D['cammina'] = (car['passo'][1], 1, cammina)
    def vola(P, x, s): c = volo(P, x, 2, .80); P.t('corpo', .012 * k_ * sin(TA * x), (.46 - .052 * c) * k_, .010 * k_ * c).r('corpo', .24 + .07 * c, 0, .05 * sin(TA * x)).r('testa', -.20 - .06 * c, 0, -.05 * sin(TA * x)); zampe(P, 1.15); P.r('orecchio', -.55).r('coda1', -.42 + .12 * c).c('coda1', 1.55, 1., 1.35); P.r('cosa', .10 * c)
    D['vola'] = (.72, 1, vola)
    def raccoglie(P, x, s):
        c, g, su = ar(x, .02, .10, .14, .24), ar(x, .16, .28, .40, .52), ar(x, .46, .58, .66, .80); al = ar(x, .52, .60, .62, .72); P.t('corpo', 0, HH * (-.16 * c - .30 * g + .30 * al), HH * (.20 * g)).r('corpo', .75 * g - .22 * su).r('testa', .55 * g - .55 * su + .16 * onda(x, 5) * g, 0, .2 * ar(x, .74, .8, .9, .98)).r('mascella', .45 * ar(x, .18, .26, .28, .32) + .30 * ar(x, .56, .6, .64, .7)); ali(P, .55 * ar(x, .14, .24, .42, .6) + .5 * al, .25 * onda(x, 7) * ar(x, .16, .24, .6, .72)); P.occhi(ar(x, .27, .30, .34, .40) + .9 * ar(x, .60, .66, .72, .80)); P.r('coda1', -.6 * g); [P.piede(z, 0, HH * .28 * al, .5 * al) for z in ('ps', 'pd')]
    D['raccoglie'] = (1.25, 0, raccoglie)
    def attacca(P, x, s):                                                              # balzo con le zampe avanti e colpo d'ala
        c = ar(x, 0, .10, .13, .22); a = ar(x, .12, .22, .74, .90); av = ar(x, .16, .42, .54, .88); al = ar(x, .14, .30, .56, .90); gi = ar(x, .34, .42, .46, .60); P.avanza = av * HH * 4.2; P.t('corpo', 0, HH * (-.20 * c + 1.35 * al - .35 * gi), 0).r('corpo', .15 * c - .75 * ar(x, .22, .36, .48, .66)); ali(P, a, .85 * cos(TA * 3.2 * (x - .16)) * a); P.r('testa', .45 * ar(x, .22, .36, .5, .66)).r('mascella', .5 * ar(x, .28, .36, .46, .55)).r('orecchio', -.4 * a); l = ar(x, .16, .26, .60, .84)
        if l > .02: P.libere |= {'ps', 'pd'}; P.r('coscia', -1.15 * ar(x, .24, .38, .48, .62) + .5 * l).r('stinco', .35 * l).r('piede', -.75 * ar(x, .24, .38, .48, .62))
    D['attacca'] = (.95, 0, attacca)
    def esulta(P, x, s):
        a = ar(x, .10, .20, .74, .88); al = (.9 + .22 * abs(onda(x, 4))) * ar(x, .12, .30, .60, .82); g = ar(x, .02, .07, .10, .15) + .8 * ar(x, .80, .83, .85, .93); P.t('corpo', 0, HH * (1.25 * al - .16 * g), 0).c('corpo', 1 + .06 * g, 1 - .10 * g, 1 + .05 * g).r('corpo', -.12 * a, TA * S(.24, .74, x), 0); ali(P, a, .8 * onda(x, 6) * a); P.r('testa', -.20 * a, 0, .22 * onda(x, 3) * a + .35 * ar(x, .88, .92, .95, 1)).r('mascella', .4 * abs(onda(x, 5)) * a).r('orecchio', .3 * a); P.occhi(ar(x, .84, .88, .95, .995)); P.r('coda1', -.3 * a)
        if al > .03: P.libere |= {'ps', 'pd'}; P.r('coscia', .45 * min(1, al)).r('piede', .5 * min(1, al))
    D['esulta'] = (1.7, 0, esulta)
    def mangia(P, x, s): m = max(0., onda(x, 3)) ** .6; P.r('corpo', .30 + .22 * m).t('corpo', 0, -.14 * HH, 0).r('testa', .35 + .30 * m, 0, .12 * onda(x, 1)).r('mascella', .25 * abs(onda(x, 6))); ali(P, .04, .02 + .03 * onda(x, 3)); P.occhi(.35 * m + .6 * batte(s, 1.0)); P.r('coda1', -.15 - .1 * m); respiro(P, x)
    D['mangia'] = (2.0, 1, mangia)
    def dorme(P, x, s): a = sin(TA * x); P.t('corpo', 0, -.36 * HH + .012 * HH * a, 0).c('torace', 1.07 + .020 * a, 1 + .03 * a, 1.06 + .02 * a).c('bacino', 1.06, 1, 1.06); P.r('testa', .10 + .02 * a, .20, .16 + .02 * a).t('testa', 0, -.004 * k_, .006 * k_); P.occhi(1.); P.r('orecchio', -.15, 0, -.35 - .15 * ar(x, .6, .62, .63, .68)); P.r('ala1', 0, 0, .05 + .02 * a).r('coda1', .12); P.piede('ps', .02 * k_, 0).piede('pd', .02 * k_, 0)
    D['dorme'] = (4.0, 1, dorme)
    def paura(P, x, s): t = .014 * sin(TA * 11 * x); P.c('torace', .86, 1.10, .86).c('bacino', .90, 1.06, .90).t('corpo', HH * .5 * t, .06 * HH, -.05 * HH).r('corpo', -.10, 0, t); P.r('testa', .10 + t, .28 * sin(TA * x), 0).t('testa', 0, .012 * k_, 0).r('orecchio', 0, 0, .35 + 2 * t).r('mascella', .06); P.occhi(-.30); P.r('ala1', 0, 0, -.06 + t).r('coda1', .25)
    D['paura'] = (1.4, 1, paura)
    def arriva(P, x, s):                                                               # scende planando dalla nebbia e si posa
        g = S(0, .20, x); h = 1 - S(.05, .58, x); a = 1 - S(.58, .74, x); b = ar(x, .55, .61, .63, .74); P.grande = max(.02, g); P.t('corpo', 0, HH * (5.2 * h - .20 * b), 0).avanza = -HH * 3.2 * h; P.r('corpo', .25 * h - .45 * ar(x, .30, .46, .52, .62)).c('corpo', 1 + .08 * b, 1 - .11 * b, 1 + .06 * b); ali(P, a, .55 * onda(x, 6) * a * S(.1, .3, x) + .25 * a); P.r('testa', .15 * ar(x, .3, .46, .52, .62), 0, .38 * ar(x, .78, .84, .92, 1.)); P.occhi(ar(x, .70, .74, .78, .84)); P.r('coda1', -.6 * ar(x, .3, .46, .55, .64)); l = 1 - S(.48, .60, x)
        if l > .02: P.libere |= {'ps', 'pd'}; P.r('coscia', -.6 * ar(x, .28, .44, .50, .60) + .5 * l * (1 - S(.2, .44, x))).r('piede', -.3 * l)
    D['arriva'] = (1.5, 0, arriva)
    def via(P, x, s):
        P.r('testa', 0, .9 * ar(x, .02, .14, .24, .36), .3 * ar(x, .08, .16, .22, .32)); c = ar(x, .30, .40, .42, .50); a = S(.40, .52, x); h = S(.46, 1, x); P.t('corpo', 0, HH * (-.22 * c + 5.5 * h ** 1.4), 0).c('corpo', 1 + .05 * c, 1 - .10 * c, 1).avanza = -HH * 1.5 * h; P.r('corpo', .30 * a, 1.2 * h, 0); ali(P, a, .8 * onda(x, 6) * a); P.occhi(batte(s, .28)); P.grande = max(.02, 1 - S(.72, .99, x))
        if a > .02: P.libere |= {'ps', 'pd'}; P.r('coscia', .7 * a).r('piede', .5 * a)
    D['via'] = (1.15, 0, via)
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.62, .42, 1.05), (0, .205, 0)), ((1.25, .35, .0), (0, .20, .0)), ((0, .30, 1.20), (0, .21, 0)), ((-.75, .55, -.95), (0, .20, -.02)), ((.30, .40, .72), (0, .25, .05)), ((.1, 1.2, .5), (0, .20, 0)))]
if __name__ == '__main__': crea(M, 'gufetto')
