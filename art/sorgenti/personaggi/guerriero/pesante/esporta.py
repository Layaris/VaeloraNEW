"""Dal .blend di lavoro al GLB grezzo dei soli pezzi nuovi. Uso: python -I esporta.py <cartella di lavoro> [_f per la Guerriera]"""
import os, sys
import bpy
lav, chi = os.path.abspath(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else ''; bpy.ops.wm.open_mainfile(filepath=f'{lav}/pesante{chi}.blend')
for o in bpy.data.objects: o.select_set(o.name in ('scheletro', 'pesante'))
bpy.context.view_layer.objects.active = bpy.data.objects['scheletro']; bpy.ops.export_scene.gltf(filepath=f'{lav}/pesante{chi}.glb', export_animations=False, export_format='GLB', export_yup=True, use_selection=True, export_apply=False, export_influence_nb=4, export_all_influences=False, export_image_format='AUTO')
