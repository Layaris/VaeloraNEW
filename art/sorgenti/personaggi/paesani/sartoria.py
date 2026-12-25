"""I cinque abiti, pezzo per pezzo."""
import math
import numpy as np
from geo import *
from vesti import *
def quote(c): H = lambda n: c.ossa[n][1][2]; return dict(vita=H('spine_01') + .03, petto=H('spine_03'), collo=H('neck_01'), testa=H('head'), anca=H('pelvis'), ginocchio=H('calf_l'), spalla=H('upperarm_l'))
def pelle_scoperta(c, pz, zone):
    """Testa sempre; il resto secondo l'abito. zone: (nome, materiale, maschera sulle facce, densità)."""
    t = facce_testa(c); fr = facce_volto(c); pz.append(parte_corpo(c, 'volto', fr, 'volto', dens=5.0, angolo=180)); pz.append(parte_corpo(c, 'testa', t & ~fr, 'volto', dens=c.sch.get('cranio', 1.2), angolo=180))
    for n, mat, q, d in zone: pz.append(parte_corpo(c, n, q & ~t & ~facce_interne(c, False), mat, dens=d, angolo=180))
    occhi(c, pz)
def dominante(c): nomi = list(c.w); MW = np.stack([c.w[q] for q in nomi], 1).argmax(1); return np.array([nomi[MW[q[0]]] for q in c.f])
def maschera_mano(c, k, da=1.75):
    t, d = braccio_t(c, centri(c), k); dom = dominante(c); mano = np.isin(dom, [q for q in c.w if q.endswith('_' + k) and q.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')]); return mano | (np.isin(dom, ['lowerarm_' + k]) & (t > da))
def scollo_v(c, z_inc, larga):
    """Apertura a V del collo: > 0 dove c'è stoffa."""
    N = c.ossa['neck_01'][1]
    def f(P):
        P = P - np.stack([np.interp(P[:, 2], [z_inc, N[2]], [0, N[0]]), 0 * P[:, 0], 0 * P[:, 0]], 1)      # il collo può stare un poco di lato
        g = np.interp(P[:, 2], [z_inc, N[2] + .01, N[2] + .2], [0, larga, larga]); d = np.hypot(P[:, 0], P[:, 1] - N[1] - .01) - larga; d = np.maximum(d, np.minimum(N[2] + .040 - P[:, 2], np.hypot(P[:, 0], P[:, 1] - N[1] - .01) - .045))     # sulla nuca la stoffa sale sotto il colletto
        r = np.where(P[:, 2] < z_inc, .1, np.where(P[:, 1] > N[1] + .01, np.where(P[:, 2] > N[2] - .04, d, .1), np.abs(P[:, 0]) - g)); return np.where(np.hypot(P[:, 0], P[:, 1] - N[1]) < np.where(P[:, 1] < N[1] - .02, .19, .13), np.minimum(r, N[2] + .032 - P[:, 2]), r)
    return f
def busto_stoffa(c, nome, mat, z_giu, z_inc, larga, off=.018, maniche=.30, agio=.05, lisci=14, z_su=None, apre=0., **k):
    """Parte alta dell'abito, aperta a V sul collo. maniche: fin dove copre il braccio (0 spalla, 1 gomito, 2 polso). apre: metà apertura davanti sotto l'incrocio."""
    zn = zona(c); BR = ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); T2 = np.full(len(c.v), -1.)
    for q in 'lr': l = np.array([z.endswith('_' + q) and z.split('_')[0] in BR for z in zn]); T2 = np.where(l, np.clip(braccio_t(c, c.v, q)[0], 0, 9), T2)
    m = centri(c); ft = np.array([min(T2[list(q)]) for q in c.f]); base_ = np.array([c.v0[q[0]][2] < c.ossa0['neck_01'][1][2] + .05 for q in c.f]); nt = (~facce_testa(c) | base_) & ~facce_interne(c); gamba = np.isin(dominante(c), ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); tieni = nt & ~gamba & ((ft > -.5) | (m[:, 2] > z_giu - .05)) & (ft < maniche + .12); V_ = scollo_v(c, z_inc, larga - (.030 if .05 < larga < .12 else 0)); ind = {tuple(np.round(p, 6)): i for i, p in enumerate(c.v)}
    def campo(P, Q):
        t = np.array([T2[ind[tuple(np.round(p, 6))]] for p in P]); arm = t > -.5; r = [np.where(arm, (maniche - t) * .25, .1), np.where(arm, .1, P[:, 2] - z_giu), V_(P)]
        if apre: r.append(np.where((P[:, 1] < 0) & (P[:, 2] < z_inc) & ~arm, np.abs(P[:, 0]) - apre, .1))
        if z_su: r.append(np.where(arm, .1, z_su - P[:, 2]))
        return np.minimum.reduce(r)
    return guscio(c, nome, campo, off, mat, tieni, agio=agio, lisci=lisci, **k)
def G_(p): return bvh(p.fitta[0], p.fitta[1])
def tronco(c, p, braccia=False):
    """Solo la parte di p che copre il busto: serve a misurare la vita senza urtare le braccia."""
    from mathutils.kdtree import KDTree
    z = np.array([q.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky') for q in zona(c)]); k = KDTree(len(c.v)); [k.insert(q, i) for i, q in enumerate(c.v)]; k.balance(); v, f = p.fitta[0], p.fitta[1]; m = np.array([z[k.find(q)[1]] for q in v]); f = [q for q in f if any(m[i] for i in q) == braccia]
    return Pezzo(p.nome + '_t', v, f, np.zeros((len(v), 2)), '')
def U_(p, s=.004): return (p.v, p.f, s)          # per gli urti basta la maglia rada: quella fitta costa minuti
def base_collo(c, fuori_=.012, *pezzi): v = ponte(liscia(c.v, c.f, 8, .5), c.f, 30); v = v + normali_vertici(v, c.f) * fuori_; T = zona(c); f = [q for q, z in zip(c.f, centri(c)) if z[2] > c.ossa['spine_01'][1][2] - .05 and T[q[0]].split('_')[0] in ('spine', 'neck', 'clavicle', 'upperarm')]; return bvh(v, f)      # senza mento e testa: il colletto non deve attaccarsi lì
def baveri(c, pz, t, z_inc, larga, mat, largo, zv, alto=.006, nome='bavero', sotto=.13, **k):
    """Due baveri incrociati, il sinistro sopra il destro."""
    N = c.ossa['neck_01'][1]; pen = larga / (N[2] + .01 - z_inc); q = lambda z: -(z_inc - z) * pen; fine = [(q(z), -.16, z) for z in np.linspace(z_inc - .02, zv - .01, 5)]
    for s, a, f in (('r', 0, []), ('l', .004, fine)): pz.append(pesi_corpo(c, colletto(c, t, f'{nome}_{s}', mat, linea_v(c, z_inc, larga, s, f), largo, alto=alto + a, **k)))
def sottoveste(c, pz, z_inc, larga, largo, mat='lino'):
    """La camicia chiara: un velo sul petto e il suo colletto, un dito dentro il bavero."""
    M = centri(c); K = c.ossa['neck_01'][1]; g = np.interp(M[:, 2], [z_inc - .02, K[2] + .01], [.03, larga + .02]); sv = np.hypot(M[:, 0], M[:, 1] - K[1] - .01); s = ~facce_testa(c) & (np.abs(M[:, 0]) < g) & (M[:, 2] > z_inc - .03) & (sv > .074) & (M[:, 2] < K[2] - .035) & np.isin(np.char.partition(dominante(c).astype(str), '_')[:, 0], ['spine', 'neck', 'clavicle']); p = parte_corpo(c, 'camicia', s, mat, dens=.6, angolo=180); vs = liscia(c.v, c.f, 5, .5); vs = vs + normali_vertici(vs, c.f) * .004; p.v = vs[p.dal_corpo]; p.extra.pop('N'); pz.append(p)
    N = c.ossa['neck_01'][1]; pen = larga / (N[2] + .01 - z_inc); t = base_collo(c, .006); zi = z_inc + (largo + .016) / pen * .72
    for s, a in (('r', 0), ('l', .003)): pz.append(pesi_corpo(c, colletto(c, t, f'colletto_{s}', mat, linea_v(c, z_inc + .035 + .030 / pen * .6, larga - .012, s, []), largo + .008, alto=.005 + a, nu=4, dens=.8)))
def stivali(c, pz, mat='stivale', alto_z=.34, **k):
    L = []
    for q in 'lr': L += stivale(c, q, 'stivale', mat, alto_z=alto_z, **k)
    pz += L; return [(p.v, p.f, .004) for p in L]
def cappio(c, pz, t, th, z, nome, mat, largo, lungo, cy=0., osso='gonna_f', n=9, spinta=.014, **k):
    """Capo di fascia che pende dalla vita."""
    a = V(math.sin(th), -math.cos(th), 0); u = V(math.cos(th), math.sin(th), 0); G = np.zeros((n, 5, 3)); L = np.linspace(0, 1, n)
    C0 = c.centro(z)
    for j, w in enumerate(L):
        for i, x in enumerate(np.linspace(-.5, .5, 5)):
            q = V(*C0, z - w * lungo) + u * x * largo * (.55 + .45 * min(1, w * 2.5)); r = raggio(t, q, a, ultimo=True) or .13; G[j, i] = q + a * (r + spinta * (1 - .3 * w) + .006 * math.sin(i * 1.9 + w * 3) * min(1, w * 3))
    for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    p = griglia(nome, G, mat, doppia=True, angolo=180, **k); orienta(p, np.repeat(a[None], len(p.v), 0)); g = liscio(0, .6, np.repeat(L, 5)); pz.append(mescola(p, {'pelvis': 1 - .85 * g, osso: .85 * g})); return p

# ------------------------------------------------------------------ custode
def custode(c, pz):
    z = quote(c); zv = z['vita']; zi = zv + .17; la = .098; u = stivali(c, pz, su_punta=.018, alto_z=.32); sottoveste(c, pz, zi, la, .055)
    b = busto_stoffa(c, 'busto', 'veste_custode', zv - .03, zi, la, off=.020, agio=.03, maniche=.32, piega=1., lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'veste_custode', zv - .01, .13, .17, ultimo=t, base=-.004, onde=41, amp=.021, urti=u); pz.append(pesi_gonna(c, g, zv, .13))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_custode_manica', .27, [(0, .085), (.35, .095), (.7, .15), (1, .20)], su=t, urti=[U_(b), g.telo.urto()], oltre=.05, passi=55))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_custode', .30, bvh_pezzi(tronco(c, b, True), *[p for p in pz if p.nome == 'manica_' + k])))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_custode', .070, zv); s = cinta(c, bvh_pezzi(b, g), 'fascia', 'fascia_custode', zv, .10, nu=6, grinze=.0025); pz.append(pesi_corpo(c, s, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, s), .10, zv - .04, 'capo_a', 'fascia_custode', .055, .62); cappio(c, pz, bvh_pezzi(b, g, s), -.12, zv - .04, 'capo_b', 'fascia_custode', .050, .50)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k), 1.3) for k in 'lr'])
def maschera_collo(c, z_inc): m = centri(c); N = c.ossa['neck_01'][1]; return (m[:, 2] > max(z_inc - .01, N[2] - .10)) & (np.abs(m[:, 0]) < .105) & ((m[:, 1] < N[1]) | (m[:, 2] > N[2] - .02))

# ------------------------------------------------------------------ mercante generale
def mercante_generale(c, pz):
    z = quote(c); zv = z['vita']; zi = zv + .16; la = .098; u = stivali(c, pz, alto_z=.36); sottoveste(c, pz, zi, la, .055)
    b = busto_stoffa(c, 'busto', 'veste_mercante', zv - .03, zi, la, off=.018, agio=.03, maniche=1.80, piega=.8, lisci=18, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'gonna_mercante', zv - .01, .27, .15, ultimo=bvh_pezzi(bt), base=-.004, onde=29, amp=.018, urti=u); pz.append(pesi_gonna(c, g, zv, .27))
    g2 = gonna(c, 'sopragonna', 'sopragonna_mercante', zv + .005, .58, .17, ultimo=bvh_pezzi(bt, g), apre=(.42, 2 * np.pi - .42), base=.004, onde=((7, .5, .5), (12, .5, 1)), urti=[g.telo.urto(.006)], nu=121, nv=49, ku=3, kv=6, giu=lambda th: (zv - .57) * (1 - .10 * np.exp(-((np.abs((th - np.pi)) - 2.7) / .5) ** 2))); pz.append(pesi_gonna(c, g2, zv, .58))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_mercante', .066, zv); tt = bvh_pezzi(bt, g, g2); s = cinta(c, tt, 'fascia', 'fascia_mercante', zv + .005, .125, nu=7, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); ts = bvh_pezzi(s); s2 = cinta(c, ts, 'cintura', 'cintura_mercante', zv + .005, .042, nu=4, alto=.006); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(bt, g, g2, s, s2), .16, zv - .05, 'capo_a', 'fascia_mercante', .06, .48); borsa(c, pz, bvh_pezzi(g2, s, s2), -1.0, zv - .02)
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_mercante', 1.42, 1.90, bvh_pezzi(tronco(c, b, True)), cap=.052, fine=.040)); stringi(c, b, k, [1.42, 1.46, 1.9, 2.1], [.10, .051, .040, .038])
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.85), 1.3) for k in 'lr'])
def borsa(c, pz, t, th, z):
    """Sacca di cuoio alla cintura, con patta."""
    a = V(math.sin(th), -math.cos(th), 0); u = V(math.cos(th), math.sin(th), 0); C0 = c.centro(z); r = raggio(t, (*C0, z), a, ultimo=True) or .16; o = a * (r + .004) + V(*C0, z); nv, nu = 8, 14; G = np.zeros((nv, nu + 1, 3))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        lw, sp = np.interp(w, [0, .15, .6, .9, 1], [.045, .055, .066, .055, .02]), np.interp(w, [0, .2, .7, .95, 1], [.014, .024, .036, .026, .006])
        for i, q in enumerate(np.linspace(0, 2 * np.pi, nu + 1)): G[j, i] = o - V(0, 0, w * .135) + u * lw * np.sign(math.cos(q)) * abs(math.cos(q)) ** .7 + a * (sp + sp * math.sin(q))
    p = griglia('borsa', G, 'borsa', dens=1.1, angolo=80); orienta(p, p.v - (o - V(0, 0, .07) + a * .02)); w = {'pelvis': .7, 'gonna_l' if th > 0 else 'gonna_r': .3}; pz.append(mescola(p, w)); W, U = np.meshgrid(np.linspace(0, 1, 5), np.linspace(-1, 1, 9), indexing='ij'); G = o + V(0, 0, .006) - V(0, 0, 1) * (W * .075 * (1 - .25 * U ** 2))[..., None] + u * (U * .058)[..., None] + a * (.052 * np.sin(np.minimum(W * 2.2, 1.35)) + .012 + .012 * W - .012 * U ** 4)[..., None]; p = griglia('patta', G, 'borsa_patta', dens=1.1, angolo=70); orienta(p, np.repeat(a[None], len(p.v), 0)); pz.append(mescola(doppio(p, .004), w))

