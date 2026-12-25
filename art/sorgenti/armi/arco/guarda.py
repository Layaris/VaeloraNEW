"""Scatti veloci di arco, freccia e faretra. Uso: python -I guarda.py <cartella di lavoro> <uscita.png> [altezza]"""
import os, sys, math
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy, studio
from PIL import Image
lav, usc = os.path.abspath(sys.argv[1]), sys.argv[2]; H = int(sys.argv[3]) if len(sys.argv) > 3 else 900
bpy.ops.wm.open_mainfile(filepath=lav + '/arco.blend'); studio.allestisci(int(os.environ.get('CAMP', 16)))
for o in bpy.data.objects: o.hide_render = o.name.endswith(('_l1', '_l2')) if 'LIV' not in os.environ else (o.type == 'MESH' and o.name[-1] != os.environ['LIV'])
for n, v in (('freccia', (.42, .425, .10)), ('faretra', (.80, 0, .13))): o = bpy.data.objects[n]; o.location = v if n == 'faretra' else (.42, 0, -.29); o.rotation_euler = (0, 0, math.pi) if n == 'faretra' else (math.pi / 2 * 0 - math.pi / 2, 0, 0)
R = []; scuro = 'TAVOLA' in os.environ
for nome, az, c, a, w in ((('lato', 82, (0, .03, .127), 1.56, .60), ('presa', 50, (0, .0, .10), .42, .75), ('cima', 70, (0, .09, .74), .30, .75), ('freccia', 60, (.42, 0, .50), .20, .50), ('penne', 60, (.42, 0, -.22), .20, .5), ('faretra', 24, (.80, 0, .16), .66, .60))): studio.scatta(lav + '/v.png', c, a, az=az, el=4, w=int(H * w), h=H); R.append(Image.open(lav + '/v.png').convert('RGB'))
o = Image.new('RGB', (sum(i.width + 4 for i in R), H)); x = 0
for i in R: o.paste(i, (x, 0)); x += i.width + 4
o.save(usc)
