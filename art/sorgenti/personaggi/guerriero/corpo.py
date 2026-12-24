"""Corpo del Guerriero: base anatomica CC0 (MPFB2), forme da eroe, volto proprio, altezza 1,86 m."""
import json, math, os, sys
import bpy
import numpy as np
import volto
from mathutils import Vector
QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.abspath(os.path.join(QUI, '../../../..'))
sys.path.insert(0, os.path.join(RADICE, 'strumenti/blender'))
import base_umana as bu

ALTEZZA = 1.86          # cranio, senza capelli
def due(k, w): return {f'{k.replace("*", s)}': w for s in 'lr'}
FORME = {
    'torso/torso-muscle-pectoral-incr': 1.0, 'torso/torso-muscle-dorsi-incr': .30, 'torso/torso-vshape-incr': .30,
    'torso/torso-scale-depth-incr': .15, 'torso/measure-shoulder-dist-incr': .35,
    'stomach/stomach-tone-incr': 1.0,
    **due('arms/*-upperarm-shoulder-muscle-incr', 1.45), **due('arms/*-upperarm-muscle-incr', 1.8),
    **due('arms/*-lowerarm-muscle-incr', 1.35), **due('legs/*-upperleg-muscle-incr', .6), **due('legs/*-lowerleg-muscle-incr', .7),
    **due('hands/*-hand-scale-incr', .15),
    'neck/neck-scale-horiz-incr': .55, 'neck/neck-scale-depth-incr': .3,
    # volto: mandibola squadrata, zigomi alti, naso dritto e sottile, occhi stretti a mandorla, sopracciglia basse
    'head/head-rectangular': .3, 'head/head-square': .45, 'head/head-invertedtriangular': .12, 'head/head-fat-decr': .05, 'head/head-scale-horiz-decr': .05,
    'chin/chin-bones-incr': .4, 'chin/chin-prominent-incr': .75, 'chin/chin-width-incr': .45, 'chin/chin-height-incr': .1,
    **due('cheek/*-cheek-bones-incr', .9), **due('cheek/*-cheek-volume-decr', .15),
    'nose/nose-scale-horiz-decr': .35, 'nose/nose-width1-decr': .55, 'nose/nose-width3-decr': .55, 'nose/nose-flaring-decr': .4, 'nose/nose-greek-incr': .45,
    'nose/nose-point-width-decr': .3, 'nose/nose-scale-depth-incr': .25,
    'eyebrows/eyebrows-trans-down': 1.0, 'eyebrows/eyebrows-angle-down': .40, 'eyebrows/eyebrows-trans-forward': .45,
    **due('eyes/*-eye-height2-decr', .05), **due('eyes/*-eye-height3-decr', .05), **due('eyes/*-eye-corner2-up', .45), **due('eyes/*-eye-height1-decr', .20),
    **due('eyes/*-eye-epicanthus-in', .15), **due('eyes/*-eye-bag-decr', .4),
    'mouth/mouth-scale-horiz-incr': .0, 'mouth/mouth-angles-down': .15, 'mouth/mouth-lowerlip-volume-incr': .9,
    'forehead/forehead-temple-decr': .1,
    'neck/neck-double-decr': .6,
}

def alza_spalle(P):
    """Nella tavola le spalle stanno al 15% dell'altezza: la carne sale di 3 cm, le ossa delle animazioni restano dove sono."""
    l = volto.liscio; x, z = np.abs(P[:, 0]), P[:, 2]; return .030 * l(.045, .135, x) * l(1.36, 1.50, z) * l(1.70, 1.62, z) * l(.40, .30, x)
def spiana(P, F):
    """Toglie le pieghe secche della rete ai lati del mento e sulle guance; labbra, naso e occhi restano come sono."""
    from geo import liscia
    l = volto.liscio; x, z = np.abs(P[:, 0]), P[:, 2]; m = l(.0235, .031, x) * l(.078, .062, x) * l(1.690, 1.672, z) * l(1.612, 1.624, z) * l(-.03, -.06, P[:, 1]); P = P + (liscia(P, F, 9, .5) - P) * m[:, None]; x, z = np.abs(P[:, 0]), P[:, 2]; m = l(.013, .022, x) * l(.056, .046, x) * l(1.660, 1.650, z) * l(1.606, 1.614, z) * l(-.05, -.08, P[:, 1]); return P + (liscia(P, F, 5, .5) - P) * m[:, None]
