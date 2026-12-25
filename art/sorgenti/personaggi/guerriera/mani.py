"""Le mani di una donna: dita già un poco piegate, così si chiudono sull'elsa. Le usano la Guerriera e la Ninja."""
import numpy as np
from geo import *
PIEGA = {'index': (10, 16), 'middle': (10, 16), 'ring': (12, 18), 'pinky': (16, 22), 'thumb': (18, 30)}      # gradi in più alla seconda e alla terza falange
def mano(p, c):
    """La sua mano ha dita più sottili di quella del Guerriero e le ossa le chiudono sull'elsa con la misura di lui: qui le dita nascono già un poco piegate, così i polpastrelli arrivano sul manico."""
    l = p.nome[-2:]; s = V(1 if l == '_l' else -1, 1, 1); H = lambda n: c.ossa[n + '_l'][0] * s; H0 = H('hand'); dm = norm(H('middle_01') - H0); la = norm(perp_(H('index_01') - H('pinky_01'), dm)); pr = c.presa * s - H0; n_ = norm(perp_(perp_(pr, dm), la)); ax0 = np.cross(dm, n_); v = p.v.copy()
    for d, (a2, a3) in PIEGA.items():
        A, B, C = H(d + '_01'), H(d + '_02'), H(d + '_03'); w2, w3 = [np.asarray(p.pesi.get(f'{d}_0{i}{l}', 0 * p.v[:, 0]))[:, None] for i in (2, 3)]; ax = ax0 if d != 'thumb' else norm(np.cross(B - A, C - B)); R2, R3 = gira(ax, a2), gira(ax, a3)
        q3 = C + (p.v - C) @ R3.T; v = v + w2 * (B + (p.v - B) @ R2.T - p.v) + w3 * (B + (q3 - B) @ R2.T - p.v)
    p.v = v
perp_ = lambda a, b: a - b * (a @ b)
def gira(u, g): a = np.radians(g); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
