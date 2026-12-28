"""L'Eclissario con la spada in una mano e la magia nell'altra, mosso da chi lo muove davvero: stessa fonte e stesso metodo di vero.py (clip CC0, CREDITS.md), con altri colpi.
La guardia è di fianco, la lama indietro e la mano vuota avanti verso il nemico; i primi due colpi sono un andata e ritorno dal basso, poi un affondo, un giro largo e un fendente."""
import numpy as np
import movimenti as mv
from movimenti import V, liscio
from vero import Vero, Fonte, leggi, fondi, passi as passi_, A, U1, U2
from vero_paio import Paio
from vero_due import presa
class Luna(Paio):
    """entra, esce: secondi per lasciare la guardia e per ritrovarla. viene: la posa da cui parte se non è la guardia (il colpo prima)."""
    lunga = .85; quali = 'l'      # il polso della spada si sceglie guardando tutta la mossa insieme (due_mani.py); la sinistra è libera
    def __init__(s, *a, prima=None, esce=.40, **k): super().__init__(*a, esce=esce, **k); s.prima = prima
    def originale(s, sk, t):
        q = Vero.originale(s, sk, t)
        if s.guardia is None: return q
        if s.entra and t < s.entra: q = fondi(s._da(sk, lambda t: s.prima.originale(sk, s.prima.durata + t) if s.prima else s.guardia, 0, t), q, float(liscio(0, s.entra, t)))
        return fondi(q, s._da(sk, lambda t: s.guardia, s.tot - s.esce / 2, t), float(liscio(s.tot - s.esce, s.tot - .02, t))) if t > s.tot - s.esce else q
    def _braccia(s, sk, *a): Paio._braccia(s, sk, *a); Vero._braccia(s, sk, *a)
    def _posa(s, sk, q, bac, pl, pr, t):
        k = (1. if s.prima else float(liscio(0, .14, t))) * (1 - float(liscio(s.tot - s.esce, s.tot - .02, t))); pg, s.piega = s.piega, tuple(np.array(s.piega, float) * k)      # busto: raddrizza o piega l'originale solo durante il colpo
        if s.prima and t < .16: w = float(liscio(0, .16, t)); s.piega = tuple(np.array(s.prima.piega, float) * (1 - w) + np.array(pg, float) * w)
        try: return super()._posa(sk, q, bac, pl, pr, t)
        finally: s.piega = pg
