"""Le mosse del Guerriero con lo spadone. Gambe, passi, tempi e istanti forti sono quelli di movimenti.py; qui cambia chi porta il ferro: due mani sull'elsa in ogni mossa,
lama appoggiata alla spalla quando si va in giro, colpi fatti di anche e di spalle con la lama che arriva dopo il corpo. Gli attacchi base sono scritti da capo, posa per posa.
Ogni attacco comincia dove finisce quello prima: il ferro non si ferma mai del tutto, cambia solo strada."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio, punta, urto
ELSA, LAMA = .195, 1.405          # distanza fra i pugni e lunghezza dal pugno destro alla punta (art/sorgenti/armi/spadone/ricetta.py)
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 1,75
RITMI = dict(attacco1=(.55, .40), attacco2=(.55, .40), attacco3=(.75, .40), attacco4=(.65, .40), attacco5=(.95, .45))
CODA = .55
SPALLA = dict(md=(-.250, -.279, -.190), lama=(-.36, .66, .66), gor=(-.75, .25, -.75), gol=(.55, .1, -.9))      # il dorso della lama sulla spalla destra, l'elsa davanti al petto
FERMO = dict(ml=(.10, -.40, -.35), bac=(-.060, .012, -.036), bacr=(-3, 5.0, -8), pet=(0, -4.0, -4), tes=(3, 1.5, 8), due=1, pugno=.8, **SPALLA)
GUARDIA = dict(ml=(-.23, -.41, -.45), bac=(-.098, .04, -.165), bacr=(5, -3, -3), pet=(7, -2, 9), tes=(5, 2, -5), md=(-.283, -.37, -.27), lama=(-.30, .22, .92), gor=(-.10, .40, -1), gol=(1, .10, -.10), sr=(-5, -7), sl=(-2, 8), due=1, pugno=1, tr=8)      # lama alta accanto alla spalla destra, gomito destro giù vicino al fianco, spalla destra un poco avanti: da dietro le due braccia si vedono uguali (misurate nel gioco, docs/26)
PG = dict(l=(.24, -.375, -4), r=(-.335, .28, -52))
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
    """Guardia: ginocchia molli, il peso del ferro tira indietro la punta e lui la raddrizza; niente guizzi, è un'arma lenta."""
    w = 2 * math.pi * u; b = math.sin(2 * w); r = math.sin(2 * w - .8); q = math.sin(2 * w - 1.5); a = math.sin(w)
    p['bac'] = p['bac'] + V(.014 * math.sin(w + .6), .024 * a, -.010 + .012 * b); p['bacr'] = p['bacr'] + V(1.6 * a, 1.0 * math.sin(w + .6), 1.6 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(2.0 * r - 1.6 * a, .8 * math.sin(w + 1), 2.2 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.6 * r + 1.2 * a, .6 * math.sin(w + 2), -2.4 * math.sin(2 * w - .5))
    p['sr'] = p['sr'] + V(2.4 * r, 1.5 * a); p['sl'] = p['sl'] + V(2.4 * r, 1.5 * a); p['md'] = p['md'] + V(.008 * math.sin(w + 1.2), .010 * a, .014 * q); p['lama'] = p['lama'] + V(.035 * math.sin(w + .9), .060 * math.sin(2 * w - 2.1), .0)
def colpi(M):
    """I cinque colpi: spalla destra -> basso a sinistra, rovescio che torna a destra, spazzata bassa col passo lungo, montante sopra la spalla, e il colpo che spacca la terra.
    Il bacino gira per primo, le spalle lo seguono, le mani tirano l'elsa e la punta resta indietro fino all'ultimo: poi passa tutta insieme."""
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, **k):
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; coda = k.pop('coda', CODA); tardi = k.pop('tardi', 0.); mezzo = k.pop('mezzo', []); fine = T(1 + coda * .94 / d, **con(GUARDIA, terra=.06)); G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2]); a = 1 + (.16 + tardi) / d; b = 1 + (.50 + tardi) / d; q = (a + b) / 2
        # si rimette in guardia con due passi corti: prima il piede che ha più strada
        primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r'); piedi = dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]); piedi[primo].append(Passo(a, q + .03 / d, *G(primo), .06, .5)); piedi[dopo].append(Passo(q, b, *G(dopo), .05, .5))
        pose = gomiti([T(0, **{x: next(v[x] for _, v in reversed(prima.vie) if x in v) if prima else GUARDIA[x] for x in LAVORO}), *pose, fine])[1:-1]
        M[n] = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, *mezzo, fine], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=.8, insieme=True, da=(prima, 1.) if prima else None, guida=1.6, **k); M[n].morbido = .012; M[n].vie = pose; prima = M[n]
    AL = dict(gor=(-.9, .2, -.4), gol=(.9, -.1, -.5)); BA = dict(gor=(-.8, .2, -.6), gol=(.8, .2, -.6))
    # 1: solleva sopra la spalla destra, passo del destro, la lama cade in diagonale e finisce bassa oltre il fianco sinistro
    m('attacco1', [T(.19, bac=(-.05, .05, -.10), bacr=(4, -3, -48), pet=(-4, -8, -74), tes=(2, 0, -6), md=(-.31, -.05, .12), lama=(-.18, .66, .73), sr=(12, -6), sl=(8, 10), **AL), T(.27, bac=(-.02, -.05, -.14), bacr=(10, 0, -18), pet=(8, -4, -46), md=(-.34, -.16, .20), lama=(-.34, .42, .80)),
        T(.34, bacr=(14, 2, 6), pet=(20, 0, -12), md=(-.20, -.52, .06), lama=(-.46, -.20, .86)), T(.40, bac=(.02, -.12, -.24), bacr=(16, 2, 18), pet=(30, 4, 10), tes=(4, 0, 4), md=(-.04, -.62, -.16), lama=(-.08, -.98, .10), sr=(2, 8), sl=(0, 0), **BA), T(.47, bacr=(17, 2, 26), pet=(36, 6, 28), md=(.12, -.52, -.36), lama=(.62, -.68, -.40)),
        T(.55, md=(.20, -.36, -.43), lama=(.93, -.16, -.32)), T(.60, bac=(.04, -.10, -.32), bacr=(17, 2, 33), pet=(40, 8, 44), tes=(1, 0, 2)), T(.64, md=(.23, -.29, -.46), lama=(.90, .16, -.40)), T(.70, bac=(.045, -.08, -.335), bacr=(16, 2, 36), pet=(39, 9, 52)),
        T(.75, md=(.22, -.29, -.38), lama=(.91, .22, -.17)), T(.83, bac=(.065, -.05, -.255), bacr=(11, 4, 38), pet=(24, 10, 56), tes=(5, 0, 2), sr=(7, 2), sl=(6, 4)), T(.88, md=(.22, -.25, -.40), lama=(.84, .40, -.34)), T(1, bac=(.05, -.03, -.315), bacr=(15, 1, 36), pet=(33, 7, 54), tes=(1, 0, 2), sr=(-2, 5), sl=(-3, 2), md=(.21, -.24, -.37), lama=(.82, .50, -.22))],
        [], [Passo(.08, .36, -.22, -.62, 4, .10, .8)], (.29, .55), mezzo=[T(1.50, md=(-.02, -.42, -.24), lama=(.26, -.26, .93))])      # tornando in guardia il ferro passa davanti al viso, non accanto alla testa
    # 2: rovescio: il bacino riparte verso destra, la lama striscia bassa dietro e poi attraversa a mezza altezza fino al fianco destro
    m('attacco2', [T(.15, bac=(.06, -.03, -.27), bacr=(14, 2, 36), pet=(28, 8, 60), tes=(4, 0, 4), md=(.22, -.20, -.36), lama=(.82, .50, -.22)), T(.26, bac=(.02, -.06, -.34), bacr=(12, 0, 4), pet=(22, 4, 34), md=(.20, -.36, -.30), lama=(.84, .50, -.16), sl=(4, -4), sr=(0, 10)),
        T(.33, bacr=(10, -2, -12), pet=(16, 0, 4), md=(.06, -.58, -.22), lama=(.90, -.40, -.06)), T(.40, bac=(-.02, -.12, -.37), bacr=(13, -2, -24), pet=(21, -4, -20), tes=(2, 0, -4), md=(-.16, -.62, -.16), lama=(.10, -.99, .06)), T(.47, bacr=(12, -2, -34), pet=(18, -6, -42), md=(-.36, -.50, -.12), lama=(-.76, -.62, .14)),
        T(.55, md=(-.46, -.30, -.11), lama=(-.96, .06, .24), sr=(4, -8), sl=(4, 10)), T(.60, bac=(-.05, -.08, -.35), bacr=(11, -3, -43), pet=(14, -8, -62), tes=(0, 0, -6)), T(.65, md=(-.47, -.16, -.08), lama=(-.76, .58, .28)), T(.71, bac=(-.06, -.05, -.325), bacr=(10, -4, -49), pet=(12, -10, -76)),
        T(.77, md=(-.46, -.17, -.17), lama=(-.86, .50, .04)), T(.84, bac=(-.05, -.02, -.36), bacr=(13, -2, -46), pet=(22, -6, -72), tes=(1, 0, -8), sr=(-2, -4), sl=(-2, 6)), T(.90, md=(-.46, -.08, -.13), lama=(-.62, .76, .20)), T(1, bac=(-.05, .01, -.32), bacr=(11, -2, -50), pet=(13, -5, -81), tes=(3, 0, -9), md=(-.46, -.04, -.15), lama=(-.50, .86, .12))],
        [Passo(.10, .37, .22, -.72, 26, .08, .7)], [], (.28, .55), destro=False)
    # 3: carica dietro, passo lungo del destro, spazzata piena da destra a sinistra col corpo basso
    m('attacco3', [T(.14, bac=(-.05, .06, -.24), bacr=(10, -2, -54), pet=(18, -4, -90), tes=(6, 0, -12), md=(-.46, .06, -.16), lama=(-.36, .92, .10), sl=(6, 14)), T(.27, bac=(-.02, -.10, -.27), bacr=(14, 0, -26), pet=(20, 0, -62), tes=(6, 0, -8), md=(-.46, -.10, -.18), lama=(-.62, .74, .0)),
        T(.34, bac=(.0, -.20, -.34), bacr=(17, 2, 0), pet=(27, 2, -22), md=(-.38, -.44, -.28), lama=(-.92, -.08, -.02), sl=(0, 0), sr=(2, 10), **BA), T(.40, bac=(.02, -.24, -.42), bacr=(20, 2, 20), pet=(34, 4, 10), tes=(-2, 0, 2), md=(-.12, -.62, -.38), lama=(-.20, -.96, -.22), terra=.09), T(.45, bacr=(20, 2, 32), pet=(36, 6, 34), md=(.10, -.58, -.42), lama=(.66, -.71, -.25)),
        T(.53, md=(.28, -.40, -.42), lama=(.98, .08, -.22)), T(.57, bac=(.05, -.20, -.43), bacr=(20, 3, 45), pet=(36, 8, 60), tes=(0, 0, 6)), T(.62, md=(.31, -.29, -.42), lama=(.80, .56, -.30)), T(.68, bac=(.055, -.17, -.40), bacr=(19, 3, 50), pet=(33, 8, 74)),
        T(.73, md=(.30, -.28, -.32), lama=(.84, .54, -.06)), T(.81, bac=(.075, -.13, -.30), bacr=(13, 5, 48), pet=(19, 11, 74), tes=(4, 0, 5), sr=(7, 6), sl=(6, 2)), T(.88, md=(.28, -.23, -.37), lama=(.72, .60, -.36), terra=.06), T(1, bac=(.055, -.08, -.365), bacr=(19, 1, 44), pet=(32, 6, 73), tes=(0, 0, 4), sr=(-2, 9), sl=(-3, 0), md=(.27, -.22, -.38), lama=(.66, .66, -.34))],
        [Passo(.42, .70, .24, -.62, 34, .05, .8)], [Passo(.06, .35, -.18, -1.28, 10, .13, .8)], (.30, .53))
    # 4: montante: si schiaccia, poi le gambe spingono e la lama sale da dietro a sinistra fin sopra la spalla destra
    m('attacco4', [T(.16, bac=(.06, -.04, -.36), bacr=(20, 2, 44), pet=(36, 8, 74), tes=(-4, 0, 4), md=(.24, -.24, -.42), lama=(.70, .53, -.42), sl=(0, -6)), T(.27, bac=(.03, -.12, -.39), bacr=(16, 0, 14), pet=(28, 4, 44), md=(.18, -.46, -.40), lama=(.82, .08, -.50)),
        T(.34, bac=(.0, -.15, -.36), bacr=(12, -2, -6), pet=(17, 0, 12), md=(.02, -.66, -.22), lama=(.62, -.76, -.14)), T(.40, bac=(-.02, -.15, -.29), bacr=(5, -3, -22), pet=(2, -4, -14), tes=(-6, 0, -2), md=(-.16, -.62, .10), lama=(.06, -.86, .52), sr=(10, 6), sl=(8, 6)), T(.47, bacr=(-4, -3, -32), pet=(-12, -6, -36), md=(-.26, -.36, .34), lama=(-.40, -.36, .84), **AL),
        T(.55, md=(-.28, -.14, .39), lama=(-.44, .34, .83), sr=(16, 0), sl=(14, 8)), T(.60, bac=(-.045, -.11, -.18), bacr=(-3, -5, -41), pet=(-14, -9, -56), tes=(-8, 0, -4)), T(.65, md=(-.29, -.02, .33), lama=(-.34, .82, .46)), T(.71, bac=(-.05, -.08, -.15), bacr=(-5, -5, -45), pet=(-18, -10, -63)),
        T(.77, md=(-.28, -.07, .31), lama=(-.32, .60, .74)), T(.84, bac=(-.045, -.04, -.27), bacr=(5, -1, -37), pet=(1, -3, -51), tes=(-1, 0, -3), sr=(8, 2), sl=(6, 6)), T(.90, md=(-.25, -.01, .28), lama=(-.18, .86, .46)), T(1, bac=(-.03, .0, -.225), bacr=(4, -2, -34), pet=(-3, -5, -47), tes=(1, 0, -2), sr=(14, 2), sl=(12, 6), md=(-.22, -.01, .25), lama=(-.12, .89, .44))],
        [Passo(.10, .37, .20, -.80, 16, .09, .7)], [], (.28, .55), destro=False)
    # 5: il più pesante: la lama scende dietro la schiena, balzo, tutto il corpo le cade addosso; la terra ferma il ferro, il corpo no
    # la lama cade ventiquattro gradi a destra: dalla visuale di gioco non resta nascosta dietro il corpo
    m('attacco5', [T(.14, bac=(-.02, .06, -.22), bacr=(8, 0, -24), pet=(10, 0, -34), tes=(4, 0, 0), md=(-.16, .02, .28), lama=(-.10, .92, .36), sr=(12, 0), sl=(12, 4), **AL), T(.27, bac=(.0, -.02, .05), bacr=(-10, 0, -8), pet=(-24, 0, -10), tes=(-12, 0, 0), md=(-.06, -.06, .46), lama=(.0, .97, .24), sr=(18, 0), sl=(18, 0)),
        T(.34, bac=(.0, -.12, .04), bacr=(4, 0, -2), pet=(-10, 0, -4), md=(-0.13, -0.28, 0.46), lama=(0.21, 0.48, 0.85)), T(.40, bac=(.0, -.20, -.14), bacr=(16, 0, 0), pet=(20, 0, 0), tes=(-2, 0, 0), md=(-0.19, -0.57, 0.16), lama=(-0.27, -0.60, 0.75), sr=(4, 6), sl=(4, 6), **BA), T(.45, bac=(.0, -.24, -.36), bacr=(24, 0, 2), pet=(42, 0, 2), tes=(-8, 0, 0), md=(-0.17, -0.51, -0.26), lama=(-0.35, -0.83, -0.43), terra=-.12, sr=(-3, 4), sl=(-3, 4)),
        T(.50, bac=(.0, -.26, -.47), bacr=(27, 0, 2), pet=(56, 0, 4), tes=(4, 0, 0), md=(-0.16, -0.47, -0.36), lama=(-0.34, -0.84, -0.40), terra=-.17), T(.56, md=(-0.16, -0.48, -0.29), lama=(-0.33, -0.83, -0.45), terra=-.13), T(.61, bac=(.0, -.24, -.40), pet=(47, 0, 4), tes=(-10, 0, 0)), T(.67, md=(-0.16, -0.47, -0.35), lama=(-0.34, -0.84, -0.40), terra=-.16), T(.73, bac=(.0, -.23, -.45), bacr=(25, 0, 0), pet=(52, 0, 1), tes=(-18, 0, 0)),
        T(.86, bac=(.0, -.20, -.39), bacr=(22, 0, 0), pet=(43, 0, 0), tes=(-14, 0, 0), md=(-0.16, -0.45, -0.34), lama=(-0.35, -0.85, -0.38), terra=-.13), T(1.02, bac=(.0, -.21, -.425), bacr=(24, 0, 0), pet=(47, 0, 0), tes=(-20, 0, 0), md=(-0.16, -0.45, -0.35), lama=(-0.35, -0.85, -0.39), terra=-.15, sr=(4, 6), sl=(4, 6)), T(1.22, bac=(.0, -.19, -.40), bacr=(22, 0, 0), pet=(43, 0, -2), tes=(-18, 0, 0), md=(-0.17, -0.44, -0.34), lama=(-0.36, -0.85, -0.38), terra=-.12, sr=(-2, 5), sl=(-2, 5)), T(1.38, terra=-.02), T(1.60, bac=(.0, -.12, -.29), bacr=(13, 0, -14), pet=(24, 0, -20), tes=(-6, 0, 0), md=(-.15, -.35, -.33), lama=(-.04, -.90, .42), terra=.06, sr=(0, 0), sl=(0, 0))],
        [Passo(.10, .415, .20, -1.32, 6, .20, .8)], [Passo(.17, .43, -.24, -.56, -26, .16, 1.)], (.35, .50), coda=.98, tardi=.42)
    for n in RITMI: M[n].eventi.append((.36 if n != 'attacco5' else .43, 'passo'))
