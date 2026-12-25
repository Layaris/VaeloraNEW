"""Le teste di capitano, maestro delle Vie, saggio e stalliere."""
import math
import numpy as np
from geo import *
from vesti import pesi_corpo, fissa, ricorda, urto_corpo
from stoffa import Telo
from capelli import *
from capelli import pelle_vicino, crocchia, cuffia
def capitano(c, pz):
    """Capelli brizzolati tirati in un nodo stretto da un cerchio di bronzo, barba corta e curata."""
    T = c.capo = Testa(c); R = (0, .60, 1); l = linea(T, alta=.000, stempia=.016); c.linea_capelli = l; cuffia(T, pz, l, R); o, a = crocchia(T, pz, (0, .58, 1), .025, .044, asse=(0, .7, 1), fascia='bronzo'); spillone(T, pz, (0, .58, 1), (0, .7, 1), 'bronzo', .050); C = Ciocche(T, 21)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0208, T.bocca + .0198, T.bocca + .003, T.bocca + .001, T.bocca + .026, T.ez - .004])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .014, T.mento + .036]), T.or_[1] - .014 - L[:, 1]]); barba(T, pz, 'barba_nera', zb, alto=.0034); barba_ciuffi(T, C, zb, .015, .011, arco=1.12); baffi(T, C, 7, .0275, .0165, .55)
    for k in range(17): x = (k - 8) * .0026 + C.rs.uniform(-.001, .001); q, n = pelle_vicino(T, x, T.mento + .010 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.036 - abs(x) * .7) * C.rs.uniform(.6, 1.1), .0088 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 6, su=.001 + .001 * (k % 3))
    C.chiudi(pz); return T
def maestro_vie(c, pz):
    """Testa rasata: niente capelli, barba bianca corta e piena, sopracciglia chiare."""
    T = c.capo = Testa(c); c.linea_capelli = lambda phi: np.zeros(np.shape(phi)) + 9.; c.raccolta = (0, 0, 1); C = Ciocche(T, 22)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0200, T.bocca + .0190, T.bocca + .000, T.bocca - .004, T.bocca + .014, T.ez - .020]) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .016, T.mento + .034]), T.or_[1] - .022 - L[:, 1]]); barba(T, pz, 'barba_grigia', zb, alto=.0045); barba_ciuffi(T, C, zb, .019, .012, arco=1.12); baffi(T, C, 7, .0285, .0165, .55)
    for k in range(25): x = (k - 12) * .0026 + C.rs.uniform(-.001, .001); q, n = pelle_vicino(T, x, T.mento + .010 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.060 - abs(x) * .95) * C.rs.uniform(.6, 1.1), .0098 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 6, su=.001 + .001 * (k % 3))
    C.chiudi(pz, mat='capelli_grigi'); return T
def chioma_bianca(T, c, pz, L0=.34):
    """Capelli lunghi e bianchi sulla schiena: un telo solo, raccolto, poggia sulla mantellina."""
    urti = [urto_corpo(c, .012)] + [(p.telo.G.reshape(-1, 3), p.telo.facce(), .010) for p in pz if p.nome == 'mantellina'] + [(p.fitta[0], p.fitta[1], .010) for p in pz if p.nome == 'busto']
    for j, (apre, L, z0, su) in enumerate(((1.12, L0, -.030, .010),)):
        nu, nv = 41, 41; ph = np.linspace(math.pi - apre, math.pi + apre, nu); G = np.zeros((nv, nu, 3))
        for i, p in enumerate(ph):
            q0 = V(0, T.cy, T.or_[2] + z0 + .05); d = V(math.sin(p), -math.cos(p), 0); b = q0 + d * (raggio(T.t, q0, d, maxd=.3) + su - .012 + .002 * math.sin(i * 1.7))
            for k, w in enumerate(np.linspace(0, 1, nv)): G[k, i] = b + d * (.05 * math.sin(min(w * 2.2, 1.57)) + .010 * w * math.sin(i * .9 + j)) + V(-b[0] * .62 * math.sin(min(w * 1.7, 1.57)), 0, -L * w)
        G = T.posa(G); t = Telo(G); fe = np.zeros((nv, nu)); fe[:4] = 1
        def fai(): t.simula(fe, urti, passi=45, piega=.8, massa=.3, tira=20); return t.G
        t.G = ricorda(('chioma', j, G, [u[0] for u in urti]), fai); t.liscia(2); p = t.pezzo(f'chioma{j}', 'chioma_grigia', 4, 4, alfa=True, doppia=True, angolo=180, dens=1.0); orienta(p, np.repeat(V(0, 1, .2)[None], len(p.v), 0)); w = pesi_corpo(c, p, ('spine', 'neck', 'head', 'clavicle')).pesi; a_ = np.repeat(np.linspace(0, 1, p.forma[0]), p.forma[1]); h = 1 - liscio(.12, .6, a_); p.pesi = {k: x * (1 - h) for k, x in w.items()}; p.pesi['head'] = p.pesi.get('head', 0) + h; pz.append(p)
