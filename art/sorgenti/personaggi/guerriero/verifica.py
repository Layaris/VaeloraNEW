"""Prova automatica delle mosse: ricostruisce lo scheletro dal file calcolato (non dal risolutore) e misura piedi, lama, scatti, cicli, giunture.
Uso: python verifica.py <cartella di lavoro> [-v] [mosse...]     esce con errore se qualcosa supera i limiti."""
import json, sys, math, os
import numpy as np
lav = os.path.abspath(sys.argv[1]); parla = '-v' in sys.argv; solo = [a for a in sys.argv[2:] if a != '-v']
S = json.load(open(lav + '/scheletro.json')); J = json.load(open(lav + '/pose.json')); ARMA = os.environ.get('ARMA', ''); LAMA = {'': (.10, .93), 'spadone': (.105, 1.375), 'pugnali': (.08, .455), 'mestieri': (.10, .93), 'spada_ninja': (.10, .93), 'ventaglio': (.10, .48), 'eclissario': (.10, .93), 'arco': (.10, .2)}[ARMA]     # lama lungo l'asse dell'impugnatura, metri
ELSA = .195; LIM = dict(mano=1.5, piede=3., striscia=6., sotto=1.5, suolo=0., corpo=0., scatto=24., polso=85., torce=120., chiude=.5, vuoto=4.)
def qm(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz], -1)
def qi(a): return a * np.array([-1, -1, -1, 1.])
def qv(q, v): u = q[..., :3]; w = q[..., 3:]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
def rot(q): q = q * np.where(q[..., 3:] < 0, -1, 1); l = np.linalg.norm(q[..., :3], axis=-1, keepdims=True); return q[..., :3] / np.maximum(l, 1e-9) * 2 * np.degrees(np.arctan2(l, q[..., 3:]))     # vettore di rotazione, gradi
SCUSE = dict(pestone_sismico=dict(scatto=28.), fendente_sole=dict(suolo=4.), spirito_indomito=dict(suolo=8.), caduta=dict(scatto=41., torce=131.))      # voluto: il pugno batte a terra di colpo; la lama spacca il suolo; ci si appoggia alla punta; rialzandosi si spinge col pugno sinistro a terra; si vola a terra e si resta distesi col braccio aperto
if ARMA: LIM.update(polso=90., torce=130., corpo=.5); SCUSE = dict(ruota_tempesta=dict(striscia=6.5, torce=138.), pestone_sismico=dict(scatto=28.), fendente_sole=dict(suolo=22.), attacco5=dict(suolo=24.), spirito_indomito=dict(suolo=8.), caduta=dict(scatto=41., torce=131.))
if ARMA == 'pugnali': LIM.update(torce=125.); SCUSE = dict(caduta=dict(scatto=41., torce=133., suolo=8., polso=94.), corre_su=dict(torce=136.), attacco2=dict(scatto=28.), attacco5=dict(scatto=28.))      # colpi di meno di mezzo secondo con le braccia tutte tese: la mano fa un metro in tre fotogrammi
if ARMA == 'spadone': SCUSE['caduta']['corpo'] = 2.; SCUSE.update(attacco3=dict(torce=136.), attacco4=dict(torce=136.), morte=dict(scatto=25.))      # sotto la bracciera non si vede; cadendo la lama sfiora i capelli per un fotogramma
if ARMA == 'mestieri': LIM.update(corpo=99., scatto=26.); SCUSE = {k: dict(torce=147.) for k in ('saluta', 'sella_colpo1', 'sella_colpo2', 'sella_colpo3')}      # mani vuote o attrezzo: la lama non c'è
if ARMA == 'arco': LIM.update(corpo=99.); SCUSE = dict(caduta=dict(scatto=41., torce=131., polso=91.), schivata=dict(scatto=48.), salto=dict(scatto=32.), **{n: dict(scatto=126., torce=181.) for n in ('attacco1', 'attacco2', 'attacco3', 'attacco4', 'attacco5', 'freccia_perforante', 'raffica', 'cielo_frecce')})      # a destra non c'è una lama; scoccando, l'avambraccio si svolge in un fotogramma
if ARMA == 'spada_ninja': SCUSE = dict(caduta=dict(scatto=41., torce=131.), attacco1=dict(scatto=28.), attacco5=dict(scatto=28.))      # come i pugnali: braccia tutte tese in poco più di mezzo secondo
ORD = []
def giu(p):
    for n, o in S.items():
        if o['p'] == p: ORD.append(n); giu(n)
