"""NON PIU IN USO dal 29/12: le morti dei mostri le calcola il gioco (apps/client/src/gioco/crollo.ts). Se si rilancia questo, poi si passa senza_morti.mjs.
Altri due modi di morire per i corpi umani (predoni, bruti, gobbo, predona), disegnati per loro: tutti finivano nella stessa posa, sulla schiena.
 morte2: le gambe cedono, resta un attimo in ginocchio con le braccia che pendono, poi cade in avanti a faccia in giu', la testa girata di lato.
 morte3: si piega sul ventre, si gira su se stesso, scende su un ginocchio e crolla sul fianco, rannicchiato.
Le tappe dicono solo come sono piegate le ossa. Il resto lo fa il terreno: il corpo appoggia sempre su qualcosa, e quello che appoggia non scivola; mani, gomiti, ginocchia e lama non lo attraversano e alla fine ci si posano.
Uso: python3 morti_umane.py <cartella con nome.json di leggi_mosse.mjs> predone bruto […]   poi: node passo_laterale.mjs <cartella> --mosse=morti --da=morte predone […] e snello.mjs"""
import sys, json, math
import numpy as np
from scipy.interpolate import PchipInterpolator
import mosse_umane as U
V, eul, unita, minima = U.V, U.eul, U.unita, U.minima
# r = bacino (giro, chinato avanti, inclinato); lo do to = schiena; co te = collo e testa; fs fd ts td ps pd = anche, ginocchia, caviglie (x: ginocchio + si piega, anca - alza la coscia); bs bd = braccio: verso di spalla-gomito e gomito-mano, visti dal petto (sinistra, su, avanti)
DRITTE = dict(fs=(0, 0, 0), fd=(0, 0, 0))
MORTI = {
 'morte2': (1.5, [
  (.13, 0, dict(r=(4, -6, 0), lo=(0, -4, 0), do=(0, -5, 0), to=(4, -8, 0), co=(0, 4, 0), te=(0, 6, 0), fs=(4, -22, 4), ts=(0, 34, 0), ps=(0, -14, 0), fd=(-4, -8, -5), td=(0, 30, 0), pd=(0, -20, 0), bs=((.45, -.75, .1), (.55, -.35, .6)), bd=((-.6, -.6, .1), (-.4, -.3, .8)))),
  (.42, 1, dict(r=(2, 6, 2), lo=(0, 6, 0), do=(0, 8, 0), to=(0, 8, 0), co=(0, 12, 0), te=(0, 14, 4), fs=(5, -34, 4), ts=(0, 120, 0), ps=(0, 48, 0), fd=(-5, -26, -5), td=(0, 116, 0), pd=(0, 46, 0), bs=((.35, -.92, .12), (.22, -.90, .35)), bd=((-.42, -.88, .05), (-.25, -.88, .36)))),
  (.56, 0, dict(r=(5, 3, 3), lo=(0, 8, 2), do=(0, 10, 2), to=(3, 12, 2), co=(0, 16, 0), te=(0, 20, 6), fs=(5, -38, 4), ts=(0, 128, 0), ps=(0, 52, 0), fd=(-5, -30, -5), td=(0, 122, 0), pd=(0, 52, 0), bs=((.25, -.96, .02), (.16, -.96, .22)), bd=((-.28, -.95, -.04), (-.18, -.96, .22)))),
  (.93, 1, dict(r=(12, 84, 4), lo=(0, 3, 0), do=(0, 0, 0), to=(4, -3, 3), co=(8, -10, 0), te=(24, -14, 0), fs=(6, 0, 8), ts=(0, 26, 0), ps=(0, 50, 0), fd=(-16, -16, -20), td=(0, 46, 0), pd=(0, 48, 0), bs=((.80, .45, .30), (.05, .90, .40)), bd=((-.70, -.65, .25), (-.45, -.80, .35)))),
  (1.03, 0, dict(r=(12, 83, 3), lo=(0, 0, 0), do=(0, -4, 0), to=(4, -6, 2), co=(12, -12, 0), te=(42, -12, 0), fs=(6, 0, 8), ts=(0, 30, 0), ps=(0, 52, 0), fd=(-18, -20, -24), td=(0, 54, 0), pd=(0, 50, 0), bs=((.84, .48, .20), (.0, .96, .15)), bd=((-.72, -.68, .12), (-.35, -.90, .15)))),
  (1.23, 0, dict(r=(13, 87, 2), lo=(0, 1, 0), do=(0, 1, 0), to=(4, 0, 2), co=(16, -5, 0), te=(58, -4, 0), fs=(6, 2, 8), ts=(0, 8, 0), ps=(0, 58, 0), fd=(-20, -24, -28), td=(0, 58, 0), pd=(0, 54, 0), bs=((.86, .50, .05), (.04, .99, .0)), bd=((-.74, -.67, .0), (-.30, -.95, .05))))]),
 # al posto della prima, per chi gia' nella morte vecchia finisce a faccia in giu' (predone_b, bruto_b, predona): in ginocchio, poi si rovescia all'indietro, una gamba piegata sotto
 'morte2s': (1.55, [
  (.13, 0, dict(r=(-4, 8, 0), lo=(0, 6, 0), do=(0, 8, 0), to=(-4, 8, 0), co=(0, 6, 0), te=(0, 8, 0), fs=(4, -30, 4), ts=(0, 40, 0), ps=(0, -14, 0), fd=(-4, -20, -5), td=(0, 38, 0), pd=(0, -18, 0), bs=((.45, -.80, .3), (.0, -.35, .8)), bd=((-.5, -.75, .3), (-.1, -.3, .85)))),
  (.44, 1, dict(r=(-6, 2, -2), lo=(0, 6, 0), do=(0, 8, 0), to=(0, 8, 0), co=(0, 10, 0), te=(0, 12, -4), fs=(6, -36, 5), ts=(0, 124, 0), ps=(0, 48, 0), fd=(-6, -30, -6), td=(0, 120, 0), pd=(0, 46, 0), bs=((.35, -.90, .16), (.20, -.88, .40)), bd=((-.40, -.88, .10), (-.22, -.88, .40)))),
  (.62, 0, dict(r=(-9, -8, -3), lo=(0, 0, 0), do=(0, -2, 0), to=(-3, -2, 0), co=(0, -6, 0), te=(0, -12, -6), fs=(8, -34, 6), ts=(0, 132, 0), ps=(0, 50, 0), fd=(-14, -30, -14), td=(0, 126, 0), pd=(0, 50, 0), bs=((.40, -.90, .0), (.28, -.92, .20)), bd=((-.45, -.88, .0), (-.30, -.92, .20)))),
  (1.0, 1, dict(r=(-16, -82, -4), lo=(0, 4, 0), do=(0, 2, 0), to=(-4, 2, -2), co=(0, 12, 0), te=(-10, 12, 0), fs=(24, -44, 26), ts=(0, 104, 0), ps=(0, 40, 0), fd=(-34, -38, -36), td=(0, 96, 0), pd=(0, 30, 0), bs=((.86, .20, .30), (.62, .60, .40)), bd=((-.84, -.40, .30), (-.86, -.10, .42)))),
  (1.10, 0, dict(r=(-16, -80, -4), lo=(0, 6, 0), do=(0, 5, 0), to=(-4, 5, -2), co=(0, 14, 0), te=(-20, 8, 0), fs=(28, -46, 32), ts=(0, 104, 0), ps=(0, 40, 0), fd=(-34, -34, -36), td=(0, 88, 0), pd=(0, 32, 0), bs=((.88, .26, .12), (.58, .74, .16)), bd=((-.86, -.42, .14), (-.92, -.20, .20)))),
  (1.32, 0, dict(r=(-17, -86, -5), lo=(0, 1, 0), do=(0, 0, 0), to=(-4, -1, -2), co=(-8, -9, 0), te=(-38, -13, 0), fs=(34, -44, 40), ts=(0, 100, 0), ps=(0, 42, 0), fd=(-30, -24, -30), td=(0, 66, 0), pd=(0, 36, 0), bs=((.90, .30, -.08), (.52, .84, -.05)), bd=((-.86, -.46, -.06), (-.95, -.28, -.05))))]),
 'morte3': (1.65, [
  (.14, 0, dict(r=(6, 14, 2), lo=(0, 12, 0), do=(2, 14, 0), to=(4, 14, 0), co=(0, 8, 0), te=(0, 4, 0), fs=(4, -36, 4), ts=(0, 42, 0), ps=(0, -12, 0), fd=(-4, -28, -4), td=(0, 40, 0), pd=(0, -14, 0), bs=((.55, -.72, .30), (-.65, -.25, .70)), bd=((-.55, -.78, .20), (.60, -.30, .70)))),
  (.40, 0, dict(r=(26, 16, -3), lo=(3, 13, -2), do=(4, 14, -2), to=(6, 12, -2), co=(4, 12, 0), te=(4, 14, -4), fs=(4, -66, 5), ts=(0, 92, 0), ps=(0, -22, 0), fd=(-4, -28, -5), td=(0, 88, 0), pd=(0, 6, 0), bs=((.50, -.80, .30), (-.70, -.10, .70)), bd=((-.45, -.86, .20), (.62, -.20, .74)))),
  (.66, 1, dict(r=(44, 10, -12), lo=(3, 14, -5), do=(4, 14, -4), to=(6, 12, -4), co=(4, 12, 0), te=(4, 16, -8), fs=(6, -52, 6), ts=(0, 132, 0), ps=(0, 46, 0), fd=(-5, -44, -6), td=(0, 128, 0), pd=(0, 40, 0), bs=((.50, -.70, .48), (-.40, -.20, .88)), bd=((-.40, -.88, .22), (.66, -.12, .74)))),
  (1.04, 1, dict(r=(56, 8, -69), lo=(7, 12, 4), do=(8, 12, 4), to=(8, 10, 2.4), co=(0, 8, -16), te=(6, 8, -16), fs=(4, -44, 0), ts=(0, 74, 0), ps=(0, 36, 0), fd=(-4, -62, 4), td=(0, 92, 0), pd=(0, 30, 0), bs=((.35, .42, .84), (.05, .35, .94)), bd=((-.10, -.62, .78), (.62, .10, .78)))),
  (1.14, 0, dict(r=(57, 8, -65), lo=(8, 11, 4), do=(8, 11, 4), to=(9, 8, 3), co=(0, 6, -9), te=(8, 6, -5), fs=(4, -48, 0), ts=(0, 80, 0), ps=(0, 38, 0), fd=(-4, -68, 6), td=(0, 98, 0), pd=(0, 32, 0), bs=((.30, .50, .82), (.0, .50, .86)), bd=((-.05, -.55, .84), (.66, .05, .76)))),
  (1.38, 0, dict(r=(58, 10, -70), lo=(9, 14, 4), do=(9, 14, 4), to=(9, 12, 2.4), co=(4, 12, -17), te=(9, 12, -17), fs=(4, -52, 0), ts=(0, 86, 0), ps=(0, 40, 0), fd=(-6, -80, 6), td=(0, 104, 0), pd=(0, 36, 0), bs=((.22, .55, .80), (-.10, .62, .78)), bd=((.10, -.45, .88), (.70, .10, .70))))])}
