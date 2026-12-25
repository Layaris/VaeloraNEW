"""Le mosse che non sono combattimento: pescare, scavare, raccogliere, i gesti fra giocatori e stare in sella. Valgono con qualunque arma: chi le fa ha in mano l'attrezzo o niente.
Tutte in un file solo del gioco (guerriero_mosse_mestieri.glb), che si scarica la prima volta che serve. I nomi senza trattino finale sono cicli o colpi interi; `_giu` e `_su` sono entrata e uscita di quelli che si tengono."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, Registrata, con, eul, norm, liscio
ELSA, LAMA, COPPIA = .108, 0., None
FERMO = dict(mv.FERMO, lama=mv.FERMO['lama'])
PF = dict(mv.PF)
class Con(Mossa):
    """Una mossa con l'attrezzo in mano. presa: distanza fra i pugni, lunghezza oltre il pugno destro, raggio del manico. Senza presa le mani sono vuote."""
    presa = None; ferma = False      # ferma: in sella, una mano sola sull'arma
    def campiona(s, sk):
        prima = sk.elsa, sk.lama, sk.manico, sk.coppia, sk.libera, sk.strette, sk.prec; sk.strette, sk.prec = {}, {}
        if s.presa: sk.elsa, sk.lama, sk.manico = s.presa; sk.libera = False
        elif s.ferma: sk.lama, sk.libera = 0., False
        else: sk.lama, sk.libera = 0., True
        try:
            W = Mossa.campiona(s, sk)
            if s.ferma:      # in sella la mano destra passa da un fianco all'altro del cavallo: giro del manico e gomito si scelgono guardando tutta la mossa (due_mani.py), la sinistra resta sulle redini com'è
                assi = [i['asse_l'] for i in s.info]; e0 = s.extra; sk.coppia = 1; sk.prec = {}
                def extra(p, u, t):
                    if e0: e0(p, u, t)
                    p['lamas'] = assi[min(len(assi) - 1, int(round(t * s.fps)))]
                s.extra = extra; ev = dict((n, e) for e, n in s.eventi); s.tagli = dict(r=[(ev['scia_inizio'], ev['scia_fine'])]) if 'scia_inizio' in ev else {}
                try: W = Mossa.campiona(s, sk)
                finally: s.extra = e0; s.tagli = None
            return W
        finally: sk.elsa, sk.lama, sk.manico, sk.coppia, sk.libera, sk.strette, sk.prec = prima
