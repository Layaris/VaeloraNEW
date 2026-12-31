"""Le sei spade. Guardia a GU, punta a GU + PU: le misure della sciabola del Guerriero."""
from attrezzi import *
GU, PU = .115, .870
A = lambda *P: np.array(P, float)
def su_(C, z=GU): return np.asarray(C, float) + [0, z]
def nodi(x=.012): return dict(base_lama=(x, 0, GU + .03), punta_lama=(x, 0, GU + PU - .02))
def pomo(nome, z, prof, mat, ns=12): return tornio(nome, (0, 0, z), (0, 0, -1), prof, mat, ns)

def s1():
    """del Viandante: spada dritta da viaggio. Ferro battuto, guardia a sbarra, cuoio chiaro, una pezza di tela annodata."""
    C = giro(('s', [(.026, 0), (.032, .012), (.034, .30)]), ('c', [(.034, .30), (.033, .60), (.028, .76), (.016, .835), (0, PU)], 14), ('c', [(0, PU), (-.016, .835), (-.028, .76), (-.033, .60), (-.034, .30)], 14), ('s', [(-.032, .012), (-.026, 0)])); pz = lastra('lama', su_(C), 'lama', .0052, .0004, .017)
    g = curva([(0, .000), (.05, -.001), (.086, .010), (.104, .020)], 9); h = np.interp(np.arange(9), [0, 2, 6, 8], [.013, .0095, .0085, .0125]); G = np.vstack([g + np.c_[0 * h, -h], (g + np.c_[0 * h, h])[::-1]]); G = np.vstack([G[:9], G[9:]]); D = np.vstack([G[:9], G[9:-1], (G[9:-1] * [-1, 1])[::-1], (G[1:9] * [-1, 1])[::-1]]); D = giro(('s', D)); pz += lastra('guardia', su_(D, GU), 'guardia', .0125, .0095, .004, dens=1.2)
    pz.append(manico(-.092, .104, .0150, gonfia=.0022)); pz.append(tornio('pomo', (0, 0, -.116), (0, 1, 0), [(-.0135, .0005), (-.0135, .011), (-.0095, .013), (-.0095, .0255), (-.005, .0285), (.005, .0285), (.0095, .0255), (.0095, .013), (.0135, .011), (.0135, .0005)], 'pomo', 14))
    pz.append(tornio('nodo', (0, 0, .088), (0, 0, 1), [(-.011, .0165), (-.006, .0215), (.0, .0225), (.007, .0205), (.011, .0165)], 'tela', 9, schiaccia=.9))
    for i, (a, l) in enumerate(((-.5, .085), (.35, .062))): q = np.linspace(0, 1, 6); pz.append(striscia(f'pezza{i}', np.stack([-.012 - .022 * np.sin(q * 1.8) + a * .012 * q, -.020 - .006 * np.sin(q * 4 + i), .088 - q * l], 1), .019 + .008 * q, 'tela', seme=i + 2))
    def lama(r): d = lamaio(r, 'ferro1', .012, base=.62, battuto=.12, met=.90, ruv=.30, velo=.2, pulito=1.); x, z = xz(r); macchia(d, r, '#6A4A34', .16, .035, .1, .8, dove=liscio(.55, .1, z - GU) * liscio(.004, .009, di(r))); g = segno(r, [[(0, GU + .02), (0, GU + .52)]], .010); d['h'] -= disegni.sfoca(g, 2) * .0010; d['c'] = d['c'] * (1 - .16 * g)[..., None]; return d
    return pz, dict(lama=lama, guardia=lambda r: macchia(met(r, 'ferro1', None, .001, .56), r, '#5A3B28', .32, .02, .1, .85), pomo=lambda r: met(r, 'ferro1', .55 + .2 * np.cos(tav(r)[1] * 8 * PI), .001, .55), manico=lambda r: fasciato(r, '#B07D4E', None, .0175, 'giro', None, .7, .0016, .5), tela=lambda r: trama.tela(r, '#CDBE9C', .0022, usura=.7, col2='#8F7F60', filo=.12)), nodi(0)

