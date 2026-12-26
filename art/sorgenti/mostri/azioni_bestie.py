"""Le mosse grandi delle cinque bestie: cadere, morire, galoppare, stare ferme su quattro zampe. Qui le figure devono leggersi anche piccole, alla distanza del gioco.
regola() tiene a terra le zampe d'appoggio: chi scrive le pose puo' spingere, il corpo scende da solo quanto basta."""
import numpy as np
from forma import *
import movimento as M
import moto_bestie as B
from moto_bestie import s, c, pi2, ZAMPE, gesto, curva, molle, scrolla, scalcia

def manca(sk, q):
    """Di quanti metri la zampa d'appoggio piu' tesa non arriva a terra."""
    sk.posa(q); v = 0.
    if q.get('att', 0.) > .02: return 0.
    for z in ZAMPE:
        if q[z][1] > 1e-4: continue
        l = z[1]; m_, d = ('mano_', 'ditaA_') if z[0] == 'A' else ('piede_', 'ditaP_'); v = max(v, sk.P[d + l][1] + sk._basso(z[0], l, sk.W[m_ + l], sk.W[d + l]))
    return v
def regola(m, f, T, ciclica, fino=.30):
    """Abbassa il corpo dove una zampa a terra resterebbe sospesa, con una curva morbida."""
    sk = m.SK; n = int(np.ceil(T * 60)); H = np.zeros(n + 1)
    for i in range(n + 1):
        q = dict(f(i * T / n if not (ciclica and i == n) else 0.)); p = np.array(q['pos'], float)
        for _ in range(5):
            g = manca(sk, {**q, 'pos': p - V(0, H[i], 0)})
            if g < .0015: break
            H[i] += g * 1.08 + .0008
    if H.max() < .001: return f
    if H.max() > fino: print(f'  regola: giu\' di {H.max() * 1000:.0f} mm a {H.argmax() * T / n:.2f} s')
    pad = 'wrap' if ciclica else 'edge'; h = H[:-1] if ciclica else H; r = 3; G = np.max([np.roll(np.pad(h, 8, pad), j) for j in range(-r, r + 1)], 0); w = np.hanning(2 * r + 3)[1:-1]; w /= w.sum(); G = np.convolve(G, w, 'same')[8:-8]; G = np.append(G, G[0]) if ciclica else G
    if not ciclica: G = G - np.interp(np.arange(n + 1), [0, 6, n - 6, n], [G[0], 0, 0, G[-1]])   # comincia e finisce nella posa scritta
    tt = np.linspace(0, T, n + 1); return lambda t: (lambda q: {**q, 'pos': np.array(q['pos'], float) - V(0, float(np.interp(t % T if ciclica else t, tt, G)), 0)})(dict(f(t)))

DOLORE = dict(labbro=17, naso=.7, ciglio=1.25, orecchie=(-44, 14))
SCIOLTO = {n: 0. for n in B.ANTICIPO}

# ---------------------------------------------------------------- a terra: sempre sul fianco destro
def giace(k, a=.30, p=-.24, su=.05, piega=.02):
    """Zampe distese di lato: davanti in avanti, dietro indietro, quella di sopra appoggiata su quella di sotto e un po' piu' piegata."""
    return dict(As=(su * k, (piega + .05) * k, (a - .11) * k, 22, 34), Ad=(.0, piega * k, a * k, 10, 26), Ps=(su * k, (piega + .04) * k, (p + .10) * k, 18, 30), Pd=(.0, piega * k, p * k, 26, 24))
