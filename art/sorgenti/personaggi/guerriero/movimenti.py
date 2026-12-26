"""Le mosse del Guerriero, scritte posa per posa. Ogni posa dice dove stanno bacino, busto, testa, impugnatura e lama; i passi dicono dove
si appoggiano i piedi nel mondo. Le ossa si ricavano da lì (scheletro.py). Nessuna animazione presa da fuori.

Come si legge una posa (metri e gradi; fronte -Y, z in alto, destra del personaggio = -X):
  bac  spostamento del bacino nel mondo      bacr/pet/tes  (avanti, di lato verso sinistra, gira verso sinistra) di bacino, petto, testa
  md/ml impugnatura destra e pugno sinistro, misurati dal centro delle spalle      lama  direzione della lama      due  1 = due mani
  gor/gol verso del gomito (nel busto)       sr/sl  spalla (alza, porta avanti)       tl/tr tallone alzato      yl/yr piede girato in più
  gil/gir ginocchio aperto in fuori, gradi     ril/rir piede steso sul bordo esterno (seduti a gambe incrociate)
Il tempo e' in frazioni della durata decisa dalla simulazione; oltre 1 c'e' la coda, il ritorno in guardia che ogni comando puo' interrompere.
Lo spostamento lo fa il gioco: qui si conosce la sua curva (SPOSTA) e i piedi restano fermi dove appoggiano."""
import math
import numpy as np
from scheletro import V, norm, liscio, rx, ry, rz, eul, asse, perp, quat, curva, sfuma, Scheletro
from base import Base, Unita
FPS = 60
DATI, SK = '', None         # cartella delle registrazioni e scheletro: li mette chi chiama (mosse.py)
CANALI = dict(bac=(0, 0, -.03), bacr=(0, 0, 0), pet=(0, 0, 0), tes=(0, 0, 0), md=(-.38, -.10, -.56), ml=(.36, -.08, -.56), lama=(-.4, -.3, -.86), lamas=(.4, -.3, -.86), gor=(-.55, .75, -.35), gol=(.55, .75, -.35), sr=(0, 0), sl=(0, 0), pol=(0, 0, 0), por=(0, 0, 0), taglio=(0, -.8, -.4), pugno=(.7,), pugnor=(.7,), due=(0,), rollio=(0,), tl=(0,), tr=(0,), yl=(0,), yr=(0,), zl=(0,), zr=(0,), gil=(0,), gir=(0,), ril=(0,), rir=(0,), indice=(0,), terra=(.06,))
# chi parte prima e chi segue, in secondi: il bacino guida, il busto segue, il braccio e la lama arrivano
GUIDA = dict(bac=-.012, bacr=-.020, pet=-.008, tes=-.014, lama=.004, lamas=.004, ml=.012, gol=.012)
MORBIDO = .0085           # sigma della media nel tempo, in secondi

def passo_moto(d, da, a, durata, coda, fps=240):
    """La strada che il gioco fa fare al personaggio durante la mossa (apps/client/src/gioco: azioni.ts, movimento.ts)."""
    n = int(round((durata + coda) * fps)) + 1; x = np.zeros(n); v = 0.; q = 0.
    for i in range(1, n):
        e = (i / fps) / durata
        if d and da < e < a: v = d / ((a - da) * durata)
        else: v = max(0, v - 62 / fps)
        q += v / fps; x[i] = q
    return x
SPOSTA = dict(attacco1=(.5, .2, .5), attacco2=(.5, .2, .5), attacco3=(.9, .2, .5), attacco4=(.6, .2, .5), attacco5=(1., .2, .5))

def tratto(T, Y, t, m0, m1):
    """Curva per punti con la velocità voluta ai due capi."""
    T, Y = np.asarray(T, float), np.asarray(Y, float); h = np.diff(T)[:, None]; s = np.diff(Y, axis=0) / h; m = np.zeros_like(Y); m[0], m[-1] = m0, m1; m[1:-1] = (s[:-1] * h[1:] + s[1:] * h[:-1]) / (h[1:] + h[:-1])
    i = int(np.clip(np.searchsorted(T, t, 'right') - 1, 0, len(T) - 2)); H = h[i]; u = (t - T[i]) / H; return (2*u**3 - 3*u**2 + 1) * Y[i] + (u**3 - 2*u**2 + u) * H * m[i] + (3*u**2 - 2*u**3) * Y[i+1] + (u**3 - u**2) * H * m[i+1]
class Passo:
    """Un passo: dall'istante a all'istante b il piede si stacca, passa e si riappoggia in (x, y) girato di g gradi."""
    def __init__(s, a, b, x, y, g, alza=.09, rulla=1., forma=None): s.a, s.b, s.x, s.y, s.g, s.alza, s.rulla, s.forma = a, b, x, y, g, alza, rulla, forma
class Mossa:
    def __init__(s, nome, durata, pose, piedi=None, coda=0., ciclo=False, eventi=(), extra=None, da=None, filo=1., fps=FPS, guida=1., gira=None, avanza=None, insieme=False):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, coda, ciclo, list(eventi), extra, filo, fps, guida, gira; s.insieme = insieme
        s.viene = (da[0].nome, da[1]) if da else None; s.tot = durata + coda; s.n = max(2, int(round(s.tot * fps)) + 1); s.strada = passo_moto(*SPOSTA.get(nome, (0, 0, 0)), durata, coda) if not avanza else sum(d * liscio(a * durata, b * durata, np.arange(int(round((durata + coda) * 240)) + 1) / 240) for d, a, b in avanza); s.arrivo = float(s.strada[-1])
        s.can = {k: ([], []) for k in CANALI}; s.piedi = piedi or {}
        if da is not None:
            m, u = da; q = m.valori(np.array([u * m.durata]), guida=False)
            for k in CANALI: s.can[k][0].append(0.); s.can[k][1].append(q[k][0])
            f = m.pianta(np.array([u * m.durata])); rel = float(np.interp(u * m.durata, np.arange(len(m.strada)) / 240, m.strada))
            for k in 'lr': x = f[k][0]; s.piedi.setdefault(k, [None])[0] = (x[0], x[1] + rel, x[4], x[3])
            s.can['bac'][1][-1] = s.can['bac'][1][-1] + V(0, 0 if getattr(m, 'insieme', False) else rel, 0)
        grezzi = {}
        for t, d in pose:
            for k, v in d.items():
                if k not in CANALI: raise KeyError(k)
                grezzi.setdefault(k, []).append((t * durata, np.atleast_1d(np.array(v, float))))
        for k in CANALI:          # prima il petto, poi quello che si misura rispetto al petto
            if k not in grezzi and not s.can[k][0]: grezzi[k] = [(0., np.atleast_1d(np.array(CANALI[k], float)))]
        for k in [k for k in CANALI if k not in ('md', 'ml', 'lama', 'lamas')] + ['md', 'ml', 'lama', 'lamas']:
            for t, v in grezzi.get(k, []):
                if k in ('md', 'ml', 'lama', 'lamas'): v = (norm(v) if k in ('lama', 'lamas') else v) @ eul(s._v('pet', np.array([t]))[0])       # nello spazio del petto
                s.can[k][0].append(t); s.can[k][1].append(v)
        if ciclo:
            for k, (T, Y) in s.can.items():
                if len(T) > 1: T.append(s.tot); Y.append(Y[0].copy())
    def metri(s, t): return np.interp(t, np.arange(len(s.strada)) / 240, s.strada)
    def _v(s, k, t): T, Y = s.can[k]; return curva(T, Y, t, s.ciclo and len(T) > 1)
    def valori(s, t, guida=True):
        out = {}; fine = np.minimum(liscio(0, .05, t), 1 - liscio(s.tot - .05, s.tot, t)) if not s.ciclo else np.ones_like(t)
        for k in CANALI: out[k] = s._v(k, t - (GUIDA.get(k, 0) * s.kg * fine if guida else 0))
        return out
    def pianta(s, t):
        """Piedi nel mondo: x, y, z, tallone, giro."""
        out = {}
        for k, seg in (('l', 1), ('r', -1)):
            L = s.piedi.get(k) or [(seg * .17, 0, seg * 15, 0)]; x0 = np.array((*L[0], 0)[:4], float); A = np.zeros((len(t), 5)); A[:, :2] = x0[:2]; A[:, 4] = x0[2]; A[:, 3] = x0[3]; prima = x0
            for p in L[1:]:
                a, b = p.a * s.durata, p.b * s.durata; q = (t - a) / (b - a); w = np.interp(q, *zip(*[(0, 0), (.12, .035), (.3, .22), (.5, .52), (.7, .82), (.88, .975), (1, 1)])); w = np.where((q > 0) & (q < 1), sfuma(w[:, None], .0)[:, 0], w); dopo = np.array((p.x, p.y, p.g))
                for j, c in ((0, 0), (1, 1), (4, 2)): A[:, j] += (dopo[c] - prima[c]) * w
                A[:, 2] += p.alza * np.where((q > 0) & (q < 1), np.sin(math.pi * np.clip(q, 0, 1) ** .85) ** 1.15, 0)
                A[:, 3] += np.interp(q, [-.45, -.12, .18, .5, .82, .97, 1.2], [0, 24, 42, 14, -11, -9, 0]) * p.rulla - prima[3] * liscio(-.2, .3, q); prima = np.array([p.x, p.y, p.g, 0])
            out[k] = A
        return out
    def campiona(s, sk):
        """Rotazioni globali (nome -> n x 3 x 3) e spostamento del bacino, a s.fps."""
        F = 4; N = (s.n - 1) * F + 1; t = np.linspace(0, s.tot, N); C = s.valori(t); f = s.pianta(t); sig = getattr(s, 'morbido', MORBIDO) * (N - 1) / s.tot; strada = np.interp(t, np.arange(len(s.strada)) / 240, s.strada)
        for k in CANALI: C[k] = sfuma(C[k], sig, s.ciclo)
        for k in 'lr':
            A = f[k]; A[:, 1] += strada; A[:, 3] += C['t' + k][:, 0]; A[:, 4] += C['y' + k][:, 0]; A[:, 2] += C['z' + k][:, 0]
            q = A[:, 2] > 1e-4; a = sfuma(A, sig * .8, s.ciclo); m = sfuma(q[:, None].astype(float), sig, s.ciclo) * q[:, None]; A[:, 2:] = a[:, 2:]; A[:, 2] = np.where(q, np.maximum(A[:, 2], 0), 0)
        C['bac'][:, 1] += 0 if getattr(s, 'insieme', False) else strada; P = []      # insieme: il bacino è scritto rispetto al personaggio che avanza
        for i in range(0, N, F):
            p = {k: C[k][i] for k in CANALI}
            for k in 'lr': A = f[k][i]; p['p' + k] = V(A[0], A[1], A[2]); p['p' + k + 'a'] = (A[3], A[4])
            if s.extra: s.extra(p, t[i] / s.durata, t[i])
            P.append(p)
        s.pose = P; W, B, tip = [], [], []; pronto = False
        def giro():
            W.clear(); B.clear(); tip.clear(); s.info = []; sk.prec = sk.prec if s.ciclo and pronto else {}
            for i, p in enumerate(P):
                D, b = sk.risolvi(p); l = norm(D['presa_r'] @ sk.mano['r'][0]); e = norm(D['presa_r'] @ sk.mano['r'][1]); g = sk.P['presa_r'] + V(0, 0, 0); g = g - V(0, np.interp(t[i * F], np.arange(len(s.strada)) / 240, s.strada), 0)
                W.append({n: D[n] for n in sk.ordine}); B.append(b); tip.append((g + l * .72, l, e)); s.info.append({**sk.info, 'P': {n: v.copy() for n, v in sk.P.items()}})
        giro()
        if sk.lama and all(float(p['due'][0]) > .999 for p in P): s._due_mani(sk, P, t[::F]); giro(); s.sposta_bacino = np.array(B); s.lame = tip; return W, s.sposta_bacino
        if sk.coppia: s._coppia(sk, P, t[::F]); giro(); s.sposta_bacino = np.array(B); s.lame = tip; return W, s.sposta_bacino
        if s.ciclo: pronto = True; giro()
        for k in 'lr':            # la correzione del gomito si liscia nel tempo
            a = np.array([[i.get('tot_' + k, 0.)] for i in s.info])
            if np.abs(a).max() > .01:
                for p, x in zip(P, sfuma(a, 2.2 * s.fps / 60, s.ciclo)[:, 0]): p['tot_' + k] = x
        if not s.filo: giro()
        if s.filo > 0:            # il filo guarda dove la lama sta andando
            tu = np.arange(s.n) / s.fps / s.durata; ev = [e for e, n in s.eventi if n.startswith('scia')] or [9, 9]; fin = liscio(ev[0] - .10, ev[0] + .02, tu) * (1 - liscio(ev[-1] - .04, ev[-1] + .12, tu)); X = np.array([x[0] for x in tip]); v = np.gradient(X, 1 / s.fps, axis=0) if not s.ciclo else np.gradient(np.vstack([X[-2], X, X[1]]), 1 / s.fps, axis=0)[1:-1]; an = []
            for i, (g, l, e) in enumerate(tip):
                q = perp(v[i], l); sp = np.linalg.norm(q); w = float(liscio(2.5, 8, sp) * fin[i]) * s.filo
                if w <= 0: an.append((0., 0.)); continue
                q = q / sp; a = math.degrees(math.atan2(np.cross(e, q) @ l, e @ q)); an.append((np.clip(a, -50, 50) * (1 - float(liscio(95, 150, abs(a)))), w))
            a = np.array(an); num = sfuma((a[:, 0] * a[:, 1])[:, None], 1.6, s.ciclo)[:, 0]
            for i, p in enumerate(P): p['rollio'] = float(p['rollio'][0]) + num[i]
            giro()
        s.sposta_bacino = np.array(B); s.lame = tip; return W, s.sposta_bacino
    def _due_mani(s, sk, P, t):
        """Arma a due mani: gomiti e giro delle mani si scelgono guardando tutta la mossa (due_mani.py). Il filo guarda dove va la lama mentre taglia."""
        import due_mani as dm; righe, g, b = [], [], []
        for p in P:
            sk.risolvi(p); w = sk.voglia; r = dict(b=w['b'])
            for k, x in (('r', w['g']), ('l', w['g'] - w['b'] * sk.elsa)): a = sk._clavicola(p, k, w['Rt'], x, lambda n: sk.P.__setitem__(n, sk.P[sk.o[n][0]] + sk.D[sk.o[n][0]] @ (sk.H(n) - sk.H(sk.o[n][0]))) or sk.P[n]); r['a_' + k], r['g_' + k], r['p_' + k] = a.copy(), x, w['Rt'] @ norm(np.array(p['go' + k], float))
            righe.append(r); g.append(w['g']); b.append(w['b'])
        via = np.interp(t, np.arange(len(s.strada)) / 240, s.strada); X = np.array(g) + np.array(b) * sk.lama * .8 - np.stack([0 * via, via, 0 * via], 1); v = np.gradient(X, 1 / s.fps, axis=0); tu = t / s.durata; ev = [e for e, n in s.eventi if n.startswith('scia')]; w = np.zeros(len(t))
        for a, z in zip(ev[::2], ev[1::2]): w = np.maximum(w, liscio(a - .06, a + .04, tu) * (1 - liscio(z - .02, z + .10, tu)))
        v = v - np.array(b) * (v * np.array(b)).sum(1, keepdims=True); sp = np.linalg.norm(v, axis=1); w = w * liscio(3, 9, sp); v = v / np.maximum(sp, 1e-6)[:, None]; o = dm.scegli(sk, righe, s.fps, s.ciclo, (v, w))
        for i, p in enumerate(P):
            for k in 'lr': p['e_' + k], p['s_' + k + '_'] = o['e_' + k][i], o['s_' + k][i]; p['q_' + k] = righe[i]['p_' + k]
    def _coppia(s, sk, P, t):
        """Due armi corte: come sopra, un braccio per volta, ognuno col filo dove va la sua lama. scias: tagli della sinistra; senza, valgono per tutte e due."""
        import due_mani as dm; righe = []
        for p in P:
            sk.risolvi(p); w = sk.voglia; r = {}
            for k in 'rl': a = sk._clavicola(p, k, w['Rt'], w['g_' + k], lambda n: sk.P.__setitem__(n, sk.P[sk.o[n][0]] + sk.D[sk.o[n][0]] @ (sk.H(n) - sk.H(sk.o[n][0]))) or sk.P[n]); r['a_' + k], r['g_' + k], r['b_' + k], r['p_' + k] = a.copy(), w['g_' + k], w['b_' + k], w['Rt'] @ norm(np.array(p['go' + k], float))
            righe.append(r)
        via = np.interp(t, np.arange(len(s.strada)) / 240, s.strada); tu = t / s.durata; filo = {}; tagli = getattr(s, 'tagli', None) or {}
        for k, seg in (('r', sk.coppia_r), ('l', sk.coppia)):
            b = np.array([r['b_' + k] for r in righe]) * seg; X = np.array([r['g_' + k] for r in righe]) + b * .30 - np.stack([0 * via, via, 0 * via], 1); v = np.gradient(X, 1 / s.fps, axis=0); w = np.zeros(len(t))
            for a, z in tagli.get(k, ()): w = np.maximum(w, liscio(a - .06, a + .04, tu) * (1 - liscio(z - .02, z + .10, tu)))
            v = v - b * (v * b).sum(1, keepdims=True); sp = np.linalg.norm(v, axis=1); filo[k] = (v / np.maximum(sp, 1e-6)[:, None], w * liscio(2.5, 7, sp) * (.12 if sk.vuota else 1.))      # con una mano sola il manico rotola nel pugno (gira, in mosse.py): il polso resta comodo
        if sk.tira:      # arco: il dorso guarda sempre il bersaglio; la destra, quando tiene la corda, ha le nocche dalla stessa parte
            m = np.array([norm(np.ravel(p['taglio']).astype(float)) for p in P]); q = np.zeros(len(P))
            for a, z, *_ in getattr(s, 'corda', None) or (): q = np.maximum(q, liscio(a - .05 / s.durata, a, tu) * (1 - liscio(z, z + .012 / s.durata, tu)))
            stretto = np.array([float(np.clip(np.ravel(p['terra'])[0], 0, 1)) for p in P])
            for k, w in (('l', stretto), ('r', q * stretto)): b = np.array([r['b_' + k] for r in righe]); v = m - b * (m * b).sum(1, keepdims=True); filo[k] = (v / np.maximum(np.linalg.norm(v, axis=1), 1e-6)[:, None], w)
        o = dm.scegli(sk, righe, s.fps, s.ciclo, filo)
        for i, p in enumerate(P):
            for k in 'lr': p['e_' + k], p['s_' + k + '_'] = o['e_' + k][i], o['s_' + k][i]; p['q_' + k] = righe[i]['p_' + k]
