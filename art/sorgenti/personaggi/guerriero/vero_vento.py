"""La Sciamana con il ventaglio (o la campana) nella destra e la mano sinistra libera, mossa da chi si muove davvero: stessa fonte e stesso metodo di vero_luna.py (clip CC0, CREDITS.md).
La guardia è quella di chi tiene pronta una magia, allo specchio: il braccio del ventaglio avanti, la mano vuota dietro. I cinque colpi: ventaglio largo da destra, rovescio, lancio da dietro la testa, giro su sé stessa, tutte e due le mani in cielo e poi giù.
Colpisce da lontano: il gioco non la sposta, quindi i passi dell'originale restano corti e tornano al posto."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, liscio, eul, rx, rz
from vero import finestra, muovi, Fonte, Posa, leggi, fondi, misto, porta, passi as passi_, sciolto, A, U1, U2, SOLO
from vero_luna import Luna
from vero_due import presa
from vero_paio import Ritocchi
from passi_veri import alterna
class Vento(Ritocchi, Luna): lunga = .34
IN, SH, SI, EX = 'Spell_Simple_Enter~', 'Spell_Simple_Shoot~', 'Spell_Simple_Idle_Loop~', 'Spell_Simple_Exit~'
def vive(q, u, corpo=1., braccia=1.):
    """Ferma non è mai immobile (29/12): il peso passa piano da una gamba all'altra, due respiri per giro; il braccio del ventaglio e la mano libera arrivano dopo il petto, uno sale mentre l'altra scende, e i polsi chiudono l'onda. u: 0..1; a zero la posa è quella di partenza, da lì cominciano tutti i colpi."""
    w = 2 * math.pi * u; o = lambda n, r: math.sin(n * w - r) + math.sin(r); p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); c = corpo
    Rp = eul(V(1.0 * o(2, .3), 1.6 * o(1, 0), 2.6 * o(1, .3)) * c); Rc = eul(V(-1.9 * o(2, .7) - 1.2 * o(1, .4), .4 * o(1, .5), -2.2 * o(1, .8)) * c); Rh = eul(V(.8 * o(2, 1.3), -.8 * o(1, .9), -.6 * o(1, 1.2)) * c)
    for n in q.D:
        r = n.split('_')[0]; R = {'pelvis': Rp, 'neck': Rh, 'head': Rh}.get(r) if r in ('pelvis', 'neck', 'head') else eul(V(0, 0, 0)) if r in ('thigh', 'calf', 'foot', 'ball', 'Root') else Rc; p.D[n] = R @ q.D[n]
    p.bac = q.bac + V(.024 * o(1, 0), -.014 * o(1, .5), -.007 * o(2, .5)) * c
    for k, seg, r, amp in (('r', -1, .9, 1.), ('l', 1, .9 + math.pi * .8, 1.25)):
        B = Rc @ rz(math.radians(seg * 3.2 * amp * o(1, r) * braccia)) @ rx(math.radians(-(4.2 * o(1, r) + 1.2 * o(2, .9)) * amp * braccia)); F = B @ rx(math.radians(-4.5 * amp * o(1, r + .5) * braccia)); M = F @ rx(math.radians(7. * amp * o(1, r + 1.1) * braccia)) @ rz(math.radians(seg * 5. * amp * o(1, r + 1.3) * braccia))
        u_, v_, pie = getattr(q, 'braccio_' + k); setattr(p, 'braccio_' + k, (B @ u_, F @ v_, B @ pie)); a, e = getattr(q, 'lama_' + k); setattr(p, 'lama_' + k, (M @ a, M @ e)); p.D['upperarm_' + k] = B @ q.D['upperarm_' + k]; p.D['hand_' + k] = M @ q.D['hand_' + k]
    return p
def raccolta(q):
    """Nella guardia dell'originale il braccio era una stecca puntata: il gomito scende e si piega, il ventaglio resta all'altezza del petto; la mano libera si apre appena dietro il fianco."""
    from agili import ruota_braccio as r
    return r(r(q, 'r', (-.02, .10, -.46), (.20, .02, .46)), 'l', (.10, .06, .10), (-.04, -.20, .12))
