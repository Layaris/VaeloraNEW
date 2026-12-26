"""Scheletro e animazioni dei quadrupedi. Le ossa a riposo hanno assi paralleli al mondo: basta la posizione delle giunture.
Le zampe seguono i piedi con cinematica inversa e poi si cuoce tutto a 30 fotogrammi al secondo."""
import numpy as np
from forma import *

CATENA = [('bacino', None), ('lombi', 'bacino'), ('dorso', 'lombi'), ('torace', 'dorso'), ('collo1', 'torace'), ('collo2', 'collo1'), ('testa', 'collo2'), ('mandibola', 'testa'), ('orecchio', 'testa'), ('palpebra', 'testa'), ('labbro', 'testa'), ('naso', 'testa'), ('ciglio', 'testa'), ('piega', 'testa'), ('lingua1', 'mandibola'), ('lingua2', 'lingua1'),
          ('coda1', 'bacino'), ('coda2', 'coda1'), ('coda3', 'coda2'), ('coda4', 'coda3'), ('coda5', 'coda4'),
          ('scapola', 'torace'), ('omero', 'scapola'), ('avambraccio', 'omero'), ('mano', 'avambraccio'), ('ditaA', 'mano'),
          ('femore', 'bacino'), ('tibia', 'femore'), ('piede', 'tibia'), ('ditaP', 'piede')]
PARI = {'orecchio', 'palpebra', 'labbro', 'ciglio', 'piega', 'scapola', 'omero', 'avambraccio', 'mano', 'ditaA', 'femore', 'tibia', 'piede', 'ditaP'}

def ossatura(m, H):
    """[(nome, padre, posizione)] in ordine padre-figlio."""
    g = {k: np.array(v, float) for k, v in m.G.items()}; T = m.TESTA; li = T.get('lingua', [T['bocca']] * 5)
    g['mandibola'] = np.array(H((0, T['bocca'][1], T.get('perno', .005)))); g['orecchio'] = np.array(H(T.get('orecchio', (.044, .04, -.034)))); R = []
    g['palpebra'] = np.array(H(T['occhio'])); g['labbro'] = np.array(H((.004, .002, .120))); g['naso'] = np.array(H((0, .01, .128))); g['piega'] = np.array(H((.02, .01, .120))); g['ciglio'] = np.array(H(np.array(T['occhio']) + V(-.004, .018, 0))); g['lingua1'], g['lingua2'] = np.array(H(li[0])), np.array(H(li[2]))
    for n, p in CATENA:
        for s in ('_s', '_d') if n in PARI else ('',):
            R.append((n + s, None if p is None else p + (s if p in PARI else ''), g[n] * (V(-1, 1, 1) if s == '_d' else 1)))
    return R

def attorno(v, a):
    """Rotazione di a radianti attorno all'asse v."""
    v = unita(np.asarray(v, float)); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

def minima(a, b):
    a, b = unita(a), unita(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c + 1e-9)

def quat(R):
    q = np.empty(4); t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q[:] = (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + R[i, i] - R[j, j] - R[k, k]) * 2
        q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return q / np.linalg.norm(q)