# ------------------------------------------------------------------ mercante di stoffe
def polsini(c, pz, mat, su=.44):
    """Chiude le maniche larghe in un polsino di stoffa."""
    for k in 'lr':
        m = [p for p in pz if p.nome == 'manica_' + k][0]; stringi(c, m, k, [-1, su, su + .03], [.040, .044, .30]); pz.append(bracciale(c, k, 'polsino_' + k, mat, 1.70, 1.93, c.t, off=.007, cap=.047, fine=.036, nv=6)); stringi(c, m, k, [1.70, 1.73, 1.93, 2.2], [.10, .044, .036, .034]); t = braccio_t(c, m.v, k)[0]; m.f = [q for q in m.f if min(t[i] for i in q) < 1.80]
def mercante_stoffe(c, pz):
    z = quote(c); zv = z['vita'] + .03; zi = zv + .13; la = .098; u = stivali(c, pz, mat='scarpa', alto_z=.26, su_punta=.014, largo=.006, suola=.018); sottoveste(c, pz, zi, la, .046, 'seta_chiara')
    b = busto_stoffa(c, 'busto', 'seta_rossa', zv - .03, zi, la, off=.013, agio=.015, maniche=.32, piega=.6, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'gonna_rossa', zv - .01, .10, .20, stira=14, ultimo=t, base=-.003, onde=((10, .5, .5), (16, .5, 1), (6, .4, 2)), urti=u, piega=.9); pz.append(pesi_gonna(c, g, zv, .10))
    b2 = busto_stoffa(c, 'giacca', 'giacca_oro', zv - .02, zv - .15, .145, off=.023, agio=.01, maniche=.50, piega=.7, lisci=22, colma=60, div=1, urti=[U_(b)], apre=.10); pz.append(pesi_corpo(c, b2))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'manica_rossa', .40, [(0, .058), (.4, .056), (.72, .064), (.90, .052), (1, .040)], su=G_(b2), stacco=-.004, urti=[g.telo.urto()], oltre=-.02, passi=45, piega=1.6))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_oro', .47, bvh_pezzi(tronco(c, b2, True), *[p for p in pz if p.nome == 'manica_' + k])))
    polsini(c, pz, 'bavero_oro'); x = np.abs(b.v[:, 0] - c.centro(zi)[0]); b.v = b.v - normali_vertici(b.v, b.f) * (.016 * liscio(.108, .128, x) * liscio(-1e-3, .03, c.ossa['neck_01'][1][2] - .05 - b.v[:, 2]))[:, None]      # il corpetto sotto la giacca rientra: bucava l'ascella
    g2 = gonna(c, 'sopragonna', 'sopragonna_oro', zv + .005, .30, .20, ultimo=bvh_pezzi(b, g, b2), apre=(.62, 2 * np.pi - .95), base=.002, onde=((7, .5, .5), (12, .5, 1)), urti=[g.telo.urto(.006)], nu=121, nv=61, ku=3, kv=6, giu=lambda th: (zv - .30) * (1 - .30 * np.exp(-((th - .62) / .55) ** 2) - .30 * np.exp(-((th - 2 * np.pi + .95) / .55) ** 2))); pz.append(pesi_gonna(c, g2, zv, .30))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_oro', .046, zv, alto=.006, sotto=.10); tt = bvh_pezzi(b, g, g2, b2); s = cinta(c, tt, 'fascia', 'fascia_verde', zv + .005, .105, nu=6, grinze=.001); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cordone', 'cordone_oro', zv + .005, .020, nu=3, alto=.004, bombato=.006); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), .06, zv - .04, 'capo_a', 'nastro_rosso', .05, .66); cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), -.10, zv - .04, 'capo_b', 'nastro_rosso', .045, .52)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.35), 1.3) for k in 'lr'])

