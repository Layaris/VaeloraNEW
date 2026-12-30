"""Tutti i pezzi del Guerriero, ricavati dal corpo vero: gusci, nastri posati, stoffe con pieghe, piastre in rilievo.
Convenzione: z in alto, fronte verso -Y, sinistra del personaggio = +X. I pezzi _r sono lo specchio dei _l."""
import math
import numpy as np
from geo import *
import disegni, braccia

OSSA_EXTRA = {}   # nome: (padre, testa, coda)

class Corpo:
    def __init__(s, ob, ao):
        me = ob.data; s.ob, s.ao = ob, ao
        s.v = np.array([p.co[:] for p in me.vertices]); s.f = [tuple(p.vertices) for p in me.polygons]
        s.uvl = me.uv_layers[0].data; s.loop = [tuple(p.loop_indices) for p in me.polygons]
        s.ossa = {b.name: (np.array(b.head_local), np.array(b.tail_local)) for b in ao.data.bones}
        nomi = [g.name for g in ob.vertex_groups]; s.w = {n: np.zeros(len(s.v)) for n in nomi}
        for i, p in enumerate(me.vertices):
            for g in p.groups: s.w[nomi[g.group]][i] = g.weight
        s.t = bvh(s.v, s.f)
    def pesi(s, P):
        """Pesi del corpo nel punto più vicino."""
        n = len(P); nomi = list(s.w); M = np.stack([s.w[k] for k in nomi], 1); R = np.zeros((n, len(nomi)))
        for i, p in enumerate(P):
            h = s.t.find_nearest(Vector(p)); q = s.f[h[2]]; d = np.linalg.norm(s.v[list(q)] - np.array(h[0]), axis=1); k = 1 / (d + 1e-4) ** 2
            R[i] = (M[list(q)] * k[:, None]).sum(0) / k.sum()
        R /= np.maximum(R.sum(1, keepdims=True), 1e-9)
        return {k: R[:, j] for j, k in enumerate(nomi) if R[:, j].max() > 1e-3}

def fissa(p, osso): p.pesi = {osso: np.ones(len(p.v))}; return p
def mescola(p, d): p.pesi = {k: np.broadcast_to(np.asarray(w, float), (len(p.v),)).copy() for k, w in d.items()}; return p

# ------------------------------------------------------------------ cinture, fibbia, corda
def anello(t, z, n=48, fuori=0.0, piu=None, ultimo=False):
    P = np.zeros((n, 3))
    for i, th in enumerate(np.linspace(0, 2 * np.pi, n, endpoint=False)):
        d = (math.sin(th), -math.cos(th), 0); o = (0, .0, z if piu is None else z + piu(th)); r = raggio(t, o, d, ultimo=ultimo) or .13
        P[i] = np.array(o) + np.array(d) * (r + fuori)
    return P
