"""Le gambe dei colpi (29/12/2026). Busto, braccia e ferro restano quelli dell'animatore; i piedi no: sul posto, senza la sua strada, scivolavano rasoterra anche di mezzo metro e il corpo sembrava senza peso.
Qui ogni piede o regge, e allora non si muove, o fa un passo vero: si alza, passa, tocca appena prima del colpo. Il bacino va scritto a mano: si carica su una gamba, scende, parte verso l'altra, frena e si rialza.
    piante = dict(l=[(da, a, x, avanti, giro)…], r=[…], bacino=[(quando, x, avanti, giu)…])
quando, da, a: frazioni della durata. x: metri verso sinistra; avanti: metri davanti al centro; giro: gradi oltre a come il piede sta in guardia; dritto: 0..1, quanto il ginocchio punta avanti mentre il piede è in aria. giu: metri sotto (o sopra) l'altezza della guardia.
La prima riga del bacino e il posto di partenza dei piedi li dà la mossa prima. Nella coda si torna in guardia un piede per volta. Il tallone di chi resta indietro si alza da solo quanto serve: è la gamba che spinge."""
import math
import numpy as np
from scheletro import V, norm, rz, asse, liscio, curva, sfuma
VIC = .012      # sotto questa distanza un piede non fa un passo per tornare al suo posto
def alterna(dur, piedi, n, bac, dopo=None, prima=None, av=.50, dietro=-.04, tocca=.35, via=.55, resta=None, largo=None, poi=None, x=dict(l=.16, r=-.18), stacca=(.87, .87), giu=None):
    """Le gambe di un colpo dentro una serie in cui a ogni colpo cambia la gamba avanti. dur: secondi dei colpi; piedi: chi sta avanti nei dispari e chi nei pari; prima, dopo: i colpi vicini (il volo cominciato in uno finisce nell'altro);
    resta: dove si raccoglie il piede davanti se la serie si chiude qui e riparte dal primo. bac è scritto per il piede sinistro avanti, per l'altro si specchia da solo."""
    # stacca: quando si alza il piede che va avanti (contato nel colpo prima) in questo colpo e nel seguente; giu: quando tocca quello del colpo seguente, se non e' come in questo
    # largo: quanto di lato posa il piede che va avanti (poi: quello del colpo dopo). Da dietro un affondo dritto non si vede, uno di sbieco si' (30/12, revisore)
    a, b = piedi if n % 2 else piedi[::-1]; giro = dict(l=-14, r=-20); avanti = dict(l=-8, r=0); D = lambda k: dur[f'attacco{k}']; r = {a: [((stacca[0] - 1) * D(prima) / D(n) if prima else .06, tocca, x[a] if largo is None else (largo if a == 'l' else -largo), av, avanti[a])], b: []}
    if resta is not None: r[a].append((.62, .94, x[a], resta, 0))
    elif dopo: r[a].append((via, via + .32, x[a], dietro, giro[a])); r[b].append((stacca[1], 1 + (tocca if giu is None else giu) * D(dopo) / D(n), x[b] if poi is None else (poi if b == 'l' else -poi), av, avanti[b]))
    k = 1 if a == 'l' else -1; return dict(stringe=.05, bacino=[(u, k * v, z, y) for u, v, z, y in bac], **r)
def tappe(s, l):
    """i passi di un piede in secondi: (da, a, dove, giro), coda compresa"""
    c = s.piante; d, k = s.durata, s.coda; R = [(u0 * d, u1 * d, V(x, -z, 0), float(g[0]) if g else 0.) for u0, u1, x, z, *g in c.get(l, ())]; return [r for r in R if r[0] < s.tot]
