"""Le mosse dell'Eclissario: spada nella destra, magia nella sinistra. Le due mani non fanno mai la stessa cosa: una taglia, l'altra afferra, spinge o chiama.
Rifatto il 26/12/2026 dopo la bocciatura di Daniele, con lo studio al rallentatore di docs/39. Fermo sta dritto e duro; in combattimento le gambe sono sempre larghissime, il busto gira di mezzo giro tra un colpo e l'altro e la testa sale e scende.
La serie: affondo lunghissimo da dietro la testa; chiuso con la spada sulla schiena e poi spalancato al cielo; due tagli piatti di dritto e di rovescio; fendente che lo trascina in un giro intero; tutto disteso e poi giù, larghissimo, e resta fermo.
Le abilità d'ombra vanno a terra, quelle di luce salgono al cielo. La mano libera va sempre dalla parte opposta della spada."""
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
FERMO = dict(bac=(-.030, .010, -.030), bacr=(-2, 3, -10), tes=(3, 1, 9), pugno=.6, **posa(pet=(-4, -2, -14), r=(-.30, -.10, -.95, .955), rb=(-.10, -1, -.22), rk=.45, l=(.17, -.13, -.98, .960), lb=(.10, -.25, -1)), gor=(-.35, 1, 0), gol=(.32, 1, -.05))
PF = dict(l=(.190, -.060, 20), r=(-.180, .060, -36))
GUARDIA = dict(bac=(-.01, .020, -.135), bacr=(5, 0, -34), tes=(2, 0, 4), pugno=.35, tr=8, tl=0, **posa(pet=(7, 0, -50), r=(-.66, .50, -.56, .97), rb=(-.30, -.30, .60), rk=.70, l=(.30, -.88, -.34, .92), lb=(.80, .0, -.55)), gor=(-.6, .3, .7), gol=(.80, .30, -.50))
PG = dict(l=(.13, -.33, 2), r=(-.15, .27, -54))
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
def dentro(p, **k):
    q = posa(pet=(0, 0, 0), **k); [p.__setitem__(x, norm(V(*q[x])) if x.startswith('lam') else V(*q[x])) for x in ('md', 'ml', 'lama', 'lamas') if x in q]
