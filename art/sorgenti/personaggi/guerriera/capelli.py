"""Capelli della Guerriera: folti, tirati su e legati alti con un cordone rosso; la coda ricade fino alle scapole.
Davanti una frangia di traverso che lascia liberi gli occhi, due ciocche lunghe ai lati del volto. La tecnica (cuffia, ciocche a foglia, tirate) è quella dei capelli del Ninja."""
import comune, math
from geo import V, liscio
import numpy as np
PADRE = {'capelli_coda_2': 'capelli_coda_1', 'capelli_coda_3': 'capelli_coda_2'}      # la coda ondeggia su tre ossa in fila: le muove il gioco (molle.ts)
def coda_ossa(nodo):
    A = [nodo + V(0, .030, .026), nodo + V(.010, .112, -.075), nodo + V(.019, .110, -.205), nodo + V(.022, .106, -.330)]
    for i, n in enumerate(('capelli_coda_1', 'capelli_coda_2', 'capelli_coda_3')): OSSA[n] = (A[i], A[i + 1])
def coda_pesi(t):
    """t 0..1 lungo la coda: nel cordone è della testa, poi passa da un osso all'altro senza spigoli."""
    k = float(liscio(.06, .20, t)); a, b = float(liscio(.28, .52, t)), float(liscio(.56, .82, t)); return {'head': 1 - k, 'capelli_coda_1': k * (1 - a), 'capelli_coda_2': k * a * (1 - b), 'capelli_coda_3': k * a * b}
