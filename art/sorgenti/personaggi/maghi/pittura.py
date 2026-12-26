"""Pittura dei due maghi: materiali, pelle e volto del Ninja come base, colori e ricami loro.
Eclissario: antracite, argento freddo, viola lunare; il suo orlo è una fila di lune. Sciamana: seta avorio, corallo, ottone chiaro; il suo orlo è una fila di onde a ventaglio."""
import comune
ECL = comune.CLASSE == 'eclissario'
_IRIDE = {'eclissario': ("'#181622'", "'#8E8BB4'"), 'eclissario_f': ("'#171424'", "'#9C93C6'"), 'sciamana': ("'#26140A'", "'#9A6E3C'"), 'sciamana_f': ("'#28150B'", "'#A87A42'")}[comune.CHI]
comune.RITOCCHI += [("r.pieno('#1B2725'), r.pieno('#86A89C')", 'r.pieno(%s), r.pieno(%s)' % _IRIDE), ("r.pieno('#16231F'), r.pieno('#84B0A0')", 'r.pieno(%s), r.pieno(%s)' % _IRIDE)]
if not comune.DONNA: comune.RITOCCHI += [('ri = .0058 / rr; Z = Z - .0011 / rr', 'ri = .0063 / rr; Z = Z - .0001 / rr')]      # occhi più aperti: l'iride scende e cresce, o sotto resta il bianco
_CIGLIA = {'eclissario': '(.0140, 1.7581), (.0245, 1.7611), (.0390, 1.7655), (.0520, 1.7682), (.0630, 1.7678)', 'eclissario_f': '(.0146, 1.7578), (.0250, 1.7612), (.0392, 1.7664), (.0520, 1.7698), (.0640, 1.7694)', 'sciamana': '(.0142, 1.7598), (.0245, 1.7634), (.0390, 1.7674), (.0510, 1.7684), (.0620, 1.7660)', 'sciamana_f': '(.0162, 1.7634), (.0260, 1.7668), (.0395, 1.7706), (.0520, 1.7704), (.0630, 1.7660)'}[comune.CHI]      # sopracciglia: più distese di quelle del Ninja
comune.RITOCCHI += [('(.0125, 1.7545), (.0245, 1.7590), (.0390, 1.7652), (.0520, 1.7700), (.0630, 1.7712)', _CIGLIA), ('(.0138, 1.7552), (.0245, 1.7590), (.0390, 1.7650), (.0520, 1.7702), (.0640, 1.7722)', _CIGLIA)]
if not comune.DONNA: comune.RITOCCHI += [('S(.30, av * (.9 * G(0, .0028', 'S(.10, av * (.9 * G(0, .0070'), ('O(.10, av * .95 * seg(.066', 'O(.045, av * .95 * seg(.066'), ('O(.16, av * .8 * np.exp(-((ax - .0095)', 'O(.06, av * .8 * np.exp(-((ax - .0095)'), ('O(.56, av * (.80', 'O(.44, av * (.80'), ('+ .42 * np.exp(-((ax - .0125) / .0050)', '+ .14 * np.exp(-((ax - .0125) / .0060)'), ("s['rughe'] * .0008", "s['rughe'] * .0001"), ("s['rughe'] * .45", "s['rughe'] * .08"), ('S(.07, av * seg(.0600, 1.6520', 'S(.02, av * seg(.0600, 1.6520'), ('S(.10, lm * np.exp', 'S(.04, lm * np.exp')]      # naso e guance senza spigoli dipinti
if not comune.DONNA: comune.RITOCCHI[:] = [(a, {'O(.045, av * .95 * seg(.066': 'O(.012, av * .95 * seg(.066', 'O(.44, av * (.80': 'O(.20, av * (.80'}.get(b, b)) for a, b in comune.RITOCCHI] + [('O(.025, av * seg(.0620', 'O(.006, av * seg(.0620'), ('O(.28, av * .85 * G(.042, .019, 1.7385', 'O(.13, av * .85 * G(.042, .019, 1.7385'), ('O(.42, av * .55 * G(.0600', 'O(.22, av * .55 * G(.0600')]      # guance piene e palpebre chiare
if not ECL: comune.RITOCCHI += [("hx('#793E37'), hx('#7E463E')", "hx('#9C4A42'), hx('#A5574C')"), ("hx('#7A4A39'), hx('#7F4F40')", "hx('#87493C'), hx('#905446')")]      # labbra corallo
comune.RITOCCHI += [("fo * .0045", "fo * .0010"), ("st * .0042", "st * .0014"), ("cav * .6)", "cav * .15)")]      # la fossetta della gola non diventa una macchia
if ECL: comune.RITOCCHI += [("hx('#17100C'), cu", "hx('#4C4E5A'), cu")]      # sotto i capelli d'argento la cute non è nera
comune.eredita('pittura.py', globals(), da='../ninja_f' if comune.DONNA else '../ninja')
import simboli
_pelle0 = pelle; PELLE_ = '#AE8C7A' if ECL else '#BC9478'
def pelle(r, col=None, vene=1.0): return _pelle0(r, PELLE_, vene * .5)
RAMPE['luna'] = ('#08080B', '#23252D', '#646874', '#ABB0BC'); ARGENTO['luna'] = '#E9ECF4'
RAMPE['chiaro'] = ('#1A0F06', '#6B4622', '#B08545', '#D9B777'); ARGENTO['chiaro'] = '#F3DFAE'
if ECL: VERDE, VERDE2, VERDEL, NERO, NERO2, ROSSO_N = '#2B2C34', '#1D1E24', '#4A4C5A', '#1C1C21', '#131317', '#8D88B8'
else: VERDE, VERDE2, VERDEL, NERO, NERO2, ROSSO_N = '#D6CAB2', '#C9BA9E', '#E0D5C0', '#B5523A', '#8E3B2A', '#B98A3E'
VIOLA, VIOLA2, FILO = '#4A3F74', '#2D2650', '#B9BED0'; AVORIO, AVORIO2, CORALLO, CORALLO2, OTTONE = '#D8CCB5', '#CCBEA3', '#B04A3A', '#87352A', '#C69A50'
met = lambda r, H, alto, base=.55, **k: metallo(r, H, alto, 'luna' if ECL else 'chiaro', base, **{**dict(met=.72, ruv=.40, contr=.7), **k})
d_argento = lambda r: met(r, .5 + .4 * r.n(.005, 2), .0006, .68)
def lucida(d, q=.12): d['r'] = np.clip(d['r'] - q, .3, 1); return d      # la seta prende un filo di luce in più della lana
def filo_(d, r, f, col=None, alto=.0010, m=.22):
    """Ricamo a filo fitto."""
    f = np.clip(f, 0, 1) * np.clip(r.n(.012, 3) * 3.2 - .3, .7, 1); k = .84 + .16 * np.sin((r.U * .8 + r.V) * 2 * math.pi / .0024); d['c'] = mix(d['c'], hx(col or (FILO if ECL else OTTONE)) * (k * (.88 + .24 * r.n(.006, 2)))[..., None], f * .94); d['h'] = d['h'] + sfoca(f, max(.8, .0008 * r.ppm)) * alto; d['m'] = d['m'] * (1 - f) + m * f; d['r'] = d['r'] * (1 - f) + .55 * f; return d
