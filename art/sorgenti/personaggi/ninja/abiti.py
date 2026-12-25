"""Abiti e corredo del Ninja, tutti ricavati dal corpo vero. Due versioni: 'a' sobria, da ombra; 'b' ricca, con più argento e stoffe che volano.
Convenzione come nel Guerriero: metri, z in alto, fronte verso -Y, sinistra del personaggio = +X."""
import math
import numpy as np
from geo import *
import disegni, rilievi, braccia, gambe, vestiti, busto
from vestiti import anello, bordo_giu, fissa, mescola, telo, arco, pesi_catena
VAR = 'a'
ricca = lambda: VAR == 'b'
da = lambda pz, n: next(p for p in pz if p.nome == n)
def fodera(p, spess, nome, mat, dens=.5):
    """Rovescio della stoffa come pezzo a parte, con la sua pittura: al bordo tocca il dritto, dentro sta a 'spess' metri."""
    if nome.startswith(('lembo', 'grembo', 'coda')): orienta(p, p.v * V(1, 1, 0)); p.doppia = False      # il telo deve guardare fuori prima di avere un rovescio
    N = normali_vertici(p.v, p.f); e = {}
    for q in p.f:
        for i in range(len(q)): k = tuple(sorted((q[i], q[(i + 1) % len(q)]))); e[k] = e.get(k, 0) + 1
    b = np.zeros(len(p.v)); b[[i for k, n in e.items() if n == 1 for i in k]] = 1
    r = Pezzo(nome, p.v - N * (spess * (1 - b))[:, None], [q[::-1] for q in p.f], p.uv.copy(), mat, {k: w.copy() for k, w in p.pesi.items()}, dens, angolo=p.angolo); r.att = {k: a.copy() for k, a in p.att.items()}; return r

# ------------------------------------------------------------------ busto: sotto-tunica, giacca incrociata, collo
def g_manica(z): return interp(z, [1.27, 1.300, 1.328, 1.367, 1.412, 1.470, 1.528, 1.580, 1.65], [.6, .30, .220, .205, .204, .210, .216, .210, .20])
def g_scollo(z): return interp(z, [1.300, 1.36, 1.42, 1.482, 1.524, 1.58, 1.60], [-.05, .012, .032, .050, .066, .080, .084])
def campo_giacca(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; a = g_manica(z) - x; s = np.where(y < .0, x - g_scollo(z), 1.0); n = np.where(z > 1.590, np.hypot(x, y - .005) - .118, 1.0)      # sotto il cappuccio la giacca si ferma prima: niente che buca
    return np.minimum.reduce([a, s, n, z - 1.08])
def guscio(c, nome, mat, fuori, giri, campo, dens):
    """Copia della pelle, lisciata e spinta fuori: la base di ogni capo aderente. Usa le UV del corpo."""
    tieni = [i for i, q in enumerate(c.f) if 1.04 < c.v[list(q)].mean(0)[2] < 1.66 and abs(c.v[list(q)].mean(0)[0]) < .32]; uv2, f2, k = [], [], {}
    for i in tieni:
        q = []
        for vi, li in zip(c.f[i], c.loop[i]):
            u = c.uvl[li].uv; key = (vi, round(u.x, 5), round(u.y, 5))
            if key not in k: k[key] = len(uv2); uv2.append((u.x, u.y))
            q.append(k[key])
        f2.append(tuple(q))
    uv2 = np.array(uv2); orig = np.array([a[0] for a in k]); vs = liscia(c.v, c.f, giri, .5); vs = vs + normali_vertici(vs, c.f) * (fuori(vs)[:, None] if callable(fuori) else fuori)
    d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]; a3 = sum(np.linalg.norm(np.cross(c.v[q[1]] - c.v[q[0]], c.v[q[2]] - c.v[q[0]])) for q in (c.f[i] for i in tieni)); au = sum(abs(d2(uv2[q[1]] - uv2[q[0]], uv2[q[2]] - uv2[q[0]])) for q in f2)
    g = Pezzo(nome, vs[orig], f2, uv2 * math.sqrt(a3 / au), mat, None, dens); g.pesi = {n: w[orig] for n, w in c.w.items() if w[orig].max() > .001}; ritaglia(g, campo(g.v)); return g, vs
def giacca(c, pz):
    W = lambda p: (setattr(p, 'pesi', c.pesi(p.v)), p)[1]
    onde = lambda P: .012 + .0045 * np.sin(P[:, 2] * 62 + 2.2 * np.sin(P[:, 0] * 14 + 1)) * liscio(1.42, 1.22, P[:, 2]) + .006 * liscio(1.34, 1.46, P[:, 2]) * liscio(.05, .12, np.abs(P[:, 0]))      # la stoffa si raccoglie sopra la fascia e sta larga sul petto
    g, vs = guscio(c, 'giacca', 'giacca', onde, 16, campo_giacca, 1.15); c.t_gilet = bvh(vs, c.f); c.vs = vs; pz.append(g); t = c.t_gilet
    su = lambda P: vicino(t, np.asarray(P, float))[0]
    # collo a scialle: due risvolti veri che si incrociano, il sinistro sopra
    L = [(.084, -.062, 1.545), (.074, -.10, 1.510), (.056, -.13, 1.450), (.026, -.15, 1.375), (-.016, -.15, 1.300), (-.062, -.14, 1.235), (-.098, -.12, 1.180)]
    for nome, m, n, h in (('bavero_r', V(-1, 1, 1), 28, .0065), ('bavero_l', V(1, 1, 1), 32, .0125)):
        q = np.array(L if nome.endswith('l') else L[:5]) * m; Q = curva(q, n)
        for _ in range(2): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
        Q = su(Q); b = nastro(nome, Q, interp(np.linspace(0, 1, n), [0, .25, .7, 1], [.040, .046, .054, .050]), t, 'bavero', alto=h, dentro=.0, nu=5, bombato=.0025, dens=1.3); pz.append(W(b))
    # giromanica: bordo spesso della giacca senza maniche sopra le maniche corte
    gg = g_manica(g.v[:, 2]); bd = [i for i in range(len(g.v)) if g.v[i, 0] > .16 and abs(gg[i] - g.v[i, 0]) < .005 and g.v[i, 2] > 1.28]; C = V(0, .0, 1.445); ang = np.array([math.atan2(g.v[i, 2] - C[2], -(g.v[i, 1] - C[1])) for i in bd]); o = np.argsort(ang); pp = g.v[np.array(bd)[o]]; an = ang[o]; th = np.linspace(-math.pi, math.pi, 40, endpoint=False); ext = lambda k: np.interp(th, np.r_[an - 2*np.pi, an, an + 2*np.pi], np.r_[pp[:, k], pp[:, k], pp[:, k]]); R = np.stack([ext(0), ext(1), ext(2)], 1)
    for _ in range(4): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
    m = W(nastro('giromanica_l', R, .022, t, 'orlo', alto=.0050, dentro=.005, nu=3, chiuso=True)); pz += [m, m.specchia('giromanica_r')]
