"""Scheletro, risolutore di pose e curve (senza Blender): da bacino, busto, piedi, impugnatura e lama alle rotazioni delle ossa.
Spazio: metri, fronte -Y, z in alto, destra del personaggio = -X. Angoli in gradi."""
import math
import numpy as np
V = lambda *a: np.array(a, float)
def norm(a):
    return np.asarray(a, float) / max(float(np.linalg.norm(a)), 1e-9)
def liscio(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def eul(p):
    """(si piega in avanti, di lato verso la sinistra, gira verso la sinistra): il busto gira sul proprio asse, poi si inclina nel mondo."""
    a, l, g = np.radians(p); return rx(a) @ ry(l) @ rz(g)
def asse(v, a):
    v = norm(v); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def angolo_asse(R):
    a = math.acos(np.clip((np.trace(R) - 1) / 2, -1, 1)); v = V(R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1])
    return (norm(v) if np.linalg.norm(v) > 1e-8 else V(0, 0, 1)), a
def parte(R, k): ax, a = angolo_asse(R); return asse(ax, a * k)
def mescola(A, B, k): return A if k <= 0 else B if k >= 1 else A @ parte(A.T @ B, k)
def terna(x, y): x = norm(x); z = norm(np.cross(x, y)); return np.stack([x, np.cross(z, x), z], 1)
def perp(v, d): return v - d * (v @ d)
def quat(R):
    """x, y, z, w"""
    t = np.trace(R)
    if t > 0: s = math.sqrt(t + 1) * 2; q = ((R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4)
    elif R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]: s = math.sqrt(1 + R[0, 0] - R[1, 1] - R[2, 2]) * 2; q = (s / 4, (R[0, 1] + R[1, 0]) / s, (R[0, 2] + R[2, 0]) / s, (R[2, 1] - R[1, 2]) / s)
    elif R[1, 1] > R[2, 2]: s = math.sqrt(1 + R[1, 1] - R[0, 0] - R[2, 2]) * 2; q = ((R[0, 1] + R[1, 0]) / s, s / 4, (R[1, 2] + R[2, 1]) / s, (R[0, 2] - R[2, 0]) / s)
    else: s = math.sqrt(1 + R[2, 2] - R[0, 0] - R[1, 1]) * 2; q = ((R[0, 2] + R[2, 0]) / s, (R[1, 2] + R[2, 1]) / s, s / 4, (R[1, 0] - R[0, 1]) / s)
    q = np.array(q); return q / np.linalg.norm(q)

# ------------------------------------------------------------------ curve
def curva(T, Y, t, ciclo=False):
    """Curva di Hermite con pendenze continue che non superano mai i valori scritti (niente rimbalzi non voluti)."""
    T, Y = np.asarray(T, float), np.asarray(Y, float); t = np.atleast_1d(np.asarray(t, float))
    if len(T) == 1: return np.repeat(Y, len(t), 0)
    if ciclo: D = T[-1] - T[0]; t = T[0] + (t - T[0]) % D; T = np.r_[T[-2] - D, T, T[1] + D]; Y = np.vstack([Y[-2], Y, Y[1]])
    h = np.diff(T)[:, None]; s = np.diff(Y, axis=0) / h; m = np.zeros_like(Y)
    if len(T) > 2:
        a = (s[:-1] * h[1:] + s[1:] * h[:-1]) / (h[1:] + h[:-1]); lim = 2.6 * np.minimum(np.abs(s[:-1]), np.abs(s[1:])); m[1:-1] = np.where(s[:-1] * s[1:] > 0, np.clip(a, -lim, lim), 0)
    i = np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(T) - 2); H = h[i]; u = np.clip((t - T[i])[:, None] / H, 0, 1)
    return (2*u**3 - 3*u**2 + 1) * Y[i] + (u**3 - 2*u**2 + u) * H * m[i] + (3*u**2 - 2*u**3) * Y[i+1] + (u**3 - u**2) * H * m[i+1]
