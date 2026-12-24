"""I cinque abiti, pezzo per pezzo."""
import math
import numpy as np
from geo import *
from vesti import *
def quote(c): H = lambda n: c.ossa[n][1][2]; return dict(vita=H('spine_01') + .03, petto=H('spine_03'), collo=H('neck_01'), testa=H('head'), anca=H('pelvis'), ginocchio=H('calf_l'), spalla=H('upperarm_l'))
def facce_testa(c): u = np.array([np.mean(u, 0) for u in c.uv]); return (u[:, 0] > .64) & (u[:, 1] > .15) & (u[:, 1] < .83)
def pelle_scoperta(c, pz, zone):
    """Testa sempre; il resto secondo l'abito. zone: (nome, materiale, maschera sulle facce, densità)."""
    t = facce_testa(c); pz.append(parte_corpo(c, 'testa', t, 'volto', dens=2.3, angolo=180))
    for n, mat, q, d in zone: pz.append(parte_corpo(c, n, q & ~t, mat, dens=d, angolo=180))
    occhi(c, pz)
def dominante(c): nomi = list(c.w); MW = np.stack([c.w[q] for q in nomi], 1).argmax(1); return np.array([nomi[MW[q[0]]] for q in c.f])
def maschera_mano(c, k, da=1.75):
    t, d = braccio_t(c, centri(c), k); dom = dominante(c); mano = np.isin(dom, [q for q in c.w if q.endswith('_' + k) and q.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')]); return mano | (np.isin(dom, ['lowerarm_' + k]) & (t > da))
def scollo_v(c, z_inc, larga):
    """Apertura a V del collo: > 0 dove c'è stoffa."""
    N = c.ossa['neck_01'][1]
    def f(P):
        g = np.interp(P[:, 2], [z_inc, N[2] + .01, N[2] + .2], [0, larga, larga]); d = np.hypot(P[:, 0], P[:, 1] - N[1] - .01) - larga
        return np.where(P[:, 2] < z_inc, .1, np.where(P[:, 1] > N[1] + .01, np.where(P[:, 2] > N[2] - .04, d, .1), np.abs(P[:, 0]) - g))
    return f
def busto_stoffa(c, nome, mat, z_giu, z_inc, larga, off=.018, maniche=.30, agio=.05, lisci=14, z_su=None, apre=0., **k):
    """Parte alta dell'abito, aperta a V sul collo. maniche: fin dove copre il braccio (0 spalla, 1 gomito, 2 polso). apre: metà apertura davanti sotto l'incrocio."""
    zn = zona(c); BR = ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); T2 = np.full(len(c.v), -1.)
    for q in 'lr': l = np.array([z.endswith('_' + q) and z.split('_')[0] in BR for z in zn]); T2 = np.where(l, np.clip(braccio_t(c, c.v, q)[0], 0, 9), T2)
    m = centri(c); ft = np.array([min(T2[list(q)]) for q in c.f]); nt = ~facce_testa(c); gamba = np.isin(dominante(c), ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); tieni = nt & ~gamba & ((ft > -.5) | (m[:, 2] > z_giu - .05)) & (ft < maniche + .12); V_ = scollo_v(c, z_inc, larga - (.030 if .05 < larga < .12 else 0)); ind = {tuple(np.round(p, 6)): i for i, p in enumerate(c.v)}
    def campo(P, Q):
        t = np.array([T2[ind[tuple(np.round(p, 6))]] for p in P]); arm = t > -.5; r = [np.where(arm, (maniche - t) * .25, .1), np.where(arm, .1, P[:, 2] - z_giu), V_(P)]
        if apre: r.append(np.where((P[:, 1] < 0) & (P[:, 2] < z_inc) & ~arm, np.abs(P[:, 0]) - apre, .1))
        if z_su: r.append(np.where(arm, .1, z_su - P[:, 2]))
        return np.minimum.reduce(r)
    return guscio(c, nome, campo, off, mat, tieni, agio=agio, lisci=lisci, **k)
def G_(p): return bvh(p.fitta[0], p.fitta[1])
def U_(p, s=.004): return (p.fitta[0], p.fitta[1], s)
def base_collo(c, fuori_=.012, *pezzi): v = ponte(liscia(c.v, c.f, 8, .5), c.f, 30); v = v + normali_vertici(v, c.f) * fuori_; f = [q for q, z in zip(c.f, centri(c)) if z[2] > c.ossa['spine_01'][1][2] - .05]; return bvh(v, f)
def baveri(c, pz, t, z_inc, larga, mat, largo, zv, alto=.006, nome='bavero', sotto=.13, **k):
    """Due baveri incrociati, il sinistro sopra il destro."""
    N = c.ossa['neck_01'][1]; pen = larga / (N[2] + .01 - z_inc); q = lambda z: -(z_inc - z) * pen; fine = [(q(z), -.16, z) for z in np.linspace(z_inc - .02, zv - .01, 5)]
    for s, a, f in (('r', 0, []), ('l', .004, fine)): pz.append(pesi_corpo(c, colletto(c, t, f'{nome}_{s}', mat, linea_v(c, z_inc, larga, s, f), largo, alto=alto + a, **k)))
def sottoveste(c, pz, z_inc, larga, largo, mat='lino'):
    """La camicia chiara: un velo sul petto e il suo colletto, un dito dentro il bavero."""
    M = centri(c); K = c.ossa['neck_01'][1]; g = np.interp(M[:, 2], [z_inc - .02, K[2] + .01], [.03, larga + .02]); sv = np.hypot(M[:, 0], M[:, 1] - K[1] - .01); s = ~facce_testa(c) & (np.abs(M[:, 0]) < g + .02) & (M[:, 2] > z_inc - .03) & (sv > .074) & np.isin(np.char.partition(dominante(c).astype(str), '_')[:, 0], ['spine', 'neck', 'clavicle']); p = parte_corpo(c, 'camicia', s, mat, dens=.6, angolo=180); vs = liscia(c.v, c.f, 5, .5); vs = vs + normali_vertici(vs, c.f) * .004; p.v = vs[p.dal_corpo]; pz.append(p)
    N = c.ossa['neck_01'][1]; pen = larga / (N[2] + .01 - z_inc); t = base_collo(c, .006); zi = z_inc + (largo + .016) / pen * .72
    for s, a in (('r', 0), ('l', .003)): pz.append(pesi_corpo(c, colletto(c, t, f'colletto_{s}', mat, linea_v(c, z_inc + .030 / pen * .6, larga - .012, s, []), largo + .008, alto=.005 + a, nu=4, dens=.8)))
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
    b = busto_stoffa(c, 'busto', 'veste_custode', zv - .03, zi, la, off=.020, agio=.05, maniche=.32, piega=1.); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'veste_custode', zv - .01, .13, .17, ultimo=t, base=-.004, onde=((9, .5, 0), (14, .5, 1), (5, .4, 2)), urti=u); pz.append(pesi_gonna(c, g, zv, .13))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_custode_manica', .27, [(0, .085), (.35, .095), (.7, .15), (1, .20)], su=t, urti=[U_(b), g.telo.urto()], oltre=.05, passi=55))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_custode', .055, zv); s = cinta(c, bvh_pezzi(b, g), 'fascia', 'fascia_custode', zv, .10, nu=6, grinze=.0025); pz.append(pesi_corpo(c, s, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, s), .10, zv - .04, 'capo_a', 'fascia_custode', .055, .62); cappio(c, pz, bvh_pezzi(b, g, s), -.12, zv - .04, 'capo_b', 'fascia_custode', .050, .50)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k), 1.3) for k in 'lr'])
