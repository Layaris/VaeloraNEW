"""Ninja e Sciamana: quello che hanno in comune (29/12/2026).
botte(): i colpi ricevuti. Prima ogni reazione era una mossa a sé, scritta quando le guardie erano altre: la Sciamana, colpita, scambiava di colpo piedi e braccia; il Ninja volava indietro di mezzo metro.
Adesso si parte dalla guardia vera, i piedi restano dove sono e il corpo cede come una molla: prima il bacino, poi il petto, la testa in ritardo, le braccia per ultime; passa appena oltre e si ferma.
passi2(): camminata, corsa e fermate con un ferro per mano, tutte e due le braccia mosse dall'animatore."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, norm, liscio, eul
from scheletro import asse, mescola, quat
from vero import Vero, Posa, Fonte, leggi, fondi, misto, osso, A, TRAVERSO, torce
from vero_paio import Paio
from vero_luna import Luna
from vero_due import da_mossa, presa
def molla(t, f, z=.5, da=0.):
    """la spinta di un urto: parte da zero, arriva a uno, torna passando appena oltre. f: volte al secondo; z: quanto è frenata; da: ritardo"""
    w = 2 * math.pi * f; d = w * math.sqrt(1 - z * z); g = lambda x: np.exp(-z * w * x) * np.sin(d * x); x = np.maximum(np.asarray(t, float) - da, 0); picco = math.atan2(math.sqrt(1 - z * z), z) / d; return g(x) / g(picco)
def posa_di(sk, m, i=0):
    """la posa di una mossa nostra a un certo fotogramma, scritta come quelle dell'animatore"""
    W, _ = m.campiona(sk); return da_mossa(sk, W[i], m.info[i]['P'], {k: np.array(m.pose[i][k], float) for k in ('pl', 'pr')})
