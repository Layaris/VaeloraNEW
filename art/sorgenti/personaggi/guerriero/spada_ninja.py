"""Le mosse del Ninja con la spada. Il corpo, i passi, le frenate e i colpi subiti sono quelli dei pugnali (pugnali.py): si riconosce che è lui. Cambia tutto quello che fa la lama.
Una mano sola: la destra porta la spada, la sinistra è vuota, aperta davanti al petto, e fa da contrappeso. In guardia la lama sta alta dietro la spalla e la mano vuota misura la distanza.
Più lenta e più larga dei pugnali: ogni colpo disegna mezzo cerchio e si porta dietro tutto il corpo. I cinque colpi: dal fodero taglia piatto; su un piede solo, lama in cielo, poi cade; falciata bassa che diventa un giro intero; dal terreno al cielo; salto con la ruota e affondo tenuto."""
import math
import numpy as np
import movimenti as mv
import pugnali_base as pu
from movimenti import V, T, Passo, Mossa, con, norm
from pugnali import P, posa, _gz
from spada import carica
from pugnali_avanti import posa as distesa      # la stessa, ma sceglie anche da che parte sta il gomito
ELSA, LAMA, COPPIA, VUOTA = .0, 0., -1, True
# secondi disegnati; in gioco si stringono o allungano sull'intervallo vero, 1 / 1,8 = 0,556 s (dati/classi.json). L'istante forte resta 0,40
RITMI = dict(attacco1=(.50, .40), attacco2=(.50, .40), attacco3=(.60, .40), attacco4=(.56, .40), attacco5=(.80, .40))
FERMO = dict(pu.FERMO, md=(-.330, .02, -.555), lama=(-.30, -.62, -.60), gor=(-.35, 1, 0), ml=(.235, -.20, -.44), pugno=.45)
# Rifatta il 29/12/2026: prima il braccio della spada era teso all'infuori, alzato come una bandiera. Adesso la mano sta raccolta accanto alla guancia, gomito piegato e largo, e la punta guarda già il nemico;
# la mano vuota davanti ha il gomito morbido e misura la distanza
GUARDIA = dict(pu.GUARDIA, bac=(-.01, -.01, -.205), bacr=(7, 0, -38), tes=(2, 0, 0), pugno=.30, tr=10, tl=0, **posa(pet=(14, 1, -50), r=(-.55, -.42, .62, .50), rb=(0, 0, 1), l=(.10, -.92, -.38, .74), lb=(.8, 0, -.55)) | dict(lama=tuple(norm(V(.10, -.97, -.06))), lamas=tuple(norm(V(-.30, -.82, .48)))), gor=(-.85, .45, -.10), gol=(.80, .30, -.50))
PG = dict(l=(.12, -.41, 2), r=(-.15, .33, -56))
BR = ('md', 'ml', 'lama', 'lamas'); ARRIVA = (.108, .965); CODA = .42
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
R = lambda a, *v: tuple(mv.rz(math.radians(a)) @ V(*v))
def cammina(f):
    g0 = pu_cammina(f)
    def g(p, u, t): g0(p, u, t); d = math.cos(2 * math.pi * u - 1.0); p['lama'] = norm(V(-.34, -.62 + .10 * d, -.56 - .05 * d)); p['pugno'] = V(.5)
    return g
