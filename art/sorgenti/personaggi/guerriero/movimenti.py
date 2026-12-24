"""Le mosse del Guerriero, scritte posa per posa. Ogni posa dice dove stanno bacino, busto, testa, impugnatura e lama; i passi dicono dove
si appoggiano i piedi nel mondo. Le ossa si ricavano da lì (scheletro.py). Nessuna animazione presa da fuori.

Come si legge una posa (metri e gradi; fronte -Y, z in alto, destra del personaggio = -X):
  bac  spostamento del bacino nel mondo      bacr/pet/tes  (avanti, di lato verso sinistra, gira verso sinistra) di bacino, petto, testa
  md/ml impugnatura destra e pugno sinistro, misurati dal centro delle spalle      lama  direzione della lama      due  1 = due mani
  gor/gol verso del gomito (nel busto)       sr/sl  spalla (alza, porta avanti)       tl/tr tallone alzato      yl/yr piede girato in più
Il tempo e' in frazioni della durata decisa dalla simulazione; oltre 1 c'e' la coda, il ritorno in guardia che ogni comando puo' interrompere.
Lo spostamento lo fa il gioco: qui si conosce la sua curva (SPOSTA) e i piedi restano fermi dove appoggiano."""
import math
import numpy as np
from scheletro import V, norm, liscio, rx, ry, rz, eul, asse, perp, quat, curva, sfuma, Scheletro
from base import Base, Unita
FPS = 60
DATI, SK = '', None         # cartella delle registrazioni e scheletro: li mette chi chiama (mosse.py)
CANALI = dict(bac=(0, 0, -.03), bacr=(0, 0, 0), pet=(0, 0, 0), tes=(0, 0, 0), md=(-.38, -.10, -.56), ml=(.36, -.08, -.56), lama=(-.4, -.3, -.86), gor=(-.55, .75, -.35), gol=(.55, .75, -.35), sr=(0, 0), sl=(0, 0), pol=(0, 0, 0), taglio=(0, -.8, -.4), pugno=(.7,), due=(0,), rollio=(0,), tl=(0,), tr=(0,), yl=(0,), yr=(0,), zl=(0,), zr=(0,))
# chi parte prima e chi segue, in secondi: il bacino guida, il busto segue, il braccio e la lama arrivano
GUIDA = dict(bac=-.012, bacr=-.020, pet=-.008, tes=-.014, lama=.004, ml=.012, gol=.012)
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
    def __init__(s, nome, durata, pose, piedi=None, coda=0., ciclo=False, eventi=(), extra=None, da=None, filo=1., fps=FPS, guida=1., gira=None):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, coda, ciclo, list(eventi), extra, filo, fps, guida, gira
        s.tot = durata + coda; s.n = max(2, int(round(s.tot * fps)) + 1); s.strada = passo_moto(*SPOSTA.get(nome, (0, 0, 0)), durata, coda); s.arrivo = float(s.strada[-1])
        s.can = {k: ([], []) for k in CANALI}; s.piedi = piedi or {}
        if da is not None:
            m, u = da; q = m.valori(np.array([u * m.durata]), guida=False)
            for k in CANALI: s.can[k][0].append(0.); s.can[k][1].append(q[k][0])
            f = m.pianta(np.array([u * m.durata])); rel = float(np.interp(u * m.durata, np.arange(len(m.strada)) / 240, m.strada))
            for k in 'lr': x = f[k][0]; s.piedi.setdefault(k, [None])[0] = (x[0], x[1] + rel, x[4], x[3])
            s.can['bac'][1][-1] = s.can['bac'][1][-1] + V(0, rel, 0)
        grezzi = {}
        for t, d in pose:
            for k, v in d.items():
                if k not in CANALI: raise KeyError(k)
                grezzi.setdefault(k, []).append((t * durata, np.atleast_1d(np.array(v, float))))
        for k in CANALI:          # prima il petto, poi quello che si misura rispetto al petto
            if k not in grezzi and not s.can[k][0]: grezzi[k] = [(0., np.atleast_1d(np.array(CANALI[k], float)))]
        for k in [k for k in CANALI if k not in ('md', 'ml', 'lama')] + ['md', 'ml', 'lama']:
            for t, v in grezzi.get(k, []):
                if k in ('md', 'ml', 'lama'): v = (norm(v) if k == 'lama' else v) @ eul(s._v('pet', np.array([t]))[0])       # nello spazio del petto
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
        F = 4; N = (s.n - 1) * F + 1; t = np.linspace(0, s.tot, N); C = s.valori(t); f = s.pianta(t); sig = MORBIDO * (N - 1) / s.tot; strada = np.interp(t, np.arange(len(s.strada)) / 240, s.strada)
        for k in CANALI: C[k] = sfuma(C[k], sig, s.ciclo)
        for k in 'lr':
            A = f[k]; A[:, 1] += strada; A[:, 3] += C['t' + k][:, 0]; A[:, 4] += C['y' + k][:, 0]; A[:, 2] += C['z' + k][:, 0]
            q = A[:, 2] > 1e-4; a = sfuma(A, sig * .8, s.ciclo); m = sfuma(q[:, None].astype(float), sig, s.ciclo) * q[:, None]; A[:, 2:] = a[:, 2:]; A[:, 2] = np.where(q, np.maximum(A[:, 2], 0), 0)
        C['bac'][:, 1] += strada; P = []
        for i in range(0, N, F):
            p = {k: C[k][i] for k in CANALI}
            for k in 'lr': A = f[k][i]; p['p' + k] = V(A[0], A[1], A[2]); p['p' + k + 'a'] = (A[3], A[4])
            if s.extra: s.extra(p, t[i] / s.durata, t[i])
            P.append(p)
        s.pose = P; W, B, tip = [], [], []
        def giro():
            W.clear(); B.clear(); tip.clear(); s.info = []
            for i, p in enumerate(P):
                D, b = sk.risolvi(p); l = norm(D['presa_r'] @ sk.mano['r'][0]); e = norm(D['presa_r'] @ sk.mano['r'][1]); g = sk.P['presa_r'] + V(0, 0, 0); g = g - V(0, np.interp(t[i * F], np.arange(len(s.strada)) / 240, s.strada), 0)
                W.append({n: D[n] for n in sk.ordine}); B.append(b); tip.append((g + l * .72, l, e)); s.info.append({**sk.info, 'P': {n: v.copy() for n, v in sk.P.items()}})
        giro()
        if s.filo > 0:            # il filo guarda dove la lama sta andando
            tu = np.arange(s.n) / s.fps / s.durata; ev = [e for e, n in s.eventi if n.startswith('scia')] or [9, 9]; fin = liscio(ev[0] - .10, ev[0] + .02, tu) * (1 - liscio(ev[-1] - .04, ev[-1] + .12, tu)); X = np.array([x[0] for x in tip]); v = np.gradient(X, 1 / s.fps, axis=0) if not s.ciclo else np.gradient(np.vstack([X[-2], X, X[1]]), 1 / s.fps, axis=0)[1:-1]; an = []
            for i, (g, l, e) in enumerate(tip):
                q = perp(v[i], l); sp = np.linalg.norm(q); w = float(liscio(2.5, 8, sp) * fin[i]) * s.filo
                if w <= 0: an.append((0., 0.)); continue
                q = q / sp; a = math.degrees(math.atan2(np.cross(e, q) @ l, e @ q)); an.append((np.clip(a, -75, 75) if abs(a) < 150 else 0, w))
            a = np.array(an); num = sfuma((a[:, 0] * a[:, 1])[:, None], 1.6, s.ciclo)[:, 0]
            for i, p in enumerate(P): p['rollio'] = float(p['rollio'][0]) + num[i]
            giro()
        s.sposta_bacino = np.array(B); s.lame = tip; return W, s.sposta_bacino
