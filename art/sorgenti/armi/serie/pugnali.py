"""I sei pugnali (un ferro per le due mani). Guardia a GU, punta a GU + PU: le misure dei pugnali di prima."""
from attrezzi import *
from spada import pomo, osso_m, brace_, gemma_, _giri
GU, PU = .064, .395; LATO = 1024
A = lambda *P: np.array(P, float)
Q = lambda n, *P: ('c', list(P), n)
def su_(C, z=GU): return np.asarray(C, float) + [0, z]
def nodi(x=.006): return dict(base_lama=(x, 0, GU + .02), punta_lama=(x, 0, GU + PU - .008))
def elsa(z0=-.062, z1=.056, r=.0140, **k): return manico(z0, z1, r, n=7, ns=9, gonfia=.0014, dens=1.0, **k)

def s1():
    """del Viandante: coltello dritto da pane e da strada, a foglia, ferro battuto, guardia piccola, laccio di tela."""
    M = curva([(.019, 0), (.021, .06), (.026, .17), (.024, .27), (.013, .355), (0, PU)], 20); C = specchio(M); pz = lastra('lama', su_(C), 'lama', .0042, .0004, .013)
    G = specchio(A((0, -.0085), (.030, -.0085), (.040, -.0100), (.046, -.004), (.046, .004), (.040, .0100), (.030, .0085), (0, .0085))); pz += lastra('guardia', su_(G), 'ferro', .0125, .0095, .003, dens=1.); pz.append(elsa()); pz.append(tornio('pomo', (0, 0, -.074), (0, 0, -1), [(-.013, .0130), (-.006, .0180), (.004, .0195), (.012, .0150), (.016, .0005)], 'ferro', 10, schiaccia=.9)); pz.append(tornio('nodo', (0, 0, .046), (0, 0, 1), [(-.008, .015), (-.003, .0195), (.004, .0195), (.008, .015)], 'tela', 9, schiaccia=.9))
    for i, (a, l) in enumerate(((-.5, .066), (.4, .048))): q = np.linspace(0, 1, 6); pz.append(striscia(f'pezza{i}', np.stack([-.010 - .020 * np.sin(q * 1.8) + a * .012 * q, -.018 - .006 * np.sin(q * 4 + i), .046 - q * l], 1), .015 + .006 * q, 'tela', seme=i + 2))
    def lama(r): d = lamaio(r, 'ferro1', .010, base=.62, battuto=.12, met=.84, ruv=.38, velo=.2, pulito=1.); x, z = xz(r); macchia(d, r, '#6A4A34', .16, .03, .1, .8, dove=liscio(.25, .02, z - GU) * liscio(.003, .008, di(r))); g = segno(r, [[(0, GU + .015), (0, GU + .23)]], .007); d['h'] -= disegni.sfoca(g, 2) * .0010; d['c'] = d['c'] * (1 - .20 * g)[..., None]; return d
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'ferro1', None, .001, .56), r, '#5A3B28', .32, .02, .1, .85), manico=lambda r: fasciato(r, '#A87646', None, .0145, 'giro', None, .7, .0014, .5), tela=lambda r: trama.tela(r, '#CDBE9C', .0022, usura=.7, col2='#8F7F60', filo=.12)), nodi(0)

