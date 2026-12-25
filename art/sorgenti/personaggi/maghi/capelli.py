"""Capelli dei due maghi, con la tecnica dei tagli in più (guerriero/tagli.py): cuffia liscia, ciocche a foglia, tre livelli.
Eclissario: argento lunare, lunghi e sciolti, un ciuffo che copre mezza fronte, un fermaglio dietro. Eclissaria: gli stessi, lisci fino a metà schiena.
Sciamano: castano, coda bassa e lunga. Sciamana: castano, mezza crocchia alta con pettine e campanelle, il resto sciolto sulla schiena."""
import comune, sys
if comune.CHI == 'sciamana': comune.RITOCCHI += [('[1.812, 1.820, 1.822, 1.804, 1.776', '[1.8172, 1.8194, 1.8184, 1.803, 1.776')]      # attaccatura tonda, senza punta
comune.eredita('capelli.py', globals(), da='../ninja_f' if comune.DONNA else '../ninja')
from geo import *
import tagli as tg
PADRE = globals().get('PADRE', {}); _crea_ninja = crea; CHI = comune.CHI; F = comune.DONNA; IO = sys.modules[__name__]; TIPI = 6
def _T(c, seme, vesti): return tg.Testa(c, IO, seme, vesti)
def _ciuffo(a, riga, alto=1.752, la=.017):
    """Frangia tutta da una parte: parte dalla riga e copre un sopracciglio."""
    s = 1 if riga < 0 else -1
    for i, (x1, z1, w) in enumerate(((.012, 1.800, .8), (.026, 1.786, 1.), (.040, 1.772, 1.1), (.053, 1.754, 1.1), (.064, 1.736, 1.0), (.074, 1.716, .9), (.081, 1.694, .8))): x = s * x1; a.sciolta([(riga + s * .003 * i, -.130, 1.823), (riga + (x - riga) * .45, -.166 + 5. * (x * .45) ** 2, 1.827 - .0006 * i), (riga + (x - riga) * .86, -.1660 + 6.2 * x * x, 1.806 - .003 * i), (x, -.1675 + 6.4 * x * x, (1.806 + z1) / 2), (x * 1.05, -.1650 + 6.4 * x * x, z1)], la * w * a.u(.9, 1.15), None if i % 2 else 5)
    for i, (x1, z1) in enumerate(((.022, 1.792), (.038, 1.776), (.055, 1.744), (.070, 1.722))): x = s * x1; a.sciolta([(riga, -.133, 1.824), (riga + (x - riga) * .5, -.170 + 5. * (x * .5) ** 2, 1.829), (x, -.1700 + 6.2 * x * x, 1.800 - .004 * i), (x * 1.08, -.1680 + 6.2 * x * x, z1)], .008)
    for x1, z1 in ((.030, 1.780), (.052, 1.752), (.069, 1.720)): x = -s * x1; a.sciolta([(riga, -.132, 1.823), (riga + (x - riga) * .5, -.160 + 5. * (x * .5) ** 2, 1.826), (x, -.158 + 6.2 * x * x, 1.803), (x * 1.13, -.154 + 6.2 * x * x, z1)], .015)
def _lati(a, giu, la=.018, riga=0.):
    for l, k in ((1, 0.), (-1, .018)):
        x = lambda q: q * l; a.sciolta([(riga + x(.030), -.128, 1.820), (x(.066), -.134, 1.802), (x(.086), -.116, 1.758), (x(.092), -.106, 1.700), (x(.088), -.110, giu + k)], la); a.sciolta([(riga + x(.026), -.130, 1.820), (x(.058), -.144, 1.804), (x(.076), -.130, 1.764), (x(.083), -.120, 1.712), (x(.082), -.118, giu + .025 + k)], la * .62)