_fascio = np.array([.55, .62, .85, 1, 1, 1, 1, 1])      # stretta nel cordone, poi si apre
comune.eredita('capelli.py', globals(), ("VAR = 'a'", "VAR = 'g'"),
    ("[1.812, 1.820, 1.822, 1.804, 1.776, 1.750, 1.750, 1.784, 1.770, 1.716, 1.684, 1.676]", "[1.816, 1.817, 1.812, 1.796, 1.768, 1.744, 1.742, 1.778, 1.768, 1.716, 1.684, 1.676]"),
    ("LEGA = norm(V(0, .84, .54)); nodo = O + LEGA * (pelle_(LEGA) + .024)", "LEGA = norm(V(0, .68, .76)); nodo = O + LEGA * (pelle_(LEGA) + .030); coda_ossa(nodo)"),
    (".0003 + .0115 * (1 - liscio(.45, 1.0, f)) + .007 * liscio(.2, .8, d @ LEGA)", ".0003 + .0095 * (1 - liscio(.50, 1.0, f)) + .008 * liscio(.2, .8, d @ LEGA)"),
    ("for s in (-1, 1): L.append(tubo('legaccio', curva([nodo + ax * .004 + V(.010 * s, .012, .004), nodo + V(.030 * s, .026, -.006), nodo + V(.042 * s, .036, -.050), nodo + V((.050 if s > 0 else .040) * s, .040, -.100 - .03 * (s > 0))], 9)", "for s in (-1, 1): L.append(tubo('legaccio', curva([nodo + ax * .010 + V(.012 * s, .010, .000), nodo + V(.034 * s, .022, -.006), nodo + V(.046 * s, .034, -.045), nodo + V((.052 if s > 0 else .044) * s, .040, -.085 - .03 * (s > 0))], 9)"),
    ("A = [nodo + ax * .004, nodo + ax * .034 + V(0, 0, .006), nodo + V(.004, .072, -.030), nodo + V(.010, .094, -.115), nodo + V(.016, .100, -.230), nodo + V(.026, .088, -.350), nodo + V(.034, .080, -.450), nodo + V(.030, .084, -.520)]", "A = [nodo + ax * .006, nodo + ax * .044 + V(0, 0, .004), nodo + V(.003, .078, .012), nodo + V(.008, .108, -.050), nodo + V(.013, .116, -.130), nodo + V(.019, .110, -.205), nodo + V(.024, .104, -.270), nodo + V(.020, .108, -.325)]"),
    ("for i in range(44):", "for i in range(56):"), ("(i + .5) / 44)", "(i + .5) / 56)"), ("q[:, 0] += ux * .036 * sv", "q[:, 0] += ux * .040 * sv * _fascio"), ("q[:, 1] += uy * .020 * sv", "q[:, 1] += uy * .026 * sv * _fascio"),
    ("((84, .0135, .005, .0004), (48, .021, -.005, .0028), (28, .022, -.022, .0055))", "((96, .0120, .005, .0004), (64, .0165, -.004, .0016), (40, .0170, -.020, .0030))"), ("P = curva(P, 11)\n", "P = curva(P, 11); P[:, 2] += .006 * uy * np.interp(np.linspace(0, 1, 11), [0, .2, .5], [0, 1, 0])\n"),
    ("{'head': (1 - k) , 'capelli_nuca': k * (1 - s), 'spine_03': k * s}", "coda_pesi(t * Lg)"),
    ("    for s, k in ((1, 1.0), (-1, .86)):", "    g = np.array(U_)", '''    # frangia: nasce da una riga sopra l'occhio sinistro e scorre verso destra; il lato sinistro apre la fronte
    for P, la in (([(.024, -.134, 1.822), (-.004, -.166, 1.832), (-.044, -.168, 1.806), (-.074, -.140, 1.764), (-.084, -.122, 1.722)], .024), ([(.020, -.134, 1.822), (-.016, -.166, 1.830), (-.056, -.156, 1.798), (-.082, -.126, 1.756)], .022), ([(.026, -.136, 1.820), (.004, -.169, 1.828), (-.032, -.172, 1.802), (-.062, -.156, 1.770)], .018),
        ([(.027, -.137, 1.820), (.012, -.170, 1.824), (-.016, -.176, 1.804), (-.042, -.170, 1.776)], .014), ([(.028, -.137, 1.820), (.022, -.168, 1.822), (.002, -.177, 1.806), (-.020, -.175, 1.782)], .010),
        ([(.024, -.134, 1.822), (.046, -.154, 1.826), (.072, -.140, 1.798), (.086, -.116, 1.758)], .022), ([(.026, -.136, 1.821), (.044, -.160, 1.820), (.064, -.156, 1.796), (.078, -.136, 1.768)], .015), ([(.028, -.137, 1.820), (.040, -.166, 1.818), (.052, -.166, 1.798), (.062, -.158, 1.778)], .009), ([(.018, -.134, 1.822), (.000, -.168, 1.826), (-.022, -.177, 1.796), (-.034, -.172, 1.762)], .0055), ([(.016, -.133, 1.823), (-.020, -.166, 1.826), (-.052, -.163, 1.790), (-.066, -.150, 1.748)], .0065)): sciolta(P, la)
    # ai lati: due ciocche fino alla mandibola, una sottile dietro
    for s, k in ((1, .030), (-1, 0.)):
        x = lambda a: a * s
        sciolta([(x(.060), -.118, 1.808), (x(.084), -.112, 1.782), (x(.094), -.102, 1.735), (x(.090), -.106, 1.685 + k), (x(.078), -.114, 1.640 + k)], .019)
        sciolta([(x(.064), -.110, 1.806), (x(.089), -.100, 1.776), (x(.099), -.088, 1.730), (x(.097), -.090, 1.690 + k)], .014, 3)
        sciolta([(x(.058), -.122, 1.806), (x(.080), -.122, 1.780), (x(.088), -.114, 1.742), (x(.086), -.116, 1.706 + k)], .008)
'''), ("verso_=V(ux * .7, 1, .25)", "verso_=V(ux * 1.5, .5 + uy * .9, .30)"), da='../ninja')
OSSA.update({n: (V(0, .05, 1.7), V(0, .1, 1.6)) for n in ('capelli_coda_1', *PADRE)})
def tagli(c, vesti):
    """I due tagli in più (guerriero/tagli.py): caschetto alla mandibola con la frangia di lato; lunghi e sciolti fino alle scapole."""
    import sys, tagli as tg; from geo import norm; io = sys.modules[__name__]; a = tg.Testa(c, io, 5, vesti); a.cuffia(.0095, cima=.017); a.sciolti(-.018, lambda w: np.interp(w, [.9, 1.4, 2.2, math.pi], [1.640, 1.648, 1.662, 1.668]), True, .90, ((40, .022, .000, 1.), (34, .020, .003, .97), (28, .017, .006, .93)), dentro=.016, alto=.007); a.scriminatura(-.018)
    a.frangia(12, .058, lambda x: 1.762 + .30 * (x + .018) - 9.0 * max(0, -.018 - x) * abs(x) * .6, lambda x: .020 if x > -.018 else -.012, .0165, nasce=lambda x: -.014)
    b = tg.Testa(c, io, 9, vesti); b.cuffia(.0105, cima=.017); b.sciolti(.012, lambda w: np.interp(w, [.9, 1.25, 1.9, math.pi], [1.450, 1.440, 1.415, 1.400]), davanti=.88, file=((40, .024, .000, 1.), (34, .022, .004, .96), (26, .018, .008, .90)), n=14, alto=.005, schiude=.012); b.scriminatura(.012)
    for l, k in ((1, 0.), (-1, .02)):
        x = lambda q: q * l
        b.sciolta([(.012 + x(.006), -.132, 1.822), (x(.044), -.160, 1.820), (x(.078), -.144, 1.780), (x(.090), -.124, 1.728), (x(.086), -.122, 1.670 + k)], .018); b.sciolta([(.012 + x(.004), -.133, 1.822), (x(.032), -.168, 1.820), (x(.062), -.164, 1.786), (x(.078), -.146, 1.744 + k)], .011)
    return [a.chiudi(), b.chiudi()]
