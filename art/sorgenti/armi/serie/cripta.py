"""I cinque ferri rari della Cripta di Lumeria (dati/oggetti.json, rariCriptaPezzi): stessa forza della serie dei Tumuli, aspetto proprio. Vetro nero scheggiato, osso, oro spento di corona e, dentro, la luce verde d'acqua del trono.
Uso: python -I ricetta.py <cartella di lavoro> cripta     poi node finisci.mjs <cartella di lavoro> spada_20_cripta …"""
from attrezzi import *
from spada import osso_m
import spada as SP, spadone as SN, pugnali as PG, arco as AR, campana as CA
A = lambda *P: np.array(P, float)
Q = lambda n, *P: ('c', list(P), n)
LATO = 1024; LUME, LUME2 = '#3FE0B4', '#C6FFE8'
tavolozza('ossidiana', ('#040507', '#0D1016', '#1D2430', '#3C485C'), '#A9BBD6'); tavolozza('corona', ('#1A1208', '#4A3717', '#8C6B2E', '#C39C50'), '#F2DCA0')
# ------------------------------------------------------------------ pittura
def facce(U, V_, passo, seme):
    """Vetro scheggiato: ogni cella è una faccia piana inclinata a caso. Torna altezza e una tinta per faccia."""
    from scipy.spatial import cKDTree
    rs = np.random.RandomState(seme); w, h = U.max() + passo, V_.max() + passo; n = max(5, int((w + 2 * passo) * (h + 2 * passo) / passo ** 2 * 1.3)); P = np.stack([rs.uniform(-passo, w, n), rs.uniform(-passo, h, n)], 1); q = np.stack([U.ravel(), V_.ravel()], 1); i = cKDTree(P).query(q)[1]; t = rs.uniform(-1, 1, (n, 2)); d = q - P[i]
    return ((d * t[i]).sum(1) / passo).reshape(U.shape), rs.uniform(0, 1, n)[i].reshape(U.shape)
def arde(d, k, forza=1.):
    """k 0..1: luce verde d'acqua, quasi bianca in fondo; va anche nella mappa della luce."""
    c = mix(np.broadcast_to(hx(LUME), k.shape + (3,)), hx(LUME2), np.clip(k * 1.6 - .8, 0, 1)); d['c'] = mix(d['c'], c, np.clip(k * 1.2, 0, 1)); d['m'] = d['m'] * (1 - np.clip(k * 1.4, 0, 1)); d['e'] = np.maximum(d.get('e', 0), c ** 1.6 * (k * forza)[..., None]); return d
def vetro(r, passo=.030, seme=4, filo=.008, vene=.0, base=.42):
    """Ossidiana: facce lucide, spigoli chiari, filo quasi trasparente. vene 0..1: quanta luce passa nelle crepe."""
    h, t = facce(r.U + (r.n(.03, 3) - .5) * .012, r.V + (r.n(.03, 3) - .5) * .012, passo, seme); h2, t2 = facce(r.U, r.V, passo * .42, seme + 7); e = di(r) if 'giri' in r.p.extra else np.full(r.U.shape, 1.); on = np.sin((np.hypot(r.U % (passo * 3), r.V) / passo) * 26) * .5
    c = pittura.rampa(np.clip(base + (t - .5) * .42 + (t2 - .5) * .10 + h * .30, 0, 1), 'ossidiana'); H = h * .0020 + h2 * .0006 + on * .00006; d = dict(c=c, h=H, r=np.clip(.20 + .14 * t2 + .06 * r.n(.004, 2), .15, .5), m=np.full(t.shape, .30))
    sp = np.clip(np.abs(h * .0020 - disegni.sfoca(h * .0020, .0010 * r.ppm)) / .00026 - .45, 0, 1); d['c'] = mix(d['c'], hx('#A9BBD6'), sp * .30)
    if filo: f = liscio(filo, .0006, e); d['c'] = mix(d['c'], hx('#5E7C8C'), f * .55); d['c'] = mix(d['c'], hx('#DCEBF2'), liscio(.0026, .0006, e) * .85); d['r'] = np.clip(d['r'] - .06 * f, .13, 1)
    if vene:
        q = _celle_(r, passo * 1.05, seme + 2); z = np.clip(r.n(.07, 3) * 5 - 2.2, 0, 1) * liscio(.002, .010, e); arde(d, np.clip(1.25 - q / (.05 * (.3 + z)), 0, 1) * (z > .03) * vene * (.4 + .6 * z))
    return d
