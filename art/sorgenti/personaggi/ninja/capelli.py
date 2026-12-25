"""Capelli del Ninja: lunghi, lisci, tirati indietro e legati in alto sulla nuca con un cordone rosso.
Versione 'a': codino corto e a punte. Versione 'b': coda lunga fino a metà schiena. Qualche ciocca sfugge davanti alle tempie."""
import math
import numpy as np
from geo import *
import volto, comune
VAR = 'a'
TIPI = 6
def attaccatura(phi):   # linea dei capelli: 0 = fronte (con la punta al centro), pi = nuca. Misure prima della scala della testa
    return np.interp(np.abs(phi), [0, .16, .42, .72, .98, 1.18, 1.34, 1.52, 1.70, 1.92, 2.3, 3.15], [1.812, 1.820, 1.822, 1.804, 1.776, 1.750, 1.750, 1.784, 1.770, 1.716, 1.684, 1.676])
_FILI = np.random.RandomState(47).rand(3, 1024)
def campo(x, y, z):
    """Quanto la pelle è coperta: all'attaccatura non c'è una linea ma tanti fili sottili, lunghi da zero a un centimetro, piegati all'indietro sulle tempie."""
    phi = np.arctan2(x, -(y + .035)); e = z - attaccatura(phi) + .004; q = phi - np.sign(phi) * liscio(.25, 1.0, np.abs(phi)) * e * 5.0; n = lambda k, giri: np.interp((q / (2 * np.pi) % 1) * giri % 1024, np.arange(1024), _FILI[k])
    l = .0015 + .0105 * n(0, 520) ** 2.0 + .0050 * n(1, 130) + .0030 * n(2, 1000); return np.clip(liscio(-l, -l * .35, e) * (.55 + .45 * liscio(-.004, .004, e)), 0, 1)
def _ossa():      # le ossa dei capelli sono quelle del Guerriero, con la SUA scala: le mosse e le molle non cambiano
    g = comune.carica('volto.py', 'volto_g'); s = lambda *a: g.scala(np.array([a]), np.ones(1), V(0, -.0488, 1.7010))[0]
    return {'capelli_ciuffo': (s(.0, -.150, 1.845), s(.012, -.190, 1.775)), 'capelli_alto': (s(0, -.05, 1.86), s(0, -.045, 1.945)), 'capelli_nuca': (s(0, .055, 1.72), s(0, .075, 1.64))}
