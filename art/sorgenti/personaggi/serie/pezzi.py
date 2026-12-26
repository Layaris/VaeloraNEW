"""I pezzi in più delle armature di serie (dati/oggetti.json), cuciti sopra il vestito di ogni classe: 1 Viandante, 5 Borgo, 10 Cacciatore, 15 Predoni; 20 Tumuli e 26 Braci stanno sopra la corazza pesante.
Ogni funzione riceve il corpo e chi è, e dà i pezzi e i colori. Sotto, il vestito cambia solo tinta (tinte.ts)."""
from sarto import *
A = lambda *a: np.array(a, float)
fin_qui = lambda c, chi: .205 * c.alto if classe(chi) == 'eclissario' else .40      # la mantella che pende di lato non si conta
# chi ha la mantella porta le cinture sotto il panno; chi ha una gonna o i nastri le tende sopra
su_cui = lambda c, chi: c.sotto if classe(chi) == 'eclissario' else c.busto
teso_ = lambda chi: .30 if classe(chi) == 'guerriero' else .75
donna = lambda chi: chi.endswith('_f'); classe = lambda chi: 'guerriero' if chi == 'guerriera' else chi.split('_')[0]
# ------------------------------------------------------------------ colori
tavolozza('brunito_s', ('#0B0B0D', '#26282B', '#4B4E51', '#7A7D7F'), '#C4C8CB'); tavolozza('rame_c', ('#170B06', '#46281A', '#7E4A2D', '#AD7348'), '#E0B486')
def cuoio_(col, filo=None, orlo=None, usura=.5, passo=.0075, lucido=.55, taglio=None):
    """Cuoio con impuntura e bordo battuto."""
    def f(r):
        d = trama.cuoio(r, col, usura, lucido); e = orlo_(r)
        d['c'] = d['c'] * (.58 + .42 * liscio(0, .0035, e))[..., None]; g = np.clip(1 - np.abs(e - .0052) / .0016, 0, 1); d['h'] = d['h'] - g * .0007
        if filo: trama.cucitura(d, r, e, .0085, passo, filo)
        if orlo: k = met(r, orlo, .45 + .5 * np.clip(1 - np.abs(e - .0026) / .0028, 0, 1), .0012, .58, .82, .38); fondi(d, k, liscio(.0052, .0044, e)); d['h'] = d['h'] + liscio(.0052, .0044, e) * .0012
        return d
    return f
def fibbia(largo, alto, sp=.004, storta=0.):
    """Fibbia a telaio con l'ardiglione, di piatto."""
    a, b = largo / 2, alto / 2; q = [(-a, -b), (a, -b * (1 - storta)), (a * (1 + storta * .5), b), (-a * (1 - storta), b * (1 + storta * .6))]; f = [(x * .60, z * .62) for x, z in q]
    return lastra('fibbia', giro(('s', q)), 'fibbia', sp, .0016, min(a, b) * .16, buchi=[giro(('s', f))], dens=1.6) + [tubo_('ardiglione', A((-a * .8, -sp * 1.3, 0), (0, -sp * 2.0, 0), (a * .86, -sp * 1.4, b * storta)), .0022, 'fibbia', ns=5, dens=1.2)]
def tondo(r, sp=.006, mat='rame_c', n=16, dens=1.6, orlo=.0015): return lastra('tondo', ellisse(0, 0, r, r, n), mat, sp, orlo, r * .8, dens=dens)
# ------------------------------------------------------------------ pezzi comuni
def spallaccio(c, sp, nome, lame, mat, dens=1.2, **k):
    """lame: [(T0, T1, apre, distacco, quanto svasa, peso sul braccio, forma del bordo)] dal sotto al sopra."""
    out = []
    for i, (T0, T1, ap, f0, sv, pe, bordo) in enumerate(lame):
        campo = lambda u, w, b=bordo: np.minimum.reduce([b(np.abs(u)) - w, w - liscio(.55, 1.05, np.abs(u)) * .34 + .004, 1.02 - np.abs(u)])
        out.append(sp.guscio(f'{nome}{i}', T0, T1, ap, mat, lambda u, w, f0=f0, sv=sv: f0 + sv * w ** 1.7 + .006 * max(0, 1 - abs(u) * 2.2), campo, pesi=pe, dens=dens, **k))
    return out
def corda_vita(c, nome, z, r, mat, giu=.0, su_=.0, t=None, teso=.35):
    """Una corda attorno alla vita: tubo che segue la fascia."""
    f = fascia(c, nome + '_f', t or c.busto, (0, -.01, z), (0, 0, 1), .012, mat, n=44, giri=3, teso=teso, onda=lambda a: su_ * math.cos(a) + giu * math.sin(a)); P = np.array([sul_giro(f, a, su_ * math.cos(a) + giu * math.sin(a), r * .3)[0] for a in np.linspace(-PI, PI, 44, endpoint=False)]); p = tubo_(nome, P, r, mat, ns=7, chiuso=True, dens=1.1); return cuci(p, c.pesi(p.v)), f
def pende(c, nome, o, fuori, lungo, largo, mat, seme=1, scarto=(0, 0, 0), n=6, nu=3, sfilata=.02, punta=None, dens=1.):
    """Una striscia che pende da o, appena staccata dal corpo; segue le gambe e i teli che ha sotto."""
    q = np.linspace(0, 1, n); f = norm(np.asarray(fuori, float)); P = np.asarray(o, float) + V(0, 0, -1) * (q * lungo)[:, None] + f * (.006 + .020 * q ** 1.5)[:, None] + np.asarray(scarto, float) * (q ** 1.6)[:, None]
    for i in range(1, n):      # mai dentro il vestito
        h, m, _, _ = c.tutto.find_nearest(Vector(P[i])); h, m = np.array(h), np.array(m)
        if (P[i] - h) @ m < .010: P[i] = P[i] + f * min(.05, .012 - (P[i] - h) @ m)
    for _ in range(3): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    w = largo * np.interp(q, [0, .5, 1], punta or [1, 1.08, .95]); p = striscia(nome, P, w, mat, su=f, sfilata=sfilata, seme=seme, nu=nu, dens=dens); orienta(p, np.tile(f, (len(p.v), 1))) if False else None; W = c.pesi(p.v, True); return cuci(p, W)
def lungo_petto(c, nome, punti, r, mat, n=30, fuori=.004):
    """Un filo posato sul petto: segue la superficie passando vicino ai punti dati."""
    P = curva(punti, n); C, N = vicino(c.busto, P); N = liscia1(N, 6, False); P = liscia1(C, 3, False) + norm(N) * (r + fuori); p = tubo_(nome, P, r, mat, ns=5, dens=1.0); return cuci(p, c.pesi(p.v)), P, norm(N)