def muore_lupo(m, F0, k):
    """Cedono le zampe davanti: va giu' di petto, la spinta di dietro lo rovescia sulla spalla, il fianco sbatte, le zampe volano e ricadono, la testa arriva per ultima e rimbalza."""
    X = getattr(m, 'CADUTA', .40); R = lambda x, y, z: V(x, y, z) * k; g = giace(k); via = lambda z, *v: tuple(np.array(v, float) * (k, k, k, 1, 1)); fine = {**dict(bocca=.20, fuori=.016, lingua=(-14, -22, 16, -26)), **getattr(m, 'MORTE', {})}
    P0 = {z: F0[z] for z in ZAMPE}
    return 1.6, gesto(F0, 1.6, [(.001, dict(P0, att=0., terra=0., testa_terra=0., mollaAs=1., mollaAd=1., mollaPs=1., mollaPd=1., dentro_d=0.)), (.09, dict(pos=R(.03, -.02, -.05), rot=(-6, 5, -7), torace=(-3, -6, 4), dorso=(-2, 0, 0), lombi=(0, 0, 0), collo1=(4, -14, 0), collo2=(-4, -14, -3), testa=(-6, -14, -14), bocca=.55, occhi=.8, **DOLORE, **P0)),
        (.27, dict(pos=R(.00, -.13, .06), rot=(17, 0, 6), torace=(6, 0, 2), dorso=(4, 0, 0), lombi=(4, 0, 0), collo1=(26, 6, 0), collo2=(12, 6, 0), testa=(-28, 4, 8), As=via(0, .01, .0, -.10, 82, 70), Ad=via(0, .01, .0, -.16, 84, 72), Ps=P0['Ps'], Pd=P0['Pd'], att=0.)), (.40, dict(pos=R(-.07, -.18, .10), rot=(27, 0, 22), torace=(8, 0, 9), collo1=(6, 14, 4), collo2=(-6, 12, 0), testa=(-22, 6, 8), Ps=via(0, 0, 0, F0['Ps'][2] / k, 40, 12), Pd=via(0, 0, 0, F0['Pd'][2] / k, 44, 14), att=.05, terra=0.)),
        (.56, dict(pos=R(-X * .75, -.42, .06), rot=(10, 0, 74), torace=(2, 0, 10), dorso=(2, 0, 6), lombi=(2, 0, 4), collo1=(10, 24, 0), collo2=(4, 16, 0), testa=(-14, 10, 0), att=.85, terra=.3, As=via(0, .08, .06, .10, 50, 50), Ad=via(0, .06, .06, .16, 40, 50), Ps=via(0, .08, .10, .0, 40, 40), Pd=via(0, .06, .06, -.06, 40, 40), mollaAs=1., mollaAd=1., mollaPs=1., mollaPd=1., testa_terra=0.)),
        (.66, dict(pos=R(-X, -.56, .04), rot=(3, 0, 108), torace=(0, 2, -6), dorso=(0, 0, -5), lombi=(0, 0, -4), collo1=(12, 20, 0), collo2=(4, 12, 0), testa=(-10, 2, 0), att=1., terra=1., As=via(0, .30, .02, .16, 8, 20), Ad=via(0, .22, .02, .22, 0, 10), Ps=via(0, .28, .02, -.10, 24, 30), Pd=via(0, .20, .02, -.16, 30, 30), testa_terra=0., bocca=.40, occhi=.9, dentro_d=.03 * k)),
        (.77, dict(rot=(2, 0, 84), torace=(0, 0, 4), dorso=(0, 0, 3), lombi=(0, 0, 2), collo1=(12, -8, 0), collo2=(5, -10, 0), testa=(-10, -14, 0), testa_terra=1., mollaAs=.7, mollaAd=.4, mollaPs=.6, mollaPd=.3, bocca=.25, labbro=4, naso=0, orecchie=(-10, 10))),
        (.87, dict(rot=(2, 0, 94), torace=(0, 0, -1), dorso=(0, 0, 0), lombi=(0, 0, 0), collo1=(12, 12, 0), collo2=(5, 10, 0), testa=(-10, 6, 0), testa_terra=.15, mollaAs=.05, mollaAd=0., mollaPs=.05, mollaPd=0., **{z: g[z] for z in ('Ad', 'Pd')})), (.93, {z: g[z] for z in ('As', 'Ps')}), (.99, dict(rot=(2, 0, 89), collo1=(12, 0, 0), collo2=(5, 0, 0), testa=(-11, -6, 0), testa_terra=1., mollaAs=0., mollaPs=0.)), (1.08, dict(collo1=(12, 3, 0), testa_terra=.8, rot=(2, 0, 91))), (1.17, dict(testa_terra=1., collo1=(12, 0, 0), rot=(2, 0, 90))), (1.3, dict(bocca=fine['bocca'] * 1.3, occhi=.85, torace=(2, 0, 0))), (1.6, dict(bocca=fine['bocca'], labbro=0, naso=0., ciglio=.1, occhi=.98, fuori=fine['fuori'], lingua=fine['lingua'], orecchie=(-14, 0), torace=(-1, 0, 0), dorso=(0, 0, 0), lombi=(0, 0, 0), pos=R(-X, -.56, .04), rot=(2, 0, 90), collo1=(12, 0, 0), collo2=(5, 0, 0), testa=(-11, -6, 0), att=1., terra=1., testa_terra=1., dentro_d=.03 * k, **g, mollaAs=0., mollaAd=0., mollaPs=0., mollaPd=0.))], anticipo={**SCIOLTO, 'rot': .02, 'collo2': -.01, 'testa': -.02}, gamba=.67 * k)