CANNA, PICCONE = (.255, 2.2, .025), (.20, .62, .024)
def tutte():
    M = {}
    def m(nome, *a, presa=None, **k): x = M[nome] = Con(nome, *a, filo=0, **k); x.presa = presa; return x
    P2 = lambda l, r: dict(l=[l], r=[r])
    onda = lambda u, n, f=0.: math.sin(2 * math.pi * n * u + f)
    # ------------------------------------------------------------ PESCA. Peso sul piede dietro, canna alta davanti; si aspetta senza mai essere una statua
    PP = P2((.15, -.17, 6), (-.17, .15, -34)); C = dict(due=1., gor=(-.62, .62, -.45), gol=(.55, .80, -.30), terra=.45)
    ATT = dict(C, bac=(-.03, .02, -.055), bacr=(0, -3, -12), pet=(2, 2, -16), tes=(9, 0, 2), md=(-.10, -.37, -.34), lama=(.10, -.80, .59), sr=(0, 0), sl=(0, 0))
    def attesa(p, u, t):
        """Respiro, il peso che passa da una gamba all'altra, la canna che molleggia; una volta a giro il polso dà due colpetti all'esca e la testa segue il filo."""
        r = onda(u, 3); p['bac'] = p['bac'] + V(.022 * onda(u, 1), .010 * onda(u, 1, 1.), .004 * r); p['bacr'] = p['bacr'] + V(0, 1.6 * onda(u, 1), 1.5 * onda(u, 1, .4)); p['pet'] = p['pet'] + V(-1.3 * r, -1.0 * onda(u, 1), 2.4 * onda(u, 1, .9)); p['sr'] = p['sr'] + V(1.8 * onda(u, 3, -.6), 0); p['sl'] = p['sl'] + V(1.8 * onda(u, 3, -.6), 0)
        e = float(liscio(.50, .54, u) * (1 - liscio(.56, .62, u)) + .8 * liscio(.63, .66, u) * (1 - liscio(.68, .76, u))); g = float(liscio(.10, .18, u) * (1 - liscio(.30, .42, u)))
        p['lama'] = p['lama'] + V(.05 * onda(u, 1, .5), 0, .030 * onda(u, 3, .7) + .15 * e); p['md'] = p['md'] + V(0, .012 * e, .010 * r + .025 * e); p['tes'] = p['tes'] + V(3 * g - 1.5 * e, 2 * g, 15 * g + 3 * onda(u, 2, 1.3))
    m('pesca_attesa', 6., [T(0, **ATT)], PP, ciclo=True, extra=attesa, presa=CANNA, fps=30)
    m('pesca_lancio', 1.5, [T(0, **ATT), T(.12, bac=(-.02, .0, -.075), pet=(8, 2, -12), md=(-.10, -.40, -.36), lama=(.08, -.92, .38)), T(.30, bac=(-.055, .075, -.085), bacr=(0, -4, -26), pet=(-6, -3, -44), tes=(4, 0, 10), md=(-.27, -.18, .02), lama=(-.24, .14, .96), sr=(6, -8)),
        T(.42, bac=(-.065, .105, -.10), bacr=(-3, -4, -30), pet=(-12, -4, -52), tes=(4, 0, 14), md=(-.29, -.08, .14), lama=(-.26, .60, .76), sr=(12, -10), sl=(6, 12)), T(.50, bac=(-.02, .0, -.08), bacr=(4, -2, -12), pet=(4, 0, -18), md=(-.18, -.38, .20), lama=(-.13, .10, .99)),
        T(.56, bac=(.02, -.085, -.095), bacr=(9, 0, 4), pet=(16, 2, 8), tes=(2, 0, -2), md=(-.06, -.58, .02), lama=(.02, -.86, .52), sr=(2, 12), sl=(2, 0)), T(.62, bac=(.03, -.11, -.105), pet=(20, 2, 13), md=(-.03, -.57, -.14), lama=(.06, -.985, .16)), T(.74, bac=(.02, -.08, -.09), bacr=(5, -1, 0), pet=(13, 2, 4), tes=(6, 0, 0), md=(-.05, -.47, -.27), lama=(.08, -.90, .43)),
        T(.84, md=(-.08, -.41, -.32), lama=(.10, -.83, .55)), T(1, **ATT)], dict(l=[(.15, -.17, 6), Passo(.30, .54, .15, -.40, 4, .07, .7), Passo(.84, 1.08, .15, -.17, 6, .035, .4)], r=PP['r']), coda=.15, eventi=[(.57, 'colpo'), (.54, 'passo')], presa=CANNA)
    LOT = dict(C, bac=(-.02, .085, -.17), bacr=(-5, -2, -10), pet=(-10, 2, -12), tes=(12, 0, 0), md=(-.13, -.37, -.10), lama=(.02, -.50, .865), sr=(0, 0), sl=(0, 4), gor=(-.72, .45, -.50))
    m('pesca_strappo', .9, [T(0, **ATT), T(.16, bac=(.0, -.035, -.09), pet=(13, 2, -8), tes=(4, 0, 0), md=(-.08, -.46, -.36), lama=(.09, -.93, .36)), T(.34, bac=(-.03, .08, -.13), bacr=(-6, -3, -14), pet=(-14, 0, -20), tes=(12, 0, 4), md=(-.17, -.33, .06), lama=(-.04, -.30, .95), sr=(10, -6), sl=(6, 4)),
        T(.44, bac=(-.03, .115, -.17), pet=(-17, 0, -20), md=(-.18, -.30, .07), lama=(-.05, -.20, .98)), T(.66, bac=(-.02, .08, -.155), pet=(-8, 2, -10), md=(-.13, -.39, -.12), lama=(.03, -.56, .83)), T(1, **LOT)], dict(l=PP['l'], r=[(-.17, .15, -34), Passo(.18, .44, -.20, .27, -40, .06, .6)]), eventi=[(.30, 'colpo'), (.42, 'passo')], presa=CANNA)
    PL = P2((.15, -.17, 6), (-.20, .27, -40))
    def lotta(p, u, t):
        """Il pesce tira di qua e di là: due strattoni a giro, uno per lato. Il corpo si oppone sempre dalla parte contraria e fra uno e l'altro guadagna filo."""
        s = onda(u, 1); a = abs(onda(u, 1)); q = onda(u, 2, .8); tr = onda(u, 7) * .35 + onda(u, 11, 1.) * .25
        p['lama'] = p['lama'] + V(.30 * s, -.16 * a, -.10 * a) + V(.012, 0, .016) * tr; p['bac'] = p['bac'] + V(-.045 * s, .022 * a, -.030 * a); p['bacr'] = p['bacr'] + V(0, 3.0 * s, -5 * s); p['pet'] = p['pet'] + V(-4 * a, 5 * s, -9 * s); p['tes'] = p['tes'] + V(1.5 * a, -3 * s, 12 * s); p['md'] = p['md'] + V(-.030 * s, -.035 * q, .040 * q); p['sr'] = p['sr'] + V(3 * a, -3 * q)
    m('pesca_lotta', 2.6, [T(0, **LOT)], PL, ciclo=True, extra=lotta, presa=CANNA, fps=30)
    m('pesca_presa', 1.3, [T(0, **LOT), T(.16, bac=(.0, .01, -.21), bacr=(4, -1, -6), pet=(12, 2, -4), tes=(6, 0, 0), md=(-.07, -.49, -.24), lama=(.06, -.84, .53)), T(.36, bac=(-.04, .10, -.05), bacr=(-7, -3, -16), pet=(-18, -2, -26), tes=(4, 0, 8), md=(-.20, -.27, .20), lama=(-.08, .02, .99), sr=(16, -6), sl=(12, 6)), T(.48, bac=(-.045, .12, -.06), pet=(-19, -2, -28), tes=(-2, 0, 10), md=(-.21, -.23, .22), lama=(-.10, .14, .985)),
        T(.68, bac=(-.03, .06, -.07), bacr=(-2, -3, -14), pet=(-5, 0, -20), tes=(8, 0, 4), md=(-.15, -.33, -.10), lama=(.03, -.42, .90)), T(1, **ATT)], dict(l=PL['l'], r=[(-.20, .27, -40), Passo(.62, .92, -.17, .15, -34, .05, .5)]), coda=.15, eventi=[(.34, 'colpo')], presa=CANNA)
    # ------------------------------------------------------------ PICCONE. Il ferro sale perché salgono gambe e schiena, cade col peso di tutto il corpo, rimbalza sulla pietra
    PS = P2((.17, -.24, 4), (-.20, .20, -34)); K = dict(due=1., terra=.10, gor=(-.70, .45, -.50), gol=(.70, .60, -.35))
    m('scava', 1.5, [T(0, **dict(K, bac=(.01, -.05, -.17), bacr=(10, 0, 0), pet=(24, 0, 0), tes=(-2, 0, 0), md=(-.08, -.48, -.27), lama=(.03, -.94, .30), sr=(0, 0), sl=(0, 0))), T(.16, bac=(-.02, .02, -.12), bacr=(5, -2, -10), pet=(9, -2, -18), tes=(2, 0, 8), md=(-.20, -.38, -.06), lama=(-.13, -.56, .82)),
        T(.32, bac=(-.05, .07, -.045), bacr=(-2, -4, -20), pet=(-7, -5, -38), tes=(6, 0, 22), md=(-.29, -.16, .22), lama=(-.26, .36, .90), sr=(14, -6), sl=(10, 10), gor=(-.90, .20, -.30)), T(.42, bac=(-.05, .085, -.035), bacr=(-5, -4, -22), pet=(-13, -5, -42), tes=(4, 0, 26), md=(-.29, -.07, .30), lama=(-.27, .72, .64), sr=(18, -8), sl=(14, 10)),
        T(.50, bac=(-.01, -.01, -.06), bacr=(5, -1, -8), pet=(6, 0, -12), tes=(0, 0, 8), md=(-.17, -.42, .30), lama=(-.12, .06, .99), sr=(8, 6), sl=(8, 2)), T(.56, bac=(.02, -.085, -.17), bacr=(16, 0, 4), pet=(32, 2, 8), tes=(-10, 0, 0), md=(-.05, -.58, .06), lama=(.03, -.90, .44), sr=(0, 10), sl=(0, 2)),
        T(.60, bac=(.02, -.11, -.25), bacr=(21, 0, 4), pet=(43, 2, 9), tes=(-18, 0, 0), md=(-.07, -.56, -.17), lama=(.08, -.995, -.09), gol=(.8, .3, -.5), sr=(-2, 12)),
        # la pietra respinge il ferro: il manico salta nei pugni, i gomiti cedono, la testa scatta; poi un secondo rimbalzo più piccolo
        T(.645, bac=(.02, -.095, -.235), bacr=(20, 0, 4), pet=(40, 2, 8), tes=(-12, 0, 0), md=(-.045, -.52, -.08), lama=(.04, -.93, .36), sr=(7, 2), sl=(6, -2)), T(.70, bac=(.02, -.10, -.24), pet=(41, 2, 8), tes=(-16, 0, 0), md=(-.045, -.555, -.155), lama=(.04, -.998, -.03), sr=(0, 9), sl=(0, 4)),
        T(.75, md=(-.05, -.54, -.15), lama=(.04, -.998, .04)), T(.82, bac=(.02, -.08, -.215), bacr=(17, 0, 3), pet=(35, 1, 5), tes=(-10, 0, 0), md=(-.06, -.52, -.20), lama=(.04, -.995, .06)), T(.92, bac=(.015, -.06, -.195), pet=(28, 0, 1), md=(-.075, -.49, -.27), lama=(.03, -.965, .24))],
        PS, ciclo=True, eventi=[(.60, 'colpo')], presa=PICCONE)
    # ------------------------------------------------------------ RACCOLTA. Un ginocchio a terra, la sinistra regge il peso sul ginocchio, la destra cerca lo stelo, lo gira e lo porta alla borsa
    PG_ = dict(l=(.13, -.36, 8), r=(-.15, .34, -14)); GIU = dict(bac=(-.02, -.03, -.52), bacr=(10, 0, -8), pet=(42, 0, -16), tes=(2, 0, 2), md=(-.16, -.32, -.47), ml=(.17, -.36, -.42), gor=(-.80, .35, -.45), gol=(.85, .20, -.45), pugno=.35, pugnor=.25, por=(10, 0, 0), pol=(30, 0, 0), tr=52, sr=(-2, 8), sl=(2, 6))
    MANI = dict(md=(-.36, -.02, -.57), ml=(.36, -.04, -.57), gor=(-.5, .85, -.2), gol=(.5, .85, -.2), pugno=.45, pugnor=.45, por=(0, 0, 0), pol=(0, 0, 0)); SU = dict(FERMO, **MANI); SU.pop('lama', None)
    m('coglie_giu', .55, [T(0, **SU, tr=0), T(.35, bac=(-.02, .02, -.22), bacr=(8, 0, -4), pet=(20, 0, -8), tes=(14, 0, 0), md=(-.30, -.26, -.50), ml=(.28, -.28, -.46), tr=10), T(.72, bac=(-.02, -.01, -.50), bacr=(14, 0, -7), pet=(42, 0, -12), tes=(4, 0, 0), md=(-.20, -.32, -.48), ml=(.18, -.37, -.44), tr=52), T(1, **GIU)], dict(l=[(PF['l']), Passo(.05, .50, *PG_['l'], .08, .7)], r=[(PF['r']), Passo(.30, .80, *PG_['r'], .05, .3)]), eventi=[(.50, 'passo')], fps=30)
    def coglie(p, u, t): p['pet'] = p['pet'] + V(1.2 * onda(u, 2), 0, 0); p['tes'] = p['tes'] + V(0, 1.5 * onda(u, 1), 2.5 * onda(u, 1, 1.4))
    # la mano si apre arrivando, si chiude sullo stelo (.115), lo torce, la schiena tira e lo strappa (.27: insieme al giù fanno 1,25 s dei suoi 1,5); lo guarda, lo mette nella borsa al fianco
    m('coglie', 2.6, [T(0, **GIU), T(.075, bac=(-.01, -.07, -.53), pet=(50, 2, -10), md=(-.10, -.40, -.50), por=(20, 10, 10), pugnor=.05), T(.115, bac=(-.01, -.08, -.535), pet=(53, 2, -8), md=(-.07, -.41, -.53), por=(20, 10, 10), pugnor=.45), T(.145, md=(-.07, -.41, -.53), pugnor=.95), T(.195, md=(-.06, -.405, -.52), por=(15, 0, 45), pugnor=.95, sr=(-2, 10)), T(.225, md=(-.08, -.41, -.53), por=(20, 0, 10), sr=(2, 8)),
        T(.25, bac=(-.012, -.065, -.53), pet=(48, 1, -11), md=(-.08, -.40, -.49), sr=(8, 4)), T(.285, bac=(-.03, -.02, -.50), bacr=(7, 0, -11), pet=(30, -3, -22), tes=(12, 0, 8), md=(-.13, -.43, -.24), por=(5, 0, 30), sr=(6, 2)), T(.36, bac=(-.03, -.015, -.505), pet=(24, -3, -26), tes=(20, 0, 12), md=(-.12, -.36, -.17), por=(0, 0, 55), sr=(2, 4)), T(.48, pet=(23, -3, -26), tes=(21, -3, 13), md=(-.12, -.35, -.18), por=(0, 0, 85), pugnor=.9),
        T(.64, bac=(-.03, .0, -.505), pet=(24, -4, -30), tes=(12, 0, -10), md=(-.32, -.06, -.42), gor=(-.7, .8, -.1), por=(10, 0, 10), sr=(0, -8), pugnor=.9), T(.72, md=(-.32, -.02, -.51), pugnor=.3), T(.86, md=(-.22, -.24, -.50), pugnor=.25, sr=(0, 0), gor=(-.80, .35, -.45))],
        P2((*PG_['l'], 0), (*PG_['r'], 0)), ciclo=True, eventi=[(.27, 'colpo')], extra=coglie, fps=30)
    # rialzandosi la destra passa dal fianco: quello che ha in mano finisce nella borsa
    m('coglie_su', .75, [T(0, **dict(GIU, pet=(28, 0, -22), md=(-.14, -.36, -.20), por=(0, 0, 50), pugnor=.9, tes=(14, 0, 8))), T(.30, bac=(-.01, -.05, -.42), bacr=(16, 0, -4), pet=(34, 0, -14), tes=(8, 0, -6), md=(-.32, -.13, -.38), gor=(-.7, .8, -.1), ml=(.20, -.34, -.44), por=(10, 0, 20), pugnor=.9, tr=30), T(.48, md=(-.335, -.02, -.50), pugnor=.45), T(.70, bac=(-.01, .0, -.14), bacr=(7, 0, 0), pet=(16, 0, 0), tes=(4, 0, 0), md=(-.35, -.04, -.55), ml=(.33, -.12, -.55), pugnor=.35, tr=0), T(1, **SU, tr=0)], dict(l=[PG_['l'], Passo(.62, 1., *PF['l'], .04, .5)], r=[PG_['r'], Passo(.22, .66, *PF['r'], .08, .5)]), coda=.1, eventi=[(.66, 'passo')], fps=30)
    # ------------------------------------------------------------ GESTI
    # seduto a terra a gambe incrociate, mani sulle ginocchia, schiena dritta ma comoda
    SED = dict(bac=(.0, .10, -.845), bacr=(-12, 0, 0), pet=(5, 0, 0), tes=(-1, 0, 0), md=(-.34, -.36, -.345), ml=(.34, -.36, -.345), gor=(-.85, .30, -.35), gol=(.85, .30, -.35), pugno=.35, pugnor=.35, por=(25, 0, 40), pol=(25, 0, -40), tl=0, tr=0, gil=120, gir=120, ril=70, rir=70, zl=.045, zr=.045)
    PSED = dict(l=(-.17, -.24, -70), r=(.17, -.38, 70))
    m('seduto_giu', 1.1, [T(0, **SU, gil=0, gir=0, ril=0, rir=0, zl=0, zr=0), T(.30, gil=10, gir=10, ril=0, rir=0, zl=0, zr=0), T(.55, gil=60, gir=60, ril=20, rir=20), T(.80, gil=118, gir=118, ril=66, rir=66), T(.22, bac=(.0, .04, -.22), bacr=(10, 0, 0), pet=(24, 0, 0), tes=(10, 0, 0), md=(-.30, -.30, -.50), ml=(.30, -.30, -.50)), T(.50, bac=(.0, .13, -.56), bacr=(8, 0, 0), pet=(30, 0, 0), tes=(8, 0, 0), md=(-.34, -.26, -.52), ml=(.34, -.26, -.52)), T(.76, bac=(.0, .12, -.835), bacr=(-6, 0, 0), pet=(14, 0, 0), tes=(4, 0, 0), md=(-.32, -.30, -.44), ml=(.32, -.30, -.44)), T(.86, bac=(.0, .11, -.855), pet=(12, 0, 0)), T(1, **SED)],
        dict(l=[PF['l'], Passo(.06, .40, .06, -.10, 10, .05, .3), Passo(.44, .80, *PSED['l'], .04, .1)], r=[PF['r'], Passo(.26, .50, -.08, -.30, -10, .05, .3), Passo(.54, .88, *PSED['r'], .04, .1)]), eventi=[(.78, 'passo')], fps=30)
    def seduto(p, u, t):
        r = onda(u, 3); g = float(liscio(.40, .48, u) * (1 - liscio(.62, .74, u))); p['bac'] = p['bac'] + V(.006 * onda(u, 1), 0, 0); p['pet'] = p['pet'] + V(-1.6 * r + 3 * g, 1.2 * onda(u, 1), 3 * onda(u, 1, .8)); p['tes'] = p['tes'] + V(.8 * r + 5 * g, 2 * onda(u, 1, 1.), 4 * onda(u, 1, 1.6) - 20 * g); p['sr'] = p['sr'] + V(2 * r, 0); p['sl'] = p['sl'] + V(2 * r, 0)
    m('seduto', 6., [T(0, **SED)], P2((*PSED['l'], 0), (*PSED['r'], 0)), ciclo=True, extra=seduto, fps=30)
    m('seduto_su', .9, [T(0, **SED), T(.30, gil=40, gir=40, ril=25, rir=25, zl=.02, zr=.02), T(.48, gil=8, gir=8, ril=0, rir=0, zl=0, zr=0), T(1.0, gil=0, gir=0), T(.22, bac=(.0, -.02, -.76), bacr=(12, 0, 0), pet=(38, 0, 0), tes=(-4, 0, 0), md=(-.32, -.30, -.44), ml=(.32, -.30, -.44)), T(.50, bac=(.0, -.06, -.42), bacr=(16, 0, 0), pet=(36, 0, 0), md=(-.36, -.18, -.52), ml=(.36, -.18, -.52)), T(.78, bac=(.0, -.01, -.11), bacr=(6, 0, 0), pet=(12, 0, 0), tes=(2, 0, 0)), T(1, **SU)],
        dict(l=[PSED['l'], Passo(.10, .40, .09, -.02, 24, .04, .2), Passo(.80, 1.05, *PF['l'], .03, .4)], r=[PSED['r'], Passo(.02, .32, -.10, -.22, -20, .05, .2), Passo(.56, .86, *PF['r'], .04, .4)]), coda=.1, eventi=[(.84, 'passo')], fps=30)
    # saluto da lontano: braccio alto, tre larghe sventolate che partono dal gomito, il corpo si allunga da quella parte
    AL = dict(md=(-.38, -.14, .42), gor=(-.90, -.15, -.40), pugnor=.05, por=(-10, 0, 140))
    m('saluta', 2.2, [T(0, **SU), T(.10, bac=(.01, .0, -.06), pet=(3, 0, 2), md=(-.38, -.24, -.30)), T(.26, bac=(-.035, -.01, -.02), bacr=(0, 3, -4), pet=(-3, 5, -10), tes=(-6, -3, 6), sr=(12, 0), **AL), *[T(.26 + .10 * i, md=(-.38 + (.17 if i % 2 else -.13), -.16, .42 if i % 2 else .37), por=(-10, 16 if i % 2 else -16, 140), pet=(-3, 6 if i % 2 else 4, -10 + (3 if i % 2 else -2))) for i in range(1, 6)],
        T(.86, bac=(-.02, .0, -.035), pet=(1, 1, -2), tes=(1, 0, 2), md=(-.42, -.18, -.12), por=(0, 0, 60), sr=(2, 0), pugnor=.3), T(1, **SU)], P2(PF['l'], PF['r']), coda=.15, fps=30)
    # sfida: il pugno batte due volte sul petto, poi il braccio si stende e l'indice punta l'altro mentre il piede cade avanti. Il mento resta alto
    m('sfida', 2.6, [T(0, **SU, indice=0), T(.09, bac=(-.02, .03, -.07), bacr=(2, 0, -10), pet=(-2, 0, -20), tes=(2, 0, 14), md=(-.50, -.22, -.02), gor=(-.95, .20, -.10), por=(0, 0, 40), pugnor=1., ml=(.42, .02, -.44), pugno=.9, sr=(10, -6)), T(.155, bac=(-.02, .02, -.06), pet=(-6, 0, -26), md=(-.48, -.26, .06), sr=(14, -4)),
        T(.205, bac=(.0, .0, -.065), bacr=(2, 0, 0), pet=(-9, 0, 4), tes=(1, 0, -3), md=(.040, -.135, -.035), gor=(-.95, -.05, -.10), por=(0, 0, 0), sr=(6, 14)), T(.25, md=(-.08, -.34, -.03), pet=(-6, 0, -4)), T(.295, md=(-.09, -.35, -.03), pet=(-6, 0, -5)), T(.335, bac=(.0, .01, -.055), pet=(-11, 0, 5), tes=(-3, 0, -4), md=(.040, -.135, -.035), sr=(8, 14)), T(.44, indice=0, bac=(-.005, .02, -.045), pet=(-11, 0, 4), tes=(-5, 0, -3), md=(.040, -.135, -.035)),
        T(.52, bac=(-.03, .035, -.085), bacr=(2, 0, -14), pet=(-2, 0, -22), tes=(2, 0, 20), md=(-.34, -.20, .16), gor=(-.85, .35, -.30), indice=1, por=(0, 0, 40), sr=(12, 0)), T(.60, bac=(.02, -.11, -.13), bacr=(7, 0, 12), pet=(10, 0, 30), tes=(-6, 0, -26), md=(-.17, -.78, .15), gor=(-.75, .25, -.60), por=(0, 0, 70), indice=1, sr=(4, 16), ml=(.42, .08, -.36)), T(.66, md=(-.17, -.76, .13), pet=(9, 0, 28)),
        T(.72, md=(-.16, -.74, .19), tes=(-2, 0, -26)), T(.76, md=(-.17, -.78, .11), tes=(-9, 2, -26), bac=(.02, -.12, -.14)), T(.84, md=(-.17, -.76, .13), tes=(-7, 2, -26), indice=1), T(.92, bac=(.0, -.04, -.07), bacr=(3, 0, 2), pet=(3, 0, 6), tes=(-2, 0, -4), md=(-.34, -.26, -.36), ml=(.38, -.04, -.48), indice=0, por=(0, 0, 20), pugnor=.6, pugno=.6, sr=(0, 0)), T(1, **SU)],
        dict(l=[PF['l'], Passo(.51, .60, .16, -.36, 6, .08, .9), Passo(.86, 1., *PF['l'], .04, .5)], r=[PF['r']]), coda=.15, eventi=[(.205, 'colpo'), (.335, 'colpo'), (.60, 'passo')], fps=30)
    # abbraccio: un passo incontro, le braccia si aprono, ci si stringe petto contro petto con la testa sulla spalla dell'altro; tre pacche sulla schiena. La sinistra passa sopra la spalla, la destra attorno alla vita: due che fanno la stessa cosa si incastrano. I fianchi restano indietro e si toccano solo i petti; le mani si posano piatte sulla schiena. Stanno a 0,46 m: chi li fa muovere li avvicina
    AB = dict(bac=(-.065, .055, -.07), bacr=(11, 0, 0), pet=(23, -4, 4), tes=(12, -16, 14), md=(-.01, -.418, -.17), ml=(.045, -.394, -.035), gor=(-.90, -.10, -.55), gol=(.80, -.20, .42), pugno=.30, pugnor=.30, por=(25, 0, 75), pol=(25, 0, -75), sr=(2, 16), sl=(12, 16))
    BAT = lambda u, k=1.: [T(u - .025, ml=(.08, -.465 + .015 * (1 - k), .02)), T(u, ml=(.045, -.394, -.035))]
    m('abbraccio', 3., [T(0, **SU), T(.12, bac=(-.02, .0, -.045), pet=(-3, 0, 0), tes=(-4, 0, 0), md=(-.56, -.26, -.14), ml=(.52, -.26, .22), gor=(-.7, .3, -.6), gol=(.8, .2, -.5), pugno=.05, pugnor=.05, por=(0, 0, 110), pol=(0, 0, -110), sr=(4, 0), sl=(10, 0)), T(.20, bac=(-.045, -.02, -.055), pet=(6, -3, 2), tes=(2, -8, 6), md=(-.36, -.48, -.18), ml=(.36, -.50, .20)), T(.30, **AB),
        T(.38, bac=(-.067, .050, -.08), pet=(25, -4, 4), tes=(14, -17, 14)), *BAT(.45), *BAT(.525), *BAT(.60, .5), T(.52, bac=(-.062, .055, -.07), pet=(23, -3, 4)), T(.70, **AB), T(.80, bac=(-.02, .0, -.04), pet=(3, 0, 0), tes=(-2, -4, 4), md=(-.40, -.44, -.22), ml=(.40, -.44, .04), por=(0, 0, 60), pol=(0, 0, -60), sr=(0, 4), sl=(2, 4)), T(1, **SU)],
        P2(PF['l'], PF['r']), coda=.15, fps=30)
    # ballo da soli: quattro passi larghi con le braccia che vanno insieme da una parte e dall'altra come un'onda, due battute di mani in alto col saltello, un giro intero, la posa
    N = 4; bat = .115; PB = []
    for i in range(N):
        s = 1 if i % 2 == 0 else -1; t = .10 + bat * i; su, giu = (.56 * s, -.18, .36), (.10 * s, -.42, .10); a, b = ((giu, su) if s > 0 else (su, giu))
        PB.append(T(t, bac=(.10 * s, -.01, -.115), bacr=(3, -8 * s, 10 * s), pet=(5, 11 * s, 14 * s), tes=(-3, -8 * s, 16 * s), md=a, ml=b, gor=(-.80, .15, -.55), gol=(.80, .15, -.55), pugno=.12, pugnor=.12, por=(0, 0, 60), pol=(0, 0, -60), sr=(12 * (s < 0), 4), sl=(12 * (s > 0), 4)))
        PB.append(T(t + bat * .55, bac=(.02 * s, -.02, -.025), pet=(2, 2 * s, 2 * s), tes=(4, 0, 0), md=(-.30, -.44, -.22), ml=(.30, -.44, -.22), sr=(0, 6), sl=(0, 6)))
    MA = dict(gor=(-.95, -.10, -.25), gol=(.95, -.10, -.25), por=(0, 0, 95), pol=(0, 0, -95), pugno=.02, pugnor=.02)
    for t in (.565, .655): PB += [T(t - .045, bac=(.0, -.01, -.13), bacr=(6, 0, 0), pet=(9, 0, 0), tes=(-2, 0, 0), md=(-.46, -.30, .28), ml=(.46, -.30, .28), **MA), T(t, bac=(.0, .0, .0), bacr=(0, 0, 0), pet=(-5, 0, 0), tes=(-8, 0, 0), md=(-.035, -.26, .50), ml=(.035, -.26, .50), sr=(18, 0), sl=(18, 0))]
    G_ = lambda g, *v: tuple(mv.rz(math.radians(g)) @ V(*v))
    m('ballo', 3., [T(0, **SU), *PB, T(.715, bac=(.0, .0, -.10), bacr=(3, 0, 20), pet=(4, 0, 32), tes=(0, 0, 10), md=G_(32, -.16, -.40, .02), ml=G_(32, .54, -.16, .06), gor=(-.8, .2, -.5), gol=(.8, .2, -.5), sr=(0, 6), sl=(4, -4)), T(.77, bac=(.0, .0, -.03), bacr=(0, 0, -110), pet=(0, 0, -130), tes=(0, 0, -190), md=G_(-130, -.24, -.24, .10), ml=G_(-130, .24, -.24, .10)), T(.83, bacr=(0, 0, -250), pet=(0, 0, -270), tes=(0, 0, -320), md=G_(-270, -.26, -.24, .10), ml=G_(-270, .26, -.24, .10)),
        T(.89, bac=(-.05, .0, -.15), bacr=(4, -4, -352), pet=(-3, -10, -344), tes=(-8, 6, -368), md=G_(-350, -.34, -.12, .50), ml=(.52, .02, -.10), gor=(-.8, .3, -.4), gol=(.7, .6, -.3), pugnor=.1, pugno=.1, sr=(18, 0), sl=(0, -6)), T(.96, bac=(-.045, .0, -.135), pet=(-5, -11, -346), md=G_(-350, -.35, -.10, .52)), T(1.0, bac=(-.04, .0, -.12), bacr=(3, -4, -360), pet=(-3, -9, -360), tes=(-6, 4, -372), md=(-.36, -.12, .46), ml=(.50, .0, -.14))],
        dict(l=[PF['l'], Passo(.03, .10, .27, -.05, 20, .07, .5), Passo(.33 - .07, .33, .27, -.05, 20, .06, .5), Passo(.49, .55, .14, -.05, 10, .05, .4), Passo(.735, .80, .06, -.05, -150, .05, .3), Passo(.83, .90, .20, -.10, -340, .05, .4)],
             r=[PF['r'], Passo(.145, .215, -.27, -.04, -20, .07, .5), Passo(.375, .445, -.27, -.04, -20, .06, .5), Passo(.60, .64, -.14, .02, -10, .04, .3), Passo(.79, .86, -.12, .02, -262, .05, .3), Passo(.89, .95, -.16, .10, -384, .04, .3)]), coda=.3, eventi=[*[(round(.10 + bat * i, 3), 'passo') for i in range(N)], (.565, 'passo'), (.655, 'passo')], fps=30)
    # ballo in due: di fronte, a 0,92 m, tutte e due le mani unite; passi laterali a specchio con le mani che dondolano insieme, si tirano indietro a braccia tese, si aprono a ventaglio tenendosi per una mano, tornano e si inchinano. Chi segue ha le stesse pose allo specchio (ballo_due_s)
    DU = dict(gor=(-.80, .35, -.50), gol=(.80, .35, -.50), pugno=.55, pugnor=.55, por=(0, 0, 60), pol=(0, 0, -60))
    PD = [T(.10, bac=(.0, -.02, -.05), pet=(9, 0, 0), tes=(-2, 0, 0), md=(-.25, -.40, -.24), ml=(.25, -.40, -.24), **DU), T(.16, bac=(.0, .0, -.05), pet=(2, 0, 0), tes=(2, 0, 0), md=(-.26, -.42, -.12), ml=(.26, -.42, -.12))]
    for i in range(4):
        s = 1 if i % 2 == 0 else -1; t = .245 + .10 * i; al, ba = (.50 * s, -.36, .16), (-.16 * s, -.42, -.24)
        PD += [T(t, bac=(.155 * s, .0, -.095), bacr=(1, -11 * s, 5 * s), pet=(2, 11 * s, 6 * s), tes=(1, -9 * s, -2 * s), **{'tr' if s > 0 else 'tl': 26, 'tl' if s > 0 else 'tr': 0}, md=ba if s > 0 else al, ml=al if s > 0 else ba, sr=(10 * (s < 0), 2), sl=(10 * (s > 0), 2)), T(t + .055, bac=(.02 * s, .0, -.02), bacr=(0, 0, 0), pet=(3, 0, 0), tes=(2, 0, 0), md=(-.25, -.43, -.20), ml=(.25, -.43, -.20), sr=(0, 4), sl=(0, 4))]
    PD += [T(.645, tl=0, tr=0, bac=(.0, .11, -.10), bacr=(-4, 0, 0), pet=(-11, 0, 0), tes=(8, 0, 0), md=(-.22, -.56, -.06), ml=(.22, -.56, -.06), sr=(0, 10), sl=(0, 10)), T(.70, bac=(.0, .0, -.05), bacr=(0, 0, -10), pet=(3, 0, -14), md=(-.24, -.42, -.12), ml=(.22, -.44, -.08)),
        T(.775, bac=(-.165, .035, -.085), bacr=(-2, 8, -46), pet=(-4, 11, -60), tes=(-2, -7, -8), tl=30, tr=0, ml=(.10, -.56, .06), md=(-.44, .28, .34), gor=(-.6, .7, -.4), gol=(.7, .1, -.7), pugnor=.05, por=(0, 0, 90), sr=(16, -10), sl=(2, 8)), T(.84, bac=(-.17, .035, -.08), pet=(-6, 12, -62), tes=(-3, -9, -6), tl=32, md=(-.45, .28, .38), ml=(.10, -.56, .07)),
        T(.91, tl=0, tr=0, bac=(.0, .0, -.05), bacr=(2, 0, 0), pet=(6, 0, 0), tes=(2, 0, 0), md=(-.25, -.41, -.16), ml=(.25, -.41, -.16), **DU, sr=(0, 4), sl=(0, 4)), T(.955, bac=(.0, .02, -.07), bacr=(8, 0, 0), pet=(18, 0, 0), tes=(8, 0, 0), md=(-.25, -.38, -.16), ml=(.25, -.38, -.16))]
    FD = dict(l=[PF['l'], Passo(.175, .245, .27, -.04, 16, .06, .5), Passo(.375, .445, .27, -.04, 16, .06, .5), Passo(.61, .645, .15, -.12, 6, .04, .4), Passo(.71, .775, .13, -.12, -40, .05, .4), Passo(.85, .91, .13, -.06, 10, .05, .4)],
              r=[PF['r'], Passo(.275, .345, -.27, -.04, -16, .06, .5), Passo(.475, .545, -.27, -.04, -16, .06, .5), Passo(.60, .64, -.15, .12, -14, .04, .4), Passo(.73, .79, -.30, .06, -92, .06, .5), Passo(.87, .93, -.14, .0, -16, .05, .4)])
    def specchio(p):
        q = {}
        for k, v in p.items():
            k2 = COPPIE.get(k, k); q[k2] = v if k in ('pugno', 'pugnor', 'sr', 'sl', 'tl', 'tr') else (v[0], -v[1], -v[2]) if k in ('bacr', 'pet', 'tes', 'por', 'pol') else (-v[0], v[1], v[2])
        return q
    COPPIE = {a: b for x, y in (('md', 'ml'), ('tr', 'tl'), ('gor', 'gol'), ('pugnor', 'pugno'), ('por', 'pol'), ('sr', 'sl')) for a, b in ((x, y), (y, x))}
    piede = lambda f: Passo(f.a, f.b, -f.x, f.y, -f.g, f.alza, f.rulla) if isinstance(f, Passo) else f
    KD = dict(coda=.15, eventi=[(.245, 'passo'), (.345, 'passo'), (.445, 'passo'), (.545, 'passo'), (.775, 'passo')], fps=30)
    m('ballo_due', 3., [T(0, **SU), *PD, T(1, **SU)], FD, **KD)
    m('ballo_due_s', 3., [T(0, **SU), *[(u, specchio(p)) for u, p in PD], T(1, **SU)], dict(l=[PF['l'], *map(piede, FD['r'][1:])], r=[PF['r'], *map(piede, FD['l'][1:])]), **KD)
    # ------------------------------------------------------------ IN SELLA. Tutto è scritto nello spazio del cavallo: terra a 0, seggio a 1,50 m, staffe a 0,80. La sinistra tiene le redini al pomo, la destra porta l'arma: valgono con ogni arma
    Z = .665; ST = .755; IN = dict(gil=22, gir=22, zl=ST, zr=ST, tl=-6, tr=-6, pugno=.95, pol=(20, 0, -70), gol=(.70, .62, -.40)); PS_ = P2((.325, -.175, 12), (-.325, -.175, -12))
    ALTO = dict(IN, bac=(.0, -.06, Z), bacr=(-3, 0, 0), pet=(4, 0, -4), tes=(3, 0, 3), md=(-.36, -.19, -.40), lama=(-.30, -.16, .94), ml=(.045, -.37, -.36), gor=(-.65, .75, -.20), sr=(0, 0), sl=(0, 0))
    c = lambda u, n, f: math.cos(2 * math.pi * (n * u - f))
    def sm(nome, *a, **k): x = m(nome, *a, **k); x.ferma = True; return x
    def fermo(p, u, t):
        r = onda(u, 3); g = float(liscio(.36, .44, u) * (1 - liscio(.58, .70, u))); p['bac'] = p['bac'] + V(.008 * onda(u, 1), 0, .002 * r); p['pet'] = p['pet'] + V(-1.2 * r, 1.2 * onda(u, 1), 2 * onda(u, 1, .8) + 5 * g); p['tes'] = p['tes'] + V(.8 * r, 1.5 * g, 3 * onda(u, 1, 1.5) + 26 * g); p['sr'] = p['sr'] + V(1.8 * r, 0); p['sl'] = p['sl'] + V(1.8 * r, 0); p['lama'] = p['lama'] + V(.02 * onda(u, 1, .6), .03 * onda(u, 2, .4), 0)
    def passo(p, u, t):      # il bacino segue la schiena del cavallo, le spalle restano ferme
        a = c(u, 2, .10); p['bac'] = p['bac'] + V(.012 * c(u, 1, .2), -.012 * a, -.006 * a); p['bacr'] = p['bacr'] + V(2.6 * a, 2.5 * c(u, 1, .2), 2 * c(u, 1, .45)); p['pet'] = p['pet'] + V(-1.6 * a, -1.5 * c(u, 1, .2), -2 * c(u, 1, .45)); p['ml'] = p['ml'] + V(0, -.018 * c(u, 2, .13), 0); p['lama'] = p['lama'] + V(0, .035 * c(u, 2, .3), 0); p['md'] = p['md'] + V(0, .006 * a, -.006 * c(u, 2, .25))
    def trotto(p, u, t):      # si alza sulle staffe una battuta sì e una no
        a = .5 - .5 * c(u, 1, .10); s_ = float(liscio(0, 1, a)); p['bac'] = p['bac'] + V(0, -.035 * s_, .085 * s_ - .010); p['bacr'] = p['bacr'] + V(4 + 5 * s_, 0, 1.5 * c(u, 1, .3)); p['pet'] = p['pet'] + V(9 + 3 * s_, 0, -1.5 * c(u, 1, .3)); p['tes'] = p['tes'] + V(-2, 0, 0); p['md'] = p['md'] + V(0, -.01, -.035 * s_ + .010 * c(u, 2, .4)); p['ml'] = p['ml'] + V(0, -.01, -.075 * s_); p['lama'] = p['lama'] + V(-.02, .06 * c(u, 2, .35), 0)
    def galoppo(p, u, t):      # in piedi sulle staffe, sedere indietro e staccato dal seggio, busto coricato sul collo: le ginocchia si prendono il salto, testa e petto quasi non si muovono. La lama vola dietro, bassa lungo il fianco
        h = c(u, 1, .86); b = c(u, 1, .12); p['bac'] = p['bac'] + V(0, .105 + .030 * c(u, 1, .5), .105 - .040 * h); p['bacr'] = p['bacr'] + V(35 + 5 * b, 0, 0); p['pet'] = p['pet'] + V(45 + 3.5 * b, 0, 2); p['tes'] = p['tes'] + V(3 - 2 * b, 0, -3); p['ml'] = V(.05, -.33 - .02 * c(u, 1, .58), -.42 + .020 * h)
        p['md'] = V(-.36, .06 + .02 * b, -.47 + .018 * c(u, 1, .0)); p['lama'] = V(-.30, .93 + .03 * b, .16 + .07 * c(u, 1, .05)); p['gor'] = V(-.75, .65, .35)
    for n_, f_, d_ in (('sella_fermo', fermo, 6.), ('sella_passo', passo, 1.), ('sella_trotto', trotto, 1.), ('sella_galoppo', galoppo, 1.)): sm(n_, d_, [T(0, **ALTO)], PS_, ciclo=True, extra=f_, fps=30 if d_ < 2 else 20)
    BUSTO = dict(bac=(.0, -.05, Z + .05), bacr=(11, 0, 0), pet=(20, 0, -4), tes=(1, 0, 2)); PRO = dict(ALTO, **BUSTO)      # da qui partono e qui tornano i colpi: vanno bene a ogni andatura
    SCIA = lambda a, z: [(a, 'scia_inizio'), (.40, 'colpo'), (z, 'scia_fine')]
    # a destra: la lama si carica alta sopra la testa, poi cade di fuori in un mezzo giro largo e finisce bassa accanto alla staffa. Tutto l'arco è di faccia a chi guarda da dietro: la lama mostra il piatto e la scia la segue
    sm('sella_colpo1', .55, [T(0, **PRO), T(.14, bac=(.01, -.05, Z + .06), bacr=(4, 2, 6), pet=(4, 5, -14), tes=(4, 0, 0), md=(-.54, -.32, .12), lama=(.10, .16, .98), gor=(-.6, .5, -.6), sr=(10, 0)), T(.24, bac=(.015, -.05, Z + .06), pet=(4, 6, -22), md=(-.56, -.24, .28), lama=(.34, .28, .90)),
        T(.33, bac=(-.02, -.07, Z + .02), bacr=(7, -5, -4), pet=(12, -14, -18), tes=(6, -4, 0), md=(-.64, -.14, .08), lama=(-.70, .05, .71), sr=(6, 6)), T(.41, bac=(-.055, -.08, Z - .02), bacr=(9, -12, -6), pet=(20, -33, -14), tes=(8, -8, 0), md=(-.60, -.12, -.16), lama=(-.97, -.08, -.20), sr=(0, 8)),
        T(.49, bac=(-.06, -.08, Z - .03), pet=(22, -35, -8), md=(-.56, -.17, -.32), lama=(-.76, -.16, -.63)), T(.57, bacr=(9, -11, -2), pet=(22, -28, -2), md=(-.50, -.26, -.38), lama=(-.52, -.38, -.77)), T(.69, bac=(-.03, -.085, Z + .01), pet=(18, -14, 4), tes=(4, -2, 0), md=(-.42, -.33, -.38), lama=(-.38, -.86, -.34), sr=(0, 2)),
        T(.83, pet=(14, -4, 2), md=(-.38, -.32, -.34), lama=(-.32, -.66, .68)), T(1, **PRO)], PS_, coda=.12, eventi=SCIA(.25, .55))
    # a sinistra: la mano passa sopra il collo del cavallo, il corpo si piega dall'altra parte e il taglio scende davanti e scorre indietro
    sm('sella_colpo2', .55, [T(0, **PRO), T(.14, bac=(.0, -.05, Z + .06), bacr=(4, -1, -2), pet=(4, -3, -12), tes=(4, 0, 6), md=(-.40, -.22, .06), lama=(-.42, .18, .89), gor=(-1, .2, 0), sr=(12, 0)), T(.24, bac=(-.005, -.06, Z + .06), pet=(6, -2, -8), md=(-.32, -.28, .12), lama=(-.20, .16, .97)),
        T(.33, bac=(.025, -.07, Z + .03), bacr=(7, 5, 6), pet=(14, 13, 12), tes=(6, 4, 0), md=(-.12, -.42, .06), lama=(.72, -.05, .69), sr=(8, 10)), T(.41, bac=(.055, -.08, Z), bacr=(9, 11, 12), pet=(20, 28, 24), tes=(8, 8, 4), md=(.04, -.46, -.10), lama=(.97, -.10, -.20), sr=(6, 16)),
        T(.49, bac=(.06, -.08, Z - .01), pet=(22, 30, 28), md=(.12, -.44, -.22), lama=(.74, -.14, -.65)), T(.57, pet=(22, 24, 26), md=(.10, -.44, -.26), lama=(.48, -.44, -.76)), T(.69, bac=(.03, -.085, Z + .01), bacr=(8, 5, 8), pet=(18, 12, 14), tes=(4, 2, 2), md=(-.06, -.46, -.20), lama=(.26, -.93, -.25), sr=(4, 8)),
        T(.83, pet=(16, 4, 4), md=(-.26, -.36, -.26), lama=(-.10, -.68, .72), gor=(-.8, .5, -.1)), T(1, **PRO)], PS_, coda=.12, eventi=SCIA(.25, .55))
    # il giro sopra la testa: la lama fa un cerchio intero, larga e piatta, e finisce aperta sul fianco
    sm('sella_colpo3', .80, [T(0, **PRO), T(.11, bac=(.0, -.07, Z + .06), bacr=(2, 0, 6), pet=(4, 4, 16), tes=(2, 0, 0), sr=(10, 6), md=(-.22, -.34, .10), lama=(.30, -.10, .95), gor=(-1, .2, 0)), T(.21, bac=(.03, -.06, Z + .06), bacr=(4, 5, 12), pet=(6, 12, 34), tes=(2, 2, -4), md=(-.18, -.36, .30), lama=(.95, -.12, -.12)), T(.30, bacr=(4, 2, 8), pet=(5, 6, 22), md=(-.26, -.42, .38), lama=(.62, -.36, .70), sr=(14, 4)),
        T(.37, bacr=(4, 0, 0), pet=(5, -2, 2), tes=(-2, 0, 0), md=(-.42, -.46, .32), lama=(-.16, -.46, .87), sr=(14, 6), gor=(-.8, .4, -.1)), T(.44, bacr=(6, -4, -8), pet=(9, -10, -16), md=(-.58, -.36, .14), lama=(-.80, -.34, .50), sr=(8, 8)),
        T(.52, bac=(-.04, -.07, Z + .02), bacr=(7, -8, -12), pet=(13, -20, -28), tes=(4, -4, 10), md=(-.60, -.20, -.10), lama=(-.97, -.06, -.22), sr=(2, 6), gor=(-.6, .5, -.5)), T(.60, pet=(14, -20, -30), md=(-.56, -.18, -.18), lama=(-.86, .02, -.50)), T(.74, bac=(-.02, -.06, Z + .04), pet=(14, -10, -18), md=(-.48, -.24, -.24), lama=(-.86, -.36, .36), gor=(-.65, .7, -.2)), T(.87, pet=(17, -2, -8), md=(-.40, -.20, -.34), lama=(-.50, -.22, .84)), T(1, **PRO)], PS_, coda=.15, eventi=SCIA(.20, .60))
    sm('sella_colpito', .45, [T(0, **PRO), T(.22, bac=(.02, -.02, Z + .01), bacr=(-7, 3, 5), pet=(-16, 7, 14), tes=(-20, 8, -6), md=(-.46, -.10, -.22), lama=(-.50, .10, .86), ml=(.10, -.30, -.28), sr=(10, 0), sl=(8, 0)), T(.50, pet=(4, 2, 2), tes=(10, 0, 4)), T(1, **PRO)], PS_, coda=.1)
    # salire e scendere dal fianco sinistro del cavallo: piede nella staffa, spinta, la gamba destra scavalca la groppa. 0,6 secondi (docs/14.1)
    TERRA = dict(bac=(.60, .02, -.06), bacr=(4, 0, -34), pet=(8, 0, -46), tes=(0, 0, -40), md=(-.40, .02, -.42), lama=(-.46, .70, .54), gor=(-.6, .8, -.2), ml=(-.10, -.40, .10), gol=(.7, .5, -.5), pugno=.9, pol=(0, 0, 0), gil=0, gir=0, zl=0, zr=0, tl=0, tr=0, sr=(0, 0), sl=(0, 0))
    SU_ = [T(.0, **TERRA), T(.20, bac=(.56, -.02, -.03), bacr=(8, 0, -40), pet=(20, 0, -44), zl=ST, zr=0, gil=30), T(.48, bac=(.30, -.03, Z - .10), bacr=(26, 14, -24), pet=(40, 12, -30), tes=(-10, 0, 10), ml=(.0, -.42, -.40), zr=1.05, tr=20, md=(-.36, -.02, -.20)), T(.66, bac=(.12, -.05, Z + .10), bacr=(20, 6, -10), pet=(30, 6, -14), zr=1.62, tr=20, gir=10), T(.84, bac=(.01, -.06, Z + .05), bacr=(4, 0, 0), pet=(10, 0, -4), zr=1.00, gir=22, zl=ST, tr=0), T(1, **ALTO)]
    sm('sella_sale', .6, SU_, dict(l=[(.66, -.20, -50), Passo(.0, .22, .325, -.175, -20, .10, .2), Passo(.55, .9, .325, -.175, 12, .0, .0)], r=[(.52, .16, -70), Passo(.22, .60, .30, .52, -30, .0, .0), Passo(.60, .74, -.30, .42, -20, .0, .0), Passo(.74, 1.0, -.325, -.175, -12, .0, .0)]))
    sm('sella_scende', .6, [T(0, **ALTO), T(.18, bac=(.03, -.06, Z + .08), bacr=(18, 4, -8), pet=(28, 4, -12), zr=1.05, zl=ST, tr=10), T(.36, bac=(.16, -.05, Z + .08), bacr=(24, 10, -16), pet=(34, 10, -20), zr=1.62, tr=20, ml=(.0, -.42, -.40)), T(.58, bac=(.42, -.02, Z - .22), bacr=(14, 6, -20), pet=(24, 4, -24), zr=.80, zl=ST, tr=10), T(.80, bac=(.60, .02, -.13), bacr=(10, 0, -20), pet=(20, 0, -20), tes=(8, 0, 0), zr=0, tr=0, zl=.30), T(1, **dict(TERRA, bacr=(3, 0, -12), pet=(4, 0, -14), tes=(2, 0, 0), ml=(.32, -.06, -.55)))],
        dict(l=[(.325, -.175, 12), Passo(.58, .98, .72, -.14, 6, .02, .3)], r=[(-.325, -.175, -12), Passo(.02, .24, -.30, .40, -20, .0, .0), Passo(.24, .46, .30, .50, -30, .0, .0), Passo(.46, .80, .48, .14, -36, .0, .3)]), coda=.1)
    return list(M.values())