BOCCA = .45   # radianti di apertura per ogni unita' della chiave 'bocca': 2 = morso spalancato, 52 gradi
class Scheletro:
    def __init__(s, m, H, D=None):
        m.SK = s; s.ossa = ossatura(m, H); s.ix = {o[0]: i for i, o in enumerate(s.ossa)}; s.p = {o[0]: o[2] for o in s.ossa}; s.padre = {o[0]: o[1] for o in s.ossa}; s.ape = m.TESTA['apertura']; s.scarto = 0.; s.K = m.TESTA['scala']; s.orecchie = m.TESTA.get('orecchie_giro', 1.); s.sporge = m.TESTA.get('piega_moto', (.0124, .0064, -.0042)); s.piante = {}; s.chiusa = m.TESTA.get('chiusa', .985); s.morso = m.TESTA.get('morso_max')   # morso_max: apertura massima (unita' di 'bocca'), raggiunta in modo morbido
        import quadrupedi as Q; D = D or Q.telaio_testa(m)[1]; s.asse_occhio, _, _ = [D(np.array([v]))[0] for v in Q.assi_occhio(m.TESTA)]; s.asse_muso = D(np.array([[0, 0, 1.]]))[0]
    def suole(s, P, W):
        """Punti della zampa vicini a terra: servono per appoggiarla a quota zero qualunque sia la sua inclinazione. P, W: rete a riposo e pesi."""
        for z in 'AP':
            d = s.p[f'dita{z}_s']; v = (P[:, 0] > 0) & (P[:, 1] < d[1] + .035) & (np.abs(P[:, 2] - d[2]) < .22) & (np.abs(P[:, 0] - d[0]) < .09); w = W[v]; dita = w[:, s.ix[f'dita{z}_s']]; s.piante[z] = (P[v] - d, dita[:, None])
    def _basso(s, z, l, Rm, Rd):
        """Quota del punto piu' basso della zampa rispetto alla giuntura delle dita."""
        if z not in s.piante: return -s.p[f'dita{z}_s'][1]
        q, w = s.piante[z]; q = q * V(1 if l == 's' else -1, 1, 1); return float(((q @ Rd.T)[:, 1] * w[:, 0] + (q @ Rm.T)[:, 1] * (1 - w[:, 0])).min())
    def posa(s, q):
        """q: gradi e metri. Restituisce posizione del bacino, rotazioni locali (quaternioni) e scorrimento delle scapole. La quota dei piedi e' l'altezza della suola da terra."""
        g = lambda k, n=3: np.array(q.get(k, (0,) * n), float); E = lambda a: Rz(a[2]) @ Ry(a[1]) @ Rx(a[0]); r = np.radians; loc = {}; W = {}; P = {}; su = np.zeros((len(s.ossa), 3))
        radice = E(r(g('rot'))); pos = s.p['bacino'] + g('pos'); c = g('coda', 2); bocca = q.get('bocca', 0.); bm = s.morso; bocca = bocca if bm is None or bocca < .7 * bm else bm * (1 - .3 * np.exp(-(bocca / bm - .7) / .3)); att = q.get('att', 0.); li = g('lingua', 4)
        for n, p, x in s.ossa:
            b = n[:-2] if n[-2:] in ('_s', '_d') else n; lato = n[-1] if n != b else ''; sg = -1 if lato == 'd' else 1; ex = V(0, 0, 0)
            if b in ('omero', 'avambraccio', 'mano', 'ditaA', 'femore', 'tibia', 'piede', 'ditaP'): continue
            if b == 'bacino': L = radice
            elif b == 'mandibola': L = Rx(bocca * BOCCA - s.ape * s.chiusa)
            elif b.startswith('coda'): i = int(b[4]); ci = q.get(n, c); L = E(r(V(ci[0] * (.5 if i == 1 else 1) + (q.get('codab', 0) if i == 1 else 0), ci[1] * (.4 + .2 * i), 0)))   # coda1..coda5: ogni osso per conto suo (l'onda di moto_bestie)
            elif b == 'orecchio': o, o1 = g('orecchie', 2), g('orecchio_' + lato); L = E(r(V(o[0] * s.orecchie + o1[0], o1[1] * sg, (o[1] + o1[2]) * sg)))   # insieme, oppure una per volta con orecchio_s e orecchio_d
            elif b == 'scapola': L = E(r(V(q.get('sc_' + lato, 0), 0, 0))); ex = V(-sg * q.get('dentro_' + lato, 0), q.get('su_' + lato, 0), 0)
            elif b == 'palpebra': L = attorno(s.asse_occhio * V(sg, 1, 1), sg * r(62 * q.get('occhi', 0.)))
            elif b == 'labbro': v = q.get('labbro', 0.); L = attorno(s.asse_muso, sg * r(.40 * v)); ex = V(sg * .00006 * v, .00054 * v, -.00012 * v) * s.K   # si alza e si arriccia
            elif b == 'naso': L = np.eye(3); ex = V(0, .0052, -.0050) * s.K * q.get('naso', 0.)   # la pelle della canna si raccoglie all'indietro
            elif b == 'piega': u_ = q.get('naso', 0.); L = np.eye(3); ex = V(sg, 1, 1) * s.sporge * s.K * u_   # le pieghe escono dalla pelle
            elif b == 'ciglio': L = attorno(s.asse_muso, -sg * r(6 * q.get('ciglio', 0.))); ex = V(-sg * .0022, -.0046, .0022) * s.K * q.get('ciglio', 0.)
            elif b.startswith('lingua'): ex = V(0, 0, q.get('fuori', 0.) * s.K * (1 if b == 'lingua1' else .5)); L = E(r(V(*(li[:2] if b == 'lingua1' else li[2:]), 0)))
            else: L = E(r(g(b)))
            su[s.ix[n]] = ex
            W[n] = L if p is None else W[p] @ L; P[n] = pos if p is None else P[p] + W[p] @ (x - s.p[p] + ex); loc[n] = L
        for sg, cat, pa in (('A', ('omero', 'avambraccio', 'mano', 'ditaA'), 'scapola'), ('P', ('femore', 'tibia', 'piede', 'ditaP'), 'bacino')):
            for l in 'sd':
                a, b, c_, d = [k + '_' + l for k in cat]; pp = pa + '_' + l if pa == 'scapola' else pa; f = g(sg + l, 5); x = s.p; f[0] *= 1 if l == 's' or att > .5 else -1
                P[a] = P[pp] + W[pp] @ (x[a] - x[pp]); Rm, Rd = Rx(r(f[3])), Rx(r(f[4]))
                if att > 0: tz = r(q.get('gira' + sg + l, 0.)); Rm = _lerp(Rm, Rz(tz) @ radice @ Rm, att); Rd = _lerp(Rd, Rz(tz) @ radice @ Rd, att)
                al = x[d] + f[:3]; al[1] = f[1] - s._basso(sg, l, Rm, Rd)
                if att > 0: # zampe che seguono il corpo (caduta): distese nel verso del ventre, ma appoggiate a terra
                    al2 = pos + radice @ (x[d] + V(0, f[1], f[2]) - x['bacino']); al2[1] = max(al2[1] * q.get('molla' + sg + l, 0.), f[0] - s._basso(sg, l, Rm, Rd)); al = al * (1 - att) + al2 * att
                v1, v2, vm = x[b] - x[a], x[c_] - x[b], x[d] - x[c_]; T = al - Rm @ vm - P[a]; l1, l2 = np.linalg.norm(v1), np.linalg.norm(v2); D = np.linalg.norm(T); lim = (l1 + l2) * .990; mor = gradino(0, .035, f[1]) * (1 - att)
                s.scarto = max(s.scarto, D - lim); u_ = (l1 + l2) * .86; v_ = (l1 + l2) * .085; D = D * (1 - mor) + (D if D < u_ else u_ + v_ * (1 - np.exp((u_ - D) / v_))) * mor; D = np.clip(D, abs(l1 - l2) * 1.05, lim)   # in aria la zampa si allunga senza mai bloccarsi dritta
                an = lambda v: np.arctan2(v[2], -v[1]); di = (an(v2) - an(v1) + np.pi) % (2 * np.pi) - np.pi
                dn = np.sign(di) * np.arccos(np.clip((D * D - l1**2 - l2**2) / (2 * l1 * l2), -1, 1)); R2 = Rx(-(dn - di))
                base = _lerp(np.eye(3), W[pp], att) if att > 0 else np.eye(3); A = minima(base @ (v1 + R2 @ v2), T) @ base; W[a] = A; W[b] = A @ R2; W[c_] = Rm; W[d] = Rd
                P[b] = P[a] + W[a] @ v1; P[c_] = P[b] + W[b] @ v2; P[d] = P[c_] + W[c_] @ vm
                for n in (a, b, c_, d): loc[n] = W[s.padre[n]].T @ W[n]
        s.P, s.W = P, W
        return pos, np.array([quat(loc[o[0]]) for o in s.ossa]), su
    def pelle(s, P, W):
        """Vertici della rete nella posa attuale."""
        R = np.stack([s.W[o[0]] for o in s.ossa]); t = np.stack([s.P[o[0]] - s.W[o[0]] @ o[2] for o in s.ossa]); return np.einsum('vb,vbj->vj', W, np.einsum('bij,vj->vbi', R, P) + t)