filo_argento = lambda d, r, f, alto=.0010: filo_(d, r, f, None, alto)
def lune_(l, b, passo, R):
    """Fila di lune lungo l'orlo: nuova, falce, mezza, gobba, piena, e indietro. l = lungo l'orlo, b = distanza dal centro della fila."""
    i = np.floor(l / passo).astype(int) % 6; x = (l / passo) % 1 * passo - passo / 2; a = np.hypot(x, b) / R; s = np.array([.55, .95, 1.45, 9., -1.45, -.75])[i] * R; e = np.hypot(x - s, b) / R; sm = .35 / (R * 900); piena = np.clip((1 - a) / .16, 0, 1); f = piena * np.where(np.abs(s) > 5 * R, 1, np.clip((e - 1) / .12, 0, 1)); an = np.clip(1.3 - np.abs(a - 1.0) / .14, 0, 1); return np.maximum(f, an * .75)
def onde_(l, b, passo, R):
    """Onde a ventaglio: archi concentrici in fila."""
    x = (l / passo) % 1 * passo - passo / 2; a = np.hypot(x, b) / R; f = np.max([np.clip(1.35 - np.abs(a - q) / .10, 0, 1) for q in (1., .68, .36)], 0) * (b > -.0004); return f
def orlo_mago(d, r, b, l, largo=.026, fascia_=None, segno=True, passo=.030):
    """L'orlo dei due maghi: banda di seta scura (o corallo), due filetti, e in mezzo lune o onde."""
    f = liscio(largo, largo - .0008, b); k = tela(r, fascia_ or (VIOLA2 if ECL else CORALLO), .0014, usura=.25, col2='#1D1836' if ECL else CORALLO2, nuvole=.4); k['h'] = k['h'] + .0012; d = su(d, k, f); om = np.clip(1 - np.abs(b - largo - .001) / .0024, 0, 1); d['c'] = d['c'] * (1 - .35 * om)[..., None]; g = np.maximum(np.clip(1.4 - np.abs(b - .0034) / .0014, 0, 1), np.clip(1.4 - np.abs(b - largo + .0012) / .0013, 0, 1)); d = filo_(d, r, g)
    if segno: d = filo_(d, r, lune_(l, b - largo * .52, passo, largo * .27) if ECL else onde_(l, largo * .80 - b, passo * .72, largo * .50), alto=.0012)
    return d
