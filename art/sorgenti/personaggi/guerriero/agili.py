"""Ninja e Sciamana: quello che hanno in comune (29/12/2026).
botte(): i colpi ricevuti. Prima ogni reazione era una mossa a sé, scritta quando le guardie erano altre: la Sciamana, colpita, scambiava di colpo piedi e braccia; il Ninja volava indietro di mezzo metro.
Adesso si parte dalla guardia vera, i piedi restano dove sono e il corpo cede come una molla: prima il bacino, poi il petto, la testa in ritardo, le braccia per ultime; passa appena oltre e si ferma.
passi2(): camminata, corsa e fermate con un ferro per mano, tutte e due le braccia mosse dall'animatore."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, norm, liscio, eul
from scheletro import asse, mescola, quat, ry
from vero import Vero, Posa, Fonte, leggi, fondi, misto, osso, A, TRAVERSO, torce, sciolto, gira_verso, muovi
from vero_paio import Paio
from vero_luna import Luna
from vero_due import da_mossa, presa
def molla(t, f, z=.5, da=0.):
    """la spinta di un urto: parte da zero, arriva a uno, torna passando appena oltre. f: volte al secondo; z: quanto è frenata; da: ritardo"""
    w = 2 * math.pi * f; d = w * math.sqrt(1 - z * z); g = lambda x: np.exp(-z * w * x) * np.sin(d * x); x = np.maximum(np.asarray(t, float) - da, 0); picco = math.atan2(math.sqrt(1 - z * z), z) / d; return g(x) / g(picco)
def posa_di(sk, m, i=0):
    """la posa di una mossa nostra a un certo fotogramma, scritta come quelle dell'animatore"""
    W, _ = m.campiona(sk); return da_mossa(sk, W[i], m.info[i]['P'], {k: np.array(m.pose[i][k], float) for k in ('pl', 'pr')})
class _Botta:
    """prende il posto di `originale`: la guardia, spinta. spinta: gradi (indietro +, verso la sinistra, gira verso la sinistra) del petto; dbac: metri del bacino (x, y, z)"""
    def prepara(s, G, spinta, dbac, f, passo, lato, braccia, collo): s.G, s.spinta, s.dbac, s.ff, s.passino, s.lato, s.bracc, s.collo = G, spinta, dbac, f, passo, lato, braccia, collo; return s
    tardi = .045      # secondi: le braccia seguono la schiena
    ferro = None   # secondi: comincia a cadere, è giù, comincia a tornare, è di nuovo in guardia
    apre = {}      # {mano: verso}: col colpo il ferro va lì, fuori dalla sagoma: da dietro si continua a vedere
    testa = 0.     # secondi: la testa resta dov'era e segue le spalle con questo ritardo
    anca = 0.      # gradi: il bacino cede da una parte (+ scende la destra)
    def originale(s, sk, t):
        g, f = s.G, s.ff; b, c, h, m = float(molla(t, f)), float(molla(t, f * .96, .48, .012)), float(molla(t, f * 1.12, .40, .034)), float(molla(t, f * .86, .46, s.tardi)); fine = 1 - float(liscio(s.tot - .16, s.tot - .02, t)); b, c, h, m = (x * fine for x in (b, c, h, m)); q = Posa(); q.__dict__.update(g.__dict__); q.D = dict(g.D)
        i, l, y = s.spinta; x = b if b > 0 else .35 * b; z = c if c > 0 else .35 * c      # tornando il busto si raddrizza e basta: se passa oltre, di spalle è un inchino
        Rp = eul(V(-i * .30 * x, l * .30 * b - s.anca * b, y * .30 * b)); Rc = eul(V(-i * z, l * c, y * c)); ci, cl, cy = s.collo; ct = float(molla(t, f * .96, .48, .012 + s.testa)) * fine if s.testa else c; Rh = eul(V(-i * .55 * z - ci * h, l * .6 * ct + cl * h, y * (.55 if s.testa else .35) * ct + cy * h))
        for n in list(q.D):
            r = n.split('_')[0]
            if n == 'pelvis': q.D[n] = Rp @ g.D[n]
            elif n in ('spine_01', 'spine_02'): q.D[n] = mescola(Rp, Rc, .33 if n == 'spine_01' else .66) @ g.D[n]
            elif n == 'neck_01': q.D[n] = mescola(Rc, Rh, .5) @ g.D[n]
            elif n == 'head': q.D[n] = Rh @ g.D[n]
            elif r in ('thigh',): q.D[n] = mescola(np.eye(3), Rp, .5) @ g.D[n]
            elif r in ('foot', 'ball', 'calf'): pass
            else: q.D[n] = Rc @ g.D[n]
        for k, seg in (('l', 1), ('r', -1)):
            su, fu = s.bracc.get(k, (0, 0)); B = Rc @ asse(norm(Rc.T @ V(1, 0, 0)), math.radians(-su * m)) @ asse(V(0, 1, 0), math.radians(-seg * fu * m)); s.giri[k].append(B); q.D['upperarm_' + k] = B @ g.D['upperarm_' + k]; q.D['hand_' + k] = B @ g.D['hand_' + k]
            u, v, p = getattr(g, 'braccio_' + k); setattr(q, 'braccio_' + k, (B @ u, B @ v, B @ p)); ap = s.apre.get(k); B = gira_verso(B @ getattr(g, 'lama_' + k)[0], norm(V(*ap)), max(0., min(1., m)) if s.ferro is None else float(liscio(*s.ferro[:2], t)) * (1 - float(liscio(*s.ferro[2:], t)))) @ B if ap else B; q.D['hand_' + k] = B @ g.D['hand_' + k]; a, e = getattr(g, 'lama_' + k); setattr(q, 'lama_' + k, (B @ a, B @ e)); u, v, p = getattr(g, 'gamba_' + k); R = mescola(np.eye(3), Rp, .5); setattr(q, 'gamba_' + k, (R @ u, v, R @ p))
        d = V(*s.dbac); q.bac = g.bac + V(d[0] * b, d[1] * b, d[2] * float(molla(t, f * 1.05, .55, .02)) * fine)
        if s.passino:      # un colpo pesante sposta il piede dietro: fa mezzo passo per reggersi, poi torna
            k, x, y, t0, t1, t2, t3 = s.passino; w0, w1 = float(liscio(t0, t1, t)), float(liscio(t2, t3, t)); w = w0 * (1 - w1); z = .07 * math.sin(math.pi * np.clip((t - t0) / (t1 - t0), 0, 1)) + .05 * math.sin(math.pi * np.clip((t - t2) / (t3 - t2), 0, 1)); setattr(q, 'piede_' + k, getattr(g, 'piede_' + k) + V(x * w, y * w, z)); r = float(liscio(t0, t1 + .10, t)) * (1 - float(liscio(t2 - .05, t3 + .05, t))); q.bac = q.bac + V(x * .4 * r, y * .5 * r, -.035 * r)
        return q
    def campiona(s, sk):
        """le mani restano strette come in guardia: il ferro segue il braccio, non si sceglie niente di nuovo"""
        s.giri = {'l': [], 'r': []}; s.scelte = None; s.righe = [None] * s.n; Vero.campiona(s, sk); s.scelte = {}
        for k in 'lr':
            e, g = s.capi[0][k]; s.scelte['e_' + k] = np.array([B @ np.asarray(e, float) for B in s.giri[k][:s.n]]); s.scelte['s_' + k] = np.full(s.n, float(g))
        return s._tutte(sk)
