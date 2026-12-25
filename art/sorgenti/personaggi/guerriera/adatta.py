"""Dal vestito del Guerriero a quello della Guerriera. I due corpi hanno la stessa rete, quindi per ogni punto della pelle si sa di quanto si sposta passando da uno all'altra:
ogni stoffa e ogni piastra segue la pelle che ha sotto (petto, vita, fianchi, polsi), e le parti rigide si spostano intere, senza schiacciarsi.
Lo stesso campo serve a chi adatta altri pezzi: vedi misure.json e campo.npz, letti da Campo.leggi()."""
import json, os
import numpy as np
from geo import V, norm, liscio, liscia
BRACCIA = ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb'); GAMBE = ('thigh', 'calf', 'foot', 'ball')
RIGIDI = ('fibbia', 'emblema', 'borchia', 'raggi', 'scudo', 'scudetto', 'perno', 'pomolo', 'fibb_', 'punta', 'nappa')
QUI = os.path.dirname(os.path.abspath(__file__))
class Campo:
    def __init__(s, uomo, donna, facce, zona):
        """uomo, donna (n,3): stessa rete. zona (n,): 0 busto, 1 braccia, 2 gambe."""
        s.uomo, s.zona = np.asarray(uomo, float), np.asarray(zona); s.d = np.asarray(donna, float) - s.uomo if facce is None else liscia(np.asarray(donna, float) - s.uomo, facce, 8, .5)
    @staticmethod
    def zone(pesi):
        k = list(pesi); M = np.stack([pesi[n] for n in k], 1); a = M[:, [n.startswith(BRACCIA) for n in k]].sum(1); g = M[:, [n.startswith(GAMBE) for n in k]].sum(1); return np.where(a > .5, 1, np.where(g > .5, 2, 0))
    @staticmethod
    def leggi(f=os.path.join(QUI, 'campo.npz')): q = np.load(f); c = Campo(q['uomo'], q['uomo'], None, q['zona']); c.d = q['d'].astype(float); return c
    def scrivi(s, f=os.path.join(QUI, 'campo.npz')): np.savez_compressed(f, uomo=s.uomo.astype(np.float32), d=s.d.astype(np.float32), zona=s.zona.astype(np.int8))
    def sposta(s, P, zone=(0, 1, 2), lato=0, largo=.018):
        """Spostamento dei punti P (n,3): media della pelle vicina delle zone date; lato +1/-1 usa solo quella metà del corpo. Più il punto è lontano dalla pelle, più la media è larga."""
        P = np.asarray(P, float); k = np.isin(s.zona, zone) & ((s.uomo[:, 0] * lato > -.012) if lato else True); U, D = s.uomo[k], s.d[k]; O = np.zeros_like(P)
        for i in range(0, len(P), 400): q = ((P[i:i + 400, None] - U[None]) ** 2).sum(-1); m = q.min(1, keepdims=True); w = np.exp(-(q - m) / (2 * (largo + .35 * np.sqrt(m)) ** 2)); O[i:i + 400] = w @ D / w.sum(1, keepdims=True)
        return O
def intero(P, Q, solo_giro=False):
    """La similitudine (giro, scala unica, spostamento) che porta P più vicino a Q: per metallo, fibbie e borchie."""
    a, b = P.mean(0), Q.mean(0); X, Y = P - a, Q - b; u, e, vt = np.linalg.svd(Y.T @ X); f = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]); R = u @ f @ vt; k = 1 if solo_giro else (e * np.diag(f)).sum() / (X ** 2).sum(); return b + k * X @ R.T
GAMBA = (V(.152, -.004, .500), V(.200, .004, .100))      # dal ginocchio alla caviglia sinistra, a metà della carne
def forme(P, zone, lato, nome):
    """Oltre alla pelle: vita più stretta, falde meno larghe in basso, gambali e stivali più fini attorno alla gamba."""
    x, y, z = P.T
    if zone == (1,): return P
    if zone == (2,) or nome.startswith('calzon'):
        s = np.sign(x) if not lato else lato; t = np.clip((GAMBA[0][2] - z) / (GAMBA[0][2] - GAMBA[1][2]), -.5, 1.05); cx, cy = s * (GAMBA[0][0] + (GAMBA[1][0] - GAMBA[0][0]) * t), GAMBA[0][1] + (GAMBA[1][1] - GAMBA[0][1]) * t; k = 1 - .09 * liscio(1.0, .60, z); P = np.stack([cx + (x - cx) * k, np.where(z > .12, cy + (y - cy) * k, y * (1 - .04 * liscio(.12, .10, z)) + (cy + (y - cy) * k - y) * liscio(.08, .12, z)), z], 1); x, y, z = P.T
        if zone == (2,): return P
    y = y - .024 * liscio(.70, .92, z) * liscio(1.14, 1.04, z) * liscio(-.1, .85, y / np.maximum(np.hypot(x, y), .02))      # dietro la falda cade dritta, senza gonfiarsi
    v = 1 - .055 * liscio(1.06, 1.17, z) * liscio(1.42, 1.29, z); g = 1 - (0 if nome.startswith('calzon') else .105) * liscio(1.13, .88, z); return np.stack([x * v * g, .012 + (y - .012) * v * (1 + (g - 1) * .6), z], 1)
def vesti(campo, p):
    """Sposta un pezzo del vestito del Guerriero sul corpo femminile."""
    n = p.nome; lato = {'_l': 1, '_r': -1}.get(n[-2:], 0); W = p.pesi or {}; tot = sum(float(w.sum()) for w in W.values()) or 1; q = lambda z: sum(float(w.sum()) for k, w in W.items() if k.startswith(z)) / tot
    zone = (1,) if q(BRACCIA) > .55 else (2,) if q(('calf', 'foot', 'ball')) > .55 else (0, 2) if p.v[:, 2].max() < 1.24 else (0,)
    # i tre strati della falda si spostano insieme, se no quello sotto buca quello sopra
    d = campo.sposta(p.v, zone, lato, .055 if n.startswith('falda') else .030 if zone == (0, 2) else .018); Q = forme(p.v + d, zone, lato, n); p.v = intero(p.v, Q) if n.startswith(RIGIDI) else Q
    if n.startswith(('falda_sopra', 'falda_sotto')): r = p.v * V(1, 1, 0) - V(0, .012, 0); p.v = p.v + norm(r) * ((.012 if 'sopra' in n else .005) * liscio(1.12, 1.05, p.v[:, 2]))[:, None]
    if n == 'fibbia': c = V(p.v[:, 0].mean(), p.v[:, 1].max(), p.v[:, 2].mean()); p.v = c + (p.v - c) * V(.88, .92, .88)      # il drago della cintura, in proporzione alla vita
    return p