RAGGI = dict(bacino=(.115, .135), torace=(.0, .0), testa=(.095, .085), omero=(.075, .075), tibia=(.055, .055), piede=(.062, .040), punta=(.012, .012))      # spessore davanti-dietro e di lato, per una persona alta 1,75
RIT = dict(testa=.045, collo=.025, omero_s=.03, omero_d=.045, avambraccio_s=.05, avambraccio_d=.065, mano_s=.07, mano_d=.08, piede_s=.03, piede_d=.04, punta_s=.04, punta_d=.05, torace=.012, dorso=.008)
def braccio(c, l, u, f):
    """Dal verso di omero e avambraccio (nel petto) ai due giri: il gomito si piega solo sul suo cardine."""
    J = c.J; u0, f0 = unita(J['avambraccio' + l] - J['omero' + l]), unita(J['mano' + l] - J['avambraccio' + l]); u, f = unita(V(*u)), unita(V(*f)); T = lambda a, b: np.stack([a, unita(np.cross(a, b)), np.cross(a, unita(np.cross(a, b)))], 1); R = T(u, f) @ T(u0, f0).T; g = math.acos(np.clip(u @ f, -1, 1)) - math.acos(np.clip(u0 @ f0, -1, 1)); h = unita(np.cross(u0, f0)); return R, U.giro(h, g)
