"""Riccio Cercatutto: tondo, muso a cuore color crema, naso all'insù, una bacca rossa sempre in bilico. Cresce: cucciolo con la bacca; giovane con il fazzoletto rosso; adulto con la gerla di vimini piena di cose trovate."""
from famiglio import *
import famiglio as fa
M = sys.modules[__name__]; ST = int(sys.argv[2]); k_ = (.64, .82, 1.)[ST - 1]; TE = (1.17, 1.07, 1.)[ST - 1]; ZA = (.86, .95, 1.)[ST - 1]      # taglia, testa (i cuccioli l'hanno grande), zampe
K = lambda x, y, z: V(x, y, z) * k_
TC = V(0, .190, .105)                                                                  # centro della testa
def H(x, y, z): return (TC + V(x, y, z) * TE) * k_                                     # punti della testa: relativi al suo centro
G = [('corpo', None, K(0, .150, -.02)), ('bacino', 'corpo', K(0, .150, -.06)), ('torace', 'corpo', K(0, .155, .02)), ('testa', 'torace', K(0, .175, .070)), ('muso', 'testa', H(0, -.018, .090)), ('naso', 'muso', H(0, .000, .172)), ('mascella', 'testa', H(0, -.040, .070)), ('guancia_s', 'testa', H(.060, -.030, .070)), ('orecchio_s', 'testa', H(.078, .078, .010)), ('palpebra_s', 'testa', H(.0475, .022, .0825)),
     ('braccio_s', 'torace', K(.078, .112, .070)), ('avambraccio_s', 'braccio_s', K(.082, .070, .052)), ('mano_s', 'avambraccio_s', K(.084, .024, .068)), ('coscia_s', 'bacino', K(.078, .115, -.095)), ('stinco_s', 'coscia_s', K(.092, .070, -.070)), ('piede_s', 'stinco_s', K(.092, .024, -.100)), ('coda1', 'bacino', K(0, .100, -.190)), ('cosa', 'testa', H(.004, .100, .010))] + ([('gerla', 'torace', K(0, .235, -.075))] if ST == 3 else [])
SK = Ossa(G); OC, RO, SG = H(.0475, .022, .0825), .0290 * TE * k_, unita(V(.42, .10, .90))
CREMA, CHIARO, BRUNO, SCURO, ROSA = map(tinta, ('#9c7a50', '#c4ab82', '#553620', '#26160d', '#9c5e4e')); fa.tinta = tinta
def volume():
    F = Forma(); u = lambda o, c, r, k=.02, op=1, a=None: F.uovo(o, c, V(*r) * k_, k * k_, op, a); f = lambda o, a, b, ra, rb, k=.02, op=1: F.fuso(o, a, b, ra * k_, rb * k_, k * k_, op)
    u('bacino', K(0, .150, -.085), (.122, .112, .125), .05); u('torace', K(0, .158, .000), (.120, .116, .120), .06); u('torace', K(0, .118, .050), (.088, .078, .080), .05)       # corpo a pera, petto
    t = TE; u('testa', H(0, 0, 0), (.100 * t, .092 * t, .094 * t), .05); u('guancia_s', H(.052, -.034, .052), (.046 * t, .042 * t, .046 * t), .03)                                    # testa e guance piene
    F.fuso('muso', H(0, -.020, .070), H(0, -.008, .146), (.052 * t * k_, .044 * t * k_), (.0215 * t * k_, .0185 * t * k_), .048 * k_); u('mascella', H(0, -.046, .092), (.026 * t, .015 * t, .034 * t), .02); u('testa', H(0, .030, .082), (.026 * t, .030 * t, .022 * t), .04)      # muso all'insù, mento, fronte
    u('testa', H(.0505, .023, .0875), (.027 * t, .028 * t, .020 * t), .014, -1); u('muso', H(.0, -.036, .128), (.030 * t, .0030 * t, .030 * t), .006, -1)                           # orbite, bocca
    n = unita(V(.62, .62, .20)); e = unita(V(.25, -.35, .9)); e = unita(e - n * (e @ n)); A = np.stack([np.cross(n, e), n, e]); u('orecchio_s', H(.080, .088, .012), (.031 * t, .036 * t, .014 * t), .010, 1, A); u('orecchio_s', H(.080, .090, .012) + e * .014 * t * k_, (.021 * t, .026 * t, .010 * t), .006, -1, A)                                # orecchie a cucchiaio
    f('braccio_s', K(.078, .118, .066), K(.083, .072, .054), .034, .025, .03); f('avambraccio_s', K(.083, .072, .054), K(.084, .030, .066), .025, .019, .02); u('mano_s', K(.084, .017, .076), (.021, .0175, .026), .012)
    f('coscia_s', K(.076, .118, -.092), K(.092, .072, -.074), .046, .032, .03); f('stinco_s', K(.092, .072, -.074), K(.092, .030, -.096), .030, .020, .02); u('piede_s', K(.092, .017, -.082), (.023, .0175, .034), .012)
    for z, y0 in ((.100, 'mano_s'), (-.050, 'piede_s')):
        for d in (-1, 0, 1): u(y0, K(.084 + (.008 if z < 0 else 0) + d * .0125, .0125, z - .004 * abs(d)), (.0085, .0110, .0125), .004)                                                # dita
    F.fuso('coda1', K(0, .105, -.185), K(0, .118, -.235), .020 * k_, .007 * k_, .02 * k_); return F
