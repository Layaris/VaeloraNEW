"""Bracciale e schiniere del Guerriero con volume vero: testa di drago modellata sopra la piastra, bordo grosso a cordone, cinghie con lo spessore. 29/12/2026: prima era tutto rilievo di luce.
Si applica dopo la pittura e prima della maglia: ogni pezzo nuovo riusa la pittura del pezzo su cui poggia, quindi immagini e rettangoli non cambiano e non pesa una texture in più."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import teschio
from geo import Pezzo, V, norm, normali_vertici, bvh_pezzi, liscio
import gambe, busto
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
def orlo_di(f):
    e = {}
    for q in f:
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    return list(e)
def dipinta(p, q, d):
    """il punto della pittura un poco dentro il bordo; se lì non c'è niente di dipinto si prova dall'altra parte, se no si resta sull'orlo: fuori ci sono i colori di un altro pezzo"""
    o = p
    while o.gemello is not None: o = o.gemello
    m = getattr(o, 'maschera', None)
    if m is None: return q + d
    for k in (1, .5, -1, -.5):
        x = q + d * k; j, i = int(x[0] / o.dim[0] * o.rett[2] + o.margine), int(x[1] / o.dim[1] * o.rett[3] + o.margine)
        if 1 < i < m.shape[0] - 2 and 1 < j < m.shape[1] - 2 and m[i - 1:i + 2, j - 1:j + 2].all(): return x
    return q
def cordone(nome, p, r, dentro=.0034, tieni=None):
    """Bordo grosso: un cordone mezzo tondo lungo il contorno della lamina, con l'oro che il bordo ha già dipinto."""
    F = p.f[:p.extra.get('dritto', len(p.f))]; N_ = normali_vertici(p.v, F); suc = dict(orlo_di(F)); v, f, uv, W = [], [], [], {k: [] for k in p.pesi}; ang = np.radians([-75, -20, 40, 100, 160]); n = len(ang)
    onda = lambda k: .62 + .38 * math.sin(k * .9 + len(v) * .7) * math.sin(k * .37 + 1.3)
    buio = lambda k: 1 + 1.6 * float(liscio(.16, -.08, .6 * math.sin(k * .55 + .8) + .6 * math.sin(k * .21 + 2)))      # a tratti il cordone prende la pittura scura di dentro: oro consumato, non una riga sola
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
            for a in ang: v.append(P[i] - N[i] * r * .35 + (N[i] * math.cos(a) + B[i] * math.sin(a)) * r * (.56 + .76 * onda(i))); uv.append(dipinta(p, q[i], d[i] * dentro * buio(i))); [W[k].append(p.pesi[k][g[i]]) for k in W]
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
def bracciale_stretto(p, c):
    """La piastra del bracciale, un quarto più stretta: in alto uno scudetto che finisce a punta oltre il gomito, due coste sotto il teschio, l'orlo svasato sul polso. Ritorna dove si appoggia il teschio (x, y in metri) e i versi."""
    A, d, Lg, x, y = c.avamb; av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); fu = np.cross(d, av); fu = -fu if fu[0] < 0 else fu; K = np.array(busto.RB); n = len(p.v) // 2
    def G(u, w, basso=0.):
        b = np.abs(u); q = u * np.interp(w, [0, .05, .12, .22, .34, .50, .70, .80, .90, 1], [.16, .52, .80, .92, .84, .66, .62, .68, .86, .74]) + .34; t = 1 + w - (.058 * (1 - b) + .012) / Lg * liscio(.15, 0, w) + .020 / Lg * liscio(.86, 1, w) * (1 - b); co = np.exp(-((b - .34) / .11) ** 2) * liscio(.44, .54, w) * liscio(.88, .82, w)
        r = np.interp(np.maximum(1 + w, 1.1), K[:, 0], K[:, 1]) + .0085 + .006 * np.maximum(0, 1 - b * 1.6) + .0045 * co + .013 * liscio(.17, 0, w) + .010 * liscio(.80, 1, w) ** 2 - basso; D = fu * np.cos(q)[:, None] + av * np.sin(q)[:, None]; return A + d * (Lg * (t - 1))[:, None] + D * r[:, None], D
    u, w = p.att['tav'][:, 0] * 2 - 1, p.att['tav'][:, 1]; p.v = np.vstack([G(u[:n], w[:n])[0], G(u[n:], w[n:], .005)[0]])
    def appoggio(x, y):      # la testa di drago si appoggia al cilindro della piastra, non al suo contorno: le corna possono uscire di lato
        w = np.maximum(TESTA + y / Lg, .02); s = np.interp(w, [0, .05, .12, .22, .34, .50, .70, .80, .90], [.80, .80, .80, .92, .84, .66, .62, .68, .86]) * .062; P, D = G(np.clip(x / s, -1, 1), w); q = x / .062 + .34; D = fu * np.cos(q)[:, None] + av * np.sin(q)[:, None]; R = ((P - A) - np.outer((P - A) @ d, d)); return A + d * (Lg * (TESTA + y / Lg))[:, None] + D * np.linalg.norm(R, axis=1)[:, None], D
    return appoggio, None
