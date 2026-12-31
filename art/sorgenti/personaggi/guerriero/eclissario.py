"""Le mosse dell'Eclissario: spada nella destra, magia nella sinistra. Le due mani non fanno mai la stessa cosa: una taglia, l'altra afferra, spinge o chiama.
Rifatto il 26/12/2026 dopo la bocciatura di Daniele, con lo studio al rallentatore di docs/39. Fermo sta dritto e duro; in combattimento le gambe sono sempre larghissime, il busto gira di mezzo giro tra un colpo e l'altro e la testa sale e scende.
La serie: affondo lunghissimo da dietro la testa; chiuso con la spada sulla schiena e poi spalancato al cielo; due tagli piatti di dritto e di rovescio; fendente che lo trascina in un giro intero; tutto disteso e poi giù, larghissimo, e resta fermo.
Le abilità d'ombra vanno a terra, quelle di luce salgono al cielo. La mano libera va sempre dalla parte opposta della spada."""
import math
import numpy as np
import movimenti as mv
import pugnali as pu
from movimenti import V, T, Passo, Mossa, con, norm, liscio, urto, eul
from pugnali import P, posa, _gz
from spada import Sola, carica
ELSA, LAMA, COPPIA, VUOTA = .0, 0., -1, True
ARRIVA = (.108, .965)
# secondi disegnati e istante forte. In gioco si stringono sull'intervallo vero, 1 / 2 = 0,5 s (dati/classi.json)
RITMI = dict(attacco1=(.52, .40), attacco2=(.55, .40), attacco3=(.66, .40), attacco4=(.52, .40), attacco5=(.80, .40))
CODA = .42
GO = dict(gor=(-.75, .45, -.45), gol=(.80, .30, -.50))
# lb è la parte del mignolo: (1, 0, 0) = palmo avanti, (-1, 0, 0) = palmo in su, (0, 0, -1) = mano di taglio
FERMO = dict(bac=(-.030, .010, -.030), bacr=(-2, 3, -8), tes=(3, 1, 9), pugno=.6, md=(-.335, -.165, -.505), lama=(-.63, -.64, .44), gor=(-.42, 1, -.10), **{k: v for k, v in posa(pet=(-4, -2, -12), l=(.17, -.13, -.98, .960), lb=(.10, -.25, -1)).items()}, gol=(.32, 1, -.05))
PF = dict(l=(.190, -.060, 20), r=(-.180, .060, -36))
GUARDIA = dict(bac=(-.01, .010, -.135), bacr=(6, 0, -26), tes=(2, 0, 4), pugno=.35, tr=8, tl=0, md=(-.46, -.02, -.42), lama=(-.52, -.80, .30), gor=(-.60, .80, -.10), **posa(pet=(8, 0, -38), l=(.34, -.86, -.34, .92), lb=(.80, .0, -.55)), gol=(.80, .30, -.50))
PG = dict(l=(.13, -.33, 2), r=(-.15, .27, -54))
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
def dentro(p, **k):
    q = posa(pet=(0, 0, 0), **k); [p.__setitem__(x, norm(V(*q[x])) if x.startswith('lam') else V(*q[x])) for x in ('md', 'ml', 'lama', 'lamas') if x in q]
