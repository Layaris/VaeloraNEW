"""Mattoni degli abiti: gusci dal corpo, maniche, gonne, pannelli, fasce, calzoni a sbuffo, stivali. Tutto ricavato dal corpo in posa e simulato."""
import os, math, hashlib, pickle, copy
import numpy as np
from geo import *
from stoffa import *
MEMORIA = [None]          # cartella dove si conservano le simulazioni già fatte
def ricorda(chiave, f):
    """Una simulazione uguale non si rifà: si rilegge."""
    h = hashlib.md5(); 
    def giu(x):
        if isinstance(x, np.ndarray): h.update(np.round(x, 5).astype(np.float32).tobytes())
        elif isinstance(x, (list, tuple)): h.update(b'['); [giu(i) for i in x]
        elif isinstance(x, dict): [(giu(k), giu(x[k])) for k in sorted(x)]
        else: h.update(repr(x).encode())
    giu(chiave); p = os.path.join(MEMORIA[0], h.hexdigest() + '.pkl')
    if os.path.exists(p): return pickle.load(open(p, 'rb'))
    r = f(); pickle.dump(r, open(p, 'wb')); return r
def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p
def pesi_corpo(c, p, solo=None, giri=2):
    """Pesi del corpo vicino, sfumati lungo la stoffa."""
    w = c.pesi(p.v)
    if solo: 
        w = {k: x for k, x in w.items() if k.startswith(solo)}; t = np.maximum(sum(w.values()), 1e-9); w = {k: x / t for k, x in w.items()}
    if giri:
        a = np.array([(q[i], q[(i+1) % len(q)]) for q in p.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]]); g = np.maximum(np.bincount(a[:, 0], minlength=len(p.v)), 1)
        for k in w:
            for _ in range(giri): w[k] = .5 * w[k] + .5 * np.bincount(a[:, 0], w[k][a[:, 1]], len(p.v)) / g
    p.pesi = w; return p

# ------------------------------------------------------------------ gusci dal corpo
def parte_corpo(c, nome, tieni, mat, **k):
    """Pezzo dalle facce del corpo scelte, con le UV del corpo portate in metri."""
    ke, v, uv, f, pes = {}, [], [], [], []
    for i in np.where(tieni)[0]:
        q = []
        for vi, u in zip(c.f[i], c.uv[i]):
            key = (vi, round(u[0], 5), round(u[1], 5))
            if key not in ke: ke[key] = len(v); v.append(c.v[vi]); uv.append(u); pes.append(vi)
            q.append(ke[key])
        f.append(tuple(q))
    v, uv = np.array(v), np.array(uv); d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]
    a3 = sum(np.linalg.norm(np.cross(v[q[2]] - v[q[0]], v[q[-1]] - v[q[1]])) for q in f); au = sum(abs(d2(uv[q[2]] - uv[q[0]], uv[q[-1]] - uv[q[1]])) for q in f); ku = math.sqrt(a3 / au); uv = uv * V(ku, -ku)
    p = Pezzo(nome, v, f, uv, mat, {n: w[pes] for n, w in c.w.items() if w[pes].max() > .001}, **k); p.dal_corpo = np.array(pes); p.kuv = (ku, uv.min(0)); return p
def centri(c): return np.array([c.v[list(q)].mean(0) for q in c.f])
def braccio_t(c, P, k):
    """Quanto un punto è lungo il braccio k: 0 spalla, 1 gomito, 2 polso; e la distanza dall'asse."""
    S, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); out = np.full(len(P), 9.); t = np.zeros(len(P))
    for i, (a, b) in enumerate(((S, E), (E, W))):
        u = ((P - a) @ (b - a)) / ((b - a) @ (b - a)); lo, hi = (-9, 1) if i == 0 else (0, 9); u = np.clip(u, lo, hi); d = np.linalg.norm(P - (a + np.clip(u, 0, 1)[:, None] * (b - a)), axis=1); q = d < out; t = np.where(q, i + u, t); out = np.where(q, d, out)
    return t, out
def zona(c, P=None):
    """Per ogni punto del corpo (o vicino) la parte dominante: 'testa', 'busto', 'braccio_l', 'mano_l', 'gamba_l'..."""
    nomi = list(c.w); M = np.stack([c.w[k] for k in nomi], 1); return np.array(nomi)[M.argmax(1)]