def _lerp(A, B, t):
    u, _, v = np.linalg.svd(A * (1 - t) + B * t); return u @ v

def chiavi(tappe, t):
    """Interpola pose a tappe [(tempo, posa)], con partenza e arrivo morbidi; una tappa eredita dalla precedente quello che non dice. Un piede che cambia posto fa un passo: si alza e ricade, non striscia."""
    P = []; prec = {}
    for ti, q in tappe: prec = {**prec, **q}; P.append((ti, prec))
    if t <= P[0][0]: return P[0][1]
    for (a, A), (b, B) in zip(P, P[1:]):
        if t <= b:
            u0 = (t - a) / (b - a); u = u0 * u0 * (3 - 2 * u0); R = {}
            for k in set(A) | set(B):
                x, y = A.get(k), B.get(k); x = np.zeros_like(np.array(y, float)) if x is None else np.array(x, float); y = np.zeros_like(x) if y is None else np.array(y, float); v = x + (y - x) * u; R[k] = float(v) if v.ndim == 0 else v
                if k in ('As', 'Ad', 'Ps', 'Pd') and x[1] == y[1] == 0 and B.get('att', 0) == 0:
                    d = np.hypot(x[0] - y[0], x[2] - y[2])
                    if d > .008: w = np.sin(np.pi * u0) ** 1.2; v[1] += min(.025 + .28 * d, .065) * w; v[3] += 34 * w; v[4] += 26 * w
            return R
    return P[-1][1]

def andatura(t, T, vel, duty, fasi, alza, seguito, gamba, base=(0., 0.), peso=.022, tallone=(-8., -16.)):
    """Posizione dei quattro piedi: in appoggio il piede arretra alla velocita' del corpo e la suola resta a quota zero, quindi non scivola. base: di quanto sono spostati avanti (davanti, dietro). alza: quanto si alzano (davanti, dietro). tallone: inclinazione del metatarso quando il piede tocca, in appoggio e in volo."""
    S = vel * duty * T; q = {}
    for k, f0 in fasi.items():
        f = (t / T - f0) % 1.; A = k[0] == 'A'; c = base[0] if A else base[1]
        if f < duty:
            u = f / duty; z = S * (.5 - u); y = 0.; m = -16 + 54 * gradino(.35, 1.05, u) if A else tallone[0] + (40 - tallone[0]) * gradino(.35, 1.05, u); d = 14 * gradino(.82, 1, u); su = np.sin(np.pi * u) ** .8
        else:
            u = (f - duty) / (1 - duty); mt = -S / duty * (1 - duty) * seguito; h = u; z = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * mt + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * mt
            y = alza[0 if A else 1] * np.sin(np.pi * u ** .85) ** 1.3; a = np.sin(np.pi * u ** .75); su = -.35 * np.sin(np.pi * u)
            m = (38 * (1 - gradino(0, .9, u)) + (-16 if A else tallone[1]) * gradino(.3, 1, u) + (62 if A else 24) * a ** 1.5); d = 14 * (1 - gradino(.1, .9, u)) + (75 if A else 34) * a
        q[k] = (0, y, z + c, m, d)
        if A: q['sc_' + k[1]] = -np.clip((z + c) / gamba, -.42, .42) * 50; q['su_' + k[1]] = peso * su * gamba   # la scapola ruota col passo e sale quando la zampa porta il peso
    return q

