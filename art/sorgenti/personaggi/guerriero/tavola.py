"""Tavole di confronto con la bozza: stessa posa, stessa luce, stesso fondo, stessa altezza in pixel.
Uso: python tavola.py <cartella di lavoro> <uscita.png> [figure | dettagli | nome...]   (nomi: fronte retro profilo volto petto fibbia bracciale stivale spalle braccia)"""
import os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI); DET = os.path.join(QUI, '../../../../riferimenti/daniele/dettagli')
import bpy, studio, posa
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image
lav, usc = os.path.abspath(sys.argv[1]), sys.argv[2]; chi = sys.argv[3:] or ['figure']; camp = int(os.environ.get('CAMP', 28)); ZOOM = float(os.environ.get('ZOOM', 1.3))
FIG = ['fronte', 'retro', 'profilo']; DT = ['volto', 'petto-e-bordi', 'fibbia', 'bracciale', 'stivale']
chi = [y for x in chi for y in ({'figure': FIG, 'gambe4': ['gambe', 'gamba_r', 'gamba_p', 'stivale'], 'dettagli': DT}.get(x, [x]))]
bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); ao = bpy.data.objects['scheletro']
with bpy.data.libraries.load(lav + '/sciabola.blend') as (a, b): b.objects = ['sciabola']
sw = bpy.data.objects['sciabola']; bpy.context.scene.collection.objects.link(sw); sk = posa.leggi(ao)
def pugno(b):      # il manico sta al centro delle dita chiuse
    q = lambda n: ao.pose.bones[n].head; c = Vector((0, 0, 0))
    for f in ('middle', 'ring'):      # centro del cerchio tangente alle falangi: il manico riempie il pugno senza bucare le dita
        A, B, C = (q(f'{f}_0{i}_r') for i in (1, 2, 3)); u, v = (A - B).normalized(), (C - B).normalized(); c += (B + (u + v).normalized() * .0250 / math.sin(u.angle(v) / 2)) / 2
    d = c - b.head; a = b.matrix.to_3x3().col[1]; return d - a * d.dot(a)
def spada():      # la sciabola da sola, di piatto e intera
    for o in bpy.data.objects:
        if o.type == 'MESH' and o is not sw and not o.name.startswith('fondo'): o.hide_render = True
    sw.matrix_world = Matrix(((0, 0, -1, .36), (0, 1, 0, 0), (1, 0, 0, 1.2), (0, 0, 0, 1)))
def metti(p):
    D, bac = sk.risolvi({**posa.BASE, **{k: (posa.norm(np.array(v, float)) if k == 'lama' else np.array(v, float) if isinstance(v, tuple) else v) for k, v in p.items()}}); posa.quiete(sk, D, bac); posa.applica(ao, sk, D, bac); bpy.context.view_layer.update()
    b = ao.pose.bones['presa_r']; sw.matrix_world = Matrix.Translation(pugno(b)) @ ao.matrix_world @ b.matrix @ Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
if os.environ.get('GRIGIO'):      # creta: solo forme e rilievi, niente colore
    for m in bpy.data.materials:
        b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
        if b:
            for k, x in (('Base Color', (.42, .41, .40, 1)), ('Metallic', 0), ('Roughness', .62)) + ((('Normal', None),) if os.environ['GRIGIO'] == '2' else ()): [m.node_tree.links.remove(l) for l in list(b.inputs[k].links)]; (setattr(b.inputs[k], 'default_value', x) if x is not None else None)
