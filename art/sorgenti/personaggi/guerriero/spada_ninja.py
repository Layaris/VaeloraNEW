"""Le mosse del Ninja con la spada. Il corpo, i passi, le frenate e i colpi subiti sono quelli dei pugnali (pugnali.py): si riconosce che è lui. Cambia tutto quello che fa la lama.
Una mano sola: la destra porta la spada, la sinistra è vuota, aperta davanti al petto, e fa da contrappeso. In guardia la lama sta alta dietro la spalla e la mano vuota misura la distanza.
Più lenta e più larga dei pugnali: ogni colpo disegna mezzo cerchio e si porta dietro tutto il corpo. Montante dal basso, fendente che lo rovescia, spaccata dall'alto in affondo, giro intero a lama distesa, falcata che sale e solleva."""
import math
import movimenti as mv
import pugnali_base as pu
from movimenti import V, T, norm
ELSA, LAMA, COPPIA, VUOTA = .0, 0., -1, True
# secondi disegnati; in gioco si stringono o allungano sull'intervallo vero, 1 / 1,8 = 0,556 s (dati/classi.json). L'istante forte resta 0,40
RITMI = dict(attacco1=(.50, .40), attacco2=(.50, .40), attacco3=(.60, .40), attacco4=(.56, .40), attacco5=(.80, .40))
FERMO = dict(pu.FERMO, md=(-.330, .02, -.555), lama=(-.30, -.62, -.60), gor=(-.35, 1, 0), ml=(.235, -.20, -.44), pugno=.45)
GUARDIA = dict(pu.GUARDIA, md=(-.46, -.10, -.08), lama=(-.46, .42, .78), gor=(-.80, .40, -.40), ml=(.18, -.52, -.08), lamas=(.93, -.06, -.36), gol=(.45, .85, -.20), pugno=.30)
BR = ('md', 'ml', 'lama', 'lamas'); FINE = {}
pu_cammina, pu_corre, pu_colpi, pu_ritocca = pu.cammina, pu.corre, pu.colpi, pu.ritocca
R = lambda a, *v: tuple(mv.rz(math.radians(a)) @ V(*v))
def cammina(f):
    g0 = pu_cammina(f)
    def g(p, u, t): g0(p, u, t); d = math.cos(2 * math.pi * u - 1.0); p['lama'] = norm(V(-.34, -.62 + .10 * d, -.56 - .05 * d)); p['pugno'] = V(.5)
    return g
