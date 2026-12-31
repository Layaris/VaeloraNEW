"""L'Eclissario con la spada in una mano e la magia nell'altra, mosso da chi lo muove davvero: stessa fonte e stesso metodo di vero.py (clip CC0, CREDITS.md), con altri colpi.
La guardia è di fianco, la lama indietro e la mano vuota avanti verso il nemico; i primi due colpi sono un andata e ritorno dal basso, poi un affondo, un giro largo e un fendente."""
import numpy as np
import movimenti as mv
from movimenti import V, liscio, norm, rz
from vero import Vero, Posa, Fonte, leggi, fondi, passi as passi_, ricuci as ricuci_, finita, gira_verso, al_fianco, finestra, muovi, braccio, A, U1, U2
from vero_paio import Paio
from vero_due import presa
def tieni_spada(q, g):
    """La magia è della mano sinistra: il corpo fa il gesto, la destra tiene la spada come in guardia e gira con il petto."""
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); X = q.D['spine_03'] @ g.D['spine_03'].T
    for k in ('clavicle_r', 'upperarm_r', 'hand_r'): p.D[k] = X @ g.D[k]
    p.braccio_r = tuple(X @ x for x in g.braccio_r); p.lama_r = tuple(X @ x for x in g.lama_r); return p
class Luna(Paio):
    """entra, esce: secondi per lasciare la guardia e per ritrovarla. viene: la posa da cui parte se non è la guardia (il colpo prima)."""
    lunga = .85; magia = False; quali = 'l'      # il polso della spada si sceglie guardando tutta la mossa insieme (due_mani.py); la sinistra è libera
    def __init__(s, *a, prima=None, esce=.40, **k): super().__init__(*a, esce=esce, **k); s.prima = prima
    def originale(s, sk, t):
        q = Vero.originale(s, sk, t)
        if s.magia: q = tieni_spada(q, s.guardia)
        if s.guardia is None: return q
        if s.entra and t < s.entra: q = fondi(s._da(sk, lambda t: s.prima.originale(sk, s.prima.durata + t) if s.prima else s.guardia, 0, t), q, float(liscio(0, s.entra, t)), s.ricorda('entra', t))
        return fondi(q, s._da(sk, lambda t: s.guardia, s.tot - s.esce / 2, t), float(liscio(s.tot - s.esce, s.tot - .02, t)), s.ricorda('esce', t, lambda: (Vero.originale(s, sk, s.tot - s.esce / 2), s.guardia))) if t > s.tot - s.esce else q
    def _braccia(s, sk, *a): Paio._braccia(s, sk, *a); Vero._braccia(s, sk, *a)
    def _posa(s, sk, q, bac, pl, pr, t):
        k = 1. if s.ciclo else (1. if s.prima else float(liscio(0, .14, t))) * (1 - float(liscio(s.tot - s.esce, s.tot - .02, t))); pg, s.piega = s.piega, tuple(np.array(s.piega, float) * k)      # busto: raddrizza o piega l'originale solo durante il colpo
        if s.prima and t < .16: w = float(liscio(0, .16, t)); s.piega = tuple(np.array(s.prima.piega, float) * (1 - w) + np.array(pg, float) * w)
        try: return super()._posa(sk, q, bac, pl, pr, t)
        finally: s.piega = pg