def maniche(c, pz):
    """Manica corta a due strati: si allarga sul braccio e finisce con la punta in fuori."""
    Tf, A, D, av, fu = braccia.asse(c); I = lambda M, T: np.stack([np.interp(T, Tf, M[:, k]) for k in range(3)], 1); a = np.linspace(-math.pi, math.pi, 29); K = np.array(braccia.RAGGI)
    for nome, T1, apre, mat, dens in (('manicotto_l', .52, .012, 'manicotto', 1.0), ('manica_l', .27, .018, 'manica', 1.2)):
        T = np.linspace(-.26, T1, 12); o, x, y = I(A, T), norm(I(av, T)), norm(I(fu, T)); r = [np.interp(T, K[:, 0], K[:, i]) for i in range(1, 5)]; G = np.zeros((len(T), 29, 3)); q = (T - T[0]) / (T1 - T[0])
        for j in range(len(T)):
            R = gambe.ell(a, *[np.array([r[i][j]]) for i in range(4)]) * .95 + .010 + .006 * (T1 < .4) + apre * q[j] ** 1.6 * (1 + .18 * np.sin(a * 5 + 1.3) + .12 * np.sin(a * 3)) - .010 * math.exp(-q[j] * 9)
            G[j] = o[j] + (x[j] * np.cos(a)[:, None] + y[j] * np.sin(a)[:, None]) * R[:, None]
        G += D[np.argmin(np.abs(Tf - T1))] * (.036 * np.exp(-((a - 1.4) / .8) ** 2)[None] * q[:, None] ** 2)[..., None]      # punta in fuori
        G[:, -1] = G[:, 0]; p = griglia(nome, G, mat, dens=dens, angolo=180); orienta(p, (G - o[:, None]).reshape(-1, 3)); p.att['arto'] = np.stack([np.repeat(T, 29), np.tile(a, len(T))], 1); p.att['uv'] = np.stack([np.tile(np.linspace(0, 1, 29), len(T)), np.repeat(q, 29)], 1); p.pesi = c.pesi(I(A, T)[:, None].repeat(29, 1).reshape(-1, 3) * .35 + p.v * .65); k = liscio(-.15, .15, p.att['arto'][:, 0]); p.pesi = {n: p.pesi.get(n, 0 * k) * (1 - k) + k * (n == 'upperarm_l') for n in {*p.pesi, 'upperarm_l'}}
        f = fodera(p, .004, nome[:-2] + '_dentro_l', 'fodera', .35); pz += [p, f, p.specchia(nome[:-2] + '_r'), f.specchia(nome[:-2] + '_dentro_r')]

# ------------------------------------------------------------------ vita: fascia avvolta, cordone rosso, rondine d'argento
def vita(c, pz):
    W = lambda p: (setattr(p, 'pesi', c.pesi(p.v)), p)[1]; t = c.t_gilet
    k = W(nastro('fascia', anello(t, 1.172, 56, piu=lambda th: .006 * math.cos(th)), .112, t, 'obi', alto=.009, nu=8, chiuso=True, bombato=.006, dens=1.15)); G = k.v; k.v = G + normali_vertici(G, k.f) * (.0022 * np.sin(G[:, 2] * 300 + 1.5 * np.sin(np.arctan2(G[:, 0], -G[:, 1]) * 2)))[:, None]; pz.append(k); c.t_cor = bvh_pezzi(k)
    for i, (z, lu, mat) in enumerate(((1.186, .015, 'cordone'), (1.160, .009, 'cordone')) if ricca() else ((1.172, .013, 'cordone'),)): pz.append(W(nastro(f'cordone{i}', anello(c.t_cor, z, 60, piu=lambda th: .004 * math.sin(th * 2 + i)), lu, c.t_cor, mat, alto=.004, dentro=.0, nu=3, chiuso=True, bombato=.004, dens=.9)))
    c.t_cin = bvh_pezzi(*[p for p in pz if p.nome.startswith(('fascia', 'cordone'))])
    # la rondine: fermaglio sul davanti, appena storto verso il fianco
    D = rilievi.rondine(); n = 52; w = .172 if ricca() else .118; cx, zc = -.030 if not ricca() else 0, 1.170; U, T = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); X, Z = cx + (U - .5) * w, zc + (.5 - T) * w; H = disegni.sfoca(disegni.campiona(D['h'], n, n), .8); M = disegni.campiona(D['m'], n, n); Y = np.zeros_like(X)
    for j in range(n):
        for i in range(n): h = c.t_cin.ray_cast(Vector((X[j, i], -.5, Z[j, i])), Vector((0, 1, 0))); Y[j, i] = h[0].y if h[0] is not None else -.14
    for _ in range(12): Y[1:-1, 1:-1] = (Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) / 4
    p = griglia('rondine', np.stack([X, Y - .008 - H * w * .16, Z], -1), 'rondine', uv=np.stack([U * w, T * w], -1), dens=2.4, angolo=80, inverti=True); p.att['tav'] = np.stack([U.ravel(), T.ravel()], 1); ritaglia(p, M.ravel() - .5); bordo_giu(p, V(0, .012, 0)); pz.append(W(p))

# ------------------------------------------------------------------ falde: corte ai lati, dietro due punte lunghe a coda di rondine
def intero(p):
    """Il ritaglio a volte lascia un triangolino staccato: resta solo il pezzo più grande."""
    from geo import pulisci
    g = list(range(len(p.v)))
    def r(i):
        while g[i] != i: g[i] = g[g[i]]; i = g[i]
        return i
    for q in p.f:
        for i in q[1:]: g[r(i)] = r(q[0])
    c = {}
    for q in p.f: c.setdefault(r(q[0]), []).append(q)
    p.f = max(c.values(), key=len); return pulisci(p)
