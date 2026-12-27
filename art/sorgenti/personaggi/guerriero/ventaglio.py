"""Le mosse della Sciamana, con il ventaglio o con la campana (stessa presa: il ferro esce dal pollice). La destra porta l'oggetto, la sinistra è vuota e finisce ogni gesto: palmo, dita, manica.
Rifatta il 26/12/2026 dopo la bocciatura di Daniele, con lo studio al rallentatore di docs/39: sta dritta solo da ferma; in combattimento affonda, si gira di schiena, si allunga in punta di piedi e cade nella posa finale, che resta ferma. Il ventaglio continua il braccio ed è sempre la cosa più lontana dal corpo; la mano libera va dalla parte opposta.
La serie: affondo che cade da dietro la testa; secondo affondo di rovescio; giro alto e braccia spalancate; giro su sé stessa; tutta distesa con le due mani in cielo e poi giù.
Colpisce da lontano: il gioco non la sposta mentre attacca, quindi i passi sono solo suoi (mv.SPOSTA vuoto)."""
import math
import numpy as np
import movimenti as mv
import pugnali as pu
from movimenti import V, T, Passo, Mossa, con, norm, liscio
from pugnali import P, posa, _gz
ELSA, LAMA, COPPIA, VUOTA = .0, 0., -1, True
ARRIVA = (.108, .965)
# secondi disegnati e istante in cui il vento parte. In gioco si stringono sull'intervallo vero: campana 1 / 1,75, ventaglio 1 / 1,9
RITMI = dict(attacco1=(.50, .40), attacco2=(.50, .40), attacco3=(.56, .40), attacco4=(.56, .40), attacco5=(.80, .40))
CODA = .42
GO = dict(gor=(-.75, .35, -.55), gol=(.75, .35, -.55))
FERMO = dict(bac=(.040, .010, -.018), bacr=(-1, -4, -8), tes=(3, -2, 4), pugno=.6, **posa(pet=(-1, 3, -14), r=(-.26, -.12, -.96, .95), rb=(-.30, -.80, .30), rk=.62, l=(.13, -.15, -.98, .955), lb=(.10, -.25, -1)), gor=(-.40, .95, -.05), gol=(.30, 1, -.05))
PF = dict(l=(.150, -.070, 14), r=(-.150, .070, -34))
GUARDIA = dict(bac=(-.01, .010, -.085), bacr=(4, 0, -30), tes=(2, 0, 6), pugno=.45, tr=4, tl=4, **posa(pet=(6, 0, -44), r=(-.40, .16, -.90, .97), rb=(-.40, -.70, .40), rk=.62, l=(.30, -.66, -.66, .90), lb=(.5, .0, -.85)), gor=(-.45, .85, -.15), gol=(.75, .35, -.55))
PG = dict(l=(.12, -.26, 2), r=(-.15, .22, -48))
pu_cammina, pu_corre, pu_ritocca = pu.cammina, pu.corre, pu.ritocca
def dentro(p, **k):
    """Mani e ferro di una posa detta nello spazio del petto (le mosse a ciclo lavorano già lì)."""
    q = posa(pet=(0, 0, 0), **k); [p.__setitem__(x, norm(V(*q[x])) if x.startswith('lam') else V(*q[x])) for x in ('md', 'ml', 'lama', 'lamas') if x in q]
