"""Attrezzi delle icone: superfici fitte con rilievo e colore per punto, tubi, torniti, luci, resa, ritocco.

Spazio: 100 unità = una casella. Nei disegni y va in giù (come in un SVG); in 3D x a destra, y in su, z verso chi guarda.
Ogni pezzo nasce da un `Foglio`: una griglia con un'altezza e degli strati di materiale. Il foglio si piega nello spazio
con una `mappa(x, y, h) -> xyz` (piastra, tubo, tornito, scarpa...). Colore, ruvidità e metallo si dipingono dopo,
leggendo le creste e gli incavi veri: gli spigoli si lucidano, nei solchi resta lo sporco."""
import math, re, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
import bpy

g = math.pi / 180
def lin(c):
    """'#rrggbb' o terna sRGB 0..1 -> lineare"""
    if isinstance(c, str): c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
def gr(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def misto(a, b, t): t = np.asarray(t)[..., None] if np.ndim(t) else t; return a * (1 - t) + b * t

# ------------------------------------------------------------------ tracciati
def tracciato(d, passo=1.):
    """'M x y L x y Q cx cy x y C ... Z' (assolute) -> elenco di spezzate"""
    k = re.findall(r'[MLQCZ]|-?\d+\.?\d*(?:e-?\d+)?', d); i = 0; out = []; p = None; c = None
    def n(q): nonlocal i; v = [float(x) for x in k[i:i + q]]; i += q; return v
    while i < len(k):
        if k[i].isalpha(): c = k[i]; i += 1
        if c == 'Z': out[-1].append(out[-1][0]); c = None; continue
        if c == 'M': p = n(2); out.append([tuple(p)]); c = 'L'; continue
        if c == 'L': p = n(2); out[-1].append(tuple(p)); continue
        P = [p] + [n(2) for _ in range(2 if c == 'Q' else 3)]; P = np.array(P); m = max(4, int(np.abs(np.diff(P, axis=0)).sum() / passo))
        t = np.linspace(0, 1, m + 1)[1:, None]
        q = (1-t)**2*P[0] + 2*t*(1-t)*P[1] + t*t*P[2] if c == 'Q' else (1-t)**3*P[0] + 3*t*(1-t)**2*P[1] + 3*t*t*(1-t)*P[2] + t**3*P[3]
        out[-1] += [tuple(v) for v in q]; p = list(P[-1])
    return out
def liscia(punti, chiusa=False, passi=14):
    """Curva morbida (Catmull-Rom) per punti; ritorna una spezzata."""
    P = np.asarray(punti, float); n = len(P); r = []
    for i in range(n if chiusa else n - 1):
        a, b, c, d = (P[(i + j) % n] if chiusa else P[min(max(i + j, 0), n - 1)] for j in (-1, 0, 1, 2)); t = np.linspace(0, 1, passi, endpoint=False)[:, None]
        r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    r = np.concatenate(r); return r if chiusa else np.vstack([r, P[-1]])
def spirale(cx, cy, r, giri=1.6, da=0, verso=1, r0=.12):
    t = np.linspace(0, 1, 60); a = da * g + verso * t * giri * 2 * math.pi; q = r * (1 - (1 - r0) * t); return np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q], 1)
def specchio(L, cx=0): return [np.array([(2 * cx - x, y) for x, y in l]) for l in L]
def gira2(L, a, cx=0, cy=0, k=1): c, s = math.cos(a * g) * k, math.sin(a * g) * k; return [np.array([(cx + x * c - y * s, cy + x * s + y * c) for x, y in l]) for l in L]
def _spezzate(q):
    if isinstance(q, str): return tracciato(q)
    if isinstance(q, np.ndarray) and q.ndim == 2: return [q]
    if isinstance(q, (list, tuple)) and len(q) and np.ndim(q[0]) == 1 and not isinstance(q[0], str): return [q]
    r = []
    for x in q: r += _spezzate(x)
    return r

