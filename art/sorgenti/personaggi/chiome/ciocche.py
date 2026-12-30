"""Ciocche larghe con vero spessore per le chiome di Ninja, Eclissario e Sciamana (30/12/2026). Lo stesso metodo dei ciuffi del Guerriero (guerriero/ciuffi.py), adatto anche ai capelli lunghi:
ogni ciocca è un foglio bombato e solcato che segue una strada sola, si divide in due o tre lingue e ogni lingua finisce a punta. Niente orli tagliati: quello che non finisce a punta sta sotto qualcos'altro.
Misure in millimetri: x di lato, D quanto sta in avanti, z quota. La testa e i vestiti sono quelli veri, letti dal file del gioco (chiome.mjs estrai)."""
import json, math, os
import numpy as np
import bpy      # porta con sé mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
V = lambda *a: np.array(a, float)
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def liscio(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fila(P, q):
    """curva morbida per i punti dati (Catmull-Rom centripeta), presa alle frazioni q della sua lunghezza"""
    P = np.asarray(P, float); n = len(P)
    if n == 2: return P[0] + (P[1] - P[0]) * np.asarray(q)[:, None]
    X = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); R = []
    for i in range(1, n):
        a, b, c, d = X[i - 1:i + 3, :]; k = lambda u, v: max(np.linalg.norm((v - u)[:3]), 1e-6) ** .5; t0 = 0; t1 = t0 + k(a, b); t2 = t1 + k(b, c); t3 = t2 + k(c, d); t = np.linspace(t1, t2, 14)[:, None]
        A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b; A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c; A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d; B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2; B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; R.append(((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)[0 if i == 1 else 1:])
    R = np.vstack(R); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(R[:, :3], axis=0), axis=1))]; s /= s[-1]; return np.stack([np.interp(q, s, R[:, i]) for i in range(R.shape[1])], 1)
