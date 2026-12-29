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
        va, re = k.pop('continua', False), k.pop('regge', ()); d, c = k.pop('ritmo', None) or RITMI[n.rstrip('cf')]; coda = k.pop('coda', CODA); x = M[n] = Luna(n, d, [(t * d, f, b, o) for t, b, o in pezzi], coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *k.pop('poi', ())], inizio=prima and M[prima].dove(M[prima].durata), fine=fine, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .6), guardia=g, prima=prima and M[prima], entra=k.pop('entra', .10), esce=k.pop('esce', .40), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), passo=k.pop('passo', .7), centro=k.pop('centro', (0, -.20)), tagli={'r': [scia]}, **k); x.continua, x.regge, x.sguardo = va, re, .6; x.tondo = True; x.campiona(sk); return x
    L1, L2, L3, RA, H1 = 'SS_Off_Light_Attack_01~', 'SS_Off_Light_Attack_02~', 'SS_Off_Light_Attack_03~', 'SS_Off_Run_Attack~', 'SS_Off_Charge01_Heavy~'
    # finito il taglio comincia subito il caricamento del colpo dopo, che nell'originale parte dalla stessa posa: niente attese (Daniele, 27/12: "a scatti")
    colpo('attacco1', [(0, L1, .12), (.18, L1, .31), (.29, L1, .39), (.40, L1, .465), (.58, L1, .58), (.74, L2, .060), (1, L2, .245), (1.20, L1, .88), (1.84, L1, 1.0)], passo=.4, sfuma_s=.14, continua=True, regge=[(.62, 1.05, 'r')])
    colpo('attacco2', [(0, L2, .245), (.18, L2, .345), (.28, L2, .375), (.40, L2, .455), (.57, L2, .575), (.73, L3, .060), (1, L3, .245), (1.20, L2, .88), (1.84, L2, 1.0)], 'attacco1', entra=.03, passo=.4, sfuma_s=.14, continua=True, regge=[(0, .20, 'r'), (.62, 1.05, 'l')])
    colpo('attacco3', [(0, L3, .245), (.18, L3, .345), (.29, L3, .39), (.40, L3, .465), (.56, L3, .595), (.62, RA, .19), (1, RA, .32), (1.20, L3, .92), (1.7, L3, 1.02)], 'attacco2', entra=.03, passo=.4, sfuma_s=.06, continua=True, regge=[(0, .20, 'l')])
    colpo('attacco4', [(0, RA, .32), (.18, RA, .42), (.28, RA, .455), (.40, RA, .515), (.52, RA, .57), (.62, RA, .66), (1, RA, .80), (1.75, RA, .94)], 'attacco3', entra=.03)
    colpo('attacco5', [(0, H1, .18), (.18, H1, .39), (.28, H1, .455), (.40, H1, .545), (.52, H1, .61), (.66, H1, .74), (1, H1, .88), (1.52, H1, 1.02)], 'attacco4', scia=(.20, .56))
    colpo('attacco3f', [(0, L3, .245), (.18, L3, .345), (.29, L3, .39), (.40, L3, .465), (.56, L3, .595), (.64, L1, .12), (1, L1, .24), (1.20, L3, .92), (1.7, L3, 1.02)], 'attacco2', entra=.03, passo=.4, sfuma_s=.06, sfumi={1: .24}, continua=True, regge=[(0, .20, 'l')])
    colpo('attacco1c', [(0, L1, .24), (.18, L1, .335), (.29, L1, .395), (.40, L1, .465), (.58, L1, .58), (.74, L2, .060), (1, L2, .245), (1.20, L1, .88), (1.84, L1, 1.0)], 'attacco3f', entra=.03, passo=.4, sfuma_s=.14, continua=True, regge=[(.62, 1.05, 'r')])
    return M
