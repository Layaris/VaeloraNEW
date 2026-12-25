"""I segni delle varianti (GR3): pezzi costruiti sulla pelle vera dei corpi gia' finiti, uno per nodo 'acc_...'.
Si lancia tra i due passi di varianti.mjs:  python3 varianti.py <cartella> [corpi...]   Tutto originale, fatto con le formule qui sotto."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.spatial import cKDTree
from forma import V, unita, Rumore, gradino, Rx, Ry, Rz

RUM, RUM2 = Rumore(7), Rumore(19)
lin = lambda c: np.where(np.array(c, float) <= .04045, np.array(c, float) / 12.92, ((np.array(c, float) + .055) / 1.055) ** 2.4)
def caso(n): return np.random.default_rng(n)

# ---------------------------------------------------------------- tavola dei materiali: otto riquadri, 4 x 2
RIQ = dict(legno=0, corda=1, ferro=2, bronzo=3, stoffa=4, pietra=5, fango=6, favo=7)
def tavola(cartella, n=512):
    from PIL import Image
    y, x = np.mgrid[0:n, 0:n] / n; p = np.stack([x.ravel(), y.ravel(), 0 * x.ravel()], 1); f = lambda k, o=4, g=RUM: g.nuvole(p * np.array(k), o).reshape(n, n); m = lambda a, b, t: np.array(a) + (np.array(b) - np.array(a)) * np.clip(t, 0, 1)[..., None]
    crepe = lambda k, s, g=RUM: gradino(s, 0, np.abs(f(k, 3, g) - .5)); T = {}
    v = f((26, 3, 1)); v2 = f((90, 5, 1), 3, RUM2); nodo = np.hypot((x - .62) * 1.0, (y - .4) * .5); vena = np.sin((x * 16 + 2.4 * v + 1.3 * np.exp(-(nodo / .10) ** 2)) * 6.28) * .5 + .5; fes = crepe((20, 1.6, 1), .035)
    T['legno'] = (m(m((.36, .25, .16), (.60, .46, .31), vena * .6 + v2 * .5), (.12, .08, .055), fes), vena * .35 + v2 * .5 - fes * 1.3, 1.5)
    a = (x * 5 + y * 7) % 1; tr = np.sqrt(np.clip(1 - (2 * a - 1) ** 2, 0, 1)); fili = np.sin((x * 5 - y * 40 + a * 1.2) * 6.28) * .5 + .5; pa = f((60, 60, 1))
    T['corda'] = (m((.26, .19, .11), (.80, .67, .45), tr * (.62 + .30 * fili) + .25 * (pa - .5)), tr * 1.6 + fili * .35 * tr, 2.6)
    r = gradino(.44, .62, f((5, 5, 1), 5)); bu = gradino(.66, .80, f((34, 34, 1), 3, RUM2)); gr = crepe((3, 46, 1), .02, RUM2) * (1 - r)
    T['ferro'] = (m(m(m((.27, .27, .285), (.44, .435, .43), f((12, 60, 1), 3)), (.36, .185, .095), r * (.55 + .6 * pa)), (.70, .69, .67), gr * .5) * (1 - .45 * bu[..., None]), .5 * pa * r - bu * .9 - gr * .4, 1.6)
    ve = gradino(.52, .70, f((6, 4, 1), 5, RUM2)); col = gradino(.58, .74, f((22, 3, 1), 3)) * .7
    T['bronzo'] = (m(m(m((.33, .21, .09), (.62, .44, .20), f((14, 14, 1), 4)), (.19, .36, .31), np.maximum(ve, col) * (.55 + .5 * pa)), (.17, .12, .07), bu * .5), -bu * .5 + ve * pa * .7, 1.5)
    k = 54; tx = np.abs(np.sin(x * np.pi * k)); ty = np.abs(np.sin(y * np.pi * k)); al = ((np.floor(x * k) + np.floor(y * k)) % 2); te = np.where(al > .5, tx, ty); ma = f((5, 5, 1), 5); st = f((3, 12, 1), 3, RUM2)
    T['stoffa'] = (m(m((.52, .50, .47), (.90, .88, .84), te * .55 + .5 * st), (.40, .34, .26), gradino(.52, .74, ma) * .75), te * .8 + st * 1.0, 1.4)
    cr = crepe((4, 4, 1), .022); cr2 = crepe((9, 9, 1), .018, RUM2); g_ = f((40, 40, 1), 4); li = gradino(.60, .70, f((7, 7, 1), 4, RUM2))
    T['pietra'] = (m(m(m((.33, .32, .305), (.60, .585, .55), .75 * f((6, 6, 1), 5) + .4 * g_), (.12, .11, .10), np.maximum(cr, cr2 * .6)), (.56, .58, .42), li * .55), f((6, 6, 1), 5) * 1.6 + g_ * .7 - cr * 1.5 - cr2 * .7, 2.4)
    cf = np.maximum(crepe((6, 6, 1), .03), crepe((13, 13, 1), .025, RUM2) * .7); se = gradino(.45, .7, f((3, 3, 1), 4)); er = crepe((3, 30, 1), .012) * .6
    T['fango'] = (m(m(m((.32, .235, .155), (.62, .50, .345), se * .8 + .3 * g_), (.09, .062, .042), cf * (.35 + .65 * se)), (.55, .47, .27), er), f((9, 9, 1), 4) * 1.5 - cf * se * 1.5 + g_ * .4, 2.6)
    q = 9.; hx, hy = x * q, y * q / .866; ri = np.floor(hy); d = np.full((n, n), 9.); 
    for dy in (-1, 0, 1, 2):
        ry = ri + dy; ox = .5 * (ry % 2)
        for dx in (-1, 0, 1): cx = np.round(hx - ox) + dx + ox; ex, ey = np.abs(hx - cx), np.abs((hy - ry) * .866); d = np.minimum(d, np.maximum(ex, ex * .5 + ey * .866))
    bo = gradino(.36, .47, d); pi = gradino(.45, .6, f((2.5, 2.5, 1), 2, RUM2))
    T['favo'] = (m(m((.36, .17, .035), (.80, .47, .10), pi * .8 + .2 * g_), (.92, .74, .38), bo), bo * 1.8 + pi * .5, 2.8)
    C, H = np.zeros((2 * n, 4 * n, 3)), np.zeros((2 * n, 4 * n, 3))
    for nome, i in RIQ.items():
        c, h, forza = T[nome]; r_, c_ = divmod(i, 4); s = slice(r_ * n, r_ * n + n), slice(c_ * n, c_ * n + n); gx = np.gradient(h, axis=1) * n / 60 * forza; gy = np.gradient(h, axis=0) * n / 60 * forza
        N = unita(np.stack([-gx, gy, 1 + 0 * gx], -1)); C[s] = np.clip(c, 0, 1); H[s] = N * .5 + .5; MEDIE[nome] = lin(np.clip(c, 0, 1)).mean((0, 1))
    if cartella: Image.fromarray((C * 255).astype(np.uint8)).resize((1024, 512), Image.LANCZOS).save(cartella + '/tavola.png'); Image.fromarray((H * 255).astype(np.uint8)).resize((1024, 512), Image.LANCZOS).save(cartella + '/rilievo.png')
MEDIE = {}
def uv(riq, u, v): i = RIQ[riq]; r, c = divmod(i, 4); piega = lambda t: 1 - np.abs((np.asarray(t, float) % 2) - 1); m = .012; return np.stack([(c + m + (1 - 2 * m) * piega(u)) / 4, (r + m + (1 - 2 * m) * piega(v)) / 2], -1)

# ---------------------------------------------------------------- il corpo su cui si appoggia tutto
class Corpo:
    def __init__(s, cartella, nome):
        d = json.load(open(f'{cartella}/{nome}.json')); s.nome, s.ossa = nome, d['ossa']; s.ix = {o: i for i, o in enumerate(s.ossa)}; s.osso = {o: np.array(m[12:15]) for o, m in zip(s.ossa, d['dove'])}
        c = d['parti']['corpo']; s.P, s.N = np.array(c['P']), unita(np.array(c['N'])); s.J, s.W = np.array(c['J']), np.array(c['W']); s.F = np.array(c['F']).reshape(-1, 3); s.albero = cKDTree(s.P); forte = np.array(s.ossa)[s.J[np.arange(len(s.P)), s.W.argmax(1)]]; s.busto = np.where([any(o.startswith(k) for k in ('collo', 'torace', 'dorso', 'lombi', 'bacino', 'testa')) for o in forte])[0]; s.albero2 = cKDTree(s.P[s.busto]); s.T = s.P[s.F]
        if nome != 'scheletro':
            a = [s.osso[k] for k in ('coda1', 'bacino', 'lombi', 'dorso', 'torace', 'collo1', 'collo2', 'testa')]; s.asse = np.array(a); s.zz = s.asse[:, 2]
    def raggio(s, o, d, m=.8):
        """Ultima pelle incontrata uscendo da o verso d, con la normale morbida."""
        o, d = np.array(o, float), unita(np.array(d, float)); A, e1, e2 = s.T[:, 0], s.T[:, 1] - s.T[:, 0], s.T[:, 2] - s.T[:, 0]; h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); q = o - A; u = (q * h).sum(1) / a; w = np.cross(q, e1); v = (w @ d) / a; t = (w * e2).sum(1) / a
        z = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0) & (t < m); 
        if not z.any(): return o + d * .05, d
        k = np.where(z)[0][t[z].argmin() if s.primo else t[z].argmax()]; n = s.N[s.F[k]]; return o + d * t[k], unita(n[0] * (1 - u[k] - v[k]) + n[1] * u[k] + n[2] * v[k])
    primo, tronco = True, False
    def giro(s, z, fi, giu=0., m=.8):
        """Punto della pelle sulla sezione del tronco e del collo: z lungo il corpo, fi dall'alto (positivo = lato sinistro)."""
        c = np.array([0, np.interp(z, s.zz, s.asse[:, 1]) - giu, z]); e = .06; t = unita(V(0, np.interp(z + e, s.zz, s.asse[:, 1]) - np.interp(z - e, s.zz, s.asse[:, 1]), 2 * e)); su = V(0, t[2], -t[1]); return s.raggio(c, V(1, 0, 0) * np.sin(fi) + su * np.cos(fi), m)
    def testa(s, p): """Coordinate della testa: x, su, avanti (in altezze di testa), solo spostate."""; return s.osso['testa'] + np.array(p)
    def pesi(s, p): i = s.busto[s.albero2.query(p)[1]] if s.tronco else s.albero.query(p)[1]; return s.J[i], s.W[i]
    def fisso(s, osso): j = np.zeros(4, int); j[0] = s.ix[osso]; return j, V(1, 0, 0, 0)

