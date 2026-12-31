"""Sposta l'attaccatura dei capelli sulla testa nuova: gli stessi punti della pelle, portati dove li porta teste/testa.py. Uso: python attacca.py <cartella di lavoro di testa.py> <corpo> <cartella con corpo.json della testa di partenza> <cartella con corpo.json di adesso>
Riscrive in attaccature.json la riga <corpo>; la riga <corpo>_base resta quella della testa di partenza, su cui dipinge tinte.py."""
import json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, QUI); sys.dont_write_bytecode = True
import ciocche
lav, corpo, prima, dopo = sys.argv[1:5]; F = QUI + '/attaccature.json'; A = json.load(open(F)); d = np.load(f'{lav}/sposta_{corpo}.npz'); K = cKDTree(d['da'])
b, n = ciocche.Capo(prima, corpo + '_base'), ciocche.Capo(dopo, corpo); P = []
for g in np.linspace(-180, 180, 145):
    p = math.radians(g); v = b.verso(p, b.orlo(p)); P.append(b.C + v * b.raggio(v))      # millimetri: x, avanti, su
P = np.array(P); q = np.stack([P[:, 0], -P[:, 1], P[:, 2]], 1) / 1e3; r, i = K.query(q, 8); w = 1 / (r ** 2 + 1e-8); s = (d['di'][i] * w[..., None]).sum(1) / w.sum(1)[:, None] * 1e3; Q = P + np.stack([s[:, 0], -s[:, 1], s[:, 2]], 1)
D = Q - n.C; D /= np.linalg.norm(D, axis=1)[:, None]; ph, th = np.degrees(np.arctan2(D[:, 0], D[:, 1])), np.arccos(np.clip(D[:, 2], -1, 1)); o = np.argsort(ph); a = np.arange(0, 181, 5.); m = (np.interp(a, ph[o], th[o], period=360) + np.interp(-a, ph[o], th[o], period=360)) / 2
if os.path.exists(f'{lav}/ciglia_{corpo}.json'): open(f'{dopo}/ciglia.json', 'w').write(open(f'{lav}/ciglia_{corpo}.json').read())      # l'orlo delle palpebre, per le ciglia di chiome.py
A[corpo] = np.round(m, 3).tolist(); json.dump(A, open(F, 'w'), ensure_ascii=False); print(corpo, 'attaccatura: fronte', A[corpo + '_base'][0], '->', A[corpo][0], 'orecchio', A[corpo + '_base'][18], '->', A[corpo][18], 'nuca', A[corpo + '_base'][36], '->', A[corpo][36])