def animazioni(m):
    """{nome: (durata, funzione(t) -> posa, ciclica)}. k = altezza relativa al lupo."""
    k = m.G['femore'][1] / .67; s, c, pi2 = np.sin, np.cos, 2 * np.pi; A = getattr(m, 'ANDATURE', {}); vp, vc = A.get('passo', 1.25), A.get('corsa', 6.2); Tp, Tc = A.get('Tp', .76), A.get('Tc', .46)
    PIEDI = dict(As=(0, 0, .035 * k, 0, 0), Ad=(0, 0, -.045 * k, 0, 0), Ps=(0, 0, -.050 * k, 0, 0), Pd=(0, 0, .040 * k, 0, 0), sc_s=-2, sc_d=2)
    def fermo(t):
        w = pi2 * t / 4; r = s(w * 2); g = gradino(.9, 1.3, t) * (1 - gradino(2.3, 2.8, t)); o = gradino(1.0, 1.1, t) * (1 - gradino(1.2, 1.35, t)) + gradino(2.9, 3.0, t) * (1 - gradino(3.05, 3.2, t)); oc = np.exp(-((t - 3.1) / .055) ** 2)
        return {**PIEDI, **dict(ciglio=.25, pos=(.006 * s(w) * k, (-.016 + .003 * r) * k, 0), dorso=(.6 * r, 0, 0), torace=(-.8 * r, 0, .5 * s(w)), collo1=(16 + 1.5 * r, 5 * g, 0), collo2=(5 - 1.5 * r, 7 * g, 0), testa=(-20 + 1.0 * r, 9 * g, 4 * g),
                    coda=(3 + 1.5 * r, 5 * s(w + .6)), orecchie=(-10 * o, 6 * o), bocca=.02 + .02 * (r + 1), sc_s=-2 - 1.2 * r, sc_d=2 - 1.2 * r, occhi=oc)}
    def cammina(t):
        w = pi2 * t / Tp; q = andatura(t, Tp, vp, .62, dict(Ps=0, As=.25, Pd=.5, Ad=.75), (.075 * k, .030 * k), .55, k, (.01 * k, -.055 * k), .030)
        q.update(pos=(.012 * s(w + .4) * k, (-.024 + .010 * c(2 * w + .5)) * k, 0), rot=(1 + .8 * s(2 * w), 2.5 * c(w), 1.8 * s(w)), lombi=(0, -2.5 * c(w), 0), dorso=(1, -2 * c(w), 0), torace=(1 + 1.2 * s(2 * w + 1), 1.5 * c(w), -1.8 * s(w)),
                 collo1=(33 + 2.5 * s(2 * w + 2), 0, 0), collo2=(9 - 1 * s(2 * w + 2), 0, 0), testa=(-37 - 1.5 * s(2 * w + 2.6), 0, 0), coda=(5 + 2 * s(2 * w), 6 * s(w + 1)), bocca=.06); return q
    def corre(t):
        w = pi2 * t / Tc; q = andatura(t, Tc, vc, .20, dict(Pd=0, Ps=.09, Ad=.44, As=.56), (.125 * k, .080 * k), .42, k, (.060 * k, -.078 * k), .012, (-32., -32.))
        f = s(w - .5); e = c(w - 2.1)   # e = +1 massima distensione (schiena lunga), -1 raccolto
        q.update(pos=(0, (-.024 + .030 * c(2 * (w - 2.1))) * k, 0), rot=(1 - 6 * s(w - .55) + 17 * min(e, 0) + 4 * max(e, 0), 0, 2 * s(w)), lombi=(4 - 9 * e, 0, 0), dorso=(4 - 9 * e - 7 * min(e, 0), 0, 0), torace=(6 * e, 0, -2 * s(w)),
                 collo1=(20 + 6 * e, 0, 0), collo2=(6 + 3 * f, 0, 0), testa=(-22 - 4 * f, 0, 0), codab=8, coda=(18 + 3 * c(w - 1.2), 4 * s(w)), orecchie=(-26, 0), bocca=.42 + .08 * f, labbro=5, naso=.2, ciglio=.6, occhi=.08); return q
    r = {'fermo': (4., fermo, True), 'cammina': (Tp, cammina, True), 'corre': (Tc, corre, True)}
    F0 = {**dict(pos=(0, -.016 * k, 0), rot=(0, 0, 0), collo1=(16, 0, 0), collo2=(5, 0, 0), testa=(-20, 0, 0), bocca=.03, coda=(3, 0), codab=0, lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), orecchie=(0, 0), labbro=0, naso=0, ciglio=0, occhi=0, lingua=(0, 0, 0, 0), su_s=0, su_d=0), **PIEDI}
    rin = dict(labbro=38, naso=1., ciglio=1., orecchie=(-38, 8), occhi=.14)   # ringhio: labbro su, naso arricciato, sopracciglio basso, orecchie schiacciate, occhi a fessura
    morso = [(0, F0), (.24, dict(pos=(0, -.095 * k, -.12 * k), rot=(4, 0, 0), lombi=(6, 0, 0), torace=(-2, 0, 0), collo1=(30, 0, 0), collo2=(-14, 0, 0), testa=(-16, 0, 0), bocca=.55, **rin, codab=10, coda=(17, 0), sc_s=10, sc_d=10, su_s=.015 * k, su_d=.015 * k)),
             (.40, dict(bocca=1.55, pos=(0, -.095 * k, .13 * k), rot=(2, 0, 0), lombi=(-1, 0, 0), collo1=(26, 0, 0), collo2=(10, 0, 0), testa=(-38, 0, 5), As=(0, 0, .38 * k, -12, 0), sc_s=-12, sc_d=-6, Ps=(0, 0, -.05 * k, 26, 6), Pd=(0, 0, .04 * k, 22, 5), codab=14, coda=(20, 0))),
             (.485, dict(bocca=1.62, pos=(0, -.115 * k, .21 * k), collo1=(27, 0, 0), collo2=(12, 0, 0), testa=(-40, 0, 9), Ad=(0, 0, .13 * k, 6, 0), Ps=(0, 0, -.05 * k, 40, 10), Pd=(0, 0, .04 * k, 36, 8))),
             (.54, dict(bocca=.12, labbro=22, naso=.8, testa=(-20, 0, 12), collo2=(14, 0, 0), pos=(0, -.125 * k, .22 * k), occhi=.45)), (.64, dict(testa=(-16, 16, -10), collo2=(14, 8, 0), pos=(0, -.135 * k, .19 * k), codab=10, coda=(18, 5))), (.73, dict(testa=(-16, -14, 8), collo2=(12, -7, 0), pos=(0, -.095 * k, .12 * k), As=(0, 0, .18 * k, 0, 0), bocca=.25, coda=(16, -5))),
             (.88, dict(pos=(0, -.03 * k, .09 * k), testa=(-14, 0, 0), collo1=(14, 0, 0), collo2=(6, 0, 0), As=(0, 0, .035 * k, 0, 0), Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], orecchie=(-14, 0), labbro=6, naso=.2, ciglio=.3, occhi=0, sc_s=-2, sc_d=0, codab=4, coda=(8, 0), su_s=0, su_d=0)), (1.05, F0)]
    r['attacca1'] = (1.05, lambda t: chiavi(morso, t), False)
    # balzo: si carica basso, spinge con le zampe di dietro distese, vola in avanti a fauci aperte, atterra mordendo e torna indietro con un saltello
    v = .62 * k; IND = lambda z, y=0., a=0., b=0.: (0, y * k, z, a, b)
    balzo = [(0, F0), (.26, dict(pos=(0, -.17 * k, -.10 * k), rot=(5, 0, 0), lombi=(9, 0, 0), collo1=(30, 0, 0), collo2=(-6, 0, 0), testa=(-26, 0, 0), bocca=.5, **rin, codab=8, coda=(16, 0), sc_s=12, sc_d=12, su_s=.025 * k, su_d=.025 * k)),
             (.40, dict(pos=(0, -.19 * k, -.12 * k), rot=(1, 0, 0), bocca=.7)),
             (.51, dict(pos=(0, -.015 * k, .19 * k), rot=(-17, 0, 0), lombi=(-5, 0, 0), dorso=(-4, 0, 0), collo1=(22, 0, 0), collo2=(8, 0, 0), testa=(-20, 0, 0), bocca=1.2, As=IND(.36 * k, .30, 50, 50), Ad=IND(.27 * k, .25, 60, 55), Ps=IND(-.05 * k, 0, 54, 22), Pd=IND(.04 * k, 0, 54, 22), sc_s=-26, sc_d=-18, su_s=0, su_d=0, codab=14, coda=(20, 0))),
             (.65, dict(pos=(0, .22 * k, .50 * k), rot=(0, 0, 0), collo1=(22, 0, 0), collo2=(8, 0, 0), testa=(-34, 0, 4), bocca=1.6, As=IND(.95 * k, .47, -38, 14), Ad=IND(.84 * k, .39, -24, 18), Ps=IND(.08 * k, .27, 78, 146), Pd=IND(.18 * k, .24, 74, 140), sc_s=-30, sc_d=-24)),
             (.79, dict(pos=(0, -.07 * k, v + .04 * k), rot=(9, 0, 0), lombi=(9, 0, 0), dorso=(3, 0, 0), collo1=(26, 0, 0), collo2=(10, 0, 0), testa=(-34, 0, 8), bocca=1.4, As=IND(v + .15 * k, 0, -10), Ad=IND(v + .03 * k, 0, -6), Ps=IND(.50 * k, .11, 40, 40), Pd=IND(.56 * k, .08, 34, 36), sc_s=-10, sc_d=-2, su_s=.02 * k, su_d=.02 * k)),
             (.86, dict(pos=(0, -.13 * k, v + .03 * k), rot=(3, 0, 0), lombi=(7, 0, 0), bocca=.12, labbro=22, naso=.8, testa=(-20, 0, 11), Ps=IND(v - .04 * k), Pd=IND(v + .06 * k), codab=8, coda=(16, 0), occhi=.45)), (.96, dict(testa=(-16, -14, -8), collo2=(10, -7, 0), pos=(0, -.10 * k, v))), (1.05, dict(testa=(-16, 10, 6), collo2=(10, 5, 0), pos=(0, -.12 * k, v - .02 * k), lombi=(6, 0, 0), bocca=.25)),
             (1.21, dict(pos=(0, -.075 * k, .45 * k), rot=(1, 0, 0), lombi=(3, 0, 0), dorso=(1, 0, 0), testa=(-17, 0, 0), collo1=(22, 0, 0), collo2=(6, 0, 0), bocca=.18, As=(0, 0, .33 * k, 0, 0), Pd=(0, 0, .34 * k, 0, 0), sc_s=0, sc_d=-6, su_s=0, su_d=.01 * k, orecchie=(-26, 4), labbro=18, naso=.6, ciglio=.8, occhi=.12, codab=6, coda=(13, 3))),   # torna indietro al passo, una coppia di zampe alla volta: due piedi sempre a terra
             (1.37, dict(pos=(0, -.060 * k, .155 * k), rot=(0, 0, 0), lombi=(1, 0, 0), testa=(-16, 0, 0), collo1=(19, 0, 0), Ad=PIEDI['Ad'], Ps=PIEDI['Ps'], sc_s=-6, sc_d=0, su_s=.01 * k, su_d=0, orecchie=(-18, 2), labbro=9, naso=.3, ciglio=.5, occhi=.05, codab=4, coda=(9, -2))),
             (1.52, dict(pos=(0, -.030 * k, .035 * k), lombi=(0, 0, 0), dorso=(0, 0, 0), testa=(-15, 0, 0), collo1=(17, 0, 0), collo2=(5, 0, 0), orecchie=(-8, 0), labbro=3, naso=.1, ciglio=.2, occhi=0, su_s=0, su_d=0, codab=1, coda=(5, 1), **PIEDI)), (1.70, F0)]
    r['attacca2'] = (1.70, lambda t: chiavi(balzo, t), False)
    dolore = dict(labbro=17, naso=.7, ciglio=1.25, occhi=.74, orecchie=(-44, 14))   # occhi serrati, labbra tirate, orecchie piatte
    colpo = [(0, F0), (.09, dict(pos=(-.050 * k, -.085 * k, -.055 * k), rot=(3, -4, 9), torace=(2, -9, 5), dorso=(3, -4, 0), collo1=(24, -14, 0), collo2=(6, -14, -4), testa=(-14, -16, -16), bocca=.30, su_s=.034 * k, sc_s=9, su_d=-.008 * k, codab=0, coda=(1, -14), **dolore)),
             (.21, dict(pos=(-.030 * k, -.060 * k, -.040 * k), rot=(2, -2, 5), torace=(1, -4, 2), collo1=(21, -7, 0), collo2=(6, -6, -2), testa=(-14, -6, -8), bocca=.20, occhi=.40, ciglio=1.1, labbro=20, su_s=.018 * k)), (.45, F0)]
    r['colpito'] = (.45, lambda t: chiavi(colpo, t), False)
    # morte: barcolla, cedono le zampe davanti, cade sul fianco destro; spalla, anca, testa e zampe finiscono a terra
    fz = getattr(m, 'CADUTA', .40) * k; fine = {**dict(bocca=.20, fuori=.016, lingua=(-14, -22, 16, -26)), **getattr(m, 'MORTE', {})}   # come resta la bocca alla fine
    morte = [(0, F0), (.13, dict(pos=(.02 * k, -.05 * k, -.05 * k), rot=(-3, 3, -5), torace=(1, -4, 3), collo1=(23, -10, 0), collo2=(7, -11, -3), testa=(-12, -12, -13), bocca=.16, **dolore)),
             (.40, dict(pos=(-.05 * k, -.21 * k, .02 * k), rot=(8, 0, 11), collo1=(30, 0, 4), collo2=(12, 0, 0), testa=(-10, 0, 6), bocca=.45, As=(0, .001, .38 * k, -58, 0), Ad=(0, .001, .40 * k, -60, 0), Ps=PIEDI['Ps'], Pd=PIEDI['Pd'], att=0., terra=0., occhi=.55, labbro=10, naso=.3)),
             (.76, dict(pos=(-fz, -.56 * k, .0), dentro_d=.03 * k, rot=(2, 0, 84), lombi=(3, 0, 0), collo1=(12, 6, 0), collo2=(4, 8, 0), testa=(-8, 4, 0), bocca=.30, labbro=5, naso=0, ciglio=.4, att=1., terra=1., As=(.10 * k, .10 * k, .12 * k, 30, 30), Ad=(.0, .02 * k, .20 * k, 14, 20), Ps=(.09 * k, .08 * k, .12 * k, 12, 20), Pd=(.0, .02 * k, .04 * k, 8, 20), coda=(8, 10), orecchie=(-24, 0))),
             (.90, dict(rot=(2, -1, 92), collo1=(10, 3, 0), collo2=(4, 3, 0), testa=(-10, -14, 0), As=(.05 * k, .08 * k, .10 * k, 42, 36), Ps=(.05 * k, .07 * k, .10 * k, 20, 26), coda=(10, 15), lingua=(-8, -5, 4, -22), occhi=.70)),
             (1.06, dict(rot=(1, -1, 90), collo1=(11, 1, 0), collo2=(4, 3, 0), testa=(-10, -22, 0), As=(.0, .115 * k, .015 * k, 66, 66), Ps=(.0, .06 * k, .09 * k, 24, 32), Ad=(.0, .015 * k, .23 * k, 16, 46), bocca=fine['bocca'] * 1.2, lingua=(-14, -20, -2, -18) if fine['fuori'] else fine['lingua'], occhi=.90)), (1.6, dict(bocca=fine['bocca'], labbro=0, ciglio=.1, occhi=.98, fuori=fine['fuori'], lingua=fine['lingua'], orecchie=(-16, 0)))]
    disteso = getattr(m, 'A_TERRA', False)   # la testa si posa con il corpo, la bocca si chiude mentre cade
    if disteso: morte[3][1].update(testa_terra=.5, bocca=.16); morte[4][1].update(testa_terra=1.)
    r['morte'] = (1.6, lambda t: chiavi(morte, t), False)
    # caduto: buttato sul fianco, scalcia, si rigira sul petto e si rialza
    giu = [(0, F0), (.10, dict(pos=(-.05 * k, -.07 * k, -.04 * k), rot=(2, -4, 12), collo1=(22, -10, 0), testa=(-12, -12, -12), bocca=.35, **dolore)),
           (.36, dict(pos=(-fz * .85, -.50 * k, 0), dentro_d=.03 * k, rot=(2, 0, 76), lombi=(4, 0, 0), collo1=(16, 4, 0), collo2=(8, 6, 0), testa=(-10, 4, 0), bocca=.42, att=1., terra=1., As=(.10 * k, .11 * k, .10 * k, 30, 30), Ad=(0, .03 * k, .18 * k, 14, 20), Ps=(.09 * k, .10 * k, .12 * k, 12, 20), Pd=(0, .03 * k, .05 * k, 8, 20), coda=(8, 10))),
           (.47, dict(pos=(-fz, -.56 * k, 0), rot=(2, -1, 91), collo1=(10, 3, 0), collo2=(4, 3, 0), testa=(-10, -18, 0), bocca=.22, occhi=.75, As=(.03 * k, .13 * k, .14 * k, 46, 44), Ps=(.03 * k, .12 * k, .16 * k, 26, 32))), (.60, dict(rot=(2, -1, 90), testa=(-10, -20, 0), bocca=.16, As=(.02 * k, .10 * k, .08 * k, 40, 40), Ps=(.02 * k, .09 * k, .12 * k, 24, 32))),
           (.80, dict(rot=(2, 0, 82), collo1=(16, 9, -14), collo2=(8, 8, -16), testa=(-14, 4, -20), bocca=.12, labbro=9, naso=.5, ciglio=1.1, occhi=.35, As=(.07 * k, .10 * k, -.02 * k, 20, 20), Ad=(0, .05 * k, .10 * k, 30, 30), Ps=(.08 * k, .10 * k, .02 * k, 10, 20))),
           (.98, dict(rot=(1, 0, 68), collo1=(20, 8, -17), collo2=(8, 6, -17), testa=(-16, 2, -22), bocca=.10, occhi=.2, As=(.08 * k, .12 * k, .14 * k, 40, 40), Ad=(0, .05 * k, .20 * k, 20, 30), Ps=(.08 * k, .12 * k, .12 * k, 24, 30))),
           (1.24, dict(pos=(-.09 * k, -.27 * k, -.02 * k), dentro_d=0., rot=(-3, 0, 12), lombi=(6, 0, 0), collo1=(24, 0, -6), collo2=(4, 0, 0), testa=(-24, 0, -6), bocca=.12, labbro=9, att=0., terra=0., As=(0, 0, .15 * k, -16, 0), Ad=(0, 0, .05 * k, -10, 0), Ps=(0, 0, .05 * k, -36, 0), Pd=(0, 0, .13 * k, -40, 0), su_s=.03 * k, su_d=.03 * k, coda=(12, 4))),
           (1.48, dict(pos=(0, -.10 * k, .01 * k), rot=(-3, 0, 2), lombi=(4, 0, 0), collo1=(24, 0, 0), testa=(-22, 0, 0), su_s=.01 * k, su_d=.01 * k, As=PIEDI['As'], Ad=PIEDI['Ad'], Pd=PIEDI['Pd'], orecchie=(-26, 4), labbro=14, naso=.5, ciglio=.8, occhi=.1, codab=2, coda=(6, 0))), (1.68, dict(pos=(0, -.030 * k, 0), rot=(0, 0, -3), torace=(0, 0, 4), testa=(-14, 0, 9))), (1.78, dict(rot=(0, 0, 2), torace=(0, 0, -4), testa=(-14, 0, -8))), (1.95, F0)]
    if disteso:   # a terra sta come nella morte: fianco, testa e coda giu', bocca socchiusa, zampe molli; poi rialza la testa e si gira sul petto
        f_ = chiavi(morte, 9.); molle = {x: f_[x] for x in ('rot', 'lombi', 'collo1', 'collo2', 'testa', 'As', 'Ad', 'Ps', 'Pd', 'coda')}; giu[1][1].update(bocca=.12); giu[2][1].update(rot=(2, 0, 84), collo1=(12, 4, 0), collo2=(5, 5, 0), testa=(-9, -6, 0), bocca=.10, labbro=3, naso=.15, ciglio=.6, occhi=.6, orecchie=(-26, 4), testa_terra=1.)
        giu[3] = (.47, {**giu[3][1], **molle, 'bocca': .05, 'occhi': .85, 'labbro': 0, 'naso': 0}); giu[4] = (.64, dict(As=(.02 * k, .10 * k, .05 * k, 52, 50), Ps=(.01 * k, .08 * k, .10 * k, 26, 34), bocca=.04, occhi=.80)); giu[5][1].update(testa_terra=0., bocca=.06, labbro=3); giu[6][1].update(bocca=.06)
        giu[5][1].update(Pd=(0, .02 * k, -.16 * k, 24, 14)); giu[6][1].update(Pd=(0, .02 * k, -.40 * k, 44, 6), Ps=(.03 * k, .05 * k, .10 * k, -8, 10))   # la zampa di sotto resta stesa indietro: il ginocchio non pende sotto la pancia
        giu[7][1].update(Ps=(0, 0, .12 * k, -40, 0), Pd=(0, .02 * k, -.34 * k, 34, 0)); giu.insert(8, (1.37, dict(pos=(-.03 * k, -.17 * k, 0), Pd=(0, .06 * k, -.12 * k, 14, 0))))   # il ginocchio vicino copre quello lontano: niente lembo scuro davanti alla coscia
    r['caduto'] = (1.95, lambda t: chiavi(giu, t), False)
    # secondo fermo: annusa la terra, poi alza la testa di scatto e ascolta da una parte e dall'altra
    fiuto = [(0, F0), (.95, dict(pos=(0, -.085 * k, .015 * k), rot=(8, 0, 0), dorso=(3, 0, 0), collo1=(60, 4, 0), collo2=(36, 4, 0), testa=(-34, 3, 0), sc_s=6, sc_d=8, su_s=.026 * k, su_d=.026 * k, orecchie=(-6, 0), coda=(5, 4))), (1.20, dict(testa=(-28, -4, 4), naso=.35, collo1=(62, -2, 0))), (1.42, dict(testa=(-34, -8, 0), naso=0, collo2=(37, -4, 0))), (1.66, dict(testa=(-27, -6, -4), naso=.35, collo1=(62, -8, 0))), (1.95, dict(testa=(-33, 2, 0), naso=0, collo1=(60, 2, 0), coda=(4, -4))), (2.35, dict(testa=(-28, 8, 3), collo1=(61, 6, 0), naso=.3)),
             (2.80, dict(pos=(0, -.010 * k, 0), rot=(0, 0, 0), dorso=(0, 0, 0), collo1=(4, 12, 0), collo2=(0, 12, 0), testa=(-6, 14, 5), sc_s=-2, sc_d=2, su_s=0, su_d=0, naso=0, orecchie=(8, -4), ciglio=.3, coda=(2, 0))), (3.55, dict(collo1=(4, 13, 0), testa=(-6, 16, 6), orecchie=(6, 2))), (3.62, dict(occhi=1.)), (3.72, dict(occhi=0)), (4.05, dict(collo1=(5, -12, 0), collo2=(1, -12, 0), testa=(-6, -15, -5), orecchie=(8, -4))), (4.90, dict(collo1=(5, -13, 0), testa=(-7, -16, -4), orecchie=(2, 4), coda=(3, 5))), (5.60, F0)]
    r['fermo2'] = (5.6, lambda t: chiavi(fiuto, t), False)
    if getattr(m, 'ULULA', True):
        su = dict(pos=(0, -.045 * k, -.05 * k), rot=(-4, 0, 0), lombi=(-2, 0, 0), torace=(-5, 0, 0), collo1=(-28, 0, 0), collo2=(-24, 0, 0), testa=(-26, 0, 0), bocca=.62, orecchie=(-34, 0), coda=(8, 0), occhi=.72, ciglio=-.3)
        ul = [(0, F0), (.45, dict(pos=(0, -.06 * k, -.02 * k), collo1=(28, 0, 0), collo2=(10, 0, 0), testa=(2, 0, 0), bocca=.05)), (1.05, su), (1.4, dict(testa=(-29, 5, 0), bocca=.72, collo2=(-25, 3, 0))), (1.9, dict(testa=(-27, -5, 0), bocca=.60, collo2=(-24, -3, 0))), (2.4, dict(testa=(-30, 0, 0), bocca=.70, collo2=(-25, 0, 0))), (2.75, dict(bocca=.3, testa=(-20, 0, 0))), (3.3, F0)]
        r['ululato'] = (3.3, lambda t: chiavi(ul, t), False)
    if hasattr(m, 'animazioni_proprie'): m.animazioni_proprie(r, F0, k, chiavi)
    import moto_bestie; moto_bestie.rifai(m, r, F0, k)   # le cinque bestie: colpito a catena, andature e gesti di ognuna
    return r

