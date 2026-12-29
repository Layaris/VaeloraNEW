"""Scheletro e Re Sepolto: passo di lato e altre due morti (29/12/2026).
Hanno le ossa degli umani senza `dorso` e con l'arma attaccata alla mano: qui si aggiungono finte, si usano passo_laterale.py (gambe di un animatore, CC0) e morti_umane.py (scritte a mano), e alla fine si tolgono.
Quello che non e' corpo si calcola: le stoffe pesano, restano indietro, non entrano nella schiena ne' nella terra; lo spallaccio segue il braccio; la prima morte finisce gia' a faccia in giu', quindi l'altra si rovescia all'indietro (morte2s); il Re, che oggi s'inginocchia, ha quella all'indietro e quella in avanti; al soldato d'ossa il teschio si stacca e rotola; al Re si spegne la luce nel petto e la terra della sua tomba non si muove.
Uso: python3 ossa_nuove.py <cartella con scheletro.json e re_scheletro.json di leggi_mosse.mjs> <souls.json>   poi: node passo_laterale.mjs <cartella> scheletro re_scheletro; node ossa_nuove.mjs <cartella> scheletro re_scheletro; node snello.mjs scheletro re_scheletro"""
import sys, json, math, re
import numpy as np
import mosse_umane as U, morti_umane as M, passo_laterale as P
V, unita, minima, frazione = U.V, U.unita, U.minima, U.frazione
CHI = {'scheletro': dict(arma=(.80, .03), lama=.95, lento=1., teschio=True, largo=.72, svelto=2.4, morti=dict(morte2='ossa_dietro', morte3='ossa_fianco')), 're_scheletro': dict(arma=(1.40, .05), lama=1.4, lento=1.1, teschio=False, largo=.64, svelto=2.1, morti=dict(morte2='trono'))}
def rifai(nome, tempi, cambi=()):
    """La stessa caduta con i tempi suoi (gli istanti sono quelli della clip finita) e qualche tappa cambiata."""
    dura, T = M.MORTI[nome]; return (tempi[-1] - .08, [(t - (.03 if i == 0 else .08), g, dict(q, **dict(cambi).get(i, {}))) for i, (t, (_, g, q)) in enumerate(zip(tempi, T))])
