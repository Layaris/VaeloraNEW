"""Il cappuccio dei predoni da vicino (27/12/2026), senza ricostruire il corpo. Tre difetti: la piega bucata sull'orecchio, il collo stracciato dove il cappuccio entra nella mantellina, i bordi a spigoli.
 1. le pieghe strette sull'orecchio si distendono;  2. un collo di stoffa morbida, arrotolato, copre la giuntura;  3. i lati lunghi si curvano (triangoli PN) solo dove serve.
Uso: cappuccio.py <forme.json da cappuccio.mjs leggi> <uscita.json> <livello 0..2>"""
import sys, json
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); m_ = lambda a: np.array(a, float).reshape(-1, 4, 4).transpose(0, 2, 1)
def salda(P): _, i, inv = np.unique(P.round(4), axis=0, return_index=True, return_inverse=True); return i, inv.ravel()
def pezzi(P, F): i, v = salda(P); G = v[F]; n, l = connected_components(coo_matrix((np.ones(2 * len(G)), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), shape=(len(i),) * 2), False); return l[v]
def normali(P, F): i, v = salda(P); n = np.zeros((len(i), 3)); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(n, v[F[:, k]], f) for k in range(3)]; return un(n)[v]
def distendi(P, F, dove, giri):
    i, v = salda(P); G = v[F]; Q = P[i].copy(); w = dove(Q)[:, None]; A = coo_matrix((np.ones(6 * len(G)), (G[:, [0, 1, 2, 1, 2, 0]].T.ravel(), G[:, [1, 2, 0, 0, 1, 2]].T.ravel())), shape=(len(i),) * 2).tocsr(); A.data[:] = 1; g = np.asarray(A.sum(1)); c = lambda Q: np.linalg.norm(Q * [1, 0, 1], axis=1, keepdims=True); r0 = c(Q)
    for _ in range(giri): Q += w * (A @ Q / np.maximum(g, 1) - Q) * .6
    k = np.clip(r0 * .985 / np.maximum(c(Q), 1e-6), 1, 1.35); Q[:, [0, 2]] *= 1 + (k - 1) * w; return Q[v]      # non rientra: sotto ci sono orecchie e capelli
def specchia_stoffa(P, N, U, J, W, F, C):
    """La piega sull'orecchio destro e' anche dipinta nella stoffa: la meta' destra del cappuccio prende il disegno della sinistra, che e' pulita. La giuntura cade in mezzo, dove le due meta' sono uguali."""
    T = np.nonzero(C)[0]; ce = P[F].mean(1); nf = un(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); S = T[ce[T, 0] >= 0]; D = T[ce[T, 0] < 0]; sp = np.array([-1., 1, 1]); tr = cKDTree(np.c_[ce[S], nf[S] * .03]); _, q = tr.query(np.c_[ce[D] * sp, nf[D] * sp * .03]); F = F.copy(); P, N, U, J, W = [list(x) for x in (P, N, U, J, W)]; nuovi = {}
    for f, k in zip(D, S[q]):
        a, b, c = (P[i] for i in F[k]); ua, ub, uc = (U[i] for i in F[k]); e1, e2 = b - a, c - a; M = np.linalg.pinv(np.stack([e1, e2], 1))
        for z in range(3):
            i = F[f, z]; x, y = M @ (P[i] * sp - a); t = ua + (ub - ua) * x + (uc - ua) * y; g = (i, *np.round(t, 3))
            if g not in nuovi: nuovi[g] = len(P); P.append(P[i]); N.append(N[i]); U.append(t); J.append(J[i]); W.append(W[i])
            F[f, z] = nuovi[g]
    us, g = np.unique(F, return_inverse=True); return tuple(np.array(x)[us] for x in (P, N, U, J, W)) + (g.reshape(-1, 3),)
