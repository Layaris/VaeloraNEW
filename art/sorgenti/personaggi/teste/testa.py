"""Le teste vere dei sei (30/12/2026). Si compone una persona con le forme MPFB2 (ricetta.py), la si posa sulla testa di partenza del gioco, che nasce dalla stessa rete, e ogni punto dei nostri file va dove va la pelle sotto di lui: stesse immagini, stessi triangoli, stesse ossa, forma nuova.
Uso: python testa.py <cartella mpfb2> <cartella di lavoro> <corpo> [file.json …]   dove i file li scrive teste.mjs estrai; accanto a ognuno esce <file>_nuovo.json, e segni_<corpo>.json con i segni del viso per il colore (opaco.ts)"""
import gzip, json, os, subprocess, sys
import numpy as np
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI); sys.dont_write_bytecode = True
liscio = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
CARTELLA = dict(eclissario='maghi', sciamana='maghi', eclissario_f='maghi', sciamana_f='maghi')      # dove sta corpo.py di ognuno; gli altri hanno la cartella col loro nome
ANGOLI = (361, 369, 10404, 10405)      # punti della rete MPFB2 agli angoli della bocca
ORLO_SU, ORLO_GIU = (455,), (492,)      # dove finisce il rosso del labbro di sopra e di sotto

# ---------------------------------------------------------------- la persona
class Rete:
    def __init__(s, dati, lav):
        s.dati, s.lav = dati, lav; Rete.ultima = s; c = f'{lav}/rete.npz'
        if not os.path.exists(c):
            sys.path.insert(0, QUI + '/../../../../strumenti/blender'); import base_umana as bu
            v, f, g, _, _ = bu.leggi_obj(dati + '/3dobjs/base.obj'); np.savez(c, v=np.array(v), f=np.array(f), g=np.array(g))
        d = np.load(c); s.V, s.F, s.G = d['v'], d['f'], d['g']; s.forme = {}
    def forma(s, n):
        if n not in s.forme:
            r = [l.split() for l in gzip.open(f'{s.dati}/targets/{n}.target.gz', 'rt') if l.strip() and l[0] != '#']; s.forme[n] = np.array([int(x[0]) for x in r], int), np.array([[float(y) for y in x[1:4]] for x in r]).reshape(-1, 3)
        return s.forme[n]
    def componi(s, sesso, razze, forme, muscoli=.66, peso=.36, prop=1., alt=.6):
        P = s.V.copy(); u = 'male' if sesso == 'm' else 'female'
        def m(n, w):
            if abs(w) > 1e-4: i, d = s.forma(n); P[i] += d * w
        for r, w in razze.items(): m(f'macrodetails/{r}-{u}-young', w)
        tre = lambda t: (max(0, 1 - 2 * t), 1 - abs(2 * t - 1), max(0, 2 * t - 1))
        for a, wa in zip(('minmuscle', 'averagemuscle', 'maxmuscle'), tre(muscoli)):
            for b, wb in zip(('minweight', 'averageweight', 'maxweight'), tre(peso)):
                m(f'macrodetails/universal-{u}-young-{a}-{b}', wa * wb); m(f'macrodetails/height/{u}-young-{a}-{b}-maxheight', wa * wb * max(0, 2 * alt - 1)); m(f'macrodetails/proportions/{u}-young-{a}-{b}-idealproportions', wa * wb * max(0, 2 * prop - 1))
        for k, w in forme.items():
            for n in ([k.replace('*', l) for l in 'lr'] if '*' in k else [k]): m(n, w)
        P = P * .1; return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)

def partenza(corpo, dati, lav):
    """la testa di partenza: il corpo fatto dai sorgenti di quella classe (corpo.py), sulla rete MPFB2. I moduli hanno tutti lo stesso nome: ognuno in un programma suo"""
    usc = f'{lav}/partenza_{corpo}.npz'
    if not os.path.exists(usc): subprocess.run([sys.executable, '-B', os.path.abspath(__file__), '--partenza', corpo, os.path.abspath(usc), dati], check=True, env={**os.environ, 'CHI': corpo})
    return np.load(usc, allow_pickle=True)
def fai_partenza(chi, usc, dati):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); q = f'{QUI}/../{CARTELLA.get(chi, chi)}'; sys.path.insert(0, q); os.chdir(q); sys.argv = sys.argv[:1]
    import corpo
    v, f, g, uv, fuv = corpo.bu.leggi_obj(dati + '/3dobjs/base.obj'); us = sorted({i for k, F in enumerate(f) if g[k] == 'body' for i in F}); ob, ao, parti = corpo.crea_corpo(dati); m = {i: k for k, i in enumerate(us)}
    P, F = np.array([x.co[:] for x in ob.data.vertices]), np.array([[m[i] for i in F] for k, F in enumerate(f) if g[k] == 'body'])
    if chi == 'guerriero':      # la sua testa si piega ancora dopo (fisionomia.py): si parte da come sta nel gioco
        import fisionomia; T = [tuple(q) for q in F if P[q, 2].min() > 1.50 and np.abs(P[q, 0]).max() < .13]; fisionomia.prepara(P, T); Q = fisionomia.deforma(P, None, 'testa'); k = (P[:, 2] > 1.55) & (np.abs(P[:, 0]) < .13); P = np.where(k[:, None], Q, P)
    np.savez(usc, P=P, us=np.array(us), F=F, occhi={k: (np.array(a), b) for k, (a, b) in parti.items()})

