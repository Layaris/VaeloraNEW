"""Forma dei mostri: volume unico (campo di distanza) lungo ossa e muscoli, rete, pieghe, rumore.
Assi: +Z davanti, +Y alto, +X sinistra dell'animale. Metri. Si modella solo il lato x>=0, l'altro e' speculare."""
import numpy as np

def V(*a): return np.array(a, float)
def unita(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)

class Forma:
    """Elenco di muscoli e ossa. Ogni pezzo: (tipo, osso, dati, raccordo, operazione)."""
    def __init__(s): s.pezzi = []
    def fuso(s, osso, a, b, ra, rb, k=.03, op=1, lato=None):
        """Muscolo affusolato da a a b; ra, rb = (mezza larghezza di lato, mezza profondita')."""
        a, b = V(*a), V(*b); d = b - a; L = np.linalg.norm(d) + 1e-9; w = d / L
        u = V(1, 0, 0) if lato is None else V(*lato); u = unita(u - w * (u @ w)); v = np.cross(w, u)
        ra = (ra, ra) if np.isscalar(ra) else ra; rb = (rb, rb) if np.isscalar(rb) else rb
        s.pezzi.append(('f', osso, (a, L, w, u, v, ra, rb), k, op)); return s
    def tubo(s, tratti, k=.03, passi=6, lato=None):
        """Un solo volume lungo una curva: tratti = [(osso, punto, (mezza larghezza, mezza profondita')), ...]; niente gobbe alle giunture."""
        P = np.array([t[1] for t in tratti], float); R = np.array([(t[2], t[2]) if np.isscalar(t[2]) else t[2] for t in tratti], float); n = len(P)
        def cr(A, i, t):
            a, b, c, d = A[max(i - 1, 0)], A[i], A[i + 1], A[min(i + 2, n - 1)]; m0 = (c - a) / 2 if i else c - b; m1 = (d - b) / 2 if i + 2 < n else c - b
            return (2*t**3 - 3*t*t + 1) * b + (t**3 - 2*t*t + t) * m0 + (3*t*t - 2*t**3) * c + (t**3 - t*t) * m1
        pezzi = []
        for i in range(n - 1):
            q = [cr(P, i, j / passi) for j in range(passi + 1)]; r = [np.maximum(cr(R, i, j / passi), .002) for j in range(passi + 1)]
            for j in range(passi):
                G = Forma(); G.fuso(tratti[i][0], q[j], q[j + 1], tuple(r[j]), tuple(r[j + 1]), 1, 1, lato); pezzi.append(G.pezzi[0])
        s.pezzi.append(('t', None, pezzi, k, 1)); return s
    def uovo(s, osso, c, r, k=.02, op=1, assi=None):
        s.pezzi.append(('u', osso, (V(*c), V(*r), np.eye(3) if assi is None else np.array(assi, float)), k, op)); return s
    @staticmethod
    def _dist(p, tipo, dati):
        if tipo == 't':
            d = Forma._dist(p, dati[0][0], dati[0][2])
            for q in dati[1:]: d = np.minimum(d, Forma._dist(p, q[0], q[2]))
            return d
        if tipo == 'f':
            a, L, w, u, v, ra, rb = dati; q = p - a; h = q @ w; t = np.clip(h / L, 0, 1); e = h - t * L
            ru = ra[0] + (rb[0] - ra[0]) * t; rv = ra[1] + (rb[1] - ra[1]) * t; rw = np.minimum(ru, rv)
            x, y, z = q @ u, q @ v, e
        else:
            c, r, A = dati; q = (p - c) @ A.T; x, y, z = q[..., 0], q[..., 1], q[..., 2]; ru, rv, rw = r
        k0 = np.sqrt((x / ru) ** 2 + (y / rv) ** 2 + (z / rw) ** 2); k1 = np.sqrt((x / ru**2) ** 2 + (y / rv**2) ** 2 + (z / rw**2) ** 2)
        return np.where(k1 < 1e-6, -np.minimum(np.minimum(ru, rv), rw), k0 * (k0 - 1) / (k1 + 1e-9))
    @staticmethod
    def _scatola(tipo, dati, m):
        if tipo == 't': b = [Forma._scatola(q[0], q[2], m) for q in dati]; return np.min([x[0] for x in b], 0), np.max([x[1] for x in b], 0)
        if tipo == 'f':
            a, L, w, u, v, ra, rb = dati; r = max(*ra, *rb); b = a + w * L
            return np.minimum(a, b) - r - m, np.maximum(a, b) + r + m
        c, r, A = dati; e = np.abs(A.T) @ r; return c - e - m, c + e + m
    def griglia(s, xs, ys, zs, margine=.05, base=None):
        D = np.full((len(xs), len(ys), len(zs)), .2, np.float32) if base is None else base.copy()
        for tipo, _, dati, k, op in s.pezzi:
            lo, hi = s._scatola(tipo, dati, margine if op > 0 else k + .004)
            i = [np.searchsorted(ax, [lo[j], hi[j]]) for j, ax in enumerate((xs, ys, zs))]
            if any(a >= b for a, b in i): continue
            sl = tuple(slice(a, b) for a, b in i)
            P = np.stack(np.meshgrid(xs[sl[0]], ys[sl[1]], zs[sl[2]], indexing='ij'), -1)
            if tipo == 't':   # ogni tratto calcola solo la sua zona
                d = np.full(P.shape[:3], .2, np.float32); ax = [xs[sl[0]], ys[sl[1]], zs[sl[2]]]
                for q in dati:
                    lo, hi = s._scatola(q[0], q[2], margine); z = tuple(slice(*np.searchsorted(a, [lo[j], hi[j]])) for j, a in enumerate(ax)); d[z] = np.minimum(d[z], s._dist(P[z], q[0], q[2])) if all(w.stop > w.start for w in z) else d[z]
            else: d = s._dist(P, tipo, dati)
            D[sl] = unisci(D[sl], d, k, op)
        return D
    def per_osso(s, p, ossa):
        """Distanza dai pezzi di ogni osso (solo quelli aggiunti): serve per i pesi."""
        d = np.full((len(p), len(ossa)), 9., np.float32); ix = {o: i for i, o in enumerate(ossa)}
        for tipo, osso, dati, k, op in [q for z in s.pezzi for q in (z[2] if z[0] == 't' else [z])]:
            if op > 0 and osso in ix: d[:, ix[osso]] = np.minimum(d[:, ix[osso]], s._dist(p, tipo, dati))
        return d

