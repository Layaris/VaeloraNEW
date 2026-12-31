"""Il Ninja con due pugnali, mosso da chi lo muove davvero: stessa fonte e stesso metodo di vero_due.py (clip SS_DW, due lame, CC0, CREDITS.md), ma ogni mano ha il suo ferro e la sua strada.
Corpo, passi, braccia e lame sono dell'animatore; polsi e gomiti si scelgono guardando tutta la mossa insieme (due_mani.py), un braccio per volta. Si parte dalla guardia nostra e ci si torna."""
import numpy as np
import movimenti as mv
from movimenti import V, norm, liscio
from scheletro import asse, rz, curva
from vero import Vero, A, SOLO
from vero_due import Due, da_mossa, presa
from passi_veri import alterna
LUNGA = .42          # dal manico alla punta, metri
class Paio(Due):
    """tagli: {'r': [(da, a)…], 'l': […]} in frazioni della durata: quando quella lama taglia, il filo guarda dove va."""
    due = False; lunga = LUNGA
    def campiona(s, sk):
        import due_mani as dm
        s.scelte = None; s.righe = [None] * s.n; Vero.campiona(s, sk); R = s.righe; u = s.t / s.durata; filo = {}
        for k in 'rl':
            b = np.array([r['b_' + k] for r in R]); X = np.array([r['g_' + k] for r in R]) + b * s.lunga * .8 - np.stack([0 * s.t, s.metri(s.t), 0 * s.t], 1); v = np.gradient(X, 1 / s.fps, axis=0); w = np.zeros(s.n)
            for a, z in (s.tagli or {}).get(k, ()): w = np.maximum(w, liscio(a - .06, a + .04, u) * (1 - liscio(z - .02, z + .10, u)))
            v = v - b * (v * b).sum(1, keepdims=True); sp = np.linalg.norm(v, axis=1); filo[k] = (v / np.maximum(sp, 1e-6)[:, None], w * liscio(3, 8, sp) * s.filo)
        s.scelte = dm.scegli(sk, R, s.fps, s.ciclo, filo, s.capi); return s._tutte(sk)
    def _braccia(s, sk, q, D, P, info, testa):
        H = sk.H; S3 = q.D['spine_03']; Rt = D['spine_03']; X = Rt @ S3.T; i = s.i
        if s.scelte is None:
            r = {}; sk.P, sk.D = P, D; L = sum(np.linalg.norm(H(a) - H(b)) for a, b in (('upperarm_l', 'lowerarm_l'), ('lowerarm_l', 'hand_l'))) + .10; m = .985 * L
            for l, seg in (('r', -1), ('l', 1)):
                a = P['spine_03'] + Rt @ (H('upperarm_' + l) - H('spine_03')); u, v, pie = getattr(q, 'braccio_' + l); L1, L2 = np.linalg.norm(H('lowerarm_' + l) - H('upperarm_' + l)), np.linalg.norm(H('hand_' + l) - H('lowerarm_' + l)); b = norm(X @ getattr(q, 'lama_' + l)[0]); h = X @ q.D['hand_' + l] @ sk.presa[l]; w = getattr(q, 'manico_' + l, 0.); g = a + X @ (u * L1 + v * L2) + h * (1 - w) + X @ v * np.linalg.norm(sk.presa[l]) * w
                d = g - a; n = np.linalg.norm(d)
                if n > .94 * m: g = a + d / n * (m - .06 * m * np.exp(-(n - .94 * m) / (.06 * m)))      # il braccio arriva disteso con dolcezza, mai con uno scatto del gomito
                z = s.terra - g[2] - b[2] * s.lunga; g = g + V(0, 0, .03 * np.log1p(np.exp(np.clip(z / .03, -40, 40))))      # la punta non entra a terra
                e = np.linalg.norm(pie); r['p_' + l] = norm(X @ pie / max(e, 1e-6) * min(1, e / .06) + Rt @ V(seg * .5, .15, -.55) * .8); r['b_' + l], r['g_' + l] = b, g; r['a_' + l] = sk._clavicola({}, l, Rt, g, testa).copy(); P['presa_' + l] = g
            s.righe[i] = r; info['b'], info['f'] = r['b_r'], V(0, 0, 1)
            for n in ('upperarm', 'lowerarm', 'hand', 'presa'):
                for l in 'lr': D[f'{n}_{l}'] = Rt; P.setdefault(f'{n}_{l}', r['g_' + l])
            return
        r = s.righe[i]; p = {'pugnor': 1., 'due': 1.}; sk.P, sk.D, sk.info = P, D, {}
        for l in 'rl': p['e_' + l], p['s_' + l + '_'], p['q_' + l] = s.scelte['e_' + l][i], s.scelte['s_' + l][i], r['p_' + l]; sk._deciso(p, l, Rt, r['g_' + l], r['b_' + l], testa)
        info.update(sk.info); info['b'], info['f'] = r['b_r'], s.scelte['e_r'][i]
