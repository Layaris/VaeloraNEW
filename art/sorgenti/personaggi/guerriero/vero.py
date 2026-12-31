"""Un movimento fatto da un animatore, portato sul nostro corpo osso per osso (28/12/2026). Qui non si riscrive niente a mano: né pose, né curve, né gomiti.
Dall'originale (estrai.mjs per i GLB, estrai_blend.py per i .blend) si prendono i giri di ogni osso; braccia e gambe si ridistendono sulle nostre misure, i piedi restano dove appoggiano,
la spada sta ferma nel pugno e la mano segue lei. Un clip nostro è una fila di pezzi: (istante nostro, clip, istante originale); fra un istante e l'altro il tempo scorre liscio."""
import json, math, os
import numpy as np
from scheletro import V, norm, rz, rx, ry, perp, terna, asse, mescola, angolo_asse, sfuma, liscio, curva
from base import mat, carica, C
import movimenti as mv, passi_veri
DORSO = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head')
TRAVERSO = math.radians(15)          # il manico attraversa il palmo un poco di sbieco, come in una mano vera
def media(Rs, w=None):
    """media di rotazioni vicine"""
    U, _, Vt = np.linalg.svd(np.tensordot(np.ones(len(Rs)) if w is None else w, np.asarray(Rs), 1)); return U @ np.diag([1, 1, np.linalg.det(U @ Vt)]) @ Vt
def torce(R, v):
    """di quanto R gira attorno a v, il resto del giro tolto. Proiettare l'asse del giro su v non basta: vicino al mezzo giro cambia segno e l'avambraccio si ribalta"""
    ax, an = angolo_asse(R); return 2 * math.atan2(float(ax @ v) * math.sin(an / 2), math.cos(an / 2))
def gira_y(R): return math.atan2(R[1, 0] - R[0, 1], R[0, 0] + R[1, 1])
class Fonte:
    """Un file di movimenti e il suo scheletro a riposo, già nel nostro spazio (metri, fronte -Y, z in alto)."""
    tutte = {}
    def __new__(c, f):
        if f not in c.tutte: c.tutte[f] = super().__new__(c); c.tutte[f].apri(f)
        return c.tutte[f]
    def apri(s, f):
        J = carica(f); s.J, s.fps = J, J['fps']; s.r = {k: (C.T @ np.array(v['t']), C.T @ mat(v['q']) @ C) for k, v in J['riposo'].items()}; s.clip = {}
        s.gamba = np.linalg.norm(s.r['calf_l'][0] - s.r['thigh_l'][0]) + np.linalg.norm(s.r['foot_l'][0] - s.r['calf_l'][0])
    def __getitem__(s, nome):
        if nome not in s.clip and nome.endswith('~'):      # allo specchio: quello che l'animatore fa con la sinistra lo fa la destra, e viceversa
            n, o = s[nome[:-1]]; S = np.diag([-1., 1., 1.]); altra = lambda k: k[:-2] + {'_l': '_r', '_r': '_l'}[k[-2:]] if k[-2:] in ('_l', '_r') else k
            s.clip[nome] = (n, {altra(k): (P @ S, np.array([S @ R @ S for R in Rs])) for k, (P, Rs) in o.items()})
        if nome not in s.clip:
            c = s.J['clip'][nome]; o = {}
            for k, v in c['ossa'].items():
                v = np.array(v); P = v[:, :3] @ C; Q = np.array([C.T @ mat(q) @ C for q in v[:, 3:]]); o[k] = (P, np.array([q @ s.r[k][1].T for q in Q]) if k in s.r else np.array([C.T @ mat(q) for q in v[:, 3:]]))
            s.clip[nome] = (c['n'], o)
        return s.clip[nome]
class Posa: pass
def leggi(sk, F, nome, t):
    """La posa originale all'istante t, in misure nostre: giri delle ossa, versi di braccia e gambe, caviglie e bacino nel mondo."""
    n, o = F[nome]; r = F.r; x = float(np.clip(t * F.fps, 0, n - 1)); i = int(min(x, n - 2)); w = x - i; H = sk.H
    P = {k: v[0][i] * (1 - w) + v[0][i+1] * w for k, v in o.items()}; D = {k: mescola(v[1][i], v[1][i+1], w) for k, v in o.items()}
    k = sk.gamba / F.gamba; q = Posa(); q.bac = (P['pelvis'] - r['pelvis'][0]) * k; q.D = {n_: D[n_] for n_ in DORSO if n_ in D}
    for l in 'lr':
        seg = 1 if l == 'l' else -1; q.D['clavicle_' + l] = D['clavicle_' + l] if 'clavicle_' + l in D else D['spine_03']
        for a, b, c, n_ in (('upperarm_', 'lowerarm_', 'hand_', 'braccio_'), ('thigh_', 'calf_', 'foot_', 'gamba_')):
            u = norm(P[b+l] - P[a+l]); v = norm(P[c+l] - P[b+l]); pie = perp(P[b+l] - P[a+l], norm(P[c+l] - P[a+l])); q.D[a+l] = D[a+l]
            setattr(q, n_ + l, (u, v, pie))
        f0 = r['foot_'+l][0]; b0 = r['ball_'+l][0]; g0 = math.atan2((b0-f0)[0], -(b0-f0)[1]); n0 = H('ball_'+l) - H('foot_'+l); h0 = math.atan2(n0[0], -n0[1]); A = rz(g0 - h0)
        q.D['foot_'+l] = D['foot_'+l] @ A; q.D['ball_'+l] = D['ball_'+l] @ A
        # la pianta: dov'è rispetto al bacino a riposo; la larghezza dei fianchi è la nostra
        x = P['ball_'+l] * k; setattr(q, 'piede_'+l, V(x[0] + seg * (abs(H('thigh_'+l)[0]) - k * abs(r['thigh_'+l][0][0])), x[1] - k * r['pelvis'][0][1], x[2] - k * r['ball_'+l][0][2] + H('ball_'+l)[2]))
        if 'ferro_' + l in o:      # il filo è dalla parte delle nocche: si decide qui, prima di mescolare due clip, o a metà la mano farebbe mezzo giro in un fotogramma
            B = D['ferro_'+l]; nocche = D['hand_'+l] @ norm(r['middle_01_'+l][0] - r['hand_'+l][0]); w = perp(nocche, B[:, 2]); q.__dict__['lama_'+l] = (B[:, 2], norm(w) if np.linalg.norm(w) > .35 else B[:, 0] * (1 if B[:, 0] @ nocche > 0 else -1))
        else:
            dm = D['hand_'+l] @ norm(r['middle_01_'+l][0] - r['hand_'+l][0]); la = r['index_01_'+l][0] - r['pinky_01_'+l][0] if 'pinky_01_'+l in r else r['thumb_01_'+l][0] - r['middle_01_'+l][0]; q.__dict__['lama_'+l] = (norm(perp(D['hand_'+l] @ la, dm)), dm)
        dm = norm(r['middle_01_'+l][0] - r['hand_'+l][0])
        if 'index_01_'+l in r: la = r['index_01_'+l][0] - r['pinky_01_'+l][0]
        else: la = perp(r['thumb_01_'+l][0] - r['hand_'+l][0], dm)
        q.D['hand_'+l] = D['hand_'+l] @ terna(dm, la) @ terna(sk.mano[l][1], sk.mano[l][0]).T      # la mano vuota
    return q
def osso(q, k):
    """il giro di un osso; se quell'animatore aveva una schiena più semplice, si ricava da quelli vicini"""
    if k in q.D: return q.D[k]
    if k == 'neck_01': return mescola(q.D['spine_03'], q.D['head'], .5)
    return mescola(q.D['pelvis'], q.D['spine_03'], {'spine_01': .33, 'spine_02': .66}[k])
def continuo(A, B, w, mem, k, guida=None):
    """come mescola, ma quando le due pose si allontanano oltre il mezzo giro non cambia strada: da un fotogramma all'altro il polso si rovesciava (trovato il 28/12, sei armi). guida: da che parte sta già girando il corpo"""
    ax, an = angolo_asse(A.T @ B); v = ax * an; r = mem.get(k, guida)
    if r is not None and an > .5:
        o = ax * (an - 2 * math.pi)
        if np.linalg.norm(o - r) < np.linalg.norm(v - r): v = o
    mem[k] = v; an = np.linalg.norm(v); return A if an < 1e-9 else A @ asse(v, an * w)
def versi(x, y, w, mem, k, via):
    """da un verso all'altro girando a passo uguale. La media dritta fra due versi quasi opposti passa per lo zero: il braccio attraversava il corpo in un fotogramma. via: da che parte si passa se sono opposti; poi non si cambia strada"""
    n = np.cross(x, y); s = np.linalg.norm(n); th = math.atan2(s, x @ y)
    if s < 1e-5: return norm(x + (y - x) * w)
    v = n / s * th; o = n / s * (th - 2 * math.pi); r = mem.get(k)
    if r is None: v = o if th > 2.2 and (asse(n / s, th / 2) @ x) @ via < 0 else v
    elif np.linalg.norm(o - r) < np.linalg.norm(v - r): v = o
    mem[k] = v; an = np.linalg.norm(v); return asse(v / an, an * w) @ x
def fondi(a, b, w, mem=None):
    """Da una posa all'altra come fa un corpo: il bacino gira, il petto gira rispetto al bacino, testa braccia e ferro rispetto al petto. Mescolando ogni osso per conto suo, quando il corpo si voltava la testa andava da una parte e il petto dall'altra.
    mem: dove si ricorda da che parte girava ogni osso nel fotogramma prima"""
    if mem is None: mem = {}
    if w <= 0: return a
    if w >= 1: return b
    q = Posa(); m = lambda x, y: x + (y - x) * w; q.bac = m(a.bac, b.bac); ks = {**a.D, **b.D}; Pa, Pb = a.D['pelvis'], b.D['pelvis']; P = continuo(Pa, Pb, w, mem, 'pelvis'); Sa, Sb = osso(a, 'spine_03'), osso(b, 'spine_03'); S3 = P @ continuo(Pa.T @ Sa, Pb.T @ Sb, w, mem, 'spine_03'); q.D = {}
    for k in ks:
        n = k.split('_')[0]; A_, B_ = osso(a, k), osso(b, k)
        if k == 'pelvis': q.D[k] = P
        elif k == 'spine_03': q.D[k] = S3
        elif n == 'spine': q.D[k] = P @ continuo(Pa.T @ A_, Pb.T @ B_, w, mem, k)
        elif n in ('thigh', 'calf', 'foot', 'ball'): q.D[k] = continuo(A_, B_, w, mem, k, mem['pelvis'])
        else: q.D[k] = S3 @ continuo(Sa.T @ A_, Sb.T @ B_, w, mem, k)
    for l in 'lr':
        setattr(q, 'piede_'+l, m(getattr(a, 'piede_'+l), getattr(b, 'piede_'+l)))
        for n in ('braccio_', 'gamba_'):
            x, y = getattr(a, n+l), getattr(b, n+l); X, Y, Z = (Sa.T, Sb.T, S3) if n == 'braccio_' else (Pa.T, Pb.T, P); setattr(q, n+l, (Z @ norm(m(X @ x[0], Y @ y[0])), Z @ norm(m(X @ x[1], Y @ y[1])), Z @ m(X @ x[2], Y @ y[2])))
            if mem.get('tondo') and n == 'braccio_':      # passo uguale, e il gomito sta dove lo mettono omero e avambraccio
                via = V(.6 if l == 'l' else -.6, -.6, -.2); u, v = (versi(X @ x[j], Y @ y[j], w, mem, n + l + str(j), via) for j in (0, 1)); c = norm(u + v + V(1e-6, 0, 0)); p = .28 * (u - c * (u @ c)); f = float(liscio(.03, .09, np.linalg.norm(p))); setattr(q, n + l, (Z @ u, Z @ v, Z @ (p * f + m(X @ x[2], Y @ y[2]) * (1 - f))))
        (a0, a1), (b0, b1) = getattr(a, 'lama_'+l), getattr(b, 'lama_'+l); R = S3 @ continuo(Sa.T @ terna(a0, a1), Sb.T @ terna(b0, b1), w, mem, 'lama_'+l); setattr(q, 'lama_'+l, (R[:, 0], R[:, 1]))
    return q
def rilassa(sk, k, g=.5):
    from scheletro import DITA
    lat, dm = sk.mano[k]; ax0 = lat * (-1 if k == 'l' else 1); L = {}
    for j, (dito, ch) in enumerate(DITA):
        R = np.eye(3); a_ = norm(dm * (1 if k == 'l' else -1) * .8 + ax0 * .55) if dito == 'thumb' else ax0
        for i in (1, 2, 3): R = R @ asse(a_, math.radians(ch[i-1] * g * (.62 + .13 * j if dito != 'thumb' else .5))); L[f'{dito}_0{i}_{k}'] = R
    return L
def ammorbidisci(Q, polso=10, busto=2):
    """Nei clip originali il polso fa mezzo giro in due fotogrammi: a sessanta al secondo si vede uno scatto. Le rotazioni di braccia e lama si mediano coi fotogrammi vicini, un poco per volta; il busto meno, le gambe mai: i piedi restano dove sono."""
    n = len(Q); P = (.25, .5, .25); vic = lambda i: (max(0, i - 1), i, min(n - 1, i + 1))
    def giri(L, volte):
        for _ in range(volte): L = [media([L[j] for j in vic(i)], np.array(P)) if 0 < i < n - 1 else L[i] for i in range(n)]
        return L
    out = []
    for q in Q: p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); out.append(p)
    for volte, nomi in ((busto, ('spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r')), (polso, ('hand_l', 'hand_r'))):
        for o in nomi:
            if all(o in q.D or o in DORSO for q in Q):
                for p, R in zip(out, giri([osso(q, o) if o in DORSO else q.D[o] for q in Q], volte)): p.D[o] = R
    for l in 'lr':
        for p, R in zip(out, giri([terna(*getattr(q, 'lama_' + l)) for q in Q], polso)): setattr(p, 'lama_' + l, (R[:, 0], R[:, 1]))
        B = [np.array(getattr(q, 'braccio_' + l)) for q in Q]
        for _ in range(polso): B = [sum(x * B[j] for x, j in zip(P, vic(i))) if 0 < i < n - 1 else B[i] for i in range(n)]
        for p, b in zip(out, B): setattr(p, 'braccio_' + l, (norm(b[0]), norm(b[1]), b[2]))
    return out
