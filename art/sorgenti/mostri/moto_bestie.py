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
FORME = dict(coda=2, orecchie=2, orecchio_s=3, orecchio_d=3, lingua=4, pos=3, rot=3, lombi=3, dorso=3, torace=3, collo1=3, collo2=3, testa=3, grugno=3, As=5, Ad=5, Ps=5, Pd=5)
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
    def corre(t):   # galoppo rotante, due voli: allungato dopo la spinta di dietro, raccolto dopo quella davanti
        f = t / Tc; w = pi2 * f; q = M.andatura(t, Tc, vc, .205, dict(Pd=0, Ps=.09, As=.45, Ad=.55), (.135 * k, .095 * k), .46, k, (.080 * k, -.028 * k), .016, (-30., -30.))
        a = lambda x: c(w - pi2 * x); e, g = a(.385), max(-a(.385), 0.); l = max(a(.40), 0.)
        q.update(pos=(0, (-.040 - .026 * c(2 * (w - pi2 * .14))) * k, -.058 * e * k), rot=(4.5 * a(.62) - 21 * g + 5 * l, 1.5 * s(w), 2.0 * s(w)), lombi=(6 - 16 * a(.40), 0, 0), dorso=(5 - 13 * a(.42), 0, -.8 * s(w)), torace=(-2 + 8 * a(.43), 0, -1.4 * s(w)), collo1=(29 + 7 * a(.40), 0, 0), collo2=(7 + 4 * a(.52), 0, 0), testa=(-31 + 5 * a(.05), 0, 0), codab=6, coda=(15, 0), orecchie=(-28, 0), bocca=.42 + .10 * a(.2), labbro=5, naso=.2, ciglio=.6, occhi=.08); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k), True); r['corre'] = (Tc, molle(corre, Tc, True, k), True)
    P = lambda z, x=0., y=0., p=0., d=0.: (x * k, y * k, z * k, p, d); R3 = lambda x, y, z: V(x, y, z) * k; O = {z: (F0[z][0], F0[z][2]) for z in ZAMPE}; rin = dict(labbro=38, naso=1., ciglio=1., orecchie=(-38, 8), occhi=.14)
    # fermo, otto secondi: respira, sposta il peso, drizza un orecchio e guarda di lato; poi abbassa il muso e fiuta il terreno
    v8 = gesto(F0, 8., [(.6, dict(pos=R3(0, -.016, 0), testa=F0['testa'], collo1=F0['collo1'], collo2=F0['collo2'])), (.95, dict(orecchio_s=(6, -16, 0), testa=(-19, 3, 2))), (1.25, dict(orecchio_s=(4, -8, 0), pos=R3(-.014, -.018, -.010), rot=(0, 0, -.8), collo1=(9, 8, 0), collo2=(2, 8, 0), testa=(-15, 9, 4), torace=(-1, 1.5, 0), orecchie=(6, -4))),
        (2.55, dict(collo1=(10, 9, 0), collo2=(2, 9, 0), testa=(-15, 11, 7), orecchio_d=(0, 0, 0))), (2.68, dict(orecchio_d=(-14, -26, 6))), (2.86, dict(orecchio_d=(0, 0, 0), orecchio_s=(0, 0, 0))), (3.05, dict(testa=(-16, 12, 6))), (3.60, dict(collo1=(17, 0, 0), collo2=(5, -1, 0), testa=(-20, -2, 0), torace=(0, 0, 0), orecchie=(0, 0))), (4.1, dict(pos=R3(0, -.016, 0), rot=(0, 0, 0))),
        (4.75, dict(pos=R3(.016, -.050, .018), rot=(5, 0, .8), dorso=(2, 0, 0), torace=(1, -1, 0), collo1=(46, -4, 0), collo2=(26, -4, 0), testa=(-30, -2, 0), su_s=.016 * k, su_d=.022 * k, sc_s=3, sc_d=6, orecchie=(-6, 2))), (5.00, dict(testa=(-25, -5, 2), naso=.35)), (5.20, dict(testa=(-31, -7, 0), naso=0.)), (5.42, dict(testa=(-25, -3, -2), naso=.35, collo1=(48, 1, 0))), (5.64, dict(testa=(-31, 2, 0), naso=0.)), (5.86, dict(testa=(-26, 5, 2), naso=.3, collo1=(47, 5, 0), collo2=(26, 3, 0))), (6.10, dict(testa=(-30, 3, 0), naso=0.)),
        (6.75, dict(pos=R3(0, -.012, -.006), rot=(0, 0, 0), dorso=(0, 0, 0), torace=(-1, 0, 0), collo1=(10, 1, 0), collo2=(3, 0, 0), testa=(-15, 1, 0), su_s=0, su_d=0, sc_s=-2, sc_d=2, orecchie=(4, -2), bocca=.03)), (6.95, dict(bocca=.16, testa=(-18, 1, 0))), (7.15, dict(bocca=.03)), (7.35, dict(testa=(-19, 0, 0)))], anticipo=dict(pos=.12, rot=.10, lombi=.08, dorso=.06, torace=.04, collo2=-.03, testa=-.06), gamba=.67 * k)
    def fermo(t):
        q = v8(t); b = s(pi2 * t / 2); b2 = s(pi2 * t / 2 - .5); w = pi2 * t / 8; a = lambda n, *v: np.array(q[n], float) + V(*v); oc = sum(np.exp(-((t - x) / .055) ** 2) for x in (1.20, 3.55, 6.65)); q.update(pos=a('pos', .004 * k * s(3 * w), .003 * k * b, 0), dorso=a('dorso', .7 * b, 0, 0), torace=a('torace', -.9 * b, 0, .4 * s(3 * w)), collo1=a('collo1', 1.3 * b2, 0, 0), collo2=a('collo2', -1.2 * b2, 0, 0), testa=a('testa', .7 * b2, 0, 0), sc_s=q['sc_s'] - 1.2 * b, sc_d=q['sc_d'] - 1.2 * b, bocca=q['bocca'] + .012 * (b + 1), ciglio=.25, occhi=min(oc, 1.), codab=1.5 * b, coda=(3 + .8 * b, 5 * s(2 * w + .6) + 3 * s(5 * w))); return q
    r['fermo'] = (8., molle(fermo, 8., True, k, colpo_coda=.6), True)
    # balzo corto e morso: si carica sulle anche, scatta con le due zampe davanti, chiude a .49, poi punta i piedi e strattona tirando indietro
    morso = gesto(F0, 1.05, [(.17, dict(pos=R3(0, -.090, -.105), rot=(4, 0, 0), lombi=(8, 0, 0), dorso=(3, 0, 0), torace=(-1, 0, 0), collo1=(34, 0, 0), collo2=(-6, 0, 0), testa=(-26, 0, -3), bocca=.30, **rin, sc_s=9, sc_d=9, su_s=.030 * k, su_d=.030 * k, codab=8, coda=(12, 0))), (.27, dict(pos=R3(0, -.120, -.135), rot=(6, 0, 0), lombi=(10, 0, 0), collo1=(37, 0, 0), collo2=(-12, 0, 0), testa=(-24, 0, -5), bocca=.62)),
        (.385, dict(pos=R3(0, -.030, .100), rot=(-9, 0, 0), lombi=(-6, 0, 0), dorso=(-5, 0, 0), torace=(0, 0, 0), collo1=(23, 0, 0), collo2=(4, 0, 0), testa=(-32, 0, 2), bocca=1.55, sc_s=-20, sc_d=-14, su_s=0, su_d=0, codab=12, coda=(16, 0))), (.465, dict(pos=R3(0, -.090, .245), rot=(2, 0, 0), lombi=(-2, 0, 0), dorso=(0, 0, 0), collo1=(27, 0, 0), collo2=(13, 0, 0), testa=(-39, 0, 9), bocca=1.62, sc_s=-12, sc_d=-4, su_s=.012 * k, su_d=.012 * k)), (.515, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)),
        (.60, dict(pos=R3(.015, -.135, .190), rot=(1, -2, 0), lombi=(6, 2, 0), torace=(1, 4, 3), collo1=(31, 7, 0), collo2=(12, 11, 0), testa=(-20, 17, -17))), (.70, dict(pos=R3(-.010, -.150, .115), rot=(-1, 2, 0), lombi=(8, -2, 0), torace=(1, -4, -3), collo1=(29, -7, 0), collo2=(12, -11, 0), testa=(-18, -17, 17), codab=10, coda=(12, 6))), (.785, dict(pos=R3(0, -.115, .055), rot=(0, 0, 0), lombi=(5, 0, 0), torace=(0, 2, 1), collo1=(26, 4, 0), collo2=(9, 6, 0), testa=(-17, 9, -9), bocca=.12)), (.83, dict(bocca=.34)),
        (.90, dict(pos=R3(0, -.048, .010), rot=(0, 0, 0), lombi=(2, 0, 0), torace=(0, 0, 0), collo1=(21, 0, 0), collo2=(5, 0, 0), testa=(-20, -2, 2), bocca=.16, labbro=14, naso=.5, ciglio=.6, orecchie=(-20, 3), occhi=.04, sc_s=-2, sc_d=2, su_s=0, su_d=0, codab=3, coda=(6, 0)))],
        dict(As=[(.265, .440, (0, .40 * k), dict(via=[(.45, P(.26, 0, .13, 44, 50))], m=-12)), (.70, .83, O['As'])], Ad=[(.290, .470, (0, .27 * k), dict(via=[(.45, P(.14, 0, .11, 48, 54))], m=-8)), (.80, .93, O['Ad'])], Ps=[(.435, .570, (.02 * k, .100 * k)), (.84, .95, O['Ps'])], Pd=[(.465, .605, (.02 * k, .200 * k)), (.745, .86, O['Pd'])]), gamba=.67 * k)
    r['attacca1'] = (1.05, molle(morso, 1.05, False, k), False)
    # balzo lungo: si acquatta e oscilla sulle anche, vola disteso a fauci aperte, morde atterrando (.78), strattona e torna indietro al passo
    d = .62; balzo = gesto(F0, 1.70, [(.20, dict(pos=R3(0, -.145, -.090), rot=(4, 0, 0), lombi=(9, 0, 0), dorso=(3, 0, 0), collo1=(38, 0, 0), collo2=(-2, 0, 0), testa=(-34, 0, 0), bocca=.30, **rin, sc_s=13, sc_d=13, su_s=.045 * k, su_d=.045 * k, codab=6, coda=(12, 0))), (.29, dict(rot=(5, 2, 0), pos=R3(.012, -.165, -.110))), (.385, dict(rot=(4, -1, 0), pos=R3(-.008, -.195, -.135), lombi=(13, 0, 0), collo1=(36, 0, 0), collo2=(-8, 0, 0), testa=(-28, 0, 0), bocca=.6)),
        (.50, dict(pos=R3(0, .000, .200), rot=(-20, 0, 0), lombi=(-8, 0, 0), dorso=(-7, 0, 0), torace=(2, 0, 0), collo1=(26, 0, 0), collo2=(8, 0, 0), testa=(-22, 0, 0), bocca=1.1, sc_s=-24, sc_d=-18, su_s=0, su_d=0, codab=16, coda=(18, 0))), (.63, dict(pos=R3(0, .205, .455), rot=(-7, 0, 0), lombi=(-5, 0, 0), dorso=(-4, 0, 0), collo1=(24, 0, 0), collo2=(10, 0, 0), testa=(-34, 0, 5), bocca=1.6, sc_s=-28, sc_d=-24, codab=10, coda=(15, 0))),
        (.76, dict(pos=R3(0, .010, d + .02), rot=(10, 0, 0), lombi=(6, 0, 0), dorso=(3, 0, 0), collo1=(29, 0, 0), collo2=(14, 0, 0), testa=(-36, 0, 9), bocca=1.55, sc_s=-10, sc_d=-2, su_s=.030 * k, su_d=.030 * k)), (.815, dict(bocca=.10, labbro=26, naso=.85, occhi=.5)), (.88, dict(pos=R3(0, -.150, d + .02), rot=(8, 0, 0), lombi=(13, 0, 0), dorso=(4, 0, 0), collo1=(30, 5, 0), collo2=(14, 8, 0), testa=(-22, 12, -14), torace=(0, 3, 3), su_s=.045 * k, su_d=.045 * k)),
        (.98, dict(pos=R3(-.010, -.165, d - .05), rot=(0, 2, 0), lombi=(10, -2, 0), torace=(0, -4, -3), collo1=(30, -8, 0), collo2=(12, -12, 0), testa=(-18, -17, 16), codab=8, coda=(12, 6))), (1.07, dict(pos=R3(.008, -.140, d - .12), rot=(-1, -1, 0), torace=(0, 3, 2), collo1=(28, 6, 0), collo2=(10, 9, 0), testa=(-17, 13, -12))), (1.13, dict(bocca=.36)), (1.19, dict(pos=R3(0, -.090, .380), rot=(0, 0, 0), lombi=(4, 0, 0), dorso=(1, 0, 0), torace=(0, 0, 0), collo1=(25, 0, 0), collo2=(7, 0, 0), testa=(-21, -2, 2), bocca=.18, labbro=20, naso=.7, ciglio=.8, orecchie=(-28, 4), occhi=.1, su_s=.015 * k, su_d=.015 * k)),
        (1.36, dict(pos=R3(0, -.066, .180), lombi=(3, 0, 0), collo1=(22, 0, 0), testa=(-20, 0, 0), sc_s=-4, sc_d=2, labbro=10, naso=.4, codab=4, coda=(8, 0))), (1.53, dict(pos=R3(0, -.035, .040), lombi=(1, 0, 0), dorso=(0, 0, 0), collo1=(18, 0, 0), collo2=(5, 0, 0), orecchie=(-10, 0), labbro=3, naso=.1, ciglio=.2, occhi=0, su_s=0, su_d=0))],
        dict(As=[(.405, .755, (0, (d + .19) * k), dict(via=[(.22, P(.34, 0, .24, 60, 60)), (.62, P(.86, 0, .42, -20, 16))], m=-12)), (1.09, 1.23, (0, .33 * k)), (1.40, 1.53, O['As'])], Ad=[(.415, .785, (0, (d + .06) * k), dict(via=[(.22, P(.24, 0, .20, 64, 62)), (.62, P(.74, 0, .35, -10, 20))], m=-8)), (1.25, 1.39, (0, .10 * k)), (1.53, 1.64, O['Ad'])],
             Ps=[(.470, .875, (0, (d - .03) * k), dict(via=[(.30, P(.02, 0, .19, 84, 110)), (.68, P(.42, 0, .15, 50, 60))], m=-14)), (1.19, 1.32, (0, .20 * k)), (1.45, 1.57, O['Ps'])], Pd=[(.485, .905, (0, (d + .08) * k), dict(via=[(.30, P(.10, 0, .17, 80, 104)), (.68, P(.50, 0, .13, 46, 56))], m=-14)), (1.04, 1.18, (0, .34 * k)), (1.32, 1.45, O['Pd'])]), dict(pos=.025, rot=.030), gamba=.67 * k)
    r['attacca2'] = (1.70, molle(balzo, 1.70, False, k), False)
    for n in ('morte', 'caduto', 'fermo2', 'ululato'):
        g = fluida(r[n][1]); g = {'caduto': lambda: scrolla(scalcia(g, .40, .86), 1.44, 1.86, 1.3), 'morte': lambda: scalcia(g, 1.06, 1.42, .30, 2.6)}.get(n, lambda: g)(); r[n] = (r[n][0], molle(g, r[n][0], False, k), False)

