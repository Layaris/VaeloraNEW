"""Attrezzi da sarto dei due maghi: maniche lunghe e larghe, colli, gonne, mantelline, campanelle, placche. Metri, z in alto, fronte verso -Y, sinistra del personaggio = +X."""
import json, math, os
import numpy as np
from geo import *
import abiti, braccia, disegni, rilievi, simboli, vestiti, comune
from abiti import da, fodera, segue, stira, intero, _lungo
from vestiti import telo, arco, anello, fissa, mescola, bordo_giu
OSSA = {n: (pa, np.array(h), np.array(t)) for n, (pa, h, t) in json.load(open(os.path.join(comune.G, 'ossa-teli.json'))).items()}
abiti.solco_alluce = lambda x, x0, s: 0 * (np.asarray(x) + np.asarray(s))      # i loro stivali non hanno l'alluce separato
RICCA = lambda: abiti.VAR == 'b'
W_ = lambda c, p: (setattr(p, 'pesi', c.pesi(p.v)), p)[1]
def coppia(pz, *L):
    """Mette i pezzi di sinistra e i loro gemelli di destra."""
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))
# ------------------------------------------------------------------ pesi dei teli che girano intorno alla vita
CORONA = [(0., 'tab_a', '', 4), (62., 'falda', '_l', 2), (98., 'strac', '_l', 3), (136., 'blu', '_l', 3), (180., 'rosso', '', 3)]
def corona(p, coscia, polpaccio=lambda z: 0 * z, fermo=1.105, largo=.085):
    """Una gonna o una falda: in vita segue il bacino, più giù una parte segue la coscia (così il ginocchio non la buca) e il resto le catene che il gioco fa ondeggiare, scelte dal punto della vita da cui pende."""
    x, y, z = p.v.T; an = np.degrees(np.arctan2(np.abs(x), -(y - .0))); lato = np.where(x >= 0, 1, -1); W = {}
    def dai(n, w): W[n] = W.get(n, np.zeros(len(x))) + w
    sx = liscio(-largo, largo, x); base = liscio(fermo - .10, fermo, z); co = np.clip(coscia(z), 0, 1) * (1 - base); po = np.clip(polpaccio(z), 0, 1) * co; co = co - po
    for l, s in (('_l', sx), ('_r', 1 - sx)): dai('thigh' + l, co * s); dai('calf' + l, po * s)
    dai('pelvis', base); resto = 1 - base - co - po; K = [k[0] for k in CORONA]
    for i, (a0, n, l, q) in enumerate(CORONA):
        s = np.interp(an, K, np.eye(len(K))[i]); zz = [OSSA[vestiti.nome_osso(n + l, j + 1)][1][2] for j in range(q)] + [OSSA[vestiti.nome_osso(n + l, q)][2][2]]; t = np.interp(-z, [-k for k in zz], np.arange(q + 1))
        for j in range(q):
            a = np.clip(t - j + .5, 0, 1) if j else 1 + 0 * t; b = np.clip(t - j - .5, 0, 1) if j < q - 1 else 0 * t; w = resto * s * np.clip(a - b, 0, 1)
            if l: dai(vestiti.nome_osso(n + '_l', j + 1), w * (lato > 0)); dai(vestiti.nome_osso(n + '_r', j + 1), w * (lato < 0))
            else: dai(vestiti.nome_osso(n, j + 1), w)
    p.pesi = {k: w for k, w in W.items() if w.max() > .004}; return p
