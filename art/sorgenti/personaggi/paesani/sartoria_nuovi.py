"""Gli abiti e gli oggetti di chi serve alle missioni: capitano, maestro delle Vie, saggio, stalliere. Tutto disegnato da noi."""
import math
import numpy as np
from geo import *
from vesti import *
from stoffa import Telo
from sartoria import *
from sartoria import guardia, G_, U_, pesi_corpo
def giro(o, X, Y, r, n=24, a0=0.): a = np.linspace(a0, a0 + 2 * np.pi, n + 1)[:-1]; return np.array([o + (X * math.cos(q) + Y * math.sin(q)) * r for q in a])
def tornito(nome, o, A, pr, mat, ns=10, **k):
    """Pezzo tondo attorno all'asse A: pr = [(quota, raggio)]."""
    return tubo(nome, np.array([np.asarray(o) + np.asarray(A) * h for h, _ in pr]), [r for _, r in pr], mat, ns=ns, **k)
def sfera(nome, o, r, mat, ns=8, **k): return tornito(nome, o, V(0, 0, 1), [(-r, .0005), (-r * .8, r * .6), (-r * .31, r * .95), (r * .31, r * .95), (r * .8, r * .6), (r, .0005)], mat, ns, **k)

# ------------------------------------------------------------------ capitano
def capitano(c, pz):
    """Lamelle brunite e spallacci di bronzo su stoffa blu notte, mantello rosso, spadone nel fodero piantato davanti a sé."""
    guardia(c, pz, spadone); mantello(c, pz)
def spadone(c, pz):
    """Le due mani stanno sul pomo: la punta del fodero tocca terra davanti ai piedi."""
    M = c.ossa['middle_01_r'][1]; H = c.ossa['hand_r'][1]; o = (M * .62 + H * .38) - V(0, 0, .036); cima = o[2]; punta = V(o[0] * .3, o[1] - .035, .004); giu = norm(punta - o); L = np.linalg.norm(punta - o); lato = norm(np.cross(giu, V(0, 1, 0))); f = lambda h: o + giu * h
    su = lambda p: pz.append(fissa(p, 'hand_r')); g = .255      # quota della guardia
    su(tubo('spadone_pomo', np.array([f(h) for h in (-.004, .0, .010, .024, .036, .042)]), [.001, .020, .030, .031, .021, .013], 'bronzo', ns=12, schiaccia=.72, su=lato, dens=1.3)); su(tubo('spadone_elsa', np.array([f(h) for h in (.038, .06, .13, .20, g)]), [.0135, .0155, .0165, .0155, .0140], 'cinghia', ns=9, schiaccia=.8, su=lato, dens=1.2))
    for i, h in enumerate((.095, .165)): su(tubo(f'spadone_anello{i}', np.array([f(h + q) for q in (-.005, -.003, .003, .005)]), [.0150, .0190, .0190, .0150], 'bronzo', ns=9, schiaccia=.8, su=lato, dens=1.1))
    x = np.linspace(-1, 1, 11); P = np.array([f(g + .012 + .030 * abs(q) ** 2.2) + lato * q * .125 for q in x]); su(tubo('spadone_guardia', P, np.interp(np.abs(x), [0, .15, .8, .93, 1], [.0155, .0110, .0090, .0135, .004]), 'bronzo', ns=8, su=giu, dens=1.3)); su(tubo('spadone_scudo', np.array([f(g + h) for h in (-.012, -.006, .010, .030, .048)]), [.014, .026, .031, .027, .020], 'bronzo_scuro', ns=10, schiaccia=.62, su=lato, dens=1.2))
    pr = [(.030, .0275), (.035, .0290), (.30, .0275), (.55, .0245), (L - g - .06, .0195), (L - g - .02, .010)]; su(tubo('spadone_fodero', np.array([f(g + h) for h, _ in pr]), [r for _, r in pr], 'fodero_blu', ns=10, schiaccia=.42, su=lato, dens=1.))
    for i, (h, r, l) in enumerate(((.034, .0305, .060), (.21, .0296, .024), (.40, .0280, .024))): su(tubo(f'spadone_fascetta{i}', np.array([f(g + h + q) for q in (0, 0, l, l)]), [r - .004, r, r, r - .004], 'bronzo_scuro', ns=10, schiaccia=.46, su=lato, dens=1.1))
    pr = [(L - g - .16, .0215), (L - g - .155, .0245), (L - g - .06, .0220), (L - g - .012, .012), (L - g, .001)]; su(tubo('spadone_puntale', np.array([f(g + h) for h, _ in pr]), [r for _, r in pr], 'bronzo', ns=10, schiaccia=.46, su=lato, dens=1.2)); q = f(g + .052) + lato * .030; P = np.array([q, q + V(.012, -.012, -.05), q + V(.016, -.014, -.15), q + V(.014, -.010, -.25)]); su(tubo('spadone_nappa', P, [.004, .007, .013, .015], 'nappa', ns=8, alfa=True, doppia=True, dens=1.))
def intere(p, minimo=.06):
    """Via i ritagli staccati: restano solo i pezzi grandi."""
    su = list(range(len(p.v))); K = {}; dove = [K.setdefault(tuple(np.round(q, 5)), i) for i, q in enumerate(p.v)]
    def cima(i):
        while su[i] != i: su[i] = su[su[i]]; i = su[i]
        return i
    for q in p.f:
        for k in q[1:]: su[cima(dove[k])] = cima(dove[q[0]])
    c_ = [cima(dove[q[0]]) for q in p.f]; n = {k: c_.count(k) for k in set(c_)}; p.f = [q for q, k in zip(p.f, c_) if n[k] > minimo * len(p.f)]; return p
