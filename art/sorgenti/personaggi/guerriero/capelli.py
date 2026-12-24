"""Capelli del Guerriero: massa nera a ciocche larghe e appuntite, disposte a strati. Sotto una cuffia scura che chiude tutto,
sopra ciocche a costola (due falde) che partono dalla corona: in alto si alzano e vanno in avanti, sui lati corrono indietro, dietro cadono verso la nuca, davanti la frangia disegnata una a una."""
import math
import numpy as np
from geo import *
import volto
def attaccatura(phi):   # altezza della linea dei capelli per angolo: 0 = fronte, pi = nuca (misure prima della scala della testa)
    return np.interp(np.abs(phi), [0, .45, .8, 1.02, 1.18, 1.32, 1.5, 1.75, 2.1, 2.6, 3.15], [1.822, 1.818, 1.804, 1.780, 1.745, 1.745, 1.772, 1.748, 1.692, 1.660, 1.655])
def campo(x, y, z):
    phi = np.arctan2(x, -(y + .035)); return np.clip((z - attaccatura(phi) + .003 * np.sin(phi * 23) + .002 * np.sin(phi * 57)) / .014 + .5, 0, 1)
_s = lambda *a: volto.scala(np.array([a]), np.ones(1), V(0, -.0488, 1.7010))[0]
OSSA = {'capelli_ciuffo': (_s(.0, -.150, 1.845), _s(.012, -.190, 1.775)), 'capelli_alto': (_s(0, -.05, 1.86), _s(0, -.045, 1.945)), 'capelli_nuca': (_s(0, .055, 1.72), _s(0, .075, 1.64))}
TIPI = 5
# Sagoma della massa di capelli misurata sulla tavola (quota -> mezza larghezza, davanti, dietro), misure prima della scala della testa
QZ = [1.640, 1.678, 1.716, 1.754, 1.784, 1.818, 1.848, 1.878, 1.896, 1.910]
AX = [.062, .069, .079, .092, .101, .104, .096, .076, .052, .004]
YD = [-.150, -.160, -.168, -.173, -.175, -.173, -.166, -.146, -.124, -.052]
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
    return np.interp(np.abs(phi), [0, .55, .80, 1.0, 1.25, 1.42, 1.55, 1.85, 2.02, 2.3, 3.15], [1.822, 1.806, 1.764, 1.744, 1.748, 1.765, 1.765, 1.752, 1.700, 1.655, 1.646])
