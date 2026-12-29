"""Le mosse del Ninja con due pugnali, PRESA IN AVANTI (docs/39): la lama esce dal pollice e continua il braccio, così a braccio disteso la punta è la cosa più lontana dal corpo.
È il file da cui nascono guerriero_mosse_pugnali.glb e mosse-pugnali.ts (ARMA=pugnali). pugnali.py resta con la presa rovesciata di prima: servono le sue funzioni ad arco, ventaglio ed eclissario.
Come si muove: guardia larga di fianco; ogni colpo è raccolto e basso, poi alto e aperto, poi affondo lungo con un braccio davanti e l'altro teso dietro; il busto mostra ora il petto ora la schiena; dove la posa è piena ci si ferma un attimo.
Come si scrive una posa: r / l = (verso della mano dalla spalla, x y z nel mondo, quanto è steso il braccio da 0 a 1); rb / lb = da che parte si scosta la punta rispetto al braccio; rk / lk = quanto la lama continua il braccio (1 = dritta). Fronte -Y, destra del personaggio = -X."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio
from pugnali import braccia, acrobazia, VIA
ELSA, LAMA, COPPIA, COPPIA_R = .0, 0., 1, 1      # una lama per mano, tutte e due dal lato del pollice
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 2,35 = 0,43 s
RITMI = dict(attacco1=(.42, .40), attacco2=(.42, .40), attacco3=(.50, .40), attacco4=(.50, .40), attacco5=(.70, .40))
CODA = .42
ARRIVA = (.120, .985)
SP, STESO = .239, .700            # mezza larghezza delle spalle e distanza spalla-manico a braccio disteso
def ferro(a, fuori, k=.95):
    a = norm(V(*a)); q = V(*fuori); q = q - a * (q @ a); return norm(norm(q) * math.sqrt(max(0, 1 - k * k)) + a * k)
def posa(**k):
    pet = k.get('pet', (0, 0, 0)); R = eul(V(*pet))
    for m, nm, nl, seg in (('r', 'md', 'lama', -1), ('l', 'ml', 'lamas', 1)):
        if m in k:
            v = k.pop(m); a = norm(V(*v[:3])); b = V(*k.pop(m + 'b', (0, 0, 1))); k[nm] = tuple(R @ V(seg * SP, 0, 0) + a * v[3] * STESO); k[nl] = tuple(ferro(a, b, k.pop(m + 'k', .95))); k['go' + m] = tuple(gomito(a, b, R, seg))
    return k
def gomito(a, b, R, seg):
    """Da che parte sta il gomito (nel busto): opposto al lato dove si scosta la lama, così l'avambraccio non si torce, e un po' in basso e in dietro com'è naturale."""
    a = norm(R.T @ a); b = R.T @ b; w = float(liscio(.2, .9, a[2])); n = V(seg * .8, -.3, 0) * w + V(seg * .25, .5, -.8) * (1 - w); q = lambda v: norm(v - a * (v @ a)); return norm(q(-b) + q(n) * .8)
def P(u, **k): x = T(u, **posa(**{y: v for y, v in k.items() if y not in ('gor', 'gol')})); x[1].update(verso={m: (k[m], k.get(m + 'b', (0, 0, 1)), k.get(m + 'k', .95)) for m in 'rl' if m in k}); return x
def larghe(pose):
    """Tra due pose lontane la mano passa larga, attorno alla spalla: senza, taglierebbe dritto attraverso il corpo e il braccio si piegherebbe."""
    L = []; prima = None
    for x in pose:
        d = dict(x[1]); v = d.pop('verso', None); x = T(x[0], **d)
        if v and prima:
            u0, v0, p0 = prima
            for f in (.25, .5, .75):
                pet = V(*p0) * (1 - f) + V(*d.get('pet', p0)) * f; R = eul(pet); mezzo = {}
                for m, seg in (('r', -1), ('l', 1)):
                    if m not in v or m not in v0: continue
                    a, b = norm(V(*v0[m][0][:3])), norm(V(*v[m][0][:3])); c = min(float(a @ b), float((eul(V(*p0)).T @ a) @ (eul(V(*d.get('pet', p0))).T @ b)))      # nel mondo o rispetto al petto, che intanto gira
                    if c > .45: continue
                    w = norm(a + b + R @ V(seg, -.25, -.1) * max(0, .2 - c) * .8); q = f * 2 if f <= .5 else f * 2 - 1; w = w if f == .5 else norm(a * (1 - q) + w * q) if f < .5 else norm(w * (1 - q) + b * q)
                    mezzo.update({m: (*w, v0[m][0][3] * (1 - f) + v[m][0][3] * f), m + 'b': tuple(V(*v0[m][1]) * (1 - f) + V(*v[m][1]) * f + V(0, 0, .01)), m + 'k': .92})
                if mezzo: y = posa(pet=tuple(pet), **mezzo); y.pop('pet'); L.append(T(u0 + (x[0] - u0) * f, **y))
        if v: prima = (x[0], v, d.get('pet', (0, 0, 0)))
        L.append(x)
    return L
def pronta(): return T(0, **GUARDIA, verso={m: (v, (0, 0, 1), .9) for m, v in MANI.items()})
def _gz(a, *v): return (*(mv.rz(math.radians(a)) @ V(*v[:3])), v[3])
def pende(k, alza, gomito, fuori=12., apri=.30, lungo=.62):
    """Un braccio che dondola dalla spalla: alza = gradi in avanti dalla verticale, gomito = gradi di piega, fuori = gradi in fuori. La lama sta di traverso nel pugno: punta in basso, in avanti e in fuori."""
    seg = 1 if k == 'l' else -1; a, b, f = (math.radians(x) for x in (alza, alza + gomito, fuori)); su = V(seg * math.sin(f), -math.sin(a) * math.cos(f), -math.cos(a) * math.cos(f)); av = norm(V(seg * math.sin(f) * .7, -math.sin(b), -math.cos(b))); da = V(0, -math.cos(b), math.sin(b))
    return V(seg * SP, 0, 0) + su * .282 + av * .384, norm(da * math.sqrt(1 - lungo * lungo) + av * lungo + V(seg * apri, 0, 0))