p_ = .0036 * k_; ASSI = (asse([(0, .17 * k_ * 1.08, p_)]), asse([(-.012, .37 * k_ * 1.06, p_)]), asse([(-.27 * k_, .33 * k_ * 1.06, p_)]))
def pezzi(cam):
    R = occhi(OC, RO, SG) + palpebra(OC, RO, SG, tinta('#8f6844')); P, F = sfera(H(0, .000, .160), V(.0175, .0145, .0125) * TE * k_, 10, 6); R.append((P, F, 'naso', 3, tinta('#2a1512')))
    c = H(.004, .108, .012); P, F = sfera(c, .0245 * TE * k_, 10, 7); R.append((P, F, 'cosa', 3, tinta('#a01616'))); a = np.arange(6) * np.pi / 3                                    # bacca con la stellina verde e il picciolo
    st = np.array([[c + (V(np.sin(x) * r, .0235 - .010 * (r > .006), np.cos(x) * r)) * TE * k_ for x in np.r_[a, a[0]]] for r in (.003, .0145)]); P, F = lamina(st); R.append((P, F, 'cosa', 7, tinta('#4f7a2c'), False)); P, F = tubo([c + V(0, .022, 0) * TE * k_, c + V(.003, .036, .002) * TE * k_, c + V(.011, .046, .003) * TE * k_], .0026 * k_, 4); R.append((P, F, 'cosa', 8, tinta('#5a4426'), False))
    if ST == 2: fazzoletto(R, cam)
    if ST == 3: fazzoletto(R, cam); gerla(R, cam)
    return R
def pesi(cam, q, o='torace'): w = np.zeros((len(q), len(SK.ossa))); w[:, SK.ix[o]] = 1; return w
def fazzoletto(R, cam):
    """Fazzoletto rosso annodato davanti: un giro attorno al collo e due punte."""
    ax = unita(V(0, .46, 1.)); c = K(0, .170, .066); u = V(1, 0, 0); v = np.cross(ax, u); an = np.linspace(0, 2 * np.pi, 21)[:-1]; RR = []
    for h, sp in ((-.017, .004), (-.008, .014), (.008, .015), (.017, .004)):
        r = []
        for x in an: d = u * np.cos(x) + v * np.sin(x); t = np.linspace(.02, .24, 111) * k_; q = c + ax * h * k_ + d * t[:, None]; i = np.where(cam(q) > 0)[0]; i = i[0] if len(i) else 110; r.append(q[i] + d * (sp + .0025 * np.sin(x * 7 + h * 200)) * k_)
        RR.append(r)
    P, F = anelli(RR, False); R.append((P, F, pesi(cam, P), 4, tinta('#8a201a'), False)); g = np.array(RR[1]); n0 = g[np.argmin(g[:, 1])]; n0 = n0 + V(0, .004, .010) * k_
    P, F = sfera(n0, V(.0135, .0115, .0100) * k_, 9, 6); R.append((P, F, 'torace', 4, tinta('#741813'), False))
    for s in (-1, 1): L = V(.026 * s, -.040, .020) * k_; w = V(.017, .004 * s, 0) * k_; G_ = [[n0 + L * t + w * z * (.35 + 1.1 * t) * (1 - .85 * gradino(.8, 1, t)) + V(0, 0, .005 * np.sin(4 * t + z)) * k_ for z in (-1, 0, 1)] for t in np.linspace(0, 1, 5)]; P, F = lamina(G_); R.append((P, F, 'torace', 4, tinta('#8a201a'), False))
