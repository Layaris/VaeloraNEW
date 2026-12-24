"""Gambe del Guerriero misurate sulla tavola: calzoni a sbuffo, gambale di cuoio, ginocchiera a scudo, ali, costa della tibia, cavigliera svasata, scarpa.
z e larghezze in metri dalle sagome di fronte, retro e profilo; ogni vertice sa dove cade sulla bozza."""
import math
import numpy as np
from geo import *
import foto
def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p
F1 = lambda x, y: (x / 3, 280 + y / 3)            # ingrandimenti usati per misurare
R3 = lambda x, y: (x / 3, 380 + y / 3)
P3 = lambda x, y: (x / 3 - 334, 380 + y / 3)
F6 = lambda x, y: (150 + x / 6, 520 + y / 6)
P6 = lambda x, y: (20 + (x - 900) / 6, 520 + y / 6)
def ell(a, av, di, fu, de):
    c, s = np.cos(a), np.sin(a); return 1 / np.sqrt((c / np.where(c > 0, av, di)) ** 2 + (s / np.where(s > 0, fu, de)) ** 2)
def viste_tonde(p, z, ang, righe, forza=(1, 1, .95), vela=None):
    """ang: 0 davanti, +90 verso l'esterno, 180 dietro. righe: nome -> (z, bordo esterno/dietro, bordo interno/davanti)."""
    for (n, K), fz in zip(righe.items(), forza):
        g = foto.riga(z, foto.dentro(n, sorted(K))); fa = {'fronte': 0, 'retro': math.pi, 'profilo': math.pi / 2}[n]
        s = .5 + .5 * np.cos(ang) if n == 'profilo' else .5 - .5 * np.sin(ang); X, Y = g(np.clip(s, .04, .96)); w = np.clip(np.cos(ang - fa), 0, 1) * fz
        if n != 'profilo': w = np.maximum(w, .02 + .75 * (np.sin(ang) < 0) * np.abs(np.cos(ang)))
        if n == 'retro': w = np.maximum(w, .03)
        foto.segna(p, n, X, Y, w * (vela(z, ang) if vela and n == 'fronte' else 1))
    return p

# ------------------------------------------------------------------ calzoni
CAL = {'fronte': [(1.14, *F1(890, 120), *F1(985, 130)), (.95, *F1(870, 370), *F1(985, 375)), (.84, *F1(770, 500), *F1(965, 500)), (.77, *F1(700, 580), *F1(955, 575)), (.715, *F1(612, 640), *F1(948, 640)), (.65, *F1(565, 710), *F1(932, 715)), (.60, *F1(548, 770), *F1(920, 790)), (.55, *F1(556, 825), *F1(905, 855)), (.515, *F1(590, 850), *F1(865, 895)), (.49, *F1(610, 855), *F1(830, 902)), (.44, *F1(625, 860), *F1(800, 905))],
       'retro': [(1.14, *R3(305, 15), *R3(440, 15)), (.915, *R3(300, 60), *R3(442, 60)), (.86, *R3(275, 125), *R3(445, 125)), (.80, *R3(240, 200), *R3(452, 200)), (.745, *R3(208, 262), *R3(468, 262)), (.69, *R3(182, 325), *R3(464, 325)), (.64, *R3(152, 380), *R3(458, 380)), (.59, *R3(130, 440), *R3(450, 440)), (.55, *R3(130, 488), *R3(442, 490)), (.515, *R3(160, 528), *R3(430, 555)), (.49, *R3(200, 538), *R3(405, 572)), (.44, *R3(215, 540), *R3(390, 575))],
       'profilo': [(1.14, *P3(1160, 150), *P3(1390, 140)), (.86, *P3(1155, 180), *P3(1385, 130)), (.80, *P3(1138, 215), *P3(1384, 180)), (.745, *P3(1115, 262), *P3(1384, 250)), (.69, *P3(1086, 330), *P3(1384, 320)), (.64, *P3(1068, 385), *P3(1386, 375)), (.59, *P3(1072, 440), *P3(1392, 430)), (.55, *P3(1066, 490), *P3(1290, 480)), (.515, *P3(1080, 525), *P3(1235, 520)), (.49, *P3(1102, 545), *P3(1225, 540)), (.44, *P3(1110, 548), *P3(1220, 545))]}