def fuori_guscio(t, v, d): C, N = vicino(t, v); h = ((v - C) * N).sum(1); return np.where((h < d)[:, None], C + N * d, v)
def sopra(t, v, d, D=V(0, .80, .60)):
    """Porta sopra l'armatura, visti da dietro e dall'alto, i punti finiti sotto."""
    v = v.copy(); D = norm(D)
    for i, q in enumerate(v):
        h = t.ray_cast(Vector(q + D * .30), Vector(-D), .30 + d)
        if h[0] is not None: v[i] = np.array(h[0]) + D * d
    return v
def guscio(c, pezzi, z0, z1, nz=70, na=96, fuori_=.004):
    """Una superficie sola e liscia attorno a corazza, falde e cinture: contro questa la stoffa cade senza infilarsi tra le lamelle."""
    t = bvh_pezzi(*pezzi); Z = np.linspace(z0, z1, nz); th = np.linspace(0, 2 * np.pi, na + 1)[:-1]; N = c.ossa['neck_01'][1]; R = np.array([[raggio(t, V(*c.centro(min(max(z, .9), N[2] - .1)), z), V(math.sin(a), -math.cos(a), 0), ultimo=True, maxd=.6) or 0 for a in th] for z in Z])
    for _ in range(12): R = np.where(R > .05, R, np.maximum(np.maximum(np.roll(R, 1, 0), np.roll(R, -1, 0)), np.maximum(np.roll(R, 1, 1), np.roll(R, -1, 1))))
    for _ in range(2): R = np.maximum.reduce([R, np.roll(R, 1, 1), np.roll(R, -1, 1), np.vstack([R[1:], R[-1:]]), np.vstack([R[:1], R[:-1]])])
    for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    v = np.array([[V(*c.centro(min(max(z, .9), N[2] - .1)), z) + V(math.sin(a), -math.cos(a), 0) * (R[j, i] + fuori_) for i, a in enumerate(th)] for j, z in enumerate(Z)]).reshape(-1, 3); F = [(j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i) for j in range(nz - 1) for i in range(na)]
    return v, F
def mantello(c, pz):
    """Il mantello parte da due borchie sulle spalle, copre la schiena e si apre in fondo a mezza gamba: una stoffa sola, simulata."""
    N = c.ossa['neck_01'][1]; so = [p for p in pz if p.nome in ('corazza', 'busto', 'cintura', 'fascia', 'tracolla_dietro') or p.nome.startswith(('bavero', 'falda_d', 'falda_l', 'falda_r', 'gonna'))]; nu, nv = 73, 61; x = np.linspace(-1, 1, nu); W = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); z1 = .20; ts = bvh_pezzi(*[p for p in so if p.nome in ('corazza', 'busto') or p.nome.startswith('bavero')])
    tr = tronco(c, [p for p in pz if p.nome == 'busto'][0]); gv, gf = guscio(c, [p for p in so if p.nome != 'busto'] + [tr], .16, N[2] - .035); tg = bvh(gv, gf); cima = np.zeros((nu, 3))
    for i, q in enumerate(x):      # la riga in alto: dalle clavicole, dietro il collo
        px, py = N[0] + math.sin(q * 1.45) * .152, N[1] + .058 + .030 * math.cos(q * 1.45) - .115 * max(0, abs(q) - .72) / .28; h = ts.ray_cast(Vector((px, py, 2.3)), Vector((0, 0, -1)), 2); z = h[0][2] if h[0] is not None else N[2] - .04; cima[i] = (px, py, min(z, N[2] + .015) + .010)
    for _ in range(6): cima[1:-1] = (cima[:-2] + 2 * cima[1:-1] + cima[2:]) / 4
    for j, w in enumerate(W):
        z = N[2] - .045 - (N[2] - .045 - z1) * w
        for i, q in enumerate(x):
            a = np.pi - q * (.86 + .34 * liscio(.10, .55, w)); d = V(math.sin(a), -math.cos(a), 0); o = V(*c.centro(min(max(z, .9), N[2] - .1)), z); r = max(raggio(tg, o, d, ultimo=True, maxd=.6) or .12, .15) + .016 + .15 * w ** 1.2 + (.016 * math.sin(q * 13 + .6) + .010 * math.sin(q * 23)) * min(1, w * 2.2); fondo_ = o + d * r; k = liscio(0, .10, w); G[j, i] = cima[i] * (1 - k) + fondo_ * k
    for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    te = Telo(G); fe = np.zeros((nv, nu)); fe[:3] = 1; ur = [(gv, gf, .008)]
    def fai(): te.simula(fe, ur, passi=60, piega=1.4, massa=.45, tira=20); return te.G
    te.G = ricorda(('mantello', G, [u[0] for u in ur]), fai); te.liscia(2); q = te.G[4:].reshape(-1, 3); te.G[4:] = fuori_guscio(tg, q, .006).reshape(-1, nu, 3); n_ = 17; te.G[:n_] = sopra(ts, te.G[:n_].reshape(-1, 3), .010).reshape(-1, nu, 3); te.G[1:n_] = (te.G[:n_ - 1] + 2 * te.G[1:n_] + te.G[2:n_ + 1]) / 4; p = te.pezzo('mantello', 'mantello', 4, 4, doppia=True, angolo=180); p.telo = te; m_ = nu // 4 + 1; p.v = np.vstack([sopra(ts, p.v[:m_ * 5], .012), fuori_guscio(tg, p.v[m_ * 5:], .010)]); rimbocca(p, .012); orienta(p, np.repeat(V(0, 1, .2)[None], len(p.v), 0)); h = np.clip((N[2] - p.v[:, 2]) / (N[2] - z1), 0, 1); q = liscio(.10, .75, h); pz.append(mescola(p, {'spine_03': (1 - q), 'pelvis': q * .30, 'gonna_d': q * .70}))
    for s in (-1, 1): o = cima[0 if s < 0 else -1] + V(s * -.004, -.012, -.004); n = norm(V(s * .35, -1, .75)); pz.append(mescola(tornito(f'borchia{s}', o, n, [(-.006, .012), (-.002, .026), (.004, .027), (.008, .020), (.012, .012), (.017, .010), (.020, .001)], 'bronzo', 12, dens=1.6), {'spine_03': 1.}))
    a, b = cima[0] + V(.006, -.016, -.010), cima[-1] + V(-.006, -.016, -.010); P = np.array([a * (1 - w) + b * w + V(0, -.045 * math.sin(w * np.pi) - .0, -.050 * math.sin(w * np.pi)) for w in np.linspace(0, 1, 15)]); tt = bvh_pezzi(*[p for p in pz if p.nome in ('corazza', 'busto', 'collo', 'camicia') or p.nome.startswith(('bavero', 'colletto'))]); Q, n = vicino(tt, P); hh = ((P - Q) * n).sum(1); P = np.where((hh < .010)[:, None], Q + n * .010, P); pz.append(mescola(tubo('catena', curva(P, 41), .0040 * (1 + .45 * np.abs(np.sin(np.arange(41) * 1.57))), 'bronzo', ns=6, dens=1.2), {'spine_03': 1.}))