def riposo(p, u, t):
    """Fermo: immobile e dritto, respira appena. A metà alza la mano vuota col palmo in su, la guarda, chiude le dita e la lascia cadere."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.36, .50, u) * (1 - liscio(.66, .80, u))); g = float(liscio(.40, .52, u) * (1 - liscio(.64, .78, u)))
    h = float(liscio(.02, .14, u) * (1 - liscio(.24, .36, u)))      # h: prima guarda dall'altra parte e sposta il peso (31/12)
    p['bac'] = p['bac'] + V(.010 * math.sin(w) + .068 * f - .060 * h, .004 * math.sin(w + 1.1), .003 * s - .008 * (f + h)); p['bacr'] = p['bacr'] + V(0, .6 * math.sin(w) - 4.4 * f + 3.8 * h, 1.0 * math.sin(w + .5) + 5 * f - 4 * h)
    p['pet'] = p['pet'] + V(-2.0 * s, -.4 * math.sin(w + .4) + 6 * g - 6 * h, 1.0 * math.sin(w + .9) + 18 * g - 15 * h); p['tes'] = p['tes'] + V(.6 * e + 12 * g, .5 * math.sin(w + 2) + 3 * g, 1.8 * math.sin(w + 2.2) + 14 * g - 18 * h); p['sr'] = p['sr'] + V(1.8 * e, 0); p['sl'] = p['sl'] + V(1.8 * e, 0)
    p['ml'] = p['ml'] + V(.03 * g + .003 * e, -.075 * g, .250 * g + .006 * e); p['lamas'] = norm(p['lamas'] * (1 - g) + V(-.80, -.35, -.10) * g); p['gol'] = p['gol'] + V(.45 * g, -.40 * g, -.25 * g); p['md'] = p['md'] + V(.004 * e, .004 * math.sin(w), .005 * e); p['lama'] = norm(p['lama'] + V(.03 * math.sin(w + 1), 0, .03 * math.sin(w + 2)))
def allerta(p, u, t):
    """Guardia: ondeggia lento come un serpente, la mano ad artiglio segue il nemico, la punta della spada disegna un piccolo cerchio."""
    w = 2 * math.pi * u; a = math.sin(w); b = math.sin(2 * w); c = math.sin(2 * w + .8)
    p['bac'] = p['bac'] + V(.018 * a, .022 * c, .008 * b); p['bacr'] = p['bacr'] + V(1.0 * a, 1.4 * a, 3.0 * math.sin(w + .5)); p['pet'] = p['pet'] + V(1.6 * c, -1.6 * a, 4.0 * math.sin(w - .3)); p['tes'] = p['tes'] + V(-1.0 * c, 1.0 * a, -3.6 * math.sin(w - .5))
    p['ml'] = p['ml'] + V(.026 * math.sin(w + 1.2), .020 * a, .022 * math.sin(2 * w + .4)); p['md'] = p['md'] + V(.010 * math.sin(w - .8), .014 * c, .012 * c); p['lama'] = p['lama'] + V(.10 * math.cos(2 * w), 0, .10 * math.sin(2 * w)); p['lamas'] = p['lamas'] + V(0, .08 * a, .12 * math.cos(2 * w))
def cammina(f):
    """Camminata: petto fuori, passo misurato. La mano della spada sta al fianco, gomito vicino al corpo, la lama guarda avanti appena in alto e in fuori: la punta arriva tardi e cede a ogni appoggio (docs/39). Il braccio vuoto dondola poco."""
    g0 = pu_cammina(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .45); d = math.cos(a - 1.75); s2 = math.sin(2 * a - 1.1); k = urto(u - .10, .14, .18); p['pet'] = p['pet'] - V(3, 0, 0)
        p['md'] = V(-.335 + .012 * q, -.130 - .095 * q, -.500 + .028 * q * q + .010 * s2); p['lama'] = mv.punta(55. - 6. * d, 29. + 6. * d - 5. * k) @ eul(p['pet'] * V(1, 1, .6)); p['gor'] = V(-.38, 1., -.05); p['sr'] = V(1.5 * s2 - 1.5 * k, 11 * q); p['pugno'] = V(.55)
    return g
def corre(f):
    """Corsa: busto poco avanti e fermo, la lama davanti a sé dal fianco, quasi piatta, come chi sta già per infilzare; la mano ad artiglio taglia l'aria davanti al petto."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.35); s2 = math.sin(2 * a - .9); k = urto(u - .07, .12, .17); p['pet'] = p['pet'] * V(1, .9, .75) + V(1, 0, -5)
        dentro(p, l=(.26, -.62 + .26 * q, -.52 + .06 * s2, .74), lb=(.75, .1, -.6)); p['gol'] = V(.70, .70, -.25); p['sl'] = V(-1 + 2 * s2, -9 * q); p['pugno'] = V(.40)
        p['md'] = V(-.335 + .030 * max(q, 0.), -.120 - .170 * q, -.420 + .050 * q * q + .015 * s2 - .035 * urto(u, .10, .17)); p['lama'] = mv.punta(48. - 7. * d, 22. + 8. * d - 8. * k) @ eul(p['pet'] * V(1, 1, .7)); p['gor'] = V(-.40, 1., -.05); p['sr'] = V(-3 + 3 * s2 - 2.5 * k, 10 * q)
    return g
