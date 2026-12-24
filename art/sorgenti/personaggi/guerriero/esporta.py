"""Dal .blend di lavoro ai GLB grezzi (modello senza animazioni + animazioni a parte) e agli eventi delle mosse.
Uso: python -I esporta.py <cartella di lavoro> [modello|mosse|tutto]"""
import os, sys, json
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI)
import bpy
import movimenti as mv
lav = os.path.abspath(sys.argv[1]); cosa = sys.argv[2] if len(sys.argv) > 2 else 'tutto'
K = dict(export_format='GLB', export_yup=True, use_selection=True, export_apply=False, export_influence_nb=4, export_all_influences=False, export_image_format='AUTO')
def sel(*n):
    for o in bpy.data.objects: o.select_set(o.name in n)
    bpy.context.view_layer.objects.active = bpy.data.objects[n[0]]
if cosa in ('modello', 'tutto'):
    bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); sel('scheletro', 'guerriero'); bpy.ops.export_scene.gltf(filepath=lav + '/guerriero.glb', export_animations=False, **K)
    if os.path.exists(lav + '/sciabola.blend'): bpy.ops.wm.open_mainfile(filepath=lav + '/sciabola.blend'); sel('sciabola', 'base_lama', 'punta_lama'); bpy.ops.export_scene.gltf(filepath=lav + '/sciabola.glb', export_animations=False, **K)
if cosa in ('mosse', 'tutto'):
    bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); ao = bpy.data.objects['scheletro']; me = bpy.data.objects['guerriero']; bpy.data.objects.remove(me); bpy.context.scene.render.fps = mv.FPS; mm = mv.scrivi(ao); sel('scheletro')
    bpy.ops.export_scene.gltf(filepath=lav + '/guerriero_mosse.glb', export_animations=True, export_animation_mode='ACTIONS', export_frame_range=False, export_force_sampling=False, export_optimize_animation_size=True, export_skins=True, export_reset_pose_bones=True, **{k: v for k, v in K.items() if k != 'export_apply'})
    json.dump({m.nome: dict(durata=round(m.durata, 4), ciclo=m.ciclo, eventi=m.eventi) for m in mm}, open(lav + '/mosse.json', 'w'))
