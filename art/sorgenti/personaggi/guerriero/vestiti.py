"""Tutti i pezzi del Guerriero, ricavati dal corpo vero: gusci, nastri posati, stoffe con pieghe, piastre in rilievo.
Convenzione: z in alto, fronte verso -Y, sinistra del personaggio = +X. I pezzi _r sono lo specchio dei _l."""
import math
import numpy as np
from geo import *
import disegni, braccia, foto

OSSA_EXTRA = {}   # nome: (padre, testa, coda)

class Corpo:
    def __init__(s, ob, ao):
        me = ob.data; s.ob, s.ao = ob, ao
        s.v = np.array([p.co[:] for p in me.vertices]); s.f = [tuple(p.vertices) for p in me.polygons]
        s.uvl = me.uv_layers[0].data; s.loop = [tuple(p.loop_indices) for p in me.polygons]
        s.ossa = {b.name: (np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}
        nomi = [g.name for g in ob.vertex_groups]; s.w = {n: np.zeros(len(s.v)) for n in nomi}
        for i, p in enumerate(me.vertices):
            for g in p.groups: s.w[nomi[g.group]][i] = g.weight
        s.t = bvh(s.v, s.f)
    def pesi(s, P):
        """Pesi del corpo nel punto più vicino."""
        n = len(P); nomi = list(s.w); M = np.stack([s.w[k] for k in nomi], 1); R = np.zeros((n, len(nomi)))
        for i, p in enumerate(P):
            h = s.t.find_nearest(Vector(p)); q = s.f[h[2]]; d = np.linalg.norm(s.v[list(q)] - np.array(h[0]), axis=1); k = 1 / (d + 1e-4) ** 2
            R[i] = (M[list(q)] * k[:, None]).sum(0) / k.sum()
        R /= np.maximum(R.sum(1, keepdims=True), 1e-9)
        return {k: R[:, j] for j, k in enumerate(nomi) if R[:, j].max() > 1e-3}

def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p

# ------------------------------------------------------------------ busto
def g_manica(z): return interp(z, [1.30, 1.335, 1.36, 1.40, 1.45, 1.50, 1.55, 1.62], [.6, .262, .222, .194, .186, .192, .203, .20])
def g_scollo(z): return interp(z, [1.27, 1.29, 1.40, 1.50, 1.56, 1.60], [-.05, 0, .038, .070, .092, .11])
def campo_gilet(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    a = g_manica(z) - x; s = np.where(y < .0, x - g_scollo(z), 1.0)
    n = np.where(z > 1.57, np.hypot(x, y - .005) - .074, 1.0)
    return np.minimum.reduce([a, s, n, z - 1.10])

def busto(c, pz):
    tieni = []
    for i, q in enumerate(c.f):
        m = c.v[list(q)].mean(0)
        if 1.06 < m[2] < 1.66 and abs(m[0]) < .30: tieni.append(i)
    v2, uv2, f2, k = [], [], [], {}
    for i in tieni:
        q = []
        for vi, li in zip(c.f[i], c.loop[i]):
            u = c.uvl[li].uv; key = (vi, round(u.x, 5), round(u.y, 5))
            if key not in k: k[key] = len(v2); v2.append(c.v[vi]); uv2.append((u.x, u.y))
            q.append(k[key])
        f2.append(tuple(q))
    v2, uv2 = np.array(v2), np.array(uv2); orig = np.array([a[0] for a in k])
    # lisciatura del guscio: la stoffa pesante fa ponte sopra i muscoli
    vs = liscia(c.v, c.f, 10, .5); n = normali_vertici(vs, c.f); vs = vs + n * .013
    a3 = sum(np.linalg.norm(np.cross(c.v[q[1]] - c.v[q[0]], c.v[q[2]] - c.v[q[0]])) for q in (c.f[i] for i in tieni))
    d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]
    au = sum(abs(d2(uv2[q[1]] - uv2[q[0]], uv2[q[2]] - uv2[q[0]])) for q in f2); k_uv = math.sqrt(a3 / au)
    g = Pezzo('gilet', vs[orig], f2, uv2 * k_uv, 'gilet', None, 1.0)
    g.pesi = {n: w[orig] for n, w in c.w.items() if w[orig].max() > .001}
    ritaglia(g, campo_gilet(g.v))
    c.t_gilet = bvh(vs, c.f); c.vs = vs; pz.append(g)
    def W(p): p.pesi = c.pesi(p.v); return p
    def su_gilet(P): C, _ = vicino(c.t_gilet, np.asarray(P, float)); return C
    # collo alto e bavero in un solo pezzo: aderente sul petto, in piedi intorno alla nuca
    A = [(.0, -.14, 1.225), (.012, -.14, 1.285), (.050, -.14, 1.375), (.082, -.10, 1.465), (.106, -.05, 1.54), (.108, .0, 1.583), (.088, .05, 1.60), (.045, .082, 1.612), (0, .09, 1.615)]
    A = su_gilet(curva(A, 34))
    for _ in range(3): A[1:-1] = (A[:-2] + 2 * A[1:-1] + A[2:]) / 4
    piedi = liscio(1.50, 1.60, A[:, 2])[:, None]; _, NA = vicino(c.t_gilet, A)
    In = norm(np.cross(norm(np.gradient(A, axis=0)), NA))
    if In[10] @ V(-1, 0, 0) < 0: In = -In
    alto = V(0, 0, 1); fuori = norm(np.stack([A[:, 0], A[:, 1], 0 * A[:, 0]], 1))
    nu = 6; G = np.zeros((len(A), nu, 3))
    for j in range(nu):
        t = j / (nu - 1); petto = A + In * (.040 * t); Cg, Ng = vicino(c.t_gilet, petto); petto = Cg + Ng * (.007 + .004 * max(0, t - .5))
        su = A + alto * (.060 * t) + fuori * (.004 + .004 * t + .007 * math.sin(math.pi * t) - .006 * t * t)
        su = su + V(0, -.018, 0) * (t * liscio(.06, -.09, A[:, 1]))[:, None]
        G[:, j] = petto * (1 - piedi) + su * piedi
    for lato, s in (('l', 1), ('r', -1)):
        Q = G.copy(); Q[:, :, 0] *= s
        if s > 0: Q[:, :, 1] -= .008 * liscio(1.36, 1.30, Q[:, :, 2])
        pz.append(W(doppio(griglia('bavero_' + lato, Q, 'bavero', inverti=s > 0, angolo=70), .005, True)))
    # seconda fascia di cuoio bruno, accanto al bavero
    B = curva([(.030, -.14, 1.225), (.048, -.14, 1.285), (.088, -.13, 1.375), (.120, -.09, 1.465), (.138, -.04, 1.535), (.140, .02, 1.565), (.130, .07, 1.56)], 22)
    l = W(nastro('fascia_petto_l', su_gilet(B), .036, c.t_gilet, 'cuoio_borchie', alto=.0055, nu=4)); pz += [l, l.specchia('fascia_petto_r')]
    # bordo del giromanica
    bd = [i for i in range(len(g.v)) if g.v[i, 0] > .15 and abs(g_manica(g.v[i, 2]) - g.v[i, 0]) < .004 and g.v[i, 2] > 1.30]
    C = V(0, .0, 1.455); ang = np.array([math.atan2(g.v[i, 2] - C[2], -(g.v[i, 1] - C[1])) for i in bd]); o = np.argsort(ang); pp = g.v[np.array(bd)[o]]; an = ang[o]
    th = np.linspace(-math.pi, math.pi, 40, endpoint=False); ext = lambda k: np.interp(th, np.r_[an - 2*np.pi, an, an + 2*np.pi], np.r_[pp[:, k], pp[:, k], pp[:, k]])
    R = np.stack([ext(0), ext(1), ext(2)], 1)
    for _ in range(4): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
    m = W(nastro('giromanica_l', R, .034, c.t_gilet, 'giromanica', alto=.006, dentro=.004, nu=4, chiuso=True)); pz += [m, m.specchia('giromanica_r')]
    # gallone oro della spallina e cinghie incrociate sulla schiena
    S = curva([(.17, .075, 1.50), (.178, .085, 1.42), (.172, .085, 1.35), (.155, .07, 1.27)], 14)
    s = W(nastro('gallone_l', su_gilet(S), .022, c.t_gilet, 'gallone', alto=.004, nu=3)); pz += [s, s.specchia('gallone_r')]
    k = W(nastro('croce_a', su_gilet(curva([(.150, .06, 1.53), (.09, .09, 1.46), (.0, .09, 1.37), (-.09, .09, 1.28), (-.135, .06, 1.225)], 20)), .030, c.t_gilet, 'cuoio_borchie', alto=.006, nu=4)); pz.append(k)
    k2 = k.specchia('croce_b'); k2.v = k2.v + V(0, -.002, 0); pz.append(k2)
    # emblema della schiena
    n = 40; d = disegni.emblema(); X, Z = np.meshgrid(np.linspace(-.145, .145, n), np.linspace(1.545, 1.255, n)); H = disegni.campiona(d['h'], n, n); M = disegni.campiona(d['m'], n, n)
    P = su_gilet(np.stack([X.ravel(), np.full(n*n, .16), Z.ravel()], 1)); Y = P[:, 1].reshape(n, n)
    for _ in range(6): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    P = np.stack([X.ravel(), np.maximum(Y.ravel(), P[:, 1] - .001) + .004 + H.ravel() * .020, Z.ravel()], 1)
    e = griglia('emblema', P.reshape(n, n, 3), 'emblema', uv=np.stack(np.meshgrid(np.linspace(0, .29, n), np.linspace(0, .29, n)), -1), dens=2.0, angolo=80)
    ritaglia(e, M.ravel() - .5); pz.append(W(e))
    # borchia tonda delle spalline
    for lato, s in (('l', 1), ('r', -1)):
        cc = su_gilet([(s * .148, -.12, 1.475)]); _, nn = vicino(c.t_gilet, cc); cc, nn = cc[0], nn[0]; ux = norm(np.cross(V(0, 0, 1), nn)); uz = np.cross(nn, ux)
        r = np.linspace(0, 1, 7); a = np.linspace(0, 2 * np.pi, 21); rr, aa = np.meshgrid(r, a, indexing='ij')
        hh = .012 * np.sqrt(np.maximum(0, 1 - rr ** 2 * .8)) + .003 - .02 * (rr > .99)
        G = cc + (ux * np.cos(aa)[..., None] + uz * np.sin(aa)[..., None]) * rr[..., None] * .027 + nn * hh[..., None]
        b = griglia('borchia_' + lato, G, 'borchia', uv=np.stack([.03 + .03 * rr * np.cos(aa), .03 - .03 * rr * np.sin(aa)], -1), dens=2.0, inverti=False)
        if s < 0: b.gemello = [p for p in pz if p.nome == 'borchia_l'][0]
        pz.append(W(b))

# ------------------------------------------------------------------ cinture, fibbia, corda
def anello(t, z, n=48, fuori=0.0, piu=None, ultimo=False):
    P = np.zeros((n, 3))
    for i, th in enumerate(np.linspace(0, 2 * np.pi, n, endpoint=False)):
        d = (math.sin(th), -math.cos(th), 0); o = (0, .0, z if piu is None else z + piu(th)); r = raggio(t, o, d, ultimo=ultimo) or .13
        P[i] = np.array(o) + np.array(d) * (r + fuori)
    return P
def bordo_giu(p, d):
    """Aggiunge una fascetta sul contorno aperto, spinta verso d: il rilievo ha un fianco vero."""
    e = {}
    for q in p.f:
        for i in range(len(q)):
            a, b = q[i], q[(i+1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    n = len(p.v); us = sorted({a for ab in e for a in ab}); m = {a: n + i for i, a in enumerate(us)}
    p.v = np.vstack([p.v, p.v[us] + d]); p.uv = np.vstack([p.uv, p.uv[us]]); p.f += [(b, a, m[a], m[b]) for a, b in e]
    if p.pesi: p.pesi = {k: np.r_[w, w[us]] for k, w in p.pesi.items()}
    p.att = {k: np.concatenate([a, a[us]]) for k, a in p.att.items()}; return p
def cinture(c, pz):
    def W(p): p.pesi = c.pesi(p.v); return p
    t = c.t_gilet
    fr = lambda th: math.exp(-(((th + math.pi) % (2 * math.pi) - math.pi) / .55) ** 2)
    di = lambda th: math.exp(-((th - math.pi) / .8) ** 2)
    pz.append(W(nastro('corpetto', anello(t, 1.205, 48), .135, t, 'corpetto', alto=.007, nu=6, chiuso=True, bombato=.004)))
    c.t_cor = bvh_pezzi(pz[-1])
    pz.append(W(nastro('cintura_alta', anello(c.t_cor, 1.255, 48, piu=lambda th: .022 * fr(th) + .006 * di(th)), .040, c.t_cor, 'cuoio_borchie', alto=.006, nu=4, chiuso=True)))
    pz.append(W(nastro('fascia_rossa', anello(c.t_cor, 1.190, 48), .036, c.t_cor, 'treccia_piatta', alto=.006, nu=5, chiuso=True, bombato=.007)))
    k = W(nastro('cintura', anello(c.t_cor, 1.150, 52), .054, c.t_cor, 'cintura', alto=.013, dentro=.0, nu=4, chiuso=True)); pz.append(k)
    c.t_cin = bvh_pezzi(k)
    # fibbia a testa di belva
    d = disegni.fibbia(); n = 46; w, h = .200, .212; zc = 1.150; cy = -raggio(c.t_cin, (0, 0, 1.150), (0, -1, 0), ultimo=True)
    X, Z = np.meshgrid(np.linspace(-w/2, w/2, n), np.linspace(zc + h * .53, zc - h * .47, n)); H = disegni.campiona(d['h'], n, n); M = disegni.campiona(d['m'], n, n)
    Y = cy - .004 + (X ** 2) * 1.6 - H * .040
    p = griglia('fibbia', np.stack([X, Y, Z], -1), 'fibbia', uv=np.stack(np.meshgrid(np.linspace(0, w, n), np.linspace(0, h, n)), -1), dens=2.6, angolo=80, inverti=True)
    ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .03, 0)); pz.append(mescola(p, {'pelvis': .5, 'spine_01': .5}))
    # punta di cuoio sotto la fibbia
    u, v = np.meshgrid(np.linspace(-1, 1, 13), np.linspace(0, 1, 5)); zz = 1.115 - v * (.085 * (1 - np.abs(u)) + .035)
    xx = u * .115; yy = cy + .012 + xx ** 2 * 2.2 - v * .012
    pz.append(fissa(doppio(griglia('punta', np.stack([xx, yy, zz], -1), 'punta', inverti=True), .006), 'pelvis'))

def corda(c, pz):
    t = bvh_pezzi(*[p for p in pz if p.nome in ('calzone_l', 'calzone_r', 'corpetto')])
    P = anello(t, 1.106, 96, .012, lambda th: -.010 * math.cos(th) - .005 * math.sin(th * 2), True)
    for _ in range(4): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    T = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); N = norm(np.cross(T, V(0, 0, 1))); s = np.linspace(0, 1, 96, endpoint=False) * 2 * np.pi * 13
    fili = []
    for i in range(3):
        f = s + i * 2 * np.pi / 3; Q = P + N * (np.sin(2 * f) * .0055)[:, None] + V(0, 0, 1) * (np.sin(f) * .0115)[:, None]
        fili.append(tubo(f'treccia{i}', Q, .0095, 'corda', ns=6, chiuso=True))
    g = unisci('corda', fili); g.dens = .55; pz.append(mescola(g, {'pelvis': 1}))
    # nodi sul davanti: trifoglio di corda
    q = np.linspace(0, 2 * np.pi, 40, endpoint=False); K = np.stack([np.sin(q) + 2 * np.sin(2*q), np.sin(3*q) * .9, np.cos(q) - 2 * np.cos(2*q)], 1) * .0088
    for lato, th in (('l', .80), ('r', -.80)):
        i = int(round((th % (2 * np.pi)) / (2 * np.pi) * 96)) % 96; o = P[i]; n = norm(o * V(1, 1, 0)); ux = norm(np.cross(V(0, 0, 1), n))
        Q = o + n * .012 + ux * K[:, :1] + n * K[:, 1:2] + V(0, 0, 1) * K[:, 2:]
        nd = fissa(tubo('nodo_' + lato, Q, .0078, 'corda', ns=6, chiuso=True), 'pelvis'); nd.dens = .7
        if lato == 'r': nd.gemello = [p for p in pz if p.nome == 'nodo_l'][0]
        pz.append(nd); setattr(c, 'nodo_' + lato, (o + n * .02, n))