def _chignon(a, C_, R, ax, giri=64, punte=8):
    """Ciocche avvolte attorno a un cuore pieno."""
    e1 = norm(np.cross(ax, V(1, 0, 0))); e2 = np.cross(ax, e1); j, u = a.j, a.u
    for i in range(giri):
        cuore = i < 18; w = norm(ax + (e1 * j(1) + e2 * j(1)) * (.35 if i % 4 else .95)); p = norm(np.cross(w, V(.3, .5, .81))); b = np.cross(w, p); r0 = R * (.80 if cuore else u(.96, 1.08)); h = u(-.80, .80) * r0; r1 = math.sqrt(r0 * r0 - h * h); f0 = u(0, 6.28); L_ = u(2.0, 3.6) * min(1.4, r0 / r1); P = np.array([C_ + w * h + (p * math.cos(f0 + L_ * t) + b * math.sin(f0 + L_ * t)) * r1 for t in np.linspace(0, 1, 10)]); P = P - ax * ((P - C_) @ ax)[:, None] * .14; a.posa(P, .036 * R / .0385 if cuore else u(.013, .022), int(u(0, TIPI)), costa=.26, chiusa=cuore, cen=C_, prof_=[.30, .85, 1, 1, .95, .75, .20])
    for i in range(punte): la = e1 * j(1) + e2 * j(1); di = norm(ax * .7 + la + V(0, .35, .25)); p0 = C_ + di * R * .86; Lg = u(.030, .060); a.posa([p0 + di * Lg * t + V(0, .10, -.55) * Lg * t ** 2.2 for t in np.linspace(0, 1, 6)], u(.008, .013), int(u(0, TIPI)), costa=.35, cen=C_, radice=.8)
def _forcina(a, L):
    g = unisci('forcina', L); g.dens = 1.5; g.pesi = {'head': np.ones(len(g.v))}; a.pz.append(g); return g
def _tubi(P, r, ns=7, **k): return tubo('forcina', P, r, 'spillone', ns=ns, **k)
def _falce(o, x, y, R=.026, r=.0042):
    """Fermaglio a falce di luna."""
    t = np.linspace(.55, 2 * math.pi - .55, 15); return _tubi(np.asarray(o) + (np.asarray(x)[None] * np.cos(t)[:, None] + np.asarray(y)[None] * np.sin(t)[:, None]) * R, r * np.sin(np.linspace(.10, math.pi - .10, 15)) + .0006)