def tocco(T, pz):
    """Il copricapo del saggio: fascia alta ricamata, corpo morbido a quattro spicchi che si allarga e ricade un poco indietro."""
    ph = np.linspace(-math.pi, math.pi, 41); pr = [(.036, .003), (.038, .0085), (.064, .0095), (.071, .0100), (.073, .012), (.088, .014), (.104, .016), (.116, .013), (.122, .000), (.120, -.034)]; G = np.zeros((len(pr) + 1, 41, 3)); o = V(0, T.cy, 0)
    for i, p in enumerate(ph):
        d = V(math.sin(p), -math.cos(p), 0); r1 = max(raggio(T.t, o + V(0, 0, T.ez + .038), d, maxd=.3), .06); r2 = max(raggio(T.t, o + V(0, 0, T.ez + .068), d, maxd=.3), .06); qu = 1 / max(abs(math.cos(p - .785)), abs(math.sin(p - .785)))
        for j, (h, f) in enumerate(pr): su = liscio(.072, .108, h); r = (r1 if h < .05 else r2 * .45 + r1 * .55) + f; r = r * (1 - su * .40 + su * .40 * (qu ** .5) * .90); G[j, i] = o + d * max(r, .004) + V(0, .018 * su, T.ez + h + .010 - .016 * math.cos(p) * (h < .2) * -1 * .6 - su * .010 * math.cos(2 * (p - .785)) * 0)
        G[-1, i] = o + V(0, .020, T.ez + .125)
    p = griglia('berretto', T.posa(G), 'berretto', angolo=60, dens=1.1); orienta(p, p.v - T.posa(T.cen)); pz.append(fissa(p, 'head')); q = G[2, 20]; a = np.linspace(0, 2 * np.pi, 13); g = np.array([[q + V(math.sin(b) * r * .8, -h, math.cos(b) * r) for b in a] for r, h in ((.0165, -.002), (.0165, .003), (.012, .005), (.009, .004), (.006, .0085), (.0, .010))]); p = griglia('fermaglio', T.posa(g), 'bronzo', angolo=50, dens=1.6); orienta(p, np.repeat(T.girare(V(0, -1, 0))[None], len(p.v), 0)); pz.append(fissa(p, 'head'))
def occhiali(T, pz):
    """Occhialini tondi di filo d'oro, un dito più giù degli occhi: due cerchi, il ponte e le stanghette dietro le orecchie."""
    L = []; y = min(T.oc['l'][1], T.oc['r'][1]) - .0235; z = T.ez - .0065; ex = abs(T.ex); r = .0185
    for s in (-1, 1):
        a = np.linspace(0, 2 * np.pi, 21)[:-1]; o = V(s * ex, y, z); L.append(tubo('cerchio', np.stack([o[0] + np.cos(a) * r, o[1] + .0045 * np.abs(np.cos(a)) * (np.cos(a) * s > 0) - .002 * np.sin(a), o[2] + np.sin(a) * r * .94], 1), .00115, 'oro_fine', ns=5, chiuso=True, dens=1.3)); O = T.or_; L.append(tubo('stanghetta', np.array([V(s * (ex + r), y + .0045, z + .003), V(s * (O[0] * .93), (y * .55 + O[1] * .45), z + .006), V(s * (O[0] - .004), O[1] - .012, z + .010), V(s * (O[0] - .006), O[1] + .008, z + .004)]), .0011, 'oro_fine', ns=4, dens=1.))
    w = np.linspace(-1, 1, 7); L.append(tubo('ponte', np.stack([w * (ex - r), y - .0035 * (1 - w ** 2), z + .0045 + .0040 * (1 - w ** 2)], 1), .0012, 'oro_fine', ns=5, dens=1.3)); p = unisci('occhiali', L); v = p.v; q, n = vicino(T.t, v); h = ((v - q) * n).sum(1); v = np.where(((h < .0016) & (v[:, 1] < T.or_[1] - .02))[:, None], q + n * .0016, v); p.v = T.posa(v); pz.append(fissa(p, 'head'))
