"""Terzo passaggio delle cinque bestie (28/12/2026): il passo di volpe e cinghiale e i secondi colpi, scritti sui tempi con cui il gioco li mostra davvero.
Prima una mossa sola serviva a due cose: il colpo normale (0,9 s, danno a 0,42) la faceva correre al doppio o quasi al triplo, la mossa annunciata (danno a 0,8-1,2) la lasciava indietro. Ora sono due:
- attacca3: il secondo colpo normale, corto, nato per 0,9 s con il danno a 0,42;
- attacca2: la mossa annunciata, con il danno dove lo mette il server. Se il server sposta la bestia (carica, balzo) qui dentro non avanza: farebbe la strada due volte e poi tornerebbe indietro strisciando.
Le zampe sono sempre a posto almeno 6 centesimi prima della fine: chi passa alla mossa dopo non le trova per aria."""
import numpy as np
from forma import *
import movimento as M
import moto_bestie as B
from moto_bestie import s, c, pi2, ZAMPE, gesto, curva

def al_passo(T, vel, giri, zampe, corpo):
    """Un passo che dura piu' falcate: le zampe si ripetono uguali, testa, orecchie e muso no (corpo riceve anche u, da 0 a 1 su tutto il giro)."""
    def f(t):
        t = t % (T * giri); q = zampe(t % T); q.update(corpo(pi2 * t / T, t / (T * giri), q)); return q
    return T * giri, f

# ---------------------------------------------------------------- volpe
def passo_volpe(m, F0, k):
    """Trotto da volpe, alla velocita' vera del gioco: due zampe in croce insieme, orme su una riga sola, il piede di dietro cade nell'orma di quello davanti. La schiena resta piana, la testa sta bassa e ferma davanti alle spalle, la coda galleggia. Tre falcate: nella seconda gira appena il muso, nella terza le orecchie."""
    vel, T = m.ANDATURE['passo'], m.ANDATURE['Tp']; D = .43
    def zampe(t):
        q = M.andatura(t, T, vel, D, dict(Ps=0, Ad=.015, Pd=.5, As=.515), (.112 * k, .078 * k), .40, k, (.020 * k, -.020 * k), .026, (-12., -20.))
        for z in ZAMPE: v = q[z]; q[z] = (-.040 * k, *v[1:])
        return q
    def corpo(w, u, q):
        p = w - pi2 * D / 2; g = s(pi2 * u) ** 2 * s(pi2 * (u - .1)); o = np.exp(-((u - .80) / .035) ** 2)   # p = 0: a meta' appoggio, il corpo nel punto piu' basso
        return dict(pos=(-.005 * k * c(p), (-.050 - .016 * c(2 * p)) * k, .008 * k * s(2 * p)), rot=(2 + 1.4 * s(2 * p - .4), -4.5 * c(w - .2), 2.4 * c(p)), lombi=(2 + 1.6 * c(2 * p + .5), 3.4 * c(w - .3), -1.2 * c(p)), dorso=(1 + 1.0 * c(2 * p), 3.0 * c(w - .45), -1.0 * c(p - .2)), torace=(-1 + 1.2 * s(2 * p + .6), 1.4 * c(w - .6), -1.4 * c(p - .3)),
            collo1=(38 - 1.6 * s(2 * p + .3), -2.0 * c(w - .7) + 5 * g, 0), collo2=(8 - 1.2 * s(2 * p - .1), -1.2 * c(w - .9) + 6 * g, 0), testa=(-38 + 1.5 * s(2 * p - .3), 5 * g, 3 * g), coda=(4 + .8 * s(2 * p), 0), codab=-2, bocca=.05 + .02 * s(2 * p), orecchie=(3, -3), orecchio_s=(0, -20 * o, 0), orecchio_d=(-4 * o, 0, 0), ciglio=.3)
    return al_passo(T, vel, 3, zampe, corpo)

# ---------------------------------------------------------------- cinghiale
def passo_cinghiale(m, F0, k):
    """Trotto corto da cinghiale: zampe sottili che battono svelte sotto un corpo che non balla, le spalle che salgono una alla volta, il grugno basso che fa si' a ogni appoggio. Tre falcate: in una butta il muso di lato e fiuta."""
    vel, T = m.ANDATURE['passo'], m.ANDATURE['Tp']; D = .50
    def zampe(t):
        q = M.andatura(t, T, vel, D, dict(Ps=0, Ad=.035, Pd=.5, As=.535), (.066 * k, .058 * k), .42, k, (.000 * k, -.020 * k), .044, (-6., -16.))
        for z in ZAMPE: v = q[z]; q[z] = (-.026 * k, v[1], v[2], v[3] * (.80 if v[1] > 0 and z[0] == 'A' else 1.), v[4])   # il ginocchio davanti si piega poco: non e' un cane
        return q
    def corpo(w, u, q):
        p = w - pi2 * D / 2; g = s(np.pi * np.clip((u - .30) / .42, 0, 1)) ** 2; fi = g * s(pi2 * 9 * u)
        return dict(pos=(-.009 * k * c(p), (-.030 - .015 * c(2 * p)) * k, .006 * k * s(2 * p)), rot=(1 + 1.2 * s(2 * p - .5), -3.2 * c(w - .15), 2.8 * c(p)), lombi=(1.0 * c(2 * p + .4), 2.0 * c(w - .3), -1.0 * c(p)), dorso=(0, 1.8 * c(w - .45), -1.4 * c(p - .15)), torace=(1.6 * c(2 * p - .5), 1.4 * c(w - .6), -2.6 * c(p - .3)),
            collo1=(13 + 3.6 * c(2 * p - .7) + 3 * g, -1.8 * c(w - .7) + 7 * g, 0), collo2=(8 + 2.6 * c(2 * p - 1.1), -1.4 * c(w - .9) + 6 * g, 0), testa=(-9 - 3.2 * c(2 * p - 1.7) + 4 * g, 3 * g, -1.4 * c(p - .5) + 5 * g), grugno=(3 * c(2 * p - 2.1) - 6 * max(fi, 0), 0, 0), naso=.25 * max(fi, 0), coda=(4, 12 * s(w + 1) + 8 * s(2 * w)), orecchie=(3 + 4 * c(2 * p - 1.2), 0), bocca=.04, ciglio=.4, cresta=.10)
    return al_passo(T, vel, 3, zampe, corpo)

