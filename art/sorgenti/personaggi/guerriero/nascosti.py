"""Le facce che nessuno può vedere (fondo degli occhi, dentro della bocca, corpetto sotto le cinture): nei livelli leggeri si tolgono prima di semplificare, così i triangoli restano a occhi, caviglie e cintura.
Uso: python -I nascosti.py <cartella di lavoro>. Esce nascosti.bin: i centri (metri, y in alto) dei triangoli coperti. Lo legge finisci.mjs."""
import sys, math, os
import numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
lav = os.path.abspath(sys.argv[1]); bpy.ops.wm.open_mainfile(filepath=lav + '/guerriero.blend'); V, F, S = [], [], []
for o in bpy.data.objects:
    if o.type != 'MESH' or not (o.parent and o.parent.name == 'scheletro'): continue
    me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); v = np.array([x.co[:] for x in me.vertices]) @ M[:3, :3].T + M[:3, 3]; opaco = np.array(['stoff' not in (m.name if m else '') for m in me.materials]); k = sum(map(len, V)); V.append(v)
    for t in me.loop_triangles: F.append([k + i for i in t.vertices]); S.append(bool(opaco[t.material_index]))
V = np.vstack(V); F = np.array(F); S = np.array(S); O = F[S]; B = BVHTree.FromPolygons(V.tolist(), O.tolist()); rs = np.random.RandomState(3); D = rs.normal(size=(90, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); print('triangoli', len(F), 'opachi', len(O))
A = V[O]; C = A.mean(1); N = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); l = np.linalg.norm(N, axis=1); N /= np.maximum(l, 1e-12)[:, None]; fuori = []
for i in range(len(O)):
    c = C[i]; testa, busto = c[2] > 1.64, .96 < c[2] < 1.58 and abs(c[0]) < .20      # solo dove le parti si muovono insieme: testa e busto; mai alle giunture
    if not (testa or busto): continue
    lungo = .060 if testa else .028; ok = True
    for p in (c, c * .4 + A[i, 0] * .6, c * .4 + A[i, 1] * .6, c * .4 + A[i, 2] * .6):
        for d in D:
            if d @ N[i] < .08: continue
            if B.ray_cast(Vector(p + N[i] * 4e-4), Vector(d), lungo)[0] is None: ok = False; break
        if not ok: break
    if ok: fuori.append(i)
P = C[fuori][:, [0, 2, 1]] * [1, 1, -1]; open(lav + '/nascosti.bin', 'wb').write(P.astype(np.float32).tobytes()); print('nascosti', len(fuori), 'testa', int((C[fuori][:, 2] > 1.64).sum()))
