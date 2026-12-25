"""Ricetta dei cinque paesani: corpo, abiti, capelli, atlanti dipinti, occlusione, anteprime e dati per il gioco.
Uso: python ricetta.py <cartella mpfb2> <cartella di lavoro> [--solo nome,nome] [--lato 2048] [--ao 24] [--viste f,t,viso] [--esporta 1] [--vive 1: solo le attività ampie e le camminate, senza dipingere; vuole i g_<nome>.glb già scritti]"""
import os, sys, time, math, pickle
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import bpy
import numpy as np
from PIL import Image
from geo import *
import vesti, sartoria, capelli, trama, disegni, studio
from corpo import Corpo; from posa import *; from persone import SCHEDE
NOMI = ['fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe', 'guardia', 'mercante_armi', 'passante_a', 'passante_b']
NUOVI = ['maestro_vie', 'capitano', 'saggio', 'stalliere']; MESTIERI = ['pescatore', 'minatore', 'gioielliere', 'allevatrice']      # hanno un quadro loro: --solo <nomi separati da virgola> --lato 1536
VOLTI = {'volto', 'mano', 'pelle', 'occhio', 'ciglia', 'capelli', 'capelli_grigi', 'capelli_tirati', 'capelli_tirati_grigi', 'capelli_crocchia', 'capelli_crocchia_grigi', 'chioma', 'chioma_grigia', 'barba_nera', 'barba_grigia', 'berretto', 'fascia_fronte', 'fascetta', 'fascetta_blu', 'oro_fine', 'bronzo', 'elmo', 'crine', 'paglia', 'pelle_fabbro'}
DENS = dict(mano=1.35, pelle=1.0, barba_nera=1.9, occhio=3.4, pelle_fabbro=1.15, bavero_oro=1.35, bavero_custode=1.25, bavero_mercante=1.25, stivale=.7, scarpa=.7, suola=.45, calzoni=.55, giubba=.85, lino_bruno=.8, gonna_maestro=.9, capelli=4.2, capelli_grigi=4.2, capelli_tirati=2.9, capelli_tirati_grigi=2.9, capelli_crocchia=2.2, capelli_crocchia_grigi=2.2, fascetta=1., fascetta_blu=1., chioma=1.0, chioma_grigia=1.0, barba_grigia=1.9, pagina=1.7, lume=1.5, cristallo=1.6, mantello=.62, mantellina=.95, secchio=.9, copertina=.8, taglio=.5, foglia=.5, filo_paglia=.4, berretto=1.2, asta=.45, ferro=1., acciaio=1.2)