def gonna(c, nome, mat, z0, z1, apre, onde, amp, urto, marg=.012, nu=73, nv=16, a0=-math.pi, a1=math.pi, contorno=None, dens=1.1, base=(.142, .118), cresce=1.25, fase=0., spess=None, coscia=lambda z: interp(z, [.2, .55, .9, 1.05], [.55, .62, .60, .40]), polpaccio=lambda z: 0 * z, alfa=False, fermo=1.105, largo=.085):
    """Un telo che gira intorno alla vita da a0 ad a1 (0 davanti, pi dietro, negativo a destra) e scende allargandosi da z0 a z1; onde = quante pieghe in un giro. Non entra mai nei calzoni."""
    TH = np.linspace(a0, a1, nu); T = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); R0 = None; PIE = []
    for j, t in enumerate(T):
        z = z0 + (z1 - z0) * t; ell = 1 / np.sqrt((np.sin(TH) / base[0]) ** 2 + (np.cos(TH) / base[1]) ** 2); R = ell + apre * t ** cresce; h = np.array([raggio(urto, (0, .0, max(z, .30)), (math.sin(a), -math.cos(a), 0), maxd=.6, ultimo=True) or 0 for a in TH]); R = np.maximum(R, h + marg)
        for _ in range(5): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
        R = np.maximum(R, h + marg * .7); R0 = R if R0 is None else np.maximum(R, R0 - .004); R = R0
        pie = np.sin(TH * onde + fase + .5 * np.sin(TH * 3 + t * 1.4)) * .7 + .3 * np.sin(TH * round(onde * 1.7) + 1 + fase - t); PIE.append(pie * liscio(.0, .22, t)); G[j] = np.stack([np.sin(TH) * (R + amp * pie * t ** .7), -np.cos(TH) * (R + amp * pie * t ** .7), z + 0 * TH], 1)
    G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; p = griglia(nome, G, mat, dens=dens, angolo=80, alfa=alfa); orienta(p, p.v * V(1, 1, 0)); U, W = np.meshgrid(np.linspace(0, 1, nu), T); p.att['uv'] = np.stack([U.ravel(), W.ravel()], 1)
    if comune.CHI == 'sciamana_f': p.att['piega'] = np.stack([np.concatenate(PIE)] * 2, 1)      # creste e valli: la pittura ci mette l'ombra
    if contorno is not None: ritaglia(p, contorno(U.ravel(), W.ravel(), np.tile(TH, nv)))
    k = liscio(1.100, 1.128, p.v[:, 2])[:, None]; p.v = p.v - norm(p.v * V(1, 1, 0)) * .012 * k; corona(p, coscia, polpaccio, fermo, largo); return p
# ------------------------------------------------------------------ maniche
def _braccio(c, T):
    Tf, A, D, av, fu = braccia.asse(c); I = lambda M, t: np.stack([np.interp(t, Tf, M[:, k]) for k in range(3)], 1); S = c.ossa['lowerarm_l'][0]; F = c.ossa['hand_l'][0]; k = T > Tf[-1]; o = I(A, np.minimum(T, Tf[-1])); o[k] = S + (F - S) * (T[k] - 1)[:, None]; L = [o, I(av, T), I(fu, T), I(D, T)]
    for M in L:      # al gomito l'asse gira: smussato, la manica non fa lo scalino
        for _ in range(6): M[1:-1] = (M[:-2] + 2 * M[1:-1] + M[2:]) / 4
    return L[0], *[norm(M) for M in L[1:]]
