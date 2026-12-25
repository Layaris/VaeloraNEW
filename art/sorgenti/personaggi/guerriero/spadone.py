"""Le mosse del Guerriero con lo spadone. Gambe, passi, tempi e istanti forti sono quelli di movimenti.py; qui cambia chi porta il ferro: due mani sull'elsa in ogni mossa,
lama appoggiata alla spalla quando si va in giro, colpi fatti di anche e di spalle con la lama che arriva dopo il corpo. Gli attacchi base sono scritti da capo, posa per posa.
Ogni attacco comincia dove finisce quello prima: il ferro non si ferma mai del tutto, cambia solo strada."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio, punta, urto
ELSA, LAMA = .165, 1.43          # distanza fra i pugni e lunghezza dal pugno destro alla punta (art/sorgenti/armi/spadone/ricetta.py)
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 1,75
RITMI = dict(attacco1=(.55, .40), attacco2=(.55, .40), attacco3=(.75, .40), attacco4=(.65, .40), attacco5=(.95, .45))
CODA = .55
SPALLA = dict(md=(-.250, -.275, -.190), lama=(-.05, .70, .71), gor=(-.75, .25, -.75), gol=(.55, .1, -.9))      # il dorso della lama sulla spalla destra, l'elsa davanti al petto
FERMO = dict(ml=(.10, -.40, -.35), bac=(-.060, .012, -.036), bacr=(-3, 5.0, -8), pet=(0, -4.0, -4), tes=(3, 1.5, 8), due=1, pugno=.8, **SPALLA)
GUARDIA = dict(ml=(.02, -.34, -.45), bac=(.0, .01, -.150), bacr=(8, 0, -30), pet=(14, 0, -40), tes=(4, 0, 0), md=(-.34, -.32, -.37), lama=(-.60, -.76, .27), gor=(-.8, .35, -.6), gol=(.7, .3, -.7), due=1, pugno=.8, tr=8)
PG = dict(l=(.23, -.34, -4), r=(-.31, .24, -50))
def dorso(alto=0.): return V(*SPALLA['md']), norm(V(*SPALLA['lama']))
def porta(f, giro=.55, alza=0.):
    """Camminata e corsa: il corpo è quello di sempre, le braccia tengono la lama sulla spalla. A ogni appoggio il ferro rimbalza un dito e ricade, un attimo dopo il corpo; le spalle girano meno, perché le mani sono legate insieme."""
    def g(p, u, t):
        f(p, u, t); k = urto(u - .09, .13, .18); a = 2 * math.pi * u; m, l = dorso(); p['pet'] = p['pet'] * V(1, 1, giro)
        p['md'] = m + V(.004 * math.cos(a), .006 * math.sin(2 * a), -.016 * k); p['lama'] = norm(l + V(.02 * math.sin(a), 0, alza - .045 * k)); p['gor'], p['gol'] = V(*SPALLA['gor']), V(*SPALLA['gol']); p['due'] = V(1); p['pugno'] = V(.85); p['sr'] = V(2.5 + 2 * k, 3); p['sl'] = V(-1.5 * k, 6)
        for c in ('ml', 'rollio'): p[c] = p[c] * 0
    return g
def riposo(p, u, t):
    """Fermo: respira sotto il peso. A metà lo solleva appena, lo rimette comodo sulla spalla e si guarda intorno."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.40, .50, u) * (1 - liscio(.56, .66, u))); g = float(liscio(.44, .58, u) * (1 - liscio(.72, .90, u))); c = float(liscio(.60, .645, u) * (1 - liscio(.66, .76, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) + .026 * f, .007 * math.sin(w + 1.1), .004 * s + .010 * f - .014 * c); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) - 3 * f, 1.0 * math.sin(w + .5) + 2 * f)
    p['pet'] = p['pet'] + V(-2.0 * s - 2.5 * f + 2.5 * c, -.6 * math.sin(w + .4) + 3 * f, 1.2 * math.sin(w + .9) + 3 * g); p['tes'] = p['tes'] + V(1.0 * e + 2.0 * c, .6 * math.sin(w + 2), 2.0 * math.sin(w + 2.2) + 16 * g)
    p['sr'] = p['sr'] + V(2.2 * e + 7 * f - 3 * c, 0); p['sl'] = p['sl'] + V(2.2 * e, 0); p['md'] = p['md'] + V(.0, .004 * e, .005 * e + .045 * f - .008 * c); p['lama'] = p['lama'] + V(.0, -.01 * s, .02 * s + .05 * f - .02 * c); p['pugno'] = p['pugno'] + .15 * f