#         z     avanti dietro fuori  dentro  centro x   y
AGIO = [(1.135, .110, .112, .104, .10, .075, .0), (1.0, .110, .120, .108, .10, .093, .005), (.90, .102, .112, .100, .100, .112, .0), (.80, .102, .102, .098, .100, .126, -.008), (.715, .108, .102, .106, .106, .138, -.018), (.65, .120, .112, .120, .116, .150, -.026), (.60, .131, .121, .133, .130, .160, -.032), (.560, .132, .122, .137, .134, .165, -.030), (.530, .118, .112, .124, .126, .165, -.026), (.503, .100, .096, .104, .110, .163, -.020), (.488, .088, .086, .088, .096, .162, -.014), (.490, .074, .074, .076, .080, .161, -.010), (.505, .066, .066, .070, .070, .160, -.010)]
def banda(viste, z, a, b0, b1, passo):
    """Rilievo largo letto dalla pittura (pieghe) su una griglia z x angolo."""
    class G: pass
    ZZ, AA = np.meshgrid(z, a, indexing='ij'); g = G(); g.v = np.zeros((ZZ.size, 3)); g.att = {}; viste_tonde(g, ZZ.ravel(), AA.ravel(), viste); num = den = 0
    for k, q in g.att.items(): w = q[:, 2] ** 5 + 1e-9; num = num + foto.lum(foto.leggi(k[6:], q[:, 0], q[:, 1])) * w; den = den + w
    L = np.log(num / den + .05).reshape(ZZ.shape); n = L.shape[1]; W = np.concatenate([L, L, L], 1); return (foto.sfoca(W, b0 / passo) - foto.sfoca(W, b1 / passo))[:, n:2 * n]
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
    zf = np.linspace(.50, 1.13, 210); af = np.linspace(-math.pi, math.pi, 300, endpoint=False); B = banda(CAL, zf, af, .009, .045, .003); jz = np.clip(np.searchsorted(zf, z), 0, 209); ia = (np.arange(nt) / nt * 300).astype(int); giu = np.arange(nz) >= nz - 6
    R = R + (np.clip(B[jz][:, ia], -.5, .4) * .030 * interp(z, [.47, .52, .70, .85, .95], [.3, 1, .8, .35, 0])[:, None]) * np.where(giu, .4, 1)[:, None]
    # pieghe raccolte sopra il ginocchio e grinze lunghe verso l'inguine
    for m, k, am, f in ((7, 0, .0045, .4), (11, 9, .0035, 2.0), (17, -14, .0022, 4.0)): R = R + am * (1 - 2 * np.abs(np.sin((a[None] * m + k * (z[:, None] - .6) + f) / 2))) * interp(z, [.47, .50, .56, .66, .80], [.4, 1.6, 1.0, .45, 0])[:, None]
    X_, F_ = np.sin(a)[None] * R, np.cos(a)[None] * R; piano = (.082 + .030 * liscio(.53, .60, z) + .06 * liscio(.60, .64, z))[:, None] + .5 * np.clip(np.abs(X_) - .066, 0, 1); k = (np.cos(a) > 0)[None] & (F_ > piano) & (z < .64)[:, None]; F2 = np.where(k, piano + (F_ - piano) * .12, F_); R = np.where(k, np.hypot(X_, F2), R)      # la stoffa si schiaccia dietro lo scudo
    R = np.c_[R, R[:, 0]]; G = C[:, None] + np.stack([np.sin(th)[None] * R, -np.cos(th)[None] * R, 0 * R], -1)
    G[:, :, 2] -= (.020 * liscio(.53, .485, z) * (.6 + .4 * np.sin(np.arange(nz) * 0)))[:, None] * (.5 - .5 * np.sin(th))[None]       # lo sbuffo ricade di più verso l'interno
    G[:, :, 0] = np.maximum(G[:, :, 0], np.where(z > .845, .0005, .012 * liscio(.845, .72, z) * liscio(.44, .6, z))[:, None])
    p = griglia('calzone_l', G, 'calzoni', dens=.72, angolo=180, inverti=True, dipinto=dict(base='tela', tono=.135, largo=.05, quota=.75, alto=.0016, forma=.0042, oro=0, satura=1.0, guadagno=.92)); Z = np.repeat(z[:, None], nt + 1, 1).ravel(); viste_tonde(p, Z, np.tile(th, nz), CAL, vela=lambda z, a: 1 - np.exp(-(a / .75) ** 6) * liscio(.625, .60, z))
    x = p.v[:, 0]; pel = np.clip(liscio(.86, 1.04, Z + .10 * np.clip(.08 - x, 0, .08) / .08), 0, 1); cal = liscio(.60, .50, Z); mescola(p, {'pelvis': pel, 'thigh_l': (1 - pel) * (1 - cal), 'calf_l': (1 - pel) * cal}); pz += [p, p.specchia('calzone_r')]
    c.t_cal = bvh_pezzi(*pz[-2:]); c.t_cal_l = bvh_pezzi(pz[-2])

