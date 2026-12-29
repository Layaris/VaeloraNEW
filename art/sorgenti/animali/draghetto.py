"""Draghetto di Carta: un foglio piegato che ha preso vita. Facce piane e tagli netti, collo e coda a fisarmonica, ali a ventaglio, squame a onda stampate in indaco, un sigillo rosso in fronte che lo tiene sveglio. Piccolo: ali appena abbozzate; giovane: baffi e cresta; adulto: ali intere con l'orlo d'oro e il sigillo acceso."""
from famiglio import *
import famiglio as fa
from gufetto import penne
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.64, .83, 1.)[ST - 1]; TE = (1.36, 1.18, 1.05)[ST - 1]; AL = (.095, .165, .225)[ST - 1]; fa.tinta = tinta; PIATTI = (16, 17)
K = lambda x, y, z: V(x, y, z) * k_
CO_ = (.80, .92, 1.)[ST - 1]                                                           # collo e coda dei piccoli più corti
TC = V(0, .176 + .094 * CO_, .098 + .030 * CO_)
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_
def h_(p): return (p / k_ - TC) / TE
CARTA, OMBRA, INDACO, ROSSO, OROC, CREMA = map(tinta, ('#c6b490', '#8f7850', '#1d2c68', '#a81f16', '#b8862a', '#dccfae'))
RO, SG = (.0118, .0112, .0106)[ST - 1] * k_, unita(V(.80, .16, .56)); OC = H(.0250, .0050, .0138)
TG = dict(su=(.70, .64, .58)[ST - 1], giu=(.64, .60, .56)[ST - 1], incl=.06, largo=1.40)
def volume():
    """Solo un'anima sottile dentro la carta: serve a chi misura distanze, non si vede."""
    F = Forma(); F.fuso('corpo', K(0, .150, -.070), K(0, .152, .030), .012 * k_, .012 * k_, .01 * k_); return F
CD = [K(0, y, -.118 - z * CO_) for y, z in ((.150, 0.), (.139, .046), (.127, .092), (.119, .138), (.121, .184), (.134, .226))]
G = [('corpo', None, K(0, .150, -.020)), ('bacino', 'corpo', K(0, .152, -.062)), ('torace', 'corpo', K(0, .154, .018)), ('collo', 'torace', K(0, .170, .066)), ('collo2', 'collo', (K(0, .170, .066) + H(0, -.010, -.030)) / 2 + V(0, .004, .006) * k_), ('testa', 'collo2', H(0, -.004, -.026)), ('muso', 'testa', H(0, .0, .030)), ('mascella', 'testa', H(0, -.010, .000)), ('palpebra_s', 'testa', OC), ('orecchio_s', 'testa', H(.026, .014, -.020)),
     ('ala1_s', 'torace', K(.030, .192, .026)), ('ala2_s', 'ala1_s', K(.030, .192, .026) + unita(V(.52, .62, -.58)) * AL * .46 * k_), ('braccio_s', 'torace', K(.036, .154, .040)), ('avambraccio_s', 'braccio_s', K(.046, .098, .024)), ('mano_s', 'avambraccio_s', K(.045, .022, .046)), ('coscia_s', 'bacino', K(.036, .152, -.078)), ('stinco_s', 'coscia_s', K(.049, .098, -.050)), ('piede_s', 'stinco_s', K(.047, .022, -.092)),
     ('coda1', 'bacino', CD[0]), ('coda2', 'coda1', CD[1]), ('coda3', 'coda2', CD[2]), ('coda4', 'coda3', CD[3]), ('cosa', 'testa', H(0, -.004, .066))]
SK = Ossa(G); p_ = .0036 * k_; ASSI = (asse([(0, .10 * k_, p_)]), asse([(-.004, .30 * k_, p_)]), asse([(-.20 * k_, .18 * k_, p_)])); PIEGHE = {}
def pesi(n, *q):
    w = np.zeros((n, len(SK.ossa)))
    for o, v in q: w[:, SK.ix[o]] += v
    return w
def carta(R, P, F, w, tp=16, tin=None, meta_=None):
    """Aggiunge un pezzo di carta e si segna le sue pieghe: a monte (consumate, chiare) e a valle (scure)."""
    P, F = np.asarray(P, float), np.asarray(F); n = unita(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); c = P[F].mean(1); E = {}
    for i, t in enumerate(F):
        for a, b in ((0, 1), (1, 2), (2, 0)): E.setdefault(tuple(sorted((t[a], t[b]))), []).append(i)
    S_ = []
    for (a, b), v in E.items():
        if len(v) == 1: S_.append((P[a], P[b], .5))
        elif n[v[0]] @ n[v[1]] < .995 and n[v[0]] @ n[v[1]] > -.98: S_.append((P[a], P[b], 1. if n[v[0]] @ (c[v[1]] - c[v[0]]) < 0 else -1.))
    PIEGHE[len(R)] = S_; q = (P, F, w, tp, CARTA if tin is None else tinta(tin)); R.append(q if meta_ is None else q + (meta_,))
