"""I tre gesti che si devono capire anche senza leggere niente: mangia (il muso sta davvero sul cibo), carezza (va incontro alla mano del padrone), dorme (acciambellato, la pancia che respira).
Valgono per tutte le specie: qui si cerca da soli quanto piegarsi, provando sulla pelle vera del modello finito, così il muso tocca il cibo e niente entra nel terreno.
Uso: python gesti.py <cartella di lavoro> <specie> <stadio>     prima: node scheletri.mjs <cartella>     dopo: node gesti.mjs <cartella>"""
import sys, os, json
lav, sp, st = sys.argv[1], sys.argv[2], sys.argv[3]; qui = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, qui); sys.argv = [f'{qui}/{sp}.py', lav, st, 'zitto']
import importlib, numpy as np, moti
from scipy.optimize import minimize
M = importlib.import_module('quattrozampe' if sp in ('volpe', 'lupacchiotto', 'lince', 'leoncino') else sp); SK, CAR = M.SK, M.CAR
if hasattr(M, 'SG'): CAR.setdefault('asse', float(np.arctan2(M.SG[0], M.SG[2])))
D = moti.mosse(SK, CAR); getattr(M, 'mosse', lambda *_: None)(D, SK, CAR); D0 = dict(D)
ar, S, TA, sin, cos, onda, batte = moti.arco, moti.S, moti.TAU, np.sin, np.cos, moti.onda, moti.batte; HH = CAR['h']; UCC = sp in ('gufetto', 'gazza'); BASSI = sp in ('riccio', 'tartaruga', 'lucertola')
pelle = json.load(open(f'{lav}/{sp}_{st}.pelle.json')); nomi = pelle['nomi']; assert nomi == [o[0] for o in SK.ossa], 'ossa diverse dal modello finito'
VV, JJ, WW = (np.array(pelle[k]) for k in 'VJW'); PAD = [nomi.index(p) if p else -1 for _, p, _ in SK.ossa]; RP = np.array(pelle['pos']); pre = [nomi[i].split('_')[0] for i in JJ[np.arange(len(JJ)), WW.argmax(1)]]
di = lambda *q: np.array([x in q for x in pre]); TESTA, ZAMPE, CODA = di('testa', 'muso', 'naso', 'mascella', 'guancia', 'orecchio', 'punta', 'lingua'), di('mano', 'piede', 'avambraccio', 'stinco', 'braccio', 'coscia'), di('coda1', 'coda2', 'coda3', 'coda4', 'fiamma3'); MUSO = di('testa', 'muso', 'naso', 'mascella')
PUNTA = np.where(MUSO)[0]; PUNTA = PUNTA[np.argsort(-VV[PUNTA, 2] + .3 * np.abs(VV[PUNTA, 0]))[:12]]; TRONCO = ~TESTA & ~ZAMPE & ~CODA & ~di('ala1', 'ala2', 'ala3', 'cosa')

