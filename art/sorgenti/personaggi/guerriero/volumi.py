"""Bracciale e schiniere del Guerriero con volume vero: testa di drago modellata sopra la piastra, bordo grosso a cordone, cinghie con lo spessore. 29/12/2026: prima era tutto rilievo di luce.
Si applica dopo la pittura e prima della maglia: ogni pezzo nuovo riusa la pittura del pezzo su cui poggia, quindi immagini e rettangoli non cambiano e non pesa una texture in più."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import scultura
from disegni import sfoca
from geo import Pezzo, V, norm, normali_vertici, bvh_pezzi, liscio
import gambe
class Carta:
    """Il dritto di un pezzo steso sulle sue due coordinate: a ogni (u, v) risponde con punto, pittura e pesi."""
    def __init__(s, p, nome):
        n = p.extra.get('dritto', len(p.f)); s.p, s.q = p, p.att[nome][:, :2]; s.t = [t for f in p.f[:n] for t in ((f[0], f[1], f[2]),) + (((f[0], f[2], f[3]),) if len(f) == 4 else ())]; s.b = BVHTree.FromPolygons([(*x, 0) for x in s.q.tolist()], s.t, epsilon=1e-6)
    def __call__(s, Q):
        I, W = [], []
        for u, v in np.asarray(Q, float).reshape(-1, 2):
            h = s.b.find_nearest(Vector((u, v, 0))); t = s.t[h[2]]; a, b, c = s.q[list(t)]; m = np.array([b - a, c - a]).T; x = np.linalg.lstsq(m, np.array(h[0])[:2] - a, rcond=None)[0]; I.append(t); W.append([1 - x.sum(), *x])
        I, W = np.array(I), np.array(W)[..., None]; g = lambda a: (np.asarray(a)[I].reshape(len(I), 3, -1) * W).sum(1); return g(s.p.v), g(s.p.uv), {k: g(w)[:, 0] for k, w in s.p.pesi.items()}
def nuovo(nome, v, f, uv, pesi, su, angolo=50):
    """su: il pezzo da cui prende la pittura"""
    o = su
    while o.gemello is not None: o = o.gemello
    p = Pezzo(nome, v, f, uv, su.mat, pesi, su.dens, angolo=angolo, gemello=o); p.rett, p.ppm = o.rett, o.ppm; return p
def muso_a(u, w):
    a = MUSO.setdefault('h', sfoca(scultura.muso()['h'], 5)); h, l = a.shape; x, y = np.clip((u * .5 + .5) * (l - 1), 0, l - 1.01), np.clip(w * (h - 1), 0, h - 1.01); i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j; return a[j, i] * (1 - fx) * (1 - fy) + a[j, i + 1] * fx * (1 - fy) + a[j + 1, i] * (1 - fx) * fy + a[j + 1, i + 1] * fx * fy
MUSO = {}
def testa(nome, placca, base, alto, sotto=.006, nu=31, nv=35):
    """Testa di drago: corna, fronte, canna del naso, mascella. base(U, W) -> punti d'appoggio, versi in fuori, pesi (None = quelli della piastra)."""
    U, W = np.meshgrid(np.linspace(-.80, .80, nu), np.linspace(.115, .60, nv)); H = muso_a(U, W); c = H - .205; f = []
    P0, uv, pesi = Carta(placca, 'tav')(np.stack([U * .5 + .5, W], -1)); B, N, w = base(U, W, P0); s = np.clip((H - .17) / .42, 0, 1).ravel() ** .8
    P = B + N * (alto * (.18 + .82 * s))[:, None]; q = np.stack([U, W], -1).reshape(-1, 2); X = np.c_[P, uv, B, N, np.stack([*(w or pesi).values()], 1)]; c = c.ravel(); X = X.copy(); C = c.copy()
    for a, b in [(i, i + 1) for i in range(nu * nv) if (i + 1) % nu] + [(i, i + nu) for i in range(nu * (nv - 1))]:      # il contorno passa dove finisce il muso, non a scalini
        if (c[a] > 0) != (c[b] > 0):
            i, o = (a, b) if abs(c[a]) < abs(c[b]) else (b, a); t = c[i] / (c[i] - c[o])
            if C[i] != 0: X[i] = X[i] + (X[o] - X[i]) * t; C[i] = 0
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i; q = (a, a + 1, a + nu + 1, a + nu)
            for g in ((q,) if C[list(q)].min() >= 0 else ((q[0], q[1], q[2]), (q[0], q[2], q[3]), (q[1], q[2], q[3]), (q[0], q[1], q[3]))):
                if C[list(g)].min() >= 0 and C[list(g)].max() > 0: f.append(g); break
    # solo l'isola più grande: i denti staccati restano dipinti
    capo = list(range(nu * nv)); su = lambda i: i if capo[i] == i else su(capo[i])
    for g in f:
        for k in g[1:]: capo[su(k)] = su(g[0])
    n = {}; [n.__setitem__(su(g[0]), n.get(su(g[0]), 0) + 1) for g in f]; m = max(n, key=n.get); f = [g for g in f if su(g[0]) == m]
    if (normali_vertici(X[:, :3], f) * X[:, 8:11]).sum() < 0: f = [g[::-1] for g in f]
    e = orlo_di(f); us = sorted({i for g in f for i in g}); k = {i: j for j, i in enumerate(us)}; b = sorted({i for x in e for i in x}); kb = {i: len(us) + j for j, i in enumerate(b)}; v = np.vstack([X[us, :3], X[b, 5:8] - X[b, 8:11] * sotto]); Y = X[us + b]
    F = [tuple(k[i] for i in g) for g in f] + [(k[y], k[x], kb[x], kb[y]) for x, y in e]; return nuovo(nome, v, F, Y[:, 3:5], {o: Y[:, 11 + i].copy() for i, o in enumerate((w or pesi))}, placca, 55)
