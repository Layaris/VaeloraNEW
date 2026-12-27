"""I cinque colpi del Guerriero con la spada a una mano, riscritti da capo il 27/12/2026 mettendo i fotogrammi accanto a quelli dello studio (docs/39).
Prima si accucciava all'inizio di ogni colpo: cinque su e giù di fila, e non sembrava un combattimento. Adesso la testa resta quasi alla stessa altezza, il corpo cammina in avanti e gira sulle anche da una parte e dall'altra,
la lama passa in un decimo di secondo e la posa che segue è lunga, aperta e mai ferma. Ogni colpo comincia dove è finito quello prima. La mano vuota vola sempre dalla parte opposta e tiene l'equilibrio.
1 dalla spalla destra giù in diagonale fino a mostrare la schiena; 2 di rovescio dal basso, passo del destro, petto aperto e lama lontana in alto; 3 passo lungo e taglio piatto alla cintura, braccio e lama su una linea;
4 rovescio che non si ferma: sale, gira sopra la testa e lo lascia alto su una gamba, la lama che pende dietro; 5 salto e tutto il peso giù: l'unica volta che scende davvero, e resta lì.
Fra un colpo e l'altro il corpo non aspetta mai: appena la lama è passata comincia già a caricare il colpo dopo (peso indietro, busto che si torce, la mano vuota che rientra). Con un nemico grosso davanti, che non lascia avanzare, prima sembrava una statua."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con
from pugnali import P
RITMI = dict(attacco1=(.50, .40), attacco2=(.50, .40), attacco3=(.60, .40), attacco4=(.55, .40), attacco5=(.80, .45)); CODA = .42
class Sola(Mossa):
    """Una mano sola, l'altra vuota: gomito e giro della mano si scelgono guardando tutta la mossa insieme (due_mani.py), come per il Ninja con la spada. Il ferro rotola nel pugno quanto serve al filo (gira, in mosse.py)."""
    sola = True
    def campiona(s, sk):
        prima = {k: getattr(sk, k, None) for k in ('coppia', 'coppia_r', 'vuota', 'arriva', 'molla', 'elsa', 'lama')}; sk.coppia, sk.coppia_r, sk.vuota, sk.arriva, sk.molla, sk.elsa, sk.lama = -1, 1, True, .108, .965, 0., 0.
        try: return super().campiona(sk)
        finally:
            for k, v in prima.items(): setattr(sk, k, v)
def carica(pose, prima=True, dopo=True):
    """Il corpo non aspetta: in fondo al colpo comincia già a caricare il prossimo (peso indietro e giù, busto che si torce ancora) e all'inizio di quello dopo finisce di farlo. Senza, fra un colpo e l'altro resta una statua per un terzo di secondo."""
    for q, k in [*([(pose[0][2], 1.)] if prima else []), *([(pose[-1][2], .55)] if dopo else [])]:
        g = (q['pet'][2] + 180) % 360 - 180; s = 1 if g > 0 else -1; b = q['bac']; r = q['bacr']; p = q['pet']; h = q.get('tes', (0, 0, 0))
        q['bac'] = (b[0], b[1] + .09 * k, b[2] - .065 * k); q['bacr'] = (r[0] + 2 * k, r[1], r[2] + 8 * s * k); q['pet'] = (p[0] + 5 * k, p[1], p[2] + 14 * s * k); q['tes'] = (h[0], h[1], h[2] - 6 * s * k)