# ------------------------------------------------------------------ maestro delle Vie
def maestro_vie(c, pz):
    """Veste color sabbia, sopravveste verde petrolio aperta davanti, fascia ocra, grani di legno al collo e la lanterna del bivio."""
    z = quote(c); zv = z['vita']; zi = zv + .17; la = .092; u = stivali(c, pz, mat='scarpa_panno', alto_z=.26, su_punta=.010, largo=.006, suola=.016); sottoveste(c, pz, zi, la, .050)
    b = busto_stoffa(c, 'busto', 'veste_custode', zv - .03, zi, .068, off=.018, agio=.02, maniche=.32, piega=.9, lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_custode', zv - .01, .12, .16, ultimo=t, base=-.004, onde=71, amp=.020, urti=u); pz.append(pesi_gonna(c, g, zv, .12))
    b2 = busto_stoffa(c, 'giacca', 'sopragonna_mercante', zv - .03, zv - .15, .150, off=.030, agio=.015, maniche=.30, piega=.8, lisci=22, colma=60, div=1, urti=[U_(b)], apre=.085); pz.append(pesi_corpo(c, b2)); t2 = G_(b2)
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_custode_manica', .26, [(0, .082), (.35, .080), (.70, .105), (.92, .130), (1, .135)], su=t2, urti=[U_(b2), g.telo.urto()], oltre=.015, passi=55))
    for k in 'lr': pz.append(fascia_braccio(c, k, 'giro_' + k, 'bavero_custode', .28, bvh_pezzi(tronco(c, b2, True), *[p for p in pz if p.nome == 'manica_' + k])))
    g2 = gonna(c, 'sopragonna', 'sopragonna_mercante', zv + .005, .22, .185, ultimo=bvh_pezzi(tronco(c, b2), g), apre=(.40, 2 * np.pi - .40), base=.004, onde=37, amp=.018, urti=[g.telo.urto(.006)], nu=121, nv=61, ku=3, kv=6); pz.append(pesi_gonna(c, g2, zv, .22))
    baveri(c, pz, base_collo(c, .034), zi, la, 'bavero_custode', .058, zv); tt = bvh_pezzi(b, tronco(c, b2), g, g2); s = cinta(c, tt, 'fascia', 'fascia_custode', zv, .095, nu=6, grinze=.0025); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); s2 = cinta(c, bvh_pezzi(s), 'cordone', 'cordone_oro', zv + .002, .018, nu=3, alto=.004, bombato=.005); pz.append(pesi_corpo(c, s2, ('pelvis', 'spine')))
    cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), .02, zv - .04, 'capo_a', 'fascia_custode', .060, .60); cappio(c, pz, bvh_pezzi(b, g, g2, s, s2), -.20, zv - .04, 'capo_b', 'fascia_custode', .052, .46)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k), 1.3) for k in 'lr']); grani(c, pz); lanterna(c, pz)
