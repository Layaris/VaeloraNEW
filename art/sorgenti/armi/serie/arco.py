"""I sei archi, ognuno con la sua freccia. Asta verso +Z, dorso verso -Y: qui si disegnano di fianco (x = avanti, z = alto) e poi si girano. La corda la tende il gioco: le tacche stanno sempre nello stesso punto (TA, TB), le braccia ci passano davanti; sotto |z| = .07 è impugnatura.
La freccia: cocca nell'origine, punta verso -Y, lunga LUNGA."""
from attrezzi import *
from spada import osso_m, brace_, gemma_, _giri
TA, TB = (-.119, .806), (-.104, -.562); LUNGA = .85; LATO = 1024
A = lambda *P: np.array(P, float)
Q = lambda n, *P: ('c', list(P), n)
NODI = dict(punta_alto=(0, .119, .806), corda=(0, .111, .060), punta_basso=(0, .104, -.562), base_lama=(0, .104, -.562), punta_lama=(0, .119, .806))
def braccio(L, w0, w1, n=26):
    """Contorno di un braccio lungo la linea L (avanti, alto): w0 verso il ventre (la corda), w1 verso il dorso; liste (frazione, larghezza)."""
    C = curva(np.asarray(L, float), n); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s /= s[-1]; T = norm(np.gradient(C, axis=0)); N = np.stack([T[:, 1], -T[:, 0]], 1); N = np.where(N[:, :1] * np.sign(1) < 0, -N, N) if False else N * np.sign(C[-1, 1]); f = lambda w: np.interp(s, *np.array(w, float).T) if not callable(w) else w(s); return C - N * f(w0)[:, None], C + N * f(w1)[:, None], C, N, s
def lama_(L, w0, w1, n=26, cima=()): a, b, *_ = braccio(L, w0, w1, n); return giro(('s', b), ('s', list(cima)) if len(cima) else ('s', b[-1:]), ('s', a[::-1]))
def presa(mat='manico', r=.0170, z0=-.058, z1=.062, a=.002, ns=9): z = np.linspace(z0, z1, 7); u = np.linspace(0, 1, 7); return tubo_('manico', np.stack([a + 0 * z, 0 * z, z], 1), r + .0022 * np.sin(u * PI), mat, ns=ns, schiaccia=.86, su=(1, 0, 0), dens=1.2)
def giro_(nome, a, z, r, alto, mat, verso=(0, 0, 1), sch=.8, ns=9, capo=None): p = tornio(nome, (a, 0, z), verso, [(-alto, r * .84), (-alto * .7, r), (alto * .7, r), (alto, r * .84)], mat, ns, schiaccia=sch, dens=1.1); return gem(p, capo) if capo is not None else p
def fr_(punta, mat_p, penna, asta='asta', w=.0155, l=.095, sp=.0032, costa=(), taglio=0., code=(), **k):
    """La freccia, disegnata in piedi e poi stesa. punta: mezzo contorno (x, z da 0 = base della cuspide)."""
    z = np.linspace(0, LUNGA - .045, 3); pz = [tubo_('asta', np.stack([0 * z, 0 * z, z], 1), .0042, asta, ns=5, dens=.45)]; C = specchio(A(*punta)) + [0, LUNGA - max(q[1] for q in punta)]; pz += lastra('cuspide', C, mat_p, sp, .0004, k.pop('smusso', .007), dens=1.6, costole=[(A(*c) + [0, LUNGA - max(q[1] for q in punta)], h) for c, h in costa])
    P = giro(('s', [(.002, .012), (.004 + w * .7, .004), (.003 + w, .020), (.003 + w, .012 + l * (.75 - taglio)), (.002, .018 + l)])); capo = None
    for i in range(3): f = lastra(f'penna{i}', P, penna, .0008, .0003, .003, dens=1.3); gira_z(f, i * 2 * PI / 3 + .5); capo and copie(capo, f); capo = capo or f; pz += f
    pz += list(code); return muovi(pz, lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1))