def _sotto_fascia(p):
    """In vita la stoffa entra sotto la fascia: l'attacco non si vede mai."""
    intero(p); k = liscio(1.100, 1.128, p.v[:, 2])[:, None]; o = p.v * V(1, 1, 0); p.v -= norm(o) * .020 * k; return p
def falde(c, pz):
    lung = 1.15 if ricca() else 1.0; tc = c.t_cal
    def pann(nome, mat, a0, a1, giu, sag, cont, marg, pg, nv=10, nu=13, **k): return telo(c, nome, mat, arco(1.146, a0, a1, .150, 9, -.004, .128), giu, nv, nu, sag, cont, 'falda_l', 2, marg=marg, pieghe=pg, urto=tc, alfa=False, dens=1.2, ossa=False, apre=.30, **k)
    sotto = pann('lembo_l', 'falda_lembo', .42, 2.05, .340, .016, lambda u, v: np.minimum(interp(u, [0, .30, .55, .8, 1], [.62, .98, .80, 1.0, .74]) - v + .002, (u - .10 * v + .004) * 2), .010, (1.8, .012))
    sopra = pann('grembo_l', 'falda_grembo', .20, 1.72, .205, .024, lambda u, v: interp(u, [0, .5, 1], [1.0, .74, .94]) - v + .002, .019, (1.2, .007))
    for p, k_ in ((sotto, 1), (sopra, .9)):
        _sotto_fascia(p); p.pesi = {}; z_ = p.v[:, 2]; pesi_catena(p, 'falda_l', 2, np.clip((1.122 - z_) / .440, 0, 1), .03); av = liscio(2.15, 1.05, np.arctan2(p.v[:, 0], -p.v[:, 1])); cs = (.28 + .64 * av) * (1 - liscio(.86, 1.05, z_)); p.pesi = {k: w * (1 - cs) for k, w in p.pesi.items() if w.max() > 0}; p.pesi['thigh_l'] = cs
        f = fodera(p, .004, p.nome[:-2] + '_dentro_l', 'fodera_rossa', .4); pz += [p, f, p.specchia(p.nome[:-2] + '_r'), f.specchia(f.nome[:-2] + '_r')]
    t2 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'lembo'))])
    # la coda: parte larga dalla vita, si divide in due lingue che finiscono a punta verso l'esterno
    def coda(nome, mat, a0, a1, giu, marg, cont, osso, apre, dens, fase=0., nv=20, nu=11): return telo(c, nome, mat, arco(1.140, a0, a1, .152, 9, -.004, .132), giu, nv, nu, .020, cont, osso, 3, urto=t2, marg=marg, svasa=.10, pieghe=(1.3, .013), dens=dens, alfa=False, apre=apre, ossa=False, fase=fase)
    lingua = lambda lar: lambda u, v: np.minimum(np.where(v < .22, 1, 0) + lar * (1 - np.clip((v - .20) / .80, 0, 1) ** 1.25) - np.abs(u - interp(v, [0, .2, 1], [.5, .46, .20])) * 2 + .02, 1.0 - v + .001)
    for l, s in (('l', 1), ('r', -1)):
        q = coda('coda_' + l, 'falda_coda', *((1.80, 3.10) if s > 0 else (-1.80, -3.10)), .66 * lung, .013, lingua(1.02), 'blu_' + l, .24, 1.15, .4 * s); _sotto_fascia(q); f = fodera(q, .004, 'coda_dentro_' + l, 'fodera_rossa', .5)
        if s < 0: q.gemello, f.gemello = da(pz, 'coda_l'), da(pz, 'coda_dentro_l'); q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0); f.uv = f.uv / f.uv.max(0) * f.gemello.uv.max(0)
        pz += [q, f]
    if ricca():      # secondo strato, più lungo e leggero, velo grigio argento
        for l, s in (('l', 1), ('r', -1)):
            q = telo(c, 'velo_' + l, 'velo', arco(1.134, 1.55 * s, 2.75 * s, .152, 9, -.004, .132), .90, 22, 11, .030, lambda u, v: np.minimum(1.06 * (1 - np.clip((v - .1) / .87, 0, 1.2) ** 1.5) + .0 - np.abs(u - interp(v, [0, 1], [.5, .30])) * 2, .99 - v - .42 * np.abs(u - .30)), 'strac_' + l, 3, urto=t2, marg=.024, svasa=.25, pieghe=(1.6, .020), dens=.8, alfa=True, apre=.40, ossa=False, fase=s)
            _sotto_fascia(q)
            if s < 0: q.gemello = da(pz, 'velo_l'); q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0)
            pz.append(q)
    # i capi della fascia: annodati sul fianco sinistro, lunghi fin sotto il ginocchio
    t3 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'lembo', 'grembo'))]); un = lambda pu: lambda u, v: np.minimum(1.0 - v - pu * u + .002, 1)
    o = [(.128, -.108, 1.160), (.146, -.088, 1.160), (.160, -.064, 1.160)]
    for i, (sp, lu, os_) in enumerate(((0, .74, 'strac_l'), (.030, .56, 'strac_l')) + (((-.020, .92, 'strac_l'),) if ricca() else ())):
        q = telo(c, f'capofascia{i}', 'capofascia', [V(*p) + V(.004 * i, sp, -.012 * i) for p in o], lu, 18, 6, .034, un(.10), os_, 3, urto=t3, marg=.012 + .008 * i, svasa=.30 + .2 * i, pieghe=(.8, .012), dens=1.0, alfa=True, ossa=False, apre=.20 + .06 * i, fase=i * 1.7)
        z_ = q.v[:, 2]; cs = .45 * liscio(1.06, .84, z_) * liscio(.45, .75, z_); q.pesi = {k: w * (1 - cs) for k, w in q.pesi.items() if w.max() > 0}; q.pesi['thigh_l'] = cs; pz.append(q)
    n0 = V(.146, -.090, 1.165); nn = norm(V(.85, -.62, 0)); ux = norm(np.cross(V(0, 0, 1), nn)); L = []      # nodo: due anse piatte e il cuore
    for s, a in ((1, .5), (-1, -.35)): q = np.linspace(0, 2 * np.pi, 15); R_ = np.stack([ux[None] * (s * (.034 + .034 * np.cos(q)))[:, None] + V(0, 0, 1) * (.018 * np.sin(q) + a * .030 * (1 + np.cos(q)) / 2)[:, None] + nn * (.016 + .010 * np.sin(q))[:, None]], 0)[0]; L.append(tubo('nodo', n0 + R_, .0100, 'obi', ns=7, schiaccia=1.9, su=nn))
    r_ = np.linspace(0, 1, 7); L.append(tubo('nodo', n0 + nn * .022 + V(0, 0, 1) * (.024 - .048 * r_)[:, None], .017 * np.sqrt(np.clip(1 - (2 * r_ - 1) ** 2 * .75, 0, 1)), 'obi', ns=9)); g = unisci('nodo', L); g.dens = .9; pz.append(fissa(g, 'pelvis'))

