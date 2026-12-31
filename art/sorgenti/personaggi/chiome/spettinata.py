"""La chioma del Guerriero (30/12/2026): spettinata, a punte, con gli stessi fili disegnati delle altre teste (fili.py). La sagoma è quella di guerriero/ciuffi.py: ogni ciuffo di allora diventa un mazzetto di schede strette che nascono larghe e si stringono in una, due o tre punte.
Dietro invece le file corte sono sparite: tredici ciocche lunghe partono dalla corona e scendono con un verso solo.
Uso: node chiome.mjs estrai guerriero <cartella>   python spettinata.py <cartella>   node chiome.mjs cuci guerriero <cartella>   poi mani.mjs. Misure in millimetri, come in ciocche.py: x di lato, D in avanti, z quota."""
import os, sys, json
QUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [QUI, os.path.join(QUI, '..', 'guerriero')]
from ciocche import *
import ciuffi as cf
from fili import POSTO
FILI = cf.FILI
RIGHE, LARGO = (6, 4, 3), (1., 1.40, 1.75)
class Mazzi:
    def __init__(s, lav, seme=4):
        s.c = Capo(lav, 'guerriero', seme); s.rs = s.c.rs; s.u, s.j = s.c.u, s.c.j; s.S = []; s.lav = lav
    def fuori(s, p, agio):
        """mai dentro la pelle: si misura dal centro della testa"""
        d = p - cf.C0; l = np.linalg.norm(d); d = d / l; h = s.c.pelle_.ray_cast(Vector(cf.C0 + d * 260), Vector(-d), 260)
        if h[0] is None: return p
        r = 260 - h[3]; return p if l > r + agio else cf.C0 + d * (r + agio)
    def linea(s, via, w, k, verso=None):
        """la strada del ciuffo, con la punta piegata come in ciuffi.py"""
        t = np.linspace(0, 1, 17); P = cf.stesa(via, t, k.get('posa', 0), k.get('alza', 0), k.get('arco', 0)); P = np.array([s.fuori(p, 4. if p[2] > 1700 else 2.) if i else p for i, p in enumerate(P)]); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = cf.scopri(P)
        T = norm(np.gradient(P, axis=0)); R = norm(P - cf.C0); B = norm(np.cross(T, R))
        for _ in range(3): B[1:-1] = norm(B[:-2] + 2 * B[1:-1] + B[2:])
        v = verso if verso is not None else np.sign(B[8, 2]) if abs(B[8, 2]) > .35 else 1; P = P + B * (v * w * k.get('gancio', .2) * (t ** 3.5 - t))[:, None]; T = norm(np.gradient(P, axis=0)); N = norm(np.cross(B, T)); N = np.where((N * R).sum(1, keepdims=True) < 0, -N, N); return t, P, B, N, R
    def striscia(s, X, B, N, R, w, colonna, livello, osso, v=(0., 1.), colonne=2, arco=.10, tondo=0., luce=0.):
        """una scheda già in posa: X punti, B di lato, N in fuori"""
        s.S.append(dict(X=X, B=B, N=N, R=R, w=w, col=colonna, liv=livello, osso=osso, v=v, k=colonne, arco=arco, sp=s.rs.rand() < .5, tondo=tondo, luce=luce))
    def mazzo(s, via, w, n=2, k={}, verso=None, strati=None, osso=None, apre=None, v=(.0, 1.), punte=None, chiaro=0.):
        """un ciuffo: sotto poche schede larghe e fitte, sopra altre più strette, in cima uno o due capelli soli. Tutte vanno verso le stesse punte"""
        t, P, B, N, R = s.linea(via, w, k, verso); P = P + norm(norm(P[-1] - P[-5]) + .5 * R[-1]) * (min(12., w * .42) * t ** 2.5)[:, None] if k.get('cono') else P; tp = P[-1]; osso = osso or ('capelli_alto' if tp[2] > 1876 else 'capelli_ciuffo' if k.get('arco') else 'capelli_nuca' if tp[2] < 1745 and tp[1] < 10 else None)
        # chi sporge dalla massa resta pieno fino in fondo e la punta la fa la scheda: con i fili che si perdono, da sei metri la testa era tonda
        lume = s.j(.30) + chiaro; punta = bool(k.get('cono') or k.get('arco')); v = (v[0], .56) if punta else v; la = w / 2 * np.maximum(np.interp(t, *(apre or cf.APRE)), k.get('ap', 0)); pu = punte or {1: [(0., 1.)], 2: [(-.22, 1.), (.62, s.u(.80, .90))], 3: [(-.62, s.u(.70, .80)), (0., 1.), (.66, s.u(.80, .90))]}[n]
        if s.rs.rand() < .5: pu = [(-a, b) for a, b in pu]
        for h, quante, larga, nomi, livelli in strati or ((0., max(2, round(w / 17)), 1.55, ('fitta1', 'fitta2'), (2, 1)), (1.5, max(2, round(w / 13)), 1.15, ('fitta2', 'media1', 'media2', 'media0'), (1, 0, 0)), (2.6, 1, .8, ('rada0', 'media1'), (0,))):
            for i in range(quante):
                a0 = (-1 + 2 * (i + .5) / quante) * .92 + s.j(.45 / quante); at, lu = min(pu, key=lambda p: abs(p[0] - a0) + s.u(0, .25)); lu = min(1.02, (max(lu, .90) if punta and n < 3 else lu) * s.u(.90, 1.03)); q = np.minimum(t * lu, 1.); I = lambda A: np.stack([np.interp(q, t, A[:, c]) for c in range(3)], 1); m = liscio(.35, 1., t); a = a0 * (1 - m) + (at + (a0 - at) * .10) * m; Pi, Bi, Ni, Ri = I(P), norm(I(B)), norm(I(N)), norm(I(R)); l = np.interp(q, t, la)
                X = Pi + Bi * (a * l)[:, None] + Ni * ((1 - a * a) * w * .13 * np.interp(t, [0, .2, .8, 1], [.3, 1, 1, .4]) + (h + s.j(.5)) * np.clip(t * 5, 0, 1))[:, None]; lw = larga * w / quante * np.interp(t, [0, .12, .4, .70, .88, 1], [.55, .95, 1, .64, .26, .02] if punta else [.55, .95, 1, .84, .52, .16]) * s.u(.88, 1.12); s.striscia(X, Bi, Ni, Ri, lw, nomi[s.rs.randint(len(nomi))], livelli[i % len(livelli)], osso, v, 3 if lw.max() > 19 else 2, tondo=a0, luce=.38 - 1.0 * a0 * a0 + lume + (.12 if h > 1 else -.12))
        if k.get('cono'):      # la punta che esce dalla massa si vede anche di taglio: due schede messe per traverso
            for g, lv in ((1.05, 1), (-1.05, 0)): c_, s_ = math.cos(g), math.sin(g); q = np.linspace(.30, 1., 17); I = lambda A: np.stack([np.interp(q, t, A[:, c]) for c in range(3)], 1); Bi, Ni = norm(I(B)), norm(I(N)); s.striscia(I(P) + Bi * (pu[0][0] * liscio(0, 1, np.linspace(0, 1, 17)) * np.interp(q, t, la))[:, None], Bi * c_ + Ni * s_, Ni * c_ - Bi * s_, norm(I(R)), min(17., w * .34) * np.interp(np.linspace(0, 1, 17), [0, .3, .8, 1], [.8, 1, .46, .02]), 'media1' if lv else 'media0', lv, osso, (.10, .56))
    def foglia(s, via, w, n=2, k={}, verso=None, stretta=False):
        """un ciuffo come nella tavola (volto.png): una foglia bombata che si chiude a punta, piena; accanto una o due foglie più strette e più corte che le si staccano verso la fine; sopra un capello solo. I fili ci sono, ma chi fa il ciuffo è la forma"""
        t, P, B, N, R = s.linea(via, w, k, verso); P = P + norm(norm(P[-1] - P[-5]) + .5 * R[-1]) * (min(12., w * .42) * t ** 2.5)[:, None] if k.get('cono') else P
        tp = P[-1]; osso = 'capelli_alto' if tp[2] > 1876 else 'capelli_ciuffo' if k.get('arco') else 'capelli_nuca' if tp[2] < 1745 and tp[1] < 10 else None
        pr = np.interp(t, [0, .12, .32, .55, .76, .90, 1], [.50, .88, 1, .74, .36, .14, .01] if stretta else [.45, .86, 1, .95, .70, .38, .02] if k.get('tozza') else [.40, .80, 1, .86, .48, .18, .01]); lume = s.j(.10); gira = s.j(.30); lato = -1 if s.rs.rand() < .5 else 1
        def una(fuori, largo, fino, alto, liv, col, colonne, arco, v=(.03, .57)):
            q = t * fino; I = lambda A: np.stack([np.interp(q, t, A[:, c]) for c in range(3)], 1); m = .16 + .30 * t ** 1.6; X = I(P) + I(B) * (fuori * w * m)[:, None] + I(N) * (alto * np.clip(t * 5, 0, 1) - abs(fuori) * w * .05)[:, None]; Bi = norm(I(B)); Ni = norm(I(N))
            s.striscia(X, Bi, Ni, norm(I(R)), w * largo * (pr if fuori == 0 or stretta else pr ** .8), col, liv, osso, v, colonne, arco, fuori * .55 + gira, lume); s.S[-1]['foglia'] = largo * .62
        una(0., 1.0, 1., 0., 2, ('fitta1', 'fitta2')[s.rs.randint(2)], 5 if w > 30 else 4 if w > 16 else 3, .20)
        if w > (27 if stretta else 12) and not k.get('sola'): una(lato * .95, .56, s.u(.80, .90), 1.6, 1, 'fitta2', 3, .20)
        if (n > 1 or w > 30) and not stretta: una(-lato * .85, .50, s.u(.68, .84), 2.2, 1, 'fitta1', 3, .20)
        if w > 20: una(lato * s.u(-.5, .5), .16, s.u(.95, 1.03), 3.4, 0, 'media1', 2, .1, (.10, .80))
    def corti(s, A, w=9, h=1.4, liv=1, v=(0., .97), osso=None, col='corta'):
        """peluria: strisce corte di capelli radi appoggiate sulla pelle. A: punti (x, D, z), portati sulla pelle dal centro della testa"""
        P = fila(A, np.linspace(0, 1, 7)); O = np.stack([0 * P[:, 0], np.full(7, 45.), np.minimum(P[:, 2], 1790.)], 1); R = norm(P - O); X = []
        for i, (p, o, d) in enumerate(zip(P, O, R)): q = s.c.pelle_.ray_cast(Vector(o + d * 260), Vector(-d), 260); X.append(o + d * (260 - q[3] + h * (.3 + .7 * math.sin(math.pi * min(1, .15 + i / 6)))) if q[0] is not None else p)
        X = np.array(X); T = norm(np.gradient(X, axis=0)); B = norm(np.cross(T, R)); s.striscia(X, B, norm(np.cross(B, T)) * np.sign((np.cross(B, T) * R).sum(1, keepdims=True)), R, np.full(7, float(w)) * np.linspace(1, .8, 7), col, liv, osso, v, luce=-.05)
    def rete(s, l):
        O = dict(v=[], n=[], uv=[], p=[], f=[])
        for i_, c in enumerate(s.S):
            if c['liv'] < min(l, 1) or (l == 1 and c['liv'] == 1 and c['col'] != 'corta' and i_ % (2 if 'foglia' in c else 3) == 0): continue      # nel livello medio una scheda su tre in meno: le altre sono più larghe
            n = RIGHE[l] + (1 if l == 0 and 'foglia' in c and c['liv'] == 2 else 0) if len(c['X']) > 7 else RIGHE[l] - (1 if l < 2 else 0); T0 = np.linspace(0, 1, len(c['X'])); tt = np.linspace(0, 1, n) if l < 2 else np.array([0, .55, 1.]); I = lambda A: np.stack([np.interp(tt, T0, A[:, i]) for i in range(3)], 1); X, B, N, R = I(c['X']), norm(I(c['B'])), norm(I(c['N'])), norm(I(c['R'])); w = np.interp(tt, T0, c['w']) * (LARGO[l] if 'foglia' not in c else (1., 1.06, 1.25)[l]); k = (c['k'] if not l else 3 if 'foglia' in c and c['liv'] == 2 else 2); a = np.linspace(-1, 1, k)
            Y = X[:, None] + B[:, None] * (a * w[:, None] / 2)[..., None] + N[:, None] * (w[:, None] * c['arco'] * (1 - a * a))[..., None]; no = norm(R[:, None] * .60 + N[:, None] * .40 + B[:, None] * (a * .20 + c['tondo'] * .70)[None, :, None] + V(0, 0, 1) * (c['luce'] + .45 * (tt - .55))[:, None, None]); no = norm(R[:, None] * .22 + N[:, None] * np.cos((c['tondo'] + a * c['foglia']) * 1.25)[None, :, None] + B[:, None] * np.sin((c['tondo'] + a * c['foglia']) * 1.25)[None, :, None]) if 'foglia' in c else no      # la luce gira attorno al mazzetto, non alla striscia
            x0, x1 = POSTO[c['col']]; f = (a + 1) / 2; f = 1 - f if c['sp'] else f; U = np.stack(np.broadcast_arrays((x0 + (x1 - x0) * (.02 + .96 * f))[None], np.interp(tt, (0, 1), np.clip(c['v'], .006, .994))[:, None]), -1); g = lambda t: {'head': 1.} if not c['osso'] else {'head': 1 - .8 * float(liscio(.15, 1, t)), c['osso']: .8 * float(liscio(.15, 1, t))}; s.c._posa(Y, no, U, [g(t) for t in tt], O, False)
        return O
    def calotta(s, l):
        """il pieno sotto le schede (ciuffi.guscio), con la colonna scura dei fili"""
        G, H = ((26, 12), (16, 7), (14, 6))[l]; m = np.array([1e-3, -1e-3, 1e-3])
        class Pelle:      # stesso raggio, in metri
            def ray_cast(_, o, d, da): h = s.c.pelle_.ray_cast(Vector(np.array(o) / m), Vector(norm(np.array(d) * [1, -1, 1])), da * 1e3); return (h[0], h[1], h[2], h[3] * 1e-3 if h[3] is not None else None)
        g = cf.guscio(Pelle(), G, H) / m; g = cf.C0 + (g - cf.C0) * (.985, .97, .96)[l]; g[:, -1] = g[:, 0]; N = norm(g - cf.C0); x0, x1 = POSTO['fondo']; U = np.stack(np.meshgrid(x0 + (x1 - x0) * (.04 + .92 * (np.arange(G + 1) % 2)), np.linspace(.06, .994, H)), -1); O = dict(v=[], n=[], uv=[], p=[], f=[]); s.c._posa(g, N, U, [{'head': 1.}] * H, O, False); return O
    def nascoste(s, soglia=.055):
        """toglie le schede coperte da ogni parte: si guarda ogni scheda da sessanta punti attorno alla testa"""
        from mathutils.bvhtree import BVHTree
        V_, F, chi = [], [], []
        for i, c in enumerate(s.S):
            n = len(c['X']); b = len(V_); A = c['X'] + c['N'] * (c['w'] * c['arco'])[:, None]; l = c['B'] * (c['w'] / 2)[:, None]
            for q in range(n): V_ += [tuple(c['X'][q] - l[q]), tuple(A[q]), tuple(c['X'][q] + l[q])]
            for q in range(n - 1):
                for k in (0, 1): F.append((b + 3 * q + k, b + 3 * q + k + 1, b + 3 * q + k + 4, b + 3 * q + k + 3)); chi.append(i)
        T = BVHTree.FromPolygons(V_, F); g = np.arange(60) + .5; z = 1 - 1.55 * g / 60; f = g * 2.399963; O_ = np.stack([np.sqrt(np.maximum(0, 1 - z * z)) * np.cos(f), np.sqrt(np.maximum(0, 1 - z * z)) * np.sin(f), z], 1); via = []
        for i, c in enumerate(s.S):
            n = len(c['X']); viste = tot = 0
            for q in range(1, n, 2):
                for x in (-.34, 0, .34):
                    p = c['X'][q] + c['B'][q] * (x * c['w'][q]) + c['N'][q] * (c['w'][q] * c['arco'] * (1 - 4 * x * x))
                    for d in O_:
                        if (d * c['R'][q]).sum() < -.2: continue
                        tot += 1; h = T.ray_cast(Vector(p + d * 260), Vector(-d), 260.8); viste += h[0] is None or chi[h[2]] == i or h[3] > 258.6
            if viste < soglia * tot: via.append(i)
        print('schede coperte tolte:', len(via), 'su', len(s.S)); s.S = [c for i, c in enumerate(s.S) if i not in set(via)]
    def scrivi(s):
        r = [x / 2048 for x in FILI]
        for l in (0, 1, 2):
            O = dritte(unisci(s.calotta(l), s.rete(l))); O['uv'] = rettangolo(O['uv'], r, 0); v = np.array(O['v']) * 1e-3; alto = 1.924; v[:, 2] = np.where(v[:, 2] > alto, alto + .012 * np.tanh((v[:, 2] - alto) / .012), v[:, 2]);      # più su il file del corpo non sa scrivere
            n = np.array(O['n']); pesi = [[[k, round(x, 4)] for k, x in p.items() if x > .004] for p in O['p']]
            json.dump({'capelli': {'v': np.round(v[:, [0, 2, 1]], 6).ravel().tolist(), 'n': np.round(n[:, [0, 2, 1]], 4).ravel().tolist(), 'uv': np.round(np.array(O['uv']), 5).ravel().tolist(), 'p': pesi, 'f': np.array(O['f'])[:, ::-1].ravel().tolist()}, 'fili': r}, open(f'{s.lav}/chioma_l{l}.json', 'w')); print('guerriero livello', l, 'triangoli', len(O['f']), 'schede', sum(c['liv'] >= l for c in s.S))