def maschera_collo(c, z_inc): m = centri(c); N = c.ossa['neck_01'][1]; return (m[:, 2] > z_inc - .01) & (np.abs(m[:, 0]) < .105) & ((m[:, 1] < N[1]) | (m[:, 2] > N[2] - .02))

# ------------------------------------------------------------------ mercante generale
def mercante_generale(c, pz):
    z = quote(c); zv = z['vita']; zi = zv + .16; la = .098; u = stivali(c, pz, alto_z=.36); sottoveste(c, pz, zi, la, .055)
    b = busto_stoffa(c, 'busto', 'veste_mercante', zv - .03, zi, la, off=.018, agio=.06, maniche=1.80, piega=.8, lisci=10); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'gonna_mercante', zv - .01, .27, .15, ultimo=t, base=-.004, onde=((8, .5, .5), (13, .5, 1), (5, .4, 2)), urti=u); pz.append(pesi_gonna(c, g, zv, .27))
    g2 = gonna(c, 'sopragonna', 'sopragonna_mercante', zv + .005, .58, .17, ultimo=bvh_pezzi(b, g), apre=(.42, 2 * np.pi - .42), base=.004, onde=((7, .5, .5), (12, .5, 1)), urti=[g.telo.urto(.006)], nu=121, nv=49, ku=3, kv=6, giu=lambda th: (zv - .57) * (1 - .10 * np.exp(-((np.abs((th - np.pi)) - 2.7) / .5) ** 2))); pz.append(pesi_gonna(c, g2, zv, .58))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_mercante', .058, zv); tt = bvh_pezzi(b, g, g2); s = cinta(c, tt, 'fascia', 'fascia_mercante', zv + .005, .125, nu=7, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); ts = bvh_pezzi(s); s2 = cinta(c, ts, 'cintura', 'cintura_mercante', zv + .005, .042, nu=4, alto=.006); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), .16, zv - .05, 'capo_a', 'fascia_mercante', .06, .48); borsa(c, pz, bvh_pezzi(g2, s, s2), 1.05, zv - .02)
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_mercante', 1.42, 1.90, t))
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.85), 1.3) for k in 'lr'])
def borsa(c, pz, t, th, z):
    """Sacca di cuoio alla cintura, con patta."""
    a = V(math.sin(th), -math.cos(th), 0); u = V(math.cos(th), math.sin(th), 0); C0 = c.centro(z); r = raggio(t, (*C0, z), a, ultimo=True) or .16; o = a * (r + .004) + V(*C0, z); nv, nu = 8, 14; G = np.zeros((nv, nu + 1, 3))
    for j, w in enumerate(np.linspace(0, 1, nv)):
        lw, sp = np.interp(w, [0, .15, .6, .9, 1], [.045, .055, .066, .055, .02]), np.interp(w, [0, .2, .7, .95, 1], [.014, .024, .036, .026, .006])
        for i, q in enumerate(np.linspace(0, 2 * np.pi, nu + 1)): G[j, i] = o - V(0, 0, w * .135) + u * lw * np.sign(math.cos(q)) * abs(math.cos(q)) ** .7 + a * (sp + sp * math.sin(q))
    p = griglia('borsa', G, 'borsa', dens=1.1, angolo=80); orienta(p, p.v - (o - V(0, 0, .07) + a * .02)); w = {'pelvis': .7, 'gonna_l': .3}; pz.append(mescola(p, w)); W, U = np.meshgrid(np.linspace(0, 1, 5), np.linspace(-1, 1, 9), indexing='ij'); G = o + V(0, 0, .006) - V(0, 0, 1) * (W * .075 * (1 - .25 * U ** 2))[..., None] + u * (U * .058)[..., None] + a * (.052 * np.sin(np.minimum(W * 2.2, 1.35)) + .012 + .012 * W - .012 * U ** 4)[..., None]; p = griglia('patta', G, 'borsa_patta', dens=1.1, angolo=70); orienta(p, np.repeat(a[None], len(p.v), 0)); pz.append(mescola(doppio(p, .004), w))