class Capo:
    def __init__(s, lav, corpo, seme=7):
        d = json.load(open(f'{lav}/corpo.json')); s.corpo, s.lav = corpo, lav; k = max(range(1, len(d['via'])), key=lambda i: d['via'][i][2] - d['via'][i][0]); d['via'].append(d['via'].pop(k)); s.via = d['via']; s.fili = None; s.righe1 = .52; pelle, panni = [], []; s.rs = np.random.RandomState(seme); s.u = s.rs.uniform; s.j = lambda a: s.rs.uniform(-a, a)
        sta = lambda U, q: (U[:, 0] >= q[0]) & (U[:, 0] <= q[2]) & (U[:, 1] >= q[1]) & (U[:, 1] <= q[3])
        for p in d['pezzi']:
            v = np.array(p['v']).reshape(-1, 3)[:, [0, 2, 1]] * 1e3; U = np.array(p['uv']).reshape(-1, 2); f = np.array(p['f']).reshape(-1, 3); T, B = np.array(p['capo']), np.array(p['braccio']); chi = [sta(U, q) for q in s.via]; capelli = chi[0] | chi[-1]; lega = np.any(chi[1:-1], 0) if len(chi) > 2 else np.zeros(len(U), bool)
            k = ~(capelli | lega)[f].all(1)
            if not p['nome'].startswith('guerriero'): continue
            if p['opaco']: pelle.append((v, f[k & (T[f].min(1) > .5)])); panni.append((v, f[k & (T[f].min(1) <= .5) & (B[f].max(1) < .5)]))
            elif (~capelli).any(): panni.append((v, f[k]))
        bvh = lambda L: BVHTree.FromPolygons(np.vstack([v for v, _ in L]).tolist(), [tuple(int(x) + o for x in q) for (v, f), o in zip(L, np.cumsum([0] + [len(v) for v, _ in L[:-1]])) for q in f])
        s.pelle_, s.panni_ = bvh(pelle), bvh(panni); s.V, s.F = pelle[0]; q = s.V[np.unique(np.vstack([f for _, f in pelle[:1]]))]; q = q[q[:, 2] > 1700]; s.cima = q[:, 2].max(); s.C = V(0, (q[:, 1].max() + q[:, 1].min()) / 2 - 12, s.cima - 88)
        T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'attaccature.json')))[corpo]; s.AT = (np.linspace(-math.pi, math.pi, 73), np.array(T[:0:-1] + T))      # l'attaccatura che la pittura della pelle conosce già
        s.spesso, s.alza = (11., 4.), None; s.L, s.TE, s.SC = [], [], []; s.nodo, s.fino, s.fondo, s.pezzi = None, .93, 1.2, {}
    def verso(s, phi, th): return np.stack(np.broadcast_arrays(np.sin(th) * np.sin(phi), np.sin(th) * np.cos(phi), np.cos(th)), -1)
    def raggio(s, d, bvh=None, da=230.):
        if bvh is None and d[1] < -.05:      # dietro si guarda da dentro: la maschera e il cappuccio del Ninja seguono la testa ma non sono pelle
            h = s.pelle_.ray_cast(Vector(s.C + d * 30), Vector(d), da)
            if h[0] is not None: return h[3] + 30
        h = (bvh or s.pelle_).ray_cast(Vector(s.C + d * da), Vector(-d), da); return da - h[3] if h[0] is not None else 70.
    def orlo(s, phi): return float(np.interp((phi + math.pi) % (2 * math.pi) - math.pi, *s.AT))
    def pieno(s, d):
        """quanto è alta la massa dei capelli sopra la pelle in quella direzione"""
        phi, th = math.atan2(d[0], d[1]), math.acos(max(-1, min(1, d[2]))); f = th / s.orlo(phi); a, c = s.spesso; return max(.2, (s.nodo[1] * float(liscio(s.nodo[2], .985, float(d @ s.nodo[0]))) if s.nodo else 0) + a * float(1 - liscio(.62, 1.0, f)) + c * float(liscio(.45, 1., d[2])) + (s.alza(d) if s.alza else 0))
    def su(s, phi, f, h=0.):
        """gradi attorno alla testa (0 = fronte), frazione dalla cima (0) all'attaccatura (1), millimetri sopra la massa"""
        phi = math.radians(phi); d = s.verso(phi, f * s.orlo(phi)); return np.r_[s.C + d * (s.raggio(d) + s.pieno(d) + h), h]
    def riga(s, x, a, h=0.):
        """un punto della scriminatura: x di lato, a = angolo dalla cima (avanti positivo, radianti)"""
        d = norm(V(x / 95., math.sin(a), math.cos(a))); return np.r_[s.C + d * (s.raggio(d) + s.pieno(d) + h), h]
    def fuori(s, p, agio):
        """mai dentro la pelle o la massa della testa"""
        d = p - s.C; l = np.linalg.norm(d); d = d / l
        if p[2] < s.C[2] - 95: return p
        th = math.acos(max(-1, min(1, d[2]))); f = th / s.orlo(math.atan2(d[0], d[1])); r = s.raggio(d) + (s.pieno(d) if f < 1 else 0) * .9 + agio; return s.C + d * r if l < r else p
    def sopra(s, p, aria):
        """i capelli lunghi si posano sui vestiti, davanti e dietro"""
        if p[2] > s.C[2] - 85: return p
        g = 1 if p[1] > 30 else -1; h = s.panni_.ray_cast(Vector((p[0], g * 400., p[2])), Vector((0, -g, 0)), 400.)
        if h[0] is None: return p
        D = h[0][1] + g * aria; return V(p[0], D if g * p[1] < g * D else p[1], p[2])
    def lungo(s, z, davanti=False):
        k = float(liscio(1690, 1570, z)); a = .80 * float(liscio(1600, 1480, z)); return {'head': 1 - .9 * k, ('capelli_ciuffo' if davanti else 'capelli_nuca'): (.25 if davanti else .9) * k * (1 - a), 'spine_03': .9 * k * a + (.65 * k * (1 - a) if davanti else 0)}
    def ciocca(s, via, w, lingue=2, div=.70, piatto=.20, ossa='lungo', gancio=0., agio=1.0, aria=5., righe=None, radice=.45, livello=2, col=None, v=(.08, .36), verso=None, liscia=1, fine=1., colonne=None, trama=.24, piano=.16):
        """via: punti (x, D, z); w: larghezza, una sola o una per punto; livello: fino a che distanza si tiene (0 solo da vicino, 2 sempre). ossa: 'lungo' (nuca e schiena), 'ciuffo' (davanti, morbida), 'testa', 'coda', o una funzione (t, p) -> pesi"""
        alti = np.array([p[3] if len(p) > 3 else np.nan for p in via]); via = np.array([np.asarray(p, float)[:3] for p in via]); w = np.full(len(via), float(w)) if np.isscalar(w) else np.array(w, float); s.L.append(dict(via=np.c_[via, w], alti=alti, trama=trama, u0=s.j(.56) if trama < .7 else 0., lingue=lingue, div=div, piatto=piatto, ossa=ossa, gancio=gancio, agio=agio, aria=aria, righe=righe, radice=radice, livello=livello, col=int(s.rs.randint(0, 6)) if col is None else col, v=v, verso=verso, liscia=liscia, fine=fine, colonne=colonne, piano=piano, seme=int(s.rs.randint(1 << 30))))
    def rete(s, livello=0):
        """tutte le ciocche in una maglia sola"""
        O = dict(v=[], n=[], uv=[], p=[], f=[]); s.LINEE = []
        for c in s.L:
            if c['livello'] < livello: continue
            s._ciocca(c, livello, O)
        for c in s.TE: s._tenda(c, livello, O)
        for c in s.SC:
            if c['livello'] >= livello: s._scheda(c, livello, O)
        return O
    def _posa(s, X, N, U, W, O, chiudi):
        o = len(O['v']); r, k = X.shape[:2]
        for i in range(r):
            for j in range(k): O['v'].append(X[i, j]); O['n'].append(N[i, j]); O['uv'].append(U[i, j]); O['p'].append(W[i])
        for i in range(r - 1):
            for j in range(k - 1):
                a, b = o + i * k + j, o + i * k + j + 1; O['f'].append((a, b, b + k))
                if i < r - 2 or not chiudi: O['f'].append((a, b + k, a + k))
    def _adagia(s, P, via, alti):
        """fra due punti presi sulla testa la ciocca segue la testa, non taglia per aria"""
        if np.isnan(alti).all(): return P
        q = [int(np.argmin(np.linalg.norm(P - v[:3], axis=1))) for v in via]; q[0], q[-1] = 0, len(P) - 1; k = np.zeros(len(P)); h = np.zeros(len(P))
        for a, b, ha, hb in zip(q[:-1], q[1:], alti[:-1], alti[1:]):
            if b <= a: continue
            t = np.linspace(0, 1, b - a + 1); A, B = not np.isnan(ha), not np.isnan(hb); k[a:b + 1] = np.maximum(k[a:b + 1], 1. if A and B else 1 - t if A else t if B else 0.); h[a:b + 1] = (ha if A else hb) * (1 - t) + (hb if B else ha) * t if A or B else 0
        for i in range(len(P)):
            if k[i] > 0: d = norm(P[i] - s.C); k_ = float(liscio(0, 1, k[i])); P[i] = P[i] * (1 - k_) + k_ * (s.C + d * (s.raggio(d) + s.pieno(d) + h[i]))
        return P
    def _ciocca(s, c, liv, O):
        rs = np.random.RandomState(c['seme']); via = c['via']; lung = np.linalg.norm(np.diff(via[:, :3], axis=0), axis=1).sum(); wm = via[:, 3].max(); R0 = c['righe'] or int(np.clip(lung / 24, 5, 18)); n = max(4, int(round(R0 * (1, .62, .38)[liv]))); K = c['colonne'] or (9 if wm > 46 else 7 if wm > 26 else 5 if wm > 12 else 3)
        if liv: K = {9: 5, 7: 5, 5: 3, 3: 3}[K] if liv == 1 else 3
        lingue = c['lingue'] if K > 3 else 1; T0 = np.linspace(0, 1, 40); Q = fila(via, T0); P, w = Q[:, :3], Q[:, 3].copy(); P = s._adagia(P, via, c['alti']); testa = c['verso'] is None
        for giro in range(2):
            P = np.array([(lambda q: q if c['ossa'] == 'testa' else s.sopra(q, c['aria']))(s.fuori(p, c['agio'] * min(1, .15 + 4 * t))) if i > 1 else p for i, (t, p) in enumerate(zip(T0, P))])
            for _ in range(2 + c['liscia']): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
        ax = np.stack([0 * P[:, 0], np.full(len(P), s.C[1]), np.minimum(P[:, 2], s.C[2])], 1); R = norm(P - ax) if testa else norm(np.broadcast_to(np.asarray(c['verso'], float), P.shape) if not callable(c['verso']) else c['verso'](P)); 
        for _ in range(4): R[1:-1] = norm(R[:-2] + 2 * R[1:-1] + R[2:])
        T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R))
        for _ in range(4): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        P = P + B * (c['gancio'] * wm * (T0 ** 3.2 - T0 * .35))[:, None]; T = norm(np.gradient(P, axis=0)); N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); s.LINEE.append(P)
        a = np.linspace(-1, 1, K); solchi = np.array([(-1) ** i for i in range(K)]) * (.10 if K > 3 else 0); solchi[[0, -1]] = 0; b = (1 - a * a) ** .75 + solchi - .12; b[[0, -1]] = -.16; zig = np.array([(-1) ** (i + c['col']) for i in range(K)]) * (.50 if K > 3 else 0)
        w = w * np.interp(T0, [0, .10, 1], [c['radice'], 1, 1]); al = w * c['piatto'] * (np.interp(T0, [0, c['piano'] * .3, c['piano']], [.12, .45, 1] if c['piano'] < .2 else [.10, .16, 1]) if c['ossa'] in ('testa', 'lungo', 'davanti') and not np.isnan(c['alti'][0]) else 1); pesi = c['ossa'] if callable(c['ossa']) else {'testa': lambda t, p: {'head': 1.}, 'ciuffo': lambda t, p: {'head': 1 - .8 * t ** 1.3, 'capelli_ciuffo': .8 * t ** 1.3}, 'lungo': lambda t, p: s.lungo(p[2]), 'davanti': lambda t, p: s.lungo(p[2], True)}[c['ossa']]
        I = lambda A, q: np.stack([np.interp(q, T0, A[:, i]) for i in range(A.shape[1])], 1) if A.ndim > 1 else np.interp(q, T0, A)
        # le righe stanno dove la ciocca gira: sulla testa fitte, lungo la schiena rade
        giro = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) + 26. * np.linalg.norm(np.diff(T, axis=0), axis=1))]; giro /= giro[-1]; passo = lambda q: np.interp(q, giro, T0); div = c['div']; g1 = float(np.interp(div, T0, giro)); t1 = passo(np.linspace(0, g1, max(2, int(round(n * g1)) + 1))); E = np.linspace(0, 1, 5 if liv == 0 else 4 if liv == 1 else 3)
        def foglio(tt, aa, bb, zz, uu, lu, chiudi, giu=0.):
            Pt, Bt, Nt, Rt, wt, at = I(P, tt), norm(I(B, tt)), norm(I(N, tt)), norm(I(R, tt)), I(w, tt), I(al, tt); X = Pt[:, None] + Bt[:, None] * (aa * wt[:, None] / 2)[..., None] + Nt[:, None] * (bb * at[:, None] + np.reshape(giu, (-1, 1)))[..., None]
            no = norm(Bt[:, None] * (uu * .62 + zz)[..., None] + Nt[:, None] * 1.0); no = norm(no * .60 + Rt[:, None] * .52); vv = c['v'][0] + (c['v'][1] - c['v'][0]) * np.interp(tt, [0, 1], [0, 1]); U = np.stack([(c['col'] + .5 + np.clip(c['u0'] + uu * c['trama'], -.8, .8) * .5) / 6, np.broadcast_to(vv[:, None], uu.shape)], -1); s._posa(X, no, U, [pesi(float(t), p) for t, p in zip(tt, Pt)], O, chiudi)
        m = len(t1); foglio(t1, np.tile(a, (m, 1)), np.tile(b, (m, 1)), np.tile(zig, (m, 1)), np.tile(a, (m, 1)), 1, False)
        u1, u2 = div + (1 - div) * rs.uniform(.35, .65), div + (1 - div) * rs.uniform(.60, .85); tagli = [(0, K - 1, 1.)] if lingue < 2 else {5: [(0, 2, u2), (2, 4, 1.)], 7: [(0, 4, 1.), (4, 6, u2)] if lingue < 3 else [(0, 2, u1), (2, 4, 1.), (4, 6, u2)], 9: [(0, 5, 1.), (5, 8, u2)] if lingue < 3 else [(0, 2, u1), (2, 6, 1.), (6, 8, u2)]}[K]; gira = rs.rand() < .5
        for c0, c1, lu in tagli:
            if gira: c0, c1 = K - 1 - c1, K - 1 - c0
            cc = np.arange(c0, c1 + 1); tt = div + E * (lu - div) * c['fine']; am = a[cc].mean(); h0 = (a[cc[-1]] - a[cc[0]]) / 2; rest = np.interp(E, [0, .25, .5, .75, 1], [1, .84, .58, .28, .0]); x = (a[cc] - am) / h0; fine = 0 if lu == 1. and len(tagli) == 1 else am * (1.15 if lu < 1 else .55); mez = am + (fine - am) * E ** 1.2; aa = mez[:, None] + x[None] * h0 * rest[:, None]; bb = b[cc][None] * (1 - E[:, None]) + ((1 - x * x) * h0 * rest[:, None] * 1.1 - .1) * E[:, None]
            foglio(tt, aa, bb, zig[cc][None] * (1 - .5 * E[:, None]), np.tile(a[cc], (len(E), 1)) * (1 - .35 * E[:, None]), lu, True, 0. if lu == 1. else -1.2 * E)
    def tenda(s, via, masse, bomba=4., nasce=(.05, .40), ossa=None, v=(.06, .32), trama=.30, aria=6., agio=1., liscia=3):
        """Una chioma continua: le masse sono fette dello stesso telo, i bordi vicini coincidono, perciò vicino alla radice non ci sono scalini né fessure; scendendo ogni massa si gonfia e si stacca, e finisce in lingue a punta.
        via(a) -> punti; masse: (a0, a1, [lingue: (da, a, quanto lunga)], dove si divide, quanto si gonfia, colonna dell'immagine)"""
        s.TE.append(dict(via=via, masse=masse, bomba=bomba, nasce=nasce, ossa=ossa or (lambda a: (lambda t, p: s.lungo(p[2]))), v=v, trama=trama, aria=aria, agio=agio, liscia=liscia, u0=[s.j(.4) for _ in masse], memo={}))
    def _tenda(s, c, liv, O):
        T0 = np.linspace(0, 1, 40); K = (9, 5, 3)[liv]; n = (17, 11, 7)[liv]; E = np.linspace(0, 1, (6, 4, 3)[liv]); E = 1 - (1 - E) ** 1.25
        def strada(a):
            k = round(float(a), 3)
            if k not in c['memo']:
                q = c['via'](a); al = np.array([p[3] if len(p) > 3 else np.nan for p in q]); q = np.array([np.asarray(p, float)[:3] for p in q]); P = s._adagia(fila(q, T0), q, al)
                for _ in range(2): P = np.array([s.sopra(s.fuori(p, c['agio'] * min(1, .15 + 4 * t)), c['aria']) if i > 1 else p for i, (t, p) in enumerate(zip(T0, P))]); [P.__setitem__(slice(1, -1), (P[:-2] + 2 * P[1:-1] + P[2:]) / 4) for _ in range(c['liscia'])]
                c['memo'][k] = P
            return c['memo'][k]
        for (a0, a1, lingue, div, gonfia, col), u0 in zip(c['masse'], c['u0']):
            x = np.linspace(-1, 1, K); X = np.stack([strada(a0 + (a1 - a0) * (q + 1) / 2) for q in x], 1)      # righe x colonne
            du, dv = np.gradient(X, axis=1), np.gradient(X, axis=0); N = norm(np.cross(du, dv)); ax = np.stack([0 * X[..., 0], np.full(X.shape[:2], s.C[1]), np.minimum(X[..., 2], s.C[2])], -1); N = np.where((N * (X - ax)).sum(-1, keepdims=True) < 0, -N, N)
            sol = np.array([(-1) ** i for i in range(K)]) * (.12 if K > 4 else 0); prof = (1 - x * x) ** .7 + sol * (1 - x * x) - .10; prof[[0, -1]] = -.22; ram = liscio(*c['nasce'], T0); H = c['bomba'] * gonfia * ram[:, None] * prof[None]; Y = X + N * H[..., None]; du, dv = np.gradient(Y, axis=1), np.gradient(Y, axis=0); M = norm(np.cross(du, dv)); M = np.where((M * N).sum(-1, keepdims=True) < 0, -M, M); k = .25 + .60 * (1 - liscio(.02, .34, T0))[:, None, None]; M = norm(M * (1 - k) + norm(X - ax) * k)      # alla radice la luce segue la testa: se no, ai due lati di una riga, le due metà avevano un tono diverso
            giro = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X[:, K // 2], axis=0), axis=1) + 26. * np.linalg.norm(np.diff(norm(np.gradient(X[:, K // 2], axis=0)), axis=0), axis=1))]; giro /= giro[-1]
            def pr(A, t, q): i = np.interp(t, T0, np.arange(40)); i0 = min(int(i), 38); f = i - i0; R = A[i0] * (1 - f) + A[i0 + 1] * f; j = np.interp(q, x, np.arange(K)); j0 = np.minimum(j.astype(int), K - 2); g = (j - j0)[:, None]; return R[j0] * (1 - g) + R[j0 + 1] * g
            def foglio(tt, q, uu, chiudi, giu=None):
                F = np.stack([pr(Y, t, r) for t, r in zip(tt, q)]); G = norm(np.stack([pr(M, t, r) for t, r in zip(tt, q)])); F = F if giu is None else F + G * giu[..., None]; vv = c['v'][0] + (c['v'][1] - c['v'][0]) * tt; U = np.stack([(col + .5 + np.clip(u0 + uu * c['trama'], -.8, .8) * .5) / 6, np.broadcast_to(vv[:, None], uu.shape)], -1); pe = c['ossa']((a0 + a1) / 2); s._posa(F, G, U, [pe(float(t), p.mean(0)) for t, p in zip(tt, F)], O, chiudi)
            t1 = np.interp(np.linspace(0, float(np.interp(div, T0, giro)), n), giro, T0); foglio(t1, np.tile(x, (n, 1)), np.tile(x, (n, 1)), False)
            if liv == 2: lingue = [(-1, 1, max(l[2] for l in lingue))]
            for i, (q0, q1, lu) in enumerate(lingue):
                cc = x[(x >= q0 - 1e-6) & (x <= q1 + 1e-6)]
                if len(cc) < 2: continue
                m, h = (cc[0] + cc[-1]) / 2, (cc[-1] - cc[0]) / 2; tt = div + (lu - div) * E; rest = np.interp(E, [0, .3, .6, .82, 1], [1, .86, .58, .30, 0]); q = m + (cc - m)[None] * rest[:, None] - m * .25 * E[:, None] ** 1.5; r = (cc - m) / h; foglio(tt, np.clip(q, -1, 1), np.tile(cc, (len(E), 1)), True, ((1 - r * r)[None] * 3.0 - (1.5 if i % 2 else 0)) * E[:, None])
    def scheda(s, via, w, colonna, livello=0, righe=16, ossa='lungo', agio=1., aria=5., arco=.07, piega=0., v=(0., 1.), colonne=3, liscia=5, specchio=None):
        """una striscia stretta e curva con i fili disegnati (fili.py): via come per le ciocche, w larghezza (una o una per punto), colonna il nome della striscia nell'immagine; piega: quanto un orlo sta più alto dell'altro, come le tegole"""
        s.SC.append(dict(via=via, w=w, colonna=colonna, livello=livello, righe=righe, ossa=ossa, agio=agio, aria=aria, arco=arco, piega=piega, v=v, colonne=colonne, liscia=liscia, specchio=s.rs.rand() < .5 if specchio is None else specchio))
    def _scheda(s, c, liv, O):
        from fili import POSTO
        T0 = np.linspace(0, 1, 40); alti = np.array([p[3] if len(p) > 3 else np.nan for p in c['via']]); via = np.array([np.asarray(p, float)[:3] for p in c['via']]); w = np.full(len(via), float(c['w'])) if np.isscalar(c['w']) else np.array(c['w'], float); Q = fila(np.c_[via, w], T0); P, w = s._adagia(Q[:, :3], via, alti), Q[:, 3] * (1, 1.25, 1.9)[liv]
        for giro in range(2):
            P = np.array([(lambda q: q if c['ossa'] == 'testa' else s.sopra(q, c['aria']))(s.fuori(p, c['agio'] * min(1, .15 + 4 * t))) if i > 1 else p for i, (t, p) in enumerate(zip(T0, P))])
            for _ in range(c['liscia']): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
        ax = np.stack([0 * P[:, 0], np.full(len(P), s.C[1]), np.minimum(P[:, 2], s.C[2])], 1); R = norm(P - ax); T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R))
        for _ in range(4): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); K = c['colonne'] if liv < 2 else 2; n = max(3, int(round(c['righe'] * (1, s.righe1, .40)[liv]))); giro = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) + 30. * np.linalg.norm(np.diff(T, axis=0), axis=1))]; tt = np.interp(np.linspace(0, 1, n), giro / giro[-1], T0) if c['righe'] != 16 else np.interp(np.linspace(0, 1, n), [0, .62, 1], [0, .36, 1]); I = lambda A: np.stack([np.interp(tt, T0, A[:, i]) for i in range(A.shape[1])], 1)
        P, B, N, R, w = I(P), norm(I(B)), norm(I(N)), norm(I(R)), np.interp(tt, T0, w); a = np.linspace(-1, 1, K); X = P[:, None] + B[:, None] * (a * w[:, None] / 2)[..., None] + N[:, None] * (w[:, None] * (c['arco'] * (1 - a * a) + c['piega'] * a) * np.clip(tt * 6, .15, 1)[:, None])[..., None]
        no = norm(R[:, None] * .85 + N[:, None] * .30 + B[:, None] * (a * .20)[None, :, None])      # la luce è quella della testa, non della striscia: le strisce vicine si fondono
        x0, x1 = POSTO[c['colonna']]; f = (a + 1) / 2; f = 1 - f if c['specchio'] else f; U = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * (.02 + .96 * f))[None], np.interp(tt, (0, 1) if len(c['v']) == 2 else (0, .035, 1), np.clip(c['v'], .006, .994))[:, None]), -1)
        pesi = {'testa': lambda t, p: {'head': 1.}, 'ciuffo': lambda t, p: {'head': 1 - .8 * t ** 1.3, 'capelli_ciuffo': .8 * t ** 1.3}, 'lungo': lambda t, p: s.lungo(p[2]), 'davanti': lambda t, p: s.lungo(p[2], True)}[c['ossa']]; s._posa(X, no, U, [pesi(float(t), p) for t, p in zip(tt, P)], O, False)
    def cuffia(s, n=40, m=12, sotto=.985):
        """la massa sotto le ciocche: chiude tutto, muore sulla pelle all'attaccatura. Prende dall'immagine il pezzo della cuffia di prima, coi fili sull'orlo"""
        O = dict(v=[], n=[], uv=[], p=[], f=[]); PH = np.linspace(-math.pi, math.pi, n + 1); X = np.zeros((m, n + 1, 3)); W = []
        for i, f in enumerate(np.linspace(.02, 1, m)):
            for k, p in enumerate(PH): d = s.verso(p, f * s.orlo(p) * s.fino); X[i, k] = s.C + d * (s.raggio(d) + max(.25, (s.pieno(d) - s.fondo) * sotto))
        X[:, -1] = X[:, 0]; N = norm(X - s.C); fu = np.linspace(0, 1, n + 1); vv = np.interp(np.linspace(0, 1, m), [0, .86, 1], [0, .60, 1]); 
        if s.SC: from fili import POSTO; x0, x1 = POSTO['fondo']; fu = x0 + (x1 - x0) * (.04 + .92 * (np.arange(n + 1) % 2)); vv = np.linspace(.06, .994, m)      # la calotta liscia e scura sotto le schede: la stessa immagine dei fili, avanti e indietro
        U = np.stack(np.meshgrid(fu, vv), -1); s._posa(X, N, U, [{'head': 1.}] * m, O, False); return O
