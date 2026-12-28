"""La veste della Sciamana: seta avorio incrociata sul petto, maniche larghissime, gonna a strati, fascia alta corallo con nastri lunghi e campanelle d'ottone. Fermaglio: il fiore a otto petali.
'a' sobria: due strati, un giro di campanelle al fianco. 'b' ricca: stola leggera sulle braccia, sopraveste corallo, colletto d'oro, gonna a tre strati con la gru ricamata grande."""
from cucito import *
PELLE_SOTTO = None
LEI = comune.DONNA; POLSO = .14 if LEI else .16
def torace(c, pz):
    global PELLE_SOTTO
    PELLE_SOTTO = giacca_chiusa(c, pz, lambda z: interp(z, [1.415, 1.46, 1.52, 1.58, 1.60], [-.05, .016, .046, .066, .070]), 1.592, .009); t = c.t_gilet; su = lambda P: vicino(t, np.asarray(P, float))[0]
    L = [(-.004, .078, 1.590), (.036, .068, 1.592), (.062, .034, 1.590), (.068, -.020, 1.580), (.068, -.070, 1.552), (.060, -.118, 1.505), (.034, -.142, 1.445), (.000, -.15, 1.385), (-.040, -.145, 1.320), (-.078, -.13, 1.255), (-.100, -.11, 1.200)]
    for nome, m, n, h, la, mat in (('sottocollo_r', V(-1, 1, 1), 24, .0060, .030, 'collo_corallo'), ('sottocollo_l', V(1, 1, 1), 24, .0075, .030, 'collo_corallo'), ('bavero_r', V(-1, 1, 1), 30, .0100, .046, 'bavero'), ('bavero_l', V(1, 1, 1), 34, .0155, .046, 'bavero')):
        q = np.array(L if nome == 'bavero_l' else L[:9] if nome[0] == 'b' else L[:8]) * m; q = q - (V(.018, 0, .0) * m if nome[0] == 's' else 0); Q = curva(q, n); Q = su(Q); b = nastro(nome, Q, la, t, mat, alto=h, dentro=.0, nu=5, bombato=.0025, dens=1.4)
        if nome == 'bavero_r': b.gemello = None
        pz.append(W_(c, b))
def braccia_(c, pz):
    """Manica larga: stretta sulla spalla, dal gomito si apre a campana verso il basso e la mano esce dal bordo ricamato. Il lato lungo sta dietro: quando il braccio va avanti, pende giù."""
    A_ = 1.0 if LEI else .86; R = RICCA(); P7, P34 = (.013, .0050) if LEI else (.007, .0022)      # pieghe: lungo la campana, e di traverso dalla spalla al gomito
    def giro(T, a, B): k = np.clip((T - .42) / 1.50, 0, 1) ** 1.65; g = np.exp(-((np.abs(a) - math.pi) / 1.15) ** 2); pie = np.sin(a * 7 + 2.2 * np.sin(T * 2)) * P7 * k + np.sin(T * 34 + 2 * np.sin(a * 2)) * P34 * liscio(1.2, .8, T); return B * (1 - .25 * k) * (1 - .10 * liscio(.50, .05, T)) + .0055 + A_ * k * (.055 + .150 * g * (1.12 if R else 1)) + pie
    m = manica(c, 'manica_l', 'manica', 1.93, giro, nt=30, na=37, dens=1.0, dietro=.022); f = fodera_manica(m, .011, 'manica_dentro_l', 'fodera_corallo', 1.40)
    s = manica(c, 'sottomanica_l', 'sottomanica', 2.03, lambda T, a, B: B * (.96 - POLSO * liscio(1.30, 1.95, T)) + .0045 + .0016 * np.sin(T * 60), T0=1.35, nt=11, na=19, dens=1.0); coppia(pz, m, f, s)
def gambe_(c, pz):
    abiti.pantaloni(c, pz); r0, rilievi.ala = rilievi.ala, simboli.fiore; q = []
    try: abiti.gamba(c, q); abiti.bracciali(c, q)
    finally: rilievi.ala = r0
    pz += [p for p in q if not p.nome.startswith(('schiniere', 'cinghia', 'ala_', 'bracciale_', 'fibbia', 'cinturino_a', 'cinturino_b', 'puntale', 'tallone'))]
