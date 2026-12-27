"""Movimenti a catena delle cinque bestie a quattro zampe (lupo, volpe, cinghiale, orso, iena). movimento.py da' lo scheletro, qui stanno i gesti.
Tre idee, prese guardando animali veri:
- ogni parte ha la sua curva e non si ferma a ogni posa: il bacino parte per primo, poi lombi, dorso, torace, collo e testa; coda e orecchie arrivano in ritardo e molleggiano;
- i piedi fanno passi veri: chi e' a terra non si muove, il tallone si alza da solo quando il corpo lo supera;
- ogni bestia ha la sua andatura: qui sotto una funzione per ognuna."""
import numpy as np
from forma import *
import movimento as M

s, c, pi2 = np.sin, np.cos, 2 * np.pi
ANTICIPO = dict(pos=.050, rot=.045, lombi=.034, dorso=.022, torace=.010, collo1=.0, collo2=-.012, testa=-.022, orecchie=-.050, coda=-.030, codab=-.015)   # secondi: chi parte prima e chi dopo, rispetto alle tappe scritte
FORME = dict(gAs=2, gAd=2, gPs=2, gPd=2, coda=2, orecchie=2, orecchio_s=3, orecchio_d=3, lingua=4, pos=3, rot=3, lombi=3, dorso=3, torace=3, collo1=3, collo2=3, testa=3, grugno=3, As=5, Ad=5, Ps=5, Pd=5)
ZAMPE = ('As', 'Ad', 'Ps', 'Pd')