# ---------------------------------------------------------------- la bocca chiusa
def linea_bocca(V, T, zm, quanto=.0035):
    """con raggi da davanti: per ogni x la quota del bordo basso e alto della fessura fra le labbra, e la superficie davanti"""
    from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.ndimage import grey_opening
    bv = BVHTree.FromPolygons(V.tolist(), T.tolist()); xs = np.arange(-.031, .0311, .001); zs = np.arange(zm - .010, zm + .010, .0005); D = np.full((len(xs), len(zs)), .1)
    for i, x in enumerate(xs):
        for j, z in enumerate(zs):
            h = bv.ray_cast(Vector((x, -.30, z)), Vector((0, 1, 0)))
            if h[0] is not None: D[i, j] = h[0][1]
    hi = np.full(len(xs), np.nan); lo, fr = hi.copy(), hi.copy(); iz = np.arange(len(zs)); mezzo = len(zs) / 2
    for i in sorted(range(len(xs)), key=lambda i: -abs(xs[i])):      # dagli angoli verso il centro, sempre vicino alla colonna accanto: sotto il labbro c'è un'altra conca
        f = grey_opening(D[i], 15); b = D[i] - f > quanto
        if not b.any() or abs(iz[b] - mezzo).min() >= 12: continue
        vic = [k for k in (i - 1, i + 1) if 0 <= k < len(xs) and not np.isnan(lo[k])]; qui = np.interp(np.mean([lo[k] + hi[k] for k in vic]) / 2, zs, iz) if vic else mezzo; a = c = j = np.argmax(np.where(b, D[i] - f, 0) * np.exp(-((iz - qui) / 4.) ** 2))
        while a > 0 and b[a - 1]: a -= 1
        while c < len(zs) - 1 and b[c + 1]: c += 1
        lo[i], hi[i], fr[i] = zs[a] - 2.5e-4, zs[c] + 2.5e-4, f[j]
    return xs, lo, hi, fr
ONDA = lambda x: .0007 * (1 - np.exp(-(x / .0035) ** 2)) + .00035 * np.exp(-((np.abs(x) - .0085) / .004) ** 2)      # la linea delle labbra: al centro scende un poco, poi sale (la stessa di opaco.ts)
def spiana(V, F, bocca, quanto=8):
    """gli angoli della bocca: chiudendo le labbra i punti vicini finivano a zig zag, qui si distendono come pelle"""
    meta, c, k = bocca; e = np.unique(np.sort(np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]], 1), axis=0); m = (np.abs(np.abs(V[e][:, :, 0]) - meta) < .014).all(1) & (np.abs(V[e][:, :, 2] - c) < .016).all(1) & (V[e][:, :, 1] < -.07).all(1); e = e[m]; u = np.unique(e); V = V.copy()
    for _ in range(quanto):
        S, n = np.zeros_like(V), np.zeros(len(V)); np.add.at(S, e[:, 0], V[e[:, 1]]); np.add.at(S, e[:, 1], V[e[:, 0]]); np.add.at(n, e.ravel(), 1); w = np.exp(-((np.abs(V[u, 0]) - meta - .0005) / .0042) ** 2 - ((V[u, 2] - c - k) / .0040) ** 2); V[u] += (S[u] / np.maximum(n[u], 1)[:, None] - V[u]) * w[:, None] * .6
    return V
