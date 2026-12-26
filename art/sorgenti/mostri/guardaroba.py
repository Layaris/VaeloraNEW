"""Quello che porta solo qualcuno: cappucci, gilet, mantelle, corazze, spallacci, maschere di ferro, e i volti diversi dal primo.
Stesso metodo degli abiti (stoffe simulate, pittura fitta, ombra cotta) ma in una tela loro: il corpo base approvato non cambia di un pixel. Lo chiama banda.py."""
import math, copy
import numpy as np
from mathutils import Vector
import ricetta as R, sartoria as S, sartoria_nuovi as SN, capelli as K, trama as TR, persone as PE
from geo import *
from corpo import Corpo, due
from sartoria import *
from sartoria import G_, U_

# ---------------------------------------------------------------- materiali. Con _tinta: chiari e neutri, li colora la specie
def ferro_grezzo(r, col='#4c4640', b=None):
    """Lastra battuta a freddo: bugne larghe, ruggine negli angoli, filo consumato."""
    d = TR.antico(r, TR.martellato(r, .026), .0024, 'ferro', .50, met=.62, ruv=.50, contr=.40, arg=.35, nero=.6); b = r.bordo() if b is None else b; ru = np.clip(r.n(.03, 4) * 3.2 - 1.75 + .5 * liscio(.016, .0, b), 0, 1); d['c'] = TR.mix(d['c'], TR.hx('#54301c') * (.6 + .8 * r.n(.006, 3))[..., None], ru * .55); d['m'] = d['m'] * (1 - .7 * ru); d['r'] = np.clip(d['r'] + .22 * ru, 0, 1); f = TR.filo(b, .0022, .0020); d['c'] = TR.mix(d['c'], TR.hx('#a39a8c'), f * .55); return d
def ribatte(r, d, pts, ra=.0055):
    f = TR.borchie(r, pts, ra); TR.unisci_(d, TR.antico(r, f, .0034, 'ferro', .60, ruv=.45, arg=.3), np.clip(f * 2, 0, 1)); return d
def materiali(mat, TINTI, spenta):
    TINTI |= {'gua_cappuccio', 'gua_mantella', 'gua_orlo'}
    mat('gua_cenere', lambda r: TR.polvere(TR.panno(r, '#57524d', .8, '#35312e', sbiadito=.30), r, .3, 1.4, .30), 1.1)
    mat('gua_cappuccio', lambda r: TR.polvere(TR.panno(r, '#857d70', .7, '#5a5347', sbiadito=.26), r, .2, 1.4, .18), .95)
    mat('gua_mantella', lambda r: (lambda d, e: {**d, 'c': d['c'] * (1 + .16 * liscio(.030, .004, e))[..., None]})(TR.polvere(TR.panno(r, '#9a9182', .7, '#776d5f', sbiadito=.28), r, .3, 1.3, .22), r.bordo()), .85)      # l'orlo è consumato e un filo più chiaro: prima finiva con una riga nera
    mat('gua_orlo', lambda r: TR.panno(r, '#877c6b', .6, '#665c4e', sbiadito=.2), 1.)
    def lamelle_(r): d = TR.d_lamelle(r); l = d['c'].mean(-1, keepdims=True); d['c'] = d['c'] * np.minimum(1, .34 / np.maximum(l, 1e-3)); d['r'] = np.clip(d['r'] + .10, .52, 1); d['m'] = np.minimum(d['m'], .55); return d      # senza lampi: su una spalla il sole faceva una macchia bianca
    mat('gua_lamelle', lamelle_, R.DENS.get('lamelle', 1.))
    def liscio_(r):      # senza barba: resta appena l'ombra della rasatura
        c = r.ctx; v = c.sch['volto']; z = c.__dict__.pop('zona_barba', None); r.pezzi = [p for p in r.pezzi if p.nome != 'cappello']; c.sch['volto'] = {**v, 'rasata': .22}
        try: return TR.d_volto(r)
        finally: c.sch['volto'] = v; z and setattr(c, 'zona_barba', z)
    def chiaro_(r):      # barba dello stesso castano chiaro e grigio dei capelli
        c = r.ctx; v = c.sch['volto']; m = c.mat_cuffia; r.pezzi = [p for p in r.pezzi if p.nome != 'cappello']; c.sch['volto'] = {**v, 'barba': '#8c8072', 'rasata': .2}; c.mat_cuffia = 'capelli_tirati_grigi'
        try: d = TR.d_volto(r)
        finally: c.sch['volto'] = v; c.mat_cuffia = m
        k = np.clip(TR.sfoca(TR.maschera_base(r, 'lips'), .002 * r.ppm) * 2.2, 0, 1); d['c'] = TR.mix(d['c'], liscio_(r)['c'], k); return d      # l'ombra sotto la barba scura anneriva le labbra
    mat('occhio_chiaro', lambda r: (lambda d: {**d, 'c': np.clip(d['c'] * 1.55 + .015, 0, .9)})(TR.d_occhio(r)), 7.); mat('volto_liscio', liscio_, 1.6); mat('volto_chiaro', chiaro_, 1.6); mat('testa_chiara', chiaro_, .8); mat('capelli_tirati_chiari', lambda r: TR.d_capelli_tirati(r, .55), 1.6); mat('capelli_chiari', lambda r: TR.d_capelli(r, .55), 2.4)
    mat('gua_corda', lambda r: TR.d_corda(r), .8)
    def gilet(r): d = spenta(TR.pelle_conciata(r, '#573d2a'), .74, .92); b = r.bordo(); d = TR.spigolo(d, r, b, .004, k=.55); d = TR.cucitura(d, r, np.abs(b - .012), .0045, .010, '#c0a678'); return d
    mat('gua_gilet', gilet, 1.05)
    mat('gua_vello', lambda r: (lambda d: {**d, 'c': d['c'] * TR.V_a(.98, .90, .78)})(TR.panno(r, '#9c8b72', .4, '#6d5e4a', trama=.004)), 1.)
    def spalla(r):
        d = ferro_grezzo(r); b = r.bordo(); k = liscio(.0165, .0145, b); TR.unisci_(d, spenta(TR.cuoio(r, '#3a271b', .6), .8), k); d['h'] = d['h'] + k * .0012; return ribatte(r, d, [(x, r.H - .008) for x in TR.fila(.012, r.W - .012, .034)] + [(x, .008) for x in TR.fila(.012, r.W - .012, .034)], .0042)
    mat('gua_spalla', spalla, 1.2)
    mat('gua_ferro', lambda r: ferro_grezzo(r), 1.4)
    mat('gua_cinghia', lambda r: TR.cinghia_(r, '#46301f'), .9)
    mat('gua_benda', lambda r: spenta(TR.cuoio(r, '#4c3424', .55, .62), .85), 1.8)
def saldato(p, giri, k, *spinte):
    """Liscia e spinge fuori un guscio senza aprire le cuciture: i punti doppi delle tele si muovono insieme."""
    a, b = salda(np.array(p.v)); f = [q for q in ([b[i] for i in x] for x in p.f) if len(set(q)) > 2]; v = np.array(p.v, float)[a]
    for s in spinte:
        if giri: v = liscia(v, f, giri, k)
        v = s(v)
    p.v = v[np.array(b)]; return p
def pesi_da(p, q, k=6):
    """Chi sta sopra una stoffa si piega come lei: i pesi si copiano da q, se no a braccio giù la stoffa di sotto bucava."""
    from mathutils.kdtree import KDTree
    n = len(q.v); t = KDTree(n); [t.insert(x, i) for i, x in enumerate(q.v)]; t.balance(); V_ = [t.find_n(x, k) for x in p.v]; I = np.array([[h[1] for h in v] for v in V_]); W = 1 / (np.array([[h[2] for h in v] for v in V_]) + .004); W /= W.sum(1, keepdims=True); p.pesi = {o: (np.asarray(w)[I] * W).sum(1) for o, w in q.pesi.items()}; return p