# ------------------------------------------------------------------ maestro d'armi
def guardia(c, pz, arma=None):
    z = quote(c); zv = z['vita']; u = stivali(c, pz, alto_z=.40, mat='stivale'); zi = zv + .24; la = .066
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni', zv - .02, .37, .055, urti=u))
    sottoveste(c, pz, zi, la, .05, 'lino_bruno'); b = busto_stoffa(c, 'busto', 'giubba', zv - .03, zi, la, off=.015, agio=0, maniche=1.80, passi=0, lisci=12, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b); bt = tronco(c, b); n0 = len(pz); baveri(c, pz, base_collo(c, .016), zi, la, 'bavero_armaiolo', .046, zi + .02, alto=.009 if c.nome == 'capitano' else .005)
    for p in pz[n0:]: p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - .080 or p.v[list(q), 1].mean() > c.ossa['neck_01'][1][1]]      # sotto la corazza il bavero non c'è
    uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]
    g = gonna(c, 'gonna', 'gonna_maestro', zv - .01, .52, .15, ultimo=bvh_pezzi(bt), apre=(.20, 2 * np.pi - .20), base=-.002, onde=((8, .5, .5), (13, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .52))
    k_ = busto_stoffa(c, 'corazza', 'lamelle', zv - .02, z['collo'] - .10, .125, off=.030, agio=0, maniche=-.6, passi=0, div=0, lisci=16, dens=1.15); k_.v = np.array(k_.v); doppio(k_, .007); k_.fitta = (k_.v, k_.f, k_.uv); pz.append(pesi_corpo(c, k_)); tk = bvh_pezzi(k_, b)
    m = 1 - liscio(.25, .55, sum((x for q, x in b.pesi.items() if q.startswith(('upperarm', 'lowerarm', 'hand'))), np.zeros(len(b.v)))); b.v = b.v - normali_vertici(b.v, b.f) * (.009 * m * liscio(.0, .05, z['collo'] - .10 - b.v[:, 2]))[:, None]      # la giubba sotto la corazza rientra
    C = np.r_[c.centro(zv), 0]; g.v = np.where((g.v[:, 2] > .60)[:, None], C + (g.v - C) * np.stack([1 - .085 * liscio(.60, .85, g.v[:, 2])] * 2 + [np.ones(len(g.v))], 1), g.v)      # e la gonna sotto le falde
    for q, a0, a1, n in (('falda_l', .75, 2.35, 'l'), ('falda_r', 2 * np.pi - 2.35, 2 * np.pi - .75, 'r'), ('falda_f', -.62, .62, 'f'), ('falda_d', 2.5, 3.78, 'd')):
        p = gonna(c, q, 'falda_lamelle', zv + .01, .74 if n in 'lr' else .80, .10, ultimo=bvh_pezzi(k_, g, bt), apre=(a0, a1), base=.004, onde=((1, 0, 0),), amp=0, passi=0, nu=19, nv=13, ku=2, kv=2, orlo=0, dens=1.1); doppio(p, .007); p.doppia = False; pz.append(pesi_gonna(c, p, zv, .4))
    tt = bvh_pezzi(k_, g, bt, *[p for p in pz if p.nome.startswith('falda')]); s = cinta(c, tt, 'fascia', 'fascia_maestro', zv + .01, .12, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cintura', 'cintura_maestro', zv + .01, .055, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    for k in 'lr': pz += gambiera(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]))
    N = c.ossa['neck_01'][1]; tr = bvh_pezzi(k_, bt); y = N[1]
    for n, P in (('tracolla', [('su', -.125, y), (-40, N[2] - .10), (-14, N[2] - .20), (22, zv + .16), (50, zv + .07)]), ('tracolla_dietro', [('su', -.125, y), (-140, N[2] - .08), (-168, N[2] - .18), (160, zv + .17), (130, zv + .07)])): pz.append(pesi_corpo(c, nastro_su(c, tr, n, 'cinghia', percorso(c, tr, P), .042, n=22, alto=.006)))
    for k in 'lr':
        sg = 1 if k == 'l' else -1; su = bvh_pezzi(b, k_)
        for i, (t0, t1, o0, o1) in enumerate(((.44, .72, .010, .024), (.20, .52, .018, .034), (-.10, .30, .022, .044)) if c.nome == 'guardia' else ((.50, .80, .014, .032), (.24, .58, .024, .046), (-.12, .34, .030, .062))): pz.append(lamina(c, k, f'spallaccio{i}_{k}', 'falda_lamelle' if c.nome == 'guardia' else 'bronzo_spalla', t0, t1, *((-1.30, 1.30) if c.nome == 'guardia' else (-1.55, 1.55)), t, o0, o1, punta=.03 if c.nome == 'guardia' else .07))
        pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_maestro', 1.30, 1.92, bvh_pezzi(tronco(c, b, True)), off=.007, cap=.056)); 
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.85), 1.3) for k in 'lr'])
    br = sum((x for q, x in b.pesi.items() if q.startswith(('upperarm', 'lowerarm', 'hand', 'clavicle'))), np.zeros(len(b.v)))
    for p in pz:      # quello che la corazza copre del tutto si toglie: triangoli in più per quello che si vede
        if p.nome in ('collo', 'camicia') or p.nome.startswith(('colletto', 'bavero')): p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - (.092 if p.nome.startswith('bavero') else .125)]
        if p is b: p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - .15 or br[list(q)].max() > .06]
    (arma or lancia)(c, pz)