def ombra_pieghe(d, f, forza=.34):
    """L'ombra dentro le pieghe vere della stoffa: f va da -1 (valle) a 1 (cresta)."""
    k = liscio(.25, -.75, f) * forza; d['c'] = d['c'] * (1 - k[..., None] * np.array([.82, 1., 1.12])); return d
def telo_(col, col2, orlo_=.026, ricamo=None, passo=.075, forza=.8, fascia_=None, segno=True, pie=.0045, trama_=.0016):
    """Stoffa che pende, con l'orlo ricamato."""
    def f(r):
        d = drappo(tela(r, col, trama_, usura=.30 if ECL else .06, col2=col2, nuvole=.35 if ECL else .08, filo=.08 if ECL else .04), r, forza if ECL else forza * .8, passo, pie)
        if 'piega' in r.p.Amap and col != CORALLO: d = ombra_pieghe(d, r.p.Amap['piega'][..., 0])
        if ricamo: d = ricamo(d, r)
        if orlo_: d = orlo_mago(d, r, r.g_b, r.g_l, orlo_, fascia_, segno)
        g = np.clip(r.n(.02, 4) * 2.2 - 1.0, 0, 1) * liscio(r.H * .75, r.H, r.V); d['c'] = mix(d['c'], hx('#4A4B50' if ECL else '#C4B08E'), g * (.22 if ECL else .10)); return finitura(d, r, '#08080B', .4) if ECL else finitura(lucida(d), r, '#B08A5E', .06)
    return f
def ricama(tav, posti, col=None, forza=.95):
    """Figure ricamate: tav = rilievo di simboli, posti = [(x, y in frazione, larghezza in metri, angolo)]."""
    def f(d, r):
        D = getattr(simboli, tav)(); asp = D['h'].shape[1] / D['h'].shape[0]; o = np.zeros((r.h, r.w))
        for x, y, w, a in posti: X, Y = r.U - x * r.W, r.V - y * r.H; u, v = (X * math.cos(a) + Y * math.sin(a)) / w + .5, (-X * math.sin(a) + Y * math.cos(a)) / w * asp + .5; h, m = tavoletta(D, u, v); o = np.maximum(o, m * ((u > 0) & (u < 1) & (v > 0) & (v < 1)) * np.clip(.62 + (h - sfoca(h, .003 * r.ppm)) * 7, 0, 1))
        return filo_(d, r, o * forza, col, .0011)
    return f
def tondi(r, x, y, passo, R):
    """Broccato: medaglioni sfalsati, tono su tono."""
    j = np.floor(y / passo); u = (x / passo + .5 * (j % 2)) % 1 - .5; v = y / passo - j - .5; a = np.hypot(u, v) * passo / R; t = np.arctan2(v, u); q = np.clip(1.3 - np.abs(a - 1) / .12, 0, 1); p = np.clip(1.2 - np.abs(a - .55 - .22 * np.cos(t * (3 if ECL else 5))) / .16, 0, 1); return np.maximum(q, p * (a < .95))