# ------------------------------------------------------------------ pantaloni
def pantaloni(c, pz):
    nz, nt = 34, 44; zz = np.concatenate([np.linspace(1.135, .70, 17), np.linspace(.70, .448, nz - 17 + 1)[1:]]); th = np.linspace(0, 2 * np.pi, nt + 1); R = np.zeros((nz, nt + 1)); C = np.zeros((nz, 3))
    rs = np.random.RandomState(4); fasi = rs.rand(6) * 6.28
    for j, z in enumerate(zz):
        cx = interp(z, [.45, .53, .9, 1.0, 1.135], [.163, .153, .118, .092, .075]); cy = interp(z, [.45, .53, .9, 1.02, 1.135], [-.005, -.012, .0, .005, -.02]); C[j] = (cx, cy, z)
        for i, a in enumerate(th[:-1]):
            r = raggio(c.t, C[j], (math.sin(a), -math.cos(a), 0), maxd=.4)
            if z > .80 and math.sin(a) < -.2: r = min(r or .2, cx / max(-math.sin(a), .2))
            R[j, i] = r if r and r < .3 else .09
    r = R[:, :-1]
    for _ in range(10): r = (np.roll(r, 1, 1) + 2 * r + np.roll(r, -1, 1)) / 4
    for _ in range(3): r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
    agio = interp(zz, [.448, .465, .49, .53, .58, .66, .78, .92, 1.03, 1.135], [.010, .018, .046, .062, .064, .050, .032, .018, .008, .003])[:, None] * (1 - .45 * liscio(.80, .60, zz)[:, None] * np.clip(np.cos(th[:-1]), 0, 1)[None] ** 2)
    A, Z = np.meshgrid(th[:-1], zz); pieg = np.zeros_like(A)
    for k, (m, am) in enumerate(((5, 1), (8, .7), (13, .45), (19, .25))):
        tw = A * m + fasi[k] + 1.6 * np.sin(Z * 13 + fasi[k]) + 5 * (Z - .6); pieg += am * (1 - np.abs(np.sin(tw / 2)) * 2)
    amp = interp(zz, [.448, .48, .53, .62, .78, 1.0, 1.135], [.006, .013, .011, .007, .0045, .003, .001])[:, None]
    r = r + agio + pieg * amp; r = np.concatenate([r, r[:, :1]], 1)
    G = C[:, None] + np.stack([np.sin(th)[None] * r, -np.cos(th)[None] * r, 0 * r], -1)
    G[:, :, 2] -= (.022 * liscio(.60, .52, zz) * liscio(.448, .475, zz))[:, None] * (1 + .5 * np.sin(th * 4 + 1))[None]      # sbuffo che ricade
    G[:, :, 0] = np.maximum(G[:, :, 0], np.where(zz > .845, .0005, .010 * liscio(.845, .80, zz))[:, None])
    p = griglia('calzone_l', G, 'pantaloni', dens=.62, angolo=180, inverti=True); z, x = p.v[:, 2], p.v[:, 0]
    pel = np.clip(liscio(.86, 1.04, z + .10 * np.clip(.08 - x, 0, .08) / .08), 0, 1); cal = liscio(.60, .47, z)
    mescola(p, {'pelvis': pel, 'thigh_l': (1 - pel) * (1 - cal), 'calf_l': (1 - pel) * cal}); pz += [p, p.specchia('calzone_r')]
    c.t_cal = bvh_pezzi(*pz[-2:]); c.t_cal_l = bvh_pezzi(pz[-2])

