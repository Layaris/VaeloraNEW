"""Mosse dei famigli a quattro zampe: dodici animazioni calcolate, uguali per nome in tutte le specie; ogni specie cambia solo il carattere (CAR) o rifà la mossa che la distingue.
Le zampe si piegano da sole per arrivare dove il piede deve stare: in cammino e in corsa i piedi a terra vanno indietro alla velocità scritta in VELOCITA, così chi disegna può accordare il ritmo."""
import json, struct
import numpy as np
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); TAU = 2 * np.pi; sin, cos = np.sin, np.cos
arco = lambda x, a, b, c, d: S(a, b, x) * (1 - S(c, d, x))                              # sale tra a e b, scende tra c e d
def onda(x, giri): return sin(TAU * giri * x)
def quat(x, y=0., z=0.):
    """Eulero YXZ -> quaternione (x, y, z, w)."""
    a, b, c = np.asarray(x) / 2, np.asarray(y) / 2, np.asarray(z) / 2; cx, sx, cy, sy, cz, sz = cos(a), sin(a), cos(b), sin(b), cos(c), sin(c); return np.array([sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz + sx * sy * sz])
gira = lambda v, a: np.array([v[1] * sin(a) + v[0] * cos(a), v[1] * cos(a) - v[0] * sin(a)])      # v = [avanti, su]; a > 0: il davanti scende
ang = lambda v: np.arctan2(v[0], v[1])
def piega(U, W, D, verso):
    u, w, d = np.hypot(*U), np.hypot(*W), np.hypot(*D); d = np.clip(d, abs(u - w) + .002, (u + w) * .999); g = verso * np.arccos(np.clip((d * d - u * u - w * w) / (2 * u * w), -1, 1)); a = ang(D) - np.arctan2(w * sin(g), u + w * cos(g)); v = lambda q: (q + np.pi) % TAU - np.pi; return v(a - ang(U)), v(a + g - ang(W))