def s5():
    """del Borgo: lama larga da guardia cittadina, dorso cerchiato di rame e chiodi, archetto di rame davanti alle nocche, cuoio rosso cucito."""
    do = [(-.030, 0), (-.033, .22), (-.034, .46), (-.032, .640)]; C = giro(('c', [(.030, 0), (.034, .20), (.045, .40), (.058, .56), (.064, .66), (.056, .745), (.026, .818), (-.034, PU)], 26), ('c', [(-.034, PU), (-.028, .790), (-.027, .715), (-.032, .640)], 9), ('c', do[::-1], 6)); pz = lastra('lama', su_(C), 'lama', .0046, .0004, lambda x, z: np.where(x > .0, .020, .007))
    B = giro(('c', [(-.012, .004), (-.013, .22), (-.014, .44), (-.016, .600)], 8), ('s', [(-.024, .628), (-.037, .640)]), ('c', [(-.0385, .60), (-.040, .44), (-.039, .22), (-.036, .004)], 8)); pz += lastra('dorso', su_(B), 'rame', .0082, .0060, .003, dens=1.0)
    G = giro(('c', [(-.060, -.004), (-.050, -.016), (.0, -.014), (.050, -.015), (.074, -.008)], 12), ('c', [(.074, .006), (.040, .014), (0, .016), (-.036, .014), (-.066, .010)], 12)); pz += lastra('guardia', su_(G), 'rame', .019, .015, .005, dens=1.1)
    a = curva([(.066, 0, GU - .002), (.080, 0, .075), (.080, 0, .0), (.066, 0, -.065), (.034, 0, -.104), (.004, 0, -.112)], 15); pz.append(tubo_('archetto', a, np.interp(np.arange(15), [0, 6, 14], [.0072, .0100, .0060]), 'rame', ns=7, schiaccia=1.5, su=(1, 0, 0), dens=.9))
    pz.append(manico(-.090, .104, .0150)); pz.append(pomo('pomo', -.092, [(-.004, .0145), (0, .0190), (.004, .0165), (.010, .0215), (.022, .0225), (.033, .0150), (.038, .0005)], 'pomo')); an = anello('collare', .092, .0195, .008, 'pomo'); pz.append(an)
    pz.append(pomo('nappa_t', -.132, [(-.004, .0030), (.002, .0085), (.012, .0095), (.016, .0080)], 'pomo', 8)); pz += ciuffi('nappa', (0, 0, -.142), (0, 0, -1), .005, .070, 7, 2, 'nappa', 3, .16, .0062, 1., scarto=.12)
    def lama(r):
        d = lamaio(r, 'acciaio', .015, base=.60, velo=.26, pulito=1.); x, z = xz(r); q = curva([(.006, GU + .05), (.009, GU + .25), (.014, GU + .44), (.018, GU + .62)], 40); f = segno(r, [q + [.0, 0]], .0075); d['h'] -= disegni.sfoca(f, 1.6) * .0016; d['c'] = d['c'] * (1 - .20 * f)[..., None]; scava(d, r, segno(r, [q + [.0065, 0], q - [.0065, 0]], .0012), .0005, k=.5)
        s = [ellisse(.018 - .005 * i, GU + .655 + .022 * i, .0042 - .0006 * i, .0042 - .0006 * i, 14) for i in range(3)]; scava(d, r, segno(r, s, .0012, True), .0006, k=.7); return d
    def rame(r):
        d = met(r, 'rame', None, .0012, .60, .82, .36); x, z = xz(r) if 'x0' in r.p.extra else (r.P[..., 0], r.P[..., 2])
        if r.p.nome.startswith('dorso'): e = di(r); scava(d, r, np.clip(1.3 - np.abs(e - .0055) / .0008, 0, 1), .0006, '#2A0E06', .7); borchia(d, r, [(GU + .03 + .0585 * i - r.p.extra['z0'], np.interp(.03 + .0585 * i, [0, .6], [-.0245, -.0275]) - r.p.extra['x0']) for i in range(11)], .0060, 'ottone_', .0030)
        if r.p.nome.startswith('guardia'): e = di(r); scava(d, r, np.clip(1.3 - np.abs(e - .0050) / .0009, 0, 1), .0006, '#2A0E06', .7); borchia(d, r, [(GU - r.p.extra['z0'], q - r.p.extra['x0']) for q in (-.040, .046)], .0055, 'ottone_', .0024)
        return macchia(d, r, '#4B7F6C', .20, .03, .1, .8, dove=cavo(d, r))
    return pz, dict(lama=lama, rame=rame, pomo=lambda r: met(r, 'rame', .5 + .28 * np.cos(tav(r)[1] * 6 * PI), .001, .60, .82, .36), manico=lambda r: (lambda d: trama.cucitura(d, r, np.abs(r.V - r.H * .5), .0022, .0085, '#BC5A48'))(fasciato(r, '#6E2A1E', None, .0165, 'giro', '#BC5A48', .5, .0013, .35)), nappa=lambda r: pelo(r, '#983A30', '#501C18', '#D9573C')), nodi()

