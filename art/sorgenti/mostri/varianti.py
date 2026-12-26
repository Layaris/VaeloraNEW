"""I segni delle varianti (GR3): pezzi costruiti sulla pelle vera dei corpi gia' finiti, uno per nodo 'acc_...'.
Si lancia tra i due passi di varianti.mjs:  python3 varianti.py <cartella> [corpi...]   Tutto originale, fatto con le formule qui sotto."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.spatial import cKDTree
from forma import V, unita, Rumore, gradino, Rx, Ry, Rz
from moto import simula

RUM, RUM2 = Rumore(7), Rumore(19)
lin = lambda c: np.where(np.array(c, float) <= .04045, np.array(c, float) / 12.92, ((np.array(c, float) + .055) / 1.055) ** 2.4)
def caso(n): return np.random.default_rng(n)

# ---------------------------------------------------------------- tavola dei materiali: otto riquadri, 4 x 2
RIQ = dict(legno=0, corda=1, ferro=2, bronzo=3, stoffa=4, pietra=5, fango=6, favo=7)
def tavola(cartella, n=512, tenuto=False):      # tenuto: ferro di chi lo usa, con poca ruggine; quello degli Ossuti resta mangiato
    from PIL import Image
    y, x = np.mgrid[0:n, 0:n] / n; p = np.stack([x.ravel(), y.ravel(), 0 * x.ravel()], 1); f = lambda k, o=4, g=RUM: g.nuvole(p * np.array(k), o).reshape(n, n); m = lambda a, b, t: np.array(a) + (np.array(b) - np.array(a)) * np.clip(t, 0, 1)[..., None]
    crepe = lambda k, s, g=RUM: gradino(s, 0, np.abs(f(k, 3, g) - .5)); T = {}
    v = f((26, 3, 1)); v2 = f((90, 5, 1), 3, RUM2); nodo = np.hypot((x - .62) * 1.0, (y - .4) * .5); vena = np.sin((x * 16 + 2.4 * v + 1.3 * np.exp(-(nodo / .10) ** 2)) * 6.28) * .5 + .5; fes = crepe((20, 1.6, 1), .035)
    T['legno'] = (m(m((.36, .25, .16), (.60, .46, .31), vena * .6 + v2 * .5), (.12, .08, .055), fes), vena * .35 + v2 * .5 - fes * 1.3, 1.5)
    a = (x * 5 + y * 7) % 1; tr = np.sqrt(np.clip(1 - (2 * a - 1) ** 2, 0, 1)); fili = np.sin((x * 5 - y * 40 + a * 1.2) * 6.28) * .5 + .5; pa = f((60, 60, 1))
    T['corda'] = (m((.26, .19, .11), (.80, .67, .45), tr * (.62 + .30 * fili) + .25 * (pa - .5)), tr * 1.6 + fili * .35 * tr, 2.6)
    r = gradino(.44, .62, f((5, 5, 1), 5)); bu = gradino(.66, .80, f((34, 34, 1), 3, RUM2)); gr = crepe((3, 46, 1), .02, RUM2) * (1 - r)
    T['ferro'] = (m(m(m((.27, .27, .285), (.44, .435, .43), f((12, 60, 1), 3)), (.36, .185, .095) if not tenuto else (.25, .19, .155), r * (.55 + .6 * pa) * (.55 if tenuto else 1)), (.70, .69, .67), gr * .5) * (1 - .45 * bu[..., None]), .5 * pa * r - bu * .9 - gr * .4, 1.6)
    ve = gradino(.52, .70, f((6, 4, 1), 5, RUM2)); col = gradino(.58, .74, f((22, 3, 1), 3)) * .7
    T['bronzo'] = (m(m(m((.33, .21, .09), (.62, .44, .20), f((14, 14, 1), 4)), (.19, .36, .31), np.maximum(ve, col) * (.55 + .5 * pa)), (.17, .12, .07), bu * .5), -bu * .5 + ve * pa * .7, 1.5)
    k = 54; tx = np.abs(np.sin(x * np.pi * k)); ty = np.abs(np.sin(y * np.pi * k)); al = ((np.floor(x * k) + np.floor(y * k)) % 2); te = np.where(al > .5, tx, ty); ma = f((5, 5, 1), 5); st = f((3, 12, 1), 3, RUM2)
    T['stoffa'] = (m(m((.52, .50, .47), (.90, .88, .84), te * .55 + .5 * st), (.40, .34, .26), gradino(.52, .74, ma) * .75), te * .8 + st * 1.0, 1.4)
    cr = crepe((4, 4, 1), .022); cr2 = crepe((9, 9, 1), .018, RUM2); g_ = f((40, 40, 1), 4); li = gradino(.60, .70, f((7, 7, 1), 4, RUM2))
    T['pietra'] = (m(m(m((.33, .32, .305), (.60, .585, .55), .75 * f((6, 6, 1), 5) + .4 * g_), (.12, .11, .10), np.maximum(cr, cr2 * .6)), (.56, .58, .42), li * .55), f((6, 6, 1), 5) * 1.6 + g_ * .7 - cr * 1.5 - cr2 * .7, 2.4)
    cf = np.maximum(crepe((6, 6, 1), .03), crepe((13, 13, 1), .025, RUM2) * .7); se = gradino(.45, .7, f((3, 3, 1), 4)); er = crepe((3, 30, 1), .012) * .6
    gru = gradino(.55, .75, f((26, 26, 1), 3)); T['fango'] = (m(m((.24, .165, .105), (.47, .345, .225), se * .7 + .35 * g_), (.15, .10, .062), gru * .5), f((7, 7, 1), 3) * 1.6 + f((24, 9, 1), 3, RUM2) * .5 + gru * .22, 1.5)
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
        c = d['parti']['corpo']; s.P, s.N = np.array(c['P']), unita(np.array(c['N'])); s.J, s.W = np.array(c['J']), np.array(c['W']); s.F = np.array(c['F']).reshape(-1, 3); s.albero = cKDTree(s.P); forte = np.array(s.ossa)[s.J[np.arange(len(s.P)), s.W.argmax(1)]]; s.busto = np.where([any(o.startswith(k) for k in ('collo', 'torace', 'dorso', 'lombi', 'bacino', 'testa')) for o in forte])[0]; s.albero2 = cKDTree(s.P[s.busto]); s.T = s.P[s.F]; s.U = np.array(c['U']); s.volti = {}; s.gruppi, s.nuove = [], []; s.pose = json.load(open(f'{cartella}/{nome}_pose.json')); s.dove = d['dove']
        for n, v in d['parti'].items():      # gli altri volti: solo la testa, per posarci sopra le cicatrici
            if n.startswith('acc_volto_'): o = object.__new__(Corpo); o.__dict__.update(ossa=s.ossa, ix=s.ix, osso=s.osso, P=np.array(v['P']), N=unita(np.array(v['N'])), J=np.array(v['J']), W=np.array(v['W']), U=np.array(v['U']), F=np.array(v['F']).reshape(-1, 3), primo=False, capo=np.zeros(len(v['F']) // 3, bool)); o.T = o.P[o.F]; s.volti[n] = o
        if d['parti'].get('pelo'): q_ = d['parti']['pelo']; s.Cp = np.array(q_['C']); s.alb_p = cKDTree(np.array(q_['P']))
        if 'coda1' in s.osso:
            a = [s.osso[k] for k in ('coda1', 'bacino', 'lombi', 'dorso', 'torace', 'collo1', 'collo2', 'testa')]; s.asse = np.array(a); s.zz = s.asse[:, 2]
    def raggio(s, o, d, m=.8):
        """Ultima pelle incontrata uscendo da o verso d, con la normale morbida."""
        o, d = np.array(o, float), unita(np.array(d, float)); A, e1, e2 = s.T[:, 0], s.T[:, 1] - s.T[:, 0], s.T[:, 2] - s.T[:, 0]; h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); q = o - A; u = (q * h).sum(1) / a; w = np.cross(q, e1); v = (w @ d) / a; t = (w * e2).sum(1) / a
        z = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0) & (t < m); 
        if not z.any(): return o + d * .05, d
        k = np.where(z)[0][t[z].argmin() if s.primo else t[z].argmax()]; n = s.N[s.F[k]]; return o + d * t[k], unita(n[0] * (1 - u[k] - v[k]) + n[1] * u[k] + n[2] * v[k])
    primo, tronco, capo = True, False, False      # capo: triangoli della testa da saltare (nastri della fascia, nuca)
    def limita(s, inizi):
        """Da qui in poi i pezzi si attaccano solo a queste ossa."""
        f = np.array(s.ossa)[s.J[np.arange(len(s.P)), s.W.argmax(1)]]; s.busto = np.where([o.startswith(inizi) for o in f])[0]; s.albero2 = cKDTree(s.P[s.busto]); s.tronco = True
    def manto(s, p):
        """Colore (lineare) del pelo vero in quel punto."""
        _, i = s.alb_p.query(p, 24); return s.Cp[i].mean(0)
    def moto(s, padre, nomi, punti, **k):
        """Ossa nuove per un pezzo che pende: si dichiarano una volta e valgono per i tre livelli."""
        if nomi[0] not in s.ix:
            for n, p in zip(nomi, punti): s.ix[n] = len(s.ossa) + len(s.nuove); s.nuove.append(n); s.osso[n] = np.array(p, float)
            s.gruppi.append(dict(padre=padre, ossa=list(nomi), punti=[list(map(float, p)) for p in punti], **k))
        pt = np.array(punti, float); n = len(nomi); ix = [s.ix[x] for x in nomi]
        def lega(P):   # ogni punto segue il tratto piu' vicino, con le giunture morbide
            J, W = np.zeros((len(P), 4), int), np.zeros((len(P), 4)); d = np.diff(pt, axis=0); t = np.stack([np.clip(((P - pt[i]) @ d[i]) / (d[i] @ d[i]), 0, 1) for i in range(n)], 1); e = np.stack([np.linalg.norm(P - pt[i] - t[:, i:i + 1] * d[i], axis=1) for i in range(n)], 1); m = e.argmin(1); u = m + t[np.arange(len(P)), m]
            for k in range(len(P)): i = min(int(u[k]), n - 1); f = u[k] - i; a = .5 - f if f < .5 else f - .5; o = i - 1 if f < .5 else i + 1; J[k, 0] = ix[i]; W[k, 0] = 1; h = max(0, a - .15) / .35 * .5; (o < 0 or o >= n) or (J.__setitem__((k, 1), ix[o]), W.__setitem__((k, 0), 1 - h), W.__setitem__((k, 1), h))
            return J, W
        return lega
    def pelle(s, o, d, m=.8):
        """Come raggio, ma con trama e ossa esatte: serve a rifare un pezzo di pelle con rilievo."""
        o, d = np.array(o, float), unita(np.array(d, float)); A, e1, e2 = s.T[:, 0], s.T[:, 1] - s.T[:, 0], s.T[:, 2] - s.T[:, 0]; h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); q = o - A; u = (q * h).sum(1) / a; w = np.cross(q, e1); v = (w @ d) / a; t = (w * e2).sum(1) / a; z = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0) & (t < m) & ~np.asarray(s.capo)
        if not z.any(): return None
        k = np.where(z)[0][t[z].argmin() if s.primo else t[z].argmax()]; f = s.F[k]; b = np.array([1 - u[k] - v[k], u[k], v[k]]); pe = {}
        for i, bi in zip(f, b):
            for j, w_ in zip(s.J[i], s.W[i]): pe[j] = pe.get(j, 0) + bi * w_
        g = sorted(pe.items(), key=lambda x: -x[1])[:4] + [(0, 0)] * 4; return o + d * t[k], unita(b @ s.N[f]), b @ s.U[f], np.array([x[0] for x in g[:4]]), np.array([x[1] for x in g[:4]]) / sum(x[1] for x in g[:4])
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
        if callable(ancora): J, W = ancora(P)
        elif isinstance(ancora, tuple): J, W = ancora
        elif isinstance(ancora, str): j, w = s.c.fisso(ancora); J, W = np.tile(j, (len(P), 1)), np.tile(w, (len(P), 1))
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
def masso(Z, c, n, lato, misure, seme, muschio, tinta=(1, 1, 1), ancora=None):
    """Roccia a facce larghe e piatte: un prisma storto con la cima inclinata e gli spigoli smussati; il muschio sta in basso, dove tocca il pelo."""
    g = caso(seme); m = q(6, 5, 4); n = unita(np.array(n, float)); a = unita(np.array(lato, float) - n * (np.array(lato) @ n)); b = np.cross(n, a); an = (np.arange(m) + g.uniform(-.28, .28, m)) * 2 * np.pi / m + g.uniform(0, 6); rr = g.uniform(.82, 1.12, m); pend = g.uniform(-.24, .24, 2); an2 = .10 * g.normal(size=m); P = []
    for h, k in ((-.75, 1.04), (.0, 1.), (.62, .90), (.86, .66)) if LIV == 0 else ((-.75, 1.04), (.45, .95), (.84, .68)): P += [(np.cos(x) * r_ * k, h + (pend[0] * np.cos(x) + pend[1] * np.sin(x)) * max(h, 0) * 1.5 + (e if 0 <= h < .5 else 0), np.sin(x) * r_ * k) for x, r_, e in zip(an, rr, an2)]
    q_ = len(P) // m; P = np.array(P); F = [t for i in range(q_ - 1) for j in range(m) for t in ((i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m))] + [((q_ - 1) * m, (q_ - 1) * m + j + 1, (q_ - 1) * m + j) for j in range(1, m - 1)]; F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g_ = (nn * (P[F].mean(1) - V(0, .1, 0))).sum(1) < 0; F[g_] = F[g_][:, ::-1]
    mi = np.array(misure); W = c + P[:, :1] * a * mi[0] + P[:, 1:2] * n * mi[1] + P[:, 2:] * b * mi[2]; alto = gradino(-.15, .55, P[:, 1]); C = np.array(tinta) * (.50 + .50 * alto)[:, None]; C = C * (1 - muschio * (1 - alto)[:, None] * (1 - np.array((.42, .62, .16)))); f = seme * .37
    P2, N2 = W[F], None; e1 = P2[:, 1] - P2[:, 0]; nf = unita(np.cross(e1, P2[:, 2] - P2[:, 0])); gu = np.where(np.abs(nf[:, 1:2]) > .9, V(1, 0, 0), V(0, 1, 0)); tx = unita(np.cross(gu, nf)); ty = np.cross(nf, tx); U = np.stack([(P2 * tx[:, None]).sum(2), (P2 * ty[:, None]).sum(2)], 2).reshape(-1, 2) * 1.1 + f   # trama grande: poche righe per faccia
    Z.metti('opaco', P2.reshape(-1, 3), np.arange(len(F) * 3).reshape(-1, 3), C[F].reshape(-1, 3), uv('pietra', U[:, 0], U[:, 1]), np.repeat(nf, 3, 0), c if ancora is None else ancora, 'pietra')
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
def ciocca(Z, p, n, d, L, largo, c0, c1, g, cade=.18, mat='mantello', due=False, ancora=None, meta=None):
    """Una ciocca sottile che si assottiglia fino alla punta: la radice sta sotto pelo e la punta sfuma nel colore chiaro. Colori lineari."""
    n, d = unita(np.array(n, float)), unita(np.array(d, float)); lt = unita(np.cross(d, n) + n * g.normal(0, .25)); w = L * .5 * largo; c = g.integers(0, 6) + .5; k = g.uniform(.80, 1.18); st = ((-.12, 1.), (.45, .85), (1., 0)) if LIV < 2 else ((-.12, 1.), (1., 0)); P, U, C = [], [], []; storto = lt * g.normal(0, .10) * L; no = unita(n * .8 + V(0, .4, 0)); c0, c1 = np.array(c0, float), np.array(c1, float); m = (c0 + c1) / 2 if meta is None else np.array(meta, float)
    for f, w_ in st:
        for s_ in ((-1, 1) if w_ else (0,)): f_ = max(f, 0); P.append(p + d * L * f + storto * f_ * f_ + V(0, -cade * L * f_ * f_, 0) + lt * s_ * w * w_); U.append(((c + .47 * s_) / 6, .01 + .97 * f_)); C.append(np.clip((c0 * (1 - 2 * f_) + m * 2 * f_ if f_ < .5 else m * (2 - 2 * f_) + c1 * (2 * f_ - 1)) * k, 0, 1))
    F = [(0, 1, 3), (0, 3, 2), (2, 3, 4)] if len(P) == 5 else [(0, 1, 2)]; P = np.array(P); nn = np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][2]] - P[F[0][0]]); F = F if nn @ n > 0 else [f[::-1] for f in F]; m_ = len(P)
    fa = nn if nn @ n > 0 else -nn; lato = unita(unita(fa) * .85 + n * .25); N = np.tile(lato if mat == 'pelo' else no, (m_, 1))   # le ciocche ritte guardano di lato: rivolte in su prendevano solo il riflesso del cielo e il rosso diventava rosa
    if due: P, U, C, F = np.concatenate([P, P]), U + U, C + C, F + [tuple(x + m_ for x in f[::-1]) for f in F]; N = np.concatenate([N, np.tile(unita(-unita(fa) * .85 + n * .25), (m_, 1)) if mat == 'pelo' else N])
    Z.metti(mat, P, F, C, U, N, p if ancora is None else ancora)
def bordo(Z, c, punti, L, g, scuro=.45, verso=None, largo=.42, mat='mantello', colore=None):
    """Ciuffi del pelo vero che risalgono sulla base di un pezzo: la nascondono e fanno l'ombra dove tocca. punti: [(p, n, verso il pezzo)]."""
    for p, n, v in punti:
        m = c.manto(p) if colore is None else np.array(colore); v = unita(np.array(v, float) - n * (np.array(v) @ n)); d = v * .75 + n * .55 + (V(0, -.1, -.45) if verso is None else np.array(verso)) + g.normal(0, .18, 3); ciocca(Z, np.array(p) - v * L * .30 - n * .004, n, d, L * g.uniform(.7, 1.3), largo * q(1, 1.6, 2.4), m * scuro, m * 1.05, g, .10, mat)
def anello(c, p, n, r, k, m=.5, schiaccia=1.):
    """Punti della pelle in cerchio attorno alla base di un pezzo."""
    n = unita(np.array(n, float)); a = unita(np.cross(n, V(.2, .1, 1))); b = np.cross(n, a); R = []
    for i in range(k):
        x = i * 6.2832 / k; e = a * np.cos(x) + b * np.sin(x) * schiaccia; o = p + e * r + n * .15; h, nn = c.raggio(o, -n, .5); R.append((h, nn, -e))
    return R