def maestro_armi(c, pz):
    """Chi insegna le armi: veste scura lunga, corazza di lamelle solo sul petto, spada al fianco e asta di legno da allenamento, senza punta."""
    z = quote(c); zv = z['vita']; zi = zv + .24; la = .080; u = stivali(c, pz, alto_z=.36); sottoveste(c, pz, zi, la, .050)
    b = busto_stoffa(c, 'busto', 'veste_maestro', zv - .03, zi, la, off=.017, agio=.01, maniche=.34, piega=.7, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_maestro', zv - .01, .13, .19, ultimo=bvh_pezzi(bt), base=-.004, onde=53, amp=.030, urti=u, stira=6); pz.append(pesi_gonna(c, g, zv, .13))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_maestro_manica', .28, [(0, .085), (.4, .078), (.70, .074), (.86, .052), (1, .043)], su=t, urti=[U_(b), g.telo.urto()], oltre=-.03, passi=50))
    n0 = len(pz); baveri(c, pz, base_collo(c, .019), zi, la, 'bavero_maestro', .050, zi + .02, alto=.005)
    for p in pz[n0:]: p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - .110 or p.v[list(q), 1].mean() > c.ossa['neck_01'][1][1]]
    k_ = busto_stoffa(c, 'corazza', 'lamelle', zv + .115, z['collo'] - .10, .125, off=.031, agio=0, maniche=-.6, passi=0, div=0, lisci=16, dens=1.15); k_.v = np.array(k_.v); C_, N_ = vicino(t, k_.v); h_ = ((k_.v - C_) * N_).sum(1); s_ = liscio(z['collo'] - .26, z['collo'] - .16, k_.v[:, 2]) * liscio(.09, .13, np.abs(k_.v[:, 0])); k_.v = k_.v - N_ * (np.maximum(h_ - .010, 0) * s_)[:, None]; doppio(k_, .007); k_.fitta = (k_.v, k_.f, k_.uv); pz.append(pesi_corpo(c, k_))
    m = 1 - liscio(.25, .55, sum((x for q, x in b.pesi.items() if q.startswith(('upperarm', 'lowerarm', 'hand'))), np.zeros(len(b.v)))); b.v = b.v - normali_vertici(b.v, b.f) * (.009 * m * liscio(.0, .05, z['collo'] - .10 - b.v[:, 2]) * liscio(zv + .10, zv + .15, b.v[:, 2]))[:, None]
    s0 = cinta(c, bvh_pezzi(k_, bt), 'bordo_corazza', 'cintura_maestro', zv + .135, .040, nu=4, alto=.006); pz.append(pesi_corpo(c, s0, ('pelvis', 'spine')))
    s = cinta(c, bvh_pezzi(bt, g), 'fascia', 'fascia_maestro', zv + .01, .115, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cintura', 'cintura_fabbro', zv + .012, .038, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(bt, g, s, s2), -.22, zv - .04, 'capo_a', 'fascia_maestro', .060, .56); cappio(c, pz, bvh_pezzi(bt, g, s, s2), -.42, zv - .04, 'capo_b', 'fascia_maestro', .055, .42)
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_mercante', 1.52, 1.93, bvh_pezzi(*[p for p in pz if p.nome == 'manica_' + k]), off=.004, cap=.056, fine=.044))
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.80), 1.3) for k in 'lr'])
    br = sum((x for q, x in b.pesi.items() if q.startswith(('upperarm', 'lowerarm', 'hand', 'clavicle'))), np.zeros(len(b.v)))
    for p in pz:      # quello che la corazza copre del tutto si toglie: da lontano spuntava dal petto
        if p.nome in ('collo', 'camicia') or p.nome.startswith(('colletto', 'bavero')): p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - (.105 if p.nome.startswith('bavero') else .115)]
        if p is b: p.f = [q for q in p.f if p.v[list(q), 2].max() > z['collo'] - .15 or p.v[list(q), 2].min() < zv + .150 or br[list(q)].max() > .06]
    spada(c, pz, bvh_pezzi(g, s, s2), zv); asta_legno(c, pz)
def spada(c, pz, tv, zv):
    """Spada diritta nel fodero, infilata nella fascia: l'elsa sale davanti al fianco, il fodero scende dietro la gamba."""
    a = math.radians(66); d = V(math.sin(a), -math.cos(a), 0); C0 = c.centro(zv); r = raggio(tv, (*C0, zv + .01), d, ultimo=True) or .17; o = V(*C0, zv + .02) + d * (r + .010); giu = norm(V(.16, .74, -.66)); n = norm(d - giu * (d @ giu)); lato = norm(np.cross(giu, n))
    for nm, mat, q, sc in (('fodero', 'borsa', [(-.075, .021), (-.07, .023), (.35, .021), (.68, .017), (.70, .012)], .46), ('puntale', 'bronzo_scuro', [(.60, .0195), (.61, .0205), (.69, .0185), (.715, .010), (.72, .001)], .50), ('fascetta_a', 'bronzo_scuro', [(-.080, .022), (-.080, .0255), (-.045, .0255), (-.045, .022)], .52), ('fascetta_b', 'bronzo_scuro', [(.12, .0215), (.12, .0245), (.145, .0245), (.145, .0215)], .52), ('guardia', 'bronzo', [(-.082, .010), (-.082, .040), (-.090, .044), (-.098, .040), (-.098, .010)], .42), ('elsa', 'cinghia', [(-.096, .0145), (-.13, .0155), (-.19, .0140), (-.265, .0155)], .74), ('pomo', 'bronzo', [(-.262, .010), (-.266, .0200), (-.282, .0220), (-.298, .0150), (-.302, .001)], .74)): pz.append(fissa(tubo('spada_' + nm, np.array([o + giu * h for h, _ in q]), [w for _, w in q], mat, ns=10, schiaccia=sc, su=lato, dens=1.0), 'pelvis'))
def asta_legno(c, pz):
    """Asta da allenamento: legno lisciato dalle mani, due fasciature di corda, estremità tonde."""
    o, ax, n, dm = presa(c, 'r'); ax = ax if ax[2] > 0 else -ax; giu = -o[2] / ax[2]; f = lambda t: o + ax * t; alta = 1.86; tt = np.r_[0, .012, .03, np.linspace(.10, alta - .08, 7), alta - .03, alta - .010, alta] + giu; r = np.r_[.010, .017, .0195, [.020, .0195, .0185, .018, .0185, .0195, .020], .0195, .016, .004]
    pz.append(fissa(tubo('asta', np.array([f(t) for t in tt]), r, 'asta_legno', ns=8, dens=.6, tappi=True), 'hand_r'))
    for i, (a, b) in enumerate(((.12, .22), (alta - .24, alta - .12))): pz.append(fissa(tubo(f'fasciatura{i}', np.array([f(giu + a + (b - a) * w) for w in (0, .04, .5, .96, 1)]), [.018, .0235, .0245, .0235, .018], 'corda', ns=8, dens=1.0), 'hand_r'))
