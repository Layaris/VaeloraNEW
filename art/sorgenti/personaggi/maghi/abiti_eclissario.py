"""La veste dell'Eclissario: giacca lunga d'antracite chiusa di lato, collo dritto, una spalla sola coperta di lame di luna, mantellina e falda asimmetriche. Fermaglio: la falena con l'eclissi.
'a' sobria: una spalla, mantellina fino al ginocchio. 'b' ricca: lame più grandi con la falce che sale, petto d'argento, mantello lungo a due punte, più ricamo."""
from cucito import *
from cucito import _lungo
PELLE_SOTTO = None
def scollo(z): return interp(z, [1.500, 1.545, 1.60], [-.05, .010, .030])
def torace(c, pz):
    global PELLE_SOTTO
    PELLE_SOTTO = giacca_chiusa(c, pz, scollo, sotto=1.122); t = c.t_gilet; su = lambda P: vicino(t, np.asarray(P, float))[0]
    # la chiusura scende dal collo verso il fianco sinistro: è il bordo d'argento che si legge da lontano
    Q = curva([(.004, -.10, 1.548), (.040, -.13, 1.505), (.074, -.14, 1.440), (.088, -.14, 1.360), (.084, -.13, 1.280), (.070, -.12, 1.200), (.058, -.12, 1.150)], 40); Q = su(Q); pz.append(W_(c, nastro('chiusura', Q, interp(np.linspace(0, 1, 40), [0, .2, 1], [.026, .034, .030]), t, 'chiusura', alto=.0062, dentro=.0, nu=5, bombato=.0020, dens=1.4)))
    for i, k in enumerate((8, 17, 26)):      # tre alamari a falce
        o = Q[k]; _, n = vicino(t, o[None]); n = n[0]; n = n if n[1] < 0 else -n; x = norm(np.cross(V(0, 0, 1), n)); a = np.linspace(.62, 2 * math.pi - .62, 13); P = o + n * .0095 + (x[None] * np.cos(a)[:, None] + np.cross(n, x)[None] * np.sin(a)[:, None]) * .0135; g = tubo(f'alamaro{i}', P, .0036 * np.sin(np.linspace(.12, math.pi - .12, 13)) + .0006, 'argento', ns=6, su=n, dens=1.4); g.gemello = next((p for p in pz if p.nome == 'alamaro0'), None)
        if g.gemello: g.uv = g.gemello.uv.copy()
        pz.append(W_(c, g))
    # cuciture verticali di taglio sartoriale: due nastri sottili dietro
    collo(c, pz, 'colletto', 'colletto', 'fodera_viola', lambda w: interp(w, [0, .5, 1.5, math.pi], [1.538, 1.556, 1.585, 1.590]), lambda w: interp(w, [0, .35, .9, 1.7, math.pi], [1.588, 1.600, 1.622, 1.648, 1.656]) + (.014 if RICCA() else 0) * liscio(.6, 1.6, w), .17, lambda t, w: .009 + .016 * t ** 1.4 + .004 * t * liscio(.9, .2, w), punta=.010)
def braccia_(c, pz):
    def giro(T, a, B): pie = np.sin(T * 46 + 2.2 * np.sin(a * 2)) * np.exp(-((T - 1.0) / .20) ** 2) * .0010 + np.sin(T * 24 + 1.5 * np.sin(a)) * .0018; return B * (.87 - .06 * liscio(.55, .05, T)) + .0030 * 1. + .0015 * np.exp(-((T - .95) / .3) ** 2) + pie * .8 - B * (.26 if comune.DONNA else .13) * liscio(1.02, 1.18, T)
    m = manica(c, 'manica_l', 'manica', 1.30, giro, nt=30); coppia(pz, m)
def vita(c, pz):
    t = c.t_gilet; k = W_(c, nastro('fascia', anello(t, 1.166, 56, piu=lambda th: .006 * math.cos(th)), .098, t, 'obi', alto=.009, nu=7, chiuso=True, bombato=.005, dens=1.1)); pz.append(k); c.t_cor = bvh_pezzi(k); pz.append(W_(c, nastro('cintura', anello(c.t_cor, 1.150, 60, piu=lambda th: .003 * math.cos(th)), .034, c.t_cor, 'cuoio_n', alto=.0055, dentro=.0, nu=4, chiuso=True, bombato=.002, dens=1.2)))
    c.t_cin = bvh_pezzi(k, pz[-1]); pz.append(W_(c, medaglia(c, 'falena', simboli.falena(), -.004, 1.166, .150 if RICCA() else .124, c.t_cin, 'falena')))