# il soldato d'ossa non pesa: le ginocchia si rompono in due decimi e mezzo, a mezzo secondo il busto e' gia' storto, a nove decimi e' giu'
M.MORTI['ossa_dietro'] = rifai('morte2s', (.10, .30, .46, .72, .80, .97, 1.39), [(0, dict(r=(-4, -4, 0), lo=(0, 0, 0), do=(0, -2, 0), to=(-4, -2, 0), ts=(0, 62, 0), td=(0, 56, 0), fs=(4, -38, 4), fd=(-4, -30, -5))), (1, dict(r=(-7, -8, -3), lo=(0, -2, 0), do=(0, -2, 0), to=(-3, -3, 0), te=(0, 4, -4))), (2, dict(r=(-10, -24, -5), lo=(0, -4, 0), do=(0, -5, 0), to=(-3, -5, 0), co=(0, 4, 0), te=(0, 4, -6)))])
M.MORTI['ossa_fianco'] = rifai('morte3', (.10, .28, .46, .74, .82, .99, 1.39), [(0, dict(r=(6, 8, 2), lo=(0, 5, 0), do=(2, 6, 0), to=(4, 6, 0), ts=(0, 60, 0), td=(0, 56, 0))), (1, dict(r=(22, 9, -5), lo=(3, 7, -2), do=(4, 8, -2), to=(6, 7, -2), te=(4, 4, -4))), (2, dict(r=(38, 8, -20), lo=(3, 9, -5), do=(4, 9, -4), to=(6, 8, -4), te=(4, 6, -8)))])
# il Re, quando non s'inginocchia, ricade seduto: resta su, il capo piegato con la corona, la spada stesa accanto
_m = lambda s, d: dict(bs=s, bd=d)
M.MORTI['trono'] = (1.70, [
  (.10, 0, dict(r=(-3, 2, 0), lo=(0, 5, 0), do=(0, 6, 0), to=(-3, 6, 0), co=(0, 4, 0), te=(0, 4, 0), fs=(5, -44, 5), ts=(0, 66, 0), ps=(0, -24, 0), fd=(-5, -34, -6), td=(0, 58, 0), pd=(0, -24, 0), **_m(((.50, -.72, .3), (.1, -.35, .85)), ((-.55, -.70, .25), (-.3, -.45, .7))))),
  (.30, 0, dict(r=(-6, 6, -1), lo=(0, 8, 0), do=(0, 8, 0), to=(-4, 6, 0), co=(0, 4, 0), te=(0, 4, -2), fs=(8, -84, 8), ts=(0, 104, 0), ps=(0, -26, 0), fd=(-10, -72, -10), td=(0, 100, 0), pd=(0, -26, 0), **_m(((.60, -.70, .1), (.35, -.75, .5)), ((-.62, -.70, .15), (-.55, -.55, .55))))),
  (.52, 1, dict(r=(-8, -14, -3), lo=(0, 8, 0), do=(0, 9, 0), to=(-4, 8, 0), co=(0, 8, 0), te=(0, 6, -4), fs=(12, -86, 12), ts=(0, 44, 0), ps=(0, 14, 0), fd=(-16, -106, -14), td=(0, 88, 0), pd=(0, 30, 0), **_m(((.66, -.72, -.15), (.5, -.80, .2)), ((-.72, -.66, .10), (-.62, -.60, .45))))),
  (.68, 0, dict(r=(-9, -20, -4), lo=(0, 4, 0), do=(0, 4, 0), to=(-4, 2, 0), co=(0, 2, 0), te=(0, -6, -5), fs=(14, -84, 14), ts=(0, 28, 0), ps=(0, 18, 0), fd=(-18, -108, -16), td=(0, 80, 0), pd=(0, 46, 0), **_m(((.64, -.74, -.18), (.45, -.85, .15)), ((-.74, -.66, .05), (-.60, -.66, .40))))),
  (1.10, 0, dict(r=(-10, -14, -5), lo=(2, 15, -2), do=(2, 16, -2), to=(0, 14, -2), co=(0, 14, 0), te=(4, 12, -6), fs=(14, -91, 16), ts=(0, 30, 0), ps=(0, 22, 0), fd=(-20, -115, -18), td=(0, 80, 0), pd=(0, 49, 0), **_m(((.50, -.84, .10), (.30, -.86, .35)), ((-.62, -.76, .12), (-.62, -.62, .42))))),
  (1.45, 0, dict(r=(-10, -13, -6), lo=(3, 17, -3), do=(3, 18, -3), to=(0, 16, -3), co=(2, 17, 0), te=(6, 14, -9), fs=(14, -92, 16), ts=(0, 30, 0), ps=(0, 24, 0), fd=(-20, -116, -18), td=(0, 80, 0), pd=(0, 49, 0), **_m(((.46, -.87, .12), (.28, -.86, .38)), ((-.60, -.78, .12), (-.62, -.60, .44)))))])
LIBERI = {'trono': ('omero_s', 'omero_d', 'femore_d', 'femore_s')}
def prepara(d):
    N = d['nodi']; ix = {n['nome']: i for i, n in reversed(list(enumerate(N)))}; y = V(0, -math.sin(math.radians(26)), math.cos(math.radians(26))); R = np.stack([V(1, 0, 0), y, np.cross(V(1, 0, 0), y)], 1); g = np.array(N[ix['dita_d']]['t'], float)
    dorso = dict(nome='dorso', padre=ix['lombi'], t=[0, 0, 0], q=[0, 0, 0, 1], s=[1, 1, 1]); k = ix['torace']; sposta = lambda i: i + (i >= k)
    d['nodi'] = [dict(n, padre=sposta(n['padre']) if n['padre'] >= 0 else -1) for n in N[:k]] + [dict(dorso, padre=sposta(dorso['padre']))] + [dict(n, padre=sposta(n['padre']) if n['padre'] >= 0 else -1) for n in N[k:]]; d['nodi'][k + 1]['padre'] = k
    d['nodi'].append(dict(nome='arma', padre=sposta(ix['mano_d']), t=(unita(g) * .098 * np.linalg.norm(g) / .092 + V(-.021, 0, .004)).tolist(), q=U.quat(R)[0].tolist(), s=[1, 1, 1]))
    for tr in d['clip'].values():
        for x in tr: x['nodo'] = sposta(x['nodo'])
    c = U.Corpo(d); c.G['arco'] = c.G['mano_s']; U.base(c, tiene_s=False); return c
