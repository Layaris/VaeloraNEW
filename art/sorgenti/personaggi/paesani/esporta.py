"""Scrive il GLB grezzo di una persona: maglia con pesi, scheletro (a riposo nella posa di base, ossa senza rotazione) e movimenti. Niente texture: stanno a parte, uguali per tutti."""
import os, json, struct
import numpy as np
from geo import *
import mosse, vesti
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)          # Blender -> glTF
def quat(R):
    t = np.trace(R); q = np.zeros(4)
    if t > 0: s = np.sqrt(t + 1) * 2; q[:] = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, .25 * s]
    else: i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(max(1e-12, 1 + R[i, i] - R[j, j] - R[k, k])) * 2; q[i] = .25 * s; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return q / np.linalg.norm(q)
class Glb:
    def __init__(s): s.b = bytearray(); s.j = dict(asset=dict(version='2.0', generator='Vaelora paesani'), bufferViews=[], accessors=[], scenes=[dict(nodes=[])], scene=0, nodes=[], meshes=[], materials=[], skins=[], animations=[], buffers=[])
    def acc(s, a, tipo, comp, bersaglio=None):
        a = np.ascontiguousarray(a); o = len(s.b); s.b += a.tobytes(); s.b += b'\0' * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=o, byteLength=a.nbytes); v.update({'target': bersaglio} if bersaglio else {}); s.j['bufferViews'].append(v); q = a.reshape(len(a), -1); s.j['accessors'].append(dict(bufferView=len(s.j['bufferViews']) - 1, componentType=comp, count=len(a), type=tipo, min=[float(x) for x in q.min(0)], max=[float(x) for x in q.max(0)])); return len(s.j['accessors']) - 1
    def scrivi(s, f):
        s.j['buffers'] = [dict(byteLength=len(s.b))]; s.j = {k: v for k, v in s.j.items() if v != []}; t = json.dumps(s.j).encode(); t += b' ' * (-len(t) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b))
def riposo(c):
    """Dove sta ogni osso a riposo e chi è il suo genitore, compresi gonna, occhi e palpebre."""
    pa = {n: c.ossa[n][0] for n in c.ossa}; Pb = {n: c.P0[n] for n in c.ossa}; zv = sartoria_vita(c); C0 = c.centro(zv)
    for n, (dx, dy) in vesti.OSSA_GONNA.items(): pa[n] = 'pelvis'; Pb[n] = V(C0[0] + dx, C0[1] + dy, zv)
    for k in 'lr': n = 'occhio_' + k; pa[n] = 'head'; Pb[n] = np.array(getattr(c, n)[0]); n = 'palpebra_' + k; pa[n] = 'head'; Pb[n] = np.array(getattr(c, 'occhio_' + k)[0])      # gli occhi hanno un osso loro: nel gioco seguono chi passa
    return Pb, pa
def fotogramma(c, m, t):
    """Rotazione (dalla posa di riposo) e posizione nel mondo di ogni osso all'istante t del movimento m. Un movimento può portarsi la gonna da solo: allora 'f' restituisce anche i quattro lembi."""
    r = m['f'](t % m['durata'] if m['ciclo'] else t); D, P = r[0], dict(r[1]); G = {k: D[k] @ c.D0[k].T for k in c.ossa}; gx = m['gonna'](t) if 'gonna' in m else {}; Pb, pa = riposo(c)
    if len(r) > 2: gx = {k: np.asarray(gx.get(k, (0, 0, 0)), float) + r[2].get(k, 0) for k in vesti.OSSA_GONNA}
    for k in vesti.OSSA_GONNA: G[k] = G['pelvis'] @ mosse.eul(gx.get(k, (0, 0, 0)))
    for k in ('occhio_l', 'occhio_r', 'palpebra_l', 'palpebra_r'): G[k] = G['head']
    for k in Pb:
        if k not in P: P[k] = P[pa[k]] + G[pa[k]] @ (Pb[k] - Pb[pa[k]])
    return G, P
