"""Mattoni degli abiti: gusci dal corpo, maniche, gonne, pannelli, fasce, calzoni a sbuffo, stivali. Tutto ricavato dal corpo in posa e simulato."""
import os, math, hashlib, pickle, copy
import numpy as np
from geo import *
from stoffa import *
MEMORIA = [None]          # cartella dove si conservano le simulazioni già fatte
def ricorda(chiave, f):
    """Una simulazione uguale non si rifà: si rilegge."""
    h = hashlib.md5(); 
    def giu(x):
        if isinstance(x, np.ndarray): h.update(np.round(x, 5).astype(np.float32).tobytes())
        elif isinstance(x, (list, tuple)): h.update(b'['); [giu(i) for i in x]
        elif isinstance(x, dict): [(giu(k), giu(x[k])) for k in sorted(x)]
        else: h.update(repr(x).encode())
    giu(chiave); p = os.path.join(MEMORIA[0], h.hexdigest() + '.pkl')
    if os.path.exists(p): return pickle.load(open(p, 'rb'))
    r = f(); pickle.dump(r, open(p, 'wb')); return r
def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p
def pesi_corpo(c, p, solo=None, giri=2):
    """Pesi del corpo vicino, sfumati lungo la stoffa."""
    w = c.pesi(p.v)
    if not solo: w = {k: x for k, x in w.items() if not k.startswith(('thumb', 'index', 'middle', 'ring', 'pinky'))}; t = np.maximum(sum(w.values()), 1e-9); w = {k: x / t for k, x in w.items()}      # la stoffa non segue mai le dita: una mano appoggiata si stacca senza portarsela via
    if solo: 
        w = {k: x for k, x in w.items() if k.startswith(solo)}; t = sum(w.values()); ok = t > .05; w = {k: np.where(ok, x / np.maximum(t, 1e-9), 0) for k, x in w.items()}
        if not ok.all():      # punti vicini ad altre parti del corpo: il peso arriva dai vertici accanto
            a = np.array([(q[i], q[(i+1) % len(q)]) for q in p.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]])
            for _ in range(200):
                if ok.all(): break
                n_ = np.bincount(a[:, 0], ok[a[:, 1]].astype(float), len(p.v)); f_ = ~ok & (n_ > 0)
                if not f_.any(): break
                for k in w: w[k][f_] = (np.bincount(a[:, 0], w[k][a[:, 1]] * ok[a[:, 1]], len(p.v)) / np.maximum(n_, 1))[f_]
                ok = ok | f_
            if ok.any() and not ok.all():      # un pezzetto staccato tutto lontano da quelle ossa: prende i pesi del punto buono più vicino
                b_, n_ = np.where(ok)[0], np.where(~ok)[0]; q = b_[((p.v[n_][:, None] - p.v[b_][None]) ** 2).sum(-1).argmin(1)]
                for k in w: w[k][n_] = w[k][q]
    if giri:
        a = np.array([(q[i], q[(i+1) % len(q)]) for q in p.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]]); g = np.maximum(np.bincount(a[:, 0], minlength=len(p.v)), 1)
        for k in w:
            for _ in range(giri): w[k] = .5 * w[k] + .5 * np.bincount(a[:, 0], w[k][a[:, 1]], len(p.v)) / g
    p.pesi = w; return p

# ------------------------------------------------------------------ gusci dal corpo
def parte_corpo(c, nome, tieni, mat, **k):
    """Pezzo dalle facce del corpo scelte, con le UV del corpo portate in metri."""
    ke, v, uv, f, pes = {}, [], [], [], []
    for i in np.where(tieni)[0]:
        q = []
        for vi, u in zip(c.f[i], c.uv[i]):
            key = (vi, round(u[0], 5), round(u[1], 5))
            if key not in ke: ke[key] = len(v); v.append(c.v[vi]); uv.append(u); pes.append(vi)
            q.append(ke[key])
        f.append(tuple(q))
    v, uv = np.array(v), np.array(uv); d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]
    a3 = sum(np.linalg.norm(np.cross(v[q[2]] - v[q[0]], v[q[-1]] - v[q[1]])) for q in f); au = sum(abs(d2(uv[q[2]] - uv[q[0]], uv[q[-1]] - uv[q[1]])) for q in f); ku = math.sqrt(a3 / au); uv = uv * V(ku, -ku)
    base = uv * V(1 / ku, -1 / ku); uv = isole(uv, f)
    p = Pezzo(nome, v, f, uv, mat, {n: w[pes] for n, w in c.w.items() if w[pes].max() > .001}, **k); p.dal_corpo = np.array(pes); p.att = {'uvb': base, 'cuci': cucitura_collo(c)[p.dal_corpo]}; p.extra['N'] = normali_vertici(c.v, c.f)[p.dal_corpo]; return p
def facce_testa(c):
    u = np.array([np.mean(u, 0) for u in c.uv]); b = np.array([abs(c.v0[q[0]][0]) > .135 or c.v0[q[0]][2] < c.ossa0['neck_01'][1][2] - .20 for q in c.f]); return (u[:, 0] > .64) & (u[:, 1] > .15) & (u[:, 1] < .83) & ~b        # nello stesso riquadro c'è anche un pezzo di braccio
def facce_interne(c, basso=True): z = c.ossa0['neck_01'][1][2] + .05 if basso else c.ossa0['head'][1][2] + .02; return ~facce_testa(c) & np.array([c.v0[q[0]][2] > z for q in c.f])       # bocca e orbite: non sono né pelle in vista né busto
def facce_volto(c):
    """La parte davanti del capo, dalle orecchie al mento: ha la pittura più fitta di tutte."""
    m = np.array([c.v0[list(q)].mean(0) for q in c.f]); e = (c.parti['helper-l-eye'][0].mean(0) - c.P0['head']) @ c.D0['head'] + c.ossa0['head'][1]; return facce_testa(c) & (m[:, 1] < e[1] + .062) & (np.abs(m[:, 0]) < .072) & (m[:, 2] > e[2] - .135) & (m[:, 2] < e[2] + .085)
def cucitura_collo(c):
    """Distanza di ogni punto dai tagli tra i pezzi di pelle: lì le due pitture diventano uguali."""
    if not hasattr(c, 'cuci'):
        e = (c.parti['helper-l-eye'][0].mean(0) - c.P0['head']) @ c.D0['head'] + c.ossa0['head'][1]
        dentro = facce_interne(c, False)       # palpebre, narici e labbra confinano con l'interno: non sono tagli
        def taglio(t): a = {i for q, k in zip(c.f, t) if k for i in q}; b = {i for q, k, z in zip(c.f, t, dentro) if not k and not z for i in q}; B = c.v0[sorted(a & b)]; return B[~((np.abs(B[:, 0]) < .04) & (B[:, 1] < e[1] + .035) & (B[:, 2] < e[2] - .03))]      # il giro della bocca non è un taglio
        d = lambda B: np.array([np.sqrt(((B - p) ** 2).sum(1).min()) for p in c.v0]); c.cuci = np.minimum(d(taglio(facce_testa(c))), d(taglio(facce_volto(c))) * 1.6)
    return c.cuci