def bordo_giu(p, d):
    """Aggiunge una fascetta sul contorno aperto, spinta verso d: il rilievo ha un fianco vero."""
    e = {}
    for q in p.f:
        for i in range(len(q)):
            a, b = q[i], q[(i+1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    n = len(p.v); us = sorted({a for ab in e for a in ab}); m = {a: n + i for i, a in enumerate(us)}
    p.v = np.vstack([p.v, p.v[us] + d]); p.uv = np.vstack([p.uv, p.uv[us]]); p.f += [(b, a, m[a], m[b]) for a, b in e]
    if p.pesi: p.pesi = {k: np.r_[w, w[us]] for k, w in p.pesi.items()}
    p.att = {k: np.concatenate([a, a[us]]) for k, a in p.att.items()}; return p
def corda(c, pz):
    t = bvh_pezzi(*[p for p in pz if p.nome in ('calzone_l', 'calzone_r', 'corpetto')])
    P = anello(t, 1.135, 96, .012, lambda th: -.010 * math.cos(th) - .005 * math.sin(th * 2), True)
    for _ in range(4): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
    T = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); N = norm(np.cross(T, V(0, 0, 1))); s = np.linspace(0, 1, 96, endpoint=False) * 2 * np.pi * 13
    fili = []
    for i in range(3):
        f = s + i * 2 * np.pi / 3; Q = P + N * (np.sin(2 * f) * .0055)[:, None] + V(0, 0, 1) * (np.sin(f) * .0115)[:, None]
        fili.append(tubo(f'treccia{i}', Q, .0112, 'corda', ns=6, chiuso=True))
    g = unisci('corda', fili); g.dens = .55; pz.append(mescola(g, {'pelvis': 1}))
    # nodi sul davanti: trifoglio di corda
    q = np.linspace(0, 2 * np.pi, 40, endpoint=False); K = np.stack([np.sin(q) + 2 * np.sin(2*q), np.sin(3*q) * .9, np.cos(q) - 2 * np.cos(2*q)], 1) * .0112
    for lato, th in (('l', .80), ('r', -.80)):
        i = int(round((th % (2 * np.pi)) / (2 * np.pi) * 96)) % 96; o = P[i]; n = norm(o * V(1, 1, 0)); ux = norm(np.cross(V(0, 0, 1), n))
        Q = o + n * .016 + ux * K[:, :1] + n * K[:, 1:2] + V(0, 0, 1) * K[:, 2:]
        nd = fissa(tubo('nodo_' + lato, Q, .0098, 'corda', ns=6, chiuso=True), 'pelvis'); nd.dens = .7
        if lato == 'r': nd.gemello = [p for p in pz if p.nome == 'nodo_l'][0]
        pz.append(nd); setattr(c, 'nodo_' + lato, (o + n * .02, n))

# ------------------------------------------------------------------ falde e teli
def nome_osso(nome, i): return f'{nome}_{i}' if not nome.endswith(('_l', '_r')) else f'{nome[:-2]}_{i}{nome[-2:]}'
def catena(nome, padre, punti):
    for i in range(len(punti) - 1): OSSA_EXTRA[nome_osso(nome, i + 1)] = (padre if i == 0 else nome_osso(nome, i), np.array(punti[i]), np.array(punti[i+1]))
def pesi_catena(p, nome, n, v, fermo=.06):
    """v 0..1 lungo il telo: ogni osso prende il suo tratto con passaggio morbido."""
    x = np.clip((v - fermo) / (1 - fermo), 0, 1) * n; w = {}; base = liscio(.12, .0, v); w['pelvis'] = base
    for i in range(n):
        a = np.clip(x - i + .5, 0, 1) if i > 0 else np.ones_like(x); b = np.clip(x - i - .5, 0, 1) if i < n - 1 else np.zeros_like(x); w[nome_osso(nome, i + 1)] = (a - b).clip(0, 1) * (1 - base)
    return mescola(p, w)
def telo(c, nome, mat, cima, giu, nv, nu, sag, contorno, osso, nossa, marg=.012, pieghe=(3, .010), dens=.95, spess=0.0, urto=None, alfa=True, fase=0.0, svasa=.0, ossa=True, apre=0.0):
    """cima: bordo superiore. giu: lunghezza. contorno(u,v)>0 si tiene. Il telo cade in verticale e resta fuori da gambe e falde."""
    cima = curva(cima, nu); U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = np.zeros((nv, nu, 3)); med = cima.mean(0); m = med * V(1, 1, 0)
    out = norm(np.cross(np.gradient(cima, axis=0) * V(1, 1, 0), V(0, 0, 1)))
    if out[nu // 2] @ m < 0: out = -out
    for j in range(nv):
        v = W[j, 0]; P = cima + (cima - med) * V(1, 1, 0) * svasa * v + V(0, 0, -1) * giu * v + out * (sag * math.sin(min(v * 1.6, 1.57)) if not apre else apre * giu * v + sag * min(1, v * giu / .08))
        if urto is not None:
            for i in range(nu):
                h = urto.ray_cast(Vector(P[i] + out[i] * .5), Vector(-out[i]), .9)
                if h[0] is not None: P[i] = P[i] + out[i] * max(0, (np.array(h[0]) - P[i]) @ out[i] + marg)
        G[j] = P
    for _ in range(4):
        G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
    k, am = pieghe; on = np.sin(U * k * 2 * np.pi + fase + W * 1.3) * .7 + np.sin(U * k * 3.4 * np.pi + 1 + fase * 2 - W) * .3; G += out[None] * (np.maximum(on, -.4) * am * W ** .7)[..., None]
    flip = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]) @ out[0] < 0
    p = griglia(nome, G, mat, dens=dens, alfa=alfa, doppia=not spess, angolo=80, inverti=flip)
    p.att['uv'] = np.stack([U.ravel(), W.ravel()], 1)
    p.pesi = {'__v': W.ravel().copy()}; ritaglia(p, contorno(U.ravel(), W.ravel())); pesi_catena(p, osso, nossa, p.pesi['__v'])
    if spess: doppio(p, spess)
    jj = np.linspace(0, nv - 1, nossa + 1).round().astype(int); 
    if ossa: catena(osso, 'pelvis', [G[j].mean(0) for j in jj])
    return p