def penna_(col, scuro):
    def f(r): e = np.abs(((r.U * 1.0 - r.V * .9) / .0021) % 1 - .5) * 2; b = np.interp((r.U - r.V * .9) / .011 % 1, [0, .45, .55, 1], [0, 0, 1, 1]); c = mix(r.pieno(col), r.pieno(scuro), b * .75); return dict(c=c * (.72 + .34 * e)[..., None], h=e * .0002, r=.86 + 0 * e, m=0 * e)
    return f
asta_ = lambda c, s: (lambda r: legno(r, c, s, .6))

def s1():
    """del Viandante: un ramo d'orniello piegato ad arco, sottile e semplice, spago alle cime, cuoio chiaro alla mano."""
    La = curva(A((.002, -.02), (.003, .10), (-.002, .27), (-.024, .47), (-.064, .65), (-.112, .806), (-.130, .862)), 22); Lb = curva(A((.002, .02), (.002, -.10), (-.006, -.22), (-.030, -.36), (-.064, -.47), (-.097, -.562), (-.114, -.612)), 18); pz = []
    for nome, L in (('ramo_a', La), ('ramo_b', Lb)): n = len(L); u = np.linspace(0, 1, n); r = np.interp(u, [0, .15, .8, .95, 1], [.0175, .0170, .0095, .0075, .0035]) + .0008 * np.sin(np.arange(n) * 2.7); pz.append(tubo_(nome, np.stack([L[:, 0], 0 * u, L[:, 1]], 1), r, 'legno', ns=8, su=(0, 1, 0), dens=.9))
    pz.append(presa()); capo = None
    for i, (a, z, r, h) in enumerate(((-.004, .30, .0168, .016), (-.050, .598, .0140, .014), (-.110, .800, .0115, .013), (-.018, -.300, .0168, .016), (-.094, -.555, .0115, .013))): v = (np.interp(z, [-.6, -.3, 0, .3, .6, .8], [.32, .22, 0, -.05, -.24, -.30]), 0, 1); p = giro_(f'spago{i}', a, z, r, h, 'corda', v, 1., capo=capo); capo = capo or p; pz.append(p)
    for i, (a, l) in enumerate(((1., .120), (.3, .085))): q = np.linspace(0, 1, 7); pz.append(striscia(f'pezza{i}', np.stack([.016 + .030 * a * np.sin(q * 1.8), -.004 * i - .006 * np.sin(q * 4 + i), -.052 - q * l], 1), .019 + .008 * q, 'tela', seme=i + 2))
    f = fr_([(.0040, 0), (.0046, .014), (.0105, .026), (.0060, .050), (0, .064)], 'ferro', 'penna'); fianco(pz)
    return pz, dict(legno=lambda r: legno(r, '#9A7044', '#5F4024', .58), corda=lambda r: fasciato(r, '#BBA276', None, .0042, 'giro', None, .5, .0010, .1), manico=lambda r: fasciato(r, '#A87646', None, .0165, 'giro', None, .7, .0016, .5), tela=lambda r: trama.tela(r, '#CDBE9C', .0022, usura=.7, col2='#8F7F60', filo=.12), ferro=lambda r: met(r, 'ferro1', None, .001, .56), penna=penna_('#CFC4AC', '#7E7260'), asta=asta_('#A27C50', '#6B4A2C')), NODI, dict(freccia=f)