def grani(c, pz):
    """Un filo di grani di legno, grossi come noci: gira sulla nuca, scende sul petto e finisce in una nappa."""
    N = c.ossa['neck_01'][1]; t = bvh_pezzi(*[p for p in pz if p.nome in ('busto', 'giacca', 'camicia', 'collo') or p.nome.startswith(('bavero', 'colletto'))]); y = N[1]; R = percorso(c, t, [(4, N[2] - .30), (18, N[2] - .22), (30, N[2] - .13), ('su', .112, y - .005), (150, N[2] - .035), (180, N[2] - .050), (-150, N[2] - .035), ('su', -.112, y - .005), (-30, N[2] - .13), (-18, N[2] - .22), (-4, N[2] - .30)]); P = curva(R, 41, True); da = P[:, 1] < y - .01; P = np.where(da[:, None], sopra(t, P, .004, V(0, -1, .8)), sopra(t, P, .004, V(0, 1, .8))); Q, n = vicino(t, P); C = np.array([V(*c.centro(q[2]), q[2]) for q in Q]); f_ = np.sign(((Q - C) * n).sum(1) + 1e-9)[:, None]; n = np.where(np.abs(n[:, 2:]) > .8, n * np.sign(n[:, 2:]), n * f_); gr = []
    for i, (q, m) in enumerate(zip(Q, n)): r = .0128 if i % 9 else .0165; gr.append(sfera('grano', q + m * r * .85, r, 'grano' if i % 9 else 'bronzo', 7, dens=.9))
    for m in ('grano', 'bronzo'): l = [p for p in gr if p.mat == m]; p = unisci('grani_' + m, l); pz.append(pesi_corpo(c, p, ('spine', 'neck', 'clavicle')))
    q, m = vicino(t, percorso(c, t, [(0, N[2] - .335)])); q = q[0] + m[0] * .016; pz.append(pesi_corpo(c, sfera('grano_fondo', q, .019, 'bronzo', 9, dens=1.2), ('spine',))); pz.append(pesi_corpo(c, tubo('nappa_grani', np.array([q - V(0, 0, h) + m[0] * V(1, 1, 0) * .006 for h in (.012, .022, .045, .085)]), [.004, .009, .013, .014], 'nappa', ns=8, alfa=True, doppia=True, dens=1.0), ('spine',)))
def lanterna(c, pz):
    """La lanterna del bivio: anello nel pugno, tettuccio a sei falde, sei vetri di carta accesi, base e nappa. Pende diritta."""
    o, ax, n, dm = presa(c, 'r'); su = lambda p: pz.append(fissa(p, 'hand_r')); G = V(0, 0, 1); a = norm(ax * V(1, 1, 0)); X = V(1, 0, 0); Y = V(0, 1, 0)
    su(tubo('lanterna_manico', np.array([o + ax * h for h in (-.062, -.055, 0, .055, .062)]), [.004, .0095, .0088, .0095, .004], 'asta', ns=8, dens=1.)); L = np.linspace(0, np.pi, 13); b = o - G * .118; su(tubo('lanterna_arco', np.array([o + ax * .058 * math.cos(q) - G * (.105 * (1 - math.sin(q) * 0) * (0 if q in (0, np.pi) else 1) * math.sin(q) ** .6) for q in L]), .0028, 'ferro', ns=5, dens=.8)); T = b      # T: la cima del tettuccio
    su(tornito('lanterna_cima', T, -G, [(-.030, .001), (-.022, .006), (-.012, .011), (-.004, .009), (.0, .014), (.006, .013)], 'bronzo', 9, dens=1.4))
    e6 = lambda h, r, sol=0.: np.array([T - G * (h - (sol if i % 2 == 0 else 0)) + (X * math.cos(i * np.pi / 6) + Y * math.sin(i * np.pi / 6)) * r * (1. if i % 2 == 0 else .885) for i in range(13)])
    p = griglia('lanterna_tetto', np.array([e6(.002, .010), e6(.018, .040, .001), e6(.034, .068, .004), e6(.046, .096, .012), e6(.052, .097, .012), e6(.050, .060)]), 'giada', angolo=40, dens=1.5); orienta(p, p.v - (T - G * .05)); su(p)
    p = griglia('lanterna_lume', np.array([e6(.050, .058), e6(.075, .066), e6(.110, .070), e6(.145, .066), e6(.172, .056)]), 'lume', angolo=30, dens=1.6); orienta(p, p.v - (T - G * .11)); su(p)
    for i in range(0, 12, 2): su(tubo(f'lanterna_stecca{i}', np.array([e6(h, r + .002)[i] for h, r in ((.046, .058), (.075, .066), (.110, .070), (.145, .066), (.176, .056))]), .0034, 'asta', ns=5, dens=.7))
    p = griglia('lanterna_base', np.array([e6(.170, .050), e6(.168, .064), e6(.180, .066), e6(.190, .046), e6(.200, .018), e6(.206, .003)]), 'bronzo_scuro', angolo=40, dens=1.3); orienta(p, p.v - (T - G * .16)); su(p); q = T - G * .204; su(tubo('lanterna_nappa', np.array([q - G * h for h in (0, .012, .05, .125)]), [.004, .010, .014, .016], 'nappa', ns=8, alfa=True, doppia=True, dens=1.0))

