"""Ricetta della spada del Ninja: parte dalla sciabola del Guerriero e la fa stretta e leggera. Lama al 68% di larghezza e di spessore, guardia più raccolta, tutto l'oro diventa argento brunito, il filo e la fasciatura sono verde acqua.
Lunghezza, impugnatura e nodi base_lama e punta_lama restano quelli: bagliore, scie, prese e mosse non cambiano. Origine nel pugno, lama verso +Z, filo verso +X.
Uso: python -I ricetta.py <cartella di lavoro> [lato]     poi node finisci.mjs <cartella di lavoro>"""
import os, sys, importlib.util
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(QUI, '../../personaggi/guerriero'))
import bpy
import numpy as np
from geo import *
import trama, pittura, ricetta as rg
from trama import hx, mix
def _mod(n, f): s = importlib.util.spec_from_file_location(n, os.path.join(QUI, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
sc = _mod('sciabola', '../sciabola/ricetta.py')
STRETTA, CROCE = .68, .80
pittura.RAMPE['argento'] = ('#090A0A', '#23282A', '#5A6362', '#A0A5A2'); pittura.ARGENTO['argento'] = '#E2E6E2'      # lo stesso argento brunito di abiti e pugnali
def brunito(c, tono='#A9B2B0', q=1.): l = np.clip(c @ np.array([.3, .59, .11]), 0, 1)[..., None]; return mix(c, l * (hx(tono) / max(hx(tono))), q)
def d_lama(r):
    d = sc.d_lama(r); ax, sz = r.P[..., 0], r.P[..., 2] - sc.GUARDIA; b = np.interp(sz, sc.filo[:, 1], sc.filo[:, 0]); a = np.interp(sz, sc.dorso[:, 1], sc.dorso[:, 0]); L = np.maximum(b - a, 1e-4)
    d['c'] = brunito(d['c']) * .92; f = liscio(.016, .005, b - ax) * liscio(.0, .02, L); v = r.n(.03, 3)
    d['c'] = mix(d['c'], hx('#2E8F80'), np.clip(f * (.62 + .4 * v), 0, .85)); s = liscio(.0045, .0012, b - ax); d['c'] = mix(d['c'], hx('#A6E6D6'), s * .85); d['r'] = np.clip(d['r'] + .06 * (1 - f), .3, 1); return d
def d_guardia(r): H, _ = pittura.tavoletta(r.p.extra['tav'], r.p.Amap['tav'][..., 0], r.p.Amap['tav'][..., 1]); return pittura.metallo(r, H, .012, 'argento', .60, met=.76, ruv=.42, contr=.75)
def d_manico(r):
    d = trama.cuoio(r, '#171A1A', .5, .5); a = np.abs((((r.V + r.U * .55) / .026) % 1) - .5) * .026; b = np.abs((((r.V - r.U * .55) / .052) % 1) - .5) * .052; f = np.maximum(liscio(.0040, .0030, a), liscio(.0036, .0026, b)); k = trama.cuoio(r, '#14574C', .4, .55)
    for q in 'chrm': d[q] = mix(d[q], k[q], f) if q == 'c' else d[q] * (1 - f) + k[q] * f
    d['h'] = d['h'] + f * .0016; return d
def d_costa(r): d = trama.ferro(r, '#8F9896', .8); d['m'][:] = .85; return d
def stringi(p):
    """Dopo la pittura (che misura la lama larga): la lama si stringe sulla sua mezzeria di guardia e si assottiglia, la croce si raccoglie. Il manico non cambia."""
    if p.mat in ('lama', 'costa'): p.v = p.v * [STRETTA, STRETTA, 1]
    elif p.nome.startswith('guardia'): p.v = p.v * [CROCE, .85, 1]
if __name__ == '__main__':
    lav, lato = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1024; os.makedirs(lav, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    pu = _mod('armi_pugnali', '../pugnali/ricetta.py'); pittura.MAT['oro'] = pu.d_argento_
    for n in ('lama', 'guardia', 'manico', 'costa'): setattr(trama, 'd_' + n, globals()['d_' + n])
    pz = sc.costruisci(); u0, v0 = pz[0].uv.min(0); trama.R.u0, trama.R.v0 = float(u0), float(v0 - .1); print('densità', impacchetta(pz, lato) / 100); rg.rasterizza(pz, lato); C, N, ORM, A = rg.dipingi(pz, None, lato)
    for p in pz: stringi(p)
    im = rg.imm('sciabola_bc', C, lav, True), rg.imm('sciabola_n', N * .5 + .5, lav, False), rg.imm('sciabola_orm', ORM, lav, False); m = rg.materiale('sciabola', *im, False); ob = rg.mesh('sciabola', pz, lato, None, [m, m]); ob.modifiers.clear(); ob.vertex_groups.clear()
    while len(ob.data.uv_layers) > 1: ob.data.uv_layers.remove(ob.data.uv_layers[1])
    for n, z in (('base_lama', sc.GUARDIA + .03), ('punta_lama', sc.GUARDIA + sc.PUNTA - .02)): e = bpy.data.objects.new(n, None); e.location = (float(np.interp(z - sc.GUARDIA, sc.filo[:, 1], sc.filo[:, 0])) * .5 * STRETTA, 0, z); bpy.context.scene.collection.objects.link(e); e.parent = ob
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(lav), 'spada_ninja.glb'), export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_image_format='AUTO')