def s5():
    """del Borgo: braccia larghe di legno rosso con cinque fasce di rame, cime a becco, cordone e nappa rossa."""
    La = [(.004, .03), (.012, .12), (.022, .25), (.012, .41), (-.030, .57), (-.086, .71), (-.108, .806), (-.078, .872)]; Lb = [(.004, -.03), (.010, -.11), (.016, -.20), (.002, -.32), (-.040, -.43), (-.080, -.51), (-.095, -.562), (-.066, -.625)]; w = [(0, .015), (.10, .017), (.36, .038), (.60, .030), (.84, .012), (1, .004)]; pz = []
    for nome, L in (('braccio_a', La), ('braccio_b', Lb)): pz += lastra(nome, lama_(L, w, w, 24), 'legno', .0145, .0060, .013, dens=1.)
    capo = None; Ca, Cb = curva(A(*La), 200), curva(A(*Lb), 200)
    def su(C, z): i = int(np.abs(C[:, 1] - z).argmin()); T = norm(C[min(i + 2, 199)] - C[i - 2]); return C[i], T
    for i, (C, z, r, h) in enumerate(((Ca, .150, .0340, .015), (Ca, .345, .0490, .017), (Ca, .560, .0390, .015), (Cb, -.130, .0340, .014), (Cb, -.325, .0440, .016))): o, T = su(C, z); p = tornio(f'fascia{i}', (o[0], 0, o[1]), (T[0], 0, T[1]), [(-h, r * .92), (-h * .8, r), (-h * .3, r * .97), (0, r * 1.07), (h * .3, r * .97), (h * .8, r), (h, r * .92)], 'rame', 10, schiaccia=.50, dens=1.2); capo and gem(p, capo); capo = capo or p; pz.append(p)
    for nome, C in (('becco_a', giro(Q(6, (-.123, .735), (-.124, .790), (-.112, .840)), Q(7, (-.112, .840), (-.085, .895), (-.020, .915)), Q(6, (-.020, .915), (-.052, .880), (-.066, .835)), Q(5, (-.066, .835), (-.050, .800), (-.052, .770)), ('s', [(-.080, .735), (-.100, .715)]))), ('becco_b', giro(Q(6, (-.108, -.500), (-.110, -.550), (-.098, -.595)), Q(7, (-.098, -.595), (-.072, -.645), (-.014, -.662)), Q(6, (-.014, -.662), (-.044, -.630), (-.056, -.590)), Q(5, (-.056, -.590), (-.042, -.560), (-.044, -.535)), ('s', [(-.068, -.505), (-.086, -.485)])))): pz += lastra(nome, C, 'rame', .0172, .0090, .008, dens=1.1)
    pz.append(presa(r=.0185)); k = None
    for i, z in enumerate((-.064, .070)): p = giro_(f'collare{i}', .004, z, .0235, .008, 'ottone', sch=.9, capo=k); k = k or p; pz.append(p)
    pz.append(tornio('nodo', (.010, 0, -.076), (0, 0, 1), [(-.009, .010), (-.004, .0165), (.004, .0165), (.009, .010)], 'nappa_n', 8)); pz += ciuffi('nappa', (.026, 0, -.080), (.10, 0, -1), .005, .100, 8, 2, 'nappa', 3, .16, .0075, 1., scarto=.12)
    f = fr_([(.0045, 0), (.0050, .012), (.0190, .018), (.0125, .046), (0, .070)], 'rame', 'penna', w=.017); fianco(pz)
    def leg(r): d = legno(r, '#7E3324', '#3E150F', .46); orlo = np.clip(1.4 - np.abs(di(r) - .0060) / .0011, 0, 1); d['c'] = mix(d['c'], hx('#D8A65A'), orlo * .8); return d
    return pz, dict(legno=leg, rame=lambda r: macchia(met(r, 'rame', .52 + .12 * np.cos(tav(r)[1] * 6 * PI), .0012, .60, .82, .36), r, '#4B7F6C', .2, .03, .1, .8, dove=.5), ottone=lambda r: met(r, 'ottone_', None, .001, .60, .82, .36), nappa_n=lambda r: met(r, 'ottone_', None, .001, .60, .82, .36), manico=lambda r: (lambda d: trama.cucitura(d, r, np.abs(r.V - r.H * .5), .0022, .0085, '#BC5A48'))(fasciato(r, '#6E2A1E', None, .0165, 'giro', '#BC5A48', .5, .0013, .35)), nappa=lambda r: pelo(r, '#983A30', '#501C18', '#D9573C'), penna=penna_('#B8382A', '#5A1613'), asta=asta_('#7C4A2E', '#43241A')), NODI, dict(freccia=f)

