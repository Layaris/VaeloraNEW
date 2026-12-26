"""I sei spadoni. Guardia a GU, radice della lama a GU + RA, punta a GU + PU: le misure dello spadone di prima; la seconda mano sta a -.195."""
from attrezzi import *
from spada import pomo, osso_m, brace_, gemma_, _giri
GU, RA, PU = .118, .150, 1.330; LATO = 1024
A = lambda *P: np.array(P, float)
Q = lambda n, *P: ('c', list(P), n)
def su_(C, z=GU): return np.asarray(C, float) + [0, z]
def nodi(x=.012): return dict(base_lama=(x, 0, GU + RA + .03), punta_lama=(x, 0, GU + PU - .02))
def elsa(z0=-.272, z1=.100, r=.0168, **k): return manico(z0, z1, r, n=13, ns=9, gonfia=.0018, **k)

def s1():
    """del Viandante: una lunga tavola di ferro battuto con le spalle dritte, guardia a sbarra di legno ferrato, elsa di legno e corda, tela annodata."""
    M = curva([(.054, .012), (.056, .40), (.055, .80), (.052, 1.10), (.045, 1.225)], 14); C = specchio(np.vstack([[(.030, 0), (.030, .008), (.052, .010)], M, [(.024, 1.295), (0, PU)]])); pz = lastra('lama', su_(C), 'lama', .0075, .0008, .024)
    G = specchio(A((0, -.021), (.10, -.021), (.112, -.024), (.150, -.022), (.156, -.010), (.156, .010), (.150, .022), (.112, .024), (.10, .021), (0, .021))); pz += lastra('guardia', su_(G), 'legno', .0225, .0165, .006, dens=1.0); capo = None
    for i, x in enumerate((-.106, .106)): p = tornio(f'cerchio{i}', (x, 0, GU), (1, 0, 0), [(-.0135, .0320), (-.0105, .0345), (.0105, .0345), (.0135, .0320)], 'ferro', 8, angolo=30, schiaccia=.96); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pz.append(tornio('piastra', (0, 0, GU + .002), (0, 0, 1), [(-.026, .024), (-.022, .031), (.022, .031), (.026, .024)], 'ferro', 8, schiaccia=.86, angolo=30)); pz.append(elsa()); pz.append(pomo('pomo', -.276, [(-.010, .017), (-.004, .023), (.012, .0275), (.030, .0275), (.044, .021), (.050, .0005)], 'ferro', 8)); pz.append(tornio('nodo', (0, 0, -.045), (0, 0, 1), [(-.014, .018), (-.007, .0245), (.0, .0255), (.008, .0235), (.014, .018)], 'tela', 9, schiaccia=.9))
    for i, (a, l) in enumerate(((-.6, .150), (.3, .110))): q = np.linspace(0, 1, 7); pz.append(striscia(f'pezza{i}', np.stack([-.014 - .030 * np.sin(q * 1.8) + a * .018 * q, -.023 - .008 * np.sin(q * 4 + i), -.045 - q * l], 1), .026 + .010 * q, 'tela', seme=i + 2))
    def lama(r): d = lamaio(r, 'ferro1', .017, base=.62, battuto=.12, met=.84, ruv=.38, velo=.2, pulito=1.); x, z = xz(r); macchia(d, r, '#6A4A34', .16, .06, .1, .8, dove=liscio(.8, .1, z - GU) * liscio(.004, .012, di(r))); g = segno(r, [[(0, GU + .03), (0, GU + .86)]], .018); d['h'] -= disegni.sfoca(g, 3) * .0018; d['c'] = d['c'] * (1 - .20 * g)[..., None]; return d
    fe = lambda r: macchia(met(r, 'ferro1', None, .001, .56), r, '#5A3B28', .32, .02, .1, .85); return pz, dict(lama=lama, legno=lambda r: legno(r, '#94693F', '#56381F'), ferro=fe, manico=lambda r: fasciato(r, '#B48A58', None, .0105, 'corda', None, .7, .0016, .5) if False else fasciato(r, '#A87646', None, .021, 'giro', None, .7, .0018, .5), tela=lambda r: trama.tela(r, '#CDBE9C', .0022, usura=.7, col2='#8F7F60', filo=.12)), nodi(0)