def eul_n(A): return [eul(a) for a in A]
class Registrata(Mossa):
    """Una mossa che parte da un movimento registrato (base.py). ritmo: (frazione della mossa, istante originale) decide dove correre e dove tenere;
    piu: correzioni sommate, (frazione, {canale: quanto}); mie: canali riscritti da capo (None = da dove era finita la mossa prima);
    piedi: passi scritti a mano al posto di quelli originali; accorcia: (da, a, metri, parti) in istanti originali, toglie strada mentre quelle parti sono in volo;
    arrivo: strada totale che fa il gioco; guardia: (da, a) in frazioni, quando si rimette in guardia con due passi corti."""
    def __init__(s, nome, durata, base, ritmo, piu=(), mie=None, accorcia=(), coda=0., eventi=(), piedi=None, da=None, arrivo=0., guardia=None, filo=.8, fps=FPS, guida=0., mondo=None):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, coda, False, list(eventi), None, filo, fps, guida, None
        s.viene = (da[0].nome, da[1]) if da else None; s.tot = durata + coda; s.n = int(round(s.tot * fps)) + 1; s.base, s.accorcia, s.guardia, s.arrivo = base, accorcia, None, arrivo; s.rit = ([a * durata for a, _ in ritmo], [[b] for _, b in ritmo]); s.can = {}; s.sposta = V(0, 0); mie = dict(mie or {})
        for t_, d in piu:
            for k, v in d.items(): s.can.setdefault('+' + k, ([], [])); s.can['+' + k][0].append(t_ * durata); s.can['+' + k][1].append(np.atleast_1d(np.array(v, float)))
        s.piedi = None; t = np.arange(int(round(s.tot * 240)) + 1) / 240; s.strada = np.zeros(len(t))
        if da is not None:       # i piedi partono da dove la mossa prima li aveva lasciati, rispetto al personaggio
            m, u = da; q = np.array([u * m.durata]); f = m.pianta(q); rel = m.metri(q)[0]; g = {k: f[k][0] + np.array([0, rel, 0, 0, 0]) for k in 'lr'}; C0 = m.valori(q)
            for k in mie:
                if mie[k][0][1] is None: mie[k] = [(mie[k][0][0], C0[k][0] + (V(0, rel, 0) if k == 'bac' else 0)), *mie[k][1:]]
            if piedi: piedi = {k: [(g[k][0], g[k][1], g[k][4], g[k][3]), *piedi[k][1:]] for k in 'lr'}
            else: h = s.pianta(np.array([0.])); s.sposta = ((g['r'] + g['l'])[:2] - (h['r'] + h['l'])[0, :2]) / 2
        s.mie = {k: ([a * durata for a, _ in L], [np.atleast_1d(np.array(v, float)) for _, v in L]) for k, L in mie.items()}; s.piedi, s.guardia = piedi, guardia
        s.sopra = {}
        for k, L in (mondo or {}).items():      # lama e mani scritte nello spazio del mondo: si portano nel petto di quell'istante. None = resta il movimento registrato
            T_ = np.array([a * durata for a, _ in L]); R = eul_n(s.valori(T_)['pet']); ultimo = [v for _, v in L if v is not None]; Y = []
            for i, (_, v) in enumerate(L):
                pieno = v is not None; v = v if pieno else min(((abs(j - i), w) for j, (_, w) in enumerate(L) if w is not None), key=lambda x: x[0])[1]; Y.append(np.r_[(V(*v) if k in ('gor', 'gol') else (norm(v) if k in ('lama', 'lamas') else V(*v)) @ R[i]), float(pieno)])
            s.sopra[k] = (list(T_), Y)
        y = -s.valori(t)['bac'][:, 1]; y = np.maximum.accumulate(sfuma(np.maximum(y - y[0], 0)[:, None], 6)[:, 0]); y = np.minimum(y - y[0], arrivo); s.strada = y + (arrivo - y) * liscio(.45 * durata, .95 * durata, t); s.__dict__.pop('_passi', None); s.__dict__.pop('_f', None)
    def _tempo(s, t): return curva(*s.rit, t)[:, 0]
    def _via(s, q, parte): return sum((dy * liscio(a, b, q) for a, b, dy, parti in s.accorcia if parte in parti), np.zeros(len(q)))
    def valori(s, t, guida=True):
        q = s._tempo(t); out = {k: np.repeat(np.atleast_2d(np.array(v, float)), len(t), 0) for k, v in CANALI.items()}; qb = np.minimum(q, s._tempo(np.array([s.guardia[0] * s.durata]))[0]) if s.guardia else q
        for k, v in zip(('pet', 'tes', 'md', 'ml', 'lama', 'gor', 'gol'), s.base.riga(q, 'pet', 'tes', 'md', 'ml', 'lama', 'gor', 'gol')): out[k] = v
        out['bac'], out['bacr'] = s.base.riga(qb, 'bac', 'bacr'); out['bac'] = out['bac'] + np.stack([np.full(len(t), s.sposta[0]), s.sposta[1] + s._via(qb, 'b'), np.zeros(len(t))], 1)
        for k, (T_, Y) in s.mie.items(): out[k] = curva(T_, Y, t)
        for k in CANALI:
            if '+' + k in s.can: out[k] = out[k] + curva(*s.can['+' + k], t)
        for k, (T_, Y) in getattr(s, 'sopra', {}).items(): z = curva(T_, Y, t); out[k] = out[k] * (1 - z[:, 3:]) + z[:, :3] * z[:, 3:]
        if s.guardia:             # la coda finisce nella guardia
            a, b = s.guardia; w = liscio(a * s.durata, b * s.durata, t)[:, None]; R = eul(GUARDIA['pet']); G = {**CANALI, **GUARDIA}
            for k in CANALI: v = np.atleast_1d(np.array(G[k], float)); v = norm(v) @ R if k in ('lama', 'lamas') else v @ R if k in ('md', 'ml') else v; v = v + V(0, -s.arrivo, 0) if k == 'bac' else v; v = v + (V(0, 0, 360 * np.round(out[k][-1, 2] / 360)) if k in ('bacr', 'pet', 'tes') else 0); out[k] = out[k] * (1 - w) + v * w
        return out
    def pianta(s, t):
        a = s.guardia[0] * s.durata if s.guardia else 1e9; tb = np.minimum(t, a)
        if s.piedi: out = Mossa.pianta(s, tb)
        else:
            if not hasattr(s, '_passi'): s._passi = s._stacca()
            out = {k: np.stack([np.interp(tb, s._passi[0], s._passi[1][k][:, j]) for j in range(5)], 1) for k in 'lr'}
        if s.guardia:             # due passi corti, prima il piede che ha più strada da fare
            b = s.guardia[1] * s.durata; fine = {k: (PG[k][0], PG[k][1] - s.arrivo, PG[k][2]) for k in 'lr'}
            for k in 'lr':
                d = {j: np.hypot(*(np.array(fine[j][:2]) - s._fermo(j)[:2])) for j in 'lr'}; primo = max(d, key=d.get) == k; m = a + (b - a) * .56; t0, t1 = (a, m) if primo else (a + (b - a) * .46, b); w = np.interp((t - t0) / (t1 - t0), [0, .12, .3, .5, .7, .88, 1], [0, .035, .22, .52, .82, .975, 1]); A = out[k]; z = s._fermo(k); giri = 360 * round((z[4] - fine[k][2]) / 360); f = np.array([fine[k][0], fine[k][1], 0, 0, fine[k][2] + giri])
                A = A * (1 - w)[:, None] + f * w[:, None]; A[:, 2] += min(.09, .03 + .08 * d[k]) * np.sin(math.pi * np.clip((t - t0) / (t1 - t0), 0, 1)) ** 1.2; A[:, 3] += 22 * np.interp((t - t0) / (t1 - t0), [0, .2, .5, .85, 1], [0, 1, .3, -.3, 0]); out[k] = A
        return out
    def _stacca(s):
        """Piedi del movimento registrato. Dove il piede striscia si stacca da terra: ogni tratto in movimento diventa un passo vero, tra due appoggi fermi nel mondo."""
        T = np.arange(int(round(s.tot * 240)) + 1) / 240; q = s._tempo(T); out = {}
        for k in 'lr':
            A = s.base.riga(q, 'p' + k)[0].copy(); A[:, 0] += s.sposta[0]; A[:, 1] += s.sposta[1] + s._via(q, k); A[:, 2] = np.where(A[:, 2] < .012, 0, A[:, 2] - .012 * (1 - liscio(.012, .05, A[:, 2])))
            xy = sfuma(A[:, :2], 2); v = np.r_[0, np.linalg.norm(np.diff(xy, axis=0), axis=1)] * 240; mo = v > .15; i = 0; fermo = A[0, :2].copy()
            while i < len(T):
                if not mo[i]: A[i, :2] = fermo; i += 1; continue
                j = i
                while j + 1 < len(T) and mo[j + 1:j + 8].any(): j += 1
                tr = A[i:j + 1, :2].copy(); c = np.r_[0, np.cumsum(np.linalg.norm(np.diff(tr, axis=0), axis=1))]; D = np.linalg.norm(tr[-1] - tr[0])
                if c[-1] < .04: i = j + 1; A[i - len(tr):i, :2] = fermo; continue
                w = c / c[-1]; w2 = np.clip((w - .03) / .96, 0, 1); p = np.stack([np.interp(w2, w, tr[:, h]) for h in (0, 1)], 1); A[i:j + 1, :2] = p + (fermo - tr[0]) * (1 - w2)[:, None]
                a, b = np.argmax(w2 > 0), len(w2) - np.argmax(w2[::-1] < 1); u = np.clip((np.arange(len(tr)) - a + 1.5) / max(b - a + 2, 1), 0, 1); u = .14 + .86 * u if i == 0 else u; su = min(.13, .045 + .10 * c[-1]) * np.sin(math.pi * u) ** .95; z = A[i:j + 1, 2]; A[i:j + 1, 2] = np.where((u > 0) & (u < 1), np.maximum(z, su), z)
                fermo = A[j, :2].copy(); i = j + 1
            out[k] = A
        return T, out
    def _fermo(s, k):
        if not hasattr(s, '_f'): g, s.guardia = s.guardia, None; s._f = s.pianta(np.array([g[0] * s.durata])); s.guardia = g
        return s._f[k][0]