R = lambda a, *v: _gz(a, *v)
def colpi(M):
    """Riscritti da capo il 27/12/2026 dallo studio al rallentatore (docs/39). La lama non torna mai indietro: ogni colpo è un cerchio intero, parte alta dietro, passa davanti in un lampo e torna alta dietro. Il petto resta aperto, l'artiglio è sempre dalla parte opposta e la posa si tiene.
    1 mulinello: da dietro la testa davanti a tutto braccio, di fuori vicino a terra, di nuovo su dietro; 2 la lama rotola dietro la schiena, poi da terra sale davanti e si butta indietro alta; 3 giro intero con la lama rasa; 4 fendente che chiude tutto, l'unico in cui si vede la schiena; 5 si alza lunghissimo e crolla nella posa più bassa di tutte.
    W è la strada già fatta dal bacino; i piedi si scrivono rispetto al punto d'arrivo."""
    D = mv.SPOSTA; prima = None; GU = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0, tl=0)
    def m(n, pose, l, r, scia, primo='l', coda=CODA, tardi=0., passi=(.37,), gi=0, giro=0, **k):
        nonlocal prima
        if n in RITMI: carica(pose, n not in ('attacco1', 'attacco5'), n in ('attacco1', 'attacco2', 'attacco3', 'attacco4'))
        d, c = RITMI[n]; s = D[n][0]; via = mv.passo_moto(*D[n], d, coda); adv = lambda u: float(via[min(len(via) - 1, int(u * d * 240))]); F = lambda u0, u1, x, y, *z: Passo(u0, u1, x, y - s, *z); g = dict(GU)
        if gi: g.update({x: tuple(V(*GU[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        for u, W, q in pose:
            if 'l' in q: q.setdefault('lb', ART['lb'])
            if 'bac' in q: q['bac'] = (q['bac'][0], -W * s + q['bac'][1] + (adv(u) if u <= 1.001 else s), q['bac'][2])
        a, b = 1 + (.10 + tardi) / d, 1 + (.38 + tardi) / d; q = (a + b) / 2; dopo = 'r' if primo == 'l' else 'l'; piedi = dict(l=[mv.PG['l'], *[F(*i) for i in l]], r=[mv.PG['r'], *[F(*i) for i in r]]); G = lambda k_: (*PG[k_][:2], PG[k_][2] + gi)
        piedi[primo].append(F(a, q + .02 / d, *G(primo), .05, .5)); piedi[dopo].append(F(q, b, *G(dopo), .05, .5))
        x = Sola(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *[(P if 'r' in q else T)(u, **q) for u, W, q in pose], T(1 + coda * .96 / d, **g)], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.3, **k); x.morbido = .0095; x.tagli = dict(r=[scia]); x.giri = gi
        if prima is not None and getattr(prima, 'giri', 0):
            g0 = prima.giri
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; x.piedi[k_][0] = (q0[0], q0[1], q0[2] - g0, q0[3])
        M[n] = prima = x
    K = lambda u, W, **q: (u, W, q); L = dict(rk=.94); GO = dict(gor=(-.80, .40, -.45), gol=(.75, .35, -.55)); Z = lambda a, *v: _gz(a, *v)
    ART = dict(lb=(.9, .1, -.4))      # l'artiglio: palmo in avanti, dita larghe
    # 1: mulinello. La lama va lontana dietro la testa, passa sopra e arriva dritta davanti all'altezza della spalla, scende di fuori e risale dietro: il braccio fa tutto il giro, il petto si riapre
    m('attacco1', [K(.19, .06, bac=(-.03, .06, -.17), bacr=(0, 0, -34), pet=(-7, -5, -58), tes=(1, 0, -2), r=(-.40, .68, .60, 1.), rb=(-.2, -.4, .8), rk=.90, l=(.26, -.95, .02, 1.), **ART, sr=(14, -6), tr=6, **GO),
        K(.295, .54, bac=(-.02, -.05, -.17), bacr=(5, 0, -16), pet=(2, -2, -36), tes=(1, 0, 0), r=(-.30, .30, .90, 1.), rb=(-.2, -.6, .6), rk=.90, l=(.66, -.74, -.04, 1.), sr=(20, 0), tr=16),
        K(.35, .82, r=(-.22, -.54, .81, 1.), rb=(-.2, -.6, -.4), rk=.92, pet=(12, 0, -10), l=(.90, -.30, -.05, 1.), sr=(14, 6)),
        K(.40, 1., bac=(.0, -.25, -.27), bacr=(14, 0, 8), pet=(25, 2, 18), tes=(2, 0, 2), r=(-.14, -.98, .02, 1.), rb=(-.3, .3, -.8), rk=.90, l=(.88, .46, -.02, 1.), sr=(2, 14), tr=34),
        K(.47, 1., bac=(.0, -.26, -.29), bacr=(14, 0, 2), pet=(26, 0, 4), tes=(2, 0, 2), r=(-.48, -.72, -.50, 1.), rb=(-.4, .5, -.4), **L, l=(.92, .30, .04, 1.), sr=(0, 8), tr=32),
        K(.54, 1., bac=(-.02, -.24, -.28), bacr=(12, -2, -16), pet=(18, -3, -30), tes=(2, 0, 4), r=(-.87, -.02, -.49, 1.), rb=(-.2, .8, .3), **L, l=(.84, -.50, .06, 1.), sr=(2, 0), tr=26),
        K(.64, 1., bac=(-.03, -.21, -.26), bacr=(9, -3, -34), pet=(8, -5, -60), tes=(0, 0, 8), r=(-.70, .71, .05, 1.), rb=(-.1, .3, .9), **L, l=(.42, -.90, .10, 1.), sr=(6, -8), tr=20),
        K(1, 1., bac=(-.04, -.17, -.25), bacr=(8, -3, -41), pet=(4, -6, -72), tes=(-1, 0, 12), r=(-.56, .77, .32, 1.), rb=(-.1, .3, .9), **L, l=(.34, -.88, -.02, .86), sr=(9, -9), tr=16)],
        [(.13, .375, .20, -.76, 4, .10, 1.)], [(.33, .50, -.19, .36, -54, .05, .6)], (.25, .66))
    # 2: la mano torna davanti alla spalla e la lama rotola dietro la schiena; poi passa rasa di fuori, sale davanti con tutto il corpo e finisce buttata indietro, alta. È la posa che si tiene più a lungo
    m('attacco2', [K(.14, .10, bac=(-.03, -.12, -.28), bacr=(11, 0, -36), pet=(13, -3, -62), tes=(2, 0, 6), r=(-.66, .74, -.06, 1.), rb=(-.2, .4, .8), rk=.93, l=(.62, -.55, -.42, .62), **ART, sr=(6, -6), tr=10, **GO),
        K(.23, .40, bac=(-.02, -.13, -.31), bacr=(14, 0, -28), pet=(21, 0, -50), tes=(2, 0, 2), r=(-.80, .46, -.38, 1.), rb=(-.4, .3, .7), rk=.93, l=(.54, -.83, -.10, 1.), sr=(2, -4), tr=4),
        K(.32, .74, bac=(-.01, -.16, -.31), bacr=(14, 0, -14), pet=(24, 0, -26), tes=(2, 0, 0), r=(-.84, .06, -.52, 1.), rb=(-.3, -.6, -.4), rk=.92, l=(.74, -.66, -.10, 1.), sr=(0, 4), tl=8),
        K(.40, 1., bac=(.0, -.25, -.22), bacr=(8, 0, 4), pet=(12, 0, 10), tes=(0, 0, 2), r=(-.22, -.97, -.08, 1.), rb=(.0, .1, .9), **L, l=(.92, .38, -.06, 1.), sr=(4, 14), tl=26),
        K(.47, 1., bac=(-.02, -.24, -.17), bacr=(2, 0, -8), pet=(-2, -2, -14), tes=(-3, 0, 2), r=(-.30, -.52, .80, 1.), rb=(-.1, .5, .8), **L, l=(.94, -.10, -.22, 1.), sr=(16, 6), tl=20),
        K(.55, 1., bac=(-.04, -.21, -.17), bacr=(-2, -2, -26), pet=(-13, -5, -46), tes=(-6, 0, 6), r=(-.44, .24, .86, 1.), rb=(-.1, .8, .4), **L, l=(.66, -.72, -.20, 1.), sr=(20, -2), tl=10),
        K(.68, 1., bac=(-.05, -.18, -.18), bacr=(-3, -3, -36), pet=(-16, -7, -64), tes=(-6, 0, 12), r=(-.52, .62, .58, 1.), rb=(-.1, .8, .2), **L, l=(.40, -.90, -.14, 1.), sr=(16, -8), tl=6),
        K(1, 1., bac=(-.05, -.15, -.19), bacr=(-1, -3, -41), pet=(-13, -7, -72), tes=(-5, 0, 14), r=(-.52, .72, .46, 1.), rb=(-.1, .8, .1), **L, l=(.36, -.86, -.26, .86), sr=(13, -9), tl=4)],
        [(.42, .62, .20, .13, -24, .05, .5)], [(.14, .385, -.19, -.58, -6, .10, 1.)], (.27, .68), primo='r')
    # 3: la lama scende dietro all'altezza del fianco e trascina il corpo in un giro intero, larghissima e piatta; le braccia sono due ali. Si ferma dove era partita, alta dietro
    m('attacco3', [K(.14, .08, bac=(-.04, -.02, -.27), bacr=(7, 0, -48), pet=(6, -4, -86), tes=(1, 0, 8), r=(-.62, .78, .0, 1.), rb=(-.1, .6, .6), rk=.93, l=(.60, -.52, -.50, .62), **ART, sr=(2, -8), tr=6, **GO),
        K(.27, .42, bac=(-.02, -.08, -.28), bacr=(11, 0, -18), pet=(14, 0, -48), tes=(2, 0, 0), r=(-.98, .12, -.16, 1.), rb=(-.1, .2, .9), **L, l=(.62, -.78, .0, 1.), sr=(0, 0), tr=12),
        K(.40, .86, bac=(-.02, -.20, -.29), bacr=(12, 2, 30), pet=(16, 4, 26), tes=(2, 0, 10), r=(-.08, -.99, -.12, 1.), rb=(.8, -.2, .1), **L, l=(.70, .71, .08, 1.), sr=(0, 12), tr=30),
        K(.49, 1., bac=(-.03, -.23, -.25), bacr=(8, 2, 106), pet=(10, 4, 108), tes=(2, 0, 100), r=Z(108, -.40, -.91, -.04, 1.), rb=(0, 0, 1), **L, l=Z(108, .66, .74, .12, 1.), lb=(0, 0, -1), sr=(0, 6)),
        K(.58, 1., bac=(-.03, -.21, -.21), bacr=(4, 0, 188), pet=(4, 0, 194), tes=(2, 0, 214), r=Z(194, -.78, -.62, .05, 1.), rb=(0, 0, 1), **L, l=Z(194, .86, .48, .14, 1.), lb=(0, 0, -1), sr=(2, 0)),
        K(.68, 1., bac=(-.03, -.19, -.21), bacr=(4, 0, 258), pet=(2, -2, 254), tes=(1, 0, 304), r=Z(254, -.96, -.16, .20, 1.), rb=(0, 0, 1), **L, l=Z(254, .98, .02, .12, 1.), lb=(0, 0, -1), sr=(6, -4), tr=10),
        K(.80, 1., bac=(-.04, -.17, -.24), bacr=(7, -2, 304), pet=(4, -5, 282), tes=(0, 0, 354), r=(-.64, .70, .32, 1.), rb=(-.1, .4, .9), **L, l=(.36, -.92, .10, 1.), lb=(.9, .1, -.4), sr=(10, -9), tr=4),
        K(1, 1., bac=(-.04, -.15, -.25), bacr=(7, -3, 316), pet=(3, -6, 286), tes=(-1, 0, 368), r=(-.52, .75, .40, 1.), rb=(-.1, .4, .9), **L, l=(.32, -.90, -.06, .86), lb=(.9, .1, -.4), sr=(10, -9), tr=2)],
        [(.335, .66, .20, -.62, 356, .10, .8)], [(.07, .325, -.17, -.24, 30, .09, 1.), (.40, .82, -.19, -.16, 306, .012, .3)], (.25, .74), gi=360)
    # 4: da alta dietro la lama passa sopra la testa e taglia tutto in diagonale; il petto si chiude, si vede la schiena, l'artiglio vola in alto dietro
    m('attacco4', [K(.17, .06, bac=(-.03, -.02, -.13), bacr=(0, 0, -40), pet=(-14, -4, -66), tes=(-3, 0, 6), r=(-.36, .52, .77, 1.), rb=(-.1, .8, -.3), rk=.80, l=(.50, -.80, -.04, .88), **ART, sr=(18, -4), tr=6, tl=8, **GO),
        K(.29, .58, bac=(-.02, -.10, -.13), bacr=(3, 0, -14), pet=(0, 0, -28), tes=(-1, 0, 0), r=(-.36, -.06, .93, 1.), rb=(-.2, .8, .3), rk=.84, l=(.74, -.66, .06, 1.), sr=(20, 2), tr=16, tl=0),
        K(.34, .80, r=(-.30, -.58, .76, 1.), rb=(-.2, .5, .7), rk=.90, pet=(12, 2, -4), l=(.94, -.10, .10, 1.), sr=(12, 8)),
        K(.40, 1., bac=(.0, -.26, -.29), bacr=(17, 2, 16), pet=(30, 5, 28), tes=(3, 0, 4), r=(-.02, -.95, -.30, 1.), rb=(.2, -.3, -.6), **L, l=(.76, .60, .24, 1.), sr=(0, 14), tr=36),
        K(.50, 1., bac=(.02, -.27, -.33), bacr=(18, 3, 34), pet=(34, 7, 60), tes=(3, 0, 2), r=(.56, -.66, -.50, 1.), rb=(.7, .2, -.2), rk=.92, l=(.34, .84, .42, 1.), sr=(0, 12), tr=38),
        K(.63, 1., bac=(.03, -.24, -.33), bacr=(17, 2, 46), pet=(32, 7, 86), tes=(4, 0, -8), r=(.80, -.34, -.49, .98), rb=(.4, .8, .0), rk=.84, l=(-.04, .86, .50, 1.), sr=(0, 9), tr=35),
        K(1, 1., bac=(.04, -.20, -.32), bacr=(15, 1, 52), pet=(28, 7, 96), tes=(4, 0, -16), r=(.86, -.18, -.47, .96), rb=(.2, .9, .2), rk=.72, l=(-.16, .84, .52, 1.), sr=(0, 7), tr=31)],
        [(.13, .385, .20, -.76, 4, .11, 1.)], [(.33, .50, -.18, .36, -54, .05, .6)], (.26, .60))
    # 5: si srotola e si alza lunghissimo, la lama torna dietro la testa e l'artiglio indica il cielo; poi crolla giù con tutto il peso, la lama a terra davanti, e resta lì
    m('attacco5', [K(0.107, .10, bac=(.02, -.12, -.20), bacr=(7, 0, 8), pet=(8, 0, 20), tes=(1, 0, 0), r=(-.30, -.78, .12, .92), rb=(-.6, .1, .7), rk=.62, l=(.86, .40, .10, 1.), **ART, sr=(6, 4), tl=0, **GO),
        K(0.196, .36, bac=(.0, -.13, .02), bacr=(-4, 0, -20), pet=(-14, -3, -40), tes=(-8, 0, 2), r=(-.52, .10, .84, 1.), rb=(-.2, .9, .3), rk=.72, l=(.40, -.58, .71, 1.), sr=(20, 0), sl=(14, 0), zl=.05, tl=16),
        K(0.276, .62, bac=(.0, -.16, .05), bacr=(-6, 0, -18), pet=(-20, -2, -34), tes=(-10, 0, 0), r=(-.34, .44, .83, 1.), rb=(-.1, .9, .0), rk=.70, l=(.36, -.44, .82, 1.), sr=(24, -2), sl=(18, 0), zl=.02),
        K(0.338, .88, bac=(.0, -.20, -.10), bacr=(6, 0, -4), pet=(2, 0, -8), tes=(-4, 0, 0), r=(-.20, -.36, .91, 1.), rb=(-.1, .6, .8), rk=.86, l=(.82, -.30, .48, 1.), sr=(18, 6), zl=0),
        K(0.4, 1., bac=(.0, -.27, -.40), bacr=(20, 0, 6), pet=(36, 2, 12), tes=(-2, 0, 0), r=(-.06, -.97, -.18, 1.), rb=(.0, -.3, -.6), **L, l=(.78, .50, .36, 1.), sr=(0, 12), tl=0, tr=32),
        K(0.476, 1., bac=(.02, -.29, -.53), bacr=(23, 0, 16), pet=(45, 3, 30), tes=(2, 0, 0), r=(.28, -.84, -.42, 1.), rb=(.4, -.5, .1), rk=.92, l=(.50, .70, .54, 1.), sr=(-2, 10), tr=38),
        K(0.596, 1., bac=(.02, -.27, -.49), bacr=(21, 0, 20), pet=(40, 3, 37), tes=(-6, 0, -2), r=(.34, -.83, -.38, 1.), rb=(.5, -.4, .1), rk=.90, l=(.44, .76, .50, 1.)),
        K(1.1, 1., bac=(.02, -.24, -.50), bacr=(21, 0, 23), pet=(40, 3, 43), tes=(-12, 0, -6), r=(.38, -.80, -.40, .99), rb=(.5, -.3, .1), rk=.88, l=(.36, .80, .46, 1.), tr=34)],
        [(0.213, 0.391, .22, -.80, 6, .16, .9)], [(0.027, 0.204, -.21, .40, -56, .06, .8)], (.29, .51), coda=.62, tardi=.14, passi=(.39,))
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
def andatura(M):
    """Passo felpato: un piede quasi davanti all'altro, bacino più basso e petto in avanti; in corsa più lungo e più chinato del Guerriero (29/12: camminavano uguali)."""
    for n, m in M.items():
        if n.startswith('cammina'): x, b, r, p, t = .42, -.024, 2, 6, 1
        elif n.startswith('corre'): x, b, r, p, t = .80, -.030, 3, 8, 0
        else: continue
        g = m.g; g['bac'] = g['bac'] + V(0, 0, b); g['bacr'] = g['bacr'] + V(r, 0, 0); g['pet'] = g['pet'] + V(p, 0, 0); g['tes'] = g['tes'] + V(t, 0, 0)
        for k in ('pl', 'pr'): g[k] = g[k] * np.array([x, 1, 1, 1, 1])
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():
        if n.startswith(('arresto', 'ferma_')):      # frenando la spada va in fuori e torna, la mano vuota si apre
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.44, .18, -.40), lama=(-.56, -.80, .20), ml=(.30, -.26, -.30), lamas=(.75, .1, -.6)), T(.32, md=V_('md', -.10, .02, .08), lama=(-.62, -.70, .02), ml=V_('ml', .12, .02, .08), lamas=(.7, .0, -.7)), T(.62, md=V_('md', -.04, .0, .03), lama=norm(V(*F['lama']) + V(-.15, 0, .05)), ml=V_('ml', .04, -.02, .02), lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.40)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PF', 'PG', 'riposo', 'allerta', 'cammina', 'corre', 'colpi', 'ritocca', 'abilita'): setattr(pu, k, globals()[k])
    pu.UNA_LAMA = True; M = pu.tutte(); andatura(M if isinstance(M, dict) else {m.nome: m for m in M}); return M