def saggio(c, pz):
    T = c.capo = Testa(c); R = (0, .95, .20); l = linea(T, alta=.004, stempia=.020); c.linea_capelli = l; cuffia(T, pz, l, R, 'capelli_tirati_grigi'); tocco(T, pz); chioma_bianca(T, c, pz); C = Ciocche(T, 23); occhiali(T, pz)
    zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0212, T.bocca + .0202, T.bocca + .005, T.bocca + .006, T.bocca + .034, T.ez])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .020, T.mento + .030]), T.or_[1] - .012 - L[:, 1]]); barba(T, pz, 'barba_grigia', zb, alto=.006); barba_ciuffi(T, C, zb, .046, .0165, 13, (.08, .30, .52, .76)); U = C.rs.uniform
    for s in (-1, 1):      # baffi lunghi che si aprono sopra la barba
        for k in range(17): w = k / 16; q, n = pelle_vicino(T, s * (.003 + w * .026), T.bocca + .0176 - w * .0062 - .0022 * (k % 2)); C.metti(q, n, V(s * (.80 + .25 * w), -.24, -.50 - .30 * w), (.046 + .026 * w) * U(.5, 1.1), .0076 * U(.7, 1.05), V(s * .20, .10, -1.2), k % 6, .30, 1.4, 8, su=.0010)
    for fila_, (n_, lar, L_, su) in enumerate(((26, .078, .110, .0004), (24, .070, .160, .0020), (20, .058, .200, .0040), (13, .036, .215, .0060))):      # la barba lunga, a tre strati, piena e appuntita sul petto
        for k in range(n_): x = (k / (n_ - 1) - .5) * lar + U(-.001, .001); q, n = pelle_vicino(T, np.clip(x, -.044, .044), T.mento + .010 + abs(x) * .62 + .0055 * (k % 3)); C.metti(q, n, V(x * 11, -.52, -1), (L_ - abs(x) * 1.7) * U(.78, 1.1), .0165 * U(.75, 1.05), V(-x * 26 + U(-.25, .25), .30, -.25), k % 6, .42, .45, 9, su=su + .0012 * (k % 3), muove=.35)
    for s in (-1, 1):      # sopracciglia folte
        for k in range(9): w = k / 8; q, n = pelle_vicino(T, s * (.0135 + w * .029), T.ez + .0195 + .0045 * math.sin(w * 2.6)); C.metti(q, n, V(s * (.9 + .2 * w), -.25, .20 - .55 * w), .0135 * U(.8, 1.3), .0030 * U(.8, 1.2), V(s * .1, .1, -.7), k % 6, .3, .5, 4, su=.0006, nastro=True)
    C.chiudi(pz, mat='capelli_grigi'); return T
