"""Le teste in grigio, senza barba, capelli né cappello: fronte, tre quarti e profilo. Uso: python grigio.py <mpfb2> <uscita.png> [nomi]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, studio; from PIL import Image; from corpo import Corpo; from persone import SCHEDE; from geo import *
D, U = sys.argv[1:3]; NOMI = ['fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe', 'guardia', 'mercante_armi', 'passante_a', 'passante_b']; N = sys.argv[3].split(',') if len(sys.argv) > 3 else NOMI
bpy.ops.wm.read_factory_settings(use_empty=True); studio.allestisci(20); m = bpy.data.materials.new('grigio'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.42, .42, .42, 1); b.inputs['Roughness'].default_value = .62; w, h = 330, 430; F = Image.new('RGB', (w * len(N), h * 3)); obs = []; C = []
for n in N:
    c = Corpo(D, SCHEDE[n]); C.append(c); me = bpy.data.meshes.new(n); v, f = c.v, [q for q in c.f if c.v[list(q), 2].min() > c.ossa['neck_01'][1][2] - .10]; vs, fs, o = [v], list(f), len(v)
    for k in 'lr': q = c.parti[f'helper-{k}-eye']; vs.append(q[0]); fs += [tuple(i + o for i in x) for x in q[1]]; o += len(q[0])
    me.from_pydata(np.vstack(vs).tolist(), [], fs); me.materials.append(m); me.shade_smooth(); ob = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(ob); s = ob.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; obs.append(ob)
for j, (c, ob) in enumerate(zip(C, obs)):
    for o in obs: o.hide_render = o is not ob
    H = c.ossa['head'][1]
    for r, a in enumerate((0, 38, 90)): p = f'{U}.{j}{r}.png'; studio.scatta(p, (0, H[1] - (.02 if a == 90 else 0), H[2] + .065), .33, az=a, w=w, h=h); F.paste(Image.open(p).convert('RGB'), (j * w, r * h)); os.remove(p)
F.save(U); print('ok', U)
