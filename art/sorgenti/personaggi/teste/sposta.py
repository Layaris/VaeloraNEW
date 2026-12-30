"""Gli altri tagli di capelli seguono il cranio nuovo: ogni ciocca si sposta quanto la pelle attorno a lei, senza l'impronta dei tratti. Lo chiama teste.mjs tagli: python sposta.py <cartella di lavoro> <corpo>"""
import json, sys
import numpy as np
from scipy.spatial import cKDTree
lav, corpo = sys.argv[1:3]; d = np.load(f'{lav}/sposta_{corpo}.npz'); da, di = d['da'], d['di']; kd = cKDTree(da[::3]); di = di[::3]; O = []
for v in json.load(open(f'{lav}/tagli_{corpo}.json')):
    v = np.array(v).reshape(-1, 3)
    if not len(v): O.append([]); continue
    r, i = kd.query(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1), 160); w = 1 / (r ** 2 + 2.5e-5 + (.35 * r[:, :1]) ** 2); D = (di[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; O.append((v + np.stack([D[:, 0], D[:, 2], -D[:, 1]], 1)).round(6).ravel().tolist())
json.dump(O, open(f'{lav}/tagli_{corpo}_nuovo.json', 'w'))