def chiudi(V, T, zm, sormonto=.00035, linea=None):
    """i due bordi delle labbra si incontrano sulla stessa linea e si sormontano di poco; agli angoli una fossetta. Restituisce anche metà bocca, quota al centro e quanto salgono gli angoli"""
    V = V.copy(); xs, lo, hi, fr = linea_bocca(V, T, zm); ok = ~np.isnan(lo)
    if ok.sum() < 5: raise ValueError('la bocca non si trova')
    x0, x1 = xs[ok].min(), xs[ok].max(); meta = (x1 - x0) / 2; m = np.interp(xs, xs[ok], (lo + hi)[ok] / 2); k, c = np.polyfit((xs[ok] / meta) ** 2, m[ok], 1); x, y, z = V.T; print('  fessura', round(np.nanmax(hi - lo) * 1e3, 2), 'mm, bocca larga', round(meta * 2e3, 1))
    M, H, L, Fr = [np.interp(x, a, b) for a, b in ((xs, m), (xs[ok], hi[ok]), (xs[ok], lo[ok]), (xs[ok], fr[ok]))]; C = c - .0004 + k * np.minimum((x / meta) ** 2, 1) + ONDA(x); fuori_x = np.abs(x - (x0 + x1) / 2) - meta; su = z > M
    if linea: C = linea[1] + linea[2] * np.minimum((x / linea[0]) ** 2, 1) + ONDA(x)      # nelle reti più semplici la linea è quella già scelta
    w = liscio(.0095, 0, np.maximum(np.where(su, z - H, L - z), 0)) * liscio(.007, 0, np.maximum(fuori_x, 0)) * liscio(.045, .03, y - Fr); V[:, 2] += np.where(su, C - sormonto - H, C + sormonto - L) * w
    if linea: return V
    V[:, 1] += .0011 * np.exp(-((fuori_x - .0008) / .0032) ** 2 - ((V[:, 2] - c - k) / .0032) ** 2) * liscio(.02, .012, y - Fr); return V, (meta, c - .0004, k)

# ---------------------------------------------------------------- le proporzioni volute, in distanze fra le pupille
SEGNI = dict(ala=11669, punta=294, sottonaso=343, dorso=5063, angolo=10404, arco=455, labbro=492, solco=491, mento=5162, bordo=5211, fondo=5296, sotto=732, spigolo=11832, spigolo2=11780, lato=11834, zig=(11790, 11791, 11792), gonio=(7597, 7596, 11850), sega=(7594, 7617, 11902), zigsu=(7603, 11787), conca=(11907, 11765), sopD=7006, sopM=6996, sopF=6982, orecchio=(7038, 11845, 7572), dorsoL=6940)      # punti della rete MPFB2 (lato sinistro; il destro si trova per specchio)
def scolpisci(N, oc, dove, us, M, cen):
    """porta la testa alle proporzioni di M senza rompere l'anatomia: pochi punti vanno dove devono, il resto li segue in modo morbido, cranio e nuca restano fermi. Larghezze a metà, quote dalla pupilla in giù, tutto in distanze fra le pupille"""
    from scipy.spatial import cKDTree
    R0 = Rete.ultima.V[us]; spec = cKDTree(R0).query(R0 * [-1, 1, 1])[1]; I = lambda n: [dove[k] for k in np.atleast_1d(SEGNI[n])]
    C = {l: cen(oc[l])[0] for l in 'lr'}; m0 = (C['l'][0] - C['r'][0]) / 2; ez = C['l'][2]; m = M.get('pupille', m0); P = 2 * m; K, D = [], []
    def va(i, dx=0, dy=0, dz=0, specchio=True):      # dx verso fuori, dy verso davanti, in metri
        for j, l in ((i, 1), (spec[i], -1)) if specchio and spec[i] != i else ((i, 0),): K.append(j); D.append([dx * l, -dy, dz])
    larg = lambda i: (abs(N[i, 0]) + abs(N[spec[i], 0])) / 2; quota = lambda i: (N[i, 2] + N[spec[i], 2]) / 2 - ez; u = lambda n: I(n)[0]
    altri = []      # occhi: si spostano interi
    for l, seg in (('l', 1), ('r', -1)):
        q = N - C[l]; v = np.where((np.hypot(q[:, 0], q[:, 2] * 1.5) < .021) & (q[:, 1] < .012))[0]; altri += [(j, [seg * (m - m0), 0, 0]) for j in v[::5]]; oc[l] = oc[l] + [seg * (m - m0), 0, 0]
    fermi = np.where((N[:, 2] > ez + .062) | (N[:, 1] > .045) | (N[:, 2] < ez - .175))[0]; cima = lambda j: M.get('cranio', .07) * N[j, 0] * float(liscio(ez + .012, ez + .055, N[j, 2])); altri += [(j, [cima(j), 0, 0]) for j in fermi[::9]]      # tempie e sommità più larghe: senza capelli la testa era un uovo
    dn, db, dm = -M['naso_z'] * P - quota(u('sottonaso')), -M['bocca_z'] * P - quota(u('angolo')), -M['mento_z'] * P - min(quota(u('fondo')), quota(u('sotto')) + .004); av = lambda k: M.get(k, 0) * P
    va(u('ala'), M['naso'] * P - larg(u('ala')), 0, dn); va(u('sottonaso'), dz=dn, dy=av('punta_avanti') * .4); va(u('punta'), dz=dn + av('punta_su'), dy=av('punta_avanti')); va(u('dorso'), dz=dn * .35, dy=av('dorso')); va(u('dorsoL'), dx=av('dorso_largo'), dz=dn * .4)
    va(u('angolo'), M['bocca'] * P - larg(u('angolo')), 0, db + av('angoli_su')); [va(u(k), dz=db + av(k)) for k in ('arco', 'labbro')]; va(u('solco'), dz=db * .75 + dm * .25)
    va(u('mento'), dz=dm * .85 + db * .15, dy=av('mento_avanti')); [va(u(k), dz=dm, dy=av('mento_avanti') * w) for k, w in (('bordo', 1), ('fondo', .7), ('sotto', .4))]; r = M['fondo'] * P / larg(u('spigolo')); va(u('spigolo'), larg(u('spigolo')) * (r - 1), av('mento_avanti') * .5, dm); va(u('spigolo2'), larg(u('spigolo2')) * (r - 1), av('mento_avanti') * .8, dm)
    G = np.mean([larg(i) for i in I('gonio')]); g = M['mandibola'] * P / G; [va(i, larg(i) * (g - 1), av('gonio_avanti'), dm * .55 + av('gonio_giu') * -1) for i in I('gonio')]; h = (g + r) / 2; [va(i, larg(i) * ((g * w + r * (1 - w)) - 1), 0, dm * z) for i, w, z in zip(I('sega'), (.75, .6, .45), (.75, .8, .85))]
    Z = max(larg(i) for i in I('zig')); z = M['zigomi'] * P / Z; [va(i, larg(i) * (z - 1)) for i in I('zig')]; [va(i, larg(i) * (z - 1) + av('zig_fuori') * .6, av('zig_fuori'), av('zig_su')) for i in I('zigsu')]; [va(i, larg(i) * ((z + g) / 2 - 1) - av('conca') * .5, -av('conca'), (dn + dm) * .3) for i in I('conca')]; [va(i, larg(i) * (z - 1) * .6) for i in I('orecchio')]
    for k, w in (('sopD', 0), ('sopM', 1), ('sopF', 2)): va(u(k), dz=(M['sopracciglia'][w]) * P, dy=M.get('arcata', (0, 0, 0))[w] * P)
    vicini = cKDTree(N[K]); altri = [(j, d) for j, d in altri if vicini.query(N[j])[0] > .007]; K += [j for j, _ in altri]; D += [d for _, d in altri]      # due punti attaccati con mete diverse strapperebbero la pelle
    K, pr = np.unique(np.array(K), return_index=True); D = np.array(D, float)[pr]; c = .012; f = lambda A, B: np.sqrt(((A[:, None] - B[None]) ** 2).sum(-1) + c * c); X = N[K]; k = len(K); A = np.zeros((k + 4, k + 4)); A[:k, :k] = -f(X, X) + np.eye(k) * M.get('morbido', 2e-4); A[:k, k] = 1; A[:k, k + 1:] = X; A[k:, :k] = A[:k, k:].T; w = np.linalg.solve(A, np.r_[D, np.zeros((4, 3))])
    N = N - f(N, X) @ w[:k] + w[k] + N @ w[k + 1:]; print('  misure in pupille: P', round(P * 1e3, 1), 'naso', round(larg(u('ala')) / P, 3)); return N, oc