def lancia(c, pz):
    o, ax, n, dm = presa(c, 'r'); ax = ax if ax[2] > 0 else -ax; giu = -o[2] / ax[2]; f = lambda t: o + ax * t; tt = np.linspace(giu, 2.08 + giu, 9); th = 8
    p = tubo('asta', np.array([f(t) for t in tt]), .0165, 'asta', ns=th, dens=.55); pz.append(fissa(p, 'hand_r')); e = 2.08 + giu
    pr = [(-.10, .021), (-.09, .024), (-.02, .021), (.0, .028), (.015, .030), (.03, .020), (.05, .016)]; pz.append(fissa(tubo('ghiera', np.array([f(e + a) for a, _ in pr]), [r for _, r in pr], 'bronzo', ns=8, dens=1.2), 'hand_r')); pr = [(.0, .010), (.03, .022), (.05, .021), (.12, .0185)]; pz.append(fissa(tubo('puntale_asta', np.array([f(giu + a) for a, _ in pr]), [r for _, r in pr], 'bronzo', ns=8, dens=.8), 'hand_r'))
    X = norm(np.cross(ax, V(0, 1, .0))); Y = np.cross(ax, X); L = np.array([0, .03, .07, .12, .20, .28, .33, .36]); w = np.array([.012, .020, .034, .040, .034, .022, .010, .001]); s = np.array([.008, .009, .009, .008, .007, .005, .003, .0005]); G = np.array([[f(e + .04 + l) + X * a * wi + Y * b * si for a, b in ((-1, 0), (-.4, .62), (0, 1), (.4, .62), (1, 0), (.4, -.62), (0, -1), (-.4, -.62), (-1, 0))] for l, wi, si in zip(L, w, s)]); p = griglia('lama', G, 'acciaio', dens=1.3, angolo=30); orienta(p, p.v - np.repeat(np.array([f(e + .04 + l) for l in L]), 9, 0)); pz.append(fissa(p, 'hand_r'))
    q = np.linspace(0, 1, 6); P = np.array([f(e - .06 - .20 * a) for a in q]); p = tubo('fiocco', P, interp(q, [0, .1, .5, 1], [.022, .034, .046, .050]), 'nappa', ns=10, alfa=True, doppia=True, dens=.9); pz.append(fissa(p, 'hand_r')); c.presa_lancia = o

