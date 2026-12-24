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
    def __init__(s, nome, durata, pose, piedi=None, coda=0., ciclo=False, eventi=(), extra=None, da=None, filo=1., fps=FPS, guida=1., gira=None, avanza=None, insieme=False):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, coda, ciclo, list(eventi), extra, filo, fps, guida, gira; s.insieme = insieme
        s.viene = (da[0].nome, da[1]) if da else None; s.tot = durata + coda; s.n = max(2, int(round(s.tot * fps)) + 1); s.strada = passo_moto(*SPOSTA.get(nome, (0, 0, 0)), durata, coda) if not avanza else sum(d * liscio(a * durata, b * durata, np.arange(int(round((durata + coda) * 240)) + 1) / 240) for d, a, b in avanza); s.arrivo = float(s.strada[-1])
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
                pieno = v is not None; v = v if pieno else min(((abs(j - i), w) for j, (_, w) in enumerate(L) if w is not None), key=lambda x: x[0])[1]; Y.append(np.r_[(V(*v) if k in ('gor', 'gol') else (norm(v) if k == 'lama' else V(*v)) @ R[i]), float(pieno)])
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
            for k in CANALI: v = np.atleast_1d(np.array(G[k], float)); v = norm(v) @ R if k == 'lama' else v @ R if k in ('md', 'ml') else v; v = v + V(0, -s.arrivo, 0) if k == 'bac' else v; v = v + (V(0, 0, 360 * np.round(out[k][-1, 2] / 360)) if k in ('bacr', 'pet', 'tes') else 0); out[k] = out[k] * (1 - w) + v * w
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
    def __init__(s, nome, durata, base, vel, app, medie, ampi, mia, eventi=(), fps=FPS, largo=1., volo=1., centro=None, liscia=1.6, sinistro=.5, tacco=1., braccio=1.):
        s.nome, s.durata, s.coda, s.ciclo, s.eventi, s.extra, s.filo, s.fps, s.kg, s.gira = nome, durata, 0., True, list(eventi), mia, 0, fps, 0., None
        s.viene = None; s.tot = durata; s.n = int(round(durata * fps)) + 1; s.durata = s.tot = (s.n - 1) / fps; s.strada = np.zeros(int(s.tot * 240) + 2); s.arrivo = 0.; s.piedi = {}; s.app = app
        N = s.N; t = np.arange(N) / N * (base.n - 1) / base.fps; q = dict(zip(('bac', 'bacr', 'pet', 'tes', 'md', 'ml', 'gor', 'gol', 'pl', 'pr'), base.riga(t, 'bac', 'bacr', 'pet', 'tes', 'md', 'ml', 'gor', 'gol', 'pl', 'pr'))); H = lambda a: np.roll(a, N // 2, 0); g = {}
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
FERMO = dict(bac=(-.062, .01, -.034), bacr=(-3, 5.0, -9), pet=(1, -3.5, -5), tes=(2, .5, 6), md=(-.355, -.03, -.585), lama=(-.30, -.50, -.80), ml=(.305, -.05, -.570), gor=(-.35, 1, 0), gol=(.40, 1, 0), pugno=.55)
PF = dict(l=(.215, -.17, 24), r=(-.155, .06, -30))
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
def corsa(p, u, t):
    """La sciabola viaggia bassa e indietro sul fianco destro: il braccio è disteso ma vivo, dondola meno dell'altro e la lama arriva in ritardo."""
    a = 2 * math.pi * u; q = math.cos(a - .15); d = math.cos(a - .75); s2 = math.sin(2 * a - .6)            # q 1 = braccio destro avanti (piede sinistro a terra)
    p['md'] = V(-.37 + .015 * q, .10 - .11 * q, -.545 + .018 * s2 - .030 * urto(u, .06, .17)); p['gor'] = V(-.62, .65, .05); p['lama'] = norm(V(-.33 - .04 * d, .90, -.22 + .07 * d + .05 * math.sin(2 * a - 1.4) - .13 * urto(u, .09, .2))) @ eul(p['pet'] * V(1, 1, .42)); p['sr'] = V(-3, 4 * q); p['sl'] = V(1, -5 * q); p['pugno'] = V(.92)
def passo(p, u, t):
    a = 2 * math.pi * u; q = math.cos(a - .55); d = math.cos(a - 1.1)
    p['md'] = V(-.385, .02 - .10 * q, -.565 + .010 * math.sin(2 * a - .8)); p['gor'] = V(-.62, .65, .05); p['lama'] = norm(V(-.42 - .03 * d, .78, -.46 + .07 * d + .03 * math.sin(2 * a - 1.2))) @ eul(p['pet'] * V(1, 1, .5)); p['sr'] = V(0, 2.5 * q); p['sl'] = V(0, -2.5 * q); p['pugno'] = V(.55)
def giro(p, u, t):
    """Due giri interi attorno al piede sinistro, che fa da perno sulla pianta; il destro spazza basso. La testa resta sul bersaglio e poi scatta."""
    a = curva([0, .15, .27, .54, .81, .92, .97], [[0], [-30], [78], [352], [630], [716], [720]], u)[0, 0]; perno = V(.05, -.10, 0); Z = rz(math.radians(a)); w = float(liscio(.13, .24, u) * (1 - liscio(.84, .97, u)))
    for k in ('bacr', 'pet', 'tes'): p[k] = np.array(p[k], float) + V(0, 0, a)
    p['tes'] = p['tes'] + V(0, 0, -58 * math.sin(math.radians(a)) * w)
    for k in ('pl', 'pr', 'bac'): z = p[k][2]; q = Z @ (p[k] * V(1, 1, 0) - perno) + perno; p[k] = V(q[0], q[1], z)
    for k in 'lr': p['p' + k + 'a'] = (p['p' + k + 'a'][0], p['p' + k + 'a'][1] + a)

# ------------------------------------------------------------------ le mosse
def tutte():
    M = {}
    def m(nome, *a, **k): M[nome] = Mossa(nome, *a, **k); return M[nome]
    m('fermo', 7.0, [T(0, **FERMO)], P2(PF['l'], PF['r']), ciclo=True, extra=riposo, filo=0, fps=30)
    m('guardia', 2.0, [T(0, **GUARDIA)], P2(PG['l'], PG['r']), ciclo=True, extra=respiro(1.2, 1), filo=0, fps=30)
    M['cammina'] = Ciclo('cammina', 1.0, Base(DATI + 'ual1.json', 'Walk_Loop', SK), V_PASSO, (-.04, .57), dict(bac=(0, .0, -.052), bacr=(2, 0, 0), pet=(1, 0, 0), tes=(1, 0, 0)), dict(bac=(1, 1, 1.1), bacr=(1, 1.4, 3.0), pet=(.9, .9, 2.1), tes=(.3, .5, .3)), passo, centro=.05, tacco=.7, braccio=.82, eventi=[(.0, 'passo'), (.5, 'passo')])
    M['corre'] = Ciclo('corre', .70, Base(DATI + 'ual1.json', 'Sprint_Loop', SK), V_CORSA, (-.012, .235), dict(bac=(0, 0, -.10), bacr=(11, 0, 0), pet=(18, 0, 0), tes=(6, 0, 0)), dict(bac=(1, 1, .75), bacr=(1, 1, 1), pet=(.7, .8, .8), tes=(.25, 1, 1)), corsa, sinistro=1., centro=.085, tacco=.38, eventi=[(.0, 'passo'), (.5, 'passo')])
    SC = lambda a, c, b: [(a, 'scia_inizio'), *[(x, 'colpo') for x in c], (b, 'scia_fine')]
    fine = lambda t, R, **k: T(t, **con(GUARDIA, bac=(-.005, -R, -.115), **k))
    B = lambda f, *c: Unita(*[Base(DATI + f + '.json', x, SK) for x in c]) if len(c) > 1 else Base(DATI + f + '.json', c[0], SK)
    # ---- 1: dal basso a destra all'alto a sinistra, con il passo lungo del piede destro
    a1 = M['attacco1'] = Registrata('attacco1', .45, B('ual2', 'Sword_Regular_A', 'Sword_Regular_A_Rec'), [(0, .02), (.20, .165), (.40, .252), (.52, .305), (.72, .41), (1, .56), (1.78, 1.20)], accorcia=[(.03, .165, .30, 'br')], arrivo=.70,
        piu=[T(.0, bac=(0, 0, 0), pet=(0, 0, 0), tes=(0, 0, 0)), T(.2, pet=(-14, 4, 0), tes=(-20, 10, 0)), T(.4, bac=(0, 0, .07), pet=(0, 0, 0), tes=(-4, 0, -30)), T(.7, tes=(-2, -6, -55)), T(.9, bac=(0, 0, .07)), T(1.4, tes=(0, 0, 0))], coda=.35, eventi=SC(.26, [.40], .54), guardia=(.80, 1.70))
    # ---- 2: rovescio da sinistra a destra, tutto torsione, i piedi mordono il terreno
    a2 = M['attacco2'] = Registrata('attacco2', .45, B('ual2', 'Sword_Regular_B', 'Sword_Regular_B_Rec'), [(0, .0), (.20, .165), (.40, .258), (.52, .315), (.75, .45), (1, .80), (1.78, 1.45)], accorcia=[(-1, -.5, .30, 'br')], arrivo=.25,
        piu=[T(.0, bac=(0, 0, .07), pet=(0, 0, 0), tes=(-2, -6, -55), md=(0, 0, .04), ml=(0, 0, 0)), T(.12, ml=(0, .07, -.13)), T(.18, md=(0, -.02, .09)), T(.34, md=(0, 0, 0), ml=(0, 0, 0)), T(.2, pet=(-8, -10, 0), tes=(-10, -22, -26)), T(.3, pet=(-16, 0, 0), tes=(-26, -4, 0)), T(.45, pet=(-20, 6, 0), tes=(-22, 10, 6)), T(.8, pet=(-18, 6, 0), tes=(-20, 12, 6)), T(1, bac=(0, 0, .07)), T(1.4, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.25, [.40], .53), da=(a1, .66), guardia=(.82, 1.75))
    # ---- 3: richiamo, balzo e fendente dall'alto
    a3 = M['attacco3'] = Registrata('attacco3', .60, B('ual1', 'Sword_Attack_RM'), [(0, .16), (.24, .325), (.42, .452), (.50, .50), (.72, .70), (1.0, .95), (1.58, 1.25)], coda=.35, eventi=SC(.32, [.42], .53), da=(a2, .66),
        mie=dict(bac=[(0, None), (.14, (-.05, .26, -.22)), (.26, (-.05, .02, -.08)), (.42, (-.05, -.68, -.28)), (.55, (-.05, -.80, -.37)), (.85, (-.05, -.80, -.35))]), piedi=dict(l=[0, Passo(.20, .50, .20, -.36, 30, .12)], r=[0, Passo(.03, .41, -.16, -1.20, 6, .20)]), arrivo=.80, guardia=(.82, 1.52),
        piu=[T(0, tes=(-14, 0, 0)), T(.3, tes=(-6, 0, 0)), T(.5, tes=(-14, -12, -10)), T(.8, tes=(-10, -12, -10)), T(1.2, tes=(0, 0, 0))])
    # ---- 4: si avvita basso e sferza di rovescio, scivolando in avanti
    a4 = M['attacco4'] = Registrata('attacco4', .55, B('ual2', 'Sword_Dash_RM').senza_strada(.20, .86, 'pr'), [(0, .125), (.20, .205), (.40, .318), (.52, .39), (.70, .75), (1, 1.05), (1.63, 1.45)], accorcia=[(.20, .345, -.45, 'blr')], arrivo=.45,
        piu=[T(.0, bac=(0, 0, .05), pet=(0, 0, 0), tes=(4, -20, -30), md=(0, 0, .04)), T(.2, md=(0, -.01, .06)), T(.34, md=(0, 0, 0)), T(.2, tes=(4, -20, -34)), T(.32, pet=(-10, 0, 0), tes=(-22, -6, 0)), T(.45, pet=(-18, 6, 0), tes=(-34, 8, 6)), T(.8, bac=(0, 0, .05), pet=(-16, 6, 0), tes=(-34, 10, 6)), T(1.3, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.26, [.40], .53), da=(a3, .70), guardia=(.82, 1.6))
    # ---- 5: giro in volo e colpo che scarica tutto il peso, il più pesante
    a5 = M['attacco5'] = Registrata('attacco5', .80, B('ual2', 'Sword_Regular_C'), [(0, .0), (.05, .095), (.22, .44), (.41, .61), (.46, .69), (.54, .76), (.72, 1.05), (1.0, 1.28), (1.44, 1.75)], accorcia=[(.30, .58, 1.0, 'blr')], arrivo=.80,
        piu=[T(.0, pet=(-18, 6, 0), tes=(-34, 8, 6)), T(.12, pet=(-4, 0, 0), tes=(-20, 0, 0)), T(.40, pet=(0, 0, 0), tes=(0, 0, 0)), T(.5, pet=(-6, 0, 0), tes=(-22, 0, -14)), T(.72, pet=(-6, 0, 0), tes=(-30, 0, -20)), T(1.1, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.35, eventi=SC(.36, [.45], .56), da=(a4, .70), guardia=(.90, 1.42))
    a5.morbido = .019
    # ---- schivata: si tuffa radente con la spalla avanti, la lama resta indietro, spinge con una gamba e si riprende sull'altra
    m('schivata', .34, [T(0, **GUARDIA), T(.10, md=(-.52, -.28, -.40), lama=(-.72, -.40, .10)), T(.24, bac=(.0, -.08, -.33), bacr=(34, 0, -20), pet=(56, 0, -34), tes=(12, 0, 0), md=(-.56, .10, -.56), lama=(-.30, .93, .14), ml=(.10, -.62, -.12), gor=(.3, .7, -.65), gol=(.7, .3, -.7), zl=0, zr=0), T(.45, zl=.05, zr=.10),
        T(.62, bac=(.0, -.08, -.34), bacr=(32, 0, -16), pet=(52, 0, -28), md=(-.56, .12, -.54), lama=(-.30, .93, .16), ml=(.16, -.58, -.18), zl=.03, zr=.08), T(.95, bac=(.0, .05, -.30), bacr=(18, 0, -20), pet=(28, 0, -30), tes=(8, 0, 0), md=(-.60, -.06, -.42), lama=(-.66, .34, -.10), ml=(.40, -.40, -.24), zl=0, zr=0), T(1.75, **GUARDIA)],
        dict(l=[PG['l'], Passo(.0, .26, .13, -.52, 4, .06), Passo(.95, 1.45, *PG['l'], .03, .5)], r=[PG['r'], Passo(.05, .36, -.13, .60, -14, .05), Passo(.62, 1.0, *PG['r'], .10, .5)]), coda=.30, eventi=[(.05, 'passo'), (.8, 'passo')], filo=0)
    # ---- colpito: il colpo entra da davanti a sinistra, il busto si torce e si inarca, la testa frusta, il piede dietro para il peso
    m('colpito', .35, [T(0, **GUARDIA), T(.20, bac=(-.05, .17, -.15), bacr=(-12, 7, -42), pet=(-26, 14, -68), tes=(-32, 12, -34), md=(-.58, -.16, -.30), lama=(-.62, -.44, .58), sl=(8, 4), sr=(6, -4)), T(.34, ml=(.44, -.44, -.08)), T(.42, bac=(-.05, .20, -.22), bacr=(4, 5, -38), pet=(6, 10, -58), tes=(6, 6, -20), md=(-.50, -.30, -.40), lama=(-.34, -.66, .52), ml=(.44, -.42, -.14)), T(.75, bac=(-.03, .14, -.19), bacr=(12, 2, -30), pet=(24, 4, -42), tes=(10, 2, -6), sl=(0, 0), sr=(0, 0)), T(1.7, **GUARDIA)],
        dict(l=[PG['l']], r=[PG['r'], Passo(.03, .36, -.24, .46, -52, .06, .5), Passo(.95, 1.55, *PG['r'], .04, .5)]), coda=.30, filo=0)
    M['morte'] = Registrata('morte', 1.4, B('ual1', 'Death01'), [(0, .02), (.12, .22), (.45, .86), (.60, 1.12), (.80, 1.6), (1, 2.2)], arrivo=0, filo=0, mondo=dict(lama=[(.42, None), (.58, (-.50, .50, .70)), (.72, (-.80, .58, .12)), (.80, (-.80, .60, .0)), (1, (-.80, .60, .0))], md=[(.46, None), (.74, (-.66, -.10, -.07)), (1, (-.66, -.10, -.07))], gor=[(.46, None), (.74, (-.3, 1, .1)), (1, (-.3, 1, .1))]))
    # ---- salto: spinge, si apre in aria con la lama larga, atterra molleggiando
    m('salto', .90, [T(0, **con(GUARDIA, bac=(0, 0, -.12))), T(.05, lama=(-.40, -.70, .40)), T(.12, bac=(0, -.02, .0), bacr=(6, 0, -8), pet=(4, 0, -12), md=(-.60, -.16, -.40), lama=(-.62, -.10, -.62), ml=(.52, -.32, .06), gor=(-.3, .6, -.8), gol=(.4, .6, -.7), zl=0, zr=0), T(.36, bac=(0, 0, .02), bacr=(12, 0, -10), pet=(18, 0, -16), tes=(8, 0, 0), md=(-.72, -.06, -.12), lama=(-.78, .30, -.10), ml=(.74, -.12, .04)), T(.70, bac=(0, 0, -.02), bacr=(8, 0, -12), pet=(12, 0, -18), md=(-.70, -.10, .02), lama=(-.80, .10, .30), ml=(.72, -.12, .10)),
        T(.82, bac=(0, .02, -.27), bacr=(20, 0, -14), pet=(32, 0, -20), tes=(12, 0, 0), md=(-.60, -.24, -.36), lama=(-.60, -.50, -.10), ml=(.56, -.28, -.30)), T(1.0, bac=(0, .01, -.21), bacr=(14, 0, -20), pet=(20, 0, -26), md=(-.44, -.36, -.34), lama=(-.24, -.72, .30), ml=(.38, -.36, -.30)), T(1.35, **GUARDIA)],
        dict(l=[PG['l'], Passo(.02, .72, .16, -.24, 6, .42, .8)], r=[PG['r'], Passo(.05, .74, -.20, .20, -36, .28, 1.4)]), coda=.32, eventi=[(.02, 'passo'), (.73, 'passo')], filo=0)
    GO = dict(gor=(-.15, .25, -1), gol=(.5, .7, -.6))
    m('ruota_tempesta', 1.15, [T(0, **GUARDIA), T(.15, bac=(-.03, .05, -.27), bacr=(12, 0, -30), pet=(18, 4, -62), tes=(8, 0, -6), md=(-.62, .42, -.22), lama=(-.30, .94, -.10), ml=(.06, -.62, -.04), sr=(3, 0), **GO),
        T(.27, bac=(.02, -.05, -.21), bacr=(10, 0, 4), pet=(10, 5, -12), md=(-.84, .06, -.10), lama=(-.68, .73, -.04), ml=(.80, .18, .02)), T(.40, bac=(.03, -.06, -.13), bacr=(4, 0, 4), pet=(3, 6, -4)), T(.54, bac=(.03, -.06, -.09), bacr=(2, 0, 2), pet=(-4, 8, -6), md=(-.84, .0, .06), lama=(-.72, .66, .20), ml=(.80, .14, -.18)),
        T(.70, bac=(.03, -.06, -.20), bacr=(10, 0, 4), pet=(14, 0, -2)), T(.80, bac=(.03, -.06, -.31), bacr=(18, 0, 6), pet=(30, -6, 4), md=(-.80, -.20, -.18), lama=(-.86, .34, -.18), ml=(.78, .20, .10)),
        T(.87, md=(-.52, -.60, -.22), lama=(-.62, -.76, -.10)), T(.92, bac=(.01, -.06, -.34), bacr=(16, 0, 18), pet=(27, -4, 34), tes=(8, 0, 0), ml=(.62, .34, -.02), sr=(0, 0)), T(.98, bac=(.01, -.05, -.33), bacr=(15, 0, 26), pet=(24, -4, 50), md=(.10, -.58, -.34), lama=(.58, -.80, -.18), ml=(.52, .36, -.08), gor=(-.5, .2, -.9)), T(1.10, md=(.12, -.55, -.34), lama=(.62, -.76, -.12)), T(1.38, **GUARDIA)],
        dict(l=[(*PG['l'][:2], 4), Passo(.06, .20, .05, -.10, 0, .07, .4), Passo(.86, .97, .17, -.40, 8, .08, .5), Passo(1.12, 1.32, PG['l'][0], PG['l'][1], PG['l'][2], .03, .5)], r=[PG['r'], Passo(.05, .90, -.36, .34, -34, .0, .0), Passo(1.08, 1.30, *PG['r'], .07, .5)]), coda=.40, eventi=[(.20, 'scia_inizio'), (.27, 'colpo'), (.54, 'colpo'), (.81, 'colpo'), (.95, 'scia_fine')], filo=.5,
        extra=lambda p, u, t: (p.__setitem__('pr', p['pr'] + V(-.10, .02, .0) * float(liscio(.16, .30, u) * (1 - liscio(.70, .86, u))) + V(0, 0, .11) * float(liscio(.03, .12, u) * (1 - liscio(.85, .975, u)))), giro(p, u, t)))
    # ---- carica: si raccoglie bassissimo con la lama dietro, balza radente con il braccio libero avanti come uno scudo, atterra e sale il fendente
    M['carica_leone'] = Registrata('carica_leone', .75, B('ual2', 'Sword_Regular_A', 'Sword_Regular_A_Rec'), [(0, .02), (.22, .150), (.52, .166), (.62, .185), (.72, .245), (.80, .30), (.95, .40), (1.1, .50), (1.75, 1.20)], arrivo=0,
        mie=dict(bac=[(0, (-.005, 0, -.115)), (.20, (-.03, .17, -.33)), (.29, (-.03, .14, -.35)), (.44, (0, -.16, -.17)), (.60, (0, -.20, -.15)), (.72, (0, -.16, -.27)), (.82, (0, -.20, -.36)), (1.05, (0, -.19, -.34))], ml=[(0, (.20, -.36, -.22)), (.22, (.06, -.44, -.14)), (.70, (.52, -.52, -.04)), (.80, (.68, .02, -.08)), (.90, (.56, .26, -.12)), (1.06, (.52, .06, -.42)), (1.25, (.40, -.16, -.44))], gol=[(0, (.65, .3, -.7)), (.3, (.7, .3, -.7)), (.6, (.7, .3, -.7)), (.8, (.5, .6, -.6))]),
        mondo=dict(lama=[(.10, None), (.24, (-.25, .93, .16)), (.60, (-.22, .95, .20)), (.70, None)], ml=[(.10, None), (.37, (.06, -.70, -.10)), (.48, (.08, -.70, -.12)), (.58, (.20, -.68, -.16)), (.67, (.50, -.54, -.18)), (.74, (.72, -.06, -.04)), (.84, (.64, .26, -.14)), (1.06, (.52, .12, -.44)), (1.25, (.40, -.14, -.42))]),
        piedi=dict(l=[PG['l'], Passo(.27, .46, .10, -.50, 2, .10, 1.), Passo(.54, .74, .25, .46, 34, .10, .8)], r=[PG['r'], Passo(.24, .52, -.12, .58, -12, .05, .9), Passo(.545, .75, -.14, -.52, -2, .14, .6)]), guardia=(1.0, 1.62),
        piu=[T(0, pet=(0, 0, 0), tes=(0, 0, 0), zl=0, zr=0), T(.22, pet=(16, 0, -12), tes=(-24, 6, 10)), T(.40, zl=0, zr=.02), T(.46, pet=(34, 0, -4), tes=(-32, 0, 10), zl=.13, zr=.14), T(.56, pet=(34, 0, -4), tes=(-32, 0, 10), zl=.13, zr=.14), T(.70, zl=0, zr=0), T(.74, pet=(8, 0, 0), tes=(-8, 0, -20)), T(.95, tes=(-4, -4, -46)), T(1.5, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.42, eventi=[(.31, 'passo'), (.62, 'scia_inizio'), (.72, 'colpo'), (.75, 'passo'), (.84, 'scia_fine')])
    # ---- fendente del sole: si torce tutto indietro con la lama alta, balza e la fa cadere davanti a sé con tutto il peso
    M['fendente_sole'] = Registrata('fendente_sole', 1.1, B('ual2', 'OverhandThrow'), [(0, .03), (.15, .15), (.28, .235), (.37, .272), (.43, .325), (.47, .375), (.53, .43), (.78, .66), (1.0, .95), (1.42, 1.25)], arrivo=.45,
        mie=dict(bac=[(0, (-.005, 0, -.115)), (.17, (-.03, .13, -.27)), (.27, (-.03, .08, -.30)), (.365, (-.02, -.26, .05)), (.41, (-.02, -.38, .03)), (.47, (-.02, -.56, -.27)), (.53, (-.02, -.60, -.36)), (.80, (-.02, -.60, -.35))]),
        mondo=dict(lama=[(0, (.20, -.74, .60)), (.14, (-.30, .10, .95)), (.27, (-.30, .80, .50)), (.37, (-.10, .94, .28)), (.415, (-.05, .55, .83)), (.445, (0, -.55, .84)), (.47, (.02, -.98, -.10)), (.53, (.04, -.95, -.30)), (.80, (.04, -.95, -.28)), (1.05, (.20, -.95, .10)), (1.42, (.20, -.74, .60))], md=[(.36, None), (.43, (-.16, -.20, .52)), (.47, (-.10, -.66, -.10)), (.52, (-.04, -.58, -.42)), (.80, (-.04, -.58, -.41)), (1.0, None)], gor=[(.36, None), (.43, (-.8, 0, -.4)), (.50, (-.7, .3, -.6)), (.80, (-.7, .3, -.6)), (1.0, None)]),
        piedi=dict(l=[PG['l'], Passo(.245, .455, .20, -.92, 8, .22, .8)], r=[PG['r'], Passo(.27, .485, -.24, -.02, -34, .16, 1.2)]), guardia=(.90, 1.38),
        piu=[T(0, pet=(0, 0, 0), tes=(0, 0, 0), tr=0), T(.27, pet=(-6, 0, 6), tes=(2, 0, 8)), T(.38, pet=(-10, 0, 0), tes=(0, 0, 0)), T(.47, pet=(-24, -14, -14), tes=(-14, -14, -8)), T(.53, pet=(-34, -26, -28), tes=(-24, -20, -12), tr=0), T(.80, pet=(-34, -26, -28), tes=(-26, -20, -12)), T(1.2, pet=(0, 0, 0), tes=(0, 0, 0))], coda=.42, eventi=SC(.40, [.47], .56))
    # ---- furia: si chiude in un pugno, pianta il piede, si spalanca e ruggisce verso il cielo, il petto trema
    def ruggito(p, u, t): q = float(liscio(.36, .44, u) * (1 - liscio(.66, .80, u))); p['pet'] = p['pet'] + V(1.3, .5, .9) * q * math.sin(t * 62); p['tes'] = p['tes'] + V(1.8, .6, 1.4) * q * math.sin(t * 62 + .8); p['ml'] = p['ml'] + V(0, .004, .007) * q * math.sin(t * 62 + 1.5); p['md'] = p['md'] + V(0, .004, .007) * q * math.sin(t * 62 + 1.1)
    m('furia', .90, [T(0, **GUARDIA), T(.23, bac=(0, .03, -.33), bacr=(24, 0, -14), pet=(46, 0, -30), tes=(34, 0, -6), md=(-.10, -.40, -.36), lama=(.62, -.60, -.45), ml=(.06, -.38, -.30), gor=(-1, .1, -.1), gol=(1, .1, -.1), pugno=1), T(.31, md=(-.44, -.46, -.22), lama=(-.05, -.96, .26)), T(.40, bac=(0, -.05, -.19), bacr=(-6, 0, 4), pet=(-24, 0, 6), tes=(-34, 0, 2), md=(-.74, .06, -.12), lama=(-.62, .10, .78), ml=(.76, .06, -.10), gor=(-.3, .8, -.8), gol=(.3, .8, -.8), sr=(6, -10), sl=(6, -10)),
        T(.70, bac=(0, -.05, -.21), bacr=(-5, 0, 4), pet=(-22, 0, 6), tes=(-32, 0, 2), md=(-.75, .07, -.15), lama=(-.64, .12, .76), ml=(.77, .07, -.13), sr=(6, -10), sl=(6, -10)), T(1.0, md=(-.46, -.34, -.18), lama=(-.30, -.42, .86), ml=(.50, -.26, -.14)), T(1.32, **con(GUARDIA, sr=(0, 0), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.17, .39, .30, -.34, 22, .20), Passo(.95, 1.22, *PG['l'], .05, .6)], r=[PG['r'], Passo(.03, .20, -.32, .16, -40, .03, .5), Passo(.82, 1.08, *PG['r'], .05, .6)]), coda=.38, eventi=[(.39, 'passo')], filo=0, extra=ruggito)
    # ---- colpo spaccaguardia: si raccoglie, entra di spalla sinistra con la lama nascosta dietro, e da sotto la lama sale e apre la guardia
    R = .55; TIENI = dict(gor=(-.6, .35, -.7), gol=(.65, .3, -.7))
    m('colpo_spaccaguardia', .70, [T(0, **GUARDIA), T(.075, md=(-.46, -.10, -.38), lama=(-.90, -.12, .36)), T(.15, bac=(-.02, .10, -.29), bacr=(20, 0, -46), pet=(30, 0, -74), tes=(8, 0, -8), md=(-.46, .34, -.46), lama=(-.30, .84, -.45), ml=(-.02, -.40, -.22), gor=(-.4, .8, -.3), gol=(.8, -.1, -.5), sl=(2, 8)),
        T(.29, bac=(.02, -.46, -.27), bacr=(20, 0, -52), pet=(28, 6, -84), tes=(6, 0, -14), md=(-.34, .52, -.42), lama=(-.28, .90, -.34), ml=(-.06, -.36, -.26), sl=(6, 14)), T(.36, bac=(.02, -.54, -.24), bacr=(12, 0, -26), pet=(18, 0, -44), md=(-.60, .12, -.50), lama=(-.55, .25, -.80)), T(.395, md=(-.50, -.46, -.36), lama=(-.45, -.80, -.40)),
        T(.43, bac=(.03, -.62, -.13), bacr=(2, 0, 6), pet=(-8, -6, 14), tes=(-2, 0, 0), md=(-.20, -.74, -.04), lama=(-.05, -.86, .50), ml=(.52, .02, -.42), gor=(-.7, .1, -.6), gol=(.5, .8, -.4), sl=(0, -4)), T(.50, bac=(.03, -.66, -.08), bacr=(-2, 0, 16), pet=(-16, -10, 32), tes=(-8, 0, 4), md=(.06, -.42, .44), lama=(.22, .34, .91), ml=(.60, .22, -.34), sr=(12, 0)),
        T(.66, bac=(.03, -.65, -.09), bacr=(-1, 0, 14), pet=(-14, -9, 28), tes=(-6, 0, 3), md=(.06, -.42, .42), lama=(.24, .36, .90), ml=(.60, .20, -.36)), T(.92, bac=(0, -.60, -.13), pet=(4, 0, -10), md=(-.20, -.44, .02), lama=(.10, -.40, .91), ml=(.40, -.24, -.30), sr=(0, 0)), T(1.42, **con(GUARDIA, bac=(-.005, -R, -.115)))],
        dict(l=[PG['l'], Passo(.13, .28, .16, -.98, 6, .09), Passo(1.0, 1.34, PG['l'][0], PG['l'][1] - R, PG['l'][2], .04, .5)], r=[PG['r'], Passo(.02, .15, -.24, .22, -58, .03, .3), Passo(.32, .52, -.24, -.20, -30, .05), Passo(.86, 1.2, PG['r'][0], PG['r'][1] - R, PG['r'][2], .04, .5)]), coda=.34, eventi=[(.28, 'passo'), *SC(.33, [.43], .53)], avanza=[(R, .12, .34)])
    # ---- urlo di guerra: inspira (petto al cielo, testa indietro, braccia raccolte dietro), poi butta tutto addosso ai nemici: testa avanti e braccia spalancate indietro
    def urla(p, u, t): q = float(liscio(.38, .44, u) * (1 - liscio(.62, .80, u))); p['pet'] = p['pet'] + V(1.2, .4, .8) * q * math.sin(t * 66); p['tes'] = p['tes'] + V(2.0, .5, 1.5) * q * math.sin(t * 66 + .8); p['ml'] = p['ml'] + V(0, .004, .008) * q * math.sin(t * 66 + 1.5); p['md'] = p['md'] + V(0, .004, .008) * q * math.sin(t * 66 + 1.1)
    m('urlo_guerra', .75, [T(0, **GUARDIA), T(.24, bac=(0, .06, -.09), bacr=(-8, 0, -4), pet=(-26, 0, -4), tes=(-40, 0, 0), md=(-.46, -.02, -.34), lama=(-.30, -.52, .80), ml=(.42, -.02, -.30), gor=(-.3, .95, -.2), gol=(.3, .95, -.2), sr=(12, -8), sl=(12, -8), pugno=1), T(.31, bac=(0, .02, -.14), pet=(-18, 0, -2), tes=(-32, 0, 0), md=(-.56, -.16, -.26), lama=(-.66, -.42, .62), ml=(.54, -.16, -.22)), T(.355, md=(-.70, .0, -.26), lama=(-.98, .0, .15)),
        T(.40, bac=(0, -.16, -.32), bacr=(22, 0, 0), pet=(40, 0, 0), tes=(-4, 0, 0), md=(-.74, .16, -.28), lama=(-.90, .40, -.14), ml=(.76, .16, -.24), gor=(-.3, .9, .1), gol=(.3, .9, .1), sr=(6, -12), sl=(6, -12)), T(.66, bac=(0, -.15, -.31), bacr=(21, 0, 0), pet=(37, 0, 0), tes=(-8, 0, 0), md=(-.75, .18, -.30), lama=(-.90, .42, -.10), ml=(.77, .18, -.27)),
        T(.92, bac=(0, -.04, -.18), pet=(20, 0, -14), md=(-.50, -.26, -.38), lama=(-.44, -.40, .30), ml=(.52, -.20, -.32)), T(1.36, **con(GUARDIA, sr=(0, 0), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.16, .39, .36, -.26, 30, .16), Passo(.95, 1.26, *PG['l'], .04, .6)], r=[PG['r'], Passo(.0, .17, -.40, .10, -40, .05, .5), Passo(.82, 1.1, *PG['r'], .04, .6)]), coda=.32, eventi=[(.39, 'passo'), (.40, 'colpo')], filo=0, extra=urla)
    # ---- pestone sismico: alza il ginocchio destro fino al petto caricando la lama in alto, poi tutto il peso cade nel piede; il busto si schiaccia e risale
    m('pestone_sismico', .88, [T(0, **GUARDIA), T(.12, bac=(.02, .06, -.22), bacr=(14, 0, -20), pet=(20, 0, -30), tes=(10, 0, 0), md=(-.50, -.24, -.40), lama=(-.52, -.60, .44), ml=(.40, -.32, -.42)),
        T(.32, bac=(.10, -.02, .0), bacr=(-10, 6, 6), pet=(-16, 8, 12), tes=(4, 0, 0), md=(-.60, .05, .28), lama=(-.52, .44, .73), ml=(.62, -.10, .26), gor=(-.9, .3, .1), gol=(.9, .3, .1), sr=(12, 0), sl=(12, 0), pugno=1), T(.375, bac=(.08, -.10, -.03), pet=(-8, 6, 10), md=(-.62, -.10, .22), lama=(-.68, .28, .66), gor=(-.8, .4, .1), ml=(.62, -.20, .20)),
        T(.455, bac=(-.03, -.34, -.38), bacr=(24, 0, 8), pet=(44, 0, 10), tes=(20, 0, 0), md=(-.60, -.16, -.52), lama=(-.86, -.20, -.02), ml=(.56, -.20, -.54), gor=(-.8, .3, .2), gol=(.8, .3, .2), sr=(-4, 0), sl=(-4, 0)), T(.50, bac=(-.03, -.35, -.42), pet=(50, 0, 10), tes=(26, 0, 0), md=(-.58, -.16, -.58), lama=(-.88, -.16, .06), ml=(.54, -.20, -.60)),
        T(.66, bac=(-.03, -.34, -.38), bacr=(22, 0, 6), pet=(42, 0, 8), tes=(8, 0, 0), md=(-.58, -.18, -.54), lama=(-.86, -.22, .10), ml=(.54, -.22, -.56)), T(.95, bac=(-.02, -.16, -.20), pet=(18, 0, -16), tes=(6, 0, 0), md=(-.46, -.32, -.38), lama=(-.44, -.56, .50), ml=(.40, -.30, -.36)), T(1.36, **con(GUARDIA, sr=(0, 0), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.0, .13, .18, .06, 12, .04, .5), Passo(.90, 1.18, *PG['l'], .05, .6)], r=[PG['r'], Passo(.12, .45, -.26, -.62, -18, .62, .3), Passo(.80, 1.14, *PG['r'], .08, .6)]), coda=.34, eventi=[(.45, 'passo'), (.455, 'colpo')], filo=0)
    # ---- lama ardente: porta la lama davanti al viso, la mano sinistra scorre sul piatto dall'elsa alla punta, poi la fa cantare nell'aria
    L0, L1 = V(-.34, -.42, .02), norm(V(.93, -.10, .34))
    def piatto(p, u, t):
        q = float(liscio(.18, .30, u) * (1 - liscio(.50, .59, u))); k = float(liscio(.26, .50, u))
        if q > 0: R_ = eul(p['pet']); g = p['md'] @ R_.T; l = norm(p['lama'] @ R_.T); m_ = g + l * (.14 + .48 * k) + V(0, -.075, -.045); p['ml'] = p['ml'] * (1 - q) + (m_ @ R_) * q
    m('lama_ardente', .90, [T(0, **GUARDIA), T(.24, bac=(-.02, .06, -.13), bacr=(2, 0, -20), pet=(2, 0, -14), tes=(6, 6, 6), md=L0, lama=L1, ml=(-.10, -.52, .06), gor=(-1, .2, -.3), gol=(.9, .1, -.5), pugno=.12), T(.50, tes=(6, 2, -10)), T(.57, bac=(-.02, .07, -.15), pet=(3, 0, -8), md=L0 + V(-.02, 0, .01), lama=L1, ml=(.40, -.55, .22), pugno=.12),
        T(.665, bac=(-.03, .08, -.20), bacr=(8, 0, -36), pet=(10, 0, -56), tes=(4, 0, -4), md=(-.62, .02, .16), lama=(-.50, .50, .70), ml=(.36, -.50, .02), gor=(-.7, .5, -.2), pugno=.6), T(.73, md=(-.68, -.42, .06), lama=(-.86, -.40, .30)), T(.78, bac=(.03, -.08, -.24), bacr=(12, 0, 6), pet=(20, 4, 24), tes=(6, 0, 0), md=(-.14, -.72, -.14), lama=(-.05, -.99, -.08), ml=(.62, .06, -.22), gol=(.5, .8, -.4)),
        T(.86, bac=(.03, -.09, -.25), bacr=(12, 0, 16), pet=(22, 6, 46), tes=(6, 0, 4), md=(.14, -.54, -.40), lama=(.62, -.68, -.38), ml=(.58, .22, -.30), gor=(-.7, .1, -.7)), T(1.0, md=(.13, -.52, -.42), lama=(.64, -.64, -.40), pet=(20, 5, 42)), T(1.42, **GUARDIA)],
        dict(l=[PG['l'], Passo(.64, .77, .22, -.46, 6, .06, .8), Passo(1.10, 1.38, *PG['l'], .03, .5)], r=[PG['r']]), coda=.38, eventi=[(.77, 'passo'), *SC(.69, [.78], .88)], filo=.7, extra=piatto)
    # ---- pelle di bronzo: chiude gli avambracci incrociati davanti al viso, trema di tensione, poi strappa i pugni ai fianchi e il petto si apre come uno scudo
    def tende(p, u, t): q = float(liscio(.16, .26, u) * (1 - liscio(.40, .45, u))) * .8 + float(liscio(.50, .55, u) * (1 - liscio(.72, .86, u))); p['pet'] = p['pet'] + V(.7, .3, .5) * q * math.sin(t * 70); p['md'] = p['md'] + V(.003, .003, .006) * q * math.sin(t * 70 + 1); p['ml'] = p['ml'] + V(-.003, .003, .006) * q * math.sin(t * 70 + 1.4)
    m('pelle_bronzo', .90, [T(0, **GUARDIA), T(.22, bac=(0, .03, -.20), bacr=(14, 0, 0), pet=(24, 0, 0), tes=(22, 0, 0), md=(.12, -.44, -.02), lama=(.34, -.36, .87), ml=(-.10, -.36, -.06), gor=(-.7, 0, -.7), gol=(.7, 0, -.7), pugno=1), T(.375, bac=(0, .04, -.26), bacr=(17, 0, 0), pet=(30, 0, 0), tes=(28, 0, 0), md=(.13, -.42, .0), lama=(.36, -.34, .87), ml=(-.11, -.34, -.04), sr=(8, 6), sl=(8, 6)),
        T(.455, md=(-.30, -.36, -.22), lama=(-.20, -.74, .64), ml=(.30, -.34, -.22), gor=(-.8, .4, -.4), gol=(.8, .4, -.4)), T(.525, bac=(0, -.02, -.34), bacr=(2, 0, 0), pet=(-9, 0, 0), tes=(-7, 0, 0), md=(-.42, -.06, -.46), lama=(-.50, -.80, .33), ml=(.42, -.05, -.46), gor=(-.5, .85, .1), gol=(.5, .85, .1), sr=(-4, -10), sl=(-4, -10)), T(.74, bac=(0, -.02, -.33), pet=(-8, 0, 0), tes=(-6, 0, 0), md=(-.42, -.05, -.46), lama=(-.50, -.80, .33), ml=(.42, -.04, -.46)), T(1.32, **con(GUARDIA, sr=(0, 0), sl=(0, 0)))],
        dict(l=[PG['l'], Passo(.03, .20, .20, -.06, 14, .07, .7), Passo(.42, .515, .40, -.06, 34, .05, .3), Passo(.90, 1.20, *PG['l'], .06, .6)], r=[PG['r'], Passo(.05, .23, -.20, -.02, -14, .05, .7), Passo(.425, .52, -.40, -.02, -34, .05, .3), Passo(.78, 1.10, *PG['r'], .06, .6)]), coda=.34, eventi=[(.515, 'passo'), (.52, 'colpo')], filo=0, extra=tende)
    # ---- spirito indomito: cade su un ginocchio, pianta la sciabola e china il capo; poi si tira su tutto d'un fiato con la lama verso il cielo
    m('spirito_indomito', .90, [T(0, **GUARDIA), T(.07, md=(-.18, -.48, -.22), lama=(.66, -.66, .38), gor=(-.6, .8, .2)), T(.13, bac=(-.02, .08, -.20), pet=(14, 0, -10), md=(-.14, -.50, -.10), lama=(.92, -.38, .06), ml=(.30, -.14, -.34), gor=(-.6, .8, .3)), T(.205, md=(-.08, -.50, .0), lama=(.76, -.26, -.60)), T(.28, bac=(-.02, .10, -.46), bacr=(10, 0, -6), pet=(26, 0, -4), tes=(30, 0, 0), md=(-.02, -.42, .02), lama=(.0, -.02, -1), ml=(.07, -.38, .10), gor=(-.6, .8, .3), gol=(.8, .6, .2), due=0, pugno=.8), T(.46, bac=(-.02, .10, -.49), bacr=(12, 0, -6), pet=(32, 0, -4), tes=(44, 0, 0), md=(-.02, -.42, .03), lama=(.0, -.02, -1), ml=(.07, -.38, .11)),
        T(.50, bac=(-.02, .08, -.44), pet=(28, 0, -6), md=(-.08, -.50, .14), lama=(.62, -.28, -.74), ml=(.18, -.30, -.04), gol=(.9, .4, -.2), gor=(-1, .1, .2)), T(.56, bac=(-.02, .0, -.30), pet=(16, 0, -8), tes=(8, 0, 0), md=(-.16, -.46, .30), lama=(.93, -.32, -.05), ml=(.40, -.10, -.34), gor=(-1, .1, .2)), T(.61, md=(-.16, -.38, .44), lama=(.74, -.28, .62)), T(.68, bac=(0, -.10, -.06), bacr=(-4, 0, 4), pet=(-12, 0, 4), tes=(-22, 0, 2), md=(-.26, -.20, .54), lama=(.10, .16, .98), ml=(.52, .02, -.42), gor=(-.8, .4, -.3), gol=(.5, .85, -.1), sr=(14, 0)), T(.84, bac=(0, -.10, -.05), pet=(-13, 0, 4), md=(-.26, -.18, .56), lama=(-.12, .10, .98), ml=(.54, .04, -.42)), T(1.05, md=(-.34, -.36, .16), lama=(-.36, .06, .92), gor=(-.85, .3, -.1)), T(1.36, **con(GUARDIA, sr=(0, 0)))],
        dict(l=[PG['l'], Passo(.04, .24, .16, -.32, 6, .06)], r=[PG['r'], Passo(.02, .22, -.17, .52, -8, .03, .4), Passo(.52, .68, -.24, .16, -40, .07), Passo(1.0, 1.28, *PG['r'], .03, .5)]) , coda=.40, eventi=[(.24, 'passo'), (.68, 'colpo')], filo=0, extra=lambda p, u, t: p.__setitem__('pra', (p['pra'][0] + 30 * float(liscio(.12, .26, u) * (1 - liscio(.52, .62, u))), p['pra'][1])))
    # ---- affondo ruggente: due balzi, due tagli larghi incrociati: dall'alto a destra, poi di rovescio dal basso a sinistra
    m('affondo_ruggente', 1.0, [T(0, **GUARDIA), T(.15, bac=(-.02, .10, -.26), bacr=(14, 0, -44), pet=(20, 0, -72), tes=(10, 0, -4), md=(-.60, .28, .08), lama=(-.42, .82, .38), ml=(.14, -.60, -.10), gor=(-.6, .7, -.2), gol=(.8, .2, -.5)), T(.25, bac=(0, -.04, -.10), bacr=(10, 0, -20), pet=(8, 0, -48), md=(-.66, .06, .24), lama=(-.50, .62, .60), ml=(.40, -.50, -.10)),
        T(.31, md=(-.62, -.44, .10), lama=(-.76, -.58, .30)), T(.35, bac=(.02, -.10, -.27), bacr=(18, 0, 16), pet=(28, 0, 30), tes=(8, 0, 0), md=(-.10, -.72, -.22), lama=(.10, -.96, -.26), ml=(.58, .10, -.22)), T(.40, bac=(.02, -.10, -.31), bacr=(18, 0, 26), pet=(30, 0, 54), tes=(8, 0, 6), md=(.30, -.50, -.42), lama=(.80, -.45, -.40), ml=(.52, .32, -.26), gor=(-.6, .1, -.8), gol=(.4, .9, -.2)), T(.50, bac=(.0, -.04, -.28), bacr=(18, 0, 28), pet=(28, 0, 60), md=(.38, -.40, -.44), lama=(.88, -.12, -.46), ml=(.50, .34, -.28)),
        T(.60, bac=(0, -.06, -.09), bacr=(8, 0, 10), pet=(10, 0, 40), md=(.34, -.46, -.36), lama=(.86, -.30, -.40)), T(.66, md=(.10, -.68, -.18), lama=(.46, -.88, -.10)), T(.70, bac=(0, -.10, -.22), bacr=(8, 0, -14), pet=(0, 0, -16), tes=(-2, 0, 0), md=(-.42, -.66, .06), lama=(-.52, -.80, .30), ml=(.60, .12, -.30), gor=(-.6, .1, -.8)), T(.76, bac=(0, -.10, -.24), bacr=(6, 0, -28), pet=(-6, 0, -50), tes=(-4, 0, -6), md=(-.70, -.10, .28), lama=(-.74, .22, .64), ml=(.44, -.44, -.20), gor=(-.6, .6, -.5), sr=(8, 0)), T(.90, bac=(0, -.09, -.23), pet=(-5, 0, -50), md=(-.70, -.06, .28), lama=(-.74, .30, .60), ml=(.42, -.44, -.22)), T(1.46, **con(GUARDIA, sr=(0, 0)))],
        dict(l=[PG['l'], Passo(.13, .19, .22, -.34, 8, .02, .3), Passo(.24, .43, .20, -1.22, 40, .16), Passo(.47, .69, .18, -3.46, 4, .22), Passo(1.10, 1.36, PG['l'][0], PG['l'][1] - 3, PG['l'][2], .04, .5)], r=[PG['r'], Passo(.13, .345, -.16, -2.06, -6, .24), Passo(.53, .76, -.24, -2.70, -40, .16), Passo(.95, 1.25, PG['r'][0], PG['r'][1] - 3, PG['r'][2], .04, .5)]), coda=.42, eventi=[*SC(.27, [.35], .43), *SC(.60, [.70], .79), (.34, 'passo'), (.69, 'passo')], filo=.6, avanza=[(1.6, .12, .36), (1.4, .47, .71)], insieme=True)
    # ---- saluto: pugno sul palmo davanti al petto con la lama dritta verso il cielo, poi si inchina
    SA = dict(md=(-.05, -.40, -.17), lama=(.06, -.20, .98), ml=(.07, -.38, -.15), pugno=.35, gor=(-.8, .1, -.7), gol=(.8, .1, -.7))
    m('saluto', 1.6, [T(0, **FERMO), T(.12, md=(-.32, -.36, -.42), lama=(-.12, -.80, .50)), T(.24, bac=(-.01, 0, -.03), bacr=(0, 0, 2), pet=(-4, 0, 0), tes=(-2, 0, 0), **SA), T(.46, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(36, 0, 0), **SA), T(.62, bac=(-.01, .07, -.045), bacr=(16, 0, 1), pet=(30, 0, 0), tes=(34, 0, 0), **SA), T(.80, bac=(-.01, .01, -.035), bacr=(1, 0, 3), pet=(-2, 0, 0), tes=(1, 0, -1), **SA), T(.90, md=(-.32, -.36, -.42), lama=(-.12, -.80, .50)), T(1, **FERMO)], P2(PF['l'], PF['r']), filo=0, fps=30)
    return list(M.values())
BOZZA = FERMO
