"""Pittura della Guerriera: stoffe, cuoio e metallo sono quelli del Guerriero; volto, scollo e braccia sono suoi."""
import comune
comune.eredita('pittura.py', globals(),
    ("z = z + interp(z, [1.600, 1.625, 1.642, 1.676, 1.685, 1.700, 1.715], [0, 0, .003, .003, -.0015, -.0015, 0]); ", ""),      # le sue misure sono già nel foglio (volto.allarga)
    # sopracciglia più sottili e ad arco, che partono basse: lo sguardo resta deciso
    ("asse = cu([(.0129, 1.7535), (.0245, 1.7580), (.0390, 1.7640), (.0505, 1.7680), (.0615, 1.7676)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0009, .0029, .0041, .0025, .0003])",
     "asse = cu([(.0142, 1.7570), (.0245, 1.7612), (.0380, 1.7668), (.0500, 1.7700), (.0610, 1.7680)], 80); sp = np.interp(np.linspace(0, 1, 80), [0, .10, .34, .68, 1], [.0007, .0020, .0026, .0017, .0002])"),
    ("for _ in range(560)", "for _ in range(430)"), ("L = rs.uniform(.0045, .0085)", "L = rs.uniform(.0036, .0064)"),
    ("ci.affusola([P(x, z) for x, z in cu([(-.0590, 1.7360), (-.0592, 1.7280), (-.0588, 1.7205)], 20)], .0007, .0004)", "[f.affusola([P(s * x, z) for x, z in cu([(.0575, 1.7492), (.0612, 1.7497), (.0645, 1.7510)], 12)], .0028, .0003) for s in (-1, 1)]"),      # niente cicatrice; le ciglia finiscono in fuori, appena in su
    ("(.0060, 1.7490), (.0070, 1.7560), (.0055, 1.7620)], 12)], .0010, .0003)", "(.0060, 1.7530), (.0068, 1.7560), (.0060, 1.7590)], 12)], .0004, .0001)"), ("(.021, 1.7345), (.031, 1.7310), (.042, 1.7325)], 12)], .0008, .0002)", "(.021, 1.7345), (.031, 1.7315), (.042, 1.7325)], 12)], .0003, .0001)"),
    # ombre più morbide: orbita, guancia, naso, mento senza barba
    ("O(.56, av * (.80", "O(.40, av * (.80"), ("O(.42, av * .55 * G(.0600", "O(.26, av * .55 * G(.0600"), ("O(.10, av * .95 * seg(.066", "O(.075, av * .95 * seg(.066"),
    ("O(.05, av * (.5 + .8 * (r.n(.0016, 2) - .5)) * liscio(1.680, 1.655, z) * liscio(1.605, 1.620, z)); ", ""), ("O(.14, av * .50 * seg(.0185", "O(.06, av * .50 * seg(.0185"), ("O(.36, av * (.45", "O(.24, av * (.45"), ("O(.16, av * .8 * np.exp(-((ax - .0095)", "O(.09, av * .8 * np.exp(-((ax - .0095)"), ("S(.30, av * (.9 * G(0, .0028", "S(.17, av * (.9 * G(0, .0034"),
    # labbra piene, colore vivo ma naturale
    ("[.0056, .0080, .0064, .0034, .0005]", "[.0060, .0084, .0070, .0040, .0006]"), ("lc = np.where(sopra[..., None], hx('#7A4A39'), hx('#7F4F40'))", "lc = np.where(sopra[..., None], hx('#793E37'), hx('#7E463E'))"),
    ("(1 + .24 * f * np.exp(-((zc - z - hl * .42)", "(1 + .08 * f * np.exp(-((zc - z - hl * .42)"), ("d['r'] = d['r'] - .12 * lab", "d['r'] = d['r'] + .10 * lab"),      # labbra opache: sotto il sole non devono sembrare lucide
    ("return vene(d, r, braccia.vene(T, A))", "d['c'] = d['c'] * mix(np.ones(3), np.array([1.03, .97, .94]), liscio(.55, .05, T) * .5); return d"), ("np.array([.86, .76, .70]), sfoca(cav, .003 * r.ppm) * .8)", "np.array([.90, .82, .77]), sfoca(cav, .005 * r.ppm) * .6)"),
    ("r.pieno('#7A5236')", "r.pieno('#8A6038')"), ("BIANCO = .0092", "BIANCO = .0104"), ("ri = .0058 / rr", "ri = .0060 / rr"))
_scollo = d_scollo
def d_scollo(r):
    """Sotto il gilet ha una fascia di lino incrociata: il petto è coperto fino a due dita sotto le clavicole."""
    d = _scollo(r); x, y, z = r.P[..., 0], r.P[..., 1], r.P[..., 2]; f = np.zeros_like(x)
    for s in (-1, 1):      # il lembo destro sotto, il sinistro sopra
        e = 1.488 + .34 * s * x - z; m = liscio(-.0005, .0005, e) * liscio(.02, -.02, y) * liscio(.17, .15, np.abs(x)); k = tela(r, '#3A322D', col2='#2A2421', usura=.5); orl = np.clip(1.5 - np.abs(e - .0050) / .0030, 0, 1); k['c'] = mix(k['c'], hx('#6A2A22'), orl * .9); k['h'] = k['h'] + .0016 + orl * .0009 + .0009 * np.sin(e * 2 * math.pi / .021 + 1.5 * r.n(.03, 2)) * liscio(.008, .02, e)
        d['c'] = d['c'] * (1 - .55 * np.clip(1 + e / .006, 0, 1) * (e < 0))[..., None]; d = su(d, k, m); f = np.maximum(f, m)
    return d
def d_labbra(r): z = np.zeros((r.h, r.w)); return dict(c=r.pieno('#3A1712'), h=z, r=z + .8, m=z)
def d_cordone(r):
    """Cordone rosso dei capelli: due capi ritorti, polvere nei solchi."""
    s = .5 + .5 * np.sin((r.U * .9 + r.V) * 2 * math.pi / .0052); c = mix(r.pieno('#3A100C'), r.pieno('#96352A'), s ** .7) * (.85 + .3 * r.n(.004, 2)[..., None]); return dict(c=c, h=s * .0012, r=np.full((r.h, r.w), .82), m=np.zeros((r.h, r.w)))
MAT.update(cordone=d_cordone, scollo=d_scollo, labbra=d_labbra)