def serie(sk, D):
    from eclissario import RITMI, CODA
    M = {}; f = lambda n: D + n; SI = 'Sword_Idle'; n, _ = Fonte(f(U1))[SI]; g_ = leggi(sk, Fonte(f(U1)), SI, 0.); L = (n - 1) / 60 * 1.5
    G = M['guardia'] = Luna('guardia', L, [(0, f(U1), SI, 0), (L, f(U1), SI, (n - 1) / 60)], ciclo=True, fps=30, strada=np.zeros(1200), entra=0., piega=(-14, 0, -20)); W, X = G.campiona(sk); g_ = G.finale = finita(sk, W[0], X[0]);      # il petto e lo sguardo salgono: guardava per terra davanti ai piedi (29/12)
    g = G.dove(0); mia = presa(G.scelte, 0)
    def colpo(n, pezzi, prima=None, ritmo=None, scia=(.25, .60), poi=(), **k):
        re = k.pop('regge', ()); mg = k.pop('magia', False); d, c = ritmo or RITMI[n.rstrip('cfv')]; coda = k.pop('coda', CODA); x = M[n] = Luna(n, d, [(t * d, f(a), b, o) for t, a, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *poi], inizio=prima and M[prima].dove(M[prima].durata), fine=g, colpo=c * d, tiene=k.pop('tiene', .80) * d, alto=k.pop('alto', .8), guardia=g_, prima=prima and M[prima], entra=k.pop('entra', .10), capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), **k); x.regge = re; x.magia = mg; x.campiona(sk); return x
    RA, RB, C2, C1, RO = 'Sword_Regular_A', 'Sword_Regular_B', 'SS_Main_Charge02_Heavy', 'SS_Main_Charge01_Heavy', 'SS_Main_Roll_Attack'
    # finito il taglio comincia subito il caricamento del colpo dopo, scelto perché parte dalla posa in cui finisce quello prima: niente attese (Daniele, 27/12: "a scatti")
    SA, RC = 'Sword_Attack', 'Sword_Regular_C'
    colpo('attacco1', [(0, U2, RA, .06), (.20, U2, RA, .15), (.40, U2, RA, .243), (.58, U2, RA, .325), (.66, U2, RB, .0), (1, U2, RB, .085), (1.22, U2, RA + '_Rec', .36), (1.6, U2, RA + '_Rec', .55)], piega=(-30, 0, 4), alto=.5, sfuma_s=.05, sfumi={2: .22}, centro=(0, -0.30), regge=[(.62, 1.05, 'r')])
    colpo('attacco2', [(0, U2, RB, .085), (.20, U2, RB, .165), (.40, U2, RB, .243), (.58, U2, RB, .32), (.70, A, RO, .12), (1, A, RO, .27), (1.24, U2, RB + '_Rec', .55), (1.6, U2, RB + '_Rec', .80)], 'attacco1', piega=(-28, 0, 4), alto=.5, sfuma_s=.09, sfumi={1: .24, 2: .22}, entra=.04, centro=(0, -0.32), regge=[(0, .20, 'r'), (.62, 1.05, 'r')])
    colpo('attacco3', [(0, A, RO, .27), (.22, A, RO, .345), (.40, A, RO, .42), (.56, A, RO, .50), (.74, U1, SA, .215), (1, U1, SA, .24), (1.22, A, RO, .64), (1.6, A, RO, .76)], 'attacco2', entra=.04, sfuma_s=.12, sfumi={1: .34, 2: .22}, centro=(0, -0.20), regge=[(0, .16, 'r'), (.64, 1.05, 'l')])
    colpo('attacco4', [(0, U1, SA, .24), (.18, U1, SA, .315), (.30, U1, SA, .375), (.40, U1, SA, .425), (.56, U1, SA, .505), (.68, U2, RC, .235), (1, U2, RC, .31), (1.24, U1, SA, .90), (1.8, U1, SA, 1.1)], 'attacco3', entra=.04, sfuma_s=.09, sfumi={2: .20}, centro=(0, -0.28), regge=[(0, .18, 'l')])
    colpo('attacco5', [(0, U2, RC, .31), (.14, U2, RC, .41), (.28, U2, RC, .55), (.40, U2, RC, .665), (.54, U2, RC, .755), (.62, U2, RC, .84), (.70, U2, RC, 1.12), (1, U2, RC, 1.32), (1.52, U2, RC, 1.60)], 'attacco4', entra=.04, scia=(.28, .54), posto=1.2, centro=(0, -.12), passo=.6)      # il quarto lascia il corpo girato: il quinto continua lo stesso giro e finisce dall'alto
    colpo('attacco3f', [(0, A, RO, .27), (.22, A, RO, .345), (.40, A, RO, .42), (.56, A, RO, .50), (.66, U2, RA, .03), (1, U2, RA, .10), (1.22, A, RO, .64), (1.6, A, RO, .76)], 'attacco2', entra=.04, sfuma_s=.12, sfumi={1: .28, 2: .22}, centro=(0, -0.20), regge=[(0, .16, 'r'), (.64, 1.05, 'l')])
    # chi si ferma dopo un colpo ritrova la guardia in due decimi abbondanti (30/12): il ritorno cambiava movimento in tre fotogrammi e la mano faceva 25 metri al secondo
    # un giro sì e uno no la chiusura cambia: la lama sale sopra la testa e apre in diagonale fino a terra
    colpo('attacco3v', [(0, A, RO, .27), (.10, U1, SA, .27), (.20, U1, SA, .33), (.30, U1, SA, .38), (.40, U1, SA, .43), (.56, U1, SA, .51), (.68, U2, RA, .03), (1, U2, RA, .10), (1.22, U1, SA, .90), (1.6, U1, SA, 1.1)], 'attacco2', entra=.04, sfuma_s=.12, sfumi={2: .28, 3: .22}, centro=(0, -0.20), regge=[(0, .16, 'r'), (.66, 1.05, 'l')])
    colpo('attacco1c', [(0, U2, RA, .10), (.20, U2, RA, .165), (.40, U2, RA, .243), (.58, U2, RA, .325), (.66, U2, RB, .0), (1, U2, RB, .085), (1.22, U2, RA + '_Rec', .36), (1.6, U2, RA + '_Rec', .55)], 'attacco3f', entra=.04, piega=(-30, 0, 4), alto=.5, sfuma_s=.05, sfumi={2: .22}, centro=(0, -0.30), regge=[(.62, 1.05, 'r')])
    # le abilità: tempi e istanti della simulazione (gioco/azioni.ts). La magia parte dalla mano vuota, la spada resta indietro
    SP, ZS, SA, RC = 'Spell_Simple_Enter', 'Zombie_Scratch', 'Sword_Attack', 'Sword_Regular_C'; K = dict(coda=.62, tiene=.95)
    colpo('morso_ombra', [(0, A, RO, .22), (.30, A, RO, .31), (.545, A, RO, .42), (.74, A, RO, .515), (1., A, RO, .64), (2.1, A, RO, .76)], ritmo=(.55, .545), scia=(.38, .80), **K)
    PU, LA, GL, FU = 'pugni.json', 'FW_Off_LightAttack02', 'FW_Off_Charge01_Heavy', 'FW_Off_Roll_Attack'      # l'artiglio strappa di rovescio con un passo; il globo si carica dietro la spalla e si spinge; il fuoco si raccoglie da terra e si lancia (29/12: prima graffiava e lanciava la mano della spada)
    colpo('artiglio_spettrale', [(0, PU, LA, .10), (.20, PU, LA, .20), (.36, PU, LA, .29), (.50, PU, LA, .365), (.62, PU, LA, .43), (.85, PU, LA, .55), (1.2, PU, LA, .70), (1.8, PU, LA, .92)], ritmo=(.6, .50), scia=(.36, .70), esce=.44, magia=True, piega=(6, 0, 0), centro=(0, -.18), **K)
    colpo('balzo_infernale', [(0, U2, RC, .46), (.20, U2, RC, .52), (.34, U2, RC, .60), (.43, U2, RC, .665), (.56, U2, RC, .75), (.68, U2, RC, .82), (.80, U2, RC, 1.08), (1.2, U2, RC, 1.32), (1.85, U2, RC, 1.62)], ritmo=(.7, .43), scia=(.30, .52), salto=(.10 * .7, .43 * .7, .55), posto=.44 * .7, entra=.16, centro=(0, -.12), **K)
    colpo('esplosione_ombra', [(0, U2, RC, .04), (.20, U2, RC, .11), (.36, U2, RC, .19), (.50, U2, RC, .27), (.80, U2, RC, .45), (1., U2, RC, .575), (1.18, U2, RC, .69), (1.30, U2, RC, .80), (1.40, U2, RC, 1.08), (1.85, U2, RC, 1.45)], ritmo=(.7, .50), scia=(.22, .80), posto=1.3, passo=.6, salto=(.04, .60, .10), centro=(0, -.10), esce=.26, **K)
    colpo('globo_vuoto', [(0, PU, GL, .02), (.20, PU, GL, .14), (.34, PU, GL, .26), (.50, PU, GL, .41), (.62, PU, GL, .48), (.86, PU, GL, .58), (1.35, PU, GL, .74), (2.0, PU, GL, .96)], ritmo=(.5, .50), scia=None, esce=.46, magia=True, piega=(-6, 0, 0), centro=(0, -.16), **K)
    colpo('fuoco_vuoto', [(0, PU, FU, .06), (.18, PU, FU, .20), (.36, PU, FU, .37), (.50, PU, FU, .52), (.60, PU, FU, .57), (.80, PU, FU, .64), (1.15, PU, FU, .76), (1.7, PU, FU, .96)], ritmo=(.7, .50), scia=(.40, .64), esce=.46, magia=True, centro=(0, -.18), **K)
    colpo('spiriti_vendicativi', [(0, U1, SA, .10), (.24, U1, SA, .26), (.40, U1, SA, .36), (.50, U1, SA, .42), (.62, U1, SA, .50), (.80, U1, SA, .72), (1.2, U1, SA, .88), (2., U1, SA, 1.12)], ritmo=(.6, .50), scia=(.36, .66), **K)
    # i potenziamenti: la lama sale con due mani e il palmo l'accende; il guscio si apre da raccolto; il velo scende dalle braccia larghe; l'alba si prende dal cielo (prima erano pose nostre)
    TS, T2, D3, DR = 'SS_TH_Charge02_Start', 'SS_TH_Charge02_Heavy', 'SS_DW_Light_Attack_03', 'SS_DW_Roll_Attack'; B = dict(coda=.74, tiene=.95, ritmo=(.5, .75), scia=None, posto=1.2, entra=.16, sfuma_s=.14, esce=.5, alto=.85, centro=(0, -.12))
    scende = [(1.10, A, T2, .34), (1.30, A, T2, .425), (1.50, A, T2, .52), (1.9, A, T2, .72), (2.5, A, T2, .90)]; larghe = lambda c: [(0, A, c, .06), (.26, A, c, .17), (.54, A, c, .28), (.75, A, c, .345), (1.02, A, c, .41), (1.24, A, c, .49), (1.5, A, c, .58), (1.9, A, c, .80), (2.5, A, c, 1.06)]
    colpo('lama_vorace', [(0, A, TS, .02), (.24, A, TS, .085), (.50, A, TS, .115), (.80, A, TS, .14), (1.08, A, TS, .165), (1.34, A, T2, .455), (1.6, A, T2, .54), (1.95, A, T2, .74), (2.5, A, T2, .90)], piega=(-8, 0, 0), **B)
    colpo('guscio_ombra', [(0, A, DR, .04), (.30, A, DR, .13), (.56, A, DR, .24), (.75, A, DR, .31), (.98, A, DR, .39), (1.24, A, DR, .46), (1.6, A, DR, .56), (2., A, DR, .70), (2.5, A, DR, .84)], piega=(-6, 0, 0), **B)
    colpo('velo_cinereo', larghe(D3 + '~'), piega=(-20, 0, 0), **B)
    colpo('patto_sangue', [(0, A, D3, .08), (.28, A, D3, .20), (.56, A, D3, .32), (.80, A, T2, .28), *scende], piega=(-14, 0, 0), **B)
    # il salto: raccolto come un gatto, la mano vuota aperta di lato e la spada come in guardia
    JS, JL = 'NinjaJump_Start', 'NinjaJump_Land'; colpo('salto', [(0, U1, SI, 0), (.05, U2, JS, .11), (.17, U2, JS, .29), (.42, U2, JS, .60), (.62, U2, JS, .92), (.72, U2, JL, .0), (.79, U2, JL, .10), (.90, U2, JL, .24), (1.10, U2, JL, .50), (1.356, U2, JL, .88)], ritmo=(.90, .5), coda=.32, esce=.36, tiene=.98, scia=None, sfuma_s=.10, alto=1., magia=True); M['salto'].eventi = [(.02, 'passo'), (.73, 'passo')]
    return M
