"""I pezzi nuovi del Ninja. Restano corpo, maschera, scialle col cappuccio giù, maniche, fascia, calzoni, stivali e schinieri: sopra si legano lamelle piccole.
z in alto, fronte verso -Y, sinistra = +X. Tutti i nomi cominciano con pes_."""
import math
import numpy as np
import comune_n
from geo import *
import disegni, rilievi, vestiti, abiti
from vestiti import telo, arco, pesi_catena, mescola, bordo_giu
forma = comune_n.carica(comune_n.PES, 'forma.py', 'forma_pesante')
VIA = ('rondine', 'grembo', 'faretra_tracolla', 'bavero', 'capofascia1', 'giromanica')
def resta(n): return not any(n == k or n.startswith(k + '_') for k in VIA)
da = abiti.da

def spallacci(c, pz):
    """Tre penne d'argento e lacca una sull'altra, da ciascuna parte: coprono la spalla dove finisce lo scialle. Nessun corno: la sua sagoma resta bassa."""
    forma.None_c = c; t = bvh_pezzi(*[p for p in pz if p.nome in ('braccio_l', 'manica_l', 'manicotto_l', 'cappuccio')]); b = forma.Braccio(t); L = []; Q = 1.30; H = rilievi.ala()['h']
    #      nome   da     a     apre  fuori  svasa  pesi
    for k, (n, T0, T1, ap, f0, sv, pe) in enumerate((('c', .30, .66, .98, .010, .020, .72), ('b', .10, .47, 1.10, .017, .024, .58), ('a', -.16, .30, 1.20, .024, .028, .42))):
        nu, nv = 25, 13; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); C = np.zeros((nv, 3))
        for j in range(nv):
            w = W[j, 0]; T = T0 + (T1 - T0) * w; C[j] = b.telaio(T)[0]
            for i in range(nu): u = U[j, i]; G[j, i] = b.punto(T, Q + u * ap, f0 + sv * w ** 1.6 + .010 * max(0, 1 - abs(u) * 1.7) + .007 * w * math.exp(-((abs(u) - .62) / .16) ** 2))
        p = griglia(f'pes_spalla{n}_l', G, 'piastra_pn_penna', dens=1.7, angolo=45); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, (G - C[:, None]).reshape(-1, 3))
        ritaglia(p, np.minimum(interp(np.abs(U.ravel()), [0, .16, .34, .62, .84, 1], [1.02, .86, .80, .98, .72, .40]) - W.ravel(), W.ravel() - interp(np.abs(U.ravel()), [0, .7, 1], [.0, .03, .22]) + .004)); L.append(mescola(doppio(p, .005), {'clavicle_l': 1 - pe, 'upperarm_l': pe}))
    # il coprispalla: piastrina tonda con la rondine, tiene fermo lo scialle
    a, av, fu, dd = b.telaio(-.02); q = Q; ne = av * math.cos(q) + fu * math.sin(q); la = -av * math.sin(q) + fu * math.cos(q); o = b.punto(-.02, q, .037)
    D = rilievi.rondine(); n = 31; r_ = .036; U, T = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); R = np.hypot(U, T); Hr = disegni.campiona(D['h'], n, n) * disegni.campiona(D['m'], n, n)
    G = o + la * (U * r_)[..., None] + dd * (T * r_)[..., None] + ne * (.012 * np.sqrt(np.clip(1 - R ** 2 * .8, 0, 1)) + .006 * Hr)[..., None]; p = griglia('pes_disco_l', G, 'piastra_pn_disco', uv=np.stack([(U + 1) * r_, (T + 1) * r_], -1), dens=2.0, angolo=60); p.att['tav'] = np.stack([U.ravel() * .5 + .5, T.ravel() * .5 + .5], 1); orienta(p, np.tile(ne, (len(p.v), 1))); ritaglia(p, 1 - R.ravel()); bordo_giu(p, -ne * .014); L.append(mescola(p, {'clavicle_l': .58, 'upperarm_l': .42}))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]