def rilievo(Z, c, punti, alto, colore=None, mat='corpo', riq=None, tinta=None, uvk=None):
    """Rifa' un pezzo di pelle un po' piu' in fuori, con la stessa trama e le stesse ossa. punti[i][j] = (origine, verso, distanza massima); alto(i, j, p) in metri, negativo = sotto pelle."""
    P, N, U, J, W, B, H = [], [], [], [], [], {}, []
    for i, r_ in enumerate(punti):
        for j, (o, d, m) in enumerate(r_):
            x = c.pelle(o, d, m)
            if x is None: continue
            h = alto(i, j, x[0]); B[i, j] = len(P); P.append(x[0] + x[1] * h); N.append(x[1]); U.append(x[2]); J.append(x[3]); W.append(x[4]); H.append(h)
    F = [t for i in range(len(punti) - 1) for j in range(len(punti[0]) - 1) for t in ((((i, j), (i, j + 1), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i + 1, j)))) if all(k in B for k in t)]; F = np.array([[B[k] for k in t] for t in F], int).reshape(-1, 3)
    if not len(F): return
    P, N, U, H = np.array(P), np.array(N), np.array(U), np.array(H)
    F = F[(H[F] > -.004).any(1) & ((np.ptp(U[F], axis=1).max(1) < .12) if riq is None else True)]; nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g = (nn * N[F[:, 0]]).sum(1) < 0; F[g] = F[g][:, ::-1]; u_, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); P, N, U, H, J, W = P[u_], N[u_], U[u_], H[u_], np.array(J)[u_], np.array(W)[u_]
    C = np.ones((len(P), 3)) if tinta is None else np.array([tinta(p, h) for p, h in zip(P, H)]); U = U if riq is None else uv(riq, P[:, 2] * uvk + P[:, 0] * uvk * .6, P[:, 1] * uvk); Z.metti(mat, P, F, C, U, None if riq else None, (J, W), riq)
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
def telo(Z, pt, nu, nv, tinta, buchi=None, ancora=None, mat='opaco', fitto=1., pulita=False):
    """Stoffa a due facce: pt(u, v) -> punto, tinta(u, v); buchi(u, v) True = strappo."""
    uu, vv = np.linspace(0, 1, nu), np.linspace(0, 1, nv); P = np.array([pt(u, v) for v in vv for u in uu]); C = np.array([tinta(u, v) for v in vv for u in uu]); U = np.array([(u, v) for v in vv for u in uu]); F = []
    for i in range(nv - 1):
        for j in range(nu - 1):
            a = i * nu + j
            for t in ((a, a + 1, a + nu + 1), (a, a + nu + 1, a + nu)):
                if buchi is None or not buchi(*U[list(t)].mean(0)): F.append(t)
    Z.metti(mat, P, F, C, uv('stoffa', U[:, 0] * fitto, U[:, 1] * fitto * 1.5) if not pulita else PULITA(U[:, 0] * fitto, U[:, 1] * fitto * 1.5), None, ancora, 'stoffa')
PULITA = lambda u, v: (lambda t: uv('stoffa', .46 + .42 * t(u), .07 + .40 * t(v)))(lambda x: 1 - np.abs((np.asarray(x, float) % 2) - 1))   # l'angolo della trama senza macchie
def foglia(Z, p, d, n, L, w, c, ancora, punte=3):
    """Foglia piegata lungo la nervatura."""
    d, n = unita(np.array(d, float)), unita(np.array(n, float)); l = unita(np.cross(d, n)); n = np.cross(l, d); P = [p, p + d * L * .45 + l * w - n * w * .35, p + d * L + n * L * -.12, p + d * L * .45 - l * w - n * w * .35, p + d * L * .5 + n * w * .1]; c = lin(c); Z.metti('piano', P, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [c * .6, c, c * 1.15, c, c * .8], None, None, ancora)
def felce(Z, p, d, n, L, c, g, ancora, piega=.55):
    """Fronda di felce: nervo ad arco e foglioline a coppie che si accorciano verso la punta."""
    d, n = unita(np.array(d, float)), unita(np.array(n, float)); m = q(9, 5, 3); k = q(.72, 1.6, 2.4)
    if LIV < 2: tubo(Z, 'opaco', [p - n * .02] + [p + d * L * f * .92 + n * L * (piega * f - piega * 1.15 * f * f) for f in (.2, .5, .8, 1)], [.0055, .0048, .0038, .0026, .001], q(4, 3, 3), 'legno', (.42, .46, .24), 4, ancora)
    for i in range(m):
        f = (i + .6) / m; b = p + d * L * f * .92 + n * L * (piega * f - piega * 1.15 * f * f); t = unita(d + n * piega * (1 - 2.3 * f)); l = unita(np.cross(t, n)); a = L * .30 * np.sin(np.pi * (.18 + .80 * f)) * g.uniform(.85, 1.1)
        for s_ in (-1, 1): foglia(Z, b, l * s_ + t * .55 + n * .1, np.cross(l, t) * -1 if n @ np.cross(l, t) < 0 else np.cross(l, t), a, a * .19 * k, np.array(c) * g.uniform(.8, 1.2), ancora)
    foglia(Z, p + d * L * .86 + n * L * -.03, d - n * .7, n, L * .16, L * .03 * k, c, ancora)

# ---------------------------------------------------------------- pezzi per corpo
PEZZI = {}
def pezzo(corpo, nome): return lambda f: PEZZI.setdefault(corpo, []).append((nome, f)) or f
def cresta(Z, c, da, a, n, alto, c0, c1, seme, largo=.16, sparsa=.16, indietro=.8, forma=None, mat='mantello', meta=None, muta=None, storta=0.):
    """Peli ritti dalla nuca alla groppa, ognuno alto a modo suo. c0, c1 lineari; None = il pelo vero, per i fattori in muta."""
    g = caso(seme)
    for i in range(n):
        t = (i + g.uniform(0, 1)) / n; z = da + (a - da) * t; p, no = c.giro(z, g.normal(0, sparsa)); f = forma(t) if forma else 1; m = c.manto(p) if muta else None; ciocca(Z, p, no, no * .9 + V(0, .15, -indietro * (g.uniform(.6, 1.3) + (g.uniform(-.5, 1.5) if storta else 0))) + V(g.normal(0, .16 + storta), 0, 0), alto * f * (g.uniform(.45, 1.25) if not storta else .30 + 1.05 * g.uniform(0, 1) ** 1.3), largo * q(1, 1.8, 2.6), m * muta[0] if muta else c0, m * muta[1] if muta else c1, g, .12, mat, due=LIV == 0, meta=meta)
def collare(Z, c, da, a, n, lungo, chiaro, seme, fmax=2.95, largo=.17, spinta=.30, scuro=.55, forma=None):
    """Criniera: ciocche del colore vero del pelo alla radice, piu' chiare in punta, in file sfalsate dal dietro al davanti."""
    g = caso(seme); file = q(8, 5, 3); k = max(3, n // file)
    for r in range(file):
        z = da + (a - da) * (r + .5) / file
        for i in range(k):
            f = -fmax + 2 * fmax * (i + .5 * (r % 2) + g.uniform(.0, 1.)) / k; p, no = c.giro(z + g.normal(0, .5 * (a - da) / file), f); giu = gradino(.3, 1.6, abs(f)); d = V(np.sin(f) * .12, -.75 * giu, -.85 + .25 * giu); d = unita(d - no * (d @ no)) + no * spinta * g.uniform(.2, 1.7) + g.normal(0, .10, 3); m = c.manto(p); e = g.uniform(.55, 1.2); h = lungo * g.uniform(.55, 1.2) * (1 - .30 * gradino(2.1, 2.9, abs(f))) * (forma(f) if forma else 1); ciocca(Z, p, no, d, h, largo * q(1, 1.9, 3.), m * scuro, m * (1 + (chiaro - 1) * e), g, .15, meta=m * (1 + (chiaro - 1) * .45 * e))

@pezzo('volpe', 'acc_cenere')
def _(Z, c):   # schiena ritta di fuliggine e coda che cova ancora la brace
    cresta(Z, c, -.24, .22, q(150, 50, 18), .070, None, None, 3, .17, .24, .75, lambda t: .6 + .6 * np.sin(np.pi * t), muta=(.35, 1.9))
    g = caso(8); a, b = c.osso['coda4'], c.osso['coda5']; d = unita(b - a)
    for i in range(q(110, 40, 16)):
        t = g.uniform(.2, 1.45); o = a + (b - a) * t; fi = g.uniform(0, 6.283); r = unita(V(np.cos(fi), np.sin(fi), 0) - d * (V(np.cos(fi), np.sin(fi), 0) @ d)); p, no = c.raggio(o, r, .12); f = gradino(.45, 1.15, t + g.normal(0, .12)); nero = V(.006, .005, .005); ciocca(Z, p, no, d + no * .30 + g.normal(0, .12, 3), .072 * g.uniform(.6, 1.2), .20 * q(1, 1.7, 2.6), nero, nero * (1 - f) + V(1., .42, .06) * f, g, .1, 'pelo', meta=nero * (1 - f) + V(.42, .055, .006) * f)
@pezzo('volpe', 'acc_gorgiera')
def _(Z, c):
    collare(Z, c, .070, .235, q(352, 110, 27), .090, 2.6, 5, 3.0, .17, .30, .62)
@pezzo('volpe', 'acc_laccio')
def _(Z, c):   # il cappio da cui e' scappata: stretto al collo, con il capo strappato e il piolo
    c.tronco = True
    n = q(20, 14, 8); A = [c.giro(.172 + .012 * np.cos(f), f) for f in np.linspace(0, 2 * np.pi, n, endpoint=False)]; P = np.array([p + no * .005 for p, no in A]); tubo(Z, 'opaco', P, .0092, q(6, 5, 3), 'corda', (1, .95, .85), 16, None, True)
    p, no = c.giro(.176, 2.35); p = p + no * .010; g = caso(4); anc = p
    for i in range(q(3, 2, 1)): a = np.linspace(0, 6.283, q(7, 6, 4)); u = unita(np.cross(no, V(0, 0, 1))); v = np.cross(no, u); tubo(Z, 'opaco', [p + no * .004 + (u * np.cos(x) * .017 + v * np.sin(x) * .013) + V(0, .006 * (i - 1), .010 * (i - 1)) for x in a], .0078, q(6, 4, 3), 'corda', (.9, .84, .74), 16, anc)   # nodo
    o = p + no * .010; giu = [o, o + V(.006, -.034, .003), o + V(.008, -.067, .001), o + V(.006, -.100, -.004), o + V(.002, -.133, -.010)]; lega = c.moto('torace', ['capo1', 'capo2', 'capo3', 'capo4'], giu, raggio=.010, attrito=.93, aria=1.2, sfere=[('torace', .062), ('collo1', .050), ('collo2', .046), ('dorso', .055)])
    n = q(14, 8, 5); f = np.linspace(0, 1, n); L = curva(giu, n) + np.stack([.020 * np.sin(f * 5.2) * f ** .6, .012 * f ** 3, .030 * np.sin(f * 3.6 + .3) * f], 1); tubo(Z, 'opaco', L, .0080, q(6, 5, 3), 'corda', (.95, .9, .8), 16, lega); giu_ = unita(L[-1] - L[-2])   # la corda tiene la piega del nodo
    for i in range(q(13, 6, 2)): w = unita(np.cross(giu_, g.normal(size=3))); a = g.uniform(.6, 1.35); d = unita(giu_ + w * g.uniform(.25, .75)); tubo(Z, 'opaco', [L[-1] - giu_ * .006 + w * .003, L[-1] + d * .013 * a, L[-1] + d * .026 * a + w * .006 + V(0, -.004, 0), L[-1] + d * .036 * a + w * .014 + V(0, -.012, 0)], [.0034, .0027, .0018, .0005], 3, 'corda', (1.1, 1., .85), 10, lega)   # i trefoli aperti
    for h in q((.90, .94), (.92,), ()): i = int(h * (n - 1)); tubo(Z, 'opaco', [L[i] - giu_ * .003, L[i] + giu_ * .003], [.0098, .0098], 6, 'corda', (.6, .52, .42), 20, lega)
    k = c.giro(.176, -2.2); p = k[0] + k[1] * .016; d = unita(V(-.10, -1, .05)); lega = c.moto('torace', ['piolo'], [p, p + d * .085], raggio=.010, attrito=.94, sfere=[('torace', .060), ('collo1', .050)]); tubo(Z, 'opaco', [p - d * .022, p + d * .040, p + d * .074, p + d * .100], [.0098, .0104, .0085, .0012], q(7, 5, 4), 'legno', (.95, .9, .82), 5, lega, seme=3)
    bordo(Z, c, [(x - nn * .002, nn, unita(V(0, .1, -1) if i % 2 else V(0, -.1, 1))) for i in range(q(46, 14, 0)) for x, nn in (c.giro(.172 + .012 * np.cos(i * .45) + (.012 if i % 2 else -.012), i * 6.2832 / q(46, 14, 1)),)], .030, g, .30, verso=(0, 0, -.1))

@pezzo('lupo', 'acc_magro')
def _(Z, c):   # costole larghe e morbide sul fianco: la sua stessa pelle, con il rilievo sotto; vertebre a dossi
    nz, nf = q(41, 19, 9), q(11, 6, 4); z0, z1, fa, fb = .21, -.25, .85, 2.45
    def onda(z, t): x = (z - z0) / (z1 - z0); v = x * 6.4 - .75 * t + .85 * t * t; return .5 + .5 * np.cos(v * 6.2832)
    def dove(z, t): x = (z - z0) / (z1 - z0); return gradino(0, .16, x) * gradino(1, .80, x) * gradino(0, .25, t) * gradino(1, .66 - .15 * x, t)
    for s_ in (-1, 1):
        zz, tt = np.linspace(z0, z1, nz), np.linspace(0, 1, nf); G_ = [[(np.array([0, np.interp(z, c.zz, c.asse[:, 1]), z]), V(np.sin(s_ * (fa + (fb - fa) * t)), np.cos(fa + (fb - fa) * t), 0), .6) for t in tt] for z in zz]
        def tinta(p, h): f = np.arctan2(abs(p[0]), p[1] - np.interp(p[2], c.zz, c.asse[:, 1])); t = np.clip((f - fa) / (fb - fa), 0, 1); m = dove(p[2], t); return np.full(3, 1 + m * (.50 + .85 * onda(p[2], t) - 1))
        rilievo(Z, c, G_, lambda i, j, p: -.006 + dove(zz[i], tt[j]) * (.008 + .024 * onda(zz[i], tt[j])), tinta=tinta)
    cresta(Z, c, -.44, .34, q(60, 26, 10), .060, None, None, 9, .22, .10, 1.0, muta=(.35, 1.3))
@pezzo('lupo', 'acc_criniera')
def _(Z, c):
    collare(Z, c, .15, .50, q(330, 104, 30), .150, 2.1, 5, 3.0, .15, .22, .42); cresta(Z, c, -.10, .47, q(56, 26, 10), .120, None, None, 6, .17, .30, 1.25, lambda t: .45 + .75 * t, muta=(.30, 1.7))
@pezzo('lupo', 'acc_cresta')
def _(Z, c):   # la criniera rossa: radici del colore del pelo che si accendono verso la punta
    k = dict(mat='pelo', meta=V(.085, .010, .005) * q(1, .8, .7), storta=.26); r1, r2, r3 = q(V(.40, .026, .009), V(.32, .020, .007), V(.24, .014, .006)), q(V(.48, .036, .011), V(.36, .024, .008), V(.27, .016, .006)), q(V(.46, .040, .010), V(.27, .020, .008), V(.16, .010, .005)); nero = V(.012, .007, .006); cresta(Z, c, -.22, .53, q(170, 88, 46), .235, nero, r1, 7, q(.105, .085, .060), .15, .66, lambda t: .30 + .85 * np.sin(np.pi * min(t * .82 + .08, 1)) ** 1.1, **k); cresta(Z, c, -.10, .48, q(36, 20, 11), .285, nero, r2, 27, q(.10, .085, .070), .10, .62, lambda t: .45 + .75 * np.sin(np.pi * min(t * .80 + .12, 1)), **k)
    g = caso(2); b = c.osso['testa']
    for i in range(q(110, 34, 8)):   # verso il collo il rosso si spegne
        f = g.normal(0, .75); z = g.uniform(-.02, .48); p, no = c.giro(z, f); e = gradino(1.5, .15, abs(f)) * g.uniform(.4, 1); d = V(np.sin(f) * .3, -.35 * abs(f), -.9); m = V(.022, .015, .012); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * .22, .12 * g.uniform(.6, 1.2), .17 * q(1, 1.8, 2.8), m, m * (1 - e) + r3 * e, g, .12, 'pelo', meta=m * (1 - e) + V(.13, .018, .008) * e)
    for i in range(q(60, 24, 10)):   # ciocche lunghe che ricadono sui lati del collo
        f = g.choice([-1, 1]) * g.uniform(.25, 1.15); p, no = c.giro(g.uniform(.12, .50), f); d = V(np.sin(f) * .7, -.75 * abs(f), -.75) + g.normal(0, .22, 3); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * g.uniform(.15, .55), .185 * g.uniform(.5, 1.25), q(.105, .14, .17), nero, r3 if i % 3 else r1, g, .30, due=LIV == 0, mat='pelo', meta=V(.095, .011, .005))
    for i in range(q(20, 8, 3)): p, no = c.raggio(b + V(g.normal(0, .014), .0, .02 - .11 * g.uniform(0, 1)), V(0, 1, 0), .3); ciocca(Z, p, no, V(g.normal(0, .15), .75, -.85), .11 * g.uniform(.6, 1.2), .17 * q(1, 1.6, 2.4), nero, r1, g, .1, due=LIV == 0, **{x: y for x, y in k.items() if x != 'storta'})
@pezzo('lupo', 'acc_ombra')
def _(Z, c):   # Lupo d'Ombra: quasi nero e freddo; il viola sta solo negli occhi, sull'orlo della criniera e in poche venature
    g = caso(81); nero = V(.0075, .0085, .012); freddo = V(.030, .036, .050); viola = lambda: V(.105, .030, .215) * g.uniform(.55, 1.25) + V(.03, 0, .06) * g.uniform(-1, 1)
    for i in range(q(210, 84, 30)):   # criniera scomposta: nera, l'orlo in fuori prende il viola, ciocca si' e ciocca no
        z = g.uniform(-.24, .52); f = g.normal(0, .34); p, no = c.giro(z, f); t = (z + .24) / .76; e = g.uniform(0, 1) ** 2.2; ciocca(Z, p, no, no * .85 + V(g.normal(0, .24), .10, -.8 * g.uniform(.4, 1.9)), .165 * (.45 + .8 * np.sin(np.pi * min(t * .85 + .1, 1))) * g.uniform(.45, 1.3), .15 * q(1, 1.7, 2.6), nero, freddo * (1 - e) + viola() * e * 1.15, g, .14, 'pelo', due=LIV == 0, meta=nero * 1.4)
    for i in range(q(170, 60, 14)):   # ombre fredde sui fianchi: il nero non e' una tinta sola
        z = g.uniform(-.42, .46); f = g.choice([-1, 1]) * g.uniform(.4, 2.1); p, no = c.giro(z, f); d = V(np.sin(f) * .25, -.35, -.9); k = g.uniform(0, 1); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * .10, .085 * g.uniform(.6, 1.4), .24 * q(1, 1.8, 2.8), nero * (1 + k), nero * (1 - k) + freddo * k * .9, g, .10, 'pelo')
    for s_ in (-1, 1):   # venature: tre per fianco, rotte e di tono diverso
        for z0, f0, L in ((.30, 1.05, .20), (.06, 1.30, .24), (-.20, 1.00, .16)):
            f = f0; T = []; n = q(9, 6, 4)
            for k in range(n): z = z0 - L * k / (n - 1); f += .085 * np.sin(k * 1.1 + z0 * 20) + g.normal(0, .035); p, no = c.giro(z, s_ * f); T.append(p + no * q(.0035, .005, .007))
            tubo(Z, 'piano', T, [q(.0044, .0052, .0075) * np.sin(np.pi * (k + .25) / (n - .5)) + .0004 for k in range(n)], 3, 'pietra', V(.150, .040, .330) * g.uniform(.6, 1.15), 1)
    X, F = ico(q(2, 1, 1)); o = c.osso['testa'] - V(0, .885, .570)
    for s_ in (-1, 1):   # gli occhi, l'unica cosa accesa
        v = unita(V(s_ * .72, .13, .68)); a = X @ v; col = np.array([V(.004, .002, .008) if x > .93 else V(.40, .13, 1.) * (1.15 - .55 * gradino(.90, .55, x)) for x in a]); Z.metti('lucido', o + V(s_ * .0500, .9040, .6866) + v * .0042 + X * .0184, F, col, PULITA(X[:, 0] * .1 + .5, X[:, 1] * .1 + .5), X, 'testa', 'stoffa')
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
    p, no = c.giro(.41, 2.75); p = p + no * .022; m = q(5, 4, 2); pt = [p + V(0, -.046 * i, 0) for i in range(m + 1)] if LIV < 2 else [p, p - V(0, .12, 0), p - V(0, .23, 0)]; lega = c.moto('collo1', ['maglia1', 'maglia2', 'maglia3', 'maglia4', 'maglia5'], [p + V(0, -.046 * i, 0) for i in range(6)], raggio=.012, attrito=.94, sfere=[('torace', .130), ('collo1', .115), ('collo2', .100)])
    if LIV == 2: tubo(Z, 'metallo', pt, .010, 3, 'ferro', (.6, .6, .6), 6, lega)
    else:
        for i in range(q(5, 4, 0)):
            o = p + V(0, -.046 * i - .020, 0); ax = V(1, 0, 0) if i % 2 else V(0, 0, 1); aa = np.linspace(0, 2 * np.pi, q(9, 7, 5), endpoint=False); aa = aa if i < q(4, 3, 1) else aa[:-3]; tubo(Z, 'metallo', [o + V(0, 1, 0) * np.cos(x) * .031 + ax * np.sin(x) * .019 for x in aa], .0068, q(5, 4, 3), 'ferro', (.95, .95, .95), 9, 'maglia%d' % (i + 1), i < q(4, 3, 1))
    g = caso(4); bordo(Z, c, [(x - nn * .002, nn, V(0, .1, -1) if i % 2 else V(0, -.1, 1)) for i in range(q(60, 18, 0)) for x, nn in (c.giro(.395 + .02 * np.cos(i * 6.2832 / q(60, 18, 1)) + (.034 if i % 2 else -.034), i * 6.2832 / q(60, 18, 1)),)], .058, g, .30, verso=(0, 0, -.1))