def s10():
    """del Cacciatore: due corna di cervo legate alla mano, i rami in avanti, pelliccia folta, denti appesi."""
    La = A((.004, .02), (.018, .12), (.036, .26), (.026, .43), (-.022, .59), (-.082, .72), (-.110, .806), (-.104, .885)); Lb = A((.004, -.02), (.016, -.11), (.028, -.21), (.012, -.33), (-.036, -.44), (-.080, -.515), (-.096, -.562), (-.092, -.635)); pz = []; capo = None
    for nome, L, n in (('corno_a', La, 24), ('corno_b', Lb, 19)): C = curva(L, n); u = np.linspace(0, 1, n); r = np.interp(u, [0, .12, .5, .85, 1], [.0190, .0225, .0170, .0095, .0006]) * (1 + .05 * np.sin(np.arange(n) * 2.2)); pz.append(tubo_(nome, np.stack([C[:, 0], 0 * u, C[:, 1]], 1), r, 'corno', ns=9, su=(0, 1, 0), dens=1.))
    for i, (o, v, l, r, pi_) in enumerate((((.030, .205), (1, .55), .165, .0175, (-.016, 0, .080)), ((.030, .395), (1, .85), .150, .0155, (-.026, 0, .070)), ((-.004, .545), (1, 1.0), .085, .0110, (-.020, 0, .035)), ((.024, -.180), (1, -.55), .140, .0160, (-.014, 0, -.066)), ((.006, -.345), (1, -.85), .110, .0130, (-.022, 0, -.046)))): p = dente(f'ramo{i}', (o[0] - .008, 0, o[1]), (v[0], 0, v[1]), l, r, 'ramo', pi_, ns=7, n=7, capo=capo); capo = capo or p; pz.append(p)
    pz.append(presa(r=.0180)); pz += ciuffi('pelo_a', (.004, 0, .098), (0, 0, -1), .018, .056, 9, 2, 'pelo', 4, .55, .0125, 1.); pz += ciuffi('pelo_b', (.004, 0, -.092), (0, 0, 1), .018, .050, 9, 2, 'pelo', 5, .55, .0125, 1.); k = None
    for i, z in enumerate((.098, -.094)): p = tornio(f'laccio{i}', (.008, 0, z), (0, 0, 1), [(-.012, .020), (-.007, .0265), (.007, .0265), (.012, .020)], 'laccio', 10); k and gem(p, k); k = k or p; pz.append(p)
    for i, (x, l) in enumerate(((.030, .050), (.044, .034))): F = A((.016, .0, -.100), (x, .004, -.108), (x + .004, .002, -.112 - l)); pz.append(tubo_(f'filo{i}', F, .0019, 'laccio', ns=4, dens=.6)); pz.append(dente(f'pendente{i}', F[-1] + A(0, 0, .006), (.1, 0, -1), .042, .0082, 'dente', (.010, 0, 0), ns=6, capo=pz[-3] if i else None))
    f = fr_([(.0040, 0), (.0060, .010), (.0120, .010), (.0085, .026), (.0145, .030), (.0080, .058), (0, .086)], 'cusp', 'penna', w=.018); fianco(pz)
    def corno(r): u, v = tav(r); d = osso(r, None, '#8C6C4A'); s = np.interp((u * 23 + r.n(.05, 2) * 1.5) % 41, np.arange(42), np.random.RandomState(3).rand(42)); d['c'] = d['c'] * (.62 + .50 * s)[..., None]; d['h'] = d['h'] + s * .0011; d['c'] = mix(d['c'], r.pieno('#E3D3AE'), liscio(.62, .98, v) * .8); return d
    def ramo(r): u, v = tav(r); d = corno(r); d['c'] = mix(d['c'], r.pieno('#EFE4C8'), liscio(.35, .9, v) * .7); return d
    return pz, dict(corno=corno, ramo=ramo, dente=dente_, cusp=lambda r: osso(r, None, '#E2D5B4'), laccio=lambda r: fasciato(r, '#4A3020', None, .006, 'giro', None, .6, .0013, .15), pelo=lambda r: pelo(r, '#8A7358', '#33261B', '#D9CBB0'), manico=lambda r: fasciato(r, '#5B3F2A', '#A58B62', .0150, 'corda', None, .5, .0013, .3), penna=penna_('#8A6B4B', '#3A291C'), asta=asta_('#6E5136', '#3C2A1B')), NODI, dict(freccia=f)