OSSA = _ossa()
def crea(c, pz):
    rs = np.random.RandomState(31); u = rs.uniform; j = lambda a: u(-a, a); ph0 = c.testa0; giu = lambda P: ph0 + (np.asarray(P, float) - ph0) * volto.SCALA + volto.ALZA; ts = c.t; O = giu(V(0, -.040, 1.775))
    pelle_ = lambda d: raggio(ts, O, d, maxd=.3) or .09
    verso = lambda phi, th: V(math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th)); LEGA = norm(V(0, .84, .54)); nodo = O + LEGA * (pelle_(LEGA) + .024)
    def th_orlo(phi, giu_=0.):      # angolo dallo zenit dove la testa incontra l'attaccatura
        z = giu(V(0, 0, attaccatura(phi) - giu_))[2]; a, b = .3, 2.7
        for _ in range(18): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (O + d * pelle_(d))[2] > z else (a, m)
        return a
    # cuffia: la massa liscia sotto le ciocche, più alta in cima; l'orlo lo ritaglia la pittura a fili
    n, m = 44, 15; PH = np.linspace(-math.pi, math.pi, n + 1); TM = np.array([th_orlo(p, -.006) for p in PH]); F = np.linspace(.02, 1, m); q = np.zeros((m, n + 1, 3)); spess = lambda d, f: .0003 + .0115 * (1 - liscio(.45, 1.0, f)) + .007 * liscio(.2, .8, d @ LEGA)      # all'orlo muore sulla pelle: niente scalino
    for i in range(m):
        for k in range(n + 1): d = verso(PH[k], F[i] * TM[k]); q[i, k] = O + d * (pelle_(d) + spess(d, F[i]))
    q[:, -1] = q[:, 0]; q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; me = griglia('massa', q, 'massa', dens=1.5, angolo=180, alfa=True, doppia=True); orienta(me, q.reshape(-1, 3) - O); me.pesi = {'head': np.ones(len(me.v))}; pz.append(me); cuffia = bvh_pezzi(me)
    V_, F_, U_, N_, W_ = [], [], [], [], {k: [] for k in ('head', 'spine_03', *OSSA)}; off = 0
    def posa(P, larg, tipo, pesi, costa=.30, chiusa=False, radice=.62, cen=O, verso_=None, prof_=None):
        nonlocal off
        P = np.asarray(P, float); n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R0 = norm(P - cen) if verso_ is None else np.broadcast_to(norm(np.asarray(verso_, float)), P.shape); B = norm(np.cross(T, R0)); B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:]); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn)
        w = larg * 1.12 * np.interp(t, [0, .15, .32, .55, .76, .90, 1], prof_ or [radice, .95, 1, .88, .60, .32, .05]); h = w * costa * .62; xs = np.array([-1, -.05, 1.0]); prof = np.array([-.45, 1, -.45])
        if chiusa: xs = np.r_[xs, 0, -1]; prof = np.r_[prof, -.9, -.45]
        k = (tipo + .5) / TIPI; hw = .5 / TIPI * .96; sp = rs.rand() < .5; m = len(xs); PE = [pesi(x) for x in t]
        for i in range(n):
            for e in range(m): V_.append(P[i] + B[i] * xs[e] * w[i] / 2 + Nn[i] * h[i] * prof[e]); U_.append((k + xs[e] * hw * (-1 if sp else 1), t[i])); g = norm(B[i] * xs[e] * .80 + Nn[i] * (prof[e] + .85)); N_.append(norm(g * .42 + R0[i] * .85)); [W_[a].append(PE[i].get(a, 0)) for a in W_]
        for i in range(n - 1):
            for e in range(m - 1): a = off + i * m + e; F_.append((a, a + 1, a + m + 1, a + m))
        off += n * m
    testa = lambda t: {'head': 1.}
    # tirate indietro: ogni ciocca nasce sull'attaccatura e corre sulla cuffia fino al nodo, stringendosi
    def tirata(phi, giu_, larg, alza, arriva=1.0, storta=0.):
        th = th_orlo(phi, giu_); d0 = verso(phi, th); P = []; ax = norm(np.cross(d0, LEGA) + 1e-6); an = math.acos(np.clip(d0 @ LEGA, -1, 1)); n = 9
        for t in np.linspace(0, arriva, n):
            s = math.sin(an); d = (math.sin((1 - t) * an) * d0 + math.sin(t * an) * LEGA) / max(s, 1e-4); d = norm(d + V(0, 0, .16) * math.sin(math.pi * t) * liscio(.5, 1.4, abs(phi)) * liscio(2.9, 2.2, abs(phi)) + ax * storta * math.sin(math.pi * t)); r = raggio(cuffia, O, d, maxd=.3) or pelle_(d) + .006; rp = pelle_(d) + .0012; r = rp + (r - rp) * liscio(.0, .16, t); P.append(O + d * (r + .0005 + alza * math.sin(math.pi * min(1, t * 1.1)) ** .7 + .010 * t ** 4))
        posa(P, larg, int(u(0, 5)), testa, costa=.26, prof_=[.04, .50, .92, 1, .80, .58, .42])
    for giro_, (n, la, gi, al) in enumerate(((84, .0135, .005, .0004), (48, .021, -.005, .0028), (28, .022, -.022, .0055))):
        for i in range(n): phi = -math.pi + 2 * math.pi * (i + .5 + .3 * giro_) / n + j(.05); tirata(phi, gi + j(.0055), la * u(.70, 1.30), al * u(.7, 1.4), 1.0, j(.06))
    # nodo: cordone rosso, tre giri
    ax = norm(LEGA + V(0, .25, .10)); e1 = norm(np.cross(ax, V(1, 0, 0))); e2 = np.cross(ax, e1); L = []; th = np.linspace(0, 2 * math.pi, 17); R_ = .0180 if VAR == 'a' else .0190
    for k in (-1, 0, 1, 2): L.append(tubo('legaccio', (nodo + ax * (.004 + k * .0072) + (e1 * np.cos(th)[:, None] + e2 * np.sin(th)[:, None]) * R_)[:-1], .0050, 'cordone', ns=6, chiuso=True))
    for s in (-1, 1): L.append(tubo('legaccio', curva([nodo + ax * .004 + V(.010 * s, .012, .004), nodo + V(.030 * s, .026, -.006), nodo + V(.042 * s, .036, -.050), nodo + V((.050 if s > 0 else .040) * s, .040, -.100 - .03 * (s > 0))], 9), np.interp(np.linspace(0, 1, 9), [0, .85, 1], [.0044, .0040, .0060]), 'cordone', ns=5))
    g = unisci('legaccio', L); g.dens = .8; pz.append(g); g.pesi = {'head': np.ones(len(g.v))}
    # la coda
    if VAR == 'a':
        for i in range(26):      # sale dal cordone, si apre a ventaglio e ricade staccato dalla nuca
            a = i * 2.39996; r = math.sqrt((i + .5) / 26); la = (e1 * math.cos(a) + e2 * math.sin(a)) * r; Lg = u(.110, .185) * (1.15 - .35 * r); p0 = nodo + ax * .018 + la * .010; di = norm(ax * 1.0 + la * .55 + V(0, .10, .10)); P = [p0 + di * Lg * t + V(0, .22, -.60) * Lg * t ** 2.3 + la * .012 * math.sin(3 * t) for t in np.linspace(0, 1, 8)]
            posa(P, u(.016, .030), int(u(0, TIPI)), lambda t: {'head': 1 - .45 * t, 'capelli_nuca': .45 * t}, costa=.40, chiusa=i % 2 == 0, cen=nodo + ax * .02 - V(0, 0, .02), radice=.5)
    else:
        A = [nodo + ax * .004, nodo + ax * .034 + V(0, 0, .006), nodo + V(.004, .072, -.030), nodo + V(.010, .094, -.115), nodo + V(.016, .100, -.230), nodo + V(.026, .088, -.350), nodo + V(.034, .080, -.450), nodo + V(.030, .084, -.520)]
        for i in range(44):
            a = i * 2.39996; r = math.sqrt((i + .5) / 44); ux, uy = math.cos(a) * r, math.sin(a) * r; q = np.array(A) + 0; Lg = u(.62, 1.0) if i % 5 else 1.04; sv = np.interp(np.linspace(0, 1, 8), [0, .15, .35, .65, 1], [.35, .75, 1.0, 1.15, .85]); f = j(.018); q[:, 0] += ux * .036 * sv + f * np.linspace(0, 1, 8) ** 2; q[:, 1] += uy * .020 * sv; q[:, 2] += -uy * .006; P = curva(q, 24)[:max(9, int(24 * Lg))]; P = curva(P, 11)
            pe = lambda t: (lambda k, s: {'head': (1 - k) , 'capelli_nuca': k * (1 - s), 'spine_03': k * s})(liscio(.04, .35, t), .55 * liscio(.45, 1.0, t)); posa(P, u(.018, .032), int(u(0, TIPI)), pe, costa=.34, chiusa=i % 3 == 0, verso_=V(ux * .7, 1, .25), radice=.45)
    # ciocche sfuggite: due per lato davanti alle tempie, tre fili sulla fronte
    ci = lambda t: {'head': 1 - .8 * t ** 1.3, 'capelli_ciuffo': .8 * t ** 1.3}
    def sciolta(P, la, tipo=5, costa=.22):
        P = curva([giu(V(*p)) for p in P], 10)
        for q in P[1:]:
            o = raggio(ts, V(0, .0, q[2]), V(q[0], q[1], 0), maxd=.3); r = math.hypot(q[0], q[1])
            if o and r < o + .006: q[:2] *= (o + .006) / r
        posa(P, la, tipo, ci, costa=costa, radice=.5)
    for s, k in ((1, 1.0), (-1, .86)):
        x = lambda a: a * s
        sciolta([(x(.030), -.132, 1.818), (x(.058), -.142, 1.806), (x(.080), -.122, 1.768), (x(.088), -.108, 1.718 + .02 * (1 - k)), (x(.080), -.112, 1.672 + .05 * (1 - k))], .017)
        sciolta([(x(.036), -.128, 1.819), (x(.066), -.130, 1.802), (x(.087), -.104, 1.762), (x(.095), -.090, 1.716), (x(.092), -.092, 1.690)], .012, 3)
        sciolta([(x(.026), -.134, 1.818), (x(.050), -.148, 1.804), (x(.070), -.138, 1.772), (x(.075), -.130, 1.740)], .008)
    for P, la in (([(.010, -.138, 1.814), (.022, -.160, 1.812), (.034, -.166, 1.786), (.037, -.162, 1.756)], .0075), ([(.004, -.138, 1.814), (-.012, -.162, 1.815), (-.028, -.170, 1.790), (-.034, -.165, 1.748)], .0095), ([(.006, -.138, 1.814), (.006, -.166, 1.816), (.004, -.174, 1.795), (.010, -.172, 1.770)], .0060)): sciolta(P, la)
    g = np.array(U_) * V(.24, .12); p = Pezzo('capelli', np.array(V_), F_, g, 'capelli', {k: np.array(w) for k, w in W_.items() if np.max(w) > 0}, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(N_)); pz.append(p)