# ---------------------------------------------------------------- busto e maniche
def d_giacca(r):
    x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; ax = np.abs(x); d = tela(r, VERDE, .0016, usura=.30 if ECL else .06, col2=VERDE2, nuvole=.35 if ECL else .08, filo=.09 if ECL else .04); w = 1.2 * np.sin(z * 31 + ax * 9) + .8 * np.sin(z * 17 - ax * 23 + 2); d = grinze(d, r, (ax * .85 + (z - 1.2) * .55) / .030 + .35 * w, liscio(1.345, 1.235, z) * (.55 + .45 * np.sin(ax * 40 + z * 20)) * .8, .0030); d = grinze(d, r, ((1.43 - z) * .9 + ax * .75) / .034 + .3 * w, liscio(.085, .150, ax) * liscio(1.300, 1.345, z) * liscio(1.450, 1.415, z) * .6, .0026)
    b = tondi(r, x, z, .062, .024) * (1 if VAR == 'b' else .55); d['c'] = d['c'] * (1 + (.55 if ECL else .10) * b)[..., None] if ECL else mix(d['c'], hx('#F8F2E4'), b * .55); d['h'] = d['h'] + b * .0005; d['r'] = d['r'] - .10 * b
    if ECL:      # tagli da sarto: due cuciture che scendono dalle spalle alla vita, davanti e dietro
        e = np.abs(ax - interp(z, [1.15, 1.30, 1.42, 1.50], [.070, .088, .110, .135])); d['h'] = d['h'] - np.clip(1 - e / .0015, 0, 1) * .0014; d['c'] = d['c'] * (1 - .4 * np.clip(1 - e / .0020, 0, 1))[..., None]; d = punti(d, r, e - .0045, col='#6A6C80')
        if VAR == 'b': k = np.exp(-((z - 1.40) / .09) ** 2) * (y > 0); d = filo_(d, r, tavola_su(simboli.falena(), x / .26 + .5, (1.42 - z) / .21 + .5) * (y > .02))
        else: d = filo_(d, r, tavola_su(simboli.falena(), x / .19 + .5, (1.40 - z) / .152 + .5) * (y > .02) * .9)
    else: d = filo_(d, r, tavola_su(simboli.gru(), x / .20 + .5, (1.40 - z) / .20 + .5) * (y > .02), CORALLO)
    return finitura(d, r, '#08080B', .4) if ECL else finitura(lucida(d), r, '#B08A5E', .06)
def tavola_su(D, u, v): h, m = tavoletta(D, u, v); return m * ((u > 0) & (u < 1) & (v > 0) & (v < 1)) * np.clip(.62 + (h - sfoca(h, 3)) * 7, 0, 1)
def _striscia(r): return (r.U, r.W, r.V) if r.W < r.H else (r.V, r.H, r.U)
def bordo_ric(col, col2, segno=True):
    """Fascia ricamata: due filetti ai lati, lune o onde in mezzo."""
    def f(r):
        s, S, l = _striscia(r); t = np.minimum(s, S - s); d = tela(r, col, .0014, usura=.3, col2=col2, nuvole=.4); g = np.clip(1.4 - np.abs(t - .0062) / .0013, 0, 1); d['h'] = d['h'] + liscio(.0, .005, t) * .0010; d = filo_(d, r, g)
        if segno: d = filo_(d, r, lune_(l, s - S / 2, .026, min(.0075, S * .22)) if ECL else onde_(l, S * .68 - s, .022, min(.0110, S * .32)))
        return finitura(d if ECL else lucida(d), r, '#08080B' if ECL else '#5A2A18', .4)
    return f