def isole(uv, f, aria=.012):
    """Le isole delle UV del corpo sono sparse: si riaccostano a scaffale, così il pezzo occupa poco atlante."""
    pa = np.arange(len(uv))
    def su(i):
        while pa[i] != i: pa[i] = pa[pa[i]]; i = pa[i]
        return i
    for q in f:
        for i in q[1:]: pa[su(i)] = su(q[0])
    r = np.array([su(i) for i in range(len(uv))]); us = [np.where(r == k)[0] for k in np.unique(r)]; uv = uv.copy(); D = [uv[u].max(0) - uv[u].min(0) for u in us]
    if len(us) == 1: return uv
    W = max(max(d[0] for d in D), math.sqrt(sum((d[0] + aria) * (d[1] + aria) for d in D)) * 1.05); x = y = h = 0.
    for i in sorted(range(len(us)), key=lambda i: -D[i][1]):
        if x + D[i][0] > W + 1e-6: x = 0; y += h + aria; h = 0
        uv[us[i]] += V(x, y) - uv[us[i]].min(0); x += D[i][0] + aria; h = max(h, D[i][1])
    return uv
def centri(c): return np.array([c.v[list(q)].mean(0) for q in c.f])
def braccio_t(c, P, k):
    """Quanto un punto è lungo il braccio k: 0 spalla, 1 gomito, 2 polso; e la distanza dall'asse."""
    S, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); out = np.full(len(P), 9.); t = np.zeros(len(P))
    for i, (a, b) in enumerate(((S, E), (E, W))):
        u = ((P - a) @ (b - a)) / ((b - a) @ (b - a)); lo, hi = (-9, 1) if i == 0 else (0, 9); u = np.clip(u, lo, hi); d = np.linalg.norm(P - (a + np.clip(u, 0, 1)[:, None] * (b - a)), axis=1); q = d < out; t = np.where(q, i + u, t); out = np.where(q, d, out)
    return t, out
def zona(c, P=None):
    """Per ogni punto del corpo (o vicino) la parte dominante: 'testa', 'busto', 'braccio_l', 'mano_l', 'gamba_l'..."""
    nomi = list(c.w); M = np.stack([c.w[k] for k in nomi], 1); return np.array(nomi)[M.argmax(1)]

def salda(v): _, a, b = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); return a, b.ravel()
def spiana_petto(c, v, f, giri=14):
    """Sul petto la maglia del corpo è ad anelli e la stoffa simulata li ricalca: lì si stende."""
    N = c.ossa['neck_01'][1]; C = c.centro(N[2] - .20); p = [V(C[0] + g * .095, 0, N[2] - .19) for g in (-1, 1)]; w = np.max([liscio(.120, .060, np.hypot(v[:, 0] - q[0], v[:, 2] - q[2])) for q in p], 0) * (v[:, 1] < C[1] - .02)
    if w.max() < .01: return v
    a, b = salda(v); g = [tuple(b[i] for i in x) for x in f]; u = v[a]; k = w[a][:, None]; e = {}
    for x in g:
        for i in range(len(x)):
            q = (x[i], x[(i+1) % len(x)])
            if q[0] != q[1] and e.pop(q[::-1], None) is None: e[q] = 1
    k[[i for q in e for i in q]] = 0      # il bordo dell'apertura resta sotto il bavero
    for _ in range(giri): u = u * (1 - k) + liscia(u, g, 8, .5) * k
    return petto_unico(c, u[b]) if c.sch['sesso'] == 'f' else u[b]