# ------------------------------------------------------------------ saggio
def saggio(c, pz):
    """Veste viola lunga, mantellina con le stelle, libro aperto sulla mano, una scheggia di pietra che splende alla cintura."""
    z = quote(c); zv = z['vita']; zi = zv + .16; la = .094; u = stivali(c, pz, mat='scarpa_panno', alto_z=.24, su_punta=.014, largo=.006, suola=.016); sottoveste(c, pz, zi, la, .052)
    b = busto_stoffa(c, 'busto', 'veste_custode', zv - .03, zi, la, off=.020, agio=.03, maniche=.32, piega=1., lisci=20, colma=60); pz.append(pesi_corpo(c, b)); t = G_(b)
    g = gonna(c, 'gonna', 'veste_custode', zv - .01, .10, .18, ultimo=t, base=-.004, onde=19, amp=.023, urti=u); pz.append(pesi_gonna(c, g, zv, .10))
    for k in 'lr': pz.append(manica(c, k, 'manica_' + k, 'veste_custode_manica', .27, [(0, .085), (.35, .092), (.7, .135), (1, .175)], su=t, urti=[U_(b), g.telo.urto()], oltre=.03, passi=55))
    baveri(c, pz, base_collo(c, .022), zi, la, 'bavero_custode', .064, zv); s = cinta(c, bvh_pezzi(b, g), 'fascia', 'fascia_custode', zv, .10, nu=6, grinze=.0025); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); cappio(c, pz, bvh_pezzi(b, g, s), -.10, zv - .04, 'capo_a', 'fascia_custode', .055, .58)
    mantellina(c, pz, b); pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k), 1.3) for k in 'lr'])
    libro(c, pz); scheggia(c, pz, bvh_pezzi(g, s), zv); rotoli(c, pz, bvh_pezzi(g, s), zv)
def mantellina(c, pz, b, mat='mantellina', bordo='bavero_custode', giu=.345, largo=0., nodo='bronzo'):
    """Un giro di lana sulle spalle, aperto davanti: poggia sulle braccia e cade fino ai gomiti."""
    N = c.ossa['neck_01'][1]; ma = [p for p in pz if p.nome.startswith('manica')]; nu, nv = 97, 41; th = np.linspace(.36, 2 * np.pi - .36, nu); W = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); t = bvh_pezzi(b, *ma, *[p for p in pz if p.nome.startswith('bavero')])
    for j, w in enumerate(W):
        for i, a in enumerate(th): lar = abs(math.sin(a)); R = .098 + (.13 + (.115 + largo) * lar ** 1.2) * math.sin(min(w * 1.35, 1.) * np.pi / 2) + .010 * math.sin(a * 9) * w; z = N[2] + .012 - .030 * math.cos(a) * 0 - giu * w ** 1.35 * (1 - .06 * lar) + (.012 if math.cos(a) < 0 else -.012) * (1 - w); G[j, i] = (N[0] + math.sin(a) * R, N[1] + .008 - math.cos(a) * (R * (.80 if math.cos(a) > 0 else .86)), z)
    C, n = vicino(t, G.reshape(-1, 3)); h = ((G.reshape(-1, 3) - C) * n).sum(1); G = np.where((h < .014)[:, None], C + n * .014, G.reshape(-1, 3)).reshape(nv, nu, 3)
    for _ in range(4): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    te = Telo(G); fe = np.zeros((nv, nu)); fe[:4] = 1; ur = [urto_corpo(c, .010), U_(b, .008)] + [U_(p, .008) for p in ma]
    def fai(): te.simula(fe, ur, passi=50, piega=1.2, massa=.35, tira=18); return te.G
    te.G = ricorda(('mantellina', G, [u[0] for u in ur]), fai); te.liscia(2); p = te.pezzo('mantellina', mat, 3, 4, doppia=True, angolo=180, alfa=mat.startswith('mantella_')); p.telo = te; rimbocca(p, .010); orienta(p, p.v - V(N[0], N[1], N[2] - .25)); w = pesi_corpo(c, p, ('spine', 'neck', 'clavicle', 'upperarm'), 8).pesi; pz.append(p); p.pesi = w
    P = np.array(te.G[1]); tc = bvh_pezzi(p); q = nastro('collare', P[2:-2], .030, tc, bordo, alto=.007, nu=4, bombato=.003, dens=1.); pz.append(pesi_corpo(c, q, ('spine', 'neck', 'clavicle'))); q = (P[0] + P[-1]) / 2 + V(0, -.012, -.006)
    n = norm(V(0, -1, .25)); a = P[0], P[-1]; pz.append(pesi_corpo(c, tubo('laccio_mantellina', np.array([a[0], q, a[1]]), .0050, 'cordone_oro', ns=6, dens=1.), ('spine', 'neck'))); pz.append(pesi_corpo(c, tornito('fermaglio_mantellina', q, n, [(-.004, .010), (0, .021), (.005, .021), (.009, .014), (.013, .010), (.016, .001)], nodo, 12, dens=1.6), ('spine', 'neck')))
