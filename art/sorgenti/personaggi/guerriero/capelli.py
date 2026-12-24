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
OSSA = {'capelli_ciuffo': (V(.0, -.135, 1.822), V(.012, -.185, 1.770)), 'capelli_alto': (V(0, -.05, 1.86), V(0, -.045, 1.935)), 'capelli_nuca': (V(0, .055, 1.72), V(0, .075, 1.63))}
TIPI = 5
def crea(c, pz):
    rs = np.random.RandomState(23); ph0 = c.testa0; S = volto.SCALA; giu_ = lambda P: ph0 + (np.asarray(P, float) - ph0) * S; ts = c.t; cen = giu_(V(0, -.045, 1.770))
    def scalpo(phi, th): d = V(math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th)); r = raggio(ts, cen, d, maxd=.3) or .1; return cen + d * r, d
    def th_max(phi):
        a, b = .2, 2.4
        for _ in range(16):
            m = (a + b) / 2; z = volto.disfa(scalpo(phi, m)[0], ph0)[2]; a, b = (m, b) if z > attaccatura(phi) else (a, m)
        return a
    # cuffia
    np_, nt = 34, 11; PH = np.linspace(-math.pi, math.pi, np_ + 1); G = np.zeros((nt, np_ + 1, 3)); TM = [th_max(p) for p in PH]
    for i, p in enumerate(PH):
        for j, f in enumerate(np.linspace(.04, 1.03, nt)): q, d = scalpo(p, TM[i] * f); G[j, i] = q + d * (.0165 * math.sin(math.pi * min(1, .25 + f * .75)) ** .7 + .0015)
    G[:, -1] = G[:, 0]; cu = griglia('cuffia', G, 'cuffia', dens=.7, angolo=180); orienta(cu, G.reshape(-1, 3) - cen); cu.pesi = {'head': np.ones(len(cu.v))}; pz.append(cu)
    V_, F_, U_, N_, W_ = [], [], [], [], {k: [] for k in ('head', *OSSA)}; off = 0
    def posa(P, larg, tipo, osso, costa=.30, base=.004, punta=.30, gira=0.0):
        """P: curva (n,3) della ciocca, dalla radice alla punta."""
        nonlocal off
        n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R0 = norm(P - cen); B = norm(np.cross(T, R0)); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn); B = norm(B * math.cos(gira) + Nn * math.sin(gira)); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn)
        w = larg * np.interp(t, [0, .15, .45, .75, 1], [.62, .95, 1, .86, punta]); h = w * costa; L = [P - B * (w / 2)[:, None] - Nn * (h * .55)[:, None], P + Nn * (h * .45)[:, None], P + B * (w / 2)[:, None] - Nn * (h * .55)[:, None]]; k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5
        for i in range(n):
            ww = min(1., t[i] * 1.05) ** 1.4 if osso else 0
            for j in range(3): V_.append(L[j][i]); U_.append((k + (j - 1) * hw * (-1 if sp else 1), t[i])); N_.append(norm(Nn[i] * .65 + R0[i] * .45 + B[i] * (j - 1) * .55))
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * 3
        for i in range(n - 1):
            for j in range(2): a = off + i * 3 + j; F_.append((a, a + 1, a + 4, a + 3))
        off += n * 3
    def ciocca(phi, f, dire, L, larg, piega, tipo, osso, alto, n=7, fuga=.6, **k):
        """Parte dal cuoio capelluto, resta sopra la massa (alto) e nell'ultimo tratto si stacca (fuga)."""
        p, nn = scalpo(phi, th_max(phi) * f); d = norm(dire); P = [p + nn * alto * .55]; pas = L / (n - 1)
        for i in range(1, n):
            t = i / (n - 1); d = norm(d + np.asarray(piega) / n); q = P[-1] + d * pas; h = ts.find_nearest(Vector(q)); o, m = np.array(h[0]), np.array(h[1]); e = (q - o) @ m; mi = alto * min(1, .55 + t)
            if e < mi: q = q + m * (mi - e)
            P.append(q)
        posa(np.array(P), larg, tipo, osso, **k)
    def base(phi, f):
        tm = th_max(phi); p, d = scalpo(phi, tm * f); q, _ = scalpo(phi, tm * min(1.02, f + .12)); g = norm(q - p); return p, d, g
    u = rs.uniform
    # lati e dietro: strati lunghi che corrono indietro e in giù, con la punta che si stacca
    for giro, (f, n, L, lg, al) in enumerate(((.90, 19, .070, .028, .007), (.76, 20, .088, .031, .012), (.60, 20, .096, .033, .017), (.44, 18, .098, .034, .021), (.30, 13, .092, .034, .024))):
        for i in range(n):
            phi = .86 + (i + .5 * (giro % 2) + u(-.25, .25)) / n * (2 * math.pi - 1.72); a = min(phi, 2 * math.pi - phi); s = 1 if phi < math.pi else -1; p, d, g = base(phi, f); lato = math.exp(-((a - 1.30) / .70) ** 2); dietro = liscio(1.9, 2.7, a)
            ciocca(phi, f, g * (.95 - .45 * lato) + d * (.34 - .12 * f + .16 * lato) + V(0, .95, .10) * lato + V(u(-.22, .22), 0, 0), L * u(.82, 1.25), lg * u(.8, 1.2), d * (.95 - .35 * dietro) * u(.6, 1.35) - V(0, 0, .55) * lato - V(0, 0, .25) * dietro, int(u(0, TIPI)), 'capelli_nuca' if (dietro > .5 and f > .7) else None, al, 8, gira=u(-.25, .25), punta=.18)
    # sopra: prima le ciocche distese che chiudono la calotta, poi le punte che salgono e guardano in avanti
    for i in range(13): phi = -1.25 + 2.5 * i / 12 + u(-.05, .05); p, d, g = base(phi, .06); ciocca(phi, .06, g + d * .25, .090 * u(.9, 1.15), .036, V(0, 0, -.1), int(u(0, TIPI)), None, .021, 7, punta=.2)
    for giro, (f, n, L, lg) in enumerate(((.06, 6, .080, .034), (.17, 10, .086, .034), (.30, 14, .084, .032), (.42, 14, .074, .030))):
        for i in range(n):
            phi = (i + .5 * giro + u(-.25, .25)) / n * 2 * math.pi; a = abs((phi + math.pi) % (2 * math.pi) - math.pi)
            if f > .2 and a < .55: continue
            p, d, g = base(phi, f); lat = math.sin(phi); av = 1 - liscio(1.5, 2.8, a); ciocca(phi, f, d * .30 + V(lat * .55, -.70 * av + .55 * (1 - av), .42), L * u(.8, 1.3), lg * u(.8, 1.2), V(lat * .10, -.10 * av + .25 * (1 - av), .95) + d * .2, int(u(0, TIPI)), 'capelli_alto', .018, 8, gira=u(-.3, .3), punta=.14)
    # punte sottili che rompono il profilo
    for i in range(30):
        phi = u(-math.pi, math.pi); f = u(.12, .88); a = abs(phi)
        if a < .95 and f > .3: continue
        p, d, g = base(phi, f); lato = math.exp(-((a - 1.3) / .7) ** 2); ciocca(phi, f, d * (.7 - .35 * f) + g * .7 + V(0, .6 * lato, .2), u(.080, .112), u(.010, .016), d * .7, int(u(0, 2)), 'capelli_alto' if f < .42 else None, .020, 7, punta=.10)
    # frangia: si apre da un punto un po' a sinistra del personaggio e scende fino alle sopracciglia. Misure dal ritaglio del volto (ingrandimento 5x)
    X = lambda x: (x - 540) / 3307; Z = lambda y: volto.ZO - (y - 544) / 3307
    def davanti(x, z, al): 
        q = giu_(V(X(x), 0, Z(z))); r = raggio(ts, V(q[0], .0, q[2]), (0, -1, 0), maxd=.3) or .10; return V(q[0], -r - al, q[2])
    FR = [  # (radice x y)(mezzo x y)(punta x y) larghezza tipo stacco
        ((600, 190), (350, 270), (262, 520), .036, 1, .022), ((605, 200), (385, 285), (300, 610), .030, 0, .017), ((612, 200), (400, 300), (352, 482), .040, 2, .024), ((618, 205), (455, 300), (425, 486), .042, 1, .026), ((625, 210), (520, 300), (440, 440), .036, 3, .020), ((632, 210), (570, 310), (528, 500), .036, 0, .027), ((640, 210), (610, 300), (560, 440), .030, 4, .021),
        ((650, 215), (672, 300), (655, 472), .016, 0, .022), ((655, 205), (705, 300), (722, 480), .036, 1, .025), ((660, 200), (745, 290), (768, 560), .036, 3, .021), ((662, 195), (775, 280), (790, 640), .034, 0, .017), ((655, 200), (690, 280), (700, 430), .036, 2, .019), ((590, 180), (330, 230), (232, 470), .038, 3, .020), ((668, 185), (800, 250), (838, 480), .036, 4, .020)]
    for (r_, m_, p_, lg, tp, al) in FR:
        A, M, B = davanti(*r_, al * .75), davanti(*m_, al), davanti(*p_, al * .62); C1 = M * 2 - (A + B) / 2; t = np.linspace(0, 1, 9)[:, None]; P = A * (1 - t) ** 2 + C1 * 2 * t * (1 - t) + B * t ** 2; P[:, 1] -= .006 * np.sin(np.pi * t[:, 0]); posa(P, lg, tp, 'capelli_ciuffo', costa=.26, punta=.16)
    # basette davanti alle orecchie e nuca
    for s in (-1, 1):
        for k, (ph, L, lg, f) in enumerate(((1.00, .086, .026, .78), (1.14, .092, .026, .80), (1.28, .070, .022, .82), (.90, .066, .022, .80))): p, d, g = base(s * ph, f); ciocca(s * ph, f, g + V(0, -.10, -.4), L, lg, V(0, -.15, -.6), k % 3, None, .010 + .002 * k, 7, punta=.12)
    for giro, (f, n, L) in enumerate(((.97, 11, .040), (.86, 10, .056))):
        for i in range(n): phi = math.pi + (i - (n - 1) / 2) * 2.3 / n + u(-.05, .05); p, d, g = base(phi, f); ciocca(phi, f, g + d * .16 + V(u(-.18, .18), 0, -.5), L * u(.85, 1.2), .026 * u(.8, 1.15), d * .30, int(u(0, TIPI)), 'capelli_nuca', .007 + .006 * giro, 6, punta=.14)
    g = np.array(U_) * V(.30, .15); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