# ------------------------------------------------------------------ 1. del Viandante
def viandante(c, chi):
    """Tela grezza, cuoio chiaro, ferro semplice: tracolla con la bisaccia, uno spallaccio solo, corda alla vita, sciarpa di tela."""
    k = c.alto; pz = []; s = -1 if classe(chi) == 'ninja' else 1      # il Ninja ha già la tracolla della faretra da quella parte
    a, b = V(-.105 * s, 0, 1.565) * k, V(.190 * s, 0, 1.150) * k; d = b - a; n_ = norm(V(-d[2], 0, d[0])); tr = fascia(c, 'tracolla', c.busto, (a + b) / 2 + V(0, -.01, 0), n_, .036 * k, 'cuoio', alto=.0065, n=58, teso=.75, dens=1.1, maxd=fin_qui(c, chi)); pz.append(tr)
    o, f, l = sul_giro(tr, min(np.linspace(-PI, PI, 181), key=lambda q: np.linalg.norm(sul_giro(tr, q)[0] - V(-.01 * s, -.15, 1.36) * k)), 0, .001); t = norm(np.cross(f, l)); fb = posa(fibbia(.050 * k, .052 * k), o, f, l); pz += [rigido(c, p, o) for p in fb]
    # bisaccia al fianco: corpo gonfio, patta, laccio col bottone
    h = V(.205 * s, .025, .985) * k; q, m, _, _ = c.tutto.find_nearest(Vector(h)); f = norm(V(s, .10, 0)); o = V(*q); o = V(o[0], .03 * k, .965 * k) if abs(o[0]) > .05 else h; r_ = raggio(c.tutto, (0, .03 * k, .965 * k), f, ultimo=True, maxd=.4) or .2; o = V(0, .03 * k, .965 * k) + f * (r_ + .028)
    B = giro(('c', A((-.066, .050), (-.070, .0), (-.064, -.052), (-.035, -.068), (.035, -.068), (.064, -.052), (.070, .0), (.066, .050)) * k, 18), ('s', A((.066, .050), (-.066, .050)) * k)); bo = lastra('bisaccia', B, 'borsa', .030, .014, .026, dens=.95)
    P = giro(('c', A((-.069, .056), (-.071, .010), (-.052, -.018), (0, -.030), (.052, -.018), (.071, .010), (.069, .056)) * k, 16), ('s', A((.069, .056), (-.069, .056)) * k)); pa = lastra('patta', P, 'patta', .0345, .0300, .010, dens=1.1); bt = [tornio('bottone', (0, -.037, -.014 * k), (0, -1, 0), [(-.002, .0085), (.003, .0085), (.006, .0045)], 'ferro', 8)]
    pz += [rigido(c, p, o - f * .03) for p in posa(bo + pa + bt, o, f, (0, 0, 1))]
    for i, x in enumerate((-.045, .045)):      # le due cinghie che reggono la bisaccia
        t_ = sul_giro(tr, min(np.linspace(-PI, PI, 181), key=lambda q: np.linalg.norm(sul_giro(tr, q)[0] - (V(o[0] * .8, o[1] + x * 2.2, 1.15 * k)))), 0, .002)[0]; e = o + V(0, x * k, .052 * k) + f * .012; q = np.linspace(0, 1, 6)[:, None]; P = t_ + (e - t_) * q + f * .012 * np.sin(q * PI); pz.append(rigido(c, striscia(f'regge{i}', P, .020 * k, 'cuoio', su=f, sfilata=0, seme=i, nu=2, dens=.9), o - f * .03))
    S_ = Spalla(c); liscio_ = lambda u: np.interp(u, [0, .45, .80, 1], [1.0, .95, .74, .50]); la = spallaccio(c, S_, 'spalla', [(.10, .46, 1.02, .012, .016, .62, liscio_), (-.30, .30, 1.22, .020, .020, .40, liscio_)], 'cuoio')
    if s < 0: la = [specchio_(p, p.nome + 'r') for p in la]; [setattr(p, 'gemello', None) for p in la]
    pz += la; co, f_ = corda_vita(c, 'corda', 1.060 * k, .0088, 'corda', giu=.006 * s, su_=-.010, t=su_cui(c, chi), teso=teso_(chi)); pz.append(co)
    for i, (a_, L) in enumerate(((-.30 * s, .20), (-.38 * s, .145))): o, f, _ = sul_giro(f_, a_, -.012, .006); q = np.linspace(0, 1, 6); P = o - V(0, 0, 1) * (q * L * k)[:, None] + f * (.008 + .016 * q)[:, None] + V(.012 * (i * 2 - 1), 0, 0) * q[:, None] ** 2; p = tubo_(f'capo{i}', P, .0062 * np.array([1, 1, 1, 1, 1.25, 1.5]), 'corda', ns=6, dens=.9); pz.append(cuci(p, c.pesi(p.v, True)))
    o, f, _ = sul_giro(f_, -.34 * s, -.008, .006); p = tornio('nodo', o, (1, 0, .25), [(-.017, .006), (-.009, .0145), (.009, .0145), (.017, .006)], 'corda', 9, schiaccia=.8); pz.append(rigido(c, p, o))
    if classe(chi) in ('guerriero', 'guerriera'): pz.append(sciarpa(c, k))
    col = '#573F2B'; return pz, dict(cuoio=cuoio_(col, '#D8C49A', None, .40), borsa=lambda r: (lambda d: fondi(d, trama.tela(r, '#7C6A48', .0026, usura=.5, col2='#6B5B3D', filo=.12), liscio(.050, .046, np.abs(xz(r)[0]) + 0 * r.U)))(trama.cuoio(r, '#644427', .5, .5)), patta=cuoio_('#4F321B', '#D8C49A', None, .45), corda=lambda r: fasciato(r, '#94794C', '#5E4A2C', .0085, 'giro', None, .5, .0018, .9), tela=lambda r: trama.tela(r, '#9C8862', .0026, usura=.6, col2='#6E5D40', filo=.12), ferro=lambda r: met(r, 'ferro1', None, .001, .58), fibbia=lambda r: met(r, 'ferro1', None, .001, .62, .82, .36))
def sciarpa(c, k):
    """Tela avvolta larga attorno al collo, con le pieghe che cadono davanti."""
    o = c.o['neck_01'] + V(0, .010, -.022) * k; nu, nv = 40, 13; th = np.linspace(-PI, PI, nu + 1); ph = np.linspace(0, 2 * PI, nv); G = np.zeros((nv, nu + 1, 3)); D = np.zeros_like(G)
    for i, a in enumerate(th):
        d = V(math.sin(a), -math.cos(a), 0); av = max(0, math.cos(a)); R = .092 * k + .016 * k * abs(math.sin(a)) + .018 * k * av; giu = -.034 * k * av + .012 * k * max(0, -math.cos(a)); p_ = .5 + .5 * math.sin(a * 5 + 1.2 * math.sin(a * 2))
        for j, q in enumerate(ph): rr = (.026 + .007 * p_ + .006 * math.sin(q * 3 + a * 2.0) + .004 * math.sin(q * 5 - a * 3)) * k; G[j, i] = o + d * (R + rr * math.cos(q) * .85) + V(0, 0, 1) * (giu + rr * math.sin(q) * 1.15 - .010 * k * math.cos(q)); D[j, i] = d * math.cos(q) + V(0, 0, math.sin(q))
    G[:, -1] = G[:, 0]; p = griglia('sciarpa', G, 'tela', dens=.9, angolo=70); orienta(p, D.reshape(-1, 3)); return cuci(p, c.pesi(p.v, k=20, solo=('spine_03', 'neck_01', 'clavicle')))