class Registrata(Mossa):
    """Una mossa che parte da un movimento registrato (base.py). ritmo: (frazione della mossa, istante originale) decide dove correre e dove tenere;
    piu: correzioni sommate, (frazione, {canale: quanto}); mie: canali riscritti da capo (None = da dove era finita la mossa prima);
    piedi: passi scritti a mano al posto di quelli originali; accorcia: (da, a, metri, parti) in istanti originali, toglie strada mentre quelle parti sono in volo;
    arrivo: strada totale che fa il gioco; guardia: (da, a) in frazioni, quando si rimette in guardia con due passi corti."""
    def __init__(s, nome, durata, base, ritmo, piu=(), mie=None, accorcia=(), coda=0., eventi=(), piedi=None, da=None, arrivo=0., guardia=None, filo=.8, fps=FPS, guida=0.):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, coda, False, list(eventi), None, filo, fps, guida, None
        s.tot = durata + coda; s.n = int(round(s.tot * fps)) + 1; s.base, s.accorcia, s.guardia, s.arrivo = base, accorcia, None, arrivo; s.rit = ([a * durata for a, _ in ritmo], [[b] for _, b in ritmo]); s.can = {}; s.sposta = V(0, 0); mie = dict(mie or {})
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
        y = -s.valori(t)['bac'][:, 1]; y = np.maximum.accumulate(sfuma(np.maximum(y - y[0], 0)[:, None], 6)[:, 0]); y = np.minimum(y - y[0], arrivo); s.strada = y + (arrivo - y) * liscio(.45 * durata, .95 * durata, t)
    def _tempo(s, t): return curva(*s.rit, t)[:, 0]
    def _via(s, q, parte): return sum((dy * liscio(a, b, q) for a, b, dy, parti in s.accorcia if parte in parti), np.zeros(len(q)))
    def valori(s, t, guida=True):
        q = s._tempo(t); out = {k: np.repeat(np.atleast_2d(np.array(v, float)), len(t), 0) for k, v in CANALI.items()}; qb = np.minimum(q, s._tempo(np.array([s.guardia[0] * s.durata]))[0]) if s.guardia else q
        for k, v in zip(('pet', 'tes', 'md', 'ml', 'lama', 'gor', 'gol'), s.base.riga(q, 'pet', 'tes', 'md', 'ml', 'lama', 'gor', 'gol')): out[k] = v
        out['bac'], out['bacr'] = s.base.riga(qb, 'bac', 'bacr'); out['bac'] = out['bac'] + np.stack([np.full(len(t), s.sposta[0]), s.sposta[1] + s._via(qb, 'b'), np.zeros(len(t))], 1)
        for k, (T_, Y) in s.mie.items(): out[k] = curva(T_, Y, t)
        for k in CANALI:
            if '+' + k in s.can: out[k] = out[k] + curva(*s.can['+' + k], t)
        if s.guardia:             # la coda finisce nella guardia
            a, b = s.guardia; w = liscio(a * s.durata, b * s.durata, t)[:, None]; R = eul(GUARDIA['pet']); G = {**CANALI, **GUARDIA}
            for k in CANALI: v = np.atleast_1d(np.array(G[k], float)); v = norm(v) @ R if k == 'lama' else v @ R if k in ('md', 'ml') else v; v = v + V(0, -s.arrivo, 0) if k == 'bac' else v; v = v + (V(0, 0, 360 * np.round(out[k][-1, 2] / 360)) if k in ('bacr', 'pet', 'tes') else 0); out[k] = out[k] * (1 - w) + v * w
        return out
    def pianta(s, t):
        a = s.guardia[0] * s.durata if s.guardia else 1e9; tb = np.minimum(t, a)
        if s.piedi: out = Mossa.pianta(s, tb)
        else:
            q = s._tempo(tb); out = {}
            for k, seg in (('l', 1), ('r', -1)):
                A = s.base.riga(q, 'p' + k)[0].copy(); A[:, 0] += s.sposta[0]; A[:, 1] += s.sposta[1] + s._via(q, k); A[:, 2] = np.where(A[:, 2] < .012, 0, A[:, 2] - .012 * (1 - liscio(.012, .05, A[:, 2]))); out[k] = A
        if s.guardia:             # due passi corti, prima il piede che ha più strada da fare
            b = s.guardia[1] * s.durata; fine = {k: (PG[k][0], PG[k][1] - s.arrivo, PG[k][2]) for k in 'lr'}
            for k in 'lr':
                d = {j: np.hypot(*(np.array(fine[j][:2]) - s._fermo(j)[:2])) for j in 'lr'}; primo = max(d, key=d.get) == k; m = a + (b - a) * .56; t0, t1 = (a, m) if primo else (a + (b - a) * .46, b); w = np.interp((t - t0) / (t1 - t0), [0, .12, .3, .5, .7, .88, 1], [0, .035, .22, .52, .82, .975, 1]); A = out[k]; z = s._fermo(k); giri = 360 * round((z[4] - fine[k][2]) / 360); f = np.array([fine[k][0], fine[k][1], 0, 0, fine[k][2] + giri])
                A = A * (1 - w)[:, None] + f * w[:, None]; A[:, 2] += min(.09, .03 + .08 * d[k]) * np.sin(math.pi * np.clip((t - t0) / (t1 - t0), 0, 1)) ** 1.2; A[:, 3] += 22 * np.interp((t - t0) / (t1 - t0), [0, .2, .5, .85, 1], [0, 1, .3, -.3, 0]); out[k] = A
        return out
    def _fermo(s, k):
        if not hasattr(s, '_f'): g, s.guardia = s.guardia, None; s._f = s.pianta(np.array([g[0] * s.durata])); s.guardia = g
        return s._f[k][0]