def porta_a(q, d):
    """la stessa posa, spostata di d metri in piano"""
    p = Posa(); p.__dict__.update(q.__dict__); d = V(d[0], d[1], 0); p.bac = q.bac + d; p.piede_l = q.piede_l + d; p.piede_r = q.piede_r + d; return p
def disteso(B, fps, piano=2.2, forte=3.8, largo=.055):
    """Dove si passa da un movimento all'altro il corpo si spostava anche di venti centimetri in un fotogramma: è lo scatto che si vede. Dove il bacino corre troppo la sua strada si stende sui fotogrammi vicini; il resto non cambia, e nemmeno il primo e l'ultimo istante."""
    n = len(B); m = int(math.ceil(largo * fps * 3)); g = np.exp(-.5 * (np.arange(-m, m + 1) / (largo * fps)) ** 2); g /= g.sum(); B = B.copy()
    def media_(X): Y = np.concatenate([2 * X[0] - X[m:0:-1], X, 2 * X[-1] - X[-2:-m - 2:-1]]); return np.stack([np.convolve(Y[:, k], g, 'valid') for k in range(X.shape[1])], 1)
    for _ in range(6):
        v = np.linalg.norm(np.diff(B, axis=0), axis=1) * fps; v = np.maximum(np.r_[v, 0], np.r_[0, v])
        if v.max() < forte: break
        w = liscio(piano, forte, v); w = np.array([w[max(0, i - m):i + m + 1].max() for i in range(n)]); w = media_(w[:, None]); w[0] = w[-1] = 0; B = B + np.clip(w, 0, 1) * (media_(B) - B)
    return B
