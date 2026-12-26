"""Le mosse del Re Sepolto. E' pesante, lento e ancora sicuro di essere re: non zoppica e non traballa come gli Ossuti, ma la spada-lapide gli pesa e la trascina.
Stesse voci di `posa` (scheletro.py) piu' tre, tradotte da `mani`: terra = la punta della lama tocca il suolo, due = la mano sinistra sta sull'elsa, pianta = la lama e' piantata nel terreno (puo' entrarci).
Tempi utili: attacca1 e attacca3 colpiscono a 0,60 di 1,30 s; attacca2, il colpo a terra con cerchio, a 1,15 di 1,55 s; ululato chiama i servi a 0,70 di 1,40 s."""
import numpy as np
from forma import V, unita, gradino
from moto_ossa import fluide_ritardo, mondo, pesi, passi, onda
VP, TP, VC, TC = .90, 1.45, 2.90, .80
EXTRA = dict(velocitaPasso=VP, velocitaCorsa=VC, colpo=dict(attacca1=.60, attacca2=1.15, attacca3=.60))
LUNGA, MEZZA, SOTTO = 1.434, .100, .165      # dal pugno alla punta della lama, mezza larghezza, dove si appoggia la seconda mano sull'elsa
def cuoci(S):
    PU = S.PUGNO; uno = lambda q: mondo(S, [(0, q)])[0][1]; ML = lambda q, base: {k: v for k, v in uno({**base, **q}).items() if k[0] in 'ML'}
    def lama(P, W): m = P['mano_d'] + W['mano_d'] @ (S.PALMO * S.SP - S.RIP['mano_d']); R = W['mano_d'] @ S.PRESA; return m, R @ V(0, 0, 1), R @ V(0, 1, 0)
    def mani(f):   # prima la lama contro il terreno, poi la mano sinistra sull'elsa
        def g(t):
            sf = S.SFORO[0]; q = dict(f(t)); te, du, pi = [float(np.clip(q.get(k, 0.), 0, 1)) for k in ('terra', 'due', 'pianta')]
            for _ in range(5):
                P, W = S.posa(dict(q)); m, a, la = lama(P, W); basso = m[1] + a[1] * LUNGA - abs(la[1]) * MEZZA; di = (.006 - basso) * te if basso > .006 else (.006 - basso) * (1 - pi)
                if abs(di) < .001: break
                k = np.clip(a[1] + di / LUNGA, -.985, .985); o = unita(a * V(1, 0, 1) + V(-1e-6, 0, -1e-6)); a2 = o * np.sqrt(1 - k * k) + V(0, k, 0); q['Ld'] = tuple(W['torace'].T @ a2)
            if du > .001:
                M0, L0 = np.array(q['Ms'], float), unita(np.array(q['Ls'], float)); P, W = S.posa(dict(q)); m, a, _ = lama(P, W); To = W['torace']; q['Ls'] = tuple(To.T @ a)
                P, W = S.posa(q); lon = np.linalg.norm(m - a * SOTTO - W['mano_s'] @ (S.PALMO - S.RIP['mano_s']) - P['omero_s']); du *= 1 - gradino(.65, .73, lon)      # se il braccio non ci arriva, la mano lascia l'elsa
                me = (9., q['Ms'])
                for i in range(40):   # a passi smorzati: il palmo gira col polso e correndo troppo non si fermerebbe
                    P, W = S.posa(dict(q)); di = m - a * SOTTO - P['mano_s'] - W['mano_s'] @ (S.PALMO - S.RIP['mano_s']); e = np.linalg.norm(di); me = min(me, (e, tuple(q['Ms'])), key=lambda x: x[0])
                    if e < .002: break
                    q['Ms'] = tuple(np.array(q['Ms'], float) + To.T @ di * (.9 if i < 5 else .35))
                q['Ms'] = me[1]; vuoto = lambda M: (lambda P, W: m - a * SOTTO - P['mano_s'] - W['mano_s'] @ (S.PALMO - S.RIP['mano_s']))(*S.posa({**q, 'Ms': tuple(M)})); M = np.array(me[1], float); v = vuoto(M); fr = 1e-3
                for _ in range(14):   # se cosi' non basta (nella frustata il polso si ribalta) si cerca la mano con le pendenze
                    if np.linalg.norm(v) < .002: break
                    J = np.stack([(vuoto(M + d) - v) / .002 for d in np.eye(3) * .002], 1); d = np.linalg.solve(J.T @ J + fr * np.eye(3), -J.T @ v); d *= min(1, .06 / (np.linalg.norm(d) + 1e-9)); v2 = vuoto(M + d)
                    if np.linalg.norm(v2) < np.linalg.norm(v): M, v, fr = M + d, v2, fr * .3
                    else: fr *= 8
                q['Ms'] = tuple(M)
                q['Ms'] = tuple(M0 + (np.array(q['Ms']) - M0) * du); q['due'] = du; q['Ls'] = tuple(L0 + (unita(np.array(q['Ls'])) - L0) * du); q['Ds'] = float(q.get('Ds', 0.)) + (PU - float(q.get('Ds', 0.))) * du
            S.SFORO[0] = sf; S.posa(dict(q)); return q
        return g
    # la guardia: dritto, le spalle larghe, la testa un poco china a guardarti dall'alto; la lama dietro di se', con la punta a terra
    G = uno(dict(pos=(.012, -.045, 0), rot=(4, -14, -1), lombi=(6, -2, 1), torace=(9, 3, 3), collo=(9, 8, -1), testa=(-23, 9, 3), bd=(-.52, -.84, .02, .590), ld=(-.72, -.55, -.40), bs=(.30, -.94, .16, .585), ls=(.1, .1, 1), Ps=(.055, 0, .13, 0, 10), Pd=(-.065, 0, -.15, 0, -24),
                 Ds=-18., Dd=PU, bocca=0., Gs=(.05, 0, 1), Gd=(-.12, 0, 1), Ks=(.7, -.2, -1), Kd=(-.8, -.2, -1), Cs=(0, 0, -2), Cd=(0, 0, 5), vento=(1., 0.), terra=1., due=0., pianta=0., cuore=.12))
    # ---------------------------------------------------------------- fermo: 6,4 s. Pesa sulla spada; a meta' alza il capo e muove la mandibola, come chi cerca di ricordare una frase, poi il capo ricade
    TF = 6.4
    def ferma(t):
        f = t / TF; s = np.sin(2 * np.pi * f); r = np.sin(4 * np.pi * f + .5); q = dict(G); w = onda(f, (0, 0), (.16, .8), (.34, .7), (.52, -.5), (.72, -1.), (.88, -.4)); su = onda(f, (0, 0), (.36, 0), (.47, 1.), (.60, .92), (.665, -.22), (.74, .04), (.82, 0)); gi = onda(f, (0, 0), (.10, 1.), (.24, .9), (.34, .1), (.74, 0), (.80, -.9), (.92, -.8))
        q['pos'] = (.012 + .030 * w, -.045 - .010 * abs(w) + .004 * r + .010 * su, .008 * s); q['rot'] = (4 - 2 * su, -14 + 3 * w, -1 - 2.4 * w); q['lombi'] = (6 + r - 4 * su, -2 - 2 * w, 1 + 2.6 * w); q['torace'] = (9 + 1.5 * r - 8 * su, 3 + 3 * gi, 3 + 1.6 * w - 2 * su)
        q['collo'] = (9 - .6 * r - 6 * su, 8 + 7 * gi, -1 - 2 * gi); q['testa'] = (-23 - r - 11 * su, 9 + 14 * gi - 8 * su, 3 - 3 * gi + 5 * su); q['cuore'] = .12 + .06 * s + .45 * max(su, 0); q['bocca'] = 9 * max(su, 0) * (.45 + .55 * np.sin(2 * np.pi * f * 12) ** 2); q['Cs'] = (0, 0, -2 + 3 * su); q['Cd'] = (0, 0, 5 - 2 * su)
        q.update(ML(dict(bd=(-.52 - .03 * w, -.84, .02 + .03 * r, .590), ld=(-.72 + .05 * w, -.55, -.40), bs=(.30 + .03 * w, -.94, .16 - .03 * r + .06 * su, .585), ls=(.1, .1, 1)), q)); q['Ds'] = -18 + 12 * onda(f, (0, 0), (.30, 1), (.55, -1), (.80, .4)); q['vento'] = (2 + 2 * s, 1.5 * s); return q
    # fermo2: si guarda la mano d'ossa, la gira, la chiude piano, e la lascia cadere
    T2 = 5.6
    def ricorda(t):
        f = t / T2; q = dict(G); a = onda(f, (0, 0), (.06, 0), (.26, 1.), (.60, 1.), (.70, .92), (.83, -.04), (.92, 0)); gi = onda(f, (0, 0), (.30, 0), (.48, 1), (.66, 1), (.80, 0)); ch = gradino(.54, .66, f) * (1 - gradino(.76, .92, f)); s = np.sin(2 * np.pi * f)
        q['pos'] = (.012 - .022 * a, -.045 - .012 * a, .006 * s); q['rot'] = (4 + 2 * a, -14 + 3 * a, -1 + 2 * a); q['lombi'] = (6 + 3 * a, -2, 1 - 1.5 * a); q['torace'] = (9 + 5 * a + s, 3 - 5 * a, 3 - 4 * a); q['collo'] = (9 + 7 * a, 8 + 6 * a, -1 - 3 * a); q['testa'] = (-23 + 22 * a, 9 + 9 * a - 4 * gi, 3 - 5 * a + 4 * gi); q['bocca'] = 5 * gi
        b = np.array((.30, -.94, .16)) * (1 - a) + np.array((.06, -.34, .92)) * a; l = np.array((.1, .1, 1.)) * (1 - a) + np.array((-.75 + .5 * gi, .55 + .3 * gi, .25)) * a; q.update(ML(dict(bs=(*b, .585 - .165 * a), ls=tuple(l), bd=(-.52, -.84, .02, .590), ld=(-.72, -.55, -.40)), q)); q['Ks'] = (.8, -.9 * a - .2 * (1 - a), -1 + .7 * a); q['Ds'] = -18 + 22 * a * (1 - ch) + (PU + 18) * ch * a; q['Cs'] = (0, 6 * a, -2 - 3 * a); q['vento'] = (2 + 2 * s, s); return q
    # ---------------------------------------------------------------- passo: un piede, il peso che ci sale sopra, la spada che gratta e strappa dietro
    PIEDI = dict(s=dict(inizio=0., appoggio=.655, centro=.020, largo=.030, giro=7., alza=.080, punta=26., tacco=14., calcio=8., presto=.78, fuori=.03), d=dict(inizio=.505, appoggio=.640, centro=-.012, largo=.034, giro=-12., alza=.065, punta=26., tacco=10., stacca=.68, calcio=6., presto=.80, fuori=.04))
    def _passo(t):
        f = t / TP; q, su = passi(t, TP, VP, PIEDI); q = {**G, **q}; o = lambda *p: onda(f, *p)
        q['pos'] = (o((.06, .012), (.30, .052), (.55, .004), (.80, -.046)), 0, o((0, -.004), (.12, -.022), (.42, .012), (.62, -.014), (.92, .014))); q['rot'] = (o((.02, 6), (.12, 9), (.34, 4), (.52, 6), (.62, 8), (.84, 4)), o((.0, -13), (.52, 7)), o((.10, -2), (.28, -5), (.58, 2), (.78, 5)))
        q['lombi'] = (o((.05, 7), (.17, 10), (.40, 5), (.67, 9), (.90, 5)), o((.05, 5), (.57, -5)), o((.14, 0), (.33, 4), (.63, -1), (.84, -4))); q['torace'] = (o((.08, 9), (.21, 14), (.45, 8), (.71, 13), (.94, 8)), o((.08, 9), (.60, -9)), o((.17, 2), (.37, 4), (.66, 1), (.88, -1)))
        q['collo'] = (o((.26, 12), (.50, 8), (.76, 11), (.98, 7)), o((.10, 3), (.62, 9)), 0); q['testa'] = (o((.30, -31), (.55, -23), (.80, -29), (.03, -22)), o((.12, -3), (.64, 9)), o((.30, 4), (.80, 0))); q['bocca'] = o((.10, 0), (.2, 4), (.35, 0), (.62, 0), (.70, 3), (.85, 0)); q['Cs'] = (0, o((0, -4), (.52, 5)), o((.12, -5), (.4, -1))); q['Cd'] = (0, o((0, 3), (.52, -3)), o((.14, 9), (.45, 4), (.64, 8), (.9, 4)))
        q.update(ML(dict(bs=(.32, -.93, o((.05, -.22), (.58, .34)), .588), ls=(.1, .12, 1), bd=(-.44, -.86, o((.04, -.06), (.30, -.24), (.56, -.30), (.82, -.12)), .592), ld=(o((.05, -.38), (.35, -.30), (.60, -.46), (.85, -.52)), -.52, -.80)), q)); q['Ds'] = o((0, -14), (.5, -6)); q['vento'] = (4 + 2 * np.sin(4 * np.pi * f), 2 * np.sin(2 * np.pi * f)); return q, su
    QUOTA = {}
    def camminata(t):
        if not QUOTA:
            y = np.array([S.altezza(*_passo(a), .988) for a in np.arange(56) / 56 * TP]); k = np.exp(-np.linspace(-2, 2, 9) ** 2); k /= k.sum(); z = sum(np.roll(y, i - 4) * k[i] for i in range(9)); z = z - max((z - y).max() - .003, 0) + np.array([onda(a, (0, 0), (.09, -.022), (.24, 0), (.40, -.004), (.48, -.022), (.60, -.028), (.76, 0), (.95, -.010)) for a in np.arange(56) / 56]); QUOTA['p'] = np.append(z, z[0])
        q, _ = _passo(t); q['pos'] = (q['pos'][0], float(np.interp((t % TP) / TP * 56, np.arange(57), QUOTA['p'])), q['pos'][2]); return q
    # ---------------------------------------------------------------- carica (furia): curvo in avanti, la lama bassa dietro, ogni passo un tonfo
    PC = dict(s=dict(inizio=0., appoggio=.40, centro=-.030, largo=.012, giro=6., alza=.19, punta=50., tacco=6., calcio=34.), d=dict(inizio=.505, appoggio=.40, centro=-.040, largo=.016, giro=-9., alza=.18, punta=50., tacco=4., calcio=30., fuori=.04))
    def corsa(t):
        f = t / TC; q, _ = passi(t, TC, VC, PC); q = {**G, **q}; o = lambda *p: onda(f, *p)
        q['pos'] = (o((.20, .028), (.70, -.026)), -.110 + o((.0, .010), (.16, -.052), (.42, .030), (.66, -.050), (.92, .030)), .05 + o((.1, -.010), (.38, .012), (.62, -.012), (.88, .012))); q['rot'] = (o((.05, 17), (.20, 23), (.42, 16), (.71, 23), (.94, 16)), o((.04, -17), (.55, 7)), o((.20, -5), (.70, 4)))
        q['lombi'] = (o((.10, 8), (.26, 13), (.48, 7), (.77, 13), (.98, 7)), o((.08, 6), (.60, -6)), o((.25, 2), (.75, 0))); q['torace'] = (o((.14, 10), (.30, 17), (.52, 9), (.81, 17), (.01, 9)), o((.10, 11), (.63, -13)), o((.25, 4), (.76, -4))); q['collo'] = (o((.20, 7), (.36, 11), (.60, 7), (.86, 11)), o((.12, -2), (.66, 8)), 0); q['testa'] = (o((.22, -38), (.38, -48), (.58, -36), (.88, -48)), o((.14, -2), (.68, 9)), o((.3, 3), (.8, -2))); q['bocca'] = 12 + o((.2, 0), (.35, 6), (.6, 0), (.85, 6))
        q.update(ML(dict(bs=(.40, o((.1, -.80), (.6, -.55)), o((.08, -.10), (.60, .75)), .55), ls=(.1, .4, 1), bd=(-.55, -.74, o((.08, -.20), (.60, -.48)), .590), ld=(o((.1, -.40), (.6, -.58)), o((.1, -.42), (.35, -.46), (.6, -.36), (.85, -.46)), -.80)), q)); q['Ds'] = -4.; q['Ks'] = (.8, -.4, -.8); q['Kd'] = (-.8, .1, -1); q['terra'] = o((.05, .9), (.30, .2), (.60, .8), (.85, .1)); q['vento'] = (14 + 4 * np.sin(4 * np.pi * f), 4 * np.sin(2 * np.pi * f)); return q
    F0 = dict(ferma(0.)); COLPI = dict(rot=-.050, lombi=-.028, torace=0., collo=.045, testa=.075, bocca=.04, Cs=.04)
    # ---------------------------------------------------------------- attacca1: falciata larga a due mani, da destra a sinistra, all'altezza del petto. Impatto a 0,60 s
    FAL = mondo(S, [(0, F0), (.16, dict(pos=(-.015, -.075, -.040), rot=(6, -26, 1), lombi=(8, -10, 1), torace=(11, -10, 3), collo=(9, 20, 0), testa=(-24, 22, 2), bd=(-.55, -.80, -.12, .57), ld=(-.62, -.36, -.70), terra=.6, due=.0, bs=(.05, -.85, .45, .53))),
        (.38, dict(pos=(-.045, -.110, -.110), rot=(4, -46, 3), lombi=(4, -18, 3), torace=(5, -22, 2), collo=(6, 34, 0), testa=(-14, 40, 0), bd=(-.34, -.30, .30, .44), ld=(-.40, .78, -.48), Kd=(-1, -.1, -.6), Ks=(.4, -.9, .3), Cs=(0, 0, 0), Cd=(0, -6, -2), Ps=(.055, .05, .22, 10, 12), terra=0., due=1., bs=(-.25, -.62, .55, .50), bocca=6., vento=(-4, -3))),
        (.475, dict(pos=(-.038, -.105, -.075), rot=(5, -47, 2), torace=(6, -24, 2), bd=(-.36, -.26, .28, .44), ld=(-.50, .68, -.54), Ks=(.9, -.4, -.3), Ps=(.060, .060, .38, 0, 14))),
        (.55, dict(pos=(.000, -.140, .080), rot=(8, -12, 0), lombi=(7, -6, 0), torace=(9, -8, 0), bd=(-.10, -.34, .80, .44), ld=(-.92, .26, .30), Ks=(1, -.2, -.6), Ps=(.060, .0, .44, -6, 14), testa=(-22, 14, 0), collo=(6, 14, 0))),
        (.60, dict(pos=(.018, -.165, .165), rot=(10, 14, -2), lombi=(8, 9, -1), torace=(11, 12, -2), bd=(.02, -.34, .90, .415), ld=(-.74, .03, .68), Kd=(-.8, -.5, 0), Ps=(.060, 0, .45, 0, 14), Pd=(-.065, 0, -.15, 24, -20), testa=(-26, -14, 0), collo=(5, -12, 0), bocca=18., vento=(8, 8))),
        (.665, dict(pos=(.034, -.175, .185), rot=(11, 36, -3), lombi=(9, 18, -1), torace=(12, 25, -4), bd=(.36, -.32, .80, .405), ld=(.86, .02, .48), due=1., bs=(.45, -.32, .80, .52))),
        (.77, dict(pos=(.044, -.175, .175), rot=(12, 48, -4), lombi=(10, 20, -1), torace=(14, 29, -4), bd=(.48, -.36, .68, .44), ld=(.90, -.10, -.34), testa=(-28, -42, -3), collo=(6, -26, 0), bocca=8., due=0., bs=(.70, -.42, .52, .55))),
        (.86, dict(pos=(.042, -.165, .150), ld=(.86, -.16, -.40), bocca=3.)),
        (1.06, dict(pos=(.012, -.095, .050), rot=(8, 6, -1), lombi=(9, 4, 1), torace=(13, 4, 1), collo=(9, 0, 0), testa=(-26, -4, 2), bd=(-.30, -.80, .34, .57), ld=(-.30, -.50, .72), Kd=(-.8, -.2, -1), Ks=(.7, -.2, -1), Ps=(.058, .035, .26, 8, 12), Pd=(-.065, 0, -.15, 8, -23), due=0., terra=.4, bs=(.36, -.92, .05, .58), vento=(2, 0))), (1.18, dict(ld=(-.80, -.52, .10), Ps=(.055, 0, .13, 0, 10), terra=.9)), (1.30, F0)])
    # ---------------------------------------------------------------- attacca3: dall'alto con una mano sola, tutto il peso della lapide. Impatto a 0,60 s
    ALTO = mondo(S, [(0, F0), (.15, dict(pos=(-.010, -.090, -.030), rot=(10, -20, 0), lombi=(10, -8, 1), torace=(14, -8, 4), testa=(-26, 18, 2), bd=(-.52, -.80, .02, .56), ld=(-.60, -.25, -.60), terra=.4, bs=(.30, -.75, .50, .54))),
        (.37, dict(pos=(-.035, -.045, -.110), rot=(-5, -34, 2), lombi=(-7, -14, 2), torace=(-11, -16, -4), collo=(6, 26, 0), testa=(-6, 28, 2), bd=(-.42, .80, -.10, .50), ld=(.12, .50, -.86), Kd=(-1, .1, .3), bs=(.35, .02, .92, .54), ls=(-.3, .8, .5), Ks=(.8, -.6, -.2), Cd=(0, -5, -16), Cs=(0, -6, -3), Ps=(.055, .02, .15, 12, 10), terra=0., bocca=7., Ds=8., vento=(-5, 0))),
        (.475, dict(pos=(-.028, -.045, -.085), rot=(-6, -33, 1), torace=(-13, -17, -4), bd=(-.38, .86, -.06, .51), ld=(.10, .42, -.90), Ps=(.055, .085, .30, 6, 9))),
        (.545, dict(pos=(.000, -.095, .070), rot=(5, -8, 0), lombi=(3, -2, 0), torace=(4, -2, -2), bd=(-.14, .70, .55, .54), ld=(.02, .96, -.10), Kd=(-1, .1, .1), Ps=(.055, .02, .46, -8, 8), testa=(-18, 8, 0), Cd=(0, 6, -8))),
        (.60, dict(pos=(.014, -.165, .220), rot=(14, 16, -1), lombi=(10, 11, -1), torace=(13, 14, 1), bd=(-.12, -.12, 1., .590), ld=(.03, .22, .97), Kd=(-1, -.4, 0), Ps=(.055, 0, .50, 0, 8), Pd=(-.065, 0, -.15, 32, -20), testa=(-28, -14, 0), collo=(4, -12, 0), bs=(.75, -.50, -.25, .54), Cd=(0, 18, -2), bocca=20., vento=(12, 0))),
        (.665, dict(pos=(.018, -.235, .245), rot=(18, 20, -1), lombi=(12, 13, -1), torace=(16, 17, 2), bd=(.02, -.60, .80, .590), ld=(.10, -.36, .93), pianta=.0)),
        (.76, dict(pos=(.018, -.245, .240), rot=(19, 21, -1), lombi=(13, 13, -1), torace=(17, 18, 2), bd=(.02, -.66, .74, .580), ld=(.12, -.34, .93), testa=(-40, -10, 5), bs=(.72, -.42, -.52, .54), bocca=10.)), (.87, dict(pos=(.016, -.225, .210), rot=(17, 17, 0), torace=(16, 15, 3), testa=(-38, -6, 5), bocca=4., terra=.8)),
        (1.08, dict(pos=(.010, -.105, .070), rot=(10, 0, 0), lombi=(11, 2, 1), torace=(15, 4, 4), collo=(9, 2, 0), testa=(-28, 4, 3), bd=(-.40, -.86, .18, .575), ld=(-.62, -.50, .55), Kd=(-.8, -.2, -1), Ps=(.055, .035, .28, 8, 10), Pd=(-.065, 0, -.15, 10, -23), bs=(.36, -.92, .06, .58), ls=(.1, .1, 1), Ks=(.7, -.2, -1), Cd=(0, 2, 4), Cs=(0, 0, -2), Ds=-10., terra=.9, vento=(3, 0))), (1.19, dict(ld=(-.86, -.54, -.10), Ps=(.055, 0, .13, 0, 10), terra=1.)), (1.30, F0)])
    # ---------------------------------------------------------------- attacca2: il colpo a terra. Solleva la spada sopra la corona con due mani, punta in giu', resta fermo quanto basta per leggerlo, poi la pianta come una lapide e ci cade sopra in ginocchio
    TERRA = mondo(S, [(0, F0), (.20, dict(pos=(-.005, -.095, -.020), rot=(10, -18, 0), lombi=(11, -6, 1), torace=(15, -6, 3), testa=(-30, 14, 2), bd=(-.40, -.84, .26, .55), ld=(-.62, -.36, .10), terra=.5, due=0., bs=(-.05, -.80, .55, .53), Ks=(.6, -.7, .2))),
        (.44, dict(pos=(.005, -.060, -.020), rot=(2, -10, 0), lombi=(1, -4, 0), torace=(2, -4, 0), collo=(6, 8, 0), testa=(-16, 8, 0), bd=(.18, -.02, 1., .50), ld=(-.42, -.62, .40), terra=0., due=1., bs=(-.10, .10, .95, .50), Kd=(-1, -.5, .1), Ks=(1, -.5, .1), Pd=(-.065, .0, -.12, 0, -20), bocca=4.)),
        (.56, dict(Pd=(-.070, .05, -.20, 10, -18))), (.68, dict(pos=(.012, -.010, -.035), rot=(-7, -4, 0), lombi=(-9, 0, 0), torace=(-13, 0, 0), collo=(-2, 2, 0), testa=(-14, 2, 0), bd=(.30, .78, .50, .535), ld=(-.03, -1., .10), Kd=(-1, 0, -.15), Ks=(1, 0, -.15), cuore=.7, Cs=(0, 0, 16), Cd=(0, 0, -16), Ps=(.055, 0, .13, 0, 10), Pd=(-.070, 0, -.26, 12, -18), bocca=14., vento=(-3, 0))),
        (.86, dict(pos=(.012, .004, -.045), rot=(-9, -3, 0), lombi=(-11, 0, 0), torace=(-15, 0, 0), testa=(-18, 1, 0), bd=(.30, .82, .46, .540), Pd=(-.070, 0, -.26, 16, -18), Ps=(.055, .02, .14, 6, 10))), (1.02, dict(pos=(.012, .008, -.040), torace=(-16, 0, 0), bd=(.30, .83, .45, .542), testa=(-20, 0, 0), bocca=18.)),
        (1.095, dict(pos=(.010, -.120, .060), rot=(8, 0, 0), lombi=(4, 0, 0), torace=(4, 0, 0), bd=(.36, .20, .92, .52), ld=(-.01, -1., .03), Ps=(.060, .03, .36, -4, 10), Pd=(-.072, 0, -.26, 40, -16), Gd=(-.12, -.7, .8), pianta=1.)),
        (1.15, dict(pos=(.008, -.400, .190), rot=(12, 0, 0), lombi=(9, 0, 0), torace=(12, 0, 0), collo=(8, 0, 0), testa=(-22, 0, 0), bd=(.44, -.34, .84, .44), ld=(0, -1., .02), Ps=(.065, 0, .46, 0, 10), Pd=(-.075, .01, -.28, 64, -14), Gd=(-.10, -1, .6), Kd=(-1, .1, -.3), Ks=(1, .1, -.3), Cs=(0, 0, -4), Cd=(0, 0, 4), bocca=24., vento=(10, 0))),
        (1.21, dict(pos=(.008, -.470, .200), rot=(15, 0, 0), lombi=(12, 0, 0), torace=(17, 0, 0), testa=(-18, 0, 2), bd=(.44, -.40, .80, .43), Pd=(-.075, .02, -.28, 70, -14))), (1.31, dict(pos=(.008, -.440, .185), rot=(14, 0, 0), torace=(15, 0, 0), testa=(-32, 2, 2), bocca=9., bd=(.42, -.40, .80, .43))),
        (1.42, dict(cuore=.2, Gd=(-.12, -.2, 1), pos=(.008, -.190, .070), rot=(12, -6, 0), lombi=(11, -2, 0), torace=(14, 0, 2), testa=(-28, 6, 2), bd=(-.10, -.66, .60, .52), ld=(-.34, -.80, .20), Ps=(.058, .03, .24, 8, 10), Pd=(-.070, .0, -.20, 26, -20), due=.3, pianta=.4, bs=(.35, -.88, .20, .56), Kd=(-.9, -.2, -.8), Ks=(.7, -.2, -.8), bocca=2.)), (1.48, dict(ld=(-.72, -.60, -.16), due=0., pianta=0., terra=1.)), (1.55, F0)])
    # ---------------------------------------------------------------- ululato: chiama i servi. La mano sinistra si alza dal basso, palmo in su, come chi ordina a una sala di alzarsi; a 0,70 s e' in cima e la mandibola si spalanca
    CHI = mondo(S, [(0, F0), (.17, dict(pos=(-.010, -.085, -.015), rot=(9, -20, 0), lombi=(11, -5, 1), torace=(17, -8, 5), collo=(12, 8, 0), testa=(-16, 10, 2), bs=(.14, -.93, .36, .54), ls=(-.6, .2, .7), Ds=0.)), (.30, dict(bs=(.12, -.86, .52, .53), Ds=8.)),
        (.70, dict(pos=(.012, -.018, .010), rot=(-6, -4, -2), lombi=(-10, 2, -2), torace=(-17, 6, -6), collo=(-8, 2, 0), testa=(-34, 4, -4), bs=(.72, .60, .42, .57), ls=(-.75, .55, -.25), Ks=(.9, -.7, .1), Cs=(0, -4, 14), Cd=(0, 0, 2), Ds=16., bocca=30., cuore=1., bd=(-.55, -.82, -.10, .59), vento=(-4, 0))),
        (.86, dict(pos=(.012, -.022, .006), torace=(-18, 6, -6), testa=(-36, 5, -4), bs=(.74, .64, .40, .57), bocca=26., cuore=.85)), (.98, dict(torace=(-12, 5, -4), bocca=20., Ds=PU, bs=(.60, .46, .60, .52))), (1.14, dict(pos=(.012, -.060, .012), rot=(6, -10, -1), lombi=(9, -1, 0), torace=(14, 4, 2), collo=(9, 6, 0), testa=(-26, 8, 2), bs=(.36, -.80, .44, .55), ls=(.0, .2, 1), Ks=(.7, -.3, -.8), Cs=(0, 0, 0), bocca=4., Ds=-10., cuore=.2)), (1.40, F0)])
    # ---------------------------------------------------------------- furia: si stringe attorno all'elsa, trema, poi si spalanca
    FUR = mondo(S, [(0, F0), (.26, dict(pos=(.005, -.130, .020), rot=(15, -10, 0), lombi=(17, -3, 1), torace=(25, -2, 2), collo=(16, 6, 0), testa=(4, 6, 4), bs=(.10, -.70, .60, .48), ls=(-.4, .3, .8), Ks=(1, -.3, -.2), Ds=PU, bd=(-.44, -.86, .04, .56), Cs=(0, 6, -6), Cd=(0, -4, 6))), (.50, dict(pos=(.005, -.150, .022), torace=(28, -2, 2), testa=(8, 5, 4))),
        (.78, dict(pos=(.012, -.030, -.020), rot=(-7, -8, 0), lombi=(-11, 0, 0), torace=(-20, 0, 0), collo=(-9, 2, 0), testa=(-30, 0, 0), bs=(.86, -.20, .20, .575), ls=(.1, .7, .6), Ks=(.4, -.9, -.4), Ds=14., bd=(-.90, -.34, -.05, .585), ld=(-.62, .34, .40), Kd=(-.4, -.9, -.4), Cs=(0, -8, 6), Cd=(0, 8, -6), terra=0., bocca=32., cuore=1., Ps=(.075, 0, .18, 0, 14), vento=(-8, 0))),
        (1.06, dict(pos=(.012, -.036, -.018), testa=(-33, 3, 3), torace=(-21, 0, 0), bs=(.88, -.14, .18, .578), bd=(-.92, -.28, -.05, .588), ld=(-.62, .42, .40), bocca=28., cuore=.95)), (1.30, dict(pos=(.012, -.100, .020), rot=(10, -13, 0), lombi=(11, -2, 1), torace=(15, 3, 3), collo=(10, 7, 0), testa=(-34, 8, 3), bs=(.44, -.80, .30, .55), ls=(.1, .2, 1), bd=(-.62, -.76, .04, .575), ld=(-.74, -.44, -.10), Ks=(.7, -.2, -1), Kd=(-.8, -.2, -1), Cs=(0, 0, -2), Cd=(0, 0, 5), terra=.7, bocca=10., cuore=.4, Ds=0., vento=(4, 0))), (1.60, F0)])
    fu = fluide_ritardo(S, FUR, dict(rot=-.03, torace=.02, collo=.05, testa=.08, Ms=.03, Ls=.03), 1.60)
    def furia(t):
        q = dict(fu(t)); k = gradino(.24, .40, t) * (1 - gradino(.56, .68, t)) + .6 * gradino(.76, .84, t) * (1 - gradino(1.0, 1.2, t))
        for v, a, w, p in (('torace', 1.1, 47, 0), ('testa', 2.4, 61, 1), ('lombi', .6, 53, 2)): q[v] = tuple(np.array(q[v], float) + V(np.sin(t * w + p), np.sin(t * w * .83 + p * 2), np.sin(t * w * 1.17)) * a * k)
        return q
    # ---------------------------------------------------------------- colpito: un muro che incassa. Le stesse molle degli Ossuti, ma piu' lente e piu' corte; la lama a terra gli fa da puntello
    DC = .70; ONDE = dict(pos=(.000, 6.6, .50, (.020, -.044, -.072)), rot=(.000, 6.6, .46, (-8, 10, 3)), lombi=(.015, 6.6, .40, (-7, 10, 4)), torace=(.030, 6.2, .36, (-13, 21, -13)), collo=(.060, 6.2, .32, (-6, 14, 9)), testa=(.080, 6.2, .28, (-10, 30, 24)), Cs=(.010, 6.4, .34, (0, -9, -15)))
    def urto(t, t0, w, z):
        x = t - t0
        if x <= 0: return 0.
        w = w * 2 * np.pi / 4.6; wd = w * np.sqrt(1 - z * z); pic = np.arctan2(np.sqrt(1 - z * z), z) / wd; return np.exp(-z * w * x) * np.sin(wd * x) / (np.exp(-z * w * pic) * np.sin(wd * pic))
    def colpo(t):
        q = dict(F0); e = 1 - gradino(DC - .22, DC, t)
        for k, (t0, w, z, a) in ONDE.items(): q[k] = tuple(np.array(F0[k], float) + np.array(a) * urto(t, t0, w, z) * e)
        q['bocca'] = 22 * max(urto(t, .09, 7.5, .3), 0) * e; q['cuore'] = .12 + .88 * gradino(0, .066, t) * (1 - gradino(.12, .46, t)) * (1 - .45 * np.exp(-((t - .17) / .03) ** 2));   # il petto divampa, sfarfalla e si spegne
        q['storta'] = 3 * urto(t, .09, 7., .3) * e
        q['Ms'] = tuple(np.array(F0['Ms']) + V(.065, .130, .110) * urto(t, .065, 5.6, .32) * e); q['Md'] = tuple(np.array(F0['Md']) + V(-.020, .040, .020) * urto(t, .050, 6.4, .34) * e); q['Pd'] = (-.065, 0, -.15, 12 * max(urto(t, .02, 6., .5), 0) * e, -24); q['Ps'] = (.055, 0, .13, -5 * max(urto(t, .02, 7., .5), 0) * e, 10); q['vento'] = tuple(np.array((-7, 3)) * urto(t, .04, 5., .35) * e + np.array(F0['vento'])); return q
    # ---------------------------------------------------------------- caduto: non cade mai lungo. Lo sbalzo lo spinge indietro, pianta la spada, crolla su un ginocchio e si rialza aggrappato all'elsa
    CAD = mondo(S, [(0, F0), (.10, dict(pos=(.010, -.060, -.080), rot=(-9, -8, 1), lombi=(-9, 0, 0), torace=(-13, 6, -4), collo=(-3, 6, 0), testa=(-22, 8, 6), bocca=20., cuore=.9, bs=(.60, -.10, .70, .55), bd=(-.60, -.55, .25, .56), ld=(-.70, -.35, -.10), terra=0., Ps=(.055, .02, .10, -12, 10))),
        (.30, dict(pos=(.000, -.190, -.130), rot=(6, -6, 2), lombi=(9, 0, 1), torace=(14, 2, 0), collo=(10, 4, 0), testa=(-18, 4, 0), bd=(.10, -.36, .90, .48), ld=(-.12, -.98, .16), Kd=(-1, -.1, -.2), Ks=(1, -.1, -.2), due=.9, pianta=1., bs=(.0, -.30, .9, .45), Ps=(.060, 0, .02, 0, 10), Pd=(-.075, .05, -.46, 34, -16), Gd=(-.12, -.6, .8), bocca=8.)),
        (.47, dict(pos=(-.010, -.470, -.060), rot=(11, 0, 3), lombi=(12, 0, 2), torace=(19, 0, 2), collo=(16, 0, 0), testa=(4, 0, 4), bd=(.38, -.10, .92, .42), ld=(0, -1., .05), due=1., Ps=(.065, .0, .10, 0, 10), Pd=(-.080, .02, -.62, 68, -12), Gd=(-.10, -1, .6), bocca=18., vento=(6, 0))), (.58, dict(pos=(-.010, -.435, -.058), torace=(16, 0, 2), testa=(9, 2, 5), bocca=4., cuore=.2)), (.95, dict(pos=(-.010, -.468, -.055), rot=(13, 0, 3), torace=(21, 0, 3), testa=(6, -3, 3), bocca=0.)),
        (1.15, dict(testa=(-26, 2, 1), collo=(12, 2, 0), torace=(17, 0, 2), pos=(-.006, -.440, -.040), bocca=6.)), (1.42, dict(pos=(.004, -.220, .020), rot=(16, -4, 1), lombi=(17, -1, 1), torace=(22, 1, 2), testa=(-34, 4, 2), bd=(.10, -.56, .80, .49), ld=(-.08, -.98, .06), Ps=(.060, 0, .11, 0, 10), Pd=(-.075, .03, -.34, 34, -18), Gd=(-.12, -.2, 1))),
        (1.68, dict(pos=(.012, -.085, .010), rot=(8, -10, 0), lombi=(9, -2, 1), torace=(13, 3, 3), testa=(-27, 8, 3), bd=(-.32, -.80, .28, .555), ld=(-.56, -.72, .12), due=.0, pianta=.2, terra=.8, Pd=(-.065, .0, -.15, 8, -23), bs=(.34, -.90, .24, .57), Ks=(.7, -.2, -1), Kd=(-.8, -.2, -1), bocca=0.)), (1.80, dict(ld=(-.80, -.56, -.30), terra=1., pianta=0.)), (1.95, F0)])
    # ---------------------------------------------------------------- morte: barcolla, pianta la spada, scende un ginocchio e poi l'altro. Il capo si piega sull'elsa. Non crolla: torna a essere una tomba
    DM = 4.6
    MOR = mondo(S, [(0, F0), (.12, dict(pos=(.012, -.060, -.075), rot=(-9, -6, 1), lombi=(-9, 2, 0), torace=(-14, 8, -5), collo=(-4, 6, 0), testa=(-26, 8, 8), bocca=26., cuore=.9, bs=(.58, -.25, .66, .55), bd=(-.58, -.60, .20, .57), ld=(-.68, -.42, -.30), terra=.3, Ps=(.055, 0, .13, -8, 10))),
        (.42, dict(pos=(-.020, -.110, -.130), rot=(7, -4, 4), lombi=(9, 0, 3), torace=(15, 0, 6), collo=(12, 2, 0), testa=(-14, 0, -4), bocca=8., bs=(.12, -.62, .72, .50), ls=(-.4, .2, .8), bd=(-.38, -.78, .30, .54), ld=(-.62, -.62, .20), terra=.9, Ps=(.060, 0, .06, 0, 10), Pd=(-.075, 0, -.34, 14, -20))), (.62, dict(pos=(-.026, -.115, -.125), testa=(-20, 4, 0), cuore=.35, bs=(.05, -.50, .85, .46))),
        (.98, dict(pos=(.000, -.080, -.070), rot=(4, -2, 0), lombi=(4, 0, 0), torace=(4, 0, 0), collo=(6, 0, 0), testa=(-24, 0, 0), bd=(.26, -.04, 1., .50), ld=(-.05, -1., .08), Kd=(-1, -.3, 0), Ks=(1, -.3, 0), terra=0., due=1., pianta=.6, bocca=10.)), (1.14, dict(pos=(.000, -.120, -.050), rot=(8, 0, 0), torace=(10, 0, 0), bd=(.32, -.26, .92, .47), ld=(0, -1., .04), pianta=1., bocca=16.)), (1.42, dict(pos=(.000, -.135, -.050), torace=(12, 0, 1), testa=(-28, 3, 2), bocca=5.)),
        (1.86, dict(pos=(-.008, -.425, -.060), rot=(8, 0, 3), lombi=(8, 0, 2), torace=(13, 0, 2), collo=(12, 0, 0), testa=(-10, 0, 3), bd=(.40, -.10, .92, .44), ld=(0, -1., .03), Ps=(.060, 0, .06, 0, 10), Pd=(-.080, .02, -.62, 68, -12), Gd=(-.10, -1, .6), bocca=11., vento=(4, 0))), (1.97, dict(pos=(-.008, -.478, -.058), torace=(19, 0, 2), testa=(2, 0, 4))), (2.10, dict(pos=(-.008, -.468, -.058), torace=(15, 0, 2), testa=(-8, 0, 3), bocca=2.)), (2.42, dict(testa=(-26, 5, 0), torace=(11, 0, 1), pos=(-.006, -.468, -.055))),
        (2.62, dict(pos=(-.004, -.440, -.060), Ps=(.070, .03, -.30, 40, 8), Gs=(.10, -.5, .8))), (2.92, dict(pos=(.000, -.472, -.075), rot=(5, 0, 0), lombi=(7, 0, 0), torace=(12, 0, 0), collo=(11, 0, 0), testa=(-10, 2, 2), bd=(.41, -.16, .91, .45), Ps=(.070, .02, -.60, 68, 6), Pd=(-.080, .02, -.62, 68, -8), bocca=6., Gs=(.08, -1, .6))), (3.02, dict(pos=(.000, -.486, -.078), torace=(17, 0, 0), testa=(0, 2, 2))), (3.14, dict(pos=(.000, -.480, -.080), torace=(14, 0, 0), testa=(-6, 1, 2), bocca=2.)),
        (3.90, dict(pos=(.000, -.500, -.095), rot=(8, 0, 0), lombi=(11, 0, 0), torace=(19, 0, 2), collo=(20, 0, 1), testa=(18, -3, 5), cuore=.10, bd=(.40, -.40, .86, .45), Cs=(0, 0, -8), Cd=(0, 0, 8), bocca=0.)), (4.06, dict(pos=(.000, -.506, -.097), torace=(21, 0, 2), testa=(21, -4, 6), bocca=7.)), (4.24, dict(bocca=1., testa=(20, -4, 6))), (DM, dict(cuore=0., pos=(.000, -.507, -.098), torace=(21, 0, 2), testa=(21, -4, 6)))])
    ceda = dict(rot=0., lombi=.025, torace=.050, collo=.085, testa=.115, bocca=.06)
    def fino(f, fine):   # la morte non torna in guardia: i ritardi restano fino in fondo
        g = fluide_ritardo(S, f, ceda, fine + 9.); return lambda t: g(t)
    S.F0.clear(); S.F0.update(F0); S.ANIM.clear(); cia = {k: mani(v) for k, v in dict(fermo=pesi(S, ferma, TF, True, .5), fermo2=pesi(S, ricorda, T2, True, .5), cammina=pesi(S, camminata, TP, True, .55), corre=pesi(S, corsa, TC, True, .36)).items()}
    P = lambda T, d, rit, k, br, **a: (d, mani(pesi(S, fluide_ritardo(S, T, rit, d), d, False, k, br, **a)))
    S.ANIM.update({'fermo': (TF, cia['fermo']), 'fermo2': (T2, cia['fermo2']), 'cammina': (TP, cia['cammina']), 'corre': (TC, cia['corre']), 'attacca1': P(FAL, 1.30, COLPI, .24, (0., 0.)), 'attacca2': P(TERRA, 1.55, {**COLPI, 'rot': -.02, 'lombi': -.01}, .22, (0., 0.)), 'attacca3': P(ALTO, 1.30, COLPI, .24, (.4, 0.)),
        'ululato': P(CHI, 1.40, dict(rot=-.03, lombi=-.02, torace=0., collo=.05, testa=.08, bocca=.0), .24, (.4, .2)), 'furia': (1.60, mani(pesi(S, furia, 1.60, False, .16, (.4, 0.)))), 'colpito': (DC, mani(colpo)), 'caduto': P(CAD, 1.95, ceda, .22, (0., 0.))})
    S.SOFFIO.clear(); S.SOFFIO.update(colpito=lambda t: V(3., 9., -36.) * np.exp(-((t - .07) / .055) ** 2), attacca2=lambda t: V(0, 16., -14.) * np.exp(-((t - 1.19) / .06) ** 2)); S.SPOSTA.clear(); S.SPOSTA.update(('attacca2', 'caduto'))   # il sudario schiocca col colpo; la terra smossa deve potersi spostare
    S.CICLI.clear(); S.CICLI.update({'fermo', 'fermo2', 'cammina', 'corre'}); S.PASSI.clear(); S.PASSI.update(cammina=(VP, TP, PIEDI), corre=(VC, TC, PC)); S.ARIA.clear(); S.ARIA.update(cammina=VP, corre=VC)
    morte = mani(pesi(S, fino(MOR, DM), DM, False, .22, (0., 0.), fine=.01)); solo = [x for x in __import__('os').environ.get('SOLO', '').split(',') if x]
    if solo: [S.ANIM.pop(k) for k in list(S.ANIM) if k not in solo and k != 'fermo']; S.PASSI = {k: v for k, v in S.PASSI.items() if k in S.ANIM}
    S.MOSSE_RE = dict(S.ANIM, morte=(DM, morte)); giusti = S.controlla_piedi(); giusti = colpi(S, lama) and giusti
    return S.cuoci_anim(libere={} if solo and 'morte' not in solo else {'morte': (DM, lambda t: S.posa(morte(t)))}), giusti
