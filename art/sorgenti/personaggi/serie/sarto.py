"""Attrezzi per cucire pezzi sopra un corpo già fatto: fasce e cinture che seguono la superficie, spallacci, pellicce, collane, placche; i pesi delle ossa si prendono dal corpo sotto.
Il corpo arriva da corpo.mjs (il modello del gioco, a riposo). z in alto, fronte -y, sinistra = +x, metri."""
import json, math, os, struct, sys
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../armi/serie')); sys.dont_write_bytecode = True
from attrezzi import *
from mathutils.kdtree import KDTree
OSSO_VERO = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle', 'upperarm', 'lowerarm', 'hand_', 'thigh', 'calf', 'foot')
vero = lambda n: n.startswith(OSSO_VERO)
class Corpo:
    def __init__(s, f):
        b = open(f, 'rb').read(); l = struct.unpack('<I', b[:4])[0]; j = json.loads(b[4:4 + l]); n, m = j['punti'], j['facce']; o = 4 + l
        def leggi(t, k, c): nonlocal o; a = np.frombuffer(b, t, k * c, o).reshape(k, c); o += k * c * 4; return a
        s.v, s.n, s.j, s.w, s.f, s.mf = leggi(np.float32, n, 3).astype(float), leggi(np.float32, n, 3).astype(float), leggi(np.int32, n, 4), leggi(np.float32, n, 4), leggi(np.int32, m, 3), leggi(np.int32, m, 1)[:, 0]
        s.ossa, s.materiali = j['ossa'], j['materiali']; s.o = {k: V(q[12], -q[14], q[13]) for k, q in j['riposo'].items()}; s.capo = np.array([s.ossa[k] for k in s.j[np.arange(n), s.w.argmax(1)]]); s.alto = s.o['neck_01'][2] / 1.599      # 1 = la statura degli uomini
        s.testa = np.array([k == 'head' or k.startswith('capelli') for k in s.capo]); arto = np.array([k.startswith(('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb', 'presa', 'mano_luce')) for k in s.capo]); s.lato = np.where(s.v[:, 0] > 0, '_l', '_r')
        arma = np.array([any(k in s.materiali[i] for k in ('pugnale', 'faretra', 'foderi')) for i in s.mf]); F = lambda k: bvh(s.v, s.f[k & ~arma]); t = s.testa[s.f].all(1); a = arto[s.f].any(1); z = s.v[s.f][..., 2].mean(1); s.tutto, s.busto = F(~t), F(~t & ~a); w = np.array([vero(k) for k in s.capo])[s.f].all(1); s.sotto = F(~t & ~a & w)      # sotto: senza mantelle e teli che pendono
        s.braccio = {k: F(~t & (s.lato[s.f] == k).all(1) & (a | np.array([q.startswith('clavicle') for q in s.capo])[s.f].any(1))) for k in ('_l', '_r')}; g = np.array([k.startswith(('thigh', 'calf', 'foot', 'ball', 'ginocchio')) for k in s.capo]); s.gamba = {k: F((s.lato[s.f] == k).all(1) & g[s.f].all(1)) for k in ('_l', '_r')}
        u = np.unique(s.f[~arma & ~t]); s.kd = KDTree(len(u)); [s.kd.insert(s.v[i], int(i)) for i in u]; s.kd.balance(); s.kv = KDTree(len(u)); k = [i for i in u if vero(s.capo[i])]; s.kv = KDTree(len(k)); [s.kv.insert(s.v[i], int(i)) for i in k]; s.kv.balance()
    def pesi(s, P, stoffe=False, k=10, solo=None):
        """Pesi delle ossa per i punti P, dai punti vicini del corpo. stoffe: anche le catene dei teli (per quello che pende sopra un telo)."""
        W = {}; t = s.kd if stoffe else s.kv
        for i, p in enumerate(P):
            for c, q, d in t.find_n(Vector(p), k):
                a = 1 / (d + .004) ** 2
                for j, w in zip(s.j[q], s.w[q]):
                    n = s.ossa[j]
                    if w > 0 and (stoffe or vero(n)) and (solo is None or n.startswith(solo)): W.setdefault(n, np.zeros(len(P)))[i] += a * w
        T = sum(W.values()); return {n: w / np.maximum(T, 1e-12) for n, w in W.items()}
