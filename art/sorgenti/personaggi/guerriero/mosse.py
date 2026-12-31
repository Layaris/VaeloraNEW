"""Calcola le mosse e le scrive in un file di lavoro. Uso: [ARMA=spadone] mosse.py <scheletro.json> <uscita.json> [nomi...]"""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import math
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
MAGIE = 'attacco|urlo|pestone|lama_|pelle|spirito|furia|ruota|guscio|velo|patto|scudo|ardore|fonte|ali_|pioggia|veleno'
def fermata(m, dopo=0.):
    """Il tratto più lungo, dopo l'istante `dopo` e prima della fine del colpo, in cui il ferro quasi non si muove (sotto 0,8 m/s): se passa il decimo di secondo la mossa sembra a scatti (Daniele, 27/12). Quanti secondi, e da che frazione."""
    if m.ciclo or not getattr(m, 'lame', None): return 0., 0.
    X = np.array([x[0] for x in m.lame]); v = np.linalg.norm(np.gradient(X, 1 / m.fps, axis=0), axis=1); n = int(m.durata * m.fps); r = q = a = 0; S0 = float(os.environ.get('SOTTO', .8))
    for i in range(int(math.ceil(dopo * n)) + 3 if dopo else 0, n):
        q = q + 1 if v[i] < S0 else 0
        if q > r: r, a = q, i - q + 1
    return r / m.fps, a / m.fps / m.durata
RITMO = {'': .5, 'spadone': .571, 'pugnali': .4, 'spada_ninja': .556, 'eclissario': .5, 'ventaglio': .526, 'arco': .588}
def corre(m):
    """Il colpo base visto da chi gioca: quanto corrono mani e testa fuori dal taglio (prima di 0,2 e dopo 0,62), al ritmo vero dell'arma. Oltre gli 8 metri al secondo è uno scatto (Daniele, 27/12)."""
    if not m.nome.startswith('attacco') or 'P' not in m.info[0]: return ''
    d = RITMO.get(os.environ.get('ARMA', ''), .5); r = []
    for o, che in (('hand_r', 'mano'), ('hand_l', 'sinistra'), ('head', 'testa')):
        try: X = np.array([i['P'][o] for i in m.info])
        except KeyError: continue
        v = np.linalg.norm(np.gradient(X, 1 / m.fps, axis=0), axis=1) * m.durata / d; u = np.arange(len(v)) / m.fps / m.durata; ok = (u < .2) | ((u > .62) & (u <= 1.02)); v = np.where(ok, v, 0); i = int(v.argmax()); r.append(f'{che} {v[i]:.0f} a {u[i]:.2f}')
    return '  corre ' + ', '.join(r)
def fermo(m): r, a = fermata(m); return f'  fermo {r:.2f} s da {a:.2f}' if r else ''
ATTIVE = 'attacco|alito|furia|fenice|saetta|tempesta|lancia|scintilla|scudo|ardore|fonte|ali_'
def faccia(m):
    """Il ventaglio mostra la faccia a chi guarda da dietro o da davanti: quanto gira nella presa, radianti, 41 valori. Le due facce valgono uguale, quindi non fa mai più di un quarto di giro."""
    b = np.array([x[1] for x in m.lame]); e = np.array([x[2] for x in m.lame]); y = np.array([0., 1., 0.]); w = np.cross(b, y); q = np.linalg.norm(w, axis=1); w = w / np.maximum(q, 1e-6)[:, None]; e = e - b * (e * b).sum(1, keepdims=True)
    a = np.unwrap(np.arctan2((b * np.cross(e, w)).sum(1), (e * w).sum(1)) * 2) / 2; p = np.clip((q - .15) / .5, 0, 1) + 1e-3; u = np.arange(len(a)) / m.fps / m.durata; k = np.exp(-.5 * (np.arange(-9, 10) / 4.) ** 2); pad = lambda v: np.convolve(np.pad(v, 9, 'edge'), k, 'valid')
    a -= np.pi * np.round((a * p).sum() / p.sum() / np.pi); a = pad(a * p) / pad(p); a = 1.75 * np.tanh(a / 1.75); z = np.linspace(0, 1, 41); i = np.clip(z / .16, 0, 1); return [round(float(x), 2) for x in np.interp(z, u, a) * i * i * (3 - 2 * i)]