def colpi(S, lama):
    """All'impatto la lama attraversa il bersaglio a 1,35 m (misure del modello: nel gioco 1,9 m); nel colpo a terra la punta e' nel terreno; la mano sinistra sta davvero sull'elsa."""
    ok = True
    for n, t in (('attacca1', .60), ('attacca3', .60), ('attacca2', 1.15)):
        if n not in S.ANIM: continue
        P, W = S.posa(dict(S.ANIM[n][1](t))); m, a, _ = lama(P, W); x = m + a * np.linspace(.15, LUNGA, 80)[:, None]; k = (np.hypot(x[:, 0], x[:, 2] - 1.35) < .22) & (x[:, 1] > .75) & (x[:, 1] < 1.5); si = x[-1][1] < -.05 if n == 'attacca2' else k.any(); ok &= bool(si); print(f"  {n} all'impatto: pugno a {m[1]:.2f} m e {m[2]:.2f} avanti, punta a {x[-1][1]:.2f} m, {x[-1][2]:.2f} avanti e {x[-1][0]:.2f} di lato, {k.mean() * LUNGA * 100:.0f} cm nel bersaglio {'ok' if si else 'FUORI'}")
    for n, (d, f) in S.MOSSE_RE.items():
        fuori, su, gi = 0., 9., 9.
        for t in np.linspace(0, d, round(d * 30) + 1):
            q = f(t); P, W = S.posa(dict(q)); m, a, la = lama(P, W); gi = min(gi, P['tibia_s'][1], P['tibia_d'][1])
            if q.get('due', 0) > .98: fuori = max(fuori, np.linalg.norm(m - a * SOTTO - P['mano_s'] - W['mano_s'] @ (S.PALMO - S.RIP['mano_s'])))
            if q.get('pianta', 0) < .02: su = min(su, m[1] + a[1] * LUNGA - abs(la[1]) * MEZZA)
        print(f'  {n}: mano sinistra lontana dall\'elsa al massimo {fuori * 1000:.0f} mm, punta della lama mai sotto {su * 1000:.0f} mm, ginocchio piu\' basso {gi * 1000:.0f} mm')
    return ok