def manica(c, nome, mat, T1, giro, dens=1.1, T0=-.26, nt=22, na=29, dietro=.0):
    """Manica: giro(T, angolo, raggio della pelle) = raggio della stoffa. angolo 0 davanti, 90 gradi fuori, 180 dietro."""
    T = np.linspace(T0, T1, nt); a = np.linspace(-math.pi, math.pi, na); o, x, y, d = _braccio(c, T); tb = bvh_pezzi(braccia.crea(c)); B = np.array([[raggio(tb, o[j], x[j] * math.cos(k) + y[j] * math.sin(k), maxd=.16) or 0 for k in a] for j in range(nt)]); m = np.array([np.median(b[b > 0]) if (b > 0).any() else np.nan for b in B]); ok = ~np.isnan(m); m = np.interp(T, T[ok], m[ok])[:, None]; B = np.where(B > 0, np.clip(B, .75 * m, 1.3 * m), m)
    for _ in range(3): B[:, 1:-1] = (B[:, :-2] + 2 * B[:, 1:-1] + B[:, 2:]) / 4; B[1:-1] = (B[:-2] + 2 * B[1:-1] + B[2:]) / 4
    R = giro(T[:, None], a[None], B) - .018 * (1 - liscio(T0, T0 + .16, T))[:, None] * (T0 < 0)      # l'attaccatura entra sotto la giacca
    R = R - dietro * np.clip(-np.cos(a) * .7 + .5, 0, 1)[None] * (1 - liscio(T0, T0 + .24, T))[:, None]; G = o[:, None] + (x[:, None] * np.cos(a)[None, :, None] + y[:, None] * np.sin(a)[None, :, None]) * R[..., None]; G[:, -1] = G[:, 0]; p = griglia(nome, G, mat, dens=dens, angolo=180); orienta(p, (G - o[:, None]).reshape(-1, 3)); TT = np.repeat(T, na); p.att['arto'] = np.stack([TT, np.tile(a, nt)], 1); p.att['uv'] = np.stack([np.tile(np.linspace(0, 1, na), nt), np.repeat((T - T0) / (T1 - T0), na)], 1)
    q = o[:, None].repeat(na, 1).reshape(-1, 3) * .35 + p.v * .65; w = c.pesi(q); k = liscio(-.15, .15, TT); g = liscio(.80, 1.14, TT); p.pesi = {n: w.get(n, 0 * k) * (1 - k) + k * {'upperarm_l': 1 - g, 'lowerarm_l': g}.get(n, 0) for n in {*w, 'upperarm_l', 'lowerarm_l'}}; return p
def fodera_manica(m, spess, nome, mat, da_T, dens=.6):
    """Il rovescio di una manica: tocca il dritto solo all'orlo, non lungo la cucitura."""
    N = normali_unite(m.v, m.f); b = m.att['uv'][:, 1] > .999; r = Pezzo(nome, m.v - N * (spess * (1 - b))[:, None], [q[::-1] for q in m.f if m.att['arto'][list(q), 0].max() > da_T], m.uv.copy(), mat, {k: w.copy() for k, w in m.pesi.items()}, dens, angolo=180); r.att = {k: a.copy() for k, a in m.att.items()}; return pulisci(r)
def giacca_chiusa(c, pz, scollo, fino=1.590, onde=.008, sotto=1.08):
    """Il busto della veste: copia della pelle allargata, senza maniche. scollo(z) = mezza apertura davanti. Sotto l'ascella e dietro la stoffa entra di più nella manica: a braccio avanti non resta la fessura."""
    def campo(P): x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; return np.minimum.reduce([abiti.g_manica(z) + .024 * liscio(-.015, .03, y) * liscio(1.31, 1.35, z) * liscio(1.50, 1.44, z) - x, np.where(y < 0, x - scollo(z), 1.), fino - .16 * np.maximum(-y - .02, 0) - z + .30 * np.maximum(y, 0), z - sotto])
    f = lambda P: onde + .0035 * np.sin(P[:, 2] * 58 + 2.2 * np.sin(P[:, 0] * 14 + 1)) * liscio(1.40, 1.22, P[:, 2]) + .005 * liscio(1.34, 1.46, P[:, 2]) * liscio(.05, .12, np.abs(P[:, 0]))
    g, vs = abiti.guscio(c, 'giacca', 'giacca', f, 16, campo, 1.15); c.t_gilet = bvh(vs, c.f); c.vs = vs; pz.append(g); return campo
