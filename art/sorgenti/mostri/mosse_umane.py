"""Attacchi, "colpito" e passi dei nemici umani, disegnati apposta per loro (27/12/2026).
Prima venivano dalle serie del Guerriero: cominciavano a meta' di un'altra mossa (testa e mani saltavano di quasi un metro in sei centesimi) e il colpo arrivava troppo presto.
Qui ogni mossa parte dalla guardia e ci torna: raccolta, colpo nell'istante giusto, seguito, ritorno. Le tappe sono poche; in mezzo passano curve morbide.

Voci di una tappa (ognuna puo' avere i suoi istanti, cosi' le parti non si muovono insieme):
 b = bacino, metri dalla guardia (sinistra, su, avanti)        r = giro del bacino (verso sinistra, chinato avanti, inclinato a destra), gradi
 t = giro in piu' del petto                                    h = giro della testa rispetto a dove guarda in guardia
 d / s = mano destra / sinistra viste dalla spalla: (lato, alzata, quanto disteso il braccio 0..1). Lato + = verso sinistra. Alzata oltre 90 = dietro la testa
 l = dove punta l'arma nel mondo (lato, alzata)                m = lo stesso per quello che tiene la sinistra (se manca segue il braccio)
 gd / gs = da che parte sta il gomito (vettore dal petto)      due = la sinistra stringe il manico, 0..1
 pd / ps = piede: (lato, su, avanti, giro, tallone alzato in gradi)
Giro completo: vedi mosse_umane.sh."""
import json, sys, math
import numpy as np
from scipy.interpolate import PchipInterpolator, CubicHermiteSpline
V = lambda *a: np.array(a, float); unita = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); FPS = 60
def Rq(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def quat(R):
    R = np.asarray(R).reshape(-1, 3, 3); q = np.zeros((len(R), 4))
    for i, m in enumerate(R):
        t = np.array([m[0, 0], m[1, 1], m[2, 2], np.trace(m)]); k = int(t.argmax())
        if k == 3: v = [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 1 + t[3]]
        else: a, b = (k + 1) % 3, (k + 2) % 3; v = np.zeros(4); v[k] = 1 + m[k, k] - m[a, a] - m[b, b]; v[a] = m[k, a] + m[a, k]; v[b] = m[k, b] + m[b, k]; v[3] = m[b, a] - m[a, b]
        q[i] = v; q[i] /= np.linalg.norm(q[i])
        if i and q[i] @ q[i - 1] < 0: q[i] *= -1
    return q
def giro(a, g): a = unita(V(*a)); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + math.sin(g) * K + (1 - math.cos(g)) * K @ K
def eul(e): y, p, r = np.radians(e); return giro((0, 1, 0), y) @ giro((1, 0, 0), p) @ giro((0, 0, 1), r)
def minima(a, b):
    a, b = unita(a), unita(b); v = np.cross(a, b); c = float(a @ b)
    if c < -.9995: k = np.cross(a, V(0, 1, 0)); return giro(k if np.linalg.norm(k) > .05 else V(1, 0, 0), math.pi)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def frazione(R, k): q = quat(R)[0]; q = q * (1 if q[3] >= 0 else -1); a = math.acos(min(1, q[3])); s = math.sin(a); return np.eye(3) if s < 1e-6 else Rq(np.r_[q[:3] / s * math.sin(k * a), math.cos(k * a)])
def torsione(R, asse): q = quat(R)[0]; a = 2 * math.atan2(q[:3] @ asse, q[3]); return (a + math.pi) % (2 * math.pi) - math.pi
dire = lambda a, e: V(math.cos(e) * math.sin(a), math.sin(e), math.cos(e) * math.cos(a))
def leggi(d):
    """Riposo e mosse di un .glb nostro letto con leggi_mosse.mjs."""
    d = json.load(open(d)) if isinstance(d, str) else d; return d
class Corpo:
    def __init__(s, d, fermo='fermo'):
        N = d['nodi']; s.d = d; s.ix = {}; [s.ix.setdefault(n['nome'], i) for i, n in enumerate(N)]; s.ossa = ['bacino']
        for i, n in enumerate(N):      # le ossa del corpo in ordine, senza quelle dei pezzi che pendono
            if n['padre'] >= 0 and n['nome'] not in s.ossa and N[n['padre']]['nome'] in s.ossa and n['nome'] in OSSA: s.ossa.append(n['nome'])
        s.pa = {o: N[N[s.ix[o]]['padre']]['nome'] for o in s.ossa}; s.pa['bacino'] = None; s.J = {}
        for o in s.ossa: s.J[o] = np.array(N[s.ix[o]]['t'], float) + (s.J[s.pa[o]] if s.pa[o] else 0)
        s.fermo = fermo; s.G, s.P, s.L0 = s.posa(fermo, 0.); s.k = s.J['bacino'][1] / .953
    def traccia(s, clip):
        r = {}
        for x in s.d['clip'][clip]:
            n = s.d['nodi'][x['nodo']]['nome']
            if n in s.ossa: r[n, x['via']] = (np.array(x['t']), np.array(x['v'], float))
        return r
    def durata(s, clip): return max(x['t'][-1] for x in s.d['clip'][clip])
    def serie(s, clip, T):
        """Giri nel mondo, posti e giri locali in ogni istante."""
        tr = s.traccia(clip); D, P, L = {}, {}, {}; n = len(T)
        def c(o, via, base):
            if (o, via) not in tr: return np.tile(np.array(base, float), (n, 1))
            t, v = tr[o, via]
            if len(t) < 2: return np.tile(v[0], (n, 1))
            i = np.clip(np.searchsorted(t, T, 'right') - 1, 0, len(t) - 2); k = np.clip((T - t[i]) / np.maximum(t[i + 1] - t[i], 1e-9), 0, 1)[:, None]; a, b = v[i], v[i + 1]; b = np.where((a * b).sum(1, keepdims=True) < 0, -b, b) if via == 'rotation' else b; r = a + (b - a) * k; return r / np.linalg.norm(r, axis=1, keepdims=True) if via == 'rotation' else r
        for o in s.ossa:
            nd = s.d['nodi'][s.ix[o]]; L[o] = Rq(c(o, 'rotation', nd['q'])); t = c(o, 'translation', nd['t']); p = s.pa[o]; D[o] = L[o] if p is None else D[p] @ L[o]; P[o] = t if p is None else P[p] + np.einsum('nij,nj->ni', D[p], t)
        return D, P, L
    def posa(s, clip, t): D, P, L = s.serie(clip, np.array([t])); return ({o: D[o][0] for o in D}, {o: P[o][0] for o in P}, {o: L[o][0] for o in L})
OSSA = {'bacino', 'lombi', 'dorso', 'torace', 'collo', 'testa', 'arma', 'arco', 'corda', *(a + l for l in ('_s', '_d') for a in ('clavicola', 'omero', 'avambraccio', 'mano', 'femore', 'tibia', 'piede', 'punta'))}
def curva(tappe, voce, base, T):
    """Curva di una voce: ferma alla partenza e all'arrivo, senza oltrepassare le tappe (chi vuole un rimbalzo lo scrive)."""
    K = sorted((t, q[voce]) for t, q in tappe if voce in q); n = len(np.atleast_1d(base)); t = [0.] + [x[0] for x in K if x[0] > 0]; v = [np.atleast_1d(base).astype(float)] + [np.atleast_1d(np.array([b if y is None else y for y, b in zip(np.atleast_1d(np.array(x[1], object)), np.atleast_1d(base))], float)) for x in K if x[0] > 0]
    if K and K[0][0] == 0: v[0] = np.array(K[0][1], float)
    if t[-1] < T[-1] - 1e-6: t.append(T[-1]); v.append(np.atleast_1d(base).astype(float))
    t, v = np.array(t), np.stack(v); m = np.stack([PchipInterpolator(t, v[:, i]).derivative()(t) if len(t) > 2 else np.zeros(len(t)) for i in range(n)], 1); m[0] = m[-1] = 0; return CubicHermiteSpline(t, v, m)(T)
def cuoci(c, tappe, dura, arma=(.95, .03), ritardo=1., tieni=True, aiuto=None, giri=0):
    """Dalle tappe alle ossa. arma = (quanto sporge dal pugno, raggio della punta): non entra nel terreno."""
    n = int(round(dura * FPS)) + 1; T = np.linspace(0, dura, n); G, P0, J, k = c.G, c.P, c.J, c.k; E_ = lambda v: curva(tappe, v[0], v[1], T); q0 = c.base(); K = {v: curva(tappe, v, q0[v], T) for v in q0}
    def dopo(x, r): return np.stack([np.interp(T - r, T, x[:, i]) for i in range(x.shape[1])], 1) if r > 0 else x      # chi sta in cima arriva un attimo dopo
    fuori = {o: np.zeros((n, 3, 3)) for o in c.ossa}; pos = np.zeros((n, 3)); giu = np.zeros(n); L = {}; to = {'_d': None, '_s': None}; rit = {'lombi': .004, 'dorso': .010, 'torace': .017}; tt = {o: dopo(K['t'], r * ritardo) for o, r in rit.items()}; lame = {'_d': G['mano_d'].T @ G['arma'][:, 1], '_s': G['mano_s'].T @ G['arco'][:, 1]}; tende = [0., '']
    ga, gb = {}, {}
    for l in ('_s', '_d'): ga[l], gb[l] = np.linalg.norm(J['tibia' + l] - J['femore' + l]), np.linalg.norm(J['piede' + l] - J['tibia' + l])
    def piede(i, l):
        q = K['p' + l[1]][i]; Y = giro((0, 1, 0), math.radians(q[3])); lat = unita(np.cross(V(0, 1, 0), G['piede' + l] @ V(0, 0, 1))); R = Y @ giro(lat, math.radians(q[4])) @ G['piede' + l]; pu = P0['punta' + l] + V(q[0], q[1], q[2]) * k; an = pu + R @ (J['piede' + l] - J['punta' + l]); Rp = Y @ giro(lat, math.radians(q[4]) * min(1., max(0., q[1] / .06))) @ G['punta' + l]; return R, an, Rp
    for i in range(n):      # quanto deve scendere il bacino perche' le gambe ci arrivino
        ba = P0['bacino'] + K['b'][i] * k; RB = eul(K['r'][i]) @ G['bacino']
        for l in ('_s', '_d'):
            h = ba + RB @ (J['femore' + l] - J['bacino']); an = piede(i, l)[1]; o_ = np.linalg.norm((an - h) * V(1, 0, 1)); m = .994 * (ga[l] + gb[l]); y = an[1] + math.sqrt(max(m * m - o_ * o_, .01)); giu[i] = min(giu[i], y - h[1])
    if giu.min() < 0:
        import scipy.ndimage as nd; g2 = nd.gaussian_filter1d(nd.minimum_filter1d(giu, 5, mode='nearest'), 1.6, mode='nearest'); g2 = np.minimum(g2, giu); tende = [float(giu.min()), f'{T[giu.argmin()]:.2f}']; giu = g2
    for i in range(n):
        D = {}; X = {}; rb = eul(K['r'][i]); D['bacino'] = rb @ G['bacino']; X['bacino'] = P0['bacino'] + K['b'][i] * k + V(0, giu[i], 0); pos[i] = X['bacino']; metti = lambda o: X.__setitem__(o, X[c.pa[o]] + D[c.pa[o]] @ (J[o] - J[c.pa[o]]))
        for o, w in (('lombi', .34), ('dorso', .70), ('torace', 1.)): metti(o); D[o] = eul(K['r'][i] + tt[o][i] * w) @ G[o]
        ch = eul(K['r'][i] + tt['torace'][i]); hh = eul(K['h'][i]); metti('collo'); D['collo'] = frazione(hh @ ch.T, .5) @ ch @ G['collo']; metti('testa'); D['testa'] = hh @ G['testa']
        for l in ('_d', '_s'):
            v = l[1]; o1, o2, o3 = 'omero' + l, 'avambraccio' + l, 'mano' + l; ls = np.sign(J[o1][0]); a_, e_, x_ = K[v][i]; base = q0[v]; cl = 'clavicola' + l; su = np.clip(math.radians(min(e_, 180 - e_) - base[1]) * .22, -.06, .42); av_ = np.clip(math.sin(math.radians(a_)) * -ls * .20 * x_ - math.sin(math.radians(base[0])) * -ls * .20 * base[2], -.35, .30)
            metti(cl); D[cl] = ch @ giro((0, 1, 0), -ls * av_) @ giro((0, 0, 1), ls * su) @ G[cl]; metti(o1); l1, l2 = np.linalg.norm(J[o2] - J[o1]), np.linalg.norm(J[o3] - J[o2]); sp = D[cl] @ G[cl].T; S = X[o1]; d = ch @ dire(math.radians(a_), math.radians(e_)); Lu = np.clip(x_, .30, .995) * (l1 + l2); W = S + d * Lu + (aiuto[i] if aiuto is not None and l == '_d' else 0); po = ch @ unita(K['g' + v][i])
            def braccio(W, po):
                d = W - S; L_ = np.clip(np.linalg.norm(d), abs(l1 - l2) + .02, .995 * (l1 + l2)); d = unita(d); po = po - d * (po @ d); po = unita(po); ca = (l1 * l1 + L_ * L_ - l2 * l2) / (2 * l1 * L_); el = d * l1 * ca + po * l1 * math.sqrt(max(0, 1 - ca * ca)); O = minima(sp @ (P0[o2] - P0[o1]), el) @ sp @ G[o1]; r_ = O @ G[o1].T; A = minima(r_ @ (P0[o3] - P0[o2]), d * L_ - el) @ r_ @ G[o2]; return O, A, S + el, S + d * L_
            O, A, el, W = braccio(W, po)
            if v == 'd' or c.tiene_s:
                ld = dire(*np.radians(K['l' if v == 'd' else 'm'][i]))
                if tieni and v == 'd' and W[1] + ld[1] * arma[0] * k < arma[1]: y = np.clip((arma[1] - W[1]) / (arma[0] * k), -.97, .97); ld = unita(ld * V(1, 0, 1)) * math.sqrt(1 - y * y) + V(0, y, 0)
                r_ = A @ G[o2].T; H = minima(r_ @ G[o3] @ lame[l], ld) @ r_ @ G[o3]; asse = unita(J[o3] - J[o2]); q = torsione(A.T @ H @ (G[o2].T @ G[o3]).T, asse); to[l] = q if to[l] is None else to[l] + (q - to[l] + math.pi) % (2 * math.pi) - math.pi; A = A @ giro(asse, to[l] * .5)      # meta' del giro del polso la fa l'avambraccio
            else: H = A @ G[o2].T @ G[o3]
            D[o1], D[o2], D[o3] = O, A, H; X[o2], X[o3] = el, W
        due = float(K['due'][i][0])
        if due > 0:      # la sinistra va sul manico, sotto la destra: spalla ferma, il gomito si adatta, la presa gira attorno all'asta col polso piu' dritto possibile
            pug = X['mano_d'] + D['mano_d'] @ (J['arma'] - J['mano_d']); ax = D['mano_d'] @ lame['_d']; me = pug - ax * c.sotto; o1, o2, o3 = 'omero_s', 'avambraccio_s', 'mano_s'; S = X[o1]; l1, l2 = np.linalg.norm(J[o2] - J[o1]), np.linalg.norm(J[o3] - J[o2]); sp = D['clavicola_s'] @ G['clavicola_s'].T; po = ch @ unita(K['gs'][i]); W0 = X[o3]; pre = J['arco'] - J['mano_s']; H = D[o3]; asta = unita(J[o3] - J[o2]); segno = c.segno
            A = D[o2]
            for _ in range(4): H1 = minima((A @ G[o2].T @ G[o3]) @ lame['_s'], ax * segno) @ A @ G[o2].T @ G[o3]; W1 = me - H1 @ pre; O, A, el, W = braccio(W0 * (1 - due) + W1 * due, po)
            H = D[o3] @ frazione(D[o3].T @ H1, due); q = torsione(A.T @ H @ (G[o2].T @ G[o3]).T, asta); A = A @ giro(asta, q * .5); D[o1], D[o2], D[o3] = O, A, H; X[o2], X[o3] = el, W; L.setdefault('manca', []).append(np.linalg.norm(W - W1) * (due > .95)); L.setdefault('verso', np.zeros((n, 3)))[i] = (W - W1) * due
        for l in ('_s', '_d'):
            R, an, Rp = piede(i, l); metti('femore' + l); h = X['femore' + l]; d = an - h; Ld = min(np.linalg.norm(d), .9985 * (ga[l] + gb[l])); d = unita(d); g0 = P0['tibia' + l] - P0['femore' + l]; d0 = unita(P0['piede' + l] - P0['femore' + l]); po = unita(g0 - d0 * (g0 @ d0)); po = giro((0, 1, 0), math.radians(.45 * K['r'][i][0] + .55 * K['p' + l[1]][i][3])) @ po; po = unita(po - d * (po @ d)); ca = (ga[l] ** 2 + Ld * Ld - gb[l] ** 2) / (2 * ga[l] * Ld); kn = d * ga[l] * ca + po * ga[l] * math.sqrt(max(0, 1 - ca * ca))
            D['femore' + l] = minima(rb @ g0, kn) @ rb @ G['femore' + l]; r_ = D['femore' + l] @ G['femore' + l].T; D['tibia' + l] = minima(r_ @ (P0['piede' + l] - P0['tibia' + l]), d * Ld - kn) @ r_ @ G['tibia' + l]; D['piede' + l], D['punta' + l] = R, Rp
        for o in ('arma', 'arco', 'corda'):
            if o in c.pa: D[o] = D[c.pa[o]] @ c.L0[o]
        for o in c.ossa: fuori[o][i] = D[o]
    if 'verso' in L and giri < 4 and max(L['manca']) > .01:
        import scipy.ndimage as nd; a = nd.gaussian_filter1d(L['verso'] * .9, 1.5, axis=0, mode='nearest'); return cuoci(c, tappe, dura, arma, ritardo, tieni, a if aiuto is None else aiuto + a, giri + 1)
    return T, fuori, pos, dict(gambe=tende, manico=round(100 * max(L.get('manca', [0])), 1))
def raccorda(c, clip, entra=0., esce=0.):
    """Una mossa che c'e' gia' (tiro, caduta, morte): i primi e gli ultimi istanti si legano alla guardia, il resto non cambia."""
    n = int(round(c.durata(clip) * FPS)) + 1; T = np.linspace(0, c.durata(clip), n); D, P, L = c.serie(clip, T); m = lambda x: x ** 3 * (x * (6 * x - 15) + 10); k = np.ones(n)
    if entra: k = np.minimum(k, m(np.clip(T / entra, 0, 1)))
    if esce: k = np.minimum(k, m(np.clip((T[-1] - T) / esce, 0, 1)))
    F = {}
    for o in c.ossa:
        q, g = quat(L[o]), quat(c.L0[o])[0]; q = np.where((q @ g)[:, None] < 0, -q, q); q = g * (1 - k)[:, None] + q * k[:, None]; R = Rq(q / np.linalg.norm(q, axis=1, keepdims=True)); F[o] = R if c.pa[o] is None else F[c.pa[o]] @ R
    return T, F, c.P['bacino'] * (1 - k)[:, None] + P['bacino'] * k[:, None]
def passi(c, clip, v=None, orlo=.016):
    """Passo e corsa: mentre un piede tocca terra scorre indietro a velocita' costante, quella del corpo. La punta o il tallone che tocca non scivola piu'; la gamba si adatta. Rende anche la velocita' vera."""
    dura = c.durata(clip); n = int(round(dura * FPS)); T = np.arange(n + 1) * dura / n; D, P, L = c.serie(clip, T); J, G, P0 = c.J, c.G, c.P; h = dura / n; V_, tutte = {}, []
    for l in ('_s', '_d'):      # i due punti che toccano: tallone (dietro la caviglia, a terra) e punta
        gi = J['piede' + l]; av = J['punta' + l] - gi; av = unita(av * V(1, 0, 1)); tal = gi - av * .055 * c.k; tal[1] = 0; pun = J['punta' + l] + av * .02 * c.k; pun[1] = 0
        A = P['piede' + l] + np.einsum('nij,j->ni', D['piede' + l], tal - gi); B = P['punta' + l] + np.einsum('nij,j->ni', D['punta' + l], pun - J['punta' + l]); y = np.stack([A[:, 1], B[:, 1]]); y0 = np.percentile(y.min(0), 8); w = np.exp(-np.clip(y - y0, 0, None) / .008) + 1e-9; w /= w.sum(0); d = lambda X: np.vstack([(X[1] - X[-2])[None], (X[2:] - X[:-2]), (X[1] - X[-2])[None]]) / (2 * h)
        ve = d(A) * w[0][:, None] + d(B) * w[1][:, None]; te = np.clip(1.6 - (y.min(0) - y0) / orlo, 0, 1); V_[l] = (ve, te); tutte += list(ve[te > .8][:, 2])
    v = v or -float(np.median(tutte)); F = {o: D[o].copy() for o in c.ossa}; nota = {}
    for l in ('_s', '_d'):
        ve, te = V_[l]; e = -(ve + V(0, 0, v)) * te[:, None]; e[:, 1] = 0; q = np.zeros((n + 1, 3)); q[1:] = np.cumsum((e[1:] + e[:-1]) / 2 * h, 0)
        giu = te[:-1] > .3; k0 = next(i for i in range(n) if giu[i] and not giu[i - 1]); e2 = np.roll(e[:-1], -k0, 0); q = np.cumsum(e2, 0) * h; g2 = np.roll(giu, -k0); m = int(np.max(np.nonzero(g2)[0])) + 1; q -= (q[:m].max(0) + q[:m].min(0)) / 2; r = n - m; a, b = q[m - 1], q[0]; x = np.arange(1, r + 1) / (r + 1); x = x * x * (3 - 2 * x); q[m:] = a + (b - a) * x[:, None]; q = np.roll(q, k0, 0); q = np.vstack([q, q[:1]]); nota[l] = round(float(np.abs(q).max() * 100), 1)
        ga, gb = np.linalg.norm(J['tibia' + l] - J['femore' + l]), np.linalg.norm(J['piede' + l] - J['tibia' + l])
        for i in range(n + 1):
            A = P['femore' + l][i]; K = P['tibia' + l][i]; C = P['piede' + l][i]; C2 = C + q[i]; d = C2 - A; Ld = min(np.linalg.norm(d), .9985 * (ga + gb)); d = unita(d); po = K - A; po = unita(po - d * (po @ d)); ca = (ga * ga + Ld * Ld - gb * gb) / (2 * ga * Ld); kn = d * ga * ca + po * ga * math.sqrt(max(0, 1 - ca * ca)); F['femore' + l][i] = minima(K - A, kn) @ D['femore' + l][i]; F['tibia' + l][i] = minima(C - K, d * Ld - kn) @ D['tibia' + l][i]
    return T, F, P['bacino'], v, nota
def scrivi(c, T, D, pos): 
    f = lambda a: [round(float(x), 5) for x in np.asarray(a).ravel()]; return dict(t=f(T), pos=f(pos), q=[f(quat(D[o] if c.pa[o] is None else np.swapaxes(D[c.pa[o]], 1, 2) @ D[o])) for o in c.ossa])
def base(c, tiene_s=False, sotto=.24, segno=1.):
    """La guardia scritta con le stesse voci delle tappe: cosi' ogni mossa comincia e finisce esattamente li'."""
    G, P, J = c.G, c.P, c.J; g = lambda v: (math.degrees(math.atan2(v[0], v[2])), math.degrees(math.asin(np.clip(v[1] / np.linalg.norm(v), -1, 1)))); q = dict(b=V(0, 0, 0), r=V(0, 0, 0), t=V(0, 0, 0), h=V(0, 0, 0), due=V(0), pd=V(0, 0, 0, 0, 0), ps=V(0, 0, 0, 0, 0), l=V(*g(G['arma'][:, 1])), m=V(*g(G['arco'][:, 1]))); c.tiene_s, c.sotto, c.segno = tiene_s, sotto * c.k, segno
    for l in ('_d', '_s'): d = P['mano' + l] - P['omero' + l]; L = np.linalg.norm(J['avambraccio' + l] - J['omero' + l]) + np.linalg.norm(J['mano' + l] - J['avambraccio' + l]); q[l[1]] = V(*g(d), np.linalg.norm(d) / L); e = P['avambraccio' + l] - P['omero' + l]; u = unita(d); q['g' + l[1]] = unita(e - u * (e @ u))
    c.base = lambda: q; return q
def corpo(d, chi, z=''):
    from mosse_umane_tappe import MOSSE_UMANE, ARMI, LEGATE
    c = Corpo(d, 'fermo' + z); base(c, **ARMI[chi].get('presa', {})); R = {}
    for m, (dura, colpo, tappe) in MOSSE_UMANE[chi].items():
        T, D, pos, nota = cuoci(c, tappe, dura, ARMI[chi]['arma']); R[m + z] = dict(scrivi(c, T, D, pos), **({'colpo': colpo} if colpo else {})); print(f'  {chi} {m}{z}: {dura:.2f} s, colpo a {colpo}, gambe tese {nota["gambe"]}, mano dal manico {nota["manico"]} cm')
    for m, (e, u) in LEGATE.items():      # tiro: a .97 s la corda scatta, e il gioco fa partire la freccia in quell'istante
        if m + z not in d['clip']: continue
        R[m + z] = scrivi(c, *raccorda(c, m + z, e, u)); k =  next((x for x in d['clip'][m + z] if d['nodi'][x['nodo']]['nome'] == 'corda' and x['via'] == 'translation'), None)
        if k: R[m + z]['colpo'] = .97; T = np.array(R[m + z]['t']); v = np.array(k['v'], float); R[m + z]['corda'] = [round(float(x), 5) for x in np.stack([np.interp(T, k['t'], v[:, i]) for i in range(3)], 1).ravel()]
    for m, k in (('cammina', 'velocitaPasso'), ('corre', 'velocitaCorsa')): T, D, pos, v, nota = passi(c, m + z); R[m + z] = dict(scrivi(c, T, D, pos), velocita=[k, round(v, 2)]); print(f'  {chi} {m}{z}: {v:.2f} m/s, piedi spostati al massimo {nota} cm')
    return c, R
if __name__ == '__main__':
    from mosse_umane_tappe import MOSSE_UMANE
    cart = sys.argv[1]
    if sys.argv[2] == 'ossa':      # scheletro e Re: le mosse sono gia' le loro; qui solo la corsa che non scivola e l'inizio del tiro. Le altre ossa (mascella, stracci) restano com'erano
        for nome in sys.argv[3:]:
            c = Corpo(leggi(f'{cart}/{nome}.json')); R = {}; T, D, pos, v, nota = passi(c, 'corre'); R['corre'] = dict(scrivi(c, T, D, pos), velocita=['velocitaCorsa', round(v, 2)]); print(nome, 'corre', v, nota)
            if 'tiro' in c.d['clip']: R['tiro'] = scrivi(c, *raccorda(c, 'tiro', .48, 0))
            json.dump(dict(ossa=c.ossa, mosse=R, parziale=1), open(f'{cart}/{nome}_umane.json', 'w'))
        sys.exit()
    for nome in sys.argv[2:]:
        d = leggi(f'{cart}/{nome}.json'); R = {}; O = None
        for z in ('', '~b'):
            chi = nome + ('_b' if z else '')
            if chi in MOSSE_UMANE and 'fermo' + z in d['clip']: c, r = corpo(d, chi, z); O = c.ossa; R.update(r)
        json.dump(dict(ossa=O, mosse=R), open(f'{cart}/{nome}_umane.json', 'w'))