CORNA = {}
TESTA = .150      # dove comincia il teschio lungo la piastra; la pittura (pittura.d_placca) legge lo stesso numero
def teschio_su(nome, placca, appoggio, _, Lg, pesi=None):
    v, q, F = teschio.maglia(corna_=pesi is None, filo=None if pesi is None else teschio.FILO_BASSO); P, N = appoggio(v[:, 0] / 1e3, v[:, 1] / 1e3); X = P + N * (v[:, 2:] * (1.22 if pesi is None else 1.) / 1e3); _, uv, w = Carta(placca, 'tav')(np.stack([.5 + q[:, 0] / 96, TESTA + q[:, 1] / 1e3 / Lg], 1))
    if pesi is None:
        i0, n0 = teschio.corna(); o = placca.gemello or placca; q0 = uv[len(uv) + i0:len(uv) + i0 + n0] / np.asarray(o.dim) * np.array(o.rett[2:]) + np.array(o.rett[:2]); CORNA.update(corna=[*(q0.min(0) - .6), *(q0.max(0) + .6)])      # dove leggono la pittura: finisci.mjs le riconosce da lì e non le semplifica
    versi = lambda k: sum(np.cross(X[f[1]] - X[f[0]], X[f[2]] - X[f[0]]) @ N[f[0]] for f in k); F = F if versi(F[:900]) > 0 else [f[::-1] for f in F]; return nuovo(nome, X, F, uv, {k: np.full(len(v), float(x)) for k, x in pesi.items()} if pesi else w, placca, 48)
def colletto(v):
    """Il bavero in piedi della tavola: una fascia sola, pari dietro e sui lati, che scende verso la gola senza corna e sta vicina al collo. v: 42 file da 6 punti, dritto e rovescio."""
    n = len(v) // 2; G = np.array(v[:n]).reshape(-1, 6, 3); sp = v[n:] - v[:n]; B = G[:, 0]; y = B[:, 1]; w = liscio(-.112, -.088, y); T = G[:, 5].copy()
    T[:, 2] = np.interp(y, [-.114, -.096, -.081, -.068, -.051, -.02, .02, .05], [1.548, 1.572, 1.603, 1.631, 1.656, 1.673, 1.679, 1.679]); T[:, 0] *= np.interp(y, [-.10, -.068, -.03, .02, .045], [1, .94, .89, .91, 1]); T[:, 1] -= .004 * liscio(.02, .05, y)
    for j in range(6): t = j / 5; Q = B + (T - B) * t; Q = Q + norm(B * V(1, 1, 0)) * (.0035 * (1 - t) * liscio(-.02, .03, B[:, 1:2])); Q = Q + np.sign(B[:, :1]) * V(1, 0, 0) * (.004 * math.sin(math.pi * t)) * liscio(.012, .040, np.abs(B[:, :1])); G[:, j] = G[:, j] + (Q - G[:, j]) * w[:, None]
    g = G.reshape(-1, 3); return np.vstack([g, g + sp])