# ------------------------------------------------------------------ dal triangolo al pixel
def raster(X, tri, val, H, W, soglia=-.02):
    """Interpola i valori dei vertici (n, k) sui pixel. Triangoli a gruppi di grandezza, tutti insieme."""
    a, b, c = X[tri[:, 0]], X[tri[:, 1]], X[tri[:, 2]]; lo = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int); hi = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int); D = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); K = (hi - lo).max(1); buoni = np.abs(D) > 1e-9; O = np.zeros((H, W, val.shape[1])); m = np.zeros((H, W), bool); u0 = 0
    for k in (4, 6, 9, 14, 24, 48, 96, 200, 420, 900, 2100):
        s = np.where(buoni & (K > u0) & (K <= k))[0]; u0 = k
        for q in (np.array_split(s, max(1, len(s) * k * k // 6_000_000 + 1)) if len(s) else []):
            gx, gy = np.meshgrid(np.arange(k), np.arange(k)); px = lo[q, 0][:, None] + gx.ravel()[None]; py = lo[q, 1][:, None] + gy.ravel()[None]; x = px + .5 - a[q, 0][:, None]; y = py + .5 - a[q, 1][:, None]; d = D[q][:, None]; u = (x * (c[q, 1] - a[q, 1])[:, None] - (c[q, 0] - a[q, 0])[:, None] * y) / d; v = ((b[q, 0] - a[q, 0])[:, None] * y - x * (b[q, 1] - a[q, 1])[:, None]) / d; ok = (u >= soglia) & (v >= soglia) & (u + v <= 1 - soglia) & (px >= 0) & (py >= 0) & (px < W) & (py < H)
            i, j = np.nonzero(ok); u, v = u[ok][:, None], v[ok][:, None]; t = tri[q[i]]; O[py[ok], px[ok]] = val[t[:, 0]] * (1 - u - v) + val[t[:, 1]] * u + val[t[:, 2]] * v; m[py[ok], px[ok]] = True
    return O, m
def allarga(O, m, n=40):
    """Riempie fuori dal contorno copiando dal vicino: la pittura non lascia bordi."""
    p = m.copy(); O = O.copy()
    for _ in range(n):
        if p.all(): break
        for ax, k in ((0, 1), (0, -1), (1, 1), (1, -1)):
            s = np.roll(p, k, ax); taglio = [slice(None)] * 2; taglio[ax] = 0 if k == 1 else -1; s[tuple(taglio)] = False; q = s & ~p; O[q] = np.roll(O, k, ax)[q]; p |= q
    return O
def tri_di(f): return np.array([t for q in f for t in (((q[0], q[1], q[2]), (q[0], q[2], q[3])) if len(q) == 4 else (q,))])
def normali_salde(v, f):
    """Normali lisce unendo i vertici nello stesso punto (cuciture invisibili)."""
    _, inv = np.unique(np.round(v, 5), axis=0, return_inverse=True); inv = inv.ravel(); t = tri_di(f); n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros((inv.max() + 1, 3)); [np.add.at(N, inv[t[:, i]], n) for i in range(3)]; return norm(N)[inv]
def rasterizza(p):
    x, y, w, h = p.rett; M = 6; H, W = h + 2 * M, w + 2 * M; S = V(w / p.dim[0], h / p.dim[1]); f = p.f[:p.nf] if hasattr(p, 'nf') else p.f; nv = getattr(p, 'nv', len(p.v)); N = normali_salde(p.v[:nv], f); at = [p.v, np.vstack([N, N])[:len(p.v)]]; ex = getattr(p, 'att', {}); at += [np.asarray(a, float).reshape(len(p.v), -1) for a in ex.values()]
    O, m = raster(p.uv * S + M, tri_di(f), np.hstack(at), H, W); O = allarga(O, m); p.P, p.N, p.maschera, p.M = O[..., :3], norm(O[..., 3:6]), m, M; p.A, o = {}, 6
    for k, a in ex.items(): n = np.asarray(a).reshape(len(p.v), -1).shape[1]; p.A[k] = O[..., o:o + n]; o += n
    if hasattr(p, 'fitta') and len(p.fitta[0]) > len(p.v):
        v, g, uv = p.fitta; O, m2 = raster((uv - p.uv0) * S + M, tri_di(g), np.hstack([v, normali_salde(v, g)]), H, W); O[~m2] = 0; O = allarga(np.where(m2[..., None], O, np.dstack([p.P, p.N])), m | m2); p.Pf, p.Nf = O[..., :3], norm(O[..., 3:6]); s = (p.Nf * p.N).sum(-1, keepdims=True); p.Nf = np.where(s < 0, -p.Nf, p.Nf)
def pittura(p, c, pezzi):
    H, W = p.P.shape[:2]; r = trama.R(p, p.P, p.maschera, W, H, p.ppm); r.ctx, r.pezzi, r.nor = c, pezzi, p.N; r.U -= p.M / p.ppm; r.V -= p.M / p.ppm; r.W, r.H = p.rett[2] / p.ppm, p.rett[3] / p.ppm; r.A = p.A; trama.CAMBIA.clear(); trama.CAMBIA.update(c.sch.get('colori', {})); trama.SEME[0] = (sum(map(ord, p.nome + c.nome)) * 7919) % 100000
    P, N = (p.Pf, p.Nf) if hasattr(p, 'Pf') else (p.P, p.N); s = max(2., .016 * p.ppm); r.piega = np.clip(((P - disegni.sfoca(P, s)) * N).sum(-1) / .0028, -2, 2) if p.mat not in VOLTI and min(H, W) > 24 else None
    d = trama.dipingi(r); k = p.ppm; gy, gx = np.gradient(d['h']); n = np.stack([-gx * k, gy * k, np.ones_like(gx)], -1)
    if hasattr(p, 'Pf'):      # le pieghe vere della simulazione, nello spazio tangente della maglia rada
        T = np.gradient(p.P, axis=1); T = norm(T - (T * p.N).sum(-1, keepdims=True) * p.N); B = -np.gradient(p.P, axis=0); B = B - (B * p.N).sum(-1, keepdims=True) * p.N; B = norm(B - (B * T).sum(-1, keepdims=True) * T); t = np.stack([(p.Nf * T).sum(-1), (p.Nf * B).sum(-1), np.maximum((p.Nf * p.N).sum(-1), .25)], -1); t = t / t[..., 2:]; t = np.clip(t, -1.6, 1.6); t = disegni.sfoca(t, .6); n[..., :2] += t[..., :2]
    return d, norm(n)

# ------------------------------------------------------------------ materiali e maglie di Blender (solo anteprima e cottura)
def imm(nome, a, cartella, colore):
    f = os.path.join(cartella, nome + '.png'); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f); i = bpy.data.images.load(f, check_existing=False); i.name = nome; i.colorspace_settings.name = 'sRGB' if colore else 'Non-Color'; return i
def materiale(nome, bc, nn, orm, alfa):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; k = lambda i: (lambda t: (setattr(t, 'image', i), t)[1])(n.nodes.new('ShaderNodeTexImage')); a, o, q = k(bc), k(orm), k(nn); s = n.nodes.new('ShaderNodeSeparateColor'); nm = n.nodes.new('ShaderNodeNormalMap')
    mx = n.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .55; n.links.new(a.outputs[0], mx.inputs['A']); n.links.new(s.outputs[0], mx.inputs['B']); n.links.new(mx.outputs['Result'], b.inputs['Base Color'])
    n.links.new(o.outputs[0], s.inputs[0]); n.links.new(s.outputs[1], b.inputs['Roughness']); n.links.new(s.outputs[2], b.inputs['Metallic']); n.links.new(q.outputs[0], nm.inputs['Color']); n.links.new(nm.outputs[0], b.inputs['Normal'])
    if alfa: r = n.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .5; n.links.new(a.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Alpha'])
    m.use_backface_culling = not alfa; return m
def dati_maglia(pezzi, lato):
    """Vertici per angolo di faccia già uniti: posizioni, normali, uv, pesi, gruppo (v = volti, a = abiti; m = ritagliato)."""
    R = {}
    for p in pezzi:
        x, y, w, h = p.rett; u = np.stack([(p.uv[:, 0] / p.dim[0] * w + x) / lato, (p.uv[:, 1] / p.dim[1] * h + y) / lato], 1); N = normali_angoli(p.v, p.f, p.angolo) if 'N' not in p.extra else np.array([p.extra['N'][i] for q in p.f for i in q]); R.setdefault(p.gr + ('m' if p.alfa or p.doppia else ''), []).append((p, u, N))
    return R
def maglia(nome, R, mats):
    v, f, uv, N, mi, o, dietro = [], [], [], [], [], 0, []
    for k, l in R.items():
        for p, u, n in l: v.append(p.v); dietro += [int(p.gemello is not None or i >= getattr(p, 'nf', 1 << 30)) for i, q in enumerate(p.f) for _ in q]; f += [tuple(i + o for i in q) for q in p.f]; uv += [(u[i][0], 1 - u[i][1]) for q in p.f for i in q]; N.append(n); mi += [list(R).index(k)] * len(p.f); o += len(p.v)
    me = bpy.data.meshes.new(nome); me.from_pydata(np.vstack(v).tolist(), [], f); ul = me.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv', np.array(uv, np.float32).ravel()); u2 = me.uv_layers.new(name='cottura'); u2.data.foreach_set('uv', np.array([(q[0] + 4 * k, q[1]) for q, k in zip(uv, dietro)], np.float32).ravel()); me.uv_layers.active = ul; ul.active_render = True; me.polygons.foreach_set('material_index', mi); me.shade_smooth(); N = np.vstack(N)
    if len(me.polygons) != len(f): raise RuntimeError('facce perse')
    me.normals_split_custom_set(N.tolist()); [me.materials.append(mats[k]) for k in R]; ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob); return ob

# ------------------------------------------------------------------ persona
def muscoli(c, p):
    """Rilievo dei muscoli: quanto la pelle sporge rispetto a sé stessa lisciata."""
    N = normali_vertici(c.v, c.f); a = ((c.v - liscia(c.v, c.f, 14, .5)) * N).sum(1); b = ((c.v - liscia(c.v, c.f, 4, .5)) * N).sum(1); p.att['mu'] = np.stack([a, b], 1)[p.dal_corpo]
def leggi_muscoli(r): m = disegni.sfoca(r.A['mu'], .011 * r.ppm) * V(1.15, 1.5); a, b = m[..., 0], m[..., 1]; return dict(h=a * .55 + b * .8, ombra=np.clip(-a / .0045, 0, 1) * .55 + np.clip(-b / .0018, 0, 1) * .45, luce=np.clip(a / .005, 0, 1))
def nascosti(c, pz):
    """Via i triangoli che non si vedranno mai: cuoio capelluto sotto la capigliatura, capelli sotto il cappello."""
    T = c.capo; su = {'berretto': .072, 'elmo': .062, 'cappello': .070}; q = [su[p.nome] for p in pz if p.nome in su]
    for p in pz:
        if p.nome not in ('testa', 'volto', 'cuffia'): continue
        L = T.riposo(p.v)
        if p.nome == 'cuffia': via = L[:, 2] > T.ez + q[0] if q else np.zeros(len(L), bool)
        else: ph = np.arctan2(L[:, 0], -(L[:, 1] - T.cy)); via = L[:, 2] - c.linea_capelli(ph) > .024
        p.f = [f for f in p.f if not all(via[i] for i in f)]
def camicia_nascosta(c, pz):
    """Via la camicia, il colletto e la pelle del collo che nessuno può vedere: da lontano spuntavano dal petto."""
    from mathutils import Vector; sotto = [p for p in pz if p.nome in ('camicia', 'collo') or p.nome.startswith('colletto')]; so = [p for p in pz if p not in sotto and p.nome not in ('testa', 'volto') and p.gr == 'a']
    if not so: return
    V0, F0, o = [], [], 0
    for p in so: V0.append(p.v); F0 += [tuple(i + o for i in q) for q in p.f]; o += len(p.v)
    t = bvh(np.vstack(V0), F0); D = [norm(V(*q)) for q in ((0, -1, .1), (.6, -1, .3), (-.6, -1, .3), (0, -.7, 1), (1, -.2, .6), (-1, -.2, .6), (0, .6, 1), (0, -.15, 1))]
    for p in sotto:
        vede = np.zeros(len(p.f), bool)
        for i, q in enumerate(p.f): m = p.v[list(q)].mean(0) + V(0, -.001, .001); vede[i] = any(t.ray_cast(Vector(m), Vector(d), .30)[0] is None for d in D)
        vv = np.zeros(len(p.v), bool); vv[[k for q, s in zip(p.f, vede) if s for k in q]] = True; p.f = [q for q in p.f if any(vv[k] for k in q)]
def persona(nome, dati):
    s = SCHEDE[nome]; c = Corpo(dati, s); c.nome = nome; c.in_posa(Solutore(c.ossa), s['posa']); pz = []; sartoria.ABITI[nome](c, pz); capelli.TESTE[nome](c, pz); c.muscoli_ = leggi_muscoli; nascosti(c, pz)
    for p in pz:
        p.gr = 'v' if p.mat in VOLTI else 'a'; p.dens = (DENS.get(p.mat, 1.) if p.mat in DENS else p.dens) * s.get('fitto', 1.)
        if hasattr(p, 'nf'): p.nv = len(p.v) // 2
        if p.mat == 'pelle_fabbro': muscoli(c, p); c.cap = {k: capezzolo(c, k) for k in 'lr'}
    camicia_nascosta(c, pz); palpebre(c, pz); chiudi_bocca(c, pz)
    return c, pz
def chiudi_bocca(c, pz):
    """Il labbro di sotto rientra dietro quello di sopra: dal taglio non si vede più né luce né vuoto. c.rima: la linea vera della bocca, per la pittura."""
    T = c.capo; m = vesti.facce_testa(c); a = {i for q, k in zip(c.f, m) if k for i in q}; b = {i for q, k in zip(c.f, m) if not k for i in q}; B = np.array(sorted(a & b)); P = c.v0[B]; B = B[(np.abs(P[:, 2] - c.bocca) < .02) & (np.abs(P[:, 0]) < .04) & (P[:, 1] < T.ey + .02)]; P = c.v0[B]; lar = np.abs(P[:, 0]).max(); su = {i: 0. for i in B}
    lati = [e for q, k in zip(c.f, m) if k for e in zip(q, q[1:] + q[:1])]; conta = {tuple(sorted(e)) for e in lati if e[0] in su and e[1] in su and (e[1], e[0]) not in set(lati)}; vic = {i: [] for i in B}; [(vic[x].append(y), vic[y].append(x)) for x, y in conta]
    A, Z_ = B[c.v0[B, 0].argmax()], B[c.v0[B, 0].argmin()]; archi = []       # il giro del taglio, diviso ai due angoli
    for via in vic[A]:
        q = [A, via]
        while q[-1] != Z_ and len(q) < 99: q.append([x for x in vic[q[-1]] if x != q[-2]][0])
        largo = set(q)
        for _ in range(4): largo |= {i for f, k in zip(c.f, m) if k and largo & set(f) for i in f if np.abs(c.v0[i, 0]) < .012 or i in largo}
        archi.append((c.v0[[i for i in largo if abs(c.v0[i, 0]) < .012], 2].mean(), q))
    archi.sort(key=lambda q: q[0]); s = {i: 0 for i in B}; s.update({i: -1 for i in archi[0][1][1:-1]}); s.update({i: 1 for i in archi[1][1][1:-1]}); g = lambda x: liscio(1., .80, np.abs(x) / lar); x = np.abs(P[:, 0]); o = np.argsort(x); c.rima = (x[o], np.convolve(np.pad(P[o, 2], 2, 'edge'), np.ones(5) / 5, 'valid'), lar)
    for p in pz:
        if p.nome != 'volto': continue
        L = T.riposo(p.v); L0 = L.copy()
        for i in B:
            j = np.linalg.norm(L0 - c.v0[i], axis=1) < 1e-5; k = float(g(c.v0[i, 0])); L[j] += V(0, -.0001, -.0004) * k if s[i] > 0 else V(0, .0016, .0009) * k if s[i] else 0.
        p.v = T.posa(L); print('  bocca', c.nome, 'sopra', sum(v > 0 for v in s.values()), 'sotto', sum(v < 0 for v in s.values()), 'mossi', int((np.abs(L - L0).max(1) > 1e-6).sum()), flush=True)
def palpebre(c, pz):
    """La palpebra di sopra ha un osso suo, al centro dell'occhio: nel gioco si batte. Si segna di quanto deve girare per chiudersi."""
    T = c.capo; giri = []
    for k in 'lr':
        for p in pz:
            if p.nome not in ('volto', 'testa', 'ciglia_' + k): continue
            L = T.riposo(p.v) - T.oc[k]; a = np.degrees(np.arctan2(L[:, 2], -L[:, 1])); d = np.linalg.norm(L, axis=1); w = np.ones(len(L)) if p.nome.startswith('ciglia') else liscio(2., 9., a) * liscio(84., 50., a) * liscio(.0205, .0165, d) * (L[:, 1] < 0)
            if w.max() < .01: continue
            if p.nome == 'volto': m = (np.abs(L[:, 0]) < .004) & (d < .0165) & (L[:, 1] < 0); giri.append((a[m & (a > 4)].min() if (m & (a > 4)).any() else 25.) - (a[m & (a < 0)].max() if (m & (a < 0)).any() else -18.))
            w = np.minimum(w, p.pesi['head']); p.pesi = {**p.pesi, 'head': p.pesi['head'] - w, 'palpebra_' + k: w}
    c.palpebra = float(np.radians(np.mean(giri))) if giri else 0.; print('  palpebre', c.nome, [round(float(x), 1) for x in giri], flush=True)
def capezzolo(c, k):
    g = 1 if k == 'l' else -1; S, Z = c.ossa['spine_03'][1], c.ossa['neck_01'][1]; C = c.centro(1.25); h = c.t.ray_cast(Vector((C[0] + g * .098, C[1] - .5, Z[2] - .185)), Vector((0, 1, 0)), 1.); return np.array(h[0])
T_ = lambda p: sum(len(q) - 2 for q in p.f)
PELLE_K = 1
def atlanti(gente, lato, lav, sfx=''):
    out = {}
    for g in 'va':
        l = [(c, p, pz) for c, pz in gente for p in pz if p.gr == g]; pp = [p for _, p, _ in l]
        for p in pp: p.uv0 = p.uv.min(0)
        k = impacchetta(pp, lato); print(g, 'pixel/m', round(k), 'pezzi', len(pp)); C = np.zeros((lato, lato, 3)); Nn = np.zeros((lato, lato, 3)); Nn[..., 2] = 1; O = np.ones((lato, lato, 3)); O[..., 2] = 0; A = np.ones((lato, lato))
        for p in pp:
            if p.gemello is not None: p.dim = p.gemello.dim
        print({c.nome + ':' + p.nome: [p.rett[2], p.rett[3]] for c, p, _ in sorted(l, key=lambda q: -q[1].rett[2] * q[1].rett[3])[:14]})
        for c, p, pz in l:
            if p.gemello is not None: continue
            t = time.time(); rasterizza(p); d, n = pittura(p, c, pz); x, y, w, h = p.rett; M = p.M; s = np.s_[max(0, y - M):min(lato, y + h + M), max(0, x - M):min(lato, x + w + M)]; o = np.s_[max(0, M - y):, max(0, M - x):]; q = lambda a: a[o][:s[0].stop - s[0].start, :s[1].stop - s[1].start]
            C[s] = q(np.clip(d['c'], .012, .90)); Nn[s] = q(n); O[s] = q(np.stack([np.ones(d['h'].shape), np.clip(d['r'], .06, 1), np.clip(d['m'], 0, 1)], -1)); A[s] = q(d['a']) if 'a' in d else 1; p.velo = (s, q(d['velo'])) if 'velo' in d else None
            if time.time() - t > 2: print('  lento', c.nome, p.nome, round(time.time() - t, 1))
            for z in ('P', 'N', 'Pf', 'Nf', 'A'): p.__dict__.pop(z, None)
        out[g] = [C, A, Nn, O]
    return out
def cuoci(ob, mats, lato, camp):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = camp; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .20; R = {}
    for g in 'va': R[g] = bpy.data.images.new('ao_' + g, lato, lato); R[g].generated_color = (1, 1, 1, 1)
    nodi = []
    for k, m in mats.items(): t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = R[k[0]]; m.node_tree.nodes.active = t; nodi.append((m, t))
    [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; ob.data.uv_layers.active = ob.data.uv_layers['cottura']; bpy.ops.object.bake(type='AO', margin=6, use_clear=False); ob.data.uv_layers.active = ob.data.uv_layers['UVMap']; out = {g: np.array(R[g].pixels[:]).reshape(lato, lato, 4)[::-1, :, 0] for g in 'va'}
    [m.node_tree.nodes.remove(t) for m, t in nodi]; [bpy.data.images.remove(i) for i in R.values()]; return out
VISTE = {'ms': (-10, 0, .26, 'middle_01_l'), 'md': (-35, 0, .26, 'middle_01_r'), 'mt': (60, 0, .26, 'middle_01_l'), 'pp': (25, .05, .45, 'foot_l'), 'go': (8, 0, .42, 'neck_01'), 'sl': (50, 1.35, .9, None), 'f': (0, .95, 2.05, None), 't': (35, .95, 2.05, None), 'l': (90, .95, 2.05, None), 'd': (180, .95, 2.05, None), 'r': (-40, .95, 2.05, None), 'b': (12, 1.28, .85, None), 'bd': (180, 1.3, .9, None), 'viso': (0, .055, .34, 'head'), 'viso3': (42, .055, .34, 'head'), 'visol': (90, .055, .36, 'head'), 'nuca': (160, .055, .40, 'head'), 'p': (30, .2, .7, None), 'v': (0, 1.0, .6, None)}
def anteprima(gente, obs, viste, lav, w=560, h=780):
    import subprocess; M = os.path.join(lav, '..', 'g', 'mont.py'); studio.allestisci(24); T = [n for n in viste]
    for (c, pz), ob in zip(gente, obs):
        fs = []
        for o in obs: o.hide_render = o is not ob
        for k in T: a, z, am, osso = VISTE[k]; H = c.ossa[osso][1] if osso else V(*c.centro(1.1), 0); f = os.path.join(lav, f'a_{c.nome}_{k}.png'); studio.scatta(f, (H[0], H[1], H[2] + z), am, az=a, w=w, h=h); fs.append(f)
        ncol = min(4, len(fs)); I = [Image.open(f) for f in fs]; F = Image.new('RGB', (w * ncol, h * math.ceil(len(I) / ncol))); [F.paste(i, ((j % ncol) * w, j // ncol * h)) for j, i in enumerate(I)]; F.save(os.path.join(lav, f'A_{c.nome}.png'))
if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], os.path.abspath(a[1]); os.makedirs(lav, exist_ok=True); solo = opt['solo'].split(',') if 'solo' in opt else NOMI; lato = int(opt.get('lato', 2048 if 'solo' not in opt else 1024)); t0 = time.time(); trama.CARTELLA[0] = dati; vesti.MEMORIA[0] = os.path.join(lav, 'memoria'); os.makedirs(vesti.MEMORIA[0], exist_ok=True); sfx = '' if 'solo' not in opt else '_' + solo[0]
    bpy.ops.wm.read_factory_settings(use_empty=True); gente = []
    for n in solo: gente.append(persona(n, dati)); print(n, 'forma', round(time.time() - t0, 1), 's; triangoli', sum(map(T_, gente[-1][1])), {p.nome: T_(p) for p in gente[-1][1] if T_(p) > 400}, flush=True)
    if opt.get('vive'):
        import esporta, mosse, mosse_vive; mosse.ANIM[0] = opt.get('anim', os.path.join(lav, 'anim')); [esporta.scrivi_vive(c, lav, mosse_vive.tutte(mosse.Attore(c))) for c, _ in gente]; sys.exit(0)
    at = atlanti(gente, lato, lav, sfx); print('pittura', round(time.time() - t0, 1), 's', flush=True); mats, I = {}, {}
    salva = lambda g: [imm(f'paesani_{g}{sfx}_bc', np.dstack([at[g][0], at[g][1]]), lav, True), imm(f'paesani_{g}{sfx}_n', at[g][2] * .5 + .5, lav, False), imm(f'paesani_{g}{sfx}_orm', at[g][3], lav, False)]
    for g in 'va': I[g] = salva(g); mats[g] = materiale('paesani_' + g, *I[g], False); mats[g + 'm'] = materiale('paesani_' + g + '_ritaglio', *I[g], True)
    obs, RR = [], []
    for c, pz in gente: R = dati_maglia(pz, lato); RR.append(R); obs.append(maglia(c.nome, R, mats))
    na = int(opt.get('ao', 24))
    if na:
        for ob, R in zip(obs, RR):
            for o in obs: o.hide_render = o is not ob
            q = cuoci(ob, {k: mats[k] for k in R}, lato // 2, na)
            for g in 'va': z = np.clip(disegni.ridim(disegni.sfoca(q[g], .8), lato, lato), 0, 1); at[g][3][..., 0] = np.minimum(at[g][3][..., 0], .22 + .78 * z)
        for c, pz in gente:      # le ciocche si coprono a vicenda e uscivano nere: lì l'ombra cotta conta la metà
            for p in pz:
                if p.gr == 'v' and p.gemello is None and p.mat.startswith(('capelli', 'chioma', 'barba')): x, y, w, h = p.rett; o = at['v'][3][y:y + h, x:x + w, 0]; o[:] = .55 + .45 * o
                if getattr(p, 'velo', None): s, ve = p.velo; o = at['v'][3][s + (0,)]; o[:] = o + (1 - o) * ve
        for g in 'va': Image.fromarray((np.clip(at[g][3], 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, f'paesani_{g}{sfx}_orm.png')); I[g][2].reload()
        print('occlusione', round(time.time() - t0, 1), 's', flush=True)
    if opt.get('viste'): anteprima(gente, obs, opt['viste'].split(','), lav); print('viste', round(time.time() - t0, 1), 's', flush=True)
    if opt.get('esporta'):
        import esporta, mosse; mosse.ANIM[0] = opt.get('anim', os.path.join(lav, 'anim')); [esporta.persona(c, pz, R, lav) for (c, pz), R in zip(gente, RR)]; print('fine', round(time.time() - t0, 1), 's')
