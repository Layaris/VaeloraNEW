"""Le mosse dei nemici umani. Non si inventano ossa nuove: i giri di ogni osso nel mondo, presi dalle nostre mosse gia' approvate, passano sul corpo del predone.
Spada, passo, corsa, caduta e morte vengono dal guerriero; arco e parata dallo scheletro. Poi il portamento proprio (schiena curva, ginocchia piegate) e i piedi rimessi a terra."""
import json, os, subprocess
import numpy as np
from forma import V, unita, Rx, Ry, Rz, gradino
QUI = os.path.dirname(os.path.abspath(__file__)); MOD = os.path.abspath(QUI + '/../../../apps/client/public/modelli')
def R_(q): x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
def minima(a, b):
    a, b = unita(np.array(a, float)), unita(np.array(b, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / max(1 + c, 1e-6)
def attorno(v, a): K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def quat(R):
    m = R; q = np.stack([m[:, 2, 1] - m[:, 1, 2], m[:, 0, 2] - m[:, 2, 0], m[:, 1, 0] - m[:, 0, 1], 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1); tr = q[:, 3]; r = np.zeros_like(q)
    for i in range(len(m)):
        if tr[i] > .05: r[i] = q[i]
        else: j = int(np.argmax(np.diag(m[i]))); a, b = (j + 1) % 3, (j + 2) % 3; v = np.zeros(4); v[j] = 1 + m[i, j, j] - m[i, a, a] - m[i, b, b]; v[a] = m[i, a, j] + m[i, j, a]; v[b] = m[i, b, j] + m[i, j, b]; v[3] = m[i, b, a] - m[i, a, b]; r[i] = v
    r /= np.linalg.norm(r, axis=1, keepdims=True)
    for i in range(1, len(r)):
        if r[i] @ r[i - 1] < 0: r[i] *= -1
    return r
def leggi(f, lav, *clip):
    j = f'{lav}/{os.path.basename(f)}.json'; subprocess.run(['node', QUI + '/leggi_mosse.mjs', f'{MOD}/{f}', j, *clip], check=True, stdout=subprocess.DEVNULL); return json.load(open(j))
def campiona(tr, T):
    t, v = np.array(tr['t']), np.array(tr['v'], float); i = np.clip(np.searchsorted(t, T, 'right') - 1, 0, max(len(t) - 2, 0)); k = np.clip((T - t[i]) / np.maximum(t[np.minimum(i + 1, len(t) - 1)] - t[i], 1e-9), 0, 1)[:, None]; a, b = v[i], v[np.minimum(i + 1, len(t) - 1)]
    if tr['via'] == 'rotation': b = np.where(((a * b).sum(1) < 0)[:, None], -b, b); r = a + (b - a) * k; return r / np.linalg.norm(r, axis=1, keepdims=True)
    return a + (b - a) * k
class Fonte:
    """Giri di ogni osso rispetto al riposo, nel mondo, e strada del bacino."""
    def __init__(s, riposo, mosse, flat):
        N = riposo['nodi']; s.nome = [n['nome'] for n in N]; s.ix = {n: i for i, n in enumerate(s.nome)}; s.pa = [n['padre'] for n in N]; p = riposo['pelli'][0]; M = np.array(p['inv']).reshape(-1, 4, 4).transpose(0, 2, 1); s.R0, s.P0 = {}, {}
        for n, m in zip(p['ossa'], M): w = np.linalg.inv(m); u, _, v = np.linalg.svd(w[:3, :3]); s.R0[n] = u @ v; s.P0[n] = w[:3, 3]
        s.N, s.mn, s.clip = N, [n['nome'] for n in mosse['nodi']], mosse['clip']
        s.sc = np.linalg.norm(np.linalg.inv(M[0])[:3, 0])
    def mondo(s, clip, fps=30):
        tr = s.clip[clip]; fine = max(x['t'][-1] for x in tr); n = max(2, round(fine * fps)); T = np.linspace(0, fine, n + 1); loc = {}; pos = {}
        for x in tr:
            o = s.mn[x['nodo']]
            if x['via'] == 'rotation': loc[o] = R_(campiona(x, T))
            elif x['via'] == 'translation': pos[o] = campiona(x, T)
        W, P = {}, {}
        def giu(i):
            o = s.nome[i]
            if o in W: return
            n = s.N[i]; r = loc.get(o, np.tile(R_(n['q']), (len(T), 1, 1))); t = pos.get(o, np.tile(np.array(n['t'], float), (len(T), 1))); k = s.pa[i]
            if k < 0: W[o], P[o] = r, t
            else: giu(k); q = s.nome[k]; W[o] = W[q] @ r; P[o] = P[q] + np.einsum('nij,nj->ni', W[q], t)
        for i in range(len(s.N)): giu(i)
        return T, W, P

GU = dict(bacino='pelvis', lombi='spine_01', dorso='spine_02', torace='spine_03', collo='neck_01', testa='head'); SC = dict(bacino='bacino', lombi='lombi', dorso='lombi', torace='torace', collo='collo', testa='testa')
for l, k in (('_s', 'l'), ('_d', 'r')):
    for a, b in dict(clavicola='clavicle', omero='upperarm', avambraccio='lowerarm', mano='hand', femore='thigh', tibia='calf', piede='foot', punta='ball').items(): GU[a + l] = f'{b}_{k}'; SC[a + l] = a + l
FIGLIO = dict(clavicola='omero', omero='avambraccio', avambraccio='mano', femore='tibia', tibia='piede', piede='punta')
# mossa nostra: (fonte, mossa, velocita')
MOSSE = dict(
 predone=dict(fermo=('g', 'guardia', 1), cammina=('g', 'cammina', 1), corre=('g', 'corre', 1), attacca1=('g', 'attacco1', 1), attacca2=('g', 'attacco2', 1), attacca3=('g', 'affondo_ruggente', 1), tiro=('s', 'tiro', 1), parata=('s', 'parata', 1), colpito=('g', 'colpito', 1), caduto=('g', 'caduta', 1), morte=('g', 'morte', 1)),
 bruto=dict(fermo=('g', 'guardia', .8), cammina=('g', 'cammina', .82), corre=('g', 'corre', .86), attacca1=('g', 'fendente_sole', 1), attacca2=('g', 'pestone_sismico', 1), attacca3=('g', 'attacco4', .85), colpito=('g', 'colpito', 1), caduto=('g', 'caduta', .9), morte=('g', 'morte', .9)))
MOSSE['gobbo'] = MOSSE['bruto']; FAMIGLIA = dict(gobbo='bruto', predona='predone')
MOSSE['predona'] = {k: v for k, v in MOSSE['predone'].items() if k not in ('tiro', 'parata')}
CURVO = dict(predone=(7, 5, -9, .020), predona=(5, 3, -6, .025), bruto=(6, 9, -12, .015), gobbo=(15, 17, -27, .045))      # gradi: lombi, torace, testa che si rialza; metri: bacino piu' basso

def mosse(u, chi, lav):
    nome = FAMIGLIA.get(chi, chi)
    from umani import CATENA, IX, PADRE
    g = Fonte(leggi('personaggi/guerriero_l0.glb', lav, 'x'), leggi('personaggi/guerriero_mosse.glb', lav), True); d = leggi('mostri/scheletro.glb', lav); sc = Fonte(d, d, False); J = u.J; R = {}; col = {}
    figlio = lambda o: FIGLIO.get(o[:-2]) and FIGLIO[o[:-2]] + o[-2:]
    def piega(F, mp):   # quanto girare il nostro riposo perche' coincida con il loro
        A = {}
        for o in CATENA[:-3]:
            f = figlio(o) if o[-2:] in ('_s', '_d') else None; A[o] = np.eye(3)
            if f: A[o] = minima(J[f] - J[o], F.P0[mp[f]] - F.P0[mp[o]])
        ha = hasattr(u, 'presa') and 'presa_l' in F.R0
        if ha:      # l'asse del pugno chiuso deve coincidere con quello della loro impugnatura: l'arma passa dentro le dita. Metà del giro la fa l'avambraccio
            pr = {}
            for l, k in (('_s', 'l'), ('_d', 'r')):
                la, dm = u.presa[l]; loro = F.R0['presa_' + k][:, 1]; m = 'middle_01_' + k; d_ = F.P0[m] - F.P0[mp['mano' + l]] if m in F.P0 else A['avambraccio' + l] @ dm; te = lambda x, y: np.stack([unita(x), unita(y - unita(x) * (y @ unita(x))), np.cross(unita(x), unita(y - unita(x) * (y @ unita(x))))], 1); pr[l] = te(loro, d_) @ te(la, dm).T; f = 'avambraccio' + l; asse = unita(A[f] @ (J['mano' + l] - J[f])); g_ = pr[l] @ A[f].T; w = np.array([g_[2, 1] - g_[1, 2], g_[0, 2] - g_[2, 0], g_[1, 0] - g_[0, 1]]) @ asse; an_ = 2 * np.arctan2(w / 2, 1 + np.trace(g_)) if np.trace(g_) > -.99 else 0.; e = np.clip(an_, -2.4, 2.4) * .55; K = np.array([[0, -asse[2], asse[1]], [asse[2], 0, -asse[0]], [-asse[1], asse[0], 0]]); A[f] = (np.eye(3) + np.sin(e) * K + (1 - np.cos(e)) * K @ K) @ A[f]; print('  polso', l, 'giro', round(float(np.degrees(an_))))
        for l in ('_s', '_d'): A['mano' + l] = pr[l] if ha else A['avambraccio' + l]; A['clavicola' + l] = np.eye(3); A['piede' + l] = A['punta' + l] = np.eye(3)
        return A
    AG, AS = piega(g, GU), piega(sc, SC); lama_g = AG['mano_d'].T @ g.R0['presa_r'][:, 1]; lama_s = AG['mano_s'].T @ g.R0['presa_l'][:, 1]
    gamba = lambda P, m: np.linalg.norm(P[m['femore_s']] - P[m['tibia_s']]) + np.linalg.norm(P[m['tibia_s']] - P[m['piede_s']]); mia = np.linalg.norm(J['femore_s'] - J['tibia_s']) + np.linalg.norm(J['tibia_s'] - J['piede_s'])
    i = np.random.default_rng(5).choice(len(u.v), 2600, replace=False); cp, cw = u.v[i], u.W[i]; corte = np.isin(cw.argmax(1), [IX[x + l] for x in ('piede', 'punta') for l in ('_s', '_d')])
    for m, (f, clip, vel) in {**MOSSE[chi], **({'fermo2': ('g', 'fermo', MOSSE[chi]['fermo'][2])} if hasattr(u, 'presa') else {})}.items():
        F, mp, A = (g, GU, AG) if f == 'g' else (sc, SC, AS); T, W, P = F.mondo(clip); n = len(T); D = {}
        for o in CATENA[:-3]: D[o] = W[mp[o]] @ F.R0[mp[o]].T @ A[o]
        cu = CURVO[chi]; k = .6 if m == 'fermo2' else 1. if m in ('fermo', 'cammina', 'corre') else 0.; peso = np.full(n, k) if k else (gradino(.10, 0, T / T[-1]) + (gradino(.88, 1., T / T[-1]) if m not in ('morte',) else 0)); asse = unita(D['bacino'] @ V(1, 0, 0))
        def gira(o, a):
            e = np.radians(a) * peso; K = np.zeros((n, 3, 3)); x, y, z = asse.T; K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -z, y, z, -x, -y, x; return np.eye(3) + np.sin(e)[:, None, None] * K + (1 - np.cos(e))[:, None, None] * K @ K
        a1, a2, a3 = gira(0, cu[0]), gira(0, cu[0] + cu[1]), gira(0, cu[0] + cu[1] + cu[2]); D['lombi'] = a1 @ D['lombi']; D['dorso'] = a2 @ D['dorso']; D['torace'] = a2 @ D['torace']; D['collo'] = a3 @ D['collo']; D['testa'] = a3 @ D['testa']
        if f == 'g':      # le braccia seguono il busto curvo per meta'
            meta = gira(0, (cu[0] + cu[1]) * .6)
            for l in ('_s', '_d'):
                for o in ('clavicola', 'omero', 'avambraccio', 'mano'): D[o + l] = meta @ D[o + l]
        ciclo = m in ('fermo', 'fermo2', 'cammina', 'corre'); lato = lambda l, a, b, d: {'clavicola' + l: a * .5, 'omero' + l: a, 'avambraccio' + l: b, 'mano' + l: d}      # niente corpo rigido: quello che sta in cima arriva un attimo dopo
        RIT = {} if f == 's' else {'colpito': dict(dorso=.012, torace=.028, collo=.055, testa=.095, **lato('_s', .045, .075, .10), **lato('_d', .035, .060, .080)), 'morte': dict(torace=.02, collo=.05, testa=.08, **lato('_s', .04, .07, .09)), 'caduto': dict(torace=.02, collo=.05, testa=.08, **lato('_s', .04, .07, .09)), 'cammina': dict(torace=.03, collo=.05, testa=.07, **lato('_s', .04, .085, .11), **lato('_d', .04, .085, .11)), 'corre': dict(torace=.02, collo=.035, testa=.05, **lato('_s', .025, .055, .075), **lato('_d', .025, .055, .075))}.get(m, dict(lombi=-.012, dorso=-.022, torace=-.034, collo=.02, testa=.055, **(lato('_s', .035, .065, .09) if nome == 'predone' else {})) if m.startswith('attacca') else {})
        for o, r_ in RIT.items():
            q = quat(D[o]); t_ = T - r_ * (1. if ciclo else gradino(1., .78, T / T[-1])); t_ = t_ % T[-1] if ciclo else np.clip(t_, 0, T[-1]); D[o] = R_(campiona(dict(t=T, v=q, via='rotation'), t_))
        if chi == 'gobbo':      # la spalla destra sta sempre più su dell'altra, e la testa pende dall'altra parte
            av = unita(D['torace'] @ V(0, 0, 1)); p_ = np.ones(n) if m not in ('morte', 'caduto') else 1 - .7 * gradino(.2, .7, T / T[-1])
            for o, a in (('clavicola_d', -15), ('clavicola_s', -7), ('collo', 5), ('testa', 9)): D[o] = np.stack([attorno(av[i], np.radians(a) * p_[i]) @ D[o][i] for i in range(n)])
        D['arma'] = (D['mano_d'] if f == 's' else W['presa_r'] @ F.R0['presa_r'].T @ A['mano_d'] if 'presa_r' in F.mn and False else D['mano_d']); D['arco'] = D['mano_s']; D['corda'] = D['arco']
        kk = mia / gamba(F.P0, mp); rel = (P[mp['bacino']] - F.P0[mp['bacino']]) * kk
        def cinematica(ba):
            Q = {'bacino': ba}
            for o in CATENA[1:]: p = PADRE[o]; Q[o] = Q[p] + np.einsum('nij,j->ni', D[p], J[o] - J[p])
            return Q
        X = cinematica(J['bacino'] + rel); M = np.stack([D[o] for o in CATENA], 1); off = np.stack([X[o] - np.einsum('nij,j->ni', D[o], J[o]) for o in CATENA], 1); y = np.einsum('kb,nbj,kj->nk', cw, M[:, :, 1], cp) + off[:, :, 1] @ cw.T
        pie = np.stack([P[mp[o]][:, 1] - F.P0[mp[o]][1] for o in ('punta_s', 'punta_d')], 1); alto = np.clip((pie.min(1) - pie.min()) * kk - .012, 0, None) if m == 'corre' or clip in ('pestone_sismico', 'affondo_ruggente') else np.zeros(n); su = alto - y.min(1); 
        for _ in range(2): su = np.convolve(np.pad(su, 1, 'edge'), [.25, .5, .25], 'valid')
        if hasattr(u, 'presa') and m.startswith('attacca'):      # nessun fotogramma affonda: la media tra vicini lasciava il piede nel terreno
            q_ = np.maximum(su, alto - y.min(1)); print('  piedi', m, 'affondavano al massimo', round(100 * float((q_ - su).max()), 1), 'cm'); q_ = np.pad(q_, 2, 'edge'); q_ = np.maximum.reduce([q_[:-2], q_[1:-1], q_[2:]]); su = np.convolve(q_, [.25, .5, .25], 'valid')
        rel[:, 1] += su; col[m] = float(np.abs(su).max())
        # colpo: quando la punta dell'arma corre di piu'
        pu = X['arma'] + np.einsum('nij,j->ni', D['arma'], lama_g) * .7; ve = np.linalg.norm(np.diff(pu, axis=0), axis=1); R[m] = (T / vel, D, rel, float(T[ve[2:-2].argmax() + 2] / T[-1]) if len(ve) > 6 else .5)
    if hasattr(u, 'presa'):      # da fermi non stanno sempre in guardia: ogni tanto si raddrizzano e guardano in giro. Il cambio cade presto, così chi nasce insieme non si muove uguale
        (T1, D1, r1, co), (T2, D2, r2, _) = R['fermo'], R.pop('fermo2'); dt = T1[1] - T1[0]; np_ = int(.9 / dt); k = gradino(0, 1, np.arange(1, np_) / np_); n1, t0_ = len(T1), int(1.4 / dt); C1 = np.r_[np.arange(n1 - t0_, n1), np.arange(0, 1)]
        def lega(a, b, k, rot):
            if not rot: return a + (b - a) * k[:, None]
            q0, q1 = quat(np.repeat(a[None], len(k), 0)), quat(np.repeat(b[None], len(k), 0)); q1 = np.where((q0 * q1).sum(1, keepdims=True) < 0, -q1, q1); q = q0 + (q1 - q0) * k[:, None]; return R_(q / np.linalg.norm(q, axis=1, keepdims=True))
        def cuce(a, b, rot): return np.concatenate([a[n1 - 1 - t0_:n1], lega(a[-1], b[0], k, rot), b, lega(b[-1], a[0], k, rot), a[:n1 - t0_]])
        D = {o: cuce(D1[o], D2[o], True) for o in D1}; rel = cuce(r1, r2, False); R['fermo'] = (np.arange(len(rel)) * dt, D, rel, co); print('  fermo in due pose', round(len(rel) * dt, 1), 's')
    an = {}
    for m, (T, D, rel, _) in R.items():
        n = len(T); tr = {'bacino': J['bacino'] + rel}; arma = minima(V(0, 1, 0), lama_g); arco = minima(V(0, 1, 0), lama_s); D['arma'] = D['arma'] @ arma; D['arco'] = D['arco'] @ arco; D['corda'] = D['arco']
        if nome == 'predone' and m in ('fermo', 'cammina', 'corre'):      # a riposo l'arco sta quasi dritto davanti al pugno e la corda guarda il petto: il polso gira al massimo di 55 gradi
            X = {'bacino': tr['bacino']}
            for o in CATENA[1:-3]: p = PADRE[o]; X[o] = X[p] + np.einsum('nij,j->ni', D[p], J[o] - J[p])
            fuori = (X['mano_s'] - X['torace']) * V(1, 0, 1); fuori = unita(fuori); asse_ = D['arco'][:, :, 1]
            for i in range(n):
                v = unita(V(0, 1, 0) + fuori[i] * .45 + unita((X['omero_s'][i] - X['omero_d'][i]) * V(1, 0, 1)) * .45); c = np.clip(asse_[i] @ v, -1, 1); ang = np.arccos(c); quanto = min(1., np.radians(55) / max(ang, 1e-6)); v = unita(asse_[i] * np.sin((1 - quanto) * ang) + v * np.sin(quanto * ang)) if ang > 1e-3 else v
                D['mano_s'][i] = minima(asse_[i], v) @ D['mano_s'][i]; mi = unita(fuori[i] - v * (v @ fuori[i])); D['arco'][i] = np.stack([np.cross(v, mi), v, mi], -1)
            D['corda'] = D['arco']
        if nome == 'bruto' and m.startswith('attacca') and hasattr(u, 'presa'):      # nei colpi a due mani il pugno sinistro va a chiudersi sul manico, sotto il destro
            X = {'bacino': tr['bacino']}
            for o in CATENA[1:-3]: p = PADRE[o]; X[o] = X[p] + np.einsum('nij,j->ni', D[p], J[o] - J[p])
            pd, ps = (X[ma] + np.einsum('nij,j->ni', D[ma], J[a_] - J[ma]) for ma, a_ in (('mano_d', 'arma'), ('mano_s', 'arco'))); ax = D['arma'][:, :, 1]; r_ = ps - pd; w = gradino(.42, .22, np.linalg.norm(r_, axis=1)); vero = float((r_ * ax).sum(1)[w > .5].mean()) if (w > .5).any() else -1.; me = pd + ax * (.125 if vero > 0 else -.125)
            for _ in range(3): w = np.convolve(np.pad(w, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
            print('  due mani', m, 'fotogrammi', int((w > .9).sum()), 'su', n, 'lato', round(vero, 2)); la = np.einsum('nij,j->ni', D['mano_s'], u.presa['_s'][0]); D = {o: d.copy() for o, d in D.items()}
            attivi = np.where(w > .01)[0] if (w > .01).any() else np.array([0]); segno = np.sign((np.einsum('nij,j->ni', D['mano_d'], u.presa['_d'][0]) * ax).sum(1)[w > .5].mean()) if (w > .5).any() else 1.; giri = np.radians(np.arange(-180, 180, 5))
            def braccio(i, H, k_):      # la mano sta li': spalla ferma, il gomito si adatta
                S = X['omero_s'][i]; Wd = ps[i] * (1 - k_) + me[i] * k_ - H @ (J['arco'] - J['mano_s']); E = X['avambraccio_s'][i]; l1, l2 = np.linalg.norm(J['avambraccio_s'] - J['omero_s']), np.linalg.norm(J['mano_s'] - J['avambraccio_s']); d = Wd - S; lu = np.linalg.norm(d); L = min(lu, .996 * (l1 + l2)); d = unita(d); Wd = S + d * L; ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); g_ = unita((E - S) - d * ((E - S) @ d)); En = S + d * l1 * ca + g_ * l1 * np.sqrt(max(0, 1 - ca * ca)); return minima(E - S, En - S) @ D['omero_s'][i], minima(X['mano_s'][i] - E, Wd - En) @ D['avambraccio_s'][i], unita(Wd - En), lu - L
            asta_ = unita(J['mano_s'] - J['avambraccio_s']); C = np.zeros((len(attivi), len(giri))); Hb = []
            for a_, i in enumerate(attivi):      # la mano puo' girare attorno al manico: si prende il giro che piega meno il polso, piu' dolce da un fotogramma all'altro
                H0 = minima(la[i], ax[i] * segno) @ D['mano_s'][i]; Hb.append(H0)
                for g_i, g in enumerate(giri): H = attorno(ax[i], g) @ H0; _, Av, fd, manca = braccio(i, H, 1.); piega = np.arccos(np.clip((H @ asta_) @ fd, -1, 1)); torsione = np.arccos(np.clip((np.trace(Av.T @ H) - 1) / 2, -1, 1)); C[a_, g_i] = piega ** 2 + .25 * torsione ** 2 + 40 * max(0, manca)
            tot, da = C[0].copy(), []; passo = np.minimum(np.abs(giri[:, None] - giri), 2 * np.pi - np.abs(giri[:, None] - giri)) ** 2 * 12
            for a_ in range(1, len(attivi)): q = tot[None] + passo; da.append(q.argmin(1)); tot = q.min(1) + C[a_]
            via = [int(tot.argmin())]
            for q in da[::-1]: via.append(int(q[via[-1]]))
            via = via[::-1]; pieghe = []
            for a_, i in enumerate(attivi):
                H = attorno(ax[i], giri[via[a_]]) @ Hb[a_]; q = quat(np.stack([D['mano_s'][i], H])); q = q * np.sign((q[0] * q[1]).sum() * np.array([[0.], [1.]]) + np.array([[1.], [0.]])); q = q[0] * (1 - w[i]) + q[1] * w[i]; H = R_(q / np.linalg.norm(q)); Om, Av, fd, _ = braccio(i, H, w[i]); t_ = Av.T @ H; q = quat(np.stack([np.eye(3), t_]))[1]; an_ = 2 * np.arctan2(q[:3] @ asta_, q[3]); an_ = (an_ + np.pi) % (2 * np.pi) - np.pi; Av = Av @ attorno(asta_, an_ * .5 * w[i]); D['omero_s'][i], D['avambraccio_s'][i], D['mano_s'][i] = Om, Av, H; w[i] > .9 and pieghe.append(np.degrees(np.arccos(np.clip((H @ asta_) @ fd, -1, 1))))
            pieghe and print('  polso sinistro piegato al massimo', round(max(pieghe)), 'gradi')
            D['arco'] = D['mano_s'] @ arco; D['corda'] = D['arco']
        if nome == 'bruto' and m in ('caduto', 'morte') and hasattr(u, 'presa'):      # le braccia restano sotto le spalle: con il braccio in alto la pelliccia bucava il petto
            k_ = gradino(.15, .60, T / T[-1]) if m == 'morte' else np.ones(n); D = {o: d.copy() for o, d in D.items()}
            def verso_riposo(A, B, f): q = quat(np.stack([np.eye(3), A.T @ B]))[1]; q = q if q[3] > 0 else -q; q = V(0, 0, 0, 1) * (1 - f) + q * f; return A @ R_(q / np.linalg.norm(q)) @ B.T
            for l, f in (('_s', .38), ('_d', .70)):
                a_ = 'arma' if l == '_d' else 'arco'; giu = ('omero', 'avambraccio', 'mano')
                for i in range(n):
                    t_ = 1 - (1 - f) * k_[i]; Q = verso_riposo(D['torace'][i], D['clavicola' + l][i], t_); D['clavicola' + l][i] = Q @ D['clavicola' + l][i]
                    Q = verso_riposo(D['clavicola' + l][i], Q @ D['omero' + l][i], t_) @ Q
                    for o in giu: D[o + l][i] = Q @ D[o + l][i]
                    D[a_][i] = Q @ D[a_][i]
            D['corda'] = D['arco']
        if m in ('caduto', 'morte') and hasattr(u, 'presa'):      # chi muore si posa davvero: schiena, gomiti, mani, ginocchia e talloni scendono a terra, e l'arma si corica col pugno che la tiene
            gr = dict(bruto=1.3).get(nome, 1.); k = gradino(.50, .96, T / T[-1]) if m == 'morte' else np.zeros(n); an_max = {}
            def verso(o, v, alt, k_, con=()):      # gira l'osso o finché v arriva alla quota voluta rispetto alla sua testa
                L = np.linalg.norm(v, axis=1); y = np.clip(alt / L, -.97, .97); piano = unita(v * V(1, 0, 1) + 1e-6); nu = piano * np.sqrt(1 - y * y)[:, None] + V(0, 1, 0) * y[:, None]
                for i in range(n):
                    if k_[i] <= 0: continue
                    q = quat(np.stack([np.eye(3), minima(v[i], nu[i])]))[1]; q = q if q[3] > 0 else -q; q = V(0, 0, 0, 1) * (1 - k_[i]) + q * k_[i]; Rr = R_(q / np.linalg.norm(q))
                    for x in (o, *con): D[x][i] = Rr @ D[x][i]
            if m == 'morte':
                D0 = {o: d.copy() for o, d in D.items()}; b0 = tr['bacino'].copy(); dom = u.W.argmax(1); vicino_ = lambda o, r: np.linalg.norm(u.v - J[o], axis=1) < r; osso_ = lambda *n: np.isin(dom, [IX[x] for x in n]); 
                H = {'bacino': .120 * gr, 'dorso': .115 * gr, 'torace': .120 * gr, 'collo': .115 * gr, 'testa': .095 * gr}; [H.update({'omero' + l: .105 * gr, 'avambraccio' + l: .062 * gr, 'mano' + l: .055 * gr, 'tibia' + l: .105 * gr, 'piede' + l: .075 * gr}) for l in ('_s', '_d')]
                GR = {'bacino': osso_('bacino', 'lombi'), 'torace': osso_('torace', 'dorso')}; [GR.update({'avambraccio' + l: vicino_('avambraccio' + l, .09) & osso_('omero' + l, 'avambraccio' + l), 'mano' + l: osso_('mano' + l) & vicino_('mano' + l, .10), 'piede' + l: osso_('piede' + l, 'punta' + l)}) for l in ('_s', '_d')]
                for giro in range(6):      # la quota di ogni giuntura si corregge finche' la pelle attorno tocca terra davvero
                    D = {o: d.copy() for o, d in D0.items()}; X = {'bacino': b0.copy()}; X['bacino'][:, 1] += (H['bacino'] - X['bacino'][:, 1]) * k
                    posto_ = lambda o: X.__setitem__(o, X[PADRE[o]] + np.einsum('nij,j->ni', D[PADRE[o]], J[o] - J[PADRE[o]]))
                    for o, fi, h in (('bacino', 'lombi', H['bacino'] - .005), ('lombi', 'dorso', H['dorso']), ('dorso', 'torace', H['torace']), ('torace', 'collo', H['collo']), ('collo', 'testa', H['testa'])): verso(o, np.einsum('nij,j->ni', D[o], J[fi] - J[o]), h - X[o][:, 1], k); posto_(fi)
                    verso('testa', D['testa'][:, :, 1].copy(), 0 * k + .05, k); lungo = unita((X['testa'] - X['bacino']) * V(1, 0, 1))
                    for l in ('_s', '_d'):
                        posto_('clavicola' + l); verso('clavicola' + l, np.einsum('nij,j->ni', D['clavicola' + l], J['omero' + l] - J['clavicola' + l]), H['omero' + l] - X['clavicola' + l][:, 1], k); posto_('omero' + l); posto_('femore' + l)
                        fuori = (X['omero' + l] - X['collo']) * V(1, 0, 1); fuori = unita(fuori - lungo * (fuori * lungo).sum(1, keepdims=True))
                        # la gamba rilassata si distende e rotola in fuori: la punta del piede cade di lato, non guarda il cielo
                        fe_, ti_ = (np.einsum('nij,j->ni', D[a_ + l], J[b_ + l] - J[a_ + l]) for a_, b_ in (('femore', 'tibia'), ('tibia', 'piede'))); asse_g = unita(fe_ + ti_)
                        for i in range(n):
                            for x, v, con in (('femore', unita(fe_[i]), ()), ('tibia', unita(ti_[i]), ('piede', 'punta'))):
                                Q = minima(v, v + (asse_g[i] - v) * .72 * k[i])
                                for y in (x, *con): D[y + l][i] = Q @ D[y + l][i]
                        pu_ = np.einsum('nij,j->ni', D['piede' + l], J['punta' + l] - J['piede' + l]); pu_ = unita(pu_ - asse_g * (pu_ * asse_g).sum(1, keepdims=True)); apri = np.radians(60. if l == '_s' else 54.); meta_ = V(0, 1, 0) * np.cos(apri) + fuori * np.sin(apri); meta_ = unita(meta_ - asse_g * (meta_ * asse_g).sum(1, keepdims=True)); an_ = np.arctan2((np.cross(pu_, meta_) * asse_g).sum(1), (pu_ * meta_).sum(1))
                        for i in range(n):
                            for x, f_ in (('femore', .34), ('tibia', .76), ('piede', 1.), ('punta', 1.)): D[x + l][i] = attorno(asse_g[i], an_[i] * k[i] * f_) @ D[x + l][i]
                            t_ = np.cross(asse_g[i], D['piede' + l][i] @ unita(J['punta' + l] - J['piede' + l])); Q = attorno(unita(t_), -np.radians(24) * k[i])      # e si stende un poco
                            for x in ('piede', 'punta'): D[x + l][i] = Q @ D[x + l][i]
                        if nome == 'predone' and l == '_s':      # il braccio sinistro si apre: piegato accanto al viso portava la lama sulla testa
                            for i in range(n):
                                v = np.einsum('ij,j->i', D['avambraccio' + l][i], J['mano' + l] - J['avambraccio' + l]) * V(1, 0, 1); v = unita(v); c_ = unita(fuori[i] * .90 + lungo[i] * .30); a_ = np.arctan2(np.cross(v, c_)[1], v @ c_); Q = attorno(V(0, 1, 0), a_ * k[i])
                                for x in ('avambraccio', 'mano'): D[x + l][i] = Q @ D[x + l][i]
                        for o, fi, con in (('omero', 'avambraccio', ()), ('avambraccio', 'mano', ('mano',)), ('femore', 'tibia', ()), ('tibia', 'piede', ('piede', 'punta'))): verso(o + l, np.einsum('nij,j->ni', D[o + l], J[fi + l] - J[o + l]), H[fi + l] - X[o + l][:, 1], k, [x + l for x in con]); posto_(fi + l)
                    for o in CATENA[1:-3]: posto_(o)
                    for a_, l, L_, r_ in (('arma', '_d', .95 if nome == 'bruto' else .34, .110 if nome == 'bruto' else .008), ('arco', '_s', .34, .008)):      # la punta (o la testa della mazza) tocca terra
                        if nome == 'bruto' and l == '_s': continue
                        for _ in range(3): ce = X['mano' + l] + np.einsum('nij,j->ni', D['mano' + l], J[a_] - J['mano' + l]); verso('mano' + l, np.einsum('nij,j->ni', D['mano' + l], u.presa[l][0]) * L_, r_ - ce[:, 1], k)
                    M1 = np.stack([D[o][-1] for o in CATENA]); o1 = np.stack([X[o][-1] - D[o][-1] @ J[o] if o in X else np.zeros(3) for o in CATENA]); Y = np.einsum('vb,bj,vj->v', u.W, M1[:, 1], u.v) + u.W @ o1[:, 1]; giu_ = {o: float(np.percentile(Y[g], 1.5)) for o, g in GR.items()}
                    for o, y in giu_.items(): H[o] -= y - .002
                    H['dorso'] = (H['bacino'] + H['torace']) / 2; H['collo'] = H['torace'] - .005
                tr['bacino'] = X['bacino']; print('  a terra', {o: round(100 * y, 1) for o, y in giu_.items()}, 'cm')
            giu = np.maximum(k, gradino(.80, .42, D['torace'][:, 1, 1]))
            for a_, ma in (('arma', 'mano_d'), ('arco', 'mano_s')):
                asse_ = u.presa[ma[-2:]][0]
                if m == 'caduto': verso(ma, np.einsum('nij,j->ni', D[ma], asse_), 0 * k - .05, giu)
                D[a_] = D[ma] @ (arma if a_ == 'arma' else arco)
            D['corda'] = D['arco']
        elif m in ('caduto', 'morte'):      # chi e' a terra ha le armi sdraiate accanto, mai dritte in aria o dentro il corpo
            X = {'bacino': tr['bacino']}
            for o in CATENA[1:-3]: p = PADRE[o]; X[o] = X[p] + np.einsum('nij,j->ni', D[p], J[o] - J[p])
            giu = gradino(.80, .42, D['torace'][:, 1, 1])
            for a_, ma in (('arma', 'mano_d'), ('arco', 'mano_s')):
                lungo = unita((X['testa'] - X['bacino']) * V(1, 0, 1)); fuori = (X[ma] - X['lombi']) * V(1, 0, 1); fuori = unita(fuori - lungo * (fuori * lungo).sum(1, keepdims=True)); via = unita(fuori * .3 - lungo) if a_ == 'arma' else unita(fuori + lungo * .5); q0 = quat(D[a_]); via = unita(via + V(0, -.11 if nome == 'bruto' else -.17, 0)) if a_ == 'arma' else via; ter = unita(np.cross(np.tile(V(0, 1, 0), (n, 1)), via)); B = np.stack([np.cross(via, ter), via, ter], -1); q1 = quat(B); q1 = np.where((q0 * q1).sum(1, keepdims=True) < 0, -q1, q1); q = q0 + (q1 - q0) * giu[:, None]; D[a_] = R_(q / np.linalg.norm(q, axis=1, keepdims=True))
            D['corda'] = D['arco']
        if m == 'tiro':      # l'arco sta dritto contro la mira e la corda va dove tira la mano destra
            X = {'bacino': tr['bacino']}
            for o in CATENA[1:-3]: p = PADRE[o]; X[o] = X[p] + np.einsum('nij,j->ni', D[p], J[o] - J[p])
            hs = X['mano_s'] + np.einsum('nij,j->ni', D['mano_s'], J['arco'] - J['mano_s']); hd = X['mano_d'] + np.einsum('nij,j->ni', D['mano_d'], J['arma'] - J['mano_d']); mira = unita(hs - hd); k = gradino(.25, .45, T) * gradino(T[-1], T[-1] - .30, T); su = unita(V(0, 1, 0) - mira * mira[:, 1:2]); B = np.stack([np.cross(su, mira), su, mira], -1); E = np.array([minima(V(0, 1, 0), V(0, 1, 0))] * n); q0, q1 = quat(D['arco']), quat(B); q1 = np.where((q0 * q1).sum(1, keepdims=True) < 0, -q1, q1); q = q0 + (q1 - q0) * k[:, None]; D['arco'] = R_(q / np.linalg.norm(q, axis=1, keepdims=True)); D['corda'] = D['arco']; tira = np.where(T < .985, gradino(.45, .80, T), 0.); tr['corda'] = np.einsum('nji,nj->ni', D['arco'], (hd - hs)) * tira[:, None] + V(0, 0, .16) * tira[:, None]   # la corda a riposo sta 16 cm dietro l'impugnatura
        Q = np.zeros((n, len(CATENA), 4))
        for o in CATENA: Q[:, IX[o]] = quat(D[o] if PADRE[o] is None else np.einsum('nji,njk->nik', D[PADRE[o]], D[o]))
        an[m] = (T.astype(np.float32), Q, tr)
    print('  mosse:', {m: f'{r[0][-1]:.2f}s suolo {col[m] * 100:.0f}cm colpo {r[3]:.2f}' for m, r in R.items()})
    return an, dict(colpo={m: round(R[m][3], 2) for m in R if m.startswith('attacca')}, velocitaPasso=1.35, velocitaCorsa=4.6)