# ------------------------------------------------------------------ gambe: schinieri, ginocchiere, stivali
def gambe(c, pz):
    ax = lambda z: V(interp(z, [.077, .533], [.204, .153]), interp(z, [.077, .30, .533], [-.009, .004, -.02]), z)
    raggiera = lambda R: np.stack([np.sin(th) * R, -np.cos(th) * R, 0 * R], -1)
    nt = 26; th = np.linspace(0, 2 * np.pi, nt + 1); zz = np.linspace(.475, .105, 13); R = np.array([[raggio(c.t, ax(z), (math.sin(a), -math.cos(a), 0)) or .05 for a in th[:-1]] for z in zz])
    for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    R += interp(zz, [.105, .16, .40, .475], [.021, .014, .013, .020])[:, None]; R = np.c_[R, R[:, 0]]
    s = griglia('schiniere_l', np.array([ax(z) for z in zz])[:, None] + raggiera(R), 'schiniere', dens=1.0, inverti=True); L = [s]; ts = bvh_pezzi(s)
    pal = liscio(.13, .105, s.v[:, 2]) * .6; mescola(s, {'calf_l': 1 - pal, 'foot_l': pal})
    def rad(a, z, sopra=False):
        d = (math.sin(a), -math.cos(a), 0); r = raggio(ts, ax(z), d, ultimo=True) or .06
        return max(r, .85 * (raggio(c.t_cal_l, ax(z), d, maxd=.2, ultimo=True) or 0) + .15 * r) if sopra and z > .43 else r
    def piastra(nome, mat, contorno, rilievo, nu, nv, z0, z1, apre, off, dens, spess=.006, avanti=0):
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            z = z0 + (z1 - z0) * W[j, 0]
            for i in range(nu):
                a = U[j, i] * apre; r = rad(a, float(np.clip(z, .11, .56)), True) + off + rilievo(U[j, i], W[j, 0]); G[j, i] = ax(z) + V(math.sin(a) * r, -math.cos(a) * r - avanti * max(0, z - .53), 0)
        p = griglia(nome, G, mat, dens=dens, angolo=35, inverti=True); ritaglia(p, contorno(U.ravel(), W.ravel())); return fissa(doppio(p, spess), 'calf_l')
    # piastra della tibia: costa centrale, punta sul collo del piede
    L.append(piastra('tibia_l', 'tibia', lambda u, w: interp(w, [0, .12, .7, .86, .93, 1], [.75, .62, .55, .8, .5, -.05]) - np.abs(u),
        lambda u, w: .020 * max(0, 1 - abs(u) * 2.0) + .012 * liscio(.80, .97, w), 11, 15, .455, .095, 1.05, .006, 1.3))
    # ali della ginocchiera e scudo centrale
    L.append(piastra('ala_l', 'ala', lambda u, w: np.minimum(interp(np.abs(u), [0, .25, .45, .7, .86, 1], [.96, .80, .56, .66, .50, .38]) - w, w - interp(np.abs(u), [0, .4, .75, .9, 1], [.25, .2, .02, .10, .22])),
        lambda u, w: .008 * max(0, 1 - abs(u)) + .012 * abs(u) ** 2 * (1 - w), 15, 11, .530, .335, 1.45, .012, 1.5, avanti=.25))
    L.append(piastra('scudo_l', 'scudo', lambda u, w: interp(w, [0, .18, .45, .75, 1], [.05, .62, .95, .62, -.03]) - np.abs(u),
        lambda u, w: .026 * max(0, 1 - abs(u)) * max(0, 1 - abs(w - .42) * 1.3), 11, 11, .570, .365, .82, .026, 1.8, avanti=.42))
    aa = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    giro = lambda z, zr: np.array([ax(z) + V(math.sin(x), -math.cos(x), 0) * rad(x, zr) for x in aa])
    for n, z, l in (('cinghia_g1_l', .437, .030), ('cinghia_g2_l', .150, .026)): L.append(fissa(nastro(n, giro(z, z), l, ts, 'cinghia', alto=.006, nu=4, chiuso=True), 'calf_l'))
    L.append(fissa(nastro('risvolto_l', giro(.472, .468), .020, ts, 'corda', alto=.007, nu=3, chiuso=True, bombato=.004), 'calf_l'))
    # stivale: collo, tomaia, suola, puntale, talloniera, due cinghie
    yy = np.array([.082, .076, .06, .03, .0, -.03, -.06, -.09, -.12, -.15, -.18, -.21, -.235, -.252, -.262]); cx = interp(yy, [-.262, -.12, .08], [.206, .214, .203])
    hw = interp(yy, [-.262, -.252, -.235, -.21, -.17, -.12, -.06, .0, .05, .07, .082], [.010, .026, .039, .049, .056, .057, .050, .043, .038, .029, .010])
    ht = interp(yy, [-.262, -.25, -.22, -.18, -.13, -.08, -.04, .0, .05, .075, .082], [.030, .046, .062, .070, .086, .112, .132, .138, .130, .112, .07])
    a = np.linspace(0, np.pi, 15); e = .62; X = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; H = np.abs(np.sin(a)) ** .72
    G = np.stack([cx[:, None] + hw[:, None] * X, np.repeat(yy[:, None], 15, 1), .020 + (ht[:, None] - .020) * H], -1)
    def peso_piede(p):
        b = liscio(-.125, -.165, p.v[:, 1]); g = liscio(.105, .15, p.v[:, 2]); return mescola(p, {'ball_l': b * (1 - g), 'foot_l': (1 - b) * (1 - g), 'calf_l': g})
    L.append(peso_piede(griglia('tomaia_l', G, 'tomaia', dens=1.0, angolo=70, inverti=True)))
    G = np.array([ax(z) for z in np.linspace(.20, .095, 5)])[:, None] + raggiera(np.array([[(raggio(c.t, ax(z), (math.sin(q), -math.cos(q), 0)) or .04) + .007 for q in th] for z in np.linspace(.20, .095, 5)]).clip(0, .06)); L.append(peso_piede(griglia('caviglia_l', G, 'cuoio_nero', dens=.6, inverti=True)))
    m = 1.10; g1 = np.concatenate([np.stack([cx - hw * m - .002, yy * 1.015], 1), np.stack([cx + hw * m + .002, yy * 1.015], 1)[::-1]])
    cen = V(.208, -.09); S = np.array([np.c_[cen + (g1 - cen) * k, np.full(len(g1), z)] for z, k in [(0, .97), (.001, 1), (.024, 1), (.027, .93)]])
    S[:, :, 2] += np.where(S[:, :, 1] < -.19, (-.19 - S[:, :, 1]) * .16, 0); S[:, :, 2] += ((S[:, :, 1] > -.045) & (S[:, :, 1] < .02) & (S[:, :, 2] < .005)) * .009
    S = np.concatenate([S, S[:, :1]], 1); L.append(peso_piede(griglia('suola_l', S, 'suola', dens=.8, angolo=40, inverti=True)))
    n = len(g1); L.append(peso_piede(Pezzo('sotto_l', S[0, :-1], [(i, i + 1, n - 2 - i, n - 1 - i) for i in range(n // 2 - 1)], S[0, :-1, :2], 'suola', dens=.3)))
    def guscio(nome, mat, y0, y1, a0, a1, off, onda, nu=11, nv=5, dens=1.3):
        G = np.zeros((nv, nu, 3))
        for j, q in enumerate(np.linspace(0, 1, nv)):
            for i, al in enumerate(np.linspace(a0, a1, nu)):
                y = y0 + (y1 - y0) * q + onda * math.sin(al) * q; w, h, x0 = np.interp(-y, -yy, hw), np.interp(-y, -yy, ht), np.interp(-y, -yy, cx)
                G[j, i] = (x0 - np.sign(math.cos(al)) * abs(math.cos(al)) ** e * (w + off), y, .022 + (h - .020 + off) * max(0, math.sin(al)) ** .72)
        return peso_piede(doppio(griglia(nome, G, mat, dens=dens, angolo=50, inverti=y1 < y0), .004))
    L.append(guscio('puntale_l', 'puntale', -.1995, -.266, .0, math.pi, .006, .026))
    L.append(guscio('lamina1_l', 'lamina', -.150, -.205, .05, math.pi - .05, .005, .014, nv=4)); L.append(guscio('lamina2_l', 'lamina', -.095, -.155, .05, math.pi - .05, .006, .014, nv=4))
    L.append(guscio('talloniera_l', 'puntale', .040, .086, .0, math.pi, .005, 0))
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))

# ------------------------------------------------------------------ bracciali e mani
def bracciali(c, pz):
    A, B = c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]; d = norm(B - A); Lg = np.linalg.norm(B - A); x = norm(np.cross(d, V(0, 1, 0))); x = x if x[0] > 0 else -x; y = np.cross(d, x)
    c.avamb = (A, d, Lg, x, y); tt = np.linspace(.13, .93, 13); nt = 24; th = np.linspace(0, 2 * np.pi, nt + 1)
    R = np.array([[min(raggio(c.t, A + d * Lg * t, x * math.cos(a) + y * math.sin(a), maxd=.12) or .05, .075) for a in th[:-1]] for t in tt])
    for _ in range(4): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    for _ in range(2): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    R += interp(tt, [.13, .2, .8, .93], [.013, .009, .010, .012])[:, None]; R = np.c_[R, R[:, 0]]
    G = (A + d * Lg * tt[:, None])[:, None] + (x * np.cos(th)[:, None] + y * np.sin(th)[:, None])[None] * R[..., None]
    def pesi_av(p):
        t = ((p.v - A) @ d) / Lg; m = liscio(.90, 1.06, t) * .75; return mescola(p, {'lowerarm_l': 1 - m, 'hand_l': m})
    b = pesi_av(griglia('bracciale_l', G, 'bracciale', dens=1.1)); L = [b]; tb = bvh_pezzi(b)
    def rad(a, t): return raggio(tb, A + d * Lg * float(np.clip(t, .14, .92)), x * math.cos(a) + y * math.sin(a), ultimo=True) or .04
    for n, t, l in (('cinghia_b1_l', .20, .022), ('cinghia_b2_l', .50, .017), ('cinghia_b3_l', .845, .030)):
        Q = np.array([A + d * Lg * t + (x * math.cos(q) + y * math.sin(q)) * rad(q, t) for q in np.linspace(0, 2 * np.pi, 24, endpoint=False)]); L.append(pesi_av(nastro(n, Q, l, tb, 'cinghia', alto=.005, nu=4, chiuso=True)))
    dz = disegni.placca(); nu, nv = 17, 27; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); H = disegni.campiona(dz['h'], nv, nu)
    for j in range(nv):
        t = -.10 + 1.10 * W[j, 0]
        for i in range(nu):
            a = U[j, i] * 1.12; r = rad(a, t) + .007 + .020 * H[j, i] + .010 * liscio(.25, 0, W[j, 0]) + .008 * liscio(.86, 1, W[j, 0]); G[j, i] = A + d * Lg * t + (x * math.cos(a) + y * math.sin(a)) * r
    p = griglia('placca_l', G, 'placca', uv=np.stack([(U + 1) / 2 * .11, W * .31], -1), dens=2.0, angolo=60); ritaglia(p, disegni.campiona(dz['m'], nv, nu).ravel() - .5); L.append(pesi_av(doppio(p, .005)))
    # mano: placca sul dorso
    H0, _ = c.ossa['hand_l']; M = c.ossa['middle_01_l'][0]; dm = norm(M - H0); Lm = np.linalg.norm(M - H0); lat = norm(c.ossa['index_01_l'][0] - c.ossa['pinky_01_l'][0]); lat = norm(lat - dm * (lat @ dm)); su = np.cross(lat, dm)
    if su @ x < 0: su = -su
    c.mano = (H0, dm, Lm, lat, su); nu, nv = 9, 7; G = np.zeros((nv, nu, 3))
    for j, t in enumerate(np.linspace(-.12, .88, nv)):
        for i, u in enumerate(np.linspace(-1, 1, nu)):
            o = H0 + dm * Lm * t + lat * u * .034; h = c.t.ray_cast(Vector(o + su * .09), Vector(-su), .2); q = np.array(h[0]) if h[0] is not None else o
            if (q - o) @ su < 0: q = o
            G[j, i] = q + su * (.008 + .004 * (1 - u * u) + .006 * max(0, .1 - t))
    for _ in range(3): G[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 4
    U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); p = griglia('dorso_l', G, 'dorso', dens=1.6, angolo=50, inverti=(np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ su) < 0); ritaglia(p, interp(W.ravel(), [0, .5, .8, 1], [1.05, .85, .7, .25]) - np.abs(U.ravel())); L.append(fissa(doppio(p, .004), 'hand_l'))
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))

