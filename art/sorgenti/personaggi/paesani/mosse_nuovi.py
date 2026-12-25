"""I gesti di chi serve alle missioni e ai mestieri. Stesse regole di mosse.py: 'fermo' in cerchio, 'saluto' una volta sola."""
import math
import numpy as np
from geo import *
from posa import *
from mosse import chiavi, scarto, vento, res, mix_
def capitano(a):
    """Le mani restano sul pomo: respira largo, scruta la strada, sposta il peso. Il saluto è un inchino breve con il pugno al petto."""
    T = 10.4; b = a.b; guarda = [(0, (0, 0, 0)), (1.4, (0, 0, 0)), (2.6, (-3, 0, 28)), (4.6, (-4, 0, 30)), (5.8, (2, 0, 2)), (7.0, (-1, 0, -24)), (9.0, (-2, 0, -26)), (10.1, (0, 0, 0))]; peso = [(0, 0), (3.0, 0), (4.4, 1), (7.6, 1), (9.2, 0)]; M = np.array(b['ml'], float); petto = V(.045, -.285, 1.395)
    def f(t): e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, peso, T)); return a.risolvi(a.con(e, .55, g, g * .14, bac=np.array(b['bac']) + e['bac'] * .55 + V(.014 * k, 0, -.003 * k), res=res(t, T, 2)), (0, 0))
    def s(t): k = float(chiavi(t, [(0, 0), (.65, 1), (1.6, 1), (2.6, 0)])); q = float(chiavi(t, [(0, 0), (.5, 0), (1.1, 1), (1.5, 1), (2.3, 0)])); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (15 * q, 0, 0), (6 * q, 0, 0), ml=M * (1 - k) + petto * k + math.sin(math.pi * k) * V(.07, -.07, .02), dl=mix_(b['dl'], (-1, -.08, .22), k), nl=mix_(b['nl'], (0, 1, .1), k), cl=np.array(b['cl']) * (1 - k) + .96 * k, res=0), (0, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.8)), saluto=dict(durata=2.6, ciclo=False, f=s))
def maestro_vie(a):
    """Alza la lanterna verso chi arriva, la riabbassa, e intanto fa scorrere i grani tra le dita."""
    T = 9.0; b = a.b; M, L = np.array(b['md'], float), np.array(b['ml'], float); su = [(0, 0), (1.2, 0), (2.6, 1), (4.6, 1), (6.2, 0)]; guarda = [(0, (0, 0, 0)), (1.0, (3, 0, 4)), (2.6, (-3, 0, -20)), (4.6, (-4, 0, -22)), (5.8, (0, 0, 0)), (7.0, (6, 3, 12)), (8.2, (5, 2, 8))]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, su, T)); w = 2 * math.pi * t / T; gr = (t * 6 / T) % 1; sc = math.sin(math.pi * gr) ** 2
        return a.risolvi(a.con(e, .75, g, g * .14, md=M + k * V(-.03, -.09, .22) + V(.004 * math.sin(2 * w), 0, 0), ml=L + V(0, -.004 * sc, -.022 * sc), cl=np.array(b['cl']) + np.array((.12, .10, .05, 0, .10)) * sc, sd=.08 * k, res=res(t, T, 2)), (1, .3))
    def s(t): k = float(chiavi(t, [(0, 0), (.8, 1), (1.6, 1), (2.7, 0)])); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (16 * k, 0, 0), (15 * k, 0, 0), md=M + k * V(-.02, -.06, .10), res=0), (1, .3))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.7, ciclo=False, f=s))