def pianifica(s, P, B, t, st):
    c = s.piante; d, k, n = s.durata, s.coda, len(t); fine = s.fine; inizio = s.inizio or fine; s.passo_, s.volo_ = {}, {}
    ferma = lambda l: tappe(s, l)[-1][2] if tappe(s, l) else V(*inizio['p' + l][:2], 0)
    manca = {l: float(np.linalg.norm((ferma(l) - V(*fine['p' + l][:2], 0))[:2])) for l in 'lr'}; tornano = [l for l in c.get('torna', 'lr') if manca[l] > VIC or abs((tappe(s, l) or [(0, 0, 0, (inizio.get('g' + l, 0.)))])[-1][3]) > 1]
    volano = [l for l in 'lr' if tappe(s, l) and tappe(s, l)[-1][1] > d + .01]; tornano.sort(key=lambda l: l not in volano)      # chi è già in aria torna per primo
    finestre = {tornano[0]: (.03, .50), tornano[1]: (.46, .96)} if len(tornano) == 2 else {l: (.10, .66) for l in tornano}
    for l in 'lr':
        z0 = float(fine['p' + l][2]); st0 = inizio.get('volo_' + l); q = V(*inizio['p' + l][:2], 0); gi = float(inizio.get('g' + l, 0.)); X = np.zeros((n, 3)); G = np.full(n, gi); A = np.zeros(n); U = np.zeros(n); X[:] = q; casa = V(*fine['p' + l][:2], 0); T = tappe(s, l); fd = int(round(d * s.fps)); stringe = c.get('stringe', 0.) * (1 if l == 'r' else -1)      # stringe: il piede che passa davanti all'altro gli va vicino (metri), non gira al largo
        def vola(i0, b, m, g1, stato, alza=0.):      # il piede già in aria va dove deve partendo dalla velocità che ha
            nonlocal q, gi
            i1 = int(round(b * s.fps)); k_ = np.arange(i0, n); u = np.clip((k_ - i0) / max(1, i1 - i0), 0, 1); D_ = (i1 - i0) / s.fps; Y = np.array([*m[:2], 0., 0., g1]); x0, v0, a0 = stato
            c3, c4, c5 = 10 * (Y - x0) - 6 * v0 * D_ - 1.5 * a0 * D_ ** 2, -15 * (Y - x0) + 8 * v0 * D_ + 1.5 * a0 * D_ ** 2, 6 * (Y - x0) - 3 * v0 * D_ - .5 * a0 * D_ ** 2; w = u[:, None]; R = x0 + v0 * D_ * w + .5 * a0 * D_ ** 2 * w ** 2 + c3 * w ** 3 + c4 * w ** 4 + c5 * w ** 5
            X[k_, :2] = R[:, :2]; X[k_, 2] = np.maximum(0, R[:, 2]) + alza * np.sin(np.pi * u) ** 2; A[k_] = R[:, 3] - 9 * np.sin(np.pi * np.clip((u - .5) / .5, 0, 1)); G[k_] = R[:, 4]; U[k_] = np.where(u < 1, np.sin(np.pi * np.clip(.3 + .7 * u, 0, 1)), 0); q, gi = V(*m[:2], 0), g1
        def passo_(a, b, m, g1):
            nonlocal q, gi
            u = np.clip((t - a) / (b - a), 0, 1); w = t >= a; e = u ** 3 * (10 - 15 * u + 6 * u * u); L = float(np.linalg.norm(m - q)); X[w] = (q + (m - q) * e[:, None])[w]; X[w, 0] += (stringe * np.sin(np.pi * u) ** 2)[w] if L > .5 else 0.; G[w] = (gi + (g1 - gi) * e)[w]; X[w, 2] = (min(.13, .035 + .13 * L) * np.sin(np.pi * u) ** 1.25 * (1 - .25 * u))[w]
            f = min(1, .35 + L / .5) * np.interp(u, [0, .12, .30, .62, .84, 1], [0, 20, 30, 2, -11, 0]); A[w] = np.where((u > 0) & (u < 1), sfuma(f[:, None], 1.)[:, 0], 0)[w]; U[w] = np.where((u > 0) & (u < 1), np.sin(np.pi * u) ** .5, 0)[w]; q, gi = m, g1
        def stato(i): Z = np.c_[X[:, :3], A, G]; return Z[i].copy(), (Z[i + 1] - Z[i - 1]) / 2 * s.fps, (Z[i + 1] - 2 * Z[i] + Z[i - 1]) * s.fps ** 2
        volo = None
        for a, b, m, g1 in T:
            if a < 0 and st0 is not None: vola(0, b, m, g1, st0)
            else: passo_(a, b, m, g1)
            if b > d + .01: volo = stato(fd)
        s.volo_[l] = volo
        if volo is not None: x_ = X[fd].copy(); vola(fd, d + k * .50, casa, 0., volo, .06 * min(1., float(np.linalg.norm((casa - x_)[:2])) / .35))
        elif l in finestre: passo_(d + k * finestre[l][0], d + k * finestre[l][1], casa, 0.)
        X[:, 2] += z0; P[l][:] = X; s.passo_[l] = (G, A, U)
    bi, bf = inizio['b'], fine['b']; K = [(0., bi[0], -bi[1], bi[2] - bf[2]), *[(u * d, x, z, y) for u, x, z, y in c['bacino']]]; x1, z1, y1 = K[-1][1:]
    lato = lambda l: float(P[l][int(round((d + k * .3) * s.fps)), 0])      # tornando in guardia il peso sta sul piede che resta giù
    w = (.30 * lato('r' if tornano[0] == 'l' else 'l') if tornano else 0.); fz = -bf[1]
    K += [(d + k * .30, x1 * .5 + w * .5, z1 * .55 + fz * .45, y1 * .75), (d + k * .66, bf[0] - (w * .35 if len(tornano) == 2 else 0), z1 * .10 + fz * .90, y1 * .28 - .006), (d + k * .97, bf[0], fz, 0.)] if k > .05 else []
    Y = curva([r[0] for r in K], [[r[1], -r[2], bf[2] + r[3]] for r in K], t); B[:] = sfuma(Y, .016 * s.fps); B[0] = Y[0]
    B[:, 1] += st
    for l in 'lr': P[l][:, 1] += st
def piede(s, sk, l, i, a, s0):
    """la suola: piatta quando regge, il tallone che si stacca quando il corpo è andato avanti, la punta che si alza prima di toccare. Restituisce piede, punta e dove guarda il ginocchio"""
    H = sk.H; n3, n4 = 'foot_' + l, 'ball_' + l; b0 = H(n4) - H(n3); G, A, U = s.passo_[l]; Z = rz(math.radians(G[i])); g_ = (s.vera_g or s.guardia).D; F0, T0 = Z @ g_[n3], Z @ g_[n4]; d = F0 @ b0; d = norm(V(d[0], d[1], 0)); ax = norm(np.cross(V(0, 0, 1), d)); L = sk.gamba * .962
    def prova(g): F = asse(ax, math.radians(g)) @ F0; return F, s0 - F @ b0
    lo = hi = float(A[i])
    if np.linalg.norm(prova(lo)[1] - a) > L:
        hi = 62.
        for _ in range(16): m = (lo + hi) / 2; lo, hi = (m, hi) if np.linalg.norm(prova(m)[1] - a) > L else (lo, m)
    F, _ = prova(hi); T = asse(ax, math.radians(hi if hi < 0 else hi * .45 * U[i])) @ T0
    fuori = V(1 if l == 'l' else -1, 0, 0); v = U[i] * s.piante.get('dritto', 0.); return F, T, norm(d * (1 - v) + V(0, -1, 0) * v) + fuori * .16 * (1 - v)      # dritto: in aria il ginocchio passa in avanti, sopra la punta; da solo seguiva il piede girato in fuori e la gamba si apriva