# ------------------------------------------------------------------ foglio
class Foglio:
    def __init__(s, x0, y0, x1, y1, passo=.25, seme='x', giro=False):
        s.x0, s.y0, s.passo, s.giro = x0, y0, passo, giro; s.W, s.H = max(4, int(round((x1 - x0) / passo)) + 1), max(4, int(round((y1 - y0) / passo)) + 1)
        s.x = np.linspace(x0, x1, s.W, dtype=np.float32); s.y = np.linspace(y0, y1, s.H, dtype=np.float32); s.X, s.Y = np.meshgrid(s.x, s.y)
        s.h = np.zeros((s.H, s.W), np.float32); s.sag = np.ones_like(s.h); s.strati = []; s.caso = np.random.default_rng(zlib.crc32(seme.encode())); s.x1, s.y1 = x1, y1
    # --- maschere
    def _disegna(s, f, ss=3):
        im = Image.new('L', (s.W * ss, s.H * ss)); d = ImageDraw.Draw(im); k = ss / s.passo; f(d, lambda l: [((x - s.x0) * k + ss / 2, (y - s.y0) * k + ss / 2) for x, y in l], k)
        return np.asarray(im.resize((s.W, s.H), Image.BOX), np.float32) / 255
    def pieno(s, q):
        if isinstance(q, str) and q.count('M') > 1:   # tracciato con buchi: pari e dispari
            r = np.zeros_like(s.h)
            for l in _spezzate(q): a = s._disegna(lambda d, t, k: d.polygon(t(l), fill=255)); r = r + a - 2 * r * a
            return r
        L = _spezzate(q); return s._disegna(lambda d, t, k: [d.polygon(t(l), fill=255) for l in L])
    def linee(s, q, w):
        L = _spezzate(q)
        def f(d, t, k):
            for l in L:
                p = t(l); d.line(p, fill=255, width=max(1, int(round(w * k))), joint='curve'); r = w * k / 2
                for x, y in (p[0], p[-1]): d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        return s._disegna(f)
    def dist(s, m, dentro=True):
        """distanza dal bordo della maschera, in unità; legge i pixel mezzi pieni, quindi niente scalini"""
        m = m if dentro else 1 - m; q = m < .999
        if not q.any(): return np.full_like(s.h, 1e3)
        d, i = nd.distance_transform_edt(~q, return_indices=True); return nd.gaussian_filter(np.maximum(d + m[i[0], i[1]] - .5, 0), .7).astype(np.float32) * s.passo * (m > .02)
    def filo(s, q):
        """distanza esatta dal contorno di un tracciato chiuso (0 fuori): smussi lisci, senza gradini"""
        from scipy.spatial import cKDTree
        m = s.pieno(q); P = []
        for l in _spezzate(q):
            l = np.asarray(l, float); l = np.vstack([l, l[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]; t = np.arange(0, d[-1], .06); P.append(np.stack([np.interp(t, d, l[:, 0]), np.interp(t, d, l[:, 1])], 1))
        r = np.zeros_like(s.h); i = m > 0; r[i] = cKDTree(np.concatenate(P)).query(np.stack([s.X[i], s.Y[i]], 1))[0]; return r * (m > .5)
    def rumore(s, grana, seme=None, ott=1, sx=1, sy=1):
        """rumore morbido -1..1, grana in unità"""
        r = np.zeros_like(s.h); tot = 0; c = s.caso if seme is None else np.random.default_rng(seme)
        for o in range(ott):
            gx, gy = grana * sx / 2**o, grana * sy / 2**o; w, h = max(2, int((s.x1 - s.x0) / gx) + 4), max(2, int((s.y1 - s.y0) / gy) + 4)
            A = c.uniform(-1, 1, (h, w)).astype(np.float32)
            if s.giro: A[:, -4:] = A[:, :4]
            q = nd.map_coordinates(A, [np.linspace(1, h - 3, s.H)[:, None] * np.ones((1, s.W)), np.linspace(0 if s.giro else 1, w - 4 if s.giro else w - 3, s.W)[None] * np.ones((s.H, 1))], order=2, mode='nearest')
            r += q * .55**o; tot += .55**o
        return r / tot
    def sfoca(s, a, u): return nd.gaussian_filter(a, u / s.passo, mode=('nearest', 'wrap') if s.giro else 'nearest')
    # --- rilievo
    def sagoma(s, q): 
        if isinstance(q, np.ndarray) and q.shape == s.h.shape: s.sag = q; s.ds = s.dist(q)
        else: s.sag = s.pieno(q); s.ds = s.filo(q)
        return s
    def smusso(s, m, alt, largo, forma='tondo'):
        """alza la maschera m di `alt`, con il bordo che sale in `largo` unità"""
        d = np.clip(s.dist(m) / largo, 0, 1); p = np.sqrt(1 - (1 - d) ** 2) if forma == 'tondo' else d if forma == 'dritto' else gr(0, 1, d); s.h += p * alt; return s
    def cordone(s, q, w, alt):
        """filo tondo in rilievo lungo le linee; ritorna la maschera"""
        m = s.linee(q, w); d = s.dist(m); s.h += np.sqrt(np.clip(1 - (1 - np.clip(d / (w / 2), 0, 1)) ** 2, 0, 1)) * alt; return m
    def solco(s, q, w, prof): m = s.linee(q, w); s.h -= s.sfoca(m, w * .3) * prof; return m
    def borchie(s, punti, r, alt=None, mat=None):
        alt = alt or r * .8; m = np.zeros_like(s.h)
        for x, y in punti:
            d = np.hypot(s.X - x, s.Y - y); c = d < r; s.h[c] = np.maximum(s.h[c], np.median(s.h[(d < r * 1.3) & (d > r)]) if ((d < r * 1.3) & (d > r)).any() else 0) ; s.h += np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)) * alt; s.h -= gr(r * 1.7, r * 1.02, d) * (d >= r) * alt * .3; m = np.maximum(m, gr(r * 1.05, r * .9, d))
        if mat: s.strato(m, mat)
        return m
    def strato(s, m, mat): s.strati.append((np.broadcast_to(np.asarray(m, np.float32), s.h.shape), mat)); return s
    # --- colore
    def _dipingi(s):
        z = s.h; c1 = z - s.sfoca(z, .8); c2 = z - s.sfoca(z, 2.6); s.cresta = np.clip(c1 * 1.6 + c2 * .8, 0, 1); s.incavo = np.clip(-(c1 * 1.5 + c2 * .9), 0, 1)
        C = np.zeros(z.shape + (3,), np.float32); A = np.zeros(z.shape + (3,), np.float32); E = np.zeros_like(C); A[..., 1] = .5
        for m, mat in s.strati:
            c, met, ruv, *e = mat(s); t = m[..., None]; C = C * (1 - t) + c * t; q = np.stack(np.broadcast_arrays(np.float32(met), np.float32(ruv), np.float32(e[1] if len(e) > 1 else 0)), -1); A = A * (1 - t) + q * t; E = E * (1 - t) + (e[0] if e else 0) * t
        return C, A, E
    def fine(s, mappa=None, retro=False, trasf=None, soglia=.5):
        C, A, E = s._dipingi(); f = mappa or (lambda x, y, h: (x, -y, h)); P = np.stack(np.broadcast_arrays(*f(s.X, s.Y, s.h)), -1).astype(np.float32)
        dentro = s.sag > soglia; maglia(P, dentro, C, A, E, trasf, s.giro)
        if retro: maglia(np.stack([P[..., 0], P[..., 1], -P[..., 2]], -1), dentro, C, A, E, trasf, s.giro, rovescio=True)
        return s