class _Botta:
    """prende il posto di `originale`: la guardia, spinta. spinta: gradi (indietro +, verso la sinistra, gira verso la sinistra) del petto; dbac: metri del bacino (x, y, z)"""
    def prepara(s, G, spinta, dbac, f, passo, lato, braccia, collo): s.G, s.spinta, s.dbac, s.ff, s.passino, s.lato, s.bracc, s.collo = G, spinta, dbac, f, passo, lato, braccia, collo; return s
    def originale(s, sk, t):
        g, f = s.G, s.ff; b, c, h, m = float(molla(t, f)), float(molla(t, f * .96, .48, .012)), float(molla(t, f * 1.12, .40, .034)), float(molla(t, f * .86, .46, .045)); fine = 1 - float(liscio(s.tot - .16, s.tot - .02, t)); b, c, h, m = (x * fine for x in (b, c, h, m)); q = Posa(); q.__dict__.update(g.__dict__); q.D = dict(g.D)
        i, l, y = s.spinta; Rp = eul(V(-i * .30 * b, l * .30 * b, y * .30 * b)); Rc = eul(V(-i * c, l * c, y * c)); ci, cl, cy = s.collo; Rh = eul(V(-i * .55 * c - ci * h, l * .6 * c + cl * h, y * .35 * c + cy * h))
        for n in list(q.D):
            r = n.split('_')[0]
            if n == 'pelvis': q.D[n] = Rp @ g.D[n]
            elif n in ('spine_01', 'spine_02'): q.D[n] = mescola(Rp, Rc, .33 if n == 'spine_01' else .66) @ g.D[n]
            elif n == 'neck_01': q.D[n] = mescola(Rc, Rh, .5) @ g.D[n]
            elif n == 'head': q.D[n] = Rh @ g.D[n]
            elif r in ('thigh',): q.D[n] = mescola(np.eye(3), Rp, .5) @ g.D[n]
            elif r in ('foot', 'ball', 'calf'): pass
            else: q.D[n] = Rc @ g.D[n]
        for k, seg in (('l', 1), ('r', -1)):
            su, fu = s.bracc.get(k, (0, 0)); B = Rc @ asse(norm(Rc.T @ V(1, 0, 0)), math.radians(-su * m)) @ asse(V(0, 1, 0), math.radians(-seg * fu * m)); s.giri[k].append(B); q.D['upperarm_' + k] = B @ g.D['upperarm_' + k]; q.D['hand_' + k] = B @ g.D['hand_' + k]
            u, v, p = getattr(g, 'braccio_' + k); setattr(q, 'braccio_' + k, (B @ u, B @ v, B @ p)); a, e = getattr(g, 'lama_' + k); setattr(q, 'lama_' + k, (B @ a, B @ e)); u, v, p = getattr(g, 'gamba_' + k); R = mescola(np.eye(3), Rp, .5); setattr(q, 'gamba_' + k, (R @ u, v, R @ p))
        d = V(*s.dbac); q.bac = g.bac + V(d[0] * b, d[1] * b, d[2] * float(molla(t, f * 1.05, .55, .02)) * fine)
        if s.passino:      # un colpo pesante sposta il piede dietro: fa mezzo passo per reggersi, poi torna
            k, x, y, t0, t1, t2, t3 = s.passino; w0, w1 = float(liscio(t0, t1, t)), float(liscio(t2, t3, t)); w = w0 * (1 - w1); z = .07 * math.sin(math.pi * np.clip((t - t0) / (t1 - t0), 0, 1)) + .05 * math.sin(math.pi * np.clip((t - t2) / (t3 - t2), 0, 1)); setattr(q, 'piede_' + k, getattr(g, 'piede_' + k) + V(x * w, y * w, z)); r = float(liscio(t0, t1 + .10, t)) * (1 - float(liscio(t2 - .05, t3 + .05, t))); q.bac = q.bac + V(x * .4 * r, y * .5 * r, -.035 * r)
        return q
    def campiona(s, sk):
        """le mani restano strette come in guardia: il ferro segue il braccio, non si sceglie niente di nuovo"""
        s.giri = {'l': [], 'r': []}; s.scelte = None; s.righe = [None] * s.n; Vero.campiona(s, sk); s.scelte = {}
        for k in 'lr':
            e, g = s.capi[0][k]; s.scelte['e_' + k] = np.array([B @ np.asarray(e, float) for B in s.giri[k][:s.n]]); s.scelte['s_' + k] = np.full(s.n, float(g))
        return s._tutte(sk)
class BottaPaio(_Botta, Paio): pass
class BottaLuna(_Botta, Luna): pass
def botte(sk, G, tipo, mia, piedi, avanti='l', terra=.05, lunga=None, corda=None, k=1.):
    """G: la posa di guardia; mia: come stanno le mani in guardia; piedi: dict b, pl, pr; avanti: il piede davanti (e la spalla che prende il colpo di fronte)."""
    a = 1 if avanti == 'l' else -1; dietro = 'r' if avanti == 'l' else 'l'; altra = dietro; M = {}
    def fa(n, spinta, dbac, d=.35, coda=.30, f=2.25, passo=None, braccia=None, collo=(9, 0, 0), eventi=()):
        x = tipo(n, d, [(0, None, None, 0)], coda=coda, eventi=list(eventi), fine=piedi, colpo=.4 * d, tiene=d + coda - .12, capi=(mia, mia), entra=0., esce=0., polso=1, strada=np.zeros(int((d + coda) * 240) + 4)); x.G0 = G; x.terra = terra
        if lunga: x.lunga = lunga
        x.prepara(G, tuple(v * k for v in spinta), tuple(v * k for v in dbac), f, passo, avanti, braccia or {avanti: (10, 8), dietro: (-6, 10)}, collo)
        if corda: x.corda = corda
        x.campiona(sk); M[n] = x
    # di fronte: cede la spalla davanti, il petto si apre e il mento va giù un istante dopo; il peso finisce sulla gamba dietro
    fa('colpito', (21, 0, 20 * a), (0, .085, -.065), braccia={avanti: (18, 12), dietro: (-8, 14)}, collo=(12, 0, 0))
    # alle spalle: il bacino e il petto vanno avanti, la testa resta indietro
    fa('colpito_dietro', (-15, 0, -10 * a), (0, -.09, -.070), collo=(-22, 0, 0), braccia={avanti: (-8, 10), dietro: (-10, 12)})
    # di lato: il busto si piega dalla parte opposta al colpo e gira con lui
    fa('colpito_sinistra', (5, -18, -18), (-.075, .02, -.060), collo=(2, 9, 6), braccia={'l': (6, 16), 'r': (0, 4)})
    fa('colpito_destra', (5, 18, 18), (.075, .02, -.060), collo=(2, -9, -6), braccia={'r': (6, 16), 'l': (0, 4)})
    fa('colpito_forte', (33, 5 * a, 30 * a), (0, .14, -.12), d=.60, coda=.50, f=1.55, passo=(dietro, -.03 * a, .20, .05, .24, .62, .86), braccia={avanti: (22, 16), dietro: (-10, 18)}, collo=(15, 0, 4 * a), eventi=[(.24 / .6, 'passo')])
    return M