def vive(c, usati, f, mosse_):
    """Solo mosse, senza maglia: stesse ossa del modello (usati = nomi delle ossa che il modello ha davvero)."""
    g = Glb(); j = g.j; Pb, pa = riposo(c); nomi = [n for n in Pb if n in usati]; ix = {n: i for i, n in enumerate(nomi)}; ev = {}
    for n in nomi: j['nodes'].append(dict(name=n, translation=[float(x) for x in C @ (Pb[n] - (Pb[pa[n]] if pa[n] else 0))], children=[ix[m] for m in nomi if pa[m] == n]))
    for q in j['nodes']:
        if not q['children']: q.pop('children')
    j['scenes'][0]['nodes'] = [ix[n] for n in nomi if pa[n] is None or pa[n] not in ix]
    for nome, m in mosse_.items():
        fps = m.get('fps', 24); n = int(round(m['durata'] * fps)); tt = np.arange(n + 1) * m['durata'] / n; Q = {k: [] for k in nomi}; Pp = []
        for t in tt:
            G, P = fotogramma(c, m, t); Pp.append(C @ (P['pelvis'] - c.P0['Root']))
            for k in nomi: L = G[k] if pa[k] is None or pa[k] not in ix else G[pa[k]].T @ G[k]; Q[k].append(quat(C @ L @ C.T))
        T = g.acc(tt.astype(np.float32), 'SCALAR', 5126); an = dict(name=nome, samplers=[], channels=[])
        def canale(k, dove, a, tipo): an['samplers'].append(dict(input=T, output=g.acc(a.astype(np.float32), tipo, 5126), interpolation='LINEAR')); an['channels'].append(dict(sampler=len(an['samplers']) - 1, target=dict(node=ix[k], path=dove)))
        for k in nomi:
            if k.startswith(('occhio', 'palpebra')): continue
            q = np.array(Q[k])
            for i in range(1, len(q)):
                if q[i] @ q[i-1] < 0: q[i] *= -1
            if m['ciclo']: q[-1] = q[0] * (1 if q[-1] @ q[0] > 0 else -1)
            canale(k, 'rotation', q if np.abs(q - q[0]).max() > 1e-4 else q, 'VEC4')
        Pp = np.array(Pp); Pp = Pp if not m['ciclo'] else np.vstack([Pp[:-1], Pp[:1]]); canale('pelvis', 'translation', Pp, 'VEC3'); j['animations'].append(an); ev[nome] = dict(durata=round(m['durata'], 4), eventi=m.get('eventi', []), **({'passo': round(m['passo'], 4)} if 'passo' in m else {}))
    g.scrivi(f); return ev
