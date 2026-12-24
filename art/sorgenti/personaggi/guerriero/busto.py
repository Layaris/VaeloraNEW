"""Busto, cinture e bracciali: gilet, bavero, corsetto, cinta con la belva, bracciali con il muso in rilievo. Misure e pittura dalla tavola."""
import math
import numpy as np
from geo import *
import foto, disegni
from vestiti import anello, bordo_giu
G5 = lambda x, y: (x / 5, y / 5)                    # ingrandimento usato per misurare petto e bracciale
F4 = lambda x, y: (120 + x / 4, y / 4)
R3 = lambda x, y: (x / 3, y / 3)
P3 = lambda x, y: (x / 3 - 334, y / 3)
STOFFA = dict(base='tela', largo=.06, quota=.55, tono=.20, alto=.0016, forma=.0034, oro=.9, satura=1.05, guadagno=1.0)
CUOIO = dict(base='cuoio', largo=.05, quota=.5, tono=.19, alto=.0018, forma=.0022, oro=1, satura=1.05, guadagno=1.05)
PSI = math.radians(25)
def g_manica(z): return interp(z, [1.27, 1.300, 1.325, 1.36, 1.40, 1.45, 1.50, 1.55, 1.62], [.6, .30, .215, .190, .180, .180, .188, .201, .20])
def g_scollo(z): return interp(z, [1.30, 1.36, 1.42, 1.466, 1.524, 1.58, 1.60], [-.05, .008, .036, .058, .080, .094, .10])
def campo_gilet(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; a = g_manica(z) - x; s = np.where(y < .0, x - g_scollo(z), 1.0); n = np.where(z > 1.585, np.hypot(x, y - .005) - .066, 1.0); return np.minimum.reduce([a, s, n, z - 1.10])
def tavola(p, retro=1.0, nome='fronte+'):
    """Coordinate sulla tavola per tutto ciò che sta attorno al tronco: fronte di tre quarti (specchiato sui due lati) e schiena."""
    P = p.v; N = normali_vertici(P, p.f); x, yf, z = P[:, 0], -P[:, 1], P[:, 2]; xo = np.abs(x); no = np.where(x > 0, N[:, 0], -N[:, 0])
    s = interp(z, [1.0, 1.10, 1.19, 1.25, 1.32, 1.42, 1.50, 1.56], [480, 470, 431, 460, 495, 400, 410, 430]); X = 325 - s * (xo * math.cos(PSI) - yf * math.sin(PSI)); Y = interp(z, [1.0, 1.10, 1.135, 1.19, 1.32, 1.555, 1.62], [362, 322, 308, 287, 218, 130, 104])
    foto.segna(p, nome, X, Y, np.clip(-N[:, 1] * math.cos(PSI) + no * math.sin(PSI) + .1, 0, 1))
    foto.segna(p, 'retro', 166.5 - x * 402, interp(z, [1.0, 1.10, 1.135, 1.19, 1.32, 1.555, 1.62], [358, 319, 305, 284, 226, 133, 99]), np.clip(N[:, 1] + .05, 0, 1) * retro); return p
def striscia(p, forma, nome, K, w=1.0, giro=False):
    """Un nastro letto lungo il suo percorso: K righe (t lungo il nastro, bordo a, bordo b) sulla bozza."""
    nv, nu = forma; T, U = np.meshgrid(np.linspace(0, 1, nv), np.linspace(0, 1, nu), indexing='ij'); X, Y = foto.riga(T.ravel(), K)(U.ravel()); n = len(p.v) // (nv * nu); foto.segna(p, nome, np.tile(X, n), np.tile(Y, n), np.tile(np.broadcast_to(w, T.shape).ravel(), n)); return p

def busto(c, pz):
    tieni = [i for i, q in enumerate(c.f) if 1.06 < c.v[list(q)].mean(0)[2] < 1.66 and abs(c.v[list(q)].mean(0)[0]) < .30]; v2, uv2, f2, k = [], [], [], {}
    for i in tieni:
        q = []
        for vi, li in zip(c.f[i], c.loop[i]):
            u = c.uvl[li].uv; key = (vi, round(u.x, 5), round(u.y, 5))
            if key not in k: k[key] = len(v2); v2.append(c.v[vi]); uv2.append((u.x, u.y))
            q.append(k[key])
        f2.append(tuple(q))
    uv2 = np.array(uv2); orig = np.array([a[0] for a in k]); vs = liscia(c.v, c.f, 10, .5); n = normali_vertici(vs, c.f); vs = vs + n * .013
    a3 = sum(np.linalg.norm(np.cross(c.v[q[1]] - c.v[q[0]], c.v[q[2]] - c.v[q[0]])) for q in (c.f[i] for i in tieni)); d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]; au = sum(abs(d2(uv2[q[1]] - uv2[q[0]], uv2[q[2]] - uv2[q[0]])) for q in f2)
    g = Pezzo('gilet', vs[orig], f2, uv2 * math.sqrt(a3 / au), 'gilet', None, 1.05, dipinto=STOFFA); g.pesi = {n: w[orig] for n, w in c.w.items() if w[orig].max() > .001}; ritaglia(g, campo_gilet(g.v)); c.t_gilet = bvh(vs, c.f); c.vs = vs; tavola(g); pz.append(g)
    def W(p): p.pesi = c.pesi(p.v); return p
    def su(P): return vicino(c.t_gilet, np.asarray(P, float))[0]
    # bavero e collo in piedi: un nastro solo, cuoio nero con filo rosso, davanti incrociato
    A = [(.010, -.15, 1.300), (.040, -.15, 1.360), (.068, -.14, 1.42), (.090, -.12, 1.468), (.102, -.08, 1.530), (.099, -.035, 1.562), (.091, .012, 1.584), (.076, .052, 1.596), (.045, .080, 1.606), (0, .088, 1.608)]
    A = su(curva(A, 36))
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    piedi = liscio(1.52, 1.59, A[:, 2])[:, None]; NA = vicino(c.t_gilet, A)[1]; In = norm(np.cross(norm(np.gradient(A, axis=0)), NA)); In = -In if In[10] @ V(-1, 0, 0) < 0 else In; alto, fuori = V(0, 0, 1), norm(np.stack([A[:, 0], A[:, 1], 0 * A[:, 0]], 1)); nu = 6; Q0 = np.zeros((len(A), nu, 3))
    for j in range(nu):
        t = j / (nu - 1); Cg, Ng = vicino(c.t_gilet, A + In * (.038 * t)); petto = Cg + Ng * (.0075 + .004 * max(0, t - .5)); s_ = A + alto * (.064 * t) + fuori * (.002 - .013 * t + .003 * math.sin(math.pi * t)); s_ = s_ + V(0, -.014, 0) * (t * liscio(.06, -.09, A[:, 1]))[:, None]; Q0[:, j] = petto * (1 - piedi) + s_ * piedi
    tz = np.linspace(0, 1, len(A)); zz = A[:, 2]; ty = lambda z: float(np.interp(z, zz, tz))
    KF = [(0, *G5(905, 850), *G5(985, 870)), (ty(1.36), *G5(880, 770), *G5(938, 720)), (ty(1.42), *G5(770, 560), *G5(850, 545)), (ty(1.468), *G5(660, 340), *G5(735, 350)), (ty(1.525), *G5(520, 175), *G5(632, 190)), (ty(1.56), *G5(420, 110), *G5(560, 80)), (ty(1.58), *G5(370, 30), *G5(505, 5)), (1, *G5(360, 14), *G5(490, 0))]
    KR = [(0, *R3(395, 352), *R3(400, 305)), (ty(1.57), *R3(395, 350), *R3(402, 308)), (ty(1.595), *R3(430, 352), *R3(430, 302)), (1, *R3(503, 352), *R3(503, 300))]
    for lato, s in (('l', 1), ('r', -1)):
        Q = Q0.copy(); Q[:, :, 0] *= s
        if s > 0: Q[:, :, 1] -= .008 * liscio(1.40, 1.34, Q[:, :, 2])
        p = griglia('bavero_' + lato, Q, 'bavero', inverti=s > 0, angolo=70, dens=1.2, dipinto=dict(CUOIO, tono=.125, satura=1.25)); die = liscio(1.555, 1.585, np.repeat(zz[:, None], nu, 1)); striscia(p, (len(A), nu), 'petto-e-bordi', KF, 1 - die); striscia(p, (len(A), nu), 'retro', KR, die); p = W(doppio(p, .005))
        if s < 0: p.gemello = [q for q in pz if q.nome == 'bavero_l'][0]
        pz.append(p)
    B = A - In * .016; B = su(B[:int(len(A) * .86)][::2]); KB = [(0, *G5(840, 890), *G5(905, 860)), (.2, *G5(775, 760), *G5(850, 710)), (.42, *G5(690, 570), *G5(770, 540)), (.65, *G5(600, 400), *G5(680, 370)), (.85, *G5(510, 270), *G5(590, 245)), (1, *G5(435, 140), *G5(500, 140))]
    b = nastro('fascia_petto_l', B, .030, c.t_gilet, 'cuoio_d', alto=.0055, nu=4, dipinto=dict(CUOIO, tono=.20)); q0 = b.v.reshape(len(B), 6, 3); al = q0[len(B) // 2, 0, 0] > q0[len(B) // 2, -1, 0]; striscia(b, (len(B), 6), 'petto-e-bordi', KB if al else [(t, c_, d, a, b_) for t, a, b_, c_, d in KB]); W(b); pz += [b, b.specchia('fascia_petto_r')]
    # giromanica: rosso fuori, cuoio nero dentro
    gg = g_manica(g.v[:, 2]); bd = [i for i in range(len(g.v)) if g.v[i, 0] > .15 and abs(gg[i] - g.v[i, 0]) < .004 and g.v[i, 2] > 1.28]; C = V(0, .0, 1.445); ang = np.array([math.atan2(g.v[i, 2] - C[2], -(g.v[i, 1] - C[1])) for i in bd]); o = np.argsort(ang); pp = g.v[np.array(bd)[o]]; an = ang[o]; th = np.linspace(-math.pi, math.pi, 40, endpoint=False); ext = lambda k: np.interp(th, np.r_[an - 2*np.pi, an, an + 2*np.pi], np.r_[pp[:, k], pp[:, k], pp[:, k]]); R = np.stack([ext(0), ext(1), ext(2)], 1)
    for _ in range(4): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
    m = W(nastro('giromanica_l', R, .027, c.t_gilet, 'giromanica', alto=.0050, dentro=.005, nu=3, chiuso=True)); pz += [m, m.specchia('giromanica_r')]
    # emblema della schiena, in bronzo scuro
    n = 40; d = disegni.emblema(); X, Z = np.meshgrid(np.linspace(-.109, .109, n), np.linspace(1.553, 1.312, n)); H = disegni.campiona(d['h'], n, n); M = disegni.campiona(d['m'], n, n); P = su(np.stack([X.ravel(), np.full(n*n, .16), Z.ravel()], 1)); Y = P[:, 1].reshape(n, n)
    for _ in range(6): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    e = griglia('emblema', np.stack([X, np.maximum(Y, P[:, 1].reshape(n, n) - .001) + .003 + H * .016, Z], -1), 'emblema', dens=1.9, angolo=80); foto.segna(e, 'retro', 210 - (X.ravel() + .109) / .218 * 88, 134 + (1.553 - Z.ravel()) / .241 * 96, 1); e.extra['dipinto'] = dict(base='ferro', largo=.05, quota=.35, tono=.23, alto=.0026, forma=.0034, rampa='oro', guadagno=.86); ritaglia(e, M.ravel() - .5); pz.append(W(e))
    # borchia della spallina, letta dal ritaglio del petto
    for lato, s in (('l', 1), ('r', -1)):
        cc = su([(s * .142, -.12, 1.470)]); nn = vicino(c.t_gilet, cc)[1][0]; cc = cc[0]; ux = norm(np.cross(V(0, 0, 1), nn)); uz = np.cross(nn, ux); rr, aa = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 2 * np.pi, 21), indexing='ij'); hh = .013 * np.sqrt(np.maximum(0, 1 - rr ** 2 * .8)) + .004 - .02 * (rr > .99)
        b = griglia('borchia_' + lato, cc + (ux * np.cos(aa)[..., None] + uz * np.sin(aa)[..., None]) * rr[..., None] * .026 + nn * hh[..., None], 'borchia', uv=np.stack([.03 + .03 * rr * np.cos(aa), .03 - .03 * rr * np.sin(aa)], -1), dens=2.0, dipinto=dict(base='ferro', largo=.05, quota=.3, tono=.27, alto=.0018, forma=.002, rampa='oro', guadagno=.9)); foto.segna(b, 'petto-e-bordi', 84.5 + (rr * np.cos(aa)).ravel() * 15.5, 75 - (rr * np.sin(aa)).ravel() * 16, 1)
        if s < 0: b.gemello = [p for p in pz if p.nome == 'borchia_l'][0]
        pz.append(W(b))

