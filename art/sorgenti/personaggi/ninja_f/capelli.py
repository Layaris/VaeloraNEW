"""Capelli della Ninja: neri, lisci, tirati su in una coda alta che ricade fino alle spalle, legata col cordone rosso (26/12: col codino corto da lontano si confondeva con lui).
Frangia a tendina, di misure diverse, e due ciocche lunghe ai lati del volto. VAR = 'c': la crocchia fermata da due spilloni, uno dei tagli in più; l'altro è la treccia. La tecnica (cuffia, ciocche a foglia, tirate) è quella del Ninja."""
import comune
PADRE = {}
comune.eredita('capelli.py', globals(), ("[1.812, 1.820, 1.822, 1.804, 1.776, 1.750, 1.750, 1.784, 1.770, 1.716, 1.684, 1.676]", "[1.816, 1.817, 1.812, 1.796, 1.768, 1.744, 1.742, 1.778, 1.768, 1.716, 1.684, 1.676]"),
    ("LEGA = norm(V(0, .84, .54)); nodo = O + LEGA * (pelle_(LEGA) + .024)", "LEGA = norm(V(0, .64, .77)); nodo = O + LEGA * (pelle_(LEGA) + .020)"),
    ("((84, .0135, .005, .0004), (48, .021, -.005, .0028), (28, .022, -.022, .0055))", "((96, .0120, .005, .0004), (64, .0165, -.004, .0014), (36, .0170, -.020, .0024))"),
    ("    if VAR == 'a':\n        for i in range(26):", """    if VAR == 'c':
        C_ = nodo + ax * .036; R = .0385      # la crocchia: ciocche avvolte intorno a un cuore pieno
        for i in range(64):
            cuore = i < 18; w = norm(ax + (e1 * j(1) + e2 * j(1)) * (.35 if i % 4 else .95)); a = norm(np.cross(w, V(.3, .5, .81))); b = np.cross(w, a); r0 = R * (.80 if cuore else u(.96, 1.08)); h = u(-.80, .80) * r0; r1 = math.sqrt(r0 * r0 - h * h); f0 = u(0, 6.28); L_ = u(2.0, 3.6) * min(1.4, r0 / r1)
            P = np.array([C_ + w * h + (a * math.cos(f0 + L_ * t) + b * math.sin(f0 + L_ * t)) * r1 for t in np.linspace(0, 1, 10)]); P = P - ax * ((P - C_) @ ax)[:, None] * .14
            posa(P, .036 if cuore else u(.015, .024), int(u(0, TIPI)), testa, costa=.26, chiusa=cuore, cen=C_, prof_=[.30, .85, 1, 1, .95, .75, .20])
        for i in range(9):      # punte che scappano dalla crocchia
            la = e1 * j(1) + e2 * j(1); di = norm(ax * .7 + la + V(0, .35, .25)); p0 = C_ + di * R * .86; Lg = u(.035, .075); posa([p0 + di * Lg * t + V(0, .10, -.55) * Lg * t ** 2.2 for t in np.linspace(0, 1, 6)], u(.008, .014), int(u(0, TIPI)), testa, costa=.35, cen=C_, radice=.8)
        L = []      # due spilloni incrociati
        for s in (-1, 1):
            d = norm(V(.90 * s, -.05, .44)); q = np.array([-.082, -.074, .0, .070, .092, .0945, .099, .1045, .109, .111]); L.append(tubo('forcina', C_ + V(0, .004 * s, .004) + d * q[:, None], np.array([.0006, .0017, .0024, .0027, .0028, .0052, .0068, .0062, .0040, .0008]), 'spillone', ns=7))
        g = unisci('forcina', L); g.dens = 1.6; g.pesi = {'head': np.ones(len(g.v))}; pz.append(g)
    elif VAR == 'a':
        for i in range(30):"""), ("(i + .5) / 26)", "(i + .5) / 30)"), ("Lg = u(.110, .185) * (1.15 - .35 * r)", "Lg = u(.250, .350) * (1.12 - .30 * r)"), ("V(0, .22, -.60) * Lg * t ** 2.3", "V(0, -.10, -1.15) * Lg * t ** 1.9"), ("la * .55 + V(0, .10, .10)", "la * .42 + V(0, .10, .04)"), ("posa(P, u(.016, .030), int(u(0, TIPI)), lambda t: {'head': 1 - .45 * t, 'capelli_nuca': .45 * t}", "posa(P, u(.018, .032), int(u(0, TIPI)), lambda t: {'head': 1 - .75 * t, 'capelli_nuca': .75 * t}"),
    ("def sciolta(P, la, tipo=5, costa=.22):", "def sciolta(P, la, tipo=5, costa=.22, prof_=None):"), ("posa(P, la, tipo, ci, costa=costa, radice=.5)", "posa(P, la, tipo, ci, costa=costa, radice=.5, prof_=prof_)"),
    ("    for s, k in ((1, 1.0), (-1, .86)):", "    g = np.array(U_)", '''    ta = [.45, .90, 1, .96, .80, .50, .10]; fr = lambda x: -.1695 + 6.2 * x * x      # frangia a tendina: si apre appena a sinistra del centro e si allunga verso le tempie, punte di misure diverse
    for k, (n, la) in enumerate(((13, .0165), (11, .0110), (6, .0050))):
        for i in range(n):
            x = (-1 + 2 * (i + .5) / n) * (.066 - .005 * k) + j(.002); q = x + .010; l = 1 if q > 0 else -1; e = l * (.010 + .16 * abs(q)); z = 1.7905 - .62 * abs(q) - 3.0 * q * q + u(-.0105, .0085) + .003 * k; sciolta([(-.010 + q * .42, -.130, 1.822), (-.010 + q * .74 + e * .2, fr(x) + .012 - .002 * k, 1.8245), (x + e * .65, fr(x + e * .5) - .001 - .003 * k, 1.803), (x + e * 1.25, fr(x + e) + .002 - .003 * k, z)], la * u(.75, 1.2), None or int(u(0, TIPI)), prof_=ta)
    for s, k in ((1, 0.), (-1, .012)):      # ciocche lunghe davanti alle orecchie
        x = lambda a: a * s
        sciolta([(x(.058), -.122, 1.810), (x(.081), -.121, 1.782), (x(.090), -.112, 1.735), (x(.088), -.114, 1.680), (x(.082), -.120, 1.634 + k)], .020, 5, prof_=ta)
        sciolta([(x(.062), -.114, 1.808), (x(.087), -.106, 1.778), (x(.097), -.094, 1.732), (x(.096), -.096, 1.680), (x(.090), -.104, 1.652 + k)], .016, 3, prof_=ta)
        sciolta([(x(.055), -.126, 1.808), (x(.076), -.130, 1.782), (x(.083), -.124, 1.740), (x(.082), -.126, 1.670 + k)], .010, 2)
'''), da='../ninja')
def crocchia(c):
    global VAR
    v, VAR = VAR, 'c'; q = []; crea(c, q); VAR = v; return q