def curva(P, periodo=None):
    """Curva morbida per punti (t, valore) che non si ferma ai punti di passaggio e non li supera (Fritsch e Carlson). periodo: si richiude su se stessa."""
    t = np.array([p[0] for p in P], float); y = np.array([np.atleast_1d(p[1]) for p in P], float)
    if periodo: t = np.concatenate([[t[-2] - periodo, t[-1] - periodo], t, [t[0] + periodo, t[1] + periodo]]) if len(t) > 1 else np.array([0., periodo]); y = np.concatenate([y[-2:], y, y[:2]]) if len(P) > 1 else np.concatenate([y, y])
    h = np.diff(t); d = np.diff(y, axis=0) / h[:, None]; m = np.zeros_like(y)
    for i in range(1, len(t) - 1):
        a, b = d[i - 1], d[i]; w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; ok = a * b > 0; m[i][ok] = (w1 + w2) / (w1 / a[ok] + w2 / b[ok])
    def f(x):
        x = x % periodo if periodo else x
        if x <= t[0]: return y[0]
        if x >= t[-1]: return y[-1]
        i = int(np.searchsorted(t, x, 'right')) - 1; u = (x - t[i]) / h[i]; u2, u3 = u * u, u * u * u
        return (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (3 * u2 - 2 * u3) * y[i + 1] + (u3 - u2) * h[i] * m[i + 1]
    return f

def gesto(F0, T, tappe, passi=None, anticipo={}, fine=None, tallone=1., gamba=.67):
    """Una mossa che parte e finisce ferma. tappe: [(tempo, {parte: valore})], ogni parte solo quando cambia. passi: {zampa: [(stacca, tocca, dove, {...})]}, dove = (di lato, avanti) in metri dal riposo.
    Nel passo: alt = altezza, via = [(quanto del passo, (x, y, z, polso, dita))] per i voli, m = inclinazione all'arrivo. fine: posa finale se non e' F0."""
    A = {**ANTICIPO, **anticipo}; vie = {}; Z = {z: tuple(F0[z]) for z in ZAMPE}
    for t, q in tappe:
        for k, v in q.items():
            if k not in vie: vie[k] = [(0., np.array(F0.get(k, (0.,) * FORME[k] if k in FORME else 0.), float))] if t > 1e-6 else []
            vie[k].append((t, np.array(v, float)))
    for k, P in vie.items():
        if P[-1][0] < T - 1e-6: P.append((T, np.array((fine or F0).get(k, F0.get(k, np.zeros_like(P[0][1]))), float)))
    C = {k: curva(P) for k, P in vie.items()}
    def tempo(k, t): a = A.get(k, 0.); return t + a * gradino(0, .06 + abs(a), t) * (1 - gradino(T - .08 - 2 * abs(a), T, t))
    val = lambda k, t: C[k](tempo(k, t)) if k in C else np.atleast_1d(np.array(F0.get(k, (0.,) * FORME.get(k, 1)), float))
    def appoggio(z, dove, t):   # la zampa a terra: polso e tallone seguono il corpo che le passa sopra
        p = val('pos', t); r = val('rot', t); R = 0. if z[0] == 'P' else .55; dz = (p[2] - (dove[1] - Z[z][2])) / gamba; giu = -(p[1] - F0['pos'][1]) / gamba
        m = (np.clip(70 * dz, -22, 58) - 60 * giu if z[0] == 'P' else np.clip(42 * dz, -20, 46) - 34 * max(giu, 0)) * tallone
        return np.array([dove[0], 0., dove[1], Z[z][3] + m, Z[z][4] + max(0., m - 34) * .5])
    def zampa(z, t):
        dove = (Z[z][0], Z[z][2])
        giro = (passi or {}).get(z, ())
        for n_, p in enumerate(giro):
            t0, t1, d = p[:3]; o = p[3] if len(p) > 3 else {}
            if t < t0: return appoggio(z, dove, t)
            if t < t1:
                u = (t - t0) / (t1 - t0); a, b = appoggio(z, dove, t0), appoggio(z, d, t1); ar = 8. * (tallone >= 1.) * float(np.clip((T - t1) / .05, 0, 1)); b[3] = o.get('m', b[3] - ar); b[4] = o.get('d', b[4])
                if 'via' in o: return curva([(0., a)] + [(x, np.array(v, float)) for x, v in o['via']] + [(1., b)])(u)
                L = np.hypot(d[0] - dove[0], d[1] - dove[1]); al = o.get('alt', min(.030 + .22 * L, .11) * gamba / .67); g = s(np.pi * u ** .85); e = u * u * (3 - 2 * u); r = a * (1 - e) + b * e; r[1] = al * g ** 1.25; pi = (58 if z[0] == 'A' else 30) * g ** 1.4; r[3] += pi; r[4] += pi * 1.1; return r
            po = min(.05, T - t1, (giro[n_ + 1][0] if n_ + 1 < len(giro) else T) - t1)
            if t < t1 + po: q = appoggio(z, d, t); m = o.get('m'); q[3:] = q[3:] + (np.array([m if m is not None else q[3] - 8. * (tallone >= 1.) * min(po / .05, 1), o.get('d', q[4])]) - q[3:]) * (1 - (t - t1) / po); return q   # la zampa si assesta
            dove = d
        return appoggio(z, dove, t)
    def f(t):
        q = dict(F0)
        for k in C: v = val(k, t); q[k] = v if k in FORME else float(v[0])
        for z in ZAMPE:
            if z not in C: q[z] = zampa(z, t)
        return q
    return f

def molla(x, dt, w, z, giri=1, ciclica=False):
    """x inseguito da una molla: arriva tardi, passa oltre, torna."""
    y = np.array(x[0], float); v = np.zeros_like(y); R = np.empty_like(x)
    for _ in range(giri if ciclica else 1):
        for i in range(len(x)): R[i] = y; v = v + dt * (w * w * (x[i] - y) - 2 * z * w * v); y = y + dt * v
    return R

def molle(f, T, ciclica, k=1., coda=(24., .34), colpo_coda=1., orecchie=1.):
    """Le parti che seguono: la coda e' un'onda che parte dalla radice e arriva in punta, le orecchie sbattono. Spinte dal moto del corpo, non disegnate a mano."""
    dt = 1 / 240; N = int(round(T / dt)); tt = np.arange(N + 1) * dt; Q = [f(min(x, T) if not ciclica else x % T) for x in tt[::2]]; g = lambda n, m: np.stack([np.interp(tt, tt[::2], np.array([np.atleast_1d(q.get(n, (0.,) * m))[j] for q in Q], float)) for j in range(m)], 1)
    P, Ro, Co = g('pos', 3), g('rot', 3), g('coda', 2); att = g('att', 1)[:, :1]; te = sum(g(n, 3) for n in ('rot', 'lombi', 'dorso', 'torace', 'collo1', 'collo2', 'testa')); Or = g('orecchie', 2); sp = lambda y: np.gradient(y, dt, axis=0) if not ciclica else (np.roll(np.pad(y[:-1], ((0, 1), (0, 0)), 'wrap'), -1, 0) - np.roll(np.concatenate([y[:-1], y[:1]]), 1, 0)) / (2 * dt)
    liscio = np.hanning(15); liscio /= liscio.sum(); L = lambda y: np.stack([np.convolve(np.pad(y[:, j], 7, 'wrap' if ciclica else 'edge'), liscio, 'valid') for j in range(y.shape[1])], 1)
    vp, vr = L(sp(P)) / k, L(sp(Ro)); vt = L(sp(te)); giri = 6 if ciclica else 1; onda = []
    x = Co + np.stack([np.clip(vp[:, 1] * 9 - vr[:, 0] * .035, -14, 14), np.clip(-vr[:, 1] * .05 - vp[:, 0] * 10, -16, 16)], 1) * colpo_coda * (1 - att)
    for i in range(5): x = molla(x, dt, coda[0] * (1 - .10 * i), coda[1] + .04 * i, giri, ciclica); onda.append(x)
    o = molla(Or + np.clip(np.stack([vt[:, 0] * -.045, np.abs(vt[:, 2]) * .02], 1) * orecchie, -16, 16) * (1 - att), dt, 40., .38, giri, ciclica)
    fin = (lambda t: 0.) if ciclica else (lambda t: gradino(T - .22, T, t)); inizio = (lambda t: 1.) if ciclica else (lambda t: gradino(0, .04, t))
    def h(t):
        q = dict(f(t)); x = (t % T if ciclica else min(max(t, 0.), T)) / dt; i = min(int(x), N - 1); u = x - i; w = inizio(t) * (1 - fin(t)) * (1 - min(1., float(q.get('att', 0.)))); at = lambda y: y[i] * (1 - u) + y[i + 1] * u
        b = np.array(q.get('coda', (0., 0.)), float)
        for n, y in enumerate(onda): q[f'coda{n + 1}'] = b + (at(y) - b) * w
        b = np.array(q.get('orecchie', (0., 0.)), float); q['orecchie'] = b + (at(o) - b) * w; return q
    return h

def catena(F0, T, vie, passi=None, k=1., **o):
    """Come gesto, ma ogni parte ha i suoi tempi scritti uno per uno. vie: {parte: [(tempo, valore)]}; per le parti da tre numeri il valore si somma al riposo, pos si misura in altezze di lupo."""
    ta = []
    for n, P in vie.items():
        for t, v in P: ta.append((t, {n: np.array(F0.get(n, (0.,) * 3), float) + np.array(v, float) * (k if n == 'pos' else 1.) if FORME.get(n) == 3 and n not in ('grugno', 'orecchio_s', 'orecchio_d') else v}))
    return gesto(F0, T, sorted(ta, key=lambda x: x[0]), passi, {n: 0. for n in ANTICIPO}, gamba=.67 * k, **o)

def pose_di(f):
    """Le pose scritte dentro una mossa di movimento.chiavi, anche se avvolta da un'altra funzione."""
    for x in (c_.cell_contents for c_ in f.__closure__ or ()):
        if isinstance(x, list) and x and isinstance(x[0], tuple) and isinstance(x[0][1], dict): return x
        if callable(x) and getattr(x, '__closure__', None) and (z := pose_di(x)): return z

def fluida(f, ritardo=1., fermi=()):
    """Una mossa scritta a pose (movimento.chiavi) resa continua: ogni parte attraversa le pose senza fermarsi e parte in catena. I piedi, chi e' a terra e le palpebre restano come scritti."""
    tappe = pose_di(f); T = tappe[-1][0]; prec, P = {}, []
    for t, q in tappe: prec = {**prec, **q}; P.append((t, prec))
    nomi = [n for n in P[-1][1] if (n in FORME or n in ('bocca', 'labbro', 'naso', 'ciglio', 'cresta', 'sc_s', 'sc_d', 'su_s', 'su_d', 'codab')) and n not in fermi]; C = {}
    for n in nomi: z = np.zeros_like(np.array(P[-1][1][n], float)); C[n] = curva([(t, np.array(q.get(n, z), float)) for t, q in P])
    Cz = {z: curva([(t, np.array(q[z], float)) for t, q in P]) for z in ZAMPE}
    def g(t):
        q = dict(f(t))
        i = min(max(int(np.searchsorted([p[0] for p in P], t, 'right')) - 1, 0), len(P) - 2); A, B = P[i][1], P[i + 1][1]
        for z in ZAMPE:   # chi striscia da un punto all'altro fa un passo (chiavi); chi e' per aria vola in curva
            if A[z][1] > .01 or B[z][1] > .01: q[z] = Cz[z](t)
        for n in nomi: a = ANTICIPO.get(n, 0.) * ritardo; x = C[n](t + a * gradino(0, .06 + abs(a), t) * (1 - gradino(T - .08 - 2 * abs(a), T, t))); q[n] = x if n in FORME else float(x[0])
        return q
    return g

def scrolla(f, t0, t1, forza=1., giri=3.2):
    """La bestia si scrolla: l'onda parte dalla testa e finisce alla coda."""
    def g(t):
        q = dict(f(t))
        if t0 < t < t1 + .2:
            o = lambda r: s(pi2 * giri * (t - r - t0) / (t1 - t0)) * gradino(t0, t0 + .06, t - r) * (1 - gradino(t0 + .55 * (t1 - t0), t1, t - r)) * forza
            for n, a, r in (('testa', V(0, 5, 21), 0.), ('collo2', V(0, 2, 9), .012), ('collo1', V(0, 0, -4), .02), ('torace', V(0, 0, -11), .045), ('dorso', V(0, 0, 4), .06), ('lombi', V(0, 0, 9), .075), ('rot', V(0, 0, -5), .085)): q[n] = np.array(q.get(n, (0, 0, 0)), float) + a * o(r)
            q['orecchie'] = np.array(q.get('orecchie', (0, 0)), float) + V(-10, 16) * abs(o(-.01)); q['coda'] = np.array(q.get('coda', (0, 0)), float) + V(0, 14) * o(.10); q['occhi'] = max(q.get('occhi', 0.), .7 * min(abs(o(0)) * 2, 1) * forza)
        return q
    return g

def scalcia(f, t0, t1, forza=1., hz=3.2):
    """A terra sul fianco annaspa: le zampe pedalano a vuoto, il petto si gonfia."""
    def g(t):
        q = dict(f(t)); w = gradino(t0, t0 + .10, t) * (1 - gradino(t1 - .12, t1, t)) * forza
        if w > 0:
            for z, fa in (('As', 0.), ('Ps', .35), ('Ad', .55), ('Pd', .85)): x = pi2 * (hz * (t - t0) - fa); v = np.array(q[z], float); q[z] = v + V(0, .020 * (1 + s(x + 1.2)), .085 * s(x), 16 * s(x + 1.6), 20 * s(x + 1.9)) * w * (1 if z[1] == 's' else .6)
            q['torace'] = np.array(q.get('torace', (0, 0, 0)), float) + V(2.5, 2, 0) * s(pi2 * 2.2 * (t - t0)) * w; q['bocca'] = q.get('bocca', 0.) + .10 * w * (1 + s(pi2 * 2.2 * (t - t0)))
        return q
    return g

def muso(t0, bocca, **q):
    """La faccia di chi prende una botta: occhi serrati per un attimo, labbra tirate, orecchie piatte, poi li riapre."""
    return {**dict(bocca=[(t0 + .02, .10), (t0 + .10, bocca), (t0 + .26, bocca * .45)], occhi=[(t0, .1), (t0 + .045, .85), (t0 + .13, .70), (t0 + .24, .12)], labbro=[(t0 + .07, 20), (t0 + .25, 14)], naso=[(t0 + .07, .75), (t0 + .25, .5)], ciglio=[(t0 + .05, 1.25), (t0 + .27, .9)], orecchie=[(t0 + .06, (-44, 14)), (t0 + .27, (-34, 8))]), **q}

# ---------------------------------------------------------------- lupo
def lupo(m, r, F0, k):
    A = getattr(m, 'ANDATURE', {}); vp, vc = A.get('passo', 1.25), A.get('corsa', 6.2); Tp, Tc = r['cammina'][0], r['corre'][0]
    def cammina(t):   # trotto basso: due zampe in croce insieme, la schiena resta piana e serpeggia, la testa sta sotto le spalle e quasi non si muove
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .50, dict(Ps=0, Ad=.03, Pd=.5, As=.53), (.085 * k, .055 * k), .60, k, (.015 * k, -.045 * k), .034)
        for z in ZAMPE: v = q[z]; q[z] = (-.030 * k, *v[1:])   # orme quasi su una riga
        q.update(pos=(-.006 * s(w) * k, (-.034 + .017 * c(2 * w - .25)) * k, 0), rot=(1.2 * s(2 * w + .3), -3.6 * c(w), 2.4 * s(w)), lombi=(-1.4 * c(2 * w - .4), 2.6 * c(w - .1), -.8 * s(w)), dorso=(1 - .8 * c(2 * w - .7), 2.4 * c(w - .2), -1.0 * s(w - .2)), torace=(1 + 1.4 * s(2 * w + 1.), 1.6 * c(w - .3), -1.6 * s(w - .2)),
                 collo1=(44 - 1.8 * s(2 * w + .2), -2.4 * c(w - .4), 0), collo2=(8 - 1.4 * s(2 * w - .3), -1.2 * c(w - .6), .8 * s(w - .5)), testa=(-46 + 2.4 * s(2 * w - .8), .6 * c(w - .8), 0), coda=(4, 0), codab=2, bocca=.10 + .03 * s(2 * w), orecchie=(-6, 2), ciglio=.4); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k), True)