def gambe_(c, pz):
    abiti.pantaloni(c, pz)
    r0, rilievi.ala = rilievi.ala, simboli.lune
    try: abiti.gamba(c, pz); abiti.bracciali(c, pz)
    finally: rilievi.ala = r0
def spalla(c, pz):
    """Tre lame di luna una sull'altra, solo a sinistra: la destra, che tiene la spada, resta libera."""
    K = simboli.lune()['h'][:560]; pt = lambda lu: lambda u, v: np.minimum(interp(np.abs(u), [0, .25, .55, .8, 1], [1.02, .90, .72, .56, .34]) - v, 1.0 - np.abs(u) - .0 * v + .02) * lu; g = 1.12 if RICCA() else 1.0
    for k, (t0, t1, sp, fu) in enumerate(((.10, .58 * g, .84, .022), (-.06, .40 * g, .98, .031), (-.27, .22 * g, 1.14, .041))): pz.append(lama(c, f'lama{k}', 'piastra_luna', K, t0, t1, sp * g, fu, pt(1.), centro=1.30, cresce=.026))
    if RICCA():      # la falce che sale dalla spalla
        for i, (o, h, su_) in enumerate((((.190, .010, 1.585), .150, 1), ((.225, .020, 1.560), .105, 1))):
            q = np.linspace(0, 1, 15); P = V(*o) + V(1, .10, 0) * (.055 * np.sin(q * 2.1))[:, None] + V(0, 0, 1) * (h * q ** 1.1)[:, None] - V(1, 0, 0) * (.050 * q ** 2.2)[:, None]; g_ = tubo(f'falce{i}', P, .021 * np.sin(np.clip(.28 + q * .78, 0, 1) * math.pi) ** .8 + .0006, 'argento', ns=8, schiaccia=.26, su=V(1, 0, .3), dens=1.3, angolo=40); pz.append(mescola(g_, {'upperarm_l': .5, 'clavicle_l': .5}))
        pz.append(W_(c, medaglia(c, 'pettorale', simboli.falena(), -.018, 1.415, .190, c.t_gilet, 'falena', dy=.006)))
def falde(c, pz):
    tc = bvh_pezzi(*[p for p in pz if p.nome.startswith('calzone')]); R = RICCA()
    stretta = dict(fermo=1.090, largo=.045) if comune.DONNA else {}      # sui fianchi larghi di lei la falda segue la sua coscia da subito: in corsa il ginocchio che sale non la buca
    # davanti: a destra corta e tagliata, a sinistra lunga a punta; dietro la coda della giacca aperta in mezzo
    dx = gonna(c, 'lembo_dx', 'falda_corta', 1.140, .800, .034, 7, .007, tc, base=(.130, .108), a0=-1.95, a1=-.06, nu=25, nv=12, contorno=lambda u, v, th: interp(u, [0, .35, .8, 1], [.92, 1.0, .74, .50]) - v + .004, coscia=lambda z: 0 * z + (.94 if not comune.DONNA else 1.0), **stretta)
    sx = gonna(c, 'lembo_sx', 'falda_lunga', 1.140, .420, .058, 7, .010, tc, marg=.013, base=(.132, .110), a0=-.20, a1=1.38, nu=27, nv=19, contorno=lambda u, v, th: np.minimum(interp(u, [0, .20, .46, .75, 1], [.56, .80, 1.0, .64, .46]) - v + .004, (u - .16 * v + .004) * 2), coscia=lambda z: interp(z, [.45, .60, .80], [.62, .84, .94] if not comune.DONNA else [.66, .92, 1.0]), **stretta)
    die = [gonna(c, n, 'falda_coda', 1.140, .520, .070, 8, .012, tc, marg=.011, base=(.132, .110), a0=a, a1=b, nu=23, nv=17, contorno=(lambda s: lambda u, v, th: np.minimum(interp(u if s > 0 else 1 - u, [0, .3, .7, 1], [.62, .74, .96, .80]) - v + .004, ((1 - u if s > 0 else u) - .13 * np.clip(v - .15, 0, 1) + .004) * 2))(s), coscia=lambda z: interp(z, [.50, .70, .85, 1.0], [.22, .50, .74, .84])) for n, a, b, s in (('coda_sx', 1.45, 3.13, 1), ('coda_dx', -3.13, -1.45, -1))]
    for p, f in zip((dx, sx, *die), ('fodera_nera', 'fodera_viola', 'fodera_viola', 'fodera_viola')): intero(p); q = fodera(p, .006, p.nome + '_dentro', f, .6); stira(q, 3); pz += [p, q]
    n = V(-.132, -.098, 1.150); t3 = bvh_pezzi(tc_ := next(p for p in pz if p.nome == 'lembo_dx'), *[p for p in pz if p.nome.startswith('calzone')])      # i capi della fascia viola, dal fianco destro
    for i, (sp, lu) in enumerate(((0, .50), (.026, .38))): q = telo(c, f'capofascia{i}', 'capofascia', [V(*p) + V(-.003 * i, sp, -.008 * i) for p in ((-.118, -.116, 1.150), (-.134, -.100, 1.150), (-.146, -.082, 1.150))], lu, 14, 6, .026, lambda u, v: 1.0 - v - .10 * u + .002, 'str_r', 3, urto=t3, marg=.012 + .006 * i, svasa=.25, pieghe=(.8, .010), dens=1., alfa=True, ossa=False, apre=.16, fase=i * 1.7); corona(q, lambda z: 0 * z + .55); pz.append(q)
