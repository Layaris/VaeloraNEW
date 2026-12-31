"""Busto, cinture e bracciali: gilet, bavero, corsetto, cinta con la belva, bracciali con il muso in rilievo. Misure e pittura dalla tavola."""
import math
import numpy as np
from geo import *
import disegni, scultura
from vestiti import anello, bordo_giu
def g_manica(z): return interp(z, [1.27, 1.300, 1.328, 1.367, 1.412, 1.470, 1.528, 1.580, 1.65], [.6, .30, .215, .190, .180, .180, .188, .201, .20])
def g_scollo(z): return interp(z, [1.355, 1.405, 1.445, 1.482, 1.524, 1.58, 1.60], [-.05, .006, .027, .046, .067, .084, .088])
def campo_gilet(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; a = g_manica(z) - x; s = np.where(y < .0, x - g_scollo(z), 1.0); n = np.where(z > 1.606, np.hypot(x, y - .005) - .070, 1.0); return np.minimum.reduce([a, s, n, z - 1.10])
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
    g = Pezzo('gilet', vs[orig], f2, uv2 * math.sqrt(a3 / au), 'gilet', None, 1.05); g.pesi = {n: w[orig] for n, w in c.w.items() if w[orig].max() > .001}; ritaglia(g, campo_gilet(g.v)); c.t_gilet = bvh(vs, c.f); c.vs = vs; pz.append(g)
    def W(p): p.pesi = c.pesi(p.v); return p
    def su(P): return vicino(c.t_gilet, np.asarray(P, float))[0]
    # bavero e collo in piedi: un nastro solo, cuoio nero con filo rosso, davanti incrociato
    A = [(-.030, -.15, 1.322), (-.010, -.15, 1.352), (.012, -.15, 1.380), (.032, -.15, 1.408), (.052, -.145, 1.445), (.070, -.13, 1.484), (.081, -.09, 1.532), (.080, -.040, 1.576), (.077, .010, 1.597), (.068, .048, 1.606), (.041, .071, 1.614), (0, .078, 1.617)]
    A = su(curva(A, 42))
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    piedi = liscio(1.52, 1.59, A[:, 2])[:, None]; NA = vicino(c.t_gilet, A)[1]; In = norm(np.cross(norm(np.gradient(A, axis=0)), NA)); In = -In if In[16] @ V(-1, 0, 0) < 0 else In; alto, fuori = V(0, 0, 1), norm(np.stack([A[:, 0], A[:, 1], 0 * A[:, 0]], 1)); nu = 6; Q0 = np.zeros((len(A), nu, 3))
    for j in range(nu):
        t = j / (nu - 1); Cg, Ng = vicino(c.t_gilet, A + In * (.031 * t)); petto = Cg + Ng * (.0075 + .004 * max(0, t - .5)); s_ = A + alto * ((.028 + .018 * liscio(.045, -.05, A[:, 1:2])) * t) + fuori * (.001 - .013 * t + .003 * math.sin(math.pi * t)); s_ = s_ + V(0, -.014, 0) * (t * liscio(.06, -.09, A[:, 1]))[:, None]; Q0[:, j] = petto * (1 - piedi) + s_ * piedi
    tz = np.linspace(0, 1, len(A)); zz = A[:, 2]; ty = lambda z: float(np.interp(z, zz, tz))
    for lato, s in (('l', 1), ('r', -1)):
        Q = Q0.copy(); Q[:, :, 0] *= s
        if s > 0: Q[:, :, 1] -= .008 * liscio(1.45, 1.39, Q[:, :, 2])
        p = griglia('bavero_' + lato, Q, 'bavero', inverti=s > 0, angolo=70, dens=1.2); p = W(doppio(p, .005))
        if s < 0: p.gemello = [q for q in pz if q.nome == 'bavero_l'][0]
        pz.append(p)
    B = A - In * .016; B = su(B[int((A[:, 0] < -.016).sum()):int(len(A) * .87)][::2])
    b = nastro('fascia_petto_l', B, .023, c.t_gilet, 'cuoio_d', alto=.0055, nu=4); W(b); pz += [b, b.specchia('fascia_petto_r')]
    # giromanica: rosso fuori, cuoio nero dentro
    gg = g_manica(g.v[:, 2]); bd = [i for i in range(len(g.v)) if g.v[i, 0] > .15 and abs(gg[i] - g.v[i, 0]) < .004 and g.v[i, 2] > 1.28]; C = V(0, .0, 1.445); ang = np.array([math.atan2(g.v[i, 2] - C[2], -(g.v[i, 1] - C[1])) for i in bd]); o = np.argsort(ang); pp = g.v[np.array(bd)[o]]; an = ang[o]; th = np.linspace(-math.pi, math.pi, 40, endpoint=False); ext = lambda k: np.interp(th, np.r_[an - 2*np.pi, an, an + 2*np.pi], np.r_[pp[:, k], pp[:, k], pp[:, k]]); R = np.stack([ext(0), ext(1), ext(2)], 1)
    for _ in range(4): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
    m = W(nastro('giromanica_l', R, .027, c.t_gilet, 'giromanica', alto=.0050, dentro=.005, nu=3, chiuso=True)); pz += [m, m.specchia('giromanica_r')]
    # giogo di cuoio sotto il colletto, a mezzaluna con la punta in mezzo (nono giro: come nella tavola da dietro); a sinistra la fascia d'oro ricamata dalla spalla ai lombi, a destra una cinghia nera con la fibbia
    m_ = (A[:, 1] > -.025); Am, Im = A[m_], In[m_]; Am, Im = np.vstack([Am, Am[-2::-1] * V(-1, 1, 1)]), np.vstack([Im, Im[-2::-1] * V(-1, 1, 1)]); s_ = np.linspace(-1, 1, 25); q_ = np.linspace(-1, 1, len(Am)); L_ = lambda M: np.stack([np.interp(s_, q_, M[:, k]) for k in range(3)], 1); Am, Im = L_(Am), L_(Im)
    lg = .012 + .034 * (1 - np.abs(s_)) ** .55 + .010 * np.maximum(0, 1 - np.abs(s_) / .14); G = np.zeros((25, 6, 3))
    for j, (t, h) in enumerate(((-.10, .004), (.15, .0095), (.45, .0085), (.80, .0085), (1.0, .0085), (1.02, -.002))): C_, N_ = vicino(c.t_gilet, Am - Im * (lg * t)[:, None]); G[:, j] = C_ + N_ * h
    y_ = griglia('giogo', G, 'giogo', dens=1.3, angolo=50); orienta(y_, vicino(c.t_gilet, y_.v)[1]); pz.append(W(y_))
    k_ = su(curva([(.118, .02, 1.60), (.134, .06, 1.575), (.140, .10, 1.52), (.137, .11, 1.44), (.136, .10, 1.36), (.146, .08, 1.30), (.152, .06, 1.262), (.156, .055, 1.226)], 26))
    pz.append(W(nastro('broccato', k_, .027, c.t_gilet, 'broccato', alto=.0082, nu=4, dens=1.35))); pz.append(W(nastro('spallaccio', k_ * V(-1, 1, 1), .024, c.t_gilet, 'spallaccio', alto=.0098, nu=4, dens=1.0)))
    # emblema della schiena, in bronzo scuro
    nx, nz = 80, 75; D = scultura.emblema(); U, T = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz)); X, Z = (U - .5) * .264, 1.590 - T * .246; H, M = disegni.campiona(D['h'], nz, nx), disegni.campiona(D['m'], nz, nx); P = su(np.stack([X.ravel(), np.full(nx * nz, .16), Z.ravel()], 1)); Y0 = P[:, 1].reshape(nz, nx); Y = Y0.copy()
    for _ in range(6): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    e = griglia('emblema', np.stack([X, np.maximum(Y, Y0 - .001) + .006 + H * .046, Z], -1), 'emblema', dens=2.0, angolo=80); e.att['tav'] = np.stack([U.ravel(), T.ravel()], 1); ritaglia(e, M.ravel() - .5); bordo_giu(e, V(0, -.012, 0)); pz.append(W(e))
    # borchia della spallina, letta dal ritaglio del petto
    for lato, s in (('l', 1), ('r', -1)):
        cc = su([(s * .142, -.12, 1.488)]); nn = vicino(c.t_gilet, cc)[1][0]; cc = cc[0]; ux = norm(np.cross(V(0, 0, 1), nn)); uz = np.cross(nn, ux); rr, aa = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 2 * np.pi, 21), indexing='ij'); hh = .013 * np.sqrt(np.maximum(0, 1 - rr ** 2 * .8)) + .004 - .02 * (rr > .99)
        b = griglia('borchia_' + lato, cc + (ux * np.cos(aa)[..., None] + uz * np.sin(aa)[..., None]) * rr[..., None] * .026 + nn * hh[..., None], 'borchia', uv=np.stack([.03 + .03 * rr * np.cos(aa), .03 - .03 * rr * np.sin(aa)], -1), dens=2.0)
        orienta(b, np.tile(nn, (len(b.v), 1)))
        # ventaglio a cinque raggi sopra la borchia, come le spille della tavola
        t_ = np.linspace(-1.12, 1.12, 11); k_ = np.arange(11) % 2; R_ = np.stack([.020 + 0 * t_, np.where(k_, .058 - .010 * np.abs(t_), .034)], 0); hf = np.stack([np.where(k_, .014, .007), np.where(k_, .012, .006)], 0); xy = np.stack([np.sin(t_) * R_, np.cos(t_) * R_], -1)
        fv = griglia('raggi_' + lato, cc + ux * xy[..., :1] + uz * xy[..., 1:] + nn * hf[..., None], 'raggi', uv=xy + .06, dens=2.0, angolo=30); orienta(fv, np.tile(nn, (len(fv.v), 1)))
        if s < 0: fv.gemello = [p for p in pz if p.nome == 'raggi_l'][0]
        pz.append(W(fv))
        if s < 0: b.gemello = [p for p in pz if p.nome == 'borchia_l'][0]
        pz.append(W(b))

