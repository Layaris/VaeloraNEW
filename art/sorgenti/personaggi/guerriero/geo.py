"""Attrezzi di geometria: pezzi a griglia, nastri sulle superfici, tubi, ritaglio su un contorno, pesi, impacchettamento delle UV.
Ogni pezzo porta con sé UV in metri: la densità dei pixel si decide dopo, tutta insieme."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

V = lambda *a: np.array(a, float)
def norm(a, ax=-1):
    n = np.linalg.norm(a, axis=ax, keepdims=True); return a / np.maximum(n, 1e-9)
def liscio(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def interp(x, xs, ys): return np.interp(x, xs, ys)
def curva(punti, n, chiusa=False):
    """Catmull-Rom campionata a passo costante: (n,k)."""
    P = np.asarray(punti, float)
    if chiusa: P = np.vstack([P[-1], P, P[0], P[1]])
    else: P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        t = np.linspace(0, 1, 24, endpoint=False)[:, None]; a, b, c, d = P[i-1], P[i], P[i+1], P[i+2]
        out.append(.5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t**2 + (3*b-a-3*c+d)*t**3))
    out = np.vstack(out + [P[-2][None]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]
    s = np.linspace(0, L[-1], n); return np.stack([np.interp(s, L, out[:, k]) for k in range(P.shape[1])], 1)

class Pezzo:
    def __init__(s, nome, v, f, uv, mat, pesi=None, dens=1.0, alfa=False, doppia=False, angolo=60, gemello=None, **extra):
        s.nome, s.v, s.f, s.uv = nome, np.asarray(v, float), [tuple(int(i) for i in q) for q in f], np.asarray(uv, float)
        s.mat, s.pesi, s.dens, s.alfa, s.doppia, s.angolo, s.gemello = mat, pesi, dens, alfa, doppia, angolo, gemello
        s.extra = extra; s.att = {}      # att: valori per vertice (n,k) che la pittura ritrova per ogni pixel (coordinate sulla bozza, pesi, distanze)
    def specchia(s, nome):
        P = s.v.copy(); P[:, 0] *= -1
        w = None
        if s.pesi is not None:
            def c(n): return n[:-2] + {'_l': '_r', '_r': '_l'}[n[-2:]] if n[-2:] in ('_l', '_r') else n
            w = {c(k): x.copy() for k, x in s.pesi.items()}
        p = Pezzo(nome, P, [q[::-1] for q in s.f], s.uv.copy(), s.mat, w, s.dens, s.alfa, s.doppia, s.angolo, gemello=s, **s.extra); p.att = {k: a.copy() for k, a in s.att.items()}; return p

def griglia(nome, G, mat, uv=None, inverti=False, togli=None, **k):
    """G: (nv,nu,3). UV rettangolari in metri dalla lunghezza media delle righe e delle colonne."""
    G = np.asarray(G, float); nv, nu = G.shape[:2]
    if uv is None:
        du = np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0); dv = np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1)
        U, W = np.meshgrid(np.r_[0, np.cumsum(du)], np.r_[0, np.cumsum(dv)]); uv = np.stack([U, W], -1)
    f = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i; q = (a, a + 1, a + nu + 1, a + nu)
            if togli is not None and togli(j, i): continue
            f.append(q[::-1] if inverti else q)
    p = Pezzo(nome, G.reshape(-1, 3), f, np.asarray(uv).reshape(-1, 2), mat, **k); p.forma = (nv, nu); return p

def ritaglia(p, campo):
    """Tiene la parte con campo>0; i vertici vicini al bordo scivolano sul contorno, così il taglio è pulito."""
    c = np.asarray(campo, float).copy(); v, uv = p.v.copy(), p.uv.copy(); spostato = np.zeros(len(v), bool)
    lati = {tuple(sorted((q[i], q[(i+1) % len(q)]))) for q in p.f for i in range(len(q))}
    cand = {}
    for a, b in lati:
        if (c[a] > 0) != (c[b] > 0):
            t = c[a] / (c[a] - c[b]); i, o, tt = (a, b, t) if t < .5 else (b, a, 1 - t)
            if i not in cand or tt < cand[i][1]: cand[i] = (o, tt)
    nv, nuv, nc = v.copy(), uv.copy(), c.copy()
    for i, (o, t) in cand.items():
        nv[i] = v[i] + (v[o] - v[i]) * t; nuv[i] = uv[i] + (uv[o] - uv[i]) * t; nc[i] = 0
        if p.pesi:
            for w in p.pesi.values(): w[i] += (w[o] - w[i]) * t
        for a_ in p.att.values(): a_[i] = a_[i] + (a_[o] - a_[i]) * t
    f = [q for q in p.f if min(nc[list(q)]) >= -1e-9 and max(nc[list(q)]) > 1e-9]
    # triangoli rimasti a cavallo: si tagliano sulle diagonali
    for q in p.f:
        if min(nc[list(q)]) >= -1e-9: continue
        if len(q) == 4:
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]), (q[1], q[2], q[3]), (q[0], q[1], q[3])):
                if min(nc[list(t)]) >= -1e-9 and max(nc[list(t)]) > 1e-9: f.append(t); break
    p.v, p.uv, p.f = nv, nuv, f; return pulisci(p)

def pulisci(p):
    us = sorted({i for q in p.f for i in q}); m = {i: k for k, i in enumerate(us)}
    p.v, p.uv, p.f = p.v[us], p.uv[us], [tuple(m[i] for i in q) for q in p.f]
    if p.pesi: p.pesi = {k: w[us] for k, w in p.pesi.items()}
    p.att = {k: a[us] for k, a in p.att.items()}; return p

def bvh(v, f): return BVHTree.FromPolygons([Vector(x) for x in v], [list(q) for q in f])
def bvh_pezzi(*pp):
    v, f, o = [], [], 0
    for p in pp: v.append(p.v); f += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    return bvh(np.vstack(v), f)
def raggio(t, o, d, r0=0.0, ultimo=False, maxd=2.0):
    """Distanza dal centro alla superficie; con ultimo=True prende l'ultima parete incontrata."""
    o, d = Vector(o), Vector(d).normalized(); h = t.ray_cast(o + d * r0, d, maxd)
    if h[0] is None: return None
    r = r0 + h[3]
    while ultimo:
        h = t.ray_cast(o + d * (r + 1e-4), d, maxd)
        if h[0] is None: break
        r += 1e-4 + h[3]
    return r
