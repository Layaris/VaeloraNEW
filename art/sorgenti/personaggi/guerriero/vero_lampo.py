"""Il Ninja con la spada, mosso da chi lo muove davvero: i colpi che l'animatore ha fatto con la mano sinistra, allo specchio (`~`, vero.py). Così non somigliano a quelli del Guerriero né dell'Eclissario.
Sono una serie sola: ogni colpo finisce dove comincia quello dopo. 1 piatto da destra, 2 di rovescio, 3 dall'alto di traverso, 4 rovescio corto dal fianco, 5 stoccata lunga con tutto il corpo dietro.
Guardia, passi e colpi subiti restano i suoi (spada_ninja.py). Clip CC0, CREDITS.md."""
import numpy as np
import movimenti as mv
from vero import A
from vero_due import da_mossa, presa
from vero_luna import Luna
def serie(sk, D, G):
    from spada_ninja import RITMI, CODA
    M = {}; f = D + A; W, _ = G.campiona(sk); P = {n: v for n, v in G.info[0]['P'].items()}; pg = {k: np.array(G.pose[0][k], float) for k in ('pl', 'pr')}; g = da_mossa(sk, W[0], P, pg); fine = dict(b=g.bac.copy(), **{k: v.copy() for k, v in pg.items()}); mia = {'r': (np.asarray(G.pose[0]['e_r'], float), 0.), 'l': (np.asarray(G.pose[0]['e_l'], float), 0.)}
    def colpo(n, pezzi, prima=None, scia=(.25, .62), **k):
        d, c = k.pop('ritmo', None) or RITMI[n]; coda = k.pop('coda', CODA); x = M[n] = Luna(n, d, [(t * d, f, b, o) for t, b, o in pezzi], coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *k.pop('poi', ())], inizio=prima and M[prima].dove(M[prima].durata), fine=fine, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .6), guardia=g, prima=prima and M[prima], entra=k.pop('entra', .10), esce=k.pop('esce', .40), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), passo=k.pop('passo', .7), centro=k.pop('centro', (0, -.20)), tagli={'r': [scia]}, **k); x.campiona(sk); return x
    L1, L2, L3, RA, H1 = 'SS_Off_Light_Attack_01~', 'SS_Off_Light_Attack_02~', 'SS_Off_Light_Attack_03~', 'SS_Off_Run_Attack~', 'SS_Off_Charge01_Heavy~'
    colpo('attacco1', [(0, L1, .12), (.18, L1, .31), (.29, L1, .39), (.40, L1, .465), (.54, L1, .55), (.70, L1, .73), (1, L1, .84), (1.84, L1, 1.0)])
    colpo('attacco2', [(0, L2, .13), (.17, L2, .31), (.28, L2, .375), (.40, L2, .455), (.55, L2, .55), (.70, L2, .72), (1, L2, .82), (1.84, L2, 1.0)], 'attacco1')
    colpo('attacco3', [(0, L3, .10), (.18, L3, .30), (.29, L3, .385), (.40, L3, .465), (.55, L3, .56), (.70, L3, .74), (1, L3, .84), (1.7, L3, 1.02)], 'attacco2')
    colpo('attacco4', [(0, RA, .24), (.18, RA, .415), (.28, RA, .455), (.40, RA, .515), (.52, RA, .57), (.68, RA, .70), (1, RA, .80), (1.75, RA, .94)], 'attacco3')
    colpo('attacco5', [(0, H1, .18), (.18, H1, .39), (.28, H1, .455), (.40, H1, .545), (.52, H1, .61), (.66, H1, .74), (1, H1, .88), (1.52, H1, 1.02)], 'attacco4', scia=(.20, .56))
    return M
