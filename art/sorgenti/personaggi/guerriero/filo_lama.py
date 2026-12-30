"""Ogni colpo taglia con il filo (Daniele, 28/12: "le spade e i pugnali sembrano mantenute al contrario").
La mano resta com'è: è il ferro che gira nel pugno quanto manca perché il filo guardi dove va la lama. Si misura sulla posa finita, come la vedrà il gioco: lama = +y della presa, filo = +x.
gira(m, scheletro, mano) -> 41 angoli in radianti lungo la durata, o None se il filo è già giusto."""
import numpy as np
def _mat(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0); r = np.empty(x.shape + (3, 3))
    r[..., 0, 0] = 1 - 2 * (y * y + z * z); r[..., 0, 1] = 2 * (x * y - z * w); r[..., 0, 2] = 2 * (x * z + y * w); r[..., 1, 0] = 2 * (x * y + z * w); r[..., 1, 1] = 1 - 2 * (x * x + z * z); r[..., 1, 2] = 2 * (y * z - x * w); r[..., 2, 0] = 2 * (x * z - y * w); r[..., 2, 1] = 2 * (y * z + x * w); r[..., 2, 2] = 1 - 2 * (x * x + y * y); return r
def osso(m, S, nome):
    """giri e posti di un osso nel mondo, un valore per fotogramma"""
    n = m['n']; fila = []; o = nome
    while o: fila.append(o); o = S[o]['p']
    R = np.repeat(np.eye(3)[None], n, 0); P = np.zeros((n, 3)); Q = np.array(m['q']).reshape(n, -1, 4)
    for o in reversed(fila):
        t = np.array(m['p']).reshape(n, 3) if o == 'pelvis' else np.repeat(np.array(S[o]['lt'], float)[None], n, 0); P = P + np.einsum('nij,nj->ni', R, t); q = Q[:, m['ossa'].index(o)] if o in m['ossa'] else np.repeat(np.array(S[o]['lq'], float)[None], n, 0); R = R @ _mat(q)
    P[:, 2] += np.asarray(m['radice'])[:n]; return R, P
def misura(m, S, mano, lunga):
    """angolo (radianti) dal filo al verso del taglio e velocità della punta, per fotogramma"""
    R, P = osso(m, S, 'presa_' + mano); b, e = R[:, :, 1], R[:, :, 0]; X = P + b * lunga; v = np.gradient(X, 1 / m['fps'], axis=0); v -= b * (v * b).sum(1, keepdims=True); s = np.linalg.norm(v, axis=1)
    return np.arctan2((np.cross(e, v) * b).sum(1), (e * v).sum(1)), s
def gira(m, S, mano, tagli, lunga, soglia=12.):
    if not tagli: return None
    a, s = misura(m, S, mano, lunga); u = np.arange(m['n']) / m['fps'] / m['durata']; dentro = np.zeros(m['n'])
    for q0, q1 in tagli: dentro = np.maximum(dentro, np.interp(u, [q0 - .04, q0, q1, q1 + .04], [0, 1, 1, 0]))
    k = s * dentro; w = np.clip((k / max(k.max(), 1e-6) - .30) / .40, 0, 1); i = np.flatnonzero(w > 0)
    if not len(i) or np.degrees(np.average(np.abs(a[i]), weights=w[i])) < soglia: return None
    # il verso si segue senza salti di un giro; poi, fra i giri possibili, il più piccolo
    g = np.zeros(m['n']); g[i] = np.unwrap(a[i]); g[i] -= 2 * np.pi * np.round(np.average(g[i], weights=w[i]) / (2 * np.pi))
    # la curva più morbida che ci passa: pesa il taglio, costa cambiare in fretta, e fuori torna dritta
    z = np.linspace(0, 1, 41); W = np.zeros(41); T = np.zeros(41)
    for j in i[u[i] <= 1]: x = u[j] * 40; k0 = min(int(x), 39); f = x - k0; W[k0] += w[j] * (1 - f); T[k0] += w[j] * (1 - f) * g[j]; W[k0 + 1] += w[j] * f; T[k0 + 1] += w[j] * f * g[j]
    D = np.diff(np.eye(41), 2, axis=0); A = np.diag(W + .004) + 6. * D.T @ D; A[0, 0] += 50; A[40, 40] += 50; r = np.linalg.solve(A, T); return [round(float(x), 2) for x in np.clip(r, -3.4, 3.4)]
def tagli(m, l):
    """quando taglia questa mano: come dice la mossa, o fra l'inizio e la fine della scia"""
    t = m.get('_tagli') or {}
    if t: return t.get(l)
    e = [u for u, n in m['eventi'] if n.startswith('scia')]; return list(zip(e[::2], e[1::2])) if l == 'r' else None