class Ritocchi:
    """Due correzioni sopra il movimento dell'animatore (29/12), spente se non si chiedono.
    mani: [(da, a, 'r' o 'l', braccio, avambraccio)…] in frazioni della durata: lì il braccio si sposta di quel tanto. Nell'originale le lame si incrociavano davanti al bacino: da dietro sparivano, e una entrava nella coscia.
    china: [(da, a, gradi, di lato, gira)…] il busto si piega avanti di quel tanto (di lato: verso la sua sinistra; gira: la spalla destra va avanti, la testa no), dal basso in su (sotto zero si inarca); braccia e lame restano girate com'erano (30/12: da dietro la serie era tutta alla stessa altezza).
    leva: metri. Un piede che l'originale trascina rasoterra si alza di quel tanto finché cammina, e poi si posa."""
    mani = (); leva = 0.; china = (); gesti = None; posto_ = 0; dure = ()
    # gesti (dodicesimo giro): dict(busto=[(quando, avanti, di lato, gira)…], r=[(quando, peso, braccio, avambraccio, lama)…], l=…). quando si conta in colpi (2,40 = quattro decimi del secondo colpo) e non si azzera tra un colpo e l'altro:
    # così il braccio che carica alla fine di uno affonda nel seguente senza una giuntura. Dove il peso è 1 braccio e lama sono scritti da noi, dove è 0 sono dell'animatore
    def scritti(s, q, u):
        from agili import Posa
        T = s.posto_ + min(u, 1.); via = 1 - float(liscio(1., 1.55, u)); p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); d = np.array(s.dure); reale = lambda x: float(np.interp(x, np.arange(2, len(d) + 3), np.r_[0, np.cumsum(d)]))
        x = reale(T); B = s.gesti['busto']; Bt = [reale(r[0]) for r in B]; By = [r[1:] for r in B]
        # il bacino parte prima e le spalle lo inseguono (tredicesimo giro): ogni osso legge la stessa traccia un po' piu' avanti nel tempo di quello che ha sopra
        for n, f, ant in (('pelvis', .42, .075), ('spine_01', .55, .05), ('spine_02', .80, .025), ('spine_03', 1., 0.), ('neck_01', .45, 0.), ('head', .12, 0.)):
            a, c, g = curva(Bt, By, x + ant * via)[0] * via
            if n in p.D: k = 0 if n == 'head' else f; p.D[n] = asse(V(0, 1, 0), np.radians(c * k)) @ asse(V(1, 0, 0), np.radians(a * f)) @ rz(np.radians(g * k)) @ p.D[n]
        X = p.D['spine_03'] @ q.D['spine_03'].T
        for l in 'lr':
            K = s.gesti[l]; Y = curva([reale(r[0]) for r in K], [[r[1], *norm(V(*r[2])), *norm(V(*r[3])), *norm(V(*r[4]))] for r in K], x)[0]; w = float(np.clip(Y[0], 0, 1)) * via; mix = lambda v, y: norm(norm(v) * (1 - w) + norm(y) * w)
            # le braccia dell'animatore seguono il petto che gira, quelle scritte sono già nel mondo
            u0, v0, _ = getattr(q, 'braccio_' + l); b0, e0 = (X @ z for z in getattr(q, 'lama_' + l)); u1, v1 = mix(X @ u0, Y[1:4]), mix(X @ v0, Y[4:7]); b1 = mix(b0, Y[7:10]); m = norm(u1 + v1); gira = lambda x_, y_: asse(np.cross(x_, y_), np.arctan2(np.linalg.norm(np.cross(x_, y_)), x_ @ y_)) if np.linalg.norm(np.cross(x_, y_)) > 1e-6 else np.eye(3)
            R = gira(norm(b0), b1); setattr(p, 'braccio_' + l, (u1, v1, .28 * (u1 - m * (u1 @ m)))); setattr(p, 'lama_' + l, (R @ b0, R @ e0)); p.D['hand_' + l] = R @ X @ q.D['hand_' + l]
            # il manico in fila con l'avambraccio: girato dalla mano dell'animatore, che lì ha la lama al contrario, saltava di 20 cm in un fotogramma (31/12)
            if l == 'l': p.manico_l = float(liscio(3.45, 3.70, T) * (1 - liscio(4.36, 4.60, T))) * w
            if 'upperarm_' + l in q.D: p.D['upperarm_' + l] = gira(norm(X @ u0), u1) @ X @ q.D['upperarm_' + l]
        return p
    def originale(s, sk, t):
        q = super().originale(sk, t)
        if s.gesti: q = s.scritti(q, t / s.durata)
        for da, a, k, su, giu in s.mani:
            from agili import ruota_braccio
            u = t / s.durata; w = float(liscio(da, da + .16, u) * (1 - liscio(a - .16, a, u)))
            if w > 0: q = ruota_braccio(q, k, V(*su) * w, V(*giu) * w, .8)
        for da, a, g, *di_lato in s.china:
            u = t / s.durata; w = float(liscio(da, da + .24, u) * (1 - liscio(a - .30, a, u)))
            if w > 0:
                from agili import Posa
                p = Posa(); p.__dict__.update(q.__dict__); p.D = dict(q.D); giri = {n: np.radians(g * w * f) for n, f in dict(pelvis=.15, spine_01=.40, spine_02=.75, spine_03=1., neck_01=.7, head=.35).items()}
                for n, b in giri.items():
                    if n not in p.D: continue
                    c, z = (b / g * x for x in (*di_lato, 0, 0)[:2]); p.D[n] = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]]) @ p.D[n]
                    if c or z: z *= n not in ('neck_01', 'head', 'pelvis'); p.D[n] = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]]) @ np.array([[np.cos(c), 0, np.sin(c)], [0, 1, 0], [-np.sin(c), 0, np.cos(c)]]) @ p.D[n]
                q = p
        return q
    def _cuci(s, P, B, t, st):
        super()._cuci(P, B, t, st)
        for l in 'lr' if s.leva else '':
            X = P[l][:, :2] - np.stack([0 * st, st], 1); v = np.hypot(*np.gradient(X, 1 / s.fps, axis=0).T); w = np.convolve(np.pad(liscio(.10, .45, v), 4, 'edge'), np.array([1, 2, 3, 4, 5, 4, 3, 2, 1]) / 25, 'valid'); w = np.maximum(w, liscio(.10, .45, v)) * liscio(0, .03, t)
            P[l][:, 2] += w * s.leva * np.exp(-np.maximum(P[l][:, 2], 0) / .03)