def T(u, **k): return (u, k)
def con(d, **k): return {**d, **k}

# ------------------------------------------------------------------ pose di base
FERMO = dict(bac=(-.020, .0, -.040), bacr=(1, 2.0, 5), pet=(0, -1.2, 1), tes=(2, 0, -3), md=(-.365, -.105, -.550), lama=(-.42, -.36, -.84), ml=(.325, -.10, -.550), gor=(-.42, .9, 0), gol=(.42, .9, 0), pugno=.62)
PF = dict(l=(.225, -.10, 28), r=(-.205, .035, -24))
GUARDIA = dict(bac=(-.005, .0, -.115), bacr=(8, 0, -26), pet=(13, 0, -32), tes=(5, 0, 0), md=(-.20, -.37, -.33), lama=(.20, -.74, .60), ml=(.20, -.36, -.22), gor=(-.6, .35, -.7), gol=(.65, .3, -.7), pugno=.75, tr=8)
PG = dict(l=(.21, -.30, -5), r=(-.30, .18, -44))
def P2(l, r): return dict(l=[l], r=[r])
def respiro(k=1., per=1):
    def f(p, u, t):
        w = 2 * math.pi * u; s = math.sin(w * per); c = math.sin(w * per - .7)
        p['bac'] = p['bac'] + V(.014 * math.sin(w), .006 * math.sin(w + 1.3), .005 * s * k - .003 * (1 - math.cos(w))); p['bacr'] = p['bacr'] + V(0, .9 * math.sin(w), .8 * math.sin(w + .5))
        p['pet'] = p['pet'] + V(-1.5 * s * k, -.7 * math.sin(w + .3), 1.2 * math.sin(w + .9)); p['tes'] = p['tes'] + V(.7 * c, .5 * math.sin(w + 2), 2.4 * math.sin(w + 2.2))
        p['sr'] = p['sr'] + V(2.4 * c * k, 0); p['sl'] = p['sl'] + V(2.4 * c * k, 0); p['ml'] = p['ml'] + V(.004 * c, .010 * math.sin(w + .4), .006 * c); p['md'] = p['md'] + V(-.004 * c, .008 * math.sin(w + 1), .006 * c); p['lama'] = p['lama'] + V(.02 * math.sin(w + .6), .03 * math.sin(w + 1.6), 0); p['pugno'] = p['pugno'] + .05 * math.sin(w * 1 + 1)
    return f