def salda(v): _, a, b = np.unique(np.round(v, 5), axis=0, return_index=True, return_inverse=True); return a, b.ravel()
def guscio(c, nome, campo, off, mat, tieni, lisci=6, div=2, agio=.05, fermo=None, urti=None, passi=30, piega=.3, tira=14, massa=.22, gonfio=None, prima=None, **k):
    """Stoffa cucita sul corpo: guscio allargato, tagliato dove campo > 0, infittito e simulato."""
    p = parte_corpo(c, nome, tieni, mat, **k); vs = liscia(c.v, c.f, lisci, .5); n = normali_vertici(vs, c.f); o = off(c.v) if callable(off) else off; vs = vs + n * np.broadcast_to(o, (len(vs),))[:, None]; p.v = vs[p.dal_corpo]
    dal = p.dal_corpo; ritaglia(p, campo(c.v[dal], p.v)); 
    def fai():
        q = copy.deepcopy(p); 
        for _ in range(div): suddividi(q)
        a, b = salda(q.v); f = [tuple(b[i] for i in x) for x in q.f]; f = [x for x in f if len(set(x)) == len(x)]; w = q.v[a]; e = {}
        for x in f:
            for i in range(len(x)):
                j, l = x[i], x[(i+1) % len(x)]
                if (l, j) in e: e.pop((l, j))
                else: e[(j, l)] = 1
        orlo = np.zeros(len(w), bool); orlo[[i for x in e for i in x]] = True; w = liscia(w, f, 4, .5, orlo); fe = fermo(w, orlo) if fermo else orlo.astype(float)
        if passi: w = simula(w, f, fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, agio=agio, piega=piega, tira=tira, massa=massa)
        return w[b], q.f, q.uv
    v, f, uv = ricorda(('guscio', nome, p.v, p.f, agio, passi, piega, tira, massa, div, prima or 0, [u[0] for u in (urti or [])], fermo(p.v, np.zeros(len(p.v), bool)) if fermo else 0), fai); p.fitta = (v, f, uv); p.v = v[:len(p.v)]; return p

def bordi(p):
    """Anelli di contorno del pezzo, come elenchi ordinati di posizioni."""
    a, b = salda(p.v); e = {}
    for q in p.f:
        x = [b[i] for i in q]
        for i in range(len(x)):
            j, l = x[i], x[(i+1) % len(x)]
            if j == l: continue
            if (l, j) in e: e.pop((l, j))
            else: e[(j, l)] = 1
    s = {}; [s.setdefault(j, []).append(l) for j, l in e]; out = []
    while s:
        i = next(iter(s)); g = [i]
        while i in s:
            n = s[i].pop()
            if not s[i]: s.pop(i)
            if n == g[0]: break
            g.append(n); i = n
        out.append(p.v[a[g]])
    return sorted(out, key=lambda x: -len(x))