class Serie(Ritocchi, Paio): pass
Serie.__name__ = 'Paio'      # per mosse.py è sempre la stessa famiglia: movimenti veri
# x: verso la sua sinistra, y: indietro, z: su
DUE_TRE = dict(
    # il 2 si carica con la spalla destra indietro, si siede sulla gamba destra che ha appena posato larga e gira di tutto il busto; il 3 fa il contrario e si butta basso; poi risale piano: prima le gambe, il busto dopo, le braccia per ultime
    busto=[(2., 0, 0, 0), (2.12, 6, 10, -46), (2.27, 22, -8, -24), (2.42, 48, -34, 26), (2.56, 58, -40, 40), (2.70, 56, -40, 40), (2.86, 42, -26, 30), (3.06, 26, -6, 8), (3.22, 30, 2, -26), (3.40, 36, 4, -44), (3.60, 35, 4, -43), (3.80, 31, 3, -36), (4., 21, 2, -22), (4.20, 7, 0, -5), (4.36, 0, 0, 0), (5., 0, 0, 0)],
    r=[(2., 0, (-.9, .1, -.4), (-.7, -.4, .1), (-.9, .1, .3)), (2.12, 1, (-.90, .28, -.18), (-.78, -.05, .35), (-.85, .35, .40)), (2.26, 1, (-.86, -.20, -.22), (-.85, -.45, .08), (-.90, -.20, .20)), (2.40, 1, (-.30, -.88, -.28), (.10, -.98, .02), (-.20, -.92, .30)), (2.52, 1, (.40, -.84, -.30), (.90, -.42, .0), (.82, -.34, .46)),
       (2.68, 1, (.62, -.72, -.26), (.98, -.04, .08), (.84, .16, .52)), (2.86, 1, (.44, -.78, -.38), (.94, -.26, .16), (.76, .05, .62)), (3.06, 1, (-.40, -.50, -.72), (.05, -.80, .55), (-.05, -.45, .88)), (3.22, 1, (-.84, .05, -.25), (-.72, -.10, .68), (-.40, .05, .90)), (3.40, 1, (-.88, .36, .20), (-.78, .30, .55), (-.62, .30, .72)), # finito il taglio la mano non aspetta: scende larga dalla spalla all'anca, passa dietro e carica il quarto (30/12, quattordicesimo giro: restava alta e ferma un quarto di secondo)
       # e torna in guardia con una curva sola, vicino all'anca: dalla spalla scende, passa accanto al fianco e sale davanti. Larga di lato pareva un ripensamento (31/12, quindicesimo giro)
       (3.54, 1, (-.86, .28, -.26), (-.78, .16, .0), (-.72, .28, .62)), (3.68, 1, (-.64, .22, -.74), (-.66, .0, -.62), (-.88, .12, .24)), (3.82, 1, (-.48, .16, -.86), (-.50, -.46, -.66), (-.80, -.30, -.12)), (3.96, 1, (-.42, .08, -.90), (-.40, -.82, -.30), (-.62, -.74, .02)), (4.10, 1, (-.44, .0, -.90), (-.38, -.92, .0), (-.52, -.80, .24)), (4.24, 1, (-.54, -.08, -.84), (-.46, -.86, .12), (-.58, -.70, .28)), (4.38, .8, (-.72, -.14, -.64), (-.70, -.66, .10), (-.80, -.50, .22)), (4.58, 0, (-.7, -.2, -.6), (-.7, -.6, .1), (-.7, -.6, .1)), (5., 0, (-.7, -.2, -.6), (-.7, -.6, .1), (-.7, -.6, .1))],
    l=[(2., 0, (.4, .3, -.8), (.4, -.5, -.6), (.5, -.3, -.8)), (2.16, .8, (.56, .34, -.72), (.66, -.40, -.42), (.90, -.20, -.10)), (2.30, 1, (.54, .44, -.66), (.66, -.50, -.36), (.92, -.24, .02)), (2.46, 1, (.34, .60, -.66), (.30, -.70, -.42), (.80, -.55, -.02)), (2.80, 1, (.22, .82, -.52), (.18, -.84, -.40), (.62, -.72, -.22)), (3.04, 1, (.46, .62, -.62), (.40, -.86, -.30), (.62, -.72, -.30)), (3.22, 1, (.60, -.05, -.78), (.56, -.76, -.32), (.66, -.70, -.26)), (3.40, 1, (.74, -.52, -.42), (.76, -.56, -.32), (.78, -.58, -.24)), (3.60, 1, (.75, -.50, -.42), (.77, -.54, -.32), (.80, -.55, -.22)),
       # la sinistra scende appena fuori dal fianco e lì resta, col ferro in avanti e in fuori, finché il quarto non la chiama: davanti alla cintura, di spalle, spariva dietro il busto, e per incrociarsi con la destra la lama faceva mezzo giro in un decimo (31/12, sedicesimo giro)
       (3.72, 1, (.68, -.16, -.70), (.70, -.42, -.52), (.80, -.58, -.12)), (3.86, 1, (.56, .20, -.80), (.58, -.34, -.72), (.82, -.56, -.10)), (4.02, 1, (.52, .30, -.80), (.54, -.34, -.76), (.82, -.57, -.06)), (4.16, 1, (.52, .20, -.82), (.52, -.50, -.68), (.76, -.65, .0)), (4.28, 1, (.50, -.10, -.86), (.38, -.82, -.40), (.52, -.85, .05)), (4.40, .8, (.56, -.40, -.72), (.22, -.94, -.2), (.22, -.97, .06)), (4.52, 0, (.6, -.5, -.5), (.3, -.95, 0), (.3, -.95, .1)), (5.05, 0, (.80, .30, -.50), (.80, -.30, -.2), (.90, .05, .30)),
       # nel colpo che chiude la sinistra arriva larga da fuori: puntata in avanti con la destra, da dietro non si vedeva nessuna delle due
       (5.20, 1, (.84, .34, -.40), (.93, -.10, -.10), (.90, .16, .36)), (5.34, 1, (.88, .0, -.36), (.92, -.36, .02), (.93, -.20, .28)), (5.46, 1, (.80, -.36, -.40), (.76, -.62, .06), (.90, -.38, .22)), (5.70, 0, (.70, -.45, -.45), (.66, -.70, .06), (.86, -.45, .22)), (6., 0, (.70, -.45, -.45), (.66, -.70, .06), (.86, -.45, .22))])
