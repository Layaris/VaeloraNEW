"""Capelli del Guerriero: massa nera a ciocche larghe e appuntite, disposte a strati. Sotto una cuffia scura che chiude tutto,
sopra ciocche a costola (due falde) che partono dalla corona: in alto si alzano e vanno in avanti, sui lati corrono indietro, dietro cadono verso la nuca, davanti la frangia disegnata una a una."""
import math
import numpy as np
from geo import *
import volto
def attaccatura(phi):   # altezza della linea dei capelli per angolo: 0 = fronte, pi = nuca (misure prima della scala della testa)
    return np.interp(np.abs(phi), [0, .45, .8, 1.02, 1.18, 1.32, 1.5, 1.68, 1.90, 2.3, 3.15], [1.822, 1.818, 1.800, 1.772, 1.738, 1.738, 1.780, 1.770, 1.722, 1.694, 1.690])
def campo(x, y, z):
    phi = np.arctan2(x, -(y + .035)); return np.clip((z - attaccatura(phi) + .003 * np.sin(phi * 23) + .0035 * np.sin(phi * 61 + z * 90) + .004 * np.sin(phi * 143 + z * 160) + .003 * np.sin(phi * 263 - z * 120)) / .024 + .5, 0, 1) ** 1.3      # sfuma in due dita e mezzo: con il bordo corto la nuca finiva a denti di sega (quattordicesimo giro)