def orlo_di(f):
    e = {}
    for q in f:
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    return list(e)
def cordone(nome, p, r, dentro=.0034, tieni=None):
    """Bordo grosso: un cordone mezzo tondo lungo il contorno della lamina, con l'oro che il bordo ha già dipinto."""
    F = p.f[:p.extra.get('dritto', len(p.f))]; N_ = normali_vertici(p.v, F); suc = dict(orlo_di(F)); v, f, uv, W = [], [], [], {k: [] for k in p.pesi}; ang = np.radians([-75, -20, 40, 100, 160]); n = len(ang)
    while suc:
        g = [next(iter(suc))]
        while g[-1] in suc: g.append(suc.pop(g[-1]))
        chiuso = g[0] == g[-1]; g = g[:-1] if chiuso else g; P = p.v[g]; ok = [0]
        for i in range(1, len(g)):      # punti troppo vicini fra loro si saltano, gli spigoli no
            a, b = norm(P[i] - P[ok[-1]] + 1e-9), norm(P[(i + 1) % len(g)] - P[i] + 1e-9)
            if np.linalg.norm(P[i] - P[ok[-1]]) > .010 or (a @ b < .9 and np.linalg.norm(P[i] - P[ok[-1]]) > .0035): ok.append(i)
        g = [g[i] for i in ok]
        if len(g) < 6: continue
        P, N, q = p.v[g], N_[g], p.uv[g]; T = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if chiuso else norm(np.gradient(P, axis=0)); B = norm(np.cross(T, N)); t = np.roll(q, -1, 0) - np.roll(q, 1, 0) if chiuso else np.gradient(q, axis=0); d = np.stack([-t[:, 1], t[:, 0]], 1); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; o = len(v)
        ar = sum((lambda q: (q[1] - q[0])[0] * (q[2] - q[0])[1] - (q[1] - q[0])[1] * (q[2] - q[0])[0])(p.uv[list(k[:3])]) for k in F); segno = np.sign(ar); d = d * segno      # verso il dentro anche se la pittura è girata
        for i in range(len(g)):
            for a in ang: v.append(P[i] - N[i] * r * .35 + (N[i] * math.cos(a) + B[i] * math.sin(a)) * r); uv.append(q[i] + d[i] * dentro); [W[k].append(p.pesi[k][g[i]]) for k in W]
        for i in range(len(g) if chiuso else len(g) - 1):
            a, b = o + i * n, o + ((i + 1) % len(g)) * n
            if tieni is not None and not (tieni(P[i]) and tieni(P[(i + 1) % len(g)])): continue
            f += [(a + j, a + j + 1, b + j + 1, b + j) for j in range(n - 1)]
    v = np.array(v); us = sorted({i for q in f for i in q}); k = {i: j for j, i in enumerate(us)}; q = nuovo(nome, v[us], [tuple(k[i] for i in x) for x in f], np.array(uv)[us], {a: np.array(b)[us] for a, b in W.items()}, p, 80)
    return q
