"""Dal .blend di lavoro al GLB grezzo dei soli pezzi nuovi. Uso: python -I esporta.py <cartella di lavoro>"""
import os, sys
import bpy
lav = os.path.abspath(sys.argv[1]); bpy.ops.wm.open_mainfile(filepath=lav + '/pesante.blend')
for o in bpy.data.objects: o.select_set(o.name in ('scheletro', 'pesante'))
bpy.context.view_layer.objects.active = bpy.data.objects['scheletro']; bpy.ops.export_scene.gltf(filepath=lav + '/pesante.glb', export_animations=False, export_format='GLB', export_yup=True, use_selection=True, export_apply=False, export_influence_nb=4, export_all_influences=False, export_image_format='AUTO')