def _celle_(r, passo, seme): import attrezzi as T; return T._celle(r.U + (r.n(.03, 3) - .5) * .03 + .2, r.V + (r.n(.03, 3) - .5) * .03 + .2, passo, seme)
_osso = osso
def osso(r, inciso=None, tono='#D9CBAA'):
    """Osso vecchio e lucidato dalle mani: meno pori di quello dei Tumuli."""
    d = _osso(r, None, tono); d['c'] = mix(d['c'], disegni.sfoca(d['c'], .0030 * r.ppm), .72); return d if inciso is None else scava(d, r, inciso, .0010, '#2A1A0E', .9)
def oro(r, H=None, k=.0012): d = met(r, 'corona', H, k, .74, .84, .32); return macchia(d, r, '#20160B', .20, .02, .2, .8, dove=.4 + .6 * cavo(d, r))
oro_giri = lambda r: oro(r, .52 + .16 * np.cos(tav(r)[1] * 8 * PI))
_ar = lambda cx, cy, r, a, b, n=9: [(cx + math.cos(q) * r, cy + math.sin(q) * r) for q in np.linspace(a, b, n)]
RUNE = [[_ar(.3, .5, .30, .6, 5.7), [(.3, .5), (.62, .5)]], [[(.3, 0), (.3, .62)], _ar(.3, .80, .17, 0, 2 * PI)], [_ar(.3, .28, .27, PI, 2 * PI), [(.03, .28), (.03, .62)], [(.57, .28), (.57, .95)]], [[(0, .1), (.3, .5), (.6, .1)], _ar(.3, .78, .16, 0, 2 * PI)], [_ar(.3, .72, .27, 0, PI), [(.3, 1.), (.3, .0)], [(.08, .22), (.52, .22)]], [_ar(.3, .5, .42, -1.1, 1.1), _ar(.3, .5, .42, PI - 1.1, PI + 1.1), [(.2, .5), (.4, .5)]]]
def scritta(z0, z1, x0, alta, passo, lungo_z=True):
    """Segni inventati della Cripta, uno sotto l'altro lungo la lama."""
    L = []; n = int((z1 - z0) / passo)
    for i in range(n):
        for s in RUNE[(i * 5 + 2) % 6]: L.append([(x0 + (a - .28) * alta * .9, z0 + i * passo + b * alta) for a, b in s])
    return L
gemma = lambda r: (lambda q, d: arde(d, .35 + .65 * np.clip(q * 1.9 - .5, 0, 1), .9))(r.n(.010, 3), dict(c=r.pieno('#0E4A3C'), h=0 * r.U, r=.2 + 0 * r.U, m=0 * r.U))
def tacche(P, seme, quante, fondo, da=.05, a=.95):
    """Rompe un filo: scaglie saltate a caso, a spigolo."""
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at = lambda s: np.array([np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]); rs = np.random.RandomState(seme); S_ = np.sort(rs.uniform(da, a, quante)) * L[-1]; out = [P[0]]; ultimo = 0.
    for s in S_:
        l = rs.uniform(.6, 1.5) * fondo * 1.6
        if s - l < ultimo + .004 or s + l > L[-1]: continue
        T = at(s + 1e-3) - at(s - 1e-3); T /= np.linalg.norm(T); N = A(-T[1], T[0]); m = (L > ultimo) & (L < s - l); out += [*P[m], at(s - l), at(s + rs.uniform(-.5, .5) * l) + N * fondo * rs.uniform(.5, 1.1), at(s + l)]; ultimo = s + l
    return np.array(out + [*P[(L > ultimo)]])
def corona(z, R, punte, alte, spezzate=(), sch=.8, mat='oro', dens=1.2, base=.012):
    """La corona del Re: cerchio e punte a giglio aperte in fuori; quelle spezzate finiscono mozze. Verso +Z."""
    pz = [tornio('cerchio', (0, 0, z), (0, 0, 1), [(-base, R * .86), (-base * .8, R * 1.02), (-base * .3, R), (base * .3, R), (base * .8, R * 1.03), (base, R * .88)], mat, 16, schiaccia=sch, dens=dens)]; capo = None
    for i in range(punte):
        a = i / punte * 2 * PI; l = alte * (.36 if i in spezzate else 1.); o = V(math.cos(a) * R * .94, math.sin(a) * R * .94 * sch, z + base * .4); q = np.linspace(0, 1, 5); P = o + np.stack([math.cos(a) * alte * .30 * q ** 1.7, math.sin(a) * alte * .30 * q ** 1.7 * sch, l * q], 1)
        rr = alte * np.array([.17, .13, .20, .12, .004]) if i not in spezzate else alte * np.array([.17, .14, .13, .12, .07]); p = tubo_(f'punta{i}', P, rr, mat, ns=6, schiaccia=.55, su=(-math.sin(a), math.cos(a), 0), dens=dens); capo and gem(p, capo); capo = capo or p; pz.append(p)
    return pz