def libro(c, pz):
    """Aperto sulla mano sinistra, girato verso chi legge."""
    o, lat, n, dm = presa(c, 'l'); T = c.ossa['head'][1]; su = lambda p: pz.append(fissa(p, 'hand_l')); C = o + n * .016 + V(-.045, -.015, .012); N_ = norm(norm(T - C) * .62 + V(0, 0, 1)); X = norm(V(1, .10, 0) - N_ * (V(1, .10, 0) @ N_)); Y = np.cross(N_, X); hw, hh = .152, .108; c.libro = (C, X, Y, N_)
    alto_ = lambda x: .004 + .020 * np.sin(np.clip(np.abs(x) / .055, 0, 1) * np.pi / 2) - .010 * np.clip((np.abs(x) - .055) / (hw - .055), 0, 1) ** 1.6; xs = np.r_[-hw, np.linspace(-.125, -.02, 6), -.008, 0, .008, np.linspace(.02, .125, 6), hw]; G = np.array([[C + X * x + Y * y + N_ * alto_(x) for x in xs] for y in (hh, .036, -.036, -hh)]); p = griglia('pagina', G, 'pagina', angolo=50, dens=1.7); orienta(p, np.repeat(N_[None], len(p.v), 0)); su(p)
    for s, y in ((1, hh), (-1, -hh)): G = np.array([[C + X * x + Y * y + N_ * (alto_(x) if k == 0 else -.004) for x in xs] for k in (0, 1)]); p = griglia(f'taglio{s}', G, 'taglio', dens=.8); orienta(p, np.repeat(Y[None] * s, len(p.v), 0)); su(p)
    for s in (1, -1): G = np.array([[C + X * s * hw + Y * y + N_ * h for y in (-hh, 0, hh)] for h in (alto_(hw), -.004)]); p = griglia(f'taglio_lato{s}', G, 'taglio', dens=.8); orienta(p, np.repeat(X[None] * s, len(p.v), 0)); su(p)
    hw2, hh2 = hw + .008, hh + .008; G = np.array([[C + X * x + Y * y - N_ * (.005 + .004 * (abs(x) < .02)) for x in (-hw2, -.02, 0, .02, hw2)] for y in (hh2, 0, -hh2)]); p = griglia('copertina', G, 'copertina', angolo=50, dens=.9); orienta(p, np.repeat(-N_[None], len(p.v), 0)); doppio(p, .005); su(p)
    q = C - Y * hh + X * .006; su(griglia('segnalibro', np.array([[q + X * x + N_ * (.007 - h * .02) - Y * h * .25 - V(0, 0, h) for x in (-.007, .007)] for h in (0, .012, .05, .09, .13)]), 'nastro_rosso', doppia=True, angolo=180, dens=1.))
def scheggia(c, pz, t, zv):
    """Una scheggia di pietra viola legata con il filo di bronzo: pende al fianco e fa luce."""
    a = .92; d = V(math.sin(a), -math.cos(a), 0); C0 = c.centro(zv - .2); r = raggio(t, (*C0, zv - .20), d, ultimo=True) or .2; o = V(*C0, zv - .20) + d * (r + .026); w = {'pelvis': .55, 'gonna_l': .45}; G = V(0, 0, 1); r0 = raggio(t, (*C0, zv - .03), d, ultimo=True) or .18; q = V(*C0, zv - .03) + d * (r0 + .010)
    pz.append(mescola(tubo('filo_scheggia', np.array([q, (q + o) / 2 + d * .008 + G * .03, o + G * .072]), .0032, 'cordone_oro', ns=5, dens=.8), w)); pz.append(mescola(tubo('scheggia', np.array([o + G * h + d * x for h, x in ((.068, 0), (.058, .001), (.018, .002), (-.028, .0), (-.074, -.003))]), [.004, .017, .025, .021, .001], 'cristallo', ns=6, dens=1.5, angolo=20), w)); pz.append(mescola(tornito('cappuccio_scheggia', o, G, [(.046, .0215), (.050, .0235), (.060, .0195), (.070, .009), (.076, .006), (.079, .001)], 'bronzo', 8, dens=1.4), w))
def rotoli(c, pz, t, zv):
    """Due pergamene arrotolate infilate nella fascia, sul fianco destro."""
    for i, (a, k, l) in enumerate(((-1.12, .016, .30), (-1.34, .013, .25))): d = V(math.sin(a), -math.cos(a), 0); C0 = c.centro(zv); r = raggio(t, (*C0, zv), d, ultimo=True) or .18; o = V(*C0, zv + .02) + d * (r + .012); giu = norm(V(-.10, .30 - .2 * i, -1)); pz.append(mescola(tubo(f'rotolo{i}', np.array([o + giu * h for h in (-l * .42, -l * .42, -l * .2, l * .3, l * .58, l * .58)]), [k * .3, k, k * .98, k, k, k * .3], 'pergamena', ns=9, dens=1.), {'pelvis': .85, 'gonna_r': .15})); pz.append(mescola(tubo(f'laccio_rotolo{i}', giro(o - giu * l * .30, norm(np.cross(giu, V(0, 0, 1))), np.cross(giu, norm(np.cross(giu, V(0, 0, 1)))), k + .001, 10), .0030, 'nastro_rosso', ns=5, chiuso=True, dens=.8), {'pelvis': 1.}))