def piatto(m, S, mano, g):
    """quanto si vede il piatto della lama dalla camera del gioco, dietro e in alto: 0 di taglio (una riga), 1 in pieno"""
    R, P = osso(m, S, 'presa_' + mano); b, M = R[:, :, 1], P + R[:, :, 1] * .5; M[:, 2] -= np.asarray(m['radice'])[:m['n']]; v = np.array([0, 2.9, -5.6]) - M;      # qui y è in alto e z è avanti; la camera segue il personaggio
    v /= np.linalg.norm(v, axis=1, keepdims=True)
    return lambda d: np.abs(((R[:, :, 2] * np.cos(g + d)[:, None] + R[:, :, 0] * np.sin(g + d)[:, None]) * v).sum(1))
def mostra(m, S, mano, g, tagli, serve=.62):
    """una lama vista di taglio sparisce: il polso gira quel poco che basta a mostrare il piatto. Mentre taglia al massimo 26 gradi (il filo resta avanti), fuori dal taglio 46; il giro più piccolo e più morbido che ci riesce"""
    u = np.arange(m['n']) / m['fps'] / m['durata']; z = np.linspace(0, 1, 41); g = np.zeros(41) if g is None else np.array(g); f = piatto(m, S, mano, np.interp(u, z, g)); G = np.radians(np.arange(-46, 47, 2.)); dentro = np.zeros(41)
    for q0, q1 in tagli or []: dentro = np.maximum(dentro, np.interp(z, [q0 - .05, q0, q1, q1 + .05], [0, 1, 1, 0]))
    V = np.array([np.interp(z, u, f(d)) for d in G]); lim = np.radians(46 - 20 * dentro); C = 30 * np.clip(serve - V, 0, None) ** 2 + .05 * G[:, None] ** 2 + 99 * (np.abs(G[:, None]) > lim[None] + .01); C[:, 0] += 99 * (G != 0); C[:, 40] += 99 * (G != 0)
    J = 12 * (G[:, None] - G[None]) ** 2; c = C[:, 0]; da = []
    for k in range(1, 41): t = c[None] + J; da.append(t.argmin(1)); c = t.min(1) + C[:, k]
    i = [int(c.argmin())]
    for t in reversed(da): i.append(int(t[i[-1]]))
    d = G[i[::-1]]; d = np.convolve(np.pad(d, 3, 'edge'), [.06, .13, .2, .22, .2, .13, .06], 'valid'); d[[0, 40]] = 0
    return None if np.abs(d).max() < .05 and not g.any() else [round(float(x), 2) for x in g + d]
FERME = ('lama_volante',)      # il ferro parte dalla mano: lì non taglia
def metti(m, S, coppia, nome=''):
    m.pop('gira', 0); m.pop('gira_l', 0)
    for l, dove in (('r', 'gira'), ('l', 'gira_l')):
        g = gira(m, S, l, tagli(m, l), .35 if coppia else .8) if (l == 'r' or coppia) and nome not in FERME else None
        if not coppia and nome.startswith('attacco'): g = mostra(m, S, l, g, tagli(m, l))
        if g: m[dove] = g
if __name__ == '__main__':      # filo_lama.py pose.json scheletro.json : quanto manca, prima e dopo; con 'rifai' ('pugnali' se le lame sono due) lo riscrive nelle pose già fatte
    import json, sys
    J, S = (json.load(open(p)) for p in sys.argv[1:3])
    if 'rifai' in sys.argv:
        for n, m in J.items(): metti(m, S, 'pugnali' in sys.argv, n)
        json.dump(J, open(sys.argv[1], 'w'))
    for n, m in J.items():
        for l in 'rl':
            t = tagli(m, l)
            if not t: continue
            a, s = misura(m, S, l, .6); u = np.arange(m['n']) / m['fps'] / m['durata']; d = np.zeros(m['n'], bool)
            for q0, q1 in t: d |= (u >= q0) & (u <= q1)
            d &= s > .55 * (s * d).max(); g = m.get('gira' if l == 'r' else 'gira_l'); x = np.interp(u, np.linspace(0, 1, 41), g) if g else 0 * u; e = lambda v: np.degrees(np.abs(np.arctan2(np.sin(v), np.cos(v)))[d])
            print(f'{n:18s}{l} prima {np.median(e(a)):4.0f} (max {e(a).max():4.0f})  dopo {np.median(e(a - x)):4.0f} (max {e(a - x).max():4.0f})  giro massimo {np.degrees(np.abs(x).max()):.0f}, più rapido {np.degrees(np.abs(np.diff(x)).max()) * m["fps"] / 60 if g else 0:.0f} gradi a fotogramma')
