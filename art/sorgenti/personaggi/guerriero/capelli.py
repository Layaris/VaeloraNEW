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
        w = larg * np.interp(t, [0, .15, .32, .55, .76, .90, 1], [radice, .95, 1, .80, .50, .22, .012]); h = w * costa; xs = np.array([-1, -.05, 1.0]); prof = np.array([-.45, 1, -.45])
        if chiusa: xs = np.r_[xs, 0, -1]; prof = np.r_[prof, -.9, -.45]
        k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5; m = len(xs)
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(m): V_.append(P[i] + B[i] * xs[j] * w[i] / 2 + Nn[i] * h[i] * prof[j]); U_.append((k + xs[j] * hw * (-1 if sp else 1), t[i])); e = norm(B[i] * xs[j] * .95 + Nn[i] * (prof[j] + .75)); N_.append(norm(e * .7 + R0[i] * .55))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * m
        for i in range(n - 1):
            for j in range(m - 1): a = off + i * m + j; F_.append((a, a + 1, a + m + 1, a + m))
        off += n * m
    def ciocca(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, n=7, tipo=None, curva=2.0, fondo=.80, quota=1.0, **k):
        """Nasce sotto la massa in p0, scorre sulla sagoma lungo 'flusso' per L metri, in punta si stacca di 'alza' e piega verso 'gancio'."""
        d = norm(np.asarray(p0, float) - O); p = O + d * massa(d[None])[0]; g = norm(np.asarray(flusso, float)); g = norm(g - d * (g @ d)); P = []
        for i in range(n):
            t = i / (n - 1); d = norm(p - O); r = massa(d[None])[0]; P.append(giu_(O + d * (r * np.interp(t, [0, .22, .7, 1], [fondo, .945, .975, .975]) + alza * t ** curva) * quota + np.asarray(gancio, float) * t ** 2.4)); g = g + np.asarray(piega, float) / n; g = norm(g - d * (g @ d)); p = O + d * r + g * L / (n - 1)
        posa(np.array(P), larg, int(u(0, TIPI)) if tipo is None else tipo, osso, **k)
    j = lambda a: u(-a, a)
    def ciuffo(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, quante=3, apre=.32, **k):
        """Un ciuffo: una ciocca guida lunga e due o tre più strette che nascono ai lati e le si stringono intorno, con punte a quote diverse. Da lontano si legge il ciuffo, da vicino le ciocche."""
        p0, g = np.asarray(p0, float), norm(np.asarray(flusso, float)); d = norm(p0 - O); lat = norm(np.cross(d, g)); ga = np.asarray(gancio, float); pi_ = np.asarray(piega, float); L = L * u(1.22, 1.45); al = alza * u(.7, 1.4)
        for i in range(quante - 1):
            s = (-1, 1, -.35)[i] * u(.8, 1.2); a = -s * apre * u(.3, .8) + j(.03); q = g * math.cos(a) + lat * math.sin(a); ciocca(p0 + lat * s * larg * .40 + g * u(-.010, .006), q, L * u(.62, .92), larg * u(.42, .58), al * u(.35, 1.1), ga * u(.4, 1.1) + lat * s * u(-.002, .005), pi_, osso, **k)
        ciocca(p0, g, L * 1.12, larg * u(.55, .70), al * 1.15 + .003, ga * 1.25, pi_, osso, **k)
    # la rosa: sulla tavola tutto nasce da un punto sopra la fronte, un po' a sinistra di chi porta i capelli, e scorre indietro
    ROSA = V(.030, -.150, 1.852)
    def flusso(p, giu=1.0):
        d = norm(p - O); g = p - ROSA; g = norm(g - d * (g @ d)); w = liscio(-.03, .045, p[1]) * liscio(1.885, 1.815, p[2]) * giu; q = V(0, .05, -1); q = norm(q - d * (q @ d)); return norm(g * (1 - w * .85) + q * w)
    def sulla(phi, z):      # punto della sagoma a quell'angolo e a quella quota
        a, b = .02, 2.9
        for _ in range(22): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * massa(d[None])[0])[2] > z else (a, m)
        return O + d * massa(d[None])[0]
    def una(phi, z, L, larg, alza, storta=.22, gancio=(0, 0, 0), osso=None, **k):
        p = sulla(phi, z); d = norm(p - O); g = flusso(p); lat = np.cross(d, g); g = norm(g + lat * j(storta)); ciocca(p, g, L, larg, alza, np.asarray(gancio, float) + V(j(.003), j(.003), j(.002)), lat * j(.9), osso, **k)
    # nuca corta e aderente, poi il dietro che cade liscio: ogni fila copre la radice di quella sotto, tre misure mescolate
    for z, n, L, lg, al, q in ((1.712, 11, .046, .020, .001, .95), (1.735, 11, .062, .024, .002, .97), (1.765, 11, .080, .027, .004, .985), (1.795, 10, .095, .030, .008, 1.0), (1.825, 10, .100, .032, .012, 1.01)):
        a0 = 1.95 if z < 1.75 else 1.70
        for i in range(n): m = (1, .62, .40)[(i * 2 + int(z * 1000)) % 3]; una(a0 + (2 * math.pi - 2 * a0) * (i + .5) / n + j(.08), z + j(.008), L * u(.85, 1.25), lg * (.55 + .6 * m), al * u(.4, 1.6), .16, osso='capelli_nuca' if z < 1.75 else None, quota=q * u(.985, 1.015))
    # fianchi: scorrono indietro e un po' in giù, le punte si staccano come aculei
    for s in (-1, 1):
        for z, n, L, lg, al in ((1.790, 6, .046, .017, .004), (1.804, 8, .062, .020, .010), (1.824, 9, .078, .023, .014), (1.848, 9, .086, .025, .018)):
            for i in range(n): m = (1, .55, .75, .38)[i % 4]; una(s * (.98 + (1.95 - .98) * (i + .5) / n + j(.07)), z + j(.007), L * u(.85, 1.3), lg * (.5 + .6 * m), al * u(.55, 1.45), .30, (s * .006, -.004, .004 + .5 * (z - 1.80)), 'capelli_alto' if z > 1.84 else None, curva=2.6, quota=u(.985, 1.02))
    # sommità: pinne grosse che corrono indietro e poi si alzano con la punta che torna in avanti, come nella tavola di profilo
    for y0, xs, L, lg, al in ((.040, (-.050, -.012, .030), .076, .030, .016), (.008, (-.064, -.030, .006, .044), .084, .030, .022), (-.030, (-.070, -.034, .004, .040, .070), .094, .032, .038), (-.066, (-.060, -.022, .016, .052), .096, .033, .044), (-.100, (-.072, -.038, -.002, .034, .066), .098, .033, .046), (-.130, (-.050, -.014, .020, .054), .094, .030, .040)):
        for x0 in xs:
            p = O + norm(V(x0 + j(.006), y0 + j(.008), 1.90) - O) * .1; d = norm(p - O); p = O + d * massa(d[None])[0]; g = flusso(p, .4); lat = np.cross(d, g); k_ = u(.75, 1.25)
            ciocca(p, norm(g + lat * j(.25)), L * k_, lg * u(.8, 1.1), al * k_, (x0 * .10 + .004, -.020 * k_, .004), lat * j(1.3), 'capelli_alto', n=9, curva=2.2, costa=.42, chiusa=True)
            for q in (-1, 1): ciocca(p + lat * q * lg * .35, norm(g + lat * (q * .22 + j(.15))), L * u(.65, 1.1), lg * u(.35, .55), al * u(.35, .9), (x0 * .16 + q * .003, -.010, .002), lat * j(.8), 'capelli_alto', curva=2.5, quota=u(.98, 1.01))
    # dalla rosa partono a ventaglio le ciocche grosse che fanno il volume sopra la fronte: strette alla radice, piene a metà
    for gr, L, lg, al in ((-116, .105, .026, .006), (-101, .120, .030, .008), (-84, .125, .030, .012), (-66, .135, .034, .018), (-47, .135, .037, .026), (-28, .130, .037, .032), (-10, .122, .036, .034), (9, .115, .035, .034), (28, .108, .034, .032), (48, .100, .032, .026), (70, .092, .028, .018), (92, .080, .024, .010)):
        a = math.radians(gr); p = ROSA + V(math.sin(a) * .005, 0, math.cos(a) * .004 - .010); d = norm(p - O); p = O + d * massa(d[None])[0]; g = V(math.sin(a), .25, math.cos(a)); g = norm(g - d * (g @ d)); lat = np.cross(d, g)
        for q, k_, b in ((-.42, .55, .86), (.42, .50, .94), (0, 1, 1)): ciocca(p + lat * q * lg * .4, norm(g + lat * (q * .30 + j(.06))), L * b * u(.92, 1.1), lg * k_, al * b * u(.8, 1.2), (math.sin(a) * .008, -.008, .004), lat * j(.6), 'capelli_alto', n=9, curva=2.2, costa=.36, quota=1.0 + .012 * k_, fondo=.93, radice=.12)
    # fili sparsi: sottili, lunghi, ognuno per conto suo
    for i in range(34): phi = (1.0 + 4.28 * (i + .5) / 34) + j(.1); una(phi, u(1.79, 1.885), u(.070, .115), u(.007, .012), u(.012, .034), .5, (j(.006), j(.006), u(0, .008)), None, curva=2.3, quota=1.01)
    # basette aderenti davanti alle orecchie
    for s in (-1, 1):
        for y0, z0, L, lg in ((-.124, 1.800, .058, .011), (-.115, 1.802, .074, .012), (-.104, 1.800, .086, .012), (-.094, 1.798, .080, .011), (-.086, 1.795, .066, .010)): ciocca((s * .09, y0, z0), (j(.1), .08 + j(.08), -1), L, lg, -.002, (0, 0, 0), (0, .05, 0), None, 7, costa=.2, fondo=.95)
    # frangia: nasce lungo tutta l'attaccatura, a tre strati; tre ciuffi arrivano alle sopracciglia, gli altri si fermano prima. Misure in pixel del ritaglio del volto (posizioni, non pittura)
    def davanti(X, Y, al):
        x, z = (X - 540) / 3307, volto.ZO - (Y - 544) / 3307; y = -.10
        for _ in range(8): d = norm(V(x, y, z) - O); p = O + d * massa(d[None])[0]; y += (p[1] - y) * .8 if abs(p[2] - z) < .03 else -.01
        ss = giu_(V(x, y, z)); o = raggio(ts, V(ss[0], 0, ss[2]), (0, -1, 0), maxd=.3) or .1; k = liscio(300, 520, Y); return V(ss[0], (1 - k) * ss[1] + k * max(ss[1], -o - .014) - al, ss[2])
    #     radice, mezzo, punta (punti letti sulla tavola di confronto da 750 pixel), larghezza, quota, compagne sottili. L'ordine conta: le ultime stanno sopra
    t_ = lambda p: (540 + (p[0] - 379) * 1.262, 544 + (p[1] - 387) * 1.262)
    FR = [((436, 150), (255, 175), (118, 352), .030, .004, 1), ((432, 158), (285, 200), (158, 318), .028, .007, 1), ((478, 152), (585, 205), (612, 345), .026, .004, 1), ((474, 158), (560, 225), (566, 436), .025, .006, 1), ((440, 162), (300, 222), (204, 402), .029, .009, 1), ((470, 162), (522, 220), (532, 338), .018, .009, 1),
        ((446, 166), (338, 235), (243, 380), .026, .012, 1), ((466, 168), (484, 235), (468, 328), .010, .010, 0), ((452, 168), (372, 235), (300, 336), .025, .014, 1), ((458, 170), (428, 245), (368, 356), .025, .016, 1), ((452, 128), (440, 205), (402, 318), .020, .019, 0), ((438, 132), (396, 190), (330, 292), .018, .018, 0), ((468, 130), (500, 200), (506, 300), .017, .018, 0)]
    FR = [(t_(a), t_(b), t_(c_), l_, q_, n_) for a, b, c_, l_, q_, n_ in FR]
    def frangia(r_, m_, p_, larg, al):
        A, M, B = davanti(r_[0], r_[1], -.006), davanti(*m_, al), davanti(*p_, al * .4); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; posa(A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2, larg, int(u(0, TIPI)), 'capelli_ciuffo', costa=.20, radice=.45)
    for (r_, m_, p_, la, al, n) in FR:
        for i in range(n): s = 1 if i else -1; frangia((r_[0] + s * 18, r_[1] + j(14)), (m_[0] + s * u(20, 34), m_[1] + j(12)), (p_[0] + s * u(16, 40), r_[1] + (p_[1] - r_[1]) * u(.72, .95)), la * u(.40, .55), al - .0025 + j(.001))
        frangia(r_, m_, p_, la, al)
    g = np.array(U_) * V(.24, .12); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