CG, AG = K(0, .262, -.092), unita(V(0, 1., -.42))
def gerla(R, cam):
    """Gerla di vimini sulla schiena, con quello che ha trovato: pergamena, boccetta blu, moneta e una fogliolina."""
    u = V(1, 0, 0); v = np.cross(u, AG); a = np.arange(16) * np.pi / 8; an = lambda h, r: CG + AG * h * k_ + (np.outer(np.cos(a), u) + np.outer(np.sin(a), v)) * r * k_
    P, F = anelli([an(.082, .054), an(.088, .066), an(.080, .070), an(.060, .064), an(.020, .060), an(-.020, .052), an(-.030, .040)]); R.append((P, F, 'gerla', 5, tinta('#8c6438'), False)); P, F = anelli([an(.084, .056), an(.052, .050)]); R.append((P, F[:, ::-1], 'gerla', 5, tinta('#4a3018'), False))
    c = CG + AG * .062 * k_; ro = [c + (V(-.026, 0, 0) + AG * t + V(-.10 * (t + .02), 0, 0)) * k_ for t in (-.02, .072)]; P, F = tubo([ro[0], ro[0] * .5 + ro[1] * .5, ro[1]], .0145 * k_, 9); R.append((P, F, 'gerla', 9, tinta('#ead7a8'), False)); m = ro[0] * .42 + ro[1] * .58; d = (ro[1] - ro[0]) * .07; P, F = tubo([m - d, m + d], .0165 * k_, 9); R.append((P, F, 'gerla', 4, tinta('#8a201a'), False))
    b = c + (V(.024, 0, -.012) + AG * .018) * k_; q = lambda h, r: b + AG * h * k_ + (np.outer(np.cos(a[::2]), u) + np.outer(np.sin(a[::2]), v)) * r * k_; P, F = anelli([q(-.030, .018), q(.000, .022), q(.018, .019), q(.026, .008), q(.040, .008), q(.042, .010)]); R.append((P, F, 'gerla', 10, tinta('#2f78c8'), False)); P, F = anelli([q(.038, .0072), q(.052, .0085)]); R.append((P, F, 'gerla', 8, tinta('#9a7448'), False))
    mo = c + (V(.008, 0, .036) + AG * .024) * k_; nx = unita(V(.25, .30, 1.)); ux = unita(np.cross(V(0, 1, 0), nx)); vx = np.cross(nx, ux); z = np.arange(14) * 2 * np.pi / 14; gi = lambda h, r: mo + nx * h * k_ + (np.outer(np.cos(z), ux) + np.outer(np.sin(z), vx)) * r * k_; P, F = anelli([[mo - nx * .004 * k_] * 14, gi(-.004, .022), gi(.004, .022), gi(.0045, .017), gi(.002, .016), [mo + nx * .002 * k_] * 14], False); R.append((P, F, 'gerla', 6, tinta('#e8b23a'), False))
    for s in (-1, 1):                                                                  # cinghie: dalla gerla, sopra la spalla, fino al fazzoletto
        via = []
        for t in np.linspace(0, 1, 8): q = K(s * (.040 + .030 * np.sin(np.pi * t)), .5, -.040 + .115 * t); y = np.linspace(.42, .08, 171) * k_; pp = np.stack([0 * y + q[0], y, 0 * y + q[2]], 1); i = np.where(cam(pp) < .010 * k_)[0]; via.append(pp[i[0] if len(i) else 0] + V(0, .012, 0) * k_)
        P, F = tubo(via, .0062 * k_, 4); R.append((P, F, 'torace', 8, tinta('#6a4024'), False))