class Pezzo:
    """Raccoglie facce per materiale. ancora: None = ogni punto segue la pelle piu' vicina; un punto = tutto rigido li'; un osso = tutto su quell'osso."""
    def __init__(s, corpo): s.c, s.m = corpo, {}
    def metti(s, mat, P, F, C, U=None, N=None, ancora=None, riq=None, piatto=False):
        P, F = np.array(P, float), np.array(F, int).reshape(-1, 3); C = np.array(C, float); C = np.tile(C, (len(P), 1)) if C.ndim == 1 else C; U = np.zeros((len(P), 2)) if U is None else np.array(U)
        if piatto: k = F.ravel(); n = unita(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); P, C, U, N, F = P[k], C[k], U[k], np.repeat(n, 3, 0), np.arange(len(k)).reshape(-1, 3)
        if N is None: n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, j], n) for j in range(3)]; N = unita(N)
        if riq and LIV == 2: C = C * MEDIE[riq]
        if isinstance(ancora, str): j, w = s.c.fisso(ancora); J, W = np.tile(j, (len(P), 1)), np.tile(w, (len(P), 1))
        elif ancora is not None: j, w = s.c.pesi(np.array(ancora, float)); J, W = np.tile(j, (len(P), 1)), np.tile(w, (len(P), 1))
        else: J, W = s.c.pesi(P)
        q = s.m.setdefault(mat, [[] for _ in range(7)]); o = sum(len(x) for x in q[0]); [a.append(b) for a, b in zip(q, (P, N, C, U, J, W, F + o))]; return s
    def esci(s):
        R = {}
        for k, q in s.m.items():
            P, N, C, U, J, W, F = [np.concatenate(x) for x in q]; w = np.round(W / W.sum(1, keepdims=True) * 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); J = np.where(w > 0, J, 0)
            R[k] = dict(P=P.round(5).ravel().tolist(), N=N.round(3).ravel().tolist(), C=np.clip(C, 0, 1).round(3).ravel().tolist(), U=U.round(5).ravel().tolist(), J=J.ravel().tolist(), W=(w).ravel().tolist(), F=F.ravel().tolist())
        return R
LIV = 0
def q(a, b, c): return (a, b, c)[LIV]

# ---------------------------------------------------------------- attrezzi
def curva(pt, n):
    """Curva morbida per i punti dati."""
    A = np.array(pt, float); m = len(A); t = np.linspace(0, m - 1, n); r = []
    for x in t: i = min(int(x), m - 2); f = x - i; a, b, c, d = A[max(i - 1, 0)], A[i], A[i + 1], A[min(i + 2, m - 1)]; m0, m1 = (c - a) / 2, (d - b) / 2; r.append((2*f**3 - 3*f*f + 1) * b + (f**3 - 2*f*f + f) * m0 + (3*f*f - 2*f**3) * c + (f**3 - f*f) * m1)
    return np.array(r)
def tubo(Z, mat, pt, r, lati, riq, tinta=(1, 1, 1), lungo=1., ancora=None, chiuso=False, gira=1., ovale=1., ombra=.25, seme=None):
    """Corda, bastone, ramo: raggio per punto, trama che corre lungo il tubo."""
    pt = np.array(pt, float); n = len(pt); r = np.full(n, r) if np.isscalar(r) else np.array(r, float); tg = unita(np.gradient(pt, axis=0)) if not chiuso else unita(np.roll(pt, -1, 0) - np.roll(pt, 1, 0)); u = unita(np.cross(tg[0], V(.31, .2, 1) if abs(tg[0] @ unita(V(.31, .2, 1))) < .9 else V(0, 1, 0))); P, U, C = [], [], []; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pt, axis=0), axis=1))]); g = caso(seme or 1)
    for i in range(n):
        u = unita(u - tg[i] * (u @ tg[i])); v = np.cross(tg[i], u)
        for j in range(lati + 1): a = 2 * np.pi * j / lati; k = 1 if seme is None else 1 + .16 * (RUM(pt[i][None] * 30 + j % lati)[0] - .5) * 2; P.append(pt[i] + (u * np.cos(a) * ovale + v * np.sin(a)) * r[i] * k); U.append((j / lati * gira, s[i] * lungo)); C.append(np.array(tinta) * (1 - ombra + ombra * np.cos(a * 1.) * 0 + ombra * gradino(-.6, .6, (u * np.cos(a) + v * np.sin(a))[1])))
    L = lati + 1; F = []
    for i in range(n - 1 + (1 if chiuso else 0)):
        k = (i + 1) % n
        for j in range(lati): F += [(i * L + j, i * L + j + 1, k * L + j + 1), (i * L + j, k * L + j + 1, k * L + j)]
    if not chiuso:
        for i, vv in ((0, -1), (n - 1, 1)):
            o = len(P); P.append(pt[i] + tg[i] * r[i] * .25 * vv); U.append((.5, s[i] * lungo)); C.append(np.array(tinta) * .8)
            for j in range(lati): F.append((i * L + j, i * L + j + 1, o)[::vv * 1])
    U = np.array(U); P = np.array(P); F = np.array(F); N = np.zeros_like(P); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(N, F[:, j], nn) for j in range(3)]
    for i in range(n): N[i * L] = N[i * L + lati] = N[i * L] + N[i * L + lati]   # niente cucitura
    c = np.repeat(pt, L, 0); c = np.concatenate([c, pt[[0, -1]]]) if not chiuso else c
    if (unita(N) * (P - c)).sum() < 0: N, F = -N, F[:, ::-1]
    Z.metti(mat, P, F, C, uv(riq, U[:, 0], U[:, 1]), unita(N), ancora, riq)
def ico(liv):
    t = (1 + 5 ** .5) / 2; P = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; P = [unita(np.array(p, float)) for p in P]
    for _ in range(liv):
        m, G = {}, []
        def k(a, b):
            e = (min(a, b), max(a, b))
            if e not in m: P.append(unita(P[a] + P[b])); m[e] = len(P) - 1
            return m[e]
        for a, b, c in F: x, y, z = k(a, b), k(b, c), k(c, a); G += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        F = G
    return np.array(P), np.array(F)
def sasso(Z, c, n, lato, misure, seme, muschio=.0, liv=None, tinta=(1, 1, 1), tagli=7, ancora=None):
    """Lastra di roccia: palla schiacciata, tagliata da piani a caso, spigoli vivi."""
    g = caso(seme); P, F = ico(q(1, 1, 0) if liv is None else liv); n = unita(np.array(n, float)); a = unita(np.array(lato, float) - n * (np.array(lato) @ n)); b = np.cross(n, a); X = P * (1 + .20 * (RUM.nuvole(P * 1.7 + seme * 3.1, 2) - .5)[:, None])
    for _ in range(tagli): d = unita(g.normal(size=3)); h = g.uniform(.60, .84); e = X @ d - h; X = X - np.where(e > 0, e, 0)[:, None] * d
    m = np.array(misure); W = c + (X[:, :1] * a * m[0] + X[:, 1:2] * n * m[1] + X[:, 2:] * b * m[2]); alto = gradino(-.4, .8, X[:, 1]); C = np.array(tinta) * (.42 + .58 * alto)[:, None]; C = C * (1 - muschio * np.clip(alto * 1.2, 0, 1)[:, None] * (1 - np.array((.55, .80, .32)))); an = np.arctan2(X[:, 2], X[:, 0]) / np.pi
    Z.metti('opaco', W, F, C, uv('pietra', .5 + X[:, 0] * .42 + seme * .37, .5 + X[:, 2] * .42 + X[:, 1] * .35 + seme * .21), None, c if ancora is None else ancora, 'pietra', piatto=True)