def serie(sk, D):
    from eclissario import RITMI, CODA
    M = {}; f = lambda n: D + n; SI = 'Sword_Idle'; n, _ = Fonte(f(U1))[SI]; g_ = leggi(sk, Fonte(f(U1)), SI, 0.); L = (n - 1) / 60 * 1.5
    G = M['guardia'] = Luna('guardia', L, [(0, f(U1), SI, 0), (L, f(U1), SI, (n - 1) / 60)], ciclo=True, fps=30, strada=np.zeros(1200), entra=0.); G.campiona(sk); g = G.dove(0); mia = presa(G.scelte, 0)
    def colpo(n, pezzi, prima=None, ritmo=None, scia=(.25, .60), poi=(), **k):
        re = k.pop('regge', ()); d, c = ritmo or RITMI[n]; coda = k.pop('coda', CODA); x = M[n] = Luna(n, d, [(t * d, f(a), b, o) for t, a, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *poi], inizio=prima and M[prima].dove(M[prima].durata), fine=g, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .8), guardia=g_, prima=prima and M[prima], entra=k.pop('entra', .10), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), **k); x.regge = re; x.campiona(sk); return x
    RA, RB, C2, C1, RO = 'Sword_Regular_A', 'Sword_Regular_B', 'SS_Main_Charge02_Heavy', 'SS_Main_Charge01_Heavy', 'SS_Main_Roll_Attack'
    # finito il taglio comincia subito il caricamento del colpo dopo, scelto perché parte dalla posa in cui finisce quello prima: niente attese (Daniele, 27/12: "a scatti")
    SA, RC = 'Sword_Attack', 'Sword_Regular_C'
    colpo('attacco1', [(0, U2, RA, .06), (.20, U2, RA, .15), (.40, U2, RA, .243), (.58, U2, RA, .325), (.66, U2, RB, .0), (1, U2, RB, .085), (1.22, U2, RA + '_Rec', .36), (1.6, U2, RA + '_Rec', .55)], piega=(-30, 0, 4), alto=.5, sfuma_s=.05, centro=(0, -0.30), regge=[(.62, 1.05, 'r')])
    colpo('attacco2', [(0, U2, RB, .085), (.20, U2, RB, .165), (.40, U2, RB, .243), (.58, U2, RB, .32), (.70, A, RO, .06), (1, A, RO, .27), (1.24, U2, RB + '_Rec', .55), (1.6, U2, RB + '_Rec', .80)], 'attacco1', piega=(-28, 0, 4), alto=.5, sfuma_s=.09, entra=.04, centro=(0, -0.32), regge=[(0, .20, 'r'), (.62, 1.05, 'r')])
    colpo('attacco3', [(0, A, RO, .27), (.22, A, RO, .345), (.40, A, RO, .42), (.56, A, RO, .50), (.68, U1, SA, .08), (1, U1, SA, .24), (1.22, A, RO, .64), (1.6, A, RO, .76)], 'attacco2', entra=.04, sfuma_s=.12, centro=(0, -0.20), regge=[(0, .16, 'r'), (.64, 1.05, 'l')])
    colpo('attacco4', [(0, U1, SA, .24), (.18, U1, SA, .32), (.30, U1, SA, .375), (.40, U1, SA, .425), (.56, U1, SA, .505), (.68, U2, RC, .235), (1, U2, RC, .31), (1.24, U1, SA, .90), (1.8, U1, SA, 1.1)], 'attacco3', entra=.04, sfuma_s=.09, centro=(0, -0.28), regge=[(0, .18, 'l')])
    colpo('attacco5', [(0, U2, RC, .31), (.14, U2, RC, .41), (.28, U2, RC, .55), (.40, U2, RC, .665), (.54, U2, RC, .755), (.62, U2, RC, .84), (.70, U2, RC, 1.12), (1, U2, RC, 1.32), (1.52, U2, RC, 1.60)], 'attacco4', entra=.04, scia=(.28, .54), posto=1.2, centro=(0, -.12), passo=.6)      # il quarto lascia il corpo girato: il quinto continua lo stesso giro e finisce dall'alto
    # le abilità: tempi e istanti della simulazione (gioco/azioni.ts). La magia parte dalla mano vuota, la spada resta indietro
    SP, ZS, SA, RC = 'Spell_Simple_Enter', 'Zombie_Scratch', 'Sword_Attack', 'Sword_Regular_C'; K = dict(coda=.62, tiene=.95)
    colpo('morso_ombra', [(0, A, RO, .22), (.30, A, RO, .31), (.545, A, RO, .42), (.76, A, RO, .515), (1.1, A, RO, .62), (2.1, A, RO, .76)], ritmo=(.55, .545), scia=(.38, .80), **K)
    colpo('artiglio_spettrale', [(0, U2, ZS, .30), (.22, U2, ZS, .46), (.38, U2, ZS, .53), (.50, U2, ZS, .60), (.64, U2, ZS, .68), (1, U2, ZS, .86), (2., U2, ZS, 1.25)], ritmo=(.6, .50), scia=(.36, .70), esce=.56, **K)
    colpo('balzo_infernale', [(0, U2, RC, .46), (.20, U2, RC, .52), (.34, U2, RC, .60), (.43, U2, RC, .665), (.56, U2, RC, .75), (.68, U2, RC, .82), (.80, U2, RC, 1.08), (1.2, U2, RC, 1.32), (1.85, U2, RC, 1.62)], ritmo=(.7, .43), scia=(.30, .52), salto=(.10 * .7, .43 * .7, .55), posto=.44 * .7, entra=.16, centro=(0, -.12), **K)
    colpo('esplosione_ombra', [(0, U2, RC, .04), (.20, U2, RC, .11), (.36, U2, RC, .19), (.50, U2, RC, .27), (.80, U2, RC, .45), (1., U2, RC, .575), (1.18, U2, RC, .69), (1.30, U2, RC, .80), (1.40, U2, RC, 1.08), (1.85, U2, RC, 1.45)], ritmo=(.7, .50), scia=(.22, .80), posto=1.3, passo=.6, salto=(.04, .60, .10), centro=(0, -.10), esce=.26, **K)
    colpo('globo_vuoto', [(0, U1, SP, .02), (.24, U1, SP, .14), (.50, U1, SP, .34), (.75, U1, SP, .44), (1.2, U1, SP, .50), (2.2, U1, SP, .54)], ritmo=(.5, .50), scia=None, esce=.56, **K)
    colpo('fuoco_vuoto', [(0, U2, 'OverhandThrow', .05), (.22, U2, 'OverhandThrow', .18), (.38, U2, 'OverhandThrow', .28), (.50, U2, 'OverhandThrow', .36), (.62, U2, 'OverhandThrow', .43), (1, U2, 'OverhandThrow', .62), (1.8, U2, 'OverhandThrow', 1.0)], ritmo=(.7, .50), scia=(.40, .64), **K)
    colpo('spiriti_vendicativi', [(0, U1, SA, .10), (.24, U1, SA, .26), (.40, U1, SA, .36), (.50, U1, SA, .42), (.62, U1, SA, .50), (.80, U1, SA, .72), (1.2, U1, SA, .88), (2., U1, SA, 1.12)], ritmo=(.6, .50), scia=(.36, .66), **K)
    return M
def passi(sk, D, mosse): return passi_(sk, D, mosse)