# ------------------------------------------------------------------ gambe: calzoni raccolti, fasce avvolte, schiniere leggero, stivale morbido
def pantaloni(c, pz):
    #          z     avanti dietro fuori  dentro  centro x  y
    gambe.AGIO = [(1.135, .104, .106, .098, .10, .075, .0), (1.0, .102, .112, .102, .10, .092, .005), (.90, .098, .108, .099, .098, .110, .0), (.80, .096, .102, .099, .098, .122, -.006), (.715, .094, .098, .099, .094, .132, -.012), (.65, .094, .097, .099, .092, .140, -.018), (.60, .094, .097, .099, .094, .146, -.022), (.560, .094, .097, .099, .096, .150, -.022), (.530, .090, .094, .094, .094, .153, -.022), (.503, .080, .085, .084, .086, .155, -.018), (.488, .070, .074, .074, .076, .156, -.014), (.490, .062, .064, .064, .066, .156, -.010), (.505, .058, .060, .060, .062, .156, -.010)]
    gambe.AGIO = [(k[0], *[q * (1 if k[0] > 1.05 else .89) for q in k[1:5]], *k[5:]) for k in gambe.AGIO]; v = gambe.pieghe; gambe.pieghe = lambda z, a: .46 * v(z, a); gambe.pantaloni(c, pz); gambe.pieghe = v
    for p in pz:
        if p.nome in ('calzone_l', 'calzone_r'): s = 1 if p.nome[-1] == 'l' else -1; p.v[:, 0] = s * np.maximum(s * p.v[:, 0], .011 * liscio(.955, .925, p.v[:, 2]) * liscio(.60, .70, p.v[:, 2]))      # fra le cosce passa un filo d'aria, senza pezzetti che si toccano
RG = [(.517, .062, .064, .063, .010), (.505, .064, .068, .066, .012), (.47, .065, .073, .069, .016), (.432, .064, .078, .071, .018), (.38, .061, .073, .067, .016), (.32, .054, .063, .058, .012), (.26, .048, .053, .050, .005), (.215, .046, .049, .046, .002), (.17, .047, .049, .046, .0), (.12, .048, .048, .045, .0)]
RG = [(z, *[q * interp(z, [.12, .20, .30, .50], [1, .97, .92, .94]) for q in k], c) for z, *k, c in RG]
def gamba(c, pz):
    K = np.array(sorted(RG)); a = np.linspace(-math.pi, math.pi, 31); z = np.linspace(.517, .11, 30); rr = [np.interp(z, K[:, 0], K[:, i]) for i in range(1, 5)]; ax = gambe.ax; L = []; nz = len(z)
    giro = .0030 * np.abs(np.sin((z[:, None] / .052 + a[None] / (2 * np.pi)) * np.pi)) ** .5      # le fasce salgono a spirale: ogni giro copre il bordo di quello sotto
    cen = np.array([ax(q) + V(0, e, 0) for q, e in zip(z, rr[3])]); di = np.stack([np.sin(a), -np.cos(a), 0 * a], 1); R = np.array([gambe.ell(a, rr[0][j], rr[1][j], rr[2][j], rr[2][j]) for j in range(nz)]) + giro; G = cen[:, None] + di[None] * R[..., None]
    s = griglia('fasce_l', G, 'fasce', dens=1.1, angolo=80, inverti=True); ZZ = np.repeat(z[:, None], 31, 1).ravel(); s.att['tav'] = np.stack([np.tile(a, nz), ZZ], 1); pal = liscio(.15, .115, ZZ) * .6; mescola(s, {'calf_l': 1 - pal, 'foot_l': pal}); L.append(s); ts = bvh_pezzi(s)
    centro = lambda q: ax(q) + V(0, np.interp(q, K[:, 0], K[:, 4]), 0); rad = lambda q, t: float(gambe.ell(np.array([t]), *[np.array([np.interp(q, K[:, 0], K[:, i])]) for i in (1, 2, 3, 3)])[0])
    # schiniere: una penna lunga d'argento sul davanti, con il ginocchio a becco
    nu, nv = 15, 30; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); H = disegni.campiona(rilievi.ala()['h'], nv, nu); alto, basso = .562 if ricca() else .535, .175
    for j in range(nv):
        q = alto + (basso - alto) * W[j, 0]; ap = float(interp(W[j, 0], [0, .10, .24, .5, .8, 1], [.25, .85, .98, .86, .66, .45])) * (1.12 if ricca() else .92)
        for i in range(nu): t = U[j, i] * ap; r = rad(np.clip(q, .12, .515), t) + .011 + .034 * liscio(.475, .515, q) * (1 - .5 * U[j, i] ** 2) + .016 * H[j, i] + .008 * max(0, 1 - abs(U[j, i]) * 2.2); G[j, i] = centro(np.clip(q, .12, .515)) * V(1, 1, 0) + V(0, 0, q) + V(math.sin(t), -math.cos(t), 0) * r
    p = griglia('schiniere_l', G, 'piastra_ala', dens=1.7, angolo=42, inverti=True); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); ritaglia(p, interp(W.ravel(), [0, .05, .9, 1], [.35, 1.02, 1.02, .12]) - np.abs(U.ravel())); L.append(fissa(doppio(p, .004), 'calf_l'))
    for nome, q0, la in (('cinghia_l', .430, .017), ('cinghiab_l', .285, .014)):
        A_ = np.linspace(-math.pi, math.pi, 28, endpoint=False); Pp = np.array([centro(q0) * V(1, 1, 0) + V(0, 0, q0) + V(math.sin(t), -math.cos(t), 0) * (rad(q0, t) + .003) for t in A_]); L.append(fissa(nastro(nome, Pp, la, ts, 'cuoio_n', alto=.0055, dentro=.0, nu=3, chiuso=True, dens=.9), 'calf_l'))
    # stivale morbido: la tomaia e la suola del Guerriero, più magre e senza ferro
    for q in gambe.scarpa(c):
        if q.nome in ('tomaia_l', 'suola_l', 'sotto_l'): x0 = interp(q.v[:, 1], [-.225, -.12, .08], [.209, .214, .204]); q.v[:, 0] = x0 + (q.v[:, 0] - x0) * .86; q.v[:, 2] *= interp(q.v[:, 1], [-.20, -.10, 0], [.80, .84, 1.]); q.v[:, 1] = np.where(q.v[:, 1] < -.10, -.10 + (q.v[:, 1] + .10) * .87, q.v[:, 1]); q.mat = {'tomaia_l': 'stivale', 'suola_l': 'suola', 'sotto_l': 'suola'}[q.nome]; L.append(q)
    for p in L: pz.append(p)
    for p in L: pz.append(p.specchia(p.nome[:-2] + '_r'))