# ------------------------------------------------------------------ stalliere
def stalliere(c, pz):
    """Tunica oliva con le maniche rimboccate, panciotto di cuoio, stivali alti, corda a tracolla, il secchio con le carote."""
    z = quote(c); zv = z['vita']; zi = zv + .22; la = .084; u = stivali(c, pz, alto_z=.43)
    for k in 'lr': pz.append(calzone(c, k, 'calzone_' + k, 'calzoni', zv - .02, .40, .050, urti=u))
    uc = [(p.telo.G.reshape(-1, 3), p.telo.facce(), .004) for p in pz if p.nome.startswith('calzone')]; sottoveste(c, pz, zi, la, .044); b = busto_stoffa(c, 'busto', 'veste_paese', zv - .03, zi, la, off=.016, agio=.015, maniche=.86, piega=.8, lisci=14, colma=60); pz.append(pesi_corpo(c, b)); bt = tronco(c, b)
    g = gonna(c, 'gonna', 'veste_paese', zv - .01, .66, .085, ultimo=bvh_pezzi(bt), apre=(.10, 2 * np.pi - .10), base=-.002, onde=((7, .5, .5), (12, .5, 1)), urti=uc, nu=121, nv=49, ku=3, kv=6); pz.append(pesi_gonna(c, g, zv, .60))
    for k in 'lr':      # le maniche arrotolate sopra il gomito: due giri di stoffa
        for i, t0 in enumerate((.80, .87)): pz.append(fascia_braccio(c, k, f'rimbocco{i}_{k}', 'bavero_paese' if i else 'veste_paese', t0, bvh_pezzi(tronco(c, b, True)), largo=.040, alto=.010 - .003 * i))
    n0 = len(pz); baveri(c, pz, base_collo(c, .026), zi, la, 'bavero_paese', .046, zi + .02, alto=.009)
    j = busto_stoffa(c, 'gilet', 'corpetto_fabbro', zv - .015, zv - .14, .112, off=.030, agio=0, maniche=-.6, passi=0, div=1, lisci=16, apre=.055); j.v = np.array(j.v); q_, n_ = vicino(G_(b), j.v); h_ = ((j.v - q_) * n_).sum(1); s_ = liscia(np.c_[np.clip(h_, .012, .017), h_ * 0, h_ * 0], j.f, 4, .5)[:, :1]; j.v = liscia(q_ + n_ * s_, j.f, 2, .5); q_, n_ = vicino(G_(b), j.v); j.v = np.where((((j.v - q_) * n_).sum(1) < .010)[:, None], q_ + n_ * .010, j.v); intere(j); doppio(j, .006); j.fitta = (j.v, j.f, j.uv); pz.append(pesi_corpo(c, j)); tj = bvh_pezzi(j, bt, g); s = cinta(c, tj, 'cintura', 'cintura_fabbro', zv - .005, .052, nu=4); pz.append(pesi_corpo(c, s, ('pelvis', 'spine'))); fi = percorso(c, bvh_pezzi(s), [(0, zv - .005)])[0]
    G = np.array([[fi + V(x * .026, -.004 - h, y * .024) for x, y in ((-1, -1), (-1, 1), (1, 1), (1, -1), (-1, -1))] for h in (0, .005)]); a = np.array([fi + V(x * .027, -.008, y * .025) for x, y in ((-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1))]); pz.append(fissa(tubo('fibbia', a, .0045, 'bronzo', ns=6, chiuso=True, dens=1.3), 'pelvis')); pz.append(fissa(tubo('ardiglione', np.array([fi + V(-.026, -.010, 0), fi + V(.024, -.012, 0)]), .0028, 'bronzo', ns=5, dens=1.), 'pelvis')); borsa(c, pz, bvh_pezzi(g, s, j), 1.25, zv - .02)
    pelle_scoperta(c, pz, [('collo', 'pelle', maschera_collo(c, zi), .9)] + [('mano_' + k, 'mano', maschera_mano(c, k, 1.0), 1.3) for k in 'lr']); corda_tracolla(c, pz, bvh_pezzi(j, bt, *[p for p in pz[n0:] if p.nome.startswith('bavero')]), zv); secchio(c, pz)
def corda_tracolla(c, pz, t, zv):
    """La cavezza di corda: tre giri dalla spalla sinistra al fianco destro, tenuti da un nodo."""
    N = c.ossa['neck_01'][1]; y = N[1]
    for i, (dx, dz) in enumerate(((0, 0), (.017, -.019), (-.016, .017))):
        R = percorso(c, t, [('su', .118 + dx * .8, y + .004), (34, N[2] - .11 + dz), (8, N[2] - .21 + dz), (-24, zv + .10 + dz), (-62, zv + .045 + dz), (-100, zv + .035 + dz), (-140, zv + .08 + dz), (-172, N[2] - .24 + dz), (152, N[2] - .13 + dz)]); P = curva(R, 52, True); Q, n = vicino(t, P); P = Q + n * (.0085 + .003 * (i == 0)); P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4; pz.append(pesi_corpo(c, tubo(f'cavezza{i}', P, .0088, 'corda', ns=6, chiuso=True, dens=.85), ('spine', 'pelvis', 'clavicle')))
    q, n = vicino(t, percorso(c, t, [(20, N[2] - .155)])); q, n = q[0] + n[0] * .010, n[0]; T = norm(V(.45, 0, 1) - n * (V(.45, 0, 1) @ n)); B = np.cross(n, T); pz.append(pesi_corpo(c, tubo('nodo', np.array([q + (B * math.cos(a) * .037 + n * (.004 + .017 * math.sin(a))) for a in np.linspace(0, 2 * np.pi, 13)[:-1]]), .0082, 'corda', ns=6, chiuso=True, dens=.9), ('spine',)))
    pz.append(pesi_corpo(c, tubo('nodo2', np.array([q + T * .016 + (B * math.cos(a) * .036 + n * (.004 + .017 * math.sin(a))) for a in np.linspace(0, 2 * np.pi, 13)[:-1]]), .0082, 'corda', ns=6, chiuso=True, dens=.9), ('spine',))); P = curva([q + n * .012, q + n * .020 - T * .035, q + n * .016 - T * .09 + B * .012, q + n * .014 - T * .135 + B * .004], 9); pz.append(pesi_corpo(c, tubo('capo_corda', P, [.008] * 7 + [.0105, .0115], 'corda', ns=6, dens=.9, tappi=True), ('spine',)))
