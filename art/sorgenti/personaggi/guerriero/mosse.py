"""Calcola le mosse e le scrive in un file di lavoro. Uso: [ARMA=spadone] mosse.py <scheletro.json> <uscita.json> [nomi...]"""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import movimenti as mv
from scheletro import Scheletro, quat
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)          # Blender -> glTF
def leggi(f):
    j = json.load(open(f)); o = {n: (v['p'], C.T @ np.array(v['t']), None) for n, v in j.items()}
    def mat(q): x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    return Scheletro(o, {n: mat(v['q']) for n, v in j.items()})
SECONDARIE = ('falda', 'tab_', 'str_', 'blu_', 'rosso', 'strac', 'capo', 'capelli', 'presa_l', 'schiena', 'Root')
def locali(sk, m):
    W, B = m.campiona(sk); nomi = [n for n in sk.ordine if not n.startswith(SECONDARIE) or (sk.coppia and n == 'presa_l')]; R = sk.r; Q = np.zeros((m.n, len(nomi), 4)); root = np.array(sk.H('Root')); pz = np.zeros((m.n, 3))
    for i, D in enumerate(W):
        G = {n: C @ D[n] @ C.T @ R[n] for n in nomi}; G['Root'] = R['Root']
        for j, n in enumerate(nomi): Q[i, j] = quat(G[sk.o[n][0]].T @ G[n]); 
        pz[i] = R['Root'].T @ C @ (sk.H('pelvis') + B[i] - root)
    for i in range(1, m.n): s = np.sum(Q[i] * Q[i-1], 1) < 0; Q[i][s] *= -1
    if m.ciclo: s = np.sign(np.sum(Q[-1] * Q[0], 1)); Q[-1] = Q[0] * s[:, None]; pz[-1] = pz[0]
    return nomi, Q, pz
def appoggi(m):
    """Intervalli in cui il piede è fermo nel mondo, letti dalle pose finali."""
    out = {}; n = m.n; st = np.interp(np.arange(n) / m.fps, np.arange(len(m.strada)) / 240, m.strada)
    for k in 'lr':
        A = np.array([p['p' + k] for p in m.pose]); A[:, 1] -= st;      # le pose sono rispetto al personaggio che avanza: si torna nel mondo
        v = np.hypot(*np.diff(A[:, :2], axis=0).T) * m.fps; v = np.minimum(np.r_[v, v[-1]], np.r_[v[0], v]); ok = (A[:, 2] < (.014 if getattr(m, 'passo', 1) < 1 else .006)) & (v < .2); g = []; i = 0
        while i < n:
            if ok[i]:
                j = i
                while j + 1 < n and ok[j + 1] and np.linalg.norm(A[j + 1, :2] - A[i, :2]) < .025: j += 1
                if j > i + 1: g.append([round(i / m.fps, 3), round(j / m.fps, 3)])
                i = j
            i += 1
        out[k] = g
    return out
def gira(m):
    """Quanto il ferro deve girare nella presa perché il filo guardi dove va la lama, radianti: 41 valori lungo la durata. Fuori dal taglio torna dritto."""
    X = np.array([x[0] for x in m.lame]); b = np.array([x[1] for x in m.lame]); e = np.array([x[2] for x in m.lame]); v = np.gradient(X, 1 / m.fps, axis=0); v -= b * (v * b).sum(1, keepdims=True); u = np.arange(len(X)) / m.fps / m.durata; q0, q1 = m.tagli['r'][0]
    a = np.arctan2((b * np.cross(e, v)).sum(1), (e * v).sum(1)); d = (u >= q0 - .02) & (u <= q1 + .02); g = np.unwrap(a[d]); g -= 2 * np.pi * np.round(g.mean() / (2 * np.pi)); w = lambda x: np.interp(x, [q0 - .14, q0 - .02, q1 + .02, q1 + .22], [0, 1, 1, 0]); z = np.linspace(0, 1, 41); w_ = w(z); w_ = w_ * w_ * (3 - 2 * w_)
    r = np.interp(z, u[d], g) * w_; k = np.array([1, 2, 3, 2, 1]) / 9.; r = np.convolve(np.pad(r, 2, 'edge'), k, 'valid'); return [round(float(x), 2) for x in r]