# ------------------------------------------------------------------ avambracci e mani
RB = [(1.00, .056), (1.10, .0560), (1.16, .0545), (1.3, .0495), (1.5, .0435), (1.7, .0380), (1.86, .0345), (2.0, .035)]
def bracciali(c, pz):
    A, B = c.ossa['lowerarm_l'][0], c.ossa['hand_l'][0]; d = norm(B - A); Lg = np.linalg.norm(B - A); av = norm(V(0, -1, 0) - d * (d @ V(0, -1, 0))); fu = np.cross(d, av); fu = -fu if fu[0] < 0 else fu; c.avamb = (A, d, Lg, fu, np.cross(d, fu)); K = np.array(RB); T = np.linspace(1.14, 1.98, 18); a = np.linspace(-math.pi, math.pi, 25); R = np.interp(T, K[:, 0], K[:, 1]) + .0025 * np.abs(np.sin((T - 1.14) * 21))[:]
    C = A + d * Lg * (T - 1)[:, None]; dire = av * np.cos(a)[:, None] + fu * np.sin(a)[:, None]
    def pesi_av(p): t = ((p.v - A) @ d) / Lg; m = liscio(.90, 1.06, t) * .75; p.pesi = {'lowerarm_l': 1 - m, 'hand_l': m}; return p
    b = griglia('bracciale_l', C[:, None] + dire[None] * R[:, None, None], 'bracciale', dens=1.2, angolo=70); b.att['tav'] = np.stack([np.repeat((T - T[0]) / (T[-1] - T[0]), 25), np.tile(a / (2 * math.pi) + .5, 18)], 1); orienta(b, np.tile(dire, (18, 1))); L = [pesi_av(b)]
    nu, nv = 17, 34; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); H = disegni.campiona(rilievi.ala()['h'], nv, nu); G = np.zeros((nv, nu, 3)); mez = interp(W[:, 0], [0, .08, .28, .55, .85, 1], [.35, .80, 1.0, .88, .80, .45]) * (1.1 if ricca() else .82); t0, t1 = (.96, 1.96) if ricca() else (1.12, 1.92)
    for j in range(nv):
        t = t0 + (t1 - t0) * W[j, 0]; r0 = np.interp(t, K[:, 0], K[:, 1]) + .006 + .012 * liscio(1.12, .96, t); o = A + d * Lg * (t - 1)
        for i in range(nu): u = U[j, i]; q = u * mez[j] + .30; G[j, i] = o + (fu * math.cos(q) + av * math.sin(q)) * (r0 + .005 * max(0, 1 - abs(u) * 1.6) + .015 * H[j, i])
    p = griglia('ala_l', G, 'piastra_ala', dens=1.8, angolo=50); p.att['uw'] = np.stack([U.ravel(), W.ravel()], 1); orienta(p, np.tile(fu, (len(p.v), 1))); ritaglia(p, interp(W.ravel(), [0, .06, .92, 1], [.3, 1.02, 1.02, .10]) - np.abs(U.ravel())); L.append(pesi_av(doppio(p, .004)))
    H0, _ = c.ossa['hand_l']; M = c.ossa['middle_01_l'][0]; dm = norm(M - H0); Lm = np.linalg.norm(M - H0); lat = norm(c.ossa['index_01_l'][0] - c.ossa['pinky_01_l'][0]); lat = norm(lat - dm * (lat @ dm)); su = np.cross(lat, dm); su = -su if su @ fu < 0 else su; c.mano = (H0, dm, Lm, lat, su)
    pz += L; pz += [p.specchia(p.nome[:-2] + '_r') for p in L]
def spallacci(c, pz):
    """Solo nella versione ricca: tre piume d'argento una sull'altra sulla spalla sinistra. A destra niente, il braccio che lancia resta libero."""
    if not ricca(): return
    Tf, A, D, av, fu = braccia.asse(c); I = lambda M, T: np.array([np.interp(T, Tf, M[:, k]) for k in range(3)]); K = np.array(braccia.RAGGI); H = rilievi.ala()['h']
    for k, (t0, t1, sp, fuori) in enumerate(((.16, .46, .84, .032), (-.02, .32, .96, .038), (-.24, .16, 1.10, .044))):
        nu, nv = 19, 12; G = np.zeros((nv, nu, 3)); U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); Hc = disegni.campiona(H[int(H.shape[0] * .30):int(H.shape[0] * .98)], nv, nu)
        for j in range(nv):
            for i in range(nu): u = U[j, i]; T = t0 + (t1 - t0) * W[j, 0] * (1 - .30 * u * u); q = u * sp * 1.25 + 1.35; r = float(gambe.ell(np.array([q]), *[np.array([np.interp(T, K[:, 0], K[:, m])]) for m in range(1, 5)])[0]) * .95 + fuori + .010 * W[j, 0] ** 2 + .012 * Hc[j, i] - .012 * liscio(.25, 0, W[j, 0]); G[j, i] = I(A, T) + V(0, 0, .012) + (norm(I(av, T)) * math.cos(q) + norm(I(fu, T)) * math.sin(q)) * r
        p = griglia(f'piuma{k}', G, 'piastra_piuma', dens=1.7, angolo=45); p.att['uw'] = np.stack([U.ravel(), .30 + .68 * W.ravel()], 1); orienta(p, np.tile(norm(V(.8, 0, .6)), (len(p.v), 1))); ritaglia(p, interp(np.abs(U.ravel()), [0, .3, .6, .85, 1], [1.02, .92, .84, .66, .40]) - W.ravel()); p = doppio(p, .004); mescola(p, {'upperarm_l': .72, 'clavicle_l': .28}); pz.append(p)