def colpi(M):
    """W è la strada già fatta dal bacino, che corre davanti allo spostamento del gioco; i piedi si scrivono rispetto al punto d'arrivo."""
    D = mv.SPOSTA; prima = None; GU = con(mv.GUARDIA, sr=(-6, -6), sl=(0, 0), yl=0, yr=0, zl=0, zr=0, tl=0)
    def m(n, pose, l, r, scia, primo='l', coda=CODA, tardi=0., passi=(.37,), **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n][0]; via = mv.passo_moto(*D[n], d, coda); adv = lambda u: float(via[min(len(via) - 1, int(u * d * 240))]); F = lambda u0, u1, x, y, *z: Passo(u0, u1, x, y - s, *z)
        for u, W, q in pose:
            if 'bac' in q: q['bac'] = (q['bac'][0], -W * s + q['bac'][1] + (adv(u) if u <= 1.001 else s), q['bac'][2])
        a, b = 1 + (.10 + tardi) / d, 1 + (.38 + tardi) / d; q = (a + b) / 2; dopo = 'r' if primo == 'l' else 'l'; piedi = dict(l=[mv.PG['l'], *[F(*i) for i in l]], r=[mv.PG['r'], *[F(*i) for i in r]])
        piedi[primo].append(F(a, q + .02 / d, *mv.PG[primo], .05, .5)); piedi[dopo].append(F(q, b, *mv.PG[dopo], .05, .5))
        x = Sola(n, d, [*([T(0, **mv.GUARDIA)] if prima is None else []), *[(P if 'r' in q else T)(u, **q) for u, W, q in pose], T(1 + coda * .96 / d, **GU)], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.4, **k); x.morbido = .0095; x.tagli = dict(r=[scia]); M[n] = prima = x
    K = lambda u, W, **q: (u, W, q); L = dict(rk=.93); GO = dict(gor=(-.75, .45, -.45), gol=(.75, .35, -.55)); IN = dict(gor=(-.5, -.2, -.85), gol=(.6, .3, -.7))
    m('attacco1', [K(.16, .04, bac=(-.04, .08, -.15), bacr=(0, 0, -32), pet=(-6, -4, -54), tes=(1, 0, -4), r=(-.52, .50, .60, .92), rb=(-.2, .5, .8), rk=.62, l=(.30, -.92, -.08, 1.), lb=(0, 0, 1), sr=(12, -4), tr=4, **GO),
        K(.28, .64, bac=(-.02, -.06, -.17), bacr=(5, 0, -12), pet=(2, 0, -28), tes=(1, 0, 0), r=(-.46, -.04, .88, .98), rb=(-.3, .8, .3), rk=.80, l=(.76, -.60, -.06, 1.), lb=(0, 0, 1), sr=(16, 0), tr=16),
        K(.34, .80, r=(-.38, -.50, .78, 1.), rb=(-.3, .5, .8), rk=.88, gor=(-.90, .20, -.30), pet=(12, 1, -8), l=(.86, .0, .0, 1.), lb=(0, 0, 1)),
        K(.40, 1., bac=(.0, -.24, -.24), bacr=(14, 2, 12), pet=(24, 4, 20), tes=(3, 0, 4), r=(-.02, -.94, -.26, 1.), rb=(.2, -.3, -.6), **L, l=(.80, .58, .04, 1.), lb=(0, 0, 1), sr=(0, 14), tr=34),
        K(.50, 1., bac=(.02, -.25, -.28), bacr=(15, 2, 28), pet=(28, 6, 50), tes=(3, 0, 4), r=(.58, -.60, -.54, .98), rb=(.7, .2, -.2), rk=.90, l=(.46, .86, .18, 1.), lb=(0, 0, 1), sr=(0, 12), tr=36, **IN),
        K(.62, 1., bac=(.03, -.22, -.27), bacr=(14, 1, 40), pet=(26, 6, 76), tes=(3, 0, -2), r=(.82, -.20, -.54, .97), rb=(.4, .8, .0), rk=.80, l=(.04, .95, .28, 1.), lb=(0, 0, 1), sr=(0, 8), tr=33),
        K(1, 1., bac=(.04, -.10, -.32), bacr=(13, 0, 52), pet=(26, 5, 98), tes=(3, 0, -14), r=(.84, .0, -.54, .95), rb=(.2, .9, .2), rk=.64, l=(.18, .90, -.10, .94), lb=(0, 0, 1), sr=(0, 4), tr=24)],
        [(.15, .335, .18, -.64, 4, .03, .8)], [(.16, .34, -.18, .30, -52, .015, .5)], (.25, .58))
    m('attacco2', [K(.14, .08, bac=(.04, -.02, -.35), bacr=(15, 0, 58), pet=(30, 4, 108), tes=(4, 0, -18), r=(.82, .10, -.56, .94), rb=(.1, .9, .1), rk=.62, l=(.40, .76, -.40, .86), lb=(0, 0, 1), tr=26, **IN),
        K(.28, .55, bac=(.02, -.14, -.27), bacr=(12, 0, 24), pet=(22, 0, 54), tes=(3, 0, -4), r=(.76, -.50, -.42, .97), rb=(.5, .5, -.3), rk=.86, l=(.30, .94, .12, 1.), lb=(0, 0, 1), tr=0),
        K(.40, 1., bac=(.0, -.22, -.20), bacr=(5, 0, -2), pet=(6, 0, 0), tes=(1, 0, 0), r=(-.10, -.97, .16, 1.), rb=(.8, -.2, .3), **L, l=(.72, .68, -.08, 1.), lb=(0, 0, 1), sr=(6, 10), tl=28, **GO),
        K(.50, 1., bac=(-.03, -.21, -.16), bacr=(-2, 0, -22), pet=(-8, -4, -38), tes=(-3, 0, 4), r=(-.74, -.40, .56, 1.), rb=(.3, -.7, .5), **L, l=(.92, .14, -.24, 1.), lb=(0, 0, 1), sr=(10, 0), sl=(4, 0), tl=16),
        K(.62, 1., bac=(-.04, -.18, -.16), bacr=(-4, 0, -34), pet=(-14, -5, -60), tes=(-5, 0, 10), r=(-.76, .22, .60, 1.), rb=(-.2, .1, .9), **L, l=(.68, -.70, -.20, 1.), lb=(0, 0, 1), sr=(12, -4), tl=6),
        K(1, 1., bac=(-.04, -.06, -.22), bacr=(0, 0, -46), pet=(-5, -4, -82), tes=(-2, 0, 8), r=(-.66, .60, .42, 1.), rb=(-.2, .25, .85), **L, l=(.30, -.93, -.18, 1.), lb=(0, 0, 1), sr=(10, -6), tl=2)],
        [(.0, .17, .19, .05, 38, .05, .6)], [(.15, .385, -.17, -.56, -4, .10, 1.)], (.27, .60), primo='r')
    m('attacco3', [K(.14, .06, bac=(-.05, .06, -.30), bacr=(6, 0, -54), pet=(7, -3, -97), tes=(2, 0, 4), r=(-.54, .84, .06, 1.), rb=(-.3, .3, .7), rk=.90, l=(.04, -.99, -.08, 1.), lb=(0, 0, 1), sr=(4, -8), **GO),
        K(.28, .62, bac=(-.02, -.06, -.26), bacr=(10, 0, -14), pet=(14, 0, -44), tes=(2, 0, 0), r=(-.98, .12, -.08, 1.), rb=(.0, .9, .1), rk=.92, l=(.70, -.70, -.10, 1.), lb=(0, 0, 1), sr=(2, 0), tr=10),
        K(.40, 1., bac=(.0, -.24, -.30), bacr=(14, 2, 16), pet=(22, 4, 20), tes=(2, 0, 4), r=(-.06, -.98, -.16, 1.), rb=(-.6, -.5, .0), **L, l=(.82, .56, .06, 1.), lb=(0, 0, 1), sr=(0, 14), tr=36),
        K(.50, 1., bac=(.02, -.24, -.31), bacr=(14, 2, 34), pet=(20, 6, 58), tes=(2, 0, 4), r=(.76, -.63, -.10, 1.), rb=(.6, .4, .1), **L, l=(.36, .92, .12, 1.), lb=(0, 0, 1), sr=(0, 12), tr=38, **IN),
        K(.62, 1., bac=(.03, -.21, -.29), bacr=(13, 1, 46), pet=(17, 7, 86), tes=(2, 0, -4), r=(.97, -.04, .06, .98), rb=(.3, .9, .2), rk=.88, l=(-.14, .97, .18, 1.), lb=(0, 0, 1), sr=(0, 10), tr=34),
        K(1, 1., bac=(.04, -.09, -.33), bacr=(12, 0, 58), pet=(19, 6, 107), tes=(2, 0, -18), r=(.93, .30, .0, .95), rb=(.1, .9, .1), rk=.72, l=(.06, .94, -.12, .94), lb=(0, 0, 1), sr=(0, 8), tr=30)],
        [(.13, .355, .18, -.70, 4, .05, .9)], [(.24, .46, -.18, .36, -52, .03, .5)], (.26, .60))
    m('attacco4', [K(.14, .06, bac=(.04, -.01, -.35), bacr=(14, 0, 62), pet=(24, 5, 114), tes=(3, 0, -20), r=(.88, .42, -.16, .93), rb=(.1, .9, -.1), rk=.68, l=(.36, .82, -.36, .88), lb=(0, 0, 1), tr=30, **IN),
        K(.27, .55, bac=(.02, -.14, -.25), bacr=(10, 0, 26), pet=(14, 0, 58), tes=(2, 0, -4), r=(.88, -.46, -.06, .98), rb=(.4, .8, .0), rk=.88, l=(.20, .97, .10, 1.), lb=(0, 0, 1), tr=0),
        K(.40, 1., bac=(-.03, -.26, -.15), bacr=(4, 0, -4), pet=(2, 0, -2), tes=(0, 0, 0), r=(-.14, -.97, .20, 1.), rb=(.8, -.3, .3), **L, l=(.74, .68, .0, 1.), lb=(0, 0, 1), sr=(8, 10), tl=30, **GO),
        K(.50, 1., bac=(-.07, -.33, -.06), bacr=(-3, 0, -18), pet=(-11, 0, -28), tes=(-4, 0, 2), r=(-.62, -.24, .74, 1.), rb=(-.3, .2, .9), rk=.90, l=(.86, -.40, .28, 1.), lb=(0, 0, 1), sr=(16, 0), tl=12, zl=.04),
        K(.64, 1., bac=(-.11, -.38, -.01), bacr=(-7, -4, -18), pet=(-17, -3, -26), tes=(-6, 0, 2), r=(-.30, .06, .95, 1.), rb=(-.2, .95, -.1), rk=.48, l=(.42, -.78, .46, 1.), lb=(0, 0, 1), sr=(20, 0), tl=20, zl=.30, tr=4),
        K(1, 1., bac=(-.12, -.40, .0), bacr=(-6, -5, -20), pet=(-14, -3, -30), tes=(-5, 0, 4), r=(-.26, .14, .95, .99), rb=(-.1, .9, -.4), rk=.36, l=(.34, -.84, .42, 1.), lb=(0, 0, 1), sr=(18, 0), tl=26, zl=.36, tr=8)],
        [(.0, .16, .19, .12, 38, .05, .6), (.46, .70, .10, -.54, 2, .05, .3)], [(.15, .385, -.16, -.52, -8, .10, 1.)], (.27, .60), primo='l')
    m('attacco5', [K(.12, .10, zl=.24, bac=(-.06, -.16, -.17), bacr=(8, 0, -16), pet=(6, 0, -26), tes=(1, 0, 2), r=(-.24, .24, .94, .98), rb=(-.1, .9, -.3), rk=.42, l=(.34, -.86, .36, 1.), lb=(0, 0, 1), sr=(18, 0), **GO),
        K(.27, .52, zl=0, bac=(.0, -.10, .12), bacr=(-10, 0, -16), pet=(-22, 0, -26), tes=(-9, 0, 0), r=(-.20, .16, .97, 1.), rb=(.0, .9, .2), rk=.52, l=(.52, -.62, .58, 1.), lb=(0, 0, 1), sr=(24, 0), sl=(12, 0)),
        K(.37, .86, bac=(.0, -.16, .0), bacr=(4, 0, -4), pet=(-4, 0, -6), tes=(-4, 0, 0), r=(-.12, -.46, .88, 1.), rb=(-.1, .6, .8), rk=.86, l=(.80, -.30, .46, 1.), lb=(0, 0, 1), sr=(18, 6)),
        K(.45, 1., bac=(.0, -.26, -.34), bacr=(20, 0, 8), pet=(36, 2, 16), tes=(-2, 0, 0), r=(-.02, -.97, -.20, 1.), rb=(.0, -.3, -.6), **L, l=(.76, .50, .36, 1.), lb=(0, 0, 1), sr=(0, 12), tr=30),
        K(.52, 1., bac=(.02, -.28, -.47), bacr=(24, 0, 20), pet=(46, 4, 36), tes=(2, 0, 0), r=(.34, -.80, -.46, 1.), rb=(.4, -.5, .1), rk=.92, l=(.44, .72, .56, 1.), lb=(0, 0, 1), sr=(-2, 10), tr=38),
        K(.62, 1., bac=(.02, -.26, -.43), bacr=(22, 0, 25), pet=(41, 4, 44), tes=(-6, 0, -2), r=(.40, -.79, -.40, 1.), rb=(.5, -.4, .1), rk=.90, l=(.36, .78, .54, 1.), lb=(0, 0, 1)),
        K(.80, 1., bac=(.02, -.25, -.46), bacr=(23, 0, 27), pet=(43, 4, 48), tes=(-10, 0, -4), r=(.42, -.77, -.44, 1.), rb=(.5, -.3, .1), rk=.90, l=(.30, .80, .52, 1.), lb=(0, 0, 1)),
        K(1.12, 1., bac=(.02, -.23, -.43), bacr=(20, 0, 28), pet=(38, 4, 50), tes=(-12, 0, -6), r=(.43, -.76, -.42, .99), rb=(.5, -.3, .1), rk=.88, l=(.28, .80, .46, 1.), lb=(0, 0, 1), tr=34)],
        [(.13, .43, .19, -.78, 4, .24, .9)], [(.12, .46, -.20, .46, -52, .16, 1.)], (.34, .54), primo='r', coda=.66, tardi=.14, passi=(.43,))