def rettangolo(uv, r, margine=4 / 2048): a = V(r[0] + margine, r[1] + margine); b = V(r[2] - margine, r[3] - margine); return a + np.asarray(uv) * (b - a)
def unisci(*L):
    O = dict(v=[], n=[], uv=[], p=[], f=[])
    for q in L: o = len(O['v']); [O[k].extend(q[k]) for k in ('v', 'n', 'uv', 'p')]; O['f'] += [tuple(i + o for i in f) for f in q['f']]
    return O
def dritte(O):
    """ogni faccia guarda dove guarda la sua luce"""
    v, n = np.array(O['v']), np.array(O['n']); F = np.array(O['f']); g = np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]); k = (g * n[F].sum(1)).sum(1) < 0; F[k] = F[k][:, ::-1]; ok = np.linalg.norm(g, axis=1) > 1e-3; O['f'] = F[ok].tolist(); return O
def posa(capo, r):
    """fermagli e anelli: devono toccare i capelli, visti di profilo. Per ogni punto dietro la testa (x di lato, z quota) dice quanto il fermaglio va avanti o indietro: griglia di millimetri, chiome.mjs la applica"""
    d = json.load(open(f'{capo.lav}/corpo.json')); B = BVHTree.FromPolygons(np.array(r['v']).tolist(), [tuple(int(i) for i in f) for f in r['f']]); O = {}
    for k, come in capo.pezzi.items():
        if come != 'posa': O[k] = come; continue
        q = capo.via[1:-1][k]; P = []
        for p in d['pezzi']:
            U = np.array(p['uv']).reshape(-1, 2); m = (U[:, 0] >= q[0]) & (U[:, 0] <= q[2]) & (U[:, 1] >= q[1]) & (U[:, 1] <= q[3])
            if p['nome'].startswith('guerriero') and p['opaco'] and m.any(): P.append(np.array(p['v']).reshape(-1, 3)[m][:, [0, 2, 1]] * 1e3)
        P = np.vstack(P); xs = np.arange(-60, 61, 6.); zs = np.arange(math.floor(P[:, 2].min() / 6) * 6 - 6, P[:, 2].max() + 7, 6.); H = np.full((len(zs), len(xs)), np.nan)
        for i, z in enumerate(zs):
            for j, x in enumerate(xs):
                h = B.ray_cast(Vector((x, -400, z)), Vector((0, 1, 0)), 420.); H[i, j] = h[0][1] if h[0] is not None else np.nan
        H = np.where(np.isfinite(H), H, np.nanmax(H)); T = np.pad(H, 1, mode='edge'); T = np.min([T[a:a + len(zs), b:b + len(xs)] for a in range(3) for b in range(3)], 0); T = np.pad(T, 1, mode='edge'); T = np.mean([T[a:a + len(zs), b:b + len(xs)] for a in range(3) for b in range(3)], 0)      # la cima delle ciocche, senza i solchi
        dentro = np.array([P[np.abs(P[:, 2] - z) < 9][:, 1].max() if (np.abs(P[:, 2] - z) < 9).any() else np.nan for z in zs]); ok = np.isfinite(dentro); dentro = np.interp(zs, zs[ok], dentro[ok]); dentro = np.convolve(np.pad(dentro, 1, mode='edge'), [.25, .5, .25], 'valid')
        O[k] = dict(x=xs.tolist(), z=zs.tolist(), d=np.round(np.maximum(T - dentro[:, None] + 2., -24.), 2).tolist()); print(capo.corpo, 'fermaglio', k, 'si sposta da', (T - dentro[:, None])[:, 8:13].min().round(1), 'a', (T - dentro[:, None])[:, 8:13].max().round(1))
    return O
