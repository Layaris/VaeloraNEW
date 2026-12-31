"""Ricetta del Guerriero: da zero al file .blend e alle texture.
Uso: python -I ricetta.py <cartella mpfb2> <cartella di lavoro> [--lato 2048] [--ao 32]"""
import json, os, sys, time, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import bpy
import numpy as np
from PIL import Image
from mathutils import Vector
from geo import *
from trama import hx
import corpo, vestiti, busto, gambe, capelli, trama, disegni, pittura, tagli, fisionomia, ciuffi, volumi, volto_dipinto

def rasterizza(pezzi, lato):
    """Per ogni pezzo: posizione 3D di ogni pixel del suo rettangolo e maschera, più un margine riempito."""
    for p in pezzi:
        if p.gemello is not None: continue
        x, y, w, h = p.rett; M = 6; H, W = h + 2 * M, w + 2 * M; P = np.zeros((H, W, 3)); m = np.zeros((H, W), bool); Nm = np.zeros((H, W, 3)); at = np.concatenate([p.att[k] for k in p.att], 1) if p.att else np.zeros((len(p.v), 0)); At = np.zeros((H, W, at.shape[1])); X = np.stack([p.uv[:, 0] / p.dim[0] * w + M, p.uv[:, 1] / p.dim[1] * h + M], 1)
        for q in p.f:
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if len(q) == 4 else (q,):
                a, b, c = X[t[0]], X[t[1]], X[t[2]]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
                D = (b[0]-a[0]) * (c[1]-a[1]) - (c[0]-a[0]) * (b[1]-a[1])
                if abs(D) < 1e-9 or x1 <= x0 or y1 <= y0: continue
                gx = np.arange(x0, x1) + .5 - a[0]; gy = (np.arange(y0, y1) + .5 - a[1])[:, None]; u = (gx * (c[1]-a[1]) - (c[0]-a[0]) * gy) / D; v = ((b[0]-a[0]) * gy - gx * (b[1]-a[1])) / D; ok = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
                if not ok.any(): continue
                A, B, C = p.v[t[0]], p.v[t[1]], p.v[t[2]]; val = A + u[..., None] * (B - A) + v[..., None] * (C - A); P[y0:y1, x0:x1][ok] = val[ok]
                if at.shape[1]: A, B, C = at[t[0]], at[t[1]], at[t[2]]; At[y0:y1, x0:x1][ok] = (A + u[..., None] * (B - A) + v[..., None] * (C - A))[ok]; A, B, C = p.v[t[0]], p.v[t[1]], p.v[t[2]]
                Nm[y0:y1, x0:x1][ok] = norm(np.cross(B - A, C - A)); m[y0:y1, x0:x1] |= ok
        p.maschera = m.copy(); pieno = m.copy()
        for _ in range(40):      # allarga le posizioni fuori dal contorno, così la pittura non lascia bordi
            if pieno.all(): break
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                s = np.roll(pieno, (dy, dx), (0, 1)); 
                if dy == 1: s[0] = False
                if dy == -1: s[-1] = False
                if dx == 1: s[:, 0] = False
                if dx == -1: s[:, -1] = False
                k = s & ~pieno; P[k] = np.roll(P, (dy, dx), (0, 1))[k]; At[k] = np.roll(At, (dy, dx), (0, 1))[k]; pieno |= k
        p.Pmap, p.margine, p.Nmap = P, M, disegni.sfoca(Nm, 3); p.Amap, o = {}, 0
        for k, a in p.att.items(): p.Amap[k] = At[..., o:o + a.shape[1]]; o += a.shape[1]

