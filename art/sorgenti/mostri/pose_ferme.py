"""Come stanno fermi i nemici umani: non più tutti nella stessa posa. Sopra il respiro delle nostre mosse si posano gesti veri (peso su una gamba, mano sul fianco,
arma sulla spalla, schiena che si stira, sguardo che cerca), ognuno a catena e in ritardo. I piedi restano dove sono: le gambe si piegano per raggiungerli."""
import numpy as np
from forma import V, unita, gradino
def giro(v, a): v = unita(np.asarray(v, float)); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def minima(a, b): a, b = unita(np.array(a, float)), unita(np.array(b, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / max(1 + c, 1e-6)
def arco_(a, b, k): t = np.arccos(np.clip(a @ b, -1, 1)); return a if t < 1e-5 else unita(a * np.sin((1 - k) * t) + b * np.sin(k * t))
def verso_(A, B, k):
    """Dalla rotazione A alla B di una parte k."""
    R = A.T @ B; c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c); w = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); return A @ giro(w, a * k) if np.linalg.norm(w) > 1e-6 else A
# ogni gesto: (inizio, fine, che cosa, quanto). peso: +1 sulla gamba sinistra, -1 sulla destra. fianco = pugno sinistro sul fianco, spalla = arma appoggiata alla spalla, giu = arma lasciata andare lungo la gamba, ritta = arma tenuta dritta davanti a sé (fiocina, torcia, spadone)
# stira = spalle indietro e petto aperto, curva = si china a guardare meglio. sguardo: (secondo, gradi di lato, gradi in su)
GESTI = {
 'predone': dict(lungo=20.0, gesti=[(1.6, 6.8, 'peso', -1), (2.2, 6.6, 'fianco', 1), (2.0, 7.2, 'giu', .7), (8.2, 13.6, 'peso', 1), (8.0, 14.0, 'spalla', 1), (14.8, 17.8, 'peso', -.6), (15.0, 17.4, 'curva', 1), (14.6, 18.2, 'giu', .8)],
   sguardo=[(1.4, 0, 0), (2.6, -28, 2), (4.0, -24, 0), (4.8, 30, 4), (6.4, 26, 2), (7.6, 0, 0), (9.2, 16, 10), (10.6, 18, 8), (11.4, -34, 0), (13.0, -30, -3), (14.4, 0, 0), (15.6, 24, -8), (16.9, -14, -6), (18.0, 0, 0)]),
 'predone~b': dict(lungo=21.0, gesti=[(1.2, 4.8, 'curva', 1), (1.3, 19.6, 'ritta', 1), (4.6, 10.2, 'peso', 1), (5.4, 10.0, 'fianco', 1), (10.8, 13.2, 'stira', 1), (13.6, 18.6, 'peso', -1), (14.6, 18.4, 'fianco', .92)],
   sguardo=[(1.2, 0, 0), (2.2, 32, -4), (3.4, 28, -6), (4.4, -26, 0), (5.6, -20, 2), (7.2, 12, 6), (8.4, 34, 2), (9.8, 6, 0), (11.8, -6, 16), (13.0, 0, 6), (14.8, -36, 0), (16.6, -30, 2), (17.6, 14, -2), (18.8, 0, 0)]),
 'predona': dict(lungo=18.0, gesti=[(1.4, 7.4, 'peso', 1), (2.0, 7.0, 'fianco', 1), (1.6, 7.6, 'giu', .8), (8.6, 11.0, 'stira', .8), (11.4, 15.6, 'peso', -1), (11.6, 15.4, 'curva', .6), (8.4, 15.8, 'giu', .9)],
   sguardo=[(1.4, 0, 0), (2.8, 26, 4), (4.4, 22, 2), (5.4, -30, 0), (7.0, -24, -2), (8.4, 0, 0), (9.8, 6, 10), (11.8, 34, -4), (13.4, 28, -4), (14.6, -20, 0), (15.8, 0, 0)]),
 'bruto': dict(lungo=20.5, gesti=[(1.6, 8.4, 'peso', -1), (1.4, 8.8, 'spalla', 1), (3.6, 7.8, 'fianco', 1), (9.6, 12.0, 'stira', 1), (12.4, 17.6, 'peso', 1), (12.6, 16.0, 'curva', .8), (9.4, 18.0, 'giu', .8)],
   sguardo=[(1.6, 0, 0), (3.2, 22, 2), (5.0, 18, 0), (6.4, -28, 2), (8.0, -22, 0), (9.4, 0, 0), (10.8, 4, 12), (12.4, -4, 2), (13.8, 28, -8), (15.4, -20, -8), (17.4, 0, 0)]),
 'bruto~b': dict(lungo=21.5, gesti=[(1.4, 6.6, 'peso', 1), (1.8, 6.4, 'fianco', 1), (1.4, 7.0, 'giu', 1), (7.4, 9.8, 'curva', 1), (10.6, 17.8, 'peso', -1), (10.2, 18.4, 'spalla', 1), (14.2, 16.4, 'stira', .5)],
   sguardo=[(1.4, 0, 0), (2.8, -26, 0), (4.6, -20, 2), (5.8, 24, 0), (7.6, 14, -10), (9.4, -22, -8), (10.8, 0, 0), (12.6, 28, 6), (14.6, 20, 12), (16.6, -24, 2), (18.4, 0, 0)]),
 'gobbo': dict(lungo=18.5, gesti=[(1.4, 6.6, 'peso', 1), (1.4, 7.0, 'giu', .8), (7.6, 10.2, 'stira', .7), (10.8, 15.8, 'peso', -1), (11.4, 15.6, 'fianco', 1), (10.6, 16.0, 'giu', .7)],
   sguardo=[(1.4, 0, 0), (2.4, 30, 0), (3.6, 26, 4), (4.4, -30, 0), (6.4, -26, -2), (8.6, 4, 10), (10.6, 0, 0), (11.8, -22, 4), (13.4, 28, 0), (15.6, 0, 0)])}
