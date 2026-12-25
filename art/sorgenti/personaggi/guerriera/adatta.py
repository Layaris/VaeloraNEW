"""Dal vestito del Guerriero a quello della Guerriera. I due corpi hanno la stessa rete, quindi per ogni punto della pelle si sa di quanto si sposta passando da uno all'altra:
ogni stoffa e ogni piastra segue la pelle che ha sotto (petto, vita, fianchi, polsi), e le parti rigide si spostano intere, senza schiacciarsi.
Lo stesso campo serve a chi adatta altri pezzi: vedi misure.json e campo.npz, letti da Campo.leggi()."""
import json, math, os
import numpy as np
from geo import V, norm, liscio, liscia, bvh_pezzi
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
    f_ = .022 * liscio(1.13, 1.00, z) * liscio(.52, .66, z) * liscio(.09, .19, np.abs(x)); x = x - np.sign(x) * f_; P = np.stack([x, y, z], 1)      # fianchi: due centimetri in meno per lato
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
    # sui fianchi la cinghia alta sta a un dito dal corpetto nero, se no quando si alleggerisce la maglia lui la buca
    if n in ('cintura_alta', 'corpetto'): th = np.abs(np.arctan2(p.v[:, 0], -p.v[:, 1])); p.v = p.v + norm(p.v * V(1, 1, 0) - V(0, .012, 0)) * (liscio(.5, .9, th) * (.006 if n == 'cintura_alta' else -.003 * liscio(1.215, 1.235, p.v[:, 2])))[:, None]
    if n == 'fibbia': c = V(p.v[:, 0].mean(), p.v[:, 1].max(), p.v[:, 2].mean()); p.v = c + (p.v - c) * V(.88, .92, .88)      # il drago della cintura, in proporzione alla vita
    return p
def _raggio(t, x, y, z):
    """Dov'è la stoffa di sotto guardando da fuori verso il centro, alla stessa quota."""
    from mathutils import Vector
    r = np.hypot(x, y - .012); d = np.stack([x / r, (y - .012) / r], 1); out = np.full(len(x), np.nan)
    for i in range(len(x)):
        h = t.ray_cast(Vector((d[i, 0] * .6, .012 + d[i, 1] * .6, z[i])), Vector((-d[i, 0], -d[i, 1], 0)), .56)
        if h[0] is not None: out[i] = math.hypot(h[0].x, h[0].y - .012)
    return out, r, d
def _intorno(v, a, largo=.022, massimo=False):
    """Media (o massimo addolcito) di un valore sui punti vicini dello stesso pezzo: dritto e rovescio della lamiera si muovono insieme e lo spessore resta."""
    q = ((v[:, None] - v[None]) ** 2).sum(-1)
    if massimo: a = np.where(q < largo ** 2 * 2.2, a[None], 0).max(1)
    w = np.exp(-q / (2 * largo ** 2)); return w @ a / w.sum(1)
def aderisci(pz):
    """Le falde di cuoio e i teli dietro pendono sul fianco invece di aprirsi a campana: quello che sporge oltre i calzoni si riduce, con la stessa regola per tutti; poi, dal di sotto al di sopra, ogni strato si appoggia a quello che copre."""
    cal = [p for p in pz if p.nome.startswith('calzone')]; t = bvh_pezzi(*cal)
    for lato in ('_l', '_r', ''):
        fila = [p for n in ('straccio', 'falda_rossa', 'dietro_blu', 'falda_sotto', 'falda_sopra', 'dietro_rosso') for p in pz if p.nome == n + lato]; sotto = list(cal)
        if not lato: sotto += [p for p in pz if p.nome.startswith('dietro_blu')]
        for p in fila:
            x, y, z = p.v.T; rc, r, d = _raggio(t, x, y, np.maximum(z, .72)); e = r - rc; ok = ~np.isnan(e); e[~ok] = np.nanmedian(e) if ok.any() else 0      # sotto il ginocchio la stoffa continua dritta
            via = _intorno(p.v, np.maximum(e - .007, 0) * FALDE * liscio(1.150, 1.075, z)); p.v = p.v - np.c_[d * via[:, None], 0 * z]; vuole = bvh_pezzi(*sotto)
            if 'sopra' in p.nome or not lato: pass
            else: x, y, z = p.v.T; rc, r, d = _raggio(t, x, y, z); s = np.clip(np.nan_to_num(r - rc - .003 - .002 * fila.index(p), nan=0.), 0, .2) * liscio(.90, .97, z); p.v = p.v - np.c_[d * s[:, None], 0 * z]; sotto.append(p); vuole = bvh_pezzi(*[q for q in sotto if q is not p])      # quello che sta nascosto sotto il cuoio si stringe ai calzoni
            for _ in range(3): x, y, z = p.v.T; rc, r, d = _raggio(vuole, x, y, z); s = np.nan_to_num(rc + .0060 - r, nan=0.); p.v = p.v + np.c_[d * _intorno(p.v, np.clip(s, 0, .03) * liscio(1.128, 1.105, z) * (1 if 'sopra' in p.nome or not lato else liscio(.97, .90, z)), .014, True)[:, None], 0 * z]
            sotto = [q for q in sotto if q is not p] + [p]
    segue(pz, cal)