def oltre(c, t, d, largo=.15):
    """Sul petto e sulla schiena si misura dal centro verso fuori: baveri e colletti incrociati restano tutti sotto."""
    def f(v):
        v = np.array(v)
        for i, q in enumerate(v):
            if abs(q[0]) > largo: continue
            o = V(*c.centro(q[2]), q[2]); e = q - o; L = np.linalg.norm(e); r = raggio(t, o, e / L, ultimo=True, maxd=.34)
            if r and L < r + d: v[i] = o + e / L * (r + d)
        return v
    return f
def nuovi(pz, n0, nodo, dopo=None, **k):
    """Mette nel nodo dell'accessorio tutti i pezzi nati da n0 in poi."""
    for p in pz[n0:]: p.nodo = nodo; [setattr(p, a, b) for a, b in k.items()]
    return pz[n0:]
def busto_(pz): return [p for p in pz if p.nome == 'busto'][0]
SOPRA = ('busto', 'bavero', 'colletto', 'fascia', 'cintura', 'gonna', 'camicia', 'nuca', 'dorso', 'cinghia_a', 'falda')
def sotto_(pz, *altri): return bvh_pezzi(*[p for p in pz if getattr(p, 'nodo', None) is None and p.nome.startswith(SOPRA)], *altri)

# ---------------------------------------------------------------- stoffe
def mantella_(c, pz, b, mat_, orlo, giu, largo=0., apre=.24, spazio=.013):
    """Giro di spalle che cade: sta appoggiato alle braccia, si chiude quasi del tutto davanti e fa due pieghe larghe per parte. I pesi vengono dalla stoffa (o dalla pelle) che copre, così non la bucano."""
    N = c.ossa['neck_01'][1]; ma = [p for p in pz if p.nome.startswith(('manica', 'rimbocco'))]; nu, nv = 97, 41; th = np.linspace(apre, 2 * np.pi - apre, nu); W = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); t = bvh_pezzi(b, *ma, *[p for p in pz if p.nome.startswith('bavero')])
    for j, w in enumerate(W):
        for i, a in enumerate(th): lar = abs(math.sin(a)); R_ = .098 + (.105 + (.078 + largo) * lar ** 1.2) * math.sin(min(w * 1.35, 1.) * np.pi / 2); z = N[2] + .012 - giu * w ** 1.35 * (1 - .10 * lar) + (.012 if math.cos(a) < 0 else -.012) * (1 - w); G[j, i] = (N[0] + math.sin(a) * R_, N[1] + .008 - math.cos(a) * (R_ * (.80 if math.cos(a) > 0 else .86)), z)
    def fuori(G, d): Q = G.reshape(-1, 3); C, n = vicino(t, Q); h = ((Q - C) * n).sum(1); return np.where((h < d)[:, None], C + n * d, Q).reshape(G.shape)
    if c.nome == 'gobbo':      # sopra la gobba si misura da dentro verso fuori: il dosso resta tutto sotto la stoffa
        for j in range(3, nv):
            for i, a in enumerate(th):
                if math.cos(a) > -.05: continue
                o = V(N[0], N[1], G[j, i, 2]); e = G[j, i] - o; L = np.linalg.norm(e); k = raggio(t, o, e / L, ultimo=True, maxd=.36)
                if k and k + spazio > L: G[j, i] = o + e / L * (k + spazio)
        for _ in range(3): G[2:-1, 1:-1] = np.where((np.linalg.norm(G[2:-1, 1:-1, :2] - N[:2], axis=-1) < np.linalg.norm((G[1:-2, 1:-1] + G[3:, 1:-1] + G[2:-1, :-2] + G[2:-1, 2:])[..., :2] / 4 - N[:2], axis=-1))[..., None], (G[1:-2, 1:-1] + G[3:, 1:-1] + G[2:-1, :-2] + G[2:-1, 2:]) / 4, G[2:-1, 1:-1])
    G = fuori(G, spazio)
    for _ in range(4): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    te = Telo(G); fe = np.zeros((nv, nu)); fe[:4] = 1; ur = [urto_corpo(c, .009), U_(b, .008)] + [U_(p, .008) for p in ma]
    def fai(): te.simula(fe, ur, passi=60, piega=.8, massa=.55, tira=20); return te.G
    te.G = ricorda(('mantella_', G, [u[0] for u in ur]), fai); te.liscia(3); g = te.G; q = np.cross(np.gradient(g, axis=1), np.gradient(g, axis=0)); q = norm(q); q = q * np.sign((q * (g - V(N[0], N[1], N[2] - .25))).sum(-1).mean()); w = liscio(.12, .75, np.linspace(0, 1, nv))[:, None]; x = np.minimum(th, 2 * np.pi - th)
    f = sum(a * (np.exp(-((x - o) / l) ** 2) - .55 * np.exp(-((x - o - 1.5 * l) / l) ** 2)) for o, l, a in ((.62, .13, .017), (2.45, .16, .021)))[None]; te.G = fuori(g + q * (f * w)[..., None], spazio * .8); te.liscia(1); p = te.pezzo('mantellina', mat_, 3, 4, doppia=True, angolo=180); p.telo = te; orienta(p, p.v - V(N[0], N[1], N[2] - .25)); rimbocca(p, .012); pesi_da(p, b, 14); pesi_lisci(p, 5); pz.append(p)
    P = np.array(te.G[1]); tc = bvh_pezzi(p); q = nastro('collare', P[2:-2], .030, tc, orlo, alto=.007, nu=4, bombato=.003, dens=1.); pz.append(pesi_corpo(c, q, ('spine', 'neck', 'clavicle'))); q = (P[0] + P[-1]) / 2 + V(0, -.012, -.006); n = norm(V(0, -1, .25)); a = P[0], P[-1]
    pz.append(pesi_corpo(c, tubo('laccio_mantellina', np.array([a[0], q, a[1]]), .0050, 'gua_corda', ns=6, dens=1.), ('spine', 'neck'))); pz.append(pesi_corpo(c, SN.tornito('fermaglio_mantellina', q, n, [(-.004, .010), (0, .021), (.005, .021), (.009, .014), (.013, .010), (.016, .001)], 'gua_corda', 12, dens=1.6), ('spine', 'neck')))
def pesi_lisci(p, giri):
    a = np.array([(q[i], q[(i + 1) % len(q)]) for q in p.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]]); g = np.maximum(np.bincount(a[:, 0], minlength=len(p.v)), 1)
    for n, w in p.pesi.items():
        for _ in range(giri): w = .5 * w + .5 * np.bincount(a[:, 0], w[a[:, 1]], len(p.v)) / g
        p.pesi[n] = w
    t = sum(p.pesi.values()); p.pesi = {n: w / t for n, w in p.pesi.items()}
def giro_spalle(c, pz, b, nodo, mat_, giu, orlo='gua_orlo', largo=0., chiusa='gua_corda', quanti=900, apre=.24):
    """La mantellina dei paesani, con stoffe da strada: la chiude uno spago annodato, non un fermaglio."""
    n0 = len(pz); mantella_(c, pz, b, mat_, orlo, giu, largo, apre); v = pz[n0:]
    for p in v:
        p.nodo = nodo
        if p.nome == 'laccio_mantellina': p.mat = chiusa
        if p.nome == 'mantellina': p.quanti = quanti
        if p.nome == 'collare': p.quanti = 330
        if p.nome == 'fermaglio_mantellina': p.mat = chiusa; p.quanti = 90; q = p.v.mean(0); p.v = q + (p.v - q) * .55
    return v
