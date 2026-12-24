"""Scheletro e animazioni dei quadrupedi. Le ossa a riposo hanno assi paralleli al mondo: basta la posizione delle giunture.
Le zampe seguono i piedi con cinematica inversa e poi si cuoce tutto a 30 fotogrammi al secondo."""
import numpy as np
from forma import *

CATENA = [('bacino', None), ('lombi', 'bacino'), ('dorso', 'lombi'), ('torace', 'dorso'), ('collo1', 'torace'), ('collo2', 'collo1'), ('testa', 'collo2'), ('mandibola', 'testa'), ('orecchio', 'testa'),
          ('coda1', 'bacino'), ('coda2', 'coda1'), ('coda3', 'coda2'), ('coda4', 'coda3'), ('coda5', 'coda4'),
          ('scapola', 'torace'), ('omero', 'scapola'), ('avambraccio', 'omero'), ('mano', 'avambraccio'), ('ditaA', 'mano'),
          ('femore', 'bacino'), ('tibia', 'femore'), ('piede', 'tibia'), ('ditaP', 'piede')]
PARI = {'orecchio', 'scapola', 'omero', 'avambraccio', 'mano', 'ditaA', 'femore', 'tibia', 'piede', 'ditaP'}

def ossatura(m, H):
    """[(nome, padre, posizione)] in ordine padre-figlio."""
    g = {k: np.array(v, float) for k, v in m.G.items()}; T = m.TESTA
    g['mandibola'] = np.array(H((0, T['bocca'][1], T.get('perno', .005)))); g['orecchio'] = np.array(H(T.get('orecchio', (.044, .04, -.034)))); R = []
    for n, p in CATENA:
        for s in ('_s', '_d') if n in PARI else ('',):
            R.append((n + s, None if p is None else p + (s if p in PARI else ''), g[n] * (V(-1, 1, 1) if s == '_d' else 1)))
    return R

def minima(a, b):
    a, b = unita(a), unita(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c + 1e-9)

def quat(R):
    q = np.empty(4); t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q[:] = (R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + R[i, i] - R[j, j] - R[k, k]) * 2
        q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return q / np.linalg.norm(q)

class Scheletro:
    def __init__(s, m, H):
        s.ossa = ossatura(m, H); s.ix = {o[0]: i for i, o in enumerate(s.ossa)}; s.p = {o[0]: o[2] for o in s.ossa}; s.padre = {o[0]: o[1] for o in s.ossa}; s.ape = m.TESTA['apertura']; s.scarto = 0.
    def posa(s, q):
        """q: gradi e metri. Restituisce posizione del bacino e rotazioni locali (quaternioni)."""
        g = lambda k, n=3: np.array(q.get(k, (0,) * n), float); E = lambda a: Rz(a[2]) @ Ry(a[1]) @ Rx(a[0]); r = np.radians; loc = {}; W = {}; P = {}
        radice = E(r(g('rot'))); pos = s.p['bacino'] + g('pos'); c = g('coda', 2); bocca = q.get('bocca', 0.); att = q.get('att', 0.)
        fissa = lambda n: {'bacino': radice, 'mandibola': Rx((bocca - 1) * s.ape * .93)}.get(n)
        for n, p, x in s.ossa:
            b = n[:-2] if n[-2:] in ('_s', '_d') else n; lato = n[-1] if n != b else ''
            if b in ('omero', 'avambraccio', 'mano', 'ditaA', 'femore', 'tibia', 'piede', 'ditaP'): continue
            L = fissa(n)
            if L is None:
                if b.startswith('coda'): i = int(b[4]); L = E(r(V(c[0] * (.5 if i == 1 else 1), c[1] * (.4 + .2 * i), 0)))
                elif b == 'orecchio': o = g('orecchie', 2); L = E(r(V(o[0], 0, o[1] * (1 if lato == 's' else -1))))
                elif b == 'scapola': L = E(r(V(q.get('sc_' + lato, 0), 0, 0)))
                else: L = E(r(g(b)))
            W[n] = L if p is None else W[p] @ L; P[n] = pos if p is None else P[p] + W[p] @ (x - s.p[p]); loc[n] = L
        for sg, cat, pa in (('A', ('omero', 'avambraccio', 'mano', 'ditaA'), 'scapola'), ('P', ('femore', 'tibia', 'piede', 'ditaP'), 'bacino')):
            for l in 'sd':
                a, b, c_, d = [k + '_' + l for k in cat]; pp = pa + '_' + l if pa == 'scapola' else pa; f = g(sg + l, 5); x = s.p
                P[a] = P[pp] + W[pp] @ (x[a] - x[pp]); al = x[d] + f[:3]; Rm, Rd = Rx(r(f[3])), Rx(r(f[4]))
                if att > 0: # zampe che seguono il corpo (caduta)
                    al2 = pos + radice @ (al - x['bacino']); al = al * (1 - att) + al2 * att; al[1] = max(al[1], .028); Rm = _lerp(Rm, radice @ Rm, att); Rd = _lerp(Rd, radice @ Rd, att)
                v1, v2, vm = x[b] - x[a], x[c_] - x[b], x[d] - x[c_]; T = al - Rm @ vm - P[a]; l1, l2 = np.linalg.norm(v1), np.linalg.norm(v2); D = np.linalg.norm(T); lim = (l1 + l2) * .996
                s.scarto = max(s.scarto, D - lim); D = np.clip(D, abs(l1 - l2) * 1.05, lim)
                an = lambda v: np.arctan2(v[2], -v[1]); di = (an(v2) - an(v1) + np.pi) % (2 * np.pi) - np.pi
                L1, L2 = np.hypot(v1[1], v1[2]), np.hypot(v2[1], v2[2]); dn = np.sign(di) * np.arccos(np.clip((D * D - l1**2 - l2**2) / (2 * l1 * l2), -1, 1)); R2 = Rx(-(dn - di))
                base = W[pp] if att > .5 else np.eye(3); A = minima(base @ (v1 + R2 @ v2), T) @ base; W[a] = A; W[b] = A @ R2; W[c_] = Rm; W[d] = Rd
                P[b] = P[a] + W[a] @ v1; P[c_] = P[b] + W[b] @ v2; P[d] = P[c_] + W[c_] @ vm
                for n in (a, b, c_, d): loc[n] = W[s.padre[n]].T @ W[n]
        s.P, s.W = P, W
        return pos, np.array([quat(loc[o[0]]) for o in s.ossa])