# ------------------------------------------------------------------ mercante di stoffe
def mercante_stoffe(c, pz):
    z = quote(c); zv = z['vita'] + .03; zi = zv + .13; la = .098; u = stivali(c, pz, mat='scarpa', alto_z=.26, su_punta=.014, largo=.006, suola=.018); sottoveste(c, pz, zi, la, .046, 'seta_chiara')
    b = busto_stoffa(c, 'busto', 'seta_rossa', zv - .03, zi, la, off=.010, agio=.04, maniche=.32, piega=.6, lisci=7); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'gonna_rossa', zv - .01, .10, .20, ultimo=t, base=-.003, onde=((10, .5, .5), (16, .5, 1), (6, .4, 2)), urti=u, piega=.25); pz.append(pesi_gonna(c, g, zv, .10))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'manica_rossa', .27, [(0, .07), (.4, .062), (.75, .085), (1, .115)], su=t, urti=[U_(b), g.telo.urto()], oltre=-.02, passi=50))
    b2 = busto_stoffa(c, 'giacca', 'giacca_oro', zv - .02, zv - .15, .145, off=.020, agio=.04, maniche=.62, piega=.7, lisci=9, urti=[U_(b)], apre=.10); pz.append(pesi_corpo(c, b2))
    g2 = gonna(c, 'sopragonna', 'sopragonna_oro', zv + .005, .30, .20, ultimo=bvh_pezzi(b, g, b2), apre=(.62, 2 * np.pi - .95), base=.002, onde=((7, .5, .5), (12, .5, 1)), urti=[g.telo.urto(.006)], nu=121, nv=61, ku=3, kv=6, giu=lambda th: (zv - .30) * (1 - .30 * np.exp(-((th - .62) / .55) ** 2) - .30 * np.exp(-((th - 2 * np.pi + .95) / .55) ** 2))); pz.append(pesi_gonna(c, g2, zv, .30))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_oro', .046, zv, alto=.006, sotto=.10); tt = bvh_pezzi(b, g, g2, b2); s = cinta(c, tt, 'fascia', 'fascia_verde', zv + .005, .105, nu=6, grinze=.001); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cordone', 'cordone_oro', zv + .005, .020, nu=3, alto=.004, bombato=.006); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), .06, zv - .04, 'capo_a', 'nastro_rosso', .05, .66); cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), -.10, zv - .04, 'capo_b', 'nastro_rosso', .045, .52)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.35), 1.3) for k in 'lr'])