# ------------------------------------------------------------------ i cinque ferri
def lama_re():
    """Lama del Re Sepolto: spada diritta da re, vetro nero scheggiato sui fili, uno scolo d'oro con i segni che fanno luce, la corona spezzata per guardia."""
    GU, PU = SP.GU, SP.PU; su = SP.su_; D = curva([(.030, .0), (.041, .035), (.036, .10), (.039, .35), (.043, .58), (.038, .70), (.022, .80), (0, PU)], 40); C = giro(('s', tacche(D, 5, 8, .008, .1, .9)), ('s', tacche(D[::-1] * [-1, 1], 11, 7, .008, .1, .9)[1:]))
    pz = lastra('lama', su(C), 'lama', .0062, .0004, .017); pz += lastra('scolo', su(specchio(curva([(.0125, .0), (.0110, .20), (.0095, .45), (.0070, .57), (0, .625)], 14))), 'scolo', .0084, .0062, .0030, dens=1.6)
    # guardia: la corona aperta di piatto, cinque punte per parte rivolte alla lama
    G = [(0, -.020), (.050, -.018), (.088, -.006), (.112, .020), (.120, .062), (.103, .040), (.092, .030), (.086, .075), (.070, .036), (.058, .030), (.050, .058), (.040, .030), (.024, .026), (0, .028)]; G2 = [*G[:8], (.083, .052), (.072, .049), (.070, .036), *G[9:]]; g = giro(('s', su(G2)), ('s', su(A(*G)[::-1][1:-1] * [-1, 1]))); pz += lastra('guardia', g, 'oro_l', .0170, .0060, .012, dens=1.2)
    pz.append(tornio('gemma', (0, 0, GU + .002), (0, 1, 0), [(-.0235, .0005), (-.0215, .0070), (-.0165, .0125), (.0165, .0125), (.0215, .0070), (.0235, .0005)], 'gemma', 8)); pz.append(manico(-.088, .098, .0148)); capo = None
    for i, z in enumerate((-.084, .004, .092)): p = anello(f'anello{i}', z, .0192, .0054, 'oro'); capo and gem(p, capo); capo = capo or p; pz.append(p)
    co = corona(0, .0205, 5, .036, (1,), .85); pz += muovi(co, lambda v: v * [1, 1, -1] + [0, 0, -.103])
    for p in co: p.f = [tuple(q[::-1]) for q in p.f]
    pz.append(tornio('gemma_p', (0, 0, -.112), (0, 0, -1), [(-.014, .0005), (-.008, .0110), (.004, .0150), (.016, .0095), (.024, .0005)], 'gemma', 7))
    def scolo(r): d = oro(r); e = di(r); scava(d, r, np.clip(1.3 - np.abs(e - .0022) / .0005, 0, 1), .0005, '#1A1006', .8); s = segno(r, scritta(GU + .035, GU + .545, 0, .017, .0265), .0019); scava(d, r, segno(r, scritta(GU + .035, GU + .545, 0, .017, .0265), .0030), .0010, '#0A1512', .9); return arde(d, s)
    def guardia(r): d = oro(r); e = di(r); return scava(d, r, np.clip(1.3 - np.abs(e - .0042) / .0007, 0, 1), .0007, '#1A1006', .85)
    return pz, dict(lama=lambda r: vetro(r, .062, 4, .009, .55), scolo=scolo, oro_l=guardia, oro=oro_giri, gemma=gemma, manico=lambda r: fasciato(r, '#1C1A20', None, .0160, 'giro', '#8C6B2E', .4, .0014, .5)), SP.nodi(.013)