class Posa:
    """Una posa: angoli per osso, spostamenti, scale; i piedi si danno come posti a terra (avanti, su) rispetto al riposo."""
    def __init__(s, sk, car): s.sk, s.car, s.R, s.T, s.C = sk, car, {}, {}, {}; s.piedi = {}; s.su = np.zeros(3); s.libere = set()
    def r(s, osso, x=0., y=0., z=0.):
        for o in ([osso] if osso in s.sk.ix else [osso + '_s', osso + '_d'] if osso + '_s' in s.sk.ix else []): e = s.R.setdefault(o, np.zeros(3)); k = -1 if o.endswith('_d') else 1; e += [x, y * k if o != osso else y, z * k if o != osso else z]
        return s
    def t(s, osso, x=0., y=0., z=0.):
        if osso in s.sk.ix: s.T[osso] = s.T.get(osso, np.zeros(3)) + [x, y, z]
        return s
    def c(s, osso, x=1., y=None, z=None):
        for o in ([osso] if osso in s.sk.ix else [osso + '_s', osso + '_d'] if osso + '_s' in s.sk.ix else []): s.C[o] = s.C.get(o, np.ones(3)) * [x, x if y is None else y, x if z is None else z]
        return s
    def piede(s, z, avanti=0., su=0., punta=0.): s.piedi[z] = (avanti, su, punta); return s
    def occhi(s, chiusi):
        """Chiude le palpebre: ruotano attorno alla riga dell'occhio, che guarda di lato dell'angolo car['asse'] (un perno dritto lascerebbe aperti gli occhi degli animali che li hanno ai lati)."""
        s.chiusi = getattr(s, 'chiusi', 0.) + chiusi * s.car['palpebra']; a, b = s.chiusi, s.car.get('asse', 0.); ca, sa, cb, sb = cos(a), sin(a), cos(b), sin(b); m = lambda b, k: np.array([[cb, 0, k * sb], [0, 1, 0], [-k * sb, 0, cb]]); M = m(b, 1) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]) @ m(b, -1); e = np.array([np.arcsin(np.clip(-M[1, 2], -1, 1)), np.arctan2(M[0, 2], M[2, 2]), np.arctan2(M[1, 0], M[1, 1])])
        for o, k in (('palpebra_s', 1), ('palpebra_d', -1)):
            if o in s.sk.ix:
                s.R[o] = e * [1, k, k]
                if 'gonfia' in s.car: s.C[o] = np.ones(3) * (1 + s.car['gonfia'] * np.clip(a / s.car['palpebra'], 0, 1))      # occhi minuscoli: la palpebra chiusa si allarga un poco e copre tutto
        return s
    def gambe(s):
        """Dal posto dei piedi agli angoli: spalla o anca, poi gomito o ginocchio, poi piede piatto."""
        p = s.sk.p; b = s.R.get('corpo', np.zeros(3))[0]; pc = p['corpo']; q2 = lambda n: np.array([p[n][2], p[n][1]]); c0 = np.array([pc[2], pc[1]]); cor = c0 + s.T.get('corpo', np.zeros(3))[[2, 1]]
        for z, (o1, o2, o3, sotto, verso) in {'as': ('braccio_s', 'avambraccio_s', 'mano_s', 'torace', -1), 'ad': ('braccio_d', 'avambraccio_d', 'mano_d', 'torace', -1), 'ps': ('coscia_s', 'stinco_s', 'piede_s', 'bacino', 1), 'pd': ('coscia_d', 'stinco_d', 'piede_d', 'bacino', 1)}.items():
            if z in s.libere or o1 not in s.sk.ix: continue
            av, su, pu = s.piedi.get(z, (0., 0., 0.)); tr = b + s.R.get(sotto, np.zeros(3))[0]; base = cor + gira(q2(sotto) - c0, b) + s.T.get(sotto, np.zeros(3))[[2, 1]]; anca = base + gira(q2(o1) - q2(sotto), tr); meta = q2(o3) + [av, su]; U, W = q2(o2) - q2(o1), q2(o3) - q2(o2); a1, a2 = piega(U, W, meta - anca, s.car.get('ginocchio' if verso > 0 else 'gomito', verso)); s.R[o1] = np.array([a1 - tr, 0, s.R.get(o1, np.zeros(3))[2]]); s.R[o2] = np.array([a2 - a1, 0, 0.]); s.R[o3] = np.array([pu - a2, 0, 0.])
        return s

def passo(P, f, terra, corsa, alza, tocca, k=1.):
    """Piedi in cammino: per ogni zampa, la parte della falcata a terra e quella in aria."""
    for z, t0 in tocca.items():
        x = (f - t0) % 1
        if x < terra: P.piede(z, corsa * (.5 - x / terra) * k, 0., .5 * S(.8, 1, x / terra))
        else: s_ = (x - terra) / (1 - terra); P.piede(z, corsa * (-.5 + S(0, 1, s_)) * k, alza * sin(np.pi * s_ ** .8) * k, (.9 * sin(np.pi * s_ ** .6) - .25 * S(.7, .95, s_)) * k)

def respiro(P, t, k=1.):
    a = sin(TAU * t); P.c('torace', 1 + .012 * k * a, 1 + .022 * k * a, 1 + .008 * k * a); P.r('testa', -.015 * a * k)
def batte(x, *quando):
    """Palpebre: si chiudono e riaprono in un attimo ai momenti dati (in secondi)."""
    return max([arco(x, q, q + .05, q + .08, q + .16) for q in quando] + [0.])