# ------------------------------------------------------------------ maniche, gonne, pannelli
def manica(c, k, nome, mat, t0, raggi, nv=49, nu=49, ku=3, kv=4, oltre=.03, cade=.8, urti=None, passi=45, agio=.0, su=None, orlo=.012, piega=.6, massa=.22, tira=14, partenza=None, fermi_giu=0, **kk):
    """Manica larga: tubo che segue il braccio e poi cade per il suo peso. raggi: [(t 0..1, raggio)] dal bordo alto al polso."""
    S, E, W = (c.ossa[n + k][1] for n in ('upperarm_', 'lowerarm_', 'hand_')); a = S + (E - S) * t0; dd = norm(W - E); C = curva([a, S + (E - S) * .62, S + (E - S) * .92 + (W - E) * .04, E + (W - E) * .35, W, W + dd * max(oltre, .001)], nv); L = np.linspace(0, 1, nv); T = norm(np.gradient(C, axis=0))
    r = interp(L, *zip(*raggi)); sg = 1 if k == 'l' else -1; X = norm(np.cross(T, V(0, 0, 1)) + V(0, 1e-3, 0)); 
    for i in range(1, nv): X[i] = norm(X[i-1] - T[i] * (X[i-1] @ T[i]))
    Y = np.cross(T, X); th = np.linspace(0, 2 * np.pi, nu); giu = V(0, 0, -1) - T * (T @ V(0, 0, -1))[:, None]; r0 = interp(L, [0, .5, 1], [r[0], .055, .040]); C2 = C + giu * (np.maximum(0, r - r0) * cade)[:, None]
    G = C2[:, None] + (X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]) * r[:, None, None]
    if su is not None:       # parte esattamente dal guscio della spalla
        q = np.minimum(raggi_su(su, C[0], X[0], Y[0], th), .13)
        for _ in range(2): h = q[:-1]; h = (np.roll(h, 1) + 2 * h + np.roll(h, -1)) / 4; q = np.r_[h, h[0]]
        for j in range(9): w = (1 - j / 9) ** 1.5; G[j] = G[j] * (1 - w) + (C[j] + (X[j][:, None] * np.cos(th) + Y[j][:, None] * np.sin(th)).T * (q[:, None] + .0015)) * w
    # niente punti di partenza dentro il corpo: si spinge fuori dal busto
    if partenza is not None: G = partenza(G)
    t = Telo(G, True); fe = np.zeros((nv, nu)); fe[:3] = 1
    if fermi_giu: fe[-fermi_giu:] = 1
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, agio=agio, piega=piega, massa=massa, tira=tira); return t.G
    t.G = ricorda(('manica', nome, G, passi, agio, piega, massa, tira, fermi_giu, [u[0] for u in (urti or [])]), fai); t.liscia(1); inv = np.einsum('ij,ij->i', np.cross(t.G[5, 1:] - t.G[5, :-1], t.G[6, :-1] - t.G[5, :-1]), t.G[5, :-1] - t.G[5, :-1].mean(0)).mean() < 0
    p = t.pezzo(nome, mat, ku, kv, inverti=inv, doppia=True, angolo=180, **kk); p.telo = t; rimbocca(p, orlo); return pesi_corpo(c, p, ('upperarm', 'lowerarm', 'clavicle'))
def rimbocca(p, d, su=.6):
    """L'orlo gira verso l'interno: la stoffa mostra uno spessore."""
    if not d: return p
    nv, nu = p.forma; G = p.v.reshape(nv, nu, 3); N = normali_vertici(p.v, p.f).reshape(nv, nu, 3)[-1]; giu = norm(G[-1] - G[-2]); R = np.stack([G[-1] - N * d * .45 + giu * d * .15, G[-1] - N * d * .5 - giu * d * 1.6]); u = p.gu[-1]; n = len(p.v)
    p.v = np.vstack([p.v, R.reshape(-1, 3)]); p.uv = np.vstack([p.uv, u + V(0, d * .5), u + V(0, d * 2.1)]); q0 = p.f[-1]; inv = q0[0] < q0[1]
    for j in range(2):
        for i in range(nu - 1): a = n - nu + j * nu + i; q = (a, a + 1, a + nu + 1, a + nu); p.f.append(q if inv else q[::-1])
    p.orlo = 2; return p
def gonna(c, nome, mat, z0, z1, largo, onde=((12, .5, 0), (19, .5, 1)), amp=.012, nu=145, nv=73, ku=3, kv=6, apre=None, base=.012, urti=None, passi=50, ultimo=None, cima=None, orlo=.012, cy=0., schema=None, piega=.35, massa=.25, tira=18, giu=None, **k):
    """Gonna o falda: a0..a1 angoli (0 = davanti, pi = dietro). largo: quanto si apre in fondo. apre=(a0, a1) per una gonna aperta o un pannello."""
    chiuso = apre is None; th = np.linspace(*(apre or (0, 2 * np.pi)), nu); W = np.linspace(0, 1, nv)[:, None]; tt = ultimo or c.t; r = np.array([raggio(tt, (0, cy, z0), (math.sin(a), -math.cos(a), 0), ultimo=ultimo is not None) or .14 for a in th])
    for _ in range(3): r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
    on = sum(a * np.sin(th * m + f) for m, a, f in onde); R = r[None] + base + W * largo + on[None] * amp * np.minimum(W * 3, 1); L = giu(th)[None] if giu else (z0 - z1)
    G = np.stack([np.sin(th)[None] * R, cy - np.cos(th)[None] * R, z0 - L * W + 0 * R], -1)
    if cima is not None: G[..., 2] += cima(th)[None] * (1 - W)
    t = Telo(G, chiuso); fe = np.zeros((nv, nu)); fe[:2] = 1
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, piega=piega, massa=massa, tira=tira); return t.G
    t.G = ricorda(('gonna', nome, G, passi, piega, massa, tira, [u[0] for u in (urti or [])]), fai); t.liscia(1); p = t.pezzo(nome, mat, ku, kv, inverti=True, doppia=True, angolo=180, **k); p.telo = t; p.th = th; rimbocca(p, orlo); return p
