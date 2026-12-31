"""Le mosse del Guerriero con lo spadone. Gambe, passi, tempi e istanti forti sono quelli di movimenti.py; qui cambia chi porta il ferro: due mani sull'elsa in ogni mossa,
lama appoggiata alla spalla quando si va in giro, colpi fatti di anche e di spalle con la lama che arriva dopo il corpo. Gli attacchi base sono scritti da capo, posa per posa.
Ogni attacco comincia dove finisce quello prima: il ferro non si ferma mai del tutto, cambia solo strada."""
import math
import numpy as np
import movimenti as mv
from spada import carica
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio, punta, urto
ELSA, LAMA = .195, 1.405          # distanza fra i pugni e lunghezza dal pugno destro alla punta (art/sorgenti/armi/spadone/ricetta.py)
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 1,75
RITMI = dict(attacco1=(.55, .40), attacco2=(.55, .40), attacco3=(.75, .40), attacco4=(.65, .40), attacco5=(.95, .45))
CODA = .55
SPALLA = dict(md=(-.285, -.270, -.375), lama=(-.52, -.44, .73), gor=(-.55, .85, -.35), gol=(.55, .35, -.75))      # come lo porta: tutte e due le mani al fianco destro, la lama davanti alla spalla, in alto e in fuori
ELSA_FUORI = dict(md=(-.445, -.300, -.215), lama=(-.62, -.16, .77), gor=(-.15, .75, -.65), gol=(.55, .20, -.80))      # da fermo l'elsa sta fuori dal fianco destro: di spalle si vede il pugno chiuso sotto la guardia, prima le mani restavano nascoste davanti alla pancia (31/12)
FERMO = dict(ml=(.10, -.40, -.35), bac=(-.060, .012, -.055), bacr=(-1, 4.0, -12), pet=(3, -3.0, -10), tes=(2, 1.0, 10), due=1, pugno=1., pugnor=1., **ELSA_FUORI)
GUARDIA = dict(ml=(-.23, -.41, -.45), bac=(-.098, .04, -.165), bacr=(5, -3, -3), pet=(7, -2, 9), tes=(5, 2, -5), md=(-.283, -.37, -.27), lama=(-.30, .22, .92), gor=(-.10, .40, -1), gol=(1, .10, -.10), sr=(-5, -7), sl=(-2, 8), due=1, pugno=1, tr=8)      # lama alta accanto alla spalla destra, gomito destro giù vicino al fianco, spalla destra un poco avanti: da dietro le due braccia si vedono uguali (misurate nel gioco, docs/26)
PG = dict(l=(.24, -.375, -4), r=(-.335, .28, -52))
PF = dict(l=(.290, -.080, 22), r=(-.290, .060, -34)); STA = dict(primo=.9, altro=-.75, sposta=.125, anca=7.5, petto=-6., avanti=(-1., 0.), fermo=(0, 0, -24), guarda=-.85); FRENO = (15., -3.)      # largo e piantato, il peso dalla parte del ferro. Frenando il busto va avanti con lo slancio della lama
def porta(f, svolta=.62, alzo=46., fuori=50., pompa=.065, corre=False):
    """Camminata e corsa: gambe e bacino sono quelli di sempre; le due mani tengono l'elsa al fianco destro e la lama guarda avanti e in alto. Le spalle girano insieme alle mani, la punta arriva tardi e a ogni appoggio il peso la fa scendere e risalire.
    Al passo (30/12, dodicesimo giro) il peso si sente nel corpo: il bacino va sopra la gamba che porta e a ogni appoggio cede; il petto sta inclinato dalla parte opposta al ferro e un attimo dopo si china; le spalle scendono, poi le mani, per ultima la punta. Sul piede destro, dalla parte del ferro, tutto cede di più."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; k = urto(u - .08, .13, .18); q = math.cos(a - .35); d = math.cos(a - 1.5); p['pet'] = p['pet'] * V(1, 1, svolta) + V(0, 0, -9)
        if corre: P = dict(z=.055 - .018 * k, d=(9., 5.5, 13. * k), s=1.5 - 2.5 * k)
        else:
            x = math.sin(a - .45); pesa = 1 - .30 * math.sin(a - .9); k1, k2, k3 = (urto(u - r, .15, .22) * pesa for r in (-.05, .02, .08))      # prima il bacino, poi petto e spalle, poi mani e punta
            p['bac'] = p['bac'] + V(.034 * x, 0, -.030 * k1); p['bacr'] = p['bacr'] + V(2.5 * k1, -3.4 * x, 0); p['pet'] = p['pet'] + V(-2.5 + 8.0 * k2, 4.6 + 4.9 * math.sin(a - .75), 3.0 * math.cos(a - .7)); p['tes'] = p['tes'] + V(1.5 - 4.5 * k2, -2.8 - 3.4 * math.sin(a - .75), 0)
            P = dict(z=.008 - .045 * k3, d=(13., 7.5, 14. * k3), s=4.0 - 11. * k2)
        p['md'] = V(-.275 + .012 * q, -.285 - pompa * q, -.365 + P['z'] + .012 * math.sin(2 * a)); p['lama'] = punta(fuori - P['d'][0] * d, alzo + P['d'][1] * d - P['d'][2]) @ eul(p['pet'] * V(1, 1, .7)); p['gor'], p['gol'] = V(*SPALLA['gor']), V(*SPALLA['gol']); p['due'] = V(1); p['pugno'] = V(.85); p['sr'] = V(P['s'], 5 * q); p['sl'] = V(P['s'], 8 + 4 * q)
        for c in ('ml', 'rollio'): p[c] = p[c] * 0
    return g
def riposo(p, u, t):
    """Fermo: dritto sotto il peso. Quando la spalla è stanca passa sull'altra gamba, solleva il ferro dalle ginocchia, lo riappoggia più comodo e la spalla cede sotto il colpo (31/12: prima stava piegato anche a riposo)."""
    import quiete; w = 2 * math.pi * u; f = quiete.finestra(u, .33, .43, .47, .54); c = quiete.finestra(u, .49, .545, .565, .68); s, e = quiete.giro(p, u, STA)
    p['bac'] = p['bac'] + V(0, 0, -.022 * quiete.finestra(u, .28, .34, .35, .42) - .020 * c); p['pet'] = p['pet'] + V(-4 * f + 5 * c, 3 * f, 6 * f); p['tes'] = p['tes'] + V(2.5 * c, 0, -14 * f - 4 * c)
    p['sr'] = p['sr'] + V(8 * f - 5 * c, 0); p['sl'] = p['sl'] + V(4 * f - 2 * c, 0); p['md'] = p['md'] + V(.0, .004 * e, .005 * e + .075 * f - .016 * c); p['lama'] = p['lama'] + V(.0, -.01 * s, .02 * s + .16 * f - .07 * c); p['pugno'] = p['pugno'] + .15 * f