def cuci(p, W): p.pelle = W; return p
def rigido(c, p, o=None, **k):
    """Un pezzo duro si muove tutto insieme: un solo peso, quello del punto dove è attaccato."""
    w = c.pesi([p.v.mean(0) if o is None else o], k=24, **k); p.pelle = {n: np.full(len(p.v), float(q[0])) for n, q in w.items() if q[0] > .05}; return p
def fisso(p, **w): p.pelle = {n: np.full(len(p.v), q) for n, q in w.items()}; return p
def liscia1(R, giri, chiusa=True):
    for _ in range(giri): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4 if chiusa else np.concatenate([R[:1], (R[:-2] + 2 * R[1:-1] + R[2:]) / 4, R[-1:]])
    return R
def fascia(c, nome, t, o, asse, largo, mat, alto=.006, dentro=.004, su=None, da=-PI, a=PI, n=56, nu=3, maxd=.40, giri=4, teso=.6, bombato=0., dens=1., onda=None, stoffe=False, orlo=True):
    """Striscia che gira attorno all'asse passando per o e segue la superficie t: cinture (asse z), tracolle (asse inclinato), giri di benda (asse del braccio).
    su: dove comincia l'angolo (0). da, a: arco. teso 0..1: quanto scavalca le conche. largo e onda (scarto lungo l'asse) possono dipendere dall'angolo."""
    o, asse = np.asarray(o, float), norm(np.asarray(asse, float)); u = norm(np.asarray(su if su is not None else (0, -1, 0), float)); u = norm(u - asse * (u @ asse)); v = np.cross(asse, u); v = v if su is not None or v[0] > 0 or abs(asse[2]) < .5 else -v
    chiusa = a - da > 2 * PI - .01; th = np.linspace(da, a, n, endpoint=not chiusa); L = np.array([largo(x) if callable(largo) else largo for x in th]); O = np.array([onda(x) if callable(onda) else (onda or 0.) for x in th]); xs = np.linspace(-.5, .5, nu); D = u * np.cos(th)[:, None] + v * np.sin(th)[:, None]; R = np.full((n, nu), np.nan)
    for i in range(n):
        for k, x in enumerate(xs): r = raggio(t, o + asse * (x * L[i] + O[i]), D[i], ultimo=True, maxd=maxd); R[i, k] = r if r else np.nan
    med = np.nanmedian(R); R = np.where(np.isnan(R), np.nanmean(np.where(np.isnan(R), np.nan, R), 1, keepdims=True), R); k = np.isnan(R[:, 0])
    if k.any(): R[k] = np.interp(th[k], th[~k], R[~k].mean(1), period=2 * PI)[:, None] if (~k).any() else med
    m = np.maximum.reduce([np.roll(R, i, 0) for i in (-2, -1, 0, 1, 2)]) if chiusa else R; R = liscia1(np.maximum(R, R * (1 - teso) + m * teso), giri, chiusa); R = np.maximum(R, R.mean(1, keepdims=True) - .004); righe = [(xs[k], alto + bombato * (1 - (2 * xs[k]) ** 2), k) for k in range(nu)]; righe = [(-.5, -dentro, 0)] + righe + [(.5, -dentro, nu - 1)] if orlo else righe
    G = np.zeros((n, len(righe), 3))
    for q, (x, h, k) in enumerate(righe): G[:, q] = o + asse * (x * L + O)[:, None] + D * (R[:, k] + h)[:, None]
    if chiusa: G = np.concatenate([G, G[:1]]); D = np.concatenate([D, D[:1]])
    p = griglia(nome, G.transpose(1, 0, 2), mat, dens=dens, angolo=50); orienta(p, np.tile(D, (len(righe), 1))); m_ = len(G); p.att['tav'] = np.stack([np.tile(np.linspace(0, 1, m_), len(righe)), np.repeat([.0, *np.linspace(0, 1, nu), 1.] if orlo else np.linspace(0, 1, nu), m_)], 1); p.extra['giro'] = dict(o=o, asse=asse, D=D, R=R, L=L, th=th, alto=alto); return cuci(p, c.pesi(p.v, stoffe))