def d_manica(r):
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; T, A = r.p.Amap['arto'][..., 0], r.p.Amap['arto'][..., 1]; b = (1 - v) * r.H; d = tela(r, VERDE, .0016, usura=.30 if ECL else .06, col2=VERDE2, nuvole=.35 if ECL else .08, filo=.09 if ECL else .04); l = u * r.W
    if ECL:
        d = grinze(d, r, T * 7.5 + .5 * np.sin(A * 2), np.exp(-((T - 1.0) / .22) ** 2) * .35, .0014, .020); d = grinze(d, r, T * 5 + A * .3, liscio(.35, .1, T) * .4, .0022, .030); f = np.clip(1.4 - np.abs(np.abs(A - 1.5) - .16) / .035, 0, 1) * liscio(-.05, .05, T); d = filo_(d, r, f * .9)
    else:
        if comune.CHI == 'sciamana_f': d = ombra_pieghe(d, np.sin(A * 7 + 2.2 * np.sin(T * 2)) * liscio(.8, 1.5, T), .30); d = ombra_pieghe(d, np.sin(T * 34 + 2 * np.sin(A * 2)) * liscio(1.25, .95, T) * liscio(.0, .25, T) * liscio(-.5, .7, np.sin(A + T * 9)), .13)      # a tratti, non ad anelli: se no sembrano bende
        d = drappo(d, r, .30, .070, .0040); w = tondi(r, l, v * r.H, .072, .028) * .5; d['c'] = mix(d['c'], hx('#F8F2E4'), w * .55); d['r'] = d['r'] - .08 * w; k = tela(r, CORALLO, .0014, usura=.2, col2=CORALLO2); fa = liscio(.115, .055, b) * .55; d['c'] = mix(d['c'], d['c'] * hx('#E2A084') / hx(VERDE) * .95, fa); d = orlo_mago(d, r, b, l, .046, passo=.050)      # la seta si scalda verso il bordo
    return finitura(d, r, '#08080B', .4) if ECL else finitura(lucida(d), r, '#B08A5E', .06)
def semplice(col, col2, passo=0, forza=.5, sporco=None, seta=True):
    def f(r): d = tela(r, col, .0015, usura=.35, col2=col2, nuvole=.45); d = drappo(d, r, forza, passo) if passo else d; return finitura(lucida(d) if seta else d, r, sporco or ('#07060C' if ECL else '#5A2A18'), .4)
    return f
def d_colletto(r):
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; b = np.minimum((1 - v) * r.H, np.minimum(u, 1 - u) * r.W); d = tela(r, VERDE, .0014, usura=.3, col2=VERDE2); d = orlo_mago(d, r, b, u * r.W, .017, segno=False); d = filo_(d, r, lune_(u * r.W, v * r.H - r.H * .40, .024, .0070) * (b > .020)); return finitura(d, r, '#08080B', .4)
def d_gorgiera(r): u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; H = .45 + .25 * np.cos(v * 2 * math.pi * 3) + .5 * onde_(u * r.W, r.H * .75 - v * r.H, .030, .018); return met(r, H, .0030, .58)
if ECL: colletto = lambda d, r: _colletto_nero(d, r)
def _colletto_nero(d, r): y, z = r.P[..., 1], r.P[..., 2]; e = interp(y, [-.09, -.03, .03, .08], [1.590, 1.604, 1.618, 1.622]) - z; k = tela(r, '#17171B', .0014, usura=.5, col2='#101013', filo=.14); k['h'] = k['h'] + .0010; k = punti(k, r, e - .0065, .0050, '#6A6C80'); return su(d, k, liscio(-.0003, .0003, e))
if not ECL: colletto = lambda d, r: d
def d_scollo_m(r): return finitura(colletto(d_scollo(r) if not ECL else pelle(r), r), r, '#0B0908' if ECL else '#3A2016', .3)
def d_volto_m(r): return colletto(d_volto(r), r)
def d_braccio_m(r): d = tela(r, VERDE, .0018, usura=.5, col2=VERDE2, nuvole=.7, filo=.10); return finitura(d, r, '#08080B' if ECL else '#6E5438', .4)
def d_obi(r):
    s, S, l = _striscia(r); C1, C2 = (VIOLA, VIOLA2) if ECL else (CORALLO, CORALLO2); d = tela(r, C1, .0015, usura=.3, col2=C2, filo=.10); g0 = l / max(r.W, r.H) * 2 * np.pi; q = s / S * (3 if ECL else 4) + .30 * np.sin(g0 * 3) + .18 * np.sin(g0 * 2 + 1); f = q % 1; g_ = sfoca(np.minimum(f / .8, (1 - f) / .2), .0016 * r.ppm); d['h'] = d['h'] + .0030 * g_; d['c'] = d['c'] * (.60 + .42 * liscio(0, .30, g_))[..., None]
    if not ECL and S > .05: t = np.minimum(s, S - s); d = filo_(d, r, np.clip(1.4 - np.abs(t - .009) / .0016, 0, 1) + onde_(l, t - .0135, .030, .013) * (t < .030))
    return finitura(lucida(d), r, '#07060C' if ECL else '#4A1C10', .5)
