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
VENTO = {'cammina': (.80, .60), 'corre': (3.6, .45)}      # metri al secondo in faccia quando si cammina e si corre, e quanto va a folate
def stoffa(g, clip, d, seq, A, mondo, T, F, ciclo):
    """Un telo vero: punti legati fra loro, peso, aria che lo gonfia e lo frena, urti con busto, gambe e braccia. Restituisce per ogni colonna di ossa i giri di ogni tratto."""
    Z0 = np.array(g['rete'], float); C, R = Z0.shape[:2]; col = g['colonne']; pt = Z0.reshape(-1, 3); ix = np.arange(C * R).reshape(C, R); leg = []; pa = g['padre']
    def lega(a, b, k, k2): a, b = a.ravel(), b.ravel(); leg.append((a, b, np.linalg.norm(pt[a] - pt[b], axis=1), k, k2))      # k: quanto resiste se lo si tira, k2: se lo si chiude
    for p in (0, 1): lega(ix[:, p:-1:2], ix[:, p + 1::2], 1., 1.); lega(ix[p:-1:2, 1:], ix[p + 1::2, 1:], .9, .5)
    for p in (0, 1): lega(ix[p:-1:2, :-1], ix[p + 1::2, 1:], .02, .0); lega(ix[p:-1:2, 1:], ix[p + 1::2, :-1], .02, .0)
    lega(ix[:, :-2], ix[:, 2:], 0., .06); lega(ix[:-2, 1:], ix[2:, 1:], 0., .5 if clip == 'corre' else .22)
    lung = np.cumsum(np.r_['1', np.zeros((C, 1)), np.linalg.norm(np.diff(Z0, axis=1), axis=2)], axis=1); fermi = ix[:, 0]; w = np.ones(C * R); w[fermi] = 0; su_ = ix.copy(); P = 8; dt = 1 / HZ / P; fine = d['fine']; giri = lambda k: 2 * np.pi * max(1, round(fine * k)) / fine; x = xp = None; fuori = np.zeros((F, len(col), R - 1, 3, 3)); cc, rr = np.meshgrid(np.linspace(0, 1, C), np.linspace(0, 1, R), indexing='ij'); cc, rr = cc.ravel(), rr.ravel(); primo = len(seq) - F; r0 = g.get('raggio', .012)
    for k, f in enumerate(seq):
        f0 = seq[k - 1] if k else f; f0 = f - 1 if ciclo and f0 > f else f0; f0 = max(f0, 0)
        for s in range(P):
            u = (s + 1) / P; M = A[f0] * (1 - u) + A[f] * u; te = pt @ M[:3, :3].T + M[:3, 3]
            if x is None: x = te.copy(); xp = te.copy()
            t = (k - primo + u) / HZ; v = (x - xp) * np.exp(-(5. if clip == 'corre' else 1.8) * dt); av = orto(M[:3, :3])[:, 2]; v[x[:, 1] < r0 + .003] *= .72
            if ciclo and clip != 'fermo': b, q = VENTO[clip]; o1 = giri(2 / fine); aria = np.stack([.35 * q * np.sin(o1 * t - 3.1 * rr + 2.2 * cc), .25 * q * np.sin(2 * o1 * t - 5 * rr), -b - q * np.sin(o1 * t - 3.6 * rr + 1.7 * cc) - .4 * q * np.sin(2 * o1 * t - 6.3 * rr - 2.6 * cc)], 1)
            else: raf = .55 * np.sin(giri(.23) * t - 1.5 * rr + .9 * cc) + .35 * np.sin(giri(.41) * t - 2.2 * rr - 1.3 * cc + 1) + .16 * np.sin(giri(1.1) * t - 4 * rr + 2.4 * cc); aria = np.stack([.55 * np.sin(giri(.17) * t - rr) + .5 * raf, 0 * rr, -.45 - .75 * raf], 1)
            aria = aria * (.45 + .55 * rr)[:, None]      # in alto lo ripara la schiena
            G_ = x.reshape(C, R, 3); du = np.gradient(G_, axis=0); dv = np.gradient(G_, axis=1); no = np.cross(du, dv).reshape(-1, 3); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9); re = aria - (x - xp) / dt; fn = (re * no).sum(1); ac = g.get('aria', .62) * np.clip(fn * np.abs(fn), -38, 38)[:, None] * no + .10 * re; ac[:, 1] += G; de = orto(M[:3, :3])[:, 0]; fu_ = (x - te) @ de; ac -= (g.get('centro', 24.) * np.sign(fu_) * np.maximum(np.abs(fu_) - .05 * rr, 0) + (9. if clip == 'corre' else 4.5) * (((x - xp) / dt) @ de))[:, None] * de      # le spalle ondeggiano a destra e a sinistra, il telo le segue senza sbandierare di lato
            xp = x.copy(); x = x + v + ac * dt * dt; x[fermi] = te[fermi]
            def dove_(o, f_):      # un osso, oppure un punto fermo rispetto a un osso
                return mondo[o][f_][:3, 3] if isinstance(o, str) else (mondo[o[0]][f_] @ g['inv'][o[0]] @ np.array([*o[1], 1.]))[:3]
            cap = [(dove_(o, f0) * (1 - u) + dove_(o, f) * u, dove_(o2, f0) * (1 - u) + dove_(o2, f) * u, r, davanti) for o, o2, r, davanti in g['capsule']]
            for _ in range(7):
                for a, b, l, kt, kc in leg:
                    e = x[b] - x[a]; h = np.maximum(np.linalg.norm(e, axis=1), 1e-9); q = (h - l) / h; q = q * np.where(q > 0, kt, kc); wa, wb = w[a], w[b]; e *= (q / np.maximum(wa + wb, 1))[:, None]; x[a] += e * wa[:, None]; x[b] -= e * wb[:, None]
                for c1, c2, r, davanti in cap:
                    d_ = c2 - c1; tt = np.clip((x - c1) @ d_ / max(d_ @ d_, 1e-9), 0, 1)[:, None]; e = x - c1 - tt * d_
                    if davanti: q = e @ av; e = e - np.where((q > -.02) & (np.linalg.norm(e, axis=1) < r + .10), q + .02, 0)[:, None] * av      # chi finisce davanti torna dietro, non esce dall'altra parte
                    h = np.maximum(np.linalg.norm(e, axis=1), 1e-6); z = (h < r + r0) & (w > 0); x[z] = (c1 + tt * d_)[z] + e[z] / h[z, None] * (r + r0)
                e = x.reshape(C, R, 3) - x.reshape(C, R, 3)[:, :1]; h = np.maximum(np.linalg.norm(e, axis=2), 1e-9); q = np.minimum(1, 1.015 * lung / h); x = (x.reshape(C, R, 3)[:, :1] + e * q[..., None]).reshape(-1, 3); z = w > 0; alto_ = te[fermi][:, 1].mean() - (.10 + .22 * lung.ravel()) * np.clip(orto(M[:3, :3])[1, 1] * 2 - 1, 0, 1) ** .5; q = z & (x[:, 1] > alto_) & (alto_ > .5); x[q, 1] += (alto_[q] - x[q, 1]) * .25; x[z, 1] = np.maximum(x[z, 1], r0)      # è lana pesante: in un giro si apre, ma non finisce sopra la testa; x[fermi] = te[fermi]
            gi = x - xp; h = np.linalg.norm(gi, axis=1); q = h > 14 * dt; xp[q] = x[q] - gi[q] / h[q, None] * 14 * dt
        if k >= primo:
            G_ = x.reshape(C, R, 3); du = np.gradient(G_, axis=0); du0 = np.gradient(Z0, axis=0)
            base = lambda e, l: (lambda e, l: np.stack([e, l, np.cross(e, l)], 1))(unita(e), unita(l - unita(e) * (l @ unita(e))))
            for ci, c in enumerate(col):
                for i in range(R - 1): fuori[k - primo, ci, i] = base(G_[c, i + 1] - G_[c, i], du[c, i] + du[c, i + 1]) @ base(Z0[c, i + 1] - Z0[c, i], du0[c, i] + du0[c, i + 1]).T
    n = len(g['ossa']) // len(col); return fuori[:, :, :, :, :] if n == R - 1 else None