def cuore(p):
    """1 dove il muso è chiaro (a cuore, con la punta in mezzo alla fronte), 0 dove comincia il manto."""
    q = (p / k_ - TC) / TE; x = np.abs(q[:, 0]); s = q[:, 2] - (.020 + .40 * np.maximum(q[:, 1] - .015, 0) + .35 * np.exp(-(x / .020) ** 2) * np.maximum(q[:, 1] - .028, 0) - .30 * np.exp(-((x - .050) / .030) ** 2) * np.maximum(q[:, 1], 0)); return gradino(-.012, .012, s) * gradino(.110, .080, q[:, 1])
def manto(p, n=None):
    """1 dove crescono gli aculei: schiena e fianchi, dietro al cuore del muso."""
    q = p / k_; basso = gradino(.080, .110, q[:, 1] + .20 * np.minimum(q[:, 2] - .02, 0) * 0 + .012 * np.sin(q[:, 2] * 40)); r = (1 - cuore(p)) * basso * gradino(.145, .115, q[:, 2] - .25 * (q[:, 1] - .19)); h = (p / k_ - TC) / TE; r = r * gradino(.034, .046, np.linalg.norm(h - V(.080, .088, .012), axis=1)) * gradino(.026, .034, np.linalg.norm((h - V(.004, .102, .010)) * [1, .5, 1], axis=1))
    if ST > 1: r = r * gradino(.020, .030, np.abs((q - V(0, .170, .066)) @ unita(V(0, .46, 1.))))
    if ST == 3: d = p - CG; hh = d @ AG; r = r * gradino(.058, .070, np.linalg.norm(d - np.outer(hh, AG), axis=1) / k_)
    return r
def verso(p, n, w): te = sum(w[:, SK.ix[x]] for x in ('testa', 'muso', 'guancia_s', 'guancia_d', 'mascella'))[:, None]; d = V(0, -.6, -1.) * (1 - te) + (unita(p - H(0, .0, .15)) + V(0, -.2, -.2)) * te; return d
def colora(p, n, w, tp, ex, A, ao):
    N1, N2 = RUM.nuvole(p * 16 / k_, 3) - .5, RUM2.nuvole(p * 60 / k_, 2) - .5; q = (p / k_ - TC) / TE; b = lambda *a: sum(w[:, SK.ix[x + l]] for x in a for l in (('_s', '_d') if x + '_s' in SK.ix else ('',))); c = cuore(p); col = np.tile(CREMA, (len(p), 1)); col = mescola(col, CHIARO, np.clip(.15 - .9 * n[:, 1] + .5 * N1 + .35 * c, 0, 1)); col = mescola(col, BRUNO, manto(p) * .92)
    te = b('testa', 'muso', 'naso', 'mascella', 'guancia'); x = np.abs(q[:, 0]); col = mescola(col, CHIARO * 1.04, te * c * gradino(.10, .0, np.linalg.norm(q - V(0, -.03, .10), axis=1)) * .5); col = mescola(col, BRUNO, te * c * .62 * gradino(.052, .030, np.linalg.norm((np.stack([x, q[:, 1], q[:, 2]], 1) - V(.052, .024, .086)) * [1, .82, .7], axis=1)))    # ombra bruna attorno agli occhi
    col = mescola(col, BRUNO * 1.1, te * .55 * np.exp(-(x / .013) ** 2) * gradino(-.012, .004, q[:, 1]) * gradino(.05, .09, q[:, 2])); col = mescola(col, ROSA, te * .55 * gradino(.030, .008, np.linalg.norm(np.stack([x, q[:, 1], q[:, 2]], 1) - V(.074, -.026, .076), axis=1)))    # riga del naso, guance rosa
    bo = te * gradino(.0050, .0015, np.abs(q[:, 1] + .037 - .30 * np.maximum(x - .012, 0))) * gradino(.095, .105, q[:, 2]) * gradino(.030, .024, x); col = mescola(col, SCURO, bo * .9); za = gradino(.060, .030, p[:, 1] / k_ + .010 * N2) * gradino(.4, .6, b('mano', 'piede', 'stinco', 'avambraccio')); col = mescola(col, BRUNO * .95, za * .8)
    oc = b('orecchio'); n_e = n @ unita(V(.25, -.35, .9)); col = mescola(col, BRUNO * 1.15, oc * .7); col = mescola(col, ROSA, oc * gradino(.45, .85, n_e) * .9); col = col * (.70 + .54 * A[:, None]) * (1 + .20 * N2[:, None]) * (.88 + .24 * RUM2.nuvole(p * 26 / k_, 2)[:, None]); ruv = .78 - .08 * A; met = 0 * ruv; quanto = np.ones(len(p)) * (1 - .4 * te)
    k = tp >= 3; m_ = materia(p[k], n[k], tp[k], ex[k][:, :3], ao[k], .42 * k_); col[k], ruv[k], met[k] = m_; quanto[tp > 0] = 0
    k = tp == 5
    if k.any(): d = p[k] - CG; h = d @ AG / k_; an = np.arctan2(d @ np.cross(V(1, 0, 0), AG), d[:, 0]); al = (np.floor(h / .0095).astype(int) % 2) * np.pi; tr = np.abs(np.sin(an * 11 + al)) * np.abs(np.sin(h / .0095 * np.pi)); col[k] = ex[k][:, :3] * (.42 + .75 * tr ** .7)[:, None] * (1 + .25 * N2[k])[:, None]; ruv[k] = .8
    k = tp == 2; col[k] = ex[k][:, :3] * (.92 + .2 * A[k])[:, None]; quanto[k] = .4; k = tp == 1
    if k.any(): col[k] = colore_occhio(p[k], OC, SG, tinta('#a85f22'), tinta('#4a2410')); ruv[k] = .05
    return np.clip(col, 0, 1), np.clip(ruv, .05, 1), met, quanto