def mezza(R, cen, L, SU, GIU, ossa, spalla=.55):
    """Mezzo corpo a facce: cresta in alto, fianco, chiglia in basso. L'altra metà è lo specchio."""
    cen = np.array(cen, float); t = unita(np.gradient(cen, axis=0)); s = np.cross(t, V(1, 0, 0)); s = s * np.sign(s[:, 1:2] + 1e-9); P, w = [], []
    for c, u, l, a, b, o in zip(cen, s, L, SU, GIU, ossa): P += [c + (u * y + V(1, 0, 0) * x) * k_ for x, y in ((0, a), (l * spalla, a * .52), (l, -.05 * a), (l * .60, -b * .72), (0, -b))]; w.append(pesi(5, *o))
    n = len(cen); F = []
    for i in range(n - 1):
        for j in range(4): a = i * 5 + j; F += [(a, a + 5, a + 6), (a, a + 6, a + 1)] if (i + j) % 2 else [(a, a + 5, a + 1), (a + 1, a + 5, a + 6)]
    P = np.array(P); F = np.array(F); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); m = (f * (P[F].mean(1) - np.repeat(cen[:-1], 8, 0))).sum(1) < 0; F[m] = F[m][:, ::-1]; carta(R, P, F, np.vstack(w), meta_=True)
def prisma(R, via, r, w, tp=16, tin=None, lati=4, giro=.785):
    """Arto o corno piegato: sezione a rombo che si assottiglia. r: [(largo, fondo)]."""
    via = np.array(via, float); t = unita(np.gradient(via, axis=0)); u = unita(np.cross(t, V(.13, .1, 1.))); v = np.cross(t, u); a = np.arange(lati) * 2 * np.pi / lati + giro; P, F = anelli([c + (np.outer(np.cos(a), uu) * x + np.outer(np.sin(a), vv) * y) * k_ for c, uu, vv, (x, y) in zip(via, u, v, r)]); w = np.vstack([w, w[-1:]]) if len(w) != len(P) else w; F = np.vstack([F, [((j + 1) % lati, j, len(P)) if F[0][0] < F[0][1] else (j, (j + 1) % lati, len(P)) for j in range(lati)]]); P = np.vstack([P, via[0]]); w = np.vstack([w, w[:1]]); F[-lati:] = fuori(P, F[-lati:], via[1])[1]; carta(R, P, F, w, tp, tin)