def saggio(a):
    """Segue le righe con il dito, si ferma, alza gli occhi a pensare e riprende."""
    T = 11.2; b = a.b; C, X, Y, N = a.c.libro; D0, P0 = a.D0, a.P0; punta = P0['index_03_r'] + norm(P0['index_03_r'] - P0['index_02_r']) * .020; p_ = lambda x, y, h=.018: C + X * x + Y * y + N * h
    righe = [(0, p_(-.030, -.055)), (1.7, p_(-.118, -.055), 'l'), (2.1, p_(-.030, -.030, .035)), (3.8, p_(-.118, -.030), 'l'), (4.2, p_(-.030, -.005, .035)), (5.5, p_(-.092, -.005), 'l'), (8.2, p_(-.092, -.005)), (9.4, p_(-.118, -.005), 'l'), (10.2, p_(-.060, -.050, .050)), (10.9, p_(-.030, -.055))]
    guarda = [(0, (0, 0, 3)), (1.7, (0, 0, -3)), (2.1, (0, 0, 3)), (3.8, (1, 0, -3)), (4.2, (1, 0, 3)), (5.5, (1, 0, -2)), (6.3, (-19, 2, 12)), (7.5, (-20, 3, 15)), (8.4, (1, 0, -2)), (10.9, (0, 0, 3))]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); p = a.con(e, .6, g, (0, 0, 0), res=res(t, T, 3)); D, P = a.risolvi(p, (1, 1)); d = a.punto(D, P, 'hand_l', chiavi(t, righe, T)); return a.risolvi(a.porta(p, 'r', punta, d, (1, 0), 4), (1, 0))
    def s(t):
        k = float(chiavi(t, [(0, 0), (.7, 1), (1.7, 1), (2.7, 0)])); q = float(chiavi(t, [(0, 0), (.9, 0), (1.3, 1), (1.7, 0)])); p = a.con(scarto(a.c, 0, durata=T), 0, (-19 * k + 13 * q, 0, 3 * (1 - k)), (-5 * k + 5 * q, 0, 0), res=0); D, P = a.risolvi(p, (1, 1)); return a.risolvi(a.porta(p, 'r', punta, a.punto(D, P, 'hand_l', p_(-.030, -.055, .018 + .03 * k)), (1, 0), 4), (1, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.7, ciclo=False, f=s))
def stalliere(a):
    """Dondola il secchio, si guarda attorno, si scrolla la corda sulla spalla. Saluta a mano aperta."""
    T = 8.2; b = a.b; M, L = np.array(b['md'], float), np.array(b['ml'], float); guarda = [(0, (0, 0, 0)), (1.2, (-3, 3, 16)), (2.8, (-3, 4, 20)), (3.7, (12, 0, -14)), (4.9, (13, 0, -16)), (5.8, (-2, -3, -6)), (7.4, (0, 0, 0))]; scr = [(0, 0), (5.6, 0), (6.0, 1), (6.5, 0)]; agita = [(0, .25), (3.4, .25), (4.0, 1), (4.8, 1), (5.8, .25)]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, scr, T)); q = float(chiavi(t, agita, T)); w = 2 * math.pi * t / T; o = .10 * q * math.sin(5 * w)
        return a.risolvi(a.con(e, .9, g, g * .14 + np.array((-2 * k, 0, 0)), md=M + V(0, .10 * o, .05 * (q - .25)), dd=norm(np.array(b['dd'], float) + V(0, .55 * o, 0)), ml=L + k * V(.004, -.012, .030), sl=.12 * k, res=res(t, T, 2)), (1, .6))
    def s(t):
        k = float(chiavi(t, [(0, 0), (.55, 1), (1.75, 1), (2.5, 0)])); o = math.sin((t - .5) * 2 * math.pi * 1.9) * k; m = L * (1 - k) + V(.40, -.20, 1.60) * k + math.sin(math.pi * k) * V(.10, -.10, 0)
        return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (-3 * k, 4 * k, 0), (-2 * k, 0, 0), ml=m + V(.035 * o, 0, 0), dl=mix_(b['dl'], (.10 + .34 * o, -.10, 1), k), nl=mix_(b['nl'], (0, -1, 0), k), cl=np.array(b['cl']) * (1 - k) + np.array((.06, .06, .08, .12, .05)) * k, gol=np.array(b['gol'], float) * (1 - k) + V(1, .3, -.6) * k, res=0), (1, .6))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.5, ciclo=False, f=s))
