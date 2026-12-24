"""Stanza di prova: luce della tavola di Daniele (chiave calda da sinistra, due controluce), camera ortografica o di gioco."""
import bpy, math
from mathutils import Vector
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def luce(nome, dove, verso, potenza, lato, colore):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = potenza; l.size = lato; l.color = colore
    o = bpy.data.objects.new(nome, l); o.location = dove
    o.rotation_euler = (Vector(verso) - Vector(dove)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def allestisci(campioni=24, fondo=True):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = campioni
    s.cycles.use_denoising = False; s.cycles.max_bounces = 4; s.render.threads_mode = 'FIXED'; s.render.threads = 2
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35
    w = bpy.data.worlds.new('m'); s.world = w; w.use_nodes = True
    n = w.node_tree; bg = n.nodes['Background']; lp = n.nodes.new('ShaderNodeLightPath'); mx = n.nodes.new('ShaderNodeMixRGB')
    mx.inputs[1].default_value = (.30, .27, .25, 1); mx.inputs[2].default_value = (*srgb('#75614F'), 1)
    n.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); n.links.new(mx.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0
def illumina(piv, verso):   # verso = direzione orizzontale dalla figura alla camera
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    f = Vector((verso[0], verso[1], 0)).normalized(); d = Vector((-f.y, f.x, 0)); p = Vector(piv); up = Vector((0, 0, 1))
    luce('chiave', p + f * 2.6 - d * 2.2 + up * 2.2, p + up * .2, 190, 1.6, (1, .90, .78))
    luce('riemp', p + f * 3 + d * 2.5 + up * .3, p, 45, 3, (1, .93, .85))
    luce('contro_s', p - f * 2.0 - d * 2.2 + up * 1.5, p + up * .3, 170, .9, (1, .88, .75))
    luce('contro_d', p - f * 2.0 + d * 2.2 + up * 1.5, p + up * .3, 170, .9, (1, .88, .75))
def scatta(path, centro, ampiezza, az=0, el=0, w=620, h=900, orto=True, dist=6, fov=40):
    """az 0 = fronte (camera a -Y), 90 = lato sinistro del personaggio, 180 = retro."""
    s = bpy.context.scene; a = math.radians(az); e = math.radians(el)
    v = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    c = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if c.name not in s.collection.objects: s.collection.objects.link(c)
    c.data.type = 'ORTHO' if orto else 'PERSP'; c.data.ortho_scale = ampiezza; c.data.clip_start = .02
    if not orto: c.data.angle = math.radians(fov)
    c.location = Vector(centro) + v * dist; c.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); s.camera = c
    illumina(centro, v); s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = path
    bpy.ops.render.render(write_still=True)