_s = lambda *a: volto.scala(np.array([a]), np.ones(1), V(0, -.0488, 1.7010))[0]
OSSA = {'capelli_ciuffo': (_s(.0, -.150, 1.845), _s(.012, -.190, 1.775)), 'capelli_alto': (_s(0, -.05, 1.86), _s(0, -.045, 1.945)), 'capelli_nuca': (_s(0, .055, 1.72), _s(0, .075, 1.64))}
TIPI = 6; STRETTE = .96      # quanto è larga una ciocca: più strette sembrano capelli, più larghe foglie
# Sagoma della massa di capelli misurata sulla tavola (quota -> mezza larghezza, davanti, dietro), misure prima della scala della testa
QZ = [1.640, 1.678, 1.716, 1.754, 1.784, 1.818, 1.848, 1.878, 1.896, 1.910]
AX = [.062, .069, .079, .091, .098, .100, .093, .073, .050, .004]
YD = [-.150, -.160, -.168, -.173, -.175, -.173, -.166, -.146, -.124, -.052]
YR = [.030, .032, .038, .047, .057, .066, .064, .046, .018, -.040]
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
    return np.interp(np.abs(phi), [0, .55, .80, 1.0, 1.25, 1.42, 1.55, 1.70, 1.86, 2.1, 3.15], [1.822, 1.806, 1.764, 1.740, 1.740, 1.772, 1.780, 1.768, 1.716, 1.676, 1.672])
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
        w = larg * STRETTE * np.interp(t, [0, .15, .32, .55, .76, .90, 1], [radice, .95, 1, .86, .55, .26, .02]); h = w * costa * .62; xs = np.array([-1, -.05, 1.0]); prof = np.array([-.45, 1, -.45])
        if chiusa: xs = np.r_[xs, 0, -1]; prof = np.r_[prof, -.9, -.45]
        k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5; m = len(xs)
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(m): V_.append(P[i] + B[i] * xs[j] * w[i] / 2 + Nn[i] * h[i] * prof[j]); U_.append((k + xs[j] * hw * (-1 if sp else 1), t[i])); e = norm(B[i] * xs[j] * .80 + Nn[i] * (prof[j] + .85)); N_.append(norm(e * .42 + R0[i] * .88))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * m
        for i in range(n - 1):
            for j in range(m - 1): a = off + i * m + j; F_.append((a, a + 1, a + m + 1, a + m))
        off += n * m
    def ciocca(p0, flusso, L, larg, alza, gancio=(0, 0, 0), piega=(0, 0, 0), osso=None, n=7, tipo=None, curva=2.0, fondo=.80, quota=1.0, **k):
        """Nasce sotto la massa in p0, scorre sulla sagoma lungo 'flusso' per L metri, in punta si stacca di 'alza' e piega verso 'gancio'."""
        d = norm(np.asarray(p0, float) - O); p = O + d * massa(d[None])[0]; g = norm(np.asarray(flusso, float)); g = norm(g - d * (g @ d)); P = []
        for i in range(n):
            t = i / (n - 1); d = norm(p - O); r = massa(d[None])[0]; P.append(giu_(O + d * (r * np.interp(t, [0, .22, .7, 1], [fondo, .945, .975, .975]) + alza * t ** curva) * quota + np.asarray(gancio, float) * t ** 2.4)); g = g + np.asarray(piega, float) / n; g = norm(g - d * (g @ d)); p = O + d * r + g * L / (n - 1)
        posa(np.array(P), larg, (5 if rs.rand() < .45 else int(u(0, TIPI))) if tipo is None else tipo, osso, **k)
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
        d = norm(p - O); g = p - ROSA; g = norm(g - d * (g @ d)); w = liscio(-.03, .045, p[1]) * liscio(1.885, 1.815, p[2]) * giu; q = V(.60 * math.tanh((p[0] - .012) / .03) * liscio(1.79, 1.83, p[2]) - .50 * math.tanh(p[0] / .04) * liscio(1.765, 1.735, p[2]), .05, -1); q = norm(q - d * (q @ d)); return norm(g * (1 - w * .85) + q * w)
    def sulla(phi, z):      # punto della sagoma a quell'angolo e a quella quota
        a, b = .02, 2.9
        for _ in range(22): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * massa(d[None])[0])[2] > z else (a, m)
        return O + d * massa(d[None])[0]
    def una(phi, z, L, larg, alza, storta=.22, gancio=(0, 0, 0), osso=None, **k):
        if abs((phi + math.pi) % (2 * math.pi) - math.pi) > 1.4: L = min(L, (z - 1.672) * 1.02)      # nessuna punta scende sotto l'attaccatura della nuca
        p = sulla(phi, z); d = norm(p - O); g = flusso(p); lat = np.cross(d, g); g = norm(g + lat * j(storta)); ciocca(p, g, L, larg, alza, np.asarray(gancio, float) + V(j(.003), j(.003), j(.002)), lat * j(.5), osso, **k)
    # nuca corta e aderente, poi il dietro che cade liscio: ogni fila copre la radice di quella sotto, tre misure mescolate
    for z, n, L, lg, al, q in ((1.720, 12, .038, .017, .004, .97), (1.745, 12, .060, .021, .006, .98), (1.780, 11, .086, .026, .010, .99), (1.815, 11, .108, .031, .013, 1.0), (1.850, 10, .140, .036, .014, 1.01), (1.880, 8, .140, .036, .016, 1.01)):
        a0 = 1.88 if z < 1.75 else 1.80 if z < 1.78 else 1.66 if z < 1.84 else 2.05
        for i in range(n): m = (1.3, .60, .22, .85)[(i * 3 + int(z * 1000)) % 4]; una(a0 + (2 * math.pi - 2 * a0) * (i + .5) / n + j(.11), z + j(.011), L * u(.90, 1.55), lg * (.45 + .7 * m), al * u(.5, 1.5), .05, osso='capelli_nuca' if z < 1.75 else None, quota=q * u(.985, 1.015))
    # fianchi: scorrono indietro e un po' in giù, le punte si staccano come aculei
    for s in (-1, 1):
        for z, n, L, lg, al in ((1.800, 7, .062, .018, .002), (1.810, 8, .100, .023, .007), (1.828, 9, .120, .025, .013), (1.850, 9, .128, .026, .019)):
            for i in range(n): m = (1.2, .42, .8, .25)[i % 4]; una(s * ((a0 := .98 if z < 1.82 else .72) + (1.95 - a0) * (i + .5) / n + j(.10)), z + j(.009), L * u(.95, 1.60), lg * (.45 + .7 * m), al * u(.45, 1.45) * (.30 if i < n * .35 else 1), .09, (s * u(.016, .040), -.004, .003 + .4 * (z - 1.80)), 'capelli_alto' if z > 1.84 else None, curva=3.6, quota=u(.985, 1.02), chiusa=i >= n * .35)
    # sommità: pinne grosse che corrono indietro e poi si alzano con la punta che torna in avanti, come nella tavola di profilo
    for y0, xs, L, lg, al in ((.040, (-.050, -.012, .030), .076, .030, .016), (.008, (-.064, -.030, .006, .044), .084, .030, .022), (-.030, (-.060, -.030, .004, .036, .060), .094, .032, .038), (-.066, (-.060, -.022, .016, .052), .096, .033, .044), (-.100, (-.056, -.030, -.002, .028, .054), .094, .032, .042), (-.130, (-.050, -.014, .020, .054), .094, .030, .040)):
        for x0 in xs:
            centro = abs(x0) < .021; bordo = 1.30 if centro else .62 - .15 * abs(x0) / .06
            p = O + norm(V(x0 + j(.006), y0 + j(.008), 1.90) - O) * .1; d = norm(p - O); p = O + d * massa(d[None])[0]; g = flusso(p, .4); lat = np.cross(d, g); k_ = u(.75, 1.25)
            ciocca(p, norm(g + lat * j(.26)), L * k_ * (1.25 if centro else 1.25), lg * (1.80 if centro else 1.10) * u(.8, 1.25), (al * .42 if centro else al * bordo * .45) * k_, (x0 * .25 + .004 + j(.010), (-.040 if centro else -.040) * k_, .013 if centro else .001), lat * j(.5), 'capelli_alto', n=9, curva=2.2, costa=.42, chiusa=True)
            for q in (-1, 1): ciocca(p + lat * q * lg * .35, norm(g + lat * (q * .14 + j(.08))), L * u(.8, 1.3), lg * u(.35, .55), al * u(.25, .6) * min(bordo, .5), (x0 * .06 + q * .003, -.010, .000), lat * j(.4), 'capelli_alto', curva=2.5, quota=u(.98, 1.01))
    for y0, x0, L, lg, al, av in ((-.136, .012, .088, .046, .058, -.026), (-.098, -.010, .100, .054, .066, -.024), (-.058, .012, .106, .056, .066, -.018), (-.016, -.008, .104, .054, .060, -.012), (.026, .010, .098, .048, .052, -.004)):
        p = O + norm(V(x0, y0, 1.90) - O) * .1; d = norm(p - O); p = O + d * massa(d[None])[0]; g = flusso(p, .3); lat = np.cross(d, g)
        for q, k_, b, gi in ((0, 1.05, 1, 1.25), (0, .95, .92, .15), (-.45, .50, .72, -.5), (.45, .46, .64, .5)): ciocca(p + lat * q * lg, norm(g + lat * q * .10), L * b, lg * k_, al * b, (x0 * .3, (av - .020) * b, .012 * b), lat * .2 * q, 'capelli_alto', n=9, curva=2.3, costa=.40, chiusa=q == 0, tipo=5, quota=1.0, gira=gi)
    # sopra la fronte: gruppi di tre misure che nascono lungo una riga storta, non da un punto; ognuno piega per conto suo, sempre indietro e in alto
    #     partenza (scarto dalla rosa: di lato, in alto), direzione in gradi, lunghezza, larghezza, quanto si alza, curva
    for dx, dz, gr, L, lg, al, pi_ in ((-.050, -.014, -112, .080, .024, .006, .5), (-.038, -.006, -92, .115, .034, .010, .9), (-.030, .004, -58, .100, .026, .022, -.7), (-.018, -.002, -74, .135, .040, .018, 1.0), (-.012, .006, -34, .125, .040, .032, -.6), (-.002, .000, -50, .090, .022, .026, .8),
        (.004, .004, -12, .118, .038, .036, -.8), (.010, -.004, 14, .085, .022, .030, .9), (.012, .004, 26, .112, .038, .032, .7), (.022, -.004, 52, .100, .032, .022, -.8), (.030, -.012, 84, .078, .024, .010, -.6),
        (-.016, -.014, -66, .080, .026, .006, .5), (-.004, -.012, -28, .080, .026, .010, .4), (.006, -.012, 8, .080, .026, .010, -.4), (.018, -.014, 48, .080, .026, .006, -.5)):
        a = math.radians(gr); p = ROSA + V(dx, 0, dz - .008); d = norm(p - O); p = O + d * massa(d[None])[0]; g = V(math.sin(a), .25, math.cos(a)); g = norm(g - d * (g @ d)); lat = np.cross(d, g)
        for q, k_, b in ((-.46, .55, .72), (.40, .30, 1.10), (0, 1, 1)): ciocca(p + lat * q * lg * .5, norm(g + lat * (q * .28 + j(.06))), L * b * u(1.0, 1.2), lg * k_, al * b * u(.60, .90), (math.sin(a) * .006, -.010 if abs(gr) < 60 else -.008, .001 if abs(gr) < 60 else .002), lat * (pi_ + j(.3)), 'capelli_alto', n=9, curva=2.2, costa=.36, quota=1.0 + .012 * k_, fondo=.93, radice=.16)
    # aculei della sagoma: si vedono solo sul contorno. In alto e dietro puntano indietro e risalgono, sui lati escono in fuori; tre misure, mai in fila
    for y0, xs in ((-.085, (-.040, .012)), (-.050, (-.014, .046)), (-.015, (-.048, .010)), (.018, (-.022, .036)), (.045, (-.052, .002))):
        for x0 in xs:
            p = O + norm(V(x0 + j(.006), y0 + j(.006), 1.895) - O) * .1; d = norm(p - O); p = O + d * massa(d[None])[0]; g = flusso(p, .15); lat = np.cross(d, g); k_ = u(.8, 1.25)
            ciocca(p, norm(g + lat * j(.20)), .090 * k_, .030 * u(.8, 1.2), .011 * k_, (x0 * .30, .004, .005 * k_), lat * j(.8), 'capelli_alto', n=8, curva=2.4, costa=.45, chiusa=True)
    for z, n, a0 in ((1.858, 4, 1.75), (1.822, 3, 1.62)):
        for i in range(n):
            phi = a0 + (2 * math.pi - 2 * a0) * (i + .5) / n + j(.12); p = sulla(phi, z + j(.008)); d = norm(p - O); g = flusso(p, .55); lat = np.cross(d, g); k_ = u(.7, 1.25)
            ciocca(p, norm(g + lat * j(.25)), .098 * k_, .021 * u(.8, 1.25), .029 * k_ * (1 if z > 1.80 else .8), (d[0] * .026, d[1] * .012, .018 * k_ * liscio(1.76, 1.85, z)), lat * j(.8), None, n=7, curva=2.6, costa=.40, chiusa=True)
    # fili sparsi: sottili, lunghi, ognuno per conto suo
    for i in range(22): phi = (1.0 + 4.28 * (i + .5) / 22) + j(.1); una(phi, u(1.79, 1.885), u(.070, .115), u(.007, .012), u(.010, .026), .5, (j(.006), j(.006), u(0, .008)), None, curva=2.3, quota=1.01)
    # basette aderenti davanti alle orecchie
    #     una punta unica che scende dalla tempia fino a metà mandibola: fili che convergono, appoggiati sulla pelle (radice, punta: avanti-dietro e quota, misure finali)
    for s in (-1, 1):
        for y0, z0, y1, z1, lg in ((-.104, 1.792, -.088, 1.738, .013), (-.068, 1.786, -.073, 1.730, .012), (-.095, 1.796, -.083, 1.720, .016), (-.076, 1.794, -.077, 1.711, .015), (-.086, 1.798, -.079, 1.699, .017)):
            z1 += .018 * (s > 0)
            t = np.linspace(0, 1, 9); Y = y0 + (y1 - y0) * t ** .8 + j(.001); Z = z0 + (z1 - z0) * t; P = []
            for y, z in zip(Y, Z): r = .2 - (raggio(ts, V(s * .2, y, z), (-s, 0, 0), maxd=.3) or .13); P.append(V(s * (r + .0035), y, z)) if not P or r < abs(P[-1][0]) + .001 else P.append(V(s * (r + .0030), y, z)) if r < abs(P[-1][0]) + .0035 else P.append(P[-1] * V(1, 0, 0) + V(0, y, z))
            posa(np.array(P), lg, int(u(0, TIPI)), None, costa=.16, radice=.8)
    # frangia: nasce lungo tutta l'attaccatura, a tre strati; tre ciuffi arrivano alle sopracciglia, gli altri si fermano prima. Misure in pixel del ritaglio del volto (posizioni, non pittura)
    def davanti(X, Y, al):
        x, z = (X - 540) / 3307, volto.ZO - (Y - 544) / 3307; y = -.10
        for _ in range(8): d = norm(V(x, y, z) - O); p = O + d * massa(d[None])[0]; y += (p[1] - y) * .8 if abs(p[2] - z) < .03 else -.01
        ss = giu_(V(x, y, z)); o = raggio(ts, V(ss[0], 0, ss[2]), (0, -1, 0), maxd=.3) or .1; k = liscio(300, 520, Y); return V(ss[0], (1 - k) * ss[1] + k * min(max(ss[1], -o - .014), -o - .002 - .6 * al) - al * .4, ss[2])
    #     radice, mezzo, punta (punti letti sulla tavola di confronto da 750 pixel), larghezza, quota, compagne sottili. L'ordine conta: le ultime stanno sopra
    t_ = lambda p: (540 + (p[0] - 379) * 1.438, 544 + (p[1] - 387) * 1.475)
    FR = [((434, 150), (240, 178), (150, 330), .024, .003, 1), ((436, 154), (225, 212), (172, 450), .021, .005, 0), ((440, 156), (262, 205), (198, 415), .019, .007, 0), ((484, 152), (560, 205), (590, 345), .022, .004, 1), ((478, 156), (552, 235), (548, 468), .018, .006, 0), ((478, 158), (532, 222), (556, 385), .014, .008, 0),
        ((440, 158), (290, 212), (232, 338), .023, .010, 0), ((444, 160), (318, 222), (256, 330), .016, .014, 0), ((448, 160), (366, 226), (298, 348), .024, .014, 0), ((452, 160), (424, 238), (358, 366), .017, .016, 0), ((458, 158), (440, 225), (398, 312), .008, .019, 0), ((470, 158), (496, 232), (504, 334), .014, .012, 0), ((466, 158), (492, 250), (456, 340), .0070, .013, 0)]
    FR = [(t_(a), t_(b), t_((c_[0], c_[1] + (20 if c_[1] < 420 else 0))), l_, q_, n_) for a, b, c_, l_, q_, n_ in FR]
    def frangia(r_, m_, p_, larg, al):
        A, M, B = davanti(r_[0], r_[1], -.012), davanti(*m_, al + .013), davanti(*p_, al * .4 + .014); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; P = A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2
        for q in P[2:]: o = raggio(ts, V(q[0], 0, q[2]), (0, -1, 0), maxd=.3); q[1] = q[1] if o is None else min(q[1], -o - .0085)      # mai dentro la fronte
        posa(P, larg, 5, 'capelli_ciuffo', costa=.20, radice=.45)
    for (r_, m_, p_, la, al, n) in FR:
        for i in range(n): s = 1 if i else -1; frangia((r_[0] + s * 18, r_[1] + j(14)), (m_[0] + s * u(20, 34), m_[1] + j(12)), (p_[0] + s * u(16, 40), r_[1] + (p_[1] - r_[1]) * u(.72, .95)), la * u(.40, .55), al - .0025 + j(.001))
        frangia(r_, m_, p_, la * .82, al)
        if la > .010:
            lu_ = math.hypot(p_[0] - m_[0], p_[1] - m_[1]) + 1e-6; nx, ny = -(p_[1] - m_[1]) / lu_, (p_[0] - m_[0]) / lu_; a_ = la * 3307 * 1.12
            if p_[0] > 700: nx, ny = -nx, -ny      # a destra la ciocca compagna sta in fuori, se no la punta finisce sul sopracciglio
            for q, b, w in ((-.40, .90, .34), (.38, .96, .30), (.72, .74, .20)): frangia((r_[0] + nx * q * a_ * .3, r_[1] + ny * q * a_ * .3), (m_[0] + nx * q * a_, m_[1] + ny * q * a_), (m_[0] + (p_[0] - m_[0]) * b + nx * q * a_ * (.16 if b > .8 else .75), m_[1] + (p_[1] - m_[1]) * b + ny * q * a_ * (.16 if b > .8 else .75)), la * w, al + .0012 * (1 - abs(q)))
    g = np.array(U_) * V(.24, .12); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
