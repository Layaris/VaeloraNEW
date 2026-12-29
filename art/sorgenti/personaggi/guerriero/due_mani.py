"""Presa a due mani. Dati spalle, pugni e verso della lama in ogni istante, sceglie quanto gira il ferro nelle mani e dove stanno i gomiti guardando tutta la mossa insieme:
polsi e avambracci restano comodi, il filo guarda dove la lama va, e fra un istante e l'altro non c'è mai un salto. È una ricerca del cammino più economico su una griglia (giro della mano x gomito), un braccio per volta."""
import math
import numpy as np
from scheletro import V, norm, terna, sfuma, liscio
N3 = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
D3 = lambda a, b: (a * b).sum(-1, keepdims=True)
def gira(v, a, ang):
    """v attorno all'asse unitario a, angolo in radianti (vettoriale)."""
    c, s = np.cos(ang)[..., None], np.sin(ang)[..., None]; return v * c + np.cross(a, v) * s + a * D3(a, v) * (1 - c)
def terne(x, y): x = N3(x); z = N3(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], -1)
def ossa_due(h1, h2, h3, a, t, polo, pol0):
    """Come Scheletro.due, per tanti casi insieme."""
    L1, L2 = np.linalg.norm(h2 - h1), np.linalg.norm(h3 - h2); d = t - a; L = np.clip(np.linalg.norm(d, axis=-1, keepdims=True), abs(L1 - L2) * 1.05 + .02, (L1 + L2) * .9985); d = N3(d); c = np.clip((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1); pn = N3(polo - d * D3(polo, d)); g = a + d * L1 * c + pn * L1 * np.sqrt(1 - c * c); f = a + d * L
    n1 = np.cross(d, pn); r0, r1, d0 = norm(h2 - h1), norm(h3 - h2), norm(h3 - h1); p0 = (h2 - h1) - d0 * ((h2 - h1) @ d0)
    if np.linalg.norm(p0) < .02 or norm(p0) @ pol0 < .2: p0 = pol0 - d0 * (pol0 @ d0)
    n0 = np.cross(d0, norm(p0))
    def m(x, n): x = N3(x); y = N3(n - x * D3(n, x)); return np.stack([x, y, np.cross(x, y)], -1)
    return m(g - a, n1) @ m(r0, n0).T, m(f - g, n1) @ m(r1, n0).T, g, f
def torsione(R, a):
    """Quanto R gira attorno ad a, radianti."""
    tr = R[..., 0, 0] + R[..., 1, 1] + R[..., 2, 2]; w = np.sqrt(np.maximum(1 + tr, 1e-9)) / 2; v = np.stack([R[..., 2, 1] - R[..., 1, 2], R[..., 0, 2] - R[..., 2, 0], R[..., 1, 0] - R[..., 0, 1]], -1) / (4 * w[..., None]); return 2 * np.arctan2((v * a).sum(-1), w)
def braccio(sk, k, a, presa, b, e, polo, gomito):
    """Un braccio che arriva alla presa con l'asse della mano lungo b e le nocche verso e; gomito: quanto gira attorno alla linea spalla-mano. Ritorna rotazioni, polso piegato, avambraccio girato, quanto manca."""
    H = sk.H; seg = 1 if k == 'l' else -1; n1, n2, n3 = 'upperarm_' + k, 'lowerarm_' + k, 'hand_' + k; lat, dm = sk.mano[k]; R0 = terna(lat, dm); L = np.linalg.norm(H(n2) - H(n1)) + np.linalg.norm(H(n3) - H(n2)); mano = e; asse = N3(presa - a); polo = gira(polo, asse, gomito)
    for _ in range(3):
        Dm = terne(np.cross(np.cross(mano, b), mano), mano) @ R0.T; polso = presa - Dm @ sk.presa[k]; A, F, g, f = ossa_due(H(n1), H(n2), H(n3), a, polso, polo, V(seg * .2, 1, -.15)); av = N3(polso - g); t = np.arctan2(D3(av, b), D3(av, e)); t = .55 * np.clip(np.where(np.abs(t) > math.pi / 2, np.sign(t) * (math.pi - np.abs(t)), t), -.75, .75); mano = N3(e * np.cos(t) + b * np.sin(t))
    piega = np.arccos(np.clip(D3(av, Dm @ dm)[..., 0], -1, 1)); tw = torsione(Dm @ np.swapaxes(F, -1, -2), av); return A, F, Dm, g, f, polso, av, piega, tw, np.maximum(0, np.linalg.norm(polso - a, axis=-1) - .985 * L)
PASSI, GOM = 48, np.radians(np.linspace(-75, 75, 13))
def cammino(C, vm, vg):
    """C: (tempo, giro, gomito) costi. Il cammino che costa meno, con il giro che si chiude ad anello. vm, vg: quanto costa cambiare di un passo."""
    n, na, ng = C.shape; S = C[0].copy(); da = np.zeros((n, na, ng, 2), np.int8); mosse = [(i, j) for i in range(-5, 6) for j in range(-2, 3)]
    for t in range(1, n):
        best = np.full((na, ng), 1e18); q = np.zeros((na, ng, 2), np.int8)
        for i, j in mosse:
            X = np.roll(S, i, 0); Y = np.full_like(X, 1e18)
            if j > 0: Y[:, j:] = X[:, :-j]
            elif j < 0: Y[:, :j] = X[:, -j:]
            else: Y = X
            Y = Y + vm * i * i + vg * j * j; m = Y < best; best[m] = Y[m]; q[m] = (i, j)
        S = best + C[t]; da[t] = q
    a, g = np.unravel_index(int(S.argmin()), S.shape); A, G = [float(a)], [g]; giro = float(a)
    for t in range(n - 1, 0, -1): i, j = da[t, a, g]; a = (a - i) % na; g = g - j; giro -= i; A.append(giro); G.append(g)
    return np.array(A[::-1]), np.array(G[::-1])
def scegli(sk, righe, fps, ciclo, filo=None, capi=(None, None)):
    """righe: per ogni istante spalle (a_l, a_r), pugni (g_l, g_r), lama b (o b_l e b_r, se ogni mano ha la sua), gomiti voluti (p_l, p_r). filo: (verso, peso) dove il filo deve guardare, uno per mano se le lame sono due. capi: come sono le mani prima di cominciare e dopo la fine, {'r': (nocche, gomito), 'l': …}: così due colpi in fila si incontrano con la stessa presa. Ritorna per ogni istante i versi delle nocche e i gomiti."""
    n = len(righe); tre = 3 if ciclo else 1; R = [righe[i % (n - 1)] for i in range(3 * (n - 1) + 1)] if ciclo else righe; Z = {k: np.array([r[k] for r in R]) for k in R[0]}; coppia = 'b_l' in Z; T = len(R); ang = np.arange(PASSI) * 2 * math.pi / PASSI; out = {}; scelto = None
    for k in ('r', 'l'):
        b = N3(Z['b_' + k] if coppia else Z['b']); e0 = np.zeros((T, 3)); e0[0] = norm(np.cross(b[0], V(1, .01, 0)))      # riferimento che accompagna la lama senza girarle attorno
        for t in range(1, T): e0[t] = norm(e0[t - 1] - b[t] * (e0[t - 1] @ b[t]))
        X = lambda v: np.broadcast_to(v[:, None, None, :], (T, PASSI, len(GOM), 3)); B = X(b); E = gira(X(e0), B, np.broadcast_to(ang[None, :, None], (T, PASSI, len(GOM)))); a, g, p = X(Z['a_' + k]), X(Z['g_' + k]), X(Z['p_' + k])
        *_, piega, tw, manca = braccio(sk, k, a, g, B, E, p, np.broadcast_to(GOM[None, None, :], (T, PASSI, len(GOM)))); pg, tg = np.degrees(piega), np.degrees(tw); C = (pg / 42) ** 2 + 14 * (np.maximum(0, pg - 62) / 10) ** 2 + (tg / 60) ** 2 + 6 * (np.maximum(0, np.abs(tg) - 88) / 10) ** 2 + .45 * (np.degrees(GOM) / 30) ** 2 + (manca / .008) ** 2
        if filo is not None and (coppia or k == 'r'):
            v, w = filo[k] if coppia else filo; v = np.array([v[i % (n - 1)] for i in range(T)]) if ciclo else v; w = np.array([w[i % (n - 1)] for i in range(T)]) if ciclo else w; c = np.clip((E * X(v)).sum(-1), -1, 1); C = C + w[:, None, None] * 3.2 * (np.degrees(np.arccos(c)) / 30) ** 2
        if k == 'l' and not coppia:          # l'altra mano stringe la stessa elsa: le nocche stanno più o meno dalla stessa parte, ma può scorrere attorno
            c = np.clip((E * X(scelto)).sum(-1), -1, 1); C = C + .5 * (np.degrees(np.arccos(c)) / 45) ** 2
        for i, c in ((0, capi[0]), (-1, capi[1]), *capi[2:]):
            if c: C[i] = C[i] + (60 if i in (0, -1) else 600) * (np.degrees(np.arccos(np.clip((E[i] * c[k][0]).sum(-1), -1, 1))) / 30) ** 2 + 20 * ((np.degrees(GOM) - math.degrees(c[k][1])) / 30) ** 2
        s60 = fps / 60; A, G = cammino(C, .16 * s60, .10 * s60); A = sfuma((A * 2 * math.pi / PASSI)[:, None], 2.2 * s60)[:, 0]; G = sfuma(np.interp(G, np.arange(len(GOM)), GOM)[:, None], 2.4 * s60)[:, 0]
        if k == 'r': scelto = gira(e0, b, A)
        e = gira(e0, b, A); u = slice(n - 1, 2 * n - 1) if ciclo else slice(0, n); out['e_' + k], out['s_' + k] = e[u], G[u]
    return out