# ---- camminare e correre con un ferro per mano
def scosta(q, D, k, lato):
    """la lama non passa mai davanti al corpo: resta dalla sua parte (come `fuori` in vero.py, per tutte e due le mani)"""
    seg = 1 if k == 'l' else -1; X = D['spine_03'] @ q.D['spine_03'].T; b, w = getattr(q, 'lama_' + k); v = X @ b; g = math.degrees(math.atan2(v[0] * seg, -v[1])); G = X.T @ mv.rz(math.radians(seg * (lato + 8 * math.log1p(math.exp(min((g - lato) / 8, 40))) - g))) @ X
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); p.D['hand_' + k] = G @ q.D['hand_' + k]; setattr(p, 'lama_' + k, (G @ b, G @ w)); return p
VIA_ = ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'presa')
def porta2(m, fonte, lato=None, due=True, mani='lr', vuote=''):
    """Una mossa di gambe già pronta con le braccia dell'animatore. fonte(m, t) -> la posa da cui prenderle."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); v = Vero.__new__(Vero); v.due = due; v.quali = mani; v.vuote = vuote
        for i, D in enumerate(W):
            for n in list(D):
                if n.split('_')[0] in VIA_ and n[-1] in mani: del D[n]
            P = {'Root': sk.H('Root')}
            def testa(n):
                p = sk.o[n][0]
                if p not in P: testa(p)
                P[n] = sk.H('pelvis') + X[i] if n == 'pelvis' else P[p] + D.get(p, np.eye(3)) @ (sk.H(n) - sk.H(p)); return P[n]
            sk.D, sk.P = D, P; info = {}; q = fonte(m, i / m.fps)
            if lato is not None:
                for k in mani:
                    if k not in vuote and (k == 'r' or due): q = scosta(q, D, k, lato(m, i / m.fps) if callable(lato) else lato)
            v._braccia(sk, q, D, P, info, testa); m.info[i].update({k: x for k, x in info.items() if k not in 'bf'})
            for n in sk.ordine:
                if n not in D: D[n] = D[sk.o[n][0]]
        return W, X
    m.campiona = campiona; return m
def china(q, g, mani):
    """le punte più basse di g gradi: camminando un pugnale non si porta dritto davanti a sé"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); R = mv.rx(math.radians(g))
    for k in mani: a, e = getattr(q, 'lama_' + k); setattr(p, 'lama_' + k, (R @ a, R @ e)); p.D['hand_' + k] = R @ q.D['hand_' + k]
    return p
