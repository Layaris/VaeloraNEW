"""Gambe del Guerriero misurate sulla tavola: calzoni a sbuffo, gambale di cuoio, ginocchiera a scudo, ali, costa della tibia, cavigliera svasata, scarpa.
z e larghezze in metri misurate sulle sagome di fronte, retro e profilo."""
import math
import numpy as np
from geo import *
def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p
def ell(a, av, di, fu, de):
    c, s = np.cos(a), np.sin(a); return 1 / np.sqrt((c / np.where(c > 0, av, di)) ** 2 + (s / np.where(s > 0, fu, de)) ** 2)
# ------------------------------------------------------------------ calzoni
#         z     avanti dietro fuori  dentro  centro x   y
AGIO = [(1.135, .110, .112, .104, .10, .075, .0), (1.0, .110, .120, .108, .10, .093, .005), (.90, .106, .118, .106, .100, .112, .0), (.80, .110, .114, .112, .104, .126, -.006), (.715, .118, .116, .122, .110, .138, -.014), (.65, .126, .120, .130, .118, .150, -.022), (.60, .131, .121, .133, .130, .160, -.032), (.560, .132, .122, .137, .134, .165, -.030), (.530, .118, .112, .124, .126, .165, -.026), (.503, .100, .096, .104, .110, .163, -.020), (.488, .088, .086, .088, .096, .162, -.014), (.490, .074, .074, .076, .080, .161, -.010), (.505, .066, .066, .070, .070, .160, -.010)]
def pieghe(z, a):
    """Pieghe della lana scolpite da noi (metri): creste tonde e valli strette, lunghe dal fianco allo sbuffo, fitte dove la stoffa si raccoglie, più qualche ansa che pende."""
    z, a = np.asarray(z, float), np.asarray(a, float); c = lambda ph: np.abs(np.sin(ph / 2)) - .64; w = 1.3 * np.sin(2 * a + 1.0) + .7 * np.sin(3 * a + z * 9)
    c = lambda ph: np.sqrt(np.sin(ph / 2) ** 2 + .02) - .67; m = np.clip(.5 + .8 * np.sin(2 * a + .4 + z * 5), 0, 1); n = np.clip(.5 + .7 * np.sin(a - .9 + z * 7), 0, 1)
    h = c(5 * a + 1.7 * w + (z - .5) * 9 * np.sin(a + .6)) * interp(z, [.49, .53, .60, .68, .78, .90, 1.0], [.009, .012, .0095, .0055, .0024, .0012, .0004]) + c(13 * a + 1.8 * w + (z - .5) * 16 * np.sin(2 * a)) * interp(z, [.49, .52, .56, .60], [.007, .0045, .0015, 0])
    h = h + c(2 * a + (z - .5) * 40 + 1.5 * w) * (.35 + .65 * n) * interp(z, [.50, .57, .66, .80, .95], [0, .004, .0075, .0045, 0])      # pieghe lunghe di traverso, dal cavallo verso il ginocchio
    return h + c(z * 74 + 2.8 * np.cos(a * 2 - .8) + 1.6 * w) * m ** 2 * interp(z, [.52, .555, .61, .68, .74], [0, .0055, .0065, .003, 0])      # le anse dove la stoffa ricade sullo sbuffo