class Attesa(Vento):
    """la guardia: il braccio non è mai del tutto teso, respira; due giri dell'originale per un giro nostro"""
    def originale(s, sk, t): n, f = Fonte(mv.DATI + U1)[SI][0], mv.DATI + U1; q = fondi(leggi(sk, Fonte(f), SI, t % ((n - 1) / 60)), leggi(sk, Fonte(f), IN, .19), .5); return vive(raccolta(q), t / s.tot, 1.5, 1.35)
def serie(sk, D):
    from ventaglio import RITMI, CODA
    M = {}; f = lambda n: D + n; n, _ = Fonte(f(U1))[SI]; L = (n - 1) / 60
    G = M['guardia'] = Attesa('guardia', 2 * L, [(0, f(U1), SI, 0), (2 * L, f(U1), SI, L)], ciclo=True, fps=30, strada=np.zeros(1200), entra=0.); G.campiona(sk); g = G.dove(0); mia = presa(G.scelte, 0); g_ = G.originale(sk, 0.)
    def colpo(n, pezzi, prima=None, ritmo=None, scia=(.24, .62), poi=(), **k):
        if SOLO and n not in SOLO: return
        d, c = ritmo or RITMI[n.rstrip('cf')]; coda = k.pop('coda', CODA); guarda = k.pop('guarda', .6); mani, leva, pi, fr = k.pop('mani', ()), k.pop('leva', 0.), k.pop('piante', None), k.pop('frena', 0.); x = M[n] = Vento(n, d, [(t * d, f(a), b, o) for t, a, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *poi], inizio=prima and M[prima].dove(M[prima].durata), fine=g, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .8), guardia=g_, prima=prima and M[prima], entra=k.pop('entra', .10), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), centro=k.pop('centro', (0, -.20)), **k); x.sguardo, x.mani, x.leva, x.piante, x.frena = guarda, mani, leva, pi, fr; x.tondo = True; x.campiona(sk); return x
    RA, RB, RC, OT, M2, T2 = 'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'OverhandThrow', 'SS_Main_Charge02_Heavy', 'SS_TH_Charge02_Heavy'
    # chi smette a metà serie torna in guardia direttamente da lì: passando prima per il ritorno dell'originale faceva mezzo giro su sé stessa in un decimo di secondo (29/12)
    # finito un colpo il corpo sta già caricando il prossimo, che comincia dalla stessa posa: prima tornava quasi in guardia e le mani ripartivano di scatto (misurate in partita: ottanta chilometri all'ora)
    P1, P2, P3 = dict(piega=(-34, 0, 2), alto=.6), dict(piega=(-26, 0, 4), alto=.6), dict(piega=(-50, 0, -4), alto=.8)
    # le gambe (29/12, quarto giro, passi_veri.py): i piedi dell'originale strisciavano sul posto fino a un metro, e nel giro del quarto il sinistro si voltava di 57 gradi in un fotogramma. Ora a ogni colpo cambia la gamba avanti:
    # uno sinistro, due destro, tre sinistro, quattro destro, cinque sinistro, che è anche quello della guardia. Affondi più corti di quelli del Guerriero: colpisce da lontano
    dur = {n: RITMI[n][0] for n in RITMI}; gambe = lambda *a, **k: alterna(dur, 'lr', *a, **k)
    B0 = [(.14, -.06, .04, -.06), (.27, -.03, .12, -.09), (.40, .04, .24, -.11), (.50, .06, .27, -.12), (.62, .03, .23, -.11), (.78, .0, .13, -.10), (1., .04, .07, -.10)]; B2 = [(.13, -.04, .10, -.11), (.27, .0, .17, -.115), *B0[2:]]
    B3 = [(.13, -.04, .09, -.10), (.25, -.02, .13, -.08), (.40, .04, .26, -.13), (.52, .06, .30, -.16), (.64, .03, .25, -.14), (.80, .0, .14, -.11), (1., .04, .07, -.11)]; B4 = [(.13, -.04, .10, -.12), (.27, .0, .16, -.14), (.40, .04, .23, -.16), (.52, .06, .26, -.18), (.65, .04, .22, -.20), (.80, .0, .13, -.21), (1., .04, .07, -.20)]
    B5 = [(.12, -.04, .10, -.19), (.24, -.01, .18, -.13), (.36, .03, .24, -.05), (.48, .05, .26, -.01), (.62, .03, .22, -.03), (.80, .02, .15, -.05), (1., .01, .10, -.04)]
    P = {1: gambe(1, B0, 2), 2: gambe(2, B2, 3, 1), 3: gambe(3, B3, 4, 2), 4: gambe(4, B4, 5, 3), 5: gambe(5, B5, None, 4), '3f': gambe(3, B3, None, 2, resta=.20), '1c': gambe(1, B2, 2)}
    colpo('attacco1', [(0, U2, RA, .05), (.20, U2, RA, .15), (.40, U2, RA, .243), (.58, U2, RA, .32), (.66, U2, RB, .0), (1, U2, RB, .085), (1.6, U2, RB, .115)], entra=.16, sfuma_s=.05, **P1, piante=P[1], frena=4.)
    colpo('attacco2', [(0, U2, RB, .085), (.17, U2, RB, .165), (.29, U2, RB, .207), (.40, U2, RB, .240), (.50, U2, RB, .275), (.60, U2, RB, .32), (.70, U2, OT, .08), (1, U2, OT, .17), (1.24, U2, RB + '_Rec', .55), (1.6, U2, RB + '_Rec', .80)], 'attacco1', entra=.04, sfuma_s=.05, sfumi={1: .24, 2: .09}, **P2, piante=P[2], frena=4.)
    colpo('attacco3', [(0, U2, OT, .17), (.19, U2, OT, .268), (.30, U2, OT, .324), (.40, U2, OT, .360), (.49, U2, OT, .392), (.58, U2, OT, .43), (.72, U2, RC, .13), (1, U2, RC, .27), (1.7, U2, RC, .33)], 'attacco2', entra=.04, sfuma_s=.09, sfumi={1: .32}, **P3, piante=P[3], frena=4.)
    colpo('attacco4', [(0, U2, RC, .27), (.10, U2, RC, .345), (.18, U2, RC, .45), (.26, U2, RC, .557), (.33, U2, RC, .594), (.40, U2, RC, .620), (.48, U2, RC, .645), (.57, U2, RC, .675), (.66, U2, RC, .714), (.76, U2, RC, .80), (.85, A, M2, .34), (1, A, M2, .405), (1.7, A, M2, .43)], 'attacco3', entra=.04, sfuma_s=.09, sfumi={1: .32}, posto=1.2, passo=.6, leva=.022, mani=[(.62, 1.9, 'r', (-.20, -.50, .30), (-.05, -.30, .22))], piante=P[4], frena=4.)      # la mano corre un terzo di quanto correva l'originale: prima il braccio passava in un fotogramma. Mentre si spegne il corpo sta già scendendo per l'ultimo
    colpo('attacco5', [(0, A, M2, .405), (.09, A, M2, .432), (.18, A, M2, .462), (.26, A, M2, .496), (.33, A, M2, .53), (.40, A, M2, .565), (.45, A, M2, .605), (.52, A, M2, .645), (.66, A, M2, .72), (.90, A, M2, .82), (1.2, A, M2, .95), (1.52, A, M2, 1.08)], 'attacco4', entra=.12, posto=1.3, alto=.75, leva=.022, mani=[(-.5, .36, 'r', (-.20, -.50, .30), (-.05, -.30, .22))], piante=P[5], frena=4.)      # dalle ginocchia: il bacino sale, il petto si apre e la manica arriva per ultima, larga dal fianco fin sopra la spalla. Parte dal punto in cui l'originale comincia a salire: prima restava immobile un decimo di secondo, nel mezzo della serie (29/12)
    colpo('attacco3f', [(0, U2, OT, .17), (.19, U2, OT, .268), (.30, U2, OT, .324), (.40, U2, OT, .360), (.49, U2, OT, .392), (.58, U2, OT, .43), (.68, U2, RA, .03), (1, U2, RA, .10), (1.24, U2, OT, .98), (1.7, U2, OT, 1.18)], 'attacco2', entra=.04, sfuma_s=.09, sfumi={1: .26}, **P3, piante=P['3f'], frena=4.)
    colpo('attacco1c', [(0, U2, RA, .10), (.20, U2, RA, .165), (.40, U2, RA, .243), (.58, U2, RA, .32), (.66, U2, RB, .0), (1, U2, RB, .085), (1.6, U2, RB, .115)], 'attacco3f', entra=.04, sfuma_s=.05, **P1, piante=P['1c'], frena=4.)
    if SOLO: return M
    # le abilità: tempi e istanti della simulazione (gioco/azioni.ts), code come prima. I doni restano quelli di ventaglio.py: lì non si colpisce
    K = dict(scia=None, tiene=.95)
    # due ventate larghe con tutto il corpo: la prima spinge fuori il fuoco, la seconda lo allarga (prima restava ferma tre quarti di secondo con il braccio teso)
    colpo('alito_fuoco', [(0, U2, RA, .06), (.12, U2, RA, .155), (.25, U2, RA, .243), (.36, U2, RA, .32), (.42, U2, RB, .0), (.58, U2, RB, .12), (.72, U2, RB, .215), (.86, U2, RB, .29), (.98, U2, RB, .36), (1.05, U2, RB + '_Rec', .16), (1.42, U2, RB + '_Rec', .62)], ritmo=(1.0, .25), centro=(0, -.20), sfuma_s=.06, piega=(-36, 0, 3), alto=.7, **K)
    colpo('furia_brace', [(0, A, T2, .08), (.20, A, T2, .22), (.36, A, T2, .33), (.43, A, T2, .37), (.50, A, T2, .42), (.62, A, T2, .485), (.76, A, T2, .56), (.92, A, T2, .69), (1.4, A, T2, .80), (2.1, A, T2, .91)], ritmo=(.6, .5), coda=.80, posto=1.2, alto=.8, **K)
    JS, JL = 'NinjaJump_Start', 'NinjaJump_Land'
    colpo('fenice_nascente', [(0, U2, JS, .0), (.16, U2, JS, .05), (.30, U2, JS, .13), (.44, U2, JS, .26), (.62, U2, JS, .60), (.84, U2, JS, .94), (.90, U2, JL, .0), (1.02, U2, JL, .13), (1.4, U2, JL, .40), (1.85, U2, JL, .80)], ritmo=(.8, .56), coda=.70, salto=(.17 * .8, 1.0 * .8, .55), centro=(0, 0), sfuma_s=.06, alto=.9, **K)
    colpo('saetta_errante', [(0, U1, 'Sword_Attack', .10), (.24, U1, 'Sword_Attack', .26), (.40, U1, 'Sword_Attack', .36), (.50, U1, 'Sword_Attack', .42), (.64, U1, 'Sword_Attack', .50), (.84, U1, 'Sword_Attack', .72), (1.2, U1, 'Sword_Attack', .86), (2.1, U1, 'Sword_Attack', 1.1)], ritmo=(.5, .5), coda=.62, **K)
    colpo('tempesta', [(0, U2, RC, .40), (.18, U2, RC, .50), (.34, U2, RC, .585), (.44, U2, RC, .64), (.50, U2, RC, .68), (.62, U2, RC, .77), (.74, U2, RC, 1.05), (1, U2, RC, 1.24), (1.7, U2, RC, 1.62)], ritmo=(.8, .5), coda=.62, posto=1.42, entra=.18, **K)
    colpo('lancia_luce', [(0, U2, OT, .04), (.24, U2, OT, .18), (.40, U2, OT, .29), (.50, U2, OT, .36), (.60, U2, OT, .43), (.74, U2, OT, .52), (.88, U2, OT, .74), (1.3, U2, OT, .92), (1.9, U2, OT, 1.15)], ritmo=(.6, .5), coda=.58, piega=(-34, 0, 0), alto=.8, **K)
    colpo('scintilla_sacra', [(0, U1, IN[:-1], .02), (.24, U1, IN[:-1], .13), (.50, U1, IN[:-1], .31), (.75, U1, IN[:-1], .47), (1., U1, IN[:-1], .54), (2.2, U1, IN[:-1], .54)], ritmo=(.5, .5), coda=.62, centro=(0, 0), esce=.80, **K)
    # le benedizioni: le due braccia salgono larghe verso il cielo, restano aperte respirando, poi scendono raccogliendo la luce sul petto (prima erano pose nostre)
    D3, TS, D1 = 'SS_DW_Light_Attack_03', 'SS_TH_Charge02_Start', 'SS_DW_Charge01_Heavy'
    B = dict(K, ritmo=(.5, .5), coda=.82, posto=1.2, entra=.16, sfuma_s=.14, alto=.85); aperte = lambda c: [(0, A, c, .08), (.22, A, c, .20), (.46, A, c, .31), (.72, A, c, .37), (1., A, c, .43), (1.2, A, c, .50), (1.44, A, c, .58), (1.8, A, c, .80), (2.6, A, c, 1.06)]
    colpo('fonte_vita', aperte(D3), piega=(-20, 0, 0), **B)
    colpo('ali_seta', aperte(D3 + '~'), piega=(-20, 0, 0), **B)
    colpo('ardore_fenice', [(0, A, TS, .04), (.20, A, TS, .16), (.44, A, TS, .30), (.62, A, T2, .06), (.86, A, T2, .24), (1.06, A, T2, .36), (1.24, A, T2, .43), (1.46, A, T2, .52), (1.9, A, T2, .72), (2.6, A, T2, .90)], piega=(-10, 0, 0), **B)
    colpo('scudo_giada', [(0, A, D3, .12), (.24, A, D3, .24), (.50, A, D3, .34), (.70, A, T2, .32), (.94, A, T2, .38), (1.16, A, T2, .45), (1.44, A, T2, .55), (1.9, A, T2, .74), (2.6, A, T2, .90)], piega=(-10, 0, 0), **B)
    return M