# ------------------------------------------------------------------ 5. del Borgo
def borgo(c, chi):
    """Cuoio tinto, borchie di rame, cuciture rosse: due spallacci a lamine orlati di rame, cinturone con la fibbia tonda, due scudetti sui fianchi."""
    k = c.alto; pz = []; S_ = Spalla(c); ondato = lambda u: np.interp(u, [0, .30, .55, .80, 1], [1.02, .94, .90, .70, .42]); la = spallaccio(c, S_, 'spalla', [(.26, .60, .92, .010, .016, .74, ondato), (.02, .44, 1.08, .018, .020, .56, ondato), (-.34, .26, 1.26, .027, .022, .38, ondato)], 'cuoio'); pz += la + [specchio_(p, p.nome + '_r') for p in la]
    ci = fascia(c, 'cinturone', su_cui(c, chi), (0, -.01, 1.046 * k), (0, 0, 1), .046 * k, 'cinta', alto=.007, teso=teso_(chi), n=56, dens=1.0, onda=lambda a: -.012 * math.cos(a)); pz.append(ci); o, f, l = sul_giro(ci, 0, -.012, .001); fi = posa(tondo(.043 * k, .010, 'fibbia', 22) + [tornio('perla', (0, -.010, 0), (0, -1, 0), [(0, .013), (.005, .0115), (.009, .006), (.0105, .001)], 'rame_c', 10)], o, f, l); pz += [rigido(c, p, o) for p in fi]
    C = giro(('c', A((-.062, .070), (-.070, .010), (-.060, -.060), (-.030, -.105), (0, -.128), (.030, -.105), (.060, -.060), (.070, .010), (.062, .070)) * k, 26), ('s', A((.062, .070), (-.062, .070)) * k))
    for i, a in enumerate((1.42,) if classe(chi) != 'sciamana' else ()):      # scudetti: uno avanti, uno di fianco, sul fianco sinistro e destro
        o, f, _ = sul_giro(ci, a, -.022 * k, .006); fz = norm(f + V(0, 0, .10)); r_ = raggio(c.tutto, (0, o[1] * .5, o[2] - .09 * k), norm(V(f[0], f[1], 0)), ultimo=True, maxd=.4) or .2; sc_ = lastra(f'scudetto{i}', C * [.92 + .08 * i, 1 - .10 * i], 'scudetto', .0055, .0030, .006, dens=1.2, dopo=lambda v: np.stack([v[:, 0], v[:, 1] + v[:, 0] ** 2 * 2.6, v[:, 2]], 1)); posa(sc_, o - V(0, 0, .066 * k) + f * .016, fz, (0, 0, 1)); w = {'pelvis': .52, 'thigh_l': .48}
        for p in sc_: fisso(p, **w)
        pz += sc_ + [specchio_(p, p.nome + '_r') for p in sc_]
    rosso = '#A03A28'; col = '#4A2B19'
    def borchiato(base, passo=.030):
        def f(r):
            d = base(r); e = orlo_(r); q = r.p.att.get('uw') is not None; u, w = uw(r) if q else (r.U / r.W * 2 - 1, r.V / r.H); g = np.zeros(e.shape); L = r.U + r.V * 0; n = np.round((L - passo / 2) / passo) * passo + passo / 2; q_ = np.hypot(L - n, np.abs(e - .0165)) / .0056; f_ = np.sqrt(np.clip(1 - q_ ** 2, 0, 1)); m = met(r, 'rame_c', .35 + .6 * f_, .0004, .62, .80, .36); d['c'] = d['c'] * (1 - .55 * liscio(1.8, 1., q_) * (q_ > 1))[..., None]; fondi(d, m, liscio(1.05, .92, q_)); d['h'] = d['h'] + f_ * .0026; return d
        return f
    return pz, dict(cuoio=borchiato(cuoio_(col, rosso, 'rame_c', .5)), cinta=lambda r: _cinta(r, '#341C12', rosso, 'rame_c'), scudetto=lambda r: _scudetto(r, col, rosso), rame_c=lambda r: met(r, 'rame_c', None, .001, .64, .84, .34), fibbia=lambda r: (lambda d, q: scava(d, r, np.clip(1.3 - np.abs(q - .72) / .035, 0, 1) + np.clip(1.3 - np.abs(np.sin(np.arctan2(xz(r)[1], xz(r)[0]) * 8)) / .16, 0, 1) * (q > .40) * (q < .66), .0008, '#2A0E06', .75))(met(r, 'rame_c', None, .0012, .62, .84, .34), np.hypot(*xz(r)) / np.hypot(*xz(r))[r.mask].max()))
def _cinta(r, col, filo, pal, passo=.036, raggio_=.0062):
    """Cintura: U corre attorno alla vita. Impunture sui due bordi e una fila di borchie."""
    d = trama.cuoio(r, col, .5, .5); u, w = tav(r); L = u * r.W; e = np.minimum(w, 1 - w) * r.H; d['c'] = d['c'] * (.55 + .45 * liscio(0, .008, e))[..., None]; f = np.clip(1 - np.abs(e - .0135) / .0010, 0, 1) * (((L / .0085) % 1) < .62); d['c'] = mix(d['c'], r.pieno(filo), f * .9) if filo else d['c']; d['h'] += f * .0006; q = np.hypot((L / passo % 1 - .5) * passo, (w - .5) * r.H) / raggio_; g = np.sqrt(np.clip(1 - q * q, 0, 1))
    if pal: m = met(r, pal, .35 + .6 * g, .0004, .62, .80, .36); d['c'] = d['c'] * (1 - .55 * liscio(1.8, 1., q) * (q > 1))[..., None]; fondi(d, m, liscio(1.05, .92, q)); d['h'] = d['h'] + g * .0028
    return d
def _scudetto(r, col, filo):
    d = trama.cuoio(r, col, .55, .5); e = di(r); x, z = xz(r); orlato(r, d, 'rame_c', .0060); trama.cucitura(d, r, e, .0125, .0078, filo); k = 1 / 1.0; q = np.hypot(x, z + .012); s = np.zeros(q.shape)
    for i in range(8): a = i * PI / 4; s = np.maximum(s, np.clip(1.3 - np.abs(x * math.sin(a) - (z + .012) * math.cos(a)) / .0011, 0, 1) * (q > .013) * (q < .030) * (x * math.cos(a) + (z + .012) * math.sin(a) > 0))
    scava(d, r, np.maximum(s, np.clip(1.3 - np.abs(q - .034) / .0012, 0, 1)), .0008, '#1E0B06', .8); g = np.sqrt(np.clip(1 - (q / .0105) ** 2, 0, 1)); fondi(d, met(r, 'rame_c', .35 + .6 * g, .0004, .62, .8, .36), liscio(.0110, .0098, q)); d['h'] += g * .003; return d
# ------------------------------------------------------------------ 10. del Cacciatore
def pelliccia(c, nome, righe, k, lungo=.085, w=.0098, seme=1, mat='pelo', tipi=10, sta=.013, libero=None):
    """Ciocche sottili che nascono su file di punti (posto, verso fuori, verso in cui cadono), distese una sull'altra. Prendono la luce della pelle che hanno sotto (extra 'soffice'), così il pelo è morbido e non a scaglie."""
    rs = np.random.RandomState(seme); out, capi = [], []
    for g, fila in enumerate(righe):
        for i, (o, f, giu) in enumerate(fila):
            f, giu = norm(f), norm(giu + rs.uniform(-.34, .34, 3)); L = lungo * k * rs.uniform(.70, 1.22); q = np.linspace(0, 1, 5); lato = np.cross(giu, f) * rs.uniform(-.022, .022) * k; P = o + giu * (q * L)[:, None] + f * ((.004 + sta * np.sin(q * PI * .8)) * k * rs.uniform(.6, 1.5))[:, None] + lato * (q ** 2)[:, None]
            for j in range(1, 5) if not (libero and libero(o)) else ():
                h, m, _, _ = c.tutto.find_nearest(Vector(P[j])); h, m = np.array(h), np.array(m); s = (P[j] - h) @ m
                if s < .006: P[j] = P[j] + m * (.008 - s)
            p = tubo_(f'{nome}{g}_{i}', P, w * k * np.array([.75, 1.10, .92, .50, .03]) * rs.uniform(.75, 1.25), mat, ns=4, schiaccia=.42, su=np.cross(giu, f), dens=1.1, angolo=80)
            if len(capi) >= tipi: gem(p, capi[rs.randint(tipi)])
            else: capi.append(p)
            p.extra['soffice'] = np.tile(norm(f + giu * .25), (len(p.v), 1)); out.append(p)
    return out