def s5():
    """del Borgo: larga e corta di spalle, punta a scalpello, tre fasce di rame inchiodate, pomo ad anello con cordone rosso."""
    C = giro(Q(4, (.046, 0), (.050, .06)), Q(5, (.050, .06), (.078, .115), (.092, .135)), Q(18, (.092, .135), (.084, .45), (.084, .80), (.098, 1.10)), ('s', [(.104, 1.175), (.030, PU), (-.064, 1.290), (-.098, 1.175)]), Q(18, (-.098, 1.175), (-.084, .80), (-.084, .45), (-.092, .135)), Q(5, (-.092, .135), (-.078, .115), (-.050, .06)), Q(4, (-.050, .06), (-.046, 0))); pz = lastra('lama', su_(C), 'lama', .0078, .0007, lambda x, z: np.interp(z - GU, [0, .1, .14, 1.1, 1.3], [.012, .012, .030, .030, .036]))
    for i, (z, w, h) in enumerate(((.225, .0945, .030), (.500, .0895, .025), (.760, .0890, .021))): F = giro(('s', [(w, z - h), (w + .010, z - h * .4), (w + .010, z + h * .4), (w, z + h), (.030, z + h * .72), (0, z + h * 1.7), (-.030, z + h * .72), (-w, z + h), (-w - .010, z + h * .4), (-w - .010, z - h * .4), (-w, z - h), (0, z - h * .72)])); pz += lastra(f'fascia{i}', su_(F), 'rame', .0118, .0108, .003, dens=.85)
    G = specchio(np.vstack([[(0, -.024)], curva([(.03, -.024), (.08, -.022), (.118, -.012), (.150, .014)], 9), curva([(.158, .030), (.140, .034), (.112, .022), (.06, .020)], 9), [(0, .024)]])); pz += lastra('guardia', su_(G), 'rame', .0240, .0165, .007, dens=1.0); pz.append(tornio('scudetto', (0, 0, GU), (0, 1, 0), [(-.0290, .0005), (-.0275, .011), (-.0230, .0185), (.0230, .0185), (.0275, .011), (.0290, .0005)], 'ottone', 12)); pz.append(elsa()); capo = None
    for i, z in enumerate((-.262, -.090, .086)): p = anello(f'anello{i}', z, .0225, .0085, 'ottone'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    a = np.linspace(0, 2 * PI, 19)[:-1]; pz.append(tubo_('anellone', np.stack([.034 * np.cos(a), 0 * a, -.310 + .033 * np.sin(a)], 1), .0088, 'rame', ns=7, chiuso=True, su=(0, 1, 0), dens=.8)); pz.append(tornio('nodo', (0, 0, -.344), (0, 0, 1), [(-.013, .008), (-.006, .0135), (.006, .0135), (.013, .008)], 'rosso', 8)); pz += ciuffi('nappa', (0, 0, -.352), (0, 0, -1), .007, .110, 8, 2, 'nappa', 3, .16, .0085, 1., scarto=.12)
    def lama(r):
        d = lamaio(r, 'acciaio', .024, base=.60, velo=.24, pulito=1.); x, z = xz(r); L = [[(s * .030, GU + .27), (s * .030, GU + 1.13), (0, GU + 1.22)] for s in (1, -1)]; scava(d, r, segno(r, L, .0022), .0008, k=.55); g = segno(r, [[(0, GU + .03), (0, GU + 1.10)]], .022); d['h'] -= disegni.sfoca(g, 3) * .0020; d['c'] = d['c'] * (1 - .22 * g)[..., None]; R_ = [ellisse(0, GU + .875 + .085 * i, .0125 - .0016 * i, .024 - .003 * i, 4) for i in range(3)]; scava(d, r, segno(r, R_, .0024, True), .0008, '#5A1A12', .9); return d
    def rame(r):
        d = met(r, 'rame', None, .0012, .60, .82, .36)
        if 'x0' in r.p.extra:
            e = di(r); scava(d, r, np.clip(1.3 - np.abs(e - .0062) / .0010, 0, 1), .0007, '#2A0E06', .7); x0, z0 = r.p.extra['x0'], r.p.extra['z0']
            if 'fascia' in r.p.nome: borchia(d, r, [(r.W * .40, x - x0) for x in (-.074, -.042, 0, .042, .074)], .0088, 'ottone_', .0036)
            else: borchia(d, r, [(GU + (.004 if abs(x) < .1 else .012) - z0, x - x0) for x in (-.112, -.066, .066, .112)], .0072, 'ottone_', .0030)
        return macchia(d, r, '#4B7F6C', .20, .03, .1, .8, dove=cavo(d, r))
    return pz, dict(lama=lama, rame=rame, ottone=lambda r: met(r, 'ottone_', .52 + .12 * np.cos(tav(r)[1] * 6 * PI), .001, .60, .82, .36), rosso=lambda r: fasciato(r, '#A32A1E', None, .006, 'giro', None, .3, .0012, .3), manico=lambda r: (lambda d: trama.cucitura(d, r, np.abs(r.V - r.H * .5), .0026, .0100, '#BC5A48'))(fasciato(r, '#6E2A1E', None, .0195, 'giro', '#BC5A48', .5, .0015, .35)), nappa=lambda r: pelo(r, '#983A30', '#501C18', '#D9573C')), nodi()

def s10():
    """del Cacciatore: lama a un filo grossa come una mandibola, denti veri piantati sul dorso, pelliccia folta alla guardia, corna per elsa."""
    C = giro(Q(5, (.040, 0), (.044, .05), (.062, .115)), Q(24, (.062, .115), (.070, .34), (.082, .62), (.118, .90), (.146, 1.07)), Q(12, (.146, 1.07), (.158, 1.18), (.132, 1.285), (.070, PU)), Q(16, (.070, PU), (.010, 1.240), (-.040, 1.10), (-.066, .96)), Q(18, (-.066, .96), (-.074, .74), (-.070, .45), (-.066, .12)), Q(5, (-.066, .12), (-.046, .05), (-.040, 0))); F = giro(Q(16, (.072, 1.225), (.030, 1.13), (.012, 1.03), (.030, 1.05), (.060, 1.13), (.090, 1.20), (.072, 1.225))); pz = lastra('lama', su_(C), 'lama', .0085, .0009, lambda x, z: np.where(x > 0, np.interp(z - GU, [0, .1, .9, 1.3], [.012, .030, .048, .030]), .012)); capo = None
    # la mandibola d'osso sul dorso, con i denti
    J = giro(Q(14, (-.040, .150), (-.044, .45), (-.046, .74), (-.036, .930)), Q(5, (-.036, .930), (-.052, .985), (-.074, .955)), Q(14, (-.074, .955), (-.092, .74), (-.088, .45), (-.080, .150)), Q(4, (-.080, .150), (-.062, .128), (-.040, .150))); pz += lastra('mandibola', su_(J), 'mandibola', .0165, .0080, .014, dens=.95)
    for i, (z, l) in enumerate(((.205, .062), (.315, .074), (.430, .086), (.545, .094), (.660, .094), (.770, .084), (.870, .070))): p = dente(f'dente{i}', (-.076 - .010 * math.sin(min(1, z / .74) * PI / 2), 0, GU + z), (-1, 0, .35), l, .0185, piega=(.006, 0, .036), capo=capo, ns=7); capo = capo or p; pz.append(p)
    for i, z in enumerate((.262, .488, .712)):      # legacci di cuoio che fermano la mandibola alla lama
        p = tornio(f'laccio{i}', (-.060, 0, GU + z), (0, 0, 1), [(-.013, .040), (-.009, .0475), (.009, .0475), (.013, .040)], 'laccio', 10, schiaccia=.50); i and gem(p, pz[-1]); pz.append(p)
    z1 = dente('corno_a', (.014, 0, GU - .002), (1, 0, -.10), .150, .0215, piega=(-.022, 0, .098), n=8, ns=8); z2 = dente('corno_b', (-.014, 0, GU - .002), (-1, 0, -.10), .150, .0215, piega=(.022, 0, .098), n=8, ns=8, capo=z1); pz += [z1, z2]; pz += ciuffi('pelo', (0, 0, GU + .030), (0, 0, -1), .030, .105, 10, 3, 'pelo', 4, .50, .0205); pz.append(tornio('nocca', (0, 0, GU + .030), (0, 0, 1), [(-.020, .030), (-.008, .040), (.008, .040), (.020, .033), (.028, .012)], 'laccio', 12, schiaccia=.7))
    pz.append(elsa(z1=.075)); capo = None
    for i, z in enumerate((-.268, -.098)): p = tornio(f'ghiera{i}', (0, 0, z), (0, 0, -1), [(-.012, .0185), (-.007, .0225), (.007, .0225), (.012, .0185)], 'ferro', 10, schiaccia=.85); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pz.append(dente('artiglio', (0, 0, -.272), (0, 0, -1), .098, .0200, piega=(.052, 0, .012), n=7, ns=8, capo=z1)); pz += ciuffi('coda', (0, 0, -.262), (0, 0, -1), .016, .075, 7, 1, 'pelo', 7, .35, .0150)
    def lama(r):
        d = lamaio(r, 'brunito', .026, base=.50, velo=.6, met=.86, ruv=.36, chiaro='#D5DCE2'); q = np.array([(np.interp(t, [0, .5, .8, 1.04], [.012, .010, .030, .070]), GU + .16 + t) for t in np.linspace(0, 1.0, 56)]); g = []
        for i in range(3, 53, 3): a = q[i]; T = q[min(i + 1, 55)] - q[i - 1]; T /= np.linalg.norm(T); n_ = A(T[1], -T[0]); l = .022 * np.interp(i, [3, 36, 53], [.8, 1.2, .7]); g += [[a - n_ * l - T * l * .7, a, a + n_ * l - T * l * .7]]
        return scava(d, r, segno(r, g + [q[1:55]], .0026), .0011, '#07090C', .85)
    def mand(r): e = di(r); return osso(r, np.clip(1.3 - np.abs(e - .0075) / .0010, 0, 1) * .5, '#D3C29C')
    return pz, dict(lama=lama, osso=dente_, mandibola=mand, laccio=lambda r: fasciato(r, '#4A3020', None, .009, 'giro', None, .6, .0014, .15), pelo=lambda r: pelo(r, '#8A7358', '#33261B', '#D9CBB0'), ferro=lambda r: met(r, 'brunito', None, .001, .55), manico=lambda r: fasciato(r, '#5B3F2A', '#A58B62', .0175, 'corda', None, .5, .0014, .3)), nodi(.02)

def s15():
    """dei Predoni: lastra di ferro nero strappata a una porta, filo a sega, uncino in cima, tre fori, catena di bende rosse, guardia di chiodi."""
    fi = dentella([(.066, .250), (.078, .55), (.092, .85), (.104, 1.080)], .092, lambda t: -.024 - .010 * t, .80); C = giro(('s', [(.036, 0), (.038, .10), (.066, .150)]), ('s', fi), ('s', [(.122, 1.15), (.098, 1.250), (.030, PU), (-.060, 1.318), (-.142, 1.225), (-.156, 1.130), (-.112, 1.190), (-.066, 1.185), (-.070, 1.06)]), ('s', [(-.074, .93), (-.104, .905), (-.076, .845), (-.072, .60), (-.106, .575), (-.074, .515), (-.066, .25), (-.066, .150), (-.038, .10), (-.036, 0)])); F = [ellisse(.012, .700, .019, .019, 12), ellisse(.022, .865, .024, .024, 12), ellisse(.020, 1.050, .030, .030, 12)]; pz = lastra('lama', su_(C), 'lama', .0088, .0018, lambda x, z: np.where(x > .025, .028, .010), buchi=[su_(f) for f in F])
    z = np.linspace(GU + .165, GU + .420, 15); r_ = .0715 + .0032 * np.sin(np.arange(15) * 2.1); pz.append(tubo_('benda', np.stack([.0010 + 0 * z, 0 * z, z], 1), r_, 'benda', ns=10, schiaccia=.26, su=(1, 0, 0), dens=.85, angolo=60))
    for i, (x0, z0, l, s) in enumerate(((.062, GU + .23, .23, 1), (-.062, GU + .36, .20, -1), (-.050, GU + .24, .15, -1), (.030, GU + .19, .17, 1))): q = np.linspace(0, 1, 8); pz.append(striscia(f'coda{i}', np.stack([x0 + s * (.075 * np.sin(q * 1.6)), -.020 - .020 * np.sin(q * 5 + i), z0 - q * l], 1), .034 - .006 * q, 'benda_c', seme=i + 4, sfilata=.04, dens=.8))
    pp = None
    for i, (dx, dz, l, pi_) in enumerate(((1, .05, .175, (-.03, 0, .080)), (-1, .05, .175, (.03, 0, -.060)), (1, .9, .095, (.02, 0, 0)), (-1, .9, .095, (-.02, 0, 0)))): p = dente(f'punta{i}', (0, 0, GU), (dx, 0, dz), l, .0200, 'ferro', pi_, ns=4, n=6, dens=.9); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(tornio('blocco', (0, 0, GU), (0, 0, 1), [(-.026, .024), (-.020, .038), (.020, .038), (.026, .024)], 'ferro', 6, schiaccia=.70, angolo=20)); pz.append(elsa()); capo = None
    for i, z in enumerate((-.268, -.095)): p = tornio(f'ghiera{i}', (0, 0, z), (0, 0, -1), [(-.011, .018), (-.008, .0235), (.008, .0235), (.011, .018)], 'ferro', 8, schiaccia=.85); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for i in range(3): p = dente(f'chiodo{i}', (0, 0, -.284), (math.cos(PI * (.5 + i) / 3 + PI) * 1., 0, -.55 - .5 * (i == 1)), .062, .0130, 'ferro', ns=4, n=4, dens=.9); gem(p, pp); pz.append(p)
    q = np.linspace(0, 1, 7); pz.append(striscia('coda_p', np.stack([.016 * np.sin(q * 3) + .010, -.018 - .012 * q, -.270 - .150 * q], 1), .028, 'benda_c', seme=9, sfilata=.04, dens=.8))
    def lama(r):
        d = lamaio(r, 'nero', .018, base=.50, velo=.6, battuto=1., met=.80, ruv=.42, chiaro='#C9C6C2'); macchia(d, r, '#5B2A18', .40, .05, .15, .85, dove=liscio(.003, .014, di(r))); rs = np.random.RandomState(4); scava(d, r, segno(r, [[(x_, GU + z_), (x_ + rs.uniform(-.05, .05), GU + z_ + rs.uniform(.03, .10))] for x_, z_ in zip(rs.uniform(-.05, .08, 18), rs.uniform(.4, 1.2, 18))], .0016), .0008, '#050505', .8); x0, z0 = r.p.extra['x0'], r.p.extra['z0']; return borchia(d, r, [(GU + z_ - z0, x_ - x0) for x_, z_ in ((-.045, .47), (-.047, .64), (-.047, .79), (-.047, .98), (-.045, 1.13), (.040, .47), (.050, .57))], .0095, 'nero', .0040)
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'nero', None, .001, .56, .78, .42), r, '#5B2A18', .30, .02, .1, .85), manico=lambda r: fasciato(r, '#1E1A19', None, .0205, 'giro', None, .8, .0019, .6), benda=lambda r: _giri(r, .034), benda_c=lambda r: benda(r)), nodi()

