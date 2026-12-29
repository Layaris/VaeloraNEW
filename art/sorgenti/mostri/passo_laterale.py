"""Il passo di lato del duellante per predoni, bruti e gobbo: chi aspetta il suo turno gira attorno all'eroe col petto verso di lui e l'arma pronta, e i piedi si incrociano.
Le gambe vengono da un animatore (gres, SoulsLike Animations, CC0: 'Walk_L' e 'Walk_R', letti con ../personaggi/guerriero/estrai_blend.py); guardia, busto, arma e appoggi sono nostri.
Uso: python3 passo_laterale.py <souls.json> <cartella con nome.json di leggi_mosse.mjs> predone bruto […]   poi: node passo_laterale.mjs <cartella> predone bruto […]"""
import sys, json
import numpy as np
import mosse_umane as U
V = U.V; LARGO = .84; VELOCE = 2.6      # quanto della falcata larga dell'animatore;  metri al secondo a cui girano nel gioco: a questa velocita' la falcata va al suo ritmo
def falcata(d, nome):
    """Dal movimento dell'animatore: per ogni piede dove sta la punta rispetto al bacino, tallone e giro; la strada dei piedi a terra girata tutta di lato."""
    c = d['clip'][nome]['ossa']; n = d['clip'][nome]['n'] - 1; A = {b: np.array(v)[:n] for b, v in c.items() if v}; t = [A['ball_' + l][:, 1] < .07 for l in 'lr']; v = np.mean([np.median((np.roll(A['ball_' + l][:, :3], -1, 0) - A['ball_' + l][:, :3])[m & np.roll(m, -1)], 0) for l, m in zip('lr', t)], 0) * 60
    g = np.arctan2(v[2], v[0]); g = g - np.pi if g > np.pi / 2 else g + np.pi if g < -np.pi / 2 else g; R = U.giro((0, 1, 0), g); rip = d['riposo']; F = {}
    for l, m in zip('lr', t):
        p = (A['ball_' + l][:, :3] - A['pelvis'][:, :3] * V(1, 0, 1)) @ R.T; w = A['ball_' + l][:, :3] - A['foot_' + l][:, :3]; w0 = np.array(rip['ball_' + l]['t']) - np.array(rip['foot_' + l]['t']); el = lambda a: np.degrees(np.arctan2(a[..., 1], np.hypot(a[..., 0], a[..., 2])))
        F[l] = dict(p=p, terra=m, tallone=np.clip(el(w0) - el(w), 0, 42), alto=np.clip(p[:, 1] - .05, 0, None))
    return F, n, A['pelvis'][:, 1] / rip['pelvis']['t'][1], float(np.hypot(v[0], v[2])), rip['pelvis']['t'][1]