def s5():
    """del Borgo: coltellaccio dal ventre largo con il dorso di rame chiodato, guardia ad anello, cuoio rosso cucito."""
    do = [(-.018, 0), (-.021, .10), (-.022, .19), (-.017, .275)]; C = giro(Q(20, (.019, 0), (.022, .05), (.038, .13), (.047, .21), (.038, .30), (-.018, PU)), Q(8, (-.018, PU), (-.014, .335), (-.017, .275)), Q(6, *do[::-1])); pz = lastra('lama', su_(C), 'lama', .0040, .0004, lambda x, z: np.where(x > 0, .017, .006))
    B = giro(Q(7, (-.004, .003), (-.006, .10), (-.007, .19), (-.006, .265)), Q(7, (-.022, .262), (-.0275, .19), (-.0265, .10), (-.0235, .003))); pz += lastra('dorso', su_(B), 'rame', .0072, .0055, .003, dens=1.)
    a = np.linspace(0, 2 * PI, 19)[:-1]; pz.append(tubo_('cerchio', np.stack([.040 * np.cos(a), 0 * a, GU - .004 + .0215 * np.sin(a)], 1), .0062, 'rame', ns=6, chiuso=True, su=(0, 1, 0), dens=.9)); pz.append(tornio('collare', (0, 0, GU - .004), (0, 0, 1), [(-.013, .0155), (-.009, .0200), (.009, .0200), (.013, .0165)], 'ottone', 10, schiaccia=.85))
    pz.append(elsa()); pz.append(tornio('pomo', (0, 0, -.066), (0, 0, -1), [(-.006, .0140), (-.002, .0180), (.004, .0150), (.010, .0205), (.022, .0205), (.030, .0120), (.033, .0005)], 'ottone', 11, schiaccia=.95)); pz += ciuffi('nappa', (0, 0, -.096), (0, 0, -1), .004, .050, 7, 1, 'nappa', 3, .14, .0060, 1., scarto=.12)
    def lama(r): d = lamaio(r, 'acciaio', .013, base=.60, velo=.24, pulito=1.); q = curva([(.006, GU + .02), (.010, GU + .13), (.015, GU + .22), (.008, GU + .31)], 30); f = segno(r, [q], .0060); d['h'] -= disegni.sfoca(f, 1.6) * .0014; d['c'] = d['c'] * (1 - .22 * f)[..., None]; return d
    def rame(r):
        d = met(r, 'rame', None, .0012, .60, .82, .36)
        if 'x0' in r.p.extra: borchia(d, r, [(.022 + .043 * i, r.W * 0 + np.interp(.022 + .043 * i, [0, .26], [-.0138, -.0165]) - r.p.extra['x0']) for i in range(6)], .0055, 'ottone_', .0028)
        return macchia(d, r, '#4B7F6C', .20, .03, .1, .8, dove=cavo(d, r))
    return pz, dict(lama=lama, rame=rame, ottone=lambda r: met(r, 'ottone_', .52 + .12 * np.cos(tav(r)[1] * 6 * PI), .001, .60, .82, .36), manico=lambda r: (lambda d: trama.cucitura(d, r, np.abs(r.V - r.H * .5), .0022, .0080, '#BC5A48'))(fasciato(r, '#6E2A1E', None, .0140, 'giro', '#BC5A48', .5, .0013, .35)), nappa=lambda r: pelo(r, '#983A30', '#501C18', '#D9573C')), nodi()

def s10():
    """del Cacciatore: artiglio ricurvo, filo sul lato gonfio e punta verso il dorso (28/12: prima al contrario), ferro brunito, lunga zanna legata sul dorso, pelliccia alla guardia, artiglio in fondo."""
    C = giro(Q(24, (.020, 0), (.029, .05), (.036, .12), (.039, .20), (.031, .27), (.008, .345), (-.052, PU)), Q(24, (-.052, PU), (-.036, .345), (-.026, .285), (-.021, .215), (-.020, .12), (-.019, .05), (-.018, 0))); pz = lastra('lama', su_(C), 'lama', .0044, .0004, lambda x, z: np.interp(z - GU, [0, .2, .35, .4], [.010, .015, .012, .008]))
    z1 = dente('zanna', (-.016, 0, GU + .030), (-.32, 0, 1), .150, .0125, piega=(-.022, 0, .0), n=8, ns=7); pz.append(z1); capo = None
    for i, z in enumerate((.040, .086)): p = tornio(f'laccio{i}', (-.004 - .010 * i, 0, GU + z), (0, 0, 1), [(-.009, .024), (-.005, .031), (.005, .031), (.009, .024)], 'laccio', 10, schiaccia=.44); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for i, s in enumerate((1, -1)): pz.append(dente(f'elsa{i}', (s * .008, 0, GU - .002), (s, 0, -.05), .052, .0105, piega=(-.006 * s, 0, .026 * s), n=6, ns=7, capo=z1))
    pz += ciuffi('pelo', (0, 0, GU + .004), (0, 0, -1), .014, .048, 9, 2, 'pelo', 4, .50, .0110); pz.append(tornio('nocca', (0, 0, GU + .002), (0, 0, 1), [(-.010, .014), (-.004, .0190), (.004, .0190), (.010, .0160), (.014, .006)], 'laccio', 10, schiaccia=.8)); pz.append(elsa(z1=.045)); pz.append(tornio('ghiera', (0, 0, -.064), (0, 0, -1), [(-.008, .0145), (-.004, .0180), (.005, .0180), (.009, .0145)], 'ferro', 10, schiaccia=.85)); pz.append(dente('artiglio', (0, 0, -.068), (0, 0, -1), .046, .0135, piega=(.030, 0, .008), n=6, ns=7, capo=z1))
    def lama(r):
        d = lamaio(r, 'brunito', .012, base=.50, velo=.5, met=.86, ruv=.36, chiaro='#D5DCE2'); q = np.array([(np.interp(t, [0, .12, .2, .29], [.004, .008, .008, -.002]), GU + .03 + t) for t in np.linspace(0, .28, 30)]); g = []
        for i in range(3, 27, 3): a = q[i]; T = q[i + 1] - q[i - 1]; T /= np.linalg.norm(T); n_ = A(T[1], -T[0]); g += [[a - n_ * .009 - T * .006, a, a + n_ * .009 - T * .006]]
        return scava(d, r, segno(r, g + [q[1:29]], .0014), .0007, '#07090C', .85)
    return pz, dict(lama=lama, osso=dente_, laccio=lambda r: fasciato(r, '#4A3020', None, .006, 'giro', None, .6, .0012, .15), pelo=lambda r: pelo(r, '#8A7358', '#33261B', '#D9CBB0'), ferro=lambda r: met(r, 'brunito', None, .001, .55), manico=lambda r: fasciato(r, '#5B3F2A', '#A58B62', .0130, 'corda', None, .5, .0012, .3)), nodi(-.002)