def attrezzi(F0, k): return (lambda z, x=0., y=0., p=0., d=0.: (x * k, y * k, z * k, p, d)), (lambda x, y, z: V(x, y, z) * k), {z: (F0[z][0], F0[z][2]) for z in ZAMPE}

# ---------------------------------------------------------------- volpe
def volpe(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['volpe']; rin = dict(labbro=36, naso=1., ciglio=1.25, orecchie=(-68, 20), occhi=.14)
    def cammina(t):   # trotto in punta: orme su una riga, il piede di dietro cade dove si e' alzato quello davanti, la schiena non balla, la coda galleggia orizzontale
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .50, dict(Ps=0, Ad=.02, Pd=.5, As=.52), (.105 * k, .070 * k), .62, k, (.020 * k, -.030 * k), .022)
        for z in ZAMPE: v = q[z]; q[z] = (-.042 * k, *v[1:])
        o = s(w / 1.); q.update(pos=(-.005 * s(w) * k, (-.026 + .014 * c(2 * w - .3)) * k, 0), rot=(1.0 * s(2 * w + .3), -3.8 * c(w), 1.8 * s(w)), lombi=(1 - 1.6 * c(2 * w - .4), 2.8 * c(w - .1), -.6 * s(w)), dorso=(1 - .8 * c(2 * w - .7), 2.6 * c(w - .2), -.8 * s(w - .2)), torace=(.8 * s(2 * w + 1.), 1.6 * c(w - .3), -1.2 * s(w - .2)),
                 collo1=(24 - 1.4 * s(2 * w + .2), -2.6 * c(w - .4), 0), collo2=(5 - 1.0 * s(2 * w - .3), -1.4 * c(w - .6), .6 * s(w - .5)), testa=(-28 + 1.8 * s(2 * w - .8), .6 * c(w - .8), 0), codab=0, coda=(.5, 0), bocca=.03, orecchie=(4, -3), orecchio_s=(0, -13 * max(o, 0), 0), orecchio_d=(0, -13 * max(-o, 0), 0), ciglio=.3); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True)
    # due morsi di fioretto: entra bassa, pizzica a .32, scarta di lato, affonda a .47 e salta via all'indietro
    morso = gesto(F0, .90, [(.13, dict(pos=R3(0, -.100, -.080), rot=(4, 0, 0), lombi=(9, 0, 0), dorso=(4, 0, 0), collo1=(27, 0, 0), collo2=(-6, 0, 0), testa=(-20, 0, 0), bocca=.35, **rin, codab=-10, coda=(2, 0), sc_s=8, sc_d=8, su_s=.022 * k, su_d=.022 * k)), (.265, dict(pos=R3(.020, -.075, .120), rot=(-3, 2, 0), lombi=(-5, 0, 0), dorso=(-4, 0, 0), collo1=(23, 0, 0), collo2=(8, 0, 0), testa=(-33, 0, 8), bocca=1.35, sc_s=-14, sc_d=-4, codab=4, coda=(4, 4))), (.325, dict(pos=R3(.026, -.095, .165), testa=(-20, 0, 11), bocca=.12, occhi=.4)),
        (.395, dict(pos=R3(-.022, -.110, .095), rot=(2, -3, 0), lombi=(7, 0, 0), dorso=(4, -2, 0), collo1=(24, -4, 0), collo2=(-3, -6, 0), testa=(-20, -5, -8), bocca=.85, occhi=.14, codab=-4, coda=(4, -5))), (.455, dict(pos=R3(-.018, -.085, .235), rot=(-1, 0, 0), lombi=(-4, 0, 0), dorso=(-4, 0, 0), collo1=(26, 2, 0), collo2=(12, 2, 0), testa=(-36, 0, -10), bocca=1.32, codab=5)), (.500, dict(bocca=.12, testa=(-20, 2, -13), occhi=.45)), (.565, dict(pos=R3(-.010, -.115, .200), lombi=(6, 0, 0), collo1=(29, 5, 0), collo2=(12, 9, 0), testa=(-17, 14, 12), torace=(0, 3, 2), coda=(5, -6))),
        (.665, dict(pos=R3(.004, .015, .090), rot=(-7, 0, 0), lombi=(8, 0, 0), dorso=(5, 0, 0), torace=(0, 0, 0), collo1=(10, 0, 0), collo2=(2, 0, 0), testa=(-11, 0, 0), bocca=.30, labbro=22, naso=.6, ciglio=.7, orecchie=(-34, 8), occhi=.05, codab=-8, coda=(6, 0), sc_s=0, sc_d=0, su_s=0, su_d=0)), (.775, dict(pos=R3(0, -.070, -.015), rot=(1, 0, 0), lombi=(3, 0, 0), dorso=(0, 0, 0), collo1=(14, 0, 0), collo2=(4, 0, 0), testa=(-14, 0, 0), bocca=.12, labbro=8, codab=-22, coda=(0, 0)))],
        dict(As=[(.150, .275, (0, .29 * k), dict(m=-10)), (.590, .755, O['As'], dict(alt=.10 * k))], Ad=[(.165, .305, (0, .10 * k)), (.380, .465, (0, .25 * k), dict(m=-8)), (.605, .775, O['Ad'], dict(alt=.12 * k))], Ps=[(.300, .395, (0, .02 * k)), (.590, .735, O['Ps'], dict(alt=.08 * k))], Pd=[(.330, .425, (0, .12 * k)), (.605, .760, O['Pd'], dict(alt=.09 * k))]), gamba=G)
    r['attacca1'] = (.90, molle(morso, .90, False, k, **mo), False)
    # tuffo da caccia: orecchie puntate, si siede sulle anche, sale quasi dritta, si piega in cima e scende di muso; le zampe di dietro restano per aria e la coda frusta per tenere l'equilibrio
    d = .60; un = .012; I = lambda z, y=0., a=0., b=0., x=un: P(z, x, y, a, b)
    tuffo = gesto(F0, 1.70, [(.14, dict(orecchie=(12, -10), collo1=(-2, 0, 0), collo2=(-2, 0, 0), testa=(4, 0, 9), ciglio=.5, pos=R3(0, -.030, -.020))), (.27, dict(pos=R3(0, -.125, -.085), rot=(-3, 0, 0), lombi=(9, 0, 0), collo1=(6, 0, 0), testa=(4, 0, -6), codab=-14, coda=(1, 0), sc_s=8, sc_d=8, su_s=.020 * k, su_d=.020 * k)), (.365, dict(pos=R3(0, -.190, -.110), rot=(-8, 0, 0), lombi=(13, 0, 0), collo1=(16, 0, 0), collo2=(6, 0, 0), testa=(-6, 0, 0), codab=8, bocca=.03)),
        (.465, dict(pos=R3(0, .055, .060), rot=(-46, 0, 0), lombi=(-6, 0, 0), dorso=(-5, 0, 0), torace=(2, 0, 0), collo1=(24, 0, 0), collo2=(13, 0, 0), testa=(6, 0, 0), sc_s=-20, sc_d=-18, su_s=0, su_d=0, codab=36, coda=(2, 0), orecchie=(2, 0))), (.585, dict(pos=R3(0, .500, .285), rot=(-10, 0, 0), lombi=(13, 0, 0), dorso=(13, 0, 0), torace=(9, 0, 0), collo1=(30, 0, 0), collo2=(14, 0, 0), testa=(-8, 0, 0), codab=12, coda=(4, 16), bocca=.10, **{**rin, 'labbro': 16, 'orecchie': (-30, 8)})),
        (.690, dict(pos=R3(0, .530, .450), rot=(36, 0, 0), lombi=(9, 0, 0), dorso=(7, 0, 0), torace=(2, 0, 0), collo1=(18, 0, 0), collo2=(4, 0, 0), testa=(-34, 0, 0), bocca=.40, labbro=30, orecchie=(-60, 16), sc_s=-16, sc_d=-14, codab=18, coda=(6, -18))), (.790, dict(pos=R3(0, .270, d - .05), rot=(36, 0, 0), collo1=(26, 0, 0), collo2=(12, 0, 0), testa=(-24, 0, 4), bocca=.62, sc_s=-4, sc_d=-2, su_s=.024 * k, su_d=.024 * k, codab=22, coda=(6, 12))), (.835, dict(bocca=.08, occhi=.5, labbro=20)),
        (.900, dict(pos=R3(0, .060, d - .05), rot=(26, 0, 2), lombi=(12, 0, 0), dorso=(6, 0, 0), collo1=(35, 0, 0), collo2=(24, 0, 0), testa=(-16, 5, 8), codab=26, coda=(7, -14))), (.985, dict(pos=R3(.010, -.055, d - .07), rot=(14, 2, -2), lombi=(12, 0, 0), collo1=(38, 4, 0), collo2=(26, 7, 0), testa=(-20, 13, -10), torace=(0, 2, 2), codab=14, coda=(6, 18))), (1.075, dict(pos=R3(-.010, -.070, d - .09), rot=(11, -2, 2), collo1=(38, -4, 0), collo2=(25, -8, 0), testa=(-20, -13, 11), torace=(0, -2, -2), codab=8, coda=(5, -16))), (1.15, dict(pos=R3(0, -.085, d - .13), rot=(5, 0, 0), collo1=(28, 0, 0), collo2=(14, 0, 0), testa=(-22, 0, 0), torace=(0, 0, 0), bocca=.10)),
        (1.27, dict(pos=R3(0, .010, .330), rot=(-8, 0, 0), lombi=(9, 0, 0), dorso=(4, 0, 0), collo1=(13, 0, 0), collo2=(4, 0, 0), testa=(-14, 0, 0), labbro=10, naso=.4, ciglio=.6, orecchie=(-26, 6), occhi=.05, su_s=0, su_d=0, sc_s=-2, sc_d=0, codab=-6, coda=(2, 0))), (1.39, dict(pos=R3(0, -.075, .160), rot=(2, 0, 0), lombi=(5, 0, 0), dorso=(1, 0, 0), collo1=(16, 0, 0), testa=(-14, 0, 0), codab=-16)), (1.55, dict(pos=R3(0, -.036, .030), rot=(0, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0), collo1=(9, 0, 0), collo2=(3, 0, 0), testa=(-9, 0, 0), bocca=.05, labbro=2, naso=0, orecchie=(-4, 0)))],
        dict(As=[(.375, .775, (un * k, (d + .10) * k), dict(via=[(.24, I(.16, .42, 74, 80)), (.55, I(.44, .30, 36, 56)), (.80, I(d + .07, .11, 4, 12))], m=-4)), (1.165, 1.335, (0, .20 * k), dict(alt=.12 * k)), (1.42, 1.52, O['As'])], Ad=[(.385, .795, (un * k, (d + .04) * k), dict(via=[(.24, I(.10, .38, 78, 82)), (.55, I(.37, .26, 40, 58)), (.80, I(d + .01, .09, 6, 14))], m=-2)), (1.180, 1.355, (0, .10 * k), dict(alt=.13 * k)), (1.49, 1.60, O['Ad'])],
             Ps=[(.440, .945, (.07 * k, (d - .16) * k), dict(via=[(.22, I(.02, .33, 72, 104)), (.48, I(.10, .74, 78, 100)), (.72, I(.22, .56, 52, 66, .05))], m=6)), (1.170, 1.300, (.01 * k, .14 * k), dict(alt=.08 * k)), (1.44, 1.55, O['Ps'])], Pd=[(.452, .965, (.07 * k, (d - .06) * k), dict(via=[(.22, I(.10, .31, 70, 102)), (.48, I(.16, .70, 76, 98)), (.72, I(.30, .50, 48, 62, .05))], m=6)), (1.185, 1.320, (.01 * k, .22 * k), dict(alt=.08 * k)), (1.36, 1.47, O['Pd'])]), dict(pos=.02, rot=.02, coda=-.02), gamba=G)
    r['attacca2'] = (1.70, molle(tuffo, 1.70, False, k, coda=mo['coda'], colpo_coda=.5), False)