# ------------------------------------------------------------------ materiali: funzione(foglio) -> colore, metallo, ruvidità[, luce, velo]
def _graffi(s, quanti=1., lungo=9, ang=None):
    n = int(quanti * (s.x1 - s.x0) * (s.y1 - s.y0) / 60) + 3; L = []
    for _ in range(n):
        x, y = s.caso.uniform(s.x0, s.x1), s.caso.uniform(s.y0, s.y1); a = s.caso.normal(ang, 25) * g if ang is not None else s.caso.uniform(0, 7); l = s.caso.uniform(.2, 1) ** 2 * lungo; L.append([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)])
    return s.sfoca(s.linee(L, .22), .08)
def metallo(chiaro, medio, scuro, ruv=.34, graffi=1., usura=1., patina=None, quanta=.0, ang=None, met=1., martello=0):
    """metallo vero: spigoli lucidi, fondo brunito, sporco nei solchi, graffi; patina = colore dell'ossido (ruggine, verderame)"""
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        n = s.rumore(14, ott=4); n2 = s.rumore(3, ott=3); gf = _graffi(s, graffi, ang=ang) * (n2 > -.4); k = np.clip(gr(.05, .5, s.cresta) * usura * (1 + n2 * .7), 0, 1)
        col = misto(np.broadcast_to(b, s.h.shape + (3,)), c, np.clip(.28 - n * .5 + n2 * .22, 0, .9)); col = misto(col, a, np.clip(k + gf * .45, 0, 1)); col = misto(col, c * .45, gr(.04, .38, s.incavo) * .92); r = ruv + n2 * .09 + n * .07 - k * .1 + gf * .1 + s.incavo * .3; m = np.full_like(s.h, met)
        if patina is not None:
            q = np.clip(gr(.12 - quanta, .75 - quanta, n * .6 + n2 * .35 + s.incavo * .9) - k * .8, 0, 1); col = misto(col, lin(patina) * (1 + n2[..., None] * .35), q); m = m * (1 - q * .85); r = r + q * .35
        return col, m, np.clip(r, .12, .95)
    return f