# ------------------------------------------------------------------ armi al fodero, faretra
def _lungo(nome, P, rx, ry, mat, su, ns=10, **k):
    p = tubo(nome, P, rx, mat, ns=ns, schiaccia=ry, su=su, **k); s = np.repeat(np.linspace(0, 1, len(P)), ns + 1); p.att['uv'] = np.stack([np.tile(np.linspace(0, 1, ns + 1), len(P)), s], 1); return p
def pugnali(c, pz):
    """Due pugnali incrociati dietro la vita, impugnature che spuntano dai due fianchi: si vedono anche da davanti."""
    for k, s in (('l', 1), ('r', -1)):
        y0 = .172 + .020 * (s < 0); a, b = V(-.115 * s, y0 - .022, 1.110), V(.108 * s, y0 - .006, 1.196); d = norm(b - a); q = np.linspace(0, 1, 14); arc = V(0, .014, -.012) * (np.sin(q * np.pi))[:, None]; F = a + (b - a) * q[:, None] + arc; su = V(0, 1, 0); w = interp(q, [0, .03, .12, .85, .90, 1], [.004, .010, .0165, .0195, .0225, .0225]); L = [_lungo('fodero_' + k, F, w, .46, 'fodero', np.cross(d, su), dens=1.2, angolo=50)]
        q2 = np.linspace(0, 1, 9); E = b + d * (.012 + .118 * q2)[:, None] + V(0, -.004, .006) * (q2 ** 2)[:, None]; L.append(_lungo('manico_' + k, E, interp(q2, [0, .2, .55, .9, 1], [.0120, .0125, .0140, .0120, .0125]), .72, 'manico', np.cross(d, su), dens=1.2, angolo=70))
        g = np.linspace(-1, 1, 11); up = norm(np.cross(d, su)); Gu = b + d * (.006 + .012 * np.abs(g) ** 1.5)[:, None] + up * (g * .034)[:, None]; L.append(_lungo('guardia_' + k, Gu, interp(np.abs(g), [0, .8, 1], [.0075, .0050, .0015]), 1.2, 'argento', su, ns=6, dens=1.0, angolo=50)); po = E[-1] + d * np.array([-.004, .004, .014, .021, .024])[:, None]; L.append(_lungo('pomo_' + k, po, [.0115, .0150, .0140, .0080, .0010], .8, 'argento', su, ns=8, dens=1.0, angolo=50))
        for p in L:
            mescola(p, {'pelvis': .55, 'spine_01': .45})
            if s < 0: p.gemello = da(pz, p.nome[:-1] + 'l'); p.uv = p.uv / p.uv.max(0) * p.gemello.uv.max(0)
            pz.append(p)
def faretra(c, pz):
    """Leggera, di cuoio, sulla schiena a tracolla: tutti i suoi pezzi si chiamano faretra_* e si possono togliere insieme."""
    a, b = V(.075, .185, 1.215), V(-.118, .180, 1.560); q = np.linspace(0, 1, 9); P = a + (b - a) * q[:, None]; d = norm(b - a); f = _lungo('faretra_corpo', P, interp(q, [0, .04, .12, .92, 1], [.020, .034, .037, .046, .049]), .72, 'faretra', V(1, 0, .5), ns=12, dens=1.0, angolo=40); L = [f, _lungo('faretra_dentro', P[::-1][:3] - d * .004, [.044, .040, .030], .72, 'nero', V(1, 0, .5), ns=12, dens=.3)]; L[-1].f = [q_[::-1] for q_ in L[-1].f]
    x = norm(np.cross(d, V(0, 1, 0))); y = np.cross(d, x)
    for i, (u, v, h) in enumerate(((-.020, .010, .135), (.004, -.012, .155), (.022, .008, .125), (-.006, .016, .165), (.014, -.002, .175))):
        o = b + x * u + y * v; t = o + d * h + x * u * .5; s = _lungo(f'faretra_asta{i}', np.array([o - d * .05, t]), .0034, 1, 'asta', x, ns=5, dens=.4); L.append(s)
        for j in range(3):
            an = j * 2 * math.pi / 3 + i; e = x * math.cos(an) + y * math.sin(an); w = np.linspace(0, 1, 5); pr = np.array([.002, .015, .017, .014, .004]); C = t - d * (.006 + .062 * (1 - w))[:, None]; pen = griglia(f'faretra_penna{i}{j}', np.stack([C, C + e * pr[:, None] + d * (.010 * w)[:, None]], 1), 'penna', dens=.7, doppia=True); pen.att['uv'] = np.stack([np.tile([0, 1], 5), np.repeat(w, 2)], 1)
            if i or j: pen.gemello = next(z for z in L if z.nome == 'faretra_penna00'); pen.uv = pen.uv / pen.uv.max(0) * pen.gemello.uv.max(0)
            L.append(pen)
        if i: s.gemello = next(z for z in L if z.nome == 'faretra_asta0'); s.uv = s.gemello.uv.copy()
    t = c.t_gilet; k = curva([(-.120, .10, 1.54), (-.150, .02, 1.575), (-.128, -.08, 1.53), (-.050, -.14, 1.42), (.050, -.14, 1.32), (.120, -.09, 1.25), (.150, .0, 1.215), (.110, .10, 1.21)], 40); s = nastro('faretra_tracolla', vicino(t, k)[0], .020, t, 'cuoio_n', alto=.0165, dentro=-.006, nu=3, dens=.9); s.pesi = c.pesi(s.v); fissi = [p for p in L]; [fissa(p, 'spine_03') for p in fissi]; pz += fissi + [s]