# ---------------------------------------------------------------- iena
def iena(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['iena']; rin = dict(labbro=36, naso=1., ciglio=1., orecchie=(-34, 10), occhi=.12)
    def cammina(t):   # passo sciolto a quattro tempi, quasi ambio: groppa bassa che ancheggia, spalle alte che rotolano, la testa pende e dondola in ritardo
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .60, dict(Ps=0, As=.19, Pd=.5, Ad=.69), (.080 * k, .040 * k), .58, k, (.030 * k, -.030 * k), .046)
        q.update(pos=(.018 * s(w + .3) * k, (-.062 + .010 * c(2 * w + .4)) * k, 0), rot=(-3.5 + .9 * s(2 * w), -4.6 * c(w - .1), 3.4 * s(w + .3)), lombi=(1, 2.6 * c(w - .2), -1.2 * s(w)), dorso=(2 - .8 * c(2 * w), 2.4 * c(w - .4), -1.6 * s(w - .1)), torace=(1.5 + 1.2 * s(2 * w + .4), 2.4 * c(w - .7), -3.0 * s(w - .4)),
                 collo1=(41 + 3.4 * s(2 * w + 1.4), 5.0 * c(w - 1.2), 0), collo2=(13 + 1.6 * s(2 * w + .8), 4.4 * c(w - 1.6), 1.5 * s(w - 1.2)), testa=(-45 - 3.0 * s(2 * w + .6), 2.0 * c(w - 2.0), 3.0 * s(w - 1.6)), coda=(1, 0), codab=1, bocca=.14 + .04 * s(2 * w), orecchie=(-5, 3), ciglio=.4); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True)
    tira = lambda t0, y, z, v: [(t0, dict(pos=R3(.006 * v, y + .020, z), rot=(-4, 2 * v, 0), lombi=(4, 2 * v, 0), torace=(1, 3 * v, 2 * v), collo1=(31, 4 * v, 0), collo2=(9, 6 * v, 0), testa=(-17, 7 * v, -10 * v))), (t0 + .060, dict(pos=R3(-.004 * v, y - .012, z - .080), rot=(-9, -v, 0), lombi=(10, 0, 0), collo1=(20, -2 * v, 0), collo2=(2, -2 * v, 0), testa=(-7, -3 * v, 4 * v)))]   # uno strappo: molla, poi tira con le anche a collo teso
    # morso che tiene: allunga il collo, chiude a .53 e non molla piu'; si siede sulle anche e tira tre volte
    strappo = gesto(F0, 1.10, [(.18, dict(pos=R3(0, -.100, -.100), rot=(-1, 0, 0), lombi=(7, 0, 0), dorso=(3, 0, 0), collo1=(27, 0, 0), collo2=(-9, 0, 0), testa=(-22, 0, -8), bocca=.35, **rin, codab=6, coda=(8, 0), sc_s=9, sc_d=9, su_s=.030 * k, su_d=.030 * k)), (.29, dict(pos=R3(0, -.125, -.125), collo1=(22, 0, 0), collo2=(-16, 0, 0), testa=(-14, 0, -10), bocca=.70)), (.43, dict(pos=R3(0, -.075, .110), rot=(1, 0, 0), lombi=(-3, 0, 0), dorso=(-2, 0, 0), collo1=(36, 0, 0), collo2=(11, 0, 0), testa=(-46, 0, 6), bocca=1.50, sc_s=-16, sc_d=-8, su_s=0, su_d=0)), (.505, dict(pos=R3(0, -.120, .215), rot=(3, 0, 0), collo1=(39, 0, 0), collo2=(16, 0, 0), testa=(-47, 0, 10), bocca=1.58, sc_s=-12, sc_d=-4, su_s=.020 * k, su_d=.020 * k)), (.550, dict(bocca=.12, labbro=28, naso=.9, occhi=.55))]
        + tira(.590, -.150, .185, 1) + tira(.720, -.165, .135, -1) + tira(.840, -.150, .085, 1) + [(.925, dict(bocca=.14, labbro=26)), (.965, dict(pos=R3(0, -.060, -.010), rot=(-1, 0, 0), lombi=(3, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(22, 0, 0), collo2=(5, 0, 0), testa=(-26, 0, 0), bocca=.40, occhi=.05, orecchie=(-18, 4), ciglio=.5, sc_s=-2, sc_d=2, su_s=0, su_d=0, codab=2, coda=(4, 0))), (1.03, dict(bocca=.10, labbro=8, naso=.2))],
        dict(As=[(.310, .455, (0, .38 * k), dict(m=-14)), (.860, .985, O['As'])], Ad=[(.375, .535, (0, .13 * k)), (.945, 1.045, O['Ad'])], Ps=[(.625, .715, (.03 * k, .060 * k)), (.985, 1.080, O['Ps'])], Pd=[(.520, .615, (.03 * k, .150 * k)), (.770, .860, (.02 * k, .060 * k)), (.905, 1.000, O['Pd'])]), gamba=G)
    r['attacca1'] = (1.10, molle(strappo, 1.10, False, k, **mo), False)
    # balzo basso e trascinata: parte da sotto, vola raso, azzanna a .80 e trascina indietro a scossoni un passo alla volta
    d = .62; balzo = gesto(F0, 1.70, [(.20, dict(pos=R3(0, -.135, -.075), rot=(-3, 0, 0), lombi=(8, 0, 0), dorso=(3, 0, 0), collo1=(42, 0, 0), collo2=(4, 0, 0), testa=(-44, 0, 0), bocca=.35, **rin, sc_s=10, sc_d=10, su_s=.040 * k, su_d=.040 * k, codab=5, coda=(8, 0))), (.36, dict(pos=R3(0, -.185, -.135), rot=(-5, 0, 0), lombi=(13, 0, 0), collo1=(36, 0, 0), collo2=(-8, 0, 0), testa=(-26, 0, -8), bocca=.6)), (.50, dict(pos=R3(0, -.040, .190), rot=(-13, 0, 0), lombi=(-5, 0, 0), dorso=(-4, 0, 0), collo1=(32, 0, 0), collo2=(8, 0, 0), testa=(-30, 0, 0), bocca=1.0, sc_s=-22, sc_d=-16, su_s=0, su_d=0, codab=12, coda=(13, 0))),
        (.64, dict(pos=R3(0, .075, .440), rot=(-5, 0, 0), collo1=(36, 0, 0), collo2=(12, 0, 0), testa=(-44, 0, 6), bocca=1.5, sc_s=-24, sc_d=-18)), (.775, dict(pos=R3(0, -.060, d), rot=(5, 0, 0), lombi=(5, 0, 0), dorso=(2, 0, 0), collo1=(40, 0, 0), collo2=(16, 0, 0), testa=(-46, 0, 10), bocca=1.55, sc_s=-10, sc_d=-2, su_s=.030 * k, su_d=.030 * k)), (.830, dict(bocca=.12, labbro=28, naso=.9, occhi=.55)), (.880, dict(pos=R3(0, -.165, d - .02), rot=(2, 0, 0), lombi=(11, 0, 0), collo1=(38, 0, 0), collo2=(14, 0, 0), testa=(-24, 0, -8), su_s=.040 * k, su_d=.040 * k))]
        + tira(.955, -.170, d - .06, 1) + tira(1.080, -.170, d - .18, -1) + tira(1.205, -.155, d - .30, 1) + [(1.285, dict(bocca=.14, labbro=26)), (1.35, dict(pos=R3(0, -.090, .200), rot=(-2, 0, 0), lombi=(4, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(29, 0, 0), collo2=(6, 0, 0), testa=(-30, 0, 0), bocca=.45, occhi=.08, su_s=.012 * k, su_d=.012 * k, sc_s=-3, sc_d=1)), (1.50, dict(pos=R3(0, -.050, .060), rot=(0, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0), collo1=(27, 0, 0), collo2=(9, 0, 0), testa=(-28, 0, 0), bocca=.16, labbro=10, naso=.3, ciglio=.5, orecchie=(-14, 2), codab=2, coda=(3, 0), su_s=0, su_d=0))],
        dict(As=[(.365, .760, (0, (d + .16) * k), dict(via=[(.25, P(.30, 0, .15, 54, 56)), (.65, P(.82, 0, .20, -16, 14))], m=-12)), (.985, 1.075, (0, .56 * k)), (1.235, 1.330, (0, .24 * k)), (1.480, 1.590, O['As'])], Ad=[(.378, .800, (0, (d + .03) * k), dict(via=[(.25, P(.20, 0, .13, 58, 58)), (.65, P(.68, 0, .16, -8, 18))], m=-8)), (1.110, 1.200, (0, .36 * k)), (1.360, 1.470, (0, .06 * k)), (1.570, 1.660, O['Ad'])],
             Ps=[(.475, .860, (.03 * k, (d - .06) * k), dict(via=[(.30, P(.02, 0, .11, 74, 92)), (.68, P(.38, 0, .11, 44, 52))], m=-12)), (1.045, 1.130, (.03 * k, .32 * k)), (1.290, 1.385, (.01 * k, .06 * k)), (1.545, 1.640, O['Ps'])], Pd=[(.490, .900, (.03 * k, (d + .05) * k), dict(via=[(.30, P(.10, 0, .10, 70, 88)), (.68, P(.46, 0, .10, 40, 48))], m=-12)), (.990, 1.070, (.03 * k, .44 * k)), (1.170, 1.255, (.02 * k, .22 * k)), (1.420, 1.520, O['Pd'])]), dict(pos=.025, rot=.030), gamba=G)
    r['attacca2'] = (1.70, molle(balzo, 1.70, False, k, **mo), False)

# ---------------------------------------------------------------- cinghiale
def cinghiale(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['cinghiale']; ira = dict(orecchie=(-34, 10), ciglio=1.2, naso=.8, labbro=10)
    def cammina(t):   # trotterella corto e nervoso: zampe quasi dritte che picchiettano, il corpo e' un pezzo solo, il muso fa si' a ogni passo, la coda batte
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .50, dict(Ps=0, Ad=.05, Pd=.5, As=.55), (.070 * k, .048 * k), .50, k, (.010 * k, -.030 * k), .040, (-4., -12.)); b = s(2 * w + .9)
        q.update(pos=R3(.008 * s(w), -.022 + .019 * b, 0), rot=(1.4 * s(2 * w + .2), -2.6 * c(w), 3.0 * s(w)), lombi=(0, 1.4 * c(w - .1), -.6 * s(w)), dorso=(0, 1.2 * c(w - .3), -1.2 * s(w)), torace=(1.2 * s(2 * w + .5), 1.2 * c(w - .5), -2.0 * s(w - .2)), collo1=(8 - 4.2 * s(2 * w - .1), -2.2 * c(w - .5), 0), collo2=(4 - 3.0 * s(2 * w - .6), -1.6 * c(w - .8), 0), testa=(-9 + 4.4 * s(2 * w - 1.2), 0, -1.8 * s(w - .5)), grugno=(4 * s(2 * w - 1.6), 0, 0), coda=(5, 9 * s(w + 1)), orecchie=(2, 0), bocca=.04, ciglio=.4, cresta=.08 + .06 * s(2 * w)); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True)
    # colpo di zanna: si raccoglie basso girato di lato, un passo, e tutto il treno davanti sale a strappo di traverso (.50); ricade battendo gli zoccoli
    inc = gesto(F0, 1.05, [(.17, dict(pos=R3(-.020, -.075, -.085), rot=(3, -3, 1), torace=(2, -5, 1), collo1=(17, -8, 0), collo2=(10, -8, 0), testa=(11, -7, 14), cresta=.8, bocca=.06, grugno=(-5, 0, 0), **ira, occhi=.10, sc_s=8, sc_d=8, su_s=.030 * k, su_d=.030 * k, codab=16, coda=(8, 0))), (.29, dict(pos=R3(-.026, -.095, -.110), rot=(4, -4, 2), torace=(3, -7, 2), collo1=(24, -10, 0), collo2=(14, -10, 0), testa=(17, -8, 21), cresta=1.)), (.415, dict(pos=R3(-.005, -.075, .115), rot=(4, 0, 0), torace=(2, -2, 0), collo1=(26, -4, 0), collo2=(15, -4, 0), testa=(15, -3, 14), sc_s=-10, sc_d=-4, su_s=.034 * k, su_d=.034 * k, codab=26)),
        (.500, dict(pos=R3(.022, -.020, .205), rot=(-7, 4, 4), lombi=(-2, 0, 0), dorso=(-2, 2, 0), torace=(-5, 6, 4), collo1=(4, 7, 4), collo2=(-4, 7, 6), testa=(-3, 6, -20), bocca=.10, occhi=.16, su_s=0, su_d=0, codab=40)), (.575, dict(pos=R3(.026, .004, .215), rot=(-9, 6, 5), torace=(-5, 7, 5), collo1=(-7, 11, 6), collo2=(-10, 10, 8), testa=(-12, 8, -33), grugno=(-9, 0, 0))), (.680, dict(pos=R3(.012, -.055, .165), rot=(2, 2, 1), lombi=(3, 0, 0), dorso=(0, 0, 0), torace=(2, 1, 0), collo1=(8, 4, 0), collo2=(4, 3, 0), testa=(-1, 2, -8), su_s=.036 * k, su_d=.036 * k, grugno=(6, 0, 0), bocca=.06, occhi=.1, codab=18)),
        (.790, dict(pos=R3(0, -.050, .085), rot=(1, 0, 0), lombi=(1, 0, 0), torace=(0, 0, 0), collo1=(11, 0, 0), collo2=(7, 0, 0), testa=(2, 0, 3), grugno=(0, 0, 0), su_s=.012 * k, su_d=.012 * k, cresta=.85, sc_s=0, sc_d=0)), (.930, dict(pos=R3(0, -.022, .010), rot=(0, 0, 0), collo1=(6, 0, 0), collo2=(4, 0, 0), testa=(-4, 0, 0), orecchie=(-14, 4), labbro=3, naso=.2, ciglio=.6, cresta=.55, occhi=0, codab=5, su_s=0, su_d=0))],
        dict(As=[(.285, .390, (0, .235 * k), dict(m=-4)), (.420, .650, (0, .24 * k), dict(alt=.15 * k)), (.830, .950, O['As'])], Ad=[(.310, .405, (0, .095 * k)), (.426, .635, (0, .11 * k), dict(alt=.14 * k)), (.740, .850, O['Ad'])], Ps=[(.420, .520, (0, .080 * k)), (.880, .980, O['Ps'])], Pd=[(.455, .550, (0, .160 * k)), (.780, .880, O['Pd'])]), gamba=G)
    r['attacca1'] = (1.05, molle(inc, 1.05, False, k, **mo), False)
    # carica: gratta due volte, si rannicchia, parte a testa bassa e solleva le zanne nell'urto (.86)
    d = .50; z0 = F0['Ad'][2] / k; raspa = [(0., P(z0)), (.12, P(.09, 0, .085, 42, 46)), (.19, P(.13, 0, .006, -4, 8)), (.30, P(-.17, 0, .006, 40, 14)), (.38, P(.09, 0, .090, 44, 46)), (.45, P(.13, 0, .006, -4, 8)), (.555, P(-.16, 0, .006, 40, 14)), (.61, P(z0)), (.655, P(z0, 0, 0, 14, 0)), (.725, P(.24, 0, .11, 44, 46)), (.80, P(d + .04, 0, .03, -6, 6)), (.825, P(d + .02, 0, 0, -6, 0))]
    car = gesto(F0, 1.45, [(.13, dict(pos=R3(.024, -.045, -.020), rot=(2, 0, -2), cresta=.75, bocca=.08, codab=20, coda=(10, 0), collo1=(20, 0, 0), collo2=(12, 0, 0), testa=(10, 2, 3), **ira, occhi=0.)), (.28, dict(pos=R3(.026, -.060, -.045), rot=(3, 1, -2), testa=(15, 4, 3), grugno=(-12, 0, 0), collo1=(23, 2, 0))), (.38, dict(cresta=1., grugno=(0, 0, 0), testa=(12, -2, -2), collo1=(20, -1, 0), pos=R3(.022, -.050, -.040))), (.53, dict(pos=R3(.018, -.080, -.085), rot=(3, 1, -1), grugno=(-12, 0, 0), bocca=.16, codab=34, testa=(16, 3, 2), collo1=(23, 1, 0))), (.625, dict(pos=R3(0, -.095, -.125), rot=(2, 0, 0), lombi=(7, 0, 0), dorso=(2, 0, 0), su_s=.030 * k, su_d=.030 * k, sc_s=8, sc_d=8, collo1=(23, 0, 0), testa=(14, 0, 0))),
        (.735, dict(pos=R3(0, -.020, .200), rot=(-6, 0, 0), lombi=(-5, 0, 0), dorso=(-2, 0, 0), collo1=(23, 0, 0), collo2=(14, 0, 0), testa=(15, 0, -3), sc_s=-22, sc_d=-14, su_s=0, su_d=0, codab=60, coda=(14, 0))), (.825, dict(pos=R3(0, -.060, d - .01), rot=(6, 0, 0), lombi=(5, 0, 0), dorso=(1, 0, 0), collo1=(20, 0, 0), collo2=(13, 0, 0), testa=(13, 0, -9), sc_s=-6, sc_d=0, su_s=.036 * k, su_d=.036 * k)), (.885, dict(pos=R3(0, -.030, d + .06), rot=(-3, 0, 2), torace=(-3, 0, 2), collo1=(5, 2, 0), collo2=(0, 2, 0), testa=(-2, 2, 6), bocca=.09, occhi=.2, grugno=(-8, 0, 0), su_s=0, su_d=0)), (.965, dict(pos=R3(0, -.004, d + .07), rot=(-8, 0, 2), lombi=(1, 0, 0), torace=(-5, 2, 2), collo1=(-6, 5, 3), collo2=(-10, 5, 4), testa=(-14, 5, 20))),
        (1.070, dict(pos=R3(0, -.070, d - .02), rot=(3, 0, 0), lombi=(4, 0, 0), torace=(2, 0, 0), collo1=(10, 1, 0), collo2=(6, 1, 0), testa=(0, 0, 4), su_s=.040 * k, su_d=.040 * k, grugno=(6, 0, 0), occhi=.05, bocca=.10, codab=22)), (1.180, dict(pos=R3(0, -.050, .300), rot=(1, 0, 0), lombi=(1, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), grugno=(0, 0, 0), collo1=(11, 0, 0), testa=(1, 0, 0), su_s=.012 * k, su_d=.012 * k, cresta=.8, orecchie=(-24, 5))), (1.320, dict(pos=R3(0, -.030, .075), rot=(0, 0, 0), collo1=(6, 0, 0), collo2=(4, 0, 0), testa=(-4, 0, 0), sc_s=0, sc_d=0, su_s=0, su_d=0, orecchie=(-8, 0), labbro=3, naso=.3, ciglio=.6, bocca=.04, codab=5, cresta=.4))],
        dict(As=[(.640, .800, (0, (d + .13) * k), dict(via=[(.45, P(.36, 0, .13, 34, 42))], m=-10)), (.880, 1.040, (0, (d + .06) * k), dict(alt=.12 * k)), (1.090, 1.190, (0, .26 * k)), (1.310, 1.400, O['As'])], Ps=[(.725, .865, (0, (d - .09) * k), dict(via=[(.45, P(.18, 0, .10, 60, 74))], m=0)), (1.120, 1.215, (0, .16 * k)), (1.330, 1.420, O['Ps'])], Pd=[(.745, .890, (0, (d + .00) * k), dict(via=[(.45, P(.26, 0, .09, 56, 70))], m=0)), (1.045, 1.140, (0, .28 * k)), (1.245, 1.335, O['Pd'])]), gamba=G)
    aD = curva([(t, np.array(v, float)) for t, v in raspa]); dopo = gesto({**F0, 'Ad': P(d + .02)}, 1.45, [(.05, dict(pos=F0['pos']))], dict(Ad=[(.875, 1.055, (0, (d - .04) * k), dict(alt=.10 * k)), (1.180, 1.280, O['Ad'])]), gamba=G)
    def carica(t): q = car(t); q['Ad'] = aD(t) if t < .83 else dopo(t)['Ad']; q['sc_d'] = q['sc_d'] - (float(np.clip((aD(t)[2] / k - z0) * 55, -10, 10)) if t < .62 else 0); return q
    r['attacca2'] = (1.45, molle(carica, 1.45, False, k, **mo), False)

# ---------------------------------------------------------------- orso
def orso(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']
    def cammina(t):   # ambio pesante: le due zampe dello stesso lato vanno insieme, tutto il peso si sposta da una parte all'altra, le spalle rotolano una alla volta, la testa pende e arriva dopo
        w = pi2 * t / Tp; q = {**F0, **m.pianta(t, Tp, vp, .62, dict(Ps=0, As=.13, Pd=.5, Ad=.63), (.102, .050), .5, (.010, -.030), .058, (-.040, -.036), volo=(62., 8.))}; l = c(w - pi2 * .40)
        q.update(pos=(.050 * l, -.052 + .017 * c(2 * w - 1.4), 0), rot=(1 + 1.2 * s(2 * w), 5.0 * c(w), -4.6 * l), lombi=(0, -3.2 * c(w - .15), 1.6 * l), dorso=(1.5 - .8 * c(2 * w), -3.0 * c(w - .3), 2.2 * c(w - pi2 * .43)), torace=(1.5 + 1.6 * s(2 * w + .8), 2.4 * c(w - 1.0), 4.4 * c(w - pi2 * .46)), collo1=(29 + 3.2 * s(2 * w + 1.6), 4.6 * s(w - .9), 1.0 * l), collo2=(11 - 1.6 * s(2 * w + 1.3), 5.0 * s(w - 1.3), 1.5 * s(w - 1.2)), testa=(-28 - 2.4 * s(2 * w + 1.9), 2.6 * s(w - 1.8), 4.4 * c(w - pi2 * .55)), bocca=.06 + .04 * s(2 * w), orecchie=(-4 + 3 * s(2 * w), 0)); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, 1., colpo_coda=0., orecchie=.6), True)
    for n in ('attacca1', 'attacca2'): r[n] = (r[n][0], molle(fluida(r[n][1], 1.15), r[n][0], False, 1., colpo_coda=0., orecchie=.6), False)
    r['ululato'] = (r['ululato'][0], molle(fluida(r['ululato'][1]), r['ululato'][0], False, 1., colpo_coda=0., orecchie=.6), False)

