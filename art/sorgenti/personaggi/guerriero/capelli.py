"""Capelli a strisce: cuffia aderente, volume, ciuffi. Ogni ciocca è un nastro curvo a V che si assottiglia."""
import math
import numpy as np
from geo import *
def attaccatura(phi):   # altezza della linea dei capelli per angolo: 0 = fronte, pi = nuca
    return np.interp(np.abs(phi), [0, .45, .8, 1.02, 1.18, 1.32, 1.5, 1.75, 2.1, 2.6, 3.15], [1.808, 1.812, 1.806, 1.775, 1.722, 1.722, 1.768, 1.742, 1.682, 1.655, 1.650])
def campo(x, y, z):
    phi = np.arctan2(x, -(y + .035)); return np.clip((z - attaccatura(phi) + .003 * np.sin(phi * 40) + .002) / .010, 0, 1)
OSSA = {'capelli_ciuffo': (V(.0, -.135, 1.822), V(.012, -.185, 1.770)), 'capelli_alto': (V(0, -.05, 1.86), V(0, -.045, 1.935)), 'capelli_nuca': (V(0, .055, 1.72), V(0, .075, 1.63))}
def crea(c, pz):
    rs = np.random.RandomState(11); cen = V(0, -.045, 1.765); ts = c.t
    def scalpo(phi, th):     # th 0 = vertice, cresce verso il basso
        d = V(math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th)); r = raggio(ts, cen, d, maxd=.3) or .1; return cen + d * r, d
    def th_max(phi):
        a, b = .2, 2.4
        for _ in range(18):
            m = (a + b) / 2; p, _ = scalpo(phi, m)
            if p[2] > attaccatura(phi): a = m
            else: b = m
        return a
    V_, F_, U_, N_, W_ = [], [], [], [], {k: [] for k in ('head', *OSSA)}; off = 0
    def ciocca(p, n, dire, L, larg, piega, tipo, osso, cuore=.35, giu=0.0, seg=7, lat=0.0, su=.004):
        nonlocal off
        t = np.linspace(0, 1, seg); d = norm(dire); P = [p + n * su]; dd = d.copy(); passo = L / (seg - 1)
        for i in range(1, seg):
            dd = norm(dd + piega * (1.0 / seg) + V(0, 0, -1) * giu / seg + V(lat, 0, 0) / seg); q = P[-1] + dd * passo; h = ts.find_nearest(Vector(q)); o = np.array(h[0]); e = (q - o) @ np.array(h[1])
            if e < su + .002: q = q + np.array(h[1]) * (su + .002 - e)
            P.append(q)
        P = np.array(P); T = norm(np.gradient(P, axis=0)); R0 = norm(P - cen); B = norm(np.cross(T, R0)); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn)
        w = larg * np.interp(t, [0, .18, .5, .8, 1], [.75, 1, .92, .55, .10]); G = np.stack([P - B * (w / 2)[:, None] - Nn * (w * cuore * .5)[:, None], P + Nn * (w * cuore * .5)[:, None], P + B * (w / 2)[:, None] - Nn * (w * cuore * .5)[:, None]], 1)
        m = 3; k = (tipo + .5) / 6; hw = .5 / 6 * .94
        for i in range(seg):
            for j in range(3): V_.append(G[i, j]); U_.append((k + (j - 1) * hw, t[i])); N_.append(norm(Nn[i] * .55 + R0[i] * .6 + B[i] * (j - 1) * .45))
            ww = min(1., t[i] * 1.1) ** 1.3 if osso else 0
            for q in W_: W_[q] += [ww * .85 if q == osso else (1 - ww * .85 if q == 'head' else 0)] * 3
        for i in range(seg - 1):
            for j in range(2): a = off + i * 3 + j; F_.append((a, a + 1, a + 4, a + 3))
        off += seg * m
    # 1) cuffia: ciocche aderenti dalla corona verso l'esterno
    for ring, (f, n, L, lg) in enumerate(((.10, 7, .085, .040), (.34, 13, .080, .038), (.60, 17, .068, .034), (.82, 19, .052, .030))):
        for i in range(n):
            phi = (i + .5 * (ring % 2) + rs.uniform(-.2, .2)) / n * 2 * math.pi - math.pi; tm = th_max(phi); p, d = scalpo(phi, tm * f); q, _ = scalpo(phi, tm * min(1, f + .15)); ciocca(p, d, q - p, L * rs.uniform(.9, 1.1), lg, d * -.9, rs.randint(0, 3), None, .18, .5, 5, su=.003)
    # 2) volume spettinato: punte in alto e in fuori
    for ring, (f, n, L) in enumerate(((.02, 5, .070), (.20, 10, .074), (.40, 14, .072), (.60, 16, .064), (.80, 15, .054))):
        for i in range(n):
            phi = (i + rs.uniform(-.35, .35) + ring * .5) / n * 2 * math.pi - math.pi; tm = th_max(phi); fr = abs(phi) < .9
            if fr and f > .7: continue
            p, d = scalpo(phi, tm * f); q, _ = scalpo(phi, tm * min(1.02, f + .15)); fl = norm(q - p + V(rs.uniform(-.02, .02), 0, 0)); ret = abs(phi) > 2.0
            alza = (1.15 - .75 * f) * (1.0 if not ret else .75); ciocca(p, d, fl + d * alza + V(*rs.uniform(-.28, .28, 3)), L * rs.uniform(.75, 1.25), rs.uniform(.017, .027), fl * .9, rs.randint(0, 5), 'capelli_alto' if f < .45 else None, .40, .35 if not ret else .8, 6)
    # 3) punte sottili che rompono il profilo
    for i in range(30):
        phi = rs.uniform(-math.pi, math.pi); f = rs.uniform(.05, .8); tm = th_max(phi)
        if abs(phi) < .8 and f > .55: continue
        p, d = scalpo(phi, tm * f); q, _ = scalpo(phi, tm * (f + .1)); ciocca(p, d, norm(q - p) * .9 + d * (1.3 - .7 * f) + V(*rs.uniform(-.4, .4, 3)), rs.uniform(.060, .092), rs.uniform(.009, .015), norm(q - p) * .5, rs.randint(3, 6), 'capelli_alto' if f < .45 else None, .5, .3, 6)
    # 4) ciuffo sulla fronte: punte separate, verso la sinistra di chi guarda, fino alle sopracciglia
    for k, (x, lx, L, lg, tp) in enumerate(((-.050, -.35, .072, .022, 0), (-.034, -.42, .082, .024, 1), (-.018, -.40, .080, .023, 2), (-.004, -.30, .076, .022, 0), (.010, -.12, .082, .021, 1), (.022, .20, .074, .022, 2), (.036, .32, .076, .022, 0), (.052, .34, .068, .020, 1), (-.026, -.65, .070, .013, 4), (.004, .05, .064, .012, 5), (.030, .60, .070, .013, 4), (-.044, -.10, .080, .013, 5), (.015, -.55, .060, .012, 3))):
        phi = x / .080; p, d = scalpo(phi, th_max(phi) * (.80 if k < 8 else .74)); ciocca(p, d, V(lx * .6, -1.0, .30), L, lg, V(lx * .55, -.10, -1.6), tp, 'capelli_ciuffo', .35, 1.5, 8, su=.006)
    # 5) ciocche davanti alle orecchie e nuca
    for s in (-1, 1):
        for k, (ph, L, lg) in enumerate(((1.02, .070, .017), (1.14, .078, .018), (1.26, .062, .015), (.92, .060, .014))):
            p, d = scalpo(s * ph, th_max(s * ph) * .80); ciocca(p, d, d * .5 + V(0, -.25, -1), L, lg, d * -.7, k % 3, None, .35, 1.2, 7, su=.005)
    for i in range(17):
        ph = math.pi + (i - 8) * .165 + rs.uniform(-.05, .05); ph2 = (ph + math.pi) % (2 * math.pi) - math.pi; p, d = scalpo(ph2, th_max(ph2) * rs.uniform(.78, .95)); ciocca(p, d, d * rs.uniform(.35, .7) + V(rs.uniform(-.25, .25), .0, -1), rs.uniform(.045, .068), rs.uniform(.014, .021), d * .5, rs.randint(0, 6), 'capelli_nuca', .35, .5, 6)
    g = np.array(U_) * V(.24, .16); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items()}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