DIETRO = 1.
def portamento(q, e, prima, c):
    """L'Eclissario non cammina come il Guerriero: la mano vuota sta davanti all'anca, aperta, pronta a prendere l'ombra, e il ferro va basso e in fuori; correndo il braccio vuoto pompa contro la gamba, più basso e aperto di quello del Guerriero, e l'avambraccio arriva dopo (30/12: restava largo e fermo per tutta la corsa). e: da -1 (sinistro avanti) a 1."""
    q = al_fianco(q, e, prima, c, (56, 40), (9, -24), -.55); p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); S = q.D['spine_03']; r = np.radians; corsa = c == 'Sprint'      # il ferro dondola col braccio e arriva dopo, basso e largo (30/12): prima il pugno era fermo all'anca
    u, v = (norm(V(.30, .20, -.93)), norm(V(.10, -.66, -.52))) if corsa else (norm(V(.34, .16, -.93)), norm(V(.10, -.86, -.50))); k, h = (-38., -26.) if corsa else (-6., -7.)
    die = max(0., -DIETRO * e) if corsa else 0.      # correndo il gomito tira indietro davvero e l'avambraccio si apre: la mano passa oltre l'anca, prima ci si fermava accanto (30/12, quattordicesimo giro)
    u, v = S @ mv.rx(r(k * e + 14 * die)) @ u, S @ mv.rx(r(k * e * .5 + h * prima + 30 * die)) @ v; a, b, w = q.braccio_l; A1, B1 = gira_verso(a, u, 1), gira_verso(b, v, 1); d = norm(u + v * .9); x = u - d * (u @ d)
    p.D['upperarm_l'] = A1 @ q.D['upperarm_l']; p.D['hand_l'] = B1 @ q.D['hand_l']; p.lama_l = tuple(B1 @ z for z in q.lama_l); p.braccio_l = (u, v, x * .3)
    return p