# ---------------------------------------------------------------- colpito: la botta arriva sulla spalla sinistra e viaggia dal corpo alla testa
def colpito_lupo(F0, k):   # incassa basso, il collo resta indietro e poi frusta, finisce gia' girato verso chi l'ha colpito con i denti fuori
    P = lambda z, x, dz: (x * k, F0[z][2] + dz * k)
    return .45, catena(F0, .45, dict(muso(.02, .42), pos=[(.055, (-.042, -.045, -.050)), (.15, (-.066, -.088, -.080)), (.30, (-.030, -.050, -.030))], rot=[(.055, (2, -4, 7)), (.13, (-1, -4, 6)), (.26, (0, 1, 0)), (.35, (0, 1, -1))], lombi=[(.070, (5, -3, 0)), (.18, (5, -2, 0)), (.31, (1, 1, 0))],
        dorso=[(.083, (4, -4, 1)), (.20, (2, -2, 0)), (.32, (0, 2, 0))], torace=[(.095, (3, -8, 5)), (.20, (1, -2, 1)), (.32, (-1, 3, -2))], collo1=[(.045, (-3, 5, 0)), (.125, (10, -9, 0)), (.24, (6, -1, 0)), (.34, (2, 3, 0))], collo2=[(.060, (-3, 7, 2)), (.150, (3, -11, -4)), (.26, (0, 0, 0)), (.355, (0, 4, 1))],
        testa=[(.075, (5, 6, 5)), (.178, (6, -13, -15)), (.285, (-5, 3, 5)), (.38, (-1, 3, -1))], su_s=[(.09, .036 * k), (.24, .012 * k)], sc_s=[(.09, 9), (.26, 0)], su_d=[(.12, .022 * k), (.27, .006 * k)], coda=[(.10, (9, -10)), (.26, (7, 5))], codab=[(.12, 6), (.30, 2)]),
        dict(Ad=[(.045, .15, P('Ad', .075, -.075)), (.31, .44, P('Ad', 0, 0))], Pd=[(.09, .20, P('Pd', .03, -.12)), (.33, .45, P('Pd', 0, 0))]), k)