def sfuma(A, sigma, ciclo=False):
    """Media pesata nel tempo (sigma in campioni): toglie gli spigoli di accelerazione."""
    if sigma < .3: return A
    r = int(math.ceil(sigma * 3)); k = np.exp(-.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum(); n = len(A)
    if ciclo: B = np.vstack([A[(np.arange(-r, 0)) % (n - 1)], A, A[(np.arange(1, r + 1)) % (n - 1)]])       # il primo e l'ultimo campione sono uguali
    else: B = np.vstack([2 * A[0] - A[np.clip(np.arange(r, 0, -1), 0, n - 1)], A, 2 * A[-1] - A[np.clip(n - 1 - np.arange(1, r + 1), 0, n - 1)]])
    return np.stack([np.convolve(B[:, j], k, 'valid') for j in range(A.shape[1])], 1)

# ------------------------------------------------------------------ scheletro
DITA = (('index', (62, 78, 45)), ('middle', (70, 82, 48)), ('ring', (74, 84, 48)), ('pinky', (76, 84, 46)), ('thumb', (28, 38, 46)))
class Scheletro:
    """ossa: nome -> (padre, testa, ...); rot: nome -> matrice di riposo 3x3 (nello spazio di chi la passa)."""
    def __init__(s, ossa, rot):
        s.o, s.r = ossa, rot; s.ordine = []
        def giu(p):
            for n, (q, *_) in ossa.items():
                if q == p: s.ordine.append(n); giu(n)
        giu(None); H = s.H = lambda n: s.o[n][1]
        s.mano, s.presa = {}, {}
        for k in 'lr':
            dm = norm(H('middle_01_' + k) - H('hand_' + k)); lat = norm(perp(norm(H('index_01_' + k) - H('pinky_01_' + k)), dm)); s.mano[k] = (lat, dm); s.presa[k] = H('presa_' + k) - H('hand_' + k)
        s.spalle0 = (H('upperarm_l') + H('upperarm_r')) / 2
        s.gamba = np.linalg.norm(H('calf_l') - H('thigh_l')) + np.linalg.norm(H('foot_l') - H('calf_l')); s.tallone, s.punta = .068, .085
        s.prec = {}            # torsione del fotogramma prima, per non saltare dall'altra parte
        s.elsa = .108          # distanza tra i due pugni sull'impugnatura
        s.manico = .0155       # raggio dell'impugnatura: le dita ci si chiudono intorno (presa_vera.py)
        s.strette = {}
        s.indice = 0.         # gesti: indice destro teso, per indicare
        s.libera = False       # gesti a mani vuote: anche la destra è una mano aperta, che si gira con por e si chiude con pugnor
        s.coppia = None        # due armi corte: verso della mano sinistra lungo la sua lama (-1 = presa rovesciata, la lama esce dal mignolo)
        s.arriva, s.molla = .040, .86      # quanto il pugno va oltre il polso a braccio teso, e da che punto il braccio rallenta prima di arrivare disteso
        s.coppia_r = 1         # lo stesso per la destra: 1 = la lama esce dal pollice
        s.vuota = False        # coppia: la sinistra non porta niente: mano aperta, si gira con pol e si chiude con pugno
        s.tira = False         # arco: la sinistra tiene l'arco (lamas: l'asta verso l'alto, taglio: dove si tira), la destra la corda o la freccia; due: quanto la destra stringe, pugnor: quanto è chiusa quando è aperta
        s.lama = 0.            # arma lunga: distanza della punta dal pugno destro. Con questa misura la punta non entra a terra e tutte e due le mani arrivano all'elsa
    def risolvi(s, p):
        """Come _risolvi; poi, se la posa ha un 'giro' (rotazione, perno, spostamento), tutto il corpo gira intero attorno al perno: ruote e capriole."""
        D, b = s._risolvi(p); g = p.get('giro')
        if g is None: return D, b
        R, c, su = g
        for n in D: D[n] = R @ D[n]
        for n in s.P: s.P[n] = c + su + R @ (s.P[n] - c)
        return D, s.P['pelvis'] - s.H('pelvis')
    def _risolvi(s, p):
        """Ritorna D (rotazione globale rispetto al riposo) per osso e lo spostamento del bacino. In s.P restano le posizioni."""
        o, H = s.o, s.H; D, P = {'Root': np.eye(3)}, {'Root': H('Root')}; s.P, s.D, s.info = P, D, {}; bac = np.array(p['bac'], float)
        def testa(n): q = o[n][0]; P[n] = P[q] + D[q] @ (H(n) - H(q)); return P[n]
        Rb = eul(p['bacr']); D['pelvis'] = Rb; P['pelvis'] = H('pelvis') + bac; Rt = eul(p['pet'])
        for n, k in (('spine_01', .30), ('spine_02', .66), ('spine_03', 1.)): testa(n); D[n] = mescola(Rb, Rt, k)
        Rh = eul(p['tes']); testa('neck_01'); D['neck_01'] = mescola(Rt, Rh, .5); testa('head'); D['head'] = Rh
        for k, lato in (('l', 1), ('r', -1)): s._gamba(p, k, lato, Rb, testa)
        O = s.O = P['spine_03'] + Rt @ (s.spalle0 - H('spine_03')); G = {}
        due = float(np.ravel(p.get('due', 0))[0]); imp, lam = O + Rt @ np.array(p['md'], float), norm(Rt @ np.array(p['lama'], float))
        if s.lama: imp, lam = s._tieni(imp, lam, due, Rt, float(np.ravel(p.get('terra', .06))[0]))
        s.voglia = dict(Rt=Rt, g=imp, b=lam)
        if s.coppia: return s._coppia(p, Rt, O, testa, bac)
        if 'e_r' in p:          # presa a due mani già scelta su tutta la mossa (due_mani.py)
            s._deciso(p, 'r', Rt, imp, lam, testa); s._deciso(p, 'l', Rt, imp - lam * s.elsa, lam, testa); s._resto(D, P, testa); return D, bac
        lib = O + Rt @ np.array(p['ml'], float)
        if s.libera: s._braccio(p, 'r', Rt, imp, testa); s._braccio(p, 'l', Rt, lib, testa); s._resto(D, P, testa); return D, bac
        G['r'] = s._braccio(p, 'r', Rt, imp, testa, lama=lam, rollio=p.get('rollio', 0.))
        if due > .001: b, e, g = G['r']; dest = g - b * s.elsa; s._braccio(p, 'l', Rt, lib + (dest - lib) * due, testa, lama=b, peso=due)
        else: s._braccio(p, 'l', Rt, lib, testa)
        s.info['asse_l'] = Rt.T @ (D['presa_l'] @ s.mano['l'][0])
        s._resto(D, P, testa); return D, bac
    def _coppia(s, p, Rt, O, testa, bac):
        """Un'arma per mano: ogni braccio porta il suo ferro (md e lama a destra, ml e lamas a sinistra) senza sapere dell'altro."""
        H, D, P = s.H, s.D, s.P; s.voglia = dict(Rt=Rt); L = sum(np.linalg.norm(H(a) - H(b)) for a, b in (('upperarm_l', 'lowerarm_l'), ('lowerarm_l', 'hand_l'))) + s.arriva; R = .985 * L; mo = s.molla
        for k, q, l, v in (('r', 'md', 'lama', s.coppia_r), ('l', 'ml', 'lamas', s.coppia)):
            g = O + Rt @ np.array(p[q], float); sp = P['spine_03'] + Rt @ (H('upperarm_' + k) - H('spine_03') + V(0, -.03, .01)); a = g - sp; n = np.linalg.norm(a)
            if n > mo * R: g = sp + a / n * (R - (1 - mo) * R * math.exp(-(n - mo * R) / ((1 - mo) * R)))
            s.voglia['g_' + k], s.voglia['b_' + k] = g, norm(Rt @ np.array(p[l], float)) * v
            if s.vuota and k == 'l': s._braccio(p, k, Rt, sp + a if n <= mo * R else g, testa)
            elif 'e_r' in p: s._deciso(p, k, Rt, g, s.voglia['b_' + k], testa)
            else: s._braccio(p, k, Rt, g, testa)
        s._resto(D, P, testa); return D, bac
    def _resto(s, D, P, testa):
        for n in s.ordine:
            if n not in D: D[n] = D[s.o[n][0]]
            if n not in P: testa(n)
    def _tieni(s, g, b, due, Rt, terra):
        """Porta l'impugnatura dove arrivano tutte e due le braccia, senza toccare la direzione della lama; poi la punta sta sopra terra. Tutto con curve dolci, così nel tempo non c'è uno scalino."""
        H = s.H; L = sum(np.linalg.norm(H(a) - H(b_)) for a, b_ in (('upperarm_l', 'lowerarm_l'), ('lowerarm_l', 'hand_l'))) + .040; molle = lambda x, r: x if x < .86 * r else r - .14 * r * math.exp(-(x - .86 * r) / (.14 * r))
        sp = {k: s.P['spine_03'] + Rt @ (H('upperarm_' + k) - H('spine_03') + V(0, -.03, .01)) for k in 'lr'}; R = .985 * L; b0 = b
        for _ in range(3):
            q = g.copy()
            for _ in range(10):
                a = q - sp['r']; n = np.linalg.norm(a); q = q + a / max(n, 1e-6) * (molle(n, R) - n)
                if due > .001: a = q - b * s.elsa - sp['l']; n = np.linalg.norm(a); q = q + a / max(n, 1e-6) * (molle(n, R) - n) * min(1., due)
            z = (terra - q[2]) / s.lama; x = b0[2] - z; k = .05; alza = k * math.log1p(math.exp(np.clip(-x / k, -40, 40))) if x < .5 else 0.; z2 = min(b0[2] + alza, .995); o = b0 * V(1, 1, 0); n = np.linalg.norm(o); b = V(*(o[:2] / max(n, 1e-6) * math.sqrt(max(1e-6, 1 - z2 * z2))), z2)
        return q, b
    def _clavicola(s, p, k, Rt, presa, testa):
        H, D = s.H, s.D; seg = 1 if k == 'l' else -1; cl, n1 = 'clavicle_' + k, 'upperarm_' + k; c = testa(cl); sp = c + Rt @ (H(n1) - H(cl)); v = Rt.T @ (presa - sp); v = v / max(np.linalg.norm(v), .35); ex = p.get('s' + k, (0, 0))
        al = math.radians(-6 + 28 * float(liscio(-.45, 1.0, v[2])) + float(ex[0])); av = math.radians(18 * float(np.clip(-v[1] - .25, -.7, .75)) + 16 * float(np.clip(-v[0] * seg, 0, 1)) + float(ex[1])); D[cl] = Rt @ ry(-seg * al) @ rz(-seg * av); return testa(n1)
    @staticmethod
    def avvita(tw):
        """quanto l'avambraccio segue il giro della mano (tw, radianti): poco più di metà, finché il giro è di quelli che un braccio può fare. Oltre torna piano verso il dritto e a mezzo giro è zero:
        così passando dall'altra parte non c'è nessun salto. Prima polso e avambraccio si rovesciavano in un fotogramma (28/12, quindici mosse)"""
        tw = math.remainder(tw, 2 * math.pi); return .55 * tw * (1 - float(liscio(1.75, math.pi, abs(tw))))
    def _deciso(s, p, k, Rt, presa, b, testa):
        """Braccio con mano e gomito già scelti: nessun ripensamento, quindi nessun salto."""
        import due_mani as dm_; H, D, P = s.H, s.D, s.P; n1, n2, n3 = 'upperarm_' + k, 'lowerarm_' + k, 'hand_' + k; a = s._clavicola(p, k, Rt, presa, testa); q = lambda v: np.asarray(v, float)[None]; A, F, Dm, g, f, polso, av, piega, tw, manca = [x[0] for x in dm_.braccio(s, k, q(a), q(presa), q(b), q(p['e_' + k]), q(p['q_' + k]), np.array([p['s_' + k + '_']]))]
        D[n1], D[n2], D[n3] = A, asse(av, s.avvita(float(tw))) @ F, Dm; P[n2], P[n3] = g, f; lat, dm = s.mano[k]; D['presa_' + k] = terna(b, np.asarray(p['e_' + k], float)) @ terna(lat, dm).T; testa('presa_' + k)
        s.info['tira_' + k] = float(np.linalg.norm(f - polso)); s.info['polso_' + k] = (math.degrees(piega), math.degrees(tw)); s.info['gomito_' + k] = 0.
        s._dita(k, Dm, b, *((float(np.ravel(p['pugnor'])[0]), float(np.clip(np.ravel(p['due'])[0], 0, 1))) if s.tira and k == 'r' else (1., 1.)))
    def _dita(s, k, Dm, b, g, stretta):
        """g: quanto è chiuso il pugno vuoto; stretta: 1 = le falangi si appoggiano al manico che va nella direzione b."""
        lat, dm = s.mano[k]; ax0 = lat * (-1 if k == 'l' else 1); L = {}
        if stretta < 1:
            for dito, ch in DITA:
                R = np.eye(3); a_ = norm(dm * (1 if k == 'l' else -1) * .8 + ax0 * .55) if dito == 'thumb' else ax0
                for i in (1, 2, 3): R = R @ asse(a_, math.radians(ch[i-1] * (g * (1 - s.indice) if dito == 'index' else g))); L[f'{dito}_0{i}_{k}'] = R
        if stretta > 0:
            from presa_vera import Presa
            if k not in s.strette: s.strette[k] = Presa(s.H, k, s.manico)
            F = s.strette[k].dita(Dm.T @ b); L = F if stretta >= 1 else {n: mescola(L[n], F[n], stretta) for n in F}
        for n, R in L.items(): s.D[n] = Dm @ R
    def _gamba(s, p, k, lato, Rb, testa):
        H, D, P = s.H, s.D, s.P; pal, gir = [float(x) for x in p['p' + k + 'a']]; suolo = np.array(p['p' + k], float); n1, n2, n3, n4 = 'thigh_' + k, 'calf_' + k, 'foot_' + k, 'ball_' + k; a = testa(n1); av = H(n4) - H(n3); g0 = math.atan2(av[0], -av[1]); b0 = H(n4) * V(1, 1, 0); Z = rz(math.radians(gir) - g0) @ ry(math.radians(lato * float(np.ravel(p.get('ri' + k, 0))[0]))); ter = 1 - liscio(.0, .07, suolo[2])
        def caviglia(pal):
            F = Z @ rx(math.radians(pal))
            if pal >= 0: dita = pal - min(pal, 36) * ter; q = suolo + V(0, 0, max(0, s.punta * math.sin(math.radians(max(dita, 0))) - suolo[2]) if dita > 0 else 0); return F, q + F @ (H(n3) - b0), dita
            h0 = H(n3) * V(1, 1, 0) - norm(av * V(1, 1, 0)) * s.tallone; return F, suolo + Z @ (h0 - b0) + F @ (H(n3) - h0), pal
        F, an, dita = caviglia(pal); l = np.linalg.norm(an - a) / s.gamba; q0, q1 = p.get('tesa', (.955, .994))
        if l > q0:                # la gamba arriva alla distesa con dolcezza: a terra si alza il tallone e la pianta resta dov'è, in aria il piede segue l'anca
            lim = (q0 + (q1 - q0) * (1 - math.exp(-(l - q0) / (q1 - q0)))) * s.gamba; a_terra = 1 - float(liscio(.0, .05, suolo[2]))
            if a_terra > 0 and pal > -40:
                lo, hi = pal, 78
                for _ in range(14): m = (lo + hi) / 2; q = caviglia(m); lo, hi = (m, hi) if np.linalg.norm(q[1] - a) > lim else (lo, m)
                F, an, dita = caviglia(pal + (hi - pal) * a_terra); s.info['tallone_' + k] = hi
            d = np.linalg.norm(an - a)
            if d > lim and a_terra < 1: an = a + (an - a) / d * lim
        s.info['manca_' + k] = max(0, np.linalg.norm(an - a) - s.gamba * .9985)
        gi = float(np.ravel(p.get('gi' + k, 0))[0]); gb = float(p['bacr'][2]); rel = (gir - gb + 180) % 360 - 180; polo = rz(math.radians(gb + rel * .75 + lato * gi)) @ V(0, -1, 0) + Rb @ V(0, -1, 0) * (.35 + 4 * float(liscio(35, 75, abs(float(p['bacr'][0])))))
        D[n1], D[n2] = s.due(H(n1), H(n2), H(n3), a, an, polo, V(0, -1, 0)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); D[n3] = F; testa(n4); D[n4] = Z @ rx(math.radians(dita))
    def _braccio(s, p, k, Rt, presa, testa, lama=None, rollio=0., peso=1.):
        H, D, P = s.H, s.D, s.P; seg = 1 if k == 'l' else -1; cl, n1, n2, n3 = 'clavicle_' + k, 'upperarm_' + k, 'lowerarm_' + k, 'hand_' + k; c = testa(cl); sp = c + Rt @ (H(n1) - H(cl)); v = Rt.T @ (presa - sp); v = v / max(np.linalg.norm(v), .35); ex = p.get('s' + k, (0, 0))
        al = math.radians(-6 + 28 * float(liscio(-.45, 1.0, v[2])) + float(ex[0])); av = math.radians(18 * float(np.clip(-v[1] - .25, -.7, .75)) + 16 * float(np.clip(-v[0] * seg, 0, 1)) + float(ex[1]))
        D[cl] = Rt @ ry(-seg * al) @ rz(-seg * av); a = testa(n1); polo = Rt @ np.array(p['go' + k], float); lat, dm = s.mano[k]; L = np.linalg.norm(H(n2) - H(n1)) + np.linalg.norm(H(n3) - H(n2)); R0 = terna(lat, dm)
        base = presa - norm(presa - a) * .10; d0 = norm(base - a); polo = norm(polo); q = perp(polo, d0); w = 1 - float(liscio(.25, .7, np.linalg.norm(q)))
        if w > 0: polo = q + w * perp(Rt @ norm(V(seg * .55, .35, -.75)), d0)          # gomito quasi in linea col braccio: decide il verso naturale, in basso e in fuori
        fi0 = .12 * s.prec.get(k, (0., 0., 0.))[2]
        def prova(polo, giri=7):
            fi = w = 0.
            polso = base; giri = giri + 4 if lama is not None else 14
            for _ in range(giri):
                d = polso - a; l = np.linalg.norm(d); so = .05 * L; t = polso if l < L - so else a + d / l * (L - so * math.exp(-(l - L + so) / so) * 1.0); D[n1], D[n2] = s.due(H(n1), H(n2), H(n3), a, t, polo, V(seg * .2, 1, -.15)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); av0 = norm(P[n3] - P[n2]); lib = D[n2]
                if k == 'l' or lama is None: f, dv, pr = np.radians(p.get('po' + k, (0, 0, 0))); lib = D[n2] @ asse(dm, pr) @ asse(lat, f) @ asse(np.cross(lat, dm), dv)
                if lama is None: Dm = lib; Dp = Dm
                else:
                    # l'avambraccio gira fin dove può per portare la lama nella direzione voluta, il resto lo fa il polso con la strada più corta; il filo si corregge con rollio
                    th = math.degrees(math.acos(np.clip(av0 @ lama, -1, 1))); x = lib @ lat; fi = math.atan2(np.cross(perp(x, av0), perp(lama, av0)) @ av0, perp(x, av0) @ perp(lama, av0)); fi += 2 * math.pi * round((fi0 - fi) / (2 * math.pi)); w = float(liscio(.12, .55, math.sin(math.radians(th))))
                    gira = asse(av0, w * 1.75 * math.tanh(fi / 1.75)) @ lib; x = gira @ lat; ar = np.cross(x, lama); e = norm(perp(asse(ar, math.atan2(np.linalg.norm(ar), x @ lama)) @ (gira @ dm), lama)) if np.linalg.norm(ar) > 1e-4 else norm(perp(gira @ dm, lama)); e = asse(lama, math.radians(float(np.ravel(rollio)[0]))) @ e; g = math.radians(np.clip((90 - th) * .45, -20, 22)); Dm = terna(math.cos(g) * lama - math.sin(g) * e, math.cos(g) * e + math.sin(g) * lama) @ R0.T; Dp = terna(lama, e) @ R0.T
                    if peso < 1: Dm = mescola(lib, Dm, peso)
                polso = polso * .35 + (presa - Dm @ s.presa[k]) * .65
            s.fi = fi; ax, an = angolo_asse(Dm @ D[n2].T); return Dm, Dp, polso, av0, (float(ax @ av0) * an if lama is None else fi * w)
        Dm, Dp, polso, av0, tw = prova(polo)
        if lama is not None:          # oltre quello che un avambraccio può girare, lavora la spalla: il gomito si sposta
            lim = math.radians(62); asse_b = norm(presa - a); pt = s.prec.get(k, (0., 0., 0.))[0]; tot = 0.
            if 'tot_' + k in p:       # secondo giro: correzione già lisciata nel tempo
                tot = float(p['tot_' + k]); Dm, Dp, polso, av0, tw = prova(asse(asse_b, tot) @ polo, 9)
            elif abs(tw) > lim or abs(pt) > .01:
                tot = pt; Dm, Dp, polso, av0, tw = prova(asse(asse_b, tot) @ polo)
                for _ in range(3):
                    pr = .12; pend = (prova(asse(asse_b, tot + pr) @ polo, 5)[4] - tw) / pr; pend = max(.3, pend) if pend > 0 else min(-.3, pend); zero = tw - pend * tot      # torsione che ci sarebbe col gomito al suo posto
                    vuole = math.copysign(max(0., abs(zero) - lim), zero); nuovo = float(np.clip(-.8 * vuole / pend, -1.15, 1.15))
                    if abs(nuovo - tot) < .01: break
                    tot = nuovo; Dm, Dp, polso, av0, tw = prova(asse(asse_b, tot) @ polo)
            s.prec[k] = (tot, tw, s.fi); s.info['tot_' + k] = tot
        ax, an = angolo_asse(Dm @ D[n2].T); tw = float(ax @ av0) * an
        s.info['tira_' + k] = float(np.linalg.norm(P[n3] - polso)); s.info['polso_' + k] = (math.degrees(math.acos(np.clip((Dm @ dm) @ av0, -1, 1))), math.degrees(tw))
        s.info['gomito_' + k] = 180 - math.degrees(math.acos(np.clip(norm(P[n2] - a) @ av0, -1, 1))); D[n2] = asse(av0, np.clip(tw, -2.4, 2.4) * .55) @ D[n2]; D[n3] = Dm; D['presa_' + k] = Dp; testa('presa_' + k)
        s.indice = float(np.ravel(p.get('indice', 0))[0]) if s.libera and k == 'r' else 0.; s._dita(k, Dm, Dp @ lat, float(np.ravel(p['pugnor' if s.libera and k == 'r' else 'pugno'])[0]), (1. if k == 'r' else peso) if lama is not None else 0.)
        return (norm(Dp @ lat), norm(Dp @ dm), P['presa_' + k].copy())
    @staticmethod
    def due(h1, h2, h3, a, t, polo, pol0):
        """Due ossa verso un punto: rotazioni globali di braccio e avambraccio (o coscia e polpaccio)."""
        L1, L2 = np.linalg.norm(h2 - h1), np.linalg.norm(h3 - h2); d = t - a; L = np.clip(np.linalg.norm(d), abs(L1 - L2) * 1.05 + .02, (L1 + L2) * .9985); d = norm(d); c = np.clip((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1); pn = norm(perp(polo, d)); g = a + d * L1 * c + pn * L1 * math.sqrt(1 - c * c); f = a + d * L
        n1 = np.cross(d, pn); r0 = norm(h2 - h1); r1 = norm(h3 - h2); d0 = norm(h3 - h1); p0 = perp(h2 - h1, d0)
        if np.linalg.norm(p0) < .02 or norm(p0) @ pol0 < .2: p0 = perp(pol0, d0)
        n0 = np.cross(d0, norm(p0))
        def m(x, n): x = norm(x); y = norm(perp(n, x)); return np.stack([x, y, np.cross(x, y)], 1)
        return m(g - a, n1) @ m(r0, n0).T, m(f - g, n1) @ m(r1, n0).T