def corre(f):
    """Corsa bassa: la spada pende dietro, punta in basso vicino alla gamba, polso dritto; il braccio la porta avanti e indietro di poco e la lama arriva tardi. La sinistra taglia l'aria."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.2); p['md'] = V(-.385 + .010 * q, .035 - .100 * q, -.475 + .018 * abs(q)); p['gor'] = V(-.85, .60, .05); p['lama'] = mv.punta(11 - 4 * d, -40 - 4 * d) @ mv.eul(p['pet'] * V(1, 1, .15)); p['sr'] = V(-2, 8 * q); p['pugno'] = V(.62)
    return g
def braccio(M, n, pose, taglia=(.24, .58)):
    """Riscrive braccia e lama di un colpo: parte da dove finiva quello prima, torna in guardia nella coda."""
    m = M[n]; f = 1 + m.coda * .92 / m.durata; g = getattr(m, 'giri', 0); inizio = FINE[m.viene[0]] if m.viene else {x: GUARDIA[x] for x in (*BR, 'gor', 'gol')}
    d = {}; [d.update(y) for _, y in pose if _ <= 1.001]; FINE[n] = {x: (R(-g, *y) if x in BR else y) for x, y in d.items()}      # ultimo valore di ogni voce alla fine del colpo, senza i giri interi
    pu.braccia(m, [T(0, **inizio), *pose, T(f, **{x: R(g, *GUARDIA[x]) for x in BR}, gor=GUARDIA['gor'], gol=GUARDIA['gol'])]); m.tagli = dict(r=[taglia])
def colpi(M):
    """Il corpo è quello della serie dei pugnali, più lento; braccio, lama e mano vuota sono riscritti da capo."""
    prima, pu.RITMI = pu.RITMI, RITMI
    try: pu_colpi(M)
    finally: pu.RITMI = prima
    # 1: fendente. Dalla spalla la lama cade in diagonale davanti e finisce bassa oltre il fianco sinistro
    braccio(M, 'attacco1', [T(.15, md=(-.52, .0, .10), lama=(-.36, .62, .70), ml=(.26, -.50, -.06), gor=(-.98, .45, .1)), T(.27, md=(-.60, -.19, .14), lama=(-.64, .03, .77)), T(.335, md=(-.44, -.39, .27), lama=(-.86, -.33, .40)),
        T(.40, md=(-.13, -.52, -.01), lama=(-.51, -.85, -.10), ml=(.38, -.20, -.20), gor=(-.7, .4, -.5)), T(.49, md=(.20, -.52, -.20), lama=(.50, -.83, -.25), ml=(.50, -.06, -.22)), T(.62, md=(.20, -.36, -.28), lama=(.87, -.34, -.35), ml=(.55, .02, -.18)),
        T(.80, md=(.22, -.34, -.20), lama=(.90, .10, -.40), ml=(.52, .0, -.16)), T(1, md=(.16, -.40, -.13), lama=(.98, -.04, -.14), ml=(.42, -.06, -.16))])
    # 2: rovescio. Il busto si svolge al contrario e la lama torna larga da sinistra a destra, salendo, fin dietro la spalla
    braccio(M, 'attacco2', [T(.14, md=(.10, -.40, -.18), lama=(.96, -.20, -.18), ml=(.42, -.20, -.24), gor=(-.7, .1, .5)), T(.27, md=(.02, -.50, -.10), lama=(.86, -.50, -.06)), T(.335, md=(-.08, -.56, -.04), lama=(.52, -.85, .02)),
        T(.40, md=(-.26, -.56, .02), lama=(-.12, -.98, .10), ml=(.44, -.24, -.30), gor=(-.8, .3, -.1)), T(.49, md=(-.50, -.38, .08), lama=(-.80, -.56, .22), ml=(.34, -.36, -.18)), T(.62, md=(-.58, -.10, .10), lama=(-.90, .20, .38), ml=(.26, -.48, -.08), gor=(-.8, .5, -.1)),
        T(.80, md=(-.54, .04, .14), lama=(-.60, .56, .58), ml=(.22, -.52, -.02)), T(1, md=(-.46, .02, .24), lama=(-.32, .60, .74), ml=(.22, -.50, .02), gor=(-.9, .3, .0))])
    # 3: spaccata. La spada gira sopra la testa verso sinistra e cade di traverso, dall'alto a sinistra al basso a destra, mentre il corpo si getta in affondo: da dietro si vedono l'arco intero e la lama fuori dal fianco
    braccio(M, 'attacco3', [T(.12, md=(-.32, -.10, .38), lama=(.20, .46, .86), ml=(.24, -.52, .06), gor=(-.9, .1, .1)), T(.25, md=(-.04, -.32, .36), lama=(.90, .06, .42), ml=(.30, -.46, -.02)), T(.33, md=(-.08, -.46, .34), lama=(.34, -.44, .83)),
        T(.40, md=(-.30, -.56, .0), lama=(-.56, -.80, .20), ml=(.46, -.12, -.30), gor=(-.8, .4, -.4)), T(.49, md=(-.50, -.38, -.18), lama=(-.90, -.36, -.24), ml=(.52, -.06, -.26)), T(.62, md=(-.52, -.26, -.25), lama=(-.92, -.12, -.36), ml=(.52, -.10, -.26)),
        T(.80, md=(-.38, -.42, -.18), lama=(-.76, -.62, -.18), ml=(.41, -.27, -.26)), T(1, md=R(-78, .06, -.46, -.10), lama=R(-78, .80, -.60, .0), ml=R(-78, .27, -.40, -.22), gor=(-.7, .1, .3))])
    # 4: giro intero a cerchio inclinato: la lama passa bassa dietro e sale davanti, sopra la spalla; così da dietro il cerchio è aperto e il ferro non resta coperto dal corpo
    braccio(M, 'attacco4', [T(.12, md=R(-134, .06, -.46, -.10), lama=R(-134, .90, -.42, -.12), ml=R(-134, .22, -.34, -.22), gor=(-.7, .1, .3)), T(.25, md=R(-196, -.18, -.54, -.04), lama=R(-196, .42, -.90, -.30), ml=R(-196, .40, -.20, -.26), gor=(-.8, .3, -.1)),
        T(.40, md=R(-272, -.54, -.30, .24), lama=R(-279, -.62, -.60, .50), ml=R(-272, .48, -.06, -.20), gor=(-.8, .4, -.2)), T(.52, md=R(-326, -.58, -.12, .22), lama=R(-334, -.88, -.16, .42)), T(.66, md=R(-354, -.60, .0, .06), lama=R(-354, -.95, .20, .12), ml=R(-354, .50, -.10, -.14)),
        T(.82, md=R(-360, -.54, .0, -.06), lama=R(-360, -.78, .46, .42), ml=R(-360, .40, -.24, -.24)), T(1, md=R(-360, -.52, -.06, -.14), lama=R(-360, -.80, .42, .40), ml=R(-360, .30, -.32, -.34))], taglia=(.24, .54))
    # 5: raccolto a terra, la lama scende di fuori, falcia bassa in avanti e sale con tutto il corpo fin sopra la testa; un piccolo stacco, atterra basso con la spada di nuovo sulla spalla
    braccio(M, 'attacco5', [T(.10, md=(-.57, -.08, -.20), lama=(-.86, .40, .32), ml=(.24, -.36, -.34), gor=(-.6, .5, -.5)), T(.23, md=(-.58, -.20, -.22), lama=(-.98, -.14, -.02), ml=(.26, -.36, -.34)), T(.32, md=(-.42, -.46, -.14), lama=(-.62, -.76, .10)),
        T(.40, md=(-.18, -.54, .16), lama=(-.14, -.76, .64), ml=(.40, -.16, -.30), gor=(-.9, .2, -.3)), T(.48, md=(-.20, -.34, .42), lama=(.0, -.06, 1.), ml=(.46, -.02, -.24)), T(.58, md=(-.28, -.16, .42), lama=(-.02, .56, .83), ml=(.48, -.02, -.12)),
        T(.72, md=(-.48, -.04, .18), lama=(-.40, .62, .67), ml=(.44, -.22, -.04), gor=(-.8, .4, -.1)), T(.92, md=(-.50, -.04, .04), lama=(-.48, .50, .72), ml=(.34, -.38, -.06)), T(1.10, md=(-.47, -.08, -.05), lama=(-.46, .44, .77), ml=(.22, -.48, -.08), gor=(-.8, .4, -.4))], taglia=(.26, .56))
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():      # frenando la spada va in fuori e torna: non passa mai sotto i piedi
        if n.startswith(('arresto', 'ferma_')):
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.45, .05, -.42), lama=(-.80, .42, -.42), ml=(.34, .0, -.36)), T(.30, md=V_('md', -.14, .04, .12), lama=(-.66, .62, .36) if n.endswith('g') else (-.92, .10, -.20), ml=V_('ml', .14, .06, .10)), T(.58, md=V_('md', -.05, -.02, .04), ml=V_('ml', .05, -.04, .03)), T(.80, md=V_('md', .01, .0, -.02), lama=F['lama'], ml=V_('ml', .0, .0, -.02)), T(1., md=F['md'], lama=F['lama'], ml=F['ml'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.45 if n in ('fermo', 'saluto', 'cammina', 'cammina_su', 'cammina_giu') else .32)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'cammina', 'corre', 'colpi', 'ritocca'): setattr(pu, k, globals()[k])      # restano al loro posto: i passi si calcolano dopo, quando si campiona
    return pu.tutte()