def cade_lupo(m, F0, k):
    """Buttato giu': le zampe gli volano via da sotto, sbatte sul fianco, scalcia, alza la testa, si gira sul petto, punta le anteriori, tira su il treno dietro."""
    X = getattr(m, 'CADUTA', .40) * .92; R = lambda x, y, z: V(x, y, z) * k; g = giace(k); v = lambda z, *u: tuple(np.array(u, float) * (k, k, k, 1, 1)); P0 = {z: F0[z] for z in ZAMPE}; molla = lambda a, b=None: dict(mollaAs=a, mollaPs=a, mollaAd=a if b is None else b, mollaPd=a if b is None else b)
    return 1.95, gesto(F0, 1.95, [(.001, dict(P0, att=0., terra=0., testa_terra=0., dentro_d=0., **molla(1.))), (.085, dict(pos=R(-.05, -.02, -.04), rot=(-3, -5, 16), torace=(-2, -8, 6), lombi=(0, 0, -4), collo1=(8, -20, -4), collo2=(0, -18, -4), testa=(-8, -14, -16), bocca=.60, occhi=.8, **DOLORE, att=.1, **P0)),
        (.20, dict(pos=R(-X * .62, -.16, .0), rot=(2, -3, 66), torace=(0, 0, 9), dorso=(0, 0, 6), lombi=(0, 0, 0), collo1=(10, 18, 0), collo2=(4, 16, 0), testa=(-12, 8, 0), att=.95, terra=0., As=v(0, .12, .04, .12, 30, 40), Ad=v(0, .10, .04, .18, 20, 40), Ps=v(0, .12, .05, -.06, 40, 40), Pd=v(0, .10, .04, -.12, 40, 40))),
        (.30, dict(pos=R(-X, -.54, .0), rot=(3, 0, 112), torace=(0, 2, -6), dorso=(0, 0, -5), lombi=(0, 0, -5), collo1=(12, 20, 0), collo2=(4, 14, 0), testa=(-10, 2, 0), att=1., terra=1., As=v(0, .32, .02, .14, 8, 20), Ad=v(0, .24, .02, .22, 0, 10), Ps=v(0, .30, .02, -.10, 24, 30), Pd=v(0, .22, .02, -.18, 30, 30), dentro_d=.03 * k, bocca=.45)),
        (.40, dict(rot=(2, 0, 82), torace=(0, 0, 4), dorso=(0, 0, 3), lombi=(0, 0, 2), collo1=(12, -8, 0), collo2=(5, -10, 0), testa=(-10, -14, 0), testa_terra=1., bocca=.25, **molla(.55, .3))), (.49, dict(rot=(2, 0, 93), torace=(0, 0, 0), dorso=(0, 0, 0), lombi=(0, 0, 0), collo1=(12, 10, 0), collo2=(5, 8, 0), testa=(-10, 2, 0), testa_terra=.2, bocca=.18, As=g['As'], Ps=g['Ps'], Ad=g['Ad'], Pd=g['Pd'], **molla(0.))), (.58, dict(rot=(2, 0, 89), collo1=(12, 0, 0), collo2=(5, 0, 0), testa=(-10, -6, 0), testa_terra=1., occhi=.6)),
        (.70, dict(testa_terra=.9, As=v(0, .10, .10, .02, 40, 50), Ps=v(0, .08, .10, .02, 30, 40))), (.82, dict(rot=(2, 0, 86), collo1=(18, 30, -6), collo2=(8, 26, -6), testa=(-16, 14, -10), testa_terra=0., occhi=.2, bocca=.15, labbro=8, As=v(0, .10, .16, .10, 50, 60), Ad=v(0, .02, .12, .14, 40, 50), Ps=v(0, .10, .18, .16, 10, 30), Pd=v(0, .02, .10, .10, 20, 30))),
        (.97, dict(pos=R(-X * .62, -.47, .0), rot=(-2, 0, 44), torace=(0, 0, -14), dorso=(0, 0, -8), lombi=(3, 0, 0), collo1=(22, 14, -4), collo2=(6, 10, -4), testa=(-20, 4, -6), att=.7, terra=1., As=v(0, .06, .10, .16, 20, 30), Ad=v(0, .02, .10, .20, 10, 20), Ps=v(0, .05, .10, .16, -20, 0), Pd=v(0, .02, .06, .12, -20, 0))),
        (1.05, dict(coda=(42, 0), codab=12)), (1.09, dict(pos=R(-.10, -.45, -.03), rot=(-10, 0, 10), torace=(-3, 0, -3), dorso=(-3, 0, 0), lombi=(-2, 0, 0), collo1=(16, 0, 0), collo2=(2, 0, 0), testa=(-14, 0, 0), att=0., terra=0., dentro_d=0., As=v(0, .012, 0, .20, 0, 0), Ad=v(0, .010, 0, .16, 0, 0), Ps=v(0, .02, 0, .15, -62, -4), Pd=v(0, .02, 0, .12, -62, -4))),
        (1.22, dict(coda=(42, 0), codab=12, pos=R(-.02, -.37, -.06), rot=(-20, 0, 2), torace=(-2, 0, 0), dorso=(-3, 0, 0), lombi=(-3, 0, 0), collo1=(24, 0, 0), collo2=(12, 0, 0), testa=(-8, 0, 0), bocca=.10, su_s=.03 * k, su_d=.03 * k, sc_s=-4, sc_d=-2, As=v(0, .012, 0, .16, 0, 0), Ad=v(0, .010, 0, .12, 0, 0), Ps=v(0, .02, 0, .15, -60, -4), Pd=v(0, .02, 0, .12, -60, -4))),
        (1.36, dict(coda=(16, 0), codab=4, pos=R(0, -.16, .04), rot=(2, 0, 0), torace=(1, 0, 0), dorso=(3, 0, 0), lombi=(9, 0, 0), collo1=(30, 0, 0), collo2=(8, 0, 0), testa=(-26, 0, 0), As=v(0, .012, 0, .16, 14, 0), Ad=v(0, .010, 0, .12, 12, 0), Ps=v(0, .01, 0, .12, -14, 0), Pd=v(0, .01, 0, .09, -14, 0))),
        (1.46, dict(pos=R(0, -.06, .02), rot=(1, 0, 0), dorso=(1, 0, 0), lombi=(3, 0, 0), collo1=(26, 0, 0), testa=(-24, 0, 0), su_s=0, su_d=0, **P0)), (1.80, dict(pos=R(0, -.045, 0), rot=(0, 0, 0), collo1=(22, 0, 0), testa=(-20, 0, 0), dorso=(0, 0, 0), lombi=(0, 0, 0), torace=(0, 0, 0))), (1.95, dict(F0, att=0., terra=0., testa_terra=0., dentro_d=0., **P0))], anticipo={**SCIOLTO, 'rot': .015, 'testa': -.02}, gamba=.67 * k)