def cuoio(chiaro, medio, scuro, ruv=.46, usura=1.):
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        n = s.rumore(16, ott=4); n2 = s.rumore(2.2, ott=3); gf = _graffi(s, .8, 7); k = np.clip(gr(.03, .4, s.cresta) * usura * (.8 + n2 * .8) + gf * .35 + gr(.35, .9, n) * .35, 0, 1)
        col = misto(np.broadcast_to(b, s.h.shape + (3,)), c, np.clip(.35 - n * .55 + n2 * .28, 0, 1)); col = misto(col, a, k * .85); col = misto(col, c * .35, gr(.03, .35, s.incavo) * .9); return col, 0., np.clip(ruv + n2 * .12 + n * .08 - k * .05, .2, .95)
    return f
def stoffa(chiaro, medio, scuro, ruv=.72, trama=.5, sporco=.4):
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        n = s.rumore(22, ott=4); n2 = s.rumore(2.5, ott=2); t = (np.sin(s.X * 5.2) * np.sin(s.Y * 5.2)) * trama; z = s.h - s.sfoca(s.h, 4)
        col = misto(np.broadcast_to(b, s.h.shape + (3,)), a, np.clip(np.clip(z * .22, 0, .42) + gr(.2, .9, s.cresta) * .3 + t * .05, 0, 1)); col = misto(col, c, np.clip(gr(.1, 2.6, -z) * .8 + gr(.1, .8, -n) * sporco + n2 * .1, 0, .95)); return col, 0., np.clip(ruv + n2 * .08, .3, 1)
    return f
def sasso(chiaro, medio, scuro, ruv=.7):
    """roccia: fondo quieto, grana fine, spigoli scheggiati più chiari"""
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        n = s.rumore(18, ott=5); n2 = s.rumore(1.6, ott=2); z = s.h - s.sfoca(s.h, 1.6); k = np.clip(gr(.05, .7, z) * .7, 0, 1); col = misto(np.broadcast_to(b, s.h.shape + (3,)), c, np.clip(.4 - n * .5 + n2 * .12, 0, 1)); col = misto(col, a, k); col = misto(col, c * .5, gr(.05, .7, -z) * .8); return col, 0., np.clip(ruv + n2 * .1 - k * .1, .2, .95)
    return f
def legno(chiaro, medio, scuro, ruv=.5, verso='y'):
    a, b, c = lin(chiaro), lin(medio), lin(scuro)
    def f(s):
        kx, ky = (1, 14) if verso == 'y' else (14, 1); v = s.rumore(1.3, ott=3, sx=kx, sy=ky); n = s.rumore(14, ott=3); k = gr(.25, .8, np.clip((s.h - s.sfoca(s.h, .8)) * 1.6, 0, 1))
        col = misto(np.broadcast_to(b, s.h.shape + (3,)), c, np.clip(.3 + v * .75 - n * .3, 0, 1)); col = misto(col, a, np.clip(k * .5 + gr(.2, .9, -v) * .35, 0, 1)); col = misto(col, c * .4, gr(.04, .4, s.incavo) * .85); return col, 0., np.clip(ruv + v * .15, .2, .95)
    return f
def gemma(luce, forza=.8, scuro=None, ruv=.07):
    a = lin(luce); b = lin(scuro) if scuro else a * .06
    def f(s): n = s.rumore(5, ott=3); q = np.clip(.5 + n * .8, 0, 1); return misto(np.broadcast_to(b, s.h.shape + (3,)), a, q * .7), 0., ruv, a * (forza * q[..., None] ** 2)
    return f
def tinta(c, ruv=.5, met=0., var=.25, luce=None, forza=0):
    a = lin(c)
    def f(s): n = s.rumore(6, ott=3); col = a * (1 + n[..., None] * var); return misto(col, a * .25, gr(.05, .5, s.incavo) * .8), met, ruv, *((lin(luce) * forza,) if luce else ())
    return f
def rovente(mat, luce='#ff5a14', forza=5., dove=None):
    """aggiunge brace nei solchi profondi di un materiale"""
    a = lin(luce)
    def f(s):
        r = mat(s); q = gr(.25, .8, s.incavo) if dove is None else dove(s); n = .7 + .5 * s.rumore(12, ott=2); return misto(r[0], a * .3, q), r[1] * (1 - q), r[2], a * (forza * np.clip(q * n, 0, 1.4))[..., None]
    return f

# ------------------------------------------------------------------ mappe nello spazio
def matrice(giro=(0, 0, 0), sposta=(0, 0, 0), scala=1.):
    a, b, c = (x * g for x in giro); ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    R = np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]); M = np.eye(4); M[:3, :3] = R * np.asarray(scala); M[:3, 3] = sposta; return M