# ------------------------------------------------------------------ i mestieri
def pescatore(a):
    """Guarda l'acqua lontana, tira su i pesci per controllarli, torna appoggiato alla canna."""
    T = 9.2; b = a.b; M, L = np.array(b['md'], float), np.array(b['ml'], float); guarda = [(0, (0, 0, 0)), (1.2, (-4, 0, 22)), (3.0, (-5, 0, 26)), (4.2, (12, 0, 24)), (5.8, (13, 2, 22)), (7.0, (0, -2, -8)), (8.6, (0, 0, 0))]; su = [(0, 0), (3.2, 0), (4.4, 1), (5.7, 1), (7.0, 0)]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, su, T)); w = 2 * math.pi * t / T
        return a.risolvi(a.con(e, .8, g, g * .12, ml=L + k * V(-.02, -.12, .20) + V(0, .004 * math.sin(3 * w), 0), dl=mix_(b['dl'], (-.10, -.95, -.30), k), nl=mix_(b['nl'], (-.98, -.05, -.15), k), sl=.06 * k, res=res(t, T, 2)), (1, 0))
    def s(t):
        k = float(chiavi(t, [(0, 0), (.6, 1), (1.6, 1), (2.6, 0)])); o = math.sin((t - .5) * 2 * math.pi * 1.6) * k
        return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (12 * k, 3 * k, 0), (10 * k, 0, 0), ml=L + k * V(.03, -.16, .32 + .02 * o), dl=mix_(b['dl'], (-.05, -1, -.05), k), nl=mix_(b['nl'], (-1, 0, -.05), k), gol=np.array(b['gol'], float) * (1 - k) + V(1, .3, -.6) * k, res=0), (1, 0))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.6)), saluto=dict(durata=2.6, ciclo=False, f=s))
def minatore(a):
    """Respira pesante, fa saltare il piccone sulla spalla per sistemarlo, si guarda attorno. Saluta portando la mano al lume."""
    T = 8.0; b = a.b; M, L = np.array(b['md'], float), np.array(b['ml'], float); guarda = [(0, (0, 0, 0)), (1.2, (-2, 0, 18)), (2.8, (-2, 0, 20)), (4.0, (4, 0, -4)), (5.2, (2, 0, -16)), (6.8, (0, 0, -10)), (7.8, (0, 0, 0))]; salto = [(0, 0), (3.6, 0), (3.95, -.5), (4.2, 1), (4.5, -.15), (4.9, 0)]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, salto, T)); return a.risolvi(a.con(e, .9, g, g * .12 + np.array((-1.5 * k, 0, 0)), bac=np.array(b['bac']) + e['bac'] * .9 + V(0, 0, .010 * min(k, 0)), md=M + V(0, -.004, .030) * k, res=res(t, T, 3)), (1, 1))
    def s(t):
        k = float(chiavi(t, [(0, 0), (.7, 1), (1.5, 1), (2.5, 0)])); C = a.c.capo; m = C.posa(V(.105, C.oc['l'][1] - .030, C.ez + .030)); q = float(chiavi(t, [(0, 0), (.6, 0), (1.1, 1), (1.6, 0)]))
        return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (10 * q, 0, 0), (7 * q, 0, 0), ml=L * (1 - k) + (np.array(m) + V(.125, -.02, -.055)) * k + math.sin(math.pi * k) * V(.08, -.06, 0), dl=mix_(b['dl'], (-.85, .10, .50), k), nl=mix_(b['nl'], (.15, .35, -.92), k), cl=np.array(b['cl']) * (1 - k) + np.array((.15, .15, .18, .22, .15)) * k, gol=np.array(b['gol'], float) * (1 - k) + V(1, -.1, -.4) * k, res=0), (1, 1))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T, 2.4)), saluto=dict(durata=2.5, ciclo=False, f=s))
