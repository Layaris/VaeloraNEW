"""Le attività ampie: due per ogni persona, più la camminata di chi gira per il Borgo. Si leggono da lontano: braccia larghe, passi veri sul posto, peso che va da una gamba all'altra.
Ogni attività comincia e finisce nella posa di base, così il gioco le mette in fila in qualunque ordine. Nel file del gioco ci sono solo mosse, senza maglia."""
import math
import numpy as np
from geo import *
from posa import *
from mosse import chiavi, scarto, res, Attore, liscia01
G0 = ('gonna_f', 'gonna_l', 'gonna_d', 'gonna_r')
# quanto ogni parte anticipa o ritarda rispetto al quadro: prima gli occhi, poi il corpo, in fondo le dita
RITARDO = dict(tes=-.10, bacr=-.05, bac=-.05, bus=0., ml=.03, md=.03, dl=.09, nl=.09, dd=.09, nd=.09, cl=.12, cd=.12, Ad=.05, gol=.02, gor=.02)
def fluido(t, K):
    """Passa per i quadri senza fermarsi a ogni quadro: la velocità continua, e si annulla solo dove il gesto torna indietro o resta."""
    if t <= K[0][0]: return K[0][1]
    if t >= K[-1][0]: return K[-1][1]
    i = 0
    while t > K[i + 1][0]: i += 1
    def tan(j):
        if j == 0 or j == len(K) - 1: return 0. * K[0][1]
        h0, h1 = K[j][0] - K[j-1][0], K[j+1][0] - K[j][0]; d0, d1 = (K[j][1] - K[j-1][1]) / h0, (K[j+1][1] - K[j][1]) / h1; s = d0 * d1; return np.where(s > 0, 3 * (h0 + h1) * s / np.where(s > 0, (2 * h1 + h0) * d1 + (h1 + 2 * h0) * d0, 1), 0.)
    (a, x), (b, y) = K[i], K[i+1]; h = b - a; u = (t - a) / h; m0, m1 = tan(i), tan(i + 1)
    return x * (2 * u**3 - 3 * u**2 + 1) + m0 * h * (u**3 - 2 * u**2 + u) + y * (-2 * u**3 + 3 * u**2) + m1 * h * (u**3 - u**2)
def orto(n, A): n = np.asarray(n, float); return norm(n - A * (n @ A))
def gesto(a, T, quadri, passi=(), segui=(1., 1.), k=.6, clip='Idle_Loop', onda=None, aria=2.4, fps=24, asta=.30):
    """quadri: [(istante, {parte: valore})]. tes, bus, bacr, bac si aggiungono alla base; ml e md sono punti per una persona di 1,75 (davanti al petto, e lo seguono); Ad = verso dell'asta impugnata dalla destra.
    passi: [(da, a, 'l'|'r', x, y, giro)]: il piede arriva dove starebbe se la persona fosse in (x, y) girata di 'giro' gradi. Il bacino ci va dietro, e mentre un piede è in aria il peso sta sull'altro.
    onda(t) aggiunge scarti (saluti, risate). segui: 1 = la mano va con il petto, 0 = resta ferma nel mondo (aste appoggiate a terra); 'wl' e 'wd' nei quadri lo cambiano strada facendo."""
    quadri = [(t, {**q.get('L', {}), **q.get('R', {}), **q.get('X', {}), **{k_: x for k_, x in q.items() if k_ not in 'LRX'}}) for t, q in quadri]; b = a.b; h = a.c.sch['altezza'] / 1.75; nomi = {k for _, q in quadri for k in q}; base = {}
    for n in nomi:
        if n in ('tes', 'bus', 'bacr', 'bac', 'ogg'): base[n] = np.zeros(6 if n == 'ogg' else 3)
        elif n == 'wl': base[n] = np.array(float(segui[0]))
        elif n == 'wd': base[n] = np.array(float(segui[1]))
        elif n == 'Ad': base[n] = norm(np.cross(np.array(b['dd'], float), np.array(b['nd'], float)))
        elif n == 'due': base[n] = np.array(0.)
        elif n in ('dl', 'nl', 'dd', 'nd') and np.linalg.norm(b[n]) < .1: s_ = 'l' if n[1] == 'l' else 'r'; dm, _, nn = a.S.mano[s_]; base[n] = a.D0['hand_' + s_] @ (dm if n[0] == 'd' else nn)
        else: base[n] = np.asarray(b[n], float)
    K = {}
    for n in nomi:
        l = [(t, np.asarray(q[n], float) * (h if n in ('ml', 'md', 'bac') else 1)) for t, q in quadri if n in q]; r = RITARDO.get(n, 0.); K[n] = [(0., base[n])] + [(min(max(t + r, .05 + .01 * i), T - .05), v) for i, (t, v) in enumerate(l)] + [(T, base[n])]
        for i in range(1, len(K[n])):
            if K[n][i][0] <= K[n][i-1][0]: K[n][i] = (K[n][i-1][0] + .04, K[n][i][1])
    R2 = lambda g, p: (rz(math.radians(g)) @ np.array((p[0], p[1], 0.)))[:2]; piedi = {}
    for s_ in 'lr':
        p0 = np.array(b['p' + s_], float); l, qui = [], (np.array(p0[:2]), 0.)
        for da, a_, w, x, y, g in sorted(passi):
            if w == s_: nu = (R2(g, p0) + np.array((x, y)) * h, float(g)); l.append((da, a_, qui, nu)); qui = nu
        piedi[s_] = (p0, l)
    def piede(s_, t):
        p0, l = piedi[s_]; xy, g, z, pal, aria_ = np.array(p0[:2]), 0., 0., 0., 0.
        for da, a_, (x0, g0), (x1, g1) in l:
            if t >= a_: xy, g = x1, g1
            elif t > da: u = (t - da) / (a_ - da); e = liscia01(u); xy, g = x0 + (x1 - x0) * e, g0 + (g1 - g0) * e; d = min(1., np.linalg.norm(x1 - x0) / .25 + abs(g1 - g0) / 60); aria_ = math.sin(math.pi * u); z = (.035 + .045 * d) * aria_ ** 1.2; pal = 20 * math.sin(math.pi * min(1, u * 1.5)) * (u < .667) - 9 * math.sin(math.pi * max(0, (u - .5) * 2))
        return xy, g, z, pal, aria_
    def liscio_(s_, t):      # il corpo segue i piedi con un poco di morbidezza
        w = 0; x, g, ar = np.zeros(2), 0., 0.
        for o, q in ((-.16, 1), (-.08, 2), (0, 3), (.08, 2), (.16, 1)): xy, g_, _, _, ar_ = piede(s_, t + o); x += q * xy; g += q * g_; ar += q * ar_; w += q
        return x / w, g / w, ar / w
    m0 = (np.array(b['pl'][:2], float) + np.array(b['pr'][:2], float)) / 2
    def f(t):
        t = min(max(t, 0.), T); e = scarto(a.c, t, clip); v = {n: fluido(t, K[n]) for n in nomi}
        if onda:
            for n, d in onda(t).items(): v[n] = v.get(n, base.get(n, np.asarray(b.get(n, 0.), float) if n in b and n not in ('tes', 'bus', 'bacr', 'bac') else 0.)) + np.asarray(d, float) * (h if n in ('ml', 'md', 'bac') else 1)
        q_ = lambda i, f1, f2: math.sin(f1 * t + i * 1.7) * .6 + math.sin(f2 * t + i * 2.9) * .4; bordo = min(1., t / .8, (T - t) / .8)      # niente resta immobile: mani e busto vagano di poco
        for i, n in enumerate(('ml', 'md')):
            if n in v: v[n] = v[n] + bordo * .008 * np.array((q_(i, 2.1, 3.7), q_(i + 3, 1.7, 3.1), q_(i + 6, 2.3, 4.1)))
        if 'bus' in v: v['bus'] = v['bus'] + bordo * np.array((1.1 * q_(1, 1.6, 2.9), .7 * q_(4, 1.3, 2.3), 1.3 * q_(7, 1.1, 2.6)))
        p = a.con(e, k, v.pop('tes', (0, 0, 0)), v.pop('bus', (0, 0, 0)), res=res(t, T, max(2, round(T / 3.6)))); xl, gl, al = liscio_('l', t); xr, gr, ar = liscio_('r', t); g = (gl + gr) / 2; c_ = (xl + xr) / 2; pes = np.clip(ar - al, -1, 1); sp = c_ + (xl - c_) * .42 * max(pes, 0) + (xr - c_) * .42 * max(-pes, 0) - m0; largo = np.linalg.norm(xl - xr)
        p['bac'] = p['bac'] + np.array((sp[0], sp[1], -.035 * max(0, largo - .32) - .010 * abs(pes))) + v.pop('bac', 0.); p['bacr'] = p['bacr'] + np.array((0, 1.6 * pes, g)) + v.pop('bacr', 0.)
        p['tes'] = p['tes'] + np.array((0, 0, g)) + (np.array((0, 0, .55)) * (p['bus'] - np.array(b['bus'], float)))      # la testa va con il corpo, poi ci mette del suo
        for s_, g0 in (('l', b.get('pla', BASE['pla'])), ('r', b.get('pra', BASE['pra']))): xy, gg, z, pal, _ = piede(s_, t); p['p' + s_] = np.array((xy[0], xy[1], b['p' + s_][2] + z)); p['p' + s_ + 'a'] = (g0[0] + pal, g0[1] + gg)
        w = (float(v.pop('wl', segui[0])), float(v.pop('wd', segui[1]))); due_ = float(v.pop('due', 0.))
        if 'Ad' in v: A = norm(v.pop('Ad')); nd = orto(v.pop('nd', b['nd']), A); p['nd'] = nd; p['dd'] = np.cross(nd, A); v.pop('dd', 0)
        o = v.pop('ogg', None)
        for n, x in v.items(): p[n] = (norm(x) if n in ('dl', 'nl', 'dd', 'nd') else x)
        if o is not None:      # un oggetto tenuto con due mani: si sposta e gira tutto insieme
            ml, md = (np.array(p.get(q, b[q]), float) for q in ('ml', 'md')); C = (ml + md) / 2; R = eul(o[3:]); p['ml'] = C + R @ (ml - C) + o[:3] * h; p['md'] = C + R @ (md - C) + o[:3] * h
            for q in ('dl', 'nl', 'dd', 'nd'): p[q] = R @ norm(np.array(p.get(q, b[q]), float))
        if due_ > .001: p, w = sull_asta(a, p, w, due_, asta)
        D, P = a.risolvi(p, w); return D, P, gonna(a, D)
    va = 2 * math.pi / T; vento = lambda t: {q: (aria * (.6 * math.sin(va * 3 * t + i) + .4 * math.sin(va * 5 * t + 2 * i)) * (1 if i % 2 == 0 else .4), aria * .5 * math.sin(va * 4 * t + i) * (.4 if i % 2 == 0 else 1), 0) for i, q in enumerate(G0)}
    return dict(durata=T, ciclo=False, f=f, gonna=vento, fps=fps)
