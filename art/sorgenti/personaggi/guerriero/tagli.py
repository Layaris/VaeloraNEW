"""I tagli di capelli in più, per i quattro corpi. Ogni taglio ha gli stessi pezzi del taglio di base (massa = la cuffia, capelli = le ciocche, legaccio, forcina) e usa la STESSA pittura: nessuna immagine nuova.
Il gioco (apps/client/src/personaggi/tagli.ts) toglie i triangoli del taglio di base, che riconosce dal posto nell'immagine (rett.json), e mette quelli scelti nella stessa maglia: nessun disegno in più.
Le ossa sono quelle che ci sono già: testa, capelli_nuca, capelli_ciuffo, spine_03."""
import math, json
import numpy as np
from geo import *
import volto
TIPI = 6; PEZZI = ('massa', 'capelli', 'legaccio', 'forcina')
TESTA = lambda t, p: {'head': 1.}
verso = lambda phi, th: V(math.sin(th) * math.sin(phi), -math.sin(th) * math.cos(phi), math.cos(th))
class Testa:
    """Una testa da pettinare: la pelle, la linea dei capelli di quel corpo e, sotto, i vestiti che i capelli lunghi non devono bucare."""
    def __init__(s, c, cap, seme, vesti=None):
        s.rs = np.random.RandomState(seme); s.u = s.rs.uniform; s.j = lambda a: s.rs.uniform(-a, a); s.cap, s.ts, s.vesti = cap, c.t, vesti; ph0 = c.testa0; s.giu = lambda P: ph0 + (np.asarray(P, float) - ph0) * volto.SCALA + volto.ALZA; s.O = s.giu(V(0, -.040, 1.775)); s.V_, s.F_, s.U_, s.N_, s.W_, s.off, s.pz = [], [], [], [], {}, 0, []
    def pelle(s, d): return raggio(s.ts, s.O, d, maxd=.3) or .09
    def th(s, phi, z, sotto=0.):      # angolo dallo zenit dove la testa arriva alla quota z (misure prima della scala)
        z = s.giu(V(0, 0, z - sotto))[2]; a, b = .3, 2.7
        for _ in range(18): m = (a + b) / 2; d = verso(phi, m); a, b = (m, b) if (s.O + d * s.pelle(d))[2] > z else (a, m)
        return a
    def orlo(s, phi, sotto=0.): return s.th(phi, float(s.cap.attaccatura(phi)), sotto)
    def cuffia(s, alto=.0115, LEGA=None, n=44, m=15, muore=.45, cima=0.):
        """La massa liscia sotto le ciocche: più alta in cima, all'orlo muore sulla pelle. cima = quanto si alza a cupola: il cranio in alto è quasi piatto, e coi capelli lisci si vedeva."""
        PH = np.linspace(-math.pi, math.pi, n + 1); TM = np.array([s.orlo(p, -.006) for p in PH]); F = np.linspace(.02, 1, m); q = np.zeros((m, n + 1, 3))
        for i in range(m):
            for k in range(n + 1): d = verso(PH[k], F[i] * TM[k]); q[i, k] = s.O + d * (s.pelle(d) + .0003 + alto * (1 - liscio(muore, 1.0, F[i])) + cima * liscio(.50, 1.0, d[2]) ** .8 + (.007 * liscio(.2, .8, d @ LEGA) if LEGA is not None else 0))
        q[:, -1] = q[:, 0]; q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; g = griglia('massa', q, 'massa', dens=1.5, angolo=180, alfa=True, doppia=True); orienta(g, q.reshape(-1, 3) - s.O); g.pesi = {'head': np.ones(len(g.v))}; s.pz.append(g); s.tc = bvh_pezzi(g)
    def posa(s, P, larg, tipo=None, pesi=TESTA, costa=.30, chiusa=False, radice=.62, cen=None, verso_=None, prof_=None):
        """Una ciocca a foglia bombata lungo P; chiusa = piena anche sotto."""
        P = np.asarray(P, float); n = len(P); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); R0 = norm(P - (s.O if cen is None else cen)) if verso_ is None else norm(np.broadcast_to(np.asarray(verso_, float), P.shape)); B = norm(np.cross(T, R0)); B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:]); Nn = norm(np.cross(B, T)); Nn = np.where((Nn * R0).sum(1, keepdims=True) < 0, -Nn, Nn)
        w = larg * 1.12 * np.interp(t, [0, .15, .32, .55, .76, .90, 1], prof_ or [radice, .95, 1, .88, .60, .32, .05]); h = w * costa * .62; xs = np.array([-1, -.05, 1.0]); prof = np.array([-.45, 1, -.45])
        if chiusa: xs = np.r_[xs, 0, -1]; prof = np.r_[prof, -.9, -.45]
        k = ((int(s.u(0, TIPI)) if tipo is None else tipo) + .5) / TIPI; hw = .5 / TIPI * .96; sp = s.rs.rand() < .5; m = len(xs)
        for i in range(n):
            pe = pesi(t[i], P[i])
            for e in range(m):
                s.V_.append(P[i] + B[i] * xs[e] * w[i] / 2 + Nn[i] * h[i] * prof[e]); s.U_.append((k + xs[e] * hw * (-1 if sp else 1), t[i])); g = norm(B[i] * xs[e] * .80 + Nn[i] * (prof[e] + .85)); s.N_.append(norm(g * .42 + R0[i] * .85))
                for a, x in pe.items(): s.W_.setdefault(a, {})[len(s.V_) - 1] = x
        for i in range(n - 1):
            for e in range(m - 1): a = s.off + i * m + e; s.F_.append((a, a + 1, a + m + 1, a + m))
        s.off += n * m
    def fine(s):
        n = len(s.V_); W = {}
        for a, q in s.W_.items(): W[a] = np.zeros(n); W[a][list(q)] = list(q.values())
        p = Pezzo('capelli', np.array(s.V_), s.F_, np.array(s.U_) * V(.24, .12), 'capelli', W, 1.5, alfa=True, doppia=True, angolo=180); p.extra['N'] = norm(np.array(s.N_)); s.pz.append(p); return s.pz
    # ---------------------------------------------------------------- tirati e legati
    def tirati(s, LEGA, fuori=.022, file=((84, .0135, .005, .0004), (48, .021, -.005, .0028), (28, .022, -.022, .0055)), alza=.16):
        """Ogni ciocca nasce sull'attaccatura e corre sulla cuffia fino al nodo, stringendosi."""
        s.LEGA = LEGA; s.nodo = s.O + LEGA * (s.pelle(LEGA) + fuori); s.ax = norm(LEGA + V(0, .25, .10)); s.e1 = norm(np.cross(s.ax, V(1, 0, 0))); s.e2 = np.cross(s.ax, s.e1)
        for r_, (n, la, gi, al) in enumerate(file):
            for i in range(n):
                phi = -math.pi + 2 * math.pi * (i + .5 + .3 * r_) / n + s.j(.05); la_ = la * s.u(.70, 1.30); a_ = al * s.u(.7, 1.4); st = s.j(.06); d0 = verso(phi, s.orlo(phi, gi + s.j(.0055))); ax = norm(np.cross(d0, LEGA) + 1e-6); an = math.acos(np.clip(d0 @ LEGA, -1, 1)); P = []
                for t in np.linspace(0, 1, 9):
                    d = norm((math.sin((1 - t) * an) * d0 + math.sin(t * an) * LEGA) / max(math.sin(an), 1e-4) + V(0, 0, alza) * math.sin(math.pi * t) * liscio(.5, 1.4, abs(phi)) * liscio(2.9, 2.2, abs(phi)) + ax * st * math.sin(math.pi * t)); rp = s.pelle(d) + .0012; r = raggio(s.tc, s.O, d, maxd=.3) or rp + .005; r = rp + (r - rp) * liscio(.0, .16, t); P.append(s.O + d * (r + .0005 + a_ * math.sin(math.pi * min(1, t * 1.1)) ** .7 + .010 * t ** 4))
                s.posa(P, la_, int(s.u(0, 5)), costa=.26, prof_=[.04, .50, .92, 1, .80, .58, .42])
    def cordone(s, dove=None, ax=None, R=.0185, giri=(-1, 0, 1, 2), capi=((1, .100), (-1, .075)), pesi=None, r=.0050):
        """Il cordone rosso: tre giri e due capi che pendono."""
        o = s.nodo if dove is None else dove; ax = s.ax if ax is None else ax; e1 = norm(np.cross(ax, V(1, .1, 0))); e2 = np.cross(ax, e1); th = np.linspace(0, 2 * math.pi, 17); L = [tubo('legaccio', (o + ax * (.004 + k * .0072) + (e1 * np.cos(th)[:, None] + e2 * np.sin(th)[:, None]) * R)[:-1], r, 'cordone', ns=6, chiuso=True) for k in giri]
        for l, g in capi: L.append(tubo('legaccio', curva([o + ax * .004 + V(.010 * l, .012, .004), o + V(.030 * l, .026, -.006), o + V(.042 * l, .036, -.050), o + V((.050 if l > 0 else .040) * l, .040, -g)], 9), np.interp(np.linspace(0, 1, 9), [0, .85, 1], [.0044, .0040, .0060]), 'cordone', ns=5))
        g = unisci('legaccio', L); g.pesi = {k: np.full(len(g.v), x) for k, x in (pesi or {'head': 1.}).items()}; s.lega = [*getattr(s, 'lega', []), g]
    def chiudi(s):
        if getattr(s, 'lega', None): g = unisci('legaccio', s.lega) if len(s.lega) > 1 else s.lega[0]; g.nome = 'legaccio'; g.dens = .8; s.pz.append(g)
        return s.fine()
    def sopra(s, P, aria):
        """I capelli lunghi si posano sui vestiti: dove finirebbero dentro escono verso dietro, e i punti vicini li seguono."""
        fuori = np.zeros(len(P))
        for i, p in enumerate(P):
            if p[2] < s.nodo[2] - .06: o = raggio(s.vesti, V(p[0], 0, p[2]), (0, 1, 0), maxd=.4, ultimo=True); fuori[i] = max(0, (o or -1) + aria - p[1])
        for _ in range(2): fuori[1:-1] = np.maximum(fuori[1:-1], (fuori[:-2] + 2 * fuori[1:-1] + fuori[2:]) / 4)
        return P + V(0, 1, 0) * fuori[:, None]
    def coda(s, A, n, larghi=(.018, .032), grossa=(.036, .022), quanto=(.62, 1.0), schiena=.55, punte=.018):
        """La coda: n ciocche attorno alla curva A (punti rispetto al nodo)."""
        q0 = np.array([s.nodo + s.ax * a[0] + V(*a[1:]) for a in A]); m = len(A); sv = np.interp(np.linspace(0, 1, m), [0, .15, .35, .65, 1], [.35, .75, 1.0, 1.15, .85])
        for i in range(n):
            a = i * 2.39996; r = math.sqrt((i + .5) / n); ux, uy = math.cos(a) * r, math.sin(a) * r; q = q0.copy(); L = s.u(*quanto) if i % 5 else 1.04; q[:, 0] += ux * grossa[0] * sv + s.j(punte) * np.linspace(0, 1, m) ** 2; q[:, 1] += uy * grossa[1] * sv; q[:, 2] += -uy * .006; P = curva(curva(q, 24)[:max(9, int(24 * L))], 11)
            if s.vesti: P = s.sopra(P, .006 + .016 * (r * uy > -.2) * (.4 + .6 * r) + .006 * (1 + uy * r))
            s.posa(P, s.u(*larghi), None, lambda t, p: (lambda k, w: {'head': 1 - k, 'capelli_nuca': k * (1 - w), 'spine_03': k * w})(liscio(.04, .35, t), schiena * liscio(.45, 1.0, t)), costa=.34, chiusa=i % 3 == 0, verso_=V(ux * .7, 1, .25), radice=.45)
    # ---------------------------------------------------------------- ciocche davanti
    def sciolta(s, P, la, tipo=5, costa=.22, prof_=None, giu=True, mosso=.8):
        P = curva([s.giu(V(*p)) if giu else V(*p) for p in P], 10)
        for q in P[1:]:
            o = raggio(s.ts, V(0, .0, q[2]), V(q[0], q[1], 0), maxd=.3); r = math.hypot(q[0], q[1])
            if o and r < o + .006: q[:2] *= (o + .006) / r
        s.posa(P, la, tipo, lambda t, p: {'head': 1 - mosso * t ** 1.3, 'capelli_ciuffo': mosso * t ** 1.3}, costa=costa, radice=.5, prof_=prof_)
    def frangia(s, n, larga, punta, spinta=lambda x: 0., la=.016, giri=2, scarto=.006, prof_=(.45, .90, 1, .95, .78, .50, .10), nasce=lambda x: 0.):
        """Ciocche appuntite che scendono sulla fronte: punta(x) = a che quota finiscono, spinta(x) = quanto scivolano di lato."""
        fr = lambda x: -.1695 + 6.2 * x * x
        for k in range(giri):
            m = n if k == 0 else n - 3
            for i in range(m): x = (-1 + 2 * (i + .5) / m) * larga * (1 - .08 * k) + s.j(.002); e = spinta(x); x0 = nasce(x); z = punta(x) + s.j(scarto) + .004 * k; s.sciolta([(x0 + x * .50, -.130, 1.822), (x0 + (x - x0) * .80 + e * .25, fr(x) + .012 - .002 * k, 1.8245), (x * 1.04 + e * .70, fr(x * 1.02 + e * .6) - .001 - .003 * k, 1.803), (x * 1.06 + e, fr(x + e) + .003 - .003 * k, z)], la * s.u(.70, 1.25) * (1 - .35 * k), None if k else int(s.u(0, 6)), prof_=list(prof_))
    # ---------------------------------------------------------------- sciolti
    def sciolti(s, riga, fine, pari=False, davanti=.92, file=((34, .026, .000, 1.), (28, .024, .005, .94), (22, .020, .010, .86)), schiude=0., dentro=.0, n=12, alto=.004, dietro=.036):
        """Partono dalla riga (scarto di lato), passano sulla testa e cadono. fine(phi) = quota delle punte; dopo il collo le ciocche davanti stanno davanti alla spalla e le altre vanno sulla schiena."""
        zo = s.giu(V(0, 0, 1.742))[2]; muro = [s.ts] + ([s.vesti] if s.vesti else [])
        for r_, (m, la, su, lu) in enumerate(file):
            for i in range(m):
                f = -1 + 2 * (i + .5) / m; f += s.j(.6 / m); l = 1 if f > 0 else -1; ph = l * (davanti + (math.pi - davanti) * (1 - abs(f)) ** .92); w = abs(ph); zf = fine(w) + (s.j(.004) if pari else s.u(-.022, .012)); zf = zo + (zf - zo) * lu
                y0 = np.interp(w, [.8, 1.3, 2.2, math.pi], [-.128, -.095, -.030, dietro]) + s.j(.008); d0 = norm(s.giu(V(riga + l * .003, y0, 1.90)) - s.O); th1 = s.th(ph, 1.742); d1 = verso(ph, th1); an = math.acos(np.clip(d0 @ d1, -1, 1)); P = []
                for t in np.linspace(0, 1, 9) ** .9:
                    d = norm((math.sin((1 - t) * an) * d0 + math.sin(t * an) * d1) / max(math.sin(an), 1e-4)); rp = s.pelle(d); r = raggio(s.tc, s.O, d, maxd=.3) or rp; P.append(s.O + d * (max(r, rp) + .001 + (su + alto * liscio(.3, 1, t)) * liscio(0, .5, t) + .003 * math.sin(math.pi * t) * s.u(.5, 1.5)))
                e = P[-1]; r1 = math.hypot(e[0], e[1]); p1 = math.atan2(abs(e[0]), -e[1]); k0 = len(P); zz = np.linspace(e[2], zf, 9)[1:]; basso = .55 + .30 * liscio(davanti, 1.25, w) if w < 1.25 else 2.30 + (math.pi - 2.30) * (w - 1.25) / (math.pi - 1.25); on = s.u(0, 6.28); r = r1
                for k, z in enumerate(zz):
                    q = (k + 1) / 8; g = liscio(1.665, 1.545, z); fi = p1 + (basso - p1) * g + .035 * math.sin(on + 7 * q) * q; dr = V(math.sin(fi) * l, -math.cos(fi), 0); r = r1 * (1 - .16 * liscio(1.70, 1.56, z)) + .006 * math.sin(on + 5 * q) * q + schiude * q ** 2 - dentro * q ** 3; o = max([raggio(x, V(0, .0, z), dr, maxd=.4, ultimo=True) or 0 for x in muro]); P.append(dr * max(r, o + .005 + su * .8) + V(0, 0, z))
                P = np.array(P); P[k0:-1] = (P[k0 - 1:-2] + 2 * P[k0:-1] + P[k0 + 1:]) / 4; P = np.vstack([P[:k0 - 1:2] if k0 > 11 else P[:k0 - 1], curva(P[k0 - 1:], n - 5)])
                def pe(t, p): k = float(liscio(1.68, 1.56, p[2])); a = .80 * float(liscio(1.60, 1.48, p[2])); return {'head': 1 - .9 * k, 'capelli_nuca': .9 * k * (1 - a), 'spine_03': .9 * k * a} if p[1] > -.02 else {'head': 1 - .9 * k, 'capelli_ciuffo': .25 * k * (1 - a), 'spine_03': .9 * k - .25 * k * (1 - a)}
                s.posa(P, la * s.u(.75, 1.30), None if r_ else int(s.u(0, 5)), pe, costa=.24, verso_=np.stack([P[:, 0], P[:, 1] + .01, np.maximum(0, P[:, 2] - e[2]) * 2.2], 1), prof_=[.30, .85, 1, 1, .96, .86, .40] if pari else [.20, .85, 1, .96, .74, .42, .05])
    def scriminatura(s, riga, m=8, larga=.021, alto=.005):
        """Le ciocche che dalla riga scendono lungo la fronte e girano dietro la tempia: senza, davanti si vedeva la cuffia nuda a triangolo."""
        for l in (1, -1):
            for i in range(m):
                k = i / (m - 1); p0 = riga / .12 + l * .02; a = verso(p0, s.orlo(p0) * (.52 + .46 * k)); ph = l * (.92 - .42 * k); b = verso(ph, s.orlo(ph) * (.74 + .19 * k)); f = l * (1.62 - .22 * k); e = verso(f, s.th(f, 1.752 + .010 * k)); P = []
                for t in np.linspace(0, 1, 9): d = norm((1 - t) ** 2 * a + 2 * t * (1 - t) * (b * 1.2) + t * t * e); P.append(s.O + d * (max(raggio(s.tc, s.O, d, maxd=.3) or 0, s.pelle(d)) + .002 + (alto + .0008 * i) * math.sin(math.pi * min(1, .10 + t)) + s.u(0, .0012)))
                s.posa(np.array(P), larga * s.u(.9, 1.2), None, TESTA, costa=.22, prof_=[.55, .95, 1, 1, .92, .7, .15])
    # ---------------------------------------------------------------- corti a punte
    def corti(s, lunghi=(.052, .088), quante=125, alza=(.009, .030), vortice=(math.pi, .42), avanti=.9):
        """Corti e mossi: le ciocche escono a raggiera da un punto dietro la sommità, coprono la testa a tegola e si staccano in punta."""
        C = verso(*vortice); R = []
        for i in range(quante * 2):
            z = 1 - 1.75 * (i + .5) / (quante * 2); a = i * 2.39996; d = V(math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z); ph = math.atan2(d[0], -d[1]); th = math.acos(z)
            if th < s.orlo(ph, .002): R.append((float(-(d @ C)), d, ph, th / s.orlo(ph)))
        for o, d, ph, f in sorted(R, key=lambda x: x[0], reverse=True):      # prima il basso, poi la cima: ogni fila copre la radice di quella sotto
            g = d - C; g = norm(g - d * (g @ d)); lat = np.cross(d, g); g = norm(g + lat * s.j(.42) + V(.25 * (abs(ph) < .9), -avanti * liscio(1.6, .4, abs(ph)), 0) * .5); g = norm(g - d * (g @ d)); L = s.u(*lunghi) * (1 - .45 * liscio(.72, .98, f) * (abs(ph) > 1.2)) * (1 - .50 * liscio(.45, .80, f) * (abs(ph) < 1.1)); al = s.u(*alza) * (1 - .8 * liscio(.60, .95, f) * (abs(ph) > .9)); p = d; P = []; cu = s.j(.5)
            for t in np.linspace(0, 1, 7):
                r = max(raggio(s.tc, s.O, p, maxd=.3) or 0, s.pelle(p) + .0015); P.append(s.O + p * (r + .0045 * liscio(0, .3, t) + al * t ** 1.8)); g = norm(g + lat * cu / 6); g = norm(g - p * (g @ p)); p = norm(p + g * L / 6 / .10)
            s.posa(P, s.u(.020, .038), None, lambda t, p: {'head': 1 - .5 * t * (p[2] > 1.80), 'capelli_alto': .5 * t * (p[2] > 1.80)}, costa=.36, radice=.40, chiusa=s.rs.rand() < .4)
    # ---------------------------------------------------------------- treccia
    def treccia(s, K, pesi, larga=.021, lobi=17, code=9):
        """Una treccia lungo la curva K: lobi che si accavallano a destra e a sinistra, e in fondo un ciuffo legato col cordone."""
        P = curva(K, 120); T = norm(np.gradient(P, axis=0)); R = norm(P - s.O * V(1, 1, 0) - V(0, 0, 1) * P[:, 2:]); B = norm(np.cross(T, R)); N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); passo = 104 / (lobi + 1); w = lambda i: larga * np.interp(i / 120, [0, .10, .5, .9, 1], [.80, 1, 1, .72, .60])
        for i in range(lobi):
            l = 1 if i % 2 else -1; a = i * passo * .97; q = []
            for t in np.linspace(0, 1, 8): k = min(119, a + t * passo * 3.0); k0 = int(k); x = l * math.cos(t * math.pi * .98); q.append(P[k0] + B[k0] * x * w(k) * .62 + N[k0] * w(k) * (.42 * math.sin(math.pi * min(1, t * 1.15)) - .12))
            s.posa(q, w(a) * 1.30, int(s.u(0, 5)), pesi, costa=.50, chiusa=True, cen=P[int(min(119, a + 1.5 * passo))] - N[int(min(119, a + 1.5 * passo))] * .035, prof_=[.45, .92, 1, 1, .95, .80, .35])
        o = P[107]; ax = -T[107]
        for i in range(code): a = i * 2.39996; r = math.sqrt((i + .5) / code); lt = (B[107] * math.cos(a) + N[107] * math.sin(a)) * r; L = s.u(.050, .085); s.posa([o + lt * .007 + T[107] * L * t + lt * .016 * math.sin(math.pi * min(1, t * .8)) for t in np.linspace(0, 1, 6)], s.u(.013, .020), None, pesi, costa=.4, chiusa=i % 2 == 0, cen=o - T[107] * .05, radice=.5)
        s.cordone(o, ax, R=.0115, giri=(-1, 0, 1), capi=(), pesi=pesi(1., o), r=.0042)
    def basette(s, sotto=1.0):
        """Basette aderenti davanti alle orecchie: fili che convergono a metà mandibola."""
        for l in (-1, 1):
            for y0, z0, y1, z1, lg in ((-.104, 1.792, -.088, 1.738, .013), (-.068, 1.786, -.073, 1.730, .012), (-.095, 1.796, -.083, 1.720, .016), (-.076, 1.794, -.077, 1.711, .015), (-.086, 1.798, -.079, 1.699, .017)):
                P = []
                for t in np.linspace(0, 1, 9):
                    y, z = y0 + (y1 - y0) * t ** .8, z0 + (z1 - z0) * t * sotto; r = .2 - (raggio(s.ts, V(l * .2, y, z), (-l, 0, 0), maxd=.3) or .13); x = r + .0033
                    if P and r > abs(P[-1][0]) + .0035: x = abs(P[-1][0])
                    P.append(V(l * x, y, z))
                s.posa(P, lg, costa=.16, radice=.8)