studio.allestisci(camp); osso = lambda n: ao.pose.bones[n].head
# vista: (posa, azimut, elevazione, centro, altezza inquadrata in metri)
K = 397.0; z0 = 782 / 2 / K - 8 / K
VISTE = {'spada': ('A', 0, 0, (0, 0, 1.2), .52), 'posa': ('O', -17, 0, (-.16, 0, z0 - .012), 763 / K), 'tre': ('A', 38, 4, (-.05, 0, z0), 782 / K), 'tre_d': ('A', 215, 4, (0, 0, z0), 782 / K), 'fronte': ('A', 0, 0, (-.20, 0, z0 - .012), 763 / K), 'retro': ('B', 180, 0, (0, 0, z0 - .012), 763 / K), 'profilo': ('B', -90, 0, (0, 0, z0 - .012), 763 / K), 'volto': ('V', 0, 2, (0, 0, 1.7295), .290), 'petto-e-bordi': ('A', -8, 0, (-.055, 0, 1.40), .34), 'fibbia': ('A', -12, 0, (-.035, 0, 1.085), .365), 'bracciale': ('P', None, 0, None, .36), 'stivale': ('A', None, 6, None, .50), 'braccia': ('A', 0, 0, (-.33, 0, 1.33), .46), 'braccia_r': ('B', 180, 0, (-.30, 0, 1.33), .46), 'braccia_l': ('B', -90, 0, (0, 0, 1.33), .46), 'schiena': ('B', 180, 0, (0, 0, 1.33), .62), 'gambe': ('A', 0, 4, (0, 0, .33), .72), 'gamba_r': ('B', 180, 4, (0, 0, .33), .72), 'gamba_p': ('B', -90, 2, (0, -.03, .33), .72), 'capo': ('B', 180, 5, (0, 0, 1.72), .42), 'capo3': ('A', 40, 5, (0, 0, 1.72), .42), 'capo90': ('B', -90, 0, (0, 0, 1.72), .42), 'volto30': ('V', 35, 2, (0, 0, 1.72), .335), 'volto90': ('V', -90, 2, (0, -.045, 1.72), .335), 'faccia': ('R', 0, 0, (0, 0, 1.70), .28), 'tempia': ('V', -50, 0, (0, -.05, 1.70), .16), 'muso_f': ('A', -12, 0, (.0, 0, 1.17), .20), 'mento': ('V', 0, 0, (.02, 0, 1.655), .11), 'faccia90': ('R', -90, 0, (0, -.05, 1.70), .28), 'mani_f': ('A', 0, 0, (.37, 0, .93), .30), 'mani_d': ('A', 0, 0, (-.42, 0, .97), .30), 'falda_f': ('A', -25, 0, (-.12, 0, .93), .62), 'falda_p': ('B', -90, 0, (0, 0, .93), .62), 'dito': ('A', 30, 0, (.40, 0, .95), .3)}
righe = []
for n in chi:
    f = os.path.join(DET, n + '.png'); rif = Image.open(f).convert('RGB') if os.path.exists(f) else None; ps, az, el, ce, amp = VISTE[n]; metti(posa.POSE[ps]); (spada() if n == 'spada' else None)
    if n == 'bracciale': az, ce = -62, tuple((np.array(osso('lowerarm_r')) * .42 + np.array(osso('hand_r')) * .58) + np.array([0, 0, -.01]))
    if n == 'stivale': az, ce = 48, (osso('foot_l')[0] + .02, 0, .225)
    w, h = (rif.width, rif.height) if rif else ((1290, 520) if n == 'spada' else (560, 560)); g = (900 if n in FIG else 760) * ZOOM / 1.3 / h if n not in FIG else ZOOM; W, HH = int(w * g), int(h * g); t = f'{lav}/tav_{n}.png'; studio.scatta(t, ce, amp * max(1, w / h), az=az, el=el, w=W, h=HH); im = Image.open(t).convert('RGB'); c = Image.new('RGB', ((2 * W + 6) if rif else W, HH))
    if rif: c.paste(rif.resize((W, HH), 3), (0, 0))
    c.paste(im, (W + 6 if rif else 0, 0)); righe.append(c)
if chi[:3] == FIG:      # le tre figure della bozza sopra, le nostre sotto
    W = sum((c.width - 6) // 2 for c in righe); H = righe[0].height; o = Image.new('RGB', (W, 2 * H + 6)); x = 0
    for c in righe: w = (c.width - 6) // 2; o.paste(c.crop((0, 0, w, H)), (x, 0)); o.paste(c.crop((w + 6, 0, c.width, H)), (x, H + 6)); x += w
else:
    col = 2 if len(righe) > 1 else 1; rr = [righe[i:i + col] for i in range(0, len(righe), col)]; W = max(sum(c.width + 8 for c in r) for r in rr); o = Image.new('RGB', (W, sum(max(c.height for c in r) + 8 for r in rr))); y = 0
    for r in rr:
        x = 0
        for c in r: o.paste(c, (x, y)); x += c.width + 8
        y += max(c.height for c in r) + 8
if max(o.size) > 2000: k = 2000 / max(o.size); o = o.resize((int(o.width * k), int(o.height * k)), 3)
o.save(usc)