def sull_asta(a, p, w, quanto, dove):
    """La sinistra va a prendere l'asta che la destra già impugna, 'dove' metri più avanti."""
    from vesti import presa
    if not hasattr(a, 'presa_'): o, ax, _, _ = presa(a.c, 'r'); a.presa_ = (o, norm(np.cross(np.array(a.b['dd'], float), np.array(a.b['nd'], float))), presa(a.c, 'l')[0])
    o0, A0, l0 = a.presa_; D, P = a.risolvi(p, w); A = D['hand_r'] @ a.D0['hand_r'].T @ A0; Q = a.punto(D, P, 'hand_r', o0) + A * dove; nl = orto(V(-.25, .1, 1), A) if abs(A[2]) < .8 else orto(V(-1, .1, 0), A); R0 = D['hand_l'] @ a.D0['hand_l'].T; dm, _, nn = a.S.mano['l']; D0l = a.D0['hand_l']; dl0, nl0 = R0 @ D0l @ dm, R0 @ D0l @ nn; m0 = P['hand_l']
    q = {**p, 'nl': nl, 'dl': np.cross(A, nl), 'cl': (.9, .9, .9, .9, .75), 'gol': (.7, .1, -1)}; q = a.porta(q, 'l', l0, Q, (0, w[1]), 4); k = quanto; q['ml'] = m0 * (1 - k) + q['ml'] * k; q['dl'] = norm(dl0 * (1 - k) + q['dl'] * k); q['nl'] = norm(nl0 * (1 - k) + q['nl'] * k); q['cl'] = np.asarray(p.get('cl', a.b['cl']), float) * (1 - k) + np.array(q['cl']) * k; q['gol'] = np.asarray(p.get('gol', a.b['gol']), float) * (1 - k) + np.array((.7, .1, -1)) * k; return q, (0., w[1])
SCIOLTA = ('guardia',)      # la gonna corta dei soldati segue le cosce nel gioco (gonna.ts): qui non si tocca
def gonna(a, D, forza=.62, lunga=False):
    """I quattro lembi vanno con le cosce: davanti e dietro si aprono quanto la gamba più avanti e quella più indietro, i fianchi a metà."""
    if a.c.nome in SCIOLTA: return {k: np.zeros(3) for k in G0}
    S = a.S; u = {}
    an = lambda q: (math.degrees(math.atan2(-q[1], -q[2])), math.degrees(math.atan2(q[0], -q[2]))); H = lambda n: a.c.ossa0[n][1]
    for s_ in 'lr':
        co, po = H('calf_' + s_) - H('thigh_' + s_), H('foot_' + s_) - H('calf_' + s_); punti = lambda D: (D['pelvis'].T @ D['thigh_' + s_] @ co, D['pelvis'].T @ (D['thigh_' + s_] @ co + D['calf_' + s_] @ po)); (q, p), (q0, p0) = punti(D), punti(a.D0); x, y = an(q), an(q0); av = x[0] - y[0]
        if lunga: d = an(p)[0] - an(p0)[0]; av = max(d * 1.35, av * .55) if d > 0 else d      # sotto una gonna alle caviglie conta dove sta il piede, più del ginocchio
        u[s_] = (av, x[1] - y[1])
    av, die = max(u['l'][0], u['r'][0]), min(u['l'][0], u['r'][0]); c = .80 * forza
    return dict(gonna_f=np.array((-c * max(av, 0) + .15 * max(-die, 0) * (av < 0), 0, 0)), gonna_d=np.array((c * max(-die, 0), 0, 0)), gonna_l=np.array((-(.75 if lunga else .45) * forza * u['l'][0], -.7 * forza * max(u['l'][1], 0), 0)), gonna_r=np.array((-(.75 if lunga else .45) * forza * u['r'][0], .7 * forza * max(-u['r'][1], 0), 0)))
def gira(t, ang, x=0., y=0., primo='l', d=.42, pausa=.10): s = 'r' if primo == 'l' else 'l'; return [(t, t + d, primo, x, y, ang), (t + d + pausa, t + 2 * d + pausa, s, x, y, ang)]      # due passi per girarsi verso qualcosa
def batti(t, da, a, n): w = (t - da) / (a - da); return math.sin(2 * math.pi * n * w) * math.sin(math.pi * w) ** .6 if 0 < w < 1 else 0.
# mani già pronte: aperta in alto, che indica, col palmo in su, sul petto, sul fianco, a ombra sugli occhi
sp = lambda q: tuple(-x if i == 0 else x for i, x in enumerate(q))
def mano(s, d, n, c, go=None): return {'d' + s: d if s == 'l' else sp(d), 'n' + s: n if s == 'l' else sp(n), 'c' + s: c, **({'go' + ('l' if s == 'l' else 'r'): go if s == 'l' else sp(go)} if go else {})}
def L(p, tipo): return {'ml': p, **mano('l', *MANI[tipo])}
def R(p, tipo): return {'md': p, **mano('d', *MANI[tipo])}
APERTA, MEZZA, PUGNO, DITO = (.05, .06, .08, .12, .05), (.25, .3, .35, .4, .2), (.92, .92, .92, .92, .8), (.03, .86, .90, .92, .55)
MANI = dict(alta=((.10, -.12, 1), (0, -1, .1), APERTA, (1, .3, -.7)), indica=((.25, -1, .12), (-.9, -.1, -.35), DITO, (1, .2, -.8)), offre=((.35, -.9, .12), (-.15, .15, 1), (.12, .16, .22, .28, .10), (.9, .6, -.7)), larga=((.85, -.5, .15), (-.1, -.35, 1), APERTA, (.5, .8, -.8)), petto=((-1, -.10, .22), (0, 1, .1), APERTA, (1, .3, -.6)), fianco=((-.75, -.55, -.40), (-.45, .85, -.1), MEZZA, (1, .9, .1)), fronte=((-.95, -.15, .12), (.05, .25, -1), (.06, .06, .08, .10, .15), (1, -.1, -.2)), bocca=((-.45, -.20, .90), (-.25, 1, .1), (.18, .20, .24, .28, .2), (1, .1, -.7)), pugno=((.0, -.85, .55), (-1, 0, 0), PUGNO, (1, .4, -.7)), conta=((-.35, -.55, .80), (-.2, .75, .5), MEZZA, (.9, .3, -.9)), giu=((.1, -.25, -1), (-1, .1, 0), MEZZA, (1, .8, -.1)), avambraccio=((-.90, -.25, .30), (0, .2, -1), PUGNO, (1, -.2, -.1)))
# ------------------------------------------------------------------ mercato
def mercante_generale(a):
    """Imbonitore: chiama la gente a braccia larghe e la fa avvicinare con la mano; poi si gira al banco, mostra la merce, conta sulle dita, ride di pancia."""
    def chiama(t): o = batti(t, 1.0, 2.7, 3.); c = batti(t, 4.3, 6.4, 3.); r = batti(t, 6.8, 8.0, 4); return dict(md=(.10 * o, 0, .02 * abs(o)), dd=(.35 * o, 0, 0), ml=(-.02 * c, .07 * c, .05 * c), dl=(0, .5 * c, .4 * c), bac=(0, 0, -.006 * abs(r)), bus=(2.5 * r, 0, 0), tes=(-3 * r, 0, 0))
    uno = gesto(a, 9.0, [(.75, dict(tes=(-6, 0, -14), bus=(-5, 0, -10), R=R((-.36, -.16, 1.66), 'alta'), sd=.22)), (2.6, dict(tes=(-6, 0, 10), bus=(-5, 0, -6), R=R((-.37, -.18, 1.66), 'alta'), sd=.22)), (3.6, dict(tes=(-2, 0, 18), bus=(2, 0, 10), R=R((-.40, -.34, 1.16), 'larga'), L=L((.40, -.36, 1.20), 'offre'), sd=0)), (4.4, dict(tes=(2, 3, 18), bus=(5, 0, 8), L=L((.30, -.44, 1.24), 'offre'), R=R((-.42, -.30, 1.12), 'larga'))), (6.3, dict(tes=(3, -2, 6), bus=(5, 0, 2), L=L((.30, -.44, 1.24), 'offre'), R=R((-.30, -.32, 1.12), 'offre'))), (7.0, dict(tes=(-12, 0, 0), bus=(-7, 0, 0), R=R((-.10, -.20, 1.06), 'petto'))), (8.0, dict(tes=(-9, 4, -4), bus=(-6, 0, 0), R=R((-.10, -.20, 1.06), 'petto')))], [(3.0, 3.45, 'l', .02, -.16, 4), (6.5, 6.95, 'l', 0, 0, 0)], onda=chiama)
    def conta(t): c = batti(t, 5.0, 6.7, 4); return dict(md=(.01 * c, 0, .035 * c), tes=(3 * c, 0, 0))
    due = gesto(a, 9.6, [(.9, dict(tes=(4, 0, -28), bus=(6, 0, -12), R=R((-.42, -.34, 1.08), 'larga'))), (2.0, dict(tes=(6, 0, -24), bus=(9, 0, -16), R=R((-.46, -.42, 1.02), 'larga'))), (2.9, dict(tes=(0, 0, 40), bus=(2, 0, 4), R=R((-.34, -.40, 1.22), 'offre'))), (4.1, dict(tes=(-4, 5, 10), bus=(-2, 0, 4), R=R((-.30, -.30, 1.32), 'offre'), L=L((.24, -.30, 1.16), 'offre'))), (5.0, dict(tes=(9, 0, 4), bus=(3, 0, 2), R=R((-.04, -.36, 1.24), 'conta'), L=L((.08, -.34, 1.20), 'conta'))), (6.8, dict(tes=(9, 0, 4), bus=(3, 0, 2), R=R((-.04, -.36, 1.24), 'conta'), L=L((.08, -.34, 1.20), 'conta'))), (7.6, dict(tes=(-4, 0, 8), bus=(-3, 0, 0), R=R((-.44, -.26, 1.18), 'larga'), L=L((.44, -.26, 1.18), 'larga'))), (8.4, dict(tes=(2, 0, 4), bus=(0, 0, 0), R=R((-.42, -.28, 1.14), 'larga'), L=L((.42, -.28, 1.14), 'larga')))], gira(.5, -48, primo='r') + gira(3.1, 0, primo='l'), onda=conta)
    return dict(opera1=uno, opera2=due)
