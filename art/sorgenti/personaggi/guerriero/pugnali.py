"""Le mosse del Ninja con due pugnali. Lo scheletro, i passi di corsa e camminata, le frenate, i colpi subiti e i tempi della simulazione sono quelli di movimenti.py; qui cambiano corpo, braccia e attacchi.
Tutte e due le mani tengono il ferro alla rovescia: la lama esce dal mignolo e, col braccio lungo il fianco, guarda indietro e in basso. Così fermo, camminata e corsa sono quelle di una persona normale e le due lame si leggono sempre.
La serie sale e scende (docs/37): taglio alto che cade, tutte e due le braccia aperte in piedi, salto e doppio taglio fino a terra, giro in volo col ginocchio al petto, tuffo su una gamba sola e ultimo taglio largo tornando su. Il busto gira ogni volta da spalla a spalla.
Come si scrive una posa: r / l = (verso della mano dalla spalla, x y z nel mondo, quanto è steso il braccio da 0 a 1); rb / lb = da che parte esce la lama. Il resto lo fa posa()."""
import math
import numpy as np
import movimenti as mv
from movimenti import V, T, Passo, Mossa, con, eul, norm, liscio, urto
ELSA, LAMA, COPPIA, COPPIA_R = .0, 0., -1, -1      # niente presa a due mani; -1: la lama esce dal lato del mignolo, a sinistra e a destra
# ritmi in un posto solo, secondi: durata dei cinque colpi base (docs/19) e frazione dell'istante forte (packages/sim: 0,40 dell'intervallo). In gioco si allungano o stringono sull'intervallo vero, 1 / 2,35 = 0,43 s
RITMI = dict(attacco1=(.42, .40), attacco2=(.42, .40), attacco3=(.50, .40), attacco4=(.50, .40), attacco5=(.70, .40))
CODA = .42
ARRIVA = (.108, .965)            # il braccio si distende davvero: qui niente gomiti sempre piegati
SP, STESO = .239, .655            # mezza larghezza delle spalle e distanza spalla-manico a braccio disteso
VIA = ('ruota_tempesta', 'carica_leone', 'fendente_sole', 'furia', 'colpo_spaccaguardia', 'urlo_guerra', 'pestone_sismico', 'lama_ardente', 'pelle_bronzo', 'spirito_indomito', 'affondo_ruggente')      # le abilità del Guerriero non servono a lui
def ferro(a, fuori, k=.50):
    """La lama rispetto al braccio: esce di lato dal pugno, un po' in avanti lungo il braccio, così il polso resta comodo."""
    a = norm(V(*a)); q = V(*fuori); q = q - a * (q @ a); return norm(norm(q) * math.sqrt(1 - k * k) + a * k)
def posa(**k):
    pet = k.get('pet', (0, 0, 0)); R = eul(V(*pet))
    for m, nm, nl, seg in (('r', 'md', 'lama', -1), ('l', 'ml', 'lamas', 1)):
        if m in k: v = k.pop(m); a = norm(V(*v[:3])); k[nm] = tuple(R @ V(seg * SP, 0, 0) + a * v[3] * STESO); k[nl] = tuple(ferro(a, k.pop(m + 'b'), k.pop(m + 'k', .50)))
    return k
def _gz(a, *v): return (*(mv.rz(math.radians(a)) @ V(*v[:3])), v[3])
def P(u, **k): return T(u, **posa(**k))
def pende(k, alza, gomito, fuori=7., apri=.16, lungo=.55):
    """Un braccio che dondola dalla spalla: alza = gradi in avanti dalla verticale, gomito = gradi di piega, fuori = gradi in fuori. Ritorna mano e lama nello spazio del petto: la lama segue l'avambraccio e guarda indietro."""
    seg = 1 if k == 'l' else -1; a, b, f = (math.radians(x) for x in (alza, alza + gomito, fuori)); su = V(seg * math.sin(f), -math.sin(a) * math.cos(f), -math.cos(a) * math.cos(f)); av = norm(V(seg * math.sin(f) * .55, -math.sin(b), -math.cos(b))); die = V(0, math.cos(b), -math.sin(b))
    return V(seg * SP, 0, 0) + su * .282 + av * .384, norm(die * math.sqrt(1 - lungo * lungo) + av * lungo + V(seg * apri, 0, 0))
def lungo_i_fianchi(p, r, l, **k):
    p['md'], p['lama'] = pende('r', *r, **k); p['ml'], p['lamas'] = pende('l', *l, **k); p['gor'], p['gol'] = V(-.30, .95, -.05), V(.30, .95, -.05)
def _mondo(pet, r, l, **k):
    q = {}; lungo_i_fianchi(q, r, l, **k); R = eul(V(*pet)); return {x: tuple(R @ q[x]) for x in ('md', 'ml', 'lama', 'lamas')} | dict(gor=(-.30, .95, -.05), gol=(.30, .95, -.05))
FERMO = dict(bac=(.050, .010, -.022), bacr=(-2, -4.5, 5), pet=(1, 3.5, 3), tes=(3, -1.5, -4), pugno=.9) | _mondo((1, 3.5, 3), (-1, 13, 9), (3, 11, 9))
PF = dict(l=(.150, .020, 24), r=(-.185, -.130, -20)); STA = dict(primo=-.9, altro=.8)
GUARDIA = dict(bac=(-.005, .020, -.105), bacr=(7, 0, -22), pet=(13, 0, -26), tes=(3, 0, -3), pugno=.9, tr=6, tl=6) | _mondo((13, 0, -26), (-14, 38, 20), (16, 46, 18), apri=.26, lungo=.50)      # pronto ma sciolto: gambe appena piegate, mani basse ai lati, lame che escono dalla sagoma
PG = dict(l=(.13, -.31, -2), r=(-.17, .19, -48))
def riposo(p, u, t):
    """Fermo: quasi dritto, peso su una gamba, braccia lungo i fianchi. Respira; a metà cambia appoggio, si guarda alle spalle e il pugnale destro fa un mezzo giro nella mano."""
    w = 2 * math.pi * u; s = math.sin(2 * w); e = math.sin(2 * w - .9); f = float(liscio(.34, .46, u) * (1 - liscio(.60, .74, u))); g = float(liscio(.40, .48, u) * (1 - liscio(.64, .77, u)))
    p['bac'] = p['bac'] + V(.010 * math.sin(w) - .040 * f, .006 * math.sin(w + 1.1), .003 * s); p['bacr'] = p['bacr'] + V(0, .8 * math.sin(w) + 4 * f, 1.2 * math.sin(w + .5) + 4 * f)
    p['pet'] = p['pet'] + V(-1.6 * s, -.6 * math.sin(w + .4) - 3 * g, 1.2 * math.sin(w + .9) + 9 * g); p['tes'] = p['tes'] + V(.8 * e, .6 * math.sin(w + 2), 2.4 * math.sin(w + 2.2) + 30 * g); p['sr'] = p['sr'] + V(2.0 * e, 0); p['sl'] = p['sl'] + V(2.0 * e, 0)
    lungo_i_fianchi(p, (-1 + 1.5 * math.sin(w + 1) + 5 * g, 13 + 1.5 * e + 16 * g, 9), (3 + 1.5 * math.sin(w + .4) - 3 * g, 11 + 1.5 * e, 9))
