"""Il moto dei pezzi delle varianti: quello che pende dondola, quello che sta dritto cade quando il mostro muore, niente passa sotto terra.
Ogni pezzo mobile ha un osso suo; qui si calcola una volta sola come gira in ogni mossa e varianti.mjs lo scrive nel modello."""
import json
import numpy as np
HZ, SOTTO, G = 30, 6, -9.81
CICLI = {'fermo', 'cammina', 'corre'}
unita = lambda a: a / max(np.linalg.norm(a), 1e-9)
def ruota(a, b):
    """Rotazione piu' corta che porta a in b."""
    v, c = np.cross(a, b), float(a @ b)
    if c < -.9999: k = unita(np.cross(a, [1, 0, 0]) if abs(a[0]) < .9 else np.cross(a, [0, 1, 0])); return 2 * np.outer(k, k) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1 + R[i, i] - R[j, j] - R[k, k], 1e-12)) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    q = np.array(q); return q / np.linalg.norm(q)
def orto(M): u, _, v = np.linalg.svd(M); return u @ v
liscio = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def molle(clip, x):
    """Quanto il corpo ha smesso di reggere: 0 in piedi, 1 morto a terra."""
    return liscio(.12, .42, x) if clip == 'morte' else 1 - liscio(.30, .75, x) if clip == 'rialza' else 0.
