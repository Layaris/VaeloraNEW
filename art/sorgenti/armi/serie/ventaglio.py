"""I sei ventagli da guerra. Perno a Z0, raggio R1, apertura +-AP: le misure del ventaglio di prima. Piatto nel piano XZ; le foglie sono disegnate in piedi e poi girate attorno al perno."""
from attrezzi import *
from spada import osso_m, brace_, gemma_
Z0, R1, AP = .052, .375, math.radians(68); LATO = 1024
A = lambda *P: np.array(P, float)
Q = lambda n, *P: ('c', list(P), n)
NODI = dict(base_lama=(0, 0, Z0 + .12), punta_lama=(0, 0, Z0 + R1))
def gira(pz, a):
    """Attorno al perno, nel piano del ventaglio."""
    c, s = math.cos(a), math.sin(a)
    for p in pz:
        if 'giri' in p.extra: p.att['piano'] = p.v[:, [0, 2]].copy()
        x, z = p.v[:, 0].copy(), p.v[:, 2] - Z0; p.v = np.stack([x * c + z * s, p.v[:, 1], Z0 - x * s + z * c], 1)
    return pz
def foglie(nome, C, mat, angoli, ys, capi=1, **k):
    """Tante lastre uguali aperte a ventaglio; i primi `capi` hanno una pittura loro. C: contorno con lo zero nel perno. ys: quanto ognuna sta avanti o indietro."""
    out, K = [], []
    for i, a in enumerate(angoli): f = lastra(f'{nome}{i}', (C(i) if callable(C) else np.asarray(C, float)) + [0, Z0], mat, y=ys[i % len(ys)] if np.ndim(ys) else ys, **k); (copie(K[i % capi], f) if i >= capi else K.append(f)); out += gira(f, a)
    return out