def cinture(c, pz):
    def W(p): p.pesi = c.pesi(p.v); return p
    t = c.t_gilet; fr = lambda th: math.exp(-(((th + math.pi) % (2 * math.pi) - math.pi) / .62) ** 2)
    k = nastro('corpetto', anello(t, 1.222, 52), .112, t, 'corpetto', alto=.007, nu=6, chiuso=True, bombato=.004, dens=1.1, dipinto=dict(CUOIO, tono=.16)); pz.append(W(tavola(k))); c.t_cor = bvh_pezzi(k)
    # cinghia alta: sale verso il centro, sui fianchi scende e passa sotto le cinghie incrociate della schiena
    a = np.linspace(-2.05, 2.05, 34); Q = []
    for th in a:
        z = 1.252 + .055 * math.exp(-(th / .95) ** 2) - .004 * abs(th); d = (math.sin(th), -math.cos(th), 0); Q.append(V(*d) * ((raggio(t, (0, 0, z), d) or .13) + .006) + V(0, 0, z))
    for i, (lu, p_) in enumerate(((.036, np.array(Q)),)): b = nastro('cintura_alta', p_, lu, t, 'cuoio_d', alto=.011, dentro=-.003, nu=4, dens=1.1, dipinto=dict(CUOIO, tono=.21)); pz.append(W(tavola(b, .6)))
    k = curva([(.150, .06, 1.53), (.115, .09, 1.49), (.05, .09, 1.42), (-.045, .09, 1.335), (-.105, .08, 1.285), (-.150, .045, 1.250)], 24)
    for nome, m in (('croce_a', V(-1, 1, 1)),): q = nastro(nome, vicino(t, k * m)[0], .034, t, 'cuoio_d', alto=.006, nu=4, dens=1.0, dipinto=dict(CUOIO, tono=.20)); pz.append(W(tavola(q)))
    q = nastro('croce_b', vicino(t, curva([(.02, .1, 1.335), (.07, .09, 1.305), (.115, .075, 1.275), (.150, .045, 1.250)], 10))[0], .032, t, 'cuoio_d', alto=.006, nu=4, dens=1.0, dipinto=dict(CUOIO, tono=.20)); pz.append(W(tavola(q)))
    pz.append(W(tavola(nastro('fascia_rossa', anello(c.t_cor, 1.216, 52), .024, c.t_cor, 'rosso', alto=.004, nu=4, chiuso=True, bombato=.007, dens=1.0, dipinto=dict(STOFFA, tono=.20, oro=0)))))
    k = W(tavola(nastro('cintura', anello(c.t_cor, 1.187, 56), .050, c.t_cor, 'cintura', alto=.012, dentro=.0, nu=5, chiuso=True, dens=1.2, dipinto=dict(CUOIO, tono=.18)))); pz.append(k); c.t_cin = bvh_pezzi(k)
    # fibbia a testa di belva
    d = disegni.fibbia(); n = 40; w, h, zc = .190, .202, 1.190; cy = -raggio(c.t_cin, (0, 0, zc), (0, -1, 0), ultimo=True); X, Z = np.meshgrid(np.linspace(-w/2, w/2, n), np.linspace(zc + h * .53, zc - h * .47, n)); H = disegni.campiona(d['h'], n, n); M = disegni.campiona(d['m'], n, n); Y = cy - .002 + (X ** 2) * 1.8 - H * .042; U, V_ = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n))
    p = griglia('fibbia', np.stack([X, Y, Z], -1), 'fibbia', uv=np.stack([U * w, V_ * h], -1), dens=2.5, angolo=80, inverti=True, dipinto=dict(base='ferro', largo=.07, quota=.45, tono=.36, alto=.0026, forma=.0030, rampa='oro')); foto.segna(p, 'fibbia', (113 + U * 105).ravel(), (16 + V_ * 117).ravel(), 1); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .03, 0)); p.pesi = {'pelvis': np.full(len(p.v), .5), 'spine_01': np.full(len(p.v), .5)}; pz.append(p)
    # grembiule di cuoio a punta sotto la fibbia
    u, v = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(0, 1, 6)); zz = 1.150 - v * (.078 * (1 - np.abs(u)) + .030); xx = u * .100; yy = cy + .004 + xx ** 2 * 2.4 - v * .040
    q = griglia('punta', np.stack([xx, yy, zz], -1), 'punta', inverti=True, dens=1.5, dipinto=dict(CUOIO, tono=.21)); foto.segna(q, 'fibbia', 180 + xx.ravel() * 640, 161 - (zz.ravel() - 1.042) * 700, 1); q = doppio(q, .006); q.pesi = {'pelvis': np.ones(len(q.v))}; pz.append(q)