def in_piedi(q):
    """L'Eclissario a riposo (31/12): la lama scende quasi dritta accanto alla gamba, un poco indietro e in fuori; la mano vuota pende davanti all'anca."""
    return braccio(braccio(q, 'r', (-.24, .16, -.96), (-.18, -.20, -.96), (-.60, -.34, -.72), (-.1, .3, -.9)), 'l', (.22, .10, -.97), (.10, -.32, -.94))
def gesto(q, u):
    """Una volta per giro la mano vuota sale all'altezza della cintura, in fuori, col palmo in su: guarda l'ombra che ci si raccoglie e la lascia cadere (31/12)."""
    a = finestra(u, .33, .44, .53, .65); return muovi(q, 'l', (-4 * a, 24 * a), (-62 * a, 26 * a), (-10 * a, 0))
def frenando(q, t, corsa):
    """si ferma come chi ha un mantello: la mano vuota resta bassa e indietro, il palmo a terra; il ferro striscia in fuori e rientra"""
    k = 1. if corsa else .45; a, b = finestra(t, .03, .17, .24, .56) * k, finestra(t, .10, .26, .32, .62) * k; return muovi(muovi(q, 'l', (24 * a, 15 * a), (10 * a, 0), (-16 * a, 0)), 'r', (0, 10 * b), (0, 4 * b), (8 * b, 10 * b))
def passi(sk, D, mosse): return passi_(sk, D, mosse, portamento, gesto, in_piedi, frenando)
def ricuci(sk, G, mosse):      # la schivata è un balzo radente con una piroetta: il ferro e il mantello restano indietro e disegnano il giro. Prima in aria era una posa ferma
    M = ricuci_(sk, G, mosse, vola=(.03, .30, .20), avvita=(.03, .31, -360, .5))
    if 'colpito_forte' in M: M['colpito_forte'].cala_ = (46, -16), (44, -14), .26
    if 'colpito' in M: M['colpito'].cala_ = (24, -8), (20, -6), .14
    return M