SEGUE = 1.      # quanto il corpo aspetta i piedi quando torna dalla mossa prima: se parte da solo la gamba dietro non arriva più a terra e il piede striscia
class Vero:
    """Una mossa nostra. pezzi: [(istante nostro in secondi, fonte, clip, istante originale)…]; un cambio di clip si sfuma in `sfuma_s` secondi.
    strada: metri che il gioco fa fare, uno ogni 1/240 s; via: quanta strada in più o in meno si dà ai piedi mentre sono in aria. mano: 'spada' = la destra stringe il ferro."""
    quieti = 0.      # quanto in fretta, da un fotogramma all'altro, il gomito può cambiare parte (0: subito)
    ciclo = False; due = False; giri = None; continua = False; corto = {}; quali = 'lr'; regge = (); daccapo = False; volta = {}; tocco = {}; tondo = False; sguardo = 0.; vuote = ''; vera_g = None; piante = None; frena = 0.; entra_g = esce_g = 0.; suolo = None; basso = 0.; molla = None; anche = None; guarda = 0.      # anche: [(frazione, gradi)] il bacino gira prima del petto. guarda: quanta parte del giro del petto la testa non segue, perché guarda l'avversario.  vera_g: la guardia da cui si parte (entra_g secondi) e a cui si torna (esce_g). suolo: la punta non scende sotto questa quota. molla (di fianco, avanti, giù; metri): in guardia il peso passa da un piede all'altro e le ginocchia cedono due volte per giro
    # volta: {gruppo: gradi}, quel pezzo guarda da un'altra parte. tocco: correzioni di mani e lama rispetto al petto, vedi _tocca
    # daccapo: se nello stesso clip il tempo torna indietro comincia un pezzo nuovo (un altro giro)
    def __init__(s, nome, durata, pezzi, coda=0., eventi=(), fps=60, ciclo=False, tagli=None, giu=0., piega=(0, 0, 0), sfuma_s=.12, gira=0., fine=None, extra=None, strada=None, largo=0., inizio=None, colpo=None, tiene=None, centro=None, alto=1., salto=None, posto=None, passo=1., polso=10, sfumi=None):
        s.nome, s.durata, s.coda, s.eventi, s.fps, s.ciclo, s.tagli, s.giu, s.piega, s.sf, s.gira0, s.fine, s.extra, s.largo, s.inizio = nome, durata, coda, list(eventi), fps, ciclo, tagli, giu, piega, sfuma_s, gira, fine, extra, largo, inizio; s.salto, s.posto, s.passo, s.polso = salto, posto, passo, polso; s.colpo, s.tiene, s.centro, s.alto = colpo, tiene, centro, alto   # alto: quanta parte della discesa del bacino resta
        s.sfumi = sfumi or {}      # {gruppo: secondi}: quel cambio di movimento si stende su più tempo
        s.pezzi, s.salti = pezzi, {}; s.tot = durata + coda; s.n = int(round(s.tot * fps)) + 1; s.viene = None
        s.strada = strada if strada is not None else mv.passo_moto(*mv.SPOSTA.get(nome, (0, 0, 0)), durata, coda); s.arrivo = float(s.strada[-1])
    def metri(s, t): return np.interp(t, np.arange(len(s.strada)) / 240, s.strada)
    def ricorda(s, che, t, meta=None):
        """La memoria di una sfumatura: vale solo se i fotogrammi si calcolano uno dopo l'altro. meta(): le due pose a metà strada, dicono da che parte conviene girare prima ancora di cominciare"""
        if not hasattr(s, 'mem'): s.mem = {}
        o = s.mem.get(che)
        if o is None or not 0 <= t - o[0] < .03:
            o = s.mem[che] = [t, {'tondo': s.tondo}]
            if meta: fondi(*meta(), .5, o[1])
        o[0] = t; return o[1]
    def originale(s, sk, t):
        """La posa originale all'istante nostro t."""
        gruppi = []
        for p in s.pezzi:
            if gruppi and gruppi[-1][0] == p[1:3] and not (s.daccapo and p[3] < gruppi[-1][1][-1][1]): gruppi[-1][1].append((p[0], p[3]))
            else: gruppi.append((p[1:3], [(p[0], p[3])]))
        def posa(j, t):
            (f, c), T = gruppi[j]; X = [x for x, _ in T]; Y = [[y] for _, y in T]; x = float(curva(X, Y, np.array([t]))[0, 0]) if len(X) > 1 else Y[0][0]
            if t < X[0] and len(X) > 1: x = Y[0][0] - (X[0] - t) * (Y[1][0] - Y[0][0]) / (X[1] - X[0])
            if t > X[-1] and len(X) > 1: x = Y[-1][0] + (t - X[-1]) * (Y[-1][0] - Y[-2][0]) / (X[-1] - X[-2])
            p = leggi(sk, Fonte(f), c, x)
            k_ = s.corto.get(j, 1.)      # corto: {gruppo: k}, i passi di quel pezzo sono più corti. I piedi a terra restano a terra, la strada fatta è meno
            if k_ != 1: p.bac = p.bac * V(1, k_, 1); p.piede_l = p.piede_l * V(1, k_, 1); p.piede_r = p.piede_r * V(1, k_, 1)
            if s.volta.get(j): s._ruota(p, rz(math.radians(s.volta[j])))
            if s.continua and j:      # il movimento nuovo comincia dove il corpo è arrivato con quello prima, non da capo
                if j not in s.salti: a = T[0][0]; s.salti[j] = 0.; s.salti[j] = (posa(j - 1, a).bac - posa(j, a).bac) * V(1, 1, 0)
                p.bac = p.bac + s.salti[j]; p.piede_l = p.piede_l + s.salti[j]; p.piede_r = p.piede_r + s.salti[j]
            return p
        q = None
        for j, (_, T) in enumerate(gruppi):
            a = T[0][0]
            sf = s.sfumi.get(j, s.sf)
            if q is not None and t < a - sf / 2: break
            p = posa(j, t); q = p if q is None else fondi(q, p, float(liscio(a - sf / 2, a + sf / 2, t)), s.ricorda(j, t, lambda: (posa(j - 1, a), posa(j, a))))
        g = s.vera_g
        if g is not None and s.entra_g and t < s.entra_g: q = fondi(porta_a(g, (q.bac - g.bac)[:2]), q, float(liscio(0, s.entra_g, t)), s.ricorda('entra', t))
        if g is not None and s.esce_g and t > s.tot - s.esce_g: q = fondi(q, porta_a(g, (q.bac - g.bac)[:2]), float(liscio(s.tot - s.esce_g, s.tot - .02, t)), s.ricorda('esce', t))
        return q
    def campiona(s, sk):
        t = np.arange(s.n) / s.fps; Q = [s.originale(sk, x) for x in t]; st = s.metri(t)
        if not s.ciclo: Q = ammorbidisci(Q, s.polso)
        if s.gira0:
            G = rz(math.radians(s.gira0))
            for q in Q: s._ruota(q, G)
        # i pezzi cominciano ognuno dove vuole: si ricuciono sul piede che in quel momento è a terra
        P = {l: np.array([getattr(q, 'piede_'+l) for q in Q]) for l in 'lr'}; B = np.array([q.bac for q in Q])
        if s.alto < 1 and s.fine is not None: z0 = s.fine['b'][2]; B[:, 2] = np.where(B[:, 2] < z0, z0 + (B[:, 2] - z0) * s.alto, B[:, 2])
        for l in 'lr': P[l][:, 0] += (1 if l == 'l' else -1) * s.largo; P[l][:, 2] = P[l][:, 2] if s.passo == 1 else np.where(P[l][:, 2] > .02, .02 + (P[l][:, 2] - .02) * s.passo * np.minimum(1, (P[l][:, 2] - .02) / .15), P[l][:, 2])      # passo: quanto resta dell'altezza a cui l'originale alza il piede (nel primo colpo il tallone arrivava alla natica)
        for i0, i1, l in s.regge:      # caricando il colpo dopo l'originale trascina indietro tutti e due i piedi per rimettersi al centro: da noi il piede `l` regge, il corpo gli passa sopra e si muove solo l'altro
            i0, i1 = int(round(i0 * s.durata * s.fps)), min(s.n - 1, int(round(i1 * s.durata * s.fps))); d = np.zeros((s.n, 2)); d[i0:i1 + 1] = P[l][i0:i1 + 1, :2] - P[l][i0, :2]; d[i1 + 1:] = d[i1]; B[:, :2] -= d
            for k in 'lr': P[k][:, :2] -= d
            P[l][i0:i1 + 1, 2] = np.minimum(P[l][i0:i1 + 1, 2], .012)
        if s.posto:      # l'originale viaggia per metri, da noi è il gioco che porta avanti: la sua strada si toglie, fino all'istante posto
            i = np.minimum(np.arange(s.n), int(round(s.posto * s.fps))); d = B[i, :2] - B[0, :2]; B[:, :2] -= d
            for l in 'lr': P[l][:, :2] -= d
        if not s.ciclo:
            s._cuci(P, B, t, st)
            if s.n > 40: B[:, 1] -= st; B[:] = disteso(B, s.fps); B[:, 1] += st
        else:          # sul posto: il gioco fa camminare
            m = B[:, 1].mean(); B[:, 1] -= m; B[:, 2] -= s.basso
            if s.molla: u = np.arange(len(B)) / (len(B) - 1) * 2 * math.pi; x, y, z = s.molla; B[:, 0] += x * np.sin(u); B[:, 1] += y * np.sin(u); B[:, 2] -= z * (1 - np.cos(2 * u)) / 2
            for l in 'lr': P[l][:, 1] -= m
            s.B = B
        if s.salto:      # (da, a, metri): il corpo intero vola come un sasso lanciato, i piedi con lui
            u = np.clip((t - s.salto[0]) / (s.salto[1] - s.salto[0]), 0, 1); z = 4 * s.salto[2] * u * (1 - u); B[:, 2] += z
            for l in 'lr': P[l][:, 2] += z
        if s.piante: passi_veri.pianifica(s, P, B, t, st)      # i piedi e il bacino scritti a mano, vedi passi_veri.py
        s.piedi_m, s.Q, s.t = P, Q, t; return s._tutte(sk)
    pugno = None
    def _tutte(s, sk):
        s.pugno = None
        if 'polso' in s.tocco:      # quanto il pugno si arrotola attorno al ferro si spande sui fotogrammi vicini: in mezzo al taglio faceva ottanta gradi in un fotogramma
            s._giro(sk); b, f = np.array([i['b'] for i in s.info]), np.array([i['f'] for i in s.info]); z = np.zeros(len(b)); y = f[0]
            for i in range(1, len(b)): y = norm(perp(gira_verso(b[i - 1], b[i], 1) @ y, b[i])); z[i] = math.atan2(np.cross(y, f[i]) @ b[i], y @ f[i])
            z = np.unwrap(z); n = min(len(z) - 1, 14); g = np.exp(-.5 * (np.arange(-n, n + 1) / (s.tocco['polso'][0][3] if len(s.tocco['polso'][0]) > 3 else 4.)) ** 2); s.pugno = np.convolve(np.concatenate([2 * z[0] - z[n:0:-1], z, 2 * z[-1] - z[-2:-n - 2:-1]]), g / g.sum(), 'valid') - z
        return s._giro(sk)
    def _giro(s, sk):
        W, X, s.pose, s.info, s.lame = [], [], [], [], []
        for i, q in enumerate(s.Q): s.i = i; D, b = s._posa(sk, q, s.B[i], s.piedi_m['l'][i], s.piedi_m['r'][i], s.t[i]); W.append(D); X.append(b)
        return W, np.array(X)
    def _ruota(s, q, G):
        for k in q.D: q.D[k] = G @ q.D[k]
        q.bac = G @ q.bac
        for l in 'lr': setattr(q, 'piede_'+l, G @ getattr(q, 'piede_'+l)); a, b = getattr(q, 'lama_'+l); setattr(q, 'lama_'+l, (G @ a, G @ b)); [setattr(q, n+l, tuple(G @ x for x in getattr(q, n+l))) for n in ('braccio_', 'gamba_')]
    def _cuci(s, P, B, t, st):
        """Nel mondo i piedi a terra non si muovono. In mezzo, attorno al colpo, il corpo è identico all'originale; prima ogni piede arriva lì da dove stava, dopo torna in guardia: sempre mentre è in aria.
        Se il gioco porta più lontano dell'originale, il piede che reggeva fa un passo corto in più invece di strisciare."""
        n = len(t); h = int(round(s.colpo * s.fps)); p1 = int(round(s.tiene * s.fps)); V2 = lambda v: np.asarray(v, float)[:2]
        fine = {'pl': V2(s.fine['pl']), 'pr': V2(s.fine['pr']), 'b': V2(s.fine['b'])}; ar = V2((0, -st[-1])); c = fine['b'] + ar - B[-1, :2] if s.centro is None else np.array(s.centro) + ar - B[p1, :2]
        def rampa(l, i, j, d, su=None):
            """0 in i, 1 in j: cresce solo mentre il piede vola; se non vola abbastanza e la strada è tanta, fa un passo"""
            z = P[l][:, 2] - np.percentile(P[l][:, 2], 8); v = np.hypot(*np.gradient(P[l][:, :2], 1 / s.fps, axis=0).T); w = np.clip(np.maximum((z - .02) / .06, (v - .45) / 1.2), 0, 1); w[:i] = 0; w[j:] = 0; w = np.maximum(sfuma(w[:, None], 1.)[:, 0], 0); w[:i] = 0; w[j:] = 0; k = np.arange(n)
            if w.sum() < 3 and np.linalg.norm(d) > .05:
                m = (i + (j - i) * .10, i + (j - i) * .82) if i == 0 else (i + (j - i) * (.04 if l == 'l' else .50), i + (j - i) * (.48 if l == 'l' else .94));      # tornando in guardia un piede per volta: insieme era un saltello
                r = liscio(m[0], m[1], k); P[l][:, 2] += np.sin(np.pi * np.clip((k - m[0]) / (m[1] - m[0]), 0, 1)) ** 1.2 * min(.09, .03 + .10 * np.linalg.norm(d)); return r
            w += 1e-4 * ((k >= i) & (k < j)); r = np.cumsum(w); return r / r[-1]
        R = {}
        for l in 'lr':
            o0 = (V2(s.inizio['p'+l]) if s.inizio else fine['p'+l]) - P[l][0, :2]; o1 = fine['p'+l] + ar - P[l][-1, :2]; a = rampa(l, 0, h, c - o0)[:, None]; b = rampa(l, p1, n, o1 - c)[:, None]; R[l] = a[:, 0]; P[l][:, :2] += o0 * (1 - a) + c * a * (1 - b) + o1 * b if False else o0 + (c - o0) * a + (o1 - c) * b
        if s.passo < 1:      # il ritorno in guardia dei colpi veloci: prima un piede, poi l'altro, con un passo basso vero. L'originale li trascinava tutti e due insieme e nel gioco diventava un saltello
            for l, (x, y) in (('l', (.02, .50)), ('r', (.46, .96))):
                k = np.arange(p1, n); u = np.clip((k - p1) / (n - 1 - p1), 0, 1); r = liscio(x, y, u); d = P[l][-1] - P[l][p1]; alza = min(.07, .02 + .10 * np.linalg.norm(d[:2])); P[l][p1:] = P[l][p1] + d * r[:, None]; P[l][p1:, 2] += np.sin(np.pi * np.clip((u - x) / (y - x), 0, 1)) ** 1.2 * alza
        o0 = (V2(s.inizio['b']) if s.inizio else fine['b']) - B[0, :2]; o1 = fine['b'] + ar - B[-1, :2]; k = np.arange(n); m = (R['l'] + R['r']) / 2; g = np.exp(-.5 * (np.arange(-9, 10) / 3.2) ** 2); m = np.convolve(np.pad(m, 9, 'edge'), g / g.sum(), 'valid'); m = (m - m[0]) / max(m[-1] - m[0], 1e-6); a = (liscio(0, h, k) * (1 - SEGUE) + m * SEGUE)[:, None]; b = liscio(p1, n - 1, k)[:, None]; B[:, :2] += o0 + (c - o0) * a + (o1 - c) * b
        for l in 'lr': P[l][:, 1] += st
        B[:, 1] += st; s.B = B
    def dove(s, t):
        """Piedi e bacino rispetto al personaggio, all'istante t (dopo campiona)."""
        i = int(round(t * s.fps)); return dict(b=s.B[i].copy(), pl=s.piedi_m['l'][i].copy(), pr=s.piedi_m['r'][i].copy(), **({'g' + l: float(s.passo_[l][0][i]) for l in 'lr'} | {'volo_' + l: s.volo_[l] for l in 'lr'} if s.piante else {}))
    def _posa(s, sk, q, bac, pl, pr, t):
        H, o = sk.H, sk.o; D, P = {'Root': np.eye(3)}, {'Root': H('Root')}; sk.D, sk.P = D, P
        def testa(n): p = o[n][0]; P[n] = P[p] + D[p] @ (H(n) - H(p)); return P[n]
        pg = s.piega if not isinstance(s.piega, list) else curva([x[0] * s.durata for x in s.piega], [x[1:] for x in s.piega], np.array([t]))[0]; Rp = q.D['pelvis'] if not s.anche else rz(math.radians(float(curva([x[0] * s.durata for x in s.anche], [[x[1]] for x in s.anche], np.array([t]))[0][0]))) @ q.D['pelvis']; D['pelvis'] = Rp; P['pelvis'] = H('pelvis') + bac + V(0, 0, s.giu)
        if s.frena and t > s.colpo: x = t - s.colpo; pg = np.array([*pg, *[0.] * (4 - len(pg))], float); pg[0] += s.frena * math.sin(2 * math.pi * x / .30) * math.exp(-x / .11)      # dopo il colpo il busto va oltre, si ferma e torna: il peso si sente
        S3 = q.D['spine_03']; get = lambda n, k: q.D[n] if n in q.D else mescola(Rp, S3, k)
        giro = gira_y(S3); vo = math.radians(pg[3]) if len(pg) > 3 else 0.; inc = lambda k: rz(vo * k) @ rz(giro) @ rx(math.radians(pg[0] * k)) @ ry(math.radians(pg[1] * k)) @ rz(-giro)
        for n, k in (('spine_01', .33), ('spine_02', .66), ('spine_03', 1.)): testa(n); D[n] = inc(k) @ get(n, k)
        testa('neck_01'); D['neck_01'] = mescola(inc(1), np.eye(3), .5) @ (q.D['neck_01'] if 'neck_01' in q.D else mescola(S3, q.D['head'], .5)); testa('head'); D['head'] = rz(vo * (1 - s.guarda)) @ q.D['head'] @ rx(math.radians(pg[2]))
        if s.sguardo:      # sguardo: quanto la testa cerca il nemico, davanti, invece di seguire il petto (0 = come l'originale). Il collo non gira oltre il naturale, e se il corpo è di schiena non ci prova
            X3 = D['spine_03']; an = math.degrees(angolo_asse(X3)[1]); k = s.sguardo * (1 - float(liscio(75, 135, an))); m = mescola(D['head'], np.eye(3), k); r = X3.T @ m; ang = math.degrees(angolo_asse(r)[1]); lim = 38 + 26 * math.tanh(max(0, ang - 38) / 26); D['head'] = X3 @ mescola(np.eye(3), r, min(1, lim / max(ang, 1e-6))); D['neck_01'] = mescola(X3, D['head'], .5)
        info = {}; pp = {}
        for l, seg, suolo in (('l', 1, pl), ('r', -1, pr)):
            # gamba: la pianta va dove dice l'originale, la suola non entra a terra, il ginocchio guarda dove guardava
            n1, n2, n3, n4 = 'thigh_'+l, 'calf_'+l, 'foot_'+l, 'ball_'+l; a = testa(n1); F = q.D[n3]; T = q.D[n4]; b0 = H(n4) - H(n3); s0 = suolo.copy()
            if s.piante: F, T, polo_ = passi_veri.piede(s, sk, l, s.i, a, s0)
            elif s.passo < 1:      # il piede che regge è piatto: niente punta per aria con il peso sopra
                d = F @ b0; su = math.atan2(d[2], np.hypot(d[0], d[1])) - math.atan2(b0[2], np.hypot(b0[0], b0[1])); w = 1 - float(liscio(.02, .09, s0[2]))
                if su > 0 and w > 0: R = asse(norm(np.cross(V(0, 0, 1), V(d[0], d[1], 0))), su * w); F, T = R @ F, R @ T
            an = s0 - F @ b0; tac = an + F @ (V(H(n3)[0], H(n3)[1] + .045, 0) - H(n3)); pun = s0 + T @ V(0, -.075, -H(n4)[2]); pia = s0 + F @ V(0, 0, -H(n4)[2]); sotto = min(tac[2], pun[2], pia[2]); an = an + V(0, 0, max(0., -sotto) if sotto < 0 else 0.)
            L = sk.gamba; d = np.linalg.norm(an - a); m = .985 * L
            if d > .95 * L: d2 = .95 * L + (m - .95 * L) * (1 - math.exp(-(d - .95 * L) / (m - .95 * L))); corto = d - d2; an = a + (an - a) * (d2 / d); info['manca_'+l] = corto
            u, v, pie = getattr(q, 'gamba_'+l); polo = pie / max(np.linalg.norm(pie), 1e-6) * min(1, np.linalg.norm(pie) / .03) + q.D[n1] @ V(0, -.6, 0) if not s.piante else polo_
            D[n1], D[n2] = sk.due(H(n1), H(n2), H(n3), a, an, polo, V(0, -1, 0)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); D[n3] = F; testa(n4); D[n4] = T; x = P[n4]
            pp['p'+l] = V(x[0], x[1], max(0., min((P[n3] + F @ (V(H(n3)[0], H(n3)[1] + .045, 0) - H(n3)))[2], (x + T @ V(0, 0, -H(n4)[2]))[2])))
        s._braccia(sk, q, D, P, info, testa); g = P['presa_r'] - V(0, float(s.metri(t)), 0); s.lame.append((g + info['b'] * .72, info['b'], info['f']))
        for n in sk.ordine:
            if n not in D: D[n] = D[o[n][0]]
            if n not in P: testa(n)
        s.info.append({**info, 'P': dict(P)}); s.pose.append({**pp, 'due': float(s.due)}); return {n: D[n] for n in sk.ordine}, P['pelvis'] - H('pelvis')
    def _braccia(s, sk, q, D, P, info, testa):
        H, o = sk.H, sk.o; S3 = q.D['spine_03']
        for l, seg in ((('r', -1), ('l', 1)) if 'scorre' in s.tocco else (('l', 1), ('r', -1))):
            # braccio: stessi versi di omero e avambraccio, misure nostre; poi la mano
            if l not in s.quali: continue
            cl, n1, n2, n3 = 'clavicle_'+l, 'upperarm_'+l, 'lowerarm_'+l, 'hand_'+l; testa(cl); D[cl] = D['spine_03'] @ mescola(np.eye(3), S3.T @ q.D[cl], .85); a = testa(n1); X = D['spine_03'] @ S3.T
            u, v, pie = getattr(q, 'braccio_'+l); u, v, pie = X @ u, X @ v, X @ pie; L1, L2 = np.linalg.norm(H(n2) - H(n1)), np.linalg.norm(H(n3) - H(n2)); polso = a + u * L1 + v * L2; e = np.linalg.norm(pie); polo = pie / max(e, 1e-6) * min(1, e / .02) + X @ q.D[n1] @ (rz(0) @ V(0, .35, 0))
            if s.tocco: polso, polo = s._tocca(sk, l, q, X, D, P, a, polso, polo)
            if s.quieti:      # a braccio quasi dritto il gomito non sa da che parte stare e in un fotogramma si rovesciava di novanta gradi (furia, 31/12): qui cambia parte piano
                M_ = s.polo_ if s.i else {}; s.polo_ = M_; y = D['spine_03'].T @ norm(polo); M_[l] = norm(M_[l] * (1 - s.quieti) + y * s.quieti) if l in M_ else y; polo = D['spine_03'] @ M_[l]
            D[n1], D[n2] = sk.due(H(n1), H(n2), H(n3), a, polso, polo, V(seg * .2, 1, -.15)); P[n2] = a + D[n1] @ (H(n2) - H(n1)); P[n3] = P[n2] + D[n2] @ (H(n3) - H(n2)); lat, dm = sk.mano[l]; av = norm(P[n3] - P[n2])
            ferro = (l == 'r' or s.due) and l not in s.vuote      # vuote: le mani che non portano niente
            if ferro:
                b, f = getattr(q, 'lama_'+l); b, f = X @ b, X @ f
                if 'lama' in s.tocco and l == 'r': v, w = s._chiave('lama'); G = gira_verso(b, D['spine_03'] @ norm(v), w); b, f = G @ b, G @ f
                if 'polso' in s.tocco and l == 'r':      # portando la lama altrove il pugno le si arrotolava attorno: torna verso il filo dell'avambraccio
                    x = perp(av, b); m = np.linalg.norm(x); w = float(liscio(.12, .55, m)) * float(s._chiave('polso')[0][0])
                    if w > 0: y = norm(perp(f, b)); x = x / m; f = asse(b, math.atan2(np.cross(y, x) @ b, y @ x) * w) @ y
                if s.pugno is not None and l == 'r': f = asse(b, s.pugno[s.i]) @ norm(perp(f, b))
                if s.suolo is not None:      # colpito, il braccio cade: la punta sfiora il terreno, non ci entra
                    for _ in range(2):
                        z = (P[n3] + terna(b, norm(perp(f, b))) @ terna(lat, dm).T @ sk.presa[l])[2]; m = (s.suolo - z) / (sk.lama or .95)
                        if b[2] < m: o_ = norm(V(b[0], b[1], 0)); n_ = o_ * math.sqrt(max(0., 1 - m * m)) + V(0, 0, m); G = gira_verso(b, n_, 1.); b, f = G @ b, G @ f
                f = norm(perp(f, b)); asse_p = norm(np.cross(b, f)); Dm = terna(b, f) @ terna(math.cos(TRAVERSO) * lat + math.sin(TRAVERSO) * dm, math.cos(TRAVERSO) * dm - math.sin(TRAVERSO) * lat).T
                Dp = terna(b, f) @ terna(lat, dm).T
            else:
                Dm = X @ q.D['hand_'+l]
                if l == 'l' and s.aperta_ is not None: su, w = s.aperta_; d_ = norm(av + V(0, 0, .22)); Dm = mescola(Dm, terna(norm(perp(su, d_)), d_) @ terna(lat, dm).T, w)      # la mano libera continua l'avambraccio, dita distese: col polso piegato sembrava un artiglio
                if getattr(s, 'palmo_', None) is not None: Dm = mescola(Dm, s.palmo_[0], s.palmo_[1])
                Dp = Dm; b = Dm @ lat; f = Dm @ dm
            tw = torce(Dm @ D[n2].T, av); pg_ = math.degrees(math.acos(np.clip((Dm @ dm) @ av, -1, 1))); D[n2] = asse(av, sk.avvita(tw)) @ D[n2]
            D[n3] = Dm; D['presa_'+l] = Dp; testa('presa_'+l); info['polso_'+l] = (pg_, math.degrees(tw)); info['tira_'+l] = 0.
            if ferro: s._dita(sk, l, Dm, b)
            else:
                for n, R in rilassa(sk, l, .5 if l == 'r' or s.aperta_ is None else .5 - .28 * s.aperta_[1]).items(): D[n] = Dm @ R
            if l == 'r': info['b'], info['f'] = b, f; s.destra_ = (P['presa_r'], b, f)
    def _chiave(s, che):
        """valore e peso all'istante di adesso: s.tocco[che] = [(frazione, valore, peso)…]"""
        L = s.tocco[che]; r = curva([x[0] * s.durata for x in L], [[*np.atleast_1d(x[1]), x[2]] for x in L], np.array([s.t[s.i]]))[0]; return r[:-1], float(np.clip(r[-1], 0, 1))
    def _tocca(s, sk, l, q, X, D, P, a, polso, polo):
        """Porta una mano dove serve, misurando dal centro delle spalle e girando col petto: destra e sinistra = [(frazione, dove, peso)]; scorre = [(frazione, metri dall'elsa, peso)]: il palmo sinistro corre sulla lama."""
        S3 = D['spine_03']; O = P['spine_03'] + S3 @ (sk.spalle0 - sk.H('spine_03')); s.palmo_ = s.aperta_ = None; k = {'r': 'destra', 'l': 'sinistra'}[l]
        if l == 'l' and 'scorre' in s.tocco and s.destra_:      # la destra è già al suo posto: vero._braccia comincia da lei
            m, w = s._chiave('scorre'); g, b, f = s.destra_; su = norm(perp(S3 @ V(.1, -.35, .9), b)); dm = norm(np.cross(b, su)); dm = dm if dm @ (S3 @ V(0, -1, 0)) > 0 else -dm; dm = norm(dm + b * .35); la = norm(perp(-b, dm)); lat, d0 = sk.mano['l']; s.palmo_ = (terna(la, dm) @ terna(lat, d0).T, w)
            return polso + (g + b * float(m[0]) + su * .022 - dm * .10 - polso) * w, norm(polo * (1 - w) + S3 @ V(.75, .1, -.65) * w)
        if k in s.tocco:
            v, w = s._chiave(k); polso = polso + (O + S3 @ v - polso) * w
            if l == 'l' and 'gomito' in s.tocco: v, w = s._chiave('gomito'); polo = norm(polo * (1 - w) + S3 @ norm(v) * w); s.aperta_ = (norm(S3 @ V(-.15, -.9, .45)), w)
            return polso, polo
        return polso, polo
    destra_ = aperta_ = None
    def _dita(s, sk, k, Dm, b):
        from presa_vera import Presa
        if k not in sk.strette: sk.strette[k] = Presa(sk.H, k, sk.manico)
        for n, R in sk.strette[k].dita(Dm.T @ b).items(): sk.D[n] = Dm @ R