SPEZZATI = {*range(0, 18), *range(38, 41), *range(97, 102), *range(106, 111)}      # sommità, corona e fianchi alti: qui un ciuffo grande solo pareva una foglia di carciofo
def cima(m, L):
    """sedicesimo giro. In cima ogni ciuffo grande diventa due, tre o quattro ciuffi stretti, di lunghezza, larghezza e piega diverse, che nascono vicini e si aprono; sulla nuca ciocche corte e sottili che finiscono a punta sotto l'orecchio, mai sul collo. Il caso qui è suo: la frangia e i fianchi restano quelli di prima"""
    prima = m.rs, m.u, m.j; m.rs = np.random.RandomState(16); m.u, m.j = m.rs.uniform, lambda a: m.rs.uniform(-a, a); da = len(m.S)
    for i in sorted(SPEZZATI):
        via, w, n, k = L[i]; V_ = [np.array(p, float) for p in via]; T = norm(V_[-1] - V_[0]); B = norm(np.cross(T, norm(V_[1] - cf.C0))); fronte, alto = i < 5, 5 <= i < 15 or 106 <= i <= 107; q = 3 if fronte or w > 58 or not alto else 2
        for a in range(q):
            x = -1 + 2 * (a + .5) / q + m.j(.22); lu = m.u(.45, .85) if a != q // 2 else m.u(.82, 1.06); w_ = min(27., w / q * m.u(1.25, 1.95))
            if fronte: lu, w_ = m.u(.74, 1.04), w / q * m.u(1.0, 1.75)      # le prime file salgono lunghe dal nodo, come nella tavola
            if alto: lu, w_ = m.u(.72, 1.02), min(34., w / q * m.u(1.10, 1.60))      # in cima punte corte e larghe alla base: strette e tutte dritte sembravano aghi
            P = [p + B * (x * w * f) + m.rs.uniform(-1, 1, 3) * g for p, f, g in zip(V_, np.linspace(.36, .62, len(V_)), np.linspace(3, 15 if i < 15 else 9, len(V_)))]; P[-1] = P[-2] + (P[-1] - P[-2]) * lu
            k_ = dict(k, tozza=alto or i in (15, 16, 17, 38, 39, 40), sola=w_ < 22, posa=.60 if fronte else max(k.get('posa', 0), .64 if alto else .70), gancio=k.get('gancio', .2) * m.u(.8, 2.), alza=k.get('alza', 0) + m.u(-1.5, 3.5), ap=.4)
            if alto or m.rs.rand() < .4: k_.pop('cono', None)
            P[-1] = P[-1] + V(9 * math.sin(i * 1.7) + m.j(14 if alto else 5), -5, 0) * (i < 15); m.foglia(P, w_, 1, k_, 1 if m.rs.rand() < .5 else -1)
    for a in range(17):      # la nuca: tre lunghezze mescolate, le ciocche di mezzo più basse
        x = -56 + 7 * a + m.j(2.4); e = abs(x) / 58.; z = 1716 + 20 * e * e + (0, 9, 4)[a % 3] + m.j(4); D = -23 + 27 * e * e
        m.foglia([(x * .98, D + 6, 1768), (x, D + 1, (1768 + z) / 2), (x * .95 + m.j(4), D + 3, z)], m.u(11, 17), 1, dict(posa=.8, alza=1., gancio=m.u(.15, .5), ap=.4), 1 if m.rs.rand() < .5 else -1, True)
    for i, c in enumerate(m.S[da:]): c['liv'], c['k'] = (0, 2) if c['liv'] < 2 else (1 if i % 3 == 0 else 2, c['k'])      # da lontano bastano i ciuffi, non le foglie che hanno accanto
    m.rs, m.u, m.j = prima