class BottaVera(_Botta, Vero):
    def campiona(s, sk): s.giri = {'l': [], 'r': []}; return Vero.campiona(s, sk)
def urti(sk, g, fine):
    """I colpi presi dal Guerriero con la spada (31/12). Di spalle prima si vedeva un uomo che si sedeva: il bacino scendeva di trenta centimetri, le braccia restavano lungo i fianchi e la spada spariva davanti al corpo; nel colpo forte il polso faceva mezzo giro in due fotogrammi.
    Adesso come per gli altri: si parte dalla guardia vera e il corpo cede come una molla. La spalla della spada va indietro, il braccio si spalanca col ferro fuori dalla sagoma, la mano libera sale a parare l'equilibrio."""
    M = {}
    def fa(n, spinta, dbac, r, l, apre, d=.35, coda=.30, f=2.05, passo=None, collo=(9, 0, 0), eventi=(), tardi=.045, ferro=None, testa=0., anca=0.):
        x = M[n] = BottaVera(n, d, [], coda=coda, eventi=list(eventi), fine=fine, colpo=.4 * d, tiene=d + coda - .12, polso=2, passo=1., strada=np.zeros(int((d + coda) * 240) + 4)); x.suolo = .05; x.tardi = tardi; x.ferro = ferro; x.apre = dict(r=apre) if apre else {}; x.testa, x.anca = testa, anca; x.prepara(g, spinta, dbac, f, passo, 'l', dict(r=r, l=l), collo)
    # leggero: cede la spalla e scatta la testa, il resto regge. Forte: prima il bacino e la schiena, con mezzo passo indietro; le braccia arrivano un decimo dopo, la mano libera resta sotto la spalla (alta sembrava un saluto) e il ferro fa un arco solo, giù e fuori
    fa('colpito', (5, -9, -36), (-.040, .020, -.034), (-4, 6), (4, 8), None, collo=(5, -6, 0), f=2.0, testa=.075, anca=8.)
    fa('colpito_dietro', (18, 0, -16), (0, -.12, -.055), (-20, 30), (-14, 40), (-.76, -.24, -.80), collo=(38, 0, 6), f=1.85, ferro=(.02, .14, .30, .58))
    fa('colpito_sinistra', (6, -21, -20), (-.080, .02, -.050), (4, 34), (14, 26), (-.80, -.46, .30), collo=(2, 10, 6))
    fa('colpito_destra', (6, 20, 20), (.080, .02, -.050), (14, 40), (0, 30), (-.74, -.60, .25), collo=(2, -10, -6))
    fa('colpito_forte', (34, 6, -34), (-.04, .175, -.070), (-10, 30), (2, 22), (-.78, -.12, -.74), d=.60, coda=.50, f=1.55, tardi=.095, ferro=(.01, .13, .36, .62), passo=('r', -.24, .46, .02, .18, .56, .84), collo=(12, 0, -4), testa=.05, anca=6., eventi=[(.24 / .6, 'passo')])
    return M