def polso(q, k='r'):
    """passando da una posa bassa a una alta il ferro ruota nel pugno prima di spezzare il polso: il filo si volta verso il prolungamento dell'avambraccio, tanto più quanto più il polso è piegato"""
    v = norm(getattr(q, 'braccio_' + k)[1]); a, e = getattr(q, 'lama_' + k); a = norm(a); e = norm(e - a * (e @ a)); o = v - a * (v @ a); n = float(np.linalg.norm(o)); o = o / max(n, 1e-6)
    w = float(liscio(.62, -.05, math.sin(TRAVERSO) * (a @ v) + math.cos(TRAVERSO) * (e @ v))) * float(liscio(.05, .35, n)); g = math.atan2(np.cross(e, o) @ a, e @ o)
    if w < 1e-4: return q
    R = asse(a, g * w); p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); p.D['hand_' + k] = R @ q.D['hand_' + k]; setattr(p, 'lama_' + k, (a, R @ e)); return p
def fianco(g, k='r'):
    """la posa di passaggio di chi rialza la spada: la mano davanti al fianco, il gomito giù e piegato, la punta che sale. Senza, il braccio passerebbe dritto accanto alla spalla e il gomito scatterebbe"""
    seg = 1 if k == 'l' else -1; u, v = norm(V(seg * .45, .30, -.84)), norm(V(seg * .05, -.95, -.12)); x = norm(u + v); a = norm(V(seg * .10, -.72, .68)); q = Posa(); q.__dict__.update(g.__dict__); setattr(q, 'braccio_' + k, (u, v, .28 * (u - x * (u @ x)))); setattr(q, 'lama_' + k, (a, norm(v - a * (v @ a)))); return q
def passi2(sk, D, mosse, G, passo=lambda q: q, corsa=lambda q: q, due=True, mani='lr', vuote='', mano=lambda q: q):
    """mosse: quelle con le gambe già fatte; G: la mossa di guardia. passo, corsa: ritocchi alla posa delle braccia."""
    f = D + A; F = Fonte(f); cache = {}; M = {m.nome: m for m in mosse}; guardia, fermo = posa_di(sk, G), posa_di(sk, M['fermo'])
    def una(c, t): n = F[c][0] / F.fps; k = (c, round((t % n) * 240)); cache[k] = cache.get(k) or leggi(sk, F, c, t % n); return cache[k]
    def posa(c, t): n = F[c][0] / F.fps; return misto(una(c, t), una(c + '~', t + n / 2)) if due else una(c + '~', t + n / 2) if 'r' in vuote else una(c, t)      # la sinistra fa quello che fa la destra, mezzo giro dopo; a mani vuote la destra fa quello che fa la sinistra
    def fase(m, c):
        n = F[c][0] / F.fps; u = np.arange(48) / 48; d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = np.interp(u, np.linspace(0, 1, len(d)), d); e = np.array([una(c, x * n).piede_l[1] - una(c, x * n).piede_r[1] for x in u]); e -= e.mean(); d = d - d.mean(); return n * int(np.argmax([(d * np.roll(e, -j)).sum() for j in range(48)])) / 48, n
    tempi = {}; armata = 'r' not in vuote
    def di(c, rit):
        def q(m, t):
            if m.nome not in tempi: tempi[m.nome] = fase(m, c)
            o, n = tempi[m.nome]; y = lambda j: posa(c, o + t / m.durata * n + j / 48); return rit(fondi(fondi(y(-1), y(1), .5), y(0), .4))
        return q
    for n, m in M.items():
        if n.startswith('cammina'): porta2(m, di('Walk_F', passo), 10. if armata else None, due, mani, vuote)
        elif n.startswith('corre'): porta2(m, di('Sprint', corsa), 12. if armata else None, due, mani, vuote)
        elif n.startswith(('arresto', 'ferma_')):
            c, rit = ('Sprint', corsa) if n.startswith('arresto') else ('Walk_F', passo); da = rit(posa(c, .23 if n.split('_')[1].startswith('l') else 0.)); a = guardia if n.endswith('g') else fermo
            arriva = lambda m, t: float(liscio(0, m.durata * (.8 if due else .92), t))
            porta2(m, lambda m, t, da=da, a=a: mano(fondi(da, a, arriva(m, t))) if mano is not polso or a is fermo else mano(fondi(fondi(da, fianco(a), float(liscio(0, m.durata * .45, t))), a, float(liscio(m.durata * .18, m.durata * .95, t)))), (lambda m, t: 12 - 110 * arriva(m, t)) if armata else None, due, mani, vuote)      # arrivando, la lama va dove la vuole la posa finale
    return mosse