# ------------------------------------------------------------------ corsa e camminata: il piede in appoggio va indietro esattamente alla velocità del passo
def ciclo_piede(u, vel, dur, davanti, dietro, volo, tallone):
    """volo: punti (frazione del volo, y, z, tallone); tallone: punti (frazione dell'appoggio, gradi)."""
    app = (dietro - davanti) / (vel * dur); u = u % 1
    if u <= app: q = u / app; return davanti + (dietro - davanti) * q, 0., float(curva([a for a, _ in tallone], [[b] for _, b in tallone], q)[0, 0])
    q = (u - app) / (1 - app); D = (1 - app) * dur; m = (tallone[-1][1] - tallone[-2][1]) / (tallone[-1][0] - tallone[-2][0]) / (app * dur) * D
    y, z, g = tratto([a[0] for a in volo], [a[1:] for a in volo], q, (vel * D, 0, m * .6), (vel * D, 0, 0)); return y, max(0., z), g
V_CORSA, V_PASSO = 6.2, 1.55
def corsa(p, u, t):
    dv, dt = -.40, .60; app = (dt - dv) / (V_CORSA * .7); volo = [(0, dt, 0, 60), (.14, .74, .17, 84), (.34, .47, .40, 92), (.54, -.04, .36, 60), (.72, -.44, .25, 20), (.88, -.575, .10, -7), (1, dv, 0, -5)]
    for k, f, s in (('l', 0, 1), ('r', .5, -1)): y, z, g = ciclo_piede(u + f, V_CORSA, .7, dv, dt, volo, [(0, -5), (.12, 0), (.42, 3), (.7, 26), (1, 60)]); p['p' + k] = V(s * (.075 + .03 * liscio(0, .3, z)), y, z); p['p' + k + 'a'] = (g, s * 3)
    a = 2 * math.pi * u; c1 = math.cos(a + .15); c2 = math.cos(2 * a - 2 * math.pi * app)
    p['bac'] = V(.014 * math.cos(a - app * math.pi), 0, -.072 - .036 * c2); p['bacr'] = V(12, -3.5 * math.cos(a - app * math.pi), -10 * c1); p['pet'] = V(19 + 2 * math.cos(2 * a - 1.2), 2.5 * math.cos(a - app * math.pi), 17 * math.cos(a - .12)); p['tes'] = V(5 - 1.5 * math.cos(2 * a - 1.6), 0, 2 * c1)
    q = math.cos(a - .12)            # 1 = braccio sinistro tutto indietro
    p['ml'] = V(.305 - .10 * (1 - q) / 2, .02 + .24 * q, -.335 - .10 * q + .05 * q * q); p['gol'] = V(.45, 1, .15); p['sl'] = V(2, -4 * q)
    p['md'] = V(-.375, .10 - .10 * q, -.435 + .02 * math.cos(2 * a)); p['gor'] = V(-.55, 1, .1); p['lama'] = norm(V(-.20 - .05 * q, .95, -.13 + .06 * math.cos(2 * a - .9) - .05 * q)); p['sr'] = V(1, 3 * q)
def passo(p, u, t):
    dv, dt = -.40, .50; app = (dt - dv) / V_PASSO; volo = [(0, dt, 0, 52), (.16, .52, .07, 62), (.40, .16, .115, 46), (.62, -.20, .075, 10), (.82, -.45, .055, -16), (.94, -.45, .02, -20), (1, dv, 0, -17)]
    for k, f, s in (('l', 0, 1), ('r', .5, -1)): y, z, g = ciclo_piede(u + f, V_PASSO, 1., dv, dt, volo, [(0, -17), (.14, 0), (.50, 0), (.78, 18), (1, 52)]); p['p' + k] = V(s * .092, y, z); p['p' + k + 'a'] = (g, s * 9)
    a = 2 * math.pi * u; c = math.cos(a); m = a - app * math.pi
    p['bac'] = V(.024 * math.cos(m), 0, -.045 + .016 * -math.cos(2 * a - .35)); p['bacr'] = V(4, -3 * math.cos(m + .5), -8 * c); p['pet'] = V(6 + 1. * math.cos(2 * a - .8), 2 * math.cos(m), 10 * math.cos(a - .15)); p['tes'] = V(3 - .7 * math.cos(2 * a - 1), 0, 1.5 * c); q = math.cos(a - .18)
    p['ml'] = V(.325 - .03 * (1 - q) / 2, -.09 + .17 * q, -.545 + .035 * q * q); p['gol'] = V(.45, 1, 0); p['md'] = V(-.365, -.075 - .075 * q, -.545 + .008 * math.cos(2 * a)); p['gor'] = V(-.45, 1, 0); p['lama'] = norm(V(-.36, .30 + .10 * q, -.72)); p['sl'], p['sr'] = V(0, -3 * q), V(0, 3 * q)