def vicino(t, P):
    C, N = np.zeros_like(P), np.zeros_like(P)
    for i, p in enumerate(P):
        h = t.find_nearest(Vector(p)); C[i], N[i] = h[0], h[1]
    return C, N

def nastro(nome, path, largo, t, mat, alto=.004, dentro=.002, nu=5, chiuso=False, normale=None, bombato=.0, sposta=0.0, **k):
    """Striscia larga 'largo' posata sulla superficie t lungo path (n,3), con i bordi che scendono: ha uno spessore vero."""
    P = np.asarray(path, float); n = len(P); lw = np.broadcast_to(np.asarray(largo, float), (n,))
    T = norm(np.gradient(P, axis=0)) if not chiuso else norm(np.roll(P, -1, 0) - np.roll(P, 1, 0))
    _, N = vicino(t, P)
    if normale is not None: N = normale
    for _ in range(3): N[1:-1] = norm(N[:-2] + N[1:-1] * 2 + N[2:])
    B = norm(np.cross(N, T)); xs = np.linspace(-.5, .5, nu)
    righe = [(-.5, -dentro)] + [(x, alto + bombato * (1 - (2 * x) ** 2)) for x in xs] + [(.5, -dentro)]
    G = np.zeros((n, len(righe), 3))
    for j, (x, h) in enumerate(righe):
        Q = P + B * (x * lw + sposta)[:, None]; C, NN = vicino(t, Q); d = Q - C
        NN = np.where((NN * N).sum(1, keepdims=True) < .2, N, NN)
        G[:, j] = C + norm(NN + N) * h
    if chiuso: G = np.concatenate([G, G[:1]], 0)
    return orienta(griglia(nome, G, mat, **k), np.repeat(np.concatenate([N, N[:1]]) if chiuso else N, len(righe), 0))