def simula(dove, pose, ossa, gruppi):
    """gruppi: [{padre, ossa:[nomi], punti:[n+1 punti a riposo], tipo, ...}] in ordine; restituisce ossa con t e q a riposo e le tracce."""
    dove = {o: np.array(m).reshape(4, 4).T for o, m in zip(ossa, dove)}; lista, mosse = [], {}
    teli = gruppi; gruppi = []
    for g in teli:      # un telo sono tante catene fianco a fianco, che si muovono insieme
        if g.get('tipo') != 'stoffa': gruppi.append(g); continue
        n = len(g['ossa']) // len(g['colonne']); gruppi += [dict(g, ossa=g['ossa'][i * n:i * n + n], punti=g['rete'][c], tipo='telo', telo=g, quale=i) for i, c in enumerate(g['colonne'])]
    for g in gruppi:
        pt = [np.array(p, float) for p in g['punti']]; pa = g['padre']
        for i, n in enumerate(g['ossa']): M = np.linalg.inv(dove[pa]) @ np.block([[np.eye(3), pt[i][:, None]], [np.zeros((1, 3)), 1]]); lista.append(dict(nome=n, padre=pa, t=M[:3, 3].tolist(), q=quat(M[:3, :3]).tolist())); dove[n] = np.block([[np.eye(3), pt[i][:, None]], [np.zeros((1, 3)), 1]]); pa = n
    for intera, d in pose.items():      # '~b' = la stessa mossa nella seconda coreografia
        clip = intera.split('~')[0]
        Q = np.array(d['quadri']).reshape(len(d['quadri']), len(ossa), 4, 4).transpose(0, 1, 3, 2); F = len(Q); mondo = {o: Q[:, i] for i, o in enumerate(ossa)}; T = np.linspace(0, d['fine'], F); fuori = {}
        ciclo = clip in CICLI; seq = list(range(F - 1)) * 5 + [F - 1] if ciclo and F > 2 else [0] * 60 + list(range(F)); primo = len(seq) - F
        if ciclo and F < 40: seq = list(range(F - 1)) * 12 + [F - 1]; primo = len(seq) - F
        gia = None
        for g in gruppi:
            pa = g['padre']; inv0 = np.linalg.inv(dove[pa]); pt = np.array(g['punti'], float); n = len(g['ossa']); L = np.linalg.norm(np.diff(pt, axis=0), axis=1); d0 = np.diff(pt, axis=0) / L[:, None]; A = [mondo[pa][k] @ inv0 for k in range(F)]   # da riposo a mondo, seguendo il padre
            rr = g.get('raggio', .01); rr = np.full(n + 1, rr) if np.isscalar(rr) else np.array(rr); rig = g.get('rigido', 0.); att = g.get('attrito', .985); sfere = [(o, r) for o, r in g.get('sfere', [])]; aria = g.get('aria', .62); fuoriR = np.zeros((F, n, 3, 3)); tipo = g.get('tipo', 'catena'); x = xp = None; av = np.array(g.get('trav', (1, 0, 0)), float)
            if tipo == 'telo':
                if g['quale'] == 0: seq_ = seq[-(F + min(F - 1, 90)):] if ciclo and F > 90 else seq; gia = stoffa(dict(g['telo'], inv={o: np.linalg.inv(dove[o]) for o in ossa}), clip, d, seq_, A, mondo, T, F, ciclo); print('  telo', intera, flush=True)
                fuoriR = gia[:, g['quale']]
            for k, f in enumerate(seq if tipo != 'telo' else []):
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
