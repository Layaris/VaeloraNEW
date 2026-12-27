"""Il nome del gioco in bronzo fuso, per la pagina principale.
   python nome.py <carattere.ttf> <uscita.png> [larghezza] [campioni]
Il carattere è Della Respira (licenza libera OFL, vedi CREDITS.md). Lettere vere con lo spigolo smussato, bronzo consumato e luce di alba: niente dorature disegnate."""
import bpy, sys, math
from mathutils import Vector
car, uscita = sys.argv[-4:][0:2] if len(sys.argv) >= 5 else sys.argv[1:3]
larga, campioni = (int(sys.argv[-2]), int(sys.argv[-1])) if len(sys.argv) >= 5 else (1600, 64)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
c = bpy.data.curves.new('nome', 'FONT'); c.body = 'Vaelora'; c.font = bpy.data.fonts.load(car); c.size = 1; c.extrude = 0.03; c.bevel_depth = 0.024; c.bevel_resolution = 1; c.offset = -0.019; c.space_character = 1.04; c.resolution_u = 24; c.align_x = 'CENTER'
o = bpy.data.objects.new('nome', c); sc.collection.objects.link(o)
m = bpy.data.materials.new('bronzo'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']; b.inputs['Metallic'].default_value = 1
def nodo(t, **k):
    q = n.new(t)
    for a, v in k.items(): setattr(q, a, v)
    return q
coord = nodo('ShaderNodeTexCoord'); gr = nodo('ShaderNodeTexNoise'); gr.inputs['Scale'].default_value = 5.5; gr.inputs['Detail'].default_value = 7; gr.inputs['Roughness'].default_value = 0.62; fi = nodo('ShaderNodeTexNoise'); fi.inputs['Scale'].default_value = 70; fi.inputs['Detail'].default_value = 5
for q in (gr, fi): l.new(coord.outputs['Object'], q.inputs['Vector'])
col = nodo('ShaderNodeValToRGB'); col.color_ramp.elements[0].position = 0.34; col.color_ramp.elements[0].color = (0.60, 0.350, 0.170, 1); col.color_ramp.elements[1].position = 0.66; col.color_ramp.elements[1].color = (0.80, 0.53, 0.29, 1); l.new(gr.outputs['Fac'], col.inputs['Fac'])
# lo spigolo consumato è più chiaro, il fondo è più scuro: si legge dalla curvatura
geo = nodo('ShaderNodeNewGeometry'); bev = nodo('ShaderNodeBevel', samples=8); bev.inputs['Radius'].default_value = 0.018; pr = nodo('ShaderNodeVectorMath', operation='DOT_PRODUCT'); l.new(bev.outputs['Normal'], pr.inputs[0]); l.new(geo.outputs['Normal'], pr.inputs[1]); mr = nodo('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 1; mr.inputs['From Max'].default_value = 0.86; l.new(pr.outputs['Value'], mr.inputs['Value'])
mix = nodo('ShaderNodeMix', data_type='RGBA'); mix.inputs['B'].default_value = (1.0, 0.80, 0.52, 1); l.new(mr.outputs['Result'], mix.inputs['Factor']); l.new(col.outputs['Color'], mix.inputs['A']); l.new(mix.outputs['Result'], b.inputs['Base Color'])
ru = nodo('ShaderNodeMapRange'); ru.inputs['From Min'].default_value = 0.3; ru.inputs['From Max'].default_value = 0.7; ru.inputs['To Min'].default_value = 0.25; ru.inputs['To Max'].default_value = 0.38; l.new(gr.outputs['Fac'], ru.inputs['Value']); l.new(ru.outputs['Result'], b.inputs['Roughness'])
bu = nodo('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.07; bu.inputs['Distance'].default_value = 0.01; l.new(fi.outputs['Fac'], bu.inputs['Height']); bu2 = nodo('ShaderNodeBump'); bu2.inputs['Strength'].default_value = 0.05; bu2.inputs['Distance'].default_value = 0.03; l.new(gr.outputs['Fac'], bu2.inputs['Height']); l.new(bu.outputs['Normal'], bu2.inputs['Normal']); l.new(bu2.outputs['Normal'], b.inputs['Normal'])
c.materials.append(m); bpy.context.view_layer.update(); w, h = o.dimensions.x, o.dimensions.y; cx = sum(v[0] for v in o.bound_box) / 8; cy = sum(v[1] for v in o.bound_box) / 8
# luci: alba larga dall'alto, una lama chiara di taglio, la nebbia azzurra che riempie, la lanterna in basso a destra
wd = bpy.data.worlds.new('m'); sc.world = wd; wd.use_nodes = True; wn, wl = wd.node_tree.nodes, wd.node_tree.links; bg = wn['Background']; te = wn.new('ShaderNodeTexCoord'); sep = wn.new('ShaderNodeSeparateXYZ'); ra = wn.new('ShaderNodeValToRGB'); e = ra.color_ramp.elements; e[0].position = 0.30; e[0].color = (0.012, 0.010, 0.010, 1); e[1].position = 0.86; e[1].color = (0.62, 0.70, 0.92, 1); q = e.new(0.52); q.color = (0.10, 0.12, 0.17, 1); mm = wn.new('ShaderNodeMapRange'); mm.inputs['From Min'].default_value = -1; wl.new(te.outputs['Generated'], sep.inputs[0]); wl.new(sep.outputs['Y'], mm.inputs['Value']); wl.new(mm.outputs['Result'], ra.inputs['Fac']); wl.new(ra.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0
def area(p, dim, forza, colore, forma='RECTANGLE', y=None):
    a = bpy.data.lights.new('l', 'AREA'); a.shape = forma; a.size = dim[0]; a.size_y = dim[1]; a.energy = forza; a.color = colore; k = bpy.data.objects.new('l', a); k.location = p; k.rotation_euler = (Vector((cx, cy, 0)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(k)
area((cx - 1.6, cy + 2.6, 2.4), (4.5, 0.7), 95, (1, 0.86, 0.68)); area((cx + 2.8, cy + 0.9, 1.0), (0.35, 2.2), 34, (1, 0.62, 0.32)); area((cx, cy - 2.6, 1.4), (4, 0.4), 9, (0.55, 0.68, 1.0))
cam = bpy.data.cameras.new('c'); cam.type = 'PERSP'; cam.lens = 90; k = bpy.data.objects.new('c', cam); marg = 1.035; d = w * marg * 90 / 36; k.location = (cx, cy, d); sc.collection.objects.link(k); sc.camera = k
sc.render.engine = 'CYCLES'; sc.cycles.samples = campioni; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.render.film_transparent = True; sc.render.resolution_x = larga; sc.render.resolution_y = round(larga * (h * 1.10) / (w * marg)); sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = 0.6
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = uscita; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; bpy.ops.render.render(write_still=True); print('fatto', w, h, sc.render.resolution_y)