# ------------------------------------------------------------------ falde e teli
def nome_osso(nome, i): return f'{nome}_{i}' if not nome.endswith(('_l', '_r')) else f'{nome[:-2]}_{i}{nome[-2:]}'
def catena(nome, padre, punti):
    for i in range(len(punti) - 1): OSSA_EXTRA[nome_osso(nome, i + 1)] = (padre if i == 0 else nome_osso(nome, i), np.array(punti[i]), np.array(punti[i+1]))
def pesi_catena(p, nome, n, v, fermo=.06):
    """v 0..1 lungo il telo: ogni osso prende il suo tratto con passaggio morbido."""
    x = np.clip((v - fermo) / (1 - fermo), 0, 1) * n; w = {}; base = liscio(.12, .0, v); w['pelvis'] = base
    for i in range(n):
        a = np.clip(x - i + .5, 0, 1) if i > 0 else np.ones_like(x); b = np.clip(x - i - .5, 0, 1) if i < n - 1 else np.zeros_like(x); w[nome_osso(nome, i + 1)] = (a - b).clip(0, 1) * (1 - base)
    return mescola(p, w)
def telo(c, nome, mat, cima, giu, nv, nu, sag, contorno, osso, nossa, marg=.012, pieghe=(3, .010), dens=.95, spess=0.0, urto=None, alfa=True, fase=0.0, svasa=.0):
    """cima: bordo superiore. giu: lunghezza. contorno(u,v)>0 si tiene. Il telo cade in verticale e resta fuori da gambe e falde."""
    cima = curva(cima, nu); U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); med = cima.mean(0); m = med * V(1, 1, 0)
    out = norm(np.cross(np.gradient(cima, axis=0) * V(1, 1, 0), V(0, 0, 1)))
    if out[nu // 2] @ m < 0: out = -out
    for j in range(nv):
        v = W[j, 0]; P = cima + (cima - med) * V(1, 1, 0) * svasa * v + V(0, 0, -1) * giu * v + out * sag * math.sin(min(v * 1.6, 1.57))
        if urto is not None:
            for i in range(nu):
                h = urto.ray_cast(Vector(P[i] + out[i] * .5), Vector(-out[i]), .9)
                if h[0] is not None: P[i] = P[i] + out[i] * max(0, (np.array(h[0]) - P[i]) @ out[i] + marg)
        G[j] = P
    for _ in range(4):
        G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
    k, am = pieghe; on = np.sin(U * k * 2 * np.pi + fase + W * 1.3) * .7 + np.sin(U * k * 3.4 * np.pi + 1 + fase * 2 - W) * .3; G += out[None] * (np.maximum(on, -.4) * am * W ** .7)[..., None]
    flip = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ out[0] < 0
    p = griglia(nome, G, mat, dens=dens, alfa=alfa, doppia=not spess, angolo=80, inverti=flip)
    p.pesi = {'__v': W.ravel().copy()}; ritaglia(p, contorno(U.ravel(), W.ravel())); pesi_catena(p, osso, nossa, p.pesi['__v'])
    if spess: doppio(p, spess)
    jj = np.linspace(0, nv - 1, nossa + 1).round().astype(int); catena(osso, 'pelvis', [G[j].mean(0) for j in jj]); return p

def arco(z, a0, a1, r, n=9, cy=.0, ry=None): return [(math.sin(a) * r, -math.cos(a) * (ry or r) + cy, z) for a in np.linspace(a0, a1, n)]
def falde(c, pz):
    # dall'interno: stoffa rossa, lamelle blu con orlo di metallo, cuoio bruno con orlo e borchie
    def pann(nome, mat, a0, a1, giu, sag, cont, marg): return telo(c, nome, mat, arco(1.100, a0, a1, .158, 9, -.006, .132), giu, 9, 13, sag, cont, 'falda_l', 2, marg=marg, pieghe=(1, .0), spess=.006, urto=c.t_cal, alfa=False)
    ter = pann('falda_rossa_l', 'falda_rossa', .90, 2.0, .53, .175, lambda u, v: interp(u, [0, .2, .8, 1], [.86, .96, .99, .80]) - v, .006)
    sotto = pann('falda_sotto_l', 'falda_blu', .55, 2.05, .42, .170, lambda u, v: np.minimum(interp(u, [0, .25, .8, 1], [.80, .98, .86, .70]) - v, u - .12 * (1 - v)), .014)
    sopra = pann('falda_sopra_l', 'falda_cuoio', .42, 2.72, .29, .145, lambda u, v: interp(u, [0, .12, .5, .85, 1], [.62, .86, .92, .99, .80]) - v, .030)
    for p in (ter, sotto, sopra): pz += [p, p.specchia(p.nome[:-2] + '_r')]
    for n in ('falda_1', 'falda_2'):
        pa, h, t = OSSA_EXTRA[n + '_l']; s = V(-1, 1, 1); OSSA_EXTRA[n + '_r'] = (pa.replace('_l', '_r') if pa != 'pelvis' else pa, h * s, t * s)
    c.t_fal = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'falda_sotto'))]); c.t_fal2 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'falda'))])