def petto_unico(c, v):
    """La stoffa di una veste non segue due rilievi: tesa da un lato all'altro del petto fa una curva sola, e sotto scende verso la cintura."""
    N = c.ossa['neck_01'][1]; z0, z1 = c.ossa['spine_01'][1][2] + .05, N[2] - .075; C = c.centro(N[2] - .20); x = v[:, 0] - C[0]; ok = (v[:, 2] > z0 - .02) & (v[:, 2] < z1 + .02) & (np.abs(x) < .165) & (v[:, 1] < C[1])
    for k in 'lr': t, d = braccio_t(c, v, k); ok &= ~((t > .10) & (d < .075))
    if ok.sum() < 40: return v
    X, Z = np.arange(-.15, .1501, .0125), np.arange(z0, z1, .0125); G = np.full((len(Z), len(X)), np.nan); I, J = np.round((v[ok, 2] - z0) / .0125).astype(int), np.round((x[ok] + .15) / .0125).astype(int)
    for i, j, y in zip(I, J, v[ok, 1]):
        if 0 <= i < len(Z) and 0 <= j < len(X): G[i, j] = np.nanmin([G[i, j], y])
    for i in range(len(Z)): m = ~np.isnan(G[i]); G[i] = np.interp(X, X[m], G[i][m]) if m.sum() > 2 else np.nan
    m = ~np.isnan(G[:, 0]); G = np.stack([np.interp(Z, Z[m], G[m, j]) for j in range(len(X))], 1)
    def guscio(a, y):      # inviluppo convesso verso il davanti (y più piccola)
        h = []
        for p in zip(a, y):
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0: h.pop()
            h.append(p)
        return np.interp(a, [p[0] for p in h], [p[1] for p in h])
    L = lambda A: (lambda B: (np.pad(B, ((1, 1), (0, 0)), 'edge')[:-2] + 2 * B + np.pad(B, ((1, 1), (0, 0)), 'edge')[2:]) / 4)((np.pad(A, ((0, 0), (1, 1)), 'edge')[:, :-2] + 2 * A + np.pad(A, ((0, 0), (1, 1)), 'edge')[:, 2:]) / 4)
    H = G.copy()
    for _ in range(10): H = L(H)
    H = np.stack([guscio(X, q) for q in H]); H = H * .45 + np.stack([guscio(Z, H[:, j]) for j in range(len(X))], 1) * .55
    for _ in range(5): H = L(H)
    D = np.maximum(0, H - G + .002)      # mai verso il corpo: sotto c'è la camicia
    for _ in range(3): Q = np.pad(D, 1, 'edge'); D = np.max([Q[1 + a:Q.shape[0] - 1 + a, 1 + b:Q.shape[1] - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], 0)
    for _ in range(6): D = L(D)
    H = H - D
    fi, fj = np.clip((v[:, 2] - z0) / .0125, 0, len(Z) - 1.001), np.clip((x + .15) / .0125, 0, len(X) - 1.001); i, j = fi.astype(int), fj.astype(int); a, b = fi - i, fj - j; bil = lambda A: A[i, j] * (1 - a) * (1 - b) + A[i + 1, j] * a * (1 - b) + A[i, j + 1] * (1 - a) * b + A[i + 1, j + 1] * a * b
    w = ok * liscio(z0, z0 + .05, v[:, 2]) * liscio(z1, z1 - .04, v[:, 2]) * liscio(.150, .105, np.abs(x)) * liscio(.05, .03, v[:, 1] - bil(G)); v = v.copy(); v[:, 1] += w * (bil(H) - v[:, 1] - .0 + np.clip(v[:, 1] - bil(G), 0, .01) * .5); return v
def spiana_giunti(c, v, f):
    """Su spalla, ascella e gomito la stoffa simulata si pizzica e fa macchie scure: lì si stira, lasciando le pieghe grandi."""
    w = np.zeros(len(v))
    for k in 'lr':
        S, E = c.ossa['upperarm_' + k][1], c.ossa['lowerarm_' + k][1]
        for q, a, b in ((S, .17, .08), (S + (E - S) * .35, .13, .07), (E, .11, .05)): w = np.maximum(w, liscio(a, b, np.linalg.norm(v - q, axis=1)))
    if w.max() < .01: return v
    a, b = salda(v); g = [tuple(b[i] for i in x) for x in f]; u = v[a]; k = np.maximum(w[a], .15)[:, None] * .85; e = {}
    for x in g:
        for i in range(len(x)):
            j, l = x[i], x[(i+1) % len(x)]
            if (l, j) in e: e.pop((l, j))
            else: e[(j, l)] = 1
    orlo = np.zeros(len(u), bool); orlo[[i for x in e for i in x]] = True
    for _ in range(4): u = u * (1 - k) + liscia(u, g, 6, .5, orlo) * k
    return u[b]
def fascia_braccio(c, k, nome, mat, t, su, largo=.026, alto=.005, nu=25, **kk):
    """Bordo cucito attorno alla manica, dove la spallina incontra la manica larga: copre la giunta."""
    S, E = c.ossa['upperarm_' + k][1], c.ossa['lowerarm_' + k][1]; L = np.linalg.norm(E - S); d = (E - S) / L; X = norm(np.cross(d, V(0, 1, 0))); Y = np.cross(d, X); th = np.linspace(0, 2 * np.pi, nu); hh = np.array([-.5, -.5, -.2, .2, .5, .5]) * largo; C = S + d * (L * t + hh)[:, None]; R = np.array([np.minimum(np.array([raggio(su, o, X * math.cos(a) + Y * math.sin(a), ultimo=True, maxd=.14) or .06 for a in th]), .13) for o in C])
    R = np.repeat(np.maximum(R.max(0), np.median(R)* .8)[None], len(hh), 0)
    for _ in range(3): q = R[:, :-1]; q = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; R = np.c_[q, q[:, 0]]
    R = R + np.array([-.008, alto, alto + .0015, alto + .0015, alto, -.008])[:, None]; G = C[:, None] + (X[:, None] * np.cos(th) + Y[:, None] * np.sin(th)).T[None] * R[..., None]; p = griglia(nome, G, mat, angolo=70, **kk); orienta(p, p.v - np.repeat(C, nu, 0)); return pesi_corpo(c, p, ('upperarm', 'clavicle'), 1)
def guscio(c, nome, campo, off, mat, tieni, lisci=6, div=2, agio=.05, fermo=None, urti=None, passi=30, piega=.3, tira=14, massa=.22, gonfio=None, prima=None, colma=30, **k):
    """Stoffa cucita sul corpo: guscio allargato, tagliato dove campo > 0, infittito e simulato."""
    p = parte_corpo(c, nome, tieni, mat, **k); vs = ponte(liscia(c.v, c.f, lisci, .5), c.f, colma); n = normali_vertici(vs, c.f); o = off(c.v) if callable(off) else off; vs = vs + n * np.broadcast_to(o, (len(vs),))[:, None]; p.v = vs[p.dal_corpo]
    dal = p.dal_corpo; p.extra.pop('N', None); ritaglia(p, campo(c.v[dal], p.v)); p.att = {}
    def fai():
        q = copy.deepcopy(p); 
        for _ in range(div): suddividi(q)
        a, b = salda(q.v); f = [tuple(b[i] for i in x) for x in q.f]; f = [x for x in f if len(set(x)) == len(x)]; w = q.v[a]; e = {}
        for x in f:
            for i in range(len(x)):
                j, l = x[i], x[(i+1) % len(x)]
                if (l, j) in e: e.pop((l, j))
                else: e[(j, l)] = 1
        orlo = np.zeros(len(w), bool); orlo[[i for x in e for i in x]] = True; w = liscia(w, f, 4, .5, orlo); fe = fermo(w, orlo) if fermo else orlo.astype(float)
        if passi: w = simula(w, f, fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, agio=agio, piega=piega, tira=tira, massa=massa)
        return w[b], q.f, q.uv
    v, f, uv = ricorda(('guscio', nome, p.v, p.f, agio, passi, piega, tira, massa, div, prima or 0, [u[0] for u in (urti or [])], fermo(p.v, np.zeros(len(p.v), bool)) if fermo else 0), fai); v = spiana_giunti(c, spiana_petto(c, v, f, c.sch.get('spiana', 14) if div else 5), f); q = copy.deepcopy(p); [suddividi(q) for _ in range(div)]; p.fitta = (v, f, q.uv); p.v = v[:len(p.v)]; return p

def bordi(p):
    """Anelli di contorno del pezzo, come elenchi ordinati di posizioni."""
    a, b = salda(p.v); e = {}
    for q in p.f:
        x = [b[i] for i in q]
        for i in range(len(x)):
            j, l = x[i], x[(i+1) % len(x)]
            if j == l: continue
            if (l, j) in e: e.pop((l, j))
            else: e[(j, l)] = 1
    s = {}; [s.setdefault(j, []).append(l) for j, l in e]; out = []
    while s:
        i = next(iter(s)); g = [i]
        while i in s:
            n = s[i].pop()
            if not s[i]: s.pop(i)
            if n == g[0]: break
            g.append(n); i = n
        out.append(p.v[a[g]])
    return sorted(out, key=lambda x: -len(x))

# ------------------------------------------------------------------ maniche, gonne, pannelli
def manica(c, k, nome, mat, t0, raggi, nv=49, nu=49, ku=3, kv=4, oltre=.03, cade=1., urti=None, passi=45, agio=.0, su=None, orlo=.012, piega=.6, massa=.22, tira=14, partenza=None, tiene=.35, stacco=.007, righe=False, **kk):
    """Manica larga: tubo che segue il braccio e poi cade per il suo peso. raggi: [(t 0..1, raggio)] dal bordo alto al polso."""
    S, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); a = S + (E - S) * t0; dd = norm(W - E); C = curva([a, S + (E - S) * .62, S + (E - S) * .92 + (W - E) * .04, E + (W - E) * .35, W, W + dd * max(oltre, .001)], nv); L = np.linspace(0, 1, nv); T = norm(np.gradient(C, axis=0))
    r = interp(L, *zip(*raggi)); sg = 1 if k == 'l' else -1; X = norm(np.cross(T, V(0, 0, 1)) + V(0, 1e-3, 0)); 
    for i in range(1, nv): X[i] = norm(X[i-1] - T[i] * (X[i-1] @ T[i]))
    Y = np.cross(T, X); th = np.linspace(0, 2 * np.pi, nu); giu = V(0, 0, -1) - T * (T @ V(0, 0, -1))[:, None]; r0 = interp(L, [0, .5, 1], [r[0], .060, .042]); C2 = C + giu * (np.maximum(0, r - r0) * cade)[:, None]
    G = C2[:, None] + (X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]) * r[:, None, None]
    if su is not None:       # parte esattamente dal guscio della spalla
        q = np.minimum(raggi_su(su, C[0], X[0], Y[0], th), .13)
        q = np.clip(q, np.median(q) * .85, np.median(q) * 1.35)
        for _ in range(7): h = q[:-1]; h = (np.roll(h, 1) + 2 * h + np.roll(h, -1)) / 4; q = np.r_[h, h[0]]
        for j in range(17): w = (1 - j / 17) ** 1.5; G[j] = G[j] * (1 - w) + (C[j] + (X[j][:, None] * np.cos(th) + Y[j][:, None] * np.sin(th)).T * (q[:, None] + (stacco if j else stacco - .011))) * w
    # niente punti di partenza dentro il corpo: si spinge fuori dal busto
    if partenza is not None: G = partenza(G)
    t = Telo(G, True); fe = np.zeros((nv, nu)); fe[:3] = 1
    top = np.maximum(0, (X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]) @ V(0, 0, 1)) ** 6; fe = np.maximum(fe, top * tiene)
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, agio=agio, piega=piega, massa=massa, tira=tira); return t.G
    t.G = ricorda(('manica2', nome, G, passi, agio, piega, massa, tira, tiene, [u[0] for u in (urti or [])]), fai); t.liscia(1); inv = np.einsum('ij,ij->i', np.cross(t.G[5, 1:] - t.G[5, :-1], t.G[6, :-1] - t.G[5, :-1]), t.G[5, :-1] - t.G[5, :-1].mean(0)).mean() < 0
    p = t.pezzo(nome, mat, ku, kv, inverti=inv, doppia=True, angolo=180, **kk); p.telo = t; n_, m_ = p.forma; rimbocca(p, orlo); q = liscio(.82, 1.18, braccio_t(c, p.v, k)[0])
    if righe: q = liscio(.70, 1.30, np.interp(np.r_[np.repeat(np.linspace(0, 1, n_), m_), np.ones(len(p.v) - n_ * m_)], L, np.maximum.accumulate(braccio_t(c, C, k)[0])))      # braccio molto piegato: conta la riga della manica, non il punto più vicino, così le pieghe del gomito non si strappano
    return mescola(p, {'upperarm_' + k: 1 - q, 'lowerarm_' + k: q})