def sdraia(sk, q, corpo, zone):
    """Chi e' disteso tocca terra con spalla, anca, testa e coda insieme (m.A_TERRA): corregge di poco inclinazione del corpo, quota, collo e coda. Conta la chiave 'terra'; la testa segue 'testa_terra'."""
    te, tt = q.get('terra', 0.), q.get('testa_terra', q.get('terra', 0.)); a = lambda k, n=3: np.array(q.get(k, (0,) * n), float); q0 = dict(q); lim = np.array([.20, 14., 26., 30.])
    def metti(v):
        r = dict(q0); r['pos'] = a0['pos'] + V(0, v[0], 0) * te; r['rot'] = a0['rot'] + V(0, v[1], 0) * te; r['collo1'] = a0['collo1'] + V(0, v[2] * .5, 0) * tt; r['collo2'] = a0['collo2'] + V(0, v[2] * .5, 0) * tt; r['coda'] = a0['coda'] + V(0, v[3]) * te; r.update({n: np.array(q0[n], float) + V(0, v[3]) * te for n in ('coda1', 'coda2', 'coda3', 'coda4', 'coda5') if n in q0}); return r
    a0 = {k: a(k, 2 if k == 'coda' else 3) for k in ('pos', 'rot', 'collo1', 'collo2', 'coda')}
    def alte(v): sk.posa(metti(v)); y = sk.pelle(*corpo)[:, 1]; return np.array([y[z].min() for z in zone])
    v = np.zeros(4); passo = np.array([.01, 1., 2., 2.]); conta = np.array([1., 1., min(tt / max(te, .02), 1.), 1.])   # se la testa e' rialzata apposta non conta
    for _ in range(4):
        h = alte(v) * conta
        if np.abs(h).max() < .002: break
        J = np.stack([(alte(v + np.eye(4)[i] * passo[i]) * conta - h) for i in range(4)], 1); d = np.linalg.solve(J.T @ J + 2e-6 * np.eye(4), -J.T @ h) * passo; v = np.clip(v + np.clip(d, -lim * .6, lim * .6), -lim, lim)
    return metti(v)