def curva_pn(P, N, U, J, W, F, lungo):
    """Divide solo i lati lunghi e porta il punto di mezzo sulla curva delle normali."""
    m = normali(P, F); _, s = salda(P); X = {}; P, N, U, J, W, M = map(list, (P, N, U, J, W, m)); S = list(s)
    def mezzo(a, b):
        k = (min(a, b), max(a, b))
        if k not in X:
            a, b = k; pa, pb = P[a], P[b]; d = pb - pa; q = (pa + pb) / 2 - (M[a] * (d @ M[a]) - M[b] * (d @ M[b])) / 8; X[k] = len(P); P.append(q); N.append(un(N[a] + N[b])); M.append(un(M[a] + M[b])); U.append((U[a] + U[b]) / 2); w = {}
            for c in (a, b):
                for j, x in zip(J[c], W[c]): w[int(j)] = w.get(int(j), 0) + x / 2
            t = sorted(w.items(), key=lambda x: -x[1])[:4]; t += [(0, 0.)] * (4 - len(t)); J.append(np.array([x[0] for x in t])); y = np.array([x[1] for x in t]); W.append(y / y.sum())
        return X[k]
    G = []
    for f in F:
        t = [np.linalg.norm(P[f[k]] - P[f[(k + 1) % 3]]) > lungo for k in range(3)]; a, b, c = f; n = sum(t)
        if n == 0: G.append((a, b, c)); continue
        if n == 3: x, y, z = mezzo(a, b), mezzo(b, c), mezzo(c, a); G += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]; continue
        while not (t[0] and (n == 1 or t[1])): a, b, c = b, c, a; t = t[1:] + t[:1]
        x = mezzo(a, b)
        if n == 1: G += [(a, x, c), (x, b, c)]
        else: y = mezzo(b, c); G += [(x, b, y), (a, x, y), (a, y, c)]
    return tuple(map(np.array, (P, N, U, J, W))) + (np.array(G),)
