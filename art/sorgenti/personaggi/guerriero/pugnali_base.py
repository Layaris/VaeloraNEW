# Copia ferma dei pugnali di allora: la spada del Ninja (spada_ninja.py) nasce da qui. I pugnali nuovi stanno in pugnali.py.
"""Le mosse del Ninja con due pugnali. Lo scheletro, i passi di corsa e camminata, le frenate, i colpi subiti e i tempi della simulazione sono quelli di movimenti.py; qui cambiano corpo, braccia e attacchi.
Destra con la presa dritta: allunga il braccio e disegna gli archi. Sinistra con la presa rovesciata, la lama che esce dal mignolo: para lungo l'avambraccio, aggancia, colpisce all'indietro. Così le due lame non fanno mai la stessa cosa e la figura si riconosce da lontano.
La serie è una frase sola: il busto non si ferma e non torna mai indietro. Destra col passo incrociato, sinistra di gancio, tutte e due incrociate in affondo, giro intero che le riapre, doppio montante dal basso che solleva il nemico."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio, urto
ELSA, LAMA, COPPIA = .0, 0., -1      # niente presa a due mani; -1: a sinistra la lama esce dal lato del mignolo
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 2,35 = 0,43 s
RITMI = dict(attacco1=(.38, .40), attacco2=(.38, .40), attacco3=(.50, .40), attacco4=(.45, .40), attacco5=(.70, .40))
CODA = .42
FERMO = dict(bac=(.045, .012, -.045), bacr=(-2, -5, 6), pet=(4, 4, 3), tes=(4, -1.5, -5), md=(-.262, -.07, -.560), lama=(-.12, -.64, -.76), ml=(.175, -.270, -.365), lamas=(.58, .70, -.42), gor=(-.18, .98, -.1), gol=(.38, .90, -.25), pugno=.9)
PF = dict(l=(.125, .035, 26), r=(-.190, -.150, -22))
GUARDIA = dict(bac=(-.015, .055, -.225), bacr=(15, 0, -30), pet=(31, 0, -36), tes=(-3, 0, -4), md=(-.455, -.18, -.19), lama=(-.81, -.37, .45), ml=(.31, -.42, -.13), lamas=(.93, -.06, -.36), gor=(-.80, .62, -.30), gol=(.80, .35, -.62), pugno=.9, tr=4, tl=26)      # il peso è sul piede dietro, quello davanti sfiora terra con la punta. Mani larghe: da dietro le due lame escono dalla sagoma
PG = dict(l=(.12, -.33, -4), r=(-.15, .20, -58))
VIA = ('ruota_tempesta', 'carica_leone', 'fendente_sole', 'furia', 'colpo_spaccaguardia', 'urlo_guerra', 'pestone_sismico', 'lama_ardente', 'pelle_bronzo', 'spirito_indomito', 'affondo_ruggente')      # le abilità del Guerriero non servono a lui
def riposo(p, u, t):
    """Fermo: peso su una gamba, spalle morbide, le lame basse. Respira corto; a metà si guarda alle spalle e il pugnale destro fa un mezzo giro nella mano."""
    w = 2 * math.pi * u; s = math.sin(3 * w); e = math.sin(3 * w - .9); f = float(liscio(.36, .46, u) * (1 - liscio(.60, .72, u))); g = float(liscio(.40, .47, u) * (1 - liscio(.66, .78, u)))
    p['bac'] = p['bac'] + V(.012 * math.sin(w) - .030 * f, .006 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) + 2.5 * f, 1.2 * math.sin(w + .5) + 5 * f)
    p['pet'] = p['pet'] + V(-1.4 * s, -.6 * math.sin(w + .4) - 2 * g, 1.2 * math.sin(w + .9) + 13 * g); p['tes'] = p['tes'] + V(.8 * e, .6 * math.sin(w + 2), 2.4 * math.sin(w + 2.2) + 38 * g)
    p['sr'] = p['sr'] + V(2.0 * e, 0); p['sl'] = p['sl'] + V(2.0 * e, 0); p['md'] = p['md'] + V(-.004 * e, .010 * math.sin(w + 1), .006 * e); p['ml'] = p['ml'] + V(.005 * e, .010 * math.sin(w + .4), .006 * e); p['lama'] = p['lama'] + V(-.10 * g, .05 * math.sin(w + 1.6), .22 * g)
def allerta(p, u, t):
    """Guardia: mai fermo. Rimbalza sugli avampiedi, il peso va da un piede all'altro, le punte disegnano piccoli cerchi."""
    w = 2 * math.pi * u; m = 6 * w; b = math.sin(m); r = math.sin(m - .9); a = math.sin(w); c = math.sin(2 * w + .6)
    p['bac'] = p['bac'] + V(.016 * c, .026 * a, .012 * b); p['bacr'] = p['bacr'] + V(1.6 * a, 1.2 * c, 2.6 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(1.4 * r - 1.6 * a, 1.0 * c, 3.4 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.2 * r + 1.4 * a, .8 * c, -3.0 * math.sin(2 * w - .5))
    p['md'] = p['md'] + V(.012 * math.cos(m / 2), .014 * a, .012 * r); p['ml'] = p['ml'] + V(.014 * math.sin(m / 2 + .8), .012 * math.sin(2 * w), .012 * math.sin(m - 1.4)); p['lama'] = p['lama'] + V(.10 * math.cos(m / 2 + .5), 0, .10 * math.sin(m / 2 + .5)); p['lamas'] = p['lamas'] + V(0, .10 * math.sin(m / 2), .06 * math.cos(m / 2))
def cammina(f):
    """Camminata: la stessa strada dei piedi, corpo più basso e sciolto; le due braccia pendono e dondolano al contrario delle gambe, la destra uguale alla sinistra mezzo giro dopo."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; s2 = math.sin(2 * a - 1.1); p['bac'] = p['bac'] + V(0, 0, -.020); p['pet'] = p['pet'] + V(5, 0, 0); p['tes'] = p['tes'] + V(1, 0, 0)
        for k, seg, l in (('ml', 1, math.cos(a - .30)), ('md', -1, -math.cos(a - .30))): p[k] = V(seg * (.300 + .012 * l), -.070 + .175 * l, -.565 + .030 * l * l + .008 * s2)
        d = math.cos(a - 1.0); p['gol'], p['gor'] = V(.45, .95, .0), V(-.50, .95, .0); p['lama'] = norm(V(-.22, -.74 + .16 * d, -.62 - .10 * d)); p['lamas'] = norm(V(.18, .82 + .12 * d, -.52 + .14 * d)); p['sr'], p['sl'] = V(1.2 * s2, -9 * math.cos(a - .30)), V(1.2 * s2, 9 * math.cos(a - .30)); p['pugno'] = V(.9); p['rollio'] = p['rollio'] * 0
    return g
def corre(f):
    """Corsa bassa: busto buttato avanti, testa alta, gomiti piegati e stretti; le lame restano dietro, contro gli avambracci, e non tagliano mai la strada alle gambe."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); s2 = math.sin(2 * a - .9); b = urto(u, .10, .17); p['bac'] = p['bac'] + V(0, 0, -.045); p['pet'] = p['pet'] * V(1, .8, .8) + V(9, 0, 0); p['tes'] = p['tes'] + V(3, 0, 0); p['bacr'] = p['bacr'] + V(3, 0, 0)
        for k, seg, l in (('ml', 1, -q), ('md', -1, q)): p[k] = V(seg * (.325 - .035 * max(l, 0)), .020 - .165 * l, -.335 + .055 * max(l, 0) - .035 * max(-l, 0) + .010 * s2 - .018 * b)      # l 1 = quel braccio avanti
        p['gor'], p['gol'] = V(-.70, .80, .10), V(.70, .80, .10); d = math.cos(a - .75); p['lama'] = norm(V(-.52, -.38 - .20 * d, -.70 - .10 * b)); p['lamas'] = norm(V(.42, .74 + .16 * d, -.46 - .10 * b)); p['sr'], p['sl'] = V(-2 - 2 * b, 12 * q), V(-2 - 2 * b, -12 * q); p['pugno'] = V(1.); p['rollio'] = p['rollio'] * 0
    return g
def colpi(M):
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, tagli, giri=0, **k):
        """giri: gradi interi già fatti dalla mossa prima, da togliere perché i conti ripartano da zero."""
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; fine = T(1 + CODA * .92 / d, **con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)); G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2]); a = 1 + .10 / d; b = 1 + .36 / d; q = (a + b) / 2; primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r')
        piedi = dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]); gi = k.pop('fineg', 0)
        piedi[primo].append(Passo(a, q + .02 / d, *G(primo)[:2], G(primo)[2] + gi, .06, .5)); piedi[dopo].append(Passo(q, b, *G(dopo)[:2], G(dopo)[2] + gi, .05, .5))
        if gi: fine = T(fine[0], **{**fine[1], **{x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')}, **{x: tuple(V(*GUARDIA[x])) for x in ('md', 'ml', 'lama', 'lamas')}})
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, fine], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0085; x.tagli = tagli; M[n] = prima = x; x.giri = gi
        if prima is not None and x.viene:       # riparte da zero: i giri interi si tolgono, il perno del piede diventa la sua posizione
            y = M[x.viene[0]]; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
    R = lambda a, *v: tuple(mv.rz(math.radians(a)) @ V(*v))
    # Il ritorno di ogni colpo è già la partenza del prossimo: finito il taglio l'altra mano si carica, il bacino continua a girare e il piede si stacca. Si sta fermi solo dopo il quinto
    # 1: il destro si carica dietro la spalla, il piede destro incrocia davanti e la lama taglia in diagonale; intanto la sinistra passa dietro e sale
    m('attacco1', [T(.15, bac=(-.03, .04, -0.260), bacr=(9, 0, -46), pet=(15, -6, -68), tes=(4, 0, -4), md=(-.47, .06, .21), lama=(-.44, .48, .76), ml=(.24, -.44, -.12), lamas=(.92, .0, -.40), sr=(14, -8), gor=(-.9, .4, -.1), gol=(.8, .2, -.6), tl=0, tr=10), T(.27, bac=(-.01, -.03, -0.300), bacr=(11, 0, -24), pet=(17, -2, -36), md=(-.47, -.20, .25), lama=(-.66, -.02, .75), sr=(12, 0)),
        T(.335, md=(-.31, -.43, .17), lama=(-.46, -.62, .63)), T(.40, bac=(.01, -.10, -0.360), bacr=(14, 2, 12), pet=(26, 5, 20), tes=(2, 0, 6), md=(-.10, -.57, -.02), lama=(-.14, -.98, -.02), ml=(.36, -.26, -.18), lamas=(.72, .44, -.54), sr=(2, 10)), T(.49, bacr=(14, 2, 26), pet=(27, 7, 44), md=(.18, -.47, -.23), lama=(.58, -.66, -.47), ml=(.42, -.10, -.16), lamas=(.50, .72, -.48)),
        T(.62, bac=(.03, -.10, -0.370), bacr=(13, 2, 38), pet=(27, 8, 60), tes=(2, 0, 2), md=(.31, -.34, -.25), lama=(.78, -.46, -.42), ml=(.50, .06, -.02), lamas=(.42, .88, -.20), sl=(4, -8), tl=0),
        T(.80, bac=(.055, -.07, -0.320), bacr=(11, 1, 47), pet=(22, 6, 73), tes=(2, 0, -4), md=(.27, -.27, -.28), lama=(.90, -.10, -.42), ml=(.49, .17, .13), lamas=(.34, .92, .16), sl=(10, -10), tl=16), T(1, bac=(.05, -.05, -0.280), bacr=(10, 0, 49), pet=(18, 4, 76), tes=(2, 0, -10), md=(.16, -.27, -.31), lama=(.68, -.60, -.42), ml=(.44, .16, .24), lamas=(.40, .80, .44), sr=(2, 2), sl=(14, -6), tl=34)],
        [], [Passo(.04, .37, .02, -.66, 26, .07, .8)], (.25, .58), dict(r=[(.24, .58)]))
    # 2: il busto si svolge al contrario: fendente di sinistro dall'alto con la lama rovesciata, largo. Il piede sinistro passa e l'altro lo raggiunge sotto il corpo: gambe raccolte, ginocchia basse
    m('attacco2', [T(.14, bac=(.03, -.06, -0.300), bacr=(11, 0, 34), pet=(18, 4, 54), tes=(3, 0, -4), md=(-.04, -.34, -.32), lama=(.24, -.88, -.40), gol=(.9, .3, .1), gor=(-.7, .4, -.6), ml=(.50, -.06, .26), lamas=(.86, .32, .40), sl=(12, 0)), T(.27, bac=(.01, -.10, -0.330), bacr=(12, -1, 12), pet=(20, 0, 22), md=(-.24, -.24, -.32), lama=(-.14, -.90, .42), ml=(.47, -.32, .10), lamas=(.97, -.24, .02)),
        T(.40, bac=(-.01, -.14, -0.370), bacr=(13, -2, -12), pet=(24, -6, -18), tes=(4, 0, -2), gor=(-.5, .8, -.4), ml=(.12, -.58, -.06), lamas=(.52, -.80, -.30), sl=(2, 10), md=(-.40, -.10, -.30), lama=(-.52, -.50, .69), tl=0), T(.49, bacr=(13, -2, -28), pet=(26, -8, -44), ml=(-.18, -.50, -.16), lamas=(-.42, -.84, -.34), md=(-.47, .0, -.24), lama=(-.66, -.16, .73)),
        T(.62, bac=(-.03, -.14, -0.410), bacr=(15, -3, -40), pet=(30, -9, -62), tes=(0, 0, -2), ml=(-.33, -.33, -.20), lamas=(-.90, -.34, -.28), md=(-.51, .08, -.12), lama=(-.72, .24, .65), gor=(-.6, .75, -.2), sr=(4, -8)),
        T(.80, bac=(-.03, -.12, -0.380), bacr=(14, -2, -36), pet=(27, -5, -56), tes=(0, 0, 0), ml=(-.12, -.42, -.14), lamas=(-.36, -.86, -.36), md=(-.54, .10, .02), lama=(-.66, .42, .62), sr=(10, -10), sl=(0, 6), tr=28), T(1, bac=(-.01, -.11, -0.310), bacr=(12, 0, -24), pet=(22, 0, -34), tes=(1, 0, -2), ml=(.24, -.48, -.02), lamas=(.72, -.64, -.28), md=(-.55, .02, .10), lama=(-.76, .16, .63), gol=(.9, .2, -.4), sr=(8, -8), sl=(4, 0), tr=36)],
        [Passo(.0, .34, .13, -.80, -16, .08, .8)], [Passo(.38, .66, -.09, -.60, -46, .05, .5)], (.24, .58), dict(l=[(.23, .58)]), destro=False)
    # 3: le due lame partono larghe, alte sulle spalle, si incrociano davanti al petto del nemico ed escono dai due fianchi. Affondo lungo; poi, incrociate, trascinano il corpo nel giro
    m('attacco3', [T(.12, bac=(.0, -.09, -.26), bacr=(11, 0, -12), pet=(19, 0, -14), tes=(2, 0, -2), md=(-.55, -.10, .14), lama=(-.86, -.10, .50), ml=(.48, -.24, .12), lamas=(.95, .12, -.16), gor=(-.9, .3, -.2), gol=(.95, .1, -.2), sr=(10, -4), sl=(10, -4)),
        T(.26, bac=(.0, -.12, -.29), bacr=(13, 0, -4), pet=(24, 0, -4), md=(-.52, -.28, .10), lama=(-.90, -.36, .26), ml=(.51, -.29, .08), lamas=(.95, -.16, -.18), sr=(6, 0), sl=(6, 0)),
        T(.40, bac=(.0, -.18, -.34), bacr=(17, 0, 0), pet=(33, 0, 0), tes=(-4, 0, 0), md=(-.13, -.60, -.03), lama=(-.42, -.90, .06), ml=(.15, -.58, -.08), lamas=(.60, -.74, -.28), sr=(4, 10), sl=(4, 10), gor=(-.7, .3, -.7), gol=(.7, .3, -.7)),
        T(.49, bac=(.0, -.20, -.36), bacr=(18, 0, -2), pet=(36, 0, -3), md=(.16, -.50, -.12), lama=(.70, -.68, -.16), ml=(-.12, -.50, -.20), lamas=(-.58, -.72, -.36)),
        T(.62, bac=(.0, -.20, -.37), bacr=(18, 0, -8), pet=(36, 0, -12), tes=(-6, 0, 0), md=(.28, -.37, -.17), lama=(.90, -.36, -.18), ml=(-.26, -.35, -.26), lamas=(-.95, -.14, -.26)),
        T(.80, bac=(.01, -.16, -.33), bacr=(15, 0, -26), pet=(29, 0, -36), tes=(-2, 0, -10), md=(.22, -.40, -.14), lama=(.86, -.50, .04), ml=(-.14, -.40, -.24), lamas=(-.66, -.62, -.42), tr=10, tl=20),
        T(1, bac=(.02, -.12, -.27), bacr=(11, 0, -62), pet=(20, 0, -78), tes=(0, 0, -42), md=R(-78, .06, -.42, -.14), lama=R(-78, .60, -.78, .16), ml=R(-78, .02, -.38, -.24), lamas=R(-78, .16, -.72, -.66), gol=(.8, .3, -.5), gor=(-.6, .2, -.8), sr=(0, 6), sl=(0, 6), tl=40, yr=-26)],
        [Passo(.36, .64, .17, -.62, 26, .05, .7)], [Passo(.0, .39, -.15, -1.20, -8, .09, .8)], (.24, .60), dict(r=[(.23, .60)], l=[(.24, .60)]))
    # 4: giro intero sul piede destro con l'altro ginocchio raccolto; le braccia si aprono e le lame tagliano a due altezze. Atterra largo, gambe aperte ai lati, e il peso scende già verso l'ultimo colpo
    m('attacco4', [T(.12, bac=(.01, -.09, -.23), bacr=(8, 2, -118), pet=(14, 4, -134), tes=(0, 0, -100), md=R(-134, -.12, -.44, -.14), lama=R(-134, .22, -.92, .30), ml=R(-134, .12, -.38, -.22), lamas=R(-134, .52, -.56, -.62), gor=(-.4, .7, -.4), sr=(0, 0), sl=(0, 0)),
        T(.25, bac=(.0, -.08, -.21), bacr=(8, 3, -182), pet=(12, 5, -196), tes=(0, 0, -178), md=R(-196, -.42, -.34, .02), lama=R(-196, -.52, -.72, .46), ml=R(-196, .34, -.32, -.30), lamas=R(-196, .90, -.18, -.40), gor=(-.7, .4, -.4)),
        T(.40, bac=(.0, -.09, -.23), bacr=(10, 2, -262), pet=(15, 4, -272), tes=(2, 0, -290), md=R(-272, -.54, -.18, .08), lama=R(-272, -.88, -.34, .32), ml=R(-272, .44, -.20, -.36), lamas=R(-272, .95, .08, -.30), sr=(2, -6), gor=(-.9, .1, -.4)),
        T(.52, bac=(.0, -.08, -.30), bacr=(14, 0, -318), pet=(22, 1, -326), tes=(2, 0, -344), md=R(-326, -.55, -.05, .09), lama=R(-326, -.95, .16, .26), ml=R(-326, .46, -.12, -.35), lamas=R(-326, .92, .30, -.26)),
        T(.66, bac=(.0, -.06, -.37), bacr=(17, 0, -350), pet=(28, 0, -354), tes=(0, 0, -359), md=R(-354, -.56, -.02, -.08), lama=R(-354, -.96, .26, .08), gor=(-.6, .8, -.1), gol=(.6, .8, -.1), ml=R(-354, .52, -.08, -.14), lamas=R(-354, .90, .40, -.20)),
        T(.82, bac=(.0, -.03, -.41), bacr=(21, 0, -360), pet=(38, 0, -360), tes=(-6, 0, -360), md=(-.50, .02, -.28), lama=(-.88, .06, -.46), ml=(.48, .0, -.30), lamas=(.72, .52, -.46)),
        T(1, bac=(.0, -.01, -.45), bacr=(24, 0, -360), pet=(47, 0, -360), tes=(-10, 0, -360), md=(-.36, -.16, -.42), lama=(-.52, -.44, -.73), ml=(.35, -.15, -.41), lamas=(.52, .34, -.78), sr=(-2, 4), sl=(-2, 4)),
        T(.10, yr=-120, tl=0), T(.22, yr=-176), T(.36, yr=-236), T(.48, yr=-288), T(.58, yr=-300), T(.80, yr=0)],
        [Passo(.0, .56, .27, -.80, -330, .26, .8)], [Passo(.58, .80, -.27, -.76, -400, .04, .6)], (.24, .54), dict(r=[(.24, .54)], l=[(.24, .54)]), fineg=-360)
    # 5: da sotto in su: si schiaccia, poi gambe, busto e braccia salgono insieme e le due lame aprono verso l'alto; un piccolo stacco, atterra basso e largo con le lame aperte
    m('attacco5', [T(.10, bac=(.0, -.01, -.46), bacr=(25, 0, 0), pet=(51, 0, 0), tes=(-12, 0, 0), md=(-.20, -.33, -.41), lama=(-.10, -.80, -.58), ml=(.18, -.32, -.375), lamas=(.28, .04, -.94), gor=(-.7, .5, -.5), gol=(.7, .5, -.5), zl=0, zr=0),
        T(.23, bac=(.0, -.03, -.44), bacr=(24, 0, 0), pet=(48, 0, 0), tes=(-14, 0, 0), md=(-.08, -.41, -.40), lama=(.14, -.90, -.38), ml=(.08, -.38, -.38), lamas=(-.10, -.46, -.86), sr=(0, 6), sl=(0, 6)),
        T(.32, bac=(.0, -.09, -.26), bacr=(12, 0, 0), pet=(26, 0, 0), tes=(-8, 0, 0), md=(-.10, -.58, -.16), lama=(.02, -.96, .10), ml=(.09, -.55, -.18), lamas=(.0, -.80, -.60)),
        T(.40, bac=(.0, -.13, .02), bacr=(1, 0, 0), pet=(2, 0, 0), tes=(-6, 0, 0), md=(-.17, -.52, .20), lama=(-.14, -.60, .78), ml=(.17, -.50, .18), lamas=(.26, -.94, -.20), sr=(12, 6), sl=(12, 6), gor=(-.9, -.1, -.4), gol=(.9, -.1, -.4)),
        T(.48, bac=(.0, -.15, .13), bacr=(-6, 0, 0), pet=(-14, 0, 0), tes=(-10, 0, 0), md=(-.34, -.30, .42), lama=(-.40, -.06, .91), ml=(.34, -.30, .40), lamas=(.70, -.70, -.12), sr=(20, 0), sl=(20, 0)),
        T(.58, bac=(.0, -.16, .0), bacr=(-2, 0, 0), pet=(-10, 0, 0), tes=(-6, 0, 0), md=(-.47, -.16, .32), lama=(-.62, .26, .74), ml=(.47, -.16, .30), lamas=(.93, -.24, -.28), sr=(12, -4), sl=(12, -4)),
        T(.72, bac=(.0, -.13, -.44), bacr=(18, 0, -6), pet=(33, 0, -8), tes=(-14, 0, 0), md=(-.50, -.04, .08), lama=(-.78, .36, .50), ml=(.50, -.08, .06), lamas=(.92, .10, -.38), sr=(4, -4), sl=(4, -4)),
        T(.92, bac=(.0, -.11, -.41), bacr=(16, 0, -12), pet=(30, 0, -16), tes=(-10, 0, 0), md=(-.49, -.04, .02), lama=(-.84, .24, .48), ml=(.47, -.14, .0), lamas=(.92, .12, -.38)),
        T(1.10, bac=(.0, -.05, -.26), bacr=(10, 0, -26), pet=(20, 0, -34), tes=(0, 0, 0), md=(-.40, -.16, -.18), lama=(-.62, -.70, .36), ml=(.24, -.38, -.12), lamas=(.90, .06, -.44), sr=(0, 0), sl=(0, 0))],
        [Passo(.30, .66, .15, -1.34, 2, .20, .7)], [Passo(.33, .70, -.20, -.66, -40, .20, .8)], (.28, .56), dict(r=[(.27, .56)], l=[(.28, .56)]))
    for n in RITMI: M[n].eventi.append((dict(attacco3=.40, attacco4=.42, attacco5=.68).get(n, .36), 'passo'))
def braccia(m, pose, **resto):
    """Riscrive solo braccia e lame di una mossa: il corpo resta quello. Tutto nel mondo, come in ogni posa."""
    g = {}
    for t, d in pose:
        for k, v in d.items(): g.setdefault(k, []).append((t * m.durata, np.atleast_1d(np.array(v, float))))
    for k, L in g.items():
        R = [eul(m._v('pet', np.array([t]))[0]) for t, _ in L]; m.can[k] = ([t for t, _ in L], [(norm(v) if k in ('lama', 'lamas') else v) @ r if k in ('md', 'ml', 'lama', 'lamas') else v for (t, v), r in zip(L, R)])
    for k, v in resto.items(): m.can[k] = ([0.], [np.atleast_1d(np.array(v, float))])
def tutte():
    passo, corsa, R0 = mv.passo, mv.corsa, mv.Registrata
    def registrata(nome, *a, **k):      # a terra la lama rovesciata si stende lungo il suolo, o la punta ci finirebbe dentro
        if nome == 'caduta': k['mondo'] = {**k['mondo'], 'lamas': [(.14, None), (.24, (.80, .30, .54)), (.34, (.86, .42, .36)), (.52, (.86, .42, .36)), (.56, (.78, .36, .52)), (.60, (.66, .30, .74)), (.63, (.66, .20, .76)), (.66, (.66, .10, .78)), (.69, (.72, .0, .72)), (.74, (.80, -.10, .58)), (.84, (.86, -.10, .42)), (.97, None)]}
        if nome == 'morte': k['mondo'] = {**k['mondo'], 'lamas': [(.40, None), (.58, (.70, .40, .55)), (.72, (.80, .55, .16)), (1, (.80, .55, .16))]}
        return R0(nome, *a, **k)
    mv.Registrata = registrata
    for k in ('FERMO', 'GUARDIA', 'PG', 'PF', 'riposo', 'allerta'): setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: cammina(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, **k: corre(lambda *a: corsa(*a, **k))(p, u, t); M = {m.nome: m for m in mv.tutte() if m.nome not in VIA}; colpi(M); ritocca(M); mv.Registrata = R0; return list(M.values())
def ritocca(M):
    A = lambda F, **k: {x: F[x] for x in ('md', 'ml', 'lama', 'lamas')} | k
    for n, m in M.items():
        if not n.startswith(('arresto', 'ferma_')): continue
        F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)       # frenando le braccia si aprono e scendono, poi tornano al loro posto passando appena oltre
        braccia(m, [T(0, md=(-.36, .06, -.42), ml=(.36, .06, -.42), lama=(-.44, -.82, -.30) if n.endswith('g') else (-.40, -.42, -.80), lamas=(.36, .74, -.56)), T(.30, md=V_('md', -.12, .02, .14), ml=V_('ml', .12, .04, .12), lama=(-.62, -.76, .12) if n.endswith('g') else (-.62, -.52, -.58), lamas=(.62, .56, -.54)), T(.58, md=V_('md', -.05, -.05, .04), ml=V_('ml', .04, -.04, .03)), T(.80, **A(F, md=V_('md', .01, .0, -.02), ml=V_('ml', .0, .0, -.02))), T(1.0, **A(F))], gor=F['gor'], gol=F['gol'], pugno=1)
    # colpito: le mani restano chiuse sulle lame e seguono il petto; si aprono con il colpo, la sinistra torna un attimo dopo la destra
    G0 = eul(V(*GUARDIA['pet']))
    for n, k in (('colpito', 1.), ('colpito_dietro', .8), ('colpito_sinistra', .9), ('colpito_destra', .9), ('colpito_forte', 1.4)):
        m = M[n]; f = m.can['bac'][0][-1] / m.durata; tempi = (.12, .27, .50, .76, 1.02) if n == 'colpito_forte' else (.20, .46, .85)
        def q(t, a, b):
            R = eul(m._v('pet', np.array([t * m.durata]))[0]) @ G0.T; g = {x: V(*GUARDIA[x]) for x in ('md', 'ml', 'lama', 'lamas')}
            return T(t, md=R @ (g['md'] + V(-.10, .06, .10) * a), lama=norm(R @ (g['lama'] + V(-.30, .10, .15) * a)), ml=R @ (g['ml'] + V(.08, .05, .08) * b), lamas=norm(R @ (g['lamas'] + V(.0, .0, .12) * b)))
        A_ = {3: (1, .75, .2), 5: (.7, 1, .8, .4, .1)}[len(tempi)]; B_ = {3: (.8, 1, .35), 5: (.5, 1, 1, .6, .2)}[len(tempi)]
        braccia(m, [T(0, **{x: GUARDIA[x] for x in ('md', 'ml', 'lama', 'lamas')}), *(q(t, a * k, b * k) for t, a, b in zip(tempi, A_, B_)), T(f, **{x: GUARDIA[x] for x in ('md', 'ml', 'lama', 'lamas')})], gor=GUARDIA['gor'], gol=GUARDIA['gol'], pugno=1)