def cuoci(m, sk, fps=30, corpo=None):
    """corpo: (punti, pesi) di una rete a campione: nessuna parte del corpo scende sotto terra e chi e' disteso tocca davvero (chiave 'terra')."""
    R = {}; sk.appoggi = {}; zone = None
    if corpo is not None and getattr(m, 'A_TERRA', False): am = corpo[1].argmax(1); zona = lambda *b: np.isin(am, [i for i, o in enumerate(sk.ossa) if o[0].split('_')[0] in b]); zone = [zona('torace', 'dorso', 'scapola', 'omero'), zona('bacino', 'lombi', 'femore'), zona('testa', 'mandibola', 'labbro', 'naso', 'ciglio', 'orecchio'), zona('coda2', 'coda3', 'coda4', 'coda5')]
    for n, (d, f, cic) in animazioni(m).items():
        N = max(2, round(d * fps)); t = np.linspace(0, d, N + 1); sk.scarto = 0.; P, Q, Z, alzate = [], [], [], 0.; ap = {z: '' for z in ('As', 'Ad', 'Ps', 'Pd')}
        for x in t:
            q = dict(f(x if not (cic and x == d) else 0.)); q = sdraia(sk, q, corpo, zone) if zone and q.get('terra', 0.) > .02 else q; p, r, z = sk.posa(q)
            for k_ in ap: ap[k_] += '1' if q.get('att', 0.) == 0 and abs(q.get(k_, (0,) * 5)[1]) < 1e-4 else '0'
            if corpo is not None:
                libero = ~np.isin(corpo[1].argmax(1), [i for i, o in enumerate(sk.ossa) if o[0].split('_')[0] in ('mano', 'ditaA', 'piede', 'ditaP')])   # tutto tranne le zampe, che stanno gia' a terra per conto loro
                for _ in range(4):
                    Y = sk.pelle(*corpo)[:, 1]; y = Y.min(); dy = -y if y < -.0008 else -Y[libero].min() * q.get('terra', 0.)   # il corpo si appoggia, ma niente va sotto terra
                    if abs(dy) < .0008: break
                    q['pos'] = np.array(q.get('pos', (0, 0, 0)), float) + V(0, dy, 0); alzate = max(alzate, abs(dy)); p, r, z = sk.posa(q)
            P.append(p); Q.append(r); Z.append(z)
        Q = np.array(Q)
        for i in range(1, len(Q)): Q[i][(Q[i] * Q[i - 1]).sum(1) < 0] *= -1
        sk.appoggi[n] = ap; R[n] = (t.astype(np.float32), np.array(P, np.float32), Q.astype(np.float32), np.array(Z, np.float32)); print(f'  {n}: {d:.2f}s, zampe troppo tese di {max(0, sk.scarto)*1000:.0f} mm, corpo corretto di {alzate*1000:.0f} mm')
    return R
