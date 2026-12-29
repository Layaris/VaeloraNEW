"""La Sciamana con il ventaglio (o la campana) nella destra e la mano sinistra libera, mossa da chi si muove davvero: stessa fonte e stesso metodo di vero_luna.py (clip CC0, CREDITS.md).
La guardia è quella di chi tiene pronta una magia, allo specchio: il braccio del ventaglio avanti, la mano vuota dietro. I cinque colpi: ventaglio largo da destra, rovescio, lancio da dietro la testa, giro su sé stessa, tutte e due le mani in cielo e poi giù.
Colpisce da lontano: il gioco non la sposta, quindi i passi dell'originale restano corti e tornano al posto."""
import numpy as np
import movimenti as mv
from movimenti import V, liscio
from vero import Fonte, leggi, fondi, passi as passi_, A, U1, U2
from vero_luna import Luna
from vero_due import presa
class Vento(Luna): lunga = .34
IN, SH, SI, EX = 'Spell_Simple_Enter~', 'Spell_Simple_Shoot~', 'Spell_Simple_Idle_Loop~', 'Spell_Simple_Exit~'
class Attesa(Vento):
    """la guardia: il braccio non è mai del tutto teso, respira"""
    def originale(s, sk, t): return fondi(leggi(sk, Fonte(mv.DATI + U1), SI, t), leggi(sk, Fonte(mv.DATI + U1), IN, .19), .5)