def pelo_(r, col, scuro, punta):
    """Pelo lungo: strie lungo la ciocca, radice in ombra, punta schiarita."""
    u, v = tav(r); t = .5 * r.n(.0016, 2) + .5 * np.interp((u * 23 + v * 1.2) % 61, np.arange(62), np.random.RandomState(8).rand(62)); c = mix(r.pieno(scuro), r.pieno(col), np.clip(t * 1.5 - .2, 0, 1)); c = mix(c, r.pieno(punta), liscio(.40, 1., v) * np.clip(t * 1.5 - .25, 0, 1) * .8); c = c * (.72 + .28 * liscio(0, .3, v))[..., None]; return dict(c=c, h=t * .0008, r=.88 + 0 * t, m=0 * t)
def mantella(c, chi, k):
    """Mantella corta di pelo: il fondo di pelle, poi sei file di ciocche dal collo alle spalle, chiusa da un fermaglio di ferro brunito."""
    pz = []; o0 = c.o['neck_01'] + V(0, .012, -.03) * k; righe = []; coda = classe(chi) == 'sciamana'      # i capelli lunghi le cadono sulla schiena: la mantella ci passa sotto
    # il fondo di pelle, poi tre file di ciuffi: dal collo alle spalle, più lunga dietro
    na, nr = 41, 7; th = np.linspace(-PI + .0, PI, na); G = np.zeros((nr, na, 3))
    def piano(a, s):      # s 0..1 dal collo all'orlo
        d = V(math.sin(a), -math.cos(a), 0); av = max(0, math.cos(a)); R = (.072 + s * (.105 + .085 * abs(math.sin(a)) ** 1.5 - .030 * av ** 2)) * k; q = o0 + d * R; h = c.tutto.ray_cast(Vector((q[0], q[1], o0[2] + .20 * k)), Vector((0, 0, -1)), .60 * k); return V(q[0], q[1], h[0][2] if h[0] is not None else o0[2] - .12 * k * s), d
    for i, a in enumerate(th):
        for j in range(nr): G[j, i] = piano(a, j / (nr - 1))[0]
    if coda: dietro = np.abs(th) > 2.25; G[:, dietro, 2] = np.stack([np.interp(th[dietro] % (2 * PI), th[~dietro][[-1, 0]] % (2 * PI), g[~dietro][[-1, 0]]) for g in G[..., 2]])
    Z = G[..., 2]; Z[1:] = np.minimum(Z[1:], Z[:1] + .03); 
    for _ in range(5): Z[1:-1] = np.maximum(Z[1:-1], (Z[:-2] + 2 * Z[1:-1] + Z[2:]) / 4); Z = np.maximum(Z, (np.roll(Z, 1, 1) + 2 * Z + np.roll(Z, -1, 1)) / 4)
    G[..., 2] = Z; G[:, -1] = G[:, 0]; n_ = norm(np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0))); v_ = np.stack([np.sin(th), -np.cos(th), 0 * th + .6], 1)[None]; n_ = np.where(((n_ * v_).sum(-1) < 0)[..., None], -n_, n_); base = griglia('pelle', G + n_ * .010, 'pelo_f', dens=.7, angolo=80); orienta(base, n_.reshape(-1, 3)); pz.append(cuci(base, c.pesi(base.v, k=14)))
    for g, (s, q) in enumerate(((.99, 50), (.84, 44), (.67, 38), (.50, 33), (.33, 27), (.12, 20))):
        fila = []
        for i in range(q):
            a = (i + .5 * (g % 2)) / q * 2 * PI - PI; x = (a + PI) / (2 * PI) * (na - 1); i0 = min(int(x), na - 2); y = s * (nr - 1); j0 = min(int(y), nr - 2); L = lambda M: (M[j0, i0] * (1 - (x - i0)) + M[j0, i0 + 1] * (x - i0)) * (1 - (y - j0)) + (M[j0 + 1, i0] * (1 - (x - i0)) + M[j0 + 1, i0 + 1] * (x - i0)) * (y - j0); o, f = L(G), norm(L(n_)); d = V(math.sin(a), -math.cos(a), 0); giu = norm(d * .6 + V(0, 0, -.9)); giu = norm(giu - f * (giu @ f) * .92); fila.append((o + f * .006, f, giu))
        righe.append(fila)
    cf = pelliccia(c, 'ciuffo', righe, k, .088, .0098, 3, libero=(lambda o: coda and o[1] > .02 and abs(o[0]) < .12)); pz += [cuci(p, c.pesi(p.v[:1] * 0 + p.v.mean(0) * .5 + p.v[:6].mean(0) * .5, k=16)) for p in cf]
    for p in cf: p.pelle = {n: np.full(len(p.v), float(w[0])) for n, w in p.pelle.items() if w[0] > .03}
    # fermaglio di ferro brunito sul petto, con due lacci
    z0 = 1.440 * k; r_ = raggio(c.busto, (0, 0, z0), (0, -1, 0), ultimo=True) or .13; fe = posa(tondo(.034 * k, .008, 'fermo', 18), V(0, -r_ - .030, z0 + .012 * k), (0, -1, .28), (0, 0, 1)); pz += [rigido(c, p) for p in fe]
    return pz
def spalle_di_pelo(c, k):
    """Chi ha già lo scialle col cappuccio porta il pelo solo sulle spalle: una falda per parte, ciocche che scendono lungo il braccio."""
    S_ = Spalla(c); base = S_.guscio('pelle', -.42, .36, 1.55, 'pelo_f', lambda u, w: .006, lambda u, w: 1 - np.abs(u) ** 2.4 * .9 - np.abs(w * 2 - 1) ** 3 * .6, pesi=.45, dens=.7); righe = []
    for g, (T, q) in enumerate(((.26, 15), (.12, 15), (-.02, 14), (-.16, 13), (-.30, 11), (-.40, 9))):
        fila = []
        for i in range(q): a = 1.45 + ((i + .5 * (g % 2)) / (q - 1) * 2 - 1) * (1.62 - .12 * g); f = S_.verso(T, a); fila.append((S_.punto(T, a, .010), f, norm(S_._i(S_.D, T)) * .8 + V(0, 0, -.35)))
        righe.append(fila)
    cf = pelliccia(c, 'ciuffo', righe, k, .082, .0098, 3); 
    for g, p in enumerate(cf): w = float(np.clip(.45 + (np.linalg.norm(p.v[:5].mean(0) - S_.a) * np.sign((p.v[:5].mean(0) - S_.a) @ S_.d)) * 2.2, .1, .85)); fisso(p, clavicle_l=1 - w, upperarm_l=w)
    pz = cf + [base]; sp = []
    for p in pz:
        q = specchio_(p, p.nome + '_r')
        if 'soffice' in p.extra: q.extra['soffice'] = p.extra['soffice'] * [-1, 1, 1]
        sp.append(q)
    return pz + sp