def d_cordone(r):
    a, b = ('#A9AEC0', '#5B5F70') if ECL else ('#C69A50', '#7E5524'); d = tela(r, a, .0014, usura=.3, col2=b); q = (r.U * (1 if r.W < r.H else 1.2) + r.V * (1.2 if r.W < r.H else 1)) / .0060; t = np.sin(q * 2 * np.pi); d['h'] = d['h'] + t * .0008; d['c'] = d['c'] * (.78 + .28 * t[..., None]); return d
def placca(tav, alto, base=.56):
    def f(r): H, m = tavoletta(getattr(simboli, tav)(), r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return met(r, H, alto, base, contr=.9, arg=1.2)
    return f
def d_falena(r):
    """Argento, con il disco dell'eclissi di smalto nero e l'orlo che brilla viola."""
    u, v = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; d = placca('falena', .016, .58)(r); q = np.hypot((u - .5) * 2.5, (v - .5) * 2); f = liscio(.215, .200, q); d['c'] = mix(d['c'], hx('#0B0A12'), f); d['m'] = d['m'] * (1 - f) + .1 * f; d['r'] = d['r'] * (1 - f) + .36 * f; k = np.clip(1.3 - np.abs(q - .235) / .022, 0, 1); d['c'] = mix(d['c'], hx('#C9C2F2'), k * .8); return d
def d_campanella(r):
    """Ottone chiaro: due cinture incise e il taglio scuro di sotto."""
    u, v = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]; H = .55 + .35 * np.clip(1 - np.abs(v - .52) / .06, 0, 1) - .3 * np.clip(1 - np.abs(np.abs(v - .52) - .10) / .03, 0, 1); d = met(r, H, .0010, .66, contr=.5); k = np.clip(1.4 - np.abs(np.abs(((u * 2) % 1) - .5)) / .07, 0, 1) * liscio(.62, .66, v); d['c'] = d['c'] * (1 - .92 * k)[..., None]; d['m'] = d['m'] * (1 - k); return d
def d_piastra(tav):
    def f(r):
        t = getattr(simboli, tav)(); U, W = r.p.Amap['uw'][..., 0] * .5 + .5, r.p.Amap['uw'][..., 1]; W = W * (.66 if r.p.mat == 'piastra_luna' else 1); H, m = tavoletta(t, U, W); O, _ = tavoletta(dict(h=t['o'], m=t['m']), U, W); d = met(r, H, .010, .40 if ECL else .56, contr=.42, arg=.7); d = su(d, met(r, H, .010, .74, contr=.3, arg=.9), np.clip(O, 0, 1) * .9); b = np.clip(1 - np.abs(r.g_b - .0025) / .0030, 0, 1); d = su(d, met(r, .6 + .3 * b, .0012, .74, contr=.3), b); return d
    return f
# ---------------------------------------------------------------- pelle e cuoio
_cu = (lambda r, a=0: cuoio(r, ('#201F24', '#2A282E')[a], .55, .54)) if ECL else (lambda r, a=0: cuoio(r, ('#B08C66', '#9A4A34')[a], .5, .56))
def d_fasce_m(r):
    """Eclissario: gambale di cuoio nero, liscio, con le cuciture. Sciamana: calza di seta fasciata."""
    a, z = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]
    if not ECL: g = (z / .052 + a / (2 * np.pi)); f = g % 1; d = tela(r, '#CDBE9F', .0014, usura=.4, col2='#A8967A'); d['h'] = d['h'] + .0022 * liscio(1, .15, f); d['c'] = d['c'] * (1 - .35 * np.clip(1 - (1 - f) / .10, 0, 1))[..., None]; return finitura(d, r, '#6E5438', .4)
    d = _cu(r); d = grinze(d, r, z / .020 + .5 * np.sin(a * 2), liscio(.24, .16, z) * .5, .0014, .018)
    for q in (0., math.pi): e = np.abs(np.angle(np.exp(1j * (a - q - 1.57)))) * .055; d['h'] = d['h'] - np.clip(1 - e / .0013, 0, 1) * .0010; d = punti(d, r, e - .0040, .0055, '#7C7E92')
    return finitura(d, r, '#08080B')