@pezzo('lupo', 'acc_sfregio')
def _(Z, c):   # l'orecchio mozzato: il suo stesso orecchio, tagliato storto a meta'; il bordo e' una cicatrice chiara
    j = c.ix['orecchio_s']; w = np.where(c.J == j, c.W, 0).sum(1); F = c.F[(w[c.F] > .04).any(1)]; o = c.osso['orecchio_s']; P = c.P; alto = P[np.where(w > .35)[0]][:, 1].max(); base = o[1]; giu = c.fisso('testa')
    taglio = lambda p: p[1] - (base + (alto - base) * np.clip(.52 + (p[2] - o[2]) * 5.5 + .07 * np.sin((p[2] - o[2]) * 150 + p[0] * 60) - .30 * np.exp(-((p[2] - o[2] + .012) / .012) ** 2), .22, .80))
    def taglia(sotto, sopra):   # tiene la pelle con sotto < altezza < sopra il taglio
        V_, N_, U_, T_, orlo, H_ = [], [], [], [], [], []
        for f in F:
            poli = [(P[i], c.N[i], c.U[i], (lambda e: taglio(P[i]) * e - .03 * (1 - e))(gradino(.20, .50, w[i]))) for i in f]
            for lim, segno in ((sopra, 1), (sotto, -1)):
                n_ = []
                for a, b_ in zip(poli, poli[1:] + poli[:1]):
                    ha, hb = (a[3] - lim) * segno, (b_[3] - lim) * segno
                    if ha <= 0: n_.append(a)
                    if (ha > 0) != (hb > 0): t = ha / (ha - hb); n_.append(tuple(x * (1 - t) + y * t for x, y in zip(a, b_))); (orlo.append(n_[-1]) if segno == 1 else 0)
                poli = n_
                if len(poli) < 3: break
            if len(poli) < 3: continue
            n0 = len(V_); [(V_.append(x[0]), N_.append(x[1]), U_.append(x[2]), H_.append(x[3])) for x in poli]; T_ += [(n0, n0 + i, n0 + i + 1) for i in range(1, len(poli) - 1)]
        return np.array(V_), unita(np.array(N_)), U_, T_, orlo, np.array(H_)
    V_, N_, U_, T_, orlo, _ = taglia(-9, 0); Z.metti('corpo', V_, T_, (1, 1, 1), U_, N_, 'testa'); E = np.array([x[0] for x in orlo]); NE = np.array([x[1] for x in orlo])
    V_, N_, U_, T_, _, H_ = taglia(-.011, .001); k_ = gradino(-.012, -.002, H_)[:, None]; Z.metti('nudo', V_ + N_ * .0016, T_, V(.10, .055, .04) * (1 - k_) + V(.86, .56, .45) * k_, np.tile(uv('stoffa', .30, .30), (len(V_), 1)), N_, 'testa')   # la cicatrice chiara lungo lo strappo
    g = caso(3)
    for i in range(q(20, 8, 0)): k = g.integers(len(E)); ciocca(Z, E[k] - V(0, .012, 0), NE[k], NE[k] * .5 + V(g.normal(0, .5), .75, g.normal(0, .5)), .034, .34, c.manto(E[k]) * .5, c.manto(E[k]) * 1.4, g, .05, ancora='testa')
    b = c.osso['testa']   # tre unghiate sulla spalla, con il pelo che ci cresce sopra
    for k in range(3):
        L_ = []
        for y, z in curva([(b[1] - .36 + .02 * k, .30 - .040 * k), (b[1] - .25, .235 - .040 * k), (b[1] - .13 - .02 * k, .215 - .040 * k)], q(8, 5, 3)): p, no = c.raggio(V(0, y, z), V(1, 0, 0), .35); L_.append((p, no))
        tubo(Z, 'nudo', [p - no * .004 for p, no in L_], .0060 * np.sin(np.pi * np.linspace(.10, .90, len(L_))) ** .7, q(6, 4, 3), 'stoffa', (.60, .39, .33), .3, None, ovale=1.3, ombra=.30)
        for p, no in L_[::1] if LIV == 0 else []: [ciocca(Z, p + V(0, 0, s_ * .010), no, V(0, -.7, -.6 * s_) + no * .15, .034, .30, c.manto(p) * .30, c.manto(p) * .9, g, .0) for s_ in (-1, 1)]
@pezzo('lupo', 'acc_felci')
def _(Z, c):   # muschio che nasce dal pelo del dorso e felci basse, pettinate all'indietro dalla corsa
    g = caso(12)
    for i in range(q(190, 80, 26)): z = g.uniform(-.42, .40); f = np.clip(g.normal(0, .62), -1.6, 1.6); p, no = c.giro(z, f); e = gradino(1.7, .7, abs(f) + g.normal(0, .2)); m = c.manto(p); ve = V(.105, .175, .030) * g.uniform(.5, 1.5); d = V(np.sin(f) * .4, -.2 * abs(f), -.8); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * .34 + g.normal(0, .25, 3), .075 * g.uniform(.5, 1.25), .40 * q(1, 1.7, 2.6), m * .35 * (1 - e) + ve * .22 * e, m * (1 - e) + ve * 1.9 * e, g, .1, 'pelo', meta=m * .7 * (1 - e) + ve * .9 * e)
    for z, f, L, x in ((.32, .55, .25, .40), (.30, -.50, .25, -.40), (.18, .10, .25, .08), (.12, .95, .20, .45), (.08, -.90, .20, -.45), (-.02, .42, .24, .26), (-.08, -.35, .22, -.24), (-.20, .75, .16, .36)): p, no = c.giro(z, f); felce(Z, p - no * .008, unita(V(x, -.30 * abs(f), -1)), unita(no + V(0, .35, 0)), L, (.170, .235, .095), g, p, piega=.40)
@pezzo('cinghiale', 'acc_fango')
def _(Z, c):   # e' appena uscito dalla pozza: fango scuro e bagnato in groppa, colature sui fianchi, stivali di fango, muso schizzato
    buio = lambda t: np.array((.50, .42, .36)) * (.30 + .70 * gradino(-.004, .022, t)); righe = [(-.36, 1.75, .030), (-.24, 2.15, .034), (-.13, 1.65, .026), (-.02, 2.25, .036), (.10, 1.85, .028), (.21, 2.1, .034), (.31, 1.6, .026)]
    def s_(z, f):
        a = abs(f); l = max(gradino(w, w * .35, abs(z - z0 - (.03 if f > 0 else -.02) - .02 * np.sin(a * 5 + z0 * 40))) * gradino(fi + .12, fi - .10, a) * (1 + .8 * np.exp(-((a - fi + .08) / .12) ** 2)) for z0, fi, w in righe); n = RUM2.nuvole(V(z * 14, np.cos(f) * 3, np.sin(f) * 3)[None], 3)[0] - .5; b = (1.22 + .55 * (RUM.nuvole(V(z * 9, 0, 3. * np.sign(f))[None], 2)[0] - .5) * 2 - a) * .11; e = min(gradino(-.48, -.38, z), gradino(.43, .33, z)); return min(.036, max(b, l * .020) + n * .012) * e - .010 * (1 - e) - .002
    crosta(Z, c, -.48, .43, -2.35, 2.35, s_, 'fango', 'opaco', q(26, 14, 8), q(31, 17, 9), lambda z, f, t: buio(t), 2.2, .55); g = caso(5)
    for z0, fi, w in righe[:q(7, 7, 0)]:   # il filo d'acqua che scende ancora: l'unica parte lucida
        for sg in (-1, 1): via = lambda a: z0 + (.03 if sg > 0 else -.02) + .02 * np.sin(a * 5 + z0 * 40); A = [(via(a), sg * a) for a in np.linspace(1.12, fi + .02, q(8, 5, 2))]; B = [c.giro(z, f) for z, f in A]; tubo(Z, 'umido', [p + no * (max(s_(z, f), 0) - .003) for (p, no), (z, f) in zip(B, A)], np.interp(np.linspace(0, 1, len(A)), (0, .75, .94, 1), (.004, .0060, .0095, .003)), q(5, 4, 3), 'fango', np.array((.50, .41, .34)) * .62, .6, None)
    for a_, b_ in (('avambraccio', 'ditaA'), ('tibia', 'ditaP')):
        for s2 in '_s', '_d':
            A, B = c.osso[a_ + s2], c.osso[b_ + s2]; nu, nf = q(8, 5, 3), q(9, 6, 4); su = V(0, 1, 0); G_ = [[(A * (1 - u) + B * u, V(np.sin(f), 0, np.cos(f)), .16) for f in np.linspace(0, 2 * np.pi, nf)] for u in np.linspace(.25, .97, nu)]
            rilievo(Z, c, G_, lambda i, j, p: min(.010, .012 * (i / (nu - 1) * 2.4 - .55 + 1.1 * (RUM.nuvole(V(p[0] * 30, 1, p[2] * 30)[None], 2)[0] - .5) * 2)) - (.006 if i == 0 else 0), mat='opaco', riq='fango', tinta=lambda p, h: buio(h + .010), uvk=2.2)
    b = c.osso['testa']; k = 0
    while k < q(26, 10, 0):   # schizzi: gocce schiacciate sulla pelle
        o = V(0, b[1] - .03 - .10 * (z_ := g.uniform(0, 1)), b[2] - .05 + .30 * z_); f = g.uniform(-2.4, 2.4); p, no = c.raggio(o, V(np.sin(f), np.cos(f), 0), .4); k += 1; u = unita(np.cross(no, V(.1, .2, 1))); v = np.cross(no, u); r_ = g.uniform(.007, .021); m = q(6, 5, 3); X = [p + no * .007] + [p - no * .003 + (u * np.cos(x) + v * np.sin(x)) * r_ * g.uniform(.7, 1.25) for x in np.arange(m) * 6.2832 / m]; Z.metti('opaco', X, [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)], np.array((.50, .41, .34)), uv('fango', *(np.array(X)[:, 1:] * 3).T), None, p, 'fango')
    for i in range(q(64, 20, 0)): z = g.uniform(-.46, .42); f = g.choice([-1, 1]) * g.uniform(1.0, 2.3); h = s_(z, f); p, no = c.giro(z, f); d = V(0, -.9, -.4); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * (.05 if h < 0 else .3), .055 * g.uniform(.6, 1.3), .26, c.manto(p) * .2, c.manto(p) * .55, g, .1)   # pelo incollato attorno
@pezzo('cinghiale', 'acc_paglia')
def _(Z, c):   # la scrofa esce dal nido: fili di paglia e foglie secche addosso
    g = caso(9)
    for i in range(q(78, 34, 14)): z, f = g.uniform(-.42, .34), g.normal(0, .75); p, no = c.giro(z, f); d = unita(np.cross(no, g.normal(size=3)) + no * .10); L = g.uniform(.12, .30); a = np.arctan2(d[0], d[2]); A = [c.giro(z + np.cos(a) * L * t, f + np.sin(a) * L * t / .24) for t in (-.5, 0, .5)]; h = (g.uniform(.010, .05), .014, g.uniform(.010, .05)); tubo(Z, 'opaco', [x + y * k for (x, y), k in zip(A, h)], .0027 * q(1, 1.6, 2.8), 3, 'corda', (1, .90, .58), 5, p, ombra=.4)
    for i in range(q(10, 7, 4)): z, f = g.uniform(-.38, .40), g.normal(0, .7); p, no = c.giro(z, f); foglia(Z, p + no * .022, np.cross(no, g.normal(size=3)), no, g.uniform(.05, .08), .013 * q(1, 1.2, 1.6), [(.56, .27, .09), (.62, .42, .14), (.38, .20, .08)][i % 3], p)
@pezzo('cinghiale', 'acc_strisce')
def _(Z, c):   # il piccolo: righe chiare dalla spalla alla groppa
    g = caso(4)
    for s_ in (-1, 1):
        for r, f0 in enumerate((.30, .74, 1.20)):
            n = q(56, 18, 7)
            for i in range(n): z = .36 - .88 * (i + g.uniform(-.5, .5)) / n; e = gradino(0, .12, i / n) * gradino(1, .85, i / n); p, no = c.giro(z, s_ * (f0 + .05 * np.sin(z * 11) + g.normal(0, .030))); d = V(0, -.05, -1); m = c.manto(p); k = V(.42, .27, .13) * e + m * (1 - e); ciocca(Z, p + no * .003, no, unita(d - no * (d @ no)) + no * .07 + g.normal(0, .06, 3), .095 * g.uniform(.7, 1.2), .24 * q(1, 1.7, 2.4), k * .6, k, g, .05)
FORTE = lambda c, p: max(((a, o) for j, w in [c.pesi(np.array(p, float))] for o, a in zip([c.ossa[x] for x in j], w)), key=lambda t: t[0])[1]   # l'osso che comanda in un punto
@pezzo('cinghiale', 'acc_frecce')
def _(Z, c):   # quello che gli hanno piantato addosso negli anni
    g = caso(6)
    for k_, (z, f, L, r, d, lancia) in enumerate(((.16, .42, .42, .0125, (.30, .75, -.70), True), (.05, -.50, .20, .0068, (-.45, .75, -.45), False), (-.14, .38, .17, .0068, (.45, .7, -.55), False), (.24, -.85, .25, .0068, (-.85, .45, -.35), False), (-.26, -.35, .15, .0068, (-.25, .8, -.6), False))):
        p, no = c.giro(z, f); d = unita(V(*d)); t = .055 if lancia else .040; fuori = c.moto(FORTE(c, p), [f'freccia{k_}'], [p + d * t, p + d * L], raggio=.020, attrito=.96, rigido=1., cede=True, sfere=[('torace', .20), ('dorso', .20), ('lombi', .18), ('collo1', .17)]); tubo(Z, 'opaco', [p - d * .05, p + d * t * .5, p + d * (t + .004)], [r, r, r * .97], q(7, 5, 3), 'legno', (.95, .86, .74), 3, p); tubo(Z, 'opaco', [p + d * (t - .006), p + d * L * .5, p + d * L], [r * .96, r * .97, r * .92], q(7, 5, 3), 'legno', (.95, .86, .74), 3, fuori); e = p + d * L
        bordo(Z, c, anello(c, p, no, r * 1.9, q(12, 6, 0)), .070, g, .10)
        for i in range(q(4, 2, 1)): x = unita(d + g.normal(0, .12, 3)); w = g.normal(0, r * .5, 3); tubo(Z, 'opaco', [e + w, e + w + x * L * .07, e + w + x * L * g.uniform(.09, .16)], [r * .45, r * .35, .0005], 3, 'legno', (1., .95, .85), 6, fuori)
        if lancia: tubo(Z, 'opaco', [p + d * L * .30, p + d * L * .36, p + d * L * .46, p + d * L * .52], [r * 1.35, r * 1.7, r * 1.65, r * 1.3], q(8, 5, 3), 'corda', (.72, .30, .22), 18, fuori); continue
        if LIV < 2:
            for k in range(3): a = k * 2.094 + .5; u = unita(np.cross(d, V(.2, .1, 1))); v = np.cross(d, u); w = u * np.cos(a) + v * np.sin(a); b = p + d * L; h = g.uniform(.6, 1.); k_ = lin((.62, .60, .55) if k else (.55, .16, .12)); Z.metti('piano', [b - d * .090 + w * r, b - d * .070 + w * r * 4.2, b - d * .012 + w * r * 4.6 * h, b - d * .006 + w * r], [(0, 1, 2), (0, 2, 3)], [k_ * .7, k_, k_ * .9, k_ * .7], None, None, fuori)
@pezzo('cinghiale', 'acc_barba')
def _(Z, c):   # il vecchio: setole bianche sotto il muso e lungo la cresta, una zanna a mezzaluna e una spezzata
    g = caso(13); b = c.osso['testa']; bianco, grigio = V(.86, .82, .74) * q(1, .8, .42), V(.10, .088, .075); cresta(Z, c, -.10, .50, q(110, 40, 14), .185, grigio * .5, bianco, 14, .13, .12, .62, lambda t: .50 + .65 * np.sin(np.pi * t), meta=grigio * 3.2, mat='pelo')
    c.limita(('testa', 'mandibola', 'labbro', 'grugno', 'piega'))
    for i in range(q(230, 74, 20)): t = g.uniform(0, 1); z = b[2] - .06 + .20 * t; f = np.pi + np.clip(g.normal(0, .60), -1.2, 1.2); p, no = c.raggio(V(0, b[1] - .05 - .10 * gradino(b[2], b[2] + .2, z), z), V(np.sin(f), np.cos(f), 0), .4); ciocca(Z, p, no, V(0, -.8, -.75) + no * g.uniform(.10, .45) + g.normal(0, .10, 3), .115 * g.uniform(.45, 1.2) * (1 - .4 * t), .17 * q(1, 1.9, 3.), c.manto(p) * .55, V(1, 1, .97) * g.uniform(.72, 1), g, .15, meta=c.manto(p) * .5 + V(.22, .22, .21))
    o = c.osso['zanna_s']; T = curva([o + V(-.012, -.030, -.006), o + V(.012, .012, .014), o + V(.038, .056, .022), o + V(.056, .098, .004), o + V(.055, .128, -.034)], q(12, 7, 4)); tubo(Z, 'umido', T, np.interp(np.linspace(0, 1, len(T)), (0, .25, .7, 1), (.0180, .0170, .0105, .0012)), q(9, 6, 4), 'stoffa', (.86, .72, .50), .35, 'mandibola', ombra=.35)
    bordo(Z, c, anello(c, o + V(.02, 0, 0), V(1, 0, 0), .026, q(8, 4, 0)), .026, g, .4)
