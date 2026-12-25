"""Gli abiti e gli attrezzi di chi vive di un mestiere: pescatore, minatore, gioielliere, allevatrice. Tutto disegnato da noi."""
import math
import numpy as np
from geo import *
from vesti import *
from stoffa import Telo
from sartoria import *
from sartoria import G_, U_, pesi_corpo
from sartoria_nuovi import giro, tornito, sfera, mantellina, sopra, al_petto

def calzoni_(c, pz, u, zv, giu, gonf, mat='calzoni_panno'):
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, mat, zv - .02, giu, gonf, urti=u))
    return [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]
def rimbocchi(c, pz, b, a, mat, mat2):
    """Le maniche arrotolate sopra il gomito: due giri di stoffa."""
    for k in 'lr':
        for i, t0 in enumerate((a - .06, a + .01)): pz.append(fascia_braccio(c, k, f'rimbocco{i}_{k}', mat2 if i else mat, t0, bvh_pezzi(tronco(c, b, True)), largo=.040, alto=.010 - .003 * i))
def mani_e_collo(c, pz, zi, da, altro=()): pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, da), 1.3) for k in 'lr'] + list(altro))
def cinta_cuoio(c, pz, t, z, largo=.052):
    s = cinta(c, t, 'cintura', 'cintura_fabbro', z, largo, nu=4); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); fi = percorso(c, bvh_pezzi(s), [(0, z)])[0]; a = np.array([fi + V(x * .027, -.008, y * .025) for x, y in ((-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1))]); pz.append(fissa(tubo('fibbia', a, .0045, 'bronzo', ns=6, chiuso=True, dens=1.3), 'pelvis')); return s