# ---------------------------------------------------------------- galoppo: la schiena si chiude e si apre, le zampe si incrociano sotto e poi si distendono
def galoppo(F0, k, T, vel, duty=.20, fasi=None, alza=(.15, .12), base=(.07, -.03), schiena=(20, 17), bacino=(26, 9), salto=.045, y0=-.055, sotto=.10, oltre=.07, collo=(29, 7), testa=-31, pompa=10, piedi=None, **fissi):
    fasi = fasi or dict(Pd=0, Ps=.08, As=.45, Ad=.54)
    def f(t):
        w = pi2 * t / T; a = lambda x: c(w - pi2 * x); q = piedi(t) if piedi else M.andatura(t, T, vel, duty, fasi, (alza[0] * k, alza[1] * k), .46, k, (base[0] * k, base[1] * k), .016, (-30., -30.))
        for z in ZAMPE:   # in volo: prima resta indietro disteso, poi passa sotto e va oltre il punto dove tocchera'
            x = ((t / T - fasi[z]) % 1. - duty) / (1 - duty)
            if x > 0: v = np.array(q[z], float); v[2] += k * ((sotto if z[0] == 'P' else oltre) * s(np.pi * gradino(.42, 1, x)) - (oltre if z[0] == 'P' else sotto) * s(np.pi * gradino(0, .62, x))); q[z] = v
        L, D = schiena; e = a(.395); su, giu = max(e, 0.) ** .8, max(-e, 0.) ** .8; g_ = lambda x: np.sign(x) * abs(x) ** .8   # +1 disteso, -1 raccolto
        q.update(pos=(0, (y0 - salto * c(2 * (w - pi2 * .13))) * k, -.075 * e * k), rot=(4.5 * a(.64) - bacino[0] * giu + bacino[1] * su, 1.5 * s(w), 2.2 * s(w)), lombi=(4 - L * g_(a(.40)), 0, 0), dorso=(4 - D * g_(a(.42)), 0, -.8 * s(w)), torace=(-1 + 9 * a(.44), 0, -1.4 * s(w)), collo1=(collo[0] + pompa * a(.41), 0, 0), collo2=(collo[1] + .6 * pompa * a(.50), 0, 0), testa=(testa - .7 * pompa * a(.44) + 4 * a(.05), 0, 0)); q.update({n: (v(w) if callable(v) else v) for n, v in fissi.items()}); return q
    return f

# ---------------------------------------------------------------- ferme: il peso passa davvero da una zampa all'altra
def riposo(nome, F0, k):
    """Come si sta in piedi: anteriori a piombo sotto le spalle, posteriori un po' indietro con i garretti dritti, una coppia appena sfalsata."""
    if nome == 'orso': return F0
    v = dict(As=(.012 * k, 0, -.004 * k, 0, 0), Ad=(.012 * k, 0, -.034 * k, 0, 0), Ps=(.010 * k, 0, -.098 * k, 11, 2), Pd=(.010 * k, 0, -.040 * k, 7, 0)); return {**F0, **v}
def respira(v, T, giri, k, ampio=1., occhi=(), coda=lambda w: (3, 5 * s(2 * w + .6) + 3 * s(5 * w)), codab=0., **altro):
    def f(t):
        q = v(t); b, b2 = s(pi2 * giri * t / T), s(pi2 * giri * t / T - .5); w = pi2 * t / T; a = lambda n, *u: np.array(q.get(n, (0, 0, 0)), float) + V(*u) * ampio
        q.update(pos=a('pos', 0, .004 * k * b, 0), dorso=a('dorso', .9 * b, 0, 0), torace=a('torace', -1.2 * b, 0, 0), collo1=a('collo1', 1.5 * b2, 0, 0), collo2=a('collo2', -1.3 * b2, 0, 0), testa=a('testa', .8 * b2, 0, 0), sc_s=q.get('sc_s', 0) - 1.2 * b, sc_d=q.get('sc_d', 0) - 1.2 * b, bocca=q['bocca'] + .012 * (b + 1), occhi=min(q.get('occhi', 0) + sum(np.exp(-((t - x) / .055) ** 2) for x in occhi), 1.), coda=coda(w), codab=codab + 1.5 * b, **altro); return q
    return f