def cinture(c, pz):
    def W(p): p.pesi = c.pesi(p.v); return p
    t = c.t_gilet; fr = lambda th: math.exp(-(((th + math.pi) % (2 * math.pi) - math.pi) / .62) ** 2)
    k = nastro('corpetto', anello(t, 1.222, 52), .112, t, 'corpetto', alto=.007, nu=6, chiuso=True, bombato=.004, dens=1.1); pz.append(W(k)); c.t_cor = bvh_pezzi(k)
    # cinghia alta: sale verso il centro, sui fianchi scende e passa sotto le cinghie incrociate della schiena
    a = np.linspace(-2.05, 2.05, 34); Q = []
    for th in a:
        z = 1.252 + .055 * math.exp(-(th / .95) ** 2) - .004 * abs(th); d = (math.sin(th), -math.cos(th), 0); Q.append(V(*d) * (max(raggio(q_, (0, 0, z + h), d) or .12 for q_ in (t, c.t_cor) for h in (-.012, 0, .012)) + .0065) + V(0, 0, z))      # sopra il corsetto, non solo sopra il gilet: sul fianco ci finiva sotto e pareva strappata (tredicesimo giro)
    for i, (lu, p_) in enumerate(((.036, np.array(Q)),)): b = nastro('cintura_alta', p_, lu, t, 'cuoio_d', alto=.011, dentro=-.003, nu=4, dens=1.1); pz.append(W(b))
    d = V(0, -1, 0); cc = V(0, 0, 1.306) + d * (raggio(t, (0, 0, 1.306), d) + .016); rr, aa = np.meshgrid(np.linspace(0, 1, 6), np.linspace(0, 2 * np.pi, 19), indexing='ij'); hh = .010 * np.sqrt(np.maximum(0, 1 - rr ** 2 * .8)) + .003 - .016 * (rr > .99)
    q = griglia('borchia_c', cc + np.stack([np.cos(aa) * rr * .019, -hh, np.sin(aa) * rr * .023], -1), 'borchia', uv=np.stack([.03 + .03 * rr * np.cos(aa), .03 - .03 * rr * np.sin(aa)], -1), dens=1.4); orienta(q, np.tile(d, (len(q.v), 1))); pz.append(W(q))
    k = curva([(.150, .06, 1.53), (.115, .09, 1.49), (.05, .09, 1.42), (-.045, .09, 1.335), (-.105, .08, 1.285), (-.150, .045, 1.250)], 24)
    for nome, m in (('croce_a', V(-1, 1, 1)),): q = nastro(nome, vicino(t, k * m)[0], .034, t, 'cuoio_d', alto=.006, nu=4, dens=1.0); pz.append(W(q))
    q = nastro('croce_b', vicino(t, k)[0], .034, t, 'cuoio_d', alto=.0035, nu=4, dens=1.0); pz.insert(len(pz) - 1, W(q))      # l'altra cinghia passa sotto: insieme fanno la X
    # riparo dei lombi: cuoio ad arco con due gradini ai lati, orlo di metallo
    U, T = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 6)); ab = np.abs(U); cima = np.where(ab < .52, 1.322 - .030 * (ab / .52) ** 2, 1.292 - .012 * liscio(.52, .56, ab) - .022 * (ab - .52)); Z = cima + (1.226 - cima) * T; an = math.pi + U * .98; G = np.zeros((6, 25, 3))
    for j in range(6):
        for i_ in range(25): d = (math.sin(an[j, i_]), -math.cos(an[j, i_]), 0); G[j, i_] = V(*d) * ((raggio(t, (0, 0, Z[j, i_]), d) or .13) + .0125 + .0075 * T[j, i_]) + V(0, 0, Z[j, i_])
    q = griglia('lombare', G, 'lombare', dens=1.1, angolo=50); orienta(q, np.stack([np.sin(an), -np.cos(an), 0 * an], -1).reshape(-1, 3)); pz.append(W(doppio(q, .006)))
    pz.append(W((nastro('fascia_rossa', anello(c.t_cor, 1.216, 52), .024, c.t_cor, 'rosso', alto=.004, nu=4, chiuso=True, bombato=.007, dens=1.0))))
    k = W((nastro('cintura', anello(c.t_cor, 1.187, 56), .050, c.t_cor, 'cintura', alto=.012, dentro=.0, nu=5, chiuso=True, dens=1.2))); pz.append(k); c.t_cin = bvh_pezzi(k)
    # fibbia a testa di belva
    D = scultura.belva(); n = 58; w, h, zc = .186, .200, 1.186; cy = -raggio(c.t_cin, (0, 0, zc), (0, -1, 0), ultimo=True); U, V_ = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); X, Z = (U - .5) * w, zc + h * .53 - V_ * h; H = disegni.sfoca(disegni.campiona(D['h'], n, n), 1.0); M = disegni.campiona(D['m'], n, n); Y = cy - .009 + X ** 2 * 1.8 - H * .052 - .024 * np.exp(-(X / .036) ** 2 - ((V_ - .60) / .15) ** 2)      # il muso esce davvero dalla cinta
    p = griglia('fibbia', np.stack([X, Y, Z], -1), 'fibbia', uv=np.stack([U * w, V_ * h], -1), dens=2.6, angolo=80, inverti=True); p.att['tav'] = np.stack([U.ravel(), V_.ravel()], 1); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .03, 0)); p.pesi = {'pelvis': np.full(len(p.v), .5), 'spine_01': np.full(len(p.v), .5)}; pz.append(p)
    # grembiule di cuoio a punta sotto la fibbia
    u, v = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(0, 1, 6)); zz = 1.150 - v * (.078 * (1 - np.abs(u)) + .030); xx = u * .100; yy = cy + .004 + xx ** 2 * 2.4 - v * .040
    q = griglia('punta', np.stack([xx, yy, zz], -1), 'punta', inverti=True, dens=1.5); q = doppio(q, .006); q.pesi = {'pelvis': np.ones(len(q.v))}; pz.append(q)