def corre(f):
    """Corsa bassa: la spada guarda avanti dal fianco, più bassa di quella del Guerriero (docs/39, 27/12/2026); il gomito pompa, il polso arriva tardi e la punta sussulta a ogni appoggio. La sinistra taglia l'aria."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.35); s2 = math.sin(2 * a - .9); k = mv.urto(u - .07, .12, .17); p['md'] = V(-.345 + .030 * max(q, 0.), -.120 - .170 * q, -.430 + .050 * q * q + .015 * s2); p['gor'] = V(-.45, 1., -.05); p['lama'] = mv.punta(44. - 7. * d, 8. + 8. * d - 8. * k) @ mv.eul(p['pet'] * V(1, 1, .7)); p['sr'] = V(-3 + 3 * s2 - 2.5 * k, 10 * q); p['pugno'] = V(.65)
    return g
def colpi(M):
    """I cinque colpi, rifatti il 26/12/2026 sullo studio al rallentatore di docs/39. Leggero e lungo: ogni colpo parte raccolto, passa per una posa alta o tutta girata e cade a gambe larghissime col braccio e la lama su una linea sola. La mano vuota vola sempre dalla parte opposta.
    1 la spada esce dal fianco sinistro come da un fodero e taglia piatta; 2 ginocchio alto, lama in cielo, e giù con tutto il corpo fino a mostrare la schiena; 3 falciata bassa di rovescio che lo porta in un giro intero; 4 dal terreno al cielo, staccandosi da terra; 5 salto con la lama che fa la ruota e affondo bassissimo: resta fermo.
    W è la strada già fatta dal bacino, che corre davanti allo spostamento del gioco; i piedi si scrivono rispetto al punto d'arrivo."""
    D = mv.SPOSTA; prima = None
    def m(n, pose, l, r, scia, fineg=0, passi=(), piu=(), **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n][0]; via = mv.passo_moto(*D[n], d, CODA); adv = lambda u: float(via[min(len(via) - 1, int(u * d * 240))]); gi = fineg; g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')}); g.update({x: R(gi, *GUARDIA[x]) for x in BR})
        carica(pose, n in ('attacco2', 'attacco3', 'attacco4'), n in ('attacco1', 'attacco2', 'attacco3'))
        for u, W, q in pose:
            if 'bac' in q: q['bac'] = (q['bac'][0], -W * s + q['bac'][1] + adv(u), q['bac'][2])
        F = lambda u0, u1, x, y, *z: Passo(u0, u1, x, y - s, *z)
        a, b = 1 + .10 / d, 1 + .38 / d; q = (a + b) / 2; piedi = dict(l=[mv.PG['l'], *[F(*i) for i in l], F(a, q + .02 / d, *PG['l'][:2], PG['l'][2] + gi, .05, .5)], r=[mv.PG['r'], *[F(*i) for i in r], F(q, b, *PG['r'][:2], PG['r'][2] + gi, .05, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *[P(u, **q) for u, W, q in pose], *piu, T(1 + CODA * .96 / d, **g)], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0090; x.giri = gi; x.tagli = dict(r=[scia])
        if prima is not None:      # i giri interi della mossa prima si tolgono
            g0 = getattr(prima, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
        M[n] = prima = x
    K = lambda u, W, **q: (u, W, q); L = dict(rk=.93); GO = dict(gor=(-.75, .45, -.45), gol=(.80, .30, -.50)); C = lambda a, *v: _gz(a, *v)
    # 1: dal fodero
    m('attacco1', [K(.10, .02, bac=(.0, -.01, -.28), bacr=(8, 0, -8), pet=(16, 0, 0), tes=(2, 0, -4), r=(-.10, -.80, .20, .84), rb=(.6, -.1, .9), rk=.10, l=(.50, -.60, -.55, .94), lb=(.75, .0, -.6), **GO), K(.18, .06, bac=(.02, -.02, -.36), bacr=(14, 0, 26), pet=(32, 0, 58), tes=(2, 0, -8), r=(.70, .02, -.70, .88), rb=(-.1, .9, .3), rk=.40, l=(.70, .34, -.58, .97), lb=(.6, .0, -.75), gor=(-.6, -.2, -.7), tr=0),
        K(.28, .55, bac=(.01, -.14, -.30), bacr=(14, 0, 8), pet=(26, 0, 32), tes=(2, 0, -2), r=(.62, -.62, -.44, .97), rb=(.4, .8, .2), rk=.88, l=(.74, .56, -.26, 1.), lb=(.5, .15, -.8), tr=16),
        K(.40, 1., bac=(.0, -.30, -.31), bacr=(14, 0, -6), pet=(21, 0, -10), tes=(2, 0, 0), r=(-.08, -.99, -.02, 1.), rb=(.9, -.2, .15), **L, l=(.76, .62, .12, 1.), lb=(.4, .4, -.8), **GO, sr=(2, 14), tr=36),
        K(.53, 1., bac=(-.02, -.27, -.29), bacr=(9, 0, -26), pet=(12, -3, -46), tes=(2, 0, 2), r=(-.92, -.36, .14, 1.), rb=(.2, -.9, .3), **L, l=(.90, -.40, -.10, 1.), lb=(.5, .0, -.8), sr=(4, 6), tr=26),
        K(.74, 1., bac=(-.03, -.20, -.30), bacr=(3, 0, -42), pet=(0, -5, -74), tes=(0, 0, 6), r=(-.84, .38, .40, 1.), rb=(-.2, .4, .9), **L, l=(.28, -.95, -.08, 1.), lb=(.8, .0, -.6), sr=(8, -4), sl=(2, 6), tr=12),
        K(1, 1., bac=(-.03, -.17, -.33), bacr=(4, 0, -46), pet=(3, -4, -82), tes=(0, 0, 6), r=(-.66, .68, .32, 1.), rb=(-.2, .4, .9), **L, l=(.14, -.98, -.12, 1.), lb=(.8, .0, -.6), sr=(6, -6), tr=8)],
        [(.15, .375, .15, -.80, 2, .09, 1.)], [(.22, .44, -.17, .36, -56, .05, .6)], (.22, .62), passi=(.36,))
    # 2: su un piede solo, tutto disteso, poi cade
    m('attacco2', [K(.17, .22, bac=(-.01, -.10, -.06), bacr=(-4, 0, -34), pet=(-16, 0, -54), tes=(-4, 0, 2), r=(-.34, .26, .90, 1.), rb=(-.1, .8, .4), rk=.88, l=(.30, -.86, .42, 1.), lb=(.8, .1, -.5), gor=(-.9, .1, .1), gol=(.8, .3, -.4), sr=(20, -2), tr=26),
        K(.29, .62, bac=(.0, -.16, -.05), bacr=(2, 0, -12), pet=(-4, 0, -20), tes=(-2, 0, 0), r=(-.18, -.14, .97, 1.), rb=(.0, .7, .6), rk=.88, l=(.74, -.60, .30, 1.), lb=(.6, .1, -.7), sr=(22, 4), tr=30),
        K(.40, 1., bac=(.0, -.30, -.37), bacr=(23, 0, 14), pet=(42, 2, 26), tes=(4, 0, 2), r=(.04, -.91, -.40, 1.), rb=(.1, -.4, .8), **L, l=(.74, .48, .46, 1.), lb=(.4, .4, -.7), **GO, sr=(0, 14), sl=(6, -4), tr=38),
        K(.54, 1., bac=(.03, -.28, -.45), bacr=(23, 2, 34), pet=(44, 6, 62), tes=(4, 0, -4), r=(.60, -.64, -.48, 1.), rb=(.7, .3, .3), **L, l=(.34, .78, .52, 1.), lb=(.5, .5, -.6), tr=34),
        K(.76, 1., bac=(.04, -.22, -.46), bacr=(19, 0, 50), pet=(37, 6, 94), tes=(4, 0, -20), r=(.86, -.16, -.48, .97), rb=(.3, .9, .4), rk=.76, l=(-.02, .90, .44, 1.), lb=(.7, .3, -.6), gor=(-.5, -.3, -.8), tr=26),
        K(1, 1., bac=(.04, -.18, -.46), bacr=(18, 0, 54), pet=(35, 4, 102), tes=(4, 0, -26), r=(.82, .14, -.55, .92), rb=(.2, .9, .4), rk=.55, l=(-.10, .93, .36, 1.), lb=(.8, .2, -.6), tr=20)],
        [(.06, .385, .15, -.82, 4, .26, .9)], [(.15, .35, -.17, .36, -54, .05, .6)], (.24, .64), passi=(.38,))
    # 3: di schiena, raso; la falciata non si ferma: gira tutto su sé stesso a braccia aperte e si riapre larghissimo
    m('attacco3', [K(.14, .10, bac=(.03, -.12, -.50), bacr=(20, 0, 58), pet=(38, 0, 108), tes=(2, 0, -26), r=(.76, .26, -.60, .92), rb=(.2, .9, .3), rk=.62, l=(-.16, .96, .20, 1.), lb=(.8, .2, -.6), gor=(-.5, -.3, -.8), gol=(.8, .3, -.4), tr=6),
        K(.28, .60, bac=(.02, -.16, -.43), bacr=(20, 0, 28), pet=(35, 0, 62), tes=(2, 0, -6), r=(.82, -.46, -.34, 1.), rb=(.3, .9, .1), rk=.90, l=(.24, .95, .16, 1.), lb=(.6, .4, -.7), tr=18),
        K(.40, 1., bac=(.0, -.28, -.43), bacr=(19, 0, -8), pet=(32, 0, -8), tes=(2, 0, 0), r=(-.12, -.95, -.30, 1.), rb=(.9, -.1, .1), **L, l=(.78, .60, .16, 1.), lb=(.4, .4, -.8), **GO, sr=(0, 12), tr=30),
        K(.50, 1., bac=(-.02, -.24, -.41), bacr=(15, 0, -56), pet=(26, 0, -72), tes=(2, 0, -30), r=C(-72, -.90, -.42, -.12, 1.), rb=(.0, .1, 1), **L, l=C(-72, .92, .10, .30, 1.), lb=(.3, .5, -.7), tr=0),
        K(.66, 1., bac=(-.02, -.22, -.34), bacr=(10, 0, -166), pet=(18, 0, -186), tes=(0, 0, -160), r=C(-186, -.96, -.25, -.05, 1.), rb=(0, 0, 1), **L, l=C(-186, .92, .0, .36, 1.), lb=C(-186, .5, .3, -.7, 0)[:3], tl=0, tr=0),
        K(.82, 1., bac=(.0, -.20, -.28), bacr=(4, 0, -284), pet=(8, 0, -300), tes=(0, 0, -300), r=C(-300, -.97, -.10, .10, 1.), rb=(0, 0, 1), **L, l=C(-300, .94, -.06, .32, 1.), lb=C(-300, .5, .4, -.6, 0)[:3]),
        K(1, 1., bac=(-.02, -.16, -.33), bacr=(6, 0, -396), pet=(8, -3, -424), tes=(2, 0, -356), r=C(-424, -.94, .10, .10, 1.), rb=(-.2, .3, .9), **L, l=C(-424, .92, -.38, -.05, 1.), lb=C(-424, .7, .0, -.7, 0)[:3], tr=6)],
        [(.13, .375, .15, -.76, 2, .10, 1.), (.70, .92, .15, -.76, -358, .06, .6)], [(.17, .41, -.17, .30, -54, .07, .8), (.46, .67, -.10, -.02, -196, .07, .8), (.80, 1.0, -.17, .38, -416, .06, .6)], (.24, .82), fineg=-360, passi=(.36, .92), piu=(T(.43, yl=0), T(.55, yl=-60), T(.70, yl=-170), T(.92, yl=0)))
    # 4: si schiaccia con la spada bassa dietro, poi le gambe lo lanciano: la lama sale e lui si stacca da terra
    m('attacco4', [K(.14, .06, bac=(-.02, -.10, -.47), bacr=(18, 0, -40), pet=(36, 0, -66), tes=(-2, 0, 4), r=(-.64, .68, -.34, 1.), rb=(-.3, .2, .6), rk=.93, l=(.22, -.93, -.28, 1.), lb=(.8, .0, -.6), **GO, tr=10),
        K(.28, .58, bac=(.0, -.16, -.38), bacr=(14, 0, -14), pet=(24, 0, -24), tes=(-2, 0, 2), r=(-.70, -.46, -.54, 1.), rb=(.0, -.4, .5), rk=.92, l=(.80, -.58, -.10, 1.), lb=(.5, .0, -.8), tr=22),
        K(.40, 1., bac=(.0, -.27, -.17), bacr=(2, 0, 10), pet=(-2, 0, 16), tes=(-4, 0, 0), r=(-.06, -.93, .34, 1.), rb=(.0, .3, 1), **L, l=(.80, .50, -.32, 1.), lb=(.4, .3, -.8), sr=(10, 10), tl=10, tr=40),
        K(.53, 1., bac=(.0, -.22, .10), bacr=(-8, 0, 20), pet=(-20, 0, 30), tes=(-10, 0, 0), r=(.06, -.22, .97, 1.), rb=(.0, .6, .5), rk=.90, l=(.66, .40, -.62, 1.), lb=(.4, .3, -.8), gor=(-.9, .0, .2), sr=(24, 0), zl=.15, zr=.24, tl=44, tr=50),
        K(.72, 1., bac=(.01, -.18, -.22), bacr=(0, 0, 24), pet=(-10, 2, 40), tes=(-6, 0, 0), r=(.02, .24, .97, 1.), rb=(.0, .8, .3), rk=.88, l=(.66, .62, -.42, 1.), lb=(.4, .3, -.8), sr=(20, 0), zl=0, zr=0, tl=0, tr=16),
        K(1, 1., bac=(.01, -.15, -.31), bacr=(4, 0, 22), pet=(-2, 2, 36), tes=(-2, 0, 0), r=(-.16, .42, .89, 1.), rb=(-.1, .8, .3), rk=.88, l=(.66, .66, -.34, 1.), lb=(.4, .3, -.8), gor=(-.9, .1, .1), sr=(16, 0), tr=10)],
        [(.13, .375, .15, -.74, 4, .10, 1.)], [(.17, .40, -.17, .32, -52, .05, .6)], (.24, .60), passi=(.36, .68))
    # 5: la lama fa la ruota dietro la schiena mentre salta, e tutto cade nella posa più bassa: braccio e spada una linea sola verso terra, l'altra mano in cielo. Resta lì
    m('attacco5', [K(.085, .05, bac=(-.01, -.12, -.33), bacr=(8, 0, -8), pet=(8, 0, -20), r=(-.84, .28, .50, 1.), rb=(-.1, .3, .9), rk=.92, l=(.76, -.30, -.40, 1.), lb=(.5, .1, -.7), gor=(-.8, .3, -.1)), K(.165, .10, bac=(-.02, -.10, -.36), bacr=(14, 0, -36), pet=(26, 0, -64), tes=(2, 0, 4), r=(-.60, .76, -.24, 1.), rb=(-.2, .3, .6), rk=.93, l=(.26, -.94, -.20, 1.), lb=(.8, .0, -.6), gor=(-.75, .45, -.35), gol=(.80, .30, -.50), tr=10),
        K(.24, .42, bac=(-.01, -.14, .02), bacr=(-2, 0, -40), pet=(-12, -4, -72), tes=(-4, 0, 6), r=(-.74, .58, .36, 1.), rb=(-.2, .4, .8), rk=.92, gor=(-.85, .2, -.05), l=(.20, -.90, .40, 1.), lb=(.8, .1, -.5), sr=(12, -6), tr=44),
        K(.33, .75, bac=(.0, -.18, .12), bacr=(0, 0, -16), pet=(-16, 0, -28), tes=(-6, 0, 2), r=(-.24, .06, .97, 1.), rb=(.0, .8, .4), rk=.90, l=(.70, -.62, .34, 1.), lb=(.6, .1, -.6), gor=(-.9, .0, .2), sr=(24, 0), tr=50),
        K(.40, .97, bac=(.0, -.26, -.14), bacr=(16, 0, 4), pet=(24, 0, 6), tes=(-2, 0, 0), r=(-.10, -.92, .36, 1.), rb=(.0, .3, .9), **L, l=(.86, .20, .46, 1.), lb=(.4, .3, -.7), gor=(-.8, .3, -.3), sr=(6, 14), tr=46),
        K(.50, 1., bac=(.02, -.32, -.50), bacr=(26, 0, 18), pet=(50, 2, 34), tes=(-6, 0, 0), r=(.02, -.86, -.50, 1.), rb=(.1, -.4, .8), **L, l=(.50, .62, .62, 1.), lb=(.4, .5, -.6), sr=(0, 14), sl=(8, -4), tr=42),
        K(.66, 1., bac=(.02, -.32, -.52), bacr=(25, 0, 22), pet=(48, 2, 44), tes=(-10, 0, -4), r=(.08, -.88, -.46, 1.), rb=(.2, -.4, .8), **L, l=(.42, .64, .66, 1.), lb=(.4, .5, -.6), tr=40),
        K(1, 1., bac=(.02, -.31, -.51), bacr=(24, 0, 22), pet=(46, 2, 44), tes=(-12, 0, -4), r=(.08, -.89, -.45, 1.), rb=(.2, -.4, .8), **L, l=(.42, .66, .64, 1.), lb=(.4, .5, -.6), tr=40)],
        [(.10, .42, .15, -.84, 4, .30, .9)], [(.13, .43, -.18, .42, -54, .20, .8)], (.22, .56), passi=(.42,))
def ritocca(M):
    pu_ritocca(M); X = ('md', 'ml', 'lama', 'lamas', 'gor', 'gol')
    def arti(n, *pose):      # braccia nuove su un corpo che c'è già, dalla guardia alla guardia: (quando, mano della spada, mano vuota)
        m = M[n]; f = m.can['bac'][0][-1] / m.durata; L = [T(0, **{x: GUARDIA[x] for x in X})]
        for t, r, l, *b in pose:
            d = posa(pet=tuple(m._v('pet', np.array([t * m.durata]))[0]), r=r, rb=(-.1, .2, 1), rk=.60, l=l, lb=(.8, .0, -.5))
            if b: d['lama'] = tuple(norm(V(*b[0])))
            L.append(T(t, **{x: d[x] for x in X[:4]}))
        pu.braccia(m, [*L, T(f, **{x: GUARDIA[x] for x in X})])
    # dalla guardia nuova la spada è già in avanti: nella schivata resta raccolta al fianco con la punta sul nemico, nel salto sale accanto alla spalla (29/12)
    arti('schivata', (.24, (-.62, .30, -.30, .56), (.22, -.90, -.34, .92), (-.22, -.96, .10)), (.62, (-.60, .26, -.26, .56), (.24, -.90, -.34, .92), (-.20, -.96, .12)))
    arti('salto', (.12, (-.66, -.10, .16, .58), (.45, -.60, -.50, .80), (-.22, -.84, .48)), (.36, (-.74, .14, .52, .74), (.78, -.55, .10, .88), (-.34, -.50, .80)), (.66, (-.74, .10, .56, .74), (.76, -.52, .14, .88), (-.32, -.54, .78)), (.84, (-.66, -.16, .34, .56), (.45, -.65, -.40, .82), (-.14, -.92, .30)))
    m = M['colpito_forte']; tt, vv = m.can['bac']; m.can['bac'] = (tt, [V(v[0], v[1] * (.55 if v[1] > 0 else 1), v[2] - (.05 if v[1] > .05 else 0)) for v in vv])      # la guardia è più lunga di prima: il busto arretra meno, o il piede davanti si staccherebbe
    for n, m in M.items():      # frenando la spada va in fuori e torna: non passa mai sotto i piedi
        if n.startswith(('arresto', 'ferma_')) and n.endswith('g'):      # verso la guardia: la spada sale larga da dietro il fianco
            k = 1. if n.startswith('arresto') else .5; L = []
            for t, r, rb, rk, l in ((0, (-.34, .20, -.92, .94), (-.2, 1, .1), .55, (.30, -.10, -.95, .94)), (.30, (-.74, .62, -.30 + .15 * k, .96), (-.2, .5, 1), .60, (.62 + .1 * k, -.62, -.40, .95)), (.58, (-.66, .62, .10 + .12 * k, .94), (-.1, .1, 1), .48, (.30, -.88, -.32, .96))):
                d = distesa(pet=tuple(m._v('pet', np.array([t * m.durata]))[0]), r=r, rb=rb, rk=rk, l=l, lb=(.8, .0, -.5)); L.append(T(t, **{x: d[x] for x in X}))
            pu.braccia(m, [*L, T(1., **{x: GUARDIA[x] for x in X})])
        elif n.startswith(('arresto', 'ferma_')):
            F = FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.45, .05, -.42), lama=(-.80, .42, -.42), ml=(.34, .0, -.36), gor=FERMO['gor'], gol=FERMO['gol']), T(.30, md=V_('md', -.14, .04, .12), lama=(-.92, .10, -.20), ml=V_('ml', .14, .06, .10)), T(.58, gor=F['gor'], gol=F['gol'], md=V_('md', -.05, -.02, .04), ml=V_('ml', .05, -.04, .03)), T(.80, md=V_('md', .01, .0, -.02), lama=F['lama'], ml=V_('ml', .0, .0, -.02)), T(1., md=F['md'], lama=F['lama'], ml=F['ml'])])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.45 if n in ('fermo', 'saluto', 'cammina', 'cammina_su', 'cammina_giu') else .32)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PG', 'cammina', 'corre', 'colpi', 'ritocca'): setattr(pu, k, globals()[k])      # restano al loro posto: i passi si calcolano dopo, quando si campiona
    return pu.tutte()
