"""Le schede dei capelli di Ninja, Eclissario e Sciamana (30/12/2026): strisce strette e curve che seguono la testa e si posano sui vestiti, una calotta scura sotto, i pesi delle ossa e i tre livelli.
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
        # anche le schede già cucite sono capelli, non vestiti: finché contavano come vestiti, a ogni giro la chioma nuova si posava sopra quella di prima e davanti e dietro si allargava a tenda (31/12)
        for p in d['pezzi']:
            v = np.array(p['v']).reshape(-1, 3)[:, [0, 2, 1]] * 1e3; U = np.array(p['uv']).reshape(-1, 2); f = np.array(p['f']).reshape(-1, 3); T, B = np.array(p['capo']), np.array(p['braccio']); chi = [sta(U, q) for q in s.via]; capelli = chi[0] | chi[-1] | (sta(U, d['fili']) if d.get('fili') else False); lega = np.any(chi[1:-1], 0) if len(chi) > 2 else np.zeros(len(U), bool)
            k = ~(capelli | lega)[f].all(1)
            if not p['nome'].startswith('guerriero'): continue
            if p['opaco']: pelle.append((v, f[k & (T[f].min(1) > .5)])); panni.append((v, f[k & (T[f].min(1) <= .5) & (B[f].max(1) < .5)]))
            elif (~capelli).any(): panni.append((v, f[k]))
        bvh = lambda L: BVHTree.FromPolygons(np.vstack([v for v, _ in L]).tolist(), [tuple(int(x) + o for x in q) for (v, f), o in zip(L, np.cumsum([0] + [len(v) for v, _ in L[:-1]])) for q in f])
        s.pelle_, s.panni_ = bvh(pelle), bvh(panni); s.V, s.F = pelle[0]; q = s.V[np.unique(np.vstack([f for _, f in pelle[:1]]))]; q = q[q[:, 2] > 1700]; s.cima = q[:, 2].max(); s.C = V(0, (q[:, 1].max() + q[:, 1].min()) / 2 - 12, s.cima - 88)
        T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'attaccature.json')))[corpo]; s.AT = (np.linspace(-math.pi, math.pi, 73), np.array(T[:0:-1] + T))      # l'attaccatura che la pittura della pelle conosce già
        s.spesso, s.alza = (11., 4.), None; s.SC = []; s.nodo, s.fino, s.fondo, s.pezzi = None, .93, 1.2, {}; s.padiglione = None; s.ciglia = []
    def verso(s, phi, th): return np.stack(np.broadcast_arrays(np.sin(th) * np.sin(phi), np.sin(th) * np.cos(phi), np.cos(th)), -1)
    def raggio(s, d, bvh=None, da=230.):
        """quanto dista la pelle dal centro in quella direzione. L'orecchio non conta: i capelli gli passano dietro, dritti dalla tempia alla nuca; prima lo scavalcavano e la fascia sopra faceva due gomiti"""
        if bvh is None:
            g = abs(math.degrees(math.atan2(d[0], d[1])))
            if 64 < g < 128 and -.75 < d[2] < .42:
                l = 1 if d[0] > 0 else -1; o = math.hypot(d[0], d[1]); k = [s._raggio(V(l * math.sin(math.radians(a)) * o, math.cos(math.radians(a)) * o, d[2])) for a in (64, 128)]; t = (g - 64) / 64.; pari = k[0] * (1 - t) + k[1] * t; x, y = o * math.sin(math.radians(g)), 0; m = float(liscio(64, 74, g) * liscio(128, 116, g) * liscio(.42, .28, d[2])); vero = s._raggio(d); return vero * (1 - m) + min(vero, pari + 1.5) * m
        return s._raggio(d, bvh, da)
    def _raggio(s, d, bvh=None, da=230.):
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
    def sopra(s, p, aria, g=None):
        """i capelli lunghi si posano sui vestiti, davanti e dietro"""
        if p[2] > s.C[2] - 85: return p
        g = g or (1 if p[1] > 30 else -1); h = s.panni_.ray_cast(Vector((p[0], g * 400., p[2])), Vector((0, -g, 0)), 400.)
        if h[0] is None: return p
        D = h[0][1] + g * aria; return V(p[0], D if g * p[1] < g * D else p[1], p[2])
    def lungo(s, z, davanti=False):
        k = float(liscio(1735, 1470, z) if davanti else liscio(1690, 1570, z)); a = .80 * float(liscio(1600, 1480, z)); return {'head': 1 - .9 * k, ('capelli_ciuffo' if davanti else 'capelli_nuca'): (.25 if davanti else .9) * k * (1 - a), 'spine_03': .9 * k * a + (.65 * k * (1 - a) if davanti else 0)}
    def rete(s, livello=0):
        """tutte le ciocche in una maglia sola"""
        O = dict(v=[], n=[], uv=[], p=[], f=[])
        for c in s.SC:
            if c['livello'] >= livello and not (livello == 0 and c.get('lontano')): s._scheda(c, livello, O)
        for X, N, U, l in s.ciglia:
            if l >= livello: s._posa(X, N, U, [{'head': 1.}] * len(X), O, False)
        if s.corpo != 'eclissario_f': O['v'] = [s.dietro(np.asarray(p, float)) for p in O['v']]
        return O
    def dietro(s, p):
        """i capelli tirati indietro passano dietro l'orecchio: dove lo attraversavano spuntavano pezzi di striscia dentro la conca. Dentro la sagoma dell'orecchio, vista di lato, il punto rientra nella testa"""
        if s.padiglione is None:
            from scipy.spatial import Delaunay
            Q = s.V[np.unique(s.F)]; Q = Q[(np.abs(Q[:, 0]) > 55) & (Q[:, 1] > 34) & (Q[:, 1] < 74) & (Q[:, 2] > 1695) & (Q[:, 2] < 1790)]; d = Q - s.C; r = np.linalg.norm(d, axis=1); o = Q[[a - s.raggio(e) > 2.5 for a, e in zip(r, d / r[:, None])]]; m = o[:, 1:].mean(0); s.padiglione = Delaunay(m + (o[:, 1:] - m) * 1.14), np.abs(o[:, 0]).max() + 2.
        T, largo = s.padiglione; return V(math.copysign(min(abs(p[0]), 56.), p[0]), p[1], p[2]) if 50 < abs(p[0]) < largo and T.find_simplex(p[1:]) >= 0 else p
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
    def normale(s, p):
        """dove guarda davvero la massa dei capelli sotto quel punto: la testa non è una palla, e le strisce girate dal centro facevano un contorno a denti"""
        d = norm(p - s.C); a = norm(np.cross(d, V(.3, .2, 1.))); b = np.cross(d, a); q = [norm(d + e * .13) for e in (a, -a, b, -b)]; k = [s.C + e * (s.raggio(e) + s.pieno(e)) for e in q]; n = norm(np.cross(k[0] - k[1], k[2] - k[3])); return n if n @ d > 0 else -n
    def scheda(s, via, w, colonna, livello=0, righe=16, ossa='lungo', agio=1., aria=5., arco=.07, piega=0., v=(0., 1.), colonne=3, liscia=5, specchio=None, verso=None):
        """una striscia stretta e curva con i fili disegnati (fili.py): via come per le ciocche, w larghezza (una o una per punto), colonna il nome della striscia nell'immagine; piega: quanto un orlo sta più alto dell'altro, come le tegole"""
        s.SC.append(dict(via=via, w=w, colonna=colonna, livello=livello, righe=righe, ossa=ossa, agio=agio, aria=aria, arco=arco, piega=piega, v=v, colonne=colonne, liscia=liscia, verso=verso, specchio=s.rs.rand() < .5 if specchio is None else specchio))
    def _scheda(s, c, liv, O):
        from fili import POSTO
        T0 = np.linspace(0, 1, 40); alti = np.array([p[3] if len(p) > 3 else np.nan for p in c['via']]); via = np.array([np.asarray(p, float)[:3] for p in c['via']]); w = np.full(len(via), float(c['w'])) if np.isscalar(c['w']) else np.array(c['w'], float); Q = fila(np.c_[via, w], T0); P, w = s._adagia(Q[:, :3], via, alti), Q[:, 3] * (1, 1.25, 1.9)[liv]
        giu = P[P[:, 2] < s.C[2] - 85, 1]; lato = None if not len(giu) else 1 if giu.mean() > 30 else -1      # ogni ciocca cade tutta davanti o tutta dietro la spalla: metà e metà si piegava di traverso, a pettine
        for giro in range(2):
            P = np.array([(lambda q: q if c['ossa'] == 'testa' else s.sopra(q, c['aria'], lato))(s.fuori(p, c['agio'] * min(1, .15 + 4 * t))) if i > 1 else p for i, (t, p) in enumerate(zip(T0, P))])
            for _ in range(c['liscia']): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
        ax = np.stack([0 * P[:, 0], np.full(len(P), s.C[1]), np.minimum(P[:, 2], s.C[2])], 1); R = norm(P - ax) if c['verso'] is None else norm(c['verso'](P) if callable(c['verso']) else np.tile(c['verso'], (len(P), 1)))
        if c['verso'] is None: k = liscio(s.C[2] - 62, s.C[2] - 25, P[:, 2])[:, None]; R = norm(R * (1 - k) + k * np.array([s.normale(p) if q > 0 else r for p, q, r in zip(P, k[:, 0], R)]))
        T = norm(np.gradient(P, axis=0)); B = norm(np.cross(T, R))
        for _ in range(4): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); K = c['colonne'] if liv < 2 else 2; n = max(3, int(round(c['righe'] * (1, s.righe1, .40)[liv]))); giro = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) + 30. * np.linalg.norm(np.diff(T, axis=0), axis=1))]; tt = np.interp(np.linspace(0, 1, n), giro / giro[-1], T0) if c['righe'] != 16 else np.interp(np.linspace(0, 1, n), [0, .62 if c['ossa'] == 'lungo' else .50, 1], [0, .36, 1]); I = lambda A: np.stack([np.interp(tt, T0, A[:, i]) for i in range(A.shape[1])], 1)
        P, B, N, R, w = I(P), norm(I(B)), norm(I(N)), norm(I(R)), np.interp(tt, T0, w); a = np.linspace(-1, 1, K); X = P[:, None] + B[:, None] * (a * w[:, None] / 2)[..., None] + N[:, None] * (w[:, None] * (c['arco'] * (1 - a * a) + c['piega'] * a) * np.clip(tt * 6, .15, 1)[:, None])[..., None]
        no = norm(R[:, None] * .85 + N[:, None] * .30 + B[:, None] * (a * .20)[None, :, None])      # la luce è quella della testa, non della striscia: le strisce vicine si fondono
        x0, x1 = POSTO[c['colonna']]; f = (a + 1) / 2; f = 1 - f if c['specchio'] else f; U = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * (.02 + .96 * f))[None], np.interp(tt, (0, 1) if len(c['v']) == 2 else (0, .05, 1), np.clip(c['v'], .006, .994))[:, None]), -1)
        pesi = {'testa': lambda t, p: {'head': 1.}, 'ciuffo': lambda t, p: {'head': 1 - .8 * t ** 1.3, 'capelli_ciuffo': .8 * t ** 1.3}, 'lungo': lambda t, p: s.lungo(p[2]), 'davanti': lambda t, p: s.lungo(p[2], True)}.get(c['ossa'], c['ossa']); s._posa(X, no, U, [pesi(float(t), p) for t, p in zip(tt, P)], O, False)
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
        if capo.corpo.startswith('ninja'): z = v[:, 2]; v[:, 2] = np.where(z > 1.874, 1.874 + .010 * np.tanh((z - 1.874) / .010), z)      # oltre 1,887 m il file del corpo non sa scrivere
        json.dump({'capelli': {'v': np.round(v[:, [0, 2, 1]], 6).ravel().tolist(), 'n': np.round(n[:, [0, 2, 1]], 4).ravel().tolist(), 'uv': np.round(np.array(O['uv']), 5).ravel().tolist(), 'p': pesi, 'f': np.array(O['f'])[:, ::-1].ravel().tolist()}, 'pezzi': pezzi, 'fili': capo.fili}, open(f'{lav}/{nome}_l{l}.json', 'w')); print(capo.corpo, 'livello', l, 'triangoli', len(O['f']))