def rilievo(p, n, w, tp, ex):
    """Trama dei vimini, pori del naso, pieghe del fazzoletto."""
    r = (tp == 3) * .0005 * k_ * RUM2.nuvole(p * 420 / k_, 2) + (tp == 4) * .0022 * k_ * pelo_steso(p, np.tile(V(0, .8, .6), (len(p), 1)), 55. / k_, .05 * k_, 7); k = tp == 5
    if k.any(): d = p[k] - CG; h = d @ AG / k_; an = np.arctan2(d @ np.cross(V(1, 0, 0), AG), d[:, 0]); r[k] = .0034 * k_ * (np.abs(np.sin(an * 11 + (np.floor(h / .0095).astype(int) % 2) * np.pi)) * np.abs(np.sin(h / .0095 * np.pi))) ** .7
    return r
PELO = (620. / k_, .022 * k_, .0011 * k_)
def zone(c, n, o):
    b = o[:-2] if o[-2:] in ('_s', '_d') else o
    if b == 'orecchio': return 30 + (n @ unita(V(.25, -.35, .9)) > .1)
    if b in ('testa', 'muso', 'mascella', 'guancia', 'palpebra', 'naso'): return 10
    if b in ('braccio', 'avambraccio', 'mano') and c[1] < .085 * k_: return 20 + (c[0] > .083 * k_)
    if b in ('coscia', 'stinco', 'piede') and c[1] < .085 * k_: return 22 + (c[0] > .092 * k_)
    return 0 if n[1] > -.45 else 1