def teli(c, pz):
    un = lambda u, v: np.ones_like(u); da = lambda n: [p for p in pz if p.nome == n][0]
    pz.append(telo(c, 'tabarro', 'tabarro', [(-.085, -.156, 1.085), (0, -.170, 1.085), (.120, -.150, 1.085)], .66, 17, 13, .050, lambda u, v: interp(u, [0, .12, .5, .8, 1], [1.0, .98, .93, .86, .82]) - v + .002, 'tab_a', 4, urto=c.t_cal, svasa=.30, pieghe=(1.5, .016)))
    pz.append(telo(c, 'striscia_a_r', 'striscia', [(-.112, -.150, 1.09), (-.088, -.160, 1.09), (-.062, -.164, 1.09)], .50, 13, 5, .030, un, 'str_r', 3, urto=c.t_cal, marg=.018, pieghe=(1, .008), dens=.8))
    pz.append(telo(c, 'dietro_blu_l', 'dietro_blu', [(.012, .098, 1.085), (.075, .092, 1.085), (.145, .062, 1.085)], .56, 15, 11, .060, lambda u, v: interp(u, [0, .5, .85, 1], [.62, .84, .99, .84]) - v, 'blu_l', 3, urto=c.t_cal, svasa=.45, pieghe=(1.5, .012)))
    b = pz[-1].specchia('dietro_blu_r'); pz.append(b)
    for i in (1, 2, 3):
        pa, h, t = OSSA_EXTRA[f'blu_{i}_l']; s = V(-1, 1, 1); OSSA_EXTRA[f'blu_{i}_r'] = (pa.replace('_l', '_r') if pa != 'pelvis' else pa, h * s, t * s)
    t2 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'dietro'))])
    pz.append(telo(c, 'dietro_rosso', 'dietro_rosso', [(-.068, .110, 1.088), (0, .116, 1.088), (.068, .110, 1.088)], .50, 15, 9, .050, lambda u, v: interp(u, [0, .5, 1], [.80, .90, 1.0]) - v + .002, 'rosso', 3, urto=t2, marg=.010, svasa=.35, pieghe=(1.5, .015)))
    for lato, s in (('l', 1), ('r', -1)):
        a = [(math.sin(q) * .19, -math.cos(q) * .16, 1.03) for q in (1.55 * s, 1.85 * s, 2.2 * s)]
        q = telo(c, 'straccio_' + lato, 'straccio', a, .66 if s > 0 else .60, 13, 7, .150, un, 'strac_' + lato, 3, urto=c.t_fal, marg=.004, svasa=.5, pieghe=(1.5, .020), dens=.8, fase=s)
        if s < 0: q.gemello = da('straccio_l'); q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0)
        pz.append(q)
    # capi della corda con fermaglio e nappa
    for lato, x, lu in (('l', 1, .23), ('r', -1, .30)):
        o, n = getattr(c, 'nodo_' + lato); vv = np.linspace(0, 1, 12); P = o + V(0, 0, -1) * (vv * lu)[:, None] + n * (.004 + .03 * np.sin(vv * 1.6))[:, None] + V(.02 * x, 0, 0) * vv[:, None]
        for i in range(12):
            h = c.t_fal2.ray_cast(Vector(P[i] + n * .3), Vector(-n), .5)
            if h[0] is not None: P[i] += n * max(0, (np.array(h[0]) - P[i]) @ n + .012)
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; k = tubo('capo_' + lato, P, .0085, 'corda', ns=6); k.dens = .6; e = P[-1]
        nz = np.linspace(0, 1, 5); Q = e + V(0, 0, -1) * (nz * .115)[:, None]; nap = tubo('nappa_' + lato, Q, interp(nz, [0, .15, .5, 1], [.011, .015, .019, .023]), 'nappa', ns=8, alfa=True, doppia=True)
        fe = tubo('fermo_' + lato, e + V(0, 0, 1) * np.linspace(.012, -.022, 5)[:, None], np.array([.009, .0135, .011, .0145, .010]), 'oro', ns=8, dens=.8)
        catena('capo_' + lato, 'pelvis', [P[0], P[5], P[-1], Q[-1]])
        for p in (k, nap, fe):
            pesi_catena(p, 'capo_' + lato, 3, (P[0][2] - p.v[:, 2]) / (lu + .115))
            if lato == 'r': p.gemello = da(p.nome[:-2] + '_l'); p.uv = p.uv / p.uv.max(0) * p.gemello.uv.max(0)
            pz.append(p)