def attrezzi(F0, k): return (lambda z, x=0., y=0., p=0., d=0.: (x * k, y * k, z * k, p, d)), (lambda x, y, z: V(x, y, z) * k), {z: (F0[z][0], F0[z][2]) for z in ZAMPE}
def resta(z, F0, y, p, d, k, avanti=0.): v = (F0[z][0], y * k, F0[z][2] + avanti * k, p, d); return dict(via=[(.10, v), (.90, (v[0], v[1] * .92, v[2], p, d))])   # una zampa alzata che resta a mezz'aria
def cadute(r, k, pedala, scuote, ultimo, forza=1.3, m={}):
    """Caduta con zampe che annaspano e scrollata, morte con un ultimo tremito, il resto solo reso continuo."""
    for n in ('morte', 'caduto', 'fermo2', 'ululato'):
        if n not in r: continue
        g = fluida(r[n][1]); g = scrolla(scalcia(g, *pedala), *scuote, forza) if n == 'caduto' else scalcia(g, *ultimo, .30, 2.6) if n == 'morte' else g; r[n] = (r[n][0], molle(g, r[n][0], False, k, **m), False)

# ---------------------------------------------------------------- volpe
def volpe(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['volpe']; rin = dict(labbro=36, naso=1., ciglio=1.25, orecchie=(-68, 20), occhi=.14)
    def cammina(t):   # trotto in punta: orme su una riga, il piede di dietro cade dove si e' alzato quello davanti, la schiena non balla, la coda galleggia orizzontale
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .50, dict(Ps=0, Ad=.02, Pd=.5, As=.52), (.105 * k, .070 * k), .62, k, (.020 * k, -.030 * k), .022)
        for z in ZAMPE: v = q[z]; q[z] = (-.042 * k, *v[1:])
        o = s(w / 1.); q.update(pos=(-.005 * s(w) * k, (-.026 + .014 * c(2 * w - .3)) * k, 0), rot=(1.0 * s(2 * w + .3), -3.8 * c(w), 1.8 * s(w)), lombi=(1 - 1.6 * c(2 * w - .4), 2.8 * c(w - .1), -.6 * s(w)), dorso=(1 - .8 * c(2 * w - .7), 2.6 * c(w - .2), -.8 * s(w - .2)), torace=(.8 * s(2 * w + 1.), 1.6 * c(w - .3), -1.2 * s(w - .2)),
                 collo1=(24 - 1.4 * s(2 * w + .2), -2.6 * c(w - .4), 0), collo2=(5 - 1.0 * s(2 * w - .3), -1.4 * c(w - .6), .6 * s(w - .5)), testa=(-28 + 1.8 * s(2 * w - .8), .6 * c(w - .8), 0), codab=0, coda=(.5, 0), bocca=.03, orecchie=(4, -3), orecchio_s=(0, -13 * max(o, 0), 0), orecchio_d=(0, -13 * max(-o, 0), 0), ciglio=.3); return q
    def corre(t):   # a balzi: schiena che si chiude e si apre come una molla, due voli, coda che fa da contrappeso
        f = t / Tc; w = pi2 * f; q = M.andatura(t, Tc, vc, .215, dict(Pd=0, Ps=.07, As=.47, Ad=.56), (.140 * k, .110 * k), .46, k, (.000 * k, -.040 * k), .016, (-30., -30.)); a = lambda x: c(w - pi2 * x); e, g = a(.385), max(-a(.385), 0.)
        q.update(pos=(0, (-.060 - .032 * c(2 * (w - pi2 * .14))) * k, -.040 * e * k), rot=(6.5 * a(.62) - 21 * g + 4 * max(a(.4), 0), 1.2 * s(w), 1.6 * s(w)), lombi=(6 - 18 * a(.40), 0, 0), dorso=(5 - 14 * a(.42), 0, -.6 * s(w)), torace=(-1 + 8 * a(.43), 0, -1.2 * s(w)), collo1=(20 + 7 * a(.40), 0, 0), collo2=(5 + 4 * a(.52), 0, 0), testa=(-23 + 5 * a(.05), 0, 0), codab=3 + 5 * a(.05), coda=(3, 0), orecchie=(-40, 6), bocca=.28 + .08 * a(.2), labbro=3, naso=.1, ciglio=.5, occhi=.08); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True); r['corre'] = (Tc, molle(corre, Tc, True, k, **mo), True)
    # fermo: le orecchie girano una per volta, piega la testa di qua e di la'; poi sente qualcosa e resta immobile con una zampa alzata
    v8 = gesto(F0, 8., [(.70, dict(orecchio_s=(0, -4, 0), testa=F0['testa'], collo1=F0['collo1'], collo2=F0['collo2'], pos=F0['pos'])), (.92, dict(orecchio_s=(-2, -34, 6))), (1.20, dict(testa=(-3, 6, 17), collo2=(1, 6, 5), collo1=(6, 5, 0), orecchio_s=(0, -20, 0), pos=R3(-.010, -.018, 0), orecchie=(8, -6))), (1.95, dict(testa=(-3, 7, 19), collo1=(6, 5, 0), collo2=(1, 6, 5), orecchio_d=(0, 0, 0), orecchio_s=(0, 0, 0))), (2.06, dict(orecchio_d=(-4, -34, 6))),
        (2.32, dict(testa=(-4, -7, -17), collo2=(1, -7, -5), collo1=(6, -5, 0), orecchio_d=(0, -18, 0))), (2.95, dict(testa=(-4, -8, -18), collo1=(6, -5, 0), collo2=(1, -7, -5), orecchio_d=(0, 0, 0))), (3.40, dict(testa=(-9, 0, 0), collo1=F0['collo1'], collo2=F0['collo2'], orecchie=(0, 0), pos=F0['pos'])), (4.10, dict(pos=F0['pos'], rot=(0, 0, 0), collo1=F0['collo1'], collo2=F0['collo2'], testa=(-9, 0, 0), codab=-20, torace=(0, 0, 0))),
        (4.42, dict(orecchie=(12, -10), collo1=(-1, 0, 0), collo2=(-2, 0, 0), testa=(-3, 0, 0))), (4.95, dict(pos=R3(.026, -.026, .035), rot=(1.5, 0, 1.4), torace=(1, 0, -1), collo1=(20, 0, 0), collo2=(7, 0, 0), testa=(-22, 2, 0), codab=-4, coda=(0, 0))), (5.55, dict(orecchio_s=(0, 0, 0), testa=(-22, 2, 1))), (5.66, dict(orecchio_s=(0, -26, 0))), (5.90, dict(orecchio_s=(0, -4, 0), testa=(-20, -2, -2))), (6.35, dict(pos=R3(.026, -.030, .038), rot=(1.5, 0, 1.4), torace=(1, 0, -1), collo1=(21, 0, 0), collo2=(7, 0, 0), testa=(-21, -2, -2), codab=-5)), (7.05, dict(pos=F0['pos'], rot=(0, 0, 0), torace=(0, 0, 0), collo1=(8, 0, 0), collo2=(3, 0, 0), testa=(-9, 0, 0), codab=-20, coda=(-1, 0), orecchie=(0, 0)))],
        dict(Ad=[(4.62, 6.92, O['Ad'], resta('Ad', F0, .165, 62, 84, k, .06))]), dict(pos=.12, rot=.10, lombi=.08, dorso=.06, torace=.04, collo2=-.03, testa=-.06), gamba=G)
    def fermo(t):
        q = v8(t); b = s(pi2 * t / 1.6); w = pi2 * t / 8; a = lambda n, *v: np.array(q[n], float) + V(*v); vivo = 1 - .75 * gradino(4.5, 4.9, t) * (1 - gradino(6.3, 6.8, t)); q.update(pos=a('pos', .004 * k * s(3 * w) * vivo, .003 * k * b * vivo, 0), dorso=a('dorso', .6 * b, 0, 0), torace=a('torace', -.8 * b, 0, 0), collo1=a('collo1', 1.1 * b * vivo, 0, 0), collo2=a('collo2', -1.1 * b * vivo, 0, 0), sc_s=-2 - 1.1 * b, sc_d=2 - 1.1 * b, bocca=.03, ciglio=.2, occhi=min(sum(np.exp(-((t - x) / .05) ** 2) for x in (1.05, 3.2, 3.42, 7.0)), 1.), coda=(-1 + .6 * b, (6 * s(2 * w + .6) + 3 * s(5 * w)) * vivo)); return q
    r['fermo'] = (8., molle(fermo, 8., True, k, coda=mo['coda'], colpo_coda=.6), True)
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
    cadute(r, k, (.36, .84, 1., 4.2), (1.46, 1.86), (1.08, 1.42), 1.2, mo)