def ripulisci(c, D):
    """Via le ossa finte: il giro dell'arma torna nella mano, quello del dorso nel torace."""
    D = dict(D); D['mano_d'] = D['arma'] @ c.L0['arma'].T; pa = dict(c.pa); pa['torace'] = 'lombi'; ossa = [o for o in c.ossa if o not in ('dorso', 'arma')]; D = {o: D[o] for o in ossa}
    return ossa, {o: pa[o] for o in ossa}, D
def scrivi(ossa, pa, T, D, pos): f = lambda a: [round(float(x), 5) for x in np.asarray(a).ravel()]; return dict(t=f(T), pos=f(pos), q=[f(U.quat(D[o] if pa[o] is None else np.swapaxes(D[pa[o]], 1, 2) @ D[o])) for o in ossa])
STOFFA = [(r'mantello[1-4]', (0, 0, -1), .30), (r'stoffaA', 'davanti', .12), (r'stoffaP', 'dietro', .12), (r'faldaA_s', (.5, 0, .85), .55), (r'faldaA_d', (-.5, 0, .85), .55), (r'faldaP_s', (.5, 0, -.85), .55), (r'faldaP_d', (-.5, 0, -.85), .55), (r'velo\d_s', (.6, 0, -.8), .25), (r'velo\d_d', (-.6, 0, -.8), .25), (r'telo\d', None, .10), (r'campana', None, .05), (r'lanterna', (1, 0, 0), .10)]
def pende(c, T, D, pos, pa, A, morte):
    """Tutte le altre ossa, giro e posto locali in ogni istante."""
    N = c.d['nodi']; n = len(T); h = T[1] - T[0]; W, X = {}, {}; J = c.J; liscia = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); fer = {(N[x['nodo']]['nome'], x['via']): np.array(x['v'][0], float) for x in c.d['clip']['fermo']}; fuori = {}
    for o in D: W[o] = D[o]; X[o] = pos.copy() if pa[o] is None else X[pa[o]] + np.einsum('nij,j->ni', D[pa[o]], J[o] - J[pa[o]])
    for i, x in enumerate(N):
        if x['nome'] in U.OSSA or x['padre'] < 0: continue
        nome, p = x['nome'], N[x['padre']]['nome']
        if (nome, 'rotation') not in fer or p not in W: continue
        figlio = next((y for y in N if y['padre'] == i and (y['nome'], 'rotation') in fer), None); t = np.array(x['t'], float); Rf = U.Rq(fer[nome, 'rotation']); L = np.tile(Rf, (n, 1, 1)); st = next((s for s in STOFFA if re.fullmatch(s[0] + r'\d?', nome)), None); Xj = X[p] + np.einsum('nij,j->ni', W[p], t); tr = None
        if re.match(r'spallaccio|guscio|lama[AB]_', nome):      # segue meta' di quanto si muove il braccio
            o = 'omero_' + nome[-1]; g = np.swapaxes(D[pa[o]], 1, 2) @ D[o]; L = np.stack([frazione(g[k] @ g[0].T, .5) for k in range(n)]) @ Rf
        elif nome == 'cuore': a = liscia((T - .25 * T[-1]) / (.6 * T[-1])); L = np.stack([U.giro((0, 1, 0), math.radians(135 + 45 * k)) for k in a]); L[0] = Rf
        elif nome == 'zolle': R0, X0 = W[p][0] @ Rf, Xj[0].copy(); L = np.swapaxes(W[p], 1, 2) @ R0; tr = np.einsum('nji,nj->ni', W[p], X0 - X[p]); Xj = np.tile(X0, (n, 1))
        elif nome == 'mandibola': L = np.stack([Rf @ U.giro((1, 0, 0), .32 * k) for k in liscia((T - .1) / .35)])
        elif st:
            u = np.array(figlio['t'], float) if figlio else (t if re.search(r'\d$|\d_', nome) else V(0, -.22, 0)); lung = np.linalg.norm(u); u = unita(u); w = st[2]; n0 = st[1]; busto = antenato(N, x, D); reg = .10 if int((re.search(r'\d', nome) or [0])[0]) < 3 or 'stoffa' in nome else -.6; tau = .05 + .025 * int((re.search(r'\d', nome) or [0])[0]); vecchio = None
            for k in range(n):
                rig = W[p][k] @ Rf @ u; e = unita(w * rig + (1 - w) * V(0, -1, 0))
                if n0 is not None:
                    B = D[busto][k] @ D[busto][0].T
                    if isinstance(n0, str):      # il telo davanti sta sopra le cosce, quello dietro sotto
                        f = unita(sum(unita(X['tibia_' + l][k] - X['femore_' + l][k]) for l in 'sd')); lat = B @ V(1, 0, 0); q = unita(np.cross(f, lat)); q = q if q @ (B @ V(0, .3, 1)) > 0 else -q; q = q if n0 == 'davanti' else -(B @ V(0, 0, 1))
                    else: q = unita(B @ V(*n0))
                    s = e @ q; e = unita(e - q * (s - reg)) if s < reg else e
                e = e if vecchio is None else unita(vecchio + (e - vecchio) * (1 - math.exp(-h / tau))); m = liscia(T[k] / .22); e = unita(rig * (1 - m) + e * m); y = Xj[k][1] + e[1] * lung      # e non entra nella terra
                if y < .025: dy = np.clip((.025 - Xj[k][1]) / lung, -.98, .98); o = math.hypot(e[0], e[2]); r = math.sqrt(1 - dy * dy); e = V(e[0] / o * r, dy, e[2] / o * r) if o > .02 else unita(V(rig[0], dy, rig[2]))
                vecchio = e; L[k] = W[p][k].T @ minima(rig, e) @ W[p][k] @ Rf
        fuori[nome] = (L, tr); W[nome] = W[p] @ L; X[nome] = Xj
    return fuori, X
