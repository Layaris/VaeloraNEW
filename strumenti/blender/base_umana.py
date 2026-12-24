"""Base anatomica CC0 per i personaggi: corpo, scheletro da gioco a 53 ossa, pesi.

NON è un personaggio finito: è il corpo nudo da cui si parte (niente occhi, capelli, muscoli in rilievo, vestiti).
Il lavoro vero (scultura, vestiti, texture) è descritto in docs/19-pipeline-blender.md.

Uso:   python -I base_umana.py <cartella mpfb2> <uscita.blend> [--sesso m|f] [--muscoli 0..1] [--peso 0..1] [--eroe 0..1]
Serve: Python 3.13 con  pip install "bpy==5.3.1"
Dati:  pip download anny==0.6.2 --no-deps  poi si apre il .whl con unzip; la cartella è anny/data/mpfb2 (CC0, vedi il suo LICENSE.md)
--eroe aggiunge i muscoli del guerriero delle bozze (spalle, petto, dorso, braccia, gambe) con le forme CC0 già pronte.
"""
import bpy, sys, os, gzip, json, math
from mathutils import Vector

def leggi_obj(path):
    verts, faces, groups, uvs, fuv = [], [], [], [], []
    g = ''
    with open(path) as f:
        for l in f:
            if l.startswith('v '):
                x, y, z = map(float, l.split()[1:4]); verts.append([x, y, z])
            elif l.startswith('vt '):
                u = l.split(); uvs.append((float(u[1]), float(u[2])))
            elif l.startswith('g '):
                g = l.split()[1]
            elif l.startswith('f '):
                p = [t.split('/') for t in l.split()[1:]]
                faces.append([int(t[0]) - 1 for t in p]); groups.append(g)
                fuv.append([int(t[1]) - 1 if len(t) > 1 and t[1] else -1 for t in p])
    return verts, faces, groups, uvs, fuv

def applica(verts, path, w):
    if abs(w) < 1e-4: return
    if not os.path.exists(path): raise FileNotFoundError(path)
    with gzip.open(path, 'rt') as f:
        for l in f:
            if not l.strip() or l[0] == '#': continue
            i, x, y, z = l.split(); v = verts[int(i)]
            v[0] += float(x) * w; v[1] += float(y) * w; v[2] += float(z) * w

def pesi3(t):  # 0..1 -> (min, medio, max)
    return (max(0, 1 - 2 * t), 1 - abs(2 * t - 1), max(0, 2 * t - 1))

EROE = {  # forme CC0 in targets/, peso massimo con --eroe 1
    'torso/torso-muscle-pectoral-incr': .9, 'torso/torso-muscle-dorsi-incr': .9, 'torso/torso-vshape-incr': .6,
    'arms/l-upperarm-shoulder-muscle-incr': 1, 'arms/r-upperarm-shoulder-muscle-incr': 1,
    'arms/l-upperarm-muscle-incr': 1, 'arms/r-upperarm-muscle-incr': 1,
    'arms/l-lowerarm-muscle-incr': .9, 'arms/r-lowerarm-muscle-incr': .9,
    'legs/l-upperleg-muscle-incr': .7, 'legs/r-upperleg-muscle-incr': .7,
    'legs/l-lowerleg-muscle-incr': .7, 'legs/r-lowerleg-muscle-incr': .7,
}

