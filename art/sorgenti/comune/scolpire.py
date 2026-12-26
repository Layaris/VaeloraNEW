"""Scalpello: si scolpisce per volumi (distanze con segno su una griglia), poi si ricava la pelle e la si alleggerisce.
Stessi assi del kit: X a destra, Y in alto, fronte verso +Z, metri. Una forma è una funzione f(x, y, z) -> distanza (negativa dentro)."""
import numpy as np
from scipy import ndimage as nd
A3 = lambda *p: np.array(p, 'f8')
liscio = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def unisci(a, b, k=0.):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*.25
def togli(a, b, k=0.): return -unisci(-a, b, k)
def dentro(a, b, k=0.): return -unisci(-a, -b, k)

class Blocco:
    """Il blocco di pietra: una griglia di distanze tra due angoli, con passo h."""
    def __init__(s, lo, hi, h):
        s.lo = np.array(lo, float); s.h = h; s.n = np.ceil((np.array(hi, float)-s.lo)/h).astype(int)+1; s.D = np.full(s.n, 9., 'f4'); s.ax = [(s.lo[i]+h*np.arange(s.n[i])).astype('f4') for i in range(3)]
    def zona(s, lo=None, hi=None):
        if lo is None: return (slice(None),)*3
        a = np.clip(np.floor((np.array(lo)-s.lo)/s.h).astype(int), 0, s.n-1); b = np.clip(np.ceil((np.array(hi)-s.lo)/s.h).astype(int)+1, 1, s.n); return tuple(slice(i, max(i+1, j)) for i, j in zip(a, b))
    def punti(s, z): return s.ax[0][z[0]][:, None, None], s.ax[1][z[1]][None, :, None], s.ax[2][z[2]][None, None, :]
    def metti(s, f, lo=None, hi=None, k=0., modo=unisci):
        z = s.zona(lo, hi); s.D[z] = modo(s.D[z], np.broadcast_to(f(*s.punti(z)), s.D[z].shape).astype('f4'), k); return s
    def scava(s, f, lo=None, hi=None, k=0.): return s.metti(f, lo, hi, k, togli)
    def gonfia(s, f, lo=None, hi=None):
        """Aggiunge rilievo alla pelle: f in metri, positivo = verso fuori."""
        z = s.zona(lo, hi); s.D[z] -= np.broadcast_to(f(*s.punti(z)), s.D[z].shape).astype('f4'); return s
    def rumore(s, passo, seme, z=(slice(None),)*3):
        """Rumore morbido 0..1 (circa) con macchie larghe `passo` metri."""
        r = np.random.default_rng(seme); q = np.ceil(s.n*s.h/passo).astype(int)+3; g = r.random(q).astype('f4'); c = [np.arange(s.n[i])*s.h/passo+1 for i in range(3)]
        for i in range(3): g = _spline(g, c[i], i)
        return g[z]

def _spline(g, c, asse):
    """Ingrandisce una griglia lungo un asse con una curva a quattro punti."""
    g = np.moveaxis(g, asse, 0); i = np.floor(c).astype(int); f = (c-i).astype('f4'); n = len(g)-1; w = [(1-f)**3/6, (3*f**3-6*f**2+4)/6, (-3*f**3+3*f**2+3*f+1)/6, f**3/6]; o = sum(w[k].reshape(-1, *[1]*(g.ndim-1))*g[np.clip(i+k-1, 0, n)] for k in range(4)); return np.moveaxis(o, 0, asse)

# ---- le forme
def gira(x=0, y=0, z=0):
    a, b, c = np.radians([x, y, z]); X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]]); Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]]); return Y@X@Z
def posa(f, p=(0, 0, 0), R=None, s=1.):
    """La forma f spostata in p, girata con R e ingrandita di s."""
    p = np.array(p, float); M = np.eye(3) if R is None else np.array(R).T
    def g(x, y, z): x, y, z = (x-p[0])/s, (y-p[1])/s, (z-p[2])/s; return f(M[0, 0]*x+M[0, 1]*y+M[0, 2]*z, M[1, 0]*x+M[1, 1]*y+M[1, 2]*z, M[2, 0]*x+M[2, 1]*y+M[2, 2]*z)*s
    return g
def cassa(a, b, c, r=.02): return lambda x, y, z: (lambda X, Y, Z: np.sqrt(np.maximum(X, 0)**2+np.maximum(Y, 0)**2+np.maximum(Z, 0)**2)+np.minimum(np.maximum(X, np.maximum(Y, Z)), 0)-r)(np.abs(x)-a+r, np.abs(y)-b+r, np.abs(z)-c+r)
def uovo(a, b, c): return lambda x, y, z: (lambda q, w: q*(q-1)/np.maximum(w, 1e-4))(np.sqrt((x/a)**2+(y/b)**2+(z/c)**2), np.sqrt((x/a**2)**2+(y/b**2)**2+(z/c**2)**2))
def cono(a, b, ra, rb):
    """Capsula tra due punti con due raggi."""
    a, b = np.array(a, float), np.array(b, float); d = b-a; L = d@d
    def g(x, y, z): t = np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/L, 0, 1); return np.sqrt((x-a[0]-d[0]*t)**2+(y-a[1]-d[1]*t)**2+(z-a[2]-d[2]*t)**2)-(ra+(rb-ra)*t)
    return g