def tagli(c, vesti):
    """I due tagli in più (tagli.py): coda alta col cordone rosso; lunghi e sciolti fino alle spalle."""
    import sys, tagli as tg; io = sys.modules[__name__]; a = tg.Testa(c, io, 5, vesti); L = norm(V(0, .66, .75)); a.cuffia(.0125, L); a.tirati(L, .024); a.cordone(); a.basette()
    a.coda([(.004, 0, 0, 0), (.046, 0, 0, .004), (0, .002, .082, .020), (0, .006, .118, -.040), (0, .012, .128, -.120), (0, .018, .118, -.200), (0, .022, .108, -.262), (0, .020, .106, -.300)], 46, (.020, .036), (.044, .030), (.55, 1.0), .5, .026)
    for l, k in ((1, 0.), (-1, .016)):
        x = lambda q: q * l
        a.sciolta([(x(.026), -.134, 1.820), (x(.054), -.150, 1.812), (x(.080), -.132, 1.776), (x(.089), -.116, 1.730), (x(.084), -.116, 1.690 + k)], .017); a.sciolta([(x(.018), -.136, 1.818), (x(.040), -.150, 1.808), (x(.060), -.147, 1.784), (x(.070), -.144, 1.752 + k)], .010)
    a.sciolta([(.004, -.138, 1.818), (-.012, -.150, 1.811), (-.028, -.155, 1.788), (-.037, -.150, 1.754)], .012)      # accostata alla fronte: più in fuori, di profilo era un gancio
    b = tg.Testa(c, io, 8, vesti); b.cuffia(.0125, cima=.017); b.sciolti(.020, lambda w: np.interp(w, [.9, 1.25, 1.9, math.pi], [1.560, 1.545, 1.500, 1.480]), davanti=.90, schiude=.010, alto=.006); b.scriminatura(.020); b.basette()
    return [a.chiudi(), b.chiudi()]