def d_stivale_m(r):
    s, al = r.p.Amap['piede'][..., 0], r.p.Amap['piede'][..., 1]; z = r.P[..., 2]; d = _cu(r, 0 if ECL else 1); d = grinze(d, r, s / .0135 + .5 * np.sin(al * 3) + 1.4 * (r.n(.03, 2) - .5), liscio(.080, .100, s) * liscio(.176, .150, s) * np.sin(al) * .45, .0012, .013); e = z - .034 - .030 * liscio(.10, .0, s); d['h'] = d['h'] - np.clip(1 - np.abs(e) / .0013, 0, 1) * .0010; d = punti(d, r, e - .0035, .0050, '#7C7E92' if ECL else OTTONE)
    if not ECL: d = filo_(d, r, onde_(s, al - 1.0, .034, .4) * 0 + np.clip(1.4 - np.abs(np.abs(al - math.pi / 2) - .55 + .5 * liscio(.10, .27, s)) / .05, 0, 1) * liscio(.10, .13, s))
    pol = liscio(.060, .018, z) * r.n(.03, 4); d['c'] = mix(d['c'], hx('#4C4A48' if ECL else '#7A6248'), pol * .40); return finitura(d, r, '#08080B' if ECL else '#3E1C12')
def d_rinforzo_m(r): d = met(r, .5 + .0 * r.U, .0, .50, contr=.2) if ECL else _cu(r, 1); return finitura(spigolo(d, r, r.g_b, .0024, k=.7), r)
def d_cinghia_m(r): s, S, l = _striscia(r); t = np.minimum(s, S - s) - .003; d = _cu(r, 1); d = punti(d, r, t - .0028, .0055, '#8C8FA4' if ECL else OTTONE); return finitura(spigolo(d, r, np.maximum(t, 0), .0022, k=.6), r)
def d_bracciale_m(r):
    d = _cu(r); v, a = r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]
    for q in (.10, .50, .90): e = np.abs(v - q) * .24; b = liscio(.0085, .0078, e); d = su(d, _cu(r, 1), b); d['h'] = d['h'] + b * .0018; d = punti(d, r, e - .0060, .0055, '#8C8FA4')
    lac = np.clip(1.3 - np.abs(np.abs(((v * 11) % 1) - .5) - np.abs(a - .02) * 6) / .10, 0, 1) * (np.abs(a - .02) < .10); d['c'] = mix(d['c'], hx(VIOLA), lac * .9); d['h'] = d['h'] + lac * .0014; return finitura(d, r, '#08080B')
def d_calzoni_m(r): d = d_calzoni(r); l = (d['c'] @ np.array([.3, .55, .15]))[..., None]; m = np.median(l); d['c'] = np.clip(m + (l - m) * .62, 0, None) / m * hx('#212127' if ECL else '#C9BB9E'); d['r'] = np.maximum(d['r'], .92); d['m'] = d['m'] * 0; return d
def d_fodero_m(r):
    u, v = r.p.Amap['uv'][..., 0], r.p.Amap['uv'][..., 1]; d = cuoio(r, '#17161C', .4, .44); g = v * r.H; k = met(r, .5 + .4 * np.cos(u * 4 * np.pi) + .3 * np.sin(g / .010 * np.pi), .0016, .60); d = su(d, k, np.maximum(np.maximum(liscio(.055, .054, g), liscio(r.H - .070, r.H - .069, g)), liscio(.011, .010, np.abs(g - r.H * .36)))); d = filo_(d, r, lune_(g - .07, (np.abs(u - .5) - .25) * r.W, .040, .0085) * (g > .075) * (g < r.H - .09)); return finitura(d, r, forza=.6)