def crea_corpo(dati, scala_testa=1.0):
    ob, co, mappa, centro, (verts, faces, groups) = bu.crea(dati, 'm', 1.0, .45, .6, 1.0, extra=FORME, nome='corpo')
    ao = bu.scheletro(dati, co, mappa, centro, ob)
    zc = max(v.co.z for v in ob.data.vertices)
    # occhi e ciglia di servizio (stessi dati CC0)
    parti = {}
    for g in ('helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
        fs = [faces[i] for i, x in enumerate(groups) if x == g]
        us = sorted({v for f in fs for v in f}); m = {v: k for k, v in enumerate(us)}
        parti[g] = ([co[v].copy() for v in us], [[m[v] for v in f] for f in fs])
    # testa leggermente più piccola attorno alla base del cranio, poi tutto a 1,86 m
    ph = ao.data.bones['head'].head_local.copy(); gn = ob.vertex_groups
    ih, inn = gn['head'].index, gn['neck_01'].index
    def testa(p, w): return p + (ph + (p - ph) * scala_testa - p) * w
    for v in ob.data.vertices:
        w = sum(g.weight for g in v.groups if g.group == ih)
        v.co = testa(v.co, w)
    for g, (vs, f) in parti.items(): parti[g] = ([testa(p, 1) for p in vs], f)
    s = ALTEZZA / max(v.co.z for v in ob.data.vertices)
    for v in ob.data.vertices: v.co *= s
    parti = {g: ([p * s for p in vs], f) for g, (vs, f) in parti.items()}
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    for e in ao.data.edit_bones: e.use_connect = False
    for e in ao.data.edit_bones: e.head = e.head * s; e.tail = e.tail * s
    # le posizioni a riposo sono congelate: il corpo si può scolpire senza toccare le animazioni
    fisse = json.load(open(os.path.join(QUI, 'ossa-riposo.json')))['ossa']
    for n, (_, h, t, r) in fisse.items(): e = ao.data.edit_bones[n]; e.head, e.tail, e.roll = Vector(h), Vector(t), r
    bpy.ops.object.mode_set(mode='OBJECT')
    # volto sulla tavola: mire, occhi più grandi, palpebre che poggiano sul globo, testa appena più piccola
    P = np.array([v.co[:] for v in ob.data.vertices]); W = np.array([sum(g.weight for g in v.groups if g.group == ih) for v in ob.data.vertices]); P = volto.modella(P); P = spiana(P, [tuple(f.vertices) for f in ob.data.polygons]); ph = np.array(fisse['head'][1]); occhi = {}
    # spigolo della mandibola: una linea dall'orecchio al mento; appena sopra la carne esce, appena sotto rientra e sale, così il viso si stacca dal collo
    x_, y_, z_ = np.abs(P[:, 0]), P[:, 1], P[:, 2]; l_ = volto.liscio; s_ = np.interp(y_, [-.150, -.135, -.105, -.070, -.045, -.028, -.018], [1.6115, 1.6140, 1.6220, 1.6355, 1.6480, 1.6620, 1.6750]) - z_; do = l_(-.012, -.028, y_) * W
    P[:, 0] += np.sign(P[:, 0]) * do * l_(.016, .030, x_) * (.0022 * np.exp(-((s_ + .004) / .006) ** 2) - .0100 * np.exp(-((s_ - .014) / .010) ** 2)); P[:, 2] += do * .0040 * np.exp(-((s_ - .012) / .009) ** 2)
    from geo import liscia; m_ = l_(-.110, -.075, y_) * l_(.030, .010, y_) * l_(.004, .012, s_) * l_(.050, .030, s_) * l_(.025, .040, x_); P = P + (liscia(P, [tuple(f.vertices) for f in ob.data.polygons], 8, .5) - P) * m_[:, None]
    for l in 'lr':
        v, c, R = volto.occhio(np.array(parti[f'helper-{l}-eye'][0])); occhi[l] = (c, R); d = P - c; n = np.linalg.norm(d, axis=1); k = (n < R + .0010) & (n > R * .35) & (d[:, 1] < R * .2); P[k] = c + d[k] / n[k][:, None] * (R + .0010); parti[f'helper-{l}-eye'] = (volto.scala(v, np.ones(len(v)), ph), parti[f'helper-{l}-eye'][1])
    if os.environ.get('MISURA_OCCHI'):      # dove cade davvero il bordo delle palpebre, nelle misure prima della scala
        from mathutils.bvhtree import BVHTree
        t = BVHTree.FromPolygons(P.tolist(), [list(f.vertices) for f in ob.data.polygons]); c, R = occhi['l']
        for x in np.linspace(.018, .062, 23):
            a = []
            for z in np.arange(1.725, 1.768, .0003):
                q = R * R - (x - c[0]) ** 2 - (z - c[2]) ** 2; h = t.ray_cast(Vector((x, -.4, z)), Vector((0, 1, 0))); a += [z] if q > 0 and (h[0] is None or h[0].y > c[1] - math.sqrt(q)) else []
            print('occhio x %.4f' % x, 'z %.4f .. %.4f' % (min(a), max(a)) if a else '-')
    P = volto.scala(P, W, ph)
    # collo largo e forte come nella tavola (i trapezi salgono verso la nuca)
    x, y, z = P.T; liscio = volto.liscio; b = liscio(1.50, 1.58, z) * liscio(1.690, 1.630, z) * liscio(.135, .085, np.abs(x)) * np.where(z > 1.585, liscio(-.112, -.082, y), 1); b = b * (1 - W) ** .8; ind = liscio(1.52, 1.60, z) * liscio(1.700, 1.640, z) * liscio(-.050, .030, y) * liscio(.12, .06, np.abs(x)) * (1 - .55 * W); P = P + np.stack([x * .31 * b, .012 * ind, 0 * z], 1)
    P[:, 2] += alza_spalle(P)
    for v, p in zip(ob.data.vertices, P): v.co = p
    for g in parti:
        if 'eyelashes' in g: parti[g] = (volto.scala(volto.modella(np.array([x[:] for x in parti[g][0]])), np.ones(len(parti[g][0])), ph), parti[g][1])
    return ob, ao, parti