class BottaPaio(_Botta, Paio): pass
class BottaLuna(_Botta, Luna): pass
def stretto(q, k, omero, avanti):
    """un braccio più vicino al fianco: gradi in dentro dalla spalla e (se negativi, in fuori) dal gomito, visti di spalle. `muovi` gira attorno al busto: su un braccio che pende il gomito non si avvicina (31/12)"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); s = 1 if k == 'l' else -1; B = ry(math.radians(s * omero)); F = ry(math.radians(s * (omero + avanti))); u, v, w = getattr(q, 'braccio_' + k); setattr(p, 'braccio_' + k, (B @ u, F @ v, B @ w)); a, e = getattr(q, 'lama_' + k); setattr(p, 'lama_' + k, (F @ a, F @ e)); p.D['upperarm_' + k] = B @ q.D['upperarm_' + k]; p.D['hand_' + k] = F @ q.D['hand_' + k]; return p
def botte(sk, G, tipo, mia, piedi, avanti='l', terra=.05, lunga=None, corda=None, k=1.):
    """G: la posa di guardia; mia: come stanno le mani in guardia; piedi: dict b, pl, pr; avanti: il piede davanti (e la spalla che prende il colpo di fronte)."""
    a = 1 if avanti == 'l' else -1; dietro = 'r' if avanti == 'l' else 'l'; altra = dietro; M = {}
    def fa(n, spinta, dbac, d=.35, coda=.30, f=2.25, passo=None, braccia=None, collo=(9, 0, 0), eventi=(), testa=0., anca=0.):
        x = tipo(n, d, [(0, None, None, 0)], coda=coda, eventi=list(eventi), fine=piedi, colpo=.4 * d, tiene=d + coda - .12, capi=(mia, mia), entra=0., esce=0., polso=1, strada=np.zeros(int((d + coda) * 240) + 4)); x.G0 = G; x.terra = terra; x.testa, x.anca = testa, anca * a
        if lunga: x.lunga = lunga
        x.prepara(G, tuple(v * k for v in spinta), tuple(v * k for v in dbac), f, passo, avanti, braccia or {avanti: (10, 8), dietro: (-6, 10)}, collo)
        if corda: x.corda = corda
        x.campiona(sk); M[n] = x
    # di fronte: si torcono le spalle dalla parte che prende il colpo, la testa le segue in ritardo, un'anca cede. Prima cadeva indietro e tornava oltre: di spalle era un inchino (31/12)
    fa('colpito', (8, -8 * a, 32 * a), (-.030 * a, .045, -.040), braccia={avanti: (10, 10), dietro: (-6, 12)}, collo=(5, -8 * a, 0), testa=.07, anca=7.)
    # alle spalle: il bacino e il petto vanno avanti, la testa resta indietro (fino al 31/12 il segno era sbagliato: si chinava in avanti)
    fa('colpito_dietro', (-15, 0, -10 * a), (0, -.09, -.070), collo=(26, 0, 0), braccia={avanti: (-8, 10), dietro: (-10, 12)})
    # di lato: il busto si piega dalla parte opposta al colpo e gira con lui
    fa('colpito_sinistra', (5, -18, -18), (-.075, .02, -.060), collo=(2, 9, 6), braccia={'l': (6, 16), 'r': (0, 4)})
    fa('colpito_destra', (5, 18, 18), (.075, .02, -.060), collo=(2, -9, -6), braccia={'r': (6, 16), 'l': (0, 4)})
    fa('colpito_forte', (33, 5 * a, 30 * a), (0, .14, -.12), d=.60, coda=.50, f=1.55, passo=(dietro, -.05 * a, .28, .03, .22, .62, .86), braccia={avanti: (-4, 14), dietro: (-10, 18)}, collo=(12, 0, 4 * a), testa=.05, anca=5., eventi=[(.24 / .6, 'passo')])
    return M
# ---- camminare e correre con un ferro per mano
def scosta(q, D, k, lato):
    """la lama non passa mai davanti al corpo: resta dalla sua parte (come `fuori` in vero.py, per tutte e due le mani)"""
    seg = 1 if k == 'l' else -1; X = D['spine_03'] @ q.D['spine_03'].T; b, w = getattr(q, 'lama_' + k); v = X @ b; g = math.degrees(math.atan2(v[0] * seg, -v[1])); G = X.T @ mv.rz(math.radians(seg * (lato + 8 * math.log1p(math.exp(min((g - lato) / 8, 40))) - g))) @ X
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); p.D['hand_' + k] = G @ q.D['hand_' + k]; setattr(p, 'lama_' + k, (G @ b, G @ w)); return p
VIA_ = ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'presa')
def porta2(m, fonte, lato=None, due=True, mani='lr', vuote=''):
    """Una mossa di gambe già pronta con le braccia dell'animatore. fonte(m, t) -> la posa da cui prenderle."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); v = Vero.__new__(Vero); v.due = due; v.quali = mani; v.vuote = vuote
        for i, D in enumerate(W):
            for n in list(D):
                if n.split('_')[0] in VIA_ and n[-1] in mani: del D[n]
            P = {'Root': sk.H('Root')}
            def testa(n):
                p = sk.o[n][0]
                if p not in P: testa(p)
                P[n] = sk.H('pelvis') + X[i] if n == 'pelvis' else P[p] + D.get(p, np.eye(3)) @ (sk.H(n) - sk.H(p)); return P[n]
            sk.D, sk.P = D, P; info = {}; q = fonte(m, i / m.fps)
            if lato is not None:
                for k in mani:
                    if k not in vuote and (k == 'r' or due): q = scosta(q, D, k, lato(m, i / m.fps) if callable(lato) else lato)
            v._braccia(sk, q, D, P, info, testa); m.info[i].update({k: x for k, x in info.items() if k not in 'bf'})
            for n in sk.ordine:
                if n not in D: D[n] = D[sk.o[n][0]]
        return W, X
    m.campiona = campiona; return m
def china(q, g, mani):
    """le punte più basse di g gradi: camminando un pugnale non si porta dritto davanti a sé"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); R = mv.rx(math.radians(g))
    for k in mani: a, e = getattr(q, 'lama_' + k); setattr(p, 'lama_' + k, (R @ a, R @ e)); p.D['hand_' + k] = R @ q.D['hand_' + k]
    return p
def polso(q, k='r'):
    """passando da una posa bassa a una alta il ferro ruota nel pugno prima di spezzare il polso: il filo si volta verso il prolungamento dell'avambraccio, tanto più quanto più il polso è piegato"""
    v = norm(getattr(q, 'braccio_' + k)[1]); a, e = getattr(q, 'lama_' + k); a = norm(a); e = norm(e - a * (e @ a)); o = v - a * (v @ a); n = float(np.linalg.norm(o)); o = o / max(n, 1e-6)
    w = float(liscio(.62, -.05, math.sin(TRAVERSO) * (a @ v) + math.cos(TRAVERSO) * (e @ v))) * float(liscio(.05, .35, n)); g = math.atan2(np.cross(e, o) @ a, e @ o)
    if w < 1e-4: return q
    R = asse(a, g * w); p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); p.D['hand_' + k] = R @ q.D['hand_' + k]; setattr(p, 'lama_' + k, (a, R @ e)); return p
def fianco(g, k='r'):
    """la posa di passaggio di chi rialza la spada: la mano davanti al fianco, il gomito giù e piegato, la punta che sale. Senza, il braccio passerebbe dritto accanto alla spalla e il gomito scatterebbe"""
    seg = 1 if k == 'l' else -1; u, v = norm(V(seg * .45, .30, -.84)), norm(V(seg * .05, -.95, -.12)); x = norm(u + v); a = norm(V(seg * .10, -.72, .68)); q = Posa(); q.__dict__.update(g.__dict__); setattr(q, 'braccio_' + k, (u, v, .28 * (u - x * (u @ x)))); setattr(q, 'lama_' + k, (a, norm(v - a * (v @ a)))); return q