def spadone_ossidiano():
    """Spadone Ossidiano: un solo blocco di vetro nero scheggiato a mano, legato all'elsa con fasce d'oro e tendini, costole d'osso per guardia."""
    GU, PU = SN.GU, SN.PU; su = SN.su_; D = curva([(.034, 0), (.050, .05), (.066, .14), (.060, .30), (.076, .55), (.094, .80), (.100, .98), (.070, 1.16), (.012, PU)], 60); E_ = curva([(-.034, 0), (-.052, .06), (-.060, .16), (-.054, .34), (-.066, .60), (-.078, .84), (-.066, 1.04), (-.034, 1.20), (.012, PU)], 60); C = giro(('s', tacche(D, 3, 17, .015, .10, .96)), ('s', tacche(E_[::-1], 8, 15, .013, .04, .90)[1:]))
    x = [(0, .01), (.002, .25), (-.004, .5), (.008, .78), (.004, 1.0), (.010, 1.24)]; pz = lastra('lama', su(C), 'lama', .0105, .0006, lambda a, b: np.interp(b - GU, [0, .3, .9, 1.3], [.020, .024, .040, .022]), costole=[(su(x), [.0165, .0150, .0165, .0150, .0130, .0070])]); capo = None
    for i, (z, w) in enumerate(((.045, .050), (.125, .067), (.205, .066))): p = tornio(f'fascia{i}', (0 if i != 1 else .002, 0, GU + z), (0, 0, 1), [(-.013, w * .98), (-.011, w * 1.05), (.011, w * 1.05), (.013, w * .98)], 'oro', 14, schiaccia=.34, dens=1.); pz.append(p)
    for s in (1, -1):      # due costole che chiudono la radice, una spezzata
        L = curva(A((s * .010, -.012), (s * .070, -.018), (s * .128, .010), (s * .156, .070), (s * .148, .140 if s > 0 else .104)), 16); u = np.linspace(0, 1, 16); p = tubo_(f'costola{s}', np.stack([L[:, 0], 0 * u, L[:, 1] + GU], 1), .0190 * np.interp(u, [0, .12, .5, .92, 1], [.9, 1.2, 1., .62, .06 if s > 0 else .5]), 'costola', ns=8, schiaccia=1.3, su=(0, 1, 0), dens=1.1); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pz.append(tornio('nodo', (0, 0, GU - .006), (0, 0, 1), [(-.026, .022), (-.018, .034), (.018, .036), (.026, .028)], 'corda', 11, schiaccia=.9)); pz.append(tornio('gemma', (0, 0, GU - .004), (0, 1, 0), [(-.0400, .0005), (-.0370, .0090), (-.0300, .0150), (.0300, .0150), (.0370, .0090), (.0400, .0005)], 'gemma', 8)); pz.append(SN.elsa(r=.0164)); c2 = None
    for i, z in enumerate((-.264, -.150, -.036, .076)): p = anello(f'anello{i}', z, .0220, .0068, 'oro'); c2 and gem(p, c2); c2 = c2 or p; pz.append(p)
    P = curva([(.024, -.272), (.021, -.300), (.013, -.345), (0, -.378)], 10); pz += lastra('scheggia', specchio(P[::-1]), 'lama_p', .0150, .0006, .012, dens=1.2)
    return pz, dict(lama=lambda r: vetro(r, .095, 6, .013, 1.), lama_p=lambda r: vetro(r, .022, 9, .006, .8), oro=oro_giri, costola=lambda r: osso(r, None, '#D2C19A'), corda=lambda r: trama.tela(r, '#8D7650', .0030, usura=.6, col2='#3E2E1C', filo=.2), gemma=gemma, manico=lambda r: fasciato(r, '#211D22', None, .0190, 'giro', '#8C6B2E', .4, .0016, .5)), SN.nodi(.02)