def ascissa(r, p):
    """Lunghezza percorsa lungo il contorno (metri) nel punto del bordo più vicino: i chiodi restano tondi e a passo regolare anche negli angoli."""
    e = {}
    for q in p.f[:p.extra.get('dritto', len(p.f))]:
        for i in range(len(q)):
            a, b = q[i], q[(i + 1) % len(q)]
            if (b, a) in e: e.pop((b, a))
            else: e[(a, b)] = 1
    suc = dict(e.keys()); X = p.uv * [r.W / p.dim[0], r.H / p.dim[1]]; Q, L = [], []
    while suc:
        a, b = next(iter(suc.items())); giro = [a]
        while a in suc: a = suc.pop(a); giro.append(a)
        P = X[giro]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.arange(0, l[-1], .0015); Q.append(np.stack([np.interp(t, l, P[:, 0]), np.interp(t, l, P[:, 1])], 1)); L.append(t)
    if not Q: return r.U + r.V
    Q, L = np.concatenate(Q), np.concatenate(L); g = r.U + r.V; k = np.argwhere(r.g_b < .024)
    for i in range(0, len(k), 20000): y, x = k[i:i + 20000].T; D = (r.U[y, x][:, None] - Q[None, :, 0]) ** 2 + (r.V[y, x][:, None] - Q[None, :, 1]) ** 2; g[y, x] = L[D.argmin(1)]
    return g
def campi_bordo(r, p):
    """g_b: distanza dal contorno; g_l: ascissa lungo il bordo; g_v: distanza dall'orlo di sotto (metri)."""
    m = p.maschera; r.mask = m
    if p.mat.startswith(('falda', 'piastra', 'dorso', 'placca', 'lombare')) or p.mat == 'punta':
        r.g_b = disegni.sfoca(r.bordo(), .8); r.g_l = ascissa(r, p)
    if p.alfa and p.mat not in ('capelli', 'massa', 'ciglia', 'nappa'):
        i = np.where(m.any(0), m.shape[0] - 1 - m[::-1].argmax(0), 0).astype(float); i = np.where(m.any(0), i, np.nan); ok = ~np.isnan(i); i = np.interp(np.arange(len(i)), np.where(ok)[0], i[ok]); i = disegni.sfoca(i[None], 2)[0]; r.g_v = np.maximum(0, (i[None] - np.arange(m.shape[0])[:, None]) / r.ppm)

def dipingi(pezzi, c, lato):
    C = np.zeros((lato, lato, 3)); Nn = np.zeros((lato, lato, 3)); Nn[..., 2] = 1; ORM = np.ones((lato, lato, 3)); A = np.ones((lato, lato))
    for p in pezzi:
        if p.gemello is not None: continue
        t0 = time.time(); x, y, w, h = p.rett; M = p.margine; H, W = p.Pmap.shape[:2]; r = trama.R(p, p.Pmap, p.maschera, W, H, p.ppm); r.ctx, r.pezzi, r.nor = c, pezzi, p.Nmap; r.U -= M / p.ppm; r.V -= M / p.ppm; r.W, r.H = w / p.ppm, h / p.ppm; campi_bordo(r, p)
        d = pittura.dipingi(r); k = p.extra.get('rilievo', 1.0); gy, gx = np.gradient(d['h'] * k); n = norm(np.stack([-gx * p.ppm, gy * p.ppm, np.ones_like(gx)], -1))      # V verso il basso in immagine, verde in alto (OpenGL)
        s = np.s_[max(0, y - M):min(lato, y + h + M), max(0, x - M):min(lato, x + w + M)]; o = np.s_[max(0, M - y):, max(0, M - x):]; q = lambda a: a[o][:s[0].stop - s[0].start, :s[1].stop - s[1].start]
        C[s] = q(np.clip(d['c'], .015, .88)); Nn[s] = q(n); ORM[s] = q(np.stack([np.ones_like(gx), np.clip(d['r'], .05, 1), np.clip(d['m'], 0, 1)], -1)); A[s] = q(d['a']) if 'a' in d else 1
        if time.time() - t0 > 3: print('  lento', p.nome, round(time.time() - t0, 1))
    return C, Nn, ORM, A

def imm(nome, a, cartella, colore):
    f = os.path.join(cartella, nome + '.png'); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f); i = bpy.data.images.load(f, check_existing=False); i.name = nome; i.colorspace_settings.name = 'sRGB' if colore else 'Non-Color'; return i

