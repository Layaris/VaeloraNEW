"""Il moto dei morti che camminano (scheletri e Re Sepolto). Le mosse sono tappe scritte a mano su `posa` di scheletro.py; qui stanno le tre cose che le tolgono dal rigido:
1) ogni parte del corpo legge le tappe con un suo ritardo (bacino, lombi, torace, collo, testa, braccia);
2) testa, mandibola e braccia sono pesi appesi: restano indietro quando il corpo scatta, arrivano dopo e tornano molleggiando;
3) l'anca zoppa: ogni piede ha tempi e strada suoi.
Riferimenti guardati prima (restano fuori dal repository): tavole di Muybridge "The Human Figure in Motion" (passo, fabbri all'incudine, scherma, pugili), un filmato del 1891 di due schermidori,
un filmato d'addestramento alla baionetta del 1938 e uno medico del 1946 sulle andature di chi non solleva il piede."""
import numpy as np
from forma import V, unita, Rx, Ry, Rz, gradino

def fluide_ritardo(S, tappe, rit, d):
    """Come S.fluide, ma ogni voce della posa legge le tappe `rit` secondi dopo (o prima, se negativo). A inizio e fine i ritardi si annullano: la mossa parte e torna nella guardia."""
    voci = {}
    def f(t):
        k = gradino(0, .10, t) * (1 - gradino(d - .22, d, t)); fuori = dict(S.fluide(tappe, t))
        for r in set(rit.values()):
            if not r: continue
            q = S.fluide(tappe, min(max(t - r * k, 0), d))
            for v, rv in rit.items():
                if rv == r and v in q: fuori[v] = q[v]
        return fuori
    return f

def mondo(S, tappe):
    """Le tappe dicono i polsi e le lame nel mondo: bd/bs = (verso x, y, z dalla spalla, distanza) del polso destro/sinistro, ld/ls = verso della lama. Qui diventano misure del torace, come le vuole `posa`."""
    prec, R = {}, []; prima = S.SFORO[0]
    for t, q in tappe:
        q = dict(q); nel = {k: q.pop(k) for k in ('bd', 'bs', 'ld', 'ls') if k in q}; tutto = {**prec, **q}
        if nel:
            P, W = S.posa({'Ms': (.3, 1., .1), 'Md': (-.3, 1., .1), **tutto}); To = W['torace']
            for l in 'sd':
                b, la = nel.get('b' + l), nel.get('l' + l)
                if b is not None: q['M' + l] = tuple(S.RIP['torace'] + To.T @ (P['omero_' + l] + unita(V(*b[:3])) * b[3] - P['torace']))
                if la is not None: q['L' + l] = tuple(To.T @ unita(V(*la)))
        prec = {**prec, **q}; R.append((t, q))
    S.SFORO[0] = prima; return R

PESI = dict(collo=dict(w=17., z=.30, giro=.42, spinta=30., tetto=17.), testa=dict(w=14., z=.26, giro=.50, spinta=42., tetto=21.), bocca=dict(w=26., z=.16, spinta=300., tetto=30.), bs=dict(w=13., z=.24, k=.55, tetto=.085), bd=dict(w=17., z=.32, k=.30, tetto=.050))
def pesi(S, f, d, ciclo, quanto=1., braccia=(1., 1.), P_=None, fine=.30, bocca=1., hz=120):
    """Aggiunge alla mossa f(t) il ritardo dei pesi appesi e restituisce una nuova f(t). braccia = (sinistro, destro): 0 = la mano fa esattamente quello che dicono le tappe."""
    C = {**PESI, **(P_ or {})}; N = round(d * hz); T = np.arange(N + 1) * d / N; h = d / N; Q = [f(0. if ciclo and i == N else t) for i, t in enumerate(T)]; PW = [S.posa(dict(q)) for q in Q]
    g2 = (lambda A: (np.roll(A[:-1], -1, 0) - 2 * A[:-1] + np.roll(A[:-1], 1, 0)) / h / h) if ciclo else (lambda A: np.gradient(np.gradient(A, h, axis=0), h, axis=0)); n = N if ciclo else N + 1
    def ang(o):   # accelerazione del giro, nel telaio dell'osso (radianti)
        W = np.stack([w[o] for _, w in PW]); D = np.einsum('nji,njk->nik', W, np.roll(W, -1, 0)); w = np.stack([D[:, 2, 1] - D[:, 1, 2], D[:, 0, 2] - D[:, 2, 0], D[:, 1, 0] - D[:, 0, 1]], 1) / 2 / h
        if ciclo: w = w[:-1]; return (w - np.roll(w, 1, 0)) / h
        w[-1] = w[-2]; return np.gradient(w, h, axis=0)
    def lis(A, k=5):   # le tappe hanno scatti di un istante: le ossa no
        z = np.exp(-np.linspace(-1.6, 1.6, 2 * k + 1) ** 2); z /= z.sum(); return sum(z[j] * (np.roll(A, j - k, 0) if ciclo else A[np.clip(np.arange(len(A)) + k - j, 0, len(A) - 1)]) for j in range(2 * k + 1))
    acc = {o: lis(g2(np.stack([p[o] for p, _ in PW]))) for o in ('testa', 'omero_s', 'omero_d')}; To = [w['torace'] for _, w in PW]; aT = lis(ang('torace')); loc = np.stack([To[i].T @ acc['testa'][i] for i in range(n)]); giri = 6 if ciclo else 1; sub = 2; dt = h / sub; fuori = {}
    for o in ('collo', 'testa'):
        c = C[o]; x = np.zeros(3); v = np.zeros(3); R = np.zeros((n, 3))
        for g in range(giri):
            for i in range(n):
                fo = -np.degrees(aT[i]) * c['giro'] + V(-loc[i, 2], 0, loc[i, 0]) * c['spinta'] * 1.0
                R[i] = x
                for _ in range(sub): v = v + (fo * quanto - c['w'] ** 2 * x - 2 * c['z'] * c['w'] * v) * dt; x = x + v * dt
        fuori[o] = np.tanh(R / c['tetto']) * c['tetto']
    c = C['bocca']; x = v = 0.; R = np.zeros(n)
    for g in range(giri):      # la mandibola: si apre quando il teschio sale o si ferma di colpo, e richiudendosi batte
        for i in range(n):
            R[i] = x
            for _ in range(sub):
                v += (max(-60, acc['testa'][i, 1]) * c['spinta'] * quanto - c['w'] ** 2 * x - 2 * c['z'] * c['w'] * v) * dt; x += v * dt
                if x < 0: x = 0.; v = -.42 * v if v < 0 else v
                x = min(x, c['tetto'])
    fuori['bocca'] = R * bocca
    for l, k in (('s', braccia[0]), ('d', braccia[1])):
        c = C['b' + l]; x = np.zeros(3); v = np.zeros(3); R = np.zeros((n, 3))
        for g in range(giri):
            for i in range(n):
                R[i] = To[i].T @ x
                for _ in range(sub): v = v + (-acc['omero_' + l][i] * c['k'] * quanto - c['w'] ** 2 * x - 2 * c['z'] * c['w'] * v) * dt; x = x + v * dt
        fuori['b' + l] = np.tanh(R / c['tetto']) * c['tetto'] * k
    def dopo(t):
        q = dict(f(t)); u = (t % d if ciclo else min(t, d)) / h; i = min(int(u), n - 1); j = (i + 1) % n if ciclo else min(i + 1, n - 1); a = u - i; e = 1. if ciclo else 1 - gradino(d - fine, d - .02, t); z = {o: (R[i] * (1 - a) + R[j] * a) * e for o, R in fuori.items()}
        for o in ('collo', 'testa'): q[o] = tuple(np.array(q.get(o, (0, 0, 0)), float) + z[o])
        q['bocca'] = max(float(q.get('bocca', 0.)), 0.) + float(z['bocca'])
        for l in 'sd': q['M' + l] = tuple(np.array(q['M' + l], float) + z['b' + l])
        return q
    return dopo

