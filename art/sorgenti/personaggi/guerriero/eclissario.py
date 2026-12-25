"""Le mosse dell'Eclissario: spada nella destra, magia nella sinistra. Le due mani non fanno mai la stessa cosa: una taglia, l'altra afferra, spinge o chiama.
Si riconosce da lontano: sta dritto e lento, quasi fermo, poi scatta. La spada riposa bassa e indietro, la mano vuota sta avanti con le dita ad artiglio. Il busto gira molto, i piedi poco.
La serie: sgualembro dal basso, rovescio che ricade, artiglio e stoccata, falciata bassa girando su se stesso, fendente dall'alto con la mano che comanda.
Le abilità d'ombra tirano verso il basso e verso di sé; quelle di luce si aprono e salgono."""
import math
import numpy as np
import movimenti as mv
import pugnali as pu
from movimenti import V, T, Passo, Mossa, con, norm, liscio
from pugnali import P, posa, _gz
ELSA, LAMA, COPPIA, VUOTA = .0, 0., -1, True
ARRIVA = (.108, .965)
# secondi disegnati e istante forte. In gioco si stringono sull'intervallo vero, 1 / 2 = 0,5 s (dati/classi.json)
RITMI = dict(attacco1=(.48, .40), attacco2=(.48, .40), attacco3=(.58, .40), attacco4=(.56, .40), attacco5=(.78, .40))
CODA = .42
GO = dict(gor=(-.75, .45, -.45), gol=(.80, .30, -.50))
# lb è la parte del mignolo: (1, 0, 0) = palmo avanti, (-1, 0, 0) = palmo in su, (0, 0, -1) = mano di taglio
FERMO = dict(bac=(-.045, .010, -.016), bacr=(-2, 4, -6), tes=(4, 1, 5), pugno=.6, **posa(pet=(-2, -3, -6), r=(-.42, -.06, -.92, .93), rb=(-.18, -1, -.30), rk=.42, l=(.18, -.50, -.86, .72), lb=(-.75, -.2, -.5)), gor=(-.45, .90, -.10), gol=(.70, .60, -.35))
PF = dict(l=(.150, -.050, 14), r=(-.140, .060, -26))
GUARDIA = dict(bac=(.0, .045, -.085), bacr=(4, 0, -30), tes=(2, 0, -2), pugno=.35, tr=6, tl=0, **posa(pet=(6, 0, -34), r=(-.70, .22, -.66, .88), rb=(-.10, -1, -.10), rk=.30, l=(.30, -.92, .02, .86), lb=(.95, .0, -.35)), **GO)
PG = dict(l=(.12, -.29, 0), r=(-.15, .19, -52))
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
def dentro(p, **k):
    q = posa(pet=(0, 0, 0), **k); [p.__setitem__(x, norm(V(*q[x])) if x.startswith('lam') else V(*q[x])) for x in ('md', 'ml', 'lama', 'lamas') if x in q]