# arma in spalla: dove passa l'asta (dal giunto della spalla: verso il collo, in su, in avanti), da che parte va la testa dell'arma, quanta asta c'è fra pugno e spalla, secondi per salire e per scendere, gradi di rimbalzo
SPALLA = {'bruto': dict(tocca=(.070, .100, -.020), verso=(.03, .42, -.90), asta=.40, su=1.55, giu=1.35, molla=3.2), 'bruto~b': dict(tocca=(.052, .186, -.020), verso=(.0, .40, -.90), asta=.42, su=1.65, giu=1.4, molla=3.2),
 'predone': dict(tocca=(.020, .165, -.020), verso=(-.02, .46, -.88), asta=.17, su=1.2, giu=1.1, molla=2.)}
SALE, SCENDE = .95, .85      # secondi per prendere e per lasciare una posa
def busta(T, a, b, r=0.): return gradino(a + r, a + r + SALE, T) * (1 - gradino(b + r - SCENDE, b + r, T))
def curva_(T, K, c, r=0.):
    """Lo sguardo salta e poi sta: gli occhi arrivano prima, la testa frena."""
    y = np.zeros(len(T)) + K[0][c]
    for (t0, *_), k1, k0 in zip(K[1:], K[1:], K[:-1]): d = min(.62, (t0 - k0[0]) * .8); y = y + (k1[c] - k0[c]) * gradino(t0 - d + r, t0 + r, T)
    return y