def s10():
    """del Cacciatore: sciabola a zanna, ventre largo e punta che torna verso il dorso (28/12: prima si piegava verso il filo e in mano sembrava rovesciata), ferro brunito, denti di lupo legati sul dorso, pelliccia alla guardia, due zanne per elsa."""
    C = giro(('c', [(.027, 0), (.034, .13), (.034, .30), (.041, .46), (.044, .57), (.034, .69), (.004, .79), (-.058, PU)], 28), ('c', [(-.058, PU), (-.052, .800), (-.044, .690), (-.038, .570), (-.034, .420), (-.031, .24), (-.028, .10), (-.027, 0)], 24)); pz = lastra('lama', su_(C), 'lama', .0050, .0005, lambda x, z: np.interp(z - GU, [0, .3, .6, .85], [.012, .018, .026, .020]))
    capo = None
    for i, (x, z, l) in enumerate(((-.030, .115, .052), (-.031, .195, .058), (-.031, .275, .062), (-.031, .355, .060), (-.032, .432, .054), (-.034, .505, .044))): p = dente(f'dente{i}', (x + .012, 0, GU + z), (-1, 0, .45), l + .012, .0105, piega=(.004, 0, .022), capo=capo); capo = capo or p; pz.append(p)
    # la corda che li lega: un giro fra un dente e l'altro
    L = curva([(-.026, 0, GU + .075), (-.027, 0, GU + .3), (-.028, 0, GU + .46), (-.030, 0, GU + .535)], 40); th = np.linspace(0, 13 * 2 * PI, 118); K = L[np.linspace(0, 39, 118).astype(int)] + np.stack([.0100 * np.cos(th), .0078 * np.sin(th), 0 * th], 1); pz.append(tubo_('corda', K, .0023, 'corda', ns=4, dens=.5))
    z1 = dente('zanna_a', (.012, 0, GU - .004), (1, 0, -.02), .098, .0145, piega=(-.012, 0, .052), n=7, ns=8); z2 = dente('zanna_b', (-.012, 0, GU - .004), (-1, 0, -.02), .080, .0140, piega=(.010, 0, -.040), n=7, ns=8, capo=z1); pz += [z1, z2]
    pz += ciuffi('pelo', (0, 0, GU + .004), (0, 0, -1), .017, .066, 9, 3, 'pelo', 4, .50, .0135); pz.append(tornio('nocca', (0, 0, GU + .002), (0, 0, 1), [(-.014, .017), (-.006, .0225), (.006, .0225), (.014, .0190), (.018, .006)], 'cuoio', 10, schiaccia=.8))
    pz.append(manico(-.092, .08, .0150)); pz.append(tornio('ghiera', (0, 0, -.092), (0, 0, -1), [(-.010, .0165), (-.005, .0195), (.006, .0195), (.010, .0165)], 'ferro', 10, schiaccia=.85)); pz.append(dente('artiglio', (0, 0, -.098), (0, 0, -1), .058, .0150, piega=(.034, 0, .006), n=6, ns=8, capo=z1))
    def lama(r):
        d = lamaio(r, 'brunito', .018, base=.54, velo=.35, met=.90, ruv=.30, chiaro='#C9CBC9'); x, z = xz(r); q = np.array([(np.interp(t, [0, .3, .5, .66], [.002, .003, .004, -.006]), GU + .05 + t) for t in np.linspace(0, .66, 40)]); g = []
        for i in range(4, 36, 3): a = q[i]; T = q[min(i + 1, 39)] - q[i - 1]; T /= np.linalg.norm(T); n_ = A(T[1], -T[0]); l = .013 * np.interp(i, [4, 24, 36], [.8, 1.1, .7]); g += [[a - n_ * l - T * l * .7, a, a + n_ * l - T * l * .7]]
        return scava(d, r, segno(r, g + [q[2:38]], .0014), .0008, '#0B0A09', .60)
    return pz, dict(lama=lama, osso=dente_, corda=lambda r: trama.tela(r, '#A58B62', .0018, usura=.6, col2='#5B4427', filo=.2), pelo=lambda r: pelo(r, '#8A7358', '#33261B', '#D9CBB0'), cuoio=lambda r: trama.cuoio(r, '#4A3323', .6, .6), ferro=lambda r: met(r, 'brunito', None, .001, .55), manico=lambda r: fasciato(r, '#5B3F2A', '#A58B62', .0150, 'corda', None, .5, .0013, .3)), nodi(-.006)

