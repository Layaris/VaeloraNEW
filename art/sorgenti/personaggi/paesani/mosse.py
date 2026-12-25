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
    T = 8.8; guarda = [(0, (0, 0, 0)), (1.2, (0, 0, 0)), (2.3, (-3, 2, 20)), (3.8, (-3, 2, 18)), (5.0, (1, -1, -12)), (6.2, (1, -1, -10)), (7.4, (0, 0, 0))]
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
    T = 8.0; b = a.b; M = np.array(b['md'], float); W = lambda *w: M + np.array(w)
    # la destra liscia la stoffa sull'avambraccio sinistro, la solleva, la guarda, poi alza gli occhi
    mano = [(0, W(0, 0, 0)), (.9, W(.13, .02, -.035)), (1.5, W(.02, -.02, .03)), (2.3, W(.14, .01, -.03)), (2.9, W(.01, -.03, .04)), (4.2, W(-.03, -.03, .05)), (5.4, W(0, -.01, .01)), (6.4, W(.10, .02, -.03)), (7.1, W(.01, -.01, .02))]; guarda = [(0, (0, 0, 0)), (1.5, (3, 2, 5)), (2.9, (0, 0, 0)), (3.5, (-13, 3, 16)), (5.0, (-13, 4, 20)), (5.8, (0, 0, 2))]
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); return a.risolvi(a.con(e, .9, g, g * .10, md=chiavi(t, mano, T), res=res(t, T, 2)))
    def s(t): k = chiavi(t, [(0, 0), (.7, 1), (1.4, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (15 * k, 6 * k, 0), (17 * k, 0, 0), md=M + k * np.array((.05, .06, .16)), dd=mix_(b['dd'], (.55, -.1, .85), k), nd=mix_(b['nd'], (.3, .95, 0), k), res=0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
def passante(a):
    T = 6.9; guarda = [(0, (0, 0, 0)), (1.4, (2, 2, 6)), (2.8, (-3, -2, -14)), (4.4, (-2, -2, -12)), (5.6, (3, 3, 8)), (6.8, (0, 0, 2))]; b = a.b; M = np.array(b['md'], float)
    def f(t): e = scarto(a.c, t, 'Idle_Talking_Loop', durata=T); g = chiavi(t, guarda, T); h = chiavi(t, [(0, 0), (1.0, 0), (1.9, 1), (2.7, .7), (3.4, 1), (4.6, 0)], T); return a.risolvi(a.con(e, .7, g, g * .12, md=M + h * np.array((.03, -.17, .20)), dd=mix_(b['dd'], (.2, -1, .25), h), nd=mix_(b['nd'], (.3, .2, 1), h), res=res(t, T, 2)))
    def s(t): k = chiavi(t, [(0, 0), (.7, 1), (1.4, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, 'Idle_Talking_Loop', durata=T), 0, (15 * k, 4 * k, 0), (16 * k, 0, 0), res=0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
INCUDINE = V(.02, -.735, .905)      # punto del colpo davanti al fabbro: lo usa anche paesani.ts per metterlo al suo posto
def fabbro(a):
    """Quattro colpi pieni: il martello sale sopra la spalla destra, a lato della testa, e cade sul ferro tenuto fermo dalle tenaglie. Poi una pausa: gira il pezzo e lo guarda, con il martello basso al fianco."""
    T = 6.4; col = [.95, 1.90, 2.85, 3.80]; e0, X0 = a.c.martello; faccia = e0 + X0 * .085; tip = a.c.tenaglia[0]; b = a.b; S = np.array(b['md'], float); su = V(-.47, .02, 1.70); via = V(-.42, -.50, 1.66); giu = V(-.02, -.44, 1.09); dgiu, dsu = V(.05, -.28, -1), V(.10, -.88, .46); ngiu, nsu = V(1, 0, 0), V(.97, .12, 0); gsu, ggiu = V(-1, .25, -.25), V(-1, .5, -.2)
    def posa(t, m, dd, nd, k, testa=(0, 0, 0)):
        """k: 0 = martello alto, 1 = a segno. Il busto si apre a destra e si raddrizza per caricare, poi va dietro al colpo."""
        e = scarto(a.c, t, durata=T); return a.con(e, .4, testa, (13 * k - 9, -3 * (1 - k), 12 * k - 13 * (1 - k)), bacr=np.array(b['bacr']) + (4 * k - 1, 0, -6 + 8 * k), bac=np.array(b['bac']) + e['bac'] * .4 + V(-.012 * (1 - k), .012 * (1 - k) - .018 * k, .012 * (1 - k) - .020 * k), md=m, dd=dd, nd=nd, gor=gsu * (1 - k) + ggiu * k, sd=.10 * (1 - k), res=0)
    pc = a.porta(posa(0, giu, dgiu, ngiu, 1), 'r', faccia, INCUDINE + V(0, 0, .012), (0, 0), 8); giu = pc['md']; tL = INCUDINE + V(.03, .03, .018)
    arco = lambda u: su * (1 - u) ** 2 + 2 * via * u * (1 - u) + giu * u ** 2      # la mano gira intorno alla spalla, mai davanti al viso
    KU = []
    for tc in col: KU += [(tc - .46, 0, 's'), (tc - .34, 0, 's'), (tc, 1, 'g'), (tc + .07, .90, 'f'), (tc + .13, .92, 's')]
    ri = V(-.36, -.30, 1.02); dri = V(.05, -.55, -.85); KR = [(4.0, 0), (4.55, 1), (5.75, 1), (T + col[0] - .46, 0)]; giro = [(4.1, 0), (4.6, 1), (5.4, 1), (5.9, 0)]
    def f(t):
        u = float(chiavi(t, KU, T)); w = float(chiavi(t if t >= col[0] - .46 else t + T, KR)); g = float(chiavi(t, giro)); m, dd = arco(u), mix_(dsu, dgiu, u); m = m * (1 - w) + ri * w; dd = mix_(dd, dri, w); k = u * (1 - w) + .60 * w
        p = posa(t, m, dd, mix_(nsu, ngiu, k), k, testa=(3 * (1 - k) + 7 * g, 0, 5 * (1 - k) + 6 * g)); p['nl'] = asse(V(-.95, -.3, -.1), 1.0 * g) @ np.array(b['nl'], float); p = a.porta(p, 'l', tip, tL + V(.01, .05, .10) * g, (0, 0), 4); return a.risolvi(p, (0, 0))
    def s(t):
        k = float(chiavi(t, [(0, 0), (.6, 1), (1.5, 1), (2.3, 0)])); u = float(chiavi(0, KU, T)); w0 = float(chiavi(T, KR)); m, dd = arco(u) * (1 - w0) + ri * w0, mix_(mix_(dsu, dgiu, u), dri, w0); k0 = u * (1 - w0) + .60 * w0; kk = k0 * (1 - k) + .5 * k
        p = posa(0, m * (1 - k) + (ri + V(-.04, .02, .02)) * k, mix_(dd, dri, k), mix_(nsu, ngiu, kk), kk, testa=(3 * (1 - k0) * (1 - k) - 15 * k + 12 * math.sin(math.pi * np.clip((t - .7) / .7, 0, 1)), 0, 5 * (1 - k0) * (1 - k) + 6 * k)); p = a.porta(p, 'l', tip, tL, (0, 0), 4); return a.risolvi(p, (0, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, eventi=[[tc, 'martello'] for tc in col], gonna=lambda t: {k: ((5 if k == 'gonna_f' else -3 if k == 'gonna_d' else 0) * -float(chiavi(t - .06 if t > .06 else t, KU, T)) * .8, 0, 0) for k in ('gonna_f', 'gonna_d')}), saluto=dict(durata=2.3, ciclo=False, f=s))
def guardia(a):
    """Di guardia: scruta lontano, da una parte e dall'altra, ognuna con il suo tempo; ogni tanto si raddrizza e rinsalda la presa."""
    T = 9.6; b = a.b; guarda = [(0, (0, 0, 0)), (1.0, (0, 0, 0)), (2.0, (-3, 0, 30)), (4.1, (-4, 0, 34)), (5.0, (0, 0, 0)), (5.8, (5, 0, -4)), (6.4, (0, 0, -22)), (8.2, (-1, 0, -25)), (9.2, (0, 0, 0))]; dritto = [(0, 0), (4.9, 0), (5.6, 1), (6.5, 1), (7.6, 0)]
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, dritto, T)); return a.risolvi(a.con(e, .8, g, g * .22 + np.array((-3 * k, 0, 0)), bac=np.array(b['bac']) + e['bac'] * .8 + V(.012 * k, 0, .006 * k), res=res(t, T, 2)), (1, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=maestro_armi(a)['saluto'])
def viandante(a):
    """Si riposa sul bastone: guarda la strada, si china un poco sul peso, si sistema lo spallaccio della gerla con uno strappo."""
    T = 8.4; b = a.b; M = np.array(b['ml'], float); guarda = [(0, (0, 0, 0)), (1.4, (-6, 0, 20)), (3.2, (-8, 0, 24)), (4.2, (3, 0, 2)), (5.2, (6, 3, -8)), (6.4, (0, -2, -16)), (7.6, (0, 0, 0))]; strappo = [(0, 0), (3.9, 0), (4.5, -.5), (4.85, 1), (5.2, .55), (5.7, 1), (6.4, 0)]
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, strappo, T)); return a.risolvi(a.con(e, .8, g, g * .12 + np.array((2.5 * k, 0, 0)), bac=np.array(b['bac']) + e['bac'] * .8 + V(0, 0, -.010 * k), ml=M + k * V(-.004, -.012, .030), sl=.10 * max(k, 0), res=res(t, T, 2)), (1, 0))
    def s(t): k = chiavi(t, [(0, 0), (.7, 1), (1.4, 1), (2.5, 0)]); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (17 * k, 0, 0), (11 * k, 0, 0), res=0), (1, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
def armaiolo(a):
    """Vecchio mestiere, poche parole: si liscia la barba pensando, poi rimette la mano alla cintura."""
    T = 9.0; b = a.b; M, Dd, N = map(lambda q: np.array(q, float), (b['md'], b['dd'], b['nd'])); C = a.c.capo; punta = C.posa(V(0, C.naso[1] + .012, C.mento - .055)); D0, P0 = a.P0['index_02_r'], None
    guarda = [(0, (0, 0, 0)), (1.2, (0, 0, 12)), (2.4, (3, 3, 4)), (4.6, (2, 4, -10)), (5.6, (6, 0, -4)), (6.8, (0, 0, 14)), (8.2, (0, 0, 4))]; su = [(0, 0), (1.3, 0), (2.3, 1), (4.9, 1), (5.8, 0)]; lis = [(0, 0), (2.5, 0), (3.1, 1), (3.5, .1), (4.1, 1), (4.5, .1)]; dt, nt = norm(V(.42, -.10, .90)), norm(V(.55, .75, -.10))
    p0 = a.porta({**b, 'dd': dt, 'nd': nt, 'cd': (.45, .55, .65, .75, .35), 'md': punta + V(-.04, -.05, -.10)}, 'r', D0, punta, (0, 0), 8); alto_ = np.array(p0['md'])
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, su, T)); l = float(chiavi(t, lis, T)); m = M * (1 - k) + (alto_ + l * V(.004, -.014, -.050)) * k + math.sin(math.pi * k) * V(-.05, -.09, 0); return a.risolvi(a.con(e, .7, g, g * .12, md=m, dd=mix_(Dd, dt, k), nd=mix_(N, nt, k), cd=np.array(b['cd']) * (1 - k) + np.array((.45, .55, .65, .75, .35)) * k, res=res(t, T, 2)), (1, 1 - k * .6))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=mercante_generale(a)['saluto'])
CHI = dict(guardia='guardia', mercante_armi='armaiolo', passante_a='viandante', passante_b='passante')
def tutte(c):
    import mosse_nuovi; n = CHI.get(c.nome, c.nome); return (getattr(mosse_nuovi, n, None) or globals()[n])(Attore(c))