def guerriero(lav):
    m = Mazzi(lav); L = cf.ciuffi()
    # ogni ciuffo di ciuffi.py è una foglia: larga, bombata, con una punta sola e una o due minori che le stanno accanto. Dietro le quattro file della nuca si coprono come tegole, con le punte che si incrociano
    for i, (via, w, n, k) in enumerate(L):
        if 30 <= i <= 37 or 53 <= i <= 60: continue
        if i >= 111: via = [np.array(via[0], float) + V(0, -15, 11), np.array(via[1], float), np.array(via[2], float) + V(0, 1, 2 if i >= len(L) - 6 else -5)]; k = dict(k, ap=.55)      # la frangia nasce più indietro e copre le radici di chi sale: se no in cima alla fronte si vedeva una cucitura
        dietro = 67 <= i <= 105
        if dietro: w = w * m.u(1.0, 1.35); via = [np.array(via[0], float), np.array(via[1], float), np.array(via[2], float) + V(m.j(9), 0, m.j(12) + (9 if 81 <= i <= 96 else 0))]
        da = len(m.S); m.foglia(via, w * (.8 if i >= len(L) - 6 else 1.), n, k, (-1) ** i if dietro else None, i >= 111)
        if i in SPEZZATI or 67 <= i <= 80: del m.S[da:]
    cima(m, L)
    # ---- basette e orlo: capelli corti che nascono dalla pelle, si diradano e si perdono
    for via, w, n, k in L[30:38] + L[53:61]: m.mazzo(via, w, 1, k, None, ((0., 1, 1.9, ('corta',), (1, 0)), (1.2, 1, 1.25, ('media1', 'media0'), (1, 0))), v=(.0, .96))
    for j, (z0, z1, w_, h_) in enumerate(((1752, 1721, 11, 1.7), (1738, 1710, 9, 1.2), (1726, 1700, 7, .8))):      # la nuca corta: tre file di peli sempre più sottili e radi, che si perdono sulla pelle prima del colletto
        for i in range(11 - 2 * j): x = (-1 + 2 * (i + .5) / (11 - 2 * j)) * (57 - 8 * j) + m.j(3); e = abs(x) / 57.; m.corti([(x, -20 + 26 * e * e, z0 + m.j(5)), (x * .97 + 1.5, -18 + 26 * e * e, (z0 + z1) / 2), (x * .92 + m.j(3), -14 + 26 * e * e, z1 + 14 * e * e + m.j(7))], w_, h_, 1 if i % 2 and j < 2 else 0)
    for l in (-1, 1):      # sopra e dietro l'orecchio i capelli corti ci girano attorno; alla tempia vanno in giù e indietro
        for i, (a, b, c_) in enumerate((((74, 84, 1806), (76, 68, 1788), (76, 56, 1771)), ((75, 74, 1806), (77, 58, 1786), (76, 46, 1770)), ((75, 64, 1806), (78, 48, 1785), (76, 35, 1768)), ((76, 54, 1804), (77, 36, 1782), (75, 25, 1763)), ((75, 44, 1800), (76, 26, 1774), (71, 16, 1748)), ((74, 32, 1792), (73, 15, 1762), (67, 9, 1732)), ((72, 18, 1778), (68, 5, 1748), (62, 1, 1716)), ((70, 108, 1800), (72, 96, 1785), (73, 86, 1773)), ((71, 98, 1804), (73, 88, 1786), (74, 74, 1772)))):
            for q_ in (0, 1): m.corti([np.array(q, float) * [l, 1, 1] + V(0, m.j(2.5) + 5 * q_, m.j(2) + 3 * q_) for q in (a, b, c_)], (17, 13)[q_], (2.4, 3.6)[q_], 1 - q_, col=('media2', 'corta')[q_] if i < 7 else 'corta')
    for i in range(9): x = -56 + 14 * i + m.j(3); e = abs(x) / 60.; m.corti([(x * .96, 132 - 34 * e * e, 1826), (x + 4, 146 - 40 * e * e, 1812 - 6 * e), (x * 1.03 + 9, 152 - 44 * e * e, 1799 - 16 * e + m.j(4))], 13, 1.5, 0)      # e sotto la frangia
    m.nascoste(); m.scrivi(); return m
if __name__ == '__main__': guerriero(sys.argv[1])