# ------------------------------------------------------------------ bracciali
RB = [(1.10, .0665), (1.16, .064), (1.3, .058), (1.5, .051), (1.7, .0445), (1.86, .040), (2.0, .040)]
def bracciali(c, pz):
    A, B = c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]; d = norm(B - A); Lg = np.linalg.norm(B - A); av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); fu = np.cross(d, av); fu = -fu if fu[0] < 0 else fu; x, y = fu, np.cross(d, fu); c.avamb = (A, d, Lg, x, y); T = np.linspace(1.10, 1.99, 16); a = np.linspace(-math.pi, math.pi, 27); K = np.array(RB); R = np.interp(T, K[:, 0], K[:, 1]); R = R + .003 * ((T > 1.17) & (T < 1.27)) + .003 * (T > 1.84)
    C = A + d * Lg * (T - 1)[:, None]; dire = av * np.cos(a)[:, None] + fu * np.sin(a)[:, None]
    def pesi_av(p): t = ((p.v - A) @ d) / Lg; m = liscio(.90, 1.06, t) * .75; p.pesi = {'lowerarm_l': 1 - m, 'hand_l': m}; return p
    b = griglia('bracciale_l', C[:, None] + dire[None] * R[:, None, None], 'bracciale', dens=1.2, angolo=70); b.att['tav'] = np.stack([np.repeat((T - T[0]) / (T[-1] - T[0]), 27), np.tile(a / (2 * math.pi) + .5, 16)], 1); orienta(b, np.tile(dire, (16, 1))); L = [pesi_av(b)]
    # piastra col muso: segue il bracciale sul lato esterno, costola al centro, ali in cima e sul polso
    nu, nv = 21, 41; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); H = disegni.campiona(scultura.muso()['h'], nv, nu)
    G = np.zeros((nv, nu, 3)); mez = interp(W[:, 0], [0, .09, .25, .42, .6, .8, .9, 1], [.30, .92, 1.18, .95, .92, .98, 1.15, .95])
    for j in range(nv):
        t = 1.0 + 1.0 * W[j, 0]; r0 = np.interp(max(t, 1.1), K[:, 0], K[:, 1]) + .007; o = A + d * Lg * (t - 1); muso = math.exp(-((W[j, 0] - .27) / .15) ** 2)
        for i in range(nu): u = U[j, i]; q = u * mez[j] + .34; r = r0 + .004 * max(0, 1 - abs(u) * 1.6) + .010 * muso * max(0, 1 - u * u) + .042 * H[j, i] + .007 * liscio(.14, 0, W[j, 0]) + .005 * liscio(.80, 1, W[j, 0]) ** 2; G[j, i] = o + (fu * math.cos(q) + av * math.sin(q)) * r
    p = griglia('placca_l', G, 'placca', dens=1.9, angolo=60); p.att['tav'] = np.stack([U.ravel() * .5 + .5, W.ravel()], 1); orienta(p, np.tile(fu, (len(p.v), 1))); ritaglia(p, np.minimum(interp(W.ravel(), [0, .04, 1], [.4, 1.02, 1.02]) - np.abs(U.ravel()), 1)); L.append(pesi_av(doppio(p, .005)))
    # mano: placca sul dorso
    H0, _ = c.ossa['hand_l']; M = c.ossa['middle_01_l'][0]; dm = norm(M - H0); Lm = np.linalg.norm(M - H0); lat = norm(c.ossa['index_01_l'][0] - c.ossa['pinky_01_l'][0]); lat = norm(lat - dm * (lat @ dm)); su = np.cross(lat, dm); su = -su if su @ x < 0 else su; c.mano = (H0, dm, Lm, lat, su); nu, nv = 9, 7; G = np.zeros((nv, nu, 3))
    for j, t in enumerate(np.linspace(-.12, .88, nv)):
        for i, u in enumerate(np.linspace(-1, 1, nu)):
            o = H0 + dm * Lm * t + lat * u * .036; h = c.t.ray_cast(Vector(o + su * .09), Vector(-su), .2); q = np.array(h[0]) if h[0] is not None else o; q = o if (q - o) @ su < 0 else q; G[j, i] = q + su * (.0045 + .003 * (1 - u * u) + .006 * max(0, .1 - t))
    for _ in range(3): G[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 4
    U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); p = griglia('dorso_l', G, 'dorso', dens=1.7, angolo=50); orienta(p, np.tile(su, (len(p.v), 1))); ritaglia(p, interp(W.ravel(), [0, .5, .85, 1], [1.05, .98, .85, .5]) - np.abs(U.ravel())); p = doppio(p, .004); p.pesi = {'hand_l': np.ones(len(p.v))}; L.append(p)
    # fibbie vere sulle tre cinghie, tra il muso e l'interno del polso
    from gambe import fibbietta
    for i, (q, w, h) in enumerate(((.14, .030, .026), (.52, .026, .024), (.86, .026, .024))):
        t = T[0] + q * (T[-1] - T[0]); g = 1.50; n = fu * math.cos(g) + av * math.sin(g); f = fibbietta(f'fibb_{"fgh"[i]}_l', A + d * Lg * (t - 1) + n * (np.interp(t, T, R) + .0042), n, d, w, h, .0026); f.gemello = [p for p in pz if p.nome == 'fibb_a_l'][0]; f.uv = f.gemello.uv.copy(); L.append(pesi_av(f))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
    for p in pz:
        while p.gemello is not None and p.gemello.gemello is not None: p.gemello = p.gemello.gemello
