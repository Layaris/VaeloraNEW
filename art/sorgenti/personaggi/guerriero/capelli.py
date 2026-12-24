"""Capelli del Guerriero: massa nera a ciocche larghe e appuntite, disposte a strati. Sotto una cuffia scura che chiude tutto,
sopra ciocche a costola (due falde) che partono dalla corona: in alto si alzano e vanno in avanti, sui lati corrono indietro, dietro cadono verso la nuca, davanti la frangia disegnata una a una."""
import math
import numpy as np
from geo import *
import volto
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
    return np.interp(np.abs(phi), [0, .55, .80, 1.0, 1.25, 1.42, 1.55, 1.85, 2.02, 2.3, 3.15], [1.790, 1.780, 1.752, 1.742, 1.748, 1.765, 1.765, 1.752, 1.700, 1.655, 1.646])
def crea(c, pz):
    """Taglio corto e folto: cresta di ciocche grosse pettinate indietro che si alzano in punta, fianchi che corrono indietro, nuca a file lunghe, frangia e basette."""
    rs = np.random.RandomState(23); u = rs.uniform; ph0 = c.testa0; giu_ = lambda P: ph0 + (np.asarray(P, float) - ph0) * volto.SCALA + volto.ALZA; ts = c.t; O = V(0, YC, ZC); cen = giu_(O)
    def th_orlo(phi):
        a, b = .3, 2.75
        for _ in range(20): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * massa(d[None])[0])[2] > orlo(phi) else (a, m)
        return a
    # massa di fondo: un guscio unico sotto le ciocche, con l'orlo ritagliato a fili
    np_, nt = 40, 15; PH = np.linspace(-math.pi, math.pi, np_ + 1); TM = np.array([th_orlo(p) for p in PH]); F_ = np.linspace(.02, 1, nt); TH = F_[:, None] * TM[None]; D = verso(np.broadcast_to(PH, TH.shape), TH); R = massa(D) * .87; q = giu_(O + D * R[..., None])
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
        w = larg * np.interp(t, [0, .18, .40, .62, .80, .92, 1], [radice, .94, 1, .76, .43, .19, .02]); h = w * costa; xs = np.array([-1, -.55, 0, .55, 1.0]); prof = np.array([-.35, .55, 1, .55, -.35])
        if chiusa: xs = np.r_[xs, .5, -.5, -1]; prof = np.r_[prof, -1.0, -1.0, -.35]
        k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5; m = len(xs)
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(m): V_.append(P[i] + B[i] * xs[j] * w[i] / 2 + Nn[i] * h[i] * prof[j]); U_.append((k + xs[j] * hw * (-1 if sp else 1), t[i])); e = norm(B[i] * xs[j] * .75 + Nn[i] * (prof[j] + .15)); N_.append(norm(e * .75 + R0[i] * .45))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * m
        for i in range(n - 1):
            for j in range(m - 1): a = off + i * m + j; F_.append((a, a + 1, a + m + 1, a + m))
        off += n * m
    def ciocca(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, n=7, tipo=None, curva=2.0, fondo=.80, **k):
        """Nasce sotto la massa in p0, scorre sulla sagoma lungo 'flusso' per L metri, in punta si stacca di 'alza' e piega verso 'gancio'."""
        d = norm(np.asarray(p0, float) - O); p = O + d * massa(d[None])[0]; g = norm(np.asarray(flusso, float)); g = norm(g - d * (g @ d)); P = []
        for i in range(n):
            t = i / (n - 1); d = norm(p - O); r = massa(d[None])[0]; P.append(giu_(O + d * (r * np.interp(t, [0, .22, .7, 1], [fondo, .95, .985, .985]) + alza * t ** curva) + np.asarray(gancio, float) * t ** 2.4)); g = g + np.asarray(piega, float) / n; g = norm(g - d * (g @ d)); p = O + d * r + g * L / (n - 1)
        posa(np.array(P), larg, int(u(0, TIPI)) if tipo is None else tipo, osso, **k)
    j = lambda a: u(-a, a)
    # nuca e dietro, dal basso verso l'alto: ogni fila copre la radice di quella sotto
    for z0, n, a0, L, lg, al, ap in ((1.735, 10, 1.80, .072, .032, .004, .32), (1.785, 11, 1.70, .092, .038, .008, .22), (1.838, 9, 1.75, .100, .042, .013, .30), (1.868, 8, 1.55, .096, .042, .013, .36)):
        for i in range(n):
            phi = a0 + (2 * math.pi - 2 * a0) * (i + .5) / n + j(.07); s = 1 if phi < math.pi else -1; la = abs(phi - math.pi); d = verso(phi, 1.2); p = V(d[0] * .10, YC + d[1] * .13, z0 + j(.006)); ciocca(p, (s * ap * (.4 + la) + j(.18), .35 * la, -1), L * u(.86, 1.14), lg * u(.85, 1.15), al * u(.6, 1.4), (s * .006 * la + j(.004), .004, .004 * u(0, 1)), (s * .25 * la, 0, 0), 'capelli_nuca' if z0 < 1.75 else None, 7)
    # fianchi: corrono indietro dalla tempia, punte in fuori
    for s in (-1, 1):
        for z0, y0s, dz, L, lg, al in ((1.772, (-.118, -.090), -.42, .066, .025, .005), (1.795, (-.134, -.110, -.084, -.056, -.026), -.26, .080, .028, .011), (1.826, (-.142, -.118, -.092, -.064, -.034, -.004), -.06, .086, .031, .015), (1.856, (-.130, -.104, -.074, -.042, -.010), .06, .084, .034, .015)):
            for y0 in y0s: ciocca((s * .10, y0 + j(.006), z0 + j(.005)), (s * .10, 1, dz + j(.12)), L * u(.88, 1.15), lg * u(.85, 1.15), al * u(.6, 1.35), (s * .010 * u(.4, 1.3), .004, .010 * u(-.2, 1) * (z0 > 1.8)), (0, 0, -.15 + j(.25)), 'capelli_alto' if z0 > 1.85 else None, 7)
    # cresta: ciocche grosse che partono dalla riga e vanno indietro, la punta sale come una pinna; dietro si abbassano verso la corona
    for y0, xs, L, lg, su in ((.050, (-.045, -.012, .022, .052), .080, .040, .004), (.018, (-.062, -.030, .004, .036, .066), .080, .040, .009), (-.016, (-.056, -.020, .016, .052), .080, .042, .015), (-.050, (-.070, -.036, .000, .034, .068), .078, .042, .023), (-.084, (-.056, -.018, .020, .056), .080, .042, .030), (-.114, (-.066, -.034, .000, .034, .064), .078, .042, .033), (-.136, (-.050, -.018, .014, .046), .078, .040, .030), (-.152, (-.034, -.004, .026, .052), .076, .038, .030)):
        for x0 in xs: x0 = x0 + j(.004); dx = x0 * 6 + j(.12); ciocca((x0, y0 + j(.006), 1.90), (dx, .95, 0), L * u(.9, 1.12), lg * u(.72, 1.02), .008, (dx * .020 + j(.008), -.004, su * u(.6, 1.5)), (dx * .5, 0, 0), 'capelli_alto', 7, curva=2.2, chiusa=y0 < -.03, costa=.28, fondo=.80)
    # ciocchette sottili che rompono il profilo, con lo stesso verso
    for i in range(22):
        phi = u(.85, 2 * math.pi - .85); a = min(phi, 2 * math.pi - phi); s = 1 if phi < math.pi else -1; z0 = u(1.76, 1.87); d = verso(phi, 1.2); die = liscio(1.8, 2.5, a); ciocca((d[0] * .10, YC + d[1] * .13, z0), (s * .2, (1 - die) * 1 + .2, -die - .15), u(.055, .080), u(.010, .015), u(.012, .024), (s * .006, .004, .008 * (1 - die)), osso=None, n=6, costa=.25)
    # basette aderenti davanti alle orecchie
    for s in (-1, 1):
        for y0, z0, L, lg in ((-.122, 1.800, .066, .020), (-.105, 1.800, .088, .022), (-.088, 1.795, .080, .018)): ciocca((s * .09, y0, z0), (0, .10, -1), L, lg, -.002, (0, 0, 0), (0, .05, 0), None, 8, costa=.18, fondo=.95)
    # frangia: dalla riga, sopra la fronte, fino alle sopracciglia. Misure prese dal ritaglio del volto (posizioni, non pittura)
    def davanti(X, Y, al):
        x, z = (X - 540) / 3307, volto.ZO - (Y - 544) / 3307; y = -.10
        for _ in range(8): d = norm(V(x, y, z) - O); p = O + d * massa(d[None])[0]; y += (p[1] - y) * .8 if abs(p[2] - z) < .03 else -.01
        ss = giu_(V(x, y, z)); o = raggio(ts, V(ss[0], 0, ss[2]), (0, -1, 0), maxd=.3) or .1; k = liscio(300, 520, Y); return V(ss[0], (1 - k) * ss[1] + k * max(ss[1], -o - .014) - al, ss[2])
    FR = [((596, 190), (330, 250), (238, 500), .034, 2, .002), ((664, 190), (815, 265), (850, 500), .032, 2, .002), ((600, 200), (390, 290), (306, 600), .034, 0, .004), ((612, 200), (425, 315), (356, 500), .036, 1, .005), ((622, 200), (490, 315), (436, 500), .036, 0, .006), ((640, 205), (585, 325), (528, 530), .034, 1, .006), ((652, 205), (640, 305), (600, 450), .028, 0, .004),
        ((660, 200), (775, 295), (800, 585), .032, 0, .004), ((655, 200), (720, 305), (742, 490), .034, 1, .006)]
    for (r_, m_, p_, lg, tp, al) in FR:
        A, M, B = davanti(r_[0], r_[1] - 60, .010), davanti(*m_, al), davanti(*p_, al * .5); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; P = A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2; posa(P, lg, tp, 'capelli_ciuffo', costa=.24, radice=.55)
    g = np.array(U_) * V(.30, .15); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