def ciuffo(Z, p, n, d, L, largo, c0, c1, g, alto=.0, dritto=False, colonna=None, punta=None, una=False):
    """Un ciuffo di pelo a due facce: stessa trama del mantello, luce della pelle sotto. dritto = si apre di taglio, per le creste."""
    n, d = unita(np.array(n, float)), unita(np.array(d, float)); lt = unita(np.cross(d, n) + (n * g.normal(0, .35) if not dritto else 0)); lt = unita(np.cross(d, V(1, 0, 0)) + g.normal(0, .25, 3)) if dritto else lt; w = L * .5 * largo; c = (g.integers(0, 4) if colonna is None else colonna) + .5; P, U, C = [], [], []; no = unita(n * .75 + V(0, .45, 0)); k = g.uniform(.82, 1.12); tappe = (0, .5, 1) if LIV == 0 else (0, 1)
    if LIV == 2: P = [p - d * L * .1 - lt * w * .8, p - d * L * .1 + lt * w * .8, p + d * L * .95 + V(0, -.12 * L, 0)]; C = [lin(c0) * k, lin(c0) * k, lin(c1) * k]; return Z.metti('pelo', P + P, [(0, 1, 2), (3, 5, 4)], C + C, None, np.tile(no, (6, 1)), p)
    for f in tappe:
        for s_ in (-1, 1): P.append(np.array(p) + d * L * (f - .10) + V(0, -.16 * L * f * f + alto * f, 0) + lt * s_ * w); U.append(((c + .47 * s_) / 6, .01 + .98 * f)); m = np.array(c0) * (1 - f) + np.array(c1) * f if punta is None or f < .9 else np.array(punta); C.append(lin(np.clip(m * k, 0, 1)))
    m = len(P); F = []
    for i in range(len(tappe) - 1): o = i * 2; F += [(o, o + 1, o + 3), (o, o + 3, o + 2), (m + o, m + o + 3, m + o + 1), (m + o, m + o + 2, m + o + 3)]
    if una: F = [f for f in F if f[0] < m]; P_ = np.array(P); nn = np.cross(P_[F[0][1]] - P_[F[0][0]], P_[F[0][2]] - P_[F[0][0]]); return Z.metti('pelo', P, F if nn @ n > 0 else [f[::-1] for f in F], C, U, np.tile(no, (m, 1)), p)
    Z.metti('pelo', P + P, F, C + C, U + U, np.tile(no, (2 * m, 1)), p)
def crosta(Z, corpo, z0, z1, f0, f1, spesso, riq, mat, nz, nf, tinta, kz=1.6, kf=.5, giu=0.):
    """Strato appoggiato alla pelle (fango, miele): spesso(z, fi) in metri; dove e' negativo finisce sotto la pelle e il bordo si perde nel pelo."""
    zz, ff = np.linspace(z0, z1, nz), np.linspace(f0, f1, nf); P, C, U = [], [], []
    for z in zz:
        for f in ff: p, n = corpo.giro(z, f, giu); s_ = spesso(z, f); P.append(p + n * s_); C.append(np.array(tinta(z, f, s_))); U.append((z * kz / corpo.k, f * kf))
    F = []
    for i in range(nz - 1):
        for j in range(nf - 1): a = i * nf + j; F += [(a, a + 1, a + nf + 1), (a, a + nf + 1, a + nf)]
    P, F, C, U = np.array(P), np.array(F), np.array(C), np.array(U); viva = np.array([spesso(z, f) > -.004 for z in zz for f in ff]); F = F[viva[F].any(1)]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); P, C, U = P[u], C[u], U[u]; nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (nn * (P[F].mean(1) - np.stack([0 * P[F].mean(1)[:, 0], np.interp(P[F].mean(1)[:, 2], corpo.zz, corpo.asse[:, 1]) - giu, P[F].mean(1)[:, 2]], 1))).sum() < 0: F = F[:, ::-1]
    Z.metti(mat, P, F, C, uv(riq, U[:, 0], U[:, 1]), None, None, riq)
def telo(Z, pt, nu, nv, tinta, buchi=None, ancora=None, mat='opaco', fitto=1.):
    """Stoffa a due facce: pt(u, v) -> punto, tinta(u, v); buchi(u, v) True = strappo."""
    uu, vv = np.linspace(0, 1, nu), np.linspace(0, 1, nv); P = np.array([pt(u, v) for v in vv for u in uu]); C = np.array([tinta(u, v) for v in vv for u in uu]); U = np.array([(u, v) for v in vv for u in uu]); F = []
    for i in range(nv - 1):
        for j in range(nu - 1):
            a = i * nu + j
            for t in ((a, a + 1, a + nu + 1), (a, a + nu + 1, a + nu)):
                if buchi is None or not buchi(*U[list(t)].mean(0)): F.append(t)
    Z.metti(mat, P, F, C, uv('stoffa', U[:, 0] * fitto, U[:, 1] * fitto * 1.5), None, ancora, 'stoffa')
def foglia(Z, p, d, n, L, w, c, ancora, punte=3):
    """Foglia piegata lungo la nervatura."""
    d, n = unita(np.array(d, float)), unita(np.array(n, float)); l = unita(np.cross(d, n)); n = np.cross(l, d); P = [p, p + d * L * .45 + l * w - n * w * .35, p + d * L + n * L * -.12, p + d * L * .45 - l * w - n * w * .35, p + d * L * .5 + n * w * .1]; c = lin(c); Z.metti('piano', P, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [c * .6, c, c * 1.15, c, c * .8], None, None, ancora)
def felce(Z, p, d, n, L, c, g, ancora):
    """Fronda di felce: nervo ad arco e foglioline a coppie che si accorciano verso la punta."""
    d, n = unita(np.array(d, float)), unita(np.array(n, float)); m = q(7, 5, 3); k = q(1., 1.6, 2.4)
    if LIV < 2: tubo(Z, 'opaco', [p - n * .02] + [p + d * L * f * .92 + n * L * (.55 * f - .72 * f * f) for f in (.2, .5, .8, 1)], [.0055, .0048, .0038, .0026, .001], q(4, 3, 3), 'legno', (.42, .46, .24), 4, ancora)
    for i in range(m):
        f = (i + .6) / m; b = p + d * L * f * .92 + n * L * (.55 * f - .72 * f * f); t = unita(d + n * (.55 - 1.44 * f)); l = unita(np.cross(t, n)); a = L * .30 * np.sin(np.pi * (.18 + .80 * f)) * g.uniform(.85, 1.1)
        for s_ in (-1, 1): foglia(Z, b, l * s_ + t * .55 + n * .1, np.cross(l, t) * -1 if n @ np.cross(l, t) < 0 else np.cross(l, t), a, a * .19 * k, np.array(c) * g.uniform(.8, 1.2), ancora)
    foglia(Z, p + d * L * .86 + n * L * -.03, d - n * .7, n, L * .16, L * .03 * k, c, ancora)

# ---------------------------------------------------------------- pezzi per corpo
PEZZI = {}
def pezzo(corpo, nome): return lambda f: PEZZI.setdefault(corpo, []).append((nome, f)) or f
def cresta(Z, c, da, a, n, alto, c0, c1, seme, largo=.42, sparsa=.16, indietro=.8, forma=None, punta=None):
    """Peli ritti dalla nuca alla groppa."""
    g = caso(seme)
    for i in range(n): z = da + (a - da) * (i + g.uniform(0, 1)) / n; p, no = c.giro(z, g.normal(0, sparsa)); f = forma((z - da) / (a - da)) if forma else 1; ciuffo(Z, p, no, no * .9 + V(0, .15, -indietro) + g.normal(0, .12, 3), alto * f * g.uniform(.75, 1.2), largo * q(1, 1.7, 1.2), c0, c1, g, dritto=i % 2 == 0, punta=punta)
