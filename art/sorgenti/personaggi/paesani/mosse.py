"""Movimenti dei paesani. Il respiro e lo spostarsi del peso vengono da movimenti CC0 (portati da guerriero/base.py); gesti, mani e attrezzi sono nostri."""
import os, sys, json, math
import numpy as np
from geo import *
from posa import *
QUI = os.path.dirname(os.path.abspath(__file__)); ANIM = [None]
def liscia01(x): x = np.clip(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10)
def chiavi(t, K, durata=None):
    """K: [(istante, valore, [modo])]. modo 's' morbido, 'g' accelera, 'l' lineare. Con durata il giro si chiude."""
    K = [(k[0], np.asarray(k[1], float), k[2] if len(k) > 2 else 's') for k in K]
    if durata: K = K + [(K[0][0] + durata, K[0][1], K[0][2])]; t = t if t >= K[0][0] else t + durata
    if t <= K[0][0]: return K[0][1]
    for (a, x, _), (b, y, m) in zip(K, K[1:]):
        if t <= b: u = (t - a) / max(b - a, 1e-6); u = liscia01(u) if m == 's' else (u ** 2.4 if m == 'g' else (1 - (1 - u) ** 2 if m == 'f' else u)); return x + (y - x) * u
    return K[-1][1]
_b = {}
def base(c, file, clip):
    """Scarti del movimento libero rispetto alla sua posizione media: bacino, busto, testa."""
    k = (c.nome, clip)
    if k not in _b:
        import importlib.util as iu; q = os.path.join(QUI, '../guerriero'); sys.path.append(q); sp = iu.spec_from_file_location('base_guerriero', os.path.join(q, 'base.py')); m = iu.module_from_spec(sp); sp.loader.exec_module(m); sys.path.remove(q); H = lambda n: c.ossa0[n][1]
        class Sk: pass
        sk = Sk(); sk.H = H; sk.gamba = np.linalg.norm(H('thigh_l') - H('calf_l')) + np.linalg.norm(H('calf_l') - H('foot_l')); B = m.Base(os.path.join(ANIM[0], file), clip, sk); _b[k] = (B.durata, B.fps, {n: getattr(B, n) - getattr(B, n)[:-1].mean(0) for n in ('bac', 'bacr', 'pet', 'tes')})
    return _b[k]
def scarto(c, t, clip='Idle_Loop', file='u1.json', durata=None):
    d, fps, v = base(c, file, clip); n = len(v['bac']); giri = max(1, round((durata or d) / d)); u = (t / (durata or d) * giri) % 1 * (n - 1); i = int(u); w = u - i; return {k: a[i] * (1 - w) + a[min(i + 1, n - 1)] * w for k, a in v.items()}
class Attore:
    def __init__(s, c): s.c = c; s.S = Solutore(c.ossa0); s.b = {**BASE, **c.sch['posa']}; s.D0, s.P0 = c.D0, c.P0
    def risolvi(s, p, segui=(1., 1.)):
        """segui: quanto la mano sinistra e la destra vanno con il petto (1) o restano ferme nel mondo (0)."""
        q = {**s.b, **p}; D, P = s.S.risolvi(q); D0, P0 = s.D0['spine_03'], s.P0['spine_03']; Rt = D['spine_03'] @ D0.T
        for k, w in zip('ld', segui):
            if w <= 0: continue
            R = meta(Rt, w); q['m' + k] = np.asarray(q['m' + k], float) * (1 - w) + (P['spine_03'] + Rt @ (np.asarray(q['m' + k], float) - P0)) * w
            for j in 'dn': q[j + k] = R @ np.asarray(q[j + k], float)
        return s.S.risolvi(q)
    def punto(s, D, P, osso, q): return P[osso] + D[osso] @ s.D0[osso].T @ (np.asarray(q) - s.P0[osso])
    def porta(s, p, mano, q, dove, segui=(1., 1.), giri=4):
        """Sposta il polso finché il punto q (attaccato alla mano nella posa di base) arriva in 'dove'."""
        p = dict(p); w = 'l' if mano == 'l' else 'd'; p.setdefault('m' + w, s.b['m' + w]); p['m' + w] = np.array(p['m' + w], float)
        for _ in range(giri): D, P = s.risolvi(p, segui); p['m' + w] = p['m' + w] + np.asarray(dove) - s.punto(D, P, 'hand_' + mano, q)
        return p
    def con(s, e, k=1., testa=(0, 0, 0), bus=(0, 0, 0), **altro):
        """Posa di base più lo scarto del movimento libero."""
        b = s.b; return {'bac': np.array(b['bac']) + e['bac'] * k, 'bacr': np.array(b['bacr']) + e['bacr'] * k * .8, 'bus': np.array(b['bus']) + (e['pet'] - e['bacr']) * k * .8 + np.array(bus, float), 'tes': np.array(b['tes']) + e['tes'] * k * .5 + np.array(testa, float), **altro}