def materiale(nome, bc, nn, orm, alfa):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; k = lambda i: (lambda t: (setattr(t, 'image', i), t)[1])(n.nodes.new('ShaderNodeTexImage')); a, o, q = k(bc), k(orm), k(nn); s = n.nodes.new('ShaderNodeSeparateColor'); nm = n.nodes.new('ShaderNodeNormalMap')
    n.links.new(a.outputs[0], b.inputs['Base Color']); n.links.new(o.outputs[0], s.inputs[0]); n.links.new(s.outputs[1], b.inputs['Roughness']); n.links.new(s.outputs[2], b.inputs['Metallic']); n.links.new(q.outputs[0], nm.inputs['Color']); n.links.new(nm.outputs[0], b.inputs['Normal'])
    if alfa:
        r = n.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .5; n.links.new(a.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Alpha'])
    m.use_backface_culling = not alfa; return m

def mesh(nome, pezzi, lato, ao, mat):
    v, f, uv, N, mi, o, cot = [], [], [], [], [], 0, []; W = {}; tot = sum(len(p.v) for p in pezzi)
    for p in pezzi:
        x, y, w, h = p.rett; dim = p.dim if p.gemello is None else p.gemello.dim; u = np.stack([(p.uv[:, 0] / dim[0] * w + x) / lato, 1 - (p.uv[:, 1] / dim[1] * h + y) / lato], 1)
        nn = normali_angoli(p.v, p.f, p.angolo) if 'N' not in p.extra else np.array([p.extra['N'][i] for q in p.f for i in q])
        v.append(p.v); f += [tuple(i + o for i in q) for q in p.f]; uv += [u[i] for q in p.f for i in q]; N.append(nn); mi += [1 if (p.alfa or p.doppia) else 0] * len(p.f); k_ = p.extra.get('dritto', len(p.f)) if p.gemello is None else 0; cot += [u[i] + (0 if j < k_ else 3) for j, q in enumerate(p.f) for i in q]      # rovesci e gemelli escono dal quadro della cottura
        for k, q in p.pesi.items(): W.setdefault(k, np.zeros(tot))[o:o + len(p.v)] = q
        o += len(p.v)
    v = np.vstack(v); N = np.vstack(N); me = bpy.data.meshes.new(nome); me.from_pydata(v.tolist(), [], f); ul = me.uv_layers.new(name='UVMap'); ul.data.foreach_set('uv', np.array(uv, np.float32).ravel()); u2 = me.uv_layers.new(name='cottura'); u2.data.foreach_set('uv', np.array(cot, np.float32).ravel()); me.uv_layers.active_index = 0; me.uv_layers[0].active_render = True; me.polygons.foreach_set('material_index', mi); me.shade_smooth()
    if len(me.polygons) != len(f): raise RuntimeError('facce perse')
    me.normals_split_custom_set(N.tolist()); [me.materials.append(m) for m in mat]; ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    # massimo 4 influenze, normalizzate
    nomi = list(W); M = np.stack([W[k] for k in nomi], 1); s = np.argsort(-M, 1); 
    for i in range(M.shape[0]): M[i, s[i, 4:]] = 0
    M /= np.maximum(M.sum(1, keepdims=True), 1e-9); assert (M.sum(1) > .99).all(), 'vertici senza peso'
    for j, k in enumerate(nomi):
        g = ob.vertex_groups.new(name=k); a = M[:, j]; 
        for i in np.where(a > .004)[0]: g.add([int(i)], float(a[i]), 'REPLACE')
    ob.parent = ao; mo = ob.modifiers.new('Scheletro', 'ARMATURE'); mo.object = ao; return ob

def versi(pz):
    """Nel gioco il rovescio delle facce non si vede: ogni pezzo opaco deve guardare fuori. Si conta quanta aria libera c'è dalle due parti e si gira chi guarda dentro."""
    op = [p for p in pz if not (p.alfa or p.doppia)]; t = bvh_pezzi(*op); girati = []
    for p in op:
        s = [0, 0]
        for q in p.f[::max(1, len(p.f) // 160)]:
            a = p.v[list(q)]; n = np.cross(a[1] - a[0], a[2] - a[0]) if len(q) == 3 else np.cross(a[2] - a[0], a[3] - a[1]); n = norm(n); c = a.mean(0)
            for k, v in enumerate((1, -1)): s[k] += t.ray_cast(Vector(c + n * v * .0004), Vector(n * v), .30)[0] is None
        if s[1] > 3 * s[0] + 2: p.f = [q[::-1] for q in p.f]; girati.append((p.nome, s)); 'N' in p.extra and p.extra.__setitem__('N', -p.extra['N'])
    print('rovesciati', girati); return pz

def costruisci(dati):
    ob, ao, parti = corpo.crea_corpo(dati); c = vestiti.Corpo(ob, ao); pz = []; c.capelli_campo, c.testa0 = capelli.campo, np.array(ao.data.bones['head'].head_local)
    busto.busto(c, pz); busto.cinture(c, pz); gambe.pantaloni(c, pz); vestiti.corda(c, pz); gambe.gambe(c, pz); busto.bracciali(c, pz); vestiti.falde(c, pz); vestiti.teli(c, pz); vestiti.pelle(c, pz); vestiti.occhi(c, pz, parti); capelli.crea(c, pz)
    # ossa secondarie e agganci. Quelle dei teli sono congelate: le usa chi anima, e non cambiano quando si ritoccano le stoffe
    fisse = json.load(open(os.path.join(corpo.QUI, 'ossa-teli.json'))); assert set(fisse) == set(vestiti.OSSA_EXTRA), 'ossa dei teli diverse da quelle congelate'
    for n, (pa, h, t) in fisse.items(): vestiti.OSSA_EXTRA[n] = (pa, np.array(h), np.array(t))
    H0, dm, Lm, lat, su = c.mano; pr = H0 + dm * Lm * .92 - su * .036; s = V(-1, 1, 1); ag = {'presa_l': ('hand_l', pr, pr + lat * .1), 'presa_r': ('hand_r', pr * s, (pr + lat * .1) * s), 'schiena': ('spine_03', V(.10, .17, 1.45), V(-.02, .17, 1.35))}
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = ao.data.edit_bones
    for n, (pa, h, t) in {**vestiti.OSSA_EXTRA, **{k: ('head', *x) for k, x in capelli.OSSA.items()}, **ag}.items(): e = E.new(n); e.head, e.tail = Vector(h), Vector(t); e.roll = 0
    for n, (pa, h, t) in {**vestiti.OSSA_EXTRA, **{k: ('head', *x) for k, x in capelli.OSSA.items()}, **ag}.items(): E[n].parent = E[pa]
    for n, k in (('presa_l', V(1, 1, 1)), ('presa_r', s)): E[n].align_roll(Vector(np.cross(dm * k, lat * k)))     # asse x = verso il filo della lama
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.data.objects.remove(ob); fuori = tuple(x for x in os.environ.get('SENZA', '').split(',') if x); return c, ao, [p for p in versi(pz) if not (fuori and p.nome.startswith(fuori))]      # SENZA=capelli,... per guardare sotto

if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}; dati, lav = a[0], a[1]; os.makedirs(lav, exist_ok=True); lato = int(opt.get('lato', 2048)); t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True); c, ao, pz = costruisci(dati); T = lambda p: sum(len(q) - 2 for q in p.f)
    print('geometria', round(time.time() - t0, 1), 's; triangoli', sum(map(T, pz)), 'ossa', len(ao.data.bones)); print({p.nome: T(p) for p in pz if T(p) > 500})
    k = impacchetta(pz, lato); print('densità', round(k / 100, 2), 'pixel/cm'); tagli.rettangoli(pz, lato, lav); print('occhi', [(p.nome, [round(q / lato, 5) for q in (p.rett[0], p.rett[1], p.rett[0] + p.rett[2], p.rett[1] + p.rett[3])]) for p in pz if p.nome.startswith('occhio') and p.gemello is None]); rasterizza(pz, lato); pittura.MAT.update(volto=volto_dipinto.d_volto, scollo=volto_dipinto.d_scollo, capelli=volto_dipinto.d_capelli); pittura.d_occhio = volto_dipinto.d_occhio; C, Nn, ORM, A = dipingi(pz, c, lato); print('pittura', round(time.time() - t0, 1), 's')
    vesti = bvh_pezzi(*[p for p in pz if p.nome in ('gilet', 'corpetto', 'bavero_l', 'bavero_r', 'emblema', 'giromanica_l', 'giromanica_r')]); acconciature = capelli.tagli(c, vesti); fisionomia.applica(pz, corti=True); [fisionomia.applica(q) for q in acconciature]; ciuffi.metti(pz)      # i tagli in più nascono sulla testa di prima, poi si piegano con lei
    bc = imm('guerriero_bc', np.dstack([C, A]), lav, True); n = imm('guerriero_n', Nn * .5 + .5, lav, False); orm = imm('guerriero_orm', ORM, lav, False); mats = [materiale('guerriero', bc, n, orm, False), materiale('guerriero_stoffe', bc, n, orm, True)]; ob = mesh('guerriero', pz, lato, ao, mats)
    na = int(opt.get('ao', 32)); ob.data.uv_layers.active = ob.data.uv_layers['cottura']
    if na:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = na; s.render.threads_mode = 'FIXED'; s.render.threads = 2; w = bpy.data.worlds.new('ao'); s.world = w; w.light_settings.distance = .22; im = bpy.data.images.new('ao', lato // 2, lato // 2)
        for m in mats: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
        [o.select_set(False) for o in bpy.data.objects]; ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', margin=8); q = np.array(im.pixels[:]).reshape(lato // 2, lato // 2, 4)[::-1, :, 0]; q = disegni.sfoca(q, .8); ORM[..., 0] = np.clip(disegni.ridim(q, lato, lato), 0, 1)
        for p in pz:      # l'occhio sta in una conca: la cottura lo farebbe nero
            if p.gemello is None and p.nome.startswith('occhio'): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = np.maximum(ORM[y:y + h, x:x + w, 0], .85)
            if p.gemello is None and p.mat in ('capelli', 'massa'): x, y, w, h = p.rett; ORM[y:y + h, x:x + w, 0] = 1 - .16 * (1 - ORM[y:y + h, x:x + w, 0])      # fra le ciocche passa luce: senza, all'ombra i capelli sono una macchia nera
            if p.nome == 'testa': x, y, w, h = p.rett; q = np.s_[y:y + h, x:x + w]; f = disegni.sfoca((C[q].max(-1) < hx('#1A1512').max()).astype(float), 1.5); ORM[q + (0,)] = np.maximum(ORM[q + (0,)], .8 * f)      # la nuca dipinta sotto i capelli: coperta dai ciuffi la cottura la fa un buco nero
        for m in mats: m.node_tree.nodes.remove(m.node_tree.nodes.active)
        Image.fromarray((np.clip(ORM, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(lav, 'guerriero_orm.png')); orm.reload(); print('occlusione', round(time.time() - t0, 1), 's')
    me = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); volumi.applica(pz, c); json.dump([round(float(q) / lato, 5) for q in volumi.CORNA['corna']], open(lav + '/corna.json', 'w')); ob = mesh('guerriero', pz, lato, ao, mats)      # dopo la cottura: se no il drago fa nera la pittura che ha sotto, che è anche la sua
    ob.data.uv_layers.remove(ob.data.uv_layers['cottura']); tagli.aggiungi(sys.modules['__main__'], acconciature, pz, lato, ao, mats, 'corda')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(lav), 'guerriero.blend')); ciuffi.fili_piccoli(lav)