# ------------------------------------------------------------------ gambale, piastre, scarpa
GAM = {'fronte': [(.52, *F6(262, 230), *F6(660, 345)), (.505, *F6(255, 255), *F6(655, 375)), (.47, *F6(240, 340), *F6(640, 455)), (.43, *F6(205, 440), *F6(615, 555)), (.38, *F6(198, 560), *F6(585, 672)), (.32, *F6(190, 700), *F6(535, 800)), (.26, *F6(178, 835), *F6(462, 918)), (.215, *F6(160, 935), *F6(430, 1013)), (.19, *F6(125, 1000), *F6(410, 1083)), (.165, *F6(110, 1070), *F6(395, 1150)), (.135, *F6(85, 1160), *F6(382, 1212)), (.11, *F6(85, 1165), *F6(382, 1215))],
       'retro': [(.52, *R3(172, 535), *R3(360, 555)), (.505, *R3(172, 545), *R3(360, 565)), (.47, *R3(168, 588), *R3(358, 610)), (.43, *R3(160, 628), *R3(356, 660)), (.38, *R3(155, 686), *R3(338, 690)), (.32, *R3(152, 757), *R3(312, 757)), (.26, *R3(148, 827), *R3(275, 827)), (.215, *R3(140, 880), *R3(256, 880)), (.19, *R3(122, 909), *R3(255, 909)), (.165, *R3(118, 938), *R3(252, 938)), (.135, *R3(118, 975), *R3(248, 990)), (.11, *R3(120, 995), *R3(248, 1000))],
       'profilo': [(.52, *P6(975, 262), *P6(1275, 262)), (.505, *P6(972, 290), *P6(1280, 290)), (.47, *P6(945, 370), *P6(1290, 370)), (.43, *P6(930, 455), *P6(1290, 463)), (.38, *P6(945, 582), *P6(1285, 582)), (.32, *P6(972, 720), *P6(1272, 720)), (.26, *P6(992, 861), *P6(1250, 861)), (.215, *P6(980, 967), *P6(1265, 967)), (.19, *P6(968, 1025), *P6(1285, 1025)), (.165, *P6(960, 1083), *P6(1300, 1083)), (.135, *P6(965, 1130), *P6(1290, 1130)), (.11, *P6(970, 1140), *P6(1280, 1140))]}