def arco(z, a0, a1, r, n=9, cy=.0, ry=None): return [(math.sin(a) * r, -math.cos(a) * (ry or r) + cy, z) for a in np.linspace(a0, a1, n)]
def falde(c, pz):
    # dall'interno: cuoio rosso, lamelle blu con orlo di metallo, cuoio bruno con orlo e borchie. Aderenti ai calzoni, si aprono solo sui fianchi
    def pann(nome, mat, a0, a1, giu, sag, cont, marg, pg): return telo(c, nome, mat, arco(1.128, a0, a1, .160, 9, -.004, .136), giu, 9, 15, sag, cont, 'falda_l', 2, marg=marg, pieghe=pg, spess=.005, urto=c.t_cal, alfa=False, dens=1.5, ossa=nome.startswith('falda_rossa'), apre=.36)
    ter = pann('falda_rossa_l', 'falda_rossa', .62, 1.80, .455, .018, lambda u, v: np.minimum(interp(u, [0, .5, 1], [.93, 1.0, .97]) - v + .002, (u - .30 * np.clip(v - .25, 0, 1) + .004) * 2), .004, (2.2, .015))
    sotto = pann('falda_sotto_l', 'falda_blu', .52, 2.00, .335, .026, lambda u, v: np.minimum(interp(u, [0, .35, .8, 1], [.84, .95, 1.0, .97]) - v + .002, (u - .16 * np.clip(v - .2, 0, 1) + .004) * 2), .011, (1.6, .008))
    sopra = pann('falda_sopra_l', 'falda_cuoio', .48, 2.80, .215, .036, lambda u, v: interp(u, [0, .06, .5, .92, 1], [.66, .74, 1.0, .80, .72]) - v + .002, .021, (1, .0))
    for p in (ter, sotto, sopra):
        # davanti la lamiera si muove con la coscia come i calzoni che copre (stessa curva di gambe.pantaloni), sul fianco a metà, dietro pende libera: il ginocchio che sale non la buca mai
        p.pesi = {}; pesi_catena(p, 'falda_l', 2, np.clip((1.128 - p.v[:, 2]) / .440, 0, 1), .03); q_ = p.v[:, 2]; av = liscio(2.15, 1.05, np.arctan2(p.v[:, 0], -p.v[:, 1])); coscia = (.28 + .64 * av) * (1 - liscio(.86, 1.05, q_)); p.pesi = {k: w * (1 - coscia) for k, w in p.pesi.items() if w.max() > 0}; p.pesi['thigh_l'] = coscia      # la lamiera segue per metà la coscia: quando il ginocchio sale la falda sale con lui
    for p in (ter, sotto, sopra): pz += [p, p.specchia(p.nome[:-2] + '_r')]
    for n in ('falda_1', 'falda_2'):
        pa, h, t = OSSA_EXTRA[n + '_l']; s = V(-1, 1, 1); OSSA_EXTRA[n + '_r'] = (pa.replace('_l', '_r') if pa != 'pelvis' else pa, h * s, t * s)
    c.t_fal = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'falda_sotto'))]); c.t_fal2 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'falda'))])