def crea(c, pz):
    """Taglio corto e folto: cresta di ciocche grosse pettinate indietro che si alzano in punta, fianchi che corrono indietro, nuca a file lunghe, frangia e basette."""
    rs = np.random.RandomState(23); u = rs.uniform; ph0 = c.testa0; giu_ = lambda P: ph0 + (np.asarray(P, float) - ph0) * volto.SCALA + volto.ALZA; ts = c.t; O = V(0, YC, ZC); cen = giu_(O)
    def th_orlo(phi):
        a, b = .3, 2.75
        for _ in range(20): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * massa(d[None])[0])[2] > orlo(phi) else (a, m)
        return a
    # massa di fondo: un guscio unico sotto le ciocche, con l'orlo ritagliato a fili
    np_, nt = 40, 15; PH = np.linspace(-math.pi, math.pi, np_ + 1); TM = np.array([th_orlo(p) for p in PH]); F_ = np.linspace(.02, 1, nt); TH = F_[:, None] * TM[None]; D = verso(np.broadcast_to(PH, TH.shape), TH); R = massa(D) * .93; q = giu_(O + D * R[..., None])
    for i in range(nt):
        for j in range(np_ + 1):
            r = raggio(ts, cen, D[i, j], maxd=.3); m = np.linalg.norm(q[i, j] - cen); f = F_[i]; a = abs(PH[j])
            if r is not None: k = r + .004 + (m - r - .004) * (1 - liscio(.62, 1.0, f) * (.75 if a < 1.25 else .85)); q[i, j] = cen + D[i, j] * max(k if m > r else r + .005, r + .0035)
    q[:, -1] = q[:, 0]; me = griglia('massa', q, 'massa', dens=1.5, angolo=180, alfa=True, doppia=True); orienta(me, q.reshape(-1, 3) - cen)
    me.pesi = {'head': np.ones(len(me.v))}; pz.append(me)
    V_, F_, U_, N_, W_ = [], [], [], [], {k: [] for k in ('head', *OSSA)}; off = 0
    def posa(P, larg, tipo, osso, costa=.30, chiusa=False, gira=0.0, radice=.62):
        """Ciocca scolpita: foglia bombata con la punta fine; chiusa = piena anche sotto (la cresta si vede da tutti i lati)."""
        nonlocal off
        n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R0 = norm(P - cen); B = norm(np.cross(T, R0)); B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:]); Nn = norm(np.cross(B, T)); B = norm(B * math.cos(gira) + Nn * math.sin(gira)); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) * math.cos(gira) < 0, -Nn, Nn)
        w = larg * np.interp(t, [0, .18, .40, .62, .80, .92, 1], [radice, .92, 1, .92, .62, .30, .015]); h = w * costa; xs = np.array([-1, -.05, 1.0]); prof = np.array([-.45, 1, -.45])
        if chiusa: xs = np.r_[xs, 0, -1]; prof = np.r_[prof, -.9, -.45]
        k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5; m = len(xs)
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(m): V_.append(P[i] + B[i] * xs[j] * w[i] / 2 + Nn[i] * h[i] * prof[j]); U_.append((k + xs[j] * hw * (-1 if sp else 1), t[i])); e = norm(B[i] * xs[j] * .95 + Nn[i] * (prof[j] + .75)); N_.append(norm(e * .8 + R0[i] * .35))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * m
        for i in range(n - 1):
            for j in range(m - 1): a = off + i * m + j; F_.append((a, a + 1, a + m + 1, a + m))
        off += n * m
    def ciocca(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, n=7, tipo=None, curva=2.0, fondo=.80, **k):
        """Nasce sotto la massa in p0, scorre sulla sagoma lungo 'flusso' per L metri, in punta si stacca di 'alza' e piega verso 'gancio'."""
        d = norm(np.asarray(p0, float) - O); p = O + d * massa(d[None])[0]; g = norm(np.asarray(flusso, float)); g = norm(g - d * (g @ d)); P = []
        for i in range(n):
            t = i / (n - 1); d = norm(p - O); r = massa(d[None])[0]; P.append(giu_(O + d * (r * np.interp(t, [0, .22, .7, 1], [fondo, .945, .975, .975]) + alza * t ** curva) + np.asarray(gancio, float) * t ** 2.4)); g = g + np.asarray(piega, float) / n; g = norm(g - d * (g @ d)); p = O + d * r + g * L / (n - 1)
        posa(np.array(P), larg, int(u(0, TIPI)) if tipo is None else tipo, osso, **k)
    j = lambda a: u(-a, a)
    def ciuffo(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, quante=3, apre=.32, **k):
        """Un ciuffo: una ciocca guida lunga e due o tre più strette che nascono ai lati e le si stringono intorno, con punte a quote diverse. Da lontano si legge il ciuffo, da vicino le ciocche."""
        p0, g = np.asarray(p0, float), norm(np.asarray(flusso, float)); d = norm(p0 - O); lat = norm(np.cross(d, g)); ga = np.asarray(gancio, float); pi_ = np.asarray(piega, float); L = L * u(1.22, 1.45); al = alza * u(.7, 1.4)
        for i in range(quante - 1):
            s = (-1, 1, -.35)[i] * u(.8, 1.2); a = -s * apre * u(.3, .8) + j(.03); q = g * math.cos(a) + lat * math.sin(a); ciocca(p0 + lat * s * larg * .40 + g * u(-.010, .006), q, L * u(.62, .92), larg * u(.42, .58), al * u(.35, 1.1), ga * u(.4, 1.1) + lat * s * u(-.002, .005), pi_, osso, **k)
        ciocca(p0, g, L * 1.12, larg * u(.55, .70), al * 1.15 + .003, ga * 1.25, pi_, osso, **k)
    # nuca e dietro, dal basso verso l'alto: ogni fila copre la radice di quella sotto
    for z0, n, a0, L, lg, al, ap in ((1.722, 9, 1.80, .060, .032, .003, .30), (1.752, 9, 1.72, .074, .036, .006, .26), (1.790, 8, 1.66, .092, .046, .011, .24), (1.832, 8, 1.60, .100, .050, .015, .34), (1.866, 7, 1.50, .100, .050, .015, .42)):
        for i in range(n):
            phi = a0 + (2 * math.pi - 2 * a0) * (i + .5) / n + j(.09); s = 1 if phi < math.pi else -1; la = abs(phi - math.pi); d = verso(phi, 1.2); ciuffo(V(d[0] * .10, YC + d[1] * .13, z0 + j(.008)), (s * ap * (.3 + la) + j(.12), .35 * la, -1), L, lg, al, (s * .006 * la, .004, .005 * (z0 > 1.8)), (s * .25 * la, 0, 0), 'capelli_nuca' if z0 < 1.76 else None)
    # fianchi: corrono indietro dalla tempia, punte in fuori
    for s in (-1, 1):
        for z0, y0s, dz, L, lg, al in ((1.782, (-.122, -.088), -.10, .052, .028, .005), (1.800, (-.134, -.104, -.070, -.034), -.12, .074, .036, .011), (1.826, (-.142, -.112, -.076, -.038, -.002), -.02, .082, .040, .016), (1.856, (-.128, -.094, -.056, -.014), .10, .082, .042, .015)):
            for y0 in y0s: ciuffo((s * .10, y0 + j(.008), z0 + j(.006)), (s * .10, 1, dz + j(.09)), L, lg, al, (s * .009, .004, .007 * (z0 > 1.8)), (0, 0, -.15 + j(.3)), 'capelli_alto' if z0 > 1.85 else None)
    # cresta: file che partono da riga e vertice, pettinate indietro e un po' verso un lato; le punte si alzano poco e in modo diverso
    for y0, xs, L, lg, su in ((.050, (-.040, .000, .040), .080, .046, .004), (.015, (-.062, -.024, .014, .054), .084, .048, .008), (-.022, (-.056, -.016, .024, .062), .086, .050, .013), (-.060, (-.070, -.032, .006, .044), .086, .050, .017), (-.094, (-.058, -.018, .022, .060), .086, .048, .015), (-.122, (-.066, -.030, .010, .046), .090, .048, .014), (-.146, (-.050, -.014, .022), .088, .046, .013), (-.176, (-.062, -.028, .008, .044), .092, .044, .010), (-.206, (-.046, -.014, .016, .046), .096, .040, .008)):
        for x0 in xs: x0 = x0 + j(.006); dx = (x0 - .030) * 9 + j(.10); ciuffo((x0, y0 + j(.010), 1.90), (dx, .95, 0), L, lg, .006, (dx * .012 - .003, -.002, su), (dx * .4, 0, 0), 'capelli_alto', curva=2.2, chiusa=y0 < -.07)
    # basette aderenti davanti alle orecchie
    for s in (-1, 1):
        for y0, z0, L, lg in ((-.124, 1.800, .058, .011), (-.115, 1.802, .074, .012), (-.104, 1.800, .086, .012), (-.094, 1.798, .080, .011), (-.086, 1.795, .066, .010)): ciocca((s * .09, y0, z0), (j(.1), .08 + j(.08), -1), L, lg, -.002, (0, 0, 0), (0, .05, 0), None, 7, costa=.2, fondo=.95)
    # frangia: nasce lungo tutta l'attaccatura, a tre strati; tre ciuffi arrivano alle sopracciglia, gli altri si fermano prima. Misure in pixel del ritaglio del volto (posizioni, non pittura)
    def davanti(X, Y, al):
        x, z = (X - 540) / 3307, volto.ZO - (Y - 544) / 3307; y = -.10
        for _ in range(8): d = norm(V(x, y, z) - O); p = O + d * massa(d[None])[0]; y += (p[1] - y) * .8 if abs(p[2] - z) < .03 else -.01
        ss = giu_(V(x, y, z)); o = raggio(ts, V(ss[0], 0, ss[2]), (0, -1, 0), maxd=.3) or .1; k = liscio(300, 520, Y); return V(ss[0], (1 - k) * ss[1] + k * max(ss[1], -o - .014) - al, ss[2])
    #     radice, mezzo, punta, larghezza, quota, compagne sottili. L'ordine conta: le ultime stanno sopra
    FR = [((585, 175), (370, 240), (222, 440), .026, .004, 2), ((715, 170), (860, 250), (915, 430), .024, .004, 2), ((600, 205), (415, 270), (290, 590), .025, .005, 2), ((700, 205), (810, 285), (838, 600), .022, .005, 1), ((612, 160), (455, 270), (352, 490), .025, .008, 2), ((690, 165), (775, 275), (792, 450), .021, .007, 1),
        ((640, 215), (690, 300), (700, 455), .013, .004, 0), ((622, 200), (520, 310), (440, 480), .023, .010, 1), ((668, 185), (725, 270), (742, 405), .018, .009, 0), ((650, 215), (612, 340), (560, 480), .018, .009, 1), ((636, 175), (570, 310), (512, 535), .024, .013, 1)]
    def frangia(r_, m_, p_, larg, al):
        A, M, B = davanti(r_[0], r_[1], -.006), davanti(*m_, al), davanti(*p_, al * .4); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; posa(A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2, larg, int(u(0, TIPI)), 'capelli_ciuffo', costa=.17, radice=.35)
    for (r_, m_, p_, la, al, n) in FR:
        for i in range(n): s = 1 if i else -1; frangia((r_[0] + s * 18, r_[1] + j(14)), (m_[0] + s * u(20, 34), m_[1] + j(12)), (p_[0] + s * u(26, 48), r_[1] + (p_[1] - r_[1]) * u(.66, .92)), la * u(.40, .55), al - .0025 + j(.001))
        frangia(r_, m_, p_, la, al)
    g = np.array(U_) * V(.24, .12); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