def pesi_gonna(c, p, z0, z1, ossa=None):
    """La gonna segue il bacino in alto e un poco le cosce verso il basso; le ossa 'gonna_*' danno l'ondeggiare."""
    z = p.v[:, 2]; q = liscio(z0 - .02, z1 + .05, z); a = np.arctan2(p.v[:, 0], -p.v[:, 1]); d = {'pelvis': 1 - .85 * q}; som = 0
    for n, a0 in (('gonna_f', 0), ('gonna_l', np.pi / 2), ('gonna_d', np.pi), ('gonna_r', -np.pi / 2)): e = np.maximum(0, np.cos(a - a0)) ** 1.5; d[n] = e; som = som + e
    for n in ('gonna_f', 'gonna_l', 'gonna_d', 'gonna_r'): d[n] = d[n] / som * .85 * q
    return mescola(p, d)
OSSA_GONNA = {'gonna_f': (0, -.12), 'gonna_l': (.13, 0), 'gonna_d': (0, .12), 'gonna_r': (-.13, 0)}

# ------------------------------------------------------------------ fasce e collo
def anello(t, z, n=48, fuori_=0.0, piu=None, ultimo=False, cy=0.):
    P = np.zeros((n, 3))
    for i, th in enumerate(np.linspace(0, 2 * np.pi, n, endpoint=False)):
        o = (0, cy, z + (piu(th) if piu else 0)); d = (math.sin(th), -math.cos(th), 0); r = raggio(t, o, d, ultimo=ultimo) or .13; P[i] = np.array(o) + np.array(d) * (r + fuori_)
    return P