def unisci(a, b, k, op):
    if op > 0: h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
    b = -b; h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25

def asse(tratti):
    """Asse a passo variabile: [(da, a, passo), ...]."""
    r = [np.arange(a, b - 1e-6, p) for a, b, p in tratti]; r.append([tratti[-1][1]]); return np.concatenate(r).astype(np.float32)

class Campo:
    """Griglia del campo con lettura interpolata; x e' speculare."""
    def __init__(s, D, xs, ys, zs, Ds=None): s.D, s.assi, s.Ds = D, (xs, ys, zs), Ds   # Ds: campo del solo lato sinistro, se diverso
    def __call__(s, p):
        if s.Ds is not None:
            z = p[:, 0] > 0; r = np.empty(len(p), np.float32); Q = Campo(s.D, *s.assi), Campo(s.Ds, *s.assi); r[~z] = Q[0](p[~z]); r[z] = Q[1](p[z]); return r
        q = p.copy(); q[:, 0] = np.abs(q[:, 0]); I, F = [], []
        for j, ax in enumerate(s.assi):
            f = np.interp(q[:, j], ax, np.arange(len(ax))); i = np.minimum(f.astype(int), len(ax) - 2); I.append(i); F.append((f - i).astype(np.float32))
        r = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    r = r + s.D[I[0] + a, I[1] + b, I[2] + c] * (F[0] if a else 1 - F[0]) * (F[1] if b else 1 - F[1]) * (F[2] if c else 1 - F[2])
        return r
    def normale(s, p, e=.003):
        g = np.zeros_like(p)
        for j in range(3): d = np.zeros(3); d[j] = e; g[:, j] = s(p + d) - s(p - d)
        return unita(g)