def zanne():
    """Zanne della Cripta: una zanna d'osso che verso la punta diventa vetro nero; attorno alla radice la mandibola con i suoi denti."""
    GU, PU = PG.GU, PG.PU; su = PG.su_; D = curva([(.026, 0), (.040, .06), (.050, .14), (.050, .22), (.036, .31), (0, PU)], 24); B = curva([(0, PU), (.004, .30), (.006, .21), (-.002, .12), (-.016, .05), (-.024, 0)], 18); C = giro(('s', D), ('s', B[1:])); pz = lastra('lama', su(C), 'lama', .0075, .0005, lambda x, z: np.interp(z - GU, [0, .2, .39], [.016, .018, .008]))
    J = curva([(-.060, .052), (-.056, .012), (-.026, -.010), (.012, -.012), (.046, .002), (.070, .036), (.074, .078)], 20); w = .0125 * np.interp(np.linspace(0, 1, 20), [0, .1, .5, .9, 1], [.35, .9, 1.35, .9, .30]); pz.append(tubo_('mandibola', np.stack([J[:, 0], 0 * w, J[:, 1] + GU], 1), w, 'mandibola', ns=8, schiaccia=1.25, su=(0, 1, 0), dens=1.4)); capo = None
    for i, (k, l) in enumerate(((2, .030), (5, .022), (13, .022), (16, .032), (18, .024))): p = dente(f'dente{i}', (J[k, 0], 0, J[k, 1] + GU + .004), (-.35 * np.sign(J[k, 0]), 0, 1), l, .0062, 'osso', ns=5, n=4, capo=capo); capo = capo or p; pz.append(p)
    pz.append(tornio('gemma', (0, 0, GU - .010), (0, 1, 0), [(-.0200, .0005), (-.0180, .0055), (-.0140, .0095), (.0140, .0095), (.0180, .0055), (.0200, .0005)], 'gemma', 7)); pz.append(PG.elsa(r=.0136)); c2 = None
    for i, z in enumerate((-.058, .040)): p = anello(f'anello{i}', z, .0175, .0050, 'oro'); c2 and gem(p, c2); c2 = c2 or p; pz.append(p)
    pz.append(dente('coda', (0, 0, -.060), (0, 0, -1), .052, .0140, 'nero_d', piega=(.022, 0, 0), ns=7, n=6))
    def lama(r):
        x, z = xz(r); t = z - GU; k = liscio(.13, .20, t + (r.n(.03, 3) - .5) * .06 + np.abs(r.n(.012, 2) - .5) * .05); a = osso(r, None, '#D8C8A2'); a['c'] = a['c'] * (1 - .55 * liscio(.08, 0, t))[..., None]; a['c'] = mix(a['c'], hx('#4A3A28'), k * .8); d = vetro(r, .045, 12, .007, .7); e = d.pop('e'); fondi(a, d, k); a['e'] = e * k[..., None]
        s = segno(r, scritta(GU + .028, GU + .125, .009, .013, .0195), .0016) * (1 - k); scava(a, r, segno(r, scritta(GU + .028, GU + .125, .009, .013, .0195), .0026), .0009, '#1A120A', .85); return arde(a, s)
    return pz, dict(lama=lama, mandibola=lambda r: osso(r, None, '#CBB88E'), osso=lambda r: osso(r, None, '#E4D8B8'), oro=oro_giri, gemma=gemma, nero_d=lambda r: vetro(r, .014, 5, 0), manico=lambda r: osso_m(r, .011)), PG.nodi(.016)