#         z     avanti dietro  lati   cy oltre l'asse
RG = [(.517, .074, .072, .076, .014), (.505, .076, .076, .080, .016), (.47, .077, .082, .084, .020), (.432, .076, .088, .088, .022), (.425, .073, .078, .080, .022), (.38, .072, .076, .078, .020), (.32, .063, .066, .067, .014), (.26, .056, .056, .056, .006), (.215, .055, .052, .051, .002), (.17, .055, .052, .050, .0), (.12, .052, .050, .046, .0)]
ARM = dict(base='cuoio', tono=.155, largo=.05, quota=.55, alto=.0020, forma=.0022, oro=1, satura=1.05, guadagno=1.12)
def ax(z): return V(interp(z, [.077, .533], [.204, .153]), interp(z, [.077, .30, .533], [-.009, .000, -.022]), z)
def gambe(c, pz):
    K = np.array(sorted(RG)); a = np.linspace(-math.pi, math.pi, 33); z = np.concatenate([[.517, .505, .490, .470, .450, .434, .425], np.linspace(.41, .12, 15)]); rr = [np.interp(z, K[:, 0], K[:, i]) for i in range(1, 5)]; nz = len(z); L = []
    cen = np.array([ax(q) + V(0, e, 0) for q, e in zip(z, rr[3])]); di = np.stack([np.sin(a), -np.cos(a), 0 * a], 1); R = np.array([ell(a, rr[0][j], rr[1][j], rr[2][j], rr[2][j]) for j in range(nz)]); G = cen[:, None] + di[None] * R[..., None]
    s = griglia('gambale_l', G, 'gambale', dens=1.0, angolo=70, inverti=True, dipinto=ARM); ZZ = np.repeat(z[:, None], 33, 1).ravel(); viste_tonde(s, ZZ, np.tile(a, nz), GAM); pal = liscio(.15, .115, ZZ) * .6; mescola(s, {'calf_l': 1 - pal, 'foot_l': pal}); L.append(s); ts = bvh_pezzi(s)
    centro = lambda q: ax(q) + V(0, np.interp(q, K[:, 0], K[:, 4]), 0)
    def rad(q, t): return float(ell(np.array([t]), *[np.array([np.interp(q, K[:, 0], K[:, i])]) for i in (1, 2, 3, 3)])[0])
    # le piastre si leggono in proiezione: di fronte lungo l'asse inclinato della gamba, di lato dal profilo
    ew, eu = np.array([.349, -.937]), np.array([.937, .349])
    def proietta(p, O, zO, kf=1.0):
        """O: punto della bozza di fronte (ingrandimento 6x) che sta sull'asse alla quota zO."""
        N = normali_vertici(p.v, p.f); xo = p.v[:, 0] - np.array([ax(q)[0] for q in p.v[:, 2]]); dz = p.v[:, 2] - zO; k = 397 * 6; Q = np.array(O) + ew * (dz * k)[:, None] - eu * (xo * k * kf)[:, None]; X, Y = F6(Q[:, 0], Q[:, 1]); wf = np.clip(-N[:, 1], 0, 1)
        X2 = 1125 + (-(p.v[:, 1]) + .010) * 390 * 6; Y2 = (245 - p.v[:, 2] * 390) * 6; X2, Y2 = P6(X2, Y2); foto.segna(p, 'fronte', X, Y, np.maximum(wf, .05)); foto.segna(p, 'profilo', X2, Y2, np.clip(np.abs(N[:, 0]) - .28, 0, 1) * 1.05)
    def piastra(nome, sagoma, raggio_, nu, nv, z0, z1, apre, dens, spess, O, zO, kf=1.0, dip=None):
        """u -1..1 dal lato interno all'esterno, w 0..1 dall'alto in basso; sagoma>0 si tiene; raggio_(u,w,z,angolo) distanza dal centro."""
        U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3))
        for j in range(nv):
            q = z0 + (z1 - z0) * W[j, 0]
            for i in range(nu): t = U[j, i] * apre; G[j, i] = centro(np.clip(q, .12, .515)) * V(1, 1, 0) + V(0, 0, q) + V(math.sin(t), -math.cos(t), 0) * raggio_(U[j, i], W[j, 0], q, t)
        p = griglia(nome, G, 'piastra', dens=dens, angolo=38, inverti=True, dipinto=dip or ARM); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); ritaglia(p, sagoma(U.ravel(), W.ravel())); proietta(p, O, zO, kf); return fissa(doppio(p, spess), 'calf_l')
    FER = dict(ARM, base='ferro', tono=.24, quota=.45, alto=.0028, forma=.0036, guadagno=1.15)
    # costa della tibia: tetto a due falde, con la punta che entra nella cavigliera
    L.append(piastra('tibia_l', lambda u, w: interp(w, [0, .2, 1], [1, .80, .85]) - np.abs(u), lambda u, w, q, t: rad(q, t) + .004 + .016 * (1 - abs(u)), 7, 9, .400, .205, .50, 1.3, .004, (345, 690), .355, dip=dict(FER, tono=.24)))
    # ali a V sotto lo scudo
    lo = lambda u: interp(np.abs(u), [0, .20, .48, .80, .93, 1], [1.0, .90, .58, .40, .42, .30]); up = lambda u: interp(np.abs(u), [0, .35, .7, .9, 1], [.0, .0, .0, .04, .16])
    L.append(piastra('ala_l', lambda u, w: np.minimum(lo(u) - w, w - up(u) + .004), lambda u, w, q, t: rad(q, t) + .008 + .024 * max(0, 1 - abs(u) * 1.5) * liscio(0, .5, w) + .006 * abs(u), 19, 13, .505, .362, 1.38, 1.5, .005, (370, 630), .362, kf=.93, dip=FER))
    # scudo del ginocchio: piramide con spigolo centrale, bordo dorato, alto oltre lo sbuffo
    def scudo():
        nu, nv = 13, 13; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv)); w_ = W * .068; m = np.interp(W, [-1, -.80, -.38, .20, .55, 1], [.012, .34, .92, 1.0, .72, .012]); x = U * m * .066; ab = np.abs(U); f = .118 + .058 * np.interp(W, [-1, -.1, 1], [.55, .95, .62]) - ab * m * .056 + .020 * W * (1 - ab)
        f = f + .006 * np.clip(1 - np.maximum(ab, np.abs(W)) * 1.5, 0, 1) - .004 * ((np.maximum(ab, np.abs(W) ** 2) > .74) & (np.maximum(ab, np.abs(W) ** 2) < .80))
        cc = centro(.505); G = np.stack([cc[0] + .006 + x, cc[1] - f, .532 + w_], -1)[::-1]; p = griglia('scudo_l', G, 'piastra', dens=2.0, angolo=35, inverti=True, dipinto=dict(FER, tono=.30)); proietta(p, (495, 237), .532); return fissa(doppio(p, .006), 'calf_l')
    L.append(scudo())
    # borchia tonda ai due lati, dove la cinghia si aggancia
    for nome, seg in (('perno_l', 1), ('pernoi_l', -1)):
        o = centro(.468) + V(seg * .0885, .004, 0); r = np.linspace(0, 1, 5); t = np.linspace(0, 2 * np.pi, 17); rr_, tt = np.meshgrid(r, t, indexing='ij'); G = o + np.stack([seg * (.007 * np.sqrt(np.clip(1 - rr_ ** 2 * .9, 0, 1)) + .002 - .010 * (rr_ > .99)), np.cos(tt) * rr_ * .021, np.sin(tt) * rr_ * .029], -1)
        p = griglia(nome, G, 'piastra', dens=1.6, angolo=60, inverti=seg < 0, uv=np.stack([.03 + .021 * rr_ * np.cos(tt), .03 + .029 * rr_ * np.sin(tt)], -1), dipinto=ARM); X, Y = P6(1095 - (p.v[:, 1] - o[1]) * 390 * 6 * .98, 385 - (p.v[:, 2] - o[2]) * 390 * 6); foto.segna(p, 'profilo', X, Y, 1); p = fissa(p, 'calf_l')
        if seg < 0: p.gemello = L[-1]; p.uv = L[-1].uv.copy()
        L.append(p)
    # cavigliera svasata con la punta sul davanti e l'orlo dorato
    nu, nv = 33, 8; U = np.linspace(-math.pi, math.pi, nu); G = np.zeros((nv, nu, 3)); fr = np.exp(-(U / .42) ** 2); lat = np.exp(-((np.abs(U) - 1.75) / .55) ** 2); zt = .196 + .050 * np.clip(1 - np.abs(U) / .75, 0, 1); zb = .156 + .006 * fr - .024 * lat; ZA = np.zeros((nv, nu))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        q = zt + (zb - zt) * w; ZA[j] = q; r = np.array([rad(max(x, .12), t) for x, t in zip(q, U)]) + .004 + (.010 + .014 * np.clip(np.cos(U), 0, 1) ** 2) * w ** 1.6 + .012 * np.clip(1 - np.abs(U) / .55, 0, 1) + .003 * (w > .86); G[j] = np.array([centro(x) for x in np.maximum(q, .12)]) * V(1, 1, 0) + np.stack([0 * q, 0 * q, q], 1) + np.stack([np.sin(U), -np.cos(U), 0 * U], 1) * r[:, None]
    p = griglia('cavigliera_l', G, 'piastra', dens=1.35, angolo=45, inverti=True, dipinto=dict(ARM, tono=.20)); viste_tonde(p, ZA.ravel(), np.tile(U, nv), GAM); L.append(mescola(doppio(p, .005), {'calf_l': 1}))
    L += scarpa(c)
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))
    for n in ('pernoi',): pz[-len(L) + [q.nome for q in L].index(n + '_l')].gemello = [q for q in L if q.nome == 'perno_l'][0]