def allerta(p, u, t):
    """Guardia: ginocchia molli, il peso del ferro tira giù la punta e lui la rialza; niente guizzi, è un'arma lenta."""
    w = 2 * math.pi * u; b = math.sin(2 * w); r = math.sin(2 * w - .8); q = math.sin(2 * w - 1.5); a = math.sin(w)
    p['bac'] = p['bac'] + V(.014 * math.sin(w + .6), .024 * a, -.010 + .012 * b); p['bacr'] = p['bacr'] + V(1.6 * a, 1.0 * math.sin(w + .6), 1.6 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(2.0 * r - 1.6 * a, .8 * math.sin(w + 1), 2.2 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.6 * r + 1.2 * a, .6 * math.sin(w + 2), -2.4 * math.sin(2 * w - .5))
    p['sr'] = p['sr'] + V(2.4 * r, 1.5 * a); p['sl'] = p['sl'] + V(2.4 * r, 1.5 * a); p['md'] = p['md'] + V(.008 * math.sin(w + 1.2), .012 * a, .014 * q); p['lama'] = p['lama'] + V(.04 * math.sin(w + .9), .0, .055 * math.sin(2 * w - 2.1))
def colpi(M):
    """I cinque colpi: spalla destra -> basso a sinistra, rovescio che torna a destra, spazzata bassa col passo lungo, montante sopra la spalla, e il colpo che spacca la terra.
    Il bacino gira per primo, le spalle lo seguono, le mani tirano l'elsa e la punta resta indietro fino all'ultimo: poi passa tutta insieme."""
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; fine = T(1 + CODA * .94 / d, **con(GUARDIA, sr=(0, 0), sl=(0, 0), terra=.06)); G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2]); a = 1 + .16 / d; b = 1 + .50 / d; q = (a + b) / 2
        # si rimette in guardia con due passi corti: prima il piede che ha più strada
        primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r'); piedi = dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]); piedi[primo].append(Passo(a, q + .03 / d, *G(primo), .06, .5)); piedi[dopo].append(Passo(q, b, *G(dopo), .05, .5))
        M[n] = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, fine], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=.8, insieme=True, da=(prima, 1.) if prima else None, guida=1.6, **k); M[n].morbido = .012; prima = M[n]
    AL = dict(gor=(-.9, .2, -.4), gol=(.9, -.1, -.5)); BA = dict(gor=(-.8, .2, -.6), gol=(.8, .2, -.6))
    # 1: solleva sopra la spalla destra, passo del destro, la lama cade in diagonale e finisce bassa oltre il fianco sinistro
    m('attacco1', [T(.17, bac=(-.05, .05, -.10), bacr=(4, -3, -48), pet=(-4, -8, -74), tes=(2, 0, -6), md=(-.32, .0, .16), lama=(-.16, .72, .66), sr=(12, -6), sl=(8, 10), **AL), T(.27, bac=(-.02, -.05, -.14), bacr=(10, 0, -18), pet=(8, -4, -46), md=(-.34, -.16, .20), lama=(-.34, .42, .80)),
        T(.34, bacr=(14, 2, 6), pet=(20, 0, -12), md=(-.20, -.52, .06), lama=(-.46, -.20, .86)), T(.40, bac=(.02, -.12, -.24), bacr=(16, 2, 18), pet=(30, 4, 10), tes=(4, 0, 4), md=(-.04, -.62, -.16), lama=(-.08, -.98, .10), sr=(2, 8), sl=(0, 0), **BA), T(.47, bacr=(17, 2, 26), pet=(36, 6, 28), md=(.12, -.52, -.36), lama=(.62, -.68, -.40)),
        T(.56, bac=(.04, -.10, -.30), bacr=(16, 2, 32), pet=(36, 8, 42), tes=(2, 0, 2), md=(.20, -.36, -.42), lama=(.93, -.16, -.32)), T(.74, bac=(.04, -.08, -.29), bacr=(14, 2, 34), pet=(32, 8, 48), md=(.21, -.30, -.42), lama=(.92, .22, -.32)), T(1, bac=(.05, -.02, -.27), bacr=(13, 1, 37), pet=(27, 8, 57), tes=(3, 0, 2), md=(.21, -.24, -.37), lama=(.84, .47, -.18))],
        [], [Passo(.08, .36, -.22, -.62, 4, .10, .8)], (.29, .55))
    # 2: rovescio: il bacino riparte verso destra, la lama striscia bassa dietro e poi attraversa a mezza altezza fino al fianco destro
    m('attacco2', [T(.15, bac=(.06, -.03, -.27), bacr=(14, 2, 36), pet=(28, 8, 60), tes=(4, 0, 4), md=(.22, -.20, -.36), lama=(.82, .50, -.22)), T(.26, bac=(.02, -.06, -.23), bacr=(12, 0, 4), pet=(22, 4, 34), md=(.20, -.36, -.30), lama=(.84, .50, -.16), sl=(4, -4), sr=(0, 10)),
        T(.33, bacr=(10, -2, -12), pet=(16, 0, 4), md=(.06, -.58, -.22), lama=(.90, -.40, -.06)), T(.40, bac=(-.02, -.10, -.22), bacr=(8, -2, -24), pet=(12, -4, -20), tes=(2, 0, -4), md=(-.16, -.62, -.16), lama=(.10, -.99, .06)), T(.47, bacr=(6, -2, -34), pet=(8, -6, -42), md=(-.36, -.50, -.12), lama=(-.76, -.62, .14)),
        T(.57, bac=(-.05, -.06, -.20), bacr=(5, -3, -42), pet=(4, -8, -60), tes=(0, 0, -6), md=(-.46, -.28, -.12), lama=(-.96, .10, .22), sr=(4, -8), sl=(4, 10)), T(.75, bac=(-.05, -.02, -.19), bacr=(5, -3, -46), pet=(4, -8, -68), md=(-.46, -.16, -.12), lama=(-.78, .56, .24)), T(1, bac=(-.05, .03, -.22), bacr=(8, -2, -51), pet=(13, -5, -81), tes=(3, 0, -9), md=(-.46, -.04, -.15), lama=(-.50, .86, .12))],
        [Passo(.10, .37, .22, -.72, 26, .08, .7)], [], (.28, .55), destro=False)
    # 3: carica dietro, passo lungo del destro, spazzata piena da destra a sinistra col corpo basso
    m('attacco3', [T(.14, bac=(-.05, .06, -.24), bacr=(10, -2, -54), pet=(18, -4, -90), tes=(6, 0, -12), md=(-.46, .06, -.16), lama=(-.36, .92, .10), sl=(6, 14)), T(.27, bac=(-.02, -.10, -.27), bacr=(14, 0, -26), pet=(20, 0, -62), tes=(6, 0, -8), md=(-.46, -.10, -.18), lama=(-.62, .74, .0)),
        T(.34, bac=(.0, -.20, -.32), bacr=(16, 2, 0), pet=(22, 2, -22), md=(-.38, -.44, -.22), lama=(-.92, -.02, -.10), sl=(0, 0), sr=(2, 10), **BA), T(.40, bac=(.02, -.24, -.36), bacr=(18, 2, 20), pet=(24, 4, 10), tes=(4, 0, 2), md=(-.12, -.64, -.24), lama=(-.20, -.97, -.08)), T(.45, bacr=(18, 2, 32), pet=(25, 6, 34), md=(.10, -.60, -.28), lama=(.66, -.74, -.08)),
        T(.54, bac=(.05, -.20, -.36), bacr=(16, 3, 44), pet=(24, 8, 60), tes=(4, 0, 6), md=(.28, -.40, -.30), lama=(.98, .10, -.10)), T(.72, bac=(.05, -.16, -.32), bacr=(14, 3, 48), pet=(20, 8, 72), md=(.30, -.26, -.30), lama=(.72, .68, -.12)), T(1, bac=(.06, -.07, -.32), bacr=(17, 2, 46), pet=(28, 7, 76), tes=(1, 0, 4), md=(.27, -.22, -.38), lama=(.66, .64, -.38))],
        [Passo(.42, .70, .24, -.62, 34, .05, .8)], [Passo(.06, .35, -.18, -1.28, 10, .13, .8)], (.30, .53))
    # 4: montante: si schiaccia, poi le gambe spingono e la lama sale da dietro a sinistra fin sopra la spalla destra
    m('attacco4', [T(.16, bac=(.06, -.04, -.36), bacr=(20, 2, 44), pet=(36, 8, 74), tes=(-4, 0, 4), md=(.24, -.24, -.42), lama=(.74, .48, -.42), sl=(0, -6)), T(.27, bac=(.03, -.12, -.30), bacr=(16, 0, 14), pet=(28, 4, 44), md=(.18, -.46, -.40), lama=(.82, .08, -.50)),
        T(.34, bac=(.0, -.14, -.20), bacr=(8, -2, -6), pet=(12, 0, 12), md=(.02, -.66, -.22), lama=(.62, -.76, -.14)), T(.40, bac=(-.02, -.14, -.10), bacr=(0, -3, -22), pet=(-4, -4, -14), tes=(-6, 0, -2), md=(-.16, -.62, .10), lama=(.06, -.86, .52), sr=(10, 6), sl=(8, 6)), T(.47, bacr=(-4, -3, -32), pet=(-12, -6, -36), md=(-.26, -.36, .34), lama=(-.40, -.36, .84), **AL),
        T(.57, bac=(-.04, -.10, -.05), bacr=(-6, -4, -40), pet=(-16, -8, -54), tes=(-8, 0, -4), md=(-.28, -.12, .38), lama=(-.44, .40, .80), sr=(16, 0), sl=(14, 8)), T(.76, bac=(-.04, -.06, -.07), bacr=(-3, -3, -42), pet=(-12, -8, -58), md=(-.28, -.04, .30), lama=(-.24, .80, .55)), T(1, bac=(-.03, .02, -.17), bacr=(6, -1, -32), pet=(2, -3, -45), tes=(2, 0, -2), md=(-.22, -.01, .25), lama=(-.12, .89, .44))],
        [Passo(.10, .37, .20, -.80, 16, .09, .7)], [], (.28, .55), destro=False)
    # 5: il più pesante: la lama scende dietro la schiena, balzo, tutto il corpo le cade addosso; la terra ferma il ferro, il corpo no
    m('attacco5', [T(.14, bac=(-.02, .06, -.22), bacr=(8, 0, -24), pet=(10, 0, -34), tes=(4, 0, 0), md=(-.16, .02, .28), lama=(-.10, .92, .36), sr=(12, 0), sl=(12, 4), **AL), T(.27, bac=(.0, -.02, .05), bacr=(-10, 0, -8), pet=(-24, 0, -10), tes=(-12, 0, 0), md=(-.06, -.06, .46), lama=(.0, .97, .24), sr=(18, 0), sl=(18, 0)),
        T(.34, bac=(.0, -.12, .04), bacr=(4, 0, -2), pet=(-10, 0, -4), md=(-.05, -.30, .46), lama=(.0, .52, .85)), T(.40, bac=(.0, -.20, -.14), bacr=(16, 0, 0), pet=(20, 0, 0), tes=(-2, 0, 0), md=(-.04, -.60, .16), lama=(.0, -.66, .75), sr=(4, 6), sl=(4, 6), **BA), T(.45, bac=(.0, -.24, -.38), bacr=(24, 0, 2), pet=(44, 0, 2), tes=(-8, 0, 0), md=(-.03, -.56, -.30), lama=(.02, -.97, -.22), terra=.03, sr=(-3, 4), sl=(-3, 4)),
        T(.51, bac=(.0, -.26, -.46), bacr=(26, 0, 2), pet=(54, 0, 4), tes=(4, 0, 0), md=(-.03, -.50, -.38), lama=(.03, -.97, -.24)), T(.60, bac=(.0, -.24, -.43), pet=(50, 0, 4), tes=(-14, 0, 0), md=(-.03, -.50, -.37)), T(.86, bac=(.0, -.22, -.40), bacr=(22, 0, 0), pet=(44, 0, 0), tes=(-16, 0, 0), md=(-.04, -.50, -.38), lama=(.03, -.97, -.20), terra=.03), T(1.08, bac=(.0, -.14, -.30), bacr=(14, 0, -14), pet=(26, 0, -20), tes=(-4, 0, 0), md=(-.10, -.40, -.40), lama=(.10, -.94, .14))],
        [Passo(.10, .415, .20, -1.32, 6, .20, .8)], [Passo(.17, .43, -.24, -.56, -26, .16, 1.)], (.35, .50))
    for n in RITMI: M[n].eventi.append((.36 if n != 'attacco5' else .43, 'passo'))