def crea(dati, sesso='m', muscoli=0.85, peso=0.5, altezza=0.55, proporzioni=0.9, extra=None, nome='corpo'):
    T = os.path.join(dati, 'targets'); M = os.path.join(T, 'macrodetails')
    verts, faces, groups, uvs, fuv = leggi_obj(os.path.join(dati, '3dobjs', 'base.obj'))
    s = 'male' if sesso == 'm' else 'female'
    for raz, w in (('caucasian', .35), ('asian', .65)):
        applica(verts, f'{M}/{raz}-{s}-young.target.gz', w)
    mm = dict(zip(('minmuscle', 'averagemuscle', 'maxmuscle'), pesi3(muscoli)))
    pp = dict(zip(('minweight', 'averageweight', 'maxweight'), pesi3(peso)))
    for m, wm in mm.items():
        for p, wp in pp.items():
            applica(verts, f'{M}/universal-{s}-young-{m}-{p}.target.gz', wm * wp)
            for h, wh in (('minheight', max(0, 1 - 2 * altezza)), ('maxheight', max(0, 2 * altezza - 1))):
                applica(verts, f'{M}/height/{s}-young-{m}-{p}-{h}.target.gz', wm * wp * wh)
            for q, wq in (('uncommonproportions', max(0, 1 - 2 * proporzioni)), ('idealproportions', max(0, 2 * proporzioni - 1))):
                applica(verts, f'{M}/proportions/{s}-young-{m}-{p}-{q}.target.gz', wm * wp * wq)
    for k, w in (extra or {}).items():
        applica(verts, f'{T}/{k}.target.gz', w)
    # MakeHuman: decimetri, Y in alto. Blender: metri, Z in alto, fronte verso -Y.
    co = [Vector((v[0] * .1, -v[2] * .1, v[1] * .1)) for v in verts]
    corpo = [i for i, g in enumerate(groups) if g == 'body']
    usati = sorted({v for i in corpo for v in faces[i]}); mappa = {v: k for k, v in enumerate(usati)}
    terra = min(co[v].z for v in usati)
    for c in co: c.z -= terra
    me = bpy.data.meshes.new(nome)
    me.from_pydata([co[v] for v in usati], [], [[mappa[v] for v in faces[i]] for i in corpo]); 
    uv = me.uv_layers.new(name='UVMap'); k = 0
    for i in corpo:
        for t in fuv[i]:
            uv.data[k].uv = uvs[t] if t >= 0 else (0, 0); k += 1
    me.shade_smooth(); ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
    # gruppi "joint-*": cubetti che dicono dove sta ogni articolazione
    cubi = {}
    for i, g in enumerate(groups):
        if g.startswith('joint-'): cubi.setdefault(g, set()).update(faces[i])
    centro = {g: sum((co[v] for v in vs), Vector()) / len(vs) for g, vs in cubi.items()}
    return ob, co, mappa, centro, (verts, faces, groups)

def scheletro(dati, co, mappa, centro, ob, rig='game_engine', nome='scheletro'):
    R = os.path.join(dati, 'rigs', 'standard'); r = json.load(open(f'{R}/rig.{rig}.json')); bones = r.get('bones', r)
    ar = bpy.data.armatures.new(nome); ao = bpy.data.objects.new(nome, ar); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    def punto(d):
        st = d.get('strategy')
        if st == 'CUBE': return centro[d['cube_name']]
        if st == 'VERTEX': return co[d['vertex_index']]
        if st == 'MEAN': return sum((co[v] for v in d['vertex_indices']), Vector()) / len(d['vertex_indices'])
        if st == 'XYZ':
            v = d['vertex_indices']; return Vector((co[v[0]].x, co[v[1]].y, co[v[2]].z))
        raise ValueError(st)
    for n, b in bones.items():
        e = ar.edit_bones.new(n); e.head = punto(b['head']); e.tail = punto(b['tail']); e.roll = b.get('roll', 0)
        if (e.tail - e.head).length < 1e-4: e.tail = e.head + Vector((0, 0, .05))
    for n, b in bones.items():
        if b.get('parent'): ar.edit_bones[n].parent = ar.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    w = json.load(open(f'{R}/weights.{rig}.json'))['weights']
    for n, l in w.items():
        if n not in bones: continue
        vg = ob.vertex_groups.new(name=n)
        for v, k in l:
            if v in mappa and k > 0: vg.add([mappa[v]], k, 'REPLACE')
    ob.parent = ao; m = ob.modifiers.new('Scheletro', 'ARMATURE'); m.object = ao
    return ao

if __name__ == '__main__':
    a = sys.argv[1:]; opt = {a[i][2:]: a[i + 1] for i in range(2, len(a) - 1, 2)}
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e = float(opt.get('eroe', 0))
    extra = {k: v * e for k, v in EROE.items()} if e > 0 else None
    ob, co, mappa, centro, _ = crea(a[0], opt.get('sesso', 'm'), float(opt.get('muscoli', .85)), float(opt.get('peso', .5)), extra=extra)
    ao = scheletro(a[0], co, mappa, centro, ob)
    print('vertici', len(ob.data.vertices), 'facce', len(ob.data.polygons), 'ossa', len(ao.data.bones), 'altezza', round(max(v.co.z for v in ob.data.vertices), 3))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a[1]))
