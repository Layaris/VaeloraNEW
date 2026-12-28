"""Dal volume al modello: parti comuni di cavallo e famigli. Si scolpisce solo il lato x>=0 (sinistra dell'animale); la metà destra è lo specchio e usa lo stesso quadro di colori,
così ogni punto del quadro vale doppio. Assi: +Z davanti, +Y alto, metri. Gli attrezzi del volume sono quelli dei mostri (forma.py, quadrupedi.py)."""
import os, sys
import numpy as np
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [QUI + '/../mostri']
from forma import *
from quadrupedi import riempi, allarga, normali, pelo_steso, svolgi, scrivi_glb, mescola, RUM, RUM2, ingrandisci
def tinta(s): c = np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return c

class Ossa:
    """Ossa dalla scheda: [(nome, padre, punto)]; quelle che finiscono in _s hanno la gemella _d."""
    def __init__(s, elenco):
        s.ossa = []
        for n, p, x in elenco:
            s.ossa.append((n, p, np.array(x, float)))
            if n.endswith('_s'): s.ossa.append((n[:-2] + '_d', p[:-2] + '_d' if p and p.endswith('_s') else p, np.array(x, float) * [-1, 1, 1]))
        s.ix = {o[0]: i for i, o in enumerate(s.ossa)}; s.p = {o[0]: o[2] for o in s.ossa}; nomi = [o[0] for o in s.ossa]
        s.gemella = np.array([s.ix[n[:-2] + '_d'] if n.endswith('_s') else s.ix[n[:-2] + '_s'] if n.endswith('_d') else i for i, n in enumerate(nomi)])

def campo(F, assi): D = F.griglia(*assi); c = Campo(D, *assi); c.rete = rete(D, *assi); return c

def meta(P0, Q0, n, lenti):
    """Riduce la rete fitta tenendo lo specchio, poi tiene solo il lato sinistro, con il bordo esatto su x=0. n = triangoli del corpo intero."""
    import bpy, bmesh
    T0 = np.concatenate([Q0[:, :3], Q0[:, [0, 2, 3]]])
    for l in lenti: P0 = ingrandisci(P0, *l)
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata(P0.tolist(), [], T0.tolist()); bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True, dist=1e-5); bm.to_mesh(me); bm.free(); me.update(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o)
    # il bordo non si muove di lato: gli spigoli su x=0 si accorciano solo tra loro
    d = o.modifiers.new('d', 'DECIMATE'); me.calc_loop_triangles(); n0 = len(me.loop_triangles); d.ratio = n / 2 / n0; d.use_collapse_triangulate = True; x = 0
    for _ in range(4):
        bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); x = len(e.loop_triangles)
        if abs(x / (n / 2) - 1) < .04: break
        d.ratio *= n / 2 / x
    Q = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', Q); T = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); P, T = Q.reshape(-1, 3), T.reshape(-1, 3)
    for l in lenti[::-1]: P = ingrandisci(P, *l, inverso=True)
    b = bordo(T); b = b[P[b, 0] < .02]; P[b, 0] = 0; P[~np.isin(np.arange(len(P)), b), 0] = np.maximum(P[~np.isin(np.arange(len(P)), b), 0], 1e-4); return P, T
def bordo(T):
    E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(E, axis=0, return_counts=True); return np.unique(u[c == 1])
def lati(T): return np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
def liscia(W, T, giri, k=.5):
    """Media coi vicini. k può cambiare punto per punto."""
    E = lati(T); k = np.broadcast_to(np.asarray(k, float), (len(W),))[:, None]
    for _ in range(giri):
        S = np.zeros_like(W); c = np.zeros(len(W)); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]]); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1); W = W * (1 - k) + k * S / np.maximum(c, 1)[:, None]
    return W
def pesa(F, sk, P, T, sigma, giri=4):
    """Pesi dalla distanza dai pezzi di ogni osso. sigma: larghezza del passaggio, per osso (dict, '' = tutti gli altri)."""
    nomi = [o[0] for o in sk.ossa]; d = F.per_osso(P * V(0, 1, 1) + np.abs(P) * V(1, 0, 0), nomi); s = np.array([sigma.get(n[:-2] if n[-2:] in ('_s', '_d') else n, sigma['']) for n in nomi]); dm = d.min(1, keepdims=True); sv = s[d.argmin(1)][:, None]
    W = np.exp(-np.clip((d - dm) / np.maximum(sv, .001), 0, 40)); W[d > 8] = 0; W = liscia(W, T, giri, np.clip(sv[:, 0] / .03, .12, .55)); return quattro(W)