def colpito_volpe(F0, k):   # leggera: la botta la sbalza di lato, tutte e quattro le zampe si staccano, schiena a gobba, guaito, la coda resta indietro
    P = lambda z, x, dz: (x * k, F0[z][2] + dz * k); v = lambda x, y, z, a, b: [(.45, (x * k, y * k, z * k, a, b))]
    return .45, catena(F0, .45, dict(muso(.015, .75), pos=[(.050, (-.060, .020, -.050)), (.12, (-.125, .045, -.110)), (.20, (-.120, -.075, -.115)), (.33, (-.045, -.035, -.045))], rot=[(.050, (-6, -8, 10)), (.13, (-9, -9, 7)), (.22, (-3, -2, -2)), (.33, (0, 1, 0))], lombi=[(.065, (10, -3, 0)), (.15, (12, -3, 0)), (.27, (2, 1, 0))],
        dorso=[(.075, (8, -5, 1)), (.17, (6, -2, 0)), (.29, (0, 2, 0))], torace=[(.085, (4, -9, 5)), (.18, (0, -2, 1)), (.29, (-1, 3, -2))], collo1=[(.040, (-6, 7, 0)), (.115, (4, -11, 0)), (.22, (12, 0, 0)), (.33, (4, 2, 0))], collo2=[(.055, (-6, 9, 2)), (.138, (0, -13, -4)), (.24, (4, 2, 0)), (.34, (0, 4, 0))],
        testa=[(.068, (8, 8, 6)), (.165, (-8, -14, -18)), (.27, (-6, 6, 8)), (.37, (0, 3, -2))], su_s=[(.08, .030 * k), (.22, .012 * k)], sc_s=[(.09, 10), (.26, 0)], coda=[(.10, (10, -16)), (.21, (-6, 8)), (.34, (1, -3))], codab=[(.11, 4), (.24, -14)]),
        dict(As=[(.030, .150, P('As', -.05, -.10), dict(via=v(-.02, .075, -.02, 40, 40))), (.31, .43, P('As', 0, 0))], Ad=[(.020, .165, P('Ad', .13, -.11), dict(via=v(.07, .095, -.10, 46, 46))), (.27, .39, P('Ad', 0, 0))], Ps=[(.050, .180, P('Ps', -.05, -.11), dict(via=v(-.02, .070, -.10, 34, 40))), (.29, .41, P('Ps', 0, 0))], Pd=[(.040, .170, P('Pd', .11, -.10), dict(via=v(.06, .080, -.02, 34, 40))), (.33, .45, P('Pd', 0, 0))]), k)