def riposo(p, u, t):
    """Ferma: respira alta, il peso scivola da un fianco all'altro. A metà apre il ventaglio di lato, lo guarda e lo riporta davanti alla vita."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.36, .48, u) * (1 - liscio(.62, .76, u))); g = float(liscio(.40, .50, u) * (1 - liscio(.66, .80, u)))
    p['bac'] = p['bac'] + V(.012 * math.sin(w) - .055 * f, .005 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) + 6 * f, 1.2 * math.sin(w + .5) - 5 * f)
    p['pet'] = p['pet'] + V(-1.5 * s - 1.5 * g, -.5 * math.sin(w + .4) - 5 * g, 1.2 * math.sin(w + .9) - 7 * g); p['tes'] = p['tes'] + V(.8 * e + 5 * g, .6 * math.sin(w + 2) + 3 * g, 2.2 * math.sin(w + 2.2) - 24 * g); p['sr'] = p['sr'] + V(2.0 * e, 0); p['sl'] = p['sl'] + V(2.0 * e, 0)
    p['md'] = p['md'] + V(-.18 * g + .004 * e, -.03 * g + .006 * math.sin(w + 1), .11 * g + .006 * e); p['lama'] = norm(p['lama'] + V(-.95 * g, -.10 * g, .10 * g + .05 * math.sin(w + 1.4))); p['ml'] = p['ml'] + V(.004 * e, .005 * math.sin(w), .007 * e)
def allerta(p, u, t):
    """Guardia: ondeggia come una canna, senza rimbalzi. Il ventaglio respira davanti al petto e la mano vuota disegna un otto lento."""
    w = 2 * math.pi * u; a = math.sin(w); b = math.sin(2 * w); c = math.sin(2 * w + .8)
    p['bac'] = p['bac'] + V(.022 * a, .016 * c, .007 * b); p['bacr'] = p['bacr'] + V(.8 * a, 1.8 * a, 2.6 * math.sin(w + .5)); p['pet'] = p['pet'] + V(1.2 * c, -2.2 * a, 3.4 * math.sin(w - .3)); p['tes'] = p['tes'] + V(-.8 * c, 1.4 * a, -3.0 * math.sin(w - .5))
    p['ml'] = p['ml'] + V(.030 * math.sin(w + 1.2), .012 * a, .026 * math.sin(2 * w + .4)); p['md'] = p['md'] + V(.014 * math.sin(w - .8), .010 * c, .014 * c); p['lama'] = p['lama'] + V(.12 * math.sin(w - 1.0), 0, .05 * b); p['lamas'] = p['lamas'] + V(.10 * math.cos(2 * w), .06 * a, 0)
def cammina(f):
    """Camminata: passi leggeri, busto alto. Il ventaglio resta davanti alla vita e dondola poco; il braccio libero accompagna."""
    g0 = pu_cammina(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; l = -math.cos(a - .30); s2 = math.sin(2 * a - 1.1); p['pet'] = p['pet'] * V(1, 1, .8) - V(2, 0, 0); p['bacr'] = p['bacr'] * V(1, 1.35, 1.15)      # l 1 = braccio sinistro avanti
        dentro(p, r=(-.10 - .04 * l, -.62 + .10 * l, -.76, .74), rb=(.35, -.35, .90)); p['md'] = p['md'] + V(0, 0, .010 * s2); p['lama'] = norm(p['lama'] + V(.10 * math.sin(a - .9), 0, 0)); p['ml'] = p['ml'] + V(.010, 0, 0); p['lamas'] = norm(V(.12, .55 - .25 * l, -.80)); p['gor'] = V(-.62, .55, -.55); p['sr'] = V(1.2 * s2, -3 * l); p['pugno'] = V(.45)
    return g
def corre(f):
    """Corsa: busto quasi dritto, il ventaglio aperto dietro il fianco come un'ala, la mano libera davanti che apre la strada. Le braccia seguono le spalle, non pompano."""
    g0 = pu_corre(f)
    def g(p, u, t):
        g0(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.0); s2 = math.sin(2 * a - .9); p['pet'] = p['pet'] * V(1, .9, .7) + V(3, 0, -6)
        dentro(p, r=(-.62 + .03 * q, .30 - .20 * q, -.70 + .04 * s2, .88), rb=(-.70, .55, .35 + .14 * d), rk=.55, l=(.34, -.62 + .20 * q, -.42 + .05 * s2, .74), lb=(.55, -.10, -.80)); p['gor'], p['gol'] = V(-.80, .55, -.10), V(.75, .60, -.30); p['sr'], p['sl'] = V(-1 + 2 * s2, 6 * q), V(-1 + 2 * s2, -7 * q); p['pugno'] = V(.45)
    return g