LENTO = dict(pos=.12, rot=.10, lombi=.08, dorso=.06, torace=.04, collo2=-.03, testa=-.06)
def fermo_lupo(m, F0, k):
    """Si appoggia su un'anca e riposa l'altra zampa, guarda di lato; poi fa mezzo passo, abbassa il muso e fiuta; torna indietro."""
    R = lambda x, y, z: V(x, y, z) * k; O = lambda z, x=0., d=0.: (F0[z][0] + x * k, F0[z][2] + d * k); A = {n: F0[n] for n in ('pos', 'collo1', 'collo2', 'testa')}
    v = gesto(F0, 8., [(.25, A), (.85, dict(pos=R(-.052, -.034, -.012), rot=(1, 2, 5.5), lombi=(0, -2, -3), dorso=(0, -1, -2.5), torace=(-1, 1, -1.5), collo1=(12, 4, 1), testa=(-19, 3, 1), orecchio_s=(6, -16, 0))), (1.25, dict(orecchio_s=(4, -8, 0), collo1=(4, 12, 0), collo2=(-2, 12, 0), testa=(-12, 13, 6), orecchie=(6, -4))), (2.5, dict(pos=R(-.050, -.040, -.012), rot=(1, 2, 6), collo1=(5, 14, 0), collo2=(-2, 13, 0), testa=(-12, 15, 9), orecchio_d=(0, 0, 0))), (2.62, dict(orecchio_d=(-14, -26, 6))), (2.8, dict(orecchio_d=(0, 0, 0), orecchio_s=(0, 0, 0))),
        (3.05, dict(rot=(1, 0, -1), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 1), pos=R(-.030, -.028, .030), collo1=(17, -2, 0), collo2=(5, -2, 0), testa=(-20, -2, 0), orecchie=(0, 0))), (3.65, dict(pos=R(-.020, -.040, .075), rot=(2, 0, -2))), (4.30, dict(pos=R(.022, -.085, .085), rot=(9, 0, 1.5), dorso=(3, 0, 0), torace=(2, -1, 0), collo1=(48, -5, 0), collo2=(27, -5, 0), testa=(-32, -2, 0), su_s=.018 * k, su_d=.026 * k, sc_s=3, sc_d=8, orecchie=(-6, 2))),
        (4.55, dict(testa=(-26, -8, 2), naso=.35)), (4.78, dict(testa=(-33, -10, 0), naso=0.)), (5.0, dict(testa=(-26, -5, -2), naso=.35, collo1=(50, 1, 0))), (5.22, dict(testa=(-33, 2, 0), naso=0.)), (5.44, dict(testa=(-27, 8, 2), naso=.3, collo1=(49, 9, 0), collo2=(26, 5, 0), pos=R(-.024, -.085, .080), rot=(9, 0, -1.5))), (5.68, dict(testa=(-32, 5, 0), naso=0.)),
        (6.25, dict(pos=R(-.034, -.026, .030), rot=(0, 0, -3), dorso=(0, 0, 1), torace=(-1, 0, 1), collo1=(6, 1, 0), collo2=(0, 0, 0), testa=(-12, 1, 0), su_s=0, su_d=0, sc_s=-2, sc_d=2, orecchie=(4, -2), bocca=.03)), (6.45, dict(bocca=.22, testa=(-17, 1, 0))), (6.70, dict(bocca=.03)), (6.85, dict(pos=R(-.040, -.030, -.005), rot=(0, 0, 3))), (7.6, A)],
        dict(Ps=[(1.02, 1.36, O('Ps', .01, .085), dict(alt=.075 * k)), (6.95, 7.32, O('Ps'), dict(alt=.07 * k))], As=[(3.28, 3.66, O('As', 0, .150), dict(alt=.095 * k)), (6.28, 6.66, O('As'), dict(alt=.085 * k))], Pd=[(3.80, 4.12, O('Pd', 0, .055), dict(alt=.05 * k)), (5.95, 6.25, O('Pd'), dict(alt=.05 * k))]), anticipo=LENTO, gamba=.67 * k)
    return 8., respira(v, 8., 4, k, occhi=(1.15, 3.15, 6.35), ciglio=.25)

def passetti(f, k, t0, t1, alza=.05):
    """Chi ha i piedi scritti a mano e li sposta da terra a terra li alza."""
    def g(t):
        q = f(t)
        if t0 < t < t1:
            for z in ZAMPE:
                a, b = np.array(f(t - .012)[z]), np.array(f(t + .012)[z]); v = np.hypot(*(b - a)[[0, 2]]) / .024
                if v > .25 * k: x = np.array(q[z], float); x[1] += alza * k * min(1., (v / k - .25) / 1.2); q[z] = x
        return q
    return g
# ---------------------------------------------------------------- attacchi: si carica indietro e in basso, tiene, scatta con tutta la schiena, contraccolpo, ritorno
RINGHIO = dict(labbro=38, naso=1., ciglio=1.1, orecchie=(-40, 8), occhi=.14)
def attrezzi(F0, k): return (lambda z, x=0., y=0., p=0., d=0.: (x * k, y * k, z * k, p, d)), (lambda x, y, z: V(x, y, z) * k), {z: (F0[z][0], F0[z][2]) for z in ZAMPE}
def morso_lupo(m, F0, k):
    P, R, O = attrezzi(F0, k); T = 1.05
    return T, gesto(F0, T, [(.15, dict(pos=R(0, -.215, -.225), rot=(-9, 0, 0), lombi=(13, 0, 0), dorso=(9, 0, 0), torace=(2, 0, 0), collo1=(30, 0, 0), collo2=(-14, 0, 0), testa=(-27, 0, -4), bocca=.35, **RINGHIO, sc_s=13, sc_d=13, su_s=.055 * k, su_d=.055 * k, codab=14, coda=(20, 0))), (.275, dict(pos=R(0, -.255, -.265), rot=(-10, 0, 0), lombi=(15, 0, 0), dorso=(10, 0, 0), collo1=(31, 0, 0), collo2=(-19, 0, 0), testa=(-22, 0, -7), bocca=.70)),
        (.385, dict(pos=R(0, -.045, .130), rot=(-13, 0, 0), lombi=(-11, 0, 0), dorso=(-9, 0, 0), torace=(-3, 0, 0), collo1=(26, 0, 0), collo2=(10, 0, 0), testa=(-34, 0, 4), bocca=1.62, sc_s=-26, sc_d=-20, su_s=0, su_d=0, codab=20, coda=(22, 0))), (.470, dict(pos=R(0, -.080, .385), rot=(5, 0, 0), lombi=(-7, 0, 0), dorso=(-5, 0, 0), torace=(2, 0, 0), collo1=(29, 0, 0), collo2=(16, 0, 0), testa=(-44, 0, 12), bocca=1.68, sc_s=-18, sc_d=-8, su_s=.012 * k, su_d=.012 * k)), (.515, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)),
        (.600, dict(pos=R(.050, -.200, .290), rot=(-5, -7, 5), lombi=(11, 6, 0), dorso=(5, 5, 0), torace=(2, 9, 7), collo1=(28, 16, 0), collo2=(12, 22, 0), testa=(-22, 24, -28))), (.690, dict(pos=R(-.050, -.215, .200), rot=(-9, 7, -5), lombi=(13, -6, 0), dorso=(6, -5, 0), torace=(2, -9, -7), collo1=(26, -17, 0), collo2=(12, -23, 0), testa=(-20, -25, 28), codab=14, coda=(16, 10))), (.775, dict(pos=R(.030, -.185, .115), rot=(-7, -4, 3), lombi=(10, 3, 0), torace=(1, 6, 4), collo1=(30, 11, 0), collo2=(10, 15, 0), testa=(-19, 17, -19), bocca=.12)), (.825, dict(bocca=.42)),
        (.900, dict(pos=R(0, -.075, .025), rot=(-2, 0, 0), lombi=(4, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(17, 0, 0), collo2=(2, 0, 0), testa=(-18, -3, 3), bocca=.18, labbro=16, naso=.5, ciglio=.6, orecchie=(-20, 3), occhi=.04, sc_s=-2, sc_d=2, su_s=0, su_d=0, codab=4, coda=(6, 0)))],
        dict(As=[(.285, .445, (.02 * k, .53 * k), dict(via=[(.45, P(.32, .01, .20, 40, 50))], m=-12)), (.70, .83, O['As'])], Ad=[(.300, .475, (.02 * k, .39 * k), dict(via=[(.45, P(.20, .01, .16, 48, 54))], m=-8)), (.80, .93, O['Ad'])], Ps=[(.435, .560, (.03 * k, .150 * k)), (.84, .95, O['Ps'])], Pd=[(.460, .590, (.03 * k, .260 * k)), (.735, .85, O['Pd'])]), dict(pos=.025, rot=.030, lombi=.022, dorso=.012), gamba=.67 * k)