def simula(dove, pose, ossa, gruppi):
    """gruppi: [{padre, ossa:[nomi], punti:[n+1 punti a riposo], tipo, ...}] in ordine; restituisce ossa con t e q a riposo e le tracce."""
    dove = {o: np.array(m).reshape(4, 4).T for o, m in zip(ossa, dove)}; lista, mosse = [], {}
    for g in gruppi:
        pt = [np.array(p, float) for p in g['punti']]; pa = g['padre']
        for i, n in enumerate(g['ossa']): M = np.linalg.inv(dove[pa]) @ np.block([[np.eye(3), pt[i][:, None]], [np.zeros((1, 3)), 1]]); lista.append(dict(nome=n, padre=pa, t=M[:3, 3].tolist(), q=quat(M[:3, :3]).tolist())); dove[n] = np.block([[np.eye(3), pt[i][:, None]], [np.zeros((1, 3)), 1]]); pa = n
    for intera, d in pose.items():      # '~b' = la stessa mossa nella seconda coreografia
        clip = intera.split('~')[0]
        Q = np.array(d['quadri']).reshape(len(d['quadri']), len(ossa), 4, 4).transpose(0, 1, 3, 2); F = len(Q); mondo = {o: Q[:, i] for i, o in enumerate(ossa)}; T = np.linspace(0, d['fine'], F); fuori = {}
        ciclo = clip in CICLI; seq = list(range(F - 1)) * 5 + [F - 1] if ciclo and F > 2 else [0] * 60 + list(range(F)); primo = len(seq) - F
        if ciclo and F < 40: seq = list(range(F - 1)) * 12 + [F - 1]; primo = len(seq) - F
        for g in gruppi:
            pa = g['padre']; inv0 = np.linalg.inv(dove[pa]); pt = np.array(g['punti'], float); n = len(g['ossa']); L = np.linalg.norm(np.diff(pt, axis=0), axis=1); d0 = np.diff(pt, axis=0) / L[:, None]; A = [mondo[pa][k] @ inv0 for k in range(F)]   # da riposo a mondo, seguendo il padre
            rr = g.get('raggio', .01); rr = np.full(n + 1, rr) if np.isscalar(rr) else np.array(rr); rig = g.get('rigido', 0.); att = g.get('attrito', .985); sfere = [(o, r) for o, r in g.get('sfere', [])]; aria = g.get('aria', .0); fuoriR = np.zeros((F, n, 3, 3)); tipo = g.get('tipo', 'catena'); x = xp = None; av = np.array(g.get('trav', (1, 0, 0)), float)
            for k, f in enumerate(seq):
                f0 = seq[k - 1] if k else f; f0 = f - 1 if ciclo and f0 > f else f0; f0 = 0 if f0 < 0 else f0
                for s in range(SOTTO if tipo != 'api' else 1):
                    u = (s + 1) / SOTTO; M = A[f0] * (1 - u) + A[f] * u; te = pt @ M[:3, :3].T + M[:3, 3]; lam = molle(clip, (f0 * (1 - u) + f * u) / (F - 1)); dt = 1 / HZ / SOTTO
                    if x is None: x = te.copy(); xp = te.copy()
                    v = (x - xp) * att ** (1 / SOTTO * 6 / 6); terra = x[:, 1] <= rr + .002; v[terra] *= .80; xp = x.copy(); tt = (k + u) / HZ; w = aria * np.array([np.sin(tt * 2 * np.pi * (round(d['fine'] * .5) or 1) / d['fine']), 0, .6 * np.sin(tt * 2 * np.pi * (round(d['fine'] * .75) or 1) / d['fine'] + 1)]) if clip.startswith('fermo') else np.array([0, 0, -aria * {'cammina': 1.2, 'corre': 3.5}.get(clip, 0)])
                    x = x + v + (np.array([0, G * g.get('peso', 1.), 0]) + w) * dt * dt; x[0] = te[0]
                    for _ in range(8 if n > 1 else 3):
                        for i in range(n):
                            e = x[i + 1] - x[i]; h = np.linalg.norm(e) or 1e-6; q = e * (1 - L[i] / h)
                            if i == 0: x[1] -= q
                            else: x[i] += q / 2; x[i + 1] -= q / 2
                        for o, r in sfere:
                            c = mondo[o][f][:3, 3]; e = x[1:] - c; h = np.linalg.norm(e, axis=1); z = h < r + rr[1:]; x[1:][z] = c + e[z] / h[z, None] * (r + rr[1:][z, None])
                        if g.get('cono'):      # roba pesante: non si alza mai oltre tanti radianti dalla verticale (vicino a terra invece si stende)
                            co_ = g['cono'] + (1.5 - g['cono']) * (1 - liscio(.45, .70, x[0, 1]))
                            for i in range(n):
                                b_ = unita(x[i + 1] - x[i]); an_ = np.arccos(np.clip(-b_[1], -1, 1))
                                if an_ > co_: pe_ = unita(b_ * np.array([1., 0, 1])); x[i + 1] = x[i] + (np.array([0, -np.cos(co_), 0]) + pe_ * np.sin(co_)) * L[i]
                        for o, o2, r in g.get('capsule', []):      # gambe, busto e braccia per tutta la loro lunghezza, non solo alle giunture
                            c, c2 = mondo[o][f][:3, 3], mondo[o2][f][:3, 3]; d_ = c2 - c; t_ = np.clip((x[1:] - c) @ d_ / max(d_ @ d_, 1e-9), 0, 1)[:, None]; e = x[1:] - c - t_ * d_; h = np.maximum(np.linalg.norm(e, axis=1), 1e-6); z = h < r + rr[1:]; x[1:][z] = (c + t_ * d_)[z] + e[z] / h[z, None] * (r + rr[1:][z, None])
                        if g.get('dietro'):      # resta dalla parte della schiena: (osso, z a riposo del piano)
                            o, z0 = g['dietro']; B = mondo[o][f] @ np.linalg.inv(dove[o]); av_ = B[:3, :3] @ np.array([0, 0, 1.]); c = (B @ np.array([0, pt[0][1], z0, 1.]))[:3]; h = (x[1:] - c) @ av_; x[1:] -= np.maximum(h, 0)[:, None] * av_
                        x[1:, 1] = np.maximum(x[1:, 1], rr[1:])
                    if g.get('piega'):      # due tratti vicini non si chiudono mai a forbice
                        for i in range(1, n):
                            a_, b_ = unita(x[i] - x[i - 1]), unita(x[i + 1] - x[i]); an_ = np.arccos(np.clip(a_ @ b_, -1, 1))
                            if an_ > g['piega']: pe_ = unita(b_ - a_ * (a_ @ b_)); x[i + 1] = x[i] + (a_ * np.cos(g['piega']) + pe_ * np.sin(g['piega'])) * L[i]
                    # tenuta: 1 = segue il corpo, 0 = pende e basta
                    ten = rig * (1 - lam) if g.get('cede') else rig
                    if ten > 0:
                        R = np.eye(3) if False else None; y = x[0]; Rm = orto(M[:3, :3])
                        for i in range(n): di = Rm @ d0[i]; e = unita(x[i + 1] - y); e = unita(e * (1 - ten) + di * ten) if ten < .999 else di; y2 = y + e * L[i]; y2[1] = max(y2[1], rr[i + 1]); y2 = y + unita(y2 - y) * L[i]; x[i + 1] = y2; y = y2
                if k >= primo:
                    j = k - primo; Rm = orto(A[f][:3, :3]); R = Rm
                    for i in range(n):
                        e = unita(x[i + 1] - x[i])
                        if tipo == 'api': a = 2 * np.pi * j / (F - 1) * (max(1, round(d['fine'] / 5)) if d['fine'] > 1.5 else 0); ca, sa = np.cos(a), np.sin(a); fuoriR[j, i] = np.array([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]]); continue
                        R = ruota(R @ d0[i], e) @ R
                        if g.get('stendi') and lam > 0:   # la traversa si mette in piano mentre cade
                            w_ = R @ av; w_ = w_ - e * (w_ @ e); pi = np.cross(e, [0, 1, 0]); pi = pi if np.linalg.norm(pi) > .05 else w_; pi = unita(pi) * (1 if pi @ w_ >= 0 else -1); R = ruota(unita(w_), unita(unita(w_) * (1 - lam) + pi * lam)) @ R
                        fuoriR[j, i] = R
            if ciclo:   # la fine torna identica all'inizio
                for i in range(n):
                    dq = fuoriR[0, i] @ fuoriR[-1, i].T; q = quat(dq)
                    for j in range(F): k_ = liscio(.5, 1, j / (F - 1)); q2 = q * k_ + np.array([0, 0, 0, 1.]) * (1 - k_); q2 /= np.linalg.norm(q2); fuoriR[j, i] = rmat(q2) @ fuoriR[j, i]
            pw = [orto(mondo[pa][j][:3, :3]) for j in range(F)]; pos = [(A[j] @ np.append(pt[0], 1))[:3] for j in range(F)]
            for i, nome in enumerate(g['ossa']):
                loc = []; 
                for j in range(F): q = quat(pw[j].T @ fuoriR[j, i]); q = -q if loc and q @ loc[-1] < 0 else q; loc.append(q)
                W = np.tile(np.eye(4), (F, 1, 1)); W[:, :3, :3] = fuoriR[:, i]; W[:, :3, 3] = pos; mondo[nome] = W; pos = [pos[j] + fuoriR[j, i] @ (pt[i + 1] - pt[i]) for j in range(F)]; pw = [fuoriR[j, i] for j in range(F)]
                fuori[nome] = loc
        passo = 2 if F > 40 else 1; ix = sorted(set(list(range(0, F, passo)) + [F - 1])); mosse[intera] = dict(t=T[ix].round(4).tolist(), ossa={n: np.array(q)[ix].round(5).ravel().tolist() for n, q in fuori.items()})
    return dict(ossa=lista, mosse=mosse)
def rmat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