def scrivi(capo, lav, stile, nome='chioma'):
    pezzi = None
    for l in (0, 1, 2):
        if capo.SC: capo.fondo += (0, 2.5, 0)[l]      # con poche file le schede tagliano dritto sulla testa: la calotta sta più in basso
        c = capo.cuffia(*(((32, 10), (20, 7), (14, 5)) if capo.SC else ((40, 12), (26, 8), (16, 6)))[l]); r = capo.rete(l); pezzi = pezzi if l else posa(capo, capo.rete(1) if capo.SC else r); n0, n1 = len(c['v']), len(r['v']); c['uv'] = list(rettangolo(c['uv'], capo.fili or capo.via[0], 0 if capo.fili else 4 / 2048)); r['uv'] = list(rettangolo(r['uv'], capo.fili or capo.via[-1], 0 if capo.fili else 4 / 2048)); O = dritte(unisci(c, r)); v = np.array(O['v']) * 1e-3; n = np.array(O['n']); pesi = []
        for p in O['p']: q = sorted(((k, float(x)) for k, x in p.items() if x > .004), key=lambda x: -x[1])[:4]; t = sum(x for _, x in q); pesi.append([[k, round(x / t, 4)] for k, x in q])
        json.dump({'capelli': {'v': np.round(v[:, [0, 2, 1]], 6).ravel().tolist(), 'n': np.round(n[:, [0, 2, 1]], 4).ravel().tolist(), 'uv': np.round(np.array(O['uv']), 5).ravel().tolist(), 'p': pesi, 'f': np.array(O['f'])[:, ::-1].ravel().tolist()}, 'pezzi': pezzi, 'fili': capo.fili}, open(f'{lav}/{nome}_l{l}.json', 'w')); print(capo.corpo, 'livello', l, 'triangoli', len(O['f']))