def rimbocca(p, d, su=.6):
    """L'orlo gira verso l'interno: la stoffa mostra uno spessore."""
    if not d: return p
    nv, nu = p.forma; G = p.v.reshape(nv, nu, 3); N = normali_vertici(p.v, p.f).reshape(nv, nu, 3)[-1]; giu = norm(G[-1] - G[-2]); R = np.stack([G[-1] - N * d * .45 + giu * d * .15, G[-1] - N * d * .5 - giu * d * 1.6]); u = p.gu[-1]; n = len(p.v)
    p.v = np.vstack([p.v, R.reshape(-1, 3)]); p.uv = np.vstack([p.uv, u + V(0, d * .5), u + V(0, d * 2.1)]); q0 = p.f[-1]; inv = q0[0] < q0[1]
    for j in range(2):
        for i in range(nu - 1): a = n - nu + j * nu + i; q = (a, a + 1, a + nu + 1, a + nu); p.f.append(q if inv else q[::-1])
    p.orlo = 2; return p
def gonna(c, nome, mat, z0, z1, largo, onde=((12, .5, 0), (19, .5, 1)), amp=.012, nu=145, nv=73, ku=3, kv=6, apre=None, base=.012, urti=None, passi=50, ultimo=None, cima=None, orlo=.012, cy=0., schema=None, piega=.35, massa=.25, tira=18, giu=None, stira=0, stira_da=(.35, .75), **k):
    """Gonna o falda: a0..a1 angoli (0 = davanti, pi = dietro). largo: quanto si apre in fondo. apre=(a0, a1) per una gonna aperta o un pannello."""
    chiuso = apre is None; th = np.linspace(*(apre or (0, 2 * np.pi)), nu); W = np.linspace(0, 1, nv)[:, None]; tt = ultimo or c.t; C0 = c.centro(z0); r = np.array([raggio(tt, (*C0, z0), (math.sin(a), -math.cos(a), 0), ultimo=ultimo is not None) or .14 for a in th])
    for _ in range(3): r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
    if isinstance(onde, int):      # pieghe che nascono dalla cintura (e qualcuna più in basso), ognuna con larghezza, forza e direzione sue
        rs = np.random.RandomState(onde); on = np.zeros((nv, nu)); a0 = 0.
        while a0 < 2 * np.pi - .15:
            w_ = rs.uniform(.055, .15); a0 += w_ * rs.uniform(1.5, 3.4); h_ = rs.uniform(.45, 1.7); da = rs.choice([0, 0, .0, .22, .42]); on += h_ * np.exp(-((((th[None] - a0 - rs.uniform(-.16, .16) * W + np.pi) % (2 * np.pi)) - np.pi) / (w_ * (.55 + .85 * W))) ** 2) * liscio(da, da + .30, W) * rs.choice([1, 1, 1, -.6])
        on = (on - on.mean(1, keepdims=True)) * 1.35
    else: on = sum(a * np.sin(th * m + f) for m, a, f in onde)[None]
    R = r[None] + base + W * largo + on * amp * np.minimum(W * 3, 1); L = giu(th)[None] if giu else (z0 - z1)
    if urti and passi:       # si parte già fuori da gambe, stivali e strati sotto
        o = np.vstack([u[0] for u in urti]); of, k0 = [], 0
        for u in urti: of += [tuple(i + k0 for i in q) for q in u[1]]; k0 += len(u[0])
        o = bvh(o, of); H = np.zeros((nv, nu))
        for j in range(3, nv, 3):
            for i in range(0, nu, 2):
                z = z0 - (L[0, i] if giu else L) * W[j, 0]; H[j-1:j+2, i:i+2] = (raggio(o, (*C0, z), (math.sin(th[i]), -math.cos(th[i]), 0), ultimo=True, maxd=.6) or 0) + .012
        for _ in range(6): H[1:-1] = np.maximum(H[1:-1], (H[:-2] + H[2:]) / 2); H[:, 1:-1] = np.maximum(H[:, 1:-1], (H[:, :-2] + H[:, 2:]) / 2)
        R = np.maximum(R, H * np.minimum(W * 12, 1)); R = np.maximum.accumulate(R, 0) * .5 + R * .5
    G = np.stack([C0[0] + np.sin(th)[None] * R, C0[1] - np.cos(th)[None] * R, z0 - L * W + 0 * R], -1)
    if cima is not None: G[..., 2] += cima(th)[None] * (1 - W)
    t = Telo(G, chiuso); fe = np.zeros((nv, nu)); fe[:2] = 1
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, piega=piega, massa=massa, tira=tira); return t.G
    t.G = ricorda(('gonna2', nome, G, passi, piega, massa, tira, [u[0] for u in (urti or [])]), fai); t.liscia(1)
    if stira:      # l'orlo che si è accartocciato sugli stivali torna a pieghe morbide
        g = np.array(t.G, float).reshape(nv, nu, 3); w = liscio(*stira_da, W)[..., None]
        for _ in range(stira):
            h = g[:, :-1] if chiuso else g; q = (np.roll(h, 1, 1) + 2 * h + np.roll(h, -1, 1)) / 4; q = np.concatenate([q, q[:, :1]], 1) if chiuso else np.concatenate([g[:, :1], q[:, 1:-1], g[:, -1:]], 1); v = q.copy(); v[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; g = g * (1 - w) + v * w
        t.G = g.reshape(np.shape(t.G))
    p = t.pezzo(nome, mat, ku, kv, inverti=True, doppia=True, angolo=180, **k); p.telo = t; p.th = th; rimbocca(p, orlo); return p
def pesi_gonna(c, p, z0, z1, ossa=None):
    """La gonna segue il bacino in alto e un poco le cosce verso il basso; le ossa 'gonna_*' danno l'ondeggiare."""
    z = p.v[:, 2]; q = liscio(z0 - .02, z1 + .05, z); C0 = c.centro(z0); a = np.arctan2(p.v[:, 0] - C0[0], -(p.v[:, 1] - C0[1])); d = {'pelvis': 1 - .85 * q}; som = 0
    for n, a0 in (('gonna_f', 0), ('gonna_l', np.pi / 2), ('gonna_d', np.pi), ('gonna_r', -np.pi / 2)): e = np.maximum(0, np.cos(a - a0)) ** 1.5; d[n] = e; som = som + e
    for n in ('gonna_f', 'gonna_l', 'gonna_d', 'gonna_r'): d[n] = d[n] / som * .85 * q
    return mescola(p, d)
OSSA_GONNA = {'gonna_f': (0, -.12), 'gonna_l': (.13, 0), 'gonna_d': (0, .12), 'gonna_r': (-.13, 0)}

# ------------------------------------------------------------------ fasce e collo
def anello(t, z, n=48, fuori_=0.0, piu=None, ultimo=False, C=(0, 0)):
    P = np.zeros((n, 3))
    for i, th in enumerate(np.linspace(0, 2 * np.pi, n, endpoint=False)):
        o = (*C, z + (piu(th) if piu else 0)); d = (math.sin(th), -math.cos(th), 0); r = raggio(t, o, d, ultimo=ultimo) or .13; P[i] = np.array(o) + np.array(d) * (r + fuori_)
    return P
def cinta(c, t, nome, mat, z, largo, alto=.007, nu=5, n=48, bombato=.004, piu=None, lisci=4, cy=0., grinze=0., **k):
    """Fascia attorno alla vita, tesa: fa ponte sopra le pieghe."""
    C0 = c.centro(z); P = anello(t, z, n, 0, piu, True, C0); r = np.linalg.norm(P[:, :2] - C0, axis=1)
    for _ in range(lisci): r = np.maximum(r, (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4) * .5 + .5 * (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
    xs = np.linspace(-.5, .5, nu); righe = [(-.5, -.006)] + [(x, alto + bombato * (1 - (2 * x) ** 2)) for x in xs] + [(.5, -.006)]; th = np.linspace(0, 2 * np.pi, n + 1); r = np.r_[r, r[0]]; G = np.zeros((len(righe), n + 1, 3))
    rs = np.random.RandomState(len(nome))
    for j, (x, h) in enumerate(righe):
        zz = z - x * largo + (np.array([piu(q) for q in th]) if piu else 0); gr = grinze * np.sin(j * 2.1 + np.sin(th * 3) * 1.5) if 0 < j < len(righe) - 1 else 0
        # segue la larghezza del busto alla sua altezza
        rr = np.array([raggio(t, (*C0, q), (math.sin(a), -math.cos(a), 0), ultimo=True) or .13 for q, a in zip(np.broadcast_to(zz, th.shape), th)]); rr = .55 * np.maximum(rr, r) + .45 * r; rr[-1] = rr[0]
        for _ in range(3): q = rr[:-1]; q = (np.roll(q, 1) + 2 * q + np.roll(q, -1)) / 4; rr = np.r_[q, q[0]]
        G[j] = np.stack([C0[0] + np.sin(th) * (rr + h + gr), C0[1] - np.cos(th) * (rr + h + gr), np.broadcast_to(zz, th.shape)], -1)
    q = np.roll(G[:, :-1], n // 2, 1); G = np.concatenate([q, q[:, :1]], 1)      # la giunta del disegno sta dietro, non sulla pancia
    return griglia(nome, G, mat, inverti=True, **k)
def linea_v(c, z_inc, larga, k, sotto=()):
    """Bordo dell'apertura: dalla nuca, lungo la base del collo, giù fino all'incrocio e oltre."""
    sg = 1 if k == 'l' else -1; N = c.ossa['neck_01'][1]; y0 = N[1] + .01; q = larga; P = [(N[0] + math.sin(a) * q * sg, y0 + math.cos(a) * q, N[2] + .020 - .010 * abs(a)) for a in (-.16, .10, .45, .80, 1.15, 1.5)]; z1 = N[2] - .02
    P += [(np.interp(z, [z_inc, N[2] + .01], [0, larga]) * sg + np.interp(z, [z_inc, N[2]], [0, N[0]]), -.16, z) for z in np.linspace(z1 - .03, z_inc + .01, 8)]; return P + [(x * sg, y, z) for x, y, z in sotto]
def percorso(c, t, punti, n=20):
    """Punti sulla superficie: (angolo in gradi, quota) attorno al busto oppure ('su', x, y) dall'alto."""
    P = []
    for p in punti:
        if p[0] == 'su': h = t.ray_cast(Vector((p[1], p[2], 2.2)), Vector((0, 0, -1)), 2); P.append(np.array(h[0])); continue
        a, z = math.radians(p[0]), p[1]; o = V(*c.centro(z), z); d = V(math.sin(a), -math.cos(a), 0); P.append(o + d * (raggio(t, o, d, ultimo=True, maxd=.35) or .15))
    return P
def raggi_su(t, C, X, Y, th, maxd=.3): return np.array([[raggio(t, C, X * math.cos(a) + Y * math.sin(a), maxd=maxd) or .06 for a in th]])[0]
def bracciale(c, k, nome, mat, t0, t1, su, off=.006, nv=7, nu=17, dens=1.1, bordo=.004, cap=.085, fine=None, **kk):
    """Tubo aderente sull'avambraccio (t 1 = gomito, 2 = polso), sopra la superficie su."""
    E, W = c.ossa['lowerarm_' + k][1], c.ossa['hand_' + k][1]; d = norm(W - E); X = norm(np.cross(d, V(0, .3, 1))); Y = np.cross(d, X); th = np.linspace(0, 2 * np.pi, nu); tt = np.linspace(t0, t1, nv); cc = np.linspace(cap, fine or cap, nv); R = np.array([np.minimum(raggi_su(su, E + (W - E) * (t - 1), X, Y, th, .12), q) for t, q in zip(tt, cc)])
    for _ in range(3): q = R[:, :-1]; q = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; R = np.c_[q, q[:, 0]]
    R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R += off + interp(np.linspace(0, 1, nv), [0, .15, .85, 1], [bordo, 0, 0, bordo])[:, None]; tt = np.r_[tt[0] + .01, tt, tt[-1] - .01]; R = np.vstack([R[0] - .010, R, R[-1] - .010]); C = E + (W - E) * (tt - 1)[:, None]
    G = C[:, None] + (X[:, None] * np.cos(th) + Y[:, None] * np.sin(th)).T[None] * R[..., None]; p = griglia(nome, G, mat, dens=dens, angolo=60, **kk); return pesi_corpo(c, orienta(p, p.v - np.repeat(C, nu, 0)), ('lowerarm', 'hand'), 1)
def stringi(c, p, k, T, R):
    """La manica dentro un bracciale o sotto una spallina: mai più larga di lui. T: quota lungo il braccio (0 spalla, 1 gomito, 2 polso), R: raggio massimo."""
    S, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); t, d = braccio_t(c, p.v, k); o = np.where((t < 1)[:, None], S + (E - S) * t[:, None], E + (W - E) * (t - 1)[:, None]); q = p.v - o; r = np.linalg.norm(q, axis=1); m = np.interp(t, T, R, .5, .5)
    w = sum((x for n, x in p.pesi.items() if n.endswith('_' + k) and n.split('_')[0] in ('upperarm', 'lowerarm', 'hand')), np.zeros(len(p.v))); s = (w > .6) & (r > m); p.v = np.where(s[:, None], o + q * (m / np.maximum(r, 1e-6))[:, None], p.v)
def lamina(c, k, nome, mat, t0, t1, a0, a1, su, off0, off1, nu=13, nv=5, spess=.006, dens=1.3, punta=.0, osso=None, **kk):
    """Piastra di spalla: arco attorno al braccio, più larga in basso."""
    S, E = c.ossa['upperarm_' + k][1], c.ossa['lowerarm_' + k][1]; d = norm(E - S); L = np.linalg.norm(E - S); sg = 1 if k == 'l' else -1; X = V(0, 0, 1) - d * d[2]; X = norm(X + V(sg * .25, 0, 0) - d * d[0] * sg * .25); Y = norm(np.cross(d, X)) * sg; aa = np.linspace(a0, a1, nu); G = np.zeros((nv, nu, 3))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        for i, a in enumerate(aa):
            t = t0 + (t1 - t0) * w + punta * w * math.cos((a - (a0 + a1) / 2)) ; C = S + d * L * t; dr = X * math.cos(a) + Y * math.sin(a); r = raggio(su, C, dr, maxd=.22) or .07; G[j, i] = C + dr * (r + off0 + (off1 - off0) * w + .010 * math.sin(w * math.pi))
    for _ in range(3): G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
    p = griglia(nome, G, mat, dens=dens, angolo=50, **kk); orienta(p, p.v - (S + d * L * (t0 + t1) / 2)); doppio(p, spess); return mescola(p, osso or {'upperarm_' + k: .62, 'clavicle_' + k: .38})
def presa(c, k):
    """Centro del pugno, asse di ciò che si impugna (verso il pollice), verso del palmo, verso delle dita."""
    H, M, I, P = (c.ossa[n + k][1] for n in ('hand_', 'middle_01_', 'index_01_', 'pinky_01_')); dm = norm(M - H); lat = norm(I - P); lat = norm(lat - dm * (lat @ dm)); n = np.cross(dm, lat) * (1 if k == 'l' else -1); return M - dm * .004 + n * .030, lat, n, dm
def colletto(c, t, nome, mat, punti, largo, alto=.006, n=40, nu=5, bomba=.002, lato='l', **k):
    """Bavero: striscia cucita sul bordo dell'apertura, che va verso il collo. Sulla nuca sta in piedi da sola perché segue il collo."""
    A = curva(punti, n); A, _ = vicino(t, A)
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    _, N = vicino(t, A)
    for _ in range(6): N[1:-1] = norm(N[:-2] + 2 * N[1:-1] + N[2:])
    T = norm(np.gradient(A, axis=0)); B = norm(np.cross(N, T)); B *= np.sign(B[0] @ V(0, 0, 1)); G = np.zeros((n, nu + 2, 3)); xs = np.linspace(0, 1, nu)
    for j, (x, h) in enumerate([(-.04, -.003)] + [(x, alto + bomba * (1 - (2 * x - 1) ** 2)) for x in xs] + [(1, -.004)]):
        Q = A + B * (x * largo); q, nn = vicino(t, Q); nn = norm(nn + N * 1.5); G[:, j] = q + nn * h
    for _ in range(2): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    return orienta(griglia(nome, G, mat, angolo=60, **k), np.repeat(N, nu + 2, 0))
def nastro_su(c, t, nome, mat, punti, largo, n=20, alto=.005, nu=4, chiuso=False, **k): P = curva(punti, n, chiuso); P, _ = vicino(t, P); return nastro(nome, P, largo, t, mat, alto=alto, nu=nu, chiuso=chiuso, **k)

# ------------------------------------------------------------------ calzoni e stivali
def calzone(c, k, nome, mat, z0, z1, gonf, nv=57, nu=49, ku=3, kv=4, scende=1.10, passi=45, urti=None, piega=.3, r1=.058, **kk):
    """Una gamba: larga, stretta in fondo nello stivale; la stoffa in più ricade a sbuffo."""
    sg = 1 if k == 'l' else -1; H, K, A = (c.ossa[n + k][1] for n in ('thigh_', 'calf_', 'foot_')); zz = np.linspace(z0, z1, nv); L = np.linspace(0, 1, nv); th = np.linspace(0, 2 * np.pi, nu); C = np.stack([np.interp(-zz, [-H[2] - .1, -H[2], -K[2], -A[2]], [q[i] for q in (H * V(.8, 1, 1), H, K, A)]) for i in (0, 1)] + [zz], 1); R = np.zeros((nv, nu))
    for j in range(nv):
        for i, a in enumerate(th): r = raggio(c.t, C[j], (math.sin(a), -math.cos(a), 0), maxd=.35) or .1; R[j, i] = min(r, .2 if abs(math.sin(a)) < .3 else .17)
    for _ in range(4): q = R[:, :-1]; q = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; R = np.c_[q, q[:, 0]]
    R += interp(L, [0, .12, .5, .8, .95, 1], [.006, gonf * .5, gonf * .9, gonf, gonf * .5, .004])[:, None]; on = np.sin(th * 7 + 1) * .5 + np.sin(th * 11) * .5; R += on[None] * .005 * np.sin(L * np.pi)[:, None]; R[-1] = r1; R[-2] = r1 + .006
    G = C[:, None] + np.stack([np.sin(th)[None] * R, -np.cos(th)[None] * R, 0 * R], -1); G[..., 0] = np.maximum(G[..., 0] * sg, .003) * sg; t = Telo(G, True); t.R = G.copy(); t.R[..., 2] = z0 - (z0 - t.R[..., 2]) * scende; fe = np.zeros((nv, nu)); fe[:2] = 1; fe[-2:] = 1
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, usa_riposo=True, piega=piega, massa=.3, tira=16); return t.G
    t.G = ricorda(('calzone', nome, G, scende, passi, piega, [u[0] for u in (urti or [])]), fai); t.G[..., 0] = np.maximum(t.G[..., 0] * sg, .0) * sg; t.liscia(1); p = t.pezzo(nome, mat, ku, kv, inverti=True, angolo=180, **kk); p.telo = t; return pesi_corpo(c, p, ('pelvis', 'thigh', 'calf'), 3)
def gambiera(c, k, t, mat='bronzo_spalla', z0=.135, z1=.42, ap=1.25, spess=.005):
    """Schiniere e ginocchiera: due gusci di metallo sbalzato davanti allo stivale, con la punta in alto."""
    K, F = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; O, x, y = telaio_piede(c, k); ax = lambda z: F + (K - F) * ((z - F[2]) / (K[2] - F[2])); L = []
    for nome, za, zb, a, off, gonf, punta, nv in (('schiniere', z0, z1 - .055, ap, .007, .004, .030, 8), ('ginocchiera', z1 - .075, z1 + .075, ap * 1.02, .014, .026, .030, 7)):
        th = np.linspace(-a, a, 13); G = np.zeros((nv, 13, 3))
        for j, w in enumerate(np.linspace(0, 1, nv)):
            for i, q in enumerate(th):
                cq = math.cos(q / a * math.pi / 2); z = zb + punta * cq - w * (zb - za + punta * cq + (.020 if nome == 'ginocchiera' else -.012) * cq); d = norm(x * math.sin(q) + y * math.cos(q)); r = raggio(t, ax(z), d, ultimo=True, maxd=.22) or .06; G[j, i] = ax(z) + d * (r + off + gonf * math.sin(math.pi * w) * cq + .006 * cq)
        for _ in range(4): G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4; G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
        p = griglia(nome + '_' + k, G, mat, dens=1.2, angolo=55); orienta(p, p.v - np.array([ax(z) for z in p.v[:, 2]])); doppio(p, spess); L.append(mescola(p, {'calf_' + k: .75, 'thigh_' + k: .25} if nome == 'ginocchiera' else {'calf_' + k: 1.}))
    return L
def gambale_tela(c, k, t, z0=.10, z1=.425):
    """Fasce di tela grezza avvolte sul polpaccio, strette da due lacci: niente metallo."""
    K, F = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; ax = lambda z: F + (K - F) * ((z - F[2]) / (K[2] - F[2])); zz = np.r_[z1 - .010, np.linspace(z1, z0, 17), z0 + .008]; th = np.linspace(0, 2 * np.pi, 21); R = np.array([[min(raggio(t, ax(z), V(math.sin(q), -math.cos(q), 0), ultimo=True, maxd=.2) or .06, .105) for q in th[:-1]] for z in zz])
    for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    giro = np.array([[.0045 * abs(math.sin((z * 1.0 + .012 * math.sin(q + (k == 'l'))) * math.pi / .046)) ** .6 for q in th[:-1]] for z in zz]); R = R + .007 + giro; R[0] -= .012; R[-1] -= .012; R = np.c_[R, R[:, 0]]; G = np.array([[ax(z) + V(math.sin(q), -math.cos(q), 0) * R[j, i] for i, q in enumerate(th)] for j, z in enumerate(zz)])
    p = griglia('gambale_' + k, G, 'tela_gambale', dens=1.0, angolo=70); orienta(p, p.v - np.array([ax(z) for z in p.v[:, 2]])); return mescola(p, {'calf_' + k: 1.})
def telaio_piede(c, k):
    """Origine sotto il collo del piede, asse avanti (terra), asse di lato."""
    F, B = c.ossa['foot_' + k][1], c.ossa['ball_' + k][1]; y = norm((B - F) * V(1, 1, 0)); x = V(-y[1], y[0], 0) * -1; x = np.cross(y, V(0, 0, 1)); return F * V(1, 1, 0), x, y
def stivale(c, k, nomi, mat, alto_z=.36, largo=.004, punta=.020, suola=.022, gamba=None, dens=1., mat_suola='suola', mat_gamba=None, su_punta=.0):
    """Tomaia, suola e gambale di uno stivale vero attorno al piede."""
    O, x, y = telaio_piede(c, k); sg = 1 if k == 'l' else -1; z_ = V(0, 0, 1); sel = (c.w['foot_' + k] + c.w['ball_' + k] > .5) & (c.v[:, 2] < c.ossa['foot_' + k][1][2] + .03); Q = c.v[sel] - O; lx, ly, lz = Q @ x, Q @ y, Q[:, 2]; y0, y1 = ly.min(), ly.max(); lung = y1 - y0; st = np.array([-.02, 0, .04, .10, .2, .32, .45, .58, .70, .80, .88, .94, .98, 1.0]); A, Bq, Hq = [], [], []
    for u in st:
        yy = y0 + lung * np.clip(u, .03, .93); m = np.abs(ly - yy) < .016; a, b = lx[m].min(), lx[m].max(); A.append(a); Bq.append(b); Hq.append(lz[m].max())
    A, Bq, Hq = map(np.array, (A, Bq, Hq)); cx = (A + Bq) / 2; hw = (Bq - A) / 2 + largo
    for q in (cx, hw): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    f = interp(st, [-.02, 0, .04, .10, .8, .88, .94, .98, 1], [.30, .62, .86, .97, .97, .86, .66, .42, .12]); hw = hw * f; Y = y0 - .008 + (lung + .010 + punta) * np.clip((st + .02) / 1.02, 0, 1); an = c.ossa['foot_' + k][1][2]; Hz = np.minimum(Hq + .012, an + .055); Hz = interp(st, [-.02, 0, .04, .1, .2, .32, .45, .58, .70, .80, .88, .94, .98, 1], [an * .5, an + .01, an + .035, an + .05, an + .05, an + .042, an + .004, .080, .062, .053, .047, .041, .034, .026]) + suola * .4
    a = np.linspace(0, np.pi, 13); e = .66; X = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; H = np.abs(np.sin(a)) ** .75; al = su_punta * liscio(.7, 1, st) ** 2
    G = O + x * (cx[:, None] + hw[:, None] * X)[..., None] + y * Y[:, None, None] + z_ * (suola - .006 + al[:, None] + np.maximum(Hz - suola, .004)[:, None] * H)[..., None]
    G = np.concatenate([np.repeat(G[:1].mean(1, keepdims=True), 13, 1) - y * .001, G, np.repeat(G[-1:].mean(1, keepdims=True), 13, 1) + y * .003], 0)      # punta e tallone chiusi
    def peso(p): u = (p.v - O) @ y; b = liscio(y0 + lung * .60, y0 + lung * .74, u); g = liscio(an + .01, an + .06, p.v[:, 2]); return mescola(p, {'ball_' + k: b * (1 - g), 'foot_' + k: (1 - b) * (1 - g), 'calf_' + k: g})
    fuori_n = lambda p, o: orienta(p, p.v - o); L = [peso(fuori_n(griglia(nomi + '_tomaia_' + k, G, mat, dens=dens, angolo=75), O + y * .05 + z_ * .02))]
    m = 1.01; g1 = np.concatenate([np.stack([cx - hw * m - .0015, Y * 1.0], 1), np.stack([cx + hw * m + .0015, Y], 1)[::-1]]); g1[:, 1] = np.where(g1[:, 1] > Y.max() - .002, g1[:, 1] + .003, g1[:, 1]); cen = g1.mean(0); al2 = np.concatenate([al, al[::-1]]); S = []
    for z, q in ((0.0, .97), (.004, 1), (suola - .002, 1), (suola + .002, .94)): g = cen + (g1 - cen) * q; S.append(O + x * g[:, :1] + y * g[:, 1:2] + z_ * (z + al2)[:, None])
    S = np.array(S); S = np.concatenate([S, S[:, :1]], 1); L.append(peso(fuori_n(griglia(nomi + '_suola_' + k, S, mat_suola, dens=.6 * dens, angolo=40), O + y * .06 + z_ * .011)))
    # gambale dal collo del piede in su, sul polpaccio vero
    K, F = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; ax = lambda z: F + (K - F) * ((z - F[2]) / (K[2] - F[2])); zz = np.linspace(an + .012, alto_z, 9); th = np.linspace(0, 2 * np.pi, 21); R = np.array([[raggio(c.t, ax(z), x * math.sin(q) + y * math.cos(q), maxd=.2) or .05 for q in th[:-1]] for z in zz]); R = np.minimum(R, .085)
    for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    ag = interp(zz, [an, an + .06, alto_z * .7, alto_z], gamba or [.010, .009, .010, .015]); R = R + ag[:, None] + .003 * np.sin(zz * 95)[:, None] * liscio(an + .16, an + .02, zz)[:, None]; R = np.c_[R, R[:, 0]]
    G = np.array([ax(z) for z in zz])[:, None] + (x * np.sin(th)[:, None] + y * np.cos(th)[:, None])[None] * R[..., None]; G = np.concatenate([G, (G[-1:] - ax(alto_z)) * V(.86, .86, 1) + ax(alto_z) - V(0, 0, .012)], 0)
    p = griglia(nomi + '_gambale_' + k, G, mat_gamba or mat, dens=dens, angolo=75); q = p.v - np.repeat(np.array([ax(z) for z in np.r_[zz, alto_z]]), 21, 0); q[-21:] *= -1; orienta(p, q); L.append(peso(p)); return L
def occhi(c, pz):
    for k in 'lr':
        v, f = c.parti[f'helper-{k}-eye']; cc = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; setattr(c, 'occhio_' + k, (cc, r)); D = c.D0['head']; T, A = np.meshgrid(np.linspace(0, 1.2, 7), np.linspace(0, 2 * np.pi, 15), indexing='ij')
        n = np.stack([np.sin(T) * np.cos(A), -np.cos(T), np.sin(T) * np.sin(A)], -1); ga = c.sch['volto'].get('sguardo', .10); n = n @ np.array([[1, 0, 0], [0, math.cos(ga), -math.sin(ga)], [0, math.sin(ga), math.cos(ga)]]).T; G = cc + (n * r) @ D.T; u = .012 + np.stack([T / 1.2 * .012 * np.cos(A), -T / 1.2 * .012 * np.sin(A)], -1); p = fissa(griglia('occhio_' + k, G, 'occhio', uv=u, dens=3.0, angolo=180), 'occhio_' + k); orienta(p, p.v - cc); p.extra['N'] = norm(p.v - cc)
        if k == 'r': p.gemello = [q for q in pz if q.nome == 'occhio_l'][0]
        pz.append(p); v, f = c.parti[f'helper-{k}-eyelashes-2']; dd = np.linalg.norm(v - cc, axis=1); r0 = dd.min(); v = cc + (v - cc) * ((r0 + (dd - r0) * (.70 if c.sch['sesso'] == 'f' else .42)) / dd)[:, None]; L = v @ D; P = fissa(Pezzo('ciglia_' + k, v, f, np.stack([(L[:, 0] - L[:, 0].min()), L[:, 2].max() - L[:, 2]], 1), 'ciglia', None, 1.0, doppia=True, alfa=True), 'head')
        if k == 'r': P.gemello = [q for q in pz if q.nome == 'ciglia_l'][0]
        pz.append(P)
def rz_(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