def teli(c, pz):
    un = lambda u, v: np.ones_like(u); da = lambda n: [p for p in pz if p.nome == n][0]
    pz.append(telo(c, 'tabarro', 'tabarro', [(-.066, -.152, 1.130), (.012, -.158, 1.130), (.092, -.146, 1.130)], .675, 19, 14, .032, lambda u, v: interp(u, [0, 1], [1.0, .75]) - v + .012, 'tab_a', 4, urto=c.t_cal, svasa=.14, pieghe=(1.4, .015), dens=1.25))
    pz.append(telo(c, 'striscia_a_r', 'striscia', [(-.112, -.142, 1.140), (-.092, -.150, 1.140), (-.070, -.154, 1.140)], .40, 13, 6, .026, un, 'str_r', 3, urto=c.t_fal2, marg=.010, pieghe=(1, .006), dens=1.1))
    q = telo(c, 'striscia_a_l', 'striscia', [(.088, -.152, 1.140), (.104, -.146, 1.140), (.120, -.137, 1.140)], .26, 10, 5, .026, un, 'tab_a', 4, urto=c.t_fal2, marg=.010, pieghe=(1, .006), dens=1.1, ossa=False); pesi_catena(q, 'tab_a', 4, (1.125 - q.v[:, 2]) / .585); pz.append(q)
    pz.append(telo(c, 'dietro_blu_r', 'dietro_blu', [(-.066, .108, 1.105), (-.112, .094, 1.105), (-.160, .045, 1.105)], .455, 15, 13, .020, lambda u, v: interp(u, [0, .5, .92, 1], [.76, .87, 1.0, .97]) - v + .004, 'blu_r', 3, urto=c.t_cal, svasa=.75, pieghe=(1.8, .013), dens=1.05, apre=.26, marg=.008))
    pz.append(telo(c, 'dietro_blu_l', 'dietro_blu', [(.118, .092, 1.105), (.150, .060, 1.105), (.166, .015, 1.105)], .455, 13, 9, .020, lambda u, v: interp(u, [0, 1], [.94, 1.0]) - v + .004, 'blu_l', 3, urto=c.t_cal, svasa=.60, pieghe=(1.0, .010), dens=1.0, apre=.30, marg=.008))
    t2 = bvh_pezzi(*[p for p in pz if p.nome.startswith(('calzone', 'dietro'))])
    pz.append(telo(c, 'dietro_rosso', 'dietro_rosso', [(-.060, .116, 1.150), (0, .124, 1.150), (.060, .116, 1.150)], .56, 17, 10, .028, lambda u, v: interp(u, [0, 1], [1.0, .76]) - v + .006, 'rosso', 3, urto=t2, marg=.026, svasa=.30, pieghe=(1.2, .009), dens=1.2))
    for lato, s in (('l', 1), ('r', -1)):
        a = [(math.sin(q) * .152, -math.cos(q) * .127, 1.06) for q in (1.05 * s, 1.45 * s, 1.85 * s)]
        q = telo(c, 'straccio_' + lato, 'straccio', a, .60 if s > 0 else .57, 14, 9, .012, un, 'strac_' + lato, 3, urto=c.t_cal, marg=.006, svasa=.45, pieghe=(1.8, .018), dens=1.0, fase=s, apre=.44)
        z_ = q.v[:, 2]; t_ = (z_.max() - z_) / np.ptp(z_); cs = .60 * (1 - liscio(.86, 1.05, z_)) * (1 - .35 * t_); q.pesi = {k: w * (1 - cs) for k, w in q.pesi.items() if w.max() > 0}; q.pesi['thigh_' + lato] = cs      # seguono la coscia per più di metà: con il ginocchio alto non entrano nei calzoni
        if s < 0: q.gemello = da('straccio_l'); q.uv = q.uv / q.uv.max(0) * q.gemello.uv.max(0)
        pz.append(q)
    # capi della corda con fermaglio e nappa
    for lato, x, lu in (('l', 1, .150), ('r', -1, .200)):
        o, n = getattr(c, 'nodo_' + lato); vv = np.linspace(0, 1, 12); P = o + V(0, 0, -1) * (vv * lu)[:, None] + n * (.004 + .03 * np.sin(vv * 1.6))[:, None] + V(.02 * x, 0, 0) * vv[:, None]
        corto = o + V(0, 0, -1) * (vv * (.045 if x > 0 else .055))[:, None] + n * (.004 + .03 * np.sin(vv * 1.6))[:, None] + V(.02 * x, 0, 0) * vv[:, None]      # le ossa restano dov'erano: cambia solo la corda
        for i in range(12):
            h = c.t_fal2.ray_cast(Vector(P[i] + n * .3), Vector(-n), .5)
            if h[0] is not None: P[i] += n * max(0, (np.array(h[0]) - P[i]) @ n + .012)
        P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; k = tubo('capo_' + lato, P, .0085, 'corda', ns=6); k.dens = .6; e = P[-1]
        nz = np.linspace(0, 1, 5); Q = e + V(0, 0, -1) * (nz * .098)[:, None]; nap = tubo('nappa_' + lato, Q, interp(nz, [0, .15, .5, 1], [.013, .019, .023, .028]), 'nappa', ns=8, alfa=True, doppia=True)
        fe = tubo('fermo_' + lato, e + V(0, 0, 1) * np.linspace(.014, -.026, 5)[:, None], np.array([.011, .0165, .0135, .0180, .012]), 'oro', ns=8, dens=.8)
        catena('capo_' + lato, 'pelvis', [corto[0], corto[5], corto[-1], corto[-1] - V(0, 0, .075)])
        for p in (k, nap, fe):
            pesi_catena(p, 'capo_' + lato, 3, (P[0][2] - p.v[:, 2]) / (lu + .075))
            if lato == 'r': p.gemello = da(p.nome[:-2] + '_l'); p.uv = p.uv / p.uv.max(0) * p.gemello.uv.max(0)
            pz.append(p)

