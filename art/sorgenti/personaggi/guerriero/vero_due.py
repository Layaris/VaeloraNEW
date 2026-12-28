"""Lo spadone con i movimenti di chi lo muove davvero: stessa fonte e stesso metodo di vero.py (clip SS_TH, CC0, CREDITS.md), ma il ferro sta in due mani.
Il corpo, i passi e la strada dell'elsa sono dell'animatore; pugni, polsi e gomiti si scelgono guardando tutta la mossa insieme (due_mani.py), così la mano sinistra non lascia mai l'elsa.
Si parte dalla guardia nostra e ci si torna."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, norm, liscio
from vero import Vero, Posa, fondi, porta_a, A, DORSO
def da_mossa(sk, W, P, piedi):
    """Una posa delle nostre, scritta come se l'avesse data l'animatore: serve per partire dalla guardia e tornarci."""
    q = Posa(); H = sk.H; q.bac = P['pelvis'] - H('pelvis'); q.D = {n: W[n] for n in (*DORSO, *(a + l for l in 'lr' for a in ('clavicle_', 'upperarm_', 'thigh_', 'hand_', 'foot_', 'ball_')))}
    for l in 'lr':
        for a, b, c, n in (('upperarm_', 'lowerarm_', 'hand_', 'braccio_'), ('thigh_', 'calf_', 'foot_', 'gamba_')):
            x, y, z = P[a + l], P[b + l], P[c + l]; d = norm(z - x); setattr(q, n + l, (norm(y - x), norm(z - y), (y - x) - d * ((y - x) @ d)))
        q.__dict__['piede_' + l] = np.array(piedi['p' + l], float); lat, dm = sk.mano[l]; q.__dict__['lama_' + l] = (norm(W['presa_' + l] @ lat), norm(W['presa_' + l] @ dm))
    return q
class Due(Vero):
    """entra, esce: secondi per lasciare la guardia e per ritrovarla. terra: quanto la punta può scendere (metri; negativo: entra nel suolo), dove lo dice `pianta` = (da, a) in frazioni."""
    due = True; continua = True; scelte = None
    def __init__(s, *a, capi=(None, None), guardia=None, entra=.0, esce=.42, terra=.05, pianta=None, filo=1., **k): s.filo = filo; super().__init__(*a, **k); s.capi, s.guardia, s.entra, s.esce, s.terra, s.pianta = capi, guardia, entra, esce, terra, pianta
    def originale(s, sk, t):
        q = super().originale(sk, t); q = fondi(s._da(sk, lambda t: s.guardia, 0, 0), q, float(liscio(0, s.entra, t)), s.ricorda('entra', t)) if s.entra and t < s.entra else q
        return fondi(q, s._da(sk, lambda t: s.guardia, s.tot - s.esce / 2, t), float(liscio(s.tot - s.esce, s.tot - .02, t)), s.ricorda('esce', t, lambda: (Vero.originale(s, sk, s.tot - s.esce / 2), s.guardia))) if t > s.tot - s.esce else q
    def _da(s, sk, altra, quando, t):
        """l'altra posa, messa dove il corpo si trova già in quell'istante: sfumare fra due posti diversi lo faceva saltare anche di mezzo metro"""
        k = ('da', quando)
        if k not in s.salti: s.salti[k] = ((Vero.originale(s, sk, quando).bac - altra(quando).bac) * V(1, 1, 0))[:2]
        return porta_a(altra(t), s.salti[k])
    def campiona(s, sk):
        import due_mani as dm
        s.scelte = None; s.righe = [None] * s.n; super().campiona(sk); R = s.righe; b = np.array([r['b'] for r in R]); X = np.array([r['g_r'] for r in R]) + b * sk.lama * .8 - np.stack([0 * s.t, s.metri(s.t), 0 * s.t], 1); v = np.gradient(X, 1 / s.fps, axis=0); u = s.t / s.durata; w = np.zeros(s.n); ev = [e for e, n in s.eventi if n.startswith('scia')]
        for a, z in zip(ev[::2], ev[1::2]): w = np.maximum(w, liscio(a - .06, a + .04, u) * (1 - liscio(z - .02, z + .10, u)))
        v = v - b * (v * b).sum(1, keepdims=True); sp = np.linalg.norm(v, axis=1); s.scelte = dm.scegli(sk, R, s.fps, s.ciclo, (v / np.maximum(sp, 1e-6)[:, None], w * liscio(3, 9, sp) * s.filo), s.capi); return s._tutte(sk)
    def _braccia(s, sk, q, D, P, info, testa):
        H = sk.H; S3 = q.D['spine_03']; Rt = D['spine_03']; X = Rt @ S3.T; i = s.i
        if s.scelte is None:      # primo giro: dove sta l'elsa. In mezzo ai due palmi dell'animatore, con braccia lunghe come le nostre
            palmo = {}; polo = {}
            for l in 'lr':
                a = P['spine_03'] + Rt @ (H('upperarm_' + l) - H('spine_03')); u, v, pie = getattr(q, 'braccio_' + l); L1, L2 = np.linalg.norm(H('lowerarm_' + l) - H('upperarm_' + l)), np.linalg.norm(H('hand_' + l) - H('lowerarm_' + l)); palmo[l] = a + X @ (u * L1 + v * L2) + X @ q.D['hand_' + l] @ sk.presa[l]; seg = 1 if l == 'l' else -1
                e = np.linalg.norm(pie); polo[l] = norm(X @ pie / max(e, 1e-6) * min(1, e / .06) + Rt @ V(seg * .5, .15, -.55) * .8)
            b = norm(X @ q.lama_r[0]); g = palmo['r'] * .7 + (palmo['l'] + b * sk.elsa) * .3; z = s.terra
            if s.pianta: k = float(liscio(s.pianta[0], s.pianta[1], s.t[i] / s.durata) * (1 - liscio(s.pianta[2], s.pianta[3], s.t[i] / s.durata))); z = z + (s.pianta[4] - z) * k
            sk.P, sk.D = P, D; g, b = sk._tieni(g, b, 1., Rt, z); r = dict(b=b, g_r=g, g_l=g - b * sk.elsa, p_r=polo['r'], p_l=polo['l'])
            for l in 'rl': r['a_' + l] = sk._clavicola({}, l, Rt, r['g_' + l], testa).copy()
            s.righe[i] = r; P['presa_r'] = g; info['b'], info['f'] = b, V(0, 0, 1)
            for n in ('upperarm', 'lowerarm', 'hand', 'presa'):
                for l in 'lr': D[f'{n}_{l}'] = Rt; P.setdefault(f'{n}_{l}', g)
            return
        r = s.righe[i]; p = {'pugnor': 1., 'due': 1.}; sk.P, sk.D, sk.info = P, D, {}
        for l in 'rl': p['e_' + l], p['s_' + l + '_'], p['q_' + l] = s.scelte['e_' + l][i], s.scelte['s_' + l][i], r['p_' + l]; sk._deciso(p, l, Rt, r['g_' + l], r['b'], testa)
        info.update(sk.info); info['b'], info['f'] = r['b'], s.scelte['e_r'][i]
def presa(o, i):
    return {l: (np.asarray(o['e_' + l][i]), float(o['s_' + l][i])) for l in 'rl'}
def serie(sk, D, G):
    """I cinque colpi dello spadone. G: la nostra guardia, già calcolata. 1 falciata larga da destra a sinistra, bassa sulle gambe; 2 la stessa strada al contrario; 3 da dietro in basso su fino sopra la testa; 4 si raccoglie e taglia alla cintura rialzandosi; 5 dall'alto a terra con tutto il peso."""
    M = {}; f = D + A; W, _ = G.campiona(sk); P = {n: v for n, v in G.info[0]['P'].items()}; pg = {k: np.array(G.pose[0][k], float) for k in ('pl', 'pr')}; g = da_mossa(sk, W[0], P, pg); fine = dict(b=g.bac.copy(), **{k: v.copy() for k, v in pg.items()}); mia = {l: (np.asarray(G.pose[0]['e_' + l], float), 0.) for l in 'rl'}
    def colpo(n, pezzi, prima=None, scia=(.30, .54), **k):
        from spadone import RITMI, CODA
        re = k.pop('regge', ()); d, c = k.pop('ritmo', None) or RITMI[n.rstrip('cf')]; coda = k.pop('coda', CODA); x = M[n] = Due(n, d, [(t * d, f, b, o) for t, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *k.pop('poi', ())], inizio=prima and M[prima].dove(M[prima].durata), fine=fine, colpo=c * d, tiene=k.pop('tiene', .82) * d, guardia=g, capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), entra=0. if prima else .12, alto=k.pop('alto', .60), passo=k.pop('passo', .8), polso=k.pop('polso', 5), **k); x.regge = re; x.campiona(sk); return x
    L1, L2, C1, C2, R = 'SS_TH_Light_Attack_01', 'SS_TH_Light_Attack_02', 'SS_TH_Charge01_Heavy', 'SS_TH_Charge02_Heavy', 'SS_TH_Roll_Attack'
    # finito il taglio il ferro continua nel caricamento del colpo dopo, che nell'originale parte dalla stessa posa: niente attese (Daniele, 27/12: "a scatti")
    colpo('attacco1', [(0, L1, .10), (.18, L1, .24), (.27, L1, .37), (.40, L1, .485), (.52, L1, .56), (.62, L1, .63), (.75, L2, .050), (1., L2, .235), (1.20, L1, .92), (2., L1, 1.10)], sfuma_s=.14, regge=[(.64, 1.05, 'l')])
    colpo('attacco2', [(0, L2, .235), (.16, L2, .31), (.27, L2, .375), (.40, L2, .46), (.52, L2, .545), (.62, L2, .64), (.70, C1, .13), (1., C1, .27), (1.24, L2, .92), (2., L2, 1.08)], 'attacco1', sfuma_s=.09, regge=[(0, .22, 'l'), (.66, 1.05, 'r')])
    colpo('attacco3', [(0, C1, .27), (.16, C1, .37), (.27, C1, .43), (.40, C1, .50), (.50, C1, .57), (.62, C1, .68), (.74, R, .15), (1., R, .29), (1.20, C1, 1.00), (1.73, C1, 1.22)], 'attacco2', sfuma_s=.14, sfumi={1: .32}, centro=(0, -.42), regge=[(0, .20, 'r')])
    colpo('attacco4', [(0, R, .29), (.16, R, .36), (.27, R, .41), (.40, R, .47), (.52, R, .535), (.62, R, .61), (.78, C2, .04), (1., C2, .10), (1.26, R, .80), (1.84, R, .92)], 'attacco3', sfuma_s=.20, sfumi={1: .30}, centro=(0, -.38))
    colpo('attacco5', [(0, C2, .10), (.20, C2, .29), (.32, C2, .365), (.45, C2, .455), (.54, C2, .53), (.66, C2, .655), (1., C2, .765), (1.58, C2, .91)], 'attacco4', sfuma_s=.20, centro=(0, -.42), scia=(.36, .56), pianta=(.38, .50, .70, .90, -.12))
    colpo('attacco3f', [(0, C1, .27), (.16, C1, .37), (.27, C1, .43), (.40, C1, .50), (.50, C1, .57), (.62, C1, .68), (.70, L1, .06), (1., L1, .17), (1.20, C1, 1.00), (1.73, C1, 1.22)], 'attacco2', sfuma_s=.14, sfumi={1: .30}, centro=(0, -.42), regge=[(0, .20, 'r')])
    colpo('attacco1c', [(0, L1, .17), (.18, L1, .29), (.27, L1, .38), (.40, L1, .485), (.52, L1, .56), (.62, L1, .63), (.75, L2, .050), (1., L2, .235), (1.20, L1, .92), (2., L1, 1.10)], 'attacco3f', sfuma_s=.14, regge=[(.64, 1.05, 'l')])
    # le abilità: tempi e istanti dei colpi sono quelli della spada (vero.py)
    S1, S2, RA, SP, ID = 'SS_TH_Charge01_Start', 'SS_TH_Charge02_Start', 'SS_TH_Run_Attack', 'Sprint_SS_TH', 'Idle_SS_TH'
    colpo('colpo_spaccaguardia', [(0, S1, .06), (.16, S1, .34), (.20, C1, .39), (.316, C1, .50), (.44, C1, .62), (.51, C1, .71), (.57, C1, .84), (.80, C1, .97), (1.05, C1, 1.09), (1.47, C1, 1.25)], ritmo=(.95, .316), coda=.45, scia=(.22, .46), sfuma_s=.08, tiene=.70, alto=.9)
    colpo('affondo_ruggente', [(0, RA, .02), (.08, RA, .11), (.22, RA, .30), (.35, RA, .425), (.42, RA, .56), (.49, RA, .74), (.52, S2, .10), (.61, S2, .30), (.63, C2, .33), (.70, C2, .45), (.79, C2, .54), (.85, C2, .59), (.91, C2, .69), (1.05, C2, .76), (1.45, C2, .91)], ritmo=(1., .35), coda=.45, scia=(.24, .46), poi=[(.60, 'scia_inizio'), (.70, 'colpo'), (.80, 'scia_fine')], tiene=.92, alto=.9, sfuma_s=.09, filo=.6, centro=(0, -.65))
    colpo('carica_leone', [(0, ID, 0), (.08, SP, .0), (.50, SP, .42), (.55, RA, .28), (.64, RA, .36), (.72, RA, .425), (.86, RA, .54), (1.15, RA, .68), (1.77, RA, .93)], ritmo=(.75, .72), coda=.60, scia=(.60, .98), sfuma_s=.10, tiene=.98, alto=.9)
    colpo('fendente_sole', [(0, S2, .02), (.12, S2, .30), (.20, C2, .10), (.40, C2, .30), (.46, C2, .37), (.522, C2, .455), (.60, C2, .545), (.65, C2, .61), (.70, C2, .71), (1.05, C2, .82), (1.478, C2, .91)], ritmo=(1.15, .522), coda=.55, scia=(.40, .62), sfuma_s=.12, tiene=.80, alto=1., salto=(.18 * 1.15, .515 * 1.15, .85), centro=(0, -.12), pianta=(.44, .56, .66, .80, -.10))
    G1, G2 = 'SS_TH_Charge01_Charged', 'SS_TH_Charge02_Charged'      # il grido e il bronzo: il ferro si carica e scende, o si alza dritto davanti (28/12, prima erano pose nostre)
    colpo('urlo_guerra', [(0, G2, .06), (.14, G2, .24), (.22, G2, .35), (.305, G2, .46), (.40, G2, .56), (.54, G2, .74), (.84, G2, .88), (1.5, G2, .99)], ritmo=(1., .305), coda=.50, scia=None, poi=[(.30, 'passo')], sfuma_s=.14, tiene=.95, alto=.9)
    colpo('pelle_bronzo', [(0, G1, .06), (.22, G1, .22), (.40, G1, .38), (.52, G1, .54), (.66, G1, .68), (.85, G1, .86), (1.1, G1, 1.02), (1.5, G1, 1.18)], ritmo=(1., .52), coda=.50, scia=None, poi=[(.515, 'passo')], sfuma_s=.14, tiene=.95, alto=.9)
    return M