@pezzo('orso', 'acc_favo')
def _(Z, c):   # un favo selvatico strappato all'albero e rimasto incastrato tra le scapole; il miele cola in fili e incolla il pelo
    g = caso(3); basi = []; sp = .100; meta = [(.262, .20, .150, .200, 1, .07), (.060, .10, .120, .175, -1, -.20)][:q(2, 2, 2)]   # due meta' di un favo coricato: (z, fi, mezza lunghezza, mezza larghezza, da che parte e' rotto, quanto si alza)
    for k, (z, f, w, h, sg, alza) in enumerate(meta):
        p, no = c.giro(z, f); n = unita(no + V(0, 0, alza)); a = unita(V(0, 0, 1) - n * n[2]); b = np.cross(n, a); ce = p + n * sp * (.5 - .55); basi.append((p, no, z)); m = q(34, 16, 8); an = np.arange(m) * 2 * np.pi / m; X, Y = np.cos(an), np.sin(an); on = 1 + .16 * (RUM(np.stack([X * 1.6 + k * 7, Y * 1.6, X * 0], 1)) - .5) * 2; X, Y = X * w * on, Y * h * on; dente = -.26 * w + .020 * np.sin(Y * 62 + k * 0) + .012 * np.sin(Y * 141 + 1); rotto = X * sg < dente; X = np.where(rotto, dente * sg, X)   # la rottura e' la stessa linea a denti sulle due meta'
        cu = lambda x, y: -(y * y) / (2 * .40) - (x * x) / (2 * .9); P, U, C = [], [], []; strati = [(-.5, .86, .45), (-.44, .98, .8), (-.06, 1.03, .50), (.06, 1.03, .50), (.44, .98, .95), (.5, .90, 1.05)] if LIV == 0 else [(-.5, .92, .6), (0, 1.02, .55), (.5, .92, 1.)]
        for hh, kk, sc in strati:
            for x, y, ro in zip(X, Y, rotto): kx = 1 if ro else kk; P.append(ce + a * x * kx + b * y * kk + n * (sp * hh + cu(x, y))); U.append((.5 + x * kx / .30, .5 + y * kk / .30) if hh in (-.5, .5) or LIV else (.5 + (x if abs(y) > h * .5 else y) / .30, .5 + hh * sp / .30)); C.append(np.array((.95, .80, .56)) * sc * (1.15 if ro else 1))
        q_ = len(strati)
        for hh in (-.5, .5): x = X.mean(); P.append(ce + a * x + n * (sp * hh + cu(x, 0) + .004 * np.sign(hh))); U.append((.5 + x / .30, .5)); C.append((.95, .80, .56))
        F = [t for i in range(q_ - 1) for j in range(m) for t in ((i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, (i + 1) * m + j))] + [((q_ - 1) * m + j, (q_ - 1) * m + (j + 1) % m, q_ * m + 1) for j in range(m)] + [((j + 1) % m, j, q_ * m) for j in range(m)]; P = np.array(P); F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (nn * (P[F].mean(1) - ce)).sum() > 0 else F[:, ::-1]; Z.metti('opaco', P, F, C, uv('favo', *np.array(U).T), None, basi[0][0], 'favo', piatto=LIV == 0)
        if LIV < 2: bordo(Z, c, [(*c.raggio(ce + a * x * 1.06 + b * y * 1.06 + n * .15, -n, .5), unita(-(a * x + b * y))) for x, y in zip(X, Y)], .080, g, .22, verso=(0, .05, -.25))
    ambra = lambda t: V(.85, .30, .012) * (1 - t) + V(.78, .225, .002) * t; scuro = ambra(.55); rivoli = [(z0, f0, fa) for z0, f0, fa in ((.24, .15, 1.15), (.19, .30, 1.62), (.13, .25, 1.35), (.075, .35, 1.75), (.27, -.2, -1.0), (.17, -.3, -1.5), (.09, -.2, -1.2), (.03, .3, .95))]
    def cola(z, f):
        l = 0
        for z0, f0, fa in rivoli: u = (f - f0) / (fa - f0); zc = z0 - .03 * max(u, 0) + .012 * np.sin(f * 9 + z0 * 60); w = .040 * (1 - .62 * min(max(u, 0), 1)); l = max(l, gradino(w, w * .15, abs(z - zc)) * (1 if -.4 < u < 1 else 0) * gradino(1.0, .93, u))
        return .024 * max(l, gradino(.23, .08, np.hypot((z - .16) * 1.05, f * .17))) - .008
    crosta(Z, c, -.02, .34, -1.65, 1.85, cola, 'favo', 'lucido', q(34, 17, 8), q(26, 14, 7), lambda z, f, t: ambra(gradino(.001, .017, t)), .001, .001)
    for z0, f0, fa in rivoli[:q(8, 5, 0)]:   # in fondo a ogni rivolo un filo e la goccia, e il pelo appiccicato a punta
        p, no = c.giro(z0 - .03, fa); d = unita(V(0, -1, -.05) - no * (V(0, -1, -.05) @ no) * .8); L = g.uniform(.05, .13); tubo(Z, 'lucido', [p + no * .008, p + no * .010 + d * L * .5, p + no * .011 + d * L * .85, p + no * .010 + d * L, p + no * .008 + d * (L + .012)], [.0065, .0038, .0046, .0105, .003], q(6, 4, 3), 'favo', scuro, .001, p)
        for i in range(q(12, 4, 0)): t = g.uniform(.1, 1.05); f = f0 + (fa - f0) * t; x, y = c.giro(z0 - .03 * t + g.choice([-1, 1]) * g.uniform(.012, .035), f); e = V(0, -1, -.25); m = c.manto(x); ciocca(Z, x, y, unita(e - y * (e @ y)) + y * .10, .080 * g.uniform(.6, 1.2), .20, m * .12, m * .45, g, .08)
    api = c.moto('torace', ['api'], [basi[0][0], basi[0][0] + V(0, .2, 0)], tipo='api')
    for i in range(q(11, 6, 0)):   # api
        a_ = i * 2.4; o = basi[0][0] + V(np.cos(a_) * g.uniform(.10, .30), .12 + g.uniform(0, .24), np.sin(a_) * g.uniform(.12, .34)); d = unita(V(-np.sin(a_), g.normal(0, .2), np.cos(a_))); l = unita(np.cross(d, V(0, 1, 0))); X, F = ico(0); Z.metti('piano', o + X[:, :1] * l * .0085 + X[:, 1:2] * V(0, .0085, 0) + X[:, 2:] * d * .0155, F, np.where((np.abs(X[:, 2:]) < .35), lin((.95, .66, .10)), lin((.10, .07, .04))), None, None, 'api')
        for s_ in (-1, 1): Z.metti('piano', [o + V(0, .006, 0), o + l * s_ * .022 + V(0, .017, 0) - d * .004, o + l * s_ * .015 + V(0, .012, 0) - d * .015], [(0, 1, 2)], lin((.82, .84, .86)), None, None, 'api')
@pezzo('orso', 'acc_rocce')
def _(Z, c):   # lastre di roccia cresciute sulla schiena: mezze sepolte, il pelo le stringe e il muschio riempie le giunture
    g = caso(17); L = [(-.52, 0, .19), (-.36, 0, .22), (-.18, 0, .24), (.02, 0, .27), (.20, 0, .29), (.37, 0, .24)] + [(z + .03, s_ * f, r) for s_ in (-1, 1) for z, f, r in ((-.44, .62, .17), (-.26, .60, .19), (-.06, .58, .21), (.14, .60, .25), (.32, .66, .23), (.05, 1.08, .17), (.23, 1.14, .20), (-.16, 1.05, .15), (.44, .55, .15), (.30, 1.50, .14))]; buchi = []
    for i, (z, f, r) in enumerate(L):
        p, no = c.giro(z, f); n = unita(no + V(0, .10, -.28)); masso(Z, p + no * .004, n, V(0, 0, 1), (r * .60, r * g.uniform(.40, .56), r * .56), 60 + i, .85, np.array((.98, .95, .90)) * g.uniform(.78, 1.05) * q(1, .9, .66)); buchi.append((p, no, r))
        if abs(f) > .5 and LIV < 2: bordo(Z, c, [x for x in anello(c, p, no, r * .60, q(15, 6, 0)) if x[0][1] < p[1] + .03 or g.uniform() < .3], .085, g, .16)
    for p0, n0, r in buchi:   # muschio nelle fessure, tra una roccia e l'altra
        for p, no, v in anello(c, p0, n0, r * .60, q(17, 8, 2)):
            for _ in range(q(2, 1, 1)): ve = V(.052, .080, .016) * g.uniform(.55, 1.5); p_ = p + g.normal(0, .010, 3); ciocca(Z, p_ + no * .006, no, unita(no * .8 + v * g.uniform(-.5, .7) + g.normal(0, .35, 3)), .062 * g.uniform(.6, 1.25), .55 * q(1, 1.6, 2.6), ve * .25, ve * 1.7, g, .1, 'pelo', meta=ve * .85)
@pezzo('orso', 'acc_sacra')
def _(Z, c):   # l'orsa sacra: fune di paglia intrecciata, nastri rossi e tavolette di legno appese dalla gente del Borgo
    c.tronco = True
    n = q(52, 22, 11); fi = np.linspace(0, 2 * np.pi, n, endpoint=False); A = [c.giro(.475 - .10 * gradino(1.2, 3.1, abs((f + np.pi) % (2 * np.pi) - np.pi)), f) for f in fi]; ce = np.array([p + no * .020 for p, no in A]); ce = (np.roll(ce, 1, 0) + 2 * ce + np.roll(ce, -1, 0)) / 4
    for k in range(q(2, 2, 1)): t = unita(np.roll(ce, -1, 0) - np.roll(ce, 1, 0)); no = np.array([x[1] for x in A]); la = np.cross(t, no); w = fi * 11 + k * np.pi; m = q(1, 1, 0); tubo(Z, 'opaco', ce + (no * np.cos(w)[:, None] + la * np.sin(w)[:, None]) * .021 * m, q(.028, .030, .042), q(8, 5, 5), 'corda', (1, .95, .82), 7, None, True)
    g = caso(3)
    for i, f in enumerate((-2.35, -1.75, -1.15, 1.15, 1.75, 2.35, np.pi)):
        p, no = c.giro(.475 - .10 * gradino(1.2, 3.1, abs(f)), f); p = p + no * (.056 if i % 2 == 0 else .062); l = unita(np.cross(V(0, 1, 0), no)); no = np.cross(l, V(0, 1, 0)); no = no if no @ (p - c.osso['collo1']) > 0 else -no; j, w_ = c.pesi(p); pa = c.ossa[j[w_.argmax()]]; palle = [('torace', .235), ('collo1', .215), ('collo2', .20), ('omero_s', .12), ('omero_d', .12)]; palle = [(o_, min(r_, .78 * float(np.linalg.norm(p - c.osso[o_])))) for o_, r_ in palle]
        if i % 2 == 0:   # tavoletta con un segno inciso
            osso = c.moto(pa, ['tav%d' % i], [p, p - V(0, .20, 0)], raggio=.03, attrito=.95, aria=.8, sfere=palle, stendi=True, trav=list(map(float, l))) and 'tav%d' % i
            tubo(Z, 'opaco', [p + V(0, .02, 0), p - V(0, .075, 0)], .0065, q(5, 4, 3), 'corda', (.75, .18, .13), 10, osso); o = p - V(0, .145, 0); w, h, s_ = .056, .078, .010; v = [o + l * x * w + V(0, 1, 0) * y * h + no * z * s_ for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, .62), (0, 1.12), (-1, .62))]; m = 5; F = [(5, 6, 7), (5, 7, 9), (7, 8, 9), (2, 1, 0), (4, 2, 0), (4, 3, 2)] + [f_ for j in range(m) for f_ in ((j, (j + 1) % m, m + (j + 1) % m), (j, m + (j + 1) % m, m + j))]; P = np.array(v); F = np.array(F); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); z = (nn * (P[F].mean(1) - o)).sum(1) < 0; F[z] = F[z][:, ::-1]; Z.metti('opaco', P, F, (1, .92, .76), uv('legno', np.array([.2, .6, .6, .4, .2] * 2), np.array([.1, .1, .4, .5, .4] * 2)), None, osso, 'legno', piatto=True)
            if LIV < 2:
                a = np.linspace(0, 2 * np.pi, 9); R = lambda r: [o + no * (s_ + .0015) + (l * np.cos(x) + V(0, 1, 0) * np.sin(x)) * r for x in a]; e, d = R(.036), R(.026); v = e + d; Z.metti('piano', v, [f_ for j in range(8) for f_ in ((j, j + 1, 10 + j), (j, 10 + j, 9 + j))], lin((.60, .09, .06)), None, np.tile(no, (18, 1)), osso)
        else:
            L = .27; lega = c.moto(pa, ['nas%da' % i, 'nas%db' % i], [p, p - V(0, L / 2, 0), p - V(0, L, 0)], raggio=.012, attrito=.90, aria=2.5, sfere=[(o_, min(r_ * 1.05, .92 * float(np.linalg.norm(p - c.osso[o_])))) for o_, r_ in palle if not o_.startswith('omero')], stendi=True, trav=list(map(float, l)))
            for s_ in ((-.035, .035) if LIV < 2 else (0,)): h, pie = L * g.uniform(.85, 1.08), g.uniform(0, 6); telo(Z, lambda u, v: p + l * (s_ + (u - .5) * .050) + V(0, -.045 - v * (h - .045), 0) + no * (.012 * np.sin(v * 6 + pie) + .010 * v) + l * .012 * np.sin(v * 5 + pie), 2, q(6, 4, 2), lambda u, v: lin((.68, .10, .075)) * (.65 + .5 * v) * 1.35, None, lega)
    bordo(Z, c, [(x - nn * .002, nn, V(0, .1, -1) if i % 2 else V(0, -.1, 1)) for i in range(q(70, 20, 0)) for f in (i * 6.2832 / q(70, 20, 1),) for x, nn in (c.giro(.475 - .10 * gradino(1.2, 3.1, abs((f + np.pi) % (2 * np.pi) - np.pi)) + (.045 if i % 2 else -.045), f),)], .085, g, .22, verso=(0, 0, -.1))