# ------------------------------------------------------------------ fabbro
def fabbro(c, pz):
    z = quote(c); zv = z['vita'] - .01; u = stivali(c, pz, alto_z=.40)
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni', zv, .37, .062, urti=u))
    uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]; zi = zv + .5
    b = busto_stoffa(c, 'corpetto', 'corpetto_fabbro', zv - .06, zi, 0., off=.012, agio=.02, maniche=-.6, z_su=zv + .155, passi=0, div=1, lisci=6); doppio(b, .006); b.fitta = (b.v, b.f, b.uv); pz.append(pesi_corpo(c, b)); t = bvh_pezzi(b, *[p for p in pz if p.nome.startswith('calzone')])
    D_ = []
    for q, a0, a1 in (('l', 1.02, np.pi - .16), ('r', np.pi + .16, 2 * np.pi - 1.02)): D_.append(gonna(c, 'falda_' + q, 'falda_fabbro', zv - .01, .57, .13, ultimo=t, apre=(a0, a1), base=.004, onde=((6, .5, .5), (10, .5, 1)), amp=.008, urti=uc, nu=61, nv=37, ku=4, kv=4, piega=1.5, massa=.5, giu=lambda th: (zv - .57) * (1 - .10 * liscio(.5, 1.05, np.abs(th - np.pi) / 1.6)))); pz.append(pesi_gonna(c, D_[-1], zv, .57))
    g = gonna(c, 'grembiule', 'grembiule', zv + .02, .43, .07, ultimo=bvh_pezzi(b, *D_, *[p for p in pz if p.nome.startswith('calzone')]), apre=(-1.12, 1.12), base=.010, onde=((2, .7, 1.2), (5, .3, .5)), amp=.010, urti=uc + [d.telo.urto(.005) for d in D_], nu=73, nv=49, ku=4, kv=4, passi=2, piega=40, massa=.6, stira=60, stira_da=(.0, .22), giu=lambda th: (zv - .41) * (1 - .16 * np.clip(np.abs(th) / 1.12, 0, 1) ** 4)); pz.append(pesi_gonna(c, g, zv, .47))
    C = c.centro(zv)
    for p in pz:      # sotto il grembiule calzoni e falde rientrano: piegando le gambe lo bucavano
        if p.nome.startswith(('calzone', 'falda')): a = np.abs(np.arctan2(p.v[:, 0] - C[0], C[1] - p.v[:, 1])); w = liscio(1.16, .98, a) * liscio(.44, .56, p.v[:, 2]); p.v = p.v.copy(); p.v[:, :2] -= (p.v[:, :2] - C) * (.16 * w)[:, None]
    tt = bvh_pezzi(b, *D_, g); s = cinta(c, tt, 'fascia', 'fascia_fabbro', zv + .01, .10, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s, b), 'cintura', 'cintura_fabbro', zv + .035, .050, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    N = c.ossa['neck_01'][1]; tb = bvh(liscia(c.v, c.f, 5), c.f); dt = dominante(c); tb2 = bvh_pezzi(Pezzo('c', c.v, [q for q, n in zip(c.f, dt) if n.startswith(('spine', 'neck', 'clavicle', 'pelvis'))], c.v[:, :2], ''), b); zt = zv + .155; y = N[1]
    for n, P in (('cinghia_a', [(24, zt - .015), (2, zt + .06), (-22, N[2] - .15), (-38, N[2] - .085), ('su', -.105, y), (-142, N[2] - .06), (-160, N[2] - .13), (-179.9, zt + .06), (152, zt - .015)]), ('cinghia_b', [(62, zt - .015), (58, zt + .05), (50, N[2] - .15), (40, N[2] - .085), ('su', .105, y), (142, N[2] - .06), (160, N[2] - .13), (179.9, zt + .06), (-152, zt - .015)])):
        P = percorso(c, tb2, P); C = curva(P, 34); C, _ = vicino(tb2, C)
        for _ in range(2): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        pz.append(pesi_corpo(c, nastro(n, C, .042, tb2, 'cinghia', alto=.007 + .003 * (n == 'cinghia_b'), nu=4)))
    for k in 'lr': pz.append(gambale_tela(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]))); q_ = [p for p in pz if p.nome == 'calzone_' + k][0]; K_, F_ = c.ossa['calf_' + k][1], c.ossa['foot_' + k][1]; a_ = F_ + (K_ - F_) * ((q_.v[:, 2] - F_[2]) / (K_[2] - F_[2]))[:, None]; q_.v = q_.v + (a_ - q_.v) * V(1, 1, 0) * (.26 * liscio(.485, .425, q_.v[:, 2]))[:, None]
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.28, 1.90, c.t, off=.006))
    m = centri(c); dom = dominante(c); mani = [maschera_mano(c, k, 1.80) for k in 'lr']; gamba = np.isin(dom, ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); braccia = np.isin(dom, ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'])
    pelle_scoperta(c, pz, [('dorso', 'pelle_fabbro', ~mani[0] & ~mani[1] & ~gamba & (braccia | (m[:, 2] > zt - .05)), 1.15)] + [('mano_' + k, 'mano', q, 1.3) for k, q in zip('lr', mani)]); martello(c, pz)
def martello(c, pz):
    o, ax, n, dm = presa(c, 'r'); f = lambda t: o + ax * t; tt = np.linspace(-.13, .30, 7); pz.append(fissa(tubo('manico', np.array([f(t) for t in tt]), [.017, .0165, .015, .0145, .015, .0155, .015], 'asta', ns=8, dens=.8, tappi=True), 'hand_r')); e = f(.285); X, Y = dm, np.cross(ax, dm)
    pr = [(-.075, .001), (-.075, .024), (-.068, .030), (-.03, .032), (0, .026), (.03, .027), (.06, .022), (.085, .008), (.085, .001)]; G = np.array([[e + X * a + (ax * math.cos(q) + Y * math.sin(q)) * r * (1 / max(abs(math.cos(q)), abs(math.sin(q)))) ** .75 for q in np.linspace(0, 2 * np.pi, 13)] for a, r in pr]); p = griglia('testa_martello', G, 'ferro', dens=1.1, angolo=40); orienta(p, p.v - e); pz.append(fissa(p, 'hand_r')); c.martello = (e, X)
    o, ax, n, dm = presa(c, 'l'); X, Y = dm, np.cross(ax, dm)
    for i, s in enumerate((-1, 1)): L = np.linspace(-.20, .34, 12); w = np.interp(L, [-.20, .12, .18, .24, .30, .34], [.013, .010, 0, -.012, -.012, -.004]) * s; pz.append(fissa(tubo(f'tenaglia{i}', np.array([o + ax * l + Y * q for l, q in zip(L, w)]), interp(L, [-.2, .1, .2, .34], [.006, .0065, .009, .006]), 'ferro', ns=6, dens=.6, tappi=True), 'hand_l'))
    c.tenaglia = (o + ax * .36, ax)

# ------------------------------------------------------------------ chi sta in piazza
def mercante_armi(c, pz):
    """Vende lame: giubba, grembiule di cuoio corto, bracciali e un coltello alla cintura."""
    z = quote(c); zv = z['vita']; u = stivali(c, pz, alto_z=.38); zi = zv + .20; la = .088
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni', zv - .02, .35, .055, urti=u))
    sottoveste(c, pz, zi, la, .05); b = busto_stoffa(c, 'busto', 'veste_armaiolo', zv - .03, zi, la, off=.019, agio=0, maniche=1.80, passi=0, lisci=14, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b); uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]
    g = gonna(c, 'gonna', 'veste_armaiolo', zv - .01, .50, .16, ultimo=bvh_pezzi(bt), apre=(.30, 2 * np.pi - .30), base=-.002, onde=((8, .5, .5), (13, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .50))
    g2 = gonna(c, 'grembiule', 'grembiule', zv + .02, .56, .08, ultimo=bvh_pezzi(bt, g), apre=(-1.05, 1.05), base=.008, onde=((3, .5, .5), (5, .5, 1)), amp=.006, urti=uc + [g.telo.urto(.005)], nu=61, nv=37, ku=4, kv=4, piega=2.5, massa=.6, giu=lambda th: (zv - .54) * (1 - .20 * np.clip(np.abs(th) / 1.05, 0, 1) ** 3)); pz.append(pesi_gonna(c, g2, zv, .56))
    baveri(c, pz, base_collo(c, .020), zi, la, 'bavero_armaiolo', .056, zv); tt = bvh_pezzi(bt, g, g2); s = cinta(c, tt, 'fascia', 'fascia_fabbro', zv + .01, .09, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cintura', 'cintura_fabbro', zv + .01, .046, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine'))); borsa(c, pz, bvh_pezzi(g, g2, s, s2), -1.15, zv - .01); campioni(c, pz, bt, bvh_pezzi(g, g2, s, s2), zv)
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.36, 1.91, bvh_pezzi(tronco(c, b, True)), cap=.054, fine=.041)); stringi(c, b, k, [1.36, 1.40, 1.91, 2.1], [.10, .053, .041, .038])
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.85), 1.3) for k in 'lr'])
def campioni(c, pz, bt, tv, zv):
    """La mostra di chi vende lame: bandoliera con tre coltelli nel fodero sul petto e una spada corta al fianco."""
    N = c.ossa['neck_01'][1]; tt = bvh_pezzi(bt, *[p for p in pz if p.nome.startswith('bavero')]); y = N[1]
    P = percorso(c, tt, [(-160, N[2] - .20), ('su', -.118, y + .01), (-38, N[2] - .10), (-10, N[2] - .20), (24, zv + .15), (52, zv + .06)]); B = nastro_su(c, tt, 'bandoliera', 'cinghia', P, .046, n=30, alto=.007); pz.append(pesi_corpo(c, B)); Q = curva(P, 40)
    def coltello(o, giu, n, L, r, osso, nome):
        lato = norm(np.cross(giu, n)); f = lambda q, w, h: np.array([[o + giu * a + n * (h * b + .004) + lato * (w * b * k) for k in (1,)][0] for a, b in q]); path = lambda q: np.array([o + giu * a + n * .010 for a, _ in q])
        for nm, mat, q, sc in (('fodero', 'borsa', [(.0, .020), (.004, .022), (L * .5, .019), (L * .85, .014), (L, .005)], .42), ('puntale', 'bronzo_scuro', [(L * .80, .0165), (L * .86, .0160), (L * .97, .009), (L * 1.03, .002)], .46), ('bocca', 'bronzo_scuro', [(-.004, .0215), (-.004, .0250), (.016, .0245), (.016, .0215)], .46), ('manico', 'asta', [(-.004, .0125), (-.030, .0135), (-.050, .0115), (-.074, .0140)], .72), ('pomo', 'bronzo_scuro', [(-.070, .006), (-.074, .0165), (-.086, .0175), (-.094, .010), (-.096, .001)], .72)): k = r / .02 ; pz.append(fissa(tubo(f'{nome}_{nm}', path(q), [w * k for _, w in q], mat, ns=8, schiaccia=sc, su=lato, dens=1.0), osso))
    for i, u in enumerate((.58, .69, .80)):
        o, n = vicino(bvh_pezzi(B), Q[int(u * 39)][None]); T = norm(Q[int(u * 39) + 1] - Q[int(u * 39) - 1]); n = n[0]; giu = norm(np.cross(n, T)); giu = giu if giu[2] < 0 else -giu; giu = norm(giu + V(0, 0, -.55)); giu = norm(giu - n * (giu @ n)); coltello(o[0] - giu * .012, giu, n, .115, .0165, 'spine_02' if 'spine_02' in c.ossa else 'spine_03', f'coltello{i}')
    a = math.radians(78); d = V(math.sin(a), -math.cos(a), 0); C0 = c.centro(zv - .02); r = raggio(tv, (*C0, zv - .02), d, ultimo=True) or .18; coltello(V(*C0, zv + .02) + d * (r + .014), norm(V(.10, .55, -1.) - d * 0), d, .46, .024, 'pelvis', 'spada')
