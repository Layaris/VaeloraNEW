"""Lo spadone con i movimenti di chi lo muove davvero: stessa fonte e stesso metodo di vero.py (clip SS_TH, CC0, CREDITS.md), ma il ferro sta in due mani.
Il corpo, i passi e la strada dell'elsa sono dell'animatore; pugni, polsi e gomiti si scelgono guardando tutta la mossa insieme (due_mani.py), così la mano sinistra non lascia mai l'elsa.
Si parte dalla guardia nostra e ci si torna."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, norm, liscio
from scheletro import rz
from vero import gira_y, Vero, Posa, gira_verso, fondi, porta_a, crolla, A, DORSO, U2, SOLO
def da_mossa(sk, W, P, piedi):
    """Una posa delle nostre, scritta come se l'avesse data l'animatore: serve per partire dalla guardia e tornarci."""
    q = Posa(); H = sk.H; q.bac = P['pelvis'] - H('pelvis'); q.D = {n: W[n] for n in (*DORSO, *(a + l for l in 'lr' for a in ('clavicle_', 'upperarm_', 'thigh_', 'hand_', 'foot_', 'ball_')))}
    for l in 'lr':
        for a, b, c, n in (('upperarm_', 'lowerarm_', 'hand_', 'braccio_'), ('thigh_', 'calf_', 'foot_', 'gamba_')):
            x, y, z = P[a + l], P[b + l], P[c + l]; d = norm(z - x); setattr(q, n + l, (norm(y - x), norm(z - y), (y - x) - d * ((y - x) @ d)))
        q.__dict__['piede_' + l] = np.array(piedi['p' + l], float); lat, dm = sk.mano[l]; q.__dict__['lama_' + l] = (norm(W['presa_' + l] @ lat), norm(W['presa_' + l] @ dm))
    return q
def arma(q, b):
    p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); X = q.D['spine_03'] @ b.D['spine_03'].T
    for l in 'lr':
        for k in ('clavicle_', 'upperarm_', 'hand_'): p.D[k + l] = X @ b.D[k + l]
        for k in ('braccio_', 'lama_'): setattr(p, k + l, tuple(X @ x for x in getattr(b, k + l)))
    return p
class Due(Vero):
    """entra, esce: secondi per lasciare la guardia e per ritrovarla. terra: quanto la punta può scendere (metri; negativo: entra nel suolo), dove lo dice `pianta` = (da, a) in frazioni."""
    due = True; continua = True; scelte = None; armi = None; dritta = False; drizza = None      # drizza: [(frazione, dove punta la lama, peso)…]: rispetto al petto; con `mani` rispetto alla terra (x a sinistra, y dietro, z in alto)
    # dritta: quel verso vale così com'è, anche se il busto si piega (il quinto: la punta deve arrivare a un palmo da terra)
    # armi: un altro giro di pezzi da cui prendere braccia e ferro, portati dal petto: il corpo gira con un movimento, le mani tengono lo spadone come in un altro
    def __init__(s, *a, capi=(None, None), guardia=None, entra=.0, esce=.42, terra=.05, pianta=None, filo=1., mani=None, **k): s.filo, s.mani = filo, mani; super().__init__(*a, **k); s.capi, s.guardia, s.entra, s.esce, s.terra, s.pianta = capi, guardia, entra, esce, terra, pianta
    def originale(s, sk, t):
        q = super().originale(sk, t); q = arma(q, Vero.originale(s.armi, sk, t)) if s.armi else q; q = s._drizza(q, t) if s.drizza else q; q = fondi(s._da(sk, lambda t: s.guardia, 0, 0), q, float(liscio(0, s.entra, t)), s.ricorda('entra', t)) if s.entra and t < s.entra else q
        return fondi(q, s._da(sk, lambda t: s.guardia, s.tot - s.esce / 2, t), float(liscio(s.tot - s.esce, s.tot - .02, t)), s.ricorda('esce', t, lambda: (Vero.originale(s, sk, s.tot - s.esce / 2), s.guardia))) if t > s.tot - s.esce else q
    def _drizza(s, q, t):
        r = mv.curva([x[0] * s.durata for x in s.drizza], [[*x[1], x[2]] for x in s.drizza], np.array([t]))[0]; w = float(np.clip(r[-1], 0, 1))
        if w < .004: return q
        p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); G = gira_verso(q.lama_r[0], (q.D['spine_03'] if s.mani is None else np.eye(3)) @ norm(r[:3]), w); p.lama_r, p.lama_l = (tuple(G @ x for x in v) for v in (q.lama_r, q.lama_l)); return p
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
    def _una(s, sk, P, Rt, g, polo):
        """L'originale taglia con una mano sola: qui l'elsa sta dove dicono `mani` (metri dal centro delle spalle, nel verso in cui guarda il petto), così ci arrivano tutte e due; gomiti in fuori."""
        H = sk.H; t = s.t[s.i]; w = float((liscio(0, s.entra, t) if s.entra else 1.) * (1 - liscio(s.tot - s.esce, s.tot - .02, t))); c = P['spine_03'] + Rt @ ((H('upperarm_l') + H('upperarm_r')) / 2 - H('spine_03')); G = rz(gira_y(Rt)); v = mv.curva([x[0] * s.durata for x in s.mani], [x[1] for x in s.mani], np.array([t]))[0]
        def fuori(l): x = 1 if l == 'l' else -1; k = float(liscio(.0, .16, -x * v[0])); return V(x * (.75 - .55 * k), .10 - .45 * k, -.55 - .30 * k)      # il braccio che passa davanti al petto tiene il gomito basso
        return g + (c + G @ v - g) * w, {l: norm(polo[l] * (1 - w) + w * (G @ fuori(l))) for l in 'lr'}
    def _braccia(s, sk, q, D, P, info, testa):
        H = sk.H; S3 = q.D['spine_03']; Rt = D['spine_03']; X = Rt @ S3.T; i = s.i
        if s.scelte is None:      # primo giro: dove sta l'elsa. In mezzo ai due palmi dell'animatore, con braccia lunghe come le nostre
            palmo = {}; polo = {}
            for l in 'lr':
                a = P['spine_03'] + Rt @ (H('upperarm_' + l) - H('spine_03')); u, v, pie = getattr(q, 'braccio_' + l); L1, L2 = np.linalg.norm(H('lowerarm_' + l) - H('upperarm_' + l)), np.linalg.norm(H('hand_' + l) - H('lowerarm_' + l)); palmo[l] = a + X @ (u * L1 + v * L2) + X @ q.D['hand_' + l] @ sk.presa[l]; seg = 1 if l == 'l' else -1
                e = np.linalg.norm(pie); polo[l] = norm(X @ pie / max(e, 1e-6) * min(1, e / .06) + Rt @ V(seg * .5, .15, -.55) * .8)
            b = norm((q.lama_r[0] if s.dritta else X @ q.lama_r[0])); g = palmo['r'] * .7 + (palmo['l'] + b * sk.elsa) * .3; z = s.terra
            if s.mani: g, polo = s._una(sk, P, Rt, g, polo)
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
    """I cinque colpi dello spadone. G: la nostra guardia, già calcolata. 1 falciata larga da destra a sinistra, bassa sulle gambe; 2 la stessa strada al contrario; 3 da dietro in basso su fino sopra la testa; 4 si raccoglie e taglia alla cintura rialzandosi; 5 da sopra la spalla destra di traverso fino a terra, con tutto il peso."""
    M = {}; f = D + A; W, _ = G.campiona(sk); P = {n: v for n, v in G.info[0]['P'].items()}; pg = {k: np.array(G.pose[0][k], float) for k in ('pl', 'pr')}; g = da_mossa(sk, W[0], P, pg); fine = dict(b=g.bac.copy(), **{k: v.copy() for k, v in pg.items()}); mia = {l: (np.asarray(G.pose[0]['e_' + l], float), 0.) for l in 'rl'}
    def colpo(n, pezzi, prima=None, scia=(.30, .54), **k):
        from spadone import RITMI, CODA
        if SOLO and n not in SOLO: return
        pi, fr, sg = k.pop('piante', None), k.pop('frena', 0.), k.pop('sguardo', 0.)
        re = k.pop('regge', ()); dt = k.pop('dritta', False); altre = {a: k.pop(a) for a in ('daccapo', 'corto', 'volta', 'continua') if a in k}; armi, sa, dr = k.pop('armi', None), k.pop('sfuma_armi', .14), k.pop('drizza', None); d, c = k.pop('ritmo', None) or RITMI[n.rstrip('cfv')]; coda = k.pop('coda', CODA); x = M[n] = Due(n, d, [(t * d, *(b if isinstance(b, tuple) else (f, b)), o) for t, b, o in pezzi], coda=coda, eventi=[*([(scia[0], 'scia_inizio')] if scia else []), (c, 'colpo'), *([(scia[1], 'scia_fine')] if scia else []), *k.pop('poi', ())], inizio=prima and M[prima].dove(M[prima].durata), fine=fine, colpo=c * d, tiene=k.pop('tiene', .82) * d, guardia=g, capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia, *([(int(round(d * 60)), presa(M[k.pop('come')].scelte, 0))] if 'come' in k else [])), entra=0. if prima else .28 if n == 'attacco1' else .22, alto=k.pop('alto', .60), passo=k.pop('passo', .8), polso=k.pop('polso', 5), **k); x.regge = re; x.piante, x.frena, x.sguardo = pi, fr, sg; x.__dict__.update(altre); x.drizza = dr; x.dritta = dt; x.armi = armi and Vero(n + '_armi', d, [(t * d, f, b, o) for t, b, o in armi], coda=coda, sfuma_s=sa); x.campiona(sk); return x
    # I colpi (29/12, quarto giro). Il corpo è quello di Sword_Regular (UAL2, CC0): petto coricato, giro di oltre duecento gradi. Il ferro è nostro: due mani davanti al petto (mani) e la lama che resta indietro (drizza) e arriva per ultima.
    # Cinque colpi e cinque cariche diverse. Uno: dalla spalla destra, piatto, verso sinistra. Due: da dietro il fianco sinistro, in salita a destra. Tre: la lama cade dietro la spalla destra e scende dritta. Quattro: montante, dalla coda bassa a destra
    # fino al cielo. Cinque: da sopra la spalla destra, di traverso, fino a un palmo da terra a sinistra, tutto il peso in un affondo. A ogni colpo cambia la gamba avanti: sinistro, destro, sinistro, destro, sinistro (vedi passi_veri.py). Prima davanti c'era sempre il sinistro
    u2_ = D + U2; Bs, B_, A_, C_ = (u2_, 'Sword_Regular_B~'), (u2_, 'Sword_Regular_B'), (u2_, 'Sword_Regular_A'), (u2_, 'Sword_Regular_C'); As = (u2_, 'Sword_Regular_A~'); LX, RX, AV, IN = .23, -.26, .64, -.08; GL, GR = 34, 44      # posto davanti e dietro; quanto si apre il sinistro quando resta dietro e quanto si raddrizza il destro quando va davanti
    dl, dr = lambda m=.52: (m, m + .32, LX, IN, GL), lambda m=.52: (m, m + .32, RX, IN, 0)      # chi era davanti torna dietro
    P1 = dict(stringe=.05, l=[(.06, .37, LX, AV, 0), dl()], r=[(.86, 1.36, RX, AV, GR)], bacino=[(.12, -.08, -.03, -.045), (.24, -.07, .10, -.095), (.40, .04, .30, -.160), (.54, .07, .37, -.200), (.66, .03, .31, -.195), (.80, -.02, .15, -.165), (1., -.06, .08, -.160)])
    P2 = dict(stringe=.05, r=[(-.14, .36, RX, AV, GR), dr()], l=[(.86, 1.505, LX, AV, 0)], bacino=[(.12, .07, .12, -.180), (.25, .0, .24, -.200), (.40, -.06, .33, -.170), (.52, -.08, .36, -.115), (.64, -.04, .30, -.075), (.80, .02, .15, -.045), (1., .06, .08, -.035)])      # e qui si rialza davvero (30/12, decimo giro): da lassù il terzo ha da dove cadere
    P3 = dict(stringe=.05, l=[(-.103, .37, LX, AV + .04, 0), dl(.58)], r=[(.88, 1.305, RX, AV + .02, GR)], bacino=[(.12, -.06, .12, -.045), (.22, -.01, .23, -.080), (.32, .04, .33, -.140), (.42, .06, .39, -.200), (.54, .07, .41, -.228), (.66, .03, .33, -.205), (.82, -.02, .15, -.185), (1., -.06, .08, -.190)])
    P3F = dict(stringe=.05, l=[(-.103, .37, LX, AV + .04, 0), (.62, .94, LX, .30, 0)], r=[], bacino=[*P3['bacino'][:5], (.66, .05, .36, -.205), (.82, .0, .22, -.170), (1., -.05, .14, -.155)])      # chi ha tre colpi ricomincia dal primo, che affonda ancora col sinistro: il sinistro si raccoglie a mezza strada e riparte
    P1C = dict(P1, l=[(.05, .36, LX, AV, 0), dl()], bacino=[(.12, -.07, .10, -.155), (.24, -.05, .16, -.175), *P1['bacino'][2:]])
    P4 = dict(stringe=.05, r=[(-.139, .35, RX, AV + .02, GR), dr(.56)], l=[(.87, 1.614, LX, .72, 0)], bacino=[(.12, .07, .12, -.215), (.24, .0, .24, -.212), (.36, -.05, .31, -.185), (.50, -.08, .36, -.150), (.64, -.04, .31, -.112), (.80, .02, .15, -.100), (1., .06, .08, -.125)])
    P5 = dict(stringe=.05, l=[(-.089, .42, LX, .72, 0)], r=[(.74, 1.0, RX, -.02, 0)], bacino=[(.10, -.07, .10, -.155), (.20, -.05, .19, -.190), (.30, -.01, .30, -.245), (.40, .05, .41, -.312), (.50, .09, .48, -.355), (.62, .08, .46, -.350), (.78, .05, .42, -.280), (.96, .0, .34, -.190)])
    W1, W2, W3, W4, W5 = (-.78, .37, .50), (.03, .92, -.39), (-.45, .86, -.08), (-.52, .76, -.40), (-.50, .52, .69)      # la lama caricata, rispetto alla terra: dietro a destra; dietro a sinistra bassa; di traverso dietro la spalla destra; a coda, bassa a destra; sopra la spalla destra, e di lì cade di traverso fino a terra
    E4 = (-.76, .43, -.48)      # la coda del quarto si finisce di caricare mentre comincia: tutta nel ritorno del terzo la punta correva quanto un taglio
    H1, H2, H3, H4, H5 = (-.16, -.30, -.10), (.16, -.30, -.22), (-.14, -.20, .20), (-.30, -.24, -.30), (-.20, -.24, .20)      # e l'elsa
    via = lambda a, ah, z=2.2: ([(1., a, 1), (1.3, a, 0), (z, a, 0)], [(1., ah), (z, ah)])
    # dove finisce ogni colpo (30/12, quinto giro): cinque sagome diverse. Uno: avanti a sinistra, bassa. Due: alta dietro a destra. Tre: punta a terra davanti. Quattro: dritta in cielo. Cinque (sesto giro): affondo profondo, punta a un palmo da terra oltre il fianco sinistro. Le mani restano lontane dal busto, così la punta esce dalla sagoma
    def largo(da, h): l, m = via(W2, H2); return dict(drizza=[(0, da, 1), (.20, W1, 1), (.30, (-.98, .0, .02), 1), (.40, (-.60, -.79, .0), 1), (.50, (.45, -.88, .14), 1), (.58, (.86, -.36, .36), 1), (.66, (0.84, -0.02, 0.54), 1), (.75, (0.84, 0.41, 0.35), 1), (.84, (0.66, 0.74, 0.09), 1), (.93, (0.34, 0.92, -0.19), 1), *l], mani=[(0, h), (.20, H1), (.30, (-.12, -.40, -.12)), (.40, (-.04, -.48, -.16)), (.54, (.08, -.48, -.17)), (.68, (.17, -.42, -.18)), *m], piega=[(0, 0, 0, 0), (.16, -2, 0, 0), (.30, -10, 0, 0), (.44, -22, 0, 0), (.60, -14, 0, 0), (1., -8, 0, 0), (1.9, 0, 0, 0)])
    def risale(): l, m = via(W3, H3); return dict(drizza=[(0, W2, 1), (.18, (.45, .80, -.42), 1), (.30, (.96, .10, -.22), 1), (.40, (.55, -.83, .02), 1), (.48, (-.42, -.84, .34), 1), (.55, (-.76, -.12, .64), 1), (.64, (-.60, .42, .68), 1), (.80, (-.56, .74, .36), 1), *l], mani=[(0, H2), (.18, (.18, -.32, -.24)), (.30, (.10, -.40, -.20)), (.40, (.03, -.45, -.10)), (.52, (-.06, -.43, .07)), (.66, (-.13, -.35, .18)), *m], piega=[(0, -8, 0, 0), (.20, -12, 0, 0), (.40, -4, 0, 0), (.60, 4, 0, 0), (1., 0, 0, 0), (2., 0, 0, 0)])
    def cala(a, ah, x=0., torna=None): l, m = via(a, ah); q = a is E4; return dict(drizza=[(0, W3, 1), (.17, (-.32 + x * .3, .80, -.50), 1), (.26, (-.22 + x, .80, .55), 1), (.33, (-.12 + x * 1.2, -.20, .97), 1), (.40, (-.02 + x, -.97, .22), 1), (.49, (.10 - x * .5, -.90, -.42), 1), *(torna or [(.60, (.05 - x, -.86, -.50), 1), (.72, (-.35 - x * .5, -.80, -.50), 1), (.84, (-.88, -.05, -.46 if q else .0), 1), *([(.91, (-.72, .52, -.45), 1)] if q else [])]), *l], mani=[(0, H3), (.17, (-.10, -.16, .32)), (.28, (-.04, -.30, .32)), (.40, (0, -.46, -.02)), (.50, (-.02, -.46, -.20)), (.66, (-.08, -.44, -.26)), *([(.82, (-.26, -.42, -.28))] if q else []), *m], piega=[(0, 0, 0, 0), (.24, 4, 0, 0), (.42, -8, 0, 0), (.56, -14, 0, 0), (.75, -12, 0, 0), (1., 0, 0, 0), (2., 0, 0, 0)])
    def montante(): l, m = via(W5, H5); return dict(drizza=[(0, E4, 1), (.13, (-.58, .70, -.42), 1), (.25, (-.88, .10, -.46), 1), (.34, (-.44, -.83, -.34), 1), (.42, (-.02, -.92, .38), 1), (.50, (.10, -.50, .86), 1), (.62, (.10, -.04, .99), 1), (.78, (-.22, .30, .92), 1), *l], mani=[(0, H4), (.16, (-.32, -.28, -.30)), (.28, (-.20, -.42, -.28)), (.40, (-.04, -.48, -.04)), (.50, (.0, -.44, .18)), (.62, (.0, -.32, .36)), (.80, (-.12, -.26, .30)), *m], piega=[(0, 0, 0, 0), (.20, -10, 0, 0), (.36, -6, 0, 0), (.52, 6, 0, 0), (.75, 8, 0, 0), (1., 0, 0, 0), (2., 0, 0, 0)])
    def abbatte(): a, ah = (-.12, -.08, .98), (-.06, -.36, .16); l, m = [(1.08, a, 1), (1.42, a, 0), (2.2, a, 0)], [(1.08, ah), (2.2, ah)]; return dict(dritta=True, drizza=[(0, W5, 1), (.16, (-.56, .74, .36), 1), (.26, (-.62, .36, .70), 1), (.32, (-.62, -.42, .66), 1), (.365, (-.20, -.95, .22), 1), (.41, (.46, -.76, -.44), 1), (.46, (.80, -.41, -.44), 1), (.52, (.87, -.27, -.42), 1), (.69, (.88, -.25, -.40), 1), (.78, (.93, -.30, -.05), 1), (.86, (.84, -.32, .42), 1), (.93, (.52, -.24, .82), 1), *l], mani=[(0, H5), (.16, (-.24, -.18, .30)), (.26, (-.20, -.30, .32)), (.33, (-.10, -.46, .14)), (.41, (.10, -.50, -.24)), (.47, (.20, -.46, -.30)), (.69, (.20, -.45, -.30)), (.80, (.17, -.45, -.16)), (.90, (.06, -.42, .04)), *m], piega=[(0, 0, 0, 0), (.20, 6, 0, 0), (.30, -8, 0, 0), (.42, -45, 0, 0), (.52, -53, 0, 0), (.70, -51, 0, 0), (.88, -20, 0, 0), (1.1, -6, 0, 0), (2., 0, 0, 0)])
    io = (-.3, .2, .93); hg = (-.10, -.26, .10)
    colpo('attacco1', [(0, Bs, .06), (.16, Bs, .155), (.28, Bs, .205), (.40, Bs, .245), (.52, Bs, .285), (.66, Bs, .34), (.84, B_, .11), (1., B_, .15), (1.4, B_, .16), (2., B_, .17)], sfuma_s=.16, piante=P1, frena=4., sguardo=.55, **largo(io, hg))
    colpo('attacco2', [(0, B_, .15), (.16, B_, .178), (.28, B_, .205), (.40, B_, .245), (.52, B_, .285), (.66, B_, .34), (.84, C_, .54), (1., C_, .57), (1.4, C_, .58), (2., C_, .59)], 'attacco1', sfuma_s=.16, piante=P2, frena=4., sguardo=.55, **risale())
    colpo('attacco3', [(0, C_, .57), (.16, C_, .59), (.28, C_, .617), (.40, C_, .665), (.50, C_, .70), (.64, C_, .76), (.82, A_, .10), (1., A_, .135), (1.73, A_, .15)], 'attacco2', sfuma_s=.20, piante=P3, frena=4., sguardo=.55, **cala(E4, H4, x=-.36, torna=[(0.50, (0.40, -0.81, -0.43), 1), (0.60, (-0.14, -0.74, -0.66), 1), (0.70, (-0.53, -0.50, -0.68), 1), (0.80, (-0.77, -0.24, -0.60), 1), (0.90, (-0.86, -0.05, -0.50), 1)]))
    colpo('attacco4', [(0, A_, .135), (.16, A_, .17), (.28, A_, .205), (.40, A_, .238), (.52, A_, .250), (.66, A_, .258), (.84, As, .10), (1., As, .135), (1.4, As, .14), (1.84, As, .15)], 'attacco3', sfuma_s=.16, piante=P4, frena=4., sguardo=.55, **montante())
    colpo('attacco5', [(0, As, .135), (.16, Bs, .165), (.26, Bs, .205), (.35, Bs, .245), (.42, Bs, .285), (.50, Bs, .34), (.70, Bs, .36), (.86, B_, .11), (1.10, B_, .14), (1.58, B_, .16)], 'attacco4', sfuma_s=.20, scia=(.28, .52), piante=P5, frena=4., sguardo=.55, **abbatte())
    colpo('attacco3f', [(0, C_, .57), (.16, C_, .59), (.28, C_, .617), (.40, C_, .665), (.50, C_, .70), (.62, C_, .735), (.80, Bs, .215), (1., Bs, .185), (1.73, Bs, .16)], 'attacco2', sfuma_s=.36, piante=P3F, frena=4., sguardo=.55, **cala(W1, H1))
    colpo('attacco3v', [(0, C_, .57), (.16, C_, .59), (.28, C_, .617), (.40, C_, .665), (.50, C_, .70), (.62, C_, .735), (.80, Bs, .215), (1., Bs, .185), (1.73, Bs, .16)], 'attacco2', sfuma_s=.36, piante=P3F, frena=4., sguardo=.55, **cala(W1, H1, x=.55))      # un giro sì e uno no cade di traverso, dalla spalla sinistra
    colpo('attacco1c', [(0, Bs, .185), (.12, Bs, .178), (.18, Bs, .183), (.28, Bs, .21), (.40, Bs, .245), (.52, Bs, .285), (.66, Bs, .34), (.84, B_, .11), (1., B_, .15), (1.4, B_, .16), (2., B_, .17)], 'attacco3f', sfuma_s=.16, piante=P1C, frena=4., sguardo=.55, **largo(W1, H1))
    if SOLO: return M
    # le abilità: tempi e istanti dei colpi sono quelli della spada (vero.py)
    S1, S2, RA, SP, ID = 'SS_TH_Charge01_Start', 'SS_TH_Charge02_Start', 'SS_TH_Run_Attack', 'Sprint_SS_TH', 'Idle_SS_TH'
    colpo('colpo_spaccaguardia', [(0, S1, .06), (.16, S1, .34), (.20, C1, .39), (.316, C1, .50), (.44, C1, .62), (.51, C1, .71), (.57, C1, .84), (.80, C1, .97), (1.05, C1, 1.09), (1.47, C1, 1.25)], ritmo=(.95, .316), coda=.45, scia=(.22, .46), sfuma_s=.08, tiene=.70, alto=.9)
    colpo('affondo_ruggente', [(0, RA, .02), (.08, RA, .11), (.22, RA, .30), (.35, RA, .425), (.42, RA, .56), (.49, RA, .74), (.52, S2, .10), (.61, S2, .30), (.63, C2, .33), (.70, C2, .45), (.79, C2, .54), (.85, C2, .59), (.91, C2, .69), (1.05, C2, .76), (1.45, C2, .91)], ritmo=(1., .35), coda=.45, scia=(.24, .46), poi=[(.60, 'scia_inizio'), (.70, 'colpo'), (.80, 'scia_fine')], tiene=.92, alto=.9, sfuma_s=.09, filo=.6, centro=(0, -.65))
    colpo('carica_leone', [(0, ID, 0), (.08, SP, .0), (.50, SP, .42), (.55, RA, .28), (.64, RA, .36), (.72, RA, .425), (.86, RA, .54), (1.15, RA, .68), (1.77, RA, .93)], ritmo=(.75, .72), coda=.60, scia=(.60, .98), sfuma_s=.10, tiene=.98, alto=.9)
    # il salto: in aria il corpo era la posa da terra sollevata di peso, con le gambe ferme. Ora salta con le gambe aperte come la spada, le mani portano lo spadone dietro la nuca e giù
    RC = (D + 'ual2.json', 'Sword_Regular_C'); colpo('fendente_sole', [(0, ID, 0), (.09, RC, .16), (.22, RC, .30), (.38, RC, .50), (.455, RC, .60), (.522, RC, .688), (.62, RC, .82), (.70, RC, 1.08), (.86, RC, 1.26), (1.08, RC, 1.48), (1.478, RC, 1.95)], ritmo=(1.15, .522), coda=.55, scia=(.40, .62), sfuma_s=.16, tiene=.80, alto=1., posto=.53 * 1.15, salto=(.18 * 1.15, .515 * 1.15, .85), centro=(0, -.12), pianta=(.44, .56, .66, .80, -.10),
        armi=[(0, S2, .02), (.12, S2, .30), (.20, C2, .10), (.40, C2, .30), (.46, C2, .37), (.522, C2, .455), (.60, C2, .545), (.65, C2, .61), (.70, C2, .71), (1.05, C2, .82), (1.478, C2, .91)], sfuma_armi=.12,
        drizza=[(0, (-.35, -.80, .48), 0), (.44, (-.35, -.80, .48), 0), (.53, (-.35, -.80, .48), 1), (.78, (-.35, -.80, .48), 1), (1.0, (-.35, -.80, .48), 0), (1.478, (-.35, -.80, .48), 0)])
    G1, G2 = 'SS_TH_Charge01_Charged', 'SS_TH_Charge02_Charged'      # il grido e il bronzo: il ferro si carica e scende, o si alza dritto davanti (28/12, prima erano pose nostre)
    colpo('urlo_guerra', [(0, G2, .06), (.14, G2, .24), (.22, G2, .35), (.305, G2, .46), (.40, G2, .56), (.54, G2, .74), (.84, G2, .88), (1.5, G2, .99)], ritmo=(1., .305), coda=.50, scia=None, poi=[(.30, 'passo')], sfuma_s=.14, tiene=.95, alto=.9)
    colpo('pelle_bronzo', [(0, G1, .06), (.22, G1, .22), (.40, G1, .38), (.52, G1, .54), (.66, G1, .68), (.85, G1, .86), (1.1, G1, 1.02), (1.5, G1, 1.18)], ritmo=(1., .52), coda=.50, scia=None, poi=[(.515, 'passo')], sfuma_s=.14, tiene=.95, alto=.9)
    # le ultime scritte a mano (29/12). La ruota: il corpo gira due volte sul piede destro e lo spadone, teso in due mani, spazza tutto intorno, basso, a mezz'aria e poi in un affondo largo
    RU, DR, u2 = 'Sword_Regular_C', 'SS_DW_Run_Attack', D + U2
    colpo('ruota_tempesta', [(0, ID, 0), (.07, (u2, RU), .0), (.14, (u2, RU), .06), (.20, (u2, RU), .16), (.27, (u2, RU), .27), (.37, (u2, RU), .47), (.40, (u2, RU), .17), (.54, (u2, RU), .33), (.62, (u2, RU), .47), (.65, (u2, RU), .20), (.81, (u2, RU), .46), (.90, (u2, RU), .61), (.98, (u2, RU), .72), (1.10, (u2, RU), .98), (1.4, (u2, RU), 1.62)], ritmo=(1.15, .27), coda=.46, scia=(.16, .96), poi=[(.54, 'colpo'), (.81, 'colpo')], sfuma_s=.10, tiene=.98, alto=1., daccapo=True, corto={1: .5, 2: .9, 3: .4}, volta={2: 180, 3: 360},
        armi=[(0, ID, 0), (.05, L1, .10), (.15, L1, .30), (.27, L1, .44), (.45, L1, .455), (.70, L1, .47), (.84, L1, .53), (.98, L1, .66), (1.12, L1, .86), (1.4, L1, 1.10)],
        drizza=[(0, (-.7, -.7, .1), 0), (.14, (-.8, -.6, .05), .3), (.24, (-.45, -.88, -.10), 1), (.50, (-.40, -.90, .08), 1), (.78, (-.35, -.92, .02), 1), (.94, (.2, -.95, -.15), .5), (1.04, (.5, -.8, -.2), 0), (1.4, (.5, -.8, -.2), 0)])
    colpo('furia', [(0, ID, 0), (.06, DR, .05), (.16, DR, .14), (.30, DR, .22), (.50, DR, .36), (.585, DR, .50), (.68, DR, .59), (.90, DR, .70), (1.257, DR, .96)], ritmo=(1.40, .585), coda=.36, scia=None, poi=[(.585, 'passo')], sfuma_s=.12, tiene=.80, alto=1., posto=1.1, centro=(0, -.10),
        piega=[(0, 0, 0, 0), (.14, 4, 0, 6), (.48, 10, 0, 14), (.60, -16, 0, -16), (.70, -22, 0, -24), (.82, -18, 0, -20), (1.05, -3, 0, -4), (1.257, 0, 0, 0)], armi=[(0, ID, 0), (.10, G1, .10), (.30, G1, .24), (.50, G1, .37), (.56, G1, .44), (.62, G1, .54), (.70, G1, .62), (.84, G1, .74), (1.02, G1, .96), (1.257, G1, 1.18)], drizza=[(0, (-.05, -.1, 1), 0), (.56, (-.05, -.1, 1), 0), (.64, (-.08, .05, 1), 1), (.84, (-.05, .10, 1), 1), (1.02, (-.05, -.1, 1), .3), (1.257, (-.05, -.1, 1), 0)])
    colpo('lama_ardente', [(0, ID, 0), (.12, S2, .10), (.26, S2, .22), (.38, S2, .30), (.46, L1, .40), (.54, L1, .485), (.63, L1, .56), (.74, L1, .66), (1.0, L1, .92), (1.327, L1, 1.10)], ritmo=(1.10, .36), coda=.36, scia=(.46, .64), sfuma_s=.13, tiene=.85, alto=.9, posto=1.0, centro=(0, -.10), drizza=[(0, (0, -.05, 1), 0), (.14, (0, -.05, 1), .4), (.24, (0, -.03, 1), 1), (.38, (0, .10, 1), 1), (.47, (0, -.1, 1), 0), (1.327, (0, -.1, 1), 0)])
    colpo('spirito_indomito', [(0, ID, 0), (.09, C2, .46), (.18, C2, .53), (.34, C2, .60), (.48, C2, .68), (.55, G1, .33), (.62, G1, .44), (.67, G1, .51), (.75, G1, .58), (.92, G1, .73), (1.10, G1, 1.0), (1.286, G1, 1.18)], ritmo=(1.40, .67), coda=.40, scia=None, poi=[(.17, 'passo'), (.665, 'passo')], sfuma_s=.18, tiene=.90, alto=1., posto=1.2, centro=(0, -.10), piega=[(0, 0, 0, 0), (.64, 0, 0, 0), (.74, -12, 0, -14), (.90, -12, 0, -12), (1.08, 0, 0, 0), (1.286, 0, 0, 0)], pianta=(.12, .20, .46, .56, -.08), drizza=[(0, (0, 0, 1), 0), (.62, (0, 0, 1), 0), (.71, (-.06, .10, 1), 1), (.94, (-.06, .12, 1), 1), (1.10, (0, -.1, 1), .3), (1.286, (0, 0, 1), 0)])
    # la schivata: capriola in avanti con lo spadone di traverso, tenuto in due mani lungo l'asse del giro
    RO = (D + 'ual1.json', 'Roll'); colpo('schivata', [(0, ID, 0), (.10, RO, .06), (.26, RO, .27), (.48, RO, .50), (.70, RO, .72), (.90, RO, .88), (1.12, RO, 1.0), (1.45, RO, 1.12), (1.88, RO, 1.24)], ritmo=(.34, .5), coda=.30, scia=None, sfuma_s=.05, tiene=.98, alto=1., passo=1., armi=[(0, ID, 0), (1.88, ID, .6)], drizza=[(0, (-.9, -.3, .1), 0), (.18, (-.94, -.28, .12), 1), (1.0, (-.94, -.28, .12), 1), (1.4, (-.5, -.6, .6), 0), (1.88, (-.5, -.6, .6), 0)]); M['schivata'].eventi = [(.05, 'passo'), (.62, 'passo')]
    # il salto: gambe vere, lo spadone resta stretto in due mani davanti alla spalla
    JS, JL = (D + 'ual1.json', 'Jump_Start'), (D + 'ual1.json', 'Jump_Land'); colpo('salto', [(0, ID, 0), (.05, JS, .11), (.17, JS, .29), (.42, JS, .60), (.62, JS, .92), (.72, JL, .0), (.79, JL, .10), (.90, JL, .24), (1.10, JL, .50), (1.356, JL, .88)], ritmo=(.90, .5), coda=.32, scia=None, sfuma_s=.10, tiene=.98, alto=1., passo=1., armi=[(0, ID, 0), (1.356, ID, 1.2)], drizza=[(0, (-.45, -.45, .77), 0), (.17, (-.50, -.62, .60), 1), (.45, (-.50, -.40, .77), 1), (.70, (-.45, -.75, .50), 1), (.95, (-.45, -.60, .66), .5), (1.356, (-.45, -.45, .77), 0)]); M['salto'].eventi = [(.02, 'passo'), (.73, 'passo')]
    M['morte_b'] = crolla(sk, D, g, fine)      # la seconda morte: in ginocchio e poi in avanti; la sinistra lascia l'elsa per parare la terra
    return M