def riposo(p, u, t):
    """Fermo: immobile e dritto, respira appena. A metà alza la mano vuota col palmo in su, la guarda, chiude le dita e la lascia cadere."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.36, .50, u) * (1 - liscio(.66, .80, u))); g = float(liscio(.40, .52, u) * (1 - liscio(.64, .78, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) + .030 * f, .004 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .6 * math.sin(w) - 3 * f, 1.0 * math.sin(w + .5) + 3 * f)
    p['pet'] = p['pet'] + V(-1.4 * s, -.4 * math.sin(w + .4) + 2 * g, 1.0 * math.sin(w + .9) + 6 * g); p['tes'] = p['tes'] + V(.6 * e + 12 * g, .5 * math.sin(w + 2) + 3 * g, 1.8 * math.sin(w + 2.2) + 11 * g); p['sr'] = p['sr'] + V(1.8 * e, 0); p['sl'] = p['sl'] + V(1.8 * e, 0)
    p['ml'] = p['ml'] + V(.03 * g + .003 * e, -.075 * g, .250 * g + .006 * e); p['lamas'] = norm(p['lamas'] * (1 - g) + V(-.80, -.35, -.10) * g); p['gol'] = p['gol'] + V(.45 * g, -.40 * g, -.25 * g); p['md'] = p['md'] + V(.004 * e, .004 * math.sin(w), .005 * e); p['lama'] = norm(p['lama'] + V(.03 * math.sin(w + 1), 0, .03 * math.sin(w + 2)))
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
    """Ogni colpo: raccolta larga o bassa, apertura alta, affondo. Il bacino corre davanti allo spostamento del gioco (W è la strada dal punto di partenza), i piedi arrivano nelle posizioni del punto d'arrivo."""
    D = {k: v for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, fineg=0, passi=(), altre=(), piu=(), **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n][0]; via = mv.passo_moto(*D[n], d, CODA); adv = lambda u: float(via[min(len(via) - 1, int(u * d * 240))]); gi = fineg; g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        for u, W, q in pose: q['bac'] = (q['bac'][0], W * s + q['bac'][1] + adv(u), q['bac'][2])
        F = lambda u0, u1, x, y, *z: Passo(u0, u1, x, y - s, *z)
        a, b = 1 + .12 / d, 1 + .40 / d; q = (a + b) / 2; piedi = dict(l=[mv.PG['l'], *[F(*i) for i in l], F(a, q + .02 / d, *PG['l'][:2], PG['l'][2] + gi, .05, .5)], r=[mv.PG['r'], *[F(*i) for i in r], F(q, b, *PG['r'][:2], PG['r'][2] + gi, .05, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *[P(u, **q) if 'r' in q else T(u, **q) for u, W, q in pose], *piu, T(1 + CODA * .96 / d, **g)], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0090; x.giri = gi; x.tagli = dict(r=[scia, *altre])
        if prima is not None:
            y = prima; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
        M[n] = prima = x
    K = lambda u, W, **q: (u, -W, q)
    L = dict(rk=.93)      # la lama continua il braccio: la punta è la cosa più lontana dal corpo
    # 1: si apre, la spada va lontanissima dietro la testa e la mano vuota punta il nemico; poi l'affondo più lungo che ha, la lama arriva distesa e la mano libera vola indietro
    m('attacco1', [K(.18, .05, bac=(-.04, .02, -.20), bacr=(-2, 0, -46), pet=(-12, -6, -80), tes=(2, 0, -2), r=(-.40, .80, .46, 1.0), rb=(-.3, -.3, 1), rk=.88, l=(.14, -.99, .08, 1.0), lb=(.9, .0, -.4), **GO, sr=(14, -6), sl=(2, 8), tl=0, tr=12),
        K(.29, .50, bac=(-.02, -.12, -.20), bacr=(10, 2, -14), pet=(14, 0, -28), tes=(0, 0, 0), r=(-.50, -.36, .80, 1.0), rb=(-.2, .4, .8), rk=.86, l=(.82, -.54, .04, .98), lb=(.5, .1, -.9), sr=(12, 6)),
        K(.40, 1.0, bac=(.0, -.30, -.35), bacr=(24, 2, 18), pet=(42, 2, 26), tes=(4, 0, 4), r=(-.06, -.95, -.30, 1.0), rb=(.2, -.3, .8), **L, l=(.84, .52, .10, 1.0), lb=(.4, .4, -.8), sr=(0, 14), sl=(4, -8), tr=36),
        K(.58, 1.0, bac=(.02, -.33, -.38), bacr=(26, 2, 28), pet=(46, 4, 46), tes=(4, 0, 2), r=(.22, -.82, -.56, 1.0), rb=(.7, -.5, .2), **L, l=(.52, .84, .20, 1.0), lb=(.5, .5, -.7), sr=(0, 12), tr=38),
        K(.78, 1.0, bac=(.03, -.28, -.38), bacr=(20, 0, 40), pet=(38, 4, 76), tes=(4, 0, -10), r=(.70, -.52, -.48, .96), rb=(.6, .6, .3), rk=.75, l=(.16, .97, .16, 1.0), lb=(.7, .3, -.6), tr=28),
        K(1, 1.0, bac=(.03, -.20, -.38), bacr=(16, 0, 52), pet=(30, 4, 96), tes=(4, 0, -22), r=(.76, -.10, -.62, .82), rb=(.3, .9, .45), rk=.35, l=(-.06, .97, .02, .97), lb=(.8, .1, -.6), sr=(0, 2), sl=(0, 0), tr=20)],
        [(.02, .36, .15, -.78, 2, .10, 1.)], [(.10, .38, -.17, .33, -54, .05, .6)], (.23, .62), passi=(.34,))
    # 2: chiuso e basso con la spada sulla schiena, un passo che incrocia; poi sale da terra e si spalanca: spada altissima dietro, petto al cielo
    m('attacco2', [K(.12, .15, bac=(.02, -.14, -.40), bacr=(18, 0, 50), pet=(36, 2, 100), tes=(4, 0, -28), r=(.70, .10, -.66, .84), rb=(.1, .9, .5), rk=.35, l=(-.10, .97, -.10, .96), lb=(.8, .1, -.6), gor=(-.4, -.6, -.7), gol=(.6, .3, -.6)),
        K(.27, .55, bac=(.01, -.24, -.38), bacr=(20, 0, 26), pet=(40, 0, 46), tes=(4, 0, -6), r=(.36, -.62, -.72, 1.0), rb=(.2, -.6, .5), rk=.88, l=(.60, .78, -.06, 1.0), lb=(.5, .4, -.8), tr=0),
        K(.40, 1.0, bac=(.0, -.27, -.22), bacr=(8, 0, -6), pet=(10, 0, -10), tes=(0, 0, 0), r=(-.12, -.96, .26, 1.0), rb=(-.1, .2, 1), **L, l=(.90, .26, -.22, 1.0), lb=(.4, .3, -.8), gor=(-.7, .3, -.5), sr=(8, 12), tr=24),
        K(.52, 1.0, bac=(-.02, -.18, -.13), bacr=(-4, -2, -34), pet=(-16, -4, -52), tes=(-4, 0, 2), r=(-.44, -.22, .87, 1.0), rb=(-.2, .5, .8), **L, l=(.70, -.68, -.18, 1.0), lb=(.5, .0, -.8), sr=(20, 0), tl=0, tr=10),
        K(.76, 1.0, bac=(-.04, -.10, -.15), bacr=(-6, -3, -48), pet=(-20, -7, -80), tes=(-4, 0, 6), r=(-.46, .56, .69, 1.0), rb=(-.2, .3, .9), **L, l=(.18, -.97, .12, 1.0), lb=(.8, .0, -.6), sr=(16, -8), sl=(4, 6), tr=4),
        K(1, 1.0, bac=(-.03, -.04, -.26), bacr=(2, 0, -50), pet=(0, -3, -86), tes=(0, 0, 8), r=(-.52, .84, .10, 1.0), rb=(-.3, .3, .9), rk=.88, l=(.08, -.99, -.06, .98), lb=(.8, .0, -.6), sr=(6, -8), sl=(0, 0), tr=4)],
        [(.20, .39, .16, -.66, 4, .09, 1.)], [(.04, .23, -.05, -.16, -34, .06, .7), (.40, .60, -.17, .32, -54, .04, .6)], (.24, .62), passi=(.22, .39))
    # 3: seduto sulla gamba dietro, la punta indietro; poi due tagli larghi e piatti in un solo passo: di dritto fin oltre la spalla, si vede la schiena, e di rovescio
    m('attacco3', [K(.13, .04, bac=(-.03, .03, -.32), bacr=(6, 0, -52), pet=(8, -2, -90), tes=(0, 0, 8), r=(-.46, .88, -.02, 1.0), rb=(-.2, .1, 1), rk=.90, l=(.06, -.99, .02, .98), lb=(.8, .0, -.6), **GO, tr=0),
        K(.27, .50, bac=(-.01, -.14, -.28), bacr=(14, 0, -18), pet=(22, 0, -30), tes=(0, 0, 0), r=(-.92, -.38, .02, 1.0), rb=(-.4, .9, .1), **L, l=(.76, -.62, .06, .98), lb=(.5, .0, -.8), sr=(2, 8), tr=20),
        K(.40, .92, bac=(.0, -.28, -.32), bacr=(17, 0, 14), pet=(28, 0, 24), tes=(4, 0, 2), r=(-.04, -.99, -.06, 1.0), rb=(-.9, -.2, .15), **L, l=(.86, .48, .10, 1.0), lb=(.4, .4, -.8), sr=(2, 14), tr=34),
        K(.52, 1.0, bac=(.03, -.27, -.31), bacr=(14, 0, 40), pet=(22, 4, 72), tes=(4, 0, -12), r=(.82, -.56, -.02, 1.0), rb=(-.2, -.9, .3), **L, l=(.24, .96, .14, 1.0), lb=(.6, .4, -.7), sr=(4, 10), tr=26),
        K(.63, 1.0, bac=(.03, -.23, -.27), bacr=(12, 0, 46), pet=(18, 4, 88), tes=(4, 0, -20), r=(.92, -.20, .10, .96), rb=(.3, .9, .3), rk=.84, l=(.10, .98, .14, 1.0), lb=(.7, .3, -.7)),
        K(.78, 1.0, bac=(.0, -.27, -.31), bacr=(14, 0, 6), pet=(22, 0, 10), tes=(4, 0, 0), r=(.02, -.99, -.02, 1.0), rb=(.9, -.2, .15), **L, l=(.86, .50, .06, 1.0), lb=(.4, .4, -.8), sr=(2, 14), tr=30),
        K(1, 1.0, bac=(-.03, -.17, -.24), bacr=(4, 0, -38), pet=(2, -4, -62), tes=(0, 0, 6), r=(-.92, -.02, .38, 1.0), rb=(-.2, .9, .4), **L, l=(.50, -.86, .06, 1.0), lb=(.6, .0, -.8), sr=(8, 0), tr=12)],
        [(.06, .37, .17, -.78, 6, .12, 1.)], [(.16, .42, -.17, .34, -56, .06, .8)], (.20, .56), passi=(.37,), altre=((.66, .96),))
    # 4: tutto torto con la spada sopra la testa, taglio che cade in affondo; la lama lo trascina in un giro intero, la mano vuota alta, e finisce con le due braccia al cielo
    m('attacco4', [K(.14, .04, bac=(-.02, -.02, -.10), bacr=(-4, 0, -44), pet=(-18, -4, -76), tes=(-4, 0, 6), r=(-.16, .46, .87, 1.0), rb=(-.1, .8, .5), rk=.86, l=(.12, -.96, .26, 1.0), lb=(.9, .0, -.3), gor=(-.9, .1, .2), gol=(.8, .3, -.5), sr=(20, -4), tl=14, tr=10),
        K(.28, .55, bac=(-.01, -.12, -.09), bacr=(2, 0, -14), pet=(-2, 0, -24), tes=(-2, 0, 0), r=(-.24, -.26, .94, 1.0), rb=(.0, .6, .7), rk=.88, l=(.60, -.78, .10, 1.0), lb=(.6, .1, -.7), sr=(22, 4), tl=0, tr=22),
        K(.40, 1.0, bac=(.0, -.29, -.36), bacr=(23, 0, 12), pet=(42, 0, 22), tes=(0, 0, 2), r=(-.02, -.93, -.38, 1.0), rb=(.1, -.4, .8), **L, l=(.84, .50, .24, 1.0), lb=(.4, .4, -.8), sr=(0, 14), tr=36),
        K(.50, 1.0, bac=(.02, -.26, -.34), bacr=(18, 0, 50), pet=(34, 2, 74), tes=(2, 0, 20), r=R(74, -.20, -.84, -.50, 1.0), rb=(.1, .1, 1), **L, l=R(74, .74, .20, .64, 1.0), lb=(.3, .5, -.7), tr=20),
        K(.66, 1.0, bac=(.03, -.20, -.26), bacr=(8, 0, 160), pet=(16, 0, 190), tes=(0, 0, 160), r=R(190, -.70, -.62, -.34, 1.0), rb=(0, 0, 1), **L, l=R(190, .62, .06, .78, 1.0), lb=R(190, .5, .3, -.7, 0)[:3], tl=0, tr=0),
        K(.82, 1.0, bac=(.0, -.16, -.14), bacr=(0, 0, 270), pet=(2, 0, 296), tes=(-2, 0, 290), r=R(296, -.90, -.40, .14, 1.0), rb=(0, 0, 1), **L, l=R(296, .56, .0, .83, 1.0), lb=R(296, .5, .4, -.6, 0)[:3], sr=(8, 0), sl=(14, 0)),
        K(1, 1.0, bac=(.0, -.12, -.02), bacr=(-3, 0, 350), pet=(-14, 0, 348), tes=(-8, 0, 356), r=R(348, -.34, -.04, .94, 1.0), rb=(-.1, .7, .6), rk=.88, l=R(348, .30, -.10, .95, 1.0), lb=(-.3, .6, .4), gor=(-.9, .0, .2), gol=(.9, .0, .2), sr=(22, 0), sl=(20, 0), tl=16, tr=18)],
        [(.04, .35, .15, -.80, 8, .10, 1.), (.68, .92, .12, -.36, 366, .06, .6)], [(.10, .38, -.17, .33, -50, .05, .6), (.46, .68, .14, -.02, 170, .08, .8), (.80, 1.0, -.13, .06, 330, .05, .6)], (.24, .74), fineg=360, passi=(.35, .92), piu=(T(.42, yl=0), T(.54, yl=60), T(.68, yl=170), T(.92, yl=0)))
    # 5: tutto disteso, le due braccia in cielo, un attimo sospeso; poi cade nella posa più larga e più bassa di tutte, la lama piatta davanti. Resta lì
    m('attacco5', [K(.12, .05, bac=(.0, -.10, .03), bacr=(-6, 0, 0), pet=(-20, 0, -6), tes=(-12, 0, 0), r=(-.22, .14, .97, 1.0), rb=(-.1, .8, .4), rk=.88, l=(.20, .08, .97, 1.0), lb=(-.3, .6, .4), gor=(-.9, .0, .2), gol=(.9, .0, .2), sr=(26, 0), sl=(24, 0), tl=30, tr=34),
        K(.25, .40, bac=(.0, -.16, .02), bacr=(-4, 0, -4), pet=(-24, 0, -10), tes=(-10, 0, 2), r=(-.20, .34, .92, 1.0), rb=(-.1, .9, .2), rk=.84, l=(.22, .20, .95, 1.0), lb=(-.3, .6, .3), sr=(28, 0), sl=(26, 0), zl=.10, tl=34, tr=42),
        K(.40, 1.0, bac=(.0, -.26, -.43), bacr=(26, 0, 4), pet=(48, 0, 8), tes=(-4, 0, 0), r=(-.12, -.90, -.42, 1.0), rb=(.1, -.5, .6), **L, l=(.84, .30, .20, 1.0), lb=(.4, .4, -.8), gor=(-.8, .3, -.3), gol=(.8, .3, -.4), sr=(0, 14), sl=(4, -4), zl=0, tl=0, tr=40),
        K(.52, 1.0, bac=(.0, -.24, -.49), bacr=(22, 0, 0), pet=(40, 0, -6), tes=(-8, 0, 0), r=(.16, -.82, -.56, .90), rb=(.9, -.4, .3), rk=.40, l=(.90, .34, .06, 1.0), lb=(.4, .4, -.8), sr=(0, 10), tr=30),
        K(.72, 1.0, bac=(.0, -.22, -.50), bacr=(18, 0, -4), pet=(30, 0, -16), tes=(-8, 0, 4), r=(.20, -.82, -.54, .84), rb=(1, -.2, .2), rk=.25, l=(.92, .30, .02, 1.0), lb=(.4, .4, -.8), tr=26),
        K(1, 1.0, bac=(.0, -.22, -.49), bacr=(17, 0, -5), pet=(28, 0, -18), tes=(-8, 0, 4), r=(.20, -.82, -.52, .84), rb=(1, -.2, .2), rk=.25, l=(.92, .30, .04, 1.0), lb=(.4, .4, -.8), tr=26)],
        [(.16, .40, .20, -.86, 10, .05, .9)], [(.18, .41, -.22, .36, -56, .05, .6)], (.25, .58), passi=(.40,))
def abilita(M):
    """I gesti delle abilità, coi tempi della simulazione (effetti/eclissario.ts, TEMPI_ECLISSARIO): colpo è l'istante in cui parte il danno. Ognuno ha una raccolta, un gesto largo e una posa finale che resta ferma."""
    def m(n, d, pose, l=(), r=(), colpo=.5, passi=(), extra=None, coda=.62, scia=None, gi=0):
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0); g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')}); a, b = 1 + (coda - .32) / d, 1 + (coda - .04) / d; q = (a + b) / 2; G = lambda k: (*PG[k][:2], PG[k][2] + gi); piedi = dict(l=[PG['l'], *l] + ([Passo(a, q + .02 / d, *G('l'), .05, .5)] if l else []), r=[PG['r'], *r] + ([Passo(q, b, *G('r'), .05, .5)] if r else []))
        x = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .96 / d, **g)], piedi, coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (colpo, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.2, extra=extra); x.morbido = .0088; M[n] = x
        if scia: x.tagli = dict(r=[scia])
    L = dict(rk=.93); ALTE = dict(gor=(-.9, .0, .2), gol=(.9, .0, .2))
    DIETRO = dict(r=(-.72, .66, -.20, 1.0), rb=(-.3, .3, .9), rk=.90)      # la spada lontana dietro mentre lavora la sinistra: braccia opposte
    LARGO = lambda z: ([Passo(.18, .50, .20, -.62, 6, .09, .9)], [Passo(.14, .46, -.19, .34, -56, .05, .6)])
    # Morso d'Ombra: due mascelle. Spada in cielo e artiglio a terra si aprono larghissimi, poi si chiudono di colpo nell'affondo
    m('morso_ombra', .55, [P(.30, bac=(-.01, .04, -.06), bacr=(-4, 0, -30), pet=(-18, 0, -46), tes=(0, 0, 0), r=(-.40, .10, .91, 1.0), rb=(-.2, .8, .3), rk=.86, l=(.44, -.44, -.78, 1.0), lb=(-.6, -.6, .2), gor=(-.9, .1, .1), gol=(.7, .6, .1), sr=(22, 0), tl=16, tr=14),
        P(.545, bac=(.0, -.34, -.36), bacr=(22, 0, 2), pet=(38, 0, 4), tes=(-4, 0, 0), r=(-.14, -.96, -.18, 1.0), rb=(.0, -.4, .7), **L, l=(.14, -.98, -.20, 1.0), lb=(-.9, .1, .1), sr=(0, 14), sl=(0, 14), tl=0, tr=38),
        P(1.0, bac=(.0, -.35, -.39), bacr=(23, 0, 2), pet=(40, 0, 4), tes=(-6, 0, 0), r=(-.02, -.94, -.34, 1.0), rb=(.0, -.4, .6), **L, l=(.04, -.96, -.10, .98), lb=(-.9, .1, .3), tr=38)], [Passo(.30, .545, .14, -.80, 4, .10, 1.)], [Passo(.20, .50, -.17, .30, -54, .04, .5)], .545, (.54,), scia=(.38, .70))
    # Artiglio Spettrale: la mano vuota sale lontano dietro la spalla e strappa tutto il fronte in diagonale, col busto che gira di mezzo giro e la spada che vola indietro
    m('artiglio_spettrale', .6, [P(.27, bac=(.02, .02, -.14), bacr=(-2, 0, 26), pet=(-12, 4, 66), tes=(0, 0, -16), r=(.20, -.97, -.12, .98), rb=(-.6, -.4, .5), rk=.80, l=(.52, .62, .62, 1.0), lb=(.7, .3, .5), gor=(-.8, .3, -.4), gol=(.9, .1, .1), sl=(20, -6), tl=14, tr=12),
        P(.50, bac=(.0, -.32, -.32), bacr=(18, 0, -14), pet=(32, 0, -28), tes=(0, 0, 4), r=(-.80, .44, .20, 1.0), rb=(-.2, .3, .9), **L, l=(.06, -.99, .02, 1.0), lb=(.6, .0, -.7), sl=(2, 16), tl=0, tr=32),
        P(.68, bac=(-.02, -.33, -.38), bacr=(20, 0, -34), pet=(38, 0, -70), tes=(2, 0, 10), r=(-.50, .80, .36, 1.0), rb=(-.2, .3, .9), **L, l=(-.60, -.62, -.50, 1.0), lb=(.2, .2, -.9), sl=(0, 12), tr=34),
        P(1.05, bac=(-.02, -.32, -.38), bacr=(18, 0, -34), pet=(34, 0, -70), tes=(2, 0, 10), r=(-.50, .80, .34, 1.0), rb=(-.2, .3, .9), **L, l=(-.62, -.60, -.48, 1.0), lb=(.2, .2, -.9), tr=34)], [Passo(.20, .50, .15, -.79, 0, .11, 1.)], [Passo(.14, .44, -.18, .31, -56, .04, .5)], .5, (.48,))
    # Balzo Infernale: si stacca da terra tutto aperto con la spada in cielo e ricade in ginocchio, la spada abbattuta raso terra davanti. Resta giù
    def salta(p, u, t): z = .55 * float(math.sin(math.pi * min(1., max(0., (u - .10) / .33))) ** .9) if .10 < u < .43 else 0.; p['bac'] = p['bac'] + V(0, 0, z); p['pl'] = p['pl'] + V(0, .04 * z, z * 1.12); p['pr'] = p['pr'] + V(0, .16 * z, z * 1.0)
    m('balzo_infernale', .7, [P(.09, bac=(.0, .0, -.34), bacr=(14, 0, -10), pet=(32, 0, -14), tes=(-6, 0, 0), r=(-.60, .50, -.60, 1.0), rb=(-.4, .2, .5), rk=.8, l=(.60, .40, -.66, 1.0), lb=(.4, .3, -.8), **GO),
        P(.26, bac=(.0, -.04, .02), bacr=(-8, 0, -6), pet=(-26, 0, -8), tes=(2, 0, 0), r=(-.30, .22, .93, 1.0), rb=(-.1, .7, .4), rk=.84, l=(.66, -.20, .72, 1.0), lb=(.8, .2, .3), sr=(26, 0), sl=(18, 0), gor=(-.9, .0, .1), gol=(.4, .8, -.3), tl=34, tr=48),
        P(.43, bac=(.0, -.16, -.52), bacr=(26, 0, 4), pet=(50, 0, 6), tes=(-16, 0, 0), r=(-.06, -.88, -.46, 1.0), rb=(.1, -.4, .8), **L, l=(.80, .54, .24, 1.0), lb=(.4, .4, -.7), gol=(.4, .4, -.8), sr=(0, 10), tl=0, tr=44),
        P(1.05, bac=(.0, -.15, -.51), bacr=(22, 0, 4), pet=(42, 0, 6), tes=(-18, 0, 0), r=(-.06, -.88, -.46, 1.0), rb=(.1, -.4, .8), **L, l=(.82, .50, .28, 1.0), lb=(.4, .4, -.7), tr=44)], [Passo(.12, .42, .20, -.56, 12, .0, .2)], [Passo(.12, .42, -.18, .34, -36, .0, .2)], .43, (.43,), extra=salta, scia=(.28, .44))
    # Esplosione d'Ombra: accovacciato e chiuso, un giro intero sul tallone con la lama rasa, e alla fine si spalanca: il vortice nasce attorno
    m('esplosione_ombra', .7, [P(.16, bac=(.0, .0, -.42), bacr=(16, 0, -50), pet=(38, 0, -84), tes=(6, 0, -30), r=R(-84, -.30, -.70, -.40, .90), rb=(-.5, -.2, .6), rk=.8, l=R(-84, .50, -.80, -.24, .90), lb=(.2, .2, -1), gor=R(-84, -.8, .2, -.5, 0)[:3], gol=R(-84, .8, .2, -.5, 0)[:3], tl=10, tr=20),
        P(.34, bac=(.0, -.02, -.44), bacr=(14, 0, -200), pet=(30, 0, -226), tes=(4, 0, -210), r=R(-226, -.84, -.40, -.34, 1.0), rb=(0, 0, 1), rk=.90, l=R(-226, .84, -.40, -.30, .96), lb=(0, 0, -1), gor=R(-226, -.7, .4, -.5, 0)[:3], gol=R(-226, .3, .7, -.6, 0)[:3]),
        P(.50, bac=(.0, -.06, -.34), bacr=(4, 0, -350), pet=(-4, 0, -358), tes=(-12, 0, -360), r=R(-358, -.94, -.02, .34, 1.0), rb=(-.1, .3, 1), **L, l=R(-358, .94, -.02, .34, 1.0), lb=(.4, .3, .5), gor=(-.6, .4, -.6), gol=(.6, .4, -.6), sr=(10, 0), sl=(10, 0), tl=0, tr=0),
        P(1.05, bac=(.0, -.06, -.32), bacr=(2, 0, -364), pet=(-10, 0, -368), tes=(-14, 0, -364), r=R(-368, -.92, .06, .38, 1.0), rb=(-.1, .3, 1), **L, l=R(-368, .92, .06, .38, 1.0), lb=(.4, .3, .4))],
        [Passo(.10, .30, .16, -.20, -160, .05, .4), Passo(.30, .49, .30, -.36, -336, .06, .4)], [Passo(.04, .24, -.20, .10, -200, .05, .4), Passo(.26, .47, -.32, .24, -404, .06, .4)], .5, (.49,), scia=(.14, .52), gi=-360)
    # Astro Bianco: le due mani fanno girare la luce al fianco, poi l'affondo più lungo e il palmo che la scaglia
    m('globo_vuoto', .5, [P(.24, bac=(.02, .05, -.22), bacr=(4, 0, 24), pet=(6, 0, 70), tes=(2, 0, -26), r=(.34, -.76, -.30, .76), rb=(-.5, -.5, .6), rk=.5, l=(.60, .62, -.36, .72), lb=(-.3, .3, -.9), **GO, tl=10, tr=8),
        P(.50, bac=(.0, -.34, -.34), bacr=(18, 0, -16), pet=(28, 0, -40), tes=(2, 0, 6), **DIETRO, l=(.02, -.99, .06, 1.0), lb=(1, .0, .1), sl=(2, 18), tl=0, tr=36),
        P(1.05, bac=(.0, -.35, -.36), bacr=(18, 0, -18), pet=(28, 0, -44), tes=(2, 0, 6), **DIETRO, l=(.02, -.99, .10, 1.0), lb=(1, .0, .2), sl=(2, 16), tr=36)], [Passo(.20, .50, .13, -.80, 0, .10, 1.)], [Passo(.14, .44, -.17, .30, -56, .04, .5)], .5, (.48,))
    # Fiamma Pallida: il braccio vuoto sale dritto al cielo con un lampo, tutto disteso; poi la mano si abbatte e il fiore si apre
    m('fuoco_vuoto', .7, [P(.14, bac=(.0, .01, -.26), bacr=(10, 0, -10), pet=(26, 0, -8), tes=(-2, 0, 0), r=(-.66, .34, -.66, .97), rb=(-.3, -.4, .3), rk=.7, l=(.24, -.66, -.70, .97), lb=(-.9, .0, -.1), **GO),
        P(.32, bac=(.0, -.05, .04), bacr=(-6, 0, -12), pet=(-20, 0, -14), tes=(-16, 0, 2), r=(-.78, .30, -.50, 1.0), rb=(-.3, .3, .6), rk=.88, l=(.10, -.06, .99, 1.0), lb=(-.8, .3, .2), gol=(.9, .0, .1), sl=(26, 0), tl=28, tr=30),
        P(.50, bac=(.0, -.24, -.36), bacr=(18, 0, -8), pet=(28, 0, -20), tes=(-6, 0, 4), r=(-.84, .44, .28, 1.0), rb=(-.2, .3, .9), **L, l=(.24, -.92, -.30, 1.0), lb=(.9, .2, .1), sl=(0, 12), tl=0, tr=30),
        P(1.05, bac=(.0, -.24, -.37), bacr=(16, 0, -10), pet=(22, 0, -24), tes=(-8, 0, 4), r=(-.82, .44, .34, 1.0), rb=(-.2, .3, .9), **L, l=(.40, -.90, -.10, 1.0), lb=(.9, .2, .2), tr=30)], [Passo(.30, .50, .18, -.72, 4, .05, .7)], [Passo(.30, .50, -.19, .34, -56, .03, .5)], .5, (.5,))
    # Riflessi Taglienti: la mano davanti al viso raccoglie, poi il braccio taglia l'aria da destra a sinistra e le schegge partono a ventaglio
    m('spiriti_vendicativi', .6, [P(.25, bac=(-.02, .03, -.20), bacr=(4, 0, -44), pet=(6, 0, -88), tes=(0, 0, 10), r=(-.50, .80, -.20, 1.0), rb=(-.3, .3, .9), rk=.88, l=(-.66, -.56, .44, .84), lb=(.1, -.3, -.9), gor=(-.7, .5, -.4), gol=(.9, .1, .2), sl=(10, 6)),
        P(.50, bac=(.0, -.28, -.30), bacr=(14, 0, -6), pet=(20, 0, -4), tes=(2, 0, 0), r=(-.84, .46, .10, 1.0), rb=(-.2, .3, .9), **L, l=(.26, -.96, .08, 1.0), lb=(.3, -.1, -.95), sl=(2, 14), tr=28),
        P(.68, bac=(.02, -.27, -.32), bacr=(12, 0, 16), pet=(16, 0, 44), tes=(2, 0, -14), r=(-.40, -.88, -.10, 1.0), rb=(-.3, -.1, .9), **L, l=(.84, .44, .26, 1.0), lb=(.2, .1, -.95), tr=26),
        P(1.05, bac=(.02, -.26, -.31), bacr=(10, 0, 18), pet=(12, 0, 48), tes=(2, 0, -14), r=(-.36, -.90, -.06, 1.0), rb=(-.3, -.1, .9), **L, l=(.80, .50, .30, 1.0), lb=(.2, .1, -.95), tr=26)], [Passo(.20, .50, .16, -.72, 4, .09, .9)], [Passo(.14, .44, -.18, .32, -54, .04, .5)], .5, (.48,))
    # le quattro benedizioni: gambe larghe, la magia nasce sopra di lui e resta sul corpo
    APRE, CHIUDE = [Passo(.16, .50, .27, -.26, 22, .05, .5)], [Passo(.22, .56, -.27, .16, -34, .05, .5)]
    # la lama messa di piatto davanti agli occhi, il palmo la percorre dall'elsa alla punta e la accende, poi le braccia si aprono
    m('lama_vorace', .5, [P(.30, bac=(.0, .0, -.12), bacr=(2, 0, -4), pet=(0, 0, -6), tes=(4, 0, 0), r=(-.44, -.66, .34, .74), rb=(1, -.1, .05), rk=.0, l=(-.10, -.92, .36, .74), lb=(.3, .2, -.9), gor=(-.9, .1, -.1), gol=(.9, .1, -.1), sr=(8, 4), sl=(8, 4)),
        P(.75, bac=(.0, -.03, -.16), bacr=(0, 0, -2), pet=(-6, 0, 4), tes=(-2, 0, -2), r=(-.44, -.64, .38, .74), rb=(1, -.1, .1), rk=.0, l=(.62, -.68, .40, 1.0), lb=(.4, .0, -.8), gor=(-.9, .1, -.1), gol=(.9, .1, -.1), sr=(10, 4), sl=(10, 6)),
        P(1.15, bac=(.0, -.04, -.22), bacr=(-2, 0, -4), pet=(-12, 0, -6), tes=(-8, 0, 0), r=(-.84, -.20, .50, 1.0), rb=(-.2, .2, 1), **L, l=(.96, -.04, .26, 1.0), lb=(.4, .2, -.8), sr=(12, 0), sl=(8, 0)),
        P(1.6, bac=(.0, -.04, -.22), bacr=(-2, 0, -4), pet=(-10, 0, -6), tes=(-6, 0, 0), r=(-.84, -.20, .46, 1.0), rb=(-.2, .2, 1), **L, l=(.96, -.04, .22, 1.0), lb=(.4, .2, -.8))], APRE, CHIUDE, .75, coda=.74)
    # braccia incrociate e basso, poi le spinge fuori: il guscio si chiude attorno
    m('guscio_ombra', .5, [P(.32, bac=(.0, .0, -.40), bacr=(14, 0, 0), pet=(38, 0, 0), tes=(10, 0, 0), r=(.52, -.74, .10, .74), rb=(.4, .2, .9), rk=.5, l=(-.52, -.76, .04, .74), lb=(.2, .1, -1), gor=(-.8, .1, -.4), gol=(.8, .1, -.4)),
        P(.75, bac=(.0, -.04, -.26), bacr=(0, 0, 0), pet=(-10, 0, 0), tes=(-10, 0, 0), r=(-.90, -.22, -.34, 1.0), rb=(-.3, .1, .9), **L, l=(.90, -.22, -.34, 1.0), lb=(.6, .2, -.6), sr=(4, 0), sl=(4, 0)),
        P(1.6, bac=(.0, -.04, -.27), bacr=(0, 0, 0), pet=(-6, 0, 0), tes=(-8, 0, 0), r=(-.90, -.22, -.36, 1.0), rb=(-.3, .1, .9), **L, l=(.90, -.22, -.36, 1.0), lb=(.6, .2, -.6))], APRE, CHIUDE, .75, coda=.74)
    # il braccio vuoto disegna un arco dal fianco opposto fin sopra la testa e lascia cadere il velo
    m('velo_cinereo', .5, [P(.28, bac=(.0, .01, -.26), bacr=(8, 0, -24), pet=(20, 0, -46), tes=(4, 0, 4), r=(-.62, .60, -.50, 1.0), rb=(-.3, .2, .7), rk=.85, l=(-.56, -.60, -.56, .94), lb=(-.2, -.3, -.9), gor=(-.4, .3, .8), gol=(.80, .30, -.50)),
        P(.75, bac=(.0, -.05, .01), bacr=(-6, 0, 4), pet=(-20, 0, 14), tes=(-14, 0, -4), r=(-.80, .20, -.52, 1.0), rb=(-.3, .3, .6), rk=.88, l=(.26, -.06, .96, 1.0), lb=(.8, .3, .4), gol=(.9, .0, .1), sl=(24, 0), tl=16, tr=18),
        P(1.2, bac=(.0, -.04, -.18), bacr=(0, 0, 0), pet=(-8, 0, 4), tes=(-8, 0, 0), r=(-.82, .10, -.52, 1.0), rb=(-.3, .3, .6), rk=.88, l=(.92, -.18, .28, 1.0), lb=(.3, -.9, .1), sl=(6, 0), tl=0, tr=0),
        P(1.6, bac=(.0, -.04, -.19), bacr=(0, 0, 0), pet=(-6, 0, 2), tes=(-6, 0, 0), r=(-.82, .10, -.52, 1.0), rb=(-.3, .3, .6), rk=.88, l=(.90, -.20, .10, 1.0), lb=(.3, -.9, .0))], APRE, CHIUDE, .75, coda=.74)
    # il pugno batte sul cuore piegandolo, poi le due braccia salgono al cielo e l'alba gli scoppia addosso
    m('patto_sangue', .5, [P(.30, bac=(.0, .0, -.38), bacr=(14, 0, -8), pet=(40, 0, -10), tes=(16, 0, 0), r=(-.62, .44, -.64, 1.0), rb=(-.3, .2, .6), rk=.8, l=(-.42, -.80, -.06, .52), lb=(-.1, -.3, -1), gor=(-.7, .5, -.4), gol=(.9, .1, -.3)),
        P(.75, bac=(.0, -.05, -.06), bacr=(-6, 0, -2), pet=(-24, 0, -4), tes=(-18, 0, 0), r=(-.58, .06, .81, 1.0), rb=(-.2, .3, .8), rk=.90, l=(.52, -.08, .85, 1.0), lb=(-.7, .3, .3), **ALTE, sr=(20, 0), sl=(20, 0), tl=8, tr=10),
        P(1.3, bac=(.0, -.05, -.12), bacr=(-4, 0, -2), pet=(-20, 0, -4), tes=(-16, 0, 0), r=(-.64, .06, .76, 1.0), rb=(-.2, .3, .8), rk=.90, l=(.58, -.08, .80, 1.0), lb=(-.7, .3, .3), sr=(18, 0), sl=(18, 0), tl=0, tr=0),
        P(1.6, bac=(.0, -.05, -.18), bacr=(0, 0, -6), pet=(-8, 0, -10), tes=(-6, 0, 0), r=(-.86, .04, .20, 1.0), rb=(-.2, .3, .9), rk=.90, l=(.86, -.20, .10, 1.0), lb=(-.3, -.6, .5))], APRE, CHIUDE, .75, coda=.74)
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():
        if n.startswith(('arresto', 'ferma_')):      # frenando la spada va in fuori e torna, la mano vuota si apre
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.44, .18, -.40), lama=(-.80, .30, -.52) if n.endswith('g') else (-.60, .74, -.30), ml=(.30, -.26, -.30), lamas=(.75, .1, -.6)), T(.32, md=V_('md', -.10, .02, .08), lama=(-.86, -.20, -.36), ml=V_('ml', .12, .02, .08), lamas=(.7, .0, -.7)), T(.62, md=V_('md', -.04, .0, .03), lama=norm(V(*F['lama']) + V(-.15, 0, .05)), ml=V_('ml', .04, -.02, .02), lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.40)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PF', 'PG', 'riposo', 'allerta', 'cammina', 'corre', 'colpi', 'ritocca', 'abilita'): setattr(pu, k, globals()[k])
    pu.UNA_LAMA = True
    return pu.tutte()