def serie(sk, D):
    from ventaglio import RITMI, CODA
    M = {}; f = lambda n: D + n; n, _ = Fonte(f(U1))[SI]; L = (n - 1) / 60
    G = M['guardia'] = Attesa('guardia', L, [(0, f(U1), SI, 0), (L, f(U1), SI, L)], ciclo=True, fps=30, strada=np.zeros(1200), entra=0.); G.campiona(sk); g = G.dove(0); mia = presa(G.scelte, 0); g_ = G.originale(sk, 0.)
    def colpo(n, pezzi, prima=None, ritmo=None, scia=(.24, .62), poi=(), **k):
        d, c = ritmo or RITMI[n.rstrip('cf')]; coda = k.pop('coda', CODA); guarda = k.pop('guarda', .6); x = M[n] = Vento(n, d, [(t * d, f(a), b, o) for t, a, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *poi], inizio=prima and M[prima].dove(M[prima].durata), fine=g, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .8), guardia=g_, prima=prima and M[prima], entra=k.pop('entra', .10), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), centro=k.pop('centro', (0, -.20)), **k); x.sguardo = guarda; x.tondo = True; x.campiona(sk); return x
    RA, RB, RC, OT, T2 = 'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'OverhandThrow', 'SS_TH_Charge02_Heavy'
    # finito un colpo il corpo sta già caricando il prossimo, che comincia dalla stessa posa: prima tornava quasi in guardia e le mani ripartivano di scatto (misurate in partita: ottanta chilometri all'ora)
    P1, P2, P3 = dict(piega=(-34, 0, 2), alto=.6), dict(piega=(-26, 0, 4), alto=.6), dict(piega=(-50, 0, -4), alto=.8)
    colpo('attacco1', [(0, U2, RA, .05), (.20, U2, RA, .15), (.40, U2, RA, .243), (.58, U2, RA, .32), (.66, U2, RB, .0), (1, U2, RB, .085), (1.22, U2, RA + '_Rec', .36), (1.6, U2, RA + '_Rec', .66)], entra=.16, sfuma_s=.05, **P1)
    colpo('attacco2', [(0, U2, RB, .085), (.20, U2, RB, .165), (.40, U2, RB, .243), (.58, U2, RB, .32), (.70, U2, OT, .08), (1, U2, OT, .17), (1.24, U2, RB + '_Rec', .55), (1.6, U2, RB + '_Rec', .80)], 'attacco1', entra=.04, sfuma_s=.05, sfumi={1: .24, 2: .09}, **P2)
    colpo('attacco3', [(0, U2, OT, .17), (.20, U2, OT, .265), (.40, U2, OT, .36), (.54, U2, OT, .43), (.72, U2, RC, .13), (1, U2, RC, .27), (1.24, U2, OT, .98), (1.7, U2, OT, 1.18)], 'attacco2', entra=.04, sfuma_s=.09, sfumi={1: .32}, **P3)
    colpo('attacco4', [(0, U2, RC, .27), (.16, U2, RC, .40), (.28, U2, RC, .54), (.40, U2, RC, .665), (.54, U2, RC, .755), (.70, A, T2, .02), (1, A, T2, .10), (1.24, U2, RC, 1.27), (1.7, U2, RC, 1.60)], 'attacco3', entra=.04, sfuma_s=.09, sfumi={1: .26, 2: .24}, posto=1.2, passo=.6)
    colpo('attacco5', [(0, A, T2, .10), (.14, A, T2, .21), (.28, A, T2, .325), (.34, A, T2, .37), (.40, A, T2, .42), (.50, A, T2, .485), (.60, A, T2, .56), (.68, A, T2, .69), (1, A, T2, .80), (1.5, A, T2, .91)], 'attacco4', entra=.04, posto=1.3, alto=.75)
    colpo('attacco3f', [(0, U2, OT, .17), (.20, U2, OT, .265), (.40, U2, OT, .36), (.54, U2, OT, .43), (.68, U2, RA, .03), (1, U2, RA, .10), (1.24, U2, OT, .98), (1.7, U2, OT, 1.18)], 'attacco2', entra=.04, sfuma_s=.09, sfumi={1: .26}, **P3)
    colpo('attacco1c', [(0, U2, RA, .10), (.20, U2, RA, .165), (.40, U2, RA, .243), (.58, U2, RA, .32), (.66, U2, RB, .0), (1, U2, RB, .085), (1.22, U2, RA + '_Rec', .36), (1.6, U2, RA + '_Rec', .66)], 'attacco3f', entra=.04, sfuma_s=.05, **P1)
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
    colpo('scintilla_sacra', [(0, U1, IN[:-1], .02), (.24, U1, IN[:-1], .16), (.50, U1, IN[:-1], .36), (.75, U1, IN[:-1], .45), (1.2, U1, IN[:-1], .50), (2.2, U1, IN[:-1], .54)], ritmo=(.5, .5), coda=.62, centro=(0, 0), esce=.80, **K)
    # le benedizioni: le due braccia salgono larghe verso il cielo, restano aperte respirando, poi scendono raccogliendo la luce sul petto (prima erano pose nostre)
    D3, TS, D1 = 'SS_DW_Light_Attack_03', 'SS_TH_Charge02_Start', 'SS_DW_Charge01_Heavy'
    B = dict(K, ritmo=(.5, .5), coda=.82, posto=1.2, entra=.16, sfuma_s=.14, alto=.85); aperte = lambda c: [(0, A, c, .08), (.22, A, c, .20), (.46, A, c, .31), (.72, A, c, .37), (1., A, c, .43), (1.2, A, c, .50), (1.44, A, c, .58), (1.8, A, c, .80), (2.6, A, c, 1.06)]
    colpo('fonte_vita', aperte(D3), piega=(-20, 0, 0), **B)
    colpo('ali_seta', aperte(D3 + '~'), piega=(-20, 0, 0), **B)
    colpo('ardore_fenice', [(0, A, TS, .04), (.20, A, TS, .16), (.44, A, TS, .30), (.62, A, T2, .06), (.86, A, T2, .24), (1.06, A, T2, .36), (1.24, A, T2, .43), (1.46, A, T2, .52), (1.9, A, T2, .72), (2.6, A, T2, .90)], piega=(-10, 0, 0), **B)
    colpo('scudo_giada', [(0, A, D3, .12), (.24, A, D3, .24), (.50, A, D3, .34), (.70, A, T2, .32), (.94, A, T2, .38), (1.16, A, T2, .45), (1.44, A, T2, .55), (1.9, A, T2, .74), (2.6, A, T2, .90)], piega=(-10, 0, 0), **B)
    return M
def passi(sk, D, mosse): return passi_(sk, D, mosse)