# ------------------------------------------------------------------ pelle
def guanto(c, P):
    """1 dove c'è il guanto (palmo e prima falange), 0 sulle dita nude."""
    out = np.full(len(P), 9.0); r = np.zeros(len(P))
    for k in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        a, b = c.ossa[f'{k}_01_l'][0], c.ossa[f'{k}_02_l'][0]; t = ((P - a) @ (b - a)) / ((b - a) @ (b - a)); dd = np.linalg.norm(P - (a + (b - a) * np.clip(t, 0, 3)[:, None]), axis=1)
        q = dd < out; r = np.where(q, t, r); out = np.where(q, dd, out)
    return (r < .62).astype(float)
def pelle(c, pz):
    """Tiene solo la pelle che si vede: testa, collo, scollo, braccia, mani. Braccia e mani in comune tra i lati."""
    m = np.array([c.v[list(q)].mean(0) for q in c.f]); A, d, Lg, x, y = c.avamb
    nomi = list(c.w); MW = np.stack([c.w[k] for k in nomi], 1).argmax(1); dom = np.array([nomi[MW[q[0]]] for q in c.f]); g = campo_gilet(m)
    uvm = np.array([np.mean([c.uvl[l].uv[:] for l in ll], 0) for ll in c.loop])
    testa = (uvm[:, 0] > .64) & (uvm[:, 1] > .15) & (uvm[:, 1] < .83)
    mano = np.isin(dom, [k for k in nomi if k.endswith('_l') and k.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')])
    ta = ((m - A) @ d) / Lg; brac = np.isin(dom, ['upperarm_l', 'lowerarm_l', 'clavicle_l']) & (m[:, 0] > .13) & ((g < .06) | (ta > -.6)) & (ta < .32) & ~mano; brac |= (m[:, 0] > .125) & (m[:, 0] < .34) & (m[:, 2] > 1.29) & (m[:, 2] < 1.56) & (g < .05) & ~testa & ~mano
    mano = (uvm[:, 0] > .35) & (uvm[:, 0] < .78) & (uvm[:, 1] < .20) & (m[:, 0] > .3)
    bus = (~testa) & (m[:, 2] > 1.25) & (np.abs(m[:, 0]) < .13) & (g < .03) & ((m[:, 1] < .02) | (m[:, 2] > 1.57)) & ~brac & ~mano
    bus |= (~testa) & np.isin(dom, ['neck_01', 'head'])
    def isola(nome, sel, mat, dens, **k):
        ke, v, uv, f, pes = {}, [], [], [], []
        for i in np.where(sel)[0]:
            q = []
            for vi, li in zip(c.f[i], c.loop[i]):
                u = c.uvl[li].uv; key = (vi, round(u.x, 5), round(u.y, 5))
                if key not in ke: ke[key] = len(v); v.append(c.v[vi]); uv.append((u.x, u.y)); pes.append(vi)
                q.append(ke[key])
            f.append(tuple(q))
        v, uv = np.array(v), np.array(uv); d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]
        a3 = sum(np.linalg.norm(np.cross(v[q[2]] - v[q[0]], v[q[-1]] - v[q[1]])) for q in f); au = sum(abs(d2(uv[q[2]] - uv[q[0]], uv[q[-1]] - uv[q[1]])) for q in f)
        return Pezzo(nome, v, f, uv * math.sqrt(a3 / au), mat, {n: w[pes] for n, w in c.w.items() if w[pes].max() > .001}, dens, angolo=180, **k)
    t = isola('testa', testa, 'volto', 2.4); t.uv = t.uv[:, ::-1].copy(); pz.append(t)
    def rientra(p): p.v = p.v - normali_vertici(p.v, p.f) * (.014 * liscio(.0, .022, campo_gilet(p.v)) * liscio(1.24, 1.28, p.v[:, 2]))[:, None]      # sotto il gilet la pelle si abbassa: non buca mai la stoffa
    s = isola('scollo', bus, 'scollo', .75); rientra(s); pz.append(s)
    b = braccia.crea(c); rientra(b); pz += [b, b.specchia('braccio_r')]
    h = isola('mano_l', mano, 'mano', 1.5); n = normali_vertici(h.v, h.f); gu = guanto(c, h.v); h.v = h.v + n * (gu * .0022)[:, None]; pz += [h, h.specchia('mano_r')]

def occhi(c, pz, parti):
    da = lambda n: [p for p in pz if p.nome == n][0]
    for lato in 'lr':
        v, f = parti[f'helper-{lato}-eye']; v = np.array(v); cc = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; setattr(c, 'occhio_' + lato, (cc, r))
        T, A = np.meshgrid(np.linspace(0, 1.25, 8), np.linspace(0, 2 * np.pi, 17), indexing='ij')
        G = cc + np.stack([np.sin(T) * np.cos(A), -np.cos(T), np.sin(T) * np.sin(A)], -1) * r
        u = .012 + np.stack([T / 1.25 * .012 * np.cos(A), -T / 1.25 * .012 * np.sin(A)], -1)
        p = fissa(griglia('occhio_' + lato, G, 'occhio', uv=u, dens=4.0, inverti=False), 'head')
        if lato == 'r': p.gemello = da('occhio_l')
        pz.append(p)
        for k in (1,):
            v, f = parti[f'helper-{lato}-eyelashes-{k}']; v = np.array(v)
            P = fissa(Pezzo(f'ciglia{k}_{lato}', v, f, np.stack([(v[:, 0] - v[:, 0].min()), v[:, 2].max() - v[:, 2]], 1), 'ciglia', None, 1.0, doppia=True, alfa=True), 'head')
            if lato == 'r': P.gemello = da(f'ciglia{k}_l')
            pz.append(P)