def _campane(o, giu=.045, n=3, passo=.014):
    """Tre fili corti con una campanella, appesi al pettine."""
    import cucito; L = []
    for i in range(n): p = np.asarray(o) + V(0, passo * (i - (n - 1) / 2), 0); g = giu * (1.25 if i == n // 2 else 1); L += [_tubi(np.array([p, p - V(0, 0, g * .5), p - V(0, 0, g)]), .0010, 4), _palla(p - V(0, 0, g + .006), .0068)]
    return L
def _palla(o, r):
    q = np.linspace(.12, math.pi - .12, 7); th = np.linspace(0, 2 * math.pi, 9); G = np.array([np.asarray(o) + V(0, 0, 1) * r * math.cos(a) + np.stack([np.cos(th), np.sin(th), 0 * th], 1) * r * math.sin(a) for a in q]); p = griglia('forcina', G, 'spillone', dens=1.5, angolo=80); return orienta(p, (G - o).reshape(-1, 3))
def _dietro(a, z, y=.004): d = norm(a.giu(V(0, .060, z)) - a.O); return a.O + d * (raggio(a.tc, a.O, d, maxd=.3) + .012 + y), d
LUNGO = lambda *q: (lambda w: np.interp(w, [.9, 1.3, 2.0, math.pi], q))
def _base(c, vesti, seme=5):
    a = _T(c, seme, vesti)
    if CHI == 'eclissario':
        L = norm(V(0, .94, .34)); a.cuffia(.0140, L, cima=.012); a.tirati(L, .016, ((84, .0140, .005, .0006), (52, .022, -.005, .0050), (34, .022, -.022, .0095)), .14)      # tutti indietro, morbidi, fermati da una falce; da lì cadono sciolti sulla schiena
        a.coda([(.004, 0, 0, 0), (.022, 0, 0, -.006), (0, .0, .034, -.050), (0, .002, .042, -.120), (0, .004, .046, -.210), (0, .006, .046, -.300), (0, .006, .044, -.370)], 62, (.020, .034), (.062, .018), (.60, 1.0), .70, .022); a.cordone(R=.0150, giri=(-.5, .5), capi=((1, .110), (-1, .085)), r=.0036); _forcina(a, [_falce(a.nodo + a.ax * .018, V(1, 0, 0), norm(np.cross(a.ax, V(1, 0, 0))))])
        for s, k in ((1, 0.), (-1, .024)):
            x = lambda q: q * s; a.sciolta([(x(.016), -.134, 1.820), (x(.050), -.150, 1.812), (x(.078), -.132, 1.774), (x(.090), -.114, 1.722), (x(.084), -.112, 1.655 + k)], .019); a.sciolta([(x(.014), -.136, 1.820), (x(.040), -.160, 1.814), (x(.062), -.154, 1.782), (x(.074), -.140, 1.738 + k)], .012); a.sciolta([(x(.022), -.132, 1.820), (x(.062), -.134, 1.806), (x(.088), -.108, 1.764), (x(.096), -.094, 1.706), (x(.094), -.092, 1.672 + k)], .015, 3)
        a.sciolta([(.004, -.138, 1.818), (-.016, -.168, 1.823), (-.036, -.174, 1.796), (-.047, -.164, 1.752)], .013); a.sciolta([(.004, -.138, 1.818), (.012, -.170, 1.822), (.024, -.177, 1.794), (.026, -.172, 1.762)], .009)
    elif CHI == 'eclissario_f':
        a.cuffia(.0105, cima=.017); a.sciolti(-.016, LUNGO(1.420, 1.390, 1.300, 1.270), davanti=.90, file=((44, .023, .000, 1.), (36, .020, .004, .97), (28, .016, .008, .90)), n=15, schiude=.008, alto=.005); a.scriminatura(-.016); _ciuffo(a, -.016, la=.015); _lati(a, 1.620, .015); o, d = _dietro(a, 1.795, .010); a.cordone(o, d, R=.0115, giri=(-.5, .5), capi=((1, .110), (-1, .085)), r=.0034); _forcina(a, [_falce(o + d * .010, V(1, 0, 0), norm(np.cross(d, V(1, 0, 0))), .024, .0038)])
    elif CHI == 'sciamana':
        L = norm(V(0, .985, -.10)); a.cuffia(.0125, L, cima=.010); a.tirati(L, .020, alza=.10); a.cordone(R=.0175, capi=((1, .150), (-1, .120)))
        a.coda([(.004, 0, 0, 0), (.034, 0, 0, -.004), (0, .002, .052, -.040), (.0, .004, .058, -.110), (0, .008, .060, -.200), (0, .010, .058, -.300), (0, .012, .056, -.380), (0, .010, .054, -.430)], 46, (.018, .030), (.032, .018), (.66, 1.0), .75, .014); _lati(a, 1.665, .018); a.sciolta([(.006, -.138, 1.816), (-.014, -.164, 1.818), (-.032, -.170, 1.792), (-.040, -.164, 1.752)], .011); a.sciolta([(.010, -.138, 1.816), (.026, -.162, 1.815), (.040, -.166, 1.788), (.045, -.160, 1.758)], .009)
        _forcina(a, [_tubi(a.nodo + a.ax * .016 + V(1, 0, .16) * q[:, None], np.interp(np.arange(8), range(8), [.0008, .0024, .0030, .0032, .0032, .0030, .0056, .0010])) for q in (np.array([-.062, -.052, -.02, .0, .02, .048, .056, .064]),)])
    else:
        L = norm(V(0, .42, .90)); a.cuffia(.0110, L, cima=.006); a.tirati(L, .012, ((96, .0120, .005, .0005), (64, .0165, -.004, .0022), (36, .0180, -.020, .0040)), .10)      # davanti tirati su nella crocchia, dietro sciolti fino a metà schiena
        a.coda([(.004, 0, 0, 0), (0, 0, .040, -.010), (0, .0, .076, -.055), (0, .0, .086, -.130), (0, .002, .080, -.220), (0, .004, .080, -.320), (0, .004, .080, -.430), (0, .004, .076, -.540)], 64, (.018, .030), (.056, .014), (.66, 1.0), .70, .016)
        a.frangia(13, .064, lambda x: 1.7870 - .62 * abs(x + .010) - 3.0 * (x + .010) ** 2, lambda x: (1 if x > -.010 else -1) * (.010 + .16 * abs(x + .010)), .0165, 2, .010, nasce=lambda x: -.010); _lati(a, 1.590, .016)
        d = norm(V(0, .42, .90)); C_ = a.O + d * (raggio(a.tc, a.O, d, maxd=.3) + .026); _chignon(a, C_, .0350, d, 58, 6); x = V(1, 0, 0); y = norm(np.cross(d, x)); q = np.linspace(-1.15, 1.15, 13); b0 = C_ - d * .004 - y * .0
        L = [_tubi(b0 + (x[None] * np.sin(q)[:, None] - norm(V(0, -.55, .83))[None] * 0 + V(0, -1, 0)[None] * np.cos(q)[:, None]) * .0410 + V(0, 0, 1) * .004, .0034 + 0 * q, 6)]
        for i in range(7): t = -1.0 + 2.0 * i / 6; p = b0 + (x * math.sin(t) + V(0, -1, 0) * math.cos(t)) * .0415 + V(0, 0, .004); k = norm(x * math.sin(t) * .55 + V(0, -.45, 1.0)); h = .034 * (1 - .28 * abs(t)); L.append(_tubi(p + k * (np.linspace(0, 1, 5) * h)[:, None], np.array([.0026, .0052, .0062, .0040, .0008]), 5, schiaccia=.5, su=V(0, -1, 0)))      # pettine: sette petali
        for l in (1, -1): L += [_tubi(C_ + V(l, -.05, .22) * t[:, None], np.array([.0010, .0030, .0032, .0058, .0010])) for t in (np.array([.030, .044, .064, .074, .082]),)] + _campane(C_ + V(l * .076, -.004, .012), .030)
        _forcina(a, L); a.cordone(C_ - d * .020, d, R=.0290, giri=(-.5, .5), capi=((1, .16), (-1, .13)), r=.0044)
    return a
def crea(c, pz): pz += _base(c, c.__dict__.get('t_vesti')).chiudi()
def tagli(c, vesti):
    """I due tagli in più di ciascuno."""
    a, b = _T(c, 21, vesti), _T(c, 33, vesti)
    if CHI == 'eclissario': a.cuffia(.0120); a.corti((.050, .082)); a.frangia(8, .054, lambda x: 1.788 - 5. * x * x, lambda x: .020 * (1 if x > -.012 else -1), .020, 2, .010, nasce=lambda x: -.012); L = norm(V(0, .84, .54)); b.cuffia(.0115, L); b.tirati(L, .024); b.cordone(); b.coda([(.004, 0, 0, 0), (.040, 0, 0, .006), (0, .004, .086, -.020), (0, .010, .112, -.090), (0, .014, .118, -.190), (0, .016, .110, -.280), (0, .016, .104, -.340)], 42, (.018, .030), (.034, .020), (.62, 1.0), .75, .018); _ciuffo(b, -.016)
    elif CHI == 'sciamana': a.cuffia(.0125, cima=.015); a.sciolti(.018, LUNGO(1.570, 1.550, 1.500, 1.480), davanti=.92, schiude=.010, alto=.006); a.scriminatura(.018); _lati(a, 1.640, .018, .012); b.cuffia(.0120); b.corti((.045, .075), alza=(.006, .022)); b.frangia(9, .056, lambda x: 1.792 - 4. * x * x, lambda x: .014 * (1 if x > .01 else -1), .018, 2, .008, nasce=lambda x: .010)
    else:
        L = norm(V(0, .50, .86)); a.cuffia(.0100, L); a.tirati(L, .020, ((96, .0120, .005, .0004), (64, .0165, -.004, .0014), (36, .0170, -.020, .0024))); a.cordone()
        a.coda([(.004, 0, 0, 0), (.050, 0, 0, .004), (0, .002, .084, .016), (0, .006, .118, -.060), (0, .012, .126, -.170), (0, .016, .116, -.290), (0, .018, .106, -.390), (0, .016, .100, -.460)], 46, (.017, .029), (.034, .020), (.62, 1.0), .7, .018)
        b.cuffia(.0095, cima=.017); b.sciolti(-.016, LUNGO(1.632, 1.638, 1.652, 1.658), True, .90, ((40, .022, .000, 1.), (34, .020, .003, .97), (28, .017, .006, .93)), dentro=.016, alto=.007); b.scriminatura(-.016)
        if CHI == 'eclissario_f': _ciuffo(a, -.016, la=.015); _lati(a, 1.640, .014); _ciuffo(b, -.016, la=.016)
        else: a.frangia(13, .060, lambda x: 1.7925 - .55 * abs(x) - 3.0 * x * x, lambda x: (1 if x > 0 else -1) * (.008 + .15 * abs(x)), .0155, 2, .008); _lati(a, 1.620, .015); b.frangia(12, .058, lambda x: 1.768 + .20 * x - 1.5 * x * x, lambda x: .012 * (1 if x > -.014 else -1), .0165, nasce=lambda x: -.012)
    return [a.chiudi(), b.chiudi()]