def arco_tumuli():
    """Arco dei Tumuli: due corna nere legate da una corona, vertebre d'osso lungo il dorso, cime d'oro; una vena di luce corre sul fianco."""
    La = [(.002, .03), (.034, .10), (.066, .20), (.066, .33), (.028, .48), (-.040, .61), (-.098, .71), (-.112, .800), (-.090, .880)]; Lb = [(.002, -.03), (.028, -.09), (.054, -.17), (.046, -.27), (.004, -.38), (-.052, -.475), (-.096, -.555), (-.084, -.630)]; w = [(0, .017), (.12, .025), (.45, .023), (.8, .0135), (1, .0015)]; pz = []
    for n_, L, n in (('corno_a', La, 28), ('corno_b', Lb, 22)): pz += lastra(n_, AR.lama_(L, w, w, n), 'corno', .0165, .0050, .012, dens=1.)
    capo = None
    for L, quali in ((La, (.17, .25, .33, .41, .49, .57)), (Lb, (.20, .29, .38, .47, .56))):      # vertebre: spine sul dorso
        C = curva(A(*L), 200); T = norm(np.gradient(C, axis=0))
        for i, k in enumerate(quali):
            j = int(k * 200); N = A(T[j, 1], -T[j, 0]) * np.sign(C[-1, 1]); o = C[j] + N * .014; l = .046 * (1 - .55 * abs(k - .33) / .3); p = dente(f'spina{len(pz)}', (o[0], 0, o[1]), (N[0] + T[j, 0] * .5, 0, N[1] + T[j, 1] * .5), l, .0098, 'osso', ns=6, n=5, capo=capo); capo = capo or p; pz.append(p); pz.append(tornio(f'vertebra{len(pz)}', (C[j, 0], 0, C[j, 1]), (T[j, 0], 0, T[j, 1]), [(-.010, .017), (-.006, .0245), (.006, .0245), (.010, .017)], 'vert', 8, schiaccia=.86, dens=.9)); v = pz[-1]; quale = [q for q in pz[:-1] if q.nome.startswith('vertebra')]; quale and gem(v, quale[0])
    pz.append(AR.presa(r=.0176)); kk = None
    for i, z in enumerate((-.066, .070)): p = AR.giro_(f'collare{i}', .004, z, .0245, .0085, 'oro', sch=.9, capo=kk); kk = kk or p; pz.append(p)
    for i, (L, k) in enumerate(((La, .90), (Lb, .89))): C = curva(A(*L), 100); j = int(k * 100); t = C[j + 1] - C[j - 1]; p = AR.giro_(f'cima{i}', C[j, 0], C[j, 1], .0165, .0110, 'oro', verso=(t[0], 0, t[1]), sch=1.1, capo=kk); pz.append(p)
    pz.append(tornio('gemma', (.030, 0, .100), (0, 1, 0), [(-.0260, .0005), (-.0240, .0080), (-.0180, .0140), (.0180, .0140), (.0240, .0080), (.0260, .0005)], 'gemma', 8))
    f = AR.fr_([(.0040, 0), (.0060, .010), (.0150, .018), (.0105, .040), (.0070, .058), (0, .088)], 'punta', 'penna', w=.0165); fianco(pz)
    def corno(r):
        d = vetro(r, .060, 7, .0045, .0, .36); u = np.clip(r.U / r.W, 0, 1); a = np.abs(((r.U / .012 + r.n(.03, 3) * .8) % 1) - .5) * 2; d['h'] += liscio(.6, 1., a) * .0009; return arde(d, np.clip(1.25 - np.abs(di(r) - .0098 - .002 * np.sin(r.U * 90)) / .0013, 0, 1) * np.clip(r.n(.05, 3) * 5 - 1.7, 0, 1), .9)
    return pz, dict(corno=corno, osso=lambda r: osso(r, None, '#DCCDA6'), vert=lambda r: osso(r, np.clip(1.3 - np.abs(np.abs(tav(r)[1] - .5) - .2) / .05, 0, 1) * .7, '#CDBB93'), oro=oro_giri, gemma=gemma, punta=lambda r: vetro(r, .010, 3, .004, 0), manico=lambda r: fasciato(r, '#1C1A20', None, .0150, 'giro', '#8C6B2E', .4, .0014, .5), penna=AR.penna_('#2A2F3A', '#0D0F14'), asta=AR.asta_('#4A3B2C', '#211810')), AR.NODI, dict(freccia=f)