def tutte():
    """Tutte le mosse del Guerriero rifatte per lo spadone, con gli stessi nomi."""
    passo, corsa = mv.passo, mv.corsa          # si cambia il modulo una volta per tutte: camminata e corsa sui pendii lo rileggono mentre si calcolano
    for k in ('FERMO', 'GUARDIA', 'PG', 'riposo', 'allerta'): setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: porta(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, largo=0., **k: porta(lambda *a: corsa(*a, **k), .62)(p, u, t); M = {m.nome: m for m in mv.tutte()}; colpi(M)
    for n, m in M.items():
        if not isinstance(m, (mv.Registrata, mv.Ciclo)): m.can['due'] = ([0.], [V(1)])
    ritocca(M); return list(M.values())
def braccia(m, pose, **resto):
    """Riscrive solo braccia e lama di una mossa: il corpo resta quello. md e lama nel mondo, come in ogni posa."""
    g = {}
    for t, d in pose:
        for k, v in d.items(): g.setdefault(k, []).append((t * m.durata, np.atleast_1d(np.array(v, float))))
    for k, L in g.items():
        R = [eul(m._v('pet', np.array([t]))[0]) for t, _ in L]; m.can[k] = ([t for t, _ in L], [(norm(v) if k == 'lama' else v) @ r if k in ('md', 'ml', 'lama') else v for (t, v), r in zip(L, R)])
    for k, v in resto.items(): m.can[k] = ([0.], [np.atleast_1d(np.array(v, float))])
def ritocca(M):
    # frenate: la lama resta sulla spalla e il peso la fa rimbalzare; se finisce in guardia passa sopra la spalla e scende davanti
    for n, m in M.items():
        if not n.startswith(('arresto', 'ferma')): continue
        S = {k: v for k, v in SPALLA.items()}; Rp = lambda t: eul(m._v('pet', np.array([t * m.durata]))[0]); a, b = V(*S['md']), norm(V(*S['lama']))
        def sp(t, dz=0., dl=0.): R = Rp(t); return T(t, md=tuple(R @ (a + V(0, 0, dz))), lama=tuple(R @ norm(b + V(0, 0, dl))))
        if n.endswith('g'): G = GUARDIA; braccia(m, [sp(0), sp(.22, .02), T(.42, md=(-.22, -.36, .06), lama=(-.12, .10, .99)), T(.62, md=(-.25, -.44, -.22), lama=(-.16, -.66, .73)), T(.80, md=(-.27, -.34, -.40), lama=(-.20, -.86, .46)), T(1.0, md=G['md'], lama=G['lama'])], due=1, gor=(-.8, .35, -.6), gol=(.7, .3, -.7))
        else: braccia(m, [sp(0), sp(.30, .012, .03), sp(.46, -.022, -.05), sp(.66, .008, .015), sp(.9)], due=1, gor=S['gor'], gol=S['gol'])
    for n, su in (('caduta', [(0, 1), (.10, 1), (.20, 0), (.80, 0), (.95, 1)]), ('morte', [(0, 1), (.20, 1), (.36, 0)])): m = M[n]; m.mie['due'] = ([t * m.durata for t, _ in su], [V(v) for _, v in su])      # a terra la mano sinistra lascia l'elsa per parare il suolo
    # ---- abilità e reazioni: stessa mossa, ma le mani non si aprono mai. Dove il disegno di prima allargava le braccia, qui parla la lama: alta sul ruggito, dritta come una statua, col pomolo che batte la terra
    G = lambda t: T(t, md=GUARDIA['md'], lama=GUARDIA['lama'], gor=GUARDIA['gor'], gol=GUARDIA['gol']); q = lambda t, a, b, **k: T(t, md=a, lama=b, **k); SU = dict(gor=(-.95, .1, -.3), gol=(.95, .0, -.3)); GIU = dict(gor=(-.8, .35, -.6), gol=(.7, .3, -.7))
    braccia(M['schivata'], [G(0), q(.10, (-.32, -.30, -.34), (-.52, -.62, .52)), q(.26, (-.34, -.22, -.36), (-.90, -.16, .32)), q(.62, (-.34, -.20, -.36), (-.90, .0, .34)), q(1.0, (-.32, -.28, -.36), (-.58, -.58, .54)), G(1.75)])
    braccia(M['salto'], [G(0), q(.12, (-.26, -.38, -.24), (-.30, -.44, .82)), q(.34, (-.24, -.28, .0), (-.28, .28, .90), **SU), q(.68, (-.24, -.26, .04), (-.26, .34, .88), **SU), q(.82, (-.26, -.44, -.24), (-.22, -.62, .72)), q(1.0, (-.27, -.36, -.38), (-.20, -.84, .46), **GIU), G(1.33)])
    braccia(M['carica_leone'], [G(0), q(.14, (-.38, -.14, -.30), (-.80, .46, .20)), q(.24, (-.40, -.04, -.28), (-.55, .80, .12)), q(.66, (-.40, -.02, -.26), (-.50, .84, .14)), q(.735, (-.44, -.10, -.22), (-.72, .66, .10)), q(.78, (-.46, -.36, -.14), (-.96, -.10, .12)), q(.82, (-.30, -.58, -.08), (-.62, -.76, .10)), q(.86, (-.08, -.64, -.05), (-.06, -.99, .07)), q(.93, (-.05, -.66, -.04), (.0, -.99, .05)), q(1.28, (-.05, -.65, -.05), (.0, -.99, .06)), q(1.48, (-.20, -.48, -.24), (-.12, -.84, .48)), G(1.74)])
    braccia(M['fendente_sole'], [G(0), q(.12, (-.32, -.16, -.34), (-.80, .45, .20)), q(.20, (-.32, -.12, -.10), (-.45, .72, .50)), q(.27, (-.16, -.22, .30), (-.16, .55, .82), **SU), q(.33, (-.07, -.18, .46), (-.03, .66, .75), **SU), q(.39, (-.05, -.06, .50), (.0, .93, .36), **SU), q(.43, (-.05, -.08, .50), (.0, .92, .40), **SU), q(.468, (-.05, -.36, .46), (.0, .22, .97), **SU), q(.497, (-.05, -.62, .10), (.0, -.82, .56), **GIU), q(.522, (-.04, -.58, -.32), (.02, -.96, -.26)), q(.56, (-.04, -.54, -.42), (.02, -.96, -.26)), q(.82, (-.04, -.54, -.42), (.02, -.96, -.25)), q(1.05, (-.18, -.42, -.38), (-.06, -.90, .32)), G(1.38), T(0, terra=.06), T(.46, terra=.06), T(.52, terra=.0), T(.85, terra=.0), T(1.0, terra=.06)])
    braccia(M['furia'], [G(0), q(.17, (-.30, -.26, -.42), (-.72, -.60, .10)), q(.243, (-.30, -.26, -.30), (-.70, -.50, .40)), q(.30, (-.28, -.30, -.40), (-.70, -.60, .25)), q(.357, (-.28, -.28, -.20), (-.62, -.40, .62)), q(.415, (-.26, -.34, -.34), (-.62, -.52, .52)), q(.471, (-.26, -.30, -.06), (-.48, -.24, .82)), q(.53, (-.24, -.40, -.22), (-.40, -.40, .80)), q(.585, (-.12, -.22, .42), (-.12, .10, .98), **SU), q(.80, (-.12, -.20, .43), (-.12, .14, .98), **SU), q(1.0, (-.25, -.34, -.04), (-.24, -.20, .95)), G(1.20)])
    braccia(M['colpo_spaccaguardia'], [G(0), q(.07, (-.36, -.18, -.34), (-.76, .20, .45)), q(.135, (-.40, -.04, -.32), (-.62, .74, .10)), q(.225, (-.40, .0, -.34), (-.56, .80, .0)), q(.262, (-.44, -.22, -.36), (-.90, .30, -.22)), q(.288, (-.32, -.50, -.36), (-.74, -.60, -.26)), q(.315, (-.08, -.66, -.26), (-.04, -.99, .0)), q(.37, (.06, -.62, -.08), (.22, -.84, .48)), q(.44, (.08, -.58, -.02), (.26, -.74, .62)), q(.92, (.07, -.58, -.04), (.24, -.76, .60)), q(1.14, (-.12, -.46, -.24), (.04, -.80, .60)), G(1.54)])
    braccia(M['urlo_guerra'], [G(0), q(.12, (-.20, -.40, -.26), (-.20, -.62, .76)), q(.20, (-.18, -.38, -.30), (-.22, -.56, .80)), q(.255, (-.24, -.36, -.36), (-.50, -.68, .52)), q(.31, (-.30, -.24, -.42), (-.80, -.56, -.06)), q(.38, (-.32, -.20, -.43), (-.86, -.46, -.10)), q(.56, (-.32, -.20, -.43), (-.86, -.46, -.09)), q(.68, (-.34, -.30, -.30), (-.72, -.50, .46)), q(.92, (-.34, -.30, -.30), (-.70, -.52, .47)), G(1.34)])
    braccia(M['pestone_sismico'], [G(0), q(.11, (-.24, -.34, -.18), (-.22, -.30, .92)), q(.22, (-.16, -.30, .22), (-.14, -.02, .99), **SU), q(.33, (-.12, -.22, .42), (-.10, .14, .98), **SU), q(.385, (-.08, -.46, .06), (-.08, -.10, .99)), q(.421, (-.04, -.48, -.46), (-.06, -.14, .98), **GIU), q(.47, (-.04, -.44, -.55), (-.05, -.12, .99)), q(.94, (-.04, -.44, -.54), (-.05, -.12, .99)), q(1.18, (-.20, -.36, -.30), (-.18, -.50, .84)), G(1.54)])
    braccia(M['lama_ardente'], [G(0), q(.12, (-.18, -.42, -.32), (-.12, -.72, .68)), q(.22, (-.10, -.46, .06), (-.04, -.36, .93)), q(.33, (-.05, -.24, .44), (.0, .04, 1), **SU), q(.46, (-.05, -.22, .46), (.0, .06, 1), **SU), q(.505, (-.16, -.44, .26), (-.32, -.40, .86)), q(.55, (-.32, -.46, -.12), (-.78, -.52, .34), **GIU), q(.61, (-.36, -.26, -.36), (-.95, -.18, -.14)), q(.84, (-.36, -.25, -.36), (-.95, -.14, -.12)), G(1.28)])
    braccia(M['pelle_bronzo'], [G(0), q(.11, (-.26, -.36, -.26), (-.26, -.46, .85)), q(.215, (-.08, -.36, .24), (-.03, -.10, .99)), q(.30, (-.05, -.34, .26), (.0, -.05, 1)), q(.38, (-.05, -.38, -.06), (.0, -.12, .99)), q(.415, (-.05, -.38, -.18), (.0, -.18, .98)), q(.465, (-.05, -.40, -.30), (.0, -.14, .99)), q(.52, (-.04, -.40, -.42), (.0, -.05, 1)), q(.80, (-.04, -.40, -.42), (.0, -.05, 1)), G(1.28)])
    braccia(M['spirito_indomito'], [G(0), q(.09, (-.22, -.46, -.26), (-.04, -.90, .36)), q(.20, (-.12, -.52, -.30), (.04, -.91, -.40)), q(.285, (-.12, -.50, -.24), (.04, -.91, -.40)), q(.41, (-.12, -.52, -.36), (.04, -.91, -.40)), q(.525, (-.12, -.51, -.30), (.04, -.91, -.40)), q(.585, (-.12, -.54, -.30), (.0, -.95, -.28)), q(.625, (-.14, -.58, .02), (-.04, -.90, .42)), q(.665, (-.13, -.36, .38), (-.06, -.22, .97), **SU), q(.71, (-.11, -.22, .45), (-.04, .06, 1), **SU), q(.90, (-.11, -.21, .45), (-.05, .06, 1), **SU), q(1.05, (-.22, -.36, .06), (-.18, -.24, .95)), G(1.24), T(0, terra=.06), T(.10, terra=.06), T(.20, terra=.02), T(.55, terra=.02), T(.62, terra=.06)])
    braccia(M['affondo_ruggente'], [G(0), q(.15, (-.34, -.06, .10), (-.42, .55, .72)), q(.25, (-.36, -.18, .18), (-.42, .32, .85)), q(.31, (-.24, -.52, .06), (-.54, -.34, .77)), q(.35, (-.04, -.64, -.16), (-.05, -.99, .08)), q(.40, (.14, -.52, -.36), (.70, -.60, -.38)), q(.50, (.21, -.36, -.40), (.95, .0, -.32)), q(.60, (.20, -.40, -.37), (.93, -.08, -.36)), q(.66, (.04, -.62, -.24), (.70, -.70, -.16)), q(.70, (-.16, -.64, -.04), (.02, -.96, .28)), q(.76, (-.32, -.38, .20), (-.64, -.28, .72)), q(.86, (-.35, -.24, .22), (-.58, .24, .78)), q(1.08, (-.33, -.26, .06), (-.46, .04, .89)), G(1.38)])
    braccia(M['colpito_forte'], [G(0), q(.12, (-.40, -.14, -.28), (-.66, -.38, .50)), q(.27, (-.40, -.10, -.40), (-.82, -.36, .10)), q(.50, (-.37, -.16, -.46), (-.74, -.52, .0)), q(.76, (-.32, -.30, -.46), (-.48, -.80, .10)), q(1.02, (-.28, -.32, -.42), (-.28, -.84, .40)), G(1.76)])