# ---------------------------------------------------------------- iena
def iena(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['iena']; rin = dict(labbro=36, naso=1., ciglio=1., orecchie=(-34, 10), occhi=.12)
    def cammina(t):   # passo sciolto a quattro tempi, quasi ambio: groppa bassa che ancheggia, spalle alte che rotolano, la testa pende e dondola in ritardo
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .60, dict(Ps=0, As=.19, Pd=.5, Ad=.69), (.080 * k, .040 * k), .58, k, (.030 * k, -.030 * k), .046)
        q.update(pos=(.018 * s(w + .3) * k, (-.062 + .010 * c(2 * w + .4)) * k, 0), rot=(-3.5 + .9 * s(2 * w), -4.6 * c(w - .1), 3.4 * s(w + .3)), lombi=(1, 2.6 * c(w - .2), -1.2 * s(w)), dorso=(2 - .8 * c(2 * w), 2.4 * c(w - .4), -1.6 * s(w - .1)), torace=(1.5 + 1.2 * s(2 * w + .4), 2.4 * c(w - .7), -3.0 * s(w - .4)),
                 collo1=(41 + 3.4 * s(2 * w + 1.4), 5.0 * c(w - 1.2), 0), collo2=(13 + 1.6 * s(2 * w + .8), 4.4 * c(w - 1.6), 1.5 * s(w - 1.2)), testa=(-45 - 3.0 * s(2 * w + .6), 2.0 * c(w - 2.0), 3.0 * s(w - 1.6)), coda=(1, 0), codab=1, bocca=.14 + .04 * s(2 * w), orecchie=(-5, 3), ciglio=.4); return q
    def corre(t):   # galoppo a dondolo: davanti alto, dietro sotto, come un cavallo di legno; un volo solo, quando e' raccolta
        f = t / Tc; w = pi2 * f; q = M.andatura(t, Tc, vc, .235, dict(Pd=0, Ps=.13, Ad=.45, As=.59), (.120 * k, .075 * k), .46, k, (.032 * k, -.035 * k), .030, (-26., -28.)); a = lambda x: c(w - pi2 * x); g = max(-a(.40), 0.)
        q.update(pos=(0, (-.076 - .028 * c(2 * (w - pi2 * .16)) - .008 * a(.2)) * k, -.030 * a(.40) * k), rot=(-1.0 + 10.0 * a(.63) - 8 * g, 2.0 * s(w), 3.0 * s(w + .4)), lombi=(4 - 8 * a(.40), 0, 0), dorso=(3 - 7 * a(.43), 0, -1.2 * s(w)), torace=(1 + 4 * a(.45), 0, -2.4 * s(w)), collo1=(24 - 8.0 * a(.67), 2 * s(w - .5), 0), collo2=(9 - 4.5 * a(.75), 2 * s(w - .8), 0), testa=(-29 + 6.5 * a(.81), 0, 2.5 * s(w - .8)), codab=6, coda=(9, 0), orecchie=(-20, 4), bocca=.42 + .12 * a(.1), labbro=8, naso=.2, ciglio=.6, occhi=.08); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True); r['corre'] = (Tc, molle(corre, Tc, True, k, **mo), True)
    # fermo: guarda da sotto in su, spazzando a testa bassa; poi stira il collo in alto e ridacchia a scatti
    ghigna = [(t0, q) for i in range(4) for t0, q in ((5.35 + .19 * i, dict(bocca=.48, testa=(-31, -4 + 3 * (-1) ** i, 5 * (-1) ** i), torace=(-2.5, 0, 0), collo2=(1, -5, 0))), (5.445 + .19 * i, dict(bocca=.16, testa=(-27, -4, 0), torace=(.5, 0, 0), collo2=(4, -5, 0))))]
    v8 = gesto(F0, 8., [(.5, dict(collo1=F0['collo1'], collo2=F0['collo2'], testa=F0['testa'], pos=F0['pos'], rot=(0, 0, 0))), (1.25, dict(pos=R3(.022, -.050, .010), rot=(-1, 0, 1.6), torace=(1, 2, -1), collo1=(47, 9, 0), collo2=(16, 9, 0), testa=(-46, 7, 5), su_s=.012 * k, su_d=.022 * k, orecchie=(6, -3), ciglio=.8, labbro=8)), (1.95, dict(testa=(-47, 9, 6), orecchio_s=(0, 0, 0))), (2.05, dict(orecchio_s=(-10, -24, 0))), (2.20, dict(orecchio_s=(0, 0, 0))), (3.05, dict(pos=R3(-.022, -.050, .010), rot=(-1, 0, -1.6), torace=(1, -2, 1), collo1=(47, -9, 0), collo2=(16, -9, 0), testa=(-46, -8, -5), su_s=.022 * k, su_d=.012 * k)), (3.60, dict(testa=(-47, -9, -6), labbro=8, ciglio=.8)),
        (4.45, dict(pos=R3(0, -.018, -.010), rot=(0, 0, 0), torace=(-1, -1, 0), collo1=(15, -4, 0), collo2=(3, -4, 0), testa=(-22, -3, 0), su_s=0, su_d=0, orecchie=(0, 0), labbro=2, ciglio=.4)), (5.10, dict(collo1=(8, -5, 0), collo2=(2, -5, 0), testa=(-26, -4, 0), labbro=14, naso=.4, orecchie=(-24, 8), bocca=.10, pos=R3(0, -.012, 0)))] + ghigna + [(6.35, dict(collo1=(12, -3, 0), bocca=.10, labbro=6, naso=.1, orecchie=(-8, 2), torace=(0, 0, 0))), (7.2, dict(collo1=F0['collo1'], collo2=F0['collo2'], testa=F0['testa'], labbro=0, naso=0, orecchie=(0, 0), ciglio=0, bocca=.05, pos=F0['pos']))], anticipo=dict(pos=.12, rot=.10, torace=.05, collo2=-.05, testa=-.08), gamba=G)
    def fermo(t):
        q = v8(t); b = s(pi2 * t / 1.6); w = pi2 * t / 8; a = lambda n, *v: np.array(q[n], float) + V(*v); q.update(pos=a('pos', 0, .003 * k * b, 0), dorso=a('dorso', .8 * b, 0, 0), torace=a('torace', -1.0 * b, 0, 0), collo1=a('collo1', 1.6 * s(pi2 * t / 1.6 - .5), 0, 0), collo2=a('collo2', -1.2 * b, 0, 0), sc_s=-2 - 1.2 * b, sc_d=2 - 1.2 * b, bocca=q['bocca'] + .03 * (b + 1), ciglio=q['ciglio'] + .2, occhi=min(sum(np.exp(-((t - x) / .055) ** 2) for x in (.9, 2.5, 4.3, 7.1)), 1.), coda=(1 + .8 * b, 6 * s(2 * w + .6) + 4 * s(5 * w))); return q
    r['fermo'] = (8., molle(fermo, 8., True, k, coda=mo['coda'], colpo_coda=.6), True)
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
    cadute(r, k, (.40, .86, 1., 3.6), (1.46, 1.88), (1.06, 1.42), 1.3, mo)