def sciarpa_cenere(c, pz, nodo='acc_sciarpa_cenere'):
    """Due giri molli di stoffa grigio cenere attorno al collo, e i capi strappati e bruciacchiati sul petto."""
    n0 = len(pz); N = c.ossa['neck_01'][1]; t = sotto_(pz, *[p for p in pz if p.nome == 'corazza']); th = np.linspace(0, 2 * np.pi, 33)[:-1]
    for g, (dz, off, r) in enumerate(((.012, .016, .023), (.040, .013, .019))):
        P = []
        for a in th: d = V(math.sin(a), -math.cos(a), 0); z = N[2] + dz - .050 * ((1 + math.cos(a)) / 2) ** 1.3 + .007 * math.sin(a * 3 + g * 2); P.append(V(0, N[1], z) + d * (min(raggio(t, (0, N[1], z), d, ultimo=True, maxd=.2) or .085, .125) + off))
        P = np.array(P)
        for _ in range(3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
        q = tubo(f'sciarpa{g}', P, r * (1 + .20 * np.sin(th * 5 + g) + .10 * np.sin(th * 11)), 'gua_cenere', ns=10, chiuso=True, dens=1.); C_ = P[np.argmin(np.linalg.norm(q.v[:, None] - P[None], axis=2), 1)]; e = q.v - C_; an = np.arctan2(e[:, 2], np.linalg.norm(e[:, :2], axis=1)); q.v = C_ + e * (1 + .13 * np.sin(an * 5 + g))[:, None] * V(.86, .86, 1.05); q.quanti = 310; pz.append(pesi_corpo(c, q, ('spine', 'neck', 'clavicle')))
    for s, L, w in ((-1, .30, .060), (1, .19, .052)):
        G = np.zeros((13, 7, 3)); rs = np.random.RandomState(3 + s)
        for j, v in enumerate(np.linspace(0, 1, 13)):
            for i, u in enumerate(np.linspace(-1, 1, 7)): x = s * (.022 + .050 * v) + u * w * (.42 + .32 * v); z = N[2] - .035 - L * v * (1 - (.16 * rs.rand() if j == 12 else 0)); h = t.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0)), .8); G[j, i] = V(x, (h[0][1] if h[0] is not None else -.12) - .012 - .007 * (1 + math.sin(u * 4 + v * 3)) - .010 * (1 - v), z)
        G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; p = griglia(f'capo_sciarpa{s}', G, 'gua_cenere', doppia=True, angolo=180, dens=1.); orienta(p, np.repeat(V(0, -1, 0)[None], len(p.v), 0)); p.quanti = 100; pz.append(pesi_corpo(c, p, ('spine',)))
    return nuovi(pz, n0, nodo)
def sottogola(c, pz, T, b, nodo, mat_):
    """La stoffa del cappuccio continua dentro la mantellina: dietro il collo non si vedono più né pelle né colletto bianco."""
    N = c.ossa['neck_01'][1]; t = bvh_pezzi(b, Pezzo('t', T.posa(c.v0), [q for q, k in zip(c.f, S.facce_testa(c)) if k], c.v0[:, :2], ''), *[p for p in pz if p.nome.startswith(('colletto', 'camicia', 'nuca', 'gilet'))]); th = np.linspace(1.05, 2 * np.pi - 1.05, 25); zs = np.linspace(-.035, .075, 7); R_ = np.array([[min(raggio(t, (N[0], N[1], N[2] + z), (math.sin(a), -math.cos(a), 0), ultimo=True, maxd=.14) or .07, .115) for a in th] for z in zs])
    for _ in range(3): R_[1:-1] = np.maximum(R_[1:-1], (R_[:-2] + R_[2:]) / 2); R_[:, 1:-1] = np.maximum(R_[:, 1:-1], (R_[:, :-2] + R_[:, 2:]) / 2)
    G = np.array([[V(N[0] + math.sin(a) * (r + .007), N[1] - math.cos(a) * (r + .007), N[2] + z) for a, r in zip(th, l)] for z, l in zip(zs, R_)]); t2 = bvh_pezzi(b, *[p for p in pz if p.nome == 'gilet']); falda = []
    tm = bvh_pezzi(*[p for p in pz if p.nome == 'mantellina']); zb = N[2] - .035
    for dr in (.066, .044, .022):      # e si allarga sulle spalle, appena sotto la mantellina: fra i due bordi spuntava una striscia dello smanicato
        riga_ = []
        for a, r in zip(th, R_[0]):
            for k in np.linspace(1, .12, 12):      # dove la spalla finisce la falda si accorcia, non resta sospesa
                x, y = N[0] + math.sin(a) * (r + dr * k), N[1] - math.cos(a) * (r + dr * k); h, m = [raggio(q, (x, y, N[2] + .14), (0, 0, -1), maxd=.34) for q in (t2, tm)]; zc = N[2] + .14 - h if h else None; zm = N[2] + .14 - m if m else None
                if zc is not None and zc > zb - .045: break
            z = zc + .015 if zc is not None else zb; z = min(z, zm - .009) if zm is not None else z; riga_.append(V(x, y, min(z, zb + .065)))
        falda.append(riga_)
    for i, q in enumerate(G[0]): h = raggio(t2, (q[0], q[1], N[2] + .14), (0, 0, -1), maxd=.34); su = min(max(0., N[2] + .14 - h + .008 - q[2]), .045) if h else 0.; G[0, i, 2] += su; G[1, i, 2] = max(G[1, i, 2], G[0, i, 2] + .006); G[2, i, 2] = max(G[2, i, 2], G[1, i, 2] + .006)
    G = np.concatenate([np.array(falda), G]); p = griglia('sottogola', G, mat_, doppia=True, angolo=180, dens=.8); orienta(p, p.v - V(N[0], N[1], 0) - p.v * V(0, 0, 1)); p.nodo = nodo; p.quanti = 260; pz.append(pesi_corpo(c, p, ('spine', 'neck', 'head'))); return p