# quando la serie si chiude al terzo colpo la risalita finisce con lui: il colpo dopo riparte dalla mossa dell'animatore
CHIUSA = {k: [r for r in v if r[0] < 3.7] + ([(3.80, 18, 2, -18), (4., 0, 0, 0)] if k == 'busto' else [(3.80, .55, *v[-1][2:]), (4., 0, *v[-1][2:])]) for k, v in DUE_TRE.items()}
def serie(sk, D, G):
    """I cinque colpi. G: la nostra guardia, già calcolata. 1 e 2 incrociano le due lame una dopo l'altra, 3 le porta insieme, 4 riapre di colpo le braccia incrociate, 5 si gira di schiena e affonda con tutte e due."""
    from pugnali_avanti import RITMI, CODA
    M = {}; f = D + A; W, _ = G.campiona(sk); P = {n: v for n, v in G.info[0]['P'].items()}; pg = {k: np.array(G.pose[0][k], float) for k in ('pl', 'pr')}; g = da_mossa(sk, W[0], P, pg); fine = dict(b=g.bac.copy(), **{k: v.copy() for k, v in pg.items()}); mia = {l: (np.asarray(G.pose[0]['e_' + l], float), 0.) for l in 'rl'}
    def colpo(n, pezzi, prima=None, tagli=None, scia=(.22, .62), **k):
        if SOLO and n not in SOLO: return
        pi, fr = k.pop('piante', None), k.pop('frena', 0.); re, mani, china, posto = k.pop('regge', ()), k.pop('mani', ()), k.pop('china', ()), k.pop('gesti', 0); d, c = k.pop('ritmo', None) or RITMI[n.rstrip('cf')]; coda = k.pop('coda', CODA); stretto = k.pop('corto', {}); x = M[n] = Serie(n, d, [(t * d, f, b, o) for t, b, o in pezzi], coda=coda, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine'), *k.pop('poi', ())], inizio=prima and M[prima].dove(M[prima].durata), fine=fine, colpo=c * d, tiene=k.pop('tiene', .82) * d, guardia=g, capi=(presa(M[prima].scelte, int(round(M[prima].durata * 60))) if prima else mia, mia), entra=k.pop('entra_', 0. if prima else .10), esce=k.pop('esce', .44), alto=k.pop('alto', .60), passo=k.pop('passo', .8), polso=k.pop('polso', 4), sfuma_s=k.pop('sfuma_s', .10), centro=k.pop('centro', (0, -.36)), tagli=tagli or {'r': [scia], 'l': [scia]}, **k); x.corto, x.regge, x.sguardo, x.mani, x.leva, x.china = stretto, re, .6, mani, .022, china; x.gesti, x.posto_, x.dure = (CHIUSA if n == 'attacco3f' else DUE_TRE if posto else None), posto, tuple(RITMI[f'attacco{q}'][0] for q in (2, 3, 4, 5)); x.tondo = True; x.piante, x.frena = pi, fr; x.campiona(sk); return x
    # allo specchio (`~`, vero.py): così il primo colpo parte col piede sinistro già avanti, com'è la guardia, e l'ultimo ci torna. Prima i piedi si scambiavano due volte in due decimi (29/12)
    A1, A2, A3, H1, RA = 'SS_DW_Light_Attack_01~', 'SS_DW_Light_Attack_02~', 'SS_DW_Light_Attack_03~', 'SS_DW_Charge01_Heavy~', 'SS_DW_Run_Attack~'
    # dopo ogni colpo la lama torna in guardia per la via più corta: per questo l'ultimo istante di ogni clip non è la sua fine
    # finito il taglio comincia subito il caricamento del colpo dopo, che nell'originale parte dalla stessa posa: niente attese (Daniele, 27/12: "a scatti")
    # le gambe (29/12, passi_veri.py): a ogni colpo cambia la gamba avanti, uno sinistro (che è già avanti in guardia e fa un affondo), due destro, tre sinistro, quattro destro, cinque sinistro. Nell'originale il destro faceva un metro e mezzo in un decimo di secondo,
    # e nel terzo la coscia sinistra girava di 34 gradi in un fotogramma. Sta più basso del Guerriero, e i passi sono corti e svelti
    dur = {n: RITMI[n][0] for n in RITMI}; gambe = lambda *a, **k: alterna(dur, 'lr', *a, x=dict(l=.18, r=-.20), **{'av': .46, 'dietro': -.20, **k})
    # quote diverse (30/12, revisore: "testa sempre alla stessa altezza e gambe quasi uguali"): il secondo è un affondo basso, lungo, col busto piegato; il terzo si alza dritto con le lame sopra la testa e un passo corto; il quarto ricade
    B1 = [(.12, -.05, .01, .05), (.26, -.02, .10, .02), (.40, .03, .20, -.01), (.52, .05, .23, -.02), (.66, .02, .17, -.01), (.80, .0, .09, -.02), (1., .04, .03, -.05)]; B2 = [(.12, .04, .06, -.07), (.25, .135, .165, -.145), (.40, .24, .385, -.245), (.54, .245, .42, -.25), (.70, .15, .33, -.195), (.84, .05, .21, -.125), (1., -.03, .07, -.12)]
    B3 = [(.12, .0, .08, -.14), (.26, .08, .20, -.21), (.38, .15, .31, -.25), (.56, .16, .33, -.25), (.70, .14, .29, -.235), (.85, .09, .20, -.185), (1., .03, .11, -.125)]; B1C = [(.12, -.02, .05, -.10), (.26, .08, .14, -.17), (.36, .17, .24, -.225), (.46, .19, .25, -.215), (.60, .10, .16, -.13), (.76, -.01, .09, -.045), (1., -.08, .03, .01)]; B4 = [(.12, -.03, .09, -.085), (.26, -.01, .16, -.09), (.40, .03, .24, -.10), (.52, .05, .27, -.08), (.66, .02, .17, -.05), (.80, .0, .09, -.03), (1., .04, .03, -.03)]
    B5 = [(.10, -.04, .05, -.05), (.22, .0, .15, -.04), (.36, .03, .25, -.08), (.48, .05, .29, -.12), (.62, .04, .27, -.08), (.80, .02, .19, -.02), (1., .01, .11, .02)]
    P = {1: gambe(1, B1, 2, av=.58, dietro=-.30, poi=.48, stacca=(.87, .80), giu=.20), 2: gambe(2, B2, 3, 1, av=.34, largo=.48, poi=.46, tocca=.20, giu=.35, via=.60, stacca=(.80, .87)), 3: gambe(3, B3, 4, 2, av=.74, largo=.46, via=.64, dietro=-.29), 4: gambe(4, B4, 5, 3), 5: gambe(5, B5, None, 4, av=.54), '3f': gambe(3, B3, None, 2, av=.74, largo=.46, resta=.20), '1c': gambe(1, B1C, 2, dietro=-.30, poi=.48, stacca=(.87, .80), giu=.20)}
    colpo('attacco1', [(0, A1, 0), (.12, A1, .14), (.23, A1, .30), (.31, A1, .385), (.40, A1, .465), (.52, A1, .54), (.62, A1, .60), (.75, A2, .055), (1, A2, .24), (1.24, A1, .76), (2, A1, .84)], polso=7, sfuma_s=.12, entra_=.15, tagli={'l': [(.30, .56)], 'r': [(.26, .54)]}, regge=[(.64, 1.05, 'r')], mani=[(.50, 1.4, 'l', (1.05, 0, .05), (1.25, 0, .10))], piante=P[1], frena=4.)
    colpo('attacco2', [(0, A2, .24), (.16, A2, .32), (.27, A2, .38), (.40, A2, .445), (.54, A2, .535), (.62, A2, .59), (.75, A3, .055), (1, A3, .24), (1.24, A2, .82), (2, A2, .90)], 'attacco1', sfuma_s=.12, tagli={'l': [(.28, .60)], 'r': [(.22, .56)]}, regge=[(0, .22, 'r'), (.64, 1.05, 'l')], mani=[(-.4, .34, 'l', (1.05, 0, .05), (1.25, 0, .10))], gesti=2, piante=P[2], frena=4.)
    colpo('attacco3', [(0, A3, .24), (.16, A3, .33), (.28, A3, .385), (.40, A3, .474), (.51, A3, .546), (.60, A3, .595), (.70, RA, .15), (1, RA, .29), (1.24, A3, .72), (1.84, A3, .80)], 'attacco2', sfuma_s=.08, tagli={'l': [(.20, .56)], 'r': [(.08, .36)]}, regge=[(0, .20, 'l'), (.66, 1.05, 'r')], gesti=3, piante=P[3], frena=4.)
    colpo('attacco4', [(0, RA, .29), (.16, RA, .365), (.27, RA, .41), (.40, RA, .465), (.54, RA, .53), (.64, RA, .575), (.72, A3, .08), (1, A3, .155), (1.24, RA, .67), (1.84, RA, .75)], 'attacco3', sfuma_s=.09, centro=(0, -.36), tagli={'l': [(.26, .60)], 'r': [(.26, .60)]}, mani=[(.62, 1.4, 'r', (-.20, .05, .10), (-.15, 0, .10))], china=[(.06, .84, 14)], gesti=4, piante=P[4], frena=4.)
    colpo('attacco5', [(0, A3, .155), (.06, A3, .17), (.14, H1, .36), (.25, H1, .44), (.33, H1, .485), (.40, H1, .54), (.48, H1, .59), (.56, RA, .39), (.66, RA, .465), (.80, RA, .54), (1, RA, .60), (1.2, RA, .66), (1.6, RA, .78)], 'attacco4', centro=(0, -.40), sfuma_s=.07, sfumi={1: .17, 2: .12}, scia=(.20, .80), tagli={'l': [(.24, .48), (.62, .80)], 'r': [(.24, .48)]}, mani=[(.40, .84, 'r', (-.05, -.10, .45), (-.05, 0, .30))], gesti=5, piante=P[5], frena=4.)      # affonda con tutte e due, poi le riapre larghe: da dietro il colpo che chiude finiva nascosto dal corpo
    colpo('attacco3f', [(0, A3, .24), (.16, A3, .33), (.28, A3, .385), (.40, A3, .474), (.51, A3, .546), (.60, A3, .595), (.79, A1, .09), (1, A1, .17), (1.24, A3, .72), (1.84, A3, .80)], 'attacco2', sfuma_s=.08, sfumi={1: .15}, tagli={'l': [(.20, .56)], 'r': [(.08, .36)]}, regge=[(0, .20, 'l'), (.66, 1.05, 'r')], mani=[(.62, 1.0, 'l', (.10, -.35, .20), (.10, -.45, .40))], gesti=3, piante=P['3f'], frena=4.)
    colpo('attacco1c', [(0, A1, .17), (.12, A1, .25), (.23, A1, .325), (.31, A1, .39), (.40, A1, .465), (.52, A1, .54), (.62, A1, .60), (.75, A2, .055), (1, A2, .24), (1.24, A1, .76), (2, A1, .84)], 'attacco3f', polso=7, sfuma_s=.12, tagli={'l': [(.30, .56)], 'r': [(.26, .54)]}, regge=[(.64, 1.05, 'r')], mani=[(.50, 1.4, 'l', (1.05, 0, .05), (1.25, 0, .10))], piante=P['1c'], frena=4.)
    if SOLO: return M
    # le abilità: tempi e istanti dei colpi sono quelli della simulazione (gioco/azioni.ts). Le altre restano quelle di pugnali_avanti.py: lì non si taglia da vicino
    H2 = 'SS_DW_Charge02_Heavy~'
    AD, HD, RD = (x[:-1] for x in (A3, H1, RA))      # queste due dritte: il passo comincia già col sinistro avanti, e la lama la tira la destra
    colpo('lame_gemelle', [(0, A1, .02), (.08, A1, .16), (.17, A1, .31), (.24, A1, .37), (.313, A1, .43), (.40, A1, .49), (.45, A1, .535), (.49, H2, .455), (.563, H2, .515), (.625, H2, .59), (.688, H2, .665), (.75, H2, .72), (.813, H2, .775), (.90, H2, .85), (1, H2, .93), (1.25, H2, 1.10), (1.525, H2, 1.17)], ritmo=(.80, .313), scia=(.18, .92), sfuma_s=.07, centro=(0, -.50), corto={0: .55, 1: .7}, tiene=.93, alto=.9, poi=[(.30, 'passo'), (.92, 'passo')], tagli={'l': [(.26, .46), (.52, .66)], 'r': [(.24, .44), (.60, .84)]})
    colpo('passo_ombra', [(0, RD, .345), (.30, RD, .385), (.66, RD, .455), (.84, RD, .505), (1, RD, .545), (1.35, RD, .60), (2.2, RD, .72)], ritmo=(.35, .66), scia=(.30, 1.), entra_=0., tiene=1.05, alto=.9, tagli={'r': [(.40, .95)], 'l': [(.40, .95)]})
    colpo('lama_volante', [(0, AD, .10), (.12, AD, .15), (.25, HD, .36), (.38, HD, .43), (.52, HD, .49), (.62, HD, .53), (.76, HD, .585), (.95, HD, .635), (1.3, HD, .67), (1.7, RD, .60), (2.05, RD, .68)], ritmo=(.40, .62), scia=(.40, .84), tiene=1.02, entra_=.06, sfuma_s=.07, alto=.9, tagli={'r': [(.38, .84)], 'l': []}, poi=[(.60, 'passo')])
    # i potenziamenti: si raccoglie basso e riapre le due lame; oppure le lame salgono larghe e si passano il veleno scendendo
    DR, B = 'SS_DW_Roll_Attack~', dict(entra_=.14, esce=.5, tiene=.95, sfuma_s=.12, alto=.85, centro=(0, -.12), scia=(.40, 1.), tagli={'r': [], 'l': []}, posto=1.2)
    colpo('velo_notte', [(0, DR, .04), (.30, DR, .13), (.56, DR, .24), (.75, DR, .31), (.98, DR, .39), (1.24, DR, .46), (1.6, DR, .56), (2., DR, .70), (2.5, DR, .84)], ritmo=(.5, .75), **B)
    colpo('veleno_lunare', [(0, A3, .08), (.22, A3, .20), (.44, A3, .31), (.62, A3, .37), (.84, A3, .43), (1.04, A3, .50), (1.3, A3, .58), (1.8, A3, .80), (2.4, A3, 1.06)], ritmo=(.5, .62), **B)
    return M