# ------------------------------------------------------------------ maestro d'armi
def maestro_armi(c, pz):
    z = quote(c); zv = z['vita']; u = stivali(c, pz, alto_z=.40, mat='stivale'); zi = zv + .24; la = .066
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni', zv - .02, .37, .055, urti=u))
    sottoveste(c, pz, zi, la, .05, 'lino_bruno'); b = busto_stoffa(c, 'busto', 'giubba', zv - .03, zi, la, off=.014, agio=.06, maniche=1.80, piega=.8, lisci=8); pz.append(pesi_corpo(c, b)); t = G_(b)
    uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]
    g = gonna(c, 'gonna', 'gonna_maestro', zv - .01, .52, .15, ultimo=t, apre=(.20, 2 * np.pi - .20), base=-.002, onde=((8, .5, .5), (13, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .52))
    k_ = busto_stoffa(c, 'corazza', 'lamelle', zv - .02, z['collo'] - .10, .125, off=.030, agio=0, maniche=-.6, passi=0, div=0, lisci=16, dens=1.15); k_.v = np.array(k_.v); doppio(k_, .007); k_.fitta = (k_.v, k_.f, k_.uv); pz.append(pesi_corpo(c, k_)); tk = bvh_pezzi(k_, b)
    for q, a0, a1, n in (('falda_l', .75, 2.35, 'l'), ('falda_r', 2 * np.pi - 2.35, 2 * np.pi - .75, 'r'), ('falda_f', -.62, .62, 'f'), ('falda_d', 2.5, 3.78, 'd')):
        p = gonna(c, q, 'falda_lamelle', zv + .01, .74 if n in 'lr' else .80, .10, ultimo=bvh_pezzi(k_, g, b), apre=(a0, a1), base=.004, onde=((1, 0, 0),), amp=0, passi=0, nu=19, nv=13, ku=2, kv=2, orlo=0, dens=1.1); doppio(p, .007); p.doppia = False; pz.append(pesi_gonna(c, p, zv, .4))
    tt = bvh_pezzi(k_, g, b, *[p for p in pz if p.nome.startswith('falda')]); s = cinta(c, tt, 'fascia', 'fascia_maestro', zv + .01, .12, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cintura', 'cintura_maestro', zv + .01, .055, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    for k in 'lr': pz += gambiera(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]))
    N = c.ossa['neck_01'][1]; tr = bvh_pezzi(k_, b); y = N[1]
    for n, P in (('tracolla', [('su', -.125, y), (-40, N[2] - .10), (-14, N[2] - .20), (22, zv + .16), (50, zv + .07)]), ('tracolla_dietro', [('su', -.125, y), (-140, N[2] - .08), (-168, N[2] - .18), (160, zv + .17), (130, zv + .07)])): pz.append(pesi_corpo(c, nastro_su(c, tr, n, 'cinghia', percorso(c, tr, P), .042, n=22, alto=.006)))
    for k in 'lr':
        sg = 1 if k == 'l' else -1; su = bvh_pezzi(b, k_)
        for i, (t0, t1, o0, o1) in enumerate(((.46, .74, .012, .026), (.22, .54, .020, .036), (-.10, .32, .024, .046))): pz.append(lamina(c, k, f'spallaccio{i}_{k}', 'bronzo_spalla', t0, t1, -1.45, 1.45, t, o0, o1, punta=.05))
        pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_maestro', 1.30, 1.92, t, off=.007)); 
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.85), 1.3) for k in 'lr']); lancia(c, pz)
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
    d = gonna(c, 'falda_dietro', 'falda_fabbro', zv - .01, .60, .13, ultimo=t, apre=(1.05, 2 * np.pi - 1.05), base=.004, onde=((6, .5, .5), (10, .5, 1)), amp=.008, urti=uc, nu=97, nv=37, ku=4, kv=4, piega=1.5, massa=.5); pz.append(pesi_gonna(c, d, zv, .60))
    g = gonna(c, 'grembiule', 'grembiule', zv + .02, .47, .10, ultimo=bvh_pezzi(b, d, *[p for p in pz if p.nome.startswith('calzone')]), apre=(-1.18, 1.18), base=.010, onde=((3, .5, .5), (5, .5, 1)), amp=.006, urti=uc + [d.telo.urto(.005)], nu=73, nv=49, ku=4, kv=4, piega=2.5, massa=.6, giu=lambda th: (zv - .45) * (1 - .22 * np.clip(np.abs(th) / 1.18, 0, 1) ** 3)); pz.append(pesi_gonna(c, g, zv, .47))
    tt = bvh_pezzi(b, d, g); s = cinta(c, tt, 'fascia', 'fascia_fabbro', zv + .01, .10, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s, b), 'cintura', 'cintura_fabbro', zv + .035, .050, nu=4); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    N = c.ossa['neck_01'][1]; tb = bvh(liscia(c.v, c.f, 5), c.f); dt = dominante(c); tb2 = bvh_pezzi(Pezzo('c', c.v, [q for q, n in zip(c.f, dt) if n.startswith(('spine', 'neck', 'clavicle', 'pelvis'))], c.v[:, :2], ''), b); zt = zv + .155; y = N[1]
    for n, P in (('cinghia_a', [('su', -.105, y + .005), (-38, N[2] - .085), (-22, N[2] - .15), (2, zt + .06), (24, zt - .015)]), ('cinghia_b', [('su', -.105, y - .005), (-142, N[2] - .06), (-160, N[2] - .13), (180, zt + .06), (152, zt - .015)]), ('cinghia_c', [('su', .105, y - .005), (142, N[2] - .06), (160, N[2] - .13), (-179.9, zt + .06), (-152, zt - .015)]), ('cinghia_d', [('su', .105, y + .005), (40, N[2] - .085), (50, N[2] - .15), (58, zt + .05), (62, zt - .015)])):
        P = percorso(c, tb2, P); C = curva(P, 18); C, _ = vicino(tb2, C)
        for _ in range(2): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
        pz.append(pesi_corpo(c, nastro(n, C, .042, tb2, 'cinghia', alto=.007 + .003 * (n == 'cinghia_c'), nu=4)))
    for k in 'lr': pz += gambiera(c, k, bvh_pezzi(*[p for p in pz if p.nome in ('stivale_gambale_' + k, 'calzone_' + k)]))
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.28, 1.90, c.t, off=.006))
    m = centri(c); dom = dominante(c); mani = [maschera_mano(c, k, 1.80) for k in 'lr']; gamba = np.isin(dom, ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r']); braccia = np.isin(dom, ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'])
    pelle_scoperta(c, pz, [('dorso', 'pelle_fabbro', ~mani[0] & ~mani[1] & ~gamba & (braccia | (m[:, 2] > zt - .05)), 1.15)] + [('mano_' + k, 'mano', q, 1.3) for k, q in zip('lr', mani)]); martello(c, pz)