def cacciatore(c, chi):
    """Pelliccia sulle spalle, denti intrecciati, ferro brunito: mantella corta di pelo, collana di zanne, cinturone con le zanne, pelo sopra gli stivali."""
    k = c.alto; pz = []
    if classe(chi) == 'ninja': pz += spalle_di_pelo(c, k); cf = pz
    else: pz += mantella(c, chi, k)
    # collana di zanne: segue il petto sotto la pelliccia
    fi, P, N = lungo_petto(c, 'filo', A((-.105, -.10, 1.475), (-.085, -.135, 1.395), (-.045, -.15, 1.330), (0, -.155, 1.306), (.045, -.15, 1.330), (.085, -.135, 1.395), (.105, -.10, 1.475)) * k, .0036, 'filo', 34, .006); pz.append(fi); capo = None
    for i in range(3, 32, 2):
        m = 1 - abs(i - 16.5) / 17; L = (.028 + .038 * m) * k; t = norm(P[min(i + 1, 33)] - P[i - 1]); giu = norm(np.cross(N[i], t)); giu = giu if giu[2] < 0 else -giu; p = dente(f'zanna{i}', P[i] + N[i] * .002, giu + N[i] * .10, L, (.0058 + .0030 * m) * k, piega=N[i] * .008, ns=6, n=5, capo=capo); capo = capo or p; pz.append(rigido(c, p, P[i]))
    # cinturone: cuoio scuro, placca, zanne che pendono sui fianchi
    ci = fascia(c, 'cinturone', su_cui(c, chi), (0, -.01, 1.046 * k), (0, 0, 1), .042 * k, 'cinta', alto=.007, teso=teso_(chi), n=52, onda=lambda a: -.010 * math.cos(a)); pz.append(ci); o, f, l = sul_giro(ci, 0, -.010, .001); B = giro(('c', A((-.040, .0), (-.026, .026), (0, .036), (.026, .026), (.040, 0), (.026, -.026), (0, -.040), (-.026, -.026), (-.040, 0)) * k, 24)); pz += [rigido(c, p, o) for p in posa(lastra('placca', B, 'fermo', .009, .003, .012, dens=1.5), o, f, l)]
    for i, a in enumerate((.62, .78, .94, -.70, -.86)):
        o, f, _ = sul_giro(ci, a, -.030 * k, .004); p = dente(f'pende{i}', o, V(0, 0, -1) + f * .16, (.075 - .008 * (i % 3)) * k, .0095 * k, piega=f * -.010 + V(.012 * (1 if a > 0 else -1), 0, 0), ns=7, n=6, capo=capo); fisso(p, pelvis=.6, **{'thigh_l' if a > 0 else 'thigh_r': .4}); pz.append(p); pz.append(rigido(c, tornio(f'ghiera{i}', o + V(0, 0, .006), (0, 0, -1), [(-.006, .0070 * k), (.004, .0108 * k), (.014, .0104 * k)], 'ghiera', 7, dens=.8), o))
    pl = lambda r: pelo_(r, '#54463A', '#241B15', '#9A8A74')
    return pz, dict(pelo=pl, pelo_f=lambda r: pelo_(r, '#443829', '#1E1610', '#675744'), osso=dente_, ghiera=lambda r: met(r, 'brunito_s', None, .001, .60, .85, .36), filo=lambda r: fasciato(r, '#4A3020', None, .006, 'giro', None, .5, .0008, .5), cinta=lambda r: _cinta(r, '#3B291C', '#B49A6C', None), fermo=lambda r: (lambda d: scava(d, r, np.clip(1.3 - np.abs(di(r) - .0065) / .0011, 0, 1) + segno(r, [[(-.012, .010), (0, -.016), (.012, .010)], [(-.006, .012), (0, -.004), (.006, .012)]], .0022), .0008, '#05070A', .8))(met(r, 'brunito_s', None, .0012, .60, .85, .36)))
# ------------------------------------------------------------------ 15. dei Predoni
def predoni(c, chi):
    """Cuoio nero, fibbie storte, bende rosse: uno spallaccio solo, grande, ammaccato e con tre spuntoni; bende sull'altro braccio; cinghie incrociate; due cinture storte e uno straccio rosso."""
    k = c.alto; pz = []; S_ = Spalla(c); s = -1 if classe(chi) == 'eclissario' and False else 1
    rotto = lambda seme: (lambda u: np.interp(u, np.linspace(0, 1, 9), 1 - np.random.RandomState(seme).uniform(0, .20, 9) - np.array([0, 0, .02, .04, .06, .10, .16, .26, .46])))
    la = spallaccio(c, S_, 'spalla', [(.30, .68, .98, .012, .020, .76, rotto(3)), (.04, .48, 1.14, .022, .026, .56, rotto(5)), (-.38, .30, 1.36, .034, .030, .38, rotto(8))], 'lamiera', dens=1.3); pz += la; capo = None
    for i, (T, q, L, w) in enumerate(((-.02, 1.62, .125, .4), (.02, .92, .095, .4), (.00, 2.30, .105, .4), (.30, 1.45, .085, .6))): f = S_.verso(T, q); o = S_.punto(T, q, .040 + .012 * (i < 3)); p = tubo_(f'spuntone{i}', o + f * (np.linspace(-.02, L * k, 6))[:, None] + V(.0, .0, .030) * (np.linspace(0, 1, 6) ** 2)[:, None] * [1, -1, 1, .4][i], np.array([.0155, .0135, .0110, .0080, .0045, .0004]) * k, 'spuntone', ns=6, dens=1.0, angolo=40); capo and gem(p, capo); capo = capo or p; pz.append(fisso(p, clavicle_l=1 - w, upperarm_l=w)); g = tornio(f'base{i}', o - f * .012, f, [(-.002, .0225 * k), (.007, .0215 * k), (.012, .0150 * k)], 'spuntone', 9, dens=.8); pz.append(fisso(g, clavicle_l=1 - w, upperarm_l=w))
    # bende rosse sul braccio destro
    if classe(chi) != 'sciamana':
        a, b = c.o['upperarm_r'], c.o['lowerarm_r']; d = b - a; L = np.linalg.norm(d)
        for i, T in enumerate((.42, .53, .64, .75)): p = fascia(c, f'benda{i}', c.braccio['_r'], a + d * T, norm(d) + V(.10, .16 * (-1) ** i, .05), .046 * k, 'benda', alto=.0045 + .0018 * (i % 2), n=20, maxd=.12, teso=.5, giri=2, su=(0, -1, 0), dens=.9); fisso(p, upperarm_r=1.); (gem(p, pz[-1]) if i > 1 and False else None); pz.append(p)
        o = a + d * .60 + V(-.055, .02, 0) * k
        for i, (l_, x) in enumerate(((.20, .02), (.145, -.03))): q = np.linspace(0, 1, 6); P = o + V(-1, 0, 0) * (.012 + .018 * q)[:, None] * k + V(0, 0, -1) * (q * l_ * k)[:, None] + V(0, x, 0) * (q ** 1.5)[:, None]; p = striscia(f'capo{i}', P, .032 * k * np.interp(q, [0, .5, 1], [.8, 1.1, 1]), 'benda_c', su=(-1, 0, 0), sfilata=.03, seme=3 + i, dens=.9); fisso(p, upperarm_r=1.); pz.append(p)
    # cinghie incrociate con le fibbie storte
    for i, m in enumerate((1, -1)):
        a, b = V(-.105 * m, 0, 1.562) * k, V(.190 * m, 0, 1.150 + .015 * i) * k; d = b - a; tr = fascia(c, f'cinghia{i}', c.busto, (a + b) / 2 + V(0, -.01, 0), V(-d[2], 0, d[0]), .040 * k, 'cinghia', alto=.0065 + .0045 * i, n=56, teso=.75, maxd=fin_qui(c, chi)); pz.append(tr); o, f, l = sul_giro(tr, min(np.linspace(-PI, PI, 181), key=lambda q: np.linalg.norm(sul_giro(tr, q)[0] - V((-.062 + .02 * i) * m, -.15, 1.42 - .05 * i) * k)), 0, .001); pz += [rigido(c, p, o) for p in posa(fibbia(.054 * k, .056 * k, .0045, .22 * m), o, f, l, .22 * m)]
    for i, (z, inc) in enumerate(((1.052, .020), (1.012, -.026))):
        ci = fascia(c, f'cinta{i}', su_cui(c, chi), (0, -.01, z * k), (inc * 4, 0, 1), .034 * k, 'cinta', alto=.007 + .003 * i, teso=teso_(chi), n=52, onda=lambda a: -.010 * math.cos(a)); pz.append(ci); o, f, l = sul_giro(ci, .22 - .5 * i, -.010, .001); pz += [rigido(c, p, o) for p in posa(fibbia(.056 * k, .054 * k, .0045, -.20 + .4 * i), o, f, l, -.18 + .3 * i)]
    for i, (a, L, w, x) in enumerate(((-.62, .40, .085, .01), (-.86, .31, .070, -.02), (-.40, .24, .050, .015))): o, f, _ = sul_giro(ci, a, -.004, .004); pz.append(pende(c, f'straccio{i}', o, f, L * k, w * k, 'benda_c', 11 + i, (x, 0, 0), 8, 4, .05, [.75, 1.08, 1.0], dens=.8))
    def lamiera(r): d = met(r, 'nero', None, .0016, .58, .82, .40, .8); u, w = uw(r); e = orlo_(r); macchia(d, r, '#5B2A18', .34, .03, .15, .85); f = liscio(.0050, .0012, e); d['c'] = mix(d['c'], r.pieno('#B9B4AE'), f * .55); d['c'] = d['c'] * (1 - .35 * liscio(.004, .010, e) * liscio(.018, .010, e))[..., None]; rs = np.random.RandomState(4); borchia(d, r, [(x, y) for x in np.linspace(.02, r.W - .02, 7) for y in (r.H * .80,)], .0062, 'nero', .003); return d
    nero = '#262122'; return pz, dict(lamiera=lamiera, spuntone=lambda r: (lambda d: d | dict(c=mix(d['c'], r.pieno('#C9C4BE'), liscio(.62, 1., tav(r)[1]) * .6)))(met(r, 'nero', None, .001, .62, .85, .36)), benda=lambda r: benda_giri(r), benda_c=lambda r: benda(r, '#5E332C', '#2E1815'), cinghia=lambda r: _cinta(r, nero, '#6E5A52', None), cinta=lambda r: _cinta(r, '#1D191A', None, 'nero', .042, .0070), fibbia=lambda r: macchia(met(r, 'ferro1', None, .001, .58, .82, .38), r, '#5B2A18', .30, .015, .1, .85))