def s15():
    """dei Predoni: ferro nero spezzato e risaldato, punte storte sul dorso, bende rosse che pendono, cime a uncino."""
    a = giro(('s', [(.022, .040), (.040, .110), (.090, .150), (.046, .185), (.054, .250), (.050, .315), (.104, .372), (.046, .392), (.036, .470), (.012, .545), (.058, .612), (-.004, .622), (-.044, .690), (-.080, .770), (-.072, .815), (-.020, .860), (-.074, .905), (-.118, .866), (-.119, .806), (-.119, .775), (-.092, .700), (-.050, .610), (-.016, .530), (.006, .440), (.018, .350), (.014, .300), (.024, .245), (.010, .150), (-.004, .100), (-.014, .040)]))
    b = giro(('s', [(.022, -.040), (.034, -.095), (.080, -.140), (.040, -.165), (.044, -.215), (.026, -.290), (.074, -.348), (.010, -.358), (-.024, -.430), (-.066, -.510), (-.062, -.575), (-.014, -.615), (-.062, -.652), (-.102, -.620), (-.104, -.562), (-.104, -.530), (-.070, -.460), (-.030, -.380), (-.002, -.290), (.012, -.215), (.004, -.140), (-.004, -.095), (-.014, -.040)])); pz = lastra('ferro_a', a, 'lama', .0100, .0024, .010) + lastra('ferro_b', b, 'lama', .0100, .0024, .010); pz.append(presa(r=.0190)); k = None
    for i, (x, z, r, h, v) in enumerate(((.020, .225, .0265, .030, (.05, 0, 1)), (-.004, .500, .0250, .028, (-.35, 0, 1)), (.018, -.225, .0260, .026, (.15, 0, 1)))): p = tornio(f'benda{i}', (x + .014, 0, z), v, [(-h, r * .92), (-h * .6, r * 1.02), (-h * .1, r * .96), (h * .4, r * 1.03), (h, r * .90)], 'benda', 9, schiaccia=.62, angolo=60); k and gem(p, k); k = k or p; pz.append(p)
    for i, (x0, z0, l, s) in enumerate(((.034, .235, .170, 1), (.010, .490, .150, 1), (.036, -.215, .150, 1), (.026, -.200, .100, .4))): q = np.linspace(0, 1, 8); pz.append(striscia(f'coda{i}', np.stack([x0 + s * (.052 * np.sin(q * 1.7)), -.010 - .014 * np.sin(q * 5 + i), z0 - q * l], 1), .022 - .004 * q, 'benda_c', seme=i + 4, sfilata=.03, su=(0, 1, 0)))
    f = fr_([(.0040, 0), (.0050, .014), (.0195, .002), (.0130, .030), (.0170, .034), (.0080, .062), (0, .082)], 'ferro', 'penna', w=.016, taglio=.15); fianco(pz)
    def lama(r): d = lamaio(r, 'nero', .006, base=.52, velo=.5, battuto=1., met=.80, ruv=.42, chiaro='#C9C6C2'); macchia(d, r, '#5B2A18', .40, .04, .15, .85, dove=liscio(.002, .008, di(r))); return d
    return pz, dict(lama=lama, ferro=lambda r: macchia(met(r, 'nero', None, .001, .56, .78, .42), r, '#5B2A18', .30, .02, .1, .85), manico=lambda r: fasciato(r, '#1E1A19', None, .0170, 'giro', None, .8, .0017, .6), benda=lambda r: _giri(r, .017), benda_c=lambda r: benda(r), penna=penna_('#2B2628', '#8E1F1C'), asta=asta_('#3A302A', '#1C1613')), NODI, dict(freccia=f)