def posa_mani(c, D, X, pa):
    """Le dita non entrano nella terra: la mano vuota si alza sul polso, quella con l'arma gira attorno alla lama."""
    N = {x['nome']: x for x in c.d['nodi']}; fer = {(c.d['nodi'][x['nodo']]['nome'], x['via']): U.Rq(np.array(x['v'][0], float)) for x in c.d['clip']['fermo'] if x['via'] == 'rotation'}; n = len(D['mano_s'])
    for l in ('_s', '_d'):
        a, b = fer['dita' + l, 'rotation'], fer['falangi' + l, 'rotation']; g, f = np.array(N['dita' + l]['t'], float), np.array(N['falangi' + l]['t'], float); punti = np.stack([g, g + a @ f, g + a @ (f + b @ f)]); asse = c.L0['arma'][:, 1]; giri = np.zeros(n)
        for i in range(n):
            y = lambda t: (X['mano' + l][i] + punti @ (D['mano' + l][i] @ (U.giro(asse, t) if l == '_d' else np.eye(3)) @ (np.eye(3) if l == '_d' else U.giro((1, 0, 0), t))).T)[:, 1].min(); giri[i] = 0 if y(0) > .022 else min((t for t in np.arange(-150, 151, 3) * math.pi / 180), key=lambda t: max(0, .022 - y(t)) * 60 + abs(t - (giri[i - 1] if i else 0)) * .6 + abs(t) * .1)
        k = np.exp(-.5 * (np.arange(-4, 5) / 1.8) ** 2); giri = np.convolve(np.pad(giri, 4, 'edge'), k / k.sum(), 'valid'); giri[0] = 0; D['mano' + l] = np.stack([D['mano' + l][i] @ U.giro(asse if l == '_d' else (1, 0, 0), giri[i]) for i in range(n)])
def antenato(N, x, D):
    while x['nome'] not in D: x = N[x['padre']]
    return x['nome']