def rettangoli(pz, lato, lav):
    """Dove stanno nell'immagine i capelli del taglio di base: da lì il gioco li riconosce."""
    json.dump({p.nome: [round(x / lato, 5) for x in (p.rett[0] - 4, p.rett[1] - 4, p.rett[0] + p.rett[2] + 4, p.rett[1] + p.rett[3] + 4)] for p in pz if p.nome in PEZZI}, open(lav + '/rett.json', 'w')); 
    for nome, file in (('emblema', 'emblema'), ('fibb_a_l', 'fibbie')): e = next(p for p in pz if p.nome == nome).rett; json.dump([round(x / lato, 5) for x in (e[0] - 1, e[1] - 1, e[0] + e[2] + 1, e[1] + e[3] + 1)], open(f'{lav}/{file}.json', 'w'))      # nei livelli leggeri il drago della schiena ha i suoi triangoli e le fibbie piccole non ci sono (finisci.mjs)
def aggiungi(rg, tagli, pz, lato, ao, mats, cordone='legaccio'):
    """Le maglie taglio_1 e taglio_2 nel file di lavoro: ogni pezzo prende il posto nell'immagine del suo omonimo di base. cordone: chi presta il rosso, se la base non ha un legaccio."""
    base = {p.nome: p for p in pz}
    for k, q in enumerate(tagli, 1):
        for p in q:
            b = base.get(p.nome) or base[cordone]; b = b.gemello or b; u = p.uv - p.uv.min(0); p.uv, p.dim = (p.uv, V(.24, .12)) if p.nome == 'capelli' else (u, np.maximum(u.max(0), 1e-3)); p.rett, p.gemello = b.rett, None
        if any(not p.alfa for p in q): rg.versi(q)
        ob = rg.mesh(f'taglio_{k}', q, lato, ao, mats); ob.data.uv_layers.remove(ob.data.uv_layers['cottura']); print('taglio', k, {p.nome: sum(len(f) - 2 for f in p.f) for p in q})