def tappa(c, q):
    L = {o: np.eye(3) for o in c.ossa}; L['bacino'] = eul(q['r'])
    for o, v in (('lombi', 'lo'), ('dorso', 'do'), ('torace', 'to'), ('collo', 'co'), ('testa', 'te'), ('femore_s', 'fs'), ('femore_d', 'fd'), ('tibia_s', 'ts'), ('tibia_d', 'td'), ('piede_s', 'ps'), ('piede_d', 'pd')): L[o] = eul(q[v])
    for l in ('_s', '_d'):
        a, b = braccio(c, l, *q['b' + l[1]]); L['omero' + l], L['avambraccio' + l] = a, b; L['mano' + l] = eul((0, 12, 0))
    for o in ('arma', 'arco', 'corda'):
        if o in L: L[o] = c.L0[o]
    return L
def stendi(D, X, a, b, giu, w, pavimento):
    """L'osso che va da a a b ruota finche' b sta sul terreno (w=1) o almeno non sotto."""
    d = X[b] - X[a]; n = np.linalg.norm(d); y = X[b][1]; meta = max(y, pavimento) * (1 - w) + pavimento * w; dy = np.clip(meta - X[a][1], -n * .999, n * .999); o = math.hypot(d[0], d[2]); r = math.sqrt(n * n - dy * dy); e = V(d[0] / o * r, dy, d[2] / o * r) if o > 1e-5 else V(0, dy, r); return minima(d, e)