def vento(durata, amp=2.2, n=2, f=0.):
    """Orli che si muovono appena: ogni lato con il suo ritardo."""
    w = 2 * math.pi / durata; return lambda t: {k: (amp * (.6 * math.sin(w * n * t + a + f) + .4 * math.sin(w * (n + 1) * t + 2 * a)) * m[0], amp * (.5 * math.sin(w * n * t + a + 1 + f)) * m[1], 0) for k, a, m in (('gonna_f', 0, (1, .3)), ('gonna_l', 1.4, (.3, 1)), ('gonna_d', 2.8, (1, .3)), ('gonna_r', 4.1, (.3, 1)))}
def res(t, durata, n): return .5 - .5 * math.cos(2 * math.pi * n * t / durata)

# ------------------------------------------------------------------ fermi
def custode(a):
    T = 7.5; guarda = [(0, (0, 0, 0)), (1.2, (0, 0, 0)), (2.3, (-3, 2, 20)), (3.8, (-3, 2, 18)), (5.0, (1, -1, -12)), (6.2, (1, -1, -10)), (7.4, (0, 0, 0))]
    def f(t): e = scarto(a.c, t, durata=T); return a.risolvi(a.con(e, .8, chiavi(t, guarda), chiavi(t, guarda) * .10, res=res(t, T, 2)))
    def s(t): k = chiavi(t, [(0, 0), (.75, 1), (1.35, 1), (2.4, 0)]); return a.risolvi(a.con(scarto(a.c, t, durata=T), .8 * (1 - k), (24 * k, 0, 0), (26 * k, 0, 0), bacr=(7 * k, 0, 0), res=0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.4, ciclo=False, f=s))
def mercante_generale(a):
    T = 7.5; b = a.b; M, Dd, N = map(np.array, (b['md'], b['dd'], b['nd'])); W = lambda w: M + np.array(w); guarda = [(0, (0, 0, 0)), (1.0, (-2, 4, 10)), (2.4, (3, -3, -8)), (3.6, (-3, 3, 12)), (5.2, (2, 0, 22)), (6.4, (0, 0, 4))]
    mano = [(0, W((0, 0, 0))), (.8, W((.00, -.05, .13))), (1.25, W((-.07, -.06, .10))), (1.7, W((.03, -.09, .15))), (2.3, W((-.08, -.04, .11))), (3.0, W((0, -.01, .01))), (4.6, W((0, 0, 0))), (5.4, W((.02, -.05, .10))), (6.1, W((-.05, -.05, .08))), (7.0, W((0, 0, 0)))]
    palmo = [(0, N), (.8, (.5, .1, .9)), (1.25, (.2, -.2, 1)), (1.7, (.7, .1, .7)), (2.3, (.1, -.2, 1)), (3.0, N), (4.6, N), (5.4, (.4, 0, .9)), (7.0, N)]
    def f(t): e = scarto(a.c, t, 'Idle_Talking_Loop', durata=T); g = chiavi(t, guarda, T); return a.risolvi(a.con(e, .7, g, g * .15, md=chiavi(t, mano, T), nd=chiavi(t, palmo, T), res=res(t, T, 2)), (1, .8))
    def s(t): k = chiavi(t, [(0, 0), (.6, 1), (1.5, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, durata=T), .0, (16 * k, 0, 0), (17 * k, 0, 0), md=M + k * np.array((.17, -.03, .16)), dd=mix_(Dd, (.9, -.25, .15), k), nd=mix_(N, (0, 1, .25), k), res=0), (1, .7))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.5, ciclo=False, f=s))