def applica(pz, c):
    """I pezzi nuovi, a sinistra e a destra, in fondo alla lista."""
    P = {p.nome: p for p in pz}; A, d, Lg, x, y = c.avamb; L = []; raggi = lambda p: norm((p - A) - np.outer((p - A) @ d, d)); pl = P['placca_l']
    L.append(teschio_su('drago_l', pl, *bracciale_stretto(pl, c), Lg))
    # cinghie del bracciale: la striscia rossa già dipinta si alza dal cuoio
    b = P['bracciale_l']; C = Carta(b, 'tav')
    for i, (q, la) in enumerate(((.14, .0195), (.52, .0085), (.86, .0120))):      # larga in alto, sottile al centro, media al polso
        for j, (a0, a1, n) in enumerate(((.790, .9995, 7), (.0005, .60, 18))):
            a = np.linspace(a0, a1, n); m, g_ = .0106 / .22, la / .22; righe = [(-1, -.001), (-1, .0036), (-.72, .0056), (.72, .0056), (1, .0036), (1, -.001)]; Q = lambda m: np.stack([np.repeat(np.clip(q + m * np.array([r[0] for r in righe]), 0, 1)[None], n, 0), np.repeat(a[:, None], 6, 1)], -1); v = C(Q(g_))[0]; _, uv, w = C(Q(m)); v = v + raggi(v) * np.tile([r[1] for r in righe], n)[:, None]
            s = nuovo(f'tira{i}{j}_l', v, [(k * 6 + h, k * 6 + h + 1, k * 6 + h + 7, k * 6 + h + 6) for k in range(n - 1) for h in range(5)], uv, w, b, 40); L.append(fuori(s, raggi(v)))
        if i == 0:      # sei borchie di bronzo sulla cinghia alta
            for a0 in np.linspace(.07, .50, 6):
                o, _, w = C([[q, a0]]); t_ = raggi(o)[0]; e1 = d; e2 = np.cross(t_, e1); g = np.arange(6) * math.pi / 3; v = np.vstack([o + t_ * .0045 + (np.outer(np.cos(g), e1) + np.outer(np.sin(g), e2)) * .0056, o + t_ * .0080 + (np.outer(np.cos(g), e1) + np.outer(np.sin(g), e2)) * .0034, o + t_ * .0092]); F_ = [(k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k) for k in range(6)] + [(6 + k, 6 + (k + 1) % 6, 12) for k in range(6)]; n_ = np.cross(v[1] - v[0], v[7] - v[0]); F_ = F_ if n_ @ (v[0] - o[0]) > 0 else [x[::-1] for x in F_]
                L.append(nuovo(f'borchia{round(a0 * 100)}_l', v, F_, C([[q, .5 / 7]] * 13)[1], {k_: np.repeat(x, 13) for k_, x in w.items()}, b, 40))
        f = P[f'fibb_{"fgh"[i]}_l'], P[f'fibb_{"fgh"[i]}_r']; t = raggi(f[0].v.mean(0)[None])[0] * .0022; f[0].v = f[0].v + t; f[1].v = f[1].v + t * V(-1, 1, 1)
    # la belva sta sulla ginocchiera; lo stinco resta pulito con due coste, alla caviglia una punta
    cx = gambe.ax(.495)[0] + .006
    for n in ('scudo', 'scudetto'):      # ali dello scudo meno piegate indietro: col ginocchio piegato affondavano nei calzoni e restava fuori solo il muso
        for l, s in (('l', 1), ('r', -1)): p = P[f'{n}_{l}']; p.v = p.v - V(0, 1, 0) * (.45 * .062 / .080 * np.abs(p.v[:, 0] * s - cx))[:, None]
    t = bvh_pezzi(P['scudo_l'], P['scudetto_l'])
    def ginocchio(x, y):
        z = .520 + .050 - y * .70; X = np.linspace(-.05, .05, 13); Z = np.linspace(.455, .60, 15); R = np.array([[(lambda h: -h.y if h else np.nan)(t.ray_cast(Vector((cx + a, -.5, b)), Vector((0, 1, 0)))[0]) for a in X] for b in Z]); R = np.where(np.isnan(R), np.nanmin(R), R)
        for _ in range(5): Q = np.pad(R, 1, mode='edge'); R = (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4
        i, j = np.clip((z - Z[0]) / (Z[1] - Z[0]), 0, 13.99), np.clip((x * .80 - X[0]) / (X[1] - X[0]), 0, 11.99); a, b = i.astype(int), j.astype(int); f, g = i - a, j - b; r = (R[a, b] * (1 - g) + R[a, b + 1] * g) * (1 - f) + (R[a + 1, b] * (1 - g) + R[a + 1, b + 1] * g) * f; return np.stack([cx + x * .80, -r - .001, z], 1), np.tile(norm(V(0, -1, .10)), (len(x), 1))
    L.append(teschio_su('dragos_l', pl, ginocchio, None, Lg, {'calf_l': 1.0}))
    s = P['schiniero_l']; C = Carta(s, 'uw'); r_ = lambda p: norm((p - np.array([gambe.ax(z) for z in p[:, 2]])) * V(1, 1, 0))
    for k, lato in enumerate((-1, 1)):
        n = 9; w_ = np.linspace(.10, .93, n); u0 = lato * np.interp(w_, [0, .5, 1], [.50, .40, .36]); righe = [(-1, -.001), (-.8, .0042), (0, .0062), (.8, .0042), (1, -.001)]; q = np.stack([np.stack([u0 + a * .062, w_], 1) for a, _ in righe], 1); v, uv, w = C(q); v = v + r_(v) * np.tile([b for _, b in righe], n)[:, None]
        o = nuovo(f'costa{k}_l', v, [(i * 5 + h, i * 5 + h + 1, i * 5 + h + 6, i * 5 + h + 5) for i in range(n - 1) for h in range(4)], uv, w, s, 30); L.append(fuori(o, r_(v)))
    p = P['cavigliera_l']; a = np.abs(p.att['uw'][:, 0]); w_ = p.att['uw'][:, 1]; k = np.clip(1 - a / .62, 0, 1); p.v = p.v + r_(p.v) * (.011 * k * (1 - .35 * w_))[:, None] + V(0, 0, .016) * (np.clip(1 - a / .40, 0, 1) * (1 - w_))[:, None]
    for nome, k, r in (('placca_l', 'orlo_l', .0030), ('dorso_l', 'orlod_l', .0022), ('ala_l', 'orloa_l', .0028), ('schiniero_l', 'orlos_l', .0026), ('cavigliera_l', 'orloc_l', .0030)): p = P[nome]; L.append(cordone(k, p, r, p.extra.get('filo', .0022)))
    # fibbie delle scarpe posate sul cuoio (viste di taglio erano aghi per aria); colletto dritto e più alto, come nella tavola
    for n in ('fibb_d', 'fibb_e'):
        for l, s in (('l', 1), ('r', -1)): P[f'{n}_{l}'].v = P[f'{n}_{l}'].v - norm(V(.75 * s, -.10, .65)) * .0105
    for l in 'lr': P['bavero_' + l].v = colletto(P['bavero_' + l].v)
    for p in L: pz.append(p)
    for p in L: s = p.specchia(p.nome[:-2] + '_r'); s.gemello, s.rett, s.ppm = p.gemello, p.rett, p.ppm; pz.append(s)
    print('volumi', {p.nome: sum(len(q) - 2 for q in p.f) for p in L})