# ---------------------------------------------------------------- cinghiale
def cinghiale(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']; P, R3, O = attrezzi(F0, k); G = .67 * k; mo = MOLLA['cinghiale']; ira = dict(orecchie=(-34, 10), ciglio=1.2, naso=.8, labbro=10)
    def cammina(t):   # trotterella corto e nervoso: zampe quasi dritte che picchiettano, il corpo e' un pezzo solo, il muso fa si' a ogni passo, la coda batte
        w = pi2 * t / Tp; q = M.andatura(t, Tp, vp, .50, dict(Ps=0, Ad=.05, Pd=.5, As=.55), (.070 * k, .048 * k), .50, k, (.010 * k, -.030 * k), .040, (-4., -12.)); b = s(2 * w + .9)
        q.update(pos=R3(.008 * s(w), -.022 + .019 * b, 0), rot=(1.4 * s(2 * w + .2), -2.6 * c(w), 3.0 * s(w)), lombi=(0, 1.4 * c(w - .1), -.6 * s(w)), dorso=(0, 1.2 * c(w - .3), -1.2 * s(w)), torace=(1.2 * s(2 * w + .5), 1.2 * c(w - .5), -2.0 * s(w - .2)), collo1=(8 - 4.2 * s(2 * w - .1), -2.2 * c(w - .5), 0), collo2=(4 - 3.0 * s(2 * w - .6), -1.6 * c(w - .8), 0), testa=(-9 + 4.4 * s(2 * w - 1.2), 0, -1.8 * s(w - .5)), grugno=(4 * s(2 * w - 1.6), 0, 0), coda=(5, 9 * s(w + 1)), orecchie=(2, 0), bocca=.04, ciglio=.4, cresta=.08 + .06 * s(2 * w)); return q
    def corre(t):   # carica: testa bassa piantata davanti, il peso rimbalza dalle spalle alla groppa, zampe corte che frullano
        f = t / Tc; w = pi2 * f; q = M.andatura(t, Tc, vc, .22, dict(Pd=0, Ps=.12, Ad=.45, As=.58), (.115 * k, .095 * k), .44, k, (.045 * k, -.050 * k), .022, (-24., -28.)); a = lambda x: c(w - pi2 * x); e = a(.385)
        q.update(pos=R3(0, -.054 - .030 * c(2 * (w - pi2 * .13)), -.025 * e), rot=(1.0 + 9.0 * a(.64) - 5 * max(-e, 0), 0, 2.2 * s(w)), lombi=(2 - 7 * a(.40), 0, 0), dorso=(1 - 5 * a(.43), 0, 0), torace=(1 + 3.5 * a(.46), 0, -1.2 * s(w)), collo1=(12 - 5.5 * a(.70), 0, 0), collo2=(8 - 3.5 * a(.78), 0, 0), testa=(-6 + 5.0 * a(.84), 0, 0), grugno=(4 * a(.95), 0, 0), codab=26, coda=(6, 0), orecchie=(-34, 8), bocca=.20 + .08 * a(.1), labbro=5, naso=.3, ciglio=1.1, occhi=.05, cresta=.70 + .18 * a(.5)); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, k, **mo), True); r['corre'] = (Tc, molle(corre, Tc, True, k, **mo), True)
    # fermo: sbuffa e batte uno zoccolo; poi pianta il grugno in terra, spinge due volte e rialza la testa masticando
    grufa = [(t0 + u, q) for t0, y in ((4.95, 4), (5.50, -3)) for u, q in ((0, dict(collo1=(25, y, 0), collo2=(13, y, 0), testa=(8, y * .5, 0), grugno=(13, 0, 0), naso=0.)), (.20, dict(collo1=(21, y, 0), collo2=(11, y, 0), testa=(3, y * .5, 4), grugno=(-8, 0, 0))), (.32, dict(collo1=(16, y, 0), collo2=(8, y, 0), testa=(-3, y * .5, -5), grugno=(-26, 0, 0), naso=.6)))]
    v8 = gesto(F0, 8., [(.55, dict(pos=F0['pos'], collo1=F0['collo1'], collo2=F0['collo2'], testa=F0['testa'], rot=(0, 0, 0), grugno=(0, 0, 0))), (1.05, dict(pos=R3(.018, -.018, -.010), rot=(-1, 0, 1), torace=(-1.5, 2, 0), collo1=(-3, 6, 0), collo2=(-3, 6, 0), testa=(-10, 5, 3), grugno=(-12, 0, 0), naso=.4, orecchie=(8, -5), cresta=.15)), (1.22, dict(grugno=(4, 3, 0))), (1.38, dict(grugno=(-13, -2, 0))), (1.54, dict(grugno=(3, 0, 0))), (1.70, dict(grugno=(-12, 0, 0), testa=(-11, 6, 3), collo1=(-3, 6, 0))),
        (2.05, dict(pos=R3(.018, -.036, .015), rot=(1, 0, 1), torace=(1, 0, 0), collo1=(10, 2, 0), collo2=(6, 2, 0), testa=(-3, 1, 0), bocca=.18, naso=.9, grugno=(9, 0, 0), orecchie=(-18, 6), cresta=.45, labbro=5)), (2.30, dict(bocca=.04, grugno=(0, 0, 0), naso=.2, testa=(-6, 0, 0))), (2.85, dict(pos=R3(0, -.016, 0), rot=(0, 0, 0), torace=(0, 0, 0), collo1=(4, 0, 0), collo2=(3, 0, 0), testa=(-5, 0, 0), naso=0., labbro=0, orecchie=(0, 0), cresta=.1)), (3.45, dict(orecchio_s=(0, 0, 0))), (3.55, dict(orecchio_s=(-14, -22, 0))), (3.68, dict(orecchio_s=(0, 0, 0))), (4.05, dict(pos=R3(0, -.016, 0), rot=(0, 0, 0), dorso=(0, 0, 0), collo1=(4, 0, 0), collo2=(3, 0, 0), testa=(-5, 0, 0), su_s=0, su_d=0, grugno=(0, 0, 0), bocca=.03)),
        (4.70, dict(pos=R3(0, -.048, .022), rot=(5, 0, 0), dorso=(2, 0, 0), su_s=.030 * k, su_d=.030 * k, sc_s=4, sc_d=6, collo1=(23, 3, 0), collo2=(12, 3, 0), testa=(6, 2, 0), orecchie=(4, -4)))] + grufa + [(6.30, dict(pos=R3(0, -.046, .020), rot=(4, 0, 0), collo1=(17, 0, 0), grugno=(-6, 0, 0), su_s=.026 * k, su_d=.026 * k, naso=.1)), (6.75, dict(pos=R3(0, -.016, 0), rot=(0, 0, 0), dorso=(0, 0, 0), su_s=0, su_d=0, sc_s=0, sc_d=0, collo1=(1, -3, 0), collo2=(1, -3, 0), testa=(-7, -3, 0), grugno=(0, 0, 0), naso=0., orecchie=(0, 0), bocca=.03))] + [(6.90 + .13 * i, dict(bocca=.20 if i % 2 == 0 else .03, testa=(-6, -3 + (2 if i % 2 else -1), 2 if i % 4 < 2 else -2))) for i in range(6)],
        dict(Ad=[(2.42, 2.62, O['Ad'], dict(alt=.085 * k))]), dict(pos=.10, rot=.08, torace=.04, collo2=-.03, testa=-.05), gamba=G)
    def fermo(t):
        q = v8(t); b = s(pi2 * t / 2); w = pi2 * t / 8; a = lambda n, *v: np.array(q.get(n, (0, 0, 0)), float) + V(*v); q.update(pos=a('pos', .004 * k * s(3 * w), .004 * k * b, 0), dorso=a('dorso', .7 * b, 0, 0), torace=a('torace', -1.1 * b, 0, 0), collo1=a('collo1', 1.4 * s(pi2 * t / 2 - .4), 0, 0), testa=a('testa', -1.0 * b, 0, 0), ciglio=.35, occhi=min(sum(np.exp(-((t - x) / .055) ** 2) for x in (.8, 2.1, 4.2, 6.7)), 1.), coda=(3 + b, 14 * s(8 * w) * (.35 + .65 * s(2 * w) ** 2))); return q
    r['fermo'] = (8., molle(fermo, 8., True, k, coda=mo['coda'], colpo_coda=.6), True)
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
    cadute(r, k, (.42, .88, 1., 4.0), (1.46, 1.88), (1.10, 1.44), 1.1, mo)