def tagli(c, vesti):
    """I due tagli in più (guerriero/tagli.py): la coda lunga che scende sul cappuccio; corti a punte."""
    import sys, tagli as tg; io = sys.modules[__name__]; a = tg.Testa(c, io, 6, vesti); L = norm(V(0, .84, .54)); a.cuffia(.0115, L); a.tirati(L, .024); a.cordone()
    a.coda([(.004, 0, 0, 0), (.040, 0, 0, .006), (0, .004, .086, -.020), (0, .010, .112, -.090), (0, .014, .122, -.190), (0, .018, .118, -.290), (0, .018, .112, -.370), (0, .016, .108, -.420)], 44, (.018, .030), (.034, .020), (.62, 1.0), .75, .018)
    for s, k in ((1, 0.), (-1, .012)):
        x = lambda q: q * s
        a.sciolta([(x(.030), -.132, 1.818), (x(.058), -.142, 1.806), (x(.080), -.122, 1.768), (x(.088), -.108, 1.718 + k), (x(.080), -.112, 1.676 + k * 3)], .017); a.sciolta([(x(.026), -.134, 1.818), (x(.050), -.148, 1.804), (x(.070), -.138, 1.772), (x(.075), -.130, 1.740)], .008)
    a.sciolta([(.004, -.138, 1.814), (-.012, -.162, 1.815), (-.028, -.170, 1.790), (-.034, -.165, 1.748)], .0095); a.sciolta([(.010, -.138, 1.814), (.022, -.160, 1.812), (.034, -.166, 1.786), (.037, -.162, 1.756)], .0075)
    b = tg.Testa(c, sys.modules[__name__], 12, vesti); b.cuffia(.0120); b.corti()
    b.frangia(8, .054, lambda x: 1.786 - 5. * x * x, lambda x: .018 * (1 if x > .01 else -1), .020, 2, .009, nasce=lambda x: .012)
    return [a.chiudi(), b.chiudi()]