def orienta(p, N):
    """Gira le facce se guardano dalla parte opposta a N."""
    if (normali_vertici(p.v, p.f) * N).sum(1).mean() < 0: p.f = [q[::-1] for q in p.f]
    return p

def tubo(nome, path, r, mat, ns=8, chiuso=False, schiaccia=1.0, su=None, tappi=False, **k):
    P = np.asarray(path, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,))
    T = norm(np.gradient(P, axis=0)) if not chiuso else norm(np.roll(P, -1, 0) - np.roll(P, 1, 0))
    N = np.zeros_like(P); a = V(0, 0, 1) if su is None else np.asarray(su, float); 
    if abs(T[0] @ a) > .9: a = V(0, 1, 0)
    a = norm(np.cross(np.cross(T[0], a), T[0]))
    for i in range(n): a = norm(a - T[i] * (a @ T[i])); N[i] = a
    B = np.cross(T, N); th = np.linspace(0, 2 * np.pi, ns + 1)
    G = P[:, None] + (N[:, None] * np.cos(th)[None, :, None] + B[:, None] * np.sin(th)[None, :, None] * schiaccia) * r[:, None, None]
    O = np.concatenate([P, P[:1]]) if chiuso else P
    if chiuso: G = np.concatenate([G, G[:1]], 0)
    return orienta(griglia(nome, G, mat, **k), (G - O[:, None]).reshape(-1, 3))