def collo(c, pz, nome, mat, dentro, zb, zt, apre, largo=lambda t, w: .008 + .014 * t, na=49, nv=8, dens=1.4, punta=0.):
    """Collo dritto. zb, zt = quota di sotto e di sopra per ogni angolo (0 davanti, pi dietro); apre = mezza apertura davanti in radianti."""
    TH = np.linspace(apre, 2 * math.pi - apre, na); w = np.minimum(TH, 2 * math.pi - TH); G = np.zeros((nv, na, 3)); t_ = c.t
    for j, t in enumerate(np.linspace(0, 1, nv)):
        z = zb(w) + (zt(w) - zb(w)) * t; r = np.array([raggio(t_, (0, .012, min(q, 1.605)), (math.sin(a), -math.cos(a), 0), maxd=.2) or .062 for a, q in zip(TH, z)]); r = np.clip(r, .050, .085) + largo(t, w)
        for _ in range(4): r[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4
        G[j] = np.stack([np.sin(TH) * r, .012 - np.cos(TH) * r - punta * t * (np.abs(w - apre) < .5) * (1 - np.abs(w - apre) / .5), z], 1)
    p = griglia(nome, G, mat, dens=dens, angolo=70); orienta(p, (G - V(0, .012, 0)).reshape(-1, 3) * V(1, 1, 0)); U, W = np.meshgrid(np.linspace(0, 1, na), np.linspace(0, 1, nv)); p.att['uv'] = np.stack([U.ravel(), W.ravel()], 1); k = W.ravel(); p.pesi = {'spine_03': 1 - .55 * k, 'neck_01': .55 * k}; f = fodera(p, .0045, nome + '_dentro', dentro, .8); pz += [p, f]
# ------------------------------------------------------------------ placche, campanelle, foderi
def lama(c, nome, mat, K, t0, t1, sp, fuori, sagoma, centro=1.35, nu=19, nv=12, cresce=.012, h=.012, osso=(.72, .28), curva_=.30):
    """Una lamina curva appoggiata sulla spalla sinistra, da t0 a t1 lungo il braccio, larga sp radianti per parte."""
    Tf, A, D, av, fu = braccia.asse(c); I = lambda M, T: np.array([np.interp(T, Tf, M[:, k]) for k in range(3)]); Q = np.array(braccia.RAGGI); G = np.zeros((nv, nu, 3)); U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); Hc = disegni.campiona(K, nv, nu)
    for j in range(nv):
        for i in range(nu): u = U[j, i]; T = t0 + (t1 - t0) * W[j, 0] * (1 - curva_ * u * u); q = u * sp * 1.25 + centro; r = float(abiti.gambe.ell(np.array([q]), *[np.array([np.interp(T, Q[:, 0], Q[:, m])]) for m in range(1, 5)])[0]) * .95 + fuori + cresce * W[j, 0] ** 2 + h * Hc[j, i] - .012 * liscio(.25, 0, W[j, 0]); G[j, i] = I(A, T) + V(0, 0, .012) + (norm(I(av, T)) * math.cos(q) + norm(I(fu, T)) * math.sin(q)) * r
    p = griglia(nome, G, mat, dens=1.7, angolo=45); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, np.tile(norm(V(.8, 0, .6)), (len(p.v), 1))); ritaglia(p, sagoma(U.ravel(), W.ravel())); p = doppio(p, .0040); return mescola(p, {'upperarm_l': osso[0], 'clavicle_l': osso[1]})
def tornio(nome, o, asse, prof, mat, ns=12, dens=1.6, **k):
    """Pezzo tornito attorno all'asse: prof = [(quota, raggio)]."""
    o, asse = np.asarray(o, float), norm(np.asarray(asse, float)); e1 = norm(np.cross(asse, V(.3, 1, .1))); e2 = np.cross(asse, e1); th = np.linspace(0, 2 * math.pi, ns + 1); G = np.array([o + asse * h + (e1 * np.cos(th)[:, None] + e2 * np.sin(th)[:, None]) * r for h, r in prof]); p = griglia(nome, G, mat, dens=dens, angolo=55, **k); orienta(p, (G - o - asse * np.array([h for h, _ in prof])[:, None, None]).reshape(-1, 3)); p.att['tav'] = np.stack([np.tile(th / (2 * math.pi), len(prof)), np.repeat(np.linspace(0, 1, len(prof)), ns + 1)], 1); return p