def pezzi(cam):
    PIEGHE.clear(); R = occhi(OC, RO, SG, 'testa', .43) + palpebre(OC, RO, SG, TG, CARTA)
    # tronco, collo e coda: anelli a monte e a valle, come una fisarmonica
    mezza(R, [K(0, .150, -.120), K(0, .153, -.096), K(0, .152, -.060), K(0, .151, -.022), K(0, .154, .016), K(0, .162, .050), K(0, .166, .072), K(0, .166, .080)], (.016, .042, .055, .047, .058, .050, .034, .004), (.014, .032, .042, .037, .046, .038, .026, .003), (.012, .030, .043, .042, .056, .048, .034, .004), [[('bacino', 1)], [('bacino', 1)], [('bacino', .8), ('corpo', .2)], [('corpo', 1)], [('torace', .85), ('corpo', .15)], [('torace', 1)], [('torace', .7), ('collo', .3)], [('torace', .7), ('collo', .3)]])
    a, b = K(0, .160, .040), H(0, -.004, -.016); m = 8; tt = np.linspace(0, 1, m); mezza(R, [a + (b - a) * t + V(0, -.006, .012) * np.sin(np.pi * t) * k_ for t in tt], [(.031 - .011 * t) * (1. if i % 2 == 0 else .74) for i, t in enumerate(tt)], [(.030 - .010 * t) * (1. if i % 2 == 0 else .78) for i, t in enumerate(tt)], [(.032 - .012 * t) * (1. if i % 2 == 0 else .74) for i, t in enumerate(tt)], [[('collo', np.clip(1.5 - 2.2 * t, 0, 1)), ('collo2', 1 - np.clip(1.5 - 2.2 * t, 0, 1) - np.clip(2.6 * t - 1.6, 0, 1)), ('testa', np.clip(2.6 * t - 1.6, 0, 1))] for t in tt])
    m = 12; tt = np.linspace(0, 1, m); cc = np.array([[np.interp(t * 5, range(6), [c[i] for c in CD]) for i in range(3)] for t in tt]); og = lambda t: [(('bacino', 'coda1', 'coda2', 'coda3', 'coda4')[int(min(t * 4.6, 4))], 1 - (t * 4.6) % 1 if t * 4.6 < 4 else 1.)] + ([(('coda1', 'coda2', 'coda3', 'coda4')[int(t * 4.6)], (t * 4.6) % 1)] if t * 4.6 < 4 else []); mezza(R, cc + V(0, .002, .022) * k_ * np.linspace(1, 0, m)[:, None] ** 2, [(.021 - .017 * t) * (1. if i % 2 == 0 else .70) for i, t in enumerate(tt)], [(.020 - .015 * t) * (1. if i % 2 == 0 else .76) for i, t in enumerate(tt)], [(.019 - .015 * t) * (1. if i % 2 == 0 else .72) for i, t in enumerate(tt)], [og(t) for t in tt])
    # punta della coda: un aquilone piegato a metà
    c = CD[5]; d = unita(CD[5] - CD[4]); u = np.cross(d, V(1, 0, 0)); u = u * np.sign(u[1]); P = np.array([c - d * .006 * k_, c + d * .020 * k_ + V(.024, 0, 0) * k_ + u * .006 * k_, c + d * .064 * k_, c + d * .020 * k_ - u * .004 * k_, c + d * .018 * k_ + u * .010 * k_]); carta(R, P, np.array([(0, 1, 4), (1, 2, 4), (0, 3, 1), (3, 2, 1)]), pesi(5, ('coda4', 1)), 17 if ST == 3 else 16, meta_=True)
    # testa: scatola a facce, con la fronte larga e il muso a becco di barca
    def testa(q, osso, cima=None):
        P = np.array([H(x, y, z) for r in q for z, w_, a, b, s in [r] for x, y in ((0, a), (w_ * .62, a * .86 if s else a), (w_, s), (w_ * .72, -b), (0, -b * 1.05))]); n = len(q); F = []
        for i in range(n - 1):
            for j in range(4): a = i * 5 + j; F += [(a, a + 5, a + 6), (a, a + 6, a + 1)] if j % 2 else [(a, a + 5, a + 1), (a + 1, a + 5, a + 6)]
        F += [(0, 1, 2), (0, 2, 3), (0, 3, 4)] + [((n - 1) * 5 + a, (n - 1) * 5 + b, (n - 1) * 5 + c) for a, b, c in ((0, 2, 1), (0, 3, 2), (0, 4, 3))]; P, F = fuori(P, F, H(.004, 0, .02)); carta(R, P, F, pesi(len(P), (osso, 1)), meta_=True)
    testa([(-.036, .020, .016, .014, .002), (-.012, .034, .027, .018, .004), (.012, .0325, .024, .016, .001), (.032, .0220, .0125, .0130, -.001), (.058, .0165, .0090, .0110, -.002), (.074, .0090, .0040, .0080, -.002)], 'testa')
    testa([(-.012, .024, -.0165, .0240, -.0190), (.014, .0235, -.0145, .0235, -.0175), (.038, .0165, -.0125, .0190, -.0150), (.062, .0090, -.0105, .0145, -.0125)], 'mascella')
    P = np.array([H(.0085, .0090, .052), H(.0165, .0085, .049), H(.0120, .0170, .044), H(.0100, .0060, .060)]); carta(R, *fuori(P, [(0, 1, 2), (0, 3, 1), (0, 2, 3), (1, 3, 2)], P.mean(0)), pesi(4, ('testa', 1)))                  # narici rialzate
    prisma(R, [H(.018, .020, -.014), H(.026, .040, -.036), H(.032, .052 + .010 * ST, -.054 - .010 * ST), H(.030, .056 + .018 * ST, -.066 - .018 * ST)], [(.0085 * TE * CO_, .0080 * TE * CO_), (.0066 * TE * CO_, .0060 * TE * CO_), (.0040 * TE * CO_, .0036 * TE * CO_), (.0006, .0006)], pesi(17, ('testa', 1)), 17 if ST == 3 else 16)      # corna
    for i, (y, L) in enumerate(((.010, .040), (-.006, .034), (-.018, .026))[: ST + 0 if ST < 3 else 3]):      # orecchie e guance: ventagli di tre punte
        b0, b1 = H(.030, y + .007, -.012), H(.030, y - .008, -.012); pu = H(.030 + L * .72, y + .010 - .010 * i, -.018 - L * .80); me = (b0 + b1) / 2 + V(.012, .001, -.010) * k_; carta(R, [b0, b1, pu, me], np.array([(0, 3, 2), (3, 1, 2), (0, 2, 3), (3, 2, 1)])[[0, 1]], pesi(4, ('orecchio_s', 1)))
        P, F, w, tp, ti = R[-1]; R[-1] = (np.vstack([P, P - V(.0004, 0, .0006) * k_]), np.vstack([F, F[:, ::-1] + 4]), np.vstack([w, w]), tp, ti)
    # cresta: triangoli piegati in due, dal collo alla coda
    cr = [(H(0, .022, -.024), .022, 'testa'), (a + (b - a) * .72 + V(0, .004, -.017) * k_, .024, 'collo2'), (a + (b - a) * .36 + V(0, .010, -.019) * k_, .026, 'collo'), (K(0, .196, .030), .028, 'torace'), (K(0, .192, -.004), .027, 'torace'), (K(0, .186, -.038), .026, 'corpo'), (K(0, .188, -.072), .024, 'bacino'), (K(0, .176, -.104), .020, 'bacino'), (CD[1] + V(0, .012, .010) * k_, .017, 'coda1'), (CD[2] + V(0, .010, .010) * k_, .014, 'coda2'), (CD[3] + V(0, .008, .010) * k_, .012, 'coda3')][:: 1 if ST > 1 else 2]
    for c, h, o in cr: h = h * (.62, .85, 1.)[ST - 1]; P = np.array([c + V(0, -.004, h * .60) * k_, c + V(0, -.004, -h * .60) * k_, c + V(0, h, -h * .75) * k_, c + V(.0055, -.006, -h * .10) * k_]); carta(R, P, np.array([(0, 3, 2), (3, 1, 2)]), pesi(4, (o, 1)), 17 if ST == 3 else 16, None if ST < 3 else None, True)
    # ali a ventaglio: stecche a monte e a valle, orlo a denti
    A0, A1 = SK.p['ala1_s'], SK.p['ala2_s']; u1, u2 = unita(V(.56, .80, -.20)), unita(V(.34, -.12, -.94)); nn = unita(np.cross(u2, u1)); nn = nn * np.sign(nn[0]); m = 11; G_ = []
    for i in range(m):
        f = i / (m - 1); an = f * 1.62; d = u1 * np.cos(an) + u2 * np.sin(an); d = unita(d); L = AL * (1 - .40 * f) * (1. if i % 2 == 0 else .84); G_.append([A0 + (d * L * r + nn * ((.0050 if i % 2 == 0 else -.0050) * (r * 2.2) + .030 * np.sin(np.pi * r * .8) * AL / .225)) * k_ + d * .006 * k_ for r in (0, .36, .70, 1.)])
    G_ = np.array(G_); P = G_.reshape(-1, 3); F = np.array([z for i in range(m - 1) for j in range(3) for q in [i * 4 + j] for z in ((q, q + 1, q + 5), (q, q + 5, q + 4))]); r = np.tile([0, .36, .70, 1.], m); f = gradino(.30, .62, r); w = np.zeros((len(P), len(SK.ossa))); w[:, SK.ix['ala1_s']] = 1 - f; w[:, SK.ix['ala2_s']] = f; carta(R, P, F, w, 16); S_ = PIEGHE[len(R) - 1]; P, F, w, tp, ti = R[-1]; R[-1] = (np.vstack([P, P - nn * .0009 * k_]), np.vstack([F, F[:, ::-1] + len(P)]), np.vstack([w, w]), tp, ti)
    global ALA; ALA = (A0, u1, u2)
    # zampe: coscia ad aquilone, stinco a prisma, piede tagliato a tre punte
    for o1, o2, o3, a, b, c, r in (('braccio_s', 'avambraccio_s', 'mano_s', K(.036, .160, .040), K(.046, .098, .024), K(.045, .022, .046), 1.), ('coscia_s', 'stinco_s', 'piede_s', K(.036, .160, -.078), K(.049, .098, -.050), K(.047, .022, -.092), 1.18)):
        prisma(R, [a + V(0, .006, 0) * k_, a * .62 + b * .38 + V(.006, .002, 0) * k_, b], [(.0205 * r, .034 * r), (.0285 * r, .0410 * r), (.0100 * r, .0115 * r)], pesi(13, (o1, 1))); prisma(R, [b + (b - c) * .16, b * .66 + c * .34 + V(.001, 0, -.003) * k_, c - V(0, .010, 0) * k_], [(.0085 * r, .0100 * r), (.0165 * r, .0225 * r), (.0070 * r, .0075 * r)], pesi(13, (o2, 1)))      # coscia larga che stringe al ginocchio, stinco a rombo che stringe alla caviglia: prima erano tubi dritti
        z = c[2] / k_; x = c[0] / k_; P = [K(x - .0125, .023, z - .012), K(x + .0125, .023, z - .012), K(x + .0115, .023, z + .010), K(x - .0115, .023, z + .010), K(x - .014, .001, z - .016), K(x + .014, .001, z - .016), K(x + .018, .0015, z + .034), K(x + .0065, .001, z + .020), K(x, .0015, z + .042), K(x - .0065, .001, z + .020), K(x - .018, .0015, z + .034), K(x, .0135, z + .020)]
        F = [(0, 1, 4), (1, 5, 4), (1, 2, 5), (2, 6, 5), (0, 4, 3), (3, 4, 10), (2, 11, 6), (6, 11, 7), (7, 11, 8), (8, 11, 9), (9, 11, 10), (3, 10, 11), (2, 3, 11), (4, 5, 7), (4, 7, 9), (5, 6, 7), (4, 9, 10), (7, 8, 9)]; carta(R, *fuori(np.array(P), F, K(x, .012, z + .004)), pesi(12, (o3, 1)))
    return R