def tutte():
    """Tutte le mosse del Guerriero rifatte per lo spadone, con gli stessi nomi."""
    import presa_vera; presa_vera.Presa.CHIUDE = (4., 26., 60.); passo, corsa = mv.passo, mv.corsa          # si cambia il modulo una volta per tutte: camminata e corsa sui pendii lo rileggono mentre si calcolano
    for k in ('FERMO', 'GUARDIA', 'PG', 'riposo', 'allerta'): setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: porta(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, largo=0., **k: porta(lambda *a: corsa(*a, **k), .62)(p, u, t); M = {m.nome: m for m in mv.tutte()}; colpi(M)
    for n, m in M.items():
        if not isinstance(m, (mv.Registrata, mv.Ciclo)): m.can['due'] = ([0.], [V(1)])
    ritocca(M); return list(M.values())
LAVORO = dict(gor=V(-.62, .35, -.70), gol=V(.80, -.05, -.60))      # gomiti mentre la lama lavora: in guardia stanno più stretti, ma appena parte (e finché non torna) il gomito destro ha bisogno di spazio
def gomiti(pose):
    """La guardia stringe i gomiti solo ai due capi della mossa: la prima e l'ultima posa di lavoro li tengono dove servono al ferro."""
    pose = [(t, dict(d)) for t, d in pose]; nuovi = {}
    for k in LAVORO:
        L = [(t, LAVORO[k] if i == len(pose) - 1 or (i == 0 and d[k] is GUARDIA[k]) else np.array(d[k], float)) for i, (t, d) in enumerate(pose) if k in d]
        for i in (1, len(pose) - 2):
            if len(pose) > 3 and k not in pose[i][1]: nuovi[i, k] = [float(np.interp(pose[i][0], [t for t, _ in L], [v[j] for _, v in L])) for j in range(3)]
    for (i, k), v in nuovi.items(): pose[i][1][k] = tuple(v)
    return pose
def braccia(m, pose, **resto):
    """Riscrive solo braccia e lama di una mossa: il corpo resta quello. md e lama nel mondo, come in ogni posa."""
    g = {}
    if 'gor' not in resto and 'gor' in pose[0][1] and 'gor' in pose[-1][1]: pose = gomiti(pose)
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
        if n.endswith('g'): G = GUARDIA; braccia(m, [sp(0), sp(.22, .02, .06), T(.46, md=(-.32, -.17, -.06), lama=(-.20, .34, .92)), T(.64, md=(-.31, -.35, -.30), lama=(-.32, .28, .90)), T(.82, md=(-.288, -.37, -.24), lama=(-.29, .16, .94)), T(1.0, md=G['md'], lama=G['lama'])], due=1, gor=G['gor'], gol=G['gol'])
        else: braccia(m, [sp(0), sp(.30, .012, .03), sp(.46, -.022, -.05), sp(.66, .008, .015), sp(.9)], due=1, gor=S['gor'], gol=S['gol'])
    for n, su in (('caduta', [(0, 1), (.10, 1), (.20, 0), (.80, 0), (.95, 1)]), ('morte', [(0, 1), (.20, 1), (.36, 0)])): m = M[n]; m.mie['due'] = ([t * m.durata for t, _ in su], [V(v) for _, v in su])      # a terra la mano sinistra lascia l'elsa per parare il suolo
    M['caduta'].sopra['lama'][0][0] = .13 * M['caduta'].durata      # la lama lunga si scosta prima dalla testa
    # ---- abilità e reazioni: stessa mossa, ma le mani non si aprono mai. Dove il disegno di prima allargava le braccia, qui parla la lama: alta sul ruggito, dritta come una statua, col pomolo che batte la terra
    G = lambda t: T(t, md=GUARDIA['md'], lama=GUARDIA['lama'], gor=GUARDIA['gor'], gol=GUARDIA['gol']); q = lambda t, a, b, **k: T(t, md=a, lama=b, **k); SU = dict(gor=(-.95, .1, -.3), gol=(.95, .0, -.3)); GIU = dict(gor=(-.8, .35, -.6), gol=(.7, .3, -.7))
    braccia(M['schivata'], [G(0), q(.10, (-.36, -.12, -.10), (-.40, .30, .86)), q(.26, (-.38, -.12, -.24), (-.66, .52, .54)), q(.62, (-.38, -.10, -.25), (-.66, .56, .50)), q(1.0, (-.31, -.32, -.29), (-.36, .26, .89)), G(1.75)])
    braccia(M['salto'], [G(0), q(.12, (-.26, -.38, -.24), (-.30, -.44, .82)), q(.34, (-.24, -.28, .0), (-.28, .28, .90), **SU), q(.68, (-.24, -.26, .04), (-.26, .34, .88), **SU), q(.82, (-.26, -.44, -.24), (-.22, -.62, .72)), q(1.0, (-.27, -.36, -.38), (-.20, -.84, .46), **GIU), G(1.33)])
    braccia(M['carica_leone'], [G(0), q(.16, (-.38, -.14, -.30), (-.80, .46, .20)), q(.27, (-.40, -.04, -.28), (-.55, .80, .12)), q(.66, (-.40, -.02, -.26), (-.50, .84, .14)), q(.735, (-.44, -.10, -.22), (-.72, .66, .10)), q(.78, (-.46, -.36, -.14), (-.96, -.10, .12)), q(.82, (-.30, -.58, -.08), (-.62, -.76, .10)), q(.86, (-.08, -.64, -.05), (-.06, -.99, .07)), q(.93, (-.05, -.66, -.04), (.0, -.99, .05)), q(1.28, (-.05, -.65, -.05), (.0, -.99, .06)), q(1.48, (-.20, -.48, -.24), (-.12, -.84, .48)), G(1.74)])
    braccia(M['fendente_sole'], [G(0), q(.12, (-.32, -.16, -.34), (-.80, .45, .20)), q(.20, (-.32, -.12, -.10), (-.45, .72, .50)), q(.27, (-.16, -.22, .30), (-.16, .55, .82), **SU), q(.33, (-.07, -.18, .46), (-.03, .66, .75), **SU), q(.39, (-.05, -.06, .50), (.0, .93, .36), **SU), q(.43, (-.05, -.08, .50), (.0, .92, .40), **SU), q(.468, (-.05, -.36, .46), (.0, .22, .97), **SU), q(.497, (-.05, -.62, .10), (.0, -.82, .56), **GIU), q(.522, (-.04, -.56, -.28), (.02, -.90, -.43)), q(.56, (-.04, -.52, -.38), (.02, -.91, -.40)), q(.61, (-.04, -.53, -.32), (.02, -.89, -.45)), q(.68, (-.04, -.52, -.37), (.02, -.91, -.40)), q(.82, (-.04, -.52, -.37), (.02, -.91, -.40)), q(1.05, (-.18, -.42, -.38), (-.06, -.90, .32)), G(1.38), T(0, terra=.06), T(.46, terra=.06), T(.52, terra=-.12), T(.85, terra=-.13), T(1.0, terra=.06)])
    braccia(M['furia'], [G(0), q(.17, (-.30, -.26, -.42), (-.72, -.60, .10)), q(.243, (-.30, -.26, -.30), (-.70, -.50, .40)), q(.30, (-.28, -.30, -.40), (-.70, -.60, .25)), q(.357, (-.28, -.28, -.20), (-.62, -.40, .62)), q(.415, (-.26, -.34, -.34), (-.62, -.52, .52)), q(.471, (-.26, -.30, -.06), (-.48, -.24, .82)), q(.53, (-.24, -.40, -.22), (-.40, -.40, .80)), q(.585, (-.12, -.22, .42), (-.12, .10, .98), **SU), q(.80, (-.12, -.20, .43), (-.12, .14, .98), **SU), q(1.0, (-.25, -.34, -.04), (-.24, -.20, .95)), G(1.20)])
    braccia(M['colpo_spaccaguardia'], [G(0), q(.07, (-.38, -.10, -.17), (-.52, .52, .68)), q(.135, (-.40, -.04, -.30), (-.62, .72, .20)), q(.215, (-.40, -.02, -.34), (-.64, .76, -.02)), q(.256, (-.44, -.20, -.36), (-.92, .30, -.20)), q(.286, (-.32, -.48, -.36), (-.78, -.56, -.26)), q(.315, (-.08, -.66, -.26), (-.04, -.99, .0)), q(.37, (.06, -.62, -.08), (.22, -.84, .48)), q(.44, (.08, -.58, -.02), (.26, -.74, .62)), q(.92, (.07, -.58, -.04), (.24, -.76, .60)), q(1.14, (-.12, -.46, -.24), (.04, -.80, .60)), G(1.54)])
    braccia(M['urlo_guerra'], [G(0), q(.12, (-.20, -.40, -.26), (-.20, -.62, .76)), q(.20, (-.18, -.38, -.30), (-.22, -.56, .80)), q(.255, (-.24, -.36, -.36), (-.50, -.68, .52)), q(.31, (-.30, -.24, -.42), (-.80, -.56, -.06)), q(.38, (-.32, -.20, -.43), (-.86, -.46, -.10)), q(.56, (-.32, -.20, -.43), (-.86, -.46, -.09)), q(.68, (-.34, -.30, -.30), (-.72, -.50, .46)), q(.92, (-.34, -.30, -.30), (-.70, -.52, .47)), G(1.34)])
    braccia(M['pestone_sismico'], [G(0), q(.11, (-.24, -.34, -.18), (-.22, -.30, .92)), q(.22, (-.16, -.30, .22), (-.14, -.02, .99), **SU), q(.33, (-.12, -.22, .42), (-.10, .14, .98), **SU), q(.385, (-.08, -.46, .06), (-.08, -.10, .99)), q(.421, (-.04, -.48, -.46), (-.06, -.14, .98), **GIU), q(.47, (-.04, -.44, -.55), (-.05, -.12, .99)), q(.94, (-.04, -.44, -.54), (-.05, -.12, .99)), q(1.18, (-.20, -.36, -.30), (-.18, -.50, .84)), G(1.54)])
    braccia(M['lama_ardente'], [G(0), q(.12, (-.18, -.42, -.32), (-.12, -.72, .68)), q(.22, (-.10, -.46, .06), (-.04, -.36, .93)), q(.33, (-.05, -.24, .44), (.0, .04, 1), **SU), q(.46, (-.05, -.22, .46), (.0, .06, 1), **SU), q(.505, (-.16, -.44, .26), (-.32, -.40, .86)), q(.55, (-.32, -.46, -.12), (-.78, -.52, .34), **GIU), q(.61, (-.36, -.26, -.36), (-.95, -.18, -.14)), q(.84, (-.36, -.25, -.36), (-.95, -.14, -.12)), G(1.28)])
    braccia(M['pelle_bronzo'], [G(0), q(.11, (-.26, -.36, -.26), (-.26, -.46, .85)), q(.215, (-.08, -.36, .24), (-.03, -.10, .99)), q(.30, (-.05, -.34, .26), (.0, -.05, 1)), q(.38, (-.05, -.38, -.06), (.0, -.12, .99)), q(.415, (-.05, -.38, -.18), (.0, -.18, .98)), q(.465, (-.05, -.40, -.30), (.0, -.14, .99)), q(.52, (-.04, -.40, -.42), (.0, -.05, 1)), q(.80, (-.04, -.40, -.42), (.0, -.05, 1)), G(1.28)])
    braccia(M['spirito_indomito'], [G(0), q(.09, (-.22, -.46, -.26), (-.04, -.90, .36)), q(.20, (-.12, -.52, -.30), (.04, -.91, -.40)), q(.285, (-.12, -.50, -.24), (.04, -.91, -.40)), q(.41, (-.12, -.52, -.36), (.04, -.91, -.40)), q(.525, (-.12, -.51, -.30), (.04, -.91, -.40)), q(.585, (-.12, -.54, -.30), (.0, -.95, -.28)), q(.625, (-.14, -.58, .02), (-.04, -.90, .42)), q(.665, (-.13, -.36, .38), (-.06, -.22, .97), **SU), q(.71, (-.11, -.22, .45), (-.04, .06, 1), **SU), q(.90, (-.11, -.21, .45), (-.05, .06, 1), **SU), q(1.05, (-.22, -.36, .06), (-.18, -.24, .95)), G(1.24), T(0, terra=.06), T(.10, terra=.06), T(.20, terra=.02), T(.55, terra=.02), T(.62, terra=.06)])
    braccia(M['affondo_ruggente'], [G(0), q(.15, (-.34, -.06, .10), (-.42, .55, .72)), q(.25, (-.36, -.18, .18), (-.42, .32, .85)), q(.31, (-.24, -.52, .06), (-.54, -.34, .77)), q(.35, (-.04, -.64, -.16), (-.05, -.99, .08)), q(.40, (.14, -.52, -.36), (.70, -.60, -.38)), q(.50, (.21, -.36, -.40), (.95, .0, -.32)), q(.60, (.20, -.40, -.37), (.93, -.08, -.36)), q(.66, (.04, -.62, -.24), (.70, -.70, -.16)), q(.70, (-.16, -.64, -.04), (.02, -.96, .28)), q(.76, (-.32, -.38, .20), (-.64, -.28, .72)), q(.86, (-.35, -.24, .22), (-.58, .24, .78)), q(1.08, (-.33, -.26, .06), (-.46, .04, .89)), G(1.38)])
    m = M['ruota_tempesta']; R = eul(m._v('pet', np.array([1.28 * m.durata]))[0])      # finita la ruota il ferro risale dritto sulla spalla, senza passare davanti
    for k, v in (('md', V(-.54, .02, -.22)), ('lama', norm(V(-.84, .16, .52)))): T_, Y = m.can[k]; Y[int(np.argmin(np.abs(np.array(T_) - 1.28 * m.durata)))] = v @ R
    m = M['colpito_forte']; m.can['bac'] = (m.can['bac'][0], [V(y[0], y[1] * .86, y[2]) for y in m.can['bac'][1]])      # la guardia è più larga: il bacino va indietro un poco meno, o la gamba davanti si stende di colpo
    # colpito: la lama resta alta, ma il ferro è pesante e gli scappa indietro; lo riprende con tutte e due le braccia
    for n, d in (('colpito', (0, 0, 0)), ('colpito_dietro', (.04, -.10, .02)), ('colpito_sinistra', (-.05, .0, .03)), ('colpito_destra', (.05, -.02, -.02))):
        f = M[n].can['bac'][0][-1] / M[n].durata; a = lambda x, y, z: (x + d[0], y + d[1], z + d[2]); giu = .30 if n == 'colpito_dietro' else 0
        braccia(M[n], [G(0), q(.20, a(-.40, -.01, -.03), (-.46, .62 - giu, .63)), q(.46, a(-.40, -.02, -.13), (-.52, .60 - giu, .60)), q(.85, a(-.36, -.08, -.10), (-.34, .46, .82)), G(f)])
    braccia(M['colpito_forte'], [G(0), q(.12, (-.42, .0, -.04), (-.50, .62, .60)), q(.27, (-.44, .04, -.14), (-.66, .62, .42)), q(.50, (-.42, -.02, -.26), (-.64, .50, .58)), q(.76, (-.38, -.10, -.24), (-.44, .32, .84)), q(1.02, (-.36, -.09, -.12), (-.34, .36, .87)), G(1.76)])