def rada(o):
    """A terra non serve un istante ogni sessantesimo: se ne tiene uno sì e uno no, la metà del peso (29/12)"""
    if o['fps'] != 60 or o['n'] % 2 == 0: return
    n, k = o['n'], len(o['ossa']); o['q'] = [x for i in range(0, n, 2) for x in o['q'][i * k * 4:(i + 1) * k * 4]]; o['p'] = [x for i in range(0, n, 2) for x in o['p'][i * 3:i * 3 + 3]]; o['radice'] = o['radice'][::2]
    if o.get('due'): o['due'] = o['due'][::2]
    o['_torce'] = {l: v[::2] for l, v in o['_torce'].items()}; o['n'] = (n + 1) // 2; o['fps'] = 30
if __name__ == '__main__':
    t0 = time.time(); sk = leggi(sys.argv[1]); mv.SK = sk; mv.DATI = os.path.dirname(os.path.abspath(sys.argv[1])) + '/'; out = {}; arma = os.environ.get('ARMA', '')
    if arma: import importlib; q = importlib.import_module({'pugnali': 'pugnali_avanti'}.get(arma, arma)); sk.elsa, sk.lama, sk.coppia = q.ELSA, q.LAMA, getattr(q, 'COPPIA', None); sk.coppia_r = getattr(q, 'COPPIA_R', 1); sk.arriva, sk.molla = getattr(q, 'ARRIVA', (.040, .86)); sk.vuota = getattr(q, 'VUOTA', False); sk.tira = getattr(q, 'TIRA', False)
    mosse = (q if arma else mv).tutte()
    SOLO = os.environ.get('SOLO')
    if SOLO:      # per provare qualche colpo in pochi secondi: solo quelli, il resto non si calcola
        import vero; mosse = list((importlib.import_module({'spadone': 'vero_due', 'pugnali': 'vero_paio', 'ventaglio': 'vero_vento', 'eclissario': 'vero_luna'}[arma]).serie(sk, mv.DATI, *([next(m for m in mosse if m.nome == 'guardia')] if arma in ('spadone', 'pugnali') else [])) if arma else vero.serie(sk, mv.DATI)).values())
    elif not arma: import vero; nuove = vero.serie(sk, mv.DATI); vecchie = vero.passi(sk, mv.DATI, [m for m in mosse if m.nome not in nuove]); nuove.update(vero.ricuci(sk, nuove['guardia'], vecchie)); import agili; nuove.update(agili.urti(sk, nuove['guardia'].finale, nuove['guardia'].dove(0))); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'spadone' and not SOLO: import vero_due; nuove = vero_due.serie(sk, mv.DATI, next(m for m in mosse if m.nome == 'guardia')); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'pugnali' and not SOLO: import vero_paio; nuove = vero_paio.serie(sk, mv.DATI, next(m for m in mosse if m.nome == 'guardia')); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'spada_ninja' and not SOLO: import vero_lampo; nuove = vero_lampo.serie(sk, mv.DATI, next(m for m in mosse if m.nome == 'guardia')); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'eclissario' and not SOLO: import vero_luna; nuove = vero_luna.serie(sk, mv.DATI); vecchie = vero_luna.passi(sk, mv.DATI, [m for m in mosse if m.nome not in nuove]); nuove.update(vero_luna.ricuci(sk, nuove['guardia'], vecchie)); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma == 'ventaglio' and not SOLO: import vero_vento; nuove = vero_vento.serie(sk, mv.DATI); vero_vento.passi(sk, mv.DATI, [m for m in mosse if m.nome not in nuove]); mosse = [nuove.pop(m.nome, m) for m in mosse] + list(nuove.values())
    if arma in ('pugnali', 'spada_ninja', 'arco', 'ventaglio'): import agili; mosse = [agili.distese(m) if arma != 'arco' and not m.ciclo else m for m in mosse] if SOLO else agili.finisci(sk, mv.DATI, arma, mosse)
    import filo_lama; OSSA = json.load(open(sys.argv[1]))
    for m in mosse:
        if len(sys.argv) > 3 and m.nome not in sys.argv[3:]: continue
        sk.arriva, sk.molla = getattr(m, 'arriva', q.ARRIVA if arma and hasattr(q, 'ARRIVA') else (.040, .86))      # una mossa può averne una sua
        nomi, Q, pz = locali(sk, m)
        for _ in range(2):      # le mosse scritte a mano si fermavano in posa: il tratto fermo dopo l'ultimo colpo si accorcia, il ritorno prende il tempo che avanza
            r, x = fermata(m, max([t for t, n in m.eventi if n == 'colpo'], default=0.)) if hasattr(m, 'can') and re.match(MAGIE, m.nome) else (0, 0)
            if r <= .10: break
            import vero; u = r / m.durata; vero.scorre(m, [(x, x + u, x + .06 / m.durata)]); nomi, Q, pz = locali(sk, m)
        st = np.interp(np.arange(m.n) / m.fps, np.arange(len(m.strada)) / 240, m.strada)
        out[m.nome] = dict(**({'vera': True} if type(m).__name__ in ('Vero', 'Due', 'Paio', 'Luna', 'Vento', 'Attesa', 'Cucita') else {}), **({'gira': faccia(m)} if arma == 'ventaglio' and re.match(ATTIVE, m.nome) else {}), **({'lame': m.tagli} if sk.coppia and not sk.vuota and getattr(m, 'tagli', None) else {}), _tagli=getattr(m, 'tagli', None) or {}, **({'corda': m.corda} if getattr(m, 'corda', None) else {}), n=m.n, fps=m.fps, durata=m.durata, coda=m.coda, ciclo=m.ciclo, eventi=m.eventi, ossa=nomi, q=np.round(Q, 5).ravel().tolist(), p=np.round(pz, 5).ravel().tolist(), radice=np.round(st, 4).tolist(), strada60=np.round(m.metri(np.arange(int(round(m.tot * 60)) + 1) / 60), 3).tolist(), appoggi=appoggi(m), da=m.viene, _torce={k: [round(i['polso_' + k][1], 1) for i in m.info] for k in 'lr'}, vel={'corre': mv.V_CORSA, 'cammina': mv.V_PASSO}.get(m.nome.split('_')[0]) if m.ciclo else None, terra=getattr(m, 'app', None), due=[round(float(np.ravel(p['due'])[0]), 3) for p in m.pose] if arma and not sk.coppia else None)
        if arma not in ('ventaglio', 'campana', 'arco', 'mestieri'): filo_lama.metti(out[m.nome], OSSA, bool(sk.coppia and not sk.vuota), m.nome)      # il ferro gira nel pugno quanto manca perché ogni colpo tagli con il filo
        mx = lambda k: max(i.get(k, 0) for i in m.info); print(f'{m.nome:16s} n{m.n:4d}  tira r {mx("tira_r"):.3f} l {mx("tira_l"):.3f}  gamba l {mx("manca_l"):.3f} r {mx("manca_r"):.3f}  polso {max(i["polso_r"][0] for i in m.info):.0f} torce {max(abs(i["polso_r"][1]) for i in m.info):.0f}{fermo(m)}{corre(m)}' + ''.join(f'  piede {l} non arriva a {max(range(m.n), key=lambda i: m.info[i].get("manca_" + l, 0)) / m.fps / m.durata:.2f}' for l in 'lr' if mx('manca_' + l) > .06))
    if arma in ('', 'spadone', 'eclissario'): [rada(out[n]) for n in ('morte', 'caduta') if n in out]
    json.dump(out, open(sys.argv[2], 'w')) if len(out) else 0; print(round(time.time() - t0, 1), 's')