def riposo(p, u, t):
    """Fermo: immobile e dritto, respira appena. A metà alza la mano vuota col palmo in su, la guarda, chiude le dita e la lascia cadere."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.36, .50, u) * (1 - liscio(.66, .80, u))); g = float(liscio(.40, .52, u) * (1 - liscio(.64, .78, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) + .030 * f, .004 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .6 * math.sin(w) - 3 * f, 1.0 * math.sin(w + .5) + 3 * f)
    p['pet'] = p['pet'] + V(-1.4 * s, -.4 * math.sin(w + .4) + 2 * g, 1.0 * math.sin(w + .9) + 6 * g); p['tes'] = p['tes'] + V(.6 * e + 12 * g, .5 * math.sin(w + 2) + 3 * g, 1.8 * math.sin(w + 2.2) + 11 * g); p['sr'] = p['sr'] + V(1.8 * e, 0); p['sl'] = p['sl'] + V(1.8 * e, 0)
    p['ml'] = p['ml'] + V(.03 * g + .003 * e, -.075 * g, .250 * g + .006 * e); p['lamas'] = norm(p['lamas'] + V(-.4 * g, .0, .3 * g)); p['md'] = p['md'] + V(.004 * e, .004 * math.sin(w), .005 * e); p['lama'] = norm(p['lama'] + V(.03 * math.sin(w + 1), 0, .03 * math.sin(w + 2)))
def allerta(p, u, t):
    """Guardia: ondeggia lento come un serpente, la mano ad artiglio segue il nemico, la punta della spada disegna un piccolo cerchio."""
    w = 2 * math.pi * u; a = math.sin(w); b = math.sin(2 * w); c = math.sin(2 * w + .8)
    p['bac'] = p['bac'] + V(.018 * a, .022 * c, .008 * b); p['bacr'] = p['bacr'] + V(1.0 * a, 1.4 * a, 3.0 * math.sin(w + .5)); p['pet'] = p['pet'] + V(1.6 * c, -1.6 * a, 4.0 * math.sin(w - .3)); p['tes'] = p['tes'] + V(-1.0 * c, 1.0 * a, -3.6 * math.sin(w - .5))
    p['ml'] = p['ml'] + V(.026 * math.sin(w + 1.2), .020 * a, .022 * math.sin(2 * w + .4)); p['md'] = p['md'] + V(.010 * math.sin(w - .8), .014 * c, .012 * c); p['lama'] = p['lama'] + V(.10 * math.cos(2 * w), 0, .10 * math.sin(2 * w)); p['lamas'] = p['lamas'] + V(0, .08 * a, .12 * math.cos(2 * w))
def cammina(f):
    """Camminata: petto fuori, passo misurato. La spada resta bassa di fianco con la punta avanti, il braccio vuoto dondola poco."""
    g0 = pu_cammina(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; l = -math.cos(a - .30); s2 = math.sin(2 * a - 1.1); p['pet'] = p['pet'] - V(3, 0, 0)
        dentro(p, r=(-.40, .02 - .16 * l * -1, -.90, .93), rb=(-.20, -1, -.30), rk=.42); p['md'] = p['md'] + V(0, 0, .008 * s2); p['lama'] = norm(p['lama'] + V(0, 0, .06 * math.cos(a - 1.0))); p['gor'] = V(-.45, .90, -.05); p['pugno'] = V(.55)
    return g
def corre(f):
    """Corsa: busto poco avanti e fermo, la spada tesa indietro di fianco come una coda, la mano ad artiglio davanti al petto che taglia l'aria."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.0); s2 = math.sin(2 * a - .9); p['pet'] = p['pet'] * V(1, .9, .75) + V(1, 0, -9)
        dentro(p, r=(-.58, .46 - .16 * q, -.66 + .03 * s2, .93), rb=(-.35, .75, -.10 + .10 * d), rk=.80, l=(.26, -.66 + .22 * q, -.50 + .06 * s2, .74), lb=(.75, .1, -.6)); p['gor'], p['gol'] = V(-.70, .70, .10), V(.70, .70, -.25); p['sr'], p['sl'] = V(-1 + 2 * s2, 7 * q), V(-1 + 2 * s2, -9 * q); p['pugno'] = V(.35)
    return g