giu(None)
def monta(m):
    n = m['n']; B = m['ossa']; q = np.array(m['q']).reshape(n, len(B), 4); q /= np.linalg.norm(q, axis=2, keepdims=True); p = np.array(m['p']).reshape(n, 3); L = {b: q[:, i] for i, b in enumerate(B)}; Q, P = {}, {}
    for b in ORD:
        o = S[b]; l = L.get(b, np.repeat([o['lq']], n, 0)); t = p if b == 'pelvis' else np.array(o['lt'])
        if o['p'] is None: Q[b], P[b] = np.repeat([o['q']], n, 0), np.repeat([o['t']], n, 0)
        else: Q[b] = qm(Q[o['p']], l); P[b] = P[o['p']] + qv(Q[o['p']], np.broadcast_to(t, (n, 3)))
    return L, Q, P
def segm(a, b, c, d):
    """distanza minima tra i segmenti ab e cd, a campioni"""
    u = np.linspace(0, 1, 25)[:, None, None]; v = np.linspace(0, 1, 9)[:, None, None]; X = a + (b - a) * u; Y = c + (d - c) * v; D = np.linalg.norm(X[:, None] - Y[None], axis=-1); return D.min((0, 1))
CORPO = [('testa', 'head', 'head', .10, (0, .10, .01)), ('torace', 'spine_03', 'neck_01', .135, None), ('pancia', 'spine_01', 'spine_03', .13, None), ('bacino', 'pelvis', 'spine_01', .14, None), ('coscia sinistra', 'thigh_l', 'calf_l', .075, None), ('coscia destra', 'thigh_r', 'calf_r', .075, None), ('stinco sinistro', 'calf_l', 'foot_l', .055, None), ('stinco destro', 'calf_r', 'foot_r', .055, None), ('braccio sinistro', 'upperarm_l', 'lowerarm_l', .05, None), ('avambraccio sinistro', 'lowerarm_l', 'hand_l', .04, None)]
r0 = {b: (np.array(o['t']), np.array(o['q'])) for b, o in S.items()}
def asse_mano(k): d = r0['middle_01_' + k][0] - r0['hand_' + k][0]; lat = r0['index_01_' + k][0] - r0['pinky_01_' + k][0]; d = d / np.linalg.norm(d); lat = lat - d * (lat @ d); return lat / np.linalg.norm(lat), d
tutto = []; dati = {}
for nome, m in J.items():
    if solo and nome not in solo: continue
    L, Q, P = monta(m); n, fps = m['n'], m['fps']; t = np.arange(n) / fps; err = []; via = np.array(m['radice']); dati[nome] = (L, m); ris = {}
    def dice(k, val, quando='', cosa=''):
        ris[k] = max(ris.get(k, 0), val)
        if val > SCUSE.get(nome, {}).get(k, LIM[k]): err.append(f'{k} {val:.1f} {cosa} a {quando}')
    # piedi: la radice nel file è ferma dove la mette il gioco, i piedi si guardano nel mondo
    for k in 'lr':
        b = P['ball_' + k].copy(); b[:, 2] += via; h = b[:, 1] - r0['ball_' + k][0][1]; i = int(h.argmin()); dice('sotto', max(0, -h[i]) * 100, f'{t[i]:.2f}s', 'pianta ' + k); f = P['foot_' + k][:, 1] - r0['foot_' + k][0][1]
        i = int(f.argmin()); dice('sotto', max(0, -f[i] - .02) * 100, f'{t[i]:.2f}s', 'tallone ' + k)
        if m['ciclo']:
            if m.get('vel'):
                a = h < .012; vz = np.gradient(b[:, 2], 1 / fps); g = np.where(a & np.roll(a, 1) & np.roll(a, -1))[0]
                sc = np.abs(np.cumsum(vz[g] + m['vel'])) / fps * 100 if len(g) else np.zeros(1); dice('piede', float(sc.max()), '', 'corsa ' + k)
            else: dice('piede', float(np.ptp(b[:, [0, 2]], axis=0).max()) * 100, '', k)
        else:
            # passi strisciati: strada fatta con la pianta a meno di un centimetro da terra fuori dagli appoggi
            bas = h < .010; s_ = np.linalg.norm(np.diff(b[:, [0, 2]], axis=0), axis=1); c_ = 0.; mx, qd = 0., 0.
            for i in range(1, n):
                c_ = c_ + s_[i-1] if bas[i] and bas[i-1] else 0.
                if c_ > mx: mx, qd = c_, t[i]
            dice('striscia', mx * 100, f'{qd:.2f}s', k)
            for a, z in m['appoggi'][k]:
                g = (t >= a + .01) & (t <= z - .01)
                if g.sum() < 2: continue
                c = b[g][:, [0, 2]]; d = np.linalg.norm(c - c[0], axis=1); dice('piede', float(d.max()) * 100, f'{a:.2f}-{z:.2f}s', k); dice('vuoto', float(np.minimum(h, f)[g].max()) * 100, f'{a:.2f}-{z:.2f}s', 'sospeso ' + k)
    # lama
    for lato_, seg_ in (('r', 1), ('l', 1)) if ARMA == 'pugnali' else (('r', 1),):
     lat, dm = asse_mano(lato_); ax = qv(qi(r0['presa_' + lato_][1]), lat); g = P['presa_' + lato_]; l = seg_ * qv(Q['presa_' + lato_], np.broadcast_to(ax, (n, 3))); A, B = g + l * LAMA[0], g + l * LAMA[1]
     y = np.minimum(A[:, 1], B[:, 1]); i = int(y.argmin()); dice('suolo', max(0, .05 - y[i]) * 100, f'{t[i]:.2f}s', 'lama ' + lato_)
     for c, a, b, r, sp in CORPO:
        if lato_ == 'l' and 'braccio' in c: continue
        p1, p2 = P[a], P[b]
        if sp: p1 = p2 = P[a] + qv(qm(Q[a], np.repeat([qi(r0[a][1])], n, 0)), np.broadcast_to(sp, (n, 3)))
        d = segm(A, B, p1, p2); i = int(d.argmin()); dice('corpo', max(0, r - d[i]) * 100, f'{t[i]:.2f}s', f'lama {lato_} in ' + c)
    # due mani: il pugno sinistro sta sull'elsa, sotto il destro
    if ARMA == 'spadone' and m.get('due'):
        d = np.linalg.norm(P['presa_l'] - (g - l * ELSA), axis=1) * (np.array(m['due']) > .99); i = int(d.argmax()); dice('mano', float(d[i]) * 100, f'{t[i]:.2f}s', 'la sinistra lascia l\'elsa')
    # scatti: quanto cambia la velocità di un osso da un fotogramma all'altro (rapportata a 60 al secondo)
    k60 = fps / 60
    for b, q in L.items():
        if b[-4:-1] in ('_01', '_02', '_03') and b[:5] != 'spine': continue
        if b[:-2] in tuple(f'{d}_0{i}' for d in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (1, 2, 3)): continue
        w = rot(qm(q[1:], qi(q[:-1]))); a = np.linalg.norm(np.diff(w, axis=0), axis=1) * k60 * k60; largo = 1.7 if b in ('upperarm_r', 'lowerarm_r', 'hand_r', 'presa_r') or (ARMA == 'pugnali' and b in ('upperarm_l', 'lowerarm_l', 'hand_l', 'presa_l')) else 1.6 if b[:4] in ('foot', 'ball') else 1.3 if b[:4] == 'calf' else 1.
        if m['ciclo']: e = np.linalg.norm(rot(qm(q[1], qi(q[0]))) - rot(qm(q[-1], qi(q[-2])))) * k60 * k60; dice('scatto', float(e) / largo, 'fine giro', b); dice('chiude', float(np.linalg.norm(rot(qm(q[0], qi(q[-1]))))), '', b)
        i = int(a.argmax()); dice('scatto', float(a[i]) / largo, f'{t[i+1]:.2f}s', b)
    # polsi e avambracci
    for k in 'lr':
        lat, d = asse_mano(k); R = qm(Q['hand_' + k], np.repeat([qi(r0['hand_' + k][1])], n, 0)); av = P['hand_' + k] - P['lowerarm_' + k]; av /= np.linalg.norm(av, axis=1, keepdims=True); md = qv(R, np.broadcast_to(d, (n, 3))); pol = np.degrees(np.arccos(np.clip((md * av).sum(1), -1, 1))); i = int(pol.argmax()); dice('polso', float(pol[i]), f'{t[i]:.2f}s', k)
        x = np.array(m['_torce'][k]); i = int(np.abs(x).argmax()); dice('torce', float(abs(x[i])), f'{t[i]:.2f}s', f'avambraccio {k} ({x[i]:.0f})')
    tutto += [f'{nome}: {e}' for e in err]; print(f'{nome:15s}', '  '.join(f'{k} {v:.1f}' + ('*' if v > LIM[k] else '') for k, v in ris.items()))
    if parla:
        for e in err: print('     ', e)
# una mossa comincia dove l'altra ha finito di colpire
for nome, m in J.items():
    da = m.get('da')
    if da and nome in dati and da[0] in dati:
        L, _ = dati[nome]; L2, m2 = dati[da[0]]; i = min(int(round(da[1] * m2['durata'] * m2['fps'])), m2['n'] - 1); d = {b: float(np.linalg.norm(rot(qm(L[b][0], qi(L2[b][i]))))) for b in L if b.split('_')[0] not in ('index', 'middle', 'ring', 'pinky', 'thumb')}; b = max(d, key=d.get); print(f'{da[0]} -> {nome}: differenza {d[b]:.1f} gradi ({b})')
print('\n' + ('TUTTO A POSTO' if not tutto else f'{len(tutto)} DIFETTI')); sys.exit(bool(tutto))