def doppio(p, spess, separa=False):
    """Lamina con spessore: retro e bordo. Il retro usa le stesse UV oppure, con separa, un'isola accanto."""
    n = len(p.v); N = normali_vertici(p.v, p.f); v = np.vstack([p.v, p.v - N * spess]); p.extra['dritto'] = len(p.f)      # le facce del dritto: solo loro scrivono l'occlusione
    f = list(p.f) + [tuple(i + n for i in q[::-1]) for q in p.f]; e = {}
    for q in p.f:
        for i in range(len(q)):
            a, b = q[i], q[(i+1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    f += [(b, a, a + n, b + n) for a, b in e]
    p.v, p.f, p.uv = v, f, np.vstack([p.uv, p.uv + (V(p.uv[:, 0].max() - p.uv[:, 0].min() + .008, 0) if separa else 0)])     # separa: il rovescio ha una pittura sua
    if p.pesi: p.pesi = {k: np.r_[w, w] for k, w in p.pesi.items()}
    p.att = {k: np.concatenate([a, a]) for k, a in p.att.items()}; return p

def normali_vertici(v, f):
    N = np.zeros_like(v)
    for q in f:
        a, b, c = v[q[0]], v[q[1]], v[q[2]]; n = np.cross(b - a, c - a)
        if len(q) == 4: n = n + np.cross(c - a, v[q[3]] - a)
        for i in q: N[i] += n
    return norm(N)

def normali_unite(v, f):
    """Normali per vertice uguali sui due lati delle cuciture UV: spostando i punti non si aprono fessure."""
    _, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel(); N = normali_vertici(v, f); A = np.zeros((inv.max() + 1, 3)); a = np.zeros(len(v))
    for q in f:
        w = np.linalg.norm(np.cross(v[q[1]] - v[q[0]], v[q[2]] - v[q[0]]))
        for i in q: a[i] += w
    np.add.at(A, inv, N * a[:, None]); return norm(A[inv])
def unisci(nome, pp):
    v, f, uv, o = [], [], [], 0; chiavi = {k for p in pp for k in (p.pesi or {})}
    for p in pp: v.append(p.v); uv.append(p.uv); f += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    w = {k: np.concatenate([p.pesi[k] if p.pesi and k in p.pesi else np.zeros(len(p.v)) for p in pp]) for k in chiavi} or None
    a = pp[0]; p = Pezzo(nome, np.vstack(v), f, np.vstack(uv), a.mat, w, a.dens, a.alfa, a.doppia, a.angolo, **a.extra); p.att = {k: np.concatenate([q.att[k] for q in pp]) for k in a.att}; return p

def liscia(v, f, giri=5, lam=.5, fissi=None):
    n = len(v); a = np.array([(q[i], q[(i+1) % len(q)]) for q in f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]])
    a = np.unique(a, axis=0); g = np.bincount(a[:, 0], minlength=n).astype(float)
    for _ in range(giri):
        s = np.stack([np.bincount(a[:, 0], v[a[:, 1], k], n) for k in range(3)], 1) / np.maximum(g, 1)[:, None]
        w = v + (s - v) * lam; v = np.where(fissi[:, None], v, w) if fissi is not None else w
    return v

def suddividi(p):
    """Un taglio Catmull semplice (solo topologia, posizioni lineari)."""
    e, v, uv = {}, list(p.v), list(p.uv); f = []
    W = {k: list(w) for k, w in p.pesi.items()} if p.pesi else {}; A = {k: list(a) for k, a in p.att.items()}
    def add(idx):
        v.append(np.mean([v[i] for i in idx], 0)); uv.append(np.mean([uv[i] for i in idx], 0))
        for w in W.values(): w.append(np.mean([w[i] for i in idx]))
        for a in A.values(): a.append(np.mean([a[i] for i in idx], 0))
        return len(v) - 1
    for q in p.f:
        c = add(q); m = []
        for i in range(len(q)):
            k = tuple(sorted((q[i], q[(i+1) % len(q)])))
            if k not in e: e[k] = add(k)
            m.append(e[k])
        for i in range(len(q)): f.append((q[i], m[i], c, m[i-1]))
    p.v, p.uv, p.f = np.array(v), np.array(uv), f; p.pesi = {k: np.array(w) for k, w in W.items()} or None; p.att = {k: np.array(a) for k, a in A.items()}; return p

def normali_angoli(v, f, gradi):
    """Normali per angolo di faccia, unendo i vertici che stanno nello stesso punto (cuciture UV invisibili)."""
    _, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel()
    fn = []
    for q in f:
        a, b, c = v[q[0]], v[q[1]], v[q[2]]; n = np.cross(b - a, c - a)
        if len(q) == 4: n = n + np.cross(c - a, v[q[3]] - a)
        fn.append(n)
    fn = np.array(fn); fu = norm(fn); cosg = math.cos(math.radians(gradi)); fac = {}
    for i, q in enumerate(f):
        for j in q: fac.setdefault(inv[j], []).append(i)
    out = []
    for i, q in enumerate(f):
        for j in q:
            l = fac[inv[j]]; ok = [k for k in l if fu[k] @ fu[i] > cosg]; s = fn[ok].sum(0) if ok else fn[i]
            out.append(s)
    return norm(np.array(out))

def impacchetta(pezzi, lato, margine=6):
    """Scaffali: ogni pezzo non gemello riceve un rettangolo in pixel. Ritorna pixel per metro."""
    pp = [p for p in pezzi if p.gemello is None]
    for p in pp: p.uv = p.uv - p.uv.min(0); p.dim = np.maximum(p.uv.max(0), 1e-3)
    def prova(k):
        r = sorted(((max(4, math.ceil(p.dim[1] * p.dens * k)) + 2 * margine, max(4, math.ceil(p.dim[0] * p.dens * k)) + 2 * margine, p) for p in pp), key=lambda x: -x[0])
        # profilo "skyline": si posa dove resta più in basso
        sky = np.zeros(lato, int); pos = []
        for h, w, p in r:
            if w > lato: return None
            best = None
            for x in range(0, lato - w + 1, 4):
                y = sky[x:x + w].max()
                if best is None or y < best[0]: best = (y, x)
            y, x = best
            if y + h > lato: return None
            sky[x:x + w] = y + h; pos.append((p, x + margine, y + margine, w - 2 * margine, h - 2 * margine))
        return pos
    a, b = 50, 4000
    for _ in range(16):
        m = (a + b) / 2
        if prova(m): a = m
        else: b = m
    for p, x, y, w, h in prova(a): p.rett = (x, y, w, h); p.ppm = a * p.dens
    for p in pezzi:
        if p.gemello is not None: p.rett, p.ppm = p.gemello.rett, p.gemello.ppm; p.uv = p.uv - p.uv.min(0)
    return a