VELOCITA = {}
def mosse(sk, car):
    """nome -> (durata, ciclo?, funzione(posa, tempo 0..1, secondi)). car: palpebra (angolo che chiude), h (altezza del corpo), coda (quanto scodinzola), orecchie, falcate."""
    ch = car.get('china', 1.); H, co, k_or = car['h'], car.get('coda', 1.), car.get('orecchie', 1.); D = {}
    def scodinzola(P, t, giri, a=.5):
        for i in range(1, 5): P.r(f'coda{i}', 0, a * co * sin(TAU * giri * t - i * .7) * (.5 + .22 * i), 0)
    def annusa(P, t, k=1.): P.r('muso', .10 * k * onda(t, 1), .07 * k * onda(t, .5)).c('naso', 1 + .06 * k * onda(t, 1))
    def fermo(P, x, s):
        respiro(P, x * 2); g = .20 * sin(TAU * x) + .08 * sin(TAU * 2 * x + 1); P.r('testa', .05 * sin(TAU * x + .8), g, .13 * sin(TAU * x + 2.2)).r('torace', 0, g * .15, 0); scodinzola(P, x, 3, .30); annusa(P, x * 9, arco(x, .35, .4, .6, .66)); P.r('orecchio_s', 0, 0, -.35 * k_or * arco(x, .20, .22, .24, .30)).r('orecchio_d', 0, 0, .35 * k_or * arco(x, .70, .72, .74, .80)); P.occhi(batte(s, .7, 2.3, 2.55)); P.t('corpo', .004 * sin(TAU * x) * H / .16, -.003 * (1 - cos(TAU * x)) * H / .16, 0)
    D['fermo'] = (3.4, 1, fermo)
    def fermo2(P, x, s):                                                               # si alza sulle zampe dietro, annusa l'aria a destra e a sinistra
        a = arco(x, .08, .24, .78, .93); mol = .06 * sin(TAU * 2.2 * (x - .24)) * arco(x, .22, .26, .3, .5); P.r('corpo', -(.95 + mol) * a).t('corpo', 0, H * (.42 * a - .12 * arco(x, .02, .08, .10, .20)), -.16 * H * a); g = .55 * sin(TAU * (x - .28) / .5) * arco(x, .28, .36, .66, .76); P.r('testa', .55 * a + .10 * sin(s * 5) * a, g, .10 * g).r('torace', .10 * a, g * .25); annusa(P, s * 3.2, a); P.occhi(batte(s, .3, 1.7, 3.0)); respiro(P, x * 3); scodinzola(P, x, 3, .3)
        for z, d in (('as', 0), ('ad', .6)): P.libere |= {z} if a > .02 else set(); o = '_s' if z == 'as' else '_d'; P.r('braccio' + o, (.75 + .10 * sin(s * 4 + d)) * a).r('avambraccio' + o, -.95 * a).r('mano' + o, 1.0 * a)
        P.piede('ps', .02 * a, 0, 0).piede('pd', .02 * a, 0, 0)
    D['fermo2'] = (3.6, 0, fermo2)
    pa, co_ = car['passo'], car['corsa']                                               # (falcata in metri, secondi)
    VELOCITA.update(cammina=pa[0] / pa[1], corre=co_[0] / co_[1])
    def cammina(P, x, s): passo(P, x, .60, pa[0] * .60, H * .24, dict(ps=0, pd=.5, **{'as': .28, 'ad': .78})); P.t('corpo', .05 * H * sin(TAU * x + .6), .035 * H * cos(2 * TAU * x + .5), 0).r('corpo', .02 * sin(2 * TAU * x), .05 * sin(TAU * x), .07 * car.get('dondola', 1) * sin(TAU * x + .6)); P.r('testa', .05 * sin(2 * TAU * x + 1), -.05 * sin(TAU * x), -.06 * sin(TAU * x + .6)); P.r('orecchio', .12 * k_or * sin(2 * TAU * x), 0, 0); scodinzola(P, x, 1, .35); P.r('cosa', .08 * sin(2 * TAU * x + 1.5))
    D['cammina'] = (pa[1], 1, cammina)
    def corre(P, x, s):                                                                # balzi: si allunga e si raccoglie
        passo(P, x, .30, co_[0] * .30, H * .42, dict(ps=0, pd=.10, **{'as': .42, 'ad': .52})); b = cos(TAU * (x - .10)); P.t('corpo', 0, H * (.05 + .22 * cos(TAU * (x - .82))), 0).r('corpo', .16 * sin(TAU * (x - .02))); P.r('bacino', -.22 * b * car.get('schiena', 1)).r('torace', .16 * b * car.get('schiena', 1)).c('corpo', 1 - .03 * b, 1 - .05 * b, 1 + .07 * b); P.r('testa', -.12 * sin(TAU * (x - .10)) - .05).r('orecchio', -.55 * k_or + .22 * k_or * sin(TAU * x + 1), 0, 0); P.r('mascella', .12); scodinzola(P, x, 1, .15); P.r('coda1', -.25 * co + .2 * sin(TAU * x)); P.r('cosa', .22 * sin(TAU * x + 2.2)).t('cosa', 0, .06 * H * max(0, cos(TAU * (x - .95))), 0)
    D['corre'] = (co_[1], 1, corre)
    def raccoglie(P, x, s):                                                            # tuffo col muso, prende, e lancia sulla schiena
        g, su = arco(x, .06, .24, .34, .46), arco(x, .40, .52, .58, .74); P.r('corpo', .36 * ch * g - .30 * su).t('corpo', 0, H * (-.26 * ch * g + .20 * su), H * (.45 * g - .05 * su)); P.r('testa', .40 * ch * g - .62 * su, 0, .10 * onda(x, 6) * g).r('mascella', .42 * arco(x, .10, .18, .22, .26) + .40 * arco(x, .46, .50, .54, .62)); P.occhi(arco(x, .22, .26, .30, .36) + arco(x, .70, .76, .92, .97)); P.r('orecchio', -.4 * k_or * g + .3 * k_or * su); scodinzola(P, x, 4, .2 + .5 * S(.5, .7, x)); h = arco(x, .74, .80, .80, .90); P.t('corpo', 0, H * .22 * h, 0).c('corpo', 1 - .04 * h, 1 + .06 * h); [P.piede(z, 0, H * .20 * h, .5 * h) for z in ('as', 'ad', 'ps', 'pd')]; P.r('cosa', .5 * onda(x, 3) * arco(x, .60, .64, .7, .95))
    D['raccoglie'] = (1.25, 0, raccoglie)
    def attacca(P, x, s):                                                              # balzo in avanti con morso e ritorno
        c, v, i = arco(x, 0, .14, .16, .26), arco(x, .20, .34, .40, .55), arco(x, .32, .38, .42, .52); av = arco(x, .18, .40, .52, .86); al = arco(x, .18, .28, .30, .42) + .5 * arco(x, .56, .66, .68, .84); P.t('corpo', 0, H * (-.24 * c + .62 * al), -.18 * H * c).r('corpo', .10 * c - .30 * arco(x, .18, .24, .26, .36) + .30 * i); P.avanza = av * H * 3.2; P.r('testa', -.15 * c - .30 * v + .55 * i).r('mascella', .55 * arco(x, .20, .30, .34, .40)); P.r('orecchio', -.6 * k_or * (c + v)); P.r('coda1', .3 * v)
        for z in ('as', 'ad'): P.piede(z, .55 * H * v - .1 * H * c, H * .50 * al, -.5 * v + .6 * al)
        for z in ('ps', 'pd'): P.piede(z, -.45 * H * v, H * .42 * al, .9 * al)
    D['attacca'] = (.85, 0, attacca)
    def esulta(P, x, s):                                                               # due salti, il secondo girando su se stesso
        a, b = arco(x, .08, .20, .20, .34), arco(x, .44, .60, .60, .78); g = arco(x, .02, .07, .08, .13) + arco(x, .34, .41, .42, .48) + .8 * arco(x, .77, .81, .83, .92); al = .55 * a + .95 * b; P.t('corpo', 0, H * (al - .20 * g), 0).c('corpo', 1 + .07 * g - .03 * (a + b), 1 - .11 * g + .06 * (a + b), 1 + .05 * g); P.r('corpo', -.20 * (a + b), TAU * S(.43, .78, x), 0); P.r('testa', -.22 * (a + b), 0, .16 * onda(x, 2)).r('mascella', .32 * (a + b)).r('orecchio', .3 * k_or * (a + b) - .3 * k_or * g); P.occhi(.0 + arco(x, .80, .84, .96, .995)); scodinzola(P, x, 7, .7)
        for z in ('as', 'ad', 'ps', 'pd'): P.piede(z, (.16 if z[0] == 'a' else -.10) * H * (a + b), H * al * .92, .7 * (a + b))
        P.r('cosa', .3 * onda(x, 4) * (1 - x))
    D['esulta'] = (1.6, 0, esulta)
    def mangia(P, x, s): m = onda(x, 6); P.r('corpo', .16 * ch).t('corpo', 0, -.10 * H, .04 * H); P.r('testa', .52 * ch + .10 * m + .05 * onda(x, 1), .10 * onda(x, 1), .10 * onda(x, 2)); P.r('mascella', .14 + .14 * onda(x, 6)); P.c('guancia', 1 + .06 * m); P.occhi(.30 + .7 * batte(s, 1.1)); respiro(P, x * 2); scodinzola(P, x, 4, .45); P.r('orecchio', .10 * k_or * m)
    D['mangia'] = (2.4, 1, mangia)
    def dorme(P, x, s):
        a = sin(TAU * x); P.t('corpo', 0, -.46 * H + .012 * H * a, 0).r('corpo', .04, 0, .10).c('torace', 1 + .02 * a, 1 + .05 * a, 1 + .01 * a); P.r('bacino', -.25, -.35).r('torace', .22, .40); P.r('testa', .62 * ch * ch + .02 * a, .55, .16); P.occhi(1.); P.r('orecchio', -.35 * k_or).r('orecchio_s', 0, 0, -.3 * arco(x, .60, .62, .63, .68))
        for i in range(1, 5): P.r(f'coda{i}', .10 * co, -.55 * co, 0)
        for z in ('as', 'ad'): P.piede(z, .42 * H, .03 * H, 0.)
        for z in ('ps', 'pd'): P.piede(z, .30 * H, .02 * H, 0.)
    D['dorme'] = (3.8, 1, dorme)
    def paura(P, x, s): tr = .012 * sin(TAU * 11 * x); P.t('corpo', H * .7 * tr, -.36 * H, -.10 * H).r('corpo', -.04, 0, tr).c('corpo', 1.03, .96, .97); P.r('testa', .10 + tr, .12 * sin(TAU * x), 0).r('orecchio', -1.0 * k_or, 0, -.2 * k_or).r('mascella', .06 + .05 * abs(sin(TAU * 11 * x))); P.occhi(-.35); P.r('coda1', .55 * co).r('coda2', .5 * co).r('coda3', .4 * co); P.piede('as', -.10 * H).piede('ad', -.10 * H).piede('ps', .14 * H).piede('pd', .14 * H)
    D['paura'] = (1.4, 1, paura)
    def arriva(P, x, s):                                                               # spunta da terra con un salto e si scuote
        g = S(0, .22, x); al = arco(x, .02, .24, .26, .46); b = arco(x, .44, .49, .50, .60); P.grande = max(.02, g * (1 + .16 * arco(x, .16, .24, .26, .40))); P.t('corpo', 0, H * (1.0 * al - .22 * b), 0).c('corpo', 1 - .05 * al + .08 * b, 1 + .10 * al - .12 * b); sc = onda(x, 7) * arco(x, .60, .66, .78, .90); P.r('corpo', -.15 * al, 0, .16 * sc).r('testa', -.1 * al, .30 * sc, .34 * sc).r('orecchio', .3 * k_or * al, 0, .3 * sc); P.occhi(arco(x, .60, .64, .80, .86)); scodinzola(P, x, 6, .4); [P.piede(z, 0, H * .95 * al, .8 * al) for z in ('as', 'ad', 'ps', 'pd')]; P.r('cosa', .3 * sc)
    D['arriva'] = (1.3, 0, arriva)
    def via(P, x, s):                                                                  # si volta a guardare, saltella e sparisce
        P.r('testa', -.05, .45 * arco(x, .02, .16, .26, .40)); c, al = arco(x, .32, .42, .44, .54), arco(x, .46, .70, .72, .98); P.t('corpo', 0, H * (-.24 * c + 1.0 * al), 0).c('corpo', 1 + .06 * c, 1 - .10 * c + .10 * al).r('corpo', -.15 * al, 1.6 * S(.46, 1, x), 0); P.grande = max(.02, 1 - S(.66, .98, x)); scodinzola(P, x, 4, .4); P.occhi(batte(s, .25)); [P.piede(z, 0, H * .95 * al, .8 * al) for z in ('as', 'ad', 'ps', 'pd')]
    D['via'] = (1.0, 0, via)
    return D