@pezzo('orso', 'acc_rovi')
def _(Z, c):   # rovi secchi pettinati verso la coda, intrecciati tra loro e con il pelo ritto: da fermo sembra un cespuglio
    g = caso(23)
    for i in range(q(17, 12, 8)):
        z0 = .34 - .52 * i / q(17, 12, 8) + g.normal(0, .02); f0 = (1 if i % 2 else -1) * g.uniform(.10, 1.25); L = g.uniform(.34, .60); on = g.uniform(-.45, .45); m = q(7, 5, 4); h0 = g.uniform(.06, .115); pt = []; anc = c.giro(z0, f0)[0]; Wt = []
        for t in np.linspace(0, 1, m): p, no = c.giro(max(z0 - L * t, -.66), f0 + on * np.sin(t * 2.6)); pt.append(p + no * (-.045 + h0 * np.sin(np.pi * min(t * .62 + .02, 1)) * 1.1 + .02 * np.sin(t * 9 + i)) + V(0, .05 * t * t, 0)); Wt.append(p)
        r = .0155 * g.uniform(.7, 1.15); rag = np.linspace(r, r * .18, m); pt = np.array(pt); Wt = np.array(Wt); lega = lambda P: c.pesi(Wt[cKDTree(pt).query(P)[1]]); tubo(Z, 'opaco', pt, rag, q(5, 4, 3), 'legno', (.27, .27, .31), 4, lega, seme=i + 1)
        for k in range(q(2, 1, 1)): j = g.integers(1, m - 1); b = pt[j]; x = unita((pt[j + 1] - pt[j]) / np.linalg.norm(pt[j + 1] - pt[j]) + g.normal(0, .55, 3) + V(0, .25, 0)); l = L * g.uniform(.18, .32); tubo(Z, 'opaco', [b, b + x * l * .5 + V(0, .012, 0), b + x * l - V(0, .01, 0)], [rag[j] * .65, rag[j] * .4, .001], q(4, 3, 3), 'legno', (.27, .26, .30), 4, Wt[j])
        for k in range(q(4, 0, 0)): j = g.integers(1, m - 1); b = pt[j] + (pt[j + 1] - pt[j]) * g.uniform(0, 1); x = unita(np.cross(pt[j + 1] - pt[j], g.normal(size=3))); tubo(Z, 'opaco', [b, b + x * .026], [.0052, .0006], 3, 'legno', (.40, .36, .36), 4, Wt[j])
        if LIV < 2: bordo(Z, c, anello(c, anc, c.giro(z0, f0)[1], .020, q(6, 3, 0)), .095, g, .35)
    cresta(Z, c, -.45, .44, q(150, 50, 14), .125, None, None, 5, .16, .55, 1.1, lambda t: 1, muta=(.4, 2.6))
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
# ---------------------------------------------------------------- armi e cose dei predoni: nascono dritte in su dal pugno (osso 'arma' a destra, 'arco' a sinistra)
SU, LA, AV = V(0, 1, 0), V(1, 0, 0), V(0, 0, 1)
def ferro(Z, linea, spesso, riq, osso, o, tinta=(1, 1, 1), piano=AV, mat='metallo', filo=1.25):
    """Lama storta: linea = [(lungo, spostata, mezza larghezza)...] nel piano SU-piano; costola in mezzo, filo chiaro ai bordi."""
    n = np.cross(SU, piano); P, U, C = [], [], []; linea = [linea[i] for i in sorted({*range(0, len(linea), q(1, 1, 2)), len(linea) - 1})]
    for l, x0, h in linea:
        for x, s_ in ((-1, 0), (0, 1), (1, 0), (0, -1)): P.append(o + SU * l + piano * (x0 + h * x) + n * s_ * spesso * min(1, h / .012)); U.append((.5 + (x0 + h * x) * 2.2, l * 1.7) if riq != 'stoffa' else (.503, .503)); C.append(np.array(tinta) * (filo if s_ == 0 else .78))
    m = len(linea); F = [f for i in range(m - 1) for j in range(4) for f in ((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4), (i * 4 + j, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))] + [(0, 1, 2), (0, 2, 3), (m * 4 - 4, m * 4 - 2, m * 4 - 3), (m * 4 - 4, m * 4 - 1, m * 4 - 2)]; P, F = np.array(P), np.array(F); ce = np.array([P[i * 4:i * 4 + 4].mean(0) for i in range(m)]); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g = (nn * (P[F].mean(1) - ce[np.minimum(F // 4, m - 1)].mean(1))).sum(1) < 0; F[g] = F[g][:, ::-1]; Z.metti(mat, P, F, C, uv(riq, *np.array(U).T), None, osso, riq, piatto=True)
def lama_(Z, linea, spesso, osso, o, piano=AV, taglio=.25, tono=1., segni=()):
    """Lama d'acciaio pulita a un taglio: dorso spesso, faccia più scura e la fascia arrotata chiara, tutta nello stesso pezzo."""
    n = np.cross(SU, piano); linea = [linea[i] for i in sorted({*range(0, len(linea), q(1, 2, 3)), len(linea) - 1})]; R_ = [np.array([o + SU * l + piano * (x0 + h * x) + n * s_ * spesso * min(1, h / .012) for x, s_ in ((-1, .55), (-1, -.55), (taglio, -1), (1, 0), (taglio, 1))]) for l, x0, h in linea]
    for lati in (((0, (.34, .36, .40)), (1, (.44, .47, .52)), (4, (.44, .47, .52))), ((2, (1.12, 1.16, 1.22)), (3, (1.12, 1.16, 1.22)))):
        P, F, C = [], [], []
        for j, t in lati:
            for A, B in zip(R_[:-1], R_[1:]): k = len(P); P += [A[j], A[(j + 1) % 5], B[(j + 1) % 5], B[j]]; C += [np.array(t) * tono] * 4; ce = (A.mean(0) + B.mean(0)) / 2; g = np.cross(P[k + 1] - P[k], P[k + 2] - P[k]) @ (np.mean(P[k:], 0) - ce) > 0; F += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if g else [(k, k + 2, k + 1), (k, k + 3, k + 2)]
        Z.metti('metallo', P, F, np.array(C), uv('stoffa', .500 + .004 * (np.array(P) - o) @ (SU + n), .500 + .004 * (np.array(P) - o) @ piano), None, osso, 'stoffa', piatto=True)
    if not segni: return      # righe e graffi: striscioline sottili posate sulle due facce. (da, a, dove su un lato, dove alla fine, larghezza, tinta)
    X0 = lambda l: np.array([np.interp(l, [r[0] for r in linea], [r[k] for r in linea]) for k in (1, 2)]); P, F, C = [], [], []
    for l0, l1, x0, x1, la, t in segni:
        for s_ in (-1, 1):
            k = len(P)
            for l, x in ((l0, x0), ((l0 + l1) / 2, (x0 + x1) / 2), (l1, x1)):
                (m, h), e = X0(l), la if l0 < l < l1 else la * .35
                for dx in (-e, e): y = x + dx / h; P.append(o + SU * l + piano * (m + h * y) + n * s_ * (spesso * (.55 + .45 * (y + 1) / (taglio + 1)) + .0007)); C.append(np.array(t) * tono)
            for i in (0, 2): F += [(k + i, k + i + 1, k + i + 3), (k + i, k + i + 3, k + i + 2)] if s_ < 0 else [(k + i, k + i + 3, k + i + 1), (k + i, k + i + 2, k + i + 3)]
    P = np.array(P); a, b, c_ = (P[np.array(F)[:, i]] for i in range(3)); v = (np.cross(b - a, c_ - a) @ n) * ((a - o) @ n); F = [f if w > 0 else (f[0], f[2], f[1]) for f, w in zip(F, v)]; Z.metti('metallo', P, F, np.array(C), uv('stoffa', .500 + .004 * (P - o) @ (SU + n), .500 + .004 * (P - o) @ piano), None, osso, 'stoffa', piatto=True)
def manico(Z, o, a, b, r, osso, tinta=(.8, .65, .52), riq='legno', seme=3, storto=.0):
    n = q(8, 5, 3); t = np.linspace(a, b, n); tubo(Z, 'opaco', [o + SU * x + (LA * np.sin(x * 9) + AV * np.cos(x * 7)) * storto for x in t], r, q(8, 6, 4), riq, tinta, 3, osso, seme=seme)
def fascia_(Z, o, a, b, r, osso, tinta=(.42, .30, .22), giri=20): tubo(Z, 'opaco', [o + SU * x for x in np.linspace(a, b, q(5, 3, 2))], [r * k for k in q((.95, 1.04, 1, 1.04, .95), (1, 1.04, 1), (1, 1))], q(8, 6, 4), 'corda', tinta, giri, osso)
def impugna(c, osso, nome, L): p = c.osso[osso]; c.ix[nome] = c.ix[osso]; c.osso[nome] = np.array(p, float); return p   # l'osso 'arma' sa gia' sdraiarsi quando il predone cade
def elsa(Z, o, osso, larga, riq='bronzo', piano=AV, sotto=-.10, sopra=.075):
    fascia_(Z, o, sotto, sopra, .0155, osso); tubo(Z, 'metallo', [o + SU * (sopra + .008) - piano * larga, o + SU * (sopra + .014), o + SU * (sopra + .008) + piano * larga], [.008, .015, .008], q(7, 5, 4), riq, (1, 1, 1), 6, osso); X, F = ico(q(1, 0, 0)); Z.metti('metallo', o + SU * (sotto - .012) + X * .021, F, (.95, .95, .95), uv(riq, X[:, 0], X[:, 1]), None, osso, riq)
def fiamma(Z, o, alto, largo, osso, seme=1, viva=False):
    """Fuoco: lingue sottili che nascono strette, si gonfiano poco sopra la base e salgono a punta torcendosi tutte dalla stessa parte. Giallo chiaro sotto, arancio, rosso in cima."""
    g = caso(seme); n = q(7, 4, 3); K = lambda x: np.array([np.interp(x, (0, .22, .55, 1), y) for y in ((.95, .90, .72, .42), (.50, .30, .11, .03), (.10, .045, .01, .004))])
    for i in range(n):
        a = i * 2.4 + .5; r = V(np.cos(a), 0, np.sin(a)); h = alto * (.92 if i == 0 else g.uniform(.45, .86)); d = largo * (0 if i == 0 else g.uniform(.38, .66)); w = largo * (.80 if i == 0 else g.uniform(.40, .58)); fa = 1.1 + g.uniform(-.5, .5); m = q(8, 6, 4); L = q(6, 4, 3); P, C, F = [], [], []
        for k, u in enumerate(np.linspace(0, 1, m)):
            ce = o + V(0, h * u, 0) + r * d * (1 - .55 * u) + V(.8, 0, .6) * largo * 1.05 * u ** 1.2 * np.sin(fa + u * 5.0) + r * largo * .5 * u * np.sin(u * 5 + i); e = w * (max(np.sin(np.pi * u ** .62), 0) * (1 - .45 * u) + .30 * (1 - u) ** 3) + .0006
            for t in range(L): b = t * 2 * np.pi / L + u * 1.6; P.append(ce + V(np.cos(b), 0, np.sin(b)) * e * (1 + .16 * np.sin(b * 2 + i))); C.append(K(u * h / alto * .75 + u * .25))
        F = [f for k in range(m - 1) for t in range(L) for f in ((k * L + t, k * L + L + t, k * L + L + (t + 1) % L), (k * L + t, k * L + L + (t + 1) % L, k * L + (t + 1) % L))]
        Z.metti('fiamma' if viva else 'luce' if i % 2 == 0 else 'piano', P, F, np.array(C) * (.10 if viva or i % 2 == 0 else 1.), None, None, osso)      # il bagliore ha già la sua luce: con il colore pieno diventava bianco
def su_pelle(c, o, d, m=.6): return c.raggio(V(*o), V(*d), m)
def cinghia(Z, c, punti, r=.0075, tinta=(.40, .28, .20)):   # corda che gira attorno al busto seguendo i vestiti
    P = [(lambda x: x[0] + x[1] * r)(su_pelle(c, o, d)) for o, d in punti]; tubo(Z, 'opaco', curva(P, q(30, 16, 8)), r, q(6, 4, 3), 'corda', tinta, 16)
def fiamma_viva(Z, o, alto, largo, osso):
    """Fuoco a tre strati, ognuno fatto di teli incrociati che sfumano a niente verso i bordi e in punta: fuori rosso, in mezzo arancio, dentro giallo chiaro."""
    if LIV == 2: return fiamma(Z, o, alto, largo, osso, 3, True)      # da lontano lingue piene: un disegno solo, senza trasparenze
    for k, (h, w, c0, c1, al, nu, nv, storta) in enumerate(((1., 1.30, (1., .20, .012), (.75, .045, .004), .62, 5, 7, .55), (.74, .86, (1., .46, .035), (1., .20, .012), .85, 5, 6, .40), (.46, .50, (1., .86, .36), (1., .55, .07), .97, 5, 5, .22))):
        for t in range(2):
            a = t * np.pi / 2 + k * .52; r_ = V(np.cos(a), 0, np.sin(a)); P, C, F = [], [], []
            for v in np.linspace(0, 1, nv):
                e = largo * w * (np.sin(np.pi * min(v * .86 + .14, 1)) ** .75 * (1 - .35 * v)); ce = o + V(0, alto * h * v - .012, 0) + V(np.sin(v * 5.2 + k * 1.3 + t), 0, np.cos(v * 4.4 + k + t * 2)) * largo * storta * v ** 1.3
                for u in np.linspace(-1, 1, nu): P.append(ce + r_ * e * u + V(0, alto * h * .10 * (1 - u * u) * v, 0)); C.append([*(np.array(c0) * (1 - v) + np.array(c1) * v), al * (1 - u * u) ** .8 * min(1, (1 - v) * 1.9 + .02) * min(1, .35 + v * 4)])
            for j in range(nv - 1):
                for i in range(nu - 1): q_ = j * nu + i; F += [(q_, q_ + 1, q_ + nu + 1), (q_, q_ + nu + 1, q_ + nu)]
            Z.metti('fiamma', P, F, np.array(C), None, None, osso)
@pezzo('predone', 'acc_roncola')
def _(Z, c):   # roncola da boscaiolo: lama larga con il becco
    o = impugna(c, 'arma', 'arma_r', .62); manico(Z, o, -.13, .24, .0165, 'arma_r'); fascia_(Z, o, -.07, .06, .0185, 'arma_r'); tubo(Z, 'metallo', [o + SU * .20, o + SU * .27], [.020, .019], q(8, 6, 4), 'ferro', (.8, .8, .8), 5, 'arma_r'); ferro(Z, [(.25, 0, .015), (.29, .010, .032), (.38, .020, .044), (.47, .026, .046), (.54, .040, .044), (.60, .070, .034), (.625, .100, .018), (.615, .128, .002)], .0065, 'ferro', 'arma_r', o, (1.05, 1.02, 1.))
@pezzo('predone', 'acc_fiocina')
def _(Z, c):   # fiocina a tre punte per chi e' caduto nella rete
    o = impugna(c, 'arma', 'arma_f', 1.15); manico(Z, o, -.62, .86, .0145, 'arma_f', seme=5, storto=.003); fascia_(Z, o, .74, .87, .0185, 'arma_f', (.72, .60, .42)); fascia_(Z, o, -.06, .07, .0165, 'arma_f')
    for x in (-1, 0, 1): tubo(Z, 'metallo', [o + SU * .84, o + SU * .90 + AV * x * .050, o + SU * 1.00 + AV * x * .062, o + SU * (1.15 + .04 * (x == 0)) + AV * x * .058], [.0085, .0080, .0070, .0008], q(6, 5, 3), 'ferro', (1, 1, 1), 5, 'arma_f'); ferro(Z, [(1.075, x * .06, .004), (1.085, x * .06, .017), (1.15 + .04 * (x == 0), x * .058, .001)], .005, 'ferro', 'arma_f', o, (1.1, 1.1, 1.1))
@pezzo('predone', 'acc_rete')
def _(Z, c):   # la rete raccolta nel pugno sinistro, con i piombi in fondo
    p = c.osso['arco']; lega = c.moto('mano_s', ['rete1', 'rete2', 'rete3'], [p, p - SU * .19, p - SU * .38, p - SU * .57], raggio=[.02, .075, .105, .11], attrito=.80, peso=1.6, piega=.40, cono=.50, capsule=[('femore_s', 'tibia_s', .090), ('femore_d', 'tibia_d', .090), ('tibia_s', 'piede_s', .070), ('tibia_d', 'piede_d', .070), ('bacino', 'torace', .170), ('torace', 'collo', .170), ('omero_d', 'avambraccio_d', .055), ('avambraccio_d', 'mano_d', .045)]); g = caso(4); m = q(9, 7, 5); H = np.linspace(0, .57, q(7, 6, 4)); R = lambda h: .020 + .088 * np.sin(np.pi * min(h / .57, 1) * .62) ** 1.1
    X = lambda i, k: p - SU * H[k] + V(np.cos(i), .55 * np.sin(i * 2) * .06 * k / 3, np.sin(i)) * R(H[k]) * (1 + .16 * np.sin(i * 3 + k))
    for i in range(m):
        for s_ in ((1, -1) if LIV < 2 else (1,)): tubo(Z, 'opaco', [X(2 * np.pi * (i + s_ * .5 * k) / m, k) for k in range(len(H))], q(.0042, .006, .010), q(4, 3, 3), 'corda', (.86, .76, .56), 14, lega)
    for k in range(1, len(H), 2): tubo(Z, 'opaco', [X(a, k) for a in np.linspace(0, 2 * np.pi, m, endpoint=False)], q(.0042, .006, .010), 3, 'corda', (.75, .66, .48), 14, lega, True)
    for i in range(q(m, m, 0)): a = 2 * np.pi * i / m; x = X(a, len(H) - 1); Z.metti('metallo', x + ico(0)[0] * V(.013, .020, .013), ico(0)[1], (.5, .5, .52), uv('ferro', ico(0)[0][:, 0], ico(0)[0][:, 1]), None, lega, 'ferro')
    tubo(Z, 'opaco', [p + SU * .05, p + SU * .01, p - SU * .03], [.030, .021, .030], q(8, 6, 4), 'corda', (.86, .76, .56), 14, 'arco')
def pugnale(Z, c, osso, nome): o = impugna(c, osso, nome, .36); elsa(Z, o, nome, .042, 'ferro', sotto=-.062, sopra=.055); lama_(Z, [(.063, 0, .0180), (.13, .001, .0200), (.21, .004, .0195), (.285, .010, .0155), (.330, .016, .0085), (.366, .022, .0004)], .0042, nome, o)
@pezzo('predone', 'acc_pugnali')
def _(Z, c): pugnale(Z, c, 'arma', 'pug_d'); pugnale(Z, c, 'arco', 'pug_s')
@pezzo('predona', 'acc_pugnali')
def _(Z, c): pugnale(Z, c, 'arma', 'pug_d'); pugnale(Z, c, 'arco', 'pug_s')
@pezzo('predone', 'acc_torcia')
def _(Z, c):   # torcia: stracci unti stretti col filo di ferro, e la fiamma
    o = impugna(c, 'arma', 'arma_t', .72); manico(Z, o, -.20, .50, .0165, 'arma_t', seme=8, storto=.004); tubo(Z, 'opaco', [o + SU * x for x in (.42, .46, .54, .61, .64)], [.020, .040, .050, .044, .020], q(9, 7, 5), 'stoffa', (.20, .15, .12), 3, 'arma_t', seme=9)
    for x in q((.46, .52, .58), (.50,), ()): tubo(Z, 'metallo', [o + SU * (x + .01 * np.sin(a)) + V(np.cos(a), 0, np.sin(a)) * .050 for a in np.linspace(0, 6.28, q(10, 8, 6), endpoint=False)], .0035, 3, 'ferro', (.6, .5, .45), 5, 'arma_t', True)
    b = o + SU * .58; fiamma_viva(Z, b, .32, .060, c.moto('arma', ['fiamma1', 'fiamma2', 'fiamma3'], [b, b + SU * .10, b + SU * .20, b + SU * .30], raggio=.02, attrito=.90, aria=.9, peso=-1.5))      # il fuoco sale sempre, anche con la torcia in giù
@pezzo('predone', 'acc_arco')
def _(Z, c):   # arco corto da caccia, corda viva sull'osso 'corda' e freccia pronta
    o = c.osso['arco']; S_ = np.linspace(-1, 1, q(17, 9, 7)); zi = lambda s_: .012 - .20 * abs(s_) ** 1.9 + .050 * gradino(.86, 1, abs(s_)); tubo(Z, 'opaco', [o + SU * s_ * .60 + AV * zi(s_) for s_ in S_], [.0155 - .0085 * abs(s_) for s_ in S_], q(7, 5, 4), 'legno', (.62, .40, .28), 3, 'arco', ovale=1.25, seme=6); fascia_(Z, o + AV * .010, -.065, .065, .0195, 'arco')
    for s_ in (-1, 1): fascia_(Z, o + SU * s_ * .38 + AV * zi(.38 / .6), -.02, .02, .0135, 'arco', (.55, .16, .12))
    e = [o + SU * s_ * .582 + AV * (zi(.97) - .004) for s_ in (-1, 1)]; ce = o - AV * .16; ia, ic = c.ix['arco'], c.ix['corda']; r = q(.0032, .0045, .0075)
    for a in e:
        def lega(P, a=a): t = np.clip(((P - a) @ (ce - a)) / ((ce - a) @ (ce - a)), 0, 1); return np.tile([ia, ic, 0, 0], (len(P), 1)), np.stack([1 - t, t, 0 * t, 0 * t], 1)
        tubo(Z, 'opaco', [a, a * .5 + ce * .5, ce], r, q(4, 3, 3), 'corda', (1.2, 1.1, .95), 10, lega)
    freccia(Z, ce, AV, .74, c.moto('corda', ['freccia'], [ce, ce + AV * .74], raggio=0., rigido=1.))      # ha un osso suo: il gioco la vede solo mentre si tira
def freccia(Z, b, d, L, osso, penna=(.60, .52, .42)):
    tubo(Z, 'opaco', [b, b + d * L * .5, b + d * L], q(.0042, .005, .008), q(5, 4, 3), 'legno', (.95, .82, .64), 4, osso); u = unita(np.cross(d, V(.3, .8, .2))); v = np.cross(d, u); tubo(Z, 'metallo', [b + d * L * .985, b + d * (L + .012), b + d * (L + .050)], [.005, .0105, .0006], 4, 'ferro', (1, 1, 1), 5, osso)
    if LIV < 2:
        for k in range(3): w = u * np.cos(k * 2.094) + v * np.sin(k * 2.094); k_ = lin(penna if k else (.62, .20, .14)); Z.metti('piano', [b + d * .02, b + d * .035 + w * .020, b + d * .095 + w * .017, b + d * .115], [(0, 1, 2), (0, 2, 3)], [k_ * .7, k_, k_, k_ * .7], None, None, osso)
@pezzo('predone', 'acc_faretra')
def _(Z, c):   # faretra di cuoio di traverso sulla schiena
    p, no = su_pelle(c, (-.02, c.osso['torace'][1] + .02, c.osso['torace'][2]), (0, 0, -1)); d = unita(V(-.42, 1, -.06)); d = unita(d - no * (d @ no)); b = p + no * .050 - d * .30; tubo(Z, 'opaco', [b, b + d * .02, b + d * .24, b + d * .44, b + d * .46], [.020, .042, .047, .054, .050], q(10, 7, 5), 'corda', (.42, .27, .18), 9, 'torace', seme=4); g = caso(5)
    for x in (.05, .40): tubo(Z, 'opaco', [b + d * x, b + d * (x + .025)], .0545, q(10, 7, 5), 'stoffa', (.20, .12, .08), 5, 'torace')
    for i in range(q(8, 6, 4)): a = i * 2.4; u = unita(np.cross(d, no)); f = b + d * (.50 + g.uniform(0, .05)) + (u * np.cos(a) + no * np.sin(a)) * .026; freccia(Z, f + d * .14, -d, .24, 'torace')
@pezzo('predone', 'acc_corno')
def _(Z, c):   # il corno della vedetta: chiama il branco
    p, no = su_pelle(c, (.0, c.osso['bacino'][1] + .06, c.osso['bacino'][2]), (.95, 0, .35)); p = p + no * .035; lega = c.moto('bacino', ['corno'], [p, p - SU * .22], raggio=.045, attrito=.95, aria=.7, sfere=[('femore_s', .105), ('bacino', .15)]); t = np.linspace(0, 1, q(10, 7, 5)); P = [p + V(0, -.05 - .17 * np.sin(x * 2.4), 0) + AV * (.15 * (.5 - np.cos(x * 2.4) * .5) - .05) for x in t]; tubo(Z, 'umido', P, .034 - .027 * t, q(9, 7, 4), 'stoffa', (.62, .50, .36), 2, lega, seme=2)
    for i in q((0, 3, 8), (0, 4), (0,)): tubo(Z, 'metallo', [P[i] * .7 + P[min(i + 1, len(P) - 1)] * .3, P[i] * .3 + P[min(i + 1, len(P) - 1)] * .7], .037 - .027 * t[i], q(9, 7, 4), 'bronzo', (1, 1, 1), 5, lega)
    tubo(Z, 'opaco', [P[0], p + SU * .02, P[-1]], .0045, 4, 'corda', (.6, .45, .32), 12, lega)
@pezzo('predone', 'acc_zaino')
def _(Z, c):   # l'esploratore vive sulla strada: coperta arrotolata piu' larga delle spalle, sacca e pentolino
    c.primo = False; c.capo = np.isin(np.array(c.ossa)[c.J[np.arange(len(c.P)), c.W.argmax(1)]], ['testa'])[c.F].any(1); T = c.osso['omero_s'] * V(0, 1, 1) + c.osso['torace'] * V(0, 0, 0) - SU * .10; T[2] = c.osso['torace'][2]; p, no = su_pelle(c, (0, T[1] - .07, T[2]), (0, 0, -1), .20); L = V(1, 0, 0); o = p + no * .058 + SU * .12; H = [c.pelle((x, T[1] + y, T[2]), (0, 0, -1), .20) for x in (-.05, .05) for y in (0, -.12)]; ps = {}; [ps.__setitem__(j, ps.get(j, 0) + w) for h in H for j, w in zip(h[3], h[4])]; g = sorted(ps.items(), key=lambda x: -x[1])[:4] + [(0, 0)] * 4; con = lambda P, g=g: (np.tile([x[0] for x in g[:4]], (len(P), 1)), np.tile(np.array([x[1] for x in g[:4]]) / sum(x[1] for x in g[:4]), (len(P), 1))); LIV or print('  zaino', p.round(3), T.round(3), [(c.ossa[j], round(w / 4, 2)) for j, w in g if w])      # tutto lo zaino segue la schiena nel punto dove poggia: con il solo torace si staccava
    x = np.linspace(-1, 1, q(9, 7, 5)); tubo(Z, 'opaco', [o + L * .29 * t + SU * (-.018 * t * t) + V(0, 0, .030 * t * t) for t in x], [.050 + .012 * np.cos(t * 1.4) for t in x], q(9, 8, 6), 'stoffa', (.95, .76, .52), 5, con, seme=6)
    for t in (-.15, .15): tubo(Z, 'opaco', [o + L * (t - .012), o + L * (t + .012)], .066, q(9, 8, 6), 'corda', (.42, .26, .16), 6, con)
    b = p + no * .050 - SU * .075; X, F = ico(q(2, 1, 1)); g = X * V(.140, .160, .078) * (1 + .16 * (RUM.nuvole(X * 2.3 + 4, 2) - .5)[:, None]); Z.metti('opaco', b + g, F, (.56, .41, .28), uv('stoffa', .5 + X[:, 0] * .44 + X[:, 1] * .05, .5 + X[:, 1] * .44), None, con, 'stoffa')
    fa = b + V(0, .02, 0); X, F = ico(q(2, 1, 1)); X = np.where(X[:, 1:2] > -.25, X, X * V(1, .2, 1) - V(0, .2, 0)); Z.metti('opaco', fa + X * V(.146, .148, .086), F, (.34, .22, .14), uv('stoffa', .30 + X[:, 0] * .28, .62 + X[:, 1] * .30), None, con, 'stoffa')      # la patta di cuoio
    for t in (-.062, .070):      # i lacci premono sul sacco: ogni punto e' cercato sulla sua superficie
        G_ = np.concatenate([b + g, fa + X * V(.146, .148, .086)]); P_ = []
        for y in q((.135, .09, .04, -.02, -.08, -.135), (.135, .06, -.04, -.135), (.13, 0, -.13)): d_ = np.hypot(G_[:, 0] - (b + L * t)[0], G_[:, 1] - b[1] - y); s_ = np.argsort(d_)[:5]; P_.append(np.array([(b + L * t)[0], b[1] + y, G_[s_, 2].min() - .002]))
        tubo(Z, 'opaco', P_, .008, q(4, 4, 3), 'corda', (.36, .22, .14), 7, con)
    if LIV < 2: m = b + L * .150 - SU * .05; tubo(Z, 'metallo', [m + SU * .035, m + SU * .03, m - SU * .02, m - SU * .035], [.046, .042, .044, .020], q(8, 7, 5), 'ferro', (.7, .7, .72), 5, con)
    for s in (-1, 1):      # gli spallacci di cuoio: dallo zaino sopra la spalla, davanti al petto e indietro sotto l'ascella, sempre appoggiati alla stoffa
        n = q(18, 12, 8); u = np.linspace(0, 1, n); chi = lambda y: np.interp(u, [0, .16, .30, .42, .56, .72, .84, 1], y); O = np.stack([s * chi([.110, .115, .120, .120, .118, .06, .05, .05]), T[1] + chi([.06, .08, .08, .06, .02, -.11, -.14, -.14]), T[2] + 0 * u], 1); d = np.stack([s * chi([0, 0, 0, 0, 0, .8, 1, .6]), chi([.25, .8, 1, .7, 0, 0, 0, 0]), chi([-1, -.6, 0, .7, 1, .7, 0, -1])], 1); H = [c.pelle(x, y, .21) for x, y in zip(O, d)]; H = [h or min((x for x in H if x), key=lambda x: np.linalg.norm(x[0] - O[i])) for i, h in enumerate(H)]; JW = tuple(np.repeat(np.array([x[k] for x in H]), 4, 0) for k in (3, 4)); P = np.array([x[0] for x in H]); N = np.array([x[1] for x in H])
        for _ in range(q(3, 1, 0)): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; N[1:-1] = unita(N[:-2] + 2 * N[1:-1] + N[2:])
        w = unita(np.cross(np.gradient(P, axis=0), N)); su = lambda e: np.array([(lambda h, x: h[0] if h else x)(c.pelle(x - y * .045, y, .10), x) for x, y in zip(P + w * e, N)]); a_, b_ = su(-.014), su(.014); al = np.maximum(((su(0) - (a_ + b_) / 2) * N).sum(1), 0)[:, None] * N; a_, b_ = a_ + al, b_ + al; G = np.stack([a_ - w * .003 - N * .004, a_ + N * .008, b_ + N * .008, b_ + w * .003 - N * .004], 1); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; F = np.array([f for i in range(n - 1) for j in range(3) for f in ((i * 4 + j, i * 4 + j + 1, i * 4 + j + 5), (i * 4 + j, i * 4 + j + 5, i * 4 + j + 4))]); X = G.reshape(-1, 3); g = np.cross(X[F[0, 1]] - X[F[0, 0]], X[F[0, 2]] - X[F[0, 0]]); F = F if g @ (N[0] - w[0]) > 0 else F[:, ::-1]; Z.metti('opaco', X, F, (.33, .21, .14), uv('stoffa', np.tile([.40, .46, .54, .60], n), np.repeat(L_ * 1.6, 4)), None, JW, 'stoffa')
    c.primo, c.capo = True, False
@pezzo('predona', 'acc_sciarpa')
def _(Z, c):   # Nerina: una sciarpa color prugna annodata dietro la nuca, due code lunghe che volano
    k = c.osso['collo']; A = [su_pelle(c, (0, k[1] + .015, k[2]), (np.sin(a), 0, np.cos(a)), .3) for a in np.linspace(0, 2 * np.pi, q(16, 11, 7), endpoint=False)]; tubo(Z, 'opaco', [x + no * .016 + SU * (.012 * np.sin(i * 1.9) - .02 * no[2]) for i, (x, no) in enumerate(A)], .030, q(8, 6, 4), 'stoffa', (.20, .045, .115), .02, None, True, gira=.02)
    p, no = su_pelle(c, (0, k[1], k[2]), (0, 0, -1), .3); p = p + no * .035; g = caso(4)
    X, F = ico(q(1, 1, 0)); Z.metti('opaco', p + X * V(.040, .034, .030), F, (.18, .04, .10), uv('stoffa', X[:, 0], X[:, 1]), None, 'collo', 'stoffa')
    for s_, L in ((-1, .56), (1, .44)):
        d = unita(V(s_ * .16, -1, -.12)); w = V(1, 0, 0); n = 5; lega = c.moto('collo', [f'sc{"ab"[s_ > 0]}{i}' for i in range(n)], [p + d * L * i / n for i in range(n + 1)], raggio=.022, attrito=.90, aria=2.2, rigido=.05, piega=.62, dietro=('torace', float(p[2]) - .012), stendi=True, trav=[1., 0., 0.], sfere=[('torace', .150), ('dorso', .140), ('lombi', .13)])      # sempre dietro le spalle: passava davanti alla maschera
        telo(Z, lambda u, v: p + d * L * v + w * (u - .5) * (.055 + .075 * v) + V(0, 0, -.012 * np.sin(v * 9 + s_)), q(5, 4, 2), q(17, 11, 6), lambda u, v: lin((.46, .20, .34)) * (1.15 - .45 * v), lambda u, v: v > .93 + .06 * np.sin(u * 17 + s_), lega, fitto=.02, pulita=True)
@pezzo('predone', 'acc_manto')
def _(Z, c):   # Ramiro Cenere: un mantello grigio cenere, mangiato dal fuoco in fondo, che lo fa riconoscere da lontano
    k = c.osso['collo']      # la sciarpa strappata sopra è nel guardaroba
    p = V(0, k[1] - .02, su_pelle(c, (0, k[1] - .10, k[2]), (0, 0, -1), .4)[0][2] - .060); L = .98; d = unita(V(0, -1, -.10)); n = 5; g = caso(8); fr = g.uniform(0, .16, 40)
    larga = lambda u, v: V((u - .5) * 2 * (.17 + .11 * min(v * 2.2, 1) + .04 * v), -.06 * (2 * u - 1) ** 2 * (1 - v), .055 * (2 * u - 1) ** 2 * (1 - v) ** 2); COL = 5; RI = 7
    nomi_ = [f'manto{a}{i}' for a in range(COL) for i in range(RI)]      # stoffa vera: un telo di punti calcolato in moto.py; qui cinque file di ossa affiancate lo portano nel gioco
    if nomi_[0] not in c.ix:
        rete = [[(p + d * L * j / RI + larga(i / 8, j / RI)).tolist() for j in range(RI + 1)] for i in range(9)]; colonne = [0, 2, 4, 6, 8]
        for k_, o_ in enumerate(nomi_): c.ix[o_] = len(c.ossa) + len(c.nuove); c.nuove.append(o_); c.osso[o_] = np.array(rete[colonne[k_ // RI]][k_ % RI])
        c.gruppi.append(dict(tipo='stoffa', padre='torace', ossa=nomi_, punti=rete[0], rete=rete, colonne=colonne, capsule=[('bacino', 'lombi', .165, True), ('lombi', 'torace', .160, True), ('torace', 'collo', .125, True), (('torace', (-.150, 1.41, -.012)), ('torace', (.150, 1.41, -.012)), .118, True), (('bacino', (.150, .98, -.055)), ('bacino', (.150, .92, -.055)), .088, True)] + [x for l in ('_s', '_d') for x in (('femore' + l, 'tibia' + l, .112, True), ('tibia' + l, 'piede' + l, .085, True), ('omero' + l, 'avambraccio' + l, .070, False), ('avambraccio' + l, 'mano' + l, .055, False))]))
    def lega(P):      # ogni punto del disegno sta fra due file e fra due tratti
        n_ = len(P); nu, nv = q(17, 10, 6), q(14, 9, 6); u, v = np.tile(np.linspace(0, 1, nu), nv) * (COL - 1), np.repeat(np.linspace(0, 1, nv), nu) * RI; assert n_ == nu * nv
        a = np.minimum(u.astype(int), COL - 2); fu = gradino(0, 1, u - a) * .5 + (u - a) * .5; i = np.minimum(v.astype(int), RI - 1); f = v - i; o = np.clip(np.where(f < .5, i - 1, i + 1), 0, RI - 1); h = np.where(o == i, 0, np.abs(f - .5)); J = np.stack([c.ix[nomi_[0]] + x for x in (a * RI + i, a * RI + o, (a + 1) * RI + i, (a + 1) * RI + o)], 1); return J, np.stack([(1 - fu) * (1 - h), (1 - fu) * h, fu * (1 - h), fu * h], 1)
    nu_ = q(17, 10, 6); strappo = np.where(np.arange(nu_) % 2, g.uniform(.10, .26, nu_), g.uniform(0, .07, nu_)); strappo[[0, -1]] = .12      # l'orlo bruciato finisce a punte, non a gradini
    def pt(u, v): x = (u - .5) * 2; w = .17 + .11 * min(v * 2.2, 1) + .04 * v; return p + d * L * v * (1 - strappo[int(round(u * (len(strappo) - 1)))] * gradino(.55, 1, v)) + V(x * w, -.06 * x * x * (1 - v), .055 * x * x * (1 - v) ** 2 - .030 * np.sin(x * 9.8 + v * 1.2 + .5) * (.35 + .9 * v))
    def tin(u, v): x = v + .10 * np.sin(u * 19); s = gradino(.74, .93, x); return lin((.46, .435, .41)) * 1.1 * (1 - .92 * s) * (.62 + .72 * RUM.nuvole(V(u * 7, v * 11, 2)[None], 4)[0])
    telo(Z, pt, nu_, q(14, 9, 6), tin, None, lega, fitto=.02, pulita=True)
@pezzo('predone', 'acc_spadone')
def _(Z, c):   # lo spadone di Varro: largo, sbeccato, con l'anello
    o = impugna(c, 'arma', 'arma_v', 1.16); elsa(Z, o, 'arma_v', .095, 'ferro', sotto=-.20, sopra=.085); L_ = [(.090, 0, .036), (.13, 0, .050), (.38, .003, .054), (.63, .006, .058), (.88, .009, .062), (1.02, .011, .064), (1.10, .024, .046), (1.16, .046, .003)]; lama_(Z, L_, .0165, 'arma_v', o, taglio=.62, tono=.80, segni=[(.14, .92, -.16, -.16, .0050, (.13, .14, .16))] + ([(.24, .33, .10, .38, .0011, (.95, 1., 1.06)), (.42, .47, -.62, -.40, .0010, (.85, .90, .96)), (.55, .68, .30, .08, .0012, (.95, 1., 1.06)), (.74, .78, -.70, -.44, .0010, (.85, .90, .96)), (.80, .90, .42, .20, .0010, (.90, .95, 1.))] if LIV == 0 else []) if LIV < 2 else ())      # acciaio pieno: dorso spesso, faccia scura, fascia arrotata chiara e dritta
    tubo(Z, 'metallo', [o - SU * .245 + V(0, np.cos(a), np.sin(a)) * .030 for a in np.linspace(0, 6.28, q(12, 8, 6), endpoint=False)], .006, q(5, 4, 3), 'ferro', (.9, .9, .9), 5, 'arma_v', True)
@pezzo('predone', 'acc_sciabola')
def _(Z, c): o = impugna(c, 'arma', 'arma_s', .86); elsa(Z, o, 'arma_s', .058, 'bronzo'); x = np.linspace(0, 1, 11); lama_(Z, [(.085 + .77 * t, -.055 * np.sin(np.pi * t * .5) ** 2 * 1.6 + .02 * t, .0185 + .013 * np.sin(np.pi * min(t * 1.15, 1)) if t < .97 else .001) for t in x], .0150, 'arma_s', o, taglio=.45, tono=1., segni=[(.13, .60, -.30, -.36, .0030, (.20, .21, .23))] if LIV == 0 else ()); telo(Z, lambda u, v: o - SU * (.125 + .17 * v) + AV * (u - .5) * .045 * (1 - .4 * v) + LA * .012 * np.sin(v * 5), 3, q(5, 3, 2), lambda u, v: lin((.62, .14, .11)) * 1.3, None, 'arma_s')
@pezzo('predone', 'acc_lama_brace')
def _(Z, c):   # la lama di Ramiro: ferro nero uscito dalla forgia della Gola, crepe ancora accese
    o = impugna(c, 'arma', 'arma_b', 1.06); elsa(Z, o, 'arma_b', .080, 'bronzo', sotto=-.17, sopra=.085); ferro(Z, [(.095, 0, .026), (.16, 0, .040), (.45, 0, .038), (.72, 0, .046), (.90, 0, .042), (1.06, 0, .001)], .0085, 'ferro', 'arma_b', o, (.32, .29, .28), filo=2.); g = caso(7)
    for s_ in (-1, 1):
        x = 0.; L = .13
        while L < .92: e = g.uniform(.10, .18); y = np.clip(x + g.normal(0, .016), -.020, .020); a, b = o + SU * L + AV * x, o + SU * (L + e) + AV * y; tubo(Z, 'piano', [a + LA * s_ * .0088, (a + b) / 2 + AV * g.normal(0, .005) + LA * s_ * .0092, b + LA * s_ * .0086], [.0035, .0060, .0030], 3, 'pietra', (1., .22, .02), 1, 'arma_b', ombra=0); x = y; L += e * .93
@pezzo('predone', 'acc_fuoco')
def _(Z, c):   # pignatta di brace appesa a una catena: la fa girare e la lancia
    p = c.osso['arma']; lega = c.moto('arma', ['cat1', 'cat2', 'cat3', 'cat4'], [p, p - SU * .10, p - SU * .20, p - SU * .30, p - SU * .47], raggio=[.02, .02, .02, .03, .08], attrito=.90, sfere=[('femore_d', .10), ('tibia_d', .08), ('bacino', .15)])
    for i in range(q(7, 6, 0)): ce = p - SU * (.04 * i * (8 / q(7, 6, 1))); u, v = (LA, SU) if i % 2 else (AV, SU); tubo(Z, 'metallo', [ce + u * np.cos(a) * .011 + v * np.sin(a) * .024 for a in np.linspace(0, 6.28, q(8, 6, 5), endpoint=False)], .0042, q(4, 3, 3), 'ferro', (.8, .8, .8), 5, lega, True)
    if LIV == 2: tubo(Z, 'metallo', [p, p - SU * .30], .010, 3, 'ferro', (.7, .7, .7), 5, lega)
    b = p - SU * .47; tubo(Z, 'opaco', [b, b + SU * .015, b + SU * .06, b + SU * .11, b + SU * .145, b + SU * .160], [.030, .058, .082, .078, .052, .060], q(9, 7, 5), 'pietra', (.60, .34, .24), 2, lega, seme=5)
    for a in (0, 2.09, 4.19): r = V(np.cos(a), 0, np.sin(a)); tubo(Z, 'metallo', [b + SU * .15 + r * .055, p - SU * .30], .0035, 3, 'ferro', (.7, .7, .7), 5, lega)
    f_ = b + SU * .13; fiamma_viva(Z, f_, .22, .052, c.moto('cat4', ['brace1', 'brace2'], [f_, f_ + SU * .09, f_ + SU * .19], raggio=.02, attrito=.90, aria=.9, peso=-1.5))
@pezzo('bruto', 'acc_mazza')
def _(Z, c):   # mazza ricavata da un tronco, cerchiata di ferro, chiodi grossi
    o = impugna(c, 'arma', 'arma_m', 1.10); tubo(Z, 'opaco', [o + SU * x for x in (-.18, -.155, 0, .15, .50, .78, .98, 1.08, 1.11)], [.013, .0170, .0165, .0165, .050, .082, .100, .092, .040], q(11, 7, 5), 'legno', (.72, .56, .44), 2, 'arma_m', seme=7); fascia_(Z, o, -.145, .14, .0208, 'arma_m', giri=4 / .285); g = caso(3)
    for x, r in ((.62, .072), (.84, .094), (1.00, .104)): tubo(Z, 'metallo', [o + SU * (x - .022), o + SU * (x + .022)], r, q(12, 8, 5), 'ferro', (.85, .82, .80), 3, 'arma_m')
    for i in range(q(12, 8, 4)): a = i * 2.4; x = (.72, .92)[i % 2]; r = V(np.cos(a), 0, np.sin(a)); b = o + SU * x + r * (.056 if x < .8 else .070); tubo(Z, 'metallo', [b, b + r * .042, b + r * .084], [.018, .015, .001], q(5, 4, 3), 'ferro', (1, 1, 1), 5, 'arma_m')
@pezzo('gobbo', 'acc_martello')
def _(Z, c):   # il martello del Gobbo: un'incudine su un palo
    o = impugna(c, 'arma', 'arma_g', 1.08); manico(Z, o, -.36, 1.02, .0175, 'arma_g', seme=4, storto=.003); fascia_(Z, o, -.14, .14, .0208, 'arma_g', giri=4 / .28); h = o + SU * .96
    for x0, x1, r0, r1 in ((-.20, -.15, .088, .096), (-.15, .15, .080, .080), (.15, .20, .096, .088)):
        P = np.array([h + AV * x + SU * a * r + LA * b * r for x, r in ((x0, r0), (x1, r1)) for a, b in ((-1, -.85), (-.85, -1), (.85, -1), (1, -.85), (1, .85), (.85, 1), (-.85, 1), (-1, .85))]); F = [f for j in range(8) for f in ((j, (j + 1) % 8, 8 + (j + 1) % 8), (j, 8 + (j + 1) % 8, 8 + j))] + [(0, j + 1, j) for j in range(1, 7)] + [(8, 8 + j, 9 + j) for j in range(1, 7)]; F = np.array(F); ce = P.mean(0); nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); g_ = (nn * (P[F].mean(1) - ce)).sum(1) < 0; F[g_] = F[g_][:, ::-1]; k = P[F].reshape(-1, 3) - h; Z.metti('metallo', k + h, np.arange(len(k)).reshape(-1, 3), (.85, .82, .80), uv('ferro', k[:, 2] * 3 + k[:, 0], k[:, 1] * 3 + k[:, 0]), None, 'arma_g', 'ferro', piatto=True)
    for x in (-.045, .045): tubo(Z, 'opaco', [h + AV * x + V(np.cos(a) * .088, np.sin(a) * .088, 0) for a in np.linspace(0, 6.28, q(12, 8, 6), endpoint=False)], .010, q(5, 4, 3), 'corda', (.60, .46, .34), 14, 'arma_g', True)
macchia = lambda X, t: np.array(t) * (.62 + .60 * RUM.nuvole(np.array(X) * 2.2 + 7, 3)[:, None])
@pezzo('bruto', 'acc_femore')
def _(Z, c):   # Spaccaossa picchia con il femore di una bestia della Gola
    o = impugna(c, 'arma', 'arma_o', 1.10); osso = (.62, .52, .37); osso_ = (1.12, .94, .68); tubo(Z, 'opaco', [o + SU * x + AV * .03 * np.sin(x * 2.6) for x in (-.20, -.14, .10, .45, .75, .92, 1.00)], [.022, .028, .0175, .040, .050, .070, .066], q(10, 7, 5), 'pietra', osso_, 1.6, 'arma_o', gira=1., seme=3); fascia_(Z, o, -.10, .13, .0210, 'arma_o', giri=4 / .23)
    for z, y, r in ((-.062, 1.02, .082), (.078, 1.00, .092)): X, F = ico(q(2, 1, 0)); Z.metti('opaco', o + SU * y + AV * (z + .02) + X * V(.080, r, .076) * (1 + .10 * (RUM.nuvole(X * 2 + z * 40, 2) - .5)[:, None]), F, macchia(X, osso_), uv('pietra', X[:, 0] * .5 + .5, X[:, 1] * .5 + X[:, 2] * .3 + .5), None, 'arma_o', 'pietra')
    for x in (.70, .80): tubo(Z, 'metallo', [o + SU * (x - .016) + AV * .028, o + SU * (x + .016) + AV * .026], .062, q(11, 7, 5), 'ferro', (.8, .78, .76), 3, 'arma_o')
@pezzo('bruto', 'acc_ossa')
def _(Z, c):   # Spaccaossa si veste di quello che spezza: zanne e costole sulle spalle, un teschio di lupo e ossa alla cintura
    os_ = (.74, .62, .44); g = caso(12)
    for s_, l in ((1, '_s'), (-1, '_d')):
        om = c.osso['omero' + l]; ij = [c.ix['clavicola' + l], c.ix['omero' + l], 0, 0]; an = lambda P: (np.tile(ij, (len(P), 1)), np.tile([.45, .55, 0., 0.], (len(P), 1)))      # si muovono con lo spallaccio
        for i, (x, h, z) in enumerate(((.020, .112, -.062), (.040, .140, .0), (.026, .105, .060))):      # nascono sotto la lastra e si piegano in fuori, ognuna storta a modo suo
            d = unita(V(s_ * (.70 + .10 * i), .74, z * 5.5)); b = om + V(s_ * x, .035, z * .85); k = unita(V(-s_ * .5, 1, -z * 3))
            tubo(Z, 'opaco', [b, b + d * h * .42, b + d * h * .74 + k * .006, b + d * h * .94 + k * .022, b + d * h + k * .038], [.037, .032, .0235, .0125, .0010], q(8, 6, 4), 'pietra', (1.10, .92, .66), 2.2, an, gira=1., seme=3 + i)
    y = c.osso['bacino'][1] + .055; z0 = c.osso['bacino'][2]; no = V(0, 0, 1); p, no = su_pelle(c, (.0, y, z0), (.42, 0, 1)); o = p + no * .020 - SU * .055; w = unita(np.cross(SU, no))
    X, F = ico(q(2, 1, 1)); v = X * V(.056, .050, .040); mu = np.clip(-X[:, 1], 0, 1); T = o + w * v[:, :1] * (1 - .42 * mu[:, None]) + SU * (v[:, 1:2] - .055 * mu[:, None] ** 1.4) + no * v[:, 2:]; Z.metti('opaco', T, F, macchia(X, os_), uv('stoffa', X[:, 0] * .006 + .5, X[:, 1] * .006 + .5), None, 'bacino', 'stoffa')
    for s_ in (-1, 1):
        X, F = ico(q(1, 1, 0)); Z.metti('opaco', o + w * (s_ * .023) + SU * .004 + no * .031 + (w * X[:, :1] * .0145 + SU * X[:, 1:2] * .0125 + no * X[:, 2:] * .010), F, (.035, .028, .022), None, None, 'bacino')
        for k in range(q(3, 2, 0)): b = o - SU * (.088 + .004 * k) + w * s_ * (.008 + .009 * k) + no * .020; tubo(Z, 'opaco', [b, b - SU * .022], [.0055, .0008], q(5, 4, 3), 'stoffa', os_, .012, 'bacino', gira=.012)
    tubo(Z, 'opaco', [o + SU * .045 - no * .01, o + SU * .062 + no * .010, o + SU * .075 - no * .012], .007, q(5, 4, 3), 'corda', (.40, .28, .20), 12, 'bacino')
    for a, L in ((-.62, .20), (-.95, .16), (1.05, .18)):
        p, no = su_pelle(c, (0, y, z0), (np.sin(a), 0, np.cos(a))); b = p + no * .020; e = b - SU * L + no * .012; tubo(Z, 'opaco', [b + SU * .03, b - SU * .03], .0055, q(5, 4, 3), 'corda', (.40, .28, .20), 12, 'bacino'); tubo(Z, 'opaco', [b - SU * .02, b - SU * .035, b - SU * .055, (b + e) / 2 - SU * .01, e + SU * .030, e + SU * .012, e], [.010, .019, .0115, .0095, .0120, .021, .009], q(8, 6, 4), 'stoffa', os_, .012, 'bacino', gira=.012, seme=int(L * 100))
def sfregio_(Z, c, volto, tratti, largo, scuro=(.62, .36, .32)):
    """Cicatrice vera sulla pelle di quel volto: un cordone sottile e lucido, più chiaro in cresta, arrossato ai lati. tratti: [(x, su, x, su)…] dalla testa."""
    v = c.volti[volto]; k = c.osso['testa']
    for x0, y0, x1, y1 in tratti:
        n, m = q(15, 9, 5), 5; d = unita(V(x1 - x0, y1 - y0, 0)); l = V(-d[1], d[0], 0); P_ = [[(k + V(x0, y0, -.02) + (V(x1 - x0, y1 - y0, 0)) * t + l * (largo * (j - 2) / 2 * (.35 + .65 * np.sin(np.pi * t) ** .6) + .0016 * np.sin(t * 9)), (0, 0, 1), .30) for j in range(m)] for t in np.linspace(0, 1, n)]
        rilievo(Z, v, P_, lambda i, j, p: .0008 + (.0011 if j == 2 else .0004 if j in (1, 3) else 0) * np.sin(np.pi * i / (n - 1)), mat='pelle', tinta=lambda p, h: np.array((1.10, .92, .88)) if h > .0014 else np.array(scuro) * 1.25 if h > .0009 else np.array((.92, .78, .74)))
@pezzo('predone', 'acc_cicatrice_torcia')
def _(Z, c): sfregio_(Z, c, 'acc_volto_b', [(.052, .050, .022, -.004), (.046, .020, .036, .036)], .0075)
@pezzo('predone', 'acc_cicatrice_ramiro')
def _(Z, c): sfregio_(Z, c, 'acc_volto_g', [(-.026, .118, -.040, .085), (-.041, .066, -.050, .010)], .0090)
def sfuma(Z, c, g, n, scuro=.42):   # ciuffi corti a cavallo del bordo della giubba: il nero non finisce a calotta
    for i in range(n):
        z, f = g.uniform(-.20, .58), g.choice([-1, 1]) * np.clip(g.normal(.46, .17), .12, 1.05); p, no = c.giro(z, f); d = V(np.sin(f) * .55, -.55 * abs(f), -.75); m = c.manto(p); e = gradino(.95, .30, abs(f)) * g.uniform(.3, 1); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * g.uniform(.12, .30), .095 * g.uniform(.6, 1.35), .22 * q(1, 1.6, 2.6), m * (1 - (1 - scuro) * e) * .8, m * (1 - .75 * (1 - scuro) * e), g, .12)
def fodera(Z, c, a, b, da, a_, nu, nf, alto, tinta):   # rifa' la pelle attorno a una zampa, un filo piu' in fuori, con un altro colore
    A, B = c.osso[a], c.osso[b]; rilievo(Z, c, [[(A * (1 - u) + B * u, V(np.sin(f), 0, np.cos(f)), .13) for f in np.linspace(0, 2 * np.pi, nf)] for u in np.linspace(da, a_, nu)], lambda i, j, p: alto, tinta=tinta, mat='opaco', riq='pietra', uvk=11.)
@pezzo('iena', 'acc_giubba')
def _(Z, c):   # la giubba: peli duri e radi dalla nuca alle reni, ognuno per conto suo
    sfuma(Z, c, caso(51), q(250, 80, 18))
    cresta(Z, c, -.16, .60, q(170, 72, 26), .105, None, None, 31, .19, .17, .85, lambda t: .45 + .75 * np.sin(np.pi * min(t * .9 + .08, 1)), muta=(.50, 1.35)); cresta(Z, c, -.05, .57, q(60, 24, 9), .150, None, None, 32, .12, .10, .60, lambda t: .5 + .6 * np.sin(np.pi * t), muta=(.40, 1.9))
@pezzo('iena', 'acc_tizzoni')
def _(Z, c):   # Morso di Brace ha dormito nella Gola: la giubba cova, sul dorso crepe di carbone acceso
    g = caso(12); nero = V(.010, .008, .008); k = dict(mat='pelo', meta=V(.075, .014, .006)); sfuma(Z, c, caso(52), q(200, 60, 14), .3)
    if LIV: cresta(Z, c, -.02, .52, q(0, 9, 6), .235, nero, V(1., .32, .035), 44, q(.1, .13, .17), .05, .60, lambda t: .75 + .35 * np.sin(np.pi * t), mat='pelo', meta=V(.55, .11, .012))   # le punte accese che si leggono anche da lontano
    cresta(Z, c, -.18, .60, q(170, 70, 30), .165, nero, q(V(1., .30, .035), V(.80, .16, .018), V(.42, .065, .010)), 41, .12, .16, .72, lambda t: .45 + .8 * np.sin(np.pi * min(t * .85 + .1, 1)), **k)
    for i in range(q(22, 12, 5)):
        z, f = g.uniform(-.28, .34), g.choice([-1, 1]) * g.uniform(.30, 1.15); p, no = c.giro(z, f); r = g.uniform(.014, .030); sasso(Z, p + no * .004, no, V(g.normal(), 0, g.normal()), (r, r * .8, r * .9), 90 + i, 0, 0, (.13, .11, .10)); u = unita(np.cross(no, g.normal(size=3))); tubo(Z, 'piano', [p + no * r * .55 - u * r * .85, p + no * r * .95 + np.cross(no, u) * r * .15, p + no * r * .55 + u * r * .85], [.0015, r * .26, .0015], 3, 'pietra', (1., .20, .018), 1, p)
    for i in range(q(120, 40, 10)): z, f = g.uniform(-.34, .42), g.normal(0, .85); p, no = c.giro(z, f); d = V(np.sin(f) * .3, -.3 * abs(f), -.9); e = g.uniform(0, 1) ** 3; ciocca(Z, p, no, unita(d - no * (d @ no)) + no * .2, .060 * g.uniform(.6, 1.2), .2 * q(1, 1.8, 2.8), nero, nero + V(.62, .11, .012) * e, g, .12, 'pelo', meta=nero + V(.12, .014, .003) * e)
@pezzo('iena', 'acc_ossicini')
def _(Z, c):   # la Ridente porta al collo quello che resta dei pasti: un laccio con ossa e denti che ballano
    c.tronco = True; n = q(30, 16, 8); A = [c.giro(.36 + .03 * np.cos(f), f) for f in np.linspace(0, 2 * np.pi, n, endpoint=False)]; tubo(Z, 'opaco', [p + no * .013 for p, no in A], .0200, q(6, 5, 3), 'corda', (.75, .55, .42), 14, None, True); g = caso(6)
    for i, f in enumerate((2.2, 2.65, 3.14, -2.65, -2.2)):
        p, no = c.giro(.36 + .03 * np.cos(f), f); p = p + no * .032; L = (.165, .195, .240, .190, .160)[i]; j, w_ = c.pesi(p); lega = c.moto(c.ossa[j[w_.argmax()]], [f'osso{i}'], [p, p - V(0, L, 0)], raggio=.012, attrito=.95, aria=.8, sfere=[('torace', .15), ('collo1', .12), ('collo2', .11)]); col = (1.05, .98, .84)
        if i % 2: tubo(Z, 'umido', [p + V(0, .004, 0), p - V(0, L * .45, 0), p - V(0, L, -.012)], [.019, .025, .0020], q(8, 6, 4), 'stoffa', col, .3, lega)   # dente
        else: tubo(Z, 'opaco', [p + V(0, .008, 0), p - V(0, .010, 0), p - V(0, .040, 0), p - V(0, L - .040, 0), p - V(0, L - .010, 0), p - V(0, L + .010, 0)], [.012, .029, .0155, .0145, .030, .012], q(8, 6, 4), 'stoffa', col, .3, lega)   # osso
    bordo(Z, c, [(*A[i], V(0, 0, 1 if i % 2 else -1)) for i in range(0, n)] if LIV < 2 else [], .045, g, .4)
@pezzo('iena', 'acc_ghigno')
def _(Z, c):   # il ghigno: una riga chiara che parte dal naso, segue la bocca e sale sulla guancia fin sotto l'occhio
    g = caso(61); b = c.osso['testa']; c.limita(('testa', 'mandibola', 'labbro', 'grugno', 'piega')); osso_ = V(.86, .78, .60)
    for s_ in (-1, 1):
        for i in range(q(200, 80, 26)):
            t = g.uniform(0, 1); s = g.normal(0, 1); o = b + V(0, np.interp(t, (0, .5, .8, 1), (-.050, -.036, -.014, .026)) + s * .0125, np.interp(t, (0, .5, 1), (.205, .100, .030))); p, no = c.raggio(o, V(s_, -.10 + .15 * t, .10), .3); d = V(s_ * .2, .35 * t - .15, -1); m = c.manto(p); e = (1 - .85 * gradino(.35, 1.6, abs(s))) * gradino(0, .12, t) * (1 - .5 * gradino(.85, 1, t)); ciocca(Z, p + no * .001, no, unita(d - no * (d @ no)) + no * .05, .040 * g.uniform(.7, 1.3) * q(1, 1.25, 1.7), .34 * q(1, 1.7, 2.6), m * (1 - e) + osso_ * .42 * e, m * (1 - e) + osso_ * g.uniform(.55, .95) * e, g, .05)
@pezzo('iena', 'acc_bruciata')
def _(Z, c):   # quella delle Braci cammina sulla lava spenta: zampe e punta della coda di carbone, qualche crepa che cova ancora
    g = caso(71); carbone = V(.030, .024, .022); cotto = V(.30, .062, .010)
    for a, b, da, a_ in (('avambraccio', 'mano', .18, 1.06), ('tibia', 'piede', .35, 1.06), ('mano', 'ditaA', -.12, 1.0), ('piede', 'ditaP', -.12, 1.0)):
        for s_ in ('_s', '_d'):
            if a + s_ not in c.osso or b + s_ not in c.osso: continue
            fodera(Z, c, a + s_, b + s_, da, a_, q(6, 5, 4), q(9, 7, 6), .0045, lambda p, h: V(.13, .11, .105) * (.8 + .5 * RUM.nuvole((p * 40)[None], 2)[0])); A, B = c.osso[a + s_], c.osso[b + s_]
            for i in range(q(22, 10, 4) if da > 0 else 0):   # il pelo cotto che risale: la bruciatura sfuma nel mantello
                f = g.uniform(0, 6.283); u = da + g.normal(0, .10); p, no = c.raggio(A * (1 - u) + B * u, V(np.sin(f), 0, np.cos(f)), .13); m = c.manto(p); d = V(0, 1 if i % 2 else -1, 0); ciocca(Z, p, no, unita(d - no * (d @ no)) + no * .10, .055 * g.uniform(.6, 1.3), .24 * q(1, 1.7, 2.6), carbone, carbone if i % 2 else m * .35, g, .05)
            for i in range(q(3, 3, 2)):   # crepe che covano: poche ma larghe, si leggono da lontano
                f = g.uniform(0, 6.283); T = []
                for u in np.linspace(.15, .85, q(4, 4, 3)): p, no = c.raggio(A * (1 - u) + B * u, V(np.sin(f), 0, np.cos(f)), .13); T.append(p + no * .0052); f += g.normal(0, .5)
                tubo(Z, 'piano', T, np.interp(np.linspace(0, 1, len(T)), (0, .5, 1), (.0008, q(.0056, .0075, .0130), .0008)), 3, 'pietra', V(.78, .150, .016), 1)
    e = [x for x in ('coda5', 'coda3') if x in c.osso]
    if len(e) > 1:
        F, D = c.osso[e[0]], c.osso[e[1]]; ax = unita(F - D)
        for i in range(q(84, 40, 16)): u = g.uniform(-.2, 1.); f = g.uniform(0, 6.283); w = unita(np.cross(ax, V(1, 0, 0))); v = np.cross(ax, w); di = w * np.cos(f) + v * np.sin(f); p, no = c.raggio(D + (F - D) * u, di, .10); k = g.uniform(0, 1) ** 2; ciocca(Z, p, no, ax + no * .35, .085 * g.uniform(.7, 1.3), .20 * q(1, 1.7, 2.8), carbone * .5, carbone * (1 - k) + V(.80, .17, .02) * k * gradino(.35, .95, u), g, .1, meta=carbone)
@pezzo('iena', 'acc_cenere')
def _(Z, c):   # la Cinerea si rotola nella cenere: pelo impastato di grigio chiaro su schiena e fianchi
    g = caso(21)
    for i in range(q(300, 96, 24)): z, f = g.uniform(-.40, .44), np.clip(g.normal(0, .8), -1.9, 1.9); p, no = c.giro(z, f); d = V(np.sin(f) * .3, -.3 * abs(f), -.9); m = c.manto(p); e = g.uniform(.15, 1) * gradino(2., .6, abs(f)); ce = V(.36, .355, .35); ciocca(Z, p + no * .001, no, unita(d - no * (d @ no)) + no * .12, .070 * g.uniform(.6, 1.25), .22 * q(1, 1.9, 3.), m * .55, m * (1 - e) + ce * e, g, .12, meta=m * (1 - .5 * e) + ce * .45 * e)
@pezzo('scheletro', 'acc_pala')
def _(Z, c):
    c.moto('mano_d', ['arma_p'], [PALMO, PALMO + PUNTA * 0.97], raggio=.03, attrito=.97, rigido=1., cede=True)
    asta(Z, -.52, .62, .0165, 'legno', (.95, .88, .78), 'arma_p'); d, w = PUNTA, V(1, 0, 0); e = PALMO - PUNTA * .52; tubo(Z, 'opaco', [e - w * .075, e + V(0, .006, 0), e + w * .075], [.0165, .018, .0165], q(8, 5, 4), 'legno', (.9, .82, .72), 4, 'arma_p', seme=4)
    tubo(Z, 'metallo', [PALMO + d * .46, PALMO + d * .56, PALMO + d * .66], [.0215, .0235, .020], q(9, 6, 4), 'ferro', (.9, .9, .9), 4, 'arma_p'); lama(Z, [(.62, .030), (.645, .098), (.66, .118), (.76, .124), (.86, .112), (.93, .078), (.975, .020)][::q(1, 1, 2)], .0085, 'ferro', 'metallo', 'arma_p', w, .16)
    g = caso(2); 
    for i in range(q(7, 4, 0)): p = PALMO + d * g.uniform(.70, .90) + w * g.uniform(-.07, .07) + np.cross(d, w) * .012; sasso(Z, p, np.cross(d, w), d, (.030, .016, .026), 80 + i, 0, 0, (.62, .50, .38), ancora='arma_p')   # terra attaccata
@pezzo('scheletro', 'acc_lancia')
def _(Z, c):   # impugnata un palmo piu' avanti del mezzo: l'Ossuto sta curvo e la punta non deve entrare in terra
    c.moto('mano_d', ['arma_l'], [PALMO, PALMO + PUNTA * 1.3], raggio=.03, attrito=.97, rigido=1., cede=True)
    asta(Z, -1.15, .96, .0150, 'legno', (.80, .62, .52), 'arma_l', n=11, storto=.004); lama(Z, [(.90, .017), (.97, .020), (1.005, .062), (1.05, .050), (1.22, .030), (1.35, .003)], .0095, 'bronzo', 'metallo', 'arma_l'); lama(Z, [(.965, .100), (.990, .104), (1.005, .040)], .007, 'bronzo', 'metallo', 'arma_l')
    tubo(Z, 'opaco', [PALMO + PUNTA * x for x in (.80, .83, .92, .94)], [.018, .023, .023, .019], q(8, 5, 4), 'corda', (.70, .26, .18), 22, 'arma_l'); lama(Z, [(-1.15, .014), (-1.2, .012), (-1.26, .002)], .010, 'bronzo', 'metallo', 'arma_l')
    g = caso(6)
    for i in range(q(9, 5, 3)): a = i * 2 * np.pi / q(9, 5, 3); u = V(1, 0, 0); v = np.cross(PUNTA, u); r = u * np.cos(a) + v * np.sin(a); b = PALMO + PUNTA * .86 + r * .020; L = g.uniform(.13, .20); telo(Z, lambda s_, t: b + r * .035 * np.sin(t * 2.6) + V(0, -L * t, 0) - PUNTA * .06 * t + np.cross(r, V(0, 1, 0)) * (s_ - .5) * .022 * (1 - .5 * t), 2, q(4, 3, 2), lambda s_, t: lin((.60, .11, .08)) * (.7 + .6 * t) * 1.3, None, 'arma_l')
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
    b = V(.035, 1.12, -.185); d = unita(V(-.03, 1, -.075)); A = lambda t: b + d * t; w = unita(V(1, .04, -.10)); c.moto('torace', ['asta'], [A(0), A(1.50)], raggio=.03, attrito=.985, rigido=1., cede=True, stendi=True, trav=w); H, W_ = .98, .33; n = unita(np.cross(w, d)); n = n if n[2] < 0 else -n; lega = c.moto('asta', ['telo1', 'telo2', 'telo3', 'telo4'], [A(1.385) + n * .02 - V(0, H * k / 4, 0) for k in range(5)], raggio=.022, attrito=.95, aria=2.2, stendi=True, trav=w, sfere=[('testa', .13), ('collo', .09), ('torace', .14)]); tubo(Z, 'opaco', [A(x) for x in np.linspace(-.22, 1.52, q(9, 5, 2))], .0165, q(8, 5, 4), 'legno', (.75, .62, .52), 2, 'asta', seme=2); w = unita(V(1, .04, -.10)); tubo(Z, 'opaco', [A(1.40) - w * .36, A(1.40) + V(0, .012, 0), A(1.40) + w * .36], [.012, .0145, .012], q(7, 5, 3), 'legno', (.7, .58, .5), 3, 'asta', seme=6)
    for h in ((0.0, .30) if LIV < 2 else ()): tubo(Z, 'opaco', [A(h) + (V(np.sin(a) * .030, 0, np.cos(a) * .030) + V(0, .006 * np.sin(a), .012)) for a in np.linspace(0, 6.283, 9)], .009, 5, 'corda', (.6, .5, .4), 14, 'torace')
    lama(Z, [(0, .016), (.03, .020), (.06, .050), (.10, .034), (.20, .002)], .010, 'bronzo', 'metallo', 'asta', w, 0, (1, 1, 1), A(1.52), d)
    for s_ in (-1, 1): X, F = ico(q(1, 0, 0)); Z.metti('metallo', A(1.40) + w * s_ * .37 + X * .021, F, (.9, .9, .9), uv('bronzo', X[:, 0], X[:, 1]), None, 'asta', 'bronzo')
    n = unita(np.cross(w, d)); n = n if n[2] < 0 else -n; g = caso(9); fr = g.uniform(.0, .20, 40)
    def pt(u, v): x = (u - .5) * 2; return A(1.385) + w * x * W_ * (1 - .05 * v) + V(0, -1, 0) * (v * H) + n * (.035 * np.sin(u * 7 + v * 3) * (.25 + v) + .05 * v + .03 * np.sin(v * 5))
    nu, nv = q(27, 15, 7), q(37, 19, 9)
    def sopra(u, v, h):   # un punto appoggiato sulla stoffa come la vede questo livello: il segno non si storce e non sprofonda
        a, b_ = min(int(u * (nu - 1)), nu - 2), min(int(v * (nv - 1)), nv - 2); x, y = u * (nu - 1) - a, v * (nv - 1) - b_; g_ = lambda i, k: pt((a + i) / (nu - 1), (b_ + k) / (nv - 1)); A_, B_, C_, D_ = g_(0, 0), g_(1, 0), g_(1, 1), g_(0, 1); return (A_ + (B_ - A_) * x + (C_ - B_) * y if x >= y else A_ + (C_ - D_) * x + (D_ - A_) * y) + n * h
    def tin(u, v):   # verde rame scolorito: piu' chiaro in alto dove ha preso il sole, terra in fondo
        t = RUM.nuvole(V(u * 5, v * 9, 1)[None], 3)[0]; col = np.array((.60, .72, .64)) * (1 - .6 * v) + np.array((.58, .60, .46)) * .6 * v; col = col * (.72 if abs(u - .5) > .455 or v < .03 else 1); return np.minimum(lin(col) * (.95 + .40 * t) * 1.08, 1)
    telo(Z, pt, nu, nv, tin, lambda u, v: v > .76 + fr[int(u * 13)] + .10 * np.sin(u * 23) or np.hypot((u - .11) / .04, (v - .66) / .05) < 1, lega, fitto=2., pulita=True)
    lu = .27; ottone = lin((.44, .39, .17)); verde = lin((.20, .36, .29))   # il segno dei Tumuli: la campana spezzata sopra il tumulo, ottone inverdito. Niente raggi ne' disco: il sole e' di Solenne
    for fa in (-1, 1):
        def striscia(giu_, su_, pezzi):
            P, F_ = [], []
            for x in pezzi:
                a, b_ = giu_(x), max(su_(x), giu_(x) + .001); m = q(6, 4, 3); P += [sopra(.5 + x * lu, .53 - (a + (b_ - a) * k / m), fa * q(.0035, .006, .010)) for k in range(m + 1)]
            m += 1
            for i in range(len(pezzi) - 1):
                for k in range(m - 1): a = i * m + k; F_ += [(a, a + m, a + m + 1), (a, a + m + 1, a + 1)]
            P = np.array(P); F_ = np.array(F_); nn = np.cross(P[F_[:, 1]] - P[F_[:, 0]], P[F_[:, 2]] - P[F_[:, 0]]).sum(0); F_ = F_ if nn @ n * fa > 0 else F_[:, ::-1]; m_ = np.clip(RUM.nuvole(P * 16, 3) * 1.6 - .3, 0, 1)[:, None]; Z.metti('opaco', P, F_, (ottone * (1 - m_) + verde * m_) * (.8 + .5 * RUM.nuvole(P * 40, 2))[:, None], PULITA((P[:, 0] - P[:, 0].min()) * 3, (P[:, 1] - P[:, 1].min()) * 3), None, lega, 'stoffa')
        cima = lambda x: np.interp(abs(x), (0, .22, .42, .54, .66, .80, 1), (.270, .264, .236, .180, .100, .050, .034)); rotta = lambda x: np.interp(x, (.08, .18, .22, .29, .34, .42), (0, .080, .155, .110, .050, 0))   # la crepa sale dall'orlo a denti
        X_ = sorted({*np.linspace(-1, 1, q(25, 17, 11)).round(4), .08, .18, .22, .29, .34, .42}); striscia(rotta, cima, X_); striscia(lambda x: -.034, lambda x: -.010, [x for x in np.linspace(-1.08, .04, q(9, 6, 3))]); striscia(lambda x: -.034, lambda x: -.010, [x for x in np.linspace(.50, 1.08, q(6, 4, 3))])
        striscia(lambda x: .282, lambda x: .282 + .040 * max(.05, 1 - (x / .17) ** 2) ** .5, list(np.linspace(-.17, .17, q(7, 5, 3)))); striscia(lambda x: -.150 + .062 * (1 - (x / 1.25) ** 2), lambda x: -.122 + .062 * (1 - (x / 1.25) ** 2), list(np.linspace(-1.25, 1.25, q(15, 9, 7))))
def imbraco(Z, c, b):
    """Cinghie di cuoio e un telaio di legno: si vede come porta quel peso."""
    c.primo = False; cuoio = (.42, .25, .16)
    def fascia(pt, chiuso=False, r=.0085): tubo(Z, 'opaco', pt, r, q(6, 5, 3), 'stoffa', cuoio, 4, 'torace', chiuso, ovale=2.4)
    for y in (1.30, 1.13):
        n = q(20, 12, 7); R = []
        for x in np.linspace(0, 2 * np.pi, n, endpoint=False): p, _ = c.raggio(V(0, y, -.03), V(np.sin(x), 0, np.cos(x)), .22); R.append(np.hypot(p[0], p[2] + .03))
        R = np.array(R); R = np.maximum(R, .5 * (np.roll(R, 1) + np.roll(R, -1))); fascia([V(np.sin(x) * (r_ + .010), y, -.03 + np.cos(x) * (r_ + .010)) for x, r_ in zip(np.linspace(0, 2 * np.pi, n, endpoint=False), R)], True)
    for s_ in (-1, 1): fascia(curva([V(s_ * .07, 1.12, -.19), V(s_ * .10, 1.36, -.17), V(s_ * .11, 1.475, -.05), V(s_ * .10, 1.42, .075), V(s_ * .07, 1.30, .125), V(s_ * .04, 1.13, .125)], q(14, 8, 5)), r=.010)
    for s_ in (-1, 1): tubo(Z, 'opaco', [V(s_ * .085, .98, -.195), V(s_ * .080, 1.22, -.205), V(s_ * .072, 1.44, -.195)], .0145, q(6, 4, 3), 'legno', (.62, .50, .42), 3, 'torace', seme=5 + s_)
    for y in (1.05, 1.22, 1.38): tubo(Z, 'opaco', [V(-.125, y, -.215), V(0, y + .004, -.222), V(.125, y, -.215)], .0125, q(6, 4, 3), 'legno', (.66, .54, .45), 3, 'torace', seme=int(y * 50))
    for x in (-.04, .05): tubo(Z, 'opaco', [V(x, 1.22, -.24), V(x + .09, 1.38, -.225)], .008, q(5, 4, 3), 'corda', (.8, .68, .5), 14, 'torace')
    c.primo = True
@pezzo('scheletro', 'acc_campana')
def _(Z, c):   # una campana di bronzo appesa a un palo storto legato alla schiena, e il battaglio in mano
    b = V(.10, 1.02, -.21); T = curva([b, b + V(.02, .34, -.11), b + V(.05, .70, -.24), b + V(.16, .93, -.31), b + V(.36, 1.03, -.31), b + V(.54, .98, -.27)], q(14, 8, 5)); g = caso(3); c.moto('torace', ['palo'], [b, T[-1]], raggio=.03, attrito=.985, rigido=1., cede=True, stendi=True, trav=(1, 0, 0)); c.moto('palo', ['campana'], [T[-1] + V(-.035, .03, -.012), T[-1] + V(-.035, -.36, -.012)], raggio=.19, attrito=.972, aria=.6, cono=.62, sfere=[('testa', .12), ('clavicola_s', .05)]); c.moto('mano_d', ['arma_m'], [PALMO, PALMO + PUNTA * .72], raggio=.06, attrito=.97, rigido=1., cede=True)
    tubo(Z, 'opaco', T, np.linspace(.034, .021, len(T)), q(9, 6, 4), 'legno', (.72, .60, .50), 2, 'palo', seme=8)
    imbraco(Z, c, b)
    for h in ((2, 5) if LIV == 0 else (1,) if LIV == 1 else ()): p = T[h]; tubo(Z, 'opaco', [p + V(np.sin(a) * .044, .010 * np.sin(2 * a), np.cos(a) * .044) for a in np.linspace(0, 2 * np.pi, 9)], .013, 5, 'corda', (.7, .6, .46), 12, 'torace')
    o = T[-1] + V(-.035, -.075, -.012); tubo(Z, 'opaco', [o + V(0, .10, 0) + V(np.sin(a) * .010, np.cos(a) * .045, 0) for a in np.linspace(0, 2 * np.pi, q(9, 6, 4), endpoint=False)], .010, q(6, 4, 3), 'corda', (.75, .2, .15), 12, 'campana', True)
    R = [(.0, .030), (.012, .050), (.030, .092), (.055, .122), (.10, .139), (.125, .147), (.135, .147), (.145, .141), (.25, .150), (.255, .158), (.272, .158), (.277, .152), (.33, .166), (.37, .196), (.385, .204), (.395, .198), (.392, .178), (.33, .148), (.20, .125)]; R = R if LIV == 0 else [R[i] for i in ((0, 2, 4, 8, 12, 14, 15, 17) if LIV == 1 else (0, 3, 12, 14, 17))]; n = q(22, 13, 8); an = np.linspace(0, 2 * np.pi, n + 1); P = [o + V(np.cos(a) * r, .045 - h, np.sin(a) * r) for h, r in R for a in an]; U = [(k / n * 3, h * 3.2) for h, r in R for k in range(n + 1)]; C = [np.array((1, 1, 1)) * (.30 if i >= len(R) - 3 else .92 if i % 5 else 1.) for i, _ in enumerate(R) for _ in an]; L = n + 1
    F = [f for i in range(len(R) - 1) for j in range(n) for f in ((i * L + j, i * L + j + 1, i * L + L + j + 1), (i * L + j, i * L + L + j + 1, i * L + L + j))]; P, F = np.array(P), np.array(F); nn = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]); F = F if np.cross(P[F[5 * 2, 1]] - P[F[5 * 2, 0]], P[F[5 * 2, 2]] - P[F[5 * 2, 0]])[1] > 0 else F[:, ::-1]; Z.metti('metallo', P, F, C, uv('bronzo', *np.array(U).T), None, 'campana', 'bronzo')
    if LIV < 2:
        for k in range(q(12, 8, 0)): a = k * 2 * np.pi / q(12, 8, 1); X, G = ico(0); Z.metti('metallo', o + V(np.cos(a) * .148, .045 - .195, np.sin(a) * .148) + X * .0145, G, (1, 1, 1), uv('bronzo', X[:, 0], X[:, 1]), None, 'campana', 'bronzo')
        for k in range(q(5, 3, 0)): a = k * 2 * np.pi / 5; p = o + V(np.cos(a) * .160, .045 - .27, np.sin(a) * .160); l = V(-np.sin(a), 0, np.cos(a)); r = V(np.cos(a), 0, np.sin(a)); Ls = g.uniform(.16, .24); telo(Z, lambda u, v: p + r * (.012 + .035 * v) + l * (u - .5) * .036 - V(0, v * Ls, 0) + l * .014 * np.sin(v * 5 + k), 2, q(5, 3, 2), lambda u, v: lin((.74, .66, .46)) * (.7 + .5 * v) * 1.2, None, 'campana')
    asta(Z, -.22, .52, .0205, 'legno', (.8, .66, .55), 'arma_m', n=6); e = [PALMO + PUNTA * x for x in (.46, .48, .52, .68, .72, .74)]; tubo(Z, 'opaco', e, [.040, .056, .062, .062, .056, .038], q(12, 7, 5), 'legno', (.70, .56, .46), 3, 'arma_m', seme=9)
    for x in (.515, .685): tubo(Z, 'metallo', [PALMO + PUNTA * (x - .013), PALMO + PUNTA * (x - .012), PALMO + PUNTA * (x + .012), PALMO + PUNTA * (x + .013)], [.060, .0675, .0675, .060], q(12, 7, 5), 'bronzo', (1, 1, 1), 4, 'arma_m')
@pezzo('scheletro', 'acc_lanterna')
def _(Z, c):   # lanterna di ferro appesa al bacino, accesa
    o = V(.185, .80, .075); c.moto('bacino', ['lanterna'], [o + V(0, .11, 0), o - V(0, .08, 0)], raggio=.045, attrito=.97, aria=.6, sfere=[('femore_s', .07), ('bacino', .08)]); tubo(Z, 'metallo', [o + V(np.sin(a) * .034, .070 + np.cos(a) * .040, 0) for a in np.linspace(-1.9, 1.9, q(9, 6, 4))], .0042, q(5, 4, 3), 'ferro', (1, 1, 1), 8, 'lanterna')
    for y, r0, r1 in ((.048, .018, .046), (-.075, .046, .040)): tubo(Z, 'metallo', [o + V(0, y + .012, 0), o + V(0, y - .008, 0)], [r0, r1], q(8, 6, 4), 'ferro', (1, 1, 1), 5, 'lanterna')
    for k in range(q(6, 4, 0)): a = k * 2 * np.pi / q(6, 4, 1); r = V(np.cos(a), 0, np.sin(a)); tubo(Z, 'metallo', [o + r * .040 + V(0, .042, 0), o + r * .044, o + r * .040 - V(0, .072, 0)], .0040, q(4, 3, 3), 'ferro', (.9, .9, .9), 8, 'lanterna')
    X, F = ico(q(1, 1, 0)); Z.metti('luce', o + V(0, -.018, 0) + X * V(.024, .036, .024), F, (1., .62, .22), None, None, 'lanterna')

if __name__ == '__main__':
    cartella = sys.argv[1]; umani_ = {'predone', 'predona', 'bruto', 'gobbo'}; assert not sys.argv[2:] or len({x in umani_ for x in sys.argv[2:]}) == 1, 'umani e bestie in due giri: la tavola è diversa'; tavola(cartella, tenuto=bool(sys.argv[2:]) and sys.argv[2] in umani_); g0 = globals()
    for nome in sys.argv[2:] or ['lupo', 'volpe', 'cinghiale', 'orso', 'scheletro', 'iena', 'predone', 'predona', 'bruto', 'gobbo']:
        c = Corpo(cartella, nome); c.k = c.osso['testa'][1]
        for l in (0, 1, 2):
            g0['LIV'] = l; R = {}
            for n, f in PEZZI.get(nome, []): Z = Pezzo(c); c.limita(('collo', 'torace', 'dorso', 'lombi', 'bacino', 'testa')); c.tronco, c.primo = False, True; f(Z, c); R[n] = Z.esci()
            json.dump(R, open(f'{cartella}/{nome}_pezzi{l}.json', 'w')); print(nome, l, {n: sum(len(p['F']) // 3 for p in r.values()) for n, r in R.items()})
        R = simula(c.dove, c.pose, c.ossa, c.gruppi)
        if 'freccia' in c.ix and 'tiro' in c.pose:      # quando la corda è tesa la freccia c'è, appena scatta non c'è più
            Q = np.array(c.pose['tiro']['quadri']); d_ = np.linalg.norm(Q[:, c.ossa.index('corda'), 12:15] - Q[:, c.ossa.index('arco'), 12:15], axis=1); d_ = d_ - d_.min(); T = np.linspace(0, c.pose['tiro']['fine'], len(Q)); k = np.where(d_ > d_.max() * .25)[0]; u = np.where(d_ > d_.max() * .80)[0]; R['freccia'] = [float(T[max(k[0] - 1, 0)]), float(T[u[-1]])]; print('  freccia visibile da', R['freccia'], 'su', T[-1], (d_ * 100).round(0).tolist())
        for o_ in ('fiamma1', 'brace1'):      # quando chi la porta è a terra la fiamma si abbassa e si spegne
            if o_ in c.ix: R.setdefault('scala', {})[o_] = {m: [[0., .58 * d['fine'], .72 * d['fine'], .86 * d['fine']], [1., 1., .45, .001]] for m, d in c.pose.items() if m.split('~')[0] == 'morte'}
        json.dump(R, open(f'{cartella}/{nome}_ossa.json', 'w'))