def benda_giri(r):
    d = benda(r, '#5E332C', '#2E1815'); u, w = tav(r); d['c'] = d['c'] * (.55 + .5 * liscio(0, .35, w) * (1 - .4 * liscio(.8, 1, w)))[..., None]; return d
# ------------------------------------------------------------------ 20. dei Tumuli (sopra la corazza pesante)
VECCHIO = '#A8946C'      # osso di tomba, ingiallito
def due(pz, p, nome):
    """Il pezzo e il suo specchio."""
    pz += [p, specchio_(p, nome + '_r')]; return p
def tumuli(c, chi):
    """Bronzo antico e ossa incise: tre costole che abbracciano ogni spalla, legate da un dorso di bronzo; un disco d'osso sul petto; piastrine d'osso appese alla cintura."""
    k = c.alto; pz = []; S_ = Spalla(c); capo = None
    for i, (T, f0, w) in enumerate(((-.14, .020, .30), (.10, .026, .42), (.34, .022, .62))):
        q = np.linspace(-.05, 3.05, 17); u = np.linspace(-1, 1, 17); P = np.array([S_.punto(T + .05 * a * a * (1 if i else -1), b, f0 + .016 * (1 - a * a)) for a, b in zip(u, q)]); P = np.concatenate([P[:1], liscia1(P, 3, False)[1:-1], P[-1:]]); r = .0104 * k * (1 - np.abs(u) ** 2.2) ** .75 + .0012
        p = tubo_(f'costola{i}', P, r, 'costola', ns=7, schiaccia=.72, su=S_._i(S_.D, T), dens=1.25, angolo=70); fisso(p, clavicle_l=1 - w, upperarm_l=w); due(pz, p, p.nome)
        o, f = S_.punto(T, 1.50, f0 + .016), S_.verso(T, 1.50); g = tornio(f'nodo{i}', o - f * .012, f, [(-.004, .0185 * k), (.008, .0195 * k), (.017, .0155 * k), (.0215, .0078 * k), (.023, .0005)], 'bronzo', 12); fisso(g, clavicle_l=1 - w, upperarm_l=w); capo and gem(g, capo); capo = capo or g; due(pz, g, g.nome)
    # il disco sul petto, appeso a un cordone
    fi, P, N = lungo_petto(c, 'filo', A((-.100, -.10, 1.480), (-.070, -.14, 1.400), (-.024, -.15, 1.352), (0, -.155, 1.345), (.024, -.15, 1.352), (.070, -.14, 1.400), (.100, -.10, 1.480)) * k, .0042, 'filo', 30, .008); pz.append(fi)
    o = P[15] + N[15] * .010 - V(0, 0, .030 * k); pz += [rigido(c, p, o) for p in posa(lastra('disco', ellisse(0, 0, .040 * k, .040 * k, 24), 'disco', .0070, .0030, .010, buchi=[ellisse(0, 0, .0070 * k, .0070 * k, 9)], dens=1.7), o, N[15], (0, 0, 1))]
    for i, j in enumerate((8, 11, 19, 22)): p = dente(f'zanna{i}', P[j] + N[j] * .003, V(0, 0, -1) + N[j] * .12, (.044 + .012 * (j in (11, 19))) * k, .0078 * k, piega=N[j] * .006, ns=6, n=5, capo=None if not i else pz[-1]); pz.append(rigido(c, p, P[j]))
    # la cintura d'osso
    co, f_ = corda_vita(c, 'corda', 1.052 * k, .0068, 'filo', giu=0, su_=-.012, t=su_cui(c, chi), teso=teso_(chi)); pz.append(co); cp = {}
    for i, a in enumerate((.52, .86, 1.20, 1.56, 1.95, 2.40)):
        o, f, _ = sul_giro(f_, a, -.012 * math.cos(a), .010); L = (.115, .098, .108, .092, .104, .090)[i] * k; w = .0185 * k; C = giro(('c', A((-w * .7, 0), (-w, -L * .12), (-w * .86, -L * .55), (-w * .92, -L * .90), (0, -L), (w * .92, -L * .90), (w * .86, -L * .55), (w, -L * .12), (w * .7, 0)), 24), ('s', A((w * .7, 0), (-w * .7, 0)))); fz = norm(f + V(0, 0, .16)); q = lastra(f'piastrina{i}', C, 'piastrina', .0048, .0018, .006, dens=1.5)
        posa(q, o + f * .012 - V(0, 0, .010), fz, (0, 0, 1)); m = q
        for p in m: fisso(p, pelvis=.55, thigh_l=.45); due(pz, p, p.nome)
        g = tornio(f'anello{i}', o + f * .004, f, [(-.004, .0110 * k), (.006, .0110 * k), (.0095, .0060 * k)], 'bronzo', 8, dens=.8); fisso(g, pelvis=.55, thigh_l=.45); (gem(g, cp['g']) if 'g' in cp else cp.setdefault('g', g)); due(pz, g, g.nome)
    def costola(r):
        u, v = tav(r); a = np.abs(v * 2 - 1); L = v * r.W if r.W > r.H else v * r.H; t = (L / .0105) % 1; an = np.clip(1.4 - np.abs(t - .5) / .10, 0, 1) * (a > .52) * (a < .86); z = np.abs(((L / .021) % 1) * 2 - 1); zz = np.clip(1.4 - np.abs((u * 2 % 1) - (.25 + .5 * z)) / .09, 0, 1) * (a < .44); b = np.clip(1.4 - np.abs(a - .48) / .012, 0, 1); d = osso(r, np.maximum.reduce([an, zz, b]), VECCHIO); d['c'] = mix(d['c'], r.pieno('#5E4428'), np.clip(liscio(.70, 1., a) * .6 + (r.n(.02, 3) - .45) * .8, 0, .7)); return d
    def spir(r, s): return segno(r, [spirale((0, 0, 0), .010 * s, .024 * s, 1.6, 40, a0=g)[:, [0, 2]] for g in (0, 2.094, 4.189)], .0017)
    def disco(r): d = osso(r, spir(r, k), VECCHIO); return orlato(r, d, 'bronzo_a', .0065, .0014)
    def piastrina(r):
        x, z = xz(r); L = .100 * k; g = [spirale((0, 0, -.030 * k), .002, .0095 * k, 1.8, 28)[:, [0, 2]]] + [A((-.011 * k, y * k), (0, (y - .008) * k), (.011 * k, y * k)) for y in (-.050, -.060, -.070)]; d = osso(r, segno(r, g, .0016), VECCHIO); e = di(r); return scava(d, r, np.clip(1.3 - np.abs(e - .0034) / .0008, 0, 1), .0006, '#2A1A0E', .8)
    br = lambda r: verderame(met(r, 'bronzo_a', None, .001, .58, .84, .36), r, .55)
    return pz, dict(costola=costola, bronzo=br, filo=lambda r: fasciato(r, '#6A5236', None, .006, 'giro', None, .5, .0009, .7), disco=disco, piastrina=piastrina, osso=dente_)