def sul_giro(p, a, x=0., fuori=0.):
    """Un punto della fascia all'angolo a: (posto, verso fuori, lungo)."""
    g = p.extra['giro']; i = int(np.argmin(np.abs(np.angle(np.exp(1j * (g['th'] - a)))))); d = g['D'][i]; q = g['o'] + g['asse'] * x + d * (g['R'][i].mean() + g['alto'] + fuori); return q, d, g['asse']
def posa(pz, o, fuori, su, gira=0.):
    """Un disegno di piatto (piano xz, faccia verso -y) appoggiato in o: la faccia guarda fuori, z diventa su."""
    f = norm(np.asarray(fuori, float)); s = np.asarray(su, float); s = norm(s - f * (s @ f)); l = np.cross(s, f); c_, s_ = math.cos(gira), math.sin(gira); X, Z = l * c_ + s * s_, s * c_ - l * s_
    for p in pz:
        if 'giri' in p.extra and 'piano' not in p.att: p.att['piano'] = p.v[:, [0, 2]].copy()
        p.v = np.asarray(o, float) + X * p.v[:, :1] - f * p.v[:, 1:2] + Z * p.v[:, 2:]
    return pz
class Spalla:
    """Attorno alla spalla sinistra: T lungo il braccio (0 spalla, 1 gomito; sotto zero verso il collo), q angolo (0 davanti, pi/2 fuori e in alto, pi dietro)."""
    def __init__(s, c, lato='_l', fine=1.0):
        a, b = c.o['upperarm' + lato], c.o['lowerarm' + lato]; s.a, s.d = a, b - a; D = norm(s.d); k = 1 if lato == '_l' else -1; s.k = k; s.T = np.linspace(-.62, fine, 34); s.Q = np.linspace(-.9, PI + .9, 40); s.D = []; s.O = []
        for T in s.T:      # verso il collo l'asse si piega: segue la clavicola
            e = norm(D * (1 - liscio(.12, -.45, T)) + norm(V(k * 1., 0, .05)) * liscio(.12, -.45, T)); s.D.append(e); s.O.append(a + (s.d * T if T > 0 else V(k * 1., 0, .04) * T * np.linalg.norm(s.d)) + V(0, 0, -.012) * liscio(.3, -.1, T))
        s.O, s.D = np.array(s.O), np.array(s.D); s.av = norm(V(0, -1, 0) - s.D * (s.D @ V(0, -1, 0))[:, None]); fu = np.cross(s.D, s.av); s.fu = np.where((fu @ V(k, 0, .8))[:, None] < 0, -fu, fu); R = np.full((34, 40), np.nan)
        for j in range(34):
            for i, q in enumerate(s.Q): r = raggio(c.tutto, s.O[j], s.av[j] * math.cos(q) + s.fu[j] * math.sin(q), ultimo=True, maxd=.17); R[j, i] = r if r else np.nan
            k_ = np.isnan(R[j]); R[j] = np.where(k_, np.interp(s.Q, s.Q[~k_], R[j][~k_]) if (~k_).any() else .09, R[j])
        for _ in range(5): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
        s.R = R
    def _i(s, M, T): return np.array([np.interp(T, s.T, M[:, k]) for k in range(3)])
    def raggio(s, T, q): j = np.interp(T, s.T, np.arange(34)); i = np.interp(q, s.Q, np.arange(40)); a, b = min(int(j), 32), min(int(i), 38); u, v = j - a, i - b; R = s.R; return (R[a, b] * (1 - v) + R[a, b + 1] * v) * (1 - u) + (R[a + 1, b] * (1 - v) + R[a + 1, b + 1] * v) * u
    def verso(s, T, q): return norm(norm(s._i(s.av, T)) * math.cos(q) + norm(s._i(s.fu, T)) * math.sin(q))
    def punto(s, T, q, fuori=0.): return s._i(s.O, T) + s.verso(T, q) * (s.raggio(T, q) + fuori)
    def guscio(s, nome, T0, T1, apre, mat, fuori, campo=None, Q=1.35, nu=21, nv=9, sp=.005, dens=1.2, angolo=45, pesi=.5, curvo=0.):
        """Una lamina sopra la spalla. fuori(u, w): distacco; campo(u, w) > 0: dove c'è; u -1..1 da davanti a dietro, w 0..1 dal collo al gomito. curvo: quanto il bordo di sotto scende al centro."""
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); C = np.zeros((nv, nu, 3))
        for j in range(nv):
            for i in range(nu): u, w = U[j, i], W[j, i]; T = T0 + (T1 - T0) * w - curvo * u * u * w; G[j, i] = s.punto(T, Q + u * apre, fuori(u, w)); C[j, i] = s._i(s.O, T)
        p = griglia(nome, G, mat, dens=dens, angolo=angolo); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, (G - C).reshape(-1, 3))
        if campo is not None: ritaglia(p, campo(U.ravel(), W.ravel()))
        k = '_l' if s.k > 0 else '_r'; doppio(p, sp); return fisso(p, **{'clavicle' + k: 1 - pesi, 'upperarm' + k: pesi})