def balzo_lupo(m, F0, k):
    P, R, O = attrezzi(F0, k); d = .66; T = 1.70
    return T, gesto(F0, T, [(.17, dict(pos=R(0, -.230, -.180), rot=(-8, 0, 0), lombi=(12, 0, 0), dorso=(8, 0, 0), torace=(2, 0, 0), collo1=(30, 0, 0), collo2=(-6, 0, 0), testa=(-29, 0, 0), bocca=.30, **RINGHIO, sc_s=15, sc_d=15, su_s=.070 * k, su_d=.070 * k, codab=10, coda=(16, 0))), (.27, dict(rot=(-8, 5, 3), pos=R(.040, -.265, -.205))), (.385, dict(rot=(-11, -4, -2), pos=R(-.026, -.305, -.255), lombi=(16, 0, 0), dorso=(11, 0, 0), collo1=(30, 0, 0), collo2=(-14, 0, 0), testa=(-22, 0, 0), bocca=.7)),
        (.50, dict(pos=R(0, -.020, .200), rot=(-23, 0, 0), lombi=(-12, 0, 0), dorso=(-9, 0, 0), torace=(-2, 0, 0), collo1=(32, 0, 0), collo2=(12, 0, 0), testa=(-20, 0, 0), bocca=1.2, sc_s=-28, sc_d=-22, su_s=0, su_d=0, codab=22, coda=(24, 0))), (.63, dict(pos=R(0, .230, .480), rot=(-3, 0, 0), lombi=(-12, 0, 0), dorso=(-10, 0, 0), collo1=(26, 0, 0), collo2=(14, 0, 0), testa=(-38, 0, 6), bocca=1.65, sc_s=-32, sc_d=-28, codab=10, coda=(18, 0))),
        (.76, dict(pos=R(0, .010, d + .05), rot=(15, 0, 0), lombi=(5, 0, 0), dorso=(3, 0, 0), torace=(0, 0, 0), collo1=(28, 0, 0), collo2=(12, 0, 0), testa=(-44, 0, 12), bocca=1.6, sc_s=-10, sc_d=-2, su_s=.030 * k, su_d=.030 * k)), (.815, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)), (.89, dict(pos=R(.045, -.225, d + .03), rot=(-3, -6, 5), lombi=(14, 5, 0), dorso=(7, 4, 0), torace=(1, 8, 6), collo1=(27, 14, 0), collo2=(14, 20, 0), testa=(-26, 22, -26), su_s=.055 * k, su_d=.055 * k)),
        (.99, dict(pos=R(-.050, -.240, d - .06), rot=(-10, 7, -5), lombi=(14, -6, 0), dorso=(7, -5, 0), torace=(1, -9, -7), collo1=(27, -17, 0), collo2=(12, -23, 0), testa=(-20, -25, 28), codab=12, coda=(14, 10))), (1.08, dict(pos=R(.036, -.205, d - .15), rot=(-7, -5, 4), lombi=(11, 4, 0), dorso=(5, 3, 0), torace=(1, 7, 5), collo1=(29, 13, 0), collo2=(10, 18, 0), testa=(-18, 21, -23))), (1.14, dict(bocca=.45)), (1.21, dict(pos=R(0, -.105, .370), rot=(-3, 0, 0), lombi=(5, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(20, 0, 0), collo2=(4, 0, 0), testa=(-20, -3, 3), bocca=.20, labbro=22, naso=.7, ciglio=.8, orecchie=(-28, 4), occhi=.1, su_s=.015 * k, su_d=.015 * k)),
        (1.36, dict(pos=R(0, -.080, .180), rot=(1, 0, 0), lombi=(4, 0, 0), collo1=(26, 0, 0), testa=(-23, 0, 0), sc_s=-4, sc_d=2, labbro=10, naso=.4, codab=4, coda=(8, 0))), (1.53, dict(pos=R(0, -.040, .040), rot=(0, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0), collo1=(18, 0, 0), collo2=(5, 0, 0), orecchie=(-10, 0), labbro=3, naso=.1, ciglio=.2, occhi=0, su_s=0, su_d=0))],
        dict(As=[(.405, .755, (.02 * k, (d + .22) * k), dict(via=[(.22, P(.30, .01, .30, 66, 64)), (.62, P(.90, .01, .52, -20, 16))], m=-12)), (1.10, 1.24, (0, .33 * k)), (1.40, 1.53, O['As'])], Ad=[(.415, .785, (.02 * k, (d + .08) * k), dict(via=[(.22, P(.20, .01, .25, 70, 66)), (.62, P(.78, .01, .45, -10, 20))], m=-8)), (1.25, 1.39, (0, .10 * k)), (1.53, 1.64, O['Ad'])],
             Ps=[(.480, .875, (.03 * k, (d + .06) * k), dict(via=[(.30, P(-.10, .01, .24, 90, 112)), (.68, P(.44, .02, .22, 46, 60))], m=-14)), (1.19, 1.32, (0, .20 * k)), (1.45, 1.57, O['Ps'])], Pd=[(.495, .905, (.03 * k, (d + .17) * k), dict(via=[(.30, P(-.02, .01, .22, 86, 106)), (.68, P(.54, .02, .20, 42, 56))], m=-14)), (1.04, 1.18, (0, .34 * k)), (1.32, 1.45, O['Pd'])]), dict(pos=.025, rot=.030, lombi=.022, dorso=.012), gamba=.67 * k)