def rullo(r, h, k=.01): return lambda x, y, z: (lambda a, b: np.sqrt(np.maximum(a, 0)**2+np.maximum(b, 0)**2)+np.minimum(np.maximum(a, b), 0)-k)(np.sqrt(x*x+z*z)-r+k, np.abs(y)-h+k)   # cilindro in piedi
def ciambella(R, r): return lambda x, y, z: np.sqrt((np.sqrt(x*x+z*z)-R)**2+y*y)-r
def filo(punti, raggi, bb=None):
    """Tubo lungo una spezzata: raggi uno per punto."""
    P = [np.array(p, float) for p in punti]; f = [cono(P[i], P[i+1], raggi[i], raggi[i+1]) for i in range(len(P)-1)]
    return lambda x, y, z: np.minimum.reduce([np.broadcast_to(q(x, y, z), np.broadcast_shapes(x.shape, y.shape, z.shape)) for q in f])
def lama(prof):
    """Colonna a sezione ovale che cambia con l'altezza. prof = [(y, rx, rz, cx, cz)]."""
    q = np.array(prof, float)
    def g(x, y, z):
        rx, rz, cx, cz = (np.interp(y, q[:, 0], q[:, i]) for i in range(1, 5)); u, w = (x-cx)/rx, (z-cz)/rz; r = np.sqrt(u*u+w*w); d = (r-1)*np.minimum(rx, rz)*np.where(r > 1, 1, .9); return np.maximum(d, np.maximum(q[0, 0]-y, y-q[-1, 0]))
    return g

# ---- dalla griglia alla maglia
def pelle(b):
    """Pelle liscia a quadrati (reti di superficie). Restituisce punti, triangoli, normali."""
    D = b.D.copy(); D[[0, -1]] = D[:, [0, -1]] = D[:, :, [0, -1]] = 1; S = D < 0; n = np.array(D.shape)
    c = np.zeros(n-1, 'i1'); V = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(q, m-1+q) for q, m in zip(o, n))
    for o in V: c += S[sl(o)]
    I = np.argwhere((c > 0) & (c < 8)); idx = np.full(n-1, -1, 'i4'); idx[tuple(I.T)] = np.arange(len(I)); som = np.zeros((len(I), 3), 'f4'); q = np.zeros(len(I), 'f4')
    for a in V:
        for ax in range(3):
            if a[ax]: continue
            e = list(a); e[ax] = 1; da, de = D[tuple((I+a).T)], D[tuple((I+e).T)]; m = (da < 0) != (de < 0); t = np.where(m, da/np.where(m, da-de, 1), 0); p = np.tile(np.array(a, 'f4'), (len(I), 1)); p[:, ax] = t; som += p*m[:, None]; q += m
    P = (I+som/q[:, None])*b.h+b.lo; F = []
    for ax in range(3):
        u, v = (ax+1) % 3, (ax+2) % 3; s0 = [slice(None)]*3; s1 = [slice(None)]*3; s0[ax] = slice(0, -1); s1[ax] = slice(1, None); m = S[tuple(s0)] != S[tuple(s1)]; E = np.argwhere(m); E = E[(E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < n[u]-1) & (E[:, v] < n[v]-1)]
        def id_(du, dv): g = E.copy(); g[:, u] -= du; g[:, v] -= dv; return idx[tuple(g.T)]
        Q = np.stack([id_(1, 1), id_(0, 1), id_(0, 0), id_(1, 0)], 1); fuori = S[tuple(E.T)]; Q[~fuori] = Q[~fuori][:, ::-1]; F.append(Q)
    return P, np.vstack(F)
def copia(b):
    """Una scultura già fatta usata come forma: si può posare, girare e ripetere dentro un'altra."""
    def g(x, y, z):
        c = np.stack(np.broadcast_arrays((x-b.lo[0])/b.h, (y-b.lo[1])/b.h, (z-b.lo[2])/b.h)); fuori = np.sqrt(sum(np.maximum(np.maximum(-c[i], c[i]-b.n[i]+1), 0)**2 for i in range(3)))*b.h
        return nd.map_coordinates(np.clip(b.D, -.2, .2), c, order=1, mode='nearest', prefilter=False)+fuori
    return g
def scatola(lo, hi, p, R=None, s=1.):
    """Gli angoli della zona occupata da una forma posata."""
    R = np.eye(3) if R is None else R; q = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])@R.T*s+np.array(p, float); return q.min(0), q.max(0)