# ------------------------------------------------------------------ 26. delle Braci (sopra la corazza pesante)
def braciere(c, chi):
    """Ferro scuro crepato di brace e orli bruciati: schegge che si alzano dalle spalle, un cuore di brace sul petto, lembi carbonizzati ai fianchi che ardono sull'orlo."""
    k = c.alto; pz = []; S_ = Spalla(c)
    for i, (T, q, L, w, inc) in enumerate(((-.26, 1.62, .120, .034, -.10), (-.06, 1.42, .165, .040, .12), (.16, 1.22, .135, .036, .40), (.02, 2.30, .120, .034, .15), (.34, 1.55, .095, .030, .62))):
        rs = np.random.RandomState(30 + i); j = lambda a: 1 + rs.uniform(-a, a); C = giro(('s', A((-w, -.02 / k), (-w * .80 * j(.1), L * .30), (-w * 1.06, L * .40), (-w * .42 * j(.2), L * .74), (-w * .10, L), (w * .20, L * .66 * j(.05)), (w * .58, L * .56), (w * .52, L * .34), (w * .98 * j(.1), L * .22), (w, -.02 / k)) * k), ('s', A((w, -.02 / k), (-w, -.02 / k)) * k))
        o, f = S_.punto(T, q, .006), S_.verso(T, q); su = norm(f + V(0, 0, .55) + V(inc, 0, 0)); fz = norm(V(.25, -1, .1) if q < 2 else V(.25, 1, .1)); ww = float(np.clip(.36 + T, .15, .7))
        for p in posa(lastra(f'scheggia{i}', C, 'scheggia', .0085, .0018, .012 * k, dens=1.25), o, fz, su): fisso(p, clavicle_l=1 - ww, upperarm_l=ww); due(pz, p, p.nome)
    z0 = 1.385 * k; r_ = raggio(c.busto, (0, 0, z0), (0, -1, 0), ultimo=True) or .14; o = V(0, -r_ - .008, z0); C = np.array([[math.sin(a) * R, math.cos(a) * R] for a, R in ((i * PI / 8, (.050 if i % 4 == 0 else .036 if i % 2 == 0 else .026) * k) for i in range(16))]); pz += [rigido(c, p, o) for p in posa(lastra('castone', giro(('s', np.vstack([C, C[:1]]))), 'scheggia', .008, .0030, .010, dens=1.6) + [tornio('brace', (0, -.006, 0), (0, -1, 0), [(0, .0190 * k), (.006, .0180 * k), (.0125, .0120 * k), (.0155, .0050 * k), (.0162, .0004)], 'brace', 12, dens=1.4)], o, (0, -1, .22), (0, 0, 1))]
    _, f_ = corda_vita(c, 'corda', 1.052 * k, .0068, 'corda', t=su_cui(c, chi), teso=teso_(chi))
    ci = fascia(c, 'cinturone', su_cui(c, chi), (0, -.01, 1.052 * k), (0, 0, 1), .034 * k, 'cinta', alto=.007, teso=teso_(chi), n=52); pz.append(ci)
    for i, (a, L, w, x) in enumerate(((.58, .33, .066, .012), (.95, .25, .060, .0), (1.38, .36, .072, -.01), (1.85, .28, .064, .01), (2.35, .34, .070, -.012))):
        for s in (1, -1): o, f, _ = sul_giro(ci, a * s, -.012 * k, .002); pz.append(pende(c, f'lembo{i}{s}', o, f, L * k * (1 if s > 0 else .86), w * k, 'lembo', 40 + i + 9 * (s < 0), (x * s, 0, 0), 8, 5, .06, [.80, 1.06, .82], dens=.75))
    def scheggia(r):
        d = met(r, 'scoria', None, .0016, .54, .74, .50, .9); macchia(d, r, '#4A2418', .30, .03, .1, .9); braci(d, r, .030, .9, 5, .05, .9); return orlo_acceso(d, r, .0050, .9)
    def brace(r): u, v = tav(r); q = r.n(.006, 3); t = np.clip(v * .8 + q * .5 - .1, 0, 1)[..., None]; e = (1 - t) * hx('#D8380A') + t * hx('#FFC05A'); return dict(c=.25 * e, h=q * .001, r=.45 + 0 * v, m=0 * v, e=e * (.55 + .6 * q[..., None]))
    def lembo(r):
        u, v = tav(r); d = trama.tela(r, '#2E1F1B', .0022, usura=.5, col2='#130D0B', filo=.10); n1, n2 = r.n(.018, 3), r.n(.005, 3); b = np.minimum(np.minimum(u, 1 - u) * r.p.dim.min() * 1.0, (1 - v) * r.p.dim.max() * .55); b = b + (n1 - .5) * .022 + (n2 - .5) * .005; ca = liscio(.026, .006, b); d['c'] = mix(d['c'], r.pieno('#0B0807'), ca * .96); br_ = np.clip(1.25 - np.abs(b - .0065) / .0026, 0, 1) * liscio(.30, .62, v) * (.45 + .9 * n2); d['e'] = np.clip(br_, 0, 1)[..., None] * hx('#FF5A14') * .95; d['c'] = mix(d['c'], r.pieno('#8A2A0C'), np.clip(br_, 0, 1) * .6); return d
    return pz, dict(scheggia=scheggia, brace=brace, lembo=lembo, cinta=lambda r: _cinta(r, '#241A18', '#7A3A20', 'scoria', .040, .0068))