def s15():
    """dei Predoni: ferraccio nero a sega che finisce a uncino doppio, bende rosse alla radice, un anello di ferro in fondo."""
    fi = dentella([(.028, .080), (.036, .18), (.040, .275)], .036, lambda t: -.012 - .003 * t, .80); C = giro(('s', [(.018, 0), (.020, .055)]), ('s', fi), ('s', [(.054, .300), (.060, .345), (.036, .375), (.004, PU), (-.040, .378), (-.066, .322), (-.040, .345), (-.020, .325), (-.020, .27), (-.048, .238), (-.022, .215), (-.022, .055), (-.018, 0)])); pz = lastra('lama', su_(C), 'lama', .0046, .0009, lambda x, z: np.where(x > .008, .013, .005), buchi=[su_(ellisse(.006, .275, .0095, .0095, 10))])
    z = np.linspace(GU + .012, GU + .078, 8); pz.append(tubo_('benda', np.stack([0 * z, 0 * z, z], 1), .0245 + .0016 * np.sin(np.arange(8) * 2.1), 'benda', ns=9, schiaccia=.40, su=(1, 0, 0), dens=1.1, angolo=60))
    for i, (x0, z0, l, s) in enumerate(((.020, GU + .04, .090, 1), (-.018, GU + .066, .075, -1))): q = np.linspace(0, 1, 7); pz.append(striscia(f'coda{i}', np.stack([x0 + s * (.034 * np.sin(q * 1.7)), -.012 - .010 * np.sin(q * 5 + i), z0 - q * l], 1), .016 - .003 * q, 'benda_c', seme=i + 4, sfilata=.03))
    pp = None
    for i, (dx, l, pi_) in enumerate(((1, .078, (-.014, 0, .046)), (-1, .070, (.010, 0, -.038)))): p = dente(f'punta{i}', (0, 0, GU), (dx, 0, .06), l, .0115, 'ferro', pi_, ns=4, n=6, dens=1.); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(tornio('blocco', (0, 0, GU), (0, 0, 1), [(-.013, .014), (-.010, .0210), (.010, .0210), (.013, .014)], 'ferro', 6, schiaccia=.75, angolo=20)); pz.append(elsa()); a = np.linspace(0, 2 * PI, 15)[:-1]; pz.append(tubo_('anellone', np.stack([.022 * np.cos(a), 0 * a, -.0865 + .021 * np.sin(a)], 1), .0052, 'ferro', ns=5, chiuso=True, su=(0, 1, 0), dens=.9))
    q = np.linspace(0, 1, 6); pz.append(striscia('coda_p', np.stack([.010 * np.sin(q * 3), -.007 - .008 * q, -.104 - .056 * q], 1), .015, 'benda_c', seme=9, sfilata=.03))
    def lama(r): d = lamaio(r, 'nero', .010, base=.50, velo=.6, battuto=1., met=.80, ruv=.42, chiaro='#C9C6C2'); macchia(d, r, '#5B2A18', .36, .03, .15, .85, dove=liscio(.003, .009, di(r))); rs = np.random.RandomState(4); return scava(d, r, segno(r, [[(x_, GU + z_), (x_ + rs.uniform(-.02, .02), GU + z_ + rs.uniform(.015, .04))] for x_, z_ in zip(rs.uniform(-.014, .025, 10), rs.uniform(.1, .34, 10))], .0009), .0005, '#050505', .8)
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'nero', None, .001, .56, .78, .42), r, '#5B2A18', .30, .02, .1, .85), manico=lambda r: fasciato(r, '#1E1A19', None, .0145, 'giro', None, .8, .0015, .6), benda=lambda r: _giri(r, .017), benda_c=lambda r: benda(r)), nodi()