def passante_a(c, pz):
    """Un contadino in piazza: veste al ginocchio, calzoni, fascia chiara."""
    z = quote(c); zv = z['vita']; zi = zv + .19; la = .090; u = stivali(c, pz, mat='scarpa_panno', alto_z=.26, largo=.006, suola=.016)
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni_panno', zv - .02, .23, .045, urti=u))
    uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]; sottoveste(c, pz, zi, la, .05); b = busto_stoffa(c, 'busto', 'veste_paese', zv - .03, zi, la, off=.018, agio=.03, maniche=.34, piega=.8, lisci=18, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b); t = G_(b)
    g = gonna(c, 'gonna', 'veste_paese', zv - .01, .46, .13, ultimo=bvh_pezzi(bt), base=-.002, onde=((8, .5, .5), (13, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .46))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_paese', .28, [(0, .085), (.4, .070), (.72, .070), (.90, .054), (1, .042)], su=t, urti=[U_(b), g.telo.urto()], oltre=-.03, passi=50))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_paese', .31, bvh_pezzi(tronco(c, b, True), *[p for p in pz if p.nome == 'manica_' + k])))
    polsini(c, pz, 'bavero_paese', .27)
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_paese', .044, zv); s = cinta(c, bvh_pezzi(bt, g), 'fascia', 'fascia_custode', zv, .085, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); cappio(c, pz, bvh_pezzi(bt, g, s), .5, zv - .03, 'capo_a', 'fascia_custode', .05, .30, osso='gonna_l'); borsa(c, pz, bvh_pezzi(g, s), -1.1, zv - .01)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.45), 1.3) for k in 'lr']); viaggio(c, pz, bvh_pezzi(bt, *[p for p in pz if p.nome.startswith('bavero')]), zv); bastone(c, pz)
def viaggio(c, pz, t, zv):
    """Il segno del viandante, che si legge da lontano: gerla di vimini alta sulla schiena con la coperta ruggine arrotolata di traverso sopra le spalle, pentolino e sciarpa ocra."""
    su = lambda p: pz.append(fissa(p, 'spine_03')); N = c.ossa['neck_01'][1]; z0, z1 = zv + .02, N[2] - .10; zm = (z0 + z1) / 2; C = c.centro(zm); o = V(C[0], C[1], 0); r = max(raggio(t, (*C, z), V(0, 1, 0), ultimo=True, maxd=.35) or .12 for z in np.linspace(z0 + .05, z1, 6)); y0 = r + .012; hw, pr = .165, .20
    def quadro(w, d, e=.42, n=24): a = np.linspace(0, 2 * np.pi, n + 1); return np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e * w, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e * d
    G = []
    for h, k in ((0, .02), (.0, .80), (.03, .86), (.35, .95), (.75, 1.0), (.97, 1.04), (.985, 1.09), (1.0, 1.09), (1.0, 1.0)): x, y = quadro(hw * k, pr / 2 * k); G.append(np.stack([x, y0 + pr / 2 + y, np.full(x.shape, z0 + (z1 - z0) * h)], -1) + o)
    p = griglia('gerla', np.array(G), 'vimini', dens=.8, angolo=60); orienta(p, p.v - (o + V(0, y0 + pr / 2, zm))); su(p)
    G = []      # il telo legato sopra la roba
    for h, k in ((-.035, 1.13), (.004, 1.12), (.030, .98), (.050, .70), (.058, .02)): x, y = quadro(hw * k, pr / 2 * k, .6); G.append(np.stack([x, y0 + pr / 2 + y, np.full(x.shape, z1 + h) + (-.010 * np.abs(np.sin(np.linspace(0, 4 * np.pi, 25))) if k > 1.1 and h < 0 else 0)], -1) + o)
    p = griglia('telo_gerla', np.array(G), 'lino_bruno', dens=.8, angolo=120); orienta(p, p.v - (o + V(0, y0 + pr / 2, z1 - .05))); su(p)
    zr = z1 + .118; yr = y0 + pr / 2 - .012; L = .37; q = np.linspace(-1, 1, 23); R0 = .074 * (1 + .035 * np.sin(q * 9) - .10 * np.exp(-((np.abs(q) - .42) / .05) ** 2)); P = np.stack([q * L, yr + .006 * np.sin(q * 4), zr - .020 * q ** 2 + .004 * np.sin(q * 6)], -1) + o; p = tubo('coperta', P, R0, 'coperta', ns=14, dens=1.0, angolo=80); su(p)
    for s in (-1, 1):
        i = 0 if s < 0 else -1; th = np.linspace(0, 2 * np.pi, 15); G = np.array([[P[i] + V(s * h, 0, 0) + (V(0, math.cos(a), 0) + V(0, 0, math.sin(a))) * R0[i] * k for a in th] for k, h in ((1., 0), (.9, .010), (.5, .004), (.02, .006))]); uv = np.array([[(.08 + math.cos(a) * R0[i] * k, .08 + math.sin(a) * R0[i] * k) for a in th] for k in (1., .9, .5, .02)]); p = griglia(f'coperta_testa{s}', G, 'coperta_testa', uv=uv, dens=1.0, angolo=80); orienta(p, np.repeat(V(s, 0, 0)[None], len(p.v), 0)); su(p)
        x = s * .155; a = np.linspace(0, 2 * np.pi, 17); su(tubo(f'corda{s}', np.stack([np.full(17, x), yr + np.cos(a) * .072, zr - .004 + np.sin(a) * .072], -1)[:-1] + o, .0060, 'corda', ns=6, chiuso=True, dens=.7)); su(tubo(f'corda_giu{s}', np.array([(x, yr + .070, zr - .03), (x * 1.0, y0 + pr + .012, z1 - .02), (x * .96, y0 + pr + .006, zm), (x * .82, y0 + pr * .9, z0 + .01)]) + o, .0055, 'corda', ns=5, dens=.6))
        su(tubo(f'palo{s}', np.array([(s * (hw + .002), y0 + .014, z0 - .09), (s * (hw + .004), y0 + .012, zm), (s * (hw + .002), y0 + .010, z1 + .16)]) + o, .0125, 'asta', ns=7, tappi=True, dens=.6))
    # pentolino di rame appeso al fianco della gerla
    q = o + V(-hw - .055, y0 + pr * .55, zm - .05); pf = [(-.055, .002), (-.055, .030), (-.040, .046), (.0, .052), (.030, .047), (.034, .051), (.038, .049), (.036, .040)]; su(tubo('pentolino', np.array([q + V(0, 0, h) for h, _ in pf]), [k for _, k in pf], 'bronzo_scuro', ns=14, dens=1.2)); a = np.linspace(0, np.pi, 9); su(tubo('manico_pentola', np.stack([np.zeros(9), np.cos(a) * .048, .034 + np.sin(a) * .062], -1) + q, .0032, 'ferro', ns=5, dens=.8))
    for s in (-1, 1):      # gli spallacci: dalla spalla, davanti all'ascella, e via sotto il braccio
        P = percorso(c, t, [(s * 150, N[2] - .10), ('su', s * .108, N[1] + .035), (s * 34, N[2] - .085), (s * 47, N[2] - .17), (s * 68, zv + .17), (s * 100, zv + .12), (s * 140, zv + .10)]); pz.append(pesi_corpo(c, nastro_su(c, t, f'spallaccio_gerla{s}', 'cinghia', P, .036, n=24, alto=.007), None))
    # sciarpa: due giri morbidi e un capo sul petto
    tt = bvh_pezzi(*[p for p in pz if p.nome.startswith(('bavero', 'colletto', 'collo', 'busto'))]); a = np.linspace(0, 2 * np.pi, 25)[:-1]
    for i, (h, rr, gr) in enumerate(((.004, .098, .028), (.036, .083, .023))):
        P = np.stack([np.sin(a + i) * rr * 1.02, -np.cos(a + i) * rr * 1.10 + .004, h - .030 * np.cos(a + i) * (1 - .3 * i) + .006 * np.sin(3 * a + 2 * i)], -1) + N * V(1, 1, 1); g = gr * (1 + .13 * np.sin(5 * a + i) + .08 * np.sin(9 * a)); pz.append(pesi_corpo(c, tubo(f'sciarpa{i}', P, g, 'sciarpa', ns=11, chiuso=True, schiaccia=.80, dens=1.0, angolo=120)))
    P = percorso(c, t, [(9, N[2] - .030), (12, N[2] - .10), (9, N[2] - .19), (13, N[2] - .30)]); P = curva(P, 14); G = nastro('sciarpa_capo', P, np.linspace(.050, .088, 14), t, 'sciarpa', alto=.013, nu=7, bombato=.006, dens=1.0, angolo=100); pz.append(pesi_corpo(c, G, ('spine', 'neck', 'clavicle')))      # mai alle dita: la mano si stacca dal petto