R = lambda a, *v: _gz(a, *v)
def colpi(M):
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, giri=0, fineg=0, passi=(), taglia=None, **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; gi = fineg; g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2] + gi); piedi = dict(l=[mv.PG['l'], *l, Passo(q, b, *G('l'), .05, .5)], r=[mv.PG['r'], *r, Passo(a, q + .02 / d, *G('r'), .05, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, T(1 + CODA * .92 / d, **g)], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0090; x.giri = gi; x.tagli = dict(r=[taglia or scia])
        if prima is not None:
            y = prima; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
        M[n] = prima = x
    L = dict(rk=.80)      # la lama prolunga il braccio mentre taglia
    # 1: dal basso. La spada parte dietro il fianco destro, passa davanti alle ginocchia e sale fin oltre la spalla sinistra; la mano vuota si ritira e si apre
    m('attacco1', [P(.15, bac=(-.02, .03, -.17), bacr=(8, 0, -44), pet=(16, 0, -66), tes=(2, 0, -4), r=(-.52, .62, -.58, .95), rb=(-.2, -.8, -.4), rk=.4, l=(.12, -.98, -.06, .95), lb=(.9, .0, -.4), **GO, tr=0),
        P(.28, bac=(-.01, -.05, -.18), bacr=(10, 0, -18), pet=(20, 0, -30), tes=(-2, 0, 0), r=(-.62, -.34, -.70, 1.0), rb=(-.2, -.8, .4), rk=.7, l=(.62, -.70, -.20, .90), lb=(.8, .0, -.6)),
        P(.40, bac=(.0, -.12, -.10), bacr=(4, 0, 8), pet=(6, 2, 10), tes=(-2, 0, 2), r=(-.06, -.99, -.02, 1.0), rb=(.2, -.3, .8), **L, l=(.92, .10, -.30, .90), lb=(.6, .1, -.8)),
        P(.51, bac=(.01, -.13, -.03), bacr=(-2, 0, 24), pet=(-6, 5, 38), tes=(-4, 0, -2), r=(.42, -.62, .66, 1.0), rb=(.8, .1, .3), rk=.72, l=(.80, .60, -.10, .94), lb=(.3, .5, -.8), sr=(10, 4), tr=22),
        P(.70, bac=(.01, -.12, -.03), bacr=(-2, 0, 32), pet=(-8, 6, 52), tes=(-4, 0, -6), r=(.52, -.32, .78, .92), rb=(.6, .6, .1), rk=.5, l=(.62, .78, -.04, .97), lb=(.2, .6, -.7), sr=(12, 0), tr=28),
        P(1, bac=(.0, -.07, -.08), bacr=(2, 0, 26), pet=(0, 4, 46), tes=(-1, 0, -6), r=(.42, -.62, .50, .76), rb=(.3, .8, .3), rk=.2, l=(.66, .70, -.24, .92), lb=(.3, .5, -.8), sr=(6, 0), tr=16)],
        [Passo(.06, .37, .08, -.92, 6, .08, .8)], [Passo(.28, .50, -.14, -.26, -34, .04, .8)], (.24, .60), passi=(.37,))
    # 2: il rovescio ricade. La mano sinistra spazza davanti agli occhi e apre la strada, la lama la segue da sinistra in alto a destra in basso
    m('attacco2', [P(.15, bac=(.01, -.05, -.05), bacr=(0, 0, 32), pet=(-4, 4, 58), tes=(0, 0, -4), r=(.52, -.40, .66, .78), rb=(.2, .9, .4), rk=.15, l=(.60, -.60, .40, .92), lb=(.8, -.3, -.3), **GO, sr=(12, 0)),
        P(.28, bac=(.0, -.09, -.07), bacr=(4, 0, 10), pet=(8, 0, 20), tes=(0, 0, 0), r=(.26, -.82, .46, .95), rb=(.5, .3, .8), rk=.6, l=(.95, -.20, .12, .97), lb=(.4, -.1, -.9), sr=(8, 6)),
        P(.40, bac=(-.01, -.12, -.15), bacr=(9, 0, -10), pet=(18, 0, -14), tes=(-2, 0, 2), r=(-.30, -.94, -.02, 1.0), rb=(-.4, -.3, .3), **L, l=(.88, .44, -.10, .96), lb=(.3, .3, -.9)),
        P(.51, bac=(-.02, -.12, -.21), bacr=(12, 0, -26), pet=(22, 0, -42), tes=(-2, 0, 4), r=(-.76, -.40, -.52, 1.0), rb=(-.1, -.7, -.4), rk=.74, l=(.70, .10, -.60, .88), lb=(.5, .1, -.8)),
        P(.70, bac=(-.02, -.10, -.19), bacr=(10, 0, -34), pet=(16, 0, -58), tes=(0, 0, 2), r=(-.70, .34, -.62, .96), rb=(-.1, -.8, -.3), rk=.5, l=(.40, -.74, -.40, .84), lb=(.7, .0, -.6), tr=16),
        P(1, bac=(-.01, -.04, -.14), bacr=(6, 0, -34), pet=(8, 0, -56), tes=(0, 0, 0), r=(-.66, .40, -.46, .74), rb=(-.2, -.6, .1), rk=.1, l=(.28, -.92, -.10, .80), lb=(.9, .0, -.4), tr=20)],
        [], [Passo(.06, .38, -.10, -.66, -10, .09, .8), Passo(.72, 1.02, -.15, -.36, -44, .04, .5)], (.24, .60), passi=(.38,))
    # 3: l'artiglio afferra e tira, la spada entra dritta sotto il braccio: affondo lungo, tutto su una linea
    m('attacco3', [P(.12, bac=(.0, -.02, -.12), bacr=(4, 0, -36), pet=(4, 0, -62), tes=(0, 0, 0), r=(-.60, .60, -.20, .62), rb=(.0, -1, .1), rk=.0, l=(.16, -.96, .24, .98), lb=(.9, .0, .3), gor=(-.5, .85, .0), gol=(.8, .3, -.5)),
        P(.24, bac=(.0, -.05, -.13), bacr=(4, 0, -26), pet=(4, 0, -44), tes=(0, 0, 0), r=(-.60, .52, -.16, .62), rb=(.1, -1, .1), rk=.0, l=(.36, -.80, .00, .80), lb=(.7, .2, -.7), tl=16),
        P(.40, bac=(.0, -.30, -.25), bacr=(12, 0, 22), pet=(18, 0, 34), tes=(-6, 0, 2), r=(-.06, -.99, .10, 1.0), rb=(.0, -.4, -.3), rk=.95, l=(.62, .72, -.28, .90), lb=(.2, .5, -.8), sr=(2, 14), tl=0, tr=28),
        P(.54, bac=(.0, -.32, -.27), bacr=(13, 0, 26), pet=(20, 0, 40), tes=(-7, 0, 2), r=(-.04, -.99, .14, 1.0), rb=(.0, -.4, -.3), rk=.95, l=(.60, .78, -.10, .95), lb=(.2, .6, -.8)),
        P(.74, bac=(.0, -.20, -.19), bacr=(8, 0, 8), pet=(12, 0, 10), tes=(-2, 0, 0), r=(-.30, -.82, -.10, .84), rb=(-.6, -.6, .0), rk=.5, l=(.80, .20, -.30, .92), lb=(.5, .2, -.8), sr=(0, 0), tr=24),
        P(1, bac=(.0, -.05, -.13), bacr=(5, 0, 6), pet=(8, 0, 26), tes=(0, 0, 0), r=(.36, -.76, -.26, .78), rb=(.9, -.1, -.1), rk=.3, l=(.66, .60, -.30, .92), lb=(.4, .4, -.8), tr=10)],
        [Passo(.16, .41, .09, -1.62, 4, .10, 1.)], [Passo(.24, .43, -.13, -.58, -34, .04, .9), Passo(.70, 1.0, -.13, -.86, -30, .05, .7)], (.30, .58), passi=(.41,))
    # 4: gira su se stesso e la lama falcia bassa, all'altezza delle ginocchia, poi risale; la mano vuota sta alta a bilanciare
    m('attacco4', [P(.12, bac=(.0, -.05, -.22), bacr=(8, 0, -30), pet=(16, 0, -36), tes=(0, 0, -20), r=R(-36, .30, -.86, -.34, .90), rb=R(-36, .9, -.2, -.2, 0)[:3], rk=.4, l=R(-36, .74, .40, -.10, .95), lb=(.3, .3, -.9), **GO, tl=0),
        P(.26, bac=(.0, -.10, -.26), bacr=(8, 0, -150), pet=(18, 0, -166), tes=(0, 0, -130), r=R(-166, -.30, -.86, -.42, 1.0), rb=(0, 0, 1), rk=.76, l=R(-166, .74, .20, .50, 1.0), lb=R(-166, .4, .2, -.8, 0)[:3], tl=20),
        P(.40, bac=(.0, -.13, -.24), bacr=(10, 0, -262), pet=(18, 0, -290), tes=(0, 0, -300), r=R(-290, -.74, -.52, -.42, 1.0), rb=(0, 0, 1), rk=.80, l=R(-290, .56, -.10, .76, 1.0), lb=R(-290, .7, .0, -.6, 0)[:3], tl=24),
        P(.51, bac=(.0, -.12, -.17), bacr=(6, 0, -330), pet=(10, 0, -366), tes=(-2, 0, -354), r=R(-366, -.92, -.20, -.22, 1.0), rb=(0, 0, 1), rk=.74, l=R(-366, .60, -.44, .56, .97), lb=R(-366, .8, .0, -.5, 0)[:3], tl=10),
        P(.68, bac=(.0, -.09, -.12), bacr=(3, 0, -372), pet=(4, 0, -400), tes=(-2, 0, -362), r=R(-400, -.92, .30, .16, .96), rb=(0, 0, 1), rk=.5, l=R(-400, .56, -.80, .10, .95), lb=R(-400, .8, .0, -.6, 0)[:3], tl=0),
        P(1, bac=(.0, -.04, -.10), bacr=(3, 0, -396), pet=(4, 0, -420), tes=(-1, 0, -362), r=(-.62, .50, .30, .84), rb=(-.2, .4, .9), rk=.2, l=(.24, -.95, .06, .92), lb=(.9, .0, -.4), tl=0, tr=10),
        T(.10, yr=0, zr=0), T(.20, yr=-70, zr=.03), T(.30, yr=-170, zr=.08), T(.40, zr=.07), T(.50, yr=-120, zr=.0), T(.66, yr=0)],
        [Passo(.0, .50, .08, -.92, -352, .05, .4)], [Passo(.30, .64, -.14, -.40, -404, .07, .6)], (.20, .56), fineg=-360, passi=(.50, .64))
    # 5: la mano vuota indica il bersaglio e lo tiene, la spada sale dietro la testa; poi scende con tutto il corpo e l'artiglio si chiude sul fianco. Resta giù un attimo
    m('attacco5', [P(.12, bac=(.0, .02, -.08), bacr=(0, 0, -36), pet=(-4, 0, -58), tes=(0, 0, 0), r=(-.60, .32, .66, .90), rb=(-.2, .6, .8), rk=.1, l=(.16, -.96, .20, 1.0), lb=(.95, .0, .1), gor=(-.9, .1, .1), gol=(.8, .3, -.5), sr=(10, 0), tl=16),
        P(.26, bac=(.0, -.04, .03), bacr=(-4, 0, -26), pet=(-14, 0, -44), tes=(2, 0, 0), r=(-.34, .20, .90, .96), rb=(-.1, .9, .2), rk=.1, l=(.18, -.92, .34, 1.0), lb=(.95, .0, .1), sr=(18, 0), tl=22, tr=26),
        P(.34, bac=(.0, -.16, -.10), bacr=(6, 0, -4), pet=(8, 0, -4), tes=(-2, 0, 0), r=(-.20, -.62, .74, 1.0), rb=(.0, .2, .9), rk=.55, l=(.52, -.70, -.10, .84), lb=(.7, .2, -.6)),
        P(.40, bac=(.0, -.24, -.27), bacr=(14, 0, 8), pet=(28, 0, 14), tes=(-6, 0, 0), r=(-.08, -.97, -.12, 1.0), rb=(.0, -.4, .5), rk=.80, l=(.78, .30, -.50, .80), lb=(.4, .3, -.8), sr=(2, 12), tr=22),
        P(.52, bac=(.0, -.26, -.36), bacr=(18, 0, 14), pet=(38, 0, 24), tes=(-10, 0, 0), r=(.10, -.72, -.66, 1.0), rb=(.1, -.6, -.2), rk=.60, l=(.80, .56, -.18, .92), lb=(.3, .5, -.8)),
        P(.70, bac=(.0, -.25, -.34), bacr=(16, 0, 14), pet=(34, 0, 24), tes=(-12, 0, 0), r=(.12, -.70, -.66, 1.0), rb=(.1, -.7, -.1), rk=.50, l=(.78, .62, -.06, .96), lb=(.3, .5, -.8)),
        P(1, bac=(.0, -.10, -.18), bacr=(8, 0, -12), pet=(14, 0, -14), tes=(-2, 0, 0), r=(-.44, -.52, -.66, .92), rb=(-.4, -.8, -.1), rk=.35, l=(.56, -.50, -.30, .88), lb=(.7, .1, -.7), sr=(0, 0), tr=12)],
        [Passo(.18, .41, .10, -1.66, 4, .11, 1.)], [Passo(.25, .44, -.14, -.68, -34, .04, .9), Passo(.74, 1.0, -.14, -.94, -40, .05, .7)], (.27, .54), passi=(.41,))
def abilita(M):
    """I gesti delle abilità, coi tempi della simulazione (effetti/eclissario.ts, TEMPI_ECLISSARIO): colpo è l'istante in cui parte il danno."""
    def m(n, d, pose, l=(), r=(), colpo=.5, passi=(), extra=None, coda=CODA, scia=None):
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0); a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; piedi = dict(l=[PG['l'], *l] + ([Passo(q, b, *PG['l'], .05, .5)] if l else []), r=[PG['r'], *r] + ([Passo(a, q + .02 / d, *PG['r'], .05, .5)] if r else []))
        x = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .92 / d, **g)], piedi, coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (colpo, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.2, extra=extra); x.morbido = .0088; M[n] = x
        if scia: x.tagli = dict(r=[scia])
    BASSA = dict(r=(-.62, .30, -.70, .93), rb=(-.3, -.7, -.3), rk=.35)      # la spada aspetta di fianco mentre lavora la sinistra
    # Morso d'Ombra: due mascelle. Spada in alto e artiglio in basso si aprono, poi si chiudono di colpo davanti a lui
    m('morso_ombra', .55, [P(.13, pet=(-3, 0, -32), r=(-.80, -.28, .06, .88), rb=(-.3, -.5, .8), rk=.3), P(.30, bac=(.0, .04, -.08), bacr=(-2, 0, -24), pet=(-10, 0, -30), tes=(2, 0, 0), r=(-.34, -.10, .92, .97), rb=(-.2, .8, .3), rk=.2, l=(.40, -.30, -.84, .97), lb=(-.6, -.6, .2), gor=(-.9, .1, .0), gol=(.8, .4, -.3), sr=(16, 0), tl=16),
        P(.545, bac=(.0, -.20, -.22), bacr=(12, 0, 0), pet=(24, 0, 0), tes=(-6, 0, 0), r=(-.16, -.96, .02, 1.0), rb=(.0, -.4, .6), rk=.80, l=(.12, -.96, -.22, .97), lb=(-.9, .1, .1), sr=(2, 10), sl=(2, 10), tl=0, tr=22),
        P(.80, bac=(.0, -.20, -.23), bacr=(12, 0, 0), pet=(24, 0, 0), tes=(-6, 0, 0), r=(-.10, -.94, -.16, 1.0), rb=(.0, -.5, .4), rk=.76, l=(.10, -.94, -.10, .92), lb=(-.9, .1, .3))], [Passo(.26, .55, .10, -.66, 4, .08, .9)], [], .545, (.55,), scia=(.38, .70))
    # Artiglio Spettrale: la sinistra sale dietro la spalla e strappa in diagonale, con tutto il busto; la spada fa da contrappeso
    m('artiglio_spettrale', .6, [P(.28, bac=(.01, .03, -.06), bacr=(0, 0, 10), pet=(-6, 0, 34), tes=(0, 0, -6), r=(-.40, -.86, -.10, .90), rb=(-.8, -.4, .1), rk=.3, l=(.56, .40, .72, .95), lb=(.7, .3, .5), gor=(-.8, .3, -.4), gol=(.9, .1, -.1), sl=(16, 0), tl=20),
        P(.50, bac=(.0, -.15, -.17), bacr=(10, 0, -18), pet=(20, 0, -30), tes=(-4, 0, 2), r=(-.86, .30, -.40, .96), rb=(-.3, -.8, -.2), rk=.5, l=(-.02, -.99, .02, 1.0), lb=(.6, .0, -.7), sl=(2, 14), tl=0, tr=16),
        P(.66, bac=(-.01, -.17, -.22), bacr=(13, 0, -30), pet=(26, 0, -56), tes=(-4, 0, 4), r=(-.80, .50, -.20, .98), rb=(-.3, -.8, -.1), rk=.5, l=(-.62, -.62, -.48, .97), lb=(.2, .2, -.9)),
        P(1, bac=(.0, -.08, -.16), bacr=(8, 0, -30), pet=(14, 0, -44), tes=(0, 0, 2), **BASSA, l=(-.20, -.86, -.36, .84), lb=(.5, .1, -.8))], [Passo(.24, .49, .10, -.58, 4, .07, .9)], [], .5, (.49,))
    # Balzo Infernale: si stacca da terra con la spada alta e ricade piantandola davanti ai piedi
    def salta(p, u, t): z = .40 * float(math.sin(math.pi * min(1., max(0., (u - .12) / .31))) ** .9) if .12 < u < .43 else 0.; p['bac'] = p['bac'] + V(0, 0, z); p['pl'] = p['pl'] + V(0, .04 * z, z * 1.12); p['pr'] = p['pr'] + V(0, .10 * z, z * 1.0)
    m('balzo_infernale', .7, [P(.11, bac=(.0, .0, -.30), bacr=(14, 0, -10), pet=(30, 0, -14), tes=(-6, 0, 0), r=(-.60, .20, -.72, .93), rb=(-.4, .2, -.7), rk=.4, l=(.50, .10, -.80, .93), lb=(.4, .3, -.8), **GO),
        P(.26, bac=(.0, -.04, .02), bacr=(-4, 0, -6), pet=(-18, 0, -8), tes=(4, 0, 0), r=(-.26, .06, .96, .98), rb=(-.1, .7, .4), rk=.2, l=(.40, -.40, .80, .97), lb=(.8, .2, .3), sr=(20, 0), sl=(14, 0), gor=(-.9, .0, .0), tl=30, tr=40),
        P(.43, bac=(.0, -.12, -.44), bacr=(24, 0, 4), pet=(48, 0, 6), tes=(-16, 0, 0), r=(-.04, -.80, -.56, .92), rb=(.0, -.2, -1), rk=.30, l=(.72, .30, -.50, .97), lb=(.4, .4, -.7), sr=(2, 8), tl=10, tr=30),
        P(.70, bac=(.0, -.11, -.42), bacr=(22, 0, 4), pet=(44, 0, 6), tes=(-20, 0, 0), r=(-.04, -.80, -.56, .92), rb=(.0, -.2, -1), rk=.30, l=(.86, .40, -.10, 1.0), lb=(.3, .4, -.8)),
        P(1, bac=(.0, -.06, -.24), bacr=(10, 0, -14), pet=(20, 0, -18), tes=(-6, 0, 0), r=(-.42, -.46, -.76, .93), rb=(-.3, -.6, -.5), rk=.3, l=(.62, -.40, -.30, .92), lb=(.7, .1, -.7), tl=0, tr=10)], [Passo(.14, .42, .19, -.34, 14, .0, .2)], [Passo(.14, .42, -.20, .20, -34, .0, .2)], .43, (.43,), extra=salta, scia=(.28, .44))
    # Esplosione d'Ombra: si chiude tutto su se stesso, poi il petto si apre e le braccia scagliano via il buio
    m('esplosione_ombra', .7, [P(.34, bac=(.0, .03, -.32), bacr=(16, 0, -6), pet=(44, 0, -4), tes=(14, 0, 0), r=(.44, -.66, -.36, .72), rb=(.5, -.6, .5), rk=.1, l=(-.44, -.68, -.16, .72), lb=(.2, .2, -1), gor=(-.8, .2, -.5), gol=(.8, .2, -.5), tl=20, tr=24),
        P(.50, bac=(.0, -.06, -.04), bacr=(-6, 0, -4), pet=(-20, 0, -6), tes=(-14, 0, 0), r=(-.90, .10, .12, 1.0), rb=(-.2, -.6, .5), rk=.6, l=(.90, .06, .24, 1.0), lb=(.4, .3, .5), sr=(8, 0), sl=(10, 0), tl=0, tr=10),
        P(.76, bac=(.0, -.05, -.06), bacr=(-5, 0, -8), pet=(-17, 0, -10), tes=(-12, 0, 0), r=(-.92, .16, .02, 1.0), rb=(-.2, -.6, .5), rk=.6, l=(.92, .10, .16, 1.0), lb=(.4, .3, .4))], [Passo(.34, .50, .20, -.32, 14, .05, .6)], [], .5, (.5,))
    # Astro (globo_vuoto): raccoglie la luce al fianco e la spinge avanti col palmo
    m('globo_vuoto', .5, [P(.26, bac=(.0, .05, -.12), bacr=(4, 0, 0), pet=(4, 0, 30), tes=(0, 0, 0), r=(-.50, -.70, -.40, .88), rb=(-.7, -.5, -.2), rk=.3, l=(.72, .50, -.40, .60), lb=(-.3, .3, -.9), **GO, tl=14),
        P(.50, bac=(.0, -.17, -.15), bacr=(7, 0, -24), pet=(12, 0, -46), tes=(-2, 0, 2), r=(-.70, .50, -.46, .95), rb=(-.3, -.8, -.2), rk=.45, l=(.02, -.99, .10, 1.0), lb=(1, .0, .1), sl=(4, 14), tl=0, tr=18),
        P(.82, bac=(.0, -.16, -.14), bacr=(6, 0, -24), pet=(10, 0, -44), tes=(-2, 0, 2), r=(-.70, .48, -.48, .95), rb=(-.3, -.8, -.2), rk=.45, l=(.02, -.98, .20, 1.0), lb=(1, .0, .2))], [Passo(.22, .49, .09, -.60, 2, .06, .9)], [], .5, (.49,))
    # Fiamma Pallida (fuoco_vuoto): il palmo in su sale dal basso e solleva le fiamme davanti a sé
    m('fuoco_vuoto', .7, [P(.26, bac=(.0, .01, -.24), bacr=(10, 0, -8), pet=(26, 0, -4), tes=(-6, 0, 0), **BASSA, l=(.22, -.60, -.76, .97), lb=(-.9, .0, -.1), **GO),
        P(.50, bac=(.0, -.09, -.04), bacr=(-1, 0, -26), pet=(-6, 0, -38), tes=(-6, 0, 2), r=(-.72, .34, -.58, .96), rb=(-.3, -.8, -.2), rk=.4, l=(.20, -.78, .60, 1.0), lb=(-.9, .1, .1), sl=(14, 6), tr=18),
        P(.80, bac=(.0, -.08, -.02), bacr=(-2, 0, -26), pet=(-9, 0, -40), tes=(-8, 0, 2), r=(-.72, .34, -.58, .96), rb=(-.3, -.8, -.2), rk=.4, l=(.24, -.60, .76, 1.0), lb=(-.8, .3, .2), sl=(18, 4))], [], [], .5)
    # Riflessi (spiriti_vendicativi): la mano passa da destra a sinistra e lancia le schegge a ventaglio
    m('spiriti_vendicativi', .6, [P(.26, bac=(-.01, .03, -.12), bacr=(4, 0, -36), pet=(8, 0, -64), tes=(0, 0, 0), r=(-.60, .56, -.50, .93), rb=(-.3, -.8, -.2), rk=.4, l=(-.56, -.70, .12, .78), lb=(.1, -.3, -.9), gor=(-.7, .5, -.4), gol=(.9, .1, .1)),
        P(.50, bac=(.0, -.12, -.10), bacr=(3, 0, -4), pet=(4, 0, -2), tes=(-2, 0, 0), r=(-.76, .10, -.62, .95), rb=(-.4, -.2, -.5), rk=.4, l=(.36, -.92, .16, 1.0), lb=(.3, -.1, -.95), sl=(4, 10), tr=12),
        P(.66, bac=(.01, -.12, -.08), bacr=(1, 0, 12), pet=(0, 0, 26), tes=(-2, 0, -2), r=(-.62, -.30, -.70, .93), rb=(-.5, -.5, -.3), rk=.35, l=(.92, -.16, .22, 1.0), lb=(.2, .1, -.95)),
        P(1, bac=(.0, -.05, -.09), bacr=(2, 0, -8), pet=(2, 0, -4), r=(-.68, -.06, -.70, .92), rb=(-.4, -.7, -.2), rk=.3, l=(.86, -.36, .0, .95), lb=(.5, .0, -.8))], [Passo(.22, .49, .11, -.52, 4, .06, .8)], [], .5, (.49,))
    # le quattro benedizioni, mezzo secondo
    m('lama_vorace', .5, [P(.30, bac=(.0, .02, -.08), bacr=(1, 0, -10), pet=(2, 0, -10), tes=(6, 0, 0), r=(-.02, -.86, -.10, .66), rb=(.0, .1, 1), rk=.0, l=(-.24, -.90, .10, .66), lb=(.3, .2, -.9), gor=(-.8, .2, -.5), gol=(.9, .2, -.2)), P(.75, bac=(.0, -.02, -.03), bacr=(-1, 0, -10), pet=(-6, 0, -10), tes=(-4, 0, 0), r=(-.06, -.90, .06, .74), rb=(.0, .1, 1), rk=.0, l=(-.06, -.62, .78, .92), lb=(.4, .3, -.8), sl=(12, 0))], [], [], .75)
    m('guscio_ombra', .5, [P(.30, bac=(.0, .02, -.18), bacr=(8, 0, -6), pet=(20, 0, -6), tes=(6, 0, 0), r=(.46, -.74, -.10, .74), rb=(.5, -.1, .8), rk=.1, l=(-.44, -.76, -.02, .74), lb=(.2, .1, -1), gor=(-.8, .1, -.5), gol=(.8, .1, -.5)), P(.75, bac=(.0, .0, -.12), bacr=(3, 0, -8), pet=(2, 0, -8), tes=(-2, 0, 0), r=(-.66, -.44, -.60, .96), rb=(-.5, -.5, .2), rk=.4, l=(.66, -.46, -.58, .96), lb=(.6, .2, -.6))], [], [], .75)
    m('velo_cinereo', .5, [P(.30, bac=(.0, .01, -.10), bacr=(4, 0, -20), pet=(8, 0, -36), tes=(2, 0, 0), **BASSA, l=(-.40, -.80, -.20, .84), lb=(-.2, -.3, -.9), **GO), P(.75, bac=(.0, -.03, .0), bacr=(-2, 0, -2), pet=(-8, 0, 6), tes=(-8, 0, -2), r=(-.66, .20, -.70, .95), rb=(-.3, -.5, -.4), rk=.35, l=(.60, -.14, .78, 1.0), lb=(.8, .3, .4), sl=(16, 0), tr=14)], [], [], .75)
    m('patto_sangue', .5, [P(.30, bac=(.0, .01, -.12), bacr=(5, 0, -14), pet=(14, 0, -14), tes=(12, 0, 0), **BASSA, l=(-.42, -.80, -.20, .54), lb=(-.1, -.3, -1), gor=(-.7, .5, -.4), gol=(.9, .1, -.3)), P(.75, bac=(.0, -.05, -.05), bacr=(1, 0, -20), pet=(0, 0, -26), tes=(-4, 0, 2), r=(-.68, .28, -.66, .95), rb=(-.3, -.5, -.4), rk=.35, l=(.16, -.94, .28, 1.0), lb=(-.9, .0, .0), sl=(6, 8), tr=10)], [], [], .75)
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():
        if n.startswith(('arresto', 'ferma_')):      # frenando la spada va in fuori e torna, la mano vuota si apre
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.44, .18, -.40), lama=(-.80, .30, -.52) if n.endswith('g') else (-.60, .74, -.30), ml=(.30, -.26, -.30), lamas=(.75, .1, -.6)), T(.32, md=V_('md', -.10, .02, .08), lama=(-.86, -.20, -.36), ml=V_('ml', .12, .02, .08), lamas=(.7, .0, -.7)), T(.62, md=V_('md', -.04, .0, .03), lama=norm(V(*F['lama']) + V(-.15, 0, .05)), ml=V_('ml', .04, -.02, .02), lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.40)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PF', 'PG', 'riposo', 'allerta', 'cammina', 'corre', 'colpi', 'ritocca', 'abilita'): setattr(pu, k, globals()[k])
    return pu.tutte()