def scettro():
    """Scettro del Re Sepolto (campana rituale): in cima la corona spezzata, sotto, dentro una gabbia di costole, la campana nera con la luce che le trema dentro."""
    pz = [CA.asta(-.205, .330, .0145, 'femore', 8), CA.presa(r=.0164)]; u = np.linspace(0, 1, 18); capo = None; L = curva(A((.006, .300), (.070, .308), (.122, .372), (.136, .470), (.122, .570), (.074, .640), (.022, .660)), 18)
    for i in range(4): a = PI / 4 * 0 + i * PI / 2; p = tubo_(f'costola{i}', np.stack([math.cos(a) * L[:, 0], math.sin(a) * L[:, 0] * .72, L[:, 1]], 1), .0130 * np.interp(u, [0, .1, .5, .9, 1], [.8, 1.2, 1., .85, .7]), 'costola', ns=7, schiaccia=1.3, su=(-math.sin(a), math.cos(a), 0), dens=1.); capo and gem(p, capo); capo = capo or p; pz.append(p)
    pz.append(CA.campana(.606, .168, .092, 'campana', 18)); pz.append(tornio('lume', (0, 0, .500), (0, 0, -1), [(-.050, .0005), (-.040, .030), (.010, .044), (.052, .056), (.060, .036), (.082, .0200), (.108, .0150), (.124, .0005)], 'gemma', 9, dens=.8)); pz.append(tornio('perno', (0, 0, .634), (0, 0, 1), [(-.034, .008), (-.024, .0175), (.0, .0150), (.016, .0290), (.030, .0320), (.040, .020)], 'oro', 12)); pz += corona(.684, .0480, 7, .070, (2, 5), 1., base=.014); pz.append(tornio('gemma_c', (0, 0, .706), (0, 0, 1), [(-.024, .0005), (-.016, .0190), (.0, .0245), (.020, .0150), (.036, .0005)], 'gemma', 7)); pz.append(tornio('collo', (0, 0, .300), (0, 0, 1), [(-.040, .0155), (-.030, .0245), (-.012, .0215), (.0, .0290), (.016, .0270), (.026, .014)], 'oro', 12)); k2 = None
    for i, z in enumerate((-.106, .0, .106)): p = anello(f'anello{i}', z, .0207, .0060, 'oro'); k2 and gem(p, k2); k2 = k2 or p; pz.append(p)
    P = curva([(.022, -.196), (.019, -.212), (.010, -.232), (0, -.250)], 8); pz += lastra('scheggia', specchio(P[::-1]), 'punta', .0140, .0006, .010, dens=1.2); pz.append(anello('ghiera', -.196, .0215, .0075, 'oro'))
    def cam(r):
        u_, v = tav(r); H = .52 + .2 * (np.clip(1.3 - np.abs(v - .33) / .008, 0, 1) + np.clip(1.3 - np.abs(v - .56) / .008, 0, 1)); d = vetro(r, .050, 5, 0, .0, .40); o = oro(r, H); fa = np.clip(liscio(.30, .33, v) * liscio(.60, .57, v), 0, 1); fa = np.maximum(fa * 0 + np.clip(1.3 - np.abs(v - .33) / .012, 0, 1), np.clip(1.3 - np.abs(v - .56) / .012, 0, 1)); fondi(d, o, fa); q = _celle_(r, .040, 6); z = np.clip(r.n(.05, 3) * 5 - 1.9, 0, 1) * (v > .36) * (v < .68); return arde(d, np.clip(1.25 - q / (.055 * (.3 + z)), 0, 1) * (z > .03))
    return pz, dict(femore=lambda r: osso(r, None, '#CDBC94'), costola=lambda r: osso(r, None, '#D6C6A0'), campana=cam, gemma=gemma, oro=oro_giri, punta=lambda r: vetro(r, .018, 9, .005, .6), manico=lambda r: osso_m(r, .014)), CA.NODI
# ------------------------------------------------------------------ solo per le icone (art/sorgenti/icone/cripta.py)
def corona_spezzata():
    """Corona Spezzata (elmo): cerchio alto d'oro spento, punte a giglio di cui tre mozze, una crepa piena di luce, pietre verdi e schegge di vetro nero fra le punte."""
    R = .095; pz = [tornio('fascia', (0, 0, 0), (0, 0, 1), [(-.034, R * .93), (-.033, R * 1.03), (-.026, R * 1.05), (-.021, R), (.018, R), (.023, R * 1.05), (.030, R * 1.04), (.031, R * .95)], 'fascia', 40, dens=1.4), tornio('dentro', (0, 0, 0), (0, 0, 1), [(.031, R * .95), (0, R * .93), (-.034, R * .93)], 'dentro', 32, dens=.8)]; capo = g0 = v0 = None; pz[1].f = [tuple(q[::-1]) for q in pz[1].f] if False else pz[1].f
    for i in range(10):
        a = i / 10 * 2 * PI + .16; mozza = i in (1, 5, 7); alte = .098 if i % 2 == 0 else .074; l = alte * (.40 if mozza else 1.); q = np.linspace(0, 1, 7); o = V(math.cos(a) * R, math.sin(a) * R, .022); P = o + np.stack([math.cos(a) * .020 * q ** 2 * l / alte, math.sin(a) * .020 * q ** 2 * l / alte, l * q], 1)
        rr = alte * (np.array([.24, .17, .13, .22, .19, .10, .004]) if not mozza else np.array([.24, .19, .16, .15, .14, .13, .09])); p = tubo_(f'punta{i}', P, rr, 'oro', ns=8, schiaccia=.42, su=(-math.sin(a), math.cos(a), 0), dens=1.3); capo and gem(p, capo); capo = capo or p; pz.append(p)
        g = tornio(f'pietra{i}', V(math.cos(a) * R * 1.0, math.sin(a) * R * 1.0, -.001), (math.cos(a), math.sin(a), 0), [(-.004, .0125), (.002, .0115), (.007, .0070), (.009, .0005)], 'gemma', 7, dens=1.3); g0 and gem(g, g0); g0 = g0 or g; pz.append(g)
        b = a + PI / 10; d = dente(f'scheggia{i}', V(math.cos(b) * R * .99, math.sin(b) * R * .99, .022), (math.cos(b) * .12, math.sin(b) * .12, 1), .040 + .012 * (i % 3), .0085, 'nero', ns=5, n=4); v0 and gem(d, v0); v0 = v0 or d; pz.append(d)
    def fascia(r):
        u, v = tav(r); w = u * 40; H = .5 + .3 * (np.clip(1.3 - np.abs(np.abs(((u * 20 + .5 * np.sin(v * PI * 2)) % 1) - .5) - .22) / .06, 0, 1) * (v > .30) * (v < .72)); d = oro(r, H, .0022); k = np.clip(1.3 - np.abs((u - .70) * 6 + .10 * np.sin(v * 21) + .05 * np.sin(v * 47)) / .05, 0, 1); d['h'] = d['h'] - k * .002; return arde(d, k)
    return pz, dict(fascia=fascia, dentro=lambda r: met(r, 'corona', None, .001, .30, .8, .5), oro=lambda r: oro(r, .5 + .3 * liscio(.0, .5, tav(r)[1])), gemma=gemma, nero=lambda r: vetro(r, .012, 5, 0, .8)), {}