def specchio_(p, nome, W=True):
    """Il pezzo gemello dall'altra parte, con gli stessi pesi scambiati."""
    q = p.specchia(nome); q.gemello = p.gemello or p; g = lambda n: n[:-2] + {'_l': '_r', '_r': '_l'}[n[-2:]] if n[-2:] in ('_l', '_r') else n; q.pelle = {g(k): w.copy() for k, w in p.pelle.items()}; return q
def uw(r): return r.p.Amap['uw'][..., 0], r.p.Amap['uw'][..., 1]
def orlo_(r):
    """Distanza dal contorno vero del pezzo, in metri."""
    if not hasattr(r, '_b'): r._b = r.bordo()
    return r._b
def salva(c, nome, pz, colori, lav, lato=1024):
    """Dipinge, scrive il grezzo e accanto la tabella dei pesi punto per punto (finisci.mjs li rimette per posizione)."""
    P = np.vstack([p.v for p in pz]).astype(np.float32); ossa = sorted({n for p in pz for n in p.pelle}); M = np.vstack([np.stack([p.pelle.get(n, np.zeros(len(p.v))) for n in ossa], 1) for p in pz]); s = np.argsort(-M, 1)[:, :4]
    if s.shape[1] < 4: s = np.pad(s, ((0, 0), (0, 4 - s.shape[1])))
    w = np.take_along_axis(M, s, 1); w[np.array([[a in r[:i] for i, a in enumerate(r)] for r in s])] = 0; assert (w.sum(1) > .5).all(), 'punti senza peso'; w /= w.sum(1, keepdims=True); stampa(nome, pz, colori, {}, lav, lato)
    t = json.dumps(dict(ossa=ossa, punti=len(P))).encode(); open(f'{lav}/{nome}.pesi', 'wb').write(struct.pack('<I', len(t)) + t + P[:, [0, 2, 1]].__mul__(np.float32([1, 1, -1])).astype(np.float32).tobytes() + s.astype(np.int32).tobytes() + w.astype(np.float32).tobytes() + np.vstack([p.extra.get('soffice', np.zeros((len(p.v), 3))) for p in pz])[:, [0, 2, 1]].__mul__(np.float32([1, 1, -1])).astype(np.float32).tobytes())