TRIANGOLI = 1150; LENTI = [(H(0, .0, .06), 1.7, .17 * k_)]; SIGMA = {x: v * k_ for x, v in {'': .020, 'testa': .022, 'muso': .012, 'naso': .004, 'mascella': .008, 'orecchio': .004, 'guancia': .016, 'mano': .007, 'piede': .007, 'avambraccio': .010, 'stinco': .010, 'braccio': .016, 'coscia': .020, 'coda1': .010, 'torace': .035, 'bacino': .035}.items()}
def chiome(cam, P, T, W, livello):
    """Aculei: tre passate (corti e fitti sulla fronte, lunghi sulla schiena) e i ciuffi crema delle guance, del petto e della coda."""
    q = lambda p: (p / k_ - TC) / TE; ORO = tinta('#94743c') if ST == 3 else tinta('#968057'); n1 = (200, 90, 36)[livello]; gr = (1., 1.45, 2.3)[livello]; p, n, w = semina(cam, P, T, W, lambda a, b: manto(a), 260); p, n, w = p[:n1], n[:n1], w[:n1]; te = gradino(.02, .09, p[:, 2] / k_); L = (.060, .066, .072)[ST - 1] * k_ * (1 - .42 * te) * (.80 + .35 * gradino(.12, .25, p[:, 1] / k_)); d = unita(n * (.62 + .25 * te[:, None]) + unita(V(0, .20, -1.) + V(0, -.5, 0) * (1 - np.abs(n[:, 1:2]))) * .78)
    def col(a, k): v = (RUM.nuvole(a * 40 / k_, 2) - .5)[:, None]; return (np.tile(SCURO, (len(a), 1)) if k == 0 else mescola(np.tile(BRUNO * 1.12, (len(a), 1)), tinta('#7a5530'), np.clip(.35 + 2 * v[:, 0], 0, 1)) if k == 1 else np.tile(ORO, (len(a), 1)) * (1 + .3 * v)) ** 2.2
    R = [punte(p, n, w, d, L, (.0112, .0118, .0128)[ST - 1] * k_ * gr, col, .75, .04, .50, 5, .5, .10)]
    if livello < 2:                                                                    # pelo morbido: orlo del cuore, guance, petto
        def dove(a, b): h = q(a); return gradino(.046, .020, np.linalg.norm(np.stack([np.abs(h[:, 0]), h[:, 1], h[:, 2]], 1) - V(.088, -.036, .018), axis=1)) + gradino(.045, .02, np.linalg.norm(a / k_ - V(.02, .070, .085), axis=1)) * .5
        m = (26, 12)[livello]; p, n, w = semina(cam, P, T, W, dove, 26, 9); p, n, w = p[:m], n[:m], w[:m]; d = unita(n * .30 + unita(p - H(0, -.01, .12)) * .6 + V(0, -.55, -.35)); R.append(punte(p, n, w, d, .024 * k_ * TE, .0082 * k_ * gr, lambda a, k: np.tile((CREMA * .95, CREMA * 1.05, CHIARO * 1.05)[k], (len(a), 1)) ** 2.2, .45, .12, .75, 7, .5, .14))
    return somma(R)
CAR = dict(palpebra=1.45, h=.150 * k_ * ZA, coda=.6, orecchie=.9, passo=(.165 * k_, .50), corsa=(.62 * k_, .34), dondola=1.5, schiena=.5, china=.60)
def mosse(D, sk, car):
    """La sua: per attaccare si chiude a palla e rotola addosso, aculei in fuori."""
    S, ar, TA = moti.S, moti.arco, moti.TAU; HH = car['h']
    def attacca(P, x, s):
        pa = ar(x, .06, .18, .62, .74); av = ar(x, .14, .44, .56, .88); al = ar(x, .10, .26, .30, .44) * .55 + ar(x, .44, .52, .54, .64) * .30; g = TA * 2 * S(.12, .60, x); P.avanza = av * HH * 3.4; P.t('corpo', 0, HH * (al - .10 * pa), 0).r('corpo', g).c('corpo', 1 + .02 * pa, 1 + .02 * pa, 1 - .10 * pa); P.r('testa', 1.05 * pa).r('torace', .45 * pa).r('bacino', -.55 * pa).r('orecchio', -.9 * pa); P.occhi(pa); P.r('corpo', -.30 * ar(x, .02, .07, .08, .12) + .25 * ar(x, .72, .80, .84, .95)); P.r('testa', .25 * moti.onda(x, 5) * ar(x, .76, .82, .90, .99)); P.r('mascella', .3 * ar(x, .74, .80, .86, .95))
        for z in ('as', 'ad'): P.piede(z, .02 * pa * k_, HH * (.42 * pa + al * (1 - pa)), .8 * pa)
        for z in ('ps', 'pd'): P.piede(z, .06 * pa * k_, HH * (.42 * pa + al * (1 - pa)), -.6 * pa)
    D['attacca'] = (.95, 0, attacca)
VISTE = [(tuple(K(*o)), tuple(K(*m)), 60) for o, m in (((.62, .42, 1.15), (0, .185, 0)), ((1.3, .35, .0), (0, .17, .0)), ((0, .30, 1.30), (0, .19, 0)), ((-.75, .55, -1.0), (0, .18, -.02)), ((.32, .34, .72), (0, .20, .08)), ((.1, 1.2, .5), (0, .18, 0)))]
if __name__ == '__main__': crea(M, 'riccio')