# ---------------------------------------------------------------- la testa posata su quella del gioco
class Testa:
    def __init__(s, corpo, dati, lav, ric=None):
        import bpy; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
        if ric is None: ric = {}; exec(open(QUI + '/ricetta.py').read(), ric)
        s.corpo, s.lav = corpo, lav; R = Rete(dati, lav); B = partenza(corpo, dati, lav); P0, us, F = B['P'], B['us'], B['F']; dove = {int(i): k for k, i in enumerate(us)}; sesso, razze, forme, kw = ric['TESTE'][corpo]; X = R.componi(sesso, razze, forme, **kw); Pc = X[us]
        # il cranio e le orecchie fanno da appoggio: stessa scala in ogni verso, giro solo attorno all'asse delle orecchie. Gli occhi restano alla loro quota
        x, y, z = P0.T; w = liscio(1.70, 1.74, z) * np.where(y < -.06, .25, 1) + .6 * (z > 1.67) * (np.abs(x) > .068) * (y > -.06) + 1e-9; w = w / w.sum(); a, b = (w[:, None] * Pc).sum(0), (w[:, None] * P0).sum(0); K = (w[:, None] * (Pc - a)[:, 1:]).T @ (P0 - b)[:, 1:]; t = np.arctan2(K[0, 1] - K[1, 0], K[0, 0] + K[1, 1]); c, n = np.cos(t), np.sin(t); G = np.array([[1, 0, 0], [0, c, -n], [0, n, c]]); Q = (Pc - a) @ G.T; k = (w[:, None] * Q * (P0 - b)).sum() / (w[:, None] * Q * Q).sum() * ric.get('MISURE', {}).get(corpo, {}).get('scala', 1); posa = lambda p: (p - a) @ G.T * k + b
        N = posa(Pc); vec = B['occhi'].item(); s.cen = lambda v: ((v.max(0) + v.min(0)) / 2, np.ptp(v[:, 0]) / 2); oc = {l: posa(X[np.unique(R.F[R.G == f'helper-{l}-eye'])]) for l in 'lr'}; s.ov = {l: np.asarray(vec[f'helper-{l}-eye'][0]) for l in 'lr'}; giu = np.mean([s.cen(oc[l])[0][2] - s.cen(s.ov[l])[0][2] for l in 'lr']); N = N - [0, 0, giu]; oc = {l: v - [0, 0, giu] for l, v in oc.items()}
        if abs(t) > .05: oc = {l: v - [0, 0, s.cen(v)[1] * 1.45 * np.sin(t)] for l, v in oc.items()}      # se la testa si piega molto per posarsi, anche lo sguardo si piega: se no l'iride finiva sotto la palpebra di sopra
        if corpo in ric.get('GRANDE', {}):      # occhi, naso e bocca più grandi dentro la stessa testa: si allargano da in mezzo agli occhi e sfumano verso orecchie e cranio
            sx, sz, sb = ric['GRANDE'][corpo]; q0 = np.array([0, -.085, s.cen(oc['l'])[0][2]]); bz = np.mean([N[dove[i]][2] for i in ANGOLI])
            def largo(p):
                g = liscio(.030, .075, q0[2] - p[:, 2]); peso = liscio(0, 1, (.088 - .034 * g - np.abs(p[:, 0])) / (.048 - .012 * g)) * liscio(-.030, -.075, p[:, 1]) * liscio(.050, .018, p[:, 2] - q0[2]); d = (p - q0) * [sx - 1, (sz - 1) * .5, sz - 1] * peso[:, None]
                d[:, 0] += p[:, 0] * (sb - 1) * np.exp(-((p[:, 2] - bz) / .012) ** 2) * liscio(.050, .020, np.abs(p[:, 0])) * liscio(-.075, -.095, p[:, 1]); return p + d
            N = largo(N); oc = {l: (lambda o: largo(o[0][None])[0] + (v - o[0]) * (sx + sz) / 2 + [0, max(0, (sx + sz) / 2 - 1.08) * o[1] * 1.1, 0])(s.cen(v)) for l, v in oc.items()}      # più grandi ma non più sporgenti: se no il globo usciva dalla palpebra di sotto
        if corpo in ric.get('MISURE', {}): N, oc = scolpisci(N, oc, dove, us, ric['MISURE'][corpo], s.cen)
        s.oc = oc; P1 = P0 + (N - P0) * (liscio(1.535, 1.60, P0[:, 2]) * liscio(.150, .085, np.abs(P0[:, 0])))[:, None]
        def dividi(P, tipo):
            me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 2; m.subdivision_type = tipo; m.use_limit_surface = False
            d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = np.zeros(len(d.vertices) * 3); d.vertices.foreach_get('co', V); f = np.array([list(p.vertices) for p in d.polygons]); bpy.data.objects.remove(o); return V.reshape(-1, 3), f
        s.L0, f = dividi(P0, 'SIMPLE'); S1, _ = dividi(P1, 'CATMULL_CLARK'); s.f = f; fq = np.r_[f[:, [0, 1, 2]], f[:, [0, 2, 3]]]; T1 = fq[(np.abs(S1[fq][:, :, 0]) < .06).all(1) & (S1[fq][:, :, 2] > 1.63).all(1) & (S1[fq][:, :, 2] < 1.73).all(1)]
        S1, s.bocca = chiudi(S1, T1, float(np.mean([P1[dove[i]][2] for i in ANGOLI]))); S1 = spiana(S1, f, s.bocca); fn = np.cross(S1[fq[:, 1]] - S1[fq[:, 0]], S1[fq[:, 2]] - S1[fq[:, 0]]); s.N1 = np.zeros_like(S1); [np.add.at(s.N1, fq[:, j], fn) for j in range(3)]; s.N1 /= np.linalg.norm(s.N1, axis=1)[:, None] + 1e-15
        s.S1 = S1; s.DS = (S1 - s.L0) * liscio(1.52, 1.56, s.L0[:, 2])[:, None]; s.ts = fq[(s.L0[fq][:, :, 2] > 1.5).all(1) & (np.abs(s.L0[fq][:, :, 0]) < .16).all(1)]; s.bv = BVHTree.FromPolygons(s.L0.tolist(), s.ts.tolist()); u = np.unique(s.ts); s.kd = KDTree(len(u)); [s.kd.insert(s.L0[i], int(i)) for i in u]; s.kd.balance()
        s.orlo = [float(np.mean([S1[dove[i]][2] for i in q])) for q in (ORLO_SU, ORLO_GIU)]; print(corpo, 'scala', round(k, 4), 'giro', round(np.degrees(t), 2)); s.celle = None; np.savez(f'{lav}/sposta_{corpo}.npz', da=s.L0[u], di=s.DS[u])      # per attacca.py
    def _bari(s, h):
        from mathutils import Vector; from mathutils.geometry import barycentric_transform
        t = s.ts[h[2]]; return t, np.array(barycentric_transform(h[0], *[Vector(s.L0[j]) for j in t], Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))))[:, None]
    def punto(s, x, z):
        """dove va il punto della pelle che nella testa di partenza si vede da davanti a x, z"""
        from mathutils import Vector
        h = s.bv.ray_cast(Vector((x, -.4, z)), Vector((0, 1, 0))); t, bc = s._bari(h); return np.array(h[0]) + (s.DS[t] * bc).sum(0)
    def porta(s, v, fo, capo, uv):
        """v: i punti di un pezzo di rete (metri, x di lato, y in alto, z avanti) come stanno sulla testa di partenza -> punti e normali nuovi, e che cosa è ognuno: 0 fermo, 1 pelle, 2 vicino alla pelle, 3 occhio"""
        from mathutils import Vector; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        q = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); _, g = np.unique(np.round(v * 2e4).astype(int), axis=0, return_inverse=True); g = g.ravel(); e = g[fo]; n = g.max() + 1; _, cc = connected_components(coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 2]])), shape=(n, n))); cv = cc[g]; quanti = np.bincount(cv, minlength=cc.max() + 1); nq, nn, tipo = q.copy(), np.full_like(q, np.nan), np.zeros(len(q), int); pezzi = {k: np.where(cv == k)[0] for k in np.unique(cv)}
        viso = [k for k, I in pezzi.items() if q[I, 2].max() > 1.770 and q[I, 2].min() < 1.6]; viso = [max(viso, key=lambda k: quanti[k])] if viso else []
        for k, I in pezzi.items():      # i pezzi di pelle del collo staccati dal viso seguono la stessa regola
            J = I[q[I, 2] > 1.52]
            if k not in viso and len(J) > 3 and q[J, 2].max() < 1.70 and np.mean([s.bv.find_nearest(Vector(q[i]))[3] < .0015 for i in J[::max(1, len(J) // 40)]]) > .7: viso.append(k)
        # nelle reti più semplici testa e collo sono staccati: si riconoscono dal posto nell'immagine che avevano nella prima
        cella = np.floor(uv * 96).astype(int) @ [1000, 1]; stoffa = quanti > 400
        if s.celle is None: s.celle = set(cella[np.isin(cv, viso)]), set(cella[stoffa[cv] & ~np.isin(cv, viso)])
        else:
            for k, I in pezzi.items():
                if k in viso or q[I, 2].max() < 1.52: continue
                in_ = lambda C: np.mean([c in C for c in cella[I]])
                if in_(s.celle[0]) > .6 and len(I) > 12 and np.ptp(q[I, 2]) > .035 and np.median([s.bv.find_nearest(Vector(q[i]))[3] for i in I[::max(1, len(I) // 40)]]) < .003: viso.append(k)
                elif in_(s.celle[1]) > .6: stoffa[k] = True
        vis = np.isin(cv, viso); fn = np.cross(q[fo[:, 1]] - q[fo[:, 0]], q[fo[:, 2]] - q[fo[:, 0]]); gn = np.zeros((n, 3)); [np.add.at(gn, g[fo[:, j]], fn) for j in range(3)]; gn = gn[g]; gn /= np.linalg.norm(gn, axis=1)[:, None] + 1e-12; fuso = liscio(1.535, 1.60, q[:, 2]) * liscio(.150, .085, np.abs(q[:, 0]))
        for i in np.where((q[:, 2] >= 1.52) & (np.abs(q[:, 0]) <= .15) & (capo >= .02))[0]:
            h = s.bv.find_nearest(Vector(q[i])); di = h[3]
            if vis[i] and di > 2e-4:
                H = [a for a in s.bv.find_nearest_range(Vector(q[i]), di + .004) if np.dot(a[1], gn[i]) > .3]      # attorno alle labbra la pelle più vicina può essere quella dell'altro labbro
                if H: h = min(H, key=lambda a: a[3]); di = h[3]
            if di < (.03 if vis[i] else .0012):
                t, bc = s._bari(h); nq[i] = (q[i] + (np.array(h[0]) - q[i]) * fuso[i] if vis[i] else q[i]) + (s.DS[t] * bc).sum(0); nn[i] = (s.N1[t] * bc).sum(0); tipo[i] = 1
            else:      # la stoffa segue la testa da lontano, senza l'impronta del naso; ciglia e legacci seguono i punti più vicini
                K = s.kd.find_n(Vector(q[i]), 260)[::4] if stoffa[cv[i]] else s.kd.find_n(Vector(q[i]), 24); w = np.array([1 / (a[2] ** 2 + (.35 * di) ** 2 + 1e-9 + (1.4e-4 if stoffa[cv[i]] else 0)) for a in K]); nq[i] = q[i] + (s.DS[[a[1] for a in K]] * w[:, None]).sum(0) / w.sum() * liscio(.09, .05, di); tipo[i] = 2
        for k, I in pezzi.items():      # i globi degli occhi si muovono tutti d'un pezzo; la calotta si apre, se no all'angolo dell'occhio si vedeva il vuoto
            lo, hi = q[I].min(0), q[I].max(0)
            if lo[2] > 1.722 and hi[2] < 1.775 and hi[1] < -.078 and lo[0] * hi[0] > 0 and hi[2] - lo[2] > .02 and len(I) > 3:
                l = 'l' if lo[0] > 0 else 'r'; (c0, r0), (c1, r1) = s.cen(s.ov[l]), s.cen(s.oc[l]); u = q[I] - c0; r = np.linalg.norm(u, axis=1); th = np.arccos(np.clip(-u[:, 1] / r, -1, 1)); t2 = th + .55 * liscio(.55, 1.22, th); la = np.hypot(u[:, 0], u[:, 2]) + 1e-9; d = np.stack([u[:, 0] / la * np.sin(t2), -np.cos(t2), u[:, 2] / la * np.sin(t2)], 1); nq[I] = c1 + [-.0004 * np.sign(c1[0]), -.0006, 0] + d * r[:, None] * (r1 / r0) * 1.045; nn[I] = d; tipo[I] = 3
        gira = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); return gira(nq), gira(nn), tipo
    def segni(s, V, F, tipo, uv, colori):
        """i trentadue numeri del viso per opaco.ts, in metri, misurati sulla testa finita (V, F, tipo: la rete del gioco nel livello più fine)"""
        from mathutils import Vector; from mathutils.bvhtree import BVHTree
        q = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); T = F[np.isin(tipo[F], (1, 3)).all(1)]; oc = (tipo[T] == 3).all(1); bv = BVHTree.FromPolygons(q.tolist(), T.tolist()); c, _ = s.cen(s.oc['l']); m, bordi = [], []      # bordi: l'orlo della palpebra di sopra, dove nascono le ciglia (chiome.py)
        for l in (1, -1):      # quanto occhio si vede: i due angoli, la palpebra di sopra
            xs, zs = np.arange(c[0] - .024, c[0] + .024, .0005), np.arange(c[2] - .012, c[2] + .012, .0003); A = np.array([[(lambda h: h[2] is not None and oc[h[2]])(bv.ray_cast(Vector((l * x, -.4, z)), Vector((0, 1, 0)))) for z in zs] for x in xs]); I = np.where(A.sum(1) > 1)[0]; z = lambda i: zs[A[i]].mean(); bordi.append([[float(l * xs[i]), float(bv.ray_cast(Vector((l * xs[i], -.4, zs[A[i]].max() + .0005)), Vector((0, 1, 0)))[0][1]), float(zs[A[i]].max() + .0003)] for i in I]); m.append([xs[I[0]], xs[I[-1]], z(I[1]), z(I[-2]), zs[A[np.argmin(np.abs(xs - c[0]))]].max(), zs[A[np.argmin(np.abs(xs - c[0]))]].min()])
        a, b, za, zb, su, giu = np.mean(m, 0); json.dump(bordi, open(f'{s.lav}/ciglia_{s.corpo}.json', 'w')); donna = s.corpo.endswith('_f'); sottili = .80 if s.corpo == 'sciamana_f' else .93 if donna else .84; naso, mento = s.punto(0, 1.699 if donna else 1.696)[2], s.punto(0, 1.638)[2]; meta, zf, k = s.bocca; iri, pelle, sop, alto, capelli = colori; labbra = [0, 0, 0, 0] if s.corpo in MASCHERA else [meta, (s.orlo[0] - zf) * sottili, (zf - s.orlo[1]) * sottili, k]; I = tipo == 3
        # sopracciglia: millimetri dalla palpebra di sopra, dove la testa di partenza le ha dipinte più dove va la pelle; sop dà il disegno
        sx = [a + (b - a) * t for t in (sop['da'], sop['a'])]; q4 = [su + z / 1e3 for z in sop['quote']]
        r = [round(float(y), 5) for y in [(a + b) / 2, (za + zb) / 2 + .0008, (zb - za) / (b - a), naso, zf, mento, iri[0], iri[1], c[0], c[2] - .00045, (su - c[2] + .00045) * 1e3, iri[2], uv[I, 0].min() - 3e-4, uv[I, 1].min() - 3e-4, uv[I, 0].max() + 3e-4, uv[I, 1].max() + 3e-4,
            *labbra, *pelle, alto / 1e3, *q4, *sx, 0, capelli]]; fx, fz = NARICI.get(s.corpo, (0, 0)); r[30] = round(round(fx * 1e4) * 10 + zf + fz, 4) if fx else 0; return r      # le narici in un numero solo: decimi di millimetro dal mezzo per dieci, più la quota

# quello che resta di ognuno: iride, pelle attorno alla bocca (misurata sull'immagine), linea del sopracciglio (millimetri sopra la palpebra, da dentro a fuori; dove comincia e finisce rispetto all'occhio) la sua metà altezza, il colore dei capelli (0 nero, .5 bruno, 1 argento)
COLORI = {
    'eclissario': ((.085, .060, .150), (.434, .227, .150), dict(da=-.20, a=1.30, quote=(3.0, 6.6, 11.0, 10.0)), 3.5, 1), 'sciamana': ((.095, .050, .022), (.550, .270, .159), dict(da=-0.14, a=1.28, quote=(4.3, 6.8, 10.4, 9.0)), 4.0, .5), 'ninja': ((.045, .085, .060), (.319, .150, .085), dict(da=-.20, a=1.28, quote=(3.6, 6.8, 10.8, 9.8)), 3.6, 0),
    'guerriero': ((.105, .060, .030), (.43, .22, .14), dict(da=-.24, a=1.32, quote=(.4, 4.6, 10.0, 9.6)), 4.3, 0), 'guerriera': ((.120, .070, .034), (.45, .24, .16), dict(da=-.10, a=1.26, quote=(3.8, 7.4, 11.4, 10.0)), 2.4, 0),
    'eclissario_f': ((.120, .060, .175), (.451, .238, .156), dict(da=-.10, a=1.26, quote=(5.6, 8.4, 11.4, 9.8)), 2.3, 1), 'sciamana_f': ((.140, .070, .025), (.550, .267, .159), dict(da=-.10, a=1.24, quote=(8.0, 9.5, 10.0, 7.8)), 2.2, .5), 'ninja_f': ((.050, .110, .075), (.328, .156, .089), dict(da=-.10, a=1.24, quote=(4.0, 7.0, 10.4, 9.6)), 2.4, 0)}
NARICI = {'eclissario': (.0082, .0258), 'sciamana': (.0083, .0252), 'eclissario_f': (.0063, .0196), 'sciamana_f': (.0067, .0206), 'guerriero': (.0083, .0252), 'guerriera': (.0070, .0220)}      # centro delle narici, dal mezzo e sopra la bocca: misurate sulle foto del gioco
MASCHERA = ('ninja', 'ninja_f')      # la bocca sta sotto la maschera: non si disegna
if __name__ == '__main__':
    if sys.argv[1] == '--partenza': fai_partenza(*sys.argv[2:5]); sys.exit()
    dati, lav, corpo, *file = sys.argv[1:]; import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); t = Testa(corpo, dati, lav); segni = None
    for f in file:
        d = json.load(open(f)); O = []
        for p in d['pezzi']:
            v = np.array(p['v'], float).reshape(-1, 3); F = np.array(p['f'], int).reshape(-1, 3); uv = np.array(p['uv'], float).reshape(-1, 2); a, n, tipo = t.porta(v, F, np.array(p['capo'], float), uv)
            if corpo in MASCHERA and not f.endswith('_l0.json'): q = tipo == 1; w = .004 * liscio(1.690, 1.674, a[q, 1]) * liscio(.03, .06, a[q, 2]); a[q] -= n[q] * w[:, None]      # nelle reti più semplici il mento bucava la maschera
            if corpo not in MASCHERA and not f.endswith('_l0.json'):      # con pochi punti le labbra lasciano di nuovo uno spiraglio
                q = np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1); T = F[(tipo[F] == 1).all(1) & (np.abs(q[F][:, :, 0]) < .06).all(1) & (q[F][:, :, 2] > 1.63).all(1) & (q[F][:, :, 2] < 1.73).all(1)]
                for giro in range(3):
                    try: r = chiudi(q, T, t.bocca[1], .0006, t.bocca)
                    except ValueError: break
                    q[tipo == 1] = r[tipo == 1]
                a = np.where((tipo == 1)[:, None], np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1), a); dentro = (tipo == 1) & (np.abs(a[:, 0]) < t.bocca[0]) & (np.abs(a[:, 1] - t.bocca[1]) < .009) & (a[:, 2] > .09) & (n[:, 2] < .35); n[dentro] = n[dentro] * [1, .5, 0] + [0, 0, .55]; n[dentro] /= np.linalg.norm(n[dentro], axis=1)[:, None]      # l'orlo interno delle labbra prende la luce di quello esterno
            O.append(dict(v=[None if k == 0 else x for x, k in zip(a.round(6).tolist(), tipo)], n=[None if x[0] != x[0] else x for x in n.round(4).tolist()]))
            if segni is None: segni = t.segni(a, F, tipo, uv, COLORI[corpo]); print('segni', segni)
            print(os.path.basename(f), 'pelle', int((tipo == 1).sum()), 'vicino', int((tipo == 2).sum()), 'occhi', int((tipo == 3).sum()))
        json.dump(O, open(f[:-5] + '_nuovo.json', 'w'))
    if segni: json.dump(segni, open(f'{lav}/segni_{corpo}.json', 'w'))