ATTIVE = 'attacco|alito|furia|fenice|saetta|tempesta|lancia|scintilla|scudo|ardore|fonte|ali_'
def faccia(m):
    """Il ventaglio mostra la faccia a chi guarda da dietro o da davanti: quanto gira nella presa, radianti, 41 valori. Le due facce valgono uguale, quindi non fa mai più di un quarto di giro."""
    b = np.array([x[1] for x in m.lame]); e = np.array([x[2] for x in m.lame]); y = np.array([0., 1., 0.]); w = np.cross(b, y); q = np.linalg.norm(w, axis=1); w = w / np.maximum(q, 1e-6)[:, None]; e = e - b * (e * b).sum(1, keepdims=True)
    a = np.unwrap(np.arctan2((b * np.cross(e, w)).sum(1), (e * w).sum(1)) * 2) / 2; p = np.clip((q - .15) / .5, 0, 1) + 1e-3; u = np.arange(len(a)) / m.fps / m.durata; k = np.exp(-.5 * (np.arange(-9, 10) / 4.) ** 2); pad = lambda v: np.convolve(np.pad(v, 9, 'edge'), k, 'valid')
    a -= np.pi * np.round((a * p).sum() / p.sum() / np.pi); a = pad(a * p) / pad(p); z = np.linspace(0, 1, 41); i = np.clip(z / .16, 0, 1); return [round(float(x), 2) for x in np.interp(z, u, a) * i * i * (3 - 2 * i)]
if __name__ == '__main__':
    t0 = time.time(); sk = leggi(sys.argv[1]); mv.SK = sk; mv.DATI = os.path.dirname(os.path.abspath(sys.argv[1])) + '/'; out = {}; arma = os.environ.get('ARMA', '')
    if arma: import importlib; q = importlib.import_module({'pugnali': 'pugnali_avanti'}.get(arma, arma)); sk.elsa, sk.lama, sk.coppia = q.ELSA, q.LAMA, getattr(q, 'COPPIA', None); sk.coppia_r = getattr(q, 'COPPIA_R', 1); sk.arriva, sk.molla = getattr(q, 'ARRIVA', (.040, .86)); sk.vuota = getattr(q, 'VUOTA', False); sk.tira = getattr(q, 'TIRA', False)
    mosse = (q if arma else mv).tutte()
    if not arma: import vero; nuove = vero.serie(sk, mv.DATI); vero.passi(sk, mv.DATI, [m for m in mosse if m.nome not in nuove]); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'spadone': import vero_due; nuove = vero_due.serie(sk, mv.DATI, next(m for m in mosse if m.nome == 'guardia')); mosse = [nuove.get(m.nome, m) for m in mosse]
    if arma == 'pugnali': import vero_paio; nuove = vero_paio.serie(sk, mv.DATI, next(m for m in mosse if m.nome == 'guardia')); mosse = [nuove.get(m.nome, m) for m in mosse]
    if arma == 'eclissario': import vero_luna; nuove = vero_luna.serie(sk, mv.DATI); vero_luna.passi(sk, mv.DATI, [m for m in mosse if m.nome not in nuove]); mosse = [nuove.get(m.nome, m) for m in mosse]
    for m in mosse:
        if len(sys.argv) > 3 and m.nome not in sys.argv[3:]: continue
        sk.arriva, sk.molla = getattr(m, 'arriva', q.ARRIVA if arma and hasattr(q, 'ARRIVA') else (.040, .86))      # una mossa può averne una sua
        nomi, Q, pz = locali(sk, m); st = np.interp(np.arange(m.n) / m.fps, np.arange(len(m.strada)) / 240, m.strada)
        out[m.nome] = dict(**({'vera': True} if type(m).__name__ in ('Vero', 'Due', 'Paio', 'Luna') else {}), **({'gira': faccia(m)} if arma == 'ventaglio' and re.match(ATTIVE, m.nome) else {'gira': gira(m)} if (sk.vuota or getattr(m, 'sola', False)) and getattr(m, 'tagli', None) else {'lame': m.tagli} if getattr(m, 'tagli', None) else {}), **({'corda': m.corda} if getattr(m, 'corda', None) else {}), n=m.n, fps=m.fps, durata=m.durata, coda=m.coda, ciclo=m.ciclo, eventi=m.eventi, ossa=nomi, q=np.round(Q, 5).ravel().tolist(), p=np.round(pz, 5).ravel().tolist(), radice=np.round(st, 4).tolist(), strada60=np.round(m.metri(np.arange(int(round(m.tot * 60)) + 1) / 60), 3).tolist(), appoggi=appoggi(m), da=m.viene, _torce={k: [round(i['polso_' + k][1], 1) for i in m.info] for k in 'lr'}, vel={'corre': mv.V_CORSA, 'cammina': mv.V_PASSO}.get(m.nome.split('_')[0]) if m.ciclo else None, terra=getattr(m, 'app', None), due=[round(float(np.ravel(p['due'])[0]), 3) for p in m.pose] if arma and not sk.coppia else None)
        mx = lambda k: max(i.get(k, 0) for i in m.info); print(f'{m.nome:16s} n{m.n:4d}  tira r {mx("tira_r"):.3f} l {mx("tira_l"):.3f}  gamba l {mx("manca_l"):.3f} r {mx("manca_r"):.3f}  polso {max(i["polso_r"][0] for i in m.info):.0f} torce {max(abs(i["polso_r"][1]) for i in m.info):.0f}')
    json.dump(out, open(sys.argv[2], 'w')) if len(out) else 0; print(round(time.time() - t0, 1), 's')