def campanella(nome, o, r=.013, giu=(0, 0, -1), ns=10):
    """Una campanella a sonaglio: palla d'ottone con la cintura e il taglio di sotto, appesa a un anellino."""
    g = np.linspace(.10, .93, 9) * math.pi; b = tornio(nome, o, -np.asarray(giu, float), [(math.cos(q) * r, math.sin(q) * r * (1.07 if i == 4 else 1)) for i, q in enumerate(g)], 'campanella', ns); d = norm(np.asarray(giu, float)); e = norm(np.cross(d, V(.2, 1, 0))); th = np.linspace(0, 2 * math.pi, 9)[:-1]; a = tubo(nome, np.asarray(o) - d * r * 1.22 + (d[None] * np.cos(th)[:, None] + e[None] * np.sin(th)[:, None]) * r * .34, r * .11, 'campanella', ns=5, chiuso=True, dens=1.6); a.att['tav'] = np.zeros((len(a.v), 2)); a.uv = a.uv + V(0, b.uv[:, 1].max() + .003); return unisci(nome, [b, a])
def medaglia(c, nome, tav, cx, zc, w, t, mat, rilievo=.16, n=48, dy=.008, sm=12, h=None):
    """Un fermaglio in rilievo posato sul davanti: tav = rilievo di simboli.py."""
    D = tav; asp = D['h'].shape[0] / D['h'].shape[1]; h = h or w * asp; nv = max(12, int(n * min(1.2, asp))); U, T = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, nv)); X, Z = cx + (U - .5) * w, zc + (.5 - T) * h; H = disegni.sfoca(disegni.campiona(D['h'], nv, n), .8); M = disegni.campiona(D['m'], nv, n); Y = np.zeros_like(X)
    for j in range(nv):
        for i in range(n): k = t.ray_cast(Vector((X[j, i], -.5, Z[j, i])), Vector((0, 1, 0))); Y[j, i] = k[0].y if k[0] is not None else -.13
    for _ in range(sm): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    p = griglia(nome, np.stack([X, Y - dy - H * w * rilievo, Z], -1), mat, uv=np.stack([U * w, T * h], -1), dens=2.4, angolo=80, inverti=True); p.att['tav'] = np.stack([U.ravel(), T.ravel()], 1); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .012, 0)); return p
def mantellina(c, pz, nome, mat, dentro, cima, giu, contorno, urto, svasa=.35, apre=.10, nu=27, nv=26, pieghe=(3.2, .016), marg=.014, sag=.016, dens=1.15, zf=1.12, fase=0.):
    """Un drappo che scende dalle spalle sulla schiena: in alto segue la schiena, sotto la vita ondeggia con le catene delle falde."""
    p = telo(c, nome, mat, cima, giu, nv, nu, sag, contorno, 'rosso', 3, marg=marg, pieghe=pieghe, dens=dens, urto=urto, alfa=False, svasa=svasa, ossa=False, apre=apre, fase=fase); intero(p); orienta(p, np.tile(V(0, 1, 0), (len(p.v), 1))); z = p.v[:, 2]; corona(p, lambda z: 0 * z, fermo=zf); q = liscio(zf - .10, zf + .02, z); s = {'spine_01': np.interp(z, [1.10, 1.20, 1.32], [1, 1, 0]), 'spine_02': np.interp(z, [1.20, 1.32, 1.44], [0, 1, 0]), 'spine_03': np.interp(z, [1.32, 1.44], [0, 1])}; W = {k: w * (1 - q) for k, w in p.pesi.items()}
    for k, w in s.items(): W[k] = W.get(k, 0) + w * q
    p.pesi = {k: w for k, w in W.items() if w.max() > .004}; f = fodera(p, .007, nome + '_dentro', dentro, .7); stira(f, 3); pz += [p, f]; return p