SEGUE = dict(falda_sopra=lambda z: 1 + 0 * z, falda_sotto=lambda z: .92 + 0 * z, falda_rossa=lambda z: .88 + 0 * z, straccio=lambda z: .70 + 0 * z, dietro_blu=lambda z: liscio(.76, .94, z), dietro_rosso=lambda z: liscio(.80, .96, z))
def segue(pz, cal):
    """Chi sta appoggiato ai calzoni si muove come loro: con il ginocchio alto o la gamba indietro la coscia non buca mai il cuoio. Solo i lembi in basso restano liberi."""
    C = np.vstack([p.v for p in cal]); nomi = sorted({n for p in cal for n in p.pesi}); M = np.vstack([np.stack([np.asarray(p.pesi.get(n, np.zeros(len(p.v)))) for n in nomi], 1) for p in cal])
    for p in pz:
        k = next((f(p.v[:, 2]) for n, f in SEGUE.items() if p.nome.startswith(n)), None)
        if k is None: continue
        W = np.zeros((len(p.v), len(nomi)))
        for i, v in enumerate(p.v): q = ((C - v) ** 2).sum(1); j = np.argpartition(q, 8)[:8]; w = 1 / (q[j] + 1e-5); W[i] = w @ M[j] / w.sum()
        W /= np.maximum(W.sum(1, keepdims=True), 1e-9); p.pesi = {n: np.asarray(w) * (1 - k) for n, w in p.pesi.items()}
        for j, n in enumerate(nomi): p.pesi[n] = p.pesi.get(n, 0) + W[:, j] * k
FALDE = .78
# ---- braccia: le mosse sono solo rotazioni (e la strada del bacino), quindi le ossa delle braccia possono essere più corte di quelle del Guerriero senza rifare un movimento
CORTE = dict(clavicle=.90, upperarm=.95, lowerarm=.945)
def accorcia(ossa, pezzi):
    """Spalle e braccia nelle misure di una donna di 1,75 m: ogni osso si accorcia lungo se stesso e porta con sé chi ha attaccato. ossa: nome -> (padre, testa, coda). Ritorna le ossa nuove; i pezzi si spostano con i loro pesi.
    Chi cuce un pezzo nuovo per lei (armature, vesti) lo passa da qui per ultimo, dopo vesti()."""
    nuove, via, asse = {}, {}, {}; figli = {}
    for n, (p, *_) in ossa.items(): figli.setdefault(p, []).append(n)
    CAPO = dict(clavicle='upperarm', upperarm='lowerarm', lowerarm='hand')
    def giu(n, s):
        p, h, t = ossa[n]; h, t = np.asarray(h, float), np.asarray(t, float); b, l = n[:-2], n[-2:]; k = CORTE.get(b, 1.); via[n] = s; f = s
        if k < 1: d = np.asarray(ossa[CAPO[b] + l][1], float) - h; u = norm(d); asse[n] = (h, u, k, np.linalg.norm(d)); f = s + d * (k - 1)
        nuove[n] = (p, h + s, t + s if k == 1 else t + s + u * ((t - h) @ u) * (k - 1))
        for q in figli.get(n, []): giu(q, f if k < 1 and q == CAPO[b] + l else s if k == 1 else s + asse[n][1] * float(np.clip((np.asarray(ossa[q][1]) - h) @ asse[n][1], 0, asse[n][3])) * (k - 1))
    for n in figli.get(None, []): giu(n, np.zeros(3))
    for p in pezzi:
        D = np.zeros_like(p.v); T = np.zeros(len(p.v))
        for n, w in (p.pesi or {}).items():
            if n not in via: continue
            q = np.broadcast_to(via[n], p.v.shape)
            if n in asse: h, u, k, L = asse[n]; q = q + (np.clip((p.v - h) @ u, -.02, L) * (k - 1))[:, None] * u
            D += np.asarray(w)[:, None] * q; T += w
        p.v = p.v + D / np.maximum(T, 1e-9)[:, None]
    return nuove