def giro(p, u, t):
    """Due giri interi attorno al piede sinistro, che fa da perno sulla pianta; il destro spazza basso."""
    a = curva([0, .13, .27, .54, .81, .93, 1.3], [[0], [-34], [80], [350], [628], [716], [720]], u)[0, 0]; perno = V(.05, -.10, 0); Z = rz(math.radians(a))
    for k in ('bacr', 'pet', 'tes'): p[k] = np.array(p[k], float) + V(0, 0, a)
    for k in ('pl', 'pr', 'bac'): z = p[k][2]; q = Z @ (p[k] - perno) + perno; p[k] = V(q[0], q[1], z)
    for k in 'lr': p['p' + k + 'a'] = (p['p' + k + 'a'][0], p['p' + k + 'a'][1] + a)

# ------------------------------------------------------------------ le mosse
def tutte():
    M = {}
    def m(nome, *a, **k): M[nome] = Mossa(nome, *a, **k); return M[nome]
    m('fermo', 4.0, [T(0, **FERMO)], P2(PF['l'], PF['r']), ciclo=True, extra=respiro(1, 1), filo=0, fps=30)
    m('guardia', 2.0, [T(0, **GUARDIA)], P2(PG['l'], PG['r']), ciclo=True, extra=respiro(1.2, 1), filo=0, fps=30)
    m('cammina', 1.0, [T(0, pugno=.6)], ciclo=True, extra=passo, filo=0, fps=30, eventi=[(.02, 'passo'), (.52, 'passo')])
    m('corre', .70, [T(0, pugno=.95)], ciclo=True, extra=corsa, filo=0, eventi=[(.03, 'passo'), (.53, 'passo')])
    SC = lambda a, c, b: [(a, 'scia_inizio'), *[(x, 'colpo') for x in c], (b, 'scia_fine')]
    fine = lambda t, R, **k: T(t, **con(GUARDIA, bac=(-.005, -R, -.115), **k))
    B = lambda f, *c: Unita(*[Base(DATI + f + '.json', x, SK) for x in c]) if len(c) > 1 else Base(DATI + f + '.json', c[0], SK)
    # ---- 1: dal basso a destra all'alto a sinistra, con il passo lungo del piede destro
    a1 = M['attacco1'] = Registrata('attacco1', .45, B('ual2', 'Sword_Regular_A', 'Sword_Regular_A_Rec'), [(0, .02), (.20, .165), (.40, .252), (.52, .305), (.72, .41), (1, .56), (1.78, 1.20)], accorcia=[(.03, .165, .30, 'br')], arrivo=.70,
        piu=[T(.0, bac=(0, 0, 0), pet=(0, 0, 0), tes=(0, 0, 0)), T(.2, pet=(-14, 4, 0), tes=(-20, 10, 0)), T(.4, bac=(0, 0, .07), pet=(0, 0, 0), tes=(-4, 0, -30)), T(.7, tes=(-2, -6, -55)), T(.9, bac=(0, 0, .07)), T(1.4, tes=(0, 0, 0))], coda=.35, eventi=SC(.26, [.40], .54), guardia=(.80, 1.70))
    # ---- 2: rovescio da sinistra a destra, tutto torsione, i piedi mordono il terreno
    a2 = M['attacco2'] = Registrata('attacco2', .45, B('ual2', 'Sword_Regular_B', 'Sword_Regular_B_Rec'), [(0, .0), (.20, .165), (.40, .258), (.52, .315), (.75, .45), (1, .80), (1.78, 1.45)], accorcia=[(-1, -.5, .30, 'br')], arrivo=.25,
        piu=[T(.0, bac=(0, 0, .07), pet=(0, 0, 0), tes=(-2, -6, -55)), T(.2, pet=(-8, -10, 0), tes=(-10, -22, -26)), T(.3, pet=(-16, 0, 0), tes=(-26, -4, 0)), T(.45, pet=(-20, 6, 0), tes=(-22, 10, 6)), T(.8, pet=(-18, 6, 0), tes=(-20, 12, 6)), T(1, bac=(0, 0, .07)), T(1.4, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.25, [.40], .53), da=(a1, .66), guardia=(.82, 1.75))
    # ---- 3: richiamo, balzo e fendente dall'alto
    a3 = M['attacco3'] = Registrata('attacco3', .60, B('ual1', 'Sword_Attack_RM'), [(0, .16), (.24, .325), (.42, .452), (.50, .50), (.72, .70), (1.0, .95), (1.58, 1.25)], coda=.35, eventi=SC(.32, [.42], .53), da=(a2, .66),
        mie=dict(bac=[(0, None), (.14, (-.05, .26, -.22)), (.26, (-.05, .02, -.08)), (.42, (-.05, -.68, -.28)), (.55, (-.05, -.80, -.37)), (.85, (-.05, -.80, -.35))]), piedi=dict(l=[0, Passo(.20, .50, .20, -.36, 30, .12)], r=[0, Passo(.03, .41, -.16, -1.20, 6, .20)]), arrivo=.80, guardia=(.82, 1.52),
        piu=[T(0, tes=(-14, 0, 0)), T(.3, tes=(-6, 0, 0)), T(.5, tes=(-14, -12, -10)), T(.8, tes=(-10, -12, -10)), T(1.2, tes=(0, 0, 0))])
    # ---- 4: si avvita basso e sferza di rovescio, scivolando in avanti
    a4 = M['attacco4'] = Registrata('attacco4', .55, B('ual2', 'Sword_Dash_RM').senza_strada(.20, .86, 'pr'), [(0, .125), (.20, .205), (.40, .318), (.52, .39), (.70, .75), (1, 1.05), (1.63, 1.45)], accorcia=[(.20, .345, -.45, 'blr')], arrivo=.45,
        piu=[T(.0, bac=(0, 0, .05), pet=(0, 0, 0), tes=(4, -20, -30)), T(.2, tes=(4, -20, -34)), T(.32, pet=(-10, 0, 0), tes=(-22, -6, 0)), T(.45, pet=(-18, 6, 0), tes=(-34, 8, 6)), T(.8, bac=(0, 0, .05), pet=(-16, 6, 0), tes=(-34, 10, 6)), T(1.3, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.26, [.40], .53), da=(a3, .70), guardia=(.82, 1.6))
    # ---- 5: giro in volo e colpo che scarica tutto il peso, il più pesante
    a5 = M['attacco5'] = Registrata('attacco5', .80, B('ual2', 'Sword_Regular_C'), [(0, .0), (.10, .085), (.45, .695), (.54, .76), (.72, 1.05), (1.0, 1.28), (1.44, 1.75)], accorcia=[(.30, .58, 1.0, 'blr')], arrivo=.80,
        piu=[T(.0, pet=(-18, 6, 0), tes=(-34, 8, 6)), T(.12, pet=(-4, 0, 0), tes=(-20, 0, 0)), T(.40, pet=(0, 0, 0), tes=(0, 0, 0)), T(.5, pet=(-6, 0, 0), tes=(-22, 0, -14)), T(.72, pet=(-6, 0, 0), tes=(-30, 0, -20)), T(1.1, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.36, [.45], .56), da=(a4, .70), guardia=(.90, 1.42))
    # ---- schivata: scatto radente, spalla avanti, lama che resta indietro
    m('schivata', .34, [T(0, **GUARDIA), T(.20, bac=(.0, -.06, -.33), bacr=(34, 0, -18), pet=(50, 0, -30), tes=(14, 0, 0), md=(-.46, .30, -.34), lama=(-.20, .97, .12), ml=(.18, -.44, -.30), gor=(-.6, .6, .5), gol=(.7, .3, -.6), zl=.03, zr=0),
        T(.60, bac=(.0, -.05, -.35), bacr=(32, 0, -14), pet=(48, 0, -24), md=(-.46, .32, -.32), lama=(-.24, .96, .14), ml=(.24, -.38, -.34), zl=.02, zr=.05), T(.95, bac=(.0, .04, -.26), bacr=(18, 0, -18), pet=(26, 0, -24), tes=(8, 0, 0), md=(-.42, .10, -.42), lama=(-.30, .60, -.05), zl=0, zr=0), T(1.75, **con(GUARDIA, zl=0, zr=0))],
        dict(l=[PG['l'], Passo(.0, .22, .13, -.50, 4, .06), Passo(.80, 1.25, .14, -.30, 4, .03, .5)], r=[PG['r'], Passo(.05, .30, -.13, .62, -14, .05), Passo(.62, 1.0, -.19, .25, -46, .10, .5)]), coda=.26, eventi=[(.05, 'passo'), (.7, 'passo')], filo=0)
    m('colpito', .35, [T(0, **GUARDIA), T(.18, bac=(-.02, .12, -.12), bacr=(-4, 4, -34), pet=(-12, 9, -56), tes=(-14, 8, -26), md=(-.42, -.18, -.24), lama=(-.35, -.62, .68), ml=(.30, -.34, -.06), sl=(8, 6), sr=(6, -4)), T(.45, bac=(-.02, .13, -.17), bacr=(8, 3, -30), pet=(14, 7, -46), tes=(12, 4, -14), md=(-.36, -.30, -.36), lama=(-.05, -.76, .50), ml=(.18, -.40, -.18)), T(1.6, **con(GUARDIA, sl=(0, 0), sr=(0, 0)))],
        dict(l=[PG['l']], r=[PG['r'], Passo(.05, .42, -.22, .40, -50, .05, .5), Passo(.85, 1.35, -.19, .25, -46, .04, .5)]), coda=.25, filo=0)
    M['morte'] = Registrata('morte', 1.4, B('ual1', 'Death01'), [(0, .02), (.12, .22), (.45, .86), (.60, 1.12), (.80, 1.6), (1, 2.2)], arrivo=0, filo=0)
    m('salto', .90, [T(0, **con(GUARDIA, bac=(0, 0, -.10))), T(.10, bac=(0, -.02, .0), bacr=(6, 0, -6), pet=(4, 0, -10), md=(-.42, .10, -.40), lama=(-.35, .80, -.10), ml=(.40, -.24, .02), zl=0, zr=0), T(.36, bac=(0, 0, .02), bacr=(12, 0, -8), pet=(18, 0, -14), tes=(8, 0, 0), md=(-.50, .16, -.26), lama=(-.40, .85, .22), ml=(.46, -.16, -.10)), T(.70, bac=(0, 0, -.02), bacr=(8, 0, -10), pet=(12, 0, -14), md=(-.50, .04, -.24), lama=(-.42, .70, .30), ml=(.46, -.12, -.06)),
        T(.82, bac=(0, .02, -.26), bacr=(20, 0, -12), pet=(30, 0, -16), tes=(12, 0, 0), md=(-.42, -.06, -.46), lama=(-.40, .40, -.30), ml=(.34, -.22, -.36)), T(1.0, bac=(0, .01, -.20), bacr=(14, 0, -18), pet=(20, 0, -22)), T(1.35, **GUARDIA)],
        dict(l=[PG['l'], Passo(.02, .72, .16, -.22, 10, .30, .8)], r=[PG['r'], Passo(.05, .74, -.18, .20, -30, .20, 1.2)]), coda=.32, eventi=[(.02, 'passo'), (.73, 'passo')], filo=0)
    m('ruota_tempesta', 1.15, [T(0, **GUARDIA), T(.13, bac=(.02, -.02, -.20), bacr=(8, 0, -22), pet=(10, 0, -44), tes=(4, 0, 0), md=(-.52, .20, -.20), lama=(-.66, .74, .05), ml=(.10, -.46, -.16), sr=(3, 0)),
        T(.27, bac=(.03, -.06, -.17), bacr=(8, 0, -6), pet=(8, 3, -14), md=(-.63, -.10, -.14), lama=(-.98, .12, .06), ml=(.46, .12, -.14)), T(.54, bac=(.03, -.06, -.11), bacr=(4, 0, -4), pet=(4, 4, -8), md=(-.63, -.12, -.02), lama=(-.96, .06, .20), ml=(.50, .14, -.08)),
        T(.81, bac=(.03, -.06, -.19), bacr=(9, 0, -2), pet=(12, 3, 0), md=(-.62, -.16, -.22), lama=(-.97, -.02, -.12), ml=(.46, .12, -.20)), T(.92, bac=(.01, -.03, -.21), bacr=(12, 0, 10), pet=(18, 0, 22), md=(-.30, -.48, -.34), lama=(-.30, -.94, -.14), ml=(.42, .05, -.30), sr=(0, 0)), T(1.30, **GUARDIA)],
        dict(l=[(*PG['l'][:2], 4), Passo(.10, .22, .05, -.10, 0, .04, .4), Passo(.92, 1.10, .14, -.30, 4, .05, .5)], r=[PG['r'], Passo(.12, .30, -.34, .16, -30, .05, .6), Passo(.90, 1.08, -.19, .25, -46, .05, .6)]), coda=.35, eventi=[(.18, 'scia_inizio'), (.27, 'colpo'), (.54, 'colpo'), (.81, 'colpo'), (.9, 'scia_fine')], extra=giro)
    m('carica_leone', .75, [T(0, **GUARDIA), T(.13, bac=(.0, .08, -.27), bacr=(26, 0, -30), pet=(38, 0, -44), tes=(8, 0, 0), md=(-.48, .24, -.30), lama=(-.25, .92, .28), ml=(.10, -.46, -.20), gor=(-.7, .5, .2)),
        T(.28, bac=(.0, -.10, -.20), bacr=(36, 0, -16), pet=(50, 0, -34), tes=(12, 0, 0), md=(-.48, .30, -.24), lama=(-.20, .92, .34), ml=(.10, -.48, -.14)), T(.50, bac=(.0, -.12, -.17), bacr=(34, 0, -22), pet=(46, 0, -48), md=(-.48, .30, -.18), lama=(-.20, .90, .40), ml=(.12, -.46, -.12)),
        T(.62, bac=(.0, -.10, -.14), bacr=(22, 0, -26), pet=(20, 0, -60), tes=(8, 0, 0), md=(-.46, .22, .18), lama=(-.30, .66, .68), ml=(.12, -.46, -.10), gor=(-.8, .3, -.4)),
        T(.72, bac=(.03, -.08, -.26), bacr=(18, 0, 10), pet=(26, -3, 12), tes=(8, 0, 0), md=(-.10, -.58, -.12), lama=(-.10, -.97, .10), ml=(.38, -.04, -.26)), T(.80, bac=(.03, -.04, -.30), bacr=(16, 0, 26), pet=(26, -4, 52), md=(.24, -.42, -.38), lama=(.88, -.36, -.30), ml=(.40, .16, -.30)), T(.94, bac=(.03, .0, -.29), bacr=(15, 0, 28), pet=(24, -4, 56), md=(.28, -.32, -.40), lama=(.90, .22, -.34), ml=(.40, .20, -.32)), T(1.5, **GUARDIA)],
        dict(l=[PG['l'], Passo(.14, .32, .12, -.46, 4, .10), Passo(.34, .50, .11, .56, 4, .14), Passo(.52, .69, .15, -.48, 6, .16), Passo(1.05, 1.3, .14, -.30, 4, .04, .5)], r=[PG['r'], Passo(.12, .30, -.12, .58, -8, .08), Passo(.33, .50, -.12, -.44, -4, .18), Passo(.53, .70, -.18, .42, -34, .10), Passo(.95, 1.2, -.19, .25, -46, .04, .5)]), coda=.38, eventi=[(.28, 'passo'), (.46, 'passo'), (.62, 'scia_inizio'), (.72, 'colpo'), (.86, 'scia_fine')])
    m('fendente_sole', 1.1, [T(0, **GUARDIA), T(.13, bac=(0, .06, -.27), bacr=(18, 0, -26), pet=(30, 0, -36), tes=(6, 0, 0), md=(-.30, -.18, -.44), lama=(-.42, .20, -.72), ml=(.02, -.34, -.40), due=0, gor=(-.8, .3, -.3), gol=(.8, .2, -.4)), T(.20, due=1, md=(-.22, -.40, -.10), lama=(-.50, -.50, .40)),
        T(.31, bac=(0, .02, .035), bacr=(-6, 0, -4), pet=(-16, 0, -4), tes=(-14, 0, 0), md=(-.05, -.10, .47), lama=(.0, .10, .995), tl=30, tr=34, gor=(-.9, -.1, -.1), gol=(.9, -.1, -.1)), T(.395, bac=(0, .04, .03), bacr=(-8, 0, 0), pet=(-20, 0, 0), tes=(-6, 0, 0), md=(-.04, -.06, .47), lama=(.0, .72, .70), tl=26, tr=36),
        T(.435, bac=(0, -.10, -.10), bacr=(10, 0, 0), pet=(10, 0, 0), tes=(4, 0, 0), md=(-.02, -.46, .30), lama=(.0, -.36, .93), tl=0), T(.47, bac=(0, -.20, -.32), bacr=(26, 0, 2), pet=(42, 0, 2), tes=(16, 0, 0), md=(.0, -.60, -.24), lama=(.0, -.98, -.20), tr=20), T(.53, bac=(0, -.22, -.40), bacr=(30, 0, 2), pet=(50, 0, 2), tes=(20, 0, 0), md=(.0, -.50, -.42), lama=(.0, -.97, -.22)),
        T(.70, bac=(0, -.22, -.39), bacr=(30, 0, 2), pet=(49, 0, 2), tes=(18, 0, 0), md=(.0, -.50, -.41), lama=(.0, -.97, -.21), due=1), T(.95, bac=(0, -.12, -.24), bacr=(18, 0, -12), pet=(28, 0, -14), tes=(8, 0, 0), md=(-.08, -.46, -.36), lama=(.06, -.95, .15), due=.4, ml=(.24, -.36, -.26), gor=(-.6, .35, -.7), gol=(.65, .3, -.7)), T(1.32, **con(GUARDIA, due=0, tl=0))],
        dict(l=[PG['l'], Passo(.38, .465, .17, -.58, 8, .10), Passo(.92, 1.2, .14, -.30, 4, .05, .6)], r=[PG['r'], Passo(.90, 1.15, -.19, .25, -46, 0, 0)]), coda=.35, eventi=SC(.36, [.47], .62))
    m('furia', .90, [T(0, **GUARDIA), T(.22, bac=(0, .02, -.28), bacr=(20, 0, -10), pet=(38, 0, -16), tes=(26, 0, 0), md=(-.18, -.36, -.42), lama=(.55, -.62, -.50), ml=(.16, -.36, -.40), gor=(-1, .2, .1), gol=(1, .2, .1), pugno=1), T(.42, bac=(0, -.03, -.16), bacr=(-4, 0, 0), pet=(-20, 0, 0), tes=(-26, 0, 0), md=(-.58, -.06, -.16), lama=(-.52, -.10, .85), ml=(.58, -.06, -.18), gor=(-.4, .7, -.8), gol=(.4, .7, -.8), sr=(4, -8), sl=(4, -8)),
        T(.70, bac=(0, -.03, -.17), bacr=(-3, 0, 0), pet=(-18, 0, 0), tes=(-24, 0, 0), md=(-.57, -.05, -.18), lama=(-.52, -.08, .85), ml=(.57, -.05, -.20), sr=(4, -8), sl=(4, -8)), T(1.35, **con(GUARDIA, sr=(0, 0), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.22, .40, .27, -.14, 24, .14), Passo(.90, 1.2, .14, -.30, 4, .05, .6)], r=[PG['r'], Passo(.05, .22, -.27, .10, -32, .04, .5), Passo(.80, 1.08, -.19, .25, -46, .05, .6)]), coda=.32, filo=0)
    m('saluto', 1.6, [T(0, **FERMO), T(.22, bac=(-.01, 0, -.03), bacr=(0, 0, 2), pet=(-3, 0, 0), tes=(0, 0, 0), md=(-.045, -.38, -.21), lama=(-.10, -.12, -1), ml=(.055, -.37, -.18), pugno=.35, gor=(-1, .1, -.35), gol=(1, .1, -.35)), T(.46, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(36, 0, 0), md=(-.045, -.37, -.20), lama=(-.10, .10, -1), ml=(.055, -.36, -.17)), T(.62, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(34, 0, 0), md=(-.045, -.37, -.20), lama=(-.10, .10, -1), ml=(.055, -.36, -.17)), T(.80, bac=(-.01, .01, -.035), bacr=(1, 0, 3), pet=(-2, 0, 0), tes=(1, 0, -1), md=(-.05, -.38, -.21), lama=(-.12, -.12, -1), ml=(.065, -.36, -.19)), T(1, **FERMO)], P2(PF['l'], PF['r']), filo=0, fps=30)
    return list(M.values())
BOZZA = FERMO