def stalliere(c, pz):
    """Capelli ramati legati bassi, con ciuffi che scappano da tutte le parti, e un filo di paglia tra le labbra."""
    T = c.capo = Testa(c); R = (0, 1, .10); l = linea(T, alta=-.012, stempia=.004); c.linea_capelli = l; cuffia(T, pz, l, R, gonfio=(.0035, .0070)); C = Ciocche(T, 24); U = C.rs.uniform; ciuffi(T, C, l, R, 54, .066, .0066, fuori=.42)
    o, a = crocchia(T, pz, (0, 1, .06), .016, .020, asse=(0, 1, -.35), fascia='fascetta')
    for k in range(18): p = (k / 18) * 2 * math.pi; d = V(math.cos(p) * .55, 1, math.sin(p) * .45 - .25); C.metti(o + a * .014 + V(math.cos(p) * .010, 0, math.sin(p) * .010), norm(d), d, .105 * U(.7, 1.15), .0130 * U(.8, 1.15), V(-math.cos(p) * .5, .1, -1.6), k % 6, .35, .9, 8, su=.001)      # la coda corta
    vo = norm(V(-.10, .55, .83))      # la rosa in cima alla nuca: da lì le ciocche scendono in avanti e di lato, spettinate, e la testa non sembra più un casco
    for k in range(64):
        t = .20 + .98 * ((k + U(0, 1)) / 64) ** .75; p = k * 2.399; u_ = norm(np.cross(vo, V(1, 0, 0))); w_ = np.cross(vo, u_); d = norm(vo * math.cos(t) + (u_ * math.cos(p) + w_ * math.sin(p)) * math.sin(t))
        if d[2] < .42 or (d[1] > .75 and d[2] < .6): continue
        q = T.cen + d * T.raggio(d)
        if q[2] < l(math.atan2(d[0], -d[1])) + .022: continue
        g = norm(d * (d @ vo) - vo); C.metti(q, d, norm(g + V(U(-.35, .35), U(-.15, .15), 0)) + d * U(.06, .22), U(.056, .082), .0150 * U(.75, 1.2), g * .3 + V(U(-.5, .5), 0, -1.0) - d * .5, k % 6, .40, .55, 8, su=.0046 + .0014 * (k % 3), punta=.10)
    for k in range(150):      # il ciuffo davanti: peli fini che partono dalla riga e ricadono di lato, corti sulla fronte e più lunghi verso la tempia
        w = (k + U(0, 1)) / 150; f = -.62 + 1.30 * w; s = 1 if f > -.20 else -1; z = l(f) + U(.006, .040); d = V(math.sin(f), -math.cos(f), 0); q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3); C.metti(b, norm(b - T.cen), V(s * U(.6, 1.0), -.10, U(-.25, .15)), U(.044, .078), .0062 * U(.6, 1.2), V(s * .55, .55, -1.5 - .4 * U(0, 1)), k % 6, .35, .5, 7, su=.0030 + .0030 * U(0, 1), punta=.10, nastro=True)
        x = U(-.042, .046); f = math.atan2(x, .085); z = l(f) + U(.010, .040); d = V(math.sin(f), -math.cos(f), 0); q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3); s = 1 if x > -.012 else -1; C.metti(b, norm(b - T.cen), V(s * U(.6, 1.1), -.30, U(.00, .35)), U(.050, .080), .0105 * U(.7, 1.15), V(s * .35, .25, -2.0), k % 6, .35, .6, 8, su=.0036 + .0012 * (k % 3), punta=.08)
    for s in (-1, 1):
        for k, (f, L, w) in enumerate(((1.02, .060, .0060), (1.12, .078, .0070), (1.22, .070, .0060), (1.32, .055, .0050))): z = l(f) + .020; d = V(math.sin(f) * s, -math.cos(f), 0); q = V(0, T.cy, z); b = q + d * raggio(T.t, q, d, maxd=.3); C.metti(b, d, d * .35 + V(0, U(-.2, .3), -1), L, w, V(0, .4, 0) - d * .3, k, .18, .5, 7, su=.003)
    C.chiudi(pz); q = V(-.0125, T.c.capo.naso[1] + .013, T.bocca - .0004); pg = np.array([q + V(.004, .008, 0), q, q + V(-.030, -.030, -.004), q + V(-.066, -.052, -.016), q + V(-.082, -.060, -.026)]); g = [tubo('gambo', T.posa(pg), [.0011, .0012, .0011, .0010, .0008], 'filo_paglia', ns=5, dens=.8)]
    for k in range(5): e = pg[3] * (1 - k / 5) + pg[4] * (k / 5); g.append(tubo('spiga', T.posa(np.array([e, e + V(-.005 + .004 * (k % 2), -.004, .006 - .010 * (k % 2)), e + V(-.014 + .004 * (k % 2), -.010, .008 - .016 * (k % 2))])), [.0008, .0022, .0004], 'filo_paglia', ns=4, dens=.8))
    pz.append(fissa(unisci('filo_paglia', g), 'head')); return T
TESTE = dict(capitano=capitano, maestro_vie=maestro_vie, saggio=saggio, stalliere=stalliere)