def rotolo(P, L, U, J, W, liv):
    """Il collo del cappuccio, morbido: segue il cappuccio da dentro e il giro della mantellina da fuori. Usa la stessa stoffa e gli stessi pesi dei punti vicini."""
    capo = max(set(L), key=lambda k: P[L == k][:, 1].max()); collo = next(k for k in sorted(set(L), key=lambda k: np.ptp(P[L == k][:, 1])) if (L == k).sum() > 8 and np.ptp(P[L == k][:, 0]) > .15); C, H = P[L == collo], P[L == capo]; ce = np.array([0, 0, (C[:, 2].max() + C[:, 2].min()) / 2 - .008]); n, m = ((44, 12), (22, 7), (12, 5))[liv]; a = np.arange(n) * 2 * np.pi / n
    def raggio(Q, basso=False):
        q = Q - ce; an = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2]); o = np.full((n, 2), np.nan)
        for i, x in enumerate(a):
            d = np.abs((an - x + np.pi) % (2 * np.pi) - np.pi) < .28
            if d.sum() > 1: o[i] = np.percentile(r[d], 75), np.percentile(Q[d, 1], 60)
        ok = ~np.isnan(o[:, 0]); t = np.arange(n); o = np.stack([np.interp(t, np.r_[t[ok] - n, t[ok], t[ok] + n], np.tile(o[ok, k], 3)) for k in (0, 1)], 1); return gaussian_filter1d(o, n / 26, axis=0, mode='wrap')
    fu = raggio(C); y0 = np.median(C[:, 1]); de = raggio(H[(H[:, 1] < y0 + .035) & (H[:, 1] > y0 - .05)]); av = np.exp(-(np.minimum(a, 2 * np.pi - a) / .62) ** 2); die = np.exp(-(np.abs(a - np.pi) / .9) ** 2); r1 = fu[:, 0] + .008 + .004 * av; r0 = np.minimum(de[:, 0] - .004, r1 - .044); y = fu[:, 1] + .010 + .006 * die - .020 * av
    g = np.random.default_rng(7); lump = gaussian_filter1d(g.normal(0, 1, (n, 2)), n / 20, axis=0, mode='wrap'); lump /= lump.std(0); th = np.arange(m + 1) * 2 * np.pi / m; X, Y = [], []
    for i in range(n):      # sezione schiacciata con due pieghe che girano in diagonale
        rc, rr = (r0[i] + r1[i]) / 2 + .002 * lump[i, 0], (r1[i] - r0[i]) / 2; al = .024 + .003 * lump[i, 1] + .004 * die[i]; k = 1 + .17 * np.sin(2 * th + 3 * a[i] + .8 * lump[i, 0]) * (np.sin(th) > -.3) + .07 * np.sin(5 * th - 2 * a[i]); R = rc + rr * k * np.cos(th); e = np.array([np.sin(a[i]), 0, np.cos(a[i])]); X.append(ce + e * R[:, None] + np.array([0, 1, 0]) * (y[i] + al * k * np.sin(th))[:, None]); X[-1][-1] = X[-1][0]
    X.append(X[0]); X = np.concatenate(X); w = m + 1; F = np.array([f for i in range(n) for j in range(m) for q in [(i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1)] for f in ((q[0], q[2], q[1]), (q[0], q[3], q[2]))]); c0 = X.reshape(n + 1, w, 3)[:, :-1].mean(1); fc = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); v = X[F[:, 0]] - c0[F[:, 0] // w]; F = F if (fc * v).sum() > 0 else F[:, ::-1]
    B = U[(L == capo) & (P[:, 1] > np.percentile(H[:, 1], 45))]; lo, hi = np.percentile(B, 30, 0), np.percentile(B, 70, 0); i, j = np.divmod(np.arange(len(X)), w); pp = lambda t: 1 - np.abs((t % 2) - 1); V_ = np.stack([lo[0] + (hi[0] - lo[0]) * pp(i / n * 6), lo[1] + (hi[1] - lo[1]) * pp(j / m * 2)], 1)      # un ritaglio liscio della stessa stoffa, a specchio
    va = (L == capo) | (L == collo); Tr = cKDTree(P[va]); d, q = Tr.query(X, k=10); q = np.nonzero(va)[0][q]; peso = np.zeros((len(X), int(J.max()) + 1)); d = 1 / (d + .012)
    for k in range(10):
        for z in range(4): np.add.at(peso, (np.arange(len(X)), J[q[:, k], z]), d[:, k] * W[q[:, k], z])
    peso = peso.reshape(n + 1, w, -1); peso[-1] = peso[0]; peso = gaussian_filter1d(peso[:-1], n / 22, axis=0, mode='wrap'); peso = np.concatenate([peso, peso[:1]]); peso = .5 * peso + .5 * peso.mean(1, keepdims=True); peso = peso.reshape(len(X), -1); Jn = np.argsort(-peso, 1)[:, :4]; Wn = np.take_along_axis(peso, Jn, 1); Wn /= Wn.sum(1, keepdims=True); return X, normali(X, F), V_, Jn, Wn, F
if __name__ == '__main__':
    liv = int(sys.argv[3]); fuori = []
    for x in json.load(open(sys.argv[1])):
        M = m_(x['dove']) @ m_(x['ibm']); P, N, U, J, W = (np.array(x[k], float) for k in 'PNUJW'); J = J.astype(int); W /= W.sum(1, keepdims=True); F = np.array(x['F']).reshape(-1, 3); A = M[J[:, 0]].mean(0); assert np.abs(M[np.unique(J[W > 0])] - A).max() < 1e-3; X = P @ A[:3, :3].T + A[:3, 3]; N = un(N @ np.linalg.inv(A[:3, :3])); L = pezzi(X, F); prima = len(F); alto = X[:, 1].max()
        if x['nome'] == 'acc_cappuccio':
            capo = max(set(L), key=lambda k: X[L == k][:, 1].max()); C = (L == capo)[F[:, 0]]; alto = X[L == capo][:, 1].max(); q = lambda Q: np.clip((np.abs(Q[:, 0]) - .045) / .02, 0, 1) * np.clip((alto - .11 - Q[:, 1]) / .03, 0, 1) * np.clip((Q[:, 2] + .035) / .02, 0, 1); idx = np.nonzero(L == capo)[0]; inv = np.zeros(len(X), int); inv[idx] = np.arange(len(idx)); X[idx] = distendi(X[idx], inv[F[C]], q, (22, 8, 2)[liv]); w = np.clip((alto - .05 - X[idx, 1]) / .06, 0, 1) * np.clip((X[idx, 1] - (alto - .30)) / .05, 0, 1); X[idx] += un(X[idx] * [1, 0, 1]) * (.0055 * w)[:, None];      # un velo d'aria su orecchie e capelli
            Nn = normali(X, F); k = q(X) * (L == capo); N = un(N * (1 - k)[:, None] + Nn * k[:, None]); X, N, U, J, W, F = specchia_stoffa(X, N, U, J, W, F, C); L = pezzi(X, F)
        R = rotolo(X, L, U, J, W, liv)
        if liv == 0: X, N, U, J, W, F = curva_pn(X, N, U, J, W, F, .046 if x['nome'] == 'acc_mantella' or alto < 1.79 else .042)
        o = len(X); X, N, U, J, W = (np.concatenate([a, b]) for a, b in zip((X, N, U, J, W), R[:5])); F = np.concatenate([F, R[5] + o]); I = np.linalg.inv(A); P = X @ I[:3, :3].T + I[:3, 3]; b = np.round(W * 255).astype(int); b[np.arange(len(b)), b.argmax(1)] += 255 - b.sum(1); b = np.maximum(b, 0); print(x['nome'], liv, prima, '->', len(F))
        fuori.append(dict(nome=x['nome'], P=P.ravel().tolist(), N=N.ravel().tolist(), U=U.ravel().tolist(), J=J.ravel().tolist(), W=b.ravel().tolist(), F=F.ravel().tolist()))
    json.dump(fuori, open(sys.argv[2], 'w'))
