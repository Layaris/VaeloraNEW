"""Le mosse degli Ossuti: un corpo morto tenuto insieme a fatica. Pesa, trascina il piede destro, la testa cerca il bersaglio, la mandibola batte.
Assi: +Z davanti, +Y alto, +X sinistra dello scheletro. Le voci delle tappe sono quelle di `posa` in scheletro.py; bd/bs e ld/ls (polsi e lame nel mondo) le traduce moto_ossa.mondo."""
import numpy as np
from forma import V, unita, gradino
from moto_ossa import fluide_ritardo, mondo, pesi, passi, onda, terna_onda

VP, TP, VC, TC = .95, 1.22, 3.4, .62      # velocita' del passo e della corsa come prima: le usa il gioco
def prepara(S):
    PU = S.PUGNO; uno = lambda q: mondo(S, [(0, q)])[0][1]
    # la guardia: ginocchia molli, schiena curva, collo in fuori, la spalla dell'arma piu' bassa
    G = uno(dict(pos=(.012, -.055, -.025), rot=(8, -12, -2), lombi=(9, -3, 2), torace=(13, 3, 3), collo=(13, 6, -2), testa=(-40, 8, 4), bd=(-.27, -.95, .13, .515), ld=(-.12, -.45, .88), bs=(.24, -.90, .28, .500), ls=(.12, .15, 1), Ps=(.045, 0, .12, 0, 8), Pd=(-.050, 0, -.14, 0, -24),
                 Ds=PU, Dd=PU, bocca=0., vento=(2., 0.), Cs=(0, 0, -3), Cd=(0, 0, 7), Ks=(.55, -.2, -1), Kd=(-.6, -.2, -1), Gs=(0, 0, 1), Gd=(-.12, 0, 1), storta=0.))
    S.GUARDIA.update(G)
    # ---------------------------------------------------------------- fermo: 6,4 secondi, due gesti (cerca con la testa; il corpo cede da un lato e si rimette insieme)
    TF = 6.4
    def ferma(t):
        f = t / TF; q = dict(G); s = np.sin(2 * np.pi * f); r = np.sin(6 * np.pi * f + .6)      # il peso passa piano da una gamba all'altra, tre volte si gonfia come un respiro ricordato
        peso = onda(f, (0, 0), (.14, .8), (.30, .9), (.46, -.2), (.60, -1.), (.78, -.9), (.92, -.1)); cede = onda(f, (0, 0), (.56, 0), (.605, 1.), (.655, .62), (.70, .78), (.80, .25), (.86, 0)); su = onda(f, (0, 0), (.72, 0), (.80, 1), (.88, 0))
        gx = onda(f, (0, 0), (.10, 0), (.145, 26), (.27, 30), (.32, -24), (.43, -27), (.50, 0), (.60, 6), (.80, -4)); gz = onda(f, (0, 0), (.10, 0), (.15, -9), (.28, -13), (.325, 12), (.42, 9), (.50, 0), (.60, -16), (.70, -13), (.81, 9), (.88, 0))
        q['pos'] = (.012 + .034 * peso, -.055 - .012 * abs(peso) + .005 * r - .040 * cede + .012 * su, -.025 + .010 * s + .012 * cede); q['rot'] = (8 + 4 * cede, -12 + 4 * peso, -2 - 3.2 * peso + 3 * cede); q['lombi'] = (9 + 1.2 * r + 6 * cede - 5 * su, -3 - 3 * peso, 2 + 4.0 * peso + 5 * cede - 3 * su)
        q['torace'] = (13 + 1.8 * r + 7 * cede - 9 * su, 3 + .22 * gx, 3 + 2.0 * peso + 7 * cede - 6 * su); q['collo'] = (13 - .8 * r + 5 * cede - 4 * su, 6 + .30 * gx, -2 + .3 * gz); q['testa'] = (-40 - 1.5 * r - 5 * cede + 4 * su, 8 + .62 * gx, 4 + .8 * gz); q['bocca'] = 3.5 * gradino(.125, .15, f) * (1 - gradino(.27, .31, f)) + 11 * cede ** 2 + 6 * su
        q['Cs'] = (0, 0, -3 - 9 * cede + 5 * su); q['Cd'] = (0, 0, 7 - 3 * cede - 6 * su)
        q = {**q, **uno({**q, 'bd': (-.27 - .02 * peso, -.95, .13 + .03 * r + .05 * cede, .515), 'ld': (-.12 + .05 * peso, -.45 + .015 * r + .10 * su - .02 * cede, .88), 'bs': (.24 + .05 * peso - .05 * cede, -.90, .28 - .05 * r - .12 * cede, .500 + .012 * cede), 'ls': (.12, .15 + .1 * r, 1)})}
        q['Ds'] = PU + 9 * onda(f, (0, 0), (.20, .7), (.40, 0), (.66, 1.4), (.82, 0)); q['Pd'] = (-.050, 0, -.14, 7 * gradino(0, .8, peso), -24); q['vento'] = (3 + 2 * s, 2 * s); return q
    fermo = pesi(S, ferma, TF, True, .8)
    # fermo2: si spegne (la testa crolla sul petto, le braccia penzolano) e si risveglia di colpo scuotendo le ossa
    T2 = 5.2
    def spento(t):
        f = t / T2; q = dict(G); g = onda(f, (0, 0), (.10, .10), (.30, .95), (.52, 1.05), (.60, 1.), (.655, -.32), (.72, .06), (.80, 0)); sc = np.sin((f - .66) * 2 * np.pi * 34) * gradino(.655, .685, f) * (1 - gradino(.70, .84, f)); w = np.sin(2 * np.pi * f)
        q['pos'] = (.012 + .012 * w, -.055 - .055 * g, -.025 - .02 * g); q['rot'] = (8 + 3 * g, -12 + 4 * g + 1.2 * sc, -2 + 2.5 * g); q['lombi'] = (9 + 9 * g, -3, 2 + 3 * g); q['torace'] = (13 + 13 * g, 3 + 3.5 * sc, 3 + 5 * g); q['collo'] = (13 + 16 * g, 6 - 5 * g, -2 + 5 * g); q['testa'] = (-40 + 46 * g, 8 - 6 * g + 9 * sc, 4 + 12 * g); q['bocca'] = 9 * max(g, 0) ** 2 + 15 * gradino(.64, .67, f) * (1 - gradino(.70, .80, f))
        q['Cs'] = (0, 0, -3 - 8 * g); q['Cd'] = (0, 0, 7 + 2 * g); q = {**q, **uno({**q, 'bd': (-.27 + .10 * g, -.95, .13 + .02 * g, .515), 'ld': (-.12, -.45 - .02 * g, .88), 'bs': (.24 - .10 * g, -.92, .28 - .16 * g, .500 + .025 * g), 'ls': (.12, .15, 1)})}; q['Ds'] = PU + 14 * max(g, 0); q['vento'] = (2 + 2 * w, w); return q
    # ---------------------------------------------------------------- passo: la gamba sinistra fa il lavoro, la destra viene tirata con l'anca e il piede gratta per terra; poi il corpo ci cade sopra
    PIEDI = dict(s=dict(inizio=0., appoggio=.655, centro=.030, largo=.012, giro=5., alza=.075, punta=30., tacco=15., calcio=10., presto=.80), d=dict(inizio=.555, appoggio=.565, centro=-.100, largo=.030, giro=-20., alza=.010, punta=26., tacco=2., stacca=.70, trascina=40., fuori=.055, storce=-9., frena=.8))
    def _passo(t):
        f = t / TP; q, su = passi(t, TP, VP, PIEDI); q = {**G, **q}; o = lambda *p: onda(f, *p)
        x = o((.02, .000), (.30, .040), (.52, .022), (.70, -.040), (.90, -.030)); q['pos'] = (x, 0, o((0, .010), (.14, -.012), (.42, .004), (.58, .026), (.74, .006)))
        q['rot'] = (o((0, 9), (.30, 5), (.60, 13), (.80, 8)), o((0, -9), (.30, 3), (.57, 9), (.80, 0)), o((0, 0), (.18, -5), (.36, -8), (.55, -1), (.68, 4), (.85, 1)))
        q['lombi'] = (o((.02, 9), (.32, 6), (.63, 13), (.82, 9)), o((.02, 4), (.32, -1), (.59, -5), (.82, 0)), o((.02, 0), (.32, -4), (.62, 3), (.80, 5)))
        q['torace'] = (o((.05, 14), (.34, 9), (.67, 20), (.85, 13)), o((.05, 11), (.34, 0), (.62, -12), (.85, 1)), o((.05, 0), (.22, -4), (.40, -8), (.68, 8), (.85, 5)))
        q['collo'] = (o((.08, 12), (.37, 9), (.72, 16), (.88, 13)), o((.08, 0), (.62, 4)), o((.08, 0), (.40, 5), (.72, -5)))
        q['testa'] = (o((.10, -40), (.38, -31), (.70, -52), (.90, -40)), o((.10, 0), (.40, 5), (.66, 1), (.90, 7)), o((.10, 5), (.42, 13), (.74, -4), (.90, 0))); q['bocca'] = o((0, 1), (.40, 5), (.60, 1), (.80, 2))
        q['Cs'] = (0, o((0, 0), (.55, -7)), o((0, -3), (.36, -6), (.68, 2))); q['Cd'] = (0, o((0, 5), (.55, 0)), o((0, 7), (.36, 0), (.68, 13)))
        q.update({k: v for k, v in uno({**q, 'bs': (.25, -.93, o((.04, -.16), (.60, .40)), .508), 'ls': (.1, .15, 1), 'bd': (o((0, -.24), (.40, -.32), (.70, -.20)), -.95, o((.06, .22), (.62, -.08)), .520), 'ld': (o((0, -.10), (.60, -.20)), o((.05, -.42), (.35, -.40), (.66, -.47)), .88)}).items() if k[0] in 'ML'}); q['Ds'] = PU + 8; q['vento'] = (6 + 3 * np.sin(4 * np.pi * f), 3 * np.sin(2 * np.pi * f)); return q, su
    QUOTA = {}
    def quota(nome, passo, T, teso, giu):   # altezza del bacino lungo il ciclo: gamba d'appoggio quasi distesa, curva ammorbidita, e un cedimento a ogni appoggio
        if nome not in QUOTA:
            y = np.array([S.altezza(*passo(a), teso) for a in np.arange(56) / 56 * T]); k = np.exp(-np.linspace(-2, 2, 9) ** 2); k /= k.sum(); z = sum(np.roll(y, i - 4) * k[i] for i in range(9)); z = z - max((z - y).max() - .003, 0) + np.array([giu(a) for a in np.arange(56) / 56]); QUOTA[nome] = np.append(z, z[0])
        return QUOTA[nome]
    def camminata(t): q, _ = _passo(t); y = quota('p', _passo, TP, .985, lambda f: onda(f, (0, 0), (.08, -.012), (.22, 0), (.52, 0), (.64, -.026), (.78, -.004))); q['pos'] = (q['pos'][0], float(np.interp((t % TP) / TP * 56, np.arange(57), y)), q['pos'][2]); return q
    cammina = pesi(S, camminata, TP, True, .75)
    # ---------------------------------------------------------------- corsa: si butta in avanti e le gambe la rincorrono; arma bassa di lato, la mano libera protesa
    PC = dict(s=dict(inizio=0., appoggio=.35, centro=-.055, largo=-.004, giro=4., alza=.20, punta=56., tacco=6., calcio=40.), d=dict(inizio=.52, appoggio=.33, centro=-.085, largo=.006, giro=-10., alza=.17, punta=58., tacco=2., calcio=30., fuori=.045))
    def corsa(t):
        f = t / TC; q, _ = passi(t, TC, VC, PC); q = {**G, **q}; o = lambda *p: onda(f, *p)
        q['pos'] = (o((.17, .020), (.68, -.030)), -.075 + o((.0, .012), (.14, -.050), (.42, .034), (.66, -.062), (.92, .036)), .035 + o((.1, -.012), (.38, .012), (.62, -.014), (.88, .012))); q['rot'] = (o((.05, 17), (.18, 22), (.40, 15), (.70, 25), (.92, 16)), o((.04, -13), (.55, 13)), o((.17, -6), (.68, 5)))
        q['lombi'] = (o((.10, 9), (.24, 13), (.46, 7), (.76, 15), (.96, 8)), o((.08, 7), (.60, -7)), o((.22, 2), (.72, 1))); q['torace'] = (o((.13, 10), (.28, 17), (.50, 9), (.80, 20), (.98, 10)), o((.10, 15), (.63, -17)), o((.22, 6), (.74, -7)))
        q['collo'] = (o((.18, 8), (.34, 12), (.84, 14), (.05, 6)), o((.12, -6), (.66, 6)), 0); q['testa'] = (o((.20, -42), (.36, -50), (.55, -38), (.88, -55), (.05, -38)), o((.14, -4), (.68, 6)), o((.25, -5), (.76, 6))); q['bocca'] = 6 + o((.2, 0), (.35, 8), (.6, 0), (.85, 9))
        q['Cs'] = (0, o((.1, 6), (.6, -14)), -2); q['Cd'] = (0, o((.1, -8), (.6, 8)), 6)
        q.update({k: v for k, v in uno({**q, 'bs': (.30, o((.1, -.62), (.6, -.28)), o((.08, .30), (.60, .95)), .47), 'ls': (.05, .5, 1), 'bd': (o((.1, -.42), (.6, -.55)), -.80, o((.08, .16), (.60, -.38)), .515), 'ld': (o((.1, -.18), (.6, -.42)), o((.1, -.14), (.35, -.20), (.6, -.24)), .90)}).items() if k[0] in 'ML'}); q['Ds'] = PU + 26; q['Ks'] = (.7, -.5, -.6); q['Kd'] = (-.7, .1, -1); q['vento'] = (19 + 5 * np.sin(4 * np.pi * f), 5 * np.sin(2 * np.pi * f)); return q
    corre = pesi(S, corsa, TC, True, .42)
    F0 = dict(ferma(0.)); S.F0.update(F0)
    # ritardi: nel caricare il corpo comanda e l'arma segue; nel colpo il bacino parte per primo, la testa arriva per ultima
    COLPI = dict(rot=-.030, lombi=-.018, torace=0., collo=.030, testa=.055, bocca=.03, Ms=.035, Ls=.035, Cs=.03)
    # ---------------------------------------------------------------- attacca1: fendente dall'alto. Impatto a 0,50 s. Si guarda un fabbro all'incudine: si allunga tutto, poi si piega in due sopra il colpo
    FEND = mondo(S, [(0, F0), (.12, dict(pos=(-.005, -.090, -.050), rot=(12, -20, -1), lombi=(12, -8, 1), torace=(14, -8, 4), collo=(10, 14, 0), testa=(-38, 20, 2), bd=(-.42, -.78, .10, .47), ld=(-.35, -.10, .93), bs=(.28, -.70, .55, .46))),
        (.31, dict(pos=(-.045, -.050, -.135), rot=(-6, -32, 2), lombi=(-8, -16, 2), torace=(-12, -20, -4), collo=(6, 30, 0), testa=(-6, 30, 2), bd=(-.50, .80, -.15, .40), ld=(.30, .42, -.86), Kd=(-1, .1, .3), bs=(.30, .10, .95, .46), ls=(-.3, .8, .5), Ks=(.8, -.6, -.2), Cd=(0, -6, -20), Cs=(0, -8, -4), Ps=(.045, .02, .14, 14, 8), Ds=8., bocca=7., vento=(-4, 0))),
        (.385, dict(pos=(-.030, -.045, -.105), rot=(-7, -30, 1), torace=(-15, -21, -4), bd=(-.42, .88, -.10, .41), ld=(.28, .30, -.92), Ps=(.045, .095, .27, 8, 6))),
        (.445, dict(pos=(.000, -.080, .055), rot=(4, -8, 0), lombi=(2, -2, 0), torace=(2, -2, -2), bd=(-.10, .74, .50, .46), ld=(.05, .90, -.30), Kd=(-1, .1, .1), Ps=(.045, .035, .42, -9, 5), testa=(-20, 8, 0), collo=(6, 8, 0), Cd=(0, 8, -10))),
        (.50, dict(pos=(.018, -.130, .205), rot=(10, 18, -1), lombi=(7, 13, -1), torace=(9, 17, 2), bd=(-.12, -.10, 1., .535), ld=(.04, .40, .92), Kd=(-1, -.4, 0), Ps=(.045, 0, .47, 0, 5), Pd=(-.050, 0, -.14, 30, -20), testa=(-30, -16, 0), collo=(4, -14, 0), bs=(.75, -.45, -.30, .47), Cd=(0, 22, -2), Cs=(0, 10, -6), bocca=20., vento=(12, 0), Ds=20.)),
        (.555, dict(bd=(.16, -.46, .88, .530), ld=(.36, -.26, .89), rot=(19, 22, -2), lombi=(16, 15, -1), torace=(20, 20, 3), pos=(.024, -.185, .225))),
        (.64, dict(bd=(.34, -.76, .56, .515), ld=(.62, -.45, .64), rot=(22, 24, -2), lombi=(19, 16, -2), torace=(25, 23, 3), pos=(.024, -.205, .225), testa=(-44, -14, 6), bs=(.70, -.40, -.60, .48), bocca=12.)),
        (.755, dict(bd=(.32, -.80, .52, .512), ld=(.60, -.46, .65), rot=(20, 21, -1), torace=(23, 20, 4), pos=(.022, -.190, .205), testa=(-40, -10, 8), bocca=5., vento=(4, 0))),
        (.92, dict(pos=(.010, -.095, .070), rot=(13, 2, 2), lombi=(14, 4, 3), torace=(18, 6, 6), collo=(12, 0, 0), testa=(-44, 4, 6), bd=(-.05, -.90, .30, .50), ld=(.15, -.50, .85), Kd=(-.6, -.25, -.9), Ps=(.045, .040, .27, 10, 8), Pd=(-.050, 0, -.14, 12, -23), bs=(.35, -.88, .05, .50), ls=(.12, .15, 1), Ks=(.55, -.2, -1), Cd=(0, 3, 6), Cs=(0, 0, -4), Ds=PU)), (1.12, F0)])
    # ---------------------------------------------------------------- attacca2: rovescio largo dalla spalla sinistra. Impatto a 0,46 s
    ROV = mondo(S, [(0, F0), (.11, dict(pos=(.025, -.090, -.045), rot=(12, 4, -3), lombi=(12, 6, -2), torace=(17, 8, -2), testa=(-44, -6, 0), bd=(-.05, -.85, .48, .47), ld=(.30, -.25, .92))),
        (.28, dict(pos=(.045, -.105, -.060), rot=(9, 34, -5), lombi=(8, 18, -3), torace=(12, 26, -2), collo=(8, -26, 0), testa=(-28, -36, -6), bd=(.72, .18, .62, .47), ld=(.70, .52, -.48), Kd=(-.5, -.7, .5), Cd=(0, 26, -6), bs=(.85, -.30, -.42, .46), Cs=(0, 14, 2), Ds=12., bocca=6., vento=(3, -6))),
        (.35, dict(bd=(.70, .24, .60, .47), ld=(.66, .52, -.55), pos=(.042, -.100, -.030), Pd=(-.045, .055, .02, 14, -14))),
        (.415, dict(pos=(.010, -.115, .110), rot=(9, 14, -2), lombi=(7, 8, -1), torace=(10, 10, 0), bd=(.42, .04, .90, .51), ld=(.86, .24, .42), testa=(-24, -16, 0), collo=(6, -10, 0), Pd=(-.035, .025, .29, -6, -8))),
        (.46, dict(pos=(-.018, -.135, .245), rot=(10, 4, 1), lombi=(7, 3, 1), torace=(10, 4, -2), bd=(.30, -.20, .94, .535), ld=(.16, .30, .94), Kd=(-.8, -.6, 0), Pd=(-.035, 0, .39, 0, -8), Ps=(.045, 0, .10, 30, 16), testa=(-26, 14, 0), collo=(6, 12, 0), bs=(.80, -.55, -.15, .47), bocca=17., vento=(8, 8), Cd=(0, 6, 0), Ds=20.)),
        (.52, dict(bd=(-.55, -.16, .80, .525), ld=(-.66, .06, .75), torace=(11, -18, -5), rot=(11, -16, 3), lombi=(8, -9, 1), Cd=(0, -4, 0))),
        (.62, dict(pos=(-.040, -.165, .225), bd=(-.96, -.14, .10, .52), ld=(-.88, .10, -.46), torace=(13, -34, -8), lombi=(10, -15, 2), rot=(12, -28, 4), testa=(-26, 36, 6), collo=(8, 24, 0), bs=(.55, -.55, .60, .47), Cd=(0, -16, 0))),
        (.73, dict(pos=(-.036, -.150, .190), bd=(-.94, -.26, .06, .515), ld=(-.88, -.02, -.44), torace=(15, -31, -6), bocca=5., vento=(3, 2))),
        (.90, dict(pos=(-.005, -.090, .070), rot=(12, -16, 1), lombi=(12, -6, 2), torace=(17, -6, 4), collo=(12, 8, 0), testa=(-42, 16, 4), bd=(-.52, -.82, .20, .505), ld=(-.40, -.40, .82), Kd=(-.6, -.2, -1), Pd=(-.050, .030, .08, 14, -18), Ps=(.045, 0, .12, 6, 9), bs=(.30, -.90, .30, .50), Cd=(0, 0, 6), Cs=(0, 0, -3), Ds=PU)), (1.05, F0)])
    # ---------------------------------------------------------------- attacca_lancia: chi ha l'asta punge, non falcia. Affondo da sotto con tutto il corpo dietro (baionetta e scherma): il ginocchio davanti prende il peso
    SCU = dict(bs=(.05, -.42, .90, .40), ls=(.15, 1, -.1), Ks=(1, -.5, .1), Ds=PU)
    LAN = mondo(S, [(0, F0), (.13, dict(pos=(-.01, -.085, -.050), rot=(10, -22, 0), lombi=(10, -10, 1), torace=(13, -12, 3), testa=(-38, 26, 2), collo=(10, 16, 0), bd=(-.42, -.80, -.02, .47), ld=(-.05, -.12, 1), Cd=(0, -8, 3), **SCU)),
        (.34, dict(pos=(-.035, -.120, -.150), rot=(6, -36, 1), lombi=(6, -15, 2), torace=(8, -20, 2), collo=(8, 30, 0), testa=(-28, 38, 0), bd=(-.42, -.50, -.76, .40), ld=(.03, .02, 1), Kd=(-.5, .5, -1), Cd=(0, -18, 2), Ps=(.045, .03, .14, 12, 8), bocca=6., vento=(-3, 0))),
        (.40, dict(pos=(-.030, -.110, -.125), Ps=(.045, .085, .30, 4, 6))), (.455, dict(pos=(-.005, -.130, .060), rot=(12, -10, 0), lombi=(9, -2, 0), torace=(10, 0, 0), bd=(-.30, -.42, .55, .42), ld=(.05, .01, 1), Ps=(.045, .03, .50, -8, 5), testa=(-30, 10, 0), collo=(6, 8, 0))),
        (.50, dict(pos=(.010, -.205, .225), rot=(18, 14, -1), lombi=(11, 10, -1), torace=(12, 14, 0), bd=(-.12, -.16, 1., .535), ld=(.07, .03, 1), Kd=(-1, -.3, -.2), Cd=(0, 22, 0), Ps=(.045, 0, .56, 0, 5), Pd=(-.050, 0, -.14, 38, -18), testa=(-36, -16, 0), collo=(4, -14, 0), bocca=20., vento=(12, 0))),
        (.57, dict(pos=(.012, -.225, .255), rot=(20, 17, -1), torace=(14, 17, 0), bd=(-.10, -.18, 1., .538))), (.70, dict(pos=(.010, -.215, .235), bd=(-.12, -.20, 1., .52), bocca=8.)),
        (.82, dict(pos=(0, -.150, .120), rot=(14, -6, 0), lombi=(11, 0, 1), torace=(15, -2, 2), bd=(-.36, -.62, .30, .44), ld=(.0, -.12, 1), Kd=(-.6, 0, -1), Ps=(.045, .045, .34, 8, 7), Pd=(-.050, 0, -.14, 14, -22), testa=(-38, 10, 2), collo=(10, 6, 0), Cd=(0, 0, 4), bocca=3.)), (1.10, F0)])
    # ---------------------------------------------------------------- attacca3: colpo di scudo, impatto a 0,44 s
    SCUD = mondo(S, [(0, F0), (.12, dict(pos=(.005, -.105, -.050), rot=(12, 2, -2), lombi=(12, 4, 0), torace=(17, 6, 0), bs=(.05, -.45, .88, .40), ls=(.15, 1, .1), Ks=(1, -.4, .1))),
        (.25, dict(pos=(.015, -.130, -.110), rot=(9, 24, -3), lombi=(10, 14, -1), torace=(15, 18, -2), collo=(8, -20, 0), testa=(-36, -28, 0), Ms=(.06, 1.24, .27), Ls=(.15, 1, .1), bd=(-.62, -.72, -.20, .49), ld=(-.40, -.10, .9), bocca=7., Ps=(.045, .06, .20, 6, 6))),
        (.34, dict(pos=(.012, -.105, .150), rot=(13, 6, -1), Ps=(.045, .085, .56, -4, 5), Pd=(-.050, 0, -.12, 34, -18), Cs=(0, 6, 0))),
        (.44, dict(pos=(.022, -.165, .575), rot=(17, -22, 2), lombi=(11, -14, 0), torace=(12, -21, 0), collo=(4, 18, 0), testa=(-34, 28, 0), bs=(-.20, -.02, 1., .500), ls=(.05, 1, -.10), Ks=(1, -.35, .5), Cs=(0, -18, 0), bocca=24., Ps=(.045, 0, .80, 0, 5), Pd=(-.050, .02, .16, 40, -16), bd=(-.75, -.60, -.35, .50), ld=(-.55, -.30, .75), vento=(18, 0))),
        (.53, dict(pos=(.022, -.185, .585), rot=(20, -25, 2), torace=(15, -24, 0), Pd=(-.050, 0, .20, 36, -16), bs=(-.24, -.08, 1., .485), ls=(.05, 1, -.10))),
        (.66, dict(pos=(.012, -.130, .36), rot=(14, -16, 1), lombi=(12, -8, 1), torace=(17, -12, 2), Ps=(.045, .06, .52, 8, 6), Pd=(-.050, 0, .20, 8, -16), testa=(-40, 22, 2))), (.77, dict(pos=(.005, -.090, .17), rot=(11, -10, 0), torace=(17, -4, 3), lombi=(11, -4, 1), Cs=(0, 0, 0), bs=(.25, -.65, .60, .45), ls=(.1, .8, .6), bd=(-.35, -.92, .05, .51), ld=(-.2, -.40, .88), Ps=(.045, 0, .12, 0, 8), Pd=(-.050, .01, .16, 16, -18), Ks=(.8, -.4, -.4), bocca=6.)), (.86, dict(pos=(.010, -.070, .06), Pd=(-.050, .05, .00, 10, -20))), (.95, F0)])
    # ---------------------------------------------------------------- parata: si chiude dietro lo scudo, il colpo arriva a 0,34-0,42 e lo sposta tutto
    PARA = mondo(S, [(0, F0), (.15, dict(pos=(0, -.165, -.035), rot=(14, -18, 0), lombi=(13, -6, 0), torace=(16, -9, 0), collo=(8, 12, 0), testa=(-38, 18, 0), Ms=(.045, 1.345, .335), Ls=(.12, 1, -.42), Ks=(1, -.4, .1), bd=(-.50, -.80, -.25, .50), ld=(-.25, .05, .95), Ps=(.045, 0, .22, 0, 6), Pd=(-.050, 0, -.17, 16, -20))), (.33, dict(pos=(0, -.170, -.030))),
        (.40, dict(pos=(-.012, -.185, -.110), rot=(6, -22, 2), lombi=(6, -9, 1), torace=(7, -13, 2), Ms=(.055, 1.320, .265), bocca=9., vento=(-6, 0), Pd=(-.050, 0, -.17, 5, -20))), (.50, dict(pos=(-.004, -.175, -.055), rot=(12, -18, 0), lombi=(13, -6, 0), torace=(18, -9, 0), Ms=(.045, 1.345, .335))), (.60, dict(bocca=0., vento=(2, 0), testa=(-38, 17, 0))), (.80, dict(pos=(0, -.160, -.03))), (1.0, F0)])
    # ---------------------------------------------------------------- tiro: due colpi di vita (prende la freccia, tende con tutta la schiena), poi la corda parte e il corpo sobbalza
    TI = [(0, F0), (.17, dict(pos=(-.005, -.075, -.03), rot=(6, -28, 0), lombi=(5, -6, 0), torace=(6, -20, 4), testa=(-16, 26, 0), collo=(4, 14, 0), Ms=(.40, 1.15, .24), Ls=(.10, 1, .2), Md=(-.235, 1.640, -.130), Ld=(.2, .5, -1), Kd=(-1, .4, .2), Cd=(0, 0, -12), Dd=4.)),
        (.34, dict(Cd=(0, 18, 0), pos=(0, -.09, -.03), rot=(4, -40, 0), lombi=(5, -15, 0), torace=(6, -16, 0), collo=(2, 26, 0), testa=(-14, 38, 0), Ms=(.350, 1.27, .315), Ls=(.10, 1, .0), Md=(.200, 1.28, .27), Ld=(.3, 1, .1), Kd=(-1, -.2, -.2), Ks=(.2, -1, -.1), Ps=(.035, 0, .17, 0, 2), Pd=(-.045, 0, -.15, 0, -48), Dd=-6., bocca=5., Cs=(0, 0, 0))),
        (.46, dict(Ms=(.350, 1.35, .325), Md=(.27, 1.36, .28), Dd=-19., Cs=(0, 0, 4))), (.80, dict(pos=(-.010, -.085, -.055), rot=(0, -40, -1), lombi=(1, -15, -1), Ms=(.672, 1.44, .235), Md=(.055, 1.465, .150), Kd=(-1, .15, -.5), torace=(-3, -20, -1), Cd=(0, -14, 0), testa=(-6, 41, -7), collo=(3, 26, 0), bocca=2.)), (.98, dict(Md=(.045, 1.467, .150), pos=(-.010, -.088, -.060))),
        (1.02, dict(Md=(-.10, 1.48, .06), Dd=10., Ms=(.678, 1.42, .235), Ls=(.10, .96, .25), bocca=14., vento=(-5, 0), torace=(-7, -26, 0))), (1.14, dict(pos=(-.006, -.080, -.040), Md=(-.17, 1.46, -.02), Ls=(.1, .9, .42), torace=(0, -22, 1), bocca=4.)), (1.30, dict(Ms=(.52, 1.18, .25), Md=(-.28, 1.20, .02), rot=(5, -26, 0), torace=(10, -8, 2), lombi=(7, -8, 1), collo=(8, 16, 0), testa=(-26, 22, 0), Ls=(.1, .6, .8))), (1.55, F0)]
    # ---------------------------------------------------------------- colpito: niente posa, solo spinte (corte: nel gioco si sommano alle molle di reazione.ts). Il colpo entra nel torace e passa alle altre ossa una dopo l'altra: ognuna ha la sua molla e la sua ora
    DC = .60
    ONDE = dict(pos=(.000, 9.0, .46, (.010, -.028, -.055)), rot=(.000, 9.0, .42, (-6, 8, 3)), lombi=(.016, 9.0, .36, (-6, 6, 2)), torace=(.032, 8.6, .32, (-9, 11, -5)), collo=(.066, 7.6, .32, (-6, 5, 3)), testa=(.094, 7.0, .28, (-11, 9, 11)))
    def urto(t, t0, w, z, giro=2 * np.pi):
        x = t - t0
        if x <= 0: return 0.
        w = w * giro / 4.6; wd = w * np.sqrt(1 - z * z); pic = np.arctan2(np.sqrt(1 - z * z), z) / wd; return np.exp(-z * w * x) * np.sin(wd * x) / (np.exp(-z * w * pic) * np.sin(wd * pic))
    def colpo(t):
        q = dict(F0); e = 1 - gradino(DC - .20, DC, t)
        for k, (t0, w, z, a) in ONDE.items(): q[k] = tuple(np.array(F0[k], float) + np.array(a) * urto(t, t0, w, z) * e)
        q['bocca'] = 21 * max(urto(t, .075, 9., .28), 0) * e; q['storta'] = 6 * urto(t, .075, 8., .3) * e
        for l, s in (('s', 1), ('d', -1)): b = urto(t, .050 if s > 0 else .040, 6.4 if s > 0 else 7.4, .30) * e; q['M' + l] = tuple(np.array(F0['M' + l]) + (V(.045, .095, .060) if s > 0 else V(-.030, .060, .035)) * b); q['L' + l] = tuple(unita(np.array(F0['L' + l], float)) + (V(0, .14, 0) if s > 0 else V(-.16, .08, 0)) * urto(t, .075, 7., .3) * e)
        q['Ds'] = PU + 26 * max(urto(t, .05, 6., .35), 0) * e; pa = gradino(.10, .17, t) * (1 - gradino(.30, .40, t)); q['Pd'] = (-.050, .0, -.14 - .15 * gradino(.08, .20, t) + .15 * gradino(.36, .56, t), 16 * urto(t, .02, 6., .4) * e if t < .30 else 10 * np.sin(np.pi * gradino(.34, .56, t)), -24); q['Ps'] = (.045, .0, .12, -9 * max(urto(t, .01, 8., .4), 0) * e, 8); q['vento'] = tuple(np.array((-10, 6)) * urto(t, .03, 6., .35) * e + np.array(F0['vento'])); return q
    # ---------------------------------------------------------------- caduto: preso in pieno. Il bacino cede, tocca terra per primo, poi la schiena, poi la testa che rimbalza; si rialza a fatica puntando la mano
    CAD = mondo(S, [(0, F0), (.09, dict(pos=(.01, -.070, -.10), rot=(-10, 6, 2), lombi=(-10, 4, 0), torace=(-14, 6, -4), collo=(-4, 4, 0), testa=(-22, 6, 6), bocca=20., bs=(.60, .10, .75, .46), bd=(-.65, .05, .70, .47), ld=(-.6, .5, .6), Ps=(.045, .04, .24, -16, 6), Ds=22.)),
        (.28, dict(pos=(.01, -.46, -.33), rot=(-40, 4, 2), lombi=(10, 0, 0), torace=(16, 2, -2), collo=(22, 0, 0), testa=(8, 4, 4), Ps=(.075, .20, .42, -34, 12), Pd=(-.075, .10, .26, -20, -16), bs=(.62, .55, .60, .48), bd=(-.62, .62, .52, .48), ld=(-.6, .75, .3), Gs=(.2, 1, .3), Gd=(-.2, 1, .3), vento=(-10, 0))),
        (.385, dict(pos=(0, -.800, -.42), rot=(-62, 3, 2), lombi=(-4, 0, 0), torace=(4, 0, 0), collo=(18, 0, 0), testa=(16, 6, 2), Ps=(.09, .27, .34, -30, 14), Pd=(-.10, .16, .20, -18, -20), bs=(.72, .62, .10, .50), bd=(-.75, .60, .05, .50), ld=(-.62, .74, -.1))),
        (.46, dict(pos=(0, -.815, -.43), rot=(-78, 2, 1), lombi=(-3, 0, 0), torace=(-3, 0, 0), collo=(4, 0, 0), testa=(-2, 8, 2), Ps=(.09, .20, .30, -22, 14), Pd=(-.10, .05, .16, -10, -20), Ms=(.51, 1.30, .080), Md=(-.53, 1.31, .075), Ld=(-.62, .78, .10), Ls=(.6, .5, .1), bocca=22.)),
        (.545, dict(pos=(0, -.800, -.43), torace=(3, 0, 0), testa=(14, 12, 3), collo=(10, 0, 0), Ps=(.09, .10, .26, -12, 14), Pd=(-.10, .02, .14, -4, -20))), (.65, dict(pos=(0, -.840, -.43), rot=(-83, 2, 0), torace=(-2, 0, 0), collo=(4, 0, 0), testa=(0, 16, 5), Ps=(.09, 0, .22, 0, 14), Pd=(-.10, 0, .12, 0, -20), bocca=9.)), (.92, dict(pos=(0, -.840, -.43), testa=(3, -8, -2), bocca=0.)),
        (1.12, dict(pos=(.01, -.800, -.38), rot=(-58, 8, 4), lombi=(18, 4, 4), torace=(26, 8, 4), collo=(20, 0, 0), testa=(4, -4, 4), Ps=(.075, 0, .12, 0, 12), Pd=(-.085, 0, .05, 0, -20), bs=(.62, -.62, -.50, .48), bd=(-.55, -.40, .50, .46), ld=(-.40, .30, .85), Cs=(0, 0, 6), Ds=26.)),
        (1.34, dict(pos=(.03, -.600, -.22), rot=(4, 14, 8), lombi=(24, 6, 6), torace=(26, 8, 4), collo=(16, 0, 0), testa=(-22, -4, 0), Ps=(.055, 0, .12, 0, 10), Pd=(-.060, 0, -.08, 26, -20), bs=(.42, -.90, .10, .53), bd=(-.42, -.70, .45, .48), ld=(-.25, .10, .95), Gs=(.2, .3, 1), Gd=(-.2, .3, 1))),
        (1.60, dict(pos=(.015, -.310, -.06), rot=(24, 0, 2), lombi=(20, 0, 3), torace=(24, 4, 4), collo=(14, 4, 0), testa=(-46, 4, 0), Ps=(.045, 0, .12, 0, 8), Pd=(-.050, 0, -.14, 24, -22), bs=(.30, -.92, .20, .52), ls=(.12, .15, 1), bd=(-.32, -.93, .20, .51), ld=(-.12, -.30, .95), Gs=(.1, .1, 1), Gd=(-.12, .1, 1), Cs=(0, 0, -6), Ds=PU, vento=(4, 0))), (1.95, F0)])
    ceda = dict(rot=0., lombi=.018, torace=.036, collo=.062, testa=.085, bocca=.05)
    # ---------------------------------------------------------------- la prima meta' della morte, finche' le ossa stanno ancora insieme (il resto lo fa `morte`)
    MOR = mondo(S, [(0, F0), (.10, dict(pos=(.015, -.085, -.095), rot=(-8, 6, 3), lombi=(-8, 5, 2), torace=(-12, 9, -6), collo=(0, 4, 3), testa=(-34, 8, 12), bocca=22., bs=(.55, -.35, .70, .47), bd=(-.60, -.40, .60, .47), ld=(-.5, .1, .85), Ps=(.045, 0, .12, -10, 8), Ds=24.)),
        (.26, dict(pos=(.02, -.21, -.05), rot=(8, 3, 5), lombi=(14, 2, 4), torace=(16, 4, 4), collo=(14, 2, 0), testa=(-22, 2, -4), bocca=8., bs=(.35, -.88, .30, .51), bd=(-.38, -.86, .30, .51), ld=(-.25, -.10, .95), Ps=(.05, 0, .02, 14, 8), Pd=(-.055, 0, -.20, 34, -20))),
        (.43, dict(pos=(.02, -.470, .10), rot=(14, 2, 7), lombi=(20, 0, 4), torace=(24, 2, 5), collo=(24, 0, 2), testa=(6, -4, 6), bs=(.30, -.94, .10, .525), bd=(-.30, -.94, .10, .525), ld=(-.2, .05, 1), Ps=(.055, .02, -.22, 62, 10), Pd=(-.065, .02, -.30, 66, -16), Gs=(.1, -.2, 1), Gd=(-.15, -.2, 1), bocca=16.)),
        (.54, dict(pos=(.02, -.455, .11), rot=(20, 2, 8), lombi=(24, 0, 5), torace=(28, 2, 6), testa=(20, -8, 10), bocca=4., bd=(-.42, -.90, .12, .47), bs=(.36, -.92, .1, .50))), (.74, dict(bd=(-.50, -.84, .25, .44), pos=(.02, -.50, .16), rot=(34, 2, 10), torace=(36, 2, 8), collo=(30, 0, 4), testa=(28, -10, 14)))])
    S.CEDE[:] = [fluide_ritardo(S, MOR, dict(rot=0., lombi=.015, torace=.03, collo=.055, testa=.075, bocca=.05), 9.)]
    S.ANIM.clear(); S.ANIM.update({'fermo': (TF, fermo), 'fermo2': (T2, pesi(S, spento, T2, True, .7)), 'cammina': (TP, cammina), 'corre': (TC, corre),
        'attacca1': (1.12, pesi(S, fluide_ritardo(S, FEND, COLPI, 1.12), 1.12, False, .30, (.6, 0.))), 'attacca2': (1.05, pesi(S, fluide_ritardo(S, ROV, COLPI, 1.05), 1.05, False, .30, (.6, 0.))), 'attacca3': (.95, pesi(S, fluide_ritardo(S, SCUD, {**COLPI, 'Ms': 0., 'Ls': 0., 'Cs': 0., 'Md': .03, 'Ld': .04}, .95), .95, False, .26, (0., .5))),
        'attacca_lancia': (1.10, pesi(S, fluide_ritardo(S, LAN, {**COLPI, 'Ms': 0., 'Ls': 0.}, 1.10), 1.10, False, .30, (0., 0.))), 'tiro': (1.55, S.tira_con(TI, lambda f: pesi(S, f, 1.55, False, .22, (0., 0.)))), 'parata': (1., pesi(S, fluide_ritardo(S, PARA, dict(rot=.02, lombi=.03, torace=.02, collo=.05, testa=.07, Md=.05, Ld=.06), 1.), 1., False, .30, (0., .8))),
        'colpito': (DC, colpo), 'caduto': (1.95, pesi(S, fluide_ritardo(S, CAD, ceda, 1.95), 1.95, False, .16, (.4, .3)))})
    def solleva(f, davanti, dietro):   # le armi lunghe (lancia: 1,35 m davanti al pugno, 1,26 dietro) non entrano in terra: se serve l'arma si raddrizza
        def g(t):
            q = dict(f(t)); P, W = S.posa(dict(q)); m = P['mano_d'] + W['mano_d'] @ (S.PALMO * S.SP - S.RIP['mano_d']); a = W['mano_d'] @ S.PRESA @ V(0, 0, 1); k = np.clip(a[1], -.9, .9); h = max(m[1] - .035, .0); k2 = min(max(k, -h / davanti), h / dietro) if dietro else max(k, -h / davanti)
            if abs(k2 - k) > 1e-4: o = unita(a * V(1, 0, 1) + V(0, 0, 1e-6)); a2 = o * np.sqrt(1 - k2 * k2) + V(0, k2, 0); q['Ld'] = tuple(unita(np.array(q['Ld'], float)) + W['torace'].T @ (a2 - a))
            return q
        return g
    for n in ('fermo', 'fermo2', 'cammina', 'attacca3', 'parata', 'colpito', 'caduto'): d, f = S.ANIM[n]; S.ANIM[n] = d, solleva(f, 1.36, 1.27 if n == 'caduto' else 0)
    S.CEDE[0] = solleva(S.CEDE[0], 1.36, 1.27)
    S.CICLI.clear(); S.CICLI.update({'fermo', 'fermo2', 'cammina', 'corre'}); S.PASSI = dict(cammina=(VP, TP, PIEDI), corre=(VC, TC, PC))