GOM = (V(-.45, .88, -.05), V(.45, .88, -.05))
def lungo_i_fianchi(p, r, l, **k):
    p['md'], p['lama'] = pende('r', *r, **k); p['ml'], p['lamas'] = pende('l', *l, **k); p['gor'], p['gol'] = GOM
def _mondo(pet, r, l, **k):
    q = {}; lungo_i_fianchi(q, r, l, **k); R = eul(V(*pet)); return {x: tuple(R @ q[x]) for x in ('md', 'ml', 'lama', 'lamas')} | dict(gor=tuple(GOM[0]), gol=tuple(GOM[1]))
# Fermo: in piedi, piedi larghi, braccia aperte in basso, punte in fuori e in basso
FERMO = dict(bac=(.030, .010, -.040), bacr=(0, -2.5, 4), pet=(3, 2, 3), tes=(3, -1, -4), pugno=.9) | _mondo((3, 2, 3), (0, 14, 23), (4, 12, 23), apri=.42, lungo=.76)
PF = dict(l=(.225, .010, 26), r=(-.245, -.100, -24))
# Guardia: di fianco al nemico in affondo leggero. Davanti gamba e mano sinistra, basse e tese verso di lui; dietro gamba distesa e mano destra
# Rifatta il 29/12/2026: prima le braccia erano due bastoni tesi, uno avanti e uno indietro. Adesso tutti e due i gomiti sono piegati: la mano davanti chiude la strada all'altezza dello stomaco con la punta verso la gola del nemico,
# quella dietro sta raccolta al fianco, già carica, con la lama che guarda avanti
MANI = dict(l=(-.10, -.86, -.50, .66), r=(-.42, -.10, -.90, .60))
GUARDIA = dict(posa(bac=(-.01, -.045, -.215), bacr=(8, 0, -38), pet=(20, 2, -44), tes=(3, 0, -7), **MANI), lamas=tuple(norm(V(-.30, -.82, .48))), lama=tuple(norm(V(-.12, -.96, .10))), gol=(.75, .25, -.60), gor=(-.55, .80, -.15), pugno=.9)
PG = dict(l=(.09, -.46, 2), r=(-.13, .44, -62))
def riposo(p, u, t):
    """Fermo: respira, sposta il peso, a metà si guarda alle spalle. Le punte oscillano appena."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.34, .46, u) * (1 - liscio(.60, .74, u))); g = float(liscio(.40, .48, u) * (1 - liscio(.64, .77, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) - .045 * f, .006 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) + 3 * f, 1.2 * math.sin(w + .5) + 4 * f)
    p['pet'] = p['pet'] + V(-1.6 * s, -.6 * math.sin(w + .4) - 3 * g, 1.2 * math.sin(w + .9) + 9 * g); p['tes'] = p['tes'] + V(.8 * e, .6 * math.sin(w + 2), 2.4 * math.sin(w + 2.2) + 30 * g); p['sr'] = p['sr'] + V(2.0 * e, 0); p['sl'] = p['sl'] + V(2.0 * e, 0)
    lungo_i_fianchi(p, (1.5 * math.sin(w + 1) + 5 * g, 14 + 1.5 * e + 12 * g, 23 + .8 * e), (4 + 1.5 * math.sin(w + .4) - 3 * g, 12 + 1.5 * e, 23 + .8 * e), apri=.42, lungo=.76)
def allerta(p, u, t):
    """Guardia: come un gatto pronto. Molleggia sulle gambe larghe, il peso va avanti e indietro, la mano davanti cerca il nemico."""
    w = 2 * math.pi * u; m = 4 * w; b = math.sin(m); r = math.sin(m - .9); a = math.sin(w); c = math.sin(2 * w + .6)
    p['bac'] = p['bac'] + V(.008 * c, .030 * a, .014 * b); p['bacr'] = p['bacr'] + V(1.2 * a, 1.0 * c, 2.0 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(1.6 * r - 1.2 * a, 1.0 * c, 3.2 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.2 * r + 1.0 * a, .8 * c, -2.5 * math.sin(2 * w - .5))
    for k, s, f in (('md', -1, 0.), ('ml', 1, .9)): p[k] = p[k] + V(s * .010 * math.sin(2 * w + f), .014 * math.sin(2 * w + f), .014 * math.sin(m - 1.1 - f))
def cammina(f):
    """Camminata sciolta: braccia larghe che dondolano dalla spalla, punte in basso e in fuori."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; l = -math.cos(a - .30); e = -math.cos(a - .62); s2 = math.sin(2 * a - 1.1); p['tes'] = p['tes'] + V(-1, 0, 0)      # l 1 = braccio sinistro avanti
        lungo_i_fianchi(p, (-1 - 22 * l, 14 - 8 * e, 20), (-1 + 22 * l, 14 + 8 * e, 20), apri=.40, lungo=.80); p['sr'], p['sl'] = V(1.2 * s2, -8 * l), V(1.2 * s2, 8 * l); p['pugno'] = V(.9); p['rollio'] = p['rollio'] * 0
    return g