def cuoci(sk, car, extra=None, fps=24):
    """Tutte le mosse in chiavi: nome -> (tempi, rotazioni [n, ossa, 4], spostamenti {osso: [n, 3]}, scale {osso: [n, 3]})."""
    D = mosse(sk, car); (extra or (lambda *_: None))(D, sk, car); R = {}; nomi = [o[0] for o in sk.ossa]
    for n, (dur, ciclo, f) in D.items():
        N = max(8, round(dur * fps)); t = np.linspace(0, 1, N + 1); Q = np.zeros((N + 1, len(nomi), 4)); T, C = {}, {}
        for i, x in enumerate(t):
            P = Posa(sk, car); P.avanza = 0.; P.grande = 1.; f(P, x % 1 if ciclo else x, x * dur); P.gambe(); P.t('corpo', 0, 0, P.avanza); gr = P.grande; P.c('corpo', gr)
            if gr != 1: P.T['corpo'] = P.T.get('corpo', np.zeros(3)) + sk.p['corpo'] * (gr - 1) * [0, 1, 0]
            for o, e in P.R.items(): Q[i, sk.ix[o]] = quat(*e)
            for o in nomi:
                if o not in P.R: Q[i, sk.ix[o], 3] = 1
            for A, B, z in ((P.T, T, 0.), (P.C, C, 1.)):
                for o, v in A.items(): B.setdefault(o, np.full((N + 1, 3), z))[i] = v
        for j in range(len(nomi)):                                                     # stesso verso da una chiave all'altra
            for i in range(1, N + 1):
                if Q[i, j] @ Q[i - 1, j] < 0: Q[i, j] *= -1
        R[n] = (t * dur, Q, T, C)
    return R