def pieghe(r0, r1, amp, mat, npi=12, per=2, nr=6, ap=AP, y=0., dens=1.):
    """Stoffa a pieghe: r1 è una funzione della frazione 0..1 lungo l'arco (bordo a smerli, a punte…)."""
    n = npi * per + 1; u = np.linspace(0, 1, n); a = (u * 2 - 1) * ap; R_ = np.array([r1(q) for q in u]) if callable(r1) else np.full(n, r1); w = np.linspace(0, 1, nr); z_ = np.where((np.arange(n) // max(1, per // 2)) % 2, 1., -1.) if per > 1 else np.where(np.arange(n) % 2, 1., -1.); G = np.stack([np.stack([np.sin(a) * (r0 + (R_ - r0) * k), y + z_ * (amp * (.35 + .65 * k)), Z0 + np.cos(a) * (r0 + (R_ - r0) * k)], -1) for k in w]); U, W = np.meshgrid(u, w); out = []
    for s, t in ((-1, 'a'), (1, 'b')): p = griglia(f'tela_{t}', G + V(0, s * .0011, 0), mat, uv=np.stack([U * ap * 2 * .27, (1 - W) * (R_.max() - r0)], -1), dens=dens, angolo=20, inverti=s > 0); orienta(p, np.tile(V(0, s, 0), (len(p.v), 1))); p.att['tav'] = np.stack([U.ravel(), W.ravel()], 1); out.append(p)
    out[1].gemello = out[0]; return out
def stecca(w0, w1, r0, r1, punta=.012): return specchio(A((0, r0), (w0, r0 + .004), (w1, r1 - punta), (0, r1)))
def manico_(mat='manico', r=.0118, z0=-.072, z1=.046, **k): return manico(z0, z1, r, mat, ns=9, n=7, gonfia=.0024, **k)
def perno(r, sp, mat, ns=12): return tornio('perno', (0, 0, Z0), (0, 1, 0), [(-sp - .006, .0005), (-sp - .005, r * .40), (-sp, r * .55), (-sp, r), (sp, r), (sp, r * .55), (sp + .005, r * .40), (sp + .006, .0005)], mat, ns)

def s1():
    """del Viandante: tela grezza cucita su nove stecche di canna che sporgono dal bordo, manico di legno, spago."""
    N = 9; an = np.linspace(-AP, AP, N); bordo = lambda q: (R1 - .034) * (math.cos(AP / (N - 1)) / math.cos(((q * (N - 1)) % 1 - .5) * 2 * AP / (N - 1))) - .006 * math.sin(((q * (N - 1)) % 1) * PI); pz = pieghe(.135, bordo, .0030, 'tela', N - 1, 2, 5); pz += foglie('stecca', stecca(.0045, .0068, .004, R1 + .004, .006), 'canna', an, [-.0042], sp=.0030, orlo=.0016, smusso=.002, dens=.9); pz.append(perno(.0165, .0085, 'legno', 10)); pz.append(manico_()); pz.append(tornio('spago', (0, 0, -.066), (0, 0, 1), [(-.012, .0110), (-.008, .0150), (.008, .0150), (.012, .0110)], 'corda', 9))
    for i, (a, l) in enumerate(((-.7, .090), (.5, .066))): q = np.linspace(0, 1, 6); pz.append(striscia(f'pezza{i}', np.stack([.012 * a + .022 * a * np.sin(q * 1.8), -.014 - .006 * np.sin(q * 4 + i), -.068 - q * l], 1), .014 + .006 * q, 'pezza', seme=i + 2))
    def tela(r):
        u, v = tav(r); d = trama.tela(r, '#D6C8A6', .0020, usura=.5, col2='#A39372', nuvole=.3, filo=.10); e = 1 - v; d['c'] = mix(d['c'], r.pieno('#8A6A44'), liscio(.16, .0, e + .1 * r.n(.03, 3)) * .45); pu = np.clip(1.3 - np.abs(e - .055) / .010, 0, 1) * ((r.U / .010) % 1 < .55); d['c'] = mix(d['c'], hx('#6E4A2C'), pu * .8); g = np.clip(1.4 - np.abs(v - .55 - .035 * np.sin(u * 16 * PI)) / .012, 0, 1) + np.clip(1.4 - np.abs(v - .67) / .008, 0, 1); d['c'] = mix(d['c'], hx('#7F3B2A'), np.clip(g, 0, 1) * (.55 + .3 * r.n(.01, 3))); to = np.abs(((u * (N - 1)) % 1) - .5) < .11; f = segnetti(r, u, v); d['c'] = mix(d['c'], hx('#7F3B2A'), f * .8); return d
    def segnetti(r, u, v): x = ((u * (N - 1)) % 1 - .5) * .068; y = (v - .36) * .20; return np.clip(1.4 - np.abs(np.hypot(x, y) - .010) / .0018, 0, 1) + (np.hypot(x, y) < .0035)
    return pz, dict(tela=tela, canna=lambda r: legno(r, '#B18A54', '#6F4E2C'), legno=lambda r: legno(r, '#8E6238', '#51351E'), corda=lambda r: fasciato(r, '#BBA276', None, .0042, 'giro', None, .5, .0010, .1), manico=lambda r: legno(r, '#9A6E42', '#5B3C22'), pezza=lambda r: trama.tela(r, '#CDBE9C', .0022, usura=.7, col2='#8F7F60', filo=.12)), NODI

def s5():
    """del Borgo: carta laccata rossa a pieghe, bordo a smerli orlato di rame, guardie di rame a voluta, nappa."""
    N = 11; bordo = lambda q: R1 - .034 + .034 * abs(math.sin(q * N * PI)) ** .6; pz = pieghe(.105, bordo, .0055, 'lacca', N, 6, 6); G = giro(Q(5, (-.008, -.010), (-.011, .08), (-.014, .22)), Q(6, (-.014, .22), (-.019, .30), (-.013, .365)), Q(8, (-.013, .365), (.006, .402), (.030, .392), (.030, .368)), Q(5, (.030, .368), (.017, .362), (.016, .335)), Q(6, (.016, .335), (.014, .22), (.011, .08), (.008, -.010))); g1 = foglie('guardia', G, 'rame', [AP + .035], [0], sp=.0080, orlo=.0050, smusso=.004); g2 = riflesso(g1); pz += g1 + g2
    pz += foglie('stecca', stecca(.0040, .0075, .004, .150, .010), 'stecca', np.linspace(-AP, AP, N + 2)[1:-1], [-.0020, .0020], sp=.0026, orlo=.0014, smusso=.002, dens=.8); pz.append(perno(.0235, .0105, 'ottone', 14)); pz.append(manico_()); pz.append(tornio('pomo', (0, 0, -.068), (0, 0, -1), [(-.008, .0125), (-.003, .0155), (.004, .0130), (.010, .0165), (.018, .0150), (.024, .0060), (.026, .0005)], 'ottone', 11)); pz += ciuffi('nappa', (0, 0, -.094), (0, 0, -1), .004, .080, 8, 2, 'nappa', 3, .14, .0068, 1., scarto=.12)
    def lacca(r):
        u, v = tav(r); a, b = r.n(.05, 3), r.n(.006, 2); d = dict(c=mix(r.pieno('#7A1812'), r.pieno('#A82A1C'), np.clip(.2 + .8 * a, 0, 1)), h=b * .0001, r=.36 + .14 * b, m=0 * u); k = np.abs(((u * N * 3) % 1) - .5) * 2; d['c'] = d['c'] * (.74 + .28 * k)[..., None]; b_ = np.array([bordo(q) for q in np.linspace(0, 1, 400)]); R_ = .105 + v * (np.interp(u, np.linspace(0, 1, 400), b_) - .105); e = np.interp(u, np.linspace(0, 1, 400), b_) - R_; x = ((u * N) % 1 - .5) * R_ * 2 * AP / N; y = R_ - .272; g = np.zeros_like(u)
        for s in range(3): an = s * PI / 3; g = np.maximum(g, np.clip(1.4 - np.abs(np.hypot((x * math.cos(an) + y * math.sin(an)) / 1.0, (-x * math.sin(an) + y * math.cos(an)) * 2.4) - .0165) / .0022, 0, 1))
        g = np.maximum(g, np.clip(1.4 - np.abs(R_ - .232 + .0) / .0014, 0, 1)); g = np.maximum(g, np.clip(1.4 - np.abs(R_ - .222 + .004 * np.cos(u * N * 4 * PI)) / .0014, 0, 1)); g = np.maximum(g, np.clip(1.4 - np.abs(np.abs(R_ - .180 - .012 * np.sin(u * N * 2 * PI)) - .0) / .0018, 0, 1)); o = met(r, 'ottone_', None, .0006, .66, .78, .36); fondi(d, o, np.clip(g, 0, 1) * .92); fondi(d, met(r, 'rame', None, .0006, .62, .82, .36), liscio(.0092, .0084, e)); return d
    return pz, dict(lacca=lacca, rame=lambda r: orla_(r, met(r, 'rame', None, .0012, .60, .82, .36)), ottone=lambda r: met(r, 'ottone_', .52 + .12 * np.cos(tav(r)[1] * 8 * PI), .001, .62, .82, .36), stecca=lambda r: legno(r, '#5C2A1E', '#2E120D', .45), manico=lambda r: (lambda d: trama.cucitura(d, r, np.abs(r.V - r.H * .5), .0022, .0080, '#BC5A48'))(fasciato(r, '#6E2A1E', None, .0140, 'giro', '#BC5A48', .5, .0013, .35)), nappa=lambda r: pelo(r, '#983A30', '#501C18', '#D9573C')), NODI
def orla_(r, d, q=.0045, col='#2A0E06'): e = di(r); return scava(d, r, np.clip(1.3 - np.abs(e - q) / .0008, 0, 1), .0006, col, .7)

def s10():
    """del Cacciatore: nove penne di rapace, grandi, dal bordo barrato; denti alla radice, pelliccia al perno, manico di corno."""
    P = specchio(np.vstack([[(0, .030)], curva([(.005, .034), (.009, .10), (.026, .18), (.044, .27), (.038, .34)], 11), curva([(.038, .34), (.024, .372), (0, .392)], 5)[1:]])); an = np.linspace(-AP, AP, 9); L = [1, .97, 1., .97, 1.02, .97, 1., .97, 1]; pz = []; K = []
    for i, a in enumerate(an):
        f = lastra(f'penna{i}', P * [1, L[i]] + [0, Z0], 'penna', .0030, .0003, .010, y=(-.0035 if i % 2 else .0035), dens=1.0, costole=[(A((0, .05), (0, .20), (0, .37)) * [1, L[i]] + [0, Z0], [.0062, .0052, .0036])]); (copie(K[i % 2], f) if i >= 2 else K.append(f)); pz += gira(f, a)
    capo = None
    for i, a in enumerate(np.linspace(-AP * .94, AP * .94, 8)):
        for s in (-1,): p = dente(f'dente{i}', (0, -.0085, Z0 + .080), (0, -.05, 1), .066, .0092, piega=(0, .002, 0), capo=capo, ns=6); capo = capo or p; pz += gira([p], a)
    a = np.linspace(-AP * 1.02, AP * 1.02, 15); pz.append(tubo_('corda', np.stack([np.sin(a) * .088, -.0090 + 0 * a, Z0 + np.cos(a) * .088], 1), .0040, 'laccio', ns=6, dens=1.)); pz += ciuffi('pelo', (0, 0, Z0 + .018), (0, 0, -1), .014, .062, 9, 3, 'pelo', 4, .60, .0135); pz.append(tornio('nocca', (0, 0, Z0 + .016), (0, 0, 1), [(-.012, .014), (-.005, .0200), (.006, .0200), (.016, .0150), (.026, .006)], 'laccio', 10, schiaccia=.8)); pz.append(manico_(r=.0125)); pz.append(dente('corno', (0, 0, -.064), (0, 0, -1), .062, .0145, piega=(.034, 0, .008), n=6, ns=8)); pz.append(tornio('ghiera', (0, 0, -.064), (0, 0, 1), [(-.009, .0125), (-.005, .0165), (.005, .0165), (.009, .0125)], 'laccio', 10))
    for i, (x, l) in enumerate(((.016, .050), (-.014, .070))): F = A((x * .4, -.012, -.060), (x, -.016, -.072), (x * 1.15, -.014, -.076 - l)); pz.append(tubo_(f'filo{i}', F, .0018, 'laccio', ns=4, dens=.5)); f = lastra(f'pennetta{i}', specchio(A((0, 0), (.004, .008), (.011, .040), (.008, .062), (0, .078))) * [1, -1] + [F[-1][0], F[-1][2] + .004], 'penna_p', .0016, .0003, .004, y=-.014, dens=1.); i and copie(pp, f); pp = f if not i else pp; pz += f
    def penna(r, barre=5, grande=True):
        x, z = xz(r); z = z - Z0 if grande else z; w = np.abs(x); e = di(r); c0 = .5 + .5 * np.sin((r.U - w * 1.5 + .004 * r.n(.02, 2)) * 2 * PI / (.030 if grande else .016)); b = liscio(.40, .62, c0); fi = np.abs(((r.U - w * 1.1) / .0024) % 1 - .5) * 2; c = mix(r.pieno('#C9AC7E'), r.pieno('#5E3F28'), b * .80); c = mix(c, r.pieno('#241712'), liscio(.80, .94, r.U / r.W)); c = mix(c, r.pieno('#E9DCC0'), liscio(.97, .995, r.U / r.W) * .8); q = np.clip(1.2 - w / .0030, 0, 1); c = c * (.74 + .30 * fi)[..., None]; c = mix(c, r.pieno('#E6D6B4'), q); return dict(c=c, h=fi * .0003 + q * .001, r=.84 - .25 * q, m=0 * w)
    return pz, dict(penna=penna, penna_p=lambda r: penna(r, 3, False), osso=dente_, laccio=lambda r: fasciato(r, '#4A3020', None, .006, 'giro', None, .6, .0013, .15), pelo=lambda r: pelo(r, '#8A7358', '#33261B', '#D9CBB0'), manico=lambda r: fasciato(r, '#5B3F2A', '#A58B62', .0130, 'corda', None, .5, .0012, .3)), NODI

def s15():
    """dei Predoni: sette lame di ferro nero scompagnate, con i denti, tenute da un filo di bende rosse; punte alla guardia."""
    def B(i):
        k = [0, 1, 2, 0, 1, 2, 0][i]; h = [1., .93, 1.02][k]; d = [A((.0075, .02), (.016, .14), (.027, .235), (.021, .26), (.034, .275), (.026, .32), (.008, .392), (-.018, .345), (-.022, .22), (-.014, .14), (-.0075, .02)), A((.0075, .02), (.015, .14), (.025, .27), (.010, .345), (.002, .405), (-.010, .36), (-.030, .34), (-.020, .30), (-.036, .275), (-.020, .23), (-.014, .14), (-.0075, .02)), A((.0075, .02), (.017, .14), (.029, .22), (.020, .235), (.031, .30), (.016, .315), (.014, .36), (-.006, .384), (-.024, .31), (-.024, .22), (-.014, .14), (-.0075, .02))][k]; return giro(('s', d * [1, h]))
    an = np.linspace(-AP * .98, AP * .98, 7); pz = foglie('lama', B, 'lama', an, [-.0030, .0030], 3, sp=.0038, orlo=.0008, smusso=.0085); a = np.linspace(-AP * 1.08, AP * 1.08, 22); pz.append(tubo_('benda', np.stack([np.sin(a) * .165, .0065 * np.sin(np.arange(22) * PI / 1.5), Z0 + np.cos(a) * .165], 1), .0125, 'benda', ns=7, schiaccia=.55, su=(0, 1, 0), dens=1.))
    for i, (s, l, x) in enumerate(((1, .150, 1), (-1, .175, 1), (-1, .110, .8))): q = np.linspace(0, 1, 8); o = A(s * math.sin(AP * 1.06) * .165 * x, Z0 + math.cos(AP * 1.06) * .165); pz.append(striscia(f'coda{i}', np.stack([o[0] + s * .030 * np.sin(q * 1.9), -.010 - .012 * np.sin(q * 5 + i), o[1] - q * l], 1), .020 - .003 * q, 'benda_c', seme=i + 4, sfilata=.03))
    pp = None
    for i, (dx, dz) in enumerate(((1, -.35), (-1, -.35))): p = dente(f'punta{i}', (0, 0, Z0 - .004), (dx, 0, dz), .072, .0110, 'ferro', (-.010 * dx, 0, .036), ns=4, n=6); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(perno(.0220, .0110, 'ferro', 6)); pz.append(manico_()); a = np.linspace(0, 2 * PI, 13)[:-1]; pz.append(tubo_('anellone', np.stack([.018 * np.cos(a), 0 * a, -.088 + .017 * np.sin(a)], 1), .0045, 'ferro', ns=5, chiuso=True, su=(0, 1, 0), dens=.9)); q = np.linspace(0, 1, 6); pz.append(striscia('coda_p', np.stack([.010 * np.sin(q * 3), -.006 - .008 * q, -.102 - .060 * q], 1), .014, 'benda_c', seme=9, sfilata=.03))
    from spada import _giri
    def lama(r): d = lamaio(r, 'nero', .0055, base=.52, velo=.5, battuto=.9, met=.80, ruv=.42, chiaro='#C9C6C2'); return macchia(d, r, '#5B2A18', .38, .03, .15, .85, dove=liscio(.002, .007, di(r)))
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'nero', None, .001, .56, .78, .42), r, '#5B2A18', .30, .02, .1, .85), manico=lambda r: fasciato(r, '#1E1A19', None, .0145, 'giro', None, .8, .0015, .6), benda=lambda r: _giri(r, .020), benda_c=lambda r: benda(r)), NODI