def rete(D, xs, ys, zs, Ds=None):
    """Superficie a zero come rete di quadrilateri (surface nets) su griglia a passo variabile, gia' specchiata."""
    D = np.concatenate([D[:0:-1], D if Ds is None else Ds], 0); xs = np.concatenate([-xs[:0:-1], xs]); S = D < 0
    n = np.array(D.shape); att = np.zeros(n - 1, bool); primo = S[:-1, :-1, :-1]
    ang = [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]
    sl = lambda o: tuple(slice(o[j], n[j] - 1 + o[j]) for j in range(3))
    for o in ang[1:]: att |= S[sl(o)] != primo
    I = np.argwhere(att); som = np.zeros((len(I), 3)); cnt = np.zeros(len(I)); ax = (xs, ys, zs)
    for o in ang:
        for j in range(3):
            if o[j]: continue
            A = I + o; B = A.copy(); B[:, j] += 1; da, db = D[tuple(A.T)], D[tuple(B.T)]; m = (da < 0) != (db < 0)
            t = np.where(m, da / np.where(da == db, 1, da - db), 0)
            pa = np.stack([ax[q][A[:, q]] for q in range(3)], 1); pb = np.stack([ax[q][B[:, q]] for q in range(3)], 1)
            som += np.where(m[:, None], pa + (pb - pa) * t[:, None], 0); cnt += m
    P = som / cnt[:, None]; ID = np.full(n - 1, -1, np.int32); ID[tuple(I.T)] = np.arange(len(I)); F = []
    for j in range(3):
        a, b = (j + 1) % 3, (j + 2) % 3; s0 = [slice(1, -1)] * 3; s0[j] = slice(0, -1); s1 = list(s0); s1[j] = slice(1, None)
        c = S[tuple(s0)] != S[tuple(s1)]; E = np.argwhere(c) + [0 if q == j else 1 for q in range(3)]; den = S[tuple(E.T)]
        def cella(da, db): Q = E.copy(); Q[:, a] -= da; Q[:, b] -= db; return ID[tuple(Q.T)]
        q = np.stack([cella(1, 1), cella(0, 1), cella(0, 0), cella(1, 0)], 1); q[~den] = q[~den][:, ::-1]; F.append(q)
    return P, np.concatenate(F)

class Rumore:
    """Rumore morbido 3D ripetibile (seme fisso)."""
    def __init__(s, seme=7, n=64): s.n = n; s.T = np.random.default_rng(seme).random((n, n, n)).astype(np.float32)
    def __call__(s, p):
        f = np.floor(p); i = f.astype(np.int32) % s.n; t = (p - f).astype(np.float32); t = t * t * (3 - 2 * t); j = (i + 1) % s.n
        x0, x1, y0, y1, z0, z1 = i[:, 0], j[:, 0], i[:, 1], j[:, 1], i[:, 2], j[:, 2]; a, b, c = t.T; T = s.T
        l = lambda u, v, w: u + (v - u) * w
        return l(l(l(T[x0, y0, z0], T[x1, y0, z0], a), l(T[x0, y1, z0], T[x1, y1, z0], a), b), l(l(T[x0, y0, z1], T[x1, y0, z1], a), l(T[x0, y1, z1], T[x1, y1, z1], a), b), c)
    def nuvole(s, p, ott=3): return sum(s(p * 2**o + 11.3 * o) * .5**o for o in range(ott)) / sum(.5**o for o in range(ott))

def gradino(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