def collare(Z, c, da, a, n, lungo, c0, c1, seme, fmax=2.9, largo=.30, spinta=.20, punta=None, scuro=None):
    """Criniera: strati di ciuffi coricati uno sull'altro come tegole, da dietro in avanti, che scendono all'indietro."""
    g = caso(seme); file = q(7, 5, 3); k = max(3, n // file)
    for r in range(file):
        z = da + (a - da) * (r + .5) / file
        for i in range(k):
            f = -fmax + 2 * fmax * (i + .5 * (r % 2) + g.uniform(.1, .9)) / k; p, no = c.giro(z + g.normal(0, .010), f); giu = gradino(.3, 1.6, abs(f)); d = V(np.sin(f) * .10, -.75 * giu, -.85 + .25 * giu); d = unita(d - no * (d @ no)) + no * (spinta * g.uniform(.6, 1.5)) + g.normal(0, .07, 3)
            t = g.uniform(0, 1); e = gradino(.25, .85, abs(f) / fmax + g.normal(0, .12)) if scuro else 0; a_, b_ = (np.array(x) * (1 - e) + np.array(scuro or x) * e for x in (c0, c1)); ciuffo(Z, p - no * .004, no, d, lungo * g.uniform(.70, 1.15) * (1 - .30 * gradino(2.1, 2.9, abs(f))), largo * q(1, 1.9, 2.8), a_ * (1 - .35 * t) + b_ * .35 * t, b_ * (1 - .30 * t) + a_ * .30 * t, g, punta=punta, una=True)

@pezzo('volpe', 'acc_cenere')
def _(Z, c):   # schiena ritta di fuliggine e coda che cova ancora la brace
    cresta(Z, c, -.24, .22, q(70, 26, 14), .062, (.050, .046, .048), (.20, .185, .18), 3, .42, .22, .75, lambda t: .7 + .5 * np.sin(np.pi * t))
    g = caso(8); a, b = c.osso['coda4'], c.osso['coda5']; d = unita(b - a)
    for i in range(q(54, 24, 12)):
        t = g.uniform(.25, 1.45); o = a + (b - a) * t; fi = g.uniform(0, 6.283); r = unita(V(np.cos(fi), np.sin(fi), 0) - d * (V(np.cos(fi), np.sin(fi), 0) @ d)); p, no = c.raggio(o, r, .12); ciuffo(Z, p, no, d * 1.0 + no * .42 + g.normal(0, .12, 3), .070 * g.uniform(.7, 1.15), .42 * q(1, 1.7, 1.3), (.07, .055, .05) if t < .75 else (.42, .12, .03), (.30, .10, .04) if t < .6 else (1., .50, .10), g, punta=(1., .72, .28) if t > .8 else None)
@pezzo('volpe', 'acc_gorgiera')
def _(Z, c):
    collare(Z, c, .075, .235, q(150, 80, 27), .094, (.36, .38, .42), (.80, .83, .88), 5, 3.0, .20, .30)
@pezzo('volpe', 'acc_laccio')
def _(Z, c):   # il cappio da cui e' scappata: stretto al collo, con il capo strappato e il piolo
    c.tronco = True
    n = q(20, 14, 8); A = [c.giro(.172 + .012 * np.cos(f), f) for f in np.linspace(0, 2 * np.pi, n, endpoint=False)]; P = np.array([p + no * .005 for p, no in A]); tubo(Z, 'opaco', P, .0092, q(6, 5, 3), 'corda', (1, .95, .85), 16, None, True)
    p, no = c.giro(.176, 2.35); p = p + no * .010; g = caso(4); anc = p
    for i in range(q(3, 2, 1)): a = np.linspace(0, 6.283, q(7, 6, 4)); u = unita(np.cross(no, V(0, 0, 1))); v = np.cross(no, u); tubo(Z, 'opaco', [p + no * .004 + (u * np.cos(x) * .017 + v * np.sin(x) * .013) + V(0, .006 * (i - 1), .010 * (i - 1)) for x in a], .0078, q(6, 4, 3), 'corda', (.9, .84, .74), 16, anc)   # nodo
    L = curva([p, p + V(.022, -.050, .012), p + V(.034, -.115, -.020), p + V(.030, -.150, -.070), p + V(.038, -.170, -.125)], q(10, 7, 4)); tubo(Z, 'opaco', L, .0082, q(6, 5, 3), 'corda', (.95, .9, .8), 16, anc)
    for i in range(q(6, 3, 0)): d = unita(V(g.normal(0, .5), -.5 + g.normal(0, .4), -1)); tubo(Z, 'opaco', [L[-1], L[-1] + d * .012, L[-1] + d * .030 + V(0, -.008, 0)], [.0032, .0026, .0008], 3, 'corda', (1, .95, .85), 10, anc)
    k = c.giro(.176, -2.2); p = k[0] + k[1] * .016; d = unita(V(-.35, -.62, .18)); tubo(Z, 'opaco', [p - d * .030, p + d * .035, p + d * .072, p + d * .098], [.0098, .0104, .0085, .0012], q(7, 5, 4), 'legno', (.95, .9, .82), 5, p, seme=3)

@pezzo('lupo', 'acc_magro')
def _(Z, c):   # costole che si contano sotto il pelo raso, vertebre a dossi, chiazze ritte sulla schiena
    g = caso(3)
    for s_ in (-1, 1):
        for i in range(7):
            z0 = .225 - .058 * i
            for lu, dz, c0, c1, fuori in ((1, 0, (.36, .30, .23), (.53, .455, .355), .011), (0, .029, (.17, .14, .11), (.28, .23, .175), .001)):
                n = q(7, 5, 3)
                for k in range(n):
                    t = (k + .5) / n; f = s_ * (.70 + 1.65 * t); z = z0 + dz - .050 * np.sin(np.pi * t * .75) - .020 * t; p, no = c.giro(z, f); d = V(0, -1, -.22); d = unita(d - no * (d @ no)); ciuffo(Z, p + no * (fuori * np.sin(np.pi * (t * .8 + .15)) + .003), no, d + no * .02 + g.normal(0, .03, 3), .085 * q(1, 1.7, 2.7), .24 / q(1, 1.5, 2.2) * (1 if lu else 1.1), c0, c1, g, una=True)
    for i in range(q(15, 9, 5)): z = -.36 + .62 * i / q(14, 8, 4); p, no = c.giro(z, 0); [ciuffo(Z, p + no * .010, no, V(s_ * .35, .10, -1), .065 * q(1, 1.6, 2.6), .55, (.30, .25, .20), (.66, .57, .46), g, una=True) for s_ in (-1, 1)]
    cresta(Z, c, .22, .46, q(40, 14, 8), .070, (.16, .13, .10), (.44, .37, .29), 5, .30, .35, .8)
@pezzo('lupo', 'acc_criniera')
def _(Z, c):
    collare(Z, c, .20, .50, q(196, 90, 30), .190, (.17, .175, .19), (.62, .62, .61), 5, 3.0, .19, .28); cresta(Z, c, -.10, .45, q(46, 18, 10), .150, (.11, .11, .12), (.34, .34, .35), 6, .36, .16, .85, lambda t: .55 + .6 * t)
@pezzo('lupo', 'acc_cresta')
def _(Z, c):   # la criniera rossa: una lama di pelo dalla fronte a meta' schiena
    cresta(Z, c, -.16, .52, q(68, 40, 22), .225, (.30, .045, .020), (.88, .24, .060), 7, .36, .13, .62, lambda t: .42 + .75 * np.sin(np.pi * min(t * .80 + .10, 1)) ** 1.2, punta=(1., .52, .16)); collare(Z, c, .22, .50, q(84, 50, 18), .125, (.13, .040, .026), (.50, .115, .035), 8, 1.7, .20, .20, scuro=(.085, .06, .05))
    g = caso(2); b = c.osso['testa']
    for i in range(q(16, 7, 4)): p, no = c.raggio(b + V(g.normal(0, .012), .0, .02 - .11 * g.uniform(0, 1)), V(0, 1, 0), .3); ciuffo(Z, p, no, V(g.normal(0, .15), .75, -.75), .105 * g.uniform(.7, 1.1), .40 * q(1, 1.6, 1.2), (.34, .06, .025), (.92, .27, .07), g, dritto=i % 2 == 0)
@pezzo('lupo', 'acc_collare_ferro')
def _(Z, c):   # collare da caccia spezzato: fascia, chiodi, tre anelli di catena
    c.tronco = True
    n = q(28, 16, 9); A = [c.giro(.395 + .02 * np.cos(f), f) for f in np.linspace(0, 2 * np.pi, n, endpoint=False)]; P, U, C, N = [], [], [], []; t = unita(c.osso['collo2'] - c.osso['collo1']); L = 4
    for i in range(n + 1):
        p, no = A[i % n]; p = p + no * .010
        for a, h in ((-.024, 0), (-.021, .008), (.021, .008), (.024, 0)): P.append(p + t * a + no * h); U.append((i / n * 5, .5 + a * 12)); C.append((.85, .85, .85) if h else (.35, .33, .32)); 
    F = [f for i in range(n) for j in range(L - 1) for f in ((i * L + j, (i + 1) * L + j, (i + 1) * L + j + 1), (i * L + j, (i + 1) * L + j + 1, i * L + j + 1))]; P = np.array(P); F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ce = P.mean(0); F = F if (nn * (P[F[:, 0]] - ce)).sum() > 0 else F[:, ::-1]; Z.metti('metallo', P, F, C, uv('ferro', *np.array(U).T), None, None, 'ferro')
    for i in range(0, q(11, 11, 7)):
        f = 2 * np.pi * (i + .5) / q(11, 11, 7); p, no = c.giro(.395 + .02 * np.cos(f), f); p = p + no * .016; h = .050 if i != 4 else .016; u = unita(np.cross(no, t)); b = [p + (u * np.cos(x) + t * np.sin(x)) * .0125 for x in np.arange(q(6, 4, 3)) * 2 * np.pi / q(6, 4, 3)]; m = len(b); Z.metti('metallo', b + [p + no * h], [(j, (j + 1) % m, m) for j in range(m)], [(.6,) * 3] * m + [(1, 1, 1)], uv('ferro', np.array([.2 + .1 * j for j in range(m)] + [.4]), np.array([.3] * m + [.6])), None, p, 'ferro', piatto=True)
    p, no = c.giro(.41, 2.75); p = p + no * .022
    for i in range(q(4, 4, 2)):
        o = p + V(0, -.040 * i - .012, .004 * i); ax = V(1, 0, 0) if i % 2 else V(0, 0, 1); aa = np.linspace(0, 2 * np.pi, q(10, 7, 5), endpoint=False); aa = aa if i < 3 else aa[:-3]; tubo(Z, 'metallo', [o + V(0, 1, 0) * np.cos(x) * .027 + ax * np.sin(x) * .016 for x in aa], .0058, q(5, 4, 3), 'ferro', (.95, .95, .95), 9, p, i < 3)
@pezzo('lupo', 'acc_sfregio')
def _(Z, c):   # tre unghiate di traverso sul muso e sulla spalla: pelle nuda e dura
    b = c.osso['testa']
    def riga(pt, r, dirz):
        P = []
        for x, y, z in curva(pt, q(9, 6, 3)): p, no = c.raggio(V(0, y, z), V(dirz, .0, 0) if abs(x) < 1e-6 else V(x, 0, 0), .35); P.append(p - no * r * .35)
        tubo(Z, 'nudo', P, r * np.sin(np.pi * np.linspace(.08, .92, len(P))) ** .7, q(6, 4, 3), 'stoffa', (.40, .205, .17), 6, None, ovale=1.3, ombra=.35)
    for k in range(3): riga([(1, b[1] - .36 + .02 * k, .30 - .040 * k), (1, b[1] - .25, .235 - .040 * k), (1, b[1] - .13 - .02 * k, .215 - .040 * k)], .0075, 1)
@pezzo('lupo', 'acc_felci')
def _(Z, c):   # muschio sul dorso e felci di Cedrombra che ci crescono sopra
    g = caso(12)
    for i in range(q(120, 70, 30)): z = g.uniform(-.40, .42); f = np.clip(g.normal(0, .60), -1.5, 1.5); p, no = c.giro(z, f); ciuffo(Z, p, no, no * .28 + V(0, .0, -.8) + g.normal(0, .25, 3), .070 * g.uniform(.7, 1.3), .75 * q(1, 1.7, 1.4), (.08, .105, .045), (.27, .335, .135), g, una=True)
    for z, f, L, d in ((.30, .25, .30, (.55, .6, -.55)), (.20, -.45, .31, (-.7, .55, -.45)), (.06, .35, .28, (.6, .55, -.65)), (-.06, -.30, .27, (-.5, .6, -.7)), (-.20, .30, .23, (.5, .6, -.75)), (.36, -.15, .24, (-.25, .85, -.35)), (-.30, -.15, .19, (-.3, .6, -.8))): p, no = c.giro(z, f); felce(Z, p + no * .02, V(*d), unita(no + V(0, .6, 0)), L, (.25, .345, .13), g, p)

@pezzo('cinghiale', 'acc_fango')
def _(Z, c):   # sella di fango secco: spessa in groppa, cola a lingue sui fianchi, con erba impastata
    def s_(z, f):
        w = V(z * 9, np.cos(f) * 2, np.sin(f) * 2)[None]; b = 1.50 + .75 * (RUM.nuvole(V(z * 11, 0, 3. * np.sign(f))[None], 2)[0] - .5) * 2; r = (b - abs(f)) * .16 + (RUM2.nuvole(w * 1.3, 3)[0] - .5) * .045; e = min(gradino(-.47, -.36, z), gradino(.42, .30, z)); return min(.066, r) * e - .010 * (1 - e) + (.005 if r > .03 else 0)
    crosta(Z, c, -.47, .42, -2.3, 2.3, s_, 'fango', 'opaco', q(23, 13, 8), q(25, 15, 9), lambda z, f, t: np.array((1, .97, .92)) * (.62 + .38 * gradino(.0, .045, t)), 2.2, .55); g = caso(5)
    for i in range(q(9, 5, 3)): z, f = g.uniform(-.32, .26), g.normal(0, .55); p, no = c.giro(z, f); sasso(Z, p + no * .058, no, V(g.normal(), 0, g.normal()), (g.uniform(.022, .042), .020, g.uniform(.018, .034)), 40 + i, 0, 0, (.9, .85, .78))
    for i in range(q(26, 12, 0)):
        z, f = g.uniform(-.34, .28), g.normal(0, .8); p, no = c.giro(z, f); d = unita(no + g.normal(0, .5, 3)); L = g.uniform(.07, .15); l = unita(np.cross(d, V(.3, .1, 1))) * .0045; p = p + no * .050; k = lin((.55, .50, .22) if i % 3 else (.33, .42, .14)); Z.metti('piano', [p - l, p + l, p + d * L * .6 + l * .8 - V(0, .01, 0), p + d * L * .6 - l * .8 - V(0, .01, 0), p + d * L - V(0, .04, 0)], [(0, 1, 2), (0, 2, 3), (3, 2, 4)], [k * .5, k * .5, k, k, k * 1.2], None, None, p)
@pezzo('cinghiale', 'acc_paglia')
def _(Z, c):   # la scrofa esce dal nido: fili di paglia e foglie secche addosso
    g = caso(9)
    for i in range(q(70, 34, 14)): z, f = g.uniform(-.42, .34), g.normal(0, .75); p, no = c.giro(z, f); d = unita(np.cross(no, g.normal(size=3)) + no * .10); L = g.uniform(.10, .22); a = np.arctan2(d[0], d[2]); A = [c.giro(z + np.cos(a) * L * t, f + np.sin(a) * L * t / .24) for t in (-.5, 0, .5)]; h = (g.uniform(.010, .05), .014, g.uniform(.010, .05)); tubo(Z, 'opaco', [x + y * k for (x, y), k in zip(A, h)], .0042 * q(1, 1.3, 2.), 3, 'corda', (1, .92, .62), 5, p, ombra=.4)
    for i in range(q(20, 9, 5)): z, f = g.uniform(-.38, .40), g.normal(0, .7); p, no = c.giro(z, f); foglia(Z, p + no * .022, np.cross(no, g.normal(size=3)), no, g.uniform(.05, .085), .020 * q(1, 1.2, 1.6), [(.56, .27, .09), (.62, .42, .14), (.38, .20, .08)][i % 3], p)
@pezzo('cinghiale', 'acc_strisce')
def _(Z, c):   # il piccolo: righe chiare dalla spalla alla groppa
    g = caso(4)
    for s_ in (-1, 1):
        for r, f0 in enumerate((.32, .78, 1.24)):
            n = q(30, 13, 7)
            for i in range(n): z = .34 - .86 * (i + g.uniform(-.2, .2)) / n; p, no = c.giro(z, s_ * (f0 + .05 * np.sin(z * 11))); d = V(0, -.05, -1); ciuffo(Z, p + no * .004, no, unita(d - no * (d @ no)) + no * .06 + g.normal(0, .04, 3), .115 * q(1, 1.6, 2.2), .36 * q(1, 1.2, .9), (.46, .31, .18), (.70, .53, .34), g, una=True)
@pezzo('cinghiale', 'acc_frecce')
def _(Z, c):   # quello che gli hanno piantato addosso negli anni
    g = caso(6)
    for z, f, L, r, d, lancia in ((.16, .42, .52, .0125, (.30, .75, -.70), True), (.05, -.50, .30, .0068, (-.45, .75, -.45), False), (-.14, .38, .27, .0068, (.45, .7, -.55), False), (.24, -.85, .25, .0068, (-.85, .45, -.35), False), (-.26, -.35, .24, .0068, (-.25, .8, -.6), False)):
        p, no = c.giro(z, f); d = unita(V(*d)); tubo(Z, 'opaco', [p - d * .04, p + d * L * .5, p + d * L], [r, r * .97, r * .92], q(7, 5, 3), 'legno', (.95, .86, .74), 3, p); e = p + d * L
        for i in range(q(4, 2, 1)): x = unita(d + g.normal(0, .12, 3)); w = g.normal(0, r * .5, 3); tubo(Z, 'opaco', [e + w, e + w + x * L * .07, e + w + x * L * g.uniform(.09, .16)], [r * .45, r * .35, .0005], 3, 'legno', (1., .95, .85), 6, p)
        if lancia: tubo(Z, 'opaco', [p + d * L * .30, p + d * L * .36, p + d * L * .46, p + d * L * .52], [r * 1.35, r * 1.7, r * 1.65, r * 1.3], q(8, 5, 3), 'corda', (.72, .30, .22), 18, p); continue
        if LIV < 2:
            for k in range(3): a = k * 2.094 + .5; u = unita(np.cross(d, V(.2, .1, 1))); v = np.cross(d, u); w = u * np.cos(a) + v * np.sin(a); b = p + d * L; h = g.uniform(.6, 1.); k_ = lin((.62, .60, .55) if k else (.55, .16, .12)); Z.metti('piano', [b - d * .090 + w * r, b - d * .070 + w * r * 4.2, b - d * .012 + w * r * 4.6 * h, b - d * .006 + w * r], [(0, 1, 2), (0, 2, 3)], [k_ * .7, k_, k_ * .9, k_ * .7], None, None, p)
@pezzo('cinghiale', 'acc_barba')
def _(Z, c):   # il vecchio: setole bianche sotto il muso, sulle guance e lungo la cresta
    g = caso(13); b = c.osso['testa']
    for i in range(q(80, 44, 16)): z = b[2] + g.uniform(-.10, .13); f = np.pi + np.clip(g.normal(0, .55), -1.1, 1.1); p, no = c.raggio(V(0, b[1] - .05 - .10 * gradino(b[2], b[2] + .2, z), z), V(np.sin(f), np.cos(f), 0), .4); ciuffo(Z, p, no, V(0, -.9, -.45) + no * .25 + g.normal(0, .12, 3), .135 * g.uniform(.5, 1.1), .24 * q(1, 1.7, 1.5), (.34, .32, .30), (.80, .78, .73), g)
    cresta(Z, c, -.05, .50, q(44, 18, 10), .190, (.36, .34, .32), (.90, .88, .83), 14, .30, .10, .55, lambda t: .55 + .6 * np.sin(np.pi * t))

@pezzo('orso', 'acc_favo')
def _(Z, c):   # un favo intero sulla gobba, miele che cola e le sue api
    p, no = c.giro(.16, .42); n = unita(V(.93, .30, .22)); a = unita(V(.10, .22, -1) - n * (V(.10, .22, -1) @ n)); b = np.cross(n, a); b = b if b[1] > 0 else -b; g = caso(3)
    for k, (o, w, h, t) in enumerate((((0, .0, .060), .190, .165, .042), ((-.03, -.075, .050), .150, .130, .038), ((.04, .070, .015), .135, .110, .036))[:q(3, 3, 1)]):
        m = q(15, 9, 7); ce = p + a * o[0] + n * o[1] + b * o[2]; P, U, C = [], [], []; an = np.arange(m) * 2 * np.pi / m; rr = 1 + .22 * (RUM(np.stack([np.cos(an) * 1.6 + k * 5, np.sin(an) * 1.6, an * 0], 1)) - .5) * 2
        for hh, kk in ((-1, .93), (-.45, 1.), (.45, 1.), (1, .93)):
            for x, r_ in zip(an, rr): P.append(ce + a * np.cos(x) * w * r_ * kk + b * np.sin(x) * h * r_ * kk + n * t * .5 * hh); U.append((.5 + .47 * np.cos(x) * r_ * kk / 1.2, .5 + .47 * np.sin(x) * r_ * kk / 1.2)); C.append((1, .97, .9) if hh > 0 else (1, .97, .9))
        for hh, s_ in ((-1, 0), (1, 1)): P.append(ce + n * t * .5 * hh); U.append((.5, .5)); C.append((1, .97, .9) if s_ else (1, .97, .9))
        F = [f for i in range(3) for j in range(m) for f in ((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))] + [(3 * m + j, 3 * m + (j + 1) % m, 4 * m + 1) for j in range(m)] + [((j + 1) % m, j, 4 * m) for j in range(m)]; P = np.array(P); F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (nn * (P[F].mean(1) - ce)).sum() > 0 else F[:, ::-1]; Z.metti('opaco', P, F, C, uv('favo', *np.array(U).T), None, p, 'favo', piatto=True)
    def cola(z, f):   # lingue di miele giu' dalla gobba
        l = 0
        for f0, lu, w in ((.62, 1.05, .10), (.95, .75, .075), (.30, .55, .09), (1.2, .95, .06), (-.05, .35, .10)): zc = .16 + (f0 - .7) * .26; fa = gradino(w, w * .25, abs(z - zc - .02 * np.sin(f * 7 + f0 * 9))); l = max(l, fa * gradino(f0 * .25 + .35 + lu, f0 * .25 + .30 + lu - .12, f) * gradino(.05, .25, f + .15) * (1 + .7 * np.exp(-((f - (f0 * .25 + .22 + lu)) / .10) ** 2)))
        return .034 * l - .010
    crosta(Z, c, -.10, .42, -.1, 1.75, cola, 'favo', 'lucido', q(30, 16, 9), q(20, 11, 7), lambda z, f, t: np.array((.62, .235, .018)) * (.55 + .5 * gradino(0, .024, t)), .001, .001)
    for i in range(q(13, 7, 0)):   # api
        o = p + V(g.normal(0, .17), .20 + abs(g.normal(0, .13)), g.normal(0, .20)); d = unita(V(g.normal(), g.normal(0, .3), g.normal())); l = unita(np.cross(d, V(0, 1, 0))); X, F = ico(0); Z.metti('piano', o + X[:, :1] * l * .0085 + X[:, 1:2] * V(0, .0085, 0) + X[:, 2:] * d * .0155, F, np.where((np.abs(X[:, 2:]) < .35), lin((.95, .66, .10)), lin((.10, .07, .04))), None, None, p)
        for s_ in (-1, 1): Z.metti('piano', [o + V(0, .006, 0), o + l * s_ * .022 + V(0, .017, 0) - d * .004, o + l * s_ * .015 + V(0, .012, 0) - d * .015] * 2, [(0, 1, 2), (3, 5, 4)], lin((.82, .84, .86)), None, None, p)
@pezzo('orso', 'acc_rocce')
def _(Z, c):   # lastre di roccia cresciute sulla schiena, sulle spalle e sulla nuca, con il muschio nelle giunture
    g = caso(17); L = [(-.52, 0, .17), (-.36, 0, .20), (-.18, 0, .22), (.02, 0, .25), (.20, 0, .27), (.37, 0, .22)] + [(z + .03, s_ * f, r) for s_ in (-1, 1) for z, f, r in ((-.44, .62, .15), (-.26, .60, .17), (-.06, .58, .19), (.14, .60, .23), (.32, .66, .21), (.05, 1.08, .15), (.23, 1.14, .18), (-.16, 1.05, .13), (.44, .55, .13), (.30, 1.50, .12))]
    for i, (z, f, r) in enumerate(L): p, no = c.giro(z, f); sasso(Z, p + no * .030, unita(no + V(0, .10, -.28)), V(0, 0, 1), (r * .62, r * g.uniform(.34, .48), r * .56), 60 + i, .14, None, np.array((.98, .95, .90)) * g.uniform(.80, 1.05))
    for i in range(q(110, 40, 16)): z = g.uniform(-.55, .45); f = np.clip(g.normal(0, .75), -1.6, 1.6); p, no = c.giro(z, f); ciuffo(Z, p + no * .045, no, no * .6 + V(0, .1, -.5) + g.normal(0, .4, 3), .075 * g.uniform(.7, 1.3), .80 * q(1, 1.7, 1.4), (.10, .13, .055), (.38, .46, .17), g)
@pezzo('orso', 'acc_sacra')
def _(Z, c):   # l'orsa sacra: fune di paglia intrecciata, nastri rossi e tavolette di legno appese dalla gente del Borgo
    c.tronco = True
    n = q(52, 22, 11); fi = np.linspace(0, 2 * np.pi, n, endpoint=False); A = [c.giro(.475 - .10 * gradino(1.2, 3.1, abs((f + np.pi) % (2 * np.pi) - np.pi)), f) for f in fi]; ce = np.array([p + no * .020 for p, no in A]); ce = (np.roll(ce, 1, 0) + 2 * ce + np.roll(ce, -1, 0)) / 4
    for k in range(q(2, 2, 1)): t = unita(np.roll(ce, -1, 0) - np.roll(ce, 1, 0)); no = np.array([x[1] for x in A]); la = np.cross(t, no); w = fi * 11 + k * np.pi; m = q(1, 1, 0); tubo(Z, 'opaco', ce + (no * np.cos(w)[:, None] + la * np.sin(w)[:, None]) * .021 * m, q(.028, .030, .042), q(8, 5, 5), 'corda', (1, .95, .82), 7, None, True)
    g = caso(3)
    for i, f in enumerate((-2.35, -1.75, -1.15, 1.15, 1.75, 2.35, np.pi)):
        p, no = c.giro(.475 - .10 * gradino(1.2, 3.1, abs(f)), f); p = p + no * .056; l = unita(np.cross(V(0, 1, 0), no)); no = np.cross(l, V(0, 1, 0)); no = no if no @ (p - c.osso['collo1']) > 0 else -no
        if i % 2 == 0:   # tavoletta con un segno inciso
            tubo(Z, 'opaco', [p + V(0, .02, 0), p - V(0, .075, 0)], .0065, q(5, 4, 3), 'corda', (.75, .18, .13), 10, p); o = p - V(0, .145, 0); w, h, s_ = .056, .078, .010; v = [o + l * x * w + V(0, 1, 0) * y * h + no * z * s_ for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, .62), (0, 1.12), (-1, .62))]; m = 5; F = [(5, 6, 7), (5, 7, 9), (7, 8, 9), (2, 1, 0), (4, 2, 0), (4, 3, 2)] + [f_ for j in range(m) for f_ in ((j, (j + 1) % m, m + (j + 1) % m), (j, m + (j + 1) % m, m + j))]; P = np.array(v); F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); z = (nn * (P[F].mean(1) - o)).sum(1) < 0; F[z] = F[z][:, ::-1]; Z.metti('opaco', P, F, (1, .92, .76), uv('legno', np.array([.2, .6, .6, .4, .2] * 2), np.array([.1, .1, .4, .5, .4] * 2)), None, p, 'legno', piatto=True)
            if LIV < 2:
                a = np.linspace(0, 2 * np.pi, 9); R = lambda r: [o + no * (s_ + .0015) + (l * np.cos(x) + V(0, 1, 0) * np.sin(x)) * r for x in a]; e, d = R(.036), R(.026); v = e + d; Z.metti('piano', v + v, [f_ for j in range(8) for f_ in ((j, j + 1, 10 + j), (j, 10 + j, 9 + j), (18 + j, 28 + j, 19 + j), (18 + j, 27 + j, 28 + j))], lin((.60, .09, .06)), None, np.tile(no, (36, 1)), p)
        else:
            for s_ in ((-.035, .035) if LIV < 2 else (0,)): L, pie = g.uniform(.22, .30), g.uniform(0, 6); telo(Z, lambda u, v: p + l * (s_ + (u - .5) * .050) + V(0, .01 - v * L, 0) + no * (.012 * np.sin(v * 6 + pie) + .010 * v) + l * .012 * np.sin(v * 5 + pie), 2, q(6, 4, 2), lambda u, v: lin((.68, .10, .075)) * (.65 + .5 * v) * 1.35, None, p)
