"""Rumori ripetibili senza cuciture: la base di tutte le texture del mondo."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree

def griglia(n):
    a = (np.arange(n) + .5) / n
    return np.meshgrid(a, a)                      # u (orizzontale), v (verticale, 0 in alto)

def perlin(u, v, fu, fv, seme=0):
    """Rumore a gradiente con periodo intero: u, v in 0..1 si ripetono."""
    r = np.random.default_rng(seme)
    ang = r.uniform(0, 2*np.pi, (fv, fu)); gx, gy = np.cos(ang), np.sin(ang)
    x, y = u*fu, v*fv; ix, iy = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x-ix, y-iy
    s = lambda t: t*t*t*(t*(t*6-15)+10)
    def g(dx, dy):
        a, b = (iy+dy) % fv, (ix+dx) % fu
        return gx[a, b]*(fx-dx) + gy[a, b]*(fy-dy)
    sx, sy = s(fx), s(fy)
    return ((g(0,0)*(1-sx)+g(1,0)*sx)*(1-sy) + (g(0,1)*(1-sx)+g(1,1)*sx)*sy) * 1.41

def fbm(u, v, fu, fv, ottave=5, seme=0, resa=.5, cresta=False):
    t = 0; a = 1; tot = 0
    for o in range(ottave):
        p = perlin(u, v, fu*2**o, fv*2**o, seme+o*17)
        t = t + a*((1-2*np.abs(p)) if cresta else p); tot += a; a *= resa
    return t/tot

def celle(n, punti, seme=0, sx=1., k=2, schiaccia=.0):
    """Distanze dai k punti più vicini (ripetibile). Restituisce distanze e indice."""
    r = np.random.default_rng(seme); P = r.random((punti, 2)); P[:, 0] *= sx
    u, v = griglia(n); t = cKDTree(P, boxsize=[sx, 1.])
    d, i = t.query(np.stack([(u*sx).ravel() % sx, v.ravel()], 1), k=k)
    return d.reshape(n, n, k), i.reshape(n, n, k)

def liscio(a, b, x):
    t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)

def norma(x):
    a, b = np.percentile(x, .5), np.percentile(x, 99.5); return np.clip((x-a)/(b-a+1e-9), 0, 1)

def sfoca(x, s): return nd.gaussian_filter(x, s, mode='wrap')

def mescola(a, b, t):
    t = t[..., None] if np.ndim(t) == 2 else t
    return a*(1-t) + b*t

def hexa(h):
    h = h.lstrip('#'); return np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])

def rampa(x, *fermi):
    """x 0..1 -> colore; fermi = (posizione, '#hex')"""
    p = [f[0] for f in fermi]; c = np.array([hexa(f[1]) for f in fermi])
    return np.stack([np.interp(x, p, c[:, i]) for i in range(3)], -1)

def normale(h, forza):
    """Altezza (in pixel equivalenti) -> normale stile OpenGL, u a destra e v in alto."""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))*.5*forza; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0))*.5*forza
    n = np.stack([-dx, -dy, np.ones_like(h)], -1); return n/np.linalg.norm(n, axis=-1, keepdims=True)

def cavita(h, *raggi):
    """Occlusione dal rilievo: quanto un punto sta sotto i vicini, a più scale."""
    o = 0
    for r in raggi: o = o + np.clip(sfoca(h, r) - h, 0, None)
    return o