def in_posa(u, J, ch, T, D, rel, CATENA, PADRE, salda, lama):
    """T, D (giri nel mondo), rel (strada del bacino): la base col respiro, già lunga giusta. salda = [(da, a)] secondi in cui la base cambia posa e i piedi fanno un passo."""
    P_ = GESTI[ch]; n = len(T); D = {o: d.copy() for o, d in D.items()}; rel = rel.copy(); w = {k: np.zeros(n) for k in ('peso', 'fianco', 'spalla', 'giu', 'ritta', 'stira', 'curva')}; tardi = {k: v.copy() for k, v in w.items()}; e_ = lambda v, M: np.einsum('nij,j->ni', M, v)
    sp_ = SPALLA.get(ch); molleggio = np.zeros(n)
    for a, b, k, q in P_['gesti']:
        if k == 'spalla':      # l'arma pesa: sale piano, cade sulla spalla, rimbalza appena e si assesta
            w[k] += q * gradino(a, a + sp_['su'], T) * (1 - gradino(b - sp_['giu'], b, T)); x = np.clip(T - a - sp_['su'] * .93, 0, None); molleggio += np.exp(-x / .20) * np.sin(np.pi * np.minimum(x / .34, 3)) ** 2 * 1.9; continue
        w[k] += q * busta(T, a, b); tardi[k] += q * busta(T, a, b, .16)
    # dove stanno i piedi nella base; nel cambio di posa ognuno fa il suo passo, uno alla volta
    def giunture(D, rel):
        X = {'bacino': J['bacino'] + rel}
        for o in CATENA[1:-3]: X[o] = X[PADRE[o]] + np.einsum('nij,j->ni', D[PADRE[o]], J[o] - J[PADRE[o]])
        return X
    X0 = giunture(D, rel); piede, pianta = {}, {}
    for l in ('_s', '_d'):
        p, M = X0['piede' + l].copy(), D['piede' + l].copy()
        for a, b in salda:
            i, j = np.searchsorted(T, a), min(np.searchsorted(T, b), n - 1); k = np.clip((T[i:j + 1] - T[i]) / (T[j] - T[i]), 0, 1); k = gradino(*((.04, .50) if (l == '_s') == (a < T[-1] / 2) else (.48, .96)), k); p[i:j + 1] = X0['piede' + l][i] * (1 - k)[:, None] + X0['piede' + l][j] * k[:, None]; p[i:j + 1, 1] += .055 * np.sin(np.pi * k); M[i:j + 1] = np.stack([verso_(D['piede' + l][i], D['piede' + l][j], x) for x in k])
        piede[l], pianta[l] = p, M
    # il peso: il bacino va sopra il piede che regge e si inclina, il busto si piega dall'altra parte per tenere l'equilibrio
    alto = np.linalg.norm(J['femore_s'] - J['tibia_s']) + np.linalg.norm(J['tibia_s'] - J['piede_s']); s = np.sign(J['femore_s'][0]); destra = unita(np.einsum('nij,j->ni', D['bacino'], V(1, 0, 0)) * V(1, 0, 1)); avanti = np.cross(destra, V(0, 1, 0)); y_ = np.arange(n)
    mezzo = (piede['_s'] + piede['_d']) / 2; pw = np.clip(w['peso'], -1, 1); meta = np.where(pw[:, None] > 0, piede['_s'], piede['_d']); b0 = J['bacino'] + rel; sotto = (meta - b0) * V(1, 0, 1) * .80; m_ = np.linalg.norm(sotto, axis=1, keepdims=True); sotto *= np.minimum(1, .17 * alto / np.maximum(m_, 1e-6)); rel = rel + sotto * np.abs(pw)[:, None]
    drit = gradino(0, 1, np.abs(pw)); rel[:, 1] += .010 * alto * drit - .020 * alto * np.clip(w['curva'], 0, 1)
    roll = -s * pw * np.radians(10); tr = -s * tardi['peso'] * np.radians(8.5); cu = np.radians(17) * w['curva'] - np.radians(8) * w['stira']; cu2 = np.radians(17) * tardi['curva'] - np.radians(8) * tardi['stira']; av_, de_ = avanti, destra
    sg, su, sg2, sg3 = (np.radians(curva_(T, P_['sguardo'], c, r)) for c, r in ((1, 0), (2, 0), (1, .14), (1, .24))); sale = s * np.radians(1)      # la testa parte, collo e busto la seguono
    molla = np.radians(1.2) * np.sin(2 * np.pi * T / 3.1) + np.radians(.7) * np.sin(2 * np.pi * T / 4.7 + 1); molla = molla * gradino(1.0, 2.2, T) * (1 - gradino(T[-1] - 2.2, T[-1] - 1.0, T))
    for i in range(n):
        A = lambda o, M: D[o].__setitem__(i, M @ D[o][i]); yb = giro(V(0, 1, 0), sg3[i] * .10); rb = yb @ giro(av_[i], -roll[i] + molla[i] * .4); A('bacino', rb)
        for o, kr, kc, ky in (('lombi', .2, .45, .18), ('dorso', .7, .8, .30), ('torace', 1., 1., .40)): A(o, giro(V(0, 1, 0), sg3[i] * ky * .8) @ giro(av_[i], (tr[i] * kr - roll[i] * (1 - kr) * .6) + molla[i] * kr) @ giro(de_[i], (cu[i] if kc < 1 else cu2[i]) * kc))
        T_ = giro(V(0, 1, 0), sg3[i] * .32) @ giro(av_[i], tr[i] + molla[i]) @ giro(de_[i], cu2[i])
        for l in ('_s', '_d'):
            ls = np.sign(J['omero' + l][0]); sp = giro(av_[i], ls * np.radians(5.) * w['stira'][i]) @ giro(V(0, 1, 0), -ls * np.radians(9.) * -w['stira'][i]); A('clavicola' + l, sp @ T_)
            for o in ('omero', 'avambraccio', 'mano'): A(o + l, giro(V(0, 1, 0), sg3[i] * .32) @ giro(av_[i], tr[i] * .55) @ giro(de_[i], cu2[i] * .25 + np.radians(9) * w['stira'][i]))
        A('collo', giro(V(0, 1, 0), sg2[i] * .52) @ giro(av_[i], tr[i] * .3) @ giro(de_[i], cu2[i] * .35 - su[i] * .4)); A('testa', giro(V(0, 1, 0), sg[i]) @ giro(av_[i], -tr[i] * .45 + sg[i] * .06) @ giro(de_[i], -su[i] + cu2[i] * .1))
    # braccio destro: lasciato giù oppure con l'arma in spalla
    f_ = np.sign(J['omero_d'][0]); uo, ua = unita(J['avambraccio_d'] - J['omero_d']), unita(J['mano_d'] - J['avambraccio_d']); te = lambda a, b: (lambda a, b: np.stack([a, b, np.cross(a, b)], 1))(unita(a), unita(b - unita(a) * (b @ unita(a))))
    g1, g2 = unita(V(.22 * f_, -1, -.06)), unita(V(.10 * f_, -.95, .30)); Og = minima(uo, g1); Ag = minima(Og @ ua, g2) @ Og; Mg = minima(Ag @ lama, unita(V(.30 * f_, -.62, .72))) @ Ag; Mg = verso_(Ag, Mg, .8)
    r1, r2, r3 = unita(V(.30 * f_, -.93, .10)), unita(V(.16 * f_, -.10, .98)), unita(V(.16 * f_, .97, .16)); Or = minima(uo, r1); Ar = te(r2, r3) @ te(ua, lama).T; Mr = minima(Ar @ lama, r3) @ Ar
    for i in range(n):
        B = D['torace'][i]
        for k, tre in ((w['giu'][i], (Og, Ag, Mg)), (w['ritta'][i], (Or, Ar, Mr))):
            if k > 0:
                for o, M, r_ in zip(('omero_d', 'avambraccio_d', 'mano_d'), tre, (1., 1., 1.)): D[o][i] = verso_(D[o][i], B @ M, min(1, k * r_))
        if w['giu'][i] + w['ritta'][i] > 0 and w['fianco'][i] < 1:      # anche l'altro braccio scende sciolto
            q = min(1, w['giu'][i] + w['ritta'][i]) * .55 * (1 - w['fianco'][i]); So = V(-1, 1, 1)
            for o, M in (('omero_s', giro(V(0, 0, 1), 0) @ minima(unita(J['avambraccio_s'] - J['omero_s']), g1 * So)), ('avambraccio_s', None)):
                M = M if M is not None else minima(unita(J['mano_s'] - J['avambraccio_s']), g2 * So); D[o][i] = verso_(D[o][i], B @ M, q)
            D['mano_s'][i] = verso_(D['mano_s'][i], D['avambraccio_s'][i], q * .8)
    if w['spalla'].max() > 0:      # l'asta si posa davvero sulla spalla, fra collo e spallaccio: il pugno sta davanti e più in basso, il gomito cade giù, la testa dell'arma pende dietro. Per chi ha la destra vuota è la mano sulla cinghia della faretra
        X = giunture(D, rel); l1, l2 = np.linalg.norm(J['avambraccio_d'] - J['omero_d']), np.linalg.norm(J['mano_d'] - J['avambraccio_d']); d3 = unita(V(*sp_['verso']) * V(-f_, 1, 1)); C_ = J['omero_d'] + V(*sp_['tocca']) * V(-f_, 1, 1); pugno = J['arma'] - J['mano_d']; largo = l1 / .29
        giroasse = lambda R, x: 2 * np.arctan2(V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]) @ x, 1 + np.trace(R)); fi = to = None      # quanto si gira attorno a un asse, seguito nel tempo perché la mano non faccia mai un giro di colpo
        def porta(R, A):      # la mano segue l'asta lungo la strada, senza torcersi
            for a, b in zip(A[:-1], A[1:]): R = minima(a, b) @ R
            return R
        for i in range(n):
            k = min(1., w['spalla'][i])
            if k <= 0: fi = to = None; continue
            B = D['torace'][i]; H0 = D['mano_d'][i]; S = X['omero_d'][i]; a_ = B @ giro(V(1, 0, 0), np.radians(sp_['molla']) * molleggio[i]) @ d3; p0, a0 = X['mano_d'][i] + H0 @ pugno, H0 @ lama; p2 = X['torace'][i] + B @ (C_ - J['torace']) - a_ * sp_['asta']; h = gradino(.10, 1., k)      # prima il pugno, poi la testa dell'arma che gli gira sopra
            p1, a1 = S + B @ V(.40 * f_, -.10, .40) * largo, B @ unita(V(.30 * f_, 1, .25)); P = p0 * (1 - k) ** 2 + 2 * k * (1 - k) * p1 + p2 * k * k; via = [arco_(arco_(a0, a1, q), arco_(a1, a_, q), q) for q in np.linspace(0, h, 9)]; via2 = [arco_(arco_(a0, a1, q), arco_(a1, a_, q), q) for q in np.linspace(1, h, 9)]; a = via[-1]; E0 = X['avambraccio_d'][i] - S; fu = B @ unita(V(.42 * f_, -.88, -.05))
            def braccio(P, H, k):
                Wd = P - H @ pugno - S; L = np.clip(np.linalg.norm(Wd), .3 * l1, .995 * (l1 + l2)); d = unita(Wd); po = unita(E0 - d * (E0 @ d)) * (1 - k) + unita(fu - d * (fu @ d)) * k; po = unita(po - d * (po @ d)); ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); G = d * l1 * ca + po * l1 * np.sqrt(max(0, 1 - ca * ca)); return G, unita(d * L - G)
            H1 = B
            for _ in range(5): av = braccio(p2, H1, 1.)[1]; A1 = te(av, a_) @ te(ua, lama).T; H1 = minima(A1 @ lama, a_) @ A1      # come sta la mano ad arma posata: il polso si piega il meno possibile
            Ha, Hb = porta(H0, via), porta(H1, via2); q = giroasse(Hb @ Ha.T, a); fi = q if fi is None else fi + (q - fi + np.pi) % (2 * np.pi) - np.pi; H = giro(a, fi * gradino(0, 1, k)) @ Ha
            G, av = braccio(P, H, k); D['omero_d'][i] = minima(E0, G) @ D['omero_d'][i]; Aa = minima(D['avambraccio_d'][i] @ ua, av) @ D['avambraccio_d'][i]; q = giroasse(H @ Aa.T, av); to = q if to is None else to + (q - to + np.pi) % (2 * np.pi) - np.pi; D['avambraccio_d'][i] = giro(av, to * .5 * k) @ Aa; D['mano_d'][i] = H
    # pugno sinistro sul fianco: il punto è sulla pelle all'altezza della vita, il gomito va in fuori e indietro
    X = giunture(D, rel); s_ = np.sign(J['omero_s'][0]); yv = J['lombi'][1] + .035 * alto; dom = u.W.argmax(1); bus = np.isin(dom, [CATENA.index(o) for o in ('bacino', 'lombi', 'dorso', 'torace', 'femore_s')]); g = bus & (np.abs(u.v[:, 1] - yv) < .03) & (np.abs(u.v[:, 2] - J['bacino'][2]) < .07); xv = np.abs(u.v[g][:, 0]).max() if g.any() else .16; mira = V(s_ * (xv + .062), yv + .012, J['bacino'][2] - .012)
    l1, l2 = np.linalg.norm(J['avambraccio_s'] - J['omero_s']), np.linalg.norm(J['mano_s'] - J['avambraccio_s']); uo, ua = unita(J['avambraccio_s'] - J['omero_s']), unita(J['mano_s'] - J['avambraccio_s']); dita = unita(u.presa['_s'][1]) if hasattr(u, 'presa') else ua
    for i in range(n):
        k = min(1., w['fianco'][i])
        if k <= 0: continue
        B = D['bacino'][i]; S = X['omero_s'][i]; W0 = X['mano_s'][i]; W1 = X['bacino'][i] + B @ (mira - J['bacino']); via = np.sin(np.pi * k) * .09; Wd = W0 * (1 - k) + W1 * k + B @ V(s_, 0, .3) * via; d = Wd - S; L = np.clip(np.linalg.norm(d), .2 * l1, .995 * (l1 + l2)); d = unita(d); fu = B @ unita(V(s_ * .86, .10, -.56)); E0 = X['avambraccio_s'][i] - S; po = unita(E0 - d * (E0 @ d)) * (1 - k) + unita(fu - d * (fu @ d)) * k; po = unita(po - d * (po @ d)); ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); G = d * l1 * ca + po * l1 * np.sqrt(max(0, 1 - ca * ca)); W = d * L
        Oa = minima(E0, G) @ D['omero_s'][i]; Aa = minima(D['avambraccio_s'][i] @ ua, W - G) @ D['avambraccio_s'][i]
        # il palmo guarda indietro e in basso, le nocche si appoggiano: metà del giro la fa l'avambraccio
        me = unita(B @ V(-s_ * .55, -.62, .56)); D['omero_s'][i], D['avambraccio_s'][i] = Oa, Aa; H0 = D['mano_s'][i] if k < 1e-3 else Aa @ np.eye(3); H1 = verso_(Aa, minima(Aa @ ua, me) @ Aa, .75); D['mano_s'][i] = verso_(D['mano_s'][i], H1, k)
        D['clavicola_s'][i] = giro(av_[i], s_ * np.radians(5) * k) @ D['clavicola_s'][i]
    # la punta dell'arma non entra mai nel terreno
    X = giunture(D, rel); Lp, rp = dict(predone=(.98, .03), predona=(.50, .02), bruto=(1.10, .14), gobbo=(1.08, .19))[ch.split('~')[0]]
    for i in range(n):
        v = D['mano_d'][i] @ lama; y = (rp - X['mano_d'][i][1]) / Lp
        if v[1] < y < 1 and w['giu'][i] > 0: h_ = unita(v * V(1, 0, 1)); D['mano_d'][i] = minima(v, h_ * np.sqrt(1 - y * y) + V(0, y, 0)) @ D['mano_d'][i]
    # gambe: due aste che dal fianco arrivano al piede. La gamba libera apre il ginocchio, quella che regge si distende
    X = giunture(D, rel)
    for l in ('_s', '_d'):
        a, b = np.linalg.norm(J['tibia' + l] - J['femore' + l]), np.linalg.norm(J['piede' + l] - J['tibia' + l]); uf, ut = unita(J['tibia' + l] - J['femore' + l]), unita(J['piede' + l] - J['tibia' + l]); ls = np.sign(J['femore' + l][0]); libera = np.clip(-pw if l == '_s' else pw, 0, 1)
        for i in range(n):
            S = X['femore' + l][i]; d = piede[l][i] - S; L0 = np.linalg.norm(d); L = min(L0, .9985 * (a + b)); d = unita(d); K0 = np.einsum('ij,j->i', D['femore' + l][i], uf); po = unita(np.cross(np.cross(d, D['femore' + l][i] @ V(0, 0, 1)), d)); po = giro(d, -ls * np.radians(-16) * libera[i]) @ po if libera[i] > 0 else po; ca = (a * a + L * L - b * b) / (2 * a * L); G = d * a * ca + po * a * np.sqrt(max(0, 1 - ca * ca)); D['femore' + l][i] = minima(K0, G) @ D['femore' + l][i]; D['tibia' + l][i] = minima(D['tibia' + l][i] @ ut, d * L - G) @ D['tibia' + l][i]
        q = pianta[l] - 0; D['punta' + l] = np.stack([q[i] @ D['piede' + l][i].T @ D['punta' + l][i] for i in range(n)]); D['piede' + l] = q
    for a_, m_ in (('arma', 'mano_d'), ('arco', 'mano_s'), ('corda', 'mano_s')): D[a_] = D[m_].copy()
    return D, rel