def rot(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def posa(f, x=0., s=0.): P = moti.Posa(SK, CAR); P.avanza = 0.; P.grande = 1.; f(P, x, s); P.gambe(); return P
def pelle_in(P, quali=None):
    """Dove finisce ogni punto della pelle in questa posa."""
    A, B = [], []
    for i, n in enumerate(nomi):
        L = rot(moti.quat(*P.R.get(n, np.zeros(3)))) * P.C.get(n, np.ones(3))[None]; t = RP[i] - (RP[PAD[i]] if PAD[i] >= 0 else 0) + P.T.get(n, np.zeros(3)) + (V0(0, 0, P.avanza) if n == 'corpo' else 0)
        if PAD[i] >= 0: t = A[PAD[i]] @ t + B[PAD[i]]; L = A[PAD[i]] @ L
        A.append(L); B.append(t)
    A, B = np.array(A), np.array(B); v, j, w = (VV, JJ, WW) if quali is None else (VV[quali], JJ[quali], WW[quali]); return (w[..., None] * (np.einsum('nkab,nkb->nka', A[j], v[:, None] - RP[j]) + B[j])).sum(1)
V0 = lambda *a: np.array(a, float)
def cerca(f, costo, x0, lim): r = minimize(lambda q: costo(q, posa(lambda P, x, s: f(P, q))), x0, method='Powell', bounds=lim, options=dict(maxiter=60, xtol=2e-3, ftol=1e-5)); return r.x
sotto = lambda y, m=.002: float(np.square(np.minimum(y - m, 0) * 100).mean() * 40 + max(0, m - y.min()) * 60)

# ------------------------------------------------------------------ mangia: si china, prende tre morsi col muso nel cibo, alza la testa e mastica guardandosi attorno
COLLI = [c for c in ('collo', 'collo2') if c in SK.ix]; ALTO_CIBO = .016 + .05 * HH; F_T = np.where(TESTA)[0]; F_B = np.where(TRONCO & ~di('lume'))[0][::3]
def chino(P, q, a=1.):
    b, giu, n, h, av = q; P.r('corpo', b * a).t('corpo', 0, -giu * HH * a, av * HH * a); [P.r(c, n / len(COLLI) * a) for c in COLLI]; P.r('testa', h * a)
    P.r('lume', -.9 * b * a, 0, 0).t('lume', 0, 0, -.42 * HH * b * a)      # la lanternina pende dritta e si appoggia al petto
    if UCC: P.piede('ps', .02 * HH * a, 0).piede('pd', .02 * HH * a, 0)
    else: P.piede('as', .16 * HH * a, 0).piede('ad', -.02 * HH * a, 0)
def costo_chino(q, P):
    t = pelle_in(P, F_T); p = pelle_in(P, PUNTA).mean(0); y = pelle_in(P, F_B)[:, 1]; b, giu, n, h, av = q; g = b + n + h; return ((p[1] - ALTO_CIBO) / .006) ** 2 + 3 * (g - (1.15 if UCC else .95)) ** 2 + sotto(t[:, 1], .004) + sotto(y, .01) + .5 * b * b + 1.2 * giu * giu + .35 * n * n + .8 * h * h + 2 * av * av
Q = cerca(chino, costo_chino, [.25, .15, .2 if COLLI else 0., .35, .1], [(0, .92 if UCC else .55), (0, .45), (0, .9 if COLLI else 0.001), (-.2, 1.25 if UCC else 1.1), (0, .5)]); CIBO = float(pelle_in(posa(lambda P, x, s: chino(P, Q)), PUNTA)[:, 2].mean())
def mangia(P, x, s):
    su = ar(x, .55, .63, .80, .90); str_ = ar(x, .10, .13, .15, .20) + ar(x, .28, .31, .33, .38) + ar(x, .45, .48, .50, .55); a = 1 - .78 * su - .15 * str_; chino(P, Q, a); m = abs(onda(x, 9)); lato = .32 * su * sin(TA * (x - .55) * 2.2)
    P.r('testa', -.10 * su, lato, .10 * onda(x, 3) * (1 - su) + .16 * str_).r('mascella', .06 + .26 * m * (1 - .4 * su) * (1 - str_)).c('guancia', 1 + .09 * m); P.r('corpo', 0, .03 * onda(x, 2), 0); moti.respiro(P, x * 3, .6); P.occhi(.45 * (1 - su) + .55 * batte(s, 2.75)); P.r('orecchio', .10 * onda(x, 6) - .12 * su); [P.r(f'coda{i}', -.05, .26 * CAR.get('coda', 1.) * sin(TA * 6 * x - i * .7) * (.5 + .22 * i)) for i in range(1, 5)]
    if sp == 'gazza': P.c('cosa', .03)
    if sp == 'lucertola': fiamma(P, x, .8)
    if sp == 'draghetto': ali_carta(P, -.05 + .05 * onda(x, 2), .6)
def fiamma(P, x, k): [P.c(f'fiamma{i + 1}', 1, k * (1 + .12 * sin(TA * g * x + i * 1.3) + .06 * sin(TA * (2 * g + 1) * x)), 1) for i, g in enumerate((14, 17, 19, 16))]
def ali_carta(P, su, chiusa): P.r('ala1', .55 * chiusa, -.35 * chiusa, su - .55 * chiusa).r('ala2', .20 * chiusa, -.20 * chiusa, .8 * su - .35 * chiusa).c('ala1', 1 - .25 * chiusa, 1 - .15 * chiusa, 1)
D['mangia'] = (4.0, 1, mangia)

# ------------------------------------------------------------------ carezza: si alza con le zampe davanti sulla gamba del padrone, muso in su, occhi chiusi, e strofina la testa
def carezza(P, x, s):
    a = ar(x, .03, .16, .86, .97); b = ar(x, .14, .24, .78, .88); r = sin(TA * 3.0 * (x - .2)) * b; car = CAR.get('coda', 1.)
    if UCC:                                                                            # si allunga tutto verso la mano, ali socchiuse che tremano, la testa piegata di lato
        P.t('corpo', .05 * HH * r, .16 * HH * a, .10 * HH * a).r('corpo', -.20 * a, 0, .10 * r).c('torace', 1 + .05 * b, 1 + .07 * b, 1 + .05 * b); P.r('testa', -.42 * a, .28 * r, .52 * b + .16 * r).t('testa', 0, .10 * HH * a, .06 * HH * a); f = getattr(M, 'ali', None) or CAR.get('ali'); t = .10 * onda(x, 15) * b
        if CAR.get('ali'): CAR['ali'](P, .34 * b, t)
        else: P.r('ala1', .10 * b, -.12 * b, .62 * b + t).r('ala2', 0, -.10 * b, .10 * b + t).r('ala3', 0, -.10 * b, .05 * b + t).c('ala1', 1, 1 + .14 * b, 1 + .24 * b)
        P.r('orecchio', .10 * b, 0, -.30 * b).r('coda1', .25 * a, .20 * onda(x, 8) * b)
    elif BASSI:                                                                        # chi ha le zampe corte: petto in alto, collo lungo, spinge il muso contro la mano
        k = dict(riccio=.60, tartaruga=.30, lucertola=.42)[sp]; P.r('corpo', -k * a, .05 * r, 0).t('corpo', 0, HH * (.30 if sp != 'tartaruga' else .16) * a, .10 * HH * a); [P.r(c, -.30 * a) for c in COLLI]; P.r('testa', (.05 if sp == 'riccio' else -.12) * a, .26 * r, .30 * b + .18 * r)
        if sp == 'tartaruga': P.t('collo', 0, .10 * HH * a, .16 * HH * a).t('testa', 0, .10 * HH * a, .10 * HH * a)
        P.piede('as', .10 * HH * a, (.42 * HH + .10 * HH * r) * a if sp == 'riccio' else 0., .5 * a).piede('ad', .10 * HH * a, (.42 * HH - .10 * HH * r) * a if sp == 'riccio' else 0., .5 * a); P.r('cosa', 0, 0, .12 * r); [P.r(f'coda{i}', .06 * a, .30 * sin(TA * 7 * x - i * .7) * a * (.4 + .2 * i)) for i in range(1, 5)]
        if sp == 'lucertola': fiamma(P, x, 1 + .35 * b)
    else:
        P.r('corpo', -.98 * a, 0, .05 * r).t('corpo', 0, .44 * HH * a - .10 * HH * ar(x, .0, .05, .06, .12), -.14 * HH * a).r('torace', .06 * a, .10 * r); [P.r(c, .06 * a / len(COLLI), .10 * r) for c in COLLI]; P.r('testa', .42 * a, .26 * r, .30 * b + .20 * r)
        if a > .02:
            P.libere |= {'as', 'ad'}
            for o, v in (('_s', r), ('_d', -r)): P.r('braccio' + o, (-.42 + .10 * v) * a).r('avambraccio' + o, (-.30 - .12 * v) * a).r('mano' + o, .75 * a)
        P.piede('ps', .03 * a, 0, 0).piede('pd', .03 * a, 0, 0); P.r('coda1', .55 * car * a); [P.r(f'coda{i}', 0, .55 * car * sin(TA * 8 * x - i * .7) * a * (.4 + .2 * i)) for i in range(1, 5)]
        if sp == 'draghetto': ali_carta(P, .45 * b + .12 * onda(x, 10) * b, .25)
        P.r('orecchio', -.42 * CAR.get('orecchie', 1.) * b, 0, -.18 * b)
    P.r('mascella', .10 * b); P.occhi(ar(x, .20, .27, .74, .82) + batte(s, 3.2)); moti.respiro(P, x * 3)
if 'coda1' in SK.ix and not UCC:                                                        # la coda si appoggia sull'erba, non ci entra
    F_Q = np.where(CODA)[0]; CQ = cerca(lambda P, q: (carezza(P, .42, 1.5), P.r('coda1', q[0])), lambda q, P: sotto(pelle_in(P, F_Q)[:, 1], .006) + .15 * q[0] ** 2, [.0], [(-.9, .9)])[0]; carezza_ = carezza
    def carezza(P, x, s): carezza_(P, x, s); P.r('coda1', CQ * ar(x, .03, .16, .86, .97))
D['carezza'] = (3.6, 0, carezza)

# ------------------------------------------------------------------ dorme: pancia a terra, la testa posata, la coda attorno; si cerca quanto scendere e quanto piegare il collo
if not UCC and sp != 'tartaruga':
    CU = dict(riccio=.30, lucertola=.95, draghetto=1.0).get(sp, 1.); co = CAR.get('coda', 1.)
    def cuccia(P, q, a=0.):
        giu, n, h = q; P.t('corpo', 0, -giu * HH + .010 * HH * a, 0).r('corpo', .02, 0, .08 * CU); P.r('bacino', -.12 * CU, -.68 * CU).r('torace', .10 * CU, .60 * CU); [P.r(c, n / len(COLLI), .50 * CU / len(COLLI)) for c in COLLI]; P.r('testa', h, .45 * CU, .12 * CU); P.c('torace', 1 + .035 * a, 1 + .075 * a, 1 + .015 * a).c('bacino', 1 + .02 * a, 1 + .035 * a, 1); P.r('orecchio', -.35 * CAR.get('orecchie', 1.))
        for i in range(1, 5): P.r(f'coda{i}', 0 if i > 1 else .06, (-.95 if i < 3 else -.62) * (CU if sp != 'riccio' else .3), 0)
        for z in ('as', 'ad'): P.piede(z, .30 * HH, .03 * HH, 0.)
        for z in ('ps', 'pd'): P.piede(z, .34 * HH, .02 * HH, 0.)
        if sp == 'draghetto': ali_carta(P, -.25 + .03 * a, .9)
    F_C = np.where(CODA)[0][::2]
    def costo_cuccia(q, P): giu, n, h = q; t, b = pelle_in(P, F_T)[:, 1], pelle_in(P, F_B)[:, 1]; return ((b.min() - .001) / .006) ** 2 + ((t.min() - .002) / .006) ** 2 + sotto(t) + .4 * n * n + .6 * h * h
    K = cerca(cuccia, costo_cuccia, [.55, .3 if COLLI else 0., .3], [(.2, 1.0), (-.2, 1.2 if COLLI else 0.), (-.3, 1.2)] if COLLI else [(.2, 1.), (0, 1e-3), (-.4, 1.2)])
    def coda_giu(q, P): t = pelle_in(P, F_C)[:, 1]; return ((t.min() - .002) / .004) ** 2 + sotto(t) + .2 * q[0] ** 2
    CG = cerca(lambda P, q: (cuccia(P, K), P.r('coda1', q[0])), coda_giu, [0.], [(-1.2, 1.2)])[0] if CODA.any() and 'coda2' in SK.ix else 0.
    def dorme(P, x, s):
        cuccia(P, K, sin(TA * x)); P.r('coda1', CG); P.occhi(1.); P.r('orecchio_s', 0, 0, -.35 * ar(x, .60, .62, .63, .68)).r('naso', .05 * onda(x, 2))
        if 'coda4' in SK.ix: P.r('coda4', 0, .12 * ar(x, .30, .36, .40, .48))
        if sp == 'lucertola': fiamma(P, x, .45)
        if sp == 'lupacchiotto': P.r('punta_d', 1.25, 0, .30)
    D['dorme'] = (4.2, 1, dorme)
elif UCC:
    vecchio = D0['dorme'][2]; F_A = np.where(di('ala1', 'ala2', 'ala3', 'coda1', 'coda2'))[0]
    AL = cerca(lambda P, q: (vecchio(P, 0., 0.), P.r('ala1', q[0]).r('coda1', q[1])), lambda q, P: sotto(pelle_in(P, F_A)[:, 1], -.002) + .3 * q[0] ** 2 + .3 * q[1] ** 2, [.1, .1], [(-.2, .8), (-.2, .8)])      # punte delle ali e coda sopra l'erba, non dentro
    def dorme(P, x, s): vecchio(P, x, s); P.r('ala1', AL[0]).r('coda1', AL[1]); a = sin(TA * x); P.c('torace', 1 + .03 * a, 1 + .035 * a, 1 + .03 * a).t('corpo', 0, .012 * HH * a, 0)
    D['dorme'] = (4.2, 1, dorme)
else:                                                                                  # la tartaruga: mezza dentro il guscio, la pancia posata e non affondata
    F_G = np.where(TRONCO)[0][::2]; vecchio = D0['dorme'][2]; GIU = cerca(lambda P, q: (vecchio(P, 0., 0.), P.t('corpo', 0, q[0] * HH, 0)), lambda q, P: (pelle_in(P, F_G)[:, 1].min() / .004) ** 2, [.3], [(-.2, .9)])[0]
    def dorme(P, x, s): vecchio(P, x, s); a = sin(TA * x); P.t('corpo', 0, GIU * HH + .012 * HH * a, 0).r('testa', .04 * a)
    D['dorme'] = (4.4, 1, dorme)
if sp == 'lupacchiotto':
    for n in ('mangia', 'carezza'): d, c, f = D[n]; D[n] = (d, c, (lambda f: lambda P, x, s: (f(P, x, s), P.r('punta_d', 1.25, 0, .30)))(f))

nuove = {n: D[n] for n in ('mangia', 'carezza', 'dorme')}; moti.mosse = lambda *_: dict(nuove); R = moti.cuoci(SK, CAR, None, 15); basso = {}
for n, (d, c, f) in nuove.items(): basso[n] = round(min(float(pelle_in(posa(f, x, x * d), slice(None, None, 3))[:, 1].min()) for x in np.linspace(0, .98, 12)) * 1000, 1)
rip = {o: x - (SK.p[p] if p else 0) for o, p, x in SK.ossa}
json.dump(dict(cibo=round(CIBO, 4), mosse={n: dict(t=t.tolist(), r={o: Q_[:, i].tolist() for i, o in enumerate(nomi) if np.abs(Q_[:, i] - [0, 0, 0, 1]).max() > 1e-3}, t_={o: (v + rip[o]).tolist() for o, v in T.items() if np.abs(v).max() > 1e-6}, s={o: v.tolist() for o, v in C.items() if np.abs(v - 1).max() > 1e-6}) for n, (t, Q_, T, C) in R.items()}), open(f'{lav}/{sp}_{st}.gesti.json', 'w'))
if os.environ.get('BOZZA'):                                                            # disegno veloce di controllo, senza Blender: nove momenti, di fianco e di tre quarti
    from PIL import Image, ImageDraw
    F_ = np.array(pelle['F']).reshape(-1, 3); L = 190; im = Image.new('RGB', (L * 9, L * 4), '#7d8a74'); dr = ImageDraw.Draw(im); g = float(VV[:, 1].max()) * 1.9; parti_ = np.array([(205, 150, 90) if t else (150, 165, 200) if z else (120, 170, 120) if c else (170, 170, 170) for t, z, c in zip(TESTA, ZAMPE, CODA)])[F_[:, 0]]
    momenti = [('mangia', .02), ('mangia', .13), ('mangia', .72), ('carezza', .1), ('carezza', .3), ('carezza', .5), ('dorme', .25), ('dorme', .75), ('dorme', .4)]
    for i, (n, x) in enumerate(momenti):
        v = pelle_in(posa(nuove[n][2], x, x * nuove[n][0]))
        for rg, (yaw, pit) in enumerate(((np.pi / 2, .05), (.65, .30), (-.2, .35), (0., 1.3))):
            c, s_ = cos(yaw), sin(yaw); a = np.stack([v[:, 0] * c - v[:, 2] * s_, v[:, 1], v[:, 0] * s_ + v[:, 2] * c], 1); a = np.stack([a[:, 0], a[:, 1] * cos(pit) - a[:, 2] * sin(pit), a[:, 1] * sin(pit) + a[:, 2] * cos(pit)], 1); q = a[F_]; nn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9; lu = np.clip(nn @ np.array([.4, .75, .5]), 0, 1) * .75 + .3; px = np.stack([L * (.5 + q[..., 0] / g) + i * L, L * (.72 - q[..., 1] / g) + rg * L], -1); ok = nn[:, 2] > 0
            if pit < .1: dr.line([(i * L, L * .72 + rg * L), ((i + 1) * L, L * .72 + rg * L)], fill='#334433')
            for k in np.argsort(q[:, :, 2].mean(1)):
                if ok[k]: dr.polygon([tuple(z) for z in px[k]], fill=tuple(int(min(255, z * lu[k])) for z in parti_[k]))
    im.save(f'{lav}/{sp}_{st}.png')
print(sp, st, 'chino', np.round(Q, 2), 'cibo a', round(CIBO, 3), 'punto più basso in mm', basso)