@pezzo('orso', 'acc_rovi')
def _(Z, c):   # rami secchi e spine sul dorso: da fermo sembra un masso con un cespuglio
    g = caso(23); R = []
    for i in range(q(20, 13, 9)):
        z = np.clip(g.normal(.12, .24), -.45, .44); f = np.clip(g.normal(0, .55), -1.1, 1.1); p, no = c.giro(z, f); d = unita(no * .7 + V(g.normal(0, .55), .25, -.75 + g.normal(0, .4))); L = g.uniform(.22, .44) * (1.15 - .5 * abs(f)); e = unita(g.normal(size=3)); pt = [p - d * .05, p + d * L * .33 + e * L * .07, p + d * L * .66 - e * L * .05, p + d * L + e * L * .14 + V(0, L * .18, 0)]; r = L * .038; tubo(Z, 'opaco', curva(pt, q(6, 4, 3)), np.linspace(r, r * .22, q(6, 4, 3)), q(6, 4, 3), 'legno', (.52, .47, .46), 4, p, seme=i + 1)
        for k in range(q(3, 2, 1)): t = g.uniform(.35, .85); b = p + d * L * t; x = unita(d * .6 + g.normal(0, .8, 3)); l = L * g.uniform(.25, .45); tubo(Z, 'opaco', [b, b + x * l * .5 + V(0, .01, 0), b + x * l], [r * .55, r * .38, .001], q(4, 3, 3), 'legno', (.50, .45, .45), 4, p)
        if LIV == 0:
            for k in range(4): b = p + d * L * g.uniform(.2, .9); x = unita(np.cross(d, g.normal(size=3))); tubo(Z, 'opaco', [b, b + x * .030], [.0055, .0006], 3, 'legno', (.62, .52, .48), 4, p)
    for i in range(q(16, 8, 4)): z, f = g.uniform(-.4, .4), g.normal(0, .7); p, no = c.giro(z, f); foglia(Z, p + no * .06, np.cross(no, g.normal(size=3)) + no * .3, no, g.uniform(.05, .09), .022, (.20, .13, .13), p)