def scarpa(c):
    """Scarpa corazzata: tomaia, linguetta e lamina, puntale a becco, suola a tacco. Letta dal profilo e, per la punta, dal fronte."""
    YT, L = .084, []; lung = .304; cxf = lambda y: interp(y, [-.225, -.12, .08], [.209, .214, .204]); e = .66
    s_ = np.array([0, .010, .03, .07, .115, .15, .185, .215, .24, .262, .280, .293, .302]); y = YT - s_; hw = interp(s_, [0, .010, .03, .07, .115, .17, .215, .25, .275, .293, .302], [.0002, .031, .040, .044, .046, .053, .057, .055, .046, .031, .014])
    ht = interp(s_, [0, .010, .03, .07, .115, .15, .185, .215, .245, .272, .288, .302], [.120, .136, .142, .148, .146, .130, .106, .087, .074, .076, .060, .036]); zs = .024 + .008 * liscio(.25, .30, s_)
    a = np.linspace(0, np.pi, 19); X = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e; H = np.abs(np.sin(a)) ** .74
    def dip(p, fronte=True):
        N = normali_vertici(p.v, p.f); Xp, Yp = P6(925 + (YT - p.v[:, 1]) * 390 * 6 * .985, 1468 - p.v[:, 2] * 390 * 6); foto.segna(p, 'profilo', Xp, Yp, np.clip(np.abs(N[:, 0]) + .25, 0, 1))
        dx = p.v[:, 0] - cxf(p.v[:, 1]); d = np.clip(p.v[:, 1] - (YT - lung), 0, 1); Xf, Yf = F6(160 - dx * 2382 * interp(d, [0, .06, .14], [1.22, 1.20, .98]) + d * 330, 1525 - p.v[:, 2] * 2382 * .98 - d * 420); foto.segna(p, 'fronte', Xf, Yf, np.clip(-N[:, 1] * 1.1 + .85 * np.clip(N[:, 2], 0, 1), 0, 1) * liscio(.20, .15, d) if fronte else 0 * d)
    def peso(p): b = liscio(-.115, -.155, p.v[:, 1]); g = liscio(.115, .150, p.v[:, 2]); return mescola(p, {'ball_l': b * (1 - g), 'foot_l': (1 - b) * (1 - g), 'calf_l': g})
    CU = dict(ARM, tono=.17); G = np.stack([cxf(y)[:, None] + hw[:, None] * X, np.repeat(y[:, None], len(a), 1), zs[:, None] + (ht - zs)[:, None] * H], -1); p = griglia('tomaia_l', G, 'cuoio_d', dens=1.35, angolo=75, inverti=True, dipinto=CU); dip(p); L.append(peso(p))
    def guscio(nome, s0, s1, a0, a1, off, onda, nu, nv, dens, spess, d=CU, becco=0.0):
        G = np.zeros((nv, nu, 3))
        for j, q in enumerate(np.linspace(0, 1, nv)):
            for i, al in enumerate(np.linspace(a0, a1, nu)):
                s = s0 + (s1 - s0) * q + onda * math.sin(al) ** 2 * (q if s1 > s0 else 0); w, h, x0, z0 = np.interp(s, s_, hw), np.interp(s, s_, ht), cxf(YT - s), np.interp(s, s_, zs); G[j, i] = (x0 - np.sign(math.cos(al)) * abs(math.cos(al)) ** e * (w + off), YT - s - (off if s > .28 else 0), z0 + (h - z0 + off + becco * q * math.sin(al) ** 6) * max(0, math.sin(al)) ** .74)
        p = griglia(nome, G, 'piastra', dens=dens, angolo=45, inverti=True, dipinto=d); dip(p); return peso(doppio(p, spess))
    L.append(guscio('linguetta_l', .118, .158, .62, math.pi - .62, .008, .020, 11, 4, 1.6, .004)); L.append(guscio('lamina_l', .165, .196, .72, math.pi - .72, .006, .016, 11, 4, 1.6, .004))
    L.append(guscio('puntale_l', .252, .306, .0, math.pi, .005, -.010, 15, 5, 1.8, .003, dict(ARM, base='ferro', tono=.34, quota=.4, oro=.6, guadagno=1.2), .008))
    # suola: tacco, arco, pianta con la punta alzata
    ys = np.concatenate([[0, .006], np.linspace(.03, .29, 12), [.302, .309]]); w = np.interp(ys, s_, hw) + .0065; w[0] *= .75; w[-1] = .012; cx = cxf(YT - ys); g = np.concatenate([np.stack([cx - w, YT + .004 - ys], 1), np.stack([cx + w, YT + .004 - ys], 1)[::-1]]); sg = np.r_[ys, ys[::-1]]; alza = .012 * liscio(.235, .31, sg); arco = .013 * liscio(.064, .068, sg) * liscio(.125, .110, sg)
    zt = .034 - .010 * liscio(.05, .13, sg) + .010 * liscio(.25, .31, sg); m = g.mean(0); S = np.array([np.c_[m + (g - m) * k, z] for z, k in ((arco + alza, .985), (arco + alza + .003, 1), (zt - .003, 1), (zt, .985), (zt + .002, .92))]); S = np.concatenate([S, S[:, :1]], 1)
    p = griglia('suola_l', S, 'cuoio_d', dens=1.2, angolo=40, inverti=True, dipinto=dict(ARM, base='ferro', tono=.27, quota=.4, oro=0)); N = normali_vertici(p.v, p.f); dip(p); p.att['bozza_fronte'][:, 2] = np.clip(-N[:, 1], 0, 1) * (p.v[:, 1] < -.17); L.append(peso(p))
    n = len(g); q = Pezzo('sotto_l', S[0, :-1], [(i, i + 1, n - 2 - i, n - 1 - i) for i in range(n // 2 - 1)], S[0, :-1, :2], 'suola', dens=.3); L.append(peso(q)); return L