def _lerp(A, B, t):
    u, _, v = np.linalg.svd(A * (1 - t) + B * t); return u @ v

def chiavi(tappe, t):
    """Interpola pose a tappe [(tempo, posa)], con partenza e arrivo morbidi; una tappa eredita dalla precedente quello che non dice."""
    P = []; prec = {}
    for ti, q in tappe: prec = {**prec, **q}; P.append((ti, prec))
    if t <= P[0][0]: return P[0][1]
    for (a, A), (b, B) in zip(P, P[1:]):
        if t <= b:
            u = (t - a) / (b - a); u = u * u * (3 - 2 * u); R = {}
            for k in set(A) | set(B):
                x, y = A.get(k), B.get(k); x = np.zeros_like(np.array(y, float)) if x is None else np.array(x, float); y = np.zeros_like(x) if y is None else np.array(y, float); v = x + (y - x) * u; R[k] = float(v) if v.ndim == 0 else v
            return R
    return P[-1][1]

def andatura(t, T, vel, duty, fasi, alza, seguito, gamba, base=0.):
    """Posizione dei quattro piedi: in appoggio il piede arretra alla velocita' del corpo, quindi non scivola."""
    S = vel * duty * T; q = {}
    for k, f0 in fasi.items():
        f = (t / T - f0) % 1.; A = k[0] == 'A'; c = base if A else -base * .4
        if f < duty:
            u = f / duty; z = S * (.5 - u); y = 0.; m = -14 + 50 * gradino(.35, 1.05, u) if A else -8 + 48 * gradino(.35, 1.05, u); d = 14 * gradino(.82, 1, u); y = .010 * gradino(.82, 1, u) * gamba
        else:
            u = (f - duty) / (1 - duty); mt = -S / duty * (1 - duty) * seguito; h = u; z = (2*h**3 - 3*h*h + 1) * -S / 2 + (h**3 - 2*h*h + h) * mt + (3*h*h - 2*h**3) * S / 2 + (h**3 - h*h) * mt
            y = alza * np.sin(np.pi * u ** .85) ** 1.3 + .010 * (1 - gradino(0, .2, u)) * gamba; a = np.sin(np.pi * u ** .75)
            m = (36 * (1 - gradino(0, .9, u)) - 14 * gradino(.3, 1, u) + (62 if A else 18) * a ** 1.5); d = 14 * (1 - gradino(.1, .9, u)) + (75 if A else 45) * a
        q[k] = (0, y, z + c, m, d)
        if A: q['sc_' + k[1]] = -np.clip((z + c) / gamba, -.4, .4) * 48
    return q