def s20():
    """dei Tumuli: daga a triangolo di bronzo antico, larga alla radice, costole a ventaglio, guardia d'osso a mezzaluna, riccioli in fondo."""
    C = specchio(np.vstack([[(.040, 0), (.058, .006), (.062, .016)], curva([(.062, .016), (.040, .12), (.026, .24), (.014, .34), (0, PU)], 12)])); R_ = [(su_([(0, .010), (0, .13), (0, .26), (0, .37)]), [.0074, .0072, .0062, .0036])] + [(su_([(s * .040, .022), (s * .024, .13), (s * .011, .26)]), [.0056, .0054, .0044]) for s in (1, -1)] + [(su_([(s * .020, .014), (s * .0115, .13), (s * .0055, .26)]), [.0032, .0032, .0034]) for s in (1, -1)]; pz = lastra('lama', su_(C), 'lama', .0040, .0004, .008, costole=R_)
    q = np.linspace(-1, 1, 15); a = np.stack([q * .070, .026 * np.abs(q) ** 2.2], 1); b = np.stack([q * .058, .010 + .014 * np.abs(q) ** 2.6], 1); G = giro(('s', np.vstack([a + [0, -.015], (b + [0, .003])[::-1]]))); pz += lastra('luna', su_(G), 'osso', .0125, .0075, .006, dens=1.2); pz.append(tornio('borchia_g', (0, 0, GU - .002), (0, 1, 0), [(-.0180, .0005), (-.0170, .0060), (-.0135, .0095), (.0135, .0095), (.0170, .0060), (.0180, .0005)], 'bronzo', 10)); pz.append(elsa(r=.0136)); capo = None
    for i, z in enumerate((-.058, -.004, .046)): p = anello(f'anello{i}', z, .0175, .0052, 'bronzo'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    R0 = None
    for s in (1, -1): p = tubo_(f'riccio{s}', spirale((s * .0255, 0, -.080), .0200, .0025, 1.5, 22, PI if s > 0 else 0., -s), np.linspace(.0066, .0032, 22), 'bronzo', ns=6, su=(0, 1, 0), dens=.9); R0 and gem(p, R0); R0 = R0 or p; pz.append(p)
    pz.append(tornio('collo', (0, 0, -.064), (0, 0, -1), [(-.006, .0140), (.004, .0165), (.014, .0110), (.024, .0120), (.029, .0005)], 'bronzo', 10, schiaccia=.9))
    def lama(r):
        d = lamaio(r, 'bronzo_a', .009, base=.60, velo=.14, met=.84, ruv=.36, chiaro='#F0E0B4'); z_ = np.linspace(0, 1, 40); L = [[(-.052, GU + .017), (.052, GU + .017)], [(-.050, GU + .029), (.050, GU + .029)]] + [np.stack([x0 + .004 * np.cos(z_ * 4 * PI) * (1 - z_ * .6), GU + .023 + .004 * np.sin(z_ * 4 * PI) * (1 - z_ * .6)], 1) for x0 in np.linspace(-.044, .044, 9)]
        for s in (1, -1): L += [[(s * .030, GU + .035), (s * .0175, GU + .13), (s * .0082, GU + .26)], [(s * .0095, GU + .035), (s * .0060, GU + .13), (s * .0032, GU + .26)]]
        scava(d, r, segno(r, L, .0013), .0007, '#241405', .85); return verderame(d, r, .9, .035)
    def incisa(r): t = np.linspace(-1, 1, 70); L = [np.stack([t * .054, GU + .020 * np.abs(t) ** 2.2 - .001 + .0035 * np.sign(np.sin(np.arange(70) * .7))], 1)]; e = di(r); return osso(r, np.maximum(segno(r, L, .0012), np.clip(1.3 - np.abs(e - .0032) / .0007, 0, 1)))
    br = lambda r: verderame(met(r, 'bronzo_a', .52 + .10 * np.cos(tav(r)[1] * 10 * PI), .0010, .60, .82, .38), r, .7, .02); return pz, dict(lama=lama, osso=incisa, bronzo=br, manico=lambda r: osso_m(r, .011)), nodi(0)

def s26():
    """delle Braci: lingua di fuoco a onde strette, cuore aperto che arde, guardia a due vampe, tizzone tra gli artigli."""
    fi = [(.018, 0), (.034, .035), (.026, .080), (.034, .115)]; C = giro(Q(9, (.018, 0), (.026, .03), (.028, .07), (.050, .130)), Q(9, (.050, .130), (.033, .140), (.036, .18), (.060, .255)), Q(10, (.060, .255), (.044, .265), (.044, .31), (.018, PU)), Q(6, (.018, PU), (.012, .355), (-.006, .315)), Q(6, (-.006, .315), (-.024, .345), (-.052, .368)), Q(7, (-.052, .368), (-.034, .31), (-.022, .245)), Q(8, (-.022, .245), (-.034, .245), (-.056, .262)), Q(8, (-.056, .262), (-.034, .19), (-.022, .125)), Q(5, (-.022, .125), (-.030, .125), (-.044, .135)), Q(8, (-.044, .135), (-.028, .08), (-.020, .03), (-.018, 0)))
    T = giro(Q(9, (.004, .090), (.012, .15), (.008, .21), (.020, .290)), Q(9, (.020, .290), (-.002, .21), (.000, .15), (.004, .090))); K = giro(Q(8, (.003, .080), (.016, .15), (.012, .21), (.024, .302)), Q(8, (.024, .302), (-.006, .21), (-.004, .15), (.003, .080))); pz = lastra('lama', su_(C), 'lama', .0050, .0005, lambda x, z: np.where(x > .01, .013, .008), buchi=[su_(T)]); pz += lastra('cuore', su_(K), 'brace', .0020, .0007, .005, dens=.8)
    W = [(0, -.016), (.022, -.019), (.046, -.009), (.068, .022), (.072, .056), (.058, .036), (.050, .030), (.050, .052), (.036, .030), (.026, .020), (0, .024)]; G = specchio(np.vstack([curva(W[:5], 11), curva(W[4:8], 7)[1:], curva(W[7:], 7)[1:]])); pz += lastra('vampe', su_(G), 'vampe', .0140, .0020, .009, dens=1.1); pz.append(tornio('gemma', (0, 0, GU + .002), (0, 1, 0), [(-.0215, .0005), (-.0190, .0065), (-.0140, .0105), (.0140, .0105), (.0190, .0065), (.0215, .0005)], 'gemma', 8)); pz.append(elsa()); capo = None
    for i, z in enumerate((-.060, .046)): p = anello(f'anello{i}', z, .0180, .0050, 'ferro'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pp = None
    for i in range(4): a = i * PI / 2 + PI / 4; p = dente(f'artiglio{i}', (.010 * math.cos(a), .009 * math.sin(a), -.064), (math.cos(a) * .55, math.sin(a) * .5, -1), .046, .0072, 'ferro', (-.021 * math.cos(a), -.018 * math.sin(a), 0), ns=5, n=6); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(tornio('tizzone', (0, 0, -.084), (0, 0, -1), [(-.013, .0005), (-.008, .0088), (.002, .0112), (.010, .0080), (.017, .0005)], 'gemma', 7, dens=1.2))
    def lama(r): d = lamaio(r, 'scoria', .009, base=.52, velo=.5, met=.78, ruv=.44, chiaro='#D8B49A'); x, z = xz(r); braci(d, r, .040, liscio(.002, .007, di(r)), 3, .055); return orlo_acceso(d, r, .0045, .95, np.where(x < .0, 1., .55))
    return pz, dict(lama=lama, brace=brace_, vampe=lambda r: orlo_acceso(braci(met(r, 'scoria', None, .0012, .55, .7, .45), r, .024, .8, 5), r, .0045), gemma=gemma_, ferro=lambda r: met(r, 'scoria', None, .001, .58, .75, .42), manico=lambda r: braci(fasciato(r, '#231917', None, .0145, 'giro', None, .5, .0015, .5), r, .024, .30, 7, .05)), nodi(.008)
FATTE = {1: s1, 5: s5, 10: s10, 15: s15, 20: s20, 26: s26}
