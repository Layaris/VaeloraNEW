"""Dal .blend di lavoro ai GLB grezzi del modello (con i suoi pezzi staccabili, se ne ha) e della sciabola. Vale anche per il Ninja. Le mosse del gioco nascono altrove: qui non si toccano mai.
Uso: python -I esporta.py <cartella di lavoro>"""
import os, sys
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import bpy
lav = os.path.abspath(sys.argv[1])
K = dict(export_format='GLB', export_yup=True, use_selection=True, export_apply=False, export_influence_nb=4, export_all_influences=False, export_image_format='AUTO')
def sel(*n):
    for o in bpy.data.objects: o.select_set(o.name in n)
    bpy.context.view_layer.objects.active = bpy.data.objects[n[0]]
bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); sel('scheletro', *[o.name for o in bpy.data.objects if o.type == 'MESH' and o.parent and o.parent.name == 'scheletro']); bpy.ops.export_scene.gltf(filepath=lav + '/guerriero.glb', export_animations=False, **K)
if os.path.exists(lav + '/sciabola.blend'): bpy.ops.wm.open_mainfile(filepath=lav + '/sciabola.blend'); sel('sciabola', 'base_lama', 'punta_lama'); bpy.ops.export_scene.gltf(filepath=lav + '/sciabola.glb', export_animations=False, **K)