def muori(c, nome, grosso=1., lama=1., liberi=()):
    dura, tappe = MORTI[nome]; dura += .08; tappe = [(t + (.03 if i == 0 else .08), g, q) for i, (t, g, q) in enumerate(tappe)]; k = c.k; ch = [(0., c.L0)] + [(t * (1 + .5 * (k - 1)), cade, tappa(c, q)) for t, cade, q in tappe]; dura *= 1 + .5 * (k - 1); tt = [0.]; Q = {o: [U.quat(c.L0[o])[0]] for o in c.ossa}
    for t, cade, L in ch[1:]:      # chi cade accelera: tappe in mezzo sempre piu' distanti
        t0 = tt[-1]
        for u in ((.25, .5, .75, 1.) if cade else (1.,)):
            g = u ** 1.8 if cade else u; tt.append(t0 + (t - t0) * u)
            for o in c.ossa:
                a = Q[o][-1] if u == (.25 if cade else 1.) else P0[o]; b = U.quat(L[o])[0]; b = -b if a @ b < 0 else b; P0 = P0 if u != (.25 if cade else 1.) else (P0 if o != c.ossa[0] else {}); P0[o] = a
                w = math.acos(np.clip(a @ b, -1, 1)); q = b if w < 1e-4 else (math.sin((1 - g) * w) * a + math.sin(g * w) * b) / math.sin(w); q = -q if q @ Q[o][-1] < 0 else q; Q[o].append(q)
    n = int(round(dura * U.FPS)); T = np.arange(n + 1) / U.FPS; te = np.array(tt + [dura + 1]); L = {}; u = np.clip(T / tt[1], 0, 1); Tm = np.where(u < 1, tt[1] * u * u * (2 - u), T)      # parte da ferma, senza strappo
    for o in c.ossa: q = np.array(Q[o] + [Q[o][-1]]); q = PchipInterpolator(te, q)(np.clip(Tm - RIT.get(o, 0) * np.clip(T / .2, 0, 1), 0, None)); L[o] = U.Rq(q / np.linalg.norm(q, axis=1, keepdims=True))
    J, pa = c.J, c.pa; D = {o: np.zeros((n + 1, 3, 3)) for o in c.ossa}; pos = np.zeros((n + 1, 3)); tocca = [o for o in c.ossa if o.split('_')[0] in RAGGI and o != 'torace']; ultimo = ch[-3][0]; prec = None; xz = c.P['bacino'] * V(1, 0, 1); ys = []; X_ = []; verso = {}
    r = lambda o, d: k * grosso ** (o == 'bacino') * np.hypot(RAGGI[o.split('_')[0]][0] * abs(d[1, 2]), RAGGI[o.split('_')[0]][1] * math.hypot(d[1, 0], d[1, 1] if o in ('testa',) else 0) if o in ('bacino', 'testa') else RAGGI[o.split('_')[0]][1] * math.sqrt(max(0, 1 - d[1, 2] ** 2)))
    for i in range(n + 1):
        X = {}
        for o in c.ossa: D[o][i] = L[o][i] if pa[o] is None else D[pa[o]][i] @ L[o][i]; X[o] = V(0, 0, 0) if pa[o] is None else X[pa[o]] + D[pa[o]][i] @ (J[o] - J[pa[o]])
        X_.append(X)
    a0 = c.P['bacino'][1]; b0 = max(r(o, D[o][0]) - X_[0][o][1] for o in tocca); sc = a0 - b0      # in guardia: esattamente com'e'
    # chi e' sul fianco o sulla schiena pesa su anca, spalla e testa: le gambe non reggono piu' niente, si posano
    molla = np.clip((T - ch[3][0]) / (ch[4][0] - ch[3][0]) * 1.15, 0, 1) * (nome not in ('morte2', 'trono')); lascia = lambda o, i: .6 * k * molla[i] ** 1.5 * (o.split('_')[0] in ('tibia', 'piede', 'punta'))
    for i, X in enumerate(X_): ys.append(max(r(o, D[o][i]) - X[o][1] - lascia(o, i) for o in tocca) + sc * max(0, 1 - T[i] / .25))
    ys = np.array(ys); g = np.exp(-.5 * (np.arange(-4, 5) / 1.6) ** 2); g /= g.sum(); lis = np.convolve(np.pad(ys, 4, mode='edge'), g, 'valid'); lis[0] = ys[0]; ys = np.maximum(lis, ys - .004 * k)
    for i, X in enumerate(X_):
        t = T[i]; w = np.clip((t - ultimo) / .22, 0, 1); w = w * w * (3 - 2 * w); p = {o: X[o] + V(0, ys[i], 0) for o in c.ossa}; con = {o: math.exp(-max(0, p[o][1] - r(o, D[o][i]) + lascia(o, i)) / (.010 * k)) for o in tocca}
        if prec is not None: s = sum(con.values()); v = sum(con[o] * (p[o] - prec[o]) for o in tocca) / s; xz = xz - v * V(1, 0, 1)
        prec = {o: p[o].copy() for o in p}; pos[i] = xz + V(0, ys[i], 0); q = {o: p[o] + xz for o in p}
        def gira(o, R):
            fuori = [o]
            for z in c.ossa:
                if pa[z] in fuori: fuori.append(z)
            for z in fuori:
                if z != o: q[z] = q[o] + R @ (q[z] - q[o])
                D[z][i] = R @ D[z][i]
        for l in ('_s', '_d'):
            sotto = p['omero' + l][1] < .20 * k; su = .055 * k if sotto or nome == 'morte2' else .10 * k
            for a, b, y in (('omero', 'avambraccio', su), ('avambraccio', 'mano', .035 * k), ('femore', 'tibia', .058 * k), ('tibia', 'piede', .058 * k), ('piede', 'punta', .012 * k)):
                gira(a + l, stendi(D, q, a + l, b + l, None, w * (.0 if a == 'piede' or a + l in liberi else 1.), y))
                if a in ('avambraccio', 'tibia'):      # passando sotto il corpo cambierebbe verso di colpo: gira al massimo di tanto per fotogramma
                    d = unita(q[b + l] - q[a + l]); v = verso.get(a + l, d); g = math.acos(np.clip(d @ v, -1, 1))
                    if g > .19: gira(a + l, minima(d, U.giro(np.cross(v, d), .19) @ v))
                    verso[a + l] = unita(q[b + l] - q[a + l])
        for l, o in (('_d', 'arma'), ('_s', 'arco')):
            if o in c.ossa: gira('mano' + l, stendi(D, q, 'mano' + l, o, None, w, .028 * k))
        for m, o, lung in (('mano_d', 'arma', lama), ('mano_s', 'arco', .7)):
            if o not in c.ossa: continue
            d = D[o][i] @ (c.G[o].T @ c.G[o][:, 1]); H = q[o]; lo = -(H[1] - .03 * k) / (lung * k); wa = np.clip((t - ultimo + .14) / .16, 0, 1); wa = wa * wa * (3 - 2 * wa); y = max(d[1], lo) * (1 - wa) + lo * wa; oo = math.hypot(d[0], d[2]); s = math.sqrt(max(0, 1 - y * y)); R = minima(d, V(d[0] / oo * s, y, d[2] / oo * s)); gira(o, R)
            if wa > 0:      # e si posa di piatto
                d = D[o][i][:, 1]; x = D[o][i][:, 0]; z = unita(V(0, 1, 0) - d * d[1]); a = math.atan2(np.cross(x, z) @ d, x @ z); a = min((a, a + math.pi, a - math.pi), key=abs); gira(o, U.giro(d, a * wa))
    fine = q; F = {o: D[o] for o in c.ossa}; print(f"    {nome}: {T[-1]:.2f} s, bacino a {pos[-1][1]:.2f} m, spostato di {np.hypot(*(pos[-1] - pos[0])[[0, 2]]):.2f} m, punto piu' basso alla fine {min(fine[o][1] for o in fine):.3f} ({min(fine, key=lambda o: fine[o][1])})"); return T, F, pos
if __name__ == '__main__':
    from mosse_umane_tappe import ARMI
    cart = sys.argv[1]
    for nome in sys.argv[2:]:
        c = U.Corpo(U.leggi(f'{cart}/{nome}.json')); print(nome); R = {m[:6]: U.scrivi(c, *muori(c, m, 1.25 if nome.startswith('bruto') else 1.)) for m in ('morte2s' if nome in ('predone_b', 'bruto_b', 'predona') else 'morte2', 'morte3')}; json.dump(dict(ossa=c.ossa, mosse=R), open(f'{cart}/{nome}_morti.json', 'w'))