def allerta(p, u, t):
    """Guardia: mai fermo. Molleggia sugli avampiedi, il peso va da un piede all'altro, le mani respirano larghe."""
    w = 2 * math.pi * u; m = 5 * w; b = math.sin(m); r = math.sin(m - .9); a = math.sin(w); c = math.sin(2 * w + .6)
    p['bac'] = p['bac'] + V(.020 * c, .028 * a, .016 * b); p['bacr'] = p['bacr'] + V(1.6 * a, 1.6 * c, 3.0 * math.sin(2 * w + .4)); p['pet'] = p['pet'] + V(1.8 * r - 1.6 * a, 1.2 * c, 4.4 * math.sin(2 * w - .2)); p['tes'] = p['tes'] + V(-1.4 * r + 1.4 * a, .8 * c, -4.0 * math.sin(2 * w - .5))
    for k, s, f in (('md', -1, 0.), ('ml', 1, .9)): p[k] = p[k] + V(s * .016 * math.sin(m / 5 * 2 + f), .022 * math.sin(2 * w + f), .016 * math.sin(m - 1.1 - f))
    p['lama'] = p['lama'] + V(.10 * math.cos(2 * w + .5), 0, .10 * math.sin(2 * w + .5)); p['lamas'] = p['lamas'] + V(.10 * math.sin(2 * w), 0, .10 * math.cos(2 * w))
def cammina(f):
    """Camminata normale: le braccia dondolano dalla spalla al contrario delle gambe, il gomito si piega un poco quando vanno avanti, l'avambraccio arriva un attimo dopo."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; l = -math.cos(a - .30); e = -math.cos(a - .62); s2 = math.sin(2 * a - 1.1); p['tes'] = p['tes'] + V(-1, 0, 0)      # l 1 = braccio sinistro avanti
        lungo_i_fianchi(p, (2 - 21 * l, 13 - 9 * e, 7), (2 + 21 * l, 13 + 9 * e, 7)); p['sr'], p['sl'] = V(1.2 * s2, -8 * l), V(1.2 * s2, 8 * l); p['pugno'] = V(.9); p['rollio'] = p['rollio'] * 0
    return g
def corre(f):
    """Corsa lunga e sciolta: busto poco avanti, braccia che oscillano larghe dalla spalla, gomito piegato quasi ad angolo quando va avanti e più aperto quando va indietro. Le lame seguono l'avambraccio."""
    def g(p, u, t):
        f(p, u, t); a = 2 * math.pi * u; q = math.cos(a - .15); e = math.cos(a - .55); s2 = math.sin(2 * a - .9); p['bac'] = p['bac'] + V(0, 0, .030); p['bacr'] = p['bacr'] - V(6, 0, 0); p['pet'] = p['pet'] * V(1, .8, .85) - V(9, 0, 0); p['tes'] = p['tes'] - V(5, 0, 0)      # q 1 = braccio destro avanti
        lungo_i_fianchi(p, (-8 + 44 * q, 66 + 18 * e, 13), (-8 - 44 * q, 66 - 18 * e, 13), apri=.26, lungo=.34); p['sr'], p['sl'] = V(-2 + 2 * s2, 11 * q), V(-2 + 2 * s2, -11 * q); p['gor'], p['gol'] = V(-.45, .85, -.2), V(.45, .85, -.2); p['pugno'] = V(1.); p['rollio'] = p['rollio'] * 0
    return g