def tagli(c, vesti):
    """I due tagli in più: la crocchia con gli spilloni; la treccia che scende dalla nuca sulla spalla sinistra (guerriero/tagli.py)."""
    import sys, tagli as tg; from geo import curva, raggio, liscio; a = tg.Testa(c, sys.modules[__name__], 21, vesti); L = norm(V(.18, .95, .06)); a.cuffia(.0100, L); a.tirati(L, .016, ((96, .0120, .005, .0004), (64, .0165, -.004, .0014), (36, .0170, -.020, .0024)), .10); K = [a.nodo, a.nodo + a.ax * .016 + V(.006, .004, -.010)]
    for t in np.linspace(0, 1, 13)[1:]:
        fi = np.interp(t, [0, .25, .5, .75, 1], [2.75, 2.15, 1.45, .80, .62]); z = np.interp(t, [0, .25, .5, .75, 1], [a.nodo[2] - .02, 1.640, 1.585, 1.470, 1.330]); d = V(math.sin(fi), -math.cos(fi), 0); K.append(d * max([raggio(m, V(0, .0, z), d, maxd=.4, ultimo=True) or .06 for m in (a.ts, vesti)]) + d * .016 + V(0, 0, z))
    K = np.array(K)
    for _ in range(3): K[2:-1] = (K[1:-2] + 2 * K[2:-1] + K[3:]) / 4
    a.treccia(K, lambda t, p: (lambda k, w: {'head': 1 - k, 'capelli_nuca': k * (1 - w), 'spine_03': k * w})(.9 * float(liscio(1.70, 1.62, p[2])), .92 * float(liscio(1.68, 1.58, p[2]))), .0215, 19); a.cordone(R=.0165, giri=(-1, 0, 1), capi=())
    a.frangia(13, .064, lambda x: 1.7905 - .62 * abs(x + .010) - 3.0 * (x + .010) ** 2, lambda x: (1 if x > -.010 else -1) * (.010 + .16 * abs(x + .010)), .0165, 2, .010, nasce=lambda x: -.010)
    for l, k in ((1, 0.), (-1, .02)):
        x = lambda q: q * l
        a.sciolta([(x(.058), -.122, 1.810), (x(.081), -.121, 1.782), (x(.090), -.112, 1.735), (x(.086), -.116, 1.680 + k)], .016); a.sciolta([(x(.055), -.126, 1.808), (x(.076), -.130, 1.782), (x(.083), -.124, 1.740), (x(.081), -.126, 1.705 + k)], .009)
    return [crocchia(c), a.chiudi()]
