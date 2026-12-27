"""La mano che stringe davvero: ogni falange si appoggia al manico invece di piegarsi di un angolo fisso, e il pollice passa sopra indice e medio.
Il manico può stare un poco di traverso nel palmo: le dita lo seguono. Misure in metri, prese dalla maglia del guanto."""
import math
import numpy as np
FUORI = .007                     # il manico sta un dito fuori dal punto di presa, se no taglia il palmo (lo stesso valore in personaggi/index.ts)
SPESSO = dict(index=(.0125, .0095, .0060), middle=(.0140, .0095, .0060), ring=(.0130, .0090, .0060), pinky=(.0100, .0070, .0050))       # dall'osso al polpastrello, un poco meno del vero: la carne si schiaccia sul manico
CIMA = dict(index=.031, middle=.029, ring=.031, pinky=.023, thumb=.031); FINE = (96., 112., 82.)
def nz(v): return v / np.linalg.norm(v)
def rv(a):
    t = np.linalg.norm(a)
    if t < 1e-9: return np.eye(3)
    x, y, z = a / t; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K
class Presa:
    def __init__(s, H, k, r):
        s.H, s.k, s.r = H, k, r; s.dm = nz(H('middle_01_' + k) - H('hand_' + k)); l = H('index_01_' + k) - H('pinky_01_' + k); s.lat = nz(l - s.dm * (l @ s.dm)); c = H('presa_' + k) - H('hand_' + k); s.n = nz(c - s.dm * (c @ s.dm) - s.lat * (c @ s.lat)); s.C = H('presa_' + k) + s.n * FUORI
        s.ax = np.cross(s.dm, s.n); s.tav = {}
    CHIUDE = (0., 9., 15.)      # gradi in più per ogni falange: il guanto si vede chiuso anche di fronte
    def dita(s, h):
        """h: direzione del manico nello spazio di riposo della mano. Ritorna nome -> rotazione rispetto alla mano."""
        h = h * (1 if h @ s.lat > 0 else -1); out = {}; H, k = s.H, s.k
        for f, sp in SPESSO.items():
            P = [H(f'{f}_0{i}_{k}') for i in (1, 2, 3)]; c3 = s.C + h * (((P[0] - s.C) @ s.lat) / (h @ s.lat)); d2 = lambda v: np.array([v @ s.dm, v @ s.n]); c = d2(c3); p = d2(P[0]); prima = piega = 0.
            for i in range(3):
                q = d2(P[i+1] - P[i]) if i < 2 else d2(P[2] - P[1]); L = np.linalg.norm(q) if i < 2 else CIMA[f]; ang = math.atan2(q[1], q[0]); R = s.r + sp[i]; v = c - p; d = np.linalg.norm(v); fi = math.atan2(v[1], v[0]) - (math.asin(min(1, R / d))); fi = ang + (fi - ang + math.pi / 2) % (2 * math.pi) - math.pi / 2; giro = fi - ang
                giro = piega + float(np.clip(giro - piega, math.radians(-8), math.radians(FINE[i]))); piega = giro; giro += math.radians(s.CHIUDE[i]); out[f'{f}_0{i+1}_{k}'] = rv(s.ax * giro); fi = ang + giro; p = p + L * np.array([math.cos(fi), math.sin(fi)])
        t = math.degrees(math.atan2(h @ s.dm, h @ s.lat)); T = sorted(range(-30, 31, 10), key=lambda a: abs(a - t))[:2]; w = abs(t - T[1]) / 10 if abs(T[0] - T[1]) == 10 else 1.; w = min(max(w, 0), 1); a = s.pollice(T[0]) * w + s.pollice(T[1]) * (1 - w); a = a + np.array([0, 0, 0, .30, .60]); G = s._pol(a)      # il pollice si chiude sul manico: prima restava disteso lungo il palmo (parte B, 27/12/2026)
        for i in range(3): out[f'thumb_0{i+1}_{k}'] = G[i]
        return out
    def _pol(s, a):
        H, k = s.H, s.k; A, B, C = [H(f'thumb_0{i}_{k}') for i in (1, 2, 3)]; e = nz(np.cross(B - A, C - B)); G1 = rv(np.asarray(a[:3])); G2 = G1 @ rv(e * a[3]); return G1, G2, G2 @ rv(e * a[4])
    def pollice(s, t):
        """Cinque angoli del pollice per un manico di traverso di t gradi: la punta finisce sopra indice e medio, senza entrare nel manico."""
        if t in s.tav: return s.tav[t]
        from scipy.optimize import least_squares
        g = math.radians(t); h = s.lat * math.cos(g) + s.dm * math.sin(g); H, k = s.H, s.k; A, B, C = [H(f'thumb_0{i}_{k}') for i in (1, 2, 3)]; u = nz(C - B); e = nz(np.cross(B - A, C - B)); o = nz(s.n - h * (s.n @ h)); la = nz(np.cross(h, o)); la = la * (1 if la @ s.dm > 0 else -1)
        meta = s.C + h * .012 + (o * math.cos(.30) + la * math.sin(.30)) * (s.r + .030)
        def punti(a): G = s._pol(a); b = A + G[0] @ (B - A); c = b + G[1] @ (C - B); return G, b, c, c + G[2] @ u * CIMA['thumb']
        def costo(a):
            G, b, c, z = punti(a); r = list((z - meta) * 100)
            for q in (b, (b + c) / 2, c, (c + z) / 2): v = q - s.C; v = v - h * (v @ h); r.append(max(0, s.r + .0145 - np.linalg.norm(v)) * 220)
            v = z - s.C; v = nz(v - h * (v @ h)); pad = G[2] @ np.cross(e, u); r += list((pad + v) * .22); return np.array(r + list(np.asarray(a) * .10) + [max(0, -a[3]) * 4, max(0, -a[4]) * 4, max(0, a[3] - 1.2) * 4, max(0, a[4] - 1.2) * 4])
        x = min((least_squares(costo, x0) for x0 in (np.zeros(5), np.array([.4, 0, 0, .3, .3]), np.array([-.4, 0, 0, .3, .3]), np.array([0, .4, .4, .3, .3]), np.array([0, -.4, -.4, .3, .3]))), key=lambda q: q.cost); s.tav[t] = x.x; s.errore = float(np.linalg.norm(punti(x.x)[3] - meta)); return x.x