# ------------------------------------------------------------------ cappuccio abbassato e maschera
def _anelli(TH, tab, m):
    """tab: per ogni angolo da davanti (0) a dietro (pi) una lista di (raggio, quota) dal collo in fuori; interpola morbido."""
    k = np.array(sorted(tab)); M = np.array([tab[q] for q in k]); w = np.abs(TH); out = np.zeros((m, len(TH), 2)); s = np.linspace(0, M.shape[1] - 1, m)
    for i, a in enumerate(w):
        j = min(np.searchsorted(k, a, 'right') - 1, len(k) - 2); t = (a - k[j]) / (k[j + 1] - k[j]); t = t * t * (3 - 2 * t); P = M[j] * (1 - t) + M[j + 1] * t; Q = curva(P, m); out[:, i] = Q
    return out
def rientra(c, pz):
    """Le spalle nascoste dal cappuccio rientrano di poco più di un centimetro: non bucano la stoffa nemmeno quando si muove."""
    for p in pz:      # l'isola del volto si porta dietro due pezzetti di pelle dell'inguine: via
        if p.nome == 'testa': p.f = [q for q in p.f if p.v[list(q), 2].min() > 1.40]; pulisci(p)
    p = da(pz, 'scollo'); N = normali_unite(p.v, p.f); x, y, z = p.v.T; r = np.hypot(x, y - .01); p.v = p.v - N * (.014 * liscio(.060, .080, r) * liscio(1.47, 1.51, z) * liscio(1.625, 1.605, z))[:, None]
def cappuccio(c, pz):
    """Il cappuccio sta giù: davanti è uno scialle che copre la gola, dietro cade a sacca. Pieghe vere, scolpite nella rete."""
    n, m = 65, 23; TH = np.linspace(-math.pi, math.pi, n); g = 1.0 if not ricca() else .86
    tab = {0.: [(.070, 1.570), (.082, 1.596), (.100, 1.592), (.116, 1.560), (.128, 1.515), (.136, 1.470), (.139, 1.435)], .8: [(.066, 1.575), (.082, 1.606), (.104, 1.602), (.124, 1.572), (.142, 1.530), (.154, 1.500), (.160, 1.475)],
           1.6: [(.064, 1.590), (.080, 1.628), (.104, 1.628), (.130, 1.600), (.146, 1.572), (.160, 1.558), (.168, 1.542)], 2.4: [(.066, 1.600), (.082, 1.650), (.112, 1.655), (.148, 1.625), (.172, 1.575), (.180, 1.520), (.172, 1.470)], math.pi: [(.070, 1.600), (.086, 1.655), (.120, 1.665), (.164, 1.625), (.186, 1.550), (.182, 1.460), (.150, 1.385)]}
    R = _anelli(TH, tab, m); r, z = R[..., 0], R[..., 1]; v = np.linspace(0, 1, m)[:, None]; w = np.abs(TH)[None]
    z = 1.60 + (z - 1.60) * (1 if not ricca() else np.where(z < 1.60, .80, .9)); r = r * (1 if not ricca() else .97)
    # pieghe: davanti pendono a V dalla gola, sui lati girano intorno al collo; creste tonde e valli strette, mai uguali
    fa = v * 21 + 3.4 * np.cos(TH[None]) + .9 * np.sin(TH[None] * 3 + 1) + .7 * np.sin(TH[None] * 7); cre = 1 - np.abs(np.sin(fa / 2)) ** .8 * 0 - 1 + np.sqrt(np.sin(fa / 2) ** 2 + .015); pie = cre * liscio(.05, .22, v) * liscio(1.02, .75, v) * (.65 + .35 * np.sin(TH[None] * 2.3 + v * 5)); gio = .5 + .5 * np.sin(TH[None] * 9 + 2 * np.sin(TH[None] * 2)); pie = pie + .55 * gio * liscio(.62, 1, v); y0 = .012 - .010 * (1 - v)
    G = np.stack([np.sin(TH)[None] * r, y0 - np.cos(TH)[None] * r, z], -1); t = bvh_pezzi(*[p for p in pz if p.nome.startswith(('giacca', 'bavero', 'manica', 'scollo', 'faretra_tracolla'))])
    for j in range(m):
        for i in range(n):
            if j < 1: continue
            o = V(0, .010, G[j, i, 2]); d = G[j, i] - o; L = np.linalg.norm(d); d = d / L; h = raggio(t, o, d, maxd=.35, ultimo=True); G[j, i] = o + d * max(L, (h or 0) + (.009 + .006 * (1 - v[j, 0]))) + d * .021 * pie[j, i]
    G[1:-1] = (G[:-2] + 6 * G[1:-1] + G[2:]) / 8
    G[:, -1] = G[:, 0]; p = griglia('cappuccio', G, 'cappuccio', dens=1.15, angolo=180); orienta(p, (G - V(0, .012, 1.56)).reshape(-1, 3)); p.att['uv'] = np.stack([np.tile((TH + math.pi) / (2 * math.pi), m), np.repeat(v[:, 0], n)], 1); p.att['pie'] = pie.reshape(-1, 1)
    q = p.att['uv'][:, 1]; su_ = liscio(.45, .10, q); W = c.pesi(p.v); W = {k: x * .35 for k, x in W.items()}; W['spine_03'] = W.get('spine_03', 0) + .65 * (1 - .55 * su_); W['neck_01'] = W.get('neck_01', 0) + .65 * .55 * su_; p.pesi = W; f = fodera(p, .005, 'cappuccio_dentro', 'fodera', .35); pz += [p, f]