# ------------------------------------------------------------------ 20_cripta. Corazza Ossidiana (il raro della Cripta, sopra la corazza pesante; solo Guerriero e Guerriera)
def ossidiana(c, chi):
    """Vetro nero scheggiato e oro spento: lame d'ossidiana che si aprono dalle spalle come una corona, mezza corona spezzata sul petto con il lume dentro, costole d'osso che stringono la vita, lembi neri con l'orlo che fa luce."""
    import cripta as CR; k = c.alto; pz = []; S_ = Spalla(c)
    for i, (T, q, L, w, inc) in enumerate(((-.30, 1.72, .098, .030, -.22), (-.14, 1.50, .158, .036, -.02), (.04, 1.34, .190, .040, .20), (.20, 1.26, .140, .036, .44), (.36, 1.46, .092, .030, .70), (.02, 2.35, .116, .032, .16), (.10, .62, .084, .028, .26))):
        rs = np.random.RandomState(70 + i); j = lambda a: 1 + rs.uniform(-a, a); C = giro(('s', A((-w * .80, -.02 / k), (-w, L * .16), (-w * .92 * j(.08), L * .46), (-w * .60, L * .58 * j(.05)), (-w * .50 * j(.1), L * .78), (-w * .04, L), (w * .34, L * .80), (w * .44 * j(.1), L * .60), (w * .86, L * .40 * j(.06)), (w, L * .14), (w * .80, -.02 / k)) * k), ('s', A((w * .8, -.02 / k), (-w * .8, -.02 / k)) * k))
        o, f = S_.punto(T, q, .006), S_.verso(T, q); su = norm(f + V(0, 0, .50) + V(inc, 0, 0)); fz = norm(V(.25, -1, .1) if q < 2 else V(.25, 1, .1)); ww = float(np.clip(.36 + T, .12, .7))
        for p in posa(lastra(f'lama{i}', C, 'vetro', .0100, .0012, .016 * k, dens=1.25, costole=[(A((0, .004), (.002, L * .5), (0, L * .86)) * k, [.0135, .0125, .0050])]), o, fz, su): fisso(p, clavicle_l=1 - ww, upperarm_l=ww); due(pz, p, p.nome)
        g = tornio(f'castone{i}', o + f * .002, su, [(-.010, w * .92 * k), (-.006, w * 1.10 * k), (.006, w * 1.10 * k), (.010, w * .92 * k)], 'oro', 12, dens=1.); d_ = norm(np.cross(su, fz)); r_ = g.v - (o + f * .002); g.v = g.v - np.outer(r_ @ fz, fz) * .52; fisso(g, clavicle_l=1 - ww, upperarm_l=ww); due(pz, g, g.nome)
    # mezza corona sul petto: cinque punte, la seconda e la quinta spezzate
    z0 = 1.375 * k; r_ = raggio(c.busto, (0, 0, z0), (0, -1, 0), ultimo=True) or .14; o = V(0, -r_ - .009, z0); q = [(-.062, .006), (-.070, .046), (-.046, .024), (-.036, .046), (-.029, .044), (-.022, .026), (0, .074), (.022, .026), (.040, .060), (.046, .024), (.060, .036), (.063, .029), (.062, .006), (.052, -.012), (.030, -.026), (0, -.048), (-.030, -.026), (-.052, -.012)]
    pz += [rigido(c, p, o) for p in posa(lastra('corona', giro(('s', A(*q) * k)), 'oro_l', .0095, .0035, .010, dens=1.6) + [tornio('lume', (0, -.006, 0), (0, -1, 0), [(0, .0185 * k), (.005, .0180 * k), (.012, .0115 * k), (.0150, .0005)], 'lume', 8, dens=1.5)], o, (0, -1, .22), (0, 0, 1))]
    ci = fascia(c, 'cinturone', su_cui(c, chi), (0, -.01, 1.052 * k), (0, 0, 1), .036 * k, 'cinta', alto=.007, teso=teso_(chi), n=52); pz.append(ci); capo = None
    for i, (a, L) in enumerate(((.42, .074), (.76, .086), (1.10, .082), (1.44, .070))):      # costole che stringono la vita
        P = []
        for t in np.linspace(0, 1, 9): o, f, _ = sul_giro(ci, a + .20 * t, .012 * k + (L * t) * k, .004); r = raggio(c.sotto, (0, -.01, o[2]), f, ultimo=True); P.append(V(0, -.01, o[2]) + f * ((r or np.linalg.norm(o[:2])) + .012 + .010 * math.sin(t * PI)))
        p = tubo_(f'costola{i}', liscia1(np.array(P), 2, False), .0092 * k * np.interp(np.linspace(0, 1, 9), [0, .15, .6, 1], [1., 1.2, .85, .12]), 'costola', ns=7, schiaccia=.75, dens=1.2, angolo=70); p = cuci(p, c.pesi(p.v)); capo and gem(p, capo); capo = capo or p; due(pz, p, p.nome)
    for i, (a, L, w, x) in enumerate(((.60, .34, .070, .010), (1.02, .27, .062, .0), (1.46, .37, .074, -.008), (1.95, .29, .066, .008), (2.45, .35, .072, -.010))):
        for s in (1, -1): o, f, _ = sul_giro(ci, a * s, -.012 * k, .002); pz.append(pende(c, f'lembo{i}{s}', o, f, L * k * (1 if s < 0 else .88), w * k, 'lembo', 60 + i + 9 * (s < 0), (x * s, 0, 0), 8, 5, .05, [.86, 1.04, .70], dens=.75))
    def oro_l(r): d = CR.oro(r); e = di(r); return scava(d, r, np.clip(1.3 - np.abs(e - .0050) / .0008, 0, 1), .0007, '#1A1006', .85)
    def lembo(r):
        u, v = tav(r); d = trama.tela(r, '#20232C', .0022, usura=.4, col2='#0B0D12', filo=.12); n1 = r.n(.018, 3); b = np.minimum(np.minimum(u, 1 - u) * r.p.dim.min(), (1 - v) * r.p.dim.max() * .55) + (n1 - .5) * .010; d['c'] = d['c'] * (1 - .55 * liscio(.020, .004, b))[..., None]; return CR.arde(d, np.clip(1.25 - np.abs(b - .0080) / .0016, 0, 1) * liscio(.25, .60, v) * np.clip(r.n(.03, 3) * 3 - .7, 0, 1), .8)
    return pz, dict(vetro=lambda r: CR.vetro(r, .050, 8, .009, .8), oro=CR.oro_giri, oro_l=oro_l, lume=CR.gemma, costola=lambda r: CR.osso(r, None, '#D2C19A'), lembo=lembo, cinta=lambda r: _cinta(r, '#17181D', '#8C6B2E', 'corona', .040, .0068))
FATTE = {1: viandante, 5: borgo, 10: cacciatore, 15: predoni, 20: tumuli, 26: braciere, '20_cripta': ossidiana}