def cinta(c, t, nome, mat, z, largo, alto=.007, nu=5, n=48, bombato=.004, piu=None, lisci=4, cy=0., grinze=0., **k):
    """Fascia attorno alla vita, tesa: fa ponte sopra le pieghe."""
    P = anello(t, z, n, 0, piu, True, cy); r = np.linalg.norm(P[:, :2] - V(0, cy), axis=1)
    for _ in range(lisci): r = np.maximum(r, (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4) * .5 + .5 * (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
    xs = np.linspace(-.5, .5, nu); righe = [(-.5, -.006)] + [(x, alto + bombato * (1 - (2 * x) ** 2)) for x in xs] + [(.5, -.006)]; th = np.linspace(0, 2 * np.pi, n + 1); r = np.r_[r, r[0]]; G = np.zeros((len(righe), n + 1, 3))
    rs = np.random.RandomState(len(nome))
    for j, (x, h) in enumerate(righe):
        zz = z - x * largo + (np.array([piu(q) for q in th]) if piu else 0); gr = grinze * np.sin(j * 2.1 + np.sin(th * 3) * 1.5) if 0 < j < len(righe) - 1 else 0
        # segue la larghezza del busto alla sua altezza
        rr = np.array([raggio(t, (0, cy, q), (math.sin(a), -math.cos(a), 0), ultimo=True) or .13 for q, a in zip(np.broadcast_to(zz, th.shape), th)]); rr = .55 * np.maximum(rr, r) + .45 * r; rr[-1] = rr[0]
        for _ in range(3): q = rr[:-1]; q = (np.roll(q, 1) + 2 * q + np.roll(q, -1)) / 4; rr = np.r_[q, q[0]]
        G[j] = np.stack([np.sin(th) * (rr + h + gr), cy - np.cos(th) * (rr + h + gr), np.broadcast_to(zz, th.shape)], -1)
    return griglia(nome, G, mat, inverti=True, **k)
def linea_v(c, z_inc, larga, k, sotto=(), n=9):
    """Percorso del bordo dell'apertura a V: dalla nuca, lungo il collo, fino all'incrocio e oltre."""
    sg = 1 if k == 'l' else -1; N = c.ossa['neck_01'][1]; y0 = N[1] + .01; q = larga * 1.02; P = [(math.sin(a) * q * sg, y0 + math.cos(a) * q * 1.08, N[2] + .042 - .016 * a) for a in np.linspace(0, 1.75, 6)]; z0 = P[-1][2] - .035
    P += [(np.interp(z, [z_inc, N[2] + .03], [0, larga]) * sg, -.16, z) for z in np.linspace(z0, z_inc + .02, n)]; return P + [(x * sg, y, z) for x, y, z in sotto]
def raggi_su(t, C, X, Y, th, maxd=.3): return np.array([[raggio(t, C, X * math.cos(a) + Y * math.sin(a), maxd=maxd) or .06 for a in th]])[0]
def bracciale(c, k, nome, mat, t0, t1, su, off=.006, nv=7, nu=17, dens=1.1, bordo=.004, **kk):
    """Tubo aderente sull'avambraccio (t 1 = gomito, 2 = polso), sopra la superficie su."""
    E, W = c.ossa['lowerarm_' + k][1], c.ossa['hand_' + k][1]; d = norm(W - E); X = norm(np.cross(d, V(0, .3, 1))); Y = np.cross(d, X); th = np.linspace(0, 2 * np.pi, nu); tt = np.linspace(t0, t1, nv); R = np.array([np.minimum(raggi_su(su, E + (W - E) * (t - 1), X, Y, th, .12), .085) for t in tt])
    for _ in range(3): q = R[:, :-1]; q = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; R = np.c_[q, q[:, 0]]
    R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R += off + interp(np.linspace(0, 1, nv), [0, .15, .85, 1], [bordo, 0, 0, bordo])[:, None]; tt = np.r_[tt[0] + .01, tt, tt[-1] - .01]; R = np.vstack([R[0] - .010, R, R[-1] - .010]); C = E + (W - E) * (tt - 1)[:, None]
    G = C[:, None] + (X[:, None] * np.cos(th) + Y[:, None] * np.sin(th)).T[None] * R[..., None]; p = griglia(nome, G, mat, dens=dens, angolo=60, **kk); return pesi_corpo(c, orienta(p, p.v - np.repeat(C, nu, 0)), ('lowerarm', 'hand'), 1)
def lamina(c, k, nome, mat, t0, t1, a0, a1, su, off0, off1, nu=13, nv=5, spess=.006, dens=1.3, punta=.0, osso=None, **kk):
    """Piastra di spalla: arco attorno al braccio, più larga in basso."""
    S, E = c.ossa['upperarm_' + k][1], c.ossa['lowerarm_' + k][1]; d = norm(E - S); L = np.linalg.norm(E - S); sg = 1 if k == 'l' else -1; X = V(0, 0, 1) - d * d[2]; X = norm(X + V(sg * .25, 0, 0) - d * d[0] * sg * .25); Y = norm(np.cross(d, X)) * sg; aa = np.linspace(a0, a1, nu); G = np.zeros((nv, nu, 3))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        for i, a in enumerate(aa):
            t = t0 + (t1 - t0) * w + punta * w * math.cos((a - (a0 + a1) / 2)) ; C = S + d * L * t; dr = X * math.cos(a) + Y * math.sin(a); r = raggio(su, C, dr, maxd=.22) or .07; G[j, i] = C + dr * (r + off0 + (off1 - off0) * w + .010 * math.sin(w * math.pi))
    for _ in range(3): G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
    p = griglia(nome, G, mat, dens=dens, angolo=50, **kk); orienta(p, p.v - (S + d * L * (t0 + t1) / 2)); doppio(p, spess); return mescola(p, osso or {'upperarm_' + k: .62, 'clavicle_' + k: .38})
def presa(c, k):
    """Centro del pugno, asse di ciò che si impugna (verso il pollice), verso del palmo, verso delle dita."""
    H, M, I, P = (c.ossa[n + k][1] for n in ('hand_', 'middle_01_', 'index_01_', 'pinky_01_')); dm = norm(M - H); lat = norm(I - P); lat = norm(lat - dm * (lat @ dm)); n = np.cross(dm, lat) * (1 if k == 'l' else -1); return M - dm * .004 + n * .030, lat, n, dm
def colletto(c, t, nome, mat, punti, largo, alto=.006, n=34, piedi=(9, 9), sale=.0, nu=5, bomba=.002, dentro=-1, spess=.004, **k):
    """Bavero: striscia posata lungo il percorso; dietro la nuca (z sopra piedi) sta in piedi."""
    A = curva(punti, n); C, N = vicino(t, A); A = C
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    _, N = vicino(t, A); 
    for _ in range(3): N[1:-1] = norm(N[:-2] + 2 * N[1:-1] + N[2:])
    T = norm(np.gradient(A, axis=0)); B = norm(np.cross(N, T)) * dentro; su = liscio(piedi[0], piedi[1], A[:, 2])[:, None]; ce = c.ossa['neck_01'][1]; fo = norm((A - ce) * V(1, 1, 0)); G = np.zeros((n, nu + 2, 3)); xs = np.linspace(0, 1, nu); fu = norm(np.stack([A[:, 0], A[:, 1] - A[:, 1].mean() * 0 - .0, 0 * A[:, 0]], 1))
    for j, (x, h) in enumerate([(0, -.004)] + [(x, alto + bomba * (1 - (2 * x - 1) ** 2)) for x in xs] + [(1, -.004)]):
        Q = A + B * (x * largo); q, nn = vicino(t, Q); nn = norm(nn + N); piano = q + nn * h; ritto = A + V(0, 0, 1) * (x * largo * .8 - .010) + fo * (.004 + h + .004 * x) ; G[:, j] = piano * (1 - su) + ritto * su
    flip = (np.cross(G[n//3, 2] - G[n//3, 1], G[n//3+1, 1] - G[n//3, 1]) @ N[n//3]) < 0; p = griglia(nome, G, mat, inverti=flip, angolo=60, **k); return p
def nastro_su(c, t, nome, mat, punti, largo, n=20, alto=.005, nu=4, chiuso=False, **k): P = curva(punti, n, chiuso); P, _ = vicino(t, P); return nastro(nome, P, largo, t, mat, alto=alto, nu=nu, chiuso=chiuso, **k)

# ------------------------------------------------------------------ calzoni e stivali
def calzone(c, k, nome, mat, z0, z1, gonf, nv=57, nu=49, ku=3, kv=4, scende=1.10, passi=45, urti=None, piega=.3, r1=.058, **kk):
    """Una gamba: larga, stretta in fondo nello stivale; la stoffa in più ricade a sbuffo."""
    sg = 1 if k == 'l' else -1; H, K, A = (c.ossa[n + k][1] for n in ('thigh_', 'calf_', 'foot_')); zz = np.linspace(z0, z1, nv); L = np.linspace(0, 1, nv); th = np.linspace(0, 2 * np.pi, nu); C = np.stack([np.interp(-zz, [-H[2] - .1, -H[2], -K[2], -A[2]], [q[i] for q in (H * V(.8, 1, 1), H, K, A)]) for i in (0, 1)] + [zz], 1); R = np.zeros((nv, nu))
    for j in range(nv):
        for i, a in enumerate(th): r = raggio(c.t, C[j], (math.sin(a), -math.cos(a), 0), maxd=.35) or .1; R[j, i] = min(r, .2 if abs(math.sin(a)) < .3 else .17)
    for _ in range(4): q = R[:, :-1]; q = (np.roll(q, 1, 1) + 2 * q + np.roll(q, -1, 1)) / 4; R = np.c_[q, q[:, 0]]
    R += interp(L, [0, .12, .5, .8, .95, 1], [.006, gonf * .5, gonf * .9, gonf, gonf * .5, .004])[:, None]; on = np.sin(th * 7 + 1) * .5 + np.sin(th * 11) * .5; R += on[None] * .005 * np.sin(L * np.pi)[:, None]; R[-1] = r1; R[-2] = r1 + .006
    G = C[:, None] + np.stack([np.sin(th)[None] * R, -np.cos(th)[None] * R, 0 * R], -1); G[..., 0] = np.maximum(G[..., 0] * sg, .003) * sg; t = Telo(G, True); t.R = G.copy(); t.R[..., 2] = z0 - (z0 - t.R[..., 2]) * scende; fe = np.zeros((nv, nu)); fe[:2] = 1; fe[-2:] = 1
    def fai(): t.simula(fe, [urto_corpo(c, .005)] + (urti or []), passi=passi, usa_riposo=True, piega=piega, massa=.3, tira=16); return t.G
    t.G = ricorda(('calzone', nome, G, scende, passi, piega, [u[0] for u in (urti or [])]), fai); t.G[..., 0] = np.maximum(t.G[..., 0] * sg, .0) * sg; t.liscia(1); p = t.pezzo(nome, mat, ku, kv, inverti=True, angolo=180, **kk); p.telo = t; return pesi_corpo(c, p, ('pelvis', 'thigh', 'calf'), 3)
def telaio_piede(c, k):
    """Origine sotto il collo del piede, asse avanti (terra), asse di lato."""
    F, B = c.ossa['foot_' + k][1], c.ossa['ball_' + k][1]; y = norm((B - F) * V(1, 1, 0)); x = V(-y[1], y[0], 0) * -1; x = np.cross(y, V(0, 0, 1)); return F * V(1, 1, 0), x, y
def stivale(c, k, nomi, mat, alto_z=.36, largo=.010, punta=.012, suola=.022, gamba=None, dens=1., mat_suola='suola', mat_gamba=None, su_punta=.0):
    """Tomaia, suola e gambale di uno stivale vero attorno al piede."""
    O, x, y = telaio_piede(c, k); sg = 1 if k == 'l' else -1; z_ = V(0, 0, 1); sel = (c.w['foot_' + k] + c.w['ball_' + k] > .5) & (c.v[:, 2] < c.ossa['foot_' + k][1][2] + .03); Q = c.v[sel] - O; lx, ly, lz = Q @ x, Q @ y, Q[:, 2]; y0, y1 = ly.min(), ly.max(); lung = y1 - y0; st = np.array([-.02, 0, .04, .10, .2, .32, .45, .58, .70, .80, .88, .94, .98, 1.0]); A, Bq, Hq = [], [], []
    for u in st:
        yy = y0 + lung * np.clip(u, .03, .93); m = np.abs(ly - yy) < .016; a, b = lx[m].min(), lx[m].max(); A.append(a); Bq.append(b); Hq.append(lz[m].max())
    A, Bq, Hq = map(np.array, (A, Bq, Hq)); cx = (A + Bq) / 2; hw = (Bq - A) / 2 + largo
    for q in (cx, hw): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    f = interp(st, [-.02, 0, .04, .10, .8, .88, .94, .98, 1], [.30, .62, .86, .97, .98, .90, .70, .44, .12]); hw = hw * f; Y = y0 - .008 + (lung + .010 + punta) * np.clip((st + .02) / 1.02, 0, 1); an = c.ossa['foot_' + k][1][2]; Hz = np.minimum(Hq + .012, an + .055); Hz = interp(st, [-.02, 0, .04, .1, .2, .32, .45, .58, .70, .80, .88, .94, .98, 1], [an * .5, an + .01, an + .035, an + .05, an + .05, an + .045, an + .012, .092, .074, .066, .060, .052, .042, .030]) + suola * .4
    a = np.linspace(0, np.pi, 13); e = .66; X = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; H = np.abs(np.sin(a)) ** .75; al = su_punta * liscio(.7, 1, st) ** 2
    G = O + x * (cx[:, None] + hw[:, None] * X)[..., None] + y * Y[:, None, None] + z_ * (suola + al[:, None] + np.maximum(Hz - suola, .004)[:, None] * H)[..., None]
    def peso(p): u = (p.v - O) @ y; b = liscio(y0 + lung * .60, y0 + lung * .74, u); g = liscio(an + .01, an + .06, p.v[:, 2]); return mescola(p, {'ball_' + k: b * (1 - g), 'foot_' + k: (1 - b) * (1 - g), 'calf_' + k: g})
    fuori_n = lambda p, o: orienta(p, p.v - o); L = [peso(fuori_n(griglia(nomi + '_tomaia_' + k, G, mat, dens=dens, angolo=75), O + y * .05 + z_ * .02))]
    m = 1.07; g1 = np.concatenate([np.stack([cx - hw * m - .003, Y * 1.0], 1), np.stack([cx + hw * m + .003, Y], 1)[::-1]]); g1[:, 1] = np.where(g1[:, 1] > Y.max() - .002, g1[:, 1] + .005, g1[:, 1]); cen = g1.mean(0); al2 = np.concatenate([al, al[::-1]]); S = []
    for z, q in ((0.0, .97), (.004, 1), (suola - .002, 1), (suola + .002, .94)): g = cen + (g1 - cen) * q; S.append(O + x * g[:, :1] + y * g[:, 1:2] + z_ * (z + al2)[:, None])
    S = np.array(S); S = np.concatenate([S, S[:, :1]], 1); L.append(peso(fuori_n(griglia(nomi + '_suola_' + k, S, mat_suola, dens=.6 * dens, angolo=40), O + y * .06 + z_ * .011)))
    # gambale dal collo del piede in su, sul polpaccio vero
    K, F = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; ax = lambda z: F + (K - F) * ((z - F[2]) / (K[2] - F[2])); zz = np.linspace(an + .012, alto_z, 9); th = np.linspace(0, 2 * np.pi, 21); R = np.array([[raggio(c.t, ax(z), x * math.sin(q) + y * math.cos(q), maxd=.2) or .05 for q in th[:-1]] for z in zz]); R = np.minimum(R, .085)
    for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    ag = interp(zz, [an, an + .06, alto_z * .7, alto_z], gamba or [.010, .009, .010, .015]); R = R + ag[:, None] + .003 * np.sin(zz * 95)[:, None] * liscio(an + .16, an + .02, zz)[:, None]; R = np.c_[R, R[:, 0]]
    G = np.array([ax(z) for z in zz])[:, None] + (x * np.sin(th)[:, None] + y * np.cos(th)[:, None])[None] * R[..., None]; G = np.concatenate([G, (G[-1:] - ax(alto_z)) * V(.86, .86, 1) + ax(alto_z) - V(0, 0, .012)], 0)
    p = griglia(nomi + '_gambale_' + k, G, mat_gamba or mat, dens=dens, angolo=75); q = p.v - np.repeat(np.array([ax(z) for z in np.r_[zz, alto_z]]), 21, 0); q[-21:] *= -1; orienta(p, q); L.append(peso(p)); return L
def occhi(c, pz):
    for k in 'lr':
        v, f = c.parti[f'helper-{k}-eye']; cc = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; setattr(c, 'occhio_' + k, (cc, r)); D = c.D0['head']; T, A = np.meshgrid(np.linspace(0, 1.2, 7), np.linspace(0, 2 * np.pi, 15), indexing='ij')
        n = np.stack([np.sin(T) * np.cos(A), -np.cos(T), np.sin(T) * np.sin(A)], -1); n[..., :] = n @ rz_(math.radians(0)).T; G = cc + (n * r) @ D.T; u = .012 + np.stack([T / 1.2 * .012 * np.cos(A), -T / 1.2 * .012 * np.sin(A)], -1); p = fissa(griglia('occhio_' + k, G, 'occhio', uv=u, dens=3.0, angolo=180), 'head'); orienta(p, p.v - cc); p.extra['N'] = norm(p.v - cc)
        if k == 'r': p.gemello = [q for q in pz if q.nome == 'occhio_l'][0]
        pz.append(p); v, f = c.parti[f'helper-{k}-eyelashes-1']; L = v @ D; P = fissa(Pezzo('ciglia_' + k, v, f, np.stack([(L[:, 0] - L[:, 0].min()), L[:, 2].max() - L[:, 2]], 1), 'ciglia', None, 1.0, doppia=True, alfa=True), 'head')
        if k == 'r': P.gemello = [q for q in pz if q.nome == 'ciglia_l'][0]
        pz.append(P)
def rz_(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