def s20():
    """dei Tumuli: bronzo antico molto ricurvo, cime a ricciolo, placche d'osso inciso sulle braccia, disco alla mano."""
    La = [(.002, .03), (.022, .11), (.048, .22), (.050, .35), (.014, .50), (-.052, .63), (-.100, .73), (-.108, .806)]; Lb = [(.002, -.03), (.018, -.10), (.038, -.18), (.030, -.29), (-.012, -.40), (-.064, -.49), (-.092, -.562)]; w = [(0, .016), (.15, .021), (.45, .0225), (.8, .0150), (1, .0120)]; pz = []
    for nome, L, n in (('braccio_a', La, 24), ('braccio_b', Lb, 19)): pz += lastra(nome, lama_(L, w, w, n), 'bronzo_l', .0135, .0065, .009, dens=1.)
    k = None
    for i, (o, r0, s, a0, g) in enumerate((((-.047, .815), .061, 1, PI, 1.5), ((-.040, -.572), .053, -1, PI, 1.4))): S_ = spirale((o[0], 0, o[1]), r0, .006, g, 28, a0, -s); p = tubo_(f'riccio{i}', S_, np.linspace(.0135, .0060, 28), 'bronzo', ns=6, su=(0, 1, 0), dens=.8); k and gem(p, k); k = k or p; pz.append(p)
    kk = None
    for i, (L, a_, b_) in enumerate(((La, .16, .43), (La, .47, .68), (Lb, .20, .50), (Lb, .54, .76))):      # placche d'osso
        C = curva(A(*L), 200)[int(a_ * 200):int(b_ * 200)]; J = braccio(C[np.linspace(0, len(C) - 1, 5).astype(int)], [(0, .003), (.12, .0165), (.88, .0140), (1, .003)], [(0, .003), (.12, .0165), (.88, .0140), (1, .003)], 11); pz += lastra(f'placca{i}', giro(('s', J[1]), ('s', J[0][::-1])), 'osso', .0182, .0140, .005, dens=1.2)
    pz.append(presa(r=.0175)); kk = None
    for i, z in enumerate((-.064, .068)): p = giro_(f'collare{i}', .004, z, .0225, .007, 'bronzo', sch=.9, capo=kk); kk = kk or p; pz.append(p)
    pz.append(tornio('disco', (.030, 0, .098), (0, 1, 0), [(-.0190, .0005), (-.0190, .010), (-.0165, .0130), (-.0165, .0215), (-.0120, .0260), (.0120, .0260), (.0165, .0215), (.0165, .0130), (.0190, .010), (.0190, .0005)], 'bronzo', 14))
    f = fr_([(.0042, 0), (.0050, .012), (.0140, .024), (.0120, .044), (0, .080)], 'bronzo_l2', 'penna', costa=[([(0, .010), (0, .072)], [.0050, .0030])], w=.016); fianco(pz)
    def bl(r): d = lamaio(r, 'bronzo_a', .005, base=.60, velo=.14, met=.84, ruv=.36, chiaro='#F0E0B4'); e = di(r); scava(d, r, np.clip(1.3 - np.abs(e - .0062) / .0009, 0, 1), .0007, '#241405', .85); return verderame(d, r, .9, .05)
    def incisa(r):
        e = di(r); x, z = xz(r); q = np.abs((r.U / .013) % 1 - .5) * 2; m = np.clip(1.3 - np.abs(e - .0030) / .0007, 0, 1); s = np.clip(1.3 - np.abs(np.abs((r.U / .017 + e * 60) % 1 - .5) * 2 - .5) / .14, 0, 1) * (e > .0042); return osso(r, np.maximum(m, s), '#DCCDA8')
    br = lambda r: verderame(met(r, 'bronzo_a', .52 + .10 * np.cos(tav(r)[1] * 10 * PI), .0010, .60, .82, .38), r, .7, .02); return pz, dict(bronzo_l=bl, bronzo_l2=lambda r: met(r, 'bronzo_a', None, .001, .64), bronzo=br, osso=incisa, manico=lambda r: osso_m(r), penna=penna_('#D8C79C', '#4E6E60'), asta=asta_('#7A5C38', '#46331F')), NODI, dict(freccia=f)

