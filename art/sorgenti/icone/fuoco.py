"""Fuoco volumetrico, per la fucina e per il braciere: brucia davvero, non è una striscia dipinta."""
from base import *
def fiamme(x0, y0, z0, scala=1., colori=((.9, .035, .002), (1, .17, .012), (1, .52, .12)), forza=15, L=1.5, H=1.5, P=.9):
    """fuoco vero: un volume che brucia, rumore stirato verso l'alto che si restringe salendo"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x0 / 100, -y0 / 100 + (H / 2 - .04) * scala, z0 / 100)); o = bpy.context.object; o.scale = (L * scala, H * scala, P * scala); m = bpy.data.materials.new('fuoco'); m.use_nodes = True; o.data.materials.append(m); T = m.node_tree; T.nodes.clear(); N, K_ = T.nodes.new, T.links.new
    def op(o_, a, b=None, c=False):
        n = N('ShaderNodeMath'); n.operation = o_; n.use_clamp = c
        for k, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: K_(v, n.inputs[k])
        return n.outputs[0]
    g = N('ShaderNodeNewGeometry'); q = N('ShaderNodeSeparateXYZ'); K_(g.outputs['Position'], q.inputs[0]); x, y, z = (op('DIVIDE', op('SUBTRACT', q.outputs[k], v), scala) for k, v in ((0, x0 / 100), (1, -y0 / 100 - .04 * scala), (2, z0 / 100))); t = op('DIVIDE', y, H, True)
    def rum(sx, sy, seme, det, dist):
        c = N('ShaderNodeCombineXYZ'); K_(op('MULTIPLY', x, sx), c.inputs[0]); K_(op('ADD', op('MULTIPLY', y, sy), seme), c.inputs[1]); K_(op('MULTIPLY', z, sx), c.inputs[2]); n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist; K_(c.outputs[0], n.inputs[0]); return n.outputs[0]
    onda = op('MULTIPLY', op('SUBTRACT', rum(1.4, 1.9, 3.3, 1, 0), .5), op('MULTIPLY', t, 1.5)); X = op('ADD', x, onda); lar = op('ADD', op('MULTIPLY', op('POWER', op('SUBTRACT', 1, t), .8), .62), .03); R = op('DIVIDE', op('SQRT', op('ADD', op('MULTIPLY', X, X), op('MULTIPLY', op('MULTIPLY', z, z), 2.6))), lar)
    f = op('SUBTRACT', op('ADD', op('MULTIPLY', rum(5.2, 1.7, 7.1, 3, .9), 2.3), .02), op('ADD', op('MULTIPLY', op('POWER', R, 2.), .62), op('MULTIPLY', t, .78))); f = op('MULTIPLY', op('SUBTRACT', f, .42), 1.7, True); f = op('MULTIPLY', f, op('MULTIPLY', op('SUBTRACT', 1, t), 3, True))
    c = N('ShaderNodeValToRGB'); e = c.color_ramp.elements; e[0].position = 0; e[0].color = (*colori[0], 1); e[1].position = 1; e[1].color = (*colori[2], 1); a = e.new(.4); a.color = (*colori[1], 1); K_(f, c.inputs[0])
    em = N('ShaderNodeEmission'); K_(c.outputs[0], em.inputs[0]); K_(op('MULTIPLY', op('POWER', f, 1.35), forza / scala), em.inputs[1]); u = N('ShaderNodeOutputMaterial'); K_(em.outputs[0], u.inputs['Volume']); o.visible_shadow = False; bpy.context.scene.cycles.volume_step_rate = .35 * max(scala, .5)