def s15():
    """dei Predoni: mannaia storta di ferro nero, filo a sega, uncino in punta, due fori, bende rosse strette sulla lama, guardia di punte piegate."""
    fi = dentella([(.034, .175), (.050, .36), (.066, .54), (.076, .690)], .064, lambda t: -.017 - .006 * t, .78); C = giro(('s', [(.028, 0), (.030, .150)]), ('s', fi), ('s', [(.088, .735), (.070, .800), (.018, PU), (-.052, .858), (-.092, .800), (-.052, .806), (-.030, .778), (-.034, .700)]), ('s', [(-.040, .60), (-.058, .585), (-.041, .545), (-.036, .36), (-.054, .345), (-.035, .305), (-.030, .15), (-.028, 0)])); F = [ellisse(.012, .470, .0125, .0125, 10), ellisse(.020, .585, .0155, .0155, 10)]; pz = lastra('lama', su_(C), 'lama', .0056, .0010, lambda x, z: np.where(x > .015, .019, .007), buchi=[su_(f) for f in F])
    # bende rosse sulla radice della lama
    z = np.linspace(GU + .022, GU + .150, 12); r_ = .036 + .0022 * np.sin(np.arange(12) * 2.1); pz.append(tubo_('benda', np.stack([.0005 + 0 * z, 0 * z, z], 1), r_, 'benda', ns=10, schiaccia=.36, su=(1, 0, 0), dens=1.1, angolo=60))
    for i, (x0, z0, l, s) in enumerate(((.030, GU + .060, .115, 1), (-.028, GU + .118, .090, -1), (.012, GU + .040, .080, 1))): q = np.linspace(0, 1, 7); pz.append(striscia(f'coda{i}', np.stack([x0 + s * (.040 * np.sin(q * 1.7)), -.014 - .012 * np.sin(q * 5 + i), z0 - q * l], 1), .021 - .004 * q, 'benda_c', seme=i + 4, sfilata=.03))
    for i, (dx, l, pi_) in enumerate(((1, .125, (-.020, 0, .062)), (-1, .098, (.012, 0, -.044)))): p = dente(f'punta{i}', (0, 0, GU), (dx, 0, .06), l, .0145, 'ferro', pi_, ns=4, n=6, dens=1.0); pz.append(p if not i else gem(p, pz[-1]))
    pz.append(tornio('blocco', (0, 0, GU), (0, 0, 1), [(-.017, .016), (-.013, .026), (.013, .026), (.017, .016)], 'ferro', 6, schiaccia=.75, angolo=20)); pz.append(manico(-.096, .10, .0152)); a = np.linspace(0, 2 * PI, 15)[:-1]; pz.append(tubo_('anellone', np.stack([.026 * np.cos(a), 0 * a, -.124 + .025 * np.sin(a)], 1), .0062, 'ferro', ns=5, chiuso=True, su=(0, 1, 0), dens=.9)); pz.append(tornio('ghiera', (0, 0, -.094), (0, 0, -1), [(-.009, .015), (-.006, .0200), (.006, .0200), (.009, .015)], 'ferro', 8, schiaccia=.85))
    q = np.linspace(0, 1, 6); pz.append(striscia('coda_p', np.stack([.012 * np.sin(q * 3), -.008 - .010 * q, -.145 - .080 * q], 1), .020, 'benda_c', seme=9, sfilata=.03))
    def lama(r):
        d = lamaio(r, 'nero', .013, base=.50, velo=.6, battuto=1., met=.80, ruv=.42, chiaro='#C9C6C2'); x, z = xz(r); macchia(d, r, '#5B2A18', .36, .03, .15, .85, dove=liscio(.003, .010, di(r))); rs = np.random.RandomState(4); scava(d, r, segno(r, [[(x_, GU + z_), (x_ + rs.uniform(-.03, .03), GU + z_ + rs.uniform(.02, .06))] for x_, z_ in zip(rs.uniform(-.02, .05, 14), rs.uniform(.2, .75, 14))], .0011), .0006, '#050505', .8); return d
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'nero', None, .001, .56, .78, .42), r, '#5B2A18', .30, .02, .1, .85), manico=lambda r: fasciato(r, '#1E1A19', None, .0170, 'giro', None, .8, .0017, .6), benda=lambda r: _giri(r), benda_c=lambda r: benda(r)), nodi()
def _giri(r, passo=.022):
    d = benda(r); q = (r.U + r.V * .22) / passo; a = q % 1; d['c'] = d['c'] * (.50 + .55 * liscio(0, .35, a))[..., None]; d['h'] = d['h'] + a * .0014; return d