def trasloca(f, F0, k):
    """Una mossa da ferma scritta per la vecchia posizione dei piedi, portata su quella nuova."""
    a = f(0.); dz = {z: np.array(F0[z], float) - np.array(a[z], float) for z in ZAMPE}; return lambda t: (lambda q: {**q, **{z: np.array(q[z], float) + dz[z] for z in ZAMPE}})(dict(f(t)))
def stiracchia_lupo(m, F0, k):
    """Secondo fermo: si stiracchia davanti con la groppa in aria, poi scivola avanti e allunga una zampa di dietro, si scrolla tutto."""
    P, R, O = attrezzi(F0, k); T = 5.6; A = {n: F0[n] for n in ('pos', 'rot', 'collo1', 'collo2', 'testa', 'lombi', 'dorso', 'torace')}
    v = gesto(F0, T, [(.20, A), (.75, dict(pos=R(0, -.050, -.150), rot=(9, 0, 0), dorso=(4, 0, 0), collo1=(26, 0, 0), collo2=(0, 0, 0), testa=(-22, 0, 0), sc_s=-8, sc_d=-8, codab=10, coda=(20, 0))), (1.25, dict(pos=R(0, -.055, -.225), rot=(27, 0, 0), lombi=(-7, 0, 0), dorso=(-8, 0, 0), torace=(0, 0, 0), collo1=(-4, 0, 0), collo2=(-10, 0, 0), testa=(-14, 0, 0), sc_s=-30, sc_d=-30, codab=24, coda=(30, 0), orecchie=(-30, 6), occhi=.5)), (1.65, dict(bocca=.9, occhi=.9, labbro=4, testa=(-24, 0, 0))), (2.00, dict(pos=R(0, -.060, -.240), rot=(29, 0, 0), bocca=1.0, occhi=.9)), (2.20, dict(bocca=.15, occhi=.3, labbro=0)),
        (2.75, dict(pos=R(-.020, -.045, .150), rot=(-5, 0, 2), lombi=(-9, 0, 0), dorso=(-7, 0, 0), torace=(-2, 0, 0), collo1=(4, 0, 0), collo2=(-8, 0, 0), testa=(-14, 0, 0), sc_s=8, sc_d=8, codab=4, coda=(4, 0), orecchie=(-8, 0), occhi=.1)), (3.15, dict(pos=R(-.026, -.050, .190), rot=(-6, 0, 3), collo1=(0, 0, 0), testa=(-16, 0, 0), occhi=.6)), (3.60, dict(pos=R(0, -.030, .060), rot=(0, 0, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(20, 0, 0), collo2=(5, 0, 0), testa=(-20, 0, 0), sc_s=0, sc_d=0, occhi=0, bocca=.03, orecchie=(0, 0))), (3.85, dict(pos=R(0, -.045, .010), collo1=(26, 0, 0))), (4.75, dict(pos=R(0, -.040, 0), collo1=(24, 0, 0))), (5.2, A)],
        dict(As=[(.32, .62, (O['As'][0], O['As'][1] + .230 * k), dict(alt=.07 * k)), (3.30, 3.56, O['As'])], Ad=[(.56, .86, (O['Ad'][0], O['Ad'][1] + .230 * k), dict(alt=.07 * k)), (3.50, 3.76, O['Ad'])],
             Ps=[(2.45, 3.45, (O['Ps'][0], O['Ps'][1] + .06 * k), dict(via=[(.28, P(.05 * 0 - .30, .03, .010, 62, 40)), (.62, P(-.36, .03, .015, 74, 40)), (.85, P(-.14, .01, .06, 34, 30))])), (3.62, 3.80, O['Ps'])]), anticipo=dict(pos=.08, rot=.06, lombi=.04, dorso=.03, torace=.02, collo2=-.03, testa=-.06), gamba=.67 * k)
    return T, scrolla(v, 3.86, 4.70, 1.6, 4.4)
def siede_ulula(m, F0, k):
    """Verso: si siede, tira il muso al cielo e ulula, il petto si riempie e si svuota; si rialza."""
    P, R, O = attrezzi(F0, k); T = 3.3; F = {z: F0[z] for z in ZAMPE}; A = {n: F0[n] for n in ('pos', 'rot', 'collo1', 'collo2', 'testa', 'lombi', 'dorso', 'torace')}; q = lambda z, d, p: (F0[z][0] * (1.6 if d else 1), .02 * k if d else 0, F0[z][2] + d * k, p, -4 if d else F0[z][4])
    v = gesto(F0, T, [(.06, F), (.18, dict(collo1=(30, 0, 0), collo2=(8, 0, 0), testa=(-12, 0, 0), pos=R(0, -.08, -.02), lombi=(5, 0, 0), dorso=(4, 0, 0))), (.32, dict(Ps=q('Ps', .20, -20), Pd=F['Pd'], As=F['As'], Ad=F['Ad'])), (.50, dict(pos=R(0, -.25, -.06), rot=(-14, 0, 0), lombi=(5, 0, 0), dorso=(3, 0, 0), collo1=(26, 0, 0), collo2=(6, 0, 0), testa=(-8, 0, 0), bocca=.05, Ps=q('Ps', .22, -44), Pd=q('Pd', .13, -30), coda=(26, 0))), (.72, dict(pos=R(0, -.350, -.090), rot=(-27, 0, 0), lombi=(0, 0, 0), dorso=(0, 0, 0), torace=(-2, 0, 0), collo1=(10, 0, 0), collo2=(-4, 0, 0), testa=(-14, 0, 0), Ps=q('Ps', .22, -60), Pd=q('Pd', .14, -60), coda=(40, 6), codab=14)),
        (1.08, dict(pos=R(0, -.352, -.095), rot=(-28, 0, 0), torace=(-6, 0, 0), collo1=(-12, 0, 0), collo2=(-20, 0, 0), testa=(-24, 0, 0), bocca=.66, orecchie=(-34, 0), occhi=.75, ciglio=-.3)), (1.45, dict(testa=(-28, 6, 0), collo2=(-21, 5, 0), bocca=.76, torace=(-3, 0, 0))), (1.95, dict(testa=(-25, -6, 0), collo2=(-20, -5, 0), bocca=.60, torace=(-7, 0, 0))), (2.35, dict(testa=(-28, 0, 0), collo2=(-20, 0, 0), bocca=.70, torace=(-2, 0, 0), collo1=(-11, 0, 0))), (2.55, dict(pos=R(0, -.350, -.090), rot=(-26, 0, 0), bocca=.2, occhi=.2, orecchie=(-10, 0), ciglio=0, Ps=q('Ps', .22, -60), Pd=q('Pd', .14, -60))),
        (2.80, dict(pos=R(0, -.17, .01), rot=(-4, 0, 0), lombi=(6, 0, 0), dorso=(3, 0, 0), torace=(0, 0, 0), collo1=(28, 0, 0), collo2=(6, 0, 0), testa=(-24, 0, 0), bocca=.03, Ps=q('Ps', .22, -20), Pd=q('Pd', .13, -20), coda=(14, 0), codab=2)), (2.96, dict(Ps=q('Ps', .20, 0), Pd=F['Pd'])), (3.10, dict(Ps=F['Ps'], Pd=F['Pd'], pos=R(0, -.045, 0), rot=(0, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0))), (3.3, dict(F, **A))], anticipo={**SCIOLTO, 'rot': .02, 'collo2': -.02, 'testa': -.05}, gamba=.67 * k)
    return T, passetti(v, k, .05, 3.28, .06)
def rifai(m, r, F0, k):
    mo = B.MOLLA.get(m.NOME, {})
    if m.NOME == 'lupo':
        T, f = muore_lupo(m, F0, k); r['morte'] = (T, molle(regola(m, passetti(f, k, .08, .5, .03), T, False), T, False, k, **mo), False)
        T, f = cade_lupo(m, F0, k); r['caduto'] = (T, molle(regola(m, scrolla(passetti(f, k, 1.05, 1.5), 1.46, 1.80, 1.5), T, False), T, False, k, **mo), False)
        T, f = fermo_lupo(m, F0, k); r['fermo'] = (T, molle(regola(m, f, T, True), T, True, k, colpo_coda=.8, **mo), True)
        T = r['corre'][0]; f = galoppo(F0, k, T, 6.2, coda=(14, 0), codab=6, orecchie=(-28, 0), bocca=lambda w: .45 + .12 * c(w - 1.2), labbro=5, naso=.2, ciglio=.6, occhi=.08); r['corre'] = (T, molle(regola(m, f, T, True), T, True, k, **mo), True)
        for n, g in (('attacca1', morso_lupo), ('attacca2', balzo_lupo)): T, f = g(m, F0, k); r[n] = (T, molle(regola(m, f, T, False), T, False, k, **mo), False)
        for n, g in (('fermo2', stiracchia_lupo), ('ululato', siede_ulula)): T, f = g(m, F0, k); r[n] = (T, molle(regola(m, f, T, False), T, False, k, **mo), False)