def colpi(M):
    D = {k: v[0] for k, v in mv.SPOSTA.items()}; prima = None
    def m(n, pose, l, r, scia, tagli, giri=0, **k):
        """fineg: gradi interi già fatti dalla mossa, da togliere perché i conti della prossima ripartano da zero."""
        nonlocal prima
        d, c = RITMI[n]; s = D[n]; fine = T(1 + CODA * .92 / d, **con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)); G = lambda k_: (PG[k_][0], PG[k_][1] - s, PG[k_][2]); a = 1 + .10 / d; b = 1 + .36 / d; q = (a + b) / 2; primo, dopo = ('r', 'l') if k.pop('destro', True) else ('l', 'r')
        piedi = dict(l=[mv.PG['l'], *l], r=[mv.PG['r'], *r]); gi = k.pop('fineg', 0)
        piedi[primo].append(Passo(a, q + .02 / d, *G(primo)[:2], G(primo)[2] + gi, .06, .5)); piedi[dopo].append(Passo(q, b, *G(dopo)[:2], G(dopo)[2] + gi, .05, .5))
        if gi: fine = T(fine[0], **{**fine[1], **{x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')}, **{x: tuple(V(*GUARDIA[x])) for x in ('md', 'ml', 'lama', 'lamas')}})
        x = Mossa(n, d, [*([T(0, **GUARDIA)] if prima is None else []), *pose, fine], piedi, coda=CODA, eventi=[(scia[0], 'scia_inizio'), (c, 'colpo'), (scia[1], 'scia_fine')], filo=0, insieme=True, da=(prima, 1.) if prima else None, guida=1.2, **k); x.morbido = .0085; x.tagli = tagli; M[n] = prima = x; x.giri = gi
        if prima is not None and x.viene:       # riparte da zero: i giri interi si tolgono, il perno del piede diventa la sua posizione
            y = M[x.viene[0]]; g0 = getattr(y, 'giri', 0)
            for c_ in ('bacr', 'pet', 'tes'): x.can[c_][1][0] = x.can[c_][1][0] - V(0, 0, g0)
            for k_ in 'lr': q0 = x.piedi[k_][0]; e = float(x.can['y' + k_][1][0][0]); x.piedi[k_][0] = (q0[0], q0[1], q0[2] + e - g0, q0[3]); x.can['y' + k_][1][0] = V(0.)
    def Rz(a, *v): w = mv.rz(math.radians(a)) @ V(*v[:3]); return (*w, *v[3:])
    # Il ritorno di ogni colpo è già la partenza del prossimo. Si sta fermi solo dopo il quinto
    # 1: si alza tutto col braccio destro sopra la testa e il busto girato indietro, poi il piede destro entra lungo e la lama cade in diagonale fino all'anca opposta
    m('attacco1', [P(.17, bac=(-.02, .0, .005), bacr=(0, 0, -44), pet=(-6, -4, -66), tes=(0, 0, -14), r=(-.42, .42, .80, .93), rb=(-.7, -.5, 0), l=(.22, -.95, .12, .95), lb=(.4, .2, -1), gor=(-.8, .3, -.3), gol=(.5, .3, -.8), sr=(12, 0), tr=26, tl=0),
        P(.29, bac=(-.01, -.06, -.08), bacr=(6, 2, -22), pet=(8, 0, -34), tes=(3, 0, -4), r=(-.45, -.45, .78, .98), rb=(-.8, .2, -.3), l=(.75, -.60, -.05, .92), lb=(.3, .2, -1), sr=(8, 4)),
        P(.40, bac=(.0, -.13, -.20), bacr=(12, 3, 6), pet=(24, 4, 6), tes=(4, 0, 4), r=(-.12, -.98, .02, 1.0), rb=(-.75, .0, -.5), l=(.95, .05, -.18, .92), lb=(.3, -.3, -.9), sr=(2, 10)),
        P(.50, bac=(.01, -.16, -.29), bacr=(15, 3, 24), pet=(31, 7, 36), tes=(4, 0, 6), r=(.42, -.72, -.55, .97), rb=(-.6, .0, -.7), l=(.80, .58, -.05, .95), lb=(.5, -.4, -.6)),
        P(.66, bac=(.02, -.15, -.32), bacr=(14, 3, 34), pet=(29, 8, 56), tes=(3, 0, 2), r=(.70, -.28, -.62, .90), rb=(-.3, .6, -.7), l=(.50, .85, .12, .97), lb=(.7, -.3, -.4), tl=14),
        P(1, bac=(.03, -.09, -.13), bacr=(6, 0, 42), pet=(8, 3, 72), tes=(1, 0, -6), r=(.80, -.42, .10, .80), rb=(.0, .5, -.9), l=(.42, .88, .20, .97), lb=(.7, -.2, -.5), sr=(0, 4), sl=(4, -4), tl=38)],
        [], [Passo(.05, .38, -.03, -.90, 6, .09, .8)], (.24, .60), dict(r=[(.24, .60)]))
    # 2: il busto si srotola tutto dall'altra parte, in piedi e lungo: di rovescio la destra, un attimo dopo la sinistra di dritto. Alla metà le due braccia sono aperte come ali
    m('attacco2', [P(.16, bac=(.03, -.08, -.11), bacr=(4, 0, 34), pet=(5, 2, 58), tes=(1, 0, -2), r=(.78, -.52, .12, .84), rb=(.0, .3, -.95), l=(.55, .80, .18, .97), lb=(.6, -.2, -.7), gor=(-.6, .2, -.7), gol=(.6, .3, -.6)),
        P(.29, bac=(.02, -.10, -.04), bacr=(2, 0, 18), pet=(2, 0, 28), r=(.40, -.90, .16, .95), rb=(.2, .0, -1), l=(.88, .42, .14, .98), lb=(.3, -.1, -.95)),
        P(.40, bac=(.0, -.11, .005), bacr=(0, 0, -4), pet=(-3, 0, -8), tes=(2, 0, 2), r=(-.42, -.90, .20, 1.0), rb=(.2, .0, -1), l=(.98, -.12, .10, 1.0), lb=(.2, .0, -1)),
        P(.50, bac=(-.01, -.11, .015), bacr=(-1, 0, -20), pet=(-5, 0, -36), tes=(2, 0, 4), r=(-.93, -.32, .22, 1.0), rb=(.0, .0, -1), l=(.72, -.68, .08, 1.0), lb=(.2, .0, -1)),
        P(.64, bac=(-.02, -.10, -.01), bacr=(0, 0, -32), pet=(-4, 0, -60), tes=(2, 0, 2), r=(-.80, .55, .22, 1.0), rb=(-.2, .0, -1), l=(.10, -.98, .06, .98), lb=(.1, .2, -1), tr=30),
        P(1, bac=(-.01, -.06, -.12), bacr=(4, 0, -14), pet=(-6, 0, -24), tes=(-4, 0, 0), r=(-.42, .38, .82, .92), rb=(-.6, -.6, .1), l=(.42, -.12, .90, .92), lb=(.7, -.5, .1), gor=(-.8, -.1, -.4), gol=(.8, -.1, -.4), sr=(16, 0), sl=(16, 0), tr=34, tl=20)],
        [Passo(.02, .37, .14, -.93, 4, .10, .8)], [], (.24, .66), dict(r=[(.24, .60)], l=[(.34, .68)]), destro=False)
    # 3: salto con le mani dietro la testa, poi il corpo si chiude e le due lame scendono fino alle ginocchia
    m('attacco3', [P(.10, bac=(.0, -.04, -.08), bacr=(2, 0, -8), pet=(-10, 0, -12), tes=(-6, 0, 0), r=(-.36, .36, .86, .94), rb=(-.7, -.5, 0), l=(.36, .30, .88, .94), lb=(.7, -.5, 0), sr=(18, 0), sl=(18, 0)),
        P(.24, bac=(.0, -.08, .13), bacr=(-4, 0, -2), pet=(-16, 0, -4), tes=(-4, 0, 0), r=(-.32, .40, .86, .97), rb=(-.8, -.4, 0), l=(.32, .40, .86, .97), lb=(.8, -.4, 0), tr=10, tl=30),
        P(.33, bac=(.0, -.13, .02), bacr=(8, 0, 0), pet=(12, 0, 0), tes=(2, 0, 0), r=(-.28, -.62, .72, 1.0), rb=(-.9, .0, -.2), l=(.28, -.62, .72, 1.0), lb=(.9, .0, -.2)),
        P(.40, bac=(.0, -.17, -.18), bacr=(16, 0, 0), pet=(34, 0, 0), tes=(4, 0, 0), r=(-.16, -.96, .02, 1.0), rb=(-.9, .0, -.3), l=(.16, -.96, .02, 1.0), lb=(.9, .0, -.3), sr=(4, 10), sl=(4, 10), gor=(-.8, .2, -.5), gol=(.8, .2, -.5)),
        P(.50, bac=(.0, -.17, -.40), bacr=(24, 0, 0), pet=(52, 0, 0), tes=(6, 0, 0), r=(-.30, -.55, -.75, 1.0), rb=(-.9, .3, .1), l=(.30, -.55, -.75, 1.0), lb=(.9, .3, .1), tl=26, tr=0),
        P(.66, bac=(.0, -.14, -.44), bacr=(24, 0, 2), pet=(50, 0, 4), tes=(2, 0, 0), r=(-.62, .30, -.66, .97), rb=(-.6, .5, .5), l=(.62, .30, -.66, .97), lb=(.6, .5, .5)),
        P(1, bac=(.0, -.08, -.30), bacr=(14, 0, 24), pet=(26, 2, 44), tes=(2, 0, 4), r=(.45, -.72, -.45, .80), rb=(-.2, .3, -.9), l=(.74, .62, -.05, .95), lb=(.6, -.2, -.6), sr=(0, 6), sl=(0, 0), tr=0, tl=34)],
        [Passo(.13, .45, .16, -.74, 18, .24, .9)], [Passo(.07, .40, -.15, -1.30, -4, .34, .8)], (.24, .60), dict(r=[(.25, .62)], l=[(.26, .62)]))
    # 4: giro intero in volo verso destra col ginocchio sinistro al petto; le braccia si spalancano e le lame tagliano a due altezze
    m('attacco4', [P(.12, bac=(.0, -.07, -.16), bacr=(6, 0, -34), pet=(8, 0, -40), tes=(2, 0, -10), r=Rz(-40, .10, -.95, -.10, .90), rb=(0, 0, -1), l=Rz(-40, .95, .20, -.10, .97), lb=(0, 0, -1), sr=(4, 0), sl=(4, 0), tl=0),
        P(.25, bac=(.0, -.08, .07), bacr=(-2, -3, -146), pet=(-4, -4, -164), tes=(0, 0, -124), r=Rz(-164, -.75, -.60, .22, 1.0), rb=(0, 0, -1), l=Rz(-164, .97, -.10, -.18, 1.0), lb=(0, 0, -1)),
        P(.40, bac=(.0, -.10, .11), bacr=(-3, -4, -254), pet=(-5, -5, -272), tes=(0, 0, -290), r=Rz(-272, -.92, -.20, .28, 1.0), rb=(0, 0, -1), l=Rz(-272, .97, -.05, -.24, 1.0), lb=(0, 0, -1)),
        P(.52, bac=(.0, -.10, .0), bacr=(2, 0, -324), pet=(4, -2, -342), tes=(2, 0, -350), r=Rz(-342, -.95, .22, .20, 1.0), rb=(0, 0, -1), l=Rz(-342, .86, -.48, -.16, 1.0), lb=(0, 0, -1)),
        P(.66, bac=(.0, -.09, -.15), bacr=(8, 0, -362), pet=(14, 0, -384), tes=(2, 0, -362), r=Rz(-384, -.86, .48, .06, .98), rb=(0, 0, -1), l=Rz(-384, .58, -.80, -.12, .96), lb=(0, .2, -1)),
        P(1, bac=(.0, -.06, -.05), bacr=(0, 0, -382), pet=(-8, -2, -398), tes=(-4, 0, -364), r=(-.40, .52, .74, .95), rb=(-.7, -.5, .0), l=(.34, -.88, .25, .93), lb=(.4, .2, -1), gor=(-.8, .1, -.4), gol=(.6, .2, -.7), sr=(14, 0), tl=22, tr=30),
        T(.08, yr=0, zr=0), T(.20, yr=-70, zr=.02), T(.30, yr=-165, zr=.14), T(.40, zr=.13), T(.50, yr=-120, zr=.0), T(.66, yr=0)],
        [Passo(.0, .50, .15, -.94, -348, .60, .8)], [Passo(.32, .66, -.16, -.46, -398, .10, .6)], (.18, .62), dict(r=[(.18, .60)], l=[(.18, .64)]), fineg=-360)
    # 5: lungo sulla punta con la lama in cielo, tuffo in avanti su una gamba sola con l'altra alzata dietro, poi si risale e la sinistra chiude con un taglio largo in piedi
    m('attacco5', [P(.12, bac=(.01, -.08, .045), bacr=(-4, 0, -26), pet=(-14, -4, -40), tes=(-6, 0, -4), r=(-.26, .34, .90, 1.0), rb=(-.8, -.4, 0), l=(.30, -.94, .15, .97), lb=(.4, .2, -1), sr=(20, 0), tl=30),
        P(.26, bac=(.01, -.18, .0), bacr=(10, 0, -12), pet=(12, 0, -20), tes=(0, 0, 0), r=(-.30, -.50, .82, 1.0), rb=(-.9, .1, -.2), l=(.90, -.40, .10, .97), lb=(.2, .2, -1)),
        P(.40, bac=(.0, -.27, -.20), bacr=(38, 0, 0), pet=(56, 0, 10), tes=(14, 0, 4), r=(-.08, -.98, -.12, 1.0), rb=(-.8, .0, -.4), l=(.62, .74, .30, 1.0), lb=(.5, -.3, .5), sr=(4, 12), tl=30, zl=0),
        P(.50, bac=(.0, -.27, -.27), bacr=(42, 0, 8), pet=(64, 4, 30), tes=(18, 0, 6), r=(.42, -.48, -.76, 1.0), rb=(-.7, .3, -.1), l=(.40, .78, .52, 1.0), lb=(.7, -.2, .3), zl=.16),
        P(.62, bac=(.0, -.20, -.22), bacr=(26, 0, 10), pet=(40, 3, 30), tes=(10, 0, 2), r=(.58, -.30, -.70, .92), rb=(-.4, .6, -.5), l=(.90, .36, .22, 1.0), lb=(.3, .0, -.9), zl=.04),
        P(.74, bac=(.0, -.13, -.10), bacr=(8, 0, -6), pet=(12, 0, -6), tes=(4, 0, 0), r=(-.30, -.60, -.70, .85), rb=(-.6, .4, -.6), l=(.80, -.58, .16, 1.0), lb=(.2, .0, -1), zl=0, tl=0),
        P(.86, bac=(.0, -.10, -.06), bacr=(2, 0, -26), pet=(2, 0, -44), tes=(2, 0, 0), r=(-.80, .20, -.52, .92), rb=(-.5, .4, -.7), l=(.0, -1.0, .10, 1.0), lb=(.1, .1, -1)),
        P(1, bac=(-.01, -.06, -.07), bacr=(3, 0, -36), pet=(4, 0, -62), tes=(2, 0, -4), r=(-.70, .55, -.40, .94), rb=(-.6, .1, -.6), l=(-.36, -.90, .0, .94), lb=(.0, .3, -1), sr=(0, 0), sl=(0, 6), tr=20)],
        [Passo(.20, .74, .16, -1.28, 6, .42, 1.)], [Passo(.10, .38, -.07, -1.42, -4, .14, .8)], (.26, .58), dict(r=[(.26, .60)], l=[(.64, .96)]))
    for n in RITMI: M[n].eventi.append((dict(attacco3=.40, attacco4=.50, attacco5=.38).get(n, .37), 'passo'))
def acrobazia(asse_, gradi, su, da, a, alto=.98):
    """Tutto il corpo gira intero attorno al bacino, in volo. asse_: 'x' = in avanti a capriola (o a ruota, se il busto è di fianco); gradi in tutto; su: metri di salto; da, a: quando."""
    def g(p, u, t):
        w = float(np.clip((u - da) / (a - da), 0, 1)); v = w + (liscio(0, 1, w) - w) * .45; R = mv.rx(math.radians(gradi * v)); c = V(*(np.array(p['bac'], float)[:2]), alto + float(p['bac'][2])); z = 4 * w * (1 - w); p['giro'] = (R, c, V(0, 0, su * z))
    return g
def abilita(M):
    """I gesti delle abilità dei pugnali: tempi della simulazione (gioco/azioni.ts), corpo nostro. Partono e tornano in guardia."""
    def m(n, d, pose, l=(), r=(), scia=(.2, .9), tagli=None, colpo=.5, coda=CODA, extra=None, gi=0, passi=(), **k):
        G = lambda k_: (PG[k_][0], PG[k_][1], PG[k_][2] + gi); a, b = 1 + .10 / d, 1 + .36 / d; q = (a + b) / 2
        piedi = dict(l=[PG['l'], *l, Passo(q, b, *G('l'), .06, .5)], r=[PG['r'], *r, Passo(a, q + .02 / d, *G('r'), .06, .5)])
        g = con(GUARDIA, sr=(0, 0), sl=(0, 0), yl=0, yr=0, zl=0, zr=0)
        if gi: g.update({x: tuple(V(*GUARDIA[x]) + V(0, 0, gi)) for x in ('bacr', 'pet', 'tes')})
        x = Mossa(n, d, [T(0, **GUARDIA), *pose, T(1 + coda * .92 / d, **g)], piedi, coda=coda, eventi=[(scia[0], 'scia_inizio'), (colpo, 'colpo'), (scia[1], 'scia_fine'), *((u, 'passo') for u in passi)], filo=0, insieme=True, guida=1.2, extra=extra, **k); x.morbido = .0085; x.tagli = tagli; M[n] = x
    # Lame Gemelle: raccolto, taglio di rovescio che sale, taglio largo di sinistra, poi una ruota in volo con le braccia aperte: le lame fanno il cerchio
    m('lame_gemelle', .80, [P(.15, bac=(.02, .0, -.33), bacr=(18, 0, 20), pet=(36, 4, 48), tes=(4, 0, 0), r=(.62, -.45, -.55, .85), rb=(-.2, .5, -.8), l=(.70, .70, -.10, .95), lb=(.6, -.2, -.6), gor=(-.6, .2, -.7), gol=(.6, .2, -.6)),
        P(.313, bac=(.0, -.08, -.06), bacr=(2, 0, -6), pet=(2, 0, -14), tes=(2, 0, 2), r=(-.45, -.82, .42, 1.0), rb=(.2, -.2, -1), l=(.95, .15, .0, 1.0), lb=(.2, 0, -1), tl=0, tr=20),
        P(.438, bac=(-.02, -.08, -.02), bacr=(0, 0, -30), pet=(-2, 0, -54), tes=(2, 0, 2), r=(-.70, .62, .30, 1.0), rb=(0, 0, -1), l=(.25, -.96, .10, 1.0), lb=(.1, .1, -1)),
        P(.52, bac=(.0, -.08, -.14), bacr=(3, 0, 30), pet=(6, 0, 34), tes=(2, 0, 10), r=(-.45, -.85, .10, 1.0), rb=(0, 0, -1), l=(.80, .55, .10, 1.0), lb=(0, 0, -1), zl=0, zr=0),
        P(.60, bac=(.0, -.10, .02), bacr=(0, 0, 80), pet=(0, 0, 88), tes=(0, 0, 40), r=(.10, -1, .10, 1.0), rb=(-1, 0, -.2), l=(.10, 1, .10, 1.0), lb=(-1, 0, .2), zl=.20, zr=.16),
        P(.84, bac=(.0, -.10, .02), bacr=(0, 0, 92), pet=(0, 0, 94), tes=(0, 0, 60), r=(.10, -1, .16, 1.0), rb=(-1, 0, -.2), l=(.10, 1, .16, 1.0), lb=(-1, 0, .2), zl=.20, zr=.20),
        P(.93, bac=(.02, -.08, -.22), bacr=(6, 0, 70), pet=(14, 0, 60), tes=(2, 0, 20), r=(-.30, -.94, .06, 1.0), rb=(-.3, 0, -1), l=(.65, .75, .22, 1.0), lb=(.3, 0, -1), zl=0, zr=0),
        P(1.02, bac=(.02, -.06, -.30), bacr=(9, 0, 48), pet=(20, 0, 34), tes=(2, 0, 4), r=(-.55, -.82, -.02, .98), rb=(-.3, .1, -1), l=(.82, .56, .24, 1.0), lb=(.3, .0, -1))],
        [Passo(.18, .40, .16, -.42, 10, .05, .7), Passo(.52, .60, .06, .44, 88, .05, .3), Passo(.86, .94, .12, .42, 62, .03, .3)], [Passo(.10, .30, -.10, -.55, -4, .08, .8), Passo(.50, .60, .02, -.58, 88, .05, .3), Passo(.84, .93, -.06, -.55, 30, .03, .3)],
        (.20, .92), dict(r=[(.22, .37), (.53, .93)], l=[(.34, .49), (.54, .93)]), .313, extra=acrobazia('x', 360, .42, .56, .89), passi=(.30, .93))
    # Passo d'Ombra: ricompare già rasoterra con le braccia aperte dietro, poi tutto il corpo si distende e le due lame salgono insieme
    m('passo_ombra', .35, [P(.02, bac=(.0, .04, -.50), bacr=(30, 0, -8), pet=(62, 0, -14), tes=(6, 0, 0), r=(-.72, .62, .16, 1.0), rb=(-.4, -.3, -.6), l=(.80, .52, .10, 1.0), lb=(.4, -.3, -.6), gor=(-.7, .2, -.4), gol=(.7, .2, -.4)),
        P(.36, bac=(.0, -.10, -.46), bacr=(28, 0, -4), pet=(58, 0, -6), tes=(4, 0, 0), r=(-.60, -.45, -.55, 1.0), rb=(-.6, .2, -.6), l=(.62, -.40, -.55, 1.0), lb=(.6, .2, -.6)),
        P(.66, bac=(.0, -.28, -.20), bacr=(14, 0, 4), pet=(22, 0, 6), tes=(0, 0, 0), r=(-.14, -.98, .10, 1.0), rb=(-.7, .1, -.6), l=(.20, -.97, .0, 1.0), lb=(.7, .1, -.6), tl=30),
        P(1, bac=(.0, -.26, -.05), bacr=(2, 0, 12), pet=(-8, 0, 20), tes=(-4, 0, 0), r=(.10, -.68, .72, 1.0), rb=(-.8, .0, -.45), l=(.05, -.74, .62, .96), lb=(.8, .0, -.45), sr=(12, 0), sl=(10, 0), tl=40),
        P(1.35, bac=(.0, -.22, -.08), bacr=(4, 0, 4), pet=(0, 0, 6), tes=(0, 0, 0), r=(-.70, -.50, .45, 1.0), rb=(-.4, .0, -.9), l=(.75, -.48, .38, 1.0), lb=(.4, .0, -.9))],
        [Passo(-.02, .0, .16, .10, 14, .0, .3)], [Passo(-.02, .0, -.16, -.42, -8, .0, .3), Passo(.20, .62, -.10, -.78, -4, .07, .8)], (.30, 1.), dict(r=[(.34, .99)], l=[(.36, .99)]), .66, passi=(.6,))
    # Pioggia di Lame: si raccoglie, capriola in volo con le braccia aperte mentre le lame partono, atterra basso, giro intero sulla punta e chiude in ginocchio con le braccia larghe
    m('pioggia_lame', 1.15, [P(.10, bac=(.0, -.02, -.38), bacr=(22, 0, 0), pet=(44, 0, 0), tes=(0, 0, 0), r=(-.55, .75, -.10, .98), rb=(-.4, -.3, -.6), l=(.55, .75, -.10, .98), lb=(.4, -.3, -.6), gor=(-.7, .2, -.5), gol=(.7, .2, -.5), zl=0, zr=0),
        P(.19, bac=(.0, -.08, .06), bacr=(-6, 0, 0), pet=(-14, 0, 0), tes=(-4, 0, 0), r=(-.35, -.30, .88, 1.0), rb=(-.7, -.5, 0), l=(.35, -.30, .88, 1.0), lb=(.7, -.5, 0), sr=(14, 0), sl=(14, 0), zl=.02, zr=.02),
        P(.28, bac=(.0, -.08, .0), bacr=(30, 0, 0), pet=(46, 0, 0), tes=(20, 0, 0), r=(-.95, -.25, .10, 1.0), rb=(-.1, -.4, -.9), l=(.95, -.25, .10, 1.0), lb=(.1, -.4, -.9), sr=(0, 0), sl=(0, 0), zl=.42, zr=.42),
        P(.42, bac=(.0, -.08, .0), bacr=(30, 0, 0), pet=(44, 0, 0), tes=(22, 0, 0), r=(-.98, .05, .05, 1.0), rb=(-.1, -.4, -.9), l=(.98, .05, .05, 1.0), lb=(.1, -.4, -.9), zl=.42, zr=.42),
        P(.53, bac=(.0, -.08, -.20), bacr=(14, 0, 0), pet=(26, 0, 8), tes=(4, 0, 0), r=(-.80, -.45, -.10, 1.0), rb=(-.2, 0, -1), l=(.80, -.45, -.10, 1.0), lb=(.2, 0, -1), zl=0, zr=0),
        P(.60, bac=(.0, -.08, -.30), bacr=(12, 0, 10), pet=(22, 0, 24), tes=(2, 0, 10), r=(.30, -.92, -.05, .95), rb=(0, .2, -1), l=(.55, .82, .05, 1.0), lb=(.2, 0, -1), yr=0),
        P(.70, bac=(.0, -.08, -.10), bacr=(2, 0, -110), pet=(4, 0, -126), tes=(0, 0, -96), r=_gz(-126, -.95, -.20, .12, 1.0), rb=(0, 0, -1), l=_gz(-126, .97, .05, -.10, 1.0), lb=(0, 0, -1), yr=-110),
        P(.80, bac=(.0, -.08, -.06), bacr=(0, 0, -238), pet=(0, 0, -252), tes=(0, 0, -270), r=_gz(-252, -.97, -.05, .20, 1.0), rb=(0, 0, -1), l=_gz(-252, .97, -.05, -.20, 1.0), lb=(0, 0, -1), yr=-235),
        P(.90, bac=(.0, -.05, -.30), bacr=(8, 0, -346), pet=(16, 0, -352), tes=(4, 0, -356), r=_gz(-352, -.92, .25, .05, 1.0), rb=(-.2, 0, -1), l=_gz(-352, .90, -.30, -.05, 1.0), lb=(.2, 0, -1), yr=-330),
        P(1.0, bac=(.0, -.02, -.47), bacr=(10, 0, -366), pet=(24, 0, -372), tes=(-4, 0, -362), r=_gz(-12, -.90, .42, -.02, 1.0), rb=(-.3, .1, -1), l=_gz(-12, .92, -.30, .10, 1.0), lb=(.3, .1, -1), yr=-352),
        P(1.10, bac=(.0, -.02, -.46), bacr=(10, 0, -364), pet=(22, 0, -370), tes=(-6, 0, -362), r=_gz(-10, -.90, .42, -.02, 1.0), rb=(-.3, .1, -1), l=_gz(-10, .92, -.30, .10, 1.0), lb=(.3, .1, -1), yr=-352)],
        [Passo(.10, .16, .13, -.10, 6, .0, .3), Passo(.42, .52, .16, -.30, 10, .0, .3), Passo(.58, .92, .15, -.36, -356, .26, .8)], [Passo(.10, .16, -.13, -.06, -8, .0, .3), Passo(.42, .52, -.14, .02, -14, .0, .3)],
        (.20, .95), dict(r=[(.22, .52), (.58, .94)], l=[(.22, .52), (.58, .94)]), .26, extra=acrobazia('x', 360, .62, .19, .52), gi=-360, passi=(.53, .92))
    # Velo della Notte: le lame si incrociano davanti al viso, il corpo si stringe e poi si alza sulle punte
    m('velo_notte', .50, [P(.30, bac=(.0, .0, -.20), bacr=(8, 0, 0), pet=(18, 0, 0), tes=(12, 0, 0), r=(.30, -.80, .20, .62), rb=(-.5, -.2, .8), l=(-.30, -.80, .10, .62), lb=(.5, -.2, .8), gor=(-.8, .1, -.6), gol=(.8, .1, -.6)),
        P(.75, bac=(.0, -.01, .02), bacr=(0, 0, 0), pet=(-3, 0, 0), tes=(-4, 0, 0), r=(.34, -.70, .52, .60), rb=(-.6, -.1, .8), l=(-.34, -.70, .42, .60), lb=(.6, -.1, .8), tl=26, tr=26),
        P(1.15, bac=(.0, .0, -.06), bacr=(3, 0, -4), pet=(4, 0, -6), tes=(2, 0, 0), r=(-.62, -.55, -.42, .95), rb=(-.4, .5, -.7), l=(.62, -.55, -.42, .95), lb=(.4, .5, -.7), tl=0, tr=0)],
        [Passo(.0, .3, .13, -.12, 6, .04, .5)], [Passo(.0, .3, -.13, -.04, -8, .04, .5)], (.8, 1.), None, .75)
    # Veleno Lunare: una lama passa lunga sull'altra e si apre in un gesto largo
    m('veleno_lunare', .50, [P(.26, bac=(.0, .0, -.12), bacr=(5, 0, 16), pet=(12, 0, 30), tes=(10, 0, 4), r=(.52, -.80, .16, .70), rb=(.2, .1, -1), l=(.10, -.98, .0, .78), lb=(-.9, .0, -.1), gor=(-.8, .1, -.5), gol=(.7, .3, -.6)),
        P(.62, bac=(-.01, -.02, -.05), bacr=(2, 0, -12), pet=(3, 0, -22), tes=(2, 0, -8), r=(-.55, -.80, .20, .98), rb=(.1, .0, -1), l=(.35, -.92, .02, .82), lb=(-.8, .0, -.3)),
        P(1, bac=(-.02, .0, -.03), bacr=(0, 0, -26), pet=(-5, 0, -48), tes=(2, 0, -10), r=(-.82, .30, .48, 1.0), rb=(-.2, -.1, -1), l=(.40, -.85, -.35, .90), lb=(.4, .3, -.8), tr=16)],
        [], [], (.40, 1.), dict(r=[(.36, .98)]), .62)
    # Lama Volante: braccio indietro, passo, e la mano scatta in avanti
    m('lama_volante', .40, [P(.28, bac=(-.02, .06, -.06), bacr=(-2, 0, -44), pet=(-10, -4, -74), tes=(0, 0, -6), r=(-.30, .72, .62, .95), rb=(-.6, -.6, 0), l=(.20, -.96, .18, 1.0), lb=(.3, .2, -1), gor=(-.8, .3, -.3), tr=16),
        P(.62, bac=(.0, -.16, -.16), bacr=(10, 2, 6), pet=(20, 4, 24), tes=(0, 0, 2), r=(-.05, -.99, .12, 1.0), rb=(-.8, .0, -.4), l=(.80, .58, -.20, .95), lb=(.4, -.2, -.8), tr=34),
        P(.90, bac=(.01, -.16, -.18), bacr=(11, 2, 14), pet=(24, 5, 40), tes=(0, 0, 4), r=(.40, -.82, -.38, .98), rb=(-.6, .1, -.7), l=(.70, .70, -.10, .95), lb=(.5, -.2, -.7))],
        [Passo(.22, .60, .14, -.62, 2, .10, .8)], [], (.40, .84), dict(r=[(.38, .84)]), .62, passi=(.60,))
def braccia(m, pose, **resto):
    """Riscrive solo braccia e lame di una mossa: il corpo resta quello. Tutto nel mondo, come in ogni posa."""
    g = {}
    for t, d in pose:
        for k, v in d.items(): g.setdefault(k, []).append((t * m.durata, np.atleast_1d(np.array(v, float))))
    for k, L in g.items():
        R = [eul(m._v('pet', np.array([t]))[0]) for t, _ in L]; m.can[k] = ([t for t, _ in L], [(norm(v) if k in ('lama', 'lamas') else v) @ r if k in ('md', 'ml', 'lama', 'lamas') else v for (t, v), r in zip(L, R)])
    for k, v in resto.items(): m.can[k] = ([0.], [np.atleast_1d(np.array(v, float))])
UNA_LAMA = False
def tutte():
    passo, corsa, R0 = mv.passo, mv.corsa, mv.Registrata
    def registrata(nome, *a, **k):
        lama0 = k.get('mondo', {}).get('lama')
        # a terra la lama rovesciata si stende lungo il suolo, o la punta ci finirebbe dentro
        if nome == 'caduta': k['mondo'] = {**k['mondo'], 'lamas': [(.14, None), (.24, (.80, .30, .54)), (.34, (.86, .42, .36)), (.52, (.86, .42, .36)), (.56, (.78, .36, .52)), (.60, (.66, .30, .74)), (.63, (.66, .20, .76)), (.66, (.66, .10, .78)), (.69, (.72, .0, .72)), (.74, (.80, -.10, .58)), (.84, (.86, -.10, .42)), (.97, None)], 'lama': [(0, (-.45, .30, -.80)), (.10, (-.75, .20, -.55)), (.24, (-.80, .30, .54)), (.34, (-.86, .42, .36)), (.52, (-.86, .42, .36)), (.62, (-.86, .30, .30)), (.76, (-.86, .10, -.10)), (.88, (-.50, .55, -.65)), (1, (-.38, .60, -.70)), (1.12, (-.38, .60, -.70))]}
        if nome == 'morte': k['mondo'] = {**k['mondo'], 'lamas': [(.40, None), (.58, (.70, .40, .55)), (.72, (.80, .55, .16)), (1, (.80, .55, .16))], 'lama': [(0, (-.30, .60, -.75)), (.30, (-.50, .45, -.75)), (.45, (-.75, .30, -.35)), (.58, (-.70, .40, .55)), (.72, (-.80, .55, .16)), (1, (-.80, .55, .16))]}
        if UNA_LAMA and nome in ('caduta', 'morte'): k['mondo']['lama'] = lama0      # chi ha un'arma sola la tiene come il Guerriero
        return R0(nome, *a, **k)
    mv.Registrata = registrata
    for k in ('FERMO', 'GUARDIA', 'PG', 'PF', 'STA', 'riposo', 'allerta'): setattr(mv, k, globals()[k])
    mv.passo = lambda p, u, t, **k: cammina(lambda *a: passo(*a, **k))(p, u, t); mv.corsa = lambda p, u, t, **k: corre(lambda *a: corsa(*a, **k))(p, u, t); M = {m.nome: m for m in mv.tutte() if m.nome not in VIA}; colpi(M); ritocca(M); abilita(M); mv.Registrata = R0; return list(M.values())
def ritocca(M):
    A = lambda F, **k: {x: F[x] for x in ('md', 'ml', 'lama', 'lamas')} | k
    for n, m in M.items():
        if not n.startswith(('arresto', 'ferma_')): continue
        F = GUARDIA if n.endswith('g') else FERMO; q = 1. if n.startswith('arresto') else .5; V_ = lambda k, *d: tuple(V(*F[k]) + V(*d) * q)       # frenando le braccia si aprono e scendono, poi tornano al loro posto passando appena oltre
        braccia(m, [T(0, md=(-.36, .06, -.42), ml=(.36, .06, -.42), lama=(-.44, -.82, -.30) if n.endswith('g') else (-.40, -.42, -.80), lamas=(.36, .74, -.56)), T(.30, md=V_('md', -.12, .02, .14), ml=V_('ml', .12, .04, .12), lama=(-.62, -.76, .12) if n.endswith('g') else (-.62, -.52, -.58), lamas=(.62, .56, -.54)), T(.58, md=V_('md', -.05, -.05, .04), ml=V_('ml', .04, -.04, .03)), T(.80, **A(F, md=V_('md', .01, .0, -.02), ml=V_('ml', .0, .0, -.02))), T(1.0, **A(F))], gor=F['gor'], gol=F['gol'], pugno=1)
    # saluto: il pugno al petto, la lama scende lungo l'avambraccio verso fuori
    m = M['saluto']; Lr = lambda *v: norm(V(*v)); t0, t1 = 0., m.durata; A = tuple(eul(V(*FERMO['pet'])) .T @ V(*FERMO['lama'])); m.can['lama'] = ([t0, .16 * t1, .26 * t1, .74 * t1, .86 * t1, t1], [V(*A), Lr(-.70, .20, -.60), Lr(-.62, -.10, -.78), Lr(-.62, -.10, -.78), Lr(-.70, .20, -.60), V(*A)])
    # colpito: le mani restano chiuse sulle lame e seguono il petto; si aprono con il colpo, la sinistra torna un attimo dopo la destra
    G0 = eul(V(*GUARDIA['pet']))
    for n, k in (('colpito', 1.), ('colpito_dietro', .8), ('colpito_sinistra', .9), ('colpito_destra', .9), ('colpito_forte', 1.4)):
        m = M[n]; f = m.can['bac'][0][-1] / m.durata; tempi = (.12, .27, .50, .76, 1.02) if n == 'colpito_forte' else (.20, .46, .85)
        def q(t, a, b):
            R = eul(m._v('pet', np.array([t * m.durata]))[0]) @ G0.T; g = {x: V(*GUARDIA[x]) for x in ('md', 'ml', 'lama', 'lamas')}
            return T(t, md=R @ (g['md'] + V(-.10, .06, .10) * a), lama=norm(R @ (g['lama'] + V(-.30, .10, .15) * a)), ml=R @ (g['ml'] + V(.08, .05, .08) * b), lamas=norm(R @ (g['lamas'] + V(.0, .0, .12) * b)))
        A_ = {3: (1, .75, .2), 5: (.7, 1, .8, .4, .1)}[len(tempi)]; B_ = {3: (.8, 1, .35), 5: (.5, 1, 1, .6, .2)}[len(tempi)]
        braccia(m, [T(0, **{x: GUARDIA[x] for x in ('md', 'ml', 'lama', 'lamas')}), *(q(t, a * k, b * k) for t, a, b in zip(tempi, A_, B_)), T(f, **{x: GUARDIA[x] for x in ('md', 'ml', 'lama', 'lamas')})], gor=GUARDIA['gor'], gol=GUARDIA['gol'], pugno=1)