def verso(p, n, w): return np.tile(V(0, 0, -1.), (len(p), 1))
def pieghe(p, ex):
    """Quanto un punto sta su una piega: a monte, a valle, sull'orlo del foglio."""
    mo, va, ta = np.full(len(p), 9.), np.full(len(p), 9.), np.full(len(p), 9.); pz = ex[:, 6].astype(int)
    for i in np.unique(pz):
        S_ = PIEGHE.get(i)
        if not S_: continue
        k = np.where(pz == i)[0]; A, B, T_ = (np.array([s[j] for s in S_], float) for j in range(3)); D = {1.: np.full(len(k), 9.), -1.: np.full(len(k), 9.), .5: np.full(len(k), 9.)}
        for a, b, t in zip(A, B, T_): d = b - a; q = np.clip(((p[k] - a) @ d) / max(d @ d, 1e-12), 0, 1); D[t] = np.minimum(D[t], np.linalg.norm(p[k] - a - q[:, None] * d, axis=1) / k_)
        mo[k], va[k], ta[k] = D[1.], D[-1.], D[.5]
    return mo, va, ta
def colora(p, n, w, tp, ex, A, ao):
    N1, N2, N3 = RUM.nuvole(p * 14 / k_, 3) - .5, RUM2.nuvole(p * 90 / k_, 2) - .5, RUM.nuvole(p * V(60, 260, 60) / k_, 2) - .5; q = h_(p); x = np.abs(q[:, 0]); mo, va, ta = pieghe(p, ex); te = w[:, SK.ix['testa']]; col = mescola(np.tile(CARTA, (len(p), 1)), OMBRA, np.clip(.16 + .8 * N1 + .5 * N3 + .10 * N2, 0, .55)) * (1 + .10 * N3)[:, None]
    col = np.where((tp == 16)[:, None], col * ex[:, :3] / CARTA, col)
    # stampa in indaco: onde a squame sul dorso, sui fianchi e sulle ali; più rade verso la pancia
    b = lambda *a: sum(w[:, SK.ix[y + l]] for y in a for l in (('_s', '_d') if y + '_s' in SK.ix else ('',))); al = np.clip(b('ala1', 'ala2'), 0, 1); d = p - ALA[0]; r = np.linalg.norm(d, axis=1) / k_; an = np.arctan2(d @ ALA[2], d @ ALA[1]); tr_ = np.clip(b('corpo', 'bacino', 'torace', 'collo', 'collo2', 'coda1', 'coda2', 'coda3', 'coda4', 'coscia', 'braccio'), 0, 1)
    u, v = np.where(al > .5, an * .11, p[:, 1] / k_ + .5), np.where(al > .5, .5 - r, p[:, 2] / k_ + .5); sc = np.where(al > .5, .032, .0270); f = np.floor(v / (sc * .5)); best = np.full(len(p), 9.)
    for j in (0, 1, 2): g = f - j + 1; cu = (np.floor(u / sc - .5 * (g % 2)) + .5 + .5 * (g % 2)) * sc; di = np.hypot(u - cu, v - (g - 0.) * sc * .5 + sc * .12) / (sc * .52); best = np.where((best > 1) & (di <= 1), di, best)
    on = np.where(best <= 1, gradino(.20, .10, np.abs(best - .92)) + gradino(.15, .07, np.abs(best - .58)) * .9 + gradino(.24, .14, best), 0); dove = np.where(al > .5, gradino(.030, .055, r) * .95, tr_ * gradino(-.35, .25, n[:, 1] + .3 * N1)) * gradino(.10, .30, .5 + N1 + .3 * N2); col = mescola(col, INDACO, np.clip(on, 0, 1) * dove * .94)
    ga = np.clip(b('coscia', 'stinco', 'braccio', 'avambraccio', 'mano', 'piede'), 0, 1); y_ = p[:, 1] / k_; col = mescola(col, OMBRA * .95, ga * (tp == 16) * (.30 + .25 * gradino(.10, .02, y_))); righe_ = np.maximum.reduce([gradino(.0052, .0040, np.abs(y_ - .096)), gradino(.0018, .0010, np.abs(y_ - .0855)), gradino(.0018, .0010, np.abs(y_ - .1065)), gradino(.0036, .0026, np.abs(y_ - .040)), gradino(.0014, .0008, np.abs(y_ - .0325)), gradino(.0225, .0205, y_)]); col = mescola(col, INDACO, ga * (tp == 16) * righe_ * np.clip(.86 + .5 * N2 + .4 * N1, .5, .95))      # zampe: carta più scura, fasce d'indaco al ginocchio e alla caviglia, piedi tinti
    if ST > 1: fa_ = al * gradino(.0045, .0030, np.abs(r / (AL * (1 - .40 * np.clip(an / 1.62, 0, 1))) - .80) * AL); col = mescola(col, ROSSO, fa_ * .8)                       # una fascia rossa vicino all'orlo
    col = mescola(col, CREMA, gradino(.0026, .0008, mo) * .85); col = mescola(col, OMBRA * .62, gradino(.0050, .0004, va) * .70); col = mescola(col, OMBRA * .80, gradino(.0022, .0006, ta) * .55); ruv = np.full(len(p), .86) - .06 * N1; met = 0 * ruv; quanto = 0 * ruv
    # sigillo in fronte: quadrato rosso con un segno inventato (un occhio di sole tra due sbarre) lasciato in bianco
    sx, sz = x / .0122, (q[:, 2] - .0105) / .0140; se = (te > .5) * (q[:, 1] > .0105) * (n[:, 1] > .25) * gradino(1.04, .96, np.maximum(sx, np.abs(sz))) * gradino(-.42, -.30, N2 + .3 * N1); bi = np.maximum.reduce([gradino(.10, .05, np.abs(np.hypot(sx, sz) - .42)), gradino(.16, .10, np.hypot(sx, sz)), gradino(.09, .05, np.abs(np.abs(sz) - .72)) * (sx < .72), gradino(.08, .04, np.abs(np.maximum(sx, np.abs(sz)) - .90))]); si = se * (1 - bi * .92); col = mescola(col, ROSSO, si * .95)
    if ST == 3: met = np.where(si > .5, .5, met); col = mescola(col, tinta('#ff4a2a'), si * .55)
    k = tp == 17
    if k.any(): c = OROC if ST == 3 else CARTA * V(.93, .62, .50); col[k] = np.tile(c, (k.sum(), 1)) * (.86 + .5 * (N1[k] + .5) * .5)[:, None]; col[k] = mescola(col[k], CREMA, gradino(.0024, .0008, mo[k]) * .6); met[k] = .88 if ST == 3 else 0; ruv[k] = .38 if ST == 3 else .8
    if ST == 3: o = al * gradino(.90, .93, r / (AL * (1 - .40 * np.clip(an / 1.62, 0, 1)) * .92)) * (tp == 16); col = mescola(col, OROC * (.9 + .3 * N1)[:, None], o); met = np.where(o > .5, .88, met); ruv = np.where(o > .5, .36, ruv)
    k = tp == 2; o_ = vicino_rima(p, OC, RO, SG, TG); col[k] = mescola(col[k], OMBRA * .45, gradino(.10, .04, o_[k]) * .85); ruv[k] = .8; k = tp == 1
    if k.any(): col[k] = occhio_vero(p[k], OC, SG, tinta('#c8861c'), tinta('#4a2408'), .50, .13); ruv[k] = .04
    return np.clip(col, 0, 1), np.clip(ruv, .04, 1), met, quanto
