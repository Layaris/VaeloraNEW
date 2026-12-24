"""Capelli del Guerriero: massa nera a ciocche larghe e appuntite, disposte a strati. Sotto una cuffia scura che chiude tutto,
sopra ciocche a costola (due falde) che partono dalla corona: in alto si alzano e vanno in avanti, sui lati corrono indietro, dietro cadono verso la nuca, davanti la frangia disegnata una a una."""
import math
import numpy as np
from geo import *
import volto, foto
def attaccatura(phi):   # altezza della linea dei capelli per angolo: 0 = fronte, pi = nuca (misure prima della scala della testa)
    return np.interp(np.abs(phi), [0, .45, .8, 1.02, 1.18, 1.32, 1.5, 1.75, 2.1, 2.6, 3.15], [1.812, 1.815, 1.806, 1.782, 1.745, 1.745, 1.772, 1.748, 1.692, 1.660, 1.655])
def campo(x, y, z):
    phi = np.arctan2(x, -(y + .035)); return np.clip((z - attaccatura(phi) + .003 * np.sin(phi * 23) + .002 * np.sin(phi * 57)) / .014 + .5, 0, 1)
_s = lambda *a: volto.scala(np.array([a]), np.ones(1), V(0, -.0488, 1.7010))[0]
OSSA = {'capelli_ciuffo': (_s(.0, -.150, 1.845), _s(.012, -.190, 1.775)), 'capelli_alto': (_s(0, -.05, 1.86), _s(0, -.045, 1.945)), 'capelli_nuca': (_s(0, .055, 1.72), _s(0, .075, 1.64))}
TIPI = 5
# Sagoma della massa di capelli misurata sulla tavola (quota -> mezza larghezza, davanti, dietro), misure prima della scala della testa
QZ = [1.640, 1.678, 1.716, 1.754, 1.784, 1.818, 1.848, 1.878, 1.896, 1.910]
AX = [.062, .069, .079, .092, .101, .104, .096, .076, .052, .004]
YD = [-.150, -.160, -.172, -.182, -.187, -.185, -.176, -.152, -.128, -.052]
YR = [.058, .066, .077, .090, .094, .089, .072, .044, .014, -.040]
YC, ZC = -.047, 1.772
def dentro_massa(P):
    """< 1 dentro la massa, 1 sulla sagoma."""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.interp(z, QZ, AX); d, r = np.interp(z, QZ, YD), np.interp(z, QZ, YR); b = np.where(y < YC, YC - d, r - YC); f = ((np.abs(x) / a) ** 2.2 + (np.abs(y - YC) / np.maximum(b, 1e-3)) ** 2.2) ** (1 / 2.2); return np.where(z > QZ[-1], 9, f)
def massa(D):
    """Distanza dal centro alla sagoma lungo le direzioni D (.., 3)."""
    a, b = np.full(D.shape[:-1], .02), np.full(D.shape[:-1], .26); O = V(0, YC, ZC)
    for _ in range(22): m = (a + b) / 2; k = dentro_massa(O + D * m[..., None]) < 1; a, b = np.where(k, m, a), np.where(k, b, m)
    return a
def verso(phi, th): return np.stack(np.broadcast_arrays(np.sin(th) * np.sin(phi), -np.sin(th) * np.cos(phi), np.cos(th)), -1)
def orlo(phi):          # fin dove scende la massa, per angolo (0 = fronte): sotto decide il ritaglio dipinto
    return np.interp(np.abs(phi), [0, .55, .80, 1.0, 1.25, 1.42, 1.55, 1.85, 2.02, 2.3, 3.15], [1.742, 1.728, 1.700, 1.692, 1.702, 1.752, 1.765, 1.752, 1.700, 1.655, 1.646])