class Ciclo(Mossa):
    """Corsa e camminata da un ciclo registrato. Si toglie ogni zoppia (media con lo specchio, mezzo giro più in là), si raddrizza il busto quanto serve e il piede
    in appoggio va indietro esattamente alla velocità del gioco. app: appoggio del piede sinistro, in frazioni del ciclo; mia(p, u): braccio armato e ritocchi."""
    N = 240
    def __init__(s, nome, durata, base, vel, app, medie, ampi, mia, eventi=(), fps=FPS, largo=1., volo=1., centro=None, liscia=2.4, sinistro=.5, tacco=1., braccio=1., stira=None):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, 0., True, list(eventi), mia, 0, fps, 0., None
        s.viene = None; s.tot = durata; s.n = int(round(durata * fps)) + 1; s.durata = s.tot = (s.n - 1) / fps; s.strada = np.zeros(int(s.tot * 240) + 2); s.arrivo = 0.; s.piedi = {}; s.app = app
        N = s.N; t = np.arange(N) / N * (base.n - 1) / base.fps; q = dict(zip(('bac', 'bacr', 'pet', 'tes', 'md', 'ml', 'gor', 'gol', 'pl', 'pr'), base.riga(t, 'bac', 'bacr', 'pet', 'tes', 'md', 'ml', 'gor', 'gol', 'pl', 'pr')))
        if stira:      # allunga l'appoggio e accorcia il volo: (fine dell'appoggio nel ciclo registrato, fine voluta), mezzo giro per volta
            c, d = stira; h = np.arange(N) / N % .5; w = np.interp(h, (0, d, .5), (0, c, .5)) + np.floor(np.arange(N) / N * 2) / 2; e = (w - np.arange(N) / N)[:, None]; w = np.arange(N) / N + sfuma(np.vstack([e, e[:1]]), 7., True)[:-1, 0]; i = (w % 1) * N; a = np.floor(i).astype(int); f = (i - a)[:, None]
            for k in q: q[k] = sfuma(np.vstack([z := q[k][a % N] * (1 - f) + q[k][(a + 1) % N] * f, z[:1]]), 2., True)[:-1]
        H = lambda a: np.roll(a, N // 2, 0); g = {}
        for k in ('bacr', 'pet', 'tes'): v = (q[k] + H(q[k]) * V(1, -1, -1)) / 2; m = v.mean(0); g[k] = V(*medie[k]) + (v - m) * V(*ampi[k])
        v = (q['bac'] + H(q['bac']) * V(-1, 1, 1)) / 2; g['bac'] = (v - v.mean(0)) * V(*ampi['bac']) + V(*medie['bac'])
        for a, b in (('ml', 'md'), ('gol', 'gor')): x = (q[a] + H(q[b]) * V(-1, 1, 1)) / 2; x = x.mean(0) + (x - x.mean(0)) * (braccio if a == 'ml' else 1); g[a] = x; g[b] = H(x) * V(-1, 1, 1)
        P = q['pl'] * sinistro + H(q['pr']) * np.array([-1, 1, 1, 1, -1]) * (1 - sinistro); u = np.arange(N) / N; a, b = app; ia = int(round(a * N)); L = int(round((b - a) * N)); P = np.roll(P, -ia, 0)      # comincia dall'appoggio
        passo_ = vel * s.durata / N; y = P[:, 1].copy(); c = y[:L + 1].mean() if centro is None else centro; linea = c + (np.arange(N + 1) - L / 2) * passo_; r = linea[:L + 1] - y[:L + 1]; m0, m1 = r[-1] - r[-2], r[1] - r[0]; F = N - L; w = np.arange(1, F) / F; Fm = min(F, 24)
        y[:L + 1] = linea[:L + 1]; y[L + 1:] += (2*w**3 - 3*w**2 + 1) * r[-1] + (w**3 - 2*w**2 + w) * Fm * m0 + (3*w**2 - 2*w**3) * r[0] + (w**3 - w**2) * Fm * m1
        z = np.maximum(P[:, 2], 0) * volo; z[:L + 1] = 0; f = np.arange(L + 1, N) - L; z[L + 1:] = np.maximum(z[L + 1:], .004 * np.minimum(1, np.minimum(f, F - f) / 6))
        P[:, 3] = np.where(P[:, 3] < 0, P[:, 3] * tacco, P[:, 3]); P[:, 1], P[:, 2] = y, z; P[:, 0] = .114 + (P[:, 0] - .114) - (.114 - .114 * largo); P = sfuma(np.vstack([P, P[:1]]), liscia, True)[:-1]; P[:L + 1, 1] = linea[:L + 1]; P[1:L, 2] = 0; P = np.roll(P, ia, 0)
        g['pl'], g['pr'] = P, H(P) * np.array([-1, 1, 1, 1, -1]); s.g = g
    def _leggi(s, k, t): i = (t / s.durata) % 1 * s.N; a = np.floor(i).astype(int) % s.N; w = (i - np.floor(i))[:, None]; v = s.g[k]; return v[a] * (1 - w) + v[(a + 1) % s.N] * w
    def valori(s, t, guida=True):
        out = {k: np.repeat(np.atleast_2d(np.array(v, float)), len(t), 0) for k, v in CANALI.items()}
        for k in s.g:
            if k not in ('pl', 'pr'): out[k] = s._leggi(k, t)
        return out
    def pianta(s, t): return {k: s._leggi('p' + k, t) for k in 'lr'}
def T(u, **k): return (u, k)
def con(d, **k): return {**d, **k}

# ------------------------------------------------------------------ pose di base
FERMO = dict(bac=(-.062, .01, -.034), bacr=(-3, 5.0, -9), pet=(1, -3.5, -5), tes=(2, .5, 6), md=(-.365, -.04, -.575), lama=(-.32, -.68, -.66), ml=(.305, -.05, -.570), gor=(-.35, 1, 0), gol=(.40, 1, 0), pugno=.55)
PF = dict(l=(.215, -.17, 24), r=(-.155, .06, -30))
GUARDIA = dict(bac=(-.005, .0, -.115), bacr=(5, 0, -14), pet=(8, 0, -10), tes=(5, 0, 0), md=(-.33, -.30, -.40), lama=(-.46, -.52, .72), ml=(.24, -.31, -.28), gor=(-.30, .85, -.35), gol=(.4, .7, -.5), sr=(-6, -6), pugno=.75, tr=8)      # spalle quasi in linea e basse, gomiti vicini ai fianchi, mano davanti all'anca, lama in alto e un poco in fuori: da dietro si vedono tutte e due le braccia uguali e il ferro oltre la spalla
PG = dict(l=(.21, -.30, -5), r=(-.30, .18, -44))
def P2(l, r): return dict(l=[l], r=[r])
def respiro(k=1., per=1):
    def f(p, u, t):
        w = 2 * math.pi * u; s = math.sin(w * per); c = math.sin(w * per - .7)
        p['bac'] = p['bac'] + V(.014 * math.sin(w), .006 * math.sin(w + 1.3), .005 * s * k - .003 * (1 - math.cos(w))); p['bacr'] = p['bacr'] + V(0, .9 * math.sin(w), .8 * math.sin(w + .5))
        p['pet'] = p['pet'] + V(-1.5 * s * k, -.7 * math.sin(w + .3), 1.2 * math.sin(w + .9)); p['tes'] = p['tes'] + V(.7 * c, .5 * math.sin(w + 2), 2.4 * math.sin(w + 2.2))
        p['sr'] = p['sr'] + V(2.4 * c * k, 0); p['sl'] = p['sl'] + V(2.4 * c * k, 0); p['ml'] = p['ml'] + V(.004 * c, .010 * math.sin(w + .4), .006 * c); p['md'] = p['md'] + V(-.004 * c, .008 * math.sin(w + 1), .006 * c); p['lama'] = p['lama'] + V(.02 * math.sin(w + .6), .03 * math.sin(w + 1.6), 0); p['pugno'] = p['pugno'] + .05 * math.sin(w * 1 + 1)
    return f


def allerta(p, u, t):
    """Guardia con i nemici vicini: non sta mai ferma. Molleggia sulle ginocchia, il peso va avanti e indietro, la punta cerca l'avversario, la mano ristringe l'elsa."""
    w = 2 * math.pi * u; m = 4 * w; b = math.sin(m); r_ = math.sin(m - .8); a = math.sin(w); g = float(liscio(.56, .63, u) * (1 - liscio(.70, .80, u)))
    p['bac'] = p['bac'] + V(.012 * math.sin(w + .6), .026 * a, -.012 + .011 * b - .012 * g); p['bacr'] = p['bacr'] + V(2.0 * a, 1.0 * math.sin(w + .6), 2.2 * math.sin(2 * w + .4))
    p['pet'] = p['pet'] + V(1.6 * r_ - 2.0 * a + 2.5 * g, .8 * math.sin(w + 1), 3.0 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.4 * math.sin(m - 1.3) + 1.6 * a, .8 * math.sin(w + 2), -3.0 * math.sin(2 * w - .5) + 1.5 * math.sin(w + 2))
    p['sr'] = p['sr'] + V(2.0 * r_ + 3 * g, 1.5 * a); p['sl'] = p['sl'] + V(2.0 * r_ + 3 * g, 1.5 * a); p['md'] = p['md'] + V(.010 * math.sin(w + 1.2), .012 * a - .02 * g, .010 * math.sin(m - 1.2) - .012 * g); p['ml'] = p['ml'] + V(.012 * math.sin(w + .5), .014 * math.sin(2 * w + .5), .010 * math.sin(m - 1.6))
    p['lama'] = p['lama'] + V(.07 * math.sin(2 * w + .9) + .05 * g, .02 * a, .05 * math.sin(2 * w + 2.2) - .05 * g); p['pugno'] = p['pugno'] + .04 * a + .20 * g
def riposo(p, u, t):
    """Fermo: due respiri per giro, il peso dondola piano sulla gamba destra, a metà si sistema: sguardo a sinistra, la lama fa mezzo giro nel pugno."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.40, .52, u) * (1 - liscio(.66, .82, u))); g = float(liscio(.44, .56, u) * (1 - liscio(.70, .88, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) + .030 * f, .007 * math.sin(w + 1.1), .004 * s - .006 * f); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) - 3.0 * f, 1.0 * math.sin(w + .5) + 3 * f)
    p['pet'] = p['pet'] + V(-2.0 * s, -.6 * math.sin(w + .4) + 2.2 * g, 1.2 * math.sin(w + .9) + 4 * g); p['tes'] = p['tes'] + V(1.0 * e - 1.5 * g, .6 * math.sin(w + 2) - 1.5 * g, 2.0 * math.sin(w + 2.2) + 15 * g)
    p['sr'] = p['sr'] + V(3.0 * e, -2 * g); p['sl'] = p['sl'] + V(3.0 * e, 2 * g); p['ml'] = p['ml'] + V(.006 * e, .012 * math.sin(w + .4) - .03 * g, .007 * e); p['md'] = p['md'] + V(-.005 * e, .010 * math.sin(w + 1) - .02 * g, .007 * e)
    p['lama'] = p['lama'] + V(.02 * math.sin(w + .6) - .06 * g, .03 * math.sin(w + 1.6) - .10 * g, .05 * g); p['pugno'] = p['pugno'] + .05 * math.sin(w + 1) + .22 * g
# ------------------------------------------------------------------ corsa e camminata: il piede in appoggio va indietro esattamente alla velocità del passo
def ciclo_piede(u, vel, dur, davanti, dietro, volo, tallone):
    """volo: punti (frazione del volo, y, z, tallone); tallone: punti (frazione dell'appoggio, gradi)."""
    app = (dietro - davanti) / (vel * dur); u = u % 1
    if u <= app: q = u / app; return davanti + (dietro - davanti) * q, 0., float(curva([a for a, _ in tallone], [[b] for _, b in tallone], q)[0, 0])
    q = (u - app) / (1 - app); D = (1 - app) * dur; m = (tallone[-1][1] - tallone[-2][1]) / (tallone[-1][0] - tallone[-2][0]) / (app * dur) * D
    y, z, g = tratto([a[0] for a in volo], [a[1:] for a in volo], q, (vel * D, 0, m * .6), (vel * D, 0, 0)); return y, max(0., z), g
V_CORSA, V_PASSO = 6.2, 1.55
def urto(u, picco, largo):
    """Rimbalzo a ogni appoggio (due per ciclo): scende in fretta, risale piano."""
    x = (u % .5) / .5; q = 2 * picco; return float(math.sin(math.pi / 2 * x / q) if x < q else math.exp(-((x - q) / (2 * largo)) ** 2 * 2.2)) - .45
def punta(fuori, alzo):
    """Direzione della lama nel mondo: gradi verso l'esterno a partire da dietro, gradi sopra l'orizzonte."""
    f, e = math.radians(fuori), math.radians(alzo); return V(-math.sin(f) * math.cos(e), math.cos(f) * math.cos(e), math.sin(e))
def corsa(p, u, t, largo=0., alzo=-32., fuori=20.):
    """Il peso cade sul piede che appoggia: il bacino ci va sopra, cede dal lato libero e gira contro le spalle; la testa annuisce appena dopo l'appoggio.
    La sciabola viaggia bassa e indietro sul fianco destro: parte la spalla, poi il braccio, il polso arriva tardi e la lama pesa, sussulta a ogni appoggio e passa oltre."""
    a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - 1.35); s2 = math.sin(2 * a - .9); b = urto(u, .10, .17); k = urto(u - .07, .12, .17)            # q 1 = braccio destro avanti (piede sinistro a terra)
    p['bac'] = p['bac'] + V(.027 * math.cos(a - .75) - p['bac'][0], 0, 0); p['bacr'] = V(p['bacr'][0] + 2.2 * math.sin(2 * a - 1.3), -6.5 * math.cos(a - .70), -11. * math.cos(a - .1))            # il bacino gira al contrario delle spalle e scende dal lato della gamba libera
    p['pet'] = p['pet'] + V(1.2 * k, 3.2 * math.cos(a - .80), 0); p['tes'] = p['tes'] + V(2.6 * urto(u - .10, .13, .17), 1.4 * math.cos(a - 1.5), 1.6 * math.cos(a - .9))
    p['md'] = V(-.40 + .015 * q, -.045 - .150 * q, -.47 + .020 * s2 - .045 * b); p['gor'] = V(-.95, .50, .05); p['lama'] = punta(fuori - 7. * d, alzo - 3. * d - 8. * k) @ eul(p['pet'] * V(1, 1, .15)); p['sr'] = V(-3 + 3 * s2 - 2.5 * k, 11 * q); p['sl'] = V(1 - 2.0 * k, -7 * q); p['pugno'] = V(.72); p['ml'] = p['ml'] + V(-.03, -.03, .05)
    if largo: p['md'] = p['md'] + V(-largo, 0, .4 * largo); p['ml'] = p['ml'] + V(largo, 0, 0); p['gol'] = p['gol'] + V(3 * largo, 0, 0); p['gor'] = V(-.7, .6, .5)            # in discesa le braccia si aprono e tengono l'equilibrio
def passo(p, u, t, alzo=-41., fuori=29., cede=1., quota=-.001):
    """Camminata di chi porta un ferro pesante: il bacino va sul piede che regge, cede dal lato libero e gira contro le spalle; dopo ogni appoggio il corpo scende in fretta e risale piano.
    Il braccio sinistro pende e dondola quasi disteso; la sciabola parte dopo il braccio, passa oltre e torna."""
    a = 2 * math.pi * u; q = math.cos(a - .45); d = math.cos(a - 1.75); s2 = math.sin(2 * a - 1.1); l = math.cos(a - .30); k = urto(u - .02, .16, .20)                         # l 1 = braccio sinistro indietro
    p['bac'] = V(.047 * math.cos(a - 1.75), p['bac'][1], quota - cede * (.021 * math.cos(2 * a - 1.1) + .004 * math.sin(4 * a - 1.6))); p['bacr'] = V(p['bacr'][0] + 1.4 * math.sin(2 * a - .6), -6.6 * math.cos(a - 1.05), -9.5 * math.cos(a - .05))
    p['pet'] = p['pet'] * V(1, 0, 1.1) + V(1.6 + 1.6 * k, 7.0 * math.cos(a - 1.15), 0); p['tes'] = p['tes'] + V(1.5 * urto(u - .08, .16, .2), -1.0 * math.cos(a - 1.6), 1.2 * math.cos(a - .9))
    p['md'] = V(-.41, .0 - .155 * q, -.56 + .014 * s2 - .010 * k); p['gor'] = V(-.72, .58, .05); p['lama'] = punta(fuori - 9. * d, alzo - 4. * d - 4.5 * urto(u - .10, .14, .18)) @ eul(p['pet'] * V(1, 1, .15)); p['sr'] = V(1.5 * s2 - 2. * k, 12 * q); p['sl'] = V(-2. * k, -10 * q); p['pugno'] = V(.55); p['tesa'] = (.960, .9985)
    p['ml'] = V(.255 + .02 * l, -.065 + .25 * l, -.655 + .035 * l * l + .012 * s2 + .11 * ((1 - l) / 2) ** 2); p['gol'] = V(.30, .95, .05)
def giro(p, u, t):
    """Due giri e mezzo (contando la carica e l'uscita del busto) attorno al piede sinistro, che fa da perno sulla pianta; il destro spazza basso. La testa resta sul bersaglio e poi scatta."""
    a = curva([0, .13, .165, .27, .54, .81, .91, .97], [[0], [-44], [-46], [76], [360], [640], [708], [720]], u)[0, 0]; perno = V(.05, -.10, 0); Z = rz(math.radians(a)); w = float(liscio(.13, .24, u) * (1 - liscio(.82, .93, u)))
    for k in ('bacr', 'pet', 'tes'): p[k] = np.array(p[k], float) + V(0, 0, a)
    p['tes'] = p['tes'] + V(0, 0, -58 * math.sin(math.radians(a)) * w)
    for k in ('pl', 'pr', 'bac'): z = p[k][2]; q = Z @ (p[k] * V(1, 1, 0) - perno) + perno; p[k] = V(q[0], q[1], z)
    for k in 'lr': p['p' + k + 'a'] = (p['p' + k + 'a'][0], p['p' + k + 'a'][1] + a)

# ------------------------------------------------------------------ le mosse
def tutte():
    M = {}
    def m(nome, *a, **k): M[nome] = Mossa(nome, *a, **k); return M[nome]
    m('fermo', 7.0, [T(0, **FERMO)], P2(PF['l'], PF['r']), ciclo=True, extra=riposo, filo=0, fps=30)
    m('guardia', 4.0, [T(0, **GUARDIA)], P2(PG['l'], PG['r']), ciclo=True, extra=allerta, filo=0, fps=30)
    M['cammina'] = Ciclo('cammina', 1.0, Base(DATI + 'ual1.json', 'Walk_Loop', SK), V_PASSO, (-.04, .57), dict(bac=(0, .0, .011), bacr=(2, 0, 0), pet=(2, 0, 0), tes=(1, 0, 0)), dict(bac=(.8, 1, .36), bacr=(1, 1.4, 3.0), pet=(.9, .9, 1.9), tes=(.3, .5, .3)), passo, centro=.05, tacco=.8, braccio=.82, eventi=[(.0, 'passo'), (.5, 'passo')])
    M['corre'] = Ciclo('corre', .66, Base(DATI + 'ual1.json', 'Sprint_Loop', SK), V_CORSA, (-.012, .272), dict(bac=(0, 0, -.125), bacr=(16, 0, 0), pet=(27, 0, 0), tes=(14, 0, 0)), dict(bac=(1, 1, .75), bacr=(1, 1, 1), pet=(.7, .8, .8), tes=(.25, 1, 1)), corsa, sinistro=1., centro=.105, tacco=.3, liscia=3., stira=(.25, .272), eventi=[(.0, 'passo'), (.5, 'passo')])
    # sui pendii: passi più corti e fitti; in salita il busto va verso il monte e il ginocchio sale, in discesa il busto si raddrizza e le gambe frenano
    passo_su = lambda p, u, t: (passo(p, u, t, alzo=-45., fuori=26., quota=.002), p.update(tesa=(.985, .9992)))
    passo_giu = lambda p, u, t: (passo(p, u, t, alzo=-54., fuori=32., cede=1.15, quota=-.018), p.update(tesa=(.955, .99)))
    corsa_su = lambda p, u, t: corsa(p, u, t, alzo=-30., fuori=14.)
    corsa_giu = lambda p, u, t: corsa(p, u, t, largo=.055, alzo=-44., fuori=17.)
    M['cammina_su'] = Ciclo('cammina_su', .86, Base(DATI + 'ual1.json', 'Walk_Loop', SK), V_PASSO, (-.04, .57), dict(bac=(0, .0, .004), bacr=(6, 0, 0), pet=(10, 0, 0), tes=(3, 0, 0)), dict(bac=(.8, 1, .5), bacr=(1, 1.4, 3.0), pet=(.9, .9, 1.9), tes=(.3, .5, .3)), passo_su, centro=.075, tacco=.35, volo=1.7, braccio=.82, eventi=[(.0, 'passo'), (.5, 'passo')])
    M['cammina_giu'] = Ciclo('cammina_giu', .90, Base(DATI + 'ual1.json', 'Walk_Loop', SK), V_PASSO, (-.04, .57), dict(bac=(0, .02, -.016), bacr=(-1, 0, 0), pet=(-1, 0, 0), tes=(5, 0, 0)), dict(bac=(.8, 1, .6), bacr=(1, 1.4, 3.0), pet=(.9, .9, 1.9), tes=(.3, .5, .3)), passo_giu, centro=.045, tacco=.5, volo=.75, liscia=3., braccio=.82, eventi=[(.0, 'passo'), (.5, 'passo')])
    M['corre_su'] = Ciclo('corre_su', .53, Base(DATI + 'ual1.json', 'Sprint_Loop', SK), V_CORSA, (-.012, .345), dict(bac=(0, 0, -.115), bacr=(17, 0, 0), pet=(28, 0, 0), tes=(12, 0, 0)), dict(bac=(1, 1, .55), bacr=(1, 1, 1), pet=(.7, .8, .8), tes=(.25, 1, 1)), corsa_su, sinistro=1., centro=.13, tacco=.2, volo=1.12, liscia=3., stira=(.25, .345), eventi=[(.0, 'passo'), (.5, 'passo')])
    M['corre_giu'] = Ciclo('corre_giu', .54, Base(DATI + 'ual1.json', 'Sprint_Loop', SK), V_CORSA, (-.012, .315), dict(bac=(0, .02, -.135), bacr=(8, 0, 0), pet=(17, 0, 0), tes=(12, 0, 0)), dict(bac=(1, 1, .6), bacr=(1, 1, 1), pet=(.7, .8, .8), tes=(.25, 1, 1)), corsa_giu, sinistro=1., centro=.06, tacco=.4, volo=.8, liscia=3., stira=(.25, .315), eventi=[(.0, 'passo'), (.5, 'passo')])
    # ---- arresti: il piede che sta arrivando si pianta di tallone davanti al corpo, il ginocchio cede, il busto resta indietro, l'altro piede si affianca; la lama arriva per ultima, con peso, e rimbalza.
    # nome: arresto (dalla corsa) o ferma (dalla camminata), piede che frena (l, r), g = finisce in guardia. FRENA: strada del corpo dopo il comando e quanto in fretta si spegne, uguali a index.ts
    def frenata(nome, lato, guardia, corsa):
        """Passo di frenata: tallone piantato davanti, ginocchio che cede, busto indietro; l'altro piede arriva dietro e resta un piede avanti, a 35 cm l'uno dall'altro."""
        D, om, dur, pianta, arriva = (.66, 9.4, .60, .16, .285) if corsa else (.20, 7.75, .56, .15, .295); F = GUARDIA if guardia else FERMO; q = 1. if corsa else .42; z0 = F['bac'][2]; f = V(*F['pet']); b = V(*F['bacr']); L = lato == 'l'; seg = 1 if L else -1
        a, c, u1, u2 = lato, 'r' if L else 'l', pianta / dur, arriva / dur; ya, yc = (-.23, .12) if guardia or L else (-.21, .13)      # dove restano i piedi rispetto al corpo fermo
        fin = {a: (seg * .15, ya - D, seg * (14 if a == 'l' else 20)), c: (-seg * .15, yc - D, -seg * (22 if c == 'l' else 30))}
        if guardia and L: fin = {k: (PG[k][0], PG[k][1] - D, PG[k][2]) for k in 'lr'}
        passi = {a: [(seg * .13, .10 if corsa else .05, seg * 8, 10), Passo(-.03, u1, seg * .15, fin[a][1] - (.02 if corsa else 0), fin[a][2], .15 if corsa else .075, .4)], c: [(-seg * .13, .42 if corsa else .30, -seg * 10, 30), Passo(.03, u2, *fin[c], .10 if corsa else .06, .7)]}
        if guardia and not L: passi['r'].append(Passo(u2 + .06, .97, PG['r'][0], PG['r'][1] - D, PG['r'][2], .05, .4)); passi['l'].append(Passo(1.02, 1.30, PG['l'][0], PG['l'][1] - D, PG['l'][2], .04, .5))       # in guardia il destro torna dietro mentre il peso si siede
        lam = [(.10, -.84, .16), (.12, -.84, .20), (.24, -.60, .80), (.19, -.82, .50), F['lama']] if guardia else [(-.52, -.66, -.40), (-.50, -.70, -.38), (-.38, -.78, -.48), (-.31, -.64, -.71), F['lama']]      # da dietro la porta avanti l'inerzia, lenta perché pesa (index.ts): qui c'è l'arrivo, che passa oltre, rimbalza e si ferma
        m(nome, dur, [T(0, bac=(0, .0, -.11 if corsa else -.01), bacr=(13 if corsa else 2, 0, 0), pet=(22 if corsa else 3, 0, 0), tes=(12 if corsa else 2, 0, 0), md=V(*F['md']) + V(-.03, .04, .03), lama=lam[0], ml=(.30, -.16, -.44), gor=F['gor'], gol=F['gol'], pugno=F['pugno'], **{'t' + a: 0}),
            T(u1 * .62, bac=(0, .03 * q, z0 - (.045 if not guardia else -.012) * q), bacr=(2, 0, seg * 5 * q), pet=(4, 0, -seg * 4 * q), tes=(7, 0, 0), lama=lam[0], md=V(*F['md']) + V(-.05, .04, .04), **{'t' + a: -14 if corsa else -7}),
            T(u1, **{'t' + a: -21 if corsa else -12}), T(u1 + .07, bac=(0, .06 * q, z0 - (.075 if not guardia else .040) * q), bacr=(-9 * q, 0, seg * 7 * q), pet=(-14 * q, 0, -seg * 5 * q), tes=(5, 0, 0), md=V(*F['md']) + V(-.08, .04, .05), ml=(.44, -.30, -.34), **{'t' + a: -13 if corsa else -8}),
            T(u1 + .18, bac=(-.02, .06 * q, z0 - .095 * q), bacr=(-6 * q, 0, seg * 4 * q), pet=(-11 * q, 0, -seg * 2 * q), tes=(3, 0, 0), lama=lam[1], md=V(*F['md']) + V(-.07, .0, .03), ml=(.44, -.30, -.36), sr=(-3, 2), **{'t' + a: 0}),
            T(.60, bac=(-.03, .0, z0 - .070 * q), bacr=b * .7 + V(4, 0, 0) * q, pet=f * .8 + V(7, 0, 0) * q, tes=(4, 0, 2), lama=lam[2], md=V(*F['md']) + V(-.02, -.06, .05), ml=V(*F['ml']) + V(.03, .0, -.02), sr=(0, 0)),
            T(.74, lama=lam[3], md=V(*F['md']) + V(0, .0, -.015)), T(.86, lama=lam[4], md=F['md']), T(1.0, bac=V(*F['bac']) + V(0, 0, -.045), bacr=b, pet=f + V(2, 0, 0) * q), T(1.36, **{**F, 'bac': V(*F['bac']) + V(0, 0, 0 if guardia else -.022)})],
            passi, coda=.22, eventi=[(u1, 'passo'), (u2, 'passo')], filo=0, insieme=True)
        x = M[nome]; t = np.arange(len(x.strada)) / 240; x.strada = D * (1 - np.exp(-om * t)); x.arrivo = float(x.strada[-1])
    for n_, co in (('arresto', True), ('ferma', False)):
        for la in 'lr':
            for gu in (False, True): frenata(f'{n_}_{la}' + ('g' if gu else ''), la, gu, co)
    SC = lambda a, c, b: [(a, 'scia_inizio'), *[(x, 'colpo') for x in c], (b, 'scia_fine')]
    fine = lambda t, R, **k: T(t, **con(GUARDIA, bac=(-.005, -R, -.115), **k))
    B = lambda f, *c: Unita(*[Base(DATI + f + '.json', x, SK) for x in c]) if len(c) > 1 else Base(DATI + f + '.json', c[0], SK)
    # ---- 1: dal basso a destra all'alto a sinistra, con il passo lungo del piede destro
    a1 = M['attacco1'] = Registrata('attacco1', .45, B('ual2', 'Sword_Regular_A', 'Sword_Regular_A_Rec'), [(0, .02), (.20, .165), (.40, .252), (.52, .305), (.72, .41), (1, .56), (1.78, 1.20)], accorcia=[(.03, .165, .30, 'br')], arrivo=.70,
        piu=[T(.0, bac=(0, 0, 0), pet=(0, 0, 0), tes=(0, 0, 0)), T(.2, bac=(0, 0, -.07), pet=(-6, 4, 0), tes=(-14, 10, 0)), T(.4, bac=(0, 0, -.02), pet=(0, 0, 0), tes=(-4, 0, -30)), T(.7, bac=(0, 0, -.05), tes=(-2, -6, -55)), T(1, bac=(0, 0, -.05)), T(1.4, bac=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.26, [.40], .54), guardia=(.80, 1.70))
    # ---- 2: rovescio da sinistra a destra, tutto torsione, i piedi mordono il terreno
    a2 = M['attacco2'] = Registrata('attacco2', .45, B('ual2', 'Sword_Regular_B', 'Sword_Regular_B_Rec'), [(0, .0), (.20, .165), (.40, .258), (.52, .315), (.75, .45), (1, .80), (1.78, 1.45)], accorcia=[(-1, -.5, .30, 'br')], arrivo=.25,
        piu=[T(.0, bac=(0, 0, -.05), pet=(0, 0, 0), tes=(-2, -6, -55), md=(0, 0, .04), ml=(0, 0, 0)), T(.12, ml=(0, .07, -.13)), T(.18, md=(0, -.02, .09)), T(.34, md=(0, 0, 0), ml=(0, 0, 0)), T(.2, pet=(-8, -10, 0), tes=(-10, -22, -26)), T(.3, pet=(-16, 0, 0), tes=(-26, -4, 0)), T(.45, pet=(-20, 6, 0), tes=(-22, 10, 6)), T(.8, pet=(-18, 6, 0), tes=(-20, 12, 6)), T(.4, bac=(0, 0, .0)), T(1, bac=(0, 0, .0)), T(1.4, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.25, [.40], .53), da=(a1, .66), guardia=(.82, 1.75))
    # ---- 3: richiamo, balzo e fendente dall'alto
    a3 = M['attacco3'] = Registrata('attacco3', .60, B('ual1', 'Sword_Attack_RM'), [(0, .16), (.24, .325), (.42, .452), (.50, .50), (.72, .70), (1.0, .95), (1.58, 1.25)], coda=.35, eventi=SC(.32, [.42], .53), da=(a2, .66),
        mie=dict(bac=[(0, None), (.14, (-.05, .26, -.22)), (.26, (-.05, .02, -.08)), (.42, (-.05, -.68, -.28)), (.55, (-.05, -.80, -.37)), (.85, (-.05, -.80, -.35))]), piedi=dict(l=[0, Passo(.265, .53, .20, -.36, 30, .10)], r=[0, Passo(.03, .41, -.16, -1.20, 6, .20)]), arrivo=.80, guardia=(.82, 1.52),
        piu=[T(0, tes=(-14, 0, 0)), T(.3, tes=(-6, 0, 0)), T(.5, tes=(-14, -12, -10)), T(.8, tes=(-10, -12, -10)), T(1.2, tes=(0, 0, 0))])
    # ---- 4: rovescio che sale (rifatto il 26/12/2026, docs/39): si chiude basso di schiena con la lama dietro il fianco sinistro, poi il destro va lungo e il busto si apre tutto verso l'alto; resta a petto spalancato e gambe larghissime, la lama lontana dietro. Non è registrato: prima era quasi uguale al secondo
    from pugnali import P
    s4 = .45; via = lambda u: s4 * float(liscio(.14, .46, u)); K = lambda u, W, **q: P(u, **{**q, 'bac': (q['bac'][0], -W * s4 + q['bac'][1] + via(u), q['bac'][2])}); SU = dict(gor=(-.75, .45, -.45), gol=(.75, .35, -.55))
    a4 = M['attacco4'] = Mossa('attacco4', .55, [
        K(.16, .10, bac=(.03, -.10, -.43), bacr=(18, 0, 44), pet=(36, 0, 84), tes=(4, 0, -10), md=(.50, -.20, -.30), lama=(.70, -.10, .70), l=(.10, .95, .28, .95), lb=(0, 0, 1), gor=(-.45, -.15, -.88), gol=(.6, .3, -.7), sr=(0, 10), pugno=.75),
        K(.28, .55, bac=(.02, -.16, -.36), bacr=(14, 0, 22), pet=(25, 0, 46), tes=(3, 0, -4), r=(.56, -.64, -.50, .97), rb=(.5, .6, -.2), rk=.86, l=(.42, .88, .10, 1.), lb=(0, 0, 1)),
        K(.40, 1., bac=(.0, -.17, -.25), bacr=(6, 0, 0), pet=(8, 0, 0), tes=(0, 0, 0), r=(-.18, -.94, .26, 1.), rb=(.8, -.2, .4), rk=.93, l=(.70, .66, -.20, 1.), lb=(0, 0, 1), **SU, sr=(6, 10), tl=30),
        K(.53, 1., bac=(-.02, -.07, -.20), bacr=(-2, 0, -24), pet=(-9, -4, -42), tes=(-4, 0, 6), r=(-.76, -.34, .62, 1.), rb=(.3, -.7, .5), rk=.93, l=(.90, .10, -.35, 1.), lb=(0, 0, 1), sr=(10, 0), sl=(4, 0), tl=14),
        K(.74, 1., bac=(-.03, .01, -.24), bacr=(-4, 0, -38), pet=(-16, -5, -66), tes=(-6, 0, 14), r=(-.70, .44, .58, 1.), rb=(-.2, .2, .9), rk=.93, l=(.52, -.80, -.24, 1.), lb=(0, 0, 1), sr=(12, -6), tl=4),
        K(1, 1., bac=(-.03, .02, -.27), bacr=(-2, 0, -40), pet=(-13, -4, -70), tes=(-5, 0, 14), r=(-.66, .54, .52, 1.), rb=(-.2, .2, .9), rk=.93, l=(.44, -.84, -.28, 1.), lb=(0, 0, 1), sr=(10, -6), tl=0),
        T(1.62, **con(GUARDIA, yl=0, yr=0, zl=0, zr=0, sl=(0, 0)))],
        dict(l=[0, Passo(.0, .18, .19, .02, 40, .05, .6), Passo(1.42, 1.66, PG['l'][0], PG['l'][1] - s4, PG['l'][2], .05, .5)], r=[0, Passo(.17, .385, -.18, -s4 - .52, -4, .11, 1.), Passo(1.12, 1.42, PG['r'][0], PG['r'][1] - s4, PG['r'][2], .06, .5)]),
        coda=.35, eventi=SC(.26, [.40], .53) + [(.38, 'passo')], filo=0, insieme=True, da=(a3, .70), guida=1.2, avanza=[(s4, .14, .46)])
    # ---- 5: giro in volo e colpo che scarica tutto il peso, il più pesante
    a5 = M['attacco5'] = Registrata('attacco5', .80, B('ual2', 'Sword_Regular_C'), [(0, .0), (.05, .095), (.22, .44), (.41, .61), (.46, .69), (.54, .76), (.72, 1.05), (1.0, 1.28), (1.44, 1.75)], accorcia=[(.30, .58, 1.0, 'blr')], arrivo=.80,
        piu=[T(.0, pet=(-18, 6, 0), tes=(-34, 8, 6)), T(.12, pet=(-4, 0, 0), tes=(-20, 0, 0)), T(.40, pet=(0, 0, 0), tes=(0, 0, 0)), T(.5, pet=(-6, 0, 0), tes=(-22, 0, -14)), T(.72, pet=(-6, 0, 0), tes=(-30, 0, -20)), T(1.1, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.36, [.45], .56), da=(a4, .70), guardia=(.90, 1.42))
    a5.morbido = .019
    # ---- schivata: si tuffa radente con la spalla avanti, la lama resta indietro, spinge con una gamba e si riprende sull'altra
    m('schivata', .34, [T(0, **GUARDIA), T(.10, md=(-.52, -.28, -.40), lama=(-.72, -.40, .10)), T(.24, bac=(.0, -.08, -.33), bacr=(34, 0, -20), pet=(56, 0, -34), tes=(12, 0, 0), md=(-.56, .10, -.56), lama=(-.30, .93, .14), ml=(.10, -.62, -.12), gor=(.3, .7, -.65), gol=(.7, .3, -.7), zl=0, zr=0), T(.45, zl=.05, zr=.10),
        T(.62, bac=(.0, -.08, -.34), bacr=(32, 0, -16), pet=(52, 0, -28), md=(-.56, .12, -.54), lama=(-.30, .93, .16), ml=(.16, -.58, -.18), zl=.03, zr=.08), T(.95, bac=(.0, .05, -.30), bacr=(18, 0, -17), pet=(28, 0, -20), tes=(8, 0, 0), md=(-.60, -.06, -.42), lama=(-.66, .34, -.10), ml=(.40, -.40, -.24), zl=0, zr=0), T(1.75, **GUARDIA)],
        dict(l=[PG['l'], Passo(.0, .26, .13, -.52, 4, .06), Passo(.95, 1.45, *PG['l'], .03, .5)], r=[PG['r'], Passo(.05, .36, -.13, .60, -14, .05), Passo(.62, 1.0, *PG['r'], .10, .5)]), coda=.30, eventi=[(.05, 'passo'), (.8, 'passo')], filo=0)
    # ---- colpito: il colpo entra da davanti a sinistra, la spalla della spada va indietro, il busto si inarca, la testa frusta, il piede dietro fa un passo
    TG = T(1.7, **con(GUARDIA, sl=(0, 0)))
    m('colpito', .35, [T(0, **GUARDIA), T(.18, bac=(-.06, .20, -.15), bacr=(-14, 8, -19), pet=(-32, 16, -36), tes=(-34, 12, -30), md=(-.519, -.344, -.34), lama=(-.448, -.691, .30), ml=(.362, -.510, -.04), sl=(6, 2), sr=(6, -8)), T(.44, bac=(-.06, .27, -.23), bacr=(2, 6, -19), pet=(-4, 12, -28), tes=(2, 8, -22), md=(-.470, -.384, -.44), lama=(-.358, -.770, .10), ml=(.366, -.478, -.16)), T(.80, bac=(-.03, .19, -.21), bacr=(12, 2, -15), pet=(24, 4, -16), tes=(12, 2, -6), md=(-.309, -.387, -.40), lama=(-.095, -.761, .46), sl=(0, 0), sr=(0, 0)), TG],
        dict(l=[PG['l']], r=[PG['r'], Passo(.03, .36, -.25, .56, -54, .07, .5), Passo(.95, 1.55, *PG['r'], .04, .5)]), coda=.30, filo=0)
    # da dietro: il petto va in fuori e in avanti, la testa resta indietro e poi cade, le braccia si aprono; il piede sinistro corre a fermare il peso
    m('colpito_dietro', .35, [T(0, **GUARDIA), T(.18, bac=(0, -.18, -.12), bacr=(-6, 0, -20), pet=(-26, 0, -20), tes=(-46, 0, -6), md=(-.52, -.10, -.40), lama=(-.58, -.70, -.08), ml=(.55, -.15, -.24), sr=(4, -16), sl=(4, -14), gor=(-.6, .8, -.2)), T(.36, bac=(0, -.27, -.15), bacr=(-2, 0, -20), pet=(-22, 0, -20), tes=(-40, 0, -6), md=(-.44, -.02, -.55), lama=(-.52, -.46, -.62), ml=(.56, -.14, -.32), sr=(-8, -10), sl=(0, -10)),
        T(.58, bac=(0, -.34, -.23), bacr=(20, 0, -18), pet=(36, 0, -20), tes=(18, 0, -6), md=(-.36, -.20, -.58), lama=(-.44, -.72, -.50), ml=(.44, -.34, -.34), sr=(-8, 4), sl=(0, 6)), T(.84, bac=(-.005, -.24, -.20), bacr=(16, 0, -16), pet=(30, 0, -14), tes=(8, 0, -2), md=(-.32, -.32, -.52), lama=(-.30, -.86, -.30), sr=(-3, 2), sl=(0, 2)), T(1.15, bac=(-.005, -.10, -.15), pet=(19, 0, -11), tes=(5, 0, 0), md=(-.24, -.38, -.38), lama=(.06, -.84, .36)), TG],
        dict(l=[PG['l'], Passo(.03, .36, .20, -.70, -2, .07, .4), Passo(1.0, 1.55, *PG['l'], .05, .5)], r=[PG['r'], Passo(.30, .62, -.28, .06, -40, .04, .8), Passo(1.12, 1.62, *PG['r'], .03, .5)]), coda=.30, filo=0)
    # di lato: le costole si chiudono sul colpo, la testa frusta da quella parte, il piede lontano si allarga
    m('colpito_sinistra', .35, [T(0, **GUARDIA), T(.18, bac=(-.23, .05, -.18), bacr=(3, 14, -22), pet=(8, 38, -14), tes=(6, 32, 18), md=(-.54, -.20, -.32), lama=(-.44, -.64, .52), ml=(.32, -.16, -.40), sl=(-8, 0), sr=(10, 0)), T(.46, bac=(-.29, .05, -.25), bacr=(12, 4, -18), pet=(24, 14, -14), tes=(10, -10, 2), md=(-.44, -.32, -.38), lama=(-.20, -.76, .50), ml=(.32, -.32, -.34), sl=(0, 0), sr=(0, 0)), T(.85, bac=(-.11, .02, -.17), pet=(16, 2, -11), tes=(6, 0, 0)), TG],
        dict(l=[PG['l']], r=[PG['r'], Passo(.03, .34, -.66, .20, -54, .07, .5), Passo(.95, 1.55, *PG['r'], .05, .5)]), coda=.30, filo=0)
    m('colpito_destra', .35, [T(0, **GUARDIA), T(.18, bac=(.20, .03, -.18), bacr=(3, -14, -20), pet=(8, -38, -28), tes=(6, -32, -20), md=(-.286, -.257, -.42), lama=(-.001, -.825, .40), ml=(.558, -.088, -.24), sr=(-8, 0), sl=(10, 0)), T(.46, bac=(.26, .03, -.25), bacr=(12, -4, -16), pet=(24, -14, -18), tes=(10, 10, -2), md=(-.245, -.348, -.40), lama=(.104, -.794, .50), ml=(.453, -.294, -.22), sr=(0, 0), sl=(0, 0)), T(.85, bac=(.08, .01, -.17), pet=(16, -2, -13), tes=(6, 0, 0)), TG],
        dict(l=[PG['l'], Passo(.03, .34, .58, -.26, 12, .07, .5), Passo(.95, 1.55, *PG['l'], .05, .5)], r=[PG['r']]), coda=.30, filo=0)
    # colpo forte: la spalla della spada è strappata indietro, il busto si rovescia di venti gradi, il braccio cede e la lama cade; due passi, e dopo un quarto di secondo si riprende
    m('colpito_forte', .60, [T(0, **GUARDIA), T(.12, bac=(-.04, .16, -.13), bacr=(-14, 8, -20), pet=(-30, 12, -36), tes=(-34, 10, -30), md=(-.532, -.357, -.38), lama=(-.481, -.702, -.20), ml=(.487, -.403, -.04), sr=(6, -16), sl=(8, -2), gor=(-.6, .35, -.7)), T(.27, bac=(-.05, .34, -.19), bacr=(-14, 7, -22), pet=(-33, 11, -38), tes=(-30, 9, -26), md=(-.537, -.311, -.50), lama=(-.473, -.602, -.60), ml=(.541, -.299, -.10), sr=(-6, -14), sl=(4, -6)),
        T(.50, bac=(-.04, .45, -.25), bacr=(-9, 5, -23), pet=(-26, 8, -34), tes=(-16, 6, -18), md=(-.477, -.254, -.57), lama=(-.413, -.628, -.56), ml=(.525, -.264, -.20), sr=(-9, -8), sl=(0, -4)),
        T(.76, bac=(-.02, .38, -.27), bacr=(14, 0, -18), pet=(28, 2, -20), tes=(12, 0, -4), md=(-.300, -.379, -.52), lama=(-.123, -.870, -.22), ml=(.424, -.303, -.26), sr=(-3, 0), sl=(0, 0), gor=(-.5, .5, -.6)), T(1.02, bac=(-.02, .25, -.17), pet=(18, 0, -15), tes=(4, 0, 0)), T(1.78, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.22, .46, .20, .10, 4, .07, .5), Passo(.98, 1.28, *PG['l'], .05, .5)], r=[PG['r'], Passo(.03, .25, -.30, .76, -54, .08, .5), Passo(1.24, 1.62, *PG['r'], .05, .5)]), coda=.50, eventi=[(.25, 'passo'), (.46, 'passo')], filo=0)
    # caduta: sbalzato all'indietro, schiena a terra, poi si rialza
    M['caduta'] = Registrata('caduta', 2.0, B('ual2', 'Hit_Knockback', 'LayToIdle'), [(0, .02), (.055, .095), (.105, .21), (.165, .335), (.25, .54), (.345, .80), (.45, .98), (.60, 1.36), (.80, 1.86), (1, 2.28)], coda=.30, arrivo=0, guardia=(.97, 1.13), filo=0, mondo=dict(lama=[(.19, None), (.33, (-.84, .40, .30)), (.44, (-.86, .50, .03)), (.60, (-.86, .48, .06)), (.72, (-.86, -.16, .20)), (.84, (-.50, -.62, .50)), (.97, None)], md=[(.24, None), (.40, (-.62, -.10, -.06)), (.60, (-.62, -.12, -.06)), (.72, (-.56, -.24, -.20)), (.84, (-.40, -.36, -.32)), (.97, None)], gor=[(.24, None), (.40, (-.3, 1, .1)), (.60, (-.3, 1, .1)), (.84, (-.6, .5, -.5)), (.97, None)]))
    M['morte'] = Registrata('morte', 1.4, B('ual1', 'Death01'), [(0, .02), (.12, .22), (.45, .86), (.60, 1.12), (.80, 1.6), (1, 2.2)], arrivo=0, filo=0, mondo=dict(lama=[(.42, None), (.58, (-.50, .50, .70)), (.72, (-.80, .58, .12)), (.80, (-.80, .60, .0)), (1, (-.80, .60, .0))], md=[(.46, None), (.74, (-.66, -.10, -.07)), (1, (-.66, -.10, -.07))], gor=[(.46, None), (.74, (-.3, 1, .1)), (1, (-.3, 1, .1))]))
    # ---- salto: spinge, si apre in aria con la lama larga, atterra molleggiando
    m('salto', .90, [T(0, **con(GUARDIA, bac=(0, 0, -.12))), T(.05, md=(-.46, -.27, -.37), lama=(-.78, -.55, .16)), T(.12, bac=(0, -.02, .0), bacr=(6, 0, -8), pet=(4, 0, -12), md=(-.60, -.16, -.40), lama=(-.62, -.10, -.62), ml=(.52, -.32, .06), gor=(-.3, .6, -.8), gol=(.4, .6, -.7), zl=0, zr=0), T(.36, bac=(0, 0, .02), bacr=(12, 0, -10), pet=(18, 0, -16), tes=(8, 0, 0), md=(-.72, -.06, -.12), lama=(-.78, .30, -.10), ml=(.74, -.12, .04)), T(.70, bac=(0, 0, -.02), bacr=(8, 0, -12), pet=(12, 0, -18), md=(-.70, -.10, .02), lama=(-.80, .10, .30), ml=(.72, -.12, .10)),
        T(.82, bac=(0, .02, -.27), bacr=(20, 0, -14), pet=(32, 0, -20), tes=(12, 0, 0), md=(-.60, -.24, -.36), lama=(-.60, -.50, -.10), ml=(.56, -.28, -.30)), T(1.0, bac=(0, .01, -.21), bacr=(14, 0, -20), pet=(20, 0, -26), md=(-.44, -.36, -.34), lama=(-.24, -.72, .30), ml=(.38, -.36, -.30)), T(1.35, **GUARDIA)],
        dict(l=[PG['l'], Passo(.02, .72, .16, -.24, 6, .42, .8)], r=[PG['r'], Passo(.05, .74, -.20, .20, -36, .28, 1.4)]), coda=.32, eventi=[(.02, 'passo'), (.73, 'passo')], filo=0)
    GO = dict(gor=(-.15, .25, -1), gol=(.5, .7, -.6))
    m('ruota_tempesta', 1.15, [T(0, **GUARDIA), T(.12, bac=(-.03, .06, -.34), bacr=(15, 0, -34), pet=(22, 4, -76), tes=(8, 0, -10), md=(-.60, .44, -.22), lama=(-.26, .95, -.10), ml=(.02, -.62, -.04)), T(.165, bac=(-.03, .05, -.35), bacr=(15, 0, -36), pet=(23, 4, -82), tes=(8, 0, -10), md=(-.62, .42, -.22), lama=(-.30, .94, -.10), ml=(.06, -.62, -.04), sr=(3, 0), **GO),
        T(.27, bac=(.04, -.05, -.31), bacr=(10, 10, 4), pet=(12, 12, -12), md=(-.82, .06, -.16), lama=(-.68, .73, -.10), ml=(.80, .18, .06)), T(.40, bac=(.05, -.06, -.26), bacr=(6, 12, 4), pet=(6, 14, -4)), T(.54, bac=(.05, -.06, -.23), bacr=(4, 12, 2), pet=(0, 15, -6), md=(-.84, .0, .06), lama=(-.72, .66, .20), ml=(.80, .14, -.14)),
        T(.70, bac=(.05, -.06, -.31), bacr=(10, 10, 4), pet=(14, 8, -2)), T(.80, bac=(.04, -.06, -.34), bacr=(18, 4, 6), pet=(28, 0, 4), md=(-.80, -.20, -.18), lama=(-.86, .34, -.18), ml=(.78, .20, .10)),
        T(.92, bac=(.0, -.06, -.39), bacr=(18, 0, -4), pet=(28, 0, -22), tes=(4, 0, 0), md=(-.70, .26, -.32), lama=(-.52, .84, -.14), ml=(.42, -.52, .02)), T(.97, bac=(.0, -.06, -.40), bacr=(17, 0, -10), pet=(26, 0, -34), tes=(-4, 0, -4), md=(-.66, .34, -.34), lama=(-.40, .90, -.14), ml=(.28, -.62, .0), sr=(0, 0)),
        T(1.16, bac=(.0, -.06, -.39), pet=(24, 0, -34), md=(-.66, .34, -.33), lama=(-.40, .90, -.12), ml=(.28, -.61, -.02)), T(1.28, md=(-.56, -.10, -.30), lama=(-.76, -.30, .44)), T(1.46, **GUARDIA)],
        dict(l=[(*PG['l'][:2], 4), Passo(.05, .18, .05, -.10, 0, .06, .4), Passo(.85, .94, .20, -.42, 10, .07, .5), Passo(1.22, 1.42, PG['l'][0], PG['l'][1], PG['l'][2], .03, .5)], r=[PG['r'], Passo(.04, .88, -.44, .36, -34, .0, .0), Passo(1.18, 1.40, *PG['r'], .07, .5)]), coda=.46, eventi=[(.18, 'scia_inizio'), (.27, 'colpo'), (.54, 'colpo'), (.81, 'colpo'), (.96, 'scia_fine')], filo=.5,
        extra=lambda p, u, t: (p.__setitem__('pr', p['pr'] + V(-.10, .02, .0) * float(liscio(.16, .30, u) * (1 - liscio(.70, .86, u))) + V(0, 0, .09) * float(liscio(.0, .06, u) * (1 - liscio(.90, .985, u)))), giro(p, u, t)))
    # ---- carica del leone: due falcate radenti con la spalla sinistra avanti e la lama nascosta dietro, schianto di spalla frenando a gambe larghe, poi la lama fulmina in avanti e resta tesa
    m('carica_leone', .75, [T(0, zl=0, zr=0, **GUARDIA), T(.15, bac=(-.03, .16, -.36), bacr=(22, 0, -34), pet=(38, 0, -66), tes=(-4, 0, -4), md=(-.50, .34, -.36), lama=(-.30, .92, -.05), ml=(.06, -.52, -.16), gor=(-.5, .7, -.5), gol=(.8, .2, -.5)), T(.22, bac=(-.03, .12, -.39), pet=(42, 0, -70), md=(-.48, .38, -.34)), T(.26, zl=0, zr=0),
        T(.32, bac=(0, -.22, -.27), bacr=(36, 0, -36), pet=(56, 0, -70), tes=(-22, 0, -6), md=(-.40, .52, -.20), lama=(-.25, .95, .16), ml=(.04, -.56, -.20), sl=(8, 16)), T(.38, zl=.09, zr=.09), T(.46, bac=(0, -.24, -.25), bacr=(37, 0, -28), pet=(57, 0, -64)), T(.58, bac=(0, -.22, -.27), bacr=(36, 0, -36), pet=(56, 0, -72), md=(-.40, .53, -.18), ml=(.04, -.56, -.22), zl=.09, zr=.09), T(.67, zl=0, zr=0),
        T(.72, bac=(.02, -.22, -.38), bacr=(16, 0, -44), pet=(26, 8, -78), tes=(0, 0, -8), md=(-.46, .46, -.24), lama=(-.40, .90, .05), ml=(.08, -.50, -.22), sl=(10, 18)), T(.765, bac=(.02, -.14, -.42), bacr=(12, 0, -34), pet=(20, 4, -56), md=(-.74, .14, -.16), lama=(-.86, .50, .05), ml=(.22, -.46, -.22)), T(.81, md=(-.68, -.44, -.06), lama=(-.90, -.42, .08), ml=(.50, -.10, -.18)),
        T(.86, bac=(.0, -.20, -.40), bacr=(12, 0, 14), pet=(16, 0, 30), tes=(-2, 0, 2), md=(-.14, -.80, .0), lama=(-.02, -.99, .06), ml=(.60, .40, -.02), gor=(-.6, .1, -.8), gol=(.5, .6, -.6), sl=(0, 0), sr=(4, 6)), T(.93, bac=(.0, -.23, -.41), pet=(17, 0, 38), md=(-.08, -.82, .01), lama=(.02, -.99, .05), ml=(.56, .48, -.02)), T(1.28, bac=(.0, -.22, -.40), pet=(16, 0, 37), md=(-.09, -.81, .0), lama=(.02, -.99, .06), ml=(.56, .47, -.04)),
        T(1.48, bac=(0, -.10, -.22), pet=(10, 0, -4), md=(-.18, -.56, -.20), lama=(.12, -.90, .40), ml=(.46, .0, -.34)), T(1.76, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.23, .47, .13, .40, 4, .12, 1.), Passo(.49, .72, .24, -.66, 14, .12, .4), Passo(1.44, 1.72, *PG['l'], .04, .5)], r=[PG['r'], Passo(.26, .49, -.12, -.44, -6, .14, .8), Passo(.51, .735, -.34, .52, -66, .10, .4), Passo(1.32, 1.58, *PG['r'], .05, .5)]), coda=.62, eventi=[(.30, 'passo'), (.48, 'passo'), (.72, 'colpo'), (.725, 'passo'), (.75, 'scia_inizio'), (.90, 'scia_fine')], filo=.4)
    # ---- fendente del sole: si schiaccia a terra, salta oltre un metro, si inarca e resta un attimo sospeso nel sole, poi cade in ginocchio e la lama spacca il suolo
    F = .60; volo = [(.20, 0), (.25, .46), (.30, .84), (.345, 1.05), (.385, 1.12), (.425, 1.06), (.465, .72), (.50, .24), (.522, 0)]
    def vola(p, u, t): q = float(liscio(.24, .34, u) * (1 - liscio(.42, .50, u))); p['pr'] = p['pr'] + V(0, .16, .20) * q; p['pl'] = p['pl'] + V(0, .20, .10) * q; p['pra'] = (p['pra'][0] + 34 * q + 28 * float(liscio(.48, .52, u) * (1 - liscio(.86, 1.0, u))), p['pra'][1]); p['pla'] = (p['pla'][0] + 38 * q, p['pla'][1])
    quota = lambda u: float(np.interp(u, *zip(*volo)))
    m('fendente_sole', 1.15, [T(0, zl=0, zr=0, **GUARDIA), T(.11, bac=(-.02, .06, -.32), bacr=(20, 0, -16), pet=(30, 0, -24), tes=(4, 0, 0), md=(-.42, .02, -.50), lama=(-.72, .56, -.30), ml=(.30, -.30, -.44), gor=(-.5, .8, -.2), gol=(.6, .6, -.4)), T(.175, bac=(-.02, .04, -.42), bacr=(24, 0, -16), pet=(38, 0, -24), tes=(-4, 0, 0), md=(-.46, .06, -.46), lama=(-.76, .60, -.16), ml=(.30, -.26, -.46)),
        T(.20, zl=0, zr=0), T(.215, bac=(0, -.02, -.06), bacr=(4, 0, -4), pet=(4, 0, -8), md=(-.44, -.36, -.20), lama=(-.66, -.66, .26), ml=(.24, -.46, -.10), gor=(-.6, .65, -.2)), T(.25, bac=(0, -.02, .02 + quota(.25)), zl=quota(.25), zr=quota(.25)), T(.30, bac=(0, -.03, .03 + quota(.30)), zl=quota(.30), zr=quota(.30), pet=(-14, 0, 0), md=(-.10, -.30, .50), lama=(-.05, -.10, .98), ml=(.06, -.28, .42), gor=(-.9, -.3, .1), gol=(.9, -.3, .1), sr=(14, 0), sl=(14, 0)),
        T(.345, zl=quota(.345), zr=quota(.345)), T(.385, bac=(0, -.06, .03 + quota(.385)), zl=quota(.385), zr=quota(.385), bacr=(-14, 0, 0), pet=(-34, 0, 0), tes=(-14, 0, 0), md=(-.06, -.04, .56), lama=(.0, .60, .80), ml=(.05, -.04, .47)), T(.425, bac=(0, -.06, .02 + quota(.425)), zl=quota(.425), zr=quota(.425), bacr=(-10, 0, 0), pet=(-32, 0, 0), tes=(-8, 0, 0), md=(-.06, -.05, .56), lama=(.0, .62, .78), ml=(.05, -.05, .47)),
        T(.465, bac=(0, -.08, -.04 + quota(.465)), zl=quota(.465), zr=quota(.465), bacr=(10, 0, 0), pet=(-4, 0, 0), md=(-.06, -.34, .50), lama=(.0, -.10, .99), ml=(.05, -.32, .42)), T(.495, md=(-.06, -.66, .06), lama=(.0, -.90, .40), ml=(.04, -.60, .0)), T(.522, bac=(-.01, -.04, -.44), zl=0, zr=0, bacr=(20, 0, 0), pet=(42, 0, 0), tes=(-10, 0, 0), md=(-.05, -.60, -.38), lama=(.02, -.96, -.26), ml=(.04, -.52, -.36), gor=(-.7, .3, -.6), gol=(.7, .3, -.6), sr=(-4, 0), sl=(-4, 0)),
        T(.56, bac=(-.01, -.04, -.50), pet=(50, 0, 0), tes=(-6, 0, 0), md=(-.05, -.56, -.44), lama=(.02, -.96, -.26), ml=(.04, -.48, -.41)), T(.82, bac=(-.01, -.04, -.49), bacr=(19, 0, 0), pet=(47, 0, 0), tes=(-22, 0, 0), md=(-.05, -.56, -.43), lama=(.02, -.96, -.25), ml=(.04, -.48, -.41)), T(1.04, bac=(-.01, .0, -.24), pet=(20, 0, -14), tes=(0, 0, 0), md=(-.24, -.46, -.36), lama=(.04, -.90, .40), ml=(.28, -.36, -.36)), T(1.40, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.20, .52, .17, -.40 - F, 6, .0, .3), Passo(1.06, 1.30, PG['l'][0], PG['l'][1] - F, PG['l'][2], .05, .6)], r=[PG['r'], Passo(.20, .52, -.18, .44 - F, -10, .0, .3), Passo(.88, 1.12, PG['r'][0], PG['r'][1] - F, PG['r'][2], .07, .6)]), coda=.46, eventi=[(.20, 'passo'), (.44, 'scia_inizio'), (.522, 'colpo'), (.522, 'passo'), (.58, 'scia_fine')], filo=.5, extra=vola, avanza=[(F, .20, .52)], insieme=True)
    # ---- furia: si piega con la lama bassa di lato, poi il respiro lo gonfia (schiena che si inarca, spalle che salgono), si richiude tremando, poi spalanca tutto: braccia larghe, petto in fuori, testa indietro
    def ruggito(p, u, t):
        a = float(liscio(.19, .30, u) * (1 - liscio(.50, .54, u))) * .35; b = float(liscio(.58, .62, u) * (1 - liscio(.76, .86, u))); q = a + b
        p['pet'] = p['pet'] + V(1.1, .5, .9) * q * math.sin(t * 64); p['tes'] = p['tes'] + V(1.6, .6, 1.4) * q * math.sin(t * 64 + .8); p['ml'] = p['ml'] + V(.003 * a, .004, .006) * q * math.sin(t * 64 + 1.5); p['md'] = p['md'] + V(.003 * a, .004, .006) * q * math.sin(t * 64 + 1.3)
    m('furia', 1.40, [T(0, **GUARDIA), T(.17, bac=(0, .06, -.34), bacr=(18, 0, -10), pet=(40, 0, -22), tes=(20, 0, 8), md=(-.62, .06, -.44), lama=(-.86, .20, -.30), ml=(.32, -.34, -.32), gor=(-.4, .9, -.1), gol=(.6, .8, -.2), pugno=1, sr=(2, 6), sl=(2, 6)), T(.243, bac=(0, .04, -.27), bacr=(12, 0, -9), pet=(20, 0, -18), tes=(6, 0, 6), md=(-.67, .07, -.38), lama=(-.88, .20, -.16), ml=(.44, -.22, -.34), sr=(14, 0), sl=(14, 0)),
        T(.30, bac=(0, .08, -.37), bacr=(20, 0, -8), pet=(46, 0, -16), tes=(18, 0, 6), md=(-.62, .02, -.44), ml=(.38, -.30, -.34), sr=(2, 10), sl=(2, 10)), T(.357, bac=(0, .02, -.19), bacr=(4, 0, -8), pet=(4, 0, -14), tes=(-6, 0, 4), md=(-.72, .10, -.28), lama=(-.90, .22, .04), ml=(.60, -.08, -.28), sr=(22, -4), sl=(22, -4)),
        T(.415, bac=(0, .08, -.36), bacr=(18, 0, -6), pet=(42, 0, -12), tes=(16, 0, 4), md=(-.62, -.04, -.38), ml=(.44, -.28, -.32), sr=(4, 10), sl=(4, 10)), T(.471, bac=(0, -.02, -.10), bacr=(-6, 0, -6), pet=(-16, 0, -10), tes=(-18, 0, 2), md=(-.77, .12, -.12), lama=(-.88, .18, .30), ml=(.72, .04, -.12), sr=(30, -10), sl=(30, -10)),
        T(.53, bac=(0, .06, -.36), bacr=(18, 0, -4), pet=(38, 0, -8), tes=(14, 0, 2), md=(-.62, -.18, -.30), lama=(-.88, -.08, .24), ml=(.52, -.30, -.26), sr=(8, 10), sl=(8, 10)),
        T(.585, bac=(0, -.10, -.22), bacr=(-8, 0, 0), pet=(-28, 0, 0), tes=(-36, 0, 0), md=(-.74, .10, .06), lama=(-.72, .16, .68), ml=(.76, .10, .08), gor=(-.3, .8, -.8), gol=(.3, .8, -.8), sr=(4, -12), sl=(4, -12)),
        T(.80, bac=(0, -.10, -.23), bacr=(-7, 0, 0), pet=(-26, 0, 0), tes=(-33, 0, 0), md=(-.75, .11, .03), lama=(-.72, .18, .67), ml=(.77, .11, .05), sr=(4, -12), sl=(4, -12)), T(1.0, bac=(0, -.03, -.16), pet=(-2, 0, -14), tes=(0, 0, 0), md=(-.50, -.30, -.16), lama=(-.34, -.40, .85), ml=(.52, -.22, -.14)), T(1.22, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.08, .20, .19, -.06, 10, .06, .6), Passo(.505, .58, .38, -.16, 32, .07, .3), Passo(.95, 1.14, *PG['l'], .05, .6)], r=[PG['r'], Passo(.02, .14, -.19, .04, -14, .05, .6), Passo(.515, .59, -.38, .10, -36, .05, .3), Passo(.84, 1.02, *PG['r'], .05, .6)]), coda=.36, eventi=[(.585, 'passo'), (.585, 'colpo')], filo=0, extra=ruggito)
    # ---- colpo spaccaguardia: torsione cortissima, spallata bassa, poi a due mani dal basso la lama sfonda in avanti e in alto; resta un affondo lungo, una sola linea dal tallone alla punta
    R = .60; TIENI = dict(gor=(-.6, .35, -.7), gol=(.65, .3, -.7))
    m('colpo_spaccaguardia', .95, [T(0, **GUARDIA), T(.06, md=(-.46, -.10, -.38), lama=(-.90, -.12, .36)), T(.125, bac=(-.03, .12, -.36), bacr=(20, 0, -50), pet=(34, 0, -88), tes=(6, 0, -10), md=(-.46, .34, -.46), lama=(-.30, .84, -.45), ml=(.02, -.46, -.30), gor=(-.4, .8, -.3), gol=(.8, .2, -.5), sl=(4, 10)),
        T(.165, bac=(-.03, .06, -.37), pet=(35, 0, -92), md=(-.44, .36, -.46)), T(.225, bac=(.02, -.50, -.30), bacr=(26, 0, -48), pet=(34, 6, -80), tes=(4, 0, -14), md=(-.36, .48, -.42), lama=(-.28, .88, -.38), ml=(.02, -.44, -.34), sl=(8, 16)), T(.262, bac=(.02, -.58, -.30), bacr=(18, 0, -24), pet=(26, 0, -40), md=(-.60, .06, -.42), lama=(-.72, .10, -.58), ml=(.10, -.40, -.36)),
        T(.287, md=(-.42, -.50, -.34), lama=(-.42, -.88, -.16), ml=(.06, -.46, -.42)), T(.315, bac=(.02, -.66, -.27), bacr=(12, 0, 0), pet=(10, 0, 6), tes=(-2, 0, 0), md=(-.10, -.68, -.32), lama=(.34, -.92, -.18), ml=(.09, -.60, -.38), gor=(-.8, .2, -.6), gol=(.8, .2, -.6), sl=(0, 0)), T(.385, bac=(.02, -.72, -.30), bacr=(18, 0, 6), pet=(20, 0, 26), tes=(-10, 0, -16), md=(.12, -.60, -.42), lama=(.82, -.50, -.28), ml=(.26, -.56, -.46), sr=(4, 6), sl=(4, 0)),
        T(.92, bac=(.02, -.71, -.30), bacr=(18, 0, 6), pet=(19, 0, 25), tes=(-9, 0, -15), md=(.12, -.60, -.41), lama=(.83, -.49, -.26), ml=(.26, -.56, -.45)), T(1.14, bac=(0, -.62, -.18), bacr=(10, 0, -10), pet=(12, 0, -8), tes=(0, 0, 0), md=(-.10, -.52, -.28), lama=(.34, -.84, .20), ml=(.24, -.42, -.28), sr=(0, 0), sl=(0, 0)), T(1.56, **con(GUARDIA, bac=(-.005, -R, -.115), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.10, .225, .16, -1.14, 6, .10), Passo(1.22, 1.48, PG['l'][0], PG['l'][1] - R, PG['l'][2], .04, .5)], r=[PG['r'], Passo(.015, .11, -.24, .20, -58, .03, .3), Passo(.24, .34, -.22, -.02, -34, .04, .3), Passo(.98, 1.24, PG['r'][0], PG['r'][1] - R, PG['r'][2], .05, .5)]), coda=.58, eventi=[(.225, 'passo'), *SC(.255, [.316], .37)], avanza=[(R, .10, .29)])
    # ---- urlo di guerra: inspira a testa indietro e petto al cielo, poi il busto scatta in avanti e l'urlo esce dalla gola: collo teso, braccia tirate indietro come ali
    def urla(p, u, t): q = float(liscio(.31, .35, u) * (1 - liscio(.52, .66, u))); p['pet'] = p['pet'] + V(1.2, .4, .8) * q * math.sin(t * 66); p['tes'] = p['tes'] + V(2.0, .5, 1.5) * q * math.sin(t * 66 + .8); p['ml'] = p['ml'] + V(0, .004, .008) * q * math.sin(t * 66 + 1.5); p['md'] = p['md'] + V(0, .004, .008) * q * math.sin(t * 66 + 1.1)
    m('urlo_guerra', 1.0, [T(0, **GUARDIA), T(.12, bac=(0, .04, -.24), bacr=(14, 0, -4), pet=(36, 0, -4), tes=(16, 0, 0), md=(-.32, -.44, -.30), lama=(-.34, -.80, .48), ml=(.12, -.44, -.30), gor=(-.8, .5, .2), gol=(.8, .5, .2), sr=(8, 12), sl=(8, 12), pugno=1), T(.195, bac=(0, .06, -.32), pet=(48, 0, -4), tes=(26, 0, 0), md=(-.36, -.38, -.36), ml=(.20, -.40, -.36)),
        T(.25, md=(-.56, .0, -.44), lama=(-.76, -.50, .10), ml=(.50, -.04, -.44)), T(.305, bac=(0, -.10, -.22), bacr=(-12, 0, 0), pet=(-28, 0, 0), tes=(-38, 0, 0), md=(-.60, .32, -.44), lama=(-.80, .42, -.28), ml=(.58, .32, -.46), gor=(-.3, .9, -.2), gol=(.5, .3, .9), sr=(-2, -16), sl=(-2, -16)), T(.36, bac=(0, -.12, -.24), pet=(-34, 0, 0), tes=(-44, 0, 0), md=(-.62, .35, -.46), ml=(.57, .37, -.45)),
        T(.56, bac=(0, -.12, -.24), bacr=(-12, 0, 0), pet=(-33, 0, 0), tes=(-43, 0, 0), md=(-.62, .35, -.46), lama=(-.80, .42, -.28), ml=(.57, .37, -.45)), T(.67, bac=(.02, -.16, -.36), bacr=(20, 0, -10), pet=(38, 0, -18), tes=(-20, 0, 14), md=(-.74, .16, -.20), lama=(-.86, .30, .36), ml=(.60, -.34, -.24), gor=(-.3, .9, -.2), gol=(.5, .3, .9), sr=(4, -6), sl=(4, -4)),
        T(.92, bac=(.02, -.16, -.35), bacr=(20, 0, -10), pet=(37, 0, -18), tes=(-20, 0, 14), md=(-.74, .16, -.20), lama=(-.86, .30, .37), ml=(.60, -.33, -.25)), T(1.36, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.215, .30, .36, -.32, 24, .07, .3), Passo(1.12, 1.32, *PG['l'], .05, .6)], r=[PG['r'], Passo(.03, .14, -.26, .14, -36, .05, .5), Passo(.20, .295, -.40, .18, -44, .05, .3), Passo(.96, 1.17, *PG['r'], .05, .6)]), coda=.42, eventi=[(.30, 'passo'), (.305, 'colpo')], filo=0, extra=urla)
    # ---- pestone sismico: ginocchio al petto e pugno sinistro alto, poi tutto il corpo cade: il piede pianta e il pugno batte la terra; la lama resta alta dietro
    m('pestone_sismico', .95, [T(0, **GUARDIA), T(.11, bac=(.02, .06, -.22), bacr=(14, 0, 0), pet=(22, 0, 10), tes=(8, 0, 0), md=(-.46, -.18, -.40), lama=(-.72, -.50, .40), ml=(.36, -.10, -.50), gor=(-.5, .8, -.3), gol=(.6, .6, -.4)),
        T(.28, bac=(.10, -.02, .01), bacr=(-10, 6, 10), pet=(-18, 8, 24), tes=(6, 0, -8), md=(-.79, .10, -.02), lama=(-.44, .62, .65), ml=(.40, .10, .50), gor=(-.5, .2, -.9), gol=(.9, .4, .2), sr=(4, -4), sl=(14, 0), pugno=1), T(.335, bac=(.08, -.08, .01), pet=(-18, 6, 24), md=(-.80, .12, .02), ml=(.36, -.06, .53)), T(.385, ml=(.24, -.58, .04), md=(-.79, .20, .05)),
        T(.421, bac=(-.03, -.34, -.44), bacr=(30, 0, -4), pet=(58, 0, -24), tes=(-4, 0, 4), md=(-.74, .32, .10), lama=(-.44, .62, .65), ml=(.16, -.44, -.695), gor=(-.5, .2, -.9), gol=(.8, .4, .1), sr=(0, -8), sl=(-6, 6)), T(.445, ml=(.16, -.42, -.722)), T(.47, bac=(-.03, -.36, -.53), pet=(64, 8, -28), tes=(4, 0, 4), md=(-.74, .32, .12), lama=(-.42, .60, .68), ml=(.16, -.40, -.728)), T(.80, ml=(.16, -.40, -.728)),
        T(.94, bac=(-.03, -.35, -.52), bacr=(29, 0, -4), pet=(62, 8, -27), tes=(-22, 0, 6), md=(-.74, .32, .11), lama=(-.42, .60, .68), ml=(.16, -.40, -.735)), T(1.16, bac=(-.02, -.16, -.22), pet=(20, 0, -16), tes=(4, 0, 0), md=(-.58, .0, -.24), lama=(-.70, -.10, .70), ml=(.34, -.36, -.38), sr=(0, 0), sl=(0, 0)), T(1.56, **GUARDIA)],
        dict(l=[PG['l'], Passo(.0, .12, .18, .06, 12, .04, .5), Passo(1.12, 1.36, *PG['l'], .05, .6)], r=[PG['r'], Passo(.11, .416, -.26, -.62, -18, .62, .3), Passo(1.02, 1.31, *PG['r'], .08, .6)]), coda=.58, eventi=[(.416, 'passo'), (.421, 'colpo')], filo=0)
    # ---- lama ardente: la lama sale dritta sopra la testa a due mani e lì si ferma, poi cade di lato in una guardia bassa a ginocchia piegate, petto aperto
    m('lama_ardente', 1.10, [T(0, **GUARDIA), T(.12, bac=(0, .04, -.20), bacr=(12, 0, -14), pet=(18, 0, -16), tes=(14, 0, 0), md=(-.10, -.46, -.36), lama=(.10, -.86, .40), ml=(-.02, -.42, -.42), gor=(-.8, .2, -.5), gol=(.8, .2, -.5)), T(.22, md=(-.08, -.52, .12), lama=(.04, -.50, .86), ml=(.02, -.50, .02)), T(.33, bac=(0, -.02, .01), bacr=(-4, 0, -4), pet=(-12, 0, -2), tes=(-20, 0, 0), md=(-.05, -.20, .56), lama=(.03, .04, 1), ml=(.05, -.18, .47), gor=(-.9, -.3, .1), gol=(.9, -.3, .1), sr=(14, 0), sl=(14, 0)),
        T(.46, bac=(0, -.02, .02), pet=(-14, 0, -2), tes=(-24, 0, 0), md=(-.05, -.18, .58), lama=(.03, .07, 1), ml=(.05, -.16, .49)), T(.505, md=(-.20, -.46, .42), lama=(-.30, -.62, .72), ml=(.18, -.44, .30)), T(.55, bac=(.0, -.02, -.26), pet=(12, 0, -20), tes=(4, 0, 0), md=(-.52, -.46, -.20), lama=(-.62, -.76, -.18), ml=(.46, -.30, -.10), gor=(-.8, .5, -.3), gol=(.6, .7, -.3), sr=(0, 0), sl=(0, 0)),
        T(.61, bac=(.02, .02, -.38), bacr=(6, 0, -34), pet=(4, 0, -44), tes=(0, 0, 0), md=(-.60, -.04, -.48), lama=(-.86, .12, -.44), ml=(.62, -.26, -.06), sr=(-4, -8), sl=(0, -8)), T(.84, bac=(.02, .02, -.37), bacr=(6, 0, -34), pet=(3, 0, -43), md=(-.60, -.03, -.47), lama=(-.88, .14, -.40), ml=(.62, -.25, -.08), sr=(-4, -8), sl=(0, -8)), T(1.30, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.50, .59, .26, -.36, 16, .06, .4), Passo(1.0, 1.22, *PG['l'], .04, .6)], r=[PG['r'], Passo(.49, .585, -.32, .30, -46, .06, .4), Passo(.87, 1.08, *PG['r'], .05, .6)]), coda=.36, eventi=[(.36, 'colpo'), (.48, 'scia_inizio'), (.585, 'passo'), (.62, 'scia_fine')], filo=.5)      # colpo: la lama è al culmine, lì si accende
    # ---- pelle di bronzo: le braccia si chiudono al petto mentre il corpo affonda, senza mai fermarsi; allo scarico strappa i pugni in basso, i piedi battono larghi e resta piantato come una statua
    def tende(p, u, t): q = float(liscio(.24, .42, u) * (1 - liscio(.42, .45, u))) * .8 + float(liscio(.51, .55, u) * (1 - liscio(.62, .72, u))) * .7; p['pet'] = p['pet'] + V(.7, .3, .5) * q * math.sin(t * 70); p['md'] = p['md'] + V(.003, .003, .006) * q * math.sin(t * 70 + 1); p['ml'] = p['ml'] + V(-.003, .003, .006) * q * math.sin(t * 70 + 1.4)
    m('pelle_bronzo', 1.0, [T(0, **GUARDIA), T(.11, bac=(0, .02, -.20), bacr=(8, 0, -6), pet=(18, 0, -8), tes=(4, 0, 0), md=(-.70, -.10, -.32), lama=(-.80, -.36, .30), ml=(.68, -.10, -.34), gor=(-.4, .9, -.2), gol=(.4, .9, -.2), pugno=1), T(.215, bac=(0, .0, .0), bacr=(-4, 0, 0), pet=(-16, 0, 0), tes=(-14, 0, 0), md=(-.66, -.08, .42), lama=(-.40, -.12, .90), ml=(.66, -.08, .44), gor=(-.7, .5, -.5), gol=(.7, .5, -.5), sr=(16, -4), sl=(16, -4)),
        T(.30, bac=(0, .0, -.04), bacr=(0, 0, 0), pet=(-6, 0, 0), tes=(-6, 0, 0), md=(.02, -.30, .56), lama=(.42, -.10, .90), ml=(-.04, -.38, .50), gor=(-1, -.1, .1), gol=(1, -.1, .1), sr=(16, 6), sl=(16, 6)),
        # il metallo sale e il corpo si contrae dietro di lui, a onda: ginocchia, bacino, pancia, petto, spalle, e per ultima la testa
        T(.335, bac=(0, .03, -.24), bacr=(10, 0, 0), pet=(-2, 0, 0), tes=(-10, 0, 0), md=(.06, -.34, .30), lama=(.40, -.16, .90), ml=(-.06, -.38, .24), sr=(14, 6), sl=(14, 6)), T(.38, bac=(0, .05, -.41), bacr=(19, 0, 0), pet=(28, 0, 0), tes=(2, 0, 0), md=(.10, -.42, .0), lama=(.36, -.28, .89), ml=(-.08, -.37, -.05), sr=(12, 10), sl=(12, 10)),
        T(.415, bac=(0, .05, -.47), bacr=(20, 0, 0), pet=(48, 0, 0), tes=(40, 0, 0), md=(.06, -.44, -.11), lama=(.30, -.38, .86), ml=(-.04, -.37, -.14), sr=(14, 10), sl=(14, 10)), T(.465, bac=(0, .01, -.36), md=(-.30, -.38, -.24), lama=(-.20, -.74, .64), ml=(.30, -.36, -.24), gor=(-.8, .4, -.4), gol=(.8, .4, -.4)), T(.52, bac=(0, -.02, -.45), bacr=(0, 0, 0), pet=(-10, 0, 0), tes=(-4, 0, 0), md=(-.46, -.10, -.48), lama=(-.50, -.80, .33), ml=(.46, -.09, -.48), gor=(-.6, .8, .1), gol=(.6, .8, .1), sr=(-4, -10), sl=(-4, -10)),
        T(.80, bac=(0, -.02, -.45), pet=(-10, 0, 0), tes=(-4, 0, 0), md=(-.46, -.10, -.48), lama=(-.50, -.80, .33), ml=(.46, -.09, -.48)), T(1.30, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.08, .24, .28, -.05, 24, .07, .6), Passo(.43, .515, .46, -.05, 38, .08, .3), Passo(.95, 1.18, *PG['l'], .06, .6)], r=[PG['r'], Passo(.0, .14, -.28, .0, -24, .06, .6), Passo(.435, .52, -.46, .0, -38, .08, .3), Passo(.84, 1.07, *PG['r'], .06, .6)]), coda=.36, eventi=[(.24, 'passo'), (.515, 'passo'), (.52, 'colpo')], filo=0, extra=tende)
    # ---- spirito indomito: crolla su un ginocchio appoggiato alla sciabola, testa bassa; trema, spinge, si rialza a fatica e poi di colpo petto e lama al cielo
    def fatica(p, u, t):
        q = float(liscio(.40, .52, u) * (1 - liscio(.60, .64, u))) * 1.5; p['pet'] = p['pet'] + V(1.3, .7, .9) * q * math.sin(t * 62); p['tes'] = p['tes'] + V(1.6, .8, 1) * q * math.sin(t * 62 + .9); p['ml'] = p['ml'] + V(.004, .003, .006) * q * math.sin(t * 62 + 1.4); p['md'] = p['md'] + V(.003, .002, .005) * q * math.sin(t * 62 + .4)
        p['pra'] = (p['pra'][0] + 30 * float(liscio(.10, .20, u) * (1 - liscio(.54, .62, u))), p['pra'][1])
    # tra il crollo e lo scatto respira: butta fuori tutta l'aria, la riprende gonfiando petto e spalle, stringe l'elsa e trema
    m('spirito_indomito', 1.40, [T(0, **GUARDIA), T(.09, bac=(-.02, .04, -.16), pet=(16, 0, -10), tes=(10, 0, 0), md=(-.34, -.50, -.20), lama=(.20, -.96, .10), ml=(.28, -.30, -.36), gor=(-1, .1, .0)), T(.20, bac=(-.02, .10, -.50), bacr=(16, 0, -4), pet=(48, 0, -6), tes=(38, 0, 0), md=(-.42, -.58, -.20), lama=(.24, -.70, -.66), ml=(.22, -.46, -.46), gor=(-1, .1, .2), gol=(.9, .2, .1), pugno=1, sr=(10, 0), sl=(4, 0)),
        T(.285, bac=(-.02, .11, -.535), bacr=(18, 0, -4), pet=(57, 0, -6), tes=(52, 0, -3), md=(-.42, -.58, -.10), lama=(.24, -.76, -.57), ml=(.20, -.46, -.46), sr=(-2, 8), sl=(-4, 8), pugno=.8),
        T(.41, bac=(-.02, .07, -.475), bacr=(12, 0, -4), pet=(28, 0, -6), tes=(2, 0, 2), md=(-.42, -.58, -.30), lama=(.23, -.71, -.65), ml=(.30, -.40, -.46), sr=(22, -6), sl=(22, -8), pugno=.75), T(.445, pet=(26, 0, -6), tes=(-4, 0, 2), sr=(23, -6), sl=(23, -8)),
        T(.525, bac=(-.02, .07, -.47), bacr=(16, 0, -4), pet=(45, 0, -6), tes=(26, 0, 0), md=(-.42, -.58, -.23), lama=(.22, -.72, -.65), ml=(.24, -.44, -.40), sr=(10, 6), sl=(10, 6), pugno=1.1), T(.585, bac=(-.01, .0, -.32), pet=(30, 0, -6), tes=(-6, 0, 0), md=(-.42, -.56, -.30), lama=(.12, -.84, -.52), ml=(.34, -.30, -.42)),
        T(.625, bac=(.0, -.10, -.16), pet=(8, 0, -2), tes=(-10, 0, 0), md=(-.42, -.62, .04), lama=(-.10, -.96, .20)), T(.665, bac=(0, -.18, -.06), bacr=(-10, 0, 2), pet=(-22, 0, 4), tes=(-24, 0, 0), md=(-.32, -.34, .48), lama=(-.12, -.34, .93), ml=(.64, .10, -.20), gor=(-.8, .4, -.3), gol=(.4, .9, .0), sr=(16, 0), sl=(4, -10)), T(.71, bac=(0, -.19, -.04), pet=(-28, 0, 4), tes=(-34, 0, 0), md=(-.28, -.16, .56), lama=(-.04, .10, .99), ml=(.66, .20, -.22)),
        T(.90, bac=(0, -.18, -.05), bacr=(-9, 0, 2), pet=(-26, 0, 4), tes=(-32, 0, 0), md=(-.28, -.15, .56), lama=(-.06, .10, .99), ml=(.66, .19, -.24)), T(1.05, bac=(0, -.06, -.11), pet=(-4, 0, -10), tes=(-4, 0, 0), md=(-.34, -.36, .14), lama=(-.26, -.14, .95), ml=(.46, -.22, -.34), gor=(-.8, .3, -.2)), T(1.26, **con(GUARDIA, sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.03, .17, .16, -.34, 6, .06)], r=[PG['r'], Passo(.02, .17, -.17, .50, -8, .03, .4), Passo(.57, .66, -.30, .20, -40, .07), Passo(.98, 1.18, *PG['r'], .03, .5)]), coda=.40, eventi=[(.17, 'passo'), (.665, 'passo'), (.67, 'colpo')], filo=0, extra=fatica)
    # ---- affondo ruggente: due balzi, due tagli larghi incrociati: dall'alto a destra, poi di rovescio dal basso a sinistra
    m('affondo_ruggente', 1.0, [T(0, **GUARDIA), T(.15, bac=(-.02, .10, -.26), bacr=(14, 0, -44), pet=(20, 0, -72), tes=(10, 0, -4), md=(-.60, .28, .08), lama=(-.42, .82, .38), ml=(.14, -.60, -.10), gor=(-.6, .7, -.2), gol=(.8, .2, -.5)), T(.25, bac=(0, -.04, -.10), bacr=(10, 0, -20), pet=(8, 0, -48), md=(-.66, .06, .24), lama=(-.50, .62, .60), ml=(.40, -.50, -.10)),
        T(.31, md=(-.62, -.44, .10), lama=(-.76, -.58, .30)), T(.35, bac=(.02, -.10, -.27), bacr=(18, 0, 16), pet=(28, 0, 30), tes=(8, 0, 0), md=(-.10, -.72, -.22), lama=(.10, -.96, -.26), ml=(.58, .10, -.22)), T(.40, bac=(.02, -.10, -.31), bacr=(18, 0, 26), pet=(30, 0, 54), tes=(8, 0, 6), md=(.30, -.50, -.42), lama=(.80, -.45, -.40), ml=(.52, .32, -.26), gor=(-.6, .1, -.8), gol=(.4, .9, -.2)), T(.50, bac=(.0, -.04, -.28), bacr=(18, 0, 28), pet=(28, 0, 60), md=(.38, -.40, -.44), lama=(.88, -.12, -.46), ml=(.50, .34, -.28)),
        T(.60, bac=(0, -.06, -.09), bacr=(8, 0, 10), pet=(10, 0, 40), md=(.34, -.46, -.36), lama=(.86, -.30, -.40)), T(.66, md=(.10, -.68, -.18), lama=(.46, -.88, -.10)), T(.70, bac=(0, -.10, -.22), bacr=(8, 0, -14), pet=(0, 0, -16), tes=(-2, 0, 0), md=(-.42, -.66, .06), lama=(-.52, -.80, .30), ml=(.60, .12, -.30), gor=(-.6, .1, -.8)), T(.76, bac=(0, -.13, -.26), bacr=(4, 0, -32), pet=(-14, -4, -62), tes=(-8, 0, -8), md=(-.66, -.02, .44), lama=(-.60, .46, .66), ml=(.60, -.40, -.26), gor=(-.6, .6, -.5), sr=(14, 0)), T(1.0, bac=(0, -.12, -.25), pet=(-13, -4, -61), md=(-.66, .0, .44), lama=(-.60, .50, .62), ml=(.60, -.39, -.28)), T(1.2, ml=(.44, -.44, -.34), gol=(.7, .4, -.5)), T(1.46, **con(GUARDIA, sr=(0, 0)))],
        dict(l=[PG['l'], Passo(.13, .19, .22, -.34, 8, .02, .3), Passo(.24, .43, .20, -1.22, 40, .16), Passo(.47, .69, .18, -3.46, 4, .22), Passo(1.10, 1.36, PG['l'][0], PG['l'][1] - 3, PG['l'][2], .04, .5)], r=[PG['r'], Passo(.13, .345, -.16, -2.06, -6, .24), Passo(.53, .76, -.24, -2.70, -40, .16), Passo(.95, 1.25, PG['r'][0], PG['r'][1] - 3, PG['r'][2], .04, .5)]), coda=.42, eventi=[*SC(.27, [.35], .43), *SC(.60, [.70], .79), (.34, 'passo'), (.69, 'passo')], filo=.6, avanza=[(1.6, .12, .36), (1.4, .47, .71)], insieme=True)
    # ---- saluto: pugno sul palmo davanti al petto con la lama dritta verso il cielo, poi si inchina
    SA = dict(md=(-.05, -.40, -.17), lama=(.06, -.20, .98), ml=(.07, -.38, -.15), pugno=.35, gor=(-.8, .1, -.7), gol=(.8, .1, -.7))
    m('saluto', 1.6, [T(0, **FERMO), T(.12, md=(-.32, -.36, -.42), lama=(-.12, -.80, .50)), T(.24, bac=(-.01, 0, -.03), bacr=(0, 0, 2), pet=(-4, 0, 0), tes=(-2, 0, 0), **SA), T(.46, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(36, 0, 0), **SA), T(.62, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(34, 0, 0), **SA), T(.80, bac=(-.01, .01, -.035), bacr=(1, 0, 3), pet=(-2, 0, 0), tes=(1, 0, -1), **SA), T(.90, md=(-.32, -.36, -.42), lama=(-.12, -.80, .50)), T(1, **FERMO)], P2(PF['l'], PF['r']), filo=0, fps=30)
    return list(M.values())
BOZZA = FERMO