def gira_verso(a, b, k):
    """il giro più corto da a a b, fatto k volte (oltre 1: esagera)"""
    a, b = norm(a), norm(b); v = np.cross(a, b); s = np.linalg.norm(v); return np.eye(3) if s < 1e-7 else asse(v / s, math.atan2(s, a @ b) * k)
def somma(g, a, b, k, braccia=1.):
    """La posa g con sopra quello che cambia fra a e b, moltiplicato per k: un sussulto disegnato per una guardia vale anche per un'altra. braccia 0: braccia e lama seguono il petto e basta"""
    q = Posa(); q.bac = g.bac + (b.bac - a.bac) * k; q.D = {}; d = lambda n: parte_(osso(b, n) @ osso(a, n).T, k); S3 = d('spine_03')
    for n in g.D: q.D[n] = (d(n) if n.split('_')[0] not in ('upperarm', 'hand') or braccia else S3) @ g.D[n]
    for l in 'lr':
        setattr(q, 'piede_' + l, getattr(g, 'piede_' + l) + (getattr(b, 'piede_' + l) - getattr(a, 'piede_' + l)) * k)
        for n in ('braccio_', 'gamba_'):
            G, A_, B_ = getattr(g, n + l), getattr(a, n + l), getattr(b, n + l); T = S3 if n == 'braccio_' and not braccia else None; setattr(q, n + l, tuple((gira_verso(A_[i], B_[i], k) if T is None else T) @ G[i] for i in (0, 1, 2)))
        if braccia: x = parte_(terna(*getattr(b, 'lama_' + l)) @ terna(*getattr(a, 'lama_' + l)).T, k)
        else: x = S3
        setattr(q, 'lama_' + l, tuple(x @ v for v in getattr(g, 'lama_' + l)))
    return q
def parte_(R, k): ax, an = angolo_asse(R); return asse(ax, an * k)
def da_mossa(sk, W, P):
    """Una posa delle nostre, scritta come se l'avesse data l'animatore."""
    q = Posa(); H = sk.H; q.bac = P['pelvis'] - H('pelvis'); q.D = {n: W[n] for n in (*DORSO, *(a + l for l in 'lr' for a in ('clavicle_', 'upperarm_', 'thigh_', 'hand_', 'foot_', 'ball_')))}
    for l in 'lr':
        for a, b, c, n in (('upperarm_', 'lowerarm_', 'hand_', 'braccio_'), ('thigh_', 'calf_', 'foot_', 'gamba_')):
            x, y, z = P[a + l], P[b + l], P[c + l]; d = norm(z - x); setattr(q, n + l, (norm(y - x), norm(z - y), (y - x) - d * ((y - x) @ d)))
        q.__dict__['piede_' + l] = np.array(P['ball_' + l], float); lat, dm = sk.mano[l]; q.__dict__['lama_' + l] = (norm(W['presa_' + l] @ lat), norm(W['presa_' + l] @ dm))
    return q
class Reazione(Vero):
    """Un colpo subito: il sussulto dell'animatore (parte dalla sua guardia e ci torna, i piedi restano a terra) sommato alla nostra guardia, forza volte più grande."""
    def __init__(s, *a, guardia=None, forza=1.6, braccia=1., **k): super().__init__(*a, **k); s.guardia, s.forza, s.bracc = guardia, forza, braccia
    def originale(s, sk, t):
        f, c = s.pezzi[0][1:3]; return somma(s.guardia, leggi(sk, Fonte(f), c, 0.), Vero.originale(s, sk, t), s.forza, s.bracc)
def finita(sk, W, x):
    """la posa già calcolata (giri delle ossa e bacino), di nuovo come se venisse dall'animatore"""
    P = {'Root': sk.H('Root')}
    for n in sk.ordine: p = sk.o[n][0]; P[n] = sk.H('pelvis') + x if n == 'pelvis' else P[p] + W[p] @ (sk.H(n) - sk.H(p)) if p in P else sk.H(n)
    q = da_mossa(sk, W, P); q.lama_l = tuple(W['hand_l'] @ np.asarray(v) for v in sk.mano['l']); return q
class Cucita(Vero):
    cala_ = None      # ((omero), (avambraccio), fino a): gradi in giù e in fuori della mano libera, e fino a quando. Colpito, la mano che sale accanto alla testa di spalle è un saluto
    vola = None      # (da, a, metri): secondi in cui tutto il corpo è staccato da terra, piedi compresi
    avvita = None      # (da, a, gradi, raccolto): secondi in cui, in aria, il corpo gira su sé stesso; raccolto = quanto si raddrizza verso la guardia mentre gira, perché piegato in avanti il giro diventa un mulinello
    """Una mossa scritta a mano per un'altra guardia, attaccata a quella vera: parte dalla posa giusta, i piedi ci vanno e ci tornano mentre sono in aria. entra, esce: secondi.
    sopra = (corpo, bacino): invece di passare dalla sua guardia alla nostra, quello che la mossa fa al corpo si somma alla guardia vera e i piedi restano piantati: per i colpi subiti."""
    def __init__(s, m, sk, guardia, fine, entra=.10, esce=.30, inizia=True, colpo=None, tiene=None, sopra=None, braccia=1., **k):
        W, X = m.campiona(sk); s.righe_ = [finita(sk, W[i], X[i]) for i in range(m.n)]; s.suolo = .05
        s.sopra, s.bracc = sopra, braccia; k.setdefault('passo', 1.); super().__init__(m.nome, m.durata, [], coda=m.coda, eventi=m.eventi, fps=m.fps, strada=m.strada, fine=fine, colpo=colpo or min(.30, m.durata * .5), tiene=tiene or m.durata * .85, polso=2, **k); s.guardia, s.entra, s.esce = guardia, 0. if not inizia or sopra else entra, 0. if sopra else esce
        for q, st in zip(s.righe_, s.metri(np.arange(m.n) / m.fps)): d = V(0, st, 0); q.bac = q.bac - d; q.piede_l = q.piede_l - d; q.piede_r = q.piede_r - d      # dal personaggio che avanza al mondo
        if not inizia: q = s.righe_[0]; s.inizio = dict(b=q.bac.copy(), pl=q.piede_l.copy(), pr=q.piede_r.copy())
    def originale(s, sk, t):
        q = s.righe_[min(len(s.righe_) - 1, int(round(t * s.fps)))]; g = s.guardia
        if s.sopra:
            a = s.righe_[0]; k, kb = s.sopra; q = somma(g, a, q, k, s.bracc); z = s.righe_[min(len(s.righe_) - 1, int(round(t * s.fps)))]; q.bac = g.bac + (z.bac - a.bac) * kb; q.piede_l, q.piede_r = g.piede_l.copy(), g.piede_r.copy(); return q if not s.cala_ else muovi(q, 'l', *((x * w, y * w) for w in [float(liscio(0, .07, t) * (1 - liscio(s.cala_[2], s.cala_[2] + .18, t)))] for x, y in s.cala_[:2]))
        if s.vola: a, b, h = s.vola; u = min(1., max(0., (t - a) / (b - a))); z = V(0, 0, h * max(0., math.sin(math.pi * u)) ** .8); q = porta_a(q, (0., 0.)); q.bac = q.bac + z; q.piede_l = q.piede_l + z; q.piede_r = q.piede_r + z
        if s.avvita:
            a, b, gr, k = s.avvita[:4]; u = min(1., max(0., (t - a) / (b - a)))
            if 0 < u < 1:
                w = k * math.sin(math.pi * u); f = fondi(q, porta_a(g, (q.bac - g.bac)[:2]), w); z = q.bac[2]; f.piede_l = q.piede_l * (1 - w * .5) + f.piede_l * w * .5; f.piede_r = q.piede_r * (1 - w * .5) + f.piede_r * w * .5
                d = V(q.bac[0], q.bac[1], 0); q = porta_a(f, -d); q.D = dict(q.D); s._ruota(q, rz(math.radians(gr * (u + float(liscio(0, 1, u)) * 2) / 3))); q = porta_a(q, d)
        if s.entra and t < s.entra: q = fondi(porta_a(g, (q.bac - g.bac)[:2]), q, float(liscio(0, s.entra, t)), s.ricorda('entra', t))
        if s.esce and t > s.tot - s.esce:
            o = q; q = fondi(q, porta_a(g, (q.bac - g.bac)[:2]), float(liscio(s.tot - s.esce, s.tot - .02, t)), s.ricorda('esce', t))
            if s.tocca: q.piede_l, q.piede_r = o.piede_l, o.piede_r
        if s.tocca:      # il piede è già girato come in guardia quando tocca: dopo non si gira più
            for l in 'lr':
                w = float(liscio(0, s.tocca[l], t)); q.D = dict(q.D)
                for n in ('foot_' + l, 'ball_' + l): q.D[n] = mescola(s.righe_[min(len(s.righe_) - 1, int(round(t * s.fps)))].D[n], g.D[n], w)
        return q
    tocca = None      # {'l': secondi, 'r': secondi}: le frenate. Ogni piede tocca terra una volta sola, già al posto che avrà in guardia, e da lì non si muove più (29/12: prima atterrava dove capitava e poi scivolava di quaranta centimetri)
    def _cuci(s, P, B, t, st):
        if not s.tocca: return super()._cuci(P, B, t, st)
        n = len(t); V2 = lambda v: np.asarray(v, float)[:2]; ar = V2((0, -st[-1])); k = np.arange(n); p1 = int(round(s.tiene * s.fps)); b = liscio(p1, n - 1, k)[:, None]; B[:, :2] += (V2(s.fine['b']) + ar - B[-1, :2]) * b
        for l in 'lr':
            i = int(round(s.tocca[l] * s.fps)); m = V2(s.fine['p' + l]) + ar; P[l][:, :2] += (m - P[l][i, :2]) * liscio(0, i, k)[:, None]; P[l][i:, :2] = m; P[l][i:, 2] = P[l][i, 2] + (s.fine['p' + l][2] - P[l][i, 2]) * liscio(i, i + 4, k[i:]); P[l][:, 1] += st
        B[:, 1] += st; s.B = B