# ------------------------------------------------------------------ bracciali
BRA = {'fronte': [(1.12, *F4(160, 1008), *F4(356, 1130)), (1.3, *F4(100, 1080), *F4(346, 1178)), (1.5, *F4(80, 1175), *F4(290, 1255)), (1.7, *F4(76, 1262), *F4(248, 1312)), (1.85, *F4(58, 1340), *F4(224, 1385)), (2.0, *F4(35, 1425), *F4(212, 1436))],
       'retro': [(1.12, *R3(70, 790), *R3(218, 850)), (1.3, *R3(48, 868), *R3(205, 905)), (1.5, *R3(52, 935), *R3(186, 962)), (1.7, *R3(45, 990), *R3(158, 1008)), (1.85, *R3(36, 1035), *R3(143, 1040)), (2.0, *R3(32, 1066), *R3(140, 1060))],
       'profilo': [(1.12, *P3(1112, 822), *P3(1238, 812)), (1.3, *P3(1110, 865), *P3(1262, 860)), (1.5, *P3(1130, 930), *P3(1275, 920)), (1.7, *P3(1155, 985), *P3(1290, 975)), (1.85, *P3(1166, 1030), *P3(1300, 1018)), (2.0, *P3(1195, 1058), *P3(1295, 1046))]}