def custode(a):
    """Tiene il deposito: apre le maniche, indica dove sta la roba, poi fa il conto dei colli sulle dita e annuisce; oppure un inchino largo e due passi per guardare gli scaffali."""
    def c1(t): c = batti(t, 5.2, 7.0, 4); return dict(md=(0, 0, .035 * c), tes=(3.5 * c, 0, 0))
    uno = gesto(a, 9.4, [(1.0, dict(tes=(-2, 0, 34), bus=(-2, 0, 14), L=L((.44, -.36, 1.34), 'indica'), R=R((-.14, -.26, 1.06), 'petto'))), (2.3, dict(tes=(-3, 0, 38), bus=(-2, 0, 18), L=L((.46, -.30, 1.42), 'indica'), R=R((-.14, -.26, 1.06), 'petto'))), (3.4, dict(tes=(2, 3, -12), bus=(4, 0, -4), L=L((.36, -.36, 1.12), 'offre'), R=R((-.36, -.36, 1.12), 'offre'))), (4.3, dict(tes=(2, -3, -8), bus=(4, 0, 0), L=L((.34, -.36, 1.14), 'offre'), R=R((-.36, -.36, 1.14), 'offre'))), (5.2, dict(tes=(10, 0, 4), bus=(4, 0, 0), R=R((-.03, -.36, 1.26), 'conta'), L=L((.09, -.34, 1.20), 'conta'))), (7.0, dict(tes=(10, 0, 4), bus=(4, 0, 0), R=R((-.03, -.36, 1.26), 'conta'), L=L((.09, -.34, 1.20), 'conta'))), (8.0, dict(tes=(-3, 0, 0), bus=(0, 0, 0)))], gira(.35, 22) + gira(2.7, 0, primo='r'), onda=c1)
    def c2(t): b_ = batti(t, 5.3, 7.0, 3); return dict(ml=(0, 0, .05 * b_), md=(0, 0, .05 * b_), tes=(3 * b_, 0, 0))
    due = gesto(a, 9.0, [(.8, dict(tes=(-2, 0, 0), bus=(-3, 0, 0), L=L((.52, -.24, 1.16), 'larga'), R=R((-.52, -.24, 1.16), 'larga'))), (1.7, dict(tes=(26, 0, 0), bus=(30, 0, 0), bacr=(8, 0, 0), bac=(0, .06, -.02), L=L((.10, -.30, 1.14), 'petto'), R=R((-.10, -.32, 1.12), 'petto'))), (2.3, dict(tes=(26, 0, 0), bus=(30, 0, 0), bacr=(8, 0, 0), bac=(0, .06, -.02), L=L((.10, -.30, 1.14), 'petto'), R=R((-.10, -.32, 1.12), 'petto'))), (3.3, dict(tes=(-4, 0, -20), bus=(-2, 0, -8), bacr=(0, 0, 0), bac=(0, 0, 0), L=L((.12, -.26, 1.04), 'petto'), R=R((-.40, -.32, 1.36), 'indica'))), (4.6, dict(tes=(-6, 0, -30), bus=(-2, 0, -16), R=R((-.46, -.24, 1.44), 'indica'))), (5.4, dict(tes=(4, 0, 6), bus=(5, 0, 0), L=L((.32, -.40, 1.14), 'offre'), R=R((-.32, -.40, 1.14), 'offre'))), (7.0, dict(tes=(4, 0, -6), bus=(5, 0, 0), L=L((.32, -.40, 1.16), 'offre'), R=R((-.32, -.40, 1.16), 'offre')))], [(3.0, 3.45, 'r', -.04, -.10, -16), (3.5, 3.95, 'l', -.04, -.10, -16), (6.9, 7.35, 'l', 0, 0, 0), (7.4, 7.85, 'r', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
def mercante_stoffe(a):
    """Srotola una pezza in aria e la fa cadere sulle braccia per mostrarla; poi si gira al banco, liscia la stoffa a mani larghe e chiama vicino chi guarda."""
    uno = gesto(a, 9.2, [(.7, dict(tes=(8, 0, 0), bus=(8, 0, 0), L=L((.14, -.34, .96), 'offre'), R=R((-.14, -.34, .96), 'offre'))), (1.7, dict(tes=(-14, 0, 6), bus=(-8, 0, 4), L=L((.34, -.26, 1.66), 'alta'), R=R((-.34, -.26, 1.66), 'alta'), sl=.2, sd=.2)), (2.5, dict(tes=(-2, 4, 10), bus=(0, 0, 6), L=L((.48, -.30, 1.26), 'larga'), R=R((-.40, -.34, 1.22), 'larga'), sl=0, sd=0)), (3.4, dict(tes=(10, 5, 16), bus=(3, 0, 8), L=L((.40, -.36, 1.22), 'offre'), R=R((.10, -.40, 1.26), 'petto'), dd=(.9, -.4, -.1), nd=(0, -.1, -1))), (4.2, dict(tes=(8, 5, 18), bus=(3, 0, 10), md=(.30, -.44, 1.24))), (4.8, dict(tes=(8, 4, 12), bus=(3, 0, 6), md=(.02, -.38, 1.27))), (5.5, dict(tes=(8, 5, 18), bus=(3, 0, 10), md=(.30, -.44, 1.24))), (6.4, dict(tes=(-6, -4, -10), bus=(-3, 0, -6), R=R((-.38, -.34, 1.20), 'offre'), L=L((.34, -.34, 1.18), 'offre'))), (7.6, dict(tes=(4, 4, -6), bus=(6, 0, -4), R=R((-.36, -.36, 1.16), 'offre'), L=L((.32, -.36, 1.14), 'offre')))], [(1.2, 1.6, 'l', .02, -.10, 0), (5.9, 6.35, 'l', 0, 0, 0)], aria=3.)
    def c2(t): c = batti(t, 6.2, 8.1, 3); return dict(md=(0, .06 * c, .05 * c), dd=(0, .5 * c, .4 * c))
    due = gesto(a, 9.6, [(1.0, dict(tes=(14, 0, 22), bus=(12, 0, 8), L=L((.34, -.36, .98), 'giu'), R=R((-.10, -.42, .98), 'giu'), dl=(.2, -1, -.2), nl=(0, 0, -1), dd=(.1, -1, -.2), nd=(0, 0, -1), cl=APERTA, cd=APERTA)), (1.9, dict(tes=(18, 0, 10), bus=(16, 0, -6), ml=(.12, -.46, .97), md=(-.36, -.38, .97))), (2.8, dict(tes=(18, 0, 28), bus=(16, 0, 14), ml=(.42, -.38, .97), md=(.02, -.48, .97))), (3.6, dict(tes=(16, 0, 12), bus=(14, 0, -4), ml=(.16, -.44, .98), md=(-.32, -.40, .98))), (4.6, dict(tes=(-6, 0, -30), bus=(0, 0, -8), L=L((.12, -.24, 1.14), 'petto'), R=R((-.30, -.30, 1.24), 'offre'))), (6.0, dict(tes=(-3, 4, -8), bus=(3, 0, 0), L=L((.12, -.24, 1.14), 'petto'), R=R((-.28, -.44, 1.26), 'offre'))), (8.1, dict(tes=(-2, -4, 4), bus=(4, 0, 0), R=R((-.28, -.44, 1.26), 'offre')))], gira(.35, 62, .03, .02) + gira(4.0, 0, primo='r'), onda=c2, aria=3.)
    return dict(opera1=uno, opera2=due)
def armaiolo(a):
    """Racconta una lama che non c'è: la misura tra le mani, mima il fendente e la parata, poi indica la rastrelliera. Oppure si stira la schiena e ride."""
    TA = dict(dd=(.15, -1, .1), nd=(1, 0, 0), cd=PUGNO)
    uno = gesto(a, 9.6, [(.9, dict(tes=(6, 0, 10), bus=(2, 0, 4), L=L((.16, -.42, 1.22), 'pugno'), dl=(-.2, -1, .3), nl=(-1, 0, 0), cl=APERTA, R=R((-.10, -.42, 1.20), 'pugno'), dd=(.2, -1, .3), nd=(1, 0, 0), cd=APERTA)), (1.8, dict(tes=(4, 0, -6), bus=(0, 0, 0), ml=(.44, -.36, 1.24), md=(-.40, -.36, 1.22))), (2.6, dict(tes=(4, 4, -4), bus=(0, 0, 0), ml=(.42, -.36, 1.24), md=(-.42, -.36, 1.22))), (3.4, dict(tes=(-4, 0, -14), bus=(-6, 0, -26), md=(-.40, .02, 1.60), X=TA, dd=(.1, .2, 1), nd=(.9, -.4, 0), L=L((.30, -.34, 1.16), 'offre'))), (3.95, dict(tes=(6, 0, 8), bus=(12, 0, 20), md=(.06, -.52, 1.06), dd=(.35, -.9, -.35), nd=(.9, .35, 0), ml=(.40, -.02, 1.16))), (4.4, dict(tes=(4, 0, 6), bus=(8, 0, 14), md=(.04, -.46, 1.04))), (5.1, dict(tes=(-2, 0, 0), bus=(-3, 0, -10), md=(-.18, -.40, 1.44), dd=(.95, -.1, .3), nd=(0, .5, -1), L=L((.10, -.38, 1.28), 'petto'))), (6.0, dict(tes=(-2, 0, -40), bus=(0, 0, -14), R=R((-.44, -.36, 1.28), 'indica'), L=L((.21, -.13, 1.02), 'fianco'))), (7.3, dict(tes=(-3, 0, -44), bus=(0, 0, -18), R=R((-.46, -.34, 1.32), 'indica'))), (8.3, dict(tes=(7, 0, 4), bus=(2, 0, 0)))], [(2.9, 3.3, 'r', -.02, .16, -14), (3.55, 3.95, 'l', .02, -.22, 0), (5.3, 5.75, 'l', 0, 0, -12), (5.8, 6.2, 'r', 0, 0, -30), (7.7, 8.1, 'l', 0, 0, 0), (8.2, 8.6, 'r', 0, 0, 0)])
    def c2(t): r = batti(t, 4.6, 6.4, 6); return dict(bus=(2.4 * r, 0, 0), tes=(-3 * r, 0, 0), bac=(0, 0, .005 * r), sl=.05 * r, sd=.05 * r)
    due = gesto(a, 9.0, [(1.0, dict(tes=(-16, 0, 0), bus=(-16, 0, 0), bac=(0, -.05, 0), L=L((.24, .10, 1.06), 'fianco'), R=R((-.24, .10, 1.06), 'fianco'), dl=(-.6, .5, -.4), dd=(.6, .5, -.4), nl=(-.4, -.9, 0), nd=(.4, -.9, 0))), (2.0, dict(tes=(-18, 0, 0), bus=(-18, 0, 0), bac=(0, -.06, 0))), (3.0, dict(tes=(4, 0, -20), bus=(4, 0, -12), bac=(0, 0, 0), L=L((.21, -.13, 1.02), 'fianco'), R=R((-.40, -.34, 1.12), 'larga'))), (4.4, dict(tes=(-10, 0, 14), bus=(-6, 0, 6), R=R((-.05, -.24, 1.10), 'petto'))), (6.4, dict(tes=(-12, 3, 8), bus=(-6, 0, 4), R=R((-.05, -.24, 1.10), 'petto'))), (7.4, dict(tes=(3, 0, 18), bus=(3, 0, 10), R=R((-.30, -.40, 1.24), 'indica')))], [(2.4, 2.9, 'r', -.05, -.08, -14), (3.2, 3.6, 'l', -.03, -.04, 6), (7.6, 8.0, 'r', 0, 0, 0), (8.1, 8.5, 'l', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
# ------------------------------------------------------------------ armi
SU, GI = (0, 0, 1), (0, 0, 0)
def picca(a, O, A, **q): return dict(md=O, Ad=A, **q)
def riposo_(a): h = a.c.sch['altezza'] / 1.75; return tuple(np.array(a.b['md'], float) / h)
def pianta(a, t, da=0.):      # la lancia batte a terra: su, giù secco, un attimo ferma
    M = np.array(riposo_(a)); return [(t, dict(md=tuple(M + (0, -.02, .16)))), (t + .20, dict(md=tuple(M))), (t + .5, dict(md=tuple(M)))]
def maestro_armi(a):
    """Lezione: abbassa la lancia a due mani, affonda due volte con il passo, la riporta dritta e la batte a terra; poi corregge gli allievi con il dito e il pugno sul palmo."""
    M = riposo_(a); G = dict(bacr=(3, 0, -22), bac=(0, 0, -.05)); A0 = (.20, -.97, .10)
    uno = gesto(a, 10.4, [(.9, dict(tes=(2, 0, 6), bus=(4, 0, -4), md=(-.24, -.08, 1.02), Ad=A0, due=1., **G)), (1.7, dict(tes=(2, 0, 4), bus=(1, 0, -14), md=(-.26, .10, 1.06), Ad=(.16, -.97, .08), due=1.)), (2.05, dict(tes=(2, 0, 2), bus=(10, 0, 12), bacr=(4, 0, 0), bac=(0, -.10, -.09), md=(-.10, -.56, 1.20), Ad=(.04, -1, .0), due=1.)), (2.35, dict(tes=(2, 0, 2), bus=(9, 0, 11), bacr=(4, 0, 0), bac=(0, -.10, -.09), md=(-.10, -.54, 1.20), Ad=(.04, -1, .0))), (3.1, dict(bus=(1, 0, -14), bacr=(3, 0, -24), bac=(0, .02, -.05), md=(-.26, .08, 1.06), Ad=(.16, -.97, .10))), (3.45, dict(bus=(10, 0, 14), bacr=(4, 0, 2), bac=(0, -.12, -.10), md=(-.08, -.58, 1.30), Ad=(.02, -1, .12))), (3.8, dict(bus=(9, 0, 13), bacr=(4, 0, 2), bac=(0, -.12, -.10), md=(-.08, -.56, 1.30), Ad=(.02, -1, .12))), (4.8, dict(tes=(-2, 0, 10), bus=(-2, 0, -6), bacr=(0, 0, -10), bac=(0, 0, -.02), md=(-.24, -.20, 1.24), Ad=(.35, -.45, .82), due=1.)), (5.6, dict(tes=(-3, 0, 4), bus=(-3, 0, 0), bacr=GI, bac=GI, md=tuple(np.array(M) + (.0, -.02, .10)), Ad=SU, due=0.))] + pianta(a, 6.0) + [(7.1, dict(tes=(-4, 0, 22), bus=(-2, 0, 8), L=L((.40, -.42, 1.26), 'offre'))), (7.9, dict(tes=(-2, 0, 22), bus=(0, 0, 8), L=L((.36, -.40, 1.34), 'offre'))), (8.6, dict(tes=(5, 0, 14), bus=(0, 0, 4), L=L((.21, -.13, 1.02), 'fianco')))], [(.4, .85, 'l', 0, -.22, 4), (.9, 1.3, 'r', 0, .16, -26), (1.8, 2.08, 'l', 0, -.44, 4), (2.6, 3.0, 'l', 0, -.24, 4), (3.2, 3.48, 'l', 0, -.48, 4), (4.2, 4.65, 'l', 0, 0, 0), (4.8, 5.25, 'r', 0, 0, 0)], segui=(1, 0), asta=.46)
    def c2(t): d = batti(t, 1.3, 2.9, 3); n = batti(t, 5.8, 7.0, 3); return dict(ml=(0, .03 * d, .07 * d), dl=(0, 0, .35 * d), tes=(0, 0, 9 * n))
    due = gesto(a, 9.0, [(1.1, dict(tes=(3, 0, 22), bus=(5, 0, 10), L=L((.26, -.44, 1.36), 'indica'))), (2.9, dict(tes=(4, 0, 18), bus=(5, 0, 10), L=L((.26, -.44, 1.36), 'indica'))), (3.8, dict(tes=(-6, 0, -20), bus=(-4, 0, -4), L=L((.12, -.30, 1.36), 'pugno'))), (4.8, dict(tes=(-6, 0, -24), bus=(-4, 0, -6), L=L((.30, -.42, 1.40), 'pugno'))), (5.7, dict(tes=(2, 0, 12), bus=(-3, 0, 2), L=L((.22, -.12, 1.02), 'fianco'))), (7.1, dict(tes=(2, 0, 10), bus=(-3, 0, 2), L=L((.22, -.12, 1.02), 'fianco')))] + pianta(a, 7.6), [(.6, 1.05, 'l', .04, -.16, 10), (3.2, 3.65, 'l', 0, 0, 0)], segui=(1, 0), onda=c2)
    return dict(opera1=uno, opera2=due)
def guardia(a):
    """Batte la lancia due volte e si mette sull'attenti con il pugno al petto; oppure lascia il posto per due passi, guarda lontano con la mano sugli occhi e torna."""
    M = np.array(riposo_(a))
    uno = gesto(a, 9.0, [(.8, dict(tes=(-3, 0, 0), bus=(-4, 0, 0)))] + pianta(a, .9) + pianta(a, 1.7) + [(2.9, dict(tes=(-5, 0, 0), bus=(-6, 0, 0), bac=(0, 0, .008), L=L((.06, -.24, 1.36), 'petto'), cl=PUGNO)), (4.0, dict(tes=(-5, 0, 0), bus=(-6, 0, 0), L=L((.06, -.24, 1.36), 'petto'), cl=PUGNO)), (4.7, dict(tes=(16, 0, 0), bus=(8, 0, 0), bac=GI)), (5.5, dict(tes=(-2, 0, 34), bus=(-2, 0, 14), L=L((.26, -.10, 1.02), 'fianco'))), (6.7, dict(tes=(-3, 0, 40), bus=(-2, 0, 16), L=L((.26, -.10, 1.02), 'fianco'))), (7.6, dict(tes=(-2, 0, -26), bus=(-1, 0, -8), L=L((.24, -.10, 1.02), 'fianco')))], [(4.9, 5.35, 'l', .05, -.05, 16), (7.5, 7.95, 'l', 0, 0, 0)], segui=(1, 0))
    PO = (-.40, -.24, 1.24)
    due = gesto(a, 10.6, [(.5, dict(md=tuple(M + (.02, .0, .10)), wd=0.)), (1.0, dict(tes=(0, 0, 20), md=PO, wd=1.)), (2.2, dict(tes=(-2, 0, 10), bus=(-2, 0, 0), md=PO)), (3.0, dict(tes=(-7, 0, 12), bus=(-4, 0, 6), md=PO, L=L((.13, -.24, 1.70), 'fronte'), sl=.12)), (4.4, dict(tes=(-7, 0, -24), bus=(-4, 0, -14), md=PO, L=L((.11, -.24, 1.70), 'fronte'), sl=.12)), (5.6, dict(tes=(-7, 0, 26), bus=(-4, 0, 12), md=PO, L=L((.13, -.24, 1.70), 'fronte'), sl=.12)), (6.5, dict(tes=(2, 0, -18), bus=(0, 0, 0), md=PO, L=L((.40, -.05, .94), 'giu'), sl=0.)), (8.2, dict(tes=(0, 0, 0), md=PO, wd=1.)), (8.8, dict(md=tuple(M + (0, 0, .12)), wd=0.))] + pianta(a, 9.3), [(.6, 1.05, 'l', .12, -.02, 40), (1.1, 1.55, 'r', .30, -.10, 40), (1.6, 2.05, 'l', .34, -.12, 34), (6.2, 6.65, 'r', .22, -.06, -10), (6.7, 7.15, 'l', .06, -.02, -20), (7.2, 7.65, 'r', 0, 0, 0), (7.75, 8.2, 'l', 0, 0, 0)], segui=(1, 0))
    return dict(opera1=uno, opera2=due)
def capitano(a):
    """La sinistra lascia il pomo, comanda la strada con il braccio teso, chiama avanti gli uomini; poi alza lo spadone nel fodero e lo ripianta, pugno sul petto."""
    M = np.array(riposo_(a)); giu_ = lambda t: [(t, dict(md=tuple(M + (0, -.03, .20)))), (t + .22, dict(md=tuple(M))), (t + .6, dict(md=tuple(M)))]
    def c1(t): c = batti(t, 4.4, 6.0, 2.5); return dict(ml=(0, .10 * c, .06 * c), dl=(0, .5 * c, .5 * c))
    uno = gesto(a, 9.4, [(1.0, dict(tes=(-5, 0, 24), bus=(-4, 0, 12), wl=1., L=L((.38, -.44, 1.46), 'indica'), sl=.1)), (2.4, dict(tes=(-6, 0, 30), bus=(-4, 0, 16), wl=1., L=L((.46, -.36, 1.50), 'indica'))), (3.4, dict(tes=(-3, 0, -18), bus=(-2, 0, -8), wl=1., L=L((.20, -.52, 1.44), 'indica'))), (4.4, dict(tes=(-2, 0, -10), bus=(2, 0, 0), wl=1., L=L((.30, -.44, 1.34), 'offre'))), (6.0, dict(tes=(0, 0, 0), bus=(2, 0, 0), wl=1., L=L((.30, -.44, 1.34), 'offre'))), (7.0, dict(tes=(4, 0, 0), bus=(-2, 0, 0), wl=1., L=L((.24, -.12, 1.04), 'fianco'), sl=0.)), (7.9, dict(tes=(-2, 0, 14), bus=(-3, 0, 4), wl=1., L=L((.24, -.12, 1.04), 'fianco')))], [(.6, 1.05, 'l', .03, -.10, 12), (6.3, 6.75, 'l', 0, 0, 0)], segui=(0, 0), onda=c1)
    due = gesto(a, 9.6, [(.8, dict(tes=(-4, 0, 0), bus=(-5, 0, 0), wl=1., L=L((.06, -.26, 1.38), 'petto'), cl=PUGNO))] + giu_(1.0) + [(2.6, dict(tes=(-6, 0, 0), bus=(-6, 0, 0), wl=1., L=L((.06, -.26, 1.38), 'petto'), cl=PUGNO)), (3.2, dict(tes=(14, 0, 0), bus=(5, 0, 0), wl=1.)), (4.2, dict(tes=(-3, 0, -40), bus=(-2, 0, -16), wl=1., L=L((.24, -.10, 1.04), 'fianco'))), (5.4, dict(tes=(-3, 0, -44), bus=(-2, 0, -18), wl=1., L=L((.24, -.10, 1.04), 'fianco'))), (6.6, dict(tes=(-3, 0, 40), bus=(-2, 0, 16), wl=1., L=L((.24, -.10, 1.04), 'fianco'))), (7.8, dict(tes=(-2, 0, 36), bus=(-2, 0, 14), wl=1., L=L((.24, -.10, 1.04), 'fianco')))], [(3.7, 4.15, 'l', 0, .02, -10), (5.7, 6.15, 'l', 0, 0, 10), (8.0, 8.4, 'l', 0, 0, 0)], segui=(0, 0))
    return dict(opera1=uno, opera2=due)
# ------------------------------------------------------------------ strada
def viandante(a):
    """Cerca la strada con la mano sugli occhi, la indica con tutto il bastone, si asciuga la fronte e fa saltare la gerla sulle spalle."""
    M = np.array(riposo_(a))
    uno = gesto(a, 10.0, [(1.0, dict(tes=(-7, 0, 24), bus=(-4, 0, 14), L=L((.12, -.26, 1.62), 'fronte'), sl=.1)), (2.4, dict(tes=(-7, 0, -26), bus=(-4, 0, -14), L=L((.10, -.26, 1.62), 'fronte'), sl=.1)), (3.3, dict(tes=(-3, 0, 6), bus=(0, 0, 4), L=L((.30, -.34, 1.10), 'offre'), md=(-.34, -.34, 1.20), Ad=(.10, -.35, .95), sl=0.)), (4.2, dict(tes=(-3, 0, -6), bus=(4, 0, 8), L=L((.40, -.24, 1.12), 'larga'), md=(-.20, -.50, 1.28), Ad=(.02, -.94, .34))), (5.6, dict(tes=(-3, 0, 12), bus=(4, 0, 18), md=(-.10, -.52, 1.28), Ad=(.35, -.88, .34))), (6.6, dict(tes=(2, 0, 4), bus=(0, 0, 0), md=tuple(M + (0, -.02, .14)), Ad=SU)), (6.9, dict(md=tuple(M), Ad=SU)), (7.7, dict(tes=(8, 0, 0), bus=(6, 0, 0))), (8.0, dict(tes=(-4, 0, 0), bus=(-5, 0, 0), bac=(0, 0, .014), sl=.16, sd=.1)), (8.5, dict(tes=(2, 0, 0), bus=(2, 0, 0), bac=GI, sl=0., sd=0.))], [(.5, .95, 'l', .03, -.06, 14), (2.7, 3.15, 'l', .02, -.18, 4), (6.0, 6.45, 'l', 0, 0, 0)], segui=(1, 0))
    due = gesto(a, 9.4, [(1.0, dict(tes=(8, -6, -4), bus=(4, 0, -4), L=L((.06, -.24, 1.62), 'avambraccio'), sl=.1)), (1.8, dict(tes=(4, 6, 6), bus=(2, 0, 4), L=L((.22, -.24, 1.64), 'avambraccio'), sl=.1)), (2.8, dict(tes=(10, 0, 10), bus=(10, 0, 6), L=L((.34, -.34, .98), 'giu'))), (3.4, dict(tes=(-16, 0, 0), bus=(-15, 0, 0), bac=(0, -.04, 0), L=L((.22, .12, 1.06), 'fianco'), dl=(-.6, .5, -.4), nl=(-.4, -.9, 0), sl=0.)), (4.7, dict(tes=(-18, 0, 0), bus=(-16, 0, 0), bac=(0, -.05, 0))), (5.7, dict(tes=(-3, 0, 34), bus=(0, 0, 12), bac=GI, L=L((.44, -.38, 1.30), 'indica'))), (7.0, dict(tes=(-3, 0, 38), bus=(0, 0, 16), L=L((.46, -.34, 1.34), 'indica'))), (8.0, dict(tes=(4, 0, -8), bus=(2, 0, 0)))], [(5.1, 5.55, 'l', .04, -.08, 20), (7.3, 7.75, 'l', 0, 0, 0)], segui=(1, 0))
    return dict(opera1=uno, opera2=due)
def passante(a):
    """Chiacchiera con tutto il corpo: allarga il braccio, si china a confidare un segreto, ride coprendosi la bocca; poi fruga nel cesto, mostra quello che ha comprato e lo offre."""
    def c1(t): r = batti(t, 5.4, 7.2, 6); s_ = batti(t, .9, 2.5, 3); return dict(bus=(2.6 * r, 0, 0), tes=(-3 * r, 0, 0), sl=.05 * r, sd=.05 * r, md=(.05 * s_, 0, .04 * s_))
    uno = gesto(a, 9.4, [(.9, dict(tes=(-4, 5, 14), bus=(-2, 0, 6), R=R((-.40, -.34, 1.26), 'larga'))), (1.8, dict(tes=(-2, -5, 4), bus=(0, 0, -4), R=R((-.34, -.40, 1.34), 'offre'))), (2.7, dict(tes=(-6, 0, -20), bus=(-2, 0, -12), R=R((-.46, -.26, 1.30), 'larga'))), (3.7, dict(tes=(10, 6, 16), bus=(14, 4, 10), bacr=(4, 0, 0), bac=(0, .02, -.01), R=R((.02, -.27, 1.50), 'bocca'))), (4.8, dict(tes=(8, 8, 18), bus=(14, 4, 12), bacr=(4, 0, 0), bac=(0, .02, -.01), R=R((.03, -.27, 1.50), 'bocca'))), (5.6, dict(tes=(-10, 0, 4), bus=(-6, 0, 0), bacr=GI, bac=GI, R=R((-.05, -.24, 1.46), 'bocca'))), (7.2, dict(tes=(-8, -5, -4), bus=(-4, 0, -2), R=R((-.05, -.24, 1.46), 'bocca'))), (8.1, dict(tes=(2, 0, 6), bus=(1, 0, 0), R=R((-.36, -.30, 1.10), 'offre')))], [(3.1, 3.55, 'l', .03, -.14, 8), (5.0, 5.45, 'l', 0, 0, 0), (7.4, 7.8, 'r', -.02, -.05, -8), (8.4, 8.8, 'r', 0, 0, 0)], onda=c1, aria=3.)
    PIZ = dict(cd=(.42, .55, .70, .80, .45))
    def c2(t): f_ = batti(t, 1.0, 2.7, 3.5); return dict(md=(.03 * f_, .03 * f_, .02 * f_))
    due = gesto(a, 9.6, [(1.0, dict(tes=(20, 0, 22), bus=(9, 0, 8), md=(.10, -.30, 1.06), dd=(.45, -.45, -.8), nd=(.6, .8, -.1), cd=MEZZA)), (2.7, dict(tes=(20, 0, 22), bus=(9, 0, 8), md=(.10, -.30, 1.06), dd=(.45, -.45, -.8), nd=(.6, .8, -.1), X=PIZ)), (3.6, dict(tes=(-2, 4, 4), bus=(-1, 0, -2), md=(-.16, -.36, 1.50), dd=(.15, -.35, .95), nd=(.4, .9, .2), X=PIZ)), (4.8, dict(tes=(-4, -4, -6), bus=(-1, 0, -4), md=(-.20, -.38, 1.54), dd=(.05, -.35, .95), nd=(-.2, -1, .2), X=PIZ)), (5.8, dict(tes=(4, 5, -12), bus=(6, 0, -8), md=(-.30, -.52, 1.26), dd=(-.2, -.9, .25), nd=(.2, .2, 1), cd=APERTA)), (6.8, dict(tes=(4, -4, -8), bus=(6, 0, -6), md=(-.28, -.52, 1.28), dd=(-.2, -.9, .25), nd=(.2, .2, 1), cd=APERTA)), (7.9, dict(tes=(18, 0, 20), bus=(7, 0, 6), md=(.08, -.30, 1.10), dd=(.45, -.45, -.8), nd=(.6, .8, -.1), cd=MEZZA))], [(5.2, 5.65, 'r', -.03, -.14, -8), (7.1, 7.55, 'r', 0, 0, 0)], onda=c2, aria=3.)
    return dict(opera1=uno, opera2=due)
# ------------------------------------------------------------------ chi affida le missioni
def maestro_vie(a):
    """Alza la lanterna e la porta piano da una parte all'altra come un segnale; poi mostra la via con la mano libera e disegna un cerchio in aria."""
    fila = dict(Ad=(-.06, -.04, 1))
    uno = gesto(a, 10.0, [(1.3, dict(tes=(-8, 0, -22), bus=(-4, 0, -12), md=(-.36, -.34, 1.52), **fila, sd=.16)), (2.6, dict(tes=(-9, 0, -30), bus=(-4, 0, -18), md=(-.38, -.32, 1.58), **fila)), (4.4, dict(tes=(-8, 0, 26), bus=(-3, 0, 22), md=(-.18, -.44, 1.58), **fila)), (5.6, dict(tes=(-8, 0, 30), bus=(-3, 0, 26), md=(-.14, -.44, 1.56), **fila, sd=.16)), (7.0, dict(tes=(6, 0, 0), bus=(4, 0, 0), md=(-.28, -.42, 1.24), **fila, sd=0.)), (8.2, dict(tes=(12, 0, 0), bus=(9, 0, 0), md=(-.30, -.36, 1.12), **fila))], [(.7, 1.15, 'r', -.04, -.14, -16), (3.1, 3.55, 'l', 0, -.16, 18), (3.7, 4.15, 'r', 0, -.12, 14), (6.2, 6.65, 'l', 0, 0, 0), (6.8, 7.25, 'r', 0, 0, 0)], segui=(1, 1))
    def c2(t): u = min(1, max(0, (t - 3.2) / 2.2)); w = math.sin(math.pi * u) ** .5; an = 4 * math.pi * u; return dict(ml=(.13 * math.sin(an) * w, 0, .13 * math.cos(an) * w))
    due = gesto(a, 9.8, [(1.0, dict(tes=(-3, 0, 32), bus=(-2, 0, 14), L=L((.42, -.38, 1.36), 'larga'), nl=(-.3, -.1, 1))), (2.2, dict(tes=(-3, 0, 38), bus=(-2, 0, 18), L=L((.46, -.34, 1.42), 'larga'), nl=(-.3, -.1, 1))), (3.2, dict(tes=(-5, 0, 10), bus=(0, 0, 4), L=L((.18, -.46, 1.42), 'indica'))), (5.4, dict(tes=(-5, 0, 6), bus=(0, 0, 4), L=L((.18, -.46, 1.42), 'indica'))), (6.3, dict(tes=(4, 0, 0), bus=(-2, 0, 0), L=L((.05, -.24, 1.32), 'petto'))), (7.2, dict(tes=(20, 0, 0), bus=(16, 0, 0), L=L((.05, -.25, 1.32), 'petto'))), (8.2, dict(tes=(-3, 0, 0), bus=(-2, 0, 0)))], [(.5, .95, 'l', .04, -.10, 22), (2.5, 2.95, 'l', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
def saggio(a):
    """Declama con il dito al cielo e il libro alto; poi legge camminando avanti e indietro, volta pagina a mano larga e scuote la testa."""
    uno = gesto(a, 9.8, [(1.0, dict(tes=(-14, 0, -6), bus=(-9, 0, -6), R=R((-.30, -.26, 1.62), 'indica'), dd=(.05, -.15, 1), nd=(.3, -.9, 0), ogg=(0, 0, 0, 0, 0, 0), sd=.16)), (2.4, dict(tes=(-16, 0, 14), bus=(-9, 0, 8), R=R((-.32, -.24, 1.68), 'indica'), dd=(.05, -.15, 1), nd=(.3, -.9, 0), sd=.16)), (3.5, dict(tes=(-6, 0, -20), bus=(-2, 0, -10), R=R((-.46, -.30, 1.34), 'larga'), sd=0.)), (4.8, dict(tes=(-8, 4, 12), bus=(-3, 0, 6), R=R((-.30, -.40, 1.32), 'offre'))), (5.8, dict(tes=(4, 0, 10), bus=(3, 0, 4), md=(.10, -.40, 1.22), dd=(.8, -.5, .1), nd=(.1, .1, -1), cd=APERTA)), (6.5, dict(tes=(4, 0, -4), bus=(3, 0, -4), md=(-.22, -.42, 1.26), dd=(.5, -.8, .2), nd=(.6, .2, -.8), cd=APERTA)), (7.4, dict(tes=(4, 0, 0), bus=(2, 0, 0)))], [(.6, 1.05, 'r', -.03, -.12, -8), (4.9, 5.35, 'r', 0, 0, 0)])
    def c2(t): n = batti(t, 6.4, 8.0, 3); return dict(tes=(0, 0, 8 * n))
    due = gesto(a, 10.4, [(1.0, dict(tes=(3, 0, 6), bus=(2, 0, 2), md=(-.15, -.32, 1.16))), (4.2, dict(tes=(5, 0, 0), bus=(3, 0, 0), md=(-.13, -.33, 1.17))), (5.4, dict(tes=(-14, 0, -12), bus=(-7, 0, -4), R=R((-.08, -.24, 1.34), 'bocca'))), (8.0, dict(tes=(-6, 0, 0), bus=(-3, 0, 0), R=R((-.08, -.24, 1.34), 'bocca')))], [(.4, .9, 'l', .10, -.04, 34), (1.0, 1.5, 'r', .26, -.10, 38), (1.65, 2.15, 'l', .34, -.14, 34), (2.6, 3.1, 'r', .20, -.08, -30), (3.2, 3.7, 'l', .02, -.02, -34), (3.85, 4.35, 'r', -.06, -.02, -20), (4.5, 5.0, 'l', 0, 0, 0), (5.1, 5.5, 'r', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
def stalliere(a):
    """Pesca nel secchio e semina il mangime a manciate larghe; poi fischia con le dita, agita il braccio verso i cavalli e si asciuga la fronte."""
    SE = dict(md=(-.22, -.20, .88)); PR_ = dict(L=L((.0, -.30, .98), 'giu'), dl=(-.75, -.2, -.6), nl=(-.4, .5, -.75), cl=MEZZA)
    uno = gesto(a, 9.6, [(.9, dict(tes=(16, 0, -12), bus=(10, 0, -12), **PR_, **SE)), (1.3, dict(tes=(14, 0, -12), bus=(10, 0, -14), ml=(-.02, -.30, .96), cl=PUGNO)), (2.0, dict(tes=(0, 0, 10), bus=(4, 0, 4), L=L((.18, -.40, 1.10), 'offre'), cl=PUGNO)), (2.45, dict(tes=(-2, 0, 30), bus=(4, 0, 26), L=L((.56, -.34, 1.22), 'larga'), md=(-.32, -.05, .82))), (3.1, dict(tes=(4, 0, 20), bus=(4, 0, 18), L=L((.52, -.16, 1.12), 'larga'))), (4.0, dict(tes=(16, 0, -12), bus=(10, 0, -12), **PR_, **SE)), (4.4, dict(ml=(-.02, -.30, .96), cl=PUGNO, bus=(10, 0, -14))), (5.0, dict(tes=(0, 0, 0), bus=(4, 0, 0), L=L((.14, -.42, 1.12), 'offre'), cl=PUGNO)), (5.45, dict(tes=(-2, 0, 14), bus=(5, 0, 22), L=L((.50, -.44, 1.26), 'larga'), md=(-.32, -.05, .82))), (6.2, dict(tes=(2, 0, 16), bus=(2, 0, 14), L=L((.52, -.20, 1.14), 'larga'))), (7.4, dict(tes=(-6, -5, 20), bus=(-4, 0, 6), L=L((.24, -.12, 1.04), 'fianco')))], [(1.8, 2.3, 'l', .06, -.16, 14), (3.2, 3.65, 'l', 0, 0, 0), (4.8, 5.3, 'l', .03, -.20, 8), (6.5, 6.95, 'l', 0, 0, 0)])
    def c2(t): o = batti(t, 2.7, 4.7, 4); return dict(ml=(.13 * o, 0, .02 * abs(o)), dl=(.45 * o, 0, 0))
    due = gesto(a, 9.4, [(.9, dict(tes=(4, 0, 8), bus=(3, 0, 4), L=L((.05, -.24, 1.50), 'bocca'))), (1.8, dict(tes=(-6, 0, 14), bus=(-5, 0, 6), L=L((.05, -.24, 1.50), 'bocca'))), (2.7, dict(tes=(-8, 0, 20), bus=(-5, 0, 8), L=L((.30, -.16, 1.78), 'alta'), sl=.25)), (4.7, dict(tes=(-8, 0, 24), bus=(-5, 0, 10), L=L((.30, -.16, 1.78), 'alta'), sl=.25)), (5.8, dict(tes=(8, -6, -2), bus=(4, 0, -4), L=L((.04, -.24, 1.58), 'avambraccio'), sl=.1)), (6.6, dict(tes=(5, 6, 6), bus=(2, 0, 4), L=L((.20, -.24, 1.60), 'avambraccio'), sl=.1)), (7.6, dict(tes=(2, 0, -10), bus=(2, 0, -4), L=L((.36, -.10, .96), 'giu'), sl=0.))], [(2.2, 2.65, 'l', .05, -.10, 20), (4.9, 5.35, 'l', 0, 0, 0), (7.2, 7.6, 'r', -.04, .02, -8), (8.0, 8.4, 'r', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
# ------------------------------------------------------------------ mestieri
def pescatore(a):
    """Lancia: porta la canna indietro, la frusta avanti, aspetta con piccoli strappi, ferra e tira su. Poi alza i pesci per farli vedere e racconta quanto era grosso quello scappato."""
    M = np.array(riposo_(a)); Q = lambda O, A, **q: dict(md=O, Ad=A, **q)
    def c1(t): s_ = batti(t, 3.4, 6.0, 4); return dict(md=(0, 0, .035 * s_))
    uno = gesto(a, 10.4, [(.7, dict(tes=(-2, 0, 6), bus=(-3, 0, -10), **Q((-.36, -.16, 1.24), (-.10, .10, .98)))), (1.5, dict(tes=(-6, 0, 6), bus=(-9, 0, -20), **Q((-.36, .02, 1.42), (-.12, .72, .66)))), (1.95, dict(tes=(4, 0, 0), bus=(8, 0, 6), **Q((-.24, -.50, 1.30), (.02, -.66, .74)))), (2.5, dict(tes=(4, 0, 0), bus=(5, 0, 4), **Q((-.24, -.46, 1.16), (.02, -.82, .56)))), (6.1, dict(tes=(6, 0, 0), bus=(6, 0, 2), **Q((-.24, -.46, 1.14), (.02, -.84, .52)))), (6.6, dict(tes=(-8, 0, 0), bus=(-10, 0, -8), **Q((-.28, -.22, 1.40), (-.05, -.10, .99)))), (7.4, dict(tes=(-6, 0, 0), bus=(-8, 0, -6), **Q((-.28, -.24, 1.36), (-.05, -.18, .98)))), (8.4, dict(tes=(4, 0, 10), bus=(0, 0, 0), **Q(tuple(M + (0, 0, .06)), (-.15, .02, .99))))], [(.5, .95, 'l', .02, -.10, 6), (1.6, 2.0, 'l', .02, -.32, 4), (6.3, 6.75, 'l', .02, -.12, 4), (7.7, 8.15, 'l', 0, 0, 0)], segui=(1, 0), onda=c1)
    def c2(t): d = batti(t, 1.5, 3.1, 3); return dict(ml=(0, 0, .03 * d), bus=(0, 0, 3 * d))
    due = gesto(a, 9.0, [(1.1, dict(tes=(-6, 0, 20), bus=(-5, 0, 6), ml=(.34, -.40, 1.42), dl=(-.05, -.95, .25), nl=(-1, 0, 0), gol=(1, .3, -.6), sl=.12)), (3.1, dict(tes=(-6, 0, 14), bus=(-5, 0, 4), ml=(.34, -.40, 1.44), dl=(-.05, -.95, .25), nl=(-1, 0, 0), gol=(1, .3, -.6), sl=.12)), (4.3, dict(tes=(12, 0, 20), bus=(6, 0, 6), ml=(.26, -.36, 1.20), dl=(-.05, -.95, -.1), nl=(-1, 0, 0))), (5.4, dict(tes=(-6, 6, -12), bus=(-6, 0, -6), ml=(.44, -.24, 1.12), dl=(.1, -.8, -.5), nl=(-1, 0, 0))), (6.6, dict(tes=(-8, -6, -6), bus=(-6, 0, -2), ml=(.44, -.24, 1.14), dl=(.1, -.8, -.5), nl=(-1, 0, 0))), (7.6, dict(tes=(4, 0, 6), bus=(2, 0, 0)))], [(.6, 1.05, 'l', .05, -.10, 14), (4.6, 5.05, 'l', 0, 0, 0)], segui=(1, 0), onda=c2)
    return dict(opera1=uno, opera2=due)
def minatore(a):
    """Tre colpi di piccone pieni, dall'alto a terra, con il peso che va avanti; poi appoggia il ferro, si asciuga la fronte con il braccio e guarda quanto manca."""
    SO = dict(tes=(-6, 0, 0), bus=(-10, 0, -8), bac=(0, .02, .0), md=(-.10, -.10, 1.56), Ad=(.04, .62, .78), nd=(.25, .8, -.6), due=1.); CO = dict(tes=(10, 0, 0), bus=(24, 0, 4), bacr=(10, 0, 0), bac=(0, .06, -.10), md=(-.10, -.44, .84), Ad=(.02, -.82, -.57), nd=(.2, -.5, .85), due=1.); RI = dict(tes=(8, 0, 0), bus=(18, 0, 2), bacr=(8, 0, 0), bac=(0, .05, -.08), md=(-.11, -.42, .90), Ad=(.02, -.88, -.46), nd=(.2, -.4, .9), due=1.)
    q = [(.8, dict(tes=(4, 0, 0), bus=(2, 0, -4), md=(-.16, -.34, 1.20), Ad=(.03, -.10, .99), nd=(.6, .75, 0), due=.8))]
    for i in range(3): t = 1.6 + 1.75 * i; q += [(t, SO), (t + .12, SO), (t + .48, CO), (t + .62, RI), (t + .85, RI)]
    q += [(6.6, dict(tes=(2, 0, 0), bus=(2, 0, 0), bacr=GI, bac=GI, md=(-.20, -.34, 1.14), Ad=(.02, .10, .99), nd=(.8, .5, 0), due=.4)), (7.6, dict(tes=(-6, 0, 12), bus=(-6, 0, 0), due=0.))]
    uno = gesto(a, 9.4, q, [(.5, .95, 'l', .03, -.20, 6), (1.0, 1.4, 'r', -.03, .10, -14), (6.7, 7.1, 'l', 0, 0, 0), (7.2, 7.6, 'r', 0, 0, 0)], segui=(1, 1), asta=.30); uno['eventi'] = [[round(2.08 + 1.75 * i, 2), 'piccone'] for i in range(3)]
    due = gesto(a, 9.4, [(1.0, dict(tes=(10, -6, -2), bus=(6, 0, -4), L=L((.05, -.24, 1.56), 'avambraccio'), sl=.12)), (1.9, dict(tes=(5, 6, 6), bus=(3, 0, 4), L=L((.21, -.24, 1.58), 'avambraccio'), sl=.12)), (2.8, dict(tes=(14, 0, 14), bus=(12, 0, 8), L=L((.38, -.30, .92), 'giu'), sl=0.)), (3.4, dict(tes=(12, 0, 16), bus=(12, 0, 8), L=L((.44, -.24, .94), 'giu'))), (4.4, dict(tes=(-6, 0, 28), bus=(-4, 0, 12), L=L((.13, -.25, 1.66), 'fronte'), sl=.1)), (5.8, dict(tes=(-6, 0, -20), bus=(-4, 0, -10), L=L((.10, -.25, 1.66), 'fronte'), sl=.1)), (6.8, dict(tes=(-14, 0, 0), bus=(-13, 0, 0), bac=(0, -.04, 0), L=L((.22, .10, 1.06), 'fianco'), dl=(-.6, .5, -.4), nl=(-.4, -.9, 0), sl=0.)), (7.8, dict(tes=(-12, 0, 0), bus=(-12, 0, 0), bac=(0, -.03, 0)))], [(3.8, 4.25, 'l', .04, -.08, 16), (6.0, 6.45, 'l', 0, 0, 0)])
    return dict(opera1=uno, opera2=due)
def gioielliere(a):
    """Alza la pietra al sole col braccio teso e la gira, poi la porge; oppure lucida a cerchi sopra la vetrinetta e la presenta a destra e a sinistra."""
    uno = gesto(a, 9.6, [(1.1, dict(tes=(-22, 0, -8), bus=(-10, 0, -10), md=(-.26, -.32, 1.72), dd=(.15, -.25, .95), nd=(.7, .7, .1), sd=.22)), (2.0, dict(tes=(-24, 0, -4), bus=(-10, 0, -8), md=(-.26, -.32, 1.76), dd=(.15, -.25, .95), nd=(-.2, .95, .1), sd=.22)), (3.0, dict(tes=(-22, 3, -8), bus=(-10, 0, -8), md=(-.24, -.34, 1.74), dd=(.15, -.25, .95), nd=(.9, .2, .1), sd=.22)), (4.2, dict(tes=(2, 4, 8), bus=(6, 0, 6), md=(-.16, -.54, 1.32), dd=(.05, -.8, .55), nd=(.5, .3, .8), sd=0.)), (5.6, dict(tes=(-2, -4, -10), bus=(6, 0, -8), md=(-.30, -.50, 1.32), dd=(-.15, -.8, .55), nd=(.4, .3, .85))), (6.8, dict(tes=(-6, 0, -14), bus=(-4, 0, -4), md=(-.12, -.26, 1.24)))], [(.6, 1.05, 'r', -.03, -.14, -8), (3.4, 3.85, 'l', .02, -.18, 4), (6.0, 6.45, 'l', 0, 0, 0), (6.6, 7.05, 'r', 0, 0, 0)])
    def c2(t): u = min(1, max(0, (t - .9) / 2.6)); w = math.sin(math.pi * u) ** .5; an = 6 * math.pi * u; return dict(md=(.07 * math.cos(an) * w, .05 * math.sin(an) * w, 0))
    due = gesto(a, 9.8, [(.9, dict(tes=(8, 0, 12), bus=(6, 0, 4), md=(.10, -.36, 1.20), dd=(.6, -.6, -.35), nd=(.2, -.1, -1))), (3.5, dict(tes=(8, 0, 12), bus=(6, 0, 4), md=(.10, -.36, 1.20), dd=(.6, -.6, -.35), nd=(.2, -.1, -1))), (4.6, dict(tes=(-3, 0, 26), bus=(5, 0, 24), bac=(.02, -.02, 0), md=(-.30, -.40, 1.24), dd=(-.3, -.9, .2), nd=(.2, .2, 1))), (5.7, dict(tes=(-3, 0, 26), bus=(5, 0, 24), md=(-.30, -.40, 1.24))), (6.8, dict(tes=(-3, 0, -26), bus=(5, 0, -22), bac=(-.02, -.02, 0), md=(-.30, -.40, 1.24), dd=(-.3, -.9, .2), nd=(.2, .2, 1))), (7.8, dict(tes=(-2, 0, -22), bus=(4, 0, -18), md=(-.30, -.40, 1.22)))], [(3.8, 4.25, 'l', .04, -.12, 16), (6.0, 6.45, 'r', -.03, -.12, -14), (7.9, 8.3, 'l', 0, 0, 0), (8.4, 8.8, 'r', 0, 0, 0)], onda=c2)
    return dict(opera1=uno, opera2=due)
def allevatrice(a):
    """Alza l'uovo contro la luce per vedere se si muove, lo riabbassa e lo culla con tutto il corpo, un passo di qua e uno di là; poi si gira verso il recinto e ci parla."""
    O = lambda *q: np.array(q, float)
    uno = gesto(a, 9.8, [(1.2, dict(tes=(-16, 0, 0), bus=(-8, 0, 0), ogg=O(0, -.10, .36, 0, 0, 0), sl=.2, sd=.2)), (2.2, dict(tes=(-18, 4, 6), bus=(-8, 0, 3), ogg=O(0, -.10, .40, 0, 14, 0), sl=.2, sd=.2)), (3.2, dict(tes=(-17, -4, -5), bus=(-8, 0, -3), ogg=O(0, -.10, .39, 0, -14, 0), sl=.2, sd=.2)), (4.4, dict(tes=(12, 8, 0), bus=(3, 0, 0), ogg=O(0, .0, .02, 0, 0, 0), sl=0., sd=0.)), (5.3, dict(tes=(10, 8, 12), bus=(3, 5, 12), ogg=O(.03, 0, .01, 0, 10, 0))), (6.3, dict(tes=(10, -8, -12), bus=(3, -5, -12), ogg=O(-.03, 0, .01, 0, -10, 0))), (7.3, dict(tes=(10, 8, 12), bus=(3, 5, 12), ogg=O(.03, 0, .01, 0, 10, 0))), (8.4, dict(tes=(0, -4, -4), bus=(0, 0, -4), ogg=O(0, 0, 0, 0, 0, 0)))], [(4.7, 5.15, 'l', .10, -.03, 6), (5.7, 6.15, 'r', -.10, -.03, -6), (6.7, 7.15, 'l', .10, -.03, 6), (7.7, 8.1, 'r', 0, 0, 0), (8.2, 8.6, 'l', 0, 0, 0)], aria=3.)
    def c2(t): n = batti(t, 2.4, 4.6, 4); return dict(tes=(3.5 * n, 0, 0), bus=(1.2 * n, 0, 0))
    due = gesto(a, 9.6, [(1.4, dict(tes=(4, 0, -26), bus=(6, 0, -8), ogg=O(-.02, -.05, .03, 0, 0, 0))), (2.4, dict(tes=(12, 0, -20), bus=(20, 0, -8), bacr=(8, 0, 0), bac=(0, .04, -.07), ogg=O(0, -.03, .02, -6, 0, 0))), (4.6, dict(tes=(10, 6, -14), bus=(20, 0, -6), bacr=(8, 0, 0), bac=(0, .04, -.07), ogg=O(0, -.03, .02, -6, 0, 0))), (5.6, dict(tes=(-8, 0, 6), bus=(-4, 0, 0), bacr=GI, bac=GI, ogg=O(0, 0, .02, 0, 0, 0))), (7.2, dict(tes=(14, 16, 0), bus=(2, 3, 0), ogg=O(.02, .02, .10, 0, 0, 0))), (8.2, dict(tes=(13, 16, 2), bus=(2, 3, 0), ogg=O(.02, .02, .10, 0, 0, 0)))], gira(.5, -46, -.03, .0, 'r') + gira(5.2, 0, primo='l'), onda=c2, aria=3.)
    return dict(opera1=uno, opera2=due)
def fabbro(a):
    """Porta il pezzo alla forgia, aspetta che torni rosso muovendo le tenaglie, e rientra all'incudine; poi alza il ferro all'altezza degli occhi, lo gira, si asciuga la fronte con il braccio del martello."""
    MB = dict(md=(-.38, -.18, .98), dd=(-.05, -.5, -.86), nd=(.98, .1, 0), gor=(-1, .5, -.2)); D_ = lambda q: norm(np.array(q, float))
    def c1(t): p = batti(t, 2.6, 5.2, 5); return dict(ml=(0, -.05 * p, .012 * p), bus=(1.2 * p, 0, 0))
    uno = gesto(a, 9.0, [(.8, dict(tes=(0, 0, 14), bus=(-6, 0, 4), bacr=(-3, 0, 4), ml=(.12, -.34, 1.10), dl=(-.93, .0, .10), X=MB)), (2.2, dict(tes=(4, 0, 16), bus=(2, 0, 8), bacr=(0, 0, 4), ml=(.10, -.44, 1.08), dl=(-.93, 0, .10), X=MB)), (5.2, dict(tes=(6, 0, 12), bus=(2, 0, 8), bacr=(0, 0, 4), ml=(.10, -.44, 1.08), dl=(-.93, 0, .10), X=MB)), (6.2, dict(tes=(-6, 0, -20), bus=(-8, 0, -2), bacr=(-3, 0, 0), ml=(.12, -.34, 1.16), dl=(-.93, 0, .16), X=MB)), (7.6, dict(tes=(4, 0, 0), bus=(-4, 0, 0), ml=(.11, -.34, 1.02), X=MB))], [(.4, .9, 'l', .08, .10, 44), (1.0, 1.5, 'r', .18, .02, 68), (1.6, 2.1, 'l', .26, .04, 74), (5.5, 6.0, 'r', .10, .02, 30), (6.1, 6.6, 'l', .02, 0, 8), (6.7, 7.2, 'r', 0, 0, 0), (7.4, 7.8, 'l', 0, 0, 0)], onda=c1, k=.4)
    due = gesto(a, 9.2, [(1.0, dict(tes=(-8, 0, 6), bus=(-14, 0, 4), bacr=(-4, 0, 6), ml=(.16, -.32, 1.40), dl=(-.85, -.1, .45), nl=(-.4, -.1, .9), gol=(1, .3, -.4), sl=.1, X=MB)), (2.2, dict(tes=(-8, 5, 4), bus=(-14, 0, 4), bacr=(-4, 0, 6), ml=(.16, -.32, 1.44), dl=(-.85, -.1, .45), nl=(-.9, -.2, .3), gol=(1, .3, -.4))), (3.4, dict(tes=(-8, -5, 8), bus=(-14, 0, 6), bacr=(-4, 0, 6), ml=(.16, -.32, 1.42), dl=(-.85, -.1, .45), nl=(.1, -.1, 1), gol=(1, .3, -.4), sl=.1, X=MB)), (4.6, dict(tes=(-2, 4, -4), bus=(-12, 0, -4), bacr=(-4, 0, 2), ml=(.11, -.34, 1.00), nl=(-.2, -.25, .95), sl=0., md=(-.06, -.26, 1.56), dd=(.88, -.1, .30), nd=(0, .3, -1), gor=(-1, -.1, -.2), sd=.12)), (5.5, dict(tes=(-2, -5, 6), bus=(-12, 0, 2), bacr=(-4, 0, 2), md=(-.22, -.27, 1.58), dd=(.85, -.15, .32), nd=(0, .3, -1), gor=(-1, -.1, -.2), sd=.12)), (6.8, dict(tes=(-6, 0, 26), bus=(-12, 0, 8), bacr=(-3, 0, 2), sd=0., X=MB)), (7.9, dict(tes=(-4, 0, 10), bus=(-4, 0, 4), X=MB))], [(.5, 1.0, 'r', .02, -.16, -4), (7.0, 7.5, 'r', 0, 0, 0)], k=.4)
    return dict(opera1=uno, opera2=due)
# ------------------------------------------------------------------ chi gira per il Borgo
def camminata(a, T, S, st=.62, alza=.075, dondola=1., largo=.80, mani=None, lunga=False):
    """Un passo intero (sinistro e destro) in T secondi. S = strada che il piede fa appoggiato: con il corpo fermo il piede va indietro sempre alla stessa velocità, S / (st·T), e il gioco sposta la persona proprio a quella: così non scivola.
    mani(p, w, su): mette le braccia; w = fase (2 pi greco a giro), su = quanto il bacino è alto."""
    b = a.b; v = S / (st * T); xl, xr = b['pl'][0] * largo, b['pr'][0] * largo
    def piede(u):
        u %= 1.
        if u < st: q = u / st; tallone = -15 * (1 - liscio(0, .16, q)); punta = 30 * liscio(.66, 1, q) ** 1.4; return -S / 2 + S * q, .0, tallone + punta
        q = (u - st) / (1 - st); d = v * T * (1 - st); y = (2*q**3 - 3*q**2 + 1) * S / 2 + (q**3 - 2*q**2 + q) * d * .75 + (-2*q**3 + 3*q**2) * -S / 2 + (q**3 - q**2) * d * .55; return y, alza * math.sin(math.pi * q ** .8) ** 1.3, 30 * (1 - q) ** 2.2 + 16 * math.sin(math.pi * min(1, q * 1.5)) * (q < .667) - 15 * q ** 3
    def f(t):
        u = (t / T) % 1; w = 2 * math.pi * u; yl, zl, al = piede(u); yr, zr, ar = piede(u + .5); c, s_ = math.cos(w), math.sin(w)      # u = 0: il tallone sinistro tocca terra
        app = math.sin(w + .15)      # sopra lo zero il peso è sulla sinistra
        p = dict(b); bas = S * S / 9 + .002; yl -= .105; yr -= .105      # il punto che si comanda è l'avampiede: così la caviglia passa sotto l'anca
        su = -bas * math.cos(2 * w - .35) * .55
        p.update(bac=np.array((.022 * app * dondola, -.012, su - bas - .008)), bacr=np.array((3.5, -2.6 * app * dondola, -6. * math.cos(w - .2))), bus=np.array((2.5 + .8 * math.cos(2 * w), 2.4 * app * dondola, 11. * math.cos(w - .35))), tes=np.array((1.5 + 1.2 * math.cos(2 * w + .5), 1. * app, 1.5 * math.cos(w - .2))), pl=(xl, yl, zl), pr=(xr, yr, zr), pla=(al, 7), pra=(ar, -7), res=.3, sl=.02 * math.cos(2 * w), sd=.02 * math.cos(2 * w))
        seg = (1., 1.)
        if mani: seg = mani(p, w, su - bas) or seg
        D, P = a.risolvi(p, seg); g = gonna(a, D, 1.3 if lunga else .8, lunga); r = math.sin(2 * w - .9); g['gonna_d'] = g['gonna_d'] + np.array((1.6 * r, 0, 0)); g['gonna_f'] = g['gonna_f'] + np.array((-1.2 * r, 0, 0)); return D, P, g
    return dict(durata=T, ciclo=True, f=f, fps=30, passo=v)
def braccio(p, lato, w, h, x=.27, y=-.02, z=.90, amp=.17):
    """Il braccio libero va opposto alla gamba del suo lato, con il gomito che si piega davanti."""
    c = -math.cos(w) if lato == 'l' else math.cos(w); av = c > 0; k = 'l' if lato == 'l' else 'd'; sg = 1 if lato == 'l' else -1
    p['m' + k] = np.array((sg * (x - .03 * max(c, 0)), y - amp * c, z + .11 * max(c, 0) ** 1.5 + .02 * max(-c, 0))) * h; p['d' + k] = (0, 0, 0); p['n' + k] = (0, 0, 0); p['c' + k] = (.38, .44, .50, .56, .3); p['go' + ('l' if lato == 'l' else 'r')] = (sg * .55, 1, -.1)
def in_giro(a):
    """Chi cammina: il viandante punta il bastone ogni due passi, la donna tiene il cesto al braccio e dondola l'altro, il garzone porta il secchio che pesa da una parte."""
    n = a.c.nome; h = a.c.sch['altezza'] / 1.75
    if n == 'passante_b':
        def m(p, w, su): braccio(p, 'd', w, h, .235, -.03, .86, .15); p['ml'] = np.array((.115, -.275, 1.085)) * h + np.array((0, .006 * math.cos(w), .010 * math.cos(2 * w - 1.)))
        return camminata(a, 1.04, .57 * h, .62, .055, 1., .72, m, True)
    if n == 'stalliere':
        def m(p, w, su):
            braccio(p, 'l', w, h, .29, -.04, .90, .19); p['md'] = np.array((-.335, -.035 + .045 * math.cos(w), .800)) * h + np.array((0, 0, .008 * math.cos(2 * w - 1.))); p['dd'] = norm(V(-.06, -.10 + .16 * math.cos(w - .5), -1)); p['bus'] = p['bus'] * np.array((1, .5, .8)) + np.array((0, 3.5, 0)); p['tes'] = p['tes'] + np.array((0, 1.5, 0)); p['sl'] = .05
        return camminata(a, 1.08, .74 * h, .61, .075, .9, .85, m)
    if n == 'guardia':      # la ronda: lancia dritta al fianco, passo lungo e regolare
        def m(p, w, su):
            braccio(p, 'l', w, h, .33, -.03, .93, .19); A = norm(V(-.03, -.10 + .035 * math.cos(w), 1)); nd = orto(V(1, -.25, 0), A); p['md'] = np.array((-.375, -.215 + .03 * math.cos(w), 1.225)) * h + np.array((0, 0, .010 * math.cos(2 * w - 1.))); p['nd'] = nd; p['dd'] = np.cross(nd, A); p['bacr'] = p['bacr'] * np.array((.4, 1, 1)); p['bus'] = p['bus'] * np.array((.2, 1, .8)); p['tes'] = p['tes'] * .7
        return camminata(a, 1.10, .80 * h, .61, .080, .85, .85, m)
    if n == 'passante_a':
        from vesti import presa
        o0 = presa(a.c, 'r')[0]; H = 1.09 * h; T, S, st = 2.24, .68 * h, .62; v = S / (st * T / 2)
        def m(p, w, su): p['ml'] = np.array(a.b['ml'], float) + np.array((0, 0, .008 * math.cos(2 * w)))
        c1 = camminata(a, T / 2, S, st, .072, 1.05, .85, m)
        def f(t):      # il bastone tocca terra un passo sì e uno no: mentre tocca, la punta sta ferma sul terreno
            u = (t / T + .04) % 1; tocca = .52; cor = v * T * tocca
            if u < tocca: q = u / tocca; y, z = -cor * .50 + cor * q - .20, 0.
            else: q = (u - tocca) / (1 - tocca); y, z = cor * .50 - cor * liscia01(q) - .20, .10 * math.sin(math.pi * q)
            punta = V(-.43 * h, y, z); mano_ = V(-.40 * h, -.245 * h + (y + .20) * .42, H + z * .5 + .02 * math.sin(math.pi * q)); A = norm(mano_ - punta); O = punta + A * H; g = c1['f']; p = {}
            def m2(p, w, su):
                m(p, w, su); nd = orto(V(1, -.1, 0), A); p['nd'] = nd; p['dd'] = np.cross(nd, A); q_ = a.porta({**p, 'md': np.array(a.b['md'], float)}, 'r', o0, O, (1, 0), 4); p.update(q_); return (1., 0.)
            return camminata(a, T / 2, S, st, .072, 1.05, .85, m2)['f'](t)
        return dict(durata=T, ciclo=True, f=f, fps=30, passo=v)
    return None
CHI = dict(mercante_armi='armaiolo', passante_a='viandante', passante_b='passante')
def tutte(a):
    m = dict(globals()[CHI.get(a.c.nome, a.c.nome)](a)); g = in_giro(a); return {**m, **({'cammina': g} if g else {})}