def martello(c, pz):
    o, ax, n, dm = presa(c, 'r'); f = lambda t: o + ax * t; tt = np.linspace(-.13, .30, 7); pz.append(fissa(tubo('manico', np.array([f(t) for t in tt]), [.017, .0165, .015, .0145, .015, .0155, .015], 'asta', ns=8, dens=.8), 'hand_r')); e = f(.285); X, Y = dm, np.cross(ax, dm)
    pr = [(-.075, .001), (-.075, .024), (-.068, .030), (-.03, .032), (0, .026), (.03, .027), (.06, .022), (.085, .008), (.085, .001)]; G = np.array([[e + X * a + (ax * math.cos(q) + Y * math.sin(q)) * r * (1 / max(abs(math.cos(q)), abs(math.sin(q)))) ** .75 for q in np.linspace(0, 2 * np.pi, 13)] for a, r in pr]); p = griglia('testa_martello', G, 'ferro', dens=1.1, angolo=40); orienta(p, p.v - e); pz.append(fissa(p, 'hand_r')); c.martello = (e, X)
    o, ax, n, dm = presa(c, 'l'); X, Y = dm, np.cross(ax, dm)
    for i, s in enumerate((-1, 1)): L = np.linspace(-.20, .34, 12); w = np.interp(L, [-.20, .12, .18, .24, .30, .34], [.013, .010, 0, -.012, -.012, -.004]) * s; pz.append(fissa(tubo(f'tenaglia{i}', np.array([o + ax * l + Y * q for l, q in zip(L, w)]), interp(L, [-.2, .1, .2, .34], [.006, .0065, .009, .006]), 'ferro', ns=6, dens=.6), 'hand_l'))
    c.tenaglia = (o + ax * .36, ax)
ABITI = dict(fabbro=fabbro, mercante_generale=mercante_generale, custode=custode, maestro_armi=maestro_armi, mercante_stoffe=mercante_stoffe)