PIANTA = dict(arresto=(.167, .283), ferma=(.150, .300))      # quando toccano il primo e il secondo piede di una frenata, secondi: gli stessi di FRENATA in personaggi/index.ts
def crolla(sk, D, g, fine, lama=(-.62, -.10, .78), **k):
    """La seconda morte: cede un ginocchio, resta su un momento, poi va giù in avanti e la lama gli scivola di mano sul terreno. fine: dove stanno bacino e piedi in guardia; g: la guardia."""
    f = D + 'anime.json'; c = 'Death'; d = 1.4; a, z = leggi(sk, Fonte(f), c, .06), leggi(sk, Fonte(f), c, .516); v = (a.bac - g.bac) * V(1, 1, 0); m = Vero('morte_b', d, [(t * d * .86, f, c, o) for t, o in ((0, .06), (.12, .15), (.26, .24), (.40, .315), (.56, .352), (.66, .392), (.76, .45), (.83, .485), (.90, .503), (1., .516))], coda=0., eventi=[(.32, 'passo'), (.74, 'passo')], fps=24, sfuma_s=.05, strada=np.zeros(1200), passo=1., alto=1., colpo=.35, tiene=1.35, inizio=fine, fine=dict(b=z.bac - v, pl=z.piede_l - v, pr=z.piede_r - v), **k)
    m.tocco = dict(lama=[(0, lama, 0), (.50, lama, 0), (.80, lama, 1), (1., lama, 1)]); x = finita(sk, *(lambda W, X: (W[-1], X[-1]))(*m.campiona(sk)))
    M = Cucita(m, sk, g, dict(b=x.bac, pl=x.piede_l, pr=x.piede_r), entra=.20, esce=0., colpo=.35, tiene=.5); M.suolo = .012; M.inizio = fine; return M
def ricuci(sk, G, mosse, solo=None, vola=None, avvita=None):
    """Le mosse scritte per la guardia di una volta (colpi subiti, fermate, schivata, salto, caduta, pestone) cominciavano e finivano con i piedi scambiati e la lama altrove: a ogni colpo preso il corpo faceva una sforbiciata. Qui si attaccano alla guardia vera."""
    g = G.finale; fine = G.dove(0); M = {}
    for m in mosse:
        n = m.nome
        if solo and n not in solo: continue
        if n == 'colpito_forte': M[n] = Cucita(m, sk, g, fine, sopra=(1.08, .75))
        elif n.startswith('colpito'): M[n] = Cucita(m, sk, g, fine, sopra=(1.08, .72))
        elif n in ('arresto_lg', 'arresto_rg', 'ferma_lg', 'ferma_rg'): M[n] = Cucita(m, sk, g, fine, inizia=False, colpo=.02, tiene=m.durata * .30, esce=m.tot - m.durata * .30); a, b = PIANTA[n.split('_')[0]]; M[n].tocca = {'l': a, 'r': b} if n[-2] == 'l' else {'l': b, 'r': a}
        elif n == 'schivata': M[n] = Cucita(m, sk, g, fine, entra=.07, esce=.30, colpo=.10, tiene=.32); M[n].vola, M[n].avvita = vola, avvita
        elif n == 'salto': M[n] = Cucita(m, sk, g, fine, entra=.10, esce=.40, colpo=.30, tiene=.62)
        elif n == 'caduta': M[n] = Cucita(m, sk, g, fine, entra=.12, esce=.50, colpo=.30, tiene=1.70); M[n].suolo = .012
        elif n == 'morte': x = finita(sk, *(lambda W, X: (W[-1], X[-1]))(*m.campiona(sk))); M[n] = Cucita(m, sk, g, dict(b=x.bac, pl=x.piede_l, pr=x.piede_r), entra=.16, esce=0., colpo=.35, tiene=.5); M[n].suolo = .012; M[n].inizio = fine
        elif n == 'pestone_sismico': M[n] = Cucita(m, sk, g, fine, entra=.14, esce=.50, colpo=.30, tiene=.80)
    if not solo: M['morte_b'] = crolla(sk, mv.DATI, g, fine)
    return M

def fuori(q, D, lato=6.):
    """Nell'originale la corsa porta la lama di traverso davanti al petto: da noi non passa mai dall'altra parte (Daniele, 27/12). L'angolo si misura rispetto a dove guarda il personaggio, col busto già girato, e si piega dolcemente verso il suo lato."""
    X = D['spine_03'] @ q.D['spine_03'].T; b, w = q.lama_r; v = X @ b; g = math.degrees(math.atan2(-v[0], -v[1])); G = X.T @ rz(math.radians(g - (lato + 8 * math.log1p(math.exp((g - lato) / 8))))) @ X
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); p.D['hand_r'] = G @ q.D['hand_r']; p.lama_r = (G @ b, G @ w); return p
def porta(m, fonte, lato=None):
    """Una mossa di gambe già pronta (camminata, corsa, fermata) con le braccia dell'animatore che porta davvero la spada. fonte(m, t) -> la posa da cui prendere le braccia."""
    prima = m.campiona; m.due = False
    def campiona(sk):
        W, X = prima(sk); v = Vero.__new__(Vero); v.due = False
        for i, D in enumerate(W):
            for n in list(D):
                if n.split('_')[0] in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'presa', 'upperarm', 'lowerarm'): del D[n]
            P = {'Root': sk.H('Root')}
            def testa(n):
                p = sk.o[n][0]
                if p not in P: testa(p)
                P[n] = sk.H('pelvis') + X[i] if n == 'pelvis' else P[p] + D.get(p, np.eye(3)) @ (sk.H(n) - sk.H(p)); return P[n]
            sk.D, sk.P = D, P; info = {}; q = fonte(m, i / m.fps); v._braccia(sk, q if lato is None else fuori(q, D, lato), D, P, info, testa); m.info[i].update({k: x for k, x in info.items() if k not in 'bf'})
            for n in sk.ordine:
                if n not in D: D[n] = D[sk.o[n][0]]
        return W, X
    m.campiona = campiona; return m
def misto(a, b):
    """la destra di a, la sinistra di b"""
    q = Posa(); q.__dict__.update(a.__dict__); q.D = dict(a.D); X = a.D['spine_03'] @ b.D['spine_03'].T
    for k in ('clavicle_l', 'upperarm_l', 'hand_l'): q.D[k] = X @ b.D[k]
    q.braccio_l = tuple(X @ x for x in b.braccio_l); q.lama_l = tuple(X @ x for x in b.lama_l); return q
def dondola(q, e, prima, mancina=22., destra=11., alza=13., ferma=None):
    """Al passo le braccia pendolano contro le gambe: la sinistra libera di più, la destra meno perché regge il ferro. L'avambraccio arriva in ritardo e la lama resta quasi ferma, un poco più alta: è il suo peso. e: da -1 (sinistro avanti) a 1; prima: lo stesso un momento fa"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); S3 = q.D['spine_03']
    for l, k in (('r', destra), ('l', -mancina)):
        a, b = rx(math.radians(k * e)), rx(math.radians(k * e * .55 + k * prima * .75)); u, v, _ = getattr(q, 'braccio_' + l); u, v = a @ u, b @ v; d = norm(u + v * .9); w = u - d * (u @ d); setattr(p, 'braccio_' + l, (u, v, w * .3 if np.linalg.norm(w) > .02 else getattr(q, 'braccio_' + l)[2])); p.D['upperarm_' + l] = a @ q.D['upperarm_' + l]
        c = rx(math.radians(k * prima * .30 - alza)) if l == 'r' else b; p.D['hand_' + l] = c @ q.D['hand_' + l]; setattr(p, 'lama_' + l, tuple(c @ x for x in getattr(q, 'lama_' + l)))
        if l == 'r' and ferma is not None: b0, f0 = p.lama_r; T = terna(b0, norm(perp(f0, b0))); c = mescola(T, c @ S3 @ ferma, .5) @ T.T; p.D['hand_r'] = c @ p.D['hand_r']; p.lama_r = (c @ b0, c @ f0)      # il polso compensa: la punta non va a spasso di lato
    return p
FERME = dict(ruota_tempesta=[(.97, 1.16, 1.03)], pestone_sismico=[(.47, .94, .66)], lama_ardente=[(.61, .84, .69)], pelle_bronzo=[(.52, .80, .64)], urlo_guerra=[(.36, .56, .46), (.57, .82, .66)], spirito_indomito=[(.71, .90, .79)], furia=[(.585, .80, .69)])
def scorre(m, tratti=None):
    """Le abilità scritte a mano restavano ferme in posa dopo il colpo, come statue: la posa dura meno e il ritorno in guardia prende il tempo che avanza. Prima della posa non cambia niente, quindi il colpo cade dove deve."""
    for da, a, na in FERME.get(m.nome, ()) if tratti is None else tratti:
        u = m.tot / m.durata; f = lambda x: float(np.interp(x, [-9, da, a, u, u + 9], [-9, da, na, u, u + 9]))
        for k, (T, Y) in m.can.items(): T[:] = [f(t / m.durata) * m.durata for t in T]
        for l in 'lr':
            for p in (m.piedi.get(l) or [None])[1:]: p.a, p.b = f(p.a), f(p.b)
        m.eventi = [(round(f(t), 4), n) for t, n in m.eventi]
    return m
def al_fianco(q, e, prima, c, in_fuori=(50, 27), alzo_=(16, -27), taglio=-.25):
    """Il Guerriero con la spada (30/12). Al passo il braccio pende davvero: la mano dondola di venticinque centimetri dalla spalla, il gomito è appena piegato e la lama guarda avanti e in basso, fuori dalla gamba; prima il pugno stava fermo all'anca e il ferro dritto davanti come una canna da pesca.
    In corsa il braccio pompa come prima ma il polso tiene il ferro: la punta resta davanti e in alto e arriva in ritardo, invece di frustare dall'orizzontale al cielo come se fosse incollata all'avambraccio. e: da -1 (sinistro avanti, braccio destro avanti) a 1; prima: lo stesso un momento fa. in_fuori, alzo_: gradi della lama in corsa e al passo; taglio: quanto il filo guarda in fuori, invece che a terra, al passo"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); r = np.radians; verso = lambda fuori_, alzo: V(-math.sin(r(fuori_)) * math.cos(r(alzo)), -math.cos(r(fuori_)) * math.cos(r(alzo)), math.sin(r(alzo)))
    b, f = q.lama_r; tardi = float(np.clip((prima - .848 * e) / .53, -1, 1))      # il ferro arriva un quarto di passo dopo il braccio
    if c == 'Sprint':
        t = verso(in_fuori[0] + 5 * tardi, alzo_[0] - 5 * e - 9 * tardi); a = math.degrees(math.acos(float(np.clip(norm(b) @ t, -1, 1)))); G = gira_verso(b, t, 54 * math.tanh(a / 54) / max(a, 1e-3)); p.D['hand_r'] = G @ q.D['hand_r']; p.lama_r = (G @ b, G @ f); return p
    S3 = q.D['spine_03']; k = 7.; u, v = S3 @ mv_rx(k * e + 3) @ norm(V(-.17, .03, -.98)), S3 @ mv_rx(k * (.45 * e + .75 * prima) - 13) @ norm(V(-.13, -.16, -.98)); a, w, _ = q.braccio_r; d = norm(u + v * .9); x = u - d * (u @ d)
    p.D['upperarm_r'] = gira_verso(a, u, 1) @ q.D['upperarm_r']; p.braccio_r = (u, v, x * .3)
    t = verso(in_fuori[1] + 4 * tardi, alzo_[1] - 3 * e - 8 * tardi); g = norm(perp(V(taglio, -.30, -1), t)); G = terna(t, g) @ terna(norm(b), norm(perp(f, b))).T; p.D['hand_r'] = G @ q.D['hand_r']; p.lama_r = (t, g); return p
def mv_rx(g): return rx(math.radians(g))
def sciolto(q, e, prima, l='r', fuori=50, alzo=10, segue=(7, 5, 12), tiene=54):
    """Il polso di chi porta un ferro leggero (30/12, dodicesimo giro): la mano pompa, ma la lama resta quasi dov'è nel mondo e arriva un quarto di passo dopo, invece di girare incollata all'avambraccio. l: quale mano;
    fuori, alzo: gradi della lama verso il suo lato e sopra l'orizzonte; segue: gradi di ritardo di lato, di oscillazione e di ritardo in altezza; tiene: quanto il polso può piegarsi per tenerla lì"""
    k = 1 if l == 'r' else -1; e, prima = k * e, k * prima; tardi = float(np.clip((prima - .848 * e) / .53, -1, 1)); r = np.radians; a_, z = r(fuori + segue[0] * tardi), r(alzo - segue[1] * e - segue[2] * tardi); t = V(-k * math.sin(a_) * math.cos(z), -math.cos(a_) * math.cos(z), math.sin(z))
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); b, f = getattr(q, 'lama_' + l); a = math.degrees(math.acos(float(np.clip(norm(b) @ t, -1, 1)))); G = gira_verso(b, t, tiene * math.tanh(a / tiene) / max(a, 1e-3)); p.D['hand_' + l] = G @ q.D['hand_' + l]; setattr(p, 'lama_' + l, (G @ b, G @ f)); return p
def braccio(q, k, u, v, ferro=None, filo=(-.25, -.30, -1)):
    """mette un braccio dove si vuole, nello spazio del petto: u il verso dell'omero, v dell'avambraccio, ferro della lama, filo dove guarda il taglio"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); S = q.D['spine_03']; u, v = S @ norm(V(*u)), S @ norm(V(*v)); a, b, _ = getattr(q, 'braccio_' + k); d = norm(u + v * .9); setattr(p, 'braccio_' + k, (u, v, (u - d * (u @ d)) * .3)); p.D['upperarm_' + k] = gira_verso(a, u, 1) @ q.D['upperarm_' + k]
    if ferro is None: G = gira_verso(b, v, 1); setattr(p, 'lama_' + k, tuple(G @ x for x in getattr(q, 'lama_' + k)))
    else: t = S @ norm(V(*ferro)); g = norm(perp(S @ V(*filo), t)); l, f = getattr(q, 'lama_' + k); G = terna(t, g) @ terna(norm(l), norm(perp(f, l))).T; setattr(p, 'lama_' + k, (t, g))
    p.D['hand_' + k] = G @ q.D['hand_' + k]; return p
def in_piedi(q):
    """Il Guerriero a riposo come nella tavola di Daniele (31/12): braccia sciolte appena staccate dai fianchi, la spada bassa in diagonale fuori dal fianco destro. Di spalle si vede tutta."""
    return braccio(braccio(q, 'r', (-.30, .10, -.95), (-.20, -.26, -.94), (-.72, -.42, -.55), (-.1, .3, -.9)), 'l', (.27, .12, -.95), (.12, -.26, -.95))
def gesto(q, u):
    """Una volta per giro, col peso sull'altra gamba: scioglie la spalla della spada, il ferro dondola avanti e torna, la mano libera si chiude. La lama resta sempre bassa, fuori dal fianco: alzata a gomito piegato non era riposo (31/12)."""
    a, b = finestra(u, .33, .42, .46, .58), finestra(u, .40, .50, .54, .68); return muovi(muovi(q, 'r', (-7 * a + 3 * b, 3 * a), (-5 * a, 0), (-5 * a + 4 * b, 4 * b)), 'l', (-5 * b, 4 * b), (-16 * b, 0))