def passo(c, d, nome, tiene, arma):
    F, n, alto, v, h0 = falcata(d, nome); sc = c.J['bacino'][1] / h0; v *= LARGO; N = max(20, int(round(n * v * sc / VELOCE))); verso = 1 if nome.endswith('L') else -1; T = N / 60; vel = v * sc * (n / 60) / T; q0 = c.base(); K = {}
    for l, z in (('l', 's'), ('r', 'd')):
        f = F[l]; m = f['terra']; k0 = next(i for i in range(n) if m[i] and not m[i - 1]); giu = next(i for i in range(1, n + 1) if not m[(k0 + i) % n]); p = np.roll(f['p'], -k0, 0) * sc * V(LARGO, 1, LARGO); i = np.arange(n); x = p[:, 0].copy(); passo_ = -verso * vel * T / n
        s = i[:giu]; x[:giu] = np.mean(x[:giu]) + (s - s.mean()) * passo_      # a terra il piede scorre alla velocita' del corpo, preciso
        o = p[:, 0].copy(); a, b = x[giu - 1] - o[giu - 1], x[0] - o[0]; r = np.arange(1, n - giu + 1) / (n - giu + 1); r = r * r * (3 - 2 * r); x[giu:] = o[giu:] + a + (b - a) * r
        zf = p[:, 2].copy(); zf[:giu] = np.mean(zf[:giu]) * .6; o = p[:, 2]; a, b = zf[giu - 1] - o[giu - 1], zf[0] - o[0]; zf[giu:] = (o[giu:] + a + (b - a) * r) * .8 + .2 * zf[0]; y = np.roll(f['alto'], -k0) * sc * .62; y[:giu] = 0; ta = np.roll(f['tallone'], -k0); ta[:giu] *= .25 * np.clip((s - giu * .55) / (giu * .45), 0, 1) + .0
        g0 = c.P['punta_' + z]; Q = np.stack([(x - g0[0]) / c.k, y / c.k, (zf + c.P['bacino'][2] + (.10 if z == 's' else -.06) * c.k - g0[2]) / c.k, np.zeros(n) + verso * (6 if (z == 's') == (verso > 0) else -4), ta], 1); K['p' + z] = np.roll(Q, k0, 0)
    i = np.arange(n) / n * 2 * np.pi; fase = i[int(np.argmin(np.abs(F['l']['p'][:, 0] - F['r']['p'][:, 0])))]; giri = 3; tappe = []; y = (alto - alto.mean()) * h0 * sc * .55
    for j in range(giri * n + 1):
        a = j % n
        w = i[a] - fase; tappe.append((j / n * T, dict(ps=tuple(K['ps'][a]), pd=tuple(K['pd'][a]), b=(0., float(y[a]) - .035, .01), r=(7 * np.cos(w) * verso, 3. + 1. * np.cos(2 * w), -2.5 * verso + 1.5 * np.cos(w)), t=(-6 * np.cos(w - .3) * verso, 1.5, 1.2 * verso), h=(0., -1., 0.), d=(q0['d'][0] + 2.5 * np.cos(w - .6), q0['d'][1] + 3 + 2.5 * np.cos(2 * w - .8), q0['d'][2]), l=(q0['l'][0] + 2 * np.cos(w - .8), q0['l'][1] + 2.5 * np.cos(2 * w - 1.1)))))
    TT, D, pos, nota = U.cuoci(c, tappe, giri * T, arma); a, b = N, 2 * N; D = {o: x[a:b + 1].copy() for o, x in D.items()}; pos = pos[a:b + 1].copy(); salto = max(np.abs(D[o][0] - D[o][-1]).max() for o in D)
    for o in D: D[o][-1] = D[o][0]
    pos[-1] = pos[0]; t = np.arange(N + 1) / 60; terra = {z: np.interp(np.arange(N) / N, np.arange(n + 1) / n, np.append(F[l]['terra'], F[l]['terra'][0]).astype(float)) > .99 for l, z in (('l', 's'), ('r', 'd'))}; P = {'bacino': pos}; scivola = 0.; basso = 9.
    for o in c.ossa:
        if c.pa[o]: P[o] = P[c.pa[o]] + np.einsum('nij,j->ni', D[c.pa[o]], c.J[o] - c.J[c.pa[o]])
    for z in 'sd':
        e = P['punta_' + z][:N, 0] + verso * vel * t[:N]; m = terra[z]; k0 = next(i for i in range(N) if m[i] and not m[i - 1]); e = np.array([e[(k0 + i) % N] + (verso * vel * T if k0 + i >= N else 0) for i in range(int(m.sum()))]); scivola = max(scivola, np.ptp(e[1:-1])); basso = min(basso, P['punta_' + z][:, 1].min() - c.J['punta_' + z][1])
    print(f'    {nome}: {T:.2f} s, {vel:.2f} m/s, in appoggio scivola {scivola * 1000:.0f} mm, punta piu\' bassa {basso * 1000:.0f} mm, giuntura {salto:.4f}, gambe {nota["gambe"]}'); return t, D, pos, vel
if __name__ == '__main__':
    from mosse_umane_tappe import ARMI
    d = json.load(open(sys.argv[1])); cart = sys.argv[2]
    for nome in sys.argv[3:]:
        c = U.Corpo(U.leggi(f'{cart}/{nome}.json')); A = ARMI[nome]; U.base(c, **A.get('presa', {})); R = {}; print(nome)
        for m, clip in (('lato_s', 'Walk_L'), ('lato_d', 'Walk_R')): t, D, pos, v = passo(c, d, clip, A, A['arma']); R[m] = dict(U.scrivi(c, t, D, pos), v=round(v, 2))
        json.dump(dict(ossa=c.ossa, mosse=R), open(f'{cart}/{nome}_lato.json', 'w'))