def s20():
    """dei Tumuli: cinque petali larghi di bronzo antico con la testa tonda, stecche d'osso, un disco solare che li tiene."""
    P = specchio(np.vstack([curva([(.012, .040), (.034, .13), (.066, .22), (.084, .285)], 9), curva([(.084, .285), (.090, .335), (.054, .375), (0, .390)], 10)[1:]])); an = np.linspace(-AP * .86, AP * .86, 5); pz = foglie('petalo', P, 'petalo', an, [-.0036, .0036], 1, sp=.0040, orlo=.0010, smusso=.012, dens=1.)
    pz += foglie('stecca', stecca(.0060, .0090, .03, .300, .022), 'osso', an, [-.0062], sp=.0062, orlo=.0030, smusso=.003, dens=1.); pz += foglie('stecca_r', stecca(.0060, .0090, .03, .300, .022), 'osso', an, [.0062], sp=.0062, orlo=.0030, smusso=.003, dens=1.); copie(pz[10:12], pz[20:22]); [copie(pz[10:12], pz[i:i + 2]) for i in range(20, 30, 2)]
    R_ = []; n = 12
    for i in range(n): a = i * 2 * PI / n; b = PI / n; R_ += [(math.sin(a - b * .55) * .046, math.cos(a - b * .55) * .046), (math.sin(a) * .070, math.cos(a) * .070), (math.sin(a + b * .55) * .046, math.cos(a + b * .55) * .046)]
    pz += lastra('sole', A(*R_) + [0, Z0 + .055], 'sole', .0135, .0085, .006, dens=1.3); pz.append(tornio('gemma', (0, 0, Z0 + .055), (0, 1, 0), [(-.0190, .0005), (-.0180, .0085), (-.0130, .0135), (.0130, .0135), (.0180, .0085), (.0190, .0005)], 'bronzo', 12)); pz.append(manico_(z1=.040)); capo = None
    for i, z in enumerate((-.066, -.014, .036)): p = anello(f'anello{i}', z, .0160, .0052, 'bronzo'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    R0 = None
    for s in (1, -1): p = tubo_(f'riccio{s}', spirale((s * .0215, 0, -.084), .0170, .0022, 1.5, 20, PI if s > 0 else 0., -s), np.linspace(.0058, .0028, 20), 'bronzo', ns=6, su=(0, 1, 0), dens=.9); R0 and gem(p, R0); R0 = R0 or p; pz.append(p)
    def petalo(r):
        d = lamaio(r, 'bronzo_a', .007, base=.60, velo=.12, met=.84, ruv=.36, chiaro='#F0E0B4'); e = di(r); x, z = xz(r); z = z - Z0; L = []
        for s in (1, -1):
            for x0, zc, rr in ((.040, .300, .0230), (.030, .232, .0130), (.021, .185, .0090)): t = np.linspace(0, 1, 44); a = s * t * 2.2 * 2 * PI - PI / 2; L.append(np.stack([s * x0 + np.cos(a) * rr * (1 - t * .85), Z0 + zc + np.sin(a) * rr * (1 - t * .85)], 1))
        scava(d, r, np.maximum(segno(r, L, .0018), np.clip(1.3 - np.abs(e - .0085) / .0010, 0, 1)), .0009, '#241405', .85); return verderame(d, r, .9, .05)
    def sole(r): d = met(r, 'bronzo_a', None, .001, .64, .84, .34); e = di(r); x, z = xz(r); q = np.hypot(x, z - Z0 - .055); scava(d, r, np.maximum(np.clip(1.3 - np.abs(q - .034) / .0010, 0, 1), np.clip(1.3 - np.abs(q - .023) / .0010, 0, 1)), .0008, '#241405', .85); return verderame(d, r, .7, .03)
    def incisa(r): e = di(r); return osso(r, np.clip(1.3 - np.abs(np.abs((r.U / .012) % 1 - .5) * 2 - r.V / r.H * 0 - .5) / .12, 0, 1) * (e > .003), '#DCCDA8')
    return pz, dict(petalo=petalo, osso=incisa, sole=sole, bronzo=lambda r: verderame(met(r, 'bronzo_a', .52 + .10 * np.cos(tav(r)[1] * 10 * PI), .0010, .60, .82, .38), r, .7, .02), manico=lambda r: osso_m(r, .011)), NODI

def s26():
    """delle Braci: sette lingue di fuoco in ferro scuro, ognuna con la sua fessura che arde, orli bruciati, corona di vampe al perno."""
    F = giro(Q(9, (.008, .030), (.013, .11), (.030, .185), (.050, .235)), Q(6, (.050, .235), (.032, .238), (.032, .275)), Q(9, (.032, .275), (.040, .320), (.018, .365), (.020, .415)), Q(8, (.020, .415), (-.012, .375), (-.022, .325)), Q(6, (-.022, .325), (-.026, .305), (-.052, .318)), Q(9, (-.052, .318), (-.034, .255), (-.024, .185), (-.012, .11), (-.008, .030))); T = giro(Q(9, (.000, .125), (.016, .205), (.006, .270), (.010, .345)), Q(9, (.010, .345), (-.010, .270), (.000, .205), (.000, .125))); K = giro(Q(8, (-.001, .115), (.020, .205), (.010, .270), (.012, .355)), Q(8, (.012, .355), (-.014, .270), (-.004, .205), (-.001, .115))); an = np.linspace(-AP * .95, AP * .95, 7); pz = foglie('vampa', F, 'lama', an, [-.0032, .0032], 1, sp=.0036, orlo=.0005, smusso=.008, buchi=[T + [0, Z0]]); pz += foglie('cuore', K, 'brace', an, [-.0032, .0032], 1, sp=.0016, orlo=.0006, smusso=.004, dens=.7)
    W = [(0, -.022), (.022, -.024), (.044, -.010), (.066, .026), (.066, .064), (.054, .040), (.044, .036), (.042, .066), (.030, .042), (.020, .034), (0, .050)]; G = specchio(np.vstack([curva(W[:5], 11), curva(W[4:8], 7)[1:], curva(W[7:], 7)[1:]])) + [0, Z0]; pz += lastra('corona', G, 'vampe', .0140, .0050, .008, dens=1.1); pz.append(tornio('gemma', (0, 0, Z0 + .006), (0, 1, 0), [(-.0215, .0005), (-.0190, .0080), (-.0135, .0130), (.0135, .0130), (.0190, .0080), (.0215, .0005)], 'gemma', 8)); pz.append(manico_(r=.0122)); capo = None
    for i, z in enumerate((-.066, .028)): p = anello(f'anello{i}', z, .0165, .0052, 'ferro'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pp = None
    for i in range(4): a = i * PI / 2 + PI / 4; p = dente(f'artiglio{i}', (.009 * math.cos(a), .008 * math.sin(a), -.068), (math.cos(a) * .55, math.sin(a) * .5, -1), .044, .0066, 'ferro', (-.020 * math.cos(a), -.017 * math.sin(a), 0), ns=5, n=6); pp and gem(p, pp); pp = pp or p; pz.append(p)
    pz.append(tornio('tizzone', (0, 0, -.086), (0, 0, -1), [(-.012, .0005), (-.007, .0080), (.002, .0105), (.010, .0075), (.016, .0005)], 'gemma', 7))
    def lama(r): d = lamaio(r, 'scoria', .006, base=.52, velo=.5, met=.78, ruv=.44, chiaro='#D8B49A'); braci(d, r, .045, liscio(.002, .006, di(r)), 4, .05); return orlo_acceso(d, r, .0040, .95, liscio(.12, .2, xz(r)[1] - Z0))
    return pz, dict(lama=lama, brace=brace_, vampe=lambda r: orlo_acceso(braci(met(r, 'scoria', None, .0012, .55, .7, .45), r, .026, .8, 5), r, .0045), gemma=gemma_, ferro=lambda r: met(r, 'scoria', None, .001, .58, .75, .42), manico=lambda r: braci(fasciato(r, '#231917', None, .0145, 'giro', None, .5, .0015, .5), r, .024, .30, 7, .05)), NODI
FATTE = {1: s1, 5: s5, 10: s10, 15: s15, 20: s20, 26: s26}