def vita(c, pz):
    t = c.t_gilet; k = W_(c, nastro('fascia', anello(t, 1.182, 60, piu=lambda th: .004 * math.cos(th)), .138, t, 'obi', alto=.010, nu=9, chiuso=True, bombato=.005, dens=1.15)); pz.append(k); c.t_cor = bvh_pezzi(k)
    for i, (z, lu) in enumerate(((1.196, .013), (1.166, .008)) if RICCA() else ((1.182, .012),)): pz.append(W_(c, nastro(f'cordone{i}', anello(c.t_cor, z, 60, piu=lambda th: .004 * math.sin(th * 2 + i)), lu, c.t_cor, 'cordone', alto=.004, dentro=.0, nu=3, chiuso=True, bombato=.004, dens=1.)))
    c.t_cin = bvh_pezzi(*[p for p in pz if p.nome.startswith(('fascia', 'cordone'))]); pz.append(W_(c, medaglia(c, 'corolla', simboli.corolla(), .0, 1.184, .100 if RICCA() else .078, c.t_cin, 'corolla', rilievo=.18, n=40)))
def gonne(c, pz):
    R = RICCA(); tc = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'fasce', 'risvolto'))]); L = LEI; co = lambda z: interp(z, [.20, .55, .90, 1.05], [.50, .62, .64, .45]); po = lambda z: interp(z, [.18, .50], [.42, .0]); lun = .160 if L else .300; ap = .235 if L else .180
    s = gonna(c, 'sottana', 'falda_sotto', 1.130, lun, ap, 9, .013, tc, marg=.012, nu=73, nv=19, coscia=co, polpaccio=po, base=(.132, .108)); pz.append(s); t2 = bvh_pezzi(s, *[p for p in pz if p.nome.startswith('calzone')])
    # sopra: due teli che si aprono davanti in diagonale e dietro si toccano
    cn = lambda s: lambda u, v, th: np.minimum(interp(u if s > 0 else 1 - u, [0, .25, .7, 1], [.70, .86, 1.0, .98]) - v + .003, ((u if s > 0 else 1 - u) - (.20 if s > 0 else .12) * v ** 1.3 + .004) * 2)
    T = [gonna(c, n, 'falda_seta', 1.138, lun + .055, ap + (.036 if L else .026), 10, .034 if L else .015, t2, marg=.030 if L else .016, a0=a, a1=b, nu=43, nv=19, contorno=cn(q), coscia=co, polpaccio=po, fase=.8) for n, a, b, q in (('gonna_sx', -.16, 3.16, 1), ('gonna_dx', -3.16, .10, -1))]
    for p in T: intero(p); f = fodera(p, .006, p.nome + '_dentro', 'fodera_corallo', .5); stira(f, 3); pz += [p, f]
    t3 = bvh_pezzi(s, *T)
    g = gonna(c, 'grembiule', 'falda_gru', 1.142, .520 if L else .560, ap * .70, 7, .008 if L else .004, t3, marg=.021, a0=-.42, a1=.42, nu=17, nv=16, contorno=lambda u, v, th: interp(u, [0, .5, 1], [.90, 1.0, .90]) - v + .003, coscia=co); f = fodera(g, .005, 'grembiule_dentro', 'fodera_corallo', .5); pz += [g, f]
    if R:      # terzo strato corto a petali, corallo
        for i, (a, b) in enumerate(((.42, 1.42), (1.36, 2.36), (2.30, 3.14))):
            q = gonna(c, f'petalo{i}_l', 'falda_petalo', 1.146, .800, .105, 5, .006, t3, marg=.022, a0=a, a1=b, nu=15, nv=11, contorno=lambda u, v, th: 1.02 - np.abs(2 * u - 1) ** 2.4 * .42 - v, coscia=co); coppia(pz, q)
    c.t_gon = bvh_pezzi(*[p for p in pz if p.nome.startswith(('gonna_', 'grembiule', 'sottana', 'petalo')) and 'dentro' not in p.nome])