def frenando(q, t, corsa):
    """le braccia del Guerriero che si ferma: il pugno libero cade subito lungo il fianco (vedi presto), il ferro pesa: scende e torna per ultimo"""
    k = 1. if corsa else .45; a, b = finestra(t, .02, .13, .19, .46) * k, finestra(t, .16, .31, .36, .64) * k; return muovi(muovi(q, 'l', (3 * a, 7 * a), (6 * a, 0)), 'r', (-5 * a, 7 * a), (-4 * a, 0), (12 * b, 7 * b))
frenando.presto = .17      # secondi: la mano libera è giù prima che il piede si pianti (31/12)
def arto(q, y, k):
    """la stessa posa con un braccio preso da un'altra, attaccato al petto di questa"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); R = q.D['spine_03'] @ y.D['spine_03'].T
    for n in ('clavicle_', 'upperarm_', 'lowerarm_', 'hand_'):
        if n + k in y.D: p.D[n + k] = R @ y.D[n + k]
    setattr(p, 'braccio_' + k, tuple(R @ v for v in getattr(y, 'braccio_' + k))); setattr(p, 'lama_' + k, tuple(R @ v for v in getattr(y, 'lama_' + k))); return p
def finestra(u, a, b, c, d): return float(liscio(a, b, u) * (1 - liscio(c, d, u)))
def muovi(q, k, omero, avanti, mano=(0, 0)):
    """gira un braccio dalla spalla, dal gomito e dal polso: (gradi in avanti e in su se negativi, gradi in fuori), rispetto al petto"""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); S = q.D['spine_03']; s = 1 if k == 'l' else -1; R = lambda x: S @ rz(math.radians(s * x[1])) @ rx(math.radians(x[0])) @ S.T
    B = R(omero); F = B @ R(avanti); M = F @ R(mano); u, v, w = getattr(q, 'braccio_' + k); setattr(p, 'braccio_' + k, (B @ u, F @ v, B @ w)); a, e = getattr(q, 'lama_' + k); setattr(p, 'lama_' + k, (M @ a, M @ e)); p.D['upperarm_' + k] = B @ q.D['upperarm_' + k]; p.D['hand_' + k] = M @ q.D['hand_' + k]; return p
def passi(sk, D, mosse, vezzo=None, gesto=gesto, sta=in_piedi, frena=frenando):
    """vezzo(posa, e, prima, clip): come questa classe cambia braccia e ferro al passo e in corsa; senza, è il portamento del Guerriero.
    La spada si porta come la porta chi l'ha in mano davvero: bassa e avanti al passo, il braccio che pompa nella corsa, la punta verso terra da fermi (Daniele, 27/12: \"come mantengono le spade\")."""
    vezzo = vezzo or al_fianco; f = D + A; F = Fonte(f); cache = {}
    def posa(c, t):
        n = F[c][0] / F.fps; k = (c, round((t % n) * 240)); cache[k] = cache.get(k) or leggi(sk, F, c, (t % n)); return cache[k]
    def fase(m, c):      # il passo dell'originale va a tempo col nostro
        n = F[c][0] / F.fps; u = np.arange(48) / 48; d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = np.interp(u, np.linspace(0, 1, len(d)), d); e = np.array([posa(c, x * n).piede_l[1] - posa(c, x * n).piede_r[1] for x in u]); e -= e.mean(); d = d - d.mean(); return n * int(np.argmax([(d * np.roll(e, -j)).sum() for j in range(48)])) / 48, n
    riposo = sta(misto(posa('Walk_F', .47), posa('Walk_F', .27))); M = {m.nome: m for m in mosse}; tempi = {}
    def onda(m, u):      # chi è avanti e quanto, da -1 (il sinistro) a 1
        d = np.array([x['pl'][1] - x['pr'][1] for x in m.pose]); d = d - d.mean(); return float(np.interp(u % 1, np.linspace(0, 1, len(d)), d) / np.abs(d).max())
    quieta = media([(lambda q: q.D['spine_03'].T @ terna(norm(q.lama_r[0]), norm(perp(q.lama_r[1], q.lama_r[0]))))(posa('Walk_F', x / 24 * F['Walk_F'][0] / F.fps)) for x in range(24)])
    def passo(c):
        def q(m, t):
            if m.nome not in tempi: tempi[m.nome] = fase(m, c)
            o, n = tempi[m.nome]; y = lambda j: posa(c, o + t / m.durata * n + j / 48); x = fondi(fondi(y(-1), y(1), .5), y(0), .4); x = fondi(x, posa(c, o + (t / m.durata + .5) * n), .09) if c == 'Sprint' else x; e, pr = onda(m, t / m.durata), onda(m, t / m.durata - .09); x = x if c == 'Sprint' else dondola(x, e, pr, ferma=quieta); return vezzo(x, e, pr, c) if vezzo else x
        return q
    def cala(a, b, m, t):
        q = fondi(a, b, float(liscio(0, m.durata * .8, t))); r = getattr(frena, 'presto', 0); return arto(q, fondi(a, b, float(liscio(0, r, t))), 'l') if r else q
    for n, m in M.items():
        scorre(m)
        if n.startswith('cammina'): porta(m, passo('Walk_F'))
        elif n.startswith('corre'): porta(m, passo('Sprint'), 6.)
        elif n == 'fermo': from vero_vento import vive; porta(m, lambda m, t: gesto(vive(riposo, t / m.durata, 0., .55), t / m.durata))
        elif n.startswith(('arresto', 'ferma_')):
            c = 'Sprint' if n.startswith('arresto') else 'Walk_F'; g = n.endswith('g'); si = n.split('_')[1].startswith('l'); da = posa(c, .23 if si else 0.); da = da if c == 'Sprint' else dondola(da, -.4 if si else .4, -.4 if si else .4, ferma=quieta); da = vezzo(da, -.4 if si else .4, -.4 if si else .4, c) if vezzo else da
            porta(m, lambda m, t, da=da, g=g, c=c: frena(cala(da, posa('Idle', 0) if g else riposo, m, t), t, c == 'Sprint'), 6. if c == 'Sprint' else None)
    return mosse