def quattro(W): W = W.copy(); np.put_along_axis(W, np.argsort(-W, 1)[:, 4:], 0, 1); return W / W.sum(1, keepdims=True)

def pezze(P, T, W, sk, zone, parte):
    """Etichette per stirare la rete: zone = funzione (centro, normale, nome dell'osso più forte) -> numero; le briciole vanno alla pezza accanto."""
    c = P[T].mean(1); n = unita(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); nomi = np.array([o[0] for o in sk.ossa])[W[T].sum(1).argmax(1)]; lab = np.array([zone(a, b, o) for a, b, o in zip(c, n, nomi)]); lab = np.where(parte > 0, 1000 + parte, lab); E = {}
    for i, t in enumerate(T):
        for x, y in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[x], t[y]), max(t[x], t[y])), []).append(i)
    vic = [[] for _ in T]
    for v in E.values():
        if len(v) > 1 and parte[v[0]] == 0: vic[v[0]].append(v[1]); vic[v[1]].append(v[0])
    for giro in range(30):
        if giro < 8:
            L = lab.copy()
            for i in range(len(T)):
                if vic[i]: v = [L[j] for j in vic[i]]; k = max(set(v), key=v.count); lab[i] = k if v.count(k) >= 2 and v.count(L[i]) < 2 else lab[i]
            continue
        visto = np.zeros(len(T), bool); cambi = 0
        for i in range(len(T)):
            if visto[i] or not vic[i]: continue
            st, z = [i], []; visto[i] = True
            while st:
                x = st.pop(); z.append(x)
                for y in vic[x]:
                    if not visto[y] and lab[y] == lab[x]: visto[y] = True; st.append(y)
            if len(z) < max(6, len(T) // 260):
                v = [lab[j] for q in z for j in vic[q] if lab[j] != lab[q]]
                if v: lab[z] = max(set(v), key=v.count); cambi += 1
        if not cambi: break
    return lab

def quadri(cam, P, T, uv, W, tipo, extra, lato, verso, colora, rilievo=None, pelo=(420., .030, .0010), grana=None, posa=None):
    """Colore, rilievo e (ombra, ruvidità, metallo) dal volume fitto. tipo: 0 = pelle del corpo, >0 = pezzi messi a mano (li colora lo stesso 'colora'). posa(q, n, w, tp, Ta, Bi): dove leggere colore e pelo dei pezzi che si muovono (le palpebre, come se fossero chiuse). pelo = (peli al metro, lunghezza, quanto sporge)."""
    tri, bar = riempi(uv, lato); msk = tri >= 0; t = tri[msk]; b = bar[msk][..., None]; I = T[t]; N = normali(P, T); mix = lambda A: (A[I] * b).sum(1)
    p, n0, w, tp = mix(P), unita(mix(N)), mix(W), tipo[t]; e1, e2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]; u = uv[t]; d1, d2 = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    Ta = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Bi = -(e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Ta = unita(Ta - n0 * (Ta * n0).sum(1, keepdims=True)); Bi = unita(Bi - n0 * (Bi * n0).sum(1, keepdims=True))
    corpo = tp == 0; q = p.copy()
    for _ in range(3): q[corpo] -= np.clip(cam(q[corpo]), -.02, .02)[:, None] * cam.normale(q[corpo])
    n = n0.copy(); g = cam.normale(q[corpo], .0035); ok = (g * n0[corpo]).sum(1) > .25; g[~ok] = n0[corpo][~ok]; n[corpo] = g; acc = 0.
    for h, k in ((.008, .24), (.02, .24), (.05, .26), (.11, .26)): acc = acc + k * np.clip(1 - np.maximum(cam(q + n * h), 0) / h, 0, 1)
    ao = np.clip(1.06 - acc * .95, .2, 1); ao = np.where(np.isin(tp, (11, 18)), np.maximum(ao, .74), np.where(tp == 4, np.maximum(ao, .55), ao))      # sul rovescio di penne e stoffe l'ombra del corpo resta leggera, altrimenti da dietro sono nere; n1, t1, b1 = n, Ta, Bi
    if posa: q, n1, w, t1, b1, ao, n = posa(q, n, w, tp, Ta, Bi, ao)
    d = verso(q, n1, w); d = unita(d - n1 * (d * n1).sum(1, keepdims=True)); fre, lu, alto = pelo; texel = np.sqrt(np.linalg.norm(np.cross(e1, e2), axis=1) / np.abs(det[:, 0])) / lato; f = np.minimum(fre, 1 / np.maximum(1.6 * texel, 1e-4))[:, None]
    peli = lambda x: .72 * pelo_steso(x, d, f, lu, 13) + .28 * pelo_steso(x, d, f * .36, lu * 1.5, 9); A = peli(q); col, ruv, met, quanto = colora(q, n1, w, tp, extra[t], A, ao); s = (alto * quanto)[:, None]; e = .0016
    if alto > 0: ga, gb = (peli(q + t1 * e) - A) / e, (peli(q + b1 * e) - A) / e; n = unita(n - s * (Ta * ga[:, None] + Bi * gb[:, None]))
    if rilievo: e = .0014; r0 = rilievo(q, n1, w, tp, extra[t]); n = unita(n - Ta * ((rilievo(q + t1 * e, n1, w, tp, extra[t]) - r0) / e)[:, None] - Bi * ((rilievo(q + b1 * e, n1, w, tp, extra[t]) - r0) / e)[:, None])
    ts = np.stack([(n * Ta).sum(1), (n * Bi).sum(1), (n * n0).sum(1)], 1); ts[:, 2] = np.maximum(ts[:, 2], .15); ts = unita(ts)
    def img(v, f): X = np.empty((lato, lato, 3)); X[:] = f; X[msk] = v; return (np.clip(allarga(X, msk), 0, 1) * 255 + .5).astype(np.uint8)
    print(f'  quadro {lato}: coperto {msk.mean():.0%}, {1000 * np.median(texel):.1f} mm a punto'); return img(col * (.60 + .40 * ao[:, None]), col.mean(0)), img(ts * .5 + .5, (.5, .5, 1)), img(np.stack([ao, ruv, met], 1), (1, .8, 0))

def intero(P, T, N, uv, W, sk):
    """Dalla metà sinistra al corpo intero: vertici divisi solo dove il quadro si taglia; la destra è lo specchio."""
    ch = np.concatenate([T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 1e5)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); v = T.reshape(-1)[i]; F = inv.reshape(-1, 3); k = len(v); S = V(-1, 1, 1); u = uv.reshape(-1, 2)[i]
    Nn = N[v].copy(); z = np.abs(P[v][:, 0]) < 1e-6; Nn[z, 0] = 0; Nn = unita(Nn); Wv = W[v].copy(); Wv[z] = (Wv[z] + Wv[z][:, sk.gemella]) / 2; return dict(P=np.concatenate([P[v], P[v] * S]), N=np.concatenate([Nn, Nn * S]), uv=np.concatenate([u, u]), W=np.concatenate([Wv, Wv[:, sk.gemella]]), F=np.concatenate([F, F[:, ::-1] + k]))
def materiale(nome, k=0, **x): return dict(name=nome, normalTexture=dict(index=k + 1), occlusionTexture=dict(index=k + 2), pbrMetallicRoughness=dict(baseColorTexture=dict(index=k), metallicRoughnessTexture=dict(index=k + 2)), **x)

def palla(c, r, asse_, n=12, m=6, fino=.62):
    """Calotta liscia (occhi): punti, facce."""
    s = unita(np.array(asse_, float)); u = unita(np.cross([0, 1, 0], s)); v = np.cross(s, u); r = np.broadcast_to(np.array(r, float), 3); c = np.array(c, float); P = [c + s * r[2]]
    for i in range(1, m): a = np.pi * fino * i / (m - 1); P += [c + np.cos(a) * s * r[2] + np.sin(a) * (np.cos(b) * u * r[0] + np.sin(b) * v * r[1]) for b in np.arange(n) * 2 * np.pi / n]
    F = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [z for i in range(m - 2) for j in range(n) for x, y in [(1 + i * n + j, 1 + i * n + (j + 1) % n)] for z in ((x, x + n, y + n), (x, y + n, y))]; return np.array(P), np.array(F)
def anelli(R, tappo=True):
    """Pelle tra anelli uguali (n,k,3), dal primo all'ultimo, con il fondo chiuso."""
    R = np.asarray(R, float); n, k = R.shape[:2]; F = [z for i in range(n - 1) for j in range(k) for a, b in [(i * k + j, i * k + (j + 1) % k)] for z in ((a, b, b + k), (a, b + k, a + k))]; P = R.reshape(-1, 3)
    if tappo: P = np.vstack([P, R[-1].mean(0)]); F += [((n - 1) * k + j, (n - 1) * k + (j + 1) % k, n * k) for j in range(k)]
    F = np.array(F); c = R.mean(1).repeat(k, 0); c = np.vstack([c, R.mean((0, 1))]) if tappo else c; nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return P, F if (nn * (P[F[:, 0]] - c[F[:, 0]])).sum() > 0 else F[:, ::-1]

def guarda(parti, uscita, viste, quadro=None, lato=(700, 620), campioni=14):
    """Foto veloce fuori dal gioco. parti: [(dict P F [uv N], immagine o colore)]; viste: [(occhio, mira, focale)]."""
    import bpy; from mathutils import Vector; from PIL import Image
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; B = lambda q: Vector((q[0], -q[2], q[1]))
    for i, (g, im) in enumerate(parti):
        me = bpy.data.meshes.new('m'); me.from_pydata([tuple(B(q)) for q in g['P']], [], np.asarray(g['F']).tolist()); o = bpy.data.objects.new('m', me); s.collection.objects.link(o); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); mt = bpy.data.materials.new('c'); mt.use_nodes = True; N, L = mt.node_tree.nodes, mt.node_tree.links; bs = N['Principled BSDF']; bs.inputs['Roughness'].default_value = .6
        if isinstance(im, (list, tuple)) and len(im) == 3 and hasattr(im[0], 'shape'):
            uv = me.uv_layers.new(); F = np.asarray(g['F']); u = g['uv'][F.reshape(-1)].copy(); u[:, 1] = 1 - u[:, 1]; uv.data.foreach_set('uv', u.astype('f4').ravel())
            for q, n in zip(im, ('col', 'nor', 'orm')):
                h, w = q.shape[:2]; b = bpy.data.images.new(n + str(i), w, h, alpha=q.shape[2] == 4); z = np.ones((h, w, 4), 'f4'); z[..., :q.shape[2]] = q[::-1] / 255.; b.colorspace_settings.name = 'sRGB' if n == 'col' else 'Non-Color'; b.pixels.foreach_set(z.ravel()); t = N.new('ShaderNodeTexImage'); t.image = b
                if n == 'col': L.new(t.outputs[0], bs.inputs['Base Color']); q.shape[2] == 4 and L.new(t.outputs[1], bs.inputs['Alpha'])
                elif n == 'nor': nm = N.new('ShaderNodeNormalMap'); L.new(t.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal'])
                else: sp = N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0], sp.inputs[0]); L.new(sp.outputs[1], bs.inputs['Roughness']); L.new(sp.outputs[2], bs.inputs['Metallic'])
        else: bs.inputs['Base Color'].default_value = (*im, 1)
        me.materials.append(mt)
    pl = bpy.data.meshes.new('t'); pl.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); s.collection.objects.link(bpy.data.objects.new('t', pl))
    for e, r in ((3.4, (.75, .25, .7)), (.9, (1.0, -.3, -2.2))): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.angle = .06; lo = bpy.data.objects.new('l', l); lo.rotation_euler = r; s.collection.objects.link(lo)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .56, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75; s.render.engine = 'CYCLES'; s.cycles.samples = campioni; s.cycles.max_bounces = 2; s.render.threads_mode = 'FIXED'; s.render.threads = 3; s.render.resolution_x, s.render.resolution_y = lato; s.view_settings.view_transform = 'Standard'; im = []
    for i, (p, a, f) in enumerate(viste):
        cd = bpy.data.cameras.new('c'); cd.lens = f; co = bpy.data.objects.new('c', cd); s.collection.objects.link(co); p, a = B(p), B(a); co.location = p; co.rotation_euler = (a - p).to_track_quat('-Z', 'Y').to_euler(); s.camera = co; s.render.filepath = f'{uscita}_{i}.png'; bpy.ops.render.render(write_still=True); im.append(Image.open(s.render.filepath).convert('RGB'))
    k = min(3, len(im)); T = Image.new('RGB', (lato[0] * k, lato[1] * ((len(im) + k - 1) // k))); [T.paste(x, ((i % k) * lato[0], i // k * lato[1])) for i, x in enumerate(im)]; T.save(uscita + '.png')