def cappuccio(c, pz, T, b, nodo='acc_cappuccio', giu=.225, mat_='gua_cappuccio', quanti=(1150, 700), punta=.028, fuori_=.016, fronte=5, largo=0., apre=.24):
    """Cappuccio vero: archi di stoffa che girano dalla fronte alla nuca e scendono dentro un giro di spalle."""
    giro_spalle(c, pz, b, nodo, mat_, giu, largo=largo, quanti=quanti[1], apre=apre); sottogola(c, pz, T, b, nodo, mat_); caro = bvh_pezzi(Pezzo('t', c.v0, [q for q, k in zip(c.f, S.facce_testa(c)) if k], c.v0[:, :2], ''), *[Pezzo(p.nome, T.riposo(p.v), p.f, p.uv, '') for p in pz if p.nome == 'cuffia' or p.nome.startswith('ciocche')])
    nu, nv = 49, 33; u = np.linspace(0, math.pi, nu); w = np.linspace(0, 1, nv); an = np.radians(np.interp(w, [0, .30, .62, 1], [fronte, -22, -65, -112])); Hy = np.interp(w, [0, 1], [T.or_[1] - .034, T.or_[1] + .030]); Hz = np.interp(w, [0, .5, 1], [T.mento - .034, T.mento - .046, T.mento - (.150 if c.nome == 'gobbo' else .105)]); Q = np.zeros((nv, nu)); D = np.zeros((nv, nu, 3)); cen = V(0, T.cy + .004, T.ez - .010); G = np.zeros((nv, nu, 3))
    for j in range(nv):
        for i, a in enumerate(u):
            d = V(math.cos(a), -math.sin(an[j]) * math.sin(a), math.cos(an[j]) * math.sin(a)); o = V(0, Hy[j], Hz[j]); Q[j, i] = max(raggio(caro, o, d, ultimo=True, maxd=.40) or .062, .062); D[j, i] = d; G[j, i] = o
    for _ in range(3): Q[1:-1, 1:-1] = np.maximum(Q[1:-1, 1:-1], (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4)
    for _ in range(5): Q[:, 1:-1] = (Q[:, :-2] + 2 * Q[:, 1:-1] + Q[:, 2:]) / 4; Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    U_n, W_ = np.meshgrid(np.sin(u), w); lato = 1 - U_n; Q = Q + fuori_ + (.040 if c.nome == 'gobbo' else .020) * liscio(.72, 1, W_) + .012 * U_n * liscio(0, .25, W_) + .016 * U_n ** 2 * liscio(.34, 0, W_) + punta * U_n ** 3 * np.exp(-((W_ - .52) / .22) ** 2)
    Q = Q + (.0065 * np.sin(W_ * 21 + 1.2 * np.cos(np.meshgrid(u, w)[0] * 2)) * lato ** .7 + .0035 * np.sin(W_ * 37 + 4 * U_n)) * liscio(.04, .22, W_)      # le pieghe nascono sotto l'orecchio e si aprono a ventaglio
    G = G + D * Q[..., None]; G[0] += V(0, -.006, 0) * U_n[0][:, None]
    te = Telo(np.array([T.posa(g) for g in G])); fe = np.zeros((nv, nu)); fe[:2] = 1; fe[:, :3] = fe[:, -3:] = 1; fe[-2:] = 1; ur = [(T.posa(c.v0), [q for q, k in zip(c.f, S.facce_testa(c)) if k], .010)]
    def fai(): te.simula(fe, ur, passi=26, piega=1.6, massa=.30, tira=22, agio=.03); return te.G
    te.G = ricorda(('cappuccio', G, [x[0] for x in ur]), fai); te.liscia(1); g = te.G; orlo = np.stack([g[2] + norm(T.posa(T.cen) - g[2]) * .010, g[0] + norm(T.posa(T.cen) - g[0]) * .0065 + (g[2] - g[0]) * .1]); te.G = np.concatenate([orlo, g])[:33 + 2]; te.nv = len(te.G); te.R = np.concatenate([te.R[:1] - V(0, .03, 0), te.R[:1] - V(0, .015, 0), te.R])
    p = te.pezzo('cappuccio', mat_, 2, 2, doppia=True, angolo=180); p.nodo = nodo; p.quanti = quanti[0]; orienta(p, p.v - T.posa(T.cen)); N = c.ossa['neck_01'][1]; k = liscio(N[2] + .015, N[2] + .085, p.v[:, 2]); s_ = .3 + .7 * liscio(N[2] + .020, N[2] - .030, p.v[:, 2]); mescola(p, {'head': k, 'neck_01': (1 - k) * (1 - s_), 'spine_03': (1 - k) * s_}); pz.append(p); return p
def gilet(c, pz, b, zv, nodo='acc_gilet'):
    """Smanicato di pelle foderato di lana, aperto davanti, con due lacci."""
    n0 = len(pz); g = busto_stoffa(c, 'gilet', 'gua_gilet', zv + .040, zv - .10, .108, off=.031, agio=.0, maniche=-.22, passi=0, div=1, lisci=16, colma=60, apre=.088); t = sotto_(pz); fg = lambda v: SN.fuori_guscio(t, v, .013); ol = oltre(c, t, .014, .12); saldato(g, 1, .5, fg, lambda v: ol(fg(v)), lambda v: ol(fg(v)))
    zn = c.ossa['neck_01'][1][2]; C_, n_ = vicino(t, g.v); k_ = liscio(zn - .085, zn - .045, g.v[:, 2]) * liscio(.150, .115, np.abs(g.v[:, 0])); g.v = g.v + (C_ + n_ * .0035 - g.v) * k_[:, None]      # vicino al collo sta aderente: sotto la mantellina del cappuccio si vedeva una striscia di pelle
    doppio(g, .006); pesi_da(g, b); g.nodo = nodo; g.quanti = 780; pz.append(g); tg = bvh_pezzi(g)
    B = [x for x in bordi(Pezzo('b', g.v[:len(g.v) // 2], g.f[:g.nf], g.uv[:len(g.v) // 2], '')) if len(x) > 12]
    for i, x in enumerate(B[:3]):      # la fodera di lana spunta dal bordo
        x = np.array(x); n = max(16, int(np.linalg.norm(np.diff(x, axis=0), axis=1).sum() / .022)); P = curva(x, n, True)[:-1]
        for _ in range(3): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
        r = .0072 * (1 + .28 * np.random.RandomState(i).uniform(-1, 1, len(P))); q = tubo(f'vello{i}', P, r, 'gua_vello', ns=5, chiuso=True, dens=1.); q.quanti = 170 if i == 0 else 90; pesi_da(q, b); pz.append(q)
    for z in (zv + .13, zv + .20):
        P = []
        for s in (-1, 1): o = V(*c.centro(z), z); d = norm(V(s * .098, -.11, 0)); P.append(o + d * ((raggio(tg, o, d, ultimo=True, maxd=.3) or .16) + .002))
        P = [P[0], (P[0] * .5 + P[1] * .5) + V(0, -.010, -.012), P[1]]; C = curva(np.array(P), 9); q = tubo(f'laccio_g{z:.2f}', C, .0036, 'gua_corda', ns=5, dens=.8); pz.append(pesi_corpo(c, q, ('spine',)))
    nuovi(pz, n0, nodo)
    for p in pz[n0:]:      # sotto il cappuccio l'orlo di lana non ci sta: spuntava fra le pieghe
        if p.nome.startswith('vello'): p.nodo = 'acc_gilet_orlo'
def corazza(c, pz, zv, nodo='acc_corazza', mat_='gua_lamelle', off=.031, su=.10, spess=.007, quanti=880):
    """Petto e schiena di lamelle di ferro ricucite, con la cinta di cuoio in fondo."""
    n0 = len(pz); z = quote(c); k = busto_stoffa(c, 'corazza', mat_, zv + .085, z['collo'] - su, .125, off=off, agio=0, maniche=-.6, passi=0, div=0, lisci=16, dens=1.15); t = sotto_(pz); ol = oltre(c, t, .012); saldato(k, 1, .5, lambda v: ol(SN.fuori_guscio(t, v, .009)), ol, ol); doppio(k, spess); k.fitta = (k.v, k.f, k.uv); k.quanti = quanti; pz.append(pesi_da(k, [p for p in pz if p.nome in ('busto', 'dorso')][0])); s = cinta(c, bvh_pezzi(k, *[p for p in pz if p.nome in ('busto', 'dorso')][:0]), 'bordo_corazza', 'gua_cinghia', zv + .108, .040, nu=4, alto=.006); s.quanti = 200; pz.append(pesi_corpo(c, s, ('pelvis', 'spine')))
    return nuovi(pz, n0, nodo)
def spallacci(c, pz, nodo='acc_spallacci', strati=((.50, .82, .014, .030), (.24, .58, .024, .044), (-.10, .34, .030, .058)), apre=1.45, punta=.06, su=None):
    n0 = len(pz)
    for k in 'lr':
        t = su or bvh_pezzi(c_pezzo(c), *[p for p in pz if p.nome == 'busto'])
        for i, (t0, t1, o0, o1) in enumerate(strati): p = lamina(c, k, f'spallaccio{i}_{k}', 'gua_spalla', t0, t1, -apre, apre, t, o0, o1, punta=punta); p.quanti = 120; pz.append(p)
    return nuovi(pz, n0, nodo)
def c_pezzo(c): return Pezzo('corpo', c.v, c.f, c.v[:, :2], '')
def benda_occhio(c, pz, T, lato=1, nodo='acc_benda'):
    """Una benda di cuoio su un occhio, con la cinghietta che gira di sbieco."""
    ca = bvh_pezzi(Pezzo('t', c.v0, [q for q, k in zip(c.f, S.facce_testa(c)) if k], c.v0[:, :2], ''), *[Pezzo(p.nome, T.riposo(p.v), p.f, p.uv, '') for p in pz if p.nome == 'cuffia']); n0 = len(pz); ph = np.linspace(-math.pi, math.pi, 41)[:-1]; a0 = math.atan2(T.oc['l'][0] * lato, -(T.ey - T.cy)); P = []
    for p in ph: d = V(math.sin(p), -math.cos(p), 0); q = V(0, T.cy, T.ez + .013 + .066 * liscio(.05, 1.15, abs((p - a0 + math.pi) % (2 * math.pi) - math.pi))); P.append(q + d * ((raggio(ca, q, d, ultimo=True, maxd=.3) or .08) + .0046 + .0050 * liscio(.9, 1.5, abs((p - a0 + math.pi) % (2 * math.pi) - math.pi))))      # sopra i capelli sta più in fuori: spariva fra le ciocche
    P = np.array(P); R_ = np.linalg.norm(P[:, :2] - T.cen[:2], axis=1); R2 = np.maximum.reduce([np.roll(R_, k) for k in (-1, 0, 1)]); R2 = (np.roll(R2, 1) + 2 * R2 + np.roll(R2, -1)) / 4; P[:, :2] = T.cen[:2] + (P[:, :2] - T.cen[:2]) * (np.maximum(R2, R_) / R_)[:, None]; N = norm((P - T.cen) * V(1, 1, 0)); f = nastro('cinghietta', P, .0072, T.t, 'gua_benda', alto=.0070, dentro=.001, nu=3, chiuso=True, normale=N, dens=1.2); f.v = T.posa(f.v); f.quanti = 170; pz.append(fissa(f, 'head')); o = V(T.oc['l'][0] * lato, 0, T.ez + .002); nr, na = 5, 17; G = np.zeros((nr, na, 3))
    for j, r in enumerate(np.linspace(0, 1, nr)):
        for i, a in enumerate(np.linspace(0, 2 * math.pi, na)):
            x, z = o[0] + r * .025 * math.cos(a), o[2] + r * .0215 * math.sin(a) * (1.12 if math.sin(a) < 0 else .92); h = T.t.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0)), 1.); G[j, i] = V(x, h[0][1] if h[0] is not None else T.ey, z)
    y0 = G[-1, :, 1].mean()
    for j, r in enumerate(np.linspace(0, 1, nr)): G[j, :, 1] = G[-1, :, 1] * r + (y0 - .004) * (1 - r) - .0045 - .0035 * (1 - r ** 2)
    p = griglia('pezza_occhio', T.posa(G), 'gua_benda', angolo=70, doppia=True, dens=1.6); orienta(p, np.repeat(V(0, -1, 0)[None], len(p.v), 0)); pz.append(fissa(p, 'head')); return nuovi(pz, n0, nodo, sposta_='acc_volto_d')      # la porta Varro: segue le ossa del suo viso
def cappello(c, pz, T, nodo='acc_cappello'):
    """Cappello di paglia calato sulla fronte, ammaccato, con l'orlo sfrangiato e il laccio sotto il mento."""
    n0 = len(pz); ph = np.linspace(-math.pi, math.pi, 41); o = V(0, T.cy + .010, T.ez + .030); A = norm(V(0, .06, 1)); X = V(1, 0, 0); Y = np.cross(A, X); pr = [(.200, -.020), (.226, -.026), (.222, -.019), (.170, .012), (.122, .046), (.092, .076), (.062, .098), (.030, .114), (.001, .120)]; onda = lambda p: .010 * math.sin(p * 2 + .7) + .006 * math.sin(p * 5 + 2)
    G = np.array([[o + A * (h + onda(p) * (r / .2) ** 2) + (X * math.sin(p) - Y * math.cos(p)) * r * (1 + .018 * math.sin(p * 5 + r * 30)) for p in ph] for r, h in pr]); p = griglia('cappello', T.posa(G), 'paglia', angolo=60, doppia=True, dens=.75); orienta(p, p.v - T.posa(o - A * .2)); p.quanti = 640; pz.append(fissa(p, 'head')); rs = np.random.RandomState(4)
    for i in range(34): a = rs.uniform(-math.pi, math.pi); r = X * math.sin(a) - Y * math.cos(a); b = o + A * (-.022 + onda(a) * 1.2) + r * .222; pz.append(fissa(tubo(f'filo{i}', T.posa(np.array([b, b + r * rs.uniform(.010, .030) + V(0, 0, -rs.uniform(.004, .016)) + np.cross(A, r) * rs.uniform(-.01, .01)])), [.0016, .0006], 'filo_paglia', ns=3, dens=.3), 'head'))
    for s in (-1, 1):
        P = [V(s * T.or_[0] * 1.10, T.or_[1] - .030, T.ez + .030), V(s * T.or_[0] * 1.00, T.or_[1] - .034, T.ez - .030), V(s * .054, T.or_[1] - .042, T.mento + .032), V(s * .022, T.or_[1] - .060, T.mento - .008), V(0, T.or_[1] - .066, T.mento - .012)]; Q = curva(np.array(P), 11); q, n = vicino(T.t, Q); Q = np.where(((Q - q) * n).sum(1, keepdims=True) < .004, q + n * .004, Q); pz.append(fissa(tubo(f'laccio_c{s}', T.posa(Q), .0030, 'gua_orlo', ns=5, dens=.8), 'head'))
    f = tubo('nastro_cappello', T.posa(np.array([o + A * .052 + (X * math.sin(p) - Y * math.cos(p)) * .1185 for p in ph[:-1:2]])), .0065, 'gua_orlo', ns=5, chiuso=True, dens=.8); pz.append(fissa(f, 'head')); return nuovi(pz, n0, nodo)
def maschera_ferro(c, pz, T, nodo='acc_maschera_ferro'):
    """Mezza maschera di ferro battuto: naso a sperone, fessure per il fiato, mento squadrato, due cinghie dietro la testa. Gli occhi restano vivi."""
    n0 = len(pz); nu, nv = 41, 17; ph = np.linspace(-1.42, 1.42, nu); w = np.linspace(0, 1, nv); G = np.zeros((nv, nu, 3)); su = lambda a: np.interp(abs(a), [0, .16, .34, .62, .95, 1.42], [T.naso[2] + .034, T.naso[2] + .026, T.naso[2] + .009, T.naso[2] + .008, T.naso[2] + .016, T.or_[2] - .004]); giu = lambda a: np.interp(abs(a), [0, .35, .8, 1.15, 1.42], [T.mento - .034, T.mento - .030, T.mento - .004, T.mento + .024, T.or_[2] - .044]); Rr = np.zeros((nv, nu)); Z = np.zeros((nv, nu))
    for i, a in enumerate(ph):
        for j, x in enumerate(w): z = su(a) * (1 - x) + giu(a) * x; d = V(math.sin(a), -math.cos(a), 0); Z[j, i] = z; Rr[j, i] = raggio(T.t, V(0, T.cy, z), d, ultimo=True, maxd=.2) or .05
        Rr[:, i] = np.maximum(Rr[:, i], np.maximum.accumulate(Rr[:, i]) - .030 * w)
    for _ in range(5): Rr[1:-1, 1:-1] = np.maximum(Rr[1:-1, 1:-1], (Rr[:-2, 1:-1] + Rr[2:, 1:-1] + Rr[1:-1, :-2] + Rr[1:-1, 2:]) / 4)
    A, W = np.meshgrid(ph, w); Rr = Rr + .0075 + .010 * np.exp(-(A / .13) ** 2) * liscio(.75, .15, W) + .006 * np.exp(-((np.abs(A) - .62) / .20) ** 2) * np.exp(-((W - .12) / .16) ** 2) + .009 * np.exp(-((W - .88) / .16) ** 2) * liscio(.85, .30, np.abs(A)); G = np.stack([np.sin(A) * Rr, T.cy - np.cos(A) * Rr, Z], -1); p = griglia('ferro_viso', T.posa(G), 'gua_ferro', angolo=38, dens=1.5); orienta(p, p.v - T.posa(T.cen))
    via = {j * (nu - 1) + i for j, ii in ((8, (23, 24, 26, 27, 29, 30)), (9, (23, 24, 26, 27, 29, 30)), (10, (23, 24, 26, 27, 29, 30)), (11, (24, 26, 27, 29))) for i in list(ii) + [39 - x for x in ii]}; p.f = [q for k, q in enumerate(p.f) if k not in via]; doppio(p, .0045); p.quanti = 900; pz.append(fissa(p, 'head')); tm = bvh_pezzi(Pezzo('x', T.riposo(p.v), p.f, p.uv, ''))
    for s in (-1, 1):
        for a, x in ((1.16, .20), (1.16, .74), (.92, .10), (.60, .90)): z = su(a) * (1 - x) + giu(a) * x; d = V(math.sin(a) * s, -math.cos(a), 0); q = V(0, T.cy, z) + d * ((raggio(tm, V(0, T.cy, z), d, ultimo=True, maxd=.2) or .08) - .0012); b = SN.sfera('chiodo', T.posa(q), .0046, 'gua_ferro', 6, dens=1.2); pz.append(fissa(b, 'head'))
    ca = bvh_pezzi(Pezzo('t', c.v0, [q for q, k in zip(c.f, S.facce_testa(c)) if k], c.v0[:, :2], ''), *[Pezzo(p.nome, T.riposo(p.v), p.f, p.uv, '') for p in pz if p.nome == 'cuffia'])
    for n, z0, z1, l in (('a', T.or_[2] - .012, T.or_[2] + .046, .017), ('b', T.or_[2] - .040, T.or_[2] - .050, .015)):
        a = np.linspace(1.34, 2 * math.pi - 1.34, 25); P = []
        for q in a: d = V(math.sin(q), -math.cos(q), 0); z = z0 + (z1 - z0) * liscio(0, .20, min(q - 1.34, 2 * math.pi - 1.34 - q)); o = V(0, T.cy, z); P.append(o + d * ((raggio(ca, o, d, ultimo=True, maxd=.2) or .07) + .004))
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; f = nastro('cinghia_m' + n, P, l, T.t, 'gua_cinghia', alto=.006, nu=3, normale=norm((P - T.cen) * V(1, 1, 0)), dens=1.); f.v = T.posa(f.v); f.quanti = 150; pz.append(fissa(f, 'head'))
    return nuovi(pz, n0, nodo)

# ---------------------------------------------------------------- volti: la stessa pittura su ossa diverse
VISI = {'predone': {
  # largo e rotto: naso schiacciato, mandibola piena, arcata pesante
  'acc_volto_b': {'head/head-square': .52, 'head/head-fat-incr': .10, 'forehead/forehead-scale-vert-decr': .20, 'chin/chin-width-incr': .52, 'chin/chin-bones-incr': .62, 'chin/chin-prominent-incr': .16, **due('cheek/*-cheek-bones-incr', .26), **due('cheek/*-cheek-volume-incr', .10), 'nose/nose-width1-incr': .46, 'nose/nose-width2-incr': .60, 'nose/nose-width3-incr': .48, 'nose/nose-scale-vert-decr': .24, 'nose/nose-hump-incr': .55, 'nose/nose-flaring-incr': .30, 'eyebrows/eyebrows-trans-forward': .74, 'eyebrows/eyebrows-trans-down': .60, 'eyebrows/eyebrows-angle-down': .22, 'mouth/mouth-scale-horiz-incr': .34, **due('eyes/*-eye-height2-incr', .10), **due('eyes/*-eye-corner2-up', .10), 'neck/neck-scale-horiz-incr': .30},
  # magro e scavato: viso lungo, naso a becco, mento a punta
  'acc_volto_c': {'head/head-rectangular': .30, 'head/head-invertedtriangular': .34, 'head/head-scale-horiz-decr': .30, 'head/head-fat-decr': .70, 'head/head-age-incr': .34, 'forehead/forehead-temple-decr': .40, 'chin/chin-width-decr': .22, 'chin/chin-height-incr': .20, 'chin/chin-prominent-incr': .34, **due('cheek/*-cheek-bones-incr', .72), **due('cheek/*-cheek-volume-decr', .85), 'nose/nose-scale-vert-incr': .34, 'nose/nose-scale-depth-incr': .46, 'nose/nose-hump-incr': .62, 'nose/nose-point-down': .30, 'eyebrows/eyebrows-trans-down': .30, 'eyebrows/eyebrows-trans-forward': .40, 'eyebrows/eyebrows-angle-down': .60, 'mouth/mouth-angles-down': .22, 'mouth/mouth-scale-horiz-decr': .12, **due('eyes/*-eye-height2-incr', .06), **due('eyes/*-eye-corner2-up', .10), 'neck/neck-scale-horiz-incr': .30},
  # quello del brigante: testa grossa e tonda, zigomi pieni, naso largo; porta la barba
  'acc_volto_d': {'head/head-round': .34, 'head/head-square': .30, 'head/head-fat-incr': .16, 'forehead/forehead-scale-vert-decr': .14, 'chin/chin-width-incr': .40, 'chin/chin-prominent-incr': .40, **due('cheek/*-cheek-bones-incr', .58), **due('cheek/*-cheek-volume-incr', .22), 'nose/nose-width3-incr': .56, 'nose/nose-width2-incr': .40, 'nose/nose-scale-depth-incr': .24, 'nose/nose-point-down': .18, 'nose/nose-hump-incr': .20, 'eyebrows/eyebrows-trans-forward': .84, 'eyebrows/eyebrows-trans-down': .46, 'eyebrows/eyebrows-angle-down': .50, 'mouth/mouth-scale-horiz-incr': .24, **due('eyes/*-eye-height2-incr', .10), **due('eyes/*-eye-corner2-up', .24), 'neck/neck-scale-horiz-incr': .30},
  # giovane: viso ovale e pieno, naso corto all'insù, mento piccolo
  'acc_volto_e': {'head/head-oval': .62, 'head/head-fat-incr': .12, 'forehead/forehead-scale-vert-incr': .24, 'chin/chin-width-decr': .20, 'chin/chin-prominent-decr': .22, 'chin/chin-height-decr': .30, **due('cheek/*-cheek-bones-incr', .16), **due('cheek/*-cheek-volume-incr', .34), 'nose/nose-scale-vert-decr': .30, 'nose/nose-point-up': .42, 'nose/nose-width3-incr': .26, 'nose/nose-scale-depth-decr': .10, 'eyebrows/eyebrows-trans-up': .20, 'eyebrows/eyebrows-angle-up': .20, 'mouth/mouth-lowerlip-volume-incr': .50, 'mouth/mouth-upperlip-volume-incr': .30, 'mouth/mouth-scale-horiz-decr': .16, **due('eyes/*-eye-height2-incr', .34), **due('eyes/*-eye-scale-incr', .20), 'neck/neck-scale-horiz-incr': .30},
  # vecchio di strada: testa lunga, guance vuote, borse sotto gli occhi, bocca all'ingiù
  'acc_volto_f': {'head/head-rectangular': .62, 'head/head-age-incr': .70, 'head/head-fat-decr': .40, 'forehead/forehead-scale-vert-incr': .30, 'forehead/forehead-temple-decr': .50, 'chin/chin-height-incr': .52, 'chin/chin-width-incr': .10, 'chin/chin-prominent-incr': .10, **due('cheek/*-cheek-bones-incr', .40), **due('cheek/*-cheek-volume-decr', .60), 'nose/nose-scale-vert-incr': .46, 'nose/nose-width3-incr': .44, 'nose/nose-point-down': .50, 'nose/nose-volume-incr': .30, 'eyebrows/eyebrows-trans-down': .20, 'eyebrows/eyebrows-angle-up': .34, 'eyebrows/eyebrows-trans-forward': .34, 'mouth/mouth-angles-down': .60, 'mouth/mouth-scale-horiz-incr': .20, 'mouth/mouth-laugh-lines-in': .60, **due('eyes/*-eye-bag-incr', .70), **due('eyes/*-eye-corner2-down', .30), **due('eyes/*-eye-height2-incr', .10), 'neck/neck-scale-horiz-incr': .30},
  # il capo della Gola: mandibola larga e fossetta, zigomi alti, naso dritto e stretto, sguardo tagliato
  'acc_volto_g': {'head/head-diamond': .60, 'head/head-square': .56, 'head/head-scale-vert-incr': .16, 'head/head-fat-decr': .40, 'chin/chin-width-incr': .72, 'chin/chin-bones-incr': .90, 'chin/chin-prominent-incr': .56, 'chin/chin-cleft-incr': .60, **due('cheek/*-cheek-bones-incr', .90), **due('cheek/*-cheek-volume-decr', .46), 'nose/nose-greek-incr': .62, 'nose/nose-scale-horiz-decr': .34, 'nose/nose-width3-decr': .20, 'nose/nose-scale-depth-incr': .30, 'eyebrows/eyebrows-trans-down': .70, 'eyebrows/eyebrows-angle-down': .80, 'eyebrows/eyebrows-trans-forward': .40, 'mouth/mouth-scale-horiz-incr': .26, **due('eyes/*-eye-corner2-up', .80), 'neck/neck-scale-horiz-incr': .30}},
 'bruto': {
  # Spaccaossa: testa tonda e pesante, fronte bassa, orecchie grosse, occhi piccoli e lontani
  'acc_volto_c': {'head/head-round': .70, 'head/head-fat-incr': .52, 'head/head-scale-horiz-incr': .30, 'forehead/forehead-scale-vert-decr': .50, 'forehead/forehead-trans-forward': .40, 'chin/chin-width-incr': .70, 'chin/chin-height-decr': .20, **due('cheek/*-cheek-bones-incr', .30), **due('cheek/*-cheek-volume-incr', .60), 'nose/nose-width1-incr': .60, 'nose/nose-width2-incr': .70, 'nose/nose-width3-incr': .70, 'nose/nose-scale-vert-decr': .30, 'eyebrows/eyebrows-trans-forward': 1., 'eyebrows/eyebrows-trans-down': .90, 'eyebrows/eyebrows-angle-up': .30, **due('eyes/*-eye-scale-decr', .30), **due('eyes/*-eye-trans-out', .34), **due('eyes/*-eye-bag-incr', .60), **due('eyes/*-eye-corner2-down', .30), **due('ears/*-ear-scale-incr', .40), 'neck/neck-scale-horiz-incr': .95, 'neck/neck-scale-depth-incr': .75},
  # piu' vecchio e piu' magro in viso, naso aquilino
  'acc_volto_b': {'head/head-rectangular': .34, 'head/head-square': .30, 'head/head-age-incr': .25, 'forehead/forehead-trans-backward': .20, 'chin/chin-width-incr': .34, 'chin/chin-bones-incr': .70, 'chin/chin-prominent-incr': .50, **due('cheek/*-cheek-bones-incr', .70), **due('cheek/*-cheek-volume-decr', .30), 'nose/nose-width2-incr': .20, 'nose/nose-scale-vert-incr': .24, 'nose/nose-scale-depth-incr': .36, 'nose/nose-hump-incr': .60, 'eyebrows/eyebrows-trans-forward': .80, 'eyebrows/eyebrows-trans-down': .70, 'eyebrows/eyebrows-angle-down': .60, 'mouth/mouth-scale-horiz-incr': .20, 'mouth/mouth-angles-down': .24, **due('eyes/*-eye-height2-incr', .06), **due('eyes/*-eye-corner2-up', .30), 'neck/neck-scale-horiz-incr': .95, 'neck/neck-scale-depth-incr': .75}}}
TESTA_ = ('volto', 'testa', 'occhio_', 'ciglia_', 'cuffia', 'crocchia', 'ciocche', 'barba')
SUOI = {('acc_volto_e', 'volto'), ('acc_volto_f', 'volto'), ('acc_volto_f', 'testa'), ('acc_volto_d', 'occhio_r'), ('acc_volto_f', 'cuffia'), ('acc_volto_f', 'ciocche')}      # pezzi che un volto ha dipinti a modo suo: e senza barba, f con i capelli chiari
def volti_suoi(c, pz):
    M = dict(volto='volto_liscio', cuffia='capelli_tirati_chiari', ciocche='capelli_chiari')
    for nodo, n in sorted(SUOI):
        for p in [p for p in pz if p.nome == n and getattr(p, 'nodo', None) is None]: q = copy.copy(p); q.extra = dict(p.extra); q.gemello = None; q.mat = {'volto': 'volto_chiaro', 'testa': 'testa_chiara'}.get(n, M.get(n)) if nodo == 'acc_volto_f' else M.get(n, 'occhio_chiaro'); q.nodo = q.sposta_ = nodo; pz.append(q)
def di_testa(p): return getattr(p, 'nodo', None) is None and p.nome.startswith(TESTA_)
def libera_cappuccio(c, pz, gua, volti):
    """Il cappuccio sta fuori dai capelli di tutti i volti, non solo del primo: con le teste più alte la chioma lo bucava sulla nuca."""
    if c.nome == 'predone': volti = {k: D for k, D in volti.items() if k in ('acc_volto_e', 'acc_volto_b')}      # solo chi il cappuccio lo porta
    T = c.capo; te = [p for p in pz if p.nome in ('cuffia', 'testa') or p.nome.startswith('ciocche')]; ts = [bvh_pezzi(*te)] + [bvh_pezzi(*[sposta(c, T, p, D) for p in te]) for D in volti.values()]
    for p in gua:
        if p.nome == 'cappuccio': v = p.v.copy(); [saldato(p, 1, .25, *[(lambda v, t=t: (lambda w: np.where((np.linalg.norm(w - v, axis=1) < .026)[:, None], w, v))(SN.fuori_guscio(t, v, .011))) for t in ts]) for _ in range(2)]; lisci_orecchie(c, T, p, ts); print('  cappuccio spinto fuori dai capelli', round(1000 * float(np.linalg.norm(p.v - v, axis=1).max()), 1), 'mm')
def lisci_orecchie(c, T, p, ts):
    """La punta dell'orecchio lasciava una piega verticale sul lato del cappuccio: lì la stoffa si tende."""
    a, b = salda(np.array(p.v)); b = np.array(b); f = [q for q in ([b[i] for i in x] for x in p.f) if len(set(q)) > 2]; v = np.array(p.v, float)[a]; v0 = v.copy(); o = T.or_; m = np.max([np.exp(-(np.linalg.norm(v - T.posa(V(s * abs(o[0]), o[1] + .004, o[2] - .004)[None])[0], axis=1) / .050) ** 4) for s in (-1, 1)], axis=0)
    ce = T.posa(T.cen); so = lambda v: np.stack([SN.fuori_guscio(t, v, .010) for t in ts]); lontano = lambda v, P: P[np.linalg.norm(P - ce, axis=2).argmax(0), np.arange(len(v))]
    for g in range(60):      # si riempiono solo le valli: la stoffa passa sopra l'orecchio tesa, senza mai rientrare
        d = v - ce; r = np.linalg.norm(d, axis=1, keepdims=True); d = d / r; h = ((liscia(v, f, 1, 1.) - v) * d).sum(1); v = v + d * (np.maximum(h, 0) * m)[:, None]
        if g in (20, 45): q = lontano(v, so(v)); ok = np.linalg.norm(q - v, axis=1) < .03; v = np.where((ok & (m > .3))[:, None], q, v)
    p.v = v[b]; print('  piega sull orecchio distesa', round(1000 * float(np.linalg.norm(v - v0, axis=1).max()), 1), 'mm')
def spostamenti(c, dati, nome):
    """Di quanto si muove ogni punto della testa da un volto all'altro. Sul taglio del collo è zero: la giunta non si apre."""
    from vesti import facce_testa
    m = facce_testa(c); dentro = {i for q, k in zip(c.f, m) if k for i in q}; fuori_ = {i for q, k in zip(c.f, m) if not k for i in q}; n = len(c.v0); a = np.array([(q[i], q[(i + 1) % len(q)]) for q in c.f for i in range(len(q))]); a = np.vstack([a, a[:, ::-1]]); dist = np.full(n, 99.); z = c.v0[:, 2]; giunta = np.array([i for i in dentro & fuori_ if z[i] < c.bocca - .02]); dist[giunta] = 0; h = 99.
    for _ in range(12): d2 = dist.copy(); np.minimum.at(d2, a[:, 0], dist[a[:, 1]] + 1); dist = d2
    k = liscio(0, 7, dist) * np.isin(np.arange(n), list(dentro)); out = {}
    for nodo, viso in VISI.get(nome, {}).items():
        s = {**c.sch, 'forme': {**{q: w for q, w in c.sch['forme'].items() if not q.startswith(PE.VISO + ('eyes/', 'ears/', 'neck/'))}, **viso}}; b = Corpo(dati, s); D = b.v - c.v0; D = D - D[giunta].mean(0); D = D * k[:, None]
        if nodo == 'acc_volto_e':      # questo volto sta sempre sotto il cappuccio: orecchie premute contro la testa, prima la punta bucava la stoffa
            P = c.v0 + D; o_ = c.capo.or_; m = np.isin(np.arange(n), list(dentro)) & (np.abs(P[:, 2] - o_[2]) < .048) & (np.abs(P[:, 1] - o_[1]) < .038); ax = np.abs(P[:, 0]); x0 = np.percentile(ax[m], 25); print('  orecchio', o_, np.percentile(ax[m], [0, 25, 50, 75, 100]).round(4)); s_ = m & (ax > x0); D[s_, 0] += np.sign(P[s_, 0]) * (x0 + (ax[s_] - x0) * .22 - ax[s_])
        out[nodo] = D; print('  volto', nodo, 'sposta al massimo', round(1000 * float(np.linalg.norm(out[nodo], axis=1).max()), 1), 'mm', flush=True)
    return out
def sposta(c, T, p, D):
    """Un pezzo della testa portato sul volto nuovo: la pelle punto per punto, occhi e capelli dietro alla pelle vicina."""
    from mathutils.kdtree import KDTree
    q = copy.copy(p); q.extra = dict(p.extra); L = T.riposo(p.v)
    if p.nome.startswith('occhio'): k = p.nome[-1]; m = np.linalg.norm(c.v0 - T.oc[k], axis=1) < .020; d = np.repeat(D[m].mean(0)[None], len(L), 0)
    elif hasattr(p, 'dal_corpo'): d = D[p.dal_corpo]
    else:
        if not hasattr(c, 'kd_'):
            i_ = np.where(c.w['head'] > .3)[0]; c.kd_ = KDTree(len(i_)); [c.kd_.insert(c.v0[i], int(i)) for i in i_]; c.kd_.balance()
        d = np.array([(lambda h: sum(D[i] / (e + .002) for _, i, e in h) / sum(1 / (e + .002) for _, i, e in h))(c.kd_.find_n(x, 12)) for x in L])
    q.v = T.posa(L + d)
    if hasattr(p, 'dal_corpo') and 'N' in p.extra: q.extra['N'] = norm(T.girare(normali_vertici(c.v0 + D, c.f)[p.dal_corpo]))
    return q
def barba_brigante(c, pz, T, nodo='acc_volto_d'):
    """Barba corta e fitta per il volto del brigante."""
    n0 = len(pz); C = K.Ciocche(T, 9); zb = lambda L: np.minimum.reduce([L[:, 2] * 0 + .05, K.basetta(T, L, np.interp(np.abs(L[:, 0]), [0, .018, .030, .046, .062, .08], [T.bocca + .0215, T.bocca + .0205, T.bocca + .004, T.bocca + .004, T.bocca + .030, T.ez - .004])) - L[:, 2], L[:, 2] - np.interp(L[:, 1], [T.naso[1], T.or_[1]], [T.mento - .020, T.mento + .030]), T.or_[1] - .012 - L[:, 1]]); K.barba(T, pz, 'barba_nera', zb, alto=.005); K.barba_ciuffi(T, C, lambda L: np.minimum(zb(L), T.or_[1] - .034 - L[:, 1]), .024, .013); K.baffi(T, C, 5, .030, .020, .60)
    for k in range(17): x = (k - 8) * .0038 + C.rs.uniform(-.001, .001); q, n = K.pelle_vicino(T, x, T.mento + .008 + abs(x) * .4 + .0045 * (k % 3)); C.metti(q, n, V(x * 7, -.40, -1), (.052 - abs(x) * .7) * C.rs.uniform(.6, 1.1), .0110 * C.rs.uniform(.75, 1.1), V(-x * 20, .30, -.3), k % 6, .35, .4, 5, su=.001 + .001 * (k % 3))
    p = C.chiudi(pz); p.nome = 'barba_ciocche'; p.quanti = 560
    for q in pz[n0:]:
        q.nodo = nodo; q.sposta_ = nodo
        if q.nome == 'barba': q.quanti = 420
    return pz[n0:]

# ---------------------------------------------------------------- chi porta che cosa
def predone(c, pz, B):
    zv = quote(c)['vita']; T = c.capo; b = busto_(pz); gilet(c, pz, b, zv); n1 = len(pz); cappuccio(c, pz, T, b); t = sotto_(pz, *[p for p in pz if p.nome == 'gilet' or p.nome.startswith('vello')]); fg = lambda v: SN.fuori_guscio(t, v, .023); ol = oltre(c, t, .023, .20); [saldato(p, 1, .4, fg, fg, ol) for p in pz[n1:] if p.nome == 'mantellina']; giro_spalle(c, pz, b, 'acc_mantella', 'gua_mantella', .36, largo=.02, quanti=1150); corazza(c, pz, zv); sciarpa_cenere(c, pz); spallacci(c, pz); benda_occhio(c, pz, T); cappello(c, pz, T); n0 = len(pz)
    B.pelliccia(c, pz, sotto_(pz, *[p for p in pz if p.nome == 'corazza']), fitta=.62); [setattr(p, 'quanti', q) for p in pz[n0:] for n, q in (('ciuffi', 1120), ('pelliccia', 200), ('laccio_pelliccia', 120)) if p.nome == n]; barba_brigante(c, pz, T); volti_suoi(c, pz)
def bruto(c, pz, B):
    zv = quote(c)['vita'] - .02; T = c.capo; corazza(c, pz, zv + .02, off=.022, su=.085, quanti=1200); d = [p for p in pz if p.nome == 'dorso']; spallacci(c, pz, strati=((.46, .78, .012, .030), (.20, .54, .024, .048), (-.16, .32, .036, .070)), apre=1.5, punta=.07, su=bvh_pezzi(*d)); maschera_ferro(c, pz, T)
def predona(c, pz, B):
    b = busto_(pz); giro_spalle(c, pz, b, 'acc_mantella', 'gua_mantella', .205, largo=-.02, quanti=900)
def gobbo(c, pz, B):
    d = [p for p in pz if p.nome == 'dorso'][0]; n0 = len(pz); t = bvh_pezzi(d); cappuccio(c, pz, c.capo, d, giu=.40, quanti=(1300, 1500), punta=.040, fuori_=.034, fronte=10, largo=.15, apre=.16); fg = lambda v: SN.fuori_guscio(t, v, .024); [saldato(p, 1, .4, fg, fg) for p in pz[n0:] if p.nome == 'mantellina']; m = [p for p in pz[n0:] if p.nome == 'mantellina'][0]; tm = bvh_pezzi(m); C, n = vicino(t, d.v); zb = m.v[:, 2].min() + .09; e = np.array([.014 if q[2] > zb and tm.ray_cast(Vector(q), Vector(k), .12)[0] is not None else 0. for q, k in zip(d.v, n)]); d.v = d.v - n * e[:, None]; print('  pelle ritirata sotto la mantellina', int((e > 0).sum()), 'punti')      # a spalla alzata la pelle bucava la stoffa
CHI = dict(predone=predone, bruto=bruto, predona=predona, gobbo=gobbo)
def veste(c, pz, B):
    """I pezzi del guardaroba, già pronti per la loro tela."""
    pn = list(pz); n0 = len(pn); CHI[c.nome](c, pn, B); G = pn[n0:]
    for p in G:
        p.gr = 'v'; p.dens = R.DENS.get(p.mat, 1.) if p.mat in R.DENS else p.dens; p.guarda = True
        if hasattr(p, 'nf'): p.nv = len(p.v) // 2
    return G