def foglio_tondo(r, y0, y1, passo=.3, seme='t'): F = Foglio(-math.pi * r, y0, math.pi * r, y1, passo, seme, giro=True); F.r0 = r; F.A = F.X / r; return F
def tornio(F, raggi, ell=1., cx=0, cz=0):
    """solido di rotazione: profilo [(y, r)], y in giù; ell = schiacciamento in z. F nasce da foglio_tondo"""
    Y, R = np.array(raggi, float).T; r0 = F.r0
    def f(x, y, h): r = np.interp(y, Y, R) + h; a = x / r0; return cx + np.sin(a) * r, -y, cz + np.cos(a) * r * ell
    return f
def tubo(asse, raggi, mat=None, trasf=None, ell=1., passo=.3, seme='tubo', rilievo=None, chiuso=False, gira=0.):
    """tubo lungo una curva 3D (x, y in giù, z). raggi: numero, elenco o funzione di t 0..1. rilievo(F, t) dipinge e scolpisce"""
    A = np.asarray(asse, float) * [1, -1, 1]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; L = d[-1]; T = np.gradient(A, d, axis=0)
    if chiuso: T[0] = T[-1] = unita(T[0] + T[-1])
    T = unita(T); N = np.zeros_like(A); v = np.array([0, 0, 1.]) if abs(T[0][2]) < .8 else np.array([1., 0, 0])
    for i, t in enumerate(T): v = v - t * (v @ t); v /= np.linalg.norm(v); N[i] = v
    B = np.cross(T, N); r = raggi if callable(raggi) else (lambda t: np.interp(t, np.linspace(0, 1, len(np.atleast_1d(raggi))), np.atleast_1d(raggi))); t = np.linspace(0, 1, 50); F = foglio_tondo(max(float(np.max(r(t))), .3), 0, L, passo, seme); F.t = F.Y / L
    if mat: F.strato(1, mat)
    if rilievo: rilievo(F, F.t)
    yy = F.y; q = lambda M: np.stack([np.interp(yy, d, M[:, j]) for j in range(3)], -1)[:, None]; a = F.A[..., None] + gira * g; R = r(F.t)[..., None] + F.h[..., None]; P = q(A) + (q(N) * np.cos(a) * ell + q(B) * np.sin(a)) * R
    return F.fine(lambda x, y, h: (P[..., 0], P[..., 1], P[..., 2]), trasf=trasf)
def unita(v): return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def anello(cx, cy, r, sez, mat, trasf=None, z=0, ell=1., piega=0., rilievo=None, passo=.3):
    """cerchio di sezione tonda; piega = inclinazione in gradi verso chi guarda"""
    a = np.linspace(0, 2 * math.pi, 73); y, zz = np.cos(a) * r * ell, np.zeros_like(a); return tubo(np.stack([cx + np.sin(a) * r, cy + y * math.cos(piega * g), z + y * math.sin(piega * g)], 1), sez, mat, trasf, rilievo=rilievo, chiuso=True, passo=passo)
def treccia3(asse, r, mat, trasf=None, passo_t=9., fili=2, passo=.35):
    """cordone: fili che si avvolgono davvero uno sull'altro"""
    A = np.asarray(asse, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]; n = max(12, int(d[-1] / 1.2)); q = np.linspace(0, d[-1], n); A = np.stack([np.interp(q, d, A[:, j]) for j in range(3)], 1); T = unita(np.gradient(A, axis=0)); Z = np.array([0, 0, 1.]); B = unita(np.cross(T, Z)); N = np.cross(B, T)
    for k in range(fili): w = q / passo_t * 2 * math.pi + k * 2 * math.pi / fili; tubo(A + (B * np.cos(w)[:, None] + N * np.sin(w)[:, None]) * r * .52, r * .6, mat, trasf, passo=passo, seme=f'c{k}')
def in3(l, z=0): l = np.asarray(l, float); return np.c_[l, np.full(len(l), z)] if l.shape[1] == 2 else l

# ------------------------------------------------------------------ Blender
_ogg = []
def maglia(P, dentro, C, A, E, trasf=None, giro=False, rovescio=False, mat='pittura'):
    H, W = dentro.shape; ix = np.full((H, W), -1, np.int32); ix[dentro] = np.arange(dentro.sum()); V = P[dentro]
    a, b, c, d = ix[:-1, :-1], ix[:-1, 1:], ix[1:, 1:], ix[1:, :-1]; Q = np.stack([a, d, c, b], -1).reshape(-1, 4); Q = Q[(Q >= 0).all(1)]
    if rovescio: Q = Q[:, ::-1]
    aggiungi(V, Q, C[dentro], A[dentro], E[dentro], trasf, mat)