def gioielliere(a):
    """Gira la pietra tra le dita davanti alla lente, poi alza gli occhi su chi passa. Saluta offrendola."""
    T = 9.6; b = a.b; M, Dd, N = (np.array(b[k], float) for k in ('md', 'dd', 'nd')); guarda = [(0, (0, 0, 0)), (4.2, (1, 1, -1)), (5.2, (-5, -2, 16)), (7.2, (-5, -2, 20)), (8.6, (0, 0, 0))]; giu = [(0, 0), (4.4, 0), (5.4, 1), (7.4, 1), (8.8, 0)]; gira = [(0, 0), (.8, 0), (1.6, 1), (2.4, -.6), (3.4, .8), (4.4, 0)]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); k = float(chiavi(t, giu, T)); r = float(chiavi(t, gira, T)); R = asse(Dd, .50 * r); return a.risolvi(a.con(e, .6, g, g * .12, md=M + k * V(-.01, -.03, -.055) + V(0, 0, .006 * r), nd=R @ N, res=res(t, T, 2)), (1, 1))
    def s(t): k = float(chiavi(t, [(0, 0), (.7, 1), (1.6, 1), (2.7, 0)])); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (15 * k, -5 * k, 10 * k), (15 * k, 0, 3 * k), md=M + k * V(.015, -.065, -.025), dd=mix_(Dd, mix_(Dd, (.10, -.90, .42), .5), k), nd=mix_(N, mix_(N, (.25, .30, .92), .5), k), res=0), (1, 1))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.7, ciclo=False, f=s))