# scheletro: la mano destra tiene lungo questa linea
PALMO, PUNTA = V(-.323, .807, .014), unita(V(0, -.438, .899))
def asta(Z, a, b, r, riq='legno', tinta=(1, 1, 1), osso='mano_d', n=8, storto=.006, lati=8, mat='opaco', k=2.2): t = np.linspace(0, 1, q(n, 4, 2)); g = caso(int(abs(b) * 100)); e = unita(V(1, .2, .3)); tubo(Z, mat, [PALMO + PUNTA * (a + (b - a) * x) + e * storto * np.sin(x * 7) for x in t], r, q(lati, 5, 4), riq, tinta, k, osso, seme=5)
def lama(Z, sagoma, spesso, riq, mat, osso, giro=V(1, 0, 0), curvo=0., tinta=(1, 1, 1), o=PALMO, d=PUNTA):
    """Ferro piatto: sagoma = [(lungo, mezza larghezza)...], costola in mezzo e filo ai bordi."""
    w = unita(giro - d * (giro @ d)); n = np.cross(d, w); P, U, C = [], [], []
    for l, h in sagoma: 
        for x, s_ in ((-1, 0), (0, 1), (1, 0), (0, -1)): P.append(o + d * l + w * h * x + n * (s_ * spesso + curvo * x * x * h)); U.append((.5 + x * h * 2.4, l * 2.0)); C.append(np.array(tinta) * (1. if s_ == 0 else .78))
    m = len(sagoma); F = [f for i in range(m - 1) for j in range(4) for f in ((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4), (i * 4 + j, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))] + [(0, 1, 2), (0, 2, 3), (m * 4 - 4, m * 4 - 2, m * 4 - 3), (m * 4 - 4, m * 4 - 1, m * 4 - 2)]
    P, F = np.array(P), np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ce = np.stack([o + d * ((x - o) @ d) for x in P[F].mean(1)]); F = F if (nn * (P[F].mean(1) - ce)).sum() > 0 else F[:, ::-1]; Z.metti(mat, P, F, C, uv(riq, *np.array(U).T), None, osso, riq, piatto=True)