def nastri(c, pz):
    """Il fiocco dietro la vita con due nastri lunghi; davanti, dal fianco sinistro, il cordone con le campanelle."""
    un = lambda pu: lambda u, v: np.minimum(1.0 - v - pu * np.abs(u - .5) * 2 + .002, 1); L = .82 if LEI else .72
    for i, (x, lu, m) in enumerate(((.040, L, 'nastro'), (-.044, L * .90, 'nastro'), (.074, L * .66, 'nastro_oro'))): q = telo(c, f'nastro{i}', m, [(x - .026, .134, 1.180), (x, .138, 1.180), (x + .026, .134, 1.180)], lu, 20, 6, .030, un(-.05), 'rosso', 3, urto=c.t_gon, marg=.012 + .005 * i, svasa=.55, pieghe=(.8, .013), dens=1., alfa=True, ossa=False, apre=.14 + .05 * i, fase=i * 1.7); corona(q, lambda z: 0 * z, fermo=1.13); pz.append(q)
    n0 = V(0, .158, 1.186); B = []      # fiocco: quattro anse e il cuore
    for s, a, k in ((1, .42, 1.), (-1, .42, 1.), (1, -.30, .80), (-1, -.30, .80)): q = np.linspace(0, 2 * math.pi, 17); B.append(tubo('fiocco', n0 + V(1, 0, 0) * (s * k * (.046 + .046 * np.cos(q + math.pi)))[:, None] + V(0, 0, 1) * (k * .026 * np.sin(q) + a * k * .046 * (1 - np.cos(q)) / 2)[:, None] + V(0, 1, 0) * (.010 + .012 * np.sin(q / 2) + .006 * np.sin(q))[:, None], .0105, 'obi', ns=6, schiaccia=2.1, su=V(0, 1, 0)))
    r_ = np.linspace(0, 1, 7); B.append(tubo('fiocco', n0 + V(0, .022, 0) + V(0, 0, 1) * (.024 - .048 * r_)[:, None], .018 * np.sqrt(np.clip(1 - (2 * r_ - 1) ** 2 * .75, 0, 1)), 'obi', ns=9)); g = unisci('fiocco', B); g.dens = .8; pz.append(mescola(g, {'spine_01': .5, 'pelvis': .5}))
    # campanelle: lungo le tre ossa dei capi della corda, davanti ai fianchi
    capi = [('l', (.100, -.128, 1.150), .175, 3), ('l', (.122, -.112, 1.150), .125, 2)] + ([('r', (-.104, -.126, 1.150), .150, 3), ('r', (-.124, -.110, 1.150), .105, 2)] if RICCA() else [])
    for i, (l, o, lu, nc) in enumerate(capi):
        v_ = np.linspace(0, 1, 12); P = V(*o) + V(0, 0, -1) * (v_ * lu)[:, None]
        for j in range(12): h = raggio(c.t_gon, (0, 0, P[j, 2]), P[j] * V(1, 1, 0), maxd=.5, ultimo=True) or 0; r = np.hypot(*P[j, :2]); P[j, :2] *= max(r, h + .013) / r
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; L_ = [tubo(f'filo{i}', P, .0032, 'cordone', ns=5, dens=1.)]; d = norm(P[-1] - P[-4]); w = np.clip((P[0][2] - P[:, 2]) / (lu + .02), 0, 1)
        for k in range(nc): o_ = P[-1] - V(0, 0, .016) if k == 0 else P[-1 - 4 * k] + norm(P[-1 - 4 * k] * V(1, 1, 0)) * .013 - V(0, 0, .012); L_.append(campanella(f'camp{i}{k}', o_, .0150 if k == 0 else .0115))
        for p in L_:
            q = np.clip((P[0][2] - p.v[:, 2]) / (lu + .02), 0, 1); vestiti.pesi_catena(p, 'capo_' + l, 3, q)
            if p.nome.startswith('camp') and i + int(p.nome[-1]) > 0: b = next(z for z in pz + L_ if z.nome == 'camp00'); p.gemello = b; p.uv = p.uv / p.uv.max(0) * b.uv.max(0)
            pz.append(p)
def ornamenti(c, pz):
    if not RICCA(): return
    t = c.t_gilet; collo(c, pz, 'gorgiera', 'gorgiera', 'fodera_corallo', lambda w: interp(w, [0, .6, 1.4, math.pi], [1.500, 1.520, 1.560, 1.560]), lambda w: interp(w, [0, .6, 1.4, math.pi], [1.545, 1.560, 1.595, 1.600]), .30, lambda t_, w: .030 - .010 * t_)
def stola(c, pz):
    """Nella versione ricca: un velo lungo che passa dietro la schiena e scende dalle due parti."""
    if not RICCA(): return
    ur = bvh_pezzi(*[p for p in pz if p.nome.startswith(('giacca', 'fascia', 'fiocco', 'gonna_', 'nastro'))]); cima = [(.200, .010, 1.500), (.160, .070, 1.460), (.09, .10, 1.420), (0, .11, 1.405), (-.09, .10, 1.420), (-.160, .070, 1.460), (-.200, .010, 1.500)]
    mantellina(c, pz, 'stola', 'falda_velo', 'falda_velo2', cima, 1.02, lambda u, v: interp(u, [0, .14, .30, .5, .70, .86, 1], [.98, .90, .42, .26, .42, .90, .98]) - v + .003, ur, svasa=.45, apre=.10, nu=33, nv=24, pieghe=(3., .012), dens=.9)
def cuci(c, pz):
    torace(c, pz); braccia_(c, pz); gambe_(c, pz); vita(c, pz); gonne(c, pz); nastri(c, pz); ornamenti(c, pz); stola(c, pz)
    pz[:] = [p for p in pz if not p.nome.startswith('calzone')]      # sotto la gonna chiusa non si vedono: non devono bucarla. Le fasce si stringono al ginocchio dopo, sul file finito: stringi_fasce.mjs