def pantaloni(c, pz):
    K = np.array(AGIO); nt = 44; s = np.r_[0, np.cumsum(np.hypot(np.diff(K[:, 0]), np.diff(K[:, 1])))]; u = np.concatenate([np.linspace(0, s[4], 9), np.linspace(s[4], s[9], 17)[1:], np.linspace(s[9], s[-1], 6)[1:]]); q = [np.interp(u, s, K[:, i]) for i in range(7)]
    for i in range(1, 7): q[i][1:-1] = (q[i][:-2] + 2 * q[i][1:-1] + q[i][2:]) / 4
    z, av, di, fu, de, cx, cy = q; nz = len(z); th = np.linspace(-math.pi, math.pi, nt + 1); a = th[:-1]; R = np.array([ell(a, av[j], di[j], fu[j], de[j]) for j in range(nz)]); C = np.stack([cx, cy, z], 1)
    for j in range(nz):           # sopra non deve mai stringere più del corpo
        if z[j] > .74:
            for i, t in enumerate(a):
                r = raggio(c.t, C[j], (math.sin(t), -math.cos(t), 0), maxd=.4)
                if r and r < .25 and math.sin(t) > -.3: R[j, i] = max(R[j, i] * (1 - .6 * liscio(.95, 1.1, z[j])), r + .008)
    for _ in range(2): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    giu = np.arange(nz) >= nz - 6; R = R + (pieghe(*np.meshgrid(z, a, indexing='ij'))) * np.where(giu, .45, 1)[:, None] * liscio(1.0, .90, z)[:, None]
    X_, F_ = np.sin(a)[None] * R, np.cos(a)[None] * R; piano = (.082 + .030 * liscio(.53, .60, z) + .06 * liscio(.60, .64, z))[:, None] + .5 * np.clip(np.abs(X_) - .066, 0, 1); k = (np.cos(a) > 0)[None] & (F_ > piano) & (z < .64)[:, None]; F2 = np.where(k, piano + (F_ - piano) * .12, F_); R = np.where(k, np.hypot(X_, F2), R)      # la stoffa si schiaccia dietro lo scudo
    R = np.c_[R, R[:, 0]]; G = C[:, None] + np.stack([np.sin(th)[None] * R, -np.cos(th)[None] * R, 0 * R], -1)
    G[:, :, 2] -= (.020 * liscio(.53, .485, z) * (.6 + .4 * np.sin(np.arange(nz) * 0)))[:, None] * (.5 - .5 * np.sin(th))[None]       # lo sbuffo ricade di più verso l'interno
    G[:, :, 0] = np.maximum(G[:, :, 0], np.where(z > .845, .0005, .012 * liscio(.845, .72, z) * liscio(.44, .6, z))[:, None])
    p = griglia('calzone_l', G, 'calzoni', dens=.72, angolo=180, inverti=True); Z = np.repeat(z[:, None], nt + 1, 1).ravel(); p.att['tav'] = np.stack([np.tile(th, nz), Z], 1)
    x = p.v[:, 0]; pel = np.clip(liscio(.86, 1.04, Z + .10 * np.clip(.08 - x, 0, .08) / .08), 0, 1); cal = liscio(.60, .50, Z); mescola(p, {'pelvis': pel, 'thigh_l': (1 - pel) * (1 - cal), 'calf_l': (1 - pel) * cal}); pz += [p, p.specchia('calzone_r')]
    c.t_cal = bvh_pezzi(*pz[-2:]); c.t_cal_l = bvh_pezzi(pz[-2])

# ------------------------------------------------------------------ gambale, piastre, scarpa
#         z     avanti dietro  lati   cy oltre l'asse
RG = [(.517, .074, .072, .076, .014), (.505, .076, .076, .080, .016), (.47, .077, .082, .084, .020), (.432, .076, .088, .088, .022), (.425, .073, .078, .080, .022), (.38, .072, .076, .078, .020), (.32, .063, .066, .067, .014), (.26, .056, .056, .056, .006), (.215, .055, .052, .051, .002), (.17, .055, .052, .050, .0), (.12, .052, .050, .046, .0)]
def ax(z): return V(interp(z, [.077, .533], [.204, .153]), interp(z, [.077, .30, .533], [-.009, .000, -.022]), z)
def fibbietta(nome, o, n, su, w, h, r=.0030):
    """Fibbia vera: telaio arrotondato a sezione piena con il ponte e l'ardiglione."""
    n = norm(n); su = norm(su - n * (su @ n)); x = np.cross(su, n); a = np.linspace(0, 2 * np.pi, 12, endpoint=False) + math.pi / 12; q = np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .45 * w / 2, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .45 * h / 2], 1)
    P = o + x * q[:, :1] + su * q[:, 1:]; t = tubo(nome, P, r, 'bronzo', ns=5, chiuso=True, su=n, dens=.9); b = tubo(nome, np.stack([o - x * w * .5 + n * .001, o + n * .003, o + x * w * .5 + n * .001]), r * .75, 'bronzo', ns=4, su=n, dens=.9); b.uv = b.uv + V(0, t.uv[:, 1].max() + .004); b.uv = b.uv[:, :]; return unisci(nome, [t, b])