def secchio(c, pz):
    """Secchio di doghe appeso al pugno per l'ansa di corda, pieno di carote con il ciuffo."""
    o, ax, n, dm = presa(c, 'r'); G = V(0, 0, 1); su = lambda p: pz.append(fissa(p, 'hand_r')); a = norm(ax * V(1, 1, 0)); b = np.cross(G, a); top = o - G * .175 + V(-.012, -.012, 0); R = .118; pr = [(.235, .001), (.235, .088), (.230, .094), (.06, .110), (.0, R), (-.004, R - .002), (0, R - .013), (.045, R - .018)]; pr = np.array(pr); th = np.linspace(0, 2 * np.pi, 19); g_ = np.array([[top - G * h + (a * math.cos(q) + b * math.sin(q)) * r for q in th] for h, r in pr]); dp = np.gradient(pr, axis=0); nn = np.array([[(a * math.cos(q) + b * math.sin(q)) * -dh * -1 * -1 + G * -dr for q in th] for dh, dr in dp]); p = griglia('secchio', g_, 'secchio', angolo=40, dens=.9); orienta(p, nn.reshape(-1, 3)); su(p); L = np.linspace(0, np.pi, 15); su(tubo('ansa', np.array([top + a * math.cos(q) * (R + .003) + (o - top) * math.sin(q) ** .72 - G * .018 * (1 - math.sin(q)) for q in L]), .0068, 'corda', ns=6, dens=.8)); su(tubo('impugnatura', np.array([o + a * h for h in (-.050, -.045, .045, .050)]), [.006, .0125, .0125, .006], 'asta', ns=8, dens=.8)); rs = np.random.RandomState(4)
    for i, (x, y, h, k) in enumerate(((.045, -.045, .050, .3), (-.030, -.060, .035, -.4), (-.060, .010, .060, -.8), (.010, .030, .075, .1), (.062, .035, .040, .9), (-.010, -.010, .045, .5))):
        q = top + a * x + b * y - G * .075; d = norm(a * (x * 5 + .15 * k) + b * (y * 5) + G * 1.6); l = .105 + .02 * rs.rand(); su(tubo(f'carota{i}', np.array([q + d * w for w in (-.02, .03, l * .7, l * .93, l)]), [.012, .0170, .0205, .0165, .004], 'carota', ns=8, dens=.8))
        for j in range(3): e = norm(d + a * rs.uniform(-.45, .45) + b * rs.uniform(-.45, .45)); q2 = q + d * (l - .004); w_ = norm(np.cross(e, V(.3, 1, .2))); P = np.array([q2 + e * s - G * .35 * s * s / .16 for s in (0, .04, .085, .125)]); g_ = np.array([[p + w_ * r * s for s in (-1, 0, 1)] + [] for p, r in zip(P, (.003, .013, .015, .001))]); g_[:, 1] += np.cross(w_, e) * .004; su(griglia(f'ciuffo{i}{j}', g_, 'foglia', doppia=True, angolo=180, dens=.6))
def pesi_concordi(c, p, vicini=80, giri=3):
    """Pesi di una stoffa cucita addosso: vale solo la pelle che guarda dalla stessa parte. Così il petto sotto una mano posata, o la manica contro l'avambraccio piegato, non prendono il braccio sbagliato."""
    from mathutils.kdtree import KDTree
    N = normali_vertici(c.v, c.f); n = normali_vertici(p.v, p.f); k = KDTree(len(c.v)); [k.insert(q, i) for i, q in enumerate(c.v)]; k.balance(); nomi = list(c.w); M = np.stack([c.w[q] for q in nomi], 1); R = np.zeros((len(p.v), len(nomi)))
    if np.mean([n[i] @ N[k.find(q)[1]] for i, q in enumerate(p.v)]) < 0: n = -n
    for i, q in enumerate(p.v):
        h = k.find_n(q, vicini); ok = [(d, j) for _, j, d in h if N[j] @ n[i] > .25][:5] or [(h[0][2], h[0][1])]
        for d, j in ok: R[i] += M[j] / (d + 2e-3) ** 2
    R /= np.maximum(R.sum(1, keepdims=True), 1e-9); a = np.array([(q[i], q[(i + 1) % len(q)]) for q in p.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]]); g = np.maximum(np.bincount(a[:, 0], minlength=len(p.v)), 1)
    for _ in range(giri): R = .5 * R + .5 * np.stack([np.bincount(a[:, 0], R[a[:, 1], j], len(p.v)) for j in range(R.shape[1])], 1) / g[:, None]
    p.pesi = {q: R[:, j] for j, q in enumerate(nomi) if R[:, j].max() > 1e-3}; return p
def al_petto(f):
    """Le mani posate sul petto non devono trascinarsi dietro baveri e cinghie quando si alzano."""
    def g(c, pz):
        f(c, pz)
        for p in pz:
            if p.nome.startswith(('busto', 'giacca')) and len(p.f) == (getattr(p, 'nf', None) or len(p.f)): pesi_concordi(c, p)
            if p.nome.startswith(('bavero', 'colletto', 'gilet', 'collare', 'spallaccio_gerla', 'cinghia_banco')): pesi_corpo(c, p, ('spine', 'neck', 'clavicle', 'pelvis'))
    return g
ABITI = {n: al_petto(f) for n, f in dict(capitano=capitano, maestro_vie=maestro_vie, saggio=saggio, stalliere=stalliere).items()}