def rilievo(p, n, w, tp, ex): return (tp >= 16) * (.00022 * RUM2.nuvole(p * V(220, 700, 220) / k_, 2) + .00016 * RUM.nuvole(p * 420 / k_, 2)) * k_
PELO = (520. / k_, .020 * k_, .0)
def zone(c, n, o): return 0 if n[1] > 0 else 1
TRIANGOLI = 60; LENTI = [(K(0, .15, 0), 1.01, .02 * k_)]; SIGMA = {'': .02 * k_}
def baffi(livello):
    """Due baffi: una curva morbida che parte dalla narice, scende di lato e si assottiglia. Colorati sui vertici: nel quadro erano così stretti che prendevano il colore dei vicini, a strisce."""
    L = (.075, .105)[ST - 2]; s = np.linspace(0, 1, (12, 7, 4)[livello]); via = np.array([H(.0105, .0005, .068) + (V(.62 * np.sin(1.35 * t), .16 * np.sin(np.pi * t) - .62 * t * t, .10 * t - .55 * t * t) * L + V(.010 * t * t * np.sin(5.5 * t), 0, 0)) * k_ for t in s])
    P, F = tubo(via, (.0031 - .0023 * s ** 1.3) * k_ * (1, 1.2, 1.5)[livello], 3 if livello else 5); N = normali(P, F); W = pesi(len(P), ('cosa', 1)); q = np.clip(np.linalg.norm(P - via[0], axis=1) / (L * k_), 0, 1)[:, None]; C = (tinta('#c2442f') * (1 - q) + tinta('#7c1f18') * q) ** 2.2; S_ = V(-1, 1, 1)
    return dict(P=np.vstack([P, P * S_]), N=np.vstack([N, N * S_]), uv=np.zeros((2 * len(P), 2)), C=np.vstack([C, C]), W=np.vstack([W, W[:, SK.gemella]]), F=np.vstack([F, F[:, ::-1] + len(P)]))