IRA = dict(orecchie=(-34, 10), ciglio=1.2, naso=.8, labbro=10)
SUBITO = dict(pos=.020, rot=.022, lombi=.016, dorso=.010, torace=.004, testa=-.012)
def attrezzi(F0, k): return (lambda x, y, z: V(x, y, z) * k), (lambda z, avanti=0., x=0.: (F0[z][0] + x * k, F0[z][2] + avanti * k))
def misto(f, g, a, b):
    """Da una mossa all'altra fra a e b secondi, senza gradini."""
    def h(t):
        w = float(gradino(a, b, t))
        if w <= 0: return f(t)
        if w >= 1: return g(t)
        p, q = f(t), g(t); r = {}
        for n in {*p, *q}: x, y = (np.array(z.get(n, np.zeros_like(np.array((q if z is p else p)[n], float))), float) for z in (p, q)); v = x + (y - x) * w; r[n] = float(v) if v.ndim == 0 else v
        return r
    return h

def testata_cinghiale(m, F0, k):
    """Secondo colpo: abbassa il grugno e lo gira a destra, entra sotto con due passi e le zampe di dietro che spingono, e a 0,42 strappa in su verso sinistra con collo e spalle. Il contrario della zanna del primo colpo."""
    R, O = attrezzi(F0, k); T = .90
    return T, gesto(F0, T, [
        (.09, dict(pos=R(.012, -.035, -.050), rot=(1, 2, -1), collo1=(12, 4, 0), collo2=(8, 5, 0), testa=(4, 3, -5), **IRA, cresta=.6, bocca=.06)),
        (.20, dict(pos=R(.024, -.075, -.105), rot=(-3, 5, -3), lombi=(5, 3, 0), dorso=(2, 3, 0), torace=(3, 4, -2), collo1=(21, 9, 0), collo2=(14, 10, 0), testa=(13, 7, -15), cresta=.9, sc_s=7, sc_d=7, su_s=.020 * k, su_d=.026 * k, codab=14, coda=(8, 6), occhi=.12)),
        (.335, dict(pos=R(.010, -.085, .085), rot=(4, 1, 0), lombi=(-2, 0, 0), dorso=(-1, 0, 0), torace=(3, 1, 0), collo1=(24, 4, 0), collo2=(15, 4, 0), testa=(14, 3, -13), cresta=1., sc_s=-10, sc_d=-8, codab=26)),
        (.420, dict(pos=R(-.010, -.040, .135), rot=(-1, -3, -2), lombi=(-2, -1, 0), dorso=(-3, -2, 0), torace=(-5, -4, -2), collo1=(5, -5, -3), collo2=(0, -6, -4), testa=(-2, -4, 12), bocca=.12, occhi=.35, grugno=(-6, 0, 0), su_s=0, su_d=0)),
        (.500, dict(pos=R(-.022, -.020, .130), rot=(-4, -5, -3), lombi=(-1, -2, 0), dorso=(-4, -3, -1), torace=(-8, -6, -4), collo1=(-6, -10, -5), collo2=(-9, -10, -7), testa=(-13, -8, 27), grugno=(-9, 0, 0), codab=38, coda=(12, -8))),
        (.610, dict(pos=R(-.012, -.062, .105), rot=(2, -2, -1), lombi=(4, 0, 0), dorso=(1, 0, 0), torace=(2, -2, 0), collo1=(8, -5, 0), collo2=(4, -4, 0), testa=(0, -3, 8), bocca=.06, occhi=.1, grugno=(4, 0, 0), su_s=.026 * k, su_d=.026 * k, sc_s=-2, sc_d=-2, codab=18)),
        (.740, dict(pos=R(0, -.040, .055), rot=(1, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(9, 0, 0), collo2=(6, 0, 0), testa=(-1, 0, 1), grugno=(0, 0, 0), su_s=.006 * k, su_d=.006 * k, orecchie=(-20, 6), cresta=.7, codab=8, coda=(5, 0)))],
        dict(Ad=[(.115, .245, O('Ad', .235), dict(alt=.075 * k, m=-6)), (.600, .725, O('Ad'), dict(alt=.05 * k))], As=[(.225, .345, O('As', .175), dict(alt=.075 * k, m=-6)), (.665, .785, O('As'), dict(alt=.040 * k))],
             Ps=[(.255, .350, O('Ps', .150), dict(alt=.05 * k)), (.550, .660, O('Ps'), dict(alt=.045 * k))], Pd=[(.300, .390, O('Pd', .120), dict(alt=.05 * k)), (.645, .765, O('Pd'), dict(alt=.045 * k))]), SUBITO, gamba=.67 * k)

def carica_cinghiale(m, F0, k):
    """Carica: raspa due volte con lo zoccolo destro guardando fisso, si raccoglie sulle anche e a 0,80 parte. Da li' lo muove il server: qui galoppa sul posto, testa bassa e coda dritta, e alla fine punta i piedi e da' uno strappo in su. Quanto dura la corsa lo decide il gioco, che allunga o stringe solo questa parte."""
    R, O = attrezzi(F0, k); via, giro, T = .80, .28, 1.50; z = F0['Ad'][2] / k; P = lambda z, y=0., p=0., d=0.: np.array([.012 * k, y * k, z * k, p, d])
    raspa = curva([(0., np.array(F0['Ad'], float)), (.05, np.array(F0['Ad'], float)), (.14, P(.10, .075, 34, 40)), (.20, P(.15, .012, -2, 10)), (.31, P(-.13, .008, 34, 16)), (.39, P(.10, .080, 38, 42)), (.45, P(.15, .012, -2, 10)), (.56, P(-.13, .008, 34, 16)), (.635, P(.02, .040, 26, 24)), (.68, P(z + .02, 0, 0, 0)), (1., P(z + .02))])
    prima = gesto(F0, T, [
        (.12, dict(pos=R(.022, -.030, -.020), rot=(1, 0, -2), collo1=(12, 1, 0), collo2=(8, 1, 0), testa=(5, 1, 2), **IRA, cresta=.7, bocca=.06, codab=14, coda=(10, 0))),
        (.31, dict(pos=R(.028, -.048, -.050), rot=(2, 2, -3), torace=(2, 1, -2), collo1=(19, 2, 0), collo2=(12, 2, 0), testa=(11, 3, 3), grugno=(-9, 0, 0), sc_s=5, su_s=.016 * k)),
        (.40, dict(pos=R(.024, -.040, -.040), testa=(8, -1, -1), grugno=(0, 0, 0), cresta=1.)),
        (.56, dict(pos=R(.024, -.055, -.070), rot=(2, 2, -2), torace=(2, 1, -1), collo1=(21, 1, 0), collo2=(13, 1, 0), testa=(12, 2, 2), grugno=(-9, 0, 0), bocca=.12, codab=28)),
        (.70, dict(pos=R(.004, -.085, -.125), rot=(-4, 0, 0), lombi=(9, 0, 0), dorso=(4, 0, 0), torace=(3, 0, 0), collo1=(20, 0, 0), collo2=(12, 0, 0), testa=(10, 0, 0), grugno=(0, 0, 0), sc_s=7, sc_d=7, su_s=.020 * k, su_d=.020 * k, codab=40)),
        (.80, dict(pos=R(0, -.050, .010), rot=(-6, 0, 0), lombi=(-2, 0, 0), dorso=(-2, 0, 0), torace=(1, 0, 0), sc_s=-8, sc_d=-8, su_s=0, su_d=0, codab=52, coda=(12, 0)))], anticipo=SUBITO, gamba=.67 * k)
    def fermo_e_raspa(t): q = prima(t); q['Ad'] = raspa(t); q['sc_d'] = q.get('sc_d', 0.) - float(np.clip((raspa(t)[2] / k - z) * 40, -8, 8)) * float(t < .66); return q
    import azioni_bestie as A; g0 = A.galoppo(F0, k, giro, m.AVANZA['attacca2'][2], duty=.165, fasi=dict(Pd=0, Ps=.09, Ad=.45, As=.56), schiena=(15, 12), bacino=(19, 11), base=(.03, -.045), alza=(.13, .11), y0=-.066, salto=.045, sotto=.10, oltre=.07, collo=(20, 11), testa=4, pompa=7, codab=52, coda=(10, 0), orecchie=(-38, 8), bocca=.12, labbro=10, naso=.6, ciglio=1.2, occhi=.08, cresta=1.)
    corre = lambda t: {**F0, **g0((t - .79 + .20 * giro) % giro)}
    fine = {**F0, 'pos': F0['pos'] + R(0, -.040, -.030) if isinstance(F0['pos'], np.ndarray) else np.array(F0['pos'], float) + R(0, -.040, -.030)}
    dopo = gesto({**F0, 'As': (F0['As'][0], 0, F0['As'][2] + .10 * k, 0, 0), 'Ad': (F0['Ad'][0], 0, F0['Ad'][2] + .10 * k, 0, 0)}, T, [
        (1.34, dict(pos=R(0, -.080, -.050), rot=(3, 0, 0), lombi=(9, 0, 0), dorso=(3, 0, 0), torace=(2, 0, 0), collo1=(20, 0, 0), collo2=(12, 0, 0), testa=(8, 0, -6), **IRA, cresta=1., codab=36, coda=(10, 0), su_s=.03 * k, su_d=.03 * k)),
        (1.43, dict(pos=R(0, -.040, -.020), rot=(-7, 0, 2), lombi=(3, 0, 0), dorso=(0, 0, 0), torace=(-4, 2, 2), collo1=(-3, 4, 2), collo2=(-6, 4, 3), testa=(-9, 4, 16), grugno=(-8, 0, 0), bocca=.10, su_s=0, su_d=0)),
        (1.50, dict(pos=R(0, -.045, -.020), rot=(-1, 0, 1), lombi=(2, 0, 0), torace=(0, 1, 0), collo1=(6, 1, 0), collo2=(3, 1, 0), testa=(-3, 1, 6), grugno=(0, 0, 0), bocca=.06, codab=22))], anticipo={n: 0. for n in B.ANTICIPO}, fine={**F0, 'codab': 22, 'cresta': .9}, gamba=.67 * k)
    return T, misto(misto(fermo_e_raspa, corre, .785, .865), dopo, 1.30, 1.41)

def morso_orso(m, F0, k):
    """Secondo colpo: si abbassa sulle anche, allunga il collo con un passo pesante e chiude le fauci a 0,42; tiene e strattona due volte, poi torna indietro. Le spalle rotolano, la testa arriva per ultima."""
    R, O = attrezzi(F0, 1.); T = .90; rin = dict(labbro=36, naso=1., ciglio=.9, orecchie=(-46, 10))
    return T, gesto(F0, T, [
        (.09, dict(pos=R(-.010, -.030, -.050), rot=(-1, 1, 1), collo1=(19, -2, 0), collo2=(6, -3, 0), testa=(-14, -2, -4), bocca=.25, **rin)),
        (.20, dict(pos=R(-.026, -.070, -.120), rot=(-4, 3, 3), lombi=(6, 1, 0), dorso=(4, 1, 1), torace=(1, 2, 3), collo1=(24, -5, 0), collo2=(-5, -6, 0), testa=(-15, -4, -12), bocca=.75, sc_s=8, sc_d=6, su_s=.030, su_d=.034)),
        (.325, dict(pos=R(-.006, -.030, .170), rot=(-7, 0, 0), lombi=(-3, 0, 0), dorso=(-2, 0, 0), torace=(1, 0, 1), collo1=(22, -1, 0), collo2=(8, -1, 0), testa=(-32, 0, 2), bocca=1.40, sc_s=-16, sc_d=-8, su_s=.004, su_d=.004)),
        (.395, dict(pos=R(.006, -.060, .300), rot=(3, -1, -1), lombi=(-5, 0, 0), dorso=(-3, 0, 0), collo1=(27, 1, 0), collo2=(14, 1, 0), testa=(-34, 1, 8), bocca=1.35)),
        (.430, dict(bocca=.16, labbro=26, testa=(-22, 1, 10), occhi=.5)),
        (.510, dict(pos=R(.034, -.105, .255), rot=(3, -5, -3), lombi=(2, -2, 0), dorso=(3, -3, -1), torace=(3, -5, -3), collo1=(27, 11, 0), collo2=(12, 13, 0), testa=(-18, 13, -15), su_s=.040, su_d=.030, sc_s=-8, sc_d=-3)),
        (.610, dict(pos=R(-.026, -.090, .165), rot=(1, 3, 2), lombi=(3, 1, 0), dorso=(2, 2, 1), torace=(1, 4, 3), collo1=(22, -9, 0), collo2=(8, -11, 0), testa=(-16, -12, 14), su_s=.028, su_d=.038, bocca=.14)),
        (.705, dict(pos=R(-.006, -.045, .045), rot=(0, 1, 1), lombi=(1, 0, 0), dorso=(0, 0, 0), torace=(0, 1, 1), collo1=(18, 1, 0), collo2=(6, 1, 0), testa=(-17, 1, 2), bocca=.30, labbro=18, naso=.5, ciglio=.6, occhi=.05, orecchie=(-24, 5), su_s=.010, su_d=.010, sc_s=-3, sc_d=1))],
        dict(As=[(.110, .265, O('As', .320), dict(alt=.085, m=-7)), (.660, .778, O('As'), dict(alt=.055))], Ad=[(.270, .385, O('Ad', .200), dict(alt=.070, m=-5)), (.545, .665, O('Ad'), dict(alt=.055))],
             Pd=[(.215, .325, O('Pd', .150), dict(alt=.05)), (.625, .730, O('Pd'), dict(alt=.045))], Ps=[(.315, .415, O('Ps', .160), dict(alt=.05)), (.685, .785, O('Ps'), dict(alt=.045))]), SUBITO, gamba=.76, tallone=0.)

def schianto_orso(m, F0, k):
    """Zampata annunciata: si siede sulle anche, si spinge su con le zampe davanti che restano molli, si apre in cima e cala. Cade come cade un peso: piano all'inizio, svelto alla fine; le due zampe battono a 1,10 e le spalle assorbono il colpo senza che i gomiti tocchino terra."""
    R, O = attrezzi(F0, 1.); T = 1.50; rin = dict(labbro=36, naso=1., ciglio=.75, orecchie=(-46, 10), occhi=.02); a = lambda *v: np.array(v, float); As0, Ad0 = a(*F0['As']), a(*F0['Ad']); giuS, giuD = a(.030, 0, .265, 0, 0), a(.030, 0, .215, 0, 0)
    zampa = lambda t0, dz, terra, z0: [(t0, z0), (t0 + .09, a(.06, .10, z0[2] + .07, 40, 40)), (.50, a(.17, .66 - dz, .22, 58, 52)), (.65, a(.25, 1.16 - dz, .16, 34, 40)), (.80, a(.31, 1.56 - dz, .02, -40, -20)), (.885, a(.30, 1.66 - dz, .02, -74, -50)), (.965, a(.20, 1.36 - dz, .26, -58, -40)), (1.035, a(.09, .76 - dz, .42, -34, -22)), (1.080, a(.045, .22, .34, -14, -6)), (1.103, terra)]
    ta = [(.12, dict(pos=R(-.012, -.045, -.070), rot=(0, 0, 1), lombi=(4, 0, 0), collo1=(21, 0, 0), collo2=(7, 0, 0), testa=(-15, 0, 0), bocca=.12, labbro=12)),
        (.26, dict(pos=R(0, -.085, -.150), rot=(-5, 0, 0), lombi=(8, 0, 0), dorso=(3, 0, 0), collo1=(20, 0, 0), collo2=(4, 0, 0), testa=(-14, 0, 0), bocca=.30, **rin, su_s=.020, su_d=.020, sc_s=6, sc_d=6)),
        (.40, dict(pos=R(0, -.105, -.170), rot=(-28, 0, 0), lombi=(2, 0, 0), dorso=(0, 0, 0), collo1=(18, 0, 0), collo2=(10, 0, 0), testa=(-8, 0, 0), bocca=.45, su_s=0, su_d=0, sc_s=-4, sc_d=-4)),
        (.56, dict(pos=R(0, -.080, -.150), rot=(-54, 1, 0), lombi=(-4, 0, 0), dorso=(-3, 0, 0), torace=(-1, 0, 0), collo1=(25, 0, 0), collo2=(20, 0, 0), testa=(4, 0, 0), bocca=.75, sc_s=-10, sc_d=-10)),
        (.70, dict(pos=R(.012, -.050, -.135), rot=(-65, 1, 1), lombi=(-4, 0, 0), dorso=(-5, 0, 0), torace=(-4, 0, 0), collo1=(27, 3, 0), collo2=(23, 3, 0), testa=(5, 4, 2), bocca=1.05, sc_s=-20, sc_d=-20, dentro_s=-.04, dentro_d=-.04)),
        (.84, dict(pos=R(-.006, -.030, -.115), rot=(-67, -1, -1), torace=(-6, 0, 0), collo1=(24, -2, 0), collo2=(21, -2, 0), testa=(2, -3, -2), bocca=1.20, sc_s=-26, sc_d=-26)),
        (.93, dict(pos=R(0, -.020, -.065), rot=(-58, 0, 0), lombi=(-2, 0, 0), dorso=(-3, 0, 0), torace=(-2, 0, 0), collo1=(24, 0, 0), collo2=(19, 0, 0), testa=(-2, 0, 0))),
        (1.01, dict(pos=R(0, -.030, .005), rot=(-38, 0, 0), lombi=(1, 0, 0), dorso=(1, 0, 0), torace=(1, 0, 0), collo1=(21, 0, 0), collo2=(14, 0, 0), testa=(-9, 0, 0), bocca=1.25, sc_s=-20, sc_d=-20)),
        (1.07, dict(pos=R(0, -.045, .055), rot=(-15, 0, 0), lombi=(4, 0, 0), dorso=(3, 0, 0), torace=(2, 0, 0), sc_s=-12, sc_d=-12, dentro_s=0, dentro_d=0)),
        (1.115, dict(pos=R(0, -.075, .085), rot=(1, 0, 0), lombi=(6, 0, 0), dorso=(4, 0, 0), torace=(3, 0, 0), collo1=(21, 0, 0), collo2=(10, 0, 0), testa=(-18, 0, 0), bocca=.90, su_s=.045, su_d=.045, sc_s=-6, sc_d=-6)),
        (1.175, dict(pos=R(0, -.092, .085), rot=(4, 0, 0), lombi=(7, 0, 0), collo1=(26, 0, 0), collo2=(12, 0, 0), testa=(-14, 0, 0), bocca=.55, su_s=.062, su_d=.062, occhi=.3)),
        (1.285, dict(pos=R(-.012, -.055, .050), rot=(1, 0, 1), lombi=(3, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 1), collo1=(19, 0, 0), collo2=(7, 0, 0), testa=(-17, 0, 0), bocca=.30, labbro=18, naso=.5, ciglio=.6, occhi=.02, orecchie=(-24, 4), su_s=.022, su_d=.022, sc_s=-3, sc_d=0))]
    for n, z0, terra, dz, t0 in (('As', As0, giuS, 0., .27), ('Ad', Ad0, giuD, .06, .285)): ta += [(t, {n: v}) for t, v in zampa(t0, dz, terra, z0)]
    ta += [(.05, dict(gPs=(6, 0), gPd=(6, 0))), (.17, dict(gPs=(20, 0))), (.27, dict(gPd=(20, 0))), (1.195, dict(gPs=(20, 0))), (1.285, dict(gPs=(6, 0), gPd=(20, 0))), (1.38, dict(gPd=(6, 0)))]
    f = gesto(F0, T, sorted(ta, key=lambda x: x[0]), dict(Ps=[(.06, .17, (.085, -.050), dict(alt=.04)), (1.195, 1.285, O('Ps'), dict(alt=.04))], Pd=[(.16, .27, (.085, .040), dict(alt=.04)), (1.285, 1.380, O('Pd'), dict(alt=.04))]), {**{n: 0. for n in B.ANTICIPO}, 'testa': -.014}, gamba=.76, tallone=0.)
    torna = gesto({**F0, 'As': giuS, 'Ad': giuD}, T, [(.05, dict(pos=F0['pos']))], dict(Ad=[(1.180, 1.280, O('Ad'), dict(alt=.055))], As=[(1.275, 1.385, O('As'), dict(alt=.055))]), gamba=.76, tallone=0.)
    def g(t):
        q = f(t)
        if t > 1.103: b = torna(t); q['As'], q['Ad'] = b['As'], b['Ad']
        return q
    return T, g

RINGHIO = dict(labbro=38, naso=1., ciglio=1.1, occhi=.14)
def balzo(m, F0, k, giu=-.27, dietro=-.23, su=.20, schiena=12, collo=(30, 0, 0), collo2=(8, 0, 0), testa=(-36, 0, 6), basso=(-24, 0, 0), sventola=5, orecchie=(-40, 8), bocca=1.6, coda=((18, 0), (24, 0)), codab=(12, 20)):
    """Balzo annunciato: si acquatta, trema sulle anche prendendo le misure, e a 0,85 scatta. In aria lo porta il server fino al bersaglio (per questo qui la bestia sale e si distende ma non avanza); a 1,20 atterra con le zampe davanti e chiude le fauci, il treno di dietro arriva dopo, la schiena si raccoglie e si rialza."""
    R, O = attrezzi(F0, k); T = 1.50; I = lambda z, y, a, b, x=.02: (x * k, y * k, z * k, a, b); L = schiena; zA, zP = F0['As'][2] / k, F0['Ps'][2] / k
    ta = [(.10, dict(pos=R(0, giu * .30, -.05), collo1=(collo[0] * .8, 0, 0), testa=(-26, 0, 0), bocca=.15, **{**RINGHIO, 'orecchie': orecchie})),
        (.27, dict(pos=R(0, giu * .80, dietro * .72), rot=(-7, 0, 0), lombi=(L * .8, 0, 0), dorso=(L * .55, 0, 0), torace=(2, 0, 0), collo1=(30, 0, 0), collo2=(-4, 0, 0), testa=basso, bocca=.30, sc_s=13, sc_d=13, su_s=.055 * k, su_d=.055 * k, codab=codab[0] * .6, coda=coda[0])),
        (.41, dict(pos=R(.030, giu * .86, dietro * .80), rot=(-7, sventola, 3), torace=(2, -sventola * .5, -2))), (.53, dict(pos=R(-.028, giu * .90, dietro * .86), rot=(-8, -sventola, -3), torace=(2, sventola * .5, 2))), (.64, dict(pos=R(.012, giu * .94, dietro * .94), rot=(-8, sventola * .5, 1), torace=(2, 0, 0))),
        (.730, dict(pos=R(0, giu, dietro), rot=(-9, 0, 0), lombi=(L, 0, 0), dorso=(L * .7, 0, 0), collo1=(31, 0, 0), collo2=(-10, 0, 0), bocca=.5, codab=codab[0], sc_s=15, sc_d=15, su_s=.065 * k, su_d=.065 * k)),
        (.855, dict(pos=R(0, -.015, .085), rot=(-20, 0, 0), lombi=(-L * .85, 0, 0), dorso=(-L * .65, 0, 0), torace=(-2, 0, 0), collo1=collo, collo2=collo2, testa=(-20, 0, 0), bocca=bocca * .7, sc_s=-26, sc_d=-22, su_s=0, su_d=0, codab=codab[1], coda=coda[1])),
        (1.00, dict(pos=R(0, su, .060), rot=(-6, 0, 0), lombi=(-L, 0, 0), dorso=(-L * .8, 0, 0), testa=testa, bocca=bocca, sc_s=-32, sc_d=-28, codab=codab[0])),
        (1.13, dict(pos=R(0, su * .42, .060), rot=(12, 0, 0), lombi=(L * .1, 0, 0), dorso=(0, 0, 0), sc_s=-20, sc_d=-14)),
        (1.195, dict(pos=R(0, -.045, .070), rot=(16, 0, 0), lombi=(L * .5, 0, 0), dorso=(L * .3, 0, 0), torace=(1, 0, 0), collo1=(collo[0] + 2, 0, 0), testa=(testa[0] + 2, 0, testa[2] + 4), sc_s=-6, sc_d=-2, su_s=.030 * k, su_d=.030 * k)), (1.225, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)),
        (1.275, dict(pos=R(.030, giu * .66, .035), rot=(0, -4, 3), lombi=(L * 1.1, 3, 0), dorso=(L * .6, 3, 0), torace=(1, 5, 4), collo1=(27, 10, 0), collo2=(12, 13, 0), testa=(-24, 14, -17), su_s=.050 * k, su_d=.050 * k, codab=codab[0], coda=(coda[0][0], 8))),
        (1.355, dict(pos=R(-.018, giu * .44, -.010), rot=(-4, 3, -2), lombi=(L * .6, -2, 0), dorso=(L * .3, -2, 0), torace=(0, -4, -3), collo1=(25, -8, 0), collo2=(8, -10, 0), testa=(-22, -10, 12), bocca=.22, su_s=.022 * k, su_d=.022 * k, labbro=20, naso=.6, occhi=.1)),
        (1.440, dict(pos=R(0, giu * .20, 0), rot=(-1, 0, 0), lombi=(L * .2, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(20, -1, 0), collo2=(6, -1, 0), testa=(-22, -1, 1), su_s=0, su_d=0, sc_s=-2, sc_d=1, labbro=10, naso=.3, codab=codab[0] * .3))]
    return T, gesto(F0, T, ta, dict(
        As=[(.765, 1.185, (.02 * k, F0['As'][2] + .115 * k), dict(via=[(.24, I(zA + .16, .26, 66, 64)), (.55, I(zA + .37, su + .24, 4, 26)), (.82, I(zA + .27, .10 + su * .2, -18, 12))], m=-12)), (1.290, 1.390, O('As'), dict(alt=.05 * k))],
        Ad=[(.780, 1.205, (.02 * k, F0['Ad'][2] + .030 * k), dict(via=[(.24, I(zA + .06, .22, 70, 66)), (.55, I(zA + .26, su + .19, 10, 30)), (.82, I(zA + .16, .09 + su * .2, -12, 16))], m=-8)), (1.245, 1.335, O('Ad'), dict(alt=.04 * k))],
        Ps=[(.850, 1.245, (.03 * k, F0['Ps'][2] + .090 * k), dict(via=[(.24, I(zP - .20, .20, 82, 108)), (.55, I(zP - .24, su + .13, 74, 92)), (.82, I(zP + .02, .13, 34, 48))], m=-12)), (1.310, 1.395, O('Ps'), dict(alt=.04 * k))],
        Pd=[(.862, 1.265, (.03 * k, F0['Pd'][2] + .060 * k), dict(via=[(.24, I(zP - .13, .19, 78, 104)), (.55, I(zP - .17, su + .11, 70, 88)), (.82, I(zP + .07, .12, 30, 44))], m=-12)), (1.285, 1.370, O('Pd'), dict(alt=.035 * k))]), dict(pos=.018, rot=.022, lombi=.014, dorso=.008), gamba=.67 * k)

def morso_basso_lupo(m, F0, k):
    """Secondo colpo del lupo: scatta basso in diagonale, gira il muso e azzanna di lato dal basso come alla zampa di una preda; strappa verso di se' e salta indietro."""
    R, O = attrezzi(F0, k); T = .90
    return T, gesto(F0, T, [
        (.085, dict(pos=R(-.020, -.080, -.070), collo1=(24, 3, 0), collo2=(2, 4, 0), testa=(-24, 3, 4), bocca=.30, **RINGHIO, orecchie=(-40, 8))),
        (.190, dict(pos=R(-.045, -.185, -.170), rot=(-5, 6, 4), lombi=(12, 3, 0), dorso=(7, 3, 0), torace=(2, 4, 3), collo1=(36, 8, 0), collo2=(6, 8, 0), testa=(-28, 6, 10), bocca=.60, sc_s=12, sc_d=12, su_s=.045 * k, su_d=.050 * k, codab=12, coda=(18, -8))),
        (.320, dict(pos=R(.010, -.150, .130), rot=(1, -2, 0), lombi=(-8, 0, 0), dorso=(-6, 0, 0), torace=(2, -2, 0), collo1=(46, 0, 0), collo2=(18, 0, 0), testa=(-46, -2, 26), bocca=1.50, sc_s=-20, sc_d=-14, su_s=.020 * k, su_d=.020 * k, codab=16)),
        (.400, dict(pos=R(.045, -.165, .275), rot=(4, -7, -3), lombi=(-6, -3, 0), dorso=(-4, -3, 0), torace=(3, -5, -2), collo1=(46, -7, 0), collo2=(20, -9, 0), testa=(-50, -8, 40), bocca=1.60, sc_s=-14, sc_d=-6)),
        (.440, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)),
        (.530, dict(pos=R(.050, -.205, .150), rot=(-7, -4, -2), lombi=(12, -2, 0), dorso=(6, -2, 0), torace=(1, -4, -3), collo1=(30, -10, 0), collo2=(6, -14, 0), testa=(-18, -14, 22), su_s=.035 * k, su_d=.035 * k, sc_s=-4, sc_d=2, coda=(22, 10))),
        (.630, dict(pos=R(.010, -.120, .030), rot=(-6, 1, 1), lombi=(9, 0, 0), dorso=(4, 0, 0), torace=(0, 1, 1), collo1=(20, 4, 0), collo2=(2, 5, 0), testa=(-18, 4, -4), bocca=.30, su_s=.010 * k, su_d=.010 * k)),
        (.750, dict(pos=R(0, -.070, -.030), rot=(1, 0, 0), lombi=(3, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(22, 0, 0), collo2=(5, 0, 0), testa=(-24, 0, 0), bocca=.14, labbro=16, naso=.5, ciglio=.6, occhi=.04, orecchie=(-20, 3), sc_s=-2, sc_d=2, su_s=0, su_d=0, codab=5, coda=(8, 0)))],
        dict(Ad=[(.120, .270, (F0['Ad'][0] + .05 * k, F0['Ad'][2] + .34 * k), dict(alt=.10 * k, m=-10)), (.500, .620, O('Ad', .07), dict(alt=.07 * k)), (.700, .785, O('Ad'), dict(alt=.03 * k))], As=[(.220, .365, (F0['As'][0] - .02 * k, F0['As'][2] + .27 * k), dict(alt=.10 * k, m=-8)), (.560, .690, O('As'), dict(alt=.07 * k))],
             Pd=[(.290, .390, O('Pd', .180), dict(alt=.055 * k)), (.590, .700, O('Pd'), dict(alt=.055 * k))], Ps=[(.330, .430, O('Ps', .140), dict(alt=.055 * k)), (.645, .755, O('Ps'), dict(alt=.05 * k))]), SUBITO, gamba=.67 * k)

def tuffetto_volpe(m, F0, k):
    """Secondo colpo della volpe: un saltello, le due zampe davanti inchiodano la preda e il muso ci arriva sopra a 0,42; uno strappo e via all'indietro, leggera."""
    R, O = attrezzi(F0, k); T = .90; I = lambda z, y, a, b: (.014 * k, y * k, z * k, a, b); z = F0['As'][2] / k
    return T, gesto(F0, T, [
        (.080, dict(pos=R(0, -.055, -.040), collo1=(6, 0, 0), testa=(-4, 0, 6), orecchie=(10, -8), ciglio=.6, codab=-6)),
        (.150, dict(pos=R(0, -.125, -.110), rot=(-8, 0, 0), lombi=(11, 0, 0), dorso=(6, 0, 0), collo1=(14, 0, 0), collo2=(4, 0, 0), testa=(-6, 0, -4), sc_s=8, sc_d=8, codab=6, coda=(8, 0), bocca=.15)),
        (.265, dict(pos=R(0, .025, .060), rot=(-21, 0, 0), lombi=(-5, 0, 0), dorso=(-5, 0, 0), collo1=(26, 0, 0), collo2=(16, 0, 0), testa=(-6, 0, 0), sc_s=-20, sc_d=-18, codab=26, coda=(6, 0), bocca=.60, **{**RINGHIO, 'orecchie': (-30, 8)})),
        (.350, dict(pos=R(0, .020, .190), rot=(-4, 0, 0), lombi=(3, 0, 0), dorso=(4, 0, 0), torace=(4, 0, 0), collo1=(34, 0, 0), collo2=(24, 0, 0), testa=(-30, 0, 4), bocca=1.25, sc_s=-14, sc_d=-12, orecchie=(-58, 16))),
        (.410, dict(pos=R(0, -.070, .235), rot=(11, 0, 0), lombi=(5, 0, 0), dorso=(4, 0, 0), torace=(3, 0, 0), collo1=(40, 0, 0), collo2=(25, 0, 0), testa=(-30, 0, 9), bocca=1.10, sc_s=-4, sc_d=-2, su_s=.022 * k, su_d=.022 * k, codab=20)),
        (.445, dict(bocca=.10, labbro=24, occhi=.5)),
        (.520, dict(pos=R(.010, -.110, .165), rot=(2, -3, 2), lombi=(10, 2, 0), dorso=(5, 2, 0), torace=(1, 3, 2), collo1=(33, 7, 0), collo2=(15, 10, 0), testa=(-20, 13, -14), codab=8, coda=(4, 14))),
        (.605, dict(pos=R(-.006, -.055, .090), rot=(-5, 2, -1), lombi=(8, 0, 0), dorso=(4, 0, 0), torace=(0, -1, -1), collo1=(20, -5, 0), collo2=(6, -7, 0), testa=(-16, -8, 8), bocca=.24, coda=(4, -12))),
        (.700, dict(pos=R(0, -.020, .010), rot=(-5, 0, 0), lombi=(5, 0, 0), dorso=(2, 0, 0), torace=(0, 0, 0), collo1=(12, 0, 0), collo2=(3, 0, 0), testa=(-13, 0, 0), labbro=10, naso=.4, ciglio=.6, occhi=.05, orecchie=(-24, 6), sc_s=0, sc_d=0, su_s=0, su_d=0, codab=-8, coda=(2, 0))),
        (.800, dict(pos=R(0, -.055, -.015), rot=(0, 0, 0), lombi=(2, 0, 0), dorso=(0, 0, 0), collo1=(13, 0, 0), collo2=(4, 0, 0), testa=(-14, 0, 0), bocca=.10, codab=-12))],
        dict(As=[(.180, .400, (.014 * k, F0['As'][2] + .27 * k), dict(via=[(.35, I(z + .16, .26, 74, 76)), (.72, I(z + .30, .17, 10, 30))], m=-4)), (.600, .725, O('As'), dict(alt=.09 * k))], Ad=[(.190, .412, (.014 * k, F0['Ad'][2] + .28 * k), dict(via=[(.35, I(z + .10, .23, 78, 78)), (.72, I(z + .24, .15, 14, 34))], m=-2)), (.620, .745, O('Ad'), dict(alt=.10 * k))],
             Ps=[(.330, .425, O('Ps', .110), dict(alt=.05 * k)), (.630, .745, O('Ps'), dict(alt=.07 * k))], Pd=[(.350, .445, O('Pd', .150), dict(alt=.05 * k)), (.650, .765, O('Pd'), dict(alt=.07 * k))]), SUBITO, gamba=.67 * k)

def frustata_iena(m, F0, k):
    """Secondo colpo della iena: il collo lungo fa la frusta. Testa bassa da una parte, due passi, la spazzata che risale e le mascelle che si chiudono di lato a 0,42; schiaccia una volta e si tira via con la groppa bassa."""
    R, O = attrezzi(F0, k); T = .90
    return T, gesto(F0, T, [
        (.090, dict(pos=R(.016, -.050, -.050), rot=(-1, 2, -1), collo1=(38, 6, 0), collo2=(12, 6, 0), testa=(-34, 4, -4), bocca=.25, labbro=36, naso=1., ciglio=1., orecchie=(-34, 10))),
        (.205, dict(pos=R(.034, -.110, -.115), rot=(-4, 6, -3), lombi=(8, 3, 0), dorso=(4, 4, 0), torace=(3, 6, -3), collo1=(48, 15, 0), collo2=(14, 17, 0), testa=(-32, 12, -18), bocca=.65, occhi=.12, sc_s=9, sc_d=9, su_s=.030 * k, su_d=.036 * k, codab=8, coda=(10, 8))),
        (.335, dict(pos=R(.006, -.085, .100), rot=(0, -1, 0), lombi=(-4, 0, 0), dorso=(-3, 0, 0), torace=(1, 0, 0), collo1=(43, 4, 0), collo2=(12, 3, 0), testa=(-44, 0, -4), bocca=1.45, sc_s=-16, sc_d=-10, su_s=.010 * k, su_d=.010 * k)),
        (.410, dict(pos=R(-.026, -.060, .175), rot=(0, -6, 3), lombi=(-4, -2, 0), dorso=(-3, -3, 0), torace=(-1, -6, 3), collo1=(31, -11, 0), collo2=(6, -14, 0), testa=(-38, -12, 26), bocca=1.50)),
        (.450, dict(bocca=.12, labbro=28, naso=.9, occhi=.55)),
        (.520, dict(pos=R(-.030, -.120, .170), rot=(-4, -7, 3), lombi=(6, -2, 0), dorso=(3, -3, 0), torace=(2, -7, 3), collo1=(37, -14, 0), collo2=(12, -17, 0), testa=(-26, -17, 32), su_s=.028 * k, su_d=.028 * k, codab=5, coda=(12, -10))),
        (.580, dict(bocca=.34)), (.625, dict(bocca=.10, pos=R(-.016, -.140, .085), rot=(-7, -2, 1), lombi=(10, 0, 0), dorso=(4, 0, 0), torace=(2, -2, 1), collo1=(28, -5, 0), collo2=(6, -6, 0), testa=(-18, -6, 12), sc_s=-4, sc_d=0)),
        (.745, dict(pos=R(0, -.075, .010), rot=(-3, 0, 0), lombi=(4, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(29, 1, 0), collo2=(9, 1, 0), testa=(-28, 1, 0), bocca=.22, labbro=14, naso=.4, ciglio=.5, occhi=.04, orecchie=(-18, 4), su_s=0, su_d=0, sc_s=-2, sc_d=2, coda=(5, 0)))],
        dict(Ad=[(.110, .250, O('Ad', .27), dict(alt=.08 * k, m=-8)), (.605, .725, O('Ad'), dict(alt=.055 * k))], As=[(.215, .350, O('As', .22), dict(alt=.08 * k, m=-8)), (.680, .785, O('As'), dict(alt=.05 * k))],
             Pd=[(.265, .370, O('Pd', .12), dict(alt=.05 * k)), (.580, .685, O('Pd'), dict(alt=.05 * k))], Ps=[(.315, .415, O('Ps', .14), dict(alt=.05 * k)), (.665, .770, O('Ps'), dict(alt=.045 * k))]), SUBITO, gamba=.67 * k)

def rifai(m, r, F0, k, metti):
    n = m.NOME
    if n == 'lupo': metti('attacca3', *morso_basso_lupo(m, F0, k)); metti('attacca2', *balzo(m, F0, k))
    if n == 'volpe':
        metti('cammina', *passo_volpe(m, F0, k), True); metti('attacca3', *tuffetto_volpe(m, F0, k), colpo_coda=.6)
        metti('attacca2', *balzo(m, F0, k, giu=-.19, dietro=-.17, su=.34, schiena=13, collo=(26, 0, 0), collo2=(10, 0, 0), testa=(-28, 0, 4), basso=(-20, 0, 0), sventola=7, orecchie=(-30, 8), bocca=1.2, coda=((4, 0), (5, 0)), codab=(4, 26)), colpo_coda=.6)
    if n == 'iena': metti('attacca3', *frustata_iena(m, F0, k)); metti('attacca2', *balzo(m, F0, k, giu=-.20, dietro=-.17, su=.13, schiena=10, collo=(35, 0, 0), collo2=(12, 0, 0), testa=(-44, 0, 6), basso=(-28, 0, 0), sventola=4, orecchie=(-34, 10), bocca=1.5, coda=((9, 0), (13, 0)), codab=(6, 12)))
    if n == 'cinghiale': metti('cammina', *passo_cinghiale(m, F0, k), True); metti('attacca3', *testata_cinghiale(m, F0, k)); metti('attacca2', *carica_cinghiale(m, F0, k))
    if n == 'orso': metti('attacca3', *morso_orso(m, F0, k)); metti('attacca2', *schianto_orso(m, F0, k))