def s26():
    """delle Braci: ali di fiamma in ferro scuro, tre lingue in avanti per braccio, una fessura che arde lungo tutto l'arco."""
    a = giro(Q(6, (.022, .030), (.030, .08), (.044, .125)), Q(8, (.044, .125), (.074, .165), (.092, .240)), Q(7, (.092, .240), (.066, .235), (.066, .290)), Q(8, (.066, .290), (.092, .345), (.098, .430)), Q(7, (.098, .430), (.062, .405), (.046, .455)), Q(8, (.046, .455), (.056, .520), (.044, .605)), Q(7, (.044, .605), (.016, .570), (-.012, .605)), Q(9, (-.012, .605), (-.056, .690), (-.090, .770)), Q(9, (-.090, .770), (-.070, .850), (-.010, .925)), Q(9, (-.010, .925), (-.090, .900), (-.124, .840), (-.119, .806)), Q(20, (-.119, .806), (-.116, .755), (-.078, .650), (-.018, .510), (.016, .370), (.018, .240), (.002, .110), (-.014, .030)))
    b = giro(Q(5, (.022, -.030), (.028, -.07), (.040, -.105)), Q(8, (.040, -.105), (.068, -.145), (.082, -.210)), Q(7, (.082, -.210), (.056, -.205), (.050, -.250)), Q(8, (.050, -.250), (.066, -.305), (.060, -.380)), Q(7, (.060, -.380), (.026, -.345), (.004, -.380)), Q(8, (.004, -.380), (-.036, -.450), (-.076, -.530)), Q(9, (-.076, -.530), (-.060, -.600), (-.008, -.668)), Q(9, (-.008, -.668), (-.080, -.645), (-.110, -.592), (-.104, -.562)), Q(16, (-.104, -.562), (-.098, -.520), (-.056, -.430), (-.006, -.310), (.012, -.200), (.000, -.095), (-.014, -.030)))
    Ta = giro(Q(9, (.026, .130), (.046, .240), (.044, .370), (.022, .490)), Q(9, (.022, .490), (.028, .370), (.030, .240), (.026, .130))); Tb = giro(Q(7, (.022, -.110), (.036, -.200), (.024, -.320)), Q(7, (.024, -.320), (.022, -.200), (.022, -.110))); Tc = giro(Q(7, (.004, .545), (-.034, .650), (-.084, .755)), Q(7, (-.084, .755), (-.050, .650), (.004, .545))); pz = lastra('ala_a', a, 'lama', .0115, .0012, .012, buchi=[Ta, Tc]) + lastra('ala_b', b, 'lama', .0115, .0012, .012, buchi=[Tb])
    Ka = giro(Q(7, (.022, .115), (.052, .240), (.050, .370), (.022, .510)), Q(7, (.022, .510), (.022, .370), (.024, .240), (.022, .115))); Kb = giro(Q(6, (.018, -.095), (.042, -.200), (.026, -.335)), Q(6, (.026, -.335), (.016, -.200), (.018, -.095))); Kc = giro(Q(6, (.008, .530), (-.028, .650), (-.090, .770)), Q(6, (-.090, .770), (-.056, .650), (.008, .530)))
    for i, K in enumerate((Ka, Kb, Kc)): pz += lastra(f'cuore{i}', K, 'brace', .0036, .0010, .004, dens=.7)
    pz.append(presa(r=.0185)); kk = None
    for i, z in enumerate((-.066, .070)): p = giro_(f'collare{i}', .006, z, .0245, .0075, 'ferro', sch=.9, capo=kk); kk = kk or p; pz.append(p)
    pz.append(tornio('gemma', (.024, 0, .096), (0, 1, 0), [(-.0215, .0005), (-.0190, .0085), (-.0130, .0140), (.0130, .0140), (.0190, .0085), (.0215, .0005)], 'gemma', 8))
    f = fr_([(.0042, 0), (.0055, .012), (.0200, .004), (.0115, .032), (.0170, .040), (.0080, .066), (0, .092)], 'vampe', 'penna', w=.018, taglio=.1); fianco(pz)
    def lama(r): d = lamaio(r, 'scoria', .007, base=.52, velo=.5, met=.78, ruv=.44, chiaro='#D8B49A'); x, z = xz(r); braci(d, r, .070, liscio(.002, .009, di(r)), 3, .05); return orlo_acceso(d, r, .0050, .95, np.where(x > np.interp(np.abs(z), [0, .45, .8], [.03, .02, -.10]), 1., .25))
    return pz, dict(lama=lama, brace=brace_, vampe=lambda r: orlo_acceso(met(r, 'scoria', None, .0012, .55, .7, .45), r, .0035), gemma=gemma_, ferro=lambda r: met(r, 'scoria', None, .001, .58, .75, .42), manico=lambda r: braci(fasciato(r, '#231917', None, .0165, 'giro', None, .5, .0016, .5), r, .03, .30, 7, .05), penna=penna_('#3A2A26', '#C2481A'), asta=asta_('#2C2320', '#151010')), NODI, dict(freccia=f)
FATTE = {1: s1, 5: s5, 10: s10, 15: s15, 20: s20, 26: s26}