def colpito_cinghiale(F0, k):   # un blocco: le spalle incassano, le zampe davanti battono la terra, il muso schizza su e torna subito basso e cattivo, la cresta si rizza
    P = lambda z, x, dz: (x * k, F0[z][2] + dz * k)
    return .45, catena(F0, .45, dict(muso(.02, .16, labbro=[(.09, 8), (.30, 6)], ciglio=[(.07, 1.3), (.30, 1.2)]), pos=[(.050, (-.055, -.030, -.050)), (.14, (-.080, -.070, -.070)), (.28, (-.025, -.045, -.010))], rot=[(.050, (1, -4, 8)), (.14, (3, -5, 5)), (.27, (3, 1, -1))], lombi=[(.065, (1, -3, 0)), (.18, (2, -2, 0))], dorso=[(.075, (0, -4, 1)), (.19, (1, -1, 0)), (.31, (0, 1, 0))],
        torace=[(.088, (-2, -9, 6)), (.20, (3, -2, 1)), (.31, (1, 3, -2))], collo1=[(.045, (5, 4, 0)), (.120, (-5, -10, 2)), (.24, (9, 0, 0)), (.34, (6, 3, 0))], collo2=[(.058, (4, 5, 0)), (.143, (-5, -11, -3)), (.26, (7, 0, 0)), (.355, (4, 4, 0))], testa=[(.070, (6, 4, 4)), (.168, (-7, -10, -14)), (.28, (9, 3, 6)), (.38, (4, 2, 0))],
        grugno=[(.12, (-14, 0, 0)), (.24, (8, 0, 0))], cresta=[(.07, .2), (.16, 1.), (.36, .8)], su_s=[(.085, .050 * k), (.22, .020 * k)], sc_s=[(.09, 14), (.25, 2)], su_d=[(.13, .028 * k), (.27, .012 * k)], coda=[(.09, (12, -22)), (.20, (8, 18)), (.30, (4, -8))], codab=[(.10, 14), (.33, 4)]),
        dict(Ad=[(.035, .115, P('Ad', .085, -.030)), (.32, .43, P('Ad', 0, 0))], As=[(.14, .235, P('As', .0, -.065), dict(alt=.05 * k)), (.35, .45, P('As', 0, 0))], Pd=[(.075, .165, P('Pd', .055, -.055)), (.29, .40, P('Pd', 0, 0))]), k)