def mix_(a, b, k): return norm(np.asarray(a, float) * (1 - k) + np.asarray(b, float) * k)
def maestro_armi(a):
    T = 7.5; guarda = [(0, (0, 0, 0)), (1.6, (0, 0, 2)), (2.6, (-2, 0, -26)), (4.2, (-2, 0, -24)), (5.4, (1, 0, 18)), (6.6, (1, 0, 16))]
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); return a.risolvi(a.con(e, .8, g, g * .15, res=res(t, T, 2)), (1, 0))
    m = np.array(a.b['ml'], float)
    def s(t): k = chiavi(t, [(0, 0), (.55, 1), (1.5, 1), (2.3, 0)]); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (17 * k, 0, 0), (7 * k, 0, 0), ml=m * (1 - k) + np.array((.02, -.27, 1.36)) * k + math.sin(math.pi * k) * np.array((.08, -.16, 0)), dl=mix_(norm(np.array((.1, -.3, -1.))), (-1, -.1, .25), k), nl=mix_((-1, 0, 0), (0, 1, .1), k), cl=np.array(a.b['cl']) * (1 - k) + .97 * k, res=0), (1, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.3, ciclo=False, f=s))
def mercante_stoffe(a):
    T = 7.5; b = a.b; M = np.array(b['md'], float); W = lambda *w: M + np.array(w)
    # la destra liscia la stoffa sull'avambraccio sinistro, la solleva, la guarda, poi alza gli occhi
    mano = [(0, W(0, 0, 0)), (.9, W(.13, .02, -.035)), (1.5, W(.02, -.02, .03)), (2.3, W(.14, .01, -.03)), (2.9, W(.01, -.03, .04)), (4.2, W(-.03, -.03, .05)), (5.4, W(0, -.01, .01)), (6.4, W(.10, .02, -.03)), (7.1, W(.01, -.01, .02))]; guarda = [(0, (0, 0, 0)), (1.5, (3, 2, 5)), (2.9, (0, 0, 0)), (3.5, (-13, 3, 16)), (5.0, (-13, 4, 20)), (5.8, (0, 0, 2))]
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); return a.risolvi(a.con(e, .9, g, g * .10, md=chiavi(t, mano, T), res=res(t, T, 2)))
    def s(t): k = chiavi(t, [(0, 0), (.7, 1), (1.4, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (15 * k, 6 * k, 0), (17 * k, 0, 0), md=M + k * np.array((.05, .06, .16)), dd=mix_(b['dd'], (.55, -.1, .85), k), nd=mix_(b['nd'], (.3, .95, 0), k), res=0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
def passante(a):
    T = 7.5; guarda = [(0, (0, 0, 0)), (1.4, (2, 2, 6)), (2.8, (-3, -2, -14)), (4.4, (-2, -2, -12)), (5.6, (3, 3, 8)), (6.8, (0, 0, 2))]; b = a.b; M = np.array(b['md'], float)
    def f(t): e = scarto(a.c, t, 'Idle_Talking_Loop', durata=T); g = chiavi(t, guarda, T); h = chiavi(t, [(0, 0), (1.0, 0), (1.9, 1), (2.7, .7), (3.4, 1), (4.6, 0)], T); return a.risolvi(a.con(e, .7, g, g * .12, md=M + h * np.array((.03, -.17, .20)), dd=mix_(b['dd'], (.2, -1, .25), h), nd=mix_(b['nd'], (.3, .2, 1), h), res=res(t, T, 2)))
    def s(t): k = chiavi(t, [(0, 0), (.7, 1), (1.4, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, 'Idle_Talking_Loop', durata=T), 0, (15 * k, 4 * k, 0), (16 * k, 0, 0), res=0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
INCUDINE = V(.02, -.735, .905)      # punto del colpo davanti al fabbro: lo usa anche paesani.ts per metterlo al suo posto
def fabbro(a):
    """Tre colpi, poi gira il pezzo e lo guarda. Il martello cade davvero sull'incudine."""
    T = 5.6; col = [.95, 1.95, 2.95]; e0, X0 = a.c.martello; faccia = e0 + X0 * .085; tip = a.c.tenaglia[0]; b = a.b; S = np.array(b['md'], float); su = V(-.42, -.25, 1.40); giu = V(-.02, -.44, 1.09); dgiu, dsu = V(.05, -.28, -1), V(.10, -.50, .85); ngiu, nsu = V(1, 0, 0), V(.95, .1, 0)
    # posa della mano al colpo: il polso si aggiusta finché la faccia tocca il ferro
    def posa(t, m, dd, nd, k, giro=0., testa=(0, 0, 0)):
        """k: 0 = martello alto, 1 = a segno"""
        e = scarto(a.c, t, durata=T); return a.con(e, .4, testa, (9 * k - 5, 0, 10 * k - 9 * (1 - k)), bacr=np.array(b['bacr']) + (3 * k, 0, -4 + 5 * k), bac=np.array(b['bac']) + e['bac'] * .4 + V(0, -.015 * k, .012 * (1 - k) - .012 * k), md=m, dd=dd, nd=nd, res=0)
    pc = a.porta(posa(0, giu, dgiu, ngiu, 1), 'r', faccia, INCUDINE + V(0, 0, .012), (0, 0), 6); giu = pc['md']; tL = INCUDINE + V(.03, .03, .018)
    K, KD, KN, KK = [], [], [], []
    for i, tc in enumerate(col): K += [(tc - .42, su, 's'), (tc, giu, 'g'), (tc + .10, giu + V(0, .02, .055), 'f'), (tc + .16, giu + V(0, .02, .05), 's')]; KD += [(tc - .42, dsu, 's'), (tc, dgiu, 'g'), (tc + .10, dgiu + V(0, -.12, .1), 'f'), (tc + .16, dgiu + V(0, -.1, .1))]; KK += [(tc - .42, 0, 's'), (tc, 1, 'g'), (tc + .16, .92, 's')]
    ri = V(-.24, -.36, 1.12); dri = V(.1, -.9, -.45); K += [(3.7, ri), (4.9, ri)]; KD += [(3.7, dri), (4.9, dri)]; KK += [(3.7, .55), (4.9, .5)]; giro = [(3.2, 0), (3.8, 1), (4.5, 1), (5.0, 0)]
    def f(t):
        k = float(chiavi(t, KK, T)); g = float(chiavi(t, giro)); p = posa(t, chiavi(t, K, T), norm(chiavi(t, KD, T)), mix_(nsu, ngiu, k), k, testa=(6 * g, 0, 8 * g)); p['nl'] = asse(V(-.95, -.3, -.1), 1.1 * g) @ np.array(b['nl'], float); D, P = a.risolvi(p, (0, 0)); p = a.porta(p, 'l', tip, tL + V(0, .05, .07) * g, (0, 0), 3); return a.risolvi(p, (0, 0))
    q0 = f(0.); 
    def s(t):
        k = float(chiavi(t, [(0, 0), (.6, 1), (1.5, 1), (2.3, 0)])); p = posa(0, chiavi(0, K, T) * (1 - k) + V(-.30, -.36, 1.22) * k, mix_(norm(chiavi(0, KD, T)), (.1, -.7, .7), k), mix_(nsu, ngiu, 0 if k else 0), .45, testa=(-14 * k + 10 * math.sin(math.pi * np.clip((t - .7) / .7, 0, 1)), 0, 6 * k)); p = a.porta(p, 'l', tip, tL, (0, 0), 3); return a.risolvi(p, (0, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, eventi=[[tc, 'martello'] for tc in col], gonna=lambda t: {k: ((5 if k == 'gonna_f' else -3 if k == 'gonna_d' else 0) * -float(chiavi(t - .06 if t > .06 else t, KK, T)) * .8, 0, 0) for k in ('gonna_f', 'gonna_d')}), saluto=dict(durata=2.3, ciclo=False, f=s))
CHI = dict(guardia='maestro_armi', mercante_armi='mercante_generale', passante_a='mercante_generale', passante_b='passante')
def tutte(c): return globals()[CHI.get(c.nome, c.nome)](Attore(c))