def chiome(cam, P, T, W, livello):
    """Una criniera di striscioline tagliate, dietro la testa e sotto il mento."""
    gr = (1., 1.5, 2.2)[livello]; X = []; ix = SK.ix
    for i in range((9, 5, 2)[livello]):
        t = i / max((9, 5, 2)[livello] - 1, 1); an = .25 + 2.5 * t; w = np.zeros(len(SK.ossa)); w[ix['testa']] = 1; X.append((H(.024 * np.sin(an) + .003, .020 * np.cos(an), -.030), unita(V(np.sin(an), np.cos(an), 0)), w, V(np.sin(an) * .55, np.cos(an) * .55, -.90), (.034 + .010 * (i % 2)) * TE))
    p, n, w, d, L = (np.array(z) for z in zip(*X)); r = punte(p, n, w, unita(d), L * k_ * (.7, .88, 1.)[ST - 1], .0078 * k_ * gr, lambda a, k: np.tile(((ROSSO * .8), ROSSO, ROSSO * 1.1)[k], (len(a), 1)) ** 2.2, .12, .12, .5, 21, .3, .05)
    return r if ST == 1 else somma([r, baffi(livello)])
CAR = dict(palpebra=TG['su'] + TG['giu'] + .10, h=.150 * k_, coda=.8, orecchie=.6, passo=(.190 * k_, .56), corsa=(.95 * k_, .44), dondola=.5, schiena=.8)
def mosse(D, sk, car):
    """Leggero come un foglio: le ali frusciano, plana più che correre, da fermo si appiattisce e si ripiega da solo; se ha paura si accartoccia."""
    S, ar, TA, sin, cos, onda, batte = moti.S, moti.arco, moti.TAU, np.sin, np.cos, moti.onda, moti.batte; HH = car['h']
    def ali(P, su, chiusa=0., rit=None): r = su if rit is None else rit; P.r('ala1', .55 * chiusa, -.35 * chiusa, su - .55 * chiusa).r('ala2', .20 * chiusa, -.20 * chiusa, .8 * r - .35 * chiusa).c('ala1', 1 - .25 * chiusa, 1 - .15 * chiusa, 1)
    def fruscia(P, x, giri, k=1.): P.r('ala1', 0, 0, .06 * k * sin(TA * giri * x)).r('ala2', 0, 0, .10 * k * sin(TA * giri * x - .9)); P.r('orecchio', 0, .12 * k * sin(TA * giri * x + 1), 0); P.r('cosa', .10 * k * sin(TA * giri * x + 2), .12 * k * sin(TA * giri * x), 0)
    base = {n: D[n] for n in D}
    def con(n, extra): d, c, f = base[n]; D[n] = (d, c, lambda P, x, s: (f(P, x, s), extra(P, x, s)))
    con('fermo', lambda P, x, s: (fruscia(P, x, 3), ali(P, .10 * sin(TA * x) - .08 + .55 * ar(x, .60, .64, .66, .72) * abs(sin(TA * 9 * x)), .25), P.r('collo', -.06 + .05 * sin(TA * x), .10 * sin(TA * x)).r('collo2', .05 * sin(TA * x - .8), .10 * sin(TA * x - .5))))
    def fermo2(P, x, s):                                                               # si appiattisce come un foglio, vibra, poi si ripiega in forma con uno scatto
        a = ar(x, .14, .28, .46, .54); b = ar(x, .54, .60, .62, .74); v = sin(TA * 14 * x) * a; P.c('corpo', 1 - .90 * a + .14 * b, 1 + .10 * a - .06 * b, 1 + .08 * a - .05 * b).t('corpo', 0, HH * (.10 * a + .16 * b), 0).r('corpo', 0, .9 * a + .05 * v, .06 * v); P.r('testa', .10 * a - .25 * b, -.35 * ar(x, .02, .08, .10, .16) + .4 * ar(x, .74, .80, .88, .95), 0).r('collo', -.15 * b, 0, .05 * v); ali(P, .75 * b - .12, .8 * a + .25 * (1 - a - b)); fruscia(P, x, 5, 1 + b); [P.r(f'coda{i}', .10 * b, .25 * sin(TA * 3 * x - i * .8) * (1 - a)) for i in range(1, 5)]; P.occhi(.6 * a + batte(s, .3, 2.9)); P.r('mascella', .35 * b); sc = onda(x, 9) * ar(x, .62, .66, .74, .84); P.r('corpo', 0, .16 * sc, .12 * sc).r('testa', 0, -.2 * sc, 0)
        if a + b > .02: P.libere |= {'as', 'ad', 'ps', 'pd'}
    D['fermo2'] = (3.6, 0, fermo2)
    con('cammina', lambda P, x, s: (fruscia(P, x, 2), ali(P, .10 * sin(2 * TA * x), .45), P.r('collo', .05 * sin(2 * TA * x + .5), .06 * sin(TA * x)).r('collo2', .06 * sin(2 * TA * x - .4))))
    def corre(P, x, s):                                                                # tocca terra una volta sola, il resto è planata a colpi d'ala
        moti.passo(P, x, .26, car['corsa'][0] * .26, HH * .34, dict(ps=0, pd=.06, **{'as': .10, 'ad': .16})); c = cos(TA * (x - .55)); P.t('corpo', 0, HH * (.22 + .24 * c), 0).r('corpo', .06 + .10 * sin(TA * (x - .05))); ali(P, .30 + .70 * sin(TA * (x + .05)), 0., .30 + .75 * sin(TA * (x + .05) - .9)); P.r('collo', .22 + .06 * c).r('collo2', .10 * sin(TA * x)).r('testa', -.22).r('orecchio', -.30); [P.r(f'coda{i}', -.10 + .16 * sin(TA * x - i * .8), 0) for i in range(1, 5)]; fruscia(P, x, 2, 1.4); P.r('mascella', .10)
    D['corre'] = (car['corsa'][1], 1, corre)
    con('attacca', lambda P, x, s: (ali(P, .9 * ar(x, .06, .18, .24, .32) - .75 * ar(x, .28, .38, .46, .60), .2), fruscia(P, x, 4, 2.), P.r('collo', -.35 * ar(x, .02, .14, .20, .30) + .40 * ar(x, .26, .36, .44, .58)).r('collo2', -.25 * ar(x, .02, .14, .20, .30) + .25 * ar(x, .28, .38, .44, .58))))
    con('esulta', lambda P, x, s: (ali(P, .35 + .6 * onda(x, 6) * (1 - S(.8, 1, x)), 0.), fruscia(P, x, 6, 2.)))
    con('raccoglie', lambda P, x, s: (ali(P, .7 * ar(x, .42, .54, .62, .80), .3), P.r('collo', .35 * ar(x, .06, .24, .34, .46) - .20 * ar(x, .40, .52, .58, .74)).r('collo2', .30 * ar(x, .06, .24, .34, .46)), fruscia(P, x, 4)))
    con('mangia', lambda P, x, s: (ali(P, .05 * onda(x, 2), .55), P.r('collo', .40).r('collo2', .30), fruscia(P, x, 2)))
    con('dorme', lambda P, x, s: (ali(P, -.25 + .03 * sin(TA * x), .9), P.r('collo', .30, .30).r('collo2', .22, .35), [P.r(f'coda{i}', 0, -.10) for i in (2, 3, 4)]))
    def paura(P, x, s): t = .018 * sin(TA * 13 * x); base['paura'][2](P, x, s); P.c('corpo', .90 + 2 * t, .84 - t, .86 + t); ali(P, -.45 + 6 * t, .9); P.r('collo', .45 + t).r('collo2', .40 - t).r('testa', -.30); fruscia(P, x, 11, .8)
    D['paura'] = (1.4, 1, paura)
    con('arriva', lambda P, x, s: (P.c('corpo', .12 + .88 * S(.06, .30, x), 1, 1), ali(P, .8 * ar(x, .04, .2, .3, .5) * (1 + .3 * onda(x, 8)), .2), fruscia(P, x, 5, 1.5)))
    con('via', lambda P, x, s: (P.c('corpo', 1 - .86 * S(.60, .92, x), 1, 1), ali(P, .8 * onda(x, 5) * S(.4, .5, x), .2), fruscia(P, x, 5, 1.5)))
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.80, .46, .98), (0, .175, -.01)), ((1.35, .30, -.06), (0, .17, -.05)), ((0, .32, 1.20), (0, .18, 0)), ((-.80, .62, -1.0), (0, .17, -.05)), ((.36, .38, .54), (0, .255, .13)), ((.1, 1.3, .1), (0, .17, -.05)))]
if __name__ == '__main__': crea(M, 'draghetto')