# ---- le braccia non si rovesciano in un fotogramma
def _media(X, h):
    """media pesata nel tempo, con i bordi tenuti fermi"""
    r = len(h) // 2; Y = np.concatenate([np.repeat(X[:1], r, 0), X, np.repeat(X[-1:], r, 0)]); return np.stack([(Y[i:i + len(h)] * h.reshape(-1, *[1] * (X.ndim - 1))).sum(0) for i in range(len(X))])
def _rot(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def distese(m, soglia=22., s_=.042):
    """Quando il gomito o la mano passano dall'altra parte (il braccio quasi dritto non sa più da che lato si piega) il giro si spalma su qualche fotogramma. La mano resta dov'era; dove non ci sono salti non cambia niente."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); n = len(W); H = sk.H
        if n < 8: return W, X
        P = []
        for i, D in enumerate(W):
            p = {'Root': H('Root')}
            for b in sk.ordine:
                o = sk.o[b][0]
                if b == 'pelvis': p[b] = H(b) + X[i]
                elif o is not None and o in p: p[b] = p[o] + D.get(o, np.eye(3)) @ (H(b) - H(o))
            P.append(p)
        r = max(2, int(round(3 * s_ * m.fps))); h = np.exp(-.5 * (np.arange(-r, r + 1) / m.fps / s_) ** 2); h /= h.sum()
        for l, seg in (('l', 1), ('r', -1)):
            n1, n2, n3 = 'upperarm_' + l, 'lowerarm_' + l, 'hand_' + l; C = [D['spine_03'] for D in W]; a = [p[n1] for p in P]; f = [p[n3] for p in P]; presa_ = [f[i] + W[i][n3] @ sk.presa[l] for i in range(n)]
            Q = np.array([quat(C[i].T @ W[i][n3]) for i in range(n)])
            for i in range(1, n):      # davanti a un salto grande si guarda da dove viene e dove arriva la mano, non il fotogramma prima
                j0, j1 = max(i - 4, 0), min(i + 3, n - 1); salto = abs(Q[i] @ Q[i - 1]) < .7; Q[i] *= (1 if Q[j1] * (1 if Q[j1] @ Q[i] >= 0 else -1) @ Q[j0] >= 0 else -1) if salto else (1 if Q[i] @ Q[i - 1] >= 0 else -1)
            d = [norm(C[i].T @ (f[i] - a[i])) for i in range(n)]; e = [C[i].T @ (P[i][n2] - a[i]) for i in range(n)]; rif = [norm(np.cross(d[0], V(.3, .5, .81)))]; fi, tau = [], []
            for i in range(1, n): x = rif[-1] - d[i] * (rif[-1] @ d[i]); rif.append(norm(x))
            due = lambda i, F, polo: sk.due(H(n1), H(n2), H(n3), a[i], F, polo, V(seg * .2, 1, -.15))
            for i in range(n):
                fi.append(math.atan2(np.cross(rif[i], e[i]) @ d[i], rif[i] @ e[i])); D2 = due(i, f[i], P[i][n2] - a[i])[1]; av = norm(f[i] - P[i][n2]); tau.append(torce(W[i][n2] @ D2.T, av))
            fi, tau = np.unwrap(fi), np.unwrap(tau); g = np.zeros(n)
            for x in (2 * np.degrees(np.arccos(np.clip(np.abs((Q[1:] * Q[:-1]).sum(1)), 0, 1))), np.degrees(np.abs(np.diff(fi))), np.degrees(np.abs(np.diff(tau)))): g[1:] = np.maximum(g[1:], x * m.fps / 60)
            if g.max() <= soglia: continue
            k = np.zeros(n); t = np.arange(n) / m.fps
            for i in np.where(g > soglia)[0]:
                if np.linalg.norm(C[i].T @ (f[i] - a[i]) - C[i - 1].T @ (f[i - 1] - a[i - 1])) > .11: continue      # qui la mano corre davvero: è il taglio
                k = np.maximum(k, (1 - liscio(2.4 * s_, 4 * s_, np.abs(t - t[i] + .5 / m.fps))) * float(liscio(soglia, soglia * 1.4, g[i])))
            k *= liscio(-.001, .05, t) if getattr(m, 'prima', None) else 1; Qm, fm, tm = _media(Q, h), _media(fi, h), _media(tau, h)
            for i in np.where(k > .001)[0]:
                D = W[i]; Dm = C[i] @ _rot(Q[i] * (1 - k[i]) + Qm[i] / np.linalg.norm(Qm[i]) * k[i]); F = presa_[i] - Dm @ sk.presa[l]; an = fi[i] * (1 - k[i]) + fm[i] * k[i]; polo = C[i] @ (rif[i] * math.cos(an) + np.cross(d[i], rif[i]) * math.sin(an))
                D1, D2 = due(i, F, polo); G = a[i] + D1 @ (H(n2) - H(n1)); D2 = asse(norm(D2 @ (H(n3) - H(n2))), tau[i] * (1 - k[i]) + tm[i] * k[i]) @ D2; R = Dm @ D[n3].T
                for b in list(D):
                    if b[-2:] == '_' + l and b.split('_')[0] in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'presa'): D[b] = R @ D[b]
                D[n1], D[n2] = D1, D2
        return W, X
    m.campiona = campiona; return m
def finisci(sk, D, arma, mosse):
    """Ultimo passaggio di mosse.py per Ninja e Sciamana: colpi ricevuti e braccia di camminata e corsa."""
    M = {m.nome: m for m in mosse}; G = M['guardia']
    if arma != 'ventaglio' and 'salto' in M:      # in aria le ginocchia salgono raccolte, prima le gambe pendevano quasi diritte
        for k, alza, y in (('l', .64, -.30), ('r', .50, .24)): p = M['salto'].piedi[k][1]; p.alza, p.y = alza, y
    if arma == 'ventaglio':
        if G.scelte is None: G.campiona(sk)
        nuove = botte(sk, G.originale(sk, 0.), BottaLuna, presa(G.scelte, 0), G.dove(0), avanti='r', lunga=.34)
    else:
        g = posa_di(sk, G); mia = {k: (np.asarray(G.pose[0]['e_' + k], float), float(np.ravel(G.pose[0].get(f's_{k}_', 0.))[0])) for k in 'rl'} if arma != 'spada_ninja' else None
        if mia is None: mia = {k: (np.asarray(G.pose[0]['e_' + k], float), 0.) for k in 'rl'}
        piedi = dict(b=g.bac.copy(), pl=np.array(G.pose[0]['pl'], float), pr=np.array(G.pose[0]['pr'], float))
        nuove = botte(sk, g, BottaLuna if arma == 'spada_ninja' else BottaPaio, mia, piedi, corda=[(0, 9)] if arma == 'arco' else None)
        gambe = [m for m in mosse if m.nome.startswith(('cammina', 'corre', 'arresto', 'ferma_', 'fermo'))]
        if arma == 'pugnali': passi2(sk, D, gambe, G, passo=lambda q: china(q, 13, 'lr'))
        if arma == 'spada_ninja': passi2(sk, D, gambe, G, passo=lambda q: china(q, 13, 'r'), due=False, mano=polso)      # la destra porta la spada, la sinistra pompa libera
        if arma == 'arco': passi2(sk, D, [m for m in gambe if not m.nome.startswith(('arresto', 'ferma_'))], G, due=False, mani='r', vuote='r')      # la destra è vuota: dondola come la mano libera dell'animatore
    mosse = [nuove.pop(m.nome, m) for m in mosse]
    return [distese(m) if arma != 'arco' and not m.ciclo else m for m in mosse]