def gambe(c, pz):
    K = np.array(sorted(RG)); a = np.linspace(-math.pi, math.pi, 33); z = np.concatenate([[.517, .505, .490, .470, .450, .434, .425], np.linspace(.41, .12, 15)]); rr = [np.interp(z, K[:, 0], K[:, i]) for i in range(1, 5)]; nz = len(z); L = []
    cen = np.array([ax(q) + V(0, e, 0) for q, e in zip(z, rr[3])]); di = np.stack([np.sin(a), -np.cos(a), 0 * a], 1); R = np.array([ell(a, rr[0][j], rr[1][j], rr[2][j], rr[2][j]) for j in range(nz)]); G = cen[:, None] + di[None] * R[..., None]
    s = griglia('gambale_l', G, 'gambale', dens=1.0, angolo=70, inverti=True); ZZ = np.repeat(z[:, None], 33, 1).ravel(); s.att['tav'] = np.stack([np.tile(a, nz), ZZ], 1); pal = liscio(.15, .115, ZZ) * .6; mescola(s, {'calf_l': 1 - pal, 'foot_l': pal}); L.append(s); ts = bvh_pezzi(s)
    centro = lambda q: ax(q) + V(0, np.interp(q, K[:, 0], K[:, 4]), 0)
    def rad(q, t): return float(ell(np.array([t]), *[np.array([np.interp(q, K[:, 0], K[:, i])]) for i in (1, 2, 3, 3)])[0])
    def piastra(nome, sagoma, raggio_, nu, nv, z0, z1, apre, dens, spess):
        """u -1..1 dal lato interno all'esterno, w 0..1 dall'alto in basso; sagoma>0 si tiene; raggio_(u,w,z,angolo) distanza dal centro."""
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            q = z0 + (z1 - z0) * W[j, 0]
            for i in range(nu): t = U[j, i] * apre; G[j, i] = centro(np.clip(q, .12, .515)) * V(1, 1, 0) + V(0, 0, q) + V(math.sin(t), -math.cos(t), 0) * raggio_(U[j, i], W[j, 0], q, t)
        p = griglia(nome, G, 'piastra', dens=dens, angolo=38, inverti=True); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); ritaglia(p, sagoma(U.ravel(), W.ravel())); return fissa(doppio(p, spess), 'calf_l')
    # schiniero: un guscio rigido unico che abbraccia lo stinco, con la costa a tetto al centro e il bordo di dietro alto un dito
    L.append(piastra('schiniero_l', lambda u, w: interp(w, [0, .12, .55, 1], [.90, 1, .96, .90]) - np.abs(u), lambda u, w, q, t: rad(q, t) + .0085 + .0175 * max(0, 1 - abs(u) / .230) ** .9 + .0045 * math.exp(-((abs(u) - .60) / .17) ** 2) * math.sin(math.pi * min(1, w * 1.15)) - .0030 * math.exp(-((abs(u) - .34) / .05) ** 2) + .0045 * liscio(.80, .97, abs(u)), 31, 12, .432, .188, 1.50, 1.35, .009))      # dodicesimo giro: finisce sul fianco con un bordo grosso, dietro si vede il cuoio con le sue cinghie
    # ali a V sotto lo scudo
    lo = lambda u: interp(np.abs(u), [0, .16, .40, .70, .90, 1], [1.0, .92, .60, .44, .50, .34]); up = lambda u: interp(np.abs(u), [0, .35, .7, .9, 1], [.0, .0, .0, .04, .16])
    L.append(piastra('ala_l', lambda u, w: np.minimum(lo(u) - w, w - up(u) + .004), lambda u, w, q, t: rad(q, t) + .017 + .030 * max(0, 1 - abs(u) * 1.35) * liscio(0, .5, w) + .008 * abs(u) ** 2, 23, 15, .512, .322, 1.42, 1.9, .007))
    # scudo del ginocchio: piramide con spigolo centrale, bordo dorato, alto oltre lo sbuffo
    def scudo():
        g_ = np.array([-1, -.92, -.83, -.75, -.50, -.25, 0, .25, .50, .75, .83, .92, 1]); U, W = np.meshgrid(g_, g_); w_ = W * .092; m = np.interp(W, [-1, -.70, -.28, .38, .52, .78, 1], [.012, .38, .82, 1.0, .93, .47, .012]); x = U * m * .080; ab = np.abs(U); f = .124 + .058 * np.interp(W, [-1, -.1, 1], [.50, .95, .74]) - ab * m * .062 + .022 * W * (1 - ab)
        cor = np.maximum(ab, np.abs(W)); f = f + .0125 * liscio(.70, .78, cor)      # orlo grosso rialzato; il fondo resta basso e scuro, sopra ci va il secondo strato
        cc = centro(.495); G = np.stack([cc[0] + .006 + x, cc[1] - f, .520 + w_], -1)[::-1]; p = griglia('scudo_l', G, 'piastra', dens=2.0, angolo=35, inverti=True); p.att['uw'] = np.stack([U[::-1].ravel(), .5 - .5 * W[::-1].ravel()], 1); return fissa(doppio(p, .006), 'calf_l')
    def rilievo_ginocchio(U, W, T): c_, g_ = disegno_ginocchio(U, W, T); return .0062 * c_ + .0120 * g_      # le file della rete corrono lungo le frecce
    def scudetto():
        """Il secondo strato: uno scudo più piccolo d'acciaio che esce dalla cornice, a facce, con la costola che lo taglia dall'alto in basso."""
        gu, gw = np.array([-1, -.78, -.56, -.34, -.14, 0, .14, .34, .56, .78, 1]), np.array([-1, -.92, -.84, -.74, -.64, -.51, -.40, -.29, -.16, -.04, .08, .18, .30, .43, .56, .70, .86, 1]); U, T_ = np.meshgrid(gu, gw); ab = np.abs(U); W = T_ + .62 * ab * (1 - T_) * liscio(-1, -.50, T_); m = np.interp(W, [-1, -.60, -.20, .40, .58, .82, 1], [.03, .46, .88, 1.0, .90, .44, .03]); x = U * m * .0540; z_ = W * .066; X_, W_ = x / .080, z_ / .092; M_ = np.interp(W_, [-1, -.70, -.28, .38, .52, .78, 1], [.012, .38, .82, 1.0, .93, .47, .012]); u0 = np.clip(np.abs(X_) / np.maximum(M_, .05), 0, 1)
        f = .124 + .058 * np.interp(W_, [-1, -.1, 1], [.50, .95, .74]) - u0 * M_ * .062 + .022 * W_ * (1 - u0) + .0085 + .0230 * np.clip(1 - np.maximum(ab, np.abs(W + .05) / 1.03), 0, 1) + rilievo_ginocchio(U, W, T_) - .0150 * liscio(.80, 1.0, np.abs(W)) * (.35 + .65 * (W < 0))      # le due punte affondano nella cornice: nessuna fessura
        cc = centro(.495); G = np.stack([cc[0] + .006 + x, cc[1] - f, .520 + .001 + z_], -1)[::-1]; p = griglia('scudetto_l', G, 'piastra', dens=2.0, angolo=40, inverti=True); p.att['uw'] = np.stack([U[::-1].ravel(), .5 - .5 * W[::-1].ravel()], 1); p.att['fr'] = np.stack([T_[::-1].ravel()] * 2, 1); return fissa(doppio(p, .0075), 'calf_l')
    L += [scudo(), scudetto()]
    # strato di mezzo: due alette appuntite che spuntano ai lati, tra lo scudo e le ali
    lo2 = lambda u: interp(np.abs(u), [0, .30, .62, 1], [1.0, .80, .60, .30]); up2 = lambda u: interp(np.abs(u), [0, .45, .75, 1], [.30, .26, .16, .0])
    L.append(piastra('aletta_l', lambda u, w: np.minimum(lo2(u) - w, w - up2(u) + .004), lambda u, w, q, t: rad(q, t) + .022 + .026 * max(0, 1 - abs(u) * 1.4) + .012 * abs(u) ** 2, 17, 11, .566, .420, 1.12, 1.6, .005))
    # cinghie vere, con lo spessore: sotto il ginocchio e a mezzo polpaccio
    for nome, q0, la, pi in (('cinta_l', .452, .030, .0), ('cintina_l', .322, .013, .006), ('cinghietta_l', .214, .030, -.006)):
        A_ = np.linspace(-math.pi, math.pi, 28, endpoint=False); Pp = np.array([centro(q0) * V(1, 1, 0) + V(0, 0, q0 + pi * math.cos(t)) + V(math.sin(t), -math.cos(t), 0) * (rad(q0, t) + .002) for t in A_]); b = nastro(nome, Pp, la, ts, 'cuoio_d', alto=.0115 if nome == 'cinghietta_l' else .0085, dentro=.0, nu=3, chiuso=True, dens=1.0); L.append(fissa(b, 'calf_l'))
    # borchia tonda ai due lati, dove la cinghia si aggancia
    for nome, seg, zp, xp, yp in (  # pomoli piatti: uno alla cinghia del ginocchio, uno allo snodo della caviglia
        ('perno_l', 1, .468, .0905, .004), ('pernoi_l', -1, .468, .0905, .004), ('pernob_l', 1, .196, .0665, .012), ('pernobi_l', -1, .196, .0665, .012)):
        o = centro(zp) + V(seg * xp, yp, 0); r = np.linspace(0, 1, 5); t = np.linspace(0, 2 * np.pi, 17); rr_, tt = np.meshgrid(r, t, indexing='ij'); o = o - V(seg * .004 * (zp < .3), 0, 0); G = o + np.stack([seg * ((.007 if zp > .3 else .005) * np.sqrt(np.clip(1 - rr_ ** 2 * .9, 0, 1)) + .002 - .010 * (rr_ > .99)), np.cos(tt) * rr_ * .021, np.sin(tt) * rr_ * .029], -1)
        p = griglia(nome, G, 'piastra', dens=1.6, angolo=60, inverti=seg < 0, uv=np.stack([.03 + .021 * rr_ * np.cos(tt), .03 + .029 * rr_ * np.sin(tt)], -1)); p = fissa(p, 'calf_l')
        if nome != 'perno_l': g0 = [k for k in L if k.nome == 'perno_l'][0]; p.gemello = g0; p.uv = g0.uv.copy()
        L.append(p)
    # fibbie di bronzo sulle cinghie, dietro e di fuori
    for nome, q0, t, w, h in (('fibb_a_l', .452, 2.35, .044, .042), ('fibb_b_l', .322, 2.05, .030, .030), ('fibb_c_l', .212, 2.25, .044, .046)):
        n = V(math.sin(t), -math.cos(t), 0); p = fissa(fibbietta(nome, centro(q0) * V(1, 1, 0) + V(0, 0, q0) + n * (rad(q0, t) + .0085), n, V(0, 0, 1), w, h, .0038), 'calf_l')
        if nome != 'fibb_a_l': g0 = [k for k in L if k.nome == 'fibb_a_l'][0]; p.gemello = g0; p.uv = g0.uv.copy()
        L.append(p)
    # cavigliera svasata con la punta sul davanti e l'orlo dorato
    nu, nv = 37, 9; U = np.linspace(-1.95, 1.95, nu); G = np.zeros((nv, nu, 3)); fr = np.exp(-(U / .42) ** 2); lat = np.exp(-((np.abs(U) - 1.45) / .50) ** 2); zt = .205 + .062 * np.clip(1 - np.abs(U) / .62, 0, 1) - .016 * np.exp(-((np.abs(U) - .85) / .25) ** 2); zb = .152 + .008 * fr - .026 * lat; ZA = np.zeros((nv, nu))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        q = zt + (zb - zt) * w; ZA[j] = q; r = np.array([rad(max(x, .12), t) for x, t in zip(q, U)]) + .0105 + (.012 + .018 * np.clip(np.cos(U), 0, 1) ** 2) * w ** 1.6 + .019 * np.clip(1 - np.abs(U) / .40, 0, 1) + .0035 * (w > .86); G[j] = np.array([centro(x) for x in np.maximum(q, .12)]) * V(1, 1, 0) + np.stack([0 * q, 0 * q, q], 1) + np.stack([np.sin(U), -np.cos(U), 0 * U], 1) * r[:, None]
    p = griglia('cavigliera_l', G, 'piastra', dens=1.6, angolo=42, inverti=True); p.att['uw'] = np.stack([np.tile(U, nv), np.repeat(np.linspace(0, 1, nv), nu)], 1); L.append(mescola(doppio(p, .006), {'calf_l': 1}))
    L += scarpa(c)
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))
    a0 = [q for q in L if q.nome == 'fibb_a_l'][0]
    for p in pz[-2 * len(L):]:
        if p.nome.startswith('fibb_') and p is not a0: p.gemello = a0; p.uv = a0.uv.copy()
    for p in pz[-len(L):]:      # i gemelli dei gemelli puntano al primo
        while p.gemello is not None and p.gemello.gemello is not None: p.gemello = p.gemello.gemello