def passi(t, T, v, piedi):
    """Piedi con tempi diversi. Ogni piede: inizio (quando tocca, 0-1), appoggio (0-1), centro (m, quanto sta avanti in media), largo, giro (gradi), alza, punta (gradi con cui stacca), tacco (con cui arriva), calcio, trascina (gradi della punta che gratta)."""
    q, su = {}, []
    for l, s in (('s', 1), ('d', -1)):
        p = piedi[l]; f = (t / T - p['inizio']) % 1.; du = p['appoggio']; S = v * du * T; ce, la = p.get('centro', 0.), p.get('largo', .02); gi = p.get('giro', 0.); ta, ti = p.get('punta', 26.), p.get('tacco', 14.)
        if f < du: u = f / du; su.append(l); q['P' + l] = (s * la, 0., S * (.5 - u) + ce, -ti * (1 - gradino(0, .17, u)) + ta * gradino(p.get('stacca', .56), 1.03, u), gi)
        else:
            u = (f - du) / (1 - du); m = -S / du * (1 - du) * p.get('frena', .50); h = u; zz = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * m + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * m; tr = p.get('trascina', 0.)
            pi = ta * (1 - gradino(0, .74, u)) + p.get('calcio', 14.) * np.sin(np.pi * u) - ti * gradino(.60, 1, u) if not tr else ta + (tr - ta) * gradino(0, .30, u) - (tr + ti) * gradino(.72, 1, u)
            q['P' + l] = (s * (la + p.get('fuori', .02) * np.sin(np.pi * u)), p.get('alza', .07) * np.sin(np.pi * u ** p.get('presto', .85)) ** 1.2, zz + ce, pi, gi + p.get('storce', 0.) * np.sin(np.pi * u))
    return q, su
def onda(f, *punti):
    """Curva periodica morbida che passa dai punti (fase, valore)."""
    x = np.array([p[0] for p in punti], float); y = np.array([p[1] for p in punti], float); n = len(x); f = f % 1.
    X = np.r_[x[-2:] - 1, x, x[:2] + 1]; Y = np.r_[y[-2:], y, y[:2]]; i = int(np.clip(np.searchsorted(X, f, 'right') - 1, 1, len(X) - 3)); h = X[i + 1] - X[i]; u = (f - X[i]) / h
    pen = lambda j: (lambda a, b: 2 * a * b / (a + b) if a * b > 0 else 0.)((Y[j] - Y[j - 1]) / (X[j] - X[j - 1]), (Y[j + 1] - Y[j]) / (X[j + 1] - X[j])); m0, m1 = pen(i) * h, pen(i + 1) * h
    return (2*u**3 - 3*u*u + 1) * Y[i] + (u**3 - 2*u*u + u) * m0 + (3*u*u - 2*u**3) * Y[i + 1] + (u**3 - u*u) * m1
def terna_onda(f, *punti): return tuple(onda(f, *[(p[0], p[1][k]) for p in punti]) for k in range(len(punti[0][1])))