def busto(c, pz):
    """Corsaletto di lamelle: quattro file davanti, tre dietro, ognuna copre l'attacco di quella sotto. Sul petto due piastre piccole che spuntano dallo scialle."""
    t = c.t_gilet; oy = -.02
    def W_(p): p.pesi = c.pesi(p.v); return p
    def fascia(nome, a0, a1, z0, z1, nu, nv, fuori, campo, mat, dens=1.45, sp=.0045):
        U, Q = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            for i in range(nu): a = a0 + (a1 - a0) * (U[j, i] * .5 + .5); z = z0 + (z1 - z0) * Q[j, i]; d = V(math.sin(a), -math.cos(a), 0); r0 = raggio(t, (0, oy, 1.30), d) or .13; G[j, i] = V(0, oy, z) + d * min(raggio(t, (0, oy, z), d) or .13, r0 * (1.16 - .10 * abs(math.sin(a)) ** 3))      # sotto l'ascella il raggio prenderebbe la manica
        for _ in range(4): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
        n = norm(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0))); n = np.where(((n * (G - np.array([0, oy, 0]) * [1, 1, 0]))[..., :2].sum(-1) < 0)[..., None], -n, n); G = G + n * np.vectorize(fuori)(U, Q)[..., None]
        p = griglia(nome, G, mat, dens=dens, angolo=48); p.att['uw'] = np.stack([U.ravel(), Q.ravel()], 1); orienta(p, n.reshape(-1, 3)); ritaglia(p, campo(U.ravel(), Q.ravel())); return W_(doppio(p, sp))
    pieno = lambda u, w: np.minimum.reduce([1.02 - np.abs(u), 1.02 - w, w + .02])
    for k in range(4): z = 1.262 + .043 * k; pz.append(fascia(f'pes_fila{k}', -1.52, 1.52, z + .040, z - .016, 45, 5, lambda u, w, k=k: .0085 + .0065 * w, pieno, 'piastra_pn_lamelle'))
    for k in range(3): z = 1.262 + .043 * k; pz.append(fascia(f'pes_dorso{k}', math.pi - 1.52, math.pi + 1.52, z + .040, z - .016, 45, 5, lambda u, w, k=k: .0085 + .0065 * w, pieno, 'piastra_pn_lamelle'))
    p = fascia('pes_petto_l', .06, 1.20, 1.500, 1.408, 17, 9, lambda u, w: .016 + .008 * max(0, 1 - u * u) * math.sin(math.pi * min(1, w * .9 + .05)), lambda u, w: np.minimum.reduce([interp(np.abs(u + .1), [0, .5, 1.1], [1.02, .92, .52]) - w, 1.02 - np.abs(u), w + .02]), 'piastra_pn_piastra'); pz += [p, p.specchia('pes_petto_r')]
    # fianco: due fibbie di cuoio chiudono il corsaletto sotto il braccio
    tp = bvh_pezzi(*[p for p in pz if p.nome.startswith(('pes_fila', 'pes_dorso', 'pes_petto', 'giacca'))]); c.t_pet = tp
    for k, z in enumerate((1.300, 1.385)):
        a = np.linspace(1.18, 1.96, 12); P = np.array([V(0, oy, z) + V(math.sin(x), -math.cos(x), 0) * (raggio(tp, (0, oy, z), V(math.sin(x), -math.cos(x), 0), ultimo=True, maxd=.3) or .14) for x in a]); q = W_(nastro(f'pes_lato{k}_l', P, .017, tp, 'pn_cuoio', alto=.0050, dentro=.004, nu=3, dens=1.0)); pz += [q, q.specchia(q.nome[:-2] + '_r')]
    # la tracolla della faretra passa sopra le lamelle: poggia su un guscio liscio che le contiene, così non si torce sugli orli
    na = 48; A = np.linspace(-math.pi, math.pi, na, endpoint=False); Z = np.linspace(1.16, 1.60, 23); R = np.array([[raggio(tp, (0, oy, z), (math.sin(a), -math.cos(a), 0), ultimo=True, maxd=.3) or np.nan for a in A] for z in Z]); low = np.nanmedian(R, 0); R = np.where(np.isnan(R), low[None], np.minimum(R, low[None] * 1.22))
    for _ in range(2): R = np.maximum.reduce([R, np.roll(R, 1, 1), np.roll(R, -1, 1), np.vstack([R[1:], R[-1:]]), np.vstack([R[:1], R[:-1]])]) * .5 + R * .5
    for _ in range(4): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    gu = griglia('guscio', np.stack([np.sin(A)[None] * R, oy - np.cos(A)[None] * R, np.repeat(Z[:, None], na, 1)], -1)[:, list(range(na)) + [0]], 'pn_cuoio'); orienta(gu, np.stack([np.tile(np.sin(A[list(range(na)) + [0]]), 23), np.tile(-np.cos(A[list(range(na)) + [0]]), 23), np.zeros(23 * (na + 1))], 1)); tg = bvh_pezzi(gu)
    k = curva([(-.120, .10, 1.54), (-.150, .02, 1.575), (-.128, -.08, 1.53), (-.050, -.14, 1.42), (.050, -.14, 1.32), (.120, -.09, 1.25), (.150, .0, 1.215), (.110, .10, 1.21)], 44); k = vicino(tg, k)[0]
    for _ in range(3): k[1:-1] = (k[:-2] + 2 * k[1:-1] + k[2:]) / 4
    pz.append(W_(nastro('pes_tracolla', k, .024, tg, 'pn_cuoio', alto=.0055, dentro=.004, nu=3, dens=1.0)))