# ------------------------------------------------------------------ pescatore
def pescatore(c, pz):
    """Mantella di paglia da pioggia, calzoni arrotolati al ginocchio, la canna lunga nella destra e due pesci infilati nello spago."""
    z = quote(c); zv = z['vita']; zi = zv + .20; la = .088; u = stivali(c, pz, mat='scarpa_panno', alto_z=.165, largo=.005, suola=.014); uc = calzoni_(c, pz, u, zv, .44, .050); sottoveste(c, pz, zi, la, .046)
    b = busto_stoffa(c, 'busto', 'veste_paese', zv - .03, zi, la, off=.017, agio=.015, maniche=.86, piega=.8, lisci=16, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_paese', zv - .01, .62, .10, ultimo=bvh_pezzi(bt), apre=(.10, 2 * np.pi - .10), base=-.002, onde=((7, .5, .5), (12, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .60)); rimbocchi(c, pz, b, .86, 'veste_paese', 'bavero_paese')
    for k in 'lr':      # l'orlo dei calzoni arrotolato sotto il ginocchio
        q = [p for p in pz if p.nome == 'calzone_' + k][0]; z0 = q.v[:, 2].min(); v = q.v[q.v[:, 2] < z0 + .03]; o = v.mean(0); th = np.linspace(0, 2 * np.pi, 17)[:-1]; R = np.array([max(((v - o)[:, :2] @ np.array([math.cos(a), math.sin(a)])).max(), .05) for a in th]); R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
        for i in range(2): pz.append(pesi_corpo(c, tubo(f'orlo{i}_{k}', np.stack([o[0] + np.cos(th) * (R + .001), o[1] + np.sin(th) * (R + .001), np.full(16, z0 + .010 + .022 * i) + .003 * np.sin(th * 2 + i)], 1), .0135 - .002 * i, 'calzoni_panno', ns=7, chiuso=True, dens=.8), ('calf_' + k, 'thigh_' + k)))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_paese', .044, zv); s = cinta(c, bvh_pezzi(bt, g, *[p for p in pz if p.nome.startswith('bavero')]), 'fascia', 'fascia_fabbro', zv, .085, nu=6, grinze=.003); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); cappio(c, pz, bvh_pezzi(bt, g, s), .35, zv - .03, 'capo_a', 'fascia_fabbro', .050, .24, osso='gonna_l')
    mantellina(c, pz, b, 'mantella_paglia', 'corda', .40, .035, 'asta'); m = centri(c); dom = dominante(c); sch = [('gamba_' + k, 'pelle', np.isin(dom, ['calf_' + k, 'foot_' + k, 'thigh_' + k]) & (m[:, 2] > .12) & (m[:, 2] < .56), .7) for k in 'lr']; mani_e_collo(c, pz, zi, 1.0, sch); nassa(c, pz, bvh_pezzi(bt, g, s), zv); canna(c, pz); pesci(c, pz)
def canna(c, pz):
    """Canna di bambù piantata a terra e inclinata in fuori; il filo scende dalla punta e torna avvolto al manico, con il sughero rosso."""
    o, ax, n, dm = presa(c, 'r'); ax = ax if ax[2] > 0 else -ax; giu = -(o[2] - .012) / ax[2]; L = 2.62; q = np.linspace(0, 1, 15); piega = lambda v: V(-1, .15, -.10) * .16 * max(0, v - .45) ** 2; P = np.array([o + ax * (giu + L * v) + piega(v) for v in q]); su = lambda p: pz.append(fissa(p, 'hand_r')); su(tubo('canna', P, np.interp(q, [0, .02, .5, 1], [.013, .0155, .0115, .0035]), 'canna', ns=8, tappi=True, dens=.62))
    a = np.linspace(0, 2 * np.pi * 5, 40); X = norm(np.cross(ax, V(0, 1, 0))); Y = np.cross(ax, X); b = o + ax * .16; su(tubo('filo_avvolto', np.array([b + ax * (.05 * i / 40) + (X * math.cos(w) + Y * math.sin(w)) * .0165 for i, w in enumerate(a)]), .0032, 'lino', ns=4, dens=.5))
    c1, c0 = P[-1], b + ax * .05 + V(-.02, 0, 0); f = np.array([c0 * (1 - w) + c1 * w + V(-.075, -.05, 0) * math.sin(w * np.pi) for w in np.linspace(0, 1, 13)]); su(tubo('lenza', f, .0016, 'lino', ns=3, dens=.3)); s = f[5]; T = norm(f[6] - f[4]); su(tornito('sughero', s, T, [(-.034, .002), (-.024, .012), (0, .0175), (.004, .0175), (.026, .008), (.044, .002)], 'corallo', 9, dens=1.1))
def pesci(c, pz):
    """Due pesci d'argento appesi allo spago che passa nel pugno."""
    o, ax, n, dm = presa(c, 'l'); su = lambda p: pz.append(fissa(p, 'hand_l')); G = V(0, 0, 1); rs = np.random.RandomState(5); q0 = o - G * .035
    for i, (x, y, L, giu, gi) in enumerate(((.030, -.030, .30, .055, .5), (-.022, .022, .25, .120, -.35))):
        t = q0 + V(x, y, -giu); lato = V(math.cos(gi), math.sin(gi), 0); A = norm(V(.05 * (1 - 2 * i), .03, -1)); u = np.array([0, .03, .10, .22, .40, .60, .78, .88, .90]); w = np.array([.003, .016, .030, .041, .046, .036, .019, .012, .010]) * L / .28; P = np.array([t + A * L * k + lato * .006 * math.sin(k * 5) for k in u]); su(tubo(f'pesce{i}', P, w, 'pesce', ns=10, schiaccia=.46, su=lato, dens=1.3, angolo=90)); e = P[-1]
        g = np.array([[e + A * (h * (1 - .30 * (1 - abs(s))) if h else 0) + lato * s * (.011 + 1.15 * h) + np.cross(A, lato) * .003 * math.sin(s * 4) for s in np.linspace(-1, 1, 7)] for h in (0, .022, .046)]); su(griglia(f'coda_pesce{i}', g, 'pesce', doppia=True, angolo=180, dens=1.))
        for s, k0, k1, al in ((1, .30, .62, .022), (-1, .45, .66, .016)): g = np.array([[t + A * L * (k + h * .05) + lato * s * (np.interp(k, u, w) * .92 + al * h * math.sin(np.pi * (.15 + .8 * j / 5))) for j, k in enumerate(np.linspace(k0, k1, 6))] for h in (0, 1)]); su(griglia(f'pinna{i}{s}', g, 'pesce', doppia=True, angolo=180, dens=1.))
        su(tubo(f'spago{i}', np.array([o + n * -.012, o - G * .03 + V(x, y, 0) * .5, t + A * .012, t + A * .030 + lato * .020]), .0030, 'corda', ns=5, dens=.7))
def nassa(c, pz, t, zv):
    """Il cestino di vimini del pescato, con il coperchio, sul fianco sinistro dietro."""
    a = 1.95; d = V(math.sin(a), -math.cos(a), 0); u = V(math.cos(a), math.sin(a), 0); C0 = c.centro(zv - .05); r = max(raggio(t, (*C0, h), d, ultimo=True) or .16 for h in (zv - .02, zv - .12, zv - .20)); o = V(*C0, zv - .015) + d * (r + .058); w = {'pelvis': .8, 'gonna_l': .2}; th = np.linspace(0, 2 * np.pi, 19); an = lambda h, k: [o - V(0, 0, h) + u * math.copysign(abs(math.cos(q)) ** .7, math.cos(q)) * .092 * k + d * math.copysign(abs(math.sin(q)) ** .8, math.sin(q)) * .058 * k for q in th]
    p = griglia('nassa', np.array([an(.205, .02), an(.205, .84), an(.17, 1.02), (an(.08, 1.08)), an(.01, .90)]), 'vimini', angolo=60, dens=.8); orienta(p, p.v - (o - V(0, 0, .1))); pz.append(mescola(p, w)); p = griglia('nassa_coperchio', np.array([an(.012, .90), an(.010, .99), an(-.004, .98), an(-.020, .62), an(-.026, .02)]), 'vimini', angolo=60, dens=.8); orienta(p, p.v - (o - V(0, 0, .04))); pz.append(mescola(p, w)); q = o + d * .057 - V(0, 0, .012); pz.append(mescola(tubo('nassa_laccio', np.array([q + V(0, 0, .012), q + d * .004 - V(0, 0, .02), q + d * .006 - V(0, 0, .055)]), .0065, 'cinghia', ns=6, dens=.8), w))

# ------------------------------------------------------------------ minatore
def minatore(c, pz):
    """Casacca ruggine con le maniche rimboccate, spallaccio di cuoio, stivali alti; il piccone sulla spalla e la gerla del minerale."""
    z = quote(c); zv = z['vita']; zi = zv + .19; la = .090; u = stivali(c, pz, alto_z=.36); uc = calzoni_(c, pz, u, zv, .33, .062, 'calzoni'); sottoveste(c, pz, zi, la, .046)
    b = busto_stoffa(c, 'busto', 'veste_paese', zv - .03, zi, la, off=.018, agio=.02, maniche=.86, piega=.8, lisci=16, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_paese', zv - .01, .54, .11, ultimo=bvh_pezzi(bt), apre=(.12, 2 * np.pi - .12), base=-.002, onde=((7, .5, .5), (12, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .54)); rimbocchi(c, pz, b, .86, 'veste_paese', 'bavero_paese'); baveri(c, pz, base_collo(c, .024), zi, la, 'bavero_paese', .046, zv)
    g2 = gonna(c, 'grembiule', 'grembiule', zv + .01, .60, .06, ultimo=bvh_pezzi(bt, g), apre=(-.80, .80), base=.008, onde=((3, .5, .5), (5, .5, 1)), amp=.006, urti=uc + [g.telo.urto(.005)], nu=61, nv=37, ku=4, kv=4, piega=2.5, massa=.6, giu=lambda th: (zv - .60) * (1 - .22 * np.clip(np.abs(th) / .8, 0, 1) ** 3)); pz.append(pesi_gonna(c, g2, zv, .58))
    s = cinta_cuoio(c, pz, bvh_pezzi(bt, g, g2), zv + .005, .066); borsa(c, pz, bvh_pezzi(g, g2, s), 1.15, zv - .015)
    for k in 'lr': pz.append(bracciale(c, k, 'bracciale_' + k, 'bracciale_fabbro', 1.40, 1.90, c.t, off=.006))
    mani_e_collo(c, pz, zi, 1.0); t = bvh_pezzi(bt, *[p for p in pz if p.nome.startswith('bavero')]); spallaccio(c, pz, b); gerla(c, pz, t, zv); piccone(c, pz)
def spallaccio(c, pz, b):
    """Un cuscino di cuoio sulla spalla destra, dove poggia il manico."""
    A, E = c.ossa['upperarm_r'][1], c.ossa['lowerarm_r'][1]; N = c.ossa['neck_01'][1]; t = G_(b); nu, nv = 11, 11; G = np.zeros((nv, nu, 3))
    for j, y in enumerate(np.linspace(-1, 1, nv)):
        for i, x in enumerate(np.linspace(-1, 1, nu)):
            a = V(*(N + (A - N) * (.78 + .42 * x))[:2], 2.2) + V(0, y * .082 * (1 - .12 * x * x) + .004, 0); h = t.ray_cast(Vector(a), Vector((0, 0, -1)), 2.); q = np.array(h[0]) if h[0] is not None else a * V(1, 1, 0) + V(0, 0, A[2]); G[j, i] = q + V(0, 0, .009)
    for _ in range(3): G[1:-1, 1:-1] = (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) / 4
    p = griglia('spallaccio', G, 'borsa_patta', dens=1.2, angolo=80); orienta(p, np.repeat(V(-.2, 0, 1)[None], len(p.v), 0)); doppio(p, .007); pz.append(pesi_corpo(c, p, ('clavicle', 'spine', 'upperarm')))
def gerla(c, pz, t, zv):
    """La gerla di vimini piena di minerale: pietre con le vene di rame e una scheggia viola che fa luce, dietro la testa: da davanti sembrava un puntino sulla spalla."""
    su = lambda p: pz.append(fissa(p, 'spine_03')); N = c.ossa['neck_01'][1]; z0, z1 = zv - .02, N[2] - .10; C = c.centro((z0 + z1) / 2); o = V(C[0], C[1], 0); r = max(raggio(t, (*C, z), V(0, 1, 0), ultimo=True, maxd=.35) or .12 for z in np.linspace(z0 + .05, z1, 6)); y0 = r + .012; hw, pr = .175, .215; th = np.linspace(0, 2 * np.pi, 25); G = []
    for h, k in ((0, .02), (0, .66), (.03, .72), (.35, .88), (.75, 1.0), (.95, 1.05), (.97, 1.11), (1.0, 1.11), (1.0, 1.0), (.90, .94)): x, y = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** .55 * hw * k, np.sign(np.sin(th)) * np.abs(np.sin(th)) ** .55 * pr / 2 * k; G.append(np.stack([x, y0 + pr / 2 + y, np.full(25, z0 + (z1 - z0) * h)], -1) + o)
    p = griglia('gerla', np.array(G), 'vimini', dens=.8, angolo=60); q = p.v - (o + V(0, y0 + pr / 2, (z0 + z1) / 2)); orienta(p, q); su(p); rs = np.random.RandomState(9)
    for i, (x, y, h, R) in enumerate(((-.095, .03, -.005, .062), (.005, -.03, .010, .070), (.10, .02, -.002, .060), (-.045, .06, .020, .055), (.055, .06, .022, .052), (.015, .02, .055, .050), (-.10, -.05, .0, .045), (.105, -.055, .002, .045))):
        c0 = o + V(x, y0 + pr / 2 + y, z1 + h); a = np.linspace(0, 2 * np.pi, 8); K = rs.uniform(.80, 1.18, (4, 7)); K = np.c_[K, K[:, :1]]; g = np.array([[c0 + V(math.cos(q) * R * w * K[j, m], math.sin(q) * R * w * K[j, m], R * e) for m, q in enumerate(a)] for j, (w, e) in enumerate(((.55, -.7), (1., -.15), (.85, .5), (.30, .86)))]); g = np.concatenate([g, np.repeat(g[-1:].mean(1, keepdims=True), 8, 1)]); p = griglia(f'pietra{i}', g, 'rame' if i % 2 else 'pietra', dens=1., angolo=25); orienta(p, p.v - c0); su(p)
    for i, (x, y, l, dx) in enumerate(((-.030, .060, .095, -.10), (.004, .068, .080, .20), (-.058, .055, .066, -.40))): q = o + V(x, y0 + pr / 2 + y, z1 + .035); d = norm(V(dx, .10, 1)); su(tubo(f'scheggia{i}', np.array([q, q + d * l * .25, q + d * l * .75, q + d * l]), [.012, .018 * l / .11, .014 * l / .11, .001], 'cristallo', ns=6, dens=1.4, angolo=20))
    for s in (-1, 1): P = percorso(c, t, [(s * 150, N[2] - .10), ('su', s * .100, N[1] + .035), (s * 32, N[2] - .085), (s * 45, N[2] - .17), (s * 68, zv + .17), (s * 100, zv + .12), (s * 140, zv + .10)]); pz.append(pesi_corpo(c, nastro_su(c, t, f'spallaccio_gerla{s}', 'cinghia', P, .040, n=24, alto=.007), None))
def piccone(c, pz):
    """Manico di frassino poggiato sulla spalla, ferro lungo a due punte: una aguzza, una a paletta."""
    o, ax, n, dm = presa(c, 'r'); ax = ax if ax[2] > 0 else -ax; f = lambda t: o + ax * t; su = lambda p: pz.append(fissa(p, 'hand_r')); E = .70; tt = np.linspace(-.12, E + .035, 8); su(tubo('manico', np.array([f(t) for t in tt]), [.0175, .0165, .0155, .0155, .0160, .0170, .0195, .0190], 'asta_legno', ns=8, dens=.8, tappi=True)); X = norm(V(1, 0, 0) - ax * ax[0]); Y = np.cross(ax, X); e = f(E); q = np.linspace(-1, 1, 15); arco = lambda u: e + X * u * .31 - ax * .105 * u * u + ax * .012
    w = np.interp(q, [-1, -.85, -.3, -.10, .10, .3, .8, 1], [.002, .008, .018, .029, .029, .018, .015, .024]); sp = np.interp(q, [-1, -.85, -.3, -.10, .10, .3, .8, 1], [.002, .008, .016, .026, .026, .015, .008, .003]); G = []
    for u, a, b in zip(q, w, sp): T = norm(X * .31 - ax * .21 * u); B = np.cross(T, Y); G.append([arco(u) + B * a * x + Y * b * y for x, y in ((-1, -.5), (-1, .5), (-.4, 1), (.4, 1), (1, .5), (1, -.5), (.4, -1), (-.4, -1), (-1, -.5))])
    p = griglia('ferro_piccone', np.array(G), 'ferro', dens=1.1, angolo=40); orienta(p, p.v - np.repeat(np.array([arco(u) for u in q]), 9, 0)); su(p); su(tornito('ghiera', e, ax, [(-.052, .0205), (-.050, .0235), (-.036, .0235), (-.034, .0205)], 'bronzo_scuro', 9, dens=1.2)); c.piccone = (o, ax)

# ------------------------------------------------------------------ gioielliere
def gioielliere(c, pz):
    """Veste avorio, soprabito verde smeraldo con il bordo d'oro, il banchetto delle gemme appeso al collo, una pietra tra le dita."""
    z = quote(c); zv = z['vita']; zi = zv + .17; la = .090; u = stivali(c, pz, mat='scarpa_panno', alto_z=.26, su_punta=.016, largo=.006, suola=.016); sottoveste(c, pz, zi, la, .050, 'seta_chiara')
    b = busto_stoffa(c, 'busto', 'veste_custode', zv - .03, zi, .068, off=.018, agio=.02, maniche=.32, piega=.9, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_custode', zv - .01, .16, .14, ultimo=t, base=-.004, onde=71, amp=.018, urti=u); pz.append(pesi_gonna(c, g, zv, .16))
    b2 = busto_stoffa(c, 'giacca', 'sopragonna_mercante', zv - .03, zv - .15, .150, off=.034, agio=.012, maniche=.30, piega=.8, lisci=22, colma=60, div=1, urti=[U_(b)], apre=.085); pz.append(pesi_corpo(c, b2)); t2 = G_(b2)
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_custode_manica', .26, [(0, .080), (.35, .070), (.70, .074), (.90, .056), (1, .042)], su=t2, urti=[U_(b2), g.telo.urto()], oltre=-.05, passi=55, righe=True))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_custode', .28, bvh_pezzi(tronco(c, b2, True), *[p for p in pz if p.nome == 'manica_' + k])))
    polsini(c, pz, 'bavero_custode', .27); g2 = gonna(c, 'sopragonna', 'sopragonna_mercante', zv + .005, .42, .16, ultimo=bvh_pezzi(tronco(c, b2), g), apre=(.40, 2 * np.pi - .40), base=.004, onde=37, amp=.016, urti=[g.telo.urto(.006)], nu=121, nv=61, ku=3, kv=6); pz.append(pesi_gonna(c, g2, zv, .42))
    baveri(c, pz, base_collo(c, .034), zi, la, 'bavero_custode', .058, zv); s = cinta(c, bvh_pezzi(b, tronco(c, b2), g, g2, *[p for p in pz if p.nome.startswith('bavero')]), 'fascia', 'fascia_custode', zv, .092, nu=6, grinze=.0025); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); cappio(c, pz, bvh_pezzi(b, g, g2, s), -.55, zv - .04, 'capo_a', 'fascia_custode', .055, .40)
    mani_e_collo(c, pz, zi, 1.75); banchetto(c, pz, bvh_pezzi(b, tronco(c, b2), g, g2, s, *[p for p in pz if p.nome.startswith('bavero')]), zv); gemma(c, pz)
