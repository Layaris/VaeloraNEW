"""La versione da lontano di un modello già cotto: meno facce, stesse immagini (le rimpicciolisce comprimi.mjs).
Uso: python3 art/sorgenti/mestieri/leggero.py <cartella dei glb grezzi> <cartella di uscita> [quota=0.2] nomi...     poi: node tools/comprimi.mjs <uscita>/<nome>.glb apps/client/public/modelli/cose/<nome>_lontano.glb 1 --lato=256"""
import os, sys, bpy
da, a = sys.argv[1:3]; resto = sys.argv[3:]; quota = float(resto.pop(0)) if resto[0][0] in '.0123456789' else .2; os.makedirs(a, exist_ok=True)
for n in resto:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(da, n + '.glb'), merge_vertices=True); prima = dopo = 0
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        prima += len(o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = quota; d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); dopo += len(o.data.polygons)
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.join(a, n + '.glb'), export_format='GLB', use_selection=True, export_animations=False, export_extras=True); print(n, prima, '->', dopo, 'triangoli', flush=True)
