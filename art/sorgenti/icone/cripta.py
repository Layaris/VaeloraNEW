"""Le icone dei rari della Cripta di Lumeria: gli stessi modelli che si vedono in mano (art/sorgenti/armi/serie/cripta.py), resi con le luci delle altre icone.
Prima: python -I ../armi/serie/ricetta.py <cartella> cripta. Poi: CRIPTA_GREZZI=<cartella> python fai.py spada_cripta … (i nomi sono <tipo>_cripta; il sigillo ha il nome del suo oggetto)."""
import os
import armature, bpy, mathutils
from base import *
from base import _ogg
from materie import *
def _modello(nome, giri, scala=1., posto=(0, 0, 0), via=(), grosso=1., corda=None):
    """Un glb grezzo messo in piedi nel piano dell'icona (x destra, y alto): prima il suo -y guarda chi guarda, poi i giri (gradi, su x y z)."""
    prima = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(os.environ['CRIPTA_GREZZI'], nome + '.glb')); nuovi = [o for o in bpy.data.objects if o not in prima]; R = mathutils.Matrix.Identity(4)
    for a, x in zip(giri, 'XYZ'): R = mathutils.Matrix.Rotation(math.radians(a), 4, x) @ R
    T = mathutils.Matrix.Translation(posto) @ R @ mathutils.Matrix.Diagonal((scala * grosso, scala, scala * grosso, 1)) @ mathutils.Matrix.Rotation(math.radians(-90), 4, 'X')
    if corda: tubo([tuple(T @ mathutils.Vector(p) * 100 * mathutils.Vector((1, -1, 1))) for p in corda], (1.1, 1.1), CUOIO_CHIARO, None, passo=.4)
    for o in nuovi:
        if o.type != 'MESH' or any(v in o.name for v in via): bpy.data.objects.remove(o); continue
        o.matrix_world = T @ o.matrix_world; bpy.context.view_layer.update(); V = np.array([tuple(o.matrix_world @ v.co) for v in o.data.vertices]) * 100; _ogg.append((o, V.min(0), V.max(0), V))
        for m in o.data.materials:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED': n.inputs['Emission Strength'].default_value = 1.7
def spada(): _modello('spada_20_cripta', (8, 26, -9), 2.6); return 1, 3
def spadone(): _modello('spadone_20_cripta', (6, 20, -7), 1.7); return 1, 3
def pugnali(): _modello('pugnali_20_cripta', (4, 14, 24), 4., (.32, 0, 0)); _modello('pugnali_20_cripta', (4, 166, -24), 4., (-.32, 0, .35)); return 1, 2
def arco(): _modello('arco_20_cripta', (6, 78, -42), 1.5, via=('freccia',), grosso=1.75, corda=((0, .119, .806), (0, .104, -.562))); return 2, 2
def campana(): _modello('campana_20_cripta', (10, 22, -8), 2.6); return 1, 3
def elmo(): _modello('corona_spezzata', (24, 14, -6), 8.); return 1, 1
def sigillo(): _modello('sigillo_cripta', (10, -20, 4), 8.); return 1, 1
VETRO = metallo('#a8c4dc', '#1a2230', '#05070b', .30, 1.1, .9, met=.35); ORO_SPENTO = metallo('#f2dca0', '#94702c', '#2c1c08', .32, .8, .8, met=.75)
def corazza():
    """La corazza di vetro della fascia 52 rifatta nera e verde d'acqua, con le lame che si aprono dalle spalle."""
    A_ = armature; prima = {k: getattr(A_, k) for k in ('OSSIDIANA', 'VIOLA', 'NERO', 'BLU')}; f = FASCE[52]; vecchia = dict(vars(f)); nero = stoffa('#6e7a86', '#20262e', '#090b0f', .7)
    try:
        for k, v in dict(OSSIDIANA=VETRO, VIOLA=nero, NERO=nero, BLU=nero).items(): setattr(A_, k, v)
        vars(f).update(lama=VETRO, cuore=VETRO, piastra=VETRO, orlo=ORO_SPENTO, orn=ORO_SPENTO, st=nero, st2=nero, gem='#3fe0b4'); r = A_.corazza(52)
        for v in (1, -1):
            for i, (x, y, a, l, w) in enumerate(((52, 66, -8, 40, 8.), (68, 60, -26, 48, 9.5), (82, 48, -46, 40, 8.5))):
                h = np.array([[-w, 0, 0], [w, 0, 0], [0, 0, w * .7], [0, 0, -w * .7], [-w * .7, l * .5, 0], [w * .8, l * .45, 0], [0, l * .5, w * .8], [0, l, 0]], float); M = matrice((0, 0, a * v), (x * v, y, 6)); from scipy.spatial import ConvexHull; sfaccetta(h, '#2a3442', .14, .25, trasf=M, seme=i + 5)
        return r
    finally:
        for k, v in prima.items(): setattr(A_, k, v)
        vars(f).update(vecchia)
FORME = {'spada_cripta': (spada, [0], {'esp': .95, 'alone': .25}), 'spadone_cripta': (spadone, [0], {'esp': .95, 'alone': .25}), 'pugnali_cripta': (pugnali, [0], {'esp': .8, 'alone': .2}), 'arco_cripta': (arco, [0], {'esp': .95, 'alone': .25}), 'campana_cripta': (campana, [0], {'esp': .8, 'alone': .25}), 'elmo_cripta': (elmo, [0], {'esp': .9, 'alone': .25}), 'corazza_cripta': (corazza, [0], {'alone': .2}), 'sigillo_della_cripta': (sigillo, [0], {'esp': .95, 'alone': .3})}