def allerta(p, u, t):
    """Guardia: ginocchia molli, il peso del ferro tira indietro la punta e lui la raddrizza; niente guizzi, è un'arma lenta."""
    w = 2 * math.pi * u; b = math.sin(2 * w); r = math.sin(2 * w - .8); q = math.sin(2 * w - 1.5); a = math.sin(w)
    p['bac'] = p['bac'] + V(.014 * math.sin(w + .6), .024 * a, -.010 + .012 * b); p['bacr'] = p['bacr'] + V(1.6 * a, 1.0 * math.sin(w + .6), 1.6 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(2.0 * r - 1.6 * a, .8 * math.sin(w + 1), 2.2 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.6 * r + 1.2 * a, .6 * math.sin(w + 2), -2.4 * math.sin(2 * w - .5))
    p['sr'] = p['sr'] + V(2.4 * r, 1.5 * a); p['sl'] = p['sl'] + V(2.4 * r, 1.5 * a); p['md'] = p['md'] + V(.008 * math.sin(w + 1.2), .010 * a, .014 * q); p['lama'] = p['lama'] + V(.035 * math.sin(w + .9), .060 * math.sin(2 * w - 2.1), .0)
def colpi(M):
    """I cinque colpi, rifatti da capo il 27/12/2026 mettendo i fotogrammi accanto a quelli dello studio (docs/39). Uno spadone non si muove come una spada: gira largo attorno al corpo, all'altezza del petto, tirato dalle anche;
    la lama resta sempre indietro rispetto al busto finché taglia, poi lo sorpassa e se lo porta dietro. La testa resta quasi alla stessa altezza per tutta la serie: si scende davvero una volta sola, all'ultimo colpo.
    Il taglio dura un decimo di secondo, la posa che segue è lunga e non è mai ferma: il peso continua a trascinare un poco.
    1 falciata larga da destra a sinistra, finisce con la lama lontana dietro la spalla sinistra; 2 stessa strada al contrario, salendo: il petto si apre; 3 passo e giro intero, la lama fa tutto il cerchio;
    4 da dietro in basso su fino al cielo, resta su una gamba con la lama sdraiata sopra la testa; 5 salto e tutto il corpo addosso alla lama.
    W è la strada già fatta dal bacino, che corre davanti allo spostamento del gioco; i piedi si scrivono rispetto al punto d'arrivo."""
    D = mv.SPOSTA; prima = None
    def m(n, pose, l, r, scia, giro=0, **k):
        nonlocal prima
        carica(pose, n not in ('attacco1', 'attacco4', 'attacco5'), n in ('attacco1', 'attacco2', 'attacco3')) if n in RITMI else None
        G = {**GUARDIA, **{x: tuple(V(*GUARDIA[x]) + V(0, 0, giro)) for x in ('bacr', 'pet', 'tes')}}
        d, c = RITMI[n]; s = D[n][0]; coda = k.pop('coda', CODA); tardi = k.pop('tardi', 0.); via = mv.passo_moto(*D[n], d, coda); adv = lambda u: float(via[min(len(via) - 1, int(u * d * 240))]); fine = T(1 + coda * .94 / d, **con(G, terra=.06, tl=0)); F = lambda a, b, x, y, *z: Passo(a, b, x, y - s, *z)
        a = 1 + (.16 + tardi) / d; b = 1 + (.50 + tardi) / d; q = (a + b) / 2; primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r'); piedi = dict(l=[mv.PG['l'], *[F(*i) for i in l]], r=[mv.PG['r'], *[F(*i) for i in r]])      # si rimette in guardia con due passi corti: prima il piede che ha più strada
        pg = {x: (PG[x][0], PG[x][1], PG[x][2] + giro) for x in 'lr'}; piedi[primo].append(F(a, q + .03 / d, *pg[primo], .06, .5)); piedi[dopo].append(F(q, b, *pg[dopo], .05, .5)); L = []
        for u, W, x in pose:
            if 'bac' in x: x['bac'] = (x['bac'][0], -W * s + x['bac'][1] + (adv(u) if u <= 1.001 else s), x['bac'][2])
            L.append(T(u, **x))
        L = gomiti([T(0, **{x: next(v[x] for _, v in reversed(prima.vie) if x in v) if prima else GUARDIA[x] for x in LAVORO}), *L, fine])[1:-1]
        M[n] = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *L, fine], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=.8, insieme=True, da=(prima, 1.) if prima else None, guida=1.6, **k); M[n].morbido = .0105; M[n].vie = L; M[n].giri = bool(giro); prima = M[n]
    K = lambda u, W, **q: (u, W, q); AL = dict(gor=(-.9, .2, -.4), gol=(.9, -.1, -.5)); BA = dict(gor=(-.8, .2, -.6), gol=(.8, .2, -.6)); DR = dict(gor=(-.7, .4, -.6), gol=(.4, -.5, -.8)); SI = dict(gor=(-.8, .1, -.6), gol=(.7, .4, -.6))
    # 1: le anche si caricano a destra e la lama va dietro, piatta; il sinistro si allunga, le anche tornano per prime, la lama arriva come una porta che si chiude
    m('attacco1', [K(.17, .02, bac=(-.05, .12, -.19), bacr=(4, 0, -36), pet=(8, -5, -70), tes=(3, 0, -8), md=(-.42, .08, -.12), lama=(-.52, .85, .10), sr=(2, -6), sl=(4, 12), tr=2, **DR),
        K(.29, .50, bac=(-.03, -.04, -.19), bacr=(8, 0, -12), pet=(11, 0, -40), tes=(3, 0, -2), md=(-.48, -.18, -.10), lama=(-.86, .50, .05), sr=(2, 0), sl=(4, 12), tr=14),
        K(.40, 1.0, bac=(.0, -.22, -.24), bacr=(12, 2, 14), pet=(17, 4, 20), tes=(3, 0, 4), md=(-.07, -.65, -.10), lama=(-.12, -.99, -.01), sr=(0, 10), sl=(0, 6), tr=32, **BA),
        K(.50, 1.0, bac=(.02, -.23, -.25), bacr=(12, 3, 30), pet=(17, 6, 56), tes=(3, 0, 4), md=(.35, -.44, -.09), lama=(.92, -.38, .06), tr=36),
        K(.62, 1.0, bac=(.03, -.22, -.25), bacr=(11, 2, 42), pet=(14, 7, 82), tes=(3, 0, 0), md=(.41, -.12, -.05), lama=(.78, .60, .14), tr=34, **SI),
        K(1, 1.0, bac=(.04, -.21, -.24), bacr=(9, 1, 48), pet=(11, 7, 92), tes=(2, 0, -6), md=(.39, .0, -.04), lama=(.50, .84, .20), tr=30)],
        [(.13, .385, .19, -.66, 4, .10, 1.)], [(.26, .48, -.19, .32, -50, .04, .6)], (.29, .60), destro=False)
    # 2: il ferro ricade un poco dietro, il corpo lo riprende e lo riporta per la stessa strada, salendo; alla fine il petto è aperto e la lama sta dietro la spalla destra
    m('attacco2', [K(.15, .06, bac=(.05, -.10, -.29), bacr=(13, 0, 54), pet=(20, 5, 102), tes=(4, 0, -8), md=(.36, .10, -.24), lama=(.44, .88, -.14), tr=4, **SI),
        K(.28, .52, bac=(.03, -.15, -.27), bacr=(12, 0, 26), pet=(19, 2, 62), tes=(3, 0, 0), md=(.38, -.28, -.27), lama=(.94, .22, -.24), tr=14),
        K(.40, 1.0, bac=(.0, -.23, -.21), bacr=(7, -2, -4), pet=(9, 0, 4), tes=(2, 0, 0), md=(-.02, -.66, -.08), lama=(.04, -.99, .04), tr=30, **BA),
        K(.50, 1.0, bac=(-.02, -.17, -.17), bacr=(1, -4, -26), pet=(-3, -6, -40), tes=(-1, 0, 2), md=(-.45, -.40, .08), lama=(-.86, -.38, .34), sr=(6, 0), sl=(4, 10), tr=20),
        K(.62, 1.0, bac=(-.03, -.14, -.18), bacr=(-2, -4, -40), pet=(-10, -8, -68), tes=(-3, 0, 5), md=(-.49, -.02, .12), lama=(-.76, .54, .36), sr=(8, -4), sl=(6, 12), tr=8, **DR),
        K(1, 1.0, bac=(-.04, -.12, -.19), bacr=(-2, -3, -46), pet=(-11, -7, -80), tes=(-3, 0, 6), md=(-.46, .07, .10), lama=(-.52, .80, .30), tr=2)],
        [(.15, .385, .18, -.64, 4, .09, 1.)], [(.02, .20, -.20, .32, -54, .05, .6)], (.27, .60), destro=False)
    # 3: il destro entra davanti e diventa il perno; la lama cade a mezza altezza, colpisce passando e non si ferma: porta tutto il corpo in giro, il sinistro fa il giro largo e si pianta davanti. Finisce trascinata dietro, bassa
    m('attacco3', [K(.13, .08, bac=(-.04, .0, -.22), bacr=(5, 0, -54), pet=(8, -4, -94), tes=(3, 0, -4), md=(-.42, .15, -.12), lama=(-.44, .89, .12), sr=(2, -4), sl=(4, 12), **DR),
        K(.27, .50, bac=(-.03, -.06, -.23), bacr=(9, 0, -22), pet=(13, 0, -54), tes=(3, 0, 0), md=(-.50, -.10, -.18), lama=(-.92, .38, -.04)),
        K(.40, .92, bac=(-.05, -.22, -.26), bacr=(12, 3, 26), pet=(18, 5, 22), tes=(2, 0, 10), md=(-.07, -.64, -.20), lama=(-.12, -.99, -.06), sr=(0, 10), sl=(0, 4), tl=30, **BA),
        K(.50, 1.0, bac=(-.06, -.24, -.24), bacr=(9, 4, 104), pet=(13, 6, 104), tes=(4, 0, 96), md=(.50, -.28, -.16), lama=(.94, -.33, .02)),
        K(.60, 1.0, bac=(-.05, -.22, -.22), bacr=(7, 2, 186), pet=(10, 4, 190), tes=(4, 0, 214), md=(.22, .46, -.14), lama=(.34, .94, .04)),
        K(.70, 1.0, bac=(-.03, -.20, -.22), bacr=(8, 0, 252), pet=(12, 0, 246), tes=(3, 0, 300), md=(-.42, .32, -.18), lama=(-.62, .78, -.04), tl=10),
        K(.82, 1.0, bac=(-.03, -.16, -.24), bacr=(9, 0, 296), pet=(14, -2, 272), tes=(3, 0, 346), md=(-.44, .12, -.24), lama=(-.60, .78, -.18), tl=0, **DR),
        K(1, 1.0, bac=(-.03, -.13, -.25), bacr=(9, 0, 304), pet=(14, -3, 276), tes=(3, 0, 350), md=(-.42, .13, -.27), lama=(-.48, .84, -.24))],
        [(.44, .70, .19, -.58, 354, .10, .8)], [(.12, .375, -.16, -.22, 30, .10, 1.), (.40, .82, -.16, -.22, 300, .012, .3)], (.27, .68), giro=360)
    # 4: da dietro in basso la lama passa di fuori, sale davanti e tira su tutto il corpo; il peso la porta oltre la testa e lui resta alto, su una gamba sola
    m('attacco4', [K(.14, .06, bac=(-.03, .02, -.31), bacr=(12, 0, -54), pet=(20, -3, -86), tes=(1, 0, -6), md=(-.40, .16, -.30), lama=(-.52, .80, -.28), tl=0, **DR),
        K(.28, .55, bac=(-.02, -.12, -.28), bacr=(10, 0, -22), pet=(16, 0, -44), tes=(0, 0, 0), md=(-.46, -.20, -.32), lama=(-.90, -.16, -.40), tl=14),
        K(.40, 1.0, bac=(.0, -.24, -.18), bacr=(4, 0, 6), pet=(3, 0, 4), tes=(-4, 0, 0), md=(-.10, -.65, .02), lama=(-.10, -.95, .30), sr=(8, 8), sl=(8, 6), tl=26, **BA),
        K(.50, 1.0, bac=(.02, -.20, -.09), bacr=(-6, 0, 2), pet=(-14, 0, 0), tes=(-9, 0, 0), md=(-.13, -.32, .44), lama=(-.13, -.16, .98), sr=(18, 0), sl=(16, 4), tl=10, tr=0, **AL),
        K(.40, 1.0, zr=0), K(.50, 1.0, zr=.02), K(.70, 1.0, bac=(.09, .0, -.03), bacr=(-10, 5, -10), pet=(-20, 3, -20), tes=(-5, 0, 2), md=(-.16, -.07, .44), lama=(-.20, .78, .59), tl=0, tr=22, zr=.34),
        K(1, 1.0, bac=(.10, .02, -.05), bacr=(-8, 5, -14), pet=(-16, 3, -24), tes=(-4, 0, 2), md=(-.17, -.04, .39), lama=(-.20, .95, .24), tl=0, tr=28, zr=.37)],
        [(.17, .36, .19, .12, 40, .05, .7)], [(.13, .375, -.17, -.66, -4, .10, 1.), (.47, .70, -.13, -.26, -8, .06, .3)], (.27, .58))
    # 5: il più pesante: si raccoglie, salta col ginocchio alto e la lama sdraiata sopra la testa, tutto il corpo le cade addosso; la terra ferma il ferro e lui resta lì, larghissimo
    # la lama cade ventiquattro gradi a destra: dalla visuale di gioco non resta nascosta dietro il corpo
    m('attacco5', [K(.12, .10, zr=.20, bac=(.0, -.16, -.28), bacr=(10, 0, -20), pet=(12, 0, -28), tes=(2, 0, 0), md=(-.16, .02, .30), lama=(-.10, .92, .36), sr=(12, 0), sl=(12, 4), **AL), K(.27, .52, zr=0, bac=(.0, -.10, .10), bacr=(-12, 0, -8), pet=(-26, 0, -10), tes=(-12, 0, 0), md=(-.06, -.06, .46), lama=(.0, .97, .24), sr=(18, 0), sl=(18, 0)),
        K(.34, .80, bac=(.0, -.14, .06), bacr=(4, 0, -2), pet=(-10, 0, -4), md=(-.13, -.28, .46), lama=(.21, .48, .85)), K(.40, .97, bac=(.0, -.22, -.16), bacr=(16, 0, 0), pet=(20, 0, 0), tes=(-2, 0, 0), md=(-.19, -.57, .16), lama=(-.27, -.60, .75), sr=(4, 6), sl=(4, 6), **BA), K(.45, 1.0, bac=(.0, -.27, -.42), bacr=(26, 0, 2), pet=(44, 0, 2), tes=(-8, 0, 0), md=(-.17, -.51, -.24), lama=(-.35, -.83, -.40), terra=-.12, sr=(-3, 4), sl=(-3, 4), tr=36),
        K(.50, 1.0, bac=(.0, -.29, -.53), bacr=(29, 0, 2), pet=(57, 0, 4), tes=(4, 0, 0), md=(-.16, -.48, -.32), lama=(-.34, -.86, -.36), terra=-.17, tr=40), K(.56, 1.0, md=(-.16, -.49, -.26), lama=(-.33, -.85, -.41), terra=-.13), K(.61, 1.0, bac=(.0, -.28, -.47), pet=(49, 0, 4), tes=(-10, 0, 0)), K(.67, 1.0, md=(-.16, -.48, -.31), lama=(-.34, -.86, -.37), terra=-.16), K(.73, 1.0, bac=(.0, -.27, -.51), bacr=(27, 0, 0), pet=(53, 0, 1), tes=(-18, 0, 0)),
        K(.86, 1.0, bac=(.0, -.26, -.48), bacr=(25, 0, 0), pet=(46, 0, 0), tes=(-14, 0, 0), md=(-.16, -.47, -.31), lama=(-.35, -.86, -.35), terra=-.13), K(1.0, 1.0, bac=(.0, -.26, -.50), bacr=(26, 0, 0), pet=(48, 0, 0), tes=(-20, 0, 0), md=(-.16, -.47, -.31), lama=(-.35, -.86, -.36), terra=-.15, sr=(4, 6), sl=(4, 6), tr=36), K(1.22, 1.0, bac=(.0, -.24, -.47), bacr=(24, 0, 0), pet=(44, 0, -2), tes=(-18, 0, 0), md=(-.17, -.46, -.31), lama=(-.36, -.86, -.35), terra=-.12, sr=(-2, 5), sl=(-2, 5), tr=34), K(1.38, 1.0, terra=-.02), K(1.60, 1.0, bac=(.0, -.14, -.30), bacr=(13, 0, -14), pet=(24, 0, -20), tes=(-6, 0, 0), md=(-.15, -.35, -.33), lama=(-.04, -.90, .42), terra=.06, sr=(0, 0), sl=(0, 0), tr=12)],
        [(.0, .15, .15, .34, 14, .06, .7), (.17, .43, .18, -.68, 4, .28, .8)], [(.115, .445, -.22, .46, -50, .20, 1.)], (.35, .50), coda=.98, tardi=.42, destro=False)
    for n in RITMI: M[n].eventi.append((.36 if n != 'attacco5' else .43, 'passo'))
def tutte():
    """Tutte le mosse del Guerriero rifatte per lo spadone, con gli stessi nomi."""
    import presa_vera; presa_vera.Presa.CHIUDE = (4., 26., 60.); passo, corsa = mv.passo, mv.corsa          # si cambia il modulo una volta per tutte: camminata e corsa sui pendii lo rileggono mentre si calcolano
    for k in ('FERMO', 'GUARDIA', 'PG', 'PF', 'STA', 'FRENO', 'riposo', 'allerta'): setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: porta(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, largo=0., **k: porta(lambda *a: corsa(*a, **k), .7, 36., 46., .10, True)(p, u, t); M = {m.nome: m for m in mv.tutte()}; colpi(M)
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