def passi2(sk, D, mosse, G, passo=lambda q, *_: q, corsa=lambda q, *_: q, due=True, mani='lr', vuote='', mano=lambda q: q):
    """mosse: quelle con le gambe già fatte; G: la mossa di guardia. passo, corsa: ritocchi alla posa delle braccia; ricevono anche chi è avanti e quanto (-1 il piede sinistro, 1 il destro), adesso e un momento fa."""
    f = D + A; F = Fonte(f); cache = {}; M = {m.nome: m for m in mosse}; guardia, fermo = posa_di(sk, G), posa_di(sk, M['fermo'])
    def una(c, t): n = F[c][0] / F.fps; k = (c, round((t % n) * 240)); cache[k] = cache.get(k) or leggi(sk, F, c, t % n); return cache[k]
    def posa(c, t): n = F[c][0] / F.fps; return misto(una(c, t), una(c + '~', t + n / 2)) if due else una(c + '~', t + n / 2) if 'r' in vuote else una(c, t)      # la sinistra fa quello che fa la destra, mezzo giro dopo; a mani vuote la destra fa quello che fa la sinistra
    def fase(m, c):
        n = F[c][0] / F.fps; u = np.arange(48) / 48; d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = np.interp(u, np.linspace(0, 1, len(d)), d); e = np.array([una(c, x * n).piede_l[1] - una(c, x * n).piede_r[1] for x in u]); e -= e.mean(); d = d - d.mean(); return n * int(np.argmax([(d * np.roll(e, -j)).sum() for j in range(48)])) / 48, n
    tempi = {}; armata = 'r' not in vuote
    def onda(m, u): d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = d - d.mean(); return float(np.interp(u % 1, np.linspace(0, 1, len(d)), d) / np.abs(d).max())
    def di(c, rit):
        def q(m, t):
            if m.nome not in tempi: tempi[m.nome] = fase(m, c)
            o, n = tempi[m.nome]; y = lambda j: posa(c, o + t / m.durata * n + j / 48); return rit(fondi(fondi(y(-1), y(1), .5), y(0), .4), onda(m, t / m.durata), onda(m, t / m.durata - .09))
        return q
    for n, m in M.items():
        if n.startswith('cammina'): porta2(m, di('Walk_F', passo), 10. if armata else None, due, mani, vuote)
        elif n.startswith('corre'): porta2(m, di('Sprint', corsa), 12. if armata else None, due, mani, vuote)
        elif n.startswith(('arresto', 'ferma_')):
            c, rit = ('Sprint', corsa) if n.startswith('arresto') else ('Walk_F', passo); da = rit(posa(c, .23 if n.split('_')[1].startswith('l') else 0.), *[-.4 if n.split('_')[1].startswith('l') else .4] * 2); a = guardia if n.endswith('g') else fermo
            arriva = lambda m, t: float(liscio(0, m.durata * (.8 if due else .92), t))
            porta2(m, lambda m, t, da=da, a=a: mano(fondi(da, a, arriva(m, t))) if mano is not polso or a is fermo else mano(fondi(fondi(da, fianco(a), float(liscio(0, m.durata * .45, t))), a, float(liscio(m.durata * .18, m.durata * .95, t)))), (lambda m, t: 12 - 110 * arriva(m, t)) if armata else None, due, mani, vuote)      # arrivando, la lama va dove la vuole la posa finale
    return mosse
# ---- le braccia non si rovesciano in un fotogramma
def _media(X, h):
    """media pesata nel tempo, con i bordi tenuti fermi"""
    r = len(h) // 2; Y = np.concatenate([np.repeat(X[:1], r, 0), X, np.repeat(X[-1:], r, 0)]); return np.stack([(Y[i:i + len(h)] * h.reshape(-1, *[1] * (X.ndim - 1))).sum(0) for i in range(len(X))])