def rotola(c, T, D, X, k):
    """Il teschio: quando il corpo sbatte si stacca dal collo, fa un salto, rotola di lato fuori dalla sagoma e si ferma sulla tempia."""
    R, p = D['testa'], X['testa']; off = V(0, .095, .02) * k; C = p + np.einsum('nij,j->ni', R, off); r = .092 * k; h = T[1] - T[0]; i0 = next(i for i in range(4, len(T)) if C[i][1] < C[4:, 1].min() + .40); v = (C[i0] - C[i0 - 2]) / (2 * h) * V(1, 0, 1); busto = unita((X['testa'][i0] - X['bacino'][i0]) * V(1, 0, 1)); lato = np.cross(V(0, 1, 0), busto); lato = lato if lato @ v > 0 or abs(lato @ v) < .3 and lato[0] < 0 else -lato; d = unita(lato + .25 * busto); dura = T[-1] - T[i0] - .15; s0 = 5.6; vy = 2.1; y = C[i0][1]; fatto = 0.; R0 = R[i0].copy(); C = C.copy(); R = R.copy(); asse = np.cross(V(0, 1, 0), d)
    for i in range(i0 + 1, len(T)):
        t = T[i] - T[i0]; s = s0 * max(0., 1 - t / dura) ** 1.3 * min(1, .4 + t / .08); vy -= 9.8 * h; y += vy * h
        if y < r: y = r; vy = -vy * .22 if vy < -.8 else 0.
        C[i] = V(C[i - 1][0], 0, C[i - 1][2]) + d * s * h + V(0, y, 0); fatto += s * h / r * .9 * min(1, t / .08); R[i] = U.giro(asse, fatto) @ R0
    return R, C - np.einsum('nij,j->ni', R, off)
def morte(c, nome, chi):
    A = CHI[chi]; T, D, pos = M.muori(c, nome, 1., A['lama'], LIBERI.get(nome, ())); ossa, pa, D = ripulisci(c, D); T = T[::2] * A['lento']; D = {o: D[o][::2] for o in D}; pos = pos[::2]; J = c.J; X = {}
    for o in ossa: X[o] = pos.copy() if pa[o] is None else X[pa[o]] + np.einsum('nij,j->ni', D[pa[o]], J[o] - J[pa[o]])
    posa_mani(c, D, X, pa); f = lambda a: [round(float(x), 5) for x in np.asarray(a).ravel()]; tr = {'bacino': dict(pos=f(pos))}
    if A['teschio']: D['testa'], p = rotola(c, T, D, X, c.k); tr['testa'] = dict(pos=f(np.einsum('nji,nj->ni', D['collo'], p - X['collo']))); X['testa'] = p; print(f'      il teschio rotola di {np.linalg.norm(p[-1] - p[int(.6 * len(p))]):.2f} m')
    for o in ossa: tr.setdefault(o, {})['q'] = f(U.quat(D[o] if pa[o] is None else np.swapaxes(D[pa[o]], 1, 2) @ D[o]))
    altre, Y = pende(c, T, D, pos, pa, A, nome)
    for o, (L, t) in altre.items(): tr[o] = dict(q=f(U.quat(L)), **({'pos': f(t)} if t is not None else {}))
    basso = min((float(Y[o][:, 1].min()), o) for o in Y if o != 'zolle'); off = np.array(next(x['t'] for x in c.d['nodi'] if x['nome'] == 'arma')); im = X['mano_d'][-1] + D['mano_d'][-1] @ off; pu = im + D['mano_d'][-1] @ c.L0['arma'][:, 1] * A['lama']; print(f'      alla fine: impugnatura a {im[1]:.2f} m, punta a {pu[1]:.2f} m'); print(f'      stoffe e resto: {len(altre)} ossa, punto piu\' basso {basso}'); return dict(t=f(T), tracce=tr)
if __name__ == '__main__':
    cart, souls = sys.argv[1:3]; S = json.load(open(souls))
    for chi, A in CHI.items():
        P.LARGO, P.VELOCE = A['largo'], A['svelto']; c = prepara(U.leggi(f'{cart}/{chi}.json')); print(chi, 'k', round(c.k, 3)); R = {}
        for m, clip in (('lato_s', 'Walk_L'), ('lato_d', 'Walk_R')): t, D, pos, v = P.passo(c, S, clip, A, A['arma']); ossa, pa, D = ripulisci(c, D); R[m] = dict(scrivi(ossa, pa, t, D, pos), v=round(v, 2))
        json.dump(dict(ossa=ossa, mosse=R), open(f'{cart}/{chi}_lato.json', 'w')); json.dump({n: morte(c, m, chi) for n, m in A['morti'].items()}, open(f'{cart}/{chi}_morti.json', 'w'))
