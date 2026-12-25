"""Scatti veloci del modello di lavoro accanto alla bozza. Uso: python -I guarda.py <lav> <uscita.png> <vista...>; le immagini del corpo si prendono da CORPO=<cartella di lavoro del Guerriero>."""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comune, bpy, numpy as np, studio, posa
from mathutils import Vector
from PIL import Image
lav, usc = os.path.abspath(sys.argv[1]), sys.argv[2]; DET = os.path.join(comune.G, '../../../../riferimenti/daniele/dettagli/'); bpy.ops.wm.open_mainfile(filepath=lav + '/pesante.blend'); ao = bpy.data.objects['scheletro']
corpo = os.environ.get('CORPO')
if corpo:
    with bpy.data.libraries.load(corpo) as (a, b): b.objects = ['guerriero']
    o = bpy.data.objects['guerriero']; bpy.context.scene.collection.objects.link(o); o.parent = ao
    for m in o.modifiers: m.object = ao
    import mathutils; B = open(lav + '/corpo.bin', 'rb').read(); n = int(np.frombuffer(B, np.uint32, 1)[0]); P = np.frombuffer(B, np.float32, n * 3, 4).reshape(-1, 3); K = np.frombuffer(B, np.uint8, n, 4 + n * 12); kd = mathutils.kdtree.KDTree(n)
    for i, p in enumerate(P): kd.insert((p[0], -p[2], p[1]), i)
    kd.balance(); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); via = [f for f in bm.faces if not K[kd.find(f.calc_center_median())[1]]]; bmesh.ops.delete(bm, geom=via, context='FACES'); bm.to_mesh(o.data)
sk = posa.leggi(ao)
def metti(p): D, bac = sk.risolvi({**posa.BASE, **{k: (posa.norm(np.array(v, float)) if k == 'lama' else np.array(v, float) if isinstance(v, tuple) else v) for k, v in p.items()}}); posa.quiete(sk, D, bac); posa.applica(ao, sk, D, bac); bpy.context.view_layer.update()
studio.allestisci(int(os.environ.get('CAMP', 14)))
VISTE = dict(fronte=('variante-pesante-fronte', 'A', -8, 0, (-.05, 0, .965), 2.03), retro=('variante-pesante-retro', 'B', 180, 0, (0, 0, .955), 1.96), tre=(None, 'A', 35, 6, (0, 0, .95), 2.0), tre_r=(None, 'B', 215, 6, (0, 0, .95), 2.0), lato=(None, 'B', -90, 0, (0, 0, .95), 2.0), alto=(None, 'A', -20, 0, (-.06, 0, 1.45), .75), alto_l=(None, 'A', 40, 5, (.06, 0, 1.45), .75), alto_r=(None, 'B', 180, 5, (0, 0, 1.42), .85), spalla=(None, 'A', -62, 0, (-.24, 0, 1.52), .42), gambe=(None, 'A', 0, 0, (0, 0, .42), .90), orlo_r=(None, 'B', 180, 4, (0, 0, .62), .62), petto=(None, 'A', 0, 0, (0, 0, 1.38), .56), braccio=(None, 'A', -60, 0, (-.40, -.1, 1.10), .5))
R = []; Hp = int(os.environ.get('ALTO', 620))
for n in sys.argv[3:]:
    rif, ps, az, el, ce, amp = VISTE[n]; metti(posa.POSE[ps]); im = Image.open(DET + rif + '.png').convert('RGB') if rif else None; w = int(Hp * (im.width / im.height if im else .62 if amp > 1.5 else 1)); studio.scatta(lav + '/v.png', ce, amp * max(1, w / Hp), az=az, el=el, w=w, h=Hp)
    if im: R.append(im.resize((w, Hp), 3))
    R.append(Image.open(lav + '/v.png').convert('RGB'))
o = Image.new('RGB', (sum(i.width + 4 for i in R), Hp)); x = 0
for i in R: o.paste(i, (x, 0)); x += i.width + 4
o.save(usc)