# ------------------------------------------------------------------ pelle
def guanto(c, P, campo=False):
    """1 dove c'è il guanto (palmo e prima falange), 0 sulle dita nude."""
    out = np.full(len(P), 9.0); r = np.zeros(len(P))
    for k in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        a, b = c.ossa[f'{k}_01_l'][0], c.ossa[f'{k}_02_l'][0]; t = ((P - a) @ (b - a)) / ((b - a) @ (b - a)) / (2.3 if k == 'thumb' else 1); dd = np.linalg.norm(P - (a + (b - a) * np.clip(t * (2.3 if k == 'thumb' else 1), 0, 3)[:, None]), axis=1)
        q = dd < out; r = np.where(q, t, r); out = np.where(q, dd, out)
    return .72 - r if campo else (r < .72).astype(float)
def pelle(c, pz):
    """Tiene solo la pelle che si vede: testa, collo, scollo, braccia, mani. Braccia e mani in comune tra i lati."""
    m = np.array([c.v[list(q)].mean(0) for q in c.f]); A, d, Lg, x, y = c.avamb
    nomi = list(c.w); MW = np.stack([c.w[k] for k in nomi], 1).argmax(1); dom = np.array([nomi[MW[q[0]]] for q in c.f]); from busto import campo_gilet; g = campo_gilet(m)
    uvm = np.array([np.mean([c.uvl[l].uv[:] for l in ll], 0) for ll in c.loop])
    testa = (uvm[:, 0] > .64) & (uvm[:, 1] > .15) & (uvm[:, 1] < .83) & (np.abs(m[:, 0]) < .25)      # l'isola del volto toccava anche due pezze di pelle ai gomiti: spuntavano dal braccio e dal bracciale
    mano = np.isin(dom, [k for k in nomi if k.endswith('_l') and k.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')])
    ta = ((m - A) @ d) / Lg; brac = np.isin(dom, ['upperarm_l', 'lowerarm_l', 'clavicle_l']) & (m[:, 0] > .13) & ((g < .06) | (ta > -.6)) & (ta < .32) & ~mano; brac |= (m[:, 0] > .125) & (m[:, 0] < .34) & (m[:, 2] > 1.29) & (m[:, 2] < 1.56) & (g < .05) & ~testa & ~mano
    mano = (uvm[:, 0] > .35) & (uvm[:, 0] < .78) & (uvm[:, 1] < .20) & (m[:, 0] > .3) & (ta > .74)      # solo la mano: l'isola arrivava al gomito e spuntava dal braccio scolpito e dal bracciale
    bus = (~testa) & (m[:, 2] > 1.25) & (np.abs(m[:, 0]) < .13) & (g < .03) & ((m[:, 1] < .02) | (m[:, 2] > 1.57)) & ~mano; bus |= (~testa) & ~mano & (np.abs(m[:, 0]) > .12) & (np.abs(m[:, 0]) < .245) & (m[:, 2] > 1.28) & (m[:, 2] < 1.50) & (g < .05)
    bus |= (~testa) & np.isin(dom, ['neck_01', 'head'])
    def isola(nome, sel, mat, dens, **k):
        ke, v, uv, f, pes = {}, [], [], [], []
        for i in np.where(sel)[0]:
            q = []
            for vi, li in zip(c.f[i], c.loop[i]):
                u = c.uvl[li].uv; key = (vi, round(u.x, 5), round(u.y, 5))
                if key not in ke: ke[key] = len(v); v.append(c.v[vi]); uv.append((u.x, u.y)); pes.append(vi)
                q.append(ke[key])
            f.append(tuple(q))
        v, uv = np.array(v), np.array(uv); d2 = lambda a, b: a[0] * b[1] - a[1] * b[0]
        a3 = sum(np.linalg.norm(np.cross(v[q[2]] - v[q[0]], v[q[-1]] - v[q[1]])) for q in f); au = sum(abs(d2(uv[q[2]] - uv[q[0]], uv[q[-1]] - uv[q[1]])) for q in f)
        return Pezzo(nome, v, f, uv * math.sqrt(a3 / au), mat, {n: w[pes] for n, w in c.w.items() if w[pes].max() > .001}, dens, angolo=180, **k)
    t = isola('testa', testa, 'volto', 2.4); t.uv = t.uv[:, ::-1].copy()
    # il volto prende più pittura della nuca: la mappa si allarga attorno al naso
    vo = np.argmin(t.v[:, 1] + 9 * (np.abs(t.v[:, 0]) > .004)); q = t.uv - t.uv[vo]; m_ = np.abs(q).max(0); t.uv = np.sign(q) * m_ * (np.abs(q) / m_) ** .74; pz.append(t)
    campo_gilet_ = campo_gilet
    def rientra(p): p.v = p.v - normali_vertici(p.v, p.f) * (.014 * liscio(.0, .022, campo_gilet(p.v)) * liscio(1.24, 1.28, p.v[:, 2]))[:, None]      # sotto il gilet la pelle si abbassa: non buca mai la stoffa
    s = isola('scollo', bus, 'scollo', .75); rientra(s); s.v = s.v - normali_unite(s.v, s.f) * (.016 * liscio(.140, .175, np.abs(s.v[:, 0])))[:, None]; pz.append(s)
    b = braccia.crea(c); b.v = b.v - normali_vertici(b.v, b.f) * (.014 * liscio(.0, .022, campo_gilet(b.v)) * (1 - .62 * liscio(.80, 1.25, b.att['arto'][:, 0])))[:, None]; pz += [b, b.specchia('braccio_r')]
    h = isola('mano_l', mano, 'mano', 1.5); n = normali_unite(h.v, h.f); gu = guanto(c, h.v); h.v = h.v + n * (gu * .0022)[:, None]; pz += [h, h.specchia('mano_r')]

def occhi(c, pz, parti):
    da = lambda n: [p for p in pz if p.nome == n][0]
    for lato in 'lr':
        v, f = parti[f'helper-{lato}-eye']; v = np.array(v); cc = (v.max(0) + v.min(0)) / 2; r = (v.max(0) - v.min(0)).max() / 2; setattr(c, 'occhio_' + lato, (cc, r))
        T, A = np.meshgrid(np.linspace(0, 1.25, 8), np.linspace(0, 2 * np.pi, 17), indexing='ij')
        G = cc + np.stack([np.sin(T) * np.cos(A), -np.cos(T), np.sin(T) * np.sin(A)], -1) * r
        u = .012 + np.stack([T / 1.25 * .012 * np.cos(A), -T / 1.25 * .012 * np.sin(A)], -1)
        p = fissa(griglia('occhio_' + lato, G, 'occhio', uv=u, dens=4.0, inverti=False), 'head')
        orienta(p, G.reshape(-1, 3) - cc)
        if lato == 'r': p.gemello = da('occhio_l')
        pz.append(p)
        for k in ():       # le ciglia stanno già nella pittura del volto
            v, f = parti[f'helper-{lato}-eyelashes-{k}']; v = np.array(v)
            P = fissa(Pezzo(f'ciglia{k}_{lato}', v, f, np.stack([(v[:, 0] - v[:, 0].min()), v[:, 2].max() - v[:, 2]], 1), 'ciglia', None, 1.0, doppia=True, alfa=True), 'head')
            if lato == 'r': P.gemello = da(f'ciglia{k}_l')
            pz.append(P)