@pezzo('scheletro', 'acc_pala')
def _(Z, c):
    asta(Z, -.52, .62, .0165, 'legno', (.95, .88, .78)); d, w = PUNTA, V(1, 0, 0); e = PALMO - PUNTA * .52; tubo(Z, 'opaco', [e - w * .075, e + V(0, .006, 0), e + w * .075], [.0165, .018, .0165], q(8, 5, 4), 'legno', (.9, .82, .72), 4, 'mano_d', seme=4)
    tubo(Z, 'metallo', [PALMO + d * .46, PALMO + d * .56, PALMO + d * .66], [.0215, .0235, .020], q(9, 6, 4), 'ferro', (.9, .9, .9), 4, 'mano_d'); lama(Z, [(.62, .030), (.645, .098), (.66, .118), (.76, .124), (.86, .112), (.93, .078), (.975, .020)][::q(1, 1, 2)], .0085, 'ferro', 'metallo', 'mano_d', w, .16)
    g = caso(2); 
    for i in range(q(7, 4, 0)): p = PALMO + d * g.uniform(.70, .90) + w * g.uniform(-.07, .07) + np.cross(d, w) * .012; sasso(Z, p, np.cross(d, w), d, (.030, .016, .026), 80 + i, 0, 0, (.62, .50, .38), ancora=None if False else PALMO)   # terra attaccata
@pezzo('scheletro', 'acc_lancia')
def _(Z, c):
    asta(Z, -.95, 1.16, .0150, 'legno', (.80, .62, .52), n=11, storto=.004); lama(Z, [(1.10, .017), (1.17, .020), (1.205, .062), (1.25, .050), (1.42, .030), (1.55, .003)], .0095, 'bronzo', 'metallo', 'mano_d'); lama(Z, [(1.165, .100), (1.190, .104), (1.205, .040)], .007, 'bronzo', 'metallo', 'mano_d')
    tubo(Z, 'opaco', [PALMO + PUNTA * x for x in (1.00, 1.03, 1.12, 1.14)], [.018, .023, .023, .019], q(8, 5, 4), 'corda', (.70, .26, .18), 22, 'mano_d'); lama(Z, [(-.95, .014), (-1.0, .012), (-1.06, .002)], .010, 'bronzo', 'metallo', 'mano_d')
    g = caso(6)
    for i in range(q(9, 5, 3)): a = i * 2 * np.pi / q(9, 5, 3); u = V(1, 0, 0); v = np.cross(PUNTA, u); r = u * np.cos(a) + v * np.sin(a); b = PALMO + PUNTA * 1.06 + r * .020; L = g.uniform(.13, .20); telo(Z, lambda s_, t: b + r * .035 * np.sin(t * 2.6) + V(0, -L * t, 0) - PUNTA * .06 * t + np.cross(r, V(0, 1, 0)) * (s_ - .5) * .022 * (1 - .5 * t), 2, q(4, 3, 2), lambda s_, t: lin((.60, .11, .08)) * (.7 + .6 * t) * 1.3, None, 'mano_d')
@pezzo('scheletro', 'acc_corna')
def _(Z, c):   # calotta di cervo: i cacciatori dei Tumuli tirano da sotto le corna
    b = c.osso['testa']; X = [];
    for s_ in (-1, 1):
        o = b + V(s_ * .045, .168, -.005); T = curva([o - V(s_ * .012, .03, 0), o + V(s_ * .060, .070, -.035), o + V(s_ * .165, .165, -.085), o + V(s_ * .205, .300, -.060), o + V(s_ * .160, .430, .015)], q(12, 7, 4)); r = np.linspace(.0175, .0040, len(T)); tubo(Z, 'opaco', T, r, q(8, 5, 3), 'legno', (1, .92, .80), 3, 'testa', seme=3)
        for t, d, L in ((.16, (s_ * .10, .55, .85), .115), (.42, (s_ * .30, .75, .70), .135), (.62, (s_ * .75, .70, -.25), .120), (.80, (-s_ * .25, .80, .60), .100)): i = int(t * (len(T) - 1)); d = unita(V(*d)); tubo(Z, 'opaco', [T[i], T[i] + d * L * .5 + V(0, -.006, 0), T[i] + d * L + V(0, .018, 0)], [r[i] * .85, r[i] * .6, .0015], q(6, 4, 3), 'legno', (1.0, .95, .86), 4, 'testa')
    n = q(16, 10, 7); tubo(Z, 'opaco', [b + V(np.sin(a) * .092, .128 + .014 * np.cos(a), .010 + np.cos(a) * .112) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)], .0165, q(7, 5, 4), 'corda', (.52, .33, .24), 9, 'testa', True, ovale=1.0); g = caso(5)
    for i in range(q(26, 12, 0)): a = g.uniform(1.3, 5.0); p = b + V(np.sin(a) * .098, .125, .010 + np.cos(a) * .118); d = V(np.sin(a) * .35, -1, np.cos(a) * .35 - .2) + g.normal(0, .12, 3); L = g.uniform(.12, .24); l = unita(np.cross(d, V(np.sin(a), 0, np.cos(a)))) * .017; k = np.array((.34, .24, .17)) * g.uniform(.7, 1.2) * 1.5; d = unita(d); Z.metti('opaco', [p - l, p + l, p + d * L * .6 + l * .8, p + d * L * .6 - l * .7, p + d * L], [(0, 1, 2), (0, 2, 3), (3, 2, 4)], [k * .8, k * .8, k, k, k * .9], uv('stoffa', np.array([.1, .3, .3, .1, .2]), np.array([0, 0, .5, .5, .9])), None, 'testa', 'stoffa')