RB = [(1.10, .061), (1.16, .0595), (1.3, .056), (1.5, .051), (1.7, .0455), (1.86, .042), (2.0, .043)]
PLA = [(0, *P3(1146, 768), *P3(1180, 768)), (.09, *P3(1118, 805), *P3(1228, 800)), (.25, *P3(1108, 855), *P3(1256, 850)), (.42, *P3(1120, 905), *P3(1240, 895)), (.6, *P3(1146, 950), *P3(1264, 935)), (.8, *P3(1163, 1000), *P3(1287, 985)), (.9, *P3(1160, 1036), *P3(1300, 1020)), (1, *P3(1195, 1062), *P3(1292, 1046))]
def bracciali(c, pz):
    from gambe import viste_tonde
    A, B = c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]; d = norm(B - A); Lg = np.linalg.norm(B - A); av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); fu = np.cross(d, av); fu = -fu if fu[0] < 0 else fu; x, y = fu, np.cross(d, fu); c.avamb = (A, d, Lg, x, y); T = np.linspace(1.10, 1.99, 16); a = np.linspace(-math.pi, math.pi, 27); K = np.array(RB); R = np.interp(T, K[:, 0], K[:, 1]); R = R + .003 * ((T > 1.17) & (T < 1.27)) + .003 * (T > 1.84)
    C = A + d * Lg * (T - 1)[:, None]; dire = av * np.cos(a)[:, None] + fu * np.sin(a)[:, None]
    def pesi_av(p): t = ((p.v - A) @ d) / Lg; m = liscio(.90, 1.06, t) * .75; p.pesi = {'lowerarm_l': 1 - m, 'hand_l': m}; return p
    b = griglia('bracciale_l', C[:, None] + dire[None] * R[:, None, None], 'bracciale', dens=1.2, angolo=70, dipinto=dict(CUOIO, tono=.165)); viste_tonde(b, np.repeat(T, 27), np.tile(a, 16), BRA); orienta(b, np.tile(dire, (16, 1))); L = [pesi_av(b)]
    # piastra col muso: segue il bracciale sul lato esterno, costola al centro, ali in cima e sul polso
    nu, nv = 17, 29; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); Kp = foto.dentro('profilo', PLA); Xp, Yp = foto.riga(W.ravel(), Kp)(.5 + .5 * U.ravel()); I = foto.lum(foto.leggi('profilo', Xp, Yp)).reshape(nv, nu); H = np.clip((np.log(I + .05) - foto.sfoca(np.log(I + .05), 5)) * .5 + .4, 0, 1)
    G = np.zeros((nv, nu, 3)); mez = interp(W[:, 0], [0, .09, .25, .42, .6, .8, .9, 1], [.30, .92, 1.18, .95, .92, .98, 1.15, .95])
    for j in range(nv):
        t = 1.0 + 1.0 * W[j, 0]; r0 = np.interp(max(t, 1.1), K[:, 0], K[:, 1]) + .007; o = A + d * Lg * (t - 1); muso = math.exp(-((W[j, 0] - .27) / .15) ** 2)
        for i in range(nu): u = U[j, i]; q = u * mez[j] + .05; r = r0 + .006 * max(0, 1 - abs(u) * 1.6) + .013 * muso * max(0, 1 - u * u) + .010 * H[j, i] + .007 * liscio(.14, 0, W[j, 0]) + .005 * liscio(.80, 1, W[j, 0]) ** 2; G[j, i] = o + (fu * math.cos(q) + av * math.sin(q)) * r
    p = griglia('placca_l', G, 'placca', dens=1.9, angolo=60, dipinto=dict(base='ferro', largo=.05, quota=.40, tono=.27, alto=.0022, forma=.0026, rampa='bronzo')); foto.segna(p, 'profilo', Xp, Yp, 1); orienta(p, np.tile(fu, (len(p.v), 1))); ritaglia(p, np.minimum(interp(W.ravel(), [0, .04, 1], [.4, 1.02, 1.02]) - np.abs(U.ravel()), 1)); L.append(pesi_av(doppio(p, .005)))
    # mano: placca sul dorso
    H0, _ = c.ossa['hand_l']; M = c.ossa['middle_01_l'][0]; dm = norm(M - H0); Lm = np.linalg.norm(M - H0); lat = norm(c.ossa['index_01_l'][0] - c.ossa['pinky_01_l'][0]); lat = norm(lat - dm * (lat @ dm)); su = np.cross(lat, dm); su = -su if su @ x < 0 else su; c.mano = (H0, dm, Lm, lat, su); nu, nv = 9, 7; G = np.zeros((nv, nu, 3))
    for j, t in enumerate(np.linspace(-.12, .88, nv)):
        for i, u in enumerate(np.linspace(-1, 1, nu)):
            o = H0 + dm * Lm * t + lat * u * .036; h = c.t.ray_cast(Vector(o + su * .09), Vector(-su), .2); q = np.array(h[0]) if h[0] is not None else o; q = o if (q - o) @ su < 0 else q; G[j, i] = q + su * (.008 + .004 * (1 - u * u) + .006 * max(0, .1 - t))
    for _ in range(3): G[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 4
    U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); p = griglia('dorso_l', G, 'dorso', dens=1.7, angolo=50, dipinto=dict(CUOIO, tono=.17)); X, Y = foto.riga(W.ravel(), [(0, *P3(1206, 1068), *P3(1305, 1050)), (.5, *P3(1214, 1095), *P3(1322, 1085)), (1, *P3(1224, 1122), *P3(1318, 1112))])(.5 + .5 * U.ravel()); foto.segna(p, 'profilo', X, Y, 1); orienta(p, np.tile(su, (len(p.v), 1))); ritaglia(p, interp(W.ravel(), [0, .5, .85, 1], [1.05, .98, .85, .5]) - np.abs(U.ravel())); p = doppio(p, .004); p.pesi = {'hand_l': np.ones(len(p.v))}; L.append(p)
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