def s20():
    """dei Tumuli: foglia gigante di bronzo antico con due occhi tondi alla radice, costola alta, spirali incise; guardia di due ossa incrociate."""
    M = np.vstack([curva([(.040, 0), (.044, .05), (.086, .12), (.104, .185), (.092, .260), (.060, .330)], 14), curva([(.060, .330), (.066, .48), (.094, .70), (.112, .87), (.104, 1.02), (.066, 1.19), (0, PU)], 24)[1:]]); C = specchio(M); F = [ellisse(s * .055, .190, .0225, .0225, 14) for s in (1, -1)]; pz = lastra('lama', su_(C), 'lama', .0085, .0007, lambda x, z: np.interp(z - GU, [0, .12, .33, .85, 1.3], [.010, .016, .016, .042, .018]), costole=[(su_([(0, .012), (0, .18), (0, .33), (0, .60), (0, .90), (0, 1.22)]), [.0150, .0150, .0145, .0135, .0120, .0070])], buchi=[su_(f) for f in F])
    capo = None
    for s in (1, -1):      # due ossa lunghe incrociate
        P = np.stack([s * np.linspace(-.150, .150, 11), s * .0125 + 0 * np.linspace(0, 1, 11), GU + np.linspace(-.030, .056, 11)], 1); r_ = [.0165, .0225, .0190, .0135, .0118, .0115, .0118, .0135, .0190, .0225, .0165]; p = tubo_(f'osso{s}', P, r_, 'femore', ns=8, su=(0, 1, 0), dens=1.); capo and gem(p, capo); capo = capo or p; pz.append(p)
    kn = None
    for s in (1, -1):
        for e in (1, -1):
            for k in (1, -1): o = A(e * .154, s * .0125, GU + s * e * .043 + .013 + k * .0135); p = tornio(f'nodo{s}{e}{k}', o, (e, 0, .3 * s * e), [(-.014, .006), (-.007, .0140), (.004, .0150), (.012, .0085), (.015, .0005)], 'nocca', 7); kn and gem(p, kn); kn = kn or p; pz.append(p)
    pz.append(tornio('legatura', (0, 0, GU + .012), (0, 0, 1), [(-.030, .026), (-.022, .036), (.022, .036), (.030, .026)], 'corda', 10, schiaccia=.92)); pz.append(elsa(r=.0162)); capo = None
    for i, z in enumerate((-.266, -.180, -.094, -.010, .078)): p = anello(f'anello{i}', z, .0218, .0068, 'bronzo'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    R_ = None
    for s in (1, -1): p = tubo_(f'riccio{s}', spirale((s * .044, 0, -.306), .035, .0035, 1.6, 26, PI if s > 0 else 0., -s), np.linspace(.0108, .0048, 26), 'bronzo', ns=6, su=(0, 1, 0), dens=.8); R_ and gem(p, R_); R_ = R_ or p; pz.append(p)
    pz.append(tornio('collo', (0, 0, -.274), (0, 0, -1), [(-.012, .0180), (-.004, .0235), (.008, .0210), (.026, .0150), (.044, .0180), (.052, .0005)], 'bronzo', 10, schiaccia=.9))
    def lama(r):
        d = lamaio(r, 'bronzo_a', .020, base=.60, velo=.14, met=.84, ruv=.36, chiaro='#F0E0B4'); L = []
        for s in (1, -1):
            for zc, rr in ((.44, .0170), (.56, .0220), (.70, .0290), (.86, .0340), (1.01, .0270), (1.11, .0180)): t = np.linspace(0, 1, 50); an = s * t * 2.3 * 2 * PI - PI / 2; L.append(np.stack([s * (rr + .0110) + np.cos(an) * rr * (1 - t * .85), GU + zc + np.sin(an) * rr * (1 - t * .85)], 1))
            L.append(np.stack([s * np.interp(np.linspace(0, 1, 60), [0, 1], [.0090, .0060]), np.linspace(GU + .30, GU + 1.22, 60)], 1)); L.append(np.vstack([(l := ellisse(s * .055, GU + .190, .0300, .0300, 26)), l[:1]]))
        scava(d, r, segno(r, L, .0026), .0012, '#241405', .85); return verderame(d, r, .9, .07)
    br = lambda r: verderame(met(r, 'bronzo_a', .52 + .10 * np.cos(tav(r)[1] * 10 * PI), .0010, .60, .82, .38), r, .7, .02)
    def fem(r): u, v = tav(r); a = np.abs(((v * 9) % 1) - .5) * 2; k = np.clip(1.3 - np.abs(a - .85) / .10, 0, 1) * (np.abs(v - .5) < .26); return osso(r, k * .8, '#D6C6A0')
    return pz, dict(lama=lama, femore=fem, nocca=lambda r: osso(r, None, '#DACBA8'), corda=lambda r: fasciato(r, '#6E5434', '#94784E', .0070, 'giro', None, .5, .0016, .12), bronzo=br, manico=lambda r: osso_m(r, .017)), nodi(0)

def s26():
    """delle Braci: vampa di ferro scuro a due punte con il cuore aperto che arde da cima a fondo, denti di fiamma sul dorso, guardia a corona di vampe."""
    C = giro(Q(5, (.042, 0), (.046, .06), (.060, .110)), Q(12, (.060, .110), (.074, .18), (.112, .300)), Q(14, (.112, .300), (.080, .325), (.078, .46), (.138, .720)), Q(16, (.138, .720), (.098, .745), (.104, .88), (.166, 1.060)), Q(14, (.166, 1.060), (.128, 1.080), (.124, 1.20), (.050, PU)), Q(10, (.050, PU), (.052, 1.23), (.004, 1.085)), Q(9, (.004, 1.085), (-.030, 1.170), (-.112, 1.285)), Q(11, (-.112, 1.285), (-.084, 1.13), (-.062, .960)), Q(6, (-.062, .960), (-.080, .965), (-.136, 1.020)), Q(12, (-.136, 1.020), (-.090, .84), (-.066, .640)), Q(6, (-.066, .640), (-.084, .640), (-.130, .690)), Q(12, (-.130, .690), (-.084, .51), (-.064, .330)), Q(6, (-.064, .330), (-.080, .325), (-.112, .360)), Q(12, (-.112, .360), (-.074, .22), (-.060, .110)), Q(5, (-.060, .110), (-.046, .06), (-.042, 0)))
    T = giro(Q(20, (.006, .230), (.030, .40), (.016, .58), (.046, .78), (.040, .92), (.060, 1.080)), Q(20, (.060, 1.080), (.018, .93), (.016, .79), (-.012, .60), (.004, .40), (.006, .230))); K = giro(Q(14, (.002, .205), (.040, .40), (.026, .58), (.056, .78), (.050, .92), (.068, 1.110)), Q(14, (.068, 1.110), (.008, .93), (.006, .79), (-.022, .60), (-.006, .40), (.002, .205))); pz = lastra('lama', su_(C), 'lama', .0095, .0009, lambda x, z: np.where(x > .03, .030, .017), buchi=[su_(T)]); pz += lastra('cuore', su_(K), 'brace', .0034, .0010, .010, dens=.7)
    W = [(0, -.032), (.050, -.038), (.104, -.018), (.152, .044), (.166, .118), (.136, .078), (.112, .060), (.120, .112), (.088, .070), (.066, .044), (.044, .038), (0, .050)]; G = specchio(np.vstack([curva(W[:5], 14), curva(W[4:8], 9)[1:], curva(W[7:], 10)[1:]])); pz += lastra('vampe', su_(G), 'vampe', .0235, .0035, .018, dens=1.0); pz.append(tornio('gemma', (0, 0, GU + .006), (0, 1, 0), [(-.0345, .0005), (-.0310, .0110), (-.0230, .0185), (.0230, .0185), (.0310, .0110), (.0345, .0005)], 'gemma', 9)); pz.append(elsa(r=.0172)); capo = None
    for i, z in enumerate((-.264, -.180, -.096, .084)): p = anello(f'anello{i}', z, .0225, .0070, 'ferro'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pp = None
    for i in range(5): a = i * 2 * PI / 5 + PI / 2; p = dente(f'artiglio{i}', (.015 * math.cos(a), .013 * math.sin(a), -.268), (math.cos(a) * .62, math.sin(a) * .55, -1), .088, .0115, 'ferro', (-.040 * math.cos(a), -.034 * math.sin(a), 0), ns=5, n=6); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(tornio('tizzone', (0, 0, -.304), (0, 0, -1), [(-.026, .0005), (-.016, .0150), (.002, .0195), (.018, .0140), (.032, .0005)], 'gemma', 8, dens=1.1))
    def lama(r): d = lamaio(r, 'scoria', .018, base=.52, velo=.5, met=.78, ruv=.44, chiaro='#D8B49A'); x, z = xz(r); braci(d, r, .085, liscio(.003, .014, di(r)), 3, .05); orlo_acceso(d, r, .0080, .95, np.where(x < .0, 1., .55)); return d
    return pz, dict(lama=lama, brace=brace_, vampe=lambda r: orlo_acceso(braci(met(r, 'scoria', None, .0012, .55, .7, .45), r, .045, .8, 5), r, .0085), gemma=gemma_, ferro=lambda r: met(r, 'scoria', None, .001, .58, .75, .42), manico=lambda r: braci(fasciato(r, '#231917', None, .0195, 'giro', None, .5, .0018, .5), r, .04, .30, 7, .05)), nodi(.015)
FATTE = {1: s1, 5: s5, 10: s10, 15: s15, 20: s20, 26: s26}