def _rot(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def distese(m, soglia=22., s_=.042):
    """Quando il gomito o la mano passano dall'altra parte (il braccio quasi dritto non sa più da che lato si piega) il giro si spalma su qualche fotogramma. La mano resta dov'era; dove non ci sono salti non cambia niente."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); n = len(W); H = sk.H
        if n < 8: return W, X
        P = []
        for i, D in enumerate(W):
            p = {'Root': H('Root')}
            for b in sk.ordine:
                o = sk.o[b][0]
                if b == 'pelvis': p[b] = H(b) + X[i]
                elif o is not None and o in p: p[b] = p[o] + D.get(o, np.eye(3)) @ (H(b) - H(o))
            P.append(p)
        r = max(2, int(round(3 * s_ * m.fps))); h = np.exp(-.5 * (np.arange(-r, r + 1) / m.fps / s_) ** 2); h /= h.sum()
        for l, seg in (('l', 1), ('r', -1)):
            n1, n2, n3 = 'upperarm_' + l, 'lowerarm_' + l, 'hand_' + l; C = [D['spine_03'] for D in W]; a = [p[n1] for p in P]; f = [p[n3] for p in P]; presa_ = [f[i] + W[i][n3] @ sk.presa[l] for i in range(n)]
            Q = np.array([quat(C[i].T @ W[i][n3]) for i in range(n)])
            for i in range(1, n):      # davanti a un salto grande si guarda da dove viene e dove arriva la mano, non il fotogramma prima
                j0, j1 = max(i - 4, 0), min(i + 3, n - 1); salto = abs(Q[i] @ Q[i - 1]) < .7; Q[i] *= (1 if Q[j1] * (1 if Q[j1] @ Q[i] >= 0 else -1) @ Q[j0] >= 0 else -1) if salto else (1 if Q[i] @ Q[i - 1] >= 0 else -1)
            d = [norm(C[i].T @ (f[i] - a[i])) for i in range(n)]; e = [C[i].T @ (P[i][n2] - a[i]) for i in range(n)]; rif = [norm(np.cross(d[0], V(.3, .5, .81)))]; fi, tau = [], []
            for i in range(1, n): x = rif[-1] - d[i] * (rif[-1] @ d[i]); rif.append(norm(x))
            due = lambda i, F, polo: sk.due(H(n1), H(n2), H(n3), a[i], F, polo, V(seg * .2, 1, -.15))
            for i in range(n):
                fi.append(math.atan2(np.cross(rif[i], e[i]) @ d[i], rif[i] @ e[i])); D2 = due(i, f[i], P[i][n2] - a[i])[1]; av = norm(f[i] - P[i][n2]); tau.append(torce(W[i][n2] @ D2.T, av))
            fi, tau = np.unwrap(fi), np.unwrap(tau); g = np.zeros(n)
            for x in (2 * np.degrees(np.arccos(np.clip(np.abs((Q[1:] * Q[:-1]).sum(1)), 0, 1))), np.degrees(np.abs(np.diff(fi))), np.degrees(np.abs(np.diff(tau)))): g[1:] = np.maximum(g[1:], x * m.fps / 60)
            if g.max() <= soglia: continue
            k = np.zeros(n); t = np.arange(n) / m.fps
            for i in np.where(g > soglia)[0]:
                if np.linalg.norm(C[i].T @ (f[i] - a[i]) - C[i - 1].T @ (f[i - 1] - a[i - 1])) > .11: continue      # qui la mano corre davvero: è il taglio
                k = np.maximum(k, (1 - liscio(2.4 * s_, 4 * s_, np.abs(t - t[i] + .5 / m.fps))) * float(liscio(soglia, soglia * 1.4, g[i])))
            k *= liscio(-.001, .05, t) if getattr(m, 'prima', None) else 1; Qm, fm, tm = _media(Q, h), _media(fi, h), _media(tau, h)
            for i in np.where(k > .001)[0]:
                D = W[i]; Dm = C[i] @ _rot(Q[i] * (1 - k[i]) + Qm[i] / np.linalg.norm(Qm[i]) * k[i]); F = presa_[i] - Dm @ sk.presa[l]; an = fi[i] * (1 - k[i]) + fm[i] * k[i]; polo = C[i] @ (rif[i] * math.cos(an) + np.cross(d[i], rif[i]) * math.sin(an))
                D1, D2 = due(i, F, polo); G = a[i] + D1 @ (H(n2) - H(n1)); D2 = asse(norm(D2 @ (H(n3) - H(n2))), tau[i] * (1 - k[i]) + tm[i] * k[i]) @ D2; R = Dm @ D[n3].T
                for b in list(D):
                    if b[-2:] == '_' + l and b.split('_')[0] in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'presa'): D[b] = R @ D[b]
                D[n1], D[n2] = D1, D2
        return W, X
    m.campiona = campiona; return m
# ---- arrivare davvero nella posa dove si va
def _catena(sk, D, x):
    P = {'Root': sk.H('Root')}
    for b in sk.ordine:
        o = sk.o[b][0]
        if b == 'pelvis': P[b] = sk.H(b) + x
        elif o in P: P[b] = P[o] + D.get(o, np.eye(3)) @ (sk.H(b) - sk.H(o))
    return P
PUGNO = ('thumb', 'index', 'middle', 'ring', 'pinky', 'presa')      # vanno con la mano: mescolati da soli il ferro si girava nel pugno
S_ = np.diag([-1., 1., 1.]); _altro = lambda n: n[:-1] + {'l': 'r', 'r': 'l'}[n[-1]] if n[-2:] in ('_l', '_r') else n
def specchio(m, nome=None, braccia=True, verso=None):
    """la stessa mossa allo specchio: la guardia della Sciamana ha il piede destro avanti, le mosse di gambe comuni il sinistro. braccia=False: le braccia restano quelle di prima, attaccate al petto nuovo (il ventaglio non cambia mano). verso=(G, quanto): e un po' come nella prima posa di G."""
    import copy
    x = copy.copy(m); prima = m.campiona; x.nome = nome or m.nome
    def campiona(sk):
        W, X = prima(sk); Y = []; g = verso[0].campiona(sk)[0][0] if verso else None
        for D in W:
            E = {_altro(n): S_ @ R @ S_ for n, R in D.items()}
            if not braccia:
                C = E['spine_03'] @ D['spine_03'].T
                for n in D:
                    if n.split('_')[0] in VIA_: E[n] = C @ D[n] if g is None or n.split('_')[0] in PUGNO else mescola(C @ D[n], E['spine_03'] @ g['spine_03'].T @ g[n], verso[1][n[-1]])
                if g is not None:
                    for n in D:
                        if n.split('_')[0] in PUGNO: h = 'hand_' + n[-1]; E[n] = E[h] @ mescola(D[h].T @ D[n], g[h].T @ g[n], verso[1][n[-1]])
            Y.append(E)
        x.pose = [{**p, 'pl': p['pr'] * V(-1, 1, 1), 'pr': p['pl'] * V(-1, 1, 1)} for p in m.pose]; x.info = [dict(i) for i in m.info]; x.lame = getattr(m, 'lame', None); x.sposta_bacino = np.array(X) * V(-1, 1, 1); return Y, x.sposta_bacino
    x.campiona = campiona; return x
def approda(m, G, corpo=.42, inizio=False):
    """La mossa finisce (o, con inizio, comincia) esattamente nella prima posa di G: prima l'ultimo tratto lo faceva la dissolvenza del gioco, coi piedi che scivolavano al posto nuovo. Ogni piede si corregge mentre è in aria; se non si alza mai fa un passetto. corpo: secondi per bacino, busto e braccia."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); X = np.array(X, float); n = len(W); t = np.arange(n) / m.fps; t = t if inizio else t[-1] - t; Wg, Xg = G.campiona(sk); Dg = Wg[0]; Pg = _catena(sk, Dg, Xg[0]); e = 0 if inizio else n - 1; Pe = _catena(sk, W[e], X[e]); w = 1 - liscio(.02, corpo, t); dX = Xg[0] - X[e]
        scarto = {b: Dg[b] @ W[e][b].T for b in W[e] if b in Dg}; F, wk, su = {}, {}, {}; d = {k: Pg['foot_' + k] - Pe['foot_' + k] for k in 'lr'}; m.pose = [dict(p) for p in m.pose]; ordine = sorted('lr', key=lambda k: -np.linalg.norm(d[k][:2]))
        for j, k in enumerate(ordine):
            z = np.array([p['p' + k][2] for p in m.pose]) > .012; idx = np.where(z)[0]; idx = idx if inizio else idx[::-1]; su[k] = np.zeros(n)
            if len(idx) and t[idx[0]] < (.25 if inizio else .75) and np.linalg.norm(d[k][:2]) > .004:      # l'ultimo tratto in aria
                i = 0
                while i + 1 < len(idx) and abs(idx[i + 1] - idx[i]) == 1: i += 1
                ta, tb = t[idx[0]], t[idx[i]]; tb = min(tb, ta + .30)
            elif np.linalg.norm(d[k][:2]) < .02: ta, tb = .02, corpo
            else: ta, tb = (.02, .20) if j else (.16, .38); su[k] = min(.05, .02 + .15 * np.linalg.norm(d[k][:2])) * np.sin(math.pi * np.clip((t - ta) / (tb - ta), 0, 1)) ** 1.2
            wk[k] = 1 - liscio(ta, max(tb, ta + .05), t)
        for i in range(n):
            D = W[i]; P0 = _catena(sk, D, X[i]); giro = {k: P0['calf_' + k] - (P0['thigh_' + k] + P0['foot_' + k]) / 2 for k in 'lr'}; F = {k: P0['foot_' + k] + d[k] * wk[k][i] + V(0, 0, su[k][i]) for k in 'lr'}
            pugni = {b: D['hand_' + b[-1]].T @ D[b] for b in D if b.split('_')[0] in PUGNO}
            for b in D:
                if b in scarto and b not in pugni: D[b] = mescola(np.eye(3), scarto[b], float(wk[b[-1]][i]) if b.split('_')[0] in ('foot', 'ball') else float(w[i])) @ D[b]
            for b, r in pugni.items(): D[b] = D['hand_' + b[-1]] @ mescola(r, Dg['hand_' + b[-1]].T @ Dg[b], float(w[i]))
            X[i] = X[i] + dX * w[i]; P = _catena(sk, D, X[i])
            for k in 'lr':
                polo = giro[k] * (1 - w[i]) + (Pg['calf_' + k] - (Pg['thigh_' + k] + Pg['foot_' + k]) / 2) * w[i]; D['thigh_' + k], D['calf_' + k] = sk.due(sk.H('thigh_' + k), sk.H('calf_' + k), sk.H('foot_' + k), P['thigh_' + k], F[k], polo, V(0, -1, .1)); m.pose[i]['p' + k] = np.array(m.pose[i]['p' + k], float) + d[k] * wk[k][i] + V(0, 0, su[k][i])
        m.sposta_bacino = X; return W, X
    m.campiona = campiona; return m
def frena(sk, D, M, G, passo):
    """Sciamana: le fermate che finiscono in guardia, allo specchio, con le braccia che vanno nella guardia vera"""
    F = Fonte(D + A); g = G.originale(sk, 0.); vecchie = {n: M[n] for n in M if n.startswith(('arresto', 'ferma_')) and n.endswith('g')}
    for n, m in vecchie.items():
        c, l = n.split('_')[0], n[-2]; x = specchio(m, f"{c}_{'r' if l == 'l' else 'l'}g")
        da = leggi(sk, F, 'Sprint', 0. if l == 'l' else .23) if c == 'arresto' else passo[x.nome[-2]]; porta2(x, lambda m, t, da=da: fondi(da, g, float(liscio(0, m.durata * .85, t))), None, False, 'lr', 'l'); M[x.nome] = approda(x, G, .45)
    r = misto(leggi(sk, F, 'Walk_F', .47), leggi(sk, F, 'Walk_F', .27))
    for l in 'lr': porta2(M['ferma_' + l], lambda m, t, da=passo[l]: fondi(da, r, float(liscio(0, m.durata * .85, t))), None, False, 'lr', 'l')
# ---- la Sciamana cammina a modo suo
def ruota_braccio(q, k, a, b, g=.55):
    """sposta i versi di braccio (a) e avambraccio (b), somme di vettori; la mano segue l'avambraccio per una parte g"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); u, v, _ = getattr(q, 'braccio_' + k); u1, v1 = norm(norm(u) + V(*a)), norm(norm(v) + V(*b)); x = norm(u1 + v1); ax = np.cross(norm(v), v1); R = asse(ax, math.atan2(float(np.linalg.norm(ax)), float(norm(v) @ v1)) * g) if np.linalg.norm(ax) > 1e-6 else np.eye(3)
    l, e = getattr(q, 'lama_' + k); setattr(p, 'braccio_' + k, (u1, v1, .28 * (u1 - x * (u1 @ x)))); setattr(p, 'lama_' + k, (R @ l, R @ e)); p.D['hand_' + k] = R @ q.D['hand_' + k]; ax = np.cross(norm(u), u1)
    if np.linalg.norm(ax) > 1e-6: p.D['upperarm_' + k] = asse(ax, math.atan2(float(np.linalg.norm(ax)), float(norm(u) @ u1))) @ q.D['upperarm_' + k]
    return p
def fianchi(m, gradi, sposta, largo, gira=0.):
    """il bacino va sopra la gamba che porta e dall'altra parte scende; il petto fa il contrario, la testa resta ferma; gira: gradi, le spalle girano contro il bacino; i piedi quasi in fila. Le orme avanti e indietro non cambiano."""
    prima = m.campiona
    def campiona(sk):
        W, X = prima(sk); X = np.array(X, float); n = len(W) - 1; d = np.array([p['pl'][1] - p['pr'][1] for p in m.pose])[:n]; u = 2 * math.pi * np.arange(n + 1) / n; c = (d * np.exp(-1j * u[:n])).sum() * 2 / n; s_ = -np.sin(u + np.angle(c)); y_ = np.cos(u + np.angle(c)) * gira; m.pose = [dict(p) for p in m.pose]      # +1 quando porta la sinistra
        for i, D in enumerate(W):
            P0 = _catena(sk, D, X[i]); R = lambda g: mv.ry(math.radians(-g * s_[i])); giri = {'pelvis': R(gradi), 'spine_01': R(gradi * .35), 'spine_02': R(-gradi * .15), 'spine_03': R(-gradi * .45), 'neck_01': R(-gradi * .15), 'head': np.eye(3)}; giri = {b: mv.rz(math.radians(y_[i] * dict(pelvis=1., spine_01=.3, spine_02=-.4, spine_03=-1.1).get(b, 0.))) @ r for b, r in giri.items()}; petto = giri['spine_03']; X[i] = X[i] + V(sposta * s_[i], 0, 0)
            for b in D:
                if b in giri: D[b] = giri[b] @ D[b]
                elif b.split('_')[0] in VIA_: D[b] = petto @ D[b]
            P = _catena(sk, D, X[i])
            for k in 'lr':
                f = P0['foot_' + k]; y = m.pose[i]['p' + k]; dx = y[0] * (largo - 1); m.pose[i]['p' + k] = np.array(y, float) + V(dx, 0, 0)
                D['thigh_' + k], D['calf_' + k] = sk.due(sk.H('thigh_' + k), sk.H('calf_' + k), sk.H('foot_' + k), P['thigh_' + k], f + V(dx, 0, 0), P0['calf_' + k] - (P0['thigh_' + k] + f) / 2 + V(dx * .3, 0, 0), V(0, -1, .1))
        m.sposta_bacino = X; return W, X
    m.campiona = campiona; return m
def portamento(sk, D, M):
    """Camminata: aveva le braccia larghe di chi porta una spada. Poi il ventaglio stava raccolto davanti alla vita (29/12), ma chi gioca la guarda di spalle: per tutta la camminata aveva un braccio solo e niente in mano.
    Adesso (31/12) la mano scende accanto al fianco destro e il ventaglio, aperto in fuori, mostra la faccia a chi sta dietro e dondola col passo; la manica libera va contro, i fianchi portano il peso."""
    def aperto(q, o):
        p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); a, z = math.radians(74 + 7 * o), math.radians(-46 + 12 * o); v = V(-math.sin(a) * math.cos(z), -math.cos(a) * math.cos(z), math.sin(z)); g = norm(V(.10, 1, .10) - v * (V(.10, 1, .10) @ v)); b, e = q.lama_r; b = norm(b); e = norm(e - b * (e @ b))
        G = np.stack([v, g, np.cross(v, g)], 1) @ np.stack([b, e, np.cross(b, e)], 1).T; p.D['hand_r'] = G @ q.D['hand_r']; p.lama_r = (v, g); return p
    F = Fonte(D + 'ual1.json'); W, L = 'Walk_Formal_Loop', 'Walk_Loop'; n = F[W][0] / F.fps; cache = {}
    def braccia(t):
        k = round((t % n) * 240)
        if k not in cache:
            t = k / 240; q = misto(leggi(sk, F, W, t), fondi(leggi(sk, F, W, t), leggi(sk, F, L, t), .45)); o = float(np.interp(t / n * 48, np.arange(49), np.r_[e, e[0]])); q = ruota_braccio(ruota_braccio(q, 'r', (.13, .02, 0), (-.20, -.16, -.75)), 'l', (-.07, .04, 0), (.02, -.10, 0)); cache[k] = aperto(stretto(stretto(muovi(muovi(q, 'l', (-13 * o, 0), (-7 * o, 0)), 'r', (7 * o, 0), (3 * o, 0)), 'l', 13, -9), 'r', 12, -11), math.sin(2 * math.pi * t / n))      # gomiti vicini ai fianchi (31/12), il ventaglio due dita fuori dalla gonna; il braccio libero va con la gamba opposta e quello del ventaglio contro, di meno: o è -1 col piede sinistro avanti
        return cache[k]
    e = np.array([(lambda q: q.piede_l[1] - q.piede_r[1])(leggi(sk, F, W, x * n)) for x in np.arange(48) / 48]); e = (e - e.mean()) / np.abs(e - e.mean()).max(); fasi = {}
    def fase(m): d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = np.interp(np.arange(48) / 48, np.linspace(0, 1, len(d)), d); d = d - d.mean(); return n * int(np.argmax([(d * np.roll(e - e.mean(), -j)).sum() for j in range(48)])) / 48, d
    def passo(m, t):
        if m.nome not in fasi: fasi[m.nome] = fase(m)[0]
        return braccia(fasi[m.nome] + t / m.durata * n)
    for c in ('cammina', 'cammina_su', 'cammina_giu'): porta2(M[c], passo, None, False, 'lr', 'l'); fianchi(M[c], 5.2, .023, .62, 4.)
    for c in ('corre', 'corre_su', 'corre_giu'): fianchi(M[c], .5, .005, 1.)
    return {'l': braccia(n * int(np.argmin(e)) / 48), 'r': braccia(n * int(np.argmax(e)) / 48)}      # le braccia col piede sinistro (destro) tutto avanti: da qui partono le fermate