# ---------------------------------------------------------------- orso
def orso(m, r, F0, k):
    A = m.ANDATURE; vp, vc, Tp, Tc = A['passo'], A['corsa'], A['Tp'], A['Tc']
    def cammina(t):   # ambio pesante: le due zampe dello stesso lato vanno insieme, tutto il peso si sposta da una parte all'altra, le spalle rotolano una alla volta, la testa pende e arriva dopo
        w = pi2 * t / Tp; q = {**F0, **m.pianta(t, Tp, vp, .62, dict(Ps=0, As=.13, Pd=.5, Ad=.63), (.102, .050), .5, (.010, -.030), .058, (-.040, -.036), volo=(62., 8.))}; l = c(w - pi2 * .40)
        q.update(pos=(.050 * l, -.052 + .017 * c(2 * w - 1.4), 0), rot=(1 + 1.2 * s(2 * w), 5.0 * c(w), -4.6 * l), lombi=(0, -3.2 * c(w - .15), 1.6 * l), dorso=(1.5 - .8 * c(2 * w), -3.0 * c(w - .3), 2.2 * c(w - pi2 * .43)), torace=(1.5 + 1.6 * s(2 * w + .8), 2.4 * c(w - 1.0), 4.4 * c(w - pi2 * .46)), collo1=(29 + 3.2 * s(2 * w + 1.6), 4.6 * s(w - .9), 1.0 * l), collo2=(11 - 1.6 * s(2 * w + 1.3), 5.0 * s(w - 1.3), 1.5 * s(w - 1.2)), testa=(-28 - 2.4 * s(2 * w + 1.9), 2.6 * s(w - 1.8), 4.4 * c(w - pi2 * .55)), bocca=.06 + .04 * s(2 * w), orecchie=(-4 + 3 * s(2 * w), 0)); return q
    def corre(t):   # galoppo che pesa: groppa e spalle si alzano a turno, la schiena si chiude, ogni atterraggio schiaccia le spalle
        f = t / Tc; w = pi2 * f; q = {**F0, **m.pianta(t, Tc, vc, .225, dict(Pd=0, Ps=.11, Ad=.44, As=.57), (.145, .100), .44, (.010, -.030), .034, (-.018, -.022), .35, (74., 44.))}; a = lambda x: c(w - pi2 * x); e = a(.385); g = max(-e, 0.)
        q.update(pos=(0, -.094 - .040 * c(2 * (w - pi2 * .13)), -.035 * e), rot=(2.5 + 9.0 * a(.66) - 12 * g, 0, 3.0 * s(w)), lombi=(5 - 12 * a(.40), 0, 0), dorso=(5 - 11 * a(.43), 0, 0), torace=(1 + 7 * a(.45), 0, -2.6 * s(w)), collo1=(22 + 5 * a(.42) - 6 * a(.74), 0, 0), collo2=(9 - 5 * a(.82), 0, 0), testa=(-24 + 7 * a(.90), 0, 3 * s(w - .6)), orecchie=(-34, 6), bocca=.50 + .16 * a(.1), labbro=7, naso=.25, ciglio=.8, occhi=.10, lingua=(5 * a(.3), 0, 7 * a(.4), 0)); return q
    r['cammina'] = (Tp, molle(cammina, Tp, True, 1., colpo_coda=0., orecchie=.6), True); r['corre'] = (Tc, molle(corre, Tc, True, 1., colpo_coda=0., orecchie=.6), True)
    # fermo: dondola il peso da una spalla all'altra con la testa che pende; poi alza il muso, fiuta l'aria e sbuffa
    dond = [(1.2 + 1.0 * i, dict(pos=V(.050 * v, -.045, .010), rot=(1, 0, -3.0 * v), dorso=(1, 0, 1.4 * v), torace=(1, 1.5 * v, 2.6 * v), collo1=(29, 7 * v, 0), collo2=(12, 9 * v, 0), testa=(-26, 8 * v, 5 * v), su_s=.030 if v > 0 else .008, su_d=.030 if v < 0 else .008)) for i, v in enumerate((1., -1., .9))]
    v9 = gesto(F0, 9., [(.35, dict(pos=F0['pos'], collo1=F0['collo1'], collo2=F0['collo2'], testa=F0['testa']))] + dond + [(4.35, dict(pos=V(0, -.014, 0), rot=(0, 0, 0), dorso=(0, 0, 0), torace=(0, 0, 0), collo1=(16, 0, 0), collo2=(6, 0, 0), testa=(-14, 0, 0), su_s=0, su_d=0)), (4.9, dict(orecchie=(4, -3))), (5.45, dict(pos=V(-.018, -.008, -.010), rot=(-1.2, 0, 0), torace=(-2, -2, 0), collo1=(0, -7, 0), collo2=(-4, -7, 0), testa=(-15, -6, -4), naso=.3, labbro=5))] + [(5.62 + .17 * i, dict(testa=(-15 + (3 if i % 2 else -3), -6 + 1.6 * i, -4 + i), naso=.05 if i % 2 else .45)) for i in range(7)]
        + [(6.95, dict(pos=V(0, -.008, -.010), collo1=(1, 5, 0), collo2=(-3, 6, 0), testa=(-14, 5, 3), rot=(-1.2, 0, 0), torace=(-2, 2, 0))), (7.30, dict(pos=V(0, -.050, .020), rot=(1.5, 0, 0), torace=(2, 0, 0), collo1=(22, 2, 0), collo2=(10, 2, 0), testa=(-12, 1, 0), bocca=.34, labbro=14, naso=.8, orecchie=(-22, 6), su_s=.024, su_d=.024)), (7.60, dict(bocca=.05, labbro=3, naso=.1, testa=(-17, 0, 0))), (8.25, dict(pos=F0['pos'], rot=(0, 0, 0), torace=(0, 0, 0), collo1=F0['collo1'], collo2=F0['collo2'], testa=F0['testa'], bocca=.02, labbro=0, naso=0, orecchie=(0, 0), su_s=0, su_d=0))], anticipo=dict(pos=.16, rot=.13, lombi=.10, dorso=.08, torace=.05, collo2=-.06, testa=-.12), gamba=.75, tallone=.45)
    def fermo(t):
        q = v9(t); b = s(pi2 * t / 2.25); a = lambda n, *v: np.array(q[n], float) + V(*v); q.update(pos=a('pos', 0, .005 * b, 0), dorso=a('dorso', .7 * b, 0, 0), torace=a('torace', -1.2 * b, 0, 0), collo1=a('collo1', 1.4 * s(pi2 * t / 2.25 - .5), 0, 0), collo2=a('collo2', -1.2 * b, 0, 0), su_s=q['su_s'] + .006 * b, su_d=q['su_d'] + .006 * b, sc_s=-2 - 1.2 * b, sc_d=2 - 1.2 * b, bocca=q['bocca'] + .015 * (b + 1), occhi=min(sum(np.exp(-((t - x) / .065) ** 2) for x in (.8, 3.3, 4.7, 7.2)), 1.)); return q
    r['fermo'] = (9., molle(fermo, 9., True, 1., colpo_coda=0., orecchie=.6), True)
    for n in ('attacca1', 'attacca2'): r[n] = (r[n][0], molle(fluida(r[n][1], 1.15), r[n][0], False, 1., colpo_coda=0., orecchie=.6), False)
    cadute(r, 1., (.46, .96, .9, 2.4), (1.66, 2.16), (1.36, 1.80), 1.1, dict(colpo_coda=0., orecchie=.6))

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

BESTIE = dict(lupo=lupo, volpe=volpe, cinghiale=cinghiale, orso=orso, iena=iena)
def rifai(m, r, F0, k):
    """Mette i movimenti nuovi al posto di quelli comuni."""
    if m.NOME not in COLPITO: return
    F0 = {n: v for n, v in dict(r['fermo2'][1](0.)).items() if not n[:4] == 'coda' or n in ('coda', 'codab')}   # il riposo di questa bestia
    import azioni_bestie; F0 = azioni_bestie.riposo(m.NOME, F0, k)
    d, f = COLPITO[m.NOME](F0, k); r['colpito'] = (d, molle(f, d, False, k, **MOLLA.get(m.NOME, {})), False)
    if m.NOME in BESTIE: BESTIE[m.NOME](m, r, F0, k)
    azioni_bestie.rifai(m, r, F0, k)
MOLLA = dict(volpe=dict(coda=(20., .30), colpo_coda=.8), cinghiale=dict(coda=(34., .22)), orso=dict(colpo_coda=0., orecchie=.6), iena=dict(coda=(26., .34)))