def mantello(c, pz):
    ur = bvh_pezzi(*[p for p in pz if p.nome.startswith(('giacca', 'fascia', 'cintura', 'coda_', 'calzone', 'budriere'))]); R = RICCA()
    cima = [(.196, .020, 1.512), (.168, .060, 1.535), (.120, .082, 1.560), (.062, .090, 1.580), (.0, .092, 1.585), (-.062, .088, 1.578), (-.110, .074, 1.556), (-.146, .052, 1.528)] if not R else [(.205, .000, 1.510), (.170, .058, 1.538), (.120, .082, 1.562), (.062, .092, 1.582), (.0, .095, 1.588), (-.062, .092, 1.582), (-.120, .082, 1.562), (-.170, .058, 1.538), (-.200, .010, 1.510)]
    cont = (lambda u, v: np.minimum(interp(u, [0, .16, .34, .62, .86, 1], [.60, .98, .86, .60, .46, .34]) - v + .003, 1)) if not R else (lambda u, v: interp(u, [0, .12, .30, .50, .72, .90, 1], [.60, .84, 1.0, .72, .94, .74, .56]) - v + .003)
    mantellina(c, pz, 'mantello', 'falda_mantello', 'fodera_viola', cima, .93 if not R else 1.16, cont, ur, svasa=.42 if not R else .55, apre=.11, pieghe=(2.6, .020) if not R else (3.4, .022), nu=29, nv=28)
    # il cordone che lo tiene: dalla spalla sinistra passa sul petto fino al collo
    t = bvh_pezzi(next(p for p in pz if p.nome == 'giacca')); P = curva([(.150, -.060, 1.520), (.110, -.105, 1.500), (.060, -.125, 1.500), (.006, -.115, 1.530)], 18); pz.append(W_(c, nastro('cordone0', vicino(t, P)[0], .0125, t, 'cordone', alto=.0085, dentro=.0, nu=3, bombato=.003, dens=1.2)))
def fodero(c, pz):
    """Il fodero della spada al fianco sinistro, inclinato all'indietro."""
    a, b = V(.172, -.050, 1.115), V(.262, .420, .640); q = np.linspace(0, 1, 16); P = a + (b - a) * q[:, None] + V(.0, .0, -.030) * np.sin(q * math.pi)[:, None]; d = norm(b - a); w = interp(q, [0, .02, .06, .90, .97, 1], [.024, .027, .0245, .0205, .016, .003]); f = _lungo('fodero_l', P, w, .42, 'fodero', V(1, .2, 0), ns=10, dens=1.1, angolo=50); pz.append(mescola(f, {'pelvis': 1.}))
def cuci(c, pz):
    torace(c, pz); braccia_(c, pz); gambe_(c, pz); vita(c, pz); falde(c, pz); spalla(c, pz); mantello(c, pz); fodero(c, pz)