def spilla(c, pz):
    """La rondine d'argento che chiude lo scialle, e quella più grande della cintura."""
    D = rilievi.rondine()
    def posa(nome, t, cx, zc, w, gobba, fuori, storta, pesi):
        n = 46; U, T = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); X0, Z0 = (U - .5) * w, (.5 - T) * w; X, Z = cx + X0 * math.cos(storta) - Z0 * math.sin(storta), zc + X0 * math.sin(storta) + Z0 * math.cos(storta); H = disegni.sfoca(disegni.campiona(D['h'], n, n), .8); M = disegni.campiona(D['m'], n, n); Y = np.zeros_like(X)
        for j in range(n):
            for i in range(n): h = t.ray_cast(Vector((X[j, i], -.6, Z[j, i])), Vector((0, 1, 0))); Y[j, i] = h[0].y if h[0] is not None else -.14
        for _ in range(14): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
        p = griglia(nome, np.stack([X, Y - fuori - H * w * gobba, Z], -1), 'pn_rondine', uv=np.stack([U * w, T * w], -1), dens=2.2, angolo=80, inverti=True); p.att['tav'] = np.stack([U.ravel(), T.ravel()], 1); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .016, 0)); p.pesi = pesi(p); pz.append(p)
    posa('pes_spilla', bvh_pezzi(da(pz, 'cappuccio')), .0, 1.498, .092, .15, .006, .30, lambda p: {'spine_03': np.ones(len(p.v))})
    posa('pes_fibbia', c.t_cin, .0, 1.164, .176, .17, .010, 0, lambda p: {'pelvis': np.full(len(p.v), .5), 'spine_01': np.full(len(p.v), .5)})

def fianchi(c, pz):
    calz = da(pz, 'calzone_l'); tc = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'lembo', 'coda_'))])
    def tassello(nome, a0, a1, z, giu, r, marg, apre, fino, mat='piastra_pn_lamelle'):
        p = telo(c, nome, mat, arco(z, a0, a1, r, 7, -.004, r - .020), giu, 9, 11, .012, lambda u, v: np.minimum(interp(np.abs(u * 2 - 1), [0, .30, .7, 1], [1.0, .93, .86, .74]) - v + .002, np.minimum(u, 1 - u) + .02), 'falda_l', 2, marg=marg, pieghe=(1, 0), urto=tc, alfa=False, dens=1.4, ossa=False, apre=apre); p.att['uw'] = np.stack([p.att['uv'][:, 0] * 2 - 1, p.att['uv'][:, 1]], 1); p.doppia = False; p = doppio(p, .005); p.pesi = {}; pesi_catena(p, 'falda_l', 2, np.clip((1.122 - p.v[:, 2]) / .440, 0, 1), .03); abiti.segue(p, [calz], .80); return p
    L = []
    # due strati di tasselli legati alla cintura: davanti al fianco, sul fianco, dietro. Tra l'uno e l'altro passa la gamba
    for k, (a0, a1) in enumerate(((.42, .98), (1.04, 1.66), (1.72, 2.32))):
        L.append(tassello(f'pes_tassob{k}_l', a0 + .03, a1 - .03, 1.066, .165, .172, .010, .30, .9)); L.append(tassello(f'pes_tassoa{k}_l', a0, a1, 1.130, .125, .166, .020, .34, 1))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
def teli(c, pz):
    def lega(p, osso, n, z0, z1): p.pesi = {}; pesi_catena(p, osso, n, np.clip((z0 - p.v[:, 2]) / (z0 - z1), 0, 1)); return p
    tc = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'lembo', 'pes_tasso'))])
    p = telo(c, 'pes_tabarro', 'pn_tabarro', [(-.062, -.160, 1.128), (.0, -.168, 1.128), (.062, -.160, 1.128)], .660, 21, 13, .030, lambda u, v: interp(u, [0, .18, .42, .5, .58, .82, 1], [.80, .90, .985, .90, .985, .90, .80]) - v + .004, 'tab_a', 4, urto=c.t_cal, svasa=.12, pieghe=(1.2, .013), dens=1.2, ossa=False); pz.append(lega(p, 'tab_a', 4, 1.12, .455))
    td = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'coda_', 'pes_tasso'))])
    p = telo(c, 'pes_codac', 'pn_coda', [(-.055, .118, 1.135), (0, .126, 1.135), (.055, .118, 1.135)], .800, 21, 13, .026, lambda u, v: interp(u, [0, .10, .24, .42, .5, .58, .76, .90, 1], [.72, .84, .985, .80, .70, .80, .985, .84, .72]) - v + .004, 'rosso', 3, urto=td, marg=.012, svasa=.75, pieghe=(1.6, .012), dens=1.15, ossa=False); pz.append(lega(p, 'rosso', 3, 1.13, .55))