# ---- morire a modo proprio (29/12)
class _Morte:
    """Un clip solo, dalla guardia fino a terra, e lì resta: niente ritorno. I piedi partono da dove li tiene la guardia e raggiungono quelli dell'animatore con un passetto."""
    def originale(s, sk, t):
        q = Vero.originale(s, sk, t); w = float(liscio(0, s.lascia, t)); c = float(liscio(*s.cede, t)) if s.cede else 0.
        for k, seg in (('r', -1), ('l', 1)) if c else ():      # la mano si apre a terra e il ferro si stende di fianco, non resta dritto nel pugno
            q = ruota_braccio(q, k, (seg * .55 * c, .10 * c, -.45 * c), (seg * .75 * c, -.10 * c, -.45 * c), .5); b, e = getattr(q, 'lama_' + k); m = norm(V(seg * .86, .34, .03)); x = np.cross(b, m); R = asse(norm(x), math.atan2(float(np.linalg.norm(x)), float(b @ m)) * c); setattr(q, 'lama_' + k, (R @ b, R @ e)); q.D['hand_' + k] = R @ q.D['hand_' + k]
        return q if w >= 1 else fondi(s._da(sk, lambda t: s.guardia, 0, 0), q, w, s.ricorda('entra', t))
    def _cuci(s, P, B, t, st):
        b0 = np.asarray(s.fine['b'], float)[:2] - B[0, :2]; B[:, :2] += b0
        for l, (x, y) in (('l', (.04, .30)), ('r', (.16, .46))):
            o = np.asarray(s.fine['p' + l], float) - P[l][0]; r = liscio(x, y, t)[:, None]; o[2] = max(0., o[2]); P[l][:, :2] += b0 * r + o[:2] * (1 - r); P[l][:, 2] += np.sin(np.pi * np.clip((t - x) / (y - x), 0, 1)) ** 1.2 * min(.06, .015 + .15 * np.linalg.norm(o[:2] - b0))
        s.B = B