def frenando(q, t, corsa):
    """il braccio libero si distende e scende lungo il fianco con un arco solo, un palmo in fuori, così la mano esce dalla manica; il ventaglio si allarga appena dalla spalla e il polso sta fermo (31/12: il gomito piegato faceva della manica un moncherino)"""
    k = 1. if corsa else .45; a, b = finestra(t, .0, .14, .22, .60) * k, finestra(t, .08, .22, .30, .60) * k; return muovi(muovi(q, 'l', (4 * a, 9 * a), (30 * a, 6 * a)), 'r', (2 * b, 9 * b), (0, 0), (0, 0))
def raccolta(q):
    """i gomiti vicini ai fianchi, le mani appena fuori dalla gonna: larghi, di spalle, facevano una tenda (31/12)"""
    return muovi(muovi(q, 'l', (0, -7), (8, 5)), 'r', (0, -6), (0, 6))
def passi(sk, D, mosse):
    mosse = passi_(sk, D, mosse, lambda q, e, pr, c: sciolto(q, e, pr, 'r', 62, 14, (8, 6, 13)) if c == 'Sprint' else q, sta=raccolta, frena=frenando); F = Fonte(D + A); riposo = raccolta(misto(leggi(sk, F, 'Walk_F', .47), leggi(sk, F, 'Walk_F', .27)))
    for m in mosse:
        if m.nome == 'fermo': porta(m, lambda m, t: vive(riposo, t / m.durata, 0., .55))      # le braccia pendevano come attaccate al petto
    return mosse