def allevatrice(a):
    """Culla l'uovo, ci avvicina l'orecchio per sentire se si muove, sorride a chi passa."""
    T = 9.0; b = a.b; M, L = np.array(b['md'], float), np.array(b['ml'], float); guarda = [(0, (0, 0, 0)), (1.6, (2, 2, -3)), (2.8, (13, 13, -6)), (4.6, (14, 14, -6)), (5.8, (-10, 0, 6)), (7.4, (-11, -2, 14)), (8.7, (0, 0, 0))]; car = [(0, 0), (3.0, 0), (3.3, 1), (3.6, 0), (3.9, 1), (4.2, 0)]
    def f(t):
        e = scarto(a.c, t, durata=T); g = chiavi(t, guarda, T); w = 2 * math.pi * t / T; o = math.sin(2 * w); k = float(chiavi(t, car, T)); return a.risolvi(a.con(e, .7, g, np.array((0, 2.4 * o, 1.8 * o)), md=M + V(-.004, -.004, .022) * k, res=res(t, T, 3)), (1, 1))
    def s(t): k = float(chiavi(t, [(0, 0), (.7, 1), (1.3, 1), (2.4, 0)])); return a.risolvi(a.con(scarto(a.c, 0, durata=T), 0, (6 * k, -5 * k, 0), (13 * k, 0, 0), bac=np.array(b['bac']) + V(0, .01, -.025) * k, res=0), (1, 1))
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=2.4, ciclo=False, f=s))
# ------------------------------------------------------------------ soldato del Borgo: lo stesso corpo della guardia, con la lancia in resta
def soldato_borgo(a):
    """In guardia con la lancia a due mani; cammina con la lancia alta, corre con la lancia bassa, affonda, spazza, incassa."""
    from vesti import presa
    b = a.b; c = a.c; o0, ax0, _, _ = presa(c, 'r'); ax0 = ax0 if ax0[2] > 0 else -ax0; l0 = presa(c, 'l')[0]; X = V(1, 0, 0); PL, PR = V(.13, -.27, 0), V(-.15, .25, 0)
    def orto(n, A): n = np.asarray(n, float); return norm(n - A * (n @ A))
    def impugna(p, O, A, sc=None, giri=5):
        """O: dove sta la destra sull'asta; A: verso della punta; sc: a quanti metri più avanti sta la sinistra (None: libera)."""
        A = norm(np.asarray(A, float)); nd = orto(X, A); p = {**p, 'nd': nd, 'dd': np.cross(nd, A), 'cd': (.92, .92, .92, .92, .85)}; p.setdefault('gor', (-.9, .6, -.3)); p = a.porta(p, 'r', o0, O, (0, 0), giri)
        if sc is not None: nl = orto(V(-.15, .1, 1), A); p = {**p, 'nl': nl, 'dl': np.cross(A, nl), 'cl': (.90, .90, .90, .90, .75), 'gol': (.7, .1, -1)}; p = a.porta(p, 'l', l0, np.asarray(O) + A * sc, (0, 0), giri)
        return a.risolvi(p, (0, 0))
    O0, A0 = V(-.20, -.06, .98), V(.20, -.95, .16)
    def corpo(e, k=.6, testa=(0, 0, 0), bus=(0, 0, 0), giro=(0, 0, 0), sposta=(0, 0, 0), pl=PL, pr=PR, pla=(0, 6), pra=(0, -42)): p = a.con(e, k, testa, bus); return {**p, 'tes': np.array(testa, float) + e['tes'] * k * .5, 'bacr': np.array((3, 0, -24.)) + np.array(giro, float), 'bus': np.array((5, 0, -6.)) + np.array(bus, float), 'bac': e['bac'] * k + V(0, -.01, -.065) + np.array(sposta, float), 'pl': pl, 'pr': pr, 'pla': pla, 'pra': pra, 'sl': 0., 'sd': 0.}
    T = 2.6; fermo_e = lambda t: scarto(c, t, durata=T)
    def f(t): w = 2 * math.pi * t / T; return impugna({**corpo(fermo_e(t), .7, sposta=(0, .008 * math.sin(w), -.010 * (.5 - .5 * math.cos(2 * w)))), 'res': res(t, T, 2)}, O0 + V(0, .012 * math.sin(w), .008 * math.sin(2 * w)), A0 + V(.03 * math.sin(w), 0, .025 * math.sin(w + 1)), .52)
    def affondo(t):
        car = float(chiavi(t, [(0, 0), (.26, 1), (.34, 1), (.44, 0)])); k = float(chiavi(t, [(0, 0), (.32, 0), (.46, 1, 'g'), (.58, 1), (.95, 0)])); e = fermo_e(0)
        return impugna(corpo(e, .7 * (1 - k), (2 * k, 0, 0), (6 * k - 3 * car, 0, 14 * k - 10 * car), (0, 0, 22 * k - 8 * car), (0, .05 * car - .17 * k, .01 * car - .055 * k), PL + V(0, -.24, .0) * k + V(0, 0, .06 * math.sin(math.pi * k)), PR, (-8 * math.sin(math.pi * k), 6)), O0 + V(-.02, .20, .06) * car + V(.10, -.52, .22) * k, A0 + V(-.05, 0, .04) * car + V(-.16, 0, -.10) * k, .52 - .10 * k)
    def spazzata(t):
        car = float(chiavi(t, [(0, 0), (.34, 1), (.42, 1), (.60, 0)])); k = float(chiavi(t, [(0, 0), (.38, 0), (.60, 1, 'g'), (.76, 1), (1.15, 0)])); e = fermo_e(0); an = math.radians(12 - 62 * car + 74 * k); A = V(math.sin(an), -math.cos(an), .10 + .20 * car - .12 * k)
        return impugna(corpo(e, .7 * (1 - max(car, k)), (0, 0, -14 * car + 12 * k), (3 * k, 0, -16 * car + 22 * k), (0, 0, -14 * car + 26 * k), (-.03 * car + .03 * k, .03 * car - .06 * k, -.03 * k), PL + V(.02, -.08, 0) * k, PR), V(-.20, -.06, .98) + V(-.08, .06, .14) * car + V(.20, -.16, .06) * k, A, .46)
    def passo(u, S, alza, st):
        """Un piede: appoggia da -S/2 a S/2, poi torna avanti alto."""
        u = u % 1
        if u < st: q = u / st; return -S / 2 + S * q, 0., (-14 * (1 - liscio(0, .18, q)) + 24 * liscio(.72, 1, q))
        q = (u - st) / (1 - st); return S / 2 - S * (q * q * (3 - 2 * q)), alza * math.sin(math.pi * q), 24 * (1 - q) ** 2 * 1. + 26 * math.sin(math.pi * min(q * 1.4, 1)) * 1. - 14 * q ** 3
    def va(D_, S, alza, st, corre):
        def g(t):
            u = t / D_; yl, zl, al = passo(u, S, alza, st); yr, zr, ar = passo(u + .5, S, alza, st); w = 2 * math.pi * u; su = -.030 * math.cos(2 * w + (.6 if corre else .3)) * (1.5 if corre else .55); p = dict(tes=(2, 0, 0), bacr=np.array((9. if corre else 3., 2.5 * math.sin(w), -8 * math.cos(w))), bus=np.array((9. if corre else 1., -2 * math.sin(w), 14 * math.cos(w))), bac=V(.012 * math.sin(w), 0, su - (.055 if corre else .018)), pl=(.085, yl, zl), pr=(-.085, yr, zr), pla=(al, 5), pra=(ar, -5))
            b_ = math.cos(w); sw = .30 if corre else .20; p.update(ml=V(.27, -.06 + sw * b_, .98 + (.10 if corre else 0) + .10 * abs(b_) * (b_ < 0)), dl=(0, 0, 0), nl=(0, 0, 0), cl=(.55, .6, .65, .7, .5), gol=(.6, 1, -.1))
            return impugna(p, V(-.29, -.10 - .10 * b_, 1.00 + .5 * su) if corre else V(-.30, -.20 - .05 * b_, 1.14 + .5 * su), V(.05, -.93, .36 + .04 * b_) if corre else V(-.05, -.20 + .03 * b_, 1), None, 4)
        return g
    def colpo(t): k = float(chiavi(t, [(0, 0), (.09, 1, 'f'), (.20, .85), (.50, 0)])); return impugna(corpo(fermo_e(0), .7 * (1 - k), (-14 * k, 6 * k, 10 * k), (-13 * k, 4 * k, -10 * k), (-4 * k, 0, 0), (0, .09 * k, -.02 * k)), O0 + V(-.03, .11, .06) * k, A0 + V(-.15, 0, .30) * k, .50)
    def ciao(t): k = float(chiavi(t, [(0, 0), (.5, 1), (1.1, 1), (1.7, 0)])); return impugna(corpo(fermo_e(0), .7 * (1 - k), (13 * k, 0, 0), (6 * k, 0, 0)), O0 * (1 - k) + V(-.32, -.26, 1.12) * k, norm(A0 * (1 - k) + V(-.02, -.10, 1) * k), .52 - .06 * k)
    g = lambda t: {}
    return dict(fermo=dict(durata=T, ciclo=True, f=f, gonna=vento(T)), saluto=dict(durata=1.7, ciclo=False, f=ciao), cammina=dict(durata=1.0, ciclo=True, f=va(1.0, .78, .085, .60, False), gonna=vento(1.0, 7, 1)), corre=dict(durata=.62, ciclo=True, f=va(.62, 1.05, .20, .40, True), gonna=vento(.62, 13, 1)), attacca1=dict(durata=.95, ciclo=False, f=affondo, eventi=[[.46, 'colpo']]), attacca2=dict(durata=1.15, ciclo=False, f=spazzata, eventi=[[.56, 'colpo']]), colpito=dict(durata=.5, ciclo=False, f=colpo))
