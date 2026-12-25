"""Guarda i modelli da vicino, in luce di giorno: python3 mostra.py uscita.png cartella nomi... [--giri=3] [--px=420]   una riga per modello, voltato piano piano"""
import sys, os, math, bpy, numpy as np
from mathutils import Vector
from PIL import Image
a = [x for x in sys.argv[1:] if not x.startswith('--')]; op = dict(x[2:].split('=') for x in sys.argv[1:] if x.startswith('--')); giri, px = int(op.get('giri', 3)), int(op.get('px', 420)); righe = []
for n in a[2:]:
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=os.path.join(a[1], n + '.glb')); og = [o for o in s.objects if o.type == 'MESH']; P = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in og]); lo, hi = P.min(0), P.max(0); c = Vector((lo + hi) / 2); terra = n[:4] in ('vena', 'erba', 'falo'); R = max(np.linalg.norm(P[:, :2], axis=1).max() * 2.05, (hi[2] - lo[2]) * 1.15)
    if terra: c.z = (hi[2]) / 2; bpy.ops.mesh.primitive_plane_add(size=60); m = bpy.data.materials.new('t'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.13, .15, .06, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .95; bpy.context.object.data.materials.append(m)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .72, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75; so = bpy.data.lights.new('s', 'SUN'); so.energy = 4.2; so.color = (1, .9, .74); so.angle = .02; oo = bpy.data.objects.new('s', so); oo.rotation_euler = (.85, .1, -.7); s.collection.objects.link(oo)
    cam = bpy.data.cameras.new('c'); cam.lens = 60; oc = bpy.data.objects.new('c', cam); s.collection.objects.link(oc); s.camera = oc; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 2; s.render.resolution_x = s.render.resolution_y = px; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; riga = []
    for k in range(giri):
        g_ = k / giri * 2 * math.pi + .3; d = R / (36 / 60) * 1.02; h = .42 if terra else .12; oc.location = c + Vector((math.sin(g_) * math.cos(h), -math.cos(g_) * math.cos(h), math.sin(h))) * d; oc.rotation_euler = (c - oc.location).to_track_quat('-Z', 'Y').to_euler(); f = a[0] + f'.{k}.png'; s.render.filepath = f; bpy.ops.render.render(write_still=True); riga.append(np.asarray(Image.open(f).convert('RGB'))); os.remove(f)
    righe.append(np.hstack(riga)); print(n, flush=True)
Image.fromarray(np.vstack(righe)).save(a[0])