def aggiungi(V, Q, C, A, E, trasf=None, mat='pittura', liscio=True):
    if trasf is not None:
        for M in (trasf if isinstance(trasf, (list, tuple)) else [trasf]): V = V @ M[:3, :3].T + M[:3, 3]
    assert np.isfinite(V).all(), 'punti non validi'
    n = len(V); me = bpy.data.meshes.new('p'); me.vertices.add(n); me.vertices.foreach_set('co', (V / 100).astype(np.float32).ravel()); k = Q.shape[1]
    me.loops.add(Q.size); me.loops.foreach_set('vertex_index', Q.astype(np.int32).ravel()); me.polygons.add(len(Q)); me.polygons.foreach_set('loop_start', np.arange(0, Q.size, k, dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth', np.full(len(Q), liscio))
    for nome, v in (('col', C), ('mer', A), ('luce', E)): t = me.attributes.new(nome, 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', np.c_[np.broadcast_to(v, (n, 3)), np.ones(n)].astype(np.float32).ravel())
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); me.materials.append(MAT[mat]()); _ogg.append((o, V.min(0), V.max(0), V[::max(1, n // 4000)])); return o
def sfaccetta(V, colore, ruv=.1, met=0., luce=None, forza=0, trasf=None, mat='pittura', var=.25, seme=3):
    """solido convesso a facce piane dai suoi vertici"""
    from scipy.spatial import ConvexHull
    V = np.asarray(V, float); H = ConvexHull(V); T = H.simplices.copy(); c = V.mean(0)
    for i, t in enumerate(T):
        if np.cross(V[t[1]] - V[t[0]], V[t[2]] - V[t[0]]) @ (V[t[0]] - c) < 0: T[i] = t[::-1]
    # facce complanari insieme: stesso colore per faccia
    k = np.round(H.equations[:, :3], 2); r = np.random.default_rng(seme); toni = {}; f = np.array([toni.setdefault(tuple(q), r.uniform(1 - var, 1 + var)) for q in k])
    # ogni faccia si suddivide: spigoli chiari e consumati, nuvole e fratture dentro la pietra, più scura verso il basso
    n = 26; ab = np.array([(i, j) for i in range(n + 1) for j in range(n + 1 - i)]) / n; B = np.c_[1 - ab.sum(1), ab]; ix = {(i, j): m for m, (i, j) in enumerate((i, j) for i in range(n + 1) for j in range(n + 1 - i))}
    S = np.array([(ix[i, j], ix[i + 1, j], ix[i, j + 1]) for i in range(n) for j in range(n - i)] + [(ix[i + 1, j], ix[i + 1, j + 1], ix[i, j + 1]) for i in range(n - 1) for j in range(n - 1 - i)])
    R = np.linalg.norm(V.max(0) - V.min(0)); camp = np.random.default_rng(seme + 40).uniform(-1, 1, (24, 24, 24)); ru = lambda P, sc: nd.map_coordinates(camp, [((P[:, i] - c[i]) / R * sc + 11) % 22 for i in range(3)], order=2)
    PP, QQ, CC, EE = [], [], [], []; a = lin(colore)
    for i, t in enumerate(T):
        P = B @ V[t]; d = np.full(len(P), 9e9)
        for m in range(3):   # spigolo opposto al vertice m, se di là c'è un'altra faccia
            o = [t[q] for q in range(3) if q != m]
            for nb in H.neighbors[i]:
                if set(o) <= set(H.simplices[nb]) and tuple(k[nb]) != tuple(k[i]): u = unita(V[o[1]] - V[o[0]]); w = P - V[o[0]]; d = np.minimum(d, np.linalg.norm(w - (w @ u)[:, None] * u, axis=1))
        nube = ru(P, 7) * .6 + ru(P, 17) * .4; ven = np.exp(-((ru(P, 5.) + ru(P, 12) * .35) / .055) ** 2) * (ru(P + 3.3, 4) > -.1); y = (P[:, 1] - V[:, 1].min()) / max(np.ptp(V[:, 1]), 1e-6); sp = np.exp(-(d / (R * .011)) ** 2) * np.clip(.75 + nube * .9, 0, 1); dentro_ = gr(0, R * .13, d)
        q = f[i] * (.62 + .5 * y) * (1 + nube * .55) * (1.22 - .5 * dentro_); chiaro = np.clip(sp * .62 + ven * .34, 0, 1)[:, None]; PP.append(P); QQ.append(S + len(P) * i); col = a * q[:, None]; CC.append(col * (1 - chiaro) + np.clip(a * 1.5 + .38, 0, 1) * chiaro)
        EE.append((lin(luce) * (forza * q ** 2)[:, None] * (1 - chiaro * .5) + (lin(luce) * .7 + .1) * chiaro * forza * .8) if luce else np.zeros_like(P))
    P = np.concatenate(PP); return aggiungi(P, np.concatenate(QQ), np.concatenate(CC), np.array([met, ruv, 0]), np.concatenate(EE), trasf, mat, liscio=False)

def _nodo(nt, tipo, **v):
    n = nt.nodes.new(tipo)
    for k, x in v.items(): setattr(n, k, x)
    return n
def _pittura():
    m = bpy.data.materials.get('pittura')
    if m: return m
    m = bpy.data.materials.new('pittura'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links.new
    c, a, e = (_nodo(nt, 'ShaderNodeAttribute', attribute_name=x) for x in ('col', 'mer', 'luce')); s = _nodo(nt, 'ShaderNodeSeparateColor'); L(a.outputs['Color'], s.inputs[0])
    L(c.outputs['Color'], b.inputs['Base Color']); L(s.outputs[0], b.inputs['Metallic']); L(s.outputs[1], b.inputs['Roughness']); L(e.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1; L(s.outputs[2], b.inputs['Sheen Weight']); b.inputs['Sheen Roughness'].default_value = .4
    return m
def _vetro():
    """guscio sottile: trasparente al centro, riflette ai bordi (niente rifrazione: l'alfa resta giusta)"""
    m = bpy.data.materials.get('vetro')
    if m: return m
    m = bpy.data.materials.new('vetro'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new; o = _nodo(nt, 'ShaderNodeOutputMaterial'); mx = _nodo(nt, 'ShaderNodeMixShader'); t = _nodo(nt, 'ShaderNodeBsdfTransparent'); q = _nodo(nt, 'ShaderNodeBsdfGlossy'); q.inputs['Roughness'].default_value = .04
    c = _nodo(nt, 'ShaderNodeAttribute', attribute_name='col'); L(c.outputs['Color'], t.inputs['Color']); f = _nodo(nt, 'ShaderNodeFresnel'); f.inputs['IOR'].default_value = 1.6; L(f.outputs[0], mx.inputs[0]); L(t.outputs[0], mx.inputs[1]); L(q.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0]); return m
MAT = {'pittura': _pittura, 'vetro': _vetro}

def pulisci():
    _ogg.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; s.render.threads_mode = 'FIXED'; s.render.threads = 2; c.use_denoising = False
    c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; s.render.film_transparent = True; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'
def luce(pos, verso, colore, forza, lato):
    from mathutils import Vector
    l = bpy.data.lights.new('l', 'AREA'); l.energy = forza; l.color = lin(colore); l.size = lato; o = bpy.data.objects.new('l', l); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def mondo(forza=1.):
    """ambiente da riflettere: buio caldo, una finestra calda in alto a sinistra, una lama fredda a destra"""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; H, W = 128, 256; th = (np.arange(H) + .5) / H * math.pi; ph = (np.arange(W) + .5) / W * 2 * math.pi - math.pi; ph, th = np.meshgrid(ph, th)
    d = np.stack([-np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), -np.cos(th)], -1)  # Blender: u=.5 -> -X, v=0 -> -Z
    def macchia(v, r, c, f): v = np.array(v, float); v /= np.linalg.norm(v); a = np.arccos(np.clip(d @ v, -1, 1)); return gr(r, r * .45, a)[..., None] * lin(c) * f
    im = .22 * lin('#6a5a4c') + gr(-.6, 1, d[..., 1])[..., None] * lin('#8a7a68') * .35 + macchia((-.75, .8, .7), .75, '#ffe2b8', 3.6) + macchia((.95, .25, -.15), .5, '#9cc0ff', 3.4) + macchia((-.95, -.2, .1), .35, '#ffc890', 1.4) + macchia((.2, -.9, .4), .5, '#a06038', .7) + macchia((.35, .55, .9), .28, '#fff2dc', 1.2)
    px = np.ones((H, W, 4), np.float32); px[..., :3] = im * forza; i = bpy.data.images.new('w', W, H, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(px.ravel()); e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = i; nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0])
def luci(k=1., dim=1.):
    mondo(.8 * k); D = dim
    luce((-2.6 * D, 3.2 * D, 3.6 * D), (0, 0, 0), '#ffe0b4', 330 * k * D * D, 1.1 * D); luce((3. * D, 1.4 * D, -2.2 * D), (0, 0, 0), '#86b0ff', 420 * k * D * D, 1.4 * D); luce((.8 * D, -2.4 * D, 3.4 * D), (0, 0, 0), '#ff9a5a', 34 * k * D * D, 2 * D); luce((-2.8 * D, -.4 * D, -2 * D), (0, 0, 0), '#ffb070', 120 * k * D * D, 1.2 * D)
def rendi(l, a, px=384, camp=96, margine=.06, fuoco=0):
    """ritorna un vettore a x l x 4 lineare (alfa premoltiplicata), px per casella"""
    s = bpy.context.scene; lo = np.min([o[3].min(0) for o in _ogg], 0) / 100; hi = np.max([o[3].max(0) for o in _ogg], 0) / 100; k = max((hi[0] - lo[0]) / (l * (1 - 2 * margine / l * min(l, 1.4))), (hi[1] - lo[1]) / (a * (1 - 2 * margine / a * min(a, 1.4))))
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(l, a) * k; c.clip_end = 100; o = bpy.data.objects.new('c', c); o.location = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 20); s.collection.objects.link(o); s.camera = o
    s.render.resolution_x, s.render.resolution_y = int(l * px), int(a * px); s.render.resolution_percentage = 100; s.cycles.samples = camp
    import tempfile, os
    f = os.path.join(tempfile.gettempdir(), f'icona-{os.getpid()}.exr'); s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '32'; s.render.filepath = f; bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load(f); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; v = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(v); os.remove(f); return v.reshape(h, w, 4)[::-1].copy()

# ------------------------------------------------------------------ ritocco
def _pennello(x, al, r=3):
    """Kuwahara: la grana della resa diventa pennellata, i bordi restano netti"""
    L = x.mean(-1); k = 2 * r + 1; o = r // 2 + 1; mi, va = [], []
    for dy, dx in ((-o, -o), (-o, o), (o, -o), (o, o)):
        q = lambda a: nd.uniform_filter(a, k // 2 + 1, origin=0, mode='nearest'); m = np.stack([q(x[..., i]) for i in range(3)], -1); v = q(L * L) - q(L) ** 2; mi.append(nd.shift(m, (dy, dx, 0), order=0, mode='nearest')); va.append(nd.shift(v, (dy, dx), order=0, mode='nearest'))
    i = np.argmin(va, 0); return np.take_along_axis(np.stack(mi), i[None, ..., None], 0)[0]
def ritocca(v, l, a, casella=128, esposizione=.72, alone=0., pennello=.45, contrasto=.5, fuoco=False):
    """tono, pennellata, contrasto locale, riduzione. Ritorna un'immagine RGBA"""
    al = np.clip(v[..., 3], 0, 1); x = np.maximum(v[..., :3], 0) * esposizione; al = np.maximum(al, np.clip(nd.gaussian_filter(x.max(-1), 1) * 1.1, 0, 1)) if fuoco else al; p = v.shape[0] / a / 128
    if alone: b = sum(nd.gaussian_filter(np.maximum(x - 1.1, 0), (s * p, s * p, 0)) * w for s, w in ((2, .6), (6, .5))); x = x + b * alone; al = np.clip(al + b.max(-1) * alone * .8, 0, 1)
    c = x / np.maximum(al, 1e-4)[..., None]; c = (c * (2.51 * c * .8 + .03)) / (c * (2.43 * c * .8 + .59) + .14); c = np.clip(c, 0, 1) ** (1 / 2.2)
    # fuori dalla sagoma si allargano i colori del bordo: niente aloni scuri
    dd, ii = nd.distance_transform_edt(al < .5, return_indices=True); c = np.where((al < .5)[..., None], c[ii[0], ii[1]], c)
    if pennello: c = c * (1 - pennello) + _pennello(c, al, max(2, int(round(1.1 * p)))) * pennello
    Y = c @ np.array([.3, .59, .11]); m = nd.gaussian_filter(al, 7 * p) + 1e-3; loc = nd.gaussian_filter(Y * al, 7 * p) / m; f = nd.gaussian_filter(Y, .7 * p); d = (Y - loc) * contrasto * .55 + (Y - f) * contrasto * 1.1; c = np.clip(c + d[..., None] * (.35 + Y[..., None]), 0, 1); Y = c @ np.array([.3, .59, .11]); c = np.clip(Y[..., None] + (c - Y[..., None]) * 1.02, 0, 1)
    im = np.dstack([c * al[..., None], al]); W, H = int(l * casella), int(a * casella); ch = [np.asarray(Image.fromarray(im[..., i].astype(np.float32), 'F').resize((W, H), Image.LANCZOS)) for i in range(4)]; A = np.clip(ch[3], 0, 1); C = np.clip(np.stack(ch[:3], -1) / np.maximum(A, 1e-3)[..., None], 0, 1)
    A = np.where(A < .012, 0, A); return Image.fromarray((np.dstack([C, A]) * 255 + .5).astype(np.uint8), 'RGBA')