R = lambda a, *v: _gz(a, *v)
def colpi(M):
    prima = None
    def m(n, pose, l, r, soffio, giri=0, fineg=0, passi=(), **k):
        nonlocal prima
        d, c = RITMI[n]; gi = fineg; g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; G = lambda k_: (PG[k_][0], PG[k_][1], PG[k_][2] + gi); piedi = dict(l=[mv.PG['l'], *l, Passo(a, q + .02 / d, *G('l'), .05, .5)], r=[mv.PG['r'], *r, Passo(q, b, *G('r'), .04, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, T(1 + CODA * .92 / d, **g)], piedi, coda=CODA, eventi=[(soffio[0], 'scia_inizio'), (c, 'colpo'), (soffio[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.4, **k); x.morbido = .0105; x.giri = gi
        if prima is not None: 
            y = prima; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
        M[n] = prima = x
    LUNGO = dict(rk=.93)      # il ventaglio continua il braccio: è la cosa più lontana dal corpo
    # 1: il piede sinistro entra lontano, il ventaglio sale dietro la testa e la mano vuota indica il nemico; poi affondo e il ventaglio cade disteso davanti
    m('attacco1', [P(.19, bac=(-.04, .03, -.19), bacr=(-2, 0, -44), pet=(-10, -6, -74), tes=(2, 0, -4), r=(-.34, .74, .62, 1.0), rb=(-.3, -.2, 1), **LUNGO, l=(.16, -.98, .14, 1.0), lb=(.4, .2, -.9), **GO, sr=(16, -6), sl=(2, 8), tl=0, tr=14),
        P(.30, bac=(-.02, -.14, -.21), bacr=(12, 2, -10), pet=(18, 2, -22), tes=(0, 0, 0), r=(-.50, -.42, .76, 1.0), rb=(-.2, .4, .8), **LUNGO, l=(.80, -.56, .10, .98), lb=(.4, .1, -.9), sr=(10, 6)),
        P(.40, bac=(.0, -.30, -.33), bacr=(24, 3, 22), pet=(46, 4, 30), tes=(8, 0, 6), r=(-.06, -.99, -.10, 1.0), rb=(.2, -.3, .9), **LUNGO, l=(.82, .52, .22, 1.0), lb=(.4, .4, -.8), sr=(0, 14), sl=(4, -8), tr=34),
        P(.56, bac=(.02, -.33, -.36), bacr=(26, 3, 34), pet=(50, 6, 58), tes=(8, 0, 2), r=(.42, -.80, -.42, 1.0), rb=(.4, -.2, .8), **LUNGO, l=(.50, .82, .30, 1.0), lb=(.6, .4, -.6), sr=(0, 12), tr=36),
        P(.76, bac=(.03, -.26, -.36), bacr=(20, 0, 46), pet=(38, 6, 88), tes=(4, 0, -14), r=(.86, -.16, -.48, .96), rb=(.4, .5, .6), rk=.80, l=(.10, .96, .26, 1.0), lb=(.8, .1, -.5), tr=26),
        P(1, bac=(.03, -.19, -.34), bacr=(14, 0, 54), pet=(26, 4, 100), tes=(2, 0, -26), r=(.92, .24, -.30, .90), rb=(.2, .6, .7), rk=.80, l=(-.10, .98, .10, .98), lb=(.8, .0, -.6), sr=(0, 4), sl=(0, 0), tr=20)],
        [Passo(.04, .36, .14, -.75, 2, .10, 1.)], [Passo(.10, .36, -.16, .30, -52, .04, .5)], (.24, .62), passi=(.33,))
    # 2: era raccolta di schiena; il piede destro la scavalca e il ventaglio torna di rovescio, teso ancora più lontano. Finisce col petto aperto e il ventaglio alto dietro
    m('attacco2', [P(.13, bac=(.02, -.15, -.37), bacr=(16, 0, 50), pet=(30, 3, 102), tes=(2, 0, -30), r=(.86, .36, -.36, .92), rb=(.2, .6, .7), rk=.80, l=(-.06, .98, .06, .98), lb=(.8, .0, -.6), gor=(-.5, -.5, -.6), gol=(.6, .3, -.6)),
        P(.28, bac=(.0, -.26, -.33), bacr=(18, 0, 20), pet=(34, 0, 40), tes=(4, 0, -4), r=(.52, -.84, -.12, 1.0), rb=(.2, -.2, .9), **LUNGO, l=(.76, .62, -.05, 1.0), lb=(.5, .3, -.8), tr=0),
        P(.40, bac=(-.02, -.38, -.33), bacr=(20, -3, -16), pet=(32, -4, -20), tes=(6, 0, 4), r=(-.12, -.99, .06, 1.0), rb=(-.2, -.1, 1), **LUNGO, l=(.94, .10, .18, 1.0), lb=(.3, .2, -.9), gor=(-.7, .2, -.6), sr=(4, 14), tl=34),
        P(.54, bac=(-.03, -.32, -.27), bacr=(12, -3, -36), pet=(12, -6, -58), tes=(2, 0, 8), r=(-.84, -.42, .32, 1.0), rb=(-.2, .2, 1), **LUNGO, l=(.74, -.66, .10, 1.0), lb=(.4, .0, -.9), sr=(8, 4), tl=30),
        P(.74, bac=(-.04, -.20, -.20), bacr=(0, -2, -48), pet=(-10, -6, -82), tes=(0, 0, 4), r=(-.74, .44, .56, 1.0), rb=(-.2, .5, .8), **LUNGO, l=(.22, -.96, .20, 1.0), lb=(.6, .0, -.8), sr=(14, -6), tl=18),
        P(1, bac=(-.02, -.10, -.09), bacr=(-3, 0, -34), pet=(-12, -2, -58), tes=(-2, 0, 0), r=(-.30, .30, .92, 1.0), rb=(.4, .4, .6), rk=.88, l=(.36, -.90, .26, .98), lb=(.6, .0, -.8), sr=(20, -4), sl=(4, 4), tl=10)],
        [Passo(.15, .36, .14, -.88, -4, .09, 1.), Passo(.60, .90, .13, -.45, 2, .06, .7)], [Passo(.66, .94, -.16, .26, -44, .03, .5)], (.22, .62), passi=(.35,))
    # 3: il ventaglio fa un giro sopra la testa, passa davanti al nemico e si ferma lontano dietro: braccia spalancate, gambe larghissime, petto in faccia a chi guarda
    m('attacco3', [P(.14, bac=(.02, -.12, -.13), bacr=(-4, 0, 6), pet=(-14, 4, 16), tes=(-4, 0, 0), r=(.20, -.16, .97, 1.0), rb=(.7, .3, .2), rk=.90, l=(.72, -.60, .30, 1.0), lb=(.5, .0, -.9), gor=(-.9, -.2, .1), gol=(.7, .3, -.6), sr=(22, 0)),
        P(.28, bac=(.03, -.16, -.18), bacr=(8, 2, 30), pet=(16, 4, 48), tes=(2, 0, -6), r=(.74, -.62, .28, 1.0), rb=(.1, .1, 1), **LUNGO, l=(.44, .86, .16, 1.0), lb=(.7, .2, -.6), sr=(8, 8)),
        P(.40, bac=(.01, -.26, -.28), bacr=(14, 0, 2), pet=(22, 0, 4), tes=(4, 0, 2), r=(-.06, -.99, .02, 1.0), rb=(.0, -.1, 1), **LUNGO, l=(.92, .36, .10, 1.0), lb=(.4, .2, -.9), sr=(2, 14), tr=30),
        P(.54, bac=(-.02, -.18, -.28), bacr=(6, -3, -40), pet=(4, -6, -58), tes=(0, 0, 10), r=(-.94, -.28, .16, 1.0), rb=(-.1, .1, 1), **LUNGO, l=(.70, -.70, .12, 1.0), lb=(.4, .0, -.9), sr=(4, 0), tr=16),
        P(.76, bac=(-.03, -.11, -.29), bacr=(2, -4, -56), pet=(-6, -8, -88), tes=(0, 0, 14), r=(-.62, .76, .20, 1.0), rb=(-.1, .3, 1), **LUNGO, l=(.10, -.99, .12, 1.0), lb=(.5, .0, -.9), sr=(4, -8), tr=6),
        P(1, bac=(-.02, -.10, -.32), bacr=(10, 0, -56), pet=(16, 0, -92), tes=(2, 0, 10), r=(-.62, .56, -.54, .98), rb=(-.5, .2, .8), rk=.86, l=(.0, -.98, -.16, .96), lb=(.6, .0, -.8), sr=(0, 0), tr=8)],
        [Passo(.02, .33, .17, -.74, 8, .11, 1.)], [Passo(.08, .37, -.17, .34, -58, .05, .5)], (.20, .64), passi=(.33,))
    # 4: gira su sé stessa bassa, il ventaglio le striscia dietro la schiena e alla fine del giro esce teso verso il nemico
    m('attacco4', [P(.12, bac=(.0, -.10, -.34), bacr=(14, 0, -120), pet=(24, 0, -150), tes=(2, 0, -96), r=R(-150, -.60, -.70, -.40, 1.0), rb=(-.2, .0, 1), rk=.84, l=R(-150, .30, -.80, -.40, .92), lb=(0, 0, -1), **GO, tl=0),
        P(.25, bac=(.0, -.12, -.30), bacr=(12, 0, -228), pet=(20, 0, -262), tes=(2, 0, -246), r=R(-262, -.78, -.56, -.40, 1.0), rb=(0, 0, 1), rk=.86, l=R(-262, .66, -.60, -.28, .94), lb=(0, 0, -1), tl=0),
        P(.40, bac=(-.02, -.28, -.24), bacr=(14, 0, -356), pet=(22, 0, -370), tes=(4, 0, -358), r=R(-370, -.22, -.97, .08, 1.0), rb=(0, 0, 1), **LUNGO, l=R(-370, .84, .50, .10, 1.0), lb=(.3, .3, -.9), sr=(4, 14), tl=0, tr=32),
        P(.54, bac=(-.02, -.30, -.24), bacr=(12, 0, -380), pet=(16, 0, -396), tes=(4, 0, -362), r=R(-396, -.44, -.86, .22, 1.0), rb=(0, 0, 1), **LUNGO, l=R(-396, .72, .68, .10, 1.0), lb=(.3, .3, -.9), sr=(6, 12), tr=30),
        P(.72, bac=(-.02, -.18, -.14), bacr=(2, 0, -388), pet=(-4, 0, -404), tes=(0, 0, -362), r=R(-404, -.76, -.36, .52, 1.0), rb=(-.2, .2, 1), **LUNGO, l=R(-404, .80, -.40, .34, 1.0), lb=(.4, .0, -.9), sr=(12, 0), sl=(8, 0), tr=20),
        P(1, bac=(.0, -.16, -.02), bacr=(-3, 0, -366), pet=(-12, 0, -370), tes=(-8, 0, -360), r=R(-370, -.36, -.24, .90, 1.0), rb=(.3, .5, .6), rk=.86, l=R(-370, .40, -.30, .86, 1.0), lb=(-.3, .5, .5), sr=(18, 0), sl=(16, 0), tr=16),
        T(.06, yr=0, zr=0), T(.16, yr=-90, zr=.05), T(.26, yr=-180, zr=.06), T(.36, yr=-150, zr=.0), T(.60, yr=0)],
        [Passo(.03, .34, .13, -.72, -356, .07, .6), Passo(.55, .84, .11, -.30, -358, .06, .7)], [Passo(.24, .44, -.15, .26, -404, .05, .5), Passo(.62, .96, -.11, -.10, -386, .05, .6)], (.18, .62), fineg=-360, passi=(.34,))
    # 5: si allunga tutta con le due mani sul ventaglio sopra la testa, i piedi vicini; poi cade nella posa più bassa di tutte e resta ferma
    m('attacco5', [P(.13, bac=(.0, -.17, .03), bacr=(-6, 0, 0), pet=(-20, 0, 0), tes=(-12, 0, 0), r=(-.14, .10, .99, 1.0), rb=(.0, .6, .5), rk=.90, l=(.10, .06, .99, .98), lb=(-.3, .5, .4), gor=(-.9, .0, .2), gol=(.9, .0, .2), sr=(24, 0), sl=(24, 0), tl=30, tr=34),
        P(.24, bac=(.0, -.19, .01), bacr=(-4, 0, 0), pet=(-22, 0, 2), tes=(-10, 0, 0), r=(-.10, .26, .96, 1.0), rb=(.0, .8, .3), rk=.86, l=(.14, .20, .97, .98), lb=(-.3, .6, .3), sr=(26, 0), sl=(26, 0), zl=.10, tl=34, tr=40),
        P(.40, bac=(.0, -.34, -.42), bacr=(26, 0, 6), pet=(50, 0, 10), tes=(-2, 0, 0), r=(-.06, -.93, -.38, 1.0), rb=(-.1, -.4, .8), **LUNGO, l=(.80, .46, .40, 1.0), lb=(.4, .4, -.8), gor=(-.7, .3, -.5), gol=(.7, .3, -.6), sr=(0, 14), sl=(4, -6), zl=0, tl=0, tr=40),
        P(.58, bac=(.0, -.37, -.46), bacr=(27, 0, 12), pet=(52, 2, 20), tes=(-6, 0, 0), r=(.02, -.92, -.40, 1.0), rb=(-.1, -.4, .8), **LUNGO, l=(.76, .56, .36, 1.0), lb=(.4, .4, -.8), tr=42),
        P(.76, bac=(.0, -.36, -.45), bacr=(26, 0, 12), pet=(48, 2, 20), tes=(-6, 0, 0), r=(.0, -.93, -.36, 1.0), rb=(-.1, -.4, .8), **LUNGO, l=(.78, .54, .34, 1.0), lb=(.4, .4, -.8), tr=42),
        P(1, bac=(-.01, -.16, -.23), bacr=(8, 0, -22), pet=(10, 0, -38), tes=(0, 0, 0), r=(-.72, -.40, -.50, .96), rb=(-.4, .2, .8), rk=.80, l=(.56, -.76, -.10, .94), lb=(.6, .0, -.8), sr=(0, 0), sl=(0, 0), tr=16)],
        [Passo(.18, .40, .15, -.86, 4, .04, .9), Passo(.80, 1.10, .10, -.34, 2, .06, .6)], [Passo(.20, .40, -.17, .34, -40, .02, .3)], (.26, .60), passi=(.40,))
def abilita(M):
    """I gesti delle abilità: tempi della simulazione (gioco/azioni.ts). Quelle di fuoco stanno basse e larghe, quelle di fulmine sono dritte e secche, le benedizioni aprono le braccia."""
    def m(n, d, pose, l=(), r=(), colpo=.5, passi=(), extra=None, coda=CODA):
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0); a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; piedi = dict(l=[PG['l'], *l] + ([Passo(q, b, *PG['l'], .04, .5)] if l else []), r=[PG['r'], *r] + ([Passo(a, q + .02 / d, *PG['r'], .04, .5)] if r else []))
        x = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .92 / d, **g)], piedi, coda=coda, eventi=[(colpo, 'colpo'), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.3, extra=extra); x.morbido = .0095; M[n] = x
    L = dict(rk=.93); ALTO = dict(gor=(-.9, .0, .2), gol=(.9, .0, .2)); DIETRO = dict(rb=(-.3, -.2, 1), rk=.93)
    # Alito di Fuoco: il ventaglio va lontano dietro la schiena, il piede entra largo, poi spazza davanti da destra a sinistra e la fiamma gli corre dietro
    m('alito_fuoco', 1.0, [P(.13, bac=(-.03, .02, -.20), bacr=(-2, 0, -50), pet=(-10, -6, -84), tes=(0, 0, 4), r=(-.40, .80, .45, 1.0), **DIETRO, l=(.18, -.97, .16, 1.0), lb=(.4, .2, -.9), **GO, sr=(12, -6), tr=16),
        P(.25, bac=(-.01, -.28, -.32), bacr=(18, 0, -20), pet=(34, 0, -36), tes=(2, 0, 4), r=(-.70, -.68, .10, 1.0), rb=(-.1, .1, 1), **L, l=(.90, .20, .16, 1.0), lb=(.4, .3, -.8), sr=(2, 12), tr=34),
        P(.55, bac=(.0, -.32, -.35), bacr=(20, 0, 6), pet=(40, 0, 10), tes=(0, 0, 0), r=(-.02, -.99, .04, 1.0), rb=(.0, .1, 1), **L, l=(.78, .58, .20, 1.0), lb=(.4, .4, -.8), tr=36),
        P(.84, bac=(.02, -.30, -.33), bacr=(18, 0, 30), pet=(34, 4, 50), tes=(0, 0, -8), r=(.70, -.68, .10, 1.0), rb=(.1, .1, 1), **L, l=(.42, .86, .24, 1.0), lb=(.6, .4, -.6), tr=30),
        P(1.02, bac=(.01, -.20, -.22), bacr=(6, 0, 20), pet=(8, 0, 34), tes=(0, 0, -6), r=(.60, -.60, -.30, .96), rb=(.2, .2, .9), rk=.80, l=(.72, .40, -.20, .96), lb=(.5, .3, -.8), tr=16)], [Passo(.02, .24, .15, -.80, 2, .10, 1.), Passo(1.02, 1.22, .12, -.40, 0, .05, .6)], [Passo(.08, .26, -.16, .30, -50, .04, .5), Passo(1.10, 1.30, -.15, .22, -44, .03, .4)], .25, (.24,))
    # Furia di Brace: si allunga in cielo con le due mani, poi si schianta larghissima e bassa: le braci scoppiano tutto attorno
    m('furia_brace', .6, [P(.22, bac=(.0, -.06, .03), bacr=(-6, 0, 0), pet=(-20, 0, 0), tes=(-12, 0, 0), r=(-.14, .16, .98, 1.0), rb=(.0, .7, .4), rk=.90, l=(.12, .10, .98, .98), lb=(-.3, .5, .4), **ALTO, sr=(24, 0), sl=(24, 0), tl=30, tr=34),
        P(.34, bac=(.0, -.06, .0), bacr=(-2, 0, 0), pet=(-16, 0, 0), tes=(-10, 0, 0), r=(-.16, .10, .98, 1.0), rb=(.0, .7, .4), rk=.90, l=(.14, .04, .98, .98), lb=(-.3, .5, .4)),
        P(.50, bac=(.0, -.10, -.46), bacr=(20, 0, 0), pet=(36, 0, 0), tes=(-10, 0, 0), r=(-.80, -.42, -.44, 1.0), rb=(-.3, .3, .8), **L, l=(.80, -.42, -.44, 1.0), lb=(.4, .4, -.8), gor=(-.6, .4, .5), gol=(.6, .4, .5), sr=(0, 8), sl=(0, 8), tl=0, tr=0),
        P(.80, bac=(.0, -.10, -.46), bacr=(16, 0, 0), pet=(24, 0, 0), tes=(-12, 0, 0), r=(-.96, -.10, .10, 1.0), rb=(-.1, .3, 1), **L, l=(.96, -.10, .10, 1.0), lb=(.3, .3, -.9)),
        P(1.1, bac=(.0, -.08, -.40), bacr=(12, 0, -4), pet=(14, 0, -8), tes=(-8, 0, 0), r=(-.94, -.12, .22, 1.0), rb=(-.1, .3, 1), **L, l=(.94, -.12, .22, 1.0), lb=(.3, .3, -.9))], [Passo(.30, .49, .30, -.50, 24, .03, .3), Passo(1.25, 1.55, .12, -.26, 6, .05, .6)], [Passo(.30, .49, -.34, .34, -54, .03, .4), Passo(1.4, 1.7, -.15, .20, -44, .04, .5)], .5, (.5,), coda=.80)
    # Fenice Nascente: si chiude piccola, poi si stacca da terra spalancandosi: braccia dritte come ali, e al culmine le batte in giù
    def vola(p, u, t): z = .52 * float(liscio(.20, .46, u) * (1 - liscio(.62, .98, u))); p['bac'] = p['bac'] + V(0, 0, z); z = .52 * float(liscio(.22, .46, u) * (1 - liscio(.62, .96, u))); p['pl'] = p['pl'] + V(0, .10, z * .75); p['pr'] = p['pr'] + V(0, .16, z)
    m('fenice_nascente', .8, [P(.16, bac=(.0, .02, -.46), bacr=(20, 0, -6), pet=(48, 0, -8), tes=(4, 0, 0), r=(.36, -.60, -.70, .80), rb=(.6, -.3, .4), l=(-.36, -.60, -.70, .80), lb=(.3, -.3, -.8), gor=(-.8, .3, -.4), gol=(.8, .3, -.4)),
        P(.40, bac=(.0, -.04, .02), bacr=(-12, 0, -2), pet=(-26, 0, -2), tes=(-14, 0, 0), r=(-.80, .22, .56, 1.0), rb=(-.2, .3, .8), **L, l=(.80, .22, .56, 1.0), lb=(.4, .3, -.8), sr=(18, -8), sl=(18, -8), tl=44, tr=50),
        P(.56, bac=(.0, -.06, .02), bacr=(4, 0, 0), pet=(10, 0, 0), tes=(-8, 0, 0), r=(-.90, -.36, -.24, 1.0), rb=(-.2, .0, .9), **L, l=(.90, -.36, -.24, 1.0), lb=(.4, .4, -.7), sr=(4, 8), sl=(4, 8), tl=44, tr=50),
        P(.74, bac=(.0, -.06, -.08), bacr=(6, 0, 0), pet=(12, 0, 0), r=(-.74, -.20, -.64, 1.0), rb=(-.6, -.1, .2), rk=.7, l=(.74, -.20, -.64, 1.0), lb=(.3, .4, -.8), tl=20, tr=24),
        P(1, bac=(.0, -.10, -.42), bacr=(18, 0, -6), pet=(30, 0, -8), tes=(-8, 0, 0), r=(-.90, .10, -.40, 1.0), rb=(-.3, .3, .8), rk=.86, l=(.90, .10, -.40, 1.0), lb=(.5, .3, -.8), tl=0, tr=6),
        P(1.2, bac=(.0, -.08, -.34), bacr=(12, 0, -12), pet=(16, 0, -18), tes=(-4, 0, 0), r=(-.88, .0, -.20, 1.0), rb=(-.3, .3, .9), rk=.86, l=(.88, -.04, -.20, 1.0), lb=(.5, .3, -.8))], [Passo(.62, .97, .24, -.44, 14, .0, .3), Passo(1.25, 1.5, .12, -.26, 4, .05, .6)], [Passo(.62, .97, -.26, .28, -50, .0, .3)], .56, (.96,), extra=vola, coda=.70)
    # Saetta Errante: il ventaglio gira dietro la schiena, la mano vuota mira; poi affondo lunghissimo e il lampo parte dalla punta
    m('saetta_errante', .5, [P(.24, bac=(-.04, .06, -.18), bacr=(0, 0, -56), pet=(-8, -4, -92), tes=(0, 0, 6), r=(-.24, .90, .34, 1.0), **DIETRO, l=(.12, -.99, .10, 1.0), lb=(.5, .1, -.9), **GO, sr=(10, -6), tr=10),
        P(.50, bac=(.0, -.34, -.33), bacr=(18, 0, 12), pet=(26, 0, 34), tes=(4, 0, 0), r=(.04, -.99, .08, 1.0), rb=(.0, -.1, 1), rk=.94, l=(.62, .76, .12, 1.0), lb=(.5, .4, -.8), sr=(2, 16), tr=36),
        P(1.0, bac=(.0, -.34, -.33), bacr=(17, 0, 14), pet=(22, 0, 36), tes=(4, 0, 0), r=(.04, -.99, .12, 1.0), rb=(.0, -.1, 1), rk=.94, l=(.60, .78, .16, 1.0), lb=(.5, .4, -.8), sr=(2, 14), tr=36)], [Passo(.12, .48, .13, -.86, 2, .09, 1.), Passo(1.10, 1.45, .12, -.26, 4, .05, .6)], [Passo(.14, .46, -.15, .28, -56, .04, .5)], .5, (.48,), coda=.62)
    # Tempesta: tutta distesa verso il cielo col ventaglio in punta, poi lo strappa giù e il cielo si rompe
    m('tempesta', .8, [P(.12, bac=(.0, .02, -.26), bacr=(8, 0, -30), pet=(18, 0, -44), tes=(-2, 0, 8), r=(-.50, .30, -.80, 1.0), rb=(-.3, .3, .3), rk=.8, l=(.30, -.86, -.40, .96), lb=(.6, .0, -.7), **GO),
        P(.32, bac=(.0, -.04, .05), bacr=(-6, 0, -10), pet=(-20, 0, -16), tes=(-18, 0, 4), r=(-.06, -.06, 1.0, 1.0), rb=(-.1, .5, .6), rk=.94, l=(.74, -.10, -.66, 1.0), lb=(.4, .2, -.8), gol=(.6, .7, .1), sr=(26, 0), tl=32, tr=36),
        P(.42, bac=(.0, -.05, .06), pet=(-22, 0, -16), tes=(-18, 0, 4), r=(-.06, .02, 1.0, 1.0), rb=(-.1, .5, .6), rk=.94),
        P(.54, bac=(.0, -.28, -.42), bacr=(24, 0, 8), pet=(44, 0, 16), tes=(-12, 0, 0), r=(-.06, -.88, -.48, 1.0), rb=(-.1, -.4, .8), rk=.92, l=(.72, .62, .30, 1.0), lb=(.4, .5, -.7), sr=(0, 14), tl=0, tr=38),
        P(.95, bac=(.0, -.27, -.42), bacr=(22, 0, 8), pet=(38, 0, 16), tes=(-12, 0, 0), r=(-.10, -.92, -.38, 1.0), rb=(-.1, -.4, .8), rk=.92, l=(.74, .60, .28, 1.0), lb=(.4, .5, -.7), tr=38)], [Passo(.34, .54, .15, -.76, 4, .03, .6), Passo(1.0, 1.24, .12, -.26, 4, .05, .6)], [Passo(.36, .54, -.18, .36, -46, .02, .4)], .5, (.54,), coda=.62)
    # Lancia di Luce: carica sopra la spalla tutta girata, un ginocchio che sale, e scaglia
    m('lancia_luce', .6, [P(.26, bac=(.0, .08, -.12), bacr=(-8, 0, -54), pet=(-20, 6, -92), tes=(-2, 0, 8), r=(-.20, .74, .66, 1.0), rb=(-.2, -.6, .7), rk=.90, l=(.12, -.94, .34, 1.0), lb=(.8, .0, -.5), gor=(-.8, .3, .1), gol=(.7, .3, -.6), sr=(18, -8), tr=8),
        P(.50, bac=(.0, -.36, -.36), bacr=(24, 0, 14), pet=(42, -2, 34), tes=(4, 0, 0), r=(.0, -.98, .18, 1.0), rb=(.0, -.4, .9), **L, l=(.66, .70, .30, 1.0), lb=(.4, .4, -.7), sr=(6, 16), tr=40),
        P(.78, bac=(.0, -.38, -.39), bacr=(26, 0, 20), pet=(48, 0, 48), tes=(4, 0, -4), r=(.30, -.86, -.40, 1.0), rb=(.3, -.3, .8), **L, l=(.50, .80, .34, 1.0), lb=(.5, .5, -.7), tr=40),
        P(1, bac=(.0, -.30, -.34), bacr=(16, 0, 16), pet=(28, 0, 34), tes=(0, 0, 0), r=(.20, -.90, -.34, 1.0), rb=(.2, -.3, .8), rk=.86, l=(.62, .66, .10, .98), lb=(.5, .4, -.8), tr=30)], [Passo(.18, .49, .13, -.90, 2, .20, 1.), Passo(1.06, 1.36, .12, -.28, 4, .05, .6)], [Passo(.16, .44, -.15, .28, -56, .03, .5)], .5, (.49,), coda=.58)
    # Scintilla Sacra: il ventaglio disegna un cerchio davanti a sé e la mano vuota offre la luce
    m('scintilla_sacra', .5, [P(.24, bac=(-.02, .04, -.16), bacr=(2, 0, 20), pet=(4, 2, 46), tes=(2, 0, -14), r=(.50, -.60, .62, .98), rb=(.4, .2, .8), rk=.88, l=(.05, -.60, -.60, .70), lb=(.5, -.3, -.8), gor=(-.8, .3, -.4), gol=(.8, .45, -.4)),
        P(.50, bac=(.0, -.22, -.24), bacr=(6, 0, -26), pet=(6, 0, -52), tes=(0, 0, 10), r=(-.80, .48, .30, 1.0), rb=(-.2, .4, .9), **L, l=(.10, -.99, .10, 1.0), lb=(.9, -.2, -.1), sl=(4, 14), tr=24),
        P(1.0, bac=(.0, -.21, -.23), pet=(4, 0, -50), bacr=(5, 0, -26), tes=(0, 0, 10), r=(-.80, .46, .36, 1.0), rb=(-.2, .4, .9), **L, l=(.12, -.97, .20, 1.0), lb=(.9, -.3, .0), tr=24)], [Passo(.10, .46, .13, -.66, 2, .07, .8), Passo(1.1, 1.45, .12, -.26, 4, .04, .6)], [], .5, (.46,), coda=.62)
    # benedizioni: il ventaglio gira sopra la testa, le braccia si spalancano, poi le mani tornano al petto e lì scoppia la luce. Ognuna finisce a modo suo
    CIELO = dict(bacr=(-3, 0, 0), pet=(-12, 0, 0), tes=(-8, 0, 0), r=(-.20, .06, .97, 1.0), rb=(-.5, .3, .6), rk=.80, l=(.70, -.20, -.30, .92), lb=(.5, .0, -.8), sr=(24, 0), **ALTO)
    TI = dict(bac=(.0, -.03, -.20), bacr=(0, 0, 0), pet=(-8, 0, 0), tes=(-6, 0, 0), r=(-.99, -.06, .10, 1.0), rb=(-.1, .1, 1), **L, l=(.99, -.06, .10, 1.0), lb=(.3, .1, -.9), sr=(4, 0), sl=(4, 0), gor=(-.5, .5, -.6), gol=(.5, .5, -.6), tl=0, tr=0)
    PETTO = dict(r=(.46, -.74, .10, .60), rb=(.3, .1, 1), rk=.6, l=(-.46, -.74, .04, .62), lb=(-.2, -.3, -.9), gor=(-.9, .1, -.3), gol=(.9, .1, -.3))
    APRE, CHIUDE = ([Passo(.20, .56, .28, -.24, 26, .05, .5), Passo(1.7, 2.1, .12, -.22, 6, .04, .5)], [Passo(.26, .62, -.28, .16, -34, .05, .5)])
    def dono(n, *fine): m(n, .5, [P(.30, bac=(.0, -.02, -.03), tl=16, tr=18, **CIELO), P(.62, **TI), P(.92, **TI), *fine], APRE, CHIUDE, .5, coda=.82)
    dono('scudo_giada', P(1.26, bac=(.0, -.04, -.36), bacr=(10, 0, 0), pet=(22, 0, 0), tes=(-8, 0, 0), **PETTO), P(1.62, bac=(.0, -.04, -.32), bacr=(6, 0, 0), pet=(10, 0, 0), tes=(-4, 0, 0), **PETTO))
    dono('ardore_fenice', P(1.22, bac=(.0, -.03, -.36), bacr=(10, 0, 0), pet=(26, 0, 0), tes=(-4, 0, 0), **PETTO), P(1.52, bac=(.0, -.05, -.08), bacr=(-4, 0, 0), pet=(-20, 0, 0), tes=(-14, 0, 0), r=(-.50, -.05, .86, 1.0), rb=(-.3, .3, .8), **L, l=(.50, -.05, .86, 1.0), lb=(.6, -.2, .3), **ALTO, sr=(20, 0), sl=(20, 0)))
    dono('fonte_vita', P(1.24, bac=(.0, -.05, -.44), bacr=(16, 0, 0), pet=(42, 0, 0), tes=(-2, 0, 0), r=(-.26, -.60, -.76, .98), rb=(-.5, -.5, .4), rk=.7, l=(.26, -.60, -.76, .98), lb=(.8, .2, -.2)), P(1.60, bac=(.0, -.04, -.18), bacr=(0, 0, 0), pet=(-4, 0, 0), tes=(-10, 0, 0), r=(-.40, -.80, .42, .94), rb=(-.6, .1, .7), l=(.40, -.80, .42, .94), lb=(.9, -.2, .1)))
    dono('ali_seta', P(1.20, bac=(.0, -.03, -.30), bacr=(8, 0, 0), pet=(16, 0, 0), tes=(-4, 0, 0), **PETTO), P(1.54, bac=(.0, -.05, -.10), bacr=(-4, 0, 0), pet=(-16, 0, 0), tes=(-6, 0, 0), r=(-.76, .52, .36, 1.0), rb=(-.2, .4, .8), **L, l=(.76, .52, .36, 1.0), lb=(.5, .3, -.8), sr=(10, -10), sl=(10, -10)))
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():
        if n.startswith(('arresto', 'ferma_')):      # frenando le braccia si aprono e il ventaglio si posa per ultimo
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.40, .06, -.36), lama=(-.62, .30, -.50) if n.endswith('g') else (-.62, .45, .40), ml=(.34, -.24, -.30), lamas=(.55, -.1, -.80)), T(.32, md=V_('md', -.16, -.02, .08), lama=(-.80, -.20, -.20) if n.endswith('g') else (-.45, -.10, .85), ml=V_('ml', .14, .02, .06), lamas=(.6, .0, -.75)), T(.62, md=V_('md', -.05, -.02, .03), lama=norm(V(*F['lama']) + V(-.2, 0, .1)), ml=V_('ml', .05, -.02, .02), lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.45)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PF', 'PG', 'riposo', 'allerta', 'cammina', 'corre', 'colpi', 'ritocca', 'abilita'): setattr(pu, k, globals()[k])
    pu.UNA_LAMA = True
    mv.SPOSTA = {k: (0, 0, 0) for k in mv.SPOSTA}; return pu.tutte()