def taglio(nome, o, A, R, mat='gemma', ns=8):
    """Una pietra tagliata: tavola, corona, cintura e punta."""
    return tornito(nome, o, A, [(-.85 * R, .0005), (-.05 * R, R * .98), (.08 * R, R), (.42 * R, R * .62), (.44 * R, .0005)], mat, ns, dens=1.5, angolo=15)
def banchetto(c, pz, t, zv):
    """Una cassetta bassa foderata di velluto, tenuta al collo da due cinghie: file di gemme, anelli e una collana."""
    C = c.centro(zv + .06); y0 = C[1] - (raggio(t, (*C, zv + .05), V(0, -1, 0), ultimo=True, maxd=.5) or .16) - .008; X, Y, Z = V(1, 0, 0), norm(V(0, -1, -.34)), norm(V(0, -.34, 1)); o = V(C[0], y0, zv + .085); su = lambda p: pz.append(mescola(p, {'spine_01': .5, 'spine_02': .5} if 'spine_01' in c.ossa else {'pelvis': 1.})); hw, pr, h = .205, .225, .050; c.banco = (o, X, Y, Z, hw, pr, h); f = lambda x, y, z: o + X * x + Y * y + Z * z
    G = [[f(x * (hw - i), pr / 2 + y * (pr / 2 - i), q) for x, y in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1))] for i, q in ((.10, 0), (0, 0), (0, h), (.012, h), (.012, h - .020))]; p = griglia('cassetta', np.array(G), 'asta_legno', angolo=30, dens=.9); cen = f(0, pr / 2, h * .4); nn = p.v - cen; orienta(p, nn * V(1, 1, 1.6)); su(p)
    p = griglia('velluto', np.array([[f(x, y, h - .016) for x in np.linspace(-hw + .010, hw - .010, 5)] for y in np.linspace(pr - .010, .010, 3)]), 'velluto', dens=1.5); orienta(p, np.repeat(Z[None], len(p.v), 0)); su(p); a = np.array([f(x * (hw + .002), pr / 2 + y * (pr / 2 + .002), h + .001) for x, y in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]); q = np.concatenate([a, a[:1]]); su(tubo('cassetta_filo', np.concatenate([np.linspace(q[i], q[i + 1], 3)[:-1] for i in range(8)]), .0045, 'bronzo', ns=5, chiuso=True, dens=.8)); L = {}
    for i, (x, y, k, R) in enumerate(((-3, 0, 'rossa', .021), (-2, 0, 'verde', .018), (-1, 0, 'blu', .021), (0, 0, 'ambra', .018), (-3, 1, 'ambra', .018), (-2, 1, 'blu', .018), (-1, 1, 'rossa', .018), (-3, 2, 'verde', .022), (-2, 2, 'rossa', .017), (-1, 2, 'ambra', .020), (0, 2, 'blu', .023), (0, 1, 'verde', .018))): L.setdefault(k, []).append(taglio('g', f(x * .054 + .012, .055 + y * .055, h - .005), Z, R))
    for k, l in L.items(): su(unisci('gemma_' + k, l))
    for i, (x, y) in enumerate(((.075, .045), (.075, .085))): su(tubo(f'anello{i}', giro(f(x, y, h + .003), X, norm(Y * .5 + Z), .0125, 12), .0026, 'oro_fine', ns=5, chiuso=True, dens=1.4))
    P = np.array([f(.140 + math.cos(w) * .042, .120 + math.sin(w) * .070, h - .010 + .003 * math.sin(w * 8)) for w in np.linspace(0, 2 * np.pi, 33)[:-1]]); su(tubo('collana', P, .0045 * (1 + .35 * np.sin(np.arange(32) * np.pi)) + .0015 * (np.arange(32) % 2), 'oro_fine', ns=5, chiuso=True, dens=1.2)); su(taglio('gemma_rossa_collana', f(.140, .205, h - .004), Z, .014))
    N = c.ossa['neck_01'][1]
    for s in (-1, 1): P = percorso(c, t, [(s * 172, N[2] - .055), (s * 148, N[2] - .035), ('su', s * .095, N[1] + .010), (s * 34, N[2] - .10), (s * 32, N[2] - .17)]); e = f(s * (hw - .02), .02, h); Q = np.vstack([P, [P[-1] * .5 + e * .5 + V(0, -.016, 0), e]]); Q = curva(Q, 30); q_, n_ = vicino(t, Q); h_ = ((Q - q_) * n_).sum(1); Q = np.where((h_ < .012)[:, None], q_ + n_ * .012, Q); Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4; pz.append(pesi_corpo(c, tubo(f'cinghia_banco{s}', Q, .0135, 'cinghia', ns=8, schiaccia=.30, su=V(1, 0, 0), dens=.9), ('spine', 'clavicle', 'neck'))); su(tornito(f'borchia_banco{s}', e + Z * -.010 - Y * .004, X * s, [(.018, .010), (.024, .012), (.028, .001)], 'bronzo', 8, dens=1.2))