class MortePaio(_Morte, Paio): pass
class MorteLuna(_Morte, Luna): pass
def muore(sk, nome, tipo, pezzi, g, mia, piedi, d=1.4, lascia=.22, lunga=None, terra=.03, cede=None, **k):
    """pezzi: [(frazione, file, clip, istante originale)…]"""
    x = tipo(nome, d, [(t * d, f, c, o) for t, f, c, o in pezzi], eventi=[], fine=piedi, colpo=.4 * d, tiene=d, guardia=g, capi=(mia, None), entra=0., esce=0., strada=np.zeros(int(d * 240) + 4), polso=k.pop('polso', 6), filo=0, **k); x.terra, x.lascia, x.tondo, x.cede = terra, lascia, True, cede
    if lunga: x.lunga = lunga
    x.campiona(sk); return x
def finisci(sk, D, arma, mosse):
    """Ultimo passaggio di mosse.py per Ninja e Sciamana: colpi ricevuti e braccia di camminata e corsa."""
    M = {m.nome: m for m in mosse}; G = M['guardia']
    if arma != 'ventaglio' and 'salto' in M:      # in aria le ginocchia salgono raccolte, prima le gambe pendevano quasi diritte
        for k, alza, y in (('l', .64, -.30), ('r', .50, .24)): p = M['salto'].piedi[k][1]; p.alza, p.y = alza, y
    if arma == 'ventaglio':
        if G.scelte is None: G.campiona(sk)
        nuove = botte(sk, G.originale(sk, 0.), BottaLuna, presa(G.scelte, 0), G.dove(0), avanti='r', lunga=.34); frena(sk, D, M, G, portamento(sk, D, M))
        # la Sciamana cade in ginocchio, resta un attimo col busto dritto e si piega in avanti sul ventaglio
        nuove['morte'] = muore(sk, 'morte', MorteLuna, [(0, D + A, 'Death', .03), (.12, D + A, 'Death', .11), (.28, D + A, 'Death', .225), (.42, D + A, 'Death', .285), (.56, D + A, 'Death', .345), (.66, D + A, 'Death', .39), (.78, D + A, 'Death', .45), (.90, D + A, 'Death', .50), (1, D + A, 'Death', .517)], G.originale(sk, 0.), presa(G.scelte, 0), G.dove(0), lunga=.34)
        for n in ('schivata', 'salto'): M[n] = specchio(M[n], braccia=False, verso=(G, dict(r=.75, l=.45)) if n == 'schivata' else None)
    else:
        g = posa_di(sk, G); mia = {k: (np.asarray(G.pose[0]['e_' + k], float), float(np.ravel(G.pose[0].get(f's_{k}_', 0.))[0])) for k in 'rl'} if arma != 'spada_ninja' else None
        if mia is None: mia = {k: (np.asarray(G.pose[0]['e_' + k], float), 0.) for k in 'rl'}
        piedi = dict(b=g.bac.copy(), pl=np.array(G.pose[0]['pl'], float), pr=np.array(G.pose[0]['pr'], float))
        nuove = botte(sk, g, BottaLuna if arma == 'spada_ninja' else BottaPaio, mia, piedi, corda=[(0, 9)] if arma == 'arco' else None)
        # la seconda morte del Ninja: il colpo lo stacca da terra e lo rovescia sulla schiena (la prima cede sulle ginocchia). Il gioco le alterna
        if arma != 'arco': nuove['morte2'] = muore(sk, 'morte2', MorteLuna if arma == 'spada_ninja' else MortePaio, [(t, D + 'ual2.json', 'Hit_Knockback', o) for t, o in ((0, .0), (.06, .05), (.13, .12), (.22, .21), (.31, .29), (.42, .38), (.55, .50), (.70, .62), (.86, .75), (1, .83))], g, mia, piedi, lascia=.16, cede=(.30, .85))
        gambe = [m for m in mosse if m.nome.startswith(('cammina', 'corre', 'arresto', 'ferma_', 'fermo'))]
        if arma == 'pugnali': passi2(sk, D, gambe, G, passo=lambda q, e, pr: sciolto(sciolto(q, e, pr, 'r', 34, -26, (5, 3, 9), 40), e, pr, 'l', 34, -26, (5, 3, 9), 40), corsa=lambda q, e, pr: sciolto(sciolto(q, e, pr, 'r', 58, 4, (8, 6, 14)), e, pr, 'l', 58, 4, (8, 6, 14)))
        if arma == 'spada_ninja': passi2(sk, D, gambe, G, passo=lambda q, *_: china(q, 13, 'r'), due=False, mano=polso)      # la destra porta la spada, la sinistra pompa libera
        if arma == 'arco': passi2(sk, D, [m for m in gambe if not m.nome.startswith(('arresto', 'ferma_'))], G, due=False, mani='r', vuote='r')      # la destra è vuota: dondola come la mano libera dell'animatore
    for n, m in M.items():      # quello che finisce lontano dalla posa dopo, ci arriva coi piedi
        if n in ('schivata', 'salto', 'caduta'): approda(m, G, .40)
        elif n.startswith(('arresto', 'ferma_')) and not n.endswith('g'): approda(m, M['fermo'], .40)
        if n in ('schivata', 'salto') and arma == 'ventaglio': approda(m, G, .12, True)
        if n == 'morte': approda(m, G, .34, True)      # si muore combattendo: le ginocchia cedono dalla guardia, non da in piedi
    mosse = [nuove.pop(m.nome, M[m.nome]) for m in mosse] + list(nuove.values())
    return [distese(m) if arma != 'arco' and not m.ciclo else m for m in mosse]
