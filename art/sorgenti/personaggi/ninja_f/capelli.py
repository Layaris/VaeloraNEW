"""Capelli della Ninja: neri, lisci, raccolti in una crocchia alta fermata da due spilloni d'argento brunito e da un cordone rosso.
Frangia dritta sopra gli occhi e due ciocche lunghe tagliate pari ai lati del volto. La tecnica (cuffia, ciocche a foglia, tirate) è quella del Ninja."""
import comune
PADRE = {}
comune.eredita('capelli.py', globals(), ("[1.812, 1.820, 1.822, 1.804, 1.776, 1.750, 1.750, 1.784, 1.770, 1.716, 1.684, 1.676]", "[1.816, 1.817, 1.812, 1.796, 1.768, 1.744, 1.742, 1.778, 1.768, 1.716, 1.684, 1.676]"),
    ("LEGA = norm(V(0, .84, .54)); nodo = O + LEGA * (pelle_(LEGA) + .024)", "LEGA = norm(V(0, .64, .77)); nodo = O + LEGA * (pelle_(LEGA) + .020)"),
    ("((84, .0135, .005, .0004), (48, .021, -.005, .0028), (28, .022, -.022, .0055))", "((96, .0120, .005, .0004), (64, .0165, -.004, .0014), (36, .0170, -.020, .0024))"),
    ("        for i in range(26):", "    else:\n", '''        C_ = nodo + ax * .036; R = .0385      # la crocchia: ciocche avvolte intorno a un cuore pieno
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
'''),
    ("def sciolta(P, la, tipo=5, costa=.22):", "def sciolta(P, la, tipo=5, costa=.22, prof_=None):"), ("posa(P, la, tipo, ci, costa=costa, radice=.5)", "posa(P, la, tipo, ci, costa=costa, radice=.5, prof_=prof_)"),
    ("    for s, k in ((1, 1.0), (-1, .86)):", "    g = np.array(U_)", '''    pari = [.45, .90, 1, 1, .98, .88, .42]; fr = lambda x: -.177 + 6.2 * x * x      # tagliata pari, con la punta delle ciocche appena irregolare
    for k, (n, la, su_) in enumerate(((13, .0150, 0), (10, .0095, .003))):      # frangia
        for i in range(n): x = (-1 + 2 * (i + .5) / n) * (.062 - .006 * k); z = 1.7725 - .5 * abs(x) ** 1.6 + j(.0030) + su_; sciolta([(x * .55, -.128, 1.822), (x * .90, fr(x) + .010 - .002 * k, 1.829), (x * 1.06, fr(x) - .001 - .003 * k, 1.803), (x * 1.08 + j(.002), fr(x) + .003 - .003 * k, z)], la * u(.85, 1.15), int(u(0, TIPI)), prof_=pari)
    for s, k in ((1, 0.), (-1, .012)):      # ciocche lunghe davanti alle orecchie
        x = lambda a: a * s
        sciolta([(x(.058), -.122, 1.810), (x(.081), -.121, 1.782), (x(.090), -.112, 1.735), (x(.088), -.114, 1.680), (x(.084), -.120, 1.626 + k)], .022, 5, prof_=pari)
        sciolta([(x(.062), -.114, 1.808), (x(.087), -.106, 1.778), (x(.097), -.094, 1.732), (x(.096), -.096, 1.680), (x(.092), -.104, 1.638 + k)], .018, 3, prof_=pari)
        sciolta([(x(.055), -.126, 1.808), (x(.076), -.130, 1.782), (x(.083), -.124, 1.740), (x(.082), -.126, 1.670 + k)], .010, 2)
'''), da='../ninja')