def s20():
    """dei Tumuli: spada a foglia di bronzo antico, costola alta, spirali incise, verderame; guardia a mezzaluna d'osso inciso e pomo a due riccioli."""
    M = curva([(.030, 0), (.024, .060), (.023, .16), (.034, .32), (.052, .48), (.056, .585), (.046, .70), (.024, .800), (0, PU)], 26); C = specchio(M); pz = lastra('lama', su_(C), 'lama', .0056, .0004, lambda x, z: np.interp(z - GU, [0, .16, .55, .87], [.008, .009, .022, .012]), costole=[(su_([(0, .012), (0, .3), (0, .6), (0, .80)]), [.0098, .0092, .0084, .0050])])
    q = np.linspace(-1, 1, 19); a = np.stack([q * .098, .040 * np.abs(q) ** 2.2 + .0], 1); b = np.stack([q * .080, .012 + .020 * np.abs(q) ** 2.6], 1); G = giro(('s', np.vstack([a + [0, -.020], (b + [0, .006])[::-1]]))); pz += lastra('luna', su_(G), 'osso', .0150, .0085, .008, dens=1.3)
    pz.append(tornio('borchia_g', (0, 0, GU), (0, 1, 0), [(-.0215, .0005), (-.0205, .007), (-.0165, .0115), (.0165, .0115), (.0205, .007), (.0215, .0005)], 'bronzo', 10)); pz.append(manico(-.085, .098, .0145)); capo = None
    for i, z in enumerate((-.030, .034, .092)): p = anello(f'anello{i}', z, .0190, .0062, 'bronzo'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for s in (1, -1): S_ = spirale((s * .0345, 0, -.112), .0275, .0030, 1.55, 24, PI if s > 0 else 0., -s); R_ = np.vstack([[(0, 0, -.084), (s * .003, 0, -.100)], S_]) if False else S_; p = tubo_(f'riccio{s}', R_, np.linspace(.0085, .0040, 24), 'bronzo', ns=6, su=(0, 1, 0), dens=.9); pz.append(p if s > 0 else gem(p, pz[-1]))
    pz.append(tornio('collo', (0, 0, -.088), (0, 0, -1), [(-.010, .0150), (-.004, .0195), (.006, .0170), (.018, .0120), (.030, .0140), (.036, .0005)], 'bronzo', 10, schiaccia=.9))
    def lama(r):
        d = lamaio(r, 'bronzo_a', .013, base=.60, velo=.14, met=.84, ruv=.36, chiaro='#F0E0B4'); x, z = xz(r); L = []
        for s in (1, -1):
            for zc, rr in ((.10, .0085), (.40, .0135), (.505, .0165), (.62, .0140)): t = np.linspace(0, 1, 40); an = s * t * 2.2 * 2 * PI - PI / 2; L.append(np.stack([s * (rr + .0065) + np.cos(an) * rr * (1 - t * .85), GU + zc + np.sin(an) * rr * (1 - t * .85)], 1))
            L.append(np.stack([s * np.interp(np.linspace(0, 1, 60), [0, .2, .65, 1], [.0060, .0055, .0050, .004]), np.linspace(GU + .02, GU + .80, 60)], 1))
        scava(d, r, segno(r, L, .0018), .0009, '#241405', .85); return verderame(d, r, .9 * 1., .05)
    def incisa(r):
        L = [np.stack([np.linspace(-.075, .075, 90), GU + .030 * np.abs(np.linspace(-1, 1, 90)) ** 2.2 - .001 + .0050 * np.sign(np.sin(np.arange(90) * .62))], 1)]; e = di(r); d = osso(r, np.maximum(segno(r, L, .0014), np.clip(1.3 - np.abs(e - .0042) / .0008, 0, 1))); return d
    br = lambda r: verderame(met(r, 'bronzo_a', .52 + .10 * np.cos(tav(r)[1] * 10 * PI), .0010, .60, .82, .38), r, .7, .02); return pz, dict(lama=lama, osso=incisa, bronzo=br, manico=lambda r: osso_m(r)), nodi(0)
def osso_m(r, passo=.013):
    q = (r.U / passo) % 1; a = np.abs(q - .5) * 2; z = np.abs(((r.V / r.H * 8) % 1) - .5) * 2; f = np.maximum(np.clip(1.3 - np.abs(a - .92) / .12, 0, 1), np.clip(1.3 - np.abs(z * .8 - a) / .16, 0, 1) * (a < .8)); return osso(r, f * .8, '#CDBB95')

def s26():
    """delle Braci: lama a fiamma di ferro scuro con le crepe accese, seconda lingua dietro la punta, un taglio aperto nel mezzo che arde, guardia a vampe."""
    Q = lambda n, *P: ('c', list(P), n); C = giro(Q(12, (.030, 0), (.036, .08), (.040, .17), (.068, .315)), Q(12, (.068, .315), (.046, .335), (.048, .42), (.092, .600)), Q(16, (.092, .600), (.066, .615), (.074, .69), (.070, .775), (.026, PU)), Q(8, (.026, PU), (.018, .800), (-.006, .715)), Q(7, (-.006, .715), (-.030, .775), (-.076, .842)), Q(8, (-.076, .842), (-.052, .730), (-.034, .630)), Q(5, (-.034, .630), (-.046, .635), (-.080, .665)), Q(12, (-.080, .665), (-.050, .560), (-.034, .405)), Q(5, (-.034, .405), (-.044, .405), (-.068, .425)), Q(12, (-.068, .425), (-.042, .310), (-.030, .130), (-.030, 0))); T = giro(('c', [(.004, .230), (.020, .330), (.012, .430), (.030, .530), (.030, .640)], 14), ('c', [(.030, .640), (.012, .560), (-.004, .450), (.004, .340), (.004, .230)], 14)); pz = lastra('lama', su_(C), 'lama', .0062, .0005, lambda x, z: np.where(x > .02, .018, .011), buchi=[su_(T)]); K = giro(('c', [(.000, .215), (.026, .330), (.018, .430), (.036, .530), (.034, .660)], 10), ('c', [(.034, .660), (.006, .560), (-.010, .450), (-.002, .340), (.000, .215)], 10)); pz += lastra('cuore', su_(K), 'brace', .0022, .0008, .006, dens=.8)
    W = [(0, -.022), (.034, -.026), (.070, -.012), (.104, .030), (.112, .078), (.092, .052), (.076, .040), (.080, .072), (.060, .048), (.046, .030), (.030, .026), (0, .034)]; G = specchio(np.vstack([curva(W[:5], 14), curva(W[4:8], 9)[1:], curva(W[7:], 10)[1:]])); pz += lastra('vampe', su_(G), 'vampe', .0165, .0022, .012, dens=1.2)
    pz.append(tornio('gemma', (0, 0, GU + .004), (0, 1, 0), [(-.0250, .0005), (-.0225, .0075), (-.0160, .0125), (.0160, .0125), (.0225, .0075), (.0250, .0005)], 'gemma', 8)); pz.append(manico(-.088, .100, .0152)); capo = None
    for i, z in enumerate((-.086, .004, .090)): p = anello(f'anello{i}', z, .0195, .0055, 'ferro'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for i in range(4): a = i * PI / 2 + PI / 4; p = dente(f'artiglio{i}', (.011 * math.cos(a), .010 * math.sin(a), -.092), (math.cos(a) * .55, math.sin(a) * .5, -1), .056, .0082, 'ferro', (-.026 * math.cos(a), -.022 * math.sin(a), 0), ns=5, n=6); pz.append(p if not i else gem(p, pz[-1]))
    pz.append(tornio('tizzone', (0, 0, -.116), (0, 0, -1), [(-.016, .0005), (-.010, .0105), (.002, .0135), (.012, .0095), (.020, .0005)], 'gemma', 7, dens=1.2))
    def lama(r): d = lamaio(r, 'scoria', .011, base=.52, velo=.6, met=.78, ruv=.44, chiaro='#D8B49A'); x, z = xz(r); braci(d, r, .060, np.interp(z - GU, [0, .5, .85], [1., .95, .6]) * liscio(.003, .010, di(r)), 3, .06); orlo_acceso(d, r, .0055, .95, np.where(x < .0, 1., .0) * 1. + np.where(x >= 0, .55, 0)); return d
    return pz, dict(lama=lama, brace=brace_, vampe=lambda r: orlo_acceso(braci(met(r, 'scoria', None, .0012, .55, .7, .45), r, .030, .8, 5), r, .0060), gemma=gemma_, ferro=lambda r: met(r, 'scoria', None, .001, .58, .75, .42), manico=lambda r: braci(fasciato(r, '#231917', None, .0165, 'giro', None, .5, .0016, .5), r, .03, .30, 7, .05)), nodi(.015)
def brace_(r): q = r.n(.018, 3); c = mix(r.pieno('#B8260A'), r.pieno('#FFC467'), np.clip(q * 2.2 - .6, 0, 1)); return dict(c=c, h=q * .001, r=.8 + 0 * q, m=0 * q, e=c ** 1.5 * .95)
def gemma_(r): q = r.n(.010, 3); v = tav(r)[1]; c = mix(r.pieno('#8E1606'), r.pieno('#FFB450'), np.clip(q * 1.8 - .4, 0, 1)); return dict(c=c, h=0 * q, r=.28 + 0 * q, m=0 * q, e=c ** 1.6 * .8)
FATTE = {1: s1, 5: s5, 10: s10, 15: s15, 20: s20, 26: s26}