def colpito_iena(F0, k):   # cede dietro: la groppa si siede, il collo lungo fa la frusta e la testa arriva per ultima, a bocca aperta
    P = lambda z, x, dz: (x * k, F0[z][2] + dz * k)
    return .45, catena(F0, .45, dict(muso(.025, .62), pos=[(.055, (-.040, -.065, -.055)), (.16, (-.060, -.150, -.100)), (.31, (-.025, -.075, -.035))], rot=[(.055, (-3, -5, 6)), (.15, (-5, -5, 4)), (.29, (-2, 1, 0))], lombi=[(.070, (3, -3, 0)), (.19, (2, -2, 0)), (.32, (0, 1, 0))], dorso=[(.083, (3, -4, 1)), (.20, (3, -1, 0)), (.32, (0, 2, 0))],
        torace=[(.095, (3, -8, 5)), (.21, (3, -1, 0)), (.32, (0, 3, -2))], collo1=[(.050, (-4, 7, 0)), (.130, (11, -13, 2)), (.25, (13, 0, 0)), (.35, (5, 4, 0))], collo2=[(.070, (-6, 10, 2)), (.160, (6, -15, -5)), (.275, (7, 3, 0)), (.37, (2, 5, 0))], testa=[(.085, (9, 7, 6)), (.192, (5, -13, -17)), (.300, (-6, 6, 8)), (.39, (-3, 2, -3))],
        su_s=[(.09, .034 * k), (.25, .018 * k)], sc_s=[(.10, 10), (.27, 2)], su_d=[(.13, .020 * k), (.28, .010 * k)], coda=[(.10, (-4, -12)), (.27, (-6, 8))], codab=[(.12, -8), (.33, -3)]),
        dict(Ad=[(.05, .16, P('Ad', .070, -.045)), (.31, .43, P('Ad', 0, 0))], Ps=[(.075, .18, P('Ps', .05, .045)), (.33, .45, P('Ps', 0, 0))], Pd=[(.13, .235, P('Pd', .06, .030)), (.35, .45, P('Pd', 0, 0))]), k)

def colpito_orso(F0, k):   # una montagna: il corpo ondeggia appena, la spalla rotola indietro, la testa bassa arriva tardi e torna su a bocca aperta
    P = lambda z, x, dz: (F0[z][0] + x, F0[z][2] + dz)
    return .50, catena(F0, .50, dict(muso(.03, .55, orecchie=[(.10, (-48, 16)), (.32, (-38, 8))]), pos=[(.065, (-.040, -.030, -.045)), (.18, (-.075, -.065, -.060)), (.34, (-.035, -.040, -.020))], rot=[(.065, (1, -4, 5)), (.17, (1, -4, 5)), (.32, (0, 1, -1.5))], lombi=[(.080, (3, -3, 1)), (.20, (3, -2, 0)), (.34, (0, 1, 0))], dorso=[(.092, (4, -4, 2)), (.21, (2, -2, 0)), (.35, (0, 2, -1))],
        torace=[(.105, (3, -9, 6)), (.22, (1, -3, 2)), (.35, (-1, 3, -3))], collo1=[(.055, (-2, 5, 0)), (.140, (8, -10, 0)), (.27, (6, -1, 0)), (.37, (-1, 3, 0))], collo2=[(.075, (-2, 7, 2)), (.170, (4, -11, -4)), (.29, (2, 1, 0)), (.39, (-2, 4, 0))], testa=[(.090, (4, 5, 5)), (.200, (7, -12, -14)), (.32, (-6, 3, 6)), (.42, (-3, 3, -2))],
        su_s=[(.10, .070), (.25, .025)], sc_s=[(.10, 14), (.28, 0)], dentro_s=[(.11, .03), (.28, 0.)], su_d=[(.15, .045), (.30, .012)]),
        dict(Ad=[(.06, .20, P('Ad', .105, -.015), dict(alt=.05)), (.35, .48, P('Ad', 0, 0), dict(alt=.05))], Pd=[(.12, .25, P('Pd', .05, -.05), dict(alt=.04)), (.37, .50, P('Pd', 0, 0), dict(alt=.04))]), 1., tallone=0.)
COLPITO = dict(lupo=colpito_lupo, volpe=colpito_volpe, cinghiale=colpito_cinghiale, orso=colpito_orso, iena=colpito_iena)

def neutro(f, F0, lato=.45):
    """Il gioco sa da che parte arriva il colpo e ci piega il corpo (reazione.ts); la clip e' una sola e pende a sinistra. Di suo tiene intero lo schiaccio e il rinculo, meno di meta' lo sbandamento: chi colpisce dall'altra parte non vede la bestia andargli incontro."""
    def g(t):
        q = f(t)
        for n in ('rot', 'lombi', 'dorso', 'torace', 'collo1', 'collo2', 'testa'): v = np.array(q.get(n, (0., 0., 0.)), float); z = np.array(F0.get(n, (0., 0., 0.)), float); v[1:] = z[1:] + (v[1:] - z[1:]) * lato; q[n] = v
        for n in ('pos', *ZAMPE): v = np.array(q[n], float); v[0] = F0[n][0] + (v[0] - F0[n][0]) * lato; q[n] = v
        return q
    return g

BESTIE = dict(lupo=lupo, volpe=volpe, cinghiale=cinghiale, orso=orso, iena=iena)
def rifai(m, r, F0, k):
    """Mette i movimenti nuovi al posto di quelli comuni."""
    if m.NOME not in COLPITO: return
    F0 = {n: v for n, v in dict(r['fermo2'][1](0.)).items() if not n[:4] == 'coda' or n in ('coda', 'codab')}   # il riposo di questa bestia
    import azioni_bestie; F0 = azioni_bestie.riposo(m.NOME, F0, k)
    d, f = COLPITO[m.NOME](F0, k); f = neutro(f, F0); r['colpito'] = (d, molle(f, d, False, k, **MOLLA.get(m.NOME, {})), False)
    if m.NOME in BESTIE: BESTIE[m.NOME](m, r, F0, k)
    azioni_bestie.rifai(m, r, F0, k)
MOLLA = dict(volpe=dict(coda=(20., .30), colpo_coda=.8), cinghiale=dict(coda=(34., .22)), orso=dict(colpo_coda=0., orecchie=.6), iena=dict(coda=(26., .34)))