# ---------------------------------------------------------------- nastri e veli
def d_nastro_m(col, col2):
    def f(r):
        d = drappo(tela(r, col, .0014, usura=.35, col2=col2, filo=.10), r, .9, .026, .0034); b = np.minimum(r.U, r.W - r.U); d = filo_(d, r, np.clip(1.4 - np.abs(b - .0045) / .0012, 0, 1)); y = r.g_v; d = filo_(d, r, (lune_(r.U + .004, y - .045, .024, .0075) if ECL else onde_(r.U, .058 - y, .024, .015)) + np.clip(1.4 - np.abs(np.abs(y - .046) - .020) / .0014, 0, 1)); d['a'] = np.ones_like(r.U); return finitura(lucida(d), r, '#07060C' if ECL else '#4A1C10', .4)
    return f
def d_massa_m(r):
    d = d_massa_n(r); return d
def d_spillone(r): d = met(r, .52 + .10 * r.n(.02, 2), .0001, .70, contr=.2, arg=.6); d['r'] = np.maximum(d['r'], .40); return d
CAP = {'eclissario': ('#2B2C36', '#5F6270', '#979BAA', '#D6DAE4'), 'eclissario_f': ('#2D2E39', '#666978', '#A0A4B4', '#DDE0EA'), 'sciamana': ('#120B07', '#2C1B11', '#563823', '#94704C'), 'sciamana_f': ('#150C08', '#34200F', '#66422A', '#A67E55')}[comune.CHI]
_f_viola = semplice('#3F3566', '#2A2348', .070, .6); _f_nera = semplice('#17171B', '#101013', seta=False); _f_cor = semplice('#A9503A', '#7E3526', .070, .5)
MAT.update(volto=d_volto_m, scollo=d_scollo_m, braccio=d_braccio_m, giacca=d_giacca, manica=d_manica, sottomanica=semplice(CORALLO, CORALLO2), obi=d_obi, cordone=d_cordone, bavero=bordo_ric(CORALLO, CORALLO2), collo_corallo=semplice('#E6DCC6', '#C9BB9E'), chiusura=bordo_ric(VIOLA2, '#1D1836'), colletto=d_colletto, gorgiera=d_gorgiera,
    fodera_viola=_f_viola, fodera_nera=_f_nera, fodera_corallo=_f_cor, fodera=_f_nera if ECL else _f_cor, argento=d_argento, falena=d_falena, corolla=placca('corolla', .016), campanella=d_campanella, piastra_luna=d_piastra('lune'), piastra_ala=d_piastra('lune' if ECL else 'fiore'),
    falda_corta=telo_(VERDE, VERDE2, .024), falda_lunga=telo_('#2F303A', VERDE2, .028, ricama('falena', [(.46, .50, .105, .15)])), falda_coda=telo_('#26272E', '#191A1F', .026), falda_mantello=telo_('#24252C', '#17181D', .034, ricama('falena', [(.42, .52, .20, .0)]) if ECL else None, .085, .8),
    falda_sotto=telo_(CORALLO, CORALLO2, .040, passo=.060, fascia_=AVORIO), falda_seta=telo_(AVORIO, AVORIO2, .050, ricama('gru', [(.22, .62, .17, -.25), (.52, .50, .13, .30), (.80, .66, .15, -.1)], '#C4825E'), .075, .42), falda_gru=telo_(AVORIO, AVORIO2, .026, ricama('gru', [(.5, .46, .150, .0)], CORALLO), .09, .4), falda_petalo=telo_(CORALLO, CORALLO2, .020, fascia_='#8F3C2B'), falda_velo=telo_('#DDA98C', '#C98D70', .018, None, .05, .6, segno=False), falda_velo2=semplice('#C98D70', '#B27759', .05, .5),
    capofascia=d_nastro_m(VIOLA, VIOLA2), nastro=d_nastro_m(CORALLO, CORALLO2), nastro_oro=d_nastro_m('#D9C6A2', '#B99B66'), calzoni=d_calzoni_m, fasce=d_fasce_m, stivale=d_stivale_m, piastra_cuoio=d_rinforzo_m, cuoio_n=d_cinghia_m, bracciale=d_bracciale_m, fodero=d_fodero_m, massa=d_massa_m, spillone=d_spillone)
PEZZI.clear()
_mano0 = MAT['mano']
if not ECL: MAT['mano'] = lambda r: pelle(r)      # mani nude
LUCIDI = ('tomaia', 'fodero', 'bracciale', 'gambale')