# punto della tavola per ogni vista (pixel del ritaglio)
def su_volto(P): return 108 + P[..., 0] * volto.KV, 108.8 + (volto.ZO - P[..., 2]) * volto.KV
def su_profilo(P): return 42 + (90 + (.088 - P[..., 1]) * 2218) / 7, 80 - (P[..., 2] - volto.ZO) * volto.KP
def su_retro(P): return 116 + (382 - P[..., 0] * 2656) / 7.7, 5 + (640 - (P[..., 2] - 1.701) * 2656) / 7.7
def crea(c, pz):
    rs = np.random.RandomState(23); u = rs.uniform; ph0 = c.testa0; giu_ = lambda P: ph0 + (np.asarray(P, float) - ph0) * volto.SCALA + volto.ALZA; ts = c.t; O = V(0, YC, ZC); cen = giu_(O)
    def th_orlo(phi):
        a, b = .3, 2.75
        for _ in range(20): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * massa(d[None])[0])[2] > orlo(phi) else (a, m)
        return a
    # massa: un guscio unico sulla sagoma, con la pittura dei capelli proiettata e l'orlo ritagliato a ciocche
    np_, nt = 56, 24; PH = np.linspace(-math.pi, math.pi, np_ + 1); TM = np.array([th_orlo(p) for p in PH]); F_ = np.linspace(.02, 1, nt); TH = F_[:, None] * TM[None]; D = verso(np.broadcast_to(PH, TH.shape), TH); R = massa(D) * .93; q = giu_(O + D * R[..., None])
    for i in range(nt):
        for j in range(np_ + 1):
            r = raggio(ts, cen, D[i, j], maxd=.3); m = np.linalg.norm(q[i, j] - cen); f = F_[i]; a = abs(PH[j]); fr = liscio(1.0, .5, a)
            if r is not None:
                k = r + .004 + (m - r - .004) * (1 - liscio(.70, 1.0, f) * (.55 if a < 1.25 else .75)); q[i, j] = cen + D[i, j] * max(k if m > r else r + .005, r + .004)
    q[:, -1] = q[:, 0]; me = griglia('massa', q, 'massa', dens=2.0, angolo=180, alfa=True, doppia=True); orienta(me, q.reshape(-1, 3) - cen); P = volto.disfa(me.v, ph0); N = norm(me.v - cen); foto.segna(me, 'volto', *su_volto(P), np.clip(-N[:, 1], 0, 1)); foto.segna(me, 'profilo', *su_profilo(P), np.abs(N[:, 0]) * .95); foto.segna(me, 'retro', *su_retro(P), np.clip(N[:, 1], 0, 1) * 1.05)
    me.pesi = {'head': np.ones(len(me.v))}; pz.append(me)
    # ciocche vere sopra la massa: seguono la sagoma e si staccano in punta, come gli artigli dipinti
    V_, F_, U_, N_, W_ = [], [], [], [], {k: [] for k in ('head', *OSSA)}; off = 0
    def posa(P, larg, tipo, osso, costa=.22, punta=.04, gira=0.0):
        nonlocal off
        n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R0 = norm(P - cen); B = norm(np.cross(T, R0)); Nn = norm(np.cross(B, T)); B = norm(B * math.cos(gira) + Nn * math.sin(gira)); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn)
        w = larg * np.interp(t, [0, .2, .45, .7, .88, 1], [.95, 1, .88, .60, .30, punta]); h = w * costa; L = [P - B * (w / 2)[:, None] - Nn * (h * .55)[:, None], P + Nn * (h * .45)[:, None], P + B * (w / 2)[:, None] - Nn * (h * .55)[:, None]]; k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(3): V_.append(L[j][i]); U_.append((k + (j - 1) * hw * (-1 if sp else 1), t[i])); N_.append(norm(Nn[i] * .35 + R0[i] * .8 + B[i] * (j - 1) * .40))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * 3
        for i in range(n - 1):
            for j in range(2): a = off + i * 3 + j; F_.append((a, a + 1, a + 4, a + 3))
        off += n * 3
        if osso == 'capelli_alto':      # gli artigli in alto si vedono anche da dietro: seconda faccia con la sua luce
            for i in range(n):
                for j in (0, 2): V_.append(L[j][i]); U_.append((k + (j - 1) * hw, t[i])); N_.append(norm(-Nn[i] * .5 + V(0, -.25, .75)))
                ww = min(1., t[i] * 1.05) ** 1.4
                for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * 2
            for i in range(n - 1): a = off + i * 2; F_.append((a + 1, a, a + 2, a + 3))
            off += n * 2
    def ciocca(phi, f, flusso, L, larg, alza, piega=(0, 0, 0), osso=None, n=7, gira=None, tipo=None, su=0.0, curva=2.2):
        """Dalla direzione (phi, frazione di discesa) scorre sulla sagoma lungo 'flusso' per L metri e in punta sale di 'alza'."""
        th = float(np.interp(phi if phi <= math.pi else phi - 2 * math.pi, PH, TM)) * f; d = verso(phi, th); p = O + d * massa(d[None])[0]; g = norm(np.asarray(flusso, float)); P = []
        for i in range(n):
            t = i / (n - 1); d = norm(p - O); r = massa(d[None])[0]; P.append(giu_(O + d * (r * .955 + alza * t ** curva) + V(0, 0, su * t ** curva))); g = g + np.asarray(piega, float) / n; g = norm(g - d * (g @ d) * .85); p = O + d * r + g * L / (n - 1)
        posa(np.array(P), larg, int(u(0, TIPI)) if tipo is None else tipo, osso, gira=u(-.3, .3) if gira is None else gira)
    # lati e dietro: file corte che scendono, punte in fuori
    for giro, (f, n, L, lg, al) in enumerate(((.92, 15, .040, .022, .004), (.80, 18, .052, .025, .011), (.67, 18, .056, .027, .016), (.54, 17, .058, .028, .019), (.41, 14, .058, .029, .021))):
        for i in range(n):
            phi = .95 + (i + .5 * (giro % 2) + u(-.3, .3)) / n * (2 * math.pi - 1.90); a = min(phi, 2 * math.pi - phi); s = 1 if phi < math.pi else -1; lato = math.exp(-((a - 1.35) / .60) ** 2)
            if giro < 1 and 1.25 < a < 2.05: continue
            ciocca(phi, f, V(s * .35 * lato + u(-.25, .25), .75 * lato, -1 + .35 * lato + (.25 if giro > 2 else 0)), L * u(.75, 1.25), lg * u(.75, 1.2), al * u(.5, 1.35), V(0, .2 * lato, u(-.2, .7)), 'capelli_nuca' if a > 2.0 and f > .7 else None)
    # sopra: ciocche che nascono lungo tutta la testa, scorrono via dalla riga e solo in punta si alzano; ogni fila copre la radice della successiva
    for giro, (f, n, L, lg, al) in enumerate(((.60, 9, .058, .032, .012), (.47, 13, .062, .034, .015), (.34, 13, .062, .036, .017), (.21, 10, .060, .038, .018), (.08, 6, .056, .040, .016))):
        for i in range(n):
            phi = (i + .5 * (giro % 2) + u(-.3, .3)) / n * 2 * math.pi; a = abs((phi + math.pi) % (2 * math.pi) - math.pi); s = 1 if phi < math.pi else -1
            if giro == 0 and a > 1.15 or giro == 1 and a > 1.9: continue
            av = liscio(1.5, .5, a); ciocca(phi, f, V(s * (.75 - .25 * av) + u(-.25, .25) - .20 * av, .45 * av + .75 * (1 - av) + u(-.25, .25), .75 * av + .25), L * u(.85, 1.25), lg * u(.85, 1.15), al * u(.6, 1.3), V(u(-.3, .3), -.4 * av + u(-.3, .2), .5), 'capelli_alto', su=u(.012, .034) * (1 - .35 * (giro == 0)), curva=2.4)
    # basette aderenti davanti alle orecchie
    for s in (-1, 1):
        for a, f, L, lg in ((.90, .64, .060, .017), (1.02, .67, .076, .018), (1.14, .69, .070, .018)): ciocca(s * a, f, V(0, -.12, -1), L, lg, -.004, V(0, .1, 0), None, 8, gira=0)
    # fili sottili che rompono il profilo
    for i in range(26):
        phi = u(.75, 2 * math.pi - .75); a = min(phi, 2 * math.pi - phi); s = 1 if phi < math.pi else -1; f = u(.12, .85); ciocca(phi, f, V(s * .3, .5 * (a < 2), -.8 + 1.3 * (f < .4)), u(.040, .062), u(.007, .011), u(.018, .030), V(0, 0, u(0, .8)), 'capelli_alto' if f < .35 else None, 6, tipo=0)
    # frangia: poche ciocche in rilievo sopra quella dipinta, dal ciuffo alle punte. Misure dal ritaglio del volto (ingrandimento 5x)
    def davanti(X, Y, al):
        x, z = (X - 540) / 3307, volto.ZO - (Y - 544) / 3307; y = -.10
        for _ in range(8): d = norm(V(x, y, z) - O); p = O + d * massa(d[None])[0]; y += (p[1] - y) * .8 if abs(p[2] - z) < .03 else -.01
        ss = giu_(V(x, y, z)); o = raggio(ts, V(ss[0], 0, ss[2]), (0, -1, 0), maxd=.3) or .1; k = liscio(300, 520, Y); return V(ss[0], (1 - k) * ss[1] + k * max(ss[1], -o - .014) - al, ss[2])
    FR = [((600, 215), (400, 300), (318, 600), .026, 0, .003), ((612, 215), (430, 320), (352, 478), .030, 1, .004), ((620, 215), (490, 320), (430, 482), .030, 0, .005), ((640, 220), (585, 330), (520, 520), .028, 1, .005), ((652, 220), (640, 310), (590, 440), .022, 0, .003),
        ((655, 215), (715, 310), (735, 480), .028, 1, .004), ((660, 210), (765, 300), (790, 560), .026, 0, .003), ((596, 205), (350, 270), (262, 520), .028, 2, .004), ((664, 205), (800, 270), (828, 500), .026, 2, .004)]
    for (r_, m_, p_, lg, tp, al) in FR:
        A, M, B = davanti(*r_, 0), davanti(*m_, al), davanti(*p_, al * .5); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; P = A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2; posa(P, lg, tp, 'capelli_ciuffo', costa=.22, punta=.06)
    g = np.array(U_) * V(.30, .15); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