@pezzo('scheletro', 'acc_stendardo')
def _(Z, c):   # asta legata alla schiena, traversa e drappo strappato con il segno dei Tumuli: una collina e la porta
    b = V(.035, 1.12, -.185); d = unita(V(-.03, 1, -.075)); A = lambda t: b + d * t; tubo(Z, 'opaco', [A(x) for x in np.linspace(-.22, 1.52, q(9, 5, 2))], .0165, q(8, 5, 4), 'legno', (.75, .62, .52), 2, 'torace', seme=2); w = unita(V(1, .04, -.10)); tubo(Z, 'opaco', [A(1.40) - w * .36, A(1.40) + V(0, .012, 0), A(1.40) + w * .36], [.012, .0145, .012], q(7, 5, 3), 'legno', (.7, .58, .5), 3, 'torace', seme=6)
    for h in ((0.0, .30) if LIV < 2 else ()): tubo(Z, 'opaco', [A(h) + (V(np.sin(a) * .030, 0, np.cos(a) * .030) + V(0, .006 * np.sin(a), .012)) for a in np.linspace(0, 6.283, 9)], .009, 5, 'corda', (.6, .5, .4), 14, 'torace')
    lama(Z, [(0, .016), (.03, .020), (.06, .050), (.10, .034), (.20, .002)], .010, 'bronzo', 'metallo', 'torace', w, 0, (1, 1, 1), A(1.52), d)
    for s_ in (-1, 1): X, F = ico(q(1, 0, 0)); Z.metti('metallo', A(1.40) + w * s_ * .37 + X * .021, F, (.9, .9, .9), uv('bronzo', X[:, 0], X[:, 1]), None, 'torace', 'bronzo')
    n = unita(np.cross(w, d)); n = n if n[2] < 0 else -n; H, W_ = .98, .33; g = caso(9); fr = g.uniform(.0, .20, 40)
    def pt(u, v): x = (u - .5) * 2; return A(1.385) + w * x * W_ * (1 - .05 * v) + V(0, -1, 0) * (v * H) + n * (.035 * np.sin(u * 7 + v * 3) * (.25 + v) + .05 * v + .03 * np.sin(v * 5))
    def tin(u, v):
        x, y = (u - .5) * 2, v * 3.0; r = np.hypot(x, (y - 1.35)); col = np.array((.115, .150, .235)); 
        if .60 < r < .76: col = np.array((.80, .72, .52))
        elif r <= .60 and y > 1.35 + .10 - .42 * np.cos(x * 2.6) and y < 1.85 and not (abs(x) < .12 and y > 1.40): col = np.array((.80, .72, .52))
        elif abs(x) > .88 or v < .035: col = np.array((.50, .17, .12))
        return lin(col) * (1.35 - .35 * v) * (.75 + .5 * RUM.nuvole(V(u * 5, v * 9, 1)[None], 3)[0]) * 1.5
    telo(Z, pt, q(27, 15, 5), q(37, 19, 6), tin, (lambda u, v: v > .74 + fr[int(u * 13)] + .10 * np.sin(u * 23) or np.hypot((u - .20) / .05, (v - .70) / .06) < 1 or np.hypot((u - .80) / .035, (v - .38) / .05) < 1), 'torace', fitto=2.)
@pezzo('scheletro', 'acc_campana')
def _(Z, c):   # una campana di bronzo appesa a un palo storto legato alla schiena, e il battaglio in mano
    b = V(.10, 1.02, -.21); T = curva([b, b + V(.02, .35, -.02), b + V(.04, .72, -.03), b + V(.12, .98, .02), b + V(.30, 1.10, .10), b + V(.47, 1.05, .17)], q(14, 8, 5)); tubo(Z, 'opaco', T, np.linspace(.034, .021, len(T)), q(9, 6, 4), 'legno', (.72, .60, .50), 2, 'torace', seme=8); g = caso(3)
    for h in ((2, 5) if LIV == 0 else (1,) if LIV == 1 else ()): p = T[h]; tubo(Z, 'opaco', [p + V(np.sin(a) * .044, .010 * np.sin(2 * a), np.cos(a) * .044) for a in np.linspace(0, 2 * np.pi, 9)], .013, 5, 'corda', (.7, .6, .46), 12, 'torace')
    o = T[-1] + V(-.035, -.075, -.012); tubo(Z, 'opaco', [o + V(0, .10, 0) + V(np.sin(a) * .010, np.cos(a) * .045, 0) for a in np.linspace(0, 2 * np.pi, q(9, 6, 4), endpoint=False)], .010, q(6, 4, 3), 'corda', (.75, .2, .15), 12, 'torace', True)
    R = [(.0, .030), (.012, .050), (.030, .092), (.055, .122), (.10, .139), (.125, .147), (.135, .147), (.145, .141), (.25, .150), (.255, .158), (.272, .158), (.277, .152), (.33, .166), (.37, .196), (.385, .204), (.395, .198), (.392, .178), (.33, .148), (.20, .125)]; R = R if LIV == 0 else [R[i] for i in ((0, 2, 4, 8, 12, 14, 15, 17) if LIV == 1 else (0, 3, 12, 14, 17))]; n = q(22, 13, 8); an = np.linspace(0, 2 * np.pi, n + 1); P = [o + V(np.cos(a) * r, .045 - h, np.sin(a) * r) for h, r in R for a in an]; U = [(k / n * 3, h * 3.2) for h, r in R for k in range(n + 1)]; C = [np.array((1, 1, 1)) * (.30 if i >= len(R) - 3 else .92 if i % 5 else 1.) for i, _ in enumerate(R) for _ in an]; L = n + 1
    F = [f for i in range(len(R) - 1) for j in range(n) for f in ((i * L + j, i * L + j + 1, i * L + L + j + 1), (i * L + j, i * L + L + j + 1, i * L + L + j))]; P, F = np.array(P), np.array(F); nn = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]); F = F if np.cross(P[F[5 * 2, 1]] - P[F[5 * 2, 0]], P[F[5 * 2, 2]] - P[F[5 * 2, 0]])[1] > 0 else F[:, ::-1]; Z.metti('metallo', P, F, C, uv('bronzo', *np.array(U).T), None, 'torace', 'bronzo')
    if LIV < 2:
        for k in range(q(12, 8, 0)): a = k * 2 * np.pi / q(12, 8, 1); X, G = ico(0); Z.metti('metallo', o + V(np.cos(a) * .148, .045 - .195, np.sin(a) * .148) + X * .0145, G, (1, 1, 1), uv('bronzo', X[:, 0], X[:, 1]), None, 'torace', 'bronzo')
        for k in range(q(5, 3, 0)): a = k * 2 * np.pi / 5; p = o + V(np.cos(a) * .160, .045 - .27, np.sin(a) * .160); l = V(-np.sin(a), 0, np.cos(a)); r = V(np.cos(a), 0, np.sin(a)); Ls = g.uniform(.16, .24); telo(Z, lambda u, v: p + r * (.012 + .035 * v) + l * (u - .5) * .036 - V(0, v * Ls, 0) + l * .014 * np.sin(v * 5 + k), 2, q(5, 3, 2), lambda u, v: lin((.74, .66, .46)) * (.7 + .5 * v) * 1.2, None, 'torace')
    asta(Z, -.22, .52, .0205, 'legno', (.8, .66, .55), n=6); e = [PALMO + PUNTA * x for x in (.46, .48, .52, .68, .72, .74)]; tubo(Z, 'opaco', e, [.040, .056, .062, .062, .056, .038], q(12, 7, 5), 'legno', (.70, .56, .46), 3, 'mano_d', seme=9)
    for x in (.515, .685): tubo(Z, 'metallo', [PALMO + PUNTA * (x - .013), PALMO + PUNTA * (x - .012), PALMO + PUNTA * (x + .012), PALMO + PUNTA * (x + .013)], [.060, .0675, .0675, .060], q(12, 7, 5), 'bronzo', (1, 1, 1), 4, 'mano_d')
@pezzo('scheletro', 'acc_lanterna')
def _(Z, c):   # lanterna di ferro appesa al bacino, accesa
    o = V(.185, .80, .075); tubo(Z, 'metallo', [o + V(np.sin(a) * .034, .070 + np.cos(a) * .040, 0) for a in np.linspace(-1.9, 1.9, q(9, 6, 4))], .0042, q(5, 4, 3), 'ferro', (1, 1, 1), 8, 'bacino')
    for y, r0, r1 in ((.048, .018, .046), (-.075, .046, .040)): tubo(Z, 'metallo', [o + V(0, y + .012, 0), o + V(0, y - .008, 0)], [r0, r1], q(8, 6, 4), 'ferro', (1, 1, 1), 5, 'bacino')
    for k in range(q(6, 4, 0)): a = k * 2 * np.pi / q(6, 4, 1); r = V(np.cos(a), 0, np.sin(a)); tubo(Z, 'metallo', [o + r * .040 + V(0, .042, 0), o + r * .044, o + r * .040 - V(0, .072, 0)], .0040, q(4, 3, 3), 'ferro', (.9, .9, .9), 8, 'bacino')
    X, F = ico(q(1, 1, 0)); Z.metti('luce', o + V(0, -.018, 0) + X * V(.024, .036, .024), F, (1., .62, .22), None, None, 'bacino')

if __name__ == '__main__':
    cartella = sys.argv[1]; tavola(cartella); g0 = globals()
    for nome in sys.argv[2:] or ['lupo', 'volpe', 'cinghiale', 'orso', 'scheletro']:
        c = Corpo(cartella, nome); c.k = c.osso['testa'][1]
        for l in (0, 1, 2):
            g0['LIV'] = l; R = {}
            for n, f in PEZZI.get(nome, []): Z = Pezzo(c); c.tronco = False; f(Z, c); R[n] = Z.esci()
            json.dump(R, open(f'{cartella}/{nome}_pezzi{l}.json', 'w')); print(nome, l, {n: sum(len(p['F']) // 3 for p in r.values()) for n, r in R.items()})
