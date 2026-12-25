"""Le mosse della Sciamana, con il ventaglio o con la campana (stessa presa: il ferro esce dal pollice). La destra porta l'oggetto, la sinistra è vuota e finisce ogni gesto: palmo, dita, manica.
Si riconosce da lontano: sta dritta, i passi sono piccoli e i cerchi grandi. Non taglia, sposta l'aria. Ogni colpo nasce dal bacino, passa per la spalla e arriva al ventaglio per ultimo.
La serie: apre da sinistra a destra, richiama salendo, solleva il vento con due mani, gira su una punta come in una danza, raccoglie al petto e spinge in avanti tutto il corpo.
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
FERMO = dict(bac=(.040, .010, -.014), bacr=(-1, -4, 4), tes=(3, -2, -3), pugno=.6, **posa(pet=(-1, 3, 4), r=(-.06, -.58, -.80, .70), rb=(.55, -.25, .80), l=(-.30, -.52, -.80, .70), lb=(.15, -.35, -1)), gor=(-.62, .55, -.55), gol=(.62, .55, -.55))
PF = dict(l=(.120, .010, 16), r=(-.130, -.100, -14))
GUARDIA = dict(bac=(-.01, .035, -.060), bacr=(3, 0, -18), tes=(1, 0, -2), pugno=.45, tr=0, tl=8, **posa(pet=(4, 0, -20), r=(-.10, -.80, .06, .66), rb=(-.15, .0, 1), rk=.30, l=(.34, -.86, -.30, .90), lb=(.75, .0, -.70)), **GO)
PG = dict(l=(.10, -.26, 0), r=(-.13, .14, -42))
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
        a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; G = lambda k_: (PG[k_][0], PG[k_][1], PG[k_][2] + gi); piedi = dict(l=[mv.PG['l'], *l, Passo(q, b, *G('l'), .04, .5)], r=[mv.PG['r'], *r, Passo(a, q + .02 / d, *G('r'), .04, .5)])
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, T(1 + CODA * .92 / d, **g)], piedi, coda=CODA, eventi=[(soffio[0], 'scia_inizio'), (c, 'colpo'), (soffio[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.4, **k); x.morbido = .0105; x.giri = gi
        if prima is not None: 
            y = prima; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
        M[n] = prima = x
    SU = dict(rk=.86)      # il ventaglio allunga il braccio
    # 1: raccoglie davanti alla spalla sinistra, poi il busto si apre a destra e il ventaglio passa largo all'altezza del petto. La mano vuota resta davanti e indica
    m('attacco1', [P(.17, bac=(.02, .02, -.09), bacr=(3, 0, 14), pet=(5, 4, 40), tes=(0, 0, -6), r=(.66, -.62, .22, .84), rb=(.4, .3, .9), l=(.55, .55, -.50, .90), lb=(.4, .2, -.9), **GO, sr=(6, 8), tl=0, tr=22),
        P(.29, bac=(.0, -.02, -.05), bacr=(2, 0, 2), pet=(2, 2, 14), r=(.22, -.95, .24, .97), rb=(.2, .0, 1), rk=.70, l=(.75, .10, -.40, .92), lb=(.4, .0, -.9)),
        P(.40, bac=(-.02, -.05, -.02), bacr=(0, 0, -12), pet=(-3, -2, -16), tes=(1, 0, 4), r=(-.45, -.88, .18, 1.0), rb=(-.2, -.1, 1), **SU, l=(.62, -.62, -.25, .93), lb=(.6, .0, -.8)),
        P(.52, bac=(-.04, -.05, -.02), bacr=(-1, 0, -24), pet=(-5, -4, -38), tes=(1, 0, 6), r=(-.90, -.40, .14, 1.0), rb=(-.2, .1, 1), **SU, l=(.40, -.88, -.08, .95), lb=(.8, .0, -.6)),
        P(.70, bac=(-.04, -.04, -.03), bacr=(0, 0, -28), pet=(-4, -4, -46), tes=(1, 0, 4), r=(-.95, .02, .20, .98), rb=(-.1, .4, .9), rk=.70, l=(.26, -.95, .04, .97), lb=(.85, .0, -.5)),
        P(1, bac=(-.03, -.02, -.06), bacr=(2, 0, -26), pet=(0, -2, -42), tes=(1, 0, 2), r=(-.86, .20, -.10, .90), rb=(-.3, .5, .8), l=(.22, -.92, -.10, .92), lb=(.85, .0, -.5), sr=(0, 0), tl=16)],
        [Passo(.06, .36, .06, -.42, 8, .07, .8)], [], (.22, .62), passi=(.36,))
    # 2: il richiamo. Dal fianco destro il ventaglio torna basso davanti alle ginocchia e sale verso sinistra; il corpo ci va dietro e si allunga
    m('attacco2', [P(.14, bac=(-.03, .0, -.13), bacr=(6, 0, -34), pet=(12, 0, -54), tes=(0, 0, 0), r=(-.80, .34, -.48, .97), rb=(-.2, -.8, -.2), l=(.30, -.90, -.20, .92), lb=(.8, .0, -.6), **GO, tr=0),
        P(.28, bac=(.0, -.05, -.15), bacr=(8, 0, -14), pet=(16, 0, -24), tes=(-2, 0, 0), r=(-.60, -.55, -.60, 1.0), rb=(-.1, -.8, .5), rk=.80, l=(.62, -.62, -.30, .93), lb=(.6, .0, -.8)),
        P(.40, bac=(.02, -.09, -.08), bacr=(3, 0, 8), pet=(4, 2, 10), tes=(-2, 0, 0), r=(-.02, -1.0, .06, 1.0), rb=(.3, -.3, .9), **SU, l=(.90, -.10, -.20, .95), lb=(.4, .2, -.9)),
        P(.52, bac=(.03, -.10, .0), bacr=(-2, 0, 24), pet=(-6, 4, 36), tes=(-4, 0, -2), r=(.36, -.62, .70, 1.0), rb=(.6, .1, .7), **SU, l=(.84, .46, -.12, .96), lb=(.3, .5, -.8), tl=0, tr=24),
        P(.70, bac=(.03, -.09, .01), bacr=(-3, 0, 30), pet=(-10, 6, 46), tes=(-6, 0, -6), r=(.42, -.30, .86, .98), rb=(.8, .4, .3), rk=.60, l=(.62, .72, -.06, .97), lb=(.2, .6, -.7), sr=(12, 0)),
        P(1, bac=(.01, -.05, -.10), bacr=(4, 0, 18), pet=(8, 2, 24), tes=(0, 0, -2), r=(.22, -.75, .20, .74), rb=(.6, .2, .7), l=(.70, .30, -.60, .90), lb=(.4, .3, -.8), sr=(0, 0), tr=8)],
        [], [Passo(.08, .40, -.05, -.10, -10, .05, .8)], (.22, .64), passi=(.40,))
    # 3: si raccoglie con le due mani basse, poi solleva il vento: le braccia salgono insieme, sta sulle punte, le maniche si aprono in alto
    m('attacco3', [P(.15, bac=(.0, .02, -.26), bacr=(12, 0, 4), pet=(28, 0, 4), tes=(-4, 0, 0), r=(-.20, -.52, -.82, .90), rb=(-.1, -.8, -.4), l=(.22, -.52, -.82, .90), lb=(.8, .4, -.3), **GO, tl=0, tr=10),
        P(.28, bac=(.0, -.05, -.14), bacr=(6, 0, 0), pet=(14, 0, 0), tes=(-4, 0, 0), r=(-.22, -.95, -.22, 1.0), rb=(-.2, -.6, .7), rk=.70, l=(.26, -.94, -.22, 1.0), lb=(.9, .2, -.3)),
        P(.40, bac=(.0, -.09, .03), bacr=(-3, 0, 0), pet=(-6, 0, -2), tes=(-8, 0, 0), r=(-.26, -.72, .66, 1.0), rb=(-.2, .1, 1), **SU, l=(.30, -.74, .62, 1.0), lb=(.9, -.2, .1), sr=(14, 0), sl=(14, 0), tl=30, tr=34),
        P(.52, bac=(.0, -.08, .05), bacr=(-5, 0, 0), pet=(-14, 0, -2), tes=(-10, 0, 0), r=(-.34, -.22, .92, 1.0), rb=(-.4, .4, .7), **SU, l=(.36, -.26, .90, 1.0), lb=(.9, -.4, .2), sr=(20, 0), sl=(20, 0), tl=34, tr=38),
        P(.72, bac=(.0, -.05, .01), bacr=(-2, 0, -8), pet=(-9, 0, -12), tes=(-4, 0, 0), r=(-.80, -.04, .60, 1.0), rb=(-.4, .5, .5), rk=.70, l=(.80, -.12, .58, 1.0), lb=(.5, -.3, -.6), sr=(10, 0), sl=(10, 0), tl=16, tr=20),
        P(1, bac=(.0, -.04, -.11), bacr=(4, 0, -26), pet=(6, 0, -32), tes=(0, 0, 0), r=(-.80, -.50, -.20, .92), rb=(-.5, -.1, .8), l=(.82, -.45, -.18, .95), lb=(.4, .0, -.9), sr=(0, 0), sl=(0, 0), tl=0, tr=16)],
        [Passo(.08, .32, .10, -.34, 6, .04, .6)], [Passo(.04, .30, -.10, .02, -22, .04, .6)], (.22, .62), passi=(.32,))
    # 4: giro intero sulla punta sinistra. Il ventaglio disegna il cerchio a braccio disteso, la mano vuota sta alta come in una danza
    m('attacco4', [P(.12, bac=(.0, -.05, -.15), bacr=(6, 0, -40), pet=(8, 0, -50), tes=(0, 0, -10), r=R(-50, .10, -.92, -.10, .88), rb=(0, 0, 1), l=R(-50, .92, .25, .05, .96), lb=(.3, .0, -.9), **GO, tl=0),
        P(.25, bac=(.0, -.08, .02), bacr=(-2, -2, -146), pet=(-4, -3, -160), tes=(0, 0, -120), r=R(-160, -.72, -.66, .16, 1.0), rb=(0, 0, 1), **SU, l=R(-160, .40, -.10, .90, 1.0), lb=R(-160, .9, -.2, -.3, 0)[:3], tl=26),
        P(.40, bac=(.0, -.10, .05), bacr=(-3, -3, -254), pet=(-6, -4, -272), tes=(0, 0, -288), r=R(-272, -.95, -.22, .22, 1.0), rb=(0, 0, 1), **SU, l=R(-272, .18, -.12, .98, 1.0), lb=R(-272, .9, -.3, -.2, 0)[:3], tl=30),
        P(.52, bac=(.0, -.09, .01), bacr=(0, 0, -324), pet=(0, -2, -342), tes=(0, 0, -350), r=R(-342, -.96, .16, .16, 1.0), rb=(0, 0, 1), **SU, l=R(-342, .40, -.45, .80, 1.0), lb=R(-342, .9, -.1, -.4, 0)[:3], tl=14),
        P(.68, bac=(.0, -.07, -.11), bacr=(5, 0, -362), pet=(8, 0, -384), tes=(0, 0, -362), r=R(-384, -.88, .42, .06, .97), rb=(0, 0, 1), l=R(-384, .55, -.80, .10, .96), lb=R(-384, .7, .0, -.7, 0)[:3], tl=0),
        P(1, bac=(.0, -.02, -.10), bacr=(4, 0, -388), pet=(6, 0, -398), tes=(0, 0, -364), r=R(-398, -.52, -.42, -.40, .80), rb=(-.2, .0, 1), l=R(-398, .42, -.72, -.36, .88), lb=(.6, .1, -.8), tl=0, tr=6),
        T(.10, yr=0, zr=0), T(.20, yr=-70, zr=.04), T(.30, yr=-165, zr=.16), T(.40, zr=.15), T(.50, yr=-120, zr=.0), T(.66, yr=0)],
        [Passo(.0, .50, .06, -.30, -352, .05, .4)], [Passo(.32, .66, -.13, .10, -400, .08, .6)], (.18, .62), fineg=-360, passi=(.50, .66))
    # 5: tutto torna al petto, un respiro, poi il piede entra lungo e le due mani spingono in avanti il ventaglio aperto. Resta tesa un attimo e si riapre
    m('attacco5', [P(.12, bac=(.0, .06, -.17), bacr=(6, 0, -30), pet=(8, 0, -40), tes=(2, 0, 0), r=(.20, -.80, -.20, .56), rb=(-.1, .0, 1), l=(-.30, -.78, -.22, .62), lb=(.4, -.3, -.8), gor=(-.9, .3, -.2), gol=(.9, .3, -.2), tl=20, tr=0),
        P(.26, bac=(.0, .04, -.13), bacr=(0, 0, -34), pet=(-6, 0, -46), tes=(4, 0, 2), r=(.10, -.72, .14, .54), rb=(-.2, .2, 1), l=(-.30, -.74, .02, .60), lb=(.6, -.2, -.7), sr=(10, 0), sl=(10, 0), tl=30),
        P(.40, bac=(.0, -.26, -.22), bacr=(10, 0, -4), pet=(16, 0, -4), tes=(-6, 0, 0), r=(.16, -.98, .14, 1.0), rb=(-.1, .3, 1), rk=.30, l=(-.12, -.98, .02, 1.0), lb=(.6, -.2, -.7), sr=(4, 10), sl=(4, 10), tl=0, tr=22),
        P(.56, bac=(.0, -.29, -.24), bacr=(11, 0, 0), pet=(18, 0, 2), tes=(-6, 0, 0), r=(.14, -.97, .20, 1.0), rb=(-.1, .4, 1), rk=.30, l=(-.12, -.98, .06, 1.0), lb=(.6, -.2, -.7)),
        P(.74, bac=(.0, -.22, -.17), bacr=(6, 0, -8), pet=(6, 0, -12), tes=(-2, 0, 0), r=(-.72, -.66, .22, 1.0), rb=(-.4, .1, .9), rk=.70, l=(.72, -.66, .10, 1.0), lb=(.5, .0, -.8), tr=26),
        P(1, bac=(-.01, -.06, -.10), bacr=(3, 0, -18), pet=(3, 0, -24), tes=(0, 0, 0), r=(-.66, -.66, -.10, .84), rb=(-.3, .0, 1), l=(.62, -.72, -.22, .92), lb=(.65, .0, -.75), sr=(0, 0), sl=(0, 0), tr=8)],
        [Passo(.18, .42, .10, -.66, 4, .10, 1.), Passo(.66, .94, .10, -.36, 2, .05, .6)], [], (.28, .60), passi=(.42,))
def abilita(M):
    """I gesti delle abilità: tempi della simulazione (gioco/azioni.ts). Quelle di fuoco stanno basse e larghe, quelle di fulmine sono dritte e secche, le benedizioni aprono le braccia."""
    def m(n, d, pose, l=(), r=(), colpo=.5, passi=(), extra=None, coda=CODA):
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0); a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2; piedi = dict(l=[PG['l'], *l] + ([Passo(q, b, *PG['l'], .04, .5)] if l else []), r=[PG['r'], *r] + ([Passo(a, q + .02 / d, *PG['r'], .04, .5)] if r else []))
        x = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .92 / d, **g)], piedi, coda=coda, eventi=[(colpo, 'colpo'), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.3, extra=extra); x.morbido = .0095; M[n] = x
    # Alito di Fuoco: si rovescia indietro a prendere fiato col ventaglio alle labbra, poi si piega avanti e soffia girando piano da un lato all'altro
    BOCCA = dict(r=(.42, -.72, .34, .60), rb=(.2, -.5, .8), gor=(-.95, .1, -.1))
    m('alito_fuoco', 1.0, [P(.13, bac=(.0, .07, -.06), bacr=(-6, 0, -20), pet=(-18, 0, -26), tes=(-10, 0, 4), **BOCCA, l=(.62, .50, -.45, .92), lb=(.4, .3, -.8), gol=(.7, .3, -.6), sr=(12, 0), sl=(10, 0), tl=24),
        P(.25, bac=(.0, -.12, -.16), bacr=(10, 0, -18), pet=(22, 0, -30), tes=(-4, 0, 0), **BOCCA, l=(.70, .66, -.10, .98), lb=(.3, .5, -.8), sr=(4, 6), tl=0, tr=14),
        P(.55, bac=(.01, -.16, -.19), bacr=(12, 0, -4), pet=(26, 0, 0), tes=(-6, 0, 0), **BOCCA, l=(.72, .68, .06, 1.0), lb=(.3, .5, -.8)),
        P(.84, bac=(.02, -.15, -.17), bacr=(11, 0, 8), pet=(22, 0, 24), tes=(-4, 0, 2), **BOCCA, l=(.66, .74, .02, .98), lb=(.3, .5, -.8)),
        P(1.02, bac=(.0, -.08, -.10), bacr=(4, 0, -4), pet=(6, 0, 0), tes=(0, 0, 0), r=(-.30, -.90, .20, .92), rb=(-.3, .0, 1), l=(.80, .10, -.30, .94), lb=(.5, .1, -.8))], [Passo(.10, .27, .10, -.52, 4, .05, .8)], [], .25, (.26,))
    # Furia di Brace: ventaglio in cielo su una gamba, poi giù con tutto il peso: il piede batte e le braccia aprono le braci tutto attorno
    m('furia_brace', .6, [P(.24, bac=(.0, -.02, .03), bacr=(-4, 0, -10), pet=(-14, 0, -14), tes=(-10, 0, 0), r=(-.20, -.18, .96, 1.0), rb=(-.3, .3, .8), rk=.8, l=(.22, -.30, .92, 1.0), lb=(.9, -.3, .0), **GO, sr=(18, 0), sl=(16, 0), zl=.26, tr=26),
        P(.50, bac=(.0, -.08, -.38), bacr=(14, 0, 0), pet=(28, 0, 0), tes=(-8, 0, 0), r=(-.62, -.52, -.60, 1.0), rb=(-.5, -.4, .3), rk=.7, l=(.64, -.50, -.60, 1.0), lb=(.5, .4, -.7), sr=(0, 8), sl=(0, 8), zl=0, tr=10),
        P(.72, bac=(.0, -.07, -.36), bacr=(12, 0, -4), pet=(22, 0, -4), tes=(-8, 0, 0), r=(-.94, -.02, -.22, 1.0), rb=(-.4, .2, .8), rk=.6, l=(.94, -.02, -.24, 1.0), lb=(.3, .2, -.9)),
        P(1, bac=(.0, -.04, -.20), bacr=(6, 0, -12), pet=(10, 0, -14), tes=(-2, 0, 0), r=(-.80, -.30, .20, .95), rb=(-.3, .2, .9), l=(.82, -.32, .0, .95), lb=(.5, .1, -.8))], [Passo(.28, .50, .17, -.40, 12, .0, .3)], [Passo(.30, .48, -.17, .16, -30, .03, .4)], .5, (.5,))
    # Fenice Nascente: accovacciata con le ali chiuse, si stacca da terra aprendo le braccia e al culmine le batte in giù
    def vola(p, u, t): p['bac'] = p['bac'] + V(0, 0, .34 * float(liscio(.20, .46, u) * (1 - liscio(.62, .98, u)))); z = .34 * float(liscio(.22, .46, u) * (1 - liscio(.62, .96, u))); p['pl'] = p['pl'] + V(0, .02, z); p['pr'] = p['pr'] + V(0, .06, z)
    m('fenice_nascente', .8, [P(.16, bac=(.0, .02, -.36), bacr=(16, 0, -6), pet=(36, 0, -8), tes=(4, 0, 0), r=(.30, -.55, -.60, .74), rb=(.6, -.3, .4), l=(-.30, -.55, -.60, .74), lb=(.3, -.3, -.8), gor=(-.8, .3, -.4), gol=(.8, .3, -.4)),
        P(.40, bac=(.0, -.04, .05), bacr=(-6, 0, -2), pet=(-18, 0, -2), tes=(-14, 0, 0), r=(-.66, .12, .74, 1.0), rb=(-.5, .3, .6), rk=.8, l=(.66, .12, .74, 1.0), lb=(.7, .3, .3), sr=(18, 0), sl=(18, 0), tl=44, tr=50),
        P(.56, bac=(.0, -.06, .02), bacr=(2, 0, 0), pet=(4, 0, 0), tes=(-4, 0, 0), r=(-.88, -.44, -.14, 1.0), rb=(-.4, -.3, .5), rk=.8, l=(.88, -.44, -.14, 1.0), lb=(.4, .4, -.7), sr=(4, 6), sl=(4, 6), tl=44, tr=50),
        P(.74, bac=(.0, -.06, -.06), bacr=(4, 0, 0), pet=(8, 0, 0), r=(-.76, -.20, -.62, 1.0), rb=(-.6, -.1, .2), rk=.7, l=(.76, -.20, -.62, 1.0), lb=(.3, .4, -.8), tl=20, tr=24),
        P(1, bac=(.0, -.04, -.22), bacr=(8, 0, -8), pet=(12, 0, -10), tes=(-2, 0, 0), r=(-.80, -.35, -.15, .95), rb=(-.3, .1, .9), l=(.80, -.38, -.20, .95), lb=(.5, .1, -.8), tl=0, tr=6)], [], [], .56, (.96,), extra=vola)
    # Saetta Errante: di profilo, il ventaglio parte dall'orecchio e scatta teso verso il nemico; la mano vuota si apre dietro
    m('saetta_errante', .5, [P(.26, bac=(.0, .06, -.10), bacr=(2, 0, -44), pet=(0, 2, -66), tes=(0, 0, 0), r=(-.45, .20, .55, .66), rb=(.1, .3, .9), l=(.30, -.94, .10, .97), lb=(.8, .0, -.5), gor=(-.7, .5, .2), gol=(.7, .3, -.6), tl=20, sr=(10, 0)),
        P(.50, bac=(.0, -.17, -.13), bacr=(4, 0, 6), pet=(6, 0, 20), tes=(0, 0, 0), r=(.06, -.99, .12, 1.0), rb=(.0, -.2, 1), rk=.94, l=(.80, .56, -.10, 1.0), lb=(.3, .4, -.8), sr=(2, 12), tl=0, tr=24),
        P(.80, bac=(.0, -.16, -.12), bacr=(4, 0, 6), pet=(4, 0, 18), r=(.04, -.99, .20, 1.0), rb=(.0, -.1, 1), rk=.90, l=(.78, .58, -.04, 1.0), lb=(.3, .4, -.8))], [Passo(.22, .50, .08, -.56, 2, .06, .9), Passo(.86, 1.12, .09, -.30, 0, .04, .5)], [], .5, (.5,))
    # Tempesta: un braccio al cielo, tutta distesa, poi lo strappa giù
    m('tempesta', .8, [P(.12, bac=(.0, .0, -.16), bacr=(6, 0, -14), pet=(12, 0, -18), tes=(-4, 0, 0), r=(-.30, -.50, -.76, .94), rb=(-.3, -.5, .3), l=(.40, -.70, -.40, .90), lb=(.6, .0, -.7), **GO),
        P(.34, bac=(.0, -.04, .05), bacr=(-4, 0, -14), pet=(-14, 0, -22), tes=(-16, 0, 4), r=(-.06, -.12, 1.0, 1.0), rb=(-.1, .2, 1), rk=.94, l=(.60, -.30, -.70, .97), lb=(.4, .2, -.8), sr=(22, 0), tl=26, tr=30),
        P(.42, bac=(.0, -.05, .06), pet=(-15, 0, -22), tes=(-16, 0, 4), r=(-.06, -.08, 1.0, 1.0), rb=(-.1, .2, 1), rk=.94),
        P(.54, bac=(.0, -.12, -.28), bacr=(12, 0, 6), pet=(26, 0, 12), tes=(-10, 0, 0), r=(-.14, -.84, -.52, 1.0), rb=(-.2, -.6, .3), rk=.86, l=(.72, .50, .10, 1.0), lb=(.3, .5, -.7), sr=(0, 12), tl=0, tr=16),
        P(.80, bac=(.0, -.10, -.24), bacr=(10, 0, 2), pet=(18, 0, 6), tes=(-8, 0, 0), r=(-.34, -.80, -.44, .98), rb=(-.3, -.4, .5), l=(.80, .20, -.10, .98), lb=(.4, .3, -.8))], [Passo(.38, .54, .12, -.50, 4, .02, .5)], [Passo(.40, .54, -.13, .12, -34, .02, .4)], .5, (.54,))
    # Lancia di Luce: carica sopra la spalla come un giavellotto e la lancia
    m('lancia_luce', .6, [P(.28, bac=(.0, .10, -.09), bacr=(-4, 0, -46), pet=(-12, 4, -72), tes=(-2, 0, 0), r=(-.42, .52, .70, .92), rb=(.1, -.6, .7), l=(.16, -.92, .34, 1.0), lb=(.8, .0, -.5), gor=(-.8, .3, .1), gol=(.7, .3, -.6), sr=(18, 0), tl=26),
        P(.50, bac=(.0, -.20, -.17), bacr=(12, 0, 8), pet=(22, -2, 22), tes=(-6, 0, 0), r=(-.02, -.96, .28, 1.0), rb=(.0, -.4, .9), rk=.90, l=(.72, .40, -.50, .94), lb=(.4, .4, -.7), sr=(6, 14), tl=0, tr=30),
        P(.72, bac=(.0, -.22, -.19), bacr=(14, 0, 14), pet=(28, 0, 34), tes=(-8, 0, 0), r=(.30, -.80, -.46, .98), rb=(.3, -.5, .3), rk=.7, l=(.70, .56, -.30, .95), lb=(.3, .5, -.7)),
        P(1, bac=(.0, -.12, -.12), bacr=(6, 0, 0), pet=(10, 0, 4), tes=(-2, 0, 0), r=(-.10, -.85, -.20, .85), rb=(-.1, .0, 1), l=(.70, -.20, -.40, .92), lb=(.5, .1, -.8))], [Passo(.26, .50, .08, -.62, 2, .09, 1.), Passo(.76, 1.04, .09, -.34, 0, .05, .5)], [], .5, (.5,))
    # Scintilla Sacra: gesto piccolo e dolce, il palmo vuoto si apre verso chi si vuole curare
    m('scintilla_sacra', .5, [P(.24, bac=(.0, .02, -.08), bacr=(2, 0, -4), pet=(6, 0, 14), tes=(2, 0, -4), r=(.02, -.72, -.30, .62), rb=(.1, -.1, 1), l=(-.34, -.68, .10, .58), lb=(.3, -.4, -.8), gor=(-.8, .3, -.4), gol=(.9, .1, -.3)),
        P(.50, bac=(.0, -.08, -.04), bacr=(1, 0, -20), pet=(2, 0, -30), tes=(0, 0, 2), r=(-.55, .10, -.62, .86), rb=(-.4, .2, .8), l=(.16, -.97, .22, 1.0), lb=(.9, -.2, -.1), sl=(4, 8), tr=14),
        P(.85, bac=(.0, -.07, -.05), pet=(2, 0, -28), bacr=(1, 0, -20), r=(-.58, .10, -.58, .86), rb=(-.4, .2, .8), l=(.18, -.95, .30, .98), lb=(.9, -.3, .0))], [], [], .5)
    # benedizioni, mezzo secondo: quattro gesti diversi, tutti che si aprono
    m('scudo_giada', .5, [P(.30, bac=(.0, .0, -.12), bacr=(4, 0, -6), pet=(10, 0, -6), r=(.52, -.70, .10, .66), rb=(.4, .0, .9), l=(-.52, -.70, .02, .70), lb=(-.2, -.3, -.9), gor=(-.9, .1, -.3), gol=(.9, .1, -.3)), P(.75, bac=(.0, -.04, -.07), bacr=(1, 0, -4), pet=(-4, 0, -4), tes=(-2, 0, 0), r=(-.80, -.58, .16, .97), rb=(-.3, .0, 1), l=(.80, -.58, .16, .97), lb=(.7, .0, -.7), **GO)], [], [], .75)
    m('ardore_fenice', .5, [P(.30, bac=(.0, .0, -.10), bacr=(3, 0, -10), pet=(6, 0, -14), r=(.10, -.90, -.20, .84), rb=(.4, -.2, .7), l=(.40, -.70, -.40, .88), lb=(.6, .1, -.8), **GO), P(.75, bac=(.0, -.03, .02), bacr=(-3, 0, -8), pet=(-10, 0, -8), tes=(-10, 0, 0), r=(-.20, -.20, .96, 1.0), rb=(-.6, .2, .6), rk=.7, l=(.62, -.52, -.40, .92), lb=(.6, .1, -.7), sr=(16, 0), tl=16, tr=20)], [], [], .75)
    m('fonte_vita', .5, [P(.30, bac=(.0, .0, -.18), bacr=(8, 0, -4), pet=(18, 0, -4), tes=(2, 0, 0), r=(-.22, -.68, -.66, .86), rb=(-.4, -.7, .3), l=(.22, -.70, -.66, .88), lb=(.8, .2, -.2), **GO), P(.75, bac=(.0, -.03, -.03), bacr=(-1, 0, -4), pet=(-6, 0, -4), tes=(-8, 0, 0), r=(-.38, -.80, .42, .90), rb=(-.5, -.2, .8), l=(.40, -.80, .46, .92), lb=(-.7, .0, -.5), sr=(8, 0), sl=(8, 0))], [], [], .75)
    m('ali_seta', .5, [P(.30, bac=(.0, -.02, -.12), bacr=(5, 0, -8), pet=(12, 0, -8), r=(.20, -.82, -.40, .84), rb=(.3, -.2, .8), l=(-.20, -.80, -.46, .84), lb=(.2, -.2, -.9), **GO), P(.75, bac=(.0, -.05, .04), bacr=(-3, 0, -2), pet=(-8, 0, -2), tes=(-4, 0, 0), r=(-.94, .20, .30, 1.0), rb=(-.3, .4, .7), rk=.8, l=(.94, .20, .30, 1.0), lb=(.3, .3, -.8), sr=(10, 0), sl=(10, 0), tl=34, tr=38)], [], [], .75)
def ritocca(M):
    pu_ritocca(M)
    for n, m in M.items():
        if n.startswith(('arresto', 'ferma_')):      # frenando le braccia si aprono e il ventaglio si posa per ultimo
            F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)
            pu.braccia(m, [T(0, md=(-.40, .06, -.36), lama=(-.62, .45, .40), ml=(.34, -.24, -.30), lamas=(.55, -.1, -.80)), T(.32, md=V_('md', -.16, -.02, .08), lama=(-.45, -.10, .85), ml=V_('ml', .14, .02, .06), lamas=(.6, .0, -.75)), T(.62, md=V_('md', -.05, -.02, .03), lama=norm(V(*F['lama']) + V(-.2, 0, .1)), ml=V_('ml', .05, -.02, .02), lamas=F['lamas']), T(1., md=F['md'], lama=F['lama'], ml=F['ml'], lamas=F['lamas'])], gor=F['gor'], gol=F['gol'])
        if hasattr(m, 'can'): m.can['pugno'] = ([0.], [V(.45)])
def tutte():
    for k in ('FERMO', 'GUARDIA', 'PF', 'PG', 'riposo', 'allerta', 'cammina', 'corre', 'colpi', 'ritocca', 'abilita'): setattr(pu, k, globals()[k])
    mv.SPOSTA = {}; return pu.tutte()