def sigillo_cripta():
    """Sigillo della Cripta (la chiave della porta): disco di vetro nero cerchiato d'oro, il teschio-corona inciso e acceso, tre denti di corona in cima."""
    pz = lastra('disco', ellisse(0, 0, .088, .088, 40), 'disco', .0135, .0070, .012, dens=1.4); a = np.linspace(0, 2 * PI, 61)[:-1]; pz.append(tubo_('cerchio', np.stack([.088 * np.cos(a), 0 * a, .088 * np.sin(a)], 1), .0125, 'oro', ns=8, chiuso=True, su=(0, 1, 0), dens=1.2)); capo = v0 = None
    for i, (g_, l) in enumerate(((PI / 2, .046), (PI / 2 + .42, .034), (PI / 2 - .42, .020), (0, .018), (PI, .018), (-PI / 2, .030), (-PI / 2 + .5, .018), (-PI / 2 - .5, .018))): d = V(math.cos(g_), 0, math.sin(g_)); p = dente(f'punta{i}', d * .092, d, l, .0135, 'oro', ns=7, n=5); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for i in range(6): g_ = i / 6 * 2 * PI + PI / 6; q = tornio(f'pietra{i}', V(math.cos(g_) * .088, -.010, math.sin(g_) * .088), (0, -1, 0), [(-.004, .0088), (.002, .0080), (.0055, .0045), (.0068, .0005)], 'gemma', 7, dens=1.3); v0 and gem(q, v0); v0 = v0 or q; pz.append(q)
    def disco(r):
        k = .001; te = [_ar(0, .010, .036, -.62, PI + .62, 24), [(-.0295, -.011), (-.020, -.020), (-.020, -.036), (.020, -.036), (.020, -.020), (.0295, -.011)], [(-.007, -.022), (-.007, -.036)], [(.007, -.022), (.007, -.036)], [(0, -.004), (-.0045, -.013), (.0045, -.013), (0, -.004)], [(-.030, .034), (-.034, .062), (-.017, .046), (0, .068), (.017, .046), (.027, .054), (.030, .034)]]
        L = [[(x, z) for x, z in l] for l in te]; oc = [ellisse(s * .0145, .006, .0085, .0095, 14) for s in (1, -1)]; d = vetro(r, .040, 5, 0, 0, .40); scava(d, r, np.maximum(segno(r, L, .0062), segno(r, oc, .001, True, True)), .0016, '#050807', .9); return arde(d, np.maximum(segno(r, L, .0034), segno(r, oc, .001, True, True)))
    return pz, dict(disco=disco, oro=lambda r: oro(r, .5 + .3 * liscio(.0, .5, tav(r)[1])), gemma=gemma), {}
FATTE = {'spada_20_cripta': lama_re, 'spadone_20_cripta': spadone_ossidiano, 'pugnali_20_cripta': zanne, 'arco_20_cripta': arco_tumuli, 'campana_20_cripta': scettro, 'corona_spezzata': corona_spezzata, 'sigillo_cripta': sigillo_cripta}