def corre(f):
    """Corsa larga: busto avanti, braccia lontane dal corpo; quella dietro si distende con la lama che la continua, quella davanti resta bassa."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); e = math.cos(a - .55); s2 = math.sin(2 * a - .9); p['bac'] = p['bac'] + V(0, 0, .015); p['bacr'] = p['bacr'] + V(1, 0, 0); p['pet'] = p['pet'] * V(1, .9, 1.1) + V(4, 0, 0); p['tes'] = p['tes'] - V(3, 0, 0)      # q 1 = braccio destro avanti
        lungo_i_fianchi(p, (-30 + 50 * q, 30 + 20 * e, 34), (-30 - 50 * q, 30 - 20 * e, 34), apri=.34, lungo=.88); p['sr'], p['sl'] = V(-2 + 2 * s2, 10 * q), V(-2 + 2 * s2, -10 * q); p['gor'], p['gol'] = (norm(V(s_ * .75, .62, -.1) + gomito(p[a_] - V(s_ * SP, 0, 0), p[b_], np.eye(3), s_) * .5) for a_, b_, s_ in (('md', 'lama', -1), ('ml', 'lamas', 1))); p['pugno'] = V(1.); p['rollio'] = p['rollio'] * 0
    return g
def colpi(M):
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None; ultima = [None]
    def m(n, pose, l, r, scia, tagli, **k):
        """fineg: gradi interi già fatti dalla mossa, da togliere perché i conti della prossima ripartano da zero."""
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; fine = T(1 + CODA * .92 / d, **con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0, tl=0, tr=0)); G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2]); a = 1 + .10 / d; b = 1 + .37 / d; q = (a + b) / 2; primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r')
        piedi = dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]); gi = k.pop('fineg', 0); gira_ = lambda v, g: _gz(g, *v)
        piedi[primo].append(Passo(a, q + .02 / d, *G(primo)[:2], G(primo)[2] + gi, .06, .5)); piedi[dopo].append(Passo(q, b, *G(dopo)[:2], G(dopo)[2] + gi, .05, .5))
        if gi: fine = T(fine[0], **{**fine[1], **{x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')}})
        yy = {y: pose[-1][1][y] for y in ('yl', 'yr') if pose[-1][1].get(y)}; fine = T(fine[0], **{**fine[1], **yy}); [setattr(piedi[y[1]][-1], 'g', piedi[y[1]][-1].g - v) for y, v in yy.items()]
        x = Mossa(n, d, larghe([pronta() if prima is None else ultima[0], *pose, T(fine[0], **fine[1], verso={k_: (gira_(v, gi), (0, 0, 1), .9) for k_, v in MANI.items()})])[0 if prima is None else 1:], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0085; x.tagli = tagli; M[n] = prima = x; x.giri = gi; q_ = pose[-1][1]; ultima[0] = T(0, pet=tuple(V(*q_['pet']) - V(0, 0, gi)), verso={k_: (gira_(v[0], -gi), gira_((*v[1], 0), -gi)[:3], v[2]) for k_, v in q_['verso'].items()})
        if x.viene:       # riparte da zero: i giri interi si tolgono, il perno del piede diventa la sua posizione
            y = M[x.viene[0]]; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
    # 1: le due braccia si spalancano come ali mentre il piede dietro si avvicina; il piede davanti va lungo e la destra dritta al petto del nemico, con la sinistra tesa dietro. Si chiude basso e la sinistra taglia raso in avanti
    m('attacco1', [P(.20, bac=(-.01, .02, -.14), bacr=(2, 0, -58), pet=(2, 2, -80), tes=(2, 0, -14), l=(.16, -.98, .16, 1.), lb=(0, 0, 1), r=(-.20, .97, .20, 1.), rb=(0, 0, 1), sr=(6, 0), sl=(6, 0), gor=(-.6, .2, -.7), gol=(.6, .2, -.7)),
        P(.40, bac=(.0, -.26, -.25), bacr=(12, 0, 22), pet=(22, 2, 44), tes=(4, 0, 4), r=(-.02, -1., .06, 1.), rb=(-.1, 0, 1), l=(.22, .96, .20, 1.), lb=(0, .1, 1), sr=(0, 12), sl=(0, -6), tr=20),
        P(.56, bac=(.0, -.14, -.31), bacr=(13, 0, 26), pet=(24, 2, 50), tes=(4, 0, 2), r=(.03, -1., .04, 1.), rb=(-.1, 0, 1), l=(.26, .95, .22, 1.), lb=(0, .1, 1)),
        P(.76, bac=(.01, .02, -.33), bacr=(16, 0, 10), pet=(38, 0, 24), tes=(6, 0, 0), r=(-.35, -.10, -.93, .62), rb=(0, -1, .2), l=(.40, -.10, -.91, .66), lb=(0, -1, .2), rk=.4, lk=.66, gor=(-.6, .8, -.1), gol=(.6, .8, -.1), tr=10),
        P(1, bac=(.02, -.10, -.36), bacr=(20, 0, -14), pet=(48, 0, -30), tes=(8, 0, -4), l=(.06, -.90, -.42, 1.), lb=(.2, 0, .8), r=(-.45, .76, .40, 1.), rb=(0, .3, 1), sl=(0, 10), gor=(-.7, .4, -.4), gol=(.7, .3, -.6))],
        [Passo(.17, .38, .10, -1.05, 0, .12, .8)], [Passo(.21, .43, -.14, -.02, -58, .05, .6)], (.20, 1.), dict(r=[(.22, .60)], l=[(.70, 1.)]))
    # 2: si alza in punta con la destra in cielo e l'altra aperta, poi il piede davanti va lungo e il corpo gli cade sopra: destra bassa in avanti, sinistra alta dietro. Poi gira e si vede la schiena
    m('attacco2', [P(.20, bac=(.0, -.16, .015), bacr=(-3, 0, -34), pet=(-8, -4, -56), tes=(-4, 0, -6), r=(-.18, .12, 1., 1.28), rb=(.9, .1, 0), l=(.45, -.88, .12, 1.), lb=(0, 0, 1), sr=(16, 0), sl=(4, 0), tl=10, tr=30),
        P(.40, bac=(.0, -.27, -.29), bacr=(20, 0, 24), pet=(38, 2, 46), tes=(6, 0, 4), r=(.04, -.86, -.50, 1.), rb=(-.2, 0, 1), l=(.34, .70, .66, 1.), lb=(0, .5, 1), sr=(0, 12), sl=(6, -4), tl=0, tr=20),
        P(.60, bac=(.0, -.17, -.37), bacr=(21, 0, 30), pet=(40, 3, 56), tes=(6, 0, 2), r=(.12, -.84, -.52, 1.), rb=(-.2, 0, 1), l=(.36, .68, .68, 1.), lb=(0, .5, 1), tr=26),
        P(1, bac=(.02, -.04, -.24), bacr=(8, 0, 70), pet=(14, 0, 112), tes=(2, 0, 28), r=(.30, -.94, .02, 1.), rb=(-.2, 0, 1), l=(-.10, .99, .10, 1.), lb=(0, 0, 1), sr=(2, 6), sl=(2, 0), tr=0)],
        [Passo(.18, .39, .10, -1.05, 4, .14, .8)], [Passo(.02, .20, -.14, -.04, -54, .06, .6)], (.22, .72), dict(r=[(.22, .66)], l=[(.24, .60)]))
    # 3: di schiena, raccolto sulla gamba dietro; il piede destro entra lunghissimo e la destra si srotola di rovescio, tutta tesa, con l'altra opposta. Poi si alza con le due lame dietro la testa
    m('attacco3', [P(.16, bac=(.02, -.02, -.33), bacr=(12, 0, 78), pet=(24, 0, 122), tes=(4, 0, 34), r=(.80, -.55, -.10, .86), rb=(0, 0, 1), l=(-.15, .95, -.10, .98), lb=(0, 0, 1), gor=(-.5, -.2, -.8)),
        P(.40, bac=(.0, -.30, -.27), bacr=(10, 0, 34), pet=(16, 2, 66), tes=(3, 0, 10), r=(-.16, -.98, .10, 1.), rb=(-.1, 0, 1), l=(.02, .97, -.26, 1.), lb=(0, 0, 1), sr=(4, 10), gor=(-.7, .3, -.6), tl=16),
        P(.58, bac=(.0, -.17, -.29), bacr=(10, 0, 28), pet=(14, 2, 54), tes=(3, 0, 8), r=(-.30, -.94, .14, 1.), rb=(-.1, 0, 1), l=(.06, .97, -.22, 1.), lb=(0, 0, 1)),
        P(1, bac=(.0, -.06, -.09), bacr=(-4, 0, -30), pet=(-14, 0, -52), tes=(-5, 0, -6), r=(-.40, .34, .85, 1.14), rb=(-.1, 1, .1), rk=.7, l=(.34, .42, .88, 1.14), lb=(.1, 1, .1), lk=.7, sr=(18, 0), sl=(18, 0), gor=(-.8, -.3, -.2), gol=(.7, -.6, -.2), tr=14, tl=14)],
        [Passo(.64, .92, .12, -.66, 12, .06, .5)], [Passo(.10, .39, -.12, -1.42, -14, .10, .9)], (.20, .64), dict(r=[(.20, .62)], l=[(.24, .58)]))
    # 4: da tutto alto salta e cade nell'affondo più lungo, e si ferma: una lama bassa davanti, l'altra alta e lontana dietro. Poi si accuccia e gira sul piede davanti spazzando vicino a terra
    m('attacco4', [P(.16, bac=(.0, -.04, .05), bacr=(-4, 0, -26), pet=(-14, 0, -46), tes=(-4, 0, -4), r=(-.42, .30, .86, 1.22), rb=(-.1, 1, .3), l=(.16, .20, .97, 1.22), lb=(.1, 1, .3), tl=30, tr=20),
        P(.40, bac=(.0, -.27, -.31), bacr=(20, 0, 18), pet=(38, 2, 40), tes=(6, 0, 4), r=(-.02, -.90, -.42, 1.), rb=(-.2, 0, 1), l=(.32, .72, .62, 1.), lb=(0, .5, 1), sr=(0, 12), sl=(6, -4), gor=(-.7, .3, -.6), gol=(.7, .2, -.6), tl=0, tr=20),
        P(.62, bac=(.0, -.16, -.40), bacr=(21, 0, 24), pet=(40, 3, 48), tes=(6, 0, 2), r=(.04, -.89, -.45, 1.), rb=(-.2, 0, 1), l=(.34, .70, .64, 1.), lb=(0, .5, 1), tr=26, yl=0),
        P(.78, bac=(.05, -.34, -.50), bacr=(18, 0, 100), pet=(34, 0, 128), tes=(6, 0, 60), r=_gz(128, -.60, -.72, -.30, .95), rb=(0, 0, 1), l=_gz(128, .95, .10, -.20, 1.), lb=(0, 0, 1), yl=70, tr=0),
        P(1, bac=(.05, -.36, -.50), bacr=(16, 0, 236), pet=(30, 0, 262), tes=(6, 0, 250), r=_gz(262, -.90, -.35, -.28, 1.), rb=(0, 0, 1), l=_gz(262, .92, .20, -.20, 1.), lb=(0, 0, 1), yl=210, tl=24)],
        [Passo(.08, .39, .10, -1.14, 0, .18, .8)], [Passo(.04, .34, -.14, -.12, -54, .14, .6), Passo(.58, .80, -.34, -1.22, 110, .05, .5), Passo(.80, 1.02, .10, -.72, 250, .05, .5)], (.20, 1.), dict(r=[(.20, .60), (.70, 1.)], l=[(.24, .56), (.70, 1.)]), fineg=360)
    # 5: finisce il giro alzandosi tutto, le due lame in cielo a V; ricade in affondo con le lame incrociate davanti, le apre ai fianchi e resta fermo, larghissimo
    m('attacco5', [P(.07, bac=(.02, -.34, -.40), bacr=(10, 0, -86), pet=(18, 0, -78), tes=(4, 0, -60), r=(-.20, .90, -.05, 1.), rb=(0, 0, 1), l=(.30, -.92, -.05, 1.), lb=(0, 0, 1)),
        P(.16, bac=(.0, -.12, .02), bacr=(-5, 0, -58), pet=(-14, 0, -64), tes=(-8, 0, -20), r=(-.34, .42, .90, 1.28), rb=(.7, .6, .4), l=(.22, -.58, .80, 1.1), lb=(.7, .3, .4), sr=(18, 0), sl=(18, 0), gor=(-.7, .0, -.6), gol=(.7, .0, -.6), tl=30, tr=30),
        P(.25, bac=(.0, -.08, .10), bacr=(-6, 0, -48), pet=(-16, 0, -56), tes=(-8, 0, -14), r=(-.28, .40, .90, 1.28), rb=(.7, .6, .4), l=(.22, -.42, .90, 1.28), lb=(.7, .3, .4), sr=(18, 0), sl=(18, 0), tl=34, tr=34, gor=(-.7, .0, -.6), gol=(.7, .0, -.6)),
        P(.40, bac=(.0, -.20, -.30), bacr=(18, 0, -6), pet=(34, 0, -10), tes=(6, 0, 0), r=(.26, -.92, -.22, .94), rb=(.6, 0, .7), rk=.88, l=(-.16, -.94, -.16, .94), lb=(-.6, 0, .7), lk=.88, sr=(0, 12), sl=(0, 12), tl=0, tr=14),
        P(.62, bac=(.0, -.08, -.39), bacr=(12, 0, -30), pet=(22, 0, -46), tes=(4, 0, -6), r=(-.55, .74, -.32, 1.), rb=(-.2, .3, 1), l=(.45, -.84, -.30, 1.), lb=(.2, -.2, 1), sr=(0, -4), sl=(0, 6)),
        P(1, bac=(.0, -.06, -.38), bacr=(11, 0, -34), pet=(20, 0, -52), tes=(4, 0, -6), r=(-.52, .76, -.34, 1.), rb=(-.2, .3, 1), l=(.42, -.86, -.30, 1.), lb=(.2, -.2, 1))],
        [Passo(.08, .385, .11, -1.55, 0, .26, .9)], [Passo(.12, .41, -.15, -.45, -64, .22, .8)], (.10, .66), dict(r=[(.26, .64)], l=[(.26, .64)]))
    for n, u in dict(attacco1=.37, attacco2=.38, attacco3=.38, attacco4=.38, attacco5=.38).items(): M[n].eventi.append((u, 'passo'))
def abilita(M):
    """I gesti delle abilità dei pugnali: tempi della simulazione (gioco/azioni.ts), corpo nostro, la stessa lingua della serie. Partono e tornano in guardia."""
    def m(n, d, pose, l=(), r=(), scia=(.2, .9), tagli=None, colpo=.5, coda=CODA, extra=None, gi=0, passi=(), **k):
        G = lambda k_: (PG[k_][0], PG[k_][1], PG[k_][2] + gi); a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2
        piedi = dict(l=[PG['l'], *l, Passo(q, b, *G('l'), .06, .5)], r=[PG['r'], *r, Passo(a, q + .02 / d, *G('r'), .06, .5)])
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0, tl=0, tr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        yy = {y: pose[-1][1][y] for y in ('yl', 'yr') if pose[-1][1].get(y)}; g.update(yy); [setattr(piedi[y[1]][-1], 'g', piedi[y[1]][-1].g - v) for y, v in yy.items()]
        x = Mossa(n, d, [*larghe([*([pronta()] if k.pop('guardia', True) else []), *pose]), T(1 + coda * .92 / d, **g)], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (colpo, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.2, extra=extra, **k); x.morbido = .0085; x.tagli = tagli; M[n] = x
    GU = dict(gor=(-.7, .2, -.6), gol=(.7, .2, -.6))
    # Lame Gemelle: raccolto di schiena, la destra sale di rovescio in affondo, la sinistra taglia largo, poi una ruota in volo con le braccia aperte; atterra nell'affondo basso, una lama davanti e l'altra alta dietro
    m('lame_gemelle', .80, [P(.165, bac=(.02, .02, -.36), bacr=(16, 0, 34), pet=(34, 0, 76), tes=(6, 0, 10), r=(.42, -.74, -.46, .84), rb=(.3, 0, 1), l=(.20, .92, -.20, .98), lb=(0, 0, 1), **GU),
        P(.313, bac=(.0, -.20, -.18), bacr=(6, 0, 14), pet=(6, 0, 26), tes=(2, 0, 4), r=(-.26, -.86, .52, 1.), rb=(-.2, 0, 1), l=(.36, .92, -.12, 1.), lb=(0, 0, 1), sr=(8, 10), tr=20),
        P(.438, bac=(-.02, -.18, -.16), bacr=(5, 0, -34), pet=(6, 0, -62), tes=(2, 0, -6), r=(-.42, .82, .40, 1.), rb=(0, .3, 1), l=(.10, -.99, .06, 1.), lb=(.1, 0, 1), sl=(4, 10)),
        P(.52, bac=(.0, -.10, -.18), bacr=(3, 0, 30), pet=(6, 0, 34), tes=(2, 0, 10), r=(-.45, -.85, .10, 1.), rb=(0, 0, 1), l=(.70, .68, .10, 1.), lb=(0, 0, 1), zl=0, zr=0),
        P(.60, bac=(.0, -.10, .02), bacr=(0, 0, 80), pet=(0, 0, 88), tes=(0, 0, 40), r=(.10, -1, .10, 1.), rb=(1, 0, 0), l=(.10, 1, .10, 1.), lb=(1, 0, 0), zl=.20, zr=.16),
        P(.84, bac=(.0, -.10, .02), bacr=(0, 0, 92), pet=(0, 0, 94), tes=(0, 0, 60), r=(.10, -1, .16, 1.), rb=(1, 0, 0), l=(.10, 1, .16, 1.), lb=(1, 0, 0), zl=.20, zr=.20),
        P(.93, bac=(.02, -.10, -.26), bacr=(12, 0, 66), pet=(24, 0, 64), tes=(4, 0, 16), r=(-.14, -.95, -.20, 1.), rb=(0, 0, 1), l=(.45, .74, .50, 1.), lb=(0, .4, 1), zl=0, zr=0),
        P(1.04, bac=(.02, -.09, -.36), bacr=(16, 0, 46), pet=(32, 0, 52), tes=(4, 0, 4), r=(-.12, -.90, -.40, 1.), rb=(-.2, 0, 1), l=(.42, .68, .60, 1.), lb=(0, .5, 1), tl=20)],
        [Passo(.18, .30, .14, -.52, 8, .06, .7), Passo(.50, .60, .06, .44, 88, .05, .3), Passo(.86, .94, .16, .50, 66, .03, .3)], [Passo(.04, .16, -.14, .40, -50, .04, .6), Passo(.48, .60, .02, -.58, 88, .06, .3), Passo(.84, .93, -.10, -.60, 8, .03, .3)],
        (.20, .92), dict(r=[(.22, .37), (.53, .93)], l=[(.34, .49), (.54, .93)]), .313, extra=acrobazia('x', 360, .56, .56, .89), passi=(.30, .93))
    # Passo d'Ombra: ricompare rasoterra con le lame tese dietro, poi tutto il corpo si distende in affondo e le due lame salgono insieme fino in cielo
    m('passo_ombra', .35, [P(0, bac=(.0, .04, -.50), bacr=(30, 0, -8), pet=(60, 0, -14), tes=(-4, 0, 0), r=(-.50, .82, -.28, 1.), rb=(0, 0, 1), l=(.54, .78, -.32, 1.), lb=(0, 0, 1), **GU),
        P(.36, bac=(.0, -.12, -.46), bacr=(28, 0, -4), pet=(56, 0, -6), tes=(-2, 0, 0), r=(-.66, -.42, -.50, 1.), rb=(0, -.3, 1), l=(.68, -.38, -.50, 1.), lb=(0, -.3, 1)),
        P(.66, bac=(.0, -.30, -.24), bacr=(14, 0, 4), pet=(22, 0, 6), tes=(0, 0, 0), r=(-.12, -.98, .02, 1.), rb=(0, 0, 1), l=(.16, -.98, -.08, 1.), lb=(0, 0, 1), sr=(0, 12), sl=(0, 12), tl=20),
        P(1, bac=(.0, -.30, -.13), bacr=(0, 0, 10), pet=(-10, 0, 16), tes=(-6, 0, 0), r=(-.20, -.46, .88, 1.1), rb=(0, .3, 1), l=(.26, -.52, .82, 1.1), lb=(0, .3, 1), sr=(16, 0), sl=(14, 0), tl=30, tr=20),
        P(1.35, bac=(.0, -.20, -.12), bacr=(4, 0, -6), pet=(2, 0, -14), tes=(0, 0, 0), r=(-.86, .20, .30, 1.), rb=(0, 0, 1), l=(.84, -.36, .28, 1.), lb=(0, 0, 1), tl=10, tr=0)],
        [Passo(-.02, .0, .17, .10, 14, .0, .3)], [Passo(-.02, .0, -.17, -.42, -8, .0, .3), Passo(.20, .62, -.10, -.76, -4, .07, .5)], (.30, 1.), dict(r=[(.34, .99)], l=[(.36, .99)]), .66, passi=(.6,), guardia=False)
    # Pioggia di Lame: si raccoglie, capriola in volo tutto chiuso, poi le braccia si spalancano mentre le lame partono, atterra basso, giro intero con le braccia tese e chiude in ginocchio larghissimo
    m('pioggia_lame', 1.15, [P(.10, bac=(.0, -.02, -.40), bacr=(22, 0, 0), pet=(46, 0, 0), tes=(0, 0, 0), r=(-.45, .86, -.06, 1.), rb=(0, 0, 1), l=(.45, .86, -.06, 1.), lb=(0, 0, 1), zl=0, zr=0, **GU),
        P(.19, bac=(.0, -.08, .06), bacr=(-6, 0, 0), pet=(-14, 0, 0), tes=(-4, 0, 0), r=(-.40, -.22, .90, 1.1), rb=(0, .5, 1), l=(.40, -.22, .90, 1.1), lb=(0, .5, 1), sr=(14, 0), sl=(14, 0), zl=.02, zr=.02),
        P(.27, bac=(.0, -.08, .0), bacr=(34, 0, 0), pet=(60, 0, 0), tes=(26, 0, 0), r=(-.42, -.50, -.62, .62), rb=(-.6, -.5, .5), rk=.75, l=(.42, -.50, -.62, .62), lb=(.6, -.5, .5), lk=.75, sr=(0, 8), sl=(0, 8), zl=.46, zr=.46),      # in volo ci si chiude: per questo si gira svelti
        P(.37, bac=(.0, -.08, .0), bacr=(32, 0, 0), pet=(52, 0, 0), tes=(24, 0, 0), r=(-.80, -.40, -.20, .82), rb=(-.2, -.5, .8), rk=.85, l=(.80, -.40, -.20, .82), lb=(.2, -.5, .8), lk=.85, zl=.44, zr=.42),
        P(.45, bac=(.0, -.08, .0), bacr=(24, 0, 0), pet=(36, 0, 0), tes=(16, 0, 0), r=(-.94, -.08, .30, 1.), rb=(0, -.4, .9), l=(.94, -.08, .30, 1.), lb=(0, -.4, .9), sr=(6, 0), sl=(6, 0), zl=.28, zr=.24),
        P(.53, bac=(.0, -.08, -.24), bacr=(16, 0, 0), pet=(30, 0, 8), tes=(4, 0, 0), r=(-.80, -.45, .05, 1.), rb=(0, 0, 1), l=(.80, -.45, .05, 1.), lb=(0, 0, 1), zl=0, zr=0),
        P(.60, bac=(.0, -.08, -.34), bacr=(14, 0, 14), pet=(26, 0, 36), tes=(2, 0, 10), r=(-.25, -.95, -.10, 1.), rb=(0, 0, 1), l=(.45, .88, .12, 1.), lb=(0, 0, 1), yr=0),
        P(.70, bac=(.0, -.08, -.14), bacr=(4, 0, -110), pet=(8, 0, -126), tes=(0, 0, -96), r=_gz(-126, -.90, -.30, .22, .92), rb=(0, 0, 1), l=_gz(-126, .90, -.20, -.32, .80), lb=(0, 0, 1), yr=-110),
        P(.80, bac=(.0, -.08, -.08), bacr=(0, 0, -238), pet=(0, 0, -252), tes=(0, 0, -270), r=_gz(-252, -.93, -.12, .36, .96), rb=(0, 0, 1), l=_gz(-252, .88, -.30, -.40, .78), lb=(0, 0, 1), yr=-235),
        P(.90, bac=(.0, -.05, -.32), bacr=(8, 0, -350), pet=(16, 0, -372), tes=(4, 0, -360), r=_gz(-372, -.92, .25, .10, 1.), rb=(0, 0, 1), l=_gz(-372, .90, -.30, .0, 1.), lb=(0, 0, 1), yr=-330),
        P(1.0, bac=(.0, -.02, -.47), bacr=(10, 0, -386), pet=(24, 0, -404), tes=(0, 0, -370), r=(-.62, .74, .24, 1.), rb=(0, .2, 1), l=(.40, -.90, -.10, 1.), lb=(0, 0, 1), yr=-352),
        P(1.12, bac=(.0, -.02, -.46), bacr=(10, 0, -384), pet=(22, 0, -402), tes=(-2, 0, -368), r=(-.60, .76, .24, 1.), rb=(0, .2, 1), l=(.38, -.91, -.10, 1.), lb=(0, 0, 1), yr=-352)],
        [Passo(.05, .14, .14, -.28, 6, .04, .3), Passo(.42, .52, .18, -.38, 10, .0, .3), Passo(.58, .92, .15, -.52, -358, .26, .8)], [Passo(.03, .13, -.14, .18, -20, .04, .3), Passo(.42, .52, -.16, .12, -14, .0, .3)],
        (.20, .95), dict(r=[(.22, .52), (.58, .94)], l=[(.22, .52), (.58, .94)]), .26, extra=acrobazia('x', 360, .62, .19, .52), gi=-360, passi=(.53, .92))
    # Velo della Notte: si raccoglie basso con le lame incrociate davanti al viso, poi si alza sulle punte e le lame si aprono ai fianchi
    m('velo_notte', .50, [P(.30, bac=(.0, .02, -.34), bacr=(12, 0, 0), pet=(30, 0, 0), tes=(8, 0, 0), r=(.36, -.90, .10, .72), rb=(.6, 0, .9), rk=.75, l=(-.36, -.90, .0, .72), lb=(-.6, 0, .9), lk=.75, gor=(-.8, .1, -.6), gol=(.8, .1, -.6)),
        P(.75, bac=(.0, -.01, .02), bacr=(-2, 0, 0), pet=(-6, 0, 0), tes=(-4, 0, 0), r=(.26, -.72, .62, .80), rb=(.7, 0, .8), rk=.8, l=(-.26, -.72, .54, .80), lb=(-.7, 0, .8), lk=.8, tl=26, tr=26),
        P(1.15, bac=(.0, .0, -.12), bacr=(5, 0, -20), pet=(8, 0, -26), tes=(2, 0, -4), r=(-.78, .12, -.55, 1.), rb=(-.3, 0, 1), l=(.76, -.40, -.50, 1.), lb=(.3, 0, 1), tl=0, tr=0)],
        [Passo(.0, .28, .17, -.30, 10, .04, .5)], [Passo(.0, .28, -.17, .22, -30, .04, .5)], (.8, 1.), None, .75)
    # Veleno Lunare: raccolto, la destra passa lunga sull'altra lama; poi si apre tutto, una lama in cielo dietro e l'altra bassa verso il nemico
    m('veleno_lunare', .50, [P(.26, bac=(.0, .02, -.28), bacr=(12, 0, 20), pet=(28, 0, 40), tes=(8, 0, 4), r=(.55, -.80, .10, .74), rb=(.2, 0, 1), rk=.8, l=(-.02, -.99, -.10, .80), lb=(-.5, 0, .8), lk=.8, gor=(-.8, .1, -.5), gol=(.7, .3, -.6)),
        P(.62, bac=(-.01, -.06, -.12), bacr=(3, 0, -14), pet=(4, 0, -26), tes=(2, 0, -8), r=(-.50, -.74, .46, 1.), rb=(-.2, 0, 1), l=(.24, -.96, -.14, .94), lb=(0, 0, 1)),
        P(1, bac=(-.02, -.02, -.14), bacr=(2, 0, -36), pet=(-6, 0, -62), tes=(2, 0, -10), r=(-.46, .52, .72, 1.08), rb=(0, .4, 1), l=(.20, -.90, -.38, 1.), lb=(0, 0, 1), sr=(10, 0), tr=16)],
        [], [], (.40, 1.), dict(r=[(.36, .98)]), .62)
    # Lama Volante: braccio disteso indietro e in alto, passo lungo, e la mano scatta avanti; l'altra vola dietro
    m('lama_volante', .40, [P(.28, bac=(-.02, .08, -.10), bacr=(-2, 0, -48), pet=(-10, -4, -84), tes=(0, 0, -8), r=(-.26, .76, .60, 1.), rb=(0, .4, 1), l=(.14, -.98, .16, 1.), lb=(0, 0, 1), gor=(-.8, .3, -.3), gol=(.7, .2, -.6), tr=16),
        P(.62, bac=(.0, -.24, -.26), bacr=(12, 0, 16), pet=(24, 2, 38), tes=(2, 0, 2), r=(-.02, -.99, .10, 1.), rb=(0, 0, 1), l=(.40, .90, .16, 1.), lb=(0, 0, 1), sr=(0, 12), tr=24),
        P(.92, bac=(.01, -.22, -.31), bacr=(14, 0, 24), pet=(30, 3, 54), tes=(2, 0, 4), r=(.22, -.90, -.36, 1.), rb=(0, 0, 1), l=(.34, .90, .28, 1.), lb=(0, .2, 1), tr=28)],
        [Passo(.22, .60, .13, -.74, 2, .10, .8)], [], (.40, .84), dict(r=[(.38, .84)]), .62, passi=(.60,))
def ritocca(M):
    X = ('md', 'ml', 'lama', 'lamas'); A = lambda F, **k: {x: F[x] for x in X} | k; mossa = {x: _mondo((16, 0, 0), (-4, 22, 30), (-4, 22, 30), apri=.40, lungo=.85)[x] for x in X}
    for n, m in M.items():
        if not n.startswith(('arresto', 'ferma_')): continue
        F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; W = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)       # frenando le braccia si aprono larghe, poi tornano al loro posto passando appena oltre
        braccia(m, [T(0, **mossa), T(.30, md=W('md', -.14, .02, .14), ml=W('ml', .14, .0, .12), lama=norm(V(*F['lama']) + V(-.35, 0, .10)), lamas=norm(V(*F['lamas']) + V(.35, 0, .10))), T(.58, md=W('md', -.05, -.03, .04), ml=W('ml', .05, -.03, .03)), T(.80, **A(F, md=W('md', .01, .0, -.02), ml=W('ml', .0, .0, -.02))), T(1.0, **A(F))], gor=F['gor'], gol=F['gol'], pugno=1)
    def arti(n, *pose):      # braccia nuove su un corpo che c'è già: (quando, destra, sinistra)
        m = M[n]; f = m.can['bac'][0][-1] / m.durata; L = [pronta()]
        for t, r, l in pose: x = P(t, pet=tuple(m._v('pet', np.array([t * m.durata]))[0]), r=r, l=l); x[1].pop('pet'); x[1]['pet'] = tuple(m._v('pet', np.array([t * m.durata]))[0]); L.append(x)
        L = larghe(L) + [T(f, **{x: GUARDIA[x] for x in (*X, 'gor', 'gol')})]; braccia(m, [(t, {k: v for k, v in d.items() if k in (*X, 'gor', 'gol')}) for t, d in L], pugno=1)
    # schivata: scivola rasoterra con le due lame tese, una davanti e una dietro; salto: in aria le braccia si aprono come ali
    arti('schivata', (.24, (-.34, .86, -.30, 1.), (.22, -.90, -.34, 1.)), (.62, (-.36, .84, -.28, 1.), (.24, -.90, -.34, 1.)))
    arti('salto', (.12, (-.50, .50, -.70, .9), (.45, -.50, -.72, .9)), (.36, (-.80, .52, .22, 1.), (.78, -.55, .24, 1.)), (.66, (-.78, .50, .34, 1.), (.76, -.52, .36, 1.)), (.84, (-.55, .55, -.55, .95), (.45, -.65, -.55, .95)))
    # colpito: le mani restano chiuse sulle lame e seguono il petto; si aprono con il colpo, la sinistra torna un attimo dopo la destra
    G0 = eul(V(*GUARDIA['pet']))
    for n, k in (('colpito', 1.), ('colpito_dietro', .8), ('colpito_sinistra', .9), ('colpito_destra', .9), ('colpito_forte', 1.4)):
        m = M[n]; f = m.can['bac'][0][-1] / m.durata; tempi = (.12, .27, .50, .76, 1.02) if n == 'colpito_forte' else (.20, .46, .85)
        if n in ('colpito', 'colpito_forte'): tt, vv = m.can['bac']; m.can['bac'] = (tt, [V(v[0], v[1] * (.55 if v[1] > 0 else 1), v[2] - (.05 if v[1] > .05 else 0)) for v in vv])      # la guardia è più lunga di quella di prima: il busto arretra meno, o il piede davanti si staccherebbe
        def q(t, a, b):
            R = eul(m._v('pet', np.array([t * m.durata]))[0]) @ G0.T; g = {x: V(*GUARDIA[x]) for x in X}
            return T(t, md=R @ (g['md'] + V(-.10, -.06, .12) * a), lama=norm(R @ (g['lama'] + V(-.30, .0, .30) * a)), ml=R @ (g['ml'] + V(.10, .06, .12) * b), lamas=norm(R @ (g['lamas'] + V(.10, .0, .30) * b)))
        A_ = {3: (1, .75, .2), 5: (.7, 1, .8, .4, .1)}[len(tempi)]; B_ = {3: (.8, 1, .35), 5: (.5, 1, 1, .6, .2)}[len(tempi)]
        braccia(m, [T(0, **A(GUARDIA)), *(q(t, a * k, b * k) for t, a, b in zip(tempi, A_, B_)), T(f, **A(GUARDIA))], gor=GUARDIA['gor'], gol=GUARDIA['gol'], pugno=1)
def tutte():
    passo, corsa, R0 = mv.passo, mv.corsa, mv.Registrata; tenuti = {k: getattr(mv, k) for k in ('FERMO', 'GUARDIA', 'PG', 'PF', 'riposo', 'allerta')}
    def registrata(nome, *a, **k):      # a terra le due lame si stendono lungo il suolo, o le punte ci finirebbero dentro
        if nome == 'caduta': k['mondo'] = {**k['mondo'], 'lamas': [(.12, None), (.20, (.45, -.84, .30)), (.28, (.46, -.84, .26)), (.32, (.48, -.84, .22)), (.45, (.55, -.82, .14)), (.50, (.60, -.76, .24)), (.60, (.56, -.66, .50)), (.72, (.50, -.58, .64)), (.80, (.50, -.80, .35)), (.93, None)]}
        if nome == 'morte': S_ = lambda L: [(t, v and (-v[0], *v[1:])) for t, v in L]; w = k['mondo']; k['mondo'] = {**w, 'lamas': S_(w['lama']), 'ml': S_(w['md']), 'gol': S_(w['gor'])}      # il braccio sinistro fa lo stesso del destro
        return R0(nome, *a, **k)
    mv.Registrata = registrata
    for k in tenuti: setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: cammina(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, **k: corre(lambda *a: corsa(*a, **k))(p, u, t); M = {m.nome: m for m in mv.tutte() if m.nome not in VIA}; colpi(M); ritocca(M); abilita(M); mv.Registrata, mv.passo, mv.corsa = R0, passo, corsa
    for k, v in tenuti.items(): setattr(mv, k, v)
    return list(M.values())