def disegno_ginocchio(U, W, T):
    """Undicesimo giro: tre coste a freccia, una dentro l'altra, e in alto una gemma a rombo. Niente costola nel mezzo: faceva una croce. Restituisce coste e gemma (0-1), uguali per la forma e per la pittura."""
    a = np.abs(U); c_ = np.max([np.clip(1 - np.abs(T - q) / w_, 0, 1) for q, w_ in ((-.74, .10), (-.40, .11), (-.04, .12))], 0) * liscio(1.0, .86, a) * liscio(.97, .86, np.abs(W)); g_ = np.clip(1.5 * (1 - (a / .34 + np.abs(W - .46) / .34)), 0, 1); return c_, g_
def scarpa(c):
    """Scarpa corazzata: tomaia, linguetta e lamina, puntale a becco, suola a tacco. Letta dal profilo e, per la punta, dal fronte."""
    YT, L = .084, []; lung = .304; cxf = lambda y: interp(y, [-.225, -.12, .08], [.209, .214, .204]); e = .84
    s_ = np.array([0, .002, .005, .014, .03, .07, .115, .15, .185, .215, .24, .262, .280, .293, .302]); y = YT - s_; hw = interp(s_, [0, .002, .005, .014, .03, .07, .115, .17, .215, .25, .275, .293, .302], [.0002, .014, .023, .032, .0395, .043, .045, .053, .0575, .0575, .0540, .0460, .0330])
    ht = interp(s_, [0, .008, .02, .035, .07, .115, .15, .185, .215, .245, .272, .288, .302], [.072, .098, .124, .138, .147, .146, .130, .106, .088, .077, .074, .070, .056]); zs = .024 + .013 * liscio(.225, .305, s_)
    a = np.linspace(0, np.pi, 19); X = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; H = np.abs(np.sin(a)) ** .86
    def peso(p): b = liscio(-.115, -.155, p.v[:, 1]); g = liscio(.115, .150, p.v[:, 2]); return mescola(p, {'ball_l': b * (1 - g), 'foot_l': (1 - b) * (1 - g), 'calf_l': g})
    G = np.stack([cxf(y)[:, None] + (hw * (1 - .05 * liscio(.23, .26, s_)))[:, None] * X, np.repeat(y[:, None], len(a), 1), zs[:, None] + ((ht - zs) * (1 - .15 * liscio(.23, .26, s_)))[:, None] * H], -1); p = griglia('tomaia_l', G, 'cuoio_d', dens=1.35, angolo=75, inverti=True); L.append(peso(p))
    def guscio(nome, s0, s1, a0, a1, off, onda, nu, nv, dens, spess, becco=0.0):
        G = np.zeros((nv, nu, 3))
        for j, q in enumerate(np.linspace(0, 1, nv)):
            for i, al in enumerate(np.linspace(a0, a1, nu)):
                s = s0 + (s1 - s0) * q + onda * math.sin(al) ** 2 * (1 - q if becco else q); la = .0035 * (q > .99 if not becco else q < .01); fi = 1 - (.88 if becco and q == 1 else 0); w, h, x0, z0 = np.interp(s, s_, hw), np.interp(s, s_, ht), cxf(YT - s), np.interp(s, s_, zs); G[j, i] = (x0 - np.sign(math.cos(al)) * abs(math.cos(al)) ** e * (w + off + la) * fi, YT - s - (off if s > .28 else 0) - (.0035 if becco and q == 1 else 0), z0 + fi * (h - z0 + off + la + becco * max(0, 1 - abs(al - math.pi / 2) / .95) ** 1.15 * (1 - .45 * q)) * ((1 - .36 * bool(becco)) * max(0, math.sin(al)) ** .86 + (.36 * (1 - abs(al - math.pi / 2) / (math.pi / 2)) if becco else 0)))
                if becco and q == 1: G[j, i, 2] = z0 + (h - z0) * (.52 + .10 * math.sin(al))      # la punta si chiude su uno spigolo
        p = griglia(nome, G, 'piastra', dens=dens, angolo=45, inverti=True); p.att['q'] = np.stack([np.repeat(np.linspace(0, 1, nv), nu)] * 2, 1); return peso(doppio(p, spess))
    # tre lamelle larghe, ognuna sopra quella davanti, con l'orlo rialzato
    L.append(guscio('linguetta_l', .092, .140, .34, math.pi - .34, .0180, .014, 15, 5, 1.5, .006)); L.append(guscio('lamina_l', .134, .180, .24, math.pi - .24, .0140, .014, 15, 4, 1.5, .006)); L.append(guscio('laminb_l', .174, .218, .14, math.pi - .14, .0100, .012, 17, 4, 1.4, .005)); L.append(guscio('tallone_l', .0025, .062, .02, math.pi - .02, .0055, -.026, 15, 6, 1.2, .004))
    # punta di ferro (dodicesimo giro: "un beccuccio arricciato"): come nella tavola una piastra larga che sale appena fino a uno spigolo a tetto, poi la fronte scende dritta in avanti e si posa sulla suola
    P_s = np.array([.234, .247, .260, .272, .2815, .2885, .2960, .3035, .3105]); P_w = np.array([.0610, .0610, .0600, .0580, .0555, .0530, .0505, .0470, .0420]); P_h = np.array([.0870, .0840, .0825, .0835, .0880, .0925, .0790, .0610, .0430]); nu = 17; al = np.linspace(0, math.pi, nu); G = np.zeros((9, nu, 3)); tri = 1 - np.abs(al - math.pi / 2) / (math.pi / 2); forma_ = .66 * np.sin(al) ** .62 + .34 * tri
    for j in range(9): s = P_s[j] - .012 * tri ** 1.3 * max(0, 1 - j / 4) + .008 * tri * min(1, j / 5); z0 = min(np.interp(P_s[j], s_, zs) + .001, .0375); G[j] = np.stack([cxf(YT - P_s[j]) - np.sign(np.cos(al)) * np.abs(np.cos(al)) ** .74 * P_w[j], YT - s, z0 + (P_h[j] - z0) * forma_], -1)
    p = griglia('puntale_l', G, 'piastra', dens=1.8, angolo=38, inverti=True); p.att['q'] = np.stack([np.repeat(np.arange(9.), nu), np.tile(tri, 9)], 1); L.append(peso(doppio(p, .003)))
    for nome, s, al in (('fibb_d_l', .150, .74), ('fibb_e_l', .204, .50)):      # fibbie tonde sulle lamine, di fuori
        al = math.pi - al; w, h, x0, z0 = np.interp(s, s_, hw), np.interp(s, s_, ht), cxf(YT - s), np.interp(s, s_, zs); o = V(x0 + abs(math.cos(al)) ** e * (w + .023), YT - s - .006, z0 + (h - z0 + .023) * math.sin(al) ** .86); L.append(peso(fibbietta(nome, o, norm(V(.75, -.10, .65)), V(0, .2, 1), *((.036, .036, .0036) if nome == 'fibb_d_l' else (.026, .026, .0030)))))
    # suola: tacco, arco, pianta con la punta alzata
    ys = np.concatenate([[0, .006], np.linspace(.03, .29, 12), [.310, .3245]]); w = np.interp(ys, s_, hw) + .0095; w[0] *= .80; w[-2] = .0550; w[-1] = .0430; cx = cxf(YT - ys); g = np.concatenate([np.stack([cx - w, YT + .004 - ys], 1), np.stack([cx + w, YT + .004 - ys], 1)[::-1]]); sg = np.r_[ys, ys[::-1]]; alza = .015 * liscio(.215, .315, sg); arco = .013 * liscio(.064, .068, sg) * liscio(.125, .110, sg)
    zt = .034 - .010 * liscio(.05, .13, sg) + .013 * liscio(.225, .305, sg); m = g.mean(0); S = np.array([np.c_[m + (g - m) * k, z] for z, k in ((arco + alza, .970), (arco + alza + .0025, .985), (arco * .4 + alza * .45 + zt * .55, .985), (arco * .4 + alza * .42 + zt * .58 + .0006, 1.012), (zt + .001, 1.012), (zt + .004, .99), (zt + .004, .90))]); S = np.concatenate([S, S[:, :1]], 1)
    p = griglia('suola_l', S, 'guardolo', dens=1.2, angolo=40, inverti=True); p.att['alto'] = np.stack([np.repeat([0, .1, .52, .58, .85, 1, 1.], S.shape[1])] * 2, 1); L.append(peso(p))
    n = len(g); q = Pezzo('sotto_l', S[0, :-1], [(i, i + 1, n - 2 - i, n - 1 - i) for i in range(n // 2 - 1)], S[0, :-1, :2], 'suola', dens=.3); L.append(peso(q)); return L