def bastone(c, pz):
    """Bastone da cammino, storto e nodoso, con la zucca dell'acqua legata in cima."""
    o, ax, n, dm = presa(c, 'r'); ax = ax if ax[2] > 0 else -ax; giu = -o[2] / ax[2]; alto = 1.98 + giu; X = norm(np.cross(ax, V(0, 1, 0))); Y = np.cross(ax, X); q = np.linspace(0, 1, 22); storto = lambda v: X * (.010 * math.sin(v * 7.5) * abs(v - (-giu / 1.98)) * 2.2) + Y * (.009 * math.sin(v * 5 + 1) * abs(v - (-giu / 1.98)) * 2.2); P = np.array([o + ax * (giu + 1.98 * v) + storto(v) for v in q]); cima = np.array([P[-1] + ax * .045 + X * .022, P[-1] + ax * .080 + X * .062, P[-1] + ax * .072 + X * .102]); P = np.vstack([P, cima]); r = np.r_[np.interp(q, [0, .03, .5, .93, 1], [.013, .0155, .0150, .0165, .019]) * (1 + .12 * np.sin(q * 60) ** 8), .0185, .015, .009]
    pz.append(fissa(tubo('bastone', P, r, 'asta', ns=9, tappi=True, dens=.6), 'hand_r')); b = P[19]
    for k in range(3): a = np.linspace(0, 2 * np.pi, 11)[:-1]; pz.append(fissa(tubo(f'legaccio{k}', np.array([b + ax * (.012 * k - .01) + (X * math.cos(w) + Y * math.sin(w)) * .0185 for w in a]), .0042, 'corda', ns=5, chiuso=True, dens=.6), 'hand_r'))
    fuori_ = norm(V(-.75, -.65, 0)); g = b + fuori_ * .056 - V(0, 0, .215); pf = [(0, .002), (.004, .026), (.030, .049), (.060, .054), (.092, .040), (.112, .025), (.134, .029), (.156, .026), (.172, .012), (.182, .008), (.190, .009), (.191, .001)]; pz.append(fissa(tubo('zucca', np.array([g + V(0, 0, h) for h, _ in pf]), [k for _, k in pf], 'zucca', ns=14, dens=1.0, angolo=100), 'hand_r')); a = np.linspace(0, 2 * np.pi, 11)[:-1]; pz.append(fissa(tubo('laccio_zucca', np.stack([np.cos(a) * .0275, np.sin(a) * .0275, np.full(10, .113)], -1) + g, .0042, 'corda', ns=5, chiuso=True, dens=.6), 'hand_r')); pz.append(fissa(tubo('filo_zucca', np.array([g + V(0, 0, .115) - fuori_ * .028, g + V(0, 0, .17) - fuori_ * .036, b - V(0, 0, .01) + fuori_ * .018]), .0034, 'corda', ns=5, dens=.6), 'hand_r'))
def passante_b(c, pz):
    """Una donna che torna dal mercato con il cesto al braccio."""
    z = quote(c); zv = z['vita'] + .03; zi = zv + .14; la = .090; u = stivali(c, pz, mat='scarpa_panno', alto_z=.26, largo=.005, suola=.016); sottoveste(c, pz, zi, la, .046)
    b = busto_stoffa(c, 'busto', 'veste_donna', zv - .03, zi, la, off=.016, agio=.015, maniche=.34, piega=.6, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b); t = G_(b)
    g = gonna(c, 'gonna', 'gonna_donna', zv - .01, .12, .17, stira=14, ultimo=bvh_pezzi(bt), base=-.003, onde=17, amp=.030, urti=u, piega=.9); pz.append(pesi_gonna(c, g, zv, .12))
    g2 = gonna(c, 'grembiule', 'grembiule_lino', zv + .005, .34, .12, ultimo=bvh_pezzi(bt, g), apre=(-1.0, 1.0), base=.004, onde=23, amp=.013, urti=[g.telo.urto(.006)], nu=61, nv=49, ku=3, kv=6, piega=.8); pz.append(pesi_gonna(c, g2, zv, .34))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_donna', .28, [(0, .060), (.4, .056), (.72, .062), (.90, .052), (1, .040)], su=t, urti=[g.telo.urto()], oltre=-.05, passi=50))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_paese', .31, bvh_pezzi(tronco(c, b, True), *[p for p in pz if p.nome == 'manica_' + k])))
    polsini(c, pz, 'bavero_paese', .27)
    baveri(c, pz, base_collo(c, .020), zi, la, 'bavero_paese', .042, zv, alto=.006); s = cinta(c, bvh_pezzi(bt, g, g2), 'fascia', 'fascia_verde', zv + .005, .085, nu=6, grinze=.0015); pz.append(pesi_corpo(c, s, ('pelvis', 'spine')))
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.40), 1.3) for k in 'lr']); cesto(c, pz)
    # scialle sulle spalle, incrociato sul petto, e un filo di coralli
    N = c.ossa['neck_01'][1]; tt = bvh_pezzi(bt, *[p for p in pz if p.nome.startswith('bavero')])
    for s, su in ((-1, 0), (1, .004)): P = percorso(c, tt, [(180 - s * 2, N[2] - .10), (s * 142, N[2] - .075), ('su', s * .105, N[1] + .018), (s * 36, N[2] - .105), (s * 13, N[2] - .185), (-s * 9, N[2] - .245)]); pz.append(pesi_corpo(c, nastro_su(c, tt, f'scialle{s}', 'scialle', P, np.interp(np.linspace(0, 1, 34), [0, .4, .7, 1], [.125, .110, .085, .060]), n=34, alto=.008 + su, nu=9, bombato=.004, dens=1.0, angolo=110)))
    a = np.linspace(-.5 * np.pi, .5 * np.pi, 13) * 1.15; tc = bvh_pezzi(*[p for p in pz if p.nome in ('collo', 'camicia') or p.nome.startswith(('colletto', 'bavero', 'scialle'))]); P = N + np.stack([np.sin(a) * .066, -.03 - np.cos(a) * .055, .012 - .042 * np.cos(a)], -1); Q, nn = vicino(tc, P); P = Q + nn * .006; pz.append(pesi_corpo(c, tubo('coralli', curva(P, 45), .0042 * (1 + .30 * np.sin(np.arange(45) * np.pi)) + .0018 * (np.arange(45) % 2), 'corallo', ns=6, dens=1.2)))
def cesto(c, pz):
    """Cesto di vimini infilato sull'avambraccio sinistro, con un telo sopra la spesa."""
    E, W = c.ossa['lowerarm_l'][1], c.ossa['hand_l'][1]; o = E + (W - E) * .62; u = norm((W - E) * V(1, 1, 0)); w = V(-u[1], u[0], 0); top = o + V(0, 0, .052); giu = o - V(0, 0, .155); th = np.linspace(0, 2 * np.pi, 25); pr = [(-.150, .0), (-.150, .075), (-.10, .098), (-.03, .112), (.006, .118), (.012, .112), (.0, .104), (-.04, .098)]
    fuori = norm(V(.75, -.6, 0)); fuori = fuori * .060; giu = giu + fuori; G = np.array([[giu + V(0, 0, h) + (u * math.cos(a) * 1.25 + w * math.sin(a) * .92) * r for a in th] for h, r in pr]); p = griglia('cesto', G, 'vimini', angolo=60, dens=.8, doppia=False); orienta(p, p.v - (giu + V(0, 0, -.07))); n = len(p.f); pz.append(fissa(p, 'lowerarm_l'))
    M = np.array([giu + u * 0 + w * (math.cos(a) * .100) + V(0, 0, math.sin(a) * (.155 + .052)) - fuori * math.sin(a) for a in np.linspace(0, np.pi, 15)]); M[:, 2] = np.maximum(M[:, 2], giu[2]); pz.append(fissa(tubo('manico_cesto', M, .0085, 'vimini', ns=7, dens=.7), 'lowerarm_l')); R = np.linspace(0, 1, 7); G = np.array([[giu + V(0, 0, -.012 + .052 * math.cos(r * 1.5) + .010 * math.sin(a * 3 + r * 5) * r) + (u * math.cos(a) * 1.25 + w * math.sin(a) * .92) * .103 * r for a in th] for r in R]); p = griglia('telo_cesto', G, 'lino', dens=.8, angolo=180); orienta(p, np.repeat(V(0, 0, 1)[None], len(p.v), 0)); pz.append(fissa(p, 'lowerarm_l'))
ABITI = dict(guardia=guardia, mercante_armi=mercante_armi, passante_a=passante_a, passante_b=passante_b, fabbro=fabbro, mercante_generale=mercante_generale, custode=custode, maestro_armi=maestro_armi, mercante_stoffe=mercante_stoffe)
import sartoria_nuovi; ABITI.update(sartoria_nuovi.ABITI)
import sartoria_mestieri; ABITI.update(sartoria_mestieri.ABITI, soldato_borgo=guardia)