def gemma(c, pz):
    """La pietra tra pollice e indice, tenuta verso la luce."""
    P0 = c.ossa; q = (P0['index_03_r'][1] + P0['thumb_03_r'][1]) / 2; d = norm(P0['index_03_r'][1] - P0['index_02_r'][1]) + norm(P0['thumb_03_r'][1] - P0['thumb_02_r'][1]); o = q + norm(d) * .034; pz.append(fissa(taglio('gemma_blu_mano', o, norm(V(.25, -.55, .8)), .026, ns=9), 'hand_r')); c.gemma = o

# ------------------------------------------------------------------ allevatrice
def allevatrice(c, pz):
    """Mantella di piume brune e chiare, gonna di terracotta, guanto lungo da falconiere, e l'uovo grande tenuto con le due braccia nello scialle."""
    z = quote(c); zv = z['vita'] + .03; zi = zv + .14; la = .090; u = stivali(c, pz, alto_z=.30, largo=.005); sottoveste(c, pz, zi, la, .046)
    b = busto_stoffa(c, 'busto', 'veste_paese', zv - .03, zi, la, off=.016, agio=.015, maniche=.34, piega=.6, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b); t = G_(b)
    g = gonna(c, 'gonna', 'gonna_donna', zv - .01, .20, .16, stira=14, ultimo=bvh_pezzi(bt), base=-.003, onde=17, amp=.028, urti=u, piega=.9); pz.append(pesi_gonna(c, g, zv, .20))
    g2 = gonna(c, 'falda', 'veste_paese', zv + .005, .62, .12, ultimo=bvh_pezzi(bt, g), apre=(.55, 2 * np.pi - .55), base=.004, onde=23, amp=.013, urti=[g.telo.urto(.006)], nu=121, nv=49, ku=3, kv=6, piega=.8); pz.append(pesi_gonna(c, g2, zv, .62))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_paese', .28, [(0, .062), (.4, .058), (.72, .062), (.90, .052), (1, .040)], su=t, urti=[g.telo.urto()], oltre=-.05, passi=50))
    polsini(c, pz, 'bavero_paese', .27); baveri(c, pz, base_collo(c, .020), zi, la, 'bavero_paese', .042, zv, alto=.006); s = cinta(c, bvh_pezzi(bt, g, g2), 'fascia', 'fascia_custode', zv + .005, .085, nu=6, grinze=.0015); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); borsa(c, pz, bvh_pezzi(g, g2, s), 1.30, zv - .02)
    mantellina(c, pz, b, 'mantella_piume', 'bavero_paese', .30, .0, 'bronzo'); pz.append(bracciale(c, 'l', 'guanto', 'borsa', 1.30, 1.98, bvh_pezzi(*[p for p in pz if p.nome in ('manica_l', 'polsino_l')]), off=.012, cap=.074, fine=.052)); mani_e_collo(c, pz, zi, 1.40); uovo(c, pz)
def uovo(c, pz):
    """L'uovo maculato, grande come un cocomero piccolo, con la fascia di tela che lo regge."""
    a, b = presa(c, 'l'), presa(c, 'r'); N = c.ossa['neck_01'][1]; o = c.uovo_ = V(0, -.262, 1.115) if not hasattr(c, 'uovo_') else c.uovo_; A = norm(V(.16, -.10, 1)); q = -np.cos(np.linspace(0, np.pi, 17)); R = .098; r = np.sqrt(np.clip(1 - q ** 2, 0, 1)) * R * (1 - .16 * q); r[0] = r[-1] = .0005; p = tubo('uovo', np.array([o + A * h * .128 for h in q]), r, 'uovo', ns=18, dens=1.6, angolo=180); pz.append(fissa(p, 'hand_l'))      # sta nella mano: così si può alzare contro luce
ABITI = {n: al_petto(f) for n, f in dict(pescatore=pescatore, minatore=minatore, gioielliere=gioielliere, allevatrice=allevatrice).items()}