def animazioni(m):
    """{nome: (durata, funzione(t) -> posa, ciclica)}. k = altezza relativa al lupo."""
    k = m.G['femore'][1] / .67; s, c, pi2 = np.sin, np.cos, 2 * np.pi; A = getattr(m, 'ANDATURE', {}); vp, vc = A.get('passo', 1.25), A.get('corsa', 6.2); Tp, Tc = A.get('Tp', 1.0), A.get('Tc', .46)
    def fermo(t):
        w = pi2 * t / 4; r = s(w * 2); g = gradino(.9, 1.3, t) * (1 - gradino(2.3, 2.8, t)); o = gradino(1.0, 1.1, t) * (1 - gradino(1.2, 1.35, t)) + gradino(2.9, 3.0, t) * (1 - gradino(3.05, 3.2, t))
        return dict(pos=(.006 * s(w) * k, (-.012 + .003 * r) * k, 0), dorso=(.6 * r, 0, 0), torace=(-.8 * r, 0, .5 * s(w)), collo1=(12 + 1.5 * r, 5 * g, 0), collo2=(4 - 1.5 * r, 7 * g, 0), testa=(-12 + 1.0 * r, 9 * g, 4 * g),
                    coda=(-1 + 1.5 * r, 5 * s(w + .6)), orecchie=(-10 * o, 6 * o), bocca=.06 + .05 * (r + 1), sc_s=-1.2 * r, sc_d=-1.2 * r)
    def cammina(t):
        w = pi2 * t / Tp; q = andatura(t, Tp, vp, .62, dict(Ps=0, As=.25, Pd=.5, Ad=.75), .075 * k, .55, k, .01)
        q.update(pos=(.012 * s(w + .4) * k, (-.030 + .008 * c(2 * w + .5)) * k, 0), rot=(.8 * s(2 * w), 2.5 * c(w), 1.8 * s(w)), lombi=(0, -2.5 * c(w), 0), dorso=(0, -2 * c(w), 0), torace=(1.2 * s(2 * w + 1), 1.5 * c(w), -1.8 * s(w)),
                 collo1=(14 + 2 * s(2 * w + 2), 0, 0), collo2=(6 - 1 * s(2 * w + 2), 0, 0), testa=(-14 - 1.5 * s(2 * w + 2.6), 0, 0), coda=(-2 + 2 * s(2 * w), 6 * s(w + 1)), bocca=.10); return q
    def corre(t):
        w = pi2 * t / Tc; q = andatura(t, Tc, vc, .20, dict(Pd=0, Ps=.09, Ad=.43, As=.53), .15 * k, .42, k, .06)
        f = s(w - .5); q.update(pos=(0, (-.045 + .035 * c(w - 5.3)) * k, 0), rot=(-6 * s(w - .35) + 1, 0, 2 * s(w)), lombi=(10 * c(w - .1) + 3, 0, 0), dorso=(8 * c(w - .1) + 1, 0, 0), torace=(-7 * c(w - .1), 0, -2 * s(w)),
                 collo1=(16 - 9 * c(w - .3), 0, 0), collo2=(10 + 5 * f, 0, 0), testa=(-18 - 5 * f, 0, 0), coda=(-14 + 5 * c(w - 1.2), 4 * s(w)), orecchie=(-24, 0), bocca=.55 + .1 * f); return q
    r = {'fermo': (4., fermo, True), 'cammina': (Tp, cammina, True), 'corre': (Tc, corre, True)}
    F0 = dict(pos=(0, -.012 * k, 0), rot=(0, 0, 0), collo1=(12, 0, 0), collo2=(4, 0, 0), testa=(-12, 0, 0), bocca=.08, coda=(-1, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), orecchie=(0, 0), **{z: (0, 0, 0, 0, 0) for z in ('As', 'Ad', 'Ps', 'Pd')}, sc_s=0, sc_d=0)
    morso = [(0, F0), (.26, dict(pos=(0, -.085 * k, -.13 * k), rot=(3, 0, 0), lombi=(6, 0, 0), torace=(-2, 0, 0), collo1=(26, 0, 0), collo2=(-20, 0, 0), testa=(-6, 0, 0), bocca=.35, orecchie=(-32, 0), coda=(-10, 0), sc_s=10, sc_d=10)),
             (.36, dict(bocca=1.35, pos=(0, -.05 * k, .10 * k), rot=(-5, 0, 0), collo1=(18, 0, 0), collo2=(6, 0, 0), testa=(-22, 0, 6), As=(0, .10 * k, .10 * k, 45, 40), Ad=(0, .05 * k, .04 * k, 30, 30), sc_s=-14, sc_d=-8, lombi=(-4, 0, 0))),
             (.46, dict(bocca=1.5, pos=(0, -.07 * k, .32 * k), rot=(-1, 0, 0), collo1=(20, 0, 0), collo2=(12, 0, 0), testa=(-24, 0, 10), As=(0, 0, .32 * k, -8, 0), Ad=(0, 0, .26 * k, -8, 0), Ps=(0, .0, 0, 34, 10), Pd=(0, 0, 0, 34, 10))),
             (.52, dict(bocca=.02, testa=(-14, 0, 12), collo2=(14, 0, 0), pos=(0, -.09 * k, .33 * k))), (.62, dict(testa=(-10, 16, -10), collo2=(14, 8, 0), pos=(0, -.10 * k, .28 * k))), (.71, dict(testa=(-10, -14, 8), collo2=(12, -7, 0), bocca=.12)),
             (.86, dict(pos=(0, -.03 * k, .09 * k), testa=(-8, 0, 0), collo1=(8, 0, 0), collo2=(6, 0, 0), As=(0, .06 * k, .10 * k, 35, 30), Ad=(0, 0, .20 * k, -4, 0), Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0), orecchie=(-10, 0))), (.95, dict(As=(0, 0, 0, 0, 0), Ad=(0, .05 * k, .09 * k, 35, 30), pos=(0, -.02 * k, .03 * k))), (1.05, F0)]
    r['attacca1'] = (1.05, lambda t: chiavi(morso, t), False)
    # balzo: si raccoglie, salta sulle zampe di dietro, colpisce con la zampa e chiude con il morso
    balzo = [(0, F0), (.30, dict(pos=(0, -.12 * k, -.14 * k), rot=(4, 0, 0), lombi=(9, 0, 0), collo1=(24, 0, 0), collo2=(-10, 0, 0), testa=(-16, 0, 0), bocca=.4, orecchie=(-32, 0), coda=(-12, 0), sc_s=12, sc_d=12)),
             (.48, dict(pos=(0, .015 * k, .04 * k), rot=(-34, 0, 0), lombi=(-6, 0, 0), dorso=(-3, 0, 0), collo1=(18, 0, 0), collo2=(16, 0, 0), testa=(2, 0, 0), bocca=1.4, As=(0, .52 * k, .22 * k, 40, 50), Ad=(0, .42 * k, .14 * k, 60, 60), Ps=(0, 0, 0, 16, 0), Pd=(0, 0, 0, 16, 0), sc_s=-30, sc_d=-18, coda=(-18, 0))),
             (.62, dict(pos=(0, 0, .16 * k), rot=(-26, 0, 0), As=(-.05 * k, .40 * k, .46 * k, -45, -20), Ad=(0, .40 * k, .30 * k, 10, 30), sc_s=-42, testa=(8, 0, 10))),
             (.76, dict(pos=(0, -.06 * k, .28 * k), rot=(-3, 0, 0), lombi=(5, 0, 0), collo1=(8, 0, 0), collo2=(14, 0, 0), testa=(-4, 0, 8), bocca=1.3, As=(-.04 * k, 0, .34 * k, -6, 0), Ad=(0, 0, .22 * k, -6, 0), sc_s=-12, sc_d=-6, Ps=(0, 0, 0, 36, 10), Pd=(0, 0, 0, 36, 10))),
             (.83, dict(bocca=.02, testa=(6, 0, 12), pos=(0, -.09 * k, .27 * k))), (1.0, dict(testa=(0, -12, -6), pos=(0, -.06 * k, .18 * k))), (1.12, dict(pos=(0, -.03 * k, .09 * k), testa=(-8, 0, 0), collo1=(10, 0, 0), collo2=(6, 0, 0), lombi=(0, 0, 0), As=(0, .06 * k, .16 * k, 35, 30), Ps=(0, 0, 0, 0, 0), Pd=(0, 0, 0, 0, 0))),
             (1.22, dict(As=(0, 0, 0, 0, 0), Ad=(0, .05 * k, .10 * k, 35, 30))), (1.35, F0)]
    r['attacca2'] = (1.35, lambda t: chiavi(balzo, t), False)
    colpo = [(0, F0), (.09, dict(pos=(-.03 * k, -.06 * k, -.07 * k), rot=(-3, 5, 5), torace=(-3, 7, 0), collo1=(-4, 12, 0), collo2=(-6, 10, 0), testa=(4, 16, 14), bocca=.9, orecchie=(-35, 0), coda=(10, 12), dorso=(4, 0, 0))), (.22, dict(pos=(-.01 * k, -.045 * k, -.05 * k), collo1=(16, -4, 0), testa=(-6, -5, -5), bocca=.5)), (.45, F0)]
    r['colpito'] = (.45, lambda t: chiavi(colpo, t), False)
    lar = getattr(m, 'FIANCO', .135); hb = m.G['bacino'][1]
    morte = [(0, F0), (.14, dict(pos=(-.02, -.06 * k, -.05 * k), rot=(-5, 4, 4), collo1=(-8, 10, 0), collo2=(-8, 8, 0), testa=(-14, 14, 10), bocca=1.1, orecchie=(-30, 0))),
             (.42, dict(pos=(.03 * k, -.24 * k, -.02 * k), rot=(6, 0, -14), collo1=(22, 0, -4), collo2=(12, 0, 0), testa=(2, 0, -6), bocca=.6, att=.0, As=(.03 * k, 0, .10 * k, -30, 0), Ad=(.02 * k, 0, .03 * k, 10, 0), Ps=(0, 0, .05 * k, -12, 0), Pd=(0, 0, .02 * k, -12, 0))),
             (.80, dict(pos=(-.30 * k, lar - hb, 0), rot=(0, 3, -88), lombi=(4, 0, 0), collo1=(4, 0, -10), collo2=(4, 0, -8), testa=(-6, 0, -4), att=1., bocca=.9, As=(.02 * k, .10 * k, .10 * k, 20, 25), Ad=(.03 * k, .04 * k, .22 * k, 5, 30), Ps=(.02 * k, .10 * k, .10 * k, 14, 20), Pd=(.03 * k, .05 * k, .02 * k, 10, 25), coda=(4, 0))),
             (.92, dict(pos=(-.31 * k, lar - hb + .022 * k, 0), rot=(0, 3, -84), collo1=(2, 0, -5), testa=(-10, 0, 4), Ad=(-.02 * k, .10 * k, .26 * k, 15, 30), Pd=(-.02 * k, .10 * k, .08 * k, 20, 25))),
             (1.06, dict(pos=(-.31 * k, lar - hb, 0), rot=(0, 3, -90), collo1=(3, 0, -11), testa=(-4, 0, -7), Ad=(.085 * k, .03 * k, .22 * k, 8, 30), Pd=(.08 * k, .05 * k, .00 * k, 12, 25), bocca=.75)), (1.6, dict(bocca=.65, testa=(-2, 0, -8), pos=(-.31 * k, lar - hb - .006 * k, 0)))]
    r['morte'] = (1.6, lambda t: chiavi(morte, t), False)
    if getattr(m, 'ULULA', True):
        su = dict(pos=(0, -.045 * k, -.05 * k), rot=(-4, 0, 0), lombi=(-2, 0, 0), torace=(-5, 0, 0), collo1=(-28, 0, 0), collo2=(-24, 0, 0), testa=(-26, 0, 0), bocca=.62, orecchie=(-34, 0), coda=(4, 0))
        ul = [(0, F0), (.45, dict(pos=(0, -.06 * k, -.02 * k), collo1=(28, 0, 0), collo2=(10, 0, 0), testa=(2, 0, 0), bocca=.05)), (1.05, su), (1.4, dict(testa=(-29, 5, 0), bocca=.72, collo2=(-25, 3, 0))), (1.9, dict(testa=(-27, -5, 0), bocca=.60, collo2=(-24, -3, 0))), (2.4, dict(testa=(-30, 0, 0), bocca=.70, collo2=(-25, 0, 0))), (2.75, dict(bocca=.3, testa=(-20, 0, 0))), (3.3, F0)]
        r['ululato'] = (3.3, lambda t: chiavi(ul, t), False)
    if hasattr(m, 'animazioni_proprie'): m.animazioni_proprie(r, F0, k, chiavi)
    return r

def cuoci(m, sk, fps=30):
    R = {}
    for n, (d, f, cic) in animazioni(m).items():
        N = max(2, round(d * fps)); t = np.linspace(0, d, N + 1); sk.scarto = 0.; P, Q, basso = [], [], 9.
        for x in t:
            p, q = sk.posa(f(x if not (cic and x == d) else 0.)); P.append(p); Q.append(q); basso = min(basso, *(v[1] for v in sk.P.values()))
        Q = np.array(Q)
        for i in range(1, len(Q)): Q[i][(Q[i] * Q[i - 1]).sum(1) < 0] *= -1
        R[n] = (t.astype(np.float32), np.array(P, np.float32), Q.astype(np.float32)); print(f'  {n}: {d:.2f}s, zampe troppo tese di {max(0, sk.scarto)*1000:.0f} mm, giuntura piu bassa {basso:.3f}')
    return R