def aggiungi(percorso, sk, moti):
    """Mette le animazioni nel glb già scritto: solo le ossa che si muovono davvero."""
    b = open(percorso, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bi = bytearray(b[28 + n:]); rip = {o: x - (sk.p[p] if p else 0) for o, p, x in sk.ossa}; nodo = {q['name']: i for i, q in enumerate(j['nodes'])}; j['animations'] = []
    def acc(a, tipo, mm=False):
        while len(bi) % 4: bi.append(0)
        a = np.ascontiguousarray(a, '<f4'); j['bufferViews'].append(dict(buffer=0, byteOffset=len(bi), byteLength=a.nbytes)); bi.extend(a.tobytes()); j['accessors'].append(dict(bufferView=len(j['bufferViews']) - 1, componentType=5126, count=len(a), type=tipo, **(dict(min=[float(a.min())], max=[float(a.max())]) if mm else {}))); return len(j['accessors']) - 1
    for nome, (t, Q, T, C) in moti.items():
        ti = acc(t, 'SCALAR', True); s, c = [], []; met = lambda o, che, v, tp: (s.append(dict(input=ti, output=acc(v, tp), interpolation='LINEAR')), c.append(dict(sampler=len(s) - 1, target=dict(node=nodo[o], path=che))))
        for i, (o, _, _) in enumerate(sk.ossa):
            if any(np.abs(m[1][:, i] - [0, 0, 0, 1]).max() > 1e-3 for m in moti.values()): q = Q[:, i]; met(o, 'rotation', q, 'VEC4')
        for che, k, base in (('translation', 2, None), ('scale', 3, 1.)):
            for o in {o for m in moti.values() for o in m[k]}: v = moti[nome][k].get(o); v = np.full((len(t), 3), 0. if k == 2 else 1.) if v is None else v; met(o, che, v + rip[o] if k == 2 else v, 'VEC3')
        j['animations'].append(dict(name=nome, samplers=s, channels=c))
    while len(bi) % 4: bi.append(0)
    j['buffers'][0]['byteLength'] = len(bi); js = json.dumps(j).encode(); js += b' ' * (-len(js) % 4); open(percorso, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bi)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bi), b'BIN\0') + bi)