SOLO = [x for x in os.environ.get('SOLO', '').split(',') if x]      # per provare: solo questi colpi (con quelli da cui partono), senza rifare tutto il resto
A, U1, U2 = 'anime.json', 'ual1.json', 'ual2.json'
MANO_G, FERRO_G = (-.37, -.04, -.48), (-.53, -.71, .46)      # la mano e la lama in guardia, rispetto al petto
# in guardia la lama non sta orizzontale come una canna da pesca: la mano sale davanti all'anca, il gomito è piegato e la punta guarda il petto di chi sta davanti
# e respira: il petto si apre, la mano sale di un dito, la punta ondeggia con mezzo tempo di ritardo
# e sta fuori dal fianco destro (31/12): davanti al corpo, di spalle, non si vedeva e il Guerriero in guardia sembrava a mani vuote
PORTA_G = dict(destra=[(0, MANO_G, 1), (.12, MANO_G, 1), (.58, (-.38, -.05, -.44), 1), (1, MANO_G, 1)], lama=[(0, FERRO_G, 1), (.22, (-.55, -.71, .41), 1), (.72, (-.52, -.69, .51), 1), (1, FERRO_G, 1)])
RESPIRO = [(0, 3, 0, -2), (.27, 1.5, 1.6, -1), (.5, -.5, 0, 0), (.77, 1.5, -1.6, -1), (1, 3, 0, -2)]
def serie(sk, D):
    """I cinque colpi del Guerriero con la spada. Ogni colpo comincia dove è arrivato quello prima."""
    M = {}; f = lambda n: D + n
    G = M['guardia'] = Vero('guardia', 142 / 60, [(0, f(A), 'Idle', 0), (142 / 60, f(A), 'Idle', 142 / 60)], ciclo=True, fps=30, strada=np.zeros(1200)); G.tocco = PORTA_G; G.piega = RESPIRO; G.basso = .035; G.molla = (.020, -.016, .020); W, X = G.campiona(sk); G.finale = finita(sk, W[0], X[0]); g = G.dove(0)
    def colpo(n, d, coda, pezzi, prima=None, scia=(.25, .60), c=.40, poi=(), **k):
        if SOLO and n not in SOLO: return
        va = k.pop('continua', False); pi, fr = k.pop('piante', None), k.pop('frena', 0.); re = k.pop('regge', ()); da = k.pop('daccapo', False); co = k.pop('corto', None); vo = k.pop('volta', None); to = k.pop('tocco', None); an = k.pop('anche', None); gu = k.pop('guarda', 0.); x = M[n] = Vero(n, d, [(t * d, f(a), b, o) for t, a, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *poi], inizio=prima and M[prima].dove(M[prima].durata), fine=g, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .66), **k); x.continua = va; x.regge = re; x.daccapo = da; x.corto = co or {}; x.volta = vo or {}; x.tocco = to or {}; x.anche = an; x.guarda = gu; x.quieti = .24 if n == 'furia' else 0.; x.piante, x.frena = pi, fr; x.vera_g = G.finale; x.suolo = .035 if n in ('attacco1', 'attacco2', 'attacco3', 'attacco4', 'attacco3f', 'attacco3v', 'attacco1c') else None; x.esce_g = min(.34, coda); x.entra_g = 0. if n.startswith('attacco') or n == 'urlo_guerra' else .09; x.campiona(sk); return x
    # finito il taglio il corpo non aspetta: comincia subito il caricamento del colpo dopo, che nell'originale parte dalla stessa posa. Prima restava fermo un quarto di secondo (Daniele, 27/12: "a scatti"). La coda serve solo a chi smette
    L1, L2, L3, R, CO, CC, CH = 'SS_Main_Light_Attack_01', 'SS_Main_Light_Attack_02', 'SS_Main_Light_Attack_03', 'SS_Main_Run_Attack', 'Sword_Regular_Combo', 'SS_Main_Charge02_Charged', 'SS_Main_Charge01_Charged'
    # i primi tre colpi si guardano da dietro, dalla camera di chi gioca (29/12): tre archi che non si somigliano, e la lama esce sempre dalla sagoma.
    # uno: dall'alto a destra al basso a sinistra; due: orizzontale, largo, da sinistra a destra; tre: dal basso a destra al cielo a sinistra, e passando sopra la testa torna dove il primo comincia. Un giro sì e uno no il tre è un falcione basso e lungo.
    # mano = dal centro delle spalle, ferro = dove guarda la punta, tutto rispetto al petto. ALTO, FIANCO e TERRA sono le tre cariche, dove un colpo finisce e l'altro comincia: stesso posto, stesso petto
    ALTO, FIANCO, TERRA = ((-.48, .10, .16), (-.28, .42, .86)), ((.09, -.41, .03), (.62, .24, .75)), ((-.52, .06, -.38), (-.71, .27, -.65)); PG = (MANO_G, FERRO_G)
    PA, PF, PT = (-4, 0, 0, -6), (4, 0, -2, 6), (8, 0, -6, -6)
    def arco(da, vie, a, w=1., polso=((0, 1.), (1, 1.))): r = [(0, *da, w), *[(*x, 1.)[:4] for x in vie], (1., *a, 1.), (1.42, *PG, .7), (1.84, *PG, 1.)]; return dict(destra=[(t, m, p) for t, m, l, p in r], lama=[(t, l, p) for t, m, l, p in r], polso=[(0, 0. if not w else polso[0][1], 1), (.12 if w else .26, polso[0][1], 1), (1., polso[1][1], 1), (1.42, 0., 1), (1.84, 0., 1)])
    def busto(da, vie, a): return [(0, *da), *vie, (1., *a), (1.42, 0, 0, 0, 0), (1.84, 0, 0, 0, 0)]
    GIU = [(.24, (-.47, -.02, .22), (-.58, .06, .81)), (.31, (-.42, -.28, .20), (-.46, -.48, .75)), (.37, (-.26, -.46, .10), (-.16, -.84, .52)), (.40, (-.16, -.50, .03), (.06, -.95, .30)), (.46, (.02, -.47, -.12), (.42, -.88, -.14)), (.53, (.11, -.41, -.24), (.68, -.58, -.45)), (.62, (.14, -.38, -.28), (.82, -.26, -.51)), (.74, (.14, -.38, -.24), (.92, .02, -.38)), (.87, (.12, -.40, -.09), (.86, .18, .30))]
    BG, HG = [(.13, -9, 4, 4, -14), (.25, -6, 4, 4, -16), (.40, 9, -3, -5, 0), (.58, 10, -6, -6, 10), (.76, 6, -3, -4, 8)], [(0, 0), (.12, -3), (.25, 15), (.33, 14), (.44, 3), (.60, 0), (1.84, 0)]
    # le gambe (29/12, quarto giro), vedi passi_veri.py. Il corpo non avanza, ma i piedi sì: a ogni colpo cambia la gamba avanti. Finito il taglio chi era davanti torna indietro, e mentre la lama si ricarica l'altro si stacca, passa e
    # tocca un attimo prima del colpo dopo. Prima affondava sempre il destro e le gambe sembravano ferme da un colpo all'altro. Uno destro, due sinistro, tre destro, quattro sinistro, cinque destro. Il piede davanti guarda avanti, quello dietro si apre
    LX, RX, AV, IN = .22, -.21, .62, -.10; LG = .13; GL, GR = -24, -38      # posto davanti e dietro; quanto gira il sinistro quando va davanti e il destro quando resta dietro
    via = lambda l, d, m=.55: {l: (m, m + .32, LX + LG if l == 'l' else RX - LG, IN, GR if l == 'r' else 0)}[l]      # chi era davanti torna dietro
    P1 = dict(stringe=.05, r=[(.08, .36, RX, AV, 0), via('r', .5)], l=[(.87, 1.36, LX, AV, GL)], bacino=[(.14, .08, -.04, -.115), (.27, .05, .10, -.145), (.40, -.05, .31, -.155), (.50, -.08, .35, -.175), (.62, -.04, .29, -.160), (.78, .0, .15, -.150), (1., -.05, .08, -.150)])
    P1C = P1
    P2 = dict(stringe=.05, l=[(-.13, .36, LX, AV, GL), via('l', .56)], r=[(.87, 1.408, RX, AV, 0)], bacino=[(.12, -.06, .12, -.125), (.24, -.01, .20, -.095), (.34, .04, .31, -.150), (.44, .08, .41, -.235), (.54, .09, .43, -.260), (.66, .06, .36, -.215), (.82, .01, .20, -.150), (1., .04, .06, -.125)])
    A3 = dict(stringe=.05, r=[(-.108, .34, RX, AV + .04, 0), via('r', .6)], l=[(.87, 1.331, LX, AV, GL)])
    P3 = dict(**A3, bacino=[(.12, .08, .11, -.140), (.24, .06, .18, -.085), (.33, .01, .26, -.095), (.42, -.05, .34, -.170), (.52, -.09, .39, -.245), (.64, -.07, .35, -.240), (.80, .0, .18, -.190), (1., -.05, .08, -.160)])
    TR = dict(stringe=.05, r=[(-.108, .34, RX, AV + .06, 0), (.62, .94, RX, .26, 0)])      # chi ha tre colpi ricomincia dal primo, che affonda ancora col destro: il destro si raccoglie a mezza strada e riparte
    P3F = dict(**TR, bacino=[(.12, .07, .12, -.170), (.23, .04, .22, -.205), (.32, -.01, .28, -.200), (.41, -.06, .35, -.150), (.51, -.08, .38, -.110), (.63, -.05, .34, -.120), (.80, .04, .18, -.150), (1., .06, .10, -.150)])
    P3V = dict(**TR, bacino=[(.12, .07, .12, -.160), (.23, .04, .22, -.180), (.32, -.01, .28, -.190), (.41, -.06, .37, -.215), (.51, -.08, .41, -.235), (.63, -.05, .37, -.205), (.80, .04, .18, -.165), (1., .06, .10, -.150)])
    P1C = dict(P1, r=[(.05, .36, RX, AV, 0), via('r', .5)], bacino=[(.14, .08, .06, -.150), (.27, .04, .15, -.160), *P1['bacino'][2:]])
    P4 = dict(stringe=.05, l=[(-.118, .35, LX, AV, GL), via('l', .55)], r=[(.87, 1.497, RX, .74, 0)], bacino=[(.13, -.06, .12, -.180), (.27, .01, .22, -.185), (.40, .06, .30, -.090), (.52, .08, .34, .005), (.74, .03, .24, .010), (.86, .0, .13, -.090), (1., .06, .08, -.140)])
    P5 = dict(stringe=.05, r=[(-.089, .43, RX, .74, 0)], l=[(.68, .98, LX, -.06, 0)], bacino=[(.12, .07, .10, -.140), (.24, .06, .18, -.120), (.35, .0, .28, -.130), (.45, -.05, .42, -.200), (.54, -.08, .48, -.245), (.68, -.07, .46, -.220), (.84, -.05, .40, -.170), (1., -.02, .33, -.140)])
    # la mano vuota sta aperta dalla parte opposta alla lama, il braccio quasi disteso: fa da contrappeso. Prima si chiudeva ad artiglio dietro la spalla
    def libera(prima, taglia, dopo, w0=0., c=.40, z=1.84): k = c / .40; return dict(sinistra=[(0, prima, w0), (.16 * k, RACCOLTA, .85), (.27 * k, RACCOLTA, .9), (.42 * k, taglia, 1), (.60 * k, taglia, 1), (.84, dopo, .9), (1., dopo, .8), (1.42, dopo, 0), (z, dopo, 0)], gomito=[(0, (.45, .55, -.70), w0), (.14, (.45, .55, -.70), .8), (1., (.45, .55, -.70), .8), (1.42, (.45, .55, -.70), 0), (z, (.45, .55, -.70), 0)])
    RACCOLTA = (.40, -.40, -.16)      # caricando la mano viene davanti al petto, tagliando si apre: prima restava ferma di lato
    LARGA, BASSA = (.685, -.02, -.29), (.565, -.187, -.40)
    colpo('attacco1', .50, .42, [(0, A, L1, .16), (.20, A, L1, .33), (.40, A, L1, .465), (.58, A, L1, .575), (.75, A, L2, .070), (1., A, L2, .26), (1.20, A, L1, .88), (1.84, A, L1, 1.066)], passo=.18, sfuma_s=.17, piante=P1, frena=6., continua=True, regge=[(.62, 1.05, 'r')],
        tocco={**arco(((-.45, .0, -.2), (-.10, -.70, .70)), [(.14, (-.45, .02, .0), (-.38, -.38, .84), .55), (.245, (-.48, .03, .20), (-.55, .03, .83)), *GIU[1:]], FIANCO, 0.), **libera(BASSA, LARGA, BASSA, 0.0)}, piega=busto((0, 0, 0, 0), BG, PF), anche=HG, guarda=.8)
    colpo('attacco2', .50, .42, [(0, A, L2, .26), (.20, A, L2, .37), (.40, A, L2, .475), (.58, A, L2, .59), (.75, A, L3, .070), (1., A, L3, .29), (1.20, A, L2, .88), (1.84, A, L2, 1.066)], 'attacco1', passo=.26, sfuma_s=.17, piante=P2, frena=5., continua=True, regge=[(0, .20, 'r'), (.62, 1.05, 'l')],
        tocco={**arco(FIANCO, [(.13, (.09, -.42, .05), (.66, .30, .69)), (.23, (.03, -.45, .04), (.74, .10, .67)), (.32, (-.20, -.49, -.02), (.70, -.70, .05)), (.40, (-.42, -.46, -.02), (-.05, -1, .05)), (.48, (-.64, -.27, -.02), (-.80, -.60, .04)), (.57, (-.73, -.07, -.04), (-.88, .47, .06)), (.72, (-.71, .02, -.10), (-.60, .80, .05)), (.87, (-.62, .06, -.26), (-.62, .74, -.28))], TERRA), **libera(BASSA, LARGA, BASSA, 0.8)},
        piega=busto(PF, [(.13, 2, -4, 0, 13), (.25, 4, -4, -2, 14), (.40, 8, 3, -4, -2), (.58, 4, 7, -2, -12), (.76, 4, 4, -2, -9)], PT), anche=[(0, 0), (.12, 3), (.25, -15), (.33, -14), (.44, -3), (.60, 0), (1.84, 0)], guarda=.8)
    # il terzo finisce col braccio disteso fuori a sinistra e il petto girato dietro alla lama: prima si chiudeva basso davanti al corpo, come il primo
    colpo('attacco3', .60, .42, [(0, A, L3, .29), (.20, A, L3, .39), (.40, A, L3, .515), (.56, A, L3, .605), (.73, A, CC, .10), (1., A, CC, .27), (1.20, A, L3, .92), (1.70, A, L3, 1.116)], 'attacco2', passo=.30, sfuma_s=.18, polso=20, piante=P3, frena=0., continua=True, regge=[(0, .20, 'l'), (.60, .78, 'r')],
        # tredicesimo giro (revisore: "pare girata di solo polso, e da 1,48 è quasi ferma"): gomito e mano salgono sopra la spalla, il bacino scende col taglio, il petto si chiude sulla lama e il ferro non si ferma mai fino alla carica del quarto
        tocco=dict(destra=[(0, TERRA[0], 1), (.12, (-.62, -.04, .02), .8), (.24, (-.52, .04, .34), 1), (.31, (-.40, -.10, .42), 1), (.37, (-.26, -.34, .38), 1), (.42, (-.06, -.50, .26), 1), (.47, (.12, -.52, .06), 1), (.53, (.25, -.47, -.14), 1), (.61, (.33, -.40, -.27), 1), (.71, (.34, -.34, -.34), 1), (.82, (.29, -.34, -.36), .8), (1., (.22, -.36, -.30), 0), (1.42, PG[0], .5), (1.84, PG[0], 1)], lama=[(0, TERRA[1], 1), (.11, (-.86, .22, .02), .9), (.24, (-.62, .34, .70), 1), (.31, (-.46, .30, .84), 1), (.37, (-.30, .06, .95), 1), (.42, (.14, -.14, .98), 1), (.47, (.58, -.40, .70), 1), (.53, (.86, -.48, .26), 1), (.61, (.88, -.48, -.10), 1), (.71, (.84, -.44, -.36), 1), (.82, (.78, -.22, -.60), .8), (1., (.60, -.10, -.60), 0), (1.42, PG[1], .5), (1.84, PG[1], 1)], polso=[(0, 1., 1), (.24, .4, 1), (.42, 0., 1), (1.84, 0., 1)], **libera(BASSA, LARGA, BASSA, .8)), piega=[(0, *PT), (.14, -2, 0, 0, -12), (.27, -9, 0, 3, -14), (.40, 0, 0, 0, 0), (.53, 12, 0, -5, 22), (.68, 13, 0, -5, 27), (.84, 7, 0, -2, 14), (1., 0, 0, 0, 0), (1.84, 0, 0, 0, 0)], anche=HG, guarda=.8)
    # il quarto non è più il secondo rifatto: si raccoglie basso con la lama al fianco sinistro e sale di rovescio con tutto il corpo, fino al cielo; di lì la lama ricade dietro la spalla destra. Prima restava tesa di lato, e di fianco spariva dietro il corpo
    CADE = ((-.43, .15, .28), (-.50, .62, .60))      # la quinta carica: la lama cade dietro la spalla fin sotto la spalla, tocca il fondo e risale subito, mentre bacino e petto girano; prima restava in alto quasi ferma tre decimi
    def quarto(): a = libera(BASSA, LARGA, BASSA, .8); a.update(destra=[(0, ALTO[0], 0), (.40, (-.30, -.40, .30), 0), (.54, (-.22, -.14, .56), 1), (.71, (-.21, -.06, .58), 1), (.88, (-.37, .13, .36), 1), (1., CADE[0], 1), (1.42, PG[0], .7), (1.84, PG[0], 1)], lama=[(0, (.25, -.80, .55), 0), (.20, (.25, -.80, .55), 0), (.32, (.25, -.80, .55), .75), (.45, (.0, -.60, .80), 0), (.54, (-.46, -.16, .87), 1), (.64, (-.68, .20, .70), 1), (.76, (-.64, .46, .61), 1), (.90, (-.50, .82, .14), 1), (1., CADE[1], 1), (1.42, PG[1], .7), (1.84, PG[1], 1)], polso=[(0, 0., 1), (.54, 0., 1), (.72, 1., 1), (1., 1., 1), (1.42, 0., 1), (1.84, 0., 1)]); return a
    colpo('attacco4', .55, .46, [(0, A, CC, .27), (.20, A, CC, .345), (.40, A, CC, .452), (.58, A, CC, .545), (.72, A, L1, .15), (1., A, L1, .27), (1.30, A, CC, .86), (1.84, A, CC, 1.12)], 'attacco3', tiene=.75, passo=.5, sfuma_s=.16, sfumi={1: .20}, piante=P4, frena=0., continua=True, tocco=quarto(), piega=[(0, 0, 0, 0, 0), (.52, 0, 0, 0, 0), (.74, -6, 0, 4, 4), (1., *PA), (1.42, 0, 0, 0, 0), (1.84, 0, 0, 0, 0)])
    # a chi ha solo tre colpi in sequenza il terzo non prepara il quarto: riporta la spada dove il primo la carica, e il primo riparte da lì. Prima le mani tornavano indietro in due fotogrammi, a novanta all'ora (Daniele, 27/12: "a scatti")
    colpo('attacco3f', .60, .42, [(0, A, L3, .29), (.20, A, L3, .39), (.40, A, L3, .515), (.56, A, L3, .605), (.62, A, L1, .12), (1., A, L1, .27), (1.20, A, L3, .92), (1.70, A, L3, 1.116)], 'attacco2', passo=.30, sfuma_s=.18, sfumi={1: .26}, polso=20, piante=P3F, frena=0., continua=True, regge=[(0, .20, 'l'), (.60, .78, 'r')],
        tocco={**arco(TERRA, [(.13, (-.50, .11, -.42), (-.76, .28, -.58)), (.24, (-.46, -.12, -.46), (-.68, -.05, -.73)), (.32, (-.38, -.36, -.36), (-.45, -.68, -.58)), (.40, (-.22, -.50, -.10), (.10, -.98, .10)), (.48, (-.02, -.44, .16), (.60, -.52, .60)), (.58, (.05, -.32, .30), (.72, .05, .69)), (.70, (-.02, -.25, .34), (.52, .36, .77)), (.82, (-.26, -.10, .36), (-.05, .52, .85)), (.92, (-.42, .05, .26), (-.36, .26, .89))], ALTO), **libera(BASSA, LARGA, BASSA, 0.8)},
        piega=busto(PT, [(.13, 16, 5, -12, -13), (.25, 16, 4, -12, -14), (.40, 4, 0, -2, 0), (.58, -10, -4, 6, 11), (.76, -9, 0, 5, 3)], PA), anche=HG, guarda=.8)
    # chi ha tre colpi li ripete per ore: un giro sì e uno no la chiusura è un'altra, un falcione lungo con tutta la gamba distesa dietro
    colpo('attacco3v', .60, .42, [(0, A, L3, .29), (.09, A, CH, .315), (.20, A, CH, .365), (.40, A, CH, .445), (.56, A, CH, .535), (.66, A, L1, .12), (1., A, L1, .27), (1.20, A, CH, .86), (1.70, A, CH, .98)], 'attacco2', passo=.30, sfuma_s=.16, sfumi={2: .26}, polso=20, piante=P3V, frena=5., continua=True, regge=[(0, .16, 'l')],
        tocco={**arco(TERRA, [(.12, (-.52, .12, -.30), (-.86, .24, -.34)), (.24, (-.55, -.10, -.24), (-.97, .05, -.16)), (.32, (-.50, -.38, -.18), (-.85, -.52, -.06)), (.40, (-.30, -.50, -.14), (-.25, -.96, .02)), (.48, (-.08, -.45, -.12), (.55, -.82, .06)), (.58, (.05, -.33, -.12), (.95, -.25, .15)), (.70, (.02, -.29, .06), (.72, -.10, .68)), (.82, (-.22, -.18, .30), (.10, .32, .94)), (.92, (-.42, .02, .24), (-.36, .22, .90))], ALTO), **libera(BASSA, LARGA, BASSA, 0.8)},
        piega=busto(PT, [(.13, 10, 4, -8, -8), (.25, 12, 4, -8, -8), (.40, 12, -2, -8, 0), (.58, 10, -4, -6, 4), (.76, 0, 0, 0, 0)], PA), anche=[(0, 0), (.10, -3), (.22, 14), (.32, 13), (.44, 3), (.60, 0), (1.84, 0)], guarda=.8)
    colpo('attacco1c', .50, .42, [(0, A, L1, .27), (.20, A, L1, .365), (.40, A, L1, .465), (.58, A, L1, .575), (.75, A, L2, .070), (1., A, L2, .26), (1.20, A, L1, .88), (1.84, A, L1, 1.066)], 'attacco3f', passo=.18, sfuma_s=.17, piante=P1C, frena=6., continua=True, regge=[(.62, 1.05, 'r')],
        tocco={**arco(ALTO, [(.13, (-.50, .13, .20), (-.55, .16, .82)), *GIU], FIANCO), **libera(BASSA, LARGA, BASSA, 0.8)}, piega=busto(PA, BG, PF), anche=HG, guarda=.8)
    # il quinto chiude: la lama cade dietro la schiena, il corpo si inarca, il piede passa e tutto il peso scende dritto davanti fino a terra. Prima la mano faceva un mulinello a più di cento all'ora
    colpo('attacco5', .80, .70, [(0, A, L1, .27), (.14, A, L1, .315), (.30, U2, CO, 1.45), (.45, U2, CO, 1.60), (.53, U2, CO, 1.72), (.68, U2, CO, 1.99), (1.02, U2, CO, 2.24), (1.40, U2, CO, 2.50), (1.875, U2, CO, 2.95)], 'attacco4', c=.45, scia=(.34, .56), sfuma_s=.26, polso=16, piante=P5, frena=4., guarda=.6,
        tocco={**arco(CADE, [(.12, (-.39, .12, .34), (-.42, .58, .69)), (.23, (-.30, .05, .42), (-.22, .56, .80)), (.32, (-.20, -.14, .48), (-.08, .30, .95)), (.39, (-.14, -.40, .34), (-.02, -.50, .87)), (.45, (-.08, -.54, .04), (.04, -.97, .24)), (.51, (-.06, -.54, -.10), (.08, -.95, .30)), (.60, (-.04, -.52, -.16), (.12, -.88, .40)), (.74, (-.06, -.50, -.16), (.10, -.84, .53)), (.88, (-.22, -.40, -.08), (-.16, -.58, .80))], ((-.36, -.24, .02), (-.38, -.22, .90))), **libera(BASSA, LARGA, BASSA, .8, .45, 1.875)}, piega=busto(PA, [(.10, -10, 0, 7, -14), (.24, -14, 0, 4, -10), (.38, -4, 0, 0, 0), (.46, 8, 0, 0, 0), (.60, 10, 0, 0, 0), (.80, 6, 0, 0, 0)], (2, 0, 0, -4)))
    # le abilità: stessi animatori, tempi nostri. Dopo il colpo il corpo non si ferma mai in posa: la spada finisce la corsa e torna in guardia (Daniele, 27/12: "non è morbido")
    R, C1, C2, RC, DA = 'SS_Main_Run_Attack', 'SS_Main_Charge01_Heavy', 'SS_Main_Charge02_Heavy', 'Sword_Regular_C', 'Sword_Dash_RM'
    colpo('colpo_spaccaguardia', .95, .45, [(0, A, 'SS_Main_Charge01_Start', .06), (.17, A, 'SS_Main_Charge01_Start', .34), (.20, A, C1, .40), (.316, A, C1, .53), (.45, A, C1, .63), (.75, A, C1, .84), (1.05, A, C1, 1.0), (1.47, A, C1, 1.08)], c=.316, scia=(.22, .46), sfuma_s=.08, tiene=.70, alto=.9)
    colpo('affondo_ruggente', 1.0, .45, [(0, U2, DA, .02), (.08, U2, DA, .11), (.20, U2, DA, .24), (.35, U2, DA, .385), (.47, U2, DA, .50), (.52, A, C2, .30), (.62, A, C2, .44), (.70, A, C2, .53), (.82, A, C2, .66), (1.05, A, C2, .90), (1.45, A, C2, 1.33)], c=.35, scia=(.24, .46), poi=[(.60, 'scia_inizio'), (.70, 'colpo'), (.80, 'scia_fine')], tiene=.92, alto=.9, posto=.62, centro=(0, -.25))
    colpo('carica_leone', .75, .60, [(0, A, 'Idle', 0), (.08, A, 'Sprint', .0), (.50, A, 'Sprint', .42), (.55, A, R, .33), (.64, A, R, .42), (.72, A, R, .50), (.84, A, R, .60), (1.10, A, R, .76), (1.77, A, R, .98)], c=.72, scia=(.60, .98), sfuma_s=.10, tiene=.98, alto=.9)
    colpo('fendente_sole', 1.15, .55, [(0, A, 'Idle', 0), (.09, U2, RC, .16), (.22, U2, RC, .30), (.38, U2, RC, .50), (.455, U2, RC, .60), (.522, U2, RC, .688), (.62, U2, RC, .82), (.70, U2, RC, 1.08), (.86, U2, RC, 1.26), (1.08, U2, RC, 1.48), (1.478, U2, RC, 1.95)], c=.522, scia=(.40, .62), sfuma_s=.16, tiene=.80, alto=1., salto=(.18 * 1.15, .515 * 1.15, .85), posto=.53 * 1.15, centro=(0, -.12))
    # il grido: si chiude con le braccia sul petto e si spalanca; il bronzo: si raccoglie largo e chiude le braccia davanti nell'istante in cui il metallo si salda (28/12, prima erano pose nostre)
    G2, D3 = 'SS_DW_Charge02_Charged', 'SS_DW_Light_Attack_03'
    colpo('urlo_guerra', 1.0, .50, [(0, A, G2, .10), (.12, A, G2, .30), (.21, A, G2, .47), (.305, A, G2, .60), (.42, A, G2, .68), (.62, A, G2, .80), (.85, A, G2, .97), (1.5, A, G2, 1.33)], c=.305, scia=None, poi=[(.30, 'passo')], sfuma_s=.14, tiene=.95, alto=.9, posto=.8, centro=(0, -.10))
    colpo('pelle_bronzo', 1.0, .50, [(0, A, D3, .06), (.20, A, D3, .20), (.40, A, D3, .38), (.52, A, D3, .55), (.62, A, D3, .66), (.80, A, D3, .80), (1.05, A, D3, .95), (1.5, A, D3, 1.12)], c=.52, scia=None, poi=[(.515, 'passo')], sfuma_s=.14, tiene=.95, alto=.9, posto=.8, centro=(0, -.10))
    # le ultime cinque scritte a mano, rifatte da mosse di un animatore (29/12). La ruota: due giri interi sul piede destro, la lama passa bassa e poi alta; la gamba sinistra si raccoglie, spinge e si pianta larga per fermare tutto
    RU, DR, CC, SB, I = 'Sword_Regular_C', 'SS_DW_Run_Attack', 'SS_Main_Charge02_Charged', 'Sword_Block', 'Idle'
    colpo('ruota_tempesta', 1.15, .46, [(0, A, I, 0), (.07, U2, RU, .0), (.14, U2, RU, .06), (.20, U2, RU, .16), (.27, U2, RU, .27), (.37, U2, RU, .47), (.40, U2, RU, .17), (.54, U2, RU, .33), (.62, U2, RU, .47), (.65, U2, RU, .20), (.81, U2, RU, .46), (.90, U2, RU, .61), (.98, U2, RU, .72), (1.10, U2, RU, .98), (1.4, U2, RU, 1.62)], c=.27, scia=(.16, .96), poi=[(.54, 'colpo'), (.81, 'colpo')], sfuma_s=.10, tiene=.98, alto=1., daccapo=True, continua=True, corto={1: .5, 2: .9, 3: .4}, volta={2: 180, 3: 360})
    colpo('furia', 1.40, .36, [(0, A, I, 0), (.06, A, DR, .05), (.16, A, DR, .14), (.30, A, DR, .22), (.50, A, DR, .36), (.585, A, DR, .50), (.68, A, DR, .59), (.90, A, DR, .70), (1.257, A, DR, .96)], c=.585, scia=None, poi=[(.585, 'passo')], sfuma_s=.12, tiene=.80, alto=1., posto=1.1, centro=(0, -.10),
        piega=[(0, 0, 0, 0, 0), (.14, 6, 0, 6, 0), (.48, 14, 0, 16, 0), (.60, -26, 0, -40, 22), (.70, -36, 0, -58, 34), (.84, -33, 0, -54, 36), (1.05, -4, 0, -6, 8), (1.257, 0, 0, 0, 0)],
        tocco=dict(destra=[(0, (-.5, -.2, 0), 0), (.50, (-.5, -.2, 0), 0), (.59, (-.60, -.10, .02), 1), (.70, (-.64, .02, .12), 1), (.82, (-.62, .0, .06), 1), (1.02, (-.5, -.2, -.3), 0), (1.257, (-.5, -.2, -.3), 0)], sinistra=[(0, (.5, -.2, 0), 0), (.50, (.5, -.2, 0), 0), (.59, (.62, -.12, -.12), 1), (.70, (.60, .06, -.10), 1), (.84, (.59, .10, -.16), 1), (1.02, (.4, -.2, -.3), 0), (1.257, (.4, -.2, -.3), 0)],
            lama=[(0, (-.8, -.3, .5), 0), (.52, (-.8, -.3, .5), 0), (.61, (-.75, -.35, .55), 1), (.72, (-.62, .05, .78), 1), (.82, (-.66, -.05, .75), 1), (1.02, (-.5, -.6, .3), 0), (1.257, (-.5, -.6, .3), 0)]))
    colpo('spirito_indomito', 1.40, .40, [(0, A, I, 0), (.10, A, 'SS_Off_Roll_Attack', .04), (.44, A, 'SS_Off_Roll_Attack', .24), (.54, A, CC, .27), (.62, A, CC, .40), (.67, A, CC, .50), (.74, A, CC, .55), (.90, A, CC, .60), (1.06, A, CC, .80), (1.286, A, CC, 1.12)], c=.67, scia=None, poi=[(.17, 'passo'), (.665, 'passo')], sfuma_s=.22, tiene=.90, alto=1., posto=1.2, centro=(0, -.10), tocco=dict(lama=[(0, (-.1, -.3, 1), 0), (.62, (-.1, -.3, 1), 0), (.70, (-.12, .02, 1), 1), (.88, (-.12, .05, 1), 1), (1.02, (-.2, -.4, 1), 0), (1.3, (-.2, -.4, 1), 0)]))
    colpo('lama_ardente', 1.10, .36, [(0, U2, SB, .02), (.14, U2, SB, .15), (.38, U2, SB, .40), (.46, A, L2, .40), (.54, A, L2, .475), (.66, A, L2, .59), (.90, A, L2, .76), (1.327, A, L2, 1.066)], c=.36, scia=(.46, .64), sfuma_s=.14, tiene=.85, alto=.9, posto=1.0, centro=(0, -.10),
        tocco=dict(destra=[(0, (-.30, -.28, -.30), 0), (.13, (-.30, -.33, -.16), 1), (.38, (-.34, -.33, -.10), 1), (.50, (-.40, -.40, -.05), 0), (1.4, (-.40, -.40, -.05), 0)], lama=[(0, (.8, -.4, .4), 0), (.13, (.9, -.34, .22), 1), (.38, (.9, -.36, .30), 1), (.48, (.9, -.36, .30), 0), (1.4, (.9, -.36, .30), 0)], scorre=[(0, .12, 0), (.12, .12, 1), (.17, .14, 1), (.34, .62, 1), (.38, .78, .9), (.46, .95, 0), (1.4, .95, 0)]))
    # la schivata: si tuffa, rotola sulla spalla e si rialza nella corsa. Prima scivolava in ginocchio, fermo in posa, con un piede che strisciava per tre metri. La lama sta di traverso, lungo l'asse del giro: non tocca né terra né corpo
    colpo('schivata', .34, .30, [(0, A, I, 0), (.10, U1, 'Roll', .06), (.26, U1, 'Roll', .27), (.48, U1, 'Roll', .50), (.70, U1, 'Roll', .72), (.90, U1, 'Roll', .88), (1.12, U1, 'Roll', 1.0), (1.45, U1, 'Roll', 1.12), (1.88, U1, 'Roll', 1.24)], scia=None, sfuma_s=.05, tiene=.98, alto=1., passo=1.,
        tocco=dict(lama=[(0, (-.9, -.3, .1), 0), (.20, (-.93, -.30, .05), 1), (1.0, (-.93, -.30, .05), 1), (1.35, (-.6, -.7, .3), 0), (1.88, (-.6, -.7, .3), 0)])); 
    if SOLO: return M
    M['schivata'].eventi = [(.05, 'passo'), (.62, 'passo')]; M['schivata'].suolo = .03
    # il salto: prima restava otto decimi fermo in aria con l'avambraccio davanti al viso. Ora spinge, raccoglie il ginocchio, distende una gamba verso terra, atterra molleggiando; il gioco lo porta su per 0,66 secondi
    JS, JL = 'Jump_Start', 'Jump_Land'; colpo('salto', .90, .32, [(0, A, I, 0), (.05, U1, JS, .11), (.17, U1, JS, .29), (.42, U1, JS, .60), (.62, U1, JS, .92), (.72, U1, JL, .0), (.79, U1, JL, .10), (.90, U1, JL, .24), (1.10, U1, JL, .50), (1.356, U1, JL, .88)], scia=None, sfuma_s=.10, tiene=.98, alto=1.,
        tocco=dict(lama=[(0, (-.4, -.85, .3), 0), (.14, (-.50, -.82, .22), .8), (.42, (-.62, -.75, .20), 1), (.72, (-.55, -.80, .05), 1), (.95, (-.45, -.85, .25), .6), (1.356, (-.4, -.85, .3), 0)])); M['salto'].eventi = [(.02, 'passo'), (.73, 'passo')]; M['salto'].suolo = .04
    return M