def braccia_gambe(c, pz):
    A, d, Lg, fu, _ = c.avamb; av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); K = np.array(abiti.RB); L = []
    def lam(nome, T0, T1, q0, ap, nu, nv, fuori, campo, mat, pesi):
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); D = np.zeros_like(G)
        for j in range(nv):
            t = T0 + (T1 - T0) * W[j, 0]; r0 = np.interp(t, K[:, 0], K[:, 1]); o = A + d * Lg * (t - 1)
            for i in range(nu): q = q0 + U[j, i] * ap; n = fu * math.cos(q) + av * math.sin(q); G[j, i] = o + n * (r0 + fuori(U[j, i], W[j, 0])); D[j, i] = n
        p = griglia(nome, G, mat, dens=1.6, angolo=45); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, D.reshape(-1, 3)); ritaglia(p, campo(U.ravel(), W.ravel())); p = doppio(p, .0045); p.pesi = pesi(p); return p
    avb = lambda p: {'lowerarm_l': np.ones(len(p.v))}
    # gomitiera a punta: sale dietro il gomito, si allaccia sopra il bracciale
    L.append(lam('pes_gomito_l', .93, 1.22, -.55, 1.15, 19, 9, lambda u, w: .017 + .018 * max(0, 1 - abs(u) * 1.2) * (1 - w) + .004 * w, lambda u, w: np.minimum(w - interp(np.abs(u), [0, .4, 1], [.0, .34, .62]) + .004, interp(np.abs(u), [0, .7, 1], [1.02, .96, .84]) - w), 'piastra_pn_penna', avb))
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
    # coscia: una piastra per gamba, davanti e fuori, su due cinghie; sulla destra lascia il posto all'astuccio delle lame
    t = c.t_cal; ce = V(.122, -.004, 0)
    for lato, a0, a1 in (('l', -.55, 1.25), ('r', -.62, .72)):
        s = 1 if lato == 'l' else -1; nu, nv = 21, 13; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); D = np.zeros_like(G); cc = ce * V(s, 1, 1)
        for j in range(nv):
            z = .905 - .235 * W[j, 0]
            for i in range(nu): a = (a0 + (a1 - a0) * (U[j, i] * .5 + .5)); n = V(math.sin(a) * s, -math.cos(a), 0); r = raggio(t, cc + V(0, 0, z), n, maxd=.22) or .10; G[j, i] = cc + V(0, 0, z) + n * r; D[j, i] = n
        for _ in range(8): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
        G = G + D * (.013 + .010 * np.clip(1 - np.abs(U) * 1.5, 0, 1) + .006 * W ** 2)[..., None]; p = griglia(f'pes_coscia_{lato}', G, 'piastra_pn_penna', dens=1.5, angolo=45); p.att['uw'] = np.stack([U.ravel() * s, W.ravel()], 1); orienta(p, D.reshape(-1, 3)); ritaglia(p, np.minimum(interp(np.abs(U.ravel()), [0, .2, .55, .85, 1], [1.02, .92, .74, .56, .40]) - W.ravel(), W.ravel() - interp(np.abs(U.ravel()), [0, .6, 1], [.10, .0, .06]) + .004)); p = doppio(p, .005); mescola(p, {'thigh_' + lato: 1}); pz.append(p)
    # ogni gamba ha le sue due cinghie, misurate solo su quella gamba
    for lato, s in (('l', 1), ('r', -1)):
        tp = bvh_pezzi(*[p for p in pz if p.nome in ('calzone_' + lato, 'pes_coscia_' + lato)]); cc = ce * V(s, 1, 1)
        for k, z in enumerate((.868, .800)):
            th = np.linspace(-math.pi, math.pi, 30, endpoint=False); R = np.array([raggio(tp, cc + V(0, 0, z), (math.sin(a), -math.cos(a), 0), maxd=.22, ultimo=True) or np.nan for a in th]); R = np.where(np.isnan(R), np.nanmedian(R), R)
            for _ in range(2): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
            pz.append(mescola(nastro(f'pes_cinghia{k}_{lato}', cc + V(0, 0, z) + np.stack([np.sin(th) * R, -np.cos(th) * R, 0 * th], 1), .017, tp, 'pn_cuoio', alto=.0050, dentro=.002, nu=3, chiuso=True, dens=.9), {'thigh_' + lato: 1}))
def crea(c, pz):
    busto(c, pz); spilla(c, pz); fianchi(c, pz); teli(c, pz); braccia_gambe(c, pz); spallacci(c, pz)