def scrivi_vive(c, lav, mosse_):
    b = open(os.path.join(lav, f'g_{c.nome}.glb'), 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; usati = {q['name'] for q in json.loads(b[20:20 + n])['nodes']}; ev = vive(c, usati, os.path.join(lav, f'v_{c.nome}.glb'), mosse_); json.dump(ev, open(os.path.join(lav, f'v_{c.nome}.json'), 'w')); print('vive', c.nome, {k: v['durata'] for k, v in ev.items()}, flush=True)
def persona(c, pz, R, lav):
    g = Glb(); j = g.j; Pb, pa = riposo(c); nomi = [n for n in c.ossa] + list(vesti.OSSA_GONNA) + ['occhio_l', 'palpebra_l', 'occhio_r', 'palpebra_r']
    usate = set(k for p in pz for k, w in p.pesi.items() if w.max() > .004)
    def serve(n): return n in usate or any(pa[m] == n and serve(m) for m in nomi)
    nomi = [n for n in nomi if serve(n)]; ix = {n: i for i, n in enumerate(nomi)}
    for n in nomi: t = C @ (Pb[n] - (Pb[pa[n]] if pa[n] else 0)); j['nodes'].append(dict(name=n, translation=[float(x) for x in t], children=[ix[m] for m in nomi if pa[m] == n]))
    for q in j['nodes']:
        if not q['children']: q.pop('children')
    prim = []
    for i, (gr, l) in enumerate(R.items()):
        Pv, Nv, Uv, Jv, Wv, I, o = [], [], [], [], [], [], 0
        for p, u, N in l:
            kn = [k for k in p.pesi if k in ix]; W = np.stack([p.pesi[k] for k in kn], 1); buchi = W.sum(1) < .2
            if buchi.any():      # punti lontani da ogni osso ammesso: prendono le ossa del punto vicino della stessa stoffa
                buoni = np.where(~buchi)[0]; di = [((p.v[buoni] - q) ** 2).sum(1) for q in p.v[buchi]]; W[buchi] = W[buoni[[int(x.argmin()) for x in di]]]; print('  punti senza osso', c.nome, p.nome, int(buchi.sum()), 'su', len(buchi), 'lontani al massimo', round(float(np.sqrt(max(x.min() for x in di))), 3), 'tra', p.v[buchi].min(0).round(2), p.v[buchi].max(0).round(2))
            M = min(4, W.shape[1]); s = np.argsort(-W, 1)[:, :M]; w = np.take_along_axis(W, s, 1); w = np.where(w < .01, 0, w); assert (w.sum(1) > .2).all(), (c.nome, p.nome); w = w / w.sum(1, keepdims=True); jn = np.array([ix[k] for k in kn])[s]; jn = np.where(w > 0, jn, 0); w = np.pad(w, ((0, 0), (0, 4 - M))); jn = np.pad(jn, ((0, 0), (0, 4 - M)))
            ang = [a for q in p.f for a in q]; T, k = [], 0
            for q in p.f: T += [(k, k + 1, k + 2)] + ([(k, k + 2, k + 3)] if len(q) == 4 else []); k += len(q)
            Pv.append(p.v[ang]); Nv.append(N); Uv.append(u[ang]); Jv.append(jn[ang]); Wv.append(w[ang]); I.append(np.array(T) + o); o += len(ang)
        Pv, Nv, Uv, Jv, Wv, I = map(np.vstack, (Pv, Nv, Uv, Jv, Wv, I)); key = np.hstack([np.round(Pv, 5), np.round(Nv, 2), np.round(Uv, 5)]); _, a, b = np.unique(key, axis=0, return_index=True, return_inverse=True); b = b.ravel(); I = b[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
        j['materials'].append(dict(name='paesani_' + gr, doubleSided=gr.endswith('m'), **({'alphaMode': 'MASK', 'alphaCutoff': .5} if gr.endswith('m') else {}))); at = dict(POSITION=g.acc((Pv[a] @ C.T).astype(np.float32), 'VEC3', 5126, 34962), NORMAL=g.acc(norm(Nv[a] @ C.T).astype(np.float32), 'VEC3', 5126, 34962), TEXCOORD_0=g.acc(Uv[a].astype(np.float32), 'VEC2', 5126, 34962), JOINTS_0=g.acc(Jv[a].astype(np.uint8), 'VEC4', 5121, 34962), WEIGHTS_0=g.acc(Wv[a].astype(np.float32), 'VEC4', 5126, 34962)); prim.append(dict(attributes=at, indices=g.acc(I.astype(np.uint32).ravel(), 'SCALAR', 5125, 34963), material=i))
    ib = np.tile(np.eye(4), (len(nomi), 1, 1)); ib[:, 3, :3] = -np.array([C @ Pb[n] for n in nomi]); j['meshes'].append(dict(name=c.nome, primitives=prim)); j['skins'].append(dict(name=c.nome, joints=list(range(len(nomi))), skeleton=0, inverseBindMatrices=g.acc(ib.astype(np.float32), 'MAT4', 5126))); j['nodes'].append(dict(name='corpo', mesh=0, skin=0)); j['scenes'][0]['nodes'] = [ix[n] for n in nomi if pa[n] is None or pa[n] not in ix] + [len(j['nodes']) - 1]
    ev = {}
    for nome, m in mosse.tutte(c).items():
        fps = 30; n = int(round(m['durata'] * fps)); tt = np.arange(n + 1) / fps; Q = {k: [] for k in nomi}; Pp = []
        for i, t in enumerate(tt):
            D, P = m['f'](t % m['durata'] if m['ciclo'] else t); G = {k: D[k] @ c.D0[k].T for k in c.ossa}; gx = m['gonna'](t) if 'gonna' in m else {}
            for k in vesti.OSSA_GONNA: G[k] = G['pelvis'] @ mosse.eul(gx.get(k, (0, 0, 0)))
            G['occhio_l'] = G['occhio_r'] = G['palpebra_l'] = G['palpebra_r'] = G['head']
            for k in nomi: L = G[k] if pa[k] is None or pa[k] not in ix else G[pa[k]].T @ G[k]; Q[k].append(quat(C @ L @ C.T))
            Pp.append(C @ (P['pelvis'] - c.P0['Root']))
        T = g.acc(tt.astype(np.float32), 'SCALAR', 5126); an = dict(name=nome, samplers=[], channels=[])
        def canale(k, dove, a, tipo): an['samplers'].append(dict(input=T, output=g.acc(a.astype(np.float32), tipo, 5126), interpolation='LINEAR')); an['channels'].append(dict(sampler=len(an['samplers']) - 1, target=dict(node=ix[k], path=dove)))
        for k in nomi:
            q = np.array(Q[k]); 
            for i in range(1, len(q)):
                if q[i] @ q[i-1] < 0: q[i] *= -1
            if m['ciclo']: q[-1] = q[0] * (1 if q[-1] @ q[0] > 0 else -1)
            if np.abs(q - q[0]).max() > 1e-4 or abs(q[0][3]) < .99999: canale(k, 'rotation', q, 'VEC4')
        Pp = np.array(Pp); Pp = Pp if not m['ciclo'] else np.vstack([Pp[:-1], Pp[:1]]); canale('pelvis', 'translation', Pp, 'VEC3'); j['animations'].append(an); ev[nome] = dict(durata=round(n / fps, 4), eventi=m.get('eventi', []))
    H = c.ossa['head'][1]; f = os.path.join(lav, f'g_{c.nome}.glb'); g.scrivi(f); info = dict(mosse=ev, testa=round(float(max(p.v[:, 2].max() for p in pz if p.nome in ('testa', 'cuffia', 'crocchia', 'berretto', 'cappello', 'elmo'))), 3), palpebra=round(getattr(c, 'palpebra', 0.), 3)); info.update({'ferro': [[round(float(x), 4) for x in C @ (c.tenaglia[0] + c.tenaglia[1] * .035 - c.P0['hand_l'])], [round(float(x), 4) for x in C @ c.tenaglia[1]]], 'colpo': [round(float(x), 4) for x in C @ mosse.INCUDINE]} if hasattr(c, 'tenaglia') else {}); json.dump(info, open(os.path.join(lav, f'g_{c.nome}.json'), 'w')); T = c.capo; q = [(T.posa(V(0, T.naso[1] + .006, T.bocca)), .030), (T.posa(T.oc['l'] + V(0, -.012, 0)), .034 if c.nome == 'saggio' else .021), (T.posa(T.oc['r'] + V(0, -.012, 0)), .034 if c.nome == 'saggio' else .021)]; json.dump([[*map(float, C @ a), r] for a, r in q], open(os.path.join(lav, f'fermi_{c.nome}.json'), 'w'))      # bocca e occhi: qui i triangoli non si toccano; print('scritto', f, os.path.getsize(f) // 1024, 'KB', len(nomi), 'ossa', ev)
def sartoria_vita(c): return c.ossa['spine_01'][1][2] + .03