def maschera(c, pz):
    """Copre naso, bocca e mento. 'a': stoffa morbida che gira dietro la nuca; 'b': mezza maschera d'argento a becco di rondine su una fodera scura."""
    ts = c.t; n, m = 61 if not ricca() else 41, 20; giro = math.pi if not ricca() else 1.42; TH = np.linspace(-giro, giro, n); w = np.abs(TH); C = V(0, -.035, 0); G = np.zeros((m, n, 3))
    zt = interp(w, [0, .10, .30, .62, 1.05, 1.45, 2.0, 2.6, math.pi], [1.7200, 1.7185, 1.7085, 1.7005, 1.7030, 1.7000, 1.690, 1.688, 1.688]) if not ricca() else interp(w, [0, .10, .28, .60, 1.0, 1.42], [1.7235, 1.7200, 1.7050, 1.6950, 1.7070, 1.7230])
    zb = interp(w, [0, .6, 1.2, 2.0, math.pi], [1.592, 1.592, 1.600, 1.612, 1.612]) if not ricca() else interp(w, [0, .25, .6, 1.0, 1.42], [1.6210, 1.6240, 1.6340, 1.6560, 1.7000])
    R = np.zeros((m, n))
    for i, t in enumerate(TH):
        d = V(math.sin(t), -math.cos(t), 0)
        for j, q in enumerate(np.linspace(0, 1, m)):
            z = zt[i] + (zb[i] - zt[i]) * q; h = ts.ray_cast(Vector(C + d * .35 + V(0, 0, z)), Vector(-d), .35); R[j, i] = .35 - h[3] if h[0] is not None else .06
    # la stoffa è tesa: scavalca le labbra e il solco sotto il naso, sotto il mento scende verso il collo
    R0 = R.copy(); Q = np.pad(R, 1, 'edge'); Q = np.max([Q[1 + i:m + 1 + i, 1 + k:n + 1 + k] for i in (-1, 0, 1) for k in (-1, 0, 1)], 0); R = .6 * Q + .4 * R; dz = (zt - zb) / (m - 1); pend = .95 * liscio(1.15, .35, w) + 2.6 * liscio(.35, 1.15, w)
    for j in range(1, m): R[j] = np.maximum(R[j], R[j - 1] - dz * (pend if not ricca() else .75))
    for _ in range(3): R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
    R = np.maximum(R, R0 + .0012)      # il naso e il mento non bucano mai la stoffa
    v = np.linspace(0, 1, m)[:, None]
    if ricca(): sp = .0060 + .015 * np.clip(1 - np.abs(TH)[None] / (.030 + .20 * np.clip(1 - v / .70, 0, 1)), 0, 1) * liscio(.80, .55, v) + .0040 * np.exp(-((np.abs(TH)[None] - .52 - .5 * v) / .10) ** 2) + .003 * (v < .06)
    else: sp = .0045 + .0032 * np.sin(v * 17 + 3.0 * np.abs(TH)[None] + 1.2 * np.sin(TH[None] * 2 + .6)) * liscio(.15, .9, np.abs(TH))[None] * np.sin(np.pi * v) + .0020 * np.sin(v * 26 + 5 * np.cos(TH[None])) * v
    for i, t in enumerate(TH):
        d = V(math.sin(t), -math.cos(t), 0)
        for j in range(m): G[j, i] = C + d * (R[j, i] + sp[j, i] + .003) + V(0, 0, zt[i] + (zb[i] - zt[i]) * v[j, 0])
    if not ricca(): G[:, -1] = G[:, 0]
    p = griglia('maschera', G, 'piastra_maschera' if ricca() else 'maschera', dens=2.2, angolo=180 if not ricca() else 45); orienta(p, (G - C - V(0, 0, 1) * G[..., 2:]).reshape(-1, 3)); p.att['tav'] = np.stack([np.tile(TH, m), np.repeat(v[:, 0], n)], 1); z = p.v[:, 2]; k = liscio(1.625, 1.598, z) * .7 * (not ricca()); mescola(p, {'head': 1 - k, 'neck_01': k})
    if ricca():
        pz.append(doppio(p, .0035)); 
        for s, no in ((1, 'laccio_l'), (-1, 'laccio_r')):      # due cordoni rossi che passano sotto le orecchie e chiudono dietro
            P = []
            for t in np.linspace(1.36, math.pi, 14): d = V(math.sin(t) * s, -math.cos(t), 0); z = 1.710 - .010 * math.sin((t - 1.36) * 1.7); h = ts.ray_cast(Vector(C + d * .35 + V(0, 0, z)), Vector(-d), .35); P.append(C + d * ((.35 - h[3] if h[0] is not None else .08) + .004) + V(0, 0, z))
            q = fissa(tubo(no, np.array(P), .0034, 'cordone', ns=5, dens=.7), 'head')
            if s < 0: q.gemello = da(pz, 'laccio_l'); q.uv = q.gemello.uv.copy()
            pz.append(q)
        # sotto la piastra la stoffa scura copre mento e gola
        k_ = VAR
    else: pz.append(p)
def cosciale(c, pz):
    """Due cinghie sulla coscia destra con un astuccio piatto e tre lame da lancio."""
    t = c.t_cal; cx, cy = -.122, -.004; L = []
    for i, z in enumerate((.826, .760)):
        th = np.linspace(-math.pi, math.pi, 32, endpoint=False); P = np.array([V(cx, cy, z + .006 * math.sin(a)) + V(math.sin(a), -math.cos(a), 0) * (raggio(t, V(cx, cy, z), (math.sin(a), -math.cos(a), 0), maxd=.2) or .1) for a in th])
        for _ in range(3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
        L.append(nastro(f'coscia{i}', P, .020, t, 'cuoio_n', alto=.0060, dentro=.0, nu=3, chiuso=True, dens=.9))
    a = -1.25; d = V(math.sin(a), -math.cos(a), 0); r0 = raggio(t, V(cx, cy, .793), d, maxd=.2) or .1; o = V(cx, cy, 0) + d * (r0 + .017); la = V(-d[1], d[0], 0)
    q = np.linspace(0, 1, 8); L.append(_lungo('astuccio', o + V(0, 0, .848) + V(0, 0, -.135) * q[:, None], interp(q, [0, .05, .8, .95, 1], [.036, .040, .036, .028, .004]), .30, 'astuccio', la, ns=12, dens=1.2, angolo=50))
    for i in (-1, 0, 1):
        q = np.linspace(0, 1, 6); L.append(_lungo(f'lama{i + 1}', o + la * i * .021 + V(0, 0, .842) + V(0, 0, .050) * q[:, None], [.0045, .0045, .0052, .0045, .0090, .0085], .55, 'argento', la, ns=6, dens=.8, angolo=50))
    for p in L: mescola(p, {'thigh_r': 1.0}); pz.append(p)