def fuori(q, asse):
    """facce del cordone voltate dalla parte del pezzo pieno: si controlla che guardino via dal suo centro"""
    n = normali_vertici(q.v, q.f); 
    if (n * asse).sum() < 0: q.f = [x[::-1] for x in q.f]
    return q
def applica(pz, c):
    """I pezzi nuovi, a sinistra e a destra, in fondo alla lista."""
    P = {p.nome: p for p in pz}; A, d, Lg, x, y = c.avamb; L = []; raggi = lambda p: norm((p - A) - np.outer((p - A) @ d, d)); pl = P['placca_l']
    L.append(testa('drago_l', pl, lambda U, W, p: (p, raggi(p), None), .021))
    # cinghie del bracciale: la striscia rossa già dipinta si alza dal cuoio
    b = P['bracciale_l']; C = Carta(b, 'tav')
    for i, q in enumerate((.14, .52, .86)):
        for j, (a0, a1, n) in enumerate(((.775, .9995, 8), (.0005, .56, 17))):
            a = np.linspace(a0, a1, n); m = .0112 / .22; righe = [(-m, -.001), (-m, .0036), (-m * .72, .0052), (m * .72, .0052), (m, .0036), (m, -.001)]; v, uv, w = C(np.stack([np.repeat(np.clip(q + np.array([r[0] for r in righe]), 0, 1)[None], n, 0), np.repeat(a[:, None], 6, 1)], -1)); v = v + raggi(v) * np.tile([r[1] for r in righe], n)[:, None]
            s = nuovo(f'tira{i}{j}_l', v, [(k * 6 + h, k * 6 + h + 1, k * 6 + h + 7, k * 6 + h + 6) for k in range(n - 1) for h in range(5)], uv, w, b, 40); L.append(fuori(s, raggi(v)))
        f = P[f'fibb_{"fgh"[i]}_l'], P[f'fibb_{"fgh"[i]}_r']; t = raggi(f[0].v.mean(0)[None])[0] * .0050; f[0].v = f[0].v + t; f[1].v = f[1].v + t * V(-1, 1, 1)
    # testa di drago sullo stinco, sotto lo scudo del ginocchio
    K = np.array(sorted(gambe.RG)); t = bvh_pezzi(P['ala_l'], P['schiniero_l'])
    def stinco(U, W, p):
        th = U * .66; z = .447 - (W - .115) / .485 * .150; cen = np.array([gambe.ax(k) + V(0, np.interp(k, K[:, 0], K[:, 4]), 0) for k in z[:, 0]])[:, None] * V(1, 1, 0) + np.stack([0 * z, 0 * z, z], -1); di = np.stack([np.sin(th), -np.cos(th), 0 * th], -1); R = np.zeros(U.shape)
        for i in np.ndindex(U.shape): h = t.ray_cast(Vector(cen[i] + di[i] * .3), Vector(-di[i]), .3); R[i] = .3 - h[3] if h[0] is not None else .09
        for _ in range(12): Q = np.pad(R, 1, mode='edge'); R = np.maximum(R, (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4)
        n = (di + V(0, 0, .12)).reshape(-1, 3); return (cen + di * (R + .001)[..., None]).reshape(-1, 3), norm(n), {'calf_l': np.ones(U.size)}
    L.append(testa('dragos_l', pl, stinco, .034, .012))
    for nome, k, r in (('placca_l', 'orlo_l', .0050), ('dorso_l', 'orlod_l', .0032), ('ala_l', 'orloa_l', .0046), ('schiniero_l', 'orlos_l', .0040), ('cavigliera_l', 'orloc_l', .0046)): p = P[nome]; L.append(cordone(k, p, r, .0070 if nome == 'placca_l' else .0034))
    for p in L: pz.append(p)
    for p in L: s = p.specchia(p.nome[:-2] + '_r'); s.gemello, s.rett, s.ppm = p.gemello, p.rett, p.ppm; pz.append(s)
    print('volumi', {p.nome: sum(len(q) - 2 for q in p.f) for p in L})
